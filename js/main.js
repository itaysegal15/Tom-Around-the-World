/* Boot: wire everything together, show the title screen. */
(function () {
  const $ = (id) => document.getElementById(id);

  // stop browser gestures: pinch-zoom, double-tap zoom, long-press menus, pull-to-refresh
  ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu'].forEach((ev) => document.addEventListener(ev, (e) => e.preventDefault(), { passive: false }));
  document.addEventListener('touchmove', (e) => { if (!e.target.closest('.panel-body, .modal-card, .pp-grid, .fp-results, .fcard, .fpanel, .solar-track, .shop-body, .fc-chars')) e.preventDefault(); }, { passive: false });
  document.addEventListener('touchstart', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });

  // first touch unlocks audio (browser rule) and starts menu music
  const unlock = () => { KQ.Audio.unlock(); KQ.Audio.music(game.run ? 'game' : 'menu'); document.removeEventListener('pointerdown', unlock); };
  document.addEventListener('pointerdown', unlock);
  // generic click sound for any button without its own
  // in the background nothing is heard: clips that are playing (or that a late timer starts) go on
  // silently, so nothing waiting for them to end gets stuck; the voice itself pauses (Voice.pause) as before
  const media = new Set();
  const play0 = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    media.add(this); this.addEventListener('ended', () => media.delete(this), { once: true });
    if (document.hidden) { this.muted = true; this._bgMute = true; }
    return play0.call(this);
  };
  document.addEventListener('visibilitychange', () => {
    media.forEach((a) => {
      if (document.hidden) { if (!a.paused && !a.muted) { a.muted = true; a._bgMute = true; } }
      else if (a._bgMute) { a.muted = false; a._bgMute = false; }
      if (a.ended || (!document.hidden && a.paused)) media.delete(a);
    });
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { KQ.Audio.pauseAll(); KQ.Voice.pause(); if (game.state === 'asking' || game.state === 'flying' || game.state === 'busy') game.pause(); }
    else { KQ.Audio.resumeAll(); if (game.state !== 'paused') KQ.Voice.resume(); }   // (a paused game goes on talking when it goes on)
  });

  KQ.FX.init($('fx'));
  KQ.Space.init($('space'));
  const game = new KQ.Game();
  KQ.Coins.init(game);
  KQ.Shop.init(game);
  KQ.Celebrations.init($('chars'), (id) => game.awardSecret(id, false));
  KQ.Pets.init(game);
  KQ.Free.init(game);
  KQ.Solar.init(game);
  KQ.Eggs.init(game);
  KQ.Guests.init(game);
  KQ.Catch.init(game);
  KQ.Letters.init(game);
  KQ.Odd.init(game);
  KQ.Ach.init(game);
  // the success / oops lines are loaded now, so they start right away when said
  setTimeout(() => { const pk = window.KOBI_VOICE_PACK || {}, m = window.KOBI_CONFIG.messages;
    m.success.concat(m.failure).forEach((x) => { const src = x.audio || pk[x.text]; if (src) { const a = new Audio(src); a.preload = 'auto'; } }); }, 4000);
  KQ.Cloud.init(game);
  KQ.Intro.init(game);
  KQ.Screens.renderMenu(game);
  // everything (flags, pictures, sounds) is downloaded first, with a % bar; then the opening
  KQ.Preload.run().catch(() => {}).then(() => {
    KQ.Screens.hide('loading');
    // the opening show (not when a save was just chosen: then straight to the games)
    let skip = false; try { skip = sessionStorage.getItem('kq-skip-intro') === '1'; sessionStorage.removeItem('kq-skip-intro'); } catch (e) { /* private mode */ }
    if (skip) {
      KQ.Screens.show('menu');
      const sayTitle = () => { removeEventListener('pointerdown', sayTitle, true); if (!KQ.Voice.busy()) KQ.Voice.say('תום מסביב לעולם!'); };
      setTimeout(() => { if (navigator.userActivation && navigator.userActivation.hasBeenActive) sayTitle(); else addEventListener('pointerdown', sayTitle, true); }, 600);
    } else KQ.Intro.open();   // always the opening screen on start
  });
  window.addEventListener('resize', () => { if (game.run && game.run.target && game.state === 'asking') { game.map.jump(game.map.viewFor(game.run.target)); game.map.parkShip(game.run.target); } });
  window.KQ.game = game;
  KQ.ShipPaint.refresh(); // the spaceship in Tom's colour

  // offline install support (only where service workers are allowed)
  // the installed app already runs full screen by itself (Android shows its bars over it for a moment);
  // asking the browser for full screen there only adds a toast and makes a swipe shrink the game
  KQ.appFull = () => { if (/TomApp/.test(navigator.userAgent)) return true; try { return matchMedia('(display-mode: fullscreen)').matches; } catch (e) { return false; } };   // TomApp: our Android app (it keeps the screen full itself)
  // Android's back swipe must not close the game (it would restart from the opening): keep one step of history to eat it
  try {
    history.pushState({ kq: 1 }, '');
    addEventListener('popstate', () => { history.pushState({ kq: 1 }, ''); });
  } catch (e) { /* sandboxed */ }
  // full screen, always: if Android brings its bars back (a swipe, home/back), the next touch hides them again
  const reFull = () => {
    const g = KQ.game, d = document.documentElement, req = d.requestFullscreen || d.webkitRequestFullscreen;
    if (KQ.appFull() || !g || !g.store || !g.store.data.settings.fullscreen || document.fullscreenElement || !req) return;
    try { const p = req.call(d, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => {}); } catch (e) { /* not allowed here */ }
  };
  document.addEventListener('pointerup', reFull, true);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(reFull, 300); });
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    try {
      // installed app: check for a new version whenever it is opened or comes back to the front,
      // and when one is ready, reload quietly – at once on the opening screen / home, or the next time Tom is back home
      navigator.serviceWorker.register('sw.js').then((reg) => {
        const check = () => reg.update().catch(() => {});
        document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
        setInterval(check, 30 * 60 * 1000);
      }).catch(() => {});
      let fresh = !navigator.serviceWorker.controller;   // the very first install is not an update
      // a new version never reloads in front of Tom (that looked like a crash): only while the app is in the
      // background, or on the very first screen before "Start" was tapped
      const calm = () => (document.hidden && !(KQ.game && KQ.game.run)) || !!document.querySelector('#intro.on.title');
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (fresh) return; fresh = true;
        const go = () => { if (calm()) location.reload(); };
        go();
        document.addEventListener('visibilitychange', go);
        setInterval(go, 3000);
      });
    } catch (e) { /* sandboxed */ }
  }
})();
