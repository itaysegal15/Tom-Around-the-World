/* Find the Odd Flag (מצא את היוצא דופן): the screen fills with 20–30 copies of one country's flag.
   One of them is very slightly different (a touch of colour, a stripe a bit wider, the picture moved
   or turned). 10 seconds to tap it. One tap only: right = 1 point + 2 coins; wrong (or time up) =
   a heart lost, no point. Either way Tom's spaceship shoots in from off the screen and smashes the odd
   flag into 6 pieces, the name is said again, the flags fade away and new ones come.
   Every 10 points: the journey to the next planet (it starts at the Sun), with this game's own moons. */
(function () {
  const $ = (id) => document.getElementById(id);
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const CFG = () => window.KOBI_CONFIG;
  const PER_PLANET = 10, COINS = 2, SECONDS = 10;
  let game, el, run = null, timers = [];

  // ------------------------------------------------------------------ the small differences
  // each: how it looks on the page (css) and the same thing drawn on a canvas (to measure how different it is)
  const VARIANTS = [
    ...[14, 22, 32, -14, -22, -32].map((d) => ({ css: { filter: `hue-rotate(${d}deg)` }, cf: `hue-rotate(${d}deg)` })),
    ...[0.84, 0.9, 1.12, 1.2].map((b) => ({ css: { filter: `brightness(${b})` }, cf: `brightness(${b})` })),
    ...[0.55, 1.6].map((s) => ({ css: { filter: `saturate(${s})` }, cf: `saturate(${s})` })),
    ...[1.08, 1.15].flatMap((s) => [['0 0', 1, s], ['0 100%', 1, s], ['0 0', s, 1], ['100% 0', s, 1]].map(([o, sx, sy]) => ({ css: { transform: `scale(${sx}, ${sy})`, transformOrigin: o }, scale: [sx, sy], origin: o }))),
    ...[1.12, 1.2].flatMap((s) => ['0 0', '100% 0', '0 100%', '100% 100%', '50% 50%'].map((o) => ({ css: { transform: `scale(${s})`, transformOrigin: o }, scale: [s, s], origin: o }))),
    { css: { transform: 'scaleX(-1)' }, scale: [-1, 1], origin: '50% 50%' },
    { css: { transform: 'scaleY(-1)' }, scale: [1, -1], origin: '50% 50%' },
    { css: { transform: 'rotate(180deg)' }, scale: [-1, -1], origin: '50% 50%' },
  ];
  const CW = 60, CH = 40;
  function draw(ctx, img, v) {
    ctx.save(); ctx.clearRect(0, 0, CW, CH); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, CW, CH);
    if (v && v.cf) ctx.filter = v.cf;
    if (v && v.scale) {
      const [ox, oy] = v.origin.split(' ').map((p) => parseFloat(p) / 100);
      ctx.translate(ox * CW, oy * CH); ctx.scale(v.scale[0], v.scale[1]); ctx.translate(-ox * CW, -oy * CH);
    }
    ctx.drawImage(img, 0, 0, CW, CH); ctx.restore();
    return ctx.getImageData(0, 0, CW, CH).data;
  }
  // how different each variant is from the real flag (0 = same, 1 = completely different)
  function measure(img) {
    const c = document.createElement('canvas'); c.width = CW; c.height = CH;
    const ctx = c.getContext('2d', { willReadFrequently: true }), base = draw(ctx, img, null);
    return VARIANTS.map((v) => { const d = draw(ctx, img, v); let s = 0; for (let i = 0; i < d.length; i += 4) s += Math.abs(d[i] - base[i]) + Math.abs(d[i + 1] - base[i + 1]) + Math.abs(d[i + 2] - base[i + 2]); return s / (CW * CH * 3 * 255); });
  }
  const loadImg = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });

  // ------------------------------------------------------------------ choosing the flag
  const stageOf = (score) => Math.min(11, Math.floor(score / PER_PLANET));
  function nextCountry() {
    const all = KQ.COUNTRIES.filter((c) => c.c), tier = Math.min(3, 1 + Math.floor(stageOf(run.score) / 3));
    let pool = all.filter((c) => (c.t || 3) <= tier && !run.used.has(c.c));
    if (!pool.length) pool = all.filter((c) => !run.used.has(c.c));
    if (!pool.length) { run.used.clear(); pool = all; }
    const c = pick(pool); run.used.add(c.c); return c;
  }
  // harder as Tom goes further: the difference gets smaller
  async function makeRound() {
    for (let k = 0; k < 6; k++) {
      const c = nextCountry(), img = await loadImg(`flags/${c.c}.svg`);
      if (!img) continue;
      const diffs = measure(img), st = stageOf(run.score);
      const lo = Math.max(0.022, 0.07 - st * 0.0045), hi = lo + 0.08;
      let ok = VARIANTS.map((v, i) => i).filter((i) => diffs[i] >= lo && diffs[i] <= hi);
      if (!ok.length) ok = VARIANTS.map((v, i) => i).filter((i) => diffs[i] >= 0.02).sort((a, b) => Math.abs(diffs[a] - lo) - Math.abs(diffs[b] - lo)).slice(0, 2);
      if (ok.length) return { c, v: VARIANTS[pick(ok)] };
    }
    return null;
  }

  // ------------------------------------------------------------------ the grid
  function layout(W, H) { // 20-30 flags in full rows, as big as they fit
    let best = null;
    for (let cols = 4; cols <= 10; cols++) for (let rows = 2; rows <= 7; rows++) {
      const n = cols * rows; if (n < 20 || n > 30) continue;
      const g = 8, w = Math.min((W - (cols - 1) * g) / cols, ((H - (rows - 1) * g) / rows) * 1.5);
      if (!best || w > best.w + 0.5 || (Math.abs(w - best.w) <= 0.5 && n > best.n)) best = { cols, rows, n, w, g };
    }
    return best;
  }

  const Odd = {
    init(g) {
      game = g; el = $('odd');
      KQ.Art.ICON.odd = '<svg viewBox="0 0 48 48"><g stroke="#1b2466" stroke-width="1.6">' + [[4, 8], [18, 8], [4, 20], [18, 20], [32, 8]].map(([x, y]) => `<rect x="${x}" y="${y}" width="12" height="9" rx="1.5" fill="#fff"/><rect x="${x}" y="${y + 3}" width="12" height="3" fill="#38a8ff" stroke="none"/>`).join('') + '<rect x="32" y="20" width="12" height="9" rx="1.5" fill="#fff"/><rect x="32" y="23" width="12" height="3" fill="#ff5fa2" stroke="none"/></g><circle cx="36" cy="34" r="8" fill="#bfeaff" fill-opacity=".5" stroke="#fff" stroke-width="3"/><path d="M41 40l5 5" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>';
    },
    isOn() { return !!run && !run.dead; },
    later(fn, ms) { const t = setTimeout(fn, ms); timers.push(t); return t; },
    clearTimers() { timers.forEach(clearTimeout); timers = []; },
    moons() {
      return CFG().milestones.map((m) => ({ id: 'o-' + m.planet, name: `ירח העין החדה של ${m.name}`, color: m.moon.color, picture: { planet: m.planet, rings: m.planet === 'saturn' }, emblem: m.moon.emblem, planetName: m.name, oddMoon: true }));
    },
    open(resume) { KQ.Audio.unlock(); KQ.Audio.play('click'); KQ.Voice.stop(); this.start(resume); },
    start(resume) {
      this.stop();
      run = { score: 0, hearts: CFG().lives, used: new Set(), busy: true, dead: false, moons: [], token: {} };
      const sv = game.store.data.savedOdd;
      if (resume && sv) Object.assign(run, { score: sv.score, hearts: sv.hearts, used: new Set(sv.used || []), moons: sv.moons || [] });
      delete game.store.data.savedOdd; game.store.save();
      game.mode = 'odd'; game.run = run; game.state = 'busy';
      document.body.classList.add('odd-on'); $('hud').hidden = false; $('bar').hidden = true; game.applySettings();
      el.innerHTML = `<div class="lt-sky"><div class="lt-stars s1"></div><div class="lt-stars s2"></div><div class="lt-stars s3"></div></div>
        <div class="od-grid" id="od-grid"></div>
        <div class="od-timer" id="od-timer"><i></i></div>
        <div class="od-ship" id="od-ship"><div class="flame"><i></i><i></i></div>${KQ.Art.ship()}</div>
        <div class="lt-over" id="od-over" hidden></div>`;
      KQ.Screens.show('odd');
      KQ.Audio.music('game');
      this.drawHud();
      KQ.Voice.say('מצא את היוצא דופן!').then(() => { if (run && !run.dead) this.round(); });
    },
    stop() {
      this.clearTimers(); document.body.classList.remove('lt-journey'); KQ.Space.skip();
      if (run) { run.dead = true; run.token = {}; cancelAnimationFrame(run.raf); }
      run = null;
    },
    close() { game.toMenu(); },
    save() {
      const r = run; if (!r || r.dead || r.hearts <= 0 || r.score <= 0 || game.state === 'over') return;
      game.store.data.savedOdd = { score: r.score, hearts: r.hearts, used: [...r.used], moons: r.moons };
      game.store.save();
    },
    leave() { this.stop(); KQ.Voice.stop(); document.body.classList.remove('odd-on'); KQ.Screens.hide('odd'); el.innerHTML = ''; },
    sync() { if (run) this.drawHud(); },
    drawHud() { game.refreshHud(); if (run) run.justLost = false; el.classList.toggle('dev', !$('dev').hidden); },
    devWin() { if (run && run.q && !run.busy) this.choose(run.q.oddEl); },

    // ------------------------------------------------------------------ a round
    async round() {
      const r = run; if (!r || r.dead) return;
      r.busy = true; game.state = 'busy';
      const q = await makeRound(); if (run !== r || !q) return;
      const grid = $('od-grid'), box = grid.getBoundingClientRect();
      const L = layout(box.width, box.height), odd = Math.floor(Math.random() * L.n);
      grid.style.setProperty('--cols', L.cols); grid.style.setProperty('--w', L.w + 'px'); grid.style.setProperty('--g', L.g + 'px');
      grid.innerHTML = Array.from({ length: L.n }, (_, i) => `<button class="od-flag" data-i="${i}" style="--d:${(Math.random() * 0.35).toFixed(2)}s"><span class="od-in"><img src="flags/${q.c.c}.svg" alt="" draggable="false"></span></button>`).join('');
      const flags = [...grid.querySelectorAll('.od-flag')];
      Object.assign(flags[odd].querySelector('img').style, q.v.css);
      q.oddEl = flags[odd]; r.q = q;
      flags.forEach((f) => f.addEventListener('pointerdown', (e) => { e.preventDefault(); this.choose(f); }));
      grid.classList.remove('out'); grid.classList.add('in');
      KQ.Audio.play('whoosh');
      KQ.Voice.say(q.c.he);                              // the name, once – no button to hear it again
      await sleep(700); if (run !== r) return;
      r.busy = false; game.state = 'asking';
      this.timer(r, q);
    },
    // 10 seconds; it stops while the game is paused or a moon is shown
    timer(r, q) {
      const bar = $('od-timer'), fill = bar.querySelector('i');
      let left = SECONDS * 1000, last = performance.now();
      bar.classList.add('on'); bar.classList.remove('low');
      const tick = (now) => {
        if (run !== r || r.q !== q || q.done) return;
        const dt = now - last; last = now;
        if (game.state === 'asking' && !document.body.classList.contains('moon-on')) left -= dt;
        fill.style.width = Math.max(0, left / (SECONDS * 10)) + '%';
        if (left < 3000 && !bar.classList.contains('low')) { bar.classList.add('low'); KQ.Audio.play('pop'); }
        if (left <= 0) return this.choose(null);
        r.raf = requestAnimationFrame(tick);
      };
      r.raf = requestAnimationFrame(tick);
    },

    async choose(f) {
      const r = run, q = r && r.q; if (!r || r.dead || r.busy || !q || q.done) return;
      q.done = true; r.busy = true; game.state = 'busy'; cancelAnimationFrame(r.raf);
      $('od-timer').classList.remove('on');
      const ok = f === q.oddEl, tok = r.token, alive = () => run === r && r.token === tok && !r.dead;
      if (f) { f.classList.add(ok ? 'right' : 'wrong'); f.insertAdjacentHTML('beforeend', `<b class="od-mark">${ok ? '✓' : '✗'}</b>`); }
      if (ok) {
        KQ.Audio.play('correct'); KQ.Audio.play('yay');
        r.score++; r.streak = (r.streak || 0) + 1;
        const fr = f.getBoundingClientRect(); KQ.Coins.earn(COINS, fr.left + fr.width / 2, fr.top);
      } else {
        KQ.Audio.play('wrong'); if (navigator.vibrate) navigator.vibrate(60); r.streak = 0;
        const god = game.store.data.settings.dev && game.store.data.settings.godMode;
        if (!god) { r.hearts--; r.justLost = true; }
      }
      this.drawHud();
      // first the answer is shown and said, only then Tom's ship comes to smash the odd flag
      if (!ok) q.oddEl.classList.add('reveal');
      await sleep(500); if (!alive()) return;
      await KQ.Voice.say(q.c.he + '!'); if (!alive()) return;   // the name again
      await KQ.Voice.say(game.fresh(ok ? 'success' : 'failure', CFG().messages[ok ? 'success' : 'failure'])); if (!alive()) return;
      await sleep(250); if (!alive()) return;
      await this.smash(q.oddEl); if (!alive()) return;
      if (r.hearts <= 0) return this.gameOver();
      if (ok && r.score % PER_PLANET === 0) { await this.reachPlanet(r.score / PER_PLANET); if (!alive()) return; }
      await KQ.Ach.flush(); if (!alive()) return;
      await this.fadeOut(); if (!alive()) return;
      this.round();
    },

    // Tom's ship comes from off the screen, crashes into the odd flag and it breaks into 6 pieces
    smash(target) {
      return new Promise((res) => {
        const s = $('od-ship'), t = target.getBoundingClientRect(), tx = t.left + t.width / 2, ty = t.top + t.height / 2;
        const W = innerWidth, H = innerHeight, side = pick(['l', 'r', 't', 'b']);
        const from = side === 'l' ? [-160, rand(0.2, 0.8) * H] : side === 'r' ? [W + 160, rand(0.2, 0.8) * H] : side === 't' ? [rand(0.1, 0.9) * W, -140] : [rand(0.1, 0.9) * W, H + 140];
        const dx = tx - from[0], dy = ty - from[1], len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
        const to = [tx + ux * (W + H), ty + uy * (W + H)];
        const ang = Math.atan2(dy, dx) * 180 / Math.PI, flip = Math.abs(ang) > 90;
        s.classList.toggle('to-left', flip);
        const rot = flip ? ang - 180 : ang;
        const place = (x, y) => { s.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${rot}deg)`; };
        s.classList.add('go'); place(...from); KQ.Audio.play('launch');
        const t0 = performance.now(), D1 = 1240, D2 = 1400;   // half speed let hit = false;
        const step = (now) => {
          if (!run) return res();
          const p = Math.min(1, (now - t0) / D1);
          if (!hit) {
            const e = p * p;                                    // speeding up into the flag
            place(from[0] + dx * e, from[1] + dy * e);
            if (p >= 1) { hit = true; this.shatter(target, ux, uy); setTimeout(res, 1100); }
          } else {
            const q2 = Math.min(1, (now - t0 - D1) / D2);
            place(tx + (to[0] - tx) * q2, ty + (to[1] - ty) * q2);
            if (q2 >= 1) { s.classList.remove('go'); return; }
          }
          requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    },
    shatter(f, ux, uy) {
      const r = f.getBoundingClientRect(), img = f.querySelector('img'), cs = img.style.cssText;
      KQ.Audio.play('boom'); KQ.FX.burst(r.left + r.width / 2, r.top + r.height / 2, '#ffd23f', 30); KQ.FX.burst(r.left + r.width / 2, r.top + r.height / 2, '#ffffff', 20);
      for (let k = 0; k < 6; k++) {
        const c = k % 3, row = Math.floor(k / 3), pw = r.width / 3, ph = r.height / 2;
        const p = document.createElement('div'); p.className = 'od-piece';
        Object.assign(p.style, { left: r.left + c * pw + 'px', top: r.top + row * ph + 'px', width: pw + 'px', height: ph + 'px' });
        p.innerHTML = `<span style="left:${-c * pw}px;top:${-row * ph}px;width:${r.width}px;height:${r.height}px"><img src="${img.src}" style="${cs}" alt=""></span>`;
        document.body.appendChild(p);
        const vx = (c - 1) * rand(90, 200) + ux * rand(120, 260), vy = (row - 0.5) * rand(120, 240) + uy * rand(120, 260) - 60;
        p.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${vx}px, ${vy}px) rotate(${rand(-260, 260)}deg) scale(.6)`, opacity: 0 }], { duration: rand(1100, 1500), easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' }).onfinish = () => p.remove();
      }
      f.classList.add('smashed');
    },
    fadeOut() {
      const g = $('od-grid'); g.classList.remove('in'); g.classList.add('out'); KQ.Audio.play('whoosh');
      return sleep(900);
    },

    async reachPlanet(n) {   // 1 = Mercury (it starts at the Sun)
      const r = run, list = CFG().milestones;
      if (n > list.length) {
        KQ.FX.fireworks(innerWidth / 2, innerHeight * 0.35); KQ.Audio.play('record');
        return this.gameOver(true);
      }
      const moon = this.moons()[n - 1], ms = Object.assign({}, list[n - 1], { moon });
      const had = game.store.hasMoon(moon.id);
      KQ.Coins.earn(KQ.SHOP.earn.milestone);
      game.store.addMoon(moon.id);
      if (!had) r.moons.push(moon);
      document.body.classList.add('lt-journey');
      game.state = 'busy';
      await KQ.Space.journey(ms, had, $('moons-pill'));
      document.body.classList.remove('lt-journey');
      if (run !== r) return;
      this.drawHud();
      if (n === list.length) return this.reachPlanet(n + 1);
    },

    gameOver(finished) {
      const r = run; if (!r) return;
      r.busy = true; game.state = 'over'; cancelAnimationFrame(r.raf);
      const d = game.store.data, best = d.oddBest || 0, rec = r.score > best && r.score > 0;
      if (rec) d.oddBest = r.score;
      game.store.save();
      if (rec) { KQ.Audio.play('record'); KQ.FX.confetti(innerWidth / 2, innerHeight * 0.3, 100, 1.3); KQ.Voice.line('newRecord'); }
      else if (!finished) KQ.Voice.line('gameOver');
      const A = KQ.Art, o = $('od-over');
      o.innerHTML = `<div class="modal-card"><h2>${finished ? 'סיימת את כל המסע!' : r.score >= 20 ? 'איזו עין חדה!' : 'המשחק הסתיים!'}</h2>
        <div class="go-score">${A.ICON.star}<span>${r.score}</span></div>
        ${rec ? '<div class="go-line rec">שיא חדש!</div>' : `<div class="go-line">השיא שלי: ${d.oddBest || 0}</div>`}
        <div class="go-moons">${r.moons.map((m) => A.moon(m)).join('')}</div>
        <div class="modal-actions"><button class="btn play" id="od-again">${A.ICON.play}<span>שוב!</span></button>
        <button class="btn small purple" id="od-home">${A.ICON.home}<span>תפריט</span></button></div></div>`;
      o.hidden = false;
      $('od-again').onclick = () => { KQ.Audio.play('click'); this.start(); };
      $('od-home').onclick = () => { KQ.Audio.play('click'); this.close(); };
    },
    _run() { return run; },
  };
  window.KQ = window.KQ || {};
  window.KQ.Odd = Odd;
})();
