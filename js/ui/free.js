/* Free Travel ("מסביב לעולם – טיול חופשי"): no questions, no hearts. Tom turns the globe, taps
   any country, his spaceship flies there and a small card shows the flag, capital, languages and
   continent, with Hebrew narration. Visits are stamped into a personal passport (kept separate
   from quiz progress). Includes search, a surprise-me dice and little landmark discoveries. */
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CONT_NAMES = { africa: 'אפריקה', europe: 'אירופה', asia: 'אסיה', namerica: 'צפון אמריקה', samerica: 'דרום אמריקה', oceania: 'אוסטרליה' };
  const DEFINITE = new Set(['va', 'mv', 'do', 'ph']); // names that start with the article ה
  let game, map, current = null, landmarkEls = [], busy = false;

  const to = (c) => 'ל' + (DEFINITE.has(c.c) ? c.he.slice(1) : c.he);
  const inCont = (cont) => cont.split(' ו').map((p, i) => (i ? 'וב' : 'ב') + p).join(' ');
  function langSentence(langs) {
    if (!langs.length) return '';
    if (langs.length === 1) return `השפה העיקרית שמדברים שם היא ${langs[0]}.`;
    if (langs.length === 2) return `מדברים שם ${langs[0]} ו${langs[1]}.`;
    return `מדברים שם כמה שפות, למשל ${langs[0]}, ${langs[1]} ו${langs[2]}.`;
  }

  const Free = {
    init(g) {
      game = g; map = g.map;
      const I = KQ.Art.ICON;
      $('free').innerHTML = `
        <div class="free-top">
          <button class="tool round" id="f-home" aria-label="בית">${I.home}</button>
          <div class="tools">
            <div class="seg" id="f-paint"><button data-v="color" aria-label="מדינות בצבעים">${I.palette}</button><button data-v="flags" aria-label="מדינות בדגלים">${I.flag}</button></div>
            <div class="seg" id="f-view"><button data-v="globe" aria-label="גלובוס תלת־ממדי">${I.globe}</button><button data-v="atlas" aria-label="אטלס שטוח">${I.map}</button></div>
            <button class="tool" id="f-search" aria-label="חיפוש מדינה">${I.search}</button>
            <button class="tool dice" id="f-dice" aria-label="הפתיעו אותי">${I.dice}</button>
            <button class="tool" id="f-pass" aria-label="הדרכון שלי">${I.passport}<b id="f-pass-n">0</b></button>
          </div>
        </div>
        <div class="f-hint" id="f-hint"><span class="hand"></span></div>
        <aside class="fcard" id="f-card" hidden></aside>
        <div class="fpanel" id="f-panel" hidden></div>
        <div class="f-reveal" id="f-reveal"></div>`;
      $('f-home').onclick = () => { KQ.Audio.play('click'); game.toMenu(); };
      $('f-paint').querySelectorAll('button').forEach((b) => b.onclick = () => this.setPaint(b.dataset.v === 'flags'));
      $('f-view').querySelectorAll('button').forEach((b) => b.onclick = () => this.setView(b.dataset.v));
      $('f-search').onclick = () => this.openSearch();
      $('f-dice').onclick = () => this.dice();
      $('f-pass').onclick = () => this.openPassport();
    },

    enter() {
      this.seenLm = new Set();
      const s = game.store.data.settings;
      game.mode = 'free'; game.run = null; game.state = 'free';
      // the regular top bar (pause, music, sound, coins, moons) + Tom's passport; the trip's own buttons on the right
      $('hud').hidden = false; $('bar').hidden = true; $('free').hidden = false;
      document.body.classList.add('free-on');
      // the passport in the bar like "my moons": its picture and how many countries are in it
      $('pass-ico').innerHTML = KQ.Art.ICON.passport; $('pass-n').textContent = KQ.Crew.discovered(game).length;
      $('pass-pill').hidden = false; $('pass-pill').onclick = () => { KQ.Audio.play('click'); this.openPassport(); };
      game.applySettings(); game.refreshHud();
      $('dev').hidden = true;
      map.active = true; map.interactive = true; map.highlight = 'outline';
      map.clearPaint(); map.clearTarget();
      map.setMode(s.mapMode || 'globe');
      map.setFlagMode(!!s.flagMap);
      map.setVisited([]); // no dots on visited countries
      map.setInsets({ top: 8, bottom: 8, left: 0, right: 0 });
      map.onTap = (code, x, y) => { if (code) this.select(code); else this.closeCard(); };
      const start = current || game.byCode.il;
      map.jump(map.viewFor(start)); map.jump(map.worldView());
      map.parkShip(start);
      this.syncButtons();
      $('f-hint').classList.toggle('on', !game.store.data.freeUsed);
      KQ.Audio.music('menu');
    },
    exit() {
      this.closeCard(); this.closePanel(); this.clearLandmarks();
      $('free').hidden = true; document.body.classList.remove('free-on');
      $('pass-pill').hidden = true;
      map.onTap = null; map.highlight = 'fill'; map.setVisited([]); map.setFlagMode(false);
    },
    syncButtons() {
      const s = game.store.data.settings;
      $('f-paint').querySelectorAll('button').forEach((b) => b.classList.toggle('on', (b.dataset.v === 'flags') === !!s.flagMap));
      $('f-view').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.v === (s.mapMode || 'globe')));
      $('f-pass-n').textContent = Object.keys(game.store.data.found || {}).length; if ($('pass-n')) $('pass-n').textContent = KQ.Crew.discovered(game).length;
    },
    setPaint(flags) {
      KQ.Audio.play('pop');
      game.store.data.settings.flagMap = flags; game.store.save();
      map.setFlagMode(flags); this.syncButtons();
    },
    setView(mode) {
      KQ.Audio.play('pop');
      game.setMapMode(mode); this.syncButtons();
    },

    // ------------------------------------------------------------------ travel
    async select(code, opts = {}) {
      const c = game.byCode[code]; if (!c) return;
      if (busy && !opts.force) return;
      KQ.Ach.mark('freeCountries', code);   // countries visited in the free trip -> 10 / 20 / 30
      busy = true;
      KQ.Voice.stop();
      $('f-hint').classList.remove('on');
      this.closePanel(); this.clearLandmarks();
      const cardW = this.cardWidth();
      map.setInsets({ right: cardW + 12 });
      this.hideCard();
      map.clearTarget();
      if (opts.surprise) { $('f-reveal').className = 'f-reveal mystery on'; $('f-reveal').textContent = '?'; }
      KQ.Audio.play('whoosh');
      let frame = 0;
      await map.flyTo(map.viewFor(c), {
        fromCountry: current || game.byCode.il, toCountry: c,
        onFrame: (x, y, a, t) => { if (t > 0.05 && t < 0.92 && frame++ % 2 === 0) KQ.FX.trail(x, y, a); },
      });
      current = c;
      map.parkShip(c); map.showTarget(c);
      busy = false;
      // the passport only gets stamps from correct answers in the adventure, not from free travel
      if (!game.store.data.freeUsed) { game.store.data.freeUsed = 1; game.store.save(); }
      const first = false;
      if (opts.surprise) {
        const r = $('f-reveal'); r.className = 'f-reveal on'; r.textContent = c.he;
        KQ.Audio.play('fanfare'); KQ.FX.confetti(innerWidth / 2, innerHeight * 0.35, 60);
        setTimeout(() => r.classList.remove('on'), 1800);
      } else KQ.Audio.play('sparkle');
      this.openCard(c, first);
      this.showLandmarks(c);
      this.syncButtons();
      if (game.store.data.settings.autoNarrate) setTimeout(() => current === c && this.narrate(c), 600);
      this.lastCard = c;
    },
    dice() {
      KQ.Audio.play('boing');
      const visited = game.store.data.found || {};
      const all = game.countries.filter((c) => !current || c.c !== current.c);
      const fresh = all.filter((c) => !visited[c.c]);
      const pool = fresh.length ? fresh : all;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      const d = $('f-dice'); d.classList.remove('roll'); void d.offsetWidth; d.classList.add('roll');
      setTimeout(() => this.select(pick.c, { surprise: true, force: true }), 500);
    },

    // ------------------------------------------------------------------ country card
    cardWidth() { return Math.min(340, Math.max(230, innerWidth * 0.36)); },
    openCard(c, first) {
      this.renderCard($('f-card'), c, { first, onClose: () => this.closeCard() });
    },
    /* The country card (also used in Tom's room). onClose: called by the X button. */
    renderCard(el, c, opts = {}) {
      const m = KQ.META[c.c] || { cap: '', langs: [], cont: CONT_NAMES[c.r] };
      const langs = m.langs.slice(0, 3), more = m.langs.length - langs.length;
      const I = KQ.Art.ICON;
      el.style.width = this.cardWidth() + 'px';
      el.innerHTML = `
        <button class="fc-close" aria-label="סגירה">${I.close}</button>
        <div class="fc-head"><div class="fc-flag"><img src="flags/${c.c}.svg" alt=""></div><h2 class="fc-name">${esc(c.he)}</h2></div>
        <div class="fc-row"><span class="ico">${I.capital}</span><span><small>עיר הבירה</small>${esc(m.cap || '')}</span></div>
        <div class="fc-row"><span class="ico">${I.speech}</span><span><small>${m.langs.length > 1 ? 'שפות' : 'שפה'}</small>${langs.map(esc).join(', ')}${more > 0 ? ` <em>ועוד ${more}</em>` : ''}</span></div>
        <div class="fc-row"><span class="ico">${I.continent}</span><span><small>יבשת</small>${esc(m.cont)}</span></div>
        <button class="speak fc-speak" aria-label="הקראה">${I.speaker}</button>`;
      el.hidden = false; el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
      el.querySelector('.fc-close').onclick = () => { KQ.Audio.play('click'); KQ.Voice.stop(); opts.onClose ? opts.onClose() : (el.hidden = true); };
      el.querySelector('.fc-speak').onclick = () => this.narrate(c, el);
    },
    hideCard() { $('f-card').hidden = true; },
    closeCard() {
      KQ.Voice.stop();
      this.hideCard();
      map.setInsets({ right: 0 });
      map.clearTarget();
      this.clearLandmarks();
      if (current) map.parkShip(current);
    },
    narrationParts(c) {
      const m = KQ.META[c.c] || { langs: [], cont: CONT_NAMES[c.r] };
      const recs = window.KOBI_CONFIG.voice.countryRecordings || {};
      return [
        { text: `${c.he}!`, audio: recs[c.c] || null },
        m.cap ? { text: `עיר הבירה של ${c.he} היא ${m.cap}.` } : null,
        m.langs.length ? { text: langSentence(m.langs) } : null,
        { text: `${c.he} נמצאת ${inCont(m.cont)}.` },
      ].filter(Boolean);
    },
    narrate(c, cardEl) {
      const card = cardEl || $('f-card'), sp = card.querySelector('.fc-speak');
      KQ.Audio.play('click');
      if (sp && sp.classList.contains('talking')) {   // tap again while it reads: stop
        KQ.Voice.stop(); sp.classList.remove('talking'); KQ.Audio.duck(false);
        card.querySelectorAll('.reading').forEach((r) => r.classList.remove('reading')); return;
      }
      sp && sp.classList.add('talking'); KQ.Audio.duck(true);
      const rows = [...card.querySelectorAll('.fc-name, .fc-row')];
      KQ.Voice.sequence(this.narrationParts(c), (i) => {
        rows.forEach((r, j) => r.classList.toggle('reading', j === i));
      }, { rate: 0.85, pause: 120 }).then(() => {
        sp && sp.classList.remove('talking'); KQ.Audio.duck(false);
        rows.forEach((r) => r.classList.remove('reading'));
      });
    },

    // ------------------------------------------------------------------ landmarks
    /* the country's typical animals and foods stand on it; tap one to hear about it.
       At most 4 (2 on a small country), at least one of each kind when the country has both,
       then they take turns (2 and 2), the rest from whichever kind still has some. */
    items(c) {
      const an = ((KQ.COUNTRY_ANIMALS || {})[c.c] || []).map((x) => { const e = typeof x === 'string' ? { id: x } : x, base = KQ.ANIMALS[e.id];
        return base && Object.assign({ type: 'animal', id: e.id }, base, e.fact ? { fact: e.fact } : {}); }).filter(Boolean);
      const fd = ((KQ.COUNTRY_FOODS || {})[c.c] || []).map((id) => KQ.FOODS[id] && Object.assign({ type: 'food', id }, KQ.FOODS[id])).filter(Boolean);
      const max = map.countryPx && map.countryPx(c) < 40 ? 2 : 4;
      const out = [];
      if (an.length) out.push(an.shift()); if (fd.length) out.push(fd.shift());
      let turn = 0;   // then take turns (2 + 2 when both have enough), the rest from whichever still has some
      while (out.length < max && (an.length || fd.length)) {
        const want = turn++ % 2 ? fd : an;
        out.push((want.length ? want : (an.length ? an : fd)).shift());
      }
      return out.slice(0, max);
    },
    showLandmarks(c) {
      const gi = (KQ.GEOINFO || {})[c.c]; if (!gi) return;
      const list = this.items(c), n = list.length, gap = Math.min(78, innerWidth * 0.1);
      list.forEach((a, i) => {
        const el = document.createElement('button');
        el.className = 'landmark animal' + (a.type === 'food' ? ' food' : '');
        el.innerHTML = `<span class="an-emoji">${a.emoji}</span>`;
        el.setAttribute('aria-label', a.name);
        $('overlay').appendChild(el);
        map.addAnchor('lm' + i, [gi[0], gi[1]], el, (i - (n - 1) / 2) * gap, (i % 2) * 14);
        el.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); this.landmarkFact(a, el); });
        landmarkEls.push({ el, key: 'lm' + i });
        el.animate([{ scale: 0 }, { scale: 1.2 }, { scale: 1 }], { duration: 500, delay: 300 + i * 160, easing: 'ease-out', fill: 'backwards' });
      });
    },
    clearLandmarks() {
      landmarkEls.forEach(({ el, key }) => { map.removeAnchor(key); el.remove(); });
      landmarkEls = [];
      document.querySelectorAll('.lm-bubble').forEach((b) => b.remove());
    },
    landmarks() { return landmarkEls.map((l) => l.el); },
    landmarkFact(l, el) {
      // met in the free trip (all trips) -> moons, passport. Marked once its name was said, so a moon
      // it gives comes right after the name (and not in the middle of the next sentence)
      let marked = false;
      const meet = () => { if (marked) return; marked = true; if (l.type === 'food') KQ.Ach.markNow('freeFoods', l.id); else KQ.Ach.markNow('freeAnimals', l.name); };
      KQ.Audio.play('sparkle');
      document.querySelectorAll('.lm-bubble').forEach((b) => b.remove());
      const r = el.getBoundingClientRect();
      const b = document.createElement('div');
      b.className = 'lm-bubble' + (l.id ? ' has-photo' : '');
      b.innerHTML = `<button class="lmb-x" aria-label="סגירה">${KQ.Art.ICON.close}</button><button class="lmb-say" aria-label="להקריא שוב">${KQ.Art.ICON.speaker}</button>
        <div class="lmb-txt"><b>${esc(l.name)}</b>${l.kind ? `<i>${esc(l.kind)}</i>` : ''}<span>${esc(l.fact)}</span></div>
        ${l.id ? `<img class="lmb-photo" src="assets/photos/${l.type === 'food' ? 'fd' : 'an'}-${l.id}.jpg" alt="" onerror="this.parentNode.classList.remove('has-photo'); this.remove()">` : ''}`;
      $('app').appendChild(b);
      // always fully on the screen and below the top toolbar: above the animal if it fits, else below it
      const bar = $('f-pass') ? Math.max(...['f-home', 'f-pass', 'f-paint'].map((id) => $(id) ? $(id).getBoundingClientRect().bottom : 0)) : 0;
      const place = () => {
        const minTop = bar + 8, bh = b.offsetHeight, bw = b.offsetWidth;
        b.style.translate = '0 0';
        b.style.left = Math.max(10, Math.min(innerWidth - bw - 10, r.left + r.width / 2 - bw / 2)) + 'px';
        let top = r.top - 10 - bh;                                   // above
        if (top < minTop) top = r.bottom + 10;                       // no room: below
        top = Math.max(minTop, Math.min(innerHeight - bh - 10, top));
        b.style.top = top + 'px';
      };
      place();
      const ph = b.querySelector('.lmb-photo'); if (ph) ph.addEventListener('load', place);   // the photo makes it taller
      // it stays open until the X, or until another animal / country is chosen
      b.addEventListener('pointerdown', (e) => e.stopPropagation());
      b.querySelector('.lmb-x').onclick = () => { KQ.Audio.play('click'); KQ.Voice.stop(); b.remove(); };
      b.querySelector('.lmb-say').onclick = () => { KQ.Audio.play('click'); read(); };
      KQ.FX.burst(r.left + r.width / 2, r.top + r.height / 2, '#ffd23f', 16);
      const read = () => { KQ.Voice.stop(); KQ.Voice.sequence([{ text: l.name + '!' }, ...(l.kind ? [{ text: l.kind + '.' }] : []), { text: l.fact }], (i) => { if (i !== 0) meet(); }, { rate: 0.88, pause: 350 }); };
      setTimeout(meet, 6000);   // in case the voice is off
      read();
    },

    // ------------------------------------------------------------------ panels: search & passport
    openPanel(html) {
      const p = $('f-panel'); p.innerHTML = `<button class="fc-close" id="fp-close" aria-label="סגירה">${KQ.Art.ICON.close}</button>` + html;
      p.hidden = false; p.classList.remove('in'); void p.offsetWidth; p.classList.add('in');
      $('fp-close').onclick = () => { KQ.Audio.play('click'); this.closePanel(); };
      return p;
    },
    closePanel() { $('f-panel').hidden = true; },
    openSearch() {
      KQ.Audio.play('click');
      const p = this.openPanel(`<div class="fp-search"><span class="ico">${KQ.Art.ICON.search}</span><input id="fp-q" type="search" inputmode="search" autocomplete="off" placeholder="שם של מדינה…" dir="rtl"></div><div class="fp-results" id="fp-results"></div>`);
      const q = $('fp-q'), res = $('fp-results');
      const norm = (s) => s.replace(/[׳'"״\-\s]/g, '').replace(/ך/g, 'כ').replace(/ם/g, 'מ').replace(/ן/g, 'נ').replace(/ף/g, 'פ').replace(/ץ/g, 'צ');
      const show = () => {
        const v = norm(q.value.trim());
        const list = (v ? game.countries.filter((c) => norm(c.he).includes(v)) : game.countries.slice().sort(() => Math.random() - 0.5))
          .sort((a, b) => (v ? norm(a.he).indexOf(v) - norm(b.he).indexOf(v) : 0)).slice(0, 12);
        res.innerHTML = list.map((c) => `<button class="fp-item" data-c="${c.c}"><img src="flags/${c.c}.svg" alt=""><span>${esc(c.he)}</span></button>`).join('');
        res.querySelectorAll('.fp-item').forEach((b) => b.onclick = () => { KQ.Audio.play('click'); this.select(b.dataset.c, { force: true }); });
      };
      q.addEventListener('input', show); show();
      setTimeout(() => q.focus(), 200);
    },
    // the same passport as in Tom's spaceship (countries, animals, foods); here a tap flies there:
    // a country – to it; an animal or a food – to a country that has it (another one, if we are on one already)
    openPassport(tab = 'countries') {
      KQ.Crew.openPassport(game, 'f-panel', null, tab, {
        onClose: () => this.closePanel(),
        onCountry: (code) => { this.closePanel(); this.select(code, { force: true }); },
        onItem: (type, id) => {
          const has = (c) => type === 'food' ? ((KQ.COUNTRY_FOODS || {})[c] || []).includes(id)
            : ((KQ.COUNTRY_ANIMALS || {})[c] || []).some((x) => (typeof x === 'string' ? x : x.id) === id);
          let list = Object.keys(type === 'food' ? KQ.COUNTRY_FOODS || {} : KQ.COUNTRY_ANIMALS || {}).filter((c) => game.byCode[c] && has(c));
          if (list.length > 1 && current) list = list.filter((c) => c !== current.c);
          if (!list.length) return;
          this.closePanel(); this.select(list[Math.floor(Math.random() * list.length)], { force: true });
        },
      });
      const p = $('f-panel'); p.hidden = false;
    },
    current() { return current; },
  };
  window.KQ = window.KQ || {};
  window.KQ.Free = Free;
})();
