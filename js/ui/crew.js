/* Inside Tom's spaceship: a cozy little room where every pet he has discovered lives.
   Pets wander, nap and play on their own; tapping them makes them react. A shelf shows the
   secret moons he has found. */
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
    open(game) {
      stopAll();
      const el = $('crew'), A = KQ.Art, P = KQ.Pets;
      const crew = P.list().filter((p) => game.store.data.crew[p.id]);
      const secrets = CFG().secretMoons.filter((m) => game.store.hasMoon(m.id));
      el.innerHTML = `
        <div class="room">
          <div class="hull"></div>
          <div class="porthole"><div class="ph-space"></div><div class="globe ph-earth"><div class="tex"></div></div><div class="ph-glass"></div></div>
          <div class="shelf"><div class="shelf-moons">${secrets.map((m) => `<button class="shelf-moon" data-id="${m.id}">${A.moon(m)}</button>`).join('')}</div><div class="shelf-board"></div></div>
          <div class="console"><i></i><i></i><i></i></div>
          <button class="passport-book" id="crew-pass" aria-label="הדרכון שלי">${A.ICON.passport}<b>${this.discovered(game).length}</b></button>
          <div class="floor"><div class="rug"></div>${crew.length ? '' : '<div class="paws"></div>'}</div>
          <div class="beds">${P.list().map((p, i) => `<div class="bed bed-${i}"></div>`).join('')}</div>
          <div class="crew-pets"></div>
        </div>
        <button class="back-btn crew-back" id="crew-back" aria-label="חזרה">${A.ICON.back}</button>
        <div class="fpanel crew-panel" id="crew-panel" hidden></div>
        <aside class="fcard crew-card" id="crew-card" hidden></aside>`;
      $('crew-pass').onclick = () => this.openPassport(game);
      const tex = KQ.Screens._tex;
      if (tex) {
        const t = el.querySelector('.ph-earth .tex'); t.style.backgroundImage = `url(${tex.url})`;
        requestAnimationFrame(() => t.style.setProperty('--tex-w', Math.round((t.getBoundingClientRect().height || 200) * tex.ratio) + 'px'));
      }
      $('crew-back').onclick = () => { KQ.Audio.play('click'); this.close(); };
      el.querySelectorAll('.shelf-moon').forEach((b) => b.addEventListener('click', () => {
        const m = secrets.find((x) => x.id === b.dataset.id);
        b.classList.remove('spin'); void b.offsetWidth; b.classList.add('spin');
        const r = b.getBoundingClientRect();
        KQ.FX.burst(r.left + r.width / 2, r.top + r.height / 2, m.color, 18); KQ.Audio.play('sparkle'); KQ.Voice.say(m.name);
      }));
      KQ.Screens.show('crew');
      KQ.Audio.music('menu');
      const host = el.querySelector('.crew-pets');
      crew.forEach((p, i) => this.addPet(host, p, i, crew.length));
    },
    close() { stopAll(); KQ.Voice.stop(); KQ.Screens.hide('crew'); },

    // Tom's passport: every country he has identified correctly in the adventure
    discovered(game) {
      const d = game.store.data, set = new Set(Object.keys(d.found || {}));
      return game.countries.filter((c) => set.has(c.c)).sort((a, b) => a.he.localeCompare(b.he, 'he'));
    },
    openPassport(game) {
      KQ.Audio.play('click');
      const list = this.discovered(game), I = KQ.Art.ICON;
      const conts = new Set(list.map((c) => c.r));
      const p = $('crew-panel');
      p.innerHTML = `<button class="fc-close" id="cp-close" aria-label="סגירה">${I.close}</button>
        <div class="pp-head"><span class="ico">${I.passport}</span><h3>הדרכון של ${window.KOBI_CONFIG.player.nickname}</h3></div>
        <div class="pp-stats"><div><b>${list.length}</b><span>מדינות</span></div><div><b>${conts.size}</b><span>יבשות</span></div></div>
        <div class="pp-grid">${list.length ? list.map((c, i) => `<button class="stamp" data-c="${c.c}" style="--r:${((i * 37) % 17) - 8}deg"><img src="flags/${c.c}.svg" alt=""><span>${c.he}</span></button>`).join('') : `<div class="pp-empty">${I.globe}</div>`}</div>`;
      p.hidden = false; p.classList.remove('in'); void p.offsetWidth; p.classList.add('in');
      $('cp-close').onclick = () => { KQ.Audio.play('click'); p.hidden = true; $('crew-card').hidden = true; KQ.Voice.stop(); };
      p.querySelectorAll('.stamp').forEach((b) => b.onclick = () => {
        KQ.Audio.play('pop');
        KQ.Free.renderCard($('crew-card'), game.byCode[b.dataset.c], { onClose: () => { $('crew-card').hidden = true; } });
      });
    },

    /* ---- pets living in the room: a tiny physics world ----
       Each pet walks, sits, naps or plays on its own. Tom can drag a pet anywhere and let go:
       it falls, bounces and lands with a reaction. Now and then two pets meet and play together. */
    addPet(host, pet, i, n) {
      const el = document.createElement('div');
      el.className = 'pet crew-pet';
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
      const bed = document.querySelector('#crew .bed-' + i);
      if (bed) { const r = bed.getBoundingClientRect(); if (r.width) return r.left + r.width / 2; }
      return W * (0.14 + (0.68 * (i + 0.5)) / n);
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
          down.dragging = true; st.mode = 'drag';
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
          st.vy = a ? clamp((-(b.y - a.y) / dt) * 1000, -600, 900) : 0;
          st.mode = 'fall';
        } else if (st.mode !== 'react') {
          this.react(st, e.clientX, e.clientY);
        }
      };
      st.el.addEventListener('pointerup', up);
      st.el.addEventListener('pointercancel', up);
    },
    react(st, x, y, pose) {
      st.mode = 'react'; st.until = performance.now() + 1700; st.partner = null;
      KQ.Pets.react(st.el, st.img, st.pet, pose || st.pose || 'sit', x, y);
    },
    pick(st) { // choose what to do next
      const now = performance.now(), W = innerWidth;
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
      if (r < 0.62) { st.mode = 'walk'; st.target = rand(W * 0.1, W * 0.88); this.setPose(st, 'walk'); return; }
      if (r < 0.8) { st.mode = 'idle'; this.setPose(st, 'nap'); st.until = now + rand(5000, 9000); return; }
      st.mode = 'idle'; this.setPose(st, Math.random() < 0.5 ? 'sit' : 'play'); st.until = now + rand(2200, 4200);
    },
    loop(now) {
      if (!pets.length) { this.loopOn = false; return; }
      const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
      const W = innerWidth;
      for (const st of pets) {
        if (!st.el.isConnected) continue;
        if (st.mode === 'idle' && now > st.until) this.pick(st);
        if (st.mode === 'react' && now > st.until) { st.mode = 'idle'; this.setPose(st, 'sit'); st.until = now + rand(800, 2000); }
        if (st.mode === 'walk' || st.mode === 'meet') {
          const d = st.target - st.x;
          st.dir = d >= 0 ? 1 : -1;
          if (Math.abs(d) < 4) {
            if (st.mode === 'walk') { st.mode = 'idle'; this.setPose(st, 'sit'); st.until = now + rand(1500, 3000); }
            else { st.mode = 'waiting'; this.setPose(st, 'sit'); this.tryPlay(st, now); }
          } else {
            st.x += st.dir * 95 * dt;
            if (now > st.frameAt) { st.frameAt = now + 150; st.frame = (st.frame + 1) % 3; st.img.src = KQ.Pets.src(st.pet.poses.walk[st.frame]); st.img.style.transform = st.dir < 0 ? 'scaleX(-1)' : ''; }
          }
        }
        if (st.mode === 'together') {
          const ph = (now - st.playStart) / 1000;
          st.y = Math.max(0, Math.sin(ph * 7 + (st.lead ? 0 : Math.PI)) * 22);
          if (Math.random() < 0.04) KQ.FX.love(st.el.getBoundingClientRect().left + 40, st.el.getBoundingClientRect().top, st.pet.particle, 2);
          if (now > st.until) { st.mode = 'idle'; st.y = 0; st.partner = null; this.setPose(st, 'sit'); st.until = now + rand(1500, 3000); }
        }
        if (st.mode === 'fall') {
          st.vy -= 2200 * dt; st.y += st.vy * dt; st.x += st.vx * dt; st.vx *= 0.99;
          if (st.x < 30 || st.x > W - 30) { st.x = clamp(st.x, 30, W - 30); st.vx = -st.vx * 0.6; }
          if (st.y <= 0) {
            st.y = 0;
            if (st.vy < -320) { st.vy = -st.vy * 0.38; KQ.Audio.play('boing'); st.body.animate([{ transform: 'scale(1.2, .75)' }, { transform: 'none' }], { duration: 220 }); }
            else {
              st.vy = 0; st.vx = 0;
              const r = st.el.getBoundingClientRect();
              st.body.animate([{ transform: 'scale(1.25, .7)' }, { transform: 'scale(.95, 1.08)' }, { transform: 'none' }], { duration: 380 });
              this.setPose(st, 'sit');
              this.react(st, r.left + r.width / 2, r.top + r.height / 3, 'sit');
            }
          }
        }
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
