// Emberfall Keep — config.js
// One place for every tuning number: sizes, costs, timings, colours.
var EK = EK || {};

EK.CFG = {
  // Canvas (the game renders at exactly this size; CSS scales it).
  W: 1280,
  H: 720,

  // World: a single island the camera pans across.
  WORLD_W: 2200,
  WORLD_H: 1500,
  KEEP_X: 1100,
  KEEP_Y: 750,
  WALL_R: 210, // palisade ring radius around the keep

  // Time: one full day is DAY_LEN seconds of light + NIGHT_LEN of dark.
  DAY_LEN: 75,
  NIGHT_LEN: 60,
  TOTAL_NIGHTS: 7,

  // Player.
  PLAYER_SPEED: 185,
  PLAYER_R: 16,
  PLAYER_MAX_HP: 100,
  PLAYER_MAX_HUNGER: 100,
  HUNGER_DRAIN: 0.32, // per second while awake
  STARVE_DPS: 2.5, // HP lost per second at 0 hunger
  AXE_RANGE: 64,
  AXE_DAMAGE: 15,
  AXE_SWING: 0.28, // seconds per swing
  GATHER_RANGE: 78,
  GATHER_TIME: 0.45, // seconds of chopping per pickup

  // Keep & defences.
  WALL_MAX: 60,
  TORCH_MAX_FUEL: 90, // seconds
  TORCH_LIGHT_R: 320, // safe-light radius while lit
  TORCH_DIM_R: 130, // radius while fuel is out

  // Crafting: wood is the one resource every recipe wants — choose one,
  // give up the others. That trade-off is the whole game.
  RECIPES: {
    wall: { key: '1', name: 'Repair Wall', cost: { wood: 2 }, wall: 15 },
    torch: { key: '2', name: 'Stoke Torch', cost: { wood: 1 }, fuel: 25 },
    stew: { key: '3', name: 'Cook Ember Stew', cost: { berry: 2, wood: 1 }, hunger: 30, hp: 12 },
  },

  // Ember wolves: more of them, faster and tougher, every night.
  WOLF_BASE_HP: 30,
  WOLF_HP_PER_NIGHT: 6,
  WOLF_BASE_SPEED: 62,
  WOLF_SPEED_PER_NIGHT: 7,
  WOLF_DMG_PLAYER: 8,
  WOLF_DMG_WALL: 6,
  WOLF_ATTACK_CD: 1.0,
  WOLF_R: 18,

  // Scoring.
  SCORE_KILL: 50,
  SCORE_NIGHT: 200,
  SCORE_GATHER: 5,

  // Palette: dusk orange, ash grey, ember red, deep night blue.
  COL: {
    skyDayTop: '#7ec8e3',
    skyDayBot: '#cfeec2',
    skyDuskTop: '#ff9a3c',
    skyDuskBot: '#7a3b5e',
    skyNightTop: '#0a1030',
    skyNightBot: '#1c2a52',
    grassDay: '#5da24a',
    grassDusk: '#6b7a3e',
    grassNight: '#1e3320',
    sand: '#c9a86a',
    stone: '#8d8d94',
    woodDark: '#6b4423',
    woodLight: '#a9743f',
    ember: '#ff7a1a',
    emberHot: '#ffd23c',
    blood: '#e33e2b',
  },
};
