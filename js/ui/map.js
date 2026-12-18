/* The world map, drawn on a canvas with d3-geo in two modes:
   - 'globe': a real 3D sphere (orthographic) that turns under your finger, with inertia,
     pinch / wheel zoom, atmosphere glow and lighting.
   - 'atlas': a flat, familiar rectangular world map with pan and zoom.
   Both support the destination highlight, the spaceship flying between countries, flags painted
   inside country borders, tapping a country, and screen anchors for overlay elements. */
(function () {
  const GD = () => KQ.GeoData;
  const R2D = 180 / Math.PI, D2R = Math.PI / 180;
  const AW = 2000, AH = 1000; // atlas base size (Natural Earth projection fitted inside)
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // van Wijk & Nuij smooth zoom for the flat atlas, view = [cx, cy, width]
  function interpolateZoom(p0, p1) {
    const rho = Math.SQRT2, rho2 = 2, rho4 = 4;
    const [ux0, uy0, w0] = p0, [ux1, uy1, w1] = p1;
    const dx = ux1 - ux0, dy = uy1 - uy0, d2 = dx * dx + dy * dy;
    let i, S;
    if (d2 < 1e-9) { S = Math.log(w1 / w0) / rho; i = (t) => [ux0 + t * dx, uy0 + t * dy, w0 * Math.exp(rho * t * S)]; }
    else {
      const d1 = Math.sqrt(d2), b0 = (w1 * w1 - w0 * w0 + rho4 * d2) / (2 * w0 * rho2 * d1), b1 = (w1 * w1 - w0 * w0 - rho4 * d2) / (2 * w1 * rho2 * d1);
      const r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0), r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1);
      S = (r1 - r0) / rho;
      i = (t) => { const s = t * S, c0 = Math.cosh(r0), u = (w0 / (rho2 * d1)) * (c0 * Math.tanh(rho * s + r0) - Math.sinh(r0)); return [ux0 + u * dx, uy0 + u * dy, (w0 * c0) / Math.cosh(rho * s + r0)]; };
    }
    i.duration = Math.abs(S) * 1000;
    return i;
  }

  function GameMap(host, overlay) {
    this.host = host; this.overlay = overlay;
    this.mode = 'globe';
    this.g = { lon: 20, lat: 20, k: 1 };         // globe camera: centre + zoom
    this.a = { x: AW / 2, y: AH * 0.42, w: AW };  // atlas camera: centre + visible width (base units)
    this.painted = new Set(); this.visited = new Set();
    this.flagMode = false; this.flagCache = {};
    this.anchors = new Map();
    this.target = null; this.solvedFlag = false; this.parked = null; this.flying = false;
    this.insets = { top: 44, bottom: 120, left: 0, right: 0 };
    this.shipAngle = 0; this.interactive = false; this.active = true;
    // like a children's wall map: Natural Earth keeps the far north and south from being stretched wide
    this.atlasProj = d3.geoNaturalEarth1().fitExtent([[4, 4], [AW - 4, AH - 4]], { type: 'Sphere' });
    this.globeProj = d3.geoOrthographic().clipAngle(90).precision(0.6);
    this.graticule = d3.geoGraticule().step([20, 20])();
    this.build();
    this.resize();
    this.bindGestures();
    window.addEventListener('resize', () => { this.resize(); this.dirty = true; });
    const loop = (now) => { this.frame(now); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  const M = GameMap.prototype;

  M.build = function () {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'map-canvas';
    this.ctx = this.canvas.getContext('2d');
    this.host.appendChild(this.canvas);
    this.ring = document.createElement('div'); this.ring.className = 'target-ring'; this.ring.innerHTML = '<i></i><i></i>';
    this.label = document.createElement('div'); this.label.className = 'country-label';
    this.ship = document.createElement('div'); this.ship.className = 'ship';
    this.ship.innerHTML = '<div class="flame"><i></i><i></i></div>' + KQ.Art.ship();
    if (this.ship.querySelector('.ship-img')) this.ship.classList.add('img-ship');
    this.overlay.append(this.ring, this.ship, this.label);   // the country's name is drawn over the spaceship, never hidden by it
  };

  // ------------------------------------------------------------------ layout
  M.setInsets = function (o) { Object.assign(this.insets, o); this.resize(); this.dirty = true; };
  M.resize = function () {
    const r = this.host.getBoundingClientRect();
    this.sw = r.width || innerWidth; this.sh = r.height || innerHeight;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.sw * this.dpr); this.canvas.height = Math.round(this.sh * this.dpr);
    this.canvas.style.width = this.sw + 'px'; this.canvas.style.height = this.sh + 'px';
    const i = this.insets;
    this.vp = { x: i.left, y: i.top, w: Math.max(120, this.sw - i.left - i.right), h: Math.max(80, this.sh - i.top - i.bottom) };
    this.vp.cx = this.vp.x + this.vp.w / 2; this.vp.cy = this.vp.y + this.vp.h / 2;
    this.baseR = Math.min(this.vp.w, this.vp.h) * 0.46;
    this.dirty = true;
  };
  M.setBottomInset = function (px) { this.setInsets({ bottom: px }); };

  // ------------------------------------------------------------------ projection helpers
  M.R = function (k) { return this.baseR * (k == null ? this.g.k : k); };
  M.setupGlobe = function (g = this.g) {
    return this.globeProj.rotate([-g.lon, -g.lat, this.roll || 0]).scale(this.R(g.k)).translate([this.vp.cx, this.vp.cy]);
  };
  M.atlasK = function (a = this.a) { return this.vp.w / a.w; };
  // screen position of a lon/lat; visible=false when on the far side of the globe
  M.lonlatScreen = function (ll) {
    if (this.mode === 'globe') {
      const p = this.setupGlobe();
      const vis = d3.geoDistance(ll, [this.g.lon, this.g.lat]) < Math.PI / 2 - 0.02;
      const q = p(ll);
      return q ? [q[0], q[1], vis] : [this.vp.cx, this.vp.cy, false];
    }
    const q = this.atlasProj(ll), k = this.atlasK();
    return [this.vp.cx + (q[0] - this.a.x) * k, this.vp.cy + (q[1] - this.a.y) * k, true];
  };
  M.countryScreen = function (c) { const i = GD().info(c.c); return i ? this.lonlatScreen([i.lon, i.lat]) : [this.vp.cx, this.vp.cy, false]; };
  M.toScreen = function () { return this.target ? this.countryScreen(this.target) : [this.vp.cx, this.vp.cy]; };
  // size of a country on screen (px)
  M.countryPx = function (c) {
    const i = GD().info(c.c); if (!i) return 10;
    if (this.mode === 'globe') return i.rad * D2R * this.R() * 2;
    const q = this.atlasProj([i.lon + i.rad, i.lat]), q0 = this.atlasProj([i.lon, i.lat]);
    return Math.abs(q[0] - q0[0]) * 2 * this.atlasK();
  };

  // ------------------------------------------------------------------ cameras
  M.viewFor = function (c) {
    const i = GD().info(c.c) || { lon: 0, lat: 0, rad: 5 };
    const minDim = Math.min(this.vp.w, this.vp.h);
    if (this.mode === 'globe') {
      const k = clamp((minDim * 0.30) / (this.baseR * Math.max(i.rad < 0.3 ? 0.25 : 0.35, i.rad) * D2R), 1.15, 32);
      return { mode: 'globe', lon: i.lon, lat: clamp(i.lat, -70, 75), k };
    }
    const q = this.atlasProj([i.lon, i.lat]), radU = (i.rad / 360) * AW;
    let w = Math.max(radU * 2 * 2.2, radU * 2 * 2.2 * (this.vp.w / this.vp.h));
    w = clamp(w, 60, AW * 0.8);
    if (i.rad < 1.2) w = Math.max(w, i.rad < 0.3 ? 70 : 130);   // the tiny ones: closer
    const a = this.a; this.a = { x: q[0], y: q[1], w }; this.clampAtlas(); const r = this.a; this.a = a;
    return { mode: 'atlas', x: r.x, y: r.y, w: r.w };
  };
  M.worldView = function () {
    if (this.mode === 'globe') return { mode: 'globe', lon: this.g.lon, lat: clamp(this.g.lat, -25, 35), k: 1 };
    return { mode: 'atlas', x: AW / 2, y: AH * 0.47, w: AW };
  };
  M.currentView = function () { return this.mode === 'globe' ? Object.assign({ mode: 'globe' }, this.g) : Object.assign({ mode: 'atlas' }, this.a); };
  M.clampAtlas = function () {
    const a = this.a, hw = a.w / 2, hh = (a.w * this.vp.h / this.vp.w) / 2;
    a.x = a.w >= AW ? AW / 2 : clamp(a.x, hw, AW - hw);
    a.y = hh * 2 >= AH ? AH * 0.47 : clamp(a.y, hh, AH - hh);
  };
  M.jump = function (v) {
    if (!v) return;
    if (v.mode === 'atlas') { if (this.mode === 'atlas') { this.a = { x: v.x, y: v.y, w: v.w }; this.clampAtlas(); } }
    else if (this.mode === 'globe') this.g = { lon: v.lon, lat: v.lat, k: v.k };
    this.dirty = true; this.positionOverlay();
  };
  M.setMode = function (mode) {
    if (mode === this.mode) return;
    // keep looking at the same place
    const centre = this.mode === 'globe' ? [this.g.lon, this.g.lat] : this.atlasProj.invert([this.a.x, this.a.y]);
    const zoomed = this.mode === 'globe' ? this.g.k : AW / this.a.w;
    this.mode = mode;
    if (mode === 'globe') this.g = { lon: centre[0], lat: clamp(centre[1], -70, 75), k: clamp(zoomed * 0.9, 1, 26) };
    else { const q = this.atlasProj(centre); this.a = { x: q[0], y: q[1], w: clamp(AW / Math.max(1, zoomed), 60, AW * 1.05) }; }
    this.dirty = true;
    this.positionOverlay();
  };

  /* Fly the camera (and the spaceship) to a view. */
  M.flyTo = function (to, opts = {}) {
    return new Promise((resolve) => {
      this.flightToken = (this.flightToken || 0) + 1;
      const token = this.flightToken;
      this.inertia = null;
      let step, dur;
      if (this.mode === 'globe') {
        const from = Object.assign({}, this.g), a = [from.lon, from.lat], b = [to.lon, to.lat], roll0 = this.roll || 0;
        const gi = d3.geoInterpolate(a, b), dist = d3.geoDistance(a, b);
        const k0 = from.k, k1 = to.k || 1;
        const kMid = Math.min(k0, k1, Math.max(1, 1.3 / (dist + 0.12)));
        const L0 = Math.log(k0), L1 = Math.log(k1), Lm = Math.log(kMid);
        const C = 2 * Lm - (L0 + L1) / 2;
        dur = opts.duration || clamp(700 + dist * 650 + Math.abs(L1 - L0) * 160, 900, 2600);
        step = (e) => {
          const p = gi(e);
          this.g = { lon: p[0], lat: p[1], k: Math.exp((1 - e) * (1 - e) * L0 + 2 * (1 - e) * e * C + e * e * L1) };
          this.roll = roll0 * (1 - e); // turn the globe back upright on the way
        };
      } else {
        const from = this.a, iz = interpolateZoom([from.x, from.y, from.w], [to.x, to.y, to.w]);
        dur = opts.duration || clamp(iz.duration * 0.75, 900, 2600);
        step = (e) => { const v = iz(e); this.a = { x: v[0], y: v[1], w: v[2] }; };
      }
      const shipOn = opts.ship !== false;
      this.flying = shipOn; this.animating = true;
      if (shipOn) this.parked = null;
      const fromC = opts.fromCountry, toC = opts.toCountry;
      const start = performance.now();
      const fromSide = this.parkSide || 1; let off0 = null, a06 = null;
      const tick = (now) => {
        if (token !== this.flightToken) { this.animating = false; return resolve(); }
        const t = Math.min(1, (now - start) / dur), e = ease(t);
        step(e);
        this.dirty = true;
        this.render();
        if (shipOn) {
          const cx = this.vp.cx, cy = this.vp.cy;
          // the ship points at where it is going
          if (toC) {
            const [tx, ty, vis] = this.countryScreen(toC);
            if (vis && Math.hypot(tx - cx, ty - cy) > 6) {
              const target = Math.atan2(ty - cy, tx - cx) * R2D;
              this.shipAngle += ((((target - this.shipAngle) + 540) % 360) - 180) * 0.15;
            }
          }
          // the ship keeps a steady offset from the middle of the view the whole way (no dash to the middle and back)
          if (!off0) off0 = fromC ? (() => { const p = this.parkPos(fromC, fromSide); return [p[0] - cx, p[1] - cy]; })() : [0, 0];
          const offMid = [off0[0] * 0.5, off0[1] * 0.5];
          let ox = off0[0] + (offMid[0] - off0[0]) * ease(Math.min(1, t / 0.5)), oy = off0[1] + (offMid[1] - off0[1]) * ease(Math.min(1, t / 0.5));
          let sx = cx + ox, sy = cy + oy;
          if (toC && t > 0.6) {
            const p = this.parkPos(toC), q = ease((t - 0.6) / 0.4);
            sx = cx + offMid[0] + (p[0] - cx - offMid[0]) * q; sy = cy + offMid[1] + (p[1] - cy - offMid[1]) * q;
            // turns smoothly into exactly its parked heading by the end (no snap when it lands)
            if (a06 == null) a06 = this.shipAngle;
            this.shipAngle = a06 + ((((p[2] - a06) + 540) % 360) - 180) * q;
          } else if (toC) a06 = null;
          this.setShip(sx, sy, this.shipAngle, t > 0.05 && t < 0.95);
          if (opts.onFrame) opts.onFrame(sx, sy, this.shipAngle, t);
        }
        if (t < 1) requestAnimationFrame(tick);
        else { this.flying = false; this.animating = false; resolve(); }
      };
      requestAnimationFrame(tick);
    });
  };
  M.stopFlight = function () { this.flightToken = (this.flightToken || 0) + 1; this.flying = false; };

  // ------------------------------------------------------------------ ship
  M.setShip = function (x, y, angle, flying) {
    // upside-down when heading left (so it never flies on its back) – turned over gradually, as a roll,
    // instead of flipping all at once when the heading crosses straight up or down
    const c = Math.cos(angle * D2R), roll = Math.max(-1, Math.min(1, c * 3.5)), sy = Math.sign(roll || 1) * Math.max(0.12, Math.abs(roll));
    this.ship.style.transform = `translate(${x}px, ${y}px) rotate(${angle}deg) scale(1, ${sy.toFixed(3)})`;
    this.ship.classList.toggle('flying', !!flying);
    this.shipXY = [x, y];
  };
  M.parkPos = function (c, fixedSide) {
    const [x, y] = this.countryScreen(c);
    const r = clamp(this.countryPx(c) * 0.45, 22, 80) + 36;
    const side = fixedSide || (x > this.vp.x + this.vp.w * 0.55 ? -1 : 1);
    // beside the country (a little further out and lower than before), so it doesn't sit on its name above it
    return [x + side * r * 1.05, y - r * 0.3, side > 0 ? 165 : 15, side];
  };
  M.parkShip = function (c) {
    const p = this.parkPos(c);
    this.shipAngle = p[2]; this.parkSide = p[3]; this.parked = c; this.flying = false;
    this.setShip(p[0], p[1], this.shipAngle, false);
  };
  M.shipScreenPos = function () { return this.shipXY || [this.sw / 2, this.sh / 2]; };

  // ------------------------------------------------------------------ target / labels / anchors
  M.showTarget = function (c) {
    this.target = c; this.solvedFlag = false;
    this.painted.delete(c.c);        // the new destination shows its own map colour until its flag is brought
    this.flagImage(c.c);             // load its flag now, so it can be painted the moment it lands
    const small = this.countryPx(c) < 26 || !GD().byCode[c.c];
    this.ring.classList.toggle('tiny', small);
    this.ring.classList.add('on');
    this.dirty = true; this.positionOverlay();
  };
  M.clearTarget = function () {
    this.target = null; this.solvedFlag = false;
    this.ring.classList.remove('on'); this.label.classList.remove('on');
    this.dirty = true;
  };
  M.solved = function () { this.solvedFlag = true; this.ring.classList.remove('on'); this.dirty = true; };
  M.showLabel = function (text) { this.label.dataset.text = text; this.label.classList.add('on'); this.positionOverlay(); };
  // keep an overlay element glued to a place on Earth
  M.addAnchor = function (key, lonlat, el, dx = 0, dy = 0) { this.anchors.set(key, { lonlat, el, dx, dy }); this.positionOverlay(); };
  M.removeAnchor = function (key) { this.anchors.delete(key); };
  M.positionOverlay = function () {
    if (this.target) {
      const [x, y, vis] = this.countryScreen(this.target);
      this.ring.style.transform = `translate(${x}px, ${y}px)`;
      this.label.style.transform = `translate(${x}px, ${y}px)`;
      this.ring.style.opacity = vis ? '' : '0'; this.label.style.opacity = vis ? '' : '0';
    }
    if (this.parked && !this.flying) {
      const p = this.parkPos(this.parked, this.parkSide);
      const vis = this.countryScreen(this.parked)[2];
      this.setShip(p[0], p[1], this.shipAngle, false);
      this.ship.style.opacity = vis ? '' : '0.35';
    } else this.ship.style.opacity = '';
    for (const a of this.anchors.values()) {
      const [x, y, vis] = this.lonlatScreen(a.lonlat);
      a.el.style.transform = `translate(${x + a.dx}px, ${y + a.dy}px)`;
      a.el.classList.toggle('hidden-side', !vis);
    }
  };

  // ------------------------------------------------------------------ flags inside borders
  M.flagImage = function (code) {
    const c = this.flagCache[code];
    if (c && c !== 'loading') return Promise.resolve(c);
    return new Promise((resolve) => {
      if (c === 'loading') { const w = setInterval(() => { if (this.flagCache[code] !== 'loading') { clearInterval(w); resolve(this.flagCache[code]); } }, 50); return; }
      this.flagCache[code] = 'loading';
      const img = new Image();
      img.onload = () => {
        const cv = document.createElement('canvas'); cv.width = 240; cv.height = 180;
        try { cv.getContext('2d').drawImage(img, 0, 0, 240, 180); } catch (e) { /* ignore */ }
        this.flagCache[code] = cv; this.dirty = true; resolve(cv);
      };
      img.onerror = () => { this.flagCache[code] = null; resolve(null); };
      img.src = 'flags/' + code + '.svg';
    });
  };
  M.paintFlag = function (c) { this.painted.add(c.c); this.dirty = true; return this.flagImage(c.c).then(() => { this.dirty = true; if (!this.animating) this.render(); }); };
  M.clearPaint = function () { this.painted.clear(); this.dirty = true; };
  M.setFlagMode = function (on) { this.flagMode = on; if (on) KQ.COUNTRIES.forEach((c) => this.flagImage(c.c)); this.dirty = true; };
  M.setVisited = function (codes) { this.visited = new Set(codes); this.dirty = true; };
  // (kept for older callers)
  M.dataURLFlag = function (code) { return this.flagImage(code).then((cv) => (cv ? cv.toDataURL('image/png') : null)); };

  // ------------------------------------------------------------------ drawing
  const B = document.body.classList;
  M.frame = function (now) {
    if (!this.active) return;
    if (B.contains('letters-on') || B.contains('odd-on') || B.contains('catch-on')) return;   // a game covers the map: nothing to draw
    // inertia after a flick on the globe / atlas
    if (this.inertia) {
      const v = this.inertia; v.vx *= 0.93; v.vy *= 0.93;
      if (Math.abs(v.vx) + Math.abs(v.vy) < 0.02) this.inertia = null;
      else this.panBy(v.vx * 16, v.vy * 16);
    }
    const pulse = this.target && !this.solvedFlag;
    if (this.animating) return;
    if (this.dirty) { this.lastPulse = now; this.render(now); }
    // the target's glow: only the glow is drawn again over the saved picture of the map (much lighter)
    else if (pulse && now - (this.lastPulse || 0) > 45) { this.lastPulse = now; this.render(now, true); }
  };

  /* The map is drawn in two parts: the base (sea, countries, flags, visited dots), kept in its own
     canvas, and the top (the target's glow, the globe's light). glowOnly: only the top is drawn again. */
  M.render = function (now = performance.now(), glowOnly) {
    const ctx = this.ctx, dpr = this.dpr, W = this.canvas.width, H = this.canvas.height;
    const base = this.baseCv || (this.baseCv = document.createElement('canvas'));
    if (!glowOnly || this.dirty || base.width !== W || base.height !== H || this.baseMode !== this.mode) {
      if (base.width !== W || base.height !== H) { base.width = W; base.height = H; }
      const b = base.getContext('2d');
      b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, W, H);
      if (this.mode === 'globe') this.drawGlobe(b, dpr, 0, 'base'); else this.drawAtlas(b, dpr, 0, 'base');
      this.baseMode = this.mode;
    }
    this.dirty = false;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(base, 0, 0);
    const pulse = 0.5 + 0.5 * Math.sin(now / 260);
    if (this.mode === 'globe') this.drawGlobe(ctx, dpr, pulse, 'top'); else this.drawAtlas(ctx, dpr, pulse, 'top');
    if (!glowOnly) this.positionOverlay();
  };

  M.fillCountry = function (ctx, path, f, code, lw) {
    ctx.beginPath(); path(f);
    const flag = code && (this.flagMode || this.painted.has(code)) ? this.flagCache[code] : null;
    if (flag && flag !== 'loading') {
      ctx.save(); ctx.clip();
      this.drawFlagFit(ctx, path, code, flag);
      ctx.restore();
    } else {
      ctx.fillStyle = code ? GD().colors[code] : '#dbe8c6';
      ctx.fill();
    }
    if (flag && flag !== 'loading') { ctx.lineWidth = lw * 2.6; ctx.strokeStyle = 'rgba(20,30,90,.55)'; ctx.stroke(); }
    ctx.lineWidth = lw; ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.stroke();
  };

  /* One flag per country, stretched (non-uniformly if needed) over the part of the main landmass
     that holds land. Outside that box the flag's edge pixels are extended (clamp-to-edge), so
     islands and far territories get the nearest flag colours without tiling or distortion. */
  M.drawFlagFit = function (ctx, path, code, flag) {
    const main = GD().mainOf(code); if (!main) return;
    const b = this.mode === 'globe' ? path.bounds(main) : GD().mainBoundsFlat(code, this.atlasProj);
    if (!b || !isFinite(b[0][0])) return;
    const bw = b[1][0] - b[0][0], bh = b[1][1] - b[0][1];
    if (bw <= 0 || bh <= 0) return;
    const fr = GD().landFractions(code), uv = (KQ.FLAG_UV || {})[code] || {};
    let x = b[0][0] + fr.x0 * bw, y = b[0][1] + fr.y0 * bh, w = (fr.x1 - fr.x0) * bw, h = (fr.y1 - fr.y0) * bh;
    if (w < 1 || h < 1) { x = b[0][0]; y = b[0][1]; w = bw; h = bh; }
    if (fr.px != null && !uv.noCenter) { // pull the flag's centre toward the heart of the land
      x += (b[0][0] + fr.px * bw - (x + w / 2)) * 0.75;
      y += (b[0][1] + fr.py * bh - (y + h / 2)) * 0.6;
    }
    if (uv.sx) { x -= (w * (uv.sx - 1)) / 2; w *= uv.sx; }
    if (uv.sy) { y -= (h * (uv.sy - 1)) / 2; h *= uv.sy; }
    if (uv.ox) x += uv.ox * w;
    if (uv.oy) y += uv.oy * h;
    const S = 6000, FW = 240, FH = 180, e = 1; // e: 1-pixel edge strips of the flag
    ctx.drawImage(flag, 0, 0, FW, FH, x, y, w, h);
    ctx.drawImage(flag, 0, 0, e, FH, x - S, y, S, h);            // left
    ctx.drawImage(flag, FW - e, 0, e, FH, x + w, y, S, h);       // right
    ctx.drawImage(flag, 0, 0, FW, e, x, y - S, w, S);            // top
    ctx.drawImage(flag, 0, FH - e, FW, e, x, y + h, w, S);       // bottom
    ctx.drawImage(flag, 0, 0, e, e, x - S, y - S, S, S);         // corners
    ctx.drawImage(flag, FW - e, 0, e, e, x + w, y - S, S, S);
    ctx.drawImage(flag, 0, FH - e, e, e, x - S, y + h, S, S);
    ctx.drawImage(flag, FW - e, FH - e, e, e, x + w, y + h, S, S);
  };

  M.drawHighlight = function (ctx, path, pulse, lw) {
    const t = this.target; if (!t) return;
    const f = GD().byCode[t.c]; if (!f) return;
    ctx.beginPath(); path(f);
    if (this.highlight === 'outline') { // free travel: glowing outline, keep the country's own colours/flag
      ctx.lineJoin = 'round';
      ctx.strokeStyle = `rgba(255,210,63,${0.45 + 0.45 * pulse})`; ctx.lineWidth = lw * (6 + 6 * pulse); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = lw * 2.6; ctx.stroke();
    } else if (!this.solvedFlag) {
      // the destination keeps its own colour; only a glowing outline marks it
      ctx.lineJoin = 'round';
      ctx.strokeStyle = `rgba(255,157,0,${0.35 + 0.35 * pulse})`; ctx.lineWidth = lw * (7 + 7 * pulse); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = lw * 2.4; ctx.stroke();
    } else {
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = lw * 3.5; ctx.stroke();
    }
  };

  /* Very small countries (Vatican, Andorra, the Maldives, Micronesia…) are hardly a dot on the map:
     each gets a little round mark in its colour, with a white edge, so it can be seen and found. */
  let TINY = null;
  M.drawTiny = function (ctx, project, lw, centre, path) {
    if (!TINY) TINY = KQ.COUNTRIES.map((c) => [c.c, GD().info(c.c)]).filter(([, i]) => i && i.rad < 0.5);
    const k = this.mode === 'globe' ? 1 : this.atlasK();
    for (const [code, i] of TINY) {
      if (centre && d3.geoDistance(centre, [i.lon, i.lat]) * R2D > 88) continue;
      // its own shape is big enough on screen by now: no mark needed
      const f = GD().byCode[code];
      if (f && path) { const b = path.bounds(f); if (Math.max(b[1][0] - b[0][0], b[1][1] - b[0][1]) * k > 18) continue; }
      const p = project([i.lon, i.lat]); if (!p) continue;
      ctx.beginPath(); ctx.arc(p[0], p[1], 7 * lw, 0, 7);
      ctx.fillStyle = GD().colors[code]; ctx.fill();
      ctx.lineWidth = 2.6 * lw; ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.beginPath(); ctx.arc(p[0], p[1], 8.6 * lw, 0, 7); ctx.lineWidth = 1 * lw; ctx.strokeStyle = 'rgba(10,30,80,.6)'; ctx.stroke();
    }
  };

  M.drawVisited = function (ctx, project, lw) {
    if (!this.visited.size) return;
    for (const code of this.visited) {
      const i = GD().info(code); if (!i) continue;
      const p = project([i.lon, i.lat]); if (!p) continue;
      const r = 4.5 * lw;
      ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7);
      ctx.fillStyle = '#ffd23f'; ctx.fill(); ctx.lineWidth = 1.6 * lw; ctx.strokeStyle = '#fff'; ctx.stroke();
    }
  };

  M.drawGlobe = function (ctx, dpr, pulse, part) {
    const proj = this.setupGlobe(), R = this.R(), cx = this.vp.cx, cy = this.vp.cy;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const path = d3.geoPath(proj, ctx);
    const lw = 1;
    if (part !== 'top') {
    // atmosphere glow
    const atm = ctx.createRadialGradient(cx, cy, R * 0.96, cx, cy, R * 1.16);
    atm.addColorStop(0, 'rgba(120,200,255,.75)'); atm.addColorStop(0.35, 'rgba(90,160,255,.28)'); atm.addColorStop(1, 'rgba(60,120,255,0)');
    ctx.fillStyle = atm; ctx.beginPath(); ctx.arc(cx, cy, R * 1.16, 0, 7); ctx.fill();
    // ocean
    const oc = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
    oc.addColorStop(0, '#3aa0ff'); oc.addColorStop(0.65, '#1466c8'); oc.addColorStop(1, '#0a3a8a');
    ctx.beginPath(); path({ type: 'Sphere' }); ctx.fillStyle = oc; ctx.fill();
    if (this.g.k < 5) { ctx.beginPath(); path(this.graticule); ctx.strokeStyle = 'rgba(190,225,255,.16)'; ctx.lineWidth = 0.8; ctx.stroke(); }
    // countries (skip the ones on the far side)
    const centre = [this.g.lon, this.g.lat];
    for (const f of GD().features) {
      const code = f.properties.c;
      if (code) { const i = GD().info(code); if (i && d3.geoDistance(centre, [i.lon, i.lat]) * R2D > 92 + i.rad) continue; }
      this.fillCountry(ctx, path, f, code, 0.9);
    }
    this.drawTiny(ctx, proj, lw, centre, path);
    this.drawVisited(ctx, proj, lw);
    }
    if (part === 'base') return;
    this.drawHighlight(ctx, path, pulse, lw);
    // lighting: soft shadow toward the edge + a highlight
    const sh = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.2, cx, cy, R * 1.02);
    sh.addColorStop(0, 'rgba(255,255,255,.10)'); sh.addColorStop(0.6, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,10,50,.42)');
    ctx.beginPath(); path({ type: 'Sphere' }); ctx.fillStyle = sh; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(170,225,255,.55)'; ctx.stroke();
  };

  M.drawAtlas = function (ctx, dpr, pulse, part) {
    const k = this.atlasK();
    ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * (this.vp.cx - this.a.x * k), dpr * (this.vp.cy - this.a.y * k));
    const path = d3.geoPath(this.atlasProj, ctx), lw = 1 / k;
    if (part === 'top') { this.drawHighlight(ctx, path, pulse, lw); return; }
    const oc = ctx.createLinearGradient(0, 0, 0, AH);
    oc.addColorStop(0, '#1d7fe0'); oc.addColorStop(0.5, '#0f5cc4'); oc.addColorStop(1, '#0a3f96');
    ctx.fillStyle = oc; ctx.fillRect(0, 0, AW, AH);
    ctx.beginPath(); path(this.graticule); ctx.strokeStyle = 'rgba(190,225,255,.16)'; ctx.lineWidth = 0.8 * lw; ctx.stroke();
    for (const f of GD().features) this.fillCountry(ctx, path, f, f.properties.c, 0.9 * lw);
    this.drawTiny(ctx, this.atlasProj, lw, null, path);
    this.drawVisited(ctx, this.atlasProj, lw);
    ctx.lineWidth = 3 * lw; ctx.strokeStyle = 'rgba(170,225,255,.6)'; ctx.strokeRect(0, 0, AW, AH);
    if (part !== 'base') this.drawHighlight(ctx, path, pulse, lw);
  };

  // ------------------------------------------------------------------ touch & mouse
  M.panBy = function (dx, dy) {
    if (this.mode === 'globe') {
      const R = this.R(), s = R2D / R;
      if (this.roll) { // the globe is turned: drag along the turned axes
        const c = Math.cos(this.roll / R2D), n = Math.sin(this.roll / R2D);
        [dx, dy] = [dx * c - dy * n, dx * n + dy * c];
      }
      this.g.lon = ((this.g.lon - dx * s + 540) % 360) - 180;
      this.g.lat = clamp(this.g.lat + dy * s, -80, 80);
    } else {
      const k = this.atlasK();
      this.a.x -= dx / k; this.a.y -= dy / k; this.clampAtlas();
    }
    this.dirty = true;
  };
  M.zoomBy = function (f, sx, sy) {
    if (this.mode === 'globe') { this.g.k = clamp(this.g.k * f, 0.75, 40); }
    else {
      const k = this.atlasK(), wx = this.a.x + (sx - this.vp.cx) / k, wy = this.a.y + (sy - this.vp.cy) / k;
      const nw = clamp(this.a.w / f, 45, AW * 1.3), nk = this.vp.w / nw;
      this.a = { x: wx - (sx - this.vp.cx) / nk, y: wy - (sy - this.vp.cy) / nk, w: nw }; this.clampAtlas();
    }
    this.dirty = true;
  };
  M.countryAt = function (sx, sy) {
    let ll;
    if (this.mode === 'globe') {
      if (Math.hypot(sx - this.vp.cx, sy - this.vp.cy) > this.R()) return null;
      ll = this.setupGlobe().invert([sx, sy]);
    } else {
      const k = this.atlasK();
      ll = this.atlasProj.invert([this.a.x + (sx - this.vp.cx) / k, this.a.y + (sy - this.vp.cy) / k]);
    }
    if (!ll || !isFinite(ll[0])) return null;
    const slack = (18 / (this.mode === 'globe' ? this.R() : this.atlasK() * this.atlasProj.scale() * 0.87)) * R2D; // ~18px finger slack
    return GD().find(ll, slack);
  };
  M.bindGestures = function () {
    const pts = new Map(), host = this.host;
    let last = null, multi = false, downAt = 0, moved = 0, hist = [];
    const snap = () => {
      const a = [...pts.values()];
      if (a.length === 1) return { x: a[0].x, y: a[0].y, d: 0 };
      return { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2, d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), ang: Math.atan2(a[1].y - a[0].y, a[1].x - a[0].x) * R2D };
    };
    host.addEventListener('pointerdown', (e) => {
      if (!this.interactive) return;
      host.setPointerCapture && host.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 1) { multi = false; downAt = performance.now(); moved = 0; hist = []; this.inertia = null; }
      else multi = true;
      last = snap();
    });
    host.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId) || !this.interactive || this.flying) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const now = snap();
      if (last) {
        const dx = now.x - last.x, dy = now.y - last.y;
        moved += Math.hypot(dx, dy);
        this.panBy(dx, dy);
        if (pts.size === 2 && last.d > 0 && now.d > 0) this.zoomBy(now.d / last.d, now.x, now.y);
        if (pts.size === 2 && this.mode === 'globe' && last.ang != null && now.ang != null) {
          const da = ((now.ang - last.ang + 540) % 360) - 180;
          this.roll = (((this.roll || 0) - da + 540) % 360) - 180; this.dirty = true; // turns with the fingers
        }
        if (pts.size === 1) { hist.push({ t: performance.now(), dx, dy }); if (hist.length > 6) hist.shift(); }
        this.userMoved = true;
      }
      last = now;
    });
    const up = (e) => {
      if (!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId);
      last = pts.size ? snap() : null;
      if (pts.size) return;
      const dt = performance.now() - downAt;
      if (!multi && moved < 10 && dt < 600 && this.onTap) {
        const code = this.countryAt(e.clientX, e.clientY);
        this.onTap(code, e.clientX, e.clientY);
      } else if (!multi && hist.length) {
        const recent = hist.filter((h) => performance.now() - h.t < 90);
        if (recent.length) {
          const span = Math.max(16, performance.now() - recent[0].t);
          this.inertia = { vx: recent.reduce((s, h) => s + h.dx, 0) / span, vy: recent.reduce((s, h) => s + h.dy, 0) / span };
        }
      }
    };
    host.addEventListener('pointerup', up);
    host.addEventListener('pointercancel', up);
    host.addEventListener('wheel', (e) => {
      if (!this.interactive) return;
      e.preventDefault();
      this.zoomBy(Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY);
      this.userMoved = true;
    }, { passive: false });
  };

  window.KQ = window.KQ || {};
  window.KQ.GameMap = GameMap;
})();
