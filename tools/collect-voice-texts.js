// collects every sentence the game can say: [key text, spoken text, style]
global.window = globalThis; global.document = { getElementById: () => null };
const R = (p) => require(require('path').join(__dirname, '..', p));
R('config.js'); R('js/data/world.js'); R('js/data/meta.js'); R('js/data/landmarks.js'); R('js/data/animals.js'); R('js/data/foods.js'); R('js/data/moons.js'); R('js/data/planets.js'); R('js/data/shop.js');
R('js/ui/free.js'); R('js/core/unlock.js');
const C = KOBI_CONFIG, out = new Map();
// words the voice should say a special way (config.sayWords), e.g. פרו -> פֶּרוּ
const SAYW = Object.entries(C.sayWords || {}).sort((a, b) => b[0].length - a[0].length); // longer names first (גינאה ביסאו before גינאה)
const fix = (t) => SAYW.reduce((s, [w, n]) => s.replace(new RegExp('(^|[^\\u05d0-\\u05ea])' + w + '(?=$|[^\\u05d0-\\u05ea])', 'g'), '$1' + n), t);
const add = (text, say, style) => { if (text && !out.has(text)) out.set(text, [text, fix(say || text), style || 'cheer']); };
Object.values(C.voice.lines).forEach((l) => add(l.text, l.say));
C.messages.success.concat(C.messages.failure).forEach((m) => { if (!m.audio) add(m.text, m.say); });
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
['אירופה!', 'אסיה!', 'אפריקה!', 'צפון אמריקה!', 'דרום אמריקה!', 'אוסטרליה!', 'אנטארקטיקה!', 'הטלסקופ!', 'האוקיינוס השקט!', 'האוקיינוס האטלנטי!', 'האוקיינוס ההודי!', 'האוקיינוס הארקטי!', 'האוקיינוס הדרומי!'].forEach((t) => add(t, null, 'cheer')); // the room's telescope
KQ.LANDMARKS.forEach((l) => { add(l.name + '!'); add(l.fact, null, 'info'); });
Object.values(KQ.ANIMALS).forEach((a) => { add(a.name + '!'); add(a.kind + '.', null, 'info'); add(a.fact, null, 'info'); }); // free travel animals
Object.values(KQ.FOODS).forEach((a) => { add(a.name + '!'); add(a.kind + '.', null, 'info'); add(a.fact, null, 'info'); }); // free travel foods
Object.values(KQ.COUNTRY_ANIMALS).forEach((l) => l.forEach((x) => { if (x.fact) add(x.fact, null, 'info'); }));
KQ.SOLAR.forEach((b) => { add(b.name + '!'); b.facts.forEach((f) => add(f, null, 'info')); });
// shop, spaceship room and surprise guests
['מסביב לעולם!', 'טיול חופשי!', 'מסע האותיות בחלל!', 'מצא את היוצא דופן!', 'תפוס את הדגל!', 'בחרו דמות!',
  'להתחיל משחק חדש? המשחק השמור יימחק, ואפשר יהיה רק להתחיל מההתחלה.', 'לטעון קובץ גיבוי? השמירות בטלפון יוחלפו בשמירות מהקובץ.'].forEach((t) => add(t));   // games' names, questions
