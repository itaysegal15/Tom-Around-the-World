/* The opening.
   1) Title screen (silent – phones allow sound only after a tap): a lively solar system on a canvas – a big
      Sun, tilted orbits, the asteroid belt, faraway twinkling stars, comets and little spaceships passing by.
   2) "התחל": happy intro music starts, choose a save (or make / edit one).
   3) The flight: the view flies in to the Earth until it sits exactly where the home screen's Earth is,
      "ברוכים הבאים לתום מסביב לעולם!" with confetti, then the home screen's own ship somersaults in to its
      place and the top bar, title and games pop in. The intro music ends with the animation, then the usual
      music starts.
   opts.slots (from the settings): only the saves, then straight back. */
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const COLORS = ['#ff5a5a', '#ff9b42', '#ffd23f', '#3ddc84', '#38a8ff', '#a77bff', '#ff6fb5'];
  const WELCOME = 'ברוכים הבאים לתום מסביב לעולם!';
  const ZOOM = 2300, SHIP = 1700, REVEAL = 1300;            // the flight, in ms (the music's ending fits it)
  let game, el, timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

  // ------------------------------------------------------------------ intro music (WebAudio, its own)
  const Music = {
    on: false, out: null, next: 0, step: 0, timer: 0,
    LOOP: { bpm: 132, lead: [72, 76, 79, 84, 0, 79, 81, 0, 77, 81, 84, 0, 81, 79, 76, 0, 74, 77, 81, 86, 0, 84, 81, 0, 79, 76, 72, 74, 76, 0, 79, 0],
      bass: [48, 0, 55, 0, 53, 0, 60, 0, 50, 0, 57, 0, 55, 0, 59, 0] },
    hz: (n) => 440 * Math.pow(2, (n - 69) / 12),
    tone(f, t, d, type, v) {
      const { ctx } = this.A, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.setValueAtTime(v, t + d * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(this.out); o.start(t); o.stop(t + d + 0.05);
    },
    drum(t, k) {
      const { ctx } = this.A;
      if (k === 'k') { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15); o.connect(g); g.connect(this.out); o.start(t); o.stop(t + 0.16); return; }
      if (!this.noise) { const len = Math.floor(ctx.sampleRate * 0.05); this.noise = ctx.createBuffer(1, len, ctx.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len); }
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = this.noise; f.type = 'highpass'; f.frequency.value = 6000; g.gain.value = 0.1;
      s.connect(f); f.connect(g); g.connect(this.out); s.start(t);
    },
    start() {
      const A = KQ.Audio.raw && KQ.Audio.raw(); if (!A || !A.ctx || this.on) return;
      this.A = A; this.on = true; this.final = false;
      this.out = A.ctx.createGain(); this.out.gain.value = 0.3; this.out.connect(A.out);
      this.next = A.ctx.currentTime + 0.1; this.step = 0;
      const e8 = 30 / this.LOOP.bpm, L = this.LOOP;
      const tick = () => {   // scheduled well ahead, so a busy moment on the phone doesn't make it stutter
        while (this.on && !this.final && this.next < this.A.ctx.currentTime + 0.8 && !(this.endAt && this.next >= this.endAt - 1e-6)) {
          const k = this.step, t = this.next, l = L.lead[k % L.lead.length], b = L.bass[k % L.bass.length];
          if (l) this.tone(this.hz(l), t, e8 * 0.9, 'square', 0.1);
          if (b) this.tone(this.hz(b), t, e8 * 1.8, 'triangle', 0.25);
          if (k % 4 === 0) this.drum(t, 'k'); if (k % 2 === 1) this.drum(t, 'h');
          this.step++; this.next += e8;
        }
        if (this.endAt && this.next >= this.endAt - 1e-6 && !this.chorded) { this.chorded = true; this.chord(this.endAt); }
      };
      tick(); this.timer = setInterval(tick, 120);
    },
    // the flight: the same happy loop goes on, and ends on a bar line (about ms from now) with a big happy chord
    end(ms) {
      if (!this.on) this.start(); if (!this.on) return;
      const { ctx } = this.A, e8 = 30 / this.LOOP.bpm, bar = e8 * 8;
      let k = this.step, t = this.next;
      const want = ctx.currentTime + ms / 1000;
      while (t + bar / 2 < want || k % 8) { t += e8; k++; }   // the bar line nearest to the wanted end
      this.endAt = t; this.chorded = false;
    },
    chord(t) {
      [72, 76, 79, 84, 88].forEach((n) => this.tone(this.hz(n), t, 1.4, 'square', 0.07));
      this.tone(this.hz(48), t, 1.6, 'triangle', 0.3); this.drum(t, 'k');
    },
    // the ending: a rising run during the flight and a big happy chord when the games appear
    finale(ms) {
      if (!this.on) this.start(); if (!this.on) return;
      this.final = true; clearInterval(this.timer);
      const { ctx } = this.A, t0 = Math.max(ctx.currentTime + 0.05, Math.min(this.next, ctx.currentTime + 0.3)), e8 = ms / 1000 / 32;
      const run = [60, 64, 67, 72, 64, 67, 72, 76, 67, 72, 76, 79, 72, 76, 79, 84, 74, 77, 81, 86, 76, 79, 84, 88, 77, 81, 84, 89, 79, 83, 86, 91];
      const bass = [48, 52, 55, 53, 57, 60, 55, 59];
      run.forEach((n, i) => {
        const t = t0 + i * e8; this.tone(this.hz(n), t, e8 * 0.9, 'square', 0.09);
        if (i % 4 === 0) { this.drum(t, 'k'); this.tone(this.hz(bass[i / 4]), t, e8 * 3.6, 'triangle', 0.25); } else this.drum(t, 'h');
      });
      const tc = t0 + 32 * e8;   // the chord
      [72, 76, 79, 84, 88].forEach((n) => this.tone(this.hz(n), tc, 1.4, 'square', 0.07));
      this.tone(this.hz(48), tc, 1.6, 'triangle', 0.3); this.drum(tc, 'k');
    },
    stop() {
      this.on = false; this.final = false; this.chorded = false; this.endAt = 0; clearInterval(this.timer);
      if (this.out) { const o = this.out; try { o.gain.setTargetAtTime(0.0001, o.context.currentTime + 1.5, 0.2); } catch (e) { /* closed */ } setTimeout(() => o.disconnect(), 3000); this.out = null; }
    },
  };

  // ------------------------------------------------------------------ the solar system (one canvas)
  const PLANETS = [
    { id: 'mercury', c: ['#d9c3a5', '#8a7560'], r: 0.012 }, { id: 'venus', c: ['#ffe2a8', '#c98d3a'], r: 0.018 },
    { id: 'earth', c: ['#7fd0ff', '#1f5fd0'], r: 0.02, land: true }, { id: 'mars', c: ['#ff9b6b', '#b83a1a'], r: 0.015 },
    { id: 'jupiter', c: ['#ffd9a8', '#c27a3c'], r: 0.042, bands: true }, { id: 'saturn', c: ['#ffeab0', '#c9a14a'], r: 0.035, ring: true },
    { id: 'uranus', c: ['#c4fbff', '#4fc9e0'], r: 0.026 }, { id: 'neptune', c: ['#8fb0ff', '#2a45c8'], r: 0.025 },
  ];
  const Sky = {
    init(cv) {
      this.cv = cv; this.ctx = cv.getContext('2d');
      this.stars = Array.from({ length: 160 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.4 + 0.3, p: Math.random() * 6.28, s: 0.5 + Math.random() * 2 }));
      this.belt = Array.from({ length: 140 }, () => ({ a: Math.random() * 6.28, d: 0.53 + Math.random() * 0.06, s: 0.04 + Math.random() * 0.03 }));
      this.orb = PLANETS.map((p, i) => Object.assign({}, p, { d: [0.2, 0.27, 0.35, 0.44, 0.66, 0.79, 0.9, 1][i], a: Math.random() * 6.28, sp: 0.5 / Math.pow(i + 1, 1.05) }));
      this.extras = []; this.nextExtra = performance.now() + 600; this.zoom = null; this.last = performance.now();
    },
    // layout from the current screen size every frame (turning the phone never leaves it off-centre)
    geo() {
      const W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
      if (this.cv.width !== Math.round(W * dpr) || this.cv.height !== Math.round(H * dpr)) { this.cv.width = Math.round(W * dpr); this.cv.height = Math.round(H * dpr); }
      return { W, H, dpr, cx: W * 0.5, cy: H * 0.56, R: Math.min(W * 0.46, H * 1.05), tilt: -0.3, flat: 0.36 };
    },
    pos(g, d, a) { // a point on a tilted orbit
      const x = Math.cos(a) * d * g.R, y = Math.sin(a) * d * g.R * g.flat;
      return [g.cx + x * Math.cos(g.tilt) - y * Math.sin(g.tilt), g.cy + x * Math.sin(g.tilt) + y * Math.cos(g.tilt)];
    },
    ring(c, x, y, r, back) { c.save(); c.translate(x, y); c.rotate(-0.35); c.strokeStyle = 'rgba(255,230,160,.85)'; c.lineWidth = Math.max(1, r * 0.22); c.beginPath(); c.ellipse(0, 0, r * 2, r * 0.6, 0, back ? Math.PI : 0, back ? 2 * Math.PI : Math.PI); c.stroke(); c.restore(); },
    planet(c, x, y, r, p) {
      if (p.ring) this.ring(c, x, y, r, true);
      const gr = c.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
      gr.addColorStop(0, p.c[0]); gr.addColorStop(1, p.c[1]);
      c.fillStyle = gr; c.beginPath(); c.arc(x, y, r, 0, 6.29); c.fill();
      if (p.land) { c.save(); c.beginPath(); c.arc(x, y, r, 0, 6.29); c.clip(); c.fillStyle = '#5fd36a';
        [[-0.4, -0.2, 0.45], [0.35, 0.25, 0.4], [-0.1, 0.55, 0.3], [0.45, -0.45, 0.25]].forEach(([dx, dy, s]) => { c.beginPath(); c.ellipse(x + dx * r, y + dy * r, s * r, s * r * 0.7, 0.6, 0, 6.29); c.fill(); }); c.restore(); }
      if (p.bands) { c.save(); c.beginPath(); c.arc(x, y, r, 0, 6.29); c.clip(); c.fillStyle = 'rgba(150,80,30,.35)'; [-0.4, 0, 0.35].forEach((k) => c.fillRect(x - r, y + k * r, r * 2, r * 0.16)); c.restore(); }
      if (p.ring) this.ring(c, x, y, r, false);
    },
    frame(now) {
      const g = this.geo(), c = this.ctx, dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
      c.setTransform(g.dpr, 0, 0, g.dpr, 0, 0); c.clearRect(0, 0, g.W, g.H);
      // faraway stars (they don't zoom)
      c.fillStyle = '#fff';
      this.stars.forEach((s) => { c.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(now / 1000 * s.s + s.p)); c.fillRect(s.x * g.W, s.y * g.H, s.r, s.r); });
      c.globalAlpha = 1;
      // the camera flies to the Earth when zooming
      const earth = this.orb[2];
      const z = this.zoom ? ease(Math.min(1, (now - this.zoom.t0) / ZOOM)) : 0, spin = 1 - z * 0.95;
      this.orb.forEach((o) => { if (!(this.zoom && o === earth)) o.a += o.sp * dt * spin; });
      this.belt.forEach((b) => { b.a += b.s * dt * spin; });
      const [ex, ey] = this.pos(g, earth.d, earth.a), er = earth.r * g.R;
      let S = 1, tx = 0, ty = 0;
      if (this.zoom) { const T = this.zoom.target(); S = 1 + (T.r / er - 1) * z; tx = ex + (T.x - ex) * z - ex * S; ty = ey + (T.y - ey) * z - ey * S; }
      c.setTransform(g.dpr * S, 0, 0, g.dpr * S, g.dpr * tx, g.dpr * ty);
      c.lineWidth = 1 / S; c.strokeStyle = 'rgba(160,190,255,.22)';
      this.orb.forEach((o) => { c.beginPath(); c.ellipse(g.cx, g.cy, o.d * g.R, o.d * g.R * g.flat, g.tilt, 0, 6.29); c.stroke(); });
      c.fillStyle = 'rgba(210,190,160,.7)';
      this.belt.forEach((b) => { const [x, y] = this.pos(g, b.d, b.a); c.fillRect(x, y, 1.6, 1.6); });
      const sunR = g.R * 0.1, list = this.orb.map((o) => { const [x, y] = this.pos(g, o.d, o.a); return { o, x, y }; });
      const draw = (it) => this.planet(c, it.x, it.y, it.o.r * g.R, it.o);
      list.filter((it) => it.y < g.cy).forEach(draw);                 // behind the Sun
      const glow = c.createRadialGradient(g.cx, g.cy, sunR * 0.3, g.cx, g.cy, sunR * 3.2); glow.addColorStop(0, 'rgba(255,210,80,.55)'); glow.addColorStop(1, 'rgba(255,150,0,0)');
      c.fillStyle = glow; c.beginPath(); c.arc(g.cx, g.cy, sunR * 3.2, 0, 6.29); c.fill();
      c.save(); c.translate(g.cx, g.cy); c.rotate(now / 4000); c.fillStyle = '#ffb300';
      for (let k = 0; k < 12; k++) { c.rotate(Math.PI / 6); c.beginPath(); c.moveTo(sunR * 0.9, -sunR * 0.16); c.lineTo(sunR * (1.32 + 0.08 * Math.sin(now / 300 + k)), 0); c.lineTo(sunR * 0.9, sunR * 0.16); c.fill(); }
      c.restore();
      const sg = c.createRadialGradient(g.cx - sunR * 0.3, g.cy - sunR * 0.3, sunR * 0.1, g.cx, g.cy, sunR); sg.addColorStop(0, '#fff6c0'); sg.addColorStop(0.6, '#ffd23f'); sg.addColorStop(1, '#ff9b1a');
      c.fillStyle = sg; c.beginPath(); c.arc(g.cx, g.cy, sunR, 0, 6.29); c.fill();
      list.filter((it) => it.y >= g.cy).forEach(draw);                // in front of the Sun
      if (z < 0.6) { c.strokeStyle = `rgba(127,220,255,${(1 - z / 0.6) * (0.5 + 0.5 * Math.sin(now / 250))})`; c.lineWidth = 2 / S; c.beginPath(); c.arc(ex, ey, er * 2.2, 0, 6.29); c.stroke(); }
      // passing comets and little ships
      c.setTransform(g.dpr, 0, 0, g.dpr, 0, 0);
      if (now > this.nextExtra && !this.zoom) {
        this.nextExtra = now + 1400 + Math.random() * 2400;
        const left = Math.random() < 0.5;
        this.extras.push({ kind: Math.random() < 0.55 ? 'ship' : 'comet', x: left ? -40 : g.W + 40, y: g.H * (0.1 + Math.random() * 0.75), vx: (left ? 1 : -1) * (90 + Math.random() * 110), vy: (Math.random() - 0.5) * 40, c: ['#ff5a5a', '#38a8ff', '#3ddc84', '#ffd23f', '#a77bff'][Math.floor(Math.random() * 5)] });
      }
      this.extras = this.extras.filter((e) => e.x > -90 && e.x < g.W + 90);
      this.extras.forEach((e) => {
        e.x += e.vx * dt; e.y += e.vy * dt;
        const dir = Math.sign(e.vx), k = e.vy / Math.abs(e.vx);
        if (e.kind === 'comet') {
          const tx2 = e.x - dir * 70, ty2 = e.y - k * 70 * dir, tail = c.createLinearGradient(e.x, e.y, tx2, ty2);
          tail.addColorStop(0, 'rgba(255,255,255,.9)'); tail.addColorStop(1, 'rgba(120,200,255,0)');
          c.strokeStyle = tail; c.lineWidth = 3; c.beginPath(); c.moveTo(e.x, e.y); c.lineTo(tx2, ty2); c.stroke();
          c.fillStyle = '#fff'; c.beginPath(); c.arc(e.x, e.y, 3, 0, 6.29); c.fill();
        } else {
          c.save(); c.translate(e.x, e.y); c.rotate(Math.atan2(e.vy, e.vx));
          c.fillStyle = 'rgba(255,170,60,.9)'; c.beginPath(); c.moveTo(-10, -3); c.lineTo(-18 - 4 * Math.random(), 0); c.lineTo(-10, 3); c.fill();
          c.fillStyle = e.c; c.beginPath(); c.moveTo(12, 0); c.lineTo(-10, -7); c.lineTo(-7, 0); c.lineTo(-10, 7); c.closePath(); c.fill();
          c.fillStyle = '#bfeaff'; c.beginPath(); c.arc(3, 0, 2.6, 0, 6.29); c.fill();
          c.restore();
        }
      });
    },
  };

  const Intro = {
    init(g) { game = g; el = $('intro'); },
    open(opts = {}) {
      timers.forEach(clearTimeout); timers = [];
      this.fromSettings = !!opts.slots;
      el.className = 'screen intro';
      el.innerHTML = `<canvas class="in-canvas" id="in-canvas"></canvas>
        <h1 class="in-title" id="in-title"><span>תום מסביב לעולם</span></h1>
        <button class="in-start" id="in-start">${KQ.Art.ICON.play}<span>התחל</span></button>
        <div class="in-slots" id="in-slots" hidden></div>`;
      KQ.Screens.show('intro');
      KQ.Audio.hush(true);                                   // the usual music waits for the end of the show
      Sky.init($('in-canvas'));
      cancelAnimationFrame(this.raf);
      const loop = (t) => { if (!el.classList.contains('on')) return; Sky.frame(t); this.raf = requestAnimationFrame(loop); };
      this.raf = requestAnimationFrame(loop);
      if (opts.slots) { el.classList.add('picking'); return this.slots(); }
      el.classList.add('title');
      later(() => $('in-title').classList.add('in'), 300);
      later(() => $('in-start').classList.add('in'), 900);
      // where sound may start by itself (the app): the happy music and "welcome…" right on the title screen
      this.welcomed = false;
      later(() => {
        KQ.Audio.unlock(); const A = KQ.Audio.raw && KQ.Audio.raw();
        const go = () => { if (this.welcomed || !el.classList.contains('title') || !A || !A.ctx || A.ctx.state !== 'running') return; this.welcomed = true; Music.start(); KQ.Voice.say(WELCOME); };
        go(); if (!this.welcomed && A && A.ctx && A.ctx.resume) A.ctx.resume().then(go).catch(() => {});
      }, 1100);
      $('in-start').onclick = () => {
        KQ.Audio.unlock(); Music.start(); KQ.Audio.play('sparkle');   // (the music goes on if it already plays)
        const hi = !this.welcomed; this.welcomed = true;
        el.classList.remove('title'); this.slots(hi);
        KQ.Cloud.onStart().then((changed) => { if (changed && el.classList.contains('picking')) this.slots(); });
      };
    },

    // ------------------------------------------------------------------ the flight into the home screen
    fly() {
      const W = innerWidth, H = innerHeight;
      el.classList.remove('picking'); el.classList.add('flying');
      $('in-slots').hidden = true;
      // the home screen is laid out underneath (only its sky and Earth show) so the flight ends exactly there
      KQ.Screens.renderMenu(game);
      const menu = $('menu'); menu.classList.add('arriving'); KQ.Screens.show('menu');
      const target = () => { const r = menu.querySelector('.menu-earth').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 }; };
      Sky.zoom = { t0: performance.now(), target };
      Music.end(ZOOM + SHIP);   // the same happy loop goes on and ends with a chord as the games appear
      KQ.Audio.play('whoosh');
      later(() => { KQ.FX.confetti(W * 0.3, H, 60, 1.3); KQ.FX.confetti(W * 0.8, H, 60, 1.3); }, ZOOM * 0.45);
      // a soft white flash on the Earth hides the swap from the drawn Earth to the home screen's Earth
      later(() => {
        const T = target(), f = document.createElement('div'); f.className = 'earth-flash';
        Object.assign(f.style, { left: T.x - T.r * 1.15 + 'px', top: T.y - T.r * 1.15 + 'px', width: T.r * 2.3 + 'px', height: T.r * 2.3 + 'px' });
        document.body.appendChild(f);
        f.animate([{ opacity: 0, scale: '.85' }, { opacity: 1, scale: '1', offset: 0.35 }, { opacity: 0, scale: '1.12' }], { duration: 900, easing: 'ease-out' }).onfinish = () => f.remove();
        KQ.Audio.play('sparkle');
      }, ZOOM - 330);
      later(() => el.classList.add('leaving'), ZOOM - 60);
      later(() => {
        cancelAnimationFrame(this.raf); KQ.Screens.hide('intro'); el.classList.remove('leaving', 'flying');
        later(() => { if (!el.classList.contains('on')) el.innerHTML = ''; }, SHIP + REVEAL + 600);   // emptied later, when nothing moves
        // the home screen's ship somersaults in to its own place
        const hero = $('m-hero'); hero.classList.add('flying-in');
        hero.animate([
          { transform: 'translate(-110vw, 12vh) rotate(-8deg) scale(.7)' },
          { transform: 'translate(-40vw, -10vh) rotate(-20deg) scale(.85)', offset: 0.4 },
          { transform: 'translate(-10vw, -16vh) rotate(-300deg) scale(.95)', offset: 0.75 },
          { transform: 'translate(0, 0) rotate(-360deg) scale(1)' },   // one way only: ends a full turn round = upright
        ], { duration: SHIP, easing: 'cubic-bezier(.3,.6,.4,1)' });
        KQ.Audio.play('whoosh');
        later(() => { const r = hero.getBoundingClientRect(); KQ.FX.confetti(r.left + r.width / 2, r.top + r.height / 2, 60, 1.2); KQ.Audio.play('yay'); }, SHIP - 150);
        later(() => {                                        // the top bar, the title and the games pop in
          menu.classList.remove('arriving'); hero.classList.remove('flying-in');
          KQ.Screens.placeTitle();
          menu.querySelectorAll('.menu-top, .logo, .modes > *').forEach((b, k) =>
            b.animate([{ opacity: 0, translate: '0 -14px', scale: '.7' }, { opacity: 1, translate: '0 0', scale: '1' }], { duration: 420, delay: k * 110, easing: 'cubic-bezier(.3,1.6,.5,1)', fill: 'backwards' }));   // (translate/scale keep each element's own transform)
        }, SHIP);
        later(() => this.done(), SHIP + REVEAL);
      }, ZOOM);
    },
    done() { Music.stop(); KQ.Audio.hush(false); KQ.Audio.music('menu'); },

    // ------------------------------------------------------------------ the 3 saves
    slots(hi) {
      el.classList.add('picking');
      const box = $('in-slots'); box.hidden = false;
      const active = KQ.Store.activeSlot(), I = KQ.Art.ICON;
      const card = (i) => {
        const d = KQ.Store.peek(i);
        if (!d) return `<button class="in-slot empty" data-i="${i}"><b class="plus">+</b><span>שמירה חדשה</span></button>`;
        const p = d.profile || { name: 'תום', color: '#38a8ff' }, moons = Object.keys(d.moons || {}).length, pass = Object.keys(d.found || {}).length;
        return `<button class="in-slot" data-i="${i}" style="--c:${p.color}">${i === active ? '<i class="now">עכשיו</i>' : ''}
          <b class="name">${esc(p.name)}</b>
          <span class="st"><span><i class="coin"></i>${d.coins || 0}</span><span>${I.moon}${moons}</span><span>${I.passport}${pass}</span></span>
          <i class="edit" data-edit="${i}" role="button" aria-label="עריכה">✏️</i><i class="bin" data-bin="${i}" role="button" aria-label="מחיקה">🗑️</i></button>`;
      };
      box.innerHTML = `<h2>בחרו שמירה</h2><div class="in-cards">${[1, 2, 3].map(card).join('')}</div>`;
      box.querySelectorAll('.bin').forEach((t) => t.onclick = (e) => { e.stopPropagation(); KQ.Audio.play('click'); this.remove(+t.dataset.bin); });
      box.querySelectorAll('.edit').forEach((t) => t.onclick = (e) => { e.stopPropagation(); KQ.Audio.play('click'); this.form(+t.dataset.edit, true); });
      box.querySelectorAll('.in-slot').forEach((b) => b.onclick = () => {
        KQ.Audio.play('pop'); const i = +b.dataset.i;
        if (b.classList.contains('empty')) this.form(i); else this.choose(i);
      });
      if (hi) KQ.Voice.sequence([{ text: WELCOME }, { text: 'בחרו שמירה!' }]);   // no sound was allowed before the tap
      else if (!KQ.Voice.busy()) KQ.Voice.say('בחרו שמירה!');
    },
    // a new save, or (edit) a new name / colour for an existing one
    form(i, edit) {
      const box = $('in-slots'), d = edit ? KQ.Store.peek(i) : null, p = (d && d.profile) || { name: edit ? 'תום' : '', color: COLORS[(i * 2) % COLORS.length] };
      let color = p.color;
      box.innerHTML = `<h2>${edit ? 'עריכת שמירה' : 'שמירה חדשה'}</h2><div class="in-form">
        <label>איך קוראים לך?<input id="in-name" maxlength="12" autocomplete="off" placeholder="שם" value="${esc(p.name)}"></label>
        <div class="in-colors">${COLORS.map((c) => `<button class="sw" data-c="${c}" style="--c:${c}" aria-label="צבע"></button>`).join('')}</div>
        <div class="in-actions"><button class="btn small" id="in-go">${edit ? 'שמירה' : `${KQ.Art.ICON.play}<span>יוצאים לדרך!</span>`}</button>
        <button class="btn small purple" id="in-back">חזרה</button></div></div>`;
      const pickC = (c) => { color = c; box.querySelectorAll('.sw').forEach((s) => s.classList.toggle('on', s.dataset.c === c)); $('in-name').style.borderColor = c; };
      pickC(color);
      box.querySelectorAll('.sw').forEach((s) => s.onclick = () => { KQ.Audio.play('pop'); pickC(s.dataset.c); });
      $('in-back').onclick = () => { KQ.Audio.play('click'); this.slots(); };
      $('in-go').onclick = () => {
        const name = ($('in-name').value || '').trim() || 'תום';
        if (edit) {
          if (i === KQ.Store.activeSlot()) { game.store.data.profile = Object.assign({}, game.store.data.profile, { name, color }); game.store.save(); }
          else { const data = KQ.Store.peek(i); data.profile = Object.assign({}, data.profile, { name, color }); data.updatedAt = Date.now(); KQ.Store.put(i, data); if (KQ.Store.onSave) KQ.Store.onSave(); }
          KQ.Audio.play('pop'); return this.slots();
        }
        KQ.Audio.play('fanfare');
        KQ.Store.create(i, name, color, game.store.data.settings);
        this.freshMade = true; this.choose(i);
      };
      if (!edit) KQ.Voice.say('שמירה חדשה!');
    },
    remove(i) {
      const S = KQ.Screens, d = KQ.Store.peek(i), name = (d && d.profile && d.profile.name) || 'תום';
      S.password().then((ok) => ok && S.confirm('למחוק את השמירה?', `כל ההתקדמות של ${name} – כוכבים, ירחים, מטבעות ודגלים – תימחק.`, 'כן, למחוק', 'לא').then((yes) => {
        if (!yes) return;
        KQ.Store.remove(i);
        if (i === KQ.Store.activeSlot()) game.store.blank();
        KQ.Audio.play('pop'); this.slots();
      }));
    },
    choose(i) {
      if (i !== KQ.Store.activeSlot() || this.freshMade) {
        if (game.run || game.mode !== 'menu') game.toMenu();
        game.store.switchTo(i); this.freshMade = false;
        game.applySettings(); KQ.ShipPaint.refresh(); KQ.Coins.refresh(); KQ.Ach.init(game);
      }
      if (this.fromSettings) return this.close();
      this.fly();
    },
    close() {
      timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(this.raf);
      el.classList.add('leaving');
      KQ.Screens.renderMenu(game); KQ.Screens.show('menu');
      Music.stop(); KQ.Audio.hush(false); KQ.Audio.music('menu');
      setTimeout(() => { KQ.Screens.hide('intro'); el.classList.remove('leaving'); el.innerHTML = ''; }, 400);
    },
  };
  window.KQ = window.KQ || {};
  window.KQ.Intro = Intro;
})();
