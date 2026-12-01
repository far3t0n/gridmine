// trees.js — деревья улучшений (t08: Добыча, t09: Промышленность)
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});

  // ===== t08: Добыча =====
  const TREE_MINING = [
    { id: 'm1', name: 'Быстрая добыча', desc: '+25% rate всех', cost: 500 },
    { id: 'm2', name: 'Глубокие шахты', desc: '+50% железо/уголь', cost: 2000 },
    { id: 'm3', name: 'Авто-шахты', desc: 'rate ×2 всех', cost: 5000 },
    { id: 'm4', name: 'Редкие руды', desc: '+50% золото rate', cost: 10000 },
    { id: 'm5', name: 'Механизация', desc: '×2 все', cost: 25000 },
  ];

  // ===== t09: Промышленность =====
  const TREE_INDUSTRY = [
    { id: 'i1', name: 'Конверсия',        desc: 'Smithy ×2 скорость', cost: 500 },
    { id: 'i2', name: 'Оптовая торговля', desc: 'Market ×2 скорость', cost: 2000 },
    { id: 'i3', name: 'Заводы',           desc: 'Factory: +1/с всех', cost: 5000 },
    { id: 'i4', name: 'Энергетика',       desc: 'rate ×2 (уголь в сеть)', cost: 10000 },
    { id: 'i5', name: 'Авто-конверсия',   desc: 'Market авто ×2', cost: 25000 },
  ];

  const TREES = { mining: TREE_MINING, industry: TREE_INDUSTRY };
  const ALL = TREE_MINING.concat(TREE_INDUSTRY);
  const byId = {};
  for (const n of ALL) byId[n.id] = n;

  function treeOwned(id) {
    return (GM.state.trees || []).includes(id);
  }

  function prevOwned(treeArr, id) {
    const idx = treeArr.findIndex((t) => t.id === id);
    if (idx <= 0) return true;
    return treeOwned(treeArr[idx - 1].id);
  }

  // Последовательная покупка внутри дерева
  function buyNode(id) {
    const s = GM.state;
    const n = byId[id];
    if (!n) return { ok: false, err: 'нет узла' };
    if (treeOwned(id)) return { ok: false, err: 'уже куплено' };
    const treeArr = TREES.mining.some((t) => t.id === id) ? TREES.mining : TREES.industry;
    if (!prevOwned(treeArr, id)) {
      const idx = treeArr.findIndex((t) => t.id === id);
      return { ok: false, err: 'сначала: ' + treeArr[idx - 1].name };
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

  // t09: множитель от дерева Промышленность
  // i3: +1/с всех на Factory; i4: ×2 (энергия)
  function industryFlat() {
    if (treeOwned('i3') && GM.factoryCount && GM.factoryCount() > 0) return 1;
    return 0;
  }
  function industryMult() {
    let m = 1;
    if (treeOwned('i4')) m *= 2;
    return m;
  }

  function nextNode(tree) {
    const arr = tree === 'industry' ? TREE_INDUSTRY : TREE_MINING;
    return arr.find((n) => !treeOwned(n.id)) || null;
  }

  GM.trees = {
    TREE_MINING, TREE_INDUSTRY, TREES, byId,
    treeOwned, buyNode, treeMult, nextNode,
    industryFlat, industryMult,
  };
})();
