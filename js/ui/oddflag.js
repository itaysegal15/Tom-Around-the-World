/* Find the Odd Flag (מצא את היוצא דופן): the screen fills with 18 copies (6 × 3) of one country's flag.
   One of them is very slightly different (a touch of colour, a stripe a bit wider, the picture moved
   or turned). 15 seconds to tap it. One tap only: right = 1 point + 2 coins; wrong (or time up) =
   a heart lost, no point. Either way Tom's spaceship shoots in from off the screen and smashes the odd
   flag into 6 pieces, the name is said again, the flags fade away and new ones come.
   Every 10 points: the journey to the next planet (it starts at the Sun), with this game's own moons. */
(function () {
  const $ = (id) => document.getElementById(id);
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const CFG = () => window.KOBI_CONFIG;
  const PER_PLANET = 10, COINS = 1, SECONDS = 15;
  let game, el, run = null, timers = [];

  // ------------------------------------------------------------------ the small difference
  /* The flag's own drawing is changed a little: its emblem (the picture in the middle) moves, grows,
     shrinks, turns or changes colour; a flag with only stripes gets one stripe a little thinner or a
     shade different. The flag's frame and background never change. */
  const LEVEL = 0.09;   // how much a stripe / band / arm grows: level 3 (9% of the flag), the same on every flag
  let AMT = 0;   // (demo only: a set thickening amount instead of the usual ones)
  const NS = 'http://www.w3.org/2000/svg', CW = 80, CH = 60;
  const loadImg = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  const toUrl = (svg) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
  let cctx = null;
  function pixels(img) {
    if (!cctx) { const c = document.createElement('canvas'); c.width = CW; c.height = CH; cctx = c.getContext('2d', { willReadFrequently: true }); }
    cctx.fillStyle = '#fff'; cctx.fillRect(0, 0, CW, CH); cctx.drawImage(img, 0, 0, CW, CH);
    return cctx.getImageData(0, 0, CW, CH).data;
  }
  const diff = (a, b) => { let s = 0; for (let i = 0; i < a.length; i += 4) s += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); return s / (CW * CH * 3 * 255); };
  // colours
  let nctx = null;
  function hex(c) { if (!nctx) nctx = document.createElement('canvas').getContext('2d'); nctx.fillStyle = '#000'; nctx.fillStyle = c; const v = nctx.fillStyle; return /^#[0-9a-f]{6}$/i.test(v) ? v : null; }
  function shift(c, dh, dl) {
    const h6 = hex(c); if (!h6) return null;
    let r = parseInt(h6.slice(1, 3), 16) / 255, g = parseInt(h6.slice(3, 5), 16) / 255, b = parseInt(h6.slice(5, 7), 16) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0, l = (mx + mn) / 2;
    if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
    if (s < 0.15) l = Math.max(0, Math.min(1, l + (l > 0.5 ? -dl : dl)));          // white, grey, black: a little darker / lighter
    else h = (h + dh / 360 + 1) % 1;
    const f = (p, q, t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    const out = s === 0 ? [l, l, l] : [f(p, q, h + 1 / 3), f(p, q, h), f(p, q, h - 1 / 3)];
    return '#' + out.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
  }
  // give every shape inside `el` its own colours, shifted (reads the colours it really has on screen)
  function recolor(live, copy, dh, dl) {
    const L = [live, ...live.querySelectorAll('*')], C = [copy, ...copy.querySelectorAll('*')];
    L.forEach((n, i) => {
      if (!/^(path|rect|circle|ellipse|polygon|polyline|line|text|use)$/.test(n.tagName)) return;
      const cs = getComputedStyle(n), m = C[i];
      for (const k of ['fill', 'stroke']) {
        const v = cs[k]; if (!v || v === 'none' || v.startsWith('url')) continue;
        const nv = shift(v, dh, dl); if (nv) { m.setAttribute(k, nv); m.style[k] = nv; }
      }
    });
  }
  /* Is the emblem drawn on its own? (In some flags part of it is drawn together with the stripes –
     then moving it would leave half of it behind.) Look at the flag without the emblem: where the
     emblem was there must be only plain stripes / background. */
  async function wholeEmblem(live, E, R) {
    const copy = live.cloneNode(true), all = [...copy.querySelectorAll('*')];
    E.ids.forEach((i) => all[i].remove());
    const img = await loadImg(toUrl(copy)); if (!img) return false;
    const px = pixels(img), u = E.u;
    const x0 = Math.max(0, Math.floor((u.x - R.left) / R.width * CW)), x1 = Math.min(CW - 1, Math.ceil((u.r - R.left) / R.width * CW));
    const y0 = Math.max(0, Math.floor((u.y - R.top) / R.height * CH)), y1 = Math.min(CH - 1, Math.ceil((u.b - R.top) / R.height * CH));
    const at = (x, y) => { const i = (y * CW + x) * 4; return [px[i], px[i + 1], px[i + 2]]; };
    const same = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 60;
    let rows = 0, cols = 0;
    for (let y = y0; y <= y1; y++) { const a = at(x0, y); for (let x = x0; x <= x1; x++) if (!same(a, at(x, y))) { rows++; break; } }
    for (let x = x0; x <= x1; x++) { const a = at(x, y0); for (let y = y0; y <= y1; y++) if (!same(a, at(x, y))) { cols++; break; } }
    const rf = rows / Math.max(1, y1 - y0 + 1), cf = cols / Math.max(1, x1 - x0 + 1);
    return Math.min(rf, cf) < 0.2;
  }
  async function analyse(code) {
    const text = await fetch(`flags/${code}.svg`).then((r) => r.text()).catch(() => null); if (!text) return null;
    const doc = new DOMParser().parseFromString(text, 'image/svg+xml'), svg = doc.documentElement;
    if (!svg || svg.tagName !== 'svg') return null;
    const host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:-2000px;top:0;width:320px;height:240px;visibility:hidden;pointer-events:none';
    const live = document.importNode(svg, true); live.setAttribute('width', 320); live.setAttribute('height', 240); live.setAttribute('preserveAspectRatio', 'none');
    host.appendChild(live); document.body.appendChild(host);
    try {
      const R = live.getBoundingClientRect(), A = R.width * R.height;
      // the drawing's top level (some flags wrap everything in one group)
      let top = live; for (;;) { const kids = [...top.children].filter((k) => !/^(defs|title|metadata|style)$/i.test(k.tagName)); if (kids.length === 1 && kids[0].tagName === 'g') top = kids[0]; else break; }
      const kids = [...top.children].filter((k) => !/^(defs|title|metadata|style|clipPath|mask)$/i.test(k.tagName));
      const box = (k) => { const r = k.getBoundingClientRect(); return { x: Math.max(r.left, R.left), y: Math.max(r.top, R.top), r: Math.min(r.right, R.right), b: Math.min(r.bottom, R.bottom) }; };
      const info = kids.map((k) => { const b = box(k), w = Math.max(0, b.r - b.x), h = Math.max(0, b.b - b.y); return { k, b, w, h, a: (w * h) / A, field: w * h / A > 0.3 || (w > R.width * 0.9 && h > R.height * 0.06) || (h > R.height * 0.9 && w > R.width * 0.06) }; });
      // the emblem: all the small pieces (not the background or the stripes)
      const emblem = info.filter((x) => !x.field && x.a > 0);
      const stripes = info.filter((x, i) => x.field && i > 0 && x.a < 0.7);
      const idx = (n) => [...live.querySelectorAll('*')].indexOf(n);
      const res = { code, live, host, top, R, emblem: null, stripes: stripes.map((x) => x.k), hasBg: !!info[0] && info[0].a > 0.95 };
      if (emblem.length) {
        const u = emblem.reduce((m, x) => ({ x: Math.min(m.x, x.b.x), y: Math.min(m.y, x.b.y), r: Math.max(m.r, x.b.r), b: Math.max(m.b, x.b.b) }), { x: 1e9, y: 1e9, r: -1e9, b: -1e9 });
        if ((u.r - u.x) * (u.b - u.y) / A > 0.002) res.emblem = { els: emblem.map((x) => x.k), u, ids: emblem.map((x) => idx(x.k)) };
        if (res.emblem) res.emblem.whole = await wholeEmblem(live, res.emblem, R);
      }
      res.topIdx = top === live ? -1 : idx(top);
      return res;
    } catch (e) { host.remove(); return null; }
  }
  // build one changed copy of the flag
  function variant(an, kind) {
    const { live, R, top } = an, copy = live.cloneNode(true), all = [...copy.querySelectorAll('*')];
    const ctop = an.topIdx < 0 ? copy : all[an.topIdx];
    const ctm = top.getScreenCTM().inverse();
    const pt = (x, y) => { const p = live.createSVGPoint(); p.x = x; p.y = y; return p.matrixTransform(ctm); };
    const wrapEls = (ids, onTop) => {   // put these pieces (in order) into one group (on top of everything, or at the place of the first)
      const els = ids.map((i) => all[i]), g = document.createElementNS(NS, 'g');
      if (onTop) ctop.appendChild(g); else els[0].parentNode.insertBefore(g, els[0]);
      els.forEach((e) => g.appendChild(e)); return g;
    };
    if (kind.on === 'emblem') {
      const E = an.emblem, u = E.u, c = pt((u.x + u.r) / 2, (u.y + u.b) / 2);
      if (kind.t === 'color') { E.els.forEach((el, i) => recolor(el, all[E.ids[i]], kind.dh, 0.14)); }
      else if (kind.t === 'drop') { all[E.ids[kind.j]].remove(); }   // one of several small pieces (a star) is gone
      else {
        const g = wrapEls(E.ids, true);
        if (kind.t === 'move') { const p = pt(R.left + kind.dx * R.width, R.top + kind.dy * R.height), o = pt(R.left, R.top); g.setAttribute('transform', `translate(${p.x - o.x} ${p.y - o.y})`); }
        else if (kind.t === 'scale') g.setAttribute('transform', `translate(${c.x} ${c.y}) scale(${kind.s}) translate(${-c.x} ${-c.y})`);
        else if (kind.t === 'turn') g.setAttribute('transform', `translate(${c.x} ${c.y}) rotate(${kind.a}) translate(${-c.x} ${-c.y})`);
        else if (kind.t === 'flip') g.setAttribute('transform', `translate(${c.x} ${c.y}) scale(${kind.v ? '1 -1' : '-1 1'}) translate(${-c.x} ${-c.y})`);
      }
    } else {   // a stripe
      const el = an.stripes[kind.i], i = [...live.querySelectorAll('*')].indexOf(el);
      if (kind.t === 'color') recolor(el, all[i], kind.dh, 0.07);
      else {
        const b = el.getBoundingClientRect(), wide = b.width > b.height;
        const ox = b.left <= R.left + 2 ? b.left : b.right >= R.right - 2 ? b.right : b.left + b.width / 2;
        const oy = b.top <= R.top + 2 ? b.top : b.bottom >= R.bottom - 2 ? b.bottom : b.top + b.height / 2;
        const c = pt(ox, oy);
        const g = wrapEls([i]);
        // the stripe gets wider by the same small amount on every flag (a twentieth of the flag), however wide it is
        const size = wide ? b.height : b.width, full = wide ? R.height : R.width, s = 1 + (full * (AMT || LEVEL)) / size;
        g.setAttribute('transform', `translate(${c.x} ${c.y}) scale(${wide ? 1 : s} ${wide ? s : 1}) translate(${-c.x} ${-c.y})`);
        // above the other stripes (so its new part shows), but under the picture
        // move it up past the straight stripes after it only (never over a triangle, a picture or anything else)
        const liveAll = [...live.querySelectorAll('*')], straight = new Set(an.stripes.filter((x) => fillFrac(x) > 0.9).map((x) => liveAll.indexOf(x)));
        let nx = g.nextElementSibling;
        while (nx && straight.has(all.indexOf(nx))) { const after = nx.nextElementSibling; g.parentNode.insertBefore(g, after); nx = after; }
      }
    }
    return copy;
  }
  /* The only kinds of difference (small, never shouting):
     - a single picture (a sun, a crest): turned over, left-right or up-down – never bigger or smaller
     - a picture made of several small pieces (stars): one small piece is missing – never the big one
     - only stripes: one stripe a little wider, always by the same small amount */
  // a few flags that need a word of their own
  const SPECIAL = {
    do: { noDrop: true, armTol: 0.3, flipV: true },   // (the crest turned upside down – left-right is hard to see)   // the cross has a crest in the middle: move/widen an arm, never touch the crest
    tw: { rayOnly: true },              // one ray of the sun a little thicker
    np: { skip: true },
    cd: { skip: true },
    tt: { fatFill: '#000001', halo: '#fff' },   // the white edges of the black band get wider (a white copy of the band, grown, under it)                 // the band's yellow edges and the star are one shape – it would grow the star                 // nothing small and fair to change – Nepal sits this game out
    ba: { sub: true }, xk: { sub: true },   // a row of stars drawn as one shape: one star is missing
    mh: { skip: true },
    ca: { noFat: true },
    il: { noFat: true },                // the stripes and the star are one shape: move/widen a stripe on the picture, never the star                // the leaf is drawn with the red bars: widen a bar on the picture, never the leaf
    us: { noFlip: true },               // the stars' corner turned over looks like a shift: a stripe instead
    sa: { noDrop: true, flipH: true },  // (mirrored, not upside down)
    br: { starsInside: true },          // Brazil's stars sit inside the blue globe – one may go missing               // the writing is one picture: never a missing piece                 // the band and the sun are one shape – nothing fair to change
  };
  // flags with separate small stars (or leaves) – the only ones where a piece may go missing (checked by eye)
  const DROP_OK = new Set(['br', 'cn', 'nz', 'gd', 'pa', 'lk', 'tj', 'uz']);
  function kinds(an) {
    const K = [];
    const E = an.emblem;
    if (E) {
      const areas = E.els.map((el) => { const r = el.getBoundingClientRect(); return r.width * r.height; }), big = Math.max(...areas);
      // pieces that have a twin of about the same size (a row of stars), and are not the main picture
      const small = areas.map((a, j) => ({ a, j })).filter((x) => E.els.length >= 3 && x.a > 0 && x.a < big * 0.6
        && areas.some((b, k) => k !== x.j && Math.abs(b - x.a) <= x.a * 0.25)).filter(() => E.els.length <= 60)   // a crest of many parts is one picture – never
        .filter((x) => { if ((SPECIAL[an.code] || {}).starsInside) return true;
          const bigR = E.els[areas.indexOf(big)].getBoundingClientRect(), r = E.els[x.j].getBoundingClientRect();
          return !(r.left >= bigR.left - 1 && r.right <= bigR.right + 1 && r.top >= bigR.top - 1 && r.bottom <= bigR.bottom + 1); });   // a detail inside a crest is not a separate star
      if (small.length >= 2 && DROP_OK.has(an.code)) small.forEach((x) => K.push({ on: 'emblem', t: 'drop', j: x.j }));
      else if (E.whole && !(SPECIAL[an.code] || {}).noFlip && (E.u.r - E.u.x) * (E.u.b - E.u.y) < an.R.width * an.R.height * 0.35) {   // a single picture, not a big part of the flag
        if (!(SPECIAL[an.code] || {}).flipV) K.push({ on: 'emblem', t: 'flip', v: 0 });
        if (!(SPECIAL[an.code] || {}).flipH) K.push({ on: 'emblem', t: 'flip', v: 1 });
      }
    }
    // stripes: always possible (tried after the picture, e.g. when a round picture looks the same turned over)
    an.stripes.forEach((st, i) => { if (fillFrac(st) > 0.9) K.push({ on: 'stripe', i, t: 'thin', dir: 1 }); });   // straight stripes only (a triangle would cover the rest)
    return K;
  }

  // ------------------------------------------------------------------ choosing the flag
  const stageOf = (score) => Math.min(11, Math.floor(score / PER_PLANET));
  function nextCountry() {
    const all = KQ.COUNTRIES.filter((c) => c.c), tier = Math.min(3, 1 + Math.floor(stageOf(run.score) / 3));
    let pool = all.filter((c) => (c.t || 3) <= tier && !run.used.has(c.c));
    if (!pool.length) pool = all.filter((c) => !run.used.has(c.c));
    if (!pool.length) { run.used.clear(); pool = all; }
    const c = pick(pool); run.used.add(c.c); return c;
  }
  /* Fallback on the picture itself: find a border between two plain stripes (rows or columns of one colour)
     and move it by a twentieth of the flag – the first stripe gets that much wider. Only where the second
     stripe is plain for that whole width, so nothing else in the flag is touched. */
  /* More kinds, tried when the usual ones give nothing:
     - oct: a lone round picture (Japan's sun) becomes an octagon of the same size
     - fat: one shape gets a little thicker all round (a diagonal band, a ray, the white teeth of Bahrain) */
  // how much of its box a shape fills (a diagonal band ~0.3, a triangle ~0.5, a rectangle 1)
  function fillFrac(el) {
    try { const b = el.getBBox(); let n = 0; for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) if (el.isPointInFill(new DOMPoint(b.x + (i + 0.5) * b.width / 12, b.y + (j + 0.5) * b.height / 12))) n++; return n / 144; } catch (e) { return 1; }
  }
  function extraKinds(an) {
    const K = [], all = [...an.live.querySelectorAll('path,polygon,rect,circle,ellipse')], A = an.R.width * an.R.height;
    const solid = (el) => { const f = el.getAttribute('fill') || (el.closest('[fill]') && el.closest('[fill]').getAttribute('fill')) || '#000'; return f !== 'none' && !/^url/.test(f) ? f : null; };
    const E = an.emblem;
    if (E && E.els.length === 1 && /^(circle|ellipse|path)$/i.test(E.els[0].tagName)) {
      const r = E.els[0].getBoundingClientRect();
      if (Math.abs(r.width - r.height) < r.width * 0.15) K.push({ on: 'oct', idx: [...an.live.querySelectorAll('*')].indexOf(E.els[0]) });
    }
    const shapes = all.filter((el) => !el.closest('defs,clipPath,mask'));
    shapes.forEach((el, n) => {
      if (!solid(el)) return;
      const r = el.getBoundingClientRect(), a = r.width * r.height / A;
      if ((n === 0 && a > 0.9) || a < 0.0005) return;   // not the background (the first shape), not a speck
      const span = (SPECIAL[an.code] || {}).minSpan || 0.95;
      const longish = r.width >= an.R.width * span || r.height >= an.R.height * span;   // a band that runs from edge to edge (never a star, a sun or a crest)
      const ray = (SPECIAL[an.code] || {}).rayOnly && a < 0.01 && shapes.filter((o) => { const q = o.getBoundingClientRect(); return Math.abs(q.width * q.height - r.width * r.height) < r.width * r.height * 0.4; }).length >= 4;   // one of many rays
      if ((SPECIAL[an.code] || {}).rayOnly ? !ray : !longish) return;   // a star or a crest never grows
      if ((SPECIAL[an.code] || {}).fatFill && solid(el).toLowerCase() !== SPECIAL[an.code].fatFill) return;
      K.push({ on: 'fat', idx: [...an.live.querySelectorAll('*')].indexOf(el), fill: solid(el), long: longish, frac: fillFrac(el) });
    });
    if ((SPECIAL[an.code] || {}).sub) shapes.forEach((el) => {
      const d = el.getAttribute('d') || '', parts = d.split(/(?=[Mm])/);
      if (el.tagName.toLowerCase() === 'path' && parts.length >= 4 && parts.every((q) => /z\s*$/i.test(q)))
        K.push({ on: 'sub', idx: [...an.live.querySelectorAll('*')].indexOf(el), n: 1 + Math.floor(Math.random() * (parts.length - 1)) });
    });
    return K.sort(() => Math.random() - 0.5).sort((x, y) => (x.long ? 0 : 1) - (y.long ? 0 : 1) || ((x.frac || 1) < 0.45 ? 0 : 1) - ((y.frac || 1) < 0.45 ? 0 : 1));   // bands first
  }
  function variantExtra(an, kind) {
    const copy = an.live.cloneNode(true), all = [...copy.querySelectorAll('*')], liveEl = [...an.live.querySelectorAll('*')][kind.idx], el = all[kind.idx];
    if (!el || !liveEl) return copy;
    if (kind.on === 'sub') {   // one star of a row drawn as one path is gone (the others keep their places)
      const parts = el.getAttribute('d').split(/(?=[Mm])/), re = /^([Mm])\s*(-?[\d.]+)[\s,]*(-?[\d.]+)/;
      // every piece starts where the one before it started (after z) – give each its own absolute start first
      let sx = 0, sy = 0;
      const abs = parts.map((q, n) => { const m = q.match(re); if (!m) return q;
        const x = +m[2], y = +m[3]; if (m[1] === 'M' || n === 0) { sx = x; sy = y; } else { sx += x; sy += y; }
        const rest = q.slice(m[0].length), rel = m[1] === 'm' && /^[\s,]*[-\d.]/.test(rest);   // after a relative m, the next pairs are relative lines
        return `M${+sx.toFixed(3)} ${+sy.toFixed(3)}${rel ? 'l' : ''}${rest}`; });
      abs.splice(kind.n, 1); el.setAttribute('d', abs.join('')); return copy;
    }
    if (kind.on === 'oct') {
      const b = liveEl.getBBox(), cx = b.x + b.width / 2, cy = b.y + b.height / 2, rx = b.width / 2, ry = b.height / 2;
      const pts = Array.from({ length: 8 }, (_, i) => { const a = Math.PI / 8 + i * Math.PI / 4; return `${(cx + rx * 1.04 * Math.cos(a)).toFixed(2)},${(cy + ry * 1.04 * Math.sin(a)).toFixed(2)}`; }).join(' ');
      const pg = document.createElementNS(NS, 'polygon'); pg.setAttribute('points', pts);
      ['fill', 'transform', 'stroke', 'stroke-width', 'opacity'].forEach((k) => el.getAttribute(k) && pg.setAttribute(k, el.getAttribute(k)));
      if (!pg.getAttribute('fill')) pg.setAttribute('fill', kind.fill || getComputedStyle(liveEl).fill);
      el.replaceWith(pg);
    } else {
      const liveAll = [...an.live.querySelectorAll('*')], A2 = (r) => r.width * r.height;
      const lr = liveEl.getBoundingClientRect();
      // the band's thin edge lines (Tanzania's yellow): long shapes of another colour lying over the same place
      const group = [kind.idx, ...liveAll.map((o, n) => ({ o, n })).filter(({ o, n }) => {
        if (n === kind.idx || !/^(path|polygon|rect)$/i.test(o.tagName) || o.closest('defs,clipPath,mask')) return false;
        const r = o.getBoundingClientRect(), ix = Math.max(0, Math.min(r.right, lr.right) - Math.max(r.left, lr.left)), iy = Math.max(0, Math.min(r.bottom, lr.bottom) - Math.max(r.top, lr.top));
        return ix * iy > 0.6 * Math.min(A2(r), A2(lr)) && fillFrac(o) < 0.45 && (r.width >= an.R.width * 0.95 || r.height >= an.R.height * 0.95);   // only thin edge-to-edge bands
      }).map((x) => x.n)];
      /* two bands on top of each other: thicken the one whose growth shows –
         edge lines drawn over a band (Tanzania): the lines on top; a band drawn over a wider one (Trinidad): the wider one below */
      const halo = (SPECIAL[an.code] || {}).halo;
      if (halo) {
        const le = liveAll[kind.idx], m = le.getScreenCTM(), unit = m ? Math.hypot(m.a, m.b) || 1 : 1, h = el.cloneNode(true);
        h.setAttribute('fill', halo); h.setAttribute('stroke', halo); h.setAttribute('stroke-width', ((an.R.height * (AMT || LEVEL) * 2) / unit).toFixed(3));
        h.setAttribute('stroke-linejoin', 'miter'); h.setAttribute('stroke-miterlimit', '2'); el.parentNode.insertBefore(h, el);
        return copy;
      }
      let only = group;
      if (group.length > 1) {
        const top = Math.max(...group), bottom = group.filter((n) => n !== top).sort((a, b) => b - a)[0];
        let centre = false;
        try {   // the bottom band's middle (on the screen), in the top shape's own coordinates
          const rb = liveAll[bottom].getBoundingClientRect(), inv = liveAll[top].getScreenCTM().inverse();
          const q = new DOMPoint(rb.left + rb.width / 2, rb.top + rb.height / 2).matrixTransform(inv);
          centre = liveAll[top].isPointInFill(q);
        } catch (e) { /* */ }
        only = [centre || (SPECIAL[an.code] || {}).fatBottom ? bottom : top];
      }
      only.forEach((n) => {
        const le = liveAll[n], e = all[n], m = le.getScreenCTM(), unit = m ? Math.hypot(m.a, m.b) || 1 : 1;
        const f = e.getAttribute('fill') || (le.closest('[fill]') && le.closest('[fill]').getAttribute('fill')) || kind.fill;
        e.setAttribute('stroke', f); e.setAttribute('stroke-width', ((an.R.height * (AMT || LEVEL)) / unit).toFixed(3)); e.setAttribute('stroke-linejoin', 'miter'); e.setAttribute('stroke-miterlimit', '2');
      });

    }
    return copy;
  }
  /* A cross (Sweden, Switzerland, England): one of its two arms moves a little or gets a little wider (by chance).
     Works on the picture: an arm is a run of identical columns (or rows) with the same background on both sides. */
  function crossArm(img, tol = 0.12) {
    const W = 320, H = 240, c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H), p = d.data, at = (i, j) => (j * W + i) * 4;
    const close = (a, b) => Math.abs(p[a] - p[b]) + Math.abs(p[a + 1] - p[b + 1]) + Math.abs(p[a + 2] - p[b + 2]) < 30;
    const lineSame = (vert, n, m) => { const L = vert ? H : W; let bad = 0, all = 0; for (let t = 0; t < L; t += 3) { all++; if (!close(vert ? at(n, t) : at(t, n), vert ? at(m, t) : at(t, m))) bad++; } return bad <= all * tol; };   // (a small crest on the cross is allowed)
    const opts = [];
    [true, false].forEach((vert) => {
      const L = vert ? W : H, k = Math.round(L * (AMT || LEVEL)), segs = [];
      let st = 0; for (let n = 1; n <= L; n++) if (n === L || !lineSame(vert, n - 1, n)) { segs.push([st, n - 1]); st = n; }
      const big = segs.filter((sg) => sg[1] - sg[0] >= 2);   // drop the soft one-pixel edges
      for (let q = 1; q < big.length - 1; q++) {
        const [a, b] = big[q], w = b - a + 1, L0 = big[q - 1], R0 = big[q + 1];
        if (w < L * 0.03 || w > L * 0.4) continue;
        if (L0[1] - L0[0] < k + 3 || R0[1] - R0[0] < k + 3) continue;
        if (!lineSame(vert, L0[1] - 1, R0[0] + 1)) continue;          // the same background on both sides
        { const mid = Math.round((a + b) / 2), Lx = vert ? H : W, c0 = vert ? at(mid, Math.round(Lx / 2) % H) : at(Math.round(Lx / 2) % W, mid); let same = 0, all = 0;
          for (let t = 0; t < Lx; t += 3) { all++; if (close(c0, vert ? at(mid, t) : at(t, mid))) same++; }
          if (same < all * 0.5) continue; }                            // an arm runs (almost) from edge to edge in one colour
        opts.push({ vert, a, b, left: L0, right: R0, k });
      }
    });
    if (!opts.length) return null;
    const o = AMT ? opts[0] : pick(opts), L2 = o.vert ? H : W, copyLine = (from, to) => { for (let m = 0; m < L2; m++) { const s1 = o.vert ? at(from, m) : at(m, from), t1 = o.vert ? at(to, m) : at(m, to); p[t1] = p[s1]; p[t1 + 1] = p[s1 + 1]; p[t1 + 2] = p[s1 + 2]; } };
    const dir = AMT ? 1 : Math.random() < 0.5 ? -1 : 1, mid = Math.round((o.a + o.b) / 2);
    if (AMT || Math.random() < 0.5) {   // wider: the arm grows by k on one side
      for (let t = 1; t <= o.k; t++) copyLine(mid, dir > 0 ? o.b + t : o.a - t);
    } else {                     // moved by k, same width: the arm shifts and the background fills the place it left
      const bg = dir > 0 ? o.left[0] + 1 : o.right[1] - 1;
      const keep = []; for (let n = o.a - 1; n <= o.b + 1; n++) keep.push(n);
      const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; tmp.getContext('2d').putImageData(d, 0, 0);
      const src = tmp.getContext('2d').getImageData(0, 0, W, H).data;
      const cp = (from, to) => { for (let m = 0; m < L2; m++) { const s1 = o.vert ? at(from, m) : at(m, from), t1 = o.vert ? at(to, m) : at(m, to); p[t1] = src[s1]; p[t1 + 1] = src[s1 + 1]; p[t1 + 2] = src[s1 + 2]; } };
      for (let n = o.a - 2; n <= o.b + 2; n++) cp(bg, n);                  // clear the old place (soft edges too)
      for (let n = o.a - 1; n <= o.b + 1; n++) cp(n, n + dir * o.k);       // the arm (with its soft edges), moved
    }
    x.putImageData(d, 0, 0); return c.toDataURL('image/png');
  }
  function widenBand(img) {
    const W = 320, H = 240, c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H), p = d.data, M = 6;   // M: keep away from the soft edge between two stripes
    const at = (i, j) => (j * W + i) * 4;
    const same = (a, b) => Math.abs(p[a] - p[b]) + Math.abs(p[a + 1] - p[b + 1]) + Math.abs(p[a + 2] - p[b + 2]) < 24;
    const plain = (vert, n) => { const L = vert ? H : W, a = vert ? at(n, 0) : at(0, n); for (let m = 0; m < L; m += 2) if (!same(a, vert ? at(n, m) : at(m, n))) return false; return true; };
    const px = (vert, n) => (vert ? at(n, 0) : at(0, n));
    const opts = [];
    [false, true].forEach((vert) => {
      const L = vert ? W : H, k = Math.round(L * (AMT || LEVEL));
      for (let n = M; n < L - k - M - 1; n++) {
        if (!plain(vert, n - M + 1) || plain(vert, n + 1) && same(px(vert, n - M + 1), px(vert, n + 1))) continue;
        // n..n+M: the soft edge; after it, the next stripe must be plain and one colour for k more lines
        let ok = plain(vert, n + M) && !same(px(vert, n - M + 1), px(vert, n + M));
        for (let t = M; t <= M + k && ok; t++) ok = plain(vert, n + t) && same(px(vert, n + M), px(vert, n + t));
        if (ok) { opts.push({ vert, src: n - M + 1, from: n - M + 2, to: n + k }); n += M + k; }
      }
    });
    if (!opts.length) return null;
    const o = pick(opts), L2 = o.vert ? H : W;
    for (let n = o.from; n <= o.to; n++) for (let m = 0; m < L2; m++) {
      const a = o.vert ? at(o.src, m) : at(m, o.src), b = o.vert ? at(n, m) : at(m, n);
      p[b] = p[a]; p[b + 1] = p[a + 1]; p[b + 2] = p[a + 2];
    }
    x.putImageData(d, 0, 0); return c.toDataURL('image/png');
  }
  // harder as Tom goes further: the difference gets smaller (but always really there)
  async function makeFor(c, st) {
    if ((SPECIAL[c.c] || {}).skip) return null;
    const an = await analyse(c.c); if (!an) return null;
    try {
      const base = await loadImg(toUrl(an.live)); if (!base) return null;
      const bp = pixels(base), lo = 0.0015, hi = 0.2;   // visible, but small (the kinds themselves keep it small)
      const mix = (a) => a.sort(() => Math.random() - 0.5), K = kinds(an);
      const opts = [...mix(K.filter((k) => k.on === 'emblem')), ...mix(K.filter((k) => k.on !== 'emblem'))].slice(0, 12), got = [];
      for (const kd of opts) {
        const url = toUrl(variant(an, kd)), img = await loadImg(url); if (!img) continue;
        const d = diff(bp, pixels(img)); if (d >= lo) got.push({ url, d, kd });   // (a symmetric picture turned over is no difference – skipped)
        if (got.some((x) => x.d >= lo && x.d <= hi)) break;
      }
      if (!got.length && K.some((k) => k.t === 'drop')) {   // a missing small star (China): small, but a real difference
        for (const kd of K.filter((k) => k.t === 'drop')) { const url = toUrl(variant(an, kd)), img = await loadImg(url); if (!img) continue; const d = diff(bp, pixels(img)); if (d >= 0.0004) { got.push({ url, d, kd }); break; } }
      }
      if (!got.length) {   // nothing usual worked: a lone round picture, a cross's arm, one shape a little thicker, a stripe's border
        const ek = extraKinds(an), oct = ek.filter((k) => k.on === 'oct' || k.on === 'sub'), fat = ek.filter((k) => k.on === 'fat').slice(0, 16);
        const tryK = async (kd) => { const url = toUrl(variantExtra(an, kd)), img = await loadImg(url); if (!img) return false; const d = diff(bp, pixels(img)); if (d >= lo && d <= hi) { got.push({ url, d, kd }); return true; } return false; };
        for (const kd of oct) if (await tryK(kd)) break;
        const sp = SPECIAL[an.code] || {};
        if (!got.length && !sp.rayOnly) { const w = crossArm(base, sp.armTol); if (w) got.push({ url: w, d: lo, kd: { on: 'arm' } }); }
        if (!got.length && !sp.noFat) for (const kd of fat) if (await tryK(kd)) break;
        if (!got.length) { const w = widenBand(base); if (w) got.push({ url: w, d: lo, kd: { on: 'band' } }); }
      }
      if (!got.length) return null;
      const ok = got.filter((x) => x.d >= lo && x.d <= hi), ch = ok.length ? pick(ok) : got.sort((a, b) => Math.abs(a.d - lo) - Math.abs(b.d - lo))[0];
      return { c, url: ch.url, d: ch.d, kd: ch.kd, base: toUrl(an.live) };   // base: the same flag drawn edge to edge, like the odd one
    } catch (e) { return null; } finally { an.host.remove(); }
  }
  async function makeRound() {
    for (let k = 0; k < 6; k++) { const q = await makeFor(nextCountry(), stageOf(run.score)); if (q) return q; }
    return null;
  }

  // ------------------------------------------------------------------ the grid
  function layout(W, H) { // always 18 flags: 6 across, 3 rows, as big as they fit
    const cols = 6, rows = 3, g = 10, w = Math.min((W - (cols - 1) * g) / cols, ((H - (rows - 1) * g) / rows) * 1.5);
    return { cols, rows, n: cols * rows, w, g };
  }

  const Odd = {
    init(g) {
      game = g; el = $('odd');
      KQ.Art.ICON.odd = '<svg viewBox="0 0 48 48"><g stroke="#1b2466" stroke-width="1.6">' + [[4, 8], [18, 8], [4, 20], [18, 20], [32, 8]].map(([x, y]) => `<rect x="${x}" y="${y}" width="12" height="9" rx="1.5" fill="#fff"/><rect x="${x}" y="${y + 3}" width="12" height="3" fill="#38a8ff" stroke="none"/>`).join('') + '<rect x="32" y="20" width="12" height="9" rx="1.5" fill="#fff"/><rect x="32" y="23" width="12" height="3" fill="#ff5fa2" stroke="none"/></g><circle cx="36" cy="34" r="8" fill="#bfeaff" fill-opacity=".5" stroke="#fff" stroke-width="3"/><path d="M41 40l5 5" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>';
    },
    isOn() { return !!run && !run.dead; },
    later(fn, ms) { const t = setTimeout(fn, ms); timers.push(t); return t; },
    clearTimers() { timers.forEach(clearTimeout); timers = []; },
    moons() {
      return CFG().milestones.map((m) => ({ id: 'o-' + m.planet, name: KQ.MoonNames.odd(m), color: m.moon.color, picture: { planet: m.planet, rings: m.planet === 'saturn' }, emblem: m.moon.emblem, planetName: m.name, oddMoon: true }));
    },
    open(resume) { KQ.Audio.unlock(); KQ.Audio.play('click'); KQ.Voice.stop(); this.start(resume); },
    start(resume) {
      this.stop();
      run = { score: 0, hearts: CFG().lives, used: new Set(), busy: true, dead: false, moons: [], token: {} };
      const sv = game.store.data.savedOdd;
      if (resume && sv) Object.assign(run, { score: sv.score, hearts: sv.hearts, used: new Set(sv.used || []), moons: sv.moons || [] });
      delete game.store.data.savedOdd; game.store.save();
      game.mode = 'odd'; game.run = run; game.setState('busy');
      document.body.classList.add('odd-on'); $('hud').hidden = false; $('bar').hidden = true; game.applySettings();
      el.innerHTML = `<div class="lt-sky"><div class="lt-stars s1"></div><div class="lt-stars s2"></div><div class="lt-stars s3"></div></div>
        <div class="od-grid" id="od-grid"></div>
        <div class="od-timer" id="od-timer"><i></i></div>
        <div class="od-ship" id="od-ship"><div class="flame"><i></i><i></i></div>${KQ.Art.ship()}</div>
        <div class="lt-over" id="od-over" hidden></div>`;
      KQ.Screens.show('odd');
      KQ.Audio.music('game');
      this.drawHud();
      KQ.Screens.announce('מצא את היוצא דופן').then(() => { if (run && !run.dead) this.round(); });
    },
    stop() {
      this.clearTimers(); document.body.classList.remove('lt-journey'); KQ.Space.skip();
      if (run) { run.dead = true; run.token = {}; cancelAnimationFrame(run.raf); }
      run = null;
    },
    close() { game.toMenu(); },
    save() {
      const r = run; if (!r || r.dead || r.hearts <= 0 || r.score <= 0 || game.state === 'over') return;
      game.store.data.savedOdd = { score: r.score, hearts: r.hearts, used: [...r.used], moons: r.moons };
      game.store.save();
    },
    leave() { this.stop(); KQ.Voice.stop(); document.body.classList.remove('odd-on'); KQ.Screens.hide('odd'); el.innerHTML = ''; },
    sync() { if (run) this.drawHud(); },
    drawHud() { game.refreshHud(); if (run) run.justLost = false; el.classList.toggle('dev', !$('dev').hidden); },
    devWin() { if (run && run.q && !run.busy) this.choose(run.q.oddEl); },

    // ------------------------------------------------------------------ a round
    async round() {
      const r = run; if (!r || r.dead) return;
      r.busy = true; game.setState('busy');
      await game.unpaused(); if (run !== r) return;   // a pause between flags: the next ones come only after it
      const q = await makeRound(); if (run !== r || !q) return;
      const grid = $('od-grid');
      await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))); if (run !== r) return;   // measure once the screen has settled
      const box = grid.getBoundingClientRect();
      const L = layout(box.width, box.height), odd = Math.floor(Math.random() * L.n);
      grid.style.setProperty('--cols', L.cols); grid.style.setProperty('--w', L.w + 'px'); grid.style.setProperty('--g', L.g + 'px');
      grid.innerHTML = Array.from({ length: L.n }, (_, i) => `<button class="od-flag" data-i="${i}" style="--d:${(Math.random() * 0.35).toFixed(2)}s"><span class="od-in"><img src="${q.base || `flags/${q.c.c}.svg`}" alt="" draggable="false"></span></button>`).join('');
      const flags = [...grid.querySelectorAll('.od-flag')];
      flags[odd].querySelector('img').src = q.url;   // the one that is a little different
      q.oddEl = flags[odd]; r.q = q;
      flags.forEach((f) => f.addEventListener('pointerdown', (e) => { e.preventDefault(); this.choose(f); }));
      grid.classList.remove('out'); grid.classList.add('in');
      KQ.Audio.play('whoosh');
      KQ.Voice.say(q.c.he);                              // the name, once – no button to hear it again
      await sleep(700); if (run !== r) return;
      await game.unpaused(); if (run !== r) return;
      r.busy = false; game.setState('asking');
      this.timer(r, q);
    },
    // 10 seconds; it stops while the game is paused or a moon is shown
    timer(r, q) {
      const bar = $('od-timer'), fill = bar.querySelector('i');
      let left = SECONDS * 1000, last = performance.now();
      bar.classList.add('on'); bar.classList.remove('low');
      const tick = (now) => {
        if (run !== r || r.q !== q || q.done) return;
        const dt = now - last; last = now;
        if (game.state === 'asking' && !document.body.classList.contains('moon-on')) left -= dt;
        fill.style.width = Math.max(0, left / (SECONDS * 10)) + '%';
        if (left < 3000 && !bar.classList.contains('low')) { bar.classList.add('low'); KQ.Audio.play('pop'); }
        if (left <= 0) return this.choose(null);
        r.raf = requestAnimationFrame(tick);
      };
      r.raf = requestAnimationFrame(tick);
    },

    async choose(f) {
      const r = run, q = r && r.q; if (!r || r.dead || r.busy || !q || q.done) return;
      q.done = true; r.busy = true; game.setState('busy'); cancelAnimationFrame(r.raf);
      $('od-timer').classList.remove('on');
      const ok = f === q.oddEl, tok = r.token, alive = () => run === r && r.token === tok && !r.dead;
      if (f) { f.classList.add(ok ? 'right' : 'wrong'); f.insertAdjacentHTML('beforeend', `<b class="od-mark">${ok ? '✓' : '✗'}</b>`); }
      if (ok) {
        KQ.Audio.play('tada');   // glitter and "ta-daa", half a second before the name
        r.score++; r.streak = (r.streak || 0) + 1; game.statWin('odd', q.c && q.c.c, r.streak);
        KQ.Ach.region(r, q.c, 'odd', 10);
        if (r.streak === 10) KQ.Ach.give('s-ostreak10'); if (r.streak === 30) KQ.Ach.give('s-ostreak30'); if (r.streak === 50) KQ.Ach.give('s-ostreak50');
        const fr = f.getBoundingClientRect(); KQ.Coins.earn(COINS, fr.left + fr.width / 2, fr.top);
      } else {
        KQ.Audio.play('buzzer'); if (navigator.vibrate) navigator.vibrate(60); r.streak = 0;
        const god = game.store.data.settings.dev && game.store.data.settings.godMode;
        if (!god) { r.hearts--; r.justLost = true; }
      }
      this.drawHud();
      if (!ok) q.oddEl.classList.add('reveal');
      /* two lines: the country's name, then "well done" / "oops".
         Right: Tom's ship comes just after the name and smashes the odd flag while "well done" is said.
         Wrong: the ship comes only after both lines. */
      await KQ.Voice.sayLater(ok ? 500 : 450, { text: q.c.he + '!' }, { cut: true }); if (!alive()) return;
      await game.unpaused(); if (!alive()) return;
      const line = KQ.Voice.say(game.fresh(ok ? 'success' : 'failure', CFG().messages[ok ? 'success' : 'failure']));
      if (ok) await Promise.all([line, this.smash(q.oddEl)]);
      else { await line; if (!alive()) return; await sleep(200); await game.unpaused(); if (!alive()) return; await this.smash(q.oddEl); }
      if (!alive()) return;
      if (r.hearts <= 0) return this.gameOver();
      if (ok && r.score % PER_PLANET === 0) { await this.reachPlanet(r.score / PER_PLANET); if (!alive()) return; }
      await KQ.Ach.flush(); if (!alive()) return;
      await game.unpaused(); if (!alive()) return;
      await this.fadeOut(); if (!alive()) return;
      this.round();
    },

    // Tom's ship comes from off the screen, crashes into the odd flag and it breaks into 6 pieces
    smash(target) {
      return new Promise((res) => {
        const s = $('od-ship'), t = target.getBoundingClientRect(), tx = t.left + t.width / 2, ty = t.top + t.height / 2;
        const W = innerWidth, H = innerHeight, side = pick(['l', 'r', 't', 'b']);
        const from = side === 'l' ? [-160, rand(0.2, 0.8) * H] : side === 'r' ? [W + 160, rand(0.2, 0.8) * H] : side === 't' ? [rand(0.1, 0.9) * W, -140] : [rand(0.1, 0.9) * W, H + 140];
        const dx = tx - from[0], dy = ty - from[1], len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
        const to = [tx + ux * (W + H), ty + uy * (W + H)];
        const ang = Math.atan2(dy, dx) * 180 / Math.PI, flip = Math.abs(ang) > 90;
        s.classList.toggle('to-left', flip);
        const rot = flip ? ang - 180 : ang;
        const place = (x, y) => { s.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${rot}deg)`; };
        s.classList.add('go'); place(...from); KQ.Audio.play('launch');
        const t0 = performance.now(), D1 = 1240, D2 = 1400; let hit = false;   // half speed
        const step = (now) => {
          if (!run) return res();
          const p = Math.min(1, (now - t0) / D1);
          if (!hit) {
            const e = p * p;                                    // speeding up into the flag
            place(from[0] + dx * e, from[1] + dy * e);
            if (p >= 1) { hit = true; this.shatter(target, ux, uy); setTimeout(res, 1100); }
          } else {
            const q2 = Math.min(1, (now - t0 - D1) / D2);
            place(tx + (to[0] - tx) * q2, ty + (to[1] - ty) * q2);
            if (q2 >= 1) { s.classList.remove('go'); return; }
          }
          requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    },
    shatter(f, ux, uy) {
      const r = f.getBoundingClientRect(), img = f.querySelector('img'), cs = img.style.cssText;
      KQ.Audio.play('boom'); KQ.FX.burst(r.left + r.width / 2, r.top + r.height / 2, '#ffd23f', 30); KQ.FX.burst(r.left + r.width / 2, r.top + r.height / 2, '#ffffff', 20);
      for (let k = 0; k < 6; k++) {
        const c = k % 3, row = Math.floor(k / 3), pw = r.width / 3, ph = r.height / 2;
        const p = document.createElement('div'); p.className = 'od-piece';
        Object.assign(p.style, { left: r.left + c * pw + 'px', top: r.top + row * ph + 'px', width: pw + 'px', height: ph + 'px' });
        p.innerHTML = `<span style="left:${-c * pw}px;top:${-row * ph}px;width:${r.width}px;height:${r.height}px"><img src="${img.src}" style="${cs}" alt=""></span>`;
        document.body.appendChild(p);
        const vx = (c - 1) * rand(90, 200) + ux * rand(120, 260), vy = (row - 0.5) * rand(120, 240) + uy * rand(120, 260) - 60;
        p.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${vx}px, ${vy}px) rotate(${rand(-260, 260)}deg) scale(.6)`, opacity: 0 }], { duration: rand(1100, 1500), easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' }).onfinish = () => p.remove();
      }
      f.classList.add('smashed');
    },
    fadeOut() {
      const g = $('od-grid'); g.classList.remove('in'); g.classList.add('out'); KQ.Audio.play('whoosh');
      return sleep(900);
    },

    async reachPlanet(n) {   // 1 = Mercury (it starts at the Sun)
      const r = run, list = CFG().milestones;
      if (n > list.length) {
        KQ.FX.fireworks(innerWidth / 2, innerHeight * 0.35); KQ.Audio.play('record');
        return this.gameOver(true);
      }
      const moon = this.moons()[n - 1], ms = Object.assign({}, list[n - 1], { moon });
      const had = game.store.hasMoon(moon.id);
      KQ.Coins.earn(KQ.SHOP.earn.milestone);
      game.store.addMoon(moon.id);
      if (!had) r.moons.push(moon);
      document.body.classList.add('lt-journey');
      game.setState('busy');
      await KQ.Space.journey(ms, had, $('moons-pill'));
      document.body.classList.remove('lt-journey');
      if (run !== r) return;
      this.drawHud();
      if (n === list.length) return this.reachPlanet(n + 1);
    },

    gameOver(finished) {
      const r = run; if (!r) return;
      r.busy = true; game.state = 'over'; cancelAnimationFrame(r.raf);
      KQ.Unlock.played('odd');
      const d = game.store.data, best = d.oddBest || 0, rec = r.score > best && r.score > 0;
      if (rec) d.oddBest = r.score;
      if (rec && best >= 5) KQ.Ach.give('s-record-odd');
      game.store.save();
      if (rec) { KQ.Audio.play('record'); KQ.FX.confetti(innerWidth / 2, innerHeight * 0.3, 100, 1.3); KQ.Voice.line('newRecord'); }
      else if (!finished) KQ.Voice.line('gameOver');
      const A = KQ.Art, o = $('od-over');
      o.innerHTML = `<div class="modal-card"><h2>${finished ? 'סיימת את כל המסע!' : r.score >= 20 ? 'איזו עין חדה!' : 'המשחק הסתיים!'}</h2>
        <div class="go-score">${A.ICON.star}<span>${r.score}</span></div>
        ${rec ? '<div class="go-line rec">שיא חדש!</div>' : `<div class="go-line">השיא שלי: ${d.oddBest || 0}</div>`}
        <div class="go-moons">${r.moons.map((m) => A.moon(m)).join('')}</div>
        <div class="modal-actions"><button class="btn play" id="od-again">${A.ICON.play}<span>שוב!</span></button>
        <button class="btn small purple" id="od-home">${A.ICON.home}<span>תפריט</span></button></div></div>`;
      o.hidden = false;
      $('od-again').onclick = () => { KQ.Audio.play('click'); this.start(); };
      $('od-home').onclick = () => { KQ.Audio.play('click'); this.close(); };
    },
    _run() { return run; },
    _an(code) { return analyse(code).then((an) => { if (!an) return null; const K = kinds(an); const r = { emblem: an.emblem && { n: an.emblem.els.length, whole: an.emblem.whole, u: an.emblem.u }, stripes: an.stripes.length, K: K.map((k) => k.t + (k.j ?? k.i ?? '')) }; an.host.remove(); return r; }); },
    // demo: the same flag thickened by a set amount (a share of the flag's height/width)
    async _demo(code, how, amt) {
      AMT = amt; const an = await analyse(code); if (!an) { AMT = 0; return null; }
      try {
        const base = await loadImg(toUrl(an.live));
        if (how === 'base') return toUrl(an.live);
        if (how === 'arm') return crossArm(base);
        if (how === 'thin') return toUrl(variant(an, { on: 'stripe', i: 0, t: 'thin', dir: 1 }));
        const fat = extraKinds(an).filter((k) => k.on === 'fat' && k.long);
        return fat.length ? toUrl(variantExtra(an, fat[0])) : null;
      } finally { AMT = 0; an.host.remove(); }
    },
    _make(code, st = 0) { return makeFor(KQ.COUNTRIES.find((c) => c.c === code), st); },
  };
  window.KQ = window.KQ || {};
  window.KQ.Odd = Odd;
})();
