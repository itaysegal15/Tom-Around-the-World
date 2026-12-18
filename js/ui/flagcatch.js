/* "תפוס את הדגל" – a separate minigame from the home screen.
   Pick a character (Tom, or a surprise guest whose secret moon Tom has found), then: the narrator
   says a country, and only when she finishes, 3 flags start moving from the right towards the
   player – slowly at first, faster and faster (about 5 seconds). Slide your finger up and down to
   stand in front of the right flag. Right flag = a point and 2 coins; wrong = a heart. 3 hearts. */
(function () {
  const $ = (id) => document.getElementById(id);
  const CFG = () => window.KOBI_CONFIG;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const rand = (a) => a[Math.floor(Math.random() * a.length)];
  const P = (n) => 'assets/chars/' + n + '.webp';
  const TRAVEL = 5000;   // ms from the start of the flags' move until they reach the player
  let game, el, run = null;
  // the player moves up and down with a GPU transform (not 'top'), so dragging stays smooth on phones
  function place(p, y, h) {
    if (!p) return;
    const fh = h || ($('fc-field') && $('fc-field').getBoundingClientRect().height) || 0;
    p.style.top = '0px'; p.style.transform = `translate3d(0, ${(y * fh).toFixed(1)}px, 0)`;
  }

  // Tom: his own face on a little astronaut suit; legs swing while he moves
  const TOM = `<div class="tom-char"><svg class="tom-body" viewBox="0 0 100 120">
      <g stroke="#1b2466" stroke-width="3" stroke-linejoin="round">
        <g class="limb l"><rect x="30" y="78" width="16" height="34" rx="7" fill="#eef2fb"/><path d="M27 106h22v10H25z" fill="#2f6de8"/></g>
        <g class="limb r"><rect x="54" y="78" width="16" height="34" rx="7" fill="#eef2fb"/><path d="M51 106h22v10H51z" fill="#2f6de8"/></g>
        <rect x="22" y="30" width="56" height="56" rx="20" fill="#f4f6fd"/>
        <path d="M34 32v52M66 32v52" stroke="#ff8c2a" stroke-width="6"/>
        <rect x="40" y="48" width="20" height="14" rx="4" fill="#2f6de8"/><circle cx="50" cy="55" r="4" fill="#ffd23f" stroke="none"/>
        <rect class="arm l" x="8" y="36" width="16" height="36" rx="8" fill="#eef2fb"/><rect class="arm r" x="76" y="36" width="16" height="36" rx="8" fill="#eef2fb"/>
      </g></svg><img class="tom-head" src="assets/chars/tom-head.webp" alt="" draggable="false"></div>`;

  const Catch = {
    init(g) {
      game = g; el = $('catch');
      // slide a finger up and down anywhere on the screen to move the player
      let drag = false;
      // the field's place is measured once per touch, and the player is moved at most once a frame
      let rect = null, wantY = null, raf = 0;
      const apply = () => { raf = 0; if (wantY != null && run) this.setY(wantY, rect); wantY = null; };
      el.addEventListener('pointerdown', (e) => {
        if (!run || !$('fc-field') || e.target.closest('button, .fc-over')) return;
        drag = true; rect = $('fc-field').getBoundingClientRect(); this.setY(e.clientY, rect);
      });
      addEventListener('pointermove', (e) => { if (!drag || !run) return; wantY = e.clientY; if (!raf) raf = requestAnimationFrame(apply); }, { passive: true });
      addEventListener('pointerup', () => (drag = false));
      addEventListener('pointercancel', () => (drag = false));
      addEventListener('resize', () => { if (run) place($('fc-player'), run.y); });
    },
    setY(cy, rect) {
      const field = $('fc-field'), p = $('fc-player'); if (!field || !p) return;
      const f = rect || field.getBoundingClientRect();
      // the player stays whole on the screen: its feet never go below the bottom edge
      const ph = p.offsetHeight || f.height * 0.34, maxY = (innerHeight - 6 - ph / 2 - f.top) / f.height;
      const ny = Math.max(0.08, Math.min(0.92, maxY, (cy - f.top) / f.height));
      if (Math.abs(ny - run.y) > 0.002) run.moving = performance.now();
      run.y = ny; place(p, ny, f.height);
    },
    chars() {
      return [{ id: 'tom', name: CFG().player.nickname || 'תום' }, ...KQ.Guests.list.filter((g) => !g.group || true).map((g) => ({ id: g.id, name: g.name, moon: g.moon, g }))];
    },
    unlocked(c) { return !c.moon || game.store.hasMoon(c.moon); },
    look(c, pose) {
      if (pose === 'face') { // a square close-up of the face, for choosing
        if (c.id === 'tom') return `<img class="fc-face tom" src="assets/chars/tom-head.webp" alt="" draggable="false">`;
        // the whole character, not blown up (a close-up of these small pictures looked blocky)
        // in a happy / winning pose (cheer), each sized to look right in its square
        const fr = c.g.chooseFrame ? [c.g.chooseFrame] : c.g.cheer || c.g.stand || c.g.walk;
        const Z = { chase: [0.8, '50% 100%'], rizzy: [1.4, '50% 8%'] }[c.id] || [1, '50% 100%'];
        const tf = `scale(${Z[0] * (c.g.faceLeft ? -1 : 1)}, ${Z[0]})`;
        return `<img class="fc-face g-img whole ${c.g.pixel && !c.g.chooseFrame ? 'pixel' : ''}" src="${P(fr[0])}" alt="" draggable="false" style="transform:${tf};transform-origin:${Z[1]}">`;
      }
      if (c.id === 'tom') return TOM;
      const frames = this.frames(c, pose);
      return `<img class="g-img ${c.g.pixel ? 'pixel' : ''}" src="${P(frames[0])}" alt="" draggable="false" style="transform:${this.turn(c, pose)}">`;
    },
    // the track's own pictures: a standing pose / walk of its own where the general one didn't fit
    frames(c, pose) {
      if (pose === 'stand') return c.g.catchStand || c.g.stand;
      if (pose === 'walk') return c.g.catchWalk || c.g.walk;
      return c.g[pose] || c.g.stand;
    },
    // which way it looks: always to the right, where the flags come from
    turn(c, pose) { return (c.g.faceLeft || (pose === 'stand' && c.g.standFlip)) ? 'scaleX(-1)' : 'none'; },
    // how big each one is on the track, next to the others
    size(c) { return ({ mario: 1 / 1.3, astro: 1 / 1.2, sonic: 1 / 1.2, crash: 1 / 1.1, chase: 1 / 1.5, rizzy: 1.12, lemming: 0.75 })[c.id] || 1;
    },

    // ---------------------------------------------------------------- choose a character
    open(quiet) {
      KQ.Audio.play('click'); KQ.Voice.stop(); this.leaveHud();
      const A = KQ.Art, list = this.chars();
      // a race day on the grass: the home screen's top bar, a wide "back" button, and the characters to choose
      const flags = Array.from({ length: 18 }, (_, i) => `<i style="--h:${(i * 47) % 360}"></i>`).join('');
      el.innerHTML = `<div class="fc-pick-bg"><div class="pb-bunting">${flags}</div><div class="pb-stand"></div><div class="pb-track"><i class="pb-finish"></i></div>
          <i class="pb-cone c1"></i><i class="pb-cone c2"></i><i class="pb-cone c3"></i><span class="pb-flag f1"></span><span class="pb-flag f2"></span></div>
        <button class="go-back-wide" id="fc-back" aria-label="חזרה">${A.ICON.back}<b>חזרה</b></button>
        <div class="menu-top">
          <button class="hud-btn corner-btn" id="fc-settings" aria-label="הגדרות">${A.ICON.gear}</button>
          <button class="shop-btn" id="fc-shop" aria-label="חנות"><span class="sb-ico">${A.ICON.shop}</span>${KQ.Coins.pill()}</button>
          <button class="menu-tool pass" id="fc-pass" aria-label="הדרכון שלי">${A.ICON.passport}<b>${KQ.Crew.discovered(game).length}</b></button>
          <button class="menu-tool pass" id="fc-moons" aria-label="אוסף הירחים שלי">${A.ICON.moon}<b>${KQ.Screens.moonsHave(game)}</b></button>
          <button class="menu-tool" id="fc-records" aria-label="השיאים שלי">${A.ICON.trophy}</button>
        </div>
        <div class="fpanel crew-panel" id="fc-panel" hidden></div>
        <aside class="fcard crew-card" id="fc-card" hidden></aside>
        <p class="fc-pick">תפוס את הדגל – בחר דמות:</p>
        ${(() => { // two even rows (an odd number: the top row has one more, the bottom one is centred under it)
          const tile = (c) => { const ok = this.unlocked(c);
            return `<button class="fc-char ${ok ? '' : 'locked'}" data-id="${c.id}"><div class="fc-look">${this.look(c, 'face')}</div>
            ${ok ? `<div class="fc-name">${esc(c.name)}</div>` : `<div class="fc-lock">🔒</div><div class="fc-name">???</div>`}</button>`; };
          const half = Math.ceil(list.length / 2);
          return `<div class="fc-chars"><div class="fc-row">${list.slice(0, half).map(tile).join('')}</div><div class="fc-row">${list.slice(half).map(tile).join('')}</div></div>`;
        })()}
        <p class="fc-tip">תפוס עוד דמויות במסע כדי לפתוח אותן!</p>`;
      $('fc-back').onclick = () => this.close();
      const above = () => document.body.classList.add('from-crew');   // the collection / records / settings show above this screen
      $('fc-settings').onclick = () => { KQ.Audio.play('click'); above(); KQ.Screens.openSettings(game, () => document.body.classList.remove('from-crew')); };
      $('fc-shop').onclick = () => KQ.Shop.open(game, () => this.open(true));
      $('fc-pass').onclick = () => KQ.Crew.openPassport(game, 'fc-panel', 'fc-card');
      $('fc-moons').onclick = () => { KQ.Audio.play('click'); above(); KQ.Screens.openCollection(game); };
      $('fc-records').onclick = () => { KQ.Audio.play('click'); above(); KQ.Screens.openRecords(game); };
      let picked = false;
      el.querySelectorAll('.fc-char').forEach((b) => b.onclick = () => {
        const c = list.find((x) => x.id === b.dataset.id);
        if (!this.unlocked(c)) { KQ.Audio.play('wrong'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); return; }
        if (picked) return; picked = true;
        // the chosen one jumps for joy, with sparkles and a "ta-daa", and only then the race begins
        KQ.Audio.play('tada');
        el.querySelectorAll('.fc-char').forEach((x) => x !== b && x.classList.add('dim'));
        b.classList.add('chosen');
        const r = b.getBoundingClientRect();
        KQ.FX.burst(r.left + r.width / 2, r.top + r.height / 2, '#ffd23f', 26); KQ.FX.confetti(r.left + r.width / 2, r.top + r.height * 0.3, 50);
        setTimeout(() => { if (el.classList.contains('on') && !run) this.start(c); }, 1300);
      });
      KQ.Screens.show('catch');
      KQ.Audio.music('menu');
      if (!quiet) KQ.Voice.say('בחרו דמות!', { cut: true });   // ("catch the flag!" with the fanfare comes on the track)
      this.firstOnTrack = true;
    },
    close() { this.stop(); this.leaveHud(); KQ.Audio.play('click'); KQ.Voice.stop(); KQ.Screens.hide('catch'); KQ.Screens.renderMenu(game); KQ.Audio.music('menu'); },
    playing() { return !!run && !run.dead; },
    // the shared top bar (hearts, stars, planets, moons, coins, sound, pause) while playing
    useHud() {
      game.mode = 'catch'; game.run = run; game.setState('asking');
      document.body.classList.add('catch-on'); el.classList.add('playing');
      $('hud').hidden = false; $('bar').hidden = true; game.applySettings(); game.refreshHud();
      el.classList.toggle('dev', !$('dev').hidden);
    },
    leaveHud() {
      document.body.classList.remove('catch-on', 'lt-journey'); el.classList.remove('playing');
      if (game.mode === 'catch') { game.mode = 'menu'; game.run = null; game.state = 'idle'; $('hud').hidden = true; game.applySettings(); }
    },
    halted(r) { return r.paused || game.state === 'paused' || document.body.classList.contains('moon-on'); },
    sync() { if (run) game.refreshHud(); },
    devWin() { if (run && run.target) { const i = run.opts.indexOf(run.target.c); run.y = [1, 3, 5][i] / 6; const p = $('fc-player'); if (p) place(p, run.y); } },
    // this game's own moons: one per planet, every 15 flags (it starts at the Sun)
    moons() {
      return CFG().milestones.map((m) => ({ id: 'c-' + m.planet, name: KQ.MoonNames.race(m), color: m.moon.color, picture: { planet: m.planet, rings: m.planet === 'saturn' }, emblem: m.moon.emblem, planetName: m.name, catchMoon: true }));
    },
    async reachPlanet(n) {
      const r = run, list = CFG().milestones;
      if (n > list.length) return;   // the whole solar system is done: keep playing for the record
      const moon = this.moons()[n - 1], ms = Object.assign({}, list[n - 1], { moon });
      const had = game.store.hasMoon(moon.id);
      KQ.Coins.earn(KQ.SHOP.earn.milestone);
      game.store.addMoon(moon.id);
      if (!had) r.moons.push(moon);
      document.body.classList.add('lt-journey');
      game.setState('busy');
      await KQ.Space.journey(ms, had, $('moons-pill'));
      document.body.classList.remove('lt-journey');
      if (run !== r) return;
      game.setState('asking'); game.refreshHud();
    },
    stop() { if (run) { run.dead = true; cancelAnimationFrame(run.raf); clearInterval(run.walkIv); } run = null; },

    // ---------------------------------------------------------------- the game
    // leaving in the middle keeps the game, so it can be continued later
    // from the home screen: straight back into the saved game
    continueSaved() {
      this.firstOnTrack = true;   // the fanfare and the game's name when the track appears
      const sv = game.store.data.catchSave; if (!sv) return this.open();
      this.open(true); const c = this.chars().find((x) => x.id === sv.id);
      if (c) this.start(c, sv);
    },
    keep() {
      const r = run; if (!r || r.dead || r.hearts <= 0) return;
      game.store.data.catchSave = { id: r.c.id, score: r.score, hearts: r.hearts, used: [...r.used], moons: r.moons }; game.store.save();
    },
    start(c, resume) {
      this.stop();
      if (game.store.data.catchSave) { delete game.store.data.catchSave; game.store.save(); }
      const A = KQ.Art, lives = CFG().lives;
      el.innerHTML = `<div class="fc-sky"><div class="starfield"></div></div>
        <div class="fc-stands"><div class="fc-crowd" id="fc-crowd">${this.crowd()}</div><div class="fc-ask" id="fc-ask"></div></div>
        <div class="fc-field" id="fc-field"><div class="fc-lanes"><i></i><i></i><i></i></div>
          <div class="fc-stop" id="fc-stop"></div>
          <div class="fc-player${c.g && c.g.small ? ' small' : ''}" id="fc-player"><div class="fc-look" style="scale:${this.size(c)}">${this.look(c, 'stand')}</div></div></div>
        <div class="fc-msg" id="fc-msg"></div>`;
      if (!resume) KQ.Ach.mark('catchChars', c.id, 1);   // games played with each character
      run = { c, score: resume ? resume.score : 0, hearts: resume ? resume.hearts : lives, used: new Set(resume ? resume.used : []), moons: (resume && resume.moons) || [], y: 0.5, moving: 0, raf: 0, dead: false };
      this.useHud();
      place($('fc-player'), 0.5);
      requestAnimationFrame(() => { const f = $('fc-field').getBoundingClientRect(); $('fc-stop').style.left = ($('fc-player').getBoundingClientRect().right + 12 - f.left) + 'px'; });
      KQ.Audio.music('game');
      this.walkLoop();
      // the first time on the track (since the home screen): the fanfare and "catch the flag!", then the first flags
      const r0 = run;
      if (this.firstOnTrack) { this.firstOnTrack = false; KQ.Screens.announce('תפוס את הדגל').then(() => { if (run === r0 && !r0.dead) this.round(); }); }
      else setTimeout(() => this.round(), 600);
    },
    hearts() { run.justLost = true; game.refreshHud(); run.justLost = false; },
    lanes() { // y (px, centre) of the 3 lanes inside the field
      const f = $('fc-field').getBoundingClientRect();
      return [1 / 6, 3 / 6, 5 / 6].map((k) => f.top + f.height * k);
    },
    // walking frames while the player moves, standing still otherwise
    walkLoop() {
      const c = run.c, p = $('fc-player');
      let i = 0;
      run.walkIv = setInterval(() => {
        if (!run || run.cheer) return;
        const walking = performance.now() - run.moving < 175;   // a short moment of walking after the finger stops
        p.classList.toggle('walking', walking);
        if (c.id === 'tom') return;
        const img = p.querySelector('img'); if (!img) return;
        const pose = walking ? 'walk' : 'stand', frames = this.frames(c, pose);
        i = (i + 1) % frames.length;
        img.src = P(frames[i % frames.length]);
        img.style.transform = this.turn(c, pose);
      }, 120);
    },
    async round() {
      if (!run || run.dead) return;
      const r = run, eng = game.engine;
      const target = eng.pickTarget(r.score, r.used, new Set(game.countries.map((c) => c.c)));
      r.used.add(target.c);
      const opts = eng.pickOptions(target, r.score).slice().sort(() => Math.random() - 0.5);
      r.target = target; r.opts = opts;
      // the 3 flags are loaded and drawn before they appear (no empty white strip while a flag loads)
      const imgs = opts.map((code) => { const im = new Image(); im.alt = ''; im.draggable = false; im.src = `flags/${code}.svg`; return im; });
      await Promise.race([Promise.all(imgs.map((im) => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()))), sleep(1200)]);
      if (r.dead || run !== r) return;
      const field = $('fc-field');
      field.querySelectorAll('.fcg-flag').forEach((f) => f.remove());
      const flags = opts.map((code, i) => {
        const d = document.createElement('div');
        d.className = 'fcg-flag'; d.dataset.c = code;
        d.appendChild(imgs[i]);
        d.style.top = ((i * 2 + 1) / 6) * 100 + '%';
        field.appendChild(d);
        return d;
      });
      $('fc-ask').innerHTML = `<b>${esc(target.he)}</b>`;   // (hidden – the narrator says the country)
      this.sign(target);
      $('fc-ask').classList.remove('in'); void $('fc-ask').offsetWidth; $('fc-ask').classList.add('in');
      KQ.Audio.play('whoosh');
      flags.forEach((d, i) => d.animate([{ opacity: 0, translate: '60px 0' }, { opacity: 1, translate: '0 0' }], { duration: 400, delay: i * 80, fill: 'backwards' }));
      // the flags start moving about a second before the narrator finishes saying the country
      const t0 = performance.now(); let said = false;
      KQ.Voice.say({ text: target.he + '!' }).then(() => { said = true; });
      while (!said && run === r && !r.dead) {
        const left = KQ.Voice.remaining();
        if (performance.now() - t0 > 400 && left != null && left <= 1000) break;
        if (!this.halted(r) && performance.now() - t0 > 3500) break;   // the voice is late (still loading / another line): the flags go anyway
        await sleep(50);
      }
      while (this.halted(r) && !r.dead) await sleep(200);
      if (r.dead || run !== r) return;
      this.fly(flags);
    },
    fly(flags) {
      const r = run, field = $('fc-field'), p = $('fc-player');
      // the flags stop at the line in front of the player, so they never cover him
      const stop = p.getBoundingClientRect().right + 18;
      $('fc-stop').style.left = (stop - field.getBoundingClientRect().left - 6) + 'px';
      const x0 = 0, x1 = stop - flags[0].getBoundingClientRect().left;
      let t0 = performance.now(), last = t0;
      const step = (now) => {
        if (r.dead || run !== r) return;
        if (this.halted(r)) { t0 += now - last; last = now; r.raf = requestAnimationFrame(step); return; }
        last = now;
        const t = Math.min(1, (now - t0) / TRAVEL), k = t * t * t;   // slow start, faster and faster
        flags.forEach((d) => (d.style.transform = `translate(${x0 + (x1 - x0) * k}px, -50%)`));
        if (t < 1) r.raf = requestAnimationFrame(step);
        else this.hit(flags);
      };
      r.raf = requestAnimationFrame(step);
    },
    // which flag reached the player: the lane nearest to where he stands
    async hit(flags) {
      const r = run, lanes = [1, 3, 5].map((k) => k / 6);
      const lane = lanes.reduce((best, y, i) => (Math.abs(y - r.y) < Math.abs(lanes[best] - r.y) ? i : best), 0);
      const got = flags[lane], ok = got.dataset.c === r.target.c;
      const pr = $('fc-player').getBoundingClientRect(), cx = pr.left + pr.width / 2, cy = pr.top + pr.height / 2;
      const msgs = CFG().messages;
      if (ok) {
        r.score++; game.refreshHud(); r.streak = (r.streak || 0) + 1; game.statWin('catch', r.target.c, r.streak);
        if (r.streak === 10) KQ.Ach.give('s-cstreak10'); if (r.streak === 30) KQ.Ach.give('s-cstreak30'); if (r.streak === 50) KQ.Ach.give('s-cstreak50');
        KQ.Ach.bump('catchTotal'); KQ.Ach.region(r, r.target, 'catch', 10);
        got.classList.add('caught');
        flags.forEach((f) => f !== got && f.classList.add('gone'));
        KQ.Audio.play('tada');
        KQ.FX.fireworks(innerWidth * 0.5, innerHeight * 0.35); KQ.FX.confetti(cx, cy, 60);
        KQ.Coins.earn(KQ.SHOP.earn.correct, cx, cy);
        this.cheer(); this.fans();
        const m = game.fresh('success', msgs.success); const said = KQ.Voice.sayLater(500, m, { cut: true }); said.started.then(() => this.msg(m.text, 'good'));
        await said; this.unmsg();
        await sleep(400);
        if (run === r && r.score % 15 === 0) await this.reachPlanet(r.score / 15);   // every 15 flags: on to the next planet
        if (run === r) await KQ.Ach.flush(cx, cy);   // moons earned just now
      } else {
        r.hearts--; this.hearts(); r.streak = 0;
        got.classList.add('wrong');
        flags.forEach((f) => f.dataset.c === r.target.c ? f.classList.add('right') : f !== got && f.classList.add('gone'));
        KQ.Audio.play('buzzer'); setTimeout(() => KQ.Audio.play('heart'), 380);
        $('fc-player').animate([{ translate: '0 0' }, { translate: '-12px 0' }, { translate: '10px 0' }, { translate: '0 0' }], { duration: 400 });
        const m = game.fresh('failure', msgs.failure); const said = KQ.Voice.sayLater(450, m, { cut: true }); said.started.then(() => this.msg(m.text, 'bad'));
        await said; this.unmsg();
        await sleep(500);
        if (r.hearts <= 0) return this.over();
      }
      if (run === r && !r.dead) this.round();
    },
    // the fans in the stands above the track (simple drawn people, two rows)
    crowd() {
      const skin = ['#f6d3b3', '#e8b48a', '#c98d5e', '#8d5a3b', '#f3c9a0', '#5c3a24'], hair = ['#2b1a10', '#5a3a1e', '#e0b14a', '#141414', '#a0522d', '#d9d9d9'];
      const shirt = ['#ff5a5a', '#3fa9ff', '#ffd23f', '#7ed957', '#c58bff', '#ff9a3c', '#ff7ac6', '#ffffff', '#2fd6c6'];
      const pick = (a, i, k) => a[(i * k + 3) % a.length];
      const man = (i, row) => `<i class="fan" style="--d:${((i * 37) % 10) / 10}s"><svg viewBox="0 0 24 34">
        <g class="arm l"><path d="M7 17 3 10" stroke="${pick(skin, i, 5)}" stroke-width="3" stroke-linecap="round"/></g>
        <g class="arm r"><path d="M17 17 21 10" stroke="${pick(skin, i, 5)}" stroke-width="3" stroke-linecap="round"/></g>
        <rect x="6" y="15" width="12" height="17" rx="5" fill="${pick(shirt, i, 7 + row)}"/>
        <circle cx="12" cy="10" r="6" fill="${pick(skin, i, 5)}"/>
        <path d="M6 9a6 6 0 0 1 12 0c-2-2-4-2.6-6-2.6S8 7 6 9Z" fill="${pick(hair, i, 11)}"/>
        <circle cx="10" cy="10.5" r=".9" fill="#222"/><circle cx="14" cy="10.5" r=".9" fill="#222"/><path d="M10 13q2 1.6 4 0" stroke="#222" stroke-width=".9" fill="none" stroke-linecap="round"/>
        ${i % 4 === 1 ? `<path d="M19 10V2" stroke="#8a5a2e" stroke-width="1.2"/><path d="M19 2h6v4h-6Z" fill="${pick(shirt, i, 3)}"/>` : ''}</svg></i>`;
      // as many whole fans as fit beside the sign in the middle (the sign says which country to catch)
      const signW = Math.min(230, innerWidth * 0.26);
      const n = Math.max(8, Math.floor((innerWidth - 40 - signW) / Math.max(24, innerHeight * 0.085))), h = Math.ceil(n / 2);
      const fans = (a, b) => Array.from({ length: b - a }, (_, k) => man(a + k, 0)).join('');
      return `<div class="fan-row front">${fans(0, h)}<button class="fc-sign" id="fc-sign" aria-label="להקריא את המדינה"><span class="fs-ico">${KQ.Art.ICON.speaker}</span><b id="fc-sign-t"></b></button>${fans(h, n)}</div>`;
    },
    // the race sign in the middle of the crowd: the country to catch (a tap says it again)
    sign(target) {
      const b = $('fc-sign'), t = $('fc-sign-t'); if (!b || !t) return;
      t.textContent = target.he; t.style.fontSize = ''; b.classList.toggle('two', target.he.length > 14);
      // smaller letters only when the name doesn't fit (two lines for the very long ones)
      const fit = (tries) => {
        if (!t.clientWidth || !b.clientHeight) { if (tries < 20) setTimeout(() => fit(tries + 1), 80); return; }   // not laid out yet
        t.style.fontSize = ''; let fs = parseFloat(getComputedStyle(t).fontSize);
        const roomH = b.clientHeight - 4;
        for (let k = 0; k < 20 && (t.scrollWidth > t.clientWidth + 1 || t.scrollHeight > roomH) && fs > 11; k++) { fs *= 0.92; t.style.fontSize = fs + 'px'; }
      };
      requestAnimationFrame(() => fit(0));
      b.classList.remove('in'); void b.offsetWidth; b.classList.add('in');
      b.onclick = (e) => { e.stopPropagation(); if (!run || run.target !== target) return; KQ.Audio.play('click'); KQ.Voice.say({ text: target.he + '!' }, { cut: true }); };
    },
    // a good catch: the whole crowd jumps, waves and throws confetti
    fans() {
      const c = $('fc-crowd'); if (!c) return;
      c.classList.remove('cheer'); void c.offsetWidth; c.classList.add('cheer');
      clearTimeout(this._fanT); this._fanT = setTimeout(() => c.classList.remove('cheer'), 1800);
      const r = c.getBoundingClientRect();
      for (let k = 0; k < 5; k++) setTimeout(() => KQ.FX.confetti(r.left + r.width * (0.1 + k * 0.2), r.top + r.height * 0.4, 22, 0.8), k * 90);
    },
    cheer() {
      const r = run, p = $('fc-player'); r.cheer = true;
      p.classList.add('cheer');
      if (r.c.id !== 'tom') { const img = p.querySelector('img'); let i = 0; const fr = r.c.g.cheer; img.style.transform = this.turn(r.c, 'cheer'); const iv = setInterval(() => { img.src = P(fr[i++ % fr.length]); }, 200); setTimeout(() => clearInterval(iv), 1400); }
      setTimeout(() => { if (run === r) { r.cheer = false; p.classList.remove('cheer'); } }, 1500);
    },
    pause() {
      const r = run; if (!r || r.paused) return;
      r.paused = true; KQ.Audio.play('click'); KQ.Voice.pause();   // the voice stops where it is
      const box = document.createElement('div'); box.className = 'fc-over fc-paused';
      box.innerHTML = `<div class="modal-card pause-card"><h2>הפסקה</h2><div class="pause-col"><button class="btn play" id="fc-resume">${KQ.Art.ICON.play}<span>ממשיכים!</span></button><button class="btn red" id="fc-out">${KQ.Art.ICON.home}<span>למסך הבית</span></button></div></div>`;
      el.appendChild(box);
      $('fc-resume').onclick = () => { KQ.Audio.play('click'); box.remove(); r.paused = false; KQ.Voice.resume(); };
      $('fc-out').onclick = () => { box.remove(); this.keep(); this.close(); };
    },
    unmsg() { const m = $('fc-msg'); if (m) m.classList.remove('show'); },
    msg(text, kind) { const m = $('fc-msg'); m.textContent = text; m.className = 'fc-msg ' + kind; void m.offsetWidth; m.classList.add('show'); },
    over() {
      const r = run, d = game.store.data, best = d.catchBest || 0, rec = r.score > best;
      if (rec) { d.catchBest = r.score; game.store.save(); }
      if (rec && best >= 5) KQ.Ach.give('s-record-catch');
      this.stop(); game.state = 'over';
      KQ.Unlock.played('catch');
      const A = KQ.Art;
      const box = document.createElement('div'); box.className = 'fc-over';
      box.innerHTML = `<div class="modal-card"><h2>${rec && r.score ? 'שיא חדש!' : 'כל הכבוד!'}</h2>
        <div class="fc-final"><span class="ico">${KQ.Art.ICON.star}</span><b>${r.score}</b></div><div class="go-line">השיא שלי: ${Math.max(best, r.score)}</div>${r.moons.length ? `<div class="go-moons">${r.moons.map((m) => A.moon(m)).join('')}</div>` : ''}
        <div class="modal-actions"><button class="btn small" id="fc-again">${KQ.Art.ICON.play}<span>שוב!</span></button><button class="btn small blue" id="fc-chars">דמויות</button><button class="btn small purple" id="fc-home">${KQ.Art.ICON.home}<span>בית</span></button></div></div>`;
      el.appendChild(box);
      if (rec && r.score) { KQ.Audio.play('record'); KQ.FX.confetti(innerWidth / 2, innerHeight * 0.4, 90, 1.3); KQ.Voice.line('newRecord'); } else KQ.Voice.line('gameOver');
      $('fc-again').onclick = () => { KQ.Audio.play('click'); this.start(r.c); };
      $('fc-chars').onclick = () => this.open();
      $('fc-home').onclick = () => this.close();
    },
  };
  window.KQ = window.KQ || {};
  window.KQ.Catch = Catch;
})();
