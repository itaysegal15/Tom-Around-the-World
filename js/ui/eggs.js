/* Rare hidden surprises: tappable shooting stars and a UFO over the map, a mysterious floating
   moon on the home screen, and a tiny alien peeking from behind planets. Some give secret moons. */
(function () {
  const $ = (id) => document.getElementById(id);
  const rand = (a, b) => a + Math.random() * (b - a);
  let game, sky, t = { star: 0, ufo: 0 }, next = { star: rand(15, 35), ufo: rand(150, 300) }, last = 0, busy = false;

  const UFO_SVG = `<svg viewBox="0 0 120 80"><path d="M38 52 26 78M60 56v22M82 52l12 26" stroke="#fff59a" stroke-width="5" opacity=".5" class="beam"/>
    <ellipse cx="60" cy="30" rx="22" ry="20" fill="#bff6ff" stroke="#1b2466" stroke-width="3"/><circle cx="60" cy="30" r="8" fill="#7ee35a" stroke="#1b2466" stroke-width="2"/>
    <circle cx="57" cy="28" r="2" fill="#1b2466"/><circle cx="63" cy="28" r="2" fill="#1b2466"/>
    <ellipse cx="60" cy="44" rx="52" ry="14" fill="#a9b7d8" stroke="#1b2466" stroke-width="3"/>
    <circle cx="28" cy="46" r="4" fill="#ffd23f"/><circle cx="48" cy="50" r="4" fill="#ff5fa2"/><circle cx="72" cy="50" r="4" fill="#7dffb0"/><circle cx="92" cy="46" r="4" fill="#38e1ff"/></svg>`;

  function award(id, x, y) { game.awardSecretAt(id, x, y); }

  function tappable(el, onTap) {
    el.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); if (el.dataset.tapped) return; el.dataset.tapped = 1; KQ.Coins.earn(KQ.SHOP.earn.surprise, e.clientX, e.clientY); onTap(e.clientX, e.clientY); });
  }

  const Eggs = {
    init(g) {
      game = g; sky = $('sky'); last = performance.now();
      setInterval(() => this.tick(), 1000);
    },
    tick() {
      const now = performance.now(), dt = Math.min(2, (now - last) / 1000); last = now;
      if (!KQ.Pets.isActive() || busy || !KQ.Pets.canSpawn()) return;
      t.star += dt; t.ufo += dt;
      if (t.ufo >= next.ufo) { t.ufo = 0; next.ufo = rand(150, 300); this.ufo(); return; }
      if (t.star >= next.star) { t.star = 0; next.star = rand(40, 90); this.shootingStar(); }
    },
    zone() { return KQ.Pets.zone(); },

    // a shooting star streaks across the top of the map; tapping it catches it
    shootingStar() {
      const z = this.zone(), el = document.createElement('div');
      el.className = 'shooting'; el.innerHTML = '<i></i>';
      const fromRight = Math.random() < 0.6, y0 = z.top + rand(4, (z.bottom - z.top) * 0.3);
      const x0 = fromRight ? innerWidth + 40 : -40, x1 = fromRight ? innerWidth * rand(0.1, 0.4) : innerWidth * rand(0.6, 0.9);
      const y1 = y0 + rand(70, 140);
      el.style.left = x0 + 'px'; el.style.top = y0 + 'px';
      el.style.setProperty('--ang', (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI + 'deg');
      sky.appendChild(el);
      const a = el.animate([{ transform: 'translate(0,0)', opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: `translate(${x1 - x0}px, ${y1 - y0}px)`, opacity: 0 }], { duration: 2600, easing: 'ease-in', fill: 'forwards' });
      a.onfinish = () => el.remove();
      tappable(el, (x, y) => {
        a.pause(); KQ.Audio.play('sparkle'); KQ.FX.burst(x, y, '#fff3a0', 24);
        el.animate([{ transform: getComputedStyle(el).transform, opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' }).onfinish = () => el.remove();
        award('s-shooting', x, y);
      });
    },

    // a small UFO drifts across the sky, rarely
    ufo() {
      busy = true;
      const z = this.zone(), el = document.createElement('div');
      el.className = 'ufo'; el.innerHTML = UFO_SVG;
      const ltr = Math.random() < 0.5;
      el.style.top = (z.top + rand(6, Math.max(10, (z.bottom - z.top) * 0.25))) + 'px';
      el.style.left = (ltr ? -110 : innerWidth + 20) + 'px';
      sky.appendChild(el);
      KQ.Audio.play('zoom');
      const dx = ltr ? innerWidth + 140 : -(innerWidth + 140);
      const a = el.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${dx * 0.5}px, 18px)`, offset: 0.5 }, { transform: `translate(${dx}px, 0)` }], { duration: 6500, easing: 'ease-in-out', fill: 'forwards' });
      a.onfinish = () => { el.remove(); busy = false; };
      tappable(el, (x, y) => {
        a.pause(); KQ.Audio.play('boing'); KQ.FX.burst(x, y, '#7dffb0', 26);
        el.animate([{ transform: getComputedStyle(el).transform }, { transform: `${getComputedStyle(el).transform} translateY(-300px) scale(.4)`, opacity: 0 }], { duration: 700, easing: 'ease-in', fill: 'forwards' })
          .onfinish = () => { el.remove(); busy = false; };
        award('s-ufo', x, y);
      });
    },

    // on the home screen, now and then a mysterious little moon floats by
    menuVisit() {
      if (Math.random() > 0.3 || game.store.hasMoon('s-mystery')) return;
      setTimeout(() => {
        const menu = $('menu');
        if (!menu.classList.contains('on')) return;
        const el = document.createElement('div');
        el.className = 'mystery-moon';
        el.innerHTML = KQ.Art.moon({ color: '#c9a6ff', picture: { art: 'mystery' } });
        el.style.top = rand(10, 45) + '%';
        menu.appendChild(el);
        const a = el.animate([{ transform: 'translateX(-15vw) translateY(0) rotate(0)' }, { transform: 'translateX(55vw) translateY(-20px) rotate(20deg)', offset: 0.5 }, { transform: 'translateX(120vw) translateY(0) rotate(0)' }], { duration: 11000, easing: 'linear', fill: 'forwards' });
        a.onfinish = () => el.remove();
        tappable(el, (x, y) => { a.pause(); el.remove(); award('s-mystery', x, y); });
      }, rand(3000, 9000));
    },

    // a tiny alien waves from behind the planet during a space journey
    alienBehindPlanet(spaceRoot, planetEl) {
      const r = planetEl.getBoundingClientRect(), el = document.createElement('div');
      el.className = 'peek-alien';
      el.innerHTML = KQ.Art.alien();
      spaceRoot.insertBefore(el, planetEl);
      el.style.left = (r.left + r.width * 0.2) + 'px'; el.style.top = (r.top + r.height * 0.12) + 'px';
      el.style.width = '72px';
      const a = el.animate([{ transform: 'translateY(40px) rotate(20deg)', opacity: 0 }, { transform: 'translate(-20px, -70px) rotate(-15deg)', opacity: 1, offset: 0.25 },
        { transform: 'translate(-20px, -70px) rotate(-5deg)', offset: 0.75 }, { transform: 'translateY(40px) rotate(20deg)', opacity: 0 }], { duration: 2600, fill: 'forwards' });
      a.onfinish = () => el.remove();
      tappable(el, (x, y) => { a.pause(); KQ.Audio.play('boing'); KQ.FX.burst(x, y, '#9bff6b', 20); setTimeout(() => el.remove(), 500); award('s-alien', x, y); });
    },
  };
  window.KQ = window.KQ || {};
  window.KQ.Eggs = Eggs;
})();
