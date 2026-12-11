"""Make a natural Hebrew AI voice for everything the game says (about 1,400 sentences).

Run this on your own computer (needs internet). Windows:
    1. Install Python from https://www.python.org/downloads/ (tick "Add python.exe to PATH").
    2. Open the game folder, click the address bar, type  cmd  and press Enter.
    3. Run:   py -m pip install edge-tts
    4. Run:   py tools\\make-voice.py
Mac / Linux: use python3 instead of py.

It takes 10-20 minutes. When it finishes you get  voice-pack.zip  in the game folder:
upload that zip to Claude (or unzip it into the game folder yourself).

Sentences come from tools/voice-texts.json (made by tools/collect-voice-texts.js).
The game plays these files automatically; anything missing falls back to the phone's voice.
"""
import asyncio, hashlib, json, os, sys, zipfile

EL_KEY = os.environ.get('ELEVENLABS_API_KEY', '').strip()
EL_VOICE = os.environ.get('ELEVENLABS_VOICE_ID', '').strip()
EL_MODEL = os.environ.get('ELEVENLABS_MODEL', 'eleven_v3')
ENGINE = 'elevenlabs' if EL_KEY and EL_VOICE else 'edge'
VOICE = EL_VOICE if ENGINE == 'elevenlabs' else os.environ.get('VOICE', 'he-IL-HilaNeural')  # or he-IL-AvriNeural
SAMPLE = os.environ.get('SAMPLE', '') not in ('', '0', 'false')   # only a short sample to listen to first
EL_TAG = {'cheer': '[excited] ', 'info': '[warmly] '} if os.environ.get('ELEVENLABS_TAGS', '1') != '0' else {}
STYLE = {'cheer': ('+6%', '+10Hz'), 'info': ('-6%', '+2Hz')}  # (rate, pitch): lively praise, calm facts
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'audio', 'voice')


def make_elevenlabs(text, style, path):
    import urllib.request, urllib.error, time
    body = {'text': EL_TAG.get(style, '') + text, 'model_id': EL_MODEL, 'language_code': 'he',
            'voice_settings': {'stability': 0.5, 'similarity_boost': 0.8}}
    for attempt in range(4):
        req = urllib.request.Request(
            f'https://api.elevenlabs.io/v1/text-to-speech/{EL_VOICE}?output_format=mp3_44100_64',
            data=json.dumps(body).encode(), method='POST',
            headers={'xi-api-key': EL_KEY, 'Content-Type': 'application/json', 'Accept': 'audio/mpeg'})
        try:
            with urllib.request.urlopen(req, timeout=90) as r, open(path, 'wb') as f:
                f.write(r.read())
            if os.path.getsize(path) > 500:
                return True
        except urllib.error.HTTPError as e:
            msg = e.read().decode('utf-8', 'replace')[:300]
            print('  elevenlabs error', e.code, msg, file=sys.stderr)
            if e.code == 400 and 'language' in msg and 'language_code' in body:
                body.pop('language_code'); continue
            if e.code in (401, 402, 403):   # wrong key or no credits left: stop instead of retrying
                raise SystemExit('ElevenLabs: ' + msg)
        except Exception as e:
            print('  retry:', e, file=sys.stderr)
        time.sleep(2 + attempt * 3)
    return False


async def make(text, say, style, path):
    if ENGINE == 'elevenlabs':   # this model reads plain Hebrew (with its context) best
        return make_elevenlabs(text, style, path)
    import edge_tts
    rate, pitch = STYLE.get(style, STYLE['cheer'])
    for attempt in range(4):
        try:
            await edge_tts.Communicate(say, VOICE, rate=rate, pitch=pitch).save(path)
            if os.path.getsize(path) > 500:
                return True
        except Exception as e:  # network hiccup: wait and retry
            print('  retry:', e, file=sys.stderr)
        await asyncio.sleep(2 + attempt * 3)
    return False


def trim(path):
    """Cut the silence at the start and end of a clip, so sentences follow each other quickly."""
    import shutil, subprocess
    if not shutil.which('ffmpeg'):
        return False
    tmp = path + '.tmp.mp3'
    f = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,' \
        'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse'
    r = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', path, '-af', f, '-c:a', 'libmp3lame', '-b:a', '48k', tmp])
    if r.returncode == 0 and os.path.getsize(tmp) > 500:
        os.replace(tmp, path)
        return True
    if os.path.exists(tmp):
        os.remove(tmp)
    return False


