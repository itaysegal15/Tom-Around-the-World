/* The shop (from the home screen) and the item window shared with the spaceship room.
   Tabs: statues, flag stickers, ship colours, decorations. Tap an item to see it big,
   hear about it, and buy it with coins. */
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const S = () => KQ.SHOP;
  let game, tab = 'statues';

  const TABS = [
    { id: 'statues', name: 'פסלים', ico: () => KQ.LandmarkArt.eiffel },
    { id: 'stickers', name: 'מדבקות', ico: () => KQ.Art.ICON.flag },
    { id: 'colors', name: 'צבעים', ico: () => KQ.Art.ICON.palette },
    { id: 'decor', name: 'קישוטים', ico: () => KQ.ShopArt.decor('disco') },
  ];

  const Shop = {
    init(g) { game = g; },

    // every item, as one shape: { id, kind, name, price, art(), country?, fact? }
    items(kind) {
      const P = S().prices, A = KQ.ShopArt;
      if (kind === 'statues') return S().statues.map((s) => Object.assign({}, s, { kind, price: P.statue, art: () => A.statue(s) }));
      if (kind === 'decor') return S().decor.map((d) => Object.assign({}, d, { kind, price: P.decor, art: () => `<div class="decor-art">${A.decor(d.art)}</div>` }));
      if (kind === 'colors') return S().colors.map((c) => Object.assign({ kind, price: c.free ? 0 : P.color, art: () => this.swatch(c) }, c, { id: 'cl-' + c.id, color: c.id }));
      // stickers: Israel plus every country Tom has found in the adventure
      const found = Object.keys(game.store.data.found || {});
      const codes = ['il', ...found.filter((c) => c !== 'il' && game.byCode[c]).sort((a, b) => game.byCode[a].he.localeCompare(game.byCode[b].he, 'he'))];
      return codes.map((c) => ({ id: 'sk-' + c, kind, code: c, name: 'מדבקה של ' + game.byCode[c].he, price: P.sticker, art: () => A.sticker(c) }));
    },
    find(id) { for (const t of TABS) { const it = this.items(t.id).find((x) => x.id === id); if (it) return it; } return null; },
    owned(it) { return it.price === 0 || game.store.owns(it.id); },
    swatch(c) { return `<div class="swatch" style="--w1:${c.wall[0]};--w2:${c.wall[1]};--f1:${c.floor[0]};--f2:${c.floor[1]};--ln:${c.line}"><i></i></div>`; },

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
      const list = this.items(tab);
      el.innerHTML = `<div class="starfield"></div>
        <div class="panel-head"><button class="back-btn" id="sh-back" aria-label="חזרה">${A.ICON.back}</button><h2>החנות</h2>${KQ.Coins.pill('big')}</div>
        <div class="shop-tabs">${TABS.map((t) => `<button class="shop-tab ${t.id === tab ? 'on' : ''}" data-t="${t.id}"><span class="ico">${t.ico()}</span><span>${t.name}</span></button>`).join('')}</div>
        <div class="panel-body shop-body">
          ${tab === 'stickers' ? `<p class="shop-note">כל דגל שתזהה נכון במסע נכנס לחנות המדבקות!</p>` : ''}
          <div class="shop-grid">${list.map((it) => this.tile(it)).join('')}</div>
        </div>`;
      $('sh-back').onclick = () => this.close();
      el.querySelectorAll('.shop-tab').forEach((b) => b.onclick = () => { KQ.Audio.play('pop'); tab = b.dataset.t; this.render(); });
      el.querySelectorAll('.shop-item').forEach((b) => b.onclick = () => { KQ.Audio.play('pop'); this.openItem(this.find(b.dataset.id), { from: 'shop' }); });
    },
    tile(it) {
      const own = this.owned(it), sel = it.kind === 'colors' && game.store.data.wall === it.color;
      const tag = own ? `<span class="own">${sel ? 'בחללית' : 'יש לי'} ✓</span>` : `<span class="price ${game.store.data.coins >= it.price ? '' : 'poor'}">${KQ.ShopArt.coin()}<b>${it.price}</b></span>`;
      return `<button class="shop-item k-${it.kind} ${own ? 'owned' : ''} ${sel ? 'sel' : ''}" data-id="${it.id}"><div class="si-art">${it.art()}</div><div class="si-name">${esc(it.name)}</div>${tag}</button>`;
    },

    // the big item window (also opened from the spaceship room)
    openItem(it, opts = {}) {
      if (!it) return;
      const el = $('item'), A = KQ.Art, own = this.owned(it), coins = game.store.data.coins || 0;
      const c = it.country && game.byCode[it.country];
      const missing = Math.max(0, it.price - coins);
      let action;
      if (it.kind === 'colors' && own) action = game.store.data.wall === it.color ? '<div class="it-own">החללית בצבע הזה ✓</div>' : `<button class="btn green" id="it-use">${A.ICON.palette}<span>לצבוע את החללית</span></button>`;
      else if (own) action = `<div class="it-own">${it.kind === 'statues' ? 'הפסל בחללית שלך ✓' : it.kind === 'stickers' ? 'המדבקה על הקיר בחללית ✓' : 'בחללית שלך ✓'}</div>`;
      else if (missing) action = `<div class="it-need">${KQ.ShopArt.coin()}<span>חסרים עוד <b>${missing}</b> מטבעות</span></div>`;
      else action = `<button class="btn green buy" id="it-buy">${KQ.ShopArt.coin()}<span>לקנות ב־${it.price}</span></button>`;
      el.innerHTML = `<div class="modal-card item-card k-${it.kind}">
          <button class="fc-close" id="it-close" aria-label="סגירה">${A.ICON.close}</button>
          <div class="it-art">${it.art()}</div>
          <div class="it-info">
            <h2>${esc(it.name)}</h2>
            ${c ? `<div class="it-country"><img src="flags/${c.c}.svg" alt=""><span>נמצא ב${esc(c.he)}</span></div>` : ''}
            ${it.fact ? `<p class="it-fact">${esc(it.fact)}</p>` : ''}
            <div class="it-actions">${action}<button class="speak-btn" id="it-say" aria-label="הקראה">${A.ICON.speaker}</button></div>
          </div></div>`;
      KQ.Screens.show('item');
      const say = () => {
        const parts = [{ text: it.name + '!' }];
        if (c) parts.push({ text: 'נמצא ב' + c.he + '.' });
        if (it.fact) parts.push({ text: it.fact });
        $('it-say').classList.add('talking');
        KQ.Voice.sequence(parts, null, { pause: 300 }).then(() => $('it-say') && $('it-say').classList.remove('talking'));
      };
      $('it-say').onclick = () => { KQ.Audio.play('click'); KQ.Voice.stop(); say(); };
      $('it-close').onclick = () => { KQ.Audio.play('click'); KQ.Voice.stop(); KQ.Screens.hide('item'); };
      if ($('it-use')) $('it-use').onclick = () => { game.store.data.wall = it.color; game.store.save(); KQ.Audio.play('magic'); this.afterChange(it, opts); };
      if ($('it-buy')) $('it-buy').onclick = (e) => this.buy(it, opts, e);
      if (!opts.quiet && (opts.from === 'room' || it.kind === 'statues')) say();
    },
    buy(it, opts, e) {
      if (!game.store.buy(it.id, it.price)) { KQ.Audio.play('wrong'); return; }
      if (it.kind === 'colors') game.store.data.wall = it.color;
      if (it.kind === 'stickers') game.store.data.stickers[it.code] = null; // placed in the room automatically
      game.store.save();
      KQ.Audio.play('cash');
      const r = $('item').querySelector('.it-art').getBoundingClientRect();
      KQ.FX.confetti(r.left + r.width / 2, r.top + r.height / 3, 60);
      KQ.Voice.say('קנית ' + it.name + '!');
      this.afterChange(it, opts);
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
