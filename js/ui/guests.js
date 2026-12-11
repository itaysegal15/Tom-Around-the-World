/* Surprise guests: Tom's favourite characters (sprites he chose, in assets/chars) now and then
   walk across the map, fly through the sky or space, or peek out from behind an answer card.
   Tapping one: it cheers, says hello, gives a coin – and the first time, its secret moon. */
(function () {
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const P = (n) => 'assets/chars/' + n + '.webp';
  let game, timer = 0, next = rand(25, 50), last = 0, current = null;

  // h = height on screen (px); pixel = crisp pixel art; walk = frames; fly = pose for flying
  const GUESTS = [
    { id: 'mario', name: 'מריו', moon: 's-mario', h: 62, pixel: true, stand: 'mario-stand', walk: ['mario-walk1', 'mario-walk2'], fly: 'mario-fly', cheer: 'mario-cheer', jump: 'mario-jump' },
    { id: 'astro', name: 'אסטרו', moon: 's-astro', h: 86, stand: 'astro-big', walk: ['astro-big'], fly: 'astro-big', cheer: 'astro-big', hover: true },
    { id: 'sonic', name: 'סוניק', moon: 's-sonic', h: 54, pixel: true, stand: 'sonic-stand', walk: ['sonic-walk1', 'sonic-walk2'], fly: 'sonic-ball', cheer: 'sonic-cheer', fast: true },
    { id: 'chase', name: 'צ׳ייס', moon: 's-chase', h: 54, pixel: true, stand: 'chase-stand', walk: ['chase-walk1', 'chase-walk2'], fly: 'chase-walk2', cheer: 'chase-cheer', sit: 'chase-sit' },
    { id: 'rizzy', name: 'ריזי', moon: 's-rizzy', h: 76, pixel: true, stand: 'bear', walk: ['bear'], fly: 'bear', cheer: 'bear', hop: true },
    { id: 'lemming', name: 'הלמינגס', moon: 's-lemming', h: 38, pixel: true, stand: 'lemming', walk: ['lemming'], fly: 'lemming', cheer: 'lemming', hop: true, group: 3 },
  ];

  function make(g, pose, parent) {
    const el = document.createElement('div');
    el.className = 'guest' + (g.pixel ? ' pixel' : '') + (g.hover ? ' hover' : '') + (g.hop ? ' hop' : '');
    el.style.setProperty('--h', g.h + 'px');
    el.innerHTML = `<img src="${P(g[pose] || g.stand)}" alt="" draggable="false">`;
    (parent || document.getElementById('pets')).appendChild(el);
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
    init(g) {
      game = g; last = performance.now();
      setInterval(() => this.tick(), 1000);
    },
    tick() {
      const now = performance.now(), dt = Math.min(2, (now - last) / 1000); last = now;
      if (current || !KQ.Pets.isActive()) return;
      timer += dt;
      if (timer < next) return;
      timer = 0; next = rand(35, 80);
      this.random();
    },
    random() {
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
        const img = el.querySelector('img'); img.src = P(g.cheer || g.stand);
        el.classList.add('cheer');
        KQ.Audio.play('boing'); KQ.FX.burst(x, y, '#ffd23f', 26);
        const label = document.createElement('div'); label.className = 'guest-name'; label.textContent = g.name + '!';
        label.style.left = x + 'px'; label.style.top = (y - g.h) + 'px';
        document.getElementById('app').appendChild(label); setTimeout(() => label.remove(), 1600);
        KQ.Voice.say(g.name + '!');
        KQ.Coins.earn(KQ.SHOP.earn.surprise, x, y);
        if (!game.store.hasMoon(g.moon)) setTimeout(() => game.awardSecretAt(g.moon, x, y), 500);
        setTimeout(() => this.leave(el), 1300);
      });
    },
    leave(el) {
      el.animate([{ opacity: 1 }, { opacity: 0, transform: (getComputedStyle(el).transform === 'none' ? '' : getComputedStyle(el).transform) + ' translateY(-30px)' }], { duration: 400, fill: 'forwards' })
        .onfinish = () => { el.remove(); if (current === el) current = null; };
    },
    done(el, iv) { clearInterval(iv); el.remove(); if (current === el) current = null; },

    // walks (or hops) across the bottom of the map; the lemmings come as a little line
    walkMap(g) {
      g = g || pick(GUESTS);
      const z = KQ.Pets.zone(), ltr = Math.random() < 0.5, n = g.group || 1;
      const speed = g.fast ? 260 : 90, dist = innerWidth + 160, dur = (dist / speed) * 1000;
      const lead = make(g, 'stand'); current = lead;
      const all = [lead];
      for (let i = 1; i < n; i++) all.push(make(g, 'stand'));
      all.forEach((el, i) => {
        el.style.top = (z.bottom - g.h - 4) + 'px';
        el.style.left = (ltr ? -80 - i * 46 : innerWidth + 20 + i * 46) + 'px';
        el.querySelector('img').style.transform = ltr ? '' : 'scaleX(-1)';
        const iv = animateFrames(el, g.walk, g.fast ? 90 : 170);
        const a = el.animate([{ translate: '0 0' }, { translate: `${ltr ? dist : -dist}px 0` }], { duration: dur, easing: 'linear', fill: 'forwards', delay: i * 120 });
        a.onfinish = () => this.done(el, iv);
        this.bindTap(el, g, () => { a.pause(); clearInterval(iv); });
      });
      KQ.Audio.play(g.fast ? 'zoom' : 'pop');
    },

    // flies through the sky above the map
    flySky(g) {
      g = g || pick(GUESTS);
      const z = KQ.Pets.zone(), ltr = Math.random() < 0.5;
      const el = make(g, 'fly'); current = el;
      el.classList.add('flying');
      el.style.top = (z.top + rand(8, Math.max(12, (z.bottom - z.top) * 0.3))) + 'px';
      el.style.left = (ltr ? -100 : innerWidth + 20) + 'px';
      el.querySelector('img').style.transform = ltr ? '' : 'scaleX(-1)';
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
