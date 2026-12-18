// Authentic 1980 Namco Arcade Pac-Man Constants, 28x31 Maze, Ghost AI & Retro Web Audio

export const TILE = 16;
export const COLS = 28;
export const ROWS = 31;
export const HUD_TOP_ROWS = 3;
export const HUD_BOTTOM_ROWS = 2;
export const CANVAS_W = COLS * TILE; // 448
export const CANVAS_H = (ROWS + HUD_TOP_ROWS + HUD_BOTTOM_ROWS) * TILE; // 576

// Mê cung chuẩn 1980 Namco Arcade 28x31 (240 hạt nhỏ + 4 Power Pellet = 244 hạt)
// #: Tường, .: Hạt (10đ), o: Energizer (50đ), G: Cửa nhà ma, ' ': Trống, _: Ngoài mê cung (vùng đen)
export const ARCADE_MAZE_28x31: string[] = [
	'############################', // 0
	'#............##............#', // 1
	'#.####.#####.##.#####.####.#', // 2
	'#o####.#####.##.#####.####o#', // 3
	'#.####.#####.##.#####.####.#', // 4
	'#..........................#', // 5
	'#.####.##.########.##.####.#', // 6
	'#.####.##.########.##.####.#', // 7
	'#......##....##....##......#', // 8
	'######.##### ## #####.######', // 9
	'_____#.##### ## #####.#_____', // 10
	'_____#.##          ##.#_____', // 11
	'_____#.## ###GG### ##.#_____', // 12
	'######.## #      # ##.######', // 13
	'      .   #      #   .      ', // 14 (Đường hầm xuyên ngang)
	'######.## #      # ##.######', // 15
	'_____#.## ######## ##.#_____', // 16
	'_____#.##          ##.#_____', // 17 (Vị trí xuất hiện Trái cây thưởng)
	'_____#.## ######## ##.#_____', // 18
	'######.## ######## ##.######', // 19
	'#............##............#', // 20
	'#.####.#####.##.#####.####.#', // 21
	'#.####.#####.##.#####.####.#', // 22
	'#o..##.......  .......##..o#', // 23 (Vị trí xuất phát Pac-Man: 13.5, 23)
	'###.##.##.########.##.##.###', // 24
	'###.##.##.########.##.##.###', // 25
	'#......##....##....##......#', // 26
	'#.##########.##.##########.#', // 27
	'#.##########.##.##########.#', // 28
	'#..........................#', // 29
	'############################', // 30
];

export type Dir = 'up' | 'left' | 'down' | 'right';

export const DIRS: Dir[] = ['up', 'left', 'down', 'right'];

export const DIR_VEC: Record<Dir, { dx: number; dy: number }> = {
	up: { dx: 0, dy: -1 },
	left: { dx: -1, dy: 0 },
	down: { dx: 0, dy: 1 },
	right: { dx: 1, dy: 0 },
};

export const OPPOSITE: Record<Dir, Dir> = {
	up: 'down',
	down: 'up',
	left: 'right',
	right: 'left',
};

export interface BonusFruit {
	symbol: string;
	name: string;
	points: number;
}

export const LEVEL_FRUITS: BonusFruit[] = [
	{ symbol: '🍒', name: 'Cherry', points: 100 },
	{ symbol: '🍓', name: 'Strawberry', points: 300 },
	{ symbol: '🍊', name: 'Orange', points: 500 },
	{ symbol: '🍎', name: 'Apple', points: 700 },
	{ symbol: '🍈', name: 'Melon', points: 1000 },
	{ symbol: '🔔', name: 'Bell', points: 3000 },
	{ symbol: '🔑', name: 'Key', points: 5000 },
];

export function getFruitForLevel(level: number): BonusFruit {
	return LEVEL_FRUITS[Math.min(level - 1, LEVEL_FRUITS.length - 1)];
}

export type GhostState = 'in_house' | 'leaving_house' | 'active' | 'frightened' | 'eaten';

