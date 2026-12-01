// main.js — init, loop, render (Grid Mine)
(function () {
  'use strict';

  const GM = window.GM;
  const el = (id) => document.getElementById(id);
  const fmt = (n) => (n >= 1000 ? (n / 1000).toFixed(1) + 'K' : Math.floor(n).toString());

  function render() {
    const s = GM.state;
    el('hero-gold').textContent = fmt(s.gold);
    el('hero-rate').textContent = GM.goldRate().toFixed(1) + '/s';
    el('res-stone').textContent = fmt(s.resources.stone);
    el('res-wood').textContent = fmt(s.resources.wood);
    el('res-iron').textContent = fmt(s.resources.iron);
    el('res-coal').textContent = fmt(s.resources.coal);
    renderCell(s.cells[0]);
  }

  function renderCell(cell) {
    const grid = el('cell-slots');
    grid.innerHTML = '';
    cell.slots.forEach((slot, i) => {
      const d = document.createElement('div');
      d.className = 'slot' + (slot ? ' occupied' : '');
      if (i === 0) {
        d.classList.add('hub');
        d.textContent = '⬢';
        d.title = 'Хаб';
      } else {
        d.textContent = slot ? '▣' : '·';
        d.title = slot ? slot.type : 'Пустой слот';
      }
      grid.appendChild(d);
    });
  }

  let last = Date.now();
  function tick() {
    const now = Date.now();
    const dt = (now - last) / 1000;
    last = now;
    const s = GM.state;
    s.gold += GM.goldRate() * dt;
    render();
  }

  function init() {
    GM.load();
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
