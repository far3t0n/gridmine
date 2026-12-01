// main.js — init, loop, render (Grid Mine)
(function () {
  'use strict';

  const GM = window.GM;
  const el = (id) => document.getElementById(id);
  const fmt = (n) => (n >= 1000 ? (n / 1000).toFixed(1) + 'K' : Math.floor(n).toString());

  let menuSlot = null; // {cellIdx, slotIdx} открытого меню

  function render() {
    const s = GM.state;
    const rates = GM.rates();
    el('hero-gold').textContent = fmt(s.gold);
    el('hero-rate').textContent = rates.gold.toFixed(1) + '/s';
    el('res-stone').textContent = fmt(s.resources.stone);
    el('res-wood').textContent = fmt(s.resources.wood);
    el('res-iron').textContent = fmt(s.resources.iron);
    el('res-coal').textContent = fmt(s.resources.coal);
    s.cells.forEach((cell, i) => renderCell(cell, i));
    if (menuSlot) renderMenu();
  }

  function renderCell(cell, cellIdx) {
    const grid = el('cell-slots' + (cellIdx > 0 ? '-' + cellIdx : ''));
    if (!grid) return;
    grid.innerHTML = '';
    cell.slots.forEach((slot, i) => {
      const d = document.createElement('div');
      if (i === 0) {
        d.className = 'slot hub';
        d.textContent = '⬢';
        d.title = 'Хаб';
      } else {
        d.className = 'slot' + (slot ? ' occupied' : '');
        const b = slot ? GM.buildingById[slot.type] : null;
        d.textContent = b ? b.icon : '·';
        d.title = b ? b.name + ' ' + b.rate + '/s' : 'Пустой слот — тапни, чтобы построить';
        d.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleMenu(cellIdx, i, d);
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
    m.innerHTML = '<div class="slot-menu-title">Построить:</div>';
    for (const b of GM.BUILDINGS) {
      const row = document.createElement('div');
      const afford = s.gold >= b.cost;
      const occupied = cell.slots[menuSlot.slotIdx] !== null;
      row.className = 'slot-menu-item' + ((afford && !occupied) ? '' : ' disabled');
      row.innerHTML = '<span class="mi-icon">' + b.icon + '</span><span class="mi-name">' +
        b.name + '</span><span class="mi-rate">' +
        (b.rate ? b.rate + '/s' : 'конверсия') + '</span><span class="mi-cost">' + b.cost + '</span>';
      row.addEventListener('click', (e) => {
        e.stopPropagation();
        const r = GM.build(menuSlot.cellIdx, menuSlot.slotIdx, b.id);
        if (r.ok) closeMenu();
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

  let last = Date.now();
  function tick() {
    const now = Date.now();
    const dt = (now - last) / 1000;
    last = now;
    const s = GM.state;
    const rates = GM.rates();
    s.resources.stone += rates.stone * dt;
    s.resources.wood += rates.wood * dt;
    s.resources.iron += rates.iron * dt;
    s.resources.coal += rates.coal * dt;
    s.gold += rates.gold * dt;
    render();
  }

  function init() {
    GM.load();
    document.addEventListener('click', (e) => {
      if (e.target.closest && e.target.closest('#slot-menu')) return;
      closeMenu();
    });
    render();
    setInterval(tick, 250);
    setInterval(GM.save, 5000);
    window.addEventListener('beforeunload', GM.save);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
