// state.js — state, save/load (Grid Mine)
(function () {
  'use strict';

  const KEY = 'gridmine_save_v1';

  function freshState() {
    return {
      gold: 10, // t14: старт 10 золота (chicken-and-egg)
      resources: { stone: 0, wood: 0, iron: 0, coal: 0, gold: 0 },
      cells: [{ slots: (function(){ const a = new Array(10).fill(null); a[1] = { type: 'quarry', level: 1, count: 1 }; a[2] = { type: 'gold_mine', level: 1, count: 1 }; return a; })() }], // t14: Quarry слот 1, t19: Gold Mine слот 2 (бесплатно)
      captured: 1, // t07: число захваченных клеток
      automation: 1, // t05: уровень 1-4
      tools: 0,          // t06: инструменты (Smithy)
      toolsOwned: 0,     // t06: купленные уровни инструментов
      smithyProgress: 0, // t06: 0..1
      marketAutoProgress: 0, // t09: 0..1 (i5)
      crystals: 0,        // t11: кристаллы prestige
      totalGold: 0,       // t11: золото за всё время (для кристаллов)
      milestones: [false, false, false, false, false], // t28: +5% gold за каждое
      golden: 0,           // t29: секунды оставшиеся у золотого события (2x gold)
      soundMuted: false,   // t31: mute-статус звука
      tutorialDone: false, // t33: онбординг (3 шага, первый раз)
      trees: [],           // t08: купленные узлы дерева (id)
      achievements: {},     // t36: достижения {id: ts}
      totals: { stone: 0, wood: 0, iron: 0, coal: 0, tools: 0 }, // t36: накоплено за всё время
      prestiges: 0,         // t36: сколько раз prestige
      shop: {},             // t37: магазин {id: lvl}
      daily: { lastClaim: 0, streak: 0 }, // t38
      boss: null,              // t39: {type,hp,max,until}
      bossCdUntil: 0,          // t39: cooldown boss-спавна: ежедневный бонус
      quests: { done: {} },      // t41: квесты {id: ts}
      syndicate: 0,            // t42: ранг в синдикате (0-3)
      cbUntil: 0,              // t43: timestamp конца active контрабанды
      cbCdUntil: 0,            // t43: cooldown контрабанды
      craft: { steelUntil: 0, ingotUntil: 0, crates: 0, ingots: 0 }, // t44: крафт-бафы
      crateDiscount: false,    // t44: -20% следующей клетки (one-shot)
      research: { done: {} },    // t46: дерево науки {id: ts} (permanent)
      crystalShop: {},          // t48: магазин кристаллов {id: lvl}
      ascended: false,         // t48: ascension (permanent)
      weather: { mode: 'sunny', modeUntil: 0, nightUntil: 0 }, // t49: погода/день-ночь
      mutation: { cellIdx: -1, slotIdx: -1, until: 0, burnUntil: 0 }, // t51: мутантные здания
      mutationCdUntil: 0,        // t51: cooldown мутации
      merges: 0,                 // t52: счётчик слияний
      taxLast: Date.now(),      // t53: timestamp последнего налога (сдвигается на 24h)
      taxPaid: 0,                // t53: всего уплачено
      elite: { done: {}, activeId: null, activeUntil: 0, failUntil: 0 }, // t54: элитные квесты
      ruins: { list: [], cdUntil: 0, cleared: 0 }, // t56: ruins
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
      state.milestones = Array.isArray(data.milestones) && data.milestones.length === 5 ? data.milestones : [false, false, false, false, false]; // t28
      state.golden = Number.isFinite(data.golden) ? data.golden : 0; // t29
      state.soundMuted = !!data.soundMuted; // t31
      state.tutorialDone = (data.tutorialDone === undefined) ? true : (data.tutorialDone === true); // t33: старые saves (поле отсутствовало) — true
      state.achievements = (data.achievements && typeof data.achievements === 'object') ? data.achievements : {}; // t36
      state.totals = Object.assign({ stone: 0, wood: 0, iron: 0, coal: 0, tools: 0 }, data.totals); // t36
      state.prestiges = Number.isFinite(data.prestiges) ? data.prestiges : 0; // t36
      state.shop = (data.shop && typeof data.shop === "object") ? data.shop : {}; // t37
      state.daily = (data.daily && typeof data.daily === 'object') ? { lastClaim: Number.isFinite(data.daily.lastClaim) ? data.daily.lastClaim : 0, streak: Number.isFinite(data.daily.streak) ? data.daily.streak : 0 } : { lastClaim: 0, streak: 0 }; // t38
      state.boss = (data.boss && typeof data.boss === 'object' && data.boss.type && Number.isFinite(data.boss.hp) && data.boss.hp > 0) ? data.boss : null; // t39
      state.bossCdUntil = Number.isFinite(data.bossCdUntil) ? data.bossCdUntil : 0; // t39
      state.quests = (data.quests && typeof data.quests === 'object' && typeof data.quests.done === 'object') ? data.quests : { done: {} }; // t41
      state.syndicate = Number.isFinite(data.syndicate) ? Math.min(3, Math.max(0, Math.floor(data.syndicate))) : 0; // t42: migration
      state.cbUntil = Number.isFinite(data.cbUntil) ? data.cbUntil : 0; // t43: migration
      state.cbCdUntil = Number.isFinite(data.cbCdUntil) ? data.cbCdUntil : 0; // t43: migration
      state.craft = (data.craft && typeof data.craft === 'object') ? Object.assign({ steelUntil: 0, ingotUntil: 0, crates: 0, ingots: 0 }, data.craft) : { steelUntil: 0, ingotUntil: 0, crates: 0, ingots: 0 }; // t44: migration
      state.crateDiscount = !!data.crateDiscount; // t44: migration
      state.research = (data.research && typeof data.research === 'object' && typeof data.research.done === 'object') ? data.research : { done: {} }; // t46: migration
      state.crystalShop = (data.crystalShop && typeof data.crystalShop === 'object') ? data.crystalShop : {}; // t48: migration
      state.ascended = !!data.ascended; // t48: migration
      state.weather = (data.weather && typeof data.weather === 'object') ? { mode: String(data.weather.mode || 'sunny'), modeUntil: Number.isFinite(data.weather.modeUntil) ? data.weather.modeUntil : 0, nightUntil: Number.isFinite(data.weather.nightUntil) ? data.weather.nightUntil : 0 } : { mode: 'sunny', modeUntil: 0, nightUntil: 0 }; // t49: migration
      state.mutation = (data.mutation && typeof data.mutation === 'object') ? { cellIdx: Number.isFinite(data.mutation.cellIdx) ? data.mutation.cellIdx : -1, slotIdx: Number.isFinite(data.mutation.slotIdx) ? data.mutation.slotIdx : -1, until: Number.isFinite(data.mutation.until) ? data.mutation.until : 0, burnUntil: Number.isFinite(data.mutation.burnUntil) ? data.mutation.burnUntil : 0 } : { cellIdx: -1, slotIdx: -1, until: 0, burnUntil: 0 }; // t51: migration
      state.mutationCdUntil = Number.isFinite(data.mutationCdUntil) ? data.mutationCdUntil : 0; // t51: migration
      state.merges = Number.isFinite(data.merges) ? data.merges : 0; // t52: migration
      state.taxLast = Number.isFinite(data.taxLast) ? data.taxLast : 0; // t53: migration (0 → now on load)
      state.taxPaid = Number.isFinite(data.taxPaid) ? data.taxPaid : 0; // t53: migration
      state.elite = (data.elite && typeof data.elite === "object")
        ? { done: (data.elite.done && typeof data.elite.done === "object") ? data.elite.done : {},
           activeId: (['e1','e2','e3','e4','e5'].indexOf(data.elite.activeId)>=0) ? data.elite.activeId : null,
           activeUntil: Number.isFinite(data.elite.activeUntil) ? data.elite.activeUntil : 0,
           failUntil: Number.isFinite(data.elite.failUntil) ? data.elite.failUntil : 0 }
        : { done: {}, activeId: null, activeUntil: 0, failUntil: 0 }; // t54: migration
      state.ruins = (data.ruins && typeof data.ruins === 'object' && Array.isArray(data.ruins.list))
        ? { list: data.ruins.list.filter((e) => e && Number.isFinite(e.cellIdx) && Number.isFinite(e.slotIdx) && Number.isFinite(e.until)), cdUntil: Number.isFinite(data.ruins.cdUntil) ? data.ruins.cdUntil : 0, cleared: Number.isFinite(data.ruins.cleared) ? data.ruins.cleared : 0 }
        : { list: [], cdUntil: 0, cleared: 0 }; // t56: migration
      if (state.taxLast === 0) state.taxLast = Date.now(); // t53: первый налог через 24h
      if (GM.ensureCells) GM.ensureCells();
      // t21: migration — старый save получает Gold Mine в слоте 2 (один раз, при load)
      if (!state.cells[0].slots[2]) {
        state.cells[0].slots[2] = { type: 'gold_mine', level: 1, count: 1 };
        state.migratedT21 = true;
      }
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

  // t21: один раз после load — true если старому save добавлен Gold Mine
  GM.migrationToast = () => (state.migratedT21 ? '🪙 Gold Mine добавлен' : null);
  GM.migrationDone = () => { state.migratedT21 = false; };

  // rate = gold/s из Gold Mine (0.5/с штучно), cellBonus — в future tasks
  function goldRate() {
    let rate = 0;
    for (const cell of state.cells) {
      for (const slot of cell.slots) {
        if (slot && slot.type === 'gold_mine') rate += 1.5; /* t40 */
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
