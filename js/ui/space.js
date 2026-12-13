/* Milestone space journey: warp through stars, arrive at a planet, then the Power Moon and the
   spaceship spiral around each other (with rising build-up music) until the ship catches the moon
   in the middle of the screen — flash, fanfare, confetti and fireworks. Skippable at any time. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  let root, canvas, ctx, stars = [], speed = 0, targetSpeed = 0, raf = 0, animRaf = 0, timers = [], finish = null;
  const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);

  function initStars() {
    stars = Array.from({ length: 220 }, () => ({ x: (Math.random() - 0.5) * 2, y: (Math.random() - 0.5) * 2, z: Math.random() }));
  }
  function drawWarp() {
    const w = canvas.width = canvas.clientWidth, h = canvas.height = canvas.clientHeight;
    const cx = w * 0.5, cy = h * 0.5;
    ctx.fillStyle = 'rgba(5,6,30,0.35)';
    ctx.fillRect(0, 0, w, h);
    speed += (targetSpeed - speed) * 0.04;
    for (const s of stars) {
      const pz = s.z;
      s.z -= speed * 0.012;
      if (s.z <= 0.02) { s.z = 1; s.x = (Math.random() - 0.5) * 2; s.y = (Math.random() - 0.5) * 2; continue; }
      const k = 0.5 / s.z, pk = 0.5 / pz;
      const x = cx + s.x * w * k * 0.6, y = cy + s.y * h * k * 0.6;
      const px = cx + s.x * w * pk * 0.6, py = cy + s.y * h * pk * 0.6;
      ctx.strokeStyle = `rgba(${200 + (s.z * 55) | 0},220,255,${Math.min(1, 1.3 - s.z)})`;
      ctx.lineWidth = Math.max(1, 2.6 * (1 - s.z));
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke();
    }
    raf = requestAnimationFrame(drawWarp);
  }
  function at(ms, fn) { timers.push(setTimeout(fn, ms)); }

  // positions (screen px) for ship and moon
  const pose = { ship: { x: -200, y: 0, a: 0, s: 1 }, moon: { x: 0, y: 0, s: 0, r: 0 } };
  function apply() {
    const sh = $('.space-ship', root), mo = $('.space-moon', root);
    const flip = Math.cos((pose.ship.a * Math.PI) / 180) < 0 ? ' scaleY(-1)' : '';
    sh.style.transform = `translate(${pose.ship.x}px, ${pose.ship.y}px) rotate(${pose.ship.a}deg)${flip} scale(${pose.ship.s})`;
    mo.style.transform = `translate(${pose.moon.x}px, ${pose.moon.y}px) scale(${pose.moon.s}) rotate(${pose.moon.r}deg)`;
  }
  // run fn(p) for `ms` milliseconds (p: 0..1)
  function tween(ms, fn) {
    return new Promise((resolve) => {
      const t0 = performance.now();
      const step = (now) => {
        const p = Math.min(1, (now - t0) / ms);
        fn(p); apply();
        if (p < 1) animRaf = requestAnimationFrame(step); else resolve();
      };
      animRaf = requestAnimationFrame(step);
    });
  }

  /* the stage you are on (the Sun before the first planet) makes way for the next planet:
     5 ways, a different one every time (cycling) */
  const SWAPS = ['wheel', 'crash', 'shatter', 'zoom', 'flip'];
  function nextSwap() {
    let i = 0; try { i = +(localStorage.getItem('kq-swap') || 0); localStorage.setItem('kq-swap', String((i + 1) % SWAPS.length)); } catch (e) { i = Math.floor(Math.random() * SWAPS.length); }
    return SWAPS[i % SWAPS.length];
  }
  function prevBody(ms) {
    const list = window.KOBI_CONFIG.milestones, i = list.findIndex((m) => m.planet === ms.planet);
    return i > 0 ? list[i - 1].planet : 'sun';
  }
  // P: the old body, N: the new planet's inner picture (inside its planet box, shown at .35 – so its moves are ~3x). Resolves when the new one stands there.
  function swap(kind, P, N, W, H) {
    const ease = 'cubic-bezier(.45,0,.25,1)', anim = (el, kf, o) => el.animate(kf, Object.assign({ fill: 'forwards' }, o)).finished.catch(() => {});
    const A = KQ.Audio, FX = KQ.FX, cx = W / 2, cy = H / 2;
    if (kind === 'wheel') {   // both on a big turning wheel: the old one rolls away, the new one rolls in
      A.play('whoosh');
      anim(P, [{ transform: 'rotate(0) translate(0,0)' }, { transform: 'translate(-70vw, 35vh) rotate(-120deg) scale(.6)', opacity: 0 }], { duration: 1500, easing: ease });
      return anim(N, [{ transform: 'translate(200vw, 100vh) rotate(120deg) scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 1500, easing: ease });
    }
    if (kind === 'crash') {   // the new one flies in, bumps the old one and sends it spinning away
      A.play('whoosh');
      setTimeout(() => { A.play('boom'); FX.burst(cx, cy, '#ffffff', 30); }, 620);
      anim(P, [{ transform: 'none', offset: 0 }, { transform: 'none', offset: 0.42 }, { transform: 'translate(-85vw, -25vh) rotate(-600deg) scale(.5)', opacity: 0 }], { duration: 1500, easing: 'ease-in' });
      return anim(N, [{ transform: 'translate(260vw, -45vh) scale(.7)', opacity: 1 }, { transform: 'translate(110%, 0) scale(.95)', offset: 0.42, easing: 'ease-out' }, { transform: 'translate(-10%, 0) scale(1.05)', offset: 0.75 }, { transform: 'none' }], { duration: 1500, easing: 'cubic-bezier(.5,0,.8,.6)' });
    }
    if (kind === 'shatter') {   // the old one shakes, cracks into pieces, and behind it the new one grows from small to big
      const html = P.innerHTML;
      const tri = [[50, 50, 0, 0, 55, 0], [50, 50, 55, 0, 100, 0, 100, 40], [50, 50, 100, 40, 100, 100], [50, 50, 100, 100, 45, 100], [50, 50, 45, 100, 0, 100, 0, 65], [50, 50, 0, 65, 0, 0]];
      P.animate([{ transform: 'none' }, { transform: 'translate(-3%, 1%) rotate(-3deg)' }, { transform: 'translate(3%, -1%) rotate(3deg)' }, { transform: 'translate(-2%, 0) rotate(-2deg)' }, { transform: 'none' }], { duration: 420 });
      A.play('pop');
      setTimeout(() => {
        A.play('boom'); FX.burst(cx, cy, '#ffd23f', 36);
        tri.forEach((pt, k) => {
          const sh = document.createElement('div'); sh.className = 'space-shard'; sh.innerHTML = html;
          const xy = []; for (let j = 0; j < pt.length; j += 2) xy.push(`${pt[j]}% ${pt[j + 1]}%`);
          sh.style.clipPath = `polygon(${xy.join(', ')})`; if (P.classList.contains('wide')) sh.classList.add('wide');
          P.parentNode.appendChild(sh);
          const ang = (k / tri.length) * Math.PI * 2 - Math.PI / 2 + 0.5, d = Math.max(W, H) * 0.6;
          sh.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.cos(ang) * d * 0.25}px, ${Math.sin(ang) * d * 0.25}px) rotate(${(k % 2 ? 1 : -1) * 40}deg)`, opacity: 1, offset: 0.3 },
            { transform: `translate(${Math.cos(ang) * d}px, ${Math.sin(ang) * d}px) rotate(${(k % 2 ? 1 : -1) * 240}deg) scale(.7)`, opacity: 0 }], { duration: 1500, easing: 'ease-in', fill: 'forwards' }).onfinish = () => sh.remove();
        });
        P.style.opacity = '0';
      }, 420);
      return anim(N, [{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(0)', opacity: 1, offset: 0.4 }, { transform: 'scale(1.12)', offset: 0.85 }, { transform: 'none', opacity: 1 }], { duration: 1700, easing: 'ease-out' });
    }
    if (kind === 'zoom') {   // we fly right past the old one, and the new one comes towards us from far away
      A.play('whoosh');
      anim(P, [{ transform: 'none', opacity: 1 }, { transform: 'scale(4)', opacity: 0 }], { duration: 900, easing: 'ease-in' });
      return anim(N, [{ transform: 'scale(.03)', opacity: 0 }, { transform: 'scale(.03)', opacity: 1, offset: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 1600, easing: 'cubic-bezier(.3,0,.2,1)' });
    }
    // flip: turns round like a card – the old one on the front, the new one on the back
    A.play('sparkle');
    setTimeout(() => FX.burst(cx, cy, '#ffffff', 26), 650);
    anim(P, [{ transform: 'perspective(900px) rotateY(0)' }, { transform: 'perspective(900px) rotateY(90deg)', opacity: 1 }, { transform: 'perspective(900px) rotateY(90deg)', opacity: 0 }], { duration: 650, easing: 'ease-in' });
    return anim(N, [{ transform: 'perspective(900px) rotateY(-90deg)', opacity: 0 }, { transform: 'perspective(900px) rotateY(-90deg)', opacity: 1, offset: 0.45 }, { transform: 'perspective(900px) rotateY(0)', opacity: 1 }], { duration: 1300, easing: 'ease-out' });
  }

  const Space = {
    init(el) {
      root = el;
      root.innerHTML = `<canvas class="warp"></canvas><div class="nebula"></div>
        <div class="space-prev"></div>
        <div class="space-planet"></div>
        <div class="space-title"><div class="st-small"></div><div class="st-big"></div></div>
        <div class="space-moon"><div class="moon-spin"></div></div>
        <div class="space-ship"><div class="flame big"><i></i><i></i></div>${KQ.Art.ship()}</div>
        <div class="catch-flash"></div>
        <div class="space-caption"><div class="cap-new"></div><div class="cap-name"></div><div class="cap-hint"></div></div>
        <button class="skip-btn" aria-label="דלג">${KQ.Art.ICON.skip}<span>דלג</span></button>`;
      if ($('.space-ship .ship-img', root)) $('.space-ship', root).classList.add('img-ship');
      canvas = $('.warp', root); ctx = canvas.getContext('2d');
      initStars();
      $('.skip-btn', root).addEventListener('click', () => { KQ.Audio.play('click'); finish && finish(true); });
    },

    /* ms: milestone config; alreadyHad: moon was collected before; flyTargetEl: HUD element the moon flies into */
    journey(ms, alreadyHad, flyTargetEl) {
      return new Promise((resolve) => {
        const A = KQ.Audio, V = KQ.Voice, FX = KQ.FX;
        const saturn = ms.planet === 'saturn', pluto = !!ms.secret; // the last, secret stop
        const L = saturn ? 1.25 : 1;
        const W = innerWidth, H = innerHeight;
        const C = { x: W / 2, y: H * 0.56 };
        root.className = 'screen space on planet-' + ms.planet + (saturn ? ' saturn-show' : '');
        root.querySelectorAll('.pet, .peek-alien').forEach((x) => x.remove());
        // first the stage you are on (the Sun at the start), then it makes way for the new planet
        const prev = prevBody(ms), SW = 2300;   // the swap takes this long; everything after it waits
        const Pel = $('.space-prev', root);
        Pel.innerHTML = prev === 'sun' ? KQ.Art.sun() : KQ.Art.planet(prev);
        Pel.getAnimations().forEach((a) => a.cancel()); Pel.style.opacity = ''; Pel.classList.toggle('wide', prev === 'saturn');
        root.querySelectorAll('.space-shard').forEach((x) => x.remove());
        $('.space-planet', root).innerHTML = `<div class="sp-in">${KQ.Art.planet(ms.planet)}</div>`;
        $('.moon-spin', root).innerHTML = KQ.Art.moon(ms.moon);
        $('.st-small', root).textContent = pluto ? 'יעד סודי!' : 'הגעת אל';
        $('.st-big', root).textContent = ms.name + '!';
        $('.cap-new', root).textContent = alreadyHad ? 'כבר באוסף!' : 'ירח חדש!';
        $('.cap-name', root).textContent = ms.moon.name;
        const hint = KQ.Screens.hintOf(ms.moon); if ($('.cap-hint', root)) $('.cap-hint', root).textContent = hint;
        pose.ship = { x: -160, y: H * 0.6, a: -8, s: 1 };
        pose.moon = { x: C.x, y: C.y, s: 0, r: 0 };
        apply();
        speed = 0; targetSpeed = 5;
        cancelAnimationFrame(raf); drawWarp();

        const catchAt = 5600 * L + SW;
        A.music(null); A.play('launch');
        KQ.FX.atmo(ms.planet, catchAt + 3000);
        A.buildup(catchAt / 1000 - 0.2);
        V.line('takeoff');

        let done = false;
        finish = (skipped) => {
          if (done) return; done = true;
          KQ.FX.stopAtmo();
          timers.forEach(clearTimeout); timers = [];
          cancelAnimationFrame(animRaf);
          root.classList.add('leaving');
          setTimeout(() => {
            cancelAnimationFrame(raf);
            root.className = 'screen space';
            A.music('game');
            resolve({ skipped });
          }, skipped ? 250 : 600);
        };
        const alive = () => !done;

        // 1) ship flies in; the old body is there – then the swap, and the new planet stands there
        tween(1300, (p) => { const e = easeOut(p); pose.ship.x = -160 + (W * 0.22 + 160) * e; pose.ship.y = H * 0.6 - 20 * e; pose.ship.a = -8; });
        at(150, () => root.classList.add('prev-in'));
        at(1100, () => {
          if (!alive()) return;
          const sp = $('.space-planet', root); sp.style.transition = 'none';
          root.classList.add('arrive'); void sp.offsetWidth;   // stands at its first size at once (the swap moves its picture)
          swap(nextSwap(), Pel, $('.sp-in', root), W, H).then(() => { sp.style.transition = ''; if (alive()) { A.play('fanfare'); A.play('sparkle'); } });   // the new planet is here: a happy tune
        });
        at(SW + 300 * L, () => targetSpeed = 3);
        at(SW + 1500 * L, () => { targetSpeed = 0.5; root.classList.add('planet-big'); });
        at(SW + 2000 * L, () => {
          root.classList.add('title-in'); A.play('sparkle');
          if (saturn) { V.line('saturn'); FX.fireworks(W / 2, H * 0.4, '#ffe29a'); }
          else if (pluto) V.line('pluto');
          else V.say(`הגעת אל ${ms.name}!`);
        });

        // 2) the moon pops out of the planet, then moon and ship spiral around each other
        const spiralStart = SW + 2700 * L, emerge = 600, spiralMs = catchAt - spiralStart - emerge;
        at(spiralStart, () => {
          if (!alive()) return;
          root.classList.add('moon-out'); A.play('moon');
          FX.burst(C.x, C.y, ms.moon.color, 30);
          const R0 = Math.min(W * 0.34, H * 0.42);
          tween(emerge, (p) => { const e = easeOut(p); pose.moon.x = C.x + R0 * e; pose.moon.y = C.y; pose.moon.s = 0.15 + 0.3 * e; pose.moon.r += 6; })
            .then(() => {
              if (!alive()) return;
              const sx0 = pose.ship.x, sy0 = pose.ship.y, turns = saturn ? 2.75 : 2.25;
              let px = sx0, py = sy0;
              return tween(spiralMs, (p) => {
                const e = easeIO(p);
                const r = R0 * (1 - e), th = e * turns * Math.PI * 2;
                pose.moon.x = C.x + r * Math.cos(th);
                pose.moon.y = C.y + r * Math.sin(th) * 0.62;
                pose.moon.s = 0.45 + 0.45 * e; pose.moon.r += 9 + 10 * e;
                // ship dances on the opposite side, blending in from where it was
                const blend = Math.min(1, p * 4);
                const tx = C.x + r * 1.05 * Math.cos(th + Math.PI), ty = C.y + r * 1.05 * Math.sin(th + Math.PI) * 0.62;
                const nx = sx0 + (tx - sx0) * blend, ny = sy0 + (ty - sy0) * blend;
                if (Math.hypot(nx - px, ny - py) > 0.5) pose.ship.a = (Math.atan2(ny - py, nx - px) * 180) / Math.PI;
                px = nx; py = ny; pose.ship.x = nx; pose.ship.y = ny;
                if (Math.random() < 0.5) FX.trail(nx, ny, pose.ship.a);
                if (Math.random() < 0.25) FX.burst(pose.moon.x, pose.moon.y, ms.moon.color, 2);
              });
            });
        });

        // 3) the catch!
        at(catchAt, () => {
          if (!alive()) return;
          root.classList.add('caught');
          A.play('boom'); A.play('moonget');
          FX.confetti(W * 0.2, H * 0.9, 70, 1.4); FX.confetti(W * 0.8, H * 0.9, 70, 1.4);
          FX.burst(C.x, C.y, '#ffffff', 40); FX.burst(C.x, C.y, ms.moon.color, 40);
          FX.fireworks(W / 2, H * 0.35, saturn ? '#ffe29a' : null);
          at(700, () => FX.fireworks(W / 2, H * 0.35));
          if (saturn) { at(1200, () => { FX.rain(70); FX.fireworks(W / 2, H * 0.4, '#ffe29a'); }); }
          const r0 = pose.moon.r, r1 = Math.ceil(r0 / 360) * 360; // finish the spin upright
          tween(500, (p) => { const e = easeOut(p); pose.moon.r = r0 + (r1 - r0) * e; pose.moon.x = C.x; pose.moon.y = C.y - 10 * e; pose.moon.s = 0.9 + 0.45 * e; pose.ship.x = C.x - (W * 0.16) * e; pose.ship.y = C.y + (H * 0.12) * e; pose.ship.a = -12 * e; });
          // a named moon (the letters game) is read out; the moon only flies away once its name was said
          at(1300, () => {
            const said = alreadyHad && !ms.moon.say ? null : KQ.Screens.sayMoon(ms.moon);   // its name, then how it was won
            const wait = new Promise((r) => at(1300, r));
            (said ? Promise.all([Promise.race([said, new Promise((r) => at(9000, r))]), wait]) : wait).then(() => { if (alive()) flyAway(); });
          });
        });

        // 4) the moon flies into the collection counter
        const flyAway = () => {
          const r = flyTargetEl ? flyTargetEl.getBoundingClientRect() : { left: W - 60, top: 10, width: 30, height: 30 };
          const tx = r.left + r.width / 2, ty = r.top + r.height / 2;
          const x0 = pose.moon.x, y0 = pose.moon.y, s0 = pose.moon.s, r0f = Math.round(pose.moon.r / 360) * 360; // one full turn, landing upright
          root.classList.add('moon-fly'); A.play('sparkle');
          tween(850, (p) => { const e = p * p; pose.moon.x = x0 + (tx - x0) * e; pose.moon.y = y0 + (ty - y0) * e - Math.sin(p * Math.PI) * 60; pose.moon.s = s0 + (0.12 - s0) * e; pose.moon.r = r0f + 360 * e; });
          at(1000, () => finish(false));
        };
      });
    },
    skip() { finish && finish(true); },
  };
  window.KQ = window.KQ || {};
  window.KQ.Space = Space;
})();
