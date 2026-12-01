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

  // {type, cellIdx, slotIdx} — слоты с активным бонусом (для glow в UI)
  function bonusSlots() {
    const out = [];
    GM.state.cells.forEach((cell, ci) => {
      cell.slots.forEach((slot, si) => {
        if (!slot) return;
        const t = GM.adjacencyBonus(ci, si);
        if (t && t.rate > 0) out.push({ type: slot.type, cellIdx: ci, slotIdx: si, rate: t.rate });
      });
    });
    return out;
  }

  GM.getNeighbors = getNeighbors;
  GM.bonusSlots = bonusSlots;
})();
