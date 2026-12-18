import { Chess } from 'chess.js';
import type { Move, Square } from 'chess.js';

export interface BotProfile {
	name: string;
	title: string;
	minElo: number;
	maxElo: number;
	description: string;
	badgeColor: string;
}

export interface AiMoveResult {
	move: Move | null;
	scoreCp: number; // Positive = Black (AI) advantage, Negative = White advantage
	depth: number;
	nodes: number;
	timeMs: number;
	fromBook: boolean;
	botProfile: BotProfile;
}

// Hồ sơ Bot theo chuẩn phân hạng Elo của Chess.com
export const BOT_PROFILES: BotProfile[] = [
	{
		name: 'Martin',
		title: 'Người mới',
		minElo: 400,
		maxElo: 699,
		description: 'Hay bỏ sót đòn chiến thuật và để treo quân, phù hợp tập làm quen.',
		badgeColor: '#8c8c8c',
	},
	{
		name: 'Elani',
		title: 'Nhập môn',
		minElo: 700,
		maxElo: 999,
		description: 'Biết ăn quân cơ bản nhưng đôi lúc vẫn mắc sai lầm ở trung cuộc.',
		badgeColor: '#52c41a',
	},
	{
		name: 'Emir',
		title: 'Nghiệp dư',
		minElo: 1000,
		maxElo: 1399,
		description: 'Biết phát triển quân và khai cuộc cơ bản, thỉnh thoảng bỏ sót đòn 2 nước.',
		badgeColor: '#13c2c2',
	},
	{
		name: 'Antonio',
		title: 'Câu lạc bộ',
		minElo: 1400,
		maxElo: 1799,
		description: 'Chơi chắc chắn, biết trừng phạt sai lầm và có chiến thuật rõ ràng.',
		badgeColor: '#1890ff',
	},
	{
		name: 'Li',
		title: 'Kiện tướng',
		minElo: 1800,
		maxElo: 2199,
		description: 'Khai cuộc bài bản, tính toán sâu, rất hiếm khi mắc lỗi chiến thuật.',
		badgeColor: '#722ed1',
	},
	{
		name: 'IM Hikaru-Bot',
		title: 'Kiện tướng QT',
		minElo: 2200,
		maxElo: 2599,
		description: 'Chiến thuật sắc bén, phòng thủ chặt và xử lý tàn cuộc chính xác.',
		badgeColor: '#fa8c16',
	},
	{
		name: 'Grandmaster',
		title: 'Đại kiện tướng',
		minElo: 2600,
		maxElo: 2800,
		description: 'Sức mạnh tối đa của engine: tìm kiếm sâu, gần như không sai sót.',
		badgeColor: '#cf1322',
	},
];

export function getBotProfileForElo(elo: number): BotProfile {
	return BOT_PROFILES.find((p) => elo >= p.minElo && elo <= p.maxElo) || BOT_PROFILES[BOT_PROFILES.length - 1];
}

// ============================================================================
// 1. Sách khai cuộc đa dạng cho quân Đen (theo chuẩn lý thuyết khai cuộc)
// ============================================================================
const OPENING_BOOK: Record<string, { san: string; weight: number }[]> = {
	'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq': [
		{ san: 'e5', weight: 32 },
		{ san: 'c5', weight: 34 }, // Sicilian
		{ san: 'e6', weight: 17 }, // French
		{ san: 'c6', weight: 17 }, // Caro-Kann
	],
	'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq': [
		{ san: 'd5', weight: 38 },
		{ san: 'Nf6', weight: 40 },
		{ san: 'e6', weight: 12 },
		{ san: 'f5', weight: 10 },
	],
	'rnbqkbnr/pppppppp/8/8/2P5/8/PP1PPPPP/RNBQKBNR b KQkq': [
		{ san: 'e5', weight: 40 },
		{ san: 'Nf6', weight: 35 },
		{ san: 'c5', weight: 25 },
	],
	'rnbqkbnr/pppppppp/8/8/8/5N2/PPPPPPPP/RNBQKB1R b KQkq': [
		{ san: 'd5', weight: 45 },
		{ san: 'Nf6', weight: 40 },
		{ san: 'c5', weight: 15 },
	],
	'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq': [
		{ san: 'Nc6', weight: 72 },
		{ san: 'Nf6', weight: 28 },
	],
	'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq': [
		{ san: 'Bc5', weight: 55 },
		{ san: 'Nf6', weight: 45 },
	],
	'r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq': [
		{ san: 'a6', weight: 62 },
		{ san: 'Nf6', weight: 38 },
	],
	'rnbqkbnr/pp1ppppp/8/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq': [
		{ san: 'd6', weight: 40 },
		{ san: 'Nc6', weight: 35 },
		{ san: 'e6', weight: 25 },
	],
	'rnbqkbnr/pp1ppppp/8/2p5/4P3/2N5/PPPP1PPP/R1BQKBNR b KQkq': [
		{ san: 'Nc6', weight: 55 },
		{ san: 'e6', weight: 25 },
		{ san: 'd6', weight: 20 },
	],
	'rnbqkbnr/pppp1ppp/4p3/8/3PP3/8/PPP2PPP/RNBQKBNR b KQkq': [{ san: 'd5', weight: 100 }],
	'rnbqkbnr/pp1ppppp/2p5/8/3PP3/8/PPP2PPP/RNBQKBNR b KQkq': [{ san: 'd5', weight: 100 }],
	'rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq': [
		{ san: 'e6', weight: 50 },
		{ san: 'c6', weight: 35 },
		{ san: 'dxc4', weight: 15 },
	],
	'rnbqkb1r/pppppppp/5n2/8/2PP4/8/PP2PPPP/RNBQKBNR b KQkq': [
		{ san: 'e6', weight: 50 },
		{ san: 'g6', weight: 50 },
	],
	'rnbqkbnr/ppp1pppp/8/3p4/3P1B2/8/PPP1PPPP/RN1QKBNR b KQkq': [
		{ san: 'Nf6', weight: 55 },
		{ san: 'c5', weight: 45 }, // London counter
	],
};

