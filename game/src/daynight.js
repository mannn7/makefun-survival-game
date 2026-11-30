// Emberfall Keep — daynight.js
// The day/night cycle: the clock that decides what is safe. Day is for
// gathering, night is for defending. Each dawn the night gets darker and
// the wolves get bolder.
var EK = EK || {};

EK.DayNight = {
  // Fresh clock: morning of day 1, full daylight.
  fresh: function () {
    return {
      day: 1,
      phase: 'day', // 'day' | 'dusk' | 'night' | 'dawn'
      t: 0, // seconds into the current phase
      nightSpawned: 0, // wolves spawned this night
      nightTotal: 0, // wolves this night will bring
    };
  },

  // 0 = high noon, 1 = deepest night. Drives sky colour, darkness overlay
  // and how far the player can see.
  darkness: function (dn) {
    var cfg = EK.CFG;
    if (dn.phase === 'day') return 0;
    if (dn.phase === 'dusk') return 0.45 * (dn.t / 8);
    if (dn.phase === 'dawn') return 0.45 * (1 - dn.t / 8);
    return 0.85; // night
  },

  // Fraction of the current phase that has passed (for the dial + time bar).
  phaseFrac: function (dn) {
    var cfg = EK.CFG;
    var len = dn.phase === 'day' ? cfg.DAY_LEN : dn.phase === 'night' ? cfg.NIGHT_LEN : 8;
    return Math.min(1, dn.t / len);
  },

  // Human label for the dial.
  label: function (dn) {
    if (dn.phase === 'day') return 'DAY';
    if (dn.phase === 'dusk') return 'DUSK';
    if (dn.phase === 'night') return 'NIGHT';
    return 'DAWN';
  },

  // How many wolves tonight brings: night 1 sends 3, then +1 each night.
  wolvesTonight: function (day) {
    return 2 + day;
  },

  // Advance the clock; returns events the main loop must act on.
  update: function (dn, dt) {
    var cfg = EK.CFG;
    var events = [];
    dn.t += dt;
    if (dn.phase === 'day' && dn.t >= cfg.DAY_LEN) {
      dn.phase = 'dusk';
      dn.t = 0;
      events.push('dusk');
    } else if (dn.phase === 'dusk' && dn.t >= 8) {
      dn.phase = 'night';
      dn.t = 0;
      dn.nightSpawned = 0;
      dn.nightTotal = EK.DayNight.wolvesTonight(dn.day);
      events.push('night');
    } else if (dn.phase === 'night' && dn.t >= cfg.NIGHT_LEN) {
      dn.phase = 'dawn';
      dn.t = 0;
      events.push('dawn');
    } else if (dn.phase === 'dawn' && dn.t >= 8) {
      dn.day += 1;
      dn.phase = 'day';
      dn.t = 0;
      events.push('day');
    }
    return events;
  },
};
