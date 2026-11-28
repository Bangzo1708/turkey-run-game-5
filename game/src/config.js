// Gobble Dash — every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends on
// the screen size. The turkey runs right, the farm scrolls left, and the farmer gains on
// every stumble. Reach the woods at ESCAPE_METERS and the turkey is free.

export const FIELD = { width: 1280, height: 720, groundY: 618, horizonY: 392 };

/** Key for the best score in local storage. */
export const BEST_KEY = 'gobble-dash-best';

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

/** Metres the turkey must cover to reach the woods and escape. */
export const ESCAPE_METERS = 1000;
/** World pixels per metre of distance. */
export const PX_PER_METER = 46;

export const TURKEY = {
  x: 300,
  width: 64,
  height: 58,
  jumpVelocity: -980,
  doubleJumpVelocity: -760,
  gravity: 2100,
  slideTime: 0.55,
  /** Seconds of mercy after a stumble, while the farmer closes in. */
  invulnerable: 1.6,
};

export const RUN = {
  startSpeed: 265,
  speedPerMeter: 0.16,
  maxSpeed: 560,
  /** How far, in metres, the farmer starts behind the turkey. */
  farmerGapStart: 150,
  /** Metres the farmer gains on every stumble. */
  farmerGainOnStumble: 55,
  /** Metres the farmer loses for each corn cob eaten. */
  farmerLossOnCorn: 2,
};

export const LIVES = 3;

export const OBSTACLE = {
  fence: { width: 26, height: 58 },
  bale: { width: 64, height: 58 },
  oven: { width: 72, height: 64 },
  knifeGround: { width: 22, height: 64 },
  /** A knife the farmer throws flies at chest height: slide under it. */
  knifeThrow: { width: 58, height: 16, speed: 620, heightAboveGround: 74 },
  /** A knife dropped from the sky sticks in the dirt ahead: jump over it. */
  knifeFall: { width: 20, height: 58, fallSpeed: 900 },
  /** Gap, in metres of travel, between obstacle spawns; shrinks as the run goes on. */
  gapMin: 320,
  gapMax: 560,
  gapShrinkPerLevel: 26,
  gapFloor: 150,
};

export const PICKUP = {
  corn: { size: 30, points: 10 },
  pie: { size: 34, points: 25 },
  feather: { size: 30, points: 50 },
  /** Height bands (above ground) where pickups float: low is a hop, high needs a jump. */
  lowY: 46,
  highY: 128,
};

/** Distance bands: every BAND_METERS the run gets faster and busier. */
export const LEVEL = { meters: 200, max: 6 };

/** How many moving things can exist at once; the pools are allocated once, at boot. */
export const POOL_SIZE = 72;

export const PALETTE = {
  skyTop: '#2b1d4e',
  skyMid: '#b8452e',
  skyLow: '#f2a33c',
  sun: '#ffd97a',
  sunGlow: 'rgba(255, 201, 92, 0.35)',
  hillFar: '#5c2f4e',
  hillNear: '#3d2240',
  barn: '#4a1f24',
  barnRoof: '#33141a',
  tree: '#241a2e',
  ground: '#7a4a22',
  groundTop: '#a86a2e',
  grass: '#c98a3a',
  fence: '#5e3a1c',
  turkeyBody: '#8a4b26',
  turkeyBelly: '#c98a4a',
  turkeyTail: ['#b4502a', '#e07b2e', '#f2c14e', '#c93b2e', '#8a2f22'],
  turkeyHead: '#dfe6ee',
  turkeyWattle: '#e5534b',
  turkeyBeak: '#f2a33c',
  turkeyLeg: '#e8a33c',
  farmerShirt: '#3e6b8f',
  farmerOveralls: '#2f4d6b',
  farmerSkin: '#e8b98a',
  farmerHat: '#d9b45c',
  farmerPitchfork: '#b9c0c9',
  ovenBody: '#22242c',
  ovenDoor: '#3a3f4d',
  flame: ['#ffd23e', '#ff8c1a', '#e53e1a'],
  knifeBlade: '#d7dde6',
  knifeHandle: '#6b3a1e',
  corn: '#f2c94c',
  cornHusk: '#5d8a3c',
  pie: '#e8a33c',
  feather: '#f2d06b',
  panel: 'rgba(24, 16, 34, 0.82)',
  panelEdge: '#f2a33c',
  text: '#fdf3dd',
  muted: '#e8c98a',
  danger: '#ff5a4e',
  good: '#8fd14f',
};
