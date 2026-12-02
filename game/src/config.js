// Every tuning number and colour in one place. The playfield is a fixed 960x640
// logical area; the renderer scales it to fit the window, so no rule below
// depends on the screen size. A carrot at the bottom of a night garden shoots
// the pests raining down on it: aphids, fast mites, and heavy beetles that
// eat the garden if they reach the ground.

export const FIELD = { width: 960, height: 640, groundY: 592 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  width: 56,
  height: 56,
  /** Centre of the carrot body; the leaves stick up from it. */
  y: 552,
  speed: 520,
  /** Seconds of flashing safety after a hit. */
  invulnerable: 1.5,
  /** Seconds between shots while the fire button is held. */
  fireCooldown: 0.22,
};

export const LIVES = 3;

export const BULLET = { width: 6, height: 16, speed: 660 };

/** A wave lasts this many seconds; speeds and spawn rates stop growing at the last wave. */
export const WAVE = { seconds: 15, max: 10, surviveBonus: 50 };

/** One entry per pest kind: fall speed, how much faster each wave, points, health. */
export const PEST = {
  aphid: { radius: 16, speed: 150, speedPerWave: 16, points: 20, hp: 1, wobble: 26 },
  mite: { radius: 11, speed: 235, speedPerWave: 20, points: 10, hp: 1, wobble: 44 },
  beetle: { radius: 22, speed: 105, speedPerWave: 10, points: 30, hp: 1, wobble: 12 },
};

/** A beetle grows a second hit point from this wave on. */
export const BEETLE_TOUGH_WAVE = 3;

/** How often pests drop in, and how that tightens as waves pass. */
export const SPAWN = {
  interval: 0.9,
  intervalScale: 0.9,
  minInterval: 0.3,
  /** Relative chances when a pest is picked: aphid, mite, beetle. */
  weights: [0.55, 0.25, 0.2],
};

export const PALETTE = {
  backdrop: '#0b1026',
  sky: '#101736',
  soil: '#3a2415',
  soilTop: '#4a2f1a',
  grass: '#22c55e',
  grassDark: '#14532d',
  carrot: '#ff7a1a',
  carrotDark: '#c2410c',
  leaf: '#22c55e',
  bullet: '#fde047',
  aphid: '#84cc16',
  aphidDark: '#3f6212',
  mite: '#facc15',
  miteDark: '#854d0e',
  beetle: '#c084fc',
  beetleDark: '#7e22ce',
  panel: '#171d33',
  panelEdge: '#2b3554',
  text: '#f4f6fb',
  muted: '#9aa5c0',
  gold: '#ffb020',
  danger: '#ff5d73',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'carrot-defender.best';
