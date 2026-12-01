// automation.js — 4 уровня автоматизации (t05)
// L1: клик = +1, rate 0 · L2: rate 1× + клик · L3: rate 5×, нет клика · L4: + конверсия (t06)
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});

  const LEVELS = [
    { id: 1, name: 'Ручной',   rateMult: 0, click: 1, cost: 0 },
    { id: 2, name: 'Полу-авто', rateMult: 1, click: 1, cost: 100 },
    { id: 3, name: 'Авто',     rateMult: 5, click: 0, cost: 500 },
    { id: 4, name: 'Оптимизация', rateMult: 5, click: 0, cost: 2000 },
  ];

  function level() {
    return GM.state.automation || 1;
  }

  function info() {
    return LEVELS[level() - 1];
  }

  function next() {
    return LEVELS[level()] || null;
  }

  function rateMult() {
    return info().rateMult;
  }

  // Клик по зданию: L1-2 → +1 ресурс, L3+ → 0 (авто)
  function clickBuilding(cellIdx, slotIdx) {
    const slot = GM.state.cells[cellIdx] && GM.state.cells[cellIdx].slots[slotIdx];
    if (!slot) return null;
    const b = GM.buildingById[slot.type];
    if (!b || !b.resource) return null;
    const gain = info().click;
    if (gain > 0) {
      if (b.resource === 'gold') GM.state.gold += gain;
      else GM.state.resources[b.resource] += gain;
    }
    return gain;
  }

  // Upgrade: gold → уровень+1
  function upgrade() {
    const n = next();
    if (!n) return { ok: false, err: 'макс' };
    if (GM.state.gold < n.cost) return { ok: false, err: 'мало золота' };
    GM.state.gold -= n.cost;
    GM.state.automation = n.id;
    return { ok: true, level: n.id };
  }

  GM.automation = {
    LEVELS, level, info, next, rateMult,
    clickBuilding, upgrade,
  };
})();
