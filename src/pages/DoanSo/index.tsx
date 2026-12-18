import React, { useState, useEffect, useRef } from 'react';
import {
	Card,
	Button,
	Tag,
	Row,
	Col,
	Typography,
	InputNumber,
	Progress,
	Space,
	Statistic,
	Divider,
	Tooltip,
	Badge,
	message,
} from 'antd';
import {
	ReloadOutlined,
	BulbOutlined,
	TrophyOutlined,
	FireOutlined,
	ClockCircleOutlined,
	ArrowUpOutlined,
	ArrowDownOutlined,
	CheckCircleOutlined,
	ThunderboltOutlined,
} from '@ant-design/icons';

const { Title, Text } = Typography;

type DifficultyKey = 'easy' | 'medium' | 'hard' | 'insane';

interface DifficultyConfig {
	key: DifficultyKey;
	label: string;
	max: number;
	attempts: number;
	multiplier: number;
	color: string;
}

const DIFFICULTIES: Record<DifficultyKey, DifficultyConfig> = {
	easy: { key: 'easy', label: 'Dễ (1–50)', max: 50, attempts: 10, multiplier: 1, color: '#52c41a' },
	medium: { key: 'medium', label: 'Trung bình (1–100)', max: 100, attempts: 8, multiplier: 1.5, color: '#1890ff' },
	hard: { key: 'hard', label: 'Khó (1–500)', max: 500, attempts: 10, multiplier: 2.5, color: '#fa8c16' },
	insane: { key: 'insane', label: 'Siêu khó (1–1000)', max: 1000, attempts: 11, multiplier: 4, color: '#cf1322' },
};

interface GuessRecord {
	value: number;
	direction: 'high' | 'low' | 'exact';
	tempLabel: string;
	tempColor: string;
}

interface PlayerStats {
	gamesPlayed: number;
	gamesWon: number;
	currentStreak: number;
	bestStreak: number;
	highScore: number;
}

const DEFAULT_STATS: PlayerStats = {
	gamesPlayed: 0,
	gamesWon: 0,
	currentStreak: 0,
	bestStreak: 0,
	highScore: 0,
};

function loadStats(): PlayerStats {
	try {
		const raw = localStorage.getItem('doanso_stats_v2');
		return raw ? { ...DEFAULT_STATS, ...JSON.parse(raw) } : DEFAULT_STATS;
	} catch {
		return DEFAULT_STATS;
	}
}

function getTemperature(diff: number, maxRange: number): { label: string; color: string } {
	const ratio = diff / maxRange;
	if (ratio <= 0.04) return { label: 'Rất nóng', color: '#cf1322' };
	if (ratio <= 0.12) return { label: 'Ấm dần', color: '#fa8c16' };
	if (ratio <= 0.28) return { label: 'Khá lạnh', color: '#1890ff' };
	return { label: 'Đóng băng', color: '#597ef7' };
}

const PRIMARY_COLOR = '#D93523';

