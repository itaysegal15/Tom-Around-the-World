/* Drawings for the shop: coins, statue figurines on a pedestal, room decorations. */
(function () {
  const O = 'stroke="#1b2466" stroke-width="2.5" stroke-linejoin="round"';
  let uid = 0;

  const coin = () => {
    const g = 'cg' + ++uid;
    return `<svg class="coin-svg" viewBox="0 0 48 48"><defs><radialGradient id="${g}" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#fff6b0"/><stop offset=".45" stop-color="#ffd23f"/><stop offset="1" stop-color="#d98a00"/></radialGradient></defs>
      <circle cx="24" cy="24" r="21" fill="url(#${g})" stroke="#9a5a00" stroke-width="3"/><circle cx="24" cy="24" r="15" fill="none" stroke="#c98200" stroke-width="2"/>
      <path d="M24 13l3.3 6.8 7.4 1-5.4 5.2 1.3 7.4L24 30l-6.6 3.4 1.3-7.4-5.4-5.2 7.4-1z" fill="#fff3a8" stroke="#c98200" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
  };

  // a statue = the landmark drawing standing on a little pedestal
  const statue = (item) => `<div class="statue"><div class="st-art">${(KQ.LandmarkArt[item.art] || '').replace('<svg ', '<svg preserveAspectRatio="xMidYMax meet" ')}</div><div class="st-base"></div></div>`;

  const DECOR = {
    disco: `<svg viewBox="0 0 80 110"><path d="M40 0V30" stroke="#c9d3f0" stroke-width="3"/><g ${O}><circle cx="40" cy="64" r="32" fill="#c9d3f0"/></g>
      <g opacity=".9">${Array.from({ length: 36 }, (_, i) => { const x = 14 + (i % 6) * 9, y = 38 + Math.floor(i / 6) * 9, d = Math.hypot(x + 4 - 40, y + 4 - 64); return d < 28 ? `<rect x="${x}" y="${y}" width="8" height="8" rx="1.5" fill="${['#ff5fa2', '#38e1ff', '#ffd23f', '#fff', '#a77bff', '#7dffb0'][i % 6]}"/>` : ''; }).join('')}</g>
      <circle cx="30" cy="52" r="6" fill="#fff" opacity=".8"/></svg>`,
    plant: `<svg viewBox="0 0 90 110"><g ${O}><path d="M44 64Q30 30 8 26Q22 50 40 66ZM46 64Q52 20 78 8Q70 44 50 68ZM45 66Q46 36 44 14Q34 38 42 68Z" fill="#5fd36a"/><circle cx="8" cy="26" r="6" fill="#ff5fa2"/><circle cx="78" cy="8" r="6" fill="#ffd23f"/><circle cx="44" cy="14" r="6" fill="#38e1ff"/><path d="M20 64H70L64 106H26Z" fill="#ff8c4a"/><rect x="16" y="60" width="58" height="10" rx="4" fill="#ffa86b"/></g></svg>`,
    lava: `<svg viewBox="0 0 60 120"><g ${O}><path d="M18 104 24 34H36L42 104Z" fill="#ff8fc8" opacity=".85"/><path d="M14 104H46L50 118H10Z" fill="#8a94c8"/><path d="M22 34 26 18H34L38 34Z" fill="#8a94c8"/></g><g class="lava-blobs"><ellipse cx="30" cy="88" rx="7" ry="9" fill="#ff5f2a"/><ellipse cx="28" cy="62" rx="5" ry="7" fill="#ff7a2a"/><ellipse cx="33" cy="46" rx="4" ry="5" fill="#ffb02e"/></g></svg>`,
    telescope: `<svg viewBox="0 0 110 110"><g ${O}><path d="M50 62 30 108M54 62 54 108M58 62 78 108" stroke="#8a94c8" stroke-width="5" fill="none"/><g transform="rotate(-28 54 56)"><rect x="18" y="46" width="72" height="20" rx="6" fill="#ffd23f"/><rect x="86" y="42" width="16" height="28" rx="4" fill="#ff5fa2"/><rect x="8" y="50" width="12" height="12" rx="3" fill="#38e1ff"/></g><circle cx="54" cy="60" r="6" fill="#c9d3f0"/></g></svg>`,
    fish: `<svg viewBox="0 0 110 100"><g ${O}><path d="M18 20Q4 50 20 80Q55 104 90 80Q106 50 92 20Z" fill="#bfeaff" opacity=".9"/></g><path d="M16 40Q55 32 94 40Q100 60 88 80Q55 100 22 80Q10 60 16 40Z" fill="#38a8ff" opacity=".55"/><g class="fishy"><path d="M44 60q10-10 22 0q-12 10-22 0z" fill="#ff8c2a" stroke="#1b2466" stroke-width="2"/><path d="M66 60l9-7v14z" fill="#ff8c2a" stroke="#1b2466" stroke-width="2" stroke-linejoin="round"/><circle cx="50" cy="58" r="1.8" fill="#1b2466"/></g><circle cx="36" cy="46" r="3" fill="#fff" opacity=".8"/><circle cx="40" cy="36" r="2" fill="#fff" opacity=".8"/><path d="M14 92H96" stroke="#8a94c8" stroke-width="8" stroke-linecap="round"/></svg>`,
    rocket: `<svg viewBox="0 0 70 120"><g ${O}><path d="M35 4Q52 22 50 70H20Q18 22 35 4Z" fill="#fff"/><path d="M35 4Q44 14 47 28H23Q26 14 35 4Z" fill="#ff4d4d"/><circle cx="35" cy="44" r="7" fill="#38e1ff"/><path d="M20 56 8 78H20ZM50 56 62 78H50Z" fill="#ff4d4d"/><path d="M26 70 30 82H40L44 70Z" fill="#8a94c8"/></g><path class="flame" d="M30 84Q35 104 40 84Z" fill="#ffd23f"/><path d="M20 112H50" stroke="#8a94c8" stroke-width="6" stroke-linecap="round"/></svg>`,
  };

  // a flag sticker: the flag with a white sticker border and a little curl
  const sticker = (code) => `<div class="sticker"><img src="flags/${code}.svg" alt="" draggable="false"></div>`;

  // the spaceship in the colour Tom chose (ready-made pictures: assets/images/ship-<colour>.webp)
  const ShipPaint = {
    color() { return (KQ.game && KQ.game.store.data.shipColor) || 'red'; },
    src(kind, c) {
      const P = window.KOBI_CONFIG.player, base = kind === 'home' ? P.homeImage : P.shipImage;
      c = c || this.color();
      return !base || c === 'red' ? base : base.replace(/\.webp$/, '-' + c + '.webp');
    },
    refresh() {
      document.querySelectorAll('img.ship-img').forEach((i) => (i.src = this.src('ship')));
      const h = document.querySelector('#m-hero img'); if (h) h.src = this.src('home');
    },
  };

  window.KQ = window.KQ || {};
  window.KQ.ShipPaint = ShipPaint;
  window.KQ.ShopArt = { coin, statue, decor: (a) => DECOR[a] || '', sticker };
})();
