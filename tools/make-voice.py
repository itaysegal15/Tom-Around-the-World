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
GM_KEY = os.environ.get('GEMINI_API_KEY', '').strip()
GM_MODEL = os.environ.get('GEMINI_MODEL', '').strip() or 'gemini-3.1-flash-tts-preview'
GM_VOICE = os.environ.get('GEMINI_VOICE', '').strip() or 'Leda'
EDGE_VOICE = os.environ.get('VOICE', 'he-IL-HilaNeural')  # free Microsoft voice (or he-IL-AvriNeural)
ENGINE = 'elevenlabs' if EL_KEY and EL_VOICE else 'gemini' if GM_KEY else 'edge'
VOICE = {'elevenlabs': EL_VOICE, 'gemini': GM_VOICE}.get(ENGINE, EDGE_VOICE)
# how Leda speaks: STYLE picks one of these (change GM_STYLE and run again to remake every sentence)
GM_STYLES = {
    'host': {'cheer': 'Read this aloud in Hebrew, excited and energetic like a fun TV game-show host cheering for an 8-year-old boy. '
                      'Natural speaking pace and a normal adult voice pitch - not baby talk, not slow: ',
             'info': 'Read this aloud in Hebrew, warmly and clearly at a natural pace, like a fun teacher telling an 8-year-old an interesting fact: '},
    'sister': {'cheer': 'Read this aloud in Hebrew like a cheerful, cool older sister talking to her 9-year-old brother: upbeat and proud of him, '
                        'natural pace, normal pitch, not exaggerated: ',
               'info': 'Read this aloud in Hebrew like a cool older sister telling her 9-year-old brother a fun fact: relaxed, clear, natural pace: '},
    'toddler': {'cheer': 'Read this aloud in Hebrew, in a warm, excited and playful voice, like a kids TV host cheering for a 5-year-old boy: ',
                'info': 'Read this aloud in Hebrew, warmly, clearly and a little slowly, like telling a fun fact to a 5-year-old: '},
}
GM_STYLE = os.environ.get('GEMINI_STYLE', '').strip() or 'sister'
GM_PROMPT = GM_STYLES.get(GM_STYLE, GM_STYLES['host'])
class OutOfQuota(Exception):
    pass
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


def make_gemini(text, style, path, voice=None):
    """Gemini speech (free API key from Google AI Studio). Raises OutOfQuota when today's free use is over."""
    import urllib.request, urllib.error, time, base64, subprocess, re
    body = {'contents': [{'parts': [{'text': GM_PROMPT.get(style, GM_PROMPT['cheer']) + text}]}],
            'generationConfig': {'responseModalities': ['AUDIO'],
                                 'speechConfig': {'voiceConfig': {'prebuiltVoiceConfig': {'voiceName': voice or GM_VOICE}}}}}
    url = f'https://generativelanguage.googleapis.com/v1beta/models/{GM_MODEL}:generateContent'
    for attempt in range(6):
        req = urllib.request.Request(url, data=json.dumps(body).encode(), method='POST',
                                     headers={'x-goog-api-key': GM_KEY, 'Content-Type': 'application/json'})
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                data = json.loads(r.read())
            part = data['candidates'][0]['content']['parts'][0]['inlineData']
            pcm = path + '.pcm'
            open(pcm, 'wb').write(base64.b64decode(part['data']))
            rate = re.search(r'rate=(\d+)', part.get('mimeType', '')) 
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', rate.group(1) if rate else '24000', '-ac', '1',
                            '-i', pcm, '-c:a', 'libmp3lame', '-b:a', '48k', path], check=True)
            os.remove(pcm)
            if os.path.getsize(path) > 500:
                return True
        except urllib.error.HTTPError as e:
            msg = e.read().decode('utf-8', 'replace')
            ids = re.findall(r'"quotaId":\s*"([^"]+)"', msg)
            print('  gemini error', e.code, ', '.join(sorted(set(ids))) or msg[:300], file=sys.stderr)
            if e.code in (401, 403):
                raise SystemExit('Gemini: ' + msg[:300])
            if e.code == 429:
                if any('PerDay' in q for q in ids) or re.search(r'per ?day|daily', msg, re.I):
                    raise OutOfQuota()
                m = re.search(r'"retryDelay":\s*"(\d+)', msg)
                time.sleep(min(90, int(m.group(1)) + 1 if m else 30))
                continue
        except Exception as e:
            print('  retry:', e, file=sys.stderr)
        time.sleep(3 + attempt * 3)
    return False


