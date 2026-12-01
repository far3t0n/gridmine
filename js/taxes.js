// taxes.js — t53: налог на богатство (24h, 1-3%, синдикат Veteran+ -50%)
(function () {
  'use strict';
  const GM = (window.GM = window.GM || {});
  const PERIOD = 24 * 3600 * 1000; // 24h
  const CAP = 5000;                // макс налог за платёж

  function d() {
    const s = GM.state;
    if (typeof s.taxLast !== 'number' || s.taxLast === 0) s.taxLast = Date.now();
    if (typeof s.taxPaid !== 'number') s.taxPaid = 0;
    return s;
  }

  // rate: 1% base, 2% если gold > 100K, 3% если > 1M
  function rateFor(gold) {
    if (gold >= 1000000) return 0.03;
    if (gold >= 100000) return 0.02;
    return 0.01;
  }

  // скидка: синдикат Veteran+ (ранг >= 2) → ×0.5
  function discount() {
    return GM.state.syndicate >= 2 ? 0.5 : 1;
  }

  // tax = min(rate * gold, cap) * discount
  function taxAmount(gold) {
    gold = (gold === undefined) ? GM.state.gold : gold;
    return Math.min(CAP, rateFor(gold) * gold) * discount();
  }

  function due(now) {
    now = now || Date.now();
    return now - d().taxLast >= PERIOD;
  }

  // tick: платит налог при наступлении срока. Возвращает сумму (0 если не время).
  function tick() {
    const s = d();
    const now = Date.now();
    if (!due(now)) return 0;
    const t = Math.floor(taxAmount());
    s.gold = Math.max(0, s.gold - t);
    s.taxPaid += t;
    s.taxLast = now;
    return t;
  }

  function nextDue(now) {
    now = now || Date.now();
    return d().taxLast + PERIOD - now; // ms до следующего налога
  }

  function fmt(ms) {
    if (ms <= 0) return '';
    const h = Math.floor(ms / 3600000), m = Math.floor(ms % 3600000 / 60000);
    return h > 0 ? h + 'ч ' + m + 'м' : m + 'м';
  }

  // UI
  let panel, dueEl, rateEl, paidEl;
  function render() {
    if (!panel) return;
    const now = Date.now();
    const s = d();
    dueEl.textContent = fmt(nextDue(now));
    const disc = discount();
    const r = rateFor(s.gold) * 100;
    rateEl.textContent = r + '%' + (disc < 1 ? ' (−50% 🎖)' : '') + ' · cap ' + CAP;
    paidEl.textContent = 'Всего уплачено: ' + Math.floor(s.taxPaid) + '🪙';
  }

  function mount() {
    if (panel) return;
    const p = document.createElement('div');
    p.className = 'panel tax-panel';
    p.dataset.key = 'taxes';
    p.innerHTML = '<h2>Налоги</h2><div class="panel-body">' +
      '<div class="tax-due" id="tax-due"></div>' +
      '<div class="tax-rate" id="tax-rate"></div>' +
      '<div class="tax-paid" id="tax-paid"></div></div>';
    const right = document.querySelector('.layout-right');
    const syn = right ? right.querySelector('.panel[data-key="syndicate"]') : null;
    if (syn) right.insertBefore(p, syn); else if (right) right.appendChild(p);
    panel = p;
    dueEl = p.querySelector('#tax-due');
    rateEl = p.querySelector('#tax-rate');
    paidEl = p.querySelector('#tax-paid');
    if (GM.onRender) GM.onRender.add(render);
    render();
  }

  GM.taxes = { PERIOD, CAP, tick, mount, due, taxAmount, rateFor, discount, nextDue };
})();
