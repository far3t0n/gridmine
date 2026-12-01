// contraband.js — t43: контрабанда (рискованные рейды: trade или smuggle)
(function () {
  'use strict';
  const GM = (window.GM = window.GM || {});

  const COOLDOWN = 600;        // 10min, s
  const ACTIVE_TIME = 45;      // 45s на решение
  const SPAWN_CHANCE = 0.005;  // 0.5%/tick
  const TRADE = { iron: 50, coal: 100, goldMin: 300, goldMax: 800 };
  const SMUGGLE = { chance: 0.6, goldMin: 1000, goldMax: 3000, failCooldown: 900 }; // 15min

  function rand(min, max) { return Math.floor(min + Math.random() * (max - min + 1)); }

  function active() {
    const s = GM.state;
    if (!s.cbUntil || s.cbUntil <= Date.now()) return null;
    return { until: s.cbUntil };
  }

  function spawn(force, now) {
    const s = GM.state;
    now = now || Date.now();
    if (active()) return null;
    if (GM.boss && GM.boss.active()) return null; // не overlap с boss
    if (!force && (s.cbCdUntil || 0) > now) return null;
    s.cbUntil = now + ACTIVE_TIME * 1000;
    return true;
  }

  function finish(how, gold, newCd) {
    const s = GM.state;
    s.cbUntil = 0;
    s.cbCdUntil = Date.now() + newCd * 1000;
    if (gold > 0) { s.gold += gold; s.totalGold = (s.totalGold || 0) + gold; }
    return { ok: true, how, gold };
  }

  function trade() {
    const a = active();
    if (!a) return { ok: false };
    const s = GM.state;
    if ((s.resources.iron || 0) < TRADE.iron || (s.resources.coal || 0) < TRADE.coal) {
      return { ok: false, err: 'not enough iron/coal' };
    }
    s.resources.iron -= TRADE.iron;
    s.resources.coal -= TRADE.coal;
    return finish('trade', rand(TRADE.goldMin, TRADE.goldMax), COOLDOWN);
  }

  function smuggle() {
    const a = active();
    if (!a) return { ok: false };
    if (Math.random() < SMUGGLE.chance) {
      return finish('smuggle', rand(SMUGGLE.goldMin, SMUGGLE.goldMax), COOLDOWN);
    }
    return finish('smuggle', 0, SMUGGLE.failCooldown); // провал: 0 + 15min cd
  }

  function tick(dt) {
    const s = GM.state;
    if (s.cbUntil && Date.now() > s.cbUntil) s.cbUntil = 0; // ушла сама
  }

  // UI
  let badge, panel, tradeBtn, smBtn, infoEl, timerEl;

  function render() {
    const a = active();
    if (badge) badge.classList.toggle('show', !!a);
    if (!panel) return;
    panel.classList.toggle('hidden', !a);
    if (!a) return;
    const s = GM.state;
    tradeBtn.disabled = (s.resources.iron || 0) < TRADE.iron || (s.resources.coal || 0) < TRADE.coal;
    if (timerEl) timerEl.textContent = Math.max(0, Math.ceil((a.until - Date.now()) / 1000)) + 's';
    if (infoEl) infoEl.textContent = 'Trade: 50 iron + 100 coal → 300-800🪙 | Smuggle: 60% → 1000-3000🪙';
  }

  function mount() {
    if (panel) return;
    badge = document.createElement('div');
    badge.id = 'cb-badge';
    badge.className = 'cb-badge';
    badge.textContent = '🚚 Контрабанда!';
    const hero = document.querySelector('.hero');
    if (hero) hero.appendChild(badge);

    const p = document.createElement('div');
    p.className = 'panel cb-panel hidden';
    p.dataset.key = 'cb';
    p.innerHTML = '<h2>🚚 Контрабанда</h2><div class="panel-body">' +
      '<div class="cb-timer" id="cb-timer"></div>' +
      '<button class="cb-btn cb-trade" id="cb-trade">💱 Trade (50 iron + 100 coal → 300-800🪙)</button>' +
      '<button class="cb-btn cb-smuggle" id="cb-smuggle">🕶 Smuggle (60% → 1000-3000🪙)</button>' +
      '<span class="cb-info" id="cb-info"></span></div>';
    const right = document.querySelector('.layout-right');
    if (right) right.appendChild(p);
    panel = p;
    tradeBtn = p.querySelector('#cb-trade');
    smBtn = p.querySelector('#cb-smuggle');
    timerEl = p.querySelector('#cb-timer');
    infoEl = p.querySelector('#cb-info');
    tradeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const r = trade();
      if (r.ok) {
        if (GM.toast) GM.toast('💱 Контрабанда: +' + r.gold + '🪙');
        if (GM.sound) GM.sound.milestone();
        if (GM.particles) GM.particles.burst(window.innerWidth / 2, 80);
        GM.save();
      } else if (r.err && GM.toast) GM.toast('❌ ' + r.err);
      render();
    });
    smBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const r = smuggle();
      if (r.ok) {
        if (r.gold > 0) {
          if (GM.toast) GM.toast('🕶 Smuggle успех! +' + r.gold + '🪙');
          if (GM.sound) GM.sound.milestone();
          if (GM.particles) GM.particles.burst(window.innerWidth / 2, 80);
        } else if (GM.toast) GM.toast('💥 Smuggle провал: 0🪙 (15min cd)');
        GM.save();
      }
      render();
    });
    if (GM.onRender) GM.onRender.add(render);
    render();
  }

  GM.contraband = { mount, tick, spawn, trade, smuggle, active, COOLDOWN, ACTIVE_TIME, TRADE, SMUGGLE };
})();
