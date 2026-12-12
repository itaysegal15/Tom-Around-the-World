/* Coins: every counter on screen (`[data-coins]`) shows Tom's coins. When he earns some,
   little coins fly from where he earned them into the nearest visible counter. */
(function () {
  let game, from = null;

  // the counter Tom is looking at: one inside an open screen first, otherwise the HUD one
  function target() {
    const all = [...document.querySelectorAll('[data-coins]')].filter((e) => e.getBoundingClientRect().width > 0);
    return all.find((e) => e.closest('.screen.on')) || all.find((e) => !e.closest('.screen')) || null;
  }
  function bump(el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }

  const Coins = {
    init(g) {
      game = g;
      KQ.Store.onCoins = (n, total) => this.changed(n, total);
      this.refresh();
    },
    total() { return (game && game.store.data.coins) || 0; },
    refresh() { document.querySelectorAll('[data-coins] b').forEach((b) => (b.textContent = this.total())); },
    // a coin counter (pill); `cls` adds styling, the number updates by itself
    pill(cls) { return `<div class="coin-pill ${cls || ''}" data-coins><span class="ico">${KQ.ShopArt.coin()}</span><b>${this.total()}</b></div>`; },

    // earn coins at a point on the screen (x, y) – or the middle of the screen
    earn(n, x, y) {
      if (!n) return;
      from = x == null ? null : { x, y };
      game.store.addCoins(n);
    },
    // the next coins (e.g. a new moon's) fly from this point
    at(x, y) { from = { x, y }; },
    changed(n, total) {
      const t = target(), p = from || { x: innerWidth / 2, y: innerHeight / 2 };
      from = null;
      if (n < 0 || !t) { this.refresh(); return; }
      const r = t.getBoundingClientRect(), tx = r.left + r.height / 2, ty = r.top + r.height / 2;
      const shown = total - n, count = Math.min(10, n);
      let landed = 0;
      // the "+n" pops at the place it was earned
      // two gains close together: the second "+n" goes on its own line, a little later (never on top of each other)
      const now = performance.now(), live = (this.plusAt || []).filter((q) => now - q.t < 1100 && Math.abs(q.x - p.x) < 140 && Math.abs(q.y - p.y) < 90);
      const row = live.length, delay = row ? 350 * row : 0;
      this.plusAt = (this.plusAt || []).filter((q) => now - q.t < 1100).concat([{ t: now + delay, x: p.x, y: p.y }]);
      const plus = document.createElement('div'); plus.className = 'coin-plus'; plus.textContent = '+' + n;
      plus.style.left = p.x + 'px'; plus.style.top = (p.y + row * 42) + 'px';
      setTimeout(() => { document.getElementById('app').appendChild(plus); setTimeout(() => plus.remove(), 1100); }, delay);
      for (let i = 0; i < count; i++) {
        const c = document.createElement('div'); c.className = 'coin-fly'; c.innerHTML = KQ.ShopArt.coin();
        c.style.left = p.x + 'px'; c.style.top = p.y + 'px';
        document.getElementById('app').appendChild(c);
        const sx = (Math.random() - 0.5) * 90, sy = -40 - Math.random() * 60;
        c.animate([
          { transform: 'translate(-50%,-50%) scale(.4)', opacity: 0 },
          { transform: `translate(calc(-50% + ${sx}px), calc(-50% + ${sy}px)) scale(1.1)`, opacity: 1, offset: 0.3 },
          { transform: `translate(calc(-50% + ${tx - p.x}px), calc(-50% + ${ty - p.y}px)) scale(.6)`, opacity: 0.9 },
        ], { duration: 750 + i * 70, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' }).onfinish = () => {
          c.remove(); landed++;
          KQ.Audio.play('coin');
          document.querySelectorAll('[data-coins] b').forEach((b) => (b.textContent = shown + Math.round((n * landed) / count)));
          bump(t);
          if (landed === count) this.refresh();
        };
      }
    },
  };
  window.KQ = window.KQ || {};
  window.KQ.Coins = Coins;
})();
