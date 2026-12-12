/* More small original landmark drawings (shop figurines, set 2). */
(function () {
  const O = 'stroke="#1b2466" stroke-width="2.5" stroke-linejoin="round"';
  const win = (xs, ys, w, h, fill) => xs.map((x) => ys.map((y) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="none"/>`).join('')).join('');
  const B = {
    towerbridge: `<svg viewBox="0 0 150 100"><rect x="0" y="86" width="150" height="14" fill="#7fc8ff"/><g ${O}>
      <path d="M8 70H142V78H8Z" fill="#8aa0c8"/><path d="M50 30H100V36H50Z" fill="#6fa8e8"/>
      ${[38, 100].map((x) => `<rect x="${x}" y="22" width="14" height="64" fill="#e8dcc0"/><path d="M${x - 2} 22 ${x + 7} 6 ${x + 16} 22Z" fill="#6fa8e8"/><path d="M${x + 4} 46V38a3 3 0 0 1 6 0V46" fill="#8aa0c8" stroke-width="1.6"/>`).join('')}
      <path d="M8 70Q24 44 38 36M142 70Q126 44 112 36" fill="none" stroke="#6fa8e8" stroke-width="3.5"/></g></svg>`,
    arc: `<svg viewBox="0 0 110 110"><g ${O}><path d="M10 104V22H100V104H74V66Q55 44 36 66V104Z" fill="#f2e6c8"/><rect x="6" y="10" width="98" height="14" fill="#e6d6b0"/><path d="M10 36H100" fill="none"/>
      <path d="M16 50H30V64H16ZM80 50H94V64H80Z" fill="#d9c79c" stroke-width="1.6"/></g></svg>`,
    sagrada: `<svg viewBox="0 0 120 130"><g ${O}><rect x="14" y="80" width="92" height="46" fill="#d9b98a"/>
      ${[[22, 30], [40, 14], [62, 8], [80, 20], [96, 34]].map(([x, t]) => `<path d="M${x - 7} 84 ${x - 5} ${t + 14}Q${x} ${t} ${x + 5} ${t + 14}L${x + 7} 84Z" fill="#e8cf9e"/><circle cx="${x}" cy="${t + 2}" r="3.5" fill="#ff7a3a"/>${[0, 1, 2].map((k) => `<circle cx="${x}" cy="${t + 24 + k * 14}" r="1.8" fill="#8a6a3e" stroke="none"/>`).join('')}`).join('')}
      <path d="M48 126V104Q60 92 72 104V126" fill="#8a6a3e"/></g></svg>`,
    castle: `<svg viewBox="0 0 120 130"><path d="M0 120Q30 96 60 104Q92 94 120 118V130H0Z" fill="#5fbf6a"/><g ${O}>
      <rect x="30" y="56" width="62" height="56" fill="#f4f2ec"/>
      ${[[24, 40, 14], [58, 22, 16], [92, 46, 12]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${112 - y}" fill="#f4f2ec"/><path d="M${x - 3} ${y} ${x + w / 2} ${y - 22} ${x + w + 3} ${y}Z" fill="#4f7fd8"/>`).join('')}
      <path d="M52 112V92Q60 84 68 92V112" fill="#8a6a3e"/>${win([38, 78], [70], 6, 10, '#6fa8e8')}${win([62], [40, 56], 6, 9, '#6fa8e8')}</g></svg>`,
    tokyotower: `<svg viewBox="0 0 80 140"><g ${O}><path d="M40 4 44 40 52 80 66 136H52L44 108H36L28 136H14L28 80 36 40Z" fill="#ff5a3a"/>
      <path d="M30 62H50V70H30ZM24 92H56V100H24Z" fill="#fff"/><path d="M36 40H44" fill="none"/><path d="M40 4V-2" stroke-linecap="round"/></g></svg>`,
    petronas: `<svg viewBox="0 0 110 140"><g ${O}>${[28, 82].map((x) => `<path d="M${x - 14} 138V40L${x - 10} 30V20L${x - 6} 14V6L${x} 0 ${x + 6} 6V14L${x + 10} 20V30L${x + 14} 40V138Z" fill="#c9d3e6"/>${[50, 66, 82, 98, 114].map((y) => `<path d="M${x - 14} ${y}H${x + 14}" fill="none" stroke-width="1.4"/>`).join('')}`).join('')}
      <path d="M42 72H68V78H42Z" fill="#8a94b0"/></g></svg>`,
    empire: `<svg viewBox="0 0 80 140"><g ${O}><path d="M40 2V24" stroke-width="3"/><rect x="34" y="24" width="12" height="14" fill="#dfe3ea"/><rect x="28" y="38" width="24" height="20" fill="#dfe3ea"/>
      <rect x="20" y="58" width="40" height="34" fill="#dfe3ea"/><rect x="10" y="92" width="60" height="46" fill="#dfe3ea"/>
      ${[24, 32, 40, 48].map((x) => `<path d="M${x + 2} 62V88" stroke="#8a94b0" stroke-width="2"/>`).join('')}${[16, 26, 36, 46, 56].map((x) => `<path d="M${x + 4} 98V132" stroke="#8a94b0" stroke-width="2"/>`).join('')}</g></svg>`,
    spaceneedle: `<svg viewBox="0 0 80 140"><g ${O}><path d="M40 0V18" stroke-width="3"/><path d="M8 36Q40 14 72 36Q40 44 8 36Z" fill="#ffcf4a"/><path d="M14 36H66V42H14Z" fill="#dfe3ea"/>
      <path d="M34 42 26 138M46 42 54 138M30 92H50" fill="none" stroke="#dfe3ea" stroke-width="6"/><path d="M34 42 26 138M46 42 54 138" fill="none"/></g></svg>`,
    forbidden: `<svg viewBox="0 0 150 100"><g ${O}><rect x="10" y="80" width="130" height="16" fill="#f0e2c4"/><rect x="26" y="50" width="98" height="30" fill="#d8342a"/>
      ${[38, 56, 74, 92, 110].map((x) => `<rect x="${x - 3}" y="50" width="6" height="30" fill="#a8201a" stroke="none"/>`).join('')}
      <path d="M6 52Q20 46 30 34H120Q130 46 144 52Z" fill="#ffc83a"/><path d="M30 34Q40 28 46 18H104Q110 28 120 34Z" fill="#ffd84a"/><path d="M46 18H104" fill="none"/></g></svg>`,
    torii: `<svg viewBox="0 0 120 110"><rect x="0" y="90" width="120" height="20" fill="#5fb8ff"/><g ${O}>
      <path d="M6 14Q60 4 114 14L110 24Q60 16 10 24Z" fill="#e8402f"/><rect x="18" y="34" width="84" height="8" fill="#e8402f"/><rect x="56" y="22" width="8" height="12" fill="#e8402f"/>
      <path d="M26 24H36V96H26ZM84 24H94V96H84Z" fill="#e8402f"/></g></svg>`,
    hagia: `<svg viewBox="0 0 150 110"><g ${O}><rect x="30" y="62" width="90" height="42" fill="#f0b8a0"/><path d="M40 62Q40 30 75 26Q110 30 110 62Z" fill="#b8c8d8"/><path d="M75 26V16" stroke-linecap="round"/>
      ${[[50, 62], [100, 62]].map(([x, y]) => `<path d="M${x - 12} ${y}Q${x} ${y - 18} ${x + 12} ${y}Z" fill="#b8c8d8"/>`).join('')}
      ${[16, 128].map((x) => `<rect x="${x}" y="22" width="7" height="82" fill="#f4ecd8"/><path d="M${x - 1} 22 ${x + 3.5} 4 ${x + 8} 22Z" fill="#b8c8d8"/>`).join('')}
      ${win([48, 70, 92], [74], 8, 14, '#6fa8e8')}</g></svg>`,
    tablemtn: `<svg viewBox="0 0 150 90"><rect x="0" y="74" width="150" height="16" fill="#5fb8ff"/><g ${O}><path d="M6 76 30 26H118L144 76Z" fill="#8a7a6a"/><path d="M30 26Q74 16 118 26Q74 32 30 26Z" fill="#fff"/></g>
      <path d="M50 40 46 60M70 38 68 62M92 40 96 60" stroke="#6a5a4a" stroke-width="2"/><path d="M0 84Q20 80 40 84T80 84T120 84T150 84" stroke="#fff" stroke-width="2" fill="none"/></svg>`,
    victoria: `<svg viewBox="0 0 150 100"><g ${O}><path d="M0 30H150V44H0Z" fill="#5fbf6a"/><rect x="0" y="44" width="150" height="56" fill="#8a7a6a"/></g>
      ${[14, 34, 54, 74, 94, 114, 134].map((x) => `<path d="M${x} 44V96" stroke="#bfeaff" stroke-width="12"/><path d="M${x - 3} 48V94" stroke="#fff" stroke-width="3"/>`).join('')}
      <ellipse cx="75" cy="96" rx="80" ry="10" fill="#fff" opacity=".85"/><path d="M20 70Q75 10 130 70" stroke="#ff5a5a" stroke-width="3" fill="none" opacity=".7"/><path d="M26 72Q75 18 124 72" stroke="#ffd23f" stroke-width="3" fill="none" opacity=".7"/><path d="M32 74Q75 26 118 74" stroke="#5fb8ff" stroke-width="3" fill="none" opacity=".7"/></svg>`,
    uluru: `<svg viewBox="0 0 150 80"><rect x="0" y="66" width="150" height="14" fill="#e8a45a"/><g ${O}><path d="M8 68Q16 30 50 24Q100 18 130 30Q146 40 144 68Z" fill="#d8582a"/></g>
      <path d="M40 34 36 64M62 26 60 66M86 24 88 66M110 28 114 64" stroke="#a83a14" stroke-width="2.5"/></svg>`,
    matterhorn: `<svg viewBox="0 0 120 120"><g ${O}><path d="M4 116 50 30 62 6 74 36 116 116Z" fill="#7a8aa8"/><path d="M50 30 62 6 74 36 66 48 58 38 46 50Z" fill="#fff"/><path d="M28 74 36 66 42 72 50 62" fill="none"/></g>
      <path d="M0 116Q30 100 60 110Q90 98 120 114V120H0Z" fill="#5fbf6a"/></svg>`,
    kilimanjaro: `<svg viewBox="0 0 160 90"><path d="M0 78H160V90H0Z" fill="#e8c46a"/><g ${O}><path d="M4 80Q50 26 70 22H96Q116 26 156 80Z" fill="#8a6a5a"/><path d="M58 32Q66 22 70 22H96Q102 22 108 32Q100 30 94 36Q86 28 78 36Q70 28 58 32Z" fill="#fff"/></g>
      <path d="M14 78 18 64 22 78ZM138 78 142 62 146 78Z" fill="#3a8a4a"/><path d="M18 64Q10 62 8 66M18 64Q26 62 28 66M142 62Q134 60 132 64M142 62Q150 60 152 64" stroke="#3a8a4a" stroke-width="3" fill="none"/></svg>`,
    marinabay: `<svg viewBox="0 0 150 110"><rect x="0" y="96" width="150" height="14" fill="#5fb8ff"/><g ${O}><path d="M8 22Q75 12 142 22L140 32H10Z" fill="#8a94b0"/>
      ${[24, 66, 108].map((x) => `<path d="M${x} 32H${x + 18}L${x + 16} 98H${x + 2}Z" fill="#c9d3e6"/>${[44, 58, 72, 86].map((y) => `<path d="M${x + 3} ${y}H${x + 15}" fill="none" stroke-width="1.4"/>`).join('')}`).join('')}
      <path d="M8 22Q75 12 142 22" fill="none" stroke="#5fd36a" stroke-width="3"/></g></svg>`,
    pearltower: `<svg viewBox="0 0 80 140"><g ${O}><path d="M40 0V20" stroke-width="3"/><path d="M36 20H44L44 120H36Z" fill="#dfe3ea"/><path d="M22 136 34 94M58 136 46 94M40 136V96" stroke="#dfe3ea" stroke-width="5" fill="none"/>
      <circle cx="40" cy="36" r="9" fill="#ff5fa2"/><circle cx="40" cy="58" r="6" fill="#ff8fc8"/><circle cx="40" cy="96" r="15" fill="#ff5fa2"/><circle cx="35" cy="91" r="4" fill="#fff" stroke="none" opacity=".7"/><circle cx="37" cy="33" r="2.5" fill="#fff" stroke="none" opacity=".7"/></g></svg>`,
    davidtower: `<svg viewBox="0 0 110 130"><g ${O}><rect x="10" y="80" width="90" height="46" fill="#f2deb0"/><path d="M10 80V72H18V80M26 80V72H34V80M76 80V72H84V80M92 80V72H100V80" fill="#f2deb0"/>
      <rect x="40" y="36" width="30" height="90" fill="#f2deb0"/><rect x="36" y="30" width="38" height="8" fill="#e8cf9e"/><rect x="46" y="12" width="18" height="18" fill="#f2deb0"/><path d="M44 12Q55 -2 66 12Z" fill="#c9a86a"/>
      <path d="M50 126V108Q55 102 60 108V126" fill="#8a6a3e"/>${win([50], [48, 66], 8, 10, '#8a6a3e')}</g></svg>`,
    stmichel: `<svg viewBox="0 0 150 110"><rect x="0" y="90" width="150" height="20" fill="#7fc8ff"/><g ${O}><path d="M20 92Q40 56 70 46Q100 50 128 92Z" fill="#c9b994"/>
      <rect x="50" y="62" width="50" height="20" fill="#e8dcc0"/><rect x="62" y="40" width="26" height="24" fill="#e8dcc0"/><path d="M75 4 68 40H82Z" fill="#8a94b0"/><path d="M75 4V-2" stroke-linecap="round"/>
      ${win([56, 70, 84], [68], 6, 8, '#6a5a4a')}${win([30, 112], [80], 6, 6, '#6a5a4a')}</g></svg>`,
  };
  Object.assign(KQ.LandmarkArt, B);
})();
