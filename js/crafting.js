// crafting.js — t44: крафт-цепочка (инструменты 2 уровня, ingot, crate)
(function () {
  'use strict';
  const GM = (window.GM = window.GM || {});

  // Рецепты:
  //  steel  — Steel Tool (L2): 10 iron + 10 coal → buff rate ×2 на 10s
  //  ingot  — Gold Ingot: 20 gold + 5 coal → 1 ingot (display) + buff +10% gold 60s
  //  crate  — Ore Refinery: 5 stone + 5 wood → 1 crate; 10 crates → discount следующей клетки -20%
  const RECIPES = [
    { id: 'steel', name: 'Steel Tool', icon: '⚙️', inputs: { iron: 10, coal: 10 },
      desc: '10 iron + 10 coal → rate ×2 (10s)' },
    { id: 'ingot', name: 'Gold Ingot', icon: '🪙', inputs: { gold: 20, coal: 5 },
      desc: '20 gold + 5 coal → +10% gold (60s)' },
    { id: 'crate', name: 'Ore Refinery', icon: '📦', inputs: { stone: 5, wood: 5 },
      desc: '5 stone + 5 wood → 1 crate (10 → клетка -20%)' },
  ];
  const CRATES_FOR_DISCOUNT = 10;

  function state() {
    const s = GM.state;
    if (!s.craft || typeof s.craft !== 'object') s.craft = { steelUntil: 0, ingotUntil: 0, crates: 0, ingots: 0 };
    return s.craft;
  }

  function hasInputs(id) {
    const r = RECIPES.find((x) => x.id === id);
    if (!r) return false;
    const s = GM.state;
    for (const k of Object.keys(r.inputs)) {
      const cur = (k === 'gold') ? s.gold : (s.resources[k] || 0);
      if (cur < r.inputs[k]) return false;
    }
    return true;
  }

  function craft(id) {
    const r = RECIPES.find((x) => x.id === id);
    if (!r) return { ok: false, err: 'нет рецепта' };
    if (!hasInputs(id)) return { ok: false, err: 'мало ресурсов' };
    const s = GM.state;
    const c = state();
    // списываем
    for (const k of Object.keys(r.inputs)) {
      if (k === 'gold') s.gold -= r.inputs[k];
      else s.resources[k] -= r.inputs[k];
    }
    if (id === 'steel') {
      // rate ×2 на 10s (обновляем, не стакаем)
      c.steelUntil = Date.now() + 10 * 1000;
      return { ok: true, id: 'steel', buff: 'rate×2 10s' };
    }
    if (id === 'ingot') {
      c.ingots += 1;
      c.ingotUntil = Date.now() + 60 * 1000;
      return { ok: true, id: 'ingot', ingots: c.ingots, buff: '+10% gold 60s' };
    }
    if (id === 'crate') {
      c.crates += 1;
      // 10 crates → discount (one-shot)
      if (c.crates >= CRATES_FOR_DISCOUNT) {
        c.crates -= CRATES_FOR_DISCOUNT;
        s.crateDiscount = true;
        return { ok: true, id: 'crate', crates: c.crates, discount: true };
      }
      return { ok: true, id: 'crate', crates: c.crates };
    }
    return { ok: false, err: 'неизвестно' };
  }

  // Активные бафы (для hero badges)
  function buffs() {
    const s = GM.state;
    const c = state();
    const now = Date.now();
    return {
      steel: c.steelUntil > now,
      ingot: c.ingotUntil > now,
      crate: !!s.crateDiscount,
      steelLeft: c.steelUntil > now ? Math.ceil((c.steelUntil - now) / 1000) : 0,
      ingotLeft: c.ingotUntil > now ? Math.ceil((c.ingotUntil - now) / 1000) : 0,
      crates: c.crates,
      ingots: c.ingots,
    };
  }

  // rate-множитель (steel ×2) — используется в buildings.rates()
  function rateMult() {
    const b = buffs();
    return b.steel ? 2 : 1;
  }

  // gold-множитель (ingot +10%) — используется в main.tick
  function goldMult() {
    const b = buffs();
    return b.ingot ? 1.1 : 1;
  }

  // cell cost ×0.8 — один раз, потом сбрасывается
  function cellCostMult() {
    const s = GM.state;
    if (s.crateDiscount) {
      s.crateDiscount = false; // single-use
      return 0.8;
    }
    return 1;
  }

  function tick(dt) {
    // сбрасываем устаревшие по времени
    const c = state();
    const now = Date.now();
    if (c.steelUntil && c.steelUntil <= now) c.steelUntil = 0;
    if (c.ingotUntil && c.ingotUntil <= now) c.ingotUntil = 0;
  }

  // UI
  let panel, badges = {};

  function render() {
    if (!panel) return;
    const s = GM.state;
    const b = buffs();
    panel.querySelectorAll('[data-craft]').forEach((btn) => {
      const id = btn.dataset.craft;
      btn.disabled = !hasInputs(id);
    });
    // crate progress
    const crateEl = panel.querySelector('#craft-crate-progress');
    if (crateEl) crateEl.textContent = '📦 ' + b.crates + '/' + CRATES_FOR_DISCOUNT + (b.crate ? ' · ⬢ клетка -20% активен' : '');
    // badges в hero
    const hero = document.querySelector('.hero');
    if (hero) {
      for (const key of ['steel', 'ingot', 'crate']) {
        let el = badges[key];
        if (!el) {
          el = document.createElement('div');
          el.className = 'craft-badge';
          el.id = 'craft-badge-' + key;
          hero.appendChild(el);
          badges[key] = el;
        }
        const txt = { steel: '⚙️ ×2 ' + b.steelLeft + 's', ingot: '🪙 +10% ' + b.ingotLeft + 's', crate: '📦 -20%' }[key];
        el.textContent = txt;
        el.classList.toggle('show', !!b[key]);
      }
    }
  }

  function mount() {
    if (panel) return;
    const p = document.createElement('div');
    p.className = 'panel craft-panel';
    p.dataset.key = 'craft';
    let rows = '';
    for (const r of RECIPES) {
      const costs = Object.keys(r.inputs).map((k) => r.inputs[k] + (k === 'gold' ? '🪙' : ' ' + k)).join(' + ');
      rows += '<div class="craft-row"><span class="craft-icon">' + r.icon + '</span>' +
        '<span class="craft-name">' + r.name + '</span>' +
        '<span class="craft-cost">' + costs + '</span>' +
        '<button class="craft-btn" data-craft="' + r.id + '">Крафт</button></div>';
    }
    p.innerHTML = '<h2>🔨 Крафт</h2><div class="panel-body">' +
      '<div class="craft-list">' + rows + '</div>' +
      '<div class="craft-info" id="craft-crate-progress"></div></div>';
    const right = document.querySelector('.layout-right');
    if (right) right.appendChild(p);
    panel = p;
    p.querySelectorAll('.craft-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const r = craft(btn.dataset.craft);
        if (r.ok) {
          if (GM.toast) {
            if (r.discount) GM.toast('📦 10 crates! Клетка -20% (одноразово)');
            else if (r.id === 'ingot') GM.toast('🪙 Ingot +' + r.ingots + ' · +10% gold 60s');
            else GM.toast('🔨 ' + r.buff);
          }
          if (GM.sound) GM.sound.convert();
          if (GM.particles) GM.particles.burst(window.innerWidth / 2, 80);
          GM.save();
        } else if (r.err && GM.toast) GM.toast('❌ ' + r.err);
        render();
      });
    });
    if (GM.onRender) GM.onRender.add(render);
    render();
  }

  GM.crafting = { RECIPES, craft, buffs, rateMult, goldMult, cellCostMult, tick, mount, hasInputs, CRATES_FOR_DISCOUNT };
})();
