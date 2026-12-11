/* The shop: everything Tom can buy with his coins, and what earns coins.
   Statues stand on a turning shelf in his spaceship room (plus the 7 wonders of the world);
   colours repaint the room or the spaceship; flag stickers go on the room walls (any country
   he has found). Collecting sets brings secret moons. Facts are short, true and kid-sized. */
window.KQ = window.KQ || {};
KQ.SHOP = {
  earn: { correct: 2, surprise: 1, milestone: 5, moon: 10 },   // moon coins are added in storage.js
  prices: { statue: 50, wonder: 80, sticker: 30, color: 30 },
  basketGoal: 10,                                              // baskets for the secret basket moon

  statues: [
    { id: 'st-eiffel',      art: 'eiffel',      name: 'מגדל אייפל',          country: 'fr', fact: 'מגדל אייפל בפריז גבוה יותר מ־300 מטר – בערך כמו 80 קומות אחת על השנייה!' },
    { id: 'st-pyramids',    art: 'pyramids',    name: 'הפירמידות',            country: 'eg', fact: 'הפירמידות במצרים נבנו לפני יותר מ־4,000 שנה, מאבנים ענקיות!' },
    { id: 'st-liberty',     art: 'liberty',     name: 'פסל החירות',           country: 'us', fact: 'פסל החירות בניו יורק היה מתנה מצרפת לארצות הברית.' },
    { id: 'st-bigben',      art: 'bigben',      name: 'ביג בן',               country: 'gb', fact: 'ביג בן בלונדון הוא בעצם השם של הפעמון הגדול שבתוך מגדל השעון!' },
    { id: 'st-fuji',        art: 'fuji',        name: 'הר פוג׳י',             country: 'jp', fact: 'הר פוג׳י הוא ההר הגבוה ביותר ביפן – והוא הר געש!' },
    { id: 'st-windmill',    art: 'windmill',    name: 'טחנת רוח',             country: 'nl', fact: 'בהולנד יש הרבה טחנות רוח. פעם עזרו בעזרתן לשאוב מים מהאדמה.' },
    { id: 'st-pisa',        art: 'pisa',        name: 'מגדל פיזה',            country: 'it', fact: 'מגדל פיזה באיטליה עקום! הוא נוטה הצידה כבר מאות שנים ולא נופל.' },
    { id: 'st-opera',       art: 'opera',       name: 'בית האופרה של סידני',  country: 'au', fact: 'בית האופרה בסידני שבאוסטרליה נראה כמו מפרשים לבנים של סירה.' },
    { id: 'st-basil',       art: 'basil',       name: 'כנסיית וסילי הקדוש',   country: 'ru', fact: 'במוסקבה שברוסיה יש כנסייה עם כיפות צבעוניות שנראות כמו סוכריות!' },
    { id: 'st-burj',        art: 'burj',        name: 'בורג׳ ח׳ליפה',         country: 'ae', fact: 'בורג׳ ח׳ליפה בדובאי הוא הבניין הגבוה ביותר בעולם – יותר מ־800 מטר!' },
    { id: 'st-kotel',       art: 'kotel',       name: 'הכותל המערבי',         country: 'il', fact: 'הכותל המערבי בירושלים בנוי מאבנים ענקיות ועתיקות מאוד.' },
    { id: 'st-parthenon',   art: 'parthenon',   name: 'הפרתנון',              country: 'gr', fact: 'הפרתנון באתונה שביוון הוא מקדש עתיק עם הרבה עמודים, שנבנה לפני כמעט 2,500 שנה.' },
    { id: 'st-moai',        art: 'moai',        name: 'פסלי המואי',           country: 'cl', fact: 'באי הפסחא ששייך לצ׳ילה יש מאות פסלי ראשים ענקיים מאבן.' },
    { id: 'st-brandenburg', art: 'brandenburg', name: 'שער ברנדנבורג',        country: 'de', fact: 'על הגג של שער ברנדנבורג בברלין שבגרמניה יש עגלה עם ארבעה סוסים!' },
    { id: 'st-goldengate',  art: 'goldengate',  name: 'גשר שער הזהב',         country: 'us', fact: 'גשר שער הזהב בסן פרנסיסקו צבוע בכתום־אדום, כדי שיראו אותו גם בערפל!' },
    { id: 'st-angkor',      art: 'angkor',      name: 'אנגקור ואט',           country: 'kh', fact: 'אנגקור ואט בקמבודיה הוא המקדש הגדול ביותר בעולם, ומסביבו יש תעלת מים.' },
    { id: 'st-sphinx',      art: 'sphinx',      name: 'הספינקס',              country: 'eg', fact: 'הספינקס במצרים הוא פסל ענק של אריה עם ראש של אדם, ליד הפירמידות.' },
    { id: 'st-atomium',     art: 'atomium',     name: 'האטומיום',             country: 'be', fact: 'האטומיום בבריסל שבבלגיה בנוי מכדורי מתכת ענקיים, ואפשר להיכנס לתוכם!' },
    { id: 'st-cntower',     art: 'cntower',     name: 'מגדל סי־אן',           country: 'ca', fact: 'מגדל סי־אן בטורונטו שבקנדה גבוה מאוד, ולמעלה יש רצפה מזכוכית שאפשר לעמוד עליה!' },
    { id: 'st-stonehenge',  art: 'stonehenge',  name: 'סטונהנג׳',             country: 'gb', fact: 'בסטונהנג׳ באנגליה יש אבנים ענקיות שעומדות במעגל כבר אלפי שנים.' },
  ],

  // the 7 wonders of the world (a special shelf section, more expensive; all 7 bring a secret moon)
  wonders: [
    { id: 'wd-greatwall',   art: 'greatwall',   name: 'החומה הסינית',         country: 'cn', fact: 'החומה הסינית ארוכה מאוד מאוד – אלפי קילומטרים של חומה!' },
    { id: 'wd-petra',       art: 'petra',       name: 'פטרה',                 country: 'jo', fact: 'בפטרה שבירדן חצבו לפני אלפיים שנה בניינים שלמים בתוך סלע ורוד!' },
    { id: 'wd-colosseum',   art: 'colosseum',   name: 'הקולוסיאום',           country: 'it', fact: 'הקולוסיאום ברומא הוא זירה עתיקה שנבנתה לפני כמעט 2,000 שנה.' },
    { id: 'wd-chichenitza', art: 'mayan',       name: 'צ׳יצ׳ן איצה',           country: 'mx', fact: 'במקסיקו יש פירמידות עתיקות שבנו אנשי המאיה, והגדולה בהן נמצאת בצ׳יצ׳ן איצה.' },
    { id: 'wd-machupicchu', art: 'machupicchu', name: 'מאצ׳ו פיצ׳ו',           country: 'pe', fact: 'מאצ׳ו פיצ׳ו היא עיר עתיקה שבנו האינקה על הר גבוה בפרו.' },
    { id: 'wd-tajmahal',    art: 'tajmahal',    name: 'טאג׳ מהאל',            country: 'in', fact: 'הטאג׳ מהאל בהודו בנוי משיש לבן ונוצץ.' },
    { id: 'wd-christ',      art: 'christ',      name: 'הפסל על ההר בריו',     country: 'br', fact: 'על הר גבוה בריו דה ז׳נרו שבברזיל עומד פסל ענק שפותח את הידיים לצדדים.' },
  ],

  // colours for the inside of the spaceship room (the first one is free)
  colors: [
    { id: 'blue',   name: 'כחול חלל',      wall: ['#1c2a6e', '#121a4c'], floor: ['#3a4a9a', '#24306e'], line: '#5a6cc8', free: true },
    { id: 'purple', name: 'סגול גלקסיה',   wall: ['#3d1c6e', '#22104c'], floor: ['#6a3aa8', '#43207a'], line: '#a77bff' },
    { id: 'pink',   name: 'ורוד ממתק',     wall: ['#7a2a62', '#4c1240'], floor: ['#c4508f', '#8a2c66'], line: '#ff8fc8' },
    { id: 'green',  name: 'ירוק חייזר',    wall: ['#14604a', '#0b3a2c'], floor: ['#2f9a5c', '#1d6a3c'], line: '#7dffb0' },
    { id: 'orange', name: 'כתום שקיעה',    wall: ['#8a3a14', '#5a200a'], floor: ['#d0702a', '#9a4a14'], line: '#ffb02e' },
    { id: 'gold',   name: 'זהב מלכותי',    wall: ['#6e5410', '#43320a'], floor: ['#c89a2a', '#8a6a14'], line: '#ffd23f' },
    { id: 'red',    name: 'אדום מאדים',    wall: ['#7a1c1c', '#4a0e0e'], floor: ['#c03a3a', '#842222'], line: '#ff6b6b' },
    { id: 'teal',   name: 'טורקיז ים',     wall: ['#0e5a6e', '#073a4c'], floor: ['#1f93a8', '#126478'], line: '#4dffea' },
    { id: 'night',  name: 'שחור כוכבים',   wall: ['#0d0f24', '#05060f'], floor: ['#262a52', '#151838'], line: '#8a94ff', stars: true },
  ],

  // colours for the spaceship itself (red is the original and free)
  shipColors: [
    { id: 'red',    name: 'אדום מקורי',  swatch: '#e8402f', free: true },
    { id: 'blue',   name: 'כחול',        swatch: '#2f6de8' },
    { id: 'purple', name: 'סגול',        swatch: '#8a3fe0' },
    { id: 'pink',   name: 'ורוד',        swatch: '#ff5fa2' },
    { id: 'green',  name: 'ירוק',        swatch: '#2fb84a' },
    { id: 'orange', name: 'כתום',        swatch: '#ff8c2a' },
    { id: 'gold',   name: 'זהב',         swatch: '#e8c23a' },
    { id: 'teal',   name: 'טורקיז',      swatch: '#1fc6c0' },
    { id: 'black',  name: 'שחור',        swatch: '#30303a' },
  ],

  // collections that bring a secret moon (ids are in config.secretMoons)
  sets: [
    { moon: 's-wonders',  kind: 'wonders',  count: 'all' },
    { moon: 's-statues5', kind: 'statues',  count: 5 },
    { moon: 's-statues',  kind: 'statues',  count: 'all' },
    { moon: 's-stickers5', kind: 'stickers', count: 5 },
    { moon: 's-stickers50', kind: 'stickers', count: 50 },
    { moon: 's-stickers100', kind: 'stickers', count: 100 },
  ],
};
