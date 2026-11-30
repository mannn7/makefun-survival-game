// Emberfall Keep — main.js
// The game loop and the whole game state. Also owns the deterministic
// screenshot mode: ?shot=night|day|craft|results&seed=7 stages one frozen
// frame so the dossier is byte-identical between runs.
var EK = EK || {};

EK.Main = {
  // Builds the full game state for a seed.
  newGame: function (seed) {
    return {
      seed: seed,
      rng: EK.RNG.make(seed),
      world: EK.World.generate(seed),
      dn: EK.DayNight.fresh(),
      player: EK.Player.fresh(),
      wolves: [],
      camera: {
        x: Math.max(0, Math.min(EK.CFG.WORLD_W - EK.CFG.W, EK.CFG.KEEP_X - EK.CFG.W / 2)),
        y: Math.max(0, Math.min(EK.CFG.WORLD_H - EK.CFG.H, EK.CFG.KEEP_Y - EK.CFG.H / 2)),
      },
      time: 0, // total seconds since the game started (drives animation)
      torchFuel: 45,
      score: 0,
      mode: 'title', // 'title' | 'play' | 'over'
      won: false,
      stats: {
        kills: 0,
        gathered: 0,
        wood: 0,
        stone: 0,
        berry: 0,
        wallRepaired: 0,
        fuelBurned: 0,
        stews: 0,
        nightsSurvived: 0,
      },
      floaters: [], // {x, y, txt, col, t}
      message: '',
      messageT: 0,
      shake: 0,
      hitstop: 0,
      spawnTimer: 0,
      shot: null, // screenshot staging name, or null in live play
    };
  },

  // Camera follows the player, but widens toward the nearest wolf so the
  // danger is on screen before it arrives.
  updateCamera: function (G) {
    var cfg = EK.CFG;
    var tx = G.player.x - cfg.W / 2;
    var ty = G.player.y - cfg.H / 2;
    var wolf = EK.Enemies.nearest(G.wolves, G.player.x, G.player.y, 700);
    if (wolf) {
      tx += (wolf.x - G.player.x) * 0.22;
      ty += (wolf.y - G.player.y) * 0.22;
    }
    tx = Math.max(0, Math.min(cfg.WORLD_W - cfg.W, tx));
    ty = Math.max(0, Math.min(cfg.WORLD_H - cfg.H, ty));
    // Ease toward the target (snappy but not jerky).
    G.camera.x += (tx - G.camera.x) * 0.12;
    G.camera.y += (ty - G.camera.y) * 0.12;
  },

  // One simulation step.
  update: function (G, dt, input) {
    var cfg = EK.CFG;
    var p = G.player;
    if (G.mode !== 'play') return;
    G.time += dt;
    if (G.hitstop > 0) {
      G.hitstop -= dt;
      return;
    }
    if (G.shake > 0) G.shake -= dt;
    if (G.messageT > 0) G.messageT -= dt;

    // Clock.
    var events = EK.DayNight.update(G.dn, dt);
    for (var e = 0; e < events.length; e++) {
      if (events[e] === 'night') {
        G.message = 'NIGHT ' + G.dn.day + ' — THE EMBER WOLVES COME';
        G.messageT = 3;
        EK.Audio.nightfall();
      } else if (events[e] === 'dusk') {
        G.message = 'DUSK — GET BACK TO THE KEEP';
        G.messageT = 2.5;
      } else if (events[e] === 'dawn') {
        G.message = 'DAWN — YOU SURVIVED NIGHT ' + G.dn.day;
        G.messageT = 3;
        G.stats.nightsSurvived += 1;
        G.score += cfg.SCORE_NIGHT;
      } else if (events[e] === 'day') {
        if (G.dn.day > cfg.TOTAL_NIGHTS) {
          G.mode = 'over';
          G.won = true;
          return;
        }
        G.message = 'DAY ' + G.dn.day + ' — GATHER, CRAFT, PREPARE';
        G.messageT = 3;
      }
    }

    // Torch burns while it has fuel.
    if (G.torchFuel > 0) {
      G.torchFuel = Math.max(0, G.torchFuel - dt);
      G.stats.fuelBurned += dt;
      if (G.torchFuel <= 0) {
        G.message = 'THE TORCH IS OUT — FEED IT WOOD [2]';
        G.messageT = 3;
      }
    }

    // Spawn the night's wolves, staggered.
    if (G.dn.phase === 'night' && G.dn.nightSpawned < G.dn.nightTotal) {
      G.spawnTimer += dt;
      if (G.spawnTimer > 2.5) {
        G.spawnTimer = 0;
        EK.Enemies.spawn(G);
        G.dn.nightSpawned += 1;
      }
    }

    EK.Player.update(p, input, dt);
    EK.Enemies.update(G, dt);

    // Floaters age.
    for (var f = G.floaters.length - 1; f >= 0; f--) {
      G.floaters[f].t += dt;
      if (G.floaters[f].t > 1.1) G.floaters.splice(f, 1);
    }

    // Death: HP 0, or every wall segment broken while wolves remain.
    var wallLeft = EK.Enemies.wallTotal(G.world);
    if (p.hp <= 0) {
      G.mode = 'over';
      G.won = false;
    } else if (wallLeft <= 0 && G.dn.phase === 'night' && G.wolves.length > 0) {
      G.mode = 'over';
      G.won = false;
    }
    EK.Main.updateCamera(G);
  },

  // A mouse click in canvas pixels: HUD buttons first, then the world.
  click: function (G, cx, cy) {
    if (G.mode === 'title') {
      G.mode = 'play';
      return;
    }
    if (G.mode === 'over') return;
    var cfg = EK.CFG;
    // Craft panel buttons (right side) when open.
    if (EK.Craft.panelOpen) {
      var px = cfg.W - 300;
      var py = 96;
      var keys = ['wall', 'torch', 'stew'];
      for (var i = 0; i < keys.length; i++) {
        var ry = py + 52 + i * 46;
        if (cx >= px + 10 && cx <= px + 274 && cy >= ry && cy <= ry + 38) {
          var msg = EK.Craft.tryCraft(G, keys[i]);
          if (keys[i] === 'stew' && msg && msg.indexOf('DONE') >= 0) G.stats.stews += 1;
          if (msg) {
            G.message = msg;
            G.messageT = 2;
          }
          return;
        }
      }
    }
    // World click: convert to world coordinates and swing the axe there.
    var wx = cx + G.camera.x;
    var wy = cy + G.camera.y;
    var d = Math.hypot(wx - G.player.x, wy - G.player.y);
    if (d <= cfg.GATHER_RANGE + 30) {
      EK.Player.swingAxe(G);
    } else {
      // Clicking far away just nudges the warden that way (a small hop).
      G.player.x += ((wx - G.player.x) / d) * 6;
      G.player.y += ((wy - G.player.y) / d) * 6;
    }
  },

  // Keyboard edge-triggered keys.
  key: function (G, code, input) {
    if (code === 'Enter') {
      if (G.mode === 'title') G.mode = 'play';
      return;
    }
    if (code === 'KeyR' && G.mode === 'over') {
      var seed = G.seed;
      var fresh = EK.Main.newGame(seed);
      for (var k in fresh) G[k] = fresh[k];
      G.mode = 'play';
      return;
    }
    if (G.mode !== 'play') return;
    if (code === 'KeyC') EK.Craft.panelOpen = !EK.Craft.panelOpen;
    if (code === 'KeyE') EK.Player.eatStew(G);
    if (code === 'Digit1' || code === 'Digit2' || code === 'Digit3') {
      var key = code === 'Digit1' ? 'wall' : code === 'Digit2' ? 'torch' : 'stew';
      var msg = EK.Craft.tryCraft(G, key);
      if (key === 'stew' && msg && msg.indexOf('DONE') >= 0) G.stats.stews += 1;
      if (msg) {
        G.message = msg;
        G.messageT = 2;
      }
    }
    if (code === 'Space') EK.Player.swingAxe(G);
  },

  // --- deterministic screenshot staging ---------------------------------
  // Each shot is a frozen, hand-staged moment: the same seed always draws
  // the same frame, so screenshots (and the dossier) never change.
  stageShot: function (G, shot) {
    var cfg = EK.CFG;
    var p = G.player;
    G.shot = shot;
    G.mode = 'play';
    G.time = 12.4; // fixed animation clock
    if (shot === 'night') {
      // COVER: night defence of the keep — every survival element at once.
      G.dn.phase = 'night';
      G.dn.day = 3;
      G.dn.t = 30;
      p.x = cfg.KEEP_X + 96;
      p.y = cfg.KEEP_Y + 96;
      p.hp = 78;
      p.hunger = 64;
      p.inv = { wood: 12, stone: 8, berry: 5, stew: 1 };
      G.torchFuel = 32;
      G.score = 740;
      G.stats.kills = 5;
      G.stats.nightsSurvived = 2;
      G.stats.gathered = 41;
      G.stats.wood = 24;
      G.stats.stone = 9;
      G.stats.berry = 8;
      // A half-rebuilt wall: some segments fresh, one chewed low.
      for (var i = 0; i < G.world.wall.length; i++) G.world.wall[i].hp = 45;
      G.world.wall[2].hp = 18;
      // Three ember wolves at the edge of the torchlight.
      G.wolves = [];
      var spots = [
        { x: cfg.KEEP_X - 230, y: cfg.KEEP_Y - 110 },
        { x: cfg.KEEP_X + 300, y: cfg.KEEP_Y - 120 },
        { x: cfg.KEEP_X + 210, y: cfg.KEEP_Y + 260 },
      ];
      for (var w = 0; w < spots.length; w++) {
        var wolf = EK.Enemies.spawn(G);
        wolf.x = spots[w].x;
        wolf.y = spots[w].y;
        wolf.phase = w * 1.7;
      }
      G.floaters.push({ x: p.x + 30, y: p.y - 40, txt: '+1 WOOD', col: '#b8ff9e', t: 0.2 });
      G.message = 'NIGHT 3 — HOLD THE KEEP';
      G.messageT = 99;
    } else if (shot === 'day') {
      // Day gathering in the island forest.
      G.dn.phase = 'day';
      G.dn.day = 2;
      G.dn.t = 40;
      p.x = cfg.KEEP_X - 320;
      p.y = cfg.KEEP_Y + 180;
      p.hp = 92;
      p.hunger = 71;
      p.inv = { wood: 9, stone: 4, berry: 6, stew: 0 };
      G.torchFuel = 58;
      G.score = 310;
      G.stats.kills = 1;
      G.stats.nightsSurvived = 1;
      G.stats.gathered = 19;
      for (var j = 0; j < G.world.wall.length; j++) G.world.wall[j].hp = 30;
      G.floaters.push({ x: p.x + 40, y: p.y - 40, txt: '+1 WOOD', col: '#b8ff9e', t: 0.2 });
      G.floaters.push({ x: p.x - 60, y: p.y - 60, txt: '+1 BERRY', col: '#ff9ec4', t: 0.4 });
      G.message = 'DAY 2 — GATHER BEFORE DUSK';
      G.messageT = 99;
    } else if (shot === 'craft') {
      // Crafting panel open at night, wolves closing in behind it.
      G.dn.phase = 'night';
      G.dn.day = 4;
      G.dn.t = 12;
      p.x = cfg.KEEP_X + 40;
      p.y = cfg.KEEP_Y + 130;
      p.hp = 66;
      p.hunger = 48;
      p.inv = { wood: 7, stone: 6, berry: 4, stew: 0 };
      G.torchFuel = 18;
      G.score = 980;
      G.stats.kills = 7;
      G.stats.nightsSurvived = 3;
      for (var k2 = 0; k2 < G.world.wall.length; k2++) G.world.wall[k2].hp = 38;
      G.world.wall[5].hp = 12;
      EK.Craft.panelOpen = true;
      G.wolves = [];
      var spots2 = [
        { x: cfg.KEEP_X - 300, y: cfg.KEEP_Y - 60 },
        { x: cfg.KEEP_X + 330, y: cfg.KEEP_Y + 90 },
      ];
      for (var w2 = 0; w2 < spots2.length; w2++) {
        var wolf2 = EK.Enemies.spawn(G);
        wolf2.x = spots2[w2].x;
        wolf2.y = spots2[w2].y;
        wolf2.phase = w2 * 2.1;
      }
      G.message = 'NIGHT 4 — CRAFT, THEN FIGHT';
      G.messageT = 99;
    } else if (shot === 'results') {
      // End screen after surviving night 3.
      G.dn.phase = 'dawn';
      G.dn.day = 4;
      p.hp = 54;
      p.hunger = 22;
      p.inv = { wood: 3, stone: 2, berry: 1, stew: 0 };
      G.torchFuel = 0;
      G.score = 1290;
      G.stats.kills = 9;
      G.stats.nightsSurvived = 3;
      G.stats.gathered = 58;
      G.stats.wood = 34;
      G.stats.stone = 12;
      G.stats.berry = 12;
      G.stats.wallRepaired = 45;
      G.stats.fuelBurned = 121;
      G.stats.stews = 2;
      for (var k3 = 0; k3 < G.world.wall.length; k3++) G.world.wall[k3].hp = 30;
      G.mode = 'over';
      G.won = false;
    }
    // Camera: frame the keep and the warden, not the empty sea.
    G.camera.x = Math.max(0, Math.min(cfg.WORLD_W - cfg.W, p.x - cfg.W / 2 + 40));
    G.camera.y = Math.max(0, Math.min(cfg.WORLD_H - cfg.H, p.y - cfg.H / 2 + 20));
  },
};

// --- boot ---------------------------------------------------------------
(function () {
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var input = EK.Input.fresh();
  EK.Input.attach(input, canvas);

  var params = new URLSearchParams(window.location.search);
  var seed = parseInt(params.get('seed') || '7', 10) || 7;
  var shot = params.get('shot');
  var G = EK.Main.newGame(seed);
  window.EK_GAME = G; // for debugging in the console

  if (shot) {
    // Deterministic screenshot: stage once, draw once, stay frozen.
    EK.Main.stageShot(G, shot);
    EK.Render.draw(ctx, G);
    document.title = 'Emberfall Keep — shot ' + shot;
    return;
  }

  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    // Edge-triggered keys.
    for (var code in input.keys) {
      if (input.keys[code]) EK.Main.key(G, code, input);
    }
    input.keys = {};
    if (input.clicked) {
      EK.Main.click(G, input.clicked.x, input.clicked.y);
      input.clicked = null;
    }
    EK.Main.update(G, dt, input);
    EK.Render.draw(ctx, G);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
