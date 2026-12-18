/* Achievement moons: counters kept across games (d.stats) and the rules that turn them into secret
   moons (their pictures and names are in config.secretMoons).
   Ach.bump(key) / Ach.mark(key, item) count things; moons that are now earned wait in a queue.
   A game mode takes them at a calm moment (between questions) with Ach.take() or Ach.flush();
   outside a game (menu, room, shop) they are shown at once. */
(function () {
  const REGIONS = ['europe', 'asia', 'africa', 'namerica', 'samerica', 'oceania'];
  let game = null, pending = [], showing = false, gen = 0;   // gen: which save the queue belongs to

  const stats = () => {
    const d = game.store.data;
    if (!d.stats) d.stats = {};
    const s = d.stats;
    if (s.coins == null) s.coins = d.coins || 0;          // coins collected so far (spending doesn't lower it)
    ['catchTotal', 'baskets', 'fetch'].forEach((k) => { if (s[k] == null) s[k] = 0; });
    ['catchChars', 'songs', 'scope', 'oceans', 'days', 'freeAnimals', 'freeCountries', 'freeFoods'].forEach((k) => { if (!s[k]) s[k] = {}; });
    return s;
  };
  const n = (o) => Object.keys(o).length;

  // [moon id, rule] – rules read the counters; streaks and one-visit goals are awarded with Ach.give()
  const RULES = [
    ['s-coins500', (s) => s.coins >= 500], ['s-coins2000', (s) => s.coins >= 2000], ['s-coins5000', (s) => s.coins >= 5000],
    ['s-chars3', (s) => n(s.catchChars) >= 3],
    ['s-charsall', (s) => KQ.Catch && n(s.catchChars) >= KQ.Catch.chars().length],
    ['s-loyal', (s) => Object.values(s.catchChars).some((v) => v >= 10)],
    ['s-basket', (s) => s.baskets >= 10],
    ['s-dj', (s) => n(s.songs) >= 5],
    ['s-scope', (s) => [...REGIONS, 'antarctica'].every((r) => s.scope[r])],
    ['s-oceans', (s) => n(s.oceans) >= 5],
    ['s-fetch', (s) => s.fetch >= 10],
    ['s-pass50', () => passport().length >= 50], ['s-pass100', () => passport().length >= 100],
    ['s-continents', () => { const have = new Set(passport().map((c) => c.r)); return REGIONS.every((r) => have.has(r)); }],
    ['s-allafrica', () => allOf('africa')], ['s-alleurope', () => allOf('europe')], ['s-alloceania', () => allOf('oceania')], ['s-allasia', () => allOf('asia')], ['s-allamerica', () => allOf('namerica') && allOf('samerica')],
    ['s-world', () => game.countries && passport().length >= game.countries.length],   // the passport is full (any game)
    ['s-fanimals10', (s) => n(s.freeAnimals) >= 10], ['s-fanimals20', (s) => n(s.freeAnimals) >= 20], ['s-fanimals30', (s) => n(s.freeAnimals) >= 30],
    ['s-fvisit10', (s) => n(s.freeCountries) >= 10], ['s-fvisit20', (s) => n(s.freeCountries) >= 20], ['s-fvisit30', (s) => n(s.freeCountries) >= 30],
    ['s-food10', (s) => n(s.freeFoods) >= 10], ['s-food30', (s) => n(s.freeFoods) >= 30], ['s-food50', (s) => n(s.freeFoods) >= 50],
    ['s-foodall', (s) => n(s.freeFoods) >= Object.keys(KQ.FOODS || {}).length],
    ['s-guests', () => KQ.Guests && KQ.Guests.list.every((g) => !g.moon || game.store.hasMoon(g.moon))],
  ];
  // every country of this continent is in the passport
  function allOf(r) { const have = new Set(passport().map((c) => c.c)), all = (game.countries || []).filter((c) => c.r === r); return all.length > 0 && all.every((c) => have.has(c.c)); }
  // the countries in the passport – unsorted and worked out once per check (sorting Hebrew names on a
  // phone is slow, and check() runs on every catch in תפוס את הדגל)
  let passCache = null;
  function passport() {
    if (passCache) return passCache;
    const f = game.store.data.found || {};
    passCache = (game.countries || []).filter((c) => f[c.c]);
    setTimeout(() => (passCache = null), 0);
    return passCache;
  }

  const Ach = {
    init(g) {
      game = g; pending = []; gen++;                               // a moon waiting from another save is not this save's
      const s = stats(), day = new Date().toISOString().slice(0, 10);
      if (!s.days[day]) { s.days[day] = 1; game.store.save(); }
      // coins: count every gain
      if (KQ.Store && !KQ.Store.onCoins_orig) KQ.Store.onCoins_orig = KQ.Store.onCoins || (() => {});
      const prev = KQ.Store && KQ.Store.onCoins_orig;   // the first handler only (init runs again on every save switch)
      if (KQ.Store) KQ.Store.onCoins = (k, total) => { if (k > 0) { stats().coins += k; game.store.save(); this.check(); } prev && prev(k, total); };
      setTimeout(() => this.check(), 1500);
    },
    stats,
    bump(key, by = 1) { stats()[key] += by; game.store.save(); this.check(); },
    // mark, and a moon it gives comes right now (not in a moment): free trip, after the name was said
    markNow(key, item) { this.mark(key, item); if (pending.length && !this.busy()) { clearTimeout(this.t); KQ.Voice.stop(); this.flush(); } },
    mark(key, item, by) { const o = stats()[key]; o[item] = by ? (o[item] || 0) + by : 1; game.store.save(); this.check(); },
    // countries of one part of the world in one game: Asia, Africa, Europe, America (north and south together)
    // run: the game's own run object; game: 'catch' | 'odd' | 'letters'; goal: how many give the moon
    region(run, c, gameKey, goal) {
      if (!run || !c) return;
      const k = c.r === 'namerica' || c.r === 'samerica' ? 'america' : c.r;
      if (!['asia', 'africa', 'europe', 'america'].includes(k)) return;
      run.regions = run.regions || {}; run.regions[k] = (run.regions[k] || 0) + 1;
      if (run.regions[k] === goal) this.give(`s-${gameKey}-${k}`);
    },
    // a goal reached right now (a streak, one visit's goal)
    give(id) { if (!game.store.hasMoon(id) && !pending.includes(id)) { pending.push(id); this.later(); } },
    check() {
      const s = stats();
      try { if (KQ.Shop && KQ.Shop.checkSets) KQ.Shop.checkSets(); } catch (e) { /* shop not ready */ }
      for (const [id, rule] of RULES) {
        if (game.store.hasMoon(id) || pending.includes(id)) continue;
        let ok = false; try { ok = rule(s); } catch (e) { ok = false; }
        if (ok) pending.push(id);
      }
      if (pending.length) this.later();
    },
    // in a game, between questions: the moons that are waiting (the mode shows them itself)
    take() { const t = pending.filter((id) => !game.store.hasMoon(id)); pending = []; return t; },
    // a game is going on: wait for a calm moment (the mode calls flush); otherwise show now
    busy() {
      const m = game.mode;
      if ((m === 'quiz' || m === 'letters' || m === 'odd') && game.run) return true;
      if (KQ.Catch && KQ.Catch.playing()) return true;
      if (document.querySelector('#intro.on')) return true;   // the opening / choosing a save
      return document.body.classList.contains('moon-on') || !!document.querySelector('.space.on, .scope-view');
    },
    later() { clearTimeout(this.t); this.t = setTimeout(() => { if (!this.busy()) this.flush(); else this.later(); }, 900); },
    // show the waiting moons one after the other
    async flush(x, y) {
      if (showing) return; showing = true; const my = gen;
      try {
        for (const id of this.take()) {
          const moon = window.KOBI_CONFIG.secretMoons.find((m) => m.id === id);
          if (my !== gen) break;                           // another save was chosen meanwhile
          if (!moon || game.store.hasMoon(id)) continue;
          KQ.Coins.at(x == null ? innerWidth / 2 : x, y == null ? innerHeight / 2 : y);
          game.store.addMoon(id);
          if (game.run && game.run.moons) game.run.moons.push(moon);
          await new Promise((res) => KQ.Screens.discover(moon, x, y, res));
          if (KQ.Unlock) KQ.Unlock.moonShown(id);               // a first-game moon opens the next game
          game.refreshHud && game.refreshHud();
        }
      } finally { showing = false; if (pending.length) this.later(); }   // ones that came meanwhile: next
    },
  };
  window.KQ = window.KQ || {};
  window.KQ.Ach = Ach;
})();
