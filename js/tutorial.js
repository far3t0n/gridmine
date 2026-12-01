// tutorial.js — t33: онбординг, 3 шага, первый раз (Grid Mine)
// Шаги скроллятся по реальным действиям игрока: тап по Gold Mine → постройка здания → конверсия.
// state.tutorialDone: true после шага 3 (persist; старые saves — true).
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});
  const el = (id) => document.getElementById(id);

  const STEPS = [
    {
      id: 'tap',
      target: (i) => i === 2, // Gold Mine — слот 2
      text: '👆 Тапни по Gold Mine — +1 золото',
      check: (ev) => ev.type === 'tap' && ev.cellIdx === 0 && ev.slotIdx === 2,
    },
    {
      id: 'build',
      target: (i) => i !== 0 && !GM.state.cells[0].slots[i], // любой пустой слот
      text: '🏗 Тапни по пустому слоту и построй здание',
      check: (ev) => ev.type === 'build' && ev.cellIdx === 0,
    },
    {
      id: 'convert',
      target: null, // подсветка панели Конверсия
      panelKey: 'conv',
      text: '💱 Открой панель Конверсия и обменивай ресурсы на золото',
      check: (ev) => ev.type === 'convert',
    },
  ];

  let idx = -1;
  let tipEl = null;
  let hlEl = null;
  let onRender = null;

  function started() { return GM.state && GM.state.tutorialDone === false; }

  function start() {
    if (!GM.state || GM.state.tutorialDone) return;
    idx = 0;
    // события из main.js (GM._tutEvent)
    GM._tutEvent = (ev) => { if (idx >= 0 && idx < STEPS.length && STEPS[idx].check(ev)) advance(); };
    if (typeof document === 'undefined') return; // node sim: только state-логика
    onRender = () => { if (idx >= 0) renderStep(); };
    renderStep();
  }

  function targetEl() {
    const st = STEPS[idx];
    if (!st) return null;
    if (st.panelKey) {
      const p = document.querySelector('.panel[data-key="' + st.panelKey + '"]');
      return p;
    }
    const grid = el('cell-slots');
    if (!grid) return null;
    for (let i = 0; i < grid.children.length; i++) {
      if (st.target(i)) return grid.children[i];
    }
    return null;
  }

  function renderStep() {
    const st = STEPS[idx];
    if (!st) return;
    if (typeof document === 'undefined') return; // node sim: только state-логика
    const t = targetEl();
    // tip
    if (!tipEl) {
      tipEl = document.createElement('div');
      tipEl.id = 'tut-tip';
      tipEl.className = 'tut-tip';
      document.body.appendChild(tipEl);
    }
    tipEl.textContent = (idx + 1) + '/' + STEPS.length + ' · ' + st.text;
    if (hlEl) { hlEl.classList.remove('tut-highlight'); hlEl = null; }
    if (t) {
      t.classList.add('tut-highlight');
      hlEl = t;
      const r = t.getBoundingClientRect();
      const tw = tipEl.offsetWidth || 260;
      let left = Math.max(8, Math.min(r.left + r.width / 2 - tw / 2, (typeof window !== 'undefined' ? window.innerWidth : 375) - tw - 8));
      tipEl.style.left = left + 'px';
      tipEl.style.top = (r.bottom + 12) + 'px';
      tipEl.classList.remove('above');
    } else {
      tipEl.style.left = '16px';
      tipEl.style.top = '70px';
    }
    // скролл к цели
    if (t && t.scrollIntoView) { try { t.scrollIntoView({ block: 'nearest' }); } catch (e) {} }
  }

  function advance() {
    idx++;
    if (idx >= STEPS.length) return done();
    renderStep();
  }

  function done() {
    idx = -1;
    if (GM.state) GM.state.tutorialDone = true;
    if (GM.save) GM.save();
    if (tipEl) { tipEl.remove(); tipEl = null; }
    if (hlEl) { hlEl.classList.remove('tut-highlight'); hlEl = null; }
    if (onRender && GM.onRender) GM.onRender.remove(onRender);
    onRender = null;
    if (GM.toast) GM.toast('✅ Туториал завершён — удачи, шахтёр!');
  }

  function stepIndex() { return idx; }

  GM.tutorial = { start, advance, done, render: renderStep, stepIndex, STEPS };
})();
