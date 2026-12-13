/* The shop: everything Tom can buy with his coins, and what earns coins.
   Statues stand on a turning shelf in his spaceship room (plus the 7 wonders of the world);
   colours repaint the room or the spaceship; flag stickers go on the room walls (any country
   he has found). Collecting sets brings secret moons. Facts are short, true and kid-sized. */
window.KQ = window.KQ || {};
KQ.SHOP = {
  earn: { correct: 2, surprise: 1, milestone: 5, moon: 10 },   // moon coins are added in storage.js
  prices: { statue: 50, wonder: 80, nature: 80, sticker: 30, color: 30 },
  basketGoal: 10,                                              // baskets for the secret basket moon

  statues: [
    { id: 'st-eiffel',      art: 'eiffel',      name: 'מגדל אייפל',          country: 'fr', fact: 'מגדל אייפל בפריז גבוה יותר מ־300 מטר – בערך כמו 80 קומות אחת על השנייה!' },
    { id: 'st-pyramids',    art: 'pyramids',    name: 'הפירמידות',            country: 'eg', fact: 'הפירמידות במצרים נבנו לפני יותר מ־4,000 שנה, מאבנים ענקיות!' },
    { id: 'st-liberty',     art: 'liberty',     name: 'פסל החירות', city: 'ניו יורק', country: 'us', fact: 'פסל החירות בניו יורק היה מתנה מצרפת לארצות הברית.' },
    { id: 'st-bigben',      art: 'bigben',      name: 'ביג בן',               country: 'gb', fact: 'ביג בן בלונדון הוא בעצם השם של הפעמון הגדול שבתוך מגדל השעון!' },
    { id: 'st-fuji',        art: 'fuji',        name: 'הר פוג׳י',             country: 'jp', fact: 'הר פוג׳י הוא ההר הגבוה ביותר ביפן – והוא הר געש!' },
    { id: 'st-windmill',    art: 'windmill',    name: 'טחנת רוח',             country: 'nl', fact: 'בהולנד יש הרבה טחנות רוח. פעם עזרו בעזרתן לשאוב מים מהאדמה.' },
    { id: 'st-pisa',        art: 'pisa',        name: 'מגדל פיזה',            country: 'it', fact: 'מגדל פיזה באיטליה עקום! הוא נוטה הצידה כבר מאות שנים ולא נופל.' },
    { id: 'st-opera',       art: 'opera',       name: 'בית האופרה של סידני',  country: 'au', fact: 'בית האופרה בסידני שבאוסטרליה נראה כמו מפרשים לבנים של סירה.' },
    { id: 'st-basil',       art: 'basil',       name: 'כנסיית וסילי הקדוש',   country: 'ru', fact: 'במוסקבה שברוסיה יש כנסייה עם כיפות צבעוניות שנראות כמו סוכריות!' },
    { id: 'st-burj',        art: 'burj',        name: 'בורג׳ ח׳ליפה',         country: 'ae', fact: 'בורג׳ ח׳ליפה בדובאי הוא הבניין הגבוה ביותר בעולם – יותר מ־800 מטר!' },
    { id: 'st-kotel',       art: 'kotel',       name: 'הכותל המערבי',         country: 'il', fact: 'הכותל המערבי בירושלים בנוי מאבנים ענקיות ועתיקות מאוד.' },
    { id: 'st-parthenon',   art: 'parthenon',   name: 'האקרופוליס',              country: 'gr', fact: 'הפרתנון באתונה שביוון הוא מקדש עתיק עם הרבה עמודים, שנבנה לפני כמעט 2,500 שנה.' },
    { id: 'st-moai',        art: 'moai',        name: 'פסלי המואי',           country: 'cl', fact: 'באי הפסחא ששייך לצ׳ילה יש מאות פסלי ראשים ענקיים מאבן.' },
    { id: 'st-brandenburg', art: 'brandenburg', name: 'שער ברנדנבורג',        country: 'de', fact: 'על הגג של שער ברנדנבורג בברלין שבגרמניה יש עגלה עם ארבעה סוסים!' },
    { id: 'st-goldengate',  art: 'goldengate',  name: 'גשר שער הזהב', city: 'סן פרנסיסקו', country: 'us', fact: 'גשר שער הזהב בסן פרנסיסקו צבוע בכתום־אדום, כדי שיראו אותו גם בערפל!' },
    { id: 'st-angkor',      art: 'angkor',      name: 'אנגקור ואט',           country: 'kh', fact: 'אנגקור ואט בקמבודיה הוא המקדש הגדול ביותר בעולם, ומסביבו יש תעלת מים.' },
    { id: 'st-sphinx',      art: 'sphinx',      name: 'הספינקס',              country: 'eg', fact: 'הספינקס במצרים הוא פסל ענק של אריה עם ראש של אדם, ליד הפירמידות.' },
    { id: 'st-atomium',     art: 'atomium',     name: 'האטומיום',             country: 'be', fact: 'האטומיום בבריסל שבבלגיה בנוי מכדורי מתכת ענקיים, ואפשר להיכנס לתוכם!' },
    { id: 'st-cntower', retired: true,     art: 'cntower',     name: 'מגדל סי־אן',           country: 'ca', fact: 'מגדל סי־אן בטורונטו שבקנדה גבוה מאוד, ולמעלה יש רצפה מזכוכית שאפשר לעמוד עליה!' },
    { id: 'st-stonehenge',  art: 'stonehenge',  name: 'סטונהנג׳',             country: 'gb', fact: 'בסטונהנג׳ באנגליה יש אבנים ענקיות שעומדות במעגל כבר אלפי שנים.' },
    { id: 'st-towerbridge', art: 'towerbridge', name: 'גשר המגדלים', country: 'gb', fact: 'גשר המגדלים בלונדון נפתח באמצע כדי שאוניות גבוהות יוכלו לעבור!' },
    { id: 'st-arc', art: 'arc', name: 'שער הניצחון', country: 'fr', fact: 'שער הניצחון בפריז הוא קשת אבן ענקית, ומסביבו מסתובבות המון מכוניות.' },
    { id: 'st-sagrada', art: 'sagrada', name: 'סגרדה פמיליה', country: 'es', fact: 'סגרדה פמיליה בברצלונה שבספרד היא כנסייה שבונים אותה כבר יותר מ־140 שנה!' },
    { id: 'st-castle', art: 'castle', name: 'טירת נוישוונשטיין', country: 'de', fact: 'טירת נוישוונשטיין בגרמניה נראית כמו טירה מאגדה, עם מגדלים וגגות כחולים.' },
    { id: 'st-tokyotower', retired: true, art: 'tokyotower', name: 'מגדל טוקיו', country: 'jp', fact: 'מגדל טוקיו ביפן צבוע בכתום ולבן, כדי שמטוסים יראו אותו טוב.' },
    { id: 'st-petronas', art: 'petronas', name: 'מגדלי פטרונס', country: 'my', fact: 'מגדלי פטרונס במלזיה הם שני מגדלים תאומים, ויש ביניהם גשר באמצע!' },
    { id: 'st-empire', art: 'empire', name: 'האמפייר סטייט בילדינג', city: 'ניו יורק', country: 'us', fact: 'האמפייר סטייט בילדינג בניו יורק יש לו 102 קומות!' },
    { id: 'st-spaceneedle', art: 'spaceneedle', name: 'מחט החלל', city: 'סיאטל', country: 'us', fact: 'מחט החלל בסיאטל נראית כמו צלחת מעופפת על רגליים גבוהות.' },
    { id: 'st-forbidden', art: 'forbidden', name: 'העיר האסורה', country: 'cn', fact: 'העיר האסורה בבייג׳ינג שבסין היא ארמון ענק של קיסרים, עם גגות צהובים.' },
    { id: 'st-torii', retired: true, art: 'torii', name: 'השער האדום במים', country: 'jp', fact: 'ביפן יש שער אדום ענק שעומד בתוך הים, וכשיש גאות הוא נראה כאילו הוא צף!' },
    { id: 'st-hagia', art: 'hagia', name: 'איה סופיה', country: 'tr', fact: 'איה סופיה באיסטנבול שבטורקיה היא בניין עתיק עם כיפה ענקית ומגדלים צרים.' },
    { id: 'st-tablemtn', retired: true, art: 'tablemtn', name: 'הר השולחן', country: 'za', fact: 'הר השולחן בדרום אפריקה שטוח למעלה כמו שולחן, ולפעמים ענן מכסה אותו כמו מפה!' },
    { id: 'st-victoria', art: 'victoria', name: 'מפלי ויקטוריה', country: 'zw', fact: 'מפלי ויקטוריה באפריקה כל כך גדולים, שהרסס שלהם נראה מרחוק כמו עשן.' },
    { id: 'st-uluru', art: 'uluru', name: 'אולורו', country: 'au', fact: 'אולורו באוסטרליה הוא סלע ענק ואדום באמצע המדבר, והוא משנה צבע בשקיעה!' },
    { id: 'st-matterhorn', retired: true, art: 'matterhorn', name: 'המטרהורן', country: 'ch', fact: 'המטרהורן בשווייץ הוא הר מחודד ומושלג שנראה כמו משולש ענק.' },
    { id: 'st-kilimanjaro', art: 'kilimanjaro', name: 'הר קילימנג׳רו', country: 'tz', fact: 'הר קילימנג׳רו בטנזניה הוא ההר הגבוה ביותר באפריקה, ויש שלג על הפסגה שלו!' },
    { id: 'st-marinabay', art: 'marinabay', name: 'מרינה ביי סנדס', country: 'sg', fact: 'בסינגפור יש שלושה מגדלים עם ספינה ענקית על הגג, ויש שם בריכה למעלה!' },
    { id: 'st-pearltower', retired: true, art: 'pearltower', name: 'מגדל הפנינה', country: 'cn', fact: 'מגדל הפנינה בשנגחאי שבסין יש עליו כדורים ורודים ענקיים כמו פנינים.' },
    { id: 'st-davidtower', retired: true, art: 'davidtower', name: 'מגדל דוד', country: 'il', fact: 'מגדל דוד בירושלים הוא מצודה עתיקה ליד שער יפו.' },
    { id: 'st-stmichel', retired: true, art: 'stmichel', name: 'מון סן מישל', country: 'fr', fact: 'מון סן מישל בצרפת הוא אי קטן עם מנזר, ובגאות הים מקיף אותו מכל הצדדים!' },
    // set 3 (Dec 2026)
    { id: 'st-dome', art: 'dome', name: 'כיפת הזהב', country: 'il', fact: 'כיפת הזהב בירושלים מצופה בזהב אמיתי, והיא נוצצת מכל מקום בעיר!' },
    { id: 'st-deadsea', art: 'deadsea', name: 'ים המלח', country: 'il', fact: 'ים המלח הוא המקום הכי נמוך בעולם, והמים שלו כל כך מלוחים שאפשר לצוף בהם בלי לשחות!' },
    { id: 'st-masada', art: 'masada', name: 'מצדה', country: 'il', fact: 'מצדה היא מבצר עתיק על הר שטוח במדבר, ואפשר לעלות אליו בשביל הנחש!' },
    { id: 'st-bahai', art: 'bahai', name: 'הגנים הבהאים', city: 'חיפה', country: 'il', fact: 'בגנים הבהאים בחיפה יש 19 מדרגות של גנים, מלמטה ועד למעלה על הכרמל!' },
    { id: 'st-washington', art: 'washington', name: 'האנדרטה לוושינגטון', city: 'וושינגטון די.סי.', country: 'us', fact: 'האנדרטה לוושינגטון היא עמוד אבן לבן, גבוה וצר – בערך כמו 55 קומות!' },
    { id: 'st-niagara', art: 'niagara', name: 'מפלי הניאגרה', country: 'ca', fact: 'מפלי הניאגרה נמצאים על הגבול בין ארצות הברית לקנדה, וכל שנייה נופלים בהם מים שימלאו בריכה גדולה!' },
    { id: 'st-grandcanyon', art: 'grandcanyon', name: 'הגרנד קניון', city: 'אריזונה', country: 'us', fact: 'את הגרנד קניון חפר נהר במשך מיליוני שנים, והוא עמוק יותר מקילומטר וחצי!' },
    { id: 'st-everest', art: 'everest', name: 'הר האוורסט', country: 'np', fact: 'הר האוורסט הוא ההר הכי גבוה בעולם – כמעט 9 קילומטרים מעל הים!' },
    { id: 'st-olympus', art: 'olympus', name: 'הר האולימפוס', country: 'gr', fact: 'לפי הסיפורים של יוון העתיקה, על הר האולימפוס גרו האלים, וזאוס זרק משם ברקים!' },
    { id: 'st-venice', art: 'venice', name: 'תעלות ונציה', country: 'it', fact: 'בוונציה אין כבישים למכוניות – נוסעים בסירות שנקראות גונדולות!' },
    { id: 'st-londoneye', art: 'londoneye', name: 'הגלגל הענק של לונדון', country: 'gb', fact: 'בגלגל הענק של לונדון יש 32 קבינות, וסיבוב אחד לוקח חצי שעה!' },
    { id: 'st-notredame', art: 'notredame', name: 'נוטרדאם', city: 'פריז', country: 'fr', fact: 'לכנסיית נוטרדאם בפריז יש חלון עגול וצבעוני שנקרא חלון שושנה!' },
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
  // the 7 wonders of nature (their own shelf section, 80 each; all 7 bring ירח חוקר הטבע)
  nature: [
    { id: 'nt-amazon',  art: 'amazon',   name: 'יער האמזונס',      country: 'br', fact: 'יער האמזונס בדרום אמריקה הוא היער הגשום הכי גדול בעולם, וחיים בו תוכים, קופים ויגוארים!' },
    { id: 'nt-iguazu',  art: 'iguazu',   name: 'מפלי איגואסו',     country: 'ar', fact: 'מפלי איגואסו נמצאים בין ארגנטינה לברזיל, ויש בהם כמעט 300 מפלים אחד ליד השני!' },
    { id: 'nt-halong',  art: 'halong',   name: 'מפרץ הא לונג',     country: 'vn', fact: 'במפרץ הא לונג בווייטנאם יש אלפי איים של סלע שמזדקרים מהים כמו מגדלים ירוקים!' },
    { id: 'nt-komodo',  art: 'komodo',   name: 'האי קומודו',       country: 'id', fact: 'באי קומודו באינדונזיה חי דרקון הקומודו – הלטאה הכי גדולה בעולם, ארוכה כמו מכונית קטנה!' },
    { id: 'nt-jeju',    art: 'jeju',     name: 'האי ג׳ג׳ו',         country: 'kr', fact: 'האי ג׳ג׳ו בדרום קוריאה נוצר מהר געש, ובמרכז שלו יש הר עם אגם בתוך המכתש!' },
    { id: 'nt-tablemtn',art: 'tablemtn', name: 'הר השולחן',        country: 'za', fact: 'הר השולחן בדרום אפריקה שטוח למעלה כמו שולחן, ולפעמים ענן מכסה אותו כמו מפה!' },
    { id: 'nt-puerto',  art: 'puerto',   name: 'הנהר התת־קרקעי',   country: 'ph', fact: 'בפיליפינים זורם נהר בתוך מערה ענקית מתחת להר, ושטים בו בסירות בחושך!' },
  ],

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
    { moon: 's-nature',   kind: 'nature',   count: 'all' },
    { moon: 's-statues5', kind: 'statues',  count: 5 },
    { moon: 's-statues',  kind: 'statues',  count: 'all' },
    { moon: 's-stickers5', kind: 'stickers', count: 5 },
    { moon: 's-stickers10', kind: 'stickers', count: 20 },   // (id kept for saves made before)
    { moon: 's-stickers50', kind: 'stickers', count: 50 },
    { moon: 's-statues10', kind: 'statues',  count: 20 },
    { moon: 's-roomcolors', kind: 'colors',  count: 'all' },
    { moon: 's-shipcolors', kind: 'shipcolors', count: 'all' },
    { moon: 's-stickers100', kind: 'stickers', count: 'all' },
  ],
};
