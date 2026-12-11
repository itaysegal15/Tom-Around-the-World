// Builds the game's geography data from Natural Earth (world-atlas 50m) + flag-icons + Hebrew names.
// Output: <out>/js/data/world.js and <out>/flags/*.svg
const fs = require('fs');
const path = require('path');
const d3 = require('d3-geo');
const topojson = require('topojson-client');
const iso = require('i18n-iso-countries');
iso.registerLocale(require('i18n-iso-countries/langs/he.json'));

const OUT = process.argv[2];
const tsimp = require('topojson-simplify');
const topo0 = require('world-atlas/countries-50m.json');
const pre = tsimp.presimplify(topo0);
const topo = tsimp.simplify(pre, tsimp.quantile(pre, 0.45));

// 193 UN members + Vatican. Optional extras (Kosovo, Taiwan, Palestine) can be enabled in config.js.
const UN = 'af al dz ad ao ag ar am au at az bs bh bd bb by be bz bj bt bo ba bw br bn bg bf bi cv kh cm ca cf td cl cn co km cg cd cr ci hr cu cy cz dk dj dm do ec eg sv gq er ee sz et fj fi fr ga gm ge de gh gr gd gt gn gw gy ht hn hu is in id ir iq ie il it jm jp jo kz ke ki kw kg la lv lb ls lr ly li lt lu mg mw my mv ml mt mh mr mu mx fm md mc mn me ma mz mm na nr np nl nz ni ne ng kp mk no om pk pw pa pg py pe ph pl pt qa ro ru rw kn lc vc ws sm st sa sn rs sc sl sg sk si sb so za kr ss es lk sd sr se ch sy tj tz th tl tg to tt tn tr tm tv ug ua ae gb us uy uz vu ve vn ye zm zw va'.split(' ');
const EXTRA = ['xk', 'tw', 'ps'];

const REGION = {
  africa: 'dz ao bj bw bf bi cv cm cf td km cg cd ci dj eg gq er sz et ga gm gh gn gw ke ls lr ly mg mw ml mr mu ma mz na ne ng rw st sn sc sl so za ss sd tz tg tn ug zm zw',
  europe: 'al ad at by be ba bg hr cy cz dk ee fi fr de gr hu is ie it lv li lt lu mt md mc me nl mk no pl pt ro ru sm rs sk si es se ch ua gb va xk',
  asia: 'af am az bh bd bt bn kh cn ge in id ir iq il jp jo kz kw kg la lb my mv mn mm np kp om pk ph qa sa sg kr lk sy tj th tl tr tm ae uz vn ye tw ps',
  namerica: 'ag bs bb bz ca cr cu dm do sv gd gt ht hn jm mx ni pa kn lc vc tt us',
  samerica: 'ar bo br cl co ec gy py pe sr uy ve',
  oceania: 'au fj ki mh fm nr nz pw pg ws sb to tv vu',
};
const regionOf = {};
for (const [r, list] of Object.entries(REGION)) for (const c of list.split(' ')) regionOf[c] = r;

// Familiar countries come early in a run; tiny ones are hard + count toward a secret moon.
const FAMOUS = new Set('us ca mx br ar cl co pe gb fr de it es pt nl be ch at se no fi dk is ie pl gr tr ru ua cn jp kr in pk id th vn ph au nz za eg ng ke ma sa ae il ir iq cu jm cz hu ro ve uy et dz sg'.split(' '));
const TINY = new Set('ad li mc sm va mt sg bh mv mu sc km st cv ag bb dm gd kn lc vc nr tv pw mh fm ki to ws lu tt bn'.split(' '));

const HE_OVERRIDE = {
  cg: 'קונגו', cd: 'קונגו הדמוקרטית', sz: 'אסוואטיני', mm: 'מיאנמר', gb: 'בריטניה',
  ae: 'איחוד האמירויות', cf: 'מרכז אפריקה', tl: 'מזרח טימור', bs: 'בהאמה', mv: 'המלדיביים',
  sc: 'סיישל', do: 'הרפובליקה הדומיניקנית', vc: 'סנט וינסנט', kp: 'צפון קוריאה', kr: 'דרום קוריאה',
  va: 'הוותיקן', xk: 'קוסובו', tw: 'טאיוואן', ps: 'פלסטין', gq: 'גינאה המשוונית', fm: 'מיקרונזיה',
  ba: 'בוסניה והרצגובינה', st: 'סאו טומה ופרינסיפה', mk: 'מקדוניה הצפונית', ag: 'אנטיגואה וברבודה',
};

// Fallback coordinates for countries the 50m map has no polygon for.
const POINT = { tv: [179.2, -8.5], xk: [20.9, 42.6] };

const W = 4000;
const projection = d3.geoNaturalEarth1().fitWidth(W, { type: 'Sphere' });
const pathGen = d3.geoPath(projection);
const H = Math.ceil(pathGen.bounds({ type: 'Sphere' })[1][1]);
const r1 = (n) => Math.round(n * 10) / 10;
// compact path: round coordinates
const compact = (d) => (d || '').replace(/-?\d+\.?\d*(e-?\d+)?/g, (m) => String(r1(+m)));

