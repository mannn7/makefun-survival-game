// Emberfall Keep — enemies.js
// Ember wolves: they come out of the dark at night, circle the torchlight,
// and chew through the palisade — or the warden — to get at the keep.
var EK = EK || {};

EK.Enemies = {
  // Spawn one wolf at the island edge, aimed at the keep.
  spawn: function (G) {
    var cfg = EK.CFG;
    var rng = G.rng;
    var ang = rng() * Math.PI * 2;
    var night = G.dn.day;
    var wolf = {
      x: cfg.KEEP_X + Math.cos(ang) * 950,
      y: cfg.KEEP_Y + Math.sin(ang) * 700,
      hp: cfg.WOLF_BASE_HP + cfg.WOLF_HP_PER_NIGHT * (night - 1),
      maxHp: cfg.WOLF_BASE_HP + cfg.WOLF_HP_PER_NIGHT * (night - 1),
      speed: cfg.WOLF_BASE_SPEED + cfg.WOLF_SPEED_PER_NIGHT * (night - 1) + rng() * 12,
      atkCd: 0,
      hitFlash: 0,
      kx: 0, // knockback velocity
      ky: 0,
      targetWall: null,
      phase: rng() * Math.PI * 2, // lope-cycle phase
      dead: false,
    };
    G.wolves.push(wolf);
    return wolf;
  },

  nearest: function (wolves, x, y, range) {
    var best = null;
    var bestD = range;
    for (var i = 0; i < wolves.length; i++) {
      var w = wolves[i];
      if (w.dead) continue;
      var d = Math.hypot(w.x - x, w.y - y);
      if (d < bestD) {
        bestD = d;
        best = w;
      }
    }
    return best;
  },

  // Wolves hunt in two modes: outside the torchlight they run at the wall
  // ring; once the warden is close they turn on her instead.
  update: function (G, dt) {
    var cfg = EK.CFG;
    var p = G.player;
    for (var i = 0; i < G.wolves.length; i++) {
      var w = G.wolves[i];
      if (w.dead) continue;
      if (w.atkCd > 0) w.atkCd -= dt;
      if (w.hitFlash > 0) w.hitFlash -= dt;
      w.phase += dt * 7;
      // Knockback decays.
      w.x += w.kx * dt;
      w.y += w.ky * dt;
      w.kx *= 0.86;
      w.ky *= 0.86;
      var dPlayer = Math.hypot(p.x - w.x, p.y - w.y);
      var dKeep = Math.hypot(cfg.KEEP_X - w.x, cfg.KEEP_Y - w.y);
      var tx, ty;
      if (dPlayer < 150) {
        tx = p.x;
        ty = p.y;
      } else {
        // Head for the nearest wall segment.
        var seg = null;
        var segD = 1e9;
        for (var s = 0; s < G.world.wall.length; s++) {
          var wp = EK.World.wallPos(G.world.wall[s]);
          var dd = Math.hypot(wp.x - w.x, wp.y - w.y);
          if (dd < segD) {
            segD = dd;
            seg = G.world.wall[s];
          }
        }
        w.targetWall = seg;
        var wp2 = EK.World.wallPos(seg);
        tx = wp2.x;
        ty = wp2.y;
      }
      var dx = tx - w.x;
      var dy = ty - w.y;
      var d = Math.hypot(dx, dy) || 1;
      var stop = dPlayer < 150 ? cfg.PLAYER_R + cfg.WOLF_R + 2 : 46;
      if (d > stop) {
        w.x += (dx / d) * w.speed * dt;
        w.y += (dy / d) * w.speed * dt;
      } else if (w.atkCd <= 0) {
        // In range: bite.
        w.atkCd = cfg.WOLF_ATTACK_CD;
        if (dPlayer < 150 && dPlayer <= cfg.PLAYER_R + cfg.WOLF_R + 6) {
          p.hp = Math.max(0, p.hp - cfg.WOLF_DMG_PLAYER);
          p.hurtFlash = 0.35;
          G.floaters.push({ x: p.x, y: p.y - 34, txt: '-' + cfg.WOLF_DMG_PLAYER + ' HP', col: '#ff5a4a', t: 0 });
          G.shake = 0.25;
          EK.Audio.blip(90, 0.15, 'sawtooth', 0.22);
        } else if (w.targetWall && w.targetWall.hp > 0) {
          w.targetWall.hp = Math.max(0, w.targetWall.hp - cfg.WOLF_DMG_WALL);
          G.floaters.push({ x: tx, y: ty - 24, txt: 'WALL -' + cfg.WOLF_DMG_WALL, col: '#ffb347', t: 0 });
          EK.Audio.blip(120, 0.1, 'square', 0.14);
        }
      }
      // A wolf inside the lit circle while the torch burns bright is slowed
      // — the light is the only safe ground after dark.
      if (G.torchFuel > 0 && dKeep < cfg.TORCH_LIGHT_R) {
        w.x -= (dx / d) * w.speed * dt * 0.35;
        w.y -= (dy / d) * w.speed * dt * 0.35;
      }
    }
    // Remove the dead.
    G.wolves = G.wolves.filter(function (w) {
      return !w.dead;
    });
  },

  // Total wall HP across the ring (for the HUD).
  wallTotal: function (world) {
    var t = 0;
    for (var i = 0; i < world.wall.length; i++) t += world.wall[i].hp;
    return t;
  },
};
