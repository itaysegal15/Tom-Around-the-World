/* First start (and after an update): download every picture, flag, sound and font into the lasting
   media cache before the game opens, with a % bar on the loading screen. Later starts find
   everything already there and go straight in. Uses the same cache and keys as sw.js. */
(function () {
  const MEDIA = 'kq-media';
  const isCode = (p) => /\.(html|js|css|json|webmanifest)$/.test(p);
  const base = new URL('./', location.href).href;
  const keyOf = (p, h) => base + encodeURI(p) + '?h=' + h;
  const fmtMB = (b) => (b / 1048576).toFixed(b < 10485760 ? 1 : 0);

  const Preload = {
    // { have, total } in bytes: how much of the game is saved on this device (for Settings -> About)
    async status() {
      const F = window.KQ_FILES;
      if (!F || !('caches' in window)) return null;
      try {
        const m = await caches.open(MEDIA), keys = new Set((await m.keys()).map((r) => r.url));
        let have = 0, total = 0;
        for (const p in F) { if (isCode(p)) continue; total += F[p][1]; if (keys.has(keyOf(p, F[p][0]))) have += F[p][1]; }
        return { have, total };
      } catch (e) { return null; }
    },
    // resolves when everything is saved (or when it can't be: no cache support, offline, errors)
    async run() {
      const F = window.KQ_FILES, box = document.getElementById('loading');
      if (!F || !('caches' in window) || !/^https?:$/.test(location.protocol)) return;
      let m, keys;
      try { m = await caches.open(MEDIA); keys = new Set((await m.keys()).map((r) => r.url)); } catch (e) { return; }
      const todo = Object.keys(F).filter((p) => !isCode(p) && !keys.has(keyOf(p, F[p][0])));
      if (!todo.length) return;
      if (navigator.onLine === false) return;   // offline: play with what there is
      try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { /* not offered */ }
      // the loading screen becomes a real progress bar
      const total = todo.reduce((n, p) => n + F[p][1], 0);
      box.classList.add('pct');
      box.innerHTML = `<div class="ld-title">טוען את העולם...</div><div class="ld-pct" id="ld-pct">0%</div>
        <div class="bar"><i id="ld-bar"></i></div><div class="ld-mb" id="ld-mb"></div>`;
      const pct = document.getElementById('ld-pct'), bar = document.getElementById('ld-bar'), mb = document.getElementById('ld-mb');
      let done = 0, shown = -1;
      const show = () => {
        const k = Math.min(100, Math.floor((done / total) * 100));
        if (k === shown) return; shown = k;
        pct.textContent = k + '%'; bar.style.width = k + '%';
        mb.textContent = `${fmtMB(done)} / ${fmtMB(total)} MB`;
      };
      show();
      const one = async (p) => {
        const key = keyOf(p, F[p][0]);
        for (let tries = 0; tries < 3; tries++) {
          try {
            // straight from the network (the service worker lets "pre=1" pass), saved once under its usual key
            const res = await fetch(key + '&pre=1');
            if (res.ok && res.status === 200) { await m.put(key, res); return true; }
          } catch (e) { /* network hiccup: try again */ }
          await new Promise((r) => setTimeout(r, 600 * (tries + 1)));
        }
        return false;
      };
      // a few downloads at a time; small files first, so the % moves from the very start
      const queue = todo.sort((a, b) => F[a][1] - F[b][1]);
      let fails = 0;
      const worker = async () => {
        while (queue.length && fails < 40) {
          const p = queue.shift();
          if (!(await one(p))) fails++;
          done += F[p][1]; show();
        }
      };
      // most files are small voice clips: many at a time, so the waiting between them doesn't add up
      await Promise.all(Array.from({ length: 20 }, worker));
      done = total; show();
      await new Promise((r) => setTimeout(r, 250));
    },
  };
  window.KQ = window.KQ || {};
  window.KQ.Preload = Preload;
})();
