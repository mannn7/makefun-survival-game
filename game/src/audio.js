// Emberfall Keep — audio.js
// All sound is synthesized with WebAudio: no audio files, no network.
// Everything is guarded so the game still runs with sound unavailable.
var EK = EK || {};

EK.Audio = {
  ctx: null,
  enabled: true,

  ensure: function () {
    if (this.ctx) return this.ctx;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    } catch (e) {
      this.ctx = null;
    }
    return this.ctx;
  },

  // A short oscillator blip: freq Hz, seconds long, waveform, volume 0..1.
  blip: function (freq, dur, type, vol) {
    if (!this.enabled) return;
    var ctx = this.ensure();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') ctx.resume();
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = type || 'sine';
      o.frequency.value = freq;
      g.gain.setValueAtTime(vol || 0.15, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      o.connect(g);
      g.connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + dur);
    } catch (e) {
      /* sound is decoration, never fatal */
    }
  },

  // A wolf's howl: two falling tones.
  howl: function () {
    if (!this.enabled) return;
    var ctx = this.ensure();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') ctx.resume();
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(520, ctx.currentTime);
      o.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.7);
      g.gain.setValueAtTime(0.07, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.7);
      o.connect(g);
      g.connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + 0.75);
    } catch (e) {
      /* ignore */
    }
  },

  // Nightfall sting: low drum + high shimmer.
  nightfall: function () {
    this.blip(70, 0.5, 'sine', 0.25);
    var self = this;
    setTimeout(function () {
      self.blip(880, 0.4, 'triangle', 0.08);
    }, 180);
  },
};
