// sound.js — Web Audio blips (Grid Mine, t13 / t31: расширенный sound design)
// Синтез: osc + gain envelope. Без внешних файлов.
(function () {
  'use strict';
  const GM = window.GM;
  let ctx = null;

  // t31: mute-статус живёт в state (persist), fallback на старый localStorage
  function readMuted() {
    try {
      if (GM.state && typeof GM.state.soundMuted === 'boolean') return GM.state.soundMuted;
      if (localStorage.getItem('gm_sound') === '0') return true;
    } catch (e) {}
    return false;
  }

  function ensure() {
    if (readMuted()) return false;
    try {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    } catch (e) { return false; }
  }

  // tone(freq, dur, type, vol) — один тон с экспоненциальным затуханием
  function tone(freq, dur, type, vol, when) {
    const t0 = ctx.currentTime + (when || 0);
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type || 'square';
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.08, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + (dur || 0.12));
    o.connect(g); g.connect(ctx.destination);
    o.start(t0); o.stop(t0 + (dur || 0.12));
  }

  function play(fn) {
    if (!ensure()) return;
    try { fn(ctx); } catch (e) { /* no audio — не роняем игру */ }
  }

  GM.sound = {
    // t31: build — двойной клин (440→660), коротко
    build: function () {
      play((c) => { tone(440, 0.08, 'square', 0.07, 0); tone(660, 0.1, 'square', 0.07, 0.07); });
    },
    // t31: convert — триада (523→659→784), triangle
    convert: function () {
      play((c) => { tone(523, 0.09, 'triangle', 0.07, 0); tone(659, 0.09, 'triangle', 0.07, 0.06); tone(784, 0.14, 'triangle', 0.08, 0.12); });
    },
    // t31: click/collect — короткий 300Hz
    click: function () { play(() => tone(300, 0.05, 'square', 0.05)); },
    // t31: milestone — фанфары (523→659→784→1047), sine
    milestone: function () {
      play((c) => { tone(523, 0.12, 'sine', 0.09, 0); tone(659, 0.12, 'sine', 0.09, 0.1); tone(784, 0.12, 'sine', 0.09, 0.2); tone(1047, 0.3, 'sine', 0.1, 0.3); });
    },
    // t31: golden event — высокий звон (1047→1319), sine
    golden: function () {
      play((c) => { tone(1047, 0.15, 'sine', 0.08, 0); tone(1319, 0.35, 'sine', 0.08, 0.12); });
    },
    // t31: offline reward — мягкий подъём (392→523)
    offline: function () {
      play((c) => { tone(392, 0.14, 'sine', 0.08, 0); tone(523, 0.22, 'sine', 0.08, 0.1); });
    },
    // prestige: 880Hz (legacy)
    prestige: function () { play(() => tone(880, 0.25, 'sine', 0.1)); },
    // t31: mute toggle — persist в GM.state.soundMuted (fallback localStorage)
    setMuted: function (m) {
      try {
        if (GM.state) GM.state.soundMuted = !!m;
        localStorage.setItem('gm_sound', m ? '0' : '1');
      } catch (e) {}
    },
    toggle: function () {
      const m = !readMuted();
      GM.sound.setMuted(m);
      return !m; // возвращает "enabled"
    },
    isEnabled: function () { return !readMuted(); },
    _ensureForTest: ensure,
  };
})();
