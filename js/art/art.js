/* All original vector artwork: spaceship, planets, Power Moons, characters, icons.
   Every function returns an SVG string. Ids are made unique per call so many copies can coexist. */
(function () {
  let uid = 0;
  const U = (p) => p + '_' + (++uid);

  // ---------------------------------------------------------------- icons
  const ICON = {
    heart: '<svg viewBox="0 0 32 30"><path d="M16 28 C6 20 1 14 1 8.5 C1 4 4.5 1 8.6 1 C11.8 1 14.3 3 16 5.6 C17.7 3 20.2 1 23.4 1 C27.5 1 31 4 31 8.5 C31 14 26 20 16 28Z" fill="#ff3d6e" stroke="#8a0f33" stroke-width="2"/><path d="M7 6 C9 4.5 11 5 12 6.5" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".8"/></svg>',
    heartEmpty: '<svg viewBox="0 0 32 30"><path d="M16 28 C6 20 1 14 1 8.5 C1 4 4.5 1 8.6 1 C11.8 1 14.3 3 16 5.6 C17.7 3 20.2 1 23.4 1 C27.5 1 31 4 31 8.5 C31 14 26 20 16 28Z" fill="#2a2f66" stroke="#5c6499" stroke-width="2" stroke-dasharray="3 2"/></svg>',
    star: '<svg viewBox="0 0 32 32"><path d="M16 1.5 20.2 11 30.5 11.9 22.7 18.6 25.1 28.7 16 23.4 6.9 28.7 9.3 18.6 1.5 11.9 11.8 11Z" fill="#ffd23f" stroke="#a86b00" stroke-width="2" stroke-linejoin="round"/><path d="M12 12 15 7" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/></svg>',
    speaker: '<svg viewBox="0 0 48 48"><path d="M6 18h8l11-9v30l-11-9H6z" fill="#fff"/><path d="M31 16c3 2.4 4.5 5 4.5 8s-1.5 5.6-4.5 8M36 10c5 4 7.5 8.6 7.5 14S41 34 36 38" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/></svg>',
    note: '<svg viewBox="0 0 32 32"><path d="M12 24V6l15-3v17" stroke="#fff" stroke-width="3" fill="none" stroke-linejoin="round"/><circle cx="8.5" cy="24.5" r="4.5" fill="#fff"/><circle cx="23.5" cy="20.5" r="4.5" fill="#fff"/></svg>',
    sfx: '<svg viewBox="0 0 32 32"><path d="M3 12h6l8-7v22l-8-7H3z" fill="#fff"/><path d="M22 11c2 1.6 3 3.2 3 5s-1 3.4-3 5" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/></svg>',
    off: '<svg viewBox="0 0 32 32"><path d="M4 4 28 28" stroke="#ff4d6d" stroke-width="4" stroke-linecap="round"/></svg>',
    gear: '<svg viewBox="0 0 32 32"><path fill="#fff" d="M13.5 2h5l.8 3.6 2.6 1.1 3.1-2 3.5 3.5-2 3.1 1.1 2.6 3.6.8v5l-3.6.8-1.1 2.6 2 3.1-3.5 3.5-3.1-2-2.6 1.1-.8 3.6h-5l-.8-3.6-2.6-1.1-3.1 2-3.5-3.5 2-3.1-1.1-2.6L2 18.5v-5l3.6-.8 1.1-2.6-2-3.1 3.5-3.5 3.1 2 2.6-1.1z"/><circle cx="16" cy="16" r="5" fill="#3b4bd8"/></svg>',
    pause: '<svg viewBox="0 0 32 32"><rect x="7" y="5" width="6" height="22" rx="2" fill="#fff"/><rect x="19" y="5" width="6" height="22" rx="2" fill="#fff"/></svg>',
    home: '<svg viewBox="0 0 32 32"><path d="M4 15 16 4l12 11v13H20v-8h-8v8H4z" fill="#fff"/></svg>',
    play: '<svg viewBox="0 0 32 32"><path d="M9 5v22l19-11z" fill="#fff"/></svg>',
    back: '<svg viewBox="0 0 32 32"><path d="M12 6l10 10-10 10" stroke="#fff" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    trophy: '<svg viewBox="0 0 48 48"><path d="M14 6h20v10c0 7-4.5 12-10 12S14 23 14 16z" fill="#ffd23f" stroke="#a86b00" stroke-width="2.5"/><path d="M14 10H6c0 7 4 10 9 10M34 10h8c0 7-4 10-9 10" stroke="#ffd23f" stroke-width="3.5" fill="none"/><rect x="20" y="28" width="8" height="8" fill="#e0a800"/><rect x="13" y="36" width="22" height="7" rx="2" fill="#7b4cff"/><path d="M19 10l2 6" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg>',
    full: '<svg viewBox="0 0 32 32"><path d="M4 12V4h8M28 12V4h-8M4 20v8h8M28 20v8h-8" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round"/></svg>',
    target: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="14" fill="none" stroke="#fff" stroke-width="4.5"/><circle cx="24" cy="24" r="5.5" fill="#ffd23f"/><path d="M24 2v10M24 36v10M2 24h10M36 24h10" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/></svg>',
    palette: '<svg viewBox="0 0 48 48"><path d="M24 4C12 4 4 13 4 23c0 9 7 15 14 15 4 0 4-3 3-5s0-5 4-5h6c7 0 13-5 13-12C44 9 35 4 24 4Z" fill="#fff4d6" stroke="#1b2466" stroke-width="3"/><circle cx="14" cy="22" r="4" fill="#ff5fa2"/><circle cx="20" cy="13" r="4" fill="#ffd23f"/><circle cx="30" cy="12" r="4" fill="#38e1ff"/><circle cx="36" cy="20" r="4" fill="#7ed957"/></svg>',
    flag: '<svg viewBox="0 0 48 48"><path d="M10 4v40" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M12 6h26l-6 9 6 9H12Z" fill="#ff5a5f" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/><path d="M12 15h22" stroke="#fff" stroke-width="3"/></svg>',
    globe: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="19" fill="#2f8df0" stroke="#fff" stroke-width="3"/><path d="M11 17c5-1 7 4 12 2s4-8 10-6M9 30c6 0 8 5 14 3s7-6 15-4" stroke="#7ed957" stroke-width="5" fill="none" stroke-linecap="round"/></svg>',
    map: '<svg viewBox="0 0 48 48"><path d="M4 10l13-5 14 5 13-5v33l-13 5-14-5-13 5Z" fill="#fff4d6" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M17 5v33M31 10v33" stroke="#1b2466" stroke-width="2" opacity=".5"/><path d="M8 18c4-2 6 2 9 0M33 26c3-2 5 1 8-1" stroke="#39b55a" stroke-width="4" stroke-linecap="round"/></svg>',
    search: '<svg viewBox="0 0 48 48"><circle cx="20" cy="20" r="13" fill="none" stroke="#fff" stroke-width="5"/><path d="M30 30l12 12" stroke="#fff" stroke-width="6" stroke-linecap="round"/></svg>',
    dice: '<svg viewBox="0 0 48 48"><rect x="6" y="6" width="36" height="36" rx="9" fill="#fff" stroke="#1b2466" stroke-width="3"/><circle cx="16" cy="16" r="4" fill="#ff5fa2"/><circle cx="32" cy="16" r="4" fill="#38e1ff"/><circle cx="24" cy="24" r="4" fill="#ffd23f"/><circle cx="16" cy="32" r="4" fill="#7ed957"/><circle cx="32" cy="32" r="4" fill="#b388ff"/></svg>',
    passport: '<svg viewBox="0 0 48 48"><rect x="8" y="4" width="32" height="40" rx="5" fill="#1f4fb0" stroke="#fff" stroke-width="3"/><circle cx="24" cy="21" r="8" fill="none" stroke="#ffd23f" stroke-width="2.5"/><path d="M16 21h16M24 13c-4 4-4 12 0 16M24 13c4 4 4 12 0 16" stroke="#ffd23f" stroke-width="1.8" fill="none"/><path d="M16 35h16" stroke="#ffd23f" stroke-width="3" stroke-linecap="round"/></svg>',
    close: '<svg viewBox="0 0 32 32"><path d="M8 8l16 16M24 8 8 24" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/></svg>',
    capital: '<svg viewBox="0 0 48 48"><path d="M6 18 24 6l18 12Z" fill="#ffd23f" stroke="#1b2466" stroke-width="2.5" stroke-linejoin="round"/><path d="M10 20v16M19 20v16M29 20v16M38 20v16" stroke="#fff4d6" stroke-width="5"/><rect x="5" y="36" width="38" height="6" rx="2" fill="#ffd23f" stroke="#1b2466" stroke-width="2.5"/></svg>',
    speech: '<svg viewBox="0 0 48 48"><path d="M6 10c0-3 3-6 6-6h24c3 0 6 3 6 6v16c0 3-3 6-6 6H20l-10 9v-9c-2 0-4-3-4-6Z" fill="#7fd8ff" stroke="#1b2466" stroke-width="2.5" stroke-linejoin="round"/><circle cx="16" cy="18" r="2.8" fill="#1b2466"/><circle cx="24" cy="18" r="2.8" fill="#1b2466"/><circle cx="32" cy="18" r="2.8" fill="#1b2466"/></svg>',
    continent: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="19" fill="#2f8df0" stroke="#1b2466" stroke-width="2.5"/><path d="M12 14c6 0 8 6 4 10s2 10 6 12M30 8c-2 6 6 6 4 12s6 6 8 4" stroke="#7ed957" stroke-width="6" fill="none" stroke-linecap="round"/></svg>',
    lock: '<svg viewBox="0 0 48 48"><path d="M15 21v-6a9 9 0 0 1 18 0v6" fill="none" stroke="#e8ecff" stroke-width="5" stroke-linecap="round"/><rect x="9" y="20" width="30" height="23" rx="6" fill="#ffd23f" stroke="#7a5200" stroke-width="2.5"/><circle cx="24" cy="30" r="3.4" fill="#7a5200"/><path d="M24 31v6" stroke="#7a5200" stroke-width="3" stroke-linecap="round"/></svg>',
    rocket: '<svg viewBox="0 0 64 64"><path d="M40 6c10 2 16 8 18 18L36 46 18 28Z" fill="#fff" stroke="#1b2466" stroke-width="3" stroke-linejoin="round"/><circle cx="42" cy="22" r="6" fill="#38e1ff" stroke="#1b2466" stroke-width="3"/><path d="M18 28 8 30 4 40 16 38ZM36 46 34 56 24 60 26 48Z" fill="#ff5a5f" stroke="#1b2466" stroke-width="3" stroke-linejoin="round"/><path d="M20 44c-6 2-10 8-12 14 6-2 12-6 14-12" fill="#ffd23f" stroke="#ff9d00" stroke-width="2"/></svg>',
    skip: '<svg viewBox="0 0 32 32"><path d="M18 6 6 16l12 10zM28 6 16 16l12 10z" fill="#fff"/></svg>',
  };

  // ---------------------------------------------------------------- spaceship
  // In-game spaceship: the parent's own picture when config.player.shipImage is set, otherwise the built-in art.
  function ship(opts = {}) {
    const img = window.KOBI_CONFIG && KOBI_CONFIG.player.shipImage;
    if (img && !opts.builtin) return `<img class="ship-svg ship-img" src="${KQ.ShipPaint ? KQ.ShipPaint.src('ship') : img}" alt="" draggable="false">`;
    return shipSvg(opts);
  }
  function shipSvg(opts = {}) {
    const b = U('sb'), g = U('sg'), f = U('sf'), gold = opts.gold;
    return `<svg class="ship-svg" viewBox="0 0 124 76" xmlns="http://www.w3.org/2000/svg">
<defs>
<linearGradient id="${b}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${gold ? '#fff6c2' : '#ffffff'}"/><stop offset=".55" stop-color="${gold ? '#ffd23f' : '#dfe6ff'}"/><stop offset="1" stop-color="${gold ? '#d39200' : '#9aa9e6'}"/></linearGradient>
<radialGradient id="${g}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#e9fdff"/><stop offset=".5" stop-color="#5fd8ff"/><stop offset="1" stop-color="#1767d8"/></radialGradient>
<linearGradient id="${f}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7a59"/><stop offset="1" stop-color="#d81f5a"/></linearGradient>
</defs>
<path d="M40 24 24 5Q19 0 26 1.5L56 20Z" fill="url(#${f})" stroke="#1b2466" stroke-width="2.5" stroke-linejoin="round"/>
<path d="M40 52 24 71Q19 76 26 74.5L56 56Z" fill="url(#${f})" stroke="#1b2466" stroke-width="2.5" stroke-linejoin="round"/>
<rect x="11" y="28" width="16" height="20" rx="5" fill="#4a57b8" stroke="#1b2466" stroke-width="2.5"/>
<path d="M22 38C22 22 48 15 74 17 98 19 117 29 120 38 117 47 98 57 74 59 48 61 22 54 22 38Z" fill="url(#${b})" stroke="#1b2466" stroke-width="2.8"/>
<path d="M30 46C46 52 80 54 108 44" stroke="#ff5470" stroke-width="5" fill="none" stroke-linecap="round"/>
<path d="M107 28Q122 38 107 48Q112 38 107 28Z" fill="#ffcc33" stroke="#1b2466" stroke-width="2"/>
<ellipse cx="76" cy="34" rx="17" ry="12.5" fill="url(#${g})" stroke="#1b2466" stroke-width="2.8"/>
<ellipse cx="70" cy="29" rx="6" ry="3" fill="#fff" opacity=".85" transform="rotate(-18 70 29)"/>
<path d="M44 31l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7z" fill="#ffd23f" stroke="#a86b00" stroke-width="1.2"/>
<path d="M36 24Q52 19 64 19" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".9"/>
</svg>`;
  }

  // a little shop with a striped awning, and a crescent moon (menu buttons)
  ICON.shop = '<svg viewBox="0 0 48 48" class="ico-shop"><path d="M8 20h32v20a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3z" fill="#fff" stroke="#1b2466" stroke-width="3" stroke-linejoin="round"/><rect x="19" y="28" width="10" height="15" rx="2" fill="#ff5f8a" stroke="#1b2466" stroke-width="2.5"/><path d="M6 12h36l3 9a5 5 0 0 1-9 2 5 5 0 0 1-9 0 5 5 0 0 1-9 0 5 5 0 0 1-9 0 5 5 0 0 1-9-2z" fill="#ff5f8a" stroke="#1b2466" stroke-width="3" stroke-linejoin="round"/><path d="M15 12l-2 11M24 12v11M33 12l2 11" stroke="#fff" stroke-width="4"/><path d="M8 6h32l2 6H6z" fill="#ffd23f" stroke="#1b2466" stroke-width="3" stroke-linejoin="round"/></svg>';
  // a little rocket carrying Hebrew letters (the letters game)
  ICON.letters = '<svg viewBox="0 0 48 48" class="ico-letters"><text x="9" y="17" font-size="15" font-weight="900" fill="#fff" stroke="#1b2466" stroke-width="1.2" font-family="Arial">א</text><text x="31" y="15" font-size="13" font-weight="900" fill="#ffd23f" stroke="#1b2466" stroke-width="1.2" font-family="Arial">ב</text><g transform="rotate(-35 24 30)"><path d="M24 14c6 4 8 11 8 18H16c0-7 2-14 8-18z" fill="#fff" stroke="#1b2466" stroke-width="2.5" stroke-linejoin="round"/><circle cx="24" cy="24" r="3.5" fill="#38e1ff" stroke="#1b2466" stroke-width="2"/><path d="M16 30l-5 6 6-1M32 30l5 6-6-1" fill="#ff5f8a" stroke="#1b2466" stroke-width="2" stroke-linejoin="round"/><path d="M20 33q4 9 8 0" fill="#ffb627" stroke="#1b2466" stroke-width="2"/></g></svg>';
  ICON.moon = '<svg viewBox="0 0 48 48" class="ico-moon"><path d="M30 5a20 20 0 1 0 13 30A16 16 0 0 1 30 5z" fill="#ffd23f" stroke="#7a4a00" stroke-width="3" stroke-linejoin="round"/><circle cx="17" cy="22" r="3.5" fill="#e8a800"/><circle cx="24" cy="33" r="2.5" fill="#e8a800"/><circle cx="14" cy="32" r="2" fill="#e8a800"/><path d="M40 8l1.4 3 3 1.4-3 1.4-1.4 3-1.4-3-3-1.4 3-1.4z" fill="#fff"/></svg>';

  // ---------------------------------------------------------------- planets
  const P = {
    mercury: { a: '#d9d3cb', b: '#8c857d', c: '#6b645d' },
    venus: { a: '#fff1c4', b: '#f0b85a', c: '#c9822b' },
    mars: { a: '#ff9b6a', b: '#d4532c', c: '#8f2a14' },
    jupiter: { a: '#f7e3c2', b: '#d99a6c', c: '#a85a35' },
    saturn: { a: '#fff0bf', b: '#eec777', c: '#b98a3a' },
    uranus: { a: '#d7ffff', b: '#7fe3ee', c: '#2aa6bd' },
    neptune: { a: '#8fc1ff', b: '#3d6af0', c: '#1a2b9e' },
    pluto: { a: '#f6e0c6', b: '#c79a75', c: '#7d5a40' },
    earth: { a: '#9be7ff', b: '#2f8df0', c: '#0d3c9e' },
    haumea: { a: '#ffffff', b: '#dfe8f7', c: '#8f9fc4' },   // icy white, egg-shaped
    makemake: { a: '#ffd2b0', b: '#d9774c', c: '#8a3a20' }, // reddish-brown
    eris: { a: '#ffffff', b: '#d9d4ee', c: '#8a84b0' },     // pale and frosty
  };
  function planet(id) {
    const p = P[id] || P.mercury;
    const base = U('pb'), shade = U('ps'), clip = U('pc'), glow = U('pg'), ring = U('pr');
    const W = id === 'saturn' ? 340 : 220, cx = W / 2, cy = 110, r = 80;
    let details = '';
    if (id === 'mercury') {
      details = [[-30, -20, 14], [25, 10, 18], [-10, 35, 10], [30, -35, 9], [-45, 20, 8], [5, -5, 6]].map(([x, y, s]) =>
        `<circle cx="${cx + x}" cy="${cy + y}" r="${s}" fill="${p.c}" opacity=".55"/><circle cx="${cx + x - s * 0.2}" cy="${cy + y - s * 0.2}" r="${s * 0.75}" fill="${p.b}" opacity=".6"/>`).join('');
    } else if (id === 'venus') {
      details = [-40, -15, 10, 35].map((y, i) => `<path d="M${cx - 90} ${cy + y} Q${cx - 30} ${cy + y - 18 + i * 6} ${cx} ${cy + y} T${cx + 90} ${cy + y}" stroke="#fff6dc" stroke-width="${10 - i}" fill="none" opacity=".45"/>`).join('');
    } else if (id === 'mars') {
      details = `<ellipse cx="${cx}" cy="${cy - 72}" rx="34" ry="12" fill="#fff" opacity=".9"/>
        <path d="M${cx - 50} ${cy + 5}q20-25 45-8t40 5" stroke="${p.c}" stroke-width="16" fill="none" opacity=".5" stroke-linecap="round"/>
        <circle cx="${cx + 30}" cy="${cy + 35}" r="12" fill="${p.c}" opacity=".45"/>`;
    } else if (id === 'jupiter') {
      const bands = ['#f7e8cf', '#d99a6c', '#f4d9b0', '#c57a4f', '#f7e8cf', '#e9c493', '#b86d45', '#f4d9b0', '#d99a6c'];
      details = bands.map((c, i) => `<rect x="${cx - r}" y="${cy - r + i * (2 * r / bands.length)}" width="${2 * r}" height="${2 * r / bands.length + 1}" fill="${c}"/>`).join('') +
        `<ellipse cx="${cx + 28}" cy="${cy + 24}" rx="20" ry="11" fill="#c9472b" stroke="#f7d0b0" stroke-width="3"/>`;
    } else if (id === 'saturn') {
      const bands = ['#fff3cf', '#eec777', '#f7dca0', '#e0b061', '#fbe7b4', '#d9a24f', '#f7dca0'];
      details = bands.map((c, i) => `<rect x="${cx - r}" y="${cy - r + i * (2 * r / bands.length)}" width="${2 * r}" height="${2 * r / bands.length + 1}" fill="${c}"/>`).join('');
    } else if (id === 'uranus') {
      details = `<rect x="${cx - r}" y="${cy - 10}" width="${2 * r}" height="14" fill="#bdfbff" opacity=".4"/>`;
    } else if (id === 'neptune') {
      details = `<path d="M${cx - 80} ${cy - 25}h160M${cx - 80} ${cy + 20}h160" stroke="#9fd0ff" stroke-width="7" opacity=".35"/>
        <ellipse cx="${cx - 22}" cy="${cy + 2}" rx="18" ry="10" fill="#14207a" opacity=".7"/><path d="M${cx - 10} ${cy - 8}q12-6 22 0" stroke="#fff" stroke-width="4" fill="none" opacity=".7"/>`;
    } else if (id === 'earth') {
      details = `<path d="M${cx - 60} ${cy - 30}q20-25 45-10t20 25q-10 20-35 15t-30-30Z" fill="#5fd068"/><path d="M${cx + 10} ${cy + 5}q25-10 40 10t-5 40q-20 5-30-15t-5-35Z" fill="#4cc27a"/>
        <path d="M${cx - 30} ${cy + 35}q15-5 25 10t-10 20q-15-5-15-30Z" fill="#8ee05a"/><ellipse cx="${cx}" cy="${cy - 74}" rx="30" ry="8" fill="#fff" opacity=".85"/>
        <path d="M${cx - 70} ${cy + 10}q40-10 80 0M${cx - 20} ${cy - 50}q40-8 70 4" stroke="#fff" stroke-width="6" fill="none" opacity=".5" stroke-linecap="round"/>`;
    } else if (id === 'haumea') {
      details = `<ellipse cx="${cx + 22}" cy="${cy + 10}" rx="22" ry="16" fill="#c94a4a" opacity=".55"/>
        <path d="M${cx - 70} ${cy - 20}q40-12 90 0M${cx - 60} ${cy + 30}q50 10 100-4" stroke="#fff" stroke-width="6" fill="none" opacity=".6" stroke-linecap="round"/>`;
    } else if (id === 'makemake') {
      details = [[-30, -25, 16], [28, 18, 20], [-12, 40, 11], [40, -30, 9]].map(([x, y, s]) =>
        `<circle cx="${cx + x}" cy="${cy + y}" r="${s}" fill="${p.c}" opacity=".45"/>`).join('') +
        `<ellipse cx="${cx - 5}" cy="${cy - 60}" rx="40" ry="12" fill="#fff0e4" opacity=".6"/>`;
    } else if (id === 'eris') {
      details = [[-35, -10, 12], [20, 30, 15], [30, -35, 8], [-10, 45, 7]].map(([x, y, s]) =>
        `<circle cx="${cx + x}" cy="${cy + y}" r="${s}" fill="${p.c}" opacity=".35"/>`).join('') +
        `<path d="M${cx - 60} ${cy + 5}q30-15 60 0t60 0" stroke="#fff" stroke-width="7" fill="none" opacity=".7" stroke-linecap="round"/>`;
    } else if (id === 'pluto') {
      details = `<path d="M${cx + 10} ${cy + 55} C${cx - 40} ${cy + 20} ${cx - 45} ${cy - 15} ${cx - 20} ${cy - 22} C${cx - 5} ${cy - 26} ${cx + 5} ${cy - 15} ${cx + 10} ${cy - 5} C${cx + 15} ${cy - 15} ${cx + 25} ${cy - 26} ${cx + 40} ${cy - 22} C${cx + 65} ${cy - 15} ${cx + 60} ${cy + 20} ${cx + 10} ${cy + 55}Z" fill="#fff6ea" opacity=".9"/>
        <circle cx="${cx - 45}" cy="${cy + 40}" r="9" fill="${p.c}" opacity=".5"/>`;
    }
    const ringBack = id === 'saturn' || id === 'uranus';
    const ringEl = (half) => {
      if (id === 'saturn') {
        const clipR = U('rc');
        const y0 = half === 'back' ? cy - 200 : cy;
        return `<clipPath id="${clipR}"><rect x="0" y="${y0}" width="${W}" height="200"/></clipPath>
          <g clip-path="url(#${clipR})" transform="rotate(-14 ${cx} ${cy})">
            <ellipse cx="${cx}" cy="${cy}" rx="158" ry="40" fill="none" stroke="#c99b50" stroke-width="10" opacity=".85"/>
            <ellipse cx="${cx}" cy="${cy}" rx="142" ry="35" fill="none" stroke="url(#${ring})" stroke-width="18"/>
            <ellipse cx="${cx}" cy="${cy}" rx="122" ry="29" fill="none" stroke="#fff2c8" stroke-width="9" opacity=".95"/>
            <ellipse cx="${cx}" cy="${cy}" rx="109" ry="25" fill="none" stroke="#d6a95c" stroke-width="5" opacity=".7"/>
          </g>`;
      }
      if (id === 'uranus') {
        const clipR = U('rc');
        const x0 = half === 'back' ? cx - 200 : cx;
        return `<clipPath id="${clipR}"><rect x="${x0}" y="0" width="200" height="220"/></clipPath>
          <g clip-path="url(#${clipR})" transform="rotate(8 ${cx} ${cy})"><ellipse cx="${cx}" cy="${cy}" rx="22" ry="104" fill="none" stroke="#e6ffff" stroke-width="4" opacity=".7"/></g>`;
      }
      return '';
    };
    return `<svg class="planet-svg planet-${id}" viewBox="0 0 ${W} 220" xmlns="http://www.w3.org/2000/svg">
<defs>
<radialGradient id="${base}" cx=".38" cy=".35" r=".75"><stop offset="0" stop-color="${p.a}"/><stop offset=".6" stop-color="${p.b}"/><stop offset="1" stop-color="${p.c}"/></radialGradient>
<radialGradient id="${shade}" cx=".32" cy=".3" r=".85"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#05062a" stop-opacity=".7"/></radialGradient>
<radialGradient id="${glow}" cx=".5" cy=".5" r=".5"><stop offset=".55" stop-color="${p.b}" stop-opacity=".55"/><stop offset="1" stop-color="${p.b}" stop-opacity="0"/></radialGradient>
<linearGradient id="${ring}" x1="0" x2="1"><stop offset="0" stop-color="#f7d58b"/><stop offset=".5" stop-color="#fff7dd"/><stop offset="1" stop-color="#e3b462"/></linearGradient>
<clipPath id="${clip}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>
</defs>
<circle cx="${cx}" cy="${cy}" r="${r * 1.32}" fill="url(#${glow})"/>
${ringBack ? ringEl('back') : ''}${id === 'haumea' ? `<g transform="translate(${cx} ${cy}) scale(1.25 .78) translate(${-cx} ${-cy})">` : '<g>'}
<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${base})"/>
<g clip-path="url(#${clip})">${details}</g>
<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${shade})"/>
<path d="M${cx - 52} ${cy - 50} A${r - 12} ${r - 12} 0 0 1 ${cx - 5} ${cy - r + 14}" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".45"/>
</g>${ringBack ? ringEl('front') : ''}
</svg>`;
  }

  function sun() {
    const g = U('sun'), h = U('sh');
    return `<svg class="planet-svg planet-sun" viewBox="0 0 220 220"><defs>
      <radialGradient id="${g}" cx=".4" cy=".38" r=".7"><stop offset="0" stop-color="#fffbe0"/><stop offset=".45" stop-color="#ffd23f"/><stop offset="1" stop-color="#ff8a1c"/></radialGradient>
      <radialGradient id="${h}"><stop offset=".5" stop-color="#ffb627" stop-opacity=".7"/><stop offset="1" stop-color="#ff6a00" stop-opacity="0"/></radialGradient></defs>
      <circle cx="110" cy="110" r="108" fill="url(#${h})"/>
      ${Array.from({ length: 12 }, (_, i) => `<path d="M110 110 L${110 + 100 * Math.cos(i * Math.PI / 6 - 0.12)} ${110 + 100 * Math.sin(i * Math.PI / 6 - 0.12)} L${110 + 100 * Math.cos(i * Math.PI / 6 + 0.12)} ${110 + 100 * Math.sin(i * Math.PI / 6 + 0.12)}Z" fill="#ffd23f" opacity=".55"/>`).join('')}
      <circle cx="110" cy="110" r="72" fill="url(#${g})"/><circle cx="92" cy="96" r="7" fill="#fff" opacity=".35"/></svg>`;
  }

  // ---------------------------------------------------------------- Power Moons
  const EMBLEM = {
    star: '<path d="M50 28 56 43 72 44 60 54 64 70 50 61 36 70 40 54 28 44 44 43Z"/>',
    flame: '<path d="M50 26C58 38 68 44 66 58 64 68 57 73 50 73S35 68 34 58C33 48 42 46 44 36 48 42 50 44 50 26Z"/>',
    bolt: '<path d="M56 24 34 54H48L42 76 66 44H52Z"/>',
    swirl: '<path d="M50 50m-4 0a4 4 0 1 1 8 0 8 8 0 1 1-16 0 12 12 0 1 1 24 0 16 16 0 1 1-32 0" fill="none" stroke="#fff" stroke-width="5.5" stroke-linecap="round"/>',
    diamond: '<path d="M50 26 68 46 50 74 32 46Z M32 46H68 M42 46 50 74 58 46 M41 35 44 46 50 26 56 46 59 35" stroke-linejoin="round"/>',
    drop: '<path d="M50 25C58 40 68 50 68 60A18 18 0 0 1 32 60C32 50 42 40 50 25Z"/>',
    heart: '<path d="M50 72C36 62 28 54 28 44 28 37 33 32 39.5 32 44.5 32 48 35 50 39 52 35 55.5 32 60.5 32 67 32 72 37 72 44 72 54 64 62 50 72Z"/>',
    home: '<path d="M50 28 72 48H66V70H55V58H45V70H34V48H28Z"/>',
    sun: '<circle cx="50" cy="50" r="11"/><path d="M50 26v8M50 66v8M26 50h8M66 50h8M33 33l6 6M61 61l6 6M33 67l6-6M61 39l6-6" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
    sparkle: '<path d="M50 24C52 42 58 48 76 50 58 52 52 58 50 76 48 58 42 52 24 50 42 48 48 42 50 24Z"/>',
    crown: '<path d="M28 66 30 36 41 48 50 30 59 48 70 36 72 66Z"/>',
    shield: '<path d="M50 26 70 33C70 52 63 65 50 74 37 65 30 52 30 33Z"/>',
    paw: '<ellipse cx="50" cy="60" rx="13" ry="11"/><circle cx="36" cy="44" r="6"/><circle cx="46" cy="36" r="6"/><circle cx="56" cy="36" r="6"/><circle cx="65" cy="44" r="6"/>',
    globe: '<circle cx="50" cy="50" r="21" fill="none" stroke="#fff" stroke-width="5"/><ellipse cx="50" cy="50" rx="9" ry="21" fill="none" stroke="#fff" stroke-width="4"/><path d="M29 50h42" stroke="#fff" stroke-width="4"/>',
    rings: '<path d="M50 28 56 43 72 44 60 54 64 70 50 61 36 70 40 54 28 44 44 43Z"/>',
  };
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) + amt, g = ((n >> 8) & 255) + amt, b = (n & 255) + amt;
    r = Math.max(0, Math.min(255, r)); g = Math.max(0, Math.min(255, g)); b = Math.max(0, Math.min(255, b));
    return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
  }
  // A real map region painted once into an image (used inside moons).
  const mapPics = {};
  function mapPicture(kind) {
    if (mapPics[kind]) return mapPics[kind];
    const GD = KQ.GeoData;
    const codes = new Set(KQ.COUNTRIES.filter((c) => kind === 'world' || c.r === kind).map((c) => c.c));
    const feats = GD.features.filter((f) => (kind === 'world' ? true : codes.has(f.properties.c)));
    const S = 240, cv = document.createElement('canvas'); cv.width = S; cv.height = S;
    const g = cv.getContext('2d');
    g.fillStyle = '#1466c8'; g.fillRect(0, 0, S, S);
    const coll = { type: 'FeatureCollection', features: kind === 'world' ? [{ type: 'Feature', geometry: { type: 'Sphere' } }] : feats };
    const proj = kind === 'world' ? d3.geoOrthographic().rotate([-20, -15]).fitExtent([[6, 6], [S - 6, S - 6]], { type: 'Sphere' }) : d3.geoMercator().fitExtent([[10, 10], [S - 10, S - 10]], coll);
    const path = d3.geoPath(proj, g);
    if (kind === 'world') { g.fillStyle = '#05082a'; g.fillRect(0, 0, S, S); g.beginPath(); path({ type: 'Sphere' }); g.fillStyle = '#1466c8'; g.fill(); }
    const pal = ['#7ed957', '#ffd166', '#ff9f68', '#6ee7c8', '#ff8fab', '#b99bff'];
    feats.forEach((f, i) => { g.beginPath(); path(f); g.fillStyle = f.properties.c ? pal[i % pal.length] : '#e9f2dc'; g.fill(); g.lineWidth = 0.6; g.strokeStyle = 'rgba(255,255,255,.7)'; g.stroke(); });
    mapPics[kind] = cv.toDataURL('image/png');
    return mapPics[kind];
  }

  // Small drawings that sit inside a moon's picture window (all original).
  function pictureArt(kind, m) {
    switch (kind) {
      case 'trophy': return '<g transform="translate(26 26) scale(1)">' + ICON.trophy.replace('<svg viewBox="0 0 48 48">', '<svg x="0" y="0" width="48" height="48" viewBox="0 0 48 48">') + '</g>';
      case 'hearts': return [[34, 44, 1], [58, 40, 1.15], [46, 60, 1]].map(([x, y, s]) => `<path transform="translate(${x} ${y}) scale(${0.5 * s}) translate(-16 -15)" d="M16 28 C6 20 1 14 1 8.5 C1 4 4.5 1 8.6 1 C11.8 1 14.3 3 16 5.6 C17.7 3 20.2 1 23.4 1 C27.5 1 31 4 31 8.5 C31 14 26 20 16 28Z" fill="#ff3d6e" stroke="#fff" stroke-width="2.5"/>`).join('');
      case 'bolt': return '<path d="M56 24 34 54H48L42 76 66 44H52Z" fill="#ffe14d" stroke="#a86b00" stroke-width="2.5" stroke-linejoin="round"/>';
      case 'food': return '<circle cx="50" cy="58" r="28" fill="#fff" stroke="#1b2466" stroke-width="3"/><circle cx="50" cy="58" r="19" fill="#ffd23f"/><circle cx="44" cy="54" r="4" fill="#e4473b"/><circle cx="56" cy="62" r="4" fill="#e4473b"/><circle cx="53" cy="50" r="3" fill="#3a9a3a"/><path d="M18 30v20M14 30v10a4 4 0 0 0 8 0V30M82 30c-6 4-6 16 0 20v18" stroke="#1b2466" stroke-width="3" fill="none" stroke-linecap="round"/>';
      case 'leaf': return '<path d="M30 72Q26 36 70 28Q74 66 36 72Z" fill="#7ed957" stroke="#1b2466" stroke-width="3" stroke-linejoin="round"/><path d="M32 70Q48 52 62 38" fill="none" stroke="#2f7a2a" stroke-width="3" stroke-linecap="round"/>';
      case 'magnifier': return '<circle cx="36" cy="66" r="3" fill="#7ed957"/><circle cx="62" cy="34" r="2.5" fill="#ffd166"/><circle cx="46" cy="46" r="13" fill="#9fe0ff" fill-opacity=".5" stroke="#fff" stroke-width="5"/><circle cx="46" cy="46" r="4" fill="#7ed957"/><path d="M56 56 68 68" stroke="#fff" stroke-width="7" stroke-linecap="round"/>';
      case 'comet': return '<path d="M18 74 C34 58 44 50 58 42" stroke="#9fe7ff" stroke-width="9" stroke-linecap="round" opacity=".6"/><path d="M24 70 C38 58 46 52 58 44" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M62 26 66 36 77 37 69 44 71 55 62 49 53 55 55 44 47 37 58 36Z" fill="#ffe14d" stroke="#fff" stroke-width="2"/>';
      case 'ufo': return '<ellipse cx="50" cy="44" rx="13" ry="12" fill="#bff6ff" stroke="#fff" stroke-width="2.5"/><ellipse cx="50" cy="56" rx="28" ry="9" fill="#8fa3c8" stroke="#fff" stroke-width="2.5"/><circle cx="36" cy="57" r="2.6" fill="#ffe14d"/><circle cx="50" cy="60" r="2.6" fill="#ff5fa2"/><circle cx="64" cy="57" r="2.6" fill="#7dffb0"/><path d="M40 66 34 80M50 68v14M60 66l6 14" stroke="#fff59a" stroke-width="3" opacity=".7"/>';
      case 'alien': return '<path d="M42 30 36 22M58 30l6-8" stroke="#2b6e1b" stroke-width="2.5"/><circle cx="36" cy="22" r="3" fill="#ffd23f"/><circle cx="64" cy="22" r="3" fill="#ffd23f"/><ellipse cx="50" cy="52" rx="22" ry="24" fill="#7ee35a" stroke="#2b6e1b" stroke-width="2.5"/><circle cx="41" cy="48" r="5.5" fill="#fff"/><circle cx="59" cy="48" r="5.5" fill="#fff"/><circle cx="42" cy="49" r="2.6" fill="#1b2466"/><circle cx="60" cy="49" r="2.6" fill="#1b2466"/><path d="M42 62q8 7 16 0" stroke="#1b4d1b" stroke-width="2.5" fill="none"/>';
      case 'mystery': return '<circle cx="50" cy="50" r="20" fill="#2a1a6a"/><path d="M50 30 A20 20 0 1 1 49.9 30" fill="none"/><text x="50" y="62" text-anchor="middle" font-size="34" font-family="Secular One, sans-serif" fill="#e8d6ff">?</text><circle cx="30" cy="32" r="2" fill="#fff"/><circle cx="70" cy="70" r="2.4" fill="#fff"/><circle cx="72" cy="30" r="1.6" fill="#fff"/>';
      case 'hoop': return '<rect x="34" y="22" width="34" height="22" rx="3" fill="#fff" stroke="#1b2466" stroke-width="2"/><rect x="44" y="30" width="14" height="10" fill="none" stroke="#ff5f2a" stroke-width="2"/><path d="M38 46H64L60 66H42Z" fill="none" stroke="#fff" stroke-width="2.4"/><path d="M42 46l6 20M50 46v20M58 46l-6 20" stroke="#fff" stroke-width="1.6"/><ellipse cx="51" cy="46" rx="14" ry="4" fill="none" stroke="#ff5f2a" stroke-width="3.4"/><circle cx="30" cy="62" r="9" fill="#ff8c2a" stroke="#1b2466" stroke-width="2"/><path d="M21 62h18M30 53v18" stroke="#1b2466" stroke-width="1.4"/>';
      case 'coins': return [[38, 62], [62, 62], [50, 42]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="15" fill="#ffd23f" stroke="#a86b00" stroke-width="3"/><circle cx="${x}" cy="${y}" r="9" fill="none" stroke="#e0a800" stroke-width="2"/><path d="M${x - 4} ${y - 6}l2 5" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>`).join('');
      case 'flagnet': return '<path d="M30 74 64 30" stroke="#8a5a2e" stroke-width="5" stroke-linecap="round"/><path d="M60 24Q80 22 82 40Q74 54 58 50Q48 38 60 24Z" fill="#fff" fill-opacity=".35" stroke="#fff" stroke-width="2.5"/><path d="M64 30 70 48M60 38 78 36" stroke="#fff" stroke-width="1.5"/><rect x="24" y="30" width="22" height="15" fill="#ff5a5a" stroke="#fff" stroke-width="2"/><rect x="24" y="35" width="22" height="5" fill="#fff"/>';
      case 'rainbow': return ['#ff5a5a', '#ffb02e', '#ffe14d', '#5fd36a', '#38a8ff', '#a77bff'].map((c, i) => `<path d="M${22 + i * 5} 68A${28 - i * 5} ${28 - i * 5} 0 0 1 ${78 - i * 5} 68" fill="none" stroke="${c}" stroke-width="5"/>`).join('') + '<path d="M18 70H82" stroke="#fff" stroke-width="3" stroke-linecap="round"/>';
      case 'shippaint': return '<path d="M26 62Q30 40 52 36Q72 34 78 48Q72 64 50 66Q36 68 26 62Z" fill="#ff5fa2" stroke="#fff" stroke-width="2.5"/><circle cx="58" cy="48" r="7" fill="#9fe7ff" stroke="#fff" stroke-width="2"/><path d="M26 62 18 70M30 50 20 50" stroke="#ffb02e" stroke-width="4" stroke-linecap="round"/><circle cx="34" cy="30" r="5" fill="#38a8ff"/><circle cx="46" cy="24" r="4" fill="#5fd36a"/><circle cx="72" cy="28" r="4" fill="#ffe14d"/>';
      case 'note': return '<path d="M40 70V34L70 26V62" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><path d="M40 34 70 26V36L40 44Z" fill="#fff"/><ellipse cx="33" cy="70" rx="9" ry="7" fill="#ff5fa2" stroke="#fff" stroke-width="2.5"/><ellipse cx="63" cy="62" rx="9" ry="7" fill="#38e1ff" stroke="#fff" stroke-width="2.5"/>';
      case 'ball': return '<circle cx="50" cy="50" r="22" fill="#ffe14d" stroke="#fff" stroke-width="3"/><path d="M50 28A22 22 0 0 1 72 50H50Z" fill="#ff5a5a"/><path d="M50 72A22 22 0 0 1 28 50H50Z" fill="#38a8ff"/><circle cx="50" cy="50" r="22" fill="none" stroke="#1b2466" stroke-width="2.5"/><circle cx="42" cy="40" r="4" fill="#fff" opacity=".8"/><path d="M20 76q6-4 12 0M68 78q6-4 12 0" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/>';
      case 'passport': return '<rect x="30" y="22" width="40" height="56" rx="5" fill="#2f5ed8" stroke="#fff" stroke-width="3"/><circle cx="50" cy="46" r="11" fill="none" stroke="#ffd23f" stroke-width="2.5"/><path d="M39 46H61M50 35Q44 46 50 57Q56 46 50 35" fill="none" stroke="#ffd23f" stroke-width="2"/><rect x="40" y="63" width="20" height="4" rx="2" fill="#ffd23f"/>';
      case 'calendar': return '<rect x="26" y="28" width="48" height="46" rx="6" fill="#fff" stroke="#1b2466" stroke-width="2.5"/><rect x="26" y="28" width="48" height="13" rx="6" fill="#ff5a5a" stroke="#1b2466" stroke-width="2.5"/><path d="M38 22v10M62 22v10" stroke="#1b2466" stroke-width="4" stroke-linecap="round"/><text x="50" y="68" text-anchor="middle" font-size="24" font-family="Secular One, sans-serif" fill="#2f5ed8">5</text>';
      case 'stars': return [[50, 30, 1.2], [32, 60, 1], [68, 60, 1]].map(([x, y, k]) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 -13 4 -4 14 -3 6 3 9 13 0 7 -9 13 -6 3 -14 -3 -4 -4Z" fill="#ffe14d" stroke="#fff" stroke-width="2"/>`).join('');
      case 'waves': return [40, 54, 68].map((y, i) => `<path d="M20 ${y}q7.5-9 15 0t15 0t15 0t15 0" fill="none" stroke="${['#bfeaff', '#7fdcff', '#38a8ff'][i]}" stroke-width="6" stroke-linecap="round"/>`).join('');
      case 'scope': return '<g transform="rotate(-28 50 50)"><rect x="22" y="42" width="48" height="16" rx="5" fill="#ffcf4a" stroke="#fff" stroke-width="2.5"/><rect x="66" y="37" width="12" height="26" rx="4" fill="#5fb8ff" stroke="#fff" stroke-width="2.5"/></g><path d="M48 58 36 80M52 58 64 80" stroke="#fff" stroke-width="4" stroke-linecap="round"/>';
      case 'cat': { const c = (window.KOBI_CONFIG.cats || [])[0] || { fur: '#ffa25e', stripes: '#d9792a' }; return `<g transform="translate(50 54) scale(.95)">${catHead(c.fur, c.stripes)}</g>`; }
      default: return `<g fill="#fff" stroke="${shade(m.color || '#888', -120)}" stroke-width="2.2">${EMBLEM[m.emblem] || EMBLEM.star}</g>`;
    }
  }

  /* Power Moon: a cratered glowing moon with a round picture window in its middle
     (a planet, a flag, a real map region or a little drawing — see config.js `picture`). */
  /* Power Moon: a glowing crescent moon cradling a round picture window
     (a planet, a flag, a real map region or a little drawing — see config.js `picture`). */
  const CRES = { cut: [73, 33, 33], pic: [72, 36, 18] }; // crescent bite + picture medallion (x, y, r)
  function moon(m, opts = {}) {
    const id = U('mn'), gl = U('mg'), rg = U('mr'), cl = U('mw'), sh = U('ms'), mk = U('mk'), cb = U('mb');
    const [bx, by, br] = CRES.cut, [px, py, pr] = CRES.pic;
    const crescentMask = `<mask id="${mk}"><rect x="-20" y="-20" width="140" height="140" fill="#fff"/><circle cx="${bx}" cy="${by}" r="${br}" fill="#000"/></mask>`;
    if (opts.locked) {
      return `<svg class="moon-svg locked" viewBox="-14 -14 128 128"><defs>${crescentMask}</defs>
        <circle cx="50" cy="50" r="44" fill="#1b2157" stroke="#38407e" stroke-width="3" stroke-dasharray="6 4" mask="url(#${mk})"/>
        <text x="${px}" y="${py + 14}" text-anchor="middle" font-size="40" font-family="Secular One, sans-serif" fill="#5b64a8">?</text></svg>`;
    }
    const c = m.color || '#ffd23f';
    const p = m.picture || {};
    if (p.image) { // a ready-made moon picture (e.g. the pets' moons): add our glow behind it
      return `<svg class="moon-svg" viewBox="-14 -14 128 128" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="${gl}"><stop offset=".45" stop-color="${c}" stop-opacity=".8"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs>
        <circle cx="50" cy="50" r="62" fill="url(#${gl})" class="moon-glow"/><image href="${p.image}" x="${m.gold ? -8 : 2}" y="${m.gold ? -8 : 2}" width="${m.gold ? 116 : 96}" height="${m.gold ? 116 : 96}" preserveAspectRatio="xMidYMid meet"/></svg>`;
    }
    const rings = !!p.rings || m.emblem === 'rings';
    let inner = '';
    if (p.planet) {
      const svg = planet(p.planet), vb = /viewBox="([^"]+)"/.exec(svg)[1].split(' ').map(Number);
      const body = svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
      const wide = p.planet === 'saturn' ? 1.5 : 1;
      inner = `<svg x="${50 - 34 * wide}" y="16" width="${68 * wide}" height="68" viewBox="${vb.join(' ')}" preserveAspectRatio="xMidYMid meet">${body}</svg>`;
    } else if (p.flag) {
      inner = `<image href="flags/${p.flag}.svg" x="10" y="20" width="80" height="60" preserveAspectRatio="xMidYMid slice"/>`;
    } else if (p.landmark && KQ.LandmarkArt && KQ.LandmarkArt[p.landmark]) { // a landmark drawing (shop collections)
      const svg = KQ.LandmarkArt[p.landmark], vb = /viewBox="([^"]+)"/.exec(svg)[1];
      inner = `<rect x="20" y="20" width="60" height="60" fill="${shade(c, 50)}" opacity=".6"/><svg x="25" y="26" width="50" height="50" viewBox="${vb}" preserveAspectRatio="xMidYMax meet">${svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')}</svg>`;
    } else if (p.letter) { // a big Hebrew letter (the letters game's moons)
      inner = `<circle cx="50" cy="50" r="30" fill="${shade(c, 45)}" opacity=".6"/><text x="50" y="66" text-anchor="middle" font-family="Varela Round, Arial, sans-serif" font-weight="700" font-size="46" fill="#fff" stroke="#1b2466" stroke-width="3" paint-order="stroke">${p.letter}</text>`;
    } else if (p.sprite) { // a character picture (e.g. the surprise guests) inside the window
      inner = `<rect x="20" y="20" width="60" height="60" fill="${shade(c, 40)}" opacity=".55"/><image href="${p.sprite}" x="23" y="24" width="54" height="54" preserveAspectRatio="xMidYMid meet" style="image-rendering:auto"/>`;
    } else if (p.pet) { // the pets' moons: a sharp drawn head (a cat, a dog) or a paw for all the friends
      const ink = shade(c, -62), hi = shade(c, 60);
      if (p.pet === 'cat') inner = `<path d="M31 46 L28 22 L44 34 Q50 32 56 34 L72 22 L69 46 Q73 56 66 64 Q59 71 50 71 Q41 71 34 64 Q27 56 31 46Z" fill="${ink}"/>
        <ellipse cx="42" cy="50" rx="3.2" ry="4.2" fill="${hi}"/><ellipse cx="58" cy="50" rx="3.2" ry="4.2" fill="${hi}"/><path d="M47 58 L53 58 L50 61Z" fill="${hi}"/>`;
      else if (p.pet === 'dog') inner = `<ellipse cx="31" cy="50" rx="8" ry="15" transform="rotate(18 31 50)" fill="${ink}"/><ellipse cx="69" cy="50" rx="8" ry="15" transform="rotate(-18 69 50)" fill="${ink}"/>
        <path d="M36 36 Q50 26 64 36 Q70 46 67 58 Q63 71 50 71 Q37 71 33 58 Q30 46 36 36Z" fill="${ink}"/>
        <ellipse cx="43" cy="48" rx="3" ry="3.6" fill="${hi}"/><ellipse cx="57" cy="48" rx="3" ry="3.6" fill="${hi}"/><ellipse cx="50" cy="60" rx="5" ry="3.6" fill="${hi}"/>`;
      else inner = `<g fill="${ink}"><ellipse cx="50" cy="60" rx="14" ry="11"/><ellipse cx="34" cy="45" rx="6" ry="8" transform="rotate(-20 34 45)"/><ellipse cx="44" cy="35" rx="6" ry="8"/>
        <ellipse cx="56" cy="35" rx="6" ry="8"/><ellipse cx="66" cy="45" rx="6" ry="8" transform="rotate(20 66 45)"/></g>`;
    } else if (p.map) {
      inner = `<image href="${mapPicture(p.map)}" x="19" y="19" width="62" height="62"/>`;
    } else {
      inner = pictureArt(p.art, m);
    }
    const ringSvg = (half) => {
      const rc = U('mc');
      return `<clipPath id="${rc}"><rect x="-30" y="${half === 'back' ? -30 : 50}" width="160" height="80"/></clipPath>
        <g clip-path="url(#${rc})" transform="rotate(-16 50 50)"><ellipse cx="50" cy="50" rx="60" ry="14" fill="none" stroke="url(#${rg})" stroke-width="7"/><ellipse cx="50" cy="50" rx="51" ry="11" fill="none" stroke="#fff8e0" stroke-width="2.5" opacity=".9"/></g>`;
    };
    // craters sit on the thick part of the crescent (lower-left)
    const craters = [[110, 30, 4.2], [140, 36, 3.4], [165, 26, 5], [195, 35, 3.6], [220, 24, 3], [125, 18, 2.6], [180, 13, 2.2]]
      .map(([deg, d, r]) => [50 + d * Math.cos((deg * Math.PI) / 180), 50 + d * Math.sin((deg * Math.PI) / 180), r])
      .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${shade(c, -70)}" opacity=".4"/><circle cx="${x - r * 0.25}" cy="${y - r * 0.25}" r="${r * 0.7}" fill="#fff" opacity=".22"/>`).join('');
    const k = pr / 30; // picture artwork is drawn for a radius-30 window centred at 50,50
    return `<svg class="moon-svg" viewBox="-14 -14 128 128" xmlns="http://www.w3.org/2000/svg">
<defs>
<radialGradient id="${id}" cx=".3" cy=".35" r=".9"><stop offset="0" stop-color="#ffffff"/><stop offset=".4" stop-color="${shade(c, 70)}"/><stop offset="1" stop-color="${shade(c, -55)}"/></radialGradient>
<radialGradient id="${gl}"><stop offset=".5" stop-color="${c}" stop-opacity=".8"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>
<radialGradient id="${sh}" cx=".2" cy=".2" r="1"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#0a0630" stop-opacity=".5"/></radialGradient>
<linearGradient id="${rg}" x1="0" x2="1"><stop offset="0" stop-color="${shade(c, -40)}"/><stop offset=".5" stop-color="#fffbe8"/><stop offset="1" stop-color="${shade(c, -30)}"/></linearGradient>
<clipPath id="${cl}"><circle cx="50" cy="50" r="30"/></clipPath>
<clipPath id="${cb}"><circle cx="50" cy="50" r="43.5"/></clipPath>
${crescentMask}
</defs>
<circle cx="50" cy="50" r="62" fill="url(#${gl})" class="moon-glow"/>
${rings ? ringSvg('back') : ''}
<g mask="url(#${mk})">
  <circle cx="50" cy="50" r="44" fill="url(#${id})"/>
  ${craters}
  <circle cx="50" cy="50" r="44" fill="url(#${sh})"/>
  <circle cx="50" cy="50" r="42.6" fill="none" stroke="${shade(c, -90)}" stroke-width="2.8"/>
  <circle cx="${bx}" cy="${by}" r="${br + 1.4}" fill="none" stroke="${shade(c, -90)}" stroke-width="2.8" clip-path="url(#${cb})"/>
  <path d="M14 58 A37 37 0 0 1 30 18" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".75"/>
</g>
<g transform="translate(${px} ${py}) scale(${k}) translate(-50 -50)">
  <circle cx="50" cy="50" r="34.5" fill="${shade(c, -100)}"/>
  <g clip-path="url(#${cl})"><rect x="20" y="20" width="60" height="60" fill="#0d1a5c"/>${inner}</g>
  <circle cx="50" cy="50" r="31" fill="none" stroke="#fff" stroke-width="3.4"/>
  <circle cx="50" cy="50" r="35" fill="none" stroke="${shade(c, 50)}" stroke-width="2"/>
</g>
<path d="M96 70l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fff" opacity=".9"/>
${rings ? ringSvg('front') : ''}
</svg>`;
  }

  // ---------------------------------------------------------------- characters (original)
  function robot() {
    return `<svg viewBox="0 0 120 150"><g stroke="#1b2466" stroke-width="3" stroke-linejoin="round">
<line x1="60" y1="18" x2="60" y2="6"/><circle cx="60" cy="6" r="6" fill="#ff5fa2"/>
<rect x="22" y="18" width="76" height="56" rx="22" fill="#f4f7ff"/><rect x="32" y="28" width="56" height="36" rx="14" fill="#1c2766"/>
<ellipse cx="48" cy="44" rx="7" ry="9" fill="#5ff3ff" stroke="none"/><ellipse cx="72" cy="44" rx="7" ry="9" fill="#5ff3ff" stroke="none"/>
<path d="M50 56q10 7 20 0" stroke="#5ff3ff" fill="none"/>
<rect x="34" y="78" width="52" height="42" rx="16" fill="#e1e8ff"/><circle cx="60" cy="98" r="8" fill="#ffd23f"/>
<path class="arm-l" d="M34 88 14 70" stroke-width="9" stroke-linecap="round" stroke="#1b2466"/><path d="M34 88 14 70" stroke-width="5" stroke-linecap="round" stroke="#e1e8ff"/>
<path class="arm-r" d="M86 88 106 70" stroke-width="9" stroke-linecap="round"/><path d="M86 88 106 70" stroke-width="5" stroke-linecap="round" stroke="#e1e8ff"/>
<rect x="38" y="120" width="16" height="22" rx="7" fill="#4a57b8"/><rect x="66" y="120" width="16" height="22" rx="7" fill="#4a57b8"/></g></svg>`;
  }
  function comet() {
    const g = U('cg');
    return `<svg viewBox="0 0 260 100"><defs><linearGradient id="${g}" x1="0" x2="1"><stop offset="0" stop-color="#ff5fa2" stop-opacity="0"/><stop offset=".45" stop-color="#7b6bff" stop-opacity=".7"/><stop offset=".8" stop-color="#38e1ff"/><stop offset="1" stop-color="#fff59a"/></linearGradient></defs>
<path d="M10 50C80 20 160 28 200 40V60C160 72 80 80 10 50Z" fill="url(#${g})"/>
<circle cx="208" cy="50" r="34" fill="#ffe14d" stroke="#c78a00" stroke-width="3"/>
<circle cx="198" cy="44" r="6" fill="#1b2466"/><circle cx="220" cy="44" r="6" fill="#1b2466"/><circle cx="200" cy="42" r="2" fill="#fff"/><circle cx="222" cy="42" r="2" fill="#fff"/>
<path d="M196 58q12 12 26 0" stroke="#1b2466" stroke-width="3.5" fill="#ff6b8b" stroke-linecap="round"/>
<circle cx="190" cy="56" r="5" fill="#ff9f68" opacity=".6"/><circle cx="230" cy="56" r="5" fill="#ff9f68" opacity=".6"/></svg>`;
  }
  function alien() {
    return `<svg viewBox="0 0 120 130"><g stroke="#1b4d1b" stroke-width="3">
<path d="M40 22 30 4M80 22 90 4" fill="none"/><circle cx="30" cy="4" r="5" fill="#ffd23f"/><circle cx="90" cy="4" r="5" fill="#ffd23f"/>
<path d="M60 18C95 18 108 50 108 78 108 108 88 118 60 118S12 108 12 78C12 50 25 18 60 18Z" fill="#7ee35a"/>
<ellipse cx="38" cy="58" rx="11" ry="13" fill="#fff"/><ellipse cx="60" cy="50" rx="12" ry="14" fill="#fff"/><ellipse cx="82" cy="58" rx="11" ry="13" fill="#fff"/>
<circle cx="40" cy="60" r="5.5" fill="#1b2466" stroke="none"/><circle cx="62" cy="52" r="6" fill="#1b2466" stroke="none"/><circle cx="84" cy="60" r="5.5" fill="#1b2466" stroke="none"/>
<path d="M44 84q16 16 32 0" fill="#ff6b8b"/><ellipse cx="38" cy="120" rx="14" ry="7" fill="#56b83a"/><ellipse cx="82" cy="120" rx="14" ry="7" fill="#56b83a"/></g></svg>`;
  }
  function dragon() {
    return `<svg viewBox="0 0 170 120"><g stroke="#7a2e00" stroke-width="3" stroke-linejoin="round">
<path class="wing" d="M70 50 50 8 92 30Z" fill="#ffd23f"/>
<path d="M30 70C10 76 4 92 14 100 8 86 20 80 34 82Z" fill="#ff8a3d"/>
<ellipse cx="70" cy="72" rx="40" ry="28" fill="#ff8a3d"/><ellipse cx="72" cy="82" rx="26" ry="14" fill="#ffd9a0"/>
<circle cx="118" cy="50" r="28" fill="#ff8a3d"/><path d="M108 26 104 10 116 22M128 24 134 8 136 26" fill="#ffd23f"/>
<ellipse cx="140" cy="58" rx="16" ry="12" fill="#ff9f5a"/><circle cx="146" cy="54" r="2.5" fill="#7a2e00" stroke="none"/>
<ellipse cx="118" cy="44" rx="8" ry="10" fill="#fff"/><circle cx="121" cy="45" r="5" fill="#1b2466" stroke="none"/><circle cx="123" cy="42" r="1.8" fill="#fff" stroke="none"/>
<path class="wing" d="M76 54 96 14 110 44Z" fill="#ffe680"/>
<path d="M54 96v12M84 96v12" stroke-width="8" stroke-linecap="round" stroke="#ff8a3d"/></g></svg>`;
  }
  function pup() {
    return `<svg viewBox="0 0 140 130"><g stroke="#4a2a12" stroke-width="3" stroke-linejoin="round">
<path class="ear" d="M30 30C8 30 4 70 18 84 28 70 34 50 40 40Z" fill="#7a4a24"/><path class="ear" d="M110 30C132 30 136 70 122 84 112 70 106 50 100 40Z" fill="#7a4a24"/>
<path d="M70 18C104 18 116 44 116 70 116 102 96 118 70 118S24 102 24 70C24 44 36 18 70 18Z" fill="#c98b4e"/>
<ellipse cx="70" cy="88" rx="30" ry="22" fill="#f6dcb8"/>
<circle cx="52" cy="60" r="8" fill="#1b2466"/><circle cx="88" cy="60" r="8" fill="#1b2466"/><circle cx="55" cy="57" r="2.6" fill="#fff" stroke="none"/><circle cx="91" cy="57" r="2.6" fill="#fff" stroke="none"/>
<ellipse cx="70" cy="78" rx="10" ry="7" fill="#2b1a10"/><path d="M60 92q10 10 20 0" fill="none"/><path d="M66 96q4 14 8 0" fill="#ff6b8b"/>
<path d="M40 112h60l-6 14H46Z" fill="#38b6ff"/><circle cx="70" cy="118" r="6" fill="#ffd23f"/></g></svg>`;
  }
  function cat(fur, stripes, opts = {}) {
    const hel = opts.helmet;
    return `<svg viewBox="0 0 130 140"><g stroke="#2b2b3a" stroke-width="3" stroke-linejoin="round">
<path class="tail" d="M98 118C128 112 128 80 112 72" fill="none" stroke="${fur}" stroke-width="12" stroke-linecap="round"/>
<path d="M98 118C128 112 128 80 112 72" fill="none" stroke-width="3"/>
<ellipse cx="64" cy="104" rx="36" ry="30" fill="${fur}"/>
<path d="M30 30 36 6 54 24Z M100 30 94 6 76 24Z" fill="${fur}"/><path d="M36 22 39 12 47 22Z M94 22 91 12 83 22Z" fill="#ffb3c7" stroke="none"/>
<ellipse cx="65" cy="50" rx="40" ry="34" fill="${fur}"/>
<path d="M60 18v12M70 18v12M50 20l4 10M80 20l-4 10" stroke="${stripes}" stroke-width="4" stroke-linecap="round"/>
<ellipse cx="50" cy="48" rx="9" ry="11" fill="#d9ff7a"/><ellipse cx="80" cy="48" rx="9" ry="11" fill="#d9ff7a"/>
<ellipse cx="51" cy="49" rx="4" ry="8" fill="#1b1b2a" stroke="none"/><ellipse cx="81" cy="49" rx="4" ry="8" fill="#1b1b2a" stroke="none"/>
<path d="M61 62h8l-4 5Z" fill="#ff7a9a"/><path d="M65 67q-6 8-12 2M65 67q6 8 12 2" fill="none"/>
<path d="M20 58h22M20 66l22-3M110 58H88M110 66l-22-3" stroke-width="2"/>
<path d="M40 100q4-8 8 0M80 100q4-8 8 0" stroke="${stripes}" stroke-width="4" fill="none"/>
<ellipse cx="48" cy="132" rx="12" ry="7" fill="${fur}"/><ellipse cx="80" cy="132" rx="12" ry="7" fill="${fur}"/>
${hel ? '<circle cx="65" cy="52" r="52" fill="#bff3ff" fill-opacity=".25" stroke="#e9fbff" stroke-width="4"/><path d="M30 30q10-14 26-16" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>' : ''}
</g></svg>`;
  }
  function catHead(fur, stripes) {
    return `<g stroke="#2b2b3a" stroke-width="2.5"><path d="M-22 -10-17-30-5-16ZM22-10 17-30 5-16Z" fill="${fur}"/><ellipse cx="0" cy="0" rx="25" ry="21" fill="${fur}"/>
      <path d="M-4-20v8M4-20v8" stroke="${stripes}" stroke-width="3"/><circle cx="-9" cy="-2" r="5" fill="#d9ff7a"/><circle cx="9" cy="-2" r="5" fill="#d9ff7a"/>
      <circle cx="-9" cy="-2" r="2.4" fill="#111" stroke="none"/><circle cx="9" cy="-2" r="2.4" fill="#111" stroke="none"/><path d="M-3 7h6l-3 3Z" fill="#ff7a9a"/></g>`;
  }
  // the two cats peeking out of the spaceship's glass bubble
  function catsShip(cats) {
    const inner = shipSvg().replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
    return `<svg viewBox="0 -14 124 90" overflow="visible">${inner}
      <g transform="translate(67 22) scale(.5)">${catHead(cats[0].fur, cats[0].stripes)}</g>
      <g transform="translate(86 21) scale(.5)">${catHead(cats[1].fur, cats[1].stripes)}</g>
      <ellipse cx="76" cy="34" rx="17" ry="12.5" fill="#bff3ff" fill-opacity=".22" stroke="#1b2466" stroke-width="2.4"/></svg>`;
  }

  window.KQ = window.KQ || {};
  window.KQ.Art = { ICON, ship, planet, sun, moon, mapPicture, robot, comet, alien, dragon, pup, cat, catsShip, shade };
})();