function getBookKey(fen: string): string {
	return fen.split(' ').slice(0, 3).join(' ');
}

function pickWeightedMove(entries: { san: string; weight: number }[]): string {
	const total = entries.reduce((sum, e) => sum + e.weight, 0);
	let roll = Math.random() * total;
	for (const entry of entries) {
		roll -= entry.weight;
		if (roll <= 0) return entry.san;
	}
	return entries[0].san;
}

// ============================================================================
// 2. Fast Internal Integer-Board Engine (~100x nhanh hơn duyệt trực tiếp chess.js)
//    Quân cờ: +1..+6 = Trắng (P,N,B,R,Q,K), -1..-6 = Đen (p,n,b,r,q,k), 0 = Trống
// ============================================================================
const EMPTY = 0;
const PAWN = 1;
const KNIGHT = 2;
const BISHOP = 3;
const ROOK = 4;
const QUEEN = 5;
const KING = 6;

const VAL = [0, 100, 320, 330, 500, 900, 20000];

// Castling bitmask
const WK_CASTLE = 1;
const WQ_CASTLE = 2;
const BK_CASTLE = 4;
const BQ_CASTLE = 8;

// Move encoding (32-bit integer):
// bits 0-5: from (0..63)
// bits 6-11: to (0..63)
// bits 12-14: captured piece type (0..6)
// bits 15-17: promotion piece type (0..5)
// bit 18: isEnPassant
// bit 19: isCastle
function encodeMove(from: number, to: number, cap: number, promo: number, isEp: number, isCastle: number): number {
	return from | (to << 6) | (cap << 12) | (promo << 15) | (isEp << 18) | (isCastle << 19);
}

// Piece-Square Tables (flat 64-element arrays, index 0 = a8 ... 63 = h1, góc nhìn quân Đen)
const PST_PAWN = [
	0, 0, 0, 0, 0, 0, 0, 0,
	5, 10, 10, -20, -20, 10, 10, 5,
	5, -5, -10, 0, 0, -10, -5, 5,
	0, 0, 0, 22, 22, 0, 0, 0,
	5, 5, 12, 28, 28, 12, 5, 5,
	12, 12, 20, 32, 32, 20, 12, 12,
	50, 50, 50, 55, 55, 50, 50, 50,
	0, 0, 0, 0, 0, 0, 0, 0,
];

const PST_KNIGHT = [
	-50, -40, -30, -30, -30, -30, -40, -50,
	-40, -20, 0, 5, 5, 0, -20, -40,
	-30, 5, 12, 16, 16, 12, 5, -30,
	-30, 5, 16, 22, 22, 16, 5, -30,
	-30, 0, 16, 22, 22, 16, 0, -30,
	-30, 5, 12, 16, 16, 12, 5, -30,
	-40, -20, 0, 0, 0, 0, -20, -40,
	-50, -40, -30, -30, -30, -30, -40, -50,
];

const PST_BISHOP = [
	-20, -10, -10, -10, -10, -10, -10, -20,
	-10, 5, 0, 0, 0, 0, 5, -10,
	-10, 10, 10, 10, 10, 10, 10, -10,
	-10, 0, 12, 12, 12, 12, 0, -10,
	-10, 5, 6, 12, 12, 6, 5, -10,
	-10, 0, 5, 10, 10, 5, 0, -10,
	-10, 0, 0, 0, 0, 0, 0, -10,
	-20, -10, -10, -10, -10, -10, -10, -20,
];

const PST_ROOK = [
	0, 0, 2, 6, 6, 2, 0, 0,
	-5, 0, 0, 0, 0, 0, 0, -5,
	-5, 0, 0, 0, 0, 0, 0, -5,
	-5, 0, 0, 0, 0, 0, 0, -5,
	-5, 0, 0, 0, 0, 0, 0, -5,
	-5, 0, 0, 0, 0, 0, 0, -5,
	5, 12, 12, 12, 12, 12, 12, 5,
	0, 0, 0, 5, 5, 0, 0, 0,
];

const PST_QUEEN = [
	-20, -10, -10, -5, -5, -10, -10, -20,
	-10, 0, 5, 0, 0, 0, 0, -10,
	-10, 5, 5, 5, 5, 5, 0, -10,
	0, 0, 5, 5, 5, 5, 0, -5,
	-5, 0, 5, 5, 5, 5, 0, -5,
	-10, 0, 5, 5, 5, 5, 0, -10,
	-10, 0, 0, 0, 0, 0, 0, -10,
	-20, -10, -10, -5, -5, -10, -10, -20,
];

const PST_KING_MG = [
	20, 30, 10, 0, 0, 10, 30, 20,
	20, 20, 0, 0, 0, 0, 20, 20,
	-10, -20, -20, -20, -20, -20, -20, -10,
	-20, -30, -30, -40, -40, -30, -30, -20,
	-30, -40, -40, -50, -50, -40, -40, -30,
	-30, -40, -40, -50, -50, -40, -40, -30,
	-30, -40, -40, -50, -50, -40, -40, -30,
	-30, -40, -40, -50, -50, -40, -40, -30,
];

const PST_KING_EG = [
	-50, -30, -30, -30, -30, -30, -30, -50,
	-30, -15, 0, 0, 0, 0, -15, -30,
	-30, -5, 18, 25, 25, 18, -5, -30,
	-30, -5, 25, 35, 35, 25, -5, -30,
	-30, -5, 25, 35, 35, 25, -5, -30,
	-30, -5, 18, 25, 25, 18, -5, -30,
	-30, -20, -5, 0, 0, -5, -20, -30,
	-50, -40, -30, -20, -20, -30, -40, -50,
];

const PST_BY_TYPE = [null, PST_PAWN, PST_KNIGHT, PST_BISHOP, PST_ROOK, PST_QUEEN];

