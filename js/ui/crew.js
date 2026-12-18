/* Inside Tom's spaceship: a cozy little room where every pet he has discovered lives.
   Pets wander, nap and play on their own; tapping them makes them react. A shelf shows the
   secret moons he has found, the statues and decorations he bought, his flag stickers,
   and a basket to throw the pets into. */
(function () {
  const $ = (id) => document.getElementById(id);
  const CFG = () => window.KOBI_CONFIG;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let timers = [], pets = [];

  function stopAll() {
    timers.forEach(clearTimeout); timers = [];
    pets = [];
  }

  const Crew = {
    open(game, keep) {
      KQ.CrewToys.unmount(); stopAll();
      if (!keep) { game.store.data.baskets = 0; game.store.save(); this.named = new Set(); } // the basket count starts over on every visit
      const el = $('crew'), A = KQ.Art, P = KQ.Pets;
      const crew = P.list().filter((p) => game.store.data.crew[p.id]);
      const secrets = CFG().secretMoons.filter((m) => game.store.hasMoon(m.id));
      const d = game.store.data, SH = KQ.SHOP, SA = KQ.ShopArt;
      const statues = [...SH.statues, ...SH.wonders, ...(SH.nature || [])].filter((x) => game.store.owns(x.id));
      el.innerHTML = `
        <div class="room">
          <div class="hull"></div>
          <div class="porthole"><div class="ph-space"></div><canvas class="ph-canvas"></canvas><div class="ph-glass"></div></div>
          <button class="scope" id="scope" aria-label="טלסקופ"><svg viewBox="0 0 80 90"><g stroke="#3a2a55" stroke-width="3" stroke-linejoin="round"><path d="M40 52 L22 88 M40 52 L58 88 M40 52 L40 88" fill="none" stroke="#6b4d2e" stroke-width="5" stroke-linecap="round"/><g transform="rotate(-28 40 46)"><rect x="8" y="36" width="56" height="18" rx="6" fill="#ffcf4a"/><rect x="56" y="31" width="16" height="28" rx="5" fill="#5fb8ff"/><rect x="2" y="39" width="10" height="12" rx="3" fill="#ff8fd0"/><rect x="26" y="36" width="6" height="18" fill="#ff9b42"/></g><circle cx="40" cy="52" r="5" fill="#3a2a55"/></g></svg></button>
          <button class="speaker" id="speaker" aria-label="רמקול"><span class="sp-box"><i class="sp-cone big"></i><i class="sp-cone"></i></span><span class="sp-name"></span><span class="sp-notes"><b>♪</b><b>♫</b><b>♪</b></span></button>
          <div class="shelf"><div class="shelf-moons">${secrets.map((m) => `<button class="shelf-moon" data-id="${m.id}">${A.moon(m)}</button>`).join('')}</div><div class="shelf-board"></div></div>
          <div class="room-stickers"></div>
          <div class="hoop" id="hoop"><div class="hoop-board"><span>סלים</span><b id="hoop-score">${d.baskets || 0}</b></div><div class="hoop-net"></div><div class="hoop-rim"></div></div>
          <div class="floor"><div class="rug"></div></div>
          <div class="statues-row">${statues.map((x) => `<button class="statue-btn ${x.id.startsWith('wd-') || x.id.startsWith('nt-') ? 'wonder' : ''}" data-id="${x.id}" aria-label="${x.name}">${SA.statue(x)}</button>`).join('')}</div>
          <div class="beds">${P.list().map((p, i) => `<div class="bed bed-${i}"></div>`).join('')}</div>
          <div class="pet-bed" id="pet-bed"><div class="pb-back"></div><div class="pb-cushion"></div></div>
          <div class="crew-pets"></div>
          <div class="room-ball" id="ball"></div>
        </div>
        <button class="go-back-wide" id="crew-back" aria-label="חזרה">${A.ICON.back}<b>חזרה</b></button>
        <div class="menu-top crew-top">
          <button class="hud-btn corner-btn" id="crew-settings" aria-label="הגדרות">${A.ICON.gear}</button>
          <button class="shop-btn" id="crew-shop" aria-label="חנות"><span class="sb-ico">${KQ.Art.ICON.shop}</span>${KQ.Coins.pill()}</button>
          <button class="menu-tool pass" id="crew-pass" aria-label="הדרכון שלי">${A.ICON.passport}<b>${this.discovered(game).length}</b></button>
          <button class="menu-tool pass" id="crew-moons" aria-label="אוסף הירחים שלי">${A.ICON.moon}<b>${KQ.Screens.moonsHave(game)}</b></button>
          <button class="menu-tool" id="crew-records" aria-label="השיאים שלי">${A.ICON.trophy}</button>
        </div>
        <div class="fpanel crew-panel" id="crew-panel" hidden></div>
        <aside class="fcard crew-card" id="crew-card" hidden></aside>`;
      this.paint(el, d.wall);
      this.stickers(el, game);
      // the row goes from wall to wall; it only starts rolling when there are more than fit
      this.wheel(el.querySelector('.statues-row'), '.statue-btn', (h) => Math.max(4, Math.floor(h.clientWidth / Math.min(80, innerHeight * 0.17))), (b) => {
        KQ.Audio.play('pop'); b.classList.remove('wob'); void b.offsetWidth; b.classList.add('wob');
        KQ.Shop.openItem(KQ.Shop.find(b.dataset.id), { from: 'room' });
      });
      $('crew-shop').onclick = () => { this.calm && this.calm(); KQ.Shop.open(game, () => this.open(game, true)); };
      // opening something over the room: what was open in the room closes (a moon's words, an animal's
      // window) and the speaker's party stops (its lights made the new screen stutter and flicker)
      const calm = () => {
        document.querySelectorAll('.moon-bubble, body > .lm-bubble, .scope-view').forEach((b) => b.remove());
        const sp = document.querySelector('#crew #speaker'); if (sp && sp.classList.contains('on') && KQ.CrewToys.toggleMusic) KQ.CrewToys.toggleMusic();
      };
      this.calm = calm;
      $('crew-pass').onclick = () => { calm(); this.openPassport(game); };
      const above = () => { calm(); document.body.classList.add('from-crew'); };   // the collection / records show above the room
      $('crew-moons').onclick = () => { KQ.Audio.play('click'); above(); KQ.Screens.openCollection(game); };
      $('crew-records').onclick = () => { KQ.Audio.play('click'); above(); KQ.Screens.openRecords(game); };
      const besideShop = () => {
        const top = document.querySelector('#crew .crew-top'); if (!top) return; const r = top.getBoundingClientRect(); if (!r.width) return;
        // one small panel behind the three top buttons; the rest of the top of the wall is free for stickers
        let bg = document.querySelector('#crew .crew-tools-bg');
        if (!bg) { bg = document.createElement('div'); bg.className = 'crew-tools-bg'; $('crew').appendChild(bg); }
        Object.assign(bg.style, { left: (r.left - 6) + 'px', top: (r.top - 5) + 'px', width: (r.width + 12) + 'px', height: (r.height + 10) + 'px' });
        // stickers placed there before: move them down out from behind the buttons
        const t = bg.getBoundingClientRect(), host = document.querySelector('#crew .room-stickers'), hr = host && host.getBoundingClientRect();
        if (host) host.querySelectorAll('[data-c]').forEach((st) => { const sr = st.getBoundingClientRect();
          if (sr.right > t.left && sr.left < t.right && sr.top < t.bottom + 4) { const ny = (t.bottom + 6 + sr.height / 2 - hr.top) / hr.height; st.style.top = ny * 100 + '%'; const dd = game.store.data.stickers; if (dd && dd[st.dataset.c]) dd[st.dataset.c][1] = ny; } });
      };
      requestAnimationFrame(besideShop); clearTimeout(this.passT); this.passT = setTimeout(besideShop, 400);
      this.besideShop = besideShop; if (!this.passResize) { this.passResize = true; addEventListener('resize', () => { if ($('crew-pass') && this.besideShop) this.besideShop(); }); }
      $('crew-back').onclick = () => { KQ.Audio.play('click'); this.close(); };
      // the same top bar as the home screen: settings in the corner, "back" (green) where "read aloud" is there
      $('crew-settings').onclick = () => { KQ.Audio.play('click'); calm(); document.body.classList.add('from-crew'); KQ.Screens.openSettings(game, () => document.body.classList.remove('from-crew')); };
      this.wheel(el.querySelector('.shelf-moons'), '.shelf-moon', 6, (b) => {
        const m = secrets.find((x) => x.id === b.dataset.id);
        b.classList.remove('spin'); void b.offsetWidth; b.classList.add('spin');
        const r = b.getBoundingClientRect();
        KQ.FX.burst(r.left + r.width / 2, r.top + r.height / 2, m.color, 18); KQ.Audio.play('sparkle'); KQ.Screens.sayMoon(m, b);
      });
      KQ.Screens.show('crew');
      KQ.Audio.music('menu');
      if (!keep) KQ.Voice.say('החללית שלי!'); // not when coming back from the shop
      const host = el.querySelector('.crew-pets');
      this.bed = { el: el.querySelector('#pet-bed'), who: null };
      crew.forEach((p, i) => this.addPet(host, p, i, crew.length));
      KQ.CrewToys.mount(el.querySelector('.room'), game);
    },
    list() { return pets; },
    close(game) {
      KQ.CrewToys.unmount(); stopAll(); KQ.Voice.stop(); KQ.Screens.hide('crew');
      // nothing from the room stays behind: no moon/info bubbles, no text, no voice
      document.querySelectorAll('.moon-bubble, body > .lm-bubble, .scope-view').forEach((b) => b.remove());
      if (window.speechSynthesis) speechSynthesis.cancel();
      const g = game || KQ.game; g.store.data.baskets = 0; g.store.save(); // the basket count starts over on every visit
    },

    /* A shelf like a conveyor belt (moons, statues): `visible` items stand in a row; sliding a
       finger left or right moves the row round and round (one item leaves at one end, another comes
       in at the other), settling on whole items. Tapping an item calls onTap(button). */
    wheel(host, sel, visible, onTap) {
      const items = [...host.querySelectorAll(sel)], n = items.length;
      if (!n) return;
      const count = typeof visible === 'function' ? visible : () => visible; // a number, or worked out from the size
      let loop = n > count(host);
      let off = 0, vel = 0, drag = null, raf = 0;
      const slot = () => host.clientWidth / count(host);
      const place = () => {
        loop = n > count(host);
        const W = host.clientWidth, sl = slot(), total = n * sl;
        if (typeof visible === 'function') items.forEach((b) => { b.style.width = (sl - 2) + 'px'; b.style.marginLeft = (-(sl - 2) / 2) + 'px'; });
        items.forEach((b, i) => {
          let x;
          if (!loop) x = W / 2 + (i - (n - 1) / 2) * sl;              // a short row: centred, still
          else { x = (((i * sl + off) % total) + total) % total; if (x > W + sl / 2) x -= total; x += sl / 2; }
          const edge = Math.min(x, W - x) / sl;                         // fade in / out at the ends
          const k = loop ? Math.max(0, Math.min(1, edge + 0.15)) : 1;
          b.style.visibility = k > 0.02 ? 'visible' : 'hidden';
          b.style.transform = `translateX(${x - W / 2}px) scale(${0.55 + 0.45 * k})`;
          b.style.opacity = k;
        });
      };
      const spin = () => {
        off += vel; vel *= 0.92;
        const sl = slot(), snap = Math.round(off / sl) * sl;
        if (Math.abs(vel) < 1.5) off += (snap - off) * 0.2;
        place();
        if (Math.abs(vel) > 0.1 || Math.abs(snap - off) > 0.3) raf = requestAnimationFrame(spin);
        else { off = snap; place(); }
      };
      const move = (e) => {
        if (!drag) return;
        if (KQ.Crew.stickerLift) { drag = null; return; }
        const dx = e.clientX - drag.x; if (Math.abs(dx) > 6) drag.moved = true;
        if (loop) { vel = e.clientX - drag.last; off = drag.off + dx; place(); }
        drag.last = e.clientX;
      };
      const up = (e) => {
        removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
        if (!drag) return; const d = drag; drag = null;
        if (KQ.Crew.stickerLift) return;
        if (d.moved) { if (loop) { KQ.Audio.play('whoosh'); raf = requestAnimationFrame(spin); } return; }
        const b = document.elementsFromPoint(e.clientX, e.clientY).map((x) => x.closest && x.closest(sel)).find((x) => x && host.contains(x));
        if (b) onTap(b);
      };
      host.addEventListener('pointerdown', (e) => {
        e.preventDefault(); cancelAnimationFrame(raf); vel = 0;
        drag = { x: e.clientX, last: e.clientX, off, moved: false };
        addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
      });
      requestAnimationFrame(place);
      addEventListener('resize', place);
    },

    // the colour Tom chose in the shop for the inside of his spaceship
    paint(el, id) {
      const c = KQ.SHOP.colors.find((x) => x.id === id) || KQ.SHOP.colors[0], room = el.querySelector('.room');
      [['--w1', c.wall[0]], ['--w2', c.wall[1]], ['--f1', c.floor[0]], ['--f2', c.floor[1]], ['--ln', c.line]].forEach(([k, v]) => room.style.setProperty(k, v));
      room.classList.toggle('starry', !!c.stars);
    },

    // flag stickers on the wall: Tom can drag them anywhere; tapping one tells its country
    stickers(el, game) {
      const d = game.store.data, host = el.querySelector('.room-stickers');
      const codes = Object.keys(d.stickers || {}).filter((c) => game.store.owns('sk-' + c)), all = [];
      codes.forEach((code, i) => {
        if (!Array.isArray(d.stickers[code])) d.stickers[code] = [rand(0.22, 0.56), rand(0.18, 0.5)];
        const [fx, fy] = d.stickers[code];
        const s = document.createElement('div');
        s.className = 'wall-sticker'; s.dataset.c = code; s.innerHTML = KQ.ShopArt.sticker(code);
        s.style.left = fx * 100 + '%'; s.style.top = fy * 100 + '%';
        s.style.setProperty('--r', (((code.charCodeAt(0) * 7 + code.charCodeAt(1) * 3) % 21) - 10) + 'deg');
        host.appendChild(s);
        all.push({ s, code });
      });
      // Stickers sit on the wall *behind* the shelf, statues and pets, so they are found by position:
      // a long press anywhere on a sticker (even behind a moon) lifts it, and then it follows the finger.
      // A short tap on an uncovered sticker tells its country.
      let down = null;
      const room = el.querySelector('.room');
      const move = (e) => {
        if (!down) return;
        if (!down.lifted) { if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) { clearTimeout(down.timer); down.cancel = true; } return; }
        e.stopPropagation(); e.preventDefault();
        const r = host.getBoundingClientRect(), { s, code } = down.it;
        const nx = clamp((e.clientX - r.left) / r.width, 0.02, 0.98); let ny = clamp((e.clientY - r.top) / r.height, 0.03, 0.97);
        s.style.left = nx * 100 + '%'; s.style.top = ny * 100 + '%';
        // never behind the top buttons (back / shop / passport): keep it just below their panel
        const tb = document.querySelector('#crew .crew-tools-bg'), sr = s.getBoundingClientRect();
        if (tb) { const t = tb.getBoundingClientRect();
          if (sr.right > t.left && sr.left < t.right && sr.top < t.bottom + 4) { ny = clamp((t.bottom + 6 + sr.height / 2 - r.top) / r.height, 0.03, 0.97); s.style.top = ny * 100 + '%'; } }
        d.stickers[code] = [nx, ny];
      };
      const up = (e) => {
        removeEventListener('pointermove', move, true); removeEventListener('pointerup', up, true); removeEventListener('pointercancel', up, true);
        if (!down) return;
        const dn = down; down = null; clearTimeout(dn.timer); dn.it.s.classList.remove('lift'); this.liftBack(dn.it.s, host);
        if (dn.lifted) { setTimeout(() => { this.stickerLift = false; }, 0); game.store.save(); KQ.Audio.play('click'); return; }
        if (dn.cancel || dn.covered) return;
        KQ.Audio.play('pop');
        KQ.Free.renderCard($('crew-card'), game.byCode[dn.it.code], { onClose: () => { $('crew-card').hidden = true; } });
      };
      room.addEventListener('pointerdown', (e) => {
        if (e.target.closest('.crew-pet')) return; // pets are in front of the stickers
        const it = [...all].reverse().find(({ s }) => { const r = s.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; });
        if (!it) return;
        down = { x: e.clientX, y: e.clientY, it, lifted: false, covered: !it.s.contains(e.target) };
        down.timer = setTimeout(() => {
          if (!down || down.cancel) return;
          down.lifted = true; this.stickerLift = true; // the shelf/statue wheels ignore this touch now
          host.appendChild(it.s); it.s.classList.add('lift'); this.liftOut(it.s, host);
          KQ.Audio.play('pop'); if (navigator.vibrate) navigator.vibrate(20);
        }, 380);
        addEventListener('pointermove', move, true); addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
      }, true);
      game.store.save();
    },

    // a lifted sticker alone goes to a layer in front of everything (the others stay on the wall behind)
    liftOut(s, host) {
      let top = host.parentNode.querySelector('.stickers-top');
      if (!top) { top = document.createElement('div'); top.className = 'room-stickers stickers-top'; host.parentNode.appendChild(top); }
      top.appendChild(s);
    },
    liftBack(s, host) { if (s.parentNode !== host) host.appendChild(s); },
    // the basket: a pet thrown through the hoop scores; 10 baskets bring a secret moon
    hoopHit(st, prevMid, mid, cx) {
      const hoop = document.getElementById('hoop'); if (!hoop) return false;
      const r = hoop.querySelector('.hoop-rim').getBoundingClientRect();
      const ry = r.top + r.height / 2, rc = r.left + r.width / 2;
      if (!(prevMid < ry && mid >= ry && Math.abs(cx - rc) < r.width * 0.55)) return false;
      const game = KQ.game, d = game.store.data;
      d.baskets = (d.baskets || 0) + 1; game.store.save();
      const sc = document.getElementById('hoop-score'); sc.textContent = d.baskets;
      sc.classList.remove('bump'); void sc.offsetWidth; sc.classList.add('bump');
      hoop.classList.remove('score'); void hoop.offsetWidth; hoop.classList.add('score');
      KQ.Audio.play('swish'); KQ.FX.confetti(rc, ry, 40);
      st.vx = (rc - cx) * 2; // drop straight through the net
      KQ.Ach.bump('baskets');                           // 10 altogether -> s-basket
      return true;
    },

    // Tom's passport: every country he has identified correctly in the adventure
    discovered(game) {
      const d = game.store.data, set = new Set(Object.keys(d.found || {}));
      return game.countries.filter((c) => set.has(c.c)).sort((a, b) => a.he.localeCompare(b.he, 'he'));
    },
    // what Tom met in the free trip: animals (kept by name) and foods (by id)
    metAnimals(game) {
      const names = Object.keys((game.store.data.stats || {}).freeAnimals || {}), seen = new Set();
      return Object.entries(KQ.ANIMALS || {}).filter(([id, a]) => names.includes(a.name) && !seen.has(a.name) && seen.add(a.name)).map(([id, a]) => Object.assign({ type: 'animal', id }, a));
    },
    metFoods(game) {
      const ids = (game.store.data.stats || {}).freeFoods || {};
      return Object.entries(KQ.FOODS || {}).filter(([id]) => ids[id]).map(([id, f]) => Object.assign({ type: 'food', id }, f));
    },
    // Tom's passport, in three parts: countries (from the games), animals and foods (from the free trip)
    // opts (the free trip): onCountry(code), onItem(type, id), onClose() – what a tap does there
    openPassport(game, panelId = 'crew-panel', cardId = 'crew-card', tab = 'countries', opts = {}) {
      KQ.Audio.play('click'); document.querySelectorAll('.lm-bubble').forEach((b) => b.remove()); if (tab === 'countries') KQ.Voice.say('הדרכון שלי!');
      const list = this.discovered(game), I = KQ.Art.ICON, animals = this.metAnimals(game), foods = this.metFoods(game);
      const allAnimals = new Set(Object.values(KQ.ANIMALS || {}).map((a) => a.name)).size, allFoods = Object.keys(KQ.FOODS || {}).length;
      const tabs = [['countries', 'מדינות', list.length, game.countries.length], ['animals', 'חיות', animals.length, allAnimals], ['foods', 'מאכלים', foods.length, allFoods]];
      const item = (x, i) => `<button class="stamp item" data-t="${x.type}" data-id="${x.id}" style="--r:${((i * 37) % 17) - 8}deg"><span class="it-pic"><img src="assets/photos/${x.type === 'food' ? 'fd' : 'an'}-${x.id}.jpg" alt="" onerror="this.replaceWith(Object.assign(document.createElement('b'),{textContent:'${x.emoji}'}))"></span><span>${x.name}</span></button>`;
      const body = tab === 'countries'
        ? (list.length ? list.map((c, i) => `<button class="stamp" data-c="${c.c}" style="--r:${((i * 37) % 17) - 8}deg"><img src="flags/${c.c}.svg" alt=""><span>${c.he}</span></button>`).join('') : `<div class="pp-empty">${I.globe}</div>`)
        : ((tab === 'animals' ? animals : foods).map(item).join('') || `<div class="pp-empty pp-hint">${tab === 'animals' ? 'בטיול החופשי לוחצים על חיה – והיא נכנסת לכאן!' : 'בטיול החופשי לוחצים על מאכל – והוא נכנס לכאן!'}</div>`);
      const p = $(panelId);
      p.innerHTML = `<button class="fc-close" id="cp-close" aria-label="סגירה">${I.close}</button>
        <div class="pp-head"><span class="ico">${I.passport}</span><h3>הדרכון של ${window.KOBI_CONFIG.player.nickname}</h3></div>
        <div class="pp-tabs">${tabs.map(([id, name, n, all]) => `<button class="pp-tab ${id === tab ? 'on' : ''}" data-tab="${id}">${name} <b>${n}</b><small>/${all}</small></button>`).join('')}</div>
        <div class="pp-grid ${tab !== 'countries' ? 'items' : ''}">${body}</div>`;
      p.hidden = false; if (!p.classList.contains('in')) { p.classList.remove('in'); void p.offsetWidth; p.classList.add('in'); }
      const closeIt = () => { if (p.hidden) return; KQ.Audio.play('click'); p.hidden = true; if ($(cardId)) $(cardId).hidden = true; KQ.Voice.stop(); document.querySelectorAll('.lm-bubble').forEach((b) => b.remove()); opts.onClose && opts.onClose(); document.removeEventListener('click', outside, true); };
      // closes with the X – or with a tap anywhere outside the passport (and outside a window it opened)
      const outside = (e) => { if (p.hidden) return document.removeEventListener('click', outside, true); if (!e.target.closest || e.target.closest('#' + panelId + ', .lm-bubble, .fcard, #' + cardId + ', .modal, #confirm')) return; closeIt(); };
      document.removeEventListener('click', this._ppOutside || (() => {}), true); this._ppOutside = outside;
      setTimeout(() => document.addEventListener('click', outside, true), 0);
      // the X closes on the touch itself (some phones never turned that touch into a "click" here),
      // and the click that follows is swallowed so it can't open what was underneath
      $('cp-close').onclick = closeIt;
      $('cp-close').addEventListener('pointerdown', (e) => {
        e.preventDefault(); e.stopPropagation(); closeIt();
        const eat = (ev) => { ev.preventDefault(); ev.stopPropagation(); };
        document.addEventListener('click', eat, true); setTimeout(() => document.removeEventListener('click', eat, true), 450);
      });
      p.querySelectorAll('.pp-tab').forEach((b) => b.onclick = () => {
        document.querySelectorAll('.lm-bubble').forEach((x) => x.remove()); KQ.Voice.stop();
        this.openPassport(game, panelId, cardId, b.dataset.tab, opts); KQ.Voice.say(b.textContent.replace(/[\d/]+/g, '').trim() + '!');
      });
      p.querySelectorAll('.stamp:not(.item)').forEach((b) => b.onclick = () => {
        KQ.Audio.play('pop');
        if (opts.onCountry) return opts.onCountry(b.dataset.c);
        document.querySelectorAll('.lm-bubble').forEach((x) => x.remove());   // (an animal's or food's window closes)
        KQ.Free.renderCard($(cardId), game.byCode[b.dataset.c], { onClose: () => { $(cardId).hidden = true; } });
      });
      p.querySelectorAll('.stamp.item').forEach((b) => b.onclick = () => {
        if (opts.onItem) { KQ.Audio.play('pop'); return opts.onItem(b.dataset.t, b.dataset.id); }
        if ($(cardId)) $(cardId).hidden = true;   // one window at a time: a country's card closes
        const src = b.dataset.t === 'food' ? KQ.FOODS[b.dataset.id] : KQ.ANIMALS[b.dataset.id];
        KQ.Free.landmarkFact(Object.assign({ type: b.dataset.t, id: b.dataset.id }, src), b);
      });
    },

    /* ---- pets living in the room: a tiny physics world ----
       Each pet walks, sits, naps or plays on its own. Tom can drag a pet anywhere and let go:
       it falls, bounces and lands with a reaction. Now and then two pets meet and play together. */
    addPet(host, pet, i, n) {
      const el = document.createElement('div');
      el.className = 'pet crew-pet'; el.dataset.pet = pet.id;
      el.innerHTML = `<div class="pet-body"><img src="${KQ.Pets.src(pet.poses.sit)}" alt="" draggable="false"></div>`;
      host.appendChild(el);
      const W = innerWidth;
      const st = { el, img: el.querySelector('img'), body: el.querySelector('.pet-body'), pet,
        x: this.bedX(i, n, W), y: 0, vx: 0, vy: 0, dir: i % 2 ? -1 : 1,
        mode: 'idle', until: performance.now() + rand(600, 2200), frame: 0, frameAt: 0 };
      pets.push(st);
      this.setPose(st, 'sit');
      this.bindPet(st);
      if (!this.loopOn) { this.loopOn = true; this.last = performance.now(); requestAnimationFrame((t) => this.loop(t)); }
    },
    bedX(i, n, W) { // start each pet on its own rug
      return W * (0.3 + (0.62 * (i + 0.5)) / n); // spread out, clear of the pets' bed
    },
    setPose(st, pose) {
      st.pose = pose;
      st.el.dataset.pose = pose;
      const p = st.pet.poses[pose];
      st.img.src = KQ.Pets.src(Array.isArray(p) ? p[0] : p);
      st.img.style.transform = st.dir < 0 ? 'scaleX(-1)' : '';
      const z = st.el.querySelector('.zzz'); if (z) z.remove();
      if (pose === 'nap') st.el.insertAdjacentHTML('beforeend', '<span class="zzz">z<b>z</b><i>z</i></span>');
      st.el.classList.toggle('napping', pose === 'nap');
    },
    bindPet(st) {
      let down = null;
      st.el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        st.el.setPointerCapture && st.el.setPointerCapture(e.pointerId);
        const r = st.el.getBoundingClientRect();
        down = { x: e.clientX, y: e.clientY, t: performance.now(), base: r.bottom + st.y, offY: r.bottom - e.clientY, dragging: false, hist: [] };
      });
      st.el.addEventListener('pointermove', (e) => {
        if (!down) return;
        if (!down.dragging && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) {
          if (this.bed && this.bed.who === st) { this.bed.who = null; this.bed.el.classList.remove('busy'); st.el.classList.remove('in-bed'); }
          down.dragging = true; st.mode = 'drag'; st.holdMark = null;
          this.setPose(st, 'happy'); st.el.classList.add('dragging');
          KQ.Audio.play(st.pet.sound === 'bark' ? 'bark' : 'meow');
        }
        if (down.dragging) {
          st.x = clamp(e.clientX, 30, innerWidth - 30);
          st.y = Math.max(0, down.base - e.clientY - down.offY);
          down.hist.push({ t: performance.now(), x: e.clientX, y: e.clientY }); if (down.hist.length > 5) down.hist.shift();
        }
      });
      const up = (e) => {
        if (!down) return;
        const d = down; down = null;
        st.el.classList.remove('dragging');
        if (d.dragging) {
          const h = d.hist, a = h[0], b = h[h.length - 1], dt = a && b ? Math.max(16, b.t - a.t) : 16;
          st.vx = a ? clamp(((b.x - a.x) / dt) * 1000, -900, 900) : 0;
          st.vy = a ? clamp((-(b.y - a.y) / dt) * 1000, -600, 1250) : 0;
          st.mode = 'fall'; st.scored = false;
        } else if (!['react', 'wild', 'tobed', 'dance', 'carry'].includes(st.mode)) {
          this.tap(st, e.clientX, e.clientY);
        }
      };
      st.el.addEventListener('pointerup', up);
      st.el.addEventListener('pointercancel', up);
    },
    /* Tapping a pet in the room: the first tap (each visit) says its name; after that it "says" a
       random narrator line. A sleeping pet only gets lines that suit sleeping, and keeps sleeping.
       One line makes the pet jump wildly around the room (line.wild = seconds into the line). */
    // something is being said right now (a name or a line): wait for it to finish
    talking() { return KQ.Voice.busy() || !!(this.talkAudio && !this.talkAudio.paused && !this.talkAudio.ended); },
    tap(st, x, y) {
      this.named = this.named || new Set();
      if (this.talking()) { // no talking over each other: just a little hop
        st.body.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-14px)' }, { transform: 'translateY(0)' }], { duration: 300 });
        return;
      }
      const sleeping = st.el.classList.contains('napping');
      if (!this.named.has(st.pet.id) && !sleeping) {
        this.named.add(st.pet.id);
        this.react(st, x, y);
        this.holdUntil(st, KQ.Voice.say(st.pet.name + '!'), 400);
        return;
      }
      const line = this.talk(sleeping);
      if (!line) return;
      if (sleeping) { // a little wriggle; it keeps sleeping and wakes 3 seconds after the line
        st.body.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-4deg)' }, { transform: 'rotate(3deg)' }, { transform: 'rotate(0)' }], { duration: 500 });
        this.holdUntil(st, line.done, 3000);
        return;
      }
      this.react(st, x, y);
      this.holdUntil(st, line.done, 400); // keeps its happy face while "talking"
      const a = this.talkAudio;
      if (line.wild != null) {
        setTimeout(() => { if (this.talkAudio === a && st.el.isConnected) this.wild(st, Math.max(1500, ((a.duration || 6) - a.currentTime) * 1000)); }, line.wild * 1000);
      }
      (line.hops || []).forEach((t) => setTimeout(() => { if (this.talkAudio === a && st.el.isConnected) this.bigHop(st); }, t * 1000));
    },
    // stay in the current state (face/sleep) until the talking is done, then a little longer
    holdUntil(st, done, after) {
      st.until = performance.now() + 60000;
      const mark = st.holdMark = {};
      Promise.race([Promise.resolve(done), new Promise((r) => setTimeout(r, 20000))]).then(() => {
        if (st.holdMark === mark) st.until = performance.now() + after;
      });
    },
    // one wild jump (the counting line jumps on every number)
    bigHop(st) {
      this.setPose(st, 'play');
      KQ.Audio.play('boing');
      const h = Math.min(200, innerHeight * 0.35), r = (Math.random() < 0.5 ? -1 : 1) * 25;
      st.body.animate([{ transform: 'translateY(0) rotate(0)' }, { transform: `translateY(-${h}px) rotate(${r}deg) scale(1.1)` }, { transform: 'translateY(0) rotate(0)' }], { duration: 420, easing: 'ease-out' });
    },
    // a random narrator line (never the same one twice in a row); returns the line with .done (a promise)
    talk(sleeping) {
      const L = (KQ.CREW_TALK || []).filter((l) => !!l.sleep === !!sleeping);
      if (!L.length) return null;
      let line; do { line = L[Math.floor(Math.random() * L.length)]; } while (L.length > 1 && line === this.lastTalk);
      this.lastTalk = line;
      const st = KQ.game && KQ.game.store.data.settings;
      if (st && !st.voice && !st.sfx) return null;   // all sound is off
      if (this.talkAudio) { try { this.talkAudio.pause(); } catch (e) {} }
      const a = this.talkAudio = new Audio(line.src);
      const done = new Promise((res) => {
        const end = () => { KQ.Audio.duck(false); res(); };
        KQ.Audio.duck(true); a.onended = a.onerror = end;
        a.play().catch(end);
      });
      return Object.assign({}, line, { done });
    },
    // jumping wildly all over the room
    wild(st, ms) {
      st.mode = 'wild'; st.until = performance.now() + ms; st.partner = null; st.holdMark = null;
      st.wildNext = 0; this.setPose(st, 'play');
    },
    react(st, x, y, pose) {
      st.mode = 'react'; st.until = performance.now() + 1700; st.partner = null;
      KQ.Pets.react(st.el, st.img, st.pet, pose || st.pose || 'sit', x, y, true); // the room decides what is said
    },
    /* ---- the pets' bed: the only place they sleep. One pet at a time; a nap lasts 10 seconds.
       Dropping a pet on the bed puts it to sleep; picking it up wakes it. */
    bedCenter() { const r = this.bed.el.getBoundingClientRect(); return r.left + r.width / 2; },
    overBed(x) { if (!this.bed) return false; const r = this.bed.el.getBoundingClientRect(); return x > r.left - 10 && x < r.right + 10; },
    sleepIn(st) {
      const r = this.bed.el.getBoundingClientRect(), pr = st.el.getBoundingClientRect();
      this.bed.who = st; this.bed.el.classList.add('busy');
      st.mode = 'bed'; st.x = r.left + r.width / 2; st.vx = st.vy = 0; st.partner = null;
      // lift the pet so its feet rest on the cushion (pr.bottom + st.y is its floor line)
      this.bedLift = Math.max(0, (pr.bottom + st.y) - (r.bottom - r.height * 0.42));
      st.el.classList.add('in-bed');
      this.setPose(st, 'nap'); st.until = performance.now() + 10000;
      KQ.Audio.play('pop');
    },
    wake(st) {
      if (this.bed.who === st) { this.bed.who = null; this.bed.el.classList.remove('busy'); }
      st.el.classList.remove('in-bed');
      st.y = 0; st.mode = 'walk'; this.setPose(st, 'walk');
      const r = this.bed.el.getBoundingClientRect();
      st.target = r.right + rand(40, 140); // hops out and walks off
      st.body.animate([{ transform: 'scale(1, .9)' }, { transform: 'translateY(-26px) scale(1.05)' }, { transform: 'none' }], { duration: 420 });
    },
    pick(st) { // choose what to do next
      const now = performance.now(), W = innerWidth;
      if (KQ.CrewToys.dancing()) { st.mode = 'dance'; st.baseX = st.x; st.danceSeed = Math.random() * 4; return; } // the music is on: dance!
      const r = Math.random();
      const others = pets.filter((o) => o !== st && o.mode === 'idle');
      if (others.length && r < 0.3) { // play together
        const o = pick(others), mid = clamp((st.x + o.x) / 2, W * 0.18, W * 0.82);
        st.partner = o; o.partner = st;
        const side = st.x < o.x ? -1 : 1;
        st.mode = o.mode = 'meet';
        st.target = mid + side * 45; o.target = mid - side * 45;
        this.setPose(st, 'walk'); this.setPose(o, 'walk');
        return;
      }
      if (r < 0.62) { st.mode = 'walk'; st.target = rand(W * 0.24, W * 0.9); this.setPose(st, 'walk'); return; }
      if (r < 0.8 && this.bed && !this.bed.who) { st.mode = 'tobed'; st.target = this.bedCenter(); this.bed.who = st; this.setPose(st, 'walk'); return; }
      st.mode = 'idle'; this.setPose(st, Math.random() < 0.5 ? 'sit' : 'play'); st.until = now + rand(2200, 4200);
    },
    loop(now) {
      if (!pets.length || !pets.some((st) => st.el.isConnected)) { this.loopOn = false; return; }   // the room is closed: stop
      const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
      const W = innerWidth;
      for (const st of pets) {
        if (!st.el.isConnected) continue;
        if (st.mode === 'idle' && now > st.until) this.pick(st);
        if (st.mode === 'react' && now > st.until) { st.mode = 'idle'; this.setPose(st, 'sit'); st.until = now + rand(800, 2000); }
        if (st.mode === 'bed' && now > st.until) this.wake(st);
        if (st.mode === 'walk' || st.mode === 'meet' || st.mode === 'tobed') {
          const d = st.target - st.x;
          st.dir = d >= 0 ? 1 : -1;
          if (Math.abs(d) < 4) {
            if (st.mode === 'tobed') this.sleepIn(st);
            else if (st.mode === 'walk') { st.mode = 'idle'; this.setPose(st, 'sit'); st.until = now + rand(1500, 3000); }
            else { st.mode = 'waiting'; this.setPose(st, 'sit'); this.tryPlay(st, now); }
          } else {
            st.x += st.dir * 95 * dt;
            if (now > st.frameAt) { st.frameAt = now + 150; st.frame = (st.frame + 1) % 3; st.img.src = KQ.Pets.src(st.pet.poses.walk[st.frame]); st.img.style.transform = st.dir < 0 ? 'scaleX(-1)' : ''; }
          }
        }
        if (st.mode === 'wild') {
          if (now > st.wildNext) { st.wildNext = now + rand(350, 600); st.target = rand(W * 0.08, W * 0.92); st.hop = rand(60, Math.min(220, innerHeight * 0.45)); st.hopT = now; KQ.Audio.play('boing'); }
          const d = st.target - st.x; st.dir = d >= 0 ? 1 : -1;
          st.x += clamp(d, -900 * dt, 900 * dt);
          const ph = Math.min(1, (now - st.hopT) / 420);
          st.y = Math.sin(ph * Math.PI) * st.hop;
          st.img.style.transform = st.dir < 0 ? 'scaleX(-1)' : '';
          if (now > st.until) { st.mode = 'idle'; st.y = 0; this.setPose(st, 'sit'); st.until = now + rand(1200, 2500); }
        }
        if (st.mode === 'together') {
          const ph = (now - st.playStart) / 1000;
          st.y = Math.max(0, Math.sin(ph * 7 + (st.lead ? 0 : Math.PI)) * 22);
          if (Math.random() < 0.04) KQ.FX.love(st.el.getBoundingClientRect().left + 40, st.el.getBoundingClientRect().top, st.pet.particle, 2);
          if (now > st.until) { st.mode = 'idle'; st.y = 0; st.partner = null; this.setPose(st, 'sit'); st.until = now + rand(1500, 3000); }
        }
        if (st.mode === 'fall') {
          const r0 = st.el.getBoundingClientRect(), prevMid = r0.top + r0.height / 2;
          st.vy -= 2200 * dt; st.y += st.vy * dt; st.x += st.vx * dt; st.vx *= 0.99;
          // (baskets are scored only with the ball, not by throwing the pets)
          if (st.x < 30 || st.x > W - 30) { st.x = clamp(st.x, 30, W - 30); st.vx = -st.vx * 0.6; }
          if (st.y <= 0) {
            st.y = 0;
            if (st.vy < -320) { st.vy = -st.vy * 0.38; KQ.Audio.play('boing'); st.body.animate([{ transform: 'scale(1.2, .75)' }, { transform: 'none' }], { duration: 220 }); }
            else {
              st.vy = 0; st.vx = 0;
              const r = st.el.getBoundingClientRect();
              st.body.animate([{ transform: 'scale(1.25, .7)' }, { transform: 'scale(.95, 1.08)' }, { transform: 'none' }], { duration: 380 });
              if (this.overBed(st.x) && (!this.bed.who || this.bed.who === st)) { this.sleepIn(st); continue; }
              this.setPose(st, 'sit');
              this.react(st, r.left + r.width / 2, r.top + r.height / 3, 'sit');
            }
          }
        }
        if (st.mode === 'fetch' || st.mode === 'carry' || st.mode === 'dance') KQ.CrewToys.step(st, now, dt);
        else if (st.body.style.rotate) st.body.style.rotate = '';
        if (st.mode === 'bed') st.y = this.bedLift || 0;
        st.el.style.transform = `translate(${st.x}px, ${-st.y}px)`;
        st.el.style.zIndex = st.mode === 'drag' || st.mode === 'fall' ? 5 : 2;
      }
      requestAnimationFrame((t) => this.loop(t));
    },
    tryPlay(st, now) {
      const o = st.partner;
      if (!o || o.partner !== st) { st.mode = 'idle'; st.until = now + 1000; return; }
      if (o.mode !== 'waiting') return; // wait for the friend to arrive
      [st, o].forEach((p, i) => {
        p.mode = 'together'; p.playStart = now; p.until = now + 2600; p.lead = i === 0;
        p.dir = p.x < (i ? st.x : o.x) ? 1 : -1;
        this.setPose(p, 'play');
      });
      KQ.Audio.play(st.pet.sound); setTimeout(() => KQ.Audio.play(o.pet.sound), 350);
      const r1 = st.el.getBoundingClientRect(), r2 = o.el.getBoundingClientRect();
      KQ.FX.love((r1.left + r2.right) / 2, Math.min(r1.top, r2.top), 'heart', 12);
    },
  };
  window.KQ = window.KQ || {};
  window.KQ.Crew = Crew;
})();
