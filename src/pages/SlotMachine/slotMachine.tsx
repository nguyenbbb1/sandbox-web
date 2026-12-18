import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
	Typography,
	Statistic,
	Row,
	Col,
	message,
	InputNumber,
	Button,
	Space,
	Input,
	Card,
	Tag,
	Switch,
	Modal,
	Divider,
	Tooltip,
} from 'antd';
import {
	DollarCircleOutlined,
	FireOutlined,
	BankOutlined,
	ThunderboltOutlined,
	SyncOutlined,
	InfoCircleOutlined,
	TrophyOutlined,
	PlayCircleOutlined,
} from '@ant-design/icons';

const { Title, Text } = Typography;

interface SymbolConfig {
	icon: string;
	label: string;
	win2Mult: number; // Tổng tiền nhận lại = bet * win2Mult
	win3Mult: number; // Tổng tiền nhận lại = bet * win3Mult
	isJackpot?: boolean;
}

const SYMBOLS_CONFIG: SymbolConfig[] = [
	{ icon: '🍎', label: 'Táo', win2Mult: 0.2, win3Mult: 1.5 },
	{ icon: '🍊', label: 'Cam', win2Mult: 0.3, win3Mult: 2.0 },
	{ icon: '🍋', label: 'Chanh', win2Mult: 0.4, win3Mult: 2.5 },
	{ icon: '🍉', label: 'Dưa hấu', win2Mult: 0.6, win3Mult: 3.0 },
	{ icon: '🍒', label: 'Anh đào', win2Mult: 0.8, win3Mult: 4.0 },
	{ icon: '🍍', label: 'Dứa', win2Mult: 1.0, win3Mult: 5.0 },
	{ icon: '🍇', label: 'Nho', win2Mult: 1.2, win3Mult: 6.0 },
	{ icon: '⭐', label: 'Sao', win2Mult: 1.4, win3Mult: 8.0 },
	{ icon: '🔔', label: 'Chuông', win2Mult: 1.6, win3Mult: 12.0 },
	{ icon: '7️⃣', label: 'Số 7', win2Mult: 1.8, win3Mult: 20.0 },
	{ icon: '💎', label: 'Kim cương', win2Mult: 2.0, win3Mult: 100.0, isJackpot: true },
];

interface SpinLog {
	id: number;
	reels: string[];
	bet: number;
	prize: number;
	isJackpot: boolean;
}

const CHEAT_CODES = [
	{ code: 'admin', button: 'VAY THÊM', desc: 'Cộng +$1,000,000,000 vào số dư' },
	{ code: 'admin', button: 'TRẢ NỢ', desc: 'Xóa sạch toàn bộ nợ & reset lượt miễn lãi' },
	{ code: 'JACKPOT', button: 'VAY THÊM', desc: 'Lượt kế tiếp chắc chắn nổ 3 Kim cương (💎💎💎)' },
	{ code: '777', button: 'VAY THÊM', desc: 'Lượt kế tiếp chắc chắn nổ 3 Số 7 (7️⃣7️⃣7️⃣)' },
	{ code: 'LUCKY', button: 'VAY THÊM', desc: 'Bật / tắt Chế độ May Mắn (tăng mạnh tỷ lệ trúng)' },
	{ code: 'DOUBLE', button: 'VAY THÊM', desc: 'Nhân đôi số dư hiện tại (x2)' },
	{ code: 'RICH', button: 'VAY THÊM', desc: 'Cộng nhanh +$50,000 vào số dư' },
	{ code: 'NODEBT', button: 'VAY THÊM', desc: 'Xóa sạch nợ ngay lập tức' },
	{ code: 'FREE10', button: 'VAY THÊM', desc: 'Reset lại 10 lượt miễn lãi cho khoản nợ hiện tại' },
	{ code: 'reset', button: 'VAY / TRẢ', desc: 'Reset toàn bộ dữ liệu về mặc định' },
];

const THEME_COLOR = '#D93523';

function safeLoad<T>(key: string, fallback: T): T {
	try {
		const saved = localStorage.getItem(key);
		return saved !== null ? (JSON.parse(saved) as T) : fallback;
	} catch {
		return fallback;
	}
}

function roundMoney(val: number): number {
	return Math.round(val * 100) / 100;
}

