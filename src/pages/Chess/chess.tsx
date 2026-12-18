import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Chess } from 'chess.js';
import type { Square } from 'chess.js';
import { Card, Button, Tag, Divider, Row, Col, message, Typography, Switch, Slider, Space, Modal, Alert, Tooltip } from 'antd';
import {
	ReloadOutlined,
	RobotOutlined,
	StockOutlined,
	UndoOutlined,
	SwapOutlined,
	BgColorsOutlined,
	UserOutlined,
} from '@ant-design/icons';
import { findBestAiMove, getBotProfileForElo } from './chessEngine';
import type { AiMoveResult } from './chessEngine';

const { Text } = Typography;

const INITIAL_FEN = new Chess().fen();

type BoardThemeKey = 'green' | 'wood';

const BOARD_THEMES: Record<BoardThemeKey, { name: string; light: string; dark: string; lastMove: string; selected: string }> = {
	green: {
		name: 'Xanh lá',
		light: '#eeeed2',
		dark: '#769656',
		lastMove: 'rgba(246, 246, 105, 0.65)',
		selected: 'rgba(255, 215, 0, 0.65)',
	},
	wood: {
		name: 'Gỗ cổ điển',
		light: '#f0d9b5',
		dark: '#b58863',
		lastMove: 'rgba(245, 246, 130, 0.55)',
		selected: 'rgba(217, 53, 35, 0.35)',
	},
};

const PIECE_SYMBOLS: Record<string, string> = {
	wP: '♙',
	wN: '♘',
	wB: '♗',
	wR: '♖',
	wQ: '♕',
	wK: '♔',
	bP: '♟',
	bN: '♞',
	bB: '♝',
	bR: '♜',
	bQ: '♛',
	bK: '♚',
};

const START_COUNTS: Record<string, number> = { q: 1, r: 2, b: 2, n: 2, p: 8 };
const MATERIAL_VAL: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };

function safeLoadJson<T>(key: string, fallback: T): T {
	try {
		const raw = localStorage.getItem(key);
		return raw ? (JSON.parse(raw) as T) : fallback;
	} catch {
		return fallback;
	}
}

function safeLoadGame(): Chess {
	try {
		const savedFen = localStorage.getItem('chess_game_fen');
		return savedFen ? new Chess(savedFen) : new Chess();
	} catch {
		localStorage.removeItem('chess_game_fen');
		return new Chess();
	}
}

function getCapturedAndAdvantage(chess: Chess) {
	const currentW: Record<string, number> = { q: 0, r: 0, b: 0, n: 0, p: 0 };
	const currentB: Record<string, number> = { q: 0, r: 0, b: 0, n: 0, p: 0 };

	for (const row of chess.board()) {
		for (const piece of row) {
			if (!piece || piece.type === 'k') continue;
			if (piece.color === 'w') currentW[piece.type] += 1;
			else currentB[piece.type] += 1;
		}
	}

	const capturedWhite: string[] = []; // Quân Trắng bị Đen ăn
	const capturedBlack: string[] = []; // Quân Đen bị Trắng ăn
	let whiteMat = 0;
	let blackMat = 0;

	for (const type of ['q', 'r', 'b', 'n', 'p']) {
		whiteMat += currentW[type] * MATERIAL_VAL[type];
		blackMat += currentB[type] * MATERIAL_VAL[type];
		const lostW = Math.max(0, START_COUNTS[type] - currentW[type]);
		const lostB = Math.max(0, START_COUNTS[type] - currentB[type]);
		for (let i = 0; i < lostW; i += 1) capturedWhite.push(PIECE_SYMBOLS[`w${type.toUpperCase()}`]);
		for (let i = 0; i < lostB; i += 1) capturedBlack.push(PIECE_SYMBOLS[`b${type.toUpperCase()}`]);
	}

	return {
		capturedWhite,
		capturedBlack,
		whiteAdvantage: whiteMat - blackMat,
	};
}

