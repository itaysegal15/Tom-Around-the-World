/* Backups of the 3 saves.
   - Google Drive (automatic): the saves are kept in one small hidden file in the parent's own Google Drive
     (the app's private "appDataFolder" – it can't see or touch any other file). On every start (the Start
     tap) the newest copy of each save is taken – from this phone or from the cloud – and after each change
     it is uploaded again (a few seconds later). Any device signed in with the same Google account gets the
     same saves. Needs config.cloud.clientId.
   - A backup file (always available): download all 3 saves as a file, or load them back.
   - The browser is asked not to clear the game's data by itself. */
(function () {
  const SCOPE = 'https://www.googleapis.com/auth/drive.appdata', FILE = 'tom-around-the-world-saves.json';
  const LS = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* full */ } } };
  let game, token = null, tokenUntil = 0, client = null, upT = 0, busy = false, wantUp = false;

  const Cloud = {
    init(g) {
      game = g;
      try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* not supported */ }
      KQ.Store.onSave = () => this.later();
      addEventListener('visibilitychange', () => { if (document.hidden && wantUp) this.upload(true); });
    },
    // inside the Android app Google's sign-in window can't open: the app signs in itself (window.TomAndroid)
    native() { return !!window.TomAndroid; },
    on() { return !!(window.KOBI_CONFIG.cloud || {}).clientId && (this.native() || !/TomApp/.test(navigator.userAgent)); },
    // the app's answer: a token, or null (not signed in / said no)
    _native(t) {
      const res = this._nres; this._nres = null;
      if (t) { token = t; tokenUntil = Date.now() + 50 * 60000; LS.set('kq-cloud', '1'); }
      if (res) res(!!t);
    },
    linked() { return LS.get('kq-cloud') === '1'; },
    lastSync() { return +(LS.get('kq-cloud-at') || 0); },

    // ------------------------------------------------------------------ Google sign-in (a token for 1 hour)
    loadGis() {
      if (window.google && google.accounts && google.accounts.oauth2) return Promise.resolve();
      return new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    },
    // must be called from a tap (the browser opens Google's small window)
    connect(silent) {
      if (!this.on()) return Promise.resolve(false);
      if (token && Date.now() < tokenUntil - 60000) return Promise.resolve(true);
      if (this.native()) return new Promise((res) => {
        if (this._nres) this._nres(false);
        this._nres = res; setTimeout(() => { if (this._nres === res) { this._nres = null; res(false); } }, 120000);
        try { window.TomAndroid.signIn(!silent || !this.linked()); } catch (e) { this._nres = null; res(false); }
      });
      return this.loadGis().then(() => new Promise((res) => {
        client = google.accounts.oauth2.initTokenClient({
          client_id: window.KOBI_CONFIG.cloud.clientId, scope: SCOPE,
          callback: (r) => {
            if (r && r.access_token) { token = r.access_token; tokenUntil = Date.now() + (r.expires_in || 3600) * 1000; LS.set('kq-cloud', '1'); res(true); } else res(false);
          },
          error_callback: () => res(false),
        });
        client.requestAccessToken({ prompt: silent && this.linked() ? '' : 'consent' });
      })).catch(() => false);
    },
    disconnect() {
      try { if (token && window.google && google.accounts) google.accounts.oauth2.revoke(token, () => {}); } catch (e) { /* ignore */ }
      if (this.native()) {   // the app: forget the account and take back the permission, so the next connect asks which account
        try { if (window.TomAndroid.signOut) window.TomAndroid.signOut(); } catch (e) { /* older app */ }
        if (token) fetch('https://oauth2.googleapis.com/revoke?token=' + encodeURIComponent(token), { method: 'POST', mode: 'no-cors' }).catch(() => {});
      }
      token = null; this.id = null; LS.set('kq-cloud', '0'); LS.set('kq-cloud-first', '0');   // the next account starts fresh
    },
    api(path, opts = {}) {
      return fetch('https://www.googleapis.com' + path, Object.assign({}, opts, { headers: Object.assign({ Authorization: 'Bearer ' + token }, opts.headers || {}) }))
        .then((r) => { if (r.status === 401) { token = null; throw new Error('auth'); } if (!r.ok) throw new Error('http ' + r.status); return r; });
    },
    fileId() {
      if (this.id) return Promise.resolve(this.id);
      return this.api(`/drive/v3/files?spaces=appDataFolder&fields=files(id,name)&q=${encodeURIComponent(`name='${FILE}'`)}`)
        .then((r) => r.json()).then((j) => (this.id = (j.files && j.files[0] && j.files[0].id) || null));
    },

    // ------------------------------------------------------------------ the saves, all together
    local() {
      const out = { v: 1, at: Date.now(), slots: {} };
      for (const i of [1, 2, 3]) {
        const d = KQ.Store.peek(i), del = KQ.Store.deletedAt(i);
        out.slots[i] = d ? { data: d, at: d.updatedAt || 0 } : del ? { deleted: true, at: del } : null;
      }
      return out;
    },
    // take the newest of each save (here or there); returns whether this phone changed
    merge(remote) {
      let changed = false;
      // the first time on a new phone, the saves in the cloud win (so an empty new phone never overwrites them)
      const first = LS.get('kq-cloud-first') !== '1';
      for (const i of [1, 2, 3]) {
        const r = remote && remote.slots && remote.slots[i], l = this.local().slots[i];
        if (!r || (!first && l && l.at >= r.at)) continue;
        if (first && r.deleted) continue;
        if (r.deleted) { if (l && !l.deleted) { KQ.Store.remove(i); changed = true; } }
        else { KQ.Store.put(i, r.data); changed = true; }
      }
      if (changed) game.store.reload();
      return changed;
    },
    // on start: bring the newest saves, then send ours
    sync() {
      if (!token || busy) return Promise.resolve(false);
      busy = true;
      return this.fileId()
        .then((id) => (id ? this.api(`/drive/v3/files/${id}?alt=media`).then((r) => r.json()).catch(() => null) : null))
        .then((remote) => { const ch = this.merge(remote); LS.set('kq-cloud-first', '1'); return this.upload().then(() => ch); })
        .catch(() => false)
        .finally(() => { busy = false; });
    },
    later() { wantUp = true; if (!token) return; clearTimeout(upT); upT = setTimeout(() => this.upload(), 8000); },
    upload(leaving) {
      if (!token) return Promise.resolve();
      wantUp = false; clearTimeout(upT);
      const body = JSON.stringify(this.local());
      const meta = { name: FILE, parents: ['appDataFolder'] };
      return this.fileId().then((id) => {
        if (id) return this.api(`/upload/drive/v3/files/${id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body, keepalive: !!leaving && body.length < 60000 });
        const b = 'kq' + Math.random().toString(36).slice(2);
        const multi = `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${b}--`;
        return this.api('/upload/drive/v3/files?uploadType=multipart&fields=id', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + b }, body: multi })
          .then((r) => r.json()).then((j) => { this.id = j.id; });
      }).then(() => LS.set('kq-cloud-at', String(Date.now()))).catch(() => { wantUp = true; });
    },
    // the Start tap: sign in quietly (if this phone was linked before) and sync
    onStart() {
      if (!this.on() || !this.linked()) return Promise.resolve(false);
      return this.connect(true).then((ok) => (ok ? this.sync() : false));
    },

    // ------------------------------------------------------------------ backup file
    exportFile() {
      const blob = new Blob([JSON.stringify(this.local())], { type: 'application/json' });
      const a = document.createElement('a'), d = new Date();
      a.href = URL.createObjectURL(blob); a.download = `tom-saves-${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}.json`;
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    },
    importFile() {
      return new Promise((res) => {
        const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
        inp.onchange = () => {
          const f = inp.files && inp.files[0]; if (!f) return res(false);
          f.text().then((t) => {
            const j = JSON.parse(t); if (!j || !j.slots) return res(false);
            for (const i of [1, 2, 3]) { const s = j.slots[i]; if (s && s.data) KQ.Store.put(i, s.data); }
            game.store.reload(); this.later(); res(true);
          }).catch(() => res(false));
        };
        inp.click();
      });
    },
  };
  window.KQ = window.KQ || {};
  window.KQ.Cloud = Cloud;
})();
