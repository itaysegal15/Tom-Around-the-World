// collects every sentence the game can say: [key text, spoken text, style]
global.window = globalThis; global.document = { getElementById: () => null };
const R = (p) => require(require('path').join(__dirname, '..', p));
R('config.js'); R('js/data/world.js'); R('js/data/meta.js'); R('js/data/landmarks.js'); R('js/data/planets.js');
R('js/ui/free.js');
const C = KOBI_CONFIG, out = new Map();
const add = (text, say, style) => { if (text && !out.has(text)) out.set(text, [text, say || text, style || 'cheer']); };
Object.values(C.voice.lines).forEach((l) => add(l.text, l.say));
C.messages.success.concat(C.messages.failure).forEach((m) => add(m.text, m.say));
const countries = KQ.COUNTRIES.filter((c) => !c.x || (C.extraCountries || []).includes(c.c));
for (const c0 of countries) {
  const c = Object.assign({}, c0, { he: (C.nameOverrides || {})[c0.c] || c0.he });
  add(c.he, c.he, 'cheer'); add(c.he + '!', c.he + '!', 'cheer'); add('זה היה הדגל של ' + c.he, null, 'info');
  KQ.Free.narrationParts(c).forEach((p) => add(p.text, null, 'info'));
}
C.milestones.forEach((m) => { add('הגעת אל ' + m.name + '!'); add(m.moon.name); });
C.secretMoons.forEach((m) => add(m.name));
(C.pets || []).forEach((p) => add(p.name + '!'));
add('כבר יש לך את הירח הזה!');
KQ.LANDMARKS.forEach((l) => { add(l.name + '!'); add(l.fact, null, 'info'); });
KQ.SOLAR.forEach((b) => { add(b.name + '!'); b.facts.forEach((f) => add(f, null, 'info')); });
require('fs').writeFileSync(require('path').join(__dirname, 'voice-texts.json'), JSON.stringify([...out.values()], null, 0));
console.log(out.size, 'sentences');