export interface Ghost {
	id: 'blinky' | 'pinky' | 'inky' | 'clyde';
	color: string;
	x: number; // tọa độ theo đơn vị tile (ví dụ 13.5 là giữa cột 13 và 14)
	y: number;
	dir: Dir;
	state: GhostState;
	scatterTarget: { x: number; y: number };
	homePos: { x: number; y: number };
	releaseDots: number; // Số hạt Pac-Man cần ăn để ma rời nhà
	lastDecisionTile: string;
}

export function createArcadeGhosts(): Ghost[] {
	return [
		{
			id: 'blinky',
			color: '#FF0000',
			x: 13.5,
			y: 11,
			dir: 'left',
			state: 'active',
			scatterTarget: { x: 25, y: -3 },
			homePos: { x: 13.5, y: 14 },
			releaseDots: 0,
			lastDecisionTile: '',
		},
		{
			id: 'pinky',
			color: '#FFB8FF',
			x: 13.5,
			y: 14,
			dir: 'up',
			state: 'leaving_house',
			scatterTarget: { x: 2, y: -3 },
			homePos: { x: 13.5, y: 14 },
			releaseDots: 0,
			lastDecisionTile: '',
		},
		{
			id: 'inky',
			color: '#00FFFF',
			x: 11.5,
			y: 14,
			dir: 'up',
			state: 'in_house',
			scatterTarget: { x: 27, y: 31 },
			homePos: { x: 11.5, y: 14 },
			releaseDots: 30,
			lastDecisionTile: '',
		},
		{
			id: 'clyde',
			color: '#FFB852',
			x: 15.5,
			y: 14,
			dir: 'up',
			state: 'in_house',
			scatterTarget: { x: 0, y: 31 },
			homePos: { x: 15.5, y: 14 },
			releaseDots: 60,
			lastDecisionTile: '',
		},
	];
}

// Chu kỳ Scatter / Chase chuẩn 1980 Namco (giây)
export const MODE_SCHEDULE: { mode: 'scatter' | 'chase'; duration: number }[] = [
	{ mode: 'scatter', duration: 7 },
	{ mode: 'chase', duration: 20 },
	{ mode: 'scatter', duration: 7 },
	{ mode: 'chase', duration: 20 },
	{ mode: 'scatter', duration: 5 },
	{ mode: 'chase', duration: 20 },
	{ mode: 'scatter', duration: 5 },
	{ mode: 'chase', duration: Infinity },
];

export function cloneArcadeMaze(): string[][] {
	return ARCADE_MAZE_28x31.map((row) => row.split(''));
}

export function countArcadePellets(grid: string[][]): number {
	let n = 0;
	for (let r = 0; r < ROWS; r += 1) {
		for (let c = 0; c < COLS; c += 1) {
			if (grid[r][c] === '.' || grid[r][c] === 'o') n += 1;
		}
	}
	return n;
}

export function isWallTile(grid: string[][], col: number, row: number, allowGate = false): boolean {
	if (row < 0 || row >= ROWS) return true;
	if (col < 0 || col >= COLS) return row !== 14; // Chỉ hàng 14 mở hầm xuyên ngang
	const ch = grid[row][col];
	if (ch === '#' || ch === '_') return true;
	if (ch === 'G' && !allowGate) return true;
	return false;
}

/**
 * Tính ô mục tiêu chuẩn xác 100% theo tài liệu kỹ thuật Pac-Man 1980 (The Pac-Man Dossier):
 * - Blinky: Đuổi thẳng ô Pac-Man (Cruise Elroy tăng tốc khi còn ít hạt)
 * - Pinky: Phục kích 4 ô phía trước hướng Pac-Man
 * - Inky: Nhân đôi vector từ Blinky -> ô cách Pac-Man 2 bước
 * - Clyde: Đuổi Pac-Man nếu khoảng cách > 8 ô, nếu <= 8 ô rút về góc Scatter
 */
