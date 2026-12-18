import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Card, Button, Space, Tag, Typography, Switch, Row, Col, Statistic } from 'antd';
import {
	ReloadOutlined,
	SoundOutlined,
	TrophyOutlined,
	ThunderboltOutlined,
	ArrowUpOutlined,
	ArrowDownOutlined,
} from '@ant-design/icons';

const { Title, Text } = Typography;

const CANVAS_W = 840;
const CANVAS_H = 260;
const GROUND_Y = 218;
const GRAVITY = 2150; // px/s^2
const JUMP_VELOCITY = -730; // px/s
const FAST_FALL_GRAVITY = 4800;
const BASE_SPEED = 360; // px/s
const MAX_SPEED = 860;
const PRIMARY_COLOR = '#D93523';

interface Obstacle {
	x: number;
	y: number;
	w: number;
	h: number;
	type: 'cactus_small' | 'cactus_tall' | 'cactus_group' | 'bird';
	wingFrame?: number;
}

interface Cloud {
	x: number;
	y: number;
	speed: number;
	scale: number;
}

interface GroundBump {
	x: number;
	w: number;
	yOffset: number;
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

// Retro Web Audio beep (không cần file âm thanh ngoài)
function playBeep(freq: number, durationMs: number, type: OscillatorType = 'square', enabled = true) {
	if (!enabled) return;
	try {
		const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
		if (!AudioCtx) return;
		const ctx = new AudioCtx();
		const osc = ctx.createOscillator();
		const gain = ctx.createGain();
		osc.type = type;
		osc.frequency.setValueAtTime(freq, ctx.currentTime);
		gain.gain.setValueAtTime(0.06, ctx.currentTime);
		gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
		osc.connect(gain);
		gain.connect(ctx.destination);
		osc.start();
		osc.stop(ctx.currentTime + durationMs / 1000);
		setTimeout(() => ctx.close().catch(() => {}), durationMs + 50);
	} catch {
		// Bỏ qua nếu trình duyệt chặn autoplay audio
	}
}

const KhungLongGame: React.FC = () => {
	const canvasRef = useRef<HTMLCanvasElement | null>(null);

	const [score, setScore] = useState(0);
	const [highScore, setHighScore] = useState(() => safeLoadNumber('dino_high_score', 0));
	const [totalRuns, setTotalRuns] = useState(() => safeLoadNumber('dino_total_runs', 0));
	const [speedMultiplier, setSpeedMultiplier] = useState(1.0);
	const [gameState, setGameState] = useState<'idle' | 'running' | 'gameover'>('idle');
	const [soundEnabled, setSoundEnabled] = useState(true);

	const soundRef = useRef(soundEnabled);
	soundRef.current = soundEnabled;
	const highScoreRef = useRef(highScore);
	highScoreRef.current = highScore;

	// Trạng thái nội bộ 60fps của game (dùng ref để tránh re-render React mỗi frame)
	const engineRef = useRef({
		status: 'idle' as 'idle' | 'running' | 'gameover',
		dino: {
			x: 64,
			y: GROUND_Y - 48,
			vy: 0,
			w: 42,
			h: 48,
			ducking: false,
			onGround: true,
			legTimer: 0,
			legFrame: 0,
		},
		speed: BASE_SPEED,
		distance: 0,
		score: 0,
		lastMilestone: 0,
		milestoneFlashTimer: 0,
		obstacles: [] as Obstacle[],
		spawnTimer: 1.1,
		clouds: [
			{ x: 180, y: 52, speed: 32, scale: 1 },
			{ x: 460, y: 38, speed: 24, scale: 0.85 },
			{ x: 720, y: 68, speed: 40, scale: 1.1 },
		] as Cloud[],
		bumps: Array.from({ length: 24 }, (_, i) => ({
			x: i * 40 + Math.random() * 20,
			w: 4 + Math.floor(Math.random() * 10),
			yOffset: 4 + Math.floor(Math.random() * 10),
		})) as GroundBump[],
		keys: { down: false },
		nightBlend: 0, // 0 = ngày, 1 = đêm
		lastTime: 0,
	});

	const resetAndStart = useCallback(() => {
		const g = engineRef.current;
		g.status = 'running';
		g.dino = {
			x: 64,
			y: GROUND_Y - 48,
			vy: 0,
			w: 42,
			h: 48,
			ducking: false,
			onGround: true,
			legTimer: 0,
			legFrame: 0,
		};
		g.speed = BASE_SPEED;
		g.distance = 0;
		g.score = 0;
		g.lastMilestone = 0;
		g.milestoneFlashTimer = 0;
		g.obstacles = [];
		g.spawnTimer = 0.9;
		g.nightBlend = 0;
		setScore(0);
		setSpeedMultiplier(1.0);
		setGameState('running');
		playBeep(520, 70, 'square', soundRef.current);
	}, []);

	const triggerJump = useCallback(() => {
		const g = engineRef.current;
		if (g.status === 'idle' || g.status === 'gameover') {
			resetAndStart();
			return;
		}
		if (g.dino.onGround) {
			g.dino.vy = JUMP_VELOCITY;
			g.dino.onGround = false;
			g.dino.ducking = false;
			playBeep(620, 65, 'square', soundRef.current);
		}
	}, [resetAndStart]);

	const setDucking = useCallback((active: boolean) => {
		const g = engineRef.current;
		g.keys.down = active;
		if (g.status === 'running') {
			g.dino.ducking = active && g.dino.onGround;
		}
	}, []);

	// Điều khiển bằng bàn phím
	useEffect(() => {
		const onKeyDown = (e: KeyboardEvent) => {
			if (document.activeElement?.tagName === 'INPUT') return;
			if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
				e.preventDefault();
				triggerJump();
			} else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
				e.preventDefault();
				setDucking(true);
			} else if (e.code === 'Enter' && engineRef.current.status !== 'running') {
				e.preventDefault();
				resetAndStart();
			}
		};
		const onKeyUp = (e: KeyboardEvent) => {
			if (e.code === 'ArrowDown' || e.code === 'KeyS') {
				setDucking(false);
			}
		};
		window.addEventListener('keydown', onKeyDown);
		window.addEventListener('keyup', onKeyUp);
		return () => {
			window.removeEventListener('keydown', onKeyDown);
			window.removeEventListener('keyup', onKeyUp);
		};
	}, [triggerJump, setDucking, resetAndStart]);

	// Vòng lặp chính 60fps trên Canvas
	useEffect(() => {
		let rafId = 0;

		const spawnObstacle = () => {
			const g = engineRef.current;
			const allowBird = g.score >= 250;
			const roll = Math.random();

			if (allowBird && roll < 0.28) {
				// Thằn lằn bay ở 3 độ cao: thấp (nhảy qua), giữa (cúi hoặc nhảy), cao (cúi qua)
				const heights = [GROUND_Y - 36, GROUND_Y - 62, GROUND_Y - 86];
				const y = heights[Math.floor(Math.random() * heights.length)];
				g.obstacles.push({
					x: CANVAS_W + 20,
					y,
					w: 44,
					h: 28,
					type: 'bird',
					wingFrame: 0,
				});
			} else if (roll < 0.55) {
				g.obstacles.push({
					x: CANVAS_W + 20,
					y: GROUND_Y - 38,
					w: 22,
					h: 38,
					type: 'cactus_small',
				});
			} else if (roll < 0.8) {
				g.obstacles.push({
					x: CANVAS_W + 20,
					y: GROUND_Y - 52,
					w: 28,
					h: 52,
					type: 'cactus_tall',
				});
			} else {
				g.obstacles.push({
					x: CANVAS_W + 20,
					y: GROUND_Y - 42,
					w: 50,
					h: 42,
					type: 'cactus_group',
				});
			}

			// Khoảng cách sinh chướng ngại vật tự điều chỉnh theo tốc độ để luôn nhảy qua được
			const minGapSec = Math.max(0.62, 420 / g.speed);
			const maxGapSec = Math.max(1.15, 760 / g.speed);
			g.spawnTimer = minGapSec + Math.random() * (maxGapSec - minGapSec);
		};

		const drawDino = (ctx: CanvasRenderingContext2D, ink: string, bg: string) => {
			const d = engineRef.current.dino;
			const isDead = engineRef.current.status === 'gameover';
			ctx.fillStyle = ink;

			if (d.ducking && d.onGround) {
				// Tư thế cúi (thấp, dài hơn)
				const x = Math.round(d.x);
				const y = Math.round(GROUND_Y - 30);
				// Thân & đuôi
				ctx.fillRect(x, y + 6, 36, 16);
				ctx.fillRect(x - 6, y + 4, 8, 10);
				// Đầu đưa về trước
				ctx.fillRect(x + 32, y + 2, 22, 16);
				ctx.fillRect(x + 48, y + 12, 8, 5);
				// Mắt
				ctx.fillStyle = bg;
				ctx.fillRect(x + 38, y + 5, 4, 4);
				// Chân chạy
				ctx.fillStyle = ink;
				if (d.legFrame === 0) {
					ctx.fillRect(x + 10, y + 22, 6, 8);
					ctx.fillRect(x + 24, y + 22, 6, 5);
				} else {
					ctx.fillRect(x + 10, y + 22, 6, 5);
					ctx.fillRect(x + 24, y + 22, 6, 8);
				}
				return;
			}

			// Tư thế đứng / chạy / nhảy
			const x = Math.round(d.x);
			const y = Math.round(d.y);
			// Đầu
			ctx.fillRect(x + 18, y, 24, 18);
			ctx.fillRect(x + 22, y - 2, 18, 4);
			// Hàm dưới
			ctx.fillRect(x + 26, y + 18, 14, 4);
			// Cổ & thân
			ctx.fillRect(x + 10, y + 16, 20, 20);
			ctx.fillRect(x + 4, y + 20, 10, 14);
			// Đuôi
			ctx.fillRect(x - 4, y + 16, 8, 10);
			ctx.fillRect(x - 8, y + 12, 6, 8);
			// Tay nhỏ
			ctx.fillRect(x + 30, y + 23, 7, 4);
			ctx.fillRect(x + 35, y + 25, 3, 5);

			// Mắt
			ctx.fillStyle = bg;
			if (isDead) {
				ctx.fillRect(x + 23, y + 4, 6, 6);
				ctx.fillStyle = ink;
				ctx.fillRect(x + 25, y + 6, 2, 2);
			} else {
				ctx.fillRect(x + 24, y + 4, 4, 4);
			}

			// Chân
			ctx.fillStyle = ink;
			if (!d.onGround || engineRef.current.status !== 'running') {
				ctx.fillRect(x + 12, y + 36, 6, 12);
				ctx.fillRect(x + 22, y + 36, 6, 12);
				ctx.fillRect(x + 12, y + 45, 9, 3);
				ctx.fillRect(x + 22, y + 45, 9, 3);
			} else if (d.legFrame === 0) {
				ctx.fillRect(x + 12, y + 36, 6, 12);
				ctx.fillRect(x + 12, y + 45, 9, 3);
				ctx.fillRect(x + 22, y + 36, 6, 7);
			} else {
				ctx.fillRect(x + 12, y + 36, 6, 7);
				ctx.fillRect(x + 22, y + 36, 6, 12);
				ctx.fillRect(x + 22, y + 45, 9, 3);
			}
		};

		const drawCactus = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, ink: string) => {
			ctx.fillStyle = ink;
			const cx = Math.round(x + w / 2 - 4);
			ctx.fillRect(cx, y, 8, h);
			// Nhánh trái
			ctx.fillRect(cx - 7, y + Math.round(h * 0.28), 7, 5);
			ctx.fillRect(cx - 7, y + Math.round(h * 0.14), 4, Math.round(h * 0.18));
			// Nhánh phải
			ctx.fillRect(cx + 8, y + Math.round(h * 0.42), 7, 5);
			ctx.fillRect(cx + 11, y + Math.round(h * 0.24), 4, Math.round(h * 0.22));
		};

		const drawObstacle = (ctx: CanvasRenderingContext2D, ob: Obstacle, ink: string) => {
			if (ob.type === 'bird') {
				ctx.fillStyle = ink;
				const x = Math.round(ob.x);
				const y = Math.round(ob.y);
				// Đầu & mỏ
				ctx.fillRect(x, y + 10, 14, 7);
				ctx.fillRect(x + 6, y + 6, 10, 8);
				// Thân & đuôi
				ctx.fillRect(x + 14, y + 11, 22, 9);
				ctx.fillRect(x + 34, y + 14, 10, 4);
				// Cánh đập lên / xuống
				if ((ob.wingFrame || 0) === 0) {
					ctx.fillRect(x + 16, y, 12, 11);
					ctx.fillRect(x + 20, y - 4, 6, 6);
				} else {
					ctx.fillRect(x + 16, y + 20, 12, 10);
					ctx.fillRect(x + 20, y + 28, 6, 4);
				}
			} else if (ob.type === 'cactus_group') {
				drawCactus(ctx, ob.x, ob.y + 4, 22, ob.h - 4, ink);
				drawCactus(ctx, ob.x + 22, ob.y, 26, ob.h, ink);
			} else {
				drawCactus(ctx, ob.x, ob.y, ob.w, ob.h, ink);
			}
		};

		const drawCloud = (ctx: CanvasRenderingContext2D, c: Cloud, color: string) => {
			ctx.fillStyle = color;
			const s = c.scale;
			ctx.fillRect(c.x, c.y, 44 * s, 10 * s);
			ctx.fillRect(c.x + 8 * s, c.y - 6 * s, 26 * s, 8 * s);
			ctx.fillRect(c.x + 16 * s, c.y - 10 * s, 12 * s, 6 * s);
		};

		const tick = (now: number) => {
			const g = engineRef.current;
			if (!g.lastTime) g.lastTime = now;
			const dt = Math.min(0.05, (now - g.lastTime) / 1000);
			g.lastTime = now;

			// Cập nhật logic khi đang chạy
			if (g.status === 'running') {
				g.speed = Math.min(MAX_SPEED, BASE_SPEED + g.score * 0.36);
				g.distance += g.speed * dt;
				const nextScore = Math.floor(g.distance / 22);

				if (nextScore !== g.score) {
					g.score = nextScore;
					setScore(nextScore);
					setSpeedMultiplier(Math.round((g.speed / BASE_SPEED) * 10) / 10);

					// Chớp điểm & phát tiếng mỗi 100 điểm
					if (nextScore > 0 && Math.floor(nextScore / 100) > g.lastMilestone) {
						g.lastMilestone = Math.floor(nextScore / 100);
						g.milestoneFlashTimer = 0.8;
						playBeep(880, 90, 'square', soundRef.current);
					}
				}

				if (g.milestoneFlashTimer > 0) {
					g.milestoneFlashTimer = Math.max(0, g.milestoneFlashTimer - dt);
				}

				// Chu kỳ Ngày / Đêm mỗi 700 điểm
				const isNightCycle = Math.floor(g.score / 700) % 2 === 1;
				const targetBlend = isNightCycle ? 1 : 0;
				g.nightBlend += (targetBlend - g.nightBlend) * Math.min(1, dt * 3);

				// Vật lý khủng long
				const d = g.dino;
				const gravity = !d.onGround && g.keys.down ? FAST_FALL_GRAVITY : GRAVITY;
				if (!d.onGround) {
					d.vy += gravity * dt;
					d.y += d.vy * dt;
					if (d.y >= GROUND_Y - d.h) {
						d.y = GROUND_Y - d.h;
						d.vy = 0;
						d.onGround = true;
						d.ducking = g.keys.down;
					}
				} else {
					d.ducking = g.keys.down;
				}

				d.legTimer += dt * (g.speed / BASE_SPEED);
				if (d.legTimer >= 0.095) {
					d.legTimer = 0;
					d.legFrame = d.legFrame === 0 ? 1 : 0;
				}

				// Mây & mặt đất
				for (const c of g.clouds) {
					c.x -= c.speed * dt;
					if (c.x < -70) {
						c.x = CANVAS_W + 30 + Math.random() * 120;
						c.y = 26 + Math.random() * 75;
					}
				}
				for (const b of g.bumps) {
					b.x -= g.speed * dt;
					if (b.x < -20) b.x = CANVAS_W + Math.random() * 40;
				}

				// Sinh & di chuyển chướng ngại vật
				g.spawnTimer -= dt;
				if (g.spawnTimer <= 0) spawnObstacle();

				for (let i = g.obstacles.length - 1; i >= 0; i -= 1) {
					const ob = g.obstacles[i];
					const speedFactor = ob.type === 'bird' ? 1.12 : 1;
					ob.x -= g.speed * speedFactor * dt;
					if (ob.type === 'bird') {
						ob.wingFrame = Math.floor(now / 180) % 2;
					}
					if (ob.x + ob.w < -40) {
						g.obstacles.splice(i, 1);
					}
				}

				// Kiểm tra va chạm (hitbox thu gọn nhẹ để công bằng như Chrome Dino thật)
				const dinoBox = d.ducking && d.onGround
					? { x: d.x + 6, y: GROUND_Y - 26, w: 42, h: 24 }
					: { x: d.x + 8, y: d.y + 6, w: 26, h: 38 };

				for (const ob of g.obstacles) {
					const pad = 5;
					const hit =
						dinoBox.x < ob.x + ob.w - pad &&
						dinoBox.x + dinoBox.w > ob.x + pad &&
						dinoBox.y < ob.y + ob.h - pad &&
						dinoBox.y + dinoBox.h > ob.y + pad;

					if (hit) {
						g.status = 'gameover';
						setGameState('gameover');
						playBeep(190, 220, 'sawtooth', soundRef.current);

						setTotalRuns((prev) => {
							const next = prev + 1;
							localStorage.setItem('dino_total_runs', String(next));
							return next;
						});

						if (g.score > highScoreRef.current) {
							setHighScore(g.score);
							localStorage.setItem('dino_high_score', String(g.score));
						}
						break;
					}
				}
			}

			// Vẽ Canvas
			const canvas = canvasRef.current;
			if (canvas) {
				const ctx = canvas.getContext('2d');
				if (ctx) {
					const nb = g.nightBlend;
					const bgVal = Math.round(247 - nb * 219); // #f7f7f7 -> #1c1c1c
					const inkVal = Math.round(83 + nb * 155); // #535353 -> #eeeeee
					const bg = `rgb(${bgVal}, ${bgVal}, ${bgVal})`;
					const ink = `rgb(${inkVal}, ${inkVal}, ${inkVal})`;
					const cloudColor = nb > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(83,83,83,0.16)';

					ctx.fillStyle = bg;
					ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

					// Trăng & sao vào ban đêm
					if (nb > 0.25) {
						ctx.fillStyle = `rgba(255, 255, 255, ${nb * 0.75})`;
						ctx.beginPath();
						ctx.arc(690, 54, 14, 0, Math.PI * 2);
						ctx.fill();
						ctx.fillStyle = bg;
						ctx.beginPath();
						ctx.arc(696, 50, 12, 0, Math.PI * 2);
						ctx.fill();

						ctx.fillStyle = `rgba(255, 255, 255, ${nb * 0.6})`;
						const stars = [
							[140, 42],
							[290, 74],
							[440, 36],
							[580, 62],
							[770, 48],
						];
						stars.forEach(([sx, sy]) => ctx.fillRect(sx, sy, 3, 3));
					}

					// Mây
					g.clouds.forEach((c) => drawCloud(ctx, c, cloudColor));

					// Đường chân trời & sỏi đất
					ctx.fillStyle = ink;
					ctx.fillRect(0, GROUND_Y, CANVAS_W, 2);
					for (const b of g.bumps) {
						ctx.fillRect(b.x, GROUND_Y + b.yOffset, b.w, 2);
					}

					// Chướng ngại vật & Khủng long
					g.obstacles.forEach((ob) => drawObstacle(ctx, ob, ink));
					drawDino(ctx, ink, bg);

					// HUD Điểm góc phải trên kiểu Google Dino
					ctx.font = 'bold 18px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
					ctx.textAlign = 'right';
					const hiText = `HI ${String(Math.max(highScoreRef.current, g.score)).padStart(5, '0')}`;
					const scoreText = String(g.score).padStart(5, '0');
					ctx.fillStyle = nb > 0.5 ? 'rgba(255,255,255,0.55)' : 'rgba(83,83,83,0.55)';
					ctx.fillText(hiText, CANVAS_W - 92, 32);

					const hideForFlash = g.milestoneFlashTimer > 0 && Math.floor(g.milestoneFlashTimer * 10) % 2 === 0;
					if (!hideForFlash) {
						ctx.fillStyle = ink;
						ctx.fillText(scoreText, CANVAS_W - 20, 32);
					}

					// Overlay lúc chưa bắt đầu hoặc Game Over
					ctx.textAlign = 'center';
					if (g.status === 'idle') {
						ctx.fillStyle = ink;
						ctx.font = 'bold 18px system-ui, sans-serif';
						ctx.fillText('NHẤN SPACE / ↑ HOẶC CHẠM ĐỂ BẮT ĐẦU', CANVAS_W / 2, 112);
					} else if (g.status === 'gameover') {
						ctx.fillStyle = ink;
						ctx.font = 'bold 24px ui-monospace, monospace';
						ctx.fillText('G A M E   O V E R', CANVAS_W / 2, 102);
						ctx.font = '14px system-ui, sans-serif';
						ctx.fillText('Nhấn Space hoặc nút Chơi lại để tiếp tục', CANVAS_W / 2, 130);
					}
				}
			}

			rafId = window.requestAnimationFrame(tick);
		};

		rafId = window.requestAnimationFrame(tick);
		return () => window.cancelAnimationFrame(rafId);
	}, []);

	return (
		<div style={{ padding: '16px 20px', background: '#f5f5f5', minHeight: 'calc(100vh - 60px)' }}>
			<Row justify='center'>
				<Col xs={24} lg={20} xl={16}>
					<Card
						bordered={false}
						style={{
							boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
							borderTop: `4px solid ${PRIMARY_COLOR}`,
							borderRadius: 8,
						}}
					>
						<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
							<div>
								<Title level={4} style={{ margin: 0 }}>
									🦖 Dinorun
								</Title>
								<Text type='secondary' style={{ fontSize: 12 }}>
									Phím <strong>Space / ↑</strong> để nhảy • <strong>↓ / S</strong> để cúi né thằn lằn bay
								</Text>
							</div>
							<Space size={12}>
								<Tag color='volcano' icon={<ThunderboltOutlined />}>
									Tốc độ {speedMultiplier.toFixed(1)}x
								</Tag>
								<Space size={4}>
									<SoundOutlined style={{ color: soundEnabled ? PRIMARY_COLOR : '#8c8c8c' }} />
									<Switch size='small' checked={soundEnabled} onChange={setSoundEnabled} />
								</Space>
							</Space>
						</div>

						{/* Sân chơi Canvas */}
						<div
							style={{
								width: '100%',
								borderRadius: 8,
								overflow: 'hidden',
								border: '2px solid #d9d9d9',
								background: '#f7f7f7',
								cursor: 'pointer',
								userSelect: 'none',
							}}
							onClick={triggerJump}
						>
							<canvas
								ref={canvasRef}
								width={CANVAS_W}
								height={CANVAS_H}
								style={{ width: '100%', height: 'auto', display: 'block' }}
							/>
						</div>

						{/* Nút điều khiển nhanh (hữu ích cho mobile / chuột) */}
						<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginTop: 14 }}>
							<Space>
								<Button
									type='primary'
									icon={<ArrowUpOutlined />}
									onClick={triggerJump}
									style={{ backgroundColor: PRIMARY_COLOR, borderColor: PRIMARY_COLOR }}
								>
									Nhảy (Space)
								</Button>
								<Button
									icon={<ArrowDownOutlined />}
									onMouseDown={() => setDucking(true)}
									onMouseUp={() => setDucking(false)}
									onMouseLeave={() => setDucking(false)}
									onTouchStart={(e) => {
										e.preventDefault();
										setDucking(true);
									}}
									onTouchEnd={() => setDucking(false)}
									disabled={gameState !== 'running'}
								>
									Cúi (↓)
								</Button>
							</Space>

							{gameState === 'gameover' && (
								<Button
									type='primary'
									icon={<ReloadOutlined />}
									onClick={resetAndStart}
									style={{ backgroundColor: '#1f1f1f', borderColor: '#1f1f1f' }}
								>
									Chơi lại
								</Button>
							)}
						</div>

						{/* Thống kê gọn bên dưới */}
						<Row gutter={[16, 12]} style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid #f0f0f0' }}>
							<Col xs={8}>
								<Statistic title='Điểm hiện tại' value={score} valueStyle={{ fontWeight: 700 }} />
							</Col>
							<Col xs={8}>
								<Statistic
									title='Kỷ lục (HI)'
									value={Math.max(highScore, score)}
									prefix={<TrophyOutlined style={{ color: '#faad14' }} />}
									valueStyle={{ color: PRIMARY_COLOR, fontWeight: 700 }}
								/>
							</Col>
							<Col xs={8}>
								<Statistic title='Tổng lượt chạy' value={totalRuns} />
							</Col>
						</Row>
					</Card>
				</Col>
			</Row>
		</div>
	);
};

export default KhungLongGame;
