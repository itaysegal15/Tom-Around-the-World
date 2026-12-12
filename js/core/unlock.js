/* Games open one by one (only on saves made after this was added – d.gated; older saves have all).
   A new save starts with "מסביב לעולם" and the free trip. Finishing the first game of a mode gives
   that mode's "first game" moon, and that moon opens the next game in ORDER. The home screen lists
   the games in this order; a closed game is grey with a lock and says what opens it. */
(function () {
  const ORDER = [
    { mode: 'quiz',    btn: 'm-play',    moon: 's-first-quiz',    name: 'מסביב לעולם' },
    { mode: 'catch',   btn: 'm-catch',   moon: 's-first-catch',   name: 'תפוס את הדגל' },
    { mode: 'letters', btn: 'm-letters', moon: 's-first-letters', name: 'מסע האותיות בחלל' },
    { mode: 'odd',     btn: 'm-odd',     moon: 's-first-odd',     name: 'מצא את היוצא דופן' },
  ];
  const Unlock = {
    ORDER,
    // is this game open in the current save?
    open(mode, game) {
      const g = game || KQ.game, d = g.store.data, i = ORDER.findIndex((o) => o.mode === mode);
      return !d.gated || i <= 0 || g.store.hasMoon(ORDER[i - 1].moon);
    },
    // the game whose first play opens this one
    before(mode) { const i = ORDER.findIndex((o) => o.mode === mode); return i > 0 ? ORDER[i - 1] : null; },
    // a game of this mode was played to its end: its moon (once), which may open the next game
    played(mode) {
      const o = ORDER.find((x) => x.mode === mode);
      if (o && KQ.game && !KQ.game.store.hasMoon(o.moon)) KQ.Ach.give(o.moon);
    },
    // called when a first-game moon has been shown: tell about the game it opened
    moonShown(id) {
      const i = ORDER.findIndex((o) => o.moon === id), next = ORDER[i + 1];
      if (i < 0 || !next || !KQ.game.store.data.gated) return;
      this.fresh = next.mode;                               // the menu greets it with a little unlock show
      const menu = document.getElementById('menu');
      if (menu && menu.classList.contains('on') && !KQ.game.run) KQ.Screens.renderMenu(KQ.game);
    },
  };
  window.KQ = window.KQ || {};
  window.KQ.Unlock = Unlock;
})();
