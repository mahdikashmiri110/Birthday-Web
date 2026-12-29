/* =========================================================
   FX layer: "Pop" the popcorn mascot, balloons, floaters,
   cursor sparkles, beat pulses and the gift box.
   ========================================================= */
(() => {
  "use strict";
  if (!window.gsap) return;

  const C = window.BIRTHDAY || {};
  const NAME = (C.name || "Brother").trim();
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(pointer: fine)").matches;
  const touch = !fine || matchMedia("(hover: none)").matches;
  const phone = innerWidth < 700;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[(Math.random() * a.length) | 0];
  const COLORS = ["#e2b659", "#f3d79a", "#c9747a", "#8fb3ff", "#f2e8d5", "#a3313f"];

  /* =========================================================
     1. Mascot — built from separate SVG parts so each can act
     ========================================================= */
  const stripes = Array.from({ length: 8 }, (_, i) =>
    i % 2 ? "" : `<rect x="${38 + i * 15.5}" y="90" width="15.5" height="150" fill="#a3313f"/>`).join("");
  const corn = [[52, 88, 12], [70, 76, 14], [92, 70, 15], [114, 74, 14], [134, 80, 13], [150, 90, 11],
    [62, 94, 10], [100, 86, 12], [126, 92, 10], [84, 90, 11], [140, 96, 9]]
    .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#bk)" stroke="#e7cf9c" stroke-width="1"/>`).join("");

  const buddy = document.createElement("div");
  buddy.className = "buddy";
  buddy.innerHTML = `
    <button class="buddy__btn" type="button" aria-label="Pop, the party mascot. Click for a surprise.">
      <svg class="buddy__svg" viewBox="0 0 200 250" aria-hidden="true">
        <defs>
          <clipPath id="bclip"><path d="M38 96 H162 L148 228 Q147 236 139 236 H61 Q53 236 52 228 Z"/></clipPath>
          <radialGradient id="bk" cx=".35" cy=".35"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#f0d9a8"/></radialGradient>
        </defs>
        <ellipse id="b-shadow" cx="100" cy="245" rx="50" ry="5" fill="rgba(0,0,0,.4)"/>
        <g id="b-squash">
          <g id="b-rig">
            <g id="b-feet" fill="#2b0f18">
              <rect x="66" y="229" width="24" height="13" rx="6.5"/>
              <rect x="110" y="229" width="24" height="13" rx="6.5"/>
            </g>
            <g id="b-arm-l">
              <path d="M50 140 Q30 150 26 170" stroke="#2b0f18" stroke-width="6" fill="none" stroke-linecap="round"/>
              <circle cx="26" cy="172" r="9" fill="#fff8ea" stroke="#2b0f18" stroke-width="3"/>
            </g>
            <g id="b-arm-r">
              <path d="M150 140 Q170 150 174 170" stroke="#2b0f18" stroke-width="6" fill="none" stroke-linecap="round"/>
              <circle cx="174" cy="172" r="9" fill="#fff8ea" stroke="#2b0f18" stroke-width="3"/>
            </g>
            <g id="b-corn">${corn}</g>
            <g id="b-hat">
              <path d="M100 6 L78 60 L122 60 Z" fill="#e2b659"/>
              <path d="M89 33 L111 33 L114 41 L86 41 Z M83 48 L117 48 L120 56 L80 56 Z" fill="#a3313f"/>
              <circle id="b-pom" cx="100" cy="6" r="7.5" fill="#c9747a"/>
            </g>
            <g id="b-body">
              <g clip-path="url(#bclip)">
                <rect x="30" y="90" width="140" height="150" fill="#f2e8d5"/>
                ${stripes}
              </g>
              <rect x="32" y="88" width="136" height="16" rx="8" fill="#e2b659"/>
              <rect x="62" y="120" width="76" height="80" rx="26" fill="#fff8ea"/>
              <g id="b-brows" stroke="#2b0f18" stroke-width="3" stroke-linecap="round">
                <path id="b-brow-l" d="M76 133 Q84 129 92 133" fill="none"/>
                <path id="b-brow-r" d="M108 133 Q116 129 124 133" fill="none"/>
              </g>
              <ellipse cx="84" cy="152" rx="10" ry="12" fill="#fff" stroke="#2b0f18" stroke-width="2.5"/>
              <ellipse cx="116" cy="152" rx="10" ry="12" fill="#fff" stroke="#2b0f18" stroke-width="2.5"/>
              <g id="b-pupils">
                <circle cx="84" cy="154" r="5.5" fill="#1a1220"/><circle cx="86" cy="151.5" r="1.8" fill="#fff"/>
                <circle cx="116" cy="154" r="5.5" fill="#1a1220"/><circle cx="118" cy="151.5" r="1.8" fill="#fff"/>
              </g>
              <g id="b-lids" fill="#f1dfbd" stroke="#2b0f18" stroke-width="2.5">
                <ellipse class="b-lid" cx="84" cy="152" rx="10" ry="12"/>
                <ellipse class="b-lid" cx="116" cy="152" rx="10" ry="12"/>
              </g>
              <circle cx="71" cy="174" r="6" fill="#e79aa0" opacity=".75"/>
              <circle cx="129" cy="174" r="6" fill="#e79aa0" opacity=".75"/>
              <path id="b-smile" d="M89 172 Q100 186 111 172" stroke="#2b0f18" stroke-width="3.2" fill="none" stroke-linecap="round"/>
              <ellipse id="b-mouth" cx="100" cy="178" rx="7" ry="8.5" fill="#5a1f2b" stroke="#2b0f18" stroke-width="2.5" opacity="0"/>
            </g>
          </g>
        </g>
      </svg>
    </button>
    <p class="buddy__bubble" role="status" aria-live="polite"></p>`;
  document.body.append(buddy);

  const btn = $(".buddy__btn", buddy);
  const bubble = $(".buddy__bubble", buddy);
  const P = id => $("#" + id, buddy);
  const rig = P("b-rig"), squash = P("b-squash"), armL = P("b-arm-l"), armR = P("b-arm-r");
  const hat = P("b-hat"), pupils = P("b-pupils"), lids = $$(".b-lid", buddy);
  const smile = P("b-smile"), mouth = P("b-mouth"), browL = P("b-brow-l"), browR = P("b-brow-r");
  const shadow = P("b-shadow");

  // stable pivots so parts stay connected
  gsap.set(rig, { svgOrigin: "100 240" });
  gsap.set(squash, { svgOrigin: "100 242" });
  gsap.set(armL, { svgOrigin: "50 140" });
  gsap.set(armR, { svgOrigin: "150 140" });
  gsap.set(hat, { svgOrigin: "100 60", rotation: -10 });
  gsap.set(lids, { scaleY: 0, transformOrigin: "50% 0%" });
  gsap.set([browL, browR], { svgOrigin: "100 132" });
  gsap.set(mouth, { svgOrigin: "100 178", scale: .4 });

  let busy = false;
  const idle = gsap.timeline({ repeat: -1, yoyo: true, paused: true, defaults: { ease: "sine.inOut" } })
    .to(rig, { y: -4, rotation: 2, duration: 1.1 })
    .to(armL, { rotation: 6, duration: 1.1 }, 0)
    .to(armR, { rotation: -6, duration: 1.1 }, 0)
    .to(hat, { rotation: -4, duration: 1.1 }, 0);

  // blinking on a random clock
  (function blink() {
    gsap.timeline()
      .to(lids, { scaleY: 1, duration: .07, ease: "power2.in" })
      .to(lids, { scaleY: 0, duration: .11, ease: "power2.out" });
    gsap.delayedCall(rnd(2, 5), blink);
  })();

  // eyes follow the pointer (and every tap on phones/tablets)
  function lookAt(x, y) {
    const r = btn.getBoundingClientRect();
    const dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height * .6);
    const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 300);
    gsap.to(pupils, { x: dx / d * 4 * k, y: dy / d * 4 * k, duration: .4, ease: "power2.out", overwrite: "auto" });
  }
  addEventListener("pointermove", e => { if (e.pointerType === "mouse") lookAt(e.clientX, e.clientY); }, { passive: true });
  addEventListener("pointerdown", e => {
    if (e.pointerType === "mouse") return;
    lookAt(e.clientX, e.clientY);
    gsap.to(pupils, { x: 0, y: 0, duration: .8, delay: 1.6, ease: "power2.inOut" });
  }, { passive: true });

  // mouth shapes: smile / "oh"
  function face(kind) {
    if (kind === "oh") {
      gsap.to(smile, { opacity: 0, duration: .08 });
      gsap.to(mouth, { opacity: 1, scale: 1, duration: .18, ease: "back.out(3)" });
      gsap.to([browL, browR], { y: -4, duration: .2 });
    } else {
      gsap.to(mouth, { opacity: 0, scale: .4, duration: .12 });
      gsap.to(smile, { opacity: 1, duration: .12 });
      gsap.to([browL, browR], { y: 0, duration: .3 });
    }
  }
  function talk(beats = 6) {
    const tl = gsap.timeline();
    for (let i = 0; i < beats; i++) {
      tl.to(mouth, { opacity: 1, scale: rnd(.6, 1), duration: .09 })
        .to(smile, { opacity: 0, duration: .01 }, "<")
        .to(mouth, { scale: .4, opacity: .2, duration: .09 })
        .to(smile, { opacity: 1, duration: .01 });
    }
    tl.add(() => face("smile"));
    return tl;
  }

  // speech bubble
  let sayTimer;
  function say(text, hold = 3.6) {
    clearTimeout(sayTimer);
    bubble.textContent = text;
    gsap.fromTo(bubble, { opacity: 0, scale: .6, y: 10 }, { opacity: 1, scale: 1, y: 0, duration: .5, ease: "back.out(2.2)" });
    talk(Math.min(10, Math.ceil(text.length / 6)));
    sayTimer = setTimeout(() => gsap.to(bubble, { opacity: 0, scale: .8, y: 6, duration: .35, ease: "power2.in" }), hold * 1000);
  }

  // acting beats
  function wave() {
    return gsap.timeline()
      .to(armR, { rotation: -150, duration: .35, ease: "back.out(2)" })
      .to(armR, { rotation: -115, duration: .16, repeat: 5, yoyo: true, ease: "sine.inOut" })
      .to(armR, { rotation: 0, duration: .5, ease: "power3.inOut" });
  }
  function popKernels(n = 6) {
    const r = btn.getBoundingClientRect();
    for (let i = 0; i < n; i++) {
      const k = document.createElement("span");
      k.className = "kernel";
      k.style.left = `${r.left + r.width * rnd(.3, .7)}px`;
      k.style.top = `${r.top + r.height * .25}px`;
      document.body.append(k);
      const dx = rnd(-90, 120), up = rnd(80, 170);
      gsap.timeline({ onComplete: () => k.remove() })
        .to(k, { x: dx * .5, y: -up, rotation: rnd(-200, 200), duration: .45, ease: "power2.out" })
        .to(k, { x: dx, y: rnd(40, 90), duration: .6, ease: "power2.in" })
        .to(k, { opacity: 0, duration: .2 }, "-=.2");
    }
    window.BirthdayMusic && BirthdayMusic.noise(0.08, 0.2, 2400);
  }
  function jump(spin = false) {
    return gsap.timeline()
      .to(squash, { scaleY: .82, scaleX: 1.12, duration: .14, ease: "power2.in" })
      .to(squash, { scaleY: 1.08, scaleX: .94, duration: .16, ease: "power2.out" })
      .to(rig, { y: -70, rotation: spin ? 360 : 0, duration: .42, ease: "power2.out" }, "<")
      .to(shadow, { scale: .5, opacity: .4, svgOrigin: "100 245", duration: .42 }, "<")
      .to(rig, { y: 0, duration: .38, ease: "power2.in" })
      .to(shadow, { scale: 1, opacity: 1, duration: .38 }, "<")
      .set(rig, { rotation: 0 })
      .to(squash, { scaleY: .86, scaleX: 1.1, duration: .1 })
      .to(squash, { scaleY: 1, scaleX: 1, duration: .5, ease: "elastic.out(1, .4)" });
  }
  function cheer() {
    return gsap.timeline()
      .to([armL, armR], { rotation: i => (i ? -160 : 160), duration: .3, ease: "back.out(2)" })
      .add(() => face("oh"), 0)
      .add(jump(true), 0.05)
      .add(() => popKernels(10), .4)
      .to([armL, armR], { rotation: 0, duration: .5, ease: "power3.inOut" }, "+=.3")
      .add(() => face("smile"));
  }

  const clickLines = [
    `Psst… ${NAME} is officially ${C.age || "a year older"}. Legend status.`,
    `I'm made of popcorn and pure joy.`,
    `Best brother award goes to… ${NAME}!`,
    `${touch ? "Tap" : "Click"} the balloons up top. Trust me.`,
    `This premiere is sold out. One seat. Yours.`,
    `Turn the music up!`
  ];
  btn.addEventListener("click", () => {
    if (busy) return;
    busy = true;
    idle.pause();
    cheer().add(() => { busy = false; idle.play(); });
    say(pick(clickLines));
    const r = btn.getBoundingClientRect();
    window.Sky && Sky.burstAt(r.left + r.width / 2, r.top - 40, 60);
  });

  // what Pop says in each part of the show
  const LINES = {
    hero: `That's him! ${NAME}, the star of the show!`,
    credits: `Read the credits. Every word is true.`,
    letter: `Grab a tissue for this part…`,
    wish: `Make a wish, ${NAME}! Then blow!`,
    finale: `Encore! Open your gift!`
  };
  const seen = new Set();
  const io = new IntersectionObserver(es => es.forEach(e => {
    const key = e.target.dataset.scene;
    if (!e.isIntersecting || seen.has(key) || !started) return;
    seen.add(key);
    say(LINES[key] || "");
    if (key === "wish") gsap.to(rig, { rotation: -6, yoyo: true, repeat: 3, duration: .2 });
    if (key === "finale") wave();
  }), { rootMargin: "-45% 0px -45% 0px" });
  $$("[data-scene]").forEach(el => io.observe(el));

  // enter after the countdown
  let started = false;
  addEventListener("show:start", () => {
    if (started) return;
    started = true;
    gsap.set(buddy, { visibility: "visible" });
    gsap.timeline({ delay: 1.6 })
      .from(btn, { y: 220, rotation: -25, duration: 1, ease: "back.out(1.6)" })
      .add(() => { idle.play(); seen.add("hero"); say(LINES.hero, 4.2); })
      .add(wave(), "+=.1");
  });
  addEventListener("wish:done", () => {
    idle.pause(); busy = true;
    cheer().add(() => { busy = false; idle.play(); });
    say(`Woohoo! Happy birthday, ${NAME}!`, 4);
  });
  addEventListener("show:replay", () => { seen.clear(); seen.add("hero"); });

  /* =========================================================
     2. Beat pulse — everything breathes with the kick drum
     ========================================================= */
  const sun = $(".sunburst");
  addEventListener("music:beat", () => {
    if (!busy) gsap.fromTo(squash, { scaleY: .95, scaleX: 1.04 }, { scaleY: 1, scaleX: 1, duration: .32, ease: "power2.out", overwrite: "auto" });
    if (sun) gsap.fromTo(sun, { scale: 1.06, opacity: 1 }, { scale: 1, opacity: .85, duration: .4, ease: "power2.out", overwrite: "auto" });
  });

  /* =========================================================
     3. Balloons rising through the hero — click to pop
     ========================================================= */
  const balloonsEl = $("#balloons");
  function balloonSVG(color, id) {
    return `<svg viewBox="0 0 60 124" aria-hidden="true">
      <defs><radialGradient id="${id}" cx=".32" cy=".3" r=".8">
        <stop offset="0" stop-color="#fff" stop-opacity=".85"/>
        <stop offset=".18" stop-color="${color}"/>
        <stop offset="1" stop-color="${color}" stop-opacity=".75"/></radialGradient></defs>
      <path class="string" d="M30 80 Q22 92 30 102 T30 124" stroke="rgba(242,232,213,.5)" stroke-width="1.2" fill="none"/>
      <path d="M30 2 C48 2 58 18 58 34 C58 56 40 72 30 75 C20 72 2 56 2 34 C2 18 12 2 30 2Z" fill="url(#${id})"/>
      <path d="M26 74 L34 74 L30 81Z" fill="${color}"/>
      <ellipse cx="19" cy="22" rx="5" ry="10" fill="rgba(255,255,255,.4)" transform="rotate(-24 19 22)"/>
    </svg>`;
  }
  if (balloonsEl && !reduce) {
    const hero = $("#hero");
    const count = phone ? 5 : touch ? 7 : 9;
    for (let i = 0; i < count; i++) {
      const b = document.createElement("div");
      b.className = "balloon";
      const w = rnd(46, 84);
      b.style.setProperty("--w", `${w}px`);
      b.innerHTML = balloonSVG(COLORS[i % COLORS.length], `bg${i}`);
      balloonsEl.append(b);
      launch(b, true);
      b.addEventListener("click", () => popBalloon(b));
    }
    function launch(b, first) {
      const H = hero.offsetHeight, W = hero.offsetWidth;
      const x = rnd(.02, .95) * W;
      gsap.killTweensOf(b);
      gsap.set(b, { x, y: first ? rnd(-H * .9, 80) : 120, opacity: 1, scale: 1, rotation: rnd(-8, 8) });
      gsap.to(b, {
        y: -H - 200, duration: rnd(16, 26), ease: "none",
        delay: first ? 0 : rnd(.5, 4),
        onComplete: () => launch(b)
      });
      gsap.to(b, { x: x + rnd(-60, 60), rotation: rnd(-12, 12), duration: rnd(3, 5), yoyo: true, repeat: -1, ease: "sine.inOut" });
    }
    function popBalloon(b) {
      const r = b.getBoundingClientRect();
      window.Sky && Sky.burstAt(r.left + r.width / 2, r.top + r.width * .6, 70);
      window.BirthdayMusic && BirthdayMusic.noise(0.12, 0.45, 1800);
      gsap.killTweensOf(b);
      gsap.to(b, { scale: 1.4, opacity: 0, duration: .12, ease: "power2.out", onComplete: () => launch(b) });
    }
  }

  /* =========================================================
     4. Floating objects that drift as you scroll
     ========================================================= */
  const SHAPES = {
    star: c => `<svg viewBox="0 0 40 40"><path d="M20 2 L25 15 L39 15 L28 24 L32 38 L20 30 L8 38 L12 24 L1 15 L15 15Z" fill="${c}"/></svg>`,
    hat: c => `<svg viewBox="0 0 40 46"><path d="M20 4 L36 42 L4 42Z" fill="${c}"/><path d="M14 20 L26 20 L29 27 L11 27Z M8 34 L32 34 L34 40 L6 40Z" fill="#a3313f"/><circle cx="20" cy="4" r="4" fill="#f2e8d5"/></svg>`,
    reel: c => `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="none" stroke="${c}" stroke-width="3"/><circle cx="20" cy="20" r="3" fill="${c}"/>${[0, 72, 144, 216, 288].map(a => `<circle cx="${20 + 10 * Math.cos(a * Math.PI / 180)}" cy="${20 + 10 * Math.sin(a * Math.PI / 180)}" r="4.5" fill="${c}"/>`).join("")}</svg>`,
    note: c => `<svg viewBox="0 0 40 40"><path d="M14 30 V8 L34 4 V26" stroke="${c}" stroke-width="3" fill="none"/><ellipse cx="10" cy="31" rx="6" ry="4.5" fill="${c}"/><ellipse cx="30" cy="27" rx="6" ry="4.5" fill="${c}"/></svg>`,
    gift: c => `<svg viewBox="0 0 40 40"><rect x="5" y="16" width="30" height="21" rx="2" fill="${c}"/><rect x="3" y="11" width="34" height="7" rx="2" fill="${c}" opacity=".85"/><rect x="18" y="11" width="4" height="26" fill="#f2e8d5"/><path d="M20 11 C12 2 6 8 14 11 M20 11 C28 2 34 8 26 11" stroke="#f2e8d5" stroke-width="2.5" fill="none"/></svg>`,
    spark: c => `<svg viewBox="0 0 40 40"><path d="M20 0 Q22 18 40 20 Q22 22 20 40 Q18 22 0 20 Q18 18 20 0Z" fill="${c}"/></svg>`,
    ring: c => `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="13" fill="none" stroke="${c}" stroke-width="5"/></svg>`
  };
  $$("[data-floaters]").forEach(layer => {
    const kinds = (layer.dataset.floaters || "star,hat,note,spark").split(",");
    const n = phone ? 6 : touch ? 9 : 13;
    for (let i = 0; i < n; i++) {
      const f = document.createElement("div");
      f.className = "floater";
      const size = rnd(18, 54);
      const depth = size / 54;
      f.style.width = f.style.height = `${size}px`;
      f.style.left = `${rnd(2, 95)}%`;
      f.style.top = `${rnd(3, 92)}%`;
      f.style.opacity = (0.35 + depth * 0.55).toFixed(2);
      f.innerHTML = SHAPES[pick(kinds)](pick(COLORS));
      layer.append(f);
      if (reduce) continue;
      gsap.to(f, { y: rnd(-18, 18), rotation: rnd(-30, 30), duration: rnd(2.5, 5), yoyo: true, repeat: -1, ease: "sine.inOut", delay: rnd(0, 2) });
      gsap.fromTo(f.firstElementChild, { yPercent: 120 * depth }, {
        yPercent: -260 * depth, rotation: rnd(-120, 120), ease: "none",
        scrollTrigger: { trigger: layer.parentElement, start: "top bottom", end: "bottom top", scrub: true }
      });
    }
  });

  /* =========================================================
     5. Cursor sparkle trail (mouse) / tap sparkles (touch)
     ========================================================= */
  if (!reduce) {
    addEventListener("pointerdown", e => {
      if (e.pointerType === "mouse" || !window.Sky) return;
      for (let i = 0; i < 5; i++) Sky.sparkle(e.clientX, e.clientY);
    }, { passive: true });
  }
  if (fine && !reduce) {
    let last = 0;
    addEventListener("pointermove", e => {
      const now = performance.now();
      if (now - last < 28 || !window.Sky) return;
      last = now;
      Sky.sparkle(e.clientX, e.clientY);
    }, { passive: true });
  }

  /* =========================================================
     6. Gift box in the finale
     ========================================================= */
  const gift = $("#gift");
  if (gift) {
    const lid = $(".gift__lid", gift), age = $(".gift__age", gift), glow = $(".gift__glow", gift), hint = $(".gift__hint", gift);
    const box = $(".gift__box", gift);
    age.textContent = C.age || "🎉";
    const wiggle = reduce ? null : gsap.timeline({ repeat: -1, repeatDelay: 2.2 })
      .to([box, lid], { rotation: 4, duration: .08, transformOrigin: "50% 100%" })
      .to([box, lid], { rotation: -4, duration: .08, repeat: 3, yoyo: true })
      .to([box, lid], { rotation: 0, duration: .1 });
    gift.addEventListener("click", () => {
      if (gift.classList.contains("is-open")) return;
      gift.classList.add("is-open");
      gift.setAttribute("aria-label", `Gift opened: ${age.textContent}`);
      wiggle && wiggle.kill();
      const r = gift.getBoundingClientRect();
      gsap.timeline()
        .to([box, lid], { rotation: 0, duration: .05 })
        .to(gift, { scale: 1.06, duration: .12, yoyo: true, repeat: 3, ease: "power1.inOut" })
        .to(lid, { y: -150, x: 70, rotation: 38, duration: .7, ease: "power3.out" })
        .to(lid, { y: 260, opacity: 0, rotation: 120, duration: .9, ease: "power2.in" })
        .to(hint, { opacity: 0, duration: .2 }, "<-.7")
        .to(glow, { opacity: 1, scale: 1.2, rotation: 90, duration: 1.4, ease: "expo.out" }, "<-.6")
        .fromTo(age, { opacity: 0, y: 40, scale: .2 }, { opacity: 1, y: -60, scale: 1, duration: 1.1, ease: "elastic.out(1, .45)" }, "<")
        .add(() => {
          window.Sky && (Sky.burstAt(r.left + r.width / 2, r.top, 110), Sky.confetti(140), Sky.show(4, 300));
          window.BirthdayMusic && BirthdayMusic.noise(0.5, 0.35, 700);
        }, "<");
      gsap.to(glow, { rotation: "+=360", duration: 20, repeat: -1, ease: "none", delay: 1.5 });
    });
    addEventListener("show:replay", () => {
      gift.classList.remove("is-open");
      gsap.killTweensOf([lid, glow, age]);
      gsap.set(lid, { x: 0, y: 0, rotation: 0, opacity: 1 });
      gsap.set([glow, age], { opacity: 0 });
      gsap.set(hint, { opacity: 1 });
      gift.setAttribute("aria-label", "Open your gift");
    });
  }
})();
