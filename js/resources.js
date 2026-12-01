// resources.js — 5 ресурсов, панель (Grid Mine)
(function () {
  'use strict';

  const GM = (window.GM = window.GM || {});

  const RESOURCES = [
    { id: 'stone', name: 'камень', icon: '🪨' },
    { id: 'wood',  name: 'дерево', icon: '🪵' },
    { id: 'iron',  name: 'железо', icon: '⚙️' },
    { id: 'coal',  name: 'уголь',  icon: '⬛' },
    { id: 'gold',  name: 'золото', icon: '🪙' },
  ];

  GM.RESOURCES = RESOURCES;

  // Панель ресурсов: 5 иконок (числа + rate — в main.js#renderResPanel)
  function mountPanel() {
    const p = document.getElementById('res-panel');
    if (!p) return;
    p.innerHTML = '';
    for (const r of RESOURCES) {
      const d = document.createElement('div');
      d.className = 'res-item res-' + r.id;
      d.innerHTML = '<span class="ri-icon">' + r.icon + '</span><b id="res-' + r.id + '">0</b><span class="ri-rate" id="resrate-' + r.id + '">0.0/s</span><span>' + r.name + '</span>';
      p.appendChild(d);
    }
  }

  GM.mountResPanel = mountPanel;
})();
