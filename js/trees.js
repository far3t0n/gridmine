// trees.js — деревья улучшений (t08: Добыча). t09/t10 добавят свои ветки.
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});

  // Узел 4: "Редкие руды" — +50% к rate золота
  const TREE_MINING = [
    { id: 'm1', name: 'Быстрая добыча', desc: '+25% rate всех', cost: 500 },
    { id: 'm2', name: 'Глубокие шахты', desc: '+50% железо/уголь', cost: 2000 },
    { id: 'm3', name: 'Авто-шахты', desc: 'rate ×2 всех', cost: 5000 },
    { id: 'm4', name: 'Редкие руды', desc: '+50% золото rate', cost: 10000 },
    { id: 'm5', name: 'Механизация', desc: '×2 все', cost: 25000 },
  ];

  const byId = {};
  for (const n of TREE_MINING) byId[n.id] = n;

  function treeOwned(id) {
    return (GM.state.trees || []).includes(id);
  }

  // Последовательная покупка: можно брать только следующий по порядку
  function buyNode(id) {
    const s = GM.state;
    const n = byId[id];
    if (!n) return { ok: false, err: 'нет узла' };
    if (treeOwned(id)) return { ok: false, err: 'уже куплено' };
    const idx = TREE_MINING.findIndex((t) => t.id === id);
    if (idx > 0 && !treeOwned(TREE_MINING[idx - 1].id)) {
      return { ok: false, err: 'сначала: ' + TREE_MINING[idx - 1].name };
    }
    if (s.gold < n.cost) return { ok: false, err: 'мало золота' };
    s.gold -= n.cost;
    if (!Array.isArray(s.trees)) s.trees = [];
    s.trees.push(id);
    return { ok: true, node: n };
  }

  // Множители rate из дерева Добыча
  function treeMult() {
    const m = { stone: 1, wood: 1, iron: 1, coal: 1, gold: 1 };
    if (treeOwned('m1')) { for (const k in m) m[k] *= 1.25; }
    if (treeOwned('m2')) { m.iron *= 1.5; m.coal *= 1.5; }
    if (treeOwned('m3')) { for (const k in m) m[k] *= 2; }
    if (treeOwned('m4')) m.gold *= 1.5;
    if (treeOwned('m5')) { for (const k in m) m[k] *= 2; }
    return m;
  }

  function nextNode() {
    return TREE_MINING.find((n) => !treeOwned(n.id)) || null;
  }

  GM.trees = {
    TREE_MINING, byId,
    treeOwned, buyNode, treeMult, nextNode,
  };
})();
