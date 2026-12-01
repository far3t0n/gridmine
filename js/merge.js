// merge.js — t52: слияние зданий (два одинаковых L → одно L+1, риск разрушения L4→L5 20%)
// GM.merge: state(s), canMerge(a,b), partnerOf(s,cellIdx,slotIdx), merge(cellIdx,slotA,slotB,rand), mount(), render()
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});

  const MAX_LEVEL = 5;
  const DESTROY_CHANCE = 0.20; // L4→L5: 20% риск — оба пропадают

  // s.merges — счётчик слияний
  function state(s) {
    s = s || GM.state;
    if (!Number.isFinite(s.merges)) s.merges = 0;
    return s;
  }

  // canMerge: одинаковый type, одинаковый level < 5, оба не null, не hub
  function canMerge(a, b) {
    if (!a || !b || a === b) return false;
    if (a.type === 'hub' || b.type === 'hub') return false;
    if (a.type !== b.type) return false;
    if (a.level !== b.level) return false;
    return a.level < MAX_LEVEL;
  }

  // Найти второй слот в той же клетке, подходящий для merge с (cellIdx, slotIdx)
  // возвращает slotIdx или -1
  function partnerOf(s, cellIdx, slotIdx) {
    s = s || GM.state;
    const cell = s.cells[cellIdx];
    if (!cell) return -1;
    const a = cell.slots[slotIdx];
    if (!a) return -1;
    for (let i = 0; i < cell.slots.length; i++) {
      if (i === slotIdx) continue;
      const b = cell.slots[i];
      if (b && canMerge(a, b)) return i;
    }
    return -1;
  }

  // merge: slotA = {type, level+1}, slotB = null.
  // При level 4→5: 20% шанс → оба null (разрушение)
  function merge(cellIdx, slotA, slotB, rand) {
    const s = GM.state;
    const cell = s.cells[cellIdx];
    if (!cell) return { ok: false, err: 'нет клетки' };
    const a = cell.slots[slotA];
    const b = cell.slots[slotB];
    if (!a || !b || slotA === slotB) return { ok: false, err: 'пусто' };
    if (!canMerge(a, b)) return { ok: false, err: 'нельзя слить' };
    var r;
    if (rand && typeof rand === 'function') { r = rand; } else { r = function () { return Math.random(); }; }
    const wasL4 = a.level === 4;
    if (wasL4 && r() < DESTROY_CHANCE) {
      cell.slots[slotA] = null;
      cell.slots[slotB] = null;
      const bld = GM.buildingById ? GM.buildingById[a.type] : null;
      return { ok: true, destroyed: true, type: a.type, name: bld ? bld.name : a.type };
    }
    a.level += 1;
    cell.slots[slotB] = null;
    s.merges = (s.merges || 0) + 1;
    const bld = GM.buildingById ? GM.buildingById[a.type] : null;
    return { ok: true, destroyed: false, type: a.type, name: bld ? bld.name : a.type, level: a.level };
  }

  // UI: панель Merge
  let panelEl, infoEl;
  function render() {
    if (!infoEl) return;
    const s = GM.state;
    infoEl.textContent = 'Слияний: ' + (s.merges || 0) + ' · два одинаковых L → L+1 · L4→L5 риск 20% 💥';
  }

  function mount() {
    if (panelEl) return;
    const p = document.createElement('div');
    p.className = 'panel merge-panel';
    p.dataset.key = 'merge';
    p.innerHTML = '<h2>⚗ Слияние</h2><div class="panel-body"><div class="merge-info" id="merge-info"></div></div>';
    const right = document.querySelector('.layout-right');
    if (right) right.appendChild(p);
    else document.body.appendChild(p);
    panelEl = p;
    infoEl = p.querySelector('#merge-info');
    if (GM.onRender) GM.onRender.add(render);
    render();
  }

  GM.merge = {
    MAX_LEVEL,
    DESTROY_CHANCE,
    state,
    canMerge,
    partnerOf,
    merge,
    mount,
    render,
  };
})();
