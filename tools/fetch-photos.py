"""Downloads a real photo of every shop statue from Wikipedia (lead image of its article) into
assets/photos/<art>.jpg and writes assets/photos/credits.json (source pages)."""
import json, os, urllib.request, urllib.parse, urllib.error, io, time
from PIL import Image
T = {'eiffel': 'Eiffel Tower', 'pyramids': 'Giza pyramid complex', 'liberty': 'Statue of Liberty', 'bigben': 'Big Ben',
     'fuji': 'Mount Fuji', 'windmill': 'Kinderdijk', 'pisa': 'Leaning Tower of Pisa', 'opera': 'Sydney Opera House',
     'basil': "Saint Basil's Cathedral", 'burj': 'Downtown Dubai', 'kotel': 'Western Wall', 'parthenon': 'Parthenon',
     'moai': 'Moai', 'brandenburg': 'Brandenburg Gate', 'goldengate': 'Golden Gate Bridge', 'angkor': 'Angkor Wat',
     'sphinx': 'Great Sphinx of Giza', 'atomium': 'Atomium', 'cntower': 'Toronto', 'stonehenge': 'Stonehenge',
     'greatwall': 'Great Wall of China', 'petra': 'Petra', 'colosseum': 'Colosseum', 'mayan': 'Chichen Itza',
     'machupicchu': 'Machu Picchu', 'tajmahal': 'Taj Mahal', 'christ': 'Christ the Redeemer (statue)'}
T.update({'towerbridge': 'Tower Bridge', 'arc': 'Arc de Triomphe', 'sagrada': 'Sagrada Família', 'castle': 'Neuschwanstein Castle',
     'tokyotower': 'Tokyo Tower', 'petronas': 'Petronas Towers', 'empire': 'Empire State Building', 'spaceneedle': 'Space Needle',
     'forbidden': 'Forbidden City', 'torii': 'Itsukushima Shrine', 'hagia': 'Hagia Sophia', 'tablemtn': 'Table Mountain',
     'victoria': 'Victoria Falls', 'uluru': 'Uluru', 'matterhorn': 'Matterhorn', 'kilimanjaro': 'Mount Kilimanjaro',
     'marinabay': 'Marina Bay Sands', 'pearltower': 'Oriental Pearl Tower', 'davidtower': 'Tower of David', 'stmichel': 'Mont-Saint-Michel'})
T.update({'dome': 'Dome of the Rock', 'deadsea': 'Dead Sea', 'masada': 'Masada', 'bahai': 'Shrine of the Báb', 'washington': 'Washington Monument',
     'niagara': 'Niagara Falls', 'grandcanyon': 'Grand Canyon', 'everest': 'Mount Everest', 'olympus': 'Mount Olympus', 'venice': 'Grand Canal (Venice)',
     'londoneye': 'London Eye', 'notredame': 'Notre-Dame de Paris'})
T.update({'amazon': 'Amazon rainforest', 'iguazu': 'Iguazu Falls', 'halong': 'Hạ Long Bay', 'komodo': 'Komodo National Park', 'jeju': 'Hallasan',
     'puerto': 'Puerto Princesa Subterranean River National Park'})
# animals and foods of the free trip (made by gen/foods.py): an-<id>, fd-<id>
_pt = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'photo-titles.json')
if os.path.exists(_pt): T.update(json.load(open(_pt)))
UA = {'User-Agent': 'TomAroundTheWorld/1.0 (kids game; github.com/itaysegal15)'}
os.makedirs('assets/photos', exist_ok=True)
def get(url):
    for k in range(6):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()
        except urllib.error.HTTPError as e:
            if e.code != 429: raise
            time.sleep(10 * (k + 1))
    raise SystemExit('too many requests: ' + url)
cp = 'assets/photos/credits.json'
credits = json.load(open(cp)) if os.path.exists(cp) else {}
for art, title in T.items():
    if os.path.exists(f'assets/photos/{art}.jpg'): continue
    time.sleep(3)
    q = urllib.parse.urlencode({'action': 'query', 'titles': title, 'prop': 'pageimages|info', 'piprop': 'thumbnail|name',
                                'pithumbsize': 500, 'inprop': 'url', 'redirects': 1, 'format': 'json'})
    d = json.loads(get('https://en.wikipedia.org/w/api.php?' + q))
    page = next(iter(d['query']['pages'].values()))
    src = page.get('thumbnail', {}).get('source')
    if not src:
        print('no image', art); continue
    raw = get(src)
    im = Image.open(io.BytesIO(raw)).convert('RGB'); im.thumbnail((700, 700))
    im.save(f'assets/photos/{art}.jpg', quality=82)
    credits[art] = {'page': page.get('fullurl'), 'file': 'https://commons.wikimedia.org/wiki/File:' + page.get('pageimage', '')}
    print(art, im.size, flush=True)
    json.dump(credits, open(cp, 'w'), indent=1)
json.dump(credits, open('assets/photos/credits.json', 'w'), indent=1)
