/* The game run: flying between countries, answering, scoring, hearts, milestones and secret moons. */
(function () {
  const $ = (id) => document.getElementById(id);
  const CFG = () => window.KOBI_CONFIG;
  const rand = (a) => a[Math.floor(Math.random() * a.length)];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function Game() {
    const cfg = CFG();
    this.store = new KQ.Store();
    this.countries = KQ.COUNTRIES
      .filter((c) => !c.x || (cfg.extraCountries || []).includes(c.c))
      .map((c) => Object.assign({}, c, { he: (cfg.nameOverrides || {})[c.c] || c.he }));
    this.byCode = {};
    this.countries.forEach((c) => (this.byCode[c.c] = c));
    this.engine = new KQ.QuestionEngine(this.countries);
    this.map = new KQ.GameMap($('map-host'), $('overlay'));
    this.state = 'idle';
    this.run = null;
    this.bindHud();
    this.applySettings();
    this.refreshHud();
  }
  const G = Game.prototype;

  // ------------------------------------------------------------------ setup
  G.bindHud = function () {
    const I = KQ.Art.ICON;
    $('score-ico').innerHTML = I.star;
    $('moon-ico').innerHTML = KQ.Art.moon({ color: '#ffd23f', emblem: 'star' });
    $('coin-ico').innerHTML = KQ.ShopArt.coin();
    $('btn-speak').innerHTML = I.speaker;
    $('btn-center').innerHTML = I.target;
    $('btn-pause').innerHTML = I.pause;
    $('btn-speak').hidden = !CFG().voice.speakButton;
    $('btn-center').addEventListener('click', () => this.recenter());
    $('moons-pill').addEventListener('click', () => this.openMoons());
    $('progress').addEventListener('click', () => this.openSolar());
    $('dev-star').innerHTML = I.star; $('dev-heart').innerHTML = I.heart;
    // the developer bar folds away to one small button (remembered)
    const fold = (on) => { $('dev').classList.toggle('folded', on); $('dev-fold').textContent = on ? '›' : '‹'; try { localStorage.setItem('kobi-dev-fold', on ? '1' : ''); } catch (e) {} };
    try { fold(!!localStorage.getItem('kobi-dev-fold')); } catch (e) {}
    $('dev-fold').addEventListener('click', () => fold(!$('dev').classList.contains('folded')));
    $('dev').querySelectorAll('button[data-d]').forEach((b) => b.addEventListener('click', () => this.devScore(+b.dataset.d)));
    $('dev-win').addEventListener('click', () => { // dev: answer the current country correctly
      if (this.mode === 'letters') return KQ.Letters.devWin();
      if (this.mode === 'odd') return KQ.Odd.devWin();
      if (this.mode === 'catch') return KQ.Catch.devWin();
      const r = this.run; if (!r || this.state !== 'asking') return;
      this.answer(r.target.c, $('cards').querySelector(`[data-c="${r.target.c}"]`));
    });
    $('dev-egg').addEventListener('click', () => { // dev: trigger a random surprise right now
      KQ.Audio.play('click');
      const r = Math.random();
      if (r < 0.35) KQ.Pets.encounter(); else if (r < 0.75) KQ.Guests.random(); else if (r < 0.88) KQ.Eggs.shootingStar(); else KQ.Eggs.ufo();
    });
    $('dev-coins').addEventListener('click', (e) => { KQ.Coins.earn(50, e.clientX, e.clientY); KQ.Audio.play('coin'); });   // dev: +50 coins
    $('dev-god').addEventListener('click', () => { // dev: God mode – wrong answers cost no hearts
      const s = this.store.data.settings; s.godMode = !s.godMode; this.store.save();
      KQ.Audio.play('click'); this.applySettings();
    });
    $('dev').querySelectorAll('button[data-h]').forEach((b) => b.addEventListener('click', () => this.devHearts(+b.dataset.h)));
    $('btn-sfx').innerHTML = I.sfx;
    $('btn-music').innerHTML = I.note;
    $('btn-speak').addEventListener('click', () => this.readNames());
    $('btn-pause').addEventListener('click', () => this.pause());
    // settings from the top bar (sound and music switches are there now): the game holds still meanwhile
    $('btn-settings').innerHTML = I.gear;
    $('btn-settings').addEventListener('click', () => this.openSettingsHere());
    $('btn-sfx').addEventListener('click', () => this.toggle('sfx'));
    $('btn-music').addEventListener('click', () => this.toggle('music'));
  };
  G.openSettingsHere = function () {
    const playing = (this.run || this.mode === 'catch') && ['asking', 'busy', 'flying'].includes(this.state);
    if (playing) { KQ.Voice.pause(); this.prevState = this.state; this.state = 'paused'; }
    KQ.Screens.openSettings(this, () => { if (playing && this.state === 'paused') this.resume(); });
  };
  G.toggle = function (k) {
    const s = this.store.data.settings;
    s[k] = !s[k];
    if (k === 'sfx') s.voice = s.sfx;   // the speaker button: all the sound except the music (effects and the voice)
    this.store.save(); this.applySettings();
    KQ.Audio.play('click');
  };
  G.applySettings = function () {
    const s = this.store.data.settings;
    KQ.Audio.setSfx(s.sfx); KQ.Audio.setMusic(s.music); KQ.Voice.setEnabled(s.voice);
    $('btn-sfx').classList.toggle('muted', !s.sfx);   // (effects off = muted look, even when the narrator still talks)
    $('dev').hidden = !s.dev || this.mode === 'free';
    $('dev-god').classList.toggle('on', !!(s.dev && s.godMode));
    $('btn-music').classList.toggle('muted', !s.music);
  };
  G.moonCount = function () {
    const cfg = CFG();
    const ids = [...cfg.milestones.map((m) => m.moon.id), ...cfg.secretMoons.map((m) => m.id), ...KQ.Letters.moons().map((m) => m.id), ...KQ.Odd.moons().map((m) => m.id), ...KQ.Catch.moons().map((m) => m.id)];
    return ids.filter((id) => this.store.hasMoon(id)).length;
  };
  G.refreshHud = function () {
    const r = this.run, lives = CFG().lives;
    const hearts = r ? r.hearts : lives;
    // remember when a heart was lost (by the score then): a new heart comes only a couple of turns later
    if (r) { if (r.heartsSeen != null && r.hearts < r.heartsSeen) r.lossScore = r.score || 0; r.heartsSeen = r.hearts; }
    $('hearts').innerHTML = Array.from({ length: Math.max(lives, hearts) }, (_, i) => `<span class="${i === hearts && r && r.justLost ? 'lost' : ''}">${i < hearts ? KQ.Art.ICON.heart : KQ.Art.ICON.heartEmpty}</span>`).join('');
    $('score').textContent = r ? r.score : 0;
    // the record of this game, beside the stars (a trophy and the number)
    { const d = this.store.data, b = { quiz: d.best, catch: d.catchBest, letters: d.lettersBest, odd: d.oddBest }[this.mode] || 0;
      $('best').textContent = b;
      if (!$('best-ico').firstChild) $('best-ico').innerHTML = KQ.Art.ICON.trophy; }
    $('moons').textContent = this.moonCount();
    const EVERY = { letters: 5, odd: 10, catch: 15 }, fromSun = !!EVERY[this.mode];   // these games start at the Sun
    const every = EVERY[this.mode] || CFG().milestoneEvery, score = r ? r.score : 0;
    $('progress-fill').style.width = ((score % every) / every) * 100 + '%';
    const ms = fromSun ? CFG().milestones[Math.min(11, Math.floor(score / every))] : this.milestoneFor(Math.floor(score / every) + 1);
    { // every game: the bar starts from where Tom is now – the Sun at the start, then the last planet he reached
      const from = $('progress').querySelector('.from'), n = Math.floor(score / every), L = CFG().milestones;
      const last = n === 0 ? null : fromSun ? L[Math.min(L.length, n) - 1] : this.milestoneFor(n);
      from.classList.add('lt-from');
      from.innerHTML = last ? KQ.Art.planet(last.planet) : KQ.Art.sun();
    }
    $('next-planet').innerHTML = ms.secret && !this.store.hasMoon(ms.moon.id) ? KQ.Art.moon(ms.moon, { locked: true }) : KQ.Art.planet(ms.planet);
  };
  // each game's own records (for "השיאים שלי"): longest streak, countries met in it, stars in total
  G.gstat = function (mode) {
    const d = this.store.data; d.gstat = d.gstat || {};
    if (!d.gstat[mode]) d.gstat[mode] = mode === 'quiz'   // מסביב לעולם: what was counted before goes in
      ? { streak: d.bestStreak || 0, total: d.totalCorrect || 0, found: Object.assign({}, d.found || {}) }
      : { streak: 0, total: 0, found: {} };
    return d.gstat[mode];
  };
  G.statWin = function (mode, code, streak) {
    const g = this.gstat(mode);
    g.total++; if (code) g.found[code] = 1; g.streak = Math.max(g.streak, streak || 0);
  };
  G.milestoneFor = function (n) { // n = 1-based milestone number; loops after the last one
    const list = CFG().milestones;
    return list[(n - 1) % list.length];
  };

  // ------------------------------------------------------------------ flow
  G.startFromMenu = function (resume) {
    if (this._starting) return;               // ignore accidental double taps
    this._starting = true; setTimeout(() => (this._starting = false), 1200);
    KQ.Audio.unlock(); KQ.Audio.play('click');
    const s = this.store.data.settings;
    if (s.fullscreen && !KQ.appFull()) {
      const d = document.documentElement;
      const req = d.requestFullscreen || d.webkitRequestFullscreen;
      if (req && !document.fullscreenElement) {
        try {
          const p = req.call(d, { navigationUI: 'hide' });
          if (p && p.then) p.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {})).catch(() => {});
        } catch (e) { /* not allowed here */ }
      }
    }
    KQ.Screens.hide('menu');
    setTimeout(() => { this.map.resize(); this.start(resume); }, 120);
  };

  // the biggest countries in the world (by area) – 5 of them in one journey give ירח הענקיות
  const HUGE = new Set(['ru', 'ca', 'us', 'cn', 'br', 'au', 'in', 'ar', 'kz', 'dz', 'cd', 'sa', 'mx', 'id', 'sd', 'ly', 'ir', 'mn']);
  G.start = function (resume) {
    const home = this.byCode.il || this.countries[0];
    this.run = {
      score: 0, hearts: CFG().lives, streak: 0, maxStreak: 0, heartsLost: 0,
      africa: 0, tiny: 0, huge: 0, cont: {}, used: new Set(), moons: [], prevBest: this.store.data.best,
      recordShown: false, answers: 0, last: home, justLost: false,
    };
    // carry on a journey that was left in the middle (saved when going back to the menu)
    const sv = this.store.data.savedRun;
    if (resume && sv) {
      Object.assign(this.run, sv, { used: new Set(sv.used || []), last: this.byCode[sv.last] || home, justLost: false });
    }
    delete this.store.data.savedRun; this.store.save();
    this.unseen = this.store.unseenSet(this.countries.map((c) => c.c));
    KQ.Celebrations.resetRun();
    $('hud').hidden = false; $('bar').hidden = false;
    $('cards').classList.remove('in'); $('cards').innerHTML = '';
    if (this.mode === 'free') KQ.Free.exit();
    this.mode = 'quiz';
    this.map.active = true;
    this.map.setMode(this.store.data.settings.mapMode || 'globe');
    this.map.onTap = null;
    this.map.highlight = 'fill';
    this.map.setFlagMode(false);
    this.map.setVisited([]);
    this.map.setInsets({ top: $('hud').getBoundingClientRect().bottom || 50, bottom: innerHeight - ($('bar').getBoundingClientRect().top || innerHeight - 130), left: 0, right: 0 });
    this.map.clearTarget();
    this.map.clearPaint();
    this.map.jump(this.map.worldView());
    this.map.parkShip(home);
    this.refreshHud();
    KQ.Audio.music('game');
    if (this.store.data.games === 0) KQ.Voice.line('welcome');
    else KQ.Screens.announce('מסביב לעולם');
    this.nextQuestion();
  };

  G.nextQuestion = async function () {
    const r = this.run;
    this.state = 'flying';
    this.map.interactive = false;
    $('cards').classList.remove('in');
    this.map.clearTarget();
    const target = this.engine.pickTarget(r.score, r.used, this.unseen);
    r.used.add(target.c);
    this.unseen.delete(target.c);
    if (!this.unseen.size) this.unseen = new Set(this.countries.map((c) => c.c));
    this.store.data.asked[target.c] = (this.store.data.asked[target.c] || 0) + 1;
    this.store.save();
    r.target = target;
    r.options = this.engine.pickOptions(target, r.score);
    this.renderCards();
    KQ.Audio.play('whoosh');
    let frame = 0;
    await this.map.flyTo(this.map.viewFor(target), {
      fromCountry: r.last, toCountry: target,
      onFrame: (x, y, a, t) => { if (t > 0.05 && t < 0.92 && frame++ % 2 === 0) KQ.FX.trail(x, y, a); },
    });
    if (this.run !== r) return;
    // the 3 flags are drawn before the cards come up (no empty white card while a flag loads)
    const imgs = [...$('cards').querySelectorAll('img')];
    await Promise.race([Promise.all(imgs.map((im) => (im.decode ? im.decode().catch(() => {}) : null))), sleep(900)]);
    if (this.run !== r) return;
    if (this.state === 'paused') { r.pendingArrive = true; return; }
    this.arrive();
  };

  G.arrive = function () {
    const r = this.run, target = r.target;
    this.map.showTarget(target);
    this.map.parkShip(target);
    this.map.interactive = true;
    r.last = target;
    $('cards').classList.add('in');
    this.state = 'asking';
    const sp = $('btn-speak'); sp.classList.remove('hint'); void sp.offsetWidth; sp.classList.add('hint');
    if (CFG().voice.autoReadNames) setTimeout(() => this.state === 'asking' && this.readNames(), 500);
  };

  G.renderCards = function () {
    const r = this.run;
    $('cards').innerHTML = r.options.map((code) => {
      const c = this.byCode[code];
      return `<button class="card" data-c="${code}"><span class="flag"><img src="flags/${code}.svg" alt="" draggable="false"></span><span class="name">${c.he}</span></button>`;
    }).join('');
    $('cards').querySelectorAll('.card').forEach((b) => b.addEventListener('click', () => this.answer(b.dataset.c, b)));
    requestAnimationFrame(() => this.fitNames());
  };
  // a long country name gets smaller letters (one line), so every flag stays the same size
  G.fitNames = function () {
    $('cards').querySelectorAll('.card .name').forEach((n) => {
      n.style.fontSize = '';
      let fs = parseFloat(getComputedStyle(n).fontSize);
      for (let k = 0; k < 25 && n.scrollWidth > n.clientWidth + 1 && fs > 9; k++) { fs *= 0.93; n.style.fontSize = fs + 'px'; }
    });
  };

  G.readNames = function () {
    if (this.state !== 'asking') return;
    KQ.Audio.play('click');
    const r = this.run, cards = [...$('cards').children], sp = $('btn-speak');
    const recs = CFG().voice.countryRecordings || {};
    sp.classList.add('talking'); KQ.Audio.duck(true);
    KQ.Voice.sequence(r.options.map((code) => ({ text: this.byCode[code].he, audio: recs[code] || null })), (i) => {
      cards.forEach((c, j) => c.classList.toggle('reading', j === i));
      if (i === -1) { sp.classList.remove('talking'); KQ.Audio.duck(false); }
    }).then(() => { sp.classList.remove('talking'); KQ.Audio.duck(false); cards.forEach((c) => c.classList.remove('reading')); });
  };

  G.showMsg = function (text, kind) {
    const m = $('msg');
    m.textContent = text; m.className = kind; void m.offsetWidth; m.className = kind + ' show';
  };
  // a caption that stays on screen until its line has been said (then fades)
  G.holdMsg = function (text, kind, said) {
    // it appears when the voice actually starts (not before), and goes when she stops
    const m = $('msg'), tok = this._msgTok = {};
    const show = () => { if (this._msgTok !== tok) return; m.textContent = text; m.className = kind; void m.offsetWidth; m.className = kind + ' hold'; };
    const end = () => { if (this._msgTok === tok) m.className = kind + ' out'; };
    Promise.race([(said && said.started) || Promise.resolve(), sleep(2500)]).then(() => {
      show();
      Promise.all([Promise.race([Promise.resolve(said), sleep(9000)]), sleep(700)]).then(end);
    });
  };
  // nothing else can be tapped until the narrator has finished
  G.lockUntilSaid = function (said) {
    const r = this.run; if (!r) return;
    r.lockUntil = Infinity; document.body.classList.add('answer-lock');
    Promise.race([Promise.resolve(said), sleep(9000)]).then(() => { r.lockUntil = 0; document.body.classList.remove('answer-lock'); });
  };
  G.banner = function (text) {
    const b = document.createElement('div'); b.className = 'banner'; b.textContent = text;
    $('app').appendChild(b); setTimeout(() => b.remove(), 2300);
  };

  G.answer = function (code, el) {
    if (this.state !== 'asking') return;
    const r = this.run;
    if (r.lockUntil && performance.now() < r.lockUntil) return;
    KQ.Voice.stop(); KQ.Audio.duck(false);
    $('btn-speak').classList.remove('talking');
    [...$('cards').children].forEach((c) => c.classList.remove('reading'));
    if (code === r.target.c) this.onCorrect(el);
    else this.onWrong(el);
  };

  G.onCorrect = async function (el) {
    const r = this.run, t = r.target, d = this.store.data, cfg = CFG();
    this.state = 'busy';
    el.classList.add('right');
    // (the success sound – glitter and ta-daa – is in successFx)
    const rc = el.getBoundingClientRect();
    KQ.FX.confetti(rc.left + rc.width / 2, rc.top + 10, 46);
    KQ.Coins.earn(KQ.SHOP.earn.correct, rc.left + rc.width / 2, rc.top + rc.height / 2);
    r.score++; r.streak++; r.answers++; r.maxStreak = Math.max(r.maxStreak, r.streak); r.justLost = false;
    this.statWin('quiz', t.c, r.streak);
    if (t.r === 'africa') r.africa++;
    if (t.t === 3) r.tiny++;
    if (HUGE.has(t.c)) r.huge = (r.huge || 0) + 1;
    r.cont = r.cont || {}; r.cont[t.r] = (r.cont[t.r] || 0) + 1;
    d.totalCorrect++; d.found[t.c] = (d.found[t.c] || 0) + 1;
    d.bestStreak = Math.max(d.bestStreak, r.streak);
    this.store.save();
    this.refreshHud();
    const sn = $('score'); sn.classList.remove('bump'); void sn.offsetWidth; sn.classList.add('bump');
    this.map.showLabel(t.he);
    const m = this.fresh('success', cfg.messages.success);
    const fx = this.successFx(el, t, m);   // flips while the country is said, then the ship carries the flag home

    // ----- secrets & records (conditions for config.secretMoons)
    const secrets = [];
    if (t.c === 'il') secrets.push('s-home');
    if (r.africa === 10) secrets.push('s-africa');
    if (r.tiny === 5) secrets.push('s-tiny');
    if (r.huge === 5) secrets.push('s-huge');
    const CONT_GOAL = { europe: 's-europe', asia: 's-asia' };
    if (CONT_GOAL[t.r] && r.cont[t.r] === 10) secrets.push(CONT_GOAL[t.r]);
    if ((t.r === 'namerica' || t.r === 'samerica') && (r.cont.namerica || 0) + (r.cont.samerica || 0) === 10) secrets.push('s-america');   // north and south together
    if (r.streak === 10) secrets.push('s-streak10');
    if (r.streak === 30) secrets.push('s-streak');
    if (r.streak === 50) secrets.push('s-streak50');
    if (this.countries.every((c) => d.found[c.c])) secrets.push('s-world');
    const every = cfg.milestoneEvery;
    const isMilestone = r.score % every === 0;
    let record = false;
    if (!r.recordShown && r.prevBest >= 5 && r.score > r.prevBest) { r.recordShown = true; record = true; secrets.push('s-record'); }
    if (r.streak > 0 && r.streak % 10 === 0 && !isMilestone) setTimeout(() => { this.banner(`רצף ${r.streak}!`); KQ.Audio.play('sparkle'); }, 700);

    await fx;
    if (this.run !== r) return;
    if (record) {
      this.banner('שיא חדש!'); KQ.Audio.play('record'); KQ.Voice.line('newRecord');
      KQ.FX.confetti(innerWidth / 2, innerHeight * 0.4, 80, 1.3);
      await sleep(1900);
    }
    if (this.run !== r) return;
    if (isMilestone) await this.milestone(r.score / every);
    secrets.push(...KQ.Ach.take());   // achievement moons earned meanwhile (coins, passport...)
    for (const id of secrets) {
      if (this.run !== r) return;
      if (this.store.hasMoon(id)) continue;
      const moon = cfg.secretMoons.find((s) => s.id === id);
      if (!moon) continue;
      this.store.addMoon(id); r.moons.push(moon);
      await KQ.Screens.reveal(moon);
      this.refreshHud();
    }
    if (this.run !== r) return;
    if (!isMilestone && !secrets.length && this.run === r) KQ.Celebrations.maybe(r.answers);
    if (this.run === r && this.state !== 'paused') this.nextQuestion();
    else if (this.run === r) r.resumeNext = true;
  };

  /* Celebration on every correct answer:
     1. while the narrator says the country, the ship does flips with confetti;
     2. while she says the praise, the ship flies to the flag on the answer card, picks it up,
        carries it to the country and drops it there – the country is painted with its flag,
        shockwave rings pop and stars zoom into the score.
     Resolves when both lines were said and the flag is home. */
  G.successFx = async function (cardEl, c, m) {
    const map = this.map, FX = KQ.FX, A = KQ.Audio, r = this.run;
    const recs = CFG().voice.countryRecordings || {};
    A.play('tada');   // glitter and "ta-daa", half a second before the country's name
    const real = map.ship, rr = (real.querySelector('.ship-svg') || real).getBoundingClientRect();
    const [sx, sy] = [rr.left + rr.width / 2, rr.top + rr.height / 2];
    const fl = document.createElement('div');
    fl.className = 'ship-flyer'; fl.innerHTML = KQ.Art.ship();
    Object.assign(fl.style, { left: sx + 'px', top: sy + 'px', width: rr.width + 'px' });
    $('app').appendChild(fl);
    real.style.visibility = 'hidden';
    const done = () => { fl.remove(); real.style.visibility = ''; };
    // 1) flips + confetti while saying the country
    const say1 = KQ.Voice.sayLater(500, { text: c.he + '!', audio: recs[c.c] || null }, { cut: true });
    const flips = fl.animate([
      { transform: 'translate(-50%,-50%) rotate(0) scale(1)' },
      { transform: 'translate(-50%,-110%) rotate(-360deg) scale(1.35)', offset: 0.45 },
      { transform: 'translate(-50%,-70%) rotate(-540deg) scale(1.2)', offset: 0.7 },
      { transform: 'translate(-50%,-50%) rotate(-720deg) scale(1)' },
    ], { duration: 1400, easing: 'ease-in-out' });
    const conf = setInterval(() => { const b = fl.getBoundingClientRect(); FX.confetti(b.left + b.width / 2, b.top + b.height / 2, 14); }, 260);
    A.play('whoosh');
    await Promise.all([say1, flips.finished.catch(() => {})]);
    clearInterval(conf);
    if (this.run !== r) return done();
    // 2) the praise, while the ship fetches the flag and brings it to the country
    const say2 = KQ.Voice.say(m);
    this.holdMsg(m.text, 'good', say2);
    const img = cardEl.querySelector('.flag img'), fr = img.getBoundingClientRect();
    const fx = fr.left + fr.width / 2, fy = fr.top - rr.height * 0.25;
    const fly = (x0, y0, x1, y1, ms, lift) => fl.animate([
      { left: x0 + 'px', top: y0 + 'px' },
      { left: (x0 + x1) / 2 + 'px', top: Math.min(y0, y1) - lift + 'px', offset: 0.5 },
      { left: x1 + 'px', top: y1 + 'px' }], { duration: ms, easing: 'cubic-bezier(.4,0,.4,1)', fill: 'forwards' }).finished.catch(() => {}); // calm glide, no dash
    fl.style.transform = 'translate(-50%,-50%)';
    await fly(sx, sy, fx, fy, 950, 30);
    if (this.run !== r) return done();
    const flag = document.createElement('img');
    flag.src = img.src; flag.className = 'carried-flag'; fl.appendChild(flag);
    img.style.visibility = 'hidden'; A.play('pop');
    const [tx, ty] = map.countryScreen(c);
    await fly(fx, fy, tx, ty - rr.height * 0.45, 1250, 50);
    if (this.run !== r) return done();
    // drop the flag on the country
    flag.animate([{ transform: 'translate(-50%,0) scale(1)', opacity: 1 }, { transform: 'translate(-50%,60%) scale(.2)', opacity: 0 }], { duration: 380, fill: 'forwards' });
    await sleep(320);
    map.paintFlag(c);
    map.solved();
    for (let i = 0; i < 3; i++) {
      const ring = document.createElement('div'); ring.className = 'shock';
      ring.style.left = tx + 'px'; ring.style.top = ty + 'px'; ring.style.animationDelay = i * 0.12 + 's';
      $('overlay').appendChild(ring); setTimeout(() => ring.remove(), 1200);
    }
    FX.burst(tx, ty, '#ffd23f', 26); FX.burst(tx, ty, '#ffffff', 14);
    A.play('pop');
    const sr = $('score').getBoundingClientRect();
    for (let i = 0; i < 5; i++) {
      const st = document.createElement('div'); st.className = 'star-fly'; st.innerHTML = KQ.Art.ICON.star;
      st.style.left = tx + 'px'; st.style.top = ty + 'px';
      $('app').appendChild(st);
      const ox = (Math.random() - 0.5) * 120, oy = -40 - Math.random() * 60;
      st.animate([
        { transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 },
        { transform: `translate(calc(-50% + ${ox}px), calc(-50% + ${oy}px)) scale(1.2)`, opacity: 1, offset: 0.35 },
        { transform: `translate(calc(-50% + ${sr.left + sr.width / 2 - tx}px), calc(-50% + ${sr.top + sr.height / 2 - ty}px)) scale(.5)`, opacity: 0.6 },
      ], { duration: 800 + i * 70, easing: 'ease-in', delay: i * 50 }).onfinish = () => st.remove();
    }
    // back to where the real ship waits
    await sleep(250);   // a short hover over the country, then a quick but calm flight back
    // it speeds up gently and slows down into place, aiming every frame at where the real ship is now
    // (so it never jumps at the end if the map moved a little meanwhile)
    await new Promise((res) => {
      const x0 = tx, y0 = ty - rr.height * 0.45, t0 = performance.now(), ms = 800;
      fl.getAnimations().forEach((a) => { try { a.commitStyles(); } catch (e) {} a.cancel(); });
      const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
      const step = (now) => {
        if (this.run !== r) return res();
        const k = Math.min(1, (now - t0) / ms), e = ease(k);
        const b = (real.querySelector('.ship-svg') || real).getBoundingClientRect();
        const x1 = b.left + b.width / 2, y1 = b.top + b.height / 2;
        const lift = 28 * Math.sin(Math.PI * e);
        fl.style.left = x0 + (x1 - x0) * e + 'px'; fl.style.top = y0 + (y1 - y0) * e - lift + 'px';
        if (k < 1) requestAnimationFrame(step); else res();
      };
      requestAnimationFrame(step);
    });
    done();
    await Promise.race([say2, sleep(4000)]);
  };

  // Center button: fly back to the current country after free panning / zooming
  G.recenter = function () {
    const r = this.run;
    if (!r || !r.target || this.state === 'flying' || this.state === 'paused') return;
    KQ.Audio.play('click');
    this.map.userMoved = false;
    this.map.flyTo(this.map.viewFor(r.target), { duration: 650, ship: false });
  };

  // Dev mode: change the score directly (Settings → מצב מפתח)
  G.devScore = function (delta) {
    const r = this.run;
    if (!r) return;
    r.score = Math.max(0, r.score + delta);
    KQ.Audio.play('click');
    this.refreshHud();
    if (this.mode === 'letters') KQ.Letters.sync();
    if (this.mode === 'odd') KQ.Odd.sync();
    if (this.mode === 'catch') KQ.Catch.sync();
  };

  G.devHearts = function (delta) {
    const r = this.run;
    if (!r) return;
    r.hearts = Math.max(1, Math.min(9, r.hearts + delta));
    KQ.Audio.play('click');
    this.refreshHud();
  };

  G.onWrong = function (el) {
    const r = this.run, cfg = CFG();
    el.classList.add('wrong');
    KQ.Audio.play('buzzer'); setTimeout(() => KQ.Audio.play('heart'), 380);   // a buzzer first, then the "oops" line
    const god = this.store.data.settings.dev && this.store.data.settings.godMode;
    if (!god) { r.hearts--; r.heartsLost++; }
    r.streak = 0; r.justLost = !god;
    this.refreshHud(); r.justLost = false;
    const m = this.fresh('failure', cfg.messages.failure);
    if (r.hearts <= 0) {
      this.state = 'over';
      this.showMsg('אוי! נגמרו הלבבות', 'bad');
      // say which flag it was, and only then end the journey (never cut her off)
      setTimeout(async () => {
        const right = $('cards').querySelector(`[data-c="${r.target.c}"]`);
        right && right.classList.add('reveal');
        this.map.showLabel(r.target.he);
        const t0 = performance.now();
        await Promise.race([KQ.Voice.say('זה היה הדגל של ' + r.target.he), sleep(6000)]);
        await sleep(Math.max(600, 2300 - (performance.now() - t0)));
        if (this.run === r) this.gameOver();
      }, 700);
      return;
    }
    const said = KQ.Voice.sayLater(450, m, { cut: true });
    this.holdMsg(m.text, 'bad', said);
    this.lockUntilSaid(said);
  };

  G.milestone = async function (n) {
    const r = this.run, ms = this.milestoneFor(n);
    this.state = 'busy';
    this.map.interactive = false;
    $('cards').classList.remove('in');
    this.map.clearTarget();
    // take off: zoom out to the whole Earth, then blast into space
    KQ.Audio.play('zoom');
    await this.map.flyTo(this.map.worldView(), { duration: 1100, fromCountry: r.last, onFrame: (x, y, a) => KQ.FX.trail(x, y, a) });
    const had = this.store.hasMoon(ms.moon.id);
    KQ.Coins.earn(KQ.SHOP.earn.milestone);
    this.store.addMoon(ms.moon.id);
    if (!had) r.moons.push(ms.moon);
    await KQ.Space.journey(ms, had, $('moons-pill'));
    this.refreshHud();
    const p = $('moons-pill'); p.classList.remove('bump'); void p.offsetWidth;
    KQ.FX.burst(p.getBoundingClientRect().left + 20, 26, ms.moon.color, 24);
    this.map.parkShip(r.last);
    await sleep(300);
  };

  G.gameOver = function () {
    const r = this.run, d = this.store.data;
    this.state = 'over';
    d.games++;
    KQ.Unlock.played('quiz');
    const newRecord = r.score > d.best && r.score > 0;
    if (newRecord) d.best = r.score;
    this.store.save();
    $('cards').classList.remove('in');
    KQ.Audio.music('menu');
    if (newRecord) { KQ.Audio.play('record'); KQ.FX.confetti(innerWidth / 2, innerHeight * 0.3, 100, 1.3); KQ.Voice.line('newRecord'); }
    else KQ.Voice.line('gameOver');
    KQ.Screens.openGameOver(this, { score: r.score, best: d.best, newRecord, maxStreak: r.maxStreak, moons: r.moons });
  };

  // tapping the moon counter during a run opens the moon collection (the run waits meanwhile)
  G.openMoons = function () {
    // paused with nothing open over the game (a window closed some other way): go on first, never stuck
    if (this.state === 'paused' && !document.querySelector('#pause.on, #settings.on, #confirm.on')) this.resume();
    if (!this.run || this.state === 'over' || this.state === 'paused') return;
    KQ.Audio.play('click'); KQ.Voice.pause();   // the game holds still (the voice too) until it is back
    this.prevState = this.state; this.state = 'paused';
    KQ.Screens.openCollection(this, () => this.resume());
  };

  // tapping the planet bar opens the solar-system route map (the run waits meanwhile)
  G.openSolar = function () {
    // paused with nothing open over the game (a window closed some other way): go on first, never stuck
    if (this.state === 'paused' && !document.querySelector('#pause.on, #settings.on, #confirm.on')) this.resume();
    if (!this.run || this.state === 'over' || this.state === 'paused') return;
    KQ.Audio.play('click'); KQ.Voice.pause();   // (what the space-journey screen says goes on its own channel)
    this.prevState = this.state; this.state = 'paused';
    KQ.Solar.open(this.run.score * CFG().milestoneEvery / ({ letters: 5, odd: 10, catch: 15 }[this.mode] || CFG().milestoneEvery), () => this.resume()); // letters: a planet every 5
  };

  G.pause = function () {
    if (this.mode === 'free' && this.state !== 'paused') {   // the free trip: the same pause window (go on / settings / home)
      KQ.Audio.play('click'); KQ.Voice.pause(); this.prevState = this.state; this.state = 'paused'; KQ.Screens.openPause(this); return;
    }
    // paused with nothing open over the game (a window closed some other way): go on first, never stuck
    if (this.state === 'paused' && !document.querySelector('#pause.on, #settings.on, #confirm.on')) this.resume();
    if (!this.run || this.state === 'over' || this.state === 'paused') return;
    KQ.Audio.play('click');
    KQ.Voice.pause();   // stops where it is; goes on from there on resume
    this.prevState = this.state;
    this.state = 'paused';
    KQ.Screens.openPause(this);
  };
  // a game's own flow sets its state through this: while paused it is kept for when the game goes on
  G.setState = function (st) { if (this.state === 'paused') this.prevState = st; else this.state = st; };
  // waits while the game is paused (a game's flow goes on only after the pause)
  G.unpaused = async function () { while (this.state === 'paused') await new Promise((r) => setTimeout(r, 150)); };
  G.resume = function () {
    const r = this.run;
    KQ.Voice.resume();
    if (this.mode === 'free') { this.state = this.prevState || 'free'; return; }
    this.state = this.prevState === 'flying' ? 'flying' : this.prevState === 'busy' ? 'busy' : 'asking';
    if (r && r.pendingArrive) { r.pendingArrive = false; this.state = 'flying'; this.arrive(); }
    else if (r && r.resumeNext) { r.resumeNext = false; this.nextQuestion(); }
  };
  // globe <-> flat atlas, keeps the current question / country
  G.setMapMode = function (mode) {
    this.store.data.settings.mapMode = mode; this.store.save();
    const focus = this.mode === 'free' ? KQ.Free.current() : this.mode === 'quiz' && this.run && this.run.target;
    this.map.setMode(mode);
    if (focus) { this.map.jump(this.map.viewFor(focus)); this.map.parkShip(focus); }
  };

  // real fullscreen (Fullscreen API) + landscape lock where the browser allows it
  G.setFullscreen = function (on) {
    const d = document.documentElement;
    try {
      if (on && !document.fullscreenElement && !KQ.appFull()) {
        const req = d.requestFullscreen || d.webkitRequestFullscreen;
        const p = req && req.call(d, { navigationUI: 'hide' });
        if (p && p.then) p.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {})).catch(() => {});
      } else if (!on && document.fullscreenElement) {
        (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      }
    } catch (e) { /* not allowed here (e.g. inside an embedded preview) */ }
  };

  G.startFree = function () {
    if (this.store.data.settings.fullscreen) this.setFullscreen(true);
    if (this._starting) return;
    this._starting = true; setTimeout(() => (this._starting = false), 1200);
    KQ.Audio.unlock(); KQ.Audio.play('click');
    KQ.Screens.hide('menu');
    setTimeout(() => { KQ.Free.enter(); KQ.Screens.announce('טיול חופשי'); }, 80);
  };

  // a random line that is neither of the last two said (success / failure kept apart)
  G.fresh = function (kind, list) {
    this.recent = this.recent || {}; const last = this.recent[kind] || [];
    const pool = list.filter((m) => !last.includes(m));
    const m = rand(pool.length ? pool : list);
    this.recent[kind] = [m].concat(last).slice(0, 2);
    return m;
  };
  G.toMenu = function () {
    const r = this.run;
    if (this.mode === 'quiz' && r && r.hearts > 0 && r.answers > 0) { // keep it, to continue later from the menu
      this.store.data.savedRun = { score: r.score, hearts: r.hearts, streak: r.streak, maxStreak: r.maxStreak, heartsLost: r.heartsLost,
        africa: r.africa, tiny: r.tiny, huge: r.huge, cont: r.cont, used: [...r.used], moons: r.moons, prevBest: r.prevBest, recordShown: r.recordShown, answers: r.answers, last: r.last && r.last.c };
      this.store.save();
    }
    if (this.mode === 'free') KQ.Free.exit();
    if (this.mode === 'letters') { KQ.Letters.save(); KQ.Letters.leave(); }
    if (this.mode === 'odd') { KQ.Odd.save(); KQ.Odd.leave(); }
    if (this.mode === 'catch') { KQ.Catch.keep(); KQ.Catch.stop(); KQ.Catch.leaveHud(); KQ.Screens.hide('catch'); }
    this.mode = 'menu';
    this.run = null; this.state = 'idle';
    KQ.Voice.reset();   // leaving the game: nothing it was saying goes on (also a paused line)
    cancelAnimationFrame(this.map.raf);
    $('hud').hidden = true; $('bar').hidden = true;
    this.map.clearTarget();
    this.map.interactive = false;
    this.applySettings();
    KQ.Screens.renderMenu(this);
    KQ.Screens.show('menu');
    KQ.Audio.music('menu');
  };

  // secret moon found by tapping something hidden (pets, eggs): non-blocking discovery animation
  G.awardSecretAt = function (id, x, y) {
    const moon = CFG().secretMoons.find((s) => s.id === id);
    if (!moon || this.store.hasMoon(id)) return false;
    KQ.Coins.at(x, y);
    this.store.addMoon(id);
    if (this.run) this.run.moons.push(moon);
    KQ.Screens.discover(moon, x, y, () => this.refreshHud());
    return true;
  };

  // secret moons outside a run (Saturn taps on the title screen, catching the cats)
  G.awardSecret = function (id, withReveal) {
    const moon = CFG().secretMoons.find((s) => s.id === id);
    if (!moon || this.store.hasMoon(id)) return;
    this.store.addMoon(id);
    if (this.run) this.run.moons.push(moon);
    this.refreshHud();
    if (withReveal) KQ.Screens.reveal(moon);
    else { this.banner(moon.name + '!'); KQ.Audio.play('moon'); KQ.Voice.line('secret'); }
  };

  window.KQ = window.KQ || {};
  window.KQ.Game = Game;
})();
