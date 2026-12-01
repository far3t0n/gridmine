// research.js — t46: дерево науки (8 узлов, за gold, permanent — не сбрасывается при prestige)
// GM.research: NODES, canBuy(s,id), buy(s,id), mults(s) {stone,wood,iron,coal,gold,conv,autoCost,crystalBonus}
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});

  // 8 узлов: последовательные (L1 -> L4)
  const NODES = [
    { id: 'survey',   name: 'Survey',        icon: '📡', tier: 1, cost: 100,  req: [],                desc: '+5% stone rate' },
    { id: 'logging',  name: 'Logging',       icon: '🪓', tier: 1, cost: 100,  req: [],                desc: '+5% wood rate' },
    { id: 'assay',    name: 'Assay',         icon: '⚗', tier: 2, cost: 500,  req: ['survey', 'logging'], desc: '+10% iron rate' },
    { id: 'fuel',     name: 'Fuel',          icon: '⛽', tier: 2, cost: 500,  req: ['assay'],          desc: '+10% coal rate' },
    { id: 'aurum',    name: 'Aurum',         icon: '🥇', tier: 3, cost: 2000, req: ['assay'],          desc: '+20% gold rate' },
    { id: 'trades',   name: 'Trade Routes',  icon: '🚢', tier: 3, cost: 2000, req: ['aurum'],          desc: 'market conversion +10% output' },
    { id: 'auto2',    name: 'Automation II', icon: '⚙️', tier: 4, cost: 5000, req: ['trades'],         desc: 'automation cost -15%' },
    { id: 'deepveins',name: 'Deep Veins',    icon: '💎', tier: 4, cost: 50000, req: ['auto2'],         desc: 'prestige crystals +1' },
  ];

  const byId = {};
  for (const n of NODES) byId[n.id] = n;

  function done(s) {
    s = s || GM.state;
    if (!s.research || typeof s.research !== 'object') s.research = { done: {} };
    if (!s.research.done || typeof s.research.done !== 'object') s.research.done = {};
    return s.research.done;
  }

  function isDone(s, id) {
    return !!done(s)[id];
  }

  // canBuy: req выполнены + не куплено
  function canBuy(s, id) {
    s = s || GM.state;
    const n = byId[id];
    if (!n) return false;
    if (isDone(s, id)) return false;
    return n.req.every((r) => isDone(s, r));
  }

  function buy(s, id) {
    s = s || GM.state;
    const n = byId[id];
    if (!n) return { ok: false, err: 'нет узла' };
    if (isDone(s, id)) return { ok: false, err: 'уже изучено' };
    if (!n.req.every((r) => isDone(s, r))) return { ok: false, err: 'нужны: ' + n.req.map((r) => byId[r].name).join(', ') };
    if (s.gold < n.cost) return { ok: false, err: 'мало золота: нужно ' + n.cost + '🪙' };
    s.gold -= n.cost;
    done(s)[id] = Date.now();
    return { ok: true, node: n };
  }

  // mults: {stone, wood, iron, coal, gold, conv, autoCost, crystalBonus}
  function mults(s) {
    s = s || GM.state;
    const d = done(s);
    return {
      stone: d.survey ? 1.05 : 1,
      wood: d.logging ? 1.05 : 1,
      iron: d.assay ? 1.1 : 1,
      coal: d.fuel ? 1.1 : 1,
      gold: d.aurum ? 1.2 : 1,
      conv: d.trades ? 1.1 : 1,
      autoCost: d.auto2 ? 0.85 : 1,
      crystalBonus: d.deepveins ? 1 : 0,
    };
  }

  function count() {
    return Object.keys(done(GM.state)).length;
  }

  // ===== UI =====
  function mount() {
    if (!document) return;
    const p = document.createElement('div');
    p.className = 'panel';
    p.dataset.key = 'research';
    const h = document.createElement('h2');
    h.textContent = 'Наука';
    h.addEventListener('click', () => p.classList.toggle('collapsed'));
    const body = document.createElement('div');
    body.className = 'panel-body';
    p.appendChild(h);
    p.appendChild(body);
    const right = document.querySelector('.layout-right');
    if (right) right.appendChild(p);
    else document.body.appendChild(p);
    body.innerHTML = '<div class="research-grid" id="research-grid"></div><div class="research-info" id="research-info"></div>';
    for (const n of NODES) {
      const d = document.createElement('div');
      d.id = 'research-' + n.id;
      d.className = 'research-node';
      d.dataset.tier = n.tier;
      d.innerHTML = '<span class="research-icon">' + n.icon + '</span><span class="research-name">' + n.name + '</span><span class="research-desc">' + n.desc + '</span><button class="research-btn">' + n.cost + '🪙</button>';
      d.querySelector('.research-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        const r = buy(GM.state, n.id);
        if (r.ok) {
          if (GM.sound) GM.sound.build();
          if (GM.toast) GM.toast('🔬 ' + n.name);
          refresh();
        } else if (GM.toast) GM.toast(r.err);
      });
      body.insertBefore(d, body.querySelector('.research-info'));
    }
    refresh();
  }

  function refresh() {
    if (!document) return;
    const s = GM.state;
    for (const n of NODES) {
      const d = document.getElementById('research-' + n.id);
      if (!d) continue;
      const doneN = isDone(s, n.id);
      const ok = canBuy(s, n.id);
      d.classList.toggle('done', doneN);
      d.classList.toggle('locked', !doneN && !ok);
      const btn = d.querySelector('.research-btn');
      if (doneN) { btn.textContent = '✔'; btn.disabled = true; }
      else { btn.textContent = n.cost + '🪙'; btn.disabled = !ok || s.gold < n.cost; }
    }
    const info = document.getElementById('research-info');
    if (info) info.textContent = count() + '/' + NODES.length;
  }

  GM.research = { NODES, byId, canBuy, buy, mults, count, mount, refresh };
})();
