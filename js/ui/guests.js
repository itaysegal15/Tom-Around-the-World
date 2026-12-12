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
  const GUESTS = [
    { id: 'mario', face: [0.5, 0.3, 0.6, 0.556], faceFrame: 'mario-cheer0', name: 'מריו', moon: 's-mario', h: 62, pixel: true, faceLeft: true, stand: ['mario-walk1'], walk: seq('mario-walk', 4), fly: seq('mario-fly', 4), cheer: ['mario-cheer0', 'mario-walk1'] },
    { id: 'astro', face: [0.55, 0.22, 0.42, 0.652], name: 'אסטרו בוט', moon: 's-astro', h: 70, hop: true, stand: ['astro-big'], walk: ['astro-big'], fly: ['astro-big'], cheer: ['astro-big'] }, // the sharp big picture; it bounces along
    { id: 'sonic', face: [0.55, 0.3, 0.6, 0.703], name: 'סוניק', moon: 's-sonic', h: 54, pixel: true, stand: ['sonic-stand0'], walk: seq('sonic-walk', 4), fly: seq('sonic-fly', 4), cheer: ['sonic-cheer0'], fast: true },
    { id: 'chase', face: [0.66, 0.3, 0.62, 0.925], name: 'צ׳ייס', moon: 's-chase', h: 54, pixel: true, stand: ['chase-stand0'], walk: seq('chase-walk', 4), fly: seq('chase-fly', 2), cheer: ['chase-cheer0', 'chase-stand0'] },
    { id: 'rizzy', face: [0.5, 0.2, 0.45, 0.452], name: 'גריזי', moon: 's-rizzy', h: 76, pixel: true, stand: ['bear-walk0'], walk: seq('bear-walk', 4), fly: seq('bear-walk', 4), cheer: seq('bear-walk', 4) },
    { id: 'lemming', face: [0.5, 0.45, 0.95, 0.75], name: 'הלמינגס', moon: 's-lemming', h: 38, pixel: true, stand: ['lemming-walk0'], walk: seq('lemming-walk', 4), fly: seq('lemming-walk', 4), cheer: seq('lemming-walk', 4), group: 3 },
  ];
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
    { id: 'guitar', name: 'מוזיקאי', h: 90, walk: true, sound: 'g-guitar', svg: `<svg viewBox="0 0 100 150"><g ${O}>
        <path class="leg l" d="M42 100 38 140h-8" stroke="#2f4ea8" stroke-width="9" fill="none"/><path class="leg r" d="M56 100 60 140h8" stroke="#2f4ea8" stroke-width="9" fill="none"/>
        <rect x="32" y="50" width="34" height="54" rx="12" fill="#ff5f6b"/>
        <circle cx="49" cy="32" r="17" fill="#f1c7a0"/><path d="M32 28q0-18 17-18t17 16q-8-6-17-4t-17 6z" fill="#5a3a1a"/>
        <circle cx="55" cy="32" r="2.2" fill="#1b2466"/><path d="M50 40q5 4 10 0" fill="none"/>
        <g class="guitar"><path d="M50 74 92 52" stroke="#8a5a2a" stroke-width="5"/><ellipse cx="44" cy="80" rx="15" ry="12" fill="#e89a3a" transform="rotate(-28 44 80)"/><circle cx="46" cy="78" r="4" fill="#5a3a1a"/></g>
        <path class="arm strum" d="M60 58 50 80" stroke="#f1c7a0" stroke-width="7"/></g></svg>` },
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
      if (this.audio) { try { this.audio.pause(); } catch (e) {} }
      const a = this.audio = new Audio(src);
      return new Promise((res) => {
        const end = () => { KQ.Audio.duck(false); res(); };
        KQ.Audio.duck(true); a.onended = a.onerror = end;
        a.play().catch(end);
        setTimeout(res, 9000);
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
        const talk = KQ.TALK && KQ.TALK.guests['g-heart'] ? this.play(KQ.TALK.guests['g-heart']) : KQ.Voice.say('לב נוסף!');
        el.animate([{ scale: 1 }, { scale: 1.5 }], { duration: 300, fill: 'forwards' });
        talk.then(() => el.animate([{ scale: 1.5, opacity: 1 }, { scale: 2.2, opacity: 0 }], { duration: 500, easing: 'ease-out', fill: 'forwards' }).onfinish = () => this.done(el));
      });
    },
    random() {
      if (this.heartAvailable() && Math.random() < 0.45) return this.heart();
      const r = Math.random();
      if (r < 0.35 && game.mode !== 'free' && game.state === 'asking') return this.peekCard();
      if (r < 0.7) return this.walkMap();
      return this.flySky();
    },

    // tap handling shared by every appearance
    bindTap(el, g, stop) {
      el.addEventListener('pointerdown', (e) => {
        e.stopPropagation(); e.preventDefault();
        if (el.dataset.tapped) return; el.dataset.tapped = 1;
        stop && stop();
        const x = e.clientX, y = e.clientY;
        if (!g.svg) { clearInterval(el._iv); el._iv = animateFrames(el, g.cheer, 220); el.querySelector('img').src = P(g.cheer[0]); }
        el.classList.add('cheer');
        KQ.Audio.play('boing'); KQ.FX.burst(x, y, '#ffd23f', 26);
        const label = document.createElement('div'); label.className = 'guest-name'; label.textContent = g.name + '!';
        label.style.left = x + 'px'; label.style.top = (y - g.h) + 'px';
        document.getElementById('app').appendChild(label); setTimeout(() => label.remove(), 1600);
        const talk = g.sound && KQ.TALK && KQ.TALK.guests[g.sound] ? Guests.play(KQ.TALK.guests[g.sound]) : KQ.Voice.say(g.say ? { text: g.name + '!', say: g.say + '!' } : g.name + '!');
        KQ.Coins.earn(KQ.SHOP.earn.surprise, x, y);
        if (g.moon && !game.store.hasMoon(g.moon)) setTimeout(() => game.awardSecretAt(g.moon, x, y), 500);
        // it stays (cheering) until its line is over
        Promise.all([Promise.race([talk, new Promise((r) => setTimeout(r, 2600))]), new Promise((r) => setTimeout(r, 1300))]).then(() => this.leave(el)); // never lingers long
      });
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
      const speed = g.fast ? 260 : 90, dist = innerWidth + 160, dur = (dist / speed) * 1000;
      const lead = make(g, 'stand'); current = lead;
      const all = [lead];
      for (let i = 1; i < n; i++) all.push(make(g, 'stand'));
      all.forEach((el, i) => {
        el.style.top = (z.bottom - g.h - 4) + 'px';
        el.style.left = (ltr ? -80 - i * 46 : innerWidth + 20 + i * 46) + 'px';
        (el.querySelector('img') || el.querySelector('svg')).style.transform = (ltr !== !!g.faceLeft) ? '' : 'scaleX(-1)';
        clearInterval(el._iv); const iv = g.svg ? null : animateFrames(el, g.walk, g.fast ? 90 : 150);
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
