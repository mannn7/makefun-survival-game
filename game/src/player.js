// Emberfall Keep — player.js
// Warden Asha: moves, gathers, swings the axe, eats, and carries the five
// things that matter — wood, stone, berries, torch fuel and stew.
var EK = EK || {};

EK.Player = {
  fresh: function () {
    var cfg = EK.CFG;
    return {
      x: cfg.KEEP_X + 60,
      y: cfg.KEEP_Y + 120,
      vx: 0,
      vy: 0,
      dir: 1, // facing: 1 right, -1 left
      hp: cfg.PLAYER_MAX_HP,
      hunger: cfg.PLAYER_MAX_HUNGER,
      inv: { wood: 0, stone: 0, berry: 0, stew: 0 },
      swing: 0, // seconds left on the axe swing animation
      swingCd: 0,
      gather: 0, // seconds of chopping in progress
      gatherTarget: null,
      hurtFlash: 0,
      walk: 0, // walk-cycle phase for the little bob
      moving: false,
    };
  },

  // Move with WASD/arrows; clamp to the island; the keep and the wall ring
  // are solid — the warden walks around them, not through them.
  update: function (p, input, dt) {
    var cfg = EK.CFG;
    var mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    var my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    var len = Math.sqrt(mx * mx + my * my) || 1;
    p.moving = mx !== 0 || my !== 0;
    p.vx = (mx / len) * cfg.PLAYER_SPEED;
    p.vy = (my / len) * cfg.PLAYER_SPEED;
    if (!p.moving) {
      p.vx = 0;
      p.vy = 0;
    } else {
      p.walk += dt * 9;
      if (mx !== 0) p.dir = mx > 0 ? 1 : -1;
    }
    var nx = p.x + p.vx * dt;
    var ny = p.y + p.vy * dt;
    // Island bounds.
    nx = Math.max(40, Math.min(cfg.WORLD_W - 40, nx));
    ny = Math.max(40, Math.min(cfg.WORLD_H - 40, ny));
    // Keep tower is solid.
    var kdx = nx - cfg.KEEP_X;
    var kdy = ny - cfg.KEEP_Y;
    var kd = Math.sqrt(kdx * kdx + kdy * kdy);
    if (kd < 58) {
      nx = cfg.KEEP_X + (kdx / (kd || 1)) * 58;
      ny = cfg.KEEP_Y + (kdy / (kd || 1)) * 58;
    }
    p.x = nx;
    p.y = ny;
    if (p.swing > 0) p.swing -= dt;
    if (p.swingCd > 0) p.swingCd -= dt;
    if (p.hurtFlash > 0) p.hurtFlash -= dt;
    // Hunger always ticks down; starving hurts.
    p.hunger = Math.max(0, p.hunger - cfg.HUNGER_DRAIN * dt);
    if (p.hunger <= 0) p.hp = Math.max(0, p.hp - cfg.STARVE_DPS * dt);
  },

  // One axe swing: hits the nearest wolf in range, else chops the nearest
  // resource node. Returns what happened for feedback text.
  swingAxe: function (G) {
    var p = G.player;
    var cfg = EK.CFG;
    if (p.swingCd > 0) return null;
    p.swingCd = cfg.AXE_SWING;
    p.swing = cfg.AXE_SWING;
    EK.Audio.blip(220, 0.06, 'square', 0.12);
    // Wolves first — defence beats gathering when both are near.
    var wolf = EK.Enemies.nearest(G.wolves, p.x, p.y, cfg.AXE_RANGE + 24);
    if (wolf) {
      wolf.hp -= cfg.AXE_DAMAGE;
      wolf.hitFlash = 0.15;
      wolf.kx = (wolf.x - p.x) / (Math.hypot(wolf.x - p.x, wolf.y - p.y) || 1) * 90;
      wolf.ky = (wolf.y - p.y) / (Math.hypot(wolf.x - p.x, wolf.y - p.y) || 1) * 90;
      G.floaters.push({ x: wolf.x, y: wolf.y - 26, txt: '-' + cfg.AXE_DAMAGE, col: '#ffd23c', t: 0 });
      G.hitstop = 0.06;
      EK.Audio.blip(160, 0.08, 'sawtooth', 0.16);
      if (wolf.hp <= 0) {
        wolf.dead = true;
        G.stats.kills += 1;
        G.score += cfg.SCORE_KILL;
        G.floaters.push({ x: wolf.x, y: wolf.y - 46, txt: 'WOLF SLAIN  +50', col: '#ff7a1a', t: 0 });
        EK.Audio.howl();
      }
      return 'hit';
    }
    var found = EK.World.nearestNode(G.world, p.x, p.y, cfg.GATHER_RANGE);
    if (found) {
      found.node.hp -= 1;
      var gain = found.kind === 'tree' ? 'wood' : found.kind === 'rock' ? 'stone' : 'berry';
      if (found.node.hp <= 0) {
        p.inv[gain] += found.kind === 'bush' ? 2 : 1;
        G.stats.gathered += found.kind === 'bush' ? 2 : 1;
        G.score += cfg.SCORE_GATHER;
        G.floaters.push({ x: found.node.x, y: found.node.y - 30, txt: '+1 ' + gain.toUpperCase(), col: '#b8ff9e', t: 0 });
        EK.Audio.blip(520, 0.09, 'sine', 0.18);
        return 'gathered';
      }
      G.floaters.push({ x: found.node.x, y: found.node.y - 30, txt: 'CHOP ' + found.node.hp, col: '#e8dcc8', t: 0 });
      return 'chop';
    }
    return 'whiff';
  },

  // Eat a stew from the pack: restores hunger and a little HP.
  eatStew: function (G) {
    var p = G.player;
    if (p.inv.stew <= 0) return false;
    p.inv.stew -= 1;
    p.hunger = Math.min(EK.CFG.PLAYER_MAX_HUNGER, p.hunger + 30);
    p.hp = Math.min(EK.CFG.PLAYER_MAX_HP, p.hp + 12);
    G.floaters.push({ x: p.x, y: p.y - 34, txt: '+30 HUNGER  +12 HP', col: '#ffb347', t: 0 });
    EK.Audio.blip(660, 0.12, 'sine', 0.2);
    return true;
  },
};
