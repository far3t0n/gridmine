// quests.js — t41: 10 одноразовых квестов (условие → gold reward)
// GM.quests: list (id, name, icon, desc, check, reward) + tick() — проверяет не-done, начисляет gold, возвращает новые
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});

  function countBuildings(s) {
    let n = 0;
    (s.cells || []).forEach((c) => (c.slots || []).forEach((sl) => { if (sl && sl.type !== 'hub') n++; }));
    return n;
  }

  // 10 квестов: id, name, icon, desc, check(s), reward:{gold}
  const LIST = [
    { id: 'q1',  name: 'Первая сотня',    icon: '💰', desc: '100 золота за всё время',   check: (s) => (s.totalGold || 0) >= 100,     reward: { gold: 50 } },
    { id: 'q2',  name: 'Стройка',         icon: '🏗', desc: '5 зданий',                  check: (s) => countBuildings(s) >= 5,        reward: { gold: 100 } },
    { id: 'q3',  name: 'Посёлок',         icon: '🏘', desc: '10 зданий',                 check: (s) => countBuildings(s) >= 10,       reward: { gold: 250 } },
    { id: 'q4',  name: 'Полтысячи',       icon: '🪙', desc: '500 золота за всё время',   check: (s) => (s.totalGold || 0) >= 500,     reward: { gold: 400 } },
    { id: 'q5',  name: 'Вторая клетка',   icon: '⬢',  desc: 'Захватить 2-ю клетку',      check: (s) => GM.cellCount() >= 2,           reward: { gold: 600 } },
    { id: 'q6',  name: 'Инструментариум', icon: '🔧', desc: '25 инструментов за всё время', check: (s) => (s.totals && s.totals.tools || 0) >= 25, reward: { gold: 1000 } },
    { id: 'q7',  name: 'Пять тысяч',      icon: '💵', desc: '5000 золота за всё время',  check: (s) => (s.totalGold || 0) >= 5000,    reward: { gold: 2000 } },
    { id: 'q8',  name: 'Город',           icon: '🏙', desc: '50 зданий',                 check: (s) => countBuildings(s) >= 50,       reward: { gold: 5000 } },
    { id: 'q9',  name: 'Три в ряд',       icon: '⬡',  desc: 'Захватить 3-ю клетку',      check: (s) => GM.cellCount() >= 3,           reward: { gold: 7000 } },
    { id: 'q10', name: 'Кристалл',        icon: '💎', desc: '1 prestige',                check: (s) => (s.prestiges || 0) >= 1,       reward: { gold: 10000 } },
  ];

  // tick из main.js каждый tick: возвращает список новых {id, name, icon, desc, reward}
  function tick() {
    const s = GM.state;
    if (!s) return [];
    if (!s.quests || typeof s.quests !== 'object') s.quests = { done: {} };
    if (!s.quests.done || typeof s.quests.done !== 'object') s.quests.done = {};
    const completed = [];
    for (const q of LIST) {
      if (s.quests.done[q.id]) continue;
      let ok = false;
      try { ok = q.check(s); } catch (e) { ok = false; }
      if (ok) {
        s.quests.done[q.id] = Date.now();
        if (q.reward && q.reward.gold) {
          s.gold += q.reward.gold;
          s.totalGold += q.reward.gold;
        }
        completed.push(q);
      }
    }
    return completed;
  }

  GM.quests = {
    list: LIST,
    tick,
    count: () => Object.keys((GM.state && GM.state.quests && GM.state.quests.done) || {}).length,
  };
})();
