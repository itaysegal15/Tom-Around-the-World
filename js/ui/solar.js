/* Solar-system route map (opens from the planet bar at the top during the adventure).
   Starts at the Sun; shows the planets Tom has reached, where his spaceship is now and the next
   stop. Tapping a body says its name and the next of its 5 facts (in order, then from the start). */
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let game, onClose = null;

  const Solar = {
    init(g) { game = g; },
    // where the ship is along the route for a given score (index between bodies, fractional)
    shipIndex(score) {
      const B = KQ.SOLAR;
      if (score >= B[B.length - 1].score) return B.length - 1;
      for (let i = 0; i < B.length - 1; i++) {
        if (score < B[i + 1].score) return i + (score - B[i].score) / (B[i + 1].score - B[i].score);
      }
      return 0;
    },
    open(score, closeCb) {
      onClose = closeCb;
      const B = KQ.SOLAR, A = KQ.Art, at = this.shipIndex(score);
      const el = $('solar');
      const size = (id) => ({ sun: 1.5, jupiter: 1.25, saturn: 1.15, uranus: 0.95, neptune: 0.95, earth: 0.8, venus: 0.75, mars: 0.7, mercury: 0.6, pluto: 0.5, haumea: 0.5, makemake: 0.5, eris: 0.5 }[id] || 0.8);
      // the sky: twinkling stars, shooting stars and a few little rockets passing by
      const sky = Array.from({ length: 70 }, (_, i) => `<i class="ss-star" style="left:${(i * 53) % 100}%;top:${(i * 31 + (i % 7) * 9) % 100}%;--z:${1 + (i % 3)}px;--d:${(i % 9) * 0.4}s"></i>`).join('')
        + [0, 1, 2].map((k) => `<i class="ss-shoot" style="top:${8 + k * 14}%;--d:${k * 2.7}s"></i>`).join('')
        + [0, 1].map((k) => `<span class="ss-rocket r${k}">${A.ICON.rocket}</span>`).join('');
      el.innerHTML = `<div class="starfield"></div><div class="solar-sky">${sky}</div>
        <div class="panel-head solar-head"><button class="back-btn" id="so-back" aria-label="חזרה">${A.ICON.back}</button><h2>המסע שלי בחלל</h2></div>
        <div class="solar-track" id="so-track"><div class="solar-row">
          <div class="solar-path"><i class="done" style="--p:${(at / (B.length - 1)) * 100}%"></i></div>
          ${B.map((b, i) => {
            const reached = i <= at + 0.001;
            return `<button class="body ${reached ? 'reached' : ''} ${b.home ? 'home' : ''}" data-i="${i}" style="--s:${size(b.id)}">
              <span class="b-art">${b.id === 'sun' ? A.sun() : A.planet(b.id)}</span><span class="b-name">${esc(b.name)}</span></button>`;
          }).join('')}
          <div class="solar-ship" id="so-ship">${A.ship()}</div>
          <div class="solar-best" id="so-best" hidden><span class="sb-tag">${A.ICON.trophy}<b></b></span><i class="sb-arrow"></i></div>
        </div></div>`;
      $('so-back').onclick = () => this.close();
      el.querySelectorAll('.body').forEach((btn) => btn.onclick = () => this.tell(+btn.dataset.i, btn));
      KQ.Screens.show('solar');
      requestAnimationFrame(() => { this.placeShip(at); this.placeBest(); });
    },
    // put the spaceship between the two bodies it is travelling between, then scroll to it
    placeShip(at) {
      const bodies = [...$('solar').querySelectorAll('.body')], row = $('solar').querySelector('.solar-row');
      const i = Math.floor(at), f = at - i, a = bodies[i], b = bodies[Math.min(i + 1, bodies.length - 1)];
      const rr = row.getBoundingClientRect(), ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      const x = (ra.left + ra.width / 2) + ((rb.left + rb.width / 2) - (ra.left + ra.width / 2)) * f - rr.left;
      const ship = $('so-ship');
      ship.style.left = x + 'px';
      ship.classList.toggle('face-left', rb.left < ra.left);
      ship.scrollIntoView({ inline: 'center', block: 'nearest' });
      ship.animate([{ transform: 'translate(-50%, -50%) scale(.4)', opacity: 0 }, { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 }], { duration: 500, easing: 'cubic-bezier(.3,1.5,.5,1)' });
    },
    // x (in the row) of a place along the route
    xAt(at) {
      const bodies = [...$('solar').querySelectorAll('.body')], row = $('solar').querySelector('.solar-row');
      const i = Math.floor(at), f = at - i, a = bodies[i], b = bodies[Math.min(i + 1, bodies.length - 1)];
      const rr = row.getBoundingClientRect(), ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      return (ra.left + ra.width / 2) + ((rb.left + rb.width / 2) - (ra.left + ra.width / 2)) * f - rr.left;
    },
    // the record of this game: an arrow with a trophy and its stars, where it got to on the route
    placeBest() {
      const d = game.store.data, ME = window.KOBI_CONFIG.milestoneEvery;
      const per = { letters: 5, odd: 10, catch: 15 }[game.mode] || ME;
      const best = { quiz: d.best, catch: d.catchBest, letters: d.lettersBest, odd: d.oddBest }[game.mode] || 0;
      const el = $('so-best'); if (!el || !best) return;
      el.querySelector('b').textContent = best;
      el.style.left = this.xAt(this.shipIndex(best * ME / per)) + 'px';
      el.hidden = false;
    },
    tell(i, btn) {
      const b = KQ.SOLAR[i], d = game.store.data;
      d.factIdx = d.factIdx || {};
      const k = d.factIdx[b.id] || 0;
      d.factIdx[b.id] = (k + 1) % b.facts.length; game.store.save();
      const fact = b.facts[k];
      KQ.Audio.play('sparkle');
      btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop');
      const r = btn.getBoundingClientRect(); KQ.FX.burst(r.left + r.width / 2, r.top + r.height / 2, '#ffd23f', 16);
      document.querySelectorAll('.solar-bubble').forEach((x) => x.remove());
      const bub = document.createElement('div');
      bub.className = 'solar-bubble';
      bub.innerHTML = `<button class="sb-x" aria-label="סגור">${KQ.Art.ICON.close}</button><b>${esc(b.name)}</b><span>${esc(fact)}</span>`;
      bub.querySelector('.sb-x').onclick = (e) => { e.stopPropagation(); KQ.Audio.play('click'); KQ.Voice.stop(); bub.remove(); };
      bub.style.left = Math.max(8, Math.min(innerWidth - 288, r.left + r.width / 2 - 140)) + 'px';
      $('solar').appendChild(bub);
      KQ.Voice.sequence([{ text: b.name + '!' }, { text: fact }], null, { rate: 0.88, pause: 350 });
    },
    close() {
      KQ.Audio.play('click'); KQ.Voice.stop();
      KQ.Screens.hide('solar');
      document.querySelectorAll('.solar-bubble').forEach((x) => x.remove());
      const cb = onClose; onClose = null; cb && cb();
    },
  };
  window.KQ = window.KQ || {};
  window.KQ.Solar = Solar;
})();
