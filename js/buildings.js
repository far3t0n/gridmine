// buildings.js — 7 зданий, слоты, build/demolish, соседство (t02+t04)
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});

  const BUILDINGS = [
    { id: 'quarry',     name: 'Quarry',      icon: '⛏', resource: 'stone',  rate: 0.5, cost: 10  },
    { id: 'lumber_mill',name: 'Lumber Mill', icon: '🪓', resource: 'wood',   rate: 0.5, cost: 10  },
    { id: 'mine',       name: 'Mine',        icon: '⚒', resource: 'iron',   rate: 1,   cost: 50  },
    { id: 'coal_mine',  name: 'Coal Mine',   icon: '🔥', resource: 'coal',   rate: 1,   cost: 100  },
    { id: 'gold_mine',  name: 'Gold Mine',   icon: '🪙', resource: 'gold',   rate: 1.5, cost: 50  /* t40: 1.2->1.5 */  },
    { id: 'smithy',     name: 'Smithy',      icon: '🏭', resource: null,     rate: 0,   cost: 100 },
    { id: 'market',     name: 'Market',      icon: '🏪', resource: null,     rate: 0,   cost: 100 },
    // t09: Factory — открывается узлом «Заводы» (+1/с всех ресурсов)
    { id: 'factory',    name: 'Factory',     icon: '🏗', resource: null,     rate: 0,   cost: 200, unlock: 'i3' },
  ];

  const byId = {};
  for (const b of BUILDINGS) byId[b.id] = b;

  // slot 0 = hub — не трогаем
  function canBuild(cell, slotIdx) {
    return cell.slots[slotIdx] === null && slotIdx !== 0;
  }

  function build(cellIdx, slotIdx, buildingId) {
    const cell = GM.state.cells[cellIdx];
    const b = byId[buildingId];
    if (!cell || !b) return { ok: false, err: 'нет' };
    if (b.unlock && !(GM.trees && GM.trees.treeOwned(b.unlock))) return { ok: false, err: 'нужен узел: ' + GM.trees.byId[b.unlock].name };
    if (!canBuild(cell, slotIdx)) return { ok: false, err: 'занято' };
    if (GM.state.gold < b.cost) return { ok: false, err: 'мало золота' };
    GM.state.gold -= b.cost;
    cell.slots[slotIdx] = { type: buildingId, level: 1, count: 1 };
    return { ok: true, building: b };
  }

  // t25: upgrade buildings L1-5, cost = base * 2^(level-1)
  const MAX_LEVEL = 5;
  function cost(type, level) {
    const b = byId[type];
    if (!b) return Infinity;
    return b.cost * Math.pow(2, (level || 1) - 1);
  }

  function upgrade(cellIdx, slotIdx) {
    const cell = GM.state.cells[cellIdx];
    const slot = cell && cell.slots[slotIdx];
    if (!slot) return { ok: false, err: 'пусто' };
    if (slot.level >= MAX_LEVEL) return { ok: false, err: 'макс' };
    const c = cost(slot.type, slot.level);
    if (GM.state.gold < c) return { ok: false, err: 'мало золота' };
    GM.state.gold -= c;
    slot.level += 1;
    return { ok: true, level: slot.level };
  }

  function demolish(cellIdx, slotIdx) {
    const cell = GM.state.cells[cellIdx];
    if (!cell || slotIdx === 0) return;
    cell.slots[slotIdx] = null;
  }

  // Бонусы соседства (t04):
  //  Quarry + Lumber Mill рядом = +20% камень
  //  Mine + Coal Mine рядом = +20% железо
  //  Smithy + Mine + Coal Mine (все рядом) = +50% конверсия
  const PAIR_BONUS = {
    quarry:      { partner: 'lumber_mill', res: 'stone', rate: 1.2 },
    lumber_mill: { partner: 'quarry',      res: 'wood',  rate: 1.2 },
    mine:        { partner: 'coal_mine',   res: 'iron',  rate: 1.2 },
    coal_mine:   { partner: 'mine',        res: 'coal',  rate: 1.2 },
  };

  function hasNeighborType(cellIdx, slotIdx, types) {
    return GM.getNeighbors(cellIdx, slotIdx).some((n) => n && types.includes(n.type));
  }

  function adjacencyBonus(cellIdx, slotIdx) {
    const slot = GM.state.cells[cellIdx].slots[slotIdx];
    if (!slot) return null;
    // Smithy в центре: Mine и Coal Mine оба рядом → +50% конверсия
    const am = GM.trees && GM.trees.adjacencyMult ? GM.trees.adjacencyMult() : 1; // t10 f1: +50%
    if (slot.type === 'smithy') {
      if (hasNeighborType(cellIdx, slotIdx, ['mine']) && hasNeighborType(cellIdx, slotIdx, ['coal_mine'])) {
        return { convRate: 1.5 * am };
      }
      return null;
    }
    const p = PAIR_BONUS[slot.type];
    if (p && hasNeighborType(cellIdx, slotIdx, [p.partner])) {
      return { res: p.res, rate: p.rate * am };
    }
    return null;
  }

  // rates: {stone, wood, iron, coal, gold} — соседство (t04), автоматизация (t05/t22: rate всегда, L1×1 L2×2 L3×5 L4×10), клетки (t07)
  function ratesBase() {
    return rates({ skipMutation: true });
  }

  function rates(opts) { const skipMutation = opts && opts.skipMutation;
    const r = { stone: 0, wood: 0, iron: 0, coal: 0, gold: 0 };
    const cm = GM.cellMult ? GM.cellMult() * GM.scaleDebuff() : 1;
    const indM = GM.trees ? GM.trees.industryMult() : 1;
    const indF = GM.trees ? GM.trees.industryFlat() : 0;
    const pm = (GM.prestige ? GM.prestige.crystalMult() : 1) * (GM.prestige ? GM.prestige.milestoneMult() : 1); // t11: кристаллы +10% rate, t28: milestones +5% gold
    const sm = GM.shop ? GM.shop.speedMult() : 1; // t37: shop speed
    const cm2 = GM.crafting ? GM.crafting.rateMult() : 1; // t44: steel ×2
    const cgm = GM.prestige ? GM.prestige.crystalMults().gold : 1; // t48: gold veins
    const rm = GM.research ? GM.research.mults(GM.state) : { stone: 1, wood: 1, iron: 1, coal: 1, gold: 1 }; // t46: наука
    const wm = GM.weather ? GM.weather.mults(GM.state) : { stone: 1, wood: 1, iron: 1, coal: 1, gold: 1, nightGold: 1 }; // t49: погода
    const mm = (!skipMutation && GM.mutation) ? GM.mutation.mults(GM.state) : { stone: 1, wood: 1, iron: 1, coal: 1, gold: 1 }; // t51: мутация ×3 (t55: skipMutation для cap)
    const am = (GM.automation ? GM.automation.rateMult() : 1) * (GM.market ? GM.market.toolBonus() : 1) * cm * indM * pm * sm * cm2;
    GM.state.cells.forEach((cell, ci) => {
      cell.slots.forEach((slot, si) => {
        if (!slot) return;
        if (GM.ruins && GM.ruins.isRuined(GM.state, ci, si)) return; // t56: ruins rate x0
        const b = byId[slot.type];
        if (b && b.rate) {
          const t = adjacencyBonus(ci, si);
          const mult = (t && t.res && t.res === b.resource) ? t.rate : 1;
          const tm = GM.trees ? GM.trees.treeMult()[b.resource] : 1;
          const rsm = rm[b.resource] || 1; // t46: research +%
          const wasm = wm[b.resource] || 1; // t49: погода
          // t27: уникальный бонус клетки — множитель на её ресурсы
          const cbm = GM.cellResMult ? GM.cellResMult(b.resource) : 1;
          r[b.resource] += b.rate * (slot.level || 1) * mult * am * tm * cbm * rsm * wasm * (b.resource === 'gold' ? cgm * wm.nightGold : 1) * (mm[b.resource] || 1); // t48: gold veins, t49: night, t51: mutation
        }
        // t09: Factory — +1/с всех ресурсов
        if (slot.type === 'factory') {
          for (const k of ['stone','wood','iron','coal','gold']) {
            const cbm = GM.cellResMult ? GM.cellResMult(k) : 1;
            r[k] += 1 * (GM.automation ? GM.automation.rateMult() : 1) * cm * indM * pm * cbm;
          }
        }
      });
    });
    return r;
  }

  function factoryCount() {
    let n = 0;
    GM.state.cells.forEach((cell) => cell.slots.forEach((s) => { if (s && s.type === 'factory') n++; }));
    return n;
  }

  // Скорость конверсии (Smithy) — используется в t06
  function convRate() {
    let r = 1;
    GM.state.cells.forEach((cell, ci) => {
      cell.slots.forEach((slot, si) => {
        if (!slot || slot.type !== 'smithy') return;
        const t = adjacencyBonus(ci, si);
        if (t && t.convRate) r = Math.max(r, t.convRate);
      });
    });
    return r;
  }

  GM.BUILDINGS = BUILDINGS;
  GM.buildingById = byId;
  GM.factoryCount = factoryCount;
  GM.canBuild = canBuild;
  GM.build = build;
  GM.upgradeCost = cost;
  GM.upgrade = upgrade;
  GM.MAX_LEVEL = MAX_LEVEL;
  GM.demolish = demolish;
  GM.adjacencyBonus = adjacencyBonus;
  GM.rates = rates;
  GM.ratesBase = ratesBase; // t55
  GM.convRate = convRate;
})();