// Zobrist Hashing (deterministic PRNG xorshift32)
const ZOBRIST_PIECE_LO = new Int32Array(13 * 64);
const ZOBRIST_PIECE_HI = new Int32Array(13 * 64);
const ZOBRIST_CASTLE_LO = new Int32Array(16);
const ZOBRIST_CASTLE_HI = new Int32Array(16);
const ZOBRIST_EP_LO = new Int32Array(9);
const ZOBRIST_EP_HI = new Int32Array(9);
let ZOBRIST_TURN_LO = 0;
let ZOBRIST_TURN_HI = 0;

(function initZobrist() {
	let seed = 0x12345678;
	const nextRand = () => {
		seed ^= seed << 13;
		seed ^= seed >>> 17;
		seed ^= seed << 5;
		return seed | 0;
	};
	for (let i = 0; i < 13 * 64; i += 1) {
		ZOBRIST_PIECE_LO[i] = nextRand();
		ZOBRIST_PIECE_HI[i] = nextRand();
	}
	for (let i = 0; i < 16; i += 1) {
		ZOBRIST_CASTLE_LO[i] = nextRand();
		ZOBRIST_CASTLE_HI[i] = nextRand();
	}
	for (let i = 0; i < 9; i += 1) {
		ZOBRIST_EP_LO[i] = nextRand();
		ZOBRIST_EP_HI[i] = nextRand();
	}
	ZOBRIST_TURN_LO = nextRand();
	ZOBRIST_TURN_HI = nextRand();
})();

// Castling rights update table per square
const CASTLE_MASK = new Int8Array(64).fill(15);
CASTLE_MASK[0] = ~BQ_CASTLE & 15; // a8
CASTLE_MASK[4] = ~(BK_CASTLE | BQ_CASTLE) & 15; // e8
CASTLE_MASK[7] = ~BK_CASTLE & 15; // h8
CASTLE_MASK[56] = ~WQ_CASTLE & 15; // a1
CASTLE_MASK[60] = ~(WK_CASTLE | WQ_CASTLE) & 15; // e1
CASTLE_MASK[63] = ~WK_CASTLE & 15; // h1

const KNIGHT_DR = [-2, -2, -1, -1, 1, 1, 2, 2];
const KNIGHT_DC = [-1, 1, -2, 2, -2, 2, -1, 1];
const KING_DR = [-1, -1, -1, 0, 0, 1, 1, 1];
const KING_DC = [-1, 0, 1, -1, 1, -1, 0, 1];
const BISHOP_DR = [-1, -1, 1, 1];
const BISHOP_DC = [-1, 1, -1, 1];
const ROOK_DR = [-1, 1, 0, 0];
const ROOK_DC = [0, 0, -1, 1];

class FastBoard {
	board = new Int8Array(64);
	turn = 1; // 1 = White, -1 = Black
	castling = 0;
	epSq = -1;
	wKing = 60;
	bKing = 4;
	hashLo = 0;
	hashHi = 0;

	// Undo stack (pre-allocated for zero GC overhead)
	histCastle = new Int8Array(128);
	histEp = new Int8Array(128);
	histHashLo = new Int32Array(128);
	histHashHi = new Int32Array(128);
	ply = 0;

	loadFen(fen: string) {
		this.board.fill(0);
		this.ply = 0;
		const parts = fen.split(' ');
		const rows = parts[0].split('/');
		let sq = 0;
		const map: Record<string, number> = {
			P: 1, N: 2, B: 3, R: 4, Q: 5, K: 6,
			p: -1, n: -2, b: -3, r: -4, q: -5, k: -6,
		};
		for (let r = 0; r < 8; r += 1) {
			for (const ch of rows[r]) {
				if (ch >= '1' && ch <= '8') {
					sq += parseInt(ch, 10);
				} else {
					const p = map[ch] || 0;
					this.board[sq] = p;
					if (p === KING) this.wKing = sq;
					else if (p === -KING) this.bKing = sq;
					sq += 1;
				}
			}
		}
		this.turn = parts[1] === 'w' ? 1 : -1;
		this.castling = 0;
		const cStr = parts[2] || '-';
		if (cStr.includes('K')) this.castling |= WK_CASTLE;
		if (cStr.includes('Q')) this.castling |= WQ_CASTLE;
		if (cStr.includes('k')) this.castling |= BK_CASTLE;
		if (cStr.includes('q')) this.castling |= BQ_CASTLE;

		if (parts[3] && parts[3] !== '-') {
			const file = parts[3].charCodeAt(0) - 97;
			const rank = 8 - parseInt(parts[3][1], 10);
			this.epSq = rank * 8 + file;
		} else {
			this.epSq = -1;
		}
		this.computeHash();
	}

	computeHash() {
		let lo = 0;
		let hi = 0;
		for (let sq = 0; sq < 64; sq += 1) {
			const p = this.board[sq];
			if (p !== 0) {
				const idx = (p + 6) * 64 + sq;
				lo ^= ZOBRIST_PIECE_LO[idx];
				hi ^= ZOBRIST_PIECE_HI[idx];
			}
		}
		lo ^= ZOBRIST_CASTLE_LO[this.castling];
		hi ^= ZOBRIST_CASTLE_HI[this.castling];
		if (this.epSq >= 0) {
			const f = this.epSq & 7;
			lo ^= ZOBRIST_EP_LO[f];
			hi ^= ZOBRIST_EP_HI[f];
		}
		if (this.turn === -1) {
			lo ^= ZOBRIST_TURN_LO;
			hi ^= ZOBRIST_TURN_HI;
		}
		this.hashLo = lo;
		this.hashHi = hi;
	}

	isAttacked(sq: number, bySide: number): boolean {
		const r = sq >> 3;
		const c = sq & 7;
		const b = this.board;

		// Pawn attacks
		const pawnRow = r + bySide; // White pawn attacks upward (from r+1), Black from r-1
		if (pawnRow >= 0 && pawnRow < 8) {
			const enemyPawn = bySide * PAWN;
			if (c > 0 && b[pawnRow * 8 + c - 1] === enemyPawn) return true;
			if (c < 7 && b[pawnRow * 8 + c + 1] === enemyPawn) return true;
		}

		// Knight attacks
		const enemyKnight = bySide * KNIGHT;
		for (let i = 0; i < 8; i += 1) {
			const nr = r + KNIGHT_DR[i];
			const nc = c + KNIGHT_DC[i];
			if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && b[nr * 8 + nc] === enemyKnight) return true;
		}

