// boss.js — t39: boss event (random, fight or pay)
(function () {
  'use strict';
  const GM = (window.GM = window.GM || {});

  const BOSS_TYPES = [
    { id: 'golem', name: 'Golem', icon: '🗿', payRes: 'stone', payAmt: 50, taps: 10, rewardGold: 300, rare: 'iron' },
    { id: 'dragon', name: 'Dragon', icon: '🐉', payRes: 'iron', payAmt: 100, taps: 20, rewardGold: 1000, rare: 'coal' },
    { id: 'titan', name: 'Titan', icon: '⚡', payRes: 'gold', payAmt: 500, taps: 30, rewardGold: 3000, rare: 'gold' },
  ];
  const SPAWN_CHANCE = 0.005;  // 0.5%/tick
  const COOLDOWN = 300;        // 5min, s
  const ACTIVE_TIME = 120;     // 2min, boss уходит сам
  const RARE_AMT = 10;

  function active() {
    const b = GM.state.boss;
    if (!b || typeof b !== 'object' || !b.type) return null;
    const t = BOSS_TYPES.find((x) => x.id === b.type);
    if (!t) return null;
    if (b.hp <= 0) return null;
    return { type: t, hp: b.hp, max: b.max };
  }

  function spawn(force, now) {
    const s = GM.state;
    now = now || Date.now();
    if (active()) return null;
    if (!force && (s.bossCdUntil || 0) > now) return null;
    const t = BOSS_TYPES[Math.floor(Math.random() * BOSS_TYPES.length)];
    s.boss = { type: t.id, hp: t.taps, max: t.taps, until: now + ACTIVE_TIME * 1000 };
    return t;
  }

  function pay() {
    const a = active();
    if (!a) return { ok: false };
    const s = GM.state;
    const t = a.type;
    if (t.payRes === 'gold') {
      if (s.gold < t.payAmt) return { ok: false, err: 'not enough gold' };
      s.gold -= t.payAmt;
    } else {
      if ((s.resources[t.payRes] || 0) < t.payAmt) return { ok: false, err: 'not enough ' + t.payRes };
      s.resources[t.payRes] -= t.payAmt;
    }
    return finish(t, 'pay');
  }

  function fight() {
    const a = active();
    if (!a) return { ok: false };
    const s = GM.state;
    s.boss.hp -= 1;
    if (s.boss.hp <= 0) return finish(a.type, 'fight');
    return { ok: true, hp: s.boss.hp };
  }

  function finish(t, how) {
    const s = GM.state;
    s.boss = null;
    s.bossCdUntil = Date.now() + COOLDOWN * 1000;
    s.gold += t.rewardGold;
    s.totalGold = (s.totalGold || 0) + t.rewardGold;
    s.resources[t.rare] = (s.resources[t.rare] || 0) + RARE_AMT;
    return { ok: true, how, gold: t.rewardGold, rare: t.rare, rareAmt: RARE_AMT, name: t.name };
  }

  function tick(dt) {
    const s = GM.state;
    const b = s.boss;
    if (b && typeof b === 'object' && b.type) {
      if (b.hp > 0 && b.until && Date.now() > b.until) s.boss = null; // ушёл сам
    }
  }

  // UI
  let badge, panel, payBtn, fightBtn, infoEl, onRender = null;
  const resName = (id) => { const r = GM.RESOURCES.find((x) => x.id === id); return r ? r.icon + ' ' + r.name : id; };

  function render() {
    const a = active();
    if (badge) {
      badge.classList.toggle('show', !!a);
      if (a) badge.textContent = a.type.icon + ' ' + a.type.name + ' ' + a.hp + '/' + a.max;
    }
    if (!panel) return;
    panel.classList.toggle('hidden', !a);
    if (!a) return;
    payBtn.textContent = '💰 Pay ' + a.type.payAmt + ' ' + resName(a.type.payRes);
    const s = GM.state;
    const canPay = a.type.payRes === 'gold' ? s.gold >= a.type.payAmt : (s.resources[a.type.payRes] || 0) >= a.type.payAmt;
    payBtn.disabled = !canPay;
    fightBtn.textContent = '⚔️ Fight ' + a.hp + ' taps';
    infoEl.textContent = 'Reward: ' + a.type.rewardGold + '🪙 + ' + RARE_AMT + ' ' + resName(a.type.rare);
  }

  function mount() {
    if (panel) return;
    badge = document.createElement('div');
    badge.id = 'boss-badge';
    badge.className = 'boss-badge';
    const hero = document.querySelector('.hero');
    if (hero) hero.appendChild(badge);

    const p = document.createElement('div');
    p.className = 'panel boss-panel hidden';
    p.dataset.key = 'boss';
    p.innerHTML = '<h2>👹 BOSS</h2><div class="panel-body">' +
      '<button class="boss-btn boss-pay" id="boss-pay"></button>' +
      '<button class="boss-btn boss-fight" id="boss-fight"></button>' +
      '<span class="boss-reward" id="boss-reward"></span></div>';
    const right = document.querySelector('.layout-right');
    if (right) right.appendChild(p);
    panel = p;
    payBtn = p.querySelector('#boss-pay');
    fightBtn = p.querySelector('#boss-fight');
    infoEl = p.querySelector('#boss-reward');
    payBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const r = pay();
      if (r.ok) {
        if (GM.toast) GM.toast('💰 Boss ' + r.name + ': +' + r.gold + '🪙 +' + r.rareAmt + ' ' + r.rare);
        if (GM.sound) GM.sound.milestone();
        if (GM.particles) GM.particles.burst(window.innerWidth / 2, 80);
        GM.save();
      } else if (r.err && GM.toast) GM.toast('❌ ' + r.err);
      render();
    });
    fightBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const r = fight();
      if (r.ok && r.hp) {
        if (GM.particles) GM.particles.spawn(window.innerWidth / 2, 100, 'sparkle');
      } else if (r.ok) {
        if (GM.toast) GM.toast('⚔️ Boss ' + r.name + ' down! +' + r.gold + '🪙 +' + r.rareAmt + ' ' + r.rare);
        if (GM.sound) GM.sound.milestone();
        if (GM.particles) GM.particles.burst(window.innerWidth / 2, 80);
        GM.save();
      }
      render();
    });
    onRender = render;
    if (GM.onRender) GM.onRender.add(onRender);
    render();
  }

  GM.boss = { mount, tick, spawn, pay, fight, active, BOSS_TYPES, SPAWN_CHANCE, COOLDOWN };
})();
