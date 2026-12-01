// prestige.js — prestige: кристаллы (t11)
// 1M золота → 1 кристалл: crystals = floor(sqrt(totalGold / 1e6))
// Каждый кристалл: +10% rate. Reset: gold, ресурсы, здания, клетки. Остаётся: кристаллы, деревья.
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});

  const PER_CRYSTAL = 1e6; // золото за базовый кристалл

  // Кристаллы, которые можно получить при prestige сейчас
  function calculateCrystals() {
    const total = GM.state.totalGold || 0;
    return Math.floor(Math.sqrt(total / PER_CRYSTAL));
  }

  // Суммарный множитель rate: ×(1 + 0.1 × crystals)
  function crystalMult() {
    const s = GM.state;
    return 1 + 0.1 * (s.crystals || 0);
  }

  // Prestige: +кристаллы, сброс прогресса. Остаётся: кристаллы, деревья.
  function prestige() {
    const gain = calculateCrystals();
    if (gain < 1) return { ok: false, err: 'нужно 1M золота за всё время' };
    const s = GM.state;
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

  GM.prestige = {
    PER_CRYSTAL,
    calculateCrystals,
    crystalMult,
    prestige,
    addEarned,
  };
})();