const SlotMachine: React.FC = () => {
	const [reels, setReels] = useState<string[]>(['💎', '💎', '💎']);
	const [spinningStates, setSpinningStates] = useState<boolean[]>([false, false, false]);
	const [matchedIndices, setMatchedIndices] = useState<number[]>([]);
	const [isPulling, setIsPulling] = useState(false);

	const [balance, setBalance] = useState<number>(() => safeLoad('slot_balance', 1190));
	const [winAmount, setWinAmount] = useState<number>(() => safeLoad('slot_winAmount', 0));
	const [betAmount, setBetAmount] = useState<number>(() => safeLoad('slot_betAmount', 10));
	const [debt, setDebt] = useState<number>(() => safeLoad('slot_debt', 0));
	const [spinsSinceLoan, setSpinsSinceLoan] = useState<number>(() => safeLoad('slot_spinsSinceLoan', 0));
	const [totalSpins, setTotalSpins] = useState<number>(() => safeLoad('slot_totalSpins', 0));
	const [biggestWin, setBiggestWin] = useState<number>(() => safeLoad('slot_biggestWin', 0));
	const [history, setHistory] = useState<SpinLog[]>(() => safeLoad('slot_history', []));

	const [turboMode, setTurboMode] = useState<boolean>(false);
	const [autoSpin, setAutoSpin] = useState<boolean>(false);
	const [paytableOpen, setPaytableOpen] = useState<boolean>(false);
	const [cheatModalOpen, setCheatModalOpen] = useState<boolean>(false);
	const [bankInput, setBankInput] = useState<string>('');
	const [forceTripleSymbol, setForceTripleSymbol] = useState<string | null>(null);
	const [luckyMode, setLuckyMode] = useState<boolean>(false);

	const secretClicksRef = useRef<{ count: number; timer: number | null }>({ count: 0, timer: null });
	const timersRef = useRef<number[]>([]);
	const isSpinning = spinningStates.some(Boolean) || isPulling;

	useEffect(() => {
		localStorage.setItem('slot_balance', JSON.stringify(balance));
		localStorage.setItem('slot_winAmount', JSON.stringify(winAmount));
		localStorage.setItem('slot_betAmount', JSON.stringify(betAmount));
		localStorage.setItem('slot_debt', JSON.stringify(debt));
		localStorage.setItem('slot_spinsSinceLoan', JSON.stringify(spinsSinceLoan));
		localStorage.setItem('slot_totalSpins', JSON.stringify(totalSpins));
		localStorage.setItem('slot_biggestWin', JSON.stringify(biggestWin));
		localStorage.setItem('slot_history', JSON.stringify(history));
	}, [balance, winAmount, betAmount, debt, spinsSinceLoan, totalSpins, biggestWin, history]);

	useEffect(() => {
		return () => {
			timersRef.current.forEach((id) => window.clearTimeout(id));
		};
	}, []);

	const performReset = () => {
		setAutoSpin(false);
		setLuckyMode(false);
		setForceTripleSymbol(null);
		setBalance(1190);
		setDebt(0);
		setSpinsSinceLoan(0);
		setWinAmount(0);
		setBetAmount(10);
		setTotalSpins(0);
		setBiggestWin(0);
		setHistory([]);
		setMatchedIndices([]);
		setBankInput('');
		message.warning('Đã reset toàn bộ dữ liệu về trạng thái ban đầu!');
	};

	const handleSecretTrigger = () => {
		const tracker = secretClicksRef.current;
		if (tracker.timer) window.clearTimeout(tracker.timer);
		tracker.count += 1;
		if (tracker.count >= 5) {
			tracker.count = 0;
			setCheatModalOpen(true);
		} else {
			tracker.timer = window.setTimeout(() => {
				tracker.count = 0;
			}, 2000);
		}
	};

	const tryRunCheatCode = (rawCode: string, action: 'borrow' | 'repay'): boolean => {
		const code = rawCode.trim();
		if (code === 'reset') {
			performReset();
			return true;
		}
		if (code === 'admin') {
			if (action === 'repay') {
				setDebt(0);
				setSpinsSinceLoan(0);
				message.success('Xóa sạch nợ nần !?');
			} else {
				setBalance((prev) => roundMoney(prev + 1000000000));
				message.success('Thần tài đến !!!');
			}
			setBankInput('');
			return true;
		}
		if (action === 'borrow') {
			if (code === 'JACKPOT') {
				setForceTripleSymbol('💎');
				message.success('Bạn đột nhiên cảm thấy may mắn tràn trề ?? (💎💎💎)');
				setBankInput('');
				return true;
			}
			if (code === '777') {
				setForceTripleSymbol('7️⃣');
				message.success('Kích hoạt mã 777! Lượt tới chắc chắn nổ 7️⃣7️⃣7️⃣');
				setBankInput('');
				return true;
			}
			if (code === 'LUCKY') {
				setLuckyMode((prev) => {
					const next = !prev;
					message.success(next ? '🍀 Đã BẬT Chế độ May Mắn!' : 'Đã TẮT Chế độ May Mắn.');
					return next;
				});
				setBankInput('');
				return true;
			}
			if (code === 'DOUBLE') {
				setBalance((prev) => roundMoney(prev * 2));
				message.success('✨ Đã nhân đôi số dư hiện tại (x2)!');
				setBankInput('');
				return true;
			}
			if (code === 'RICH') {
				setBalance((prev) => roundMoney(prev + 50000));
				message.success('💰 Đã cộng nhanh +$50,000 vào số dư!');
				setBankInput('');
				return true;
			}
			if (code === 'NODEBT') {
				setDebt(0);
				setSpinsSinceLoan(0);
				message.success('🏦 Đã xóa sạch toàn bộ nợ!');
				setBankInput('');
				return true;
			}
			if (code === 'FREE10') {
				setSpinsSinceLoan(0);
				message.success('🎁 Đã reset lại 10 lượt quay miễn lãi!');
				setBankInput('');
				return true;
			}
		}
		return false;
	};

	const handleBorrow = () => {
		const trimmed = bankInput.trim();
		if (tryRunCheatCode(trimmed, 'borrow')) return;

		const amount = parseFloat(trimmed);
		if (Number.isNaN(amount) || amount <= 0) {
			message.error('Vui lòng nhập số tiền vay hợp lệ.');
			return;
		}

		const hadExistingDebt = debt > 0;
		const newTotalDebt = roundMoney(debt + amount);
		setBalance((prev) => roundMoney(prev + amount));
		setDebt(newTotalDebt);
		setBankInput('');

		if (!hadExistingDebt) {
			setSpinsSinceLoan(0);
			message.success(`Đã vay $${amount}. Bạn có 10 lượt quay miễn lãi.`);
		} else {
			// Cho phép vay thêm nhưng KHÔNG reset lượt miễn lãi
			const freeLeft = Math.max(0, 10 - spinsSinceLoan);
			message.success(
				freeLeft > 0
					? `Đã vay thêm $${amount} (Tổng nợ: $${newTotalDebt}, còn ${freeLeft} lượt miễn lãi).`
					: `Đã vay thêm $${amount} (Tổng nợ: $${newTotalDebt}, lãi 5% tính trên tổng nợ).`,
			);
		}
	};

	const handleRepay = (customAmount?: number) => {
		const trimmed = bankInput.trim();
		if (customAmount === undefined && tryRunCheatCode(trimmed, 'repay')) {
			return;
		}

		if (debt <= 0) {
			message.info('Bạn hiện không có khoản nợ nào.');
			return;
		}

		const amount = customAmount !== undefined ? customAmount : parseFloat(trimmed);
		if (Number.isNaN(amount) || amount <= 0) {
			message.error('Vui lòng nhập số tiền trả hợp lệ.');
			return;
		}
		if (balance < amount) {
			message.error('Số dư không đủ để trả nợ!');
			return;
		}

		const payValue = roundMoney(Math.min(amount, debt));
		const remainingDebt = roundMoney(debt - payValue);
		setBalance((prev) => roundMoney(prev - payValue));
		setDebt(remainingDebt);

		if (remainingDebt <= 0) {
			setSpinsSinceLoan(0);
			setDebt(0);
			message.success('Đã trả hết nợ! Lượt miễn lãi đã được reset.');
		} else {
			message.success(`Đã trả $${payValue}. Nợ còn lại: $${remainingDebt}.`);
		}
		setBankInput('');
	};

	const evaluateResult = (finalReels: string[], currentBet: number) => {
		const [r1, r2, r3] = finalReels;
		if (r1 === r2 && r2 === r3) {
			const config = SYMBOLS_CONFIG.find((s) => s.icon === r1);
			if (config) {
				return {
					prize: roundMoney(currentBet * config.win3Mult),
					matched: [0, 1, 2],
					isTriple: true,
					isDiamondJackpot: Boolean(config.isJackpot),
				};
			}
		}
		if (r1 === r2 || r2 === r3 || r1 === r3) {
			const commonIcon = r1 === r2 || r1 === r3 ? r1 : r2;
			const matched = finalReels.reduce<number[]>((acc, val, idx) => (val === commonIcon ? [...acc, idx] : acc), []);
			const config = SYMBOLS_CONFIG.find((s) => s.icon === commonIcon);
			if (config) {
				return {
					prize: roundMoney(currentBet * config.win2Mult),
					matched,
					isTriple: false,
					isDiamondJackpot: false,
				};
			}
		}
		return { prize: 0, matched: [], isTriple: false, isDiamondJackpot: false };
	};

	const handleSpin = useCallback(() => {
		if (isSpinning) return;
		const currentBet = roundMoney(betAmount || 0);
		if (currentBet <= 0) {
			message.error('Vui lòng nhập số tiền cược hợp lệ.');
			setAutoSpin(false);
			return;
		}
		if (balance < currentBet) {
			message.warning('Số dư không đủ!');
			setAutoSpin(false);
			return;
		}

		setIsPulling(true);
		setWinAmount(0);
		setMatchedIndices([]);
		setBalance((prev) => roundMoney(prev - currentBet));

		// Tính lãi 5% trên TỔNG NỢ nếu đã quá 10 lượt miễn lãi
		if (debt > 0 && spinsSinceLoan >= 10) {
			const interestToAdd = roundMoney(debt * 0.05);
			setDebt((prev) => roundMoney(prev + interestToAdd));
			message.info(`Lãi 5% ($${interestToAdd}) đã cộng vào tổng nợ!`);
		}

		const pullDelay = turboMode ? 120 : 320;
		const stop1 = turboMode ? 450 : 1200;
		const stop2 = turboMode ? 700 : 1750;
		const stop3 = turboMode ? 950 : 2300;

		const schedule = (fn: () => void, ms: number) => {
			const id = window.setTimeout(fn, ms);
			timersRef.current.push(id);
		};

		schedule(() => {
			setIsPulling(false);
			setSpinningStates([true, true, true]);
			const results: string[] = [];

			if (forceTripleSymbol) {
				results[0] = forceTripleSymbol;
				results[1] = forceTripleSymbol;
				results[2] = forceTripleSymbol;
				setForceTripleSymbol(null);
			} else {
				results[0] = SYMBOLS_CONFIG[Math.floor(Math.random() * SYMBOLS_CONFIG.length)].icon;

				const pairChance = luckyMode ? 75 : 30;
				if (Math.random() * 100 <= pairChance) {
					results[1] = results[0];
				} else {
					const others = SYMBOLS_CONFIG.filter((s) => s.icon !== results[0]);
					results[1] = others[Math.floor(Math.random() * others.length)].icon;
				}

				const rand3 = Math.random() * 100;
				if (results[0] === results[1]) {
					// Cân bằng tỷ lệ Jackpot Kim Cương (0.05%) và 3 biểu tượng thường (1.5%); tăng mạnh nếu bật Lucky Mode
					const threshold = luckyMode ? (results[0] === '💎' ? 12 : 40) : results[0] === '💎' ? 0.05 : 1.5;
					if (rand3 <= threshold) {
						results[2] = results[0];
					} else {
						const others = SYMBOLS_CONFIG.filter((s) => s.icon !== results[0]);
						results[2] = others[Math.floor(Math.random() * others.length)].icon;
					}
				} else if (rand3 <= (luckyMode ? 65 : 22)) {
					results[2] = Math.random() > 0.5 ? results[0] : results[1];
				} else {
					const others = SYMBOLS_CONFIG.filter((s) => s.icon !== results[0] && s.icon !== results[1]);
					results[2] = others[Math.floor(Math.random() * others.length)].icon;
				}
			}

			schedule(() => {
				setReels([results[0], results[1], results[2]]);
				setSpinningStates([false, true, true]);
			}, stop1);

			schedule(() => {
				setSpinningStates([false, false, true]);
			}, stop2);

			schedule(() => {
				setSpinningStates([false, false, false]);
				const { prize, matched, isTriple, isDiamondJackpot } = evaluateResult(results, currentBet);
				setMatchedIndices(matched);
				setWinAmount(prize);
				setBalance((prev) => roundMoney(prev + prize));
				setTotalSpins((prev) => prev + 1);
				if (prize > biggestWin) setBiggestWin(prize);
				if (debt > 0) setSpinsSinceLoan((prev) => prev + 1);

				setHistory((prev) => [
					{ id: Date.now(), reels: results, bet: currentBet, prize, isJackpot: isDiamondJackpot },
					...prev.slice(0, 9),
				]);

				if (isDiamondJackpot) {
					setAutoSpin(false);
					message.success(`🎰 MEGA DIAMOND JACKPOT x100! +$${prize}`);
				} else if (isTriple) {
					message.success(`🔥 JACKPOT 3 TRÙNG! +$${prize}`);
				} else if (prize > 0) {
					message.info(`Thắng: +$${prize}`);
				}
			}, stop3);
		}, pullDelay);
	}, [isSpinning, balance, betAmount, debt, spinsSinceLoan, forceTripleSymbol, luckyMode, turboMode, biggestWin]);

	// Tự động quay (Auto-Spin)
	useEffect(() => {
		if (!autoSpin || isSpinning) return undefined;
		if (balance < (betAmount || 1)) {
			setAutoSpin(false);
			return undefined;
		}
		const id = window.setTimeout(() => handleSpin(), turboMode ? 400 : 800);
		return () => window.clearTimeout(id);
	}, [autoSpin, isSpinning, balance, betAmount, turboMode, handleSpin]);

	// Hỗ trợ phím Space để quay nhanh (khi không đang nhập liệu)
	useEffect(() => {
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.code === 'Space' && document.activeElement?.tagName !== 'INPUT') {
				e.preventDefault();
				handleSpin();
			}
		};
		window.addEventListener('keydown', onKeyDown);
		return () => window.removeEventListener('keydown', onKeyDown);
	}, [handleSpin]);

	const setQuickBet = (val: number) => {
		const clamped = Math.max(1, Math.min(Math.floor(balance) || 1, Math.floor(val)));
		setBetAmount(clamped);
	};

	return (
		<div style={{ padding: '16px 20px', background: '#f5f5f5', minHeight: 'calc(100vh - 60px)' }}>
			<Row gutter={[20, 20]} justify='center' align='top'>
				{/* Cột trái: Máy Slot + Thanh cược + Ngân hàng */}
				<Col xs={24} lg={15} xl={13}>
					{/* Thanh thông số chính */}
					<Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
						<Col xs={12} sm={8}>
							<Card bordered={false} bodyStyle={{ padding: '12px 14px' }} style={{ borderTop: `3px solid ${THEME_COLOR}`, borderRadius: 8 }}>
								<Statistic
									title='SỐ DƯ'
									value={balance}
									prefix={<DollarCircleOutlined />}
									valueStyle={{ color: THEME_COLOR, fontWeight: 800, fontSize: 22 }}
								/>
							</Card>
						</Col>
						<Col xs={12} sm={8}>
							<Card bordered={false} bodyStyle={{ padding: '12px 14px' }} style={{ borderTop: '3px solid #52c41a', borderRadius: 8 }}>
								<Statistic
									title='THẮNG GẦN NHẤT'
									value={winAmount}
									prefix='+$'
									valueStyle={{ color: winAmount > 0 ? '#52c41a' : '#8c8c8c', fontWeight: 800, fontSize: 22 }}
								/>
							</Card>
						</Col>
						<Col xs={24} sm={8}>
							<Card bordered={false} bodyStyle={{ padding: '12px 14px' }} style={{ borderTop: '3px solid #1f1f1f', borderRadius: 8 }}>
								<Text type='secondary' style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>
									TIỀN CƯỢC ($)
								</Text>
								<InputNumber
									min={1}
									max={Math.max(1, balance)}
									value={betAmount}
									onChange={(val) => setBetAmount(typeof val === 'number' ? val : 0)}
									disabled={isSpinning}
									style={{ width: '100%', fontWeight: 700 }}
								/>
							</Card>
						</Col>
					</Row>

					{/* Khung máy Slot Machine */}
					<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', marginBottom: 16 }}>
						<div style={styles.machineFrame}>
							<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
								<Space size={10}>
									<Tooltip title='Chế độ quay siêu tốc'>
										<Space size={4}>
											<ThunderboltOutlined style={{ color: turboMode ? '#faad14' : '#8c8c8c' }} />
											<Switch size='small' checked={turboMode} onChange={setTurboMode} />
										</Space>
									</Tooltip>
									<Tooltip title='Tự động quay liên tục'>
										<Space size={4}>
											<SyncOutlined spin={autoSpin} style={{ color: autoSpin ? '#52c41a' : '#8c8c8c' }} />
											<Switch size='small' checked={autoSpin} onChange={setAutoSpin} />
										</Space>
									</Tooltip>
								</Space>

								<Title
									level={4}
									onClick={handleSecretTrigger}
									style={{ color: '#fff', margin: 0, letterSpacing: '3px', cursor: 'pointer', userSelect: 'none' }}
								>
									<FireOutlined style={{ color: luckyMode ? '#52c41a' : '#faad14' }} /> SLOT MACHINE
								</Title>

								<Tooltip title='Xem bảng tỷ lệ trả thưởng'>
									<Button
										size='small'
										ghost
										icon={<InfoCircleOutlined />}
										onClick={() => setPaytableOpen(true)}
										style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.35)' }}
									>
										Thưởng
									</Button>
								</Tooltip>
							</div>

							{/* 3 Cuộn quay */}
							<div style={styles.reelsWrapper}>
								{reels.map((symbol, i) => {
									const isMatched = !isSpinning && matchedIndices.includes(i);
									return (
										<div
											key={i}
											style={{
												...styles.reelColumn,
												boxShadow: isMatched ? 'inset 0 0 0 4px #faad14, 0 0 18px rgba(250,173,20,0.6)' : 'none',
												backgroundColor: isMatched ? '#fffbe6' : '#ffffff',
											}}
										>
											<div
												style={{
													...styles.symbolTrack,
													animation: spinningStates[i]
														? `infiniteScroll ${turboMode ? '0.22s' : '0.45s'} linear infinite`
														: 'none',
													animationDelay: `${i * 0.12}s`,
												}}
											>
												{spinningStates[i] ? (
													[...SYMBOLS_CONFIG, ...SYMBOLS_CONFIG].map((s, idx) => (
														<div key={idx} style={styles.symbolItem}>
															{s.icon}
														</div>
													))
												) : (
													<div style={styles.symbolItem}>{symbol}</div>
												)}
											</div>
										</div>
									);
								})}
								<div style={styles.glassOverlay} />
							</div>

							{/* Nút cược nhanh + nút Quay chính */}
							<div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
								<div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 6 }}>
									{[10, 50, 100, 500].map((v) => (
										<Button
											key={v}
											size='small'
											disabled={isSpinning || balance < v}
											onClick={() => setQuickBet(v)}
											style={{ background: '#2a2a2a', color: '#fff', borderColor: '#444' }}
										>
											${v}
										</Button>
									))}
									<Button
										size='small'
										disabled={isSpinning}
										onClick={() => setQuickBet(Math.max(1, (betAmount || 1) / 2))}
										style={{ background: '#2a2a2a', color: '#faad14', borderColor: '#444' }}
									>
										1/2
									</Button>
									<Button
										size='small'
										disabled={isSpinning}
										onClick={() => setQuickBet((betAmount || 1) * 2)}
										style={{ background: '#2a2a2a', color: '#faad14', borderColor: '#444' }}
									>
										x2
									</Button>
									<Button
										size='small'
										disabled={isSpinning || balance < 1}
										onClick={() => setQuickBet(balance)}
										style={{ background: '#2a2a2a', color: '#ff7875', borderColor: '#444', fontWeight: 700 }}
									>
										ALL-IN
									</Button>
								</div>

								<div className='slot-mobile-spin'>
									<Button
										type='primary'
										block
										icon={<PlayCircleOutlined />}
										loading={isSpinning}
										onClick={handleSpin}
										style={{
											backgroundColor: THEME_COLOR,
											borderColor: THEME_COLOR,
											fontWeight: 700,
											borderRadius: 8,
										}}
									>
										{isSpinning ? 'Đang quay...' : `Quay ($${betAmount})`}
									</Button>
								</div>
								<Text style={{ color: 'rgba(255,255,255,0.65)', fontSize: 11, letterSpacing: '0.8px' }}>
									KÉO CẦN GẠT HOẶC NHẤN SPACE • ${betAmount} / LƯỢT
								</Text>
							</div>
						</div>

						{/* Cần gạt cổ điển bên cạnh (ẩn tự động trên màn hình quá nhỏ) */}
						<div
							className='slot-lever-desktop'
							style={{
								...styles.leverSystem,
								cursor: isSpinning ? 'not-allowed' : 'pointer',
							}}
							onClick={handleSpin}
							title='Kéo cần gạt để quay'
						>
							<div
								style={{
									...styles.leverRod,
									transform: isPulling ? 'rotateX(55deg)' : 'rotateX(0)',
									backgroundColor: isPulling ? '#999' : '#ccc',
								}}
							>
								<div
									style={{
										...styles.leverKnob,
										backgroundColor: isSpinning ? '#555' : THEME_COLOR,
										top: isPulling ? '-15px' : '-30px',
									}}
								/>
							</div>
							<div style={styles.leverBase} />
						</div>
					</div>

					{/* Ngân hàng nhà cái */}
					<Card
						bordered={false}
						style={{ boxShadow: '0 6px 18px rgba(0,0,0,0.06)', borderRadius: 8 }}
						title={
							<Space>
								<BankOutlined style={{ color: THEME_COLOR }} />
								<span>NGÂN HÀNG NHÀ CÁI</span>
							</Space>
						}
					>
						<Row gutter={[16, 12]} align='middle'>
							<Col xs={24} sm={8}>
								<Statistic title='TỔNG NỢ HIỆN TẠI' value={debt} prefix='$' valueStyle={{ color: debt > 0 ? '#cf1322' : '#52c41a', fontWeight: 700 }} />
								{debt > 0 && (
									<Text type='danger' style={{ fontSize: 12 }}>
										{spinsSinceLoan < 10
											? `Còn ${10 - spinsSinceLoan} lượt miễn lãi`
											: 'Đang cộng lãi 5% tổng nợ / lượt'}
									</Text>
								)}
							</Col>
							<Col xs={24} sm={9}>
								<Input
									value={bankInput}
									onChange={(e) => setBankInput(e.target.value)}
									onPressEnter={handleBorrow}
									placeholder='Nhập số tiền vay / trả'
								/>
							</Col>
							<Col xs={24} sm={7}>
								<Space direction='vertical' style={{ width: '100%' }} size={6}>
									<Button type='primary' danger block onClick={handleBorrow} disabled={isSpinning}>
										VAY THÊM
									</Button>
									<Space style={{ width: '100%' }}>
										<Button
											block
											onClick={() => handleRepay()}
											disabled={isSpinning || (debt <= 0 && bankInput.trim() !== 'reset' && bankInput.trim() !== 'admin')}
										>
											TRẢ NỢ
										</Button>
										{debt > 0 && balance >= debt && (
											<Button type='dashed' onClick={() => handleRepay(debt)} disabled={isSpinning}>
												Trả hết
											</Button>
										)}
									</Space>
								</Space>
							</Col>
						</Row>
					</Card>
				</Col>

				{/* Cột phải: Thống kê & Lịch sử quay */}
				<Col xs={24} lg={9} xl={7}>
					<Card
						bordered={false}
						style={{ boxShadow: '0 6px 18px rgba(0,0,0,0.06)', borderRadius: 8 }}
						title={
							<Space>
								<TrophyOutlined style={{ color: '#faad14' }} />
								<span>Thống kê &amp; Lịch sử</span>
							</Space>
						}
					>
						<Row gutter={[12, 12]}>
							<Col span={12}>
								<Statistic title='Tổng lượt quay' value={totalSpins} />
							</Col>
							<Col span={12}>
								<Statistic title='Thắng lớn nhất' value={biggestWin} prefix='$' valueStyle={{ color: '#52c41a' }} />
							</Col>
						</Row>

						<Divider orientation='left' style={{ margin: '14px 0 10px' }}>
							10 lượt gần nhất
						</Divider>
						{history.length === 0 ? (
							<Text type='secondary' style={{ display: 'block', textAlign: 'center', padding: '18px 0' }}>
								Chưa có lượt quay nào
							</Text>
						) : (
							<Space direction='vertical' style={{ width: '100%' }} size={6}>
								{history.map((item) => {
									const net = roundMoney(item.prize - item.bet);
									return (
										<div
											key={item.id}
											style={{
												display: 'flex',
												justifyContent: 'space-between',
												alignItems: 'center',
												padding: '6px 10px',
												background: item.isJackpot ? '#fffbe6' : '#fafafa',
												border: `1px solid ${item.isJackpot ? '#ffe58f' : '#f0f0f0'}`,
												borderRadius: 6,
											}}
										>
											<span style={{ fontSize: 20, letterSpacing: 4 }}>{item.reels.join('')}</span>
											<Tag color={net >= 0 ? 'success' : 'default'} style={{ marginRight: 0, fontWeight: 600 }}>
												{item.prize > 0 ? `+$${item.prize}` : `-$${item.bet}`}
											</Tag>
										</div>
									);
								})}
							</Space>
						)}
					</Card>
				</Col>
			</Row>

			{/* Modal Bảng trả thưởng */}
			<Modal title='Bảng tỷ lệ trả thưởng (Paytable)' visible={paytableOpen} onCancel={() => setPaytableOpen(false)} footer={null} centered width={460}>
				<div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr 1fr', fontWeight: 700, padding: '6px 8px', borderBottom: '1px solid #f0f0f0' }}>
					<span>Biểu tượng</span>
					<span style={{ textAlign: 'right' }}>Trùng 2</span>
					<span style={{ textAlign: 'right' }}>Trùng 3</span>
				</div>
				{SYMBOLS_CONFIG.slice()
					.reverse()
					.map((s) => (
						<div
							key={s.icon}
							style={{
								display: 'grid',
								gridTemplateColumns: '1.4fr 1fr 1fr',
								padding: '6px 8px',
								borderBottom: '1px solid #fafafa',
								background: s.isJackpot ? '#fffbe6' : 'transparent',
							}}
						>
							<span>
								{s.icon} {s.label} {s.isJackpot && <Tag color='gold'>JACKPOT</Tag>}
							</span>
							<span style={{ textAlign: 'right' }}>x{s.win2Mult}</span>
							<span style={{ textAlign: 'right', fontWeight: 700, color: s.isJackpot ? THEME_COLOR : '#1f1f1f' }}>
								x{s.win3Mult}
							</span>
						</div>
					))}
			</Modal>

			{/* Modal Ẩn: Danh sách Cheat Code (Nhấn 5 lần vào tiêu đề SLOT MACHINE để mở) */}
			<Modal
				title='🕵️ Danh sách Cheat Code (Ẩn)'
				visible={cheatModalOpen}
				onCancel={() => setCheatModalOpen(false)}
				footer={null}
				centered
				width={540}
			>
				<Text type='secondary' style={{ display: 'block', marginBottom: 12, fontSize: 12 }}>
					Nhập mã vào ô <strong>Ngân hàng nhà cái</strong> rồi bấm nút tương ứng, hoặc nhấn <strong>Chạy</strong> trực tiếp:
				</Text>
				<Space direction='vertical' style={{ width: '100%' }} size={8}>
					{CHEAT_CODES.map((item, idx) => (
						<div
							key={`${item.code}-${item.button}-${idx}`}
							style={{
								display: 'flex',
								justifyContent: 'space-between',
								alignItems: 'center',
								gap: 10,
								padding: '8px 10px',
								background: '#fafafa',
								border: '1px solid #f0f0f0',
								borderRadius: 6,
							}}
						>
							<div>
								<Tag color='volcano' style={{ fontFamily: 'monospace', fontWeight: 700 }}>
									{item.code}
								</Tag>
								<Tag color='default' style={{ fontSize: 11 }}>
									{item.button}
								</Tag>
								<div style={{ fontSize: 12, color: '#595959', marginTop: 2 }}>{item.desc}</div>
							</div>
							<Button
								size='small'
								type='primary'
								ghost
								disabled={isSpinning}
								onClick={() => {
									const action = item.button === 'TRẢ NỢ' ? 'repay' : 'borrow';
									tryRunCheatCode(item.code, action);
								}}
							>
								Chạy
							</Button>
						</div>
					))}
				</Space>
			</Modal>

			<style>{`
				@keyframes infiniteScroll {
					0% { transform: translateY(0); }
					100% { transform: translateY(-50%); }
				}
				.slot-mobile-spin { display: none; }
				@media (max-width: 768px) {
					.slot-lever-desktop { display: none !important; }
					.slot-mobile-spin { display: block; }
				}
			`}</style>
		</div>
	);
};