const geoms = topo.objects.countries.geometries;
const neighborsIdx = topojson.neighbors(geoms.map((g) => g));
const fc = topojson.feature(topo, topo.objects.countries).features;

const numToA2 = (id) => (id ? (iso.numericToAlpha2(id) || '').toLowerCase() : '');
const nameToA2 = { Kosovo: 'xk' };
const a2s = geoms.map((g) => numToA2(g.id) || nameToA2[g.properties.name] || '');

const POOL = new Set([...UN, ...EXTRA]);
const countries = [];
const bg = [];
const featByA2 = {};
// Some ISO codes cover several features (Australia + Ashmore & Cartier Is.): keep the biggest one.
fc.forEach((f, i) => {
  const a = a2s[i]; if (!a) return;
  const area = pathGen.area(f);
  if (!featByA2[a] || area > featByA2[a].area) featByA2[a] = { f, i, area };
});

function mainPolygon(f) {
  if (f.geometry.type === 'Polygon') return f;
  let best = null, bestA = -1;
  for (const coords of f.geometry.coordinates) {
    const p = { type: 'Feature', geometry: { type: 'Polygon', coordinates: coords } };
    const a = pathGen.area(p); // planar area: immune to ring-winding glitches
    if (a > bestA) { bestA = a; best = p; }
  }
  return best;
}

// Largest single projected ring of a path (handles islands and polygons cut at the date line).
function largestRing(d) {
  let best = null;
  for (const sub of d.split('M').filter(Boolean)) {
    const nums = sub.replace(/Z/g, '').split(/[L,]/).map(Number);
    const pts = []; for (let i = 0; i + 1 < nums.length; i += 2) pts.push([nums[i], nums[i + 1]]);
    if (pts.length < 3) continue;
    let a = 0, cx = 0, cy = 0;
    for (let i = 0; i < pts.length; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length], k = x0 * y1 - x1 * y0;
      a += k; cx += (x0 + x1) * k; cy += (y0 + y1) * k;
    }
    a /= 2;
    if (!best || Math.abs(a) > best.a) {
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      best = { a: Math.abs(a), cx: a ? cx / (6 * a) : xs[0], cy: a ? cy / (6 * a) : ys[0], bb: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
    }
  }
  return best;
}

fc.forEach((f, i) => {
  const a2 = a2s[i];
  if (!POOL.has(a2)) bg.push(compact(pathGen(f)));
});

for (const a2 of [...UN, ...EXTRA]) {
  const fl = path.join(__dirname, '../node_modules/flag-icons/flags/4x3', a2 + '.svg');
  if (!fs.existsSync(fl)) throw new Error('no flag ' + a2);
  const he = HE_OVERRIDE[a2] || iso.getName(a2.toUpperCase(), 'he');
  if (!he) throw new Error('no he name ' + a2);
  const rec = { c: a2, he, r: regionOf[a2], t: FAMOUS.has(a2) ? 1 : TINY.has(a2) ? 3 : 2, x: EXTRA.includes(a2) ? 1 : 0 };
  if (!rec.r) throw new Error('no region ' + a2);
  const ft = featByA2[a2];
  if (ft) {
    rec.d = compact(pathGen(ft.f));
    const main = largestRing(pathGen(ft.f));
    rec.cx = r1(main.cx); rec.cy = r1(main.cy);
    rec.bb = main.bb.map(r1);
    rec.area = Math.round(pathGen.area(ft.f));
    rec.nb = neighborsIdx[ft.i].map((j) => a2s[j]).filter((x) => POOL.has(x));
  } else {
    const p = projection(POINT[a2]);
    rec.cx = r1(p[0]); rec.cy = r1(p[1]);
    rec.bb = [rec.cx - 2, rec.cy - 2, rec.cx + 2, rec.cy + 2];
    rec.area = 0; rec.nb = []; rec.d = '';
  }
  countries.push(rec);
  fs.mkdirSync(path.join(OUT, 'flags'), { recursive: true });
  fs.copyFileSync(fl, path.join(OUT, 'flags', a2 + '.svg'));
}

const graticule = compact(pathGen(d3.geoGraticule().step([20, 20])()));
const sphere = compact(pathGen({ type: 'Sphere' }));

fs.mkdirSync(path.join(OUT, 'js/data'), { recursive: true });
const js = `// AUTO-GENERATED by tools/build-data.js — Natural Earth 50m via world-atlas, NaturalEarth1 projection.\n` +
  `window.KQ = window.KQ || {};\nKQ.WORLD = ${JSON.stringify({ w: W, h: H })};\n` +
  `KQ.COUNTRIES = ${JSON.stringify(countries.map(({ d, ...rest }) => rest))};\n`;
fs.writeFileSync(path.join(OUT, 'js/data/world.js'), js);
console.log('countries', countries.length, 'bg', bg.length, 'size', (js.length / 1024 | 0) + 'KB', 'H', H);
