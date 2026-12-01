// adjacency.js — соседство: бонусы за пары/тройки (t04)
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});

  // 4 соседа (up/down/left/right) в той же клетке, 5×2 grid, slot 0 = hub
  function getNeighbors(cellIdx, slotIdx) {
    const cell = GM.state.cells[cellIdx];
    if (!cell) return [];
    const c = slotIdx % 5, r = Math.floor(slotIdx / 5);
    const out = [];
    if (r > 0) out.push(cell.slots[slotIdx - 5]);
    if (r < 1) out.push(cell.slots[slotIdx + 5]);
    if (c > 0) out.push(cell.slots[slotIdx - 1]);
    if (c < 4) out.push(cell.slots[slotIdx + 1]);
    return out;
  }

  // {type, cellIdx, slotIdx, rate, partner[]} — слоты с активным бонусом (t26: glow в UI)
  // partner: соседние слоты, которые тоже в бонусе (симметричная пара)
  function bonusSlots() {
    const out = [];
    const byKey = {};
    GM.state.cells.forEach((cell, ci) => {
      cell.slots.forEach((slot, si) => {
        if (!slot) return;
        const t = GM.adjacencyBonus(ci, si);
        if (t && (t.rate > 0 || t.convRate > 0)) {
          const e = { type: slot.type, cellIdx: ci, slotIdx: si, rate: t.rate || 0, convRate: t.convRate || 0, partner: [] };
          out.push(e); byKey[ci + ':' + si] = e;
        }
      });
    });
    out.forEach((e) => {
      // соседние слоты той же клетки, где тоже активен бонус
      GM.getNeighbors(e.cellIdx, e.slotIdx).forEach((n) => {
        if (!n) return;
        const cell = GM.state.cells[e.cellIdx];
        const ns = cell.slots.indexOf(n);
        const pk = e.cellIdx + ':' + ns;
        if (byKey[pk]) e.partner.push({ cellIdx: e.cellIdx, slotIdx: ns });
      });
    });
    return out;
  }

  GM.getNeighbors = getNeighbors;
  GM.bonusSlots = bonusSlots;
})();
