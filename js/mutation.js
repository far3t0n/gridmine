// mutation.js — t51: мутантные здания (×3 rate 2 min, риск сгорания ×0.5 30s)
// GM.mutation: state(s), tick(dt,s,rand), spawn(s,rand), active(s), burnActive(s), mults(s) {stone,wood,iron,coal,gold}, mount()
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});

  const CD_MIN = 1800;   // 30 min
  const CD_MAX = 5400;   // 90 min
  const ACTIVE = 120;    // 2 min
  const BURN = 30;       // 30 s
  const BURN_CHANCE = 0.10;
  const SPAWN_CHANCE = 0.001; // 0.1%/tick

  function randRange(a, b, rand) { return a + (rand ? rand : Math.random)() * (b - a); }

  // state: s.mutation = {cellIdx, slotIdx, until, burnUntil}, s.mutationCdUntil = ts
  function state(s) {
    s = s || GM.state;
    if (!s.mutation || typeof s.mutation !== 'object') {
      s.mutation = { cellIdx: -1, slotIdx: -1, until: 0, burnUntil: 0 };
    }
    if (!Number.isFinite(s.mutation.cellIdx)) s.mutation.cellIdx = -1;
    if (!Number.isFinite(s.mutation.slotIdx)) s.mutation.slotIdx = -1;
    if (!Number.isFinite(s.mutation.until)) s.mutation.until = 0;
    if (!Number.isFinite(s.mutation.burnUntil)) s.mutation.burnUntil = 0;
    if (!Number.isFinite(s.mutationCdUntil)) s.mutationCdUntil = 0;
    return s.mutation;
  }

  function isActive(s) {
    s = s || GM.state;
    const m = state(s);
    return m.until > Date.now();
  }

  function burnActive(s) {
    s = s || GM.state;
    const m = state(s);
    return m.burnUntil > Date.now();
  }

  // resource mутационного здания (null если пусто)
  function resourceOf(s) {
    s = s || GM.state;
    const m = state(s);
    const cell = s.cells[m.cellIdx];
    const slot = cell && cell.slots[m.slotIdx];
    if (!slot || slot.type === 'hub') return null;
    const b = GM.buildingById ? GM.buildingById[slot.type] : null;
    return b && b.resource ? b.resource : null;
  }

  // mults: rate мут-ресурса ×3 (или ×0.5 при сгорании); t55: cap — если gold rate > 1000/s → ×2
  function mults(s) {
    s = s || GM.state;
    const m = { stone: 1, wood: 1, iron: 1, coal: 1, gold: 1 };
    if (!isActive(s)) return m;
    const r = resourceOf(s);
    if (!r) return m;
    let mx = burnActive(s) ? 0.5 : 3;
    if (mx === 3 && r === 'gold') {
      const base = GM.ratesBase ? GM.ratesBase() : null; // t55: gold rate без мутации (ratesBase)
      if (base && base.gold > 1000) mx = 2;
    }
    m[r] = mx;
    return m;
  }

  function buildingName(s) {
    const r = resourceOf(s);
    if (!r) return '';
    const cell = GM.state.cells[state(s).cellIdx];
    const slot = cell && cell.slots[state(s).slotIdx];
    const b = slot && GM.buildingById ? GM.buildingById[slot.type] : null;
    return b ? b.icon + ' ' + b.name : '';
  }

  // Выбор случайного здания: случайная cell, случайный непустой slot, type != hub
  function pickBuilding(s, rand) {
    var r;
    if (rand && typeof rand === 'function') { r = rand; } else { r = function() { return Math.random(); }; }
    const options = [];
    s.cells.forEach((cell, ci) => {
      cell.slots.forEach((slot, si) => {
        if (!slot || si === 0 || slot.type === 'hub') return;
        options.push({ cellIdx: ci, slotIdx: si });
      });
    });
    if (!options.length) return null;
    return options[Math.floor(r() * options.length)];
  }

  // Spawn: активация мутации (+10% шанс сгорания в момент активации)
  function spawn(s, rand) {
    s = s || GM.state;
    const m = state(s);
    if (isActive(s)) return null;
    const pick = pickBuilding(s, rand);
    if (!pick) return null;
    var r;
    if (rand && typeof rand === 'function') { r = rand; } else { r = function() { return Math.random(); }; }
    m.cellIdx = pick.cellIdx;
    m.slotIdx = pick.slotIdx;
    const now = Date.now();
    m.until = now + ACTIVE * 1000;
    m.burnUntil = r() < BURN_CHANCE ? now + BURN * 1000 : 0;
    return { cellIdx: pick.cellIdx, slotIdx: pick.slotIdx, burned: m.burnUntil > now };
  }

  // tick: cooldown прошёл → spawn chance 0.1%/tick
  function tick(dt, s, rand) {
    s = s || GM.state;
    const m = state(s);
    const now = Date.now();
    if (isActive(s)) return false;
    var r;
    if (rand && typeof rand === 'function') { r = rand; } else { r = function() { return Math.random(); }; }
    if (s.mutationCdUntil > now) return false;
    if (r() < SPAWN_CHANCE) {
      const res = spawn(s, r);
      if (res) {
        s.mutationCdUntil = now + randRange(CD_MIN, CD_MAX, r) * 1000;
        return true;
      }
    }
    return false;
  }

  function fmtCountdown(sec) {
    sec = Math.max(0, Math.ceil(sec));
    if (sec < 60) return sec + 's';
    return Math.floor(sec / 60) + 'm ' + (sec % 60) + 's';
  }

  // UI: badge в hero (🧬 pulse countdown / 🔥 при сгорании), панель Мутация
  let badge, infoEl, panelEl;
  function render() {
    if (!badge) return;
    const s = GM.state;
    const m = state(s);
    const now = Date.now();
    const active = isActive(s);
    const burn = burnActive(s);
    if (active) {
      const left = (m.until - now) / 1000;
      const name = buildingName(s);
      badge.textContent = (burn ? '🔥 MUT ' : '🧬 ') + fmtCountdown(burn ? (m.burnUntil - now) / 1000 : left);
      badge.classList.add('show');
      badge.classList.toggle('burn', burn);
      if (infoEl) infoEl.textContent = (burn ? '🔥 Сгорело! ×0.5 ' : '🧬 ×3 ') + name + ' — ' + fmtCountdown(left);
      if (panelEl) panelEl.classList.remove('hidden');
    } else {
      badge.classList.remove('show', 'burn');
      const cd = s.mutationCdUntil > now ? fmtCountdown((s.mutationCdUntil - now) / 1000) : '—';
      if (infoEl) infoEl.textContent = 'Ожидание… следующая мутация через ~' + cd;
      if (panelEl) panelEl.classList.remove('hidden');
    }
  }

  function mount() {
    if (badge) return;
    badge = document.createElement('div');
    badge.id = 'mut-badge';
    badge.className = 'mut-badge';
    const hero = document.querySelector('.hero');
    if (hero) hero.appendChild(badge);
    const p = document.createElement('div');
    p.className = 'panel mut-panel';
    p.dataset.key = 'mutation';
    p.innerHTML = '<h2>🧬 Мутация</h2><div class="panel-body"><div class="mut-info" id="mut-info"></div></div>';
    const right = document.querySelector('.layout-right');
    if (right) right.appendChild(p);
    else document.body.appendChild(p);
    panelEl = p;
    infoEl = p.querySelector('#mut-info');
    if (GM.onRender) GM.onRender.add(render);
    render();
  }

  GM.mutation = {
    CD_MIN, CD_MAX, ACTIVE, BURN, BURN_CHANCE, SPAWN_CHANCE,
    state,
    tick,
    spawn,
    isActive,
    burnActive,
    resourceOf,
    mults,
    buildingName,
    fmtCountdown,
    mount,
  };
})();
