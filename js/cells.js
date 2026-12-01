// cells.js — расширение 2-10 клеток, бонусы, дебафф масштаба (t07)
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});

  // idx 0 = старт (хаб). Цены и бонусы за захват (idx 1..9 = клетки 2..10).
  const CELL_DEFS = [
    { idx: 1, cost: 500,  bonus: 1.10 },
    { idx: 2, cost: 2000, bonus: 1.25 },
    { idx: 3, cost: 5000, bonus: 1.50 },
    { idx: 4, cost: 10000, bonus: 2.00 },
    { idx: 5, cost: 25000, bonus: 3.00 },
    { idx: 6, cost: 50000, bonus: 3.00 },
    { idx: 7, cost: 75000, bonus: 3.00 },
    { idx: 8, cost: 100000, bonus: 3.00 },
    { idx: 9, cost: 200000, bonus: 3.00 },
  ];

  function cellCount() {
    const n = GM.state.captured;
    return (typeof n === 'number' && n >= 1) ? n : 1;
  }

  // Множитель rate всех клеток: произведение бонусов захваченных
  function cellMult() {
    let m = 1;
    for (const d of CELL_DEFS) {
      if (d.idx < cellCount()) m *= d.bonus;
    }
    return m;
  }

  // Дебафф масштаба: 5+ клеток -5%, 8+ -15%, 10 -25%
  function scaleDebuff() {
    const n = cellCount();
    if (n >= 10) return 0.75;
    if (n >= 8) return 0.85;
    if (n >= 5) return 0.95;
    return 1;
  }

  function nextCell() {
    return CELL_DEFS.find((d) => d.idx === cellCount()) || null;
  }

  function buyCell() {
    const s = GM.state;
    const d = nextCell();
    if (!d) return { ok: false, err: 'максимум клеток' };
    if (s.gold < d.cost) return { ok: false, err: 'мало золота: нужно ' + d.cost };
    s.gold -= d.cost;
    s.captured += 1;
    return { ok: true, idx: d.idx, bonus: d.bonus };
  }

  // Нормализовать: captured число, cells[0] существует
  function ensureCells() {
    const s = GM.state;
    if (typeof s.captured !== 'number' || s.captured < 1) s.captured = 1;
    if (!Array.isArray(s.cells) || s.cells.length === 0) {
      s.cells = [{ slots: new Array(10).fill(null) }];
    }
    if (!s.cells[0].slots) s.cells[0].slots = new Array(10).fill(null);
  }

  GM.CELL_DEFS = CELL_DEFS;
  GM.cellCount = cellCount;
  GM.cellMult = cellMult;
  GM.scaleDebuff = scaleDebuff;
  GM.nextCell = nextCell;
  GM.buyCell = buyCell;
  GM.ensureCells = ensureCells;
})();
