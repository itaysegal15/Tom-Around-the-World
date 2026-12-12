/* ==========================================================================
   הגדרות למשחק – PARENT CONFIGURATION
   Everything a parent may want to personalise lives in this one file.
   You never need to touch the game code in /js to customise the game.

   • Images: put files in /assets (PNG / WebP / SVG / GIF, transparent background)
     and write the relative path, e.g. image: 'assets/characters/hero.png'.
     null = use the built-in original artwork.
   • Audio: put MP3 / WAV files in /assets/audio and write the path in `audio`.
     When an `audio` file is given it plays INSTEAD of the text-to-speech voice.
   ========================================================================== */
window.KOBI_CONFIG = {
  // Game title on the home screen
  title: { main: 'תום', sub: 'מסביב לעולם' },

  player: {
    nickname: 'תום',
    // Big picture on the home screen (transparent PNG/WebP). null = built-in spaceship.
    homeImage: 'assets/images/home-ship.webp',
    // The spaceship that flies around the map (transparent, nose pointing RIGHT). null = built-in.
    shipImage: 'assets/images/ship.webp',
    // Small round picture shown in the HUD and on the title screen (optional).
    avatar: null, // 'assets/player.png'
  },

  // The two family cats. They show up in surprise celebrations.
  // The two cats used by the older drawn celebrations (the real pets live in `pets` below).
  cats: [
    { name: 'קירבי', image: 'assets/pets/kirby-sit.webp', fur: '#f3a64b', stripes: '#d9792a' },
    { name: 'דיקסי', image: 'assets/pets/dixie-sit.webp', fur: '#9aa4b1', stripes: '#6c7682' },
  ],

  // Tom's real pets (Gefen and Roko the dogs, Kirby the orange cat, Dixie the gray cat): secret encounters, the spaceship crew and their secret moons.
  // Every pose is a separate transparent image in assets/pets. Walk frames face RIGHT.
  pets: [
    { id: 'gefen', name: 'גפן', kind: 'dog', sound: 'bark', particle: 'paw', color: '#b388ff',
      poses: { walk: ['gefen-walk1', 'gefen-walk2', 'gefen-walk3'], sit: 'gefen-sit', happy: 'gefen-happy', shy: 'gefen-shy', play: 'gefen-play', nap: 'gefen-nap', peek: 'gefen-peek', side: 'gefen-side' },
      moon: 's-gefen' },
    { id: 'kirby', name: 'קירבי', kind: 'cat', sound: 'meow', particle: 'heart', color: '#ffb02e',
      poses: { walk: ['kirby-walk1', 'kirby-walk2', 'kirby-walk3'], sit: 'kirby-sit', happy: 'kirby-happy', shy: 'kirby-shy', play: 'kirby-play', nap: 'kirby-nap', peek: 'kirby-peek', side: 'kirby-side' },
      moon: 's-kirby' },
    { id: 'dixie', name: 'דיקסי', kind: 'cat', sound: 'meow', particle: 'heart', color: '#7fb8ff',
      poses: { walk: ['dixie-walk1', 'dixie-walk2', 'dixie-walk3'], sit: 'dixie-sit', happy: 'dixie-happy', shy: 'dixie-shy', play: 'dixie-play', nap: 'dixie-nap', peek: 'dixie-peek', side: 'dixie-side' },
      moon: 's-dixie' },
    { id: 'roko', name: 'רוקו', kind: 'dog', sound: 'bark', particle: 'paw', color: '#ffd23f',
      poses: { walk: ['roko-walk1', 'roko-walk2', 'roko-walk3'], sit: 'roko-sit', happy: 'roko-happy', shy: 'roko-shy', play: 'roko-play', nap: 'roko-nap', peek: 'roko-peek', side: 'roko-side' },
      moon: 's-roko' },
  ],
  // Seconds of active play between surprise pet visits (random in this range).
  petEncounterEvery: [45, 110],

  // ---- Voice -------------------------------------------------------------
  voice: {
    tts: true,          // use the device's Hebrew text-to-speech when no recording is set
    rate: 1.08,
    pitch: 1.35,          // higher + a bit faster sounds more excited
    autoReadNames: false, // read the 3 country names automatically on every question
    speakButton: true,    // the small round button that reads the 3 names aloud (right to left)
    // Fixed voice lines. `say` = the same words with niqqud for better pronunciation.
    // Add `audio` to use your own recording.
    lines: {
      welcome:      { text: 'שלום תום! בוא נטוס מסביב לעולם!', say: 'שָׁלוֹם תּוֹם! בּוֹא נָטוּס מִסָּבִיב לָעוֹלָם!', audio: null },
      gameOver:     { text: 'איזה מסע! בוא נטוס שוב!', say: 'אֵיזֶה מַסָּע! בּוֹא נָטוּס שׁוּב!', audio: null },
      newRecord:    { text: 'שיא חדש! תום שובר שיאים!', say: 'שִׂיא חָדָשׁ! תּוֹם שׁוֹבֵר שִׂיאִים!', audio: null },
      moonCollected:{ text: 'ירח חדש באוסף!', say: 'יָרֵחַ חָדָשׁ בָּאוֹסֵף!', audio: null },
      takeoff:      { text: 'ממריאים! טסים לחלל!', say: 'מַמְרִיאִים! טָסִים לַחָלָל!', audio: null },
      saturn:       { text: 'שבתאי! הכוכב הכי יפה בחלל!', say: 'שַׁבְּתַאי! הַכּוֹכָב הֲכִי יָפֶה בֶּחָלָל!', audio: null },
      pluto:        { text: 'גילית את המקום הסודי! אריס!', say: 'גִּילִּיתָ אֶת הַמָּקוֹם הַסּוֹדִי! אֶרִיס!', audio: null },
      secret:       { text: 'וואו! מצאת ירח סודי!', say: 'וָאוּ! מָצָאתָ יָרֵחַ סוֹדִי!', audio: null },
      streak:       { text: 'רצף מטורף!', say: 'רֶצֶף מְטוֹרָף!', audio: null },
    },
    // Optional recordings of country names: { il: 'assets/audio/countries/il.mp3', ... }
    countryRecordings: {},
  },

  // ---- Messages (random) ---------------------------------------------------
  messages: {
    success: [
      { text: 'אלוף העולם והגלקסיה!', say: 'אַלּוּף הָעוֹלָם וְהַגָּלַקְסְיָה!', audio: null },
      { text: 'כל הכבוד, תום!', say: 'כׇּל הַכָּבוֹד, תּוֹם!', audio: null },
      { text: 'בול פגיעה, יא תפוח אדמה!', say: 'בּוּל פְּגִיעָה, יָא תַּפּוּחַ אֲדָמָה!', audio: null },
      { text: 'איזה תותח חלל אתה!', say: 'אֵיזֶה תּוֹתַח חָלָל אַתָּה!', audio: null },
      { text: 'גאון עם רישיון לחללית!', say: 'גָּאוֹן עִם רִשָּׁיוֹן לַחֲלָלִית!', audio: null },
      { text: "יוהווו! מסיבת פיג'מות על הירח!", say: "יוּהוּוּוּ! מְסִבַּת פִּיגָ'מוֹת עַל הַיָּרֵחַ!", audio: null },
      { text: 'יששש! עוד מדינה לכיס!', say: 'יֶשְׁשְׁשׁ! עוֹד מְדִינָה לַכִּיס!', audio: null },
      { text: "אמא'לה, איזה מוח!", say: "אִמָּא'לֶה, אֵיזֶה מוֹחַ!", audio: null },
      { text: 'אסטרונאוט מספר אחת!', say: 'אַסְטְרוֹנָאוּט מִסְפָּר אַחַת!', audio: null },
      { text: 'הופה טרללה, תום שיחק אותה!', say: 'הוֹפָּה טְרָלָלָה, תּוֹם שִׂחֵק אוֹתָהּ!', audio: null },
      // from the cat telenovela narrator
      { text: 'די! אתה שחצן!', audio: 'assets/audio/talk/s11-12.mp3' },
      { text: 'הנה אחת שתיים קובי! אלוף!', audio: 'assets/audio/talk/s66.mp3' },
      { text: 'רותח כפרה!', audio: 'assets/audio/talk/s71.mp3' },
    ],
    failure: [
      { text: 'שטויות במיץ ענבים!', say: 'שְׁטוּיוֹת בְּמִיץ עֲנָבִים!', audio: null },
      { text: 'אוי ואבוי, התבלבל לי הפופיק!', say: 'אוֹי וַאֲבוֹי, הִתְבַּלְבֵּל לִי הַפּוּפִּיק!', audio: null },
      { text: 'לא ולא, זה כן? זה לא!', say: 'לֹא וָלֹא, זֶה כֵּן? זֶה לֹא!', audio: null },
      { text: 'אופס בננה! נסה שוב!', say: 'אוּפְּס בָּנָנָה! נַסֵּה שׁוּב!', audio: null },
      { text: 'אבוי לי ולגרביים שלי!', say: 'אֲבוֹי לִי וְלַגַּרְבַּיִם שֶׁלִּי!', audio: null },
      // from the cat telenovela narrator
      { text: 'אמא! בחייך, אין לי כוח!', audio: 'assets/audio/talk/f19.mp3' },
      { text: 'אמא אצלו! מה אני אמרתי לך?', audio: 'assets/audio/talk/f16.mp3' },
    ],
  },

  // ---- Run rules -----------------------------------------------------------
  lives: 3,
  milestoneEvery: 10,

  // ---- Planet milestones + their Power Moons ------------------------------
  // planet: one of mercury venus earth mars jupiter saturn uranus neptune pluto haumea makemake eris
  // 12 stops, one every 10 countries (120 in all). secret: the last one shows as a mystery until reached.
  milestones: [
    { score: 10,  planet: 'mercury',  name: 'כוכב חמה',   moon: { id: 'm-mercury',  name: 'ירח חמה',        color: '#ff9a3c', picture: { planet: 'mercury' }, emblem: 'flame' } },
    { score: 20,  planet: 'venus',    name: 'נוגה',       moon: { id: 'm-venus',    name: 'ירח נוגה',       color: '#ffd84d', picture: { planet: 'venus' }, emblem: 'star' } },
    { score: 30,  planet: 'earth',    name: 'כדור הארץ',  moon: { id: 'm-earth',    name: 'ירח כדור הארץ',  color: '#9be7ff', picture: { planet: 'earth' }, emblem: 'heart' } },
    { score: 40,  planet: 'mars',     name: 'מאדים',      moon: { id: 'm-mars',     name: 'ירח מאדים',      color: '#ff4d4d', picture: { planet: 'mars' }, emblem: 'bolt' } },
    { score: 50,  planet: 'jupiter',  name: 'צדק',        moon: { id: 'm-jupiter',  name: 'ירח צדק',        color: '#ff8c6b', picture: { planet: 'jupiter' }, emblem: 'swirl' } },
    { score: 60,  planet: 'saturn',   name: 'שבתאי',      moon: { id: 'm-saturn',   name: 'ירח שבתאי',      color: '#ffe29a', picture: { planet: 'saturn', rings: true }, emblem: 'rings' }, special: true },
    { score: 70,  planet: 'uranus',   name: 'אורנוס',     moon: { id: 'm-uranus',   name: 'ירח אורנוס',     color: '#6ff3ff', picture: { planet: 'uranus' }, emblem: 'diamond' } },
    { score: 80,  planet: 'neptune',  name: 'נפטון',      moon: { id: 'm-neptune',  name: 'ירח נפטון',      color: '#4f7dff', picture: { planet: 'neptune' }, emblem: 'drop' } },
    { score: 90,  planet: 'pluto',    name: 'פלוטו',      moon: { id: 'm-pluto',    name: 'ירח פלוטו',      color: '#ff8fc8', picture: { planet: 'pluto' }, emblem: 'heart' } },
    { score: 100, planet: 'haumea',   name: 'האומיה',     moon: { id: 'm-haumea',   name: 'ירח האומיה',     color: '#e9f1ff', picture: { planet: 'haumea' }, emblem: 'diamond' } },
    { score: 110, planet: 'makemake', name: 'מאקה־מאקה',  moon: { id: 'm-makemake', name: 'ירח מאקה־מאקה',  color: '#e0784a', picture: { planet: 'makemake' }, emblem: 'star' } },
    { score: 120, planet: 'eris',     name: 'אריס',       moon: { id: 'm-eris',     name: 'ירח אריס',       color: '#cfc8ff', picture: { planet: 'eris' }, emblem: 'star' }, secret: true },
  ],

  // picture: what is drawn inside the moon — { planet }, { flag: 'il' }, { map: 'africa'|'world'|'europe'|... }, { art: 'trophy'|'hearts'|'bolt'|'cat'|'magnifier' }
  // Hidden bonus moons. Conditions are implemented in js/game.js (keyed by id).
  // `hint` is only shown AFTER the moon was found.
  secretMoons: [
    { id: 's-home',    name: 'ירח הבית',            color: '#5ab0ff', picture: { flag: 'il' }, emblem: 'home',    hint: 'מצאת את הדגל של ישראל' },
    { id: 's-africa',  name: 'ירח אפריקה',          color: '#ffb02e', picture: { map: 'africa' }, emblem: 'sun',     hint: '10 מדינות באפריקה במסע אחד' },
    { id: 's-tiny',    name: 'ירח הזעירים',         color: '#b388ff', picture: { art: 'magnifier' }, emblem: 'sparkle', hint: '5 מדינות קטנטנות במסע אחד' },
    { id: 's-record',  name: 'ירח השיא',            color: '#ffd700', picture: { art: 'trophy' }, emblem: 'crown',   hint: 'שברת את השיא שלך' },
    { id: 's-flawless',name: 'ירח המושלם',          color: '#7dffb0', picture: { art: 'hearts' }, emblem: 'shield',  hint: 'הגעת לכוכב בלי לאבד לב' },
    { id: 's-streak',  name: 'ירח הרצף',            color: '#ff5fa2', picture: { art: 'bolt' }, emblem: 'bolt',    hint: '30 תשובות נכונות ברצף' },
    { id: 's-cats',    name: 'ירח החתולים',         color: '#ffa25e', picture: { art: 'cat' }, emblem: 'paw',     hint: 'תפסת חתול בחלל' },
    { id: 's-saturn',  name: 'ירח הטבעת הנסתרת',    color: '#ffefb0', picture: { planet: 'saturn', rings: true }, emblem: 'rings',   hint: 'לחצת על שבתאי במסך הפתיחה' },
    { id: 's-gefen',   name: 'הירח של גפן',          color: '#b388ff', picture: { image: 'assets/pets/moon-gefen.webp' }, hint: 'גפן בחללית!' },
    { id: 's-kirby',   name: 'הירח של קירבי',        color: '#ffb02e', picture: { image: 'assets/pets/moon-kirby.webp' }, hint: 'קירבי בחללית!' },
    { id: 's-dixie',   name: 'הירח של דיקסי',        color: '#7fb8ff', picture: { image: 'assets/pets/moon-dixie.webp' }, hint: 'דיקסי בחללית!' },
    { id: 's-roko',    name: 'הירח של רוקו',         color: '#5fe07a', picture: { image: 'assets/pets/moon-roko.webp' }, hint: 'רוקו בחללית!' },
    { id: 's-friends', name: 'כל החברים שלי!',       color: '#ffd23f', picture: { image: 'assets/pets/moon-friends.webp' }, hint: 'כל החברים בחללית', gold: true },
    { id: 's-shooting',name: 'ירח הכוכב הנופל',      color: '#fff3a0', picture: { art: 'comet' }, hint: 'תפסת כוכב נופל' },
    { id: 's-ufo',     name: 'ירח הצלחת המעופפת',    color: '#7dffb0', picture: { art: 'ufo' }, hint: 'תפסת צלחת מעופפת' },
    { id: 's-alien',   name: 'ירח החייזר',           color: '#9bff6b', picture: { art: 'alien' }, hint: 'מצאת חייזר מאחורי כוכב' },
    { id: 's-mystery', name: 'הירח המסתורי',         color: '#c9a6ff', picture: { art: 'mystery' }, hint: 'תפסת ירח מרחף' },
    // surprise guests: tap them when they pop up on the map, in space or behind a flag
    { id: 's-mario',   name: 'הירח של מריו',         color: '#ff4d4d', picture: { sprite: 'assets/chars/mario-cheer0.webp', pixel: true }, hint: 'תפסת את מריו' },
    { id: 's-astro',   name: 'הירח של אסטרו בוט',        color: '#38e1ff', picture: { sprite: 'assets/chars/astro-big.webp' }, hint: 'תפסת את אסטרו בוט' },
    { id: 's-sonic',   name: 'הירח של סוניק',        color: '#4f7dff', picture: { sprite: 'assets/chars/sonic-cheer0.webp', pixel: true }, hint: 'תפסת את סוניק' },
    { id: 's-chase',   name: 'הירח של צ׳ייס',         color: '#5a8cff', picture: { sprite: 'assets/chars/chase-stand0.webp', pixel: true }, hint: 'תפסת את צ׳ייס' },
    { id: 's-rizzy',   name: 'הירח של גריזי',          color: '#e0a060', picture: { sprite: 'assets/chars/grizzy-face0.webp' }, hint: 'תפסת את גריזי' },
    { id: 's-lemming', name: 'ירח הלמינגס',          color: '#38a8ff', picture: { sprite: 'assets/chars/lemming-cheer0.webp' }, hint: 'תפסת למינג' },
    { id: 's-sponge',  name: 'הירח של בובספוג',      color: '#ffe14d', picture: { sprite: 'assets/chars/sponge-cheer0.webp', pixel: true }, hint: 'תפסת את בובספוג' },
    { id: 's-spyro',   name: 'הירח של ספיירו',        color: '#b07cff', picture: { sprite: 'assets/chars/spyro-stand0.webp', pixel: true }, hint: 'תפסת את ספיירו' },
    { id: 's-crash',   name: 'הירח של קראש',          color: '#ff8a3c', picture: { sprite: 'assets/chars/crash-stand0.webp', pixel: true }, hint: 'תפסת את קראש' },
    { id: 's-tomcat',  name: 'הירח של טום',           color: '#9fb0c8', picture: { sprite: 'assets/chars/tomcat-stand0.webp' }, hint: 'תפסת את טום החתול' },
    { id: 's-jerry',   name: 'הירח של ג׳רי',          color: '#d98a4a', picture: { sprite: 'assets/chars/jerry-stand0.webp', pixel: true }, hint: 'תפסת את ג׳רי העכבר' },
    { id: 's-basket',  name: 'ירח הסלים',            color: '#ff9a3c', picture: { art: 'hoop' }, hint: '10 סלים בחללית' },
    // shop collections
    { id: 's-stickers5',   name: 'ירח המדבקות',        color: '#ff8fc8', picture: { flag: 'il' }, hint: '5 מדבקות דגלים בחללית' },
    { id: 's-stickers50',  name: 'ירח אלבום הדגלים',    color: '#7fd8ff', picture: { flag: 'br' }, hint: '50 מדבקות דגלים בחללית' },
    { id: 's-stickers100', name: 'ירח מאה הדגלים',      color: '#4dffea', picture: { flag: 'jp' }, hint: '100 מדבקות דגלים בחללית' },
    { id: 's-statues5',    name: 'ירח האספן',          color: '#ffb02e', picture: { landmark: 'eiffel' }, hint: '5 פסלים בחללית' },
    { id: 's-statues',     name: 'ירח המוזיאון',        color: '#c9a6ff', picture: { landmark: 'pisa' }, hint: 'כל הפסלים בחללית' },
    { id: 's-wonders',     name: 'ירח שבעת הפלאות',     color: '#ffd23f', picture: { landmark: 'tajmahal' }, hint: 'כל 7 פלאי תבל בחללית' },
    { id: 's-world',   name: 'ירח כל העולם',        color: '#4dffea', picture: { map: 'world' }, emblem: 'globe',   hint: 'זיהית את כל המדינות בעולם', mega: true },
  ],

  // ---- Surprise celebrations ----------------------------------------------
  celebrations: {
    chance: 0.12,   // chance after a correct answer
    minGap: 6,      // at least this many answers between two surprises
    // animation: dance | run | fly | bounce | peek | float | ride | chase
    // weight: higher = appears more often. rare: true = special rare surprise.
    // image: null = built-in original art, or your own transparent image path.
    characters: [
      { id: 'robot',  name: 'בוטי',     art: 'robot',  image: null, animation: 'dance',  weight: 4 },
      { id: 'alien',  name: 'גלגלון',   art: 'alien',  image: null, animation: 'bounce', weight: 4 },
      { id: 'pup',    name: 'צ׳יפס',    art: 'pup',    image: null, animation: 'peek',   weight: 3 },
      { id: 'cats',   name: 'cats',     art: 'catsShip', image: null, animation: 'ride', weight: 1, rare: true, catchable: true },
      { id: 'parade', name: 'מצעד',     art: 'parade', image: null, animation: 'parade', weight: 0.6, rare: true },
      { id: 'gold',   name: 'גשם כוכבים', art: 'starRain', image: null, animation: 'rain', weight: 0.8, rare: true },
      // Surprise slots for your own character pictures (transparent PNG in assets/characters).
      // They only appear once `image` is set.
      { id: 'guest1', name: '', image: null, needsImage: true, animation: 'bounce', weight: 4 },
      { id: 'guest2', name: '', image: null, needsImage: true, animation: 'dance', weight: 4 },
      // Add your own, e.g.:
      // { id: 'hero', name: 'הגיבור', image: 'assets/characters/hero.png', animation: 'bounce', weight: 3 },
    ],
  },

  // Countries: 193 UN members + Vatican are always included.
  // Optional extras with flags and map support: 'xk' (Kosovo), 'tw' (Taiwan), 'ps' (Palestine).
  extraCountries: [],
  // Override any Hebrew country name: { gb: 'אנגליה' }
  nameOverrides: {},
  // how the voice should say a word (niqqud), wherever it appears in a sentence
  sayWords: { 'ספיירו': 'סְפַּיְרוֹ', 'קראש': 'קְרָאשׁ', 'בובספוג': 'בּוֹבְּסְפוֹג', 'ג׳רי': 'גֶ׳רִי', // how the voice should say names (niqqud), applied to whole words
    'פרו': 'פֶּרוּ',
    'הלמינגס': 'הַלֶּמִינְגְס',
    'למינג': 'לֶמִינְג',
    'הלמינגז': 'הַלֶּמִינְגְס',
    'קפריסין': 'קַפְרִיסִין',
    'קמרון': 'קָמֶרוּן',
    'קמבודיה': 'קַמְבּוֹדְיָה',
    'קנדה': 'קָנָדָה',
    'גבון': 'גָּבּוֹן',
    'בנין': 'בֶּנִין',
    'בהוטן': 'בְּהוּטָן',
    'בליז': 'בֶּלִיז',
    'ברבדוס': 'בַּרְבָּדוֹס',
    'בהאמה': 'בָּהָאמָה',
    'בחריין': 'בַּחְרֵיְן',
    'בוצוואנה': 'בּוֹצְוָואנָה',
    'בורונדי': 'בּוּרוּנְדִּי',
    'כף ורדה': 'כֵּף וֶרְדֶה',
    'קומורו': 'קוֹמוֹרוֹ',
    'קונגו הדמוקרטית': 'קוֹנְגּוֹ הַדֵּמוֹקְרָטִית',
    'קונגו': 'קוֹנְגּוֹ',
    'קוסטה ריקה': 'קוֹסְטָה רִיקָה',
    'ג׳יבוטי': 'גִ׳יבּוּטִי',
    'דומיניקה': 'דּוֹמִינִיקָה',
    'הרפובליקה הדומיניקנית': 'הָרֶפּוּבְּלִיקָה הַדּוֹמִינִיקָנִית',
    'אקוודור': 'אֶקְוָודוֹר',
    'אל סלבדור': 'אֶל סַלְבָדוֹר',
    'גינאה המשוונית': 'גִּינֵאָה הַמַּשְׁוָונִית',
    'גינאה ביסאו': 'גִּינֵאָה בִּיסָאוּ',
    'גינאה': 'גִּינֵאָה',
    'אריתריאה': 'אֶרִיתְרֵיאָה',
    'אסוואטיני': 'אֶסְוָואטִינִי',
    'פיג׳י': 'פִיגִ׳י',
    'גמביה': 'גַּמְבְּיָה',
    'גאורגיה': 'גֵּאוֹרְגְיָה',
    'גאנה': 'גָּאנָה',
    'גרנדה': 'גְּרֶנָדָה',
    'גואטמלה': 'גְּוָואטֶמָלָה',
    'גיאנה': 'גָּיָאנָה',
    'האיטי': 'הָאִיטִי',
    'הונדורס': 'הוֹנְדּוּרָס',
    'עיראק': 'עִירָאק',
    'קזחסטן': 'קַזַחְסְטָן',
    'קניה': 'קֶנְיָה',
    'קיריבאטי': 'קִירִיבָּטִי',
    'כווית': 'כֻּוֵויְת',
    'קירגיזסטן': 'קִירְגִיזְסְטָן',
    'לאוס': 'לָאוֹס',
    'לטביה': 'לַטְבִיָה',
    'לסוטו': 'לֶסוֹטוֹ',
    'ליבריה': 'לִיבֶּרְיָה',
    'לוב': 'לוּב',
    'ליכטנשטיין': 'לִיכְטֶנְשְׁטַיְן',
    'ליטא': 'לִיטָא',
    'מדגסקר': 'מָדָגַסְקָר',
    'מלאווי': 'מָלָאוִוי',
    'מלזיה': 'מָלֶזְיָה',
    'המלדיביים': 'הַמַּלְדִּיבִים',
    'מאלי': 'מָאלִי',
    'מלטה': 'מַלְטָה',
    'איי מרשל': 'אִיֵּי מַרְשָׁל',
    'מאוריטניה': 'מָאוּרִיטַנְיָה',
    'מאוריציוס': 'מָאוּרִיצְיוּס',
    'מיקרונזיה': 'מִיקְרוֹנֶזְיָה',
    'מולדובה': 'מוֹלְדוֹבָה',
    'מונקו': 'מוֹנָקוֹ',
    'מונגוליה': 'מוֹנְגּוֹלְיָה',
    'מונטנגרו': 'מוֹנְטֶנֶגְרוֹ',
    'מרוקו': 'מָרוֹקוֹ',
    'מוזמביק': 'מוֹזַמְבִּיק',
    'מיאנמר': 'מְיָאנְמָר',
    'נמיביה': 'נָמִיבְּיָה',
    'נאורו': 'נָאוּרוּ',
    'נפאל': 'נֶפָּאל',
    'ניקרגואה': 'נִיקָרָגְוָואָה',
    'ניז׳ר': 'נִיזֶ׳ר',
    'ניגריה': 'נִיגֶרְיָה',
    'עומאן': 'עוֹמָאן',
    'פלאו': 'פָּלָאוּ',
    'פנמה': 'פָּנָמָה',
    'פפואה גינאה החדשה': 'פַּפּוּאָה גִּינֵאָה הַחֲדָשָׁה',
    'פרגוואי': 'פָּרָגְוַואי',
    'קטאר': 'קָטָאר',
    'רואנדה': 'רוּאַנְדָּה',
    'סנט קיטס ונוויס': 'סֶנְט קִיטְס וְנֶוִויס',
    'סנט לוסיה': 'סֶנְט לוּסְיָה',
    'סנט וינסנט': 'סֶנְט וִינְסֶנְט',
    'סמואה': 'סָמוֹאָה',
    'סן מרינו': 'סָן מָרִינוֹ',
    'סאו טומה ופרינסיפה': 'סָאוֹ טוֹמֶה וּפְּרִינְסִיפֶּה',
    'סנגל': 'סֶנֶגָל',
    'סרביה': 'סֶרְבְּיָה',
    'סיישל': 'סֵיישֶׁל',
    'סיירה לאונה': 'סְיֶירָה לֵאוֹנֶה',
    'סלובקיה': 'סְלוֹבַקְיָה',
    'סלובניה': 'סְלוֹבֶנְיָה',
    'איי שלמה': 'אִיֵּי שְׁלֹמֹה',
    'סומליה': 'סוֹמַלְיָה',
    'סרי לנקה': 'סְרִי לַנְקָה',
    'דרום סודן': 'דְּרוֹם סוּדָן',
    'סודן': 'סוּדָן',
    'סורינם': 'סוּרִינָם',
    'טג׳יקיסטן': 'טָגִ׳יקִיסְטָן',
    'טנזניה': 'טַנְזַנְיָה',
    'טוגו': 'טוֹגוֹ',
    'טונגה': 'טוֹנְגָּה',
    'טרינידד וטובגו': 'טְרִינִידָד וְטוֹבָּגוֹ',
    'טוניסיה': 'טוּנִיסְיָה',
    'טורקמניסטן': 'טוּרְקְמֶנִיסְטָן',
    'טובאלו': 'טוּבָלוּ',
    'אוגנדה': 'אוּגַנְדָּה',
    'אורוגוואי': 'אוּרוּגְוַואי',
    'אוזבקיסטן': 'אוּזְבֶּקִיסְטָן',
    'ונואטו': 'וָנוּאָטוּ',
    'ונצואלה': 'וֶנֶצוּאֶלָה',
    'וייטנאם': 'וְיֶטְנָאם',
    'תימן': 'תֵּימָן',
    'זמביה': 'זַמְבְּיָה',
    'זימבבואה': 'זִימְבַּבְּוֶה',
    'הוותיקן': 'הַוָּתִיקָן',
    'קוסובו': 'קוֹסוֹבוֹ',
    'טאיוואן': 'טַאיְוָואן',
    'אנדורה': 'אַנְדּוֹרָה',
    'אנגולה': 'אַנְגּוֹלָה',
    'אנטיגואה וברבודה': 'אַנְטִיגְוָואָה וּבַּרְבּוּדָה',
    'ארמניה': 'אַרְמֶנְיָה',
    'אזרבייג׳ן': 'אָזֶרְבַּיְגָ׳ן',
    'בנגלדש': 'בַּנְגְּלָדֶשׁ',
    'בלארוס': 'בֶּלָארוּס',
    'בוליביה': 'בּוֹלִיבְיָה',
    'בוסניה והרצגובינה': 'בּוֹסְנְיָה וְהֶרְצֶגוֹבִינָה',
    'ברוניי': 'בְּרוּנַיי',
    'בורקינה פאסו': 'בּוּרְקִינָה פָאסוֹ',
    'מרכז אפריקה': 'מֶרְכַּז אַפְרִיקָה',
    'צ׳אד': 'צָ׳אד',
    'קולומביה': 'קוֹלוֹמְבְּיָה',
    'קרואטיה': 'קְרוֹאַטְיָה',
    'קובה': 'קוּבָּה',
    'מזרח טימור': 'מִזְרַח טִימוֹר',
    'אסטוניה': 'אֶסְטוֹנְיָה',
    'אתיופיה': 'אֶתְיוֹפְּיָה',
    'פינלנד': 'פִינְלַנְד',
    'אלבניה': 'אַלְבַּנְיָה',
    'אלג׳יריה': 'אַלְגִ׳ירְיָה',
    'אפגניסטן': 'אַפְגָנִיסְטָן',
    'איסלנד': 'אִיסְלַנְד',
    'אינדונזיה': 'אִינְדּוֹנֶזְיָה',
    'אירלנד': 'אִירְלַנְד',
    'ג׳מייקה': 'גָ׳מַייקָה',
    'לבנון': 'לְבָנוֹן',
    'מקסיקו': 'מֶקְסִיקוֹ',
    'צפון קוריאה': 'צְפוֹן קוֹרֵיאָה',
    'דרום קוריאה': 'דְּרוֹם קוֹרֵיאָה',
    'מקדוניה הצפונית': 'מָקֶדוֹנְיָה הַצְּפוֹנִית',
    'נורווגיה': 'נוֹרְבֶגְיָה',
    'פקיסטן': 'פָּקִיסְטָן',
    'הפיליפינים': 'הַפִילִיפִּינִים',
    'פולין': 'פּוֹלִין',
    'פורטוגל': 'פּוֹרְטוּגָל',
    'רומניה': 'רוֹמַנְיָה',
    'ערב הסעודית': 'עֲרָב הַסְּעוּדִית',
    'סינגפור': 'סִינְגָּפּוּר',
    'שוודיה': 'שְׁוֶדְיָה',
    'שווייץ': 'שְׁוַויְץ',
    'סוריה': 'סוּרְיָה',
    'תאילנד': 'תָּאִילַנְד',
    'טורקיה': 'טוּרְקִיָה',
    'אוקראינה': 'אוּקְרָאִינָה',
    'איחוד האמירויות': 'אִיחוּד הָאֲמִירוּיוֹת',
    'בריטניה': 'בְּרִיטַנְיָה',
    'ארצות הברית': 'אַרְצוֹת הַבְּרִית',
    'הולנד': 'הוֹלַנְד',
    'ניו זילנד': 'נְיוּ זִילַנְד',
    'הונגריה': 'הוּנְגַרְיָה',
    'צ׳כיה': 'צֶ׳כְיָה',
    'דנמרק': 'דֶּנְמַרְק',
    'יוון': 'יָוָן',
    'גרמניה': 'גֶּרְמַנְיָה',
    'חוף השנהב': 'חוֹף הַשֶּׁנְהָב',
    'אוסטריה': 'אוֹסְטְרִיָה',
    'אוסטרליה': 'אוֹסְטְרַלְיָה',
    'ארגנטינה': 'אַרְגֶּנְטִינָה',
    'בולגריה': 'בּוּלְגַרְיָה',
    'צ׳ילה': 'צִ׳ילֶה',
    'איטליה': 'אִיטַלְיָה',
    'לוקסמבורג': 'לוּקְסֶמְבּוּרְג',
    'דרום אפריקה': 'דְּרוֹם אַפְרִיקָה',
  },
};
