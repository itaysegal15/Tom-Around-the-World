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
  function speakOne(item, myToken) {
    return new Promise((resolve) => {
      if (!enabled || myToken !== token) return resolve();
      const done = () => { clearTimeout(guard); resolve(); };
      const est = 900 + (item.text || '').length * 110;
      let guard = setTimeout(resolve, est + 3000);
      const packed = item.audio || (window.KOBI_VOICE_PACK || {})[item.text];
      const spoken = item.say || item.text; // `say`: the same words with niqqud, so the voice pronounces them right
      if (packed) {
        const a = new Audio(packed);
        currentAudio = a;
        a.onended = done; a.onerror = () => { currentAudio = null; ttsSpeak(spoken, done, myToken); };
        a.play().catch(() => ttsSpeak(spoken, done, myToken));
        return;
      }
      ttsSpeak(spoken, done, myToken);
    });
  }

  /* Always try the device's Hebrew text-to-speech: Android picks its own Hebrew voice for 'he-IL'
     even when the browser's voice list doesn't show one. Never falls back to an English voice. */
  function ttsSpeak(text, done, myToken) {
    if (!synth || !cfg().tts || !text) { setTimeout(done, 300); return; }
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
      u.onstart = () => { failures = 0; };
      u.onend = fin;
      u.onerror = (e) => { if (e && e.error && !/interrupted|canceled/.test(e.error)) failures++; fin(); };
      try { if (synth.paused) synth.resume(); synth.speak(u); } catch (e) { fin(); }
    }, wait);
  }

  const Voice = {
    setEnabled(on) { enabled = on; if (!on) stop(); },
    // false only when speech is missing or has actually failed several times
    hasHebrew() { return !!synth && failures < 3; },
    voiceName() { pickVoice(); return heVoice ? heVoice.name : ''; },
    stop,
    /* say(item) or say('text'). Interrupts whatever is playing. */
    say(item) {
      if (typeof item === 'string') item = { text: item };
      stop();
      const t = token;
      return speakOne(item, t);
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
      for (let i = 0; i < items.length; i++) {
        if (t !== token) return;
        onEach && onEach(i);
        rateOverride = opts.rate || null; pitchOverride = opts.pitch || null;
        await speakOne(items[i], t);
        rateOverride = pitchOverride = null;
        await new Promise((r) => setTimeout(r, opts.pause || 180));
      }
      if (t === token) onEach && onEach(-1);
    },
  };

  window.KQ = window.KQ || {};
  window.KQ.Voice = Voice;
})();