const ChessGame: React.FC = () => {
	const [game, setGame] = useState<Chess>(() => safeLoadGame());
	const [fenHistory, setFenHistory] = useState<string[]>(() => {
		const saved = safeLoadJson<string[]>('chess_game_fen_history', []);
		return saved.length > 0 ? saved : [safeLoadGame().fen()];
	});
	const [moveHistory, setMoveHistory] = useState<string[]>(() => safeLoadJson<string[]>('chess_game_history', []));
	const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(() =>
		safeLoadJson<{ from: Square; to: Square } | null>('chess_game_lastmove', null),
	);
	const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
	const [possibleMoves, setPossibleMoves] = useState<Square[]>([]);
	const [isAiThinking, setIsAiThinking] = useState(false);
	const [aiEnabled, setAiEnabled] = useState<boolean>(() => safeLoadJson<boolean>('chess_game_ai_enabled', true));
	const [elo, setElo] = useState<number>(() => {
		const savedElo = localStorage.getItem('chess_game_elo');
		const parsed = savedElo ? parseInt(savedElo, 10) : 1600;
		return Number.isNaN(parsed) ? 1600 : Math.min(2800, Math.max(400, parsed));
	});
	const [boardFlipped, setBoardFlipped] = useState(false);
	const [boardTheme, setBoardTheme] = useState<BoardThemeKey>(() => {
		const saved = localStorage.getItem('chess_game_theme');
		return saved === 'wood' ? 'wood' : 'green';
	});
	const [promotionMove, setPromotionMove] = useState<{ from: Square; to: Square } | null>(null);
	const [aiStats, setAiStats] = useState<Omit<AiMoveResult, 'move'> | null>(null);

	const historyScrollRef = useRef<HTMLDivElement | null>(null);
	const PRIMARY_COLOR = '#D93523';
	const theme = BOARD_THEMES[boardTheme];
	const botProfile = getBotProfileForElo(elo);

	const { capturedWhite, capturedBlack, whiteAdvantage } = useMemo(() => getCapturedAndAdvantage(game), [game]);

	useEffect(() => {
		localStorage.setItem('chess_game_fen', game.fen());
		localStorage.setItem('chess_game_fen_history', JSON.stringify(fenHistory));
		localStorage.setItem('chess_game_history', JSON.stringify(moveHistory));
		localStorage.setItem('chess_game_elo', elo.toString());
		localStorage.setItem('chess_game_lastmove', JSON.stringify(lastMove));
		localStorage.setItem('chess_game_ai_enabled', JSON.stringify(aiEnabled));
		localStorage.setItem('chess_game_theme', boardTheme);
	}, [game, fenHistory, moveHistory, elo, lastMove, aiEnabled, boardTheme]);

	useEffect(() => {
		if (historyScrollRef.current) {
			historyScrollRef.current.scrollTop = historyScrollRef.current.scrollHeight;
		}
	}, [moveHistory]);

	const checkGameOver = (gameInstance: Chess) => {
		if (gameInstance.isGameOver()) {
			if (gameInstance.isCheckmate()) {
				const winner = gameInstance.turn() === 'w' ? 'ĐEN' : 'TRẮNG';
				message.error(`CHIẾU HẾT! QUÂN ${winner} CHIẾN THẮNG!`);
			} else if (gameInstance.isStalemate()) {
				message.info('HÒA CỜ (PAT / STALEMATE)');
			} else if (gameInstance.isThreefoldRepetition()) {
				message.info('HÒA CỜ (LẶP LẠI THẾ CỜ 3 LẦN)');
			} else if (gameInstance.isInsufficientMaterial()) {
				message.info('HÒA CỜ (KHÔNG ĐỦ LỰC LƯỢNG CHIẾU HẾT)');
			} else if (gameInstance.isDraw()) {
				message.info('HÒA THEO LUẬT FIDE');
			}
		}
	};

	const commitMove = (nextGame: Chess, from: Square, to: Square, san: string) => {
		setLastMove({ from, to });
		setGame(nextGame);
		setFenHistory((prev) => [...prev, nextGame.fen()]);
		setMoveHistory((prev) => [...prev, san]);
		checkGameOver(nextGame);
	};

	useEffect(() => {
		if (!aiEnabled || game.turn() !== 'b' || game.isGameOver() || promotionMove) {
			setIsAiThinking(false);
			return;
		}

		setIsAiThinking(true);
		const currentFen = game.fen();
		const timer = setTimeout(() => {
			const result = findBestAiMove(currentFen, elo);
			if (result.move) {
				const finalGame = new Chess(currentFen);
				const executed = finalGame.move(result.move);
				if (executed) {
					setAiStats({
						scoreCp: result.scoreCp,
						depth: result.depth,
						nodes: result.nodes,
						timeMs: result.timeMs,
						fromBook: result.fromBook,
						botProfile: result.botProfile,
					});
					commitMove(finalGame, executed.from, executed.to, executed.san);
				}
			}
			setIsAiThinking(false);
		}, 260);

		return () => {
			clearTimeout(timer);
			setIsAiThinking(false);
		};
	}, [game, aiEnabled, promotionMove, elo]);

	const onSquareClick = (square: Square) => {
		if (game.isGameOver() || isAiThinking || promotionMove) return;
		if (aiEnabled && game.turn() === 'b') return;

		const clickedPiece = game.get(square);

		if (!selectedSquare) {
			if (clickedPiece && clickedPiece.color === game.turn()) {
				setSelectedSquare(square);
				setPossibleMoves(game.moves({ square, verbose: true }).map((m) => m.to));
			}
			return;
		}

		// Nhấn lại chính ô đang chọn -> bỏ chọn
		if (square === selectedSquare) {
			setSelectedSquare(null);
			setPossibleMoves([]);
			return;
		}

		// Chuyển nhanh sang quân cờ cùng màu khác bằng 1 lần nhấn
		if (clickedPiece && clickedPiece.color === game.turn()) {
			setSelectedSquare(square);
			setPossibleMoves(game.moves({ square, verbose: true }).map((m) => m.to));
			return;
		}

		const piece = game.get(selectedSquare);
		const isPromotion =
			piece?.type === 'p' &&
			((piece.color === 'w' && square[1] === '8') || (piece.color === 'b' && square[1] === '1'));

		if (isPromotion && game.moves({ square: selectedSquare, verbose: true }).some((m) => m.to === square)) {
			setPromotionMove({ from: selectedSquare, to: square });
		} else {
			const gameCopy = new Chess(game.fen());
			try {
				const move = gameCopy.move({ from: selectedSquare, to: square, promotion: 'q' });
				if (move) {
					commitMove(gameCopy, move.from, move.to, move.san);
				}
			} catch {
				// Nước đi không hợp lệ -> chỉ bỏ chọn
			}
		}

		setSelectedSquare(null);
		setPossibleMoves([]);
	};

	const handleUndo = () => {
		if (isAiThinking || fenHistory.length <= 1) return;
		// Nếu đang đấu với AI và tới lượt Trắng, lùi 2 nước (cả nước AI và nước người chơi)
		const stepsBack = aiEnabled && game.turn() === 'w' && fenHistory.length >= 3 ? 2 : 1;
		const nextFenHistory = fenHistory.slice(0, fenHistory.length - stepsBack);
		const nextMoveHistory = moveHistory.slice(0, Math.max(0, moveHistory.length - stepsBack));
		const prevFen = nextFenHistory[nextFenHistory.length - 1] || INITIAL_FEN;

		setGame(new Chess(prevFen));
		setFenHistory(nextFenHistory);
		setMoveHistory(nextMoveHistory);
		setLastMove(null);
		setSelectedSquare(null);
		setPossibleMoves([]);
		setPromotionMove(null);
	};

	const handleNewGame = () => {
		const newGame = new Chess();
		setGame(newGame);
		setFenHistory([newGame.fen()]);
		setMoveHistory([]);
		setLastMove(null);
		setSelectedSquare(null);
		setPossibleMoves([]);
		setPromotionMove(null);
		setAiStats(null);
		setIsAiThinking(false);
		localStorage.removeItem('chess_game_fen');
		localStorage.removeItem('chess_game_fen_history');
		localStorage.removeItem('chess_game_history');
		localStorage.removeItem('chess_game_lastmove');
	};

	const renderStatusBanner = () => {
		let bg = game.turn() === 'w' ? '#ffffff' : '#1f1f1f';
		let color = game.turn() === 'w' ? '#1f1f1f' : '#ffffff';
		let content: React.ReactNode = game.turn() === 'w' ? 'LƯỢT QUÂN TRẮNG' : 'LƯỢT QUÂN ĐEN';

		if (game.isCheckmate()) {
			const winner = game.turn() === 'w' ? 'ĐEN' : 'TRẮNG';
			bg = PRIMARY_COLOR;
			color = '#ffffff';
			content = `CHIẾU HẾT — QUÂN ${winner} THẮNG!`;
		} else if (game.isDraw()) {
			bg = '#faad14';
			color = '#1f1f1f';
			content = 'HÒA CỜ';
		} else if (isAiThinking) {
			bg = '#1f1f1f';
			color = '#ffffff';
			content = (
				<>
					<RobotOutlined spin /> {botProfile.name.toUpperCase()} ({elo}) ĐANG NGHĨ...
				</>
			);
		} else if (game.inCheck()) {
			bg = '#fff1f0';
			color = PRIMARY_COLOR;
			content = `CHIẾU TƯỚNG! — LƯỢT ${game.turn() === 'w' ? 'TRẮNG' : 'ĐEN'}`;
		}

		return (
			<div
				style={{
					textAlign: 'center',
					marginBottom: '14px',
					padding: '12px 14px',
					border: `2px solid ${PRIMARY_COLOR}`,
					borderRadius: '6px',
					fontWeight: 700,
					backgroundColor: bg,
					color,
					letterSpacing: '0.3px',
				}}
			>
				{content}
			</div>
		);
	};

	const renderPlayerBar = (side: 'w' | 'b') => {
		const isBot = side === 'b' && aiEnabled;
		const captured = side === 'w' ? capturedBlack : capturedWhite;
		const adv = side === 'w' ? whiteAdvantage : -whiteAdvantage;
		const isActive = !game.isGameOver() && game.turn() === side;

		return (
			<div
				style={{
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'space-between',
					padding: '8px 12px',
					background: isActive ? '#fff' : '#f5f5f5',
					border: `1px solid ${isActive ? PRIMARY_COLOR : '#e8e8e8'}`,
					borderRadius: '6px',
					marginBottom: side === (boardFlipped ? 'w' : 'b') ? '8px' : 0,
					marginTop: side === (boardFlipped ? 'b' : 'w') ? '8px' : 0,
				}}
			>
				<Space size={8}>
					{isBot ? <RobotOutlined style={{ color: botProfile.badgeColor, fontSize: 16 }} /> : <UserOutlined />}
					<Text strong>
						{isBot ? `${botProfile.name} (${elo})` : side === 'w' ? 'Bạn (Trắng)' : 'Người chơi 2 (Đen)'}
					</Text>
					{isBot && (
						<Tag color={botProfile.badgeColor} style={{ marginRight: 0, fontSize: 11 }}>
							{botProfile.title}
						</Tag>
					)}
				</Space>
				<div style={{ display: 'flex', alignItems: 'center', gap: 4, minHeight: 22 }}>
					<span style={{ fontSize: 16, letterSpacing: -1, color: '#333' }}>{captured.join('')}</span>
					{adv > 0 && (
						<Tag color='default' style={{ marginRight: 0, fontWeight: 600 }}>
							+{adv}
						</Tag>
					)}
				</div>
			</div>
		);
	};

	const renderBoard = () => {
		const board = [];
		const rows = boardFlipped ? ['1', '2', '3', '4', '5', '6', '7', '8'] : ['8', '7', '6', '5', '4', '3', '2', '1'];
		const cols = boardFlipped ? ['h', 'g', 'f', 'e', 'd', 'c', 'b', 'a'] : ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
		const isCheck = game.inCheck();

		for (let i = 0; i < 8; i += 1) {
			for (let j = 0; j < 8; j += 1) {
				const squarePos = (cols[j] + rows[i]) as Square;
				const piece = game.get(squarePos);
				const fileIdx = cols[j].charCodeAt(0) - 97;
				const rankIdx = parseInt(rows[i], 10) - 1;
				const isDark = (fileIdx + rankIdx) % 2 === 0;
				const isPossibleMove = possibleMoves.includes(squarePos);
				const isSelected = selectedSquare === squarePos;
				const isLastMoveSquare = lastMove && (lastMove.from === squarePos || lastMove.to === squarePos);
				const highlightCheck = isCheck && piece?.type === 'k' && piece?.color === game.turn();

				const coordColor = isDark ? theme.light : theme.dark;

				board.push(
					<div
						key={squarePos}
						onClick={() => onSquareClick(squarePos)}
						style={{
							width: '100%',
							aspectRatio: '1/1',
							display: 'flex',
							justifyContent: 'center',
							alignItems: 'center',
							fontSize: 'min(7.5vw, 48px)',
							cursor: isAiThinking ? 'not-allowed' : 'pointer',
							backgroundColor: isDark ? theme.dark : theme.light,
							backgroundImage: highlightCheck
								? 'radial-gradient(circle, rgba(255,0,0,0.85) 0%, rgba(217,53,35,0.45) 65%, transparent 100%)'
								: undefined,
							position: 'relative',
							boxSizing: 'border-box',
							userSelect: 'none',
						}}
					>
						{/* Tọa độ hàng (1-8) ở cột trái ngoài cùng */}
						{j === 0 && (
							<span
								style={{
									position: 'absolute',
									top: 3,
									left: 4,
									fontSize: '11px',
									fontWeight: 700,
									lineHeight: 1,
									color: coordColor,
									pointerEvents: 'none',
									zIndex: 2,
								}}
							>
								{rows[i]}
							</span>
						)}
						{/* Tọa độ cột (a-h) ở hàng dưới cùng */}
						{i === 7 && (
							<span
								style={{
									position: 'absolute',
									bottom: 3,
									right: 4,
									fontSize: '11px',
									fontWeight: 700,
									lineHeight: 1,
									color: coordColor,
									pointerEvents: 'none',
									zIndex: 2,
								}}
							>
								{cols[j]}
							</span>
						)}

						{/* Highlight nước đi gần nhất hoặc ô đang chọn */}
						{(isSelected || isLastMoveSquare) && !highlightCheck && (
							<div
								style={{
									position: 'absolute',
									inset: 0,
									backgroundColor: isSelected ? theme.selected : theme.lastMove,
									zIndex: 1,
									pointerEvents: 'none',
								}}
							/>
						)}

						{/* Gợi ý nước đi hợp lệ */}
						{isPossibleMove && (
							<div
								style={{
									position: 'absolute',
									width: piece ? '86%' : '28%',
									height: piece ? '86%' : '28%',
									border: piece ? '4px solid rgba(0, 0, 0, 0.25)' : 'none',
									borderRadius: '50%',
									backgroundColor: piece ? 'transparent' : 'rgba(0, 0, 0, 0.2)',
									pointerEvents: 'none',
									zIndex: 2,
								}}
							/>
						)}

						{/* Quân cờ với viền tương phản rõ nét */}
						{piece && (
							<span
								style={{
									display: 'block',
									lineHeight: 1,
									zIndex: 3,
									color: piece.color === 'w' ? '#ffffff' : '#141414',
									textShadow:
										piece.color === 'w'
											? '0 0 2px #000, 0 1px 3px rgba(0,0,0,0.85)'
											: '0 0 1px rgba(255,255,255,0.65), 0 1px 2px rgba(0,0,0,0.35)',
								}}
							>{`${PIECE_SYMBOLS[piece.color + piece.type.toUpperCase()]}\uFE0E`}</span>
						)}
					</div>,
				);
			}
		}
		return board;
	};

	// Gom lịch sử thành từng cặp nước (1. e4 e5) giống Chess.com
	const movePairs: { turn: number; white: string; black?: string }[] = [];
	for (let i = 0; i < moveHistory.length; i += 2) {
		movePairs.push({
			turn: Math.floor(i / 2) + 1,
			white: moveHistory[i],
			black: moveHistory[i + 1],
		});
	}

	return (
		<div style={{ padding: '16px 20px', background: '#f5f5f5', minHeight: 'calc(100vh - 60px)' }}>
			<Row gutter={[24, 24]} justify='center' align='top'>
				<Col xs={24} lg={13} xl={11}>
					<Card
						bordered={false}
						bodyStyle={{ padding: '12px' }}
						style={{
							boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
							borderTop: `4px solid ${PRIMARY_COLOR}`,
							borderRadius: '8px',
						}}
					>
						{renderPlayerBar(boardFlipped ? 'w' : 'b')}
						<div
							style={{
								display: 'grid',
								gridTemplateColumns: 'repeat(8, 12.5%)',
								border: '2px solid #262626',
								borderRadius: '4px',
								gap: 0,
								lineHeight: 0,
								overflow: 'hidden',
							}}
						>
							{renderBoard()}
						</div>
						{renderPlayerBar(boardFlipped ? 'b' : 'w')}
					</Card>
				</Col>

				<Col xs={24} lg={10} xl={8}>
					<Card
						bordered={false}
						bodyStyle={{ padding: '16px' }}
						style={{ boxShadow: '0 8px 24px rgba(0,0,0,0.08)', borderRadius: '8px' }}
					>
						{renderStatusBanner()}

						{aiEnabled && aiStats && (
							<div style={{ marginBottom: '14px' }}>
								<div
									style={{
										display: 'flex',
										height: '12px',
										borderRadius: '6px',
										overflow: 'hidden',
										border: '1px solid #d9d9d9',
										marginBottom: '6px',
									}}
								>
									{(() => {
										const blackPct = Math.max(5, Math.min(95, Math.round(100 / (1 + Math.exp(-aiStats.scoreCp / 300)))));
										const whitePct = 100 - blackPct;
										return (
											<>
												<div style={{ width: `${whitePct}%`, background: '#f5f5f5', transition: 'width 0.3s ease' }} />
												<div style={{ width: `${blackPct}%`, background: '#262626', transition: 'width 0.3s ease' }} />
											</>
										);
									})()}
								</div>
								<Alert
									message={
										aiStats.fromBook
											? `${aiStats.botProfile.name} đi theo Sách khai cuộc`
											: `${aiStats.botProfile.name} • Độ sâu ${aiStats.depth} (${(aiStats.timeMs / 1000).toFixed(2)}s)`
									}
									description={`Đánh giá (Đen): ${aiStats.scoreCp >= 0 ? '+' : ''}${(aiStats.scoreCp / 100).toFixed(
										2,
									)} | ${aiStats.nodes.toLocaleString()} thế cờ`}
									type='info'
									showIcon
								/>
							</div>
						)}

						<Space
							direction='vertical'
							style={{ width: '100%', background: '#fafafa', padding: '14px', borderRadius: '6px', border: '1px solid #f0f0f0' }}
						>
							<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
								<Text strong>
									<RobotOutlined /> Bot AI
								</Text>
								<Switch
									checked={aiEnabled}
									onChange={(val) => {
										setAiEnabled(val);
										if (!val) setAiStats(null);
									}}
								/>
							</div>
							<Divider style={{ margin: '6px 0' }} />
							<div>
								<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
									<Text strong>
										<StockOutlined /> {botProfile.name} — {elo} ELO
									</Text>
									<Tag color={botProfile.badgeColor} style={{ marginRight: 0 }}>
										{botProfile.title}
									</Tag>
								</div>
								<Text type='secondary' style={{ fontSize: '12px' }}>
									{botProfile.description}
								</Text>
							</div>
							<Slider
								min={400}
								max={2800}
								step={100}
								value={elo}
								onChange={setElo}
								disabled={!aiEnabled}
								trackStyle={{ backgroundColor: PRIMARY_COLOR }}
								handleStyle={{ borderColor: PRIMARY_COLOR }}
							/>
						</Space>

						<Divider orientation='left' style={{ margin: '14px 0 10px' }}>
							LỊCH SỬ NƯỚC ĐI ({moveHistory.length})
						</Divider>
						<div
							ref={historyScrollRef}
							style={{
								height: '145px',
								overflowY: 'auto',
								background: '#fff',
								border: '1px solid #e8e8e8',
								borderRadius: '6px',
								padding: '6px 10px',
								marginBottom: '14px',
								fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
								fontSize: '13px',
							}}
						>
							{movePairs.length === 0 ? (
								<Text type='secondary' style={{ display: 'block', textAlign: 'center', marginTop: 48 }}>
									Chưa có nước đi nào
								</Text>
							) : (
								movePairs.map((pair, idx) => (
									<div
										key={pair.turn}
										style={{
											display: 'grid',
											gridTemplateColumns: '36px 1fr 1fr',
											padding: '3px 6px',
											borderRadius: '4px',
											background: idx % 2 === 0 ? '#fafafa' : 'transparent',
										}}
									>
										<Text type='secondary'>{pair.turn}.</Text>
										<Text strong={idx === movePairs.length - 1 && !pair.black}>{pair.white}</Text>
										<Text strong={idx === movePairs.length - 1 && Boolean(pair.black)}>{pair.black || ''}</Text>
									</div>
								))
							)}
						</div>

						<Row gutter={[8, 8]} style={{ marginBottom: '10px' }}>
							<Col span={8}>
								<Tooltip title='Lùi lại nước đi trước'>
									<Button
										block
										icon={<UndoOutlined />}
										disabled={isAiThinking || fenHistory.length <= 1}
										onClick={handleUndo}
									>
										Đi lại
									</Button>
								</Tooltip>
							</Col>
							<Col span={8}>
								<Tooltip title='Xoay góc nhìn bàn cờ'>
									<Button block icon={<SwapOutlined />} onClick={() => setBoardFlipped((prev) => !prev)}>
										Xoay bàn
									</Button>
								</Tooltip>
							</Col>
							<Col span={8}>
								<Tooltip title='Đổi giao diện bàn cờ'>
									<Button
										block
										icon={<BgColorsOutlined />}
										onClick={() => setBoardTheme((prev) => (prev === 'green' ? 'wood' : 'green'))}
									>
										{theme.name === 'Xanh lá' ? 'Màu gỗ' : 'Xanh lá'}
									</Button>
								</Tooltip>
							</Col>
						</Row>

						<Button
							block
							size='large'
							icon={<ReloadOutlined />}
							onClick={handleNewGame}
							style={{
								backgroundColor: PRIMARY_COLOR,
								borderColor: PRIMARY_COLOR,
								color: '#fff',
								fontWeight: 'bold',
								borderRadius: '6px',
							}}
						>
							VÁN MỚI
						</Button>
					</Card>
				</Col>
			</Row>

			<Modal title='Chọn quân phong cấp' visible={!!promotionMove} footer={null} closable={false} centered width={320}>
				<div style={{ display: 'flex', justifyContent: 'space-around', padding: '16px 0' }}>
					{[
						{ key: 'q', name: 'Hậu' },
						{ key: 'r', name: 'Xe' },
						{ key: 'b', name: 'Tượng' },
						{ key: 'n', name: 'Mã' },
					].map((p) => (
						<Button
							key={p.key}
							onClick={() => {
								if (!promotionMove) return;
								const gameCopy = new Chess(game.fen());
								const move = gameCopy.move({ from: promotionMove.from, to: promotionMove.to, promotion: p.key });
								if (move) {
									commitMove(gameCopy, move.from, move.to, move.san);
								}
								setPromotionMove(null);
							}}
							style={{
								height: '68px',
								width: '64px',
								display: 'flex',
								flexDirection: 'column',
								alignItems: 'center',
								justifyContent: 'center',
								gap: 2,
							}}
						>
							<span style={{ fontSize: '26px', lineHeight: 1 }}>
								{PIECE_SYMBOLS[(game.turn() === 'w' ? 'w' : 'b') + p.key.toUpperCase()]}
							</span>
							<span style={{ fontSize: '11px' }}>{p.name}</span>
						</Button>
					))}
				</div>
			</Modal>
		</div>
	);
};

export default ChessGame;