		// King attacks
		const enemyKing = bySide * KING;
		for (let i = 0; i < 8; i += 1) {
			const nr = r + KING_DR[i];
			const nc = c + KING_DC[i];
			if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && b[nr * 8 + nc] === enemyKing) return true;
		}

		// Diagonal sliders (Bishop / Queen)
		const enemyBishop = bySide * BISHOP;
		const enemyQueen = bySide * QUEEN;
		for (let d = 0; d < 4; d += 1) {
			let nr = r + BISHOP_DR[d];
			let nc = c + BISHOP_DC[d];
			while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
				const p = b[nr * 8 + nc];
				if (p !== 0) {
					if (p === enemyBishop || p === enemyQueen) return true;
					break;
				}
				nr += BISHOP_DR[d];
				nc += BISHOP_DC[d];
			}
		}

		// Orthogonal sliders (Rook / Queen)
		const enemyRook = bySide * ROOK;
		for (let d = 0; d < 4; d += 1) {
			let nr = r + ROOK_DR[d];
			let nc = c + ROOK_DC[d];
			while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
				const p = b[nr * 8 + nc];
				if (p !== 0) {
					if (p === enemyRook || p === enemyQueen) return true;
					break;
				}
				nr += ROOK_DR[d];
				nc += ROOK_DC[d];
			}
		}

		return false;
	}

	inCheck(side: number): boolean {
		return this.isAttacked(side === 1 ? this.wKing : this.bKing, -side);
	}

	makeMove(move: number): boolean {
		const from = move & 63;
		const to = (move >> 6) & 63;
		const cap = (move >> 12) & 7;
		const promo = (move >> 15) & 7;
		const isEp = (move >> 18) & 1;
		const isCastle = (move >> 19) & 1;

		const b = this.board;
		const side = this.turn;
		const piece = b[from];

		this.histCastle[this.ply] = this.castling;
		this.histEp[this.ply] = this.epSq;
		this.histHashLo[this.ply] = this.hashLo;
		this.histHashHi[this.ply] = this.hashHi;
		this.ply += 1;

		// Remove old castling & ep from hash
		let lo = this.hashLo ^ ZOBRIST_CASTLE_LO[this.castling] ^ ZOBRIST_TURN_LO;
		let hi = this.hashHi ^ ZOBRIST_CASTLE_HI[this.castling] ^ ZOBRIST_TURN_HI;
		if (this.epSq >= 0) {
			lo ^= ZOBRIST_EP_LO[this.epSq & 7];
			hi ^= ZOBRIST_EP_HI[this.epSq & 7];
		}

		// Move piece
		const fromIdx = (piece + 6) * 64 + from;
		lo ^= ZOBRIST_PIECE_LO[fromIdx];
		hi ^= ZOBRIST_PIECE_HI[fromIdx];
		b[from] = EMPTY;

		if (cap !== 0 && !isEp) {
			const capPiece = -side * cap;
			const capIdx = (capPiece + 6) * 64 + to;
			lo ^= ZOBRIST_PIECE_LO[capIdx];
			hi ^= ZOBRIST_PIECE_HI[capIdx];
		}

		const placedPiece = promo !== 0 ? side * promo : piece;
		const toIdx = (placedPiece + 6) * 64 + to;
		lo ^= ZOBRIST_PIECE_LO[toIdx];
		hi ^= ZOBRIST_PIECE_HI[toIdx];
		b[to] = placedPiece;

		// En passant capture
		if (isEp) {
			const epCapSq = to + side * 8;
			const capPiece = -side * PAWN;
			const epIdx = (capPiece + 6) * 64 + epCapSq;
			lo ^= ZOBRIST_PIECE_LO[epIdx];
			hi ^= ZOBRIST_PIECE_HI[epIdx];
			b[epCapSq] = EMPTY;
		}

		// Castling rook move
		if (isCastle) {
			let rFrom = 0;
			let rTo = 0;
			if (to === 62) { rFrom = 63; rTo = 61; }
			else if (to === 58) { rFrom = 56; rTo = 59; }
			else if (to === 6) { rFrom = 7; rTo = 5; }
			else { rFrom = 0; rTo = 3; }
			const rook = side * ROOK;
			lo ^= ZOBRIST_PIECE_LO[(rook + 6) * 64 + rFrom] ^ ZOBRIST_PIECE_LO[(rook + 6) * 64 + rTo];
			hi ^= ZOBRIST_PIECE_HI[(rook + 6) * 64 + rFrom] ^ ZOBRIST_PIECE_HI[(rook + 6) * 64 + rTo];
			b[rFrom] = EMPTY;
			b[rTo] = rook;
		}

		// Update king square
		if (piece === KING) this.wKing = to;
		else if (piece === -KING) this.bKing = to;

		// Update ep square
		if ((piece === PAWN || piece === -PAWN) && Math.abs(to - from) === 16) {
			this.epSq = (from + to) >> 1;
			lo ^= ZOBRIST_EP_LO[this.epSq & 7];
			hi ^= ZOBRIST_EP_HI[this.epSq & 7];
		} else {
			this.epSq = -1;
		}

		// Update castling rights
		this.castling &= CASTLE_MASK[from] & CASTLE_MASK[to];
		lo ^= ZOBRIST_CASTLE_LO[this.castling];
		hi ^= ZOBRIST_CASTLE_HI[this.castling];

		this.hashLo = lo;
		this.hashHi = hi;
		this.turn = -side;

		// Verify legality (own king not left in check)
		if (this.inCheck(side)) {
			this.unmakeMove(move);
			return false;
		}
		return true;
	}

	unmakeMove(move: number) {
		const from = move & 63;
		const to = (move >> 6) & 63;
		const cap = (move >> 12) & 7;
		const promo = (move >> 15) & 7;
		const isEp = (move >> 18) & 1;
		const isCastle = (move >> 19) & 1;

		this.ply -= 1;
		this.castling = this.histCastle[this.ply];
		this.epSq = this.histEp[this.ply];
		this.hashLo = this.histHashLo[this.ply];
		this.hashHi = this.histHashHi[this.ply];
		this.turn = -this.turn;

		const side = this.turn;
		const b = this.board;
		const movedPiece = promo !== 0 ? side * PAWN : b[to];

		b[from] = movedPiece;
		b[to] = cap !== 0 && !isEp ? -side * cap : EMPTY;

		if (isEp) {
			b[to + side * 8] = -side * PAWN;
		}

		if (isCastle) {
			if (to === 62) { b[63] = side * ROOK; b[61] = EMPTY; }
			else if (to === 58) { b[56] = side * ROOK; b[59] = EMPTY; }
			else if (to === 6) { b[7] = side * ROOK; b[5] = EMPTY; }
			else { b[0] = side * ROOK; b[3] = EMPTY; }
		}

		if (movedPiece === KING) this.wKing = from;
		else if (movedPiece === -KING) this.bKing = from;
	}

	generateMoves(capturesOnly: boolean): number[] {
		const moves: number[] = [];
		const b = this.board;
		const side = this.turn;

		for (let sq = 0; sq < 64; sq += 1) {
			const p = b[sq];
			if (p === 0 || (side === 1 ? p < 0 : p > 0)) continue;

			const type = p > 0 ? p : -p;
			const r = sq >> 3;
			const c = sq & 7;

			if (type === PAWN) {
				const dir = -side; // White moves row -1, Black moves row +1
				const startRow = side === 1 ? 6 : 1;
				const promoRow = side === 1 ? 0 : 7;
				const nr = r + dir;

				// Captures
				for (const dc of [-1, 1]) {
					const nc = c + dc;
					if (nc < 0 || nc > 7) continue;
					const to = nr * 8 + nc;
					const target = b[to];
					if (target !== 0 && (side === 1 ? target < 0 : target > 0)) {
						const capType = target > 0 ? target : -target;
						if (nr === promoRow) {
							moves.push(encodeMove(sq, to, capType, QUEEN, 0, 0));
							moves.push(encodeMove(sq, to, capType, KNIGHT, 0, 0));
						} else {
							moves.push(encodeMove(sq, to, capType, 0, 0, 0));
						}
					} else if (to === this.epSq) {
						moves.push(encodeMove(sq, to, PAWN, 0, 1, 0));
					}
				}

				// Pushes
				const oneStep = nr * 8 + c;
				if (b[oneStep] === EMPTY) {
					if (nr === promoRow) {
						moves.push(encodeMove(sq, oneStep, 0, QUEEN, 0, 0));
						if (!capturesOnly) moves.push(encodeMove(sq, oneStep, 0, KNIGHT, 0, 0));
					} else if (!capturesOnly) {
						moves.push(encodeMove(sq, oneStep, 0, 0, 0, 0));
						if (r === startRow) {
							const twoStep = (r + dir * 2) * 8 + c;
							if (b[twoStep] === EMPTY) {
								moves.push(encodeMove(sq, twoStep, 0, 0, 0, 0));
							}
						}
					}
				}
			} else if (type === KNIGHT) {
				for (let i = 0; i < 8; i += 1) {
					const nr = r + KNIGHT_DR[i];
					const nc = c + KNIGHT_DC[i];
					if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
					const to = nr * 8 + nc;
					const target = b[to];
					if (target === 0) {
						if (!capturesOnly) moves.push(encodeMove(sq, to, 0, 0, 0, 0));
					} else if (side === 1 ? target < 0 : target > 0) {
						moves.push(encodeMove(sq, to, target > 0 ? target : -target, 0, 0, 0));
					}
				}
			} else if (type === KING) {
				for (let i = 0; i < 8; i += 1) {
					const nr = r + KING_DR[i];
					const nc = c + KING_DC[i];
					if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
					const to = nr * 8 + nc;
					const target = b[to];
					if (target === 0) {
						if (!capturesOnly) moves.push(encodeMove(sq, to, 0, 0, 0, 0));
					} else if (side === 1 ? target < 0 : target > 0) {
						moves.push(encodeMove(sq, to, target > 0 ? target : -target, 0, 0, 0));
					}
				}
				// Castling
				if (!capturesOnly && !this.inCheck(side)) {
					if (side === 1) {
						if ((this.castling & WK_CASTLE) && b[61] === 0 && b[62] === 0 && !this.isAttacked(61, -1) && !this.isAttacked(62, -1)) {
							moves.push(encodeMove(60, 62, 0, 0, 0, 1));
						}
						if ((this.castling & WQ_CASTLE) && b[59] === 0 && b[58] === 0 && b[57] === 0 && !this.isAttacked(59, -1) && !this.isAttacked(58, -1)) {
							moves.push(encodeMove(60, 58, 0, 0, 0, 1));
						}
					} else {
						if ((this.castling & BK_CASTLE) && b[5] === 0 && b[6] === 0 && !this.isAttacked(5, 1) && !this.isAttacked(6, 1)) {
							moves.push(encodeMove(4, 6, 0, 0, 0, 1));
						}
						if ((this.castling & BQ_CASTLE) && b[3] === 0 && b[2] === 0 && b[1] === 0 && !this.isAttacked(3, 1) && !this.isAttacked(2, 1)) {
							moves.push(encodeMove(4, 2, 0, 0, 0, 1));
						}
					}
				}
			} else {
				// Sliders: Bishop, Rook, Queen
				const dirs =
					type === BISHOP
						? [[-1, -1], [-1, 1], [1, -1], [1, 1]]
						: type === ROOK
						? [[-1, 0], [1, 0], [0, -1], [0, 1]]
						: [[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]];

				for (let d = 0; d < dirs.length; d += 1) {
					let nr = r + dirs[d][0];
					let nc = c + dirs[d][1];
					while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
						const to = nr * 8 + nc;
						const target = b[to];
						if (target === 0) {
							if (!capturesOnly) moves.push(encodeMove(sq, to, 0, 0, 0, 0));
						} else {
							if (side === 1 ? target < 0 : target > 0) {
								moves.push(encodeMove(sq, to, target > 0 ? target : -target, 0, 0, 0));
							}
							break;
						}
						nr += dirs[d][0];
						nc += dirs[d][1];
					}
				}
			}
		}
		return moves;
	}

	/**
	 * Đánh giá bàn cờ từ góc nhìn bên đang đi (Negamax: dương = bên `this.turn` lợi thế).
	 */
	evaluate(): number {
		const b = this.board;
		let mgBlack = 0;
		let egBlack = 0;
		let nonPawnMat = 0;
		let wBishops = 0;
		let bBishops = 0;
		const wPawns = [0, 0, 0, 0, 0, 0, 0, 0];
		const bPawns = [0, 0, 0, 0, 0, 0, 0, 0];

		for (let sq = 0; sq < 64; sq += 1) {
			const p = b[sq];
			if (p === 0) continue;

			const isBlack = p < 0;
			const type = isBlack ? -p : p;
			const sign = isBlack ? 1 : -1;
			const pstSq = isBlack ? sq : (7 - (sq >> 3)) * 8 + (sq & 7);
			const base = VAL[type];

			if (type !== PAWN && type !== KING) nonPawnMat += base;
			if (type === BISHOP) {
				if (isBlack) bBishops += 1;
				else wBishops += 1;
			} else if (type === PAWN) {
				if (isBlack) bPawns[sq & 7] += 1;
				else wPawns[sq & 7] += 1;
			}

			if (type === KING) {
				mgBlack += sign * (base + PST_KING_MG[pstSq]);
				egBlack += sign * (base + PST_KING_EG[pstSq]);
			} else {
				const pst = PST_BY_TYPE[type]![pstSq];
				mgBlack += sign * (base + pst);
				egBlack += sign * (base + pst);
			}
		}

		// Cặp tượng
		if (bBishops >= 2) { mgBlack += 35; egBlack += 45; }
		if (wBishops >= 2) { mgBlack -= 35; egBlack -= 45; }

		// Cấu trúc tốt: phạt tốt chồng & tốt cô lập, thưởng cột mở cho Xe
		for (let f = 0; f < 8; f += 1) {
			if (bPawns[f] > 1) { mgBlack -= 12 * (bPawns[f] - 1); egBlack -= 18 * (bPawns[f] - 1); }
			if (wPawns[f] > 1) { mgBlack += 12 * (wPawns[f] - 1); egBlack += 18 * (wPawns[f] - 1); }
			if (bPawns[f] > 0 && (f === 0 || bPawns[f - 1] === 0) && (f === 7 || bPawns[f + 1] === 0)) {
				mgBlack -= 10; egBlack -= 12;
			}
			if (wPawns[f] > 0 && (f === 0 || wPawns[f - 1] === 0) && (f === 7 || wPawns[f + 1] === 0)) {
				mgBlack += 10; egBlack += 12;
			}
		}

		const phase = Math.min(1, nonPawnMat / 6200);
		const blackScore = Math.round(mgBlack * phase + egBlack * (1 - phase));
		// Negamax: trả về theo góc nhìn bên đang đến lượt
		return this.turn === -1 ? blackScore : -blackScore;
	}
}

