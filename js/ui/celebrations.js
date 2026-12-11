/* Random surprise character celebrations (short, never block gameplay). */
(function () {
  const C = () => window.KOBI_CONFIG;
  let layer, lastAt = -99, count = 0, onCatch = null;

  function artFor(ch) {
    if (ch.image) return `<img src="${ch.image}" alt="" draggable="false">`;
    const A = KQ.Art, cats = C().cats;
    switch (ch.art) {
      case 'robot': return A.robot();
      case 'comet': return A.comet();
      case 'alien': return A.alien();
      case 'dragon': return A.dragon();
      case 'pup': return A.pup();
      case 'cat0': return cats[0].image ? `<img src="${cats[0].image}" alt="">` : A.cat(cats[0].fur, cats[0].stripes);
      case 'cat1': return cats[1].image ? `<img src="${cats[1].image}" alt="">` : A.cat(cats[1].fur, cats[1].stripes, { helmet: true });
      case 'catsShip': return A.catsShip(cats);
      default: return A.robot();
    }
  }
  function nameFor(ch) {
    if (ch.id === 'cat0' || ch.art === 'cat0') return C().cats[0].name;
    if (ch.id === 'cat1' || ch.art === 'cat1') return C().cats[1].name;
    if (ch.id === 'cats') return C().cats[0].name + ' ו' + C().cats[1].name;
    return ch.name;
  }

  function spawn(ch, extraClass) {
    const d = document.createElement('div');
    d.className = `char anim-${ch.animation} ${extraClass || ''}`;
    d.innerHTML = `<div class="char-body">${artFor(ch)}</div>`;
    if (ch.animation === 'chase') d.innerHTML += '<div class="yarn"></div>';
    layer.appendChild(d);
    return d;
  }

  function play(ch) {
    const A = KQ.Audio;
    const label = document.createElement('div');
    label.className = 'char-name';
    label.textContent = nameFor(ch) ? nameFor(ch) + '!' : '';
    if (ch.animation === 'rain') {
      KQ.FX.rain(90); A.play('sparkle'); setTimeout(() => A.play('sparkle'), 500);
      label.textContent = 'גשם כוכבים!';
      layer.appendChild(label); setTimeout(() => label.remove(), 2600);
      return;
    }
    if (ch.animation === 'parade') {
      const ids = ['robot', 'alien', 'pup', 'cat0', 'dragon'];
      const all = C().celebrations.characters;
      ids.forEach((id, i) => {
        const c = all.find((x) => x.id === id) || { art: id, animation: 'run' };
        const el = spawn(Object.assign({}, c, { animation: 'parade' }));
        el.style.animationDelay = i * 0.22 + 's';
        setTimeout(() => el.remove(), 4200);
      });
      label.textContent = 'מצעד החברים!';
      layer.appendChild(label); setTimeout(() => label.remove(), 3000);
      A.play('fanfare');
      return;
    }
    const el = spawn(ch);
    if (ch.catchable) {
      el.classList.add('catchable');
      el.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        if (el.dataset.caught) return;
        el.dataset.caught = 1;
        KQ.Coins.earn(KQ.SHOP.earn.surprise, e.clientX, e.clientY);
        KQ.FX.burst(e.clientX, e.clientY, '#ffa25e', 30);
        A.play('moon');
        onCatch && onCatch('s-cats');
      });
    }
    layer.appendChild(label);
    A.play(ch.animation === 'run' || ch.animation === 'fly' || ch.animation === 'ride' ? 'zoom' : 'boing');
    const dur = ch.animation === 'ride' ? 6500 : 4800; // slow enough to really see who it is
    setTimeout(() => el.remove(), dur);
    setTimeout(() => label.remove(), 3600);
  }

  function pickWeighted(list) {
    const total = list.reduce((s, c) => s + (c.weight || 1), 0);
    let r = Math.random() * total;
    for (const c of list) { r -= c.weight || 1; if (r <= 0) return c; }
    return list[0];
  }

  const Celebrations = {
    init(l, catchHandler) { layer = l; onCatch = catchHandler; },
    // called after each correct answer; returns true if something appeared
    maybe(answerIndex) {
      if (!KQ.Pets.canSpawn()) return;
      const cfg = C().celebrations;
      if (answerIndex < 2 || answerIndex - lastAt < cfg.minGap) return false;
      if (Math.random() > cfg.chance) return false;
      lastAt = answerIndex; count++;
      play(pickWeighted(cfg.characters.filter((c) => !c.needsImage || c.image)));
      return true;
    },
    force(id) {
      const ch = C().celebrations.characters.find((c) => c.id === id);
      if (ch) play(ch);
    },
    resetRun() { lastAt = -99; },
    artFor,
  };
  window.KQ = window.KQ || {};
  window.KQ.Celebrations = Celebrations;
})();
