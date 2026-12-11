/* Little discoveries that appear when Tom visits a country in Free Travel.
   To add one: append an entry. `art` is a built-in drawing id (js/art/landmarks-art.js)
   or `image: 'assets/landmarks/my-picture.png'` for your own transparent picture.
   `at` = [longitude, latitude] where it stands. Keep facts short, true and kid-sized. */
window.KQ = window.KQ || {};
KQ.LANDMARKS = [
  { country: 'fr', art: 'eiffel', name: 'מגדל אייפל', at: [2.29, 48.86], fact: 'מגדל אייפל בפריז גבוה יותר מ־300 מטר – בערך כמו 80 קומות אחת על השנייה!' },
  { country: 'eg', art: 'pyramids', name: 'הפירמידות', at: [31.13, 29.98], fact: 'הפירמידות במצרים נבנו לפני יותר מ־4,000 שנה, מאבנים ענקיות!' },
  { country: 'it', art: 'colosseum', name: 'הקולוסיאום', at: [12.49, 41.89], fact: 'הקולוסיאום ברומא הוא זירה עתיקה שנבנתה לפני כמעט 2,000 שנה.' },
  { country: 'au', art: 'kangaroo', name: 'קנגורו', at: [134, -26], fact: 'אמא קנגורו נושאת את התינוק שלה בכיס שעל הבטן!' },
  { country: 'cn', art: 'greatwall', name: 'החומה הסינית', at: [116.57, 40.43], fact: 'החומה הסינית ארוכה מאוד מאוד – אלפי קילומטרים של חומה!' },
  { country: 'us', art: 'liberty', name: 'פסל החירות', at: [-74.04, 40.69], fact: 'פסל החירות בניו יורק היה מתנה מצרפת לארצות הברית.' },
  { country: 'gb', art: 'bigben', name: 'ביג בן', at: [-0.12, 51.5], fact: 'ביג בן בלונדון הוא בעצם השם של הפעמון הגדול שבתוך מגדל השעון!' },
  { country: 'in', art: 'tajmahal', name: 'טאג׳ מהאל', at: [78.04, 27.18], fact: 'הטאג׳ מהאל בהודו בנוי משיש לבן ונוצץ.' },
  { country: 'jp', art: 'fuji', name: 'הר פוג׳י', at: [138.73, 35.36], fact: 'הר פוג׳י הוא ההר הגבוה ביותר ביפן – והוא הר געש!' },
  { country: 'br', art: 'toucan', name: 'טוקן', at: [-60, -4], fact: 'ביער האמזונס בברזיל חיים טוקנים – ציפורים עם מקור ענק וצבעוני!' },
  { country: 'nl', art: 'windmill', name: 'טחנת רוח', at: [4.8, 52.4], fact: 'בהולנד יש הרבה טחנות רוח. פעם עזרו בעזרתן לשאוב מים מהאדמה.' },
  { country: 'il', art: 'deadsea', name: 'ים המלח', at: [35.5, 31.5], fact: 'ים המלח הוא המקום הנמוך ביותר על היבשה בכל העולם, ואפשר לצוף בו בקלות!' },
  { country: 'ke', art: 'giraffe', name: 'ג׳ירפה', at: [37.9, 0.2], fact: 'הג׳ירפה היא בעל החיים הגבוה ביותר בעולם!' },
  { country: 'pe', art: 'llama', name: 'לאמה', at: [-72.5, -13.2], fact: 'בהרים הגבוהים של פרו חיות לאמות עם צמר רך וחם.' },
  { country: 'mx', art: 'mayan', name: 'פירמידה של המאיה', at: [-88.57, 20.68], fact: 'במקסיקו יש פירמידות עתיקות שבנו אנשי המאיה.' },
  { country: 'ca', art: 'moose', name: 'מוז', at: [-100, 56], fact: 'בקנדה חי המוז – הגדול ביותר במשפחת האיילים!' },
];
