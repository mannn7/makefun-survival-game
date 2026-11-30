// Emberfall Keep — render.js
// Everything the eye sees: the island, the keep, the torchlight, the wolves
// with ember eyes, the ash in the air, and the night that swallows it all
// except where the fire burns.
var EK = EK || {};

EK.Render = {
  // Sky gradient for the current light: noon blue, dusk orange, night indigo.
  skyColors: function (dark) {
    var c = EK.CFG.COL;
    var lerp = function (a, b, t) {
      var pa = parseInt(a.slice(1), 16);
      var pb = parseInt(b.slice(1), 16);
      var r = Math.round(((pa >> 16) & 255) + (((pb >> 16) & 255) - ((pa >> 16) & 255)) * t);
      var g = Math.round(((pa >> 8) & 255) + (((pb >> 8) & 255) - ((pa >> 8) & 255)) * t);
      var b2 = Math.round((pa & 255) + ((pb & 255) - (pa & 255)) * t);
      return 'rgb(' + r + ',' + g + ',' + b2 + ')';
    };
    if (dark < 0.45) return { top: lerp(c.skyDayTop, c.skyDuskTop, dark / 0.45), bot: lerp(c.skyDayBot, c.skyDuskBot, dark / 0.45) };
    return { top: lerp(c.skyDuskTop, c.skyNightTop, (dark - 0.45) / 0.55), bot: lerp(c.skyDuskBot, c.skyNightBot, (dark - 0.45) / 0.55) };
  },

  // One frame: world in camera space, then HUD in screen space.
  draw: function (ctx, G) {
    var cfg = EK.CFG;
    var W = cfg.W;
    var H = cfg.H;
    var cam = G.camera;
    var dark = EK.DayNight.darkness(G.dn);
    var sky = EK.Render.skyColors(dark);

    // --- sky ---
    var grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, sky.top);
    grad.addColorStop(1, sky.bot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    // Camera shake on hits.
    if (G.shake > 0) {
      ctx.translate((Math.random() - 0.5) * G.shake * 22, (Math.random() - 0.5) * G.shake * 22);
    }
    ctx.translate(-cam.x, -cam.y);

    // --- ground: grass that darkens with the light, sandy shore ring ---
    var ground = dark < 0.45 ? EK.CFG.COL.grassDay : dark < 0.7 ? EK.CFG.COL.grassDusk : EK.CFG.COL.grassNight;
    ctx.fillStyle = ground;
    ctx.beginPath();
    ctx.ellipse(cfg.KEEP_X, cfg.KEEP_Y, cfg.WORLD_W / 2, cfg.WORLD_H / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = EK.CFG.COL.sand;
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.ellipse(cfg.KEEP_X, cfg.KEEP_Y, cfg.WORLD_W / 2 - 8, cfg.WORLD_H / 2 - 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Sea beyond the shore.
    ctx.fillStyle = dark > 0.5 ? '#0c1a3a' : '#3f7ea6';
    ctx.fillRect(cam.x - 40, cam.y - 40, W + 80, H + 80);
    ctx.fillStyle = ground;
    ctx.beginPath();
    ctx.ellipse(cfg.KEEP_X, cfg.KEEP_Y, cfg.WORLD_W / 2, cfg.WORLD_H / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = EK.CFG.COL.sand;
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.ellipse(cfg.KEEP_X, cfg.KEEP_Y, cfg.WORLD_W / 2 - 8, cfg.WORLD_H / 2 - 8, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Pebbles and tufts.
    for (var d = 0; d < G.world.decor.length; d++) {
      var dc = G.world.decor[d];
      if (dc.x < cam.x - 20 || dc.x > cam.x + W + 20 || dc.y < cam.y - 20 || dc.y > cam.y + H + 20) continue;
      ctx.fillStyle = dc.kind === 'pebble' ? 'rgba(140,140,150,0.8)' : 'rgba(40,90,40,0.7)';
      ctx.beginPath();
      ctx.arc(dc.x, dc.y, dc.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // --- sun / moon in the sky (screen-fixed, drawn in world space above) ---
    // (drawn later in screen space; see below)

    // --- resource nodes ---
    EK.Render.drawNodes(ctx, G, cam);

    // --- palisade wall ring ---
    EK.Render.drawWall(ctx, G);

    // --- the keep: stone tower + lighthouse lamp ---
    EK.Render.drawKeep(ctx, G, dark);

    // --- torch brazier beside the keep door ---
    EK.Render.drawTorch(ctx, G, dark);

    // --- wolves ---
    for (var i = 0; i < G.wolves.length; i++) EK.Render.drawWolf(ctx, G.wolves[i], G);

    // --- the warden ---
    EK.Render.drawPlayer(ctx, G);

    // --- floating pickup / damage numbers ---
    ctx.textAlign = 'center';
    for (var f = 0; f < G.floaters.length; f++) {
      var fl = G.floaters[f];
      ctx.globalAlpha = Math.max(0, 1 - fl.t / 1.1);
      ctx.fillStyle = fl.col;
      ctx.font = 'bold 15px Georgia, serif';
      ctx.fillText(fl.txt, fl.x, fl.y - fl.t * 34);
    }
    ctx.globalAlpha = 1;

    // --- falling ash ---
    ctx.fillStyle = 'rgba(220,210,200,0.5)';
    for (var a = 0; a < G.world.ash.length; a++) {
      var ash = G.world.ash[a];
      var ay = (ash.y + G.time * ash.fall) % cfg.WORLD_H;
      var ax = ash.x + Math.sin(G.time * 0.7 + ash.y * 0.01) * 12 + G.time * ash.drift * 0.2;
      ax = ((ax % cfg.WORLD_W) + cfg.WORLD_W) % cfg.WORLD_W;
      if (ax < cam.x - 10 || ax > cam.x + W + 10 || ay < cam.y - 10 || ay > cam.y + H + 10) continue;
      ctx.beginPath();
      ctx.arc(ax, ay, ash.s, 0, Math.PI * 2);
      ctx.fill();
    }

    // --- night darkness, cut by torchlight and the keep lamp ---
    if (dark > 0.05) {
      ctx.fillStyle = 'rgba(6,8,26,' + (dark * 0.82).toFixed(3) + ')';
      ctx.fillRect(cam.x - 20, cam.y - 20, W + 40, H + 40);
      // Torch glow: a hole in the dark — kept softer than before so the
      // warden standing beside it is not washed out.
      var torchR = G.torchFuel > 0 ? cfg.TORCH_LIGHT_R : cfg.TORCH_DIM_R;
      var pulse = 1 + Math.sin(G.time * 3.1) * 0.05;
      var tx = cfg.KEEP_X + 74;
      var ty = cfg.KEEP_Y + 52;
      var tg = ctx.createRadialGradient(tx, ty, 10, tx, ty, torchR * pulse);
      tg.addColorStop(0, 'rgba(255,190,80,0.38)');
      tg.addColorStop(0.6, 'rgba(255,140,40,0.14)');
      tg.addColorStop(1, 'rgba(255,120,20,0)');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.arc(tx, ty, torchR * pulse, 0, Math.PI * 2);
      ctx.fill();
      // Keep lamp glow.
      var lg = ctx.createRadialGradient(cfg.KEEP_X, cfg.KEEP_Y - 96, 8, cfg.KEEP_X, cfg.KEEP_Y - 96, 190);
      lg.addColorStop(0, 'rgba(255,220,120,0.5)');
      lg.addColorStop(1, 'rgba(255,200,90,0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(cfg.KEEP_X, cfg.KEEP_Y - 96, 190, 0, Math.PI * 2);
      ctx.fill();
      // Ember wolves + warden, re-lit on top of the dark so the threat
      // and the hero read first at thumbnail size.
      for (var wi = 0; wi < G.wolves.length; wi++) EK.Render.drawWolfEmbers(ctx, G.wolves[wi], G);
      EK.Render.drawPlayerLight(ctx, G);
      // Floating pickup text, re-drawn on top of the dark.
      ctx.textAlign = 'center';
      for (var fi = 0; fi < G.floaters.length; fi++) {
        var fl2 = G.floaters[fi];
        ctx.globalAlpha = Math.max(0, 1 - fl2.t / 1.1);
        ctx.fillStyle = fl2.col;
        ctx.font = 'bold 15px Georgia, serif';
        ctx.fillText(fl2.txt, fl2.x, fl2.y - fl2.t * 34);
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore();

    // --- sun / moon + clouds, screen space ---
    EK.Render.drawSkyBodies(ctx, G, dark);

    // --- HUD ---
    EK.Hud.draw(ctx, G);
    if (EK.Craft.panelOpen) EK.Hud.craftPanel(ctx, G);

    // --- overlays: title / results ---
    if (G.mode === 'title') EK.Render.drawTitle(ctx, G);
    if (G.mode === 'over') EK.Render.drawResults(ctx, G);
  },

  drawNodes: function (ctx, G, cam) {
    var W = EK.CFG.W;
    var H = EK.CFG.H;
    var drawOne = function (n, kind) {
      if (n.hp <= 0) return;
      if (n.x < cam.x - 60 || n.x > cam.x + W + 60 || n.y < cam.y - 60 || n.y > cam.y + H + 60) return;
      if (kind === 'tree') {
        ctx.fillStyle = '#5a3a1e';
        ctx.fillRect(n.x - 4, n.y - 6, 8, 22);
        ctx.fillStyle = n.kind === 'ash' ? '#7a7a72' : '#2e5d2a';
        ctx.beginPath();
        ctx.moveTo(n.x, n.y - n.size - 8);
        ctx.lineTo(n.x - n.size * 0.62, n.y - 2);
        ctx.lineTo(n.x + n.size * 0.62, n.y - 2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = n.kind === 'ash' ? '#8d8d84' : '#3a7346';
        ctx.beginPath();
        ctx.moveTo(n.x, n.y - n.size - 22);
        ctx.lineTo(n.x - n.size * 0.45, n.y - n.size * 0.4);
        ctx.lineTo(n.x + n.size * 0.45, n.y - n.size * 0.4);
        ctx.closePath();
        ctx.fill();
        // Chop marks: fewer leaves as it is cut down.
        if (n.hp < 3) {
          ctx.fillStyle = '#e8dcc8';
          ctx.font = 'bold 12px Georgia, serif';
          ctx.textAlign = 'center';
          ctx.fillText('✕'.repeat(3 - n.hp), n.x, n.y - n.size - 26);
        }
      } else if (kind === 'rock') {
        ctx.fillStyle = '#8d8d94';
        ctx.beginPath();
        ctx.moveTo(n.x - n.size * 0.7, n.y + 8);
        ctx.lineTo(n.x - n.size * 0.4, n.y - n.size * 0.6);
        ctx.lineTo(n.x + n.size * 0.5, n.y - n.size * 0.7);
        ctx.lineTo(n.x + n.size * 0.7, n.y + 8);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#b9b9c0';
        ctx.beginPath();
        ctx.moveTo(n.x - n.size * 0.4, n.y - n.size * 0.6);
        ctx.lineTo(n.x, n.y - n.size * 0.85);
        ctx.lineTo(n.x + n.size * 0.5, n.y - n.size * 0.7);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = '#2e5d2a';
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#c22e5e';
        for (var b = 0; b < n.berries; b++) {
          var ang = (b / 3) * Math.PI * 2 + 0.5;
          ctx.beginPath();
          ctx.arc(n.x + Math.cos(ang) * n.size * 0.55, n.y + Math.sin(ang) * n.size * 0.45, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };
    var i;
    for (i = 0; i < G.world.trees.length; i++) drawOne(G.world.trees[i], 'tree');
    for (i = 0; i < G.world.rocks.length; i++) drawOne(G.world.rocks[i], 'rock');
    for (i = 0; i < G.world.bushes.length; i++) drawOne(G.world.bushes[i], 'bush');
  },

  drawWall: function (ctx, G) {
    var cfg = EK.CFG;
    // Rope line joining the segments so the ring reads as one palisade.
    ctx.save();
    ctx.strokeStyle = 'rgba(107,68,35,0.75)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cfg.KEEP_X, cfg.KEEP_Y, cfg.WALL_R, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    for (var i = 0; i < G.world.wall.length; i++) {
      var seg = G.world.wall[i];
      var p = EK.World.wallPos(seg);
      var ang = seg.angle;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(ang + Math.PI / 2);
      var frac = seg.hp / seg.max;
      ctx.fillStyle = frac > 0.5 ? '#8a5a2e' : frac > 0.25 ? '#7a4a26' : '#5e3a20';
      if (seg.hp <= 0) ctx.fillStyle = '#3a2a1a';
      // Five stakes per segment.
      for (var s = -2; s <= 2; s++) {
        ctx.fillRect(s * 13 - 5, -20, 10, 40);
        ctx.beginPath();
        ctx.moveTo(s * 13 - 5, -20);
        ctx.lineTo(s * 13 + 5, -20);
        ctx.lineTo(s * 13, -30);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(-30, 12, 60, 6);
      ctx.restore();
      // HP pips above a damaged segment — drawn unrotated so they stay readable.
      if (seg.hp < seg.max && seg.hp > 0) {
        ctx.save();
        ctx.fillStyle = '#ffd23c';
        ctx.font = 'bold 12px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText(Math.ceil(seg.hp) + '/' + seg.max, p.x, p.y - 40);
        ctx.restore();
      }
    }
  },

  drawKeep: function (ctx, G, dark) {
    var cfg = EK.CFG;
    var x = cfg.KEEP_X;
    var y = cfg.KEEP_Y;
    ctx.save();
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(x, y + 26, 52, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    // Stone tower.
    ctx.fillStyle = '#9a9aa2';
    ctx.fillRect(x - 34, y - 84, 68, 104);
    ctx.fillStyle = '#7d7d85';
    ctx.fillRect(x - 34, y - 84, 68, 10);
    ctx.fillRect(x - 34, y - 40, 68, 6);
    ctx.fillRect(x - 34, y + 4, 68, 6);
    // Door.
    ctx.fillStyle = '#3a2412';
    ctx.beginPath();
    ctx.arc(x, y + 20, 12, Math.PI, 0);
    ctx.fillRect(x - 12, y + 20, 24, 8);
    ctx.fill();
    // Lamp room.
    ctx.fillStyle = '#2a2a30';
    ctx.fillRect(x - 26, y - 112, 52, 30);
    var glow = 0.65 + Math.sin(G.time * 2.2) * 0.2;
    ctx.fillStyle = 'rgba(255,210,60,' + glow.toFixed(2) + ')';
    ctx.fillRect(x - 20, y - 108, 40, 22);
    ctx.fillStyle = '#c22e2e';
    ctx.beginPath();
    ctx.moveTo(x - 30, y - 112);
    ctx.lineTo(x + 30, y - 112);
    ctx.lineTo(x, y - 132);
    ctx.closePath();
    ctx.fill();
    // Lamp beam sweeping the dark.
    if (dark > 0.3) {
      var sweep = Math.sin(G.time * 0.5) * 0.9;
      ctx.save();
      ctx.translate(x, y - 97);
      ctx.rotate(sweep);
      var beam = ctx.createLinearGradient(0, 0, 320, 0);
      beam.addColorStop(0, 'rgba(255,220,120,0.35)');
      beam.addColorStop(1, 'rgba(255,220,120,0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(320, -42);
      ctx.lineTo(320, 42);
      ctx.lineTo(0, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  },

  drawTorch: function (ctx, G, dark) {
    var cfg = EK.CFG;
    var x = cfg.KEEP_X + 74;
    var y = cfg.KEEP_Y + 52;
    ctx.save();
    ctx.fillStyle = '#4a4a50';
    ctx.fillRect(x - 4, y - 6, 8, 30);
    ctx.fillStyle = '#2a2a30';
    ctx.beginPath();
    ctx.arc(x, y - 6, 10, 0, Math.PI);
    ctx.fill();
    if (G.torchFuel > 0) {
      var fl = 1 + Math.sin(G.time * 6) * 0.18 + Math.sin(G.time * 11) * 0.1;
      ctx.fillStyle = '#ff7a1a';
      ctx.beginPath();
      ctx.moveTo(x, y - 34 * fl);
      ctx.quadraticCurveTo(x + 12, y - 14, x, y - 4);
      ctx.quadraticCurveTo(x - 12, y - 14, x, y - 34 * fl);
      ctx.fill();
      ctx.fillStyle = '#ffd23c';
      ctx.beginPath();
      ctx.moveTo(x, y - 22 * fl);
      ctx.quadraticCurveTo(x + 6, y - 10, x, y - 4);
      ctx.quadraticCurveTo(x - 6, y - 10, x, y - 22 * fl);
      ctx.fill();
    } else {
      // Cold brazier: a wisp of smoke.
      ctx.fillStyle = 'rgba(200,200,200,0.5)';
      ctx.beginPath();
      ctx.arc(x + Math.sin(G.time) * 3, y - 18, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },

  drawWolf: function (ctx, w, G) {
    ctx.save();
    // Ember glow so a wolf is never lost in the dark — the eyes and the
    // ember back are what you spot first.
    var glow = ctx.createRadialGradient(w.x, w.y, 4, w.x, w.y, 64);
    glow.addColorStop(0, 'rgba(255,122,26,0.4)');
    glow.addColorStop(1, 'rgba(255,122,26,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(w.x, w.y, 64, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(w.x, w.y);
    var lope = Math.sin(w.phase) * 3;
    var dir = w.x < EK.CFG.KEEP_X ? 1 : -1;
    ctx.scale(dir, 1);
    // Body: reddish-brown fur with an ember-red back — light enough to
    // read against the night sky instead of vanishing into it.
    ctx.fillStyle = w.hitFlash > 0 ? '#ffcf8a' : '#4a2c20';
    ctx.beginPath();
    ctx.ellipse(0, lope * 0.4, 26, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = w.hitFlash > 0 ? '#ffb347' : '#7a3d28';
    ctx.beginPath();
    ctx.ellipse(-2, -8 + lope * 0.4, 24, 8, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    // Head + snout + ears.
    ctx.fillStyle = w.hitFlash > 0 ? '#ffcf8a' : '#4a2c20';
    ctx.beginPath();
    ctx.arc(22, -6 + lope * 0.4, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(16, -15 + lope * 0.4);
    ctx.lineTo(20, -24 + lope * 0.4);
    ctx.lineTo(24, -14 + lope * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(30, -6 + lope * 0.4);
    ctx.lineTo(38, -2 + lope * 0.4);
    ctx.lineTo(30, 2 + lope * 0.4);
    ctx.closePath();
    ctx.fill();
    // Tail.
    ctx.beginPath();
    ctx.moveTo(-24, -4 + lope * 0.4);
    ctx.quadraticCurveTo(-36, -12 + lope, -30, 2 + lope * 0.4);
    ctx.lineTo(-22, 2 + lope * 0.4);
    ctx.closePath();
    ctx.fill();
    // Legs.
    ctx.strokeStyle = w.hitFlash > 0 ? '#ffcf8a' : '#4a2c20';
    ctx.lineWidth = 4;
    for (var l = -1; l <= 1; l += 2) {
      ctx.beginPath();
      ctx.moveTo(l * 14, 8);
      ctx.lineTo(l * 14 + Math.sin(w.phase + l) * 5, 20);
      ctx.stroke();
    }
    // Ember eyes — the thing you see first in the dark.
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.arc(25, -9 + lope * 0.4, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23c';
    ctx.beginPath();
    ctx.arc(25, -9 + lope * 0.4, 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // HP bar over a hurt wolf.
    if (w.hp < w.maxHp) {
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(w.x - 20, w.y - 34, 40, 5);
      ctx.fillStyle = '#e33e2b';
      ctx.fillRect(w.x - 20, w.y - 34, 40 * (w.hp / w.maxHp), 5);
      ctx.restore();
    }
  },

  // Ember pass, drawn AFTER the night-darkness overlay so the wolves'
  // rim light and burning eyes punch through the dark instead of being
  // swallowed by it. Same pose math as drawWolf (lope + facing).
  drawWolfEmbers: function (ctx, w, G) {
    var dark = EK.DayNight.darkness(G.dn);
    if (dark <= 0.05) return;
    ctx.save();
    // Ember halo around the body.
    var halo = ctx.createRadialGradient(w.x, w.y, 6, w.x, w.y, 66);
    halo.addColorStop(0, 'rgba(255,130,30,0.5)');
    halo.addColorStop(0.55, 'rgba(255,110,20,0.22)');
    halo.addColorStop(1, 'rgba(255,110,20,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(w.x, w.y, 66, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(w.x, w.y);
    var lope = Math.sin(w.phase) * 3;
    var dir = w.x < EK.CFG.KEEP_X ? 1 : -1;
    ctx.scale(dir, 1);
    // Solid body, re-filled on top of the dark — without this the rim
    // alone reads as a hollow ring, because the base body was dimmed
    // by the darkness overlay.
    ctx.fillStyle = '#8a4a30';
    ctx.beginPath();
    ctx.ellipse(0, lope * 0.4, 26, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b05a30';
    ctx.beginPath();
    ctx.ellipse(-2, -8 + lope * 0.4, 24, 8, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a4a30';
    ctx.beginPath();
    ctx.arc(22, -6 + lope * 0.4, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(16, -15 + lope * 0.4);
    ctx.lineTo(20, -24 + lope * 0.4);
    ctx.lineTo(24, -14 + lope * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(30, -6 + lope * 0.4);
    ctx.lineTo(38, -2 + lope * 0.4);
    ctx.lineTo(30, 2 + lope * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-24, -4 + lope * 0.4);
    ctx.quadraticCurveTo(-36, -12 + lope, -30, 2 + lope * 0.4);
    ctx.lineTo(-22, 2 + lope * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8a4a30';
    ctx.lineWidth = 4;
    for (var l = -1; l <= 1; l += 2) {
      ctx.beginPath();
      ctx.moveTo(l * 14, 8);
      ctx.lineTo(l * 14 + Math.sin(w.phase + l) * 5, 20);
      ctx.stroke();
    }
    // Rim light: a hot edge along the back so the silhouette reads as a
    // wolf even at 768 px wide, plus a thin outline of body and head.
    ctx.strokeStyle = 'rgba(255,170,60,0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(-2, -8 + lope * 0.4, 24, 8, 0, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,150,45,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, lope * 0.4, 26, 13, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(22, -6 + lope * 0.4, 11, 0, Math.PI * 2);
    ctx.stroke();
    // Burning eyes: two glowing dots with halos — the brightest thing on
    // the wolf, visible across the dark at thumbnail size.
    var eyes = [
      { x: 25, y: -9, r: 5.2, c: 2.4 },
      { x: 15, y: -11, r: 3.6, c: 1.7 },
    ];
    for (var e = 0; e < eyes.length; e++) {
      var ex = eyes[e].x;
      var ey = eyes[e].y + lope * 0.4;
      var eg = ctx.createRadialGradient(ex, ey, 0.5, ex, ey, eyes[e].r + 7);
      eg.addColorStop(0, 'rgba(255,190,60,0.95)');
      eg.addColorStop(0.5, 'rgba(255,120,20,0.55)');
      eg.addColorStop(1, 'rgba(255,120,20,0)');
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(ex, ey, eyes[e].r + 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff8c1a';
      ctx.beginPath();
      ctx.arc(ex, ey, eyes[e].r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.arc(ex, ey, eyes[e].c, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },

  // Warden's lantern light + bright outline, drawn AFTER the night
  // darkness so Asha never drowns in the torch glow or the dark.
  // Same bob math as drawPlayer.
  drawPlayerLight: function (ctx, G) {
    var dark = EK.DayNight.darkness(G.dn);
    if (dark <= 0.05) return;
    var p = G.player;
    var bob = p.moving ? Math.sin(p.walk) * 2 : Math.sin(G.time * 2) * 1;
    ctx.save();
    // Small lantern halo: her own pool of light, separate from the torch.
    var halo = ctx.createRadialGradient(p.x, p.y - 6, 4, p.x, p.y - 6, 85);
    halo.addColorStop(0, 'rgba(255,205,110,0.3)');
    halo.addColorStop(1, 'rgba(255,180,70,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(p.x, p.y - 6, 85, 0, Math.PI * 2);
    ctx.fill();
    // Bright cloak outline, on top of the dark.
    ctx.translate(p.x, p.y + bob * 0.4);
    ctx.strokeStyle = 'rgba(255,220,140,0.95)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.quadraticCurveTo(13, -12, 12, 12);
    ctx.lineTo(-12, 12);
    ctx.quadraticCurveTo(-13, -12, 0, -26);
    ctx.stroke();
    // Lantern dot, bright.
    ctx.fillStyle = '#ffe066';
    ctx.beginPath();
    ctx.arc(p.dir * 14, -2, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Name tag, on top of the dark.
    ctx.save();
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(10,6,4,0.9)';
    ctx.strokeText('ASHA', p.x, p.y - 34 + bob * 0.4);
    ctx.fillStyle = '#fff';
    ctx.fillText('ASHA', p.x, p.y - 34 + bob * 0.4);
    ctx.restore();
  },

  drawPlayer: function (ctx, G) {
    var p = G.player;
    var bob = p.moving ? Math.sin(p.walk) * 2 : Math.sin(G.time * 2) * 1;
    ctx.save();
    ctx.translate(p.x, p.y + bob * 0.4);
    if (p.hurtFlash > 0) ctx.globalAlpha = 0.55 + Math.sin(G.time * 30) * 0.25;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 18, 15, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cloak: deep teal, the warden's colour — with a warm bright edge
    // so she reads against the night and the torch glow.
    ctx.fillStyle = '#1f5f5b';
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.quadraticCurveTo(13, -12, 12, 12);
    ctx.lineTo(-12, 12);
    ctx.quadraticCurveTo(-13, -12, 0, -26);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,130,0.9)';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Hood + face.
    ctx.fillStyle = '#174845';
    ctx.beginPath();
    ctx.arc(0, -18, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,130,0.7)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#e8c9a0';
    ctx.beginPath();
    ctx.arc(p.dir * 3, -18, 6, 0, Math.PI * 2);
    ctx.fill();
    // Lantern glow in hand.
    ctx.fillStyle = '#ffd23c';
    ctx.beginPath();
    ctx.arc(p.dir * 14, -2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Axe, raised while swinging.
    var swingA = p.swing > 0 ? -1.2 + (1 - p.swing / EK.CFG.AXE_SWING) * 2.2 : 0.5;
    ctx.save();
    ctx.translate(-p.dir * 10, -8);
    ctx.rotate(p.dir * swingA);
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(p.dir * 18, -6);
    ctx.stroke();
    ctx.fillStyle = '#b9b9c0';
    ctx.beginPath();
    ctx.moveTo(p.dir * 18, -12);
    ctx.lineTo(p.dir * 26, -6);
    ctx.lineTo(p.dir * 18, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.restore();
    // Name tag — dark outline so it stays readable over glow and dark.
    ctx.save();
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(10,6,4,0.85)';
    ctx.strokeText('ASHA', p.x, p.y - 34 + bob * 0.4);
    ctx.fillStyle = '#fff';
    ctx.fillText('ASHA', p.x, p.y - 34 + bob * 0.4);
    ctx.restore();
  },

  drawSkyBodies: function (ctx, G, dark) {
    var W = EK.CFG.W;
    // Sun by day, moon by night, sliding across the top of the screen.
    var frac = EK.DayNight.phaseFrac(G.dn);
    var bx = 90 + frac * (W - 180);
    var by = 66 - Math.sin(frac * Math.PI) * 26;
    if (dark < 0.5) {
      ctx.save();
      ctx.fillStyle = '#ffd23c';
      ctx.beginPath();
      ctx.arc(bx, by, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,210,60,0.7)';
      ctx.lineWidth = 3;
      for (var i = 0; i < 8; i++) {
        var a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(bx + Math.cos(a) * 28, by + Math.sin(a) * 28);
        ctx.lineTo(bx + Math.cos(a) * 36, by + Math.sin(a) * 36);
        ctx.stroke();
      }
      ctx.restore();
    } else {
      ctx.save();
      ctx.fillStyle = '#e8e4d8';
      ctx.beginPath();
      ctx.arc(bx, by, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c9c4b4';
      ctx.beginPath();
      ctx.arc(bx - 5, by - 3, 4, 0, Math.PI * 2);
      ctx.arc(bx + 6, by + 5, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Drifting cloud / ash-cloud bands.
    ctx.save();
    ctx.fillStyle = dark > 0.5 ? 'rgba(40,50,90,0.5)' : 'rgba(255,255,255,0.55)';
    for (var c = 0; c < 3; c++) {
      var cx = ((c * 430 + G.time * 6) % (W + 300)) - 150;
      var cy = 96 + c * 34;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 90, 14, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 50, cy + 6, 60, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },

  drawTitle: function (ctx, G) {
    var cfg = EK.CFG;
    var W = cfg.W;
    var H = cfg.H;
    ctx.save();
    ctx.fillStyle = 'rgba(8,6,20,0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23c';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.fillText('EMBERFALL KEEP', W / 2, 220);
    ctx.fillStyle = '#ff7a1a';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText('7 Nights on Cinder Isle', W / 2, 262);
    ctx.fillStyle = '#e8dcc8';
    ctx.font = '17px Georgia, serif';
    ctx.fillText('Hold the lighthouse. Gather by day — wood, stone, berries.', W / 2, 320);
    ctx.fillText('Craft wall, torch fuel and stew from the same wood. Survive the ember wolves.', W / 2, 346);
    ctx.fillText('Every night is darker, and every night brings more wolves.', W / 2, 372);
    var pulse = 0.7 + Math.sin(G.time * 3) * 0.3;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText('Press ENTER or CLICK to begin', W / 2, 440);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#c9a86a';
    ctx.font = '14px Georgia, serif';
    ctx.fillText('WASD move  •  CLICK chop / attack  •  C craft  •  E eat stew', W / 2, 480);
    ctx.restore();
  },

  drawResults: function (ctx, G) {
    var cfg = EK.CFG;
    var W = cfg.W;
    var H = cfg.H;
    var s = G.stats;
    var won = G.won;
    ctx.save();
    ctx.fillStyle = 'rgba(8,6,20,0.72)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = won ? '#ffd23c' : '#ff7a1a';
    ctx.font = 'bold 46px Georgia, serif';
    ctx.fillText(won ? 'THE LIGHT HOLDS — 7 NIGHTS!' : 'NIGHT ' + G.dn.day + ' — THE KEEP FALLS', W / 2, 130);
    ctx.fillStyle = '#e8dcc8';
    ctx.font = '18px Georgia, serif';
    ctx.fillText(
      won ? 'Warden Asha kept the lamp burning through all seven nights.' : 'The ember wolves overran Cinder Isle — but the lamp will burn again.',
      W / 2,
      168
    );
    // Stats panel: numbers everywhere.
    var px = W / 2 - 290;
    var py = 200;
    var pw = 580;
    var ph = 300;
    ctx.fillStyle = 'rgba(16,12,8,0.92)';
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 12);
    ctx.fill();
    ctx.strokeStyle = '#a9743f';
    ctx.lineWidth = 2;
    ctx.stroke();
    var rows = [
      ['Nights survived', String(s.nightsSurvived) + ' / 7'],
      ['Wolves slain', String(s.kills)],
      ['Resources gathered', String(s.gathered) + '  (wood ' + s.wood + ' • stone ' + s.stone + ' • berry ' + s.berry + ')'],
      ['Wall repaired', '+' + s.wallRepaired + ' HP'],
      ['Torch fuel burned', Math.round(s.fuelBurned) + 's'],
      ['Stews cooked', String(s.stews)],
      ['Days lived', String(G.dn.day)],
      ['FINAL SCORE', String(G.score)],
    ];
    ctx.textAlign = 'left';
    for (var i = 0; i < rows.length; i++) {
      var ry = py + 34 + i * 33;
      var last = i === rows.length - 1;
      ctx.fillStyle = last ? '#ffd23c' : '#e8dcc8';
      ctx.font = (last ? 'bold 20px' : '17px') + ' Georgia, serif';
      ctx.fillText(rows[i][0], px + 26, ry);
      ctx.textAlign = 'right';
      ctx.fillText(rows[i][1], px + pw - 26, ry);
      ctx.textAlign = 'left';
      if (!last) {
        ctx.strokeStyle = 'rgba(169,116,63,0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px + 26, ry + 9);
        ctx.lineTo(px + pw - 26, ry + 9);
        ctx.stroke();
      }
    }
    ctx.fillStyle = '#c9a86a';
    ctx.font = '15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Press R to play again  •  Emberfall Keep — an original game', W / 2, py + ph + 34);
    ctx.restore();
  },
};
