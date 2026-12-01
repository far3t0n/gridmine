// automation.js — 4 уровня автоматизации (t05)
// t22: rate — всегда (idle с L1). Automation = множитель: L1 ×1 + клик · L2 ×2 + клик · L3 ×5 · L4 ×10 + конверсия (t06)
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});

  // t22: rate — всегда, automation = множитель (L1 ×1, L2 ×2, L3 ×5, L4 ×10)
  const LEVELS = [
    { id: 1, name: 'Ручной',   rateMult: 1, click: 1, cost: 0 },
    { id: 2, name: 'Полу-авто', rateMult: 2, click: 1, cost: 100 },
    { id: 3, name: 'Авто',     rateMult: 5, click: 0, cost: 500 },
    { id: 4, name: 'Оптимизация', rateMult: 10, click: 0, cost: 2000 },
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
  // t46: Automation II — стоимость -15%
  function costMult() {
    // t48: crystal shop Auto Discount -25%
    const cs = GM.prestige ? GM.prestige.crystalMults().autoCost : 1;
    return (GM.research ? GM.research.mults(GM.state).autoCost : 1) * cs;
  }

  function upgrade() {
    const n = next();
    if (!n) return { ok: false, err: 'макс' };
    const c = Math.ceil(n.cost * costMult());
    if (GM.state.gold < c) return { ok: false, err: 'мало золота' };
    GM.state.gold -= c;
    GM.state.automation = n.id;
    return { ok: true, level: n.id, cost: c };
  }

  GM.automation = {
    LEVELS, level, info, next, rateMult, costMult,
    clickBuilding, upgrade,
  };
})();
