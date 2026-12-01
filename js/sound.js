// sound.js — Web Audio blips (Grid Mine, t13)
(function () {
  'use strict';
  const GM = window.GM;
  let ctx = null;
  let enabled = true;

  function ensure() {
    if (!enabled) return false;
    try {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    } catch (e) { return false; }
  }

  // playBlip(freq, dur, type, vol)
  function playBlip(freq, dur, type, vol) {
    if (!ensure()) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type || 'square';
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.08, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (dur || 0.12));
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + (dur || 0.12));
  }

  GM.sound = {
    // build: 440Hz
    build: function () { playBlip(440, 0.12, 'square', 0.08); },
    // convert: 550Hz
    convert: function () { playBlip(550, 0.12, 'triangle', 0.08); },
    // prestige: 880Hz
    prestige: function () { playBlip(880, 0.25, 'sine', 0.1); },
    // click/collect: 300Hz
    click: function () { playBlip(300, 0.06, 'square', 0.05); },
    toggle: function () {
      enabled = !enabled;
      try { localStorage.setItem('gm_sound', enabled ? '1' : '0'); } catch (e) {}
      return enabled;
    },
    isEnabled: function () { return enabled; }
  };
  try {
    if (localStorage.getItem('gm_sound') === '0') enabled = false;
  } catch (e) {}
})();
