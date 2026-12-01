// achievements.js — t36: 30 достижений (добыча, здания, золото, клетки, престиж, инструменты)
// GM.achievements: list (id, name, icon, desc, check, reward) + tick() — проверяет не-done, начисляет gold, возвращает новые
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});

  // helpers
  const has = (s, id) => (s.totals && s.totals[id]) || 0;
  function countType(s, type) {
    let n = 0;
    (s.cells || []).forEach((c) => (c.slots || []).forEach((sl) => { if (sl && sl.type === type) n++; }));
    return n;
  }
  function countBuildings(s) {
    let n = 0;
    (s.cells || []).forEach((c) => (c.slots || []).forEach((sl) => { if (sl && sl.type !== 'hub') n++; }));
    return n;
  }
  function maxLevel(s) {
    let m = 0;
    (s.cells || []).forEach((c) => (c.slots || []).forEach((sl) => { if (sl && sl.level > m) m = sl.level; }));
    return m;
  }

  // 30 достижений: id, name, icon, desc, check(s), reward:{gold}
  const LIST = [
    // добыча (тотал-накопленные ресурсы, totals обновляются в tick)
    { id: 'stone1',    name: 'Первый камень',  icon: '🪨', desc: 'Добыть 1 камень',        check: (s) => has(s, 'stone') >= 1,      reward: { gold: 25 } },
    { id: 'stone100',  name: 'Карьерщик',      icon: '⛏',  desc: 'Добыть 100 камня',       check: (s) => has(s, 'stone') >= 100,    reward: { gold: 100 } },
    { id: 'wood100',   name: 'Лесоруб',        icon: '🪵', desc: 'Добыть 100 дерева',      check: (s) => has(s, 'wood') >= 100,     reward: { gold: 100 } },
    { id: 'iron1',     name: 'Первое железо',  icon: '⚙️', desc: 'Добыть 1 железо',        check: (s) => has(s, 'iron') >= 1,       reward: { gold: 25 } },
    { id: 'iron100',   name: 'Железный',       icon: '⚒',  desc: 'Добыть 100 железа',      check: (s) => has(s, 'iron') >= 100,     reward: { gold: 150 } },
    { id: 'coal100',   name: 'Угольщик',       icon: '🔥', desc: 'Добыть 100 угля',        check: (s) => has(s, 'coal') >= 100,     reward: { gold: 150 } },
    // здания
    { id: 'build5',    name: 'Строитель',      icon: '🏗', desc: '5 зданий',               check: (s) => countBuildings(s) >= 5,    reward: { gold: 100 } },
    { id: 'build10',   name: 'Магнат',         icon: '🏛', desc: '10 зданий',              check: (s) => countBuildings(s) >= 10,   reward: { gold: 250 } },
    { id: 'build25',   name: 'Директор',       icon: '🏢', desc: '25 зданий',              check: (s) => countBuildings(s) >= 25,   reward: { gold: 600 } },
    { id: 'build50',   name: 'Мастер-строитель', icon: '🏰', desc: '50 зданий',           check: (s) => countBuildings(s) >= 50,   reward: { gold: 1500 } },
    { id: 'upg1',      name: 'Первый апгрейд', icon: '⬆',  desc: 'Здание L2',              check: (s) => maxLevel(s) >= 2,          reward: { gold: 50 } },
    { id: 'upg5',      name: 'Перфекционист',  icon: '✨', desc: 'Здание L5',              check: (s) => maxLevel(s) >= 5,          reward: { gold: 500 } },
    { id: 'smithy',    name: 'Кузнец',         icon: '🏭', desc: 'Построить Smithy',       check: (s) => countType(s, 'smithy') >= 1,   reward: { gold: 100 } },
    { id: 'market',    name: 'Торговец',       icon: '🏪', desc: 'Построить Market',       check: (s) => countType(s, 'market') >= 1,   reward: { gold: 100 } },
    // инструменты
    { id: 'tool1',     name: 'Первый инструмент', icon: '🔧', desc: '1 инструмент',        check: (s) => (s.tools || 0) + has(s, 'tools') >= 1, reward: { gold: 50 } },
    { id: 'tool5',     name: 'Сборник',        icon: '🔧', desc: '5 инструментов за всё время', check: (s) => has(s, 'tools') >= 5,  reward: { gold: 250 } },
    // золото
    { id: 'gold100',   name: 'Скотник',        icon: '💰', desc: '100 золота за всё время', check: (s) => (s.totalGold || 0) >= 100,   reward: { gold: 50 } },
    { id: 'gold10k',   name: 'Богач',          icon: '💎', desc: '10K золота за всё время', check: (s) => (s.totalGold || 0) >= 10000, reward: { gold: 200 } },
    { id: 'gold100k',  name: 'Олигарх',        icon: '👑', desc: '100K золота за всё время', check: (s) => (s.totalGold || 0) >= 100000, reward: { gold: 500 } },
    { id: 'gold1m',    name: 'Миллионер',      icon: '🤑', desc: '1M золота за всё время', check: (s) => (s.totalGold || 0) >= 1000000, reward: { gold: 2000 } },
    // клетки
    { id: 'cell2',     name: 'Новая клетка',   icon: '⬢',  desc: '2 клетки',               check: (s) => GM.cellCount() >= 2,       reward: { gold: 100 } },
    { id: 'cell3',     name: 'Три в ряд',      icon: '⬡',  desc: '3 клетки',               check: (s) => GM.cellCount() >= 3,       reward: { gold: 200 } },
    { id: 'cell5',     name: 'Полкруга',       icon: '◉',  desc: '5 клеток',               check: (s) => GM.cellCount() >= 5,       reward: { gold: 400 } },
    { id: 'cell10',    name: 'Империя',        icon: '👑', desc: '10 клеток',              check: (s) => GM.cellCount() >= 10,      reward: { gold: 2000 } },
    // престиж
    { id: 'prestige1', name: 'Первый кристалл', icon: '💠', desc: 'Первый prestige',       check: (s) => (s.crystals || 0) >= 1,     reward: { gold: 500 } },
    { id: 'prestige5', name: 'Кристалл-магнат', icon: '💎', desc: '5 кристаллов',          check: (s) => (s.crystals || 0) >= 5,     reward: { gold: 1500 } },
    { id: 'prestige10',name: 'Ветеран',        icon: '🏆', desc: '10 prestiges',           check: (s) => (s.prestiges || 0) >= 10,   reward: { gold: 5000 } },
    // деревья
    { id: 'tree1',     name: 'Первый узел',    icon: '🌳', desc: 'Купить 1 узел дерева',   check: (s) => (s.trees || []).length >= 1,  reward: { gold: 50 } },
    { id: 'tree5',     name: 'Путь',           icon: '🌲', desc: 'Купить 5 узлов',         check: (s) => (s.trees || []).length >= 5,  reward: { gold: 300 } },
    { id: 'tree15',    name: 'Философ',        icon: '🌿', desc: 'Купить 15 узлов',        check: (s) => (s.trees || []).length >= 15, reward: { gold: 1000 } },
    { id: 'merge10',   name: 'Алхимик',         icon: '⚗',  desc: '10 слияний',             check: (s) => Number.isFinite(s.merges) && s.merges >= 10, reward: { gold: 500 } },
  ];

  // tick из main.js каждый tick: возвращает список новых {id, name, icon, desc, reward}
  function tick() {
    const s = GM.state;
    if (!s) return [];
    if (!s.achievements || typeof s.achievements !== 'object') s.achievements = {};
    if (!s.totals) s.totals = { stone: 0, wood: 0, iron: 0, coal: 0, tools: 0 };
    const unlocked = [];
    for (const a of LIST) {
      if (s.achievements[a.id]) continue;
      let ok = false;
      try { ok = a.check(s); } catch (e) { ok = false; }
      if (ok) {
        s.achievements[a.id] = Date.now();
        if (a.reward && a.reward.gold) s.gold += a.reward.gold;
        unlocked.push(a);
      }
    }
    return unlocked;
  }

  GM.achievements = {
    list: LIST,
    tick,
    count: () => Object.keys(GM.state.achievements || {}).length,
  };
})();
