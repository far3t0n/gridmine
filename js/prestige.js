// prestige.js — prestige: кристаллы (t11)
// 1M золота → 1 кристалл: crystals = floor(sqrt(totalGold / 1e6))
// Каждый кристалл: +10% rate. Reset: gold, ресурсы, здания, клетки. Остаётся: кристаллы, деревья.
// t48: Crystal Shop (5 трат) + Ascension (100 кристаллов)
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});

  const PER_CRYSTAL = 1e6; // золото за базовый кристалл

  // Кристаллы, которые можно получить при prestige сейчас
  function calculateCrystals() {
    const total = GM.state.totalGold || 0;
    const bonus = GM.research ? GM.research.mults(GM.state).crystalBonus : 0; // t46: Deep Veins +1
    return Math.max(0, Math.floor(Math.sqrt(total / PER_CRYSTAL)) + bonus);
  }

  // Суммарный множитель rate: ×(1 + 0.1 × crystals)
  function crystalMult() {
    const s = GM.state;
    return 1 + 0.1 * (s.crystals || 0);
  }

  // t28: milestones — достижения по золоту за всё время, +5% gold каждое
  const MILESTONES = [100, 1000, 10000, 100000, 1000000]; // totalGold пороги

  function milestoneMult() {
    const s = GM.state;
    const done = (s.milestones || []).filter(Boolean).length;
    return 1 + 0.05 * done;
  }

  // Проход по порогам: вернуть список новых индексов (вызывается из tick)
  function checkMilestones() {
    const s = GM.state;
    if (!Array.isArray(s.milestones)) s.milestones = MILESTONES.map(() => false);
    const unlocked = [];
    MILESTONES.forEach((t, i) => {
      if (!s.milestones[i] && (s.totalGold || 0) >= t) {
        s.milestones[i] = true;
        unlocked.push(i);
      }
    });
    return unlocked;
  }


  // t29: golden event — 2x gold на 60s, chance 1% за тик
  const GOLDEN_DURATION = 60;
  const GOLDEN_CHANCE = 0.01;

  function goldenTick(dt, rand) {
    const s = GM.state;
    if (s.golden > 0) {
      s.golden = Math.max(0, s.golden - dt);
      return false;
    }
    const roll = (typeof rand === 'function' ? rand : Math.random)();
    const ch = (GM.shop ? GM.shop.goldenChance() : GOLDEN_CHANCE) * (GM.weather ? GM.weather.mults().goldenChance : 1); // t37: luck, t49: night x2
    if (roll < ch) {
      s.golden = GOLDEN_DURATION;
      return true;
    }
    return false;
  }

  function goldenMult() {
    return (GM.state.golden || 0) > 0 ? 2 : 1;
  }

  // Prestige: +кристаллы, сброс прогресса. Остаётся: кристаллы, деревья.
  function prestige() {
    const gain = calculateCrystals();
    if (gain < 1) return { ok: false, err: 'нужно 1M золота за всё время' };
    const s = GM.state;
    s.prestiges = (s.prestiges || 0) + 1; // t36: счётчик для достижений
    s.crystals = (s.crystals || 0) + gain;
    s.gold = 0;
    s.resources = { stone: 0, wood: 0, iron: 0, coal: 0, gold: 0 };
    s.cells = [{ slots: new Array(10).fill(null) }];
    s.captured = 1;
    s.automation = 1;
    s.tools = 0;
    s.toolsOwned = 0;
    s.smithyProgress = 0;
    s.marketAutoProgress = 0;
    // totalGold не сбрасывается — это «за всё время»
    return { ok: true, gain, total: s.crystals };
  }

  // Начислить заработанное золото в totalGold (вызывается из tick)
  function addEarned(amount) {
    const s = GM.state;
    if (!amount || amount <= 0) return;
    s.totalGold = (s.totalGold || 0) + amount;
  }


  // t48: Crystal Shop — 5 трат кристаллов
  const CRYSTAL_SHOP = [
    { id: 'gold10',    name: 'Gold Veins',   icon: '🪙', desc: '+10% gold rate',          cost: 2,  max: 10 },
    { id: 'cell',      name: 'Extra Cell',   icon: '🗺', desc: '+1 клетка (max +5)',       cost: 2,  max: 5 },
    { id: 'auto',      name: 'Auto Discount',icon: '⚙️', desc: 'Automation -25% cost',     cost: 5,  max: 1 },
    { id: 'offline',   name: 'Deep Storage', icon: '📦', desc: 'Offline cap +4h (8→12h)',  cost: 5,  max: 1 },
    { id: 'lucky',     name: 'Lucky Star',   icon: '🍀', desc: '+2% golden event chance',  cost: 10, max: 5 },
  ];

  const cshopById = {};
  for (const it of CRYSTAL_SHOP) cshopById[it.id] = it;

  function cshopLvl(id) {
    const s = GM.state;
    if (!s.crystalShop || typeof s.crystalShop !== 'object') s.crystalShop = {};
    return s.crystalShop[id] || 0;
  }

  function buyCrystal(id) {
    const s = GM.state;
    const it = cshopById[id];
    if (!it) return { ok: false, err: 'нет' };
    if (cshopLvl(id) >= it.max) return { ok: false, err: 'макс' };
    if ((s.crystals || 0) < it.cost) return { ok: false, err: 'мало кристаллов' };
    s.crystals -= it.cost;
    cshopLvl(id);
    s.crystalShop[id] = cshopLvl(id) + 1;
    return { ok: true, lvl: s.crystalShop[id] };
  }

  function crystalMults() {
    return {
      gold: 1 + 0.10 * cshopLvl('gold10'),
      extraCells: cshopLvl('cell'),
      autoCost: 1 - 0.25 * cshopLvl('auto'),
      offlineBonus: 4 * 3600 * cshopLvl('offline'),
      lucky: 0.02 * cshopLvl('lucky'),
    };
  }

  const ASCEND_COST = 100;
  function canAscend() {
    const s = GM.state;
    return !s.ascended && (s.crystals || 0) >= ASCEND_COST;
  }
  function ascend() {
    const s = GM.state;
    if (s.ascended) return { ok: false, err: 'уже ascended' };
    if ((s.crystals || 0) < ASCEND_COST) return { ok: false, err: 'нужно 100 кристаллов' };
    s.crystals = 0;
    s.ascended = true;
    GM.state.cells.forEach((cell) => cell.slots.forEach((slot) => { if (slot) slot.level = GM.MAX_LEVEL; }));
    return { ok: true };
  }

  GM.prestige = {
    PER_CRYSTAL,
    CRYSTAL_SHOP,
    ASCEND_COST,
    cshopLvl,
    buyCrystal,
    crystalMults,
    canAscend,
    ascend,
    MILESTONES,
    checkMilestones,
    GOLDEN_DURATION,
    GOLDEN_CHANCE,
    goldenTick,
    goldenMult,
    milestoneMult,
    calculateCrystals,
    crystalMult,
    prestige,
    addEarned,
  };
})();
