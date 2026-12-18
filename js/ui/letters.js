/* Space Letter Adventure (מסע האותיות בחלל): a Hebrew-letters game in outer space.
   A flag and the country's name with one letter missing; three letters float in bubbles. Tom's
   spaceship flies to the right one, beams it up, carries it to the empty slot and the name lights up.
   3 strikes per run (a wrong letter only disables that bubble). Every 5 correct answers the ship
   travels on to the next of the 12 planet stops (the same milestones, journeys and moons as the
   flag quiz). Each correct answer: 1 point + 2 coins. */
(function () {
  const $ = (id) => document.getElementById(id);
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const CFG = () => window.KOBI_CONFIG;
  const PER_PLANET = 5, COINS = 1;

  // ------------------------------------------------------------------ Hebrew letters
  const LETTERS = 'אבגדהוזחטיכלמנסעפצקרשת'.split('');
  const FINALS = 'ךםןףץ'.split('');
  const isLetter = (ch) => /[א-ת]/.test(ch);
  // how each letter is said ("the letter bet!")
  const NAMES = {
    'א': 'אָלֶף', 'ב': 'בֵּית', 'ג': 'גִּימֶל', 'ד': 'דָּלֶת', 'ה': 'הֵא', 'ו': 'וָו', 'ז': 'זַיִן', 'ח': 'חֵית', 'ט': 'טֵית', 'י': 'יוֹד',
    'כ': 'כָּף', 'ל': 'לָמֶד', 'מ': 'מֵם', 'נ': 'נוּן', 'ס': 'סָמֶךְ', 'ע': 'עַיִן', 'פ': 'פֵּא', 'צ': 'צָדִי', 'ק': 'קוֹף', 'ר': 'רֵישׁ',
    'ש': 'שִׁין', 'ת': 'תָּו', 'ך': 'כָף סוֹפִית', 'ם': 'מֵם סוֹפִית', 'ן': 'נוּן סוֹפִית', 'ף': 'פֵא סוֹפִית', 'ץ': 'צָדִי סוֹפִית',
  };
  const letterLine = (ch) => ({ text: 'האות ' + ch + '!', say: 'הָאוֹת ' + NAMES[ch] + '!' });
  // letters that look or sound alike – used more and more as the journey goes on
  const SIMILAR = {
    'ד': 'רך', 'ר': 'דך', 'ב': 'כפ', 'כ': 'בקפ', 'פ': 'בכ', 'ה': 'חת', 'ח': 'הת', 'ת': 'טחה', 'ט': 'תמ', 'ק': 'כ',
    'ו': 'זןי', 'ז': 'וג', 'י': 'ו', 'ס': 'םש', 'ש': 'ס', 'א': 'ע', 'ע': 'אצ', 'צ': 'עז', 'ג': 'נז', 'נ': 'גכ', 'מ': 'ט', 'ל': 'ק',
    'ם': 'סן', 'ן': 'וך', 'ך': 'רן', 'ף': 'ץך', 'ץ': 'ף',
  };

  // ------------------------------------------------------------------ which countries, when
  const FAMOUS = ['il', 'jp', 'cn', 'gr', 'in', 'fr', 'es', 'it', 'ca', 'br', 'eg', 'ru', 'jo', 'pe', 'cu', 'tr', 'nl', 'gb', 'us', 'kr', 'ch', 'th', 'ir', 'iq', 'lb'];
  let game, el, run = null, timers = [];

  function tiers() {
    const all = game.countries.filter((c) => c.he && [...c.he].some(isLetter));
    const t1 = all.filter((c) => FAMOUS.includes(c.c));
    const t2 = all.filter((c) => c.t === 1 && !FAMOUS.includes(c.c));
    const big2 = all.filter((c) => c.t === 2);
    const t3 = big2.filter((c) => c.area >= 300), t4 = big2.filter((c) => c.area < 300).concat(all.filter((c) => c.t === 3));
    return [t1, t2, t3, t4];
  }
  const stageOf = (score) => Math.min(11, Math.floor(score / PER_PLANET));      // 0..11
  const tierOf = (stage) => Math.min(3, Math.floor(stage / 3));                 // 4 tiers of 3 planets
  function nextCountry() {
    const stage = stageOf(run.score), T = run.tiers;
    let tier = tierOf(stage), pool = [];
    for (let k = tier; k >= 0 && !pool.length; k--) pool = T[k].filter((c) => !run.used.has(c.c));
    if (!pool.length) { run.used.clear(); pool = T[tier]; }
    // shorter names first: early in each tier only the shorter half
    const within = (stage % 3) / 2;  // 0, .5, 1
    pool = pool.slice().sort((a, b) => a.he.length - b.he.length);
    const n = Math.max(3, Math.ceil(pool.length * (0.45 + 0.55 * within)));
    const c = pick(pool.slice(0, n));
    run.used.add(c.c);
    return c;
  }
  function makeQuestion(c) {
    const chars = [...c.he];
    const slots = chars.map((ch, i) => i).filter((i) => isLetter(chars[i]));
    const miss = pick(slots), right = chars[miss];
    const stage = stageOf(run.score), final = FINALS.includes(right);
    const base = final ? FINALS.concat('סדוכ'.split('')) : LETTERS;
    const sim = (SIMILAR[right] || '').split('').filter((x) => x !== right);
    const opts = new Set([right]);
    const pSim = 0.1 + stage * 0.075;   // look-alike letters show up more as the journey goes on
    while (opts.size < 3) {
      const useSim = sim.length && Math.random() < pSim;
      const x = useSim ? pick(sim) : pick(base);
      if (x !== right && !(useSim === false && sim.includes(x) && stage < 3)) opts.add(x);
    }
    const options = [...opts].sort(() => Math.random() - 0.5);
    return { c, chars, miss, right, options };
  }

  // ------------------------------------------------------------------ the screen
  const Letters = {
    init(g) { game = g; el = $('letters'); },
    isOn() { return !!run && !run.dead; },
    later(fn, ms) { const t = setTimeout(fn, ms); timers.push(t); return t; },
    clearTimers() { timers.forEach(clearTimeout); timers = []; },

    open(resume) {
      KQ.Audio.unlock(); KQ.Audio.play('click'); KQ.Voice.stop();
      this.start(resume);
    },
    start(resume) {
      this.stop();
      run = { score: 0, hearts: CFG().lives, used: new Set(), tiers: tiers(), busy: false, dead: false, moons: [], token: {} };
      // carry on a journey left in the middle (saved when going back to the menu)
      const sv = game.store.data.savedLetters;
      if (resume && sv) Object.assign(run, { score: sv.score, hearts: sv.hearts, used: new Set(sv.used || []), moons: sv.moons || [] });
      delete game.store.data.savedLetters; game.store.save();
      // the same top bar as the flag quiz (hearts, stars, planet bar, moons, coins, sound, pause, dev)
      game.mode = 'letters'; game.run = run; game.setState('asking');
      document.body.classList.add('letters-on'); $('hud').hidden = false; $('bar').hidden = true; game.applySettings();
      const A = KQ.Art;
      el.innerHTML = `<div class="lt-sky"><div class="lt-stars s1"></div><div class="lt-stars s2"></div><div class="lt-stars s3"></div></div>
        <div class="lt-planet" id="lt-planet"></div>
        <div class="lt-q waiting" id="lt-qbox"><div class="lt-flag" id="lt-flag"></div><div class="lt-word" id="lt-word" dir="rtl"></div>
          <button class="lt-speak" id="lt-speak" aria-label="להקשיב">${A.ICON.speaker}</button></div>
        <div class="lt-bubbles" id="lt-bubbles"></div>
        <div class="lt-ship" id="lt-ship"><div class="lt-beam"></div><div class="flame"><i></i><i></i></div>${A.ship()}</div>
        <div class="lt-over" id="lt-over" hidden></div>`;
      $('lt-speak').onclick = () => { if (run && run.q && !KQ.Voice.busy()) { KQ.Audio.play('click'); KQ.Voice.say(run.q.c.he); } };
      KQ.Screens.show('letters');
      timers.push(setInterval(() => { const b = $('lt-speak'); if (b) b.classList.toggle('busy', KQ.Voice.busy()); }, 200)); // greyed out while the narrator talks
      KQ.Audio.music('game');
      this.drawPlanet(); this.drawHud();
      this.parkShip(true);
      KQ.Screens.announce('מסע האותיות בחלל').then(() => { if (run && !run.dead) this.ask(); });
    },
    stop() {
      this.clearTimers(); document.body.classList.remove('lt-journey'); KQ.Space.skip();
      if (run) { run.dead = true; run.token = {}; }
      run = null;
    },
    close() { game.toMenu(); },
    save() {   // keep an unfinished journey, to continue later from the menu
      const r = run; if (!r || r.dead || r.hearts <= 0 || r.score <= 0 || game.state === 'over') return;
      game.store.data.savedLetters = { score: r.score, hearts: r.hearts, used: [...r.used], moons: r.moons };
      game.store.save();
    },          // back to the home screen (game.toMenu calls leave())
    leave() {
      this.stop(); KQ.Voice.stop();
      document.body.classList.remove('letters-on');
      KQ.Screens.hide('letters'); el.innerHTML = '';
    },
    sync() { if (run) { this.drawPlanet(); this.drawHud(); } },
    devWin() { if (!run || run.busy || !run.q) return; const b = [...$('lt-bubbles').querySelectorAll('.lt-bubble')].find((x) => x.dataset.ch === run.q.right); if (b) this.correct(b); },
    // the letters game's own moons: one per planet, with the planet's first letter
    moons() {
      // named and said the same: "ירח ה־כ׳ של כדור הארץ"
      return CFG().milestones.map((m) => {
        const ch = KQ.MoonNames.letter(m);   // the first letter of the planet's own name (חמה -> ח)
        return { id: 'l-' + m.planet, name: `ירח ה־${ch}׳ של ${KQ.MoonNames.short(m)}`, color: m.moon.color, say: `יָרֵחַ ${'אער'.includes(ch) ? 'הָ' : 'הַ'}${NAMES[ch]} שֶׁל ${KQ.MoonNames.short(m)}`, picture: { letter: ch }, emblem: m.moon.emblem, planetName: m.name, letterMoon: true };
      });
    },

    // the planet of the current stage, big behind everything
    drawPlanet() {   // the journey starts at the Sun; every 5 letters a planet further (Mercury, Venus, ...)
      const n = Math.floor(run.score / PER_PLANET), list = CFG().milestones;
      const id = n === 0 ? 'sun' : list[Math.min(list.length, n) - 1].planet;
      const p = $('lt-planet');
      p.className = 'lt-planet planet-' + id;
      p.innerHTML = id === 'sun' ? KQ.Art.sun() : KQ.Art.planet(id);
    },
    // the shared top bar
    drawHud() { game.refreshHud(); run.justLost = false; el.classList.toggle('dev', !$('dev').hidden); },

    // Tom's ship waits low on the side
    shipHome() { return { x: innerWidth * 0.1, y: innerHeight * 0.62 }; },
    setShip(x, y, a = 0) { const s = $('lt-ship'); s.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${a}deg)`; run.ship = { x, y }; },
    parkShip(now) { const h = this.shipHome(); this.setShip(h.x, h.y, 0); if (now) $('lt-ship').classList.add('idle'); },
    flyShip(x, y, ms) {
      return new Promise((res) => {
        const s = $('lt-ship'), from = run.ship, t0 = performance.now(), tok = run.token;
        s.classList.remove('idle'); s.classList.add('flying');
        const a = Math.max(-25, Math.min(25, Math.atan2(y - from.y, Math.abs(x - from.x) + 1) * 57));
        const step = (now) => {
          if (!run || run.token !== tok) return res();
          const p = Math.min(1, (now - t0) / ms), e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
          const cx = from.x + (x - from.x) * e, cy = from.y + (y - from.y) * e - Math.sin(p * Math.PI) * 30;
          s.classList.toggle('to-left', x < from.x);
          this.setShip(cx, cy, a * (1 - p));
          if (p < 1) requestAnimationFrame(step); else { s.classList.remove('flying', 'to-left'); res(); }   // once there, face the letters (right) again
        };
        requestAnimationFrame(step);
      });
    },

    // ------------------------------------------------------------------ a question
    async ask() {
      if (!run || run.dead) return;
      const r0 = run; await game.unpaused(); if (run !== r0 || run.dead) return;   // another screen is open: the next question waits
      const q = run.q = makeQuestion(nextCountry());
      run.busy = false;
      $('lt-qbox').classList.remove('waiting');
      // the old flag shrinks away, then the new one grows in (loaded first, so it never pops in half-drawn)
      const fl = $('lt-flag'), old = fl.querySelector('img'), src = `flags/${q.c.c}.svg`;
      const pre = new Image(); pre.src = src; const loaded = pre.decode ? pre.decode().catch(() => {}) : Promise.resolve();
      if (old) await fl.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(.1) rotate(-14deg)', opacity: 0 }], { duration: 280, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
      await Promise.race([loaded, sleep(800)]); if (run !== r0 || run.dead) return;
      fl.classList.remove('in');
      fl.innerHTML = `<img src="${src}" alt="">`;
      fl.getAnimations().forEach((a) => a.cancel());
      fl.animate([{ transform: 'scale(.1) rotate(14deg)', opacity: 0 }, { transform: 'scale(1.08) rotate(-2deg)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: 460, easing: 'cubic-bezier(.3,1.2,.5,1)' });
      $('lt-word').className = 'lt-word';
      $('lt-word').innerHTML = q.chars.map((ch, i) => ch === ' ' ? '<span class="lt-gap"></span>'
        : !isLetter(ch) ? `<span class="lt-punct">${esc(ch)}</span>`
        : i === q.miss ? '<span class="lt-slot missing" id="lt-hole"><i>?</i></span>'
        : `<span class="lt-slot">${ch}</span>`).join('');
      // three bubbles at spread-out heights, gently floating
      const B = $('lt-bubbles');
      B.innerHTML = q.options.map((ch, i) => `<button class="lt-bubble b${i}" data-ch="${ch}" style="--d:${(-i * 0.9).toFixed(1)}s;--dy:${Math.round(rand(-14, 14))}px"><span>${ch}</span></button>`).join('');
      B.querySelectorAll('.lt-bubble').forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.tap(b); }));
      KQ.Audio.play('whoosh');
      this.later(() => { if (run && run.q === q && !run.busy) KQ.Voice.say(q.c.he); }, 350);
    },

    tap(b) {
      const r = run; if (!r || r.dead || r.busy || b.disabled || game.state !== 'asking') return;
      const q = r.q, ch = b.dataset.ch;
      if (ch === q.right) return this.correct(b);
      // wrong: shakes red, can't be chosen again, a heart is lost, the question stays
      b.disabled = true; b.classList.add('wrong'); r.streak = 0;
      KQ.Audio.play('buzzer'); if (navigator.vibrate) navigator.vibrate(60);
      const god = game.store.data.settings.dev && game.store.data.settings.godMode;
      if (!god) { r.hearts--; r.justLost = true; game.refreshHud(); r.justLost = false; }
      const m = game.fresh('failure', CFG().messages.failure);
      const said = KQ.Voice.sayLater(450, m, { cut: true });   // after the buzzer
      if (r.hearts <= 0) {   // the last heart: which letter it was (as in מסביב לעולם), and only then the end
        r.busy = true;
        said.then(async () => {
          if (run !== r) return;
          const right = [...$('lt-bubbles').querySelectorAll('.lt-bubble')].find((x) => x.dataset.ch === q.right);
          if (right) right.classList.add('reveal');
          await Promise.race([KQ.Voice.say({ text: 'זו הייתה האות ' + q.right, say: 'זוֹ הָיְתָה הָאוֹת ' + NAMES[q.right] }), sleep(5000)]);
          this.later(() => this.gameOver(), 700);
        });
      }
    },

    async correct(b) {
      const r = run, q = r.q, tok = r.token; r.busy = true;
      const alive = () => run === r && r.token === tok && !r.dead;
      $('lt-bubbles').querySelectorAll('.lt-bubble').forEach((x) => { if (x !== b) x.classList.add('fade'); });
      b.classList.add('chosen');
      KQ.Audio.play('correct');
      // 1) the ship flies over the letter…
      const br = b.getBoundingClientRect(), bx = br.left + br.width / 2, by = br.top + br.height / 2;
      await this.flyShip(bx, Math.max(60, by - br.height * 1.05), 650);
      if (!alive()) return;
      // 2) …and beams it up
      const ship = $('lt-ship'); ship.classList.add('beaming');
      KQ.Audio.play('sparkle');
      const carry = document.createElement('div'); carry.className = 'lt-carry'; carry.textContent = q.right;
      ship.appendChild(carry);
      b.classList.add('beamed');
      const letterSaid = KQ.Voice.say(letterLine(q.right));
      await sleep(700); if (!alive()) return;
      ship.classList.remove('beaming'); b.style.visibility = 'hidden';
      // 3) carries it to the empty slot
      const hole = $('lt-hole'), hr = hole.getBoundingClientRect();
      await this.flyShip(hr.left + hr.width / 2, hr.top - hr.height * 0.95, 800);
      if (!alive()) return;
      // 4) drops it in: it snaps into place
      carry.classList.add('drop'); KQ.Audio.play('pop');
      await sleep(330); if (!alive()) return;
      carry.remove();
      hole.classList.remove('missing'); hole.classList.add('filled'); hole.innerHTML = q.right;
      // 5) the whole name glows green, with sparkles
      $('lt-word').classList.add('win');
      const wr = $('lt-word').getBoundingClientRect();
      KQ.FX.burst(wr.left + wr.width / 2, wr.top + wr.height / 2, '#39d98a', 34);
      KQ.FX.confetti(wr.left + wr.width / 2, wr.top, 30, 0.8);
      r.score++; this.drawHud(); r.streak = (r.streak || 0) + 1; game.statWin('letters', q.c && q.c.c, r.streak);
      KQ.Ach.region(r, q.c, 'letters', 5);
      if (r.streak === 10) KQ.Ach.give('s-lstreak10'); if (r.streak === 20) KQ.Ach.give('s-lstreak20'); if (r.streak === 30) KQ.Ach.give('s-lstreak30');
      KQ.Coins.earn(COINS, hr.left + hr.width / 2, hr.top);
      this.flyShip(this.shipHome().x, this.shipHome().y, 900).then(() => { if (alive()) $('lt-ship').classList.add('idle'); });
      // 6) the name, then a happy line – one after the other, never on top of each other
      const t0 = performance.now();
      await Promise.race([letterSaid, sleep(3500)]); if (!alive()) return;   // "the letter X!" is never cut off by the name
      KQ.Audio.play('tada'); KQ.Audio.play('sparkle');   // the word is whole: glitter and "ta-daa", then its name
      await KQ.Voice.sayLater(500, q.c.he + '!'); if (!alive()) return;
      await KQ.Voice.say(game.fresh('success', CFG().messages.success)); if (!alive()) return;
      await sleep(Math.max(250, 1600 - (performance.now() - t0))); if (!alive()) return; // a moment to enjoy it, even with the voice off
      if (r.score % PER_PLANET === 0) await this.reachPlanet(r.score / PER_PLANET);
      if (alive()) await KQ.Ach.flush();   // moons earned meanwhile
      if (alive()) this.ask();
    },

    // every 5 letters: the same journey to the next planet as in the flag quiz (with its moon)
    async reachPlanet(n) {   // n = planets passed (score / 5): 1 = Mercury (it starts at the Sun)
      const r = run, list = CFG().milestones;
      if (n > list.length) { // past the last planet: the whole solar system is done!
        KQ.FX.fireworks(innerWidth / 2, innerHeight * 0.35); KQ.FX.confetti(innerWidth / 2, innerHeight * 0.3, 120, 1.4); KQ.Audio.play('record');
        await KQ.Voice.say('סיימת את מסע האותיות! כל הכבוד!');
        return this.gameOver(true);
      }
      const moon = this.moons()[n - 1], ms = Object.assign({}, list[n - 1], { moon });   // this game's own moon for that planet
      const had = game.store.hasMoon(moon.id);
      KQ.Coins.earn(KQ.SHOP.earn.milestone);
      game.store.addMoon(moon.id);
      if (!had) r.moons.push(moon);
      document.body.classList.add('lt-journey');   // the space journey shows above this screen
      game.setState('busy');
      await KQ.Space.journey(ms, had, $('moons-pill'));
      game.setState('asking');
      document.body.classList.remove('lt-journey');
      if (run !== r) return;
      this.drawPlanet(); this.drawHud();
      if (n === list.length) return this.reachPlanet(n + 1);   // that was the last planet: the journey is complete
    },

    // ------------------------------------------------------------------ pause & game over
    gameOver(finished) {
      const r = run; if (!r) return;
      r.busy = true; game.state = 'over';
      KQ.Unlock.played('letters');
      const d = game.store.data, best = d.lettersBest || 0, rec = r.score > best && r.score > 0;
      if (rec) d.lettersBest = r.score;
      if (rec && best >= 5) KQ.Ach.give('s-record-letters');   // beat a real record
      game.store.save();
      if (rec) { KQ.Audio.play('record'); KQ.FX.confetti(innerWidth / 2, innerHeight * 0.3, 100, 1.3); KQ.Voice.line('newRecord'); }
      else if (!finished) KQ.Voice.line('gameOver');
      const A = KQ.Art, o = $('lt-over');
      o.innerHTML = `<div class="modal-card"><h2>${finished ? 'סיימת את כל המסע!' : r.score >= 15 ? 'איזה מסע מטורף!' : 'המסע הסתיים!'}</h2>
        <div class="go-score">${A.ICON.star}<span>${r.score}</span></div>
        ${rec ? '<div class="go-line rec">שיא חדש!</div>' : `<div class="go-line">השיא שלי: ${d.lettersBest || 0}</div>`}
        <div class="go-line">אספת ${r.score} אותיות</div>
        <div class="go-moons">${r.moons.map((m) => A.moon(m)).join('')}</div>
        <div class="modal-actions"><button class="btn play" id="lt-again">${A.ICON.play}<span>שוב!</span></button>
        <button class="btn small purple" id="lt-home">${A.ICON.home}<span>תפריט</span></button></div></div>`;
      o.hidden = false;
      $('lt-again').onclick = () => { KQ.Audio.play('click'); this.start(); };
      $('lt-home').onclick = () => { KQ.Audio.play('click'); this.close(); };
    },
    _q() { return run && run.q; },
    _run() { return run; },
    letterLines() { return [...LETTERS, ...FINALS].map(letterLine); }, // for the voice recordings
  };
  window.KQ = window.KQ || {};
  window.KQ.Letters = Letters;
})();
