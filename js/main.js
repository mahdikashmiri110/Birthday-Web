/* =========================================================
   Birthday Premiere — interactions & motion
   ========================================================= */
(() => {
  "use strict";

  const C = window.BIRTHDAY || {};
  const NAME = (C.name || "Brother").trim();
  const FROM = (C.from || "Your sibling").trim();
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const hasGSAP = !!window.gsap;
  const coarse = matchMedia("(hover: none), (pointer: coarse)").matches;
  const small = () => innerWidth < 700;

  /* ---------------------------------------------------------
     0. iOS-style press feedback for every button
        (iOS Safari does not apply :active without this)
     --------------------------------------------------------- */
  (() => {
    const SEL = ".btn, .sound";
    const release = el => el && el.classList.remove("is-pressed");
    let current = null;
    addEventListener("pointerdown", e => {
      const el = e.target.closest && e.target.closest(SEL);
      if (!el || el.disabled) return;
      current = el;
      el.classList.add("is-pressed");
      if (e.pointerType === "touch" && navigator.vibrate) { try { navigator.vibrate(8); } catch {} }
    }, { passive: true });
    ["pointerup", "pointercancel", "blur"].forEach(t => addEventListener(t, () => { release(current); current = null; }, { passive: true }));
    addEventListener("pointermove", e => {
      if (!current) return;
      const r = current.getBoundingClientRect(), pad = 24;
      if (e.clientX < r.left - pad || e.clientX > r.right + pad || e.clientY < r.top - pad || e.clientY > r.bottom + pad) release(current);
    }, { passive: true });
    document.addEventListener("touchstart", () => {}, { passive: true });
  })();

  /* ---------------------------------------------------------
     1. Personalise the page from config
     --------------------------------------------------------- */
  $$("[data-name]").forEach(el => (el.textContent = NAME));
  $$("[data-from]").forEach(el => (el.textContent = FROM));
  const FULL = [NAME, (C.lastName || "").trim()].filter(Boolean).join(" ");
  $$("[data-fullname]").forEach(el => (el.textContent = FULL));
  $$("[data-initial]").forEach(el => (el.textContent = NAME.charAt(0).toUpperCase()));
  document.title = `Happy Birthday, ${FULL}`;

  (() => {
    let d = new Date();
    if (C.date) {
      const [y, m, day] = String(C.date).split("-").map(Number);
      if (y && m && day) d = new Date(y, m - 1, day);
    }
    const t = $("[data-date]");
    t.dateTime = d.toISOString().slice(0, 10);
    t.textContent = d.toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });
  })();

  // Credits
  const list = $("#creditsList");
  (C.credits || []).forEach(([role, who]) => {
    const row = document.createElement("div");
    row.className = "credits__row";
    const dt = document.createElement("dt");
    const dd = document.createElement("dd");
    dt.textContent = String(role).replaceAll("{name}", NAME);
    dd.textContent = String(who).replaceAll("{name}", NAME);
    row.append(dt, dd);
    list.append(row);
  });

  // Letter, split into words for the scroll-read effect
  const letterBody = $("#letterBody");
  String(C.letter || "").replaceAll("{name}", NAME).split(/\n\s*\n/).forEach(p => {
    const para = document.createElement("span");
    para.className = "para";
    p.trim().split(/\s+/).forEach((word, i) => {
      const w = document.createElement("span");
      w.className = "w";
      w.textContent = word;
      if (i) para.append(" ");
      para.append(w);
    });
    letterBody.append(para);
  });

  // Marquee
  const marquee = $("#marquee");
  const chunk = () => {
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 6; i++) {
      const a = document.createElement("span");
      a.textContent = `Happy birthday, ${NAME}`;
      const s = document.createElement("span");
      s.className = "star"; s.textContent = "✦";
      frag.append(a, s);
    }
    return frag;
  };
  marquee.append(chunk(), chunk());

  // Candles
  const candleCount = Math.max(1, Math.min(12, Number(C.age) || 7));
  const candlesEl = $("#candles");
  for (let i = 0; i < candleCount; i++) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "candle";
    b.setAttribute("aria-label", `Blow out candle ${i + 1}`);
    b.innerHTML = '<span class="flame"></span>';
    candlesEl.append(b);
  }

  /* ---------------------------------------------------------
     2. Find the photo in the root folder
     --------------------------------------------------------- */
  const img = $("#portraitImg");
  const fallback = $("#portraitFallback");
  img.hidden = true;
  (function tryPhoto(list, i = 0) {
    if (i >= list.length) { fallback.hidden = false; return; }
    const probe = new Image();
    probe.onload = () => {
      img.src = list[i];
      img.alt = `${NAME}, the birthday star`;
      img.hidden = false;
      fallback.hidden = true;
    };
    probe.onerror = () => tryPhoto(list, i + 1);
    probe.src = list[i];
  })(C.photos || ["brother.jpg"]);

  /* ---------------------------------------------------------
     3. Soundtrack (see js/music.js) — one song per section
     --------------------------------------------------------- */
  const Music = window.BirthdayMusic;

  const soundBtn = $("#soundBtn");
  const soundLabel = $(".sound__label");
  function setSound(on) {
    if (on) { if (!Music.start()) return; } else Music.stop();
  }
  Music.onChange(({ on, title }) => {
    soundBtn.setAttribute("aria-pressed", String(on));
    soundBtn.setAttribute("aria-label", on ? `Pause music: ${title}` : "Play music");
    soundLabel.textContent = on ? title : "Music off";
  });

  // Each section has its own song; switch when a section reaches the middle of the screen
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) Music.play(Number(e.target.dataset.song)); });
    }, { rootMargin: "-50% 0px -50% 0px" });
    $$("[data-song]").forEach(el => io.observe(el));
  }

  soundBtn.addEventListener("click", () => setSound(!Music.playing));

  /* ---------------------------------------------------------
     4. Sky canvas — fireworks + confetti
     --------------------------------------------------------- */
  const Sky = (() => {
    const cv = $("#sky");
    const cx = cv.getContext("2d");
    let W, H, dpr, parts = [], rockets = [], running = false;
    let lastW = 0, lastH = 0;
    const palette = ["#e2b659", "#f3d79a", "#f2e8d5", "#c9747a", "#8fb3ff", "#ffffff"];
    // fewer particles and a lighter canvas on phones/tablets
    const amount = n => Math.round(n * (coarse ? (small() ? .5 : .7) : 1));
    function size(force) {
      const w = innerWidth, h = innerHeight;
      // mobile browsers resize the viewport as the address bar slides;
      // ignore those small height changes so fireworks don't get wiped mid-flight
      if (!force && w === lastW && Math.abs(h - lastH) < 160) return;
      lastW = w; lastH = h;
      dpr = Math.min(coarse ? 1.5 : 2, window.devicePixelRatio || 1);
      W = cv.width = Math.round(w * dpr); H = cv.height = Math.round(h * dpr);
    }
    size(true);
    addEventListener("resize", () => size());
    addEventListener("orientationchange", () => setTimeout(() => size(true), 250));
    const rnd = (a, b) => a + Math.random() * (b - a);

    function burst(x, y, n = 90) {
      n = amount(n);
      const col = palette[(Math.random() * palette.length) | 0];
      const col2 = palette[(Math.random() * palette.length) | 0];
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i) / n + rnd(-.05, .05);
        const sp = rnd(1.5, 6.5) * dpr;
        parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, decay: rnd(.008, .016),
          color: Math.random() < .7 ? col : col2, size: rnd(1.2, 2.6) * dpr, type: "spark", trail: [] });
      }
      Music.noise(0.35, 0.12, 400);
      loop();
    }
    function rocket(x = rnd(.2, .8) * W) {
      rockets.push({ x, y: H, vx: rnd(-1, 1) * dpr, vy: -rnd(10, 14) * dpr, ty: rnd(.15, .45) * H });
      loop();
    }
    function show(count = 6, spacing = 380) {
      if (reduceMotion) { confetti(60); return; }
      if (coarse && small()) count = Math.min(count, 5);
      for (let i = 0; i < count; i++) setTimeout(() => rocket(), i * spacing);
    }
    function confetti(n = 160) {
      n = amount(n);
      for (let i = 0; i < n; i++) {
        parts.push({ x: rnd(0, W), y: rnd(-H * .4, -10), vx: rnd(-1.5, 1.5) * dpr, vy: rnd(1.5, 4) * dpr,
          life: 1, decay: rnd(.002, .004), color: palette[(Math.random() * palette.length) | 0],
          w: rnd(6, 12) * dpr, h: rnd(3, 6) * dpr, rot: rnd(0, Math.PI), vr: rnd(-.15, .15), type: "paper" });
      }
      loop();
    }
    function loop() {
      if (running) return;
      running = true;
      requestAnimationFrame(tick);
    }
    function tick() {
      cx.globalCompositeOperation = "destination-out";
      cx.fillStyle = "rgba(0,0,0,.25)";
      cx.fillRect(0, 0, W, H);
      cx.globalCompositeOperation = "lighter";

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.x += r.vx; r.y += r.vy; r.vy += 0.12 * dpr;
        cx.fillStyle = "#f3d79a";
        cx.beginPath(); cx.arc(r.x, r.y, 2 * dpr, 0, Math.PI * 2); cx.fill();
        if (r.y <= r.ty || r.vy >= 0) { burst(r.x, r.y, (70 + Math.random() * 60) | 0); rockets.splice(i, 1); }
      }
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        if (p.type === "spark") {
          p.vx *= .985; p.vy = p.vy * .985 + .05 * dpr;
          p.x += p.vx; p.y += p.vy; p.life -= p.decay;
          cx.globalAlpha = Math.max(0, p.life);
          cx.fillStyle = p.color;
          cx.beginPath(); cx.arc(p.x, p.y, p.size, 0, Math.PI * 2); cx.fill();
        } else {
          p.x += p.vx + Math.sin(p.y / (30 * dpr)) * .6 * dpr; p.y += p.vy; p.rot += p.vr; p.life -= p.decay;
          cx.globalCompositeOperation = "source-over";
          cx.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
          cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot);
          cx.scale(1, Math.cos(p.rot * 2));
          cx.fillStyle = p.color; cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          cx.restore();
          cx.globalCompositeOperation = "lighter";
        }
        if (p.life <= 0 || p.y > H + 40) parts.splice(i, 1);
      }
      cx.globalAlpha = 1;
      if (parts.length || rockets.length) requestAnimationFrame(tick);
      else { running = false; cx.clearRect(0, 0, W, H); }
    }
    function burstAt(clientX, clientY, n) { burst(clientX * dpr, clientY * dpr, n); }
    function sparkle(clientX, clientY) {
      for (let i = 0; i < 2; i++) {
        parts.push({ x: clientX * dpr, y: clientY * dpr, vx: rnd(-.8, .8) * dpr, vy: rnd(-.8, .6) * dpr,
          life: 1, decay: rnd(.03, .05), color: palette[(Math.random() * 3) | 0], size: rnd(.8, 1.8) * dpr, type: "spark" });
      }
      loop();
    }
    return { show, confetti, burst, burstAt, sparkle };
  })();
  window.Sky = Sky;

  /* ---------------------------------------------------------
     Fallback: no GSAP (offline). Show everything statically.
     --------------------------------------------------------- */
  if (!hasGSAP) {
    $("#intro").remove();
    document.body.classList.remove("is-locked");
    $(".portrait__reveal").style.clipPath = "none";
    img.style.transform = "none";
    $(".hero__name").classList.add("is-filled");
    $$(".letter__body .w").forEach(w => (w.style.opacity = 1));
    soundBtn.classList.add("is-visible");
    setupCake();
    $("#fireBtn").addEventListener("click", () => Sky.show());
    $("#replayBtn").addEventListener("click", () => scrollTo({ top: 0, behavior: "smooth" }));
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  // don't re-layout every pinned section when the mobile address bar shows/hides
  ScrollTrigger.config({ ignoreMobileResize: true });
  addEventListener("orientationchange", () => setTimeout(() => ScrollTrigger.refresh(), 350));

  /* ---------------------------------------------------------
     5. Smooth scroll (Lenis) wired into ScrollTrigger
     --------------------------------------------------------- */
  let lenis = null;
  if (window.Lenis && !reduceMotion) {
    lenis = new Lenis({ duration: 1.15, smoothWheel: true, syncTouch: false, touchMultiplier: 1 });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  const scrollToEl = (target) => lenis ? lenis.scrollTo(target, { duration: 1.6 }) : (typeof target === "number" ? scrollTo({ top: target, behavior: "smooth" }) : $(target).scrollIntoView({ behavior: "smooth" }));
  $(".scroll-cue").addEventListener("click", e => { e.preventDefault(); scrollToEl("#credits"); });

  /* ---------------------------------------------------------
     6. Hero setup: split title into characters
     --------------------------------------------------------- */
  $$("[data-split]").forEach(el => {
    const text = el.textContent;
    el.textContent = "";
    [...text].forEach(ch => {
      const s = document.createElement("span");
      s.className = "ch";
      s.textContent = ch;
      s.setAttribute("aria-hidden", "true");
      el.append(s);
    });
  });
  const chars = $$(".hero__title .ch");
  const heroFades = $$("[data-hero-fade]");
  const frame = $(".portrait__frame");
  const reveal = $(".portrait__reveal");

  function resetHero() {
    gsap.set(chars, { yPercent: 115, rotate: 6, opacity: 1 });
    gsap.set(heroFades, { opacity: 0, y: 18 });
    gsap.set(frame, { opacity: 0, y: 40 });
    gsap.set(reveal, { clipPath: "inset(100% 0% 0% 0%)" });
    gsap.set(img, { scale: 1.25 });
    $(".hero__name").classList.remove("is-filled");
  }

  function playHero() {
    const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
    tl.to(chars, { yPercent: 0, rotate: 0, duration: 1.5, stagger: .045 }, 0.1)
      .to(frame, { opacity: 1, y: 0, duration: 1.2, ease: "power3.out" }, 0.1)
      .to(reveal, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.8, ease: "expo.inOut" }, 0.35)
      .to(img, { scale: 1, duration: 2.4, ease: "expo.out" }, 0.9)
      .to(heroFades, { opacity: 1, y: 0, duration: 1.2, stagger: .12, ease: "power3.out" }, 0.8)
      .add(() => $(".hero__name").classList.add("is-filled"), 1.1);
    return tl;
  }

  if (!reduceMotion) resetHero();

  /* ---------------------------------------------------------
     7. Intro: projector countdown leader
     --------------------------------------------------------- */
  const intro = $("#intro");
  const leader = $("#leader");
  const leaderNum = $("#leaderNum");

  function unlock() {
    document.body.classList.remove("is-locked");
    soundBtn.classList.add("is-visible");
    if (lenis) lenis.start();
    ScrollTrigger.refresh();
    dispatchEvent(new Event("show:start"));
  }

  $("#startBtn").addEventListener("click", () => {
    setSound(true);
    if (reduceMotion) {
      intro.remove(); unlock(); return;
    }
    const tl = gsap.timeline();
    tl.to(".intro__ready", { opacity: 0, y: -20, duration: .5, ease: "power2.in" })
      .set(leader, { visibility: "visible" })
      .to(leader, { opacity: 1, duration: .25 })
      .add(() => leader.classList.add("is-flicker"));
    [3, 2, 1].forEach(n => {
      tl.add(() => { leaderNum.textContent = n; Music.noise(0.05, 0.15, 3000); })
        .fromTo(leader, { "--a": "0deg" }, { "--a": "360deg", duration: .9, ease: "none" })
        .fromTo(leaderNum, { scale: 1.06 }, { scale: 1, duration: .9, ease: "power1.out" }, "<");
    });
    tl.to(leader, { backgroundColor: "#fff8ea", duration: .12 })
      .to(intro, { opacity: 0, duration: .9, ease: "power2.out" })
      .add(() => { intro.remove(); unlock(); }, "-=.6")
      .add(playHero(), "-=.75");
  });

  /* ---------------------------------------------------------
     8. Hero pointer: spotlight + 3D portrait tilt
     --------------------------------------------------------- */
  const hero = $("#hero");
  const spot = $(".hero__spot");
  const glare = $(".portrait__glare");
  if (!reduceMotion && matchMedia("(pointer: fine)").matches) {
    hero.addEventListener("pointermove", e => {
      const r = hero.getBoundingClientRect();
      spot.style.setProperty("--x", `${e.clientX - r.left}px`);
      spot.style.setProperty("--y", `${e.clientY - r.top}px`);
      const fr = frame.getBoundingClientRect();
      const px = (e.clientX - (fr.left + fr.width / 2)) / innerWidth;
      const py = (e.clientY - (fr.top + fr.height / 2)) / innerHeight;
      gsap.to(frame, { rotationY: px * 18, rotationX: -py * 14, duration: .9, ease: "power3.out" });
      glare.style.setProperty("--gx", `${50 + px * 120}%`);
      glare.style.setProperty("--gy", `${30 + py * 120}%`);
    });
    hero.addEventListener("pointerleave", () => gsap.to(frame, { rotationY: 0, rotationX: 0, duration: 1.2, ease: "elastic.out(1, .5)" }));
  } else if (!reduceMotion) {
    // Phones & tablets: no hover, so the spotlight drifts on its own,
    // the portrait sways gently, and a tap tilts it toward the finger.
    const sway = gsap.timeline({ repeat: -1, yoyo: true, defaults: { ease: "sine.inOut", duration: 3.2 } })
      .fromTo(frame, { rotationY: -7, rotationX: 3 }, { rotationY: 7, rotationX: -3 })
      .fromTo(glare, { "--gx": "30%", "--gy": "20%" }, { "--gx": "70%", "--gy": "40%" }, 0);
    gsap.timeline({ repeat: -1, yoyo: true, defaults: { ease: "sine.inOut" } })
      .fromTo(spot, { "--x": "20%", "--y": "25%" }, { "--x": "80%", "--y": "55%", duration: 7 });
    hero.addEventListener("pointerdown", e => {
      if (e.pointerType === "mouse") return;
      const fr = frame.getBoundingClientRect();
      const px = Math.max(-1, Math.min(1, (e.clientX - (fr.left + fr.width / 2)) / (fr.width)));
      const py = Math.max(-1, Math.min(1, (e.clientY - (fr.top + fr.height / 2)) / (fr.height)));
      sway.pause();
      gsap.to(frame, { rotationY: px * 16, rotationX: -py * 12, duration: .5, ease: "power3.out", overwrite: "auto" });
      gsap.to(frame, { rotationY: 0, rotationX: 0, duration: 1.4, delay: .5, ease: "elastic.out(1, .45)", onComplete: () => sway.restart() });
    }, { passive: true });
    // pause the sway when the hero is off-screen to save battery
    ScrollTrigger.create({ trigger: hero, start: "top bottom", end: "bottom top", onToggle: self => self.isActive ? sway.play() : sway.pause() });
  }

  if (!reduceMotion) {
    // gentle parallax as the hero leaves
    gsap.to(".hero__title", { yPercent: -18, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
    gsap.to(".portrait", { yPercent: 12, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });

    /* 9. Marquee that speeds up with scroll velocity */
    const mq = gsap.to(marquee, { xPercent: -50, duration: 28, ease: "none", repeat: -1 });
    ScrollTrigger.create({
      onUpdate: self => {
        const v = Math.min(6, 1 + Math.abs(self.getVelocity()) / 400);
        const dir = self.direction || 1;
        gsap.to(mq, {
          timeScale: v * dir, duration: .15, overwrite: true,
          onComplete: () => gsap.to(mq, { timeScale: dir, duration: 1.2 })
        });
      }
    });

    /* 10. Credits roll pinned to scroll */
    const roll = $("#creditsRoll");
    const dist = () => roll.offsetHeight - innerHeight;
    gsap.to(roll, {
      y: () => -dist(),
      ease: "none",
      scrollTrigger: {
        trigger: ".credits",
        start: "top top",
        end: () => "+=" + dist() * 0.9,
        scrub: 0.6,
        pin: ".credits__stage",
        invalidateOnRefresh: true
      }
    });

    /* 11. Letter: words light up as you read */
    gsap.to(".letter__body .w", {
      opacity: 1, stagger: .08, ease: "none",
      scrollTrigger: { trigger: ".letter__body", start: "top 75%", end: "bottom 55%", scrub: true }
    });

    /* 12. Cake glides in, wish title rises */
    gsap.from(".cake", {
      y: 80, opacity: 0, rotate: -3, duration: 1.4, ease: "expo.out",
      scrollTrigger: { trigger: "#wish", start: "top 65%" }
    });
  } else {
    // reduced motion: let credits flow normally
    $(".credits__stage").style.height = "auto";
    $(".credits__roll").style.padding = "6rem 0";
  }

  /* ---------------------------------------------------------
     13. Candles: click, button, or microphone
     --------------------------------------------------------- */
  setupCake();

  function setupCake() {
    if (coarse) $("#wishText").textContent = "Close your eyes, then blow out the candles. Tap them, or let the microphone hear you blow.";
    const candles = $$(".candle");
    const wishText = $("#wishText");
    const blowBtn = $("#blowBtn");
    const micBtn = $("#micBtn");
    let celebrated = false;
    let micStream = null, micRaf = 0;

    function puff(c) {
      if (!window.gsap || reduceMotion) return;
      for (let i = 0; i < 4; i++) {
        const s = document.createElement("span");
        s.className = "smoke";
        c.append(s);
        gsap.fromTo(s, { y: 0, x: 0, opacity: .7, scale: 1 },
          { y: -60 - Math.random() * 40, x: (Math.random() - .5) * 30, opacity: 0, scale: 4, duration: 1.6 + Math.random(), delay: i * .08, ease: "power1.out", onComplete: () => s.remove() });
      }
    }
    function blow(c) {
      if (c.classList.contains("is-out")) return;
      c.classList.add("is-out");
      c.setAttribute("aria-label", "Candle blown out");
      puff(c);
      if (candles.every(x => x.classList.contains("is-out"))) celebrate();
    }
    function celebrate() {
      if (celebrated) return;
      celebrated = true;
      stopMic();
      dispatchEvent(new Event("wish:done"));
      Music.noise(0.7, 0.3, 900);
      $("#cake").classList.add("is-lit-off");
      wishText.textContent = C.afterWish || "Wish received.";
      wishText.classList.add("is-done");
      blowBtn.disabled = true; micBtn.disabled = true;
      setTimeout(() => { Sky.confetti(180); Sky.show(7, 320); }, 350);
    }
    function relight() {
      celebrated = false;
      candles.forEach(c => { c.classList.remove("is-out"); c.setAttribute("aria-label", "Blow out candle"); });
      $("#cake").classList.remove("is-lit-off");
      wishText.textContent = coarse
        ? "Close your eyes, then blow out the candles. Tap them, or let the microphone hear you blow."
        : "Close your eyes, then blow out the candles. Click them, or let the microphone hear you blow.";
      wishText.classList.remove("is-done");
      blowBtn.disabled = false; micBtn.disabled = false;
    }

    candles.forEach(c => c.addEventListener("click", () => blow(c)));
    blowBtn.addEventListener("click", () => {
      Music.noise(0.9, 0.28, 900);
      candles.filter(c => !c.classList.contains("is-out")).forEach((c, i) => setTimeout(() => blow(c), i * 110));
    });

    const micLabel = $(".btn__label", micBtn) || micBtn;
    async function startMic() {
      // iOS only lets audio start inside the tap itself, so make the context first
      let actx;
      try { actx = new (window.AudioContext || window.webkitAudioContext)(); actx.resume && actx.resume(); } catch { actx = null; }
      try {
        if (!actx || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("no mic");
        micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      } catch {
        if (actx) actx.close();
        wishText.textContent = "The microphone is blocked. Allow it in your browser settings, or just tap the candles.";
        return;
      }
      if (actx.state === "suspended") { try { await actx.resume(); } catch {} }
      micLabel.textContent = "Listening… blow now";
      micBtn.disabled = true;
      const src = actx.createMediaStreamSource(micStream);
      const an = actx.createAnalyser();
      an.fftSize = 512;
      src.connect(an);
      const data = new Uint8Array(an.fftSize);
      let loud = 0;
      const listen = () => {
        an.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) { const v = (data[i] - 128) / 128; sum += v * v; }
        const rms = Math.sqrt(sum / data.length);
        if (rms > 0.18) {
          loud++;
          if (loud % 4 === 0) {
            const lit = candles.filter(c => !c.classList.contains("is-out"));
            if (lit.length) blow(lit[(Math.random() * lit.length) | 0]);
          }
        } else loud = Math.max(0, loud - 1);
        micRaf = requestAnimationFrame(listen);
      };
      listen();
      stopMic.ctx = actx;
    }
    function stopMic() {
      cancelAnimationFrame(micRaf);
      if (micStream) micStream.getTracks().forEach(t => t.stop());
      micStream = null;
      if (stopMic.ctx) { stopMic.ctx.close(); stopMic.ctx = null; }
      micLabel.textContent = "Use the microphone";
    }
    micBtn.addEventListener("click", startMic);

    setupCake.relight = relight;
  }

  /* ---------------------------------------------------------
     14. Finale
     --------------------------------------------------------- */
  $("#fireBtn").addEventListener("click", () => { Sky.show(8, 300); Sky.confetti(80); });

  ScrollTrigger.create({
    trigger: "#finale", start: "top 40%", once: true,
    onEnter: () => Sky.show(4, 450)
  });

  if (!reduceMotion) {
    gsap.from(".finale__title", {
      scale: .86, opacity: 0, filter: "blur(12px)", duration: 1.6, ease: "expo.out",
      scrollTrigger: { trigger: "#finale", start: "top 60%" }
    });
  }

  $("#replayBtn").addEventListener("click", () => {
    setupCake.relight && setupCake.relight();
    dispatchEvent(new Event("show:replay"));
    scrollToEl(0);
    if (!reduceMotion) {
      setTimeout(() => { resetHero(); playHero(); }, 1500);
    }
  });

  addEventListener("load", () => ScrollTrigger.refresh());
})();
