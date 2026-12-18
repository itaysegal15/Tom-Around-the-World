/* Surprise guests: Tom's favourite characters (sprites he chose, in assets/chars) now and then
   walk across the map, fly through the sky or space, or peek out from behind an answer card.
   Tapping one: it cheers, says hello, gives a coin – and the first time, its secret moon. */
(function () {
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const P = (n) => 'assets/chars/' + n + '.webp';
  let game, timer = 0, next = rand(20, 40), last = 0, current = null;

  // h = height on screen (px); pixel = crisp pixel art; walk = frames; fly = pose for flying
  const seq = (n, k) => Array.from({ length: k }, (_, i) => n + i);
  // frames cut from the sprite sheets Tom's dad chose; every pose is an animation
  // act = how it shows up (see Guests.appear): walk across, dash, Mario's ship bump, Astro Bot's ride,
  // or a chase pair (pair = the one running away, chaser = the one running after it)
  const GUESTS = [
    { id: 'mario', name: 'מריו', moon: 's-mario', h: 58, pixel: true, act: 'mario', speed: 190, jump: ['mario-jump0'], face: [0.5, 0.3, 0.62, 0.970], faceFrame: 'mario-cheer0', stand: ['mario-stand0'], walk: seq('mario-walk', 4), fly: ['mario-fly0'], cheer: ['mario-cheer0', 'mario-stand0'] },
    { id: 'astro', name: 'אסטרו בוט', moon: 's-astro', h: 48, pixel: true, act: 'astro', face: [0.5, 0.33, 0.7, 0.733], stand: ['astro-stand0'], catchStand: ['astro-cheer0'], walk: seq('astro-walk', 6), fly: ['astro-ship0'], cheer: ['astro-cheer0', 'astro-stand0'], hurt: seq('astro-hurt', 6) },
    { id: 'sonic', name: 'סוניק', moon: 's-sonic', h: 58, pixel: true, act: 'dash', face: [0.55, 0.3, 0.6, 0.825], stand: ['sonic-stand0'], walk: seq('sonic-run', 8), fly: seq('sonic-fly', 4), cheer: ['sonic-cheer0'], fast: true },
    { id: 'chase', name: 'צ׳ייס', moon: 's-chase', h: 50, pixel: true, act: 'walk', speed: 180, face: [0.62, 0.3, 0.62, 0.926], stand: ['chase-stand0'], walk: seq('chase-walk', 3), fly: ['chase-fly0'], cheer: ['chase-cheer0', 'chase-stand0'] },
    { id: 'sponge', name: 'בובספוג', moon: 's-sponge', h: 60, pixel: true, act: 'walk', speed: 170, face: [0.5, 0.32, 0.6, 0.627], stand: ['sponge-stand0'], walk: seq('sponge-walk', 10), fly: ['sponge-fly0'], cheer: ['sponge-cheer0', 'sponge-stand0'] },
    { id: 'spyro', name: 'ספיירו', moon: 's-spyro', h: 58, pixel: true, act: 'walk', face: [0.7, 0.3, 0.55, 0.703], stand: ['spyro-stand0'], standFlip: true, walk: seq('spyro-walk', 8), fly: ['spyro-fly0'], cheer: ['spyro-cheer0', 'spyro-stand0'] },
    { id: 'crash', name: 'קראש', moon: 's-crash', h: 64, pixel: true, act: 'walk', speed: 230, face: [0.55, 0.22, 0.42, 0.543], stand: ['crash-stand0'], walk: seq('crash-walk', 8), fly: ['crash-fly0'], cheer: ['crash-fly0', 'crash-cheer0'] },
    { id: 'lemming', small: true, name: 'הלמינגס', moon: 's-lemming', h: 28, act: 'pair', chaser: 'rizzy', group: 3, faceLeft: true, face: [0.5, 0.35, 0.65, 0.845], faceFrame: 'lemming-stand0', stand: ['lemming-stand0'], walk: seq('lemming-run', 4), catchWalk: seq('lemming-walk', 4), fly: ['lemming-fly0'], cheer: ['lemming-cheer0'] },
    { id: 'rizzy', name: 'גריזי', moon: 's-rizzy', h: 72, act: 'chaser', face: [0.5, 0.5, 1, 0.833], faceFrame: 'grizzy-face0', stand: ['grizzy-stand0'], walk: seq('grizzy-walk', 4), fly: ['grizzy-fly0'], cheer: ['grizzy-cheer0'] },
  ];
  const byId = (id) => GUESTS.find((g) => g.id === id);
  // seq('x-walk', 4) -> ['x-walk0', ... 'x-walk3']

  /* Extra surprise friends (drawn here, animated with CSS): each says its own line from the cat
     telenovela narrator when tapped (sound), gives a coin, but has no moon. fly / walk = where it moves. */
  const O = 'stroke="#1b2466" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"';
  const EXTRAS = [
    { id: 'bee', name: 'דבורה', h: 52, fly: true, sound: 'g-bee', svg: `<svg viewBox="0 0 110 80"><g ${O}>
        <ellipse class="wing w1" cx="48" cy="18" rx="16" ry="11" fill="#dff4ff" opacity=".9"/><ellipse class="wing w2" cx="62" cy="16" rx="14" ry="10" fill="#eefaff" opacity=".9"/>
        <path d="M14 44 4 48 14 52" fill="#1b2466"/><ellipse cx="50" cy="46" rx="36" ry="24" fill="#ffd23f"/>
        <path d="M36 24q-4 22 0 44M52 22q-4 24 0 48M68 26q-3 20 0 40" stroke-width="7" fill="none"/>
        <circle cx="84" cy="40" r="16" fill="#ffd23f"/><circle cx="89" cy="36" r="5" fill="#fff"/><circle cx="90" cy="36" r="2.6" fill="#1b2466"/>
        <path d="M84 47q6 5 11 0" fill="none"/><path d="M86 25q2-12 10-14M80 25q-2-12-10-12" fill="none"/><circle cx="96" cy="11" r="3" fill="#1b2466"/><circle cx="70" cy="13" r="3" fill="#1b2466"/></g></svg>` },
    { id: 'witch', name: 'מכשפה', h: 84, fly: true, sound: 'g-witch', svg: `<svg viewBox="0 0 150 120"><g ${O}>
        <path d="M8 92 128 70" stroke="#8a5a2a" stroke-width="6"/><path d="M8 92 -2 82M8 92 -4 92M8 92 -2 102M8 92 2 78M8 92 4 106" stroke="#e8b64a" stroke-width="4"/>
        <path class="cape" d="M58 52Q30 70 26 96L60 86Z" fill="#7a3fd0"/>
        <path d="M54 50h30l8 34H48z" fill="#9b5de5"/><path d="M60 84l-6 18M78 84l4 18" stroke-width="5"/>
        <circle cx="70" cy="38" r="14" fill="#ffd9b8"/><path d="M56 36q-6 16 2 26M84 36q6 16-2 26" stroke="#ff8c2a" stroke-width="6" fill="none"/>
        <circle cx="75" cy="37" r="2.2" fill="#1b2466"/><path d="M72 45q4 3 8 0" fill="none"/>
        <path d="M50 28h42M60 28 74 2 82 28Z" fill="#2a1f4a"/><path d="M50 28h42" stroke-width="5"/><circle cx="74" cy="4" r="3" fill="#ffd23f"/>
        <path class="arm" d="M82 58 104 70" stroke="#9b5de5" stroke-width="7"/></g></svg>` },
    { id: 'printer', name: 'מדפסת', h: 70, walk: true, sound: 'g-printer', svg: `<svg viewBox="0 0 110 110"><g ${O}>
        <rect x="26" y="6" width="58" height="26" fill="#fff"/><path d="M34 14h40M34 22h30" stroke="#9aa4c8" stroke-width="2"/>
        <rect x="10" y="26" width="90" height="48" rx="10" fill="#c9d0e4"/><rect x="18" y="60" width="74" height="8" rx="3" fill="#2f3a5a"/>
        <circle cx="38" cy="44" r="6" fill="#fff"/><circle cx="72" cy="44" r="6" fill="#fff"/><circle cx="39" cy="45" r="3" fill="#1b2466"/><circle cx="73" cy="45" r="3" fill="#1b2466"/>
        <path d="M48 54q7 6 14 0" fill="none"/><circle cx="90" cy="34" r="3" fill="#39d98a"/>
        <path class="paper" d="M30 66h50v22H30z" fill="#fff"/>
        <path class="leg l" d="M30 74v26h-8" stroke-width="5" fill="none"/><path class="leg r" d="M80 74v26h8" stroke-width="5" fill="none"/></g></svg>` },
    { id: 'guitar', name: 'מוזיקאי', h: 96, walk: true, sound: 'g-guitar', svg: `<svg viewBox="0 0 120 160"><g ${O}>
        <g class="note n1"><path d="M96 20v14" stroke-width="2.5"/><ellipse cx="92" cy="35" rx="5" ry="4" fill="#ffd23f"/><path d="M96 20l8 3" stroke-width="3"/></g>
        <g class="note n2"><path d="M18 30v12" stroke-width="2.5"/><ellipse cx="14" cy="43" rx="4.5" ry="3.5" fill="#5ad8ff"/></g>
        <g class="leg l"><path d="M50 112 46 146" stroke="#2f4ea8" stroke-width="11" fill="none"/><path d="M36 146h16q4 0 4 6H34q-2-6 2-6z" fill="#3a2a1a"/></g>
        <g class="leg r"><path d="M66 112 70 146" stroke="#2f4ea8" stroke-width="11" fill="none"/><path d="M64 146h16q4 0 4 6H62q-2-6 2-6z" fill="#3a2a1a"/></g>
        <path d="M40 64q18-8 36 0l4 50H36z" fill="#ff5f6b"/><path d="M46 64l12 16 12-16" fill="#fff" stroke-width="2"/>
        <rect x="50" y="52" width="16" height="12" rx="4" fill="#f1c7a0"/>
        <circle cx="58" cy="36" r="20" fill="#f1c7a0"/>
        <path d="M37 34q-2-24 21-24t22 22q-6-9-15-10-4 6-14 7-8 0-14 5z" fill="#5a3a1a"/>
        <circle cx="38" cy="40" r="4" fill="#f1c7a0"/><circle cx="78" cy="40" r="4" fill="#f1c7a0"/>
        <ellipse cx="51" cy="38" rx="2.6" ry="3.2" fill="#1b2466" stroke="none"/><ellipse cx="66" cy="38" rx="2.6" ry="3.2" fill="#1b2466" stroke="none"/>
        <circle cx="46" cy="46" r="3.5" fill="#ff9aa8" stroke="none" opacity=".7"/><circle cx="71" cy="46" r="3.5" fill="#ff9aa8" stroke="none" opacity=".7"/>
        <path d="M51 47q7 7 15 0" fill="#fff" stroke-width="2.5"/>
        <path class="arm" d="M42 70q-10 14 4 26" stroke="#ff5f6b" stroke-width="9" fill="none"/>
        <g class="guitar">
          <path d="M60 86 112 52" stroke="#8a5a2a" stroke-width="7"/><path d="M106 50l10-8 3 5-9 8z" fill="#5a3a1a"/>
          <path d="M108 47h0M112 44h0" stroke-width="4"/>
          <path d="M30 96q-6-16 8-24 10-6 18 0 10-6 18 2 8 10-2 22 2 14-14 18-12 4-20-4-10 4-10-14z" fill="#e89a3a"/>
          <circle cx="52" cy="92" r="5" fill="#5a3a1a"/><path d="M40 100 68 82" stroke="#fff3d6" stroke-width="1.5"/>
        </g>
        <path class="arm strum" d="M76 70q12 12-6 24" stroke="#ff5f6b" stroke-width="9" fill="none"/><circle class="strum" cx="68" cy="95" r="5" fill="#f1c7a0"/>
      </g></svg>` },
  ];
  function make(g, pose, parent) {
    const el = document.createElement('div');
    if (g.svg) { // a drawn extra friend
      el.className = 'guest extra extra-' + g.id + (pose === 'fly' ? ' flying' : ' walking');
      el.style.setProperty('--h', g.h + 'px');
      el.innerHTML = g.svg;
      (parent || document.getElementById('pets')).appendChild(el);
      return el;
    }
    el.className = 'guest' + (g.pixel ? ' pixel' : '') + (g.hover ? ' hover' : '') + (g.hop ? ' hop' : '');
    el.style.setProperty('--h', g.h + 'px');
    const frames = g[pose] || g.stand;
    el.innerHTML = `<img src="${P(frames[0])}" alt="" draggable="false">`;
    (parent || document.getElementById('pets')).appendChild(el);
    el._iv = animateFrames(el, frames, pose === 'fly' ? 110 : g.fast ? 90 : 150);
    return el;
  }
  // walking animation: swap frames
  function animateFrames(el, frames, ms) {
    if (frames.length < 2) return null;
    let i = 0; const img = el.querySelector('img');
    return setInterval(() => { i = (i + 1) % frames.length; img.src = P(frames[i]); }, ms);
  }

  const Guests = {
    list: GUESTS,
    extras: EXTRAS,
    // a narrator clip (extra friends, the heart)
    play(src) {   // resolves when the line has finished
      const st = game && game.store.data.settings;
      if (st && !st.voice && !st.sfx) return new Promise((r) => setTimeout(r, 600));   // all sound is off
      if (this.audio) { try { this.audio.pause(); } catch (e) {} }
      const a = this.audio = new Audio(src);
      return new Promise((res) => {
        let over = false;
        const end = () => { if (over) return; over = true; KQ.Audio.duck(false); res(); };
        KQ.Audio.duck(true); a.onended = a.onerror = end;
        a.play().catch(end);
        // never hang: if it hasn't started within 1.5 s it is skipped, and nothing waits more than 5 s
        let started = false; a.addEventListener('playing', () => { started = true; }, { once: true });
        setTimeout(() => { if (!started) { try { a.pause(); } catch (e) {} end(); } }, 1500);
        setTimeout(end, 5000);
      });
    },
    init(g) {
      // load the friends' lines ahead of time, so a tap answers at once
      if (KQ.TALK) Object.values(KQ.TALK.guests).forEach((u) => { const x = new Audio(); x.preload = 'auto'; x.src = u; });
      game = g; last = performance.now();
      setInterval(() => this.tick(), 1000);
    },
    tick() {
      const now = performance.now(), dt = Math.min(2, (now - last) / 1000); last = now;
      if (current || !KQ.Pets.isActive()) return;
      timer += dt;
      if (timer < next || !KQ.Pets.canSpawn()) return;
      timer = 0; next = rand(45, 90);
      this.random();
    },
    // a flying heart (one per planet leg): catching it gives Tom one more heart
    heartAvailable() {
      const run = game.run;
      return !!(run && game.mode !== 'free' && run.hearts < window.KOBI_CONFIG.lives && run.heartSeg !== Math.floor(run.score / window.KOBI_CONFIG.milestoneEvery));
    },
    // not right after a lost heart: only after 2 good turns, then 20% and 10% more with every turn
    heartChance() {
      const r = game.run; if (!r) return 0;
      if (r.lossScore == null) return 0.45;
      const since = (r.score || 0) - r.lossScore;
      return since < 2 ? 0 : Math.min(0.9, 0.2 + 0.1 * (since - 2));
    },
    heart() {
      const run = game.run, z = KQ.Pets.zone(), ltr = Math.random() < 0.5;
      const el = document.createElement('div');
      el.className = 'guest heart-pick flying'; el.style.setProperty('--h', '54px');
      el.innerHTML = KQ.Art.ICON.heart;
      document.getElementById('pets').appendChild(el); current = el;
      el.style.top = (z.top + rand(10, Math.max(14, (z.bottom - z.top) * 0.45))) + 'px';
      el.style.left = (ltr ? -70 : innerWidth + 10) + 'px';
      const dx = ltr ? innerWidth + 120 : -(innerWidth + 120);
      const a = el.animate([{ translate: '0 0' }, { translate: `${dx * 0.25}px -30px` }, { translate: `${dx * 0.5}px 20px` }, { translate: `${dx * 0.75}px -25px` }, { translate: `${dx}px 0` }],
        { duration: 6500, easing: 'linear', fill: 'forwards' });
      a.onfinish = () => this.done(el);
      KQ.Audio.play('sparkle');
      el.addEventListener('pointerdown', (e) => {
        e.stopPropagation(); e.preventDefault();
        if (el.dataset.tapped || game.run !== run) return; el.dataset.tapped = 1;
        a.pause();
        run.heartSeg = Math.floor(run.score / window.KOBI_CONFIG.milestoneEvery);
        run.hearts = Math.min(window.KOBI_CONFIG.lives, run.hearts + 1); game.refreshHud(); // never more than full
        KQ.Audio.play('heart'); KQ.Audio.play('sparkle'); KQ.FX.burst(e.clientX, e.clientY, '#ff5f8a', 30);
        // (quietly when the narrator is talking: she is never cut off, and the heart doesn't wait for her)
        const talk = KQ.Voice.busy() ? new Promise((r) => setTimeout(r, 700)) : KQ.TALK && KQ.TALK.guests['g-heart'] ? this.play(KQ.TALK.guests['g-heart']) : KQ.Voice.say('לב נוסף!');
        el.animate([{ scale: 1 }, { scale: 1.5 }], { duration: 300, fill: 'forwards' });
        talk.then(() => el.animate([{ scale: 1.5, opacity: 1 }, { scale: 2.2, opacity: 0 }], { duration: 500, easing: 'ease-out', fill: 'forwards' }).onfinish = () => this.done(el));
      });
    },
    random() {
      if (this.heartAvailable() && Math.random() < this.heartChance()) return this.heart();
      if (Math.random() < 0.22) return Math.random() < 0.5 ? this.walkMap(pick(EXTRAS.filter((x) => x.walk))) : this.flySky(pick(EXTRAS.filter((x) => x.fly)));
      this.recent = this.recent || [];
      const pool = GUESTS.filter((g) => g.act !== 'chaser' && !this.recent.includes(g.id));
      const weighted = pool.flatMap((g) => g.act === 'pair' ? [g, g, g] : [g]);   // the chases are bigger scenes: a bit more often
      const g = pick(weighted.length ? weighted : GUESTS.filter((x) => x.act !== 'chaser'));
      this.recent = [g.id].concat(this.recent).slice(0, 3);                       // never one of the last 3 again
      return this.appear(g);
    },
    // each character comes its own way
    appear(g) {
      if (g.act === 'mario') return this.mario(g);
      if (g.act === 'astro') return this.astro(g);
      if (g.act === 'pair') return this.chasePair(g, byId(g.chaser));
      return this.walkMap(g);
    },

    // tap handling shared by every appearance
    bindTap(el, g, stop) {
      el.addEventListener('pointerdown', (e) => {
        e.stopPropagation(); e.preventDefault();
        if (el.dataset.tapped) return; el.dataset.tapped = 1;
        stop && stop();
        const x = e.clientX, y = e.clientY;
        // the narrator is still talking (an answer was just tapped): it stops where it is and waits
        // the narrator is talking and there is no new moon here: caught quietly (coin, no voice), so it never waits
        if (KQ.Voice.busy() && !(g.moon && !game.store.hasMoon(g.moon))) return this.cheerTap(el, g, x, y, true);
        if (KQ.Voice.busy()) {
          if (!g.svg && g.stand) { clearInterval(el._iv); el.querySelector('img').src = P(g.stand[0]); }
          el.classList.add('waiting'); KQ.Audio.play('pop');
          return this.afterVoice(() => { el.classList.remove('waiting'); this.cheerTap(el, g, x, y); });
        }
        this.cheerTap(el, g, x, y);
      });
    },
    // runs fn once the narrator has finished (never waits more than 10 s)
    afterVoice(fn) {
      const t0 = performance.now();
      const wait = () => (KQ.Voice.busy() && performance.now() - t0 < 5000 ? setTimeout(wait, 150) : fn());   // (never more than 5 s)
      setTimeout(wait, 150);
    },
    cheerTap(el, g, x, y, quiet) {
      {
        if (!g.svg) { clearInterval(el._iv); el._iv = animateFrames(el, g.cheer, 220); el.querySelector('img').src = P(g.cheer[0]); }
        el.classList.add('cheer');
        KQ.Audio.play('boing'); KQ.FX.burst(x, y, '#ffd23f', 26);
        const label = document.createElement('div'); label.className = 'guest-name'; label.textContent = g.name + '!';
        label.style.left = x + 'px'; label.style.top = (y - g.h) + 'px';
        document.getElementById('app').appendChild(label); setTimeout(() => label.remove(), 1600);
        const talk = quiet ? Promise.resolve() : g.sound && KQ.TALK && KQ.TALK.guests[g.sound] ? Guests.play(KQ.TALK.guests[g.sound]) : KQ.Voice.say(g.say ? { text: g.name + '!', say: g.say + '!' } : g.name + '!');
        KQ.Coins.earn(KQ.SHOP.earn.surprise, x, y);
        if (g.moon && !game.store.hasMoon(g.moon)) setTimeout(() => game.awardSecretAt(g.moon, x, y), 500);
        // it stays (cheering) until its line is over
        Promise.all([Promise.race([talk, new Promise((r) => setTimeout(r, 2600))]), new Promise((r) => setTimeout(r, 1300))]).then(() => this.leave(el)); // never lingers long
      }
    },
    leave(el) {
      el.animate([{ opacity: 1 }, { opacity: 0, transform: (getComputedStyle(el).transform === 'none' ? '' : getComputedStyle(el).transform) + ' translateY(-30px)' }], { duration: 400, fill: 'forwards' })
        .onfinish = () => { el.remove(); if (current === el) current = null; };
    },
    done(el, iv) { clearInterval(iv); clearInterval(el._iv); el.remove(); if (current === el) current = null; },

    // walks (or hops) across the bottom of the map; the lemmings come as a little line
    walkMap(g) {
      g = g || pick([...GUESTS, ...EXTRAS.filter((x) => x.walk)]);
      const z = KQ.Pets.zone(), ltr = Math.random() < 0.5, n = g.group || 1;
      const speed = g.fast ? 620 : g.speed || 120, dist = innerWidth + 160, dur = (dist / speed) * 1000;
      const lead = make(g, 'stand'); current = lead;
      const all = [lead];
      for (let i = 1; i < n; i++) all.push(make(g, 'stand'));
      all.forEach((el, i) => {
        el.style.top = (z.bottom - g.h - 4) + 'px';
        el.style.left = (ltr ? -80 - i * 46 : innerWidth + 20 + i * 46) + 'px';
        (el.querySelector('img') || el.querySelector('svg')).style.transform = (ltr !== !!g.faceLeft) ? '' : 'scaleX(-1)';
        clearInterval(el._iv); const iv = g.svg ? null : animateFrames(el, g.walk, g.fast ? 55 : 120);
        const a = el.animate([{ translate: '0 0' }, { translate: `${ltr ? dist : -dist}px 0` }], { duration: dur, easing: 'linear', fill: 'forwards', delay: i * 120 });
        a.onfinish = () => this.done(el, iv);
        this.bindTap(el, g, () => { a.pause(); clearInterval(iv); });
      });
      KQ.Audio.play(g.fast ? 'zoom' : 'pop');
    },

    // flies through the sky above the map
    flySky(g) {
      g = g || pick([...GUESTS, ...EXTRAS.filter((x) => x.fly)]);
      const z = KQ.Pets.zone(), ltr = Math.random() < 0.5;
      const el = make(g, 'fly'); current = el;
      el.classList.add('flying');
      el.style.top = (z.top + rand(8, Math.max(12, (z.bottom - z.top) * 0.3))) + 'px';
      el.style.left = (ltr ? -100 : innerWidth + 20) + 'px';
      (el.querySelector('img') || el.querySelector('svg')).style.transform = (ltr !== !!g.faceLeft) ? '' : 'scaleX(-1)';
      const dx = ltr ? innerWidth + 140 : -(innerWidth + 140);
      const a = el.animate([{ translate: '0 0', rotate: '0deg' }, { translate: `${dx * 0.5}px 30px`, rotate: ltr ? '8deg' : '-8deg', offset: 0.5 }, { translate: `${dx}px -10px`, rotate: '0deg' }],
        { duration: g.fast ? 2600 : 5200, easing: 'ease-in-out', fill: 'forwards' });
      a.onfinish = () => this.done(el);
      this.bindTap(el, g, () => a.pause());
      KQ.Audio.play('zoom');
    },

    // peeks out from behind one of the three answer cards
    peekCard(g) {
      g = g || pick(GUESTS.filter((x) => !x.group));
      const cards = [...document.querySelectorAll('#cards .card')];
      if (!cards.length) return this.walkMap(g);
      const card = pick(cards), r = card.getBoundingClientRect();
      // a window whose bottom edge is the card's top: the guest rises from behind the card
      const win = document.createElement('div'); win.className = 'peek-win';
      Object.assign(win.style, { left: (r.left + r.width * rand(0.15, 0.6)) + 'px', top: (r.top - g.h) + 'px', width: g.h * 1.3 + 'px', height: g.h + 'px' });
      document.getElementById('pets').appendChild(win);
      const el = make(g, 'stand', win); current = el;
      el.classList.add('peeking');
      const a = el.animate([{ translate: `0 ${g.h}px` }, { translate: '0 4px', offset: 0.2 }, { translate: '0 4px', offset: 0.8 }, { translate: `0 ${g.h}px` }], { duration: 3600, easing: 'ease-in-out', fill: 'forwards' });
      a.onfinish = () => { win.remove(); if (current === el) current = null; };
      this.bindTap(el, g, () => { a.pause(); setTimeout(() => win.remove(), 1800); });
      KQ.Audio.play('pop');
    },

    // a walking sprite element at (x, y = feet), facing right (dir 1) or left (-1)
    sprite(g, pose, x, feet, dir) {
      const el = make(g, pose); el.style.left = x + 'px'; el.style.top = (feet - g.h) + 'px';
      this.face(el, g, dir); return el;
    },
    face(el, g, dir) { const im = el.querySelector('img'); if (im) im.style.transform = ((dir > 0) !== !!g.faceLeft) ? '' : 'scaleX(-1)'; },
    frames(el, g, list, ms) { clearInterval(el._iv); el.querySelector('img').src = P(list[0]); el._iv = animateFrames(el, list, ms); },
    // walk off the screen at the nearer side
    walkOff(el, g, ms, pxPerMs) {
      const r = el.getBoundingClientRect(), dir = r.left + r.width / 2 < innerWidth / 2 ? -1 : 1;
      el.getAnimations().forEach((a) => { if (a.playState !== 'running') a.cancel(); });
      el.style.left = r.left + 'px'; el.style.top = r.top + 'px'; el.style.translate = '';
      this.face(el, g, dir); this.frames(el, g, g.walk, 100);
      const dist = dir > 0 ? innerWidth - r.left + 40 : -(r.right + 40);
      const a = el.animate([{ translate: '0 0' }, { translate: `${dist}px 0` }], { duration: ms || Math.abs(dist) / (pxPerMs || (g.speed || 120) / 1000), easing: 'linear', fill: 'forwards' });
      a.onfinish = () => this.done(el); return a;
    },

    /* Mario pops up from the bottom right under Tom's spaceship, jumps straight up with his fist up and
       bumps it (the ship spins round), then runs off. */
    mario(g) {
      const ship = game.map && game.map.ship && game.map.ship.querySelector('.ship-svg');
      const sr = ship && ship.getBoundingClientRect(), z = KQ.Pets.zone();
      if (!sr || !sr.width || sr.top < z.top || sr.bottom > z.bottom - g.h * 0.6) return this.walkMap(g);
      const feet = z.bottom - 4, x = sr.left + sr.width / 2 - g.h * 0.3;
      const el = this.sprite(g, 'stand', x, feet, Math.random() < 0.5 ? 1 : -1); current = el;
      let stopped = false; const anims = [];
      this.bindTap(el, g, () => { stopped = true; anims.forEach((a) => a.pause()); });
      // up from below the answers' edge
      const rise = el.animate([{ translate: `0 ${g.h}px`, opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 260, easing: 'ease-out', fill: 'forwards' });
      anims.push(rise); KQ.Audio.play('pop');
      rise.onfinish = () => {
        if (stopped) return;
        this.frames(el, g, g.jump || g.fly, 200); KQ.Audio.play('boing');
        const up = Math.max(16, feet - g.h - sr.bottom + 8);
        const jump = el.animate([{ translate: '0 0' }, { translate: `0 ${-up}px`, offset: 0.42, easing: 'ease-in' }, { translate: '0 0' }], { duration: 720, easing: 'ease-out', fill: 'forwards' });
        anims.push(jump);
        setTimeout(() => { // bonk! the ship spins round once
          if (stopped) return;
          KQ.Audio.play('pop'); KQ.FX.burst(sr.left + sr.width / 2, sr.bottom, '#ffd23f', 16);
          ship.animate([{ rotate: '0deg', scale: 1 }, { rotate: '200deg', scale: 1.08 }, { rotate: '360deg', scale: 1 }], { duration: 700, easing: 'ease-out' });
        }, 300);
        jump.onfinish = () => { if (!stopped) anims.push(this.walkOff(el, g, null, 0.3)); }; // and away he runs
      };
    },

    /* Astro Bot rides up the side of the screen on his controller ship. One tap knocks him off:
       he falls to the floor of the map, lies dazed for a moment (tap him now to catch him!),
       gets up and walks off at the nearer side (still catchable). */
    astro(g) {
      const left = Math.random() < 0.5, h = g.h * 1.9, z = KQ.Pets.zone();
      const ride = document.createElement('div'); ride.className = 'guest pixel astro-ride';
      ride.style.setProperty('--h', h + 'px');
      ride.innerHTML = `<img src="${P('astro-ship0')}" alt="" draggable="false">`;
      document.getElementById('pets').appendChild(ride); current = ride;
      ride.style.left = (left ? 12 : innerWidth - h * 1.6 - 12) + 'px'; ride.style.top = z.bottom + 'px';
      const fly = ride.animate([{ translate: '0 0' }, { translate: `0 ${-(z.bottom + h + 40)}px` }], { duration: 6000, easing: 'linear', fill: 'forwards' });
      fly.onfinish = () => this.done(ride);
      KQ.Audio.play('zoom');
      ride.addEventListener('pointerdown', (e) => {
        e.stopPropagation(); e.preventDefault();
        if (ride.dataset.tapped) return; ride.dataset.tapped = 1;
        const rr = ride.getBoundingClientRect();
        ride.querySelector('img').src = P('astro-pad0'); // the ship flies on without him
        KQ.Audio.play('boing'); KQ.FX.burst(e.clientX, e.clientY, '#38e1ff', 18);
        const feet = z.bottom - 4, top = Math.min(feet, rr.top + g.h);
        const el = this.sprite(g, 'hurt', rr.left + rr.width * 0.35, top, left ? 1 : -1); current = el;
        el.querySelector('img').src = P(g.hurt[1]);
        let caught = false, walk = null;
        this.bindTap(el, g, () => { caught = true; walk && walk.pause(); });
        const fall = Math.max(0, feet - top);
        el.animate([{ translate: '0 0', rotate: '0deg' }, { translate: `0 ${fall}px`, rotate: (left ? 1 : -1) * 360 + 'deg' }], { duration: 650, easing: 'cubic-bezier(.5,0,1,1)', fill: 'forwards' }).onfinish = (ev) => {
          ev.target.cancel(); el.style.top = (feet - g.h) + 'px';
          if (caught) return;
          KQ.Audio.play('pop');
          el.classList.add('dazed');
          this.frames(el, g, [g.hurt[2], g.hurt[3]], 320);                                 // dazed on the floor…
          setTimeout(() => { if (!caught) this.frames(el, g, [g.hurt[4], g.hurt[5]], 260); }, 1500); // …gets up…
          setTimeout(() => { if (!caught) { el.classList.remove('dazed'); walk = this.walkOff(el, g); } }, 2100); // …and walks off
        };
      });
    },

    /* A chase: the one running away (Jerry, the lemmings) and the one after it (Tom, Grizzy) cross
       the map 3 times in random directions, fast. Catch one and the other stops, looks, and walks off. */
    chasePair(g, c) {
      const z = KQ.Pets.zone(), n = g.group || 1, all = [];
      const runners = Array.from({ length: n }, () => make(g, 'walk'));
      const chaser = make(c, 'walk');
      runners.forEach((el) => all.push({ el, g })); all.push({ el: chaser, g: c });
      current = chaser;
      all.forEach(({ el, g: gg }) => { el.style.left = '0px'; el.style.top = '0px'; el.style.visibility = 'hidden'; clearInterval(el._iv); el._iv = animateFrames(el, gg.walk, 70); });
      let caught = false, k = 0;
      const pass = () => {
        if (caught || k++ >= 3) { all.forEach(({ el }) => { if (!el.classList.contains('cheer')) this.done(el); }); return; } // after a catch: no more runs
        // a random way across: left→right, right→left, top→bottom or bottom→top
        // always across the map area where they can be touched: side to side, straight or slanting up/down
        const m = 90, lo = z.top + c.h + 6, hi = z.bottom - 4, ltr = k % 2 ? Math.random() < 0.5 : Math.random() < 0.5;
        const y0 = rand(lo, Math.max(lo, hi)), y1 = Math.random() < 0.6 ? rand(lo, Math.max(lo, hi)) : y0;
        const [p0, p1] = ltr ? [[-m, y0], [innerWidth + m, y1]] : [[innerWidth + m, y0], [-m, y1]];
        const dirX = ltr ? 1 : -1;
        const dur = (Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / 0.385);   // a bit slower
        all.forEach(({ el, g: gg }, i) => {
          const lag = i === all.length - 1 ? 420 : i * 95;     // the runners close together, the chaser just behind               // the chaser is just behind
          el.style.visibility = ''; this.face(el, gg, dirX);
          el.style.left = p0[0] + 'px'; el.style.top = (p0[1] - gg.h) + 'px';
          const a = el.animate([{ translate: '0 0' }, { translate: `${p1[0] - p0[0]}px ${p1[1] - p0[1]}px` }], { duration: dur, delay: lag, easing: 'linear', fill: 'both' });
          el._a = a;
          if (i === all.length - 1) a.onfinish = () => pass();
        });
        KQ.Audio.play('zoom');
      };
      all.forEach(({ el, g: gg }) => this.bindTap(el, gg, () => {
        if (caught) return; caught = true;
        // the others keep running off the screen (this is the last run), and can't be caught any more
        all.forEach((o) => {
          if (o.el === el) { o.el._a && o.el._a.pause(); return; }
          o.el.dataset.tapped = 1;
          if (o.el._a) o.el._a.onfinish = () => this.done(o.el);   // gone once off the screen
        });
      }, true));
      pass();
    },
    // coin, name and (first time) the character's moon
    reward(g, x, y) {
      const quiet = KQ.Voice.busy() && !(g.moon && !game.store.hasMoon(g.moon));   // talking and no new moon: no voice, no waiting
      if (KQ.Voice.busy() && !quiet) return this.afterVoice(() => this.reward(g, x, y));   // a new moon: after the narrator's line
      const label = document.createElement('div'); label.className = 'guest-name'; label.textContent = g.name + '!';
      label.style.left = x + 'px'; label.style.top = (y - g.h) + 'px';
      document.getElementById('app').appendChild(label); setTimeout(() => label.remove(), 1600);
      if (!quiet) KQ.Voice.say(g.name + '!');
      KQ.Coins.earn(KQ.SHOP.earn.surprise, x, y);
      if (g.moon && !game.store.hasMoon(g.moon)) setTimeout(() => game.awardSecretAt(g.moon, x, y), 500);
    },

    // during a space journey a guest zooms past the ship
    spaceFly(root, g) {
      g = g || pick(GUESTS);
      const el = make(g, 'fly', root); el.classList.add('flying', 'in-space');
      el.style.setProperty('--h', g.h * 1.4 + 'px');
      el.style.top = rand(12, 55) + '%'; el.style.left = '-140px';
      const a = el.animate([{ translate: '0 0', rotate: '-6deg' }, { translate: `${innerWidth * 0.5}px -40px`, rotate: '6deg', offset: 0.5 }, { translate: `${innerWidth + 280}px 10px`, rotate: '-4deg' }],
        { duration: 4200, easing: 'ease-in-out', fill: 'forwards' });
      a.onfinish = () => el.remove();
      this.bindTap(el, g, () => a.pause());
    },
  };
  window.KQ = window.KQ || {};
  window.KQ.Guests = Guests;
})();
