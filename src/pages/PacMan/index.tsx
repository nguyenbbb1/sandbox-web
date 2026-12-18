import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Card, Button, Space, Typography, Switch, Row, Col } from 'antd';
import {
	ReloadOutlined,
	SoundOutlined,
	ArrowUpOutlined,
	ArrowDownOutlined,
	ArrowLeftOutlined,
	ArrowRightOutlined,
	PauseCircleOutlined,
	PlayCircleOutlined,
} from '@ant-design/icons';
import {
	TILE,
	COLS,
	ROWS,
	HUD_TOP_ROWS,
	CANVAS_W,
	CANVAS_H,
	DIRS,
	DIR_VEC,
	OPPOSITE,
	MODE_SCHEDULE,
	cloneArcadeMaze,
	countArcadePellets,
	createArcadeGhosts,
	getFruitForLevel,
	getGhostTargetTile,
	isWallTile,
	arcadeAudio,
} from './pacmanEngine';
import type { Dir, Ghost } from './pacmanEngine';

const { Title, Text } = Typography;

const PRIMARY_COLOR = '#D93523';
const MAZE_OFFSET_Y = HUD_TOP_ROWS * TILE;

interface ScorePopup {
	x: number;
	y: number;
	text: string;
	color: string;
	timer: number;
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

const PacManGame: React.FC = () => {
	const canvasRef = useRef<HTMLCanvasElement | null>(null);

	const [highScore, setHighScore] = useState(() => safeLoadNumber('pacman_arcade_hi', 0));
	const [gameState, setGameState] = useState<'idle' | 'ready' | 'running' | 'paused' | 'dying' | 'levelclear' | 'gameover'>('idle');
	const [soundEnabled, setSoundEnabled] = useState(true);

	const highScoreRef = useRef(highScore);
	highScoreRef.current = highScore;

	useEffect(() => {
		arcadeAudio.enabled = soundEnabled;
	}, [soundEnabled]);

	const engineRef = useRef({
		status: 'idle' as 'idle' | 'ready' | 'running' | 'paused' | 'dying' | 'levelclear' | 'gameover',
		grid: cloneArcadeMaze(),
		totalDots: countArcadePellets(cloneArcadeMaze()),
		dotsEaten: 0,
		pac: {
			x: 13.5,
			y: 23,
			dir: 'left' as Dir,
			nextDir: 'left' as Dir,
			mouthPhase: 0,
		},
		ghosts: createArcadeGhosts(),
		modeIdx: 0,
		modeTimer: MODE_SCHEDULE[0].duration,
		globalMode: 'scatter' as 'scatter' | 'chase',
		frightenedTimer: 0,
		ghostCombo: 0,
		eatFreezeTimer: 0,
		phaseTimer: 0,
		fruitActive: false,
		fruitTimer: 0,
		popups: [] as ScorePopup[],
		score: 0,
		lives: 3,
		extraLifeAwarded: false,
		level: 1,
		lastTime: 0,
	});

	const resetActors = () => {
		const g = engineRef.current;
		g.pac = { x: 13.5, y: 23, dir: 'left', nextDir: 'left', mouthPhase: 0 };
		g.ghosts = createArcadeGhosts();
		g.frightenedTimer = 0;
		g.ghostCombo = 0;
		g.eatFreezeTimer = 0;
		g.modeIdx = 0;
		g.globalMode = 'scatter';
		g.modeTimer = MODE_SCHEDULE[0].duration;
		g.fruitActive = false;
		g.fruitTimer = 0;
	};

	const startNewGame = useCallback(() => {
		const g = engineRef.current;
		const fresh = cloneArcadeMaze();
		g.grid = fresh;
		g.totalDots = countArcadePellets(fresh);
		g.dotsEaten = 0;
		g.score = 0;
		g.lives = 3;
		g.extraLifeAwarded = false;
		g.level = 1;
		g.popups = [];
		resetActors();
		g.status = 'ready';
		g.phaseTimer = 1.85;
		setGameState('ready');
		arcadeAudio.playIntroJingle();
	}, []);

	const setDirection = useCallback(
		(dir: Dir) => {
			const g = engineRef.current;
			if (g.status === 'idle' || g.status === 'gameover') {
				startNewGame();
				g.pac.nextDir = dir;
				return;
			}
			g.pac.nextDir = dir;
		},
		[startNewGame],
	);

	const togglePause = useCallback(() => {
		const g = engineRef.current;
		if (g.status === 'running') {
			g.status = 'paused';
			setGameState('paused');
		} else if (g.status === 'paused') {
			g.status = 'running';
			g.lastTime = 0;
			setGameState('running');
		}
	}, []);

	useEffect(() => {
		const onKeyDown = (e: KeyboardEvent) => {
			if (document.activeElement?.tagName === 'INPUT') return;
			if (e.code === 'ArrowUp' || e.code === 'KeyW') {
				e.preventDefault();
				setDirection('up');
			} else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
				e.preventDefault();
				setDirection('down');
			} else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
				e.preventDefault();
				setDirection('left');
			} else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
				e.preventDefault();
				setDirection('right');
			} else if (e.code === 'KeyP') {
				e.preventDefault();
				togglePause();
			} else if (e.code === 'Space' || e.code === 'Enter') {
				e.preventDefault();
				if (engineRef.current.status === 'paused') togglePause();
				else if (engineRef.current.status === 'idle' || engineRef.current.status === 'gameover') startNewGame();
			}
		};
		window.addEventListener('keydown', onKeyDown);
		return () => window.removeEventListener('keydown', onKeyDown);
	}, [setDirection, togglePause, startNewGame]);

	useEffect(() => {
		let rafId = 0;

		const addScore = (pts: number) => {
			const g = engineRef.current;
			g.score += pts;
			if (!g.extraLifeAwarded && g.score >= 10000) {
				g.extraLifeAwarded = true;
				g.lives += 1;
				arcadeAudio.playExtraLife();
			}
			if (g.score > highScoreRef.current) {
				setHighScore(g.score);
				localStorage.setItem('pacman_arcade_hi', String(g.score));
			}
		};

		// Vẽ tường rỗng viền xanh neon chuẩn 1980 Namco (chỉ vẽ cạnh tiếp giáp đường đi)
		const drawClassicMazeWalls = (ctx: CanvasRenderingContext2D, grid: string[][], flashWhite: boolean) => {
			const wallColor = flashWhite ? '#FFFFFF' : '#2121DE';
			ctx.strokeStyle = wallColor;
			ctx.lineWidth = 2.5;
			ctx.lineCap = 'round';

			const isSolid = (c: number, r: number) => {
				if (r < 0 || r >= ROWS) return true;
				if (c < 0 || c >= COLS) return r !== 14;
				return grid[r][c] === '#' || grid[r][c] === '_';
			};

			for (let r = 0; r < ROWS; r += 1) {
				for (let c = 0; c < COLS; c += 1) {
					const ch = grid[r][c];
					const px = c * TILE;
					const py = MAZE_OFFSET_Y + r * TILE;

					if (ch === '#') {
						const topOpen = !isSolid(c, r - 1);
						const botOpen = !isSolid(c, r + 1);
						const leftOpen = !isSolid(c - 1, r);
						const rightOpen = !isSolid(c + 1, r);

						// Vẽ các cạnh tiếp xúc trực tiếp với hành lang
						ctx.beginPath();
						if (topOpen) {
							ctx.moveTo(px + 1, py + 3);
							ctx.lineTo(px + TILE - 1, py + 3);
						}
						if (botOpen) {
							ctx.moveTo(px + 1, py + TILE - 3);
							ctx.lineTo(px + TILE - 1, py + TILE - 3);
						}
						if (leftOpen) {
							ctx.moveTo(px + 3, py + 1);
							ctx.lineTo(px + 3, py + TILE - 1);
						}
						if (rightOpen) {
							ctx.moveTo(px + TILE - 3, py + 1);
							ctx.lineTo(px + TILE - 3, py + TILE - 1);
						}
						// Góc lồi trong (khi 2 cạnh vuông góc đều đóng nhưng ô chéo mở)
						if (!topOpen && !leftOpen && !isSolid(c - 1, r - 1)) {
							ctx.moveTo(px + 1, py + 3);
							ctx.lineTo(px + 3, py + 3);
							ctx.lineTo(px + 3, py + 1);
						}
						if (!topOpen && !rightOpen && !isSolid(c + 1, r - 1)) {
							ctx.moveTo(px + TILE - 1, py + 3);
							ctx.lineTo(px + TILE - 3, py + 3);
							ctx.lineTo(px + TILE - 3, py + 1);
						}
						if (!botOpen && !leftOpen && !isSolid(c - 1, r + 1)) {
							ctx.moveTo(px + 1, py + TILE - 3);
							ctx.lineTo(px + 3, py + TILE - 3);
							ctx.lineTo(px + 3, py + TILE - 1);
						}
						if (!botOpen && !rightOpen && !isSolid(c + 1, r + 1)) {
							ctx.moveTo(px + TILE - 1, py + TILE - 3);
							ctx.lineTo(px + TILE - 3, py + TILE - 3);
							ctx.lineTo(px + TILE - 3, py + TILE - 1);
						}
						ctx.stroke();
					} else if (ch === 'G') {
						// Cửa nhà ma màu hồng kinh điển
						ctx.fillStyle = '#FFB8DE';
						ctx.fillRect(px, py + TILE / 2 - 2, TILE, 4);
					}
				}
			}
		};

		const drawGhostSprite = (ctx: CanvasRenderingContext2D, ghost: Ghost, now: number, frightenedTimer: number) => {
			const cx = ghost.x * TILE + TILE / 2;
			const cy = MAZE_OFFSET_Y + ghost.y * TILE + TILE / 2;
			const r = 7.5;
			const isFright = ghost.state === 'frightened';
			const isEaten = ghost.state === 'eaten';
			const flashWhite = isFright && frightenedTimer < 2.0 && Math.floor(now / 140) % 2 === 0;

			if (!isEaten) {
				ctx.fillStyle = isFright ? (flashWhite ? '#FFFFFF' : '#2121DE') : ghost.color;
				ctx.beginPath();
				ctx.arc(cx, cy - 1.5, r, Math.PI, 0);
				ctx.lineTo(cx + r, cy + r);

				// Đuôi gợn sóng 2 khung hình chuẩn arcade
				const waveShift = Math.floor(now / 120) % 2;
				const seg = (r * 2) / 3;
				for (let i = 0; i < 3; i += 1) {
					const rightX = cx + r - i * seg;
					const midX = rightX - seg / 2;
					const leftX = rightX - seg;
					const peakY = (i + waveShift) % 2 === 0 ? cy + r - 3 : cy + r - 1;
					ctx.lineTo(midX, peakY);
					ctx.lineTo(leftX, cy + r);
				}
				ctx.closePath();
				ctx.fill();
			}

			if (isFright) {
				// Mắt & miệng ziczac khi ma sợ hãi
				const faceColor = flashWhite ? '#FF0000' : '#FFCCB8';
				ctx.fillStyle = faceColor;
				ctx.fillRect(cx - 4, cy - 3, 2.5, 2.5);
				ctx.fillRect(cx + 1.5, cy - 3, 2.5, 2.5);
				ctx.strokeStyle = faceColor;
				ctx.lineWidth = 1.4;
				ctx.beginPath();
				ctx.moveTo(cx - 5, cy + 3);
				ctx.lineTo(cx - 3, cy + 1.5);
				ctx.lineTo(cx - 1, cy + 3);
				ctx.lineTo(cx + 1, cy + 1.5);
				ctx.lineTo(cx + 3, cy + 3);
				ctx.lineTo(cx + 5, cy + 1.5);
				ctx.stroke();
			} else {
				// Mắt trắng + đồng tử nhìn đúng hướng di chuyển
				const v = DIR_VEC[ghost.dir];
				ctx.fillStyle = '#FFFFFF';
				ctx.beginPath();
				ctx.ellipse(cx - 3, cy - 2, 2.4, 3, 0, 0, Math.PI * 2);
				ctx.ellipse(cx + 3, cy - 2, 2.4, 3, 0, 0, Math.PI * 2);
				ctx.fill();

				ctx.fillStyle = '#0033CC';
				ctx.beginPath();
				ctx.arc(cx - 3 + v.dx * 1.1, cy - 2 + v.dy * 1.2, 1.3, 0, Math.PI * 2);
				ctx.arc(cx + 3 + v.dx * 1.1, cy - 2 + v.dy * 1.2, 1.3, 0, Math.PI * 2);
				ctx.fill();
			}
		};

		const movePacMan = (dt: number) => {
			const g = engineRef.current;
			const pac = g.pac;
			const speed = 7.4 + Math.min(1.6, (g.level - 1) * 0.25); // tiles/sec

			const tx = Math.round(pac.x);
			const ty = Math.round(pac.y);
			const distToCenter = Math.hypot(pac.x - tx, pac.y - ty);

			// Đảo chiều 180 độ ngay lập tức
			if (pac.nextDir === OPPOSITE[pac.dir]) {
				pac.dir = pac.nextDir;
			}

			// Rẽ mượt tại giao lộ (cornering)
			if (pac.nextDir !== pac.dir && distToCenter <= Math.max(0.18, speed * dt + 0.04)) {
				const nv = DIR_VEC[pac.nextDir];
				if (!isWallTile(g.grid, tx + nv.dx, ty + nv.dy, false)) {
					pac.x = tx;
					pac.y = ty;
					pac.dir = pac.nextDir;
				}
			}

			const v = DIR_VEC[pac.dir];
			const step = speed * dt;
			const nextX = pac.x + v.dx * step;
			const nextY = pac.y + v.dy * step;

			if (isWallTile(g.grid, tx + v.dx, ty + v.dy, false)) {
				if ((v.dx > 0 && nextX > tx) || (v.dx < 0 && nextX < tx)) pac.x = tx;
				else if (v.dx !== 0) pac.x = nextX;
				if ((v.dy > 0 && nextY > ty) || (v.dy < 0 && nextY < ty)) pac.y = ty;
				else if (v.dy !== 0) pac.y = nextY;
			} else {
				pac.x = nextX;
				pac.y = nextY;
				if (v.dx !== 0) pac.y += (ty - pac.y) * 0.4;
				if (v.dy !== 0) pac.x += (tx - pac.x) * 0.4;
				pac.mouthPhase += dt * 18;
			}

			// Hầm xuyên ngang ở hàng 14
			if (pac.x < -0.5) pac.x = COLS - 0.5;
			else if (pac.x > COLS - 0.5) pac.x = -0.5;
		};

		const moveGhost = (ghost: Ghost, dt: number) => {
			const g = engineRef.current;

			// 1. Ma đang ở trong nhà chờ đủ hạt
			if (ghost.state === 'in_house') {
				if (g.dotsEaten >= ghost.releaseDots) {
					ghost.state = 'leaving_house';
				} else {
					// Lắc nhẹ lên xuống trong nhà ma
					ghost.y = ghost.homePos.y + Math.sin(performance.now() / 180) * 0.25;
					return;
				}
			}

			// 2. Ma đang đi ra khỏi nhà qua cửa (13.5, 11)
			if (ghost.state === 'leaving_house') {
				const exitSpeed = 4.2 * dt;
				if (Math.abs(ghost.x - 13.5) > 0.08) {
					ghost.x += Math.sign(13.5 - ghost.x) * exitSpeed;
					ghost.dir = ghost.x < 13.5 ? 'right' : 'left';
				} else {
					ghost.x = 13.5;
					ghost.y -= exitSpeed;
					ghost.dir = 'up';
					if (ghost.y <= 11) {
						ghost.y = 11;
						ghost.dir = 'left';
						ghost.state = g.frightenedTimer > 0 ? 'frightened' : 'active';
						ghost.lastDecisionTile = '';
					}
				}
				return;
			}

			// 3. Ma bị ăn (chỉ còn đôi mắt) bay nhanh về cửa nhà ma rồi tái sinh
			if (ghost.state === 'eaten' && Math.hypot(ghost.x - 13.5, ghost.y - 11) < 0.35) {
				ghost.x = 13.5;
				ghost.y = 14;
				ghost.state = 'leaving_house';
				return;
			}

			// Tính tốc độ chuẩn Arcade (Chậm lại trong đường hầm hàng 14; Cruise Elroy cho Blinky)
			const inTunnel = Math.round(ghost.y) === 14 && (ghost.x < 5 || ghost.x > COLS - 6);
			let speed = 6.9 + Math.min(1.6, (g.level - 1) * 0.25);
			if (ghost.id === 'blinky' && g.totalDots - g.dotsEaten <= 20 && ghost.state === 'active') {
				speed += 0.55; // Cruise Elroy!
			}
			if (ghost.state === 'frightened') speed *= 0.56;
			else if (ghost.state === 'eaten') speed = 13.5;
			else if (inTunnel) speed *= 0.52;

			const tx = Math.round(ghost.x);
			const ty = Math.round(ghost.y);
			const distToCenter = Math.hypot(ghost.x - tx, ghost.y - ty);
			const tileKey = `${tx},${ty}`;

			// Chọn hướng tại tâm ô (ưu tiên thứ tự Namco: up -> left -> down -> right khi hòa khoảng cách)
			if (distToCenter <= Math.max(0.14, speed * dt + 0.03) && ghost.lastDecisionTile !== tileKey) {
				const validDirs = DIRS.filter((d) => {
					if (d === OPPOSITE[ghost.dir]) return false;
					const v = DIR_VEC[d];
					return !isWallTile(g.grid, tx + v.dx, ty + v.dy, false);
				});

				if (validDirs.length > 0) {
					let chosen: Dir = validDirs[0];
					if (ghost.state === 'frightened') {
						chosen = validDirs[Math.floor(Math.random() * validDirs.length)];
					} else {
						const target = getGhostTargetTile(ghost, g.pac, g.ghosts[0], g.globalMode);
						let bestDist = Infinity;
						for (const d of validDirs) {
							const v = DIR_VEC[d];
							const dist = (tx + v.dx - target.x) ** 2 + (ty + v.dy - target.y) ** 2;
							if (dist < bestDist) {
								bestDist = dist;
								chosen = d;
							}
						}
					}
					if (chosen !== ghost.dir) {
						ghost.x = tx;
						ghost.y = ty;
						ghost.dir = chosen;
					}
				} else {
					ghost.dir = OPPOSITE[ghost.dir];
				}
				ghost.lastDecisionTile = tileKey;
			}

			const v = DIR_VEC[ghost.dir];
			ghost.x += v.dx * speed * dt;
			ghost.y += v.dy * speed * dt;

			if (ghost.x < -0.5) ghost.x = COLS - 0.5;
			else if (ghost.x > COLS - 0.5) ghost.x = -0.5;
		};

		const tick = (now: number) => {
			const g = engineRef.current;
			if (!g.lastTime) g.lastTime = now;
			const dt = Math.min(0.05, (now - g.lastTime) / 1000);
			g.lastTime = now;

			// Cập nhật floating popups
			for (let i = g.popups.length - 1; i >= 0; i -= 1) {
				g.popups[i].timer -= dt;
				if (g.popups[i].timer <= 0) g.popups.splice(i, 1);
			}

			if (g.status === 'ready') {
				g.phaseTimer -= dt;
				if (g.phaseTimer <= 0) {
					g.status = 'running';
					setGameState('running');
				}
			} else if (g.status === 'dying') {
				g.phaseTimer -= dt;
				if (g.phaseTimer <= 0) {
					g.lives -= 1;
					if (g.lives <= 0) {
						g.status = 'gameover';
						setGameState('gameover');
					} else {
						resetActors();
						g.status = 'ready';
						g.phaseTimer = 1.4;
						setGameState('ready');
					}
				}
			} else if (g.status === 'levelclear') {
				g.phaseTimer -= dt;
				if (g.phaseTimer <= 0) {
					g.level += 1;
					const nextMaze = cloneArcadeMaze();
					g.grid = nextMaze;
					g.totalDots = countArcadePellets(nextMaze);
					g.dotsEaten = 0;
					resetActors();
					g.status = 'ready';
					g.phaseTimer = 1.5;
					setGameState('ready');
				}
			} else if (g.status === 'running') {
				if (g.eatFreezeTimer > 0) {
					g.eatFreezeTimer -= dt;
				} else {
					// Cập nhật chế độ Scatter / Chase toàn cục
					if (g.frightenedTimer > 0) {
						g.frightenedTimer -= dt;
						if (g.frightenedTimer <= 0) {
							g.frightenedTimer = 0;
							for (const gh of g.ghosts) {
								if (gh.state === 'frightened') gh.state = 'active';
							}
						}
					} else {
						g.modeTimer -= dt;
						if (g.modeTimer <= 0 && g.modeIdx < MODE_SCHEDULE.length - 1) {
							g.modeIdx += 1;
							g.globalMode = MODE_SCHEDULE[g.modeIdx].mode;
							g.modeTimer = MODE_SCHEDULE[g.modeIdx].duration;
							// Đảo chiều ma ngay khi đổi giữa Scatter <-> Chase (đúng chuẩn 1980)
							for (const gh of g.ghosts) {
								if (gh.state === 'active') {
									gh.dir = OPPOSITE[gh.dir];
									gh.lastDecisionTile = '';
								}
							}
						}
					}

					// Cập nhật Trái cây thưởng (biến mất sau 9.5s)
					if (g.fruitActive) {
						g.fruitTimer -= dt;
						if (g.fruitTimer <= 0) g.fruitActive = false;
					}

					// Di chuyển Pac-Man
					movePacMan(dt);

					// Ăn hạt & Energizer
					const pCol = Math.round(g.pac.x);
					const pRow = Math.round(g.pac.y);
					if (pRow >= 0 && pRow < ROWS && pCol >= 0 && pCol < COLS) {
						const cell = g.grid[pRow][pCol];
						if (cell === '.' || cell === 'o') {
							g.grid[pRow][pCol] = ' ';
							g.dotsEaten += 1;

							if (cell === '.') {
								addScore(10);
								arcadeAudio.playWaka();
							} else {
								addScore(50);
								g.frightenedTimer = Math.max(2.5, 6.5 - (g.level - 1) * 0.6);
								g.ghostCombo = 0;
								for (const gh of g.ghosts) {
									if (gh.state === 'active' || gh.state === 'frightened') {
										gh.state = 'frightened';
										gh.dir = OPPOSITE[gh.dir];
										gh.lastDecisionTile = '';
									}
								}
								arcadeAudio.playPowerPellet();
							}

							// Xuất hiện trái cây thưởng ở mốc 70 & 170 hạt (đúng chuẩn 1980!)
							if (g.dotsEaten === 70 || g.dotsEaten === 170) {
								g.fruitActive = true;
								g.fruitTimer = 9.5;
							}

							// Ăn hết 244 hạt -> Qua màn!
							if (g.dotsEaten >= g.totalDots) {
								g.status = 'levelclear';
								g.phaseTimer = 2.0;
								setGameState('levelclear');
							}
						}
					}

					// Ăn trái cây thưởng tại (13.5, 17)
					if (g.fruitActive && Math.hypot(g.pac.x - 13.5, g.pac.y - 17) < 0.7) {
						const fruit = getFruitForLevel(g.level);
						g.fruitActive = false;
						addScore(fruit.points);
						g.popups.push({
							x: 13.5 * TILE + TILE / 2,
							y: MAZE_OFFSET_Y + 17 * TILE + TILE / 2,
							text: String(fruit.points),
							color: '#FFB8FF',
							timer: 1.2,
						});
						arcadeAudio.playEatFruit();
					}

					// Di chuyển 4 con ma & kiểm tra va chạm
					for (const gh of g.ghosts) {
						moveGhost(gh, dt);
						if (gh.state === 'eaten' || gh.state === 'in_house' || gh.state === 'leaving_house') continue;

						if (Math.hypot(gh.x - g.pac.x, gh.y - g.pac.y) < 0.65) {
							if (gh.state === 'frightened') {
								gh.state = 'eaten';
								g.ghostCombo += 1;
								const bonus = 200 * Math.pow(2, Math.min(3, g.ghostCombo - 1));
								addScore(bonus);
								g.eatFreezeTimer = 0.45; // Khựng nhẹ đúng chất Arcade khi ăn ma!
								g.popups.push({
									x: gh.x * TILE + TILE / 2,
									y: MAZE_OFFSET_Y + gh.y * TILE + TILE / 2,
									text: String(bonus),
									color: '#00FFFF',
									timer: 1.0,
								});
								arcadeAudio.playEatGhost();
							} else {
								g.status = 'dying';
								g.phaseTimer = 1.25;
								setGameState('dying');
								arcadeAudio.playDeath();
								break;
							}
						}
					}
				}
			}

			// ================================================================
			// VẼ TOÀN BỘ MÀN HÌNH ARCADE (448 x 576)
			// ================================================================
			const canvas = canvasRef.current;
			if (canvas) {
				const ctx = canvas.getContext('2d');
				if (ctx) {
					ctx.fillStyle = '#000000';
					ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

					// 1. HUD phía trên kiểu máy thùng 1980 (1UP & HIGH SCORE)
					ctx.font = 'bold 14px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
					ctx.textAlign = 'center';
					ctx.fillStyle = '#FFFFFF';
					if (g.status !== 'running' || Math.floor(now / 260) % 2 === 0) {
						ctx.fillText('1UP', 72, 16);
					}
					ctx.fillText('HIGH SCORE', CANVAS_W / 2, 16);
					ctx.fillText(`LVL ${g.level}`, CANVAS_W - 56, 16);

					ctx.fillText(String(g.score).padStart(2, '0'), 72, 34);
					ctx.fillText(String(Math.max(highScoreRef.current, g.score)).padStart(2, '0'), CANVAS_W / 2, 34);

					// 2. Vẽ Mê cung viền xanh neon (chớp trắng khi qua màn)
					const flashMaze = g.status === 'levelclear' && Math.floor(now / 180) % 2 === 0;
					drawClassicMazeWalls(ctx, g.grid, flashMaze);

					// 3. Vẽ 244 hạt & 4 Energizer nhấp nháy
					for (let r = 0; r < ROWS; r += 1) {
						for (let c = 0; c < COLS; c += 1) {
							const ch = g.grid[r][c];
							if (ch === '.') {
								ctx.fillStyle = '#FFB8AE';
								ctx.fillRect(c * TILE + 6.5, MAZE_OFFSET_Y + r * TILE + 6.5, 3, 3);
							} else if (ch === 'o' && Math.floor(now / 170) % 2 === 0) {
								ctx.fillStyle = '#FFB8AE';
								ctx.beginPath();
								ctx.arc(c * TILE + TILE / 2, MAZE_OFFSET_Y + r * TILE + TILE / 2, 5.5, 0, Math.PI * 2);
								ctx.fill();
							}
						}
					}

					// 4. Vẽ Trái cây thưởng (nếu đang xuất hiện)
					if (g.fruitActive) {
						const fruit = getFruitForLevel(g.level);
						ctx.font = '16px system-ui, sans-serif';
						ctx.textAlign = 'center';
						ctx.textBaseline = 'middle';
						ctx.fillText(fruit.symbol, 13.5 * TILE + TILE / 2, MAZE_OFFSET_Y + 17 * TILE + TILE / 2);
						ctx.textBaseline = 'alphabetic';
					}

					// 5. Vẽ Pac-Man (hoặc hoạt ảnh chết xoay tròn kinh điển)
					const pacPx = g.pac.x * TILE + TILE / 2;
					const pacPy = MAZE_OFFSET_Y + g.pac.y * TILE + TILE / 2;
					if (g.status === 'dying') {
						const progress = Math.min(1, 1 - g.phaseTimer / 1.25);
						const openAngle = Math.max(0.05, progress * Math.PI);
						ctx.fillStyle = '#FFFF00';
						ctx.beginPath();
						ctx.moveTo(pacPx, pacPy);
						ctx.arc(pacPx, pacPy, 7.5, -Math.PI / 2 + openAngle, (3 * Math.PI) / 2 - openAngle);
						ctx.closePath();
						ctx.fill();
					} else if (g.status !== 'gameover') {
						const mouth =
							g.status === 'idle' || g.status === 'ready'
								? 0.02
								: 0.05 + Math.abs(Math.sin(g.pac.mouthPhase)) * 0.28;
						const angle =
							g.pac.dir === 'right'
								? 0
								: g.pac.dir === 'down'
								? Math.PI / 2
								: g.pac.dir === 'left'
								? Math.PI
								: -Math.PI / 2;
						ctx.fillStyle = '#FFFF00';
						ctx.beginPath();
						ctx.moveTo(pacPx, pacPy);
						ctx.arc(pacPx, pacPy, 7.5, angle + mouth * Math.PI, angle + (2 - mouth) * Math.PI);
						ctx.closePath();
						ctx.fill();
					}

					// 6. Vẽ 4 con ma (ẩn khi Pac-Man đang chết)
					if (g.status !== 'dying' && g.status !== 'levelclear') {
						for (const gh of g.ghosts) {
							drawGhostSprite(ctx, gh, now, g.frightenedTimer);
						}
					}

					// 7. Vẽ điểm thưởng nổi (200, 400, 800, 1600, trái cây)
					ctx.font = 'bold 12px ui-monospace, monospace';
					ctx.textAlign = 'center';
					for (const p of g.popups) {
						ctx.fillStyle = p.color;
						ctx.fillText(p.text, p.x, p.y);
					}

					// 8. Chữ READY! / GAME OVER chuẩn vị trí hàng 17 ngay dưới nhà ma
					const bannerY = MAZE_OFFSET_Y + 17 * TILE + 12;
					ctx.font = 'bold 14px ui-monospace, monospace';
					if (g.status === 'ready') {
						ctx.fillStyle = '#FFFF00';
						ctx.fillText('READY!', CANVAS_W / 2, bannerY);
					} else if (g.status === 'gameover') {
						ctx.fillStyle = '#FF0000';
						ctx.fillText('GAME  OVER', CANVAS_W / 2, bannerY);
					} else if (g.status === 'paused') {
						ctx.fillStyle = '#FFFF00';
						ctx.fillText('PAUSED', CANVAS_W / 2, bannerY);
					} else if (g.status === 'idle') {
						ctx.fillStyle = '#FFFF00';
						ctx.fillText('PRESS SPACE TO START', CANVAS_W / 2, bannerY);
					}

					// 9. HUD phía dưới: Mạng sống Pac-Man (trái) & Biểu tượng trái cây màn chơi (phải)
					const bottomY = MAZE_OFFSET_Y + ROWS * TILE + 16;
					for (let i = 0; i < Math.max(0, g.lives - 1); i += 1) {
						const lx = 26 + i * 22;
						ctx.fillStyle = '#FFFF00';
						ctx.beginPath();
						ctx.moveTo(lx, bottomY);
						ctx.arc(lx, bottomY, 7, 0.2 * Math.PI, 1.8 * Math.PI);
						ctx.closePath();
						ctx.fill();
					}
					ctx.font = '16px system-ui, sans-serif';
					ctx.textAlign = 'right';
					ctx.textBaseline = 'middle';
					ctx.fillText(getFruitForLevel(g.level).symbol, CANVAS_W - 18, bottomY);
					ctx.textBaseline = 'alphabetic';
				}
			}

			rafId = window.requestAnimationFrame(tick);
		};

		rafId = window.requestAnimationFrame(tick);
		return () => window.cancelAnimationFrame(rafId);
	}, []);

	return (
		<div style={{ padding: '16px 20px', background: '#111827', minHeight: 'calc(100vh - 60px)' }}>
			<Row gutter={[20, 20]} justify='center' align='top'>
				<Col xs={24} md={14} lg={11} xl={9}>
					<div
						style={{
							maxWidth: CANVAS_W + 16,
							margin: '0 auto',
							padding: 8,
							background: '#000',
							borderRadius: 12,
							border: '3px solid #2121DE',
							boxShadow: '0 0 30px rgba(33, 33, 222, 0.35)',
						}}
					>
						<canvas
							ref={canvasRef}
							width={CANVAS_W}
							height={CANVAS_H}
							onClick={() => {
								if (gameState === 'idle' || gameState === 'gameover') startNewGame();
							}}
							style={{ width: '100%', height: 'auto', display: 'block', cursor: 'pointer' }}
						/>
					</div>
				</Col>

				<Col xs={24} md={10} lg={7} xl={6}>
					<Card
						bordered={false}
						style={{ background: '#1f2937', borderRadius: 10, borderTop: '4px solid #FFFF00' }}
						bodyStyle={{ padding: 16 }}
					>
						<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
							<Title level={4} style={{ color: '#FFFF00', margin: 0, letterSpacing: 1 }}>
								PAC-MAN 1980
							</Title>
							<Space size={6}>
								<SoundOutlined style={{ color: soundEnabled ? '#FFFF00' : '#6b7280' }} />
								<Switch size='small' checked={soundEnabled} onChange={setSoundEnabled} />
							</Space>
						</div>

						<div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, margin: '18px 0' }}>
							<Button size='large' icon={<ArrowUpOutlined />} onClick={() => setDirection('up')} />
							<Space size={6}>
								<Button size='large' icon={<ArrowLeftOutlined />} onClick={() => setDirection('left')} />
								<Button size='large' icon={<ArrowDownOutlined />} onClick={() => setDirection('down')} />
								<Button size='large' icon={<ArrowRightOutlined />} onClick={() => setDirection('right')} />
							</Space>
							<Text style={{ color: '#9ca3af', fontSize: 12, marginTop: 6, textAlign: 'center' }}>
								Mũi tên / WASD di chuyển • P tạm dừng
							</Text>
						</div>

						<Space direction='vertical' style={{ width: '100%' }} size={8}>
							{(gameState === 'running' || gameState === 'paused') && (
								<Button
									block
									icon={gameState === 'paused' ? <PlayCircleOutlined /> : <PauseCircleOutlined />}
									onClick={togglePause}
								>
									{gameState === 'paused' ? 'Tiếp tục (P)' : 'Tạm dừng (P)'}
								</Button>
							)}
							<Button
								type='primary'
								block
								icon={<ReloadOutlined />}
								onClick={startNewGame}
								style={{ backgroundColor: PRIMARY_COLOR, borderColor: PRIMARY_COLOR, fontWeight: 700 }}
							>
								{gameState === 'idle' ? 'Bắt đầu (Space)' : 'Chơi ván mới'}
							</Button>
						</Space>
					</Card>
				</Col>
			</Row>
		</div>
	);
};

export default PacManGame;