async def make(text, say, style, path, engine=None):
    engine = engine or ENGINE
    if engine == 'elevenlabs':   # this model reads plain Hebrew (with its context) best
        return make_elevenlabs(text, style, path)
    if engine == 'gemini':
        return make_gemini(say if say and say != text else text, style, path)
    import edge_tts
    rate, pitch = STYLE.get(style, STYLE['cheer'])
    for attempt in range(4):
        try:
            await edge_tts.Communicate(say, EDGE_VOICE, rate=rate, pitch=pitch).save(path)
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
    def name_for(say, style, engine):
        if engine == 'edge':
            return hashlib.md5((say + style + EDGE_VOICE).encode()).hexdigest()[:12] + '.mp3'
        # (the first Leda clips were named after the older model; keep those names for that style)
        model = EL_MODEL if engine == 'elevenlabs' else 'gemini-2.5-flash-preview-tts' if GM_STYLE == 'toddler' else GM_MODEL + GM_STYLE
        return hashlib.md5((say + style + VOICE + model).encode()).hexdigest()[:12] + '.mp3'
    exhausted = False   # the paid/free-quota voice ran out for today: keep the free voice for the rest
    if ENGINE == 'gemini' and os.environ.get('BATCH'):
        gemini_batch(items, name_for)
        exhausted = True   # whatever the batch did not make keeps the old voice for now
    if ENGINE == 'gemini' and not exhausted:
        import concurrent.futures, time
        budget = time.time() + float(os.environ.get('TIME_BUDGET', 5 * 3600))
        todo = [(t, sy, st) for t, sy, st in items if not os.path.exists(os.path.join(OUT, name_for(sy, st, ENGINE)))]
        todo.sort(key=lambda x: (x[2] != 'cheer', len(x[0])))   # short cheers (praise, names) first
        print('to make with', ENGINE, len(todo))
        state = {'out': False, 'done': 0}
        def one(job):
            t, sy, st = job
            if state['out'] or time.time() > budget:
                return
            path = os.path.join(OUT, name_for(sy, st, ENGINE))
            try:
                ok = make_gemini(sy if sy and sy != t else t, st, path)
            except OutOfQuota:
                state['out'] = True; ok = False
            if not ok and os.path.exists(path):
                os.remove(path)
            state['done'] += 1
            if state['done'] % 50 == 0:
                print('  made', state['done'], '/', len(todo), flush=True)
        with concurrent.futures.ThreadPoolExecutor(int(os.environ.get('WORKERS', 4))) as ex:
            list(ex.map(one, todo))
        exhausted = True   # everything possible was made above; the rest keeps the old voice
    for i, (text, say, style) in enumerate(items):
        got = None
        if ENGINE != 'edge':
            name = name_for(say, style, ENGINE); path = os.path.join(OUT, name)
            ok = os.path.exists(path) and os.path.getsize(path) > 500
            if not ok and not exhausted:
                try:
                    ok = await make(text, say, style, path)
                except OutOfQuota:
                    exhausted = True; ok = False
                    print('  free quota used up for today - the rest keeps the old voice for now', file=sys.stderr)
            if ok:
                got = name
            elif os.path.exists(path):
                os.remove(path)
        if not got:   # free Microsoft voice
            name = name_for(say, style, 'edge'); path = os.path.join(OUT, name)
            ok = os.path.exists(path) and os.path.getsize(path) > 500
            if not ok:
                ok = await make(text, say, style, path, 'edge')
            got = name if ok else None
        if got and got not in trimmed and trim(os.path.join(OUT, got)):
            trimmed.add(got)
        if got:
            pack[text] = 'assets/audio/voice/' + got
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


