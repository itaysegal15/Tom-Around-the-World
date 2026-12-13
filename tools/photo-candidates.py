"""Developer tool: for each key, search Wikimedia Commons and save up to 8 candidate photos
(cand/<key>-<n>.jpg + cand/files.json), so the best close-up can be picked by hand."""
import json, os, sys, urllib.request, urllib.parse, urllib.error, io, time
from PIL import Image
UA = {'User-Agent': 'TomAroundTheWorld/1.0 (kids game; github.com/itaysegal15)'}
def get(url):
    for k in range(6):
        try: return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()
        except urllib.error.HTTPError as e:
            if e.code != 429: raise
            time.sleep(10 * (k + 1))
Q = json.load(open(sys.argv[1]))
os.makedirs('cand', exist_ok=True)
out = {}
for key, query in Q.items():
    if key.startswith('_'): continue
    q = urllib.parse.urlencode({'action': 'query', 'generator': 'search', 'gsrsearch': query + ' filetype:bitmap', 'gsrnamespace': 6,
                                'gsrlimit': 8, 'prop': 'imageinfo', 'iiprop': 'url', 'iiurlwidth': 400, 'format': 'json'})
    try: d = json.loads(get('https://commons.wikimedia.org/w/api.php?' + q))
    except Exception as e: print('fail', key, e); continue
    pages = sorted((d.get('query') or {}).get('pages', {}).values(), key=lambda p: p.get('index', 0))
    out[key] = []
    for n, p in enumerate(pages):
        ii = (p.get('imageinfo') or [{}])[0]; src = ii.get('thumburl')
        if not src: continue
        time.sleep(1)
        try:
            im = Image.open(io.BytesIO(get(src))).convert('RGB'); im.thumbnail((400, 400))
            im.save(f'cand/{key}-{n}.jpg', quality=80); out[key].append(p['title'])
        except Exception as e: print('skip', p['title'], e); out[key].append(None)
    print(key, len(out[key]), flush=True)
    time.sleep(2)
json.dump(out, open('cand/files.json', 'w'), indent=1, ensure_ascii=False)
