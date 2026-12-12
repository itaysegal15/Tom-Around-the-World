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
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { KQ.Audio.pauseAll(); KQ.Voice.stop(); if (game.state === 'asking' || game.state === 'flying') game.pause(); }
    else KQ.Audio.resumeAll();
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
  KQ.Cloud.init(game);
  KQ.Intro.init(game);
  KQ.Screens.renderMenu(game);
  KQ.Screens.hide('loading');
  // the opening show (not when a save was just chosen: then straight to the games)
  let skip = false; try { skip = sessionStorage.getItem('kq-skip-intro') === '1'; sessionStorage.removeItem('kq-skip-intro'); } catch (e) { /* private mode */ }
  if (skip) {
    KQ.Screens.show('menu');
    const sayTitle = () => { removeEventListener('pointerdown', sayTitle, true); if (!KQ.Voice.busy()) KQ.Voice.say('תום מסביב לעולם!'); };
    setTimeout(() => { if (navigator.userActivation && navigator.userActivation.hasBeenActive) sayTitle(); else addEventListener('pointerdown', sayTitle, true); }, 600);
  } else KQ.Intro.open();   // always the opening screen on start
  window.addEventListener('resize', () => { if (game.run && game.run.target && game.state === 'asking') { game.map.jump(game.map.viewFor(game.run.target)); game.map.parkShip(game.run.target); } });
  window.KQ.game = game;
  KQ.ShipPaint.refresh(); // the spaceship in Tom's colour

  // offline install support (only where service workers are allowed)
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) { /* sandboxed */ }
  }
})();
