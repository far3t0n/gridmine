// ruins.js — t56: руины (слоты-кострища, хаос)
// GM.ruins: state(s), tick(dt,s,rand) → {spawned,cleared}, spawn(s,rand), active(s), isRuined(s,cellIdx,slotIdx),
//           tap(s,cellIdx,slotIdx) → {ok,cleared}, clear(s,cellIdx,slotIdx) → reward, mount()
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});

  const CD_MIN = 240;    // 4 min cooldown до первого spawn
  const CD_MAX = 720;    // 12 min
  const DUR_MIN = 90;    // duration руин 90-180s
  const DUR_MAX = 180;
  const SPAWN_CHANCE = 0.005; // 0.5%/tick
  const MAX_ACTIVE = 2;
  const CLEAR_REWARD = 20;    // gold за очистку
  const TAP_BONUS = 5;        // -5s за тап
  const L5_CHANCE_MULT = 0.5; // L5 крепче

  function randRange(a, b, rand) { return a + (rand ? rand : Math.random)() * (b - a); }
  function rng(rand) { return (rand && typeof rand === 'function') ? rand : Math.random; }

  // state: s.ruins = {list:[{cellIdx,slotIdx,until}], cdUntil:ts, cleared:count}
  function state(s) {
    s = s || GM.state;
    if (!s.ruins || typeof s.ruins !== 'object') {
      s.ruins = { list: [], cdUntil: 0, cleared: 0 };
    }
    if (!Array.isArray(s.ruins.list)) s.ruins.list = [];
    const now = Date.now();
    s.ruins.list = s.ruins.list.filter((e) => e && Number.isFinite(e.cellIdx) && Number.isFinite(e.slotIdx) && e.until > now);
    if (!Number.isFinite(s.ruins.cdUntil)) s.ruins.cdUntil = 0;
    if (!Number.isFinite(s.ruins.cleared)) s.ruins.cleared = 0;
    return s.ruins;
  }

  function active(s) {
    s = s || GM.state;
    const st = state(s);
    const now = Date.now();
    return st.list.filter((e) => e.until > now);
  }

  function isRuined(s, cellIdx, slotIdx) {
    s = s || GM.state;
    return active(s).some((e) => e.cellIdx === cellIdx && e.slotIdx === slotIdx);
  }

  // Выбор случайного здания: непустой, не hub, не уже в руинах. L5 шанс ×0.5 (дважды roll).
  function pickBuilding(s, rand) {
    const r = rng(rand);
    const options = [];
    s.cells.forEach((cell, ci) => {
      cell.slots.forEach((slot, si) => {
        if (!slot || si === 0 || slot.type === 'hub') return;
        if (isRuined(s, ci, si)) return;
        const w = (slot.level || 1) >= 5 ? L5_CHANCE_MULT : 1;
        options.push({ cellIdx: ci, slotIdx: si, w });
      });
    });
    if (!options.length) return null;
    const total = options.reduce((a, o) => a + o.w, 0);
    let roll = r() * total;
    for (const o of options) {
      roll -= o.w;
      if (roll <= 0) return { cellIdx: o.cellIdx, slotIdx: o.slotIdx };
    }
    return { cellIdx: options[options.length - 1].cellIdx, slotIdx: options[options.length - 1].slotIdx };
  }

  function spawn(s, rand) {
    s = s || GM.state;
    const st = state(s);
    const now = Date.now();
    if (active(s).length >= MAX_ACTIVE) return null;
    const pick = pickBuilding(s, rand);
    if (!pick) return null;
    const dur = randRange(DUR_MIN, DUR_MAX, rng(rand)) * 1000;
    st.list.push({ cellIdx: pick.cellIdx, slotIdx: pick.slotIdx, until: now + dur });
    return { cellIdx: pick.cellIdx, slotIdx: pick.slotIdx, until: now + dur };
  }

  // tick: cooldown прошёл → 0.5%/tick spawn; expired → авто-очистка (без награды)
  function tick(dt, s, rand) {
    s = s || GM.state;
    if (!s.ruins || typeof s.ruins !== 'object' || !Array.isArray(s.ruins.list)) s.ruins = { list: [], cdUntil: 0, cleared: 0 };
    const st = s.ruins;
    const now = Date.now();
    const r = rng(rand);
    const res = { spawned: null, cleared: 0 };
    const before = st.list.length;
    st.list = st.list.filter((e) => {
      if (e.until > now) return true;
      res.cleared += 1;
      return false;
    });
    if (st.list.length < before) res.clearedAuto = true;
    if (st.list.length < MAX_ACTIVE && st.cdUntil <= now && r() < SPAWN_CHANCE) {
      const sp = spawn(s, r);
      if (sp) {
        st.cdUntil = now + randRange(CD_MIN, CD_MAX, r) * 1000;
        res.spawned = sp;
      }
    }
    return res;
  }

  // clear: вручную (тап) — reward 20 gold (не через state(), т.к. entry может быть уже expired)
  function clear(s, cellIdx, slotIdx, rand) {
    s = s || GM.state;
    if (!s.ruins || !Array.isArray(s.ruins.list)) s.ruins = { list: [], cdUntil: 0, cleared: 0 };
    const st = s.ruins;
    const i = st.list.findIndex((e) => e.cellIdx === cellIdx && e.slotIdx === slotIdx);
    if (i < 0) return { ok: false, err: 'нет руин', reward: 0 };
    st.list.splice(i, 1);
    st.cleared += 1;
    s.gold += CLEAR_REWARD;
    return { ok: true, reward: CLEAR_REWARD };
  }

  // tap по руинному слоту: -5s (min 0 → мгновенная очистка + reward)
  function tap(s, cellIdx, slotIdx, rand) {
    s = s || GM.state;
    const st = state(s);
    const e = st.list.find((x) => x.cellIdx === cellIdx && x.slotIdx === slotIdx);
    if (!e) return { ok: false, err: 'нет руин', cleared: false };
    e.until -= TAP_BONUS * 1000;
    if (e.until <= Date.now()) {
      const r = clear(s, cellIdx, slotIdx, rand);
      return { ok: true, cleared: true, reward: r.reward };
    }
    return { ok: true, cleared: false, left: Math.ceil((e.until - Date.now()) / 1000) };
  }

  function buildingName(s, cellIdx, slotIdx) {
    const cell = s.cells[cellIdx];
    const slot = cell && cell.slots[slotIdx];
    const b = slot && GM.buildingById ? GM.buildingById[slot.type] : null;
    return b ? b.icon + ' ' + b.name : '';
  }

  function fmtCountdown(sec) {
    sec = Math.max(0, Math.ceil(sec));
    if (sec < 60) return sec + 's';
    return Math.floor(sec / 60) + 'm ' + (sec % 60) + 's';
  }

  // UI: badge 💥 в hero (red pulse) + панель «Руины»
  let badge, infoEl, listEl, panelEl;
  function render() {
    if (!badge) return;
    const s = GM.state;
    const st = state(s);
    const now = Date.now();
    const act = active(s);
    if (act.length) {
      const first = act[0];
      badge.textContent = '💥 ' + fmtCountdown((first.until - now) / 1000) + (act.length > 1 ? ' +' + (act.length - 1) : '');
      badge.classList.add('show');
      let html = '';
      act.forEach((e) => {
        html += '<div class="ru-item" data-ci="' + e.cellIdx + '" data-si="' + e.slotIdx + '">' +
          '<span class="ru-name">💥 ' + buildingName(s, e.cellIdx, e.slotIdx) + '</span>' +
          '<span class="ru-timer">' + fmtCountdown((e.until - now) / 1000) + '</span>' +
          '</div>';
      });
      if (listEl) listEl.innerHTML = html;
      if (infoEl) infoEl.textContent = 'Тап по руинам: -' + TAP_BONUS + 's · очистка + ' + CLEAR_REWARD + '🪙 · всего очищено: ' + st.cleared;
      if (panelEl) panelEl.classList.remove('hidden');
    } else {
      badge.classList.remove('show');
      if (listEl) listEl.innerHTML = '';
      if (infoEl) {
        const cd = st.cdUntil > now ? 'сл. обрушение через ~' + fmtCountdown((st.cdUntil - now) / 1000) : 'ожидание…';
        infoEl.textContent = 'Нет руин · ' + cd + ' · всего очищено: ' + st.cleared;
      }
      if (panelEl) panelEl.classList.remove('hidden');
    }
  }

  function onListClick(e) {
    const item = e.target.closest ? e.target.closest('.ru-item') : null;
    if (!item) return;
    e.stopPropagation();
    const ci = parseInt(item.dataset.ci, 10);
    const si = parseInt(item.dataset.si, 10);
    const r = tap(GM.state, ci, si);
    if (r.ok) {
      if (GM.toast) GM.toast(r.cleared ? '💥 Руины очищены! +' + r.reward + '🪙' : '💥 -' + TAP_BONUS + 's (осталось ' + r.left + 's)');
      if (GM.sound) GM.sound.click();
      render();
    }
  }

  function mount() {
    if (badge) return;
    badge = document.createElement('div');
    badge.id = 'ru-badge';
    badge.className = 'ru-badge';
    const hero = document.querySelector('.hero');
    if (hero) hero.appendChild(badge);
    const p = document.createElement('div');
    p.className = 'panel ru-panel';
    p.dataset.key = 'ruins';
    p.innerHTML = '<h2>💥 Руины</h2><div class="panel-body"><div class="ru-list" id="ru-list"></div><div class="ru-info" id="ru-info"></div></div>';
    const right = document.querySelector('.layout-right');
    if (right) right.appendChild(p);
    else document.body.appendChild(p);
    panelEl = p;
    listEl = p.querySelector('#ru-list');
    infoEl = p.querySelector('#ru-info');
    listEl.addEventListener('click', onListClick);
    if (GM.onRender) GM.onRender.add(render);
    render();
  }

  GM.ruins = {
    CD_MIN, CD_MAX, DUR_MIN, DUR_MAX, SPAWN_CHANCE, MAX_ACTIVE, CLEAR_REWARD, TAP_BONUS, L5_CHANCE_MULT,
    state,
    tick,
    spawn,
    active,
    isRuined,
    tap,
    clear,
    buildingName,
    fmtCountdown,
    mount,
  };
})();
