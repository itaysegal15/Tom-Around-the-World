/* Geographic data in longitude/latitude (Natural Earth 50m, simplified) shared by the 3D globe,
   the flat atlas, the moon pictures and the menu globe. */
(function () {
  const PALETTE = ['#7ed957', '#ffd166', '#ff9f68', '#6ee7c8', '#b99bff', '#ff8fab', '#8fd3ff', '#c7f464', '#ffb3d9', '#f9e07f'];
  // the game has no separate "Palestine": that area is drawn as part of Israel
  KQ.COUNTRIES = KQ.COUNTRIES.filter((c) => c.c !== 'ps').map((c) => (c.nb && c.nb.includes('ps') ? Object.assign({}, c, { nb: c.nb.filter((n) => n !== 'ps') }) : c));
  (function mergeIntoIsrael() {
    const g = KQ.GEO.objects.countries.geometries, il = g.find((x) => x.properties && x.properties.c === 'il'), ps = g.filter((x) => x.properties && x.properties.c === 'ps');
    if (!il || !ps.length) return;
    const merged = topojson.mergeArcs(KQ.GEO, [il, ...ps]);
    Object.assign(il, merged, { properties: il.properties });
    ps.forEach((x) => g.splice(g.indexOf(x), 1));
  })();
  const features = topojson.feature(KQ.GEO, KQ.GEO.objects.countries).features;
  const byCode = {}, colors = {}, mains = {};
  const order = KQ.COUNTRIES.map((c) => c.c);
  features.forEach((f) => { if (f.properties.c) byCode[f.properties.c] = f; });
  order.forEach((code, i) => { colors[code] = PALETTE[(i * 7) % PALETTE.length]; });

  function mainOf(code) { // the largest single landmass of a country (for flag placement)
    if (mains[code]) return mains[code];
    const f = byCode[code];
    if (!f) return null;
    const g = f.geometry, polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
    let best = null, ba = -1;
    for (const p of polys) {
      const poly = { type: 'Polygon', coordinates: p };
      let a = d3.geoArea(poly); if (a > 2 * Math.PI) a = 4 * Math.PI - a;
      if (a > ba) { ba = a; best = poly; }
    }
    mains[code] = { type: 'Feature', properties: { c: code }, geometry: best };
    return mains[code];
  }
  function info(code) { const i = KQ.GEOINFO[code]; return i ? { lon: i[0], lat: i[1], rad: Math.max(0.15, i[2]) } : null; }

  // country under a longitude/latitude; small islands can also be picked when tapped near them
  function find(lonlat, slackDeg) {
    let best = null, bd = Infinity;
    for (const code of order) {
      const i = info(code); if (!i) continue;
      const d = d3.geoDistance(lonlat, [i.lon, i.lat]) * 180 / Math.PI;
      if (d > i.rad + 2 + (slackDeg || 0)) continue;
      const f = byCode[code];
      if (f && d <= i.rad + 1 && d3.geoContains(f, lonlat)) return code;
      if (d < bd && d < Math.max(slackDeg || 0, i.rad < 1.2 ? 1.6 : 0)) { bd = d; best = code; }
    }
    return best;
  }

  /* Where the flag should sit inside a country: the part of the main landmass's bounding box
     that actually holds land (7th–93rd percentile of land rows/columns), so every stripe lands on
     land instead of on empty ocean inside the box. Measured once per country on a small raster,
     in a projection centred on the country so countries crossing the date line work too. */
  const fracCache = {};
  function landFractions(code) {
    if (fracCache[code]) return fracCache[code];
    const main = mainOf(code);
    let fr = { x0: 0, x1: 1, y0: 0, y1: 1 };
    if (main) {
      const ct = d3.geoCentroid(main), N = 80;
      const proj = d3.geoEquirectangular().rotate([-ct[0], 0]).fitSize([N, N], main);
      const b = d3.geoPath(proj).bounds(main), bw = b[1][0] - b[0][0], bh = b[1][1] - b[0][1];
      if (bw > 0.5 && bh > 0.5) {
        const cv = document.createElement('canvas'); cv.width = N; cv.height = N;
        const cx = cv.getContext('2d'); cx.fillStyle = '#000'; cx.beginPath(); d3.geoPath(proj, cx)(main); cx.fill();
        const px = cx.getImageData(0, 0, N, N).data, rows = new Array(N).fill(0), cols = new Array(N).fill(0);
        let total = 0;
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (px[(y * N + x) * 4 + 3] > 100) { rows[y]++; cols[x]++; total++; }
        const q = (arr, p) => { let s = 0; for (let i = 0; i < arr.length; i++) { s += arr[i]; if (s >= p * total) return i; } return arr.length - 1; };
        if (total > 20) {
          const ux = (v) => Math.max(0, Math.min(1, (v - b[0][0]) / bw)), uy = (v) => Math.max(0, Math.min(1, (v - b[0][1]) / bh));
          // the land point farthest from any coast: emblems (Japan's sun, Brazil's globe) go here
          const dist = new Int16Array(N * N).fill(-1), queue = [];
          for (let i = 0; i < N * N; i++) if (px[i * 4 + 3] <= 100) { dist[i] = 0; queue.push(i); }
          for (let h = 0; h < queue.length; h++) {
            const i = queue[h], x = i % N, y = (i / N) | 0;
            for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
              if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
              const j = ny * N + nx; if (dist[j] === -1) { dist[j] = dist[i] + 1; queue.push(j); }
            }
          }
          let bi = 0; for (let i = 0; i < N * N; i++) if (dist[i] > dist[bi]) bi = i;
          fr = { x0: ux(q(cols, 0.07)), x1: ux(q(cols, 0.93) + 1), y0: uy(q(rows, 0.07)), y1: uy(q(rows, 0.93) + 1),
            px: ux((bi % N) + 0.5), py: uy(((bi / N) | 0) + 0.5) };
        }
      }
    }
    return (fracCache[code] = fr);
  }
  // main landmass bounds in a flat projection, taking the bigger side when it crosses 180°
  const boxCache = new WeakMap();
  function mainBoundsFlat(code, proj) {
    let m = boxCache.get(proj); if (!m) { m = {}; boxCache.set(proj, m); }
    if (m[code]) return m[code];
    const main = mainOf(code); if (!main) return null;
    let [[w, s], [e, n]] = d3.geoBounds(main);
    if (e < w) { if (180 - w >= e + 180) e = 180; else w = -180; }
    const a = proj([w, n]), b = proj([e, s]);
    return (m[code] = [[Math.min(a[0], b[0]), Math.min(a[1], b[1])], [Math.max(a[0], b[0]), Math.max(a[1], b[1])]]);
  }

  KQ.GeoData = { features, byCode, colors, mainOf, info, find, landFractions, mainBoundsFlat, PALETTE };
})();