def gemini_batch(items, name_for):
    """Make every missing Gemini clip in ONE batch job (Google's Batch API has its own limits, not the
    100-requests-a-day one, and costs half). Waits for the job (usually minutes to a few hours)."""
    import urllib.request, urllib.error, time, base64, subprocess, re
    API = 'https://generativelanguage.googleapis.com'
    hdr = {'x-goog-api-key': GM_KEY}
    def call(url, data=None, headers=None, method=None, raw=False):
        req = urllib.request.Request(url, data=data, method=method or ('POST' if data is not None else 'GET'), headers={**hdr, **(headers or {})})
        try:
            with urllib.request.urlopen(req, timeout=300) as r:
                body = r.read()
                return (body, r.headers) if raw else json.loads(body or b'{}')
        except urllib.error.HTTPError as e:
            print('batch: HTTP', e.code, url.split('?')[0], e.read().decode('utf-8', 'replace')[:1500], flush=True)
            raise
    todo = []
    for t, sy, st in items:
        name = name_for(sy, st, 'gemini')
        if not os.path.exists(os.path.join(OUT, name)):
            todo.append((name, sy if sy and sy != t else t, st))
    print('batch: sentences to make', len(todo), flush=True)
    if not todo:
        return
    lines = []
    for name, text, st in todo:
        lines.append(json.dumps({'key': name, 'request': {
            'contents': [{'parts': [{'text': GM_PROMPT.get(st, GM_PROMPT['cheer']) + text}]}],
            'generation_config': {'response_modalities': ['AUDIO'],
                                  'speech_config': {'voice_config': {'prebuilt_voice_config': {'voice_name': GM_VOICE}}}}}}, ensure_ascii=False))
    data = ('\n'.join(lines) + '\n').encode()
    _, h = call(API + '/upload/v1beta/files', json.dumps({'file': {'display_name': 'kobi-voice'}}).encode(), {
        'X-Goog-Upload-Protocol': 'resumable', 'X-Goog-Upload-Command': 'start',
        'X-Goog-Upload-Header-Content-Length': str(len(data)), 'X-Goog-Upload-Header-Content-Type': 'application/jsonl',
        'Content-Type': 'application/json'}, raw=True)
    up = h.get('x-goog-upload-url')
    info = json.loads(call(up, data, {'Content-Length': str(len(data)), 'X-Goog-Upload-Offset': '0',
                                      'X-Goog-Upload-Command': 'upload, finalize'}, raw=True)[0])
    fname = info['file']['name']
    print('batch: uploaded', fname, flush=True)
    # which speech models can run as a batch here?
    models, tok = [], ''
    while True:
        lm = call(f'{API}/v1beta/models?pageSize=200' + (f'&pageToken={tok}' if tok else ''))
        models += lm.get('models', []); tok = lm.get('nextPageToken')
        if not tok: break
    tts = [(m['name'], m.get('supportedGenerationMethods', [])) for m in models if 'tts' in m['name']]
    print('batch: speech models', tts, flush=True)
    ok_b = [n for n, meth in tts if 'batchGenerateContent' in meth]
    use = next((n for n in ok_b if n.endswith(GM_MODEL)), None) or next((n for n in ok_b if 'flash' in n and 'lite' not in n), None) or (ok_b[0] if ok_b else None)
    if not use:
        print('batch: no speech model supports batch for this key', flush=True); return
    use = use.split('/')[-1]
    print('batch: using', use, flush=True)
    job = call(f'{API}/v1beta/models/{use}:batchGenerateContent',
               json.dumps({'batch': {'display_name': 'kobi-voice', 'input_config': {'file_name': fname}}}).encode(),
               {'Content-Type': 'application/json'})
    jname = job.get('name') or job.get('metadata', {}).get('name')
    print('batch: job', jname, flush=True)
    deadline = time.time() + float(os.environ.get('TIME_BUDGET', 5 * 3600))
    while True:
        j = call(f'{API}/v1beta/{jname}')
        state = j.get('metadata', {}).get('state') or j.get('state') or ''
        print('batch:', time.strftime('%H:%M:%S'), state, flush=True)
        if state.endswith(('SUCCEEDED', 'FAILED', 'CANCELLED', 'EXPIRED')) or j.get('done'):
            break
        if time.time() > deadline:
            print('batch: still running - run the workflow again later to collect it', flush=True)
            return
        time.sleep(60)
    resp = j.get('response', {}) or {}
    out = resp.get('responsesFile') or (j.get('dest') or {}).get('fileName') or (j.get('metadata', {}).get('output') or {}).get('responsesFile')
    if not out:
        print('batch: no results file', json.dumps(j)[:800], flush=True)
        return
    body = call(f'{API}/download/v1beta/{out}:download?alt=media', raw=True)[0].decode('utf-8', 'replace')
    ok = bad = 0
    for line in body.splitlines():
        if not line.strip():
            continue
        try:
            r = json.loads(line); key = r.get('key')
            part = r['response']['candidates'][0]['content']['parts'][0]['inlineData']
            path = os.path.join(OUT, key); pcm = path + '.pcm'
            open(pcm, 'wb').write(base64.b64decode(part['data']))
            rate = re.search(r'rate=(\d+)', part.get('mimeType', ''))
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', rate.group(1) if rate else '24000', '-ac', '1',
                            '-i', pcm, '-c:a', 'libmp3lame', '-b:a', '48k', path], check=True)
            os.remove(pcm); ok += 1
        except Exception as e:
            bad += 1
            if bad < 5:
                print('batch: bad line', str(e)[:120], line[:200], flush=True)
    print(f'batch: made {ok}, failed {bad}', flush=True)


