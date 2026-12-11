/* Persistent progress in localStorage (records, moons, discovered countries, settings). */
(function (root) {
  const KEY = 'kobi-atlas-v1';
  const defaults = () => ({
    v: 1,
    best: 0,
    bestStreak: 0,
    totalCorrect: 0,
    games: 0,
    moons: {},        // moonId -> timestamp collected
    found: {},        // country code -> times identified
    asked: {},
    visited: {},      // Free Travel passport: country -> first visit time (separate from quiz)
    crew: {},         // pet id -> timestamp it joined Tom's spaceship crew
    petTaps: {},      // pet id -> number of times tapped        // country code -> times asked (drives "unseen first")
    settings: { sfx: true, music: true, voice: true, fullscreen: true, dev: false, mapMode: 'globe', flagMap: false, autoNarrate: false },
  });

  function load(storage) {
    try {
      const raw = storage && storage.getItem(KEY);
      if (!raw) return defaults();
      const data = JSON.parse(raw);
      const d = defaults();
      return Object.assign(d, data, { settings: Object.assign(d.settings, data.settings || {}) });
    } catch (e) {
      return defaults();
    }
  }

  function Store(storage) {
    this.storage = storage === undefined ? (function () { try { return root.localStorage; } catch (e) { return null; } })() : storage;
    this.data = load(this.storage);
  }
  Store.prototype.save = function () {
    try { this.storage && this.storage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { /* storage full or blocked */ }
  };
  Store.prototype.reset = function () {
    const settings = this.data.settings;
    this.data = defaults();
    this.data.settings = settings;
    this.save();
  };
  Store.prototype.hasMoon = function (id) { return !!this.data.moons[id]; };
  Store.prototype.addMoon = function (id) {
    if (this.data.moons[id]) return false;
    this.data.moons[id] = Date.now();
    this.save();
    return true;
  };
  Store.prototype.unseenSet = function (codes) {
    const unseen = codes.filter((c) => !this.data.asked[c]);
    if (unseen.length) return new Set(unseen);
    // pool exhausted -> start a fresh cycle
    this.data.asked = {};
    return new Set(codes);
  };
  Store.KEY = KEY;

  root.KQ = root.KQ || {};
  root.KQ.Store = Store;
  if (typeof module !== 'undefined') module.exports = Store;
})(typeof window !== 'undefined' ? window : globalThis);
