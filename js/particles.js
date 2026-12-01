// particles.js — Canvas-частицы (Grid Mine, t32)
// gold sparkle (тап по зданию, golden event), dust (build/demolish).
// Отдельный rAF-цикл, pointer-events none, лимит ~80 частиц для mobile FPS.
(function () {
  'use strict';
  const GM = window.GM;
  const MAX_PARTICLES = 80;

  let canvas = null, ctx = null, running = false, rafId = 0;
  let parts = []; // {x, y, vx, vy, life, maxLife, size, color, grav, type}

  function start() {
    if (running) return;
    try {
      if (!canvas) {
        canvas = document.createElement('canvas');
        canvas.className = 'particles-canvas';
        canvas.setAttribute('aria-hidden', 'true');
        document.body.appendChild(canvas);
        ctx = canvas.getContext('2d');
      }
      resize();
      window.addEventListener('resize', resize);
      running = true;
      loop();
    } catch (e) { running = false; }
  }

  function resize() {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function stop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    parts = [];
    if (ctx) ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  }

  // spawn(x, y, type, count) — тип: 'sparkle' (жёлтые, взлёт) | 'dust' (серые, разлёт) | 'burst' (golden, много)
  function spawn(x, y, type, count) {
    if (!running) start();
    if (!ctx) return;
    count = count || 1;
    for (let i = 0; i < count; i++) {
      if (parts.length >= MAX_PARTICLES) parts.shift(); // drop oldest
      const a = Math.random() * Math.PI * 2;
      const sp = type === 'dust' ? 0.5 + Math.random() * 1.6 : 0.8 + Math.random() * 2.2;
      parts.push({
        x: x + (Math.random() - 0.5) * 8,
        y: y + (Math.random() - 0.5) * 8,
        vx: Math.cos(a) * sp,
        vy: type === 'sparkle' ? -(0.8 + Math.random() * 1.6) : Math.sin(a) * sp,
        life: 0,
        maxLife: type === 'dust' ? 0.45 : 0.7 + Math.random() * 0.3,
        size: type === 'dust' ? 2 + Math.random() * 2 : 1.5 + Math.random() * 2.5,
        color: type === 'dust' ? 'rgba(180,185,195,' : 'rgba(255,209,102,',
        grav: type === 'dust' ? 2.5 : 1.8,
        type: type,
      });
    }
  }

  let lastT = 0;
  function loop(t) {
    if (!running) return;
    rafId = requestAnimationFrame(loop);
    if (!t) t = performance.now();
    let dt = (t - lastT) / 1000;
    lastT = t;
    if (dt > 0.1) dt = 0.1;
    if (!parts.length) { if (ctx) ctx.clearRect(0, 0, window.innerWidth, window.innerHeight); return; }
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life += dt;
      if (p.life >= p.maxLife) { parts.splice(i, 1); continue; }
      p.x += p.vx * dt * 60;
      p.y += p.vy * dt * 60;
      p.vy += p.grav * dt;
      const k = 1 - p.life / p.maxLife; // fade
      ctx.globalAlpha = k;
      ctx.fillStyle = p.color + '1)';
      if (p.type === 'dust') {
        ctx.fillRect(p.x, p.y, p.size, p.size);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + k * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  GM.particles = {
    start: start,
    stop: stop,
    spawn: spawn,
    burst: function (x, y) { spawn(x, y, 'sparkle', 14); }, // golden event
    count: function () { return parts.length; },
  };
})();
