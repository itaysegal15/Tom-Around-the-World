/* Hebrew voice: plays a parent recording when configured, otherwise Hebrew TTS.
   Gracefully falls back to visual-only feedback when no Hebrew voice exists. */
(function () {
  const cfg = () => window.KOBI_CONFIG.voice;
  let enabled = true;
  let heVoice = null;
  let voicesKnown = false;
  let currentAudio = null;
  let token = 0;
  let rateOverride = null, pitchOverride = null;
  const synth = window.speechSynthesis;

  function pickVoice() {
    if (!synth) return;
    const vs = synth.getVoices() || [];
    if (vs.length) voicesKnown = true;
    heVoice = vs.find((v) => /^(he|iw)([-_]|$)/i.test(v.lang)) || null;
  }
  if (synth) {
    pickVoice();
    if ('onvoiceschanged' in synth) synth.onvoiceschanged = pickVoice;
  }

  let lastCancel = 0, failures = 0;
  // the narrator is never cut off by itself: a new line waits for the one being said, unless the user
  // tapped just now (then what the tap asks for is said at once). Tapped: the time of the last tap.
  let tapped = 0, paused = false, pausedAudio = null;
  document.addEventListener('pointerdown', () => { tapped = performance.now(); }, true);
  const sleepMs = (ms) => new Promise((r) => setTimeout(r, ms));
  async function waitUnpaused() { while (paused) await sleepMs(120); }
  // before a new line: cut the old one only right after a tap; otherwise wait for it to end (at most 15 s)
  // a line that matters more (a new moon) is waiting: whoever reads a list lets it in between sentences
  let prioWait = 0, prioTalking = 0;
  async function turn(cut) {
    if ((cut || performance.now() - tapped < 600) && !prioTalking) { stop(); return token; }
    const t = token, t0 = performance.now();
    while ((talking > 0 || paused) && performance.now() - t0 < 15000) {
      await sleepMs(80);
      if (t !== token) return -1;   // stopped meanwhile (a tap, leaving the game): this line is dropped
    }
    return token;
  }
  const live = new Set(); // keep utterances referenced (Chrome drops events of garbage-collected ones)

  const active = new Set();   // the lines being said now (their "finished" functions)
  /* While the game is paused (another screen is open over it), the paused line is kept aside, and what
     that screen says goes through its own small channel – so the paused line goes on later from where it was. */
  let ov = null, ovTok = 0, ovDone = null;
  function stopOverlay() { ovTok++; if (ov) { try { ov.pause(); } catch (e) {} ov = null; } if (ovDone) { const d = ovDone; ovDone = null; d(); } }
  function overlayOne(item, t) {
    return new Promise((res) => {
      const src = item.audio || (window.KOBI_VOICE_PACK || {})[item.text];
      if (!enabled || t !== ovTok || !src) return setTimeout(res, src || !enabled ? 0 : 400);
      const a = ov = new Audio(/^https?:/.test(src) ? src : (window.KOBI_VOICE_BASE || '') + src);
      let over = false; const end = () => { if (over) return; over = true; if (ovDone === end) ovDone = null; res(); };
      ovDone = end; a.onended = a.onerror = end; a.play().catch(end);
      setTimeout(end, 900 + (item.text || '').length * 110 + 3000);
    });
  }
  // everything stops – also a paused line (leaving the game)
  function reset() { paused = false; pausedAudio = null; stopOverlay(); stopMain(); }
  function stop() { if (paused) { stopOverlay(); return; } stopMain(); }   // while paused only the screen on top is stopped
  function stopMain() {
    token++;
    if (currentAudio) { try { currentAudio.pause(); } catch (e) {} currentAudio = null; }
    if (synth && (synth.speaking || synth.pending)) { try { synth.cancel(); } catch (e) {} lastCancel = performance.now(); }
    [...active].forEach((f) => f());   // what was cut is finished now (so the next line doesn't wait for it)
  }

  // speak one item: { text, audio }. Returns a promise resolved when finished (or timed out).
  let talking = 0; // how many lines are being said right now
  function speakOne(item, myToken, onStart) {
    let startedOnce = false;
    const began = () => { if (!startedOnce) { startedOnce = true; onStart && onStart(); } };
    return new Promise((res) => {
      if (!enabled || myToken !== token) { began(); return res(); }
      talking++;
      let over = false;
      const resolve = () => { began(); active.delete(resolve); if (!over) { over = true; talking = Math.max(0, talking - 1); } res(); };
      active.add(resolve);
      setTimeout(began, 2500);   // never wait for ever for the start
      const done = () => { clearTimeout(guard); resolve(); };
      const est = 900 + (item.text || '').length * 110;
      const guardFn = () => { if (paused) { guard = setTimeout(guardFn, 400); return; } resolve(); };   // (no timeout while paused)
      let guard = setTimeout(guardFn, est + 3000);
      const packed = item.audio || (window.KOBI_VOICE_PACK || {})[item.text];
      const spoken = item.say || item.text; // `say`: the same words with niqqud, so the voice pronounces them right
      if (packed) {
        const a = item._a || new Audio(/^https?:/.test(packed) ? packed : (window.KOBI_VOICE_BASE || '') + packed);
        currentAudio = a;
        a.addEventListener('playing', began, { once: true });
        a.onended = done; a.onerror = () => { currentAudio = null; ttsSpeak(spoken, done, myToken, began); };
        a.play().catch(() => ttsSpeak(spoken, done, myToken, began));
        return;
      }
      ttsSpeak(spoken, done, myToken, began);
    });
  }

  /* Always try the device's Hebrew text-to-speech: Android picks its own Hebrew voice for 'he-IL'
     even when the browser's voice list doesn't show one. Never falls back to an English voice. */
  function ttsSpeak(text, done, myToken, began) {
    if (!synth || !cfg().tts || !text) { began && began(); setTimeout(done, 300); return; }
    // Chrome on Android ignores speak() called right after cancel(): wait a moment
    const wait = Math.max(0, 120 - (performance.now() - lastCancel));
    setTimeout(() => {
      if (myToken !== token) return done();
      pickVoice();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = heVoice ? heVoice.lang : 'he-IL';
      if (heVoice) u.voice = heVoice;
      u.rate = rateOverride || cfg().rate; u.pitch = pitchOverride || cfg().pitch;
      u.volume = 1;
      live.add(u);
      const fin = () => { live.delete(u); done(); };
      u.onstart = () => { failures = 0; began && began(); };
      u.onend = fin;
      u.onerror = (e) => { if (e && e.error && !/interrupted|canceled/.test(e.error)) failures++; fin(); };
      try { if (synth.paused) synth.resume(); synth.speak(u); } catch (e) { fin(); }
    }, wait);
  }

  const Voice = {
    // is the narrator talking right now? (no new surprises pop up while she talks)
    busy() { return talking > 0 || !!(synth && synth.speaking); },
    setEnabled(on) { enabled = on; if (!on) stop(); },
    // false only when speech is missing or has actually failed several times
    hasHebrew() { return !!synth && failures < 3; },
    voiceName() { pickVoice(); return heVoice ? heVoice.name : ''; },
    stop,
    reset,
    // the game is paused / another screen is open: the clip stops where it is, and goes on from there on resume()
    pause() {
      if (paused) return; paused = true;
      if (currentAudio && !currentAudio.paused) { pausedAudio = currentAudio; try { currentAudio.pause(); } catch (e) {} }
      if (synth && synth.speaking) { try { synth.pause(); } catch (e) {} }
    },
    resume() {
      if (!paused) return; stopOverlay(); paused = false;
      if (pausedAudio && pausedAudio === currentAudio) { pausedAudio.play().catch(() => { if (pausedAudio && pausedAudio.onended) pausedAudio.onended(); }); }
      pausedAudio = null;
      if (synth && synth.paused) { try { synth.resume(); } catch (e) {} }
    },
    isPaused() { return paused; },
    // fade the clip playing now out over ms, then stop (the phone's own voice can't fade: it just stops)
    fade(ms = 400) {
      const a = currentAudio;
      if (!a || a.paused) { stop(); return; }
      token++; currentAudio = null;   // whatever comes next in a sequence is not said
      const v0 = a.volume, t0 = performance.now();
      const step = (now) => { const p = Math.min(1, (now - t0) / ms); try { a.volume = v0 * (1 - p); } catch (e) {} if (p < 1) requestAnimationFrame(step); else { try { a.pause(); } catch (e) {} if (a.onended) a.onended(); } };
      requestAnimationFrame(step);
      if (synth && (synth.speaking || synth.pending)) { try { synth.cancel(); } catch (e) {} lastCancel = performance.now(); }
    },
    // ms left of the clip playing now (null when unknown)
    remaining() { const a = currentAudio; return a && !a.paused && !a.ended && isFinite(a.duration) && a.duration ? (a.duration - a.currentTime) * 1000 : null; },
    /* say(item) or say('text'). Right after a tap (or with opts.cut) it interrupts what is being said;
       otherwise it waits for it to end. */
    say(item, opts = {}) {
      if (typeof item === 'string') item = { text: item };
      if (paused) {   // a screen over the paused game: its own channel (the paused line stays where it is)
        stopOverlay(); const p = overlayOne(item, ovTok); p.started = p; return p;
      }
      let st; const started = new Promise((r) => (st = r));
      if (opts.prio) prioWait++;
      let waiting = !!opts.prio; const unwait = () => { if (waiting) { waiting = false; prioWait--; } };
      const p = turn(opts.cut).then(async (t) => {
        if (t < 0) { unwait(); st(); return; }
        await waitUnpaused();
        if (t !== token) { unwait(); st(); return; }
        if (opts.prio) prioTalking++;
        unwait();
        try { return await speakOne(item, t, st); } finally { if (opts.prio) prioTalking--; }
      });
      p.started = started;   // resolves when the voice is actually heard (a caption can appear just then)
      return p;
    },
    // say it after ms (e.g. after a "ta-daa" or a buzzer); the promise has .started like say()
    sayLater(ms, item, opts) {
      let st; const started = new Promise((r) => (st = r));
      const p = new Promise((r) => setTimeout(r, ms)).then(() => { const q = Voice.say(item, opts); q.started.then(st); return q; });
      p.started = started; return p;
    },
    line(key) {
      const l = cfg().lines[key];
      if (l) return Voice.say(l);
      return Promise.resolve();
    },
    /* read a list in sequence; onEach(i) fires as each item starts (for highlighting). */
    /* opts: { rate, pitch, pause } – e.g. slower, warmer narration with longer pauses for country facts */
    async sequence(items, onEach, opts = {}) {
      if (paused) {
        stopOverlay(); const t = ovTok;
        for (let i = 0; i < items.length; i++) { if (t !== ovTok) return; onEach && onEach(i); await overlayOne(items[i], t); }
        onEach && onEach(-1); return;
      }
      const t = await turn(opts.cut);
      if (t < 0) return;
      await waitUnpaused(); if (t !== token) return;
      const pack = window.KOBI_VOICE_PACK || {};
      // the phone's own voice waits a long moment before every new sentence, so when any part
      // has no recorded clip, everything is said as ONE sentence and the highlights follow by timing
      if (items.some((it) => !it.audio && !pack[it.text])) {
        const parts = items.map((it) => String(it.say || it.text || '').trim());
        const text = parts.map((p) => (/[.!?,]$/.test(p) ? p : p + ',')).join(' ');
        rateOverride = opts.rate || null; pitchOverride = opts.pitch || null;
        const rate = rateOverride || cfg().rate || 1;
        const total = parts.reduce((n, p) => n + p.length, 0) || 1;
        const timers = [];
        if (onEach) {
          let at = 0;
          parts.forEach((p, i) => { timers.push(setTimeout(() => t === token && onEach(i), at)); at += (p.length * 78 + 260) / rate; });
        }
        await speakOne({ text, say: text }, t);
        timers.forEach(clearTimeout);
        rateOverride = pitchOverride = null;
        if (t === token) onEach && onEach(-1);
        return total;
      }
      // load every clip now, so there is no waiting (a silent gap) between the sentences
      items = items.map((it) => {
        const src = it.audio || pack[it.text];
        if (!src) return it;
        const a = new Audio(/^https?:/.test(src) ? src : (window.KOBI_VOICE_BASE || '') + src); a.preload = 'auto';
        try { a.load(); } catch (e) { /* plays anyway */ }
        return Object.assign({}, it, { _a: a });
      });
      for (let i = 0; i < items.length; i++) {
        if (t !== token) return;
        onEach && onEach(i);
        await speakOne(items[i], t);
        if (i < items.length - 1) await new Promise((r) => setTimeout(r, opts.pause != null ? Math.min(opts.pause, 250) : 60));
        await waitUnpaused();
        // never two voices at once: a line that came in between (a new moon first of all) is said whole first
        const w0 = performance.now();
        while ((prioWait > 0 || talking > 0) && t === token && performance.now() - w0 < 15000) await sleepMs(80);
      }
      if (t === token) onEach && onEach(-1);
    },
  };

  window.KQ = window.KQ || {};
  window.KQ.Voice = Voice;
})();
