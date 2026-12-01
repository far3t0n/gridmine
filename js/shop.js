// shop.js — магазин repeatable-апгрейдов за золото (t37)
// Не деревья: покупаются многократно, цена растёт (baseCost * costMult^lvl).
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});

  const ITEMS = [
    { id: 'speed',    name: 'Speed',    icon: '⚡', desc: '+10% rate за уровень', baseCost: 100,  costMult: 2, max: 5 },
    { id: 'storage',  name: 'Storage',  icon: '📦', desc: '+25% к rate-капу Логистика', baseCost: 200, costMult: 2, max: 5 },
    { id: 'luck',     name: 'Luck',     icon: '🍀', desc: '+1% шанс золотого события', baseCost: 500, costMult: 2, max: 10 },
    { id: 'autoclick',name: 'Auto-click', icon: '👆', desc: 'авто-тап +1 gold/с', baseCost: 1000, costMult: 1, max: 1 },
  ];

  const byId = {};
  for (const it of ITEMS) byId[it.id] = it;

  function lvl(id) {
    const s = GM.state;
    if (!s.shop || typeof s.shop !== 'object') s.shop = {};
    return s.shop[id] || 0;
  }

  function cost(id) {
    const it = byId[id];
    if (!it) return Infinity;
    return Math.floor(it.baseCost * Math.pow(it.costMult, lvl(id)));
  }

  function buy(id) {
    const it = byId[id];
    if (!it) return { ok: false, err: 'нет' };
    if (lvl(id) >= it.max) return { ok: false, err: 'макс' };
    const c = cost(id);
    if (GM.state.gold < c) return { ok: false, err: 'мало золота' };
    GM.state.gold -= c;
    lvl(id); // ensure s.shop
    GM.state.shop[id] = lvl(id) + 1;
    return { ok: true, lvl: GM.state.shop[id] };
  }

  // speed: ×(1 + 0.1×lvl) — применяется в rates()
  function speedMult() {
    return 1 + 0.1 * lvl('speed');
  }

  // storage: ×(1 + 0.25×lvl) к rateCap (Логистика)
  function storageMult() {
    return 1 + 0.25 * lvl('storage');
  }

  // luck: +1% шанс golden event за уровень (base 1%)
  function goldenChance() {
    const cLucky = GM.prestige ? GM.prestige.crystalMults().lucky : 0; // t48
    return 0.01 + 0.01 * lvl('luck') + cLucky;
  }

  // autoclick: +gold/s (1 за уровень, max 1)
  function autoclickRate() {
    return 1 * lvl('autoclick');
  }

  GM.shop = {
    ITEMS,
    byId,
    lvl,
    cost,
    buy,
    speedMult,
    storageMult,
    goldenChance,
    autoclickRate,
  };
})();
