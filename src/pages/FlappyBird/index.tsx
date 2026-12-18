import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Card, Button, Space, Tag, Typography, Switch, Row, Col, Statistic } from 'antd';
import { ReloadOutlined, SoundOutlined, TrophyOutlined, ThunderboltOutlined } from '@ant-design/icons';

const { Title, Text } = Typography;

const CANVAS_W = 480;
const CANVAS_H = 560;
const GROUND_H = 72;
const PLAY_H = CANVAS_H - GROUND_H;
const BIRD_X = 128;
const BIRD_R = 16;
const PIPE_W = 62;
const PRIMARY_COLOR = '#D93523';

type Difficulty = 'easy' | 'normal' | 'hard';

const DIFF_CFG: Record<
	Difficulty,
	{ label: string; gravity: number; flapVel: number; speed: number; gap: number; spawnDist: number; movingPipes: boolean }
> = {
	easy: { label: 'Dễ', gravity: 1180, flapVel: -395, speed: 170, gap: 162, spawnDist: 250, movingPipes: false },
	normal: { label: 'Chuẩn', gravity: 1380, flapVel: -430, speed: 205, gap: 138, spawnDist: 235, movingPipes: false },
	hard: { label: 'Khó', gravity: 1500, flapVel: -450, speed: 235, gap: 128, spawnDist: 225, movingPipes: true },
};

interface Pipe {
	x: number;
	gapY: number; // tâm khe hở
	passed: boolean;
	moveDir: number;
}

function safeLoadNumber(key: string, fallback: number): number {
	try {
		const raw = localStorage.getItem(key);
		const parsed = raw ? parseInt(raw, 10) : fallback;
		return Number.isNaN(parsed) ? fallback : parsed;
	} catch {
		return fallback;
	}
}

function getMedal(score: number): { label: string; color: string } | null {
	if (score >= 40) return { label: '💎 Bạch kim', color: '#722ed1' };
	if (score >= 30) return { label: '🥇 Vàng', color: '#faad14' };
	if (score >= 20) return { label: '🥈 Bạc', color: '#8c8c8c' };
	if (score >= 10) return { label: '🥉 Đồng', color: '#d46b08' };
	return null;
}

function playSound(freq: number, durationMs: number, type: OscillatorType, enabled: boolean, endFreq?: number) {
	if (!enabled) return;
	try {
		const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
		if (!AudioCtx) return;
		const ctx = new AudioCtx();
		const osc = ctx.createOscillator();
		const gain = ctx.createGain();
		osc.type = type;
		osc.frequency.setValueAtTime(freq, ctx.currentTime);
		if (endFreq) {
			osc.frequency.exponentialRampToValueAtTime(endFreq, ctx.currentTime + durationMs / 1000);
		}
		gain.gain.setValueAtTime(0.06, ctx.currentTime);
		gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
		osc.connect(gain);
		gain.connect(ctx.destination);
		osc.start();
		osc.stop(ctx.currentTime + durationMs / 1000);
		setTimeout(() => ctx.close().catch(() => {}), durationMs + 50);
	} catch {
		// Bỏ qua nếu trình duyệt chặn audio
	}
}