def make_sample(items):
    """About 20 typical sentences into assets/audio/sample/ with a page to listen: sample.html"""
    out = os.path.join(ROOT, 'assets', 'audio', 'sample')
    os.makedirs(out, exist_ok=True)
    for fn in os.listdir(out):
        os.remove(os.path.join(out, fn))
    want = ['שלום תום! בוא נטוס מסביב לעולם!', 'ממריאים! טסים לחלל!', 'מגדל אייפל בפריז גבוה יותר מ־300 מטר – בערך כמו 80 קומות אחת על השנייה!', 'אלוף תום!', 'כל הכבוד!', 'וואו! איך ידעת את זה?',
            'אתה יותר טוב מאבא!', 'שטויות במיץ ענבים!', 'כמעט! נסה שוב!', 'שבתאי! הכוכב הכי יפה בחלל!', 'ישראל!', 'צרפת!',
            'הרפובליקה הדומיניקנית', 'בנגלדש', 'ריזי!', 'אסטרו!', 'הכותל המערבי!',
            'מגדל אייפל בפריז גבוה יותר מ־300 מטר – בערך כמו 80 קומות אחת על השנייה!', 'ירח חדש באוסף!']
    by = {t: (t, sy, st) for t, sy, st in items}
    rows = []
    if ENGINE == 'gemini':   # the same sentences in each speaking style, so a style can be chosen
        global GM_PROMPT
        styles = [v.strip() for v in os.environ.get('GEMINI_SAMPLE_STYLES', 'host,sister').split(',') if v.strip()]
        few = [w for w in want if w in by][:8]
        for v in styles:
            GM_PROMPT = GM_STYLES[v]
            rows.append(f'<h3>{ {"host": "א – מנחה תוכנית משחק", "sister": "ב – אחות גדולה וקולית", "toddler": "הנוכחי (לקטנים)"}.get(v, v) }</h3>')
            for j, t in enumerate(few):
                text, say, style = by[t]; fn = f'{v}-{j:02d}.mp3'
                try:
                    ok = make_gemini(say if say and say != text else text, style, os.path.join(out, fn))
                except OutOfQuota:
                    ok = False
                if ok:
                    trim(os.path.join(out, fn))
                    rows.append(f'<li><span>{text}</span><audio controls preload="none" src="assets/audio/sample/{fn}"></audio></li>')
                print('sample', v, j, text, ok)
        want = []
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
