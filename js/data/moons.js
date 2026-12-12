/* Names and "how you got it" lines for the planet moons of each game.
   - Around the World: "ירח חמה"
   - Letters: the planet's first letter ("ירח ה־ח׳ של חמה")
   - Odd flag: a nickname that tells something about the planet ("ירח הכוכב הלוהט")
   - Catch the flag: the race to the planet ("ירח המרוץ לחמה") */
window.KQ = window.KQ || {};
(function () {
  const short = (m) => m.name.replace(/^כוכב /, '');            // "כוכב חמה" -> "חמה"
  const NICK = {
    mercury: 'הכוכב הקרוב לשמש', venus: 'הכוכב הלוהט', earth: 'הכוכב הכחול', mars: 'הכוכב האדום',
    jupiter: 'הכוכב הענק', saturn: 'כוכב הטבעות', uranus: 'הכוכב השוכב', neptune: 'כוכב הרוחות',
    pluto: 'הכוכב הננסי', haumea: 'הכוכב הסביבון', makemake: 'הכוכב הקפוא', eris: 'הכוכב הכי רחוק',
  };
  const GAME = { quiz: 'במסביב לעולם', letters: 'במסע האותיות', odd: 'במצא את היוצא דופן', catch: 'בתפוס את הדגל' };
  KQ.MoonNames = {
    short,
    letter: (m) => [...short(m)].find((x) => /[א-ת]/.test(x)),
    odd: (m) => `ירח ${NICK[m.planet]}`,
    race: (m) => `ירח המרוץ ל${short(m)}`,
    hint: (game, m) => `הגעת עד ${m.name} ${GAME[game]}!`,
  };
})();
