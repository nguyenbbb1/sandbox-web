import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Card, Button, Table, Typography, Space, Tag, Row, Col, Statistic, Progress, Switch, Tooltip } from 'antd';
import {
	TrophyOutlined,
	FireOutlined,
	RobotOutlined,
	ReloadOutlined,
	DeleteOutlined,
	ThunderboltOutlined,
} from '@ant-design/icons';
import paperImg from './image/paper.png';
import rockImg from './image/rock.png';
import scissorsImg from './image/scissors.png';

const { Title, Text } = Typography;

type Choice = 'Kéo' | 'Búa' | 'Bao';
type Result = 'Thắng' | 'Thua' | 'Hòa';
type MatchMode = 'endless' | 'bo3' | 'bo5';
type AiMode = 'random' | 'smart';

interface GameHistory {
	key: number;
	playerChoice: Choice;
	computerChoice: Choice;
	result: Result;
	time: string;
}

const CHOICES: Choice[] = ['Kéo', 'Búa', 'Bao'];

const CHOICE_MAP: Record<Choice, { img: string; hotkey: string }> = {
	Kéo: { img: scissorsImg, hotkey: '1' },
	Búa: { img: rockImg, hotkey: '2' },
	Bao: { img: paperImg, hotkey: '3' },
};

const COUNTER_OF: Record<Choice, Choice> = {
	Kéo: 'Búa',
	Búa: 'Bao',
	Bao: 'Kéo',
};

const PRIMARY_COLOR = '#D93523';

function safeLoadHistory(): GameHistory[] {
	try {
		const raw = localStorage.getItem('keobuabao_history');
		return raw ? (JSON.parse(raw) as GameHistory[]) : [];
	} catch {
		return [];
	}
}

function judgeRound(player: Choice, computer: Choice): Result {
	if (player === computer) return 'Hòa';
	if (
		(player === 'Búa' && computer === 'Kéo') ||
		(player === 'Kéo' && computer === 'Bao') ||
		(player === 'Bao' && computer === 'Búa')
	) {
		return 'Thắng';
	}
	return 'Thua';
}

/**
 * AI Đọc bài (Markov 1-step + Tần suất gần nhất):
 * Phân tích 12 lượt gần nhất để dự đoán thói quen ra tay tiếp theo của người chơi.
 */
function pickSmartAiChoice(history: GameHistory[]): Choice {
	if (history.length < 3 || Math.random() < 0.25) {
		return CHOICES[Math.floor(Math.random() * CHOICES.length)];
	}

	const recent = history.slice(0, 12);
	const lastPlayerChoice = recent[0].playerChoice;

	// 1. Đếm chuyển trạng thái (sau khi ra lastPlayerChoice, người chơi thường ra gì?)
	const trans: Record<Choice, number> = { Kéo: 0, Búa: 0, Bao: 0 };
	for (let i = 1; i < recent.length; i += 1) {
		if (recent[i].playerChoice === lastPlayerChoice) {
			trans[recent[i - 1].playerChoice] += 1;
		}
	}
	const maxTrans = Math.max(trans.Kéo, trans.Búa, trans.Bao);
	if (maxTrans >= 2) {
		const predicted = CHOICES.find((c) => trans[c] === maxTrans)!;
		return COUNTER_OF[predicted];
	}

	// 2. Fallback: đếm tần suất tổng trong 12 lượt gần nhất
	const freq: Record<Choice, number> = { Kéo: 0, Búa: 0, Bao: 0 };
	recent.forEach((h) => {
		freq[h.playerChoice] += 1;
	});
	const predicted = CHOICES.reduce((best, cur) => (freq[cur] > freq[best] ? cur : best), 'Kéo' as Choice);
	return COUNTER_OF[predicted];
}

