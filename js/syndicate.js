// syndicate.js — t42: Синдикат (гильдия, пассивный доход, 4 ранга)
// Игрок платит gold → ранг → +gold/s в main.tick. Ранг не сбрасывается при prestige.
(function () {
  'use strict';
  const GM = (window.GM = window.GM || {});

  const RANKS = [
    { id: 'trainee',   name: 'Trainee',   icon: '🧢', cost: 0,     income: 1 },
    { id: 'member',    name: 'Member',    icon: '🎖', cost: 1000,  income: 5 },
    { id: 'veteran',   name: 'Veteran',   icon: '🛡', cost: 10000, income: 20 },
    { id: 'executive', name: 'Executive', icon: '👑', cost: 100000, income: 75 },
  ];

  function rank(s) {
    s = s || GM.state;
    if (typeof s.syndicate !== 'number') s.syndicate = 0; // migration: нет → 0
    if (s.syndicate < 0) s.syndicate = 0;
    if (s.syndicate >= RANKS.length) s.syndicate = RANKS.length - 1;
    return s.syndicate;
  }

  function info(s) {
    s = s || GM.state;
    const i = rank(s);
    return RANKS[i];
  }

  function income(s) {
    return info(s).income;
  }

  function upgradeCost(s) {
    s = s || GM.state;
    const i = rank(s);
    if (i >= RANKS.length - 1) return Infinity;
    return RANKS[i + 1].cost;
  }

  function upgrade(s) {
    s = s || GM.state;
    const i = rank(s);
    if (i >= RANKS.length - 1) return { ok: false, err: 'максимальный ранг' };
    const c = RANKS[i + 1].cost;
    if (s.gold < c) return { ok: false, err: 'мало золота: нужно ' + c + '🪙' };
    s.gold -= c;
    s.syndicate = i + 1;
    return { ok: true, rank: s.syndicate, name: RANKS[s.syndicate].name };
  }

  // ===== UI =====
  let panel, rankEl, incomeEl, nextEl, btn;
  function render() {
    if (!panel) return;
    const s = GM.state;
    const i = rank(s);
    const cur = RANKS[i];
    const maxed = i >= RANKS.length - 1;
    rankEl.textContent = cur.icon + ' ' + cur.name;
    incomeEl.textContent = '+' + cur.income + ' gold/s';
    if (maxed) {
      nextEl.textContent = 'MAX';
      btn.disabled = true;
      btn.textContent = '👑 Executive';
    } else {
      const nx = RANKS[i + 1];
      nextEl.textContent = 'Далее: ' + nx.icon + ' ' + nx.name + ' (+' + nx.income + '/s) за ' + nx.cost.toLocaleString('ru-RU') + '🪙';
      btn.disabled = s.gold < nx.cost;
      btn.textContent = '⬆ ' + nx.name + ' (' + nx.cost.toLocaleString('ru-RU') + '🪙)';
    }
  }

  function mount() {
    if (panel) return;
    const p = document.createElement('div');
    p.className = 'panel syn-panel';
    p.dataset.key = 'syndicate';
    p.innerHTML = '<h2>🤝 Синдикат</h2><div class="panel-body">' +
      '<div class="syn-rank" id="syn-rank"></div>' +
      '<div class="syn-income" id="syn-income"></div>' +
      '<div class="syn-next" id="syn-next"></div>' +
      '<button class="syn-btn" id="syn-btn"></button></div>';
    const right = document.querySelector('.layout-right');
    if (right) right.appendChild(p);
    panel = p;
    rankEl = p.querySelector('#syn-rank');
    incomeEl = p.querySelector('#syn-income');
    nextEl = p.querySelector('#syn-next');
    btn = p.querySelector('#syn-btn');
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const r = upgrade(GM.state);
      if (r.ok) {
        if (GM.toast) GM.toast('🤝 Синдикат: ранг ' + r.name + '!');
        if (GM.sound) GM.sound.milestone();
        if (GM.particles) GM.particles.burst(window.innerWidth / 2, 80);
        GM.save();
      } else if (r.err && GM.toast) GM.toast('❌ ' + r.err);
      render();
    });
    if (GM.onRender) GM.onRender.add(render);
    render();
  }

  GM.syndicate = { RANKS, rank, info, income, upgradeCost, upgrade, mount };
})();
