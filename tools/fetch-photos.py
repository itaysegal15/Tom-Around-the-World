"""Downloads a real photo of every shop statue from Wikipedia (lead image of its article) into
assets/photos/<art>.jpg and writes assets/photos/credits.json (source pages)."""
import json, os, urllib.request, urllib.parse, io
from PIL import Image
T = {'eiffel': 'Eiffel Tower', 'pyramids': 'Giza pyramid complex', 'liberty': 'Statue of Liberty', 'bigben': 'Big Ben',
     'fuji': 'Mount Fuji', 'windmill': 'Kinderdijk', 'pisa': 'Leaning Tower of Pisa', 'opera': 'Sydney Opera House',
     'basil': "Saint Basil's Cathedral", 'burj': 'Burj Khalifa', 'kotel': 'Western Wall', 'parthenon': 'Parthenon',
     'moai': 'Moai', 'brandenburg': 'Brandenburg Gate', 'goldengate': 'Golden Gate Bridge', 'angkor': 'Angkor Wat',
     'sphinx': 'Great Sphinx of Giza', 'atomium': 'Atomium', 'cntower': 'CN Tower', 'stonehenge': 'Stonehenge',
     'greatwall': 'Great Wall of China', 'petra': 'Petra', 'colosseum': 'Colosseum', 'mayan': 'Chichen Itza',
     'machupicchu': 'Machu Picchu', 'tajmahal': 'Taj Mahal', 'christ': 'Christ the Redeemer (statue)'}
UA = {'User-Agent': 'TomAroundTheWorld/1.0 (kids game; github.com/itaysegal15)'}
os.makedirs('assets/photos', exist_ok=True)
credits = {}
for art, title in T.items():
    q = urllib.parse.urlencode({'action': 'query', 'titles': title, 'prop': 'pageimages|info', 'piprop': 'thumbnail|name',
                                'pithumbsize': 700, 'inprop': 'url', 'redirects': 1, 'format': 'json'})
    d = json.load(urllib.request.urlopen(urllib.request.Request('https://en.wikipedia.org/w/api.php?' + q, headers=UA)))
    page = next(iter(d['query']['pages'].values()))
    src = page.get('thumbnail', {}).get('source')
    if not src:
        print('no image', art); continue
    raw = urllib.request.urlopen(urllib.request.Request(src, headers=UA)).read()
    im = Image.open(io.BytesIO(raw)).convert('RGB'); im.thumbnail((700, 700))
    im.save(f'assets/photos/{art}.jpg', quality=82)
    credits[art] = {'page': page.get('fullurl'), 'file': 'https://commons.wikimedia.org/wiki/File:' + page.get('pageimage', '')}
    print(art, im.size, flush=True)
json.dump(credits, open('assets/photos/credits.json', 'w'), indent=1)
