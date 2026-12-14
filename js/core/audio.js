/* Original synthesized sound effects + background music (Web Audio, no files needed).
   Sound effects and music have independent mute switches. */
(function () {
  let ctx = null, master = null, sfxBus = null, musicBus = null;
  const state = { sfx: true, music: true, track: null, timer: null, step: 0, nextTime: 0 };

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return ctx; }   // never wakes up in the background
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = state.sfx ? 0.55 : 0; sfxBus.connect(master);
    musicBus = ctx.createGain(); musicBus.gain.value = state.music ? 0.16 : 0; musicBus.connect(master);
    return ctx;
  }

  function tone(freq, t, dur, { type = 'sine', vol = 0.3, bus = sfxBus, slide = 0, attack = 0.005 } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(t, dur, { vol = 0.2, from = 400, to = 3000, q = 1.2 } = {}) {
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(sfxBus); src.start(t); src.stop(t + dur);
  }
  const N = (n) => 440 * Math.pow(2, (n - 69) / 12); // midi -> Hz

  const SFX = {
    click() { const t = ctx.currentTime; tone(880, t, 0.08, { type: 'triangle', vol: 0.25, slide: 1.5 }); },
    coin() { const t = ctx.currentTime; tone(N(88), t, 0.07, { type: 'square', vol: 0.07 }); tone(N(95), t + 0.07, 0.22, { type: 'square', vol: 0.07 }); },
    cash() { const t = ctx.currentTime; [76, 83, 88, 95].forEach((n, i) => tone(N(n), t + i * 0.08, 0.3, { type: 'square', vol: 0.06 })); noise(t + 0.3, 0.4, { vol: 0.05, from: 5000, to: 9000, q: 4 }); },
    swish() { const t = ctx.currentTime; noise(t, 0.35, { vol: 0.14, from: 900, to: 3800 }); [79, 84, 91].forEach((n, i) => tone(N(n), t + 0.25 + i * 0.09, 0.3, { type: 'triangle', vol: 0.2 })); },
    pop() { const t = ctx.currentTime; tone(520, t, 0.12, { type: 'sine', vol: 0.3, slide: 2.2 }); },
    whoosh() { const t = ctx.currentTime; noise(t, 1.0, { vol: 0.12, from: 300, to: 2600 }); tone(180, t, 0.9, { type: 'sawtooth', vol: 0.03, slide: 2.5 }); },
    correct() {
      const t = ctx.currentTime;
      [72, 76, 79, 84].forEach((n, i) => tone(N(n), t + i * 0.07, 0.25, { type: 'triangle', vol: 0.28 }));
      tone(N(96), t + 0.28, 0.4, { type: 'sine', vol: 0.12 });
    },
    wrong() {
      const t = ctx.currentTime;
      tone(330, t, 0.18, { type: 'square', vol: 0.09, slide: 0.7 });
      tone(240, t + 0.16, 0.3, { type: 'square', vol: 0.09, slide: 0.6 });
    },
    // success: glitter, then a short "ta-daa!" (said before the country's name)
    tada() {
      const t = ctx.currentTime;
      noise(t, 0.45, { vol: 0.06, from: 5000, to: 10000, q: 4 });
      [91, 96, 100, 103].forEach((n, i) => tone(N(n), t + i * 0.05, 0.25, { type: 'sine', vol: 0.12 }));
      tone(N(72), t + 0.22, 0.14, { type: 'square', vol: 0.08 }); tone(N(60), t + 0.22, 0.14, { type: 'triangle', vol: 0.14 });
      [72, 76, 79, 84].forEach((n) => tone(N(n), t + 0.38, 0.55, { type: 'square', vol: 0.05 }));
      tone(N(48), t + 0.38, 0.6, { type: 'triangle', vol: 0.18 });
    },
    // a mistake: a short game-show buzzer (before the "oops" line)
    buzzer() {
      const t = ctx.currentTime;
      tone(N(43), t, 0.42, { type: 'sawtooth', vol: 0.1 }); tone(N(44), t, 0.42, { type: 'square', vol: 0.06 });
    },
    heart() { const t = ctx.currentTime; tone(600, t, 0.25, { type: 'triangle', vol: 0.2, slide: 0.4 }); },
    moon() {
      const t = ctx.currentTime;
      [84, 88, 91, 96, 100, 103].forEach((n, i) => tone(N(n), t + i * 0.06, 0.5, { type: 'sine', vol: 0.18 }));
      noise(t, 0.8, { vol: 0.05, from: 4000, to: 9000, q: 4 });
    },
    fanfare() {
      const t = ctx.currentTime;
      const mel = [[67, 0], [72, 0.12], [76, 0.24], [79, 0.36], [76, 0.56], [79, 0.68], [84, 0.8]];
      mel.forEach(([n, d]) => { tone(N(n), t + d, 0.32, { type: 'square', vol: 0.08 }); tone(N(n - 12), t + d, 0.32, { type: 'triangle', vol: 0.12 }); });
      tone(N(48), t + 0.8, 0.9, { type: 'triangle', vol: 0.2 });
    },
    record() {
      const t = ctx.currentTime;
      [60, 64, 67, 72, 67, 72, 76, 79, 84].forEach((n, i) => tone(N(n + 7), t + i * 0.08, 0.3, { type: 'square', vol: 0.07 }));
      noise(t + 0.6, 0.6, { vol: 0.06, from: 5000, to: 9000, q: 3 });
    },
    launch() { const t = ctx.currentTime; noise(t, 2.2, { vol: 0.22, from: 120, to: 1800, q: 0.7 }); tone(70, t, 2.0, { type: 'sawtooth', vol: 0.06, slide: 3 }); },
    sparkle() { const t = ctx.currentTime; [96, 100, 103].forEach((n, i) => tone(N(n), t + i * 0.05, 0.2, { vol: 0.1 })); },
    boing() { const t = ctx.currentTime; tone(220, t, 0.35, { type: 'sine', vol: 0.25, slide: 3 }); },
    // triumphant original jingle for catching a Power Moon
    moonget() {
      const t = ctx.currentTime;
      const mel = [[72, 0, .14], [76, .14, .14], [79, .28, .14], [84, .42, .3], [83, .78, .12], [84, .9, .12], [88, 1.02, .7]];
      mel.forEach(([n, d, l]) => { tone(N(n), t + d, l + .15, { type: 'square', vol: 0.09 }); tone(N(n + 12), t + d, l + .1, { type: 'sine', vol: 0.08 }); });
      [[48, 0], [55, .42], [60, 1.02]].forEach(([n, d]) => tone(N(n), t + d, .7, { type: 'triangle', vol: 0.25 }));
      [64, 67, 72].forEach((n) => tone(N(n), t + 1.02, 1.1, { type: 'triangle', vol: 0.1, attack: 0.02 }));
      noise(t + 1.0, 1.4, { vol: 0.08, from: 5000, to: 11000, q: 3 });
      [96, 100, 103, 108].forEach((n, i) => tone(N(n), t + 1.1 + i * 0.07, 0.4, { vol: 0.07 }));
    },
    // gentle pet sounds (all synthesized)
    bark() {
      const t = ctx.currentTime;
      [0, 0.22].forEach((d) => {
        const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(520, t + d); o.frequency.exponentialRampToValueAtTime(300, t + d + 0.12);
        f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 1.4;
        g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.32, t + d + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.14);
        o.connect(f); f.connect(g); g.connect(sfxBus); o.start(t + d); o.stop(t + d + 0.2);
        noise(t + d, 0.08, { vol: 0.06, from: 1200, to: 700, q: 1 });
      });
    },
    meow() {
      const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(), lfo = ctx.createOscillator(), lg = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(560, t); o.frequency.linearRampToValueAtTime(820, t + 0.18); o.frequency.linearRampToValueAtTime(480, t + 0.55);
      lfo.frequency.value = 7; lg.gain.value = 14; lfo.connect(lg); lg.connect(o.frequency);
      f.type = 'bandpass'; f.frequency.setValueAtTime(1100, t); f.frequency.linearRampToValueAtTime(1600, t + 0.2); f.frequency.linearRampToValueAtTime(900, t + 0.55); f.Q.value = 3;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.28, t + 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      o.connect(f); f.connect(g); g.connect(sfxBus); o.start(t); lfo.start(t); o.stop(t + 0.65); lfo.stop(t + 0.65);
    },
    purr() {
      const t = ctx.currentTime, len = 1.1;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * len), ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (0.5 + 0.5 * Math.sin((i / ctx.sampleRate) * 2 * Math.PI * 24));
      const src = ctx.createBufferSource(); src.buffer = buf;
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      src.connect(f); f.connect(g); g.connect(sfxBus); src.start(t); src.stop(t + len);
    },
    magic() {
      const t = ctx.currentTime;
      [79, 83, 86, 91, 95, 98, 103].forEach((n, i) => tone(N(n), t + i * 0.055, 0.45, { type: 'sine', vol: 0.12 }));
      tone(N(67), t, 0.9, { type: 'triangle', vol: 0.12, attack: 0.05 });
      noise(t + 0.1, 0.9, { vol: 0.05, from: 6000, to: 12000, q: 4 });
    },
    boom() { const t = ctx.currentTime; noise(t, 0.6, { vol: 0.25, from: 900, to: 90, q: 0.8 }); tone(90, t, 0.5, { type: 'sine', vol: 0.3, slide: 0.4 }); },
    yay() { // short bright "success" sparkle for every correct answer
      const t = ctx.currentTime;
      [84, 88, 91, 96].forEach((n, i) => tone(N(n), t + 0.32 + i * 0.045, 0.22, { type: 'sine', vol: 0.12 }));
    },
    zoom() { const t = ctx.currentTime; tone(300, t, 0.5, { type: 'sawtooth', vol: 0.05, slide: 4 }); noise(t, 0.5, { vol: 0.08, from: 800, to: 6000 }); },
  };

  // --- music: tiny step sequencer --------------------------------------------
  const TRACKS = {
    game: { bpm: 112, steps: 32,
      lead: [72, 0, 76, 0, 79, 0, 76, 0, 74, 0, 77, 0, 81, 0, 79, 0, 76, 0, 79, 0, 84, 0, 81, 79, 77, 0, 76, 0, 74, 0, 0, 0],
      bass: [48, 0, 0, 0, 55, 0, 0, 0, 50, 0, 0, 0, 57, 0, 0, 0, 53, 0, 0, 0, 60, 0, 0, 0, 55, 0, 0, 0, 55, 0, 0, 0] },
    menu: { bpm: 96, steps: 32,
      lead: [76, 0, 0, 79, 0, 0, 84, 0, 83, 0, 79, 0, 0, 0, 0, 0, 74, 0, 0, 77, 0, 0, 81, 0, 79, 0, 76, 0, 0, 0, 0, 0],
      bass: [48, 0, 55, 0, 60, 0, 55, 0, 47, 0, 55, 0, 59, 0, 55, 0, 45, 0, 52, 0, 57, 0, 52, 0, 43, 0, 50, 0, 55, 0, 50, 0] },
    space: { bpm: 84, steps: 32,
      lead: [84, 0, 79, 0, 76, 0, 79, 0, 86, 0, 81, 0, 77, 0, 81, 0, 84, 0, 79, 0, 76, 0, 72, 0, 74, 0, 79, 0, 83, 0, 0, 0],
      bass: [36, 0, 0, 0, 0, 0, 0, 0, 41, 0, 0, 0, 0, 0, 0, 0, 33, 0, 0, 0, 0, 0, 0, 0, 43, 0, 0, 0, 0, 0, 0, 0] },
  };
  function schedule() {
    const tr = TRACKS[state.track];
    if (!tr || !ctx) return;
    const stepDur = 60 / tr.bpm / 2;
    while (state.nextTime < ctx.currentTime + 0.25) {
      const i = state.step % tr.steps, t = state.nextTime;
      if (tr.lead[i]) tone(N(tr.lead[i]), t, stepDur * 1.6, { type: state.track === 'space' ? 'sine' : 'triangle', vol: 0.22, bus: musicBus, attack: 0.02 });
      if (tr.bass[i]) tone(N(tr.bass[i]), t, stepDur * (state.track === 'space' ? 7 : 1.8), { type: 'sine', vol: 0.3, bus: musicBus, attack: 0.02 });
      if (state.track !== 'space' && i % 4 === 2) tone(N(96), t, 0.04, { type: 'square', vol: 0.015, bus: musicBus });
      state.step++; state.nextTime += stepDur;
    }
  }

  // rising tension: accelerating arpeggio, climbing pitch, drum roll and a noise riser
  function buildup(sec) {
    const t0 = ctx.currentTime + 0.05;
    const chord = [0, 4, 7, 12];
    let t = 0, i = 0;
    while (t < sec) {
      const p = t / sec;
      const gap = 0.22 - 0.17 * p;                       // notes get faster
      const root = 60 + Math.floor(p * 4) * 2;           // key climbs every quarter
      tone(N(root + chord[i % 4] + (i % 8 >= 4 ? 12 : 0)), t0 + t, gap * 1.6, { type: 'triangle', vol: 0.06 + 0.14 * p });
      if (i % 2 === 0) noise(t0 + t, 0.06, { vol: 0.03 + 0.12 * p, from: 1800, to: 2400, q: 1 }); // snare roll
      t += gap; i++;
    }
    tone(N(36), t0, sec, { type: 'sawtooth', vol: 0.04, slide: 4, attack: sec * 0.8 });
    noise(t0 + sec * 0.4, sec * 0.6, { vol: 0.12, from: 300, to: 7000, q: 0.9 });
  }

  const Audio = {
    unlock() { ensure(); },
    raw() { return ensure() ? { ctx, out: master } : null; },   // for the room's speaker songs
    buildup(sec) { if (state.sfx && ensure()) try { buildup(sec); } catch (e) {} },
    play(name) {
      if (!state.sfx || !ensure() || !SFX[name]) return;
      try { SFX[name](); } catch (e) { /* ignore */ }
    },
    music(track) {
      if (state.track === track) return;
      state.track = track;
      clearInterval(state.timer); state.timer = null;
      if (!track || !ensure()) return;
      state.step = 0; state.nextTime = ctx.currentTime + 0.1;
      state.timer = setInterval(schedule, 80);
    },
    setSfx(on) { state.sfx = on; if (sfxBus) sfxBus.gain.value = on ? 0.55 : 0; },
    setMusic(on) { state.music = on; if (musicBus && ctx) musicBus.gain.setTargetAtTime(on && !state.hush ? 0.16 : 0, ctx.currentTime, 0.1); },
    duck(on) { if (musicBus && state.music && !state.hush) musicBus.gain.setTargetAtTime(on ? 0.05 : 0.16, ctx.currentTime, 0.15); },
    // the room's speaker is playing: the background music stays silent whatever else happens
    hush(on) { state.hush = on; if (musicBus && ctx) musicBus.gain.setTargetAtTime(on || !state.music ? 0 : 0.16, ctx.currentTime, 0.05); },
    pauseAll() { if (ctx && ctx.state === 'running') ctx.suspend(); },
    resumeAll() { if (ctx && ctx.state === 'suspended') ctx.resume(); },
  };

  window.KQ = window.KQ || {};
  window.KQ.Audio = Audio;
})();