add('החנות של ' + C.player.nickname + '!'); ['החנות!', 'השיאים שלי!', 'אוסף הירחים שלי!', 'החללית שלי!', 'הדרכון שלי!'].forEach((t) => add(t));
const names = new Map(countries.map((c) => [c.c, (C.nameOverrides || {})[c.c] || c.he]));
[...KQ.SHOP.statues, ...(KQ.SHOP.nature || [])].forEach((s) => { add(s.name + '!'); add('נמצא ב' + names.get(s.country) + (s.city ? ', ' + s.city : '') + '.', null, 'info'); add(s.fact, null, 'info'); add('קנית ' + s.name + '!'); });
KQ.SHOP.colors.forEach((c) => { add(c.name + '!'); add('קנית ' + c.name + '!'); });
KQ.SHOP.wonders.forEach((s) => { add(s.name + '!'); add('נמצא ב' + names.get(s.country) + '.', null, 'info'); add(s.fact, null, 'info'); add('קנית ' + s.name + '!'); });
KQ.SHOP.shipColors.forEach((c) => { add(c.name + '!'); add('קנית ' + c.name + '!'); });
add('תפוס את הדגל!');
// the letters game
['מסע האותיות בחלל!', 'סיימת את מסע האותיות! כל הכבוד!'].forEach((t) => add(t));
const NAMES = { 'א': 'אָלֶף', 'ב': 'בֵּית', 'ג': 'גִּימֶל', 'ד': 'דָּלֶת', 'ה': 'הֵא', 'ו': 'וָו', 'ז': 'זַיִן', 'ח': 'חֵית', 'ט': 'טֵית', 'י': 'יוֹד', 'כ': 'כָּף', 'ל': 'לָמֶד', 'מ': 'מֵם', 'נ': 'נוּן', 'ס': 'סָמֶךְ', 'ע': 'עַיִן', 'פ': 'פֵּא', 'צ': 'צָדִי', 'ק': 'קוֹף', 'ר': 'רֵישׁ', 'ש': 'שִׁין', 'ת': 'תָּו', 'ך': 'כָף סוֹפִית', 'ם': 'מֵם סוֹפִית', 'ן': 'נוּן סוֹפִית', 'ף': 'פֵא סוֹפִית', 'ץ': 'צָדִי סוֹפִית' };
Object.entries(NAMES).forEach(([ch, n]) => add('האות ' + ch + '!', 'הָאוֹת ' + n + '!'));
Object.entries(NAMES).forEach(([ch, n]) => add('זו הייתה האות ' + ch, 'זוֹ הָיְתָה הָאוֹת ' + n));   // letters: the last heart lost
const MN = KQ.MoonNames;
C.milestones.forEach((m) => { const ch = MN.letter(m), t = `ירח ה־${ch}׳ של ${MN.short(m)}`, s = `יָרֵחַ ${'אער'.includes(ch) ? 'הָ' : 'הַ'}${NAMES[ch]} שֶׁל ${MN.short(m)}`; add(t, s); add(t + '!', s + '!'); });
C.milestones.forEach((m) => { add(MN.odd(m)); add(MN.race(m)); add(MN.odd(m) + '!'); add(MN.race(m) + '!'); ['quiz', 'letters', 'odd', 'catch'].forEach((g) => add(MN.hint(g, m))); add(m.moon.name + '!'); }); // moon names and how they are won
C.secretMoons.forEach((m) => { add(m.name + '!'); if (m.hint) add(m.hint); });
add('מצא את היוצא דופן!');
['ברוכים הבאים לתום מסביב לעולם!', 'בחרו שמירה!', 'שמירה חדשה!'].forEach((t) => add(t)); // the opening screen
['מסביב לעולם!', 'מסע האותיות בחלל!', 'תפוס את הדגל!', 'טיול חופשי!'].forEach((t) => add(t)); // the home screen read aloud
['תום מסביב לעולם!', 'החללית של תום!', 'הדרכון של תום!'].forEach((t) => add(t));
countries.forEach((c) => { const n = 'מדבקה של ' + names.get(c.c); add(n + '!'); add('קנית ' + n + '!'); });
['לב נוסף', 'מריו', 'אסטרו בוט', 'סוניק', 'צ׳ייס', 'גריזי', 'הלמינגס', 'בובספוג', 'ספיירו', 'קראש', 'טום', 'ג׳רי'].forEach((n) => add(n + '!'));
// games that open one by one (js/core/unlock.js)
KQ.Unlock.ORDER.forEach((o, i) => { add('נפתח משחק חדש: ' + o.name + '!'); const n = KQ.Unlock.ORDER[i + 1]; if (n) add(`המשחק ייפתח אחרי שתשחק ב${o.name}!`); });
add('מצא את היוצא דופן!');
['פסלים מהעולם', '7 פלאי תבל', '7 פלאי הטבע', 'מדבקות של מדינות', 'צבע לחדר בחללית', 'צבע לחללית'].forEach((t) => add(t + '!'));   // shop section titles
require('fs').writeFileSync(require('path').join(__dirname, 'voice-texts.json'), JSON.stringify([...out.values()], null, 0));
console.log(out.size, 'sentences');
