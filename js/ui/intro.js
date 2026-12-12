/* The opening screen: Tom's big spaceship flies in with a somersault and confetti, the title grows in,
   "ברוכים הבאים לתום מסביב לעולם!", and a Start button. Start -> choose one of 3 saves (or make a new
   one with a name and a colour) -> the games menu. Settings has a button that comes back to the saves. */
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const COLORS = ['#ff5a5a', '#ff9b42', '#ffd23f', '#3ddc84', '#38a8ff', '#a77bff', '#ff6fb5'];
  const WELCOME = 'ברוכים הבאים לתום מסביב לעולם!';
  let game, el, timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const canSound = () => !navigator.userActivation || navigator.userActivation.hasBeenActive;

  const Intro = {
    init(g) { game = g; el = $('intro'); },
    // full show: the ship, the title, the welcome. opts.slots: straight to the saves (from the settings)
    open(opts = {}) {
      timers.forEach(clearTimeout); timers = [];
      const cfg = window.KOBI_CONFIG, shipSrc = cfg.player.homeImage ? KQ.ShipPaint.src('home') : null;
      el.innerHTML = `<div class="starfield"></div><div class="in-solar" id="in-solar"></div><div class="in-glow"></div>
        <div class="in-ship" id="in-ship">${shipSrc ? `<img src="${esc(shipSrc)}" alt="" draggable="false">` : KQ.Art.ship()}</div>
        <h1 class="in-title" id="in-title"><span>תום מסביב לעולם</span></h1>
        <button class="in-start" id="in-start">${KQ.Art.ICON.play}<span>התחל</span></button>
        <div class="in-slots" id="in-slots" hidden></div>`;
      KQ.Screens.show('intro');
      this.solar(!!opts.slots);
      if (opts.slots) { el.classList.add('done'); return this.slots(); }
      el.classList.remove('done', 'picking');
      const W = innerWidth, H = innerHeight, ship = $('in-ship'), D = 3000;   // D: the zoom to the Earth comes first
      // 1) the ship flies in from the left, does a somersault with confetti, and lands on its spot
      ship.animate([
        { transform: 'translate(-120vw, 10vh) rotate(-8deg) scale(.7)', opacity: 1 },
        { transform: 'translate(-35vw, -8vh) rotate(-10deg) scale(.85)', offset: 0.4 },
        { transform: 'translate(-12vw, -14vh) rotate(-370deg) scale(.95)', offset: 0.75 },
        { transform: 'translate(0, 0) rotate(-360deg) scale(1)' },
      ], { duration: 2000, delay: D, easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'backwards' });
      later(() => KQ.Audio.play('whoosh'), D);
      later(() => { const r = ship.getBoundingClientRect(); KQ.FX.confetti(r.left + r.width / 2, r.top + r.height / 2, 60, 1.3); KQ.Audio.play('yay'); }, D + 1350);
      later(() => KQ.FX.burst(W * 0.3, H * 0.6, '#ffd23f', 30), D + 2000);
      // 2) the title grows in
      later(() => {
        $('in-title').classList.add('in'); KQ.Audio.play('fanfare');
        KQ.FX.fireworks(W * 0.7, H * 0.25); later(() => KQ.FX.fireworks(W * 0.5, H * 0.2, '#ffd23f'), 500);
        KQ.FX.confetti(W * 0.25, H, 70, 1.4); KQ.FX.confetti(W * 0.75, H, 70, 1.4);
        if (canSound()) KQ.Voice.say(WELCOME); else this.welcomeLater = true;
      }, D + 2100);
      // 3) the Start button
      later(() => $('in-start').classList.add('in'), D + 3100);
      $('in-start').onclick = () => {
        KQ.Audio.unlock(); KQ.Audio.play('click'); KQ.Audio.music('menu');
        if (this.welcomeLater) { this.welcomeLater = false; KQ.Voice.say(WELCOME); }
        this.slots();
      };
    },
    /* The solar system turning slowly around the Sun; then the view flies in to the Earth, which stays
       big and glowing behind Tom's ship (already there when coming back to choose a save). */
    solar(already) {
      cancelAnimationFrame(this.raf);
      const host = $('in-solar'), W = innerWidth, H = innerHeight, cx = W * 0.5, cy = H * 0.52;
      const P = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
      const maxR = Math.min(W * 0.47, H * 1.0), size = [8, 12, 13, 10, 24, 21, 15, 15];
      const orb = P.map((id, i) => ({ id, r: maxR * (0.16 + 0.84 * (i / (P.length - 1)) ** 0.9), a: Math.random() * 6.28, sp: 0.55 / Math.pow(i + 1, 1.1), s: size[i] }));
      host.innerHTML = `<div class="in-sys" id="in-sys"><svg class="in-orbits" width="${W}" height="${H}">${orb.map((o) => `<ellipse cx="${cx}" cy="${cy}" rx="${o.r}" ry="${o.r * 0.42}" vector-effect="non-scaling-stroke"/>`).join('')}</svg>
        <div class="in-sun" style="left:${cx}px;top:${cy}px">${KQ.Art.sun()}</div>
        ${orb.map((o) => `<div class="in-pl ${o.id}" style="width:${o.s}px;height:${o.s}px">${KQ.Art.planet(o.id)}</div>`).join('')}</div>`;
      const sys = $('in-sys'), els = [...host.querySelectorAll('.in-pl')], earth = orb[2];
      const pos = (o) => [cx + Math.cos(o.a) * o.r, cy + Math.sin(o.a) * o.r * 0.42];
      // where the Earth ends: big, low on the left, behind the ship
      const goal = [W * 0.27, H * 0.86], goalSize = H * 1.25, S = goalSize / earth.s;
      let zoom = already ? 1 : 0, t0 = performance.now(), last = t0;
      const frame = (now) => {
        if (!el.classList.contains('on')) return;
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        const z = already ? 1 : Math.min(1, Math.max(0, (now - t0 - 1800) / 1700)), e = z < 0.5 ? 4 * z ** 3 : 1 - (-2 * z + 2) ** 3 / 2;
        orb.forEach((o, i) => { if (!(o === earth && z > 0)) o.a += o.sp * dt * (1 - e * 0.9); const [x, y] = pos(o); els[i].style.transform = `translate(${x - o.s / 2}px, ${y - o.s / 2}px)`; els[i].style.zIndex = y > cy ? 3 : 1; });
        const [ex, ey] = pos(earth), sc = 1 + (S - 1) * e;
        // the Earth glides from its orbit to its spot while everything grows around it
        const tx = ex + (goal[0] - ex) * e - ex * sc, ty = ey + (goal[1] - ey) * e - ey * sc;
        sys.style.transformOrigin = '0 0'; sys.style.transform = `translate(${tx}px, ${ty}px) scale(${sc})`;
        el.classList.toggle('at-earth', e > 0.98);
        this.raf = requestAnimationFrame(frame);
      };
      this.raf = requestAnimationFrame(frame);
    },
    // ------------------------------------------------------------------ the 3 saves
    slots() {
      el.classList.add('picking');
      const box = $('in-slots'); box.hidden = false;
      const active = KQ.Store.activeSlot();
      const card = (i) => {
        const d = KQ.Store.peek(i);
        if (!d) return `<button class="in-slot empty" data-i="${i}"><b class="plus">+</b><span>שמירה חדשה</span></button>`;
        const p = d.profile || { name: 'תום', color: '#38a8ff' };
        const moons = Object.keys(d.moons || {}).length, I = KQ.Art.ICON;
        return `<button class="in-slot" data-i="${i}" style="--c:${p.color}">${i === active ? '<i class="now">עכשיו</i>' : ''}
          <b class="name">${esc(p.name)}</b>
          <span class="st"><span>${I.star}${d.best || 0}</span><span>${I.moon}${moons}</span><span><i class="coin"></i>${d.coins || 0}</span></span></button>`;
      };
      box.innerHTML = `<h2>בחרו שמירה</h2><div class="in-cards">${[1, 2, 3].map(card).join('')}</div>`;
      box.querySelectorAll('.in-slot').forEach((b) => b.onclick = () => {
        KQ.Audio.play('pop'); const i = +b.dataset.i;
        if (b.classList.contains('empty')) this.newSave(i); else this.choose(i);
      });
      if (!KQ.Voice.busy()) KQ.Voice.say('בחרו שמירה!');
    },
    newSave(i) {
      const box = $('in-slots'); let color = COLORS[(i * 2) % COLORS.length];
      box.innerHTML = `<h2>שמירה חדשה</h2><div class="in-form">
        <label>איך קוראים לך?<input id="in-name" maxlength="12" autocomplete="off" placeholder="שם"></label>
        <div class="in-colors">${COLORS.map((c) => `<button class="sw" data-c="${c}" style="--c:${c}" aria-label="צבע"></button>`).join('')}</div>
        <div class="in-actions"><button class="btn small" id="in-go">${KQ.Art.ICON.play}<span>יוצאים לדרך!</span></button>
        <button class="btn small purple" id="in-back">חזרה</button></div></div>`;
      const pickC = (c) => { color = c; box.querySelectorAll('.sw').forEach((s) => s.classList.toggle('on', s.dataset.c === c)); $('in-name').style.borderColor = c; };
      pickC(color);
      box.querySelectorAll('.sw').forEach((s) => s.onclick = () => { KQ.Audio.play('pop'); pickC(s.dataset.c); });
      $('in-back').onclick = () => { KQ.Audio.play('click'); this.slots(); };
      $('in-go').onclick = () => {
        const name = ($('in-name').value || '').trim() || 'תום';
        KQ.Audio.play('fanfare');
        KQ.Store.create(i, name, color, game.store.data.settings);
        this.choose(i, true);
      };
      KQ.Voice.say('שמירה חדשה!');
    },
    // open a save: the one already loaded just goes on; another one reloads the game with it
    choose(i, fresh) {
      if (i === KQ.Store.activeSlot() && !fresh) return this.close();
      KQ.Store.setActive(i);
      try { sessionStorage.setItem('kq-skip-intro', '1'); } catch (e) { /* private mode */ }
      el.classList.add('leaving');
      setTimeout(() => location.reload(), 350);
    },
    close() {
      timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(this.raf);
      el.classList.add('leaving');
      KQ.Screens.renderMenu(game); KQ.Screens.show('menu'); KQ.Audio.music('menu');
      setTimeout(() => { KQ.Screens.hide('intro'); el.classList.remove('leaving'); el.innerHTML = ''; }, 400);
    },
  };
  window.KQ = window.KQ || {};
  window.KQ.Intro = Intro;
})();
