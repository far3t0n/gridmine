// daily.js — t38: ежедневный бонус (free gold, streak)
(function () {
  'use strict';
  const GM = (window.GM = window.GM || {});
  const DAY = 20 * 3600 * 1000;    // >20h — доступен
  const STREAK_LOSS = 48 * 3600 * 1000; // >48h — streak сброс

  function d() {
    const s = GM.state;
    if (!s.daily || typeof s.daily !== 'object') s.daily = { lastClaim: 0, streak: 0 };
    return s.daily;
  }

  function reward(streak) { return Math.floor(500 * (1 + streak * 0.1)); }

  function available(now) {
    now = now || Date.now();
    const dd = d();
    return now - (dd.lastClaim || 0) > DAY;
  }

  function claim(now) {
    now = now || Date.now();
    const dd = d();
    if (now - (dd.lastClaim || 0) <= DAY) return { ok: false, gold: 0 };
    if (dd.lastClaim && now - dd.lastClaim > STREAK_LOSS) dd.streak = 0;
    const g = reward(dd.streak);
    dd.streak += 1;
    dd.lastClaim = now;
    GM.state.gold += g;
    GM.state.totalGold += g;
    return { ok: true, gold: g, streak: dd.streak };
  }

  // UI
  let panel, btn, streakEl, rewardEl, onRender = null;
  function render() {
    if (!panel) return;
    const now = Date.now();
    const dd2 = d();
    const avail = available(now);
    const g = reward(dd2.streak);
    streakEl.textContent = '🔥 x' + (dd2.streak + (avail ? 1 : 0));
    rewardEl.textContent = avail ? '' : nextIn(now);
    btn.disabled = !avail;
    btn.textContent = avail ? '🎁 Claim (' + g + '🪙)' : '🎁 ' + (g + '🪙');
    panel.classList.toggle('ready', avail);
  }
  function nextIn(now) {
    const dd2 = d();
    const ms = DAY - (now - (dd2.lastClaim || 0));
    if (ms <= 0) return '';
    const h = Math.floor(ms / 3600000), m = Math.floor(ms % 3600000 / 60000);
    return h > 0 ? h + 'ч ' + m + 'м' : m + 'м';
  }

  function mount() {
    if (panel) return;
    const p = document.createElement('div');
    p.className = 'panel daily-panel';
    p.dataset.key = 'daily';
    p.innerHTML = '<h2>Daily</h2><div class="panel-body">' +
      '<button class="daily-btn" id="daily-btn"></button>' +
      '<span class="daily-streak" id="daily-streak"></span>' +
      '<span class="daily-timer" id="daily-timer"></span></div>';
    const right = document.querySelector('.layout-right');
    const shop = right ? right.querySelector('.panel[data-key="shop"]') : null;
    if (shop) right.insertBefore(p, shop); else if (right) right.appendChild(p);
    panel = p;
    btn = p.querySelector('#daily-btn');
    streakEl = p.querySelector('#daily-streak');
    rewardEl = p.querySelector('#daily-timer');
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const r = claim();
      if (r.ok && GM.toast) GM.toast('🎁 Daily: +' + r.gold + '🪙 (streak x' + r.streak + ')');
      if (GM.sound) GM.sound.milestone();
      GM.save();
      render();
    });
    onRender = render;
    if (GM.onRender) GM.onRender.add(onRender);
    render();
  }

  GM.daily = { mount, claim, available, reward, render };
})();