const KeoBuaBao: React.FC = () => {
	const [history, setHistory] = useState<GameHistory[]>(() => safeLoadHistory());
	const [playerCurrent, setPlayerCurrent] = useState<Choice | null>(null);
	const [computerCurrent, setComputerCurrent] = useState<Choice | null>(null);
	const [lastResult, setLastResult] = useState<Result | null>(null);
	const [isShaking, setIsShaking] = useState(false);

	const [matchMode, setMatchMode] = useState<MatchMode>('endless');
	const [aiMode, setAiMode] = useState<AiMode>('smart');
	const [instantMode, setInstantMode] = useState<boolean>(false);

	// Tỷ số riêng cho chế độ đấu giải BO3 / BO5
	const [matchScore, setMatchScore] = useState<{ player: number; bot: number }>({ player: 0, bot: 0 });
	const [matchWinner, setMatchWinner] = useState<'player' | 'bot' | null>(null);

	const timerRef = useRef<number | null>(null);

	useEffect(() => {
		localStorage.setItem('keobuabao_history', JSON.stringify(history));
	}, [history]);

	useEffect(() => {
		return () => {
			if (timerRef.current) window.clearTimeout(timerRef.current);
		};
	}, []);

	const targetWins = matchMode === 'bo3' ? 2 : matchMode === 'bo5' ? 3 : 0;

	const resetMatch = (nextMode: MatchMode = matchMode) => {
		setMatchMode(nextMode);
		setMatchScore({ player: 0, bot: 0 });
		setMatchWinner(null);
		setPlayerCurrent(null);
		setComputerCurrent(null);
		setLastResult(null);
	};

	const onPlay = useCallback(
		(playerChoice: Choice) => {
			if (isShaking || matchWinner) return;

			const computerChoice =
				aiMode === 'smart'
					? pickSmartAiChoice(history)
					: CHOICES[Math.floor(Math.random() * CHOICES.length)];

			const finalizeRound = () => {
				const result = judgeRound(playerChoice, computerChoice);
				setPlayerCurrent(playerChoice);
				setComputerCurrent(computerChoice);
				setLastResult(result);
				setIsShaking(false);

				const newEntry: GameHistory = {
					key: Date.now(),
					playerChoice,
					computerChoice,
					result,
					time: new Date().toLocaleTimeString(),
				};
				setHistory((prev) => [newEntry, ...prev.slice(0, 99)]);

				if (targetWins > 0) {
					setMatchScore((prev) => {
						const nextPlayer = result === 'Thắng' ? prev.player + 1 : prev.player;
						const nextBot = result === 'Thua' ? prev.bot + 1 : prev.bot;
						if (nextPlayer >= targetWins) setMatchWinner('player');
						else if (nextBot >= targetWins) setMatchWinner('bot');
						return { player: nextPlayer, bot: nextBot };
					});
				}
			};

			if (instantMode) {
				finalizeRound();
			} else {
				setIsShaking(true);
				setLastResult(null);
				timerRef.current = window.setTimeout(finalizeRound, 320);
			}
		},
		[isShaking, matchWinner, aiMode, history, targetWins, instantMode],
	);

	// Phím tắt 1 (Kéo), 2 (Búa), 3 (Bao)
	useEffect(() => {
		const handleKeyDown = (e: KeyboardEvent) => {
			if (document.activeElement?.tagName === 'INPUT') return;
			if (e.key === '1') onPlay('Kéo');
			else if (e.key === '2') onPlay('Búa');
			else if (e.key === '3') onPlay('Bao');
		};
		window.addEventListener('keydown', handleKeyDown);
		return () => window.removeEventListener('keydown', handleKeyDown);
	}, [onPlay]);

	const stats = useMemo(() => {
		let wins = 0;
		let losses = 0;
		let draws = 0;
		let currentStreak = 0;
		let bestStreak = 0;
		let running = 0;
		const dist: Record<Choice, number> = { Kéo: 0, Búa: 0, Bao: 0 };

		for (let i = history.length - 1; i >= 0; i -= 1) {
			const h = history[i];
			dist[h.playerChoice] += 1;
			if (h.result === 'Thắng') {
				wins += 1;
				running += 1;
				if (running > bestStreak) bestStreak = running;
			} else if (h.result === 'Thua') {
				losses += 1;
				running = 0;
			} else {
				draws += 1;
			}
		}
		currentStreak = running;
		const total = history.length;
		const winRate = total > 0 ? Math.round((wins / total) * 100) : 0;
		return { wins, losses, draws, total, winRate, currentStreak, bestStreak, dist };
	}, [history]);

	const clearHistory = () => {
		setHistory([]);
		localStorage.removeItem('keobuabao_history');
	};

	const columns = [
		{ title: 'Giờ', dataIndex: 'time', key: 'time', align: 'center' as const, width: 90 },
		{ title: 'Bạn', dataIndex: 'playerChoice', key: 'playerChoice', align: 'center' as const },
		{ title: 'Máy', dataIndex: 'computerChoice', key: 'computerChoice', align: 'center' as const },
		{
			title: 'Kết quả',
			dataIndex: 'result',
			key: 'result',
			align: 'center' as const,
			render: (res: Result) => (
				<Tag color={res === 'Thắng' ? 'green' : res === 'Thua' ? 'red' : 'gold'} style={{ marginRight: 0 }}>
					{res.toUpperCase()}
				</Tag>
			),
		},
	];

	const getBoxBorder = (side: 'player' | 'bot') => {
		if (!lastResult || isShaking) return '#e8e8e8';
		if (lastResult === 'Hòa') return '#faad14';
		if (side === 'player') return lastResult === 'Thắng' ? '#52c41a' : '#ff4d4f';
		return lastResult === 'Thua' ? '#52c41a' : '#ff4d4f';
	};

	return (
		<div style={{ padding: '16px 20px', background: '#f5f5f5', minHeight: 'calc(100vh - 60px)' }}>
			<Row gutter={[20, 20]} justify='center' align='top'>
				{/* Cột trái: Sân đấu chính */}
				<Col xs={24} lg={14} xl={13}>
					<Card
						bordered={false}
						style={{
							boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
							borderTop: `4px solid ${PRIMARY_COLOR}`,
							borderRadius: 8,
						}}
					>
						{/* Thanh chọn chế độ chơi & AI */}
						<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
							<Space size={6}>
								{(
									[
										{ key: 'endless', label: 'Tự do' },
										{ key: 'bo3', label: 'BO3' },
										{ key: 'bo5', label: 'BO5' },
									] as { key: MatchMode; label: string }[]
								).map((m) => (
									<Button
										key={m.key}
										size='small'
										type={matchMode === m.key ? 'primary' : 'default'}
										onClick={() => resetMatch(m.key)}
										style={matchMode === m.key ? { backgroundColor: PRIMARY_COLOR, borderColor: PRIMARY_COLOR } : undefined}
									>
										{m.label}
									</Button>
								))}
							</Space>

							<Space size={14}>
								<Tooltip title='AI Đọc bài sẽ học thói quen ra tay của bạn để phản đòn'>
									<Space size={4}>
										<RobotOutlined style={{ color: aiMode === 'smart' ? PRIMARY_COLOR : '#8c8c8c' }} />
										<Text style={{ fontSize: 12 }}>AI Đọc bài</Text>
										<Switch
											size='small'
											checked={aiMode === 'smart'}
											onChange={(v) => setAiMode(v ? 'smart' : 'random')}
										/>
									</Space>
								</Tooltip>
								<Tooltip title='Tắt hiệu ứng lắc tay để ra đòn tức thì'>
									<Space size={4}>
										<ThunderboltOutlined style={{ color: instantMode ? '#faad14' : '#8c8c8c' }} />
										<Text style={{ fontSize: 12 }}>Nhanh</Text>
										<Switch size='small' checked={instantMode} onChange={setInstantMode} />
									</Space>
								</Tooltip>
							</Space>
						</div>

						{/* Tỷ số giải đấu BO3 / BO5 */}
						{targetWins > 0 && (
							<div
								style={{
									display: 'flex',
									justifyContent: 'center',
									alignItems: 'center',
									gap: 16,
									padding: '8px 14px',
									background: '#fafafa',
									border: '1px solid #f0f0f0',
									borderRadius: 6,
									marginBottom: 14,
								}}
							>
								<Text strong>Chế độ {matchMode.toUpperCase()} (chạm {targetWins}):</Text>
								<Tag color='green' style={{ fontSize: 14, padding: '2px 10px' }}>
									BẠN {matchScore.player}
								</Tag>
								<Text strong>–</Text>
								<Tag color='red' style={{ fontSize: 14, padding: '2px 10px' }}>
									{matchScore.bot} MÁY
								</Tag>
								{matchWinner && (
									<Button size='small' type='primary' icon={<ReloadOutlined />} onClick={() => resetMatch(matchMode)}>
										Đấu lại
									</Button>
								)}
							</div>
						)}

						{/* Sân đấu BẠN vs MÁY */}
						<div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 'clamp(16px, 5vw, 52px)', padding: '22px 0' }}>
							<div style={{ textAlign: 'center' }}>
								<Text strong style={{ display: 'block', marginBottom: 8 }}>
									BẠN
								</Text>
								<div
									className={isShaking ? 'rps-shake' : undefined}
									style={{
										...boxStyle,
										borderColor: getBoxBorder('player'),
										borderWidth: lastResult && !isShaking ? 3 : 1,
									}}
								>
									{isShaking ? (
										<img src={rockImg} alt='shake' style={imgStyle} />
									) : playerCurrent ? (
										<img src={CHOICE_MAP[playerCurrent].img} alt={playerCurrent} style={imgStyle} />
									) : (
										<Text type='secondary' style={{ fontSize: 32 }}>
											?
										</Text>
									)}
								</div>
							</div>

							<div style={{ textAlign: 'center', minWidth: 90 }}>
								<Title level={2} style={{ color: PRIMARY_COLOR, margin: 0 }}>
									VS
								</Title>
								{matchWinner ? (
									<Tag
										color={matchWinner === 'player' ? 'green' : 'red'}
										style={{ marginTop: 8, fontSize: 13, fontWeight: 700, padding: '3px 10px' }}
									>
										{matchWinner === 'player' ? '🏆 BẠN VÔ ĐỊCH!' : '💀 MÁY THẮNG TRẬN'}
									</Tag>
								) : lastResult && !isShaking ? (
									<Tag
										color={lastResult === 'Thắng' ? 'green' : lastResult === 'Thua' ? 'red' : 'gold'}
										style={{ marginTop: 8, fontSize: 13, fontWeight: 700, padding: '2px 10px' }}
									>
										{lastResult.toUpperCase()}
									</Tag>
								) : null}
							</div>

							<div style={{ textAlign: 'center' }}>
								<Text strong style={{ display: 'block', marginBottom: 8 }}>
									MÁY {aiMode === 'smart' ? '(AI)' : ''}
								</Text>
								<div
									className={isShaking ? 'rps-shake' : undefined}
									style={{
										...boxStyle,
										borderColor: getBoxBorder('bot'),
										borderWidth: lastResult && !isShaking ? 3 : 1,
									}}
								>
									{isShaking ? (
										<img src={rockImg} alt='shake' style={{ ...imgStyle, transform: 'scaleX(-1)' }} />
									) : computerCurrent ? (
										<img src={CHOICE_MAP[computerCurrent].img} alt={computerCurrent} style={imgStyle} />
									) : (
										<Text type='secondary' style={{ fontSize: 32 }}>
											?
										</Text>
									)}
								</div>
							</div>
						</div>

						{/* 3 Nút chọn ra đòn */}
						<div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 16, marginTop: 8, marginBottom: 8 }}>
							{CHOICES.map((item) => (
								<Button
									key={item}
									disabled={isShaking || Boolean(matchWinner)}
									onClick={() => onPlay(item)}
									className='rps-choice-btn'
									style={{
										width: 118,
										height: 118,
										display: 'flex',
										flexDirection: 'column',
										alignItems: 'center',
										justifyContent: 'center',
										borderRadius: 12,
										position: 'relative',
									}}
								>
									<span
										style={{
											position: 'absolute',
											top: 6,
											right: 8,
											fontSize: 11,
											color: '#8c8c8c',
											fontWeight: 600,
										}}
									>
										[{CHOICE_MAP[item].hotkey}]
									</span>
									<img src={CHOICE_MAP[item].img} alt={item} style={{ width: 52, marginBottom: 6 }} />
									<Text strong>{item}</Text>
								</Button>
							))}
						</div>
					</Card>
				</Col>

				{/* Cột phải: Thống kê & Lịch sử */}
				<Col xs={24} lg={10} xl={8}>
					<Space direction='vertical' style={{ width: '100%' }} size={16}>
						<Card
							bordered={false}
							style={{ boxShadow: '0 8px 24px rgba(0,0,0,0.08)', borderRadius: 8 }}
							title={
								<Space>
									<TrophyOutlined style={{ color: '#faad14' }} />
									<span>Thống kê</span>
								</Space>
							}
						>
							<Row gutter={[12, 12]}>
								<Col span={8}>
									<Statistic title='Thắng' value={stats.wins} valueStyle={{ color: '#52c41a', fontWeight: 700 }} />
								</Col>
								<Col span={8}>
									<Statistic title='Hòa' value={stats.draws} valueStyle={{ color: '#faad14', fontWeight: 700 }} />
								</Col>
								<Col span={8}>
									<Statistic title='Thua' value={stats.losses} valueStyle={{ color: '#cf1322', fontWeight: 700 }} />
								</Col>
								<Col span={12}>
									<Statistic title='Tỷ lệ thắng' value={stats.winRate} suffix='%' />
								</Col>
								<Col span={12}>
									<Statistic
										title={`Chuỗi (Kỷ lục: ${stats.bestStreak})`}
										value={stats.currentStreak}
										prefix={<FireOutlined style={{ color: '#fa541c' }} />}
									/>
								</Col>
							</Row>

							{stats.total > 0 && (
								<div style={{ marginTop: 14 }}>
									<Text type='secondary' style={{ fontSize: 12, display: 'block', marginBottom: 6 }}>
										Thói quen ra tay của bạn
									</Text>
									{CHOICES.map((c) => {
										const pct = Math.round((stats.dist[c] / stats.total) * 100);
										return (
											<div key={c} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
												<Text style={{ width: 36, fontSize: 12 }}>{c}</Text>
												<Progress percent={pct} size='small' style={{ flex: 1, marginBottom: 0 }} strokeColor={PRIMARY_COLOR} />
											</div>
										);
									})}
								</div>
							)}
						</Card>

						<Card
							bordered={false}
							style={{ boxShadow: '0 8px 24px rgba(0,0,0,0.08)', borderRadius: 8 }}
							title={
								<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
									<span>Lịch sử ({history.length})</span>
									<Button danger size='small' icon={<DeleteOutlined />} onClick={clearHistory} disabled={history.length === 0}>
										Xóa
									</Button>
								</div>
							}
							bodyStyle={{ padding: '8px 12px' }}
						>
							<Table
								dataSource={history}
								columns={columns}
								pagination={{ pageSize: 5, size: 'small' }}
								size='small'
							/>
						</Card>
					</Space>
				</Col>
			</Row>

			<style>{`
				@keyframes rpsShake {
					0%, 100% { transform: translateY(0); }
					25% { transform: translateY(-14px) rotate(-6deg); }
					50% { transform: translateY(4px) rotate(4deg); }
					75% { transform: translateY(-10px) rotate(-4deg); }
				}
				.rps-shake {
					animation: rpsShake 0.32s ease-in-out infinite;
				}
				.rps-choice-btn:hover:not(:disabled) {
					border-color: ${PRIMARY_COLOR} !important;
					transform: translateY(-3px);
					box-shadow: 0 6px 14px rgba(217, 53, 35, 0.15) !important;
					transition: all 0.15s ease;
				}
			`}</style>
		</div>
	);
};

const boxStyle: React.CSSProperties = {
	width: 'clamp(115px, 24vw, 155px)',
	height: 'clamp(115px, 24vw, 155px)',
	background: '#fff',
	borderStyle: 'solid',
	borderRadius: 16,
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'center',
	boxShadow: '0 8px 20px rgba(0,0,0,0.07)',
	transition: 'border-color 0.2s ease',
};

const imgStyle: React.CSSProperties = {
	width: '72%',
	height: '72%',
	objectFit: 'contain',
};

export default KeoBuaBao;
