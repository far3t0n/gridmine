// buildings.js — 7 зданий, слоты, build/demolish (Grid Mine)
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});

  const BUILDINGS = [
    { id: 'quarry',     name: 'Quarry',      icon: '⛏', resource: 'stone',  rate: 1,   cost: 10  },
    { id: 'lumber_mill',name: 'Lumber Mill', icon: '🪓', resource: 'wood',   rate: 1,   cost: 10  },
    { id: 'mine',       name: 'Mine',        icon: '⚒', resource: 'iron',   rate: 1,   cost: 25  },
    { id: 'coal_mine',  name: 'Coal Mine',   icon: '🔥', resource: 'coal',   rate: 1,   cost: 25  },
    { id: 'gold_mine',  name: 'Gold Mine',   icon: '🪙', resource: 'gold',   rate: 0.5, cost: 50  },
    { id: 'smithy',     name: 'Smithy',      icon: '🏭', resource: null,     rate: 0,   cost: 100 },
    { id: 'market',     name: 'Market',      icon: '🏪', resource: null,     rate: 0,   cost: 100 },
  ];

  const byId = {};
  for (const b of BUILDINGS) byId[b.id] = b;

  // slot 0 = hub — не трогаем
  function canBuild(cell, slotIdx) {
    return cell.slots[slotIdx] === null && slotIdx !== 0;
  }

  function build(cellIdx, slotIdx, buildingId) {
    const cell = GM.state.cells[cellIdx];
    const b = byId[buildingId];
    if (!cell || !b) return { ok: false, err: 'нет' };
    if (!canBuild(cell, slotIdx)) return { ok: false, err: 'занято' };
    if (GM.state.gold < b.cost) return { ok: false, err: 'мало золота' };
    GM.state.gold -= b.cost;
    cell.slots[slotIdx] = { type: buildingId, level: 1, count: 1 };
    return { ok: true, building: b };
  }

  function demolish(cellIdx, slotIdx) {
    const cell = GM.state.cells[cellIdx];
    if (!cell || slotIdx === 0) return;
    cell.slots[slotIdx] = null;
  }

  // rates: {stone, wood, iron, coal, gold} — соседство/клетки добавятся в t04/t07
  function rates() {
    const r = { stone: 0, wood: 0, iron: 0, coal: 0, gold: 0 };
    for (const cell of GM.state.cells) {
      for (const slot of cell.slots) {
        if (!slot) continue;
        const b = byId[slot.type];
        if (b && b.rate) r[b.resource] += b.rate;
      }
    }
    return r;
  }

  GM.BUILDINGS = BUILDINGS;
  GM.buildingById = byId;
  GM.canBuild = canBuild;
  GM.build = build;
  GM.demolish = demolish;
  GM.rates = rates;
})();
