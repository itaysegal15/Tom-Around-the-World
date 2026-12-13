/* Particle effects on one full-screen canvas: confetti, sparkles, exhaust trail, star rain. */
(function () {
  const COLORS = ['#ffd23f', '#ff5fa2', '#38e1ff', '#7ed957', '#b388ff', '#ff9f68', '#ffffff'];
  let canvas, ctx, parts = [], raf = 0, dpr = 1;

  function init(c) {
    canvas = c; ctx = c.getContext('2d');
    const fit = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
    };
    fit(); window.addEventListener('resize', fit);
  }
  function loop() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    const now = performance.now();
    parts = parts.filter((p) => now - p.born < p.life);
    for (const p of parts) {
      const age = (now - p.born) / p.life;
      p.vy += p.g; p.vx *= p.drag; p.vy *= p.drag;
      p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      ctx.save();
      ctx.globalAlpha = p.fade ? Math.max(0, 1 - age) : age > 0.8 ? (1 - age) * 5 : 1;
      ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.kind === 'confetti') { ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); }
      else if (p.kind === 'star') { star(p.s); }
      else if (p.kind === 'heart') { heart(p.s); }
      else if (p.kind === 'paw') { paw(p.s); }
      else if (p.kind === 'streak') { ctx.globalAlpha *= 0.7; ctx.fillRect(-p.s * 2, -1, p.s * 4, 2); }
      else if (p.kind === 'flake') { ctx.beginPath(); ctx.arc(0, 0, p.s / 2, 0, 7); ctx.fill(); }
      else { // glow dot
        const r = p.s * (p.grow ? 1 + age * 1.6 : 1 - age * 0.5);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
        g.addColorStop(0, p.color); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
      }
      ctx.restore();
    }
    raf = parts.length ? requestAnimationFrame(loop) : 0;
    if (!parts.length) ctx.clearRect(0, 0, innerWidth, innerHeight);
  }
  function star(s) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? s * 0.45 : s, a = (i * Math.PI) / 5 - Math.PI / 2;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill();
  }
  function heart(s) {
    ctx.beginPath(); ctx.moveTo(0, s * 0.35);
    ctx.bezierCurveTo(-s, -s * 0.3, -s * 0.45, -s, 0, -s * 0.45);
    ctx.bezierCurveTo(s * 0.45, -s, s, -s * 0.3, 0, s * 0.35); ctx.fill();
  }
  function paw(s) {
    ctx.beginPath(); ctx.ellipse(0, s * 0.25, s * 0.45, s * 0.38, 0, 0, 7); ctx.fill();
    [[-0.5, -0.25], [-0.18, -0.55], [0.18, -0.55], [0.5, -0.25]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x * s, y * s, s * 0.18, 0, 7); ctx.fill(); });
  }
  function add(p) {
    parts.push(Object.assign({ born: performance.now(), rot: 0, vr: 0, g: 0, drag: 1, fade: false }, p));
    if (parts.length > 600) parts.splice(0, parts.length - 600);
    if (!raf) raf = requestAnimationFrame(loop);
  }
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  const FX = {
    init,
    confetti(x, y, n = 40, spread = 1) {
      for (let i = 0; i < n; i++) {
        const a = rnd(-Math.PI, 0), v = rnd(4, 10) * spread;
        add({ kind: Math.random() < 0.3 ? 'star' : 'confetti', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, g: 0.28, drag: 0.985, vr: rnd(-0.3, 0.3), s: rnd(6, 11), color: pick(COLORS), life: rnd(1300, 2100) });
      }
    },
    burst(x, y, color, n = 18) {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, v = rnd(2.5, 6);
        add({ kind: Math.random() < 0.5 ? 'star' : 'dot', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0.93, s: rnd(4, 8), color: color || pick(COLORS), life: rnd(600, 1000), fade: true });
      }
    },
    trail(x, y, angle) {
      const a = (angle * Math.PI) / 180 + Math.PI;
      add({ kind: 'dot', x: x + Math.cos(a) * 26, y: y + Math.sin(a) * 26, vx: Math.cos(a) * 1.2 + rnd(-0.4, 0.4), vy: Math.sin(a) * 1.2 + rnd(-0.4, 0.4), s: rnd(5, 9), color: pick(['#ffd23f', '#ff9f68', '#fff3b0']), life: 520, fade: true, grow: true });
    },
    rain(n = 70) {
      for (let i = 0; i < n; i++) {
        setTimeout(() => add({ kind: 'star', x: rnd(0, innerWidth), y: -20, vx: rnd(-1, 1), vy: rnd(2, 5), g: 0.05, vr: rnd(-0.1, 0.1), s: rnd(6, 13), color: pick(['#ffd23f', '#fff3b0', '#ffe680', '#ffffff']), life: 3200 }), i * 30);
      }
    },
    // hearts / paw prints / stars floating up from a point (pet reactions)
    love(x, y, kind, n = 12) {
      for (let i = 0; i < n; i++) {
        const k = i % 3 === 0 ? 'star' : kind;
        add({ kind: k, x: x + rnd(-30, 30), y: y + rnd(-10, 10), vx: rnd(-1.2, 1.2), vy: rnd(-3.4, -1.6), drag: 0.985, vr: rnd(-0.05, 0.05), s: rnd(8, 14),
          color: k === 'star' ? '#ffd23f' : kind === 'heart' ? pick(['#ff5fa2', '#ff8fc8', '#ff3d6e']) : pick(['#b388ff', '#ffffff', '#ffb02e']), life: rnd(900, 1400), fade: true });
      }
    },
    stopAtmo() { FX._atmo = (FX._atmo || 0) + 1; },
    // a paused game / another screen: the confetti still in the air is gone (never left hanging over the new screen)
    clear() { parts = []; if (ctx) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, innerWidth, innerHeight); } },
    // planet atmospheres during the space journey
    atmo(kind, ms) {
      const end = performance.now() + ms, W = innerWidth, H = innerHeight, token = (FX._atmo = (FX._atmo || 0) + 1);
      const tick = () => {
        if (performance.now() > end || token !== FX._atmo) return;
        const spawn = {
          mercury: () => add({ kind: 'dot', x: rnd(0, W), y: H + 10, vx: rnd(-0.4, 0.4), vy: rnd(-2.6, -1.2), s: rnd(4, 8), color: pick(['#ff9a3c', '#ffd23f', '#ff5a1f']), life: 2600, fade: true }),
          venus: () => add({ kind: 'dot', x: rnd(0, W), y: rnd(0, H), vx: rnd(0.3, 0.9), vy: rnd(-0.2, 0.2), s: rnd(18, 34), color: 'rgba(255,224,140,0.55)', life: 3000, fade: true, grow: true }),
          mars: () => add({ kind: 'streak', x: -20, y: rnd(0, H), vx: rnd(6, 11), vy: rnd(-0.4, 0.4), s: rnd(4, 9), color: pick(['#ff8a5c', '#d4532c', '#ffb38a']), life: 1800 }),
          jupiter: () => add({ kind: 'dot', x: rnd(0, W), y: rnd(0, H), vx: rnd(1, 2.5), vy: 0, s: rnd(10, 22), color: pick(['rgba(240,180,120,0.5)', 'rgba(200,120,80,0.45)']), life: 2400, fade: true, grow: true }),
          saturn: () => add({ kind: 'star', x: rnd(0, W), y: rnd(0, H), vx: 0, vy: 0, s: rnd(3, 7), color: pick(['#fff3c4', '#ffe29a']), life: 1400, fade: true }),
          uranus: () => add({ kind: 'flake', x: rnd(0, W), y: -10, vx: rnd(-0.6, 0.6), vy: rnd(1.2, 2.6), s: rnd(3, 7), color: '#dfffff', life: 4200 }),
          neptune: () => add({ kind: 'streak', x: W + 20, y: rnd(0, H), vx: rnd(-12, -7), vy: 0, s: rnd(5, 10), color: pick(['#9fd0ff', '#4f7dff', '#ffffff']), life: 1600 }),
          pluto: () => add({ kind: 'heart', x: rnd(0, W), y: H + 10, vx: rnd(-0.5, 0.5), vy: rnd(-2, -1), vr: rnd(-0.03, 0.03), s: rnd(7, 12), color: pick(['#ff8fc8', '#ffd1e8', '#ff5fa2']), life: 3200, fade: true }),
          haumea: () => add({ kind: 'flake', x: rnd(0, W), y: -10, vx: rnd(-0.8, 0.8), vy: rnd(1, 2.2), s: rnd(3, 7), color: '#ffffff', life: 4200 }),
          makemake: () => add({ kind: 'dot', x: rnd(0, W), y: H + 10, vx: rnd(-0.4, 0.4), vy: rnd(-2.2, -1), s: rnd(4, 8), color: pick(['#e0784a', '#ffd2b0']), life: 2600, fade: true }),
          eris: () => add({ kind: 'star', x: rnd(0, W), y: rnd(0, H), vx: 0, vy: 0, s: rnd(3, 7), color: pick(['#ffffff', '#cfc8ff']), life: 1400, fade: true }),
        }[kind];
        if (spawn) { spawn(); if (Math.random() < 0.5) spawn(); }
        setTimeout(tick, kind === 'venus' || kind === 'jupiter' ? 220 : 90);
      };
      tick();
    },
    fireworks(cx, cy, color) {
      for (let k = 0; k < 5; k++) setTimeout(() => FX.burst(cx + rnd(-160, 160), cy + rnd(-90, 60), color || pick(COLORS), 26), k * 260);
    },
  };
  window.KQ = window.KQ || {};
  window.KQ.FX = FX;
})();