const FlappyBirdGame: React.FC = () => {
	const canvasRef = useRef<HTMLCanvasElement | null>(null);

	const [difficulty, setDifficulty] = useState<Difficulty>('normal');
	const [score, setScore] = useState(0);
	const [highScore, setHighScore] = useState(() => safeLoadNumber('flappy_high_score', 0));
	const [totalGames, setTotalGames] = useState(() => safeLoadNumber('flappy_total_games', 0));
	const [gameState, setGameState] = useState<'idle' | 'running' | 'gameover'>('idle');
	const [soundEnabled, setSoundEnabled] = useState(true);

	const soundRef = useRef(soundEnabled);
	soundRef.current = soundEnabled;
	const highScoreRef = useRef(highScore);
	highScoreRef.current = highScore;
	const diffRef = useRef(difficulty);
	diffRef.current = difficulty;

	const engineRef = useRef({
		status: 'idle' as 'idle' | 'running' | 'gameover',
		birdY: PLAY_H / 2 - 20,
		birdVy: 0,
		wingTimer: 0,
		wingFrame: 0,
		pipes: [] as Pipe[],
		groundOffset: 0,
		cloudOffset: 0,
		score: 0,
		deadAt: 0,
		lastTime: 0,
	});

	const resetGame = useCallback((nextDiff?: Difficulty) => {
		if (nextDiff) {
			setDifficulty(nextDiff);
			diffRef.current = nextDiff;
		}
		const g = engineRef.current;
		g.status = 'idle';
		g.birdY = PLAY_H / 2 - 20;
		g.birdVy = 0;
		g.pipes = [];
		g.score = 0;
		g.deadAt = 0;
		setScore(0);
		setGameState('idle');
	}, []);

	const flap = useCallback(() => {
		const g = engineRef.current;
		const cfg = DIFF_CFG[diffRef.current];

		if (g.status === 'gameover') {
			// Tránh lỡ bấm lại ngay lập tức khi vừa va chạm
			if (Date.now() - g.deadAt > 420) {
				resetGame();
				g.status = 'running';
				g.birdVy = cfg.flapVel;
				setGameState('running');
				playSound(380, 90, 'sine', soundRef.current, 620);
			}
			return;
		}

		if (g.status === 'idle') {
			g.status = 'running';
			setGameState('running');
		}

		g.birdVy = cfg.flapVel;
		playSound(380, 90, 'sine', soundRef.current, 620);
	}, [resetGame]);

	useEffect(() => {
		const onKeyDown = (e: KeyboardEvent) => {
			if (document.activeElement?.tagName === 'INPUT') return;
			if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
				e.preventDefault();
				flap();
			} else if (e.code === 'Enter' && engineRef.current.status === 'gameover') {
				e.preventDefault();
				flap();
			}
		};
		window.addEventListener('keydown', onKeyDown);
		return () => window.removeEventListener('keydown', onKeyDown);
	}, [flap]);

	useEffect(() => {
		let rafId = 0;

		const triggerGameOver = () => {
			const g = engineRef.current;
			if (g.status === 'gameover') return;
			g.status = 'gameover';
			g.deadAt = Date.now();
			setGameState('gameover');
			playSound(200, 220, 'sawtooth', soundRef.current, 90);

			setTotalGames((prev) => {
				const next = prev + 1;
				localStorage.setItem('flappy_total_games', String(next));
				return next;
			});

			if (g.score > highScoreRef.current) {
				setHighScore(g.score);
				localStorage.setItem('flappy_high_score', String(g.score));
			}
		};

		const drawCloud = (ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) => {
			ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
			ctx.beginPath();
			ctx.arc(x, y, 18 * scale, 0, Math.PI * 2);
			ctx.arc(x + 18 * scale, y - 6 * scale, 22 * scale, 0, Math.PI * 2);
			ctx.arc(x + 38 * scale, y, 16 * scale, 0, Math.PI * 2);
			ctx.fill();
		};

		const drawPipe = (ctx: CanvasRenderingContext2D, x: number, gapY: number, gapH: number) => {
			const topH = Math.max(24, gapY - gapH / 2);
			const bottomY = gapY + gapH / 2;
			const bottomH = PLAY_H - bottomY;

			const drawSegment = (px: number, py: number, pw: number, ph: number, isTop: boolean) => {
				if (ph <= 0) return;
				// Thân ống
				ctx.fillStyle = '#5cb85c';
				ctx.fillRect(px, py, pw, ph);
				// Ánh sáng trái & bóng phải tạo khối 3D
				ctx.fillStyle = '#80d47e';
				ctx.fillRect(px + 6, py, 10, ph);
				ctx.fillStyle = '#3d8b3d';
				ctx.fillRect(px + pw - 12, py, 12, ph);
				ctx.strokeStyle = '#2d5a2d';
				ctx.lineWidth = 2;
				ctx.strokeRect(px, py, pw, ph);

				// Miệng ống (rim cap)
				const capH = 24;
				const capY = isTop ? py + ph - capH : py;
				ctx.fillStyle = '#5cb85c';
				ctx.fillRect(px - 4, capY, pw + 8, capH);
				ctx.fillStyle = '#80d47e';
				ctx.fillRect(px + 2, capY + 2, 10, capH - 4);
				ctx.fillStyle = '#3d8b3d';
				ctx.fillRect(px + pw - 10, capY + 2, 12, capH - 4);
				ctx.strokeStyle = '#2d5a2d';
				ctx.strokeRect(px - 4, capY, pw + 8, capH);
			};

			drawSegment(x, 0, PIPE_W, topH, true);
			drawSegment(x, bottomY, PIPE_W, bottomH, false);
		};

		const drawBird = (ctx: CanvasRenderingContext2D, y: number, vy: number, wingFrame: number) => {
			ctx.save();
			ctx.translate(BIRD_X, y);
			const angle = Math.max(-0.45, Math.min(1.25, vy / 520));
			ctx.rotate(angle);

			// Thân chim
			ctx.fillStyle = '#fadb14';
			ctx.strokeStyle = '#614700';
			ctx.lineWidth = 2;
			ctx.beginPath();
			ctx.ellipse(0, 0, BIRD_R + 2, BIRD_R - 1, 0, 0, Math.PI * 2);
			ctx.fill();
			ctx.stroke();

			// Bụng sáng
			ctx.fillStyle = '#fff566';
			ctx.beginPath();
			ctx.ellipse(-2, 4, 10, 6, 0, 0, Math.PI * 2);
			ctx.fill();

			// Cánh đập
			ctx.fillStyle = '#ffe58f';
			const wingY = wingFrame === 0 ? -2 : wingFrame === 1 ? 2 : 5;
			ctx.beginPath();
			ctx.ellipse(-6, wingY, 9, 5, -0.2, 0, Math.PI * 2);
			ctx.fill();
			ctx.stroke();

			// Mắt
			ctx.fillStyle = '#ffffff';
			ctx.beginPath();
			ctx.arc(7, -5, 6, 0, Math.PI * 2);
			ctx.fill();
			ctx.stroke();

			ctx.fillStyle = '#1f1f1f';
			ctx.beginPath();
			ctx.arc(9, -5, 2.5, 0, Math.PI * 2);
			ctx.fill();

			// Mỏ cam
			ctx.fillStyle = '#fa541c';
			ctx.beginPath();
			ctx.moveTo(13, -1);
			ctx.lineTo(24, 2);
			ctx.lineTo(13, 6);
			ctx.closePath();
			ctx.fill();
			ctx.stroke();

			ctx.restore();
		};

		const tick = (now: number) => {
			const g = engineRef.current;
			if (!g.lastTime) g.lastTime = now;
			const dt = Math.min(0.05, (now - g.lastTime) / 1000);
			g.lastTime = now;

			const cfg = DIFF_CFG[diffRef.current];

			// Cập nhật chuyển động
			if (g.status === 'idle') {
				g.birdY = PLAY_H / 2 - 20 + Math.sin(now / 220) * 8;
				g.groundOffset = (g.groundOffset + cfg.speed * 0.6 * dt) % 28;
				g.cloudOffset = (g.cloudOffset + 20 * dt) % (CANVAS_W + 120);
				g.wingFrame = Math.floor(now / 150) % 3;
			} else if (g.status === 'running') {
				g.birdVy += cfg.gravity * dt;
				g.birdY += g.birdVy * dt;
				g.groundOffset = (g.groundOffset + cfg.speed * dt) % 28;
				g.cloudOffset = (g.cloudOffset + 25 * dt) % (CANVAS_W + 120);
				g.wingFrame = Math.floor(now / 100) % 3;

				// Chạm trần hoặc đất
				if (g.birdY - BIRD_R < 0) {
					g.birdY = BIRD_R;
					g.birdVy = 0;
				}
				if (g.birdY + BIRD_R >= PLAY_H) {
					g.birdY = PLAY_H - BIRD_R;
					triggerGameOver();
				}

				// Sinh ống mới
				const lastPipe = g.pipes[g.pipes.length - 1];
				if (!lastPipe || CANVAS_W - lastPipe.x >= cfg.spawnDist) {
					const minGapY = 90 + cfg.gap / 2;
					const maxGapY = PLAY_H - 90 - cfg.gap / 2;
					const gapY = minGapY + Math.random() * (maxGapY - minGapY);
					g.pipes.push({
						x: CANVAS_W + 24,
						gapY,
						passed: false,
						moveDir: Math.random() > 0.5 ? 1 : -1,
					});
				}

				// Di chuyển ống, tính điểm & kiểm tra va chạm
				for (let i = g.pipes.length - 1; i >= 0; i -= 1) {
					const p = g.pipes[i];
					p.x -= cfg.speed * dt;

					if (cfg.movingPipes) {
						p.gapY += p.moveDir * 48 * dt;
						const minGapY = 85 + cfg.gap / 2;
						const maxGapY = PLAY_H - 85 - cfg.gap / 2;
						if (p.gapY < minGapY || p.gapY > maxGapY) p.moveDir *= -1;
					}

					if (!p.passed && p.x + PIPE_W < BIRD_X) {
						p.passed = true;
						g.score += 1;
						setScore(g.score);
						playSound(880, 110, 'sine', soundRef.current, 1180);
					}

					// Kiểm tra va chạm (hitbox thu gọn nhẹ 3px cho cảm giác mượt & công bằng)
					const hitR = BIRD_R - 3;
					const inPipeX = BIRD_X + hitR > p.x && BIRD_X - hitR < p.x + PIPE_W;
					if (inPipeX) {
						const topLimit = p.gapY - cfg.gap / 2;
						const bottomLimit = p.gapY + cfg.gap / 2;
						if (g.birdY - hitR < topLimit || g.birdY + hitR > bottomLimit) {
							triggerGameOver();
						}
					}

					if (p.x + PIPE_W < -20) {
						g.pipes.splice(i, 1);
					}
				}
			} else if (g.status === 'gameover' && g.birdY + BIRD_R < PLAY_H) {
				// Chim rơi xuống đất sau khi va ống
				g.birdVy += cfg.gravity * dt;
				g.birdY = Math.min(PLAY_H - BIRD_R, g.birdY + g.birdVy * dt);
			}

			// Vẽ Canvas
			const canvas = canvasRef.current;
			if (canvas) {
				const ctx = canvas.getContext('2d');
				if (ctx) {
					// Bầu trời gradient
					const skyGrad = ctx.createLinearGradient(0, 0, 0, PLAY_H);
					skyGrad.addColorStop(0, '#4ec0ca');
					skyGrad.addColorStop(1, '#bceef2');
					ctx.fillStyle = skyGrad;
					ctx.fillRect(0, 0, CANVAS_W, PLAY_H);

					// Mây trôi
					const cx1 = ((120 - g.cloudOffset) % (CANVAS_W + 120) + (CANVAS_W + 120)) % (CANVAS_W + 120) - 60;
					const cx2 = ((340 - g.cloudOffset * 0.7) % (CANVAS_W + 120) + (CANVAS_W + 120)) % (CANVAS_W + 120) - 60;
					drawCloud(ctx, cx1, 88, 1);
					drawCloud(ctx, cx2, 145, 0.8);

					// Đồi xa mờ
					ctx.fillStyle = '#9be09b';
					ctx.beginPath();
					ctx.moveTo(0, PLAY_H);
					ctx.quadraticCurveTo(120, PLAY_H - 65, 240, PLAY_H);
					ctx.quadraticCurveTo(360, PLAY_H - 55, CANVAS_W, PLAY_H);
					ctx.fill();

					// Ống cống
					g.pipes.forEach((p) => drawPipe(ctx, p.x, p.gapY, cfg.gap));

					// Mặt đất cuộn
					ctx.fillStyle = '#ded895';
					ctx.fillRect(0, PLAY_H, CANVAS_W, GROUND_H);
					ctx.fillStyle = '#73bf2e';
					ctx.fillRect(0, PLAY_H, CANVAS_W, 14);
					ctx.fillStyle = '#558b2f';
					for (let gx = -28; gx < CANVAS_W + 28; gx += 28) {
						ctx.fillRect(gx - g.groundOffset, PLAY_H + 2, 14, 10);
					}
					ctx.fillStyle = '#543847';
					ctx.fillRect(0, PLAY_H, CANVAS_W, 2);

					// Chim
					drawBird(ctx, g.birdY, g.status === 'idle' ? 0 : g.birdVy, g.wingFrame);

					// Điểm lớn giữa phía trên
					ctx.font = '900 44px system-ui, sans-serif';
					ctx.textAlign = 'center';
					ctx.lineWidth = 5;
					ctx.strokeStyle = '#262626';
					ctx.fillStyle = '#ffffff';
					ctx.strokeText(String(g.score), CANVAS_W / 2, 66);
					ctx.fillText(String(g.score), CANVAS_W / 2, 66);

					// Overlay hướng dẫn / Game Over
					if (g.status === 'idle') {
						ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
						ctx.fillRect(CANVAS_W / 2 - 155, PLAY_H / 2 + 34, 310, 44);
						ctx.fillStyle = '#ffffff';
						ctx.font = 'bold 15px system-ui, sans-serif';
						ctx.fillText('NHẤN SPACE / CLICK ĐỂ BAY', CANVAS_W / 2, PLAY_H / 2 + 61);
					} else if (g.status === 'gameover') {
						ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
						ctx.fillRect(CANVAS_W / 2 - 140, PLAY_H / 2 - 70, 280, 140);
						ctx.strokeStyle = '#ffffff';
						ctx.lineWidth = 2;
						ctx.strokeRect(CANVAS_W / 2 - 140, PLAY_H / 2 - 70, 280, 140);

						ctx.fillStyle = '#ffffff';
						ctx.font = '900 28px system-ui, sans-serif';
						ctx.fillText('GAME OVER', CANVAS_W / 2, PLAY_H / 2 - 26);

						ctx.font = '600 16px system-ui, sans-serif';
						ctx.fillText(`Điểm: ${g.score}   •   Kỷ lục: ${Math.max(highScoreRef.current, g.score)}`, CANVAS_W / 2, PLAY_H / 2 + 12);

						ctx.fillStyle = '#ffe58f';
						ctx.font = '14px system-ui, sans-serif';
						ctx.fillText('Nhấn Space hoặc Click để chơi lại', CANVAS_W / 2, PLAY_H / 2 + 48);
					}
				}
			}

			rafId = window.requestAnimationFrame(tick);
		};

		rafId = window.requestAnimationFrame(tick);
		return () => window.cancelAnimationFrame(rafId);
	}, []);

	const medal = getMedal(Math.max(score, highScore));

	return (
		<div style={{ padding: '16px 20px', background: '#f5f5f5', minHeight: 'calc(100vh - 60px)' }}>
			<Row gutter={[20, 20]} justify='center' align='top'>
				<Col xs={24} md={14} lg={11} xl={9}>
					<Card
						bordered={false}
						bodyStyle={{ padding: 14 }}
						style={{
							boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
							borderTop: `4px solid ${PRIMARY_COLOR}`,
							borderRadius: 8,
						}}
					>
						<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
							<Title level={4} style={{ margin: 0 }}>
								🐦 Flappy Bird
							</Title>
							<Space size={6}>
								{(['easy', 'normal', 'hard'] as Difficulty[]).map((d) => (
									<Button
										key={d}
										size='small'
										type={difficulty === d ? 'primary' : 'default'}
										onClick={() => resetGame(d)}
										style={difficulty === d ? { backgroundColor: PRIMARY_COLOR, borderColor: PRIMARY_COLOR } : undefined}
									>
										{DIFF_CFG[d].label}
									</Button>
								))}
								<SoundOutlined style={{ color: soundEnabled ? PRIMARY_COLOR : '#8c8c8c', marginLeft: 4 }} />
								<Switch size='small' checked={soundEnabled} onChange={setSoundEnabled} />
							</Space>
						</div>

						<div
							style={{
								width: '100%',
								maxWidth: CANVAS_W,
								margin: '0 auto',
								borderRadius: 8,
								overflow: 'hidden',
								border: '2px solid #262626',
								cursor: 'pointer',
								userSelect: 'none',
							}}
							onClick={flap}
						>
							<canvas
								ref={canvasRef}
								width={CANVAS_W}
								height={CANVAS_H}
								style={{ width: '100%', height: 'auto', display: 'block' }}
							/>
						</div>
					</Card>
				</Col>

				<Col xs={24} md={10} lg={8} xl={6}>
					<Card
						bordered={false}
						title={
							<Space>
								<TrophyOutlined style={{ color: '#faad14' }} />
								<span>Thành tích</span>
							</Space>
						}
						style={{ boxShadow: '0 8px 24px rgba(0,0,0,0.08)', borderRadius: 8 }}
					>
						<Row gutter={[12, 16]}>
							<Col span={12}>
								<Statistic title='Điểm hiện tại' value={score} valueStyle={{ fontWeight: 700 }} />
							</Col>
							<Col span={12}>
								<Statistic
									title='Kỷ lục (HI)'
									value={Math.max(highScore, score)}
									valueStyle={{ color: PRIMARY_COLOR, fontWeight: 700 }}
								/>
							</Col>
							<Col span={12}>
								<Statistic title='Tổng lượt bay' value={totalGames} />
							</Col>
							<Col span={12}>
								<Text type='secondary' style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>
									Huy chương cao nhất
								</Text>
								{medal ? (
									<Tag color={medal.color} style={{ fontWeight: 600 }}>
										{medal.label}
									</Tag>
								) : (
									<Text type='secondary'>Chưa đạt (10+)</Text>
								)}
							</Col>
						</Row>

						<div style={{ marginTop: 18 }}>
							<Space direction='vertical' style={{ width: '100%' }} size={8}>
								<Button
									type='primary'
									block
									icon={<ThunderboltOutlined />}
									onClick={flap}
									style={{ backgroundColor: PRIMARY_COLOR, borderColor: PRIMARY_COLOR, fontWeight: 600 }}
								>
									Vỗ cánh (Space)
								</Button>
								{gameState === 'gameover' && (
									<Button block icon={<ReloadOutlined />} onClick={() => resetGame()}>
										Chơi lại
									</Button>
								)}
							</Space>
						</div>
					</Card>
				</Col>
			</Row>
		</div>
	);
};

export default FlappyBirdGame;
