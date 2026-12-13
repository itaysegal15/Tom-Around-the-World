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
  const live = new Set(); // keep utterances referenced (Chrome drops events of garbage-collected ones)

  function stop() {
    token++;
    if (currentAudio) { try { currentAudio.pause(); } catch (e) {} currentAudio = null; }
    if (synth && (synth.speaking || synth.pending)) { try { synth.cancel(); } catch (e) {} lastCancel = performance.now(); }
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
      const resolve = () => { began(); if (!over) { over = true; talking = Math.max(0, talking - 1); } res(); };
      setTimeout(began, 2500);   // never wait for ever for the start
      const done = () => { clearTimeout(guard); resolve(); };
      const est = 900 + (item.text || '').length * 110;
      let guard = setTimeout(resolve, est + 3000);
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
    /* say(item) or say('text'). Interrupts whatever is playing. */
    say(item) {
      if (typeof item === 'string') item = { text: item };
      stop();
      const t = token;
      let st; const started = new Promise((r) => (st = r));
      const p = speakOne(item, t, st);
      p.started = started;   // resolves when the voice is actually heard (a caption can appear just then)
      return p;
    },
    line(key) {
      const l = cfg().lines[key];
      if (l) return Voice.say(l);
      return Promise.resolve();
    },
    /* read a list in sequence; onEach(i) fires as each item starts (for highlighting). */
    /* opts: { rate, pitch, pause } – e.g. slower, warmer narration with longer pauses for country facts */
    async sequence(items, onEach, opts = {}) {
      stop();
      const t = token;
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
      }
      if (t === token) onEach && onEach(-1);
    },
  };

  window.KQ = window.KQ || {};
  window.KQ.Voice = Voice;
})();
