// main.js — init, loop, render (Grid Mine)
(function () {
  'use strict';

  const GM = window.GM;
  const el = (id) => document.getElementById(id);
  const fmt = (n) => (n >= 1000 ? (n / 1000).toFixed(1) + 'K' : Math.floor(n).toString());
  const _renders = [];
  GM.onRender = { add: (fn) => _renders.push(fn), remove: (fn) => { const i = _renders.indexOf(fn); if (i >= 0) _renders.splice(i, 1); } };


  // ===== t15: collapse panels + layout-right =====
  const RIGHT = () => document.querySelector('.layout-right');
  function makePanel(title) {
    const p = document.createElement('div');
    p.className = 'panel';
    const h = document.createElement('h2');
    h.textContent = title;
    const body = document.createElement('div');
    body.className = 'panel-body';
    h.addEventListener('click', () => p.classList.toggle('collapsed'));
    p.appendChild(h);
    p.appendChild(body);
    if (RIGHT()) RIGHT().appendChild(p);
    else document.body.appendChild(p);
    return p;
  }

  let menuSlot = null; // {cellIdx, slotIdx} открытого меню

  function render() {
    const s = GM.state;
    const rates = GM.rates();
    if (GM.reveal) GM.reveal.apply();
    el('hero-gold').textContent = fmt(s.gold);
    // t29: golden badge
    let rateTxt = rates.gold.toFixed(1) + '/s';
    if (s.golden > 0) rateTxt += ' ⚡2x (' + Math.ceil(s.golden) + 's)';
    el('hero-rate').textContent = rateTxt;
    const hb = el('hero-badge');
    if (hb) { // t48: 👑 ascended
      if (s.ascended) { hb.textContent = '👑'; hb.classList.add('ascended'); }
      else if (hb.classList.contains('ascended')) { hb.textContent = '⚡ 2x'; hb.classList.remove('ascended'); }
      hb.classList.toggle('show', s.golden > 0 || !!s.ascended);
    }
    renderAuto();
    renderPrestige();
    renderMilestones();
    renderShop(); // t37
    renderTrees();
    renderCells();
    renderConversion();
    for (const r of GM.RESOURCES) {
      el('res-' + r.id).textContent = fmt(s.resources[r.id]);
      el('resrate-' + r.id).textContent = rates[r.id].toFixed(1) + '/s';
    }
    s.cells.forEach((cell, i) => renderCell(cell, i));
    if (menuSlot) renderMenu();
    if (GM.reveal) GM.reveal.firstAction(); // t16: после renderCell (slots пересозданы)
    for (const fn of _renders) fn(); // t33: tutorial render hook
  }

  function renderAuto() {
    const a = GM.automation;
    if (!a) return;
    const lvl = a.info();
    const nx = a.next();
    el('auto-level').textContent = lvl.name;
    const badge = el('auto-badge');
    if (badge) badge.textContent = 'L' + lvl.id + ' ×' + lvl.rateMult;
    const btn = el('auto-upgrade');
    if (nx) {
      const ac = GM.automation.costMult ? Math.ceil(nx.cost * GM.automation.costMult()) : nx.cost; // t46: Automation II -15%
      btn.textContent = 'L' + nx.id + ' ×' + nx.rateMult + ' (' + fmt(ac) + '🪙)';
      btn.disabled = GM.state.gold < ac;
    } else {
      btn.textContent = 'максимум';
      btn.disabled = true;
    }
  }

  function mountAutoPanel() {
    const p = makePanel('Автоматизация');
    p.dataset.key = 'auto';
    p.classList.add('collapsed'); // t16: collapsed по умолчанию
    p.querySelector('.panel-body').innerHTML = '<div class="auto-row"><span class="auto-badge" id="auto-badge"></span><span class="auto-level" id="auto-level"></span><button class="auto-btn" id="auto-upgrade"></button></div>';
    el('auto-upgrade').addEventListener('click', (e) => {
      e.stopPropagation();
      const r = GM.automation.upgrade();
      if (r.ok) toast('Автоматизация: ' + GM.automation.info().name);
      else toast(r.err);
      render();
    });
  }

  function renderCell(cell, cellIdx) {
    const grid = el('cell-slots' + (cellIdx > 0 ? '-' + cellIdx : ''));
    if (!grid) return;
    grid.innerHTML = '';
    const bonused = {};
    GM.bonusSlots().forEach((t) => { if (t.cellIdx === cellIdx) bonused[t.slotIdx] = t; });
    cell.slots.forEach((slot, i) => {
      const d = document.createElement('div');
      if (i === 0) {
        d.className = 'slot hub';
        d.textContent = '⬢';
        d.title = 'Хаб';
      } else {
        const t = bonused[i];
        let adj = t && t.partner.some((pp) => pp.cellIdx === cellIdx && pp.slotIdx === i);
        if (t) d.dataset.bonus = adj ? 'both' : (t.convRate ? 'conv' : 'self');
        d.className = 'slot' + (slot ? ' occupied' : '') + (t ? ' bonus' : '') + (adj ? ' adjacent' : '');
        const b = slot ? GM.buildingById[slot.type] : null;
        d.textContent = b ? b.icon : '·';
        let title = b ? b.name + ' L' + (slot.level||1) + ' · ' + b.rate + '/s' : 'Пустой слот — тапни, чтобы построить';
        if (i === 2 && slot && slot.type === 'gold_mine') title += ' · твоя первая добыча — тапай: +1 золото';
        if (t) title += (t.convRate ? ' · бонус: +50% конверсия' : ' · бонус: +' + Math.round((t.rate - 1) * 100) + '%');
        d.title = title;
        d.addEventListener('click', (e) => {
        e.stopPropagation();
        if (slot) {
          if (GM.ruins && GM.ruins.isRuined(GM.state, cellIdx, i)) { // t56: tap on ruins = -5s
            const r56t = GM.ruins.tap(GM.state, cellIdx, i);
            if (r56t.ok) { toast(r56t.cleared ? "💥 Ruins cleared! +" + r56t.reward + "🪙" : "💥 -" + GM.ruins.TAP_BONUS + "s (" + r56t.left + "s left)"); if (GM.sound) GM.sound.click(); render(); }
            return;
          }
          const g = GM.automation.clickBuilding(cellIdx, i);
          if (g > 0) {
            toast('+' + g + ' ' + GM.buildingById[slot.type].resource);
            if (GM.sound) GM.sound.click();
            // t20: +1 float над слотом
            const rr = d.getBoundingClientRect();
            spawnFloat(rr.left + rr.width / 2, rr.top + 6, '+' + g, slot.type === 'gold_mine');
            if (GM.particles) GM.particles.spawn(rr.left + rr.width / 2, rr.top + 6, 'sparkle', 5);
            if (GM._tutEvent) GM._tutEvent({ type: 'tap', cellIdx, slotIdx: i }); // t33
          }
        } else {
          toggleMenu(cellIdx, i, d);
        }
      });
      }
      grid.appendChild(d);
    });
  }

  // Меню зданий: тап по слоту → список 7 зданий; тап по зданию → построить
  function toggleMenu(cellIdx, slotIdx, slotEl) {
    if (menuSlot && menuSlot.cellIdx === cellIdx && menuSlot.slotIdx === slotIdx) {
      closeMenu();
      return;
    }
    menuSlot = { cellIdx, slotIdx, el: slotEl };
    renderMenu();
  }

  function renderMenu() {
    let m = el('slot-menu');
    if (!m) {
      m = document.createElement('div');
      m.id = 'slot-menu';
      m.className = 'slot-menu';
      document.body.appendChild(m);
    }
    const s = GM.state;
    const cell = s.cells[menuSlot.cellIdx];
    const slot = cell.slots[menuSlot.slotIdx];
    m.innerHTML = '<div class="slot-menu-title">Построить:</div>';
    if (slot) {
      // t25: upgrade row (L1-5, cost = base * 2^(level-1), rate x level)
      const maxed = slot.level >= GM.MAX_LEVEL;
      const uc = GM.upgradeCost(slot.type, slot.level);
      const afford = !maxed && s.gold >= uc;
      const row = document.createElement('div');
      row.className = 'slot-menu-item' + (afford ? '' : ' disabled');
      const b = GM.buildingById[slot.type];
      row.innerHTML = '<span class="mi-icon">⬆</span><span class="mi-name">' + b.icon + ' ' + b.name + ' L' + slot.level + '</span><span class="mi-rate">' +
        (maxed ? 'макс' : '→ L' + (slot.level + 1) + ' · rate x' + (slot.level + 1)) + '</span><span class="mi-cost">' + (maxed ? '—' : uc + '🪙') + '</span>';
      if (!maxed) row.addEventListener('click', (e) => {
        e.stopPropagation();
        const r = GM.upgrade(menuSlot.cellIdx, menuSlot.slotIdx);
        if (r.ok) {
          closeMenu();
          if (GM.sound) GM.sound.build();
          if (GM.particles) { const mEl = el('slot-menu'); const r2 = mEl && mEl.getBoundingClientRect(); if (r2) GM.particles.spawn(r2.left + r2.width / 2, r2.top + 40, 'dust', 8); }
          toast(b.icon + ' ' + b.name + ' L' + r.level);
        } else toast(r.err);
        render();
      });
      m.appendChild(row);
      // t52: merge row — если есть второй одинаковый слот в той же клетке
      if (GM.merge) {
        const pi = GM.merge.partnerOf(s, menuSlot.cellIdx, menuSlot.slotIdx);
        if (pi >= 0) {
          const mrow = document.createElement('div');
          mrow.className = 'slot-menu-item merge-btn';
          const mb = GM.buildingById[slot.type];
          mrow.innerHTML = '<span class="mi-icon">⚗</span><span class="mi-name">' + mb.icon + ' Слить L' + slot.level + '</span><span class="mi-rate">→ L' + (slot.level + 1) + (slot.level === 4 ? ' · 20% 💥' : '') + '</span><span class="mi-cost">—</span>';
          mrow.addEventListener('click', (e) => {
            e.stopPropagation();
            const r = GM.merge.merge(menuSlot.cellIdx, menuSlot.slotIdx, pi);
            if (r.ok) {
              closeMenu();
              if (GM.sound) GM.sound.milestone();
              if (GM.particles) { const mEl = el('slot-menu'); const rc = mEl && mEl.getBoundingClientRect(); if (rc) GM.particles.burst(rc.left + rc.width / 2, rc.top + 60); }
              toast(r.destroyed ? '💥 Слияние сгорело! Оба здания разрушены' : '⚗ Слияние: ' + r.name + ' L' + r.level);
              GM.save();
            } else toast(r.err);
            render();
          });
          m.appendChild(mrow);
        }
      }
      const sep = document.createElement('div');
      sep.className = 'slot-menu-sep';
      sep.textContent = '— построить заново —';
      m.appendChild(sep);
    }
    for (const b of GM.BUILDINGS) {
      const row = document.createElement('div');
      const afford = s.gold >= b.cost;
      const occupied = cell.slots[menuSlot.slotIdx] !== null;
      const locked = b.unlock && !(GM.trees && GM.trees.treeOwned(b.unlock));
      row.className = 'slot-menu-item' + ((afford && !occupied && !locked) ? '' : ' disabled');
      row.innerHTML = '<span class="mi-icon">' + b.icon + '</span><span class="mi-name">' +
        b.name + '</span><span class="mi-rate">' +
        (b.rate ? b.rate + '/s' : (locked ? '🔒 ' + GM.trees.byId[b.unlock].name : 'конверсия')) + '</span><span class="mi-cost">' + b.cost + '</span>';
      row.addEventListener('click', (e) => {
        e.stopPropagation();
        const r = GM.build(menuSlot.cellIdx, menuSlot.slotIdx, b.id);
        if (r.ok) {
          closeMenu();
          if (GM.sound) GM.sound.build();
          // t32: dust при build
          if (GM.particles) {
            const slotEl = el('cell-slots' + (menuSlot.cellIdx > 0 ? '-' + menuSlot.cellIdx : ''));
            const sd = slotEl && slotEl.children[menuSlot.slotIdx];
            const rc = sd && sd.getBoundingClientRect();
            if (rc) GM.particles.spawn(rc.left + rc.width / 2, rc.top + rc.height / 2, 'dust', 10);
          }
          // t20: scale-in + glow нового здания
          const slotEl = el('cell-slots' + (menuSlot.cellIdx > 0 ? '-' + menuSlot.cellIdx : ''));
          const sd = slotEl && slotEl.children[menuSlot.slotIdx];
          if (sd) sd.classList.add('building-new');
          if (GM._tutEvent) GM._tutEvent({ type: 'build', cellIdx: menuSlot.cellIdx, slotIdx: menuSlot.slotIdx }); // t33
        }
        else toast(r.err);
        render();
      });
      m.appendChild(row);
    }
    const slotEl = menuSlot.el;
    const r = slotEl.getBoundingClientRect();
    m.style.left = Math.min(r.left + r.width / 2, window.innerWidth - 150) + 'px';
    m.style.top = (r.bottom + 6) + 'px';
  }

  function closeMenu() {
    menuSlot = null;
    const m = el('slot-menu');
    if (m) m.innerHTML = '';
  }

  

  // ===== t08: дерево Добыча =====
  function mountTreeList(arr, title, icon) {
    const p = makePanel(title);
    p.dataset.key = 'trees'; // t16: id ставится только на первую
    p.classList.add('collapsed'); // t16: collapsed по умолчанию
    let rows = '';
    for (const n of arr) {
      rows += '<div class="tree-node" id="tree-' + n.id + '">' +
        '<span class="tn-name">' + n.name + '</span>' +
        '<span class="tn-desc">' + n.desc + '</span>' +
        '<button class="conv-btn tree-btn" id="treebuy-' + n.id + '"></button></div>';
    }
    p.querySelector('.panel-body').innerHTML = '<div class="tree-list">' + rows + '</div>';
    for (const n of arr) {
      document.getElementById('treebuy-' + n.id).addEventListener('click', (e) => {
        e.stopPropagation();
        const r = GM.trees.buyNode(n.id);
        toast(r.ok ? icon + ' ' + n.name : r.err);
        render();
      });
    }
  }

  function mountTreesPanel() {
    mountTreeList(GM.trees.TREE_INFRA, 'Инфраструктура', '🛣');
    mountTreeList(GM.trees.TREE_INDUSTRY, 'Промышленность', '🏭');
    mountTreeList(GM.trees.TREE_MINING, 'Добыча', '⛏');
  }

  function renderTree(arr) {
    const s = GM.state;
    for (const n of arr) {
      const owned = GM.trees.treeOwned(n.id);
      const nodeEl = document.getElementById('tree-' + n.id);
      const btn = document.getElementById('treebuy-' + n.id);
      if (!nodeEl) return;
      nodeEl.className = 'tree-node' + (owned ? ' owned' : '');
      const idx = arr.findIndex((t) => t.id === n.id);
      const prevOk = idx === 0 || GM.trees.treeOwned(arr[idx - 1].id);
      btn.disabled = owned || !prevOk || s.gold < n.cost;
      btn.textContent = owned ? '✓' : fmt(n.cost) + ' 🪙';
    }
  }

  function renderTrees() {
    if (!GM.trees) return;
    renderTree(GM.trees.TREE_MINING);
    renderTree(GM.trees.TREE_INDUSTRY);
    renderTree(GM.trees.TREE_INFRA);
  }

  function mountCellsPanel() {
    const p = makePanel('Клетки');
    p.dataset.key = 'cells';
    p.classList.add('collapsed'); // t16: collapsed по умолчанию
    p.querySelector('.panel-body').innerHTML = '<div class="cells-map" id="cells-map"></div><div class="cells-info" id="cells-info"></div><button class="auto-btn cells-buy" id="cells-buy"></button>';
    el('cells-buy').addEventListener('click', (e) => {
      e.stopPropagation();
      const r = GM.buyCell();
      if (r.ok) toast('⬢ Клетка ' + GM.cellCount() + ' захвачена!');
      else toast(r.err);
      render();
    });
  }

  function renderCells() {
    if (!GM.CELL_DEFS) return;
    const s = GM.state;
    const map = el('cells-map');
    if (!map) return;
    map.innerHTML = '';
    const n = GM.cellCount();
    for (let i = 0; i < 10; i++) {
      const d = document.createElement('div');
      d.className = 'cell-dot' + (i < n ? ' captured' : '') + (i === 0 ? ' hub' : '');
      const cb = GM.cellBonusAt ? GM.cellBonusAt(i) : null;
      d.textContent = i + 1;
      if (cb) d.classList.add('has-bonus');
      let title = i === 0 ? 'Клетка 1 — хаб' : 'Клетка ' + (i + 1);
      if (cb) title += ' · ' + cb.label;
      if (i < n) d.title = title;
      else d.title = title + ' — ' + (GM.CELL_DEFS[i - 1] ? fmt(GM.CELL_DEFS[i - 1].cost * (GM.trees ? GM.trees.cellCostMult() : 1)) : '?') + ' 🪙';
      map.appendChild(d);
    }
    const deb = GM.scaleDebuff();
    const mult = GM.cellMult();
    el('cells-info').textContent = '×' + mult.toFixed(2) + (deb < 1 ? ' · дебафф ×' + deb.toFixed(2) : '') + ' · ' + n + '/10';
    const nx = GM.nextCell();
    const btn = el('cells-buy');
    const nxCost = GM.cellCost ? GM.cellCost() : (nx ? nx.cost : 0);
    if (nx) {
      const ncb = GM.cellBonusAt ? GM.cellBonusAt(n) : null;
      btn.textContent = '⬢ Клетка ' + (n + 1) + ' · ' + (ncb ? ncb.label : '+' + Math.round((nx.bonus - 1) * 100) + '%') + ' (' + fmt(nxCost) + '🪙)';
      btn.disabled = s.gold < nxCost;
    } else {
      btn.textContent = 'максимум клеток';
      btn.disabled = true;
    }
  }

  function mountConversionPanel() {
    const p = makePanel('Конверсия');
    p.dataset.key = 'conv';
    p.classList.add('collapsed'); // t16: collapsed по умолчанию
    const body = p.querySelector('.panel-body');
    let rows = '';
    for (const r of GM.market.MARKET_RECIPES) {
      rows += '<div class="conv-row"><span class="conv-name" data-res="' + r.in + '">' + r.name + '</span><button class="conv-btn" data-rc="' + r.id + '">×1</button><button class="conv-btn" data-rb="' + r.id + '">×10</button><button class="conv-btn" data-rm="' + r.id + '">max</button></div>';
    }
    body.innerHTML = '<div class="conv-sub" id="conv-smithy">Smithy: 5 ⚙️ + 5 ⬛ → 1 🔧 (авто)</div>' +
      '<div class="conv-sub" id="conv-auto">Market: авто —</div>' +
      '<div id="conv-recipes">' + rows + '</div>' +
      '<div class="conv-back"><span class="conv-back-label">Buy-back: 100🪙 → 5 🪨</span><button class="conv-btn buy-back-btn" id="buy-back-btn">Купить</button></div>' +
      '<div class="conv-tools"><span class="conv-tools-label" id="conv-tools"></span><button class="conv-btn tool-btn" id="conv-buytool"></button></div>';
    p.querySelectorAll('.conv-btn[data-rc]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      const r = GM.market.marketConvert(b.dataset.rc, 1);
      if (r.ok) { if (GM.sound) GM.sound.convert(); heroPulse(); if (GM._tutEvent) GM._tutEvent({ type: 'convert' }); }
      toast(r.ok ? '💱 ' + r.done : r.err);
      render();
    }));
    p.querySelectorAll('.conv-btn[data-rm]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      const r = GM.market.marketConvert(b.dataset.rm, 1000);
      if (r.ok) { if (GM.sound) GM.sound.convert(); heroPulse(); if (GM._tutEvent) GM._tutEvent({ type: 'convert' }); }
      toast(r.ok ? '💱 ×' + r.done : r.err);
      render();
    }));
    // t47: ×10 bulk — batch из 10 рецептов (1 Market = 10, 2+ = 20)
    p.querySelectorAll('.conv-btn[data-rb]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      const r = GM.market.marketConvert(b.dataset.rb, GM.market.bulkMult());
      if (r.ok) { if (GM.sound) GM.sound.convert(); heroPulse(); if (GM._tutEvent) GM._tutEvent({ type: 'convert' }); }
      toast(r.ok ? '💱 ×' + r.done + (r.surplus > 1 ? ' (+5% surplus)' : '') : r.err);
      render();
    }));
    // t47: buy-back
    el('buy-back-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      const r = GM.market.buyBack();
      if (r.ok) { if (GM.sound) GM.sound.convert(); toast('🪨 +' + r.gain + ' stone (−' + r.cost + '🪙)'); }
      else toast(r.err);
      render();
    });
    el('conv-buytool').addEventListener('click', (e) => {
      e.stopPropagation();
      const r = GM.market.buyTool();
      toast(r.ok ? '🔧 ' + r.name : r.err);
      render();
    });
  }

  function renderConversion() {
    if (!GM.market) return;
    const s = GM.state;
    const m = GM.market;
    const sm = m.smithyCount();
    const mk = m.marketCount();
    const convMult = Math.round(((GM.convRate ? GM.convRate() : 1) - 1) * 100);
    el('conv-smithy').textContent = sm > 0
      ? 'Smithy ×' + sm + ' (+' + convMult + '% бонуса): 5 ⚙️ + 5 ⬛ → 1 🔧 · 🔧 ' + s.tools + ' · ' + Math.floor((s.smithyProgress || 0) * 100) + '%'
      : 'Smithy: 5 ⚙️ + 5 ⬛ → 1 🔧 (построй Smithy)';
    // t18: авто-конверсия — скорость Market
    const autoRate = m.marketAutoRate ? m.marketAutoRate() : 0;
    const bulkN = m.bulkMult ? m.bulkMult() : 10;
    for (const r of m.MARKET_RECIPES) {
      const mult = (mk > 0 ? 2 : 1) * (GM.trees && GM.trees.treeOwned('i2') ? 2 : 1);
      const can = s.resources[r.in] >= r.n * mult;
      const names = document.querySelector('.conv-row .conv-name[data-res="' + r.in + '"]') ||
        document.querySelector('.conv-row:has([data-rc="' + r.id + '"]) .conv-name');
      document.querySelectorAll('.conv-btn[data-rc="' + r.id + '"]')[0].disabled = !can;
      document.querySelectorAll('.conv-btn[data-rb="' + r.id + '"]')[0].disabled = !can;
      document.querySelectorAll('.conv-btn[data-rm="' + r.id + '"]')[0].disabled = !can;
      // t47: surplus badge — ресурс >100 → +5%
      if (names) names.innerHTML = r.name + (m.surplusActive(r.in) ? ' <span class="surplus-badge">+5%</span>' : '');
    }
    // t47: buy-back
    const bb = el('buy-back-btn');
    if (bb) bb.disabled = s.gold < m.BUY_BACK_COST;
    // t47: bulk count in auto line
    el('conv-auto').textContent = 'Market: авто ' + (autoRate > 0 ? autoRate + 'x/s' : '— (построй Market)') + ' · ×10 = ' + bulkN;
    const ti = m.toolInfo();
    el('conv-tools').textContent = '🔧 ' + s.tools + ' · rate +' + Math.round(ti.bonus * 100) + '%';
    const bt = el('conv-buytool');
    if (ti.next) {
      bt.textContent = '→ ' + ti.next.name + ' (' + fmt(ti.next.cost) + '🪙 + 1🔧)';
      bt.disabled = s.tools < 1 || s.gold < ti.next.cost;
    } else {
      bt.textContent = 'максимум';
      bt.disabled = true;
    }
  }

  // ===== t11: prestige =====

  // ===== t48: crystal shop + ascension =====
  function mountCrystalPanel() {
    const p = makePanel('Кристаллы');
    p.dataset.key = 'crystal';
    p.classList.add('collapsed');
    p.id = 'panel-crystal';
    p.querySelector('.panel-body').innerHTML =
      '<div class="crystal-info" id="crystal-info"></div>' +
      '<div class="crystal-list" id="crystal-list"></div>' +
      '<button class="ascend-btn" id="ascend-btn" style="display:none"></button>' +
      '<div class="crystal-warn" id="crystal-warn">Ascension: все здания L5, rate ×2, 👑 навсегда.</div>';
    el('crystal-list').innerHTML = GM.prestige.CRYSTAL_SHOP.map((it) =>
      '<div class="crystal-row" id="cshop-' + it.id + '">' +
      '<span class="cshop-name">' + it.icon + ' ' + it.name + '</span>' +
      '<span class="cshop-desc">' + it.desc + '</span>' +
      '<button class="cshop-btn" id="cshop-btn-' + it.id + '"></button>' +
      '</div>').join('');
    GM.prestige.CRYSTAL_SHOP.forEach((it) => {
      el('cshop-btn-' + it.id).addEventListener('click', (e) => {
        e.stopPropagation();
        const r = GM.prestige.buyCrystal(it.id);
        if (r.ok) {
          if (GM.sound) GM.sound.build();
          toast(it.icon + ' ' + it.name + ' (' + r.lvl + '/' + it.max + ')');
        } else if (GM.toast) GM.toast(r.err);
        render();
      });
    });
    el('ascend-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      if (!confirm('Ascend: 100 кристаллов → все здания L5, rate ×2, 👑 навсегда? Кристаллы сгорят.')) return;
      const r = GM.prestige.ascend();
      if (r.ok) { toast('👑 ASCENDED!'); if (GM.sound) GM.sound.milestone(); }
      else toast(r.err);
      render();
    });
  }

  function renderCrystalShop() {
    if (!GM.prestige) return;
    const s = GM.state;
    const info = el('crystal-info');
    const cgm = GM.prestige.crystalMults();
    info.textContent = '💎 ' + (s.crystals || 0) + ' · gold ×' + cgm.gold.toFixed(1) + ' · +' + cgm.extraCells + ' кл. · offline +' + cgm.offlineBonus / 3600 + 'h' + (s.ascended ? ' · 👑 ASCENDED' : '');
    GM.prestige.CRYSTAL_SHOP.forEach((it) => {
      const row = el('cshop-' + it.id);
      if (!row) return;
      const lvl = GM.prestige.cshopLvl(it.id);
      const btn = el('cshop-btn-' + it.id);
      btn.textContent = lvl >= it.max ? 'MAX' : it.cost + ' 💎';
      btn.disabled = (s.crystals || 0) < it.cost || lvl >= it.max;
      row.classList.toggle('maxed', lvl >= it.max);
    });
    const ab = el('ascend-btn');
    if (ab) {
      ab.style.display = GM.prestige.canAscend() ? '' : 'none';
      ab.textContent = '👑 ASCEND (100 💎)';
    }
  }

  function mountPrestigePanel() {
    const p = makePanel('Prestige');
    p.dataset.key = 'prestige';
    p.classList.add('collapsed'); // t16: collapsed по умолчанию
    p.querySelector('.panel-body').innerHTML = '<div class="prestige-info" id="prestige-info"></div>' +
      '<button class="prestige-btn" id="prestige-btn"></button>' +
      '<div class="prestige-warn" id="prestige-warn">Сброс: золото, ресурсы, здания, клетки. Остаётся: кристаллы, деревья.</div>';
    el('prestige-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      const gain = GM.prestige.calculateCrystals();
      if (gain < 1) { toast('нужно 1M золота за всё время'); return; }
      if (!confirm('Prestige: +' + gain + ' кристалл(ов)? Сбросим здания, ресурсы, клетки?')) return;
      const r = GM.prestige.prestige();
      if (r.ok) { if (GM.sound) GM.sound.prestige(); toast('💎 +' + r.gain + ' кристалл(ов), всего ' + r.total); }
      else toast(r.err);
      closeMenu();
      render();
    });
  }

  // ===== t28: milestones =====
  let lastMile = -1;
  function mountMilestonesPanel() {
    const p = makePanel('Milestones');
    p.dataset.key = 'milestones';
    p.classList.add('collapsed');
    p.querySelector('.panel-body').innerHTML = '<div class="mile-list" id="mile-list"></div><div class="mile-info" id="mile-info"></div>';
  }

  function renderMilestones() {
    if (!GM.prestige) return;
    const s = GM.state;
    if (!Array.isArray(s.milestones)) s.milestones = GM.prestige.MILESTONES.map(() => false);
    const list = el('mile-list');
    if (list && list.children.length !== s.milestones.length) {
      list.innerHTML = s.milestones.map((done, i) =>
        '<div class="mile-row' + (done ? ' done' : '') + '">' + (done ? '✅' : '⬜') + ' ' + fmt(GM.prestige.MILESTONES[i]) + ' 🪙</div>').join('');
    }
    const info = el('mile-info');
    if (info) info.textContent = s.milestones.filter(Boolean).length + '/' + s.milestones.length + ' · gold ×' + GM.prestige.milestoneMult().toFixed(2);
  }

  function renderPrestige() {
    if (!GM.prestige) return;
    const s = GM.state;
    const gain = GM.prestige.calculateCrystals();
    const mult = GM.prestige.crystalMult();
    el('prestige-info').textContent = '💎 ' + (s.crystals || 0) + ' · rate ×' + mult.toFixed(1) +
      ' · ' + fmt(s.totalGold) + '/1M золота за всё время' +
      (gain >= 1 ? ' · +' + gain + ' кристалл(ов) доступно' : '');
    const btn = el('prestige-btn');
    btn.textContent = gain >= 1 ? '💎 Prestige (+' + gain + ')' : 'Prestige (нужно 1M)';
    btn.disabled = gain < 1;
    renderCrystalShop(); // t48
  }

  // ===== t36: achievements =====
  function mountAchievementsPanel() {
    const p = makePanel('Достижения');
    p.dataset.key = 'ach';
    p.classList.add('collapsed');
    const body = p.querySelector('.panel-body');
    body.innerHTML = '<div class="ach-grid" id="ach-grid"></div><div class="ach-info" id="ach-info"></div>';
    for (const a of GM.achievements.list) {
      const d = document.createElement('div');
      d.id = 'ach-' + a.id;
      d.className = 'ach-item locked';
      d.innerHTML = '<span class="ach-icon">' + a.icon + '</span><span class="ach-name">' + a.name + '</span><span class="ach-desc">' + a.desc + '</span>';
      body.insertBefore(d, body.querySelector('.ach-info'));
    }
  }

  function renderAchievements() {
    if (!GM.achievements) return;
    const s = GM.state;
    const st = s.achievements || {};
    for (const a of GM.achievements.list) {
      const d = document.getElementById('ach-' + a.id);
      if (d) d.className = 'ach-item' + (st[a.id] ? ' active' : ' locked');
    }
    const info = document.getElementById('ach-info');
    if (info) info.textContent = GM.achievements.count() + '/' + GM.achievements.list.length;
  }


  // ===== t41: quests =====
  function mountQuestsPanel() {
    if (!GM.quests) return;
    const p = makePanel('Квесты');
    p.dataset.key = 'quests';
    const body = p.querySelector('.panel-body');
    body.innerHTML = '<div class="quest-list" id="quest-list"></div><div class="quest-info" id="quest-info"></div>';
    for (const q of GM.quests.list) {
      const d = document.createElement('div');
      d.id = 'quest-' + q.id;
      d.className = 'quest-item';
      d.innerHTML = '<span class="quest-icon">' + q.icon + '</span><span class="quest-name">' + q.name + '</span><span class="quest-desc">' + q.desc + '</span><span class="quest-reward">+' + q.reward.gold + '🪙</span>';
      body.insertBefore(d, body.querySelector('.quest-info'));
    }
    renderQuests();
  }

  function renderQuests() {
    if (!GM.quests) return;
    const s = GM.state;
    const st = (s.quests && s.quests.done) || {};
    for (const q of GM.quests.list) {
      const d = document.getElementById('quest-' + q.id);
      if (d) d.classList.toggle('done', !!st[q.id]);
    }
    const info = document.getElementById('quest-info');
    if (info) info.textContent = GM.quests.count() + '/' + GM.quests.list.length;
  }

  // ===== t37: shop =====
  function mountShopPanel() {
    if (!GM.shop) return;
    const p = makePanel('Shop');
    p.dataset.key = 'shop';
    const body = p.querySelector('.panel-body');
    body.innerHTML = '<div class="shop-grid" id="shop-grid"></div>';
    for (const it of GM.shop.ITEMS) {
      const d = document.createElement('div');
      d.id = 'shop-' + it.id;
      d.className = 'shop-item';
      d.innerHTML = '<span class="shop-icon">' + it.icon + '</span><span class="shop-name">' + it.name + '</span><span class="shop-desc">' + it.desc + '</span><span class="shop-lvl"></span><button class="shop-buy"></button>';
      body.appendChild(d);
      d.querySelector('.shop-buy').addEventListener('click', (e) => {
        e.stopPropagation();
        const r = GM.shop.buy(it.id);
        if (r.ok) {
          if (GM.sound) GM.sound.build();
          toast('🛒 ' + it.name + ' L' + r.lvl);
          renderShop();
        }
      });
    }
  }

  function renderShop() {
    if (!GM.shop) return;
    for (const it of GM.shop.ITEMS) {
      const d = document.getElementById('shop-' + it.id);
      if (!d) continue;
      const l = GM.shop.lvl(it.id);
      d.classList.toggle('max', l >= it.max);
      d.querySelector('.shop-lvl').textContent = 'L' + l + (it.max ? '/' + it.max : '');
      const btn = d.querySelector('.shop-buy');
      if (l >= it.max) { btn.textContent = 'макс'; btn.disabled = true; }
      else { const c = GM.shop.cost(it.id); btn.textContent = GM.state.gold >= c ? c + '🪙' : c + '🪙'; btn.disabled = GM.state.gold < c; }
    }
  }

  function mountSoundBtn() {
    const b = document.createElement('button');
    b.id = 'sound-btn';
    b.className = 'sound-btn';
    b.textContent = GM.sound && GM.sound.isEnabled() ? '🔊' : '🔇';
    b.classList.toggle('off', !(GM.sound && GM.sound.isEnabled()));
    b.title = 'Звук (t31)';
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const on = GM.sound.toggle();
      b.textContent = on ? '🔊' : '🔇';
      b.classList.toggle('off', !on);
      if (GM.state) GM.state.soundMuted = !on;
    });
    document.body.appendChild(b);
  }

  function toast(msg) {
    let t = el('toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'toast';
      t.className = 'toast';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._to);
    t._to = setTimeout(() => t.classList.remove('show'), 1500);
  }

  // t20: feedback — float +N при тапе по зданию
  function spawnFloat(x, y, text, gold) {
    if (typeof document === 'undefined') return;
    const f = document.createElement('div');
    f.className = 'float-text' + (gold ? ' gold' : '');
    f.textContent = text;
    f.style.left = x + 'px';
    f.style.top = y + 'px';
    document.body.appendChild(f);
    setTimeout(() => f.remove(), 520);
  }
  // t20: pulse hero-gold при конверсии
  function heroPulse() {
    const h = el('hero-gold');
    if (!h) return;
    h.classList.remove('pulse');
    void h.offsetWidth;
    h.classList.add('pulse');
  }

  let last = Date.now();
  function tick() {
    const now = Date.now();
    const dt = (now - last) / 1000;
    last = now;
    const s = GM.state;
    const rates = GM.rates();
    // t10 f3: Логистика — мягкий cap: rate > cap → ×1.5 (base 100/с)
    const rc = GM.trees ? GM.trees.rateCap() : null;
    const smult = GM.shop ? GM.shop.storageMult() : 1; // t37: storage cap
    let earned = 0;
    // t49: погода — день/ночь, смена режимов
    if (GM.weather) GM.weather.tick(dt);
    // t29: golden event — chance 1%/tick, 2x gold на 60s
    if (GM.prestige) {
      const triggered = GM.prestige.goldenTick(dt);
      if (triggered) {
        toast('⚡ Золотое событие: 2x gold 60s!');
        if (GM.sound) GM.sound.golden();
        if (GM.particles) GM.particles.burst(window.innerWidth / 2, 80); // t32: burst
      }
    }
    const gm = (GM.prestige ? GM.prestige.goldenMult() : 1) * (GM.crafting ? GM.crafting.goldMult() : 1); // t44: ingot +10% gold
    for (const r of GM.RESOURCES) {
      let v = rates[r.id];
      if (r.id === 'gold') v *= gm; // t29: 2x gold
      if (rc && v > rc.cap * smult) v = rc.cap * smult * rc.soft; // t37: storage
      if (r.id === 'gold') { if (GM.shop) v += GM.shop.autoclickRate() * gm; s.gold += v * dt; earned += v * dt; } // t37: autoclick
    if (GM.syndicate) { const syn = GM.syndicate.income(s); s.gold += syn * dt; s.totalGold = (s.totalGold || 0) + syn * dt; } // t42: syndicate
      else {
        s.resources[r.id] += v * dt;
        if (GM.achievements) { if (!s.totals) s.totals = { stone: 0, wood: 0, iron: 0, coal: 0, tools: 0 }; s.totals[r.id] = (s.totals[r.id] || 0) + v * dt; } // t36
      }
    }
    if (GM.prestige) {
      GM.prestige.addEarned(earned);
      const unlocked = GM.prestige.checkMilestones(); // t28
      if (unlocked.length) {
        lastMile = unlocked[unlocked.length - 1];
        toast('🏆 Milestone: ' + fmt(GM.prestige.MILESTONES[lastMile]) + ' 🪙 (+5% gold)');
        if (GM.sound) GM.sound.milestone();
      }
    }
    if (GM.market) {
      const made = GM.market.smithyTick(dt);
      if (made > 0) {
        toast('🔧 +1 инструмент');
        if (GM.achievements) { if (!s.totals) s.totals = { stone: 0, wood: 0, iron: 0, coal: 0, tools: 0 }; s.totals.tools = (s.totals.tools || 0) + made; } // t36
      }
      GM.market.marketAutoTick(dt);
    }
    // t36: achievements — проверка условий, награды, toast
    // t39: boss event — 0.5%/tick spawn, 5min cooldown
    if (GM.boss) {
      GM.boss.tick(dt);
      if (!GM.boss.active()) {
        const spawned = GM.boss.spawn();
        if (spawned) {
          toast(spawned.icon + ' BOSS: ' + spawned.name + ' — плати или бей!');
          if (GM.sound) GM.sound.golden();
        }
      }
    }
    if (GM.achievements) {
      const unlocked = GM.achievements.tick();
      if (unlocked.length) {
        toast('🏆 ' + unlocked[unlocked.length - 1].name + ' (+' + unlocked[unlocked.length - 1].reward.gold + '🪙)');
        if (GM.sound) GM.sound.milestone();
        renderAchievements();
      }
    }
    if (GM.contraband) { // t43: контрабанда
      GM.contraband.tick(dt);
      if (!GM.contraband.active() && !GM.boss.active()) {
        if (GM.contraband.spawn()) {
          toast('🚚 Контрабанда! Trade или Smuggle?');
          if (GM.sound) GM.sound.golden();
        }
      }
    }
    if (GM.taxes) { // t53: налог 24h
      const t53 = GM.taxes.tick();
      if (t53 > 0) {
        toast('🏛 Налог: -' + t53 + '🪙');
      }
    }
    if (GM.elite) { // t54: элитные квесты (24h timer, reward ×5)
      const r54 = GM.elite.tick();
      if (r54.activated) toast('⭐ Элитный квест: ' + r54.activated.name + ' — 24h!');
      if (r54.expired.length) toast('⏳ Элитный квест не выполнен: ' + r54.expired[0].name);
      if (r54.completed.length) {
        toast('⭐ Элита: ' + r54.completed[0].name + ' (+' + r54.completed[0].reward.gold + '🪙)');
        if (GM.sound) GM.sound.milestone();
      }
    }
    if (GM.crafting) GM.crafting.tick(dt); // t44: сброс бафов
    if (GM.mutation) { // t51: мутация — spawn 0.1%/tick после cooldown
      const spawned = GM.mutation.tick(dt);
      if (spawned) {
        const st = GM.mutation.state(GM.state);
        toast(st.burnUntil > Date.now() ? '🔥 Мутация сгорела! ×0.5 30s' : '🧬 Мутация! ×3 rate — ' + GM.mutation.buildingName());
        if (GM.sound) GM.sound.golden();
        if (GM.particles) GM.particles.burst(window.innerWidth / 2, 80);
      }
    if (GM.ruins) { // t56: ruins
      const r56 = GM.ruins.tick(dt, GM.state);
      if (r56.spawned) {
        toast("💥 Ruins! " + GM.ruins.buildingName(GM.state, r56.spawned.cellIdx, r56.spawned.slotIdx) + " — tap: -5s");
        if (GM.sound) GM.sound.golden();
        if (GM.particles) GM.particles.burst(window.innerWidth / 2, 80);
      }
      if (r56.cleared) { render(); }
    }
    }
    if (GM.quests) {
      const done = GM.quests.tick();
      if (done.length) {
        toast('🎯 Квест: ' + done[done.length - 1].name + ' (+' + done[done.length - 1].reward.gold + '🪙)');
        if (GM.sound) GM.sound.milestone();
        renderQuests();
      }
    }
    render();
  }

  function init() {
    GM.load();
    GM.mountResPanel();
    if (GM.offline) {
      GM.offline.setToast(toast);
      GM.offline.mountSavePanel();
      GM.offline.mountOfflinePanel();
      // t30: текст toast "Offline: 2h 15m → +500 res"
      GM.offlineFmt = (r) => 'Offline: ' + GM.offline.fmtDuration(r.seconds) + ' → +' + Math.floor(r.total).toLocaleString('ru-RU') + ' res';
      GM.offlineRender = () => GM.offline.renderOffline();
      GM.offline.applyOfflineUI();
      if (GM.sound) GM.sound.offline();
    }
    // t21: toast, если старому save добавлен Gold Mine (один раз)
    if (GM.migrationToast) {
      const m = GM.migrationToast();
      if (m) { GM.migrationDone(); toast(m); }
    }
    mountTreesPanel();
    mountCellsPanel();
    mountAutoPanel();
    mountConversionPanel();
    mountPrestigePanel();
    mountCrystalPanel(); // t48
    mountMilestonesPanel();
    mountAchievementsPanel(); // t36
    mountQuestsPanel(); // t41
    mountShopPanel(); // t37
    if (GM.daily) GM.daily.mount(); // t38: daily bonus
    if (GM.boss) GM.boss.mount(); // t39: boss event
    if (GM.syndicate) GM.syndicate.mount(); // t42: syndicate
    if (GM.contraband) GM.contraband.mount(); // t43: контрабанда
    if (GM.crafting) GM.crafting.mount(); // t44: крафт
    if (GM.research) GM.research.mount(); // t46: наука
    if (GM.weather) GM.weather.mount(); // t49: погода
    if (GM.mutation) GM.mutation.mount(); // t51: мутация
    if (GM.merge) GM.merge.mount(); // t52: слияние
    if (GM.taxes) GM.taxes.mount(); // t53: налоги
    if (GM.elite) GM.elite.mount(); // t54: элитные квесты
    if (GM.ruins) GM.ruins.mount(); // t56: ruins
    renderAchievements();
    mountSoundBtn();
    if (GM.share) GM.share.mount(toast); // t34: share-карточка + текст
    if (GM.particles) GM.particles.start(); // t32: canvas overlay
    // t16: id для reveal-панелей (после всех mount — data-key уже стоит)
    document.querySelectorAll('.panel[data-key]').forEach((p) => { if (!p.id) p.id = 'panel-' + p.dataset.key; });
    if (GM.reveal) GM.reveal.toast(toast); // t16: toast при показе панели
    GM.toast = toast; // t33: hook для tutorial
    if (GM.tutorial) GM.tutorial.start(); // t33: онбординг (только первый раз)
    document.addEventListener('click', (e) => {
      if (e.target.closest && e.target.closest('#slot-menu')) return;
      closeMenu();
    });
    render();
    setInterval(tick, 250);
    setInterval(GM.save, 30000); // t12: auto-save 30с
    window.addEventListener('beforeunload', GM.save);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