function sqToAlgebraic(sq: number): Square {
	const file = String.fromCharCode(97 + (sq & 7));
	const rank = String(8 - (sq >> 3));
	return `${file}${rank}` as Square;
}

const PROMO_CHAR = ['', '', 'n', 'b', 'r', 'q'];

// ============================================================================
// 3. Chess.com-style Elo Calibration & Search Engine
// ============================================================================
const MATE_SCORE = 90000;
const TT_SIZE = 65536;
const TT_MASK = TT_SIZE - 1;
const TT_EXACT = 1;
const TT_LOWER = 2;
const TT_UPPER = 3;

interface EloConfig {
	maxDepth: number;
	quiescenceMaxPly: number;
	timeBudgetMs: number;
	bookChance: number;
	temperatureCp: number; // Softmax temperature (cao = nhiều sai sót giống người mới)
	blunderChance: number; // Xác suất đi sai ở ELO thấp
	maxDropCp: number; // Mức mất điểm tối đa khi chọn nước phụ
}

function getEloConfig(elo: number): EloConfig {
	if (elo < 600) {
		return { maxDepth: 2, quiescenceMaxPly: 0, timeBudgetMs: 120, bookChance: 0.0, temperatureCp: 240, blunderChance: 0.38, maxDropCp: 450 };
	}
	if (elo < 900) {
		return { maxDepth: 2, quiescenceMaxPly: 1, timeBudgetMs: 180, bookChance: 0.2, temperatureCp: 135, blunderChance: 0.22, maxDropCp: 260 };
	}
	if (elo < 1200) {
		return { maxDepth: 3, quiescenceMaxPly: 2, timeBudgetMs: 260, bookChance: 0.45, temperatureCp: 75, blunderChance: 0.1, maxDropCp: 150 };
	}
	if (elo < 1500) {
		return { maxDepth: 4, quiescenceMaxPly: 3, timeBudgetMs: 380, bookChance: 0.65, temperatureCp: 42, blunderChance: 0.04, maxDropCp: 90 };
	}
	if (elo < 1800) {
		return { maxDepth: 5, quiescenceMaxPly: 4, timeBudgetMs: 520, bookChance: 0.8, temperatureCp: 24, blunderChance: 0.0, maxDropCp: 50 };
	}
	if (elo < 2100) {
		return { maxDepth: 5, quiescenceMaxPly: 5, timeBudgetMs: 700, bookChance: 0.9, temperatureCp: 12, blunderChance: 0.0, maxDropCp: 25 };
	}
	if (elo < 2500) {
		return { maxDepth: 6, quiescenceMaxPly: 6, timeBudgetMs: 950, bookChance: 1.0, temperatureCp: 5, blunderChance: 0.0, maxDropCp: 12 };
	}
	return { maxDepth: 7, quiescenceMaxPly: 6, timeBudgetMs: 1250, bookChance: 1.0, temperatureCp: 0, blunderChance: 0.0, maxDropCp: 3 };
}

