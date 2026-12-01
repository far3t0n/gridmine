// state.js — state, save/load (Grid Mine)
(function () {
  'use strict';

  const KEY = 'gridmine_save_v1';

  function freshState() {
    return {
      gold: 0,
      resources: { stone: 0, wood: 0, iron: 0, coal: 0, gold: 0 },
      cells: [{ slots: new Array(10).fill(null) }],
      captured: 1, // t07: число захваченных клеток
      automation: 1, // t05: уровень 1-4
      tools: 0,          // t06: инструменты (Smithy)
      toolsOwned: 0,     // t06: купленные уровни инструментов
      smithyProgress: 0, // t06: 0..1
      marketAutoProgress: 0, // t09: 0..1 (i5)
      crystals: 0,        // t11: кристаллы prestige
      totalGold: 0,       // t11: золото за всё время (для кристаллов)
      trees: [],           // t08: купленные узлы дерева (id)
      // slot 0 = hub (fixed)
      lastTick: Date.now(),
    };
  }

  let state = freshState();

  // GM.state — live-ссылка: запись снаружи (GM.state = x) меняет внутренний state
  const GM = (window.GM = window.GM || {});
  Object.defineProperty(GM, 'state', {
    get: () => state,
    set: (v) => { state = v; },
    enumerable: true,
  });

  function save() {
    try {
      state.lastTick = Date.now();
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) { /* quota/private mode */ }
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return state;
      const data = JSON.parse(raw);
      const base = freshState();
      state = Object.assign(base, data);
      state.resources = Object.assign({ stone: 0, wood: 0, iron: 0, coal: 0, gold: 0 }, data.resources);
      state.captured = data.captured || 1;
      state.tools = data.tools || 0;
      state.toolsOwned = data.toolsOwned || 0;
      state.smithyProgress = data.smithyProgress || 0;
      state.marketAutoProgress = data.marketAutoProgress || 0;
      state.trees = Array.isArray(data.trees) ? data.trees : [];
      state.crystals = data.crystals || 0;
      state.totalGold = data.totalGold || 0;
      if (GM.ensureCells) GM.ensureCells();
      return state;
    } catch (e) {
      state = freshState();
      return state;
    }
  }

  function reset() {
    state = freshState();
    save();
  }

  // rate = gold/s из Gold Mine (0.5/с штучно), cellBonus — в future tasks
  function goldRate() {
    let rate = 0;
    for (const cell of state.cells) {
      for (const slot of cell.slots) {
        if (slot && slot.type === 'gold_mine') rate += 0.5;
      }
    }
    return rate;
  }

  GM.freshState = freshState;
  GM.save = save;
  GM.load = load;
  GM.reset = reset;
  GM.goldRate = goldRate;
})();
