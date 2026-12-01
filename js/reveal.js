// reveal.js — t16: progressive reveal панелей + first action (Grid Mine)
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});

  // Панели: элемент + условие показа
  const PANELS = [
    { id: 'auto',       key: 'automation', test: () => (GM.state.gold || 0) >= 100, toast: (el) => toastPanel(el, '⚙️ Автоматизация') },
    { id: 'trees',      key: 'trees',      test: () => (GM.state.trees || []).length >= 1, toast: (el) => toastPanel(el, '🌲 Дерева улучшений') },
    { id: 'cells',      key: 'cells',      test: () => (GM.state.gold || 0) >= 10000 || (GM.state.captured || 1) >= 2, toast: (el) => toastPanel(el, '⬢ Клетки') },
    { id: 'conv',       key: 'conversion', test: () => buildingCount() >= 1, toast: (el) => toastPanel(el, '💱 Конверсия') },
    { id: 'prestige',   key: 'prestige',   test: () => (GM.state.totalGold || 0) >= 1000000, toast: (el) => toastPanel(el, '💎 Prestige') },
  ];
  const BY_ID = {};
  for (const p of PANELS) BY_ID[p.id] = p;

  function buildingCount() {
    let n = 0;
    for (const c of GM.state.cells) {
      for (const s of c.slots) if (s) n++;
    }
    return n;
  }

  // t16: toast при первом показе панели
  let _toastFn = null;
  function toastPanel(el, name) {
    el.classList.remove('collapsed');
    if (_toastFn) _toastFn(name + ' — панель открыта');
  }

  function panelEl(p) {
    if (p.el) return p.el;
    if (typeof document === 'undefined') return null;
    p.el = document.getElementById('panel-' + p.id) || null;
    return p.el;
  }

  // Показываем только revealed панели; при первом показе — toast
  function apply() {
    if (typeof document === 'undefined') return;
    for (const p of PANELS) {
      const el = panelEl(p);
      if (!el) continue;
      if (p.test()) {
        if (el.hasAttribute('data-revealed')) continue;
        el.removeAttribute('hidden');
        el.setAttribute('data-revealed', '1');
        el.classList.remove('collapsed'); // t16: показываем раскрытой
        if (p.toast) p.toast(el);
      } else {
        el.setAttribute('hidden', '');
        el.removeAttribute('data-revealed');
      }
    }
    firstAction();
  }

  // First action: пока нет зданий (кроме стартового) — подсвечиваем слот 1
  // и показываем баннер «Построй здание»
  function firstAction() {
    if (typeof document === 'undefined') return;
    const done = buildingCount() > 1; // старт: Quarry в слоте 1 уже стоит
    const slots = document.getElementById('cell-slots');
    if (slots) {
      const slot1 = slots.children[1];
      if (slot1) slot1.classList.toggle('fa-target', !done);
    }
    let b = document.getElementById('first-banner');
    if (!done) {
      if (!b) {
        b = document.createElement('div');
        b.id = 'first-banner';
        b.className = 'first-banner';
        b.textContent = '⬢ Построй здание — тапни по слоту 1';
        (document.querySelector('.layout-left') || document.body).appendChild(b);
      }
    } else if (b) {
      b.remove();
    }
  }

  GM.reveal = { PANELS, BY_ID, buildingCount, apply, firstAction, toast: (fn) => { _toastFn = fn; } };
})();
