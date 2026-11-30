// Emberfall Keep — craft.js
// Crafting at the keep: three recipes, one shared resource. Wood repairs
// the wall, wood feeds the torch, wood cooks the stew — every craft is a
// choice about what tonight will cost you.
var EK = EK || {};

EK.Craft = {
  panelOpen: false,

  // Can the player afford this recipe right now?
  canAfford: function (inv, key) {
    var r = EK.CFG.RECIPES[key];
    if (!r) return false;
    for (var k in r.cost) {
      if ((inv[k] || 0) < r.cost[k]) return false;
    }
    return true;
  },

  // Cost as a short string for the panel, e.g. "2 WOOD".
  costText: function (key) {
    var r = EK.CFG.RECIPES[key];
    var parts = [];
    for (var k in r.cost) parts.push(r.cost[k] + ' ' + k.toUpperCase());
    return parts.join(' + ');
  },

  // Try to craft. Returns a message for the HUD, or null when it cannot.
  tryCraft: function (G, key) {
    var r = EK.CFG.RECIPES[key];
    if (!r) return null;
    var p = G.player;
    if (!EK.Craft.canAfford(p.inv, key)) return 'NEED ' + EK.Craft.costText(key);
    for (var k in r.cost) p.inv[k] -= r.cost[k];
    if (key === 'wall') {
      // Repair the weakest segment first.
      var worst = null;
      for (var i = 0; i < G.world.wall.length; i++) {
        var s = G.world.wall[i];
        if (!worst || s.hp < worst.hp) worst = s;
      }
      worst.hp = Math.min(worst.max, worst.hp + r.wall);
      G.stats.wallRepaired += r.wall;
      G.floaters.push({ x: p.x, y: p.y - 34, txt: 'WALL +' + r.wall, col: '#b8ff9e', t: 0 });
    } else if (key === 'torch') {
      G.torchFuel = Math.min(EK.CFG.TORCH_MAX_FUEL, G.torchFuel + r.fuel);
      G.stats.fuelBurned += 0; // fuel is spent by burning, counted in main
      G.floaters.push({ x: p.x, y: p.y - 34, txt: 'TORCH +' + r.fuel + 's', col: '#ffd23c', t: 0 });
    } else if (key === 'stew') {
      p.inv.stew += 1;
      G.floaters.push({ x: p.x, y: p.y - 34, txt: '+1 EMBER STEW', col: '#ffb347', t: 0 });
    }
    EK.Audio.blip(440, 0.1, 'triangle', 0.2);
    EK.Audio.blip(660, 0.12, 'triangle', 0.18);
    return r.name.toUpperCase() + ' — DONE';
  },
};
