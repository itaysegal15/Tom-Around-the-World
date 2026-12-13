"""Writes sw.js (offline support). Run with the version number: python3 tools/make-sw.py 109

Two caches, so an update downloads only what changed:
  - code (index.html, js, css, config, voice-pack.js): small, fetched again for every version;
  - files (pictures, photos, flags, fonts, sounds, voice clips): kept across versions. Each file has
    a short fingerprint of its content here; an update fetches only the files whose fingerprint changed.
    Voice clips have unique names, so they are kept once they have been played."""
import os, json, sys, hashlib
root = '.'
code, static = [], {}
CODE_EXT = ('.html', '.js', '.css', '.webmanifest', '.json')
for d, _, fs in os.walk(root):
    if any(x in d for x in ['/tests', '/tools', '/.git']): continue
    for f in fs:
        p = os.path.relpath(os.path.join(d, f), root).replace(os.sep, '/')
        if p.startswith(('tests', 'tools', 'README', 'sw.js', 'assets/README', 'assets/audio/voice/', 'assets/audio/sample', 'sample.html', 'voice-pack.zip')) or p.endswith(('.py', '.md')): continue
        if p.endswith(CODE_EXT): code.append('./' + p)
        else: static['./' + p] = hashlib.md5(open(os.path.join(root, p), 'rb').read()).hexdigest()[:10]
code.sort()
ver = sys.argv[1] if len(sys.argv) > 1 else '1'
sw = """/* Offline support (made by tools/make-sw.py – don't edit by hand).
   Code: network first (a new version shows up right away), kept per version.
   Files (pictures, sounds, voice clips): kept across versions; an update fetches only the changed ones. */
const VER = '%s', CODE = 'kobi-code-v' + VER, FILES = 'kobi-files';
const CODE_LIST = %s;
const FILE_SUMS = %s;
const abs = (p) => new URL(p, self.registration.scope).href;
const FILE_SET = new Set(Object.keys(FILE_SUMS).map(abs));
const isFile = (u) => FILE_SET.has(u) || u.indexOf('/assets/audio/voice/') > 0;
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const code = await caches.open(CODE);
    await code.addAll(['./'].concat(CODE_LIST));
    // the files: only those that are new or changed since the last version
    const files = await caches.open(FILES);
    const old = await files.match('./__sums.json').then((r) => (r ? r.json() : {})).catch(() => ({}));
    const todo = Object.keys(FILE_SUMS).filter((p) => old[p] !== FILE_SUMS[p]);
    for (let i = 0; i < todo.length; i += 8) {
      await Promise.all(todo.slice(i, i + 8).map((p) => fetch(p, { cache: 'no-cache' }).then((r) => r.ok && files.put(abs(p), r)).catch(() => {})));
    }
    await files.put('./__sums.json', new Response(JSON.stringify(FILE_SUMS), { headers: { 'Content-Type': 'application/json' } }));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CODE && k !== FILES).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  const href = url.origin + url.pathname;
  if (isFile(href)) {   // files: from the phone when we have them (they don't change under the same fingerprint)
    e.respondWith(caches.open(FILES).then((c) => c.match(href).then((hit) => hit || fetch(e.request).then((res) => {
      if (res.ok && res.status === 200) c.put(href, res.clone());
      return res;
    }))));
    return;
  }
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CODE).then((c) => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
""" % (ver, json.dumps(code), json.dumps(static, separators=(',', ':')))
open('sw.js', 'w').write(sw)
print(len(code), 'code files,', len(static), 'other files')
