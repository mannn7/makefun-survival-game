// Emberfall Keep — hud.js
// Every number the player needs, drawn in the same wood-and-iron voice as
// the world: bars, the day/night dial, the five-slot pack, wall and torch.
var EK = EK || {};

EK.Hud = {
  // A rounded bar with a label and "cur/max" text.
  bar: function (ctx, x, y, w, h, frac, fill, label, text) {
    ctx.save();
    ctx.fillStyle = 'rgba(12,10,8,0.72)';
    ctx.beginPath();
    ctx.roundRect(x - 2, y - 2, w + 4, h + 4, 6);
    ctx.fill();
    ctx.fillStyle = '#2a1c10';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 4);
    ctx.fill();
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, Math.max(0, w * Math.min(1, Math.max(0, frac))), h, 4);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + 6, y + h / 2 + 0.5);
    ctx.textAlign = 'right';
    ctx.fillText(text, x + w - 6, y + h / 2 + 0.5);
    ctx.restore();
  },

  // The sun/moon dial: a circle with a rotating marker and the phase name.
  dial: function (ctx, cx, cy, r, dn) {
    ctx.save();
    ctx.fillStyle = 'rgba(12,10,8,0.72)';
    ctx.beginPath();
    ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a9743f';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Sky arc: gold by day, indigo by night.
    var dark = EK.DayNight.darkness(dn);
    ctx.fillStyle = dark > 0.5 ? '#1c2a52' : '#ffd23c';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    // Marker sweeps the dial as the phase passes.
    var frac = EK.DayNight.phaseFrac(dn);
    var ang = -Math.PI / 2 + frac * Math.PI * 2;
    var mx = cx + Math.cos(ang) * (r - 7);
    var my = cy + Math.sin(ang) * (r - 7);
    ctx.fillStyle = dark > 0.5 ? '#ff7a1a' : '#ff9a3c';
    ctx.beginPath();
    ctx.arc(mx, my, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(EK.DayNight.label(dn), cx, cy + r + 7);
    ctx.restore();
  },

  // One inventory slot: icon drawn with canvas shapes + count.
  slot: function (ctx, x, y, s, item, count, hotkey) {
    ctx.save();
    ctx.fillStyle = 'rgba(12,10,8,0.78)';
    ctx.beginPath();
    ctx.roundRect(x, y, s, s, 7);
    ctx.fill();
    ctx.strokeStyle = count > 0 ? '#a9743f' : '#5a4632';
    ctx.lineWidth = 2;
    ctx.stroke();
    var cx = x + s / 2;
    var cy = y + s / 2 - 4;
    if (item === 'wood') {
      ctx.fillStyle = '#a9743f';
      ctx.fillRect(cx - 12, cy - 4, 24, 7);
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(cx - 12, cy + 3, 24, 3);
    } else if (item === 'stone') {
      ctx.fillStyle = '#9a9aa2';
      ctx.beginPath();
      ctx.moveTo(cx - 11, cy + 7);
      ctx.lineTo(cx - 4, cy - 9);
      ctx.lineTo(cx + 10, cy - 5);
      ctx.lineTo(cx + 12, cy + 7);
      ctx.closePath();
      ctx.fill();
    } else if (item === 'berry') {
      ctx.fillStyle = '#c22e5e';
      ctx.beginPath();
      ctx.arc(cx - 6, cy + 3, 6, 0, Math.PI * 2);
      ctx.arc(cx + 6, cy + 3, 6, 0, Math.PI * 2);
      ctx.arc(cx, cy - 5, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5da24a';
      ctx.fillRect(cx - 1, cy - 13, 2, 6);
    } else if (item === 'torch') {
      ctx.fillStyle = '#ff7a1a';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 12);
      ctx.quadraticCurveTo(cx + 8, cy + 2, cx, cy + 8);
      ctx.quadraticCurveTo(cx - 8, cy + 2, cx, cy - 12);
      ctx.fill();
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(cx - 2, cy + 8, 4, 8);
    } else if (item === 'stew') {
      ctx.fillStyle = '#3a3a40';
      ctx.beginPath();
      ctx.arc(cx, cy + 2, 11, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = '#e0702a';
      ctx.beginPath();
      ctx.arc(cx, cy + 1, 8, 0, Math.PI);
      ctx.fill();
    }
    ctx.fillStyle = count > 0 ? '#fff' : '#8a7a68';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(String(count), x + s - 4, y + s - 4);
    if (hotkey) {
      ctx.fillStyle = '#c9a86a';
      ctx.font = 'bold 11px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillText(hotkey, x + 4, y + 13);
    }
    ctx.restore();
  },

  // The full HUD over a playing frame.
  draw: function (ctx, G) {
    var cfg = EK.CFG;
    var p = G.player;
    var W = cfg.W;
    // --- top-left: day + dial + phase ---
    ctx.save();
    ctx.fillStyle = 'rgba(12,10,8,0.72)';
    ctx.beginPath();
    ctx.roundRect(14, 12, 252, 64, 8);
    ctx.fill();
    ctx.fillStyle = '#ffd23c';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('DAY ' + G.dn.day + ' / ' + cfg.TOTAL_NIGHTS, 78, 38);
    ctx.fillStyle = '#e8dcc8';
    ctx.font = '13px Georgia, serif';
    ctx.fillText('Cinder Isle — Emberfall Keep', 78, 58);
    EK.Hud.dial(ctx, 46, 44, 22, G.dn);
    ctx.restore();

    // --- top-right: score + kills ---
    ctx.save();
    ctx.fillStyle = 'rgba(12,10,8,0.72)';
    ctx.beginPath();
    ctx.roundRect(W - 246, 12, 232, 64, 8);
    ctx.fill();
    ctx.fillStyle = '#ffd23c';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText('SCORE ' + G.score, W - 28, 38);
    ctx.fillStyle = '#e8dcc8';
    ctx.font = '13px Georgia, serif';
    ctx.fillText('Wolves slain ' + G.stats.kills + '  •  Nights ' + G.stats.nightsSurvived, W - 28, 58);
    ctx.restore();

    // --- bottom-left: HP + hunger bars ---
    EK.Hud.bar(ctx, 14, cfg.H - 66, 250, 20, p.hp / cfg.PLAYER_MAX_HP, '#c22e2e', 'HP', Math.ceil(p.hp) + '/' + cfg.PLAYER_MAX_HP);
    EK.Hud.bar(ctx, 14, cfg.H - 40, 250, 20, p.hunger / cfg.PLAYER_MAX_HUNGER, '#e0702a', 'HUNGER', Math.ceil(p.hunger) + '/' + cfg.PLAYER_MAX_HUNGER);

    // --- bottom-centre: the five-slot pack ---
    var items = [
      ['wood', p.inv.wood, ''],
      ['stone', p.inv.stone, ''],
      ['berry', p.inv.berry, ''],
      ['torch', Math.ceil(G.torchFuel), '2'],
      ['stew', p.inv.stew, ''],
    ];
    var slot = 54;
    var gap = 8;
    var totalW = items.length * slot + (items.length - 1) * gap;
    var sx = (W - totalW) / 2;
    var sy = cfg.H - slot - 12;
    for (var i = 0; i < items.length; i++) {
      EK.Hud.slot(ctx, sx + i * (slot + gap), sy, slot, items[i][0], items[i][1], items[i][2]);
    }
    ctx.fillStyle = '#e8dcc8';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('WOOD      STONE     BERRY     TORCH     STEW', W / 2, sy - 6);

    // --- bottom-right: wall + torch ---
    var wallMax = cfg.WALL_MAX * 8;
    var wallNow = EK.Enemies.wallTotal(G.world);
    EK.Hud.bar(ctx, W - 264, cfg.H - 66, 250, 20, wallNow / wallMax, '#a9743f', 'WALL', wallNow + '/' + wallMax);
    EK.Hud.bar(ctx, W - 264, cfg.H - 40, 250, 20, G.torchFuel / cfg.TORCH_MAX_FUEL, '#ff7a1a', 'TORCH', Math.ceil(G.torchFuel) + 's');

    // --- message line under the top bar ---
    if (G.message && G.messageT > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, G.messageT);
      ctx.fillStyle = 'rgba(12,10,8,0.75)';
      var mw = ctx.measureText(G.message).width + 28;
      ctx.beginPath();
      ctx.roundRect((W - mw) / 2, 88, mw, 30, 8);
      ctx.fill();
      ctx.fillStyle = '#ffd23c';
      ctx.font = 'bold 15px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(G.message, W / 2, 104);
      ctx.restore();
    }

    // (The controls are on the title screen; the HUD stays clean.)
  },

  // Crafting panel on the right: recipes with their costs, affordable ones lit.
  craftPanel: function (ctx, G) {
    var cfg = EK.CFG;
    var p = G.player;
    var x = cfg.W - 300;
    var y = 96;
    var w = 284;
    var h = 196;
    ctx.save();
    ctx.fillStyle = 'rgba(16,12,8,0.92)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = '#a9743f';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffd23c';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('CRAFT AT THE KEEP  [C]', x + 14, y + 26);
    var keys = ['wall', 'torch', 'stew'];
    var effects = {
      wall: '+15 HP weakest wall',
      torch: '+25s fuel (light = safety)',
      stew: '+30 hunger, +12 HP',
    };
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var r = cfg.RECIPES[k];
      var ry = y + 52 + i * 46;
      var ok = EK.Craft.canAfford(p.inv, k);
      ctx.fillStyle = ok ? 'rgba(255,210,60,0.16)' : 'rgba(255,255,255,0.05)';
      ctx.beginPath();
      ctx.roundRect(x + 10, ry, w - 20, 38, 6);
      ctx.fill();
      ctx.fillStyle = ok ? '#fff' : '#9a8a78';
      ctx.font = 'bold 14px Georgia, serif';
      ctx.fillText('[' + r.key + '] ' + r.name, x + 20, ry + 15);
      ctx.font = '11px Georgia, serif';
      ctx.fillStyle = ok ? '#b8ff9e' : '#c98a6a';
      ctx.fillText(EK.Craft.costText(k) + '  —  ' + effects[k], x + 20, ry + 31);
    }
    ctx.fillStyle = '#e8dcc8';
    ctx.font = '12px Georgia, serif';
    ctx.fillText('Wood is spent three ways — choose what tonight costs.', x + 14, y + h - 12);
    ctx.restore();
  },
};
