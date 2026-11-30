// Emberfall Keep — input.js
// Keyboard + mouse, in world coordinates. Clicks are reported as world
// points so the main loop can decide: gather, attack, or press a HUD button.
var EK = EK || {};

EK.Input = {
  fresh: function () {
    return {
      up: false,
      down: false,
      left: false,
      right: false,
      mouseX: 0, // canvas pixels
      mouseY: 0,
      mouseDown: false,
      clicked: null, // {x, y} in canvas pixels, consumed by main each frame
      keys: {}, // edge-triggered keys, consumed by main each frame
    };
  },

  attach: function (input, canvas) {
    var keyMap = {
      ArrowUp: 'up',
      KeyW: 'up',
      ArrowDown: 'down',
      KeyS: 'down',
      ArrowLeft: 'left',
      KeyA: 'left',
      ArrowRight: 'right',
      KeyD: 'right',
    };
    window.addEventListener('keydown', function (e) {
      var dir = keyMap[e.code];
      if (dir) {
        input[dir] = true;
        e.preventDefault();
      }
      if (e.code === 'Space') e.preventDefault();
      input.keys[e.code] = true;
    });
    window.addEventListener('keyup', function (e) {
      var dir = keyMap[e.code];
      if (dir) input[dir] = false;
    });
    var track = function (e) {
      var r = canvas.getBoundingClientRect();
      input.mouseX = ((e.clientX - r.left) / r.width) * EK.CFG.W;
      input.mouseY = ((e.clientY - r.top) / r.height) * EK.CFG.H;
    };
    canvas.addEventListener('mousemove', track);
    canvas.addEventListener('mousedown', function (e) {
      track(e);
      input.mouseDown = true;
      input.clicked = { x: input.mouseX, y: input.mouseY };
    });
    window.addEventListener('mouseup', function () {
      input.mouseDown = false;
    });
    canvas.addEventListener('contextmenu', function (e) {
      e.preventDefault();
    });
  },
};
