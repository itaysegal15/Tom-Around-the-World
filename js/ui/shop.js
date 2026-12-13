/* The shop (from the home screen) and the item window shared with the spaceship room.
   Tabs: statues (+ the 7 wonders), flag stickers, colours (room / spaceship). Tap an item to
   see it big, hear about it, and buy it with coins. Completing a set brings a secret moon. */
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const S = () => KQ.SHOP;
  let game, tab = 'statues';

  const TABS = [
    { id: 'statues', name: 'פסלים', ico: () => KQ.LandmarkArt.eiffel },
    { id: 'stickers', name: 'מדבקות', ico: () => KQ.Art.ICON.flag },
    { id: 'colors', name: 'צבעים', ico: () => KQ.Art.ICON.palette },
  ];

  const Shop = {
    init(g) { game = g; },

    // every item, as one shape: { id, kind, name, price, art(), country?, fact? }
    items(kind) {
      const P = S().prices, A = KQ.ShopArt;
      const statue = (k, price) => (x) => Object.assign({}, x, { kind: k, price, photo: x.art, art: () => A.statue(x) });
      if (kind === 'statues') return S().statues.filter((x) => !x.retired).map(statue('statues', P.statue));   // retired ones stay in rooms that own them
      if (kind === 'wonders') return S().wonders.map(statue('wonders', P.wonder));
      if (kind === 'nature') return S().nature.map(statue('nature', P.nature));
      if (kind === 'colors') return S().colors.map((c) => Object.assign({}, c, { kind, price: c.free ? 0 : P.color, art: () => this.swatch(c), id: 'cl-' + c.id, color: c.id, name: c.name }));
      if (kind === 'shipcolors') return S().shipColors.map((c) => Object.assign({}, c, { kind, price: c.free ? 0 : P.color, id: 'sc-' + c.id, color: c.id,
        art: () => `<div class="ship-swatch"><img src="${KQ.ShipPaint.src('ship', c.id)}" alt="" draggable="false"></div>` }));
      // stickers: Israel plus every country Tom has found in the adventure
      const found = Object.keys(game.store.data.found || {});
      const codes = ['il', ...found.filter((c) => c !== 'il' && game.byCode[c]).sort((a, b) => game.byCode[a].he.localeCompare(game.byCode[b].he, 'he'))];
      return codes.map((c) => ({ id: 'sk-' + c, kind: 'stickers', code: c, name: 'מדבקה של ' + game.byCode[c].he, price: P.sticker, art: () => A.sticker(c) }));
    },
    // the sections shown in each tab
    sections(t) {
      if (t === 'statues') return [{ title: 'פסלים מהעולם', kind: 'statues' }, { title: '7 פלאי תבל', kind: 'wonders', note: 'אוספים את כל 7 – ומקבלים ירח סודי!', progress: true },
        { title: '7 פלאי הטבע', kind: 'nature', note: 'אוספים את כל 7 – ומקבלים את ירח חוקר הטבע!', progress: true }];
      if (t === 'colors') return [{ title: 'צבע לחדר בחללית', kind: 'colors' }, { title: 'צבע לחללית', kind: 'shipcolors' }];
      return [{ title: 'מדבקות של מדינות', kind: 'stickers', note: 'כל דגל שתזהה נכון במסע נכנס לחנות המדבקות!' }];
    },
    find(id) { for (const k of ['statues', 'wonders', 'nature', 'stickers', 'colors', 'shipcolors']) { const it = this.items(k).find((x) => x.id === id); if (it) return it; }
      const old = S().statues.find((x) => x.id === id && x.retired);   // a retired statue someone already owns
      return old ? Object.assign({}, old, { kind: 'statues', price: S().prices.statue, photo: old.art, art: () => KQ.ShopArt.statue(old) }) : null; },
    owned(it) { return it.price === 0 || game.store.owns(it.id); },
    current(it) { const d = game.store.data; return it.kind === 'colors' ? (d.wall || 'blue') === it.color : it.kind === 'shipcolors' ? (d.shipColor || 'red') === it.color : false; },
    swatch(c) { return `<div class="swatch" style="--w1:${c.wall[0]};--w2:${c.wall[1]};--f1:${c.floor[0]};--f2:${c.floor[1]};--ln:${c.line}"><i></i></div>`; },
    // how many of a kind Tom owns
    count(kind) { return this.items(kind).filter((x) => this.owned(x)).length; },
    // completed a collection? -> its secret moon
    checkSets(x, y) {
      for (const set of S().sets) {
        const need = set.count === 'all' ? this.items(set.kind).length : set.count;
        const have = set.kind === 'stickers' ? Object.keys(game.store.data.owned).filter((k) => k.startsWith('sk-')).length : this.count(set.kind);
        if (have >= need && !game.store.hasMoon(set.moon)) KQ.Ach.give(set.moon);
      }
    },

    open(g, onClose) {
      game = g || game; this.onClose = onClose || null;
      KQ.Audio.play('click');
      this.render();
      KQ.Screens.show('shop');
      KQ.Voice.say('החנות של ' + window.KOBI_CONFIG.player.nickname + '!');
    },
    close() { KQ.Audio.play('click'); KQ.Voice.stop(); KQ.Screens.hide('shop'); KQ.Screens.hide('item');
      if (this.onClose) this.onClose(); else KQ.Screens.renderMenu(game); },

    render() {
      const el = $('shop'), A = KQ.Art;
      el.innerHTML = `<div class="starfield"></div>
        <div class="panel-head shop-head"><button class="back-btn" id="sh-back" aria-label="חזרה">${A.ICON.back}</button><h2>החנות</h2>${game.store.data.settings.dev ? '<button class="dev-coins sh-dev" id="sh-dev50" aria-label="עוד 50 מטבעות">+50</button>' : ''}
          <div class="shop-tabs">${TABS.map((t) => `<button class="shop-tab ${t.id === tab ? 'on' : ''}" data-t="${t.id}"><span class="ico">${t.ico()}</span><span>${t.name}</span></button>`).join('')}</div>${KQ.Coins.pill('big')}</div>
        <div class="panel-body shop-body">${this.sections(tab).map((sec) => `
          ${sec.title ? `<h3 class="shop-sec"><button class="sec-say" data-say="${esc(sec.title)}" aria-label="להקריא">${A.ICON.speaker}</button>${sec.title}${sec.progress ? ` <span class="shop-prog">${this.items(sec.kind).filter((x) => game.store.owns(x.id)).length}/${this.items(sec.kind).length}</span>` : ''}</h3>` : ''}${sec.note ? `<p class="shop-note">${sec.note}</p>` : ''}
          <div class="shop-grid k-${sec.kind}">${this.items(sec.kind).map((it) => this.tile(it)).join('')}</div>`).join('')}
        </div>`;
      $('sh-back').onclick = () => this.close();
      if ($('sh-dev50')) $('sh-dev50').onclick = (e) => { KQ.Coins.earn(50, e.clientX, e.clientY); KQ.Audio.play('coin'); };   // dev: +50 coins
      // the little speaker by each section title reads just that title
      el.querySelectorAll('.sec-say').forEach((b) => b.onclick = (e) => { e.stopPropagation(); KQ.Audio.play('click'); KQ.Voice.stop(); KQ.Voice.say(b.dataset.say + '!'); });
      el.querySelectorAll('.shop-tab').forEach((b) => b.onclick = () => { KQ.Audio.play('pop'); tab = b.dataset.t; this.render(); });
      el.querySelectorAll('.shop-item').forEach((b) => b.onclick = () => { KQ.Audio.play('pop'); this.openItem(this.find(b.dataset.id), { from: 'shop' }); });
    },
    tile(it) {
      const own = this.owned(it), sel = this.current(it);
      const tag = own ? `<span class="own">${sel ? 'בשימוש' : 'יש לי'} ✓</span>` : `<span class="price ${game.store.data.coins >= it.price ? '' : 'poor'}">${KQ.ShopArt.coin()}<b>${it.price}</b></span>`;
      return `<button class="shop-item k-${it.kind} ${own ? 'owned' : ''} ${sel ? 'sel' : ''}" data-id="${it.id}"><div class="si-art">${it.art()}</div><div class="si-name">${esc(it.name)}</div>${tag}</button>`;
    },

    // the big item window (also opened from the spaceship room)
    openItem(it, opts = {}) {
      if (!it) return;
      const el = $('item'), A = KQ.Art, own = this.owned(it), coins = game.store.data.coins || 0;
      const c = it.country && game.byCode[it.country];
      const missing = Math.max(0, it.price - coins);
      let action;
      const paint = it.kind === 'colors' || it.kind === 'shipcolors';
      if (paint && own) action = this.current(it) ? `<div class="it-own">${it.kind === 'colors' ? 'החדר' : 'החללית'} בצבע הזה ✓</div>` : `<button class="btn green" id="it-use">${A.ICON.palette}<span>${it.kind === 'colors' ? 'לצבוע את החדר' : 'לצבוע את החללית'}</span></button>`;
      else if (own) action = `<div class="it-own">${it.kind === 'stickers' ? 'המדבקה על הקיר בחללית ✓' : 'על המדף בחללית שלך ✓'}</div>`;
      else if (missing) action = `<div class="it-need">${KQ.ShopArt.coin()}<span>חסרים עוד <b>${missing}</b> מטבעות</span></div>`;
      else action = `<button class="btn green buy" id="it-buy">${KQ.ShopArt.coin()}<span>לקנות ב־${it.price}</span></button>`;
      el.innerHTML = `<div class="modal-card item-card k-${it.kind}">
          <button class="fc-close" id="it-close" aria-label="סגירה">${A.ICON.close}</button>
          <div class="it-art">${(it.kind === 'statues' || it.kind === 'wonders' || it.kind === 'nature')
            ? `<figure class="it-photo"><img src="assets/photos/${it.photo}.jpg" alt="${esc(it.name)}" onerror="this.parentNode.classList.add('missing')"><figcaption>תמונה: ויקיפדיה</figcaption><div class="it-draw">${it.art()}</div></figure>`
            : it.art()}</div>
          <div class="it-info">
            <h2>${esc(it.name)}</h2>
            ${c ? `<div class="it-country"><img src="flags/${c.c}.svg" alt=""><span>נמצא ב${esc(c.he)}${it.city ? ', ' + esc(it.city) : ''}</span></div>` : ''}
            ${it.fact ? `<p class="it-fact">${esc(it.fact)}</p>` : ''}
            <div class="it-actions">${action}<button class="speak-btn" id="it-say" aria-label="הקראה">${A.ICON.speaker}</button></div>
          </div></div>`;
      KQ.Screens.show('item');
      const say = () => {
        const parts = [{ text: it.name + '!' }];
        if (c) parts.push({ text: 'נמצא ב' + c.he + (it.city ? ', ' + it.city : '') + '.' });
        if (it.fact) parts.push({ text: it.fact });
        $('it-say').classList.add('talking');
        KQ.Voice.sequence(parts, null, { pause: 300 }).then(() => $('it-say') && $('it-say').classList.remove('talking'));
      };
      // tap again while it reads: stop
      $('it-say').onclick = () => { KQ.Audio.play('click'); const on = $('it-say').classList.contains('talking'); KQ.Voice.stop(); if (on) { $('it-say').classList.remove('talking'); return; } say(); };
      $('it-close').onclick = () => { KQ.Audio.play('click'); KQ.Voice.stop(); KQ.Screens.hide('item'); };
      if ($('it-use')) $('it-use').onclick = () => { this.apply(it); KQ.Audio.play('magic'); this.afterChange(it, opts); };
      if ($('it-buy')) $('it-buy').onclick = (e) => this.buy(it, opts, e);
      if (it.kind === 'stickers' && !opts.quiet) KQ.Voice.say(it.name + '!');   // a sticker: just its name, right away
      else if (!opts.quiet && (opts.from === 'room' || ['statues', 'wonders', 'nature'].includes(it.kind))) say();
    },
    buy(it, opts, e) {
      if (!game.store.buy(it.id, it.price)) { KQ.Audio.play('wrong'); return; }
      this.apply(it);
      if (it.kind === 'stickers') game.store.data.stickers[it.code] = null; // placed in the room automatically
      game.store.save();
      const ar = $('item').querySelector('.it-art').getBoundingClientRect();
      this.checkSets(ar.left + ar.width / 2, ar.top + ar.height / 2);
      KQ.Audio.play('cash');
      const r = $('item').querySelector('.it-art').getBoundingClientRect();
      KQ.FX.confetti(r.left + r.width / 2, r.top + r.height / 3, 60);
      KQ.Voice.say('קנית ' + it.name + '!');
      this.afterChange(it, opts);
    },
    apply(it) {
      if (it.kind === 'colors') game.store.data.wall = it.color;
      if (it.kind === 'shipcolors') { game.store.data.shipColor = it.color; KQ.ShipPaint.refresh(); }
      game.store.save();
    },
    afterChange(it, opts) {
      if (opts.from === 'shop') this.render();
      if (opts.onChange) opts.onChange();
      this.openItem(it, Object.assign({}, opts, { quiet: true }));
    },
  };
  window.KQ = window.KQ || {};
  window.KQ.Shop = Shop;
})();
