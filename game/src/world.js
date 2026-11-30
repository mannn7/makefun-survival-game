// Emberfall Keep — world.js
// The island of Cinder Isle: the keep, its palisade ring, the forest it is
// gathered from, and the ash that never stops falling.
var EK = EK || {};

EK.World = {
  // Builds a fresh island from a seed. Every resource node is placed once,
  // outside the wall ring and inside the island edge.
  generate: function (seed) {
    var cfg = EK.CFG;
    var rng = EK.RNG.make(seed);
    var w = {
      seed: seed,
      trees: [],
      rocks: [],
      bushes: [],
      // 8 palisade segments ringing the keep; each has its own HP.
      wall: [],
      // Falling ash motes (pure decoration, seeded positions).
      ash: [],
      // Driftwood and pebbles scattered for texture.
      decor: [],
    };
    var i, p, tries;
    var keepDist = function (x, y) {
      var dx = x - cfg.KEEP_X;
      var dy = y - cfg.KEEP_Y;
      return Math.sqrt(dx * dx + dy * dy);
    };
    var farFromKeep = function (x, y, min) {
      return keepDist(x, y) > min;
    };
    var scatter = function (list, count, minKeep, kind) {
      tries = 0;
      while (list.length < count && tries < count * 40) {
        tries++;
        p = {
          x: 90 + rng() * (cfg.WORLD_W - 180),
          y: 90 + rng() * (cfg.WORLD_H - 180),
        };
        if (!farFromKeep(p.x, p.y, minKeep)) continue;
        if (kind === 'tree') {
          p.hp = 3; // three chops per tree
          p.size = 26 + rng() * 14;
          p.kind = EK.RNG.pick(rng, ['pine', 'pine', 'ash']);
        } else if (kind === 'rock') {
          p.hp = 3;
          p.size = 20 + rng() * 12;
        } else if (kind === 'bush') {
          p.hp = 2; // two picks per bush
          p.size = 18 + rng() * 8;
          p.berries = 3;
        }
        p.id = list.length;
        list.push(p);
      }
    };
    scatter(w.trees, 46, cfg.WALL_R + 90, 'tree');
    scatter(w.rocks, 22, cfg.WALL_R + 70, 'rock');
    scatter(w.bushes, 18, cfg.WALL_R + 70, 'bush');

    for (i = 0; i < 8; i++) {
      w.wall.push({
        angle: (i / 8) * Math.PI * 2,
        hp: cfg.WALL_MAX,
        max: cfg.WALL_MAX,
      });
    }
    for (i = 0; i < 90; i++) {
      w.ash.push({
        x: rng() * cfg.WORLD_W,
        y: rng() * cfg.WORLD_H,
        s: 1 + rng() * 2.2,
        drift: 6 + rng() * 14,
        fall: 12 + rng() * 26,
      });
    }
    for (i = 0; i < 70; i++) {
      p = EK.RNG.ringPoint(rng, cfg.KEEP_X, cfg.KEEP_Y, 60, 1050);
      w.decor.push({ x: p.x, y: p.y, r: 2 + rng() * 4, kind: rng() < 0.5 ? 'pebble' : 'tuft' });
    }
    return w;
  },

  // Position of a wall segment's centre on the ring.
  wallPos: function (seg) {
    var cfg = EK.CFG;
    return {
      x: cfg.KEEP_X + Math.cos(seg.angle) * cfg.WALL_R,
      y: cfg.KEEP_Y + Math.sin(seg.angle) * cfg.WALL_R,
    };
  },

  // The nearest living resource node within range of a point, or null.
  nearestNode: function (world, x, y, range) {
    var best = null;
    var bestD = range;
    var lists = [world.trees, world.rocks, world.bushes];
    for (var l = 0; l < lists.length; l++) {
      var list = lists[l];
      for (var i = 0; i < list.length; i++) {
        var n = list[i];
        if (n.hp <= 0) continue;
        var dx = n.x - x;
        var dy = n.y - y;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d < bestD) {
          bestD = d;
          best = { node: n, kind: l === 0 ? 'tree' : l === 1 ? 'rock' : 'bush', dist: d };
        }
      }
    }
    return best;
  },

  // How many resource nodes are still alive.
  nodesLeft: function (world) {
    var n = 0;
    var lists = [world.trees, world.rocks, world.bushes];
    for (var l = 0; l < lists.length; l++) {
      for (var i = 0; i < lists[l].length; i++) if (lists[l][i].hp > 0) n++;
    }
    return n;
  },
};
