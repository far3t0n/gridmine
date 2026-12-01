// conversion.js — конверсия: Smithy + Market + инструменты (t06)
// Smithy: 5 железа + 5 угля → 1 инструмент (авто, 1/10с × convRate)
// Market: 10 камня → 5 золота, 10 дерева → 5 золота, 5 железа → 10 золота, 3 угля → 10 золота
// Инструменты: +25% / +50% / ×2 rate
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});

  // Рецепты Market: {id, in, out, n}
  const MARKET_RECIPES = [
    { id: 'stone_to_gold', in: 'stone', n: 10, out: 'gold', v: 5,  name: '10 камень → 5 золота' },
    { id: 'wood_to_gold',  in: 'wood',  n: 10, out: 'gold', v: 5,  name: '10 дерева → 5 золота' },
    { id: 'iron_to_gold',  in: 'iron',  n: 5,  out: 'gold', v: 10, name: '5 железа → 10 золота' },
    { id: 'coal_to_gold',  in: 'coal',  n: 3,  out: 'gold', v: 10, name: '3 угля → 10 золота' },
  ];

  const TOOL_LEVELS = [
    { id: 1, name: 'Базовые инструменты',  bonus: 0.25, cost: 500 },
    { id: 2, name: 'Железные инструменты', bonus: 0.5,  cost: 2000 },
    { id: 3, name: 'Стальные инструменты', bonus: 1.0,  cost: 10000 }, // ×2
  ];

  function smithyCount() {
    let n = 0;
    GM.state.cells.forEach((cell) => cell.slots.forEach((s) => { if (s && s.type === 'smithy') n++; }));
    return n;
  }

  function marketCount() {
    let n = 0;
    GM.state.cells.forEach((cell) => cell.slots.forEach((s) => { if (s && s.type === 'market') n++; }));
    return n;
  }

  // Smithy tick: 1/10с × convRate × smithyCount → 1 инструмент
  // progress: 0..1, 1 = готов инструмент
  function smithyTick(dt) {
    const s = GM.state;
    if (s.smithyProgress === undefined) s.smithyProgress = 0;
    const n = smithyCount();
    if (n === 0) return 0;
    const treeM = GM.trees && GM.trees.treeOwned('i1') ? 2 : 1; // t09: Конверсия — Smithy ×2
    let made = 0;
    let p = s.smithyProgress + (dt / 10) * (GM.convRate ? GM.convRate() : 1) * n * treeM;
    while (p >= 1) {
      if (s.resources.iron >= 5 && s.resources.coal >= 5) {
        s.resources.iron -= 5;
        s.resources.coal -= 5;
        s.tools = (s.tools || 0) + 1;
        made++;
      } else {
        p = 1; // нет ресурсов — ждём на максимуме
        break;
      }
      p -= 1;
    }
    s.smithyProgress = p;
    return made;
  }

  // Market: ручной рецепт. count — сколько раз применить (1 или asMany)
  // Ручной обмен всегда работает. Market = ×2 скорость (i2 tree).
  function marketConvert(recipeId, count) {
    const s = GM.state;
    const r = MARKET_RECIPES.find((x) => x.id === recipeId);
    if (!r) return { ok: false, err: 'нет рецепта' };
    const mk = marketCount();
    const treeM = GM.trees && GM.trees.treeOwned('i2') ? 2 : 1;
    const convM = GM.research ? GM.research.mults(GM.state).conv : 1; // t46: Trade Routes +10% output
    // Ручной: 1x. Market: 2x. Tree i2: 2x.
    const mult = (mk > 0 ? 2 : 1) * treeM;
    let done = 0;
    for (let i = 0; i < count; i++) {
      if (s.resources[r.in] < r.n * mult) break;
      s.resources[r.in] -= r.n * mult;
      s.resources[r.out] += r.v * mult * convM;
      done++;
    }
    return { ok: done > 0, done, err: done === 0 ? 'мало ресурсов' : null };
  }

  // t18: Авто-конверсия — каждый Market торгует 1x/s.
  // Tree i5: +0.5x/s даже без Market. i2: ×2 скорость.
  function marketAutoRate() {
    const i5 = GM.trees && GM.trees.treeOwned('i5');
    let base = marketCount() + (i5 ? 0.5 : 0);
    if (GM.trees && GM.trees.treeOwned('i2')) base *= 2;
    return base;
  }

  function marketAutoTick(dt) {
    const s = GM.state;
    const rate = marketAutoRate();
    if (rate <= 0) return 0;
    if (s.marketAutoProgress === undefined) s.marketAutoProgress = 0;
    let trades = 0;
    let p = s.marketAutoProgress + dt * rate;
    const doTrade = () => {
      let best = null;
      for (const r of MARKET_RECIPES) {
        if (s.resources[r.in] >= r.n) { best = r; break; }
      }
      if (best) {
        const convM = GM.research ? GM.research.mults(GM.state).conv : 1; // t46
        s.resources[best.in] -= best.n;
        s.resources[best.out] += best.v * convM;
        trades++;
      }
    };
    while (p >= 1) {
      p -= 1;
      doTrade();
    }
    s.marketAutoProgress = p;
    return trades;
  }

  // Множитель rate от инструментов: 1 + 0.25 + 0.5 + 1.0
  function toolBonus() {
    let b = 1;
    for (const t of TOOL_LEVELS) {
      if ((GM.state.toolsOwned || 0) >= t.id) b += t.bonus;
    }
    return b;
  }

  function toolInfo() {
    const owned = GM.state.toolsOwned || 0;
    const next = TOOL_LEVELS.find((t) => t.id > owned) || null;
    return { owned, next, bonus: toolBonus() - 1 };
  }

  // Купля уровня инструментов за золото
  function buyTool() {
    const s = GM.state;
    s.toolsOwned = s.toolsOwned || 0;
    const next = TOOL_LEVELS.find((t) => t.id > s.toolsOwned);
    if (!next) return { ok: false, err: 'макс' };
    if (s.tools < 1) return { ok: false, err: 'нет инструментов (Smithy)' };
    if (s.gold < next.cost) return { ok: false, err: 'мало золота' };
    s.tools -= 1;
    s.gold -= next.cost;
    s.toolsOwned = next.id;
    return { ok: true, level: next.id, name: next.name };
  }

  GM.market = {
    MARKET_RECIPES, TOOL_LEVELS,
    smithyCount, marketCount, smithyTick, marketConvert, marketAutoRate, marketAutoTick,
    toolBonus, toolInfo, buyTool,
  };
})();
