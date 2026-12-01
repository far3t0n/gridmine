// offline.js — t12: offline earnings (8h cap), export/import (Grid Mine)
(function () {
  'use strict';

  const GM = window.GM;
  const MAX_OFFLINE = 8 * 3600; // 8ч (f2 дерева: 8h, base 4h — таска твёрдо 8h)

  function cap() {
    // t48: crystal shop Deep Storage +4h
    const bonus = GM.prestige ? GM.prestige.crystalMults().offlineBonus : 0;
    return (GM.trees ? GM.trees.offlineCap() : MAX_OFFLINE) + bonus;
  }

  // t17: капы с разбивкой: gold — полный cap (8ч), ресурсы — min(1ч, cap)
  function capSplit() {
    const total = cap();
    return { gold: total, res: Math.min(3600, total) };
  }

  // Вычислить offline-накоп за dt секунд по текущим rate.
  // Возвращает {seconds, gains: {resId: amount, gold: ...}}
  function computeGains(dt) {
    const s = GM.state;
    const rates = GM.rates();
    const rc = GM.trees ? GM.trees.rateCap() : null;
    const gains = {};
    // t17: gold — dt полный, ресурсы — dtRes (кап 1ч)
    const cs = capSplit();
    const dtGold = Math.min(dt, cs.gold);
    const dtRes = Math.min(dt, cs.res);
    for (const r of GM.RESOURCES) {
      let v = rates[r.id];
      if (rc && v > rc.cap) v = rc.cap * rc.soft;
      const d = (r.id === 'gold') ? dtGold : dtRes;
      const g = v * d;
      if (g > 0) {
        if (r.id === 'gold') {
          s.gold += g;
          if (GM.prestige) GM.prestige.addEarned(g);
        } else {
          s.resources[r.id] += g;
        }
        gains[r.id] = g;
      }
    }
    return gains;
  }

  // t30: формат "2h 15m" / "15m" / "45s"
  function fmtDuration(sec) {
    sec = Math.floor(sec);
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
    if (h > 0) return h + 'h ' + m + 'm';
    if (m > 0) return m + 'm';
    return sec + 's';
  }

  // При загрузке: offline = min(cap, now - lastSave)
  // t30: return {seconds, total, gains} + lastSession в state
  function applyOffline() {
    const s = GM.state;
    const last = s.lastTick || 0;
    if (!last) return null;
    const elapsed = (Date.now() - last) / 1000;
    if (elapsed < 1) return null;
    const dt = Math.min(elapsed, cap());
    const gains = computeGains(dt);
    const keys = Object.keys(gains);
    if (!keys.length) return null;
    let total = 0;
    for (const k of keys) total += gains[k];
    const r = { seconds: Math.floor(dt), total, gains };
    if (GM.offlineFmt) r.text = GM.offlineFmt(r);
    s.lastSession = { ts: Date.now(), seconds: r.seconds, total: total, gains: gains };
    return r;
  }

  // Export JSON → строка
  function exportSave() {
    const s = GM.state;
    return JSON.stringify({ v: 1, ts: Date.now(), state: s }, null, 2);
  }

  // Import из JSON-строки. true = ок.
  function importSave(json) {
    try {
      const data = JSON.parse(json);
      const st = data.state || data;
      if (!st || typeof st !== 'object' || !Array.isArray(st.cells)) return false;
      GM.state = GM.freshState();
      GM.state = Object.assign(GM.state, st);
      GM.state.resources = Object.assign({ stone: 0, wood: 0, iron: 0, coal: 0, gold: 0 }, st.resources || {});
      GM.state.trees = Array.isArray(st.trees) ? st.trees : [];
      if (GM.ensureCells) GM.ensureCells();
      GM.state.lastTick = Date.now();
      GM.save();
      return true;
    } catch (e) {
      return false;
    }
  }

  // ===== UI: panel «Сохранение» (export/import) + offline toast =====
  let _toast = null; // main.js ставит callback

  function mountSavePanel() {
    const el = (id) => document.getElementById(id);
    const p = document.createElement('div');
    p.className = 'panel';
    const h = document.createElement('h2');
    h.textContent = 'Сохранение';
    const body = document.createElement('div');
    body.className = 'panel-body';
    body.innerHTML = '<div class="save-info" id="save-info">auto-save 30с</div>' +
      '<div class="save-row"><button class="conv-btn" id="save-export">⬇ Export</button>' +
      '<button class="conv-btn" id="save-import">⬆ Import</button>' +
      '<button class="conv-btn" id="save-reset">🔄 Reset</button></div>';
    h.addEventListener('click', () => p.classList.toggle('collapsed'));
    p.appendChild(h);
    p.appendChild(body);
    const right = document.querySelector('.layout-right');
    (right || document.body).appendChild(p);
    el('save-export').addEventListener('click', (e) => {
      e.stopPropagation();
      const txt = GM.offline.exportSave();
      const ta = document.createElement('textarea');
      ta.value = txt;
      document.body.appendChild(ta);
      ta.select();
      let okc = false;
      try { okc = document.execCommand('copy'); } catch (err) {}
      ta.remove();
      if (!okc && navigator.clipboard) navigator.clipboard.writeText(txt).catch(() => {});
      if (_toast) _toast('⬇ save скопирован в буфер');
    });
    el('save-import').addEventListener('click', (e) => {
      e.stopPropagation();
      const txt = prompt('Вставь save (JSON):');
      if (!txt) return;
      if (GM.offline.importSave(txt)) {
        if (_toast) _toast('⬆ save загружен');
        GM.offline._render && GM.offline._render();
      } else {
        if (_toast) _toast('ошибка: невалидный save');
      }
    });
    el('save-reset').addEventListener('click', (e) => {
      e.stopPropagation();
      if (confirm('Сбросить всё? Кристаллы тоже сгорят.')) {
        GM.state = GM.freshState();
        GM.save();
        if (_toast) _toast('🔄 Reset done');
        GM.offline._render && GM.offline._render();
      }
    });
  }

  // t30: panel "Offline" — last session
  function mountOfflinePanel() {
    const p = document.createElement('div');
    p.className = 'panel';
    p.id = 'panel-offline';
    const h = document.createElement('h2');
    h.textContent = 'Offline';
    const body = document.createElement('div');
    body.className = 'panel-body offline-body';
    body.innerHTML = '<div class="offline-info" id="offline-info">нет данных</div>';
    h.addEventListener('click', () => p.classList.toggle('collapsed'));
    p.appendChild(h);
    p.appendChild(body);
    const right = document.querySelector('.layout-right');
    (right || document.body).appendChild(p);
  }

  // t30: рендер last session
  function renderOffline() {
    if (typeof document === 'undefined') return;
    const el = document.getElementById('offline-info');
    if (!el) return;
    const s = GM.state;
    const ls = s.lastSession;
    if (!ls || !ls.seconds) { el.textContent = 'нет данных'; return; }
    const parts = Object.keys(ls.gains).map((k) => {
      const r = GM.RESOURCES.find((x) => x.id === k);
      return Math.floor(ls.gains[k]) + (r ? ' ' + r.icon : '');
    });
    el.textContent = 'последняя: ' + fmtDuration(ls.seconds) + ' → +' + parts.join(' + ');
  }

  GM.offline = {
    cap, capSplit, computeGains, applyOffline, exportSave, importSave, MAX_OFFLINE,
    fmtDuration,
    setToast: (fn) => { _toast = fn; },
    mountSavePanel,
    mountOfflinePanel,
    renderOffline,
    applyOfflineUI: function () {
      const r = GM.offline.applyOffline();
      if (r && _toast) _toast(r.text);
      if (GM.offlineRender) GM.offlineRender();
      return r;
    },
  };
})()