/**
 * Chọn nước đi theo phân phối Boltzmann/Softmax chuẩn Elo (giống mô hình human-like của Chess.com):
 * - Luôn chọn nước chiếu hết ngay lập tức ở ELO >= 1000.
 * - ELO càng thấp thì phân phối càng trải rộng (sai sót tự nhiên), ELO càng cao càng hội tụ về nước tối ưu.
 */
function selectMoveForElo(
	scored: { move: number; score: number }[],
	cfg: EloConfig,
	elo: number,
): { move: number; score: number } {
	if (scored.length === 1) return scored[0];

	const best = scored[0];
	// Không bao giờ bỏ qua chiếu hết ở ELO >= 1000
	if (elo >= 1000 && best.score >= MATE_SCORE - 20) {
		return best;
	}

	// ELO rất cao (2600+): chọn tối ưu gần tuyệt đối (chỉ random giữa các nước gần như ngang nhau <= 3cp)
	if (cfg.temperatureCp <= 0) {
		const top = scored.filter((s) => s.score >= best.score - cfg.maxDropCp);
		return top[Math.floor(Math.random() * top.length)];
	}

	// Ở ELO thấp (< 1400), có xác suất nhỏ mắc sai sót chiến thuật tự nhiên
	let pool = scored.filter((s) => s.score >= best.score - cfg.maxDropCp);
	if (cfg.blunderChance > 0 && Math.random() < cfg.blunderChance && scored.length > 2) {
		const wider = scored.filter((s) => s.score >= best.score - cfg.maxDropCp * 1.8 && s.score > -MATE_SCORE + 50);
		if (wider.length > 1) pool = wider;
	}
	if (pool.length === 0) pool = [best];

	// Softmax weights theo temperatureCp
	const weights = pool.map((item) => Math.exp((item.score - best.score) / cfg.temperatureCp));
	const totalWeight = weights.reduce((a, b) => a + b, 0);
	let roll = Math.random() * totalWeight;
	for (let i = 0; i < pool.length; i += 1) {
		roll -= weights[i];
		if (roll <= 0) return pool[i];
	}
	return best;
}

