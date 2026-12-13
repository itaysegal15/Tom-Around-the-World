/* Persistent progress in localStorage (records, moons, discovered countries, settings). */
(function (root) {
  /* 3 save slots. Slot 1 keeps the original key (older saves stay there); the active slot is remembered. */
  const BASE = 'kobi-atlas-v1', SLOT_KEY = 'kobi-slot';
  const ls = () => { try { return root.localStorage; } catch (e) { return null; } };
  const slotKey = (i) => (i === 1 ? BASE : BASE + '-s' + i);
  const activeSlot = () => { try { const v = +(ls() && ls().getItem(SLOT_KEY)); return v >= 1 && v <= 3 ? v : 1; } catch (e) { return 1; } };
  let KEY = slotKey(activeSlot());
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
    petTaps: {},      // pet id -> number of times tapped
    coins: 0,         // Tom's coins (correct answers, surprises, moons) to spend in the shop
    owned: {},        // shop item id -> time bought
    wall: 'blue',     // colour of the inside of the spaceship
    stickers: {},     // flag sticker country -> [x, y] position on the room wall (fractions)
    baskets: 0,       // pets thrown into the basket in the crew room
    settings: { sfx: true, music: true, voice: true, fullscreen: true, dev: false, mapMode: 'globe', flagMap: false, autoNarrate: true },
  });

  function load(storage) {
    try {
      const raw = storage && storage.getItem(KEY);
      if (!raw) return defaults();
      const data = JSON.parse(raw);
      const d = defaults();
      const out = Object.assign(d, data, { settings: Object.assign(d.settings, data.settings || {}) });
      if (!out.settings.v2) { out.settings.v2 = true; out.settings.autoNarrate = true; } // reading aloud in Free Travel is now on by default
      // v109: the speaker button never showed that only the effects were off (ta-daa, buzzer, moon music silent
      // while the narrator still talked) – turn the effects back on once; from now on the button shows it
      const st = out.settings;
      if (!st.fxFix109) { if (!st.sfx && st.voice) st.sfx = true; st.fxFix109 = true; }
      return out;
    } catch (e) {
      return defaults();
    }
  }

  function Store(storage) {
    this.storage = storage === undefined ? (function () { try { return root.localStorage; } catch (e) { return null; } })() : storage;
    this.data = load(this.storage);
  }
  Store.prototype.save = function () {
    this.data.updatedAt = Date.now();   // (the cloud backup keeps the newest copy of each save)
    try { this.storage && this.storage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { /* storage full or blocked */ }
    if (Store.onSave) Store.onSave();
  };
  Store.prototype.reset = function () {
    const settings = this.data.settings;
    this.data = defaults();
    this.data.settings = settings;
    this.save();
  };
  // ---- save slots
  Store.slotKey = slotKey;
  Store.activeSlot = activeSlot;
  // a quick look at a slot (null when empty)
  Store.peek = function (i) { try { const raw = ls() && ls().getItem(slotKey(i)); return raw ? JSON.parse(raw) : null; } catch (e) { return null; } };
  Store.setActive = function (i) { try { ls().setItem(SLOT_KEY, String(i)); } catch (e) { /* blocked */ } };
  // a new, empty save in slot i with a name and a colour (keeps the sound settings of the current one)
  Store.create = function (i, name, color, settings) {
    const d = defaults(); d.profile = { name, color, created: Date.now() }; d.gated = true;   // a new save opens the games one by one (js/core/unlock.js)
    if (settings) d.settings = Object.assign(d.settings, settings, { dev: false });
    d.updatedAt = Date.now(); Store.put(i, d); if (Store.onSave) Store.onSave();
  };
  Store.remove = function (i) {
    try { ls().removeItem(slotKey(i)); ls().setItem(slotKey(i) + '-deleted', String(Date.now())); } catch (e) { /* blocked */ }
    if (Store.onSave) Store.onSave();
  };
  Store.deletedAt = function (i) { try { return +(ls().getItem(slotKey(i) + '-deleted') || 0); } catch (e) { return 0; } };
  // write a whole save (from the cloud or a backup file)
  Store.put = function (i, data) { try { ls().setItem(slotKey(i), JSON.stringify(data)); ls().removeItem(slotKey(i) + '-deleted'); } catch (e) { /* full */ } };
  Store.prototype.reload = function () { this.data = load(this.storage); };
  // play with another save right now (no reload)
  Store.prototype.switchTo = function (i) { Store.setActive(i); KEY = slotKey(i); this.data = load(this.storage); };
  // the save that is open now was deleted: start it over in memory (nothing written until something happens)
  Store.prototype.blank = function () { const s = this.data.settings; this.data = defaults(); this.data.settings = Object.assign(s, { dev: false }); };
  Store.prototype.hasMoon = function (id) { return !!this.data.moons[id]; };
  Store.prototype.addMoon = function (id) {
    if (this.data.moons[id]) return false;
    this.data.moons[id] = Date.now();
    this.addCoins(Store.MOON_COINS);
    return true;
  };
  // coins: every gain goes through here so the screen can show it (Store.onCoins)
  Store.prototype.addCoins = function (n) {
    this.data.coins = Math.max(0, (this.data.coins || 0) + n);
    this.save();
    if (n && Store.onCoins) Store.onCoins(n, this.data.coins);
  };
  Store.prototype.owns = function (id) { return !!this.data.owned[id]; };
  Store.prototype.buy = function (id, price) {
    if (this.owns(id) || (this.data.coins || 0) < price) return false;
    this.data.owned[id] = Date.now();
    this.addCoins(-price);
    return true;
  };
  Store.MOON_COINS = 10;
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
