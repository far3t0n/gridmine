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

  // t27: уникальные бонусы клеток (idx 1..9 = клетки 2..10). Cell 1 = хаб, без бонуса.
  const CELL_BONUSES = [
    { idx: 1, res: 'gold',  val: 1.5,  label: '+50% gold' },
    { idx: 2, res: 'stone', val: 1.5,  label: '+50% stone' },
    { idx: 3, res: 'wood',  val: 1.5,  label: '+50% wood' },
    { idx: 4, res: 'iron',  val: 1.5,  label: '+50% iron' },
    { idx: 5, res: 'coal',  val: 1.5,  label: '+50% coal' },
    { idx: 6, res: 'slots', val: 1,    label: '+1 слот' },
    { idx: 7, res: 'all',   val: 1.10, label: '+10% all' },
    { idx: 8, res: 'gold',  val: 1.25, label: '+25% gold' },
    { idx: 9, res: 'all',   val: 1.15, label: '+15% all' },
  ];

  function cellBonusAt(idx) {
    return CELL_BONUSES.find((b) => b.idx === idx) || null;
  }

  function cellResMult(res) {
    let m = 1;
    for (const b of CELL_BONUSES) {
      if (b.idx < cellCount() && (b.res === res || b.res === 'all')) m *= b.val;
    }
    return m;
  }

  // t27: +1 слот у клетки с бонусом 'slots'
  function cellSlotCap(ci) {
    let cap = 10;
    const b = cellBonusAt(ci);
    if (b && b.res === 'slots') cap += b.val;
    return cap;
  }

  function cellCount() {
    const n = GM.state.captured;
    return (typeof n === 'number' && n >= 1) ? n : 1;
  }

  // Множитель rate всех клеток: произведение бонусов захваченных
  function cellMult() {
    let m = 1;
    const n = cellCount();
    for (const d of CELL_DEFS) {
      if (d.idx < n) m *= d.bonus; // t48: synthetic cells 11-15 без бонуса
    }
    return m;
  }

  // Дебафф масштаба: 5+ клеток -5%, 8+ -15%, 10 -25%
  function scaleDebuff() {
    const n = cellCount();
    let d = 1;
    if (n >= 10) d = 0.75;
    else if (n >= 8) d = 0.85;
    else if (n >= 5) d = 0.95;
    // t10 f4: Управление — дебафф -50%
    const dm = GM.trees ? GM.trees.debuffMult() : 1;
    return 1 - (1 - d) * dm;
  }

  function nextCell() {
    // t48: crystal shop Extra Cell — max +5 сверх 10
    const extra = GM.prestige ? GM.prestige.crystalMults().extraCells : 0;
    const max = 10 + (extra >= 1 ? 5 : 0); // t48: Extra Cell разовый → +5 клеток
    const idx = cellCount();
    if (idx >= max) return null;
    return CELL_DEFS.find((d) => d.idx === idx) || { idx: idx, cost: 400000, bonus: 1.0 };
  }

  // t10 f5: Империя — цена клеток ×0.5
  function cellCost() {
    const d = nextCell();
    if (!d) return null;
    const cm = (GM.trees ? GM.trees.cellCostMult() : 1) * (GM.crafting ? GM.crafting.cellCostMult() : 1); // t44: crate -20%
    return Math.ceil(d.cost * cm);
  }

  function buyCell() {
    const s = GM.state;
    const d = nextCell();
    if (!d) return { ok: false, err: 'максимум клеток' };
    if (d.idx >= 10) { // t48: синтетическая клетка (crystal shop)
      if (s.gold < d.cost) return { ok: false, err: 'мало золота: нужно ' + d.cost };
      s.gold -= d.cost;
      s.captured += 1;
      while (s.cells.length < s.captured) s.cells.push({ slots: new Array(10).fill(null) });
      return { ok: true, idx: d.idx, bonus: d.bonus, cellBonus: null };
    }
    const cost = cellCost();
    if (s.gold < cost) return { ok: false, err: 'мало золота: нужно ' + cost };
    s.gold -= cost;
    s.captured += 1;
    // t27: бонус 'slots' — расширяем слоты новой клетки
    const nb = cellBonusAt(s.captured - 1);
    if (nb && nb.res === 'slots') {
      if (!Array.isArray(GM.state.cells) || GM.state.cells.length < s.captured) {
        GM.state.cells = GM.state.cells || [];
        while (GM.state.cells.length < s.captured) GM.state.cells.push({ slots: new Array(10).fill(null) });
      }
      GM.state.cells[s.captured - 1].slots = new Array(cellSlotCap(s.captured - 1)).fill(null);
    }
    return { ok: true, idx: d.idx, bonus: d.bonus, cellBonus: nb };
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
  GM.CELL_BONUSES = CELL_BONUSES;
  GM.cellBonusAt = cellBonusAt;
  GM.cellResMult = cellResMult;
  GM.cellSlotCap = cellSlotCap;
  GM.cellCount = cellCount;
  GM.cellMult = cellMult;
  GM.scaleDebuff = scaleDebuff;
  GM.nextCell = nextCell;
  GM.cellCost = cellCost;
  GM.buyCell = buyCell;
  GM.ensureCells = ensureCells;
})();