const styles: { [key: string]: React.CSSProperties } = {
	machineFrame: {
		backgroundColor: '#1a1a1a',
		padding: '20px',
		borderRadius: '24px',
		boxShadow: '0 18px 40px rgba(0,0,0,0.22)',
		border: `6px solid ${THEME_COLOR}`,
		width: '100%',
		textAlign: 'center',
		zIndex: 2,
		position: 'relative',
	},
	reelsWrapper: {
		display: 'flex',
		backgroundColor: '#262626',
		borderRadius: '12px',
		padding: '12px',
		gap: '10px',
		height: '200px',
		overflow: 'hidden',
		position: 'relative',
		border: '3px solid #333',
	},
	reelColumn: {
		flex: 1,
		backgroundColor: '#fff',
		borderRadius: '8px',
		position: 'relative',
		border: '1px solid #ddd',
		overflow: 'hidden',
		transition: 'box-shadow 0.25s ease, background-color 0.25s ease',
	},
	symbolTrack: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
	},
	symbolItem: {
		fontSize: '72px',
		height: '170px',
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
	},
	glassOverlay: {
		position: 'absolute',
		inset: 0,
		pointerEvents: 'none',
		background: 'linear-gradient(rgba(0,0,0,0.14) 0%, transparent 18%, transparent 82%, rgba(0,0,0,0.14) 100%)',
	},
	leverSystem: {
		marginLeft: '-4px',
		zIndex: 1,
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		perspective: '1000px',
	},
	leverRod: {
		width: '12px',
		height: '120px',
		backgroundColor: '#ccc',
		borderRadius: '10px',
		position: 'relative',
		transformOrigin: 'bottom center',
		transition: 'transform 0.35s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
	},
	leverKnob: {
		width: '38px',
		height: '38px',
		borderRadius: '50%',
		position: 'absolute',
		left: '-13px',
		boxShadow: 'inset -5px -5px 10px rgba(0,0,0,0.4)',
		transition: 'background-color 0.25s, top 0.35s',
	},
	leverBase: {
		width: '36px',
		height: '64px',
		backgroundColor: '#1a1a1a',
		borderRadius: '0 8px 8px 0',
		marginTop: '-4px',
	},
};

export default SlotMachine;
