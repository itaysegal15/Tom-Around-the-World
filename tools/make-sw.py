import os, json
root='.'
files=[]
for d,_,fs in os.walk(root):
    if any(x in d for x in ['/tests','/tools','/.git']): continue
    for f in fs:
        p=os.path.relpath(os.path.join(d,f),root)
        if p.startswith(('tests','tools','README','sw.js','assets/README','assets/audio/','sample.html','voice-pack.zip')) or p.endswith('.py'): continue  # voice clips are cached as they play
        files.append('./'+p.replace(os.sep,'/'))
files.sort()
import sys
ver=sys.argv[1] if len(sys.argv)>1 else '1'
sw="""/* Offline support: caches the whole game on first visit (auto-generated file list).
   Network first (so a new version shows up right away), the cache is used when offline. */
const CACHE = 'kobi-atlas-v%s';
const FILES = %s;
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
""" % (ver, json.dumps(['./']+files))
open('sw.js','w').write(sw)
print(len(files))
