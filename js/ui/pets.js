/* Tom's real pets (Gefen, Kirby, Dixie): surprise encounters during play, tap reactions,
   secret pet moons, and helpers shared with the crew room. Encounters only use the map area
   between the HUD and the answer bar, so they never cover answer cards or buttons. */
(function () {
  const $ = (id) => document.getElementById(id);
  const CFG = () => window.KOBI_CONFIG;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const src = (name) => `assets/pets/${name}.webp`;
  let game = null, layer = null, current = null, activeSec = 0, nextAt = 60, lastTick = 0;

  const Pets = {
    list() { return CFG().pets || []; },
    byId(id) { return this.list().find((p) => p.id === id); },

    init(g) {
      game = g;
      layer = $('pets');
      this.preload();
      nextAt = this.nextDelay() * 0.5; // the first visit comes a bit sooner
      lastTick = performance.now();
      setInterval(() => this.tick(), 1000);
    },

    // Preload every pose so nothing flickers when a pet appears.
    preload() {
      const names = new Set();
      this.list().forEach((p) => Object.values(p.poses).forEach((v) => [].concat(v).forEach((n) => names.add(n))));
      ['moon-gefen', 'moon-kirby', 'moon-dixie', 'moon-roko', 'moon-friends'].forEach((n) => names.add(n));
      this.cache = [...names].map((n) => { const i = new Image(); i.src = src(n); return i; });
    },
    nextDelay() { const [a, b] = CFG().petEncounterEvery || [30, 90]; return rand(a, b); },

    // counts only active gameplay seconds: a run is on screen, nothing paused or covering it
    // may a new surprise (pet, guest, egg) appear now? only one at a time, never while the narrator talks
    canSpawn() {
      if (!this.isActive() || KQ.Voice.busy()) return false;
      return !document.querySelector('#pets .guest, #pets .pet, #pets .peek-win, #chars .char, .ufo, .shooting, .mystery-moon, .peek-alien, .moon-show');
    },
    isActive() {
      if (!game || document.hidden) return false;
      if (game.mode === 'free') return !$('free').hidden && !document.querySelector('#menu.on, #crew.on, #settings.on, #confirm.on, #reveal.on, #solar.on');
      if (!game.run) return false;
      if (!['asking', 'flying', 'busy'].includes(game.state)) return false;
      return !document.querySelector('#space.on, #pause.on, #reveal.on, #gameover.on, #settings.on, #menu.on, #crew.on, #solar.on, #collection.on');
    },
    tick() {
      const now = performance.now(), dt = Math.min(2, (now - lastTick) / 1000);
      lastTick = now;
      if (!this.isActive() || current) return;
      activeSec += dt;
      if (activeSec < nextAt || !this.canSpawn()) return;
      if (document.querySelector('#chars .char')) return; // never overlap another surprise
      activeSec = 0; nextAt = this.nextDelay();
      this.encounter();
    },

    // ---------------------------------------------------------------- encounters
    encounter(petId, behavior) {
      if (current) return;
      const pet = petId ? this.byId(petId) : pick(this.list());
      if (!pet) return;
      let ways = ['walk', 'peekEdge', 'behindShip', 'corner', 'nap']; // never from the top: the HUD would hide them
      if (game.mode === 'free') {
        ways = ['walk', 'peekEdge', 'corner', 'behindShip'];
        if (game.map.mode === 'globe' && game.map.R() < Math.min(innerWidth, innerHeight) * 0.62) ways.push('behindGlobe', 'behindGlobe');
        if (KQ.Free.current() && game.map.countryScreen(KQ.Free.current())[2]) ways.push('nearCountry', 'nearCountry');
        if (KQ.Free.landmarks().length) ways.push('behindLandmark', 'behindLandmark');
      }
      const b = behavior || pick(ways);
      this[b](pet);
    },

    zone() { // the free map area (screen px)
      if (game && game.mode === 'free') return { top: 70, bottom: innerHeight - 6, w: innerWidth, h: innerHeight };
      const hud = $('hud').getBoundingClientRect(), bar = $('bar').getBoundingClientRect();
      return { top: hud.bottom, bottom: bar.top, w: innerWidth, h: innerHeight };
    },

    // creates a tappable pet element; returns {el, img}
    make(pet, pose, parent, cls) {
      const el = document.createElement('div');
      el.className = 'pet ' + (cls || '');
      el.innerHTML = `<div class="pet-body"><img src="${src([].concat(pet.poses[pose])[0])}" alt="" draggable="false"></div>`;
      el.dataset.pose = pose; el.dataset.pet = pet.id;
      (parent || layer).appendChild(el);
      const st = { el, img: el.querySelector('img'), pet, pose, tapped: false, timers: [], anims: [] };
      el.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); this.tap(st, e.clientX, e.clientY); });
      return st;
    },
    finish(st, delay = 0) {
      st.timers.push(setTimeout(() => {
        // fade only (keep wherever the pet's own animation left it, so it never jumps back into view)
        const a = st.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'forwards' });
        a.onfinish = () => { st.el.remove(); if (current === st) current = null; st.timers.forEach(clearTimeout); clearInterval(st.walkTimer); };
      }, delay));
    },
    run(st, keyframes, opts, onDone) {
      const a = st.el.animate(keyframes, Object.assign({ fill: 'forwards' }, opts));
      st.anims.push(a);
      a.onfinish = () => { if (!st.tapped) onDone ? onDone() : this.finish(st); };
      return a;
    },
    frames(st, list, ms = 150) {
      let i = 0;
      st.walkTimer = setInterval(() => { st.img.src = src(list[++i % list.length]); }, ms);
    },

    // 1. walks along the top edge of the answer bar
    walk(pet) {
      const z = this.zone(), h = Math.max(64, Math.min(96, (z.bottom - z.top) * 0.42));
      const st = current = this.make(pet, 'walk', layer, 'walking');
      st.el.style.height = h + 'px'; st.el.style.top = (z.bottom - h + 6) + 'px';
      const ltr = Math.random() < 0.5, w = h * 1.35;
      st.el.style.left = '0px';
      if (!ltr) st.img.style.transform = 'scaleX(-1)';
      this.frames(st, pet.poses.walk);
      const x0 = ltr ? -w - 20 : z.w + 20, x1 = ltr ? z.w + 20 : -w - 20;
      this.run(st, [{ transform: `translateX(${x0}px)` }, { transform: `translateX(${x1}px)` }], { duration: 3200, easing: 'linear' });
    },
    // 2. peeks in from the left or right screen edge
    peekEdge(pet) { // looks round the left or right edge of the screen
      const z = this.zone(), h = 96, left = Math.random() < 0.5;
      const st = current = this.make(pet, 'side', layer, 'edge');
      st.el.style.height = h + 'px';
      st.el.style.top = (z.top + (z.bottom - z.top) * rand(0.3, 0.6)) + 'px';
      st.el.style.left = left ? '0px' : 'auto'; st.el.style.right = left ? 'auto' : '0px';
      if (left) st.img.style.transform = 'scaleX(-1)'; // the picture peeks round a wall on its right
      const out = left ? -h * 1.2 : h * 1.2;
      this.run(st, [
        { transform: `translateX(${out}px)` },
        { transform: 'translateX(0)', offset: 0.22 },
        { transform: 'translateX(0)', offset: 0.78 },
        { transform: `translateX(${out}px)` },
      ], { duration: 2800, easing: 'ease-in-out' });
    },
    // 3. peeks out from behind the parked spaceship
    behindShip(pet) {
      const map = game.map;
      if (!map.parked) return this.corner(pet);
      const [x, y] = map.shipScreenPos(), h = 70;
      const st = current = this.make(pet, 'peek', $('overlay'), 'behind-ship');
      $('overlay').insertBefore(st.el, map.ship); // the ship is drawn on top
      st.el.style.height = h + 'px'; st.el.style.left = (x - h * 0.6) + 'px'; st.el.style.top = (y - h * 0.5) + 'px';
      this.run(st, [
        { transform: 'translateY(10px)', opacity: 0 },
        { transform: 'translateY(-38px)', opacity: 1, offset: 0.25 },
        { transform: 'translateY(-38px) rotate(-6deg)', offset: 0.5 },
        { transform: 'translateY(-38px) rotate(6deg)', offset: 0.75 },
        { transform: 'translateY(10px)', opacity: 0 },
      ], { duration: 2800, easing: 'ease-in-out' });
    },
    // 4. sits in a corner of the map, then vanishes
    corner(pet) {
      const z = this.zone(), h = Math.max(70, Math.min(104, (z.bottom - z.top) * 0.5));
      const st = current = this.make(pet, 'sit', layer, 'corner');
      const right = Math.random() < 0.5;
      st.el.style.height = h + 'px'; st.el.style.top = (z.top + (z.bottom - z.top - h) * 0.55) + 'px';
      st.el.style[right ? 'right' : 'left'] = '18px';
      this.run(st, [
        { transform: 'scale(0) rotate(-20deg)' }, { transform: 'scale(1.15) rotate(5deg)', offset: 0.12 },
        { transform: 'scale(1) rotate(0)', offset: 0.2 }, { transform: 'scale(1)', offset: 0.85 }, { transform: 'scale(0)' },
      ], { duration: 2800, easing: 'ease-out' });
    },
    // 5. naps on the edge of the answer bar
    nap(pet) {
      const z = this.zone(), h = 58;
      const st = current = this.make(pet, 'nap', layer, 'napping');
      st.el.style.height = h + 'px'; st.el.style.top = (z.bottom - h + 8) + 'px'; st.el.style.left = '14px';
      st.el.insertAdjacentHTML('beforeend', '<span class="zzz">z<b>z</b><i>z</i></span>');
      this.run(st, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none', offset: 0.15 }, { opacity: 1, offset: 0.85 }, { opacity: 0, transform: 'translateY(16px)' }], { duration: 3000 });
    },
    // 6. looks down at Tom from behind the progress bar at the top
    behindUI(pet) {
      const pr = $('progress').getBoundingClientRect(), h = 66;
      const st = current = this.make(pet, 'peek', layer, 'behind-ui');
      st.el.style.height = h + 'px';
      st.el.style.left = (pr.left + pr.width * rand(0.25, 0.65)) + 'px';
      st.el.style.top = (pr.bottom - h - 4) + 'px';
      this.run(st, [
        { transform: 'rotate(180deg) translateY(30px)' }, { transform: 'rotate(180deg) translateY(-34px)', offset: 0.25 },
        { transform: 'rotate(180deg) translateY(-34px)', offset: 0.8 }, { transform: 'rotate(180deg) translateY(30px)' },
      ], { duration: 2800, easing: 'ease-in-out' });
    },
    // 8. (free travel) pops up from behind the round edge of the globe
    behindGlobe(pet) {
      const m = game.map, R = m.R(), ang = (Math.random() < 0.5 ? rand(150, 205) : rand(-25, 30)) * Math.PI / 180, h = 78;
      const x = m.vp.cx + Math.cos(ang) * R, y = m.vp.cy + Math.sin(ang) * R;
      const st = current = this.make(pet, 'peek', layer, 'behind-globe');
      st.el.style.height = h + 'px'; st.el.style.left = x + 'px'; st.el.style.top = y + 'px';
      const rot = ang * 180 / Math.PI + 90;
      st.el.style.transformOrigin = '0 0';
      this.run(st, [
        { transform: `rotate(${rot}deg) translate(-50%, -55%)`, opacity: 0 }, { transform: `rotate(${rot}deg) translate(-50%, -96%)`, opacity: 1, offset: 0.25 },
        { transform: `rotate(${rot}deg) translate(-50%, -96%)`, opacity: 1, offset: 0.78 }, { transform: `rotate(${rot}deg) translate(-50%, -55%)`, opacity: 0 },
      ], { duration: 2800, easing: 'ease-in-out' });
    },
    // 9. (free travel) sits next to the country Tom is visiting
    nearCountry(pet) {
      const [x, y] = game.map.countryScreen(KQ.Free.current()), h = 74;
      const st = current = this.make(pet, 'sit', layer, 'near-country');
      st.el.style.height = h + 'px'; st.el.style.left = (x - 90) + 'px'; st.el.style.top = (y - h + 20) + 'px';
      this.run(st, [{ transform: 'translateY(30px) scale(.3)', opacity: 0 }, { transform: 'none', opacity: 1, offset: 0.18 }, { transform: 'rotate(-5deg)', offset: 0.5 }, { transform: 'none', opacity: 1, offset: 0.82 }, { transform: 'translateY(20px) scale(.4)', opacity: 0 }], { duration: 2900, easing: 'ease-in-out' });
    },
    // 10. (free travel) hides behind a landmark and peeks out
    behindLandmark(pet) {
      const lm = KQ.Free.landmarks()[0]; if (!lm) return this.corner(pet);
      const r = lm.getBoundingClientRect(), h = Math.max(50, r.height * 0.55);
      const st = current = this.make(pet, 'peek', $('overlay'), 'behind-landmark');
      $('overlay').insertBefore(st.el, lm);
      st.el.style.height = h + 'px'; st.el.style.left = (r.left + r.width * 0.5 - h * 0.6) + 'px'; st.el.style.top = (r.top + r.height - h) + 'px';
      this.run(st, [{ transform: 'translateX(0)' }, { transform: `translateX(${r.width * 0.55}px) rotate(8deg)`, offset: 0.25 }, { transform: `translateX(${r.width * 0.55}px) rotate(-4deg)`, offset: 0.78 }, { transform: 'translateX(0)' }], { duration: 2800, easing: 'ease-in-out' });
    },
    // 7. appears from behind the planet during a space journey (called by space.js)
    behindPlanet(spaceRoot, planetEl) {
      const pet = pick(this.list());
      const r = planetEl.getBoundingClientRect(), h = Math.min(110, r.height * 0.35);
      const st = this.make(pet, 'peek', spaceRoot, 'behind-planet');
      spaceRoot.insertBefore(st.el, planetEl);
      st.el.style.height = h + 'px';
      st.el.style.left = (r.left + r.width * 0.62) + 'px'; st.el.style.top = (r.top + r.height * 0.18) + 'px';
      this.run(st, [
        { transform: 'translate(0, 30px) rotate(20deg)', opacity: 0 }, { transform: 'translate(20px, -60px) rotate(20deg)', opacity: 1, offset: 0.25 },
        { transform: 'translate(20px, -60px) rotate(12deg)', offset: 0.75 }, { transform: 'translate(-30px, 40px) rotate(-30deg)', opacity: 0 },
      ], { duration: 2600, easing: 'ease-in-out' });
    },

    // ---------------------------------------------------------------- taps
    tap(st, x, y) {
      if (st.tapped) return;
      st.tapped = true;
      KQ.Coins.earn(KQ.SHOP.earn.surprise, x, y);
      st.anims.forEach((a) => a.pause());           // the pet stops right where it is
      clearInterval(st.walkTimer);
      this.react(st.el, st.img, st.pet, st.pose, x, y);
      const firstTime = !game.store.data.crew[st.pet.id];
      game.store.data.petTaps[st.pet.id] = (game.store.data.petTaps[st.pet.id] || 0) + 1;
      game.store.save();
      if (firstTime) this.discover(st.pet, x, y);
      st.timers.push(setTimeout(() => this.finish(st), 1500));
    },

    // reaction depends on the pose: sleeping pets wake up, peeking pets pop out, walking pets jump
    react(el, img, pet, pose, x, y, silent) {
      const A = KQ.Audio, mirrored = img.style.transform.includes('-1');
      const flip = mirrored ? ' scaleX(-1)' : '';
      const body = el.querySelector('.pet-body');
      const zzz = el.querySelector('.zzz'); if (zzz) zzz.remove();
      if (pose === 'nap') {
        img.style.transform = flip;
        body.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(0)' }], { duration: 300 });
        setTimeout(() => { img.src = src(pet.poses.sit); body.animate([{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(-26px) scale(1.15)' }, { transform: 'translateY(0) scale(1)' }], { duration: 500, easing: 'ease-out' }); }, 320);
        if (pet.kind === 'cat') { A.play('purr'); setTimeout(() => A.play('meow'), 500); } else { setTimeout(() => A.play('bark'), 300); }
      } else if (pose === 'peek') {
        img.src = src(pet.poses.happy);
        body.animate([{ transform: 'translateY(0) scale(.8)' }, { transform: 'translateY(-30px) scale(1.2)' }, { transform: 'translateY(-10px) scale(1)' }], { duration: 520, easing: 'cubic-bezier(.3,1.6,.5,1)', fill: 'forwards' });
        A.play(pet.sound);
      } else {
        img.src = src(pet.poses.happy);
        body.animate([{ transform: 'translateY(0) rotate(0)' }, { transform: 'translateY(-28px) rotate(-10deg)' }, { transform: 'translateY(0) rotate(8deg)' }, { transform: 'translateY(-10px) rotate(0)' }, { transform: 'translateY(0)' }], { duration: 700, easing: 'ease-out' });
        A.play(pet.sound);
        if (pet.kind === 'cat') setTimeout(() => A.play('purr'), 600);
      }
      KQ.FX.love(x, y - 20, pet.particle || 'heart', 14);
      if (!silent) setTimeout(() => KQ.Voice.say(pet.name + '!'), 250);
    },

    // first tap: the pet joins the crew and gives its secret moon; all three -> golden moon
    discover(pet, x, y) {
      const store = game.store;
      store.data.crew[pet.id] = Date.now();
      store.save();
      const moon = CFG().secretMoons.find((m) => m.id === pet.moon);
      const give = (m, x0, y0, delay) => setTimeout(() => {
        if (!m || store.hasMoon(m.id)) return;
        store.addMoon(m.id);
        if (game.run) game.run.moons.push(m);
        KQ.Screens.discover(m, x0, y0, () => game.refreshHud());
      }, delay);
      give(moon, x, y, 700);
      if (this.list().every((p) => store.data.crew[p.id])) {
        give(CFG().secretMoons.find((m) => m.id === 's-friends'), innerWidth / 2, innerHeight * 0.55, 3300);
      }
    },
    src,
  };

  window.KQ = window.KQ || {};
  window.KQ.Pets = Pets;
})();