export function getGhostTargetTile(
	ghost: Ghost,
	pac: { x: number; y: number; dir: Dir },
	blinky: Ghost,
	globalMode: 'scatter' | 'chase',
): { x: number; y: number } {
	if (ghost.state === 'eaten') {
		return { x: 13.5, y: 11 };
	}
	if (globalMode === 'scatter') {
		return ghost.scatterTarget;
	}

	const px = Math.round(pac.x);
	const py = Math.round(pac.y);
	const pv = DIR_VEC[pac.dir];

	if (ghost.id === 'blinky') {
		return { x: px, y: py };
	}
	if (ghost.id === 'pinky') {
		return { x: px + pv.dx * 4, y: py + pv.dy * 4 };
	}
	if (ghost.id === 'inky') {
		const pivotX = px + pv.dx * 2;
		const pivotY = py + pv.dy * 2;
		return {
			x: pivotX + (pivotX - Math.round(blinky.x)),
			y: pivotY + (pivotY - Math.round(blinky.y)),
		};
	}
	// Clyde
	const dist = Math.hypot(ghost.x - pac.x, ghost.y - pac.y);
	return dist > 8 ? { x: px, y: py } : ghost.scatterTarget;
}

// ============================================================================
// Web Audio Retro Arcade Synthesizer (Nhạc dạo đầu 1980, Waka-waka, Ăn ma, Chết)
// ============================================================================
class ArcadeAudio {
	private ctx: AudioContext | null = null;
	private wakaToggle = false;
	enabled = true;

	private getCtx(): AudioContext | null {
		if (!this.enabled) return null;
		try {
			if (!this.ctx) {
				const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
				if (!AudioCtx) return null;
				this.ctx = new AudioCtx();
			}
			if (this.ctx.state === 'suspended') {
				this.ctx.resume().catch(() => {});
			}
			return this.ctx;
		} catch {
			return null;
		}
	}

	private tone(freq: number, startOffset: number, dur: number, type: OscillatorType, vol = 0.05, endFreq?: number) {
		const ctx = this.getCtx();
		if (!ctx) return;
		const t = ctx.currentTime + startOffset;
		const osc = ctx.createOscillator();
		const gain = ctx.createGain();
		osc.type = type;
		osc.frequency.setValueAtTime(freq, t);
		if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
		gain.gain.setValueAtTime(vol, t);
		gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
		osc.connect(gain);
		gain.connect(ctx.destination);
		osc.start(t);
		osc.stop(t + dur);
	}

	playIntroJingle() {
		// Giai điệu mở màn kinh điển Pac-Man (rút gọn ~1.6s)
		const notes: [number, number, number][] = [
			[493.88, 0.0, 0.11], // B4
			[987.77, 0.13, 0.11], // B5
			[739.99, 0.26, 0.11], // F#5
			[622.25, 0.39, 0.11], // D#5
			[987.77, 0.52, 0.09], // B5
			[739.99, 0.63, 0.18], // F#5
			[622.25, 0.85, 0.22], // D#5
			[523.25, 1.12, 0.11], // C5
			[1046.5, 1.25, 0.11], // C6
			[783.99, 1.38, 0.11], // G5
			[659.25, 1.51, 0.22], // E5
		];
		for (const [f, off, d] of notes) {
			this.tone(f, off, d, 'square', 0.045);
		}
	}

	playWaka() {
		this.wakaToggle = !this.wakaToggle;
		if (this.wakaToggle) {
			this.tone(260, 0, 0.065, 'triangle', 0.06, 460);
		} else {
			this.tone(460, 0, 0.065, 'triangle', 0.06, 260);
		}
	}

	playPowerPellet() {
		this.tone(300, 0, 0.18, 'square', 0.05, 880);
	}

	playEatGhost() {
		this.tone(420, 0, 0.18, 'square', 0.06, 1280);
	}

	playEatFruit() {
		this.tone(587, 0, 0.09, 'square', 0.05);
		this.tone(880, 0.09, 0.14, 'square', 0.05);
	}

	playDeath() {
		const freqs = [620, 580, 530, 480, 430, 380, 330, 280, 220, 160];
		freqs.forEach((f, idx) => {
			this.tone(f, idx * 0.09, 0.085, 'sawtooth', 0.05, f * 0.88);
		});
	}

	playExtraLife() {
		this.tone(660, 0, 0.08, 'square', 0.05);
		this.tone(880, 0.09, 0.08, 'square', 0.05);
		this.tone(1174, 0.18, 0.16, 'square', 0.05);
	}
}

export const arcadeAudio = new ArcadeAudio();
