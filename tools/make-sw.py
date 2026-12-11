import os, json
root='.'
files=[]
for d,_,fs in os.walk(root):
    if any(x in d for x in ['/tests','/tools','/.git']): continue
    for f in fs:
        p=os.path.relpath(os.path.join(d,f),root)
        if p.startswith(('tests','tools','README','sw.js','assets/README','assets/audio/voice/','voice-pack.zip')) or p.endswith('.py'): continue  # voice clips are cached as they play
        files.append('./'+p.replace(os.sep,'/'))
files.sort()
sw="""/* Offline support: caches the whole game on first visit (auto-generated file list). */
const CACHE = 'kobi-atlas-v1';
const FILES = %s;
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request).then((res) => {
    const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return res;
  })));
});
""" % json.dumps(['./']+files)
open('sw.js','w').write(sw)
print(len(files))
