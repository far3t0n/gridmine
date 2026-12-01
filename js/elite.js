// elite.js — t54: элитные квесты (5 штук, 24h timer, reward ×5, после 10 обычных)
(function () {
  'use strict';
  const GM = (window.GM = window.GM || {});
  const WINDOW = 24 * 3600 * 1000; // 24h на выполнение
  const REQ_NORMAL = 10;           // нужно 10 обычных квестов

  function countBuildings(s) {
    let n = 0;
    (s.cells || []).forEach((c) => (c.slots || []).forEach((sl) => { if (sl && sl.type !== 'hub') n++; }));
    return n;
  }

  // 5 элитных: id, name, icon, desc, check(s), progress(s), reward:{gold}
  const LIST = [
    { id: 'e1', name: 'Золотой запас',   icon: '💰', desc: '10K золота за всё время',    check: (s) => (s.totalGold || 0) >= 10000,    progress: (s) => Math.min(1, (s.totalGold || 0) / 10000),   reward: { gold: 10000 } },
    { id: 'e2', name: 'Мегаполис',       icon: '🏙', desc: '75 зданий',                  check: (s) => countBuildings(s) >= 75,        progress: (s) => Math.min(1, countBuildings(s) / 75),         reward: { gold: 15000 } },
    { id: 'e3', name: 'Пять земель',     icon: '⬢',  desc: '5 клеток',                   check: (s) => GM.cellCount() >= 5,            progress: (s) => Math.min(1, GM.cellCount() / 5),             reward: { gold: 20000 } },
    { id: 'e4', name: 'Трижды рождённый', icon: '💎', desc: '3 prestige',                 check: (s) => (s.prestiges || 0) >= 3,        progress: (s) => Math.min(1, (s.prestiges || 0) / 3),         reward: { gold: 25000 } },
    { id: 'e5', name: 'Кроesus',        icon: '👑', desc: '100K золота за всё время',   check: (s) => (s.totalGold || 0) >= 100000,   progress: (s) => Math.min(1, (s.totalGold || 0) / 100000),   reward: { gold: 50000 } },
  ];

  function d() {
    const s = GM.state;
    if (!s.elite || typeof s.elite !== 'object') s.elite = {};
    if (!s.elite.done || typeof s.elite.done !== 'object') s.elite.done = {};
    if (s.elite.activeId !== undefined && s.elite.activeId !== null && !LIST.some((q) => q.id === s.elite.activeId)) s.elite.activeId = null;
    if (typeof s.elite.activeUntil !== 'number') s.elite.activeUntil = 0;
    if (typeof s.elite.failUntil !== 'number') s.elite.failUntil = 0;
    return s;
  }

  function nextPending() {
    const s = d();
    for (const q of LIST) if (!s.elite.done[q.id]) return q;
    return null;
  }

  function active() {
    const s = d();
    if (!s.elite.activeId) return null;
    const q = LIST.find((x) => x.id === s.elite.activeId) || null;
    return q && q.id === s.elite.activeId ? q : null;
  }

  function fmt(ms) {
    if (ms <= 0) return '';
    const h = Math.floor(ms / 3600000), m = Math.floor(ms % 3600000 / 60000);
    return h > 0 ? h + 'ч ' + m + 'м' : m + 'м';
  }

  // tick из main.js: активация/таймаут/проверка. Возвращает {completed:[q], expired:[q]}.
  function tick() {
    const s = d();
    const now = Date.now();
    const out = { completed: [], expired: [] };
    // 1: активный истёк?
    if (s.elite.activeId && now >= s.elite.activeUntil) {
      const q = LIST.find((x) => x.id === s.elite.activeId);
      s.elite.activeId = null;
      s.elite.activeUntil = 0;
      s.elite.failUntil = now + WINDOW; // новый через 24h
      out.expired.push(q);
    }
    // 2: нет активного, не на cooldown, 10 обычных done, есть следующий → активировать
    if (!s.elite.activeId && now >= (s.elite.failUntil || 0)) {
      const normalDone = GM.quests ? GM.quests.count() : (Object.keys((s.quests && s.quests.done) || {}).length);
      const q = nextPending();
      if (normalDone >= REQ_NORMAL && q) {
        s.elite.activeId = q.id;
        s.elite.activeUntil = now + WINDOW;
        out.activated = q;
      }
    }
    // 3: активный выполнен?
    const a = active();
    if (a) {
      let ok = false;
      try { ok = a.check(s); } catch (e) { ok = false; }
      if (ok) {
        s.elite.done[a.id] = now;
        s.elite.activeId = null;
        s.elite.activeUntil = 0;
        if (a.reward && a.reward.gold) { s.gold += a.reward.gold; s.totalGold += a.reward.gold; }
        out.completed.push(a);
      }
    }
    return out;
  }

  function timeLeft(now) {
    const s = d();
    if (!s.elite.activeId || !s.elite.activeUntil) return 0;
    return Math.max(0, s.elite.activeUntil - (now || Date.now()));
  }

  // UI
  let panel, infoEl, badge, bodyEl;
  function render() {
    if (!panel) return;
    const s = d();
    const a = active();
    if (badge) badge.classList.toggle('show', !!a);
    if (!bodyEl) return;
    let html = '';
    for (const q of LIST) {
      const done = !!s.elite.done[q.id];
      const isActive = a && a.id === q.id;
      html += '<div class="elite-item' + (done ? ' done' : '') + (isActive ? ' active' : '') + '" id="elite-' + q.id + '">' +
        '<span class="elite-icon">' + q.icon + '</span>' +
        '<span class="elite-name">' + q.name + '</span>' +
        '<span class="elite-desc">' + q.desc + '</span>' +
        '<span class="elite-reward">+' + fmtNum(q.reward.gold) + '🪙</span>' +
        '<span class="elite-status">' + (done ? '✔' : (isActive ? fmt(timeLeft()) : '')) + '</span>' +
        '</div>';
    }
    const normalDone = GM.quests ? GM.quests.count() : (Object.keys((s.quests && s.quests.done) || {}).length);
    const doneN = Object.keys(s.elite.done).length;
    html += '<div class="elite-info">' + doneN + '/' + LIST.length + ' · нужны 10/10 обычных (' + normalDone + '/10)' +
      (a ? ' · ⏳ ' + fmt(timeLeft()) : '') + '</div>';
    bodyEl.innerHTML = html;
  }

  function fmtNum(n) { return n >= 1000 ? (n / 1000) + 'K' : '' + n; }

  function mount() {
    if (panel) return;
    badge = document.createElement('div');
    badge.id = 'elite-badge';
    badge.className = 'elite-badge';
    badge.textContent = '⭐';
    const hero = document.querySelector('.hero');
    if (hero) hero.appendChild(badge);
    const p = document.createElement('div');
    p.className = 'panel elite-panel';
    p.dataset.key = 'elite';
    p.innerHTML = '<h2>⭐ Элита</h2><div class="panel-body" id="elite-body"></div>';
    const right = document.querySelector('.layout-right');
    if (right) right.appendChild(p);
    else document.body.appendChild(p);
    panel = p;
    bodyEl = p.querySelector('#elite-body');
    if (GM.onRender) GM.onRender.add(render);
    render();
  }

  GM.elite = { WINDOW, REQ_NORMAL, list: LIST, tick, mount, active, timeLeft, nextPending };
})();