export function findBestAiMove(fen: string, elo: number): AiMoveResult {
	const startTime = Date.now();
	const botProfile = getBotProfileForElo(elo);
	const chess = new Chess(fen);
	const legalChessMoves = chess.moves({ verbose: true });

	if (legalChessMoves.length === 0) {
		return { move: null, scoreCp: 0, depth: 0, nodes: 0, timeMs: 0, fromBook: false, botProfile };
	}

	if (legalChessMoves.length === 1) {
		return { move: legalChessMoves[0], scoreCp: 0, depth: 1, nodes: 1, timeMs: Date.now() - startTime, fromBook: false, botProfile };
	}

	const cfg = getEloConfig(elo);

	// 1. Kiểm tra Sách khai cuộc
	if (cfg.bookChance > 0 && Math.random() < cfg.bookChance) {
		const bookEntries = OPENING_BOOK[getBookKey(fen)];
		if (bookEntries && bookEntries.length > 0) {
			const chosenSan = pickWeightedMove(bookEntries);
			const matched = legalChessMoves.find((m) => m.san === chosenSan);
			if (matched) {
				return {
					move: matched,
					scoreCp: 0,
					depth: 0,
					nodes: 1,
					timeMs: Date.now() - startTime,
					fromBook: true,
					botProfile,
				};
			}
		}
	}

	// 2. Khởi tạo bàn cờ số nguyên siêu tốc + Transposition Table + Killer/History
	const fb = new FastBoard();
	fb.loadFen(fen);

	const ttHashLo = new Int32Array(TT_SIZE);
	const ttHashHi = new Int32Array(TT_SIZE);
	const ttDepth = new Int8Array(TT_SIZE);
	const ttFlag = new Uint8Array(TT_SIZE);
	const ttScore = new Int32Array(TT_SIZE);
	const ttMove = new Int32Array(TT_SIZE);

	const killer1 = new Int32Array(64);
	const killer2 = new Int32Array(64);
	const historyScore = new Int32Array(64 * 64);

	let nodes = 0;
	let timeUp = false;

	const checkTime = () => {
		if (timeUp) return true;
		if ((nodes & 2047) === 0 && Date.now() - startTime >= cfg.timeBudgetMs) {
			timeUp = true;
			return true;
		}
		return false;
	};

	const scoreMove = (m: number, ply: number, hashMove: number): number => {
		if (m === hashMove) return 2000000;
		const cap = (m >> 12) & 7;
		const promo = (m >> 15) & 7;
		if (cap !== 0 || promo !== 0) {
			const from = m & 63;
			const attacker = Math.abs(fb.board[from]);
			return 1000000 + VAL[cap] * 10 - VAL[attacker] + VAL[promo] * 8;
		}
		if (m === killer1[ply]) return 900000;
		if (m === killer2[ply]) return 800000;
		return historyScore[((m & 63) << 6) | ((m >> 6) & 63)];
	};

	const quiescence = (alpha: number, beta: number, qPly: number): number => {
		nodes += 1;
		const standPat = fb.evaluate();
		if (standPat >= beta) return beta;
		if (qPly >= cfg.quiescenceMaxPly || checkTime()) return standPat;

		let a = alpha;
		if (standPat > a) a = standPat;

		const caps = fb.generateMoves(true);
		caps.sort((m1, m2) => scoreMove(m2, 0, 0) - scoreMove(m1, 0, 0));

		for (let i = 0; i < caps.length; i += 1) {
			const m = caps[i];
			// Delta pruning nhẹ
			const capVal = VAL[(m >> 12) & 7] + VAL[(m >> 15) & 7];
			if (standPat + capVal + 180 < a) continue;

			if (!fb.makeMove(m)) continue;
			const score = -quiescence(-beta, -a, qPly + 1);
			fb.unmakeMove(m);

			if (score >= beta) return beta;
			if (score > a) a = score;
		}
		return a;
	};

	const negamax = (depth: number, alpha: number, beta: number, ply: number): number => {
		nodes += 1;
		if (depth <= 0) {
			return cfg.quiescenceMaxPly > 0 ? quiescence(alpha, beta, 0) : fb.evaluate();
		}
		if (checkTime()) return fb.evaluate();

		let a = alpha;
		let b = beta;
		const origAlpha = a;

		// Tra cứu Transposition Table
		const ttIdx = fb.hashLo & TT_MASK;
		let hashMove = 0;
		if (ttFlag[ttIdx] !== 0 && ttHashLo[ttIdx] === fb.hashLo && ttHashHi[ttIdx] === fb.hashHi) {
			hashMove = ttMove[ttIdx];
			if (ttDepth[ttIdx] >= depth) {
				const s = ttScore[ttIdx];
				if (ttFlag[ttIdx] === TT_EXACT) return s;
				if (ttFlag[ttIdx] === TT_LOWER && s > a) a = s;
				else if (ttFlag[ttIdx] === TT_UPPER && s < b) b = s;
				if (a >= b) return s;
			}
		}

		const moves = fb.generateMoves(false);
		moves.sort((m1, m2) => scoreMove(m2, ply, hashMove) - scoreMove(m1, ply, hashMove));

		let legalCount = 0;
		let bestScore = -Infinity;
		let bestMove = 0;

		for (let i = 0; i < moves.length; i += 1) {
			const m = moves[i];
			if (!fb.makeMove(m)) continue;
			legalCount += 1;

			const score = -negamax(depth - 1, -b, -a, ply + 1);
			fb.unmakeMove(m);

			if (timeUp) return bestScore > -Infinity ? bestScore : fb.evaluate();

			if (score > bestScore) {
				bestScore = score;
				bestMove = m;
			}
			if (score > a) {
				a = score;
				if (a >= b) {
					// Cập nhật Killer & History heuristic cho nước yên tĩnh gây beta cutoff
					if (((m >> 12) & 7) === 0 && ((m >> 15) & 7) === 0) {
						if (killer1[ply] !== m) {
							killer2[ply] = killer1[ply];
							killer1[ply] = m;
						}
						historyScore[((m & 63) << 6) | ((m >> 6) & 63)] += depth * depth;
					}
					break;
				}
			}
		}

		if (legalCount === 0) {
			return fb.inCheck(fb.turn) ? -(MATE_SCORE - ply) : 0;
		}

		// Lưu vào Transposition Table
		ttHashLo[ttIdx] = fb.hashLo;
		ttHashHi[ttIdx] = fb.hashHi;
		ttDepth[ttIdx] = depth;
		ttScore[ttIdx] = bestScore;
		ttMove[ttIdx] = bestMove;
		ttFlag[ttIdx] = bestScore <= origAlpha ? TT_UPPER : bestScore >= b ? TT_LOWER : TT_EXACT;

		return bestScore;
	};

	// 3. Iterative Deepening ở Root
	const rootPseudo = fb.generateMoves(false);
	const rootLegal: number[] = [];
	for (let i = 0; i < rootPseudo.length; i += 1) {
		if (fb.makeMove(rootPseudo[i])) {
			rootLegal.push(rootPseudo[i]);
			fb.unmakeMove(rootPseudo[i]);
		}
	}

	let completedDepth = 0;
	let scoredRoot: { move: number; score: number }[] = rootLegal.map((move) => ({ move, score: 0 }));

	for (let d = 1; d <= cfg.maxDepth; d += 1) {
		const roundScores: { move: number; score: number }[] = [];
		const ordered =
			d === 1
				? rootLegal.slice().sort((m1, m2) => scoreMove(m2, 0, 0) - scoreMove(m1, 0, 0))
				: scoredRoot.map((s) => s.move);

		let aborted = false;
		for (let i = 0; i < ordered.length; i += 1) {
			const m = ordered[i];
			fb.makeMove(m);
			const score = -negamax(d - 1, -Infinity, Infinity, 1);
			fb.unmakeMove(m);

			if (timeUp && d > 1) {
				aborted = true;
				break;
			}
			roundScores.push({ move: m, score });
		}

		if (!aborted && roundScores.length === ordered.length) {
			roundScores.sort((x, y) => y.score - x.score);
			scoredRoot = roundScores;
			completedDepth = d;
			if (scoredRoot[0].score >= MATE_SCORE - 30) break;
		} else {
			break;
		}
	}

	// 4. Chọn nước đi theo đường cong Elo chuẩn Chess.com
	const chosen = selectMoveForElo(scoredRoot, cfg, elo);
	const fromSq = sqToAlgebraic(chosen.move & 63);
	const toSq = sqToAlgebraic((chosen.move >> 6) & 63);
	const promoCode = (chosen.move >> 15) & 7;
	const promoChar = promoCode ? PROMO_CHAR[promoCode] : undefined;

	const matchedMove =
		legalChessMoves.find((m) => m.from === fromSq && m.to === toSq && (!promoChar || m.promotion === promoChar)) ||
		legalChessMoves[0];

	// Quy đổi scoreCp về góc nhìn quân Đen (AI)
	const scoreForBlack = fb.turn === -1 ? chosen.score : -chosen.score;

	return {
		move: matchedMove,
		scoreCp: scoreForBlack,
		depth: completedDepth,
		nodes,
		timeMs: Date.now() - startTime,
		fromBook: false,
		botProfile,
	};
}
