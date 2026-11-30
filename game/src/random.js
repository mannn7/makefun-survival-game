// Emberfall Keep — random.js
// Seeded RNG (mulberry32) so a screenshot seed always grows the same island.
var EK = EK || {};

EK.RNG = {
  // Returns a function that yields deterministic pseudo-random numbers in [0, 1).
  make: function (seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  },
  // Integer in [min, max] from a rng function.
  int: function (rng, min, max) {
    return min + Math.floor(rng() * (max - min + 1));
  },
  // Pick one element of an array.
  pick: function (rng, arr) {
    return arr[Math.floor(rng() * arr.length)];
  },
  // Random point inside a ring (minR..maxR) around a centre.
  ringPoint: function (rng, cx, cy, minR, maxR) {
    var ang = rng() * Math.PI * 2;
    var r = minR + rng() * (maxR - minR);
    return { x: cx + Math.cos(ang) * r, y: cy + Math.sin(ang) * r };
  },
};
