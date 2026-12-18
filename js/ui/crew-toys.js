/* Toys in Tom's spaceship room:
   - the Earth in the window: a real little globe you can spin any way, at any speed (it keeps turning
     and slowly settles back to a gentle spin)
   - a telescope: a big view of the Earth; tap a continent to hear its name
   - a ball by the pets' bed: throw it, the pets race for it and the first one brings it back
   - a speaker with 5 original 8-bit songs: tap to play (the pets dance like crazy), tap again to stop;
     each time it plays the next song in turn */
(function () {
  const rad = Math.PI / 180, deg = 180 / Math.PI;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);

  // ------------------------------------------------------------------ rotations (versors)
  const V = (e) => { const [l, p, g] = e.map((x) => x * rad / 2); const sl = Math.sin(l), cl = Math.cos(l), sp = Math.sin(p), cp = Math.cos(p), sg = Math.sin(g), cg = Math.cos(g);
    return [cl * cp * cg + sl * sp * sg, sl * cp * cg - cl * sp * sg, cl * sp * cg + sl * cp * sg, cl * cp * sg - sl * sp * cg]; };
  const toAngles = (q) => [Math.atan2(2 * (q[0] * q[1] + q[2] * q[3]), 1 - 2 * (q[1] * q[1] + q[2] * q[2])) * deg,
    Math.asin(clamp(2 * (q[0] * q[2] - q[3] * q[1]), -1, 1)) * deg, Math.atan2(2 * (q[0] * q[3] + q[1] * q[2]), 1 - 2 * (q[2] * q[2] + q[3] * q[3])) * deg];
  const mul = (a, b) => [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
    a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];

  const REGION = { europe: '#7ed957', asia: '#ffcf4a', africa: '#ff9b42', namerica: '#4fd1a5', samerica: '#b8e04a', oceania: '#ff8fd0', antarctica: '#f2f8ff' };
  const REGION_NAME = { europe: 'אירופה', asia: 'אסיה', africa: 'אפריקה', namerica: 'צפון אמריקה', samerica: 'דרום אמריקה', oceania: 'אוסטרליה', antarctica: 'אנטארקטיקה' };
  // land that isn't one of the game's countries (Greenland, Antarctica, small islands): by where it is
  function continentAt([lon, lat]) {
    if (lat < -60) return 'antarctica';
    if (lon < -10 && lon > -75 && lat > 58) return 'namerica';       // Greenland
    if (lon < -140 || (lon > 110 && lat < -10)) return 'oceania';
    if (lon >= -170 && lon < -30) return lat > 8 ? 'namerica' : 'samerica';
    if (lon >= -30 && lon < 45 && lat > 36) return 'europe';
    if (lon >= -30 && lon < 60 && lat <= 36) return 'africa';
    return 'asia';
  }
  let regionOf = null;
  function regions() {
    if (!regionOf) {
      regionOf = new Map(); const R = {}; (KQ.COUNTRIES || []).forEach((c) => { R[c.c] = c.r; });
      KQ.GeoData.features.forEach((f) => regionOf.set(f, R[f.properties.c] || continentAt(d3.geoCentroid(f))));
    }
    return regionOf;
  }
  /* The oceans, roughly, as boxes of [west, east, south, north] (enough for a child's globe). */
  const OCEANS = [
    { id: 'pacific', name: 'האוקיינוס השקט', color: '#2f7fe0', boxes: [[147, 180, -58, 66], [120, 147, -10, 66], [-180, -100, -58, 66], [-100, -70, -58, 8], [-100, -82, 8, 17]] },
    { id: 'atlantic', name: 'האוקיינוס האטלנטי', color: '#1f63c8', boxes: [[-70, 20, -58, 66], [-100, -70, 17, 66], [-82, -70, 8, 17]] },
    { id: 'indian', name: 'האוקיינוס ההודי', color: '#2a8ad0', boxes: [[20, 120, -58, 30], [120, 147, -58, -10]] },
    { id: 'arctic', name: 'האוקיינוס הארקטי', color: '#5aa6e6', boxes: [[-180, -90, 66, 89.9], [-90, 0, 66, 89.9], [0, 90, 66, 89.9], [90, 180, 66, 89.9]] },
    { id: 'southern', name: 'האוקיינוס הדרומי', color: '#3f8fd8', boxes: [[-180, -90, -89.9, -58], [-90, 0, -89.9, -58], [0, 90, -89.9, -58], [90, 180, -89.9, -58]] },
  ];
  function boxShape([w, e, s, n]) {
    const ring = [];
    for (let x = w; x <= e; x += 2) ring.push([x, s]);
    for (let y = s; y <= n; y += 2) ring.push([e, y]);
    for (let x = e; x >= w; x -= 2) ring.push([x, n]);
    for (let y = n; y >= s; y -= 2) ring.push([w, y]);
    ring.push(ring[0]);
    let f = { type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring] } };
    if (d3.geoArea(f) > 2 * Math.PI) f = { type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring.slice().reverse()] } };
    return f;
  }
  OCEANS.forEach((o) => { o.shapes = o.boxes.map(boxShape); });
  const oceanAt = ([lon, lat]) => OCEANS.find((o) => o.boxes.some(([w, e, s, n]) => lon >= w && lon <= e && lat >= s && lat <= n)) || OCEANS[0];

  /* A globe drawn on a canvas. cx, cy, r: centre and radius as parts of the canvas size.
     Drag in any direction to turn it; let go and it keeps spinning, then settles to a slow turn. */
  function Globe(canvas, o) {
    const g = { q: V([-30, -25, 0]), vx: 0, vy: 0, idle: o.idle || 10, hi: null, alive: true };
    const ctx = canvas.getContext('2d'), proj = d3.geoOrthographic().clipAngle(90), path = d3.geoPath(proj, ctx);
    const feats = KQ.GeoData.features, R = regions();
    let W = 0, H = 0, dpr = 1, last = performance.now(), drag = null;
    let cw = 0; // layout size (not scaled by animations)
    const size = () => { cw = canvas.clientWidth; dpr = Math.min(2, devicePixelRatio || 1); W = canvas.width = Math.max(10, cw * dpr); H = canvas.height = Math.max(10, canvas.clientHeight * dpr); };
    // free: turns any way the finger goes; axis: only around the line from pole to pole (north stays up),
    // tilting up and down a little
    g.lam = -30; g.phi = -25; g.axis = false;
    const turn = (dx, dy) => {
      if (g.axis) { g.lam = ((g.lam + dx + 540) % 360) - 180; g.phi = clamp(g.phi - dy, -75, 75); }
      else g.q = mul(V([dx, -dy, 0]), g.q);
    };
    const START = [-30, -25, 0];
    let home = null;
    g.center = () => { const a = g.axis ? [g.lam, g.phi, 0] : toAngles(g.q); home = { a, t0: performance.now() }; g.vx = 0; g.vy = 0; };
    g.setAxis = (on) => {
      if (on === g.axis) return;
      if (on) { const a = toAngles(g.q); g.lam = a[0]; g.phi = clamp(a[1], -75, 75); home = { a, t0: performance.now(), keep: true }; }
      else g.q = V([g.lam, g.phi, 0]);
      g.axis = on; g.vy = 0;
    };
    function draw() {
      const r = Math.min(W, H) * o.r, cx = W * o.cx, cy = H * o.cy;
      proj.scale(r).translate([cx, cy]).rotate(g.rot || (g.axis ? [g.lam, g.phi, 0] : toAngles(g.q)));
      ctx.clearRect(0, 0, W, H);
      const sea = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.1, cx, cy, r);
      sea.addColorStop(0, '#5fb8ff'); sea.addColorStop(1, '#0b3f96');
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = sea; ctx.fill();
      if (o.oceans) for (const oc of OCEANS) {   // each ocean a slightly different blue; the chosen one lights up
        ctx.globalAlpha = g.hiOcean === oc.id ? 0.95 : 0.5; ctx.fillStyle = g.hiOcean === oc.id ? '#7fdcff' : oc.color;
        for (const sh of oc.shapes) { ctx.beginPath(); path(sh); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
      ctx.lineWidth = Math.max(0.6, r / 220); ctx.strokeStyle = 'rgba(20,40,90,.55)';
      for (const f of feats) {
        const reg = R.get(f) || 'other', col = REGION[reg] || '#d6dde6';
        ctx.beginPath(); path(f);
        ctx.globalAlpha = g.hi && reg !== g.hi ? 0.35 : 1;
        ctx.fillStyle = col; ctx.fill(); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      const shine = ctx.createRadialGradient(cx - r * 0.4, cy - r * 0.45, 0, cx, cy, r * 1.05);
      shine.addColorStop(0, 'rgba(255,255,255,.35)'); shine.addColorStop(0.45, 'rgba(255,255,255,0)'); shine.addColorStop(1, 'rgba(0,0,40,.45)');
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = shine; ctx.fill();
      ctx.beginPath(); ctx.arc(cx, cy, r + 2 * dpr, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(140,210,255,.7)'; ctx.lineWidth = 3 * dpr; ctx.stroke();
    }
    function frame(now) {
      if (!g.alive || !canvas.isConnected) { g.alive = false; return; }
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!W || canvas.clientWidth !== cw) size();
      g.rot = null;
      if (home) {   // back to the start (the centre button) or upright (into axis mode): a smooth turn
        const k = Math.min(1, (now - home.t0) / 700), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        const to = home.keep ? [g.lam, g.phi, 0] : START, d = (a, b) => ((((b - a) + 540) % 360) - 180);
        g.rot = home.a.map((a, i) => a + d(a, to[i]) * e);
        if (k >= 1) { if (!home.keep) { g.lam = START[0]; g.phi = START[1]; g.q = V(START); } home = null; g.rot = null; }
      } else if (!drag) {
        // momentum, slowly giving way to the gentle idle turn
        g.vx += (g.idle - g.vx) * Math.min(1, dt * 0.8); g.vy *= Math.pow(0.25, dt);
        turn(g.vx * dt, g.vy * dt);
      }
      draw();
      requestAnimationFrame(frame);
    }
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', (e) => {
      e.stopPropagation(); e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch (x) {}
      drag = { x: e.clientX, y: e.clientY, t: performance.now(), x0: e.clientX, y0: e.clientY, moved: 0, h: [] };
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const b = canvas.getBoundingClientRect(), k = 180 / (Math.PI * Math.min(b.width, b.height) * o.r);  // finger stays on the same spot
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y, now = performance.now();
      turn(dx * k, dy * k); drag.moved += Math.hypot(dx, dy);
      drag.h.push({ t: now, dx: dx * k, dy: dy * k }); if (drag.h.length > 6) drag.h.shift();
      drag.x = e.clientX; drag.y = e.clientY;
    });
    const up = (e) => {
      if (!drag) return; const d = drag; drag = null;
      const now = performance.now(), rec = d.h.filter((h) => now - h.t < 120);
      if (rec.length) { const span = Math.max(16, now - rec[0].t) / 1000; g.vx = clamp(rec.reduce((s, h) => s + h.dx, 0) / span, -900, 900); g.vy = clamp(rec.reduce((s, h) => s + h.dy, 0) / span, -900, 900); if (Math.hypot(g.vx, g.vy) > 200) KQ.Audio.play('whoosh'); }
      if (d.moved < 8 && o.onTap) { // a tap: which land is there?
        const b = canvas.getBoundingClientRect(), ll = proj.invert([(e.clientX - b.left) * dpr, (e.clientY - b.top) * dpr]);
        if (ll && d3.geoDistance(ll, proj.invert([W * o.cx, H * o.cy])) < Math.PI / 2) {
          const f = feats.find((ft) => d3.geoContains(ft, ll));
          o.onTap(f ? R.get(f) : null, e.clientX, e.clientY, f ? null : oceanAt(ll));
        }
      }
    };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    addEventListener('resize', () => { W = 0; });
    requestAnimationFrame(frame);
    return g;
  }

  // ------------------------------------------------------------------ 8-bit songs (original)
  // notes: 'C5', 'D#4' … ; '.' = rest; '-' = hold. One token = an eighth note.
  const NOTE = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  const hz = (n) => { const m = /^([A-G]#?)(\d)$/.exec(n); return 440 * Math.pow(2, (NOTE[m[1]] + (+m[2] + 1) * 12 - 69) / 12); };
  const SONGS = [
    { name: 'קפיצה בחלל', bpm: 138, lead: 'C5 E5 G5 E5 C6 - G5 . A5 G5 E5 C5 D5 - . . F5 A5 C6 A5 F5 - E5 D5 E5 G5 C6 G5 E5 - C5 . D5 E5 F5 D5 G5 - B4 . C5 E5 G5 E5 C6 - G5 . A5 C6 B5 A5 G5 - E5 . F5 E5 D5 B4 C5 - - .',
      bass: 'C3 . C4 . C3 . C4 . F2 . F3 . F2 . F3 . C3 . C4 . C3 . C4 . G2 . G3 . G2 . B2 . C3 . C4 . C3 . C4 . F2 . F3 . F2 . F3 . G2 . G3 . G2 . G3 . C3 . G2 . C3 . . .' },
    { name: 'מצעד הכלבלבים', bpm: 120, lead: 'F5 . F5 G5 A5 . F5 . C6 - A5 . G5 . F5 . A#5 . A#5 A5 G5 . A#5 . A5 - G5 . F5 . E5 . F5 . F5 G5 A5 . C6 . D6 - C6 . A5 . F5 . G5 . A5 G5 F5 . E5 . F5 - - . . . . .',
      bass: 'F2 . C3 . F2 . C3 . F2 . C3 . F2 . C3 . A#2 . F3 . A#2 . F3 . C3 . G3 . C3 . E3 . F2 . C3 . F2 . C3 . D3 . A3 . D3 . A3 . A#2 . F3 . C3 . G3 . F2 . C3 . F2 . . .' },
    { name: 'הירח הקופץ', bpm: 126, lead: 'A4 C5 E5 A5 G5 E5 C5 E5 F5 - E5 D5 C5 - B4 . A4 C5 E5 A5 B5 A5 G5 E5 F5 E5 D5 E5 C5 - . . D5 F5 A5 D6 C6 A5 F5 A5 E5 G5 B5 E6 D6 B5 G5 B5 A5 C6 B5 A5 G5 E5 C5 B4 A4 - - . A5 - - .',
      bass: 'A2 . A3 . A2 . A3 . F2 . F3 . F2 . G2 . A2 . A3 . A2 . A3 . F2 . F3 . G2 . G3 . D3 . D4 . D3 . D4 . E3 . E4 . E3 . E4 . A2 . A3 . G2 . G3 . A2 . E2 . A2 . . .' },
    { name: 'מרוץ הטילים', bpm: 160, lead: 'G5 G5 D5 G5 B5 G5 D6 - C6 B5 A5 G5 A5 - D5 . G5 G5 D5 G5 B5 G5 D6 - E6 D6 C6 B5 A5 - - . C6 C6 G5 C6 E6 C6 G6 - F#6 E6 D6 C6 B5 - G5 . A5 B5 C6 D6 E6 F#6 G6 - D6 . B5 . G5 - - .',
      bass: 'G2 G3 G2 G3 G2 G3 G2 G3 D3 D4 D3 D4 D3 D4 D3 D4 G2 G3 G2 G3 E3 E4 E3 E4 C3 C4 D3 D4 D3 D4 D3 D4 C3 C4 C3 C4 C3 C4 C3 C4 A2 A3 A2 A3 D3 D4 D3 D4 C3 C4 D3 D4 G2 G3 D3 D4 G2 G3 G2 G3 G2 . . .' },
    { name: 'דיסקו כלבים', bpm: 116, lead: 'D5 . F5 . A5 . F5 G5 A5 - C6 A5 G5 F5 E5 . D5 . F5 . A5 . C6 . D6 - C6 . A5 . G5 . A#5 . A#5 A5 G5 F5 G5 - A5 . A5 G5 F5 E5 F5 - D5 . F5 . A5 . D6 . C6 A5 G5 E5 D5 - - . . . . .',
      bass: 'D3 D3 . D4 D3 . D4 . D3 D3 . D4 D3 . C4 . A#2 A#2 . A#3 A#2 . A#3 . C3 C3 . C4 A2 . A3 . D3 D3 . D4 D3 . D4 . A#2 A#2 . A#3 C3 . C4 . D3 D3 . D4 A2 . A3 . D3 . D3 . D3 . . .' },
  ];
  const Jukebox = {
    on: false, idx: -1, timer: 0, step: 0, next: 0, t0: 0, beat: 0.5, nodes: [],
    play(i) {
      KQ.Audio.unlock();
      const A = KQ.Audio.raw && KQ.Audio.raw(); if (!A || !A.ctx) return false;
      const { ctx } = A; this.stop(true);
      const s = SONGS[i]; this.idx = i; this.on = true;
      this.out = ctx.createGain(); this.out.gain.value = 0.32; this.out.connect(A.out);
      const L = s.lead.split(/\s+/), B = s.bass.split(/\s+/), n = Math.max(L.length, B.length), e8 = 30 / s.bpm;
      this.beat = e8 * 2; this.step = 0; this.next = ctx.currentTime + 0.08; this.t0 = this.next;
      const hold = (arr, k) => { let d = 1; while (arr[(k + d) % arr.length] === '-' && d < 8) d++; return d; };
      const tone = (f, t, dur, type, vol) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.setValueAtTime(vol, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(this.out); o.start(t); o.stop(t + dur + 0.02); };
      const drum = (t, kind) => {
        if (kind === 'k') { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12); g.gain.setValueAtTime(0.6, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.14); o.connect(g); g.connect(this.out); o.start(t); o.stop(t + 0.15); return; }
        const len = Math.floor(ctx.sampleRate * (kind === 's' ? 0.12 : 0.04)), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
        for (let k = 0; k < len; k++) d[k] = (Math.random() * 2 - 1) * (1 - k / len);
        const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); src.buffer = buf;
        f.type = kind === 's' ? 'bandpass' : 'highpass'; f.frequency.value = kind === 's' ? 1800 : 7000; g.gain.value = kind === 's' ? 0.35 : 0.12;
        src.connect(f); f.connect(g); g.connect(this.out); src.start(t);
      };
      const tick = () => {
        while (this.next < ctx.currentTime + 0.25) {
          const k = this.step % n, t = this.next;
          const l = L[k % L.length], b = B[k % B.length];
          if (l && l !== '.' && l !== '-') tone(hz(l), t, e8 * hold(L, k % L.length) * 0.95, 'square', 0.16);
          if (b && b !== '.' && b !== '-') tone(hz(b), t, e8 * hold(B, k % B.length) * 0.9, 'triangle', 0.32);
          if (k % 4 === 0) drum(t, 'k'); if (k % 4 === 2) drum(t, 's'); drum(t, 'h');
          this.step++; this.next += e8;
        }
      };
      tick(); this.timer = setInterval(tick, 50);
      return true;
    },
    stop(quick) {
      clearInterval(this.timer); this.timer = 0; this.on = false;
      if (this.out) { const o = this.out; try { o.gain.setTargetAtTime(0.0001, o.context.currentTime, quick ? 0.01 : 0.08); } catch (e) {} setTimeout(() => o.disconnect(), 600); this.out = null; }
    },
    // where in the beat we are now (0..1) and which beat
    phase() { const A = KQ.Audio.raw && KQ.Audio.raw(); if (!A || !this.on) return { p: 0, n: 0 }; const x = (A.ctx.currentTime - this.t0) / this.beat; return { p: x - Math.floor(x), n: Math.floor(x) }; },
  };

  // ------------------------------------------------------------------ the toys
  const Toys = {
    songs: SONGS,
    dancing() { return Jukebox.on && !!this.room; },
    mount(room, game) {
      this.game = game; this.room = room;
      // the window: a real globe
      const ph = room.querySelector('.porthole'), cv = ph.querySelector('.ph-canvas');
      ph.style.pointerEvents = 'auto';
      this.globe = Globe(cv, { cx: 0.62, cy: 0.66, r: 0.62, idle: 12 });
      room.querySelector('#scope').addEventListener('click', () => this.openScope());
      room.querySelector('#speaker').addEventListener('click', () => this.toggleMusic());
      this.ball = { el: room.querySelector('#ball'), x: 0, y: 0, vx: 0, vy: 0, holder: null, rest: true };
      requestAnimationFrame(() => {
        const bed = room.querySelector('#pet-bed').getBoundingClientRect();
        this.ball.x = bed.right + 26; this.ball.y = 0; this.placeBall();
      });
      this.bindBall();
      if (!this.raf) { this.last = performance.now(); const f = (t) => { this.raf = requestAnimationFrame(f); this.tick(t); }; this.raf = requestAnimationFrame(f); }
    },
    unmount() {
      if (Jukebox.on) KQ.Audio.hush(false);
      Jukebox.stop(true); cancelAnimationFrame(this.raf); this.raf = 0;
      if (this.globe) this.globe.alive = false;
      if (this.room) { this.room.classList.remove('party'); KQ.Crew.list().forEach((st) => { if (st.body) st.body.style.rotate = ''; }); }
      this.room = null;
    },
    floorY() { const r = this.room.getBoundingClientRect(); return r.bottom - r.height * 0.08; },

    // ---------------- the telescope: a big Earth, tap a continent to hear its name
    openScope() {
      KQ.Audio.play('whoosh');
      const ov = document.createElement('div'); ov.className = 'scope-view';
      ov.innerHTML = `<div class="scope-ring"><canvas class="scope-canvas"></canvas></div><div class="scope-label" id="scope-label">גע ביבשת או באוקיינוס!</div>
        <button class="fc-close scope-close" aria-label="סגירה">${KQ.Art.ICON.close}</button>
        <div class="scope-tools">
          <button class="scope-tool" id="scope-center" aria-label="חזרה להתחלה"><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="14" fill="none" stroke="#fff" stroke-width="4"/><circle cx="24" cy="24" r="5" fill="#ffd23f"/><path d="M24 2v9M24 37v9M2 24h9M37 24h9" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg></button>
          <div class="scope-seg" id="scope-mode">
            <button data-m="free" class="on" aria-label="סיבוב חופשי"><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="15" fill="#3fa9ff" stroke="#fff" stroke-width="3"/><path d="M8 14 3 9M40 14l5-5M8 34l-5 5M40 34l5 5" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg></button>
            <button data-m="axis" aria-label="סיבוב סביב הציר"><svg viewBox="0 0 48 48"><path d="M24 2v44" stroke="#fff" stroke-width="3" stroke-dasharray="4 3"/><circle cx="24" cy="24" r="14" fill="#3fa9ff" stroke="#fff" stroke-width="3"/><path d="M6 28c4 6 32 6 36 0" fill="none" stroke="#ffd23f" stroke-width="4" stroke-linecap="round"/><path d="M42 28l-6-1 3 5" fill="#ffd23f"/></svg></button>
          </div>
        </div>`;
      this.room.parentNode.appendChild(ov);
      let g = null;
      g = Globe(ov.querySelector('.scope-canvas'), { cx: 0.5, cy: 0.5, r: 0.47, idle: 6, oceans: true, onTap: (reg, x, y, ocean) => {
        const lab = ov.querySelector('#scope-label'), pop = () => { lab.classList.remove('pop'); void lab.offsetWidth; lab.classList.add('pop'); };
        if (ocean) {   // the sea: which ocean
          g.hi = null; g.hiOcean = ocean.id; KQ.Audio.play('swish'); KQ.FX.burst(x, y, '#7fdcff', 16);
          lab.textContent = ocean.name; lab.style.color = '#7fdcff'; pop();
          KQ.Voice.say(ocean.name + '!'); KQ.Ach.mark('oceans', ocean.id); return;
        }
        if (!reg || !REGION_NAME[reg]) return;
        g.hi = reg; g.hiOcean = null; KQ.Audio.play('sparkle'); KQ.FX.burst(x, y, REGION[reg], 16);
        lab.textContent = REGION_NAME[reg]; lab.style.color = REGION[reg]; pop();
        KQ.Voice.say(REGION_NAME[reg] + '!'); KQ.Ach.mark('scope', reg);
      } });
      ov.querySelector('.scope-close').onclick = () => { KQ.Audio.play('click'); g.alive = false; ov.remove(); };
      ov.querySelector('#scope-center').onclick = () => { KQ.Audio.play('whoosh'); g.center(); };
      ov.querySelectorAll('#scope-mode button').forEach((b) => b.onclick = () => {
        KQ.Audio.play('click'); ov.querySelectorAll('#scope-mode button').forEach((x) => x.classList.toggle('on', x === b));
        g.setAxis(b.dataset.m === 'axis');
      });
      KQ.Voice.say('הטלסקופ!');
    },

    // ---------------- the speaker
    toggleMusic() {
      const sp = this.room.querySelector('#speaker'), d = this.game.store.data;
      if (Jukebox.on) {
        Jukebox.stop(); sp.classList.remove('on'); this.room.classList.remove('party');
        KQ.Audio.hush(false); this.dance(false); return;
      }
      const i = d.speakerSong == null ? 0 : (d.speakerSong + 1) % SONGS.length;   // the next song, in turn
      d.speakerSong = i; this.game.store.save();
      KQ.Audio.hush(true);
      if (!Jukebox.play(i)) return;
      sp.classList.add('on'); sp.querySelector('.sp-name').textContent = SONGS[i].name; KQ.Ach.mark('songs', i);
      this.room.classList.add('party'); this.room.style.setProperty('--beat', Jukebox.beat + 's');
      this.partyFx();
      this.dance(true);
    },
    // the party: a disco ball comes down from the ceiling, coloured beams sweep and spots of light dance everywhere
    partyFx() {
      if (this.room.querySelector('.party-fx')) return;
      const fx = document.createElement('div'); fx.className = 'party-fx';
      const tiles = [];
      for (let r = 0; r < 7; r++) for (let c = 0; c < 9; c++) tiles.push(`<rect x="${c * 11 - 50}" y="${r * 11 - 39}" width="10" height="10" fill="hsl(${(r * 40 + c * 25) % 360} 20% ${62 + ((r + c) % 3) * 12}%)"/>`);
      const spots = Array.from({ length: 22 }, (_, i) => `<i class="pf-spot" style="--h:${(i * 47) % 360};--x:${(i * 37) % 100}%;--y:${(i * 61) % 100}%;--t:${3 + (i % 5)}s;--dl:${-(i % 7) * 0.6}s"></i>`).join('');
      const beams = Array.from({ length: 6 }, (_, i) => `<i class="pf-beam" style="--h:${i * 60};--a:${-50 + i * 20}deg;--dl:${-i * 0.7}s"></i>`).join('');
      fx.innerHTML = `${beams}${spots}<div class="pf-ball"><i class="pf-string"></i><svg viewBox="-50 -50 100 100"><defs><clipPath id="pfc"><circle r="44"/></clipPath>
        <radialGradient id="pfg" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient></defs>
        <g clip-path="url(#pfc)"><g class="pf-tiles">${tiles.join('')}</g></g><circle r="44" fill="url(#pfg)"/><circle r="44" fill="none" stroke="#5b6078" stroke-width="2"/>
        <path d="M-6 -24 0 -32 6 -24 0 -16Z" fill="#fff" class="pf-glint"/></svg></div>`;
      this.room.appendChild(fx);
    },
    dance(on) {
      const C = KQ.Crew;
      C.list().forEach((st) => {
        if (on) { if (st.mode !== 'drag' && st.mode !== 'fall' && st.mode !== 'bed') { st.mode = 'dance'; st.danceSeed = Math.random() * 4; st.baseX = st.x; } }
        else if (st.mode === 'dance') { st.mode = 'idle'; st.y = 0; C.setPose(st, 'sit'); st.until = performance.now() + 1200; }
      });
    },

    // ---------------- the ball
    placeBall() {
      const b = this.ball, r = this.room.getBoundingClientRect();
      b.el.style.left = (b.x - r.left) + 'px';
      b.el.style.bottom = `calc(8% + ${b.y}px)`;
      b.el.style.rotate = (b.x * 1.4) + 'deg';
    },
    bindBall() {
      const b = this.ball, el = b.el; let down = null;
      el.addEventListener('pointerdown', (e) => {
        e.stopPropagation(); e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (x) {}
        if (b.holder) { b.holder.mode = 'idle'; b.holder = null; }
        down = { h: [] }; b.rest = false; b.vx = b.vy = 0; b.held = true; b.scored = false;
      });
      el.addEventListener('pointermove', (e) => {
        if (!down) return;
        b.x = clamp(e.clientX, 20, innerWidth - 20); b.y = Math.max(0, this.floorY() - e.clientY - 14);
        down.h.push({ t: performance.now(), x: e.clientX, y: e.clientY }); if (down.h.length > 5) down.h.shift();
        this.placeBall();
      });
      const up = () => {
        if (!down) return; const h = down.h; down = null; b.held = false;
        const a = h[0], z = h[h.length - 1], dt = a && z ? Math.max(16, z.t - a.t) : 16;
        b.vx = a ? clamp(((z.x - a.x) / dt) * 1000, -1600, 1600) : 0;
        b.vy = a ? clamp((-(z.y - a.y) / dt) * 1000, -800, 1500) : 0;
        if (Math.hypot(b.vx, b.vy) > 80 || b.y > 4) { KQ.Audio.play('whoosh'); this.callPets(); }
      };
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    },
    callPets() {
      KQ.Crew.list().forEach((st) => {
        if (['drag', 'fall', 'bed', 'dance', 'wild'].includes(st.mode)) return;
        st.mode = 'fetch'; KQ.Crew.setPose(st, 'walk');
      });
    },
    tick(now) {
      if (!this.room || !this.room.isConnected) return;
      const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
      const b = this.ball; if (!b || b.held) return;
      if (b.holder) { // carried in the mouth of the pet that got it
        const r = b.holder.el.getBoundingClientRect();
        b.x = b.holder.x + b.holder.dir * r.width * 0.42; b.y = Math.max(0, b.holder.y + r.height * 0.32);
        this.placeBall(); return;
      }
      if (!b.rest) {
        const fy = this.floorY(), rad = b.el.offsetHeight / 2, prevMid = fy - b.y - rad;
        b.vy -= 2000 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.vy < 0 && !b.scored) b.scored = KQ.Crew.hoopHit(b, prevMid, fy - b.y - rad, b.x);   // a basket with the ball!
        if (b.x < 20 || b.x > innerWidth - 20) { b.x = clamp(b.x, 20, innerWidth - 20); b.vx = -b.vx * 0.7; KQ.Audio.play('pop'); }
        if (b.y <= 0) { b.y = 0; if (b.vy < -160) { b.vy = -b.vy * 0.55; KQ.Audio.play('boing'); } else b.vy = 0; b.vx *= 0.985; }
        if (b.y === 0 && b.vy === 0 && Math.abs(b.vx) < 12) { b.rest = true; b.vx = 0; }
        this.placeBall();
      }
    },
    // called by the room's pet loop for the toy modes
    step(st, now, dt) {
      const C = KQ.Crew, b = this.ball;
      const walk = (target, speed) => {
        const d = target - st.x; st.dir = d >= 0 ? 1 : -1;
        st.x += clamp(d, -speed * dt, speed * dt);
        if (now > st.frameAt) { st.frameAt = now + 110; st.frame = (st.frame + 1) % 3; st.img.src = KQ.Pets.src(st.pet.poses.walk[st.frame]); st.img.style.transform = st.dir < 0 ? 'scaleX(-1)' : ''; }
        return Math.abs(d) < 8;
      };
      if (st.mode === 'fetch') {
        if (!b || b.holder) { st.mode = 'idle'; C.setPose(st, 'sit'); st.until = now + 800; return; }
        if (walk(b.x, 230) && b.y < 20) { // got it!
          b.holder = st; b.rest = true; b.vx = b.vy = 0;
          KQ.Audio.play(st.pet.sound === 'bark' ? 'bark' : 'meow');
          C.list().forEach((o) => { if (o !== st && o.mode === 'fetch') { o.mode = 'idle'; C.setPose(o, 'sit'); o.until = now + 1000; } });
          st.mode = 'carry';
        }
      } else if (st.mode === 'carry') {
        const home = this.room.querySelector('#pet-bed').getBoundingClientRect().right + 40;
        if (walk(home, 150)) { // brings it back by the bed and drops it
          b.holder = null; b.y = 0; b.rest = true; b.x = st.x + st.dir * 30; this.placeBall();
          st.mode = 'react'; C.setPose(st, 'happy'); st.until = now + 1500; KQ.Ach.bump('fetch');
          const r = st.el.getBoundingClientRect(); KQ.FX.love(r.left + r.width / 2, r.top, st.pet.particle, 6);
        }
      } else if (st.mode === 'dance') {
        const { p, n } = Jukebox.phase(), seed = st.danceSeed || 0;
        st.y = Math.abs(Math.sin(p * Math.PI)) * (n % 8 === 7 ? 70 : 26);            // a hop on every beat, a big one every 2 bars
        const swing = Math.sin((n + p + seed) * Math.PI / 2) * 40;
        st.x = clamp((st.baseX || st.x) + swing, 40, innerWidth - 40);
        const pose = (n + Math.floor(seed)) % 4 < 2 ? 'play' : 'happy';
        if (st.pose !== pose) C.setPose(st, pose);
        st.dir = Math.floor((n + seed) / 2) % 2 ? -1 : 1; st.img.style.transform = st.dir < 0 ? 'scaleX(-1)' : '';
        st.body.style.rotate = (n % 8 === 7 ? p * 360 : Math.sin(p * Math.PI * 2) * 10) + 'deg';
        if (!Jukebox.on) { st.mode = 'idle'; st.y = 0; st.body.style.rotate = ''; }
      }
    },
  };
  window.KQ = window.KQ || {};
  window.KQ.CrewToys = Toys;
})();
