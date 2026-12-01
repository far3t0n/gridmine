// weather.js — t49: циклы погоды (день/ночь + 4 режима погоды)
// GM.weather: state(s), tick(dt,s,rand), mults(s) {stone,wood,iron,coal,gold,nightGold,goldenChance}
// Ночь: gold -10%, golden event chance ×2. Погода: ☀️/🌧/❄️/🔥 (ресурсные модификаторы).
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});

  const DAY_LENGTH = 600; // 10 мин день/ночь (s)
  const WX_MIN = 300; // 5 min
  const WX_MAX = 900; // 15 min
  const MODES = {
    sunny: { icon: '☀️', name: 'Sunny',    desc: 'neutral' },
    rain:  { icon: '🌧', name: 'Rain',     desc: 'wood +30%, coal -20%' },
    frost: { icon: '❄️', name: 'Frost',    desc: 'stone +20%, wood -30%' },
    heat:  { icon: '🔥', name: 'Heatwave', desc: 'coal +30%, gold +10%' },
  };
  const MODE_IDS = Object.keys(MODES);

  function randRange(a, b, rand) { return a + (rand ? rand : Math.random)() * (b - a); }

  // state: s.weather = {mode, modeUntil, nightUntil, startedAt}
  function state(s) {
    s = s || GM.state;
    if (!s.weather || typeof s.weather !== 'object') {
      s.weather = { mode: 'sunny', modeUntil: 0, nightUntil: 0 };
    }
    if (!MODE_IDS.includes(s.weather.mode)) s.weather.mode = 'sunny';
    if (!Number.isFinite(s.weather.modeUntil)) s.weather.modeUntil = 0;
    if (!Number.isFinite(s.weather.nightUntil)) s.weather.nightUntil = 0;
    return s.weather;
  }

  function isNight(s) {
    const w = state(s);
    return (w.nightUntil || 0) > Date.now();
  }

  // Смена погоды: random mode (может совпасть с текущим), 5-15 min
  function rollWeather(s, rand) {
    const w = state(s);
    var r;
    if (rand && typeof rand === 'function') { r = rand; } else { r = function() { return Math.random(); }; }
    w.mode = MODE_IDS[Math.floor(r() * MODE_IDS.length)];
    w.modeUntil = Date.now() + randRange(WX_MIN, WX_MAX, r) * 1000;
    return w.mode;
  }

  function tick(dt, s, rand) {
    s = s || GM.state;
    const w = state(s);
    const now = Date.now();
    // день/ночь: nightUntil прошёл → день на DAY_LENGTH; day прошёл → ночь
    if (w.nightUntil <= now) {
      w.nightUntil = now + DAY_LENGTH * 1000; // ночь начинается
    } else {
      w.nightUntil = now + DAY_LENGTH * 1000 + DAY_LENGTH * 1000; // день до следующей ночи
    }
    // погода: timer истёк → новая
    if (w.modeUntil <= now) rollWeather(s, rand);
    return isNight(s);
  }

  // mults: {stone, wood, iron, coal, gold, nightGold, goldenChance}
  function mults(s) {
    s = s || GM.state;
    const w = state(s);
    const m = { stone: 1, wood: 1, iron: 1, coal: 1, gold: 1, nightGold: 1, goldenChance: 1 };
    switch (w.mode) {
      case 'rain':  m.wood = 1.3; m.coal = 0.8; break;
      case 'frost': m.stone = 1.2; m.wood = 0.7; break;
      case 'heat':  m.coal = 1.3; m.gold = 1.1; break;
    }
    if (isNight(s)) {
      m.nightGold = 0.9;
      m.goldenChance = 2;
    }
    return m;
  }

  // UI: badge в hero (emoji + 60s countdown до ближайшей смены)
  let badge, infoEl;
  function render() {
    if (!badge) return;
    const s = GM.state;
    const w = state(s);
    const now = Date.now();
    const dWx = Math.max(0, (w.modeUntil - now) / 1000);
    const night = isNight(s);
    const dNight = Math.max(0, (w.nightUntil - now) / 1000);
    const m = MODES[w.mode] || MODES.sunny;
    badge.textContent = (night ? '🌙 ' : '') + m.icon + ' ' + Math.min(60, Math.ceil(Math.min(dWx, dNight))) + 's';
    if (infoEl) infoEl.textContent = m.name + ': ' + m.desc + (night ? ' · 🌙 night: gold -10%, golden ×2' : '');
    document.body.classList.toggle('wx-night', night);
    document.body.classList.toggle('wx-rain', w.mode === 'rain');
    document.body.classList.toggle('wx-frost', w.mode === 'frost');
    document.body.classList.toggle('wx-heat', w.mode === 'heat');
  }

  function mount() {
    if (badge) return;
    badge = document.createElement('div');
    badge.id = 'wx-badge';
    badge.className = 'wx-badge';
    const hero = document.querySelector('.hero');
    if (hero) hero.appendChild(badge);
    const p = document.createElement('div');
    p.className = 'panel wx-panel';
    p.dataset.key = 'weather';
    p.innerHTML = '<h2>🌦 Погода</h2><div class="panel-body"><div class="wx-info" id="wx-info"></div></div>';
    const right = document.querySelector('.layout-right');
    if (right) right.appendChild(p);
    else document.body.appendChild(p);
    infoEl = p.querySelector('#wx-info');
    if (GM.onRender) GM.onRender.add(render);
    render();
  }

  GM.weather = {
    DAY_LENGTH, WX_MIN, WX_MAX, MODES, MODE_IDS,
    state,
    tick,
    mults,
    isNight,
    rollWeather,
    mount,
  };
})();
