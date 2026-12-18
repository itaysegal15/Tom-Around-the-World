/* Menu, Power Moon collection, records, settings and modal screens. */
(function () {
  const $ = (id) => document.getElementById(id);
  const A = () => KQ.Art;
  const A_ = A;
  const CFG = () => window.KOBI_CONFIG;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // twinkling stars: 3 layers painted once (each holds a third of the stars) that fade in turn –
  // 3 moving layers instead of one per star, so the phone draws much less every frame
  function stars(n) {
    const layer = (k) => {
      const g = [];
      for (let i = 0; i < Math.ceil(n / 3); i++) {
        const r = Math.random() < 0.15 ? 1.5 : 1;
        g.push(`radial-gradient(circle at ${(Math.random() * 100).toFixed(2)}% ${(Math.random() * 100).toFixed(2)}%, #fff ${r}px, transparent ${r + 0.8}px)`);
      }
      return `<i class="sf${k}" style="background-image:${g.join(',')}"></i>`;
    };
    return `<div class="starfield layers">${layer(0)}${layer(1)}${layer(2)}</div>`;
  }

  // Paints the real world map into an image used as a rotating globe texture.
  // Paints the real world map (equirectangular) into an image used as a rotating globe texture.
  function globeTexture() {
    const tw = 1200, th = 600;
    const c = document.createElement('canvas'); c.width = tw; c.height = th;
    const g = c.getContext('2d');
    g.fillStyle = '#1466c8'; g.fillRect(0, 0, tw, th);
    const proj = d3.geoEquirectangular().scale(tw / (2 * Math.PI)).translate([tw / 2, th / 2]);
    const path = d3.geoPath(proj, g);
    const pal = ['#5fd068', '#8ee05a', '#4cc27a', '#b6e45b', '#e8d27a'];
    KQ.GeoData.features.forEach((f, i) => { g.beginPath(); path(f); g.fillStyle = f.properties.c ? pal[i % pal.length] : '#e9f2dc'; g.fill(); });
    // crop the poles a little, like the old texture
    const crop = document.createElement('canvas'); crop.width = tw; crop.height = Math.round(th * 0.76);
    crop.getContext('2d').drawImage(c, 0, -th * 0.1);
    return { url: crop.toDataURL('image/png'), ratio: tw / crop.height };
  }

  const Screens = {
    current: null,
    show(id) {
      if (/^(pause|solar|collection|records|settings|shop|crew)$/.test(id)) KQ.FX.clear();   // no confetti left over the new screen
      $(id).classList.add('on'); if (id === 'menu') requestAnimationFrame(() => this.placeTitle());
    },
    hide(id) {
      $(id).classList.remove('on');
      // settings closed by any way (X, About's X, a backup…): what was waiting for it goes on (a paused game)
      if (id === 'settings' && this.settingsDone) { const f = this.settingsDone; this.settingsDone = null; f(); }
    },

    // read the home screen aloud: each game's name while its button lights up
    async readMenu() {
      KQ.Audio.play('click');
      const btn = $('m-read'), stopRead = () => {
        this._readTok = null; KQ.Voice.stop();
        document.querySelectorAll('#menu .reading').forEach((b) => b.classList.remove('reading'));
        btn && btn.classList.remove('talking');
        document.removeEventListener('pointerdown', this._readOff, true);
      };
      if (this._readTok) return stopRead();          // tap again: stop reading
      KQ.Voice.stop();
      const tok = this._readTok = {};
      btn.classList.add('talking');
      // any other tap (choosing a game, the shop...) stops the reading at once
      this._readOff = (e) => { if (!e.target.closest('#m-read')) stopRead(); };
      document.addEventListener('pointerdown', this._readOff, true);
      const alive = () => this._readTok === tok && $('menu').classList.contains('on') && !KQ.game.run;
      const btns = [...document.querySelectorAll('#menu .modes .mode-btn')];
      await KQ.Voice.say(CFG().title.main + ' ' + CFG().title.sub + '!');
      for (const b of btns) {
        if (!alive() || !b.isConnected) return;
        b.classList.add('reading');
        await KQ.Voice.say(b.querySelector('.mb-txt').textContent.trim() + '!');
        b.classList.remove('reading');
      }
      if (this._readTok === tok) stopRead();
    },
    /* the title: centred above the games list (left-right as the buttons; up-down in the space between
       the top of the screen and the first button – it may sit over the top bar). Never on the buttons. */
    placeTitle() {
      const logo = document.querySelector('#menu .logo'), modes = document.querySelector('#menu .modes');
      if (!logo || !modes || !$('menu').classList.contains('on')) return;
      const m = modes.getBoundingClientRect(); if (!m.width) return;
      const l1 = logo.querySelector('.l1') || logo;
      // a big title: centred over the buttons, may be wider than them (up to the screen edge) and may sit over the top bar
      const bar = document.querySelector('#menu .menu-top'), barR = bar ? bar.getBoundingClientRect().right + 14 : 0;
      // never on the top bar: the title starts to the right of it
      const cx = m.left + m.width / 2, W = Math.min(m.width * 1.6, 2 * (innerWidth - cx) - 12, 2 * (cx - barR));
      Object.assign(logo.style, { left: cx - W / 2 + 'px', right: 'auto', width: W + 'px', top: '0px', transform: 'none' });
      let fs = Math.min(110, innerHeight * 0.2); l1.style.fontSize = fs + 'px';
      for (let k = 0; k < 40 && (logo.scrollWidth > W + 2 || logo.offsetHeight > m.top - 12); k++) { fs *= 0.95; l1.style.fontSize = fs + 'px'; }
      logo.style.top = Math.max(0, (m.top - logo.offsetHeight) / 2) + 'px';
    },
    renderMenu(game) {
      const cfg = CFG();
      // a "continue" button beside a mode, only when there is a journey to go back to
      // a big "play" arrow with the stars of the saved run inside it
      const cont = (sv, id, cls) => sv ? `<button class="mode-cont ${cls}" id="${id}" aria-label="להמשיך"><svg class="mc-arrow" viewBox="0 0 40 40"><path d="M9 4.5Q9 2 11.3 3.2L36 17.6Q38.2 19 36 20.4L11.3 34.8Q9 36 9 33.5Z" fill="#fff"/></svg><b>${sv.score}${A().ICON.star}</b></button>` : '';   // a small button: an arrow, and the stars beside it
      // the games, in the order they open (js/core/unlock.js); a closed one is grey with a lock
      const U = KQ.Unlock, sd = game.store.data;
      const btn = (mode, id, cls, ico, txt, sv, goId) => {
        const open = U.open(mode, game), fresh = open && U.fresh === mode;
        return `<div class="mode-row"><button class="mode-btn ${cls}${open ? '' : ' locked'}${fresh ? ' just-opened' : ''}" id="${id}"><span class="mb-ico">${ico}</span><span class="mb-txt">${txt}</span>${open ? '' : `<span class="mb-lock">${A().ICON.lock}</span>`}</button>${open ? cont(sv, goId, cls) : ''}</div>`;
      };
      const modeRow = {
        quiz: () => btn('quiz', 'm-play', 'adventure', A().ICON.rocket, 'מסביב לעולם', sd.savedRun, 'm-play-go'),
        catch: () => btn('catch', 'm-catch', 'catchgame', A().ICON.flag, 'תפוס את הדגל', sd.catchSave, 'm-catch-go'),
        letters: () => btn('letters', 'm-letters', 'letters', A().ICON.letters, 'מסע האותיות בחלל', sd.savedLetters, 'm-letters-go'),
        odd: () => btn('odd', 'm-odd', 'oddgame', A().ICON.odd, 'מצא את היוצא דופן', sd.savedOdd, 'm-odd-go'),
      };
      const el = $('menu');
      el.innerHTML = `${stars(90)}
        <div class="logo one-line" id="m-logo"><div class="l1">${esc(cfg.title.main)} ${esc(cfg.title.sub)}</div></div>
        <div class="menu-side">
          <div class="modes">
            ${KQ.Unlock.ORDER.map((o) => modeRow[o.mode]()).join('')}
            <button class="mode-btn travel" id="m-free"><span class="mb-ico">${A().ICON.globe}</span><span class="mb-txt">טיול חופשי</span></button>
          </div>
        </div>
        <div class="menu-art">
          <div class="globe menu-earth"><div class="tex"></div></div>
          <div class="menu-saturn" id="m-saturn">${A().planet('saturn')}</div>
          <div class="hero" id="m-hero" role="button" aria-label="החללית שלי">${cfg.player.homeImage ? `<img src="${esc(KQ.ShipPaint.src('home'))}" alt="" draggable="false">` : A().ship()}<i class="hero-glow"></i></div>
        </div>
        <div class="menu-top">
          <button class="hud-btn corner-btn" id="m-settings" aria-label="הגדרות">${A().ICON.gear}</button>
          <button class="shop-btn" id="m-shop" aria-label="חנות"><span class="sb-ico">${KQ.Art.ICON.shop}</span>${KQ.Coins.pill()}</button>
          <button class="menu-tool pass" id="m-pass" aria-label="הדרכון שלי">${A().ICON.passport}<b>${KQ.Crew.discovered(game).length}</b></button>
          <button class="menu-tool pass" id="m-moons" aria-label="אוסף הירחים שלי">${A().ICON.moon}<b>${this.moonsHave(game)}</b></button>
          <button class="menu-tool" id="m-records" aria-label="השיאים שלי">${A().ICON.trophy}</button>
          <button class="menu-tool" id="m-read" aria-label="להקריא">${A().ICON.speaker}</button>
        </div>
        <div class="fpanel crew-panel" id="menu-panel" hidden></div>
        <aside class="fcard crew-card" id="menu-card" hidden></aside>`;
      // globe texture
      requestAnimationFrame(() => {
        if (!this._tex) this._tex = globeTexture();
        const tex = el.querySelector('.globe .tex');
        tex.style.backgroundImage = `url(${this._tex.url})`;
        const h = tex.getBoundingClientRect().height || 300;
        tex.style.setProperty('--tex-w', Math.round(h * this._tex.ratio) + 'px');
      });
      // a new game while there is a saved one: ask first (the saved one would be lost)
      const fresh = (saved, go) => () => {
        if (!saved) return go();
        KQ.Audio.play('click');
        this.confirm('להתחיל משחק חדש?', 'המשחק השמור יימחק, ואפשר יהיה רק להתחיל מההתחלה.', 'כן, משחק חדש', 'לא').then((yes) => yes && go());
      };
      $('m-play').onclick = fresh(sd.savedRun, () => game.startFromMenu());
      $('m-pass').onclick = () => KQ.Crew.openPassport(game, 'menu-panel', 'menu-card');
      $('m-read').onclick = () => this.readMenu();
      requestAnimationFrame(() => this.placeTitle()); setTimeout(() => this.placeTitle(), 500);
      if (document.fonts) document.fonts.ready.then(() => this.placeTitle());
      if (!this._titleResize) { this._titleResize = true; addEventListener('resize', () => setTimeout(() => this.placeTitle(), 100)); }
      if ($('m-play-go')) $('m-play-go').onclick = () => game.startFromMenu(true);
      if ($('m-catch-go')) $('m-catch-go').onclick = () => { KQ.Audio.unlock(); KQ.Catch.continueSaved(); };
      $('m-free').onclick = () => game.startFree();
      $('m-hero').onclick = () => { KQ.Audio.play('pop'); KQ.Crew.open(game); };
      KQ.Eggs.menuVisit();
      $('m-moons').onclick = () => { KQ.Audio.play('click'); this.openCollection(game); };
      $('m-shop').onclick = () => KQ.Shop.open(game);
      $('m-catch').onclick = fresh(sd.catchSave, () => { KQ.Audio.unlock(); KQ.Catch.open(); });   // (a new game: just choose a character; "continue" is here on the home screen)
      $('m-letters').onclick = fresh(sd.savedLetters, () => KQ.Letters.open());
      if ($('m-letters-go')) $('m-letters-go').onclick = () => KQ.Letters.open(true);
      $('m-odd').onclick = fresh(sd.savedOdd, () => KQ.Odd.open());
      if ($('m-odd-go')) $('m-odd-go').onclick = () => KQ.Odd.open(true);
      // a closed game: shake, and say which game opens it
      el.querySelectorAll('.mode-btn.locked').forEach((b) => {
        const o = U.ORDER.find((x) => x.btn === b.id), prev = o && U.before(o.mode);
        b.onclick = () => {
          KQ.Audio.play('wrong'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
          if (prev) KQ.Voice.say(`המשחק ייפתח אחרי שתשחק ב${prev.name}!`);
        };
      });
      if (U.fresh) {                                    // a game that has just opened: a little show
        const b = el.querySelector('.mode-btn.just-opened'); U.fresh = null;
        if (b) setTimeout(() => {
          const r = b.getBoundingClientRect(); KQ.FX.confetti(r.left + r.width / 2, r.top + r.height / 2, 60, 1); KQ.Audio.play('yay');
          KQ.Voice.say(`נפתח משחק חדש: ${b.querySelector('.mb-txt').textContent}!`);
        }, 400);
      }
      $('m-records').onclick = () => { KQ.Audio.play('click'); this.openRecords(game); };
      $('m-settings').onclick = () => { KQ.Audio.play('click'); this.openSettings(game); };
      // the title: a tap makes it pop out and bounce back (like Saturn)
      $('m-logo').onclick = () => { const l = $('m-logo').querySelector('.l1'); l.classList.remove('boing'); void l.offsetWidth; l.classList.add('boing'); KQ.Audio.play('boing'); };
      let taps = 0, tapTimer;
      $('m-saturn').onclick = (e) => {
        const s = e.currentTarget; s.classList.remove('tap'); void s.offsetWidth; s.classList.add('tap');
        KQ.Audio.play('boing');
        taps++; clearTimeout(tapTimer); tapTimer = setTimeout(() => (taps = 0), 2500);
        if (taps >= 5) { taps = 0; game.awardSecret('s-saturn', true); }
      };
    },

    // how this moon is won ("הגעת עד כוכב חמה במסביב לעולם!")
    hintOf(m) {
      if (m.hint) return m.hint;
      const all = this.allMoons(), f = [...all.planets, ...all.secrets, ...all.letters, ...all.odd, ...all.catchm].find((x) => x.id === m.id);
      return f ? f.hint : '';
    },
    // read a moon aloud: its name, then how it is won (also shown in a small bubble next to it when el is given)
    sayMoon(m, el, nameOnly) {
      const hint = nameOnly ? '' : this.hintOf(m);   // (a tap on a moon cuts what is said; on its own it waits its turn)
      if (el) {
        document.querySelectorAll('.moon-bubble').forEach((b) => b.remove());
        const r = el.getBoundingClientRect(), b = document.createElement('div');
        b.className = 'lm-bubble moon-bubble'; b.innerHTML = `<b>${esc(m.name)}</b>${hint ? `<span>${esc(hint)}</span>` : ''}`;
        document.body.appendChild(b);
        const bw = b.offsetWidth, bh = b.offsetHeight; b.style.translate = '0 0';
        b.style.left = Math.max(10, Math.min(innerWidth - bw - 10, r.left + r.width / 2 - bw / 2)) + 'px';
        let top = r.bottom + 8; if (top + bh > innerHeight - 10) top = Math.max(10, r.top - bh - 8);
        b.style.top = top + 'px';
        b.addEventListener('pointerdown', () => b.remove()); setTimeout(() => b.remove(), 7000);
      }
      const name = m.say ? { text: m.name, say: m.say } : { text: m.name + '!' };
      return KQ.Voice.sequence(hint ? [name, { text: hint }] : [name], null, { pause: 250 });
    },
    // how many moons this save has (shown beside the moon button in the top bar)
    moonsHave(game) { const a = this.allMoons(); return [...a.planets, ...a.secrets, ...a.letters, ...a.odd, ...a.catchm].filter((m) => game.store.hasMoon(m.id)).length; },
    allMoons() {
      const cfg = CFG();
      return {
        // all 12 planet stops (2 rows of 6); the last one stays a mystery until it is reached
        planets: cfg.milestones.map((m) => Object.assign({ planetName: m.secret ? '???' : m.name, hint: KQ.MoonNames.hint('quiz', m) }, m.moon)),
        secrets: cfg.secretMoons.map((m) => Object.assign({ secret: true }, m)),
        letters: KQ.Letters.moons().map((m, i) => Object.assign({ hint: KQ.MoonNames.hint('letters', cfg.milestones[i]) }, m)),
        catchm: KQ.Catch.moons().map((m, i) => Object.assign({ hint: KQ.MoonNames.hint('catch', cfg.milestones[i]) }, m)),
        odd: KQ.Odd.moons().map((m, i) => Object.assign({ hint: KQ.MoonNames.hint('odd', cfg.milestones[i]) }, m)),
      };
    },

    openCollection(game, onClose) {
      const MOON_GROUPS = [
        { title: 'מסביב לעולם', main: 'planets', ids: ['s-first-quiz', 's-streak10', 's-streak', 's-streak50', 's-record', 's-home', 's-africa', 's-europe', 's-asia', 's-america', 's-tiny', 's-huge'] },
        { title: 'תפוס את הדגל', main: 'catchm', ids: ['s-first-catch', 's-cstreak10', 's-cstreak30', 's-cstreak50', 's-record-catch', 's-catch-asia', 's-catch-africa', 's-catch-europe', 's-catch-america', 's-chars3', 's-charsall', 's-loyal'] },
        { title: 'מסע האותיות בחלל', main: 'letters', ids: ['s-first-letters', 's-lstreak10', 's-lstreak20', 's-lstreak30', 's-record-letters', 's-letters-asia', 's-letters-africa', 's-letters-europe', 's-letters-america'] },
        { title: 'מצא את היוצא דופן', main: 'odd', ids: ['s-first-odd', 's-ostreak10', 's-ostreak30', 's-ostreak50', 's-record-odd', 's-odd-asia', 's-odd-africa', 's-odd-europe', 's-odd-america'] },
        { title: 'טיול חופשי', ids: ['s-fanimals10', 's-fanimals20', 's-fanimals30', 's-fvisit10', 's-fvisit20', 's-fvisit30', 's-food10', 's-food30', 's-food50', 's-foodall'] },
        { title: 'דמויות שמצאתי', ids: ['s-gefen', 's-kirby', 's-dixie', 's-roko', 's-friends', 's-mario', 's-astro', 's-sonic', 's-chase', 's-rizzy', 's-lemming', 's-sponge', 's-spyro', 's-crash', 's-guests', 's-shooting', 's-ufo', 's-mystery'] },
        { title: 'אספנות', ids: ['s-coins500', 's-coins2000', 's-coins5000', 's-stickers5', 's-stickers10', 's-stickers50', 's-stickers100', 's-statues5', 's-statues10', 's-statues', 's-wonders', 's-nature', 's-roomcolors', 's-shipcolors', 's-pass50', 's-pass100', 's-continents', 's-allafrica', 's-alleurope', 's-allasia', 's-allamerica', 's-alloceania', 's-world'] },
        { title: 'סודות ומשחקים בחללית', ids: ['s-saturn', 's-basket', 's-dj', 's-scope', 's-oceans', 's-fetch'] },
      ];
      const st = game.store, { planets, secrets, letters, odd, catchm } = this.allMoons();
      const total = planets.length + secrets.length + letters.length + odd.length + catchm.length;
      const have = [...planets, ...secrets, ...letters, ...odd, ...catchm].filter((m) => st.hasMoon(m.id)).length;
      const tile = (m, sub) => {
        const ok = st.hasMoon(m.id);
        return `<button class="moon-tile ${ok ? 'have' : ''} ${m.mega ? 'mega' : ''}" data-id="${esc(m.id)}">${A().moon(m, { locked: !ok })}
          <div class="mt-name">${ok ? esc(m.name) : m.mega ? 'הסוד הכי גדול!' : m.secret ? 'סוד!' : '???'}</div><div class="mt-sub">${esc(ok ? sub(m) : m.mega ? 'רק לגיבורי עולם' : m.secret ? 'ירח נסתר' : sub(m))}</div></button>`;
      };
      // sections: each game (its planet moons, then its streaks and the like), the characters found,
      // collecting, and – last – the secret things to do (everything not listed lands there too)
      const used = new Set(), byId = new Map(secrets.map((m) => [m.id, m]));
      const take = (ids) => ids.map((id) => byId.get(id)).filter((m) => m && !used.has(m.id) && used.add(m.id));
      const rest = () => secrets.filter((m) => !used.has(m.id));
      const el = $('collection');
      el.innerHTML = `${stars(60)}<div class="panel-head"><button class="back-btn" id="c-back">${A().ICON.back}</button><h2>אוסף הירחים שלי</h2>
        <div class="pill count"><span class="ico">${A().moon({ color: '#ffd23f', emblem: 'star' })}</span><bdi dir="ltr">${have} / ${total}</bdi></div></div>
        <div class="panel-body">
          ${MOON_GROUPS.map((g) => {
            const extra = take(g.ids), main = g.main ? { planets, letters, odd, catchm }[g.main] : [];
            if (!main.length && !extra.length) return '';
            return `<div class="moon-section"><h3>${g.title}</h3>${main.length ? `<div class="moon-grid">${main.map((m) => tile(m, (x) => x.planetName)).join('')}</div>` : ''}
              ${extra.length ? `<div class="moon-grid moon-extra">${extra.map((m) => tile(m, (x) => x.hint)).join('')}</div>` : ''}</div>`;
          }).join('')}
          ${rest().length ? `<div class="moon-section"><h3>ירחים סודיים</h3><div class="moon-grid moon-extra">${rest().map((m) => tile(m, (x) => x.hint)).join('')}</div></div>` : ''}
        </div>`;
      el.querySelectorAll('.moon-tile.have').forEach((b) => b.addEventListener('click', () => {
        b.classList.remove('spin'); void b.offsetWidth; b.classList.add('spin');
        const m = [...planets, ...secrets, ...letters, ...odd, ...catchm].find((x) => x.id === b.dataset.id);
        KQ.Audio.play('sparkle');
        const r = b.getBoundingClientRect(); KQ.FX.burst(r.left + r.width / 2, r.top + r.height / 2, m.color, 20);
        this.sayMoon(m, b);
      }));
      // developer mode: tapping a hidden moon peeks at it (red frame = not ours yet); tap again hides it
      el.querySelectorAll('.moon-tile:not(.have)').forEach((b) => {
        const closed = b.innerHTML;
        b.addEventListener('click', () => {
          KQ.Audio.play('pop');
          if (!st.data.settings.dev) return;
          const m = [...planets, ...secrets, ...letters, ...odd, ...catchm].find((x) => x.id === b.dataset.id);
          const open = !b.classList.contains('peek');
          b.classList.toggle('peek', open);
          b.innerHTML = open ? `${A().moon(m)}<div class="mt-name">${esc(m.name)}</div><div class="mt-sub">${esc(m.hint || m.planetName || '')}</div>` : closed;
        });
      });
      $('c-back').onclick = () => { KQ.Audio.play('click'); this.hide('collection'); document.body.classList.remove('from-crew'); onClose && onClose(); };
      this.show('collection');
      KQ.Voice.say('אוסף הירחים שלי!');
    },

    // one section per game: its record, how far it got, the longest streak, countries met in it, stars in total
    gameRecords(game) {
      const d = game.store.data, ME = CFG().milestoneEvery, I = A().ICON;
      const games = [
        { mode: 'quiz', name: 'מסביב לעולם', ico: I.rocket, best: d.best || 0, per: ME },
        { mode: 'catch', name: 'תפוס את הדגל', ico: I.flag, best: d.catchBest || 0, per: 15 },
        { mode: 'letters', name: 'מסע האותיות בחלל', ico: I.letters, best: d.lettersBest || 0, per: 5 },
        { mode: 'odd', name: 'מצא את היוצא דופן', ico: I.odd, best: d.oddBest || 0, per: 10 },
      ].filter((g) => g.mode === 'quiz' || KQ.Unlock.open(g.mode, game));
      return `<div class="rec-games">${games.map((g) => {
        const st = game.gstat(g.mode), B = KQ.SOLAR;
        const far = B[Math.floor(KQ.Solar.shipIndex(g.best * ME / g.per))] || B[0];
        const box = (art, n, label) => `<div class="rg-stat">${art}<b>${n}</b><span>${label}</span></div>`;
        return `<section class="rec-game"><h3><span class="rg-ico">${g.ico}</span>${esc(g.name)}</h3><div class="rg-row">
          ${box(I.trophy, g.best, 'השיא שלי')}
          ${box(far.id === 'sun' ? A().sun() : A().planet(far.id), esc(far.name), 'הכי רחוק')}
          ${box(I.bolt || I.star, st.streak, 'רצף הכי ארוך')}
          ${box(I.passport, Object.keys(st.found).length, 'מדינות שגיליתי')}
          ${box(I.star, st.total, 'כוכבים בסך הכול')}
        </div></section>`;
      }).join('')}</div>`;
    },
    openRecords(game) {
      const d = game.store.data, list = game.countries;
      const found = list.filter((c) => d.found[c.c]).length;
      const { planets, secrets } = this.allMoons();
      const moons = [...planets, ...secrets].filter((m) => d.moons[m.id]).length;
      const sorted = list.slice().sort((a, b) => a.he.localeCompare(b.he, 'he'));
      const el = $('records');
      el.innerHTML = `${stars(60)}<div class="panel-head"><button class="back-btn" id="r-back">${A().ICON.back}</button><h2>השיאים שלי</h2></div>
        <div class="panel-body">
          ${this.gameRecords(game)}
          <h3 class="rec-h">בכל המשחקים</h3>
          <div class="stats">
            <div class="stat">${A().moon({ color: '#ffd23f', emblem: 'star' })}<div><b><bdi dir="ltr">${moons} / ${planets.length + secrets.length}</bdi></b><span>ירחים</span></div></div>
            <div class="stat wide"><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="#2f8df0"/><path d="M10 18c6-2 8 4 14 2s6-8 12-6M8 30c8 0 10 6 18 4s8-6 14-4" stroke="#7ed957" stroke-width="6" fill="none" stroke-linecap="round"/></svg>
              <div style="flex:1"><b>${found} <small>מתוך ${list.length}</small></b><span>מדינות שגיליתי</span><div class="meter"><i style="width:${((found / list.length) * 100).toFixed(1)}%"></i></div></div></div>
            <div class="stat">${A().ICON.heart}<div><b>${d.totalCorrect}</b><span>דגלים נכונים בסך הכול</span></div></div>
            <div class="stat">${A().ship()}<div><b>${d.games}</b><span>מסעות</span></div></div>
          </div>
          <div class="passport"><h3>הדרכון שלי</h3><div class="passport-grid">
            ${sorted.map((c) => `<div class="pf" title="${d.found[c.c] ? esc(c.he) : ''}">${d.found[c.c] ? `<img loading="lazy" src="flags/${c.c}.svg" alt="${esc(c.he)}">` : ''}</div>`).join('')}
          </div></div>
        </div>`;
      $('r-back').onclick = () => { KQ.Audio.play('click'); this.hide('records'); document.body.classList.remove('from-crew'); };
      this.show('records');
      KQ.Voice.say('השיאים שלי!');
    },

    openSettings(game, onClose) {
      if (onClose) this.settingsDone = onClose;   // (kept when settings opens again from About)
      const s = game.store.data.settings;
      const inGame = !!game.run;   // (the globe/atlas choice is not changed in the middle of a game)
      const el = $('settings');
      const row = (key, label) => `<div class="toggle-row"><span>${label}</span><button class="switch ${s[key] ? 'on' : ''}" data-k="${key}" aria-label="${label}"></button></div>`;
      el.innerHTML = `<div class="modal-card settings-card set2"><div class="set-head"><h2>הגדרות</h2><button class="set-x" id="s-close" aria-label="סגור">${A().ICON.close}</button></div>
        <div class="map-choice"><span>תצוגת המפה</span><div class="seg big" id="s-map">
          <button data-v="globe" class="${(s.mapMode || 'globe') === 'globe' ? 'on' : ''}">${A().ICON.globe}<b>גלובוס</b></button>
          <button data-v="atlas" class="${s.mapMode === 'atlas' ? 'on' : ''}">${A().ICON.map}<b>אטלס שטוח</b></button></div></div>
        <div class="toggles">${row('sfx', 'צלילים וקול')}${row('music', 'מוזיקה')}
          <div class="toggle-row"><span>מצב מפתח 🔒</span><button class="switch ${s.dev ? 'on' : ''}" id="s-dev" aria-label="מצב מפתח"></button></div></div>
        <div class="set-actions">
          <button class="btn small blue" id="s-slots">החלפת שמירה</button>
          <button class="btn small purple" id="s-backup">גיבוי ושחזור 🔒</button>
          <button class="btn small" id="s-about">אודות</button></div></div>`;
      $('s-dev').onclick = () => {
        KQ.Audio.play('click');
        const flip = () => { s.dev = !s.dev; $('s-dev').classList.toggle('on', s.dev); game.applySettings(); game.store.save(); };
        if (s.dev) flip(); else this.password().then((ok) => ok && flip());
      };
      el.querySelectorAll('.switch[data-k]').forEach((b) => b.addEventListener('click', () => {
        const k = b.dataset.k; s[k] = !s[k]; b.classList.toggle('on', s[k]);
        if (k === 'sfx') s.voice = s.sfx;   // sounds and the narrator together (only the music has its own switch)
        game.applySettings(); game.store.save(); KQ.Audio.play('click');
        if (k === 'fullscreen') game.setFullscreen(s[k]);
      }));
      el.querySelectorAll('#s-map button').forEach((b) => b.addEventListener('click', () => {
        KQ.Audio.play('pop');
        el.querySelectorAll('#s-map button').forEach((x) => x.classList.toggle('on', x === b));
        game.setMapMode(b.dataset.v);
        if (game.mode === 'free') KQ.Free.syncButtons();
      }));
      $('s-close').onclick = () => { KQ.Audio.play('click'); this.hide('settings'); };
      $('s-backup').onclick = () => { KQ.Audio.play('click'); this.password().then((ok) => ok && this.openBackup(game)); };
      $('s-slots').onclick = () => { KQ.Audio.play('click'); this.hide('settings'); this.hide('pause'); if (game.run || game.mode !== 'menu') game.toMenu(); KQ.Intro.open({ slots: true }); };
      $('s-about').onclick = () => { KQ.Audio.play('click'); this.openAbout(game); };
      this.show('settings');
    },

    // Settings -> About: the version on this phone, when it was made, and whether all of the game is saved here
    openAbout(game) {
      const el = $('settings'), v = window.KQ_VERSION || '?', b = window.KQ_BUILT || '';
      const date = b ? b.split('-').reverse().join('.') : '';
      el.innerHTML = `<div class="modal-card settings-card set2 about-card"><div class="set-head"><h2>אודות</h2><button class="set-x" id="ab-close" aria-label="סגור">${A().ICON.close}</button></div>
        <div class="ab-name">${esc(KOBI_CONFIG.title.main)} ${esc(KOBI_CONFIG.title.sub)}</div>
        <div class="ab-rows">
          <div class="ab-row"><span>גרסה</span><b>${esc(v)}</b></div>
          ${date ? `<div class="ab-row"><span>עודכן</span><b>${esc(date)}</b></div>` : ''}
          <div class="ab-row"><span>שמור בטלפון</span><b id="ab-saved">...</b></div>
          <div class="ab-row"><span>עדכונים</span><b id="ab-upd">אוטומטיים</b></div>
        </div>
        <div class="set-actions"><button class="btn small blue" id="ab-check">בדיקת עדכון</button><button class="btn small purple" id="ab-back">חזרה להגדרות</button></div></div>`;
      const mb = (n) => (n / 1048576).toFixed(0);
      KQ.Preload.status().then((st) => {
        const t = $('ab-saved'); if (!t) return;
        if (!st) { t.textContent = 'לא זמין כאן'; return; }
        const L = (x) => '\u2066' + x + ' MB\u2069';   // (MB stays left-to-right inside the Hebrew)
        t.textContent = st.have >= st.total ? `הכל, ${L(mb(st.total))} ✓ עובד בלי אינטרנט` : `${L(mb(st.have))} מתוך ${L(mb(st.total))}`;
      });
      $('ab-close').onclick = () => { KQ.Audio.play('click'); this.hide('settings'); };
      $('ab-back').onclick = () => this.openSettings(game);
      $('ab-check').onclick = async () => {
        KQ.Audio.play('click');
        const u = $('ab-upd'); u.textContent = 'בודק...';
        try {
          const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
          if (!reg) { u.textContent = 'לא זמין כאן'; return; }
          await reg.update();
          u.textContent = (reg.installing || reg.waiting) ? 'יש גרסה חדשה! תיכנס בפתיחה הבאה' : 'זו הגרסה הכי חדשה ✓';
        } catch (e) { u.textContent = navigator.onLine === false ? 'אין אינטרנט כרגע' : 'לא הצלחתי לבדוק'; }
      };
      this.show('settings');
    },

    // parents' code (1234) before developer mode or a reset
    // backups: Google Drive (automatic) and a backup file
    openBackup(game) {
      const C = KQ.Cloud, el = $('confirm');
      const ago = (t) => { if (!t) return 'עוד לא'; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'עכשיו' : m < 60 ? `לפני ${m} דק׳` : m < 1440 ? `לפני ${Math.round(m / 60)} שע׳` : `לפני ${Math.round(m / 1440)} ימים`; };
      const draw = (msg) => {
        el.innerHTML = `<div class="modal-card backup-card"><button class="fc-close" id="b-close" aria-label="סגור">${A().ICON.close}</button><h2>גיבוי השמירות</h2>
          <div class="b-sec"><b>גוגל דרייב – אוטומטי</b>
            ${!C.on() ? '<p>עוד לא הוגדר (חסר מזהה של גוגל במשחק).</p>'
              : C.linked() ? `<p>מחובר ✓ · מתגבה לבד אחרי כל שינוי · גיבוי אחרון: ${ago(C.lastSync())}</p><div class="b-row"><button class="btn small" id="b-sync">לגבות עכשיו</button><button class="btn small purple" id="b-off">ניתוק / החלפת חשבון</button></div>`
              : '<p>כל השמירות יישמרו בגוגל דרייב שלך ויתעדכנו לבד. בכל מכשיר שמחובר לאותו חשבון יהיו אותן שמירות.</p><div class="b-row"><button class="btn small" id="b-on">חיבור לגוגל דרייב</button></div>'}</div>
          <div class="b-sec"><b>קובץ גיבוי</b><div class="b-row"><button class="btn small blue" id="b-down">הורדת קובץ גיבוי</button><button class="btn small blue" id="b-up">טעינת קובץ גיבוי</button></div></div>
          ${msg ? `<p class="b-msg">${esc(msg)}</p>` : ''}</div>`;
        $('b-close').onclick = () => { KQ.Audio.play('click'); this.hide('confirm'); };
        if ($('b-on')) $('b-on').onclick = () => C.connect(false).then((ok) => (ok ? C.sync().then((ch) => { if (ch) { this.renderMenu(game); KQ.Coins.refresh(); } draw('מחובר! השמירות גובו.'); }) : draw('החיבור לא הצליח.')));
        if ($('b-sync')) $('b-sync').onclick = () => C.connect(true).then((ok) => (ok ? C.sync().then((ch) => { if (ch) { this.renderMenu(game); KQ.Coins.refresh(); } draw('גובה עכשיו ✓'); }) : draw('לא הצלחתי להתחבר לגוגל.')));
        if ($('b-off')) $('b-off').onclick = () => { C.disconnect(); draw('נותק. השמירות נשארות גם בטלפון וגם בדרייב.'); };
        $('b-down').onclick = () => { C.exportFile(); draw('הקובץ ירד – כדאי לשמור אותו בדרייב או בוואטסאפ.'); };
        $('b-up').onclick = () => this.confirm('לטעון קובץ גיבוי?', 'השמירות בטלפון יוחלפו בשמירות מהקובץ.', 'כן', 'לא').then((yes) => yes && C.importFile().then((ok) => { if (ok) { this.renderMenu(game); KQ.Coins.refresh(); } this.show('confirm'); draw(ok ? 'השמירות נטענו ✓' : 'הקובץ לא נטען.'); }));
      };
      draw(); this.show('confirm');
    },
    password() {
      return new Promise((resolve) => {
        const el = $('confirm');
        el.innerHTML = `<div class="modal-card pw-card"><h2>קוד הורים</h2><div class="pw-dots" id="pw-dots"><i></i><i></i><i></i><i></i></div>
          <div class="pw-keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '✕', 0, '⌫'].map((k) => `<button data-k="${k}">${k}</button>`).join('')}</div></div>`;
        let code = '';
        const dots = () => $('pw-dots').querySelectorAll('i').forEach((d, i) => d.classList.toggle('on', i < code.length));
        const close = (v) => { this.hide('confirm'); resolve(v); };
        el.querySelectorAll('.pw-keys button').forEach((b) => b.onclick = () => {
          const k = b.dataset.k; KQ.Audio.play('click');
          if (k === '✕') return close(false);
          if (k === '⌫') { code = code.slice(0, -1); return dots(); }
          code += k; dots();
          if (code.length === 4) {
            if (code === '1234') setTimeout(() => close(true), 150);
            else { KQ.Audio.play('wrong'); const c = el.querySelector('.modal-card'); c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); code = ''; setTimeout(dots, 250); }
          }
        });
        this.show('confirm');
      });
    },

    // in-game "are you sure?" dialog (browser confirm() is blocked in some hosts)
    confirm(title, text, yes, no) {
      return new Promise((resolve) => {
        const el = $('confirm');
        el.innerHTML = `<div class="modal-card"><h2>${esc(title)}</h2><div class="go-line">${esc(text)}</div>
          <div class="modal-actions"><button class="btn small danger" id="cf-yes">${esc(yes)}</button><button class="btn small blue" id="cf-no">${esc(no)}</button></div></div>`;
        const close = (v) => { KQ.Voice.stop(); this.hide('confirm'); resolve(v); };
        $('cf-yes').onclick = () => close(true);
        $('cf-no').onclick = () => { KQ.Audio.play('click'); close(false); };
        this.show('confirm');
        KQ.Voice.say({ text: `${title} ${text}` }, { cut: true });   // Tom can't read yet: the question is said aloud
      });
    },

    // entering a game: a happy fanfare, confetti and the narrator says its name with joy. Resolves when she is done.
    announce(name) {
      KQ.Audio.unlock(); KQ.Audio.play('fanfare');
      const W = innerWidth, H = innerHeight;
      KQ.FX.confetti(W * 0.5, H * 0.35, 70, 1.3);
      setTimeout(() => { KQ.FX.confetti(W * 0.2, H * 0.5, 40, 1); KQ.FX.confetti(W * 0.8, H * 0.5, 40, 1); }, 250);
      return KQ.Voice.sayLater(350, { text: name + '!' }, { cut: true });
    },

    openPause(game) {
      const el = $('pause');
      // two buttons, one above the other: go on (green), home (red). (Settings are in the top bar.)
      el.innerHTML = `<div class="modal-card pause-card"><h2>הפסקה</h2>
        <div class="pause-col"><button class="btn play" id="p-go">${A().ICON.play}<span>ממשיכים!</span></button>
        <button class="btn red" id="p-menu">${A().ICON.home}<span>למסך הבית</span></button></div></div>`;
      $('p-go').onclick = () => { KQ.Audio.play('click'); this.hide('pause'); game.resume(); };
      $('p-menu').onclick = () => { KQ.Audio.play('click'); this.hide('pause'); game.toMenu(); };
      this.show('pause');
    },

    openGameOver(game, r) {
      const el = $('gameover');
      el.innerHTML = `<div class="modal-card"><h2>${r.score >= 20 ? 'איזה מסע מטורף!' : 'המסע הסתיים!'}</h2>
        <div class="go-score">${A().ICON.star}<span>${r.score}</span></div>
        ${r.newRecord ? '<div class="go-line rec">שיא חדש!</div>' : `<div class="go-line">השיא שלי: ${r.best}</div>`}
        <div class="go-line">ביקרת ב־${r.score} מדינות · רצף הכי ארוך ${r.maxStreak}</div>
        <div class="go-moons">${r.moons.map((m) => A().moon(m)).join('')}</div>
        <div class="modal-actions"><button class="btn play" id="g-again">${A().ICON.play}<span>שוב!</span></button>
        <button class="btn small purple" id="g-menu">${A().ICON.home}<span>תפריט</span></button></div></div>`;
      $('g-again').onclick = () => { KQ.Audio.play('click'); this.hide('gameover'); game.start(); };
      $('g-menu').onclick = () => { KQ.Audio.play('click'); this.hide('gameover'); game.toMenu(); };
      this.show('gameover');
    },

    /* Secret moon discovery (does not stop the game): a glow, the moon floats up with stars and a
       magical sound, then flies into the moon counter. */
    discover(moon, x, y, done) { this.celebrate(moon, x, y).then(() => done && done()); },

    /* A new moon! Like reaching a planet: the moon spirals in from where it was found with
       build-up music, bursts into fireworks in the middle, shows its name, then flies into
       the moon counter. Tap to skip ahead. Resolves when finished. */
    // one moon at a time: a second one that comes together waits for the first to finish (picture and voice)
    celebrate(moon, x, y) {
      const go = () => this.celebrateOne(moon, x, y);
      const p = (this.celQ || Promise.resolve()).then(go, go);
      this.celQ = p.catch(() => {});
      return p;
    },
    celebrateOne(moon, x, y) {
      return new Promise((resolve) => {
        const A = KQ.Audio, FX = KQ.FX, W = innerWidth, H = innerHeight, cx = W / 2, cy = H * 0.44;
        const sx = x == null ? W * 0.85 : x, sy = y == null ? H * 0.8 : y;
        const el = document.createElement('div');
        el.className = 'moon-show' + (moon.gold ? ' gold' : '');
        el.innerHTML = `<div class="ms-rays"></div><div class="ms-moon">${A_().moon(moon)}</div>
          <div class="ms-text"><div class="ms-new">ירח חדש!</div><div class="ms-name">${esc(moon.name)}</div>${this.hintOf(moon) ? `<div class="ms-hint">${esc(this.hintOf(moon))}</div>` : ''}</div>`;
        $('app').appendChild(el); document.body.classList.add('moon-on'); // no characters while the moon is shown
        const m = el.querySelector('.ms-moon');
        const SPIN = 1900, t0 = performance.now();
        A.buildup(SPIN / 1000 - 0.1); A.play('magic');
        let phase = 'spin', raf, finished = false, hurry = false, said = null;
        const r0 = Math.hypot(sx - cx, sy - cy), a0 = Math.atan2(sy - cy, sx - cx);
        const frame = (now) => {
          const p = Math.min(1, (now - t0) / SPIN), e = 1 - Math.pow(1 - p, 2);
          const ang = a0 + e * Math.PI * 5, rad = r0 * (1 - e) + 26 * Math.sin(p * Math.PI);
          m.style.transform = `translate(${cx + Math.cos(ang) * rad}px, ${cy + Math.sin(ang) * rad}px) translate(-50%,-50%) scale(${0.29 + 0.71 * e}) rotate(${e * 720}deg)`;
          if (Math.random() < 0.5) FX.burst(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad, moon.color || '#ffd23f', 2);
          if (p < 1 && phase === 'spin') raf = requestAnimationFrame(frame); else boom();
        };
        const boom = (skipped) => {
          if (phase !== 'spin') return; phase = 'show';
          cancelAnimationFrame(raf);
          m.style.transform = `translate(${cx}px, ${cy}px) translate(-50%,-50%) scale(1)`;   // drawn at its full size (sharp), never blown up
          el.classList.add('boom');
          A.play('boom'); A.play('moonget');
          FX.burst(cx, cy, '#ffffff', 40); FX.burst(cx, cy, moon.color || '#ffd23f', 40);
          FX.fireworks(cx, H * 0.3, moon.gold ? '#ffd23f' : null); setTimeout(() => FX.fireworks(cx, H * 0.3), 600);
          FX.confetti(W * 0.2, H * 0.95, 60, 1.3); FX.confetti(W * 0.8, H * 0.95, 60, 1.3);
          // its name, then how it was won; it stays until both were said
          // its name, then how it was won. A tap: the name is always said to its end; how it was won is
          // left out if it hasn't started yet, and said to its end if it has (never cut in the middle)
          hurry = !!skipped;
          const hint = this.hintOf(moon), nameItem = moon.say ? { text: moon.name, say: moon.say } : { text: moon.name + '!' };
          said = (async () => {   // (waits for whatever is being said – e.g. "a new record!" – to end)
            await Promise.race([KQ.Voice.say(nameItem, { prio: true }), new Promise((r) => setTimeout(r, 4000))]);
            if (hurry || !hint || finished) return;
            await new Promise((r) => setTimeout(r, 250));
            if (hurry || finished) return;
            await Promise.race([KQ.Voice.say({ text: hint }, { prio: true }), new Promise((r) => setTimeout(r, 4500))]);
          })();
          // (also a minimum time from the length of what is read, in case something else cuts the voice short)
          const readMs = Math.min(7000, 1400 + ((moon.name || '') + (skipped ? '' : hint || '')).length * 75);
          Promise.all([said, new Promise((r) => setTimeout(r, Math.max(readMs, moon.gold ? 3200 : 2600)))]).then(() => leave());
          setTimeout(() => leave(), 9000);   // never longer than this, even when the voice is slow to come
        };
        const leave = () => {
          if (finished) return; finished = true;
          const pill = document.getElementById('moons-pill');
          const pr = pill && !document.getElementById('hud').hidden ? pill.getBoundingClientRect() : null;
          el.classList.add('out');
          m.animate([{ transform: m.style.transform }, pr
            ? { transform: `translate(${pr.left + pr.width / 2}px, ${pr.top + pr.height / 2}px) translate(-50%,-50%) scale(.15)`, opacity: 0.7 }
            : { transform: `translate(${cx}px, ${cy}px) translate(-50%,-50%) scale(1.6)`, opacity: 0 }],
          { duration: 650, easing: 'cubic-bezier(.6,-0.3,.7,1)', fill: 'forwards' }).onfinish = () => {
            el.remove(); A.play('sparkle'); if (!document.querySelector('.moon-show')) document.body.classList.remove('moon-on');
            if (pr) { pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump'); FX.burst(pr.left + pr.width / 2, pr.top + pr.height / 2, moon.color, 18); }
            resolve();
          };
        };
        el.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (phase === 'spin') boom(true); else { hurry = true; (said || Promise.resolve()).then(() => leave()); } });
        raf = requestAnimationFrame(frame);
      });
    },

    // big reveal for a secret moon; resolves on tap or after a few seconds
    reveal(moon) { return this.celebrate(moon); },
  };
  window.KQ = window.KQ || {};
  window.KQ.Screens = Screens;
})();
