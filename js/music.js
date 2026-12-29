/* =========================================================
   Birthday soundtrack — three original tracks, synthesised live
   with Web Audio: drums, sub bass, chords, leads, a shared
   hall reverb and a ping-pong echo. One track per section;
   they crossfade as the page scrolls.
   ========================================================= */
window.BirthdayMusic = (() => {
  "use strict";

  const SONGS = (window.BIRTHDAY && window.BIRTHDAY.songs) || [];
  let ctx = null, out, bus, comp, reverbIn, delayIn, noiseBuf;
  let on = false, current = 0, timer = 0;
  const tracks = [];
  const listeners = [];

  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

  /* ---------- audio graph ---------- */
  function init() {
    if (ctx) return true;
    // iOS 17+: play through the silent switch like a video would
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch {}
    try { ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "playback" }); }
    catch { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return false; } }

    // iOS/Android suspend or "interrupt" audio on lock screen, calls and app switching:
    // wake it up again when the page comes back or on the next touch
    const wake = () => { if (on && ctx && ctx.state !== "running") ctx.resume().catch(() => {}); };
    document.addEventListener("visibilitychange", () => { if (!document.hidden) wake(); });
    addEventListener("pageshow", wake);
    ["pointerdown", "touchend", "keydown"].forEach(t => addEventListener(t, wake, { passive: true }));

    out = ctx.createGain(); out.gain.value = 0.0001;
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.25;
    bus = ctx.createGain(); bus.gain.value = 0.8;
    bus.connect(comp).connect(out).connect(ctx.destination);

    // hall reverb from a generated impulse response
    const conv = ctx.createConvolver();
    const len = ctx.sampleRate * 3.2;
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    conv.buffer = ir;
    reverbIn = ctx.createGain(); reverbIn.gain.value = 1;
    const revOut = ctx.createGain(); revOut.gain.value = 0.55;
    reverbIn.connect(conv).connect(revOut).connect(bus);

    // ping-pong echo (left/right bounce)
    delayIn = ctx.createGain();
    const dl = ctx.createDelay(2), dr = ctx.createDelay(2);
    const fb = ctx.createGain(); fb.gain.value = 0.42;
    const tone = ctx.createBiquadFilter(); tone.type = "lowpass"; tone.frequency.value = 3200;
    const merger = ctx.createChannelMerger(2);
    delayIn.connect(dl);
    dl.connect(dr); dr.connect(tone).connect(fb).connect(dl);
    dl.connect(merger, 0, 0); dr.connect(merger, 0, 1);
    const delOut = ctx.createGain(); delOut.gain.value = 0.5;
    merger.connect(delOut).connect(bus);
    delOut.connect(reverbIn);
    tracks.delayL = dl; tracks.delayR = dr;

    // shared noise buffer for drums
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const nd = noiseBuf.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

    DEFS.forEach((def, i) => tracks.push(makeTrack(def, i)));
    return true;
  }

  function makeTrack(def, i) {
    const gain = ctx.createGain(); gain.gain.value = 0.0001;
    gain.connect(bus);
    const duck = ctx.createGain(); duck.connect(gain);   // sidechain bus for pads/chords
    const t = { def, gain, duck, running: false, step: 0, next: 0, bar: 0, audio: null };
    const file = SONGS[i] && SONGS[i].file;
    if (file) {
      const a = new Audio(file);
      a.loop = true; a.preload = "auto"; a.crossOrigin = "anonymous";
      ctx.createMediaElementSource(a).connect(gain);
      t.audio = a;
    }
    return t;
  }

  /* ---------- instruments ---------- */
  function env(g, t, a, peak, dec, sustainEnd) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec + (sustainEnd || 0));
  }
  function sends(node, rev = 0, del = 0) {
    if (rev) { const r = ctx.createGain(); r.gain.value = rev; node.connect(r).connect(reverbIn); }
    if (del) { const d = ctx.createGain(); d.gain.value = del; node.connect(d).connect(delayIn); }
  }

  const I = {
    kick(T, t, v = 1) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(160, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
      env(g, t, 0.003, 0.95 * v, 0.42);
      o.connect(g).connect(T.gain);
      o.start(t); o.stop(t + 0.5);
      if (T === tracks[current]) {
        setTimeout(() => dispatchEvent(new Event("music:beat")), Math.max(0, (t - ctx.currentTime) * 1000));
      }
      // sidechain pump
      T.duck.gain.cancelScheduledValues(t);
      T.duck.gain.setValueAtTime(0.25, t);
      T.duck.gain.linearRampToValueAtTime(1, t + 0.32);
    },
    noise(T, t, { type = "highpass", freq = 8000, q = 0.8, dec = 0.05, vol = 0.2, rev = 0, pan = 0 } = {}) {
      const s = ctx.createBufferSource(); s.buffer = noiseBuf;
      const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = ctx.createGain();
      env(g, t, 0.002, vol, dec);
      let node = s.connect(f).connect(g);
      if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; node = node.connect(p); }
      node.connect(T.gain);
      sends(node, rev);
      s.start(t, Math.random() * 1.5); s.stop(t + dec + 0.1);
    },
    hat(T, t, v = 0.12, open = false) { I.noise(T, t, { freq: 7500, dec: open ? 0.22 : 0.04, vol: v, pan: (Math.random() - .5) * .4 }); },
    clap(T, t, v = 0.35) {
      [0, 0.011, 0.023].forEach((o, k) => I.noise(T, t + o, { type: "bandpass", freq: 1600, q: 1.2, dec: k === 2 ? 0.16 : 0.02, vol: v, rev: 0.35 }));
    },
    snare(T, t, v = 0.3) {
      I.noise(T, t, { type: "bandpass", freq: 2200, q: 0.6, dec: 0.14, vol: v, rev: 0.4 });
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 190; env(g, t, 0.002, v * 0.8, 0.08);
      o.connect(g).connect(T.gain); o.start(t); o.stop(t + 0.15);
    },
    sweep(T, t, dur = 1.6, v = 0.12) {
      const s = ctx.createBufferSource(); s.buffer = noiseBuf;
      const f = ctx.createBiquadFilter(); f.type = "highpass"; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(9000, t + dur);
      const g = ctx.createGain(); env(g, t, 0.01, v, dur);
      s.connect(f).connect(g).connect(T.gain); sends(g, 0.6);
      s.start(t); s.stop(t + dur + 0.1);
    },
    bass(T, t, m, len, v = 0.5) {
      const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
      o.type = "sine"; o2.type = "sawtooth";
      o.frequency.value = o2.frequency.value = mtof(m);
      f.type = "lowpass"; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(220, t + len);
      const g2 = ctx.createGain(); g2.gain.value = 0.25;
      o.connect(g); o2.connect(g2).connect(g);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + 0.01);
      g.gain.setValueAtTime(v, t + len * 0.8);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      g.connect(f).connect(T.gain);
      o.start(t); o2.start(t); o.stop(t + len + 0.05); o2.stop(t + len + 0.05);
    },
    pad(T, t, notes, len, v = 0.05, cutoff = 1400) {
      notes.forEach(m => {
        [-9, 0, 9].forEach(det => {
          const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
          o.type = "sawtooth"; o.frequency.value = mtof(m); o.detune.value = det;
          f.type = "lowpass"; f.frequency.value = cutoff; f.Q.value = 0.4;
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(v, t + 0.5);
          g.gain.setValueAtTime(v, t + len - 0.3);
          g.gain.linearRampToValueAtTime(0.0001, t + len + 0.6);
          o.connect(f).connect(g).connect(T.duck);
          sends(g, 0.7);
          o.start(t); o.stop(t + len + 0.7);
        });
      });
    },
    stab(T, t, notes, v = 0.05, len = 0.22) {
      notes.forEach(m => {
        [-14, -5, 5, 14].forEach(det => {
          const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
          o.type = "sawtooth"; o.frequency.value = mtof(m); o.detune.value = det;
          f.type = "lowpass"; f.frequency.setValueAtTime(4200, t); f.frequency.exponentialRampToValueAtTime(700, t + len);
          env(g, t, 0.005, v, len);
          o.connect(f).connect(g).connect(T.duck);
          sends(g, 0.45, 0.25);
          o.start(t); o.stop(t + len + 0.1);
        });
      });
    },
    pluck(T, t, m, v = 0.12, dec = 0.35, del = 0.5) {
      const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
      o.type = "square"; o.frequency.value = mtof(m);
      f.type = "lowpass"; f.frequency.setValueAtTime(5000, t); f.frequency.exponentialRampToValueAtTime(500, t + dec);
      env(g, t, 0.003, v, dec);
      o.connect(f).connect(g).connect(T.gain);
      sends(g, 0.35, del);
      o.start(t); o.stop(t + dec + 0.1);
    },
    keys(T, t, notes, v = 0.07, dec = 1.8) {   // electric-piano-ish
      notes.forEach((m, k) => {
        const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), g2 = ctx.createGain();
        o.type = "sine"; o2.type = "sine";
        o.frequency.value = mtof(m); o2.frequency.value = mtof(m) * 4;
        g2.gain.setValueAtTime(v * 0.35, t + k * 0.012); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
        env(g, t + k * 0.012, 0.004, v, dec);
        o2.connect(g2).connect(g); o.connect(g).connect(T.duck);
        sends(g, 0.5, 0.18);
        o.start(t); o2.start(t); o.stop(t + dec + 0.2); o2.stop(t + 0.4);
      });
    },
    bell(T, t, m, v = 0.09, dec = 1.6) {
      [[1, 1], [2.0, .3], [3.01, .12]].forEach(([mul, gg]) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "sine"; o.frequency.value = mtof(m) * mul;
        env(g, t, 0.004, v * gg, dec / mul);
        o.connect(g).connect(T.gain);
        sends(g, 0.6, 0.65);
        o.start(t); o.stop(t + dec + 0.1);
      });
    }
  };

  /* ---------- the three songs ---------- */
  const DEFS = [
    { // 1. Golden Hour — warm deep-house groove
      bpm: 112, swing: 0, gain: 0.9, delay: 3 / 4,
      chords: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]],
      roots: [41, 40, 38, 36],
      step(T, s, t, bar, loop) {
        const c = this.chords[bar % 4], r = this.roots[bar % 4], sd = this.sd;
        if (s % 4 === 0) I.kick(T, t);
        if (s % 4 === 2) I.hat(T, t, 0.14, true);
        else if (loop > 0) I.hat(T, t, 0.04);
        if (s === 4 || s === 12) I.clap(T, t, 0.28);
        if (s === 0) I.pad(T, t, c, sd * 16, 0.035, 1600);
        if (s % 4 === 2) I.bass(T, t, r, sd * 1.6, 0.55);
        if (s === 15 && bar % 2) I.bass(T, t, r + 12, sd * 0.8, 0.35);
        const arp = [0, 3, 6, 8, 11, 14];
        if (arp.includes(s) && (loop > 0 || bar > 1)) {
          const n = c[arp.indexOf(s) % c.length] + 12;
          I.pluck(T, t, n, 0.07, 0.3, 0.55);
        }
        if (s === 0 && bar === 3 && loop % 2 === 0) I.sweep(T, t, sd * 16, 0.06);
      }
    },
    { // 2. Paper Planes — mellow lo-fi with echoing bells
      bpm: 84, swing: 0.2, gain: 0.95, delay: 3 / 8,
      chords: [[50, 53, 57, 60, 64], [55, 59, 62, 65], [48, 52, 55, 59, 62], [45, 52, 55, 61]],
      roots: [38, 43, 36, 45],
      melody: [
        { 2: 76, 6: 74, 10: 72, 14: 69 }, { 0: 71, 6: 74, 12: 79 },
        { 2: 76, 6: 74, 8: 72, 14: 71 }, { 0: 73, 8: 76, 12: 69 }
      ],
      step(T, s, t, bar, loop) {
        const c = this.chords[bar % 4], r = this.roots[bar % 4], sd = this.sd;
        if (s === 0 || s === 10 || (s === 7 && bar % 2)) I.kick(T, t, 0.75);
        if (s === 4 || s === 12) I.snare(T, t, 0.22);
        if (s % 2 === 0) I.hat(T, t, s % 4 === 0 ? 0.07 : 0.045);
        if (s === 0) I.keys(T, t, c, 0.055, sd * 9);
        if (s === 10) I.keys(T, t, c.slice(1), 0.04, sd * 6);
        if (s === 0) I.bass(T, t, r, sd * 6, 0.5);
        if (s === 10) I.bass(T, t, r + (bar % 2 ? 7 : 12), sd * 5, 0.42);
        if (s === 0) I.pad(T, t, [c[0] + 12, c[2] + 12], sd * 16, 0.018, 900);
        const mel = this.melody[bar % 4];
        if (loop > 0 && mel[s] != null) I.bell(T, t, mel[s], 0.08, 2.2);
      }
    },
    { // 3. Confetti — big, bright festival anthem
      bpm: 124, swing: 0, gain: 0.85, delay: 3 / 16 * 2,
      chords: [[57, 60, 64], [53, 57, 60], [55, 60, 64], [55, 59, 62]],
      roots: [45, 41, 48, 43],
      lead: [76, 79, 81, 79, 76, 74, 72, 74],
      step(T, s, t, bar, loop) {
        const c = this.chords[bar % 4], r = this.roots[bar % 4], sd = this.sd;
        const drop = !(loop === 0 && bar < 2);
        if (drop && s % 4 === 0) I.kick(T, t);
        if (s === 4 || s === 12) I.clap(T, t, 0.32);
        if (s % 4 === 2) I.hat(T, t, 0.13, true);
        if (s % 2 === 1) I.hat(T, t, 0.05);
        if (s === 0) I.stab(T, t, c.map(n => n + 12), 0.028, sd * 3);
        if (s % 4 === 2 || s === 7 || s === 15) I.stab(T, t, c.map(n => n + 12), 0.022, sd * 1.4);
        if (s === 0) I.pad(T, t, c, sd * 16, 0.02, 2200);
        if (drop && s % 4 !== 0) I.bass(T, t, r + (s % 2 ? 12 : 0), sd * 0.9, 0.42);
        if (loop % 2 === 1 && s % 2 === 0) {
          const n = this.lead[(s / 2 + bar * 2) % this.lead.length];
          I.pluck(T, t, n, 0.06, 0.22, 0.45);
        }
        if (bar === 3 && s === 0) I.sweep(T, t, sd * 16, 0.09);
        if (bar === 0 && s === 0) I.noise(T, t, { freq: 5000, dec: 1.4, vol: 0.09, rev: 0.6 }); // crash
      }
    }
  ];

  /* ---------- sequencer ---------- */
  function startTrack(T) {
    if (T.audio) { T.audio.play().catch(() => {}); T.running = true; return; }
    if (T.running) return;
    T.def.sd = 60 / T.def.bpm / 4;
    T.step = 0; T.bar = 0; T.loop = 0;
    T.next = ctx.currentTime + 0.06;
    T.running = true;
    const dt = 60 / T.def.bpm * T.def.delay;
    tracks.delayL.delayTime.setTargetAtTime(dt, ctx.currentTime, 0.3);
    tracks.delayR.delayTime.setTargetAtTime(dt, ctx.currentTime, 0.3);
  }
  function stopTrack(T) {
    T.running = false;
    if (T.audio) T.audio.pause();
  }
  function tick() {
    const ahead = ctx.currentTime + 0.25;
    tracks.forEach(T => {
      if (!T.running || T.audio) return;
      const d = T.def;
      while (T.next < ahead) {
        const swingOff = (T.step % 2 === 1) ? d.swing * d.sd : 0;
        d.step(T, T.step, T.next + swingOff, T.bar, T.loop);
        T.next += d.sd;
        T.step++;
        if (T.step === 16) { T.step = 0; T.bar++; if (T.bar === 4) { T.bar = 0; T.loop++; } }
      }
    });
  }

  function fadeTo(T, value, time) {
    const now = ctx.currentTime;
    T.gain.gain.cancelScheduledValues(now);
    T.gain.gain.setValueAtTime(Math.max(0.0001, T.gain.gain.value), now);
    T.gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, value), now + time);
  }

  function switchTo(i, fade = 2.5) {
    tracks.forEach((T, k) => {
      if (k === i) {
        startTrack(T);
        fadeTo(T, T.def.gain, fade);
        clearTimeout(T.stopTimer);
      } else if (T.running) {
        fadeTo(T, 0.0001, fade);
        clearTimeout(T.stopTimer);
        T.stopTimer = setTimeout(() => { if (current !== k || !on) stopTrack(T); }, fade * 1000 + 3000);
      }
    });
  }

  /* ---------- public API ---------- */
  function start() {
    if (!init()) return false;
    if (ctx.state === "suspended") ctx.resume();
    on = true;
    out.gain.cancelScheduledValues(ctx.currentTime);
    out.gain.setValueAtTime(Math.max(0.0001, out.gain.value), ctx.currentTime);
    out.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 0.8);
    if (!timer) timer = setInterval(tick, 40);
    switchTo(current, 1.5);
    emit();
    return true;
  }
  function stop() {
    if (!ctx) return;
    on = false;
    out.gain.cancelScheduledValues(ctx.currentTime);
    out.gain.setValueAtTime(Math.max(0.0001, out.gain.value), ctx.currentTime);
    out.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
    setTimeout(() => {
      if (on) return;
      tracks.forEach(stopTrack);
      tracks.forEach(T => { T.gain.gain.cancelScheduledValues(0); T.gain.gain.value = 0.0001; });
      clearInterval(timer); timer = 0;
    }, 600);
    emit();
  }
  function play(i) {
    if (i === current || i < 0 || i >= DEFS.length) return;
    current = i;
    if (on && ctx) switchTo(i);
    emit();
  }
  // short sound effects (candle blow, firework pops)
  function noise(dur = 0.6, vol = 0.25, freq = 1200) {
    if (!ctx) return;
    const src = ctx.createBufferSource(); src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq; f.Q.value = 0.7;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    src.connect(f).connect(g).connect(ctx.destination);
    src.start(ctx.currentTime, Math.random()); src.stop(ctx.currentTime + dur + 0.05);
  }
  function emit() { listeners.forEach(fn => fn({ on, current, title: (SONGS[current] && SONGS[current].title) || "Music" })); }
  function onChange(fn) { listeners.push(fn); }

  return { start, stop, play, noise, onChange, get playing() { return on; }, get current() { return current; } };
})();