const DoanSo: React.FC = () => {
	const [difficulty, setDifficulty] = useState<DifficultyKey>('medium');
	const [targetNumber, setTargetNumber] = useState<number>(50);
	const [guess, setGuess] = useState<number | null>(null);
	const [attemptsLeft, setAttemptsLeft] = useState<number>(DIFFICULTIES.medium.attempts);
	const [minBound, setMinBound] = useState<number>(1);
	const [maxBound, setMaxBound] = useState<number>(DIFFICULTIES.medium.max);
	const [history, setHistory] = useState<GuessRecord[]>([]);
	const [hintsUsed, setHintsUsed] = useState<string[]>([]);
	const [gameState, setGameState] = useState<'playing' | 'won' | 'lost'>('playing');
	const [lastScore, setLastScore] = useState<number>(0);
	const [elapsedSec, setElapsedSec] = useState<number>(0);
	const [timerRunning, setTimerRunning] = useState<boolean>(false);
	const [stats, setStats] = useState<PlayerStats>(() => loadStats());

	const inputRef = useRef<any>(null);
	const cfg = DIFFICULTIES[difficulty];

	const startNewGame = (diffKey: DifficultyKey = difficulty) => {
		const nextCfg = DIFFICULTIES[diffKey];
		const secret = Math.floor(Math.random() * nextCfg.max) + 1;
		setDifficulty(diffKey);
		setTargetNumber(secret);
		setAttemptsLeft(nextCfg.attempts);
		setMinBound(1);
		setMaxBound(nextCfg.max);
		setHistory([]);
		setHintsUsed([]);
		setGuess(null);
		setGameState('playing');
		setLastScore(0);
		setElapsedSec(0);
		setTimerRunning(false);
		setTimeout(() => inputRef.current?.focus(), 50);
	};

	useEffect(() => {
		startNewGame('medium');
	}, []);

	useEffect(() => {
		localStorage.setItem('doanso_stats_v2', JSON.stringify(stats));
	}, [stats]);

	useEffect(() => {
		if (!timerRunning || gameState !== 'playing') return undefined;
		const id = setInterval(() => setElapsedSec((prev) => prev + 1), 1000);
		return () => clearInterval(id);
	}, [timerRunning, gameState]);

	const submitGuess = (valueToSubmit?: number | null) => {
		if (gameState !== 'playing') return;
		const val = valueToSubmit !== undefined ? valueToSubmit : guess;

		if (val === null || Number.isNaN(val) || !Number.isInteger(val)) {
			message.error(`Vui lòng nhập số nguyên từ 1 đến ${cfg.max}.`);
			return;
		}
		if (val < 1 || val > cfg.max) {
			message.error(`Số phải nằm trong khoảng 1 – ${cfg.max}.`);
			return;
		}
		if (history.some((h) => h.value === val)) {
			message.warning(`Bạn đã thử số ${val} rồi (không bị trừ lượt).`);
			setGuess(null);
			inputRef.current?.focus();
			return;
		}

		if (!timerRunning) setTimerRunning(true);

		const remaining = attemptsLeft - 1;
		setAttemptsLeft(remaining);
		setGuess(null);

		if (val === targetNumber) {
			const timeBonus = Math.max(0, 120 - elapsedSec * 2);
			const hintPenalty = hintsUsed.length * 40;
			const score = Math.max(50, Math.round((remaining + 1) * 100 * cfg.multiplier + timeBonus - hintPenalty));
			setLastScore(score);
			setHistory((prev) => [...prev, { value: val, direction: 'exact', tempLabel: 'Chính xác', tempColor: '#52c41a' }]);
			setGameState('won');
			setTimerRunning(false);
			setStats((prev) => {
				const nextStreak = prev.currentStreak + 1;
				return {
					gamesPlayed: prev.gamesPlayed + 1,
					gamesWon: prev.gamesWon + 1,
					currentStreak: nextStreak,
					bestStreak: Math.max(prev.bestStreak, nextStreak),
					highScore: Math.max(prev.highScore, score),
				};
			});
			return;
		}

		const direction: 'high' | 'low' = val > targetNumber ? 'high' : 'low';
		const temp = getTemperature(Math.abs(val - targetNumber), cfg.max);
		setHistory((prev) => [...prev, { value: val, direction, tempLabel: temp.label, tempColor: temp.color }]);

		if (direction === 'low' && val + 1 > minBound) setMinBound(val + 1);
		if (direction === 'high' && val - 1 < maxBound) setMaxBound(val - 1);

		if (remaining <= 0) {
			setGameState('lost');
			setTimerRunning(false);
			setStats((prev) => ({
				...prev,
				gamesPlayed: prev.gamesPlayed + 1,
				currentStreak: 0,
			}));
			return;
		}

		setTimeout(() => inputRef.current?.focus(), 30);
	};

	const handleUseHint = () => {
		if (gameState !== 'playing' || hintsUsed.length >= 2 || attemptsLeft <= 1) return;
		if (!timerRunning) setTimerRunning(true);

		let hintText = '';
		if (hintsUsed.length === 0) {
			const parity = targetNumber % 2 === 0 ? 'SỐ CHẴN' : 'SỐ LẺ';
			const div5 = targetNumber % 5 === 0 ? 'chia hết cho 5' : 'không chia hết cho 5';
			hintText = `Gợi ý 1: Số bí mật là ${parity} và ${div5}.`;
		} else {
			const span = Math.max(3, Math.round(cfg.max * 0.08));
			const low = Math.max(minBound, targetNumber - span);
			const high = Math.min(maxBound, targetNumber + span);
			setMinBound(low);
			setMaxBound(high);
			hintText = `Gợi ý 2: Số bí mật nằm trong khoảng [${low} – ${high}].`;
		}

		setHintsUsed((prev) => [...prev, hintText]);
		setAttemptsLeft((prev) => prev - 1);
		inputRef.current?.focus();
	};

	const midpoint = Math.floor((minBound + maxBound) / 2);
	const leftPct = ((minBound - 1) / cfg.max) * 100;
	const widthPct = Math.max(2, ((maxBound - minBound + 1) / cfg.max) * 100);
	const winRate = stats.gamesPlayed > 0 ? Math.round((stats.gamesWon / stats.gamesPlayed) * 100) : 0;

	return (
		<div style={{ padding: '16px 20px', background: '#f5f5f5', minHeight: 'calc(100vh - 60px)' }}>
			<Row gutter={[20, 20]} justify='center' align='top'>
				{/* Cột chính: Khu vực chơi */}
				<Col xs={24} lg={14} xl={12}>
					<Card
						bordered={false}
						style={{
							boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
							borderTop: `4px solid ${PRIMARY_COLOR}`,
							borderRadius: '8px',
						}}
					>
						<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
							<div>
								<Title level={4} style={{ margin: 0 }}>
									Trò Chơi Đoán Số
								</Title>
								<Text type='secondary' style={{ fontSize: 13 }}>
									Thu hẹp phạm vi &amp; đoán đúng con số bí mật nhanh nhất
								</Text>
							</div>
							<Space>
								<Tag icon={<ClockCircleOutlined />} color='default' style={{ fontSize: 13, padding: '2px 8px' }}>
									{elapsedSec}s
								</Tag>
								<Badge
									count={`Còn ${attemptsLeft}/${cfg.attempts} lượt`}
									style={{
										backgroundColor: attemptsLeft <= 2 ? PRIMARY_COLOR : cfg.color,
										fontWeight: 600,
									}}
								/>
							</Space>
						</div>

						{/* Chọn độ khó */}
						<div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 14, marginBottom: 16 }}>
							{(Object.keys(DIFFICULTIES) as DifficultyKey[]).map((key) => {
								const d = DIFFICULTIES[key];
								const active = difficulty === key;
								return (
									<Button
										key={key}
										size='small'
										type={active ? 'primary' : 'default'}
										onClick={() => startNewGame(key)}
										style={active ? { backgroundColor: d.color, borderColor: d.color } : undefined}
									>
										{d.label}
									</Button>
								);
							})}
						</div>

						{/* Thanh phạm vi trực quan */}
						<div
							style={{
								background: '#fafafa',
								border: '1px solid #f0f0f0',
								borderRadius: 6,
								padding: '10px 12px',
								marginBottom: 16,
							}}
						>
							<div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 12 }}>
								<Text type='secondary'>1</Text>
								<Text strong style={{ color: PRIMARY_COLOR }}>
									Khoảng khả dĩ: [{minBound} – {maxBound}]
								</Text>
								<Text type='secondary'>{cfg.max}</Text>
							</div>
							<div
								style={{
									position: 'relative',
									height: 12,
									background: '#e8e8e8',
									borderRadius: 6,
									overflow: 'hidden',
								}}
							>
								<div
									style={{
										position: 'absolute',
										left: `${leftPct}%`,
										width: `${widthPct}%`,
										height: '100%',
										background: gameState === 'won' ? '#52c41a' : cfg.color,
										transition: 'left 0.3s ease, width 0.3s ease',
									}}
								/>
							</div>
							<Progress
								percent={Math.round((attemptsLeft / cfg.attempts) * 100)}
								showInfo={false}
								size='small'
								strokeColor={attemptsLeft <= 2 ? PRIMARY_COLOR : '#52c41a'}
								style={{ marginTop: 8, marginBottom: 0 }}
							/>
						</div>

						{/* Gợi ý đã mở */}
						{hintsUsed.length > 0 && (
							<div style={{ marginBottom: 14 }}>
								{hintsUsed.map((h, i) => (
									<Tag key={i} icon={<BulbOutlined />} color='gold' style={{ marginBottom: 4, whiteSpace: 'normal' }}>
										{h}
									</Tag>
								))}
							</div>
						)}

						{/* Khu vực nhập số hoặc nút chơi lại */}
						{gameState === 'playing' ? (
							<div>
								<Row gutter={[8, 8]} align='middle'>
									<Col xs={24} sm={14}>
										<InputNumber
											ref={inputRef}
											min={1}
											max={cfg.max}
											value={guess}
											onChange={(val) => setGuess(typeof val === 'number' ? val : null)}
											onPressEnter={() => submitGuess()}
											placeholder={`Nhập số (${minBound} – ${maxBound})...`}
											size='large'
											style={{ width: '100%', fontSize: 18 }}
										/>
									</Col>
									<Col xs={24} sm={10}>
										<Button
											type='primary'
											size='large'
											block
											onClick={() => submitGuess()}
											style={{ backgroundColor: PRIMARY_COLOR, borderColor: PRIMARY_COLOR, fontWeight: 600 }}
										>
											Đoán ngay
										</Button>
									</Col>
								</Row>

								<Row gutter={[8, 8]} style={{ marginTop: 10 }}>
									<Col xs={12}>
										<Tooltip title='Dùng chiến thuật chia đôi khoảng (Binary Search)'>
											<Button
												block
												icon={<ThunderboltOutlined />}
												onClick={() => submitGuess(midpoint)}
												disabled={history.some((h) => h.value === midpoint)}
											>
												Thử số giữa ({midpoint})
											</Button>
										</Tooltip>
									</Col>
									<Col xs={12}>
										<Tooltip title='Tốn 1 lượt để mở gợi ý (tối đa 2 lần/ván)'>
											<Button
												block
												icon={<BulbOutlined />}
												onClick={handleUseHint}
												disabled={hintsUsed.length >= 2 || attemptsLeft <= 1}
											>
												Gợi ý ({2 - hintsUsed.length} còn lại)
											</Button>
										</Tooltip>
									</Col>
								</Row>
							</div>
						) : (
							<div style={{ textAlign: 'center', padding: '8px 0' }}>
								<div style={{ marginBottom: 12 }}>
									{gameState === 'won' ? (
										<Tag color='green' style={{ fontSize: 15, padding: '5px 14px' }}>
											<CheckCircleOutlined /> Đúng số {targetNumber} (+{lastScore} điểm)
										</Tag>
									) : (
										<Tag color='red' style={{ fontSize: 15, padding: '5px 14px' }}>
											Hết lượt — Số đúng là {targetNumber}
										</Tag>
									)}
								</div>
								<Button
									type='primary'
									size='large'
									block
									icon={<ReloadOutlined />}
									onClick={() => startNewGame(difficulty)}
									style={{ backgroundColor: '#1f1f1f', borderColor: '#1f1f1f', fontWeight: 600 }}
								>
									Chơi ván mới
								</Button>
							</div>
						)}

						{/* Lịch sử các lần đoán */}
						<Divider orientation='left' style={{ margin: '18px 0 10px' }}>
							Lịch sử đoán ({history.length})
						</Divider>
						{history.length === 0 ? (
							<Text type='secondary' style={{ display: 'block', textAlign: 'center', padding: '12px 0' }}>
								Chưa có lượt đoán nào. Nhấn Enter để đoán nhanh!
							</Text>
						) : (
							<div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
								{history.map((item, idx) => (
									<Tag
										key={`${item.value}-${idx}`}
										color={item.direction === 'exact' ? 'success' : item.tempColor}
										style={{ padding: '4px 10px', fontSize: 13, marginRight: 0 }}
									>
										#{idx + 1}: <strong>{item.value}</strong>{' '}
										{item.direction === 'high' ? (
											<>
												<ArrowDownOutlined /> Quá cao
											</>
										) : item.direction === 'low' ? (
											<>
												<ArrowUpOutlined /> Quá thấp
											</>
										) : (
											<>
												<CheckCircleOutlined /> Đúng!
											</>
										)}{' '}
										({item.tempLabel})
									</Tag>
								))}
							</div>
						)}
					</Card>
				</Col>

				{/* Cột phụ: Thống kê & Kỷ lục */}
				<Col xs={24} lg={8} xl={6}>
					<Card
						bordered={false}
						title={
							<Space>
								<TrophyOutlined style={{ color: '#faad14' }} />
								<span>Thống kê &amp; Kỷ lục</span>
							</Space>
						}
						style={{ boxShadow: '0 8px 24px rgba(0,0,0,0.08)', borderRadius: '8px' }}
					>
						<Row gutter={[12, 16]}>
							<Col span={12}>
								<Statistic title='Điểm cao nhất' value={stats.highScore} valueStyle={{ color: PRIMARY_COLOR }} />
							</Col>
							<Col span={12}>
								<Statistic title='Tỷ lệ thắng' value={winRate} suffix='%' valueStyle={{ color: '#52c41a' }} />
							</Col>
							<Col span={12}>
								<Statistic
									title='Chuỗi thắng'
									value={stats.currentStreak}
									prefix={<FireOutlined style={{ color: '#fa541c' }} />}
								/>
							</Col>
							<Col span={12}>
								<Statistic title='Chuỗi tốt nhất' value={stats.bestStreak} />
							</Col>
							<Col span={24}>
								<Text type='secondary' style={{ fontSize: 12 }}>
									Tổng số ván: <strong>{stats.gamesPlayed}</strong> (Thắng: <strong>{stats.gamesWon}</strong>)
								</Text>
							</Col>
						</Row>
						<Divider style={{ margin: '14px 0' }} />
						<Button
							size='small'
							block
							onClick={() => {
								setStats(DEFAULT_STATS);
								localStorage.removeItem('doanso_stats_v2');
							}}
						>
							Đặt lại thống kê
						</Button>
					</Card>
				</Col>
			</Row>
		</div>
	);
};

export default DoanSo;
