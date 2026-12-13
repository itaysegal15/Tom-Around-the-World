/* Small original landmark drawings, set 3 (added Dec 2026): Israel, nature, and a few classics. */
(function () {
  const O = 'stroke="#1b2466" stroke-width="2.5" stroke-linejoin="round"';
  const B = {
    // כיפת הזהב – a gold dome on a drum, over a blue tiled octagon
    dome: `<svg viewBox="0 0 140 100"><path d="M0 92H140V100H0Z" fill="#d8c8a0"/><g ${O}>
      <rect x="24" y="58" width="92" height="34" fill="#2f6dbf"/><rect x="24" y="58" width="92" height="7" fill="#7fb2ff"/>
      ${[32, 50, 68, 86, 104].map((x) => `<path d="M${x} 88V78a4 4 0 0 1 8 0V88Z" fill="#fff" stroke-width="1.6"/>`).join('')}
      <rect x="44" y="44" width="52" height="14" fill="#2f6dbf"/>${[50, 62, 74, 86].map((x) => `<rect x="${x}" y="47" width="4" height="8" fill="#fff" stroke="none"/>`).join('')}
      <path d="M40 45Q40 12 70 8Q100 12 100 45Z" fill="#ffc83a"/><path d="M52 40Q53 20 70 14" fill="none" stroke="#fff3b0" stroke-width="3" stroke-linecap="round"/>
      <path d="M70 8V0" stroke-linecap="round"/></g></svg>`,
    // מצדה – the flat-topped desert mountain, with the snake path
    masada: `<svg viewBox="0 0 150 90"><path d="M0 0H150V90H0Z" fill="#ffe7b8"/><path d="M0 82H150V90H0Z" fill="#e8c08a"/><g ${O}>
      <path d="M6 84 34 30H118L144 84Z" fill="#c98a52"/><path d="M34 30H118L114 38H38Z" fill="#a86a3a"/>
      <rect x="50" y="22" width="12" height="8" fill="#e0b080"/><rect x="70" y="18" width="18" height="12" fill="#e0b080"/><rect x="94" y="23" width="10" height="7" fill="#e0b080"/>
      <path d="M128 84Q108 78 120 70T104 58T112 46T96 38" fill="none" stroke="#f3d6a8" stroke-width="3" stroke-linecap="round"/></g>
      <circle cx="26" cy="16" r="9" fill="#ffd23f"/></svg>`,
    // הגנים הבהאים – green terraces down the hill, white shrine with a golden dome
    bahai: `<svg viewBox="0 0 140 110"><path d="M0 0H140V110H0Z" fill="#bfe6ff"/><g ${O}>
      ${[0, 1, 2, 3, 4].map((i) => `<path d="M${16 + i * 6} ${30 + i * 16}H${124 - i * 6}V${46 + i * 16}H${16 + i * 6}Z" fill="${i % 2 ? '#5aa04a' : '#7ed957'}" stroke-width="2"/>`).reverse().join('')}
      <path d="M70 30V108" stroke="#fff" stroke-width="6"/><path d="M70 30V108" stroke="#e8dcc0" stroke-width="2" fill="none"/>
      <rect x="52" y="14" width="36" height="18" fill="#fff"/>${[56, 64, 72, 80].map((x) => `<rect x="${x}" y="18" width="4" height="10" fill="#9ec3e8" stroke="none"/>`).join('')}
      <rect x="60" y="8" width="20" height="7" fill="#fff"/><path d="M58 9Q58 -4 70 -4Q82 -4 82 9Z" fill="#ffc83a"/></g>
      ${[[22, 62], [118, 62], [30, 94], [110, 94]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#2f7a2a"/>`).join('')}</svg>`,
    // האנדרטה לוושינגטון – the tall thin white obelisk over the long pool
    washington: `<svg viewBox="0 0 90 140"><path d="M0 120H90V140H0Z" fill="#7fc8ff"/><path d="M0 116H90V122H0Z" fill="#5aa04a"/><g ${O}>
      <path d="M38 116 41 22H49L52 116Z" fill="#f4f1ea"/><path d="M41 22 45 6 49 22Z" fill="#dcd6ca"/>
      <path d="M41 26H49" stroke-width="1.6"/></g>
      <path d="M40 124 42 136H48L50 124Z" fill="#f4f1ea" opacity=".45"/>
      ${[10, 22, 66, 78].map((x) => `<rect x="${x}" y="98" width="3" height="18" fill="#c33"/><path d="M${x + 3} 98h9v6h-9Z" fill="#fff"/><path d="M${x + 3} 98h4v3h-4Z" fill="#2f4fbf"/>`).join('')}</svg>`,
    // מפלי הניאגרה – a wide curved waterfall, white mist and a little boat
    niagara: `<svg viewBox="0 0 150 100"><path d="M0 0H150V100H0Z" fill="#bfe6ff"/><g ${O}>
      <path d="M0 30Q75 18 150 30V40H0Z" fill="#5aa04a"/>
      <path d="M8 38Q75 26 142 38V76H8Z" fill="#4fc3e8"/>
      ${[20, 38, 56, 74, 92, 110, 128].map((x) => `<path d="M${x} 36V74" stroke="#fff" stroke-width="2.5" opacity=".85" fill="none"/>`).join('')}
      <path d="M0 74H150V100H0Z" fill="#2f8df0"/>
      <path d="M4 76Q16 64 30 74Q44 62 58 74Q72 62 86 74Q100 62 114 74Q128 62 146 76" fill="#fff" stroke-width="2"/>
      <path d="M58 88H88L84 95H62Z" fill="#3f6fd8"/><path d="M66 88V82H80V88" fill="#ffd23f" stroke-width="2"/></g></svg>`,
    // הגרנד קניון – layers of red and orange rock and a river at the bottom
    grandcanyon: `<svg viewBox="0 0 150 100"><path d="M0 0H150V100H0Z" fill="#ffd9a8"/><g ${O}>
      <path d="M0 26H46L52 40 60 44 64 66 70 92H0Z" fill="#d9662f"/>
      <path d="M0 44H50M0 62H58M0 80H64" fill="none" stroke="#a8431a" stroke-width="2"/>
      <path d="M150 20H104L98 36 92 42 88 64 82 92H150Z" fill="#e57a3a"/>
      <path d="M150 40H98M150 58H90M150 78H86" fill="none" stroke="#a8431a" stroke-width="2"/>
      <path d="M62 92Q76 82 90 92Z" fill="#2f8df0"/>
      </g></svg>`,
    // הר האוורסט – the highest mountain in the world, snowy, with a flag on top
    everest: `<svg viewBox="0 0 150 100"><path d="M0 0H150V100H0Z" fill="#bfe6ff"/><g ${O}>
      <path d="M0 96 40 50 60 64 86 14 150 96Z" fill="#7a86a8"/>
      <path d="M86 14 74 38 82 34 88 44 96 34 104 42Z" fill="#fff"/><path d="M40 50 32 60 40 58 46 62 52 58Z" fill="#fff"/>
      <path d="M86 14V0" stroke-linecap="round"/><path d="M86 0H100L96 4 100 8H86Z" fill="#ff5a5a" stroke-width="2"/></g>
      ${[[18, 22], [126, 30]].map(([x, y]) => `<path d="M${x} ${y}a6 6 0 0 1 12 0a5 5 0 0 1 8 4H${x - 4}a4 4 0 0 1 4-4Z" fill="#fff"/>`).join('')}</svg>`,
    // הר האולימפוס – the gods' mountain: a peak above the clouds, a little temple and a lightning bolt
    olympus: `<svg viewBox="0 0 150 100"><path d="M0 0H150V100H0Z" fill="#c9d8ff"/><g ${O}>
      <path d="M0 96 60 22 80 34 96 18 150 96Z" fill="#8a9a6a"/><path d="M60 22 52 34 60 32 66 38 74 30Z M96 18 90 28 96 26 102 30Z" fill="#fff"/>
      <path d="M68 46H92L80 40Z" fill="#f4f1ea" stroke-width="2"/>${[70, 76, 82, 88].map((x) => `<rect x="${x}" y="46" width="3" height="10" fill="#f4f1ea" stroke-width="1.4"/>`).join('')}<rect x="66" y="56" width="28" height="3" fill="#f4f1ea" stroke-width="1.6"/>
      <path d="M116 6 108 24H116L110 40 126 18H118L124 6Z" fill="#ffd23f" stroke-width="2"/>
      ${[[10, 66], [40, 74], [96, 70], [124, 62]].map(([x, y]) => `<path d="M${x} ${y}a9 9 0 0 1 16-4a7 7 0 0 1 12 6H${x - 2}a5 5 0 0 1 2-2Z" fill="#fff" stroke-width="2"/>`).join('')}</g></svg>`,
    // תעלות ונציה – coloured houses along a canal and a black gondola
    venice: `<svg viewBox="0 0 150 100"><path d="M0 0H150V100H0Z" fill="#bfe6ff"/><g ${O}>
      ${[[0, 22, '#f2a65a'], [28, 14, '#e86a5a'], [56, 26, '#f3d06a'], [84, 18, '#d98ab0'], [112, 24, '#8ac06a']].map(([x, y, c]) => `<rect x="${x + 2}" y="${y}" width="26" height="${66 - y}" fill="${c}"/>
        <path d="M${x + 8} ${y + 22}v-6a3 3 0 0 1 6 0v6Z M${x + 16} ${y + 22}v-6a3 3 0 0 1 6 0v6Z" fill="#3a3a5a" stroke-width="1.4"/>`).join('')}
      <path d="M0 66H150V100H0Z" fill="#2fb5c9"/>
      <path d="M28 82Q74 94 122 80L126 76 120 84Q74 98 30 86Z" fill="#222"/><path d="M118 76 132 68" stroke-width="2"/>
      <path d="M76 84V64" stroke-width="2"/><circle cx="76" cy="60" r="4" fill="#ffd2a8" stroke-width="2"/><path d="M72 68H80V78H72Z" fill="#fff" stroke-width="2"/><path d="M72 70H80M72 74H80" stroke="#e33" stroke-width="1.6"/>
      <path d="M8 92Q20 88 32 92M100 94Q112 90 124 94" stroke="#fff" stroke-width="2" fill="none" opacity=".7"/></g></svg>`,
    // הגלגל הענק של לונדון – the big wheel with its capsules, by the river
    londoneye: `<svg viewBox="0 0 140 110"><path d="M0 92H140V110H0Z" fill="#2f8df0"/><g ${O}>
      <circle cx="70" cy="48" r="40" fill="none" stroke-width="4" stroke="#1b2466"/><circle cx="70" cy="48" r="40" fill="none" stroke="#e8ecff" stroke-width="2"/>
      ${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6, x = 70 + 40 * Math.cos(a), y = 48 + 40 * Math.sin(a); return `<path d="M70 48L${x.toFixed(1)} ${y.toFixed(1)}" stroke="#8a94b0" stroke-width="1.4"/><ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="5" ry="4" fill="${['#ff5a5a', '#ffd23f', '#7fc8ff'][i % 3]}" stroke-width="1.6"/>`; }).join('')}
      <circle cx="70" cy="48" r="6" fill="#e8ecff"/><path d="M70 48 48 92M70 48 92 92" stroke-width="4"/><path d="M40 92H100" stroke-width="3"/></g></svg>`,
    // נוטרדאם – the cathedral front with two square towers and the round rose window
    notredame: `<svg viewBox="0 0 120 110"><path d="M0 100H120V110H0Z" fill="#7fc8ff"/><g ${O}>
      <rect x="16" y="20" width="28" height="82" fill="#e8dcc0"/><rect x="76" y="20" width="28" height="82" fill="#e8dcc0"/><rect x="40" y="40" width="40" height="62" fill="#e8dcc0"/>
      ${[20, 80].map((x) => `<path d="M${x + 4} 46V32a4 4 0 0 1 8 0V46ZM${x + 12} 46V32a4 4 0 0 1 8 0V46Z" fill="#6a5a4a" stroke-width="1.6"/><path d="M${x - 4} 20H${x + 24}V16H${x - 4}Z" fill="#cdbf9e" stroke-width="2"/>`).join('')}
      <circle cx="60" cy="58" r="12" fill="#5a7ae8"/>${Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return `<path d="M60 58L${(60 + 12 * Math.cos(a)).toFixed(1)} ${(58 + 12 * Math.sin(a)).toFixed(1)}" stroke-width="1.4"/>`; }).join('')}<circle cx="60" cy="58" r="4" fill="#ffd23f" stroke-width="1.6"/>
      ${[24, 52, 84].map((x) => `<path d="M${x} 102V86a6 6 0 0 1 12 0V102Z" fill="#6a5a4a" stroke-width="2"/>`).join('')}
      <path d="M38 40H82" stroke-width="2"/></g></svg>`,
  };
  Object.assign(KQ.LandmarkArt, B);
})();
