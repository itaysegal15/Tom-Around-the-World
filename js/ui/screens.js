/* Menu, Power Moon collection, records, settings and modal screens. */
(function () {
  const $ = (id) => document.getElementById(id);
  const A = () => KQ.Art;
  const A_ = A;
  const CFG = () => window.KOBI_CONFIG;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function stars(n) {
    let h = '';
    for (let i = 0; i < n; i++) {
      const s = Math.random() < 0.15 ? 3 : 2;
      h += `<i style="left:${(Math.random() * 100).toFixed(2)}%;top:${(Math.random() * 100).toFixed(2)}%;width:${s}px;height:${s}px;animation-delay:${(Math.random() * 2).toFixed(2)}s"></i>`;
    }
    return `<div class="starfield">${h}</div>`;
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
    show(id) { $(id).classList.add('on'); },
    hide(id) { $(id).classList.remove('on'); },

    renderMenu(game) {
      const cfg = CFG();
      const el = $('menu');
      el.innerHTML = `${stars(90)}
        <div class="menu-side">
          <div class="logo"><div class="l1">${esc(cfg.title.main)}</div><div class="l2">${esc(cfg.title.sub)}</div></div>
          <div class="modes">
            <button class="mode-btn adventure" id="m-play"><span class="mb-ico">${A().ICON.rocket}</span><span class="mb-txt">מסביב לעולם</span></button>
            <button class="mode-btn travel" id="m-free"><span class="mb-ico">${A().ICON.globe}</span><span class="mb-txt">טיול חופשי</span></button>
          </div>
          <div class="btn-row">
            <button class="btn small purple" id="m-moons"><span>אוסף הירחים שלי</span></button>
            <button class="btn small blue" id="m-records">${A().ICON.trophy}<span>השיאים שלי</span></button>
          </div>
        </div>
        <div class="menu-art">
          <div class="globe menu-earth"><div class="tex"></div></div>
          <div class="menu-mars">${A().planet('mars')}</div>
          <div class="menu-moon">${A().planet('mercury')}</div>
          <div class="menu-saturn" id="m-saturn">${A().planet('saturn')}</div>
          <div class="hero" id="m-hero" role="button" aria-label="החללית שלי">${cfg.player.homeImage ? `<img src="${esc(cfg.player.homeImage)}" alt="" draggable="false">` : A().ship()}<i class="hero-glow"></i></div>
        </div>
        <button class="hud-btn corner-btn" id="m-settings" aria-label="הגדרות">${A().ICON.gear}</button>
        <button class="shop-btn" id="m-shop" aria-label="חנות"><span class="sb-label">חנות</span>${KQ.Coins.pill()}</button>`;
      // globe texture
      requestAnimationFrame(() => {
        if (!this._tex) this._tex = globeTexture();
        const tex = el.querySelector('.globe .tex');
        tex.style.backgroundImage = `url(${this._tex.url})`;
        const h = tex.getBoundingClientRect().height || 300;
        tex.style.setProperty('--tex-w', Math.round(h * this._tex.ratio) + 'px');
      });
      $('m-play').onclick = () => game.startFromMenu();
      $('m-free').onclick = () => game.startFree();
      $('m-hero').onclick = () => { KQ.Audio.play('pop'); KQ.Crew.open(game); };
      KQ.Eggs.menuVisit();
      $('m-moons').onclick = () => { KQ.Audio.play('click'); this.openCollection(game); };
      $('m-shop').onclick = () => KQ.Shop.open(game);
      $('m-records').onclick = () => { KQ.Audio.play('click'); this.openRecords(game); };
      $('m-settings').onclick = () => { KQ.Audio.play('click'); this.openSettings(game); };
      let taps = 0, tapTimer;
      $('m-saturn').onclick = (e) => {
        const s = e.currentTarget; s.classList.remove('tap'); void s.offsetWidth; s.classList.add('tap');
        KQ.Audio.play('boing');
        taps++; clearTimeout(tapTimer); tapTimer = setTimeout(() => (taps = 0), 2500);
        if (taps >= 5) { taps = 0; game.awardSecret('s-saturn', true); }
      };
    },

    allMoons() {
      const cfg = CFG();
      return {
        planets: cfg.milestones.filter((m) => !m.secret).map((m) => Object.assign({ planetName: m.name }, m.moon)),
        secrets: [...cfg.milestones.filter((m) => m.secret).map((m) => Object.assign({ secret: true, hint: 'הגעת עד ' + m.name + '!' }, m.moon)),
          ...cfg.secretMoons.map((m) => Object.assign({ secret: true }, m))],
      };
    },

    openCollection(game, onClose) {
      const st = game.store, { planets, secrets } = this.allMoons();
      const total = planets.length + secrets.length;
      const have = [...planets, ...secrets].filter((m) => st.hasMoon(m.id)).length;
      const tile = (m, sub) => {
        const ok = st.hasMoon(m.id);
        return `<button class="moon-tile ${ok ? 'have' : ''} ${m.mega ? 'mega' : ''}" data-id="${esc(m.id)}">${A().moon(m, { locked: !ok })}
          <div class="mt-name">${ok ? esc(m.name) : m.mega ? 'הסוד הכי גדול!' : m.secret ? 'סוד!' : '???'}</div><div class="mt-sub">${esc(ok ? sub(m) : m.mega ? 'רק לגיבורי עולם' : m.secret ? 'ירח נסתר' : sub(m))}</div></button>`;
      };
      const el = $('collection');
      el.innerHTML = `${stars(60)}<div class="panel-head"><button class="back-btn" id="c-back">${A().ICON.back}</button><h2>אוסף הירחים שלי</h2>
        <div class="pill count"><span class="ico">${A().moon({ color: '#ffd23f', emblem: 'star' })}</span><bdi dir="ltr">${have} / ${total}</bdi></div></div>
        <div class="panel-body">
          <div class="moon-section"><h3>ירחי הכוכבים</h3><div class="moon-grid">${planets.map((m) => tile(m, (x) => x.planetName)).join('')}</div></div>
          <div class="moon-section"><h3>ירחים סודיים</h3><div class="moon-grid">${secrets.map((m) => tile(m, (x) => x.hint)).join('')}</div></div>
        </div>`;
      el.querySelectorAll('.moon-tile.have').forEach((b) => b.addEventListener('click', () => {
        b.classList.remove('spin'); void b.offsetWidth; b.classList.add('spin');
        const m = [...planets, ...secrets].find((x) => x.id === b.dataset.id);
        KQ.Audio.play('sparkle');
        const r = b.getBoundingClientRect(); KQ.FX.burst(r.left + r.width / 2, r.top + r.height / 2, m.color, 20);
        KQ.Voice.say(m.name);
      }));
      el.querySelectorAll('.moon-tile:not(.have)').forEach((b) => b.addEventListener('click', () => KQ.Audio.play('pop')));
      $('c-back').onclick = () => { KQ.Audio.play('click'); this.hide('collection'); onClose && onClose(); };
      this.show('collection');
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
          <div class="stats">
            <div class="stat">${A().ICON.trophy}<div><b>${d.best}</b><span>השיא שלי</span></div></div>
            <div class="stat">${A().ICON.star}<div><b>${d.bestStreak}</b><span>הרצף הכי ארוך</span></div></div>
            <div class="stat">${A().moon({ color: '#ffd23f', emblem: 'star' })}<div><b><bdi dir="ltr">${moons} / ${planets.length + secrets.length}</bdi></b><span>ירחים</span></div></div>
            <div class="stat"><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="#2f8df0"/><path d="M10 18c6-2 8 4 14 2s6-8 12-6M8 30c8 0 10 6 18 4s8-6 14-4" stroke="#7ed957" stroke-width="6" fill="none" stroke-linecap="round"/></svg>
              <div style="flex:1"><b><bdi dir="ltr">${found} / ${list.length}</bdi></b><span>מדינות שגיליתי</span><div class="meter"><i style="width:${((found / list.length) * 100).toFixed(1)}%"></i></div></div></div>
            <div class="stat">${A().ICON.heart}<div><b>${d.totalCorrect}</b><span>דגלים נכונים בסך הכול</span></div></div>
            <div class="stat">${A().ship()}<div><b>${d.games}</b><span>מסעות</span></div></div>
          </div>
          <div class="passport"><h3>הדרכון שלי</h3><div class="passport-grid">
            ${sorted.map((c) => `<div class="pf" title="${d.found[c.c] ? esc(c.he) : ''}">${d.found[c.c] ? `<img loading="lazy" src="flags/${c.c}.svg" alt="${esc(c.he)}">` : ''}</div>`).join('')}
          </div></div>
        </div>`;
      $('r-back').onclick = () => { KQ.Audio.play('click'); this.hide('records'); };
      this.show('records');
    },

    openSettings(game) {
      const s = game.store.data.settings;
      const hasHe = KQ.Voice.hasHebrew();
      const el = $('settings');
      const row = (key, label) => `<div class="toggle-row"><span>${label}</span><button class="switch ${s[key] ? 'on' : ''}" data-k="${key}" aria-label="${label}"></button></div>`;
      el.innerHTML = `<div class="modal-card"><h2>הגדרות</h2>
        <div class="map-choice"><span>תצוגת המפה</span><div class="seg big" id="s-map">
          <button data-v="globe" class="${(s.mapMode || 'globe') === 'globe' ? 'on' : ''}">${A().ICON.globe}<b>גלובוס תלת־ממדי</b></button>
          <button data-v="atlas" class="${s.mapMode === 'atlas' ? 'on' : ''}">${A().ICON.map}<b>אטלס שטוח</b></button></div></div>
        <div class="toggles">${row('sfx', 'צלילים')}${row('music', 'מוזיקה')}${row('voice', 'קול מדבר')}${row('autoNarrate', 'הקראה אוטומטית בטיול')}${row('fullscreen', 'מסך מלא')}${row('dev', 'מצב מפתח')}</div>
        <div class="modal-actions"><button class="btn small blue" id="s-test">${A().ICON.speaker}<span>בדיקת קול</span></button><button class="btn small" id="s-close">סגור</button></div>
        ${hasHe ? '' : '<div class="note">הקול של הטלפון לא הצליח לדבר. אפשר להתקין "עברית" בהגדרות הטלפון ← שפה ← המרת טקסט לדיבור, או להוסיף הקלטות בקובץ config.js.</div>'}
        <div class="note voice-status">${(() => { const n = Object.keys(window.KOBI_VOICE_PACK || {}).length; return n ? `קול: הקלטות טבעיות (${n} משפטים) ✓` : 'קול: הקול של הטלפון – ההקלטות הטבעיות לא נטענו. סגור ופתח את המשחק שוב.'; })()}</div>
        <div class="note">להורים: את הכינוי, החתולים, ההודעות וההקלטות משנים בקובץ config.js.</div>
        <button class="btn small danger" id="s-reset">איפוס המשחק והירחים</button></div>`;
      el.querySelectorAll('.switch').forEach((b) => b.addEventListener('click', () => {
        const k = b.dataset.k; s[k] = !s[k]; b.classList.toggle('on', s[k]);
        game.applySettings(); game.store.save(); KQ.Audio.play('click');
        if (k === 'fullscreen') game.setFullscreen(s[k]);
      }));
      el.querySelectorAll('#s-map button').forEach((b) => b.addEventListener('click', () => {
        KQ.Audio.play('pop');
        el.querySelectorAll('#s-map button').forEach((x) => x.classList.toggle('on', x === b));
        game.setMapMode(b.dataset.v);
        if (game.mode === 'free') KQ.Free.syncButtons();
      }));
      $('s-test').onclick = () => { KQ.Audio.play('click'); KQ.Voice.line('welcome'); };
      $('s-close').onclick = () => { KQ.Audio.play('click'); this.hide('settings'); };
      $('s-reset').onclick = () => {
        KQ.Audio.play('click');
        this.confirm('אתה בטוח?', 'כל השיאים, הירחים, הדגלים והחברים בחללית יימחקו.', 'כן, לאפס', 'לא').then((yes) => {
          if (!yes) return;
          game.store.reset();
          this.hide('settings'); this.hide('pause');
          game.toMenu();
          KQ.Audio.play('pop');
        });
      };
      this.show('settings');
    },

    // in-game "are you sure?" dialog (browser confirm() is blocked in some hosts)
    confirm(title, text, yes, no) {
      return new Promise((resolve) => {
        const el = $('confirm');
        el.innerHTML = `<div class="modal-card"><h2>${esc(title)}</h2><div class="go-line">${esc(text)}</div>
          <div class="modal-actions"><button class="btn small danger" id="cf-yes">${esc(yes)}</button><button class="btn small blue" id="cf-no">${esc(no)}</button></div></div>`;
        const close = (v) => { this.hide('confirm'); resolve(v); };
        $('cf-yes').onclick = () => close(true);
        $('cf-no').onclick = () => { KQ.Audio.play('click'); close(false); };
        this.show('confirm');
      });
    },

    openPause(game) {
      const el = $('pause');
      el.innerHTML = `<div class="modal-card"><h2>הפסקה</h2>
        <div class="modal-actions"><button class="btn play" id="p-go">${A().ICON.play}<span>ממשיכים!</span></button></div>
        <div class="modal-actions"><button class="btn small blue" id="p-set">${A().ICON.gear}<span>הגדרות</span></button><button class="btn small purple" id="p-menu">${A().ICON.home}<span>לתפריט</span></button></div></div>`;
      $('p-go').onclick = () => { KQ.Audio.play('click'); this.hide('pause'); game.resume(); };
      $('p-set').onclick = () => { KQ.Audio.play('click'); this.openSettings(game); };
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
    discover(moon, x, y, done) {
      const A = KQ.Audio, FX = KQ.FX;
      const el = document.createElement('div');
      el.className = 'discover' + (moon.gold ? ' gold' : '');
      el.innerHTML = `<div class="dc-glow"></div><div class="dc-moon">${A_().moon(moon)}</div><div class="dc-name">${esc(moon.name)}</div>`;
      el.style.left = x + 'px'; el.style.top = y + 'px';
      $('app').appendChild(el);
      A.play('magic'); KQ.Voice.say(moon.name);
      FX.burst(x, y, moon.color, 30); FX.burst(x, y, '#ffffff', 16);
      if (moon.gold) { A.play('moonget'); FX.confetti(innerWidth / 2, innerHeight * 0.8, 120, 1.4); FX.fireworks(innerWidth / 2, innerHeight * 0.35, '#ffd23f'); }
      const up = moon.gold ? Math.min(y - innerHeight * 0.35, 160) : 80;
      const a1 = el.animate([
        { transform: 'translate(-50%,-50%) scale(.2)', opacity: 0 },
        { transform: 'translate(-50%,-50%) scale(1.25)', opacity: 1, offset: 0.25 },
        { transform: `translate(-50%, calc(-50% - ${up}px)) scale(1)`, opacity: 1 },
      ], { duration: moon.gold ? 1900 : 1200, easing: 'cubic-bezier(.3,1.3,.5,1)', fill: 'forwards' });
      const sparkle = setInterval(() => { const r = el.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, '#fff3a0', 4); }, 160);
      a1.onfinish = () => {
        const pill = document.getElementById('moons-pill');
        const pr = pill && !document.getElementById('hud').hidden ? pill.getBoundingClientRect() : { left: innerWidth / 2, top: -40, width: 0, height: 0 };
        const r = el.getBoundingClientRect();
        const dx = pr.left + pr.width / 2 - (r.left + r.width / 2), dy = pr.top + pr.height / 2 - (r.top + r.height / 2);
        el.querySelector('.dc-name').style.opacity = 0;
        const a2 = el.animate([
          { transform: `translate(-50%, calc(-50% - ${up}px)) scale(1)` },
          { transform: `translate(calc(-50% + ${dx}px), calc(-50% - ${up}px + ${dy}px)) scale(.15)`, opacity: 0.6 },
        ], { duration: 700, easing: 'cubic-bezier(.6,-0.3,.7,1)', fill: 'forwards' });
        a2.onfinish = () => {
          clearInterval(sparkle); el.remove(); A.play('sparkle');
          if (pill) { pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump'); FX.burst(pr.left + pr.width / 2, pr.top + pr.height / 2, moon.color, 18); }
          done && done();
        };
      };
    },

    // big reveal for a secret moon; resolves on tap or after a few seconds
    reveal(moon) {
      return new Promise((resolve) => {
        const el = $('reveal');
        el.innerHTML = `<div class="modal-card"><h2>ירח סודי!</h2><div class="rv-moon">${A().moon(moon)}</div>
          <div class="rv-name">${esc(moon.name)}</div><div class="go-line">${esc(moon.hint || '')}</div><div class="rv-tap">לחץ כדי להמשיך</div></div>`;
        this.show('reveal');
        KQ.Audio.play('moon'); KQ.Voice.line('secret');
        KQ.FX.confetti(innerWidth / 2, innerHeight * 0.4, 70, 1.1);
        let done = false;
        const close = () => { if (done) return; done = true; this.hide('reveal'); resolve(); };
        setTimeout(() => el.addEventListener('click', close, { once: true }), 600);
        setTimeout(close, 4200);
      });
    },
  };
  window.KQ = window.KQ || {};
  window.KQ.Screens = Screens;
})();
