// share.js — Share (Grid Mine, t34)
// Canvas-карточка 600x400 (тёмный фон, неон) + текст «Я заработал X gold».
// navigator.share если есть (image через Blob), fallback: clipboard + download a[download].
// Без сервера, без внешних API.
(function () {
  'use strict';
  const GM = window.GM;
  const W = 600, H = 400;

  function fmt(n) {
    n = Math.floor(n);
    if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K';
    return String(n);
  }

  function shareText() {
    const s = GM.state || {};
    const gold = s.gold || 0;
    return 'Я заработал ' + fmt(gold) + ' gold в Grid Mine!';
  }

  function makeCard() {
    // Returns dataURL, or null если canvas недоступен (headless/node).
    try {
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const ctx = c.getContext('2d');
      if (!ctx) return null;
      const s = GM.state || {};

      // фон: тёмный градиент
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, '#0a0e1a');
      g.addColorStop(1, '#131a2e');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      // неоновая рамка
      ctx.strokeStyle = '#00e5ff';
      ctx.lineWidth = 4;
      ctx.shadowColor = '#00e5ff';
      ctx.shadowBlur = 18;
      ctx.strokeRect(10, 10, W - 20, H - 20);
      ctx.shadowBlur = 0;

      // логотип
      ctx.fillStyle = '#ffd700';
      ctx.font = 'bold 48px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⛏ GRID MINE', W / 2, 80);

      // gold (основная цифра)
      ctx.fillStyle = '#ffd700';
      ctx.shadowColor = '#ffd700';
      ctx.shadowBlur = 24;
      ctx.font = 'bold 72px sans-serif';
      ctx.fillText('🪙 ' + fmt(s.gold || 0), W / 2, 190);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#8a93b5';
      ctx.font = '20px sans-serif';
      ctx.fillText('gold', W / 2, 220);

      // нижняя строка: cells + crystals
      ctx.fillStyle = '#00e5ff';
      ctx.font = '24px sans-serif';
      ctx.fillText('Клетки: ' + (s.cells ? s.cells.length : 1) + '   •   Кристаллы: ' + (s.crystals || 0), W / 2, 300);

      // футер
      ctx.fillStyle = '#5a6285';
      ctx.font = '14px sans-serif';
      ctx.fillText('Grid Mine — idle game', W / 2, 350);

      return c.toDataURL('image/png');
    } catch (e) {
      return null;
    }
  }

  function dataURLtoBlob(dataURL) {
    const parts = dataURL.split(',');
    const b64 = parts[1] || '';
    const bin = atob(b64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: 'image/png' });
  }

  function download(dataURL, name) {
    try {
      const a = document.createElement('a');
      a.href = dataURL;
      a.download = name || 'gridmine.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return true;
    } catch (e) { return false; }
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) { /* fallback ниже */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  // Главный вход. Возвращает {copied, downloaded, shared} — что успели.
  async function share() {
    const text = shareText();
    const dataURL = makeCard();
    const res = { copied: false, downloaded: false, shared: false };

    // Mobile: navigator.share (text + image если есть)
    if (navigator.share && dataURL) {
      try {
        const file = new File([dataURLtoBlob(dataURL)], 'gridmine.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ text, files: [file] });
          res.shared = true;
          return res;
        }
      } catch (e) { /* пользователь отменил — падаем в clipboard */ }
    }

    // Fallback: clipboard + download
    res.copied = await copyText(text);
    if (dataURL) res.downloaded = download(dataURL, 'gridmine.png');
    return res;
  }

  function mount(toast) {
    const b = document.createElement('button');
    b.id = 'share-btn';
    b.className = 'share-btn';
    b.textContent = '📤';
    b.title = 'Поделиться (t34)';
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      share().then((r) => {
        if (r.shared) toast('📤 Отправлено!');
        else if (r.copied) toast('📤 Скопировано: ' + shareText());
        else toast('📤 Скопировать не вышло');
      });
    });
    document.body.appendChild(b);
    return b;
  }

  GM.share = { shareText, makeCard, share, mount, fmt: fmt };
})();
