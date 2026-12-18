/* Question engine: picks the destination country and two distractor flags.
   Pure logic, no DOM — also loaded by the Node tests in /tests. */
(function (root) {
  // Flags that look alike but are still clearly distinguishable on a phone.
  const SIMILAR_GROUPS = [
    'dk no se fi is',            // Nordic crosses
    'pl id mc at lv sg',         // red / white
    'ml sn gn cm gh gw bj tg',   // pan-African tricolours
    'fr it ie ci be ro md ad td ne in', // vertical tricolours
    'ru rs sk si hr nl lu py',   // horizontal red-white-blue
    'au nz fj tv',               // Union Jack + stars
    'us lr my pr',               // stars & stripes
    'eg iq sy ye sd jo ae kw ps', // pan-Arab
    'tr tn dz pk mv km mr',      // crescents
    'hn ni sv gt ar',            // Central American blue-white-blue
    'co ec ve',                  // Gran Colombia
    'bo lt mm gh et',            // yellow-green-red bands
    'de be ug',                  // black-red-gold
    'gr uy il',                  // blue & white stripes
    'cd tz sb na tt kn bs',      // diagonals
    'jp bd pw kr la',            // discs
    'vn cn ma kg tr',            // red with emblem
    'ir tj hu bg it',            // green-white-red
    'jm lc dm gd vc ag bb',      // Caribbean
    'ca pe lb at',               // red-white-red bands
    'mh fm nr ki to ws',         // Pacific
    'ua kz pw se',               // blue & yellow
    'cu pr ph cz tl',            // triangles at the hoist
    'qa bh lv',                  // serrated / maroon
    'ch dk to ge',               // white crosses
    'za ss ke mz',               // many colours with Y / triangle
    'ar uy sv',                  // suns / light blue
  ].map((g) => g.split(' '));

  // Pairs that are (near-)identical at phone size. Never shown together.
  const FORBIDDEN = [
    'td-ro', 'id-mc', 'nl-lu', 'at-lv', 'ad-md', 'ad-ro', 'ad-td', 'md-ro', 'md-td',
    'ni-sv', 'bh-qa', 'sn-ml', 'ie-ci', 'jo-ps', 'sd-ps', 'va-it', 'sm-it',
  ];
  const forbidden = new Set();
  for (const p of FORBIDDEN) { const [a, b] = p.split('-'); forbidden.add(a + b); forbidden.add(b + a); }
  const isForbidden = (a, b) => forbidden.has(a + b);

  function QuestionEngine(countries, rng) {
    this.rng = rng || Math.random;
    this.list = countries;
    this.byCode = {};
    for (const c of countries) this.byCode[c.c] = c;
    this.similar = {};
    for (const g of SIMILAR_GROUPS) {
      for (const a of g) {
        if (!this.byCode[a]) continue;
        this.similar[a] = this.similar[a] || new Set();
        for (const b of g) if (b !== a && this.byCode[b]) this.similar[a].add(b);
      }
    }
  }

  QuestionEngine.prototype.difficulty = function (score) {
    return Math.max(0, Math.min(1, score / 70));
  };

  QuestionEngine.prototype._weighted = function (items, weightFn) {
    let total = 0;
    const ws = items.map((it) => { const w = Math.max(0, weightFn(it)); total += w; return w; });
    if (total <= 0) return null;
    let r = this.rng() * total;
    for (let i = 0; i < items.length; i++) { r -= ws[i]; if (r <= 0) return items[i]; }
    return items[items.length - 1];
  };

  // tier weights by difficulty: 1 famous, 2 normal, 3 tiny/exotic
  QuestionEngine.prototype.tierWeight = function (tier, d) {
    if (tier === 1) return d < 0.5 ? 1 : 0.45;
    if (tier === 2) return d < 0.1 ? 0 : d < 0.3 ? 0.6 : 1;
    return d < 0.3 ? 0 : 0.4 + d;
  };

  /* usedThisRun: Set of codes already asked in this run (never repeated within a run)
     unseen: Set of codes not yet asked across runs (preferred until exhausted) */
  QuestionEngine.prototype.pickTarget = function (score, usedThisRun, unseen) {
    const d = this.difficulty(score);
    const fresh = this.list.filter((c) => !usedThisRun.has(c.c));
    const pool = fresh.length ? fresh : this.list.slice();
    const unseenPool = pool.filter((c) => unseen.has(c.c));
    const w = (c) => this.tierWeight(c.t, d);
    return (unseenPool.length && this._weighted(unseenPool, w)) ||
      this._weighted(pool, w) ||
      (unseenPool.length ? unseenPool : pool)[Math.floor(this.rng() * (unseenPool.length || pool.length))];
  };

  /* Three options: the answer, one country from the SAME continent and one from ANOTHER continent.
     Difficulty decides how alike they are: early = familiar & visually different,
     later = look-alike flags and neighbours. */
  QuestionEngine.prototype.pickOptions = function (target, score) {
    const d = this.difficulty(score);
    const T = target.c;
    const chosen = [T];
    const simSet = this.similar[T] || new Set();
    const nbSet = new Set(target.nb || []);
    const ok = (code) => this.byCode[code] && !chosen.includes(code) && chosen.every((x) => !isForbidden(x, code));
    const weight = (code) => {
      const c = this.byCode[code];
      let w = d < 0.25 ? (c.t === 1 ? 4 : c.t === 2 ? 1 : 0.15) : (c.t === 3 ? 0.6 + d : 1);
      if (simSet.has(code)) w *= d < 0.12 ? 0 : 1 + 8 * d;   // look-alikes only once he is warmed up
      if (nbSet.has(code)) w *= 1 + 5 * d;                  // neighbours get likelier as the run goes on
      return w;
    };
    const pickFrom = (cands) => {
      const list = cands.map((c) => c.c).filter(ok);
      if (!list.length) return null;
      return this._weighted(list, weight) || list[Math.floor(this.rng() * list.length)];
    };
    const same = pickFrom(this.list.filter((c) => c.r === target.r));
    if (same) chosen.push(same);
    const other = pickFrom(this.list.filter((c) => c.r !== target.r));
    if (other) chosen.push(other);
    while (chosen.length < 3) { // safety net, never expected
      const any = this.list.map((c) => c.c).filter(ok);
      chosen.push(any[Math.floor(this.rng() * any.length)]);
    }
    for (let i = chosen.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [chosen[i], chosen[j]] = [chosen[j], chosen[i]];
    }
    return chosen;
  };

  QuestionEngine.SIMILAR_GROUPS = SIMILAR_GROUPS;
  QuestionEngine.isForbidden = isForbidden;

  root.KQ = root.KQ || {};
  root.KQ.QuestionEngine = QuestionEngine;
  if (typeof module !== 'undefined') module.exports = QuestionEngine;
})(typeof window !== 'undefined' ? window : globalThis);
