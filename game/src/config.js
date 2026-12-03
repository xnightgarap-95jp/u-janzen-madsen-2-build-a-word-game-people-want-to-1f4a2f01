// LETTERFALL — fixed numbers for the whole game. One place holds every tunable, so the
// rules on the title screen, the scoring and the renderer can never drift apart.

export const VIEW = { width: 960, height: 640 };
export const STEP = 1 / 60;

export const ROUND_SECONDS = 90;
export const TARGET_SCORE = 60;
export const TRAY_MAX = 8;
export const MIN_WORD = 3;

export const SPAWN_INTERVAL = 0.35;
export const MAX_FALLING = 14;
export const FALL_SPEED_MIN = 40;
export const FALL_SPEED_MAX = 70;
export const DRIFT_MAX = 16;
export const TILE = 46;
export const GOLDEN_CHANCE = 0.08;

export const CHAIN_BONUS = 8;
export const LENGTH_BONUS_5 = 5;
export const LENGTH_BONUS_7 = 10;

// Scrabble-style letter values, simplified: common letters are cheap, rare ones pay.
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1, M: 3,
  N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10,
};

// Layout of the play field, shared by the renderer and the click hit-test.
export const LAYOUT = {
  hudHeight: 56,
  floorY: 530,
  trayY: 540,
  trayHeight: 90,
  submit: { x: 800, y: 550, width: 140, height: 64 },
  traySlot: 52,
  trayGap: 8,
};

// Colours: deep teal night sky, warm paper tiles, gold for the rare doubled letters.
export const COLORS = {
  skyTop: '#0e2a3a',
  skyBottom: '#123f4d',
  floor: '#0a1f2a',
  hud: '#0a1f2a',
  tile: '#fdf6e3',
  tileEdge: '#d9c9a3',
  tileGolden: '#ffd94d',
  tileGoldenEdge: '#c9930a',
  ink: '#1d2b33',
  accent: '#ffb454',
  good: '#7ee2a0',
  bad: '#ff8a7a',
  muted: '#9fc3cf',
  bright: '#ffffff',
  chain: '#ffd94d',
};