async def main():
    with open(os.path.join(ROOT, 'tools', 'voice-texts.json'), encoding='utf-8') as f:
        items = json.load(f)
    print('Voice engine:', ENGINE, VOICE)
    os.makedirs(OUT, exist_ok=True)
    pack, failed = {}, []
    tlist = os.path.join(OUT, 'trimmed.json')   # clips whose silences were already cut
    trimmed = set(json.load(open(tlist))) if os.path.exists(tlist) else set()
    for i, (text, say, style) in enumerate(items):
        name = hashlib.md5((say + style + VOICE + (EL_MODEL if ENGINE == 'elevenlabs' else '')).encode()).hexdigest()[:12] + '.mp3'
        path = os.path.join(OUT, name)
        ok = os.path.exists(path) and os.path.getsize(path) > 500
        if not ok:
            ok = await make(text, say, style, path)
        if ok and name not in trimmed and trim(path):
            trimmed.add(name)
        if ok:
            pack[text] = 'assets/audio/voice/' + name
        else:
            failed.append(text)
        print(f'{i + 1}/{len(items)}  {text}')
    # clips of an old voice that the pack no longer uses are removed
    keep = set(os.path.basename(p) for p in pack.values())
    for fn in os.listdir(OUT):
        if fn.endswith('.mp3') and fn not in keep:
            os.remove(os.path.join(OUT, fn))
    trimmed &= keep
    with open(tlist, 'w') as f:
        json.dump(sorted(trimmed), f)
    js = os.path.join(ROOT, 'assets', 'audio', 'voice-pack.js')
    with open(js, 'w', encoding='utf-8') as f:
        f.write('// AUTO-GENERATED by tools/make-voice.py (' + VOICE + ')\nwindow.KOBI_VOICE_PACK = ' + json.dumps(pack, ensure_ascii=False) + ';\n')
    zpath = os.path.join(ROOT, 'voice-pack.zip')
    with zipfile.ZipFile(zpath, 'w', zipfile.ZIP_DEFLATED) as z:
        z.write(js, 'assets/audio/voice-pack.js')
        for fn in sorted(set(os.path.basename(p) for p in pack.values())):
            z.write(os.path.join(OUT, fn), 'assets/audio/voice/' + fn)
    print(f'\nDone: {len(pack)} sentences, {len(failed)} failed. Created {zpath}')


def make_sample(items):
    """About 20 typical sentences into assets/audio/sample/ with a page to listen: sample.html"""
    out = os.path.join(ROOT, 'assets', 'audio', 'sample')
    os.makedirs(out, exist_ok=True)
    for fn in os.listdir(out):
        os.remove(os.path.join(out, fn))
    want = ['שלום תום! בוא נטוס מסביב לעולם!', 'המראה! טסים לחלל!', 'אלוף תום!', 'כל הכבוד!', 'וואו! איך ידעת את זה?',
            'אתה יותר טוב מאבא!', 'שטויות במיץ ענבים!', 'כמעט! נסה שוב!', 'שבתאי! הכוכב הכי יפה בחלל!', 'ישראל!', 'צרפת!',
            'הרפובליקה הדומיניקנית', 'בנגלדש', 'ריזי!', 'אסטרו!', 'הכותל המערבי!',
            'מגדל אייפל בפריז גבוה יותר מ־300 מטר – בערך כמו 80 קומות אחת על השנייה!', 'ירח חדש באוסף!']
    by = {t: (t, sy, st) for t, sy, st in items}
    rows = []
    for i, t in enumerate(w for w in want if w in by):
        text, say, style = by[t]
        fn = f'{i:02d}.mp3'
        ok = asyncio.run(make(text, say, style, os.path.join(out, fn)))
        if ok:
            trim(os.path.join(out, fn))
            rows.append(f'<li><span>{text}</span><audio controls preload="none" src="assets/audio/sample/{fn}"></audio></li>')
        print('sample', i, text, ok)
    with open(os.path.join(ROOT, 'sample.html'), 'w', encoding='utf-8') as f:
        f.write('<!doctype html><html lang="he" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width">'
                '<title>דוגמת קול</title><style>body{font:18px sans-serif;background:#141b5c;color:#fff;padding:16px}li{margin:10px 0;'
                'display:flex;flex-direction:column;gap:4px}audio{width:100%}</style>'
                f'<h2>דוגמת קול ({ENGINE})</h2><ol>' + ''.join(rows) + '</ol></html>')


if __name__ == '__main__':
    if SAMPLE:
        with open(os.path.join(ROOT, 'tools', 'voice-texts.json'), encoding='utf-8') as f:
            make_sample(json.load(f))
    else:
        asyncio.run(main())
