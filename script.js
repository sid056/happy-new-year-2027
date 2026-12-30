(() => {
  "use strict";

  const canvas = document.getElementById("sky-canvas");
  const ctx = canvas.getContext("2d");

  // Default personalized content (can also be overridden by URL params or saved in localStorage)
  const DEFAULTS = {
    to: "Chandu",
    from: "Sidhu",
    subtitle:
      "Every lantern in this sky carries a wish for your smile, your dreams, and every moment we get to share this year.",
    letter:
      "As the sky lights up for 2027, the brightest part of my life is still you.\n\nThank you for turning ordinary days into warm memories, for your laugh, your patience, and the way you make everything feel like home.\n\nHere is to the first New Year of us. Here is to the eventful year that awaits us. Let’s figure things out together, enjoy every moment, laugh a lot, and be there for each other as always.",
  };

  const STORAGE_KEY = "ny2027_wish_data_v3";
  let state = loadState();

  function loadState() {
    let saved = {};
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) saved = JSON.parse(raw) || {};
    } catch (_) {}

    const params = new URLSearchParams(window.location.search);
    return {
      to: (params.get("to") || saved.to || DEFAULTS.to).trim(),
      from: (params.get("from") || saved.from || DEFAULTS.from).trim(),
      subtitle: (params.get("msg") || saved.subtitle || DEFAULTS.subtitle).trim(),
      letter: (params.get("note") || saved.letter || DEFAULTS.letter).trim(),
    };
  }

  function hasMalayalam(text) {
    return /[\u0D00-\u0D7F]/.test(text);
  }

  function applyState() {
    const recipientEl = document.getElementById("recipient-name");
    const subtitleEl = document.getElementById("hero-subtitle");
    const letterTitleEl = document.getElementById("letter-title");
    const letterBodyEl = document.getElementById("letter-body");
    const senderEl = document.getElementById("sender-name");

    recipientEl.textContent = state.to;
    recipientEl.classList.toggle("is-malayalam", hasMalayalam(state.to));

    const introEyebrow = document.getElementById("intro-eyebrow");
    if (introEyebrow) {
      introEyebrow.textContent = hasMalayalam(state.to)
        ? `പ്രിയപ്പെട്ട ${state.to} • 2027`
        : `FOR ${state.to.toUpperCase()} • 2027`;
    }

    subtitleEl.textContent = state.subtitle;
    letterTitleEl.textContent = hasMalayalam(state.to)
      ? `പ്രിയപ്പെട്ട ${state.to},`
      : `Dearest ${state.to},`;

    letterBodyEl.innerHTML = "";
    state.letter
      .split(/\n{2,}|\n/)
      .map((p) => p.trim())
      .filter(Boolean)
      .forEach((paragraph) => {
        const p = document.createElement("p");
        p.textContent = paragraph;
        letterBodyEl.appendChild(p);
      });

    senderEl.textContent = state.from;
    senderEl.classList.toggle("is-malayalam", hasMalayalam(state.from));
    document.title = `Happy New Year 2027, ${state.to} ✨`;

    // Sync customize form fields
    document.getElementById("input-to").value = state.to;
    document.getElementById("input-from").value = state.from;
    document.getElementById("input-subtitle").value = state.subtitle;
    document.getElementById("input-letter").value = state.letter;
  }

  // ----- Canvas sizing & layout -----
  let width = 0;
  let height = 0;
  let dpr = 1;
  let horizonY = 0;
  let hillsPath = [];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    horizonY = height * 0.81;
    buildHills();
    if (stars.length === 0) initStars();
    if (!hasStarted) {
      initHeroLantern();
    } else if (lanterns.length === 0) {
      initLanterns();
    }
  }

  function buildHills() {
    hillsPath = [];
    const steps = 36;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = t * width;
      const wave =
        Math.sin(t * Math.PI * 2.1 + 0.6) * 18 +
        Math.sin(t * Math.PI * 5.2 + 1.9) * 8 +
        Math.cos(t * Math.PI * 1.1) * 12;
      hillsPath.push({ x, y: horizonY - Math.max(4, wave + 16) });
    }
  }

  // ----- Stars & Shooting Stars -----
  const stars = [];
  const shootingStars = [];

  function initStars() {
    stars.length = 0;
    const count = Math.min(200, Math.floor((width * height) / 7200));
    for (let i = 0; i < count; i++) {
      const warm = Math.random() > 0.72;
      stars.push({
        x: Math.random() * width,
        y: Math.random() * (horizonY - 20),
        r: Math.random() * 1.55 + 0.35,
        alpha: Math.random() * 0.65 + 0.25,
        speed: Math.random() * 1.8 + 0.6,
        phase: Math.random() * Math.PI * 2,
        color: warm ? "255, 226, 178" : "220, 232, 255",
      });
    }
  }

  function spawnShootingStar() {
    const startX = Math.random() * width * 0.85;
    const startY = Math.random() * (horizonY * 0.42);
    const angle = Math.PI * (0.14 + Math.random() * 0.14);
    const speed = 10 + Math.random() * 6;
    shootingStars.push({
      x: startX,
      y: startY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      len: 80 + Math.random() * 75,
      life: 1,
      decay: 0.018 + Math.random() * 0.01,
    });
  }

  // ----- Single-Lantern Intro & Floating Sky Lanterns -----
  const lanterns = [];
  let hasStarted = false;
  let autoFireworksEnabled = false;
  let heroLantern = null;
  const ripples = [];

  function initHeroLantern() {
    const scale = 1.68;
    heroLantern = {
      x: width * 0.5,
      y: horizonY - 62,
      baseX: width * 0.5,
      baseY: horizonY - 62,
      w: 18 * scale,
      h: 26 * scale,
      depth: 1.35,
      speedY: 1.25,
      swayAmp: 10,
      swayFreq: 0.00075,
      phase: 0,
      tilt: 0,
      flickerSeed: 7.3,
      alpha: 1,
      targetAlpha: 1,
      isWish: true,
      wishText: "",
      hue: 35,
      born: performance.now(),
      lifting: false,
    };
  }

  function spawnRipple(x, y) {
    ripples.push({ x, y, r: 18, alpha: 0.9, speed: 3.4 });
    setTimeout(() => {
      ripples.push({ x, y, r: 14, alpha: 0.65, speed: 2.5 });
    }, 180);
  }

  function openIntroWishModal() {
    if (hasStarted) return;
    const titleEl = document.getElementById("wish-modal-title");
    const submitBtn = document.getElementById("wish-submit-btn");
    if (titleEl) titleEl.textContent = "Make Your First Wish for 2027";
    if (submitBtn) submitBtn.textContent = "Release My Wish ✨";
    openModal("wish-modal");
    setTimeout(() => document.getElementById("wish-input").focus(), 140);
  }

  function startCelebration(customWish = "") {
    if (hasStarted) return;
    hasStarted = true;

    const wishText = (customWish || "").trim();
    ensureAudio();
    playLanternChime();

    // Lift the single hero lantern upward with a soft golden ripple
    if (heroLantern) {
      spawnRipple(heroLantern.x, heroLantern.y);
      heroLantern.lifting = true;
      heroLantern.born = performance.now();
      heroLantern.wishText = wishText || `Make a wish, ${state.to} ✨`;
      lanterns.push(heroLantern);
      heroLantern = null;
    }

    // Fade out intro overlay and bloom the greeting & controls into view
    setTimeout(() => {
      document.body.classList.remove("intro-active");
      document.body.classList.add("revealed");
      showWhisper(wishText ? `Wish released: “${wishText}”` : `Happy New Year 2027, ${state.to} ✨`);
    }, 520);

    // Gracefully release a rolling wave of lanterns rising from the horizon
    const totalLanterns = width < 640 ? 22 : 34;
    for (let i = 0; i < totalLanterns; i++) {
      setTimeout(() => {
        const l = createLantern({
          x: Math.random() * width,
          y: horizonY + 18 + Math.random() * 65,
          depth: Math.pow(Math.random(), 1.15),
          speedBoost: 1.15 + Math.random() * 0.25,
          fadeIn: true,
        });
        l.baseX = l.x;
        lanterns.push(l);
        lanterns.sort((a, b) => a.depth - b.depth);
      }, 650 + i * 165);
    }

    // Opening fireworks choreographed right as the first lantern rises
    setTimeout(() => launchFirework(width * 0.24, height * 0.28, "willow"), 950);
    setTimeout(() => launchFirework(width * 0.76, height * 0.26, "doubleRing"), 1320);
    setTimeout(() => launchFirework(width * 0.5, height * 0.22, "heart"), 1760);

    // Start rhythmic ambient fireworks after the opening burst
    setTimeout(() => {
      autoFireworksEnabled = true;
      lastAutoFirework = performance.now();
    }, 2800);
  }

  function createLantern(opts = {}) {
    const depth = opts.depth !== undefined ? opts.depth : Math.random();
    const scale = 0.38 + depth * 0.88;
    const w = 18 * scale;
    const h = 26 * scale;
    return {
      x: opts.x !== undefined ? opts.x : Math.random() * width,
      y: opts.y !== undefined ? opts.y : horizonY + 10 + Math.random() * 140,
      baseX: opts.x !== undefined ? opts.x : Math.random() * width,
      w,
      h,
      depth,
      speedY: (0.28 + depth * 0.56) * (opts.speedBoost || 1),
      swayAmp: 10 + depth * 18,
      swayFreq: 0.0005 + Math.random() * 0.0006,
      phase: Math.random() * Math.PI * 2,
      tilt: (Math.random() - 0.5) * 0.12,
      flickerSeed: Math.random() * 100,
      alpha: opts.fadeIn ? 0 : 0.48 + depth * 0.5,
      targetAlpha: 0.48 + depth * 0.5,
      isWish: Boolean(opts.wish),
      wishText: opts.wish || "",
      hue: opts.wish ? 36 : 26 + Math.random() * 18,
      born: performance.now(),
    };
  }

  function initLanterns() {
    lanterns.length = 0;
    const count = width < 640 ? 22 : 34;
    for (let i = 0; i < count; i++) {
      const l = createLantern({
        x: Math.random() * width,
        y: Math.random() * horizonY,
        depth: Math.pow(Math.random(), 1.15),
      });
      l.baseX = l.x;
      lanterns.push(l);
    }
    lanterns.sort((a, b) => a.depth - b.depth);
  }

  function releaseLantern(x, y, wishText = "") {
    const l = createLantern({
      x,
      y,
      depth: wishText ? 1.18 : 0.65 + Math.random() * 0.42,
      speedBoost: wishText ? 1.15 : 1.05,
      fadeIn: true,
      wish: wishText,
    });
    l.baseX = x;
    lanterns.push(l);
    if (lanterns.length > 68) {
      // Remove oldest non-wish background lantern to keep framerate silky
      const idx = lanterns.findIndex((item) => !item.isWish && item.depth < 0.8);
      if (idx !== -1) lanterns.splice(idx, 1);
    }
    lanterns.sort((a, b) => a.depth - b.depth);
  }

  function drawLanternShape(ctxTarget, l, time, isReflection = false) {
    const sway = Math.sin(time * l.swayFreq + l.phase) * l.swayAmp;
    const drawX = l.x;
    const drawY = isReflection
      ? horizonY + (horizonY - l.y) * 0.46
      : l.y;

    if (isReflection && drawY > height + 30) return;

    const flicker =
      0.92 +
      Math.sin(time * 0.011 + l.flickerSeed) * 0.05 +
      Math.sin(time * 0.029 + l.flickerSeed * 1.7) * 0.03;

    const alpha = isReflection ? l.alpha * 0.24 * (1 - Math.max(0, (horizonY - l.y) / horizonY)) : l.alpha;
    if (alpha <= 0.01) return;

    let tilt = 0;
    ctxTarget.save();
    ctxTarget.translate(drawX, drawY);
    if (isReflection) {
      ctxTarget.scale(1.06 + Math.sin(time * 0.004 + l.phase) * 0.08, -0.58);
    } else {
      tilt = Math.cos(time * l.swayFreq + l.phase) * 0.06 + l.tilt;
      ctxTarget.rotate(tilt);
    }
    ctxTarget.globalAlpha = alpha;

    // Outer warm halo
    const glowR = (l.isWish ? 4.4 : 3.2) * l.w;
    const halo = ctxTarget.createRadialGradient(0, 0, l.w * 0.1, 0, 0, glowR);
    halo.addColorStop(0, `hsla(${l.hue}, 100%, 74%, ${0.42 * flicker})`);
    halo.addColorStop(0.35, `hsla(${l.hue - 6}, 95%, 56%, ${0.15 * flicker})`);
    halo.addColorStop(1, "rgba(255, 130, 40, 0)");
    ctxTarget.fillStyle = halo;
    ctxTarget.beginPath();
    ctxTarget.arc(0, 0, glowR, 0, Math.PI * 2);
    ctxTarget.fill();

    // Lantern paper silhouette (tapered bottom, rounded top)
    const hw = l.w / 2;
    const hh = l.h / 2;
    const bodyGrad = ctxTarget.createLinearGradient(0, -hh, 0, hh);
    bodyGrad.addColorStop(0, `hsla(${l.hue - 8}, 88%, 54%, 0.92)`);
    bodyGrad.addColorStop(0.45, `hsla(${l.hue + 4}, 100%, 68%, 0.96)`);
    bodyGrad.addColorStop(0.88, `hsla(46, 100%, 90%, ${0.98 * flicker})`);
    bodyGrad.addColorStop(1, "rgba(255, 248, 220, 1)");

    ctxTarget.fillStyle = bodyGrad;
    ctxTarget.beginPath();
    ctxTarget.moveTo(-hw * 0.62, -hh);
    ctxTarget.quadraticCurveTo(0, -hh - l.h * 0.14, hw * 0.62, -hh);
    ctxTarget.bezierCurveTo(hw * 1.15, -hh * 0.35, hw * 1.02, hh * 0.52, hw * 0.56, hh);
    ctxTarget.lineTo(-hw * 0.56, hh);
    ctxTarget.bezierCurveTo(-hw * 1.02, hh * 0.52, -hw * 1.15, -hh * 0.35, -hw * 0.62, -hh);
    ctxTarget.closePath();
    ctxTarget.fill();

    // Delicate paper ribs for foreground lanterns
    if (l.depth > 0.55 && !isReflection) {
      ctxTarget.strokeStyle = "rgba(180, 92, 24, 0.25)";
      ctxTarget.lineWidth = Math.max(0.6, l.w * 0.032);
      ctxTarget.beginPath();
      ctxTarget.moveTo(0, -hh * 1.04);
      ctxTarget.lineTo(0, hh * 0.96);
      ctxTarget.moveTo(-hw * 0.35, -hh * 0.98);
      ctxTarget.quadraticCurveTo(-hw * 0.55, 0, -hw * 0.28, hh * 0.98);
      ctxTarget.moveTo(hw * 0.35, -hh * 0.98);
      ctxTarget.quadraticCurveTo(hw * 0.55, 0, hw * 0.28, hh * 0.98);
      ctxTarget.stroke();

      // Inner flame core
      const flameGrad = ctxTarget.createRadialGradient(0, hh * 0.62, 0, 0, hh * 0.62, hw * 0.72);
      flameGrad.addColorStop(0, "rgba(255, 255, 240, 0.98)");
      flameGrad.addColorStop(0.5, "rgba(255, 214, 110, 0.58)");
      flameGrad.addColorStop(1, "rgba(255, 160, 60, 0)");
      ctxTarget.fillStyle = flameGrad;
      ctxTarget.beginPath();
      ctxTarget.arc(0, hh * 0.62, hw * 0.72, 0, Math.PI * 2);
      ctxTarget.fill();

      // Rim base
      ctxTarget.fillStyle = "rgba(120, 60, 20, 0.65)";
      ctxTarget.fillRect(-hw * 0.5, hh - 1, hw, Math.max(1.4, l.h * 0.06));
    }

    // Glowing wish label beneath released wish lanterns
    if (l.isWish && l.wishText && !isReflection) {
      const age = Math.max(0, time - l.born);
      const textAlpha = Math.max(0, Math.min(0.96, 1 - Math.max(0, age - 9500) / 4000));
      if (textAlpha > 0.02) {
        ctxTarget.save();
        ctxTarget.rotate(-tilt);
        ctxTarget.globalAlpha = textAlpha * alpha;
        ctxTarget.font = 'italic 600 14px "Cormorant Garamond", "Noto Sans Malayalam", serif';
        ctxTarget.textAlign = "center";
        const snippet =
          l.wishText.length > 36 ? `${l.wishText.slice(0, 35).trim()}…` : l.wishText;
        const padX = 10;
        const textW = ctxTarget.measureText(snippet).width;
        const maxOffset = Math.max(0, Math.min(width - textW / 2 - 14, Math.max(textW / 2 + 14, drawX)) - drawX);
        const labelX = maxOffset;
        const labelY = hh + 20;

        // Soft translucent dark pill behind label so wish is always crisp
        const pillW = textW + padX * 2;
        const pillH = 22;
        const pillX = labelX - pillW / 2;
        const pillY = labelY - 14;
        ctxTarget.fillStyle = "rgba(8, 12, 28, 0.72)";
        ctxTarget.beginPath();
        if (ctxTarget.roundRect) {
          ctxTarget.roundRect(pillX, pillY, pillW, pillH, 11);
        } else {
          ctxTarget.rect(pillX, pillY, pillW, pillH);
        }
        ctxTarget.fill();
        ctxTarget.strokeStyle = "rgba(255, 212, 121, 0.35)";
        ctxTarget.lineWidth = 0.8;
        ctxTarget.stroke();

        ctxTarget.fillStyle = "#ffecc4";
        ctxTarget.fillText(snippet, labelX, labelY + 1);
        ctxTarget.restore();
      }
    }

    ctxTarget.restore();
  }

  // ----- Fireworks Engine -----
  const rockets = [];
  const sparks = [];
  let skyFlash = 0;
  let skyFlashColor = "255, 205, 140";

  const PALETTES = [
    ["#ffe8b3", "#ffbd63", "#ff844b"], // Warm champagne gold
    ["#ffd9d2", "#f69e9c", "#ff6b8b"], // Rose gold blush
    ["#fff6e0", "#ffd57a", "#f2b4aa"], // Gold & rose duo
    ["#d9efff", "#9cd3ff", "#ffe5ad"], // Starlight silver-blue & gold
    ["#f4ddff", "#d49cff", "#ffd480"], // Soft lavender champagne
    ["#ffe7aa", "#ff9f43", "#ff5e62"], // Sunset ember
  ];

  function launchFirework(targetX, targetY, style) {
    const startX =
      targetX !== undefined
        ? targetX + (Math.random() - 0.5) * 80
        : width * (0.14 + Math.random() * 0.72);
    const goalX =
      targetX !== undefined ? targetX : startX + (Math.random() - 0.5) * 90;
    const goalY =
      targetY !== undefined
        ? Math.min(targetY, horizonY - 70)
        : height * (0.14 + Math.random() * 0.34);

    const palette = PALETTES[Math.floor(Math.random() * PALETTES.length)];
    const chosenStyle =
      style ||
      (["chrysanthemum", "willow", "doubleRing", "heart"][
        Math.floor(Math.random() * 10) % 4
      ] || "chrysanthemum");

    const flightTime = 42 + Math.random() * 14;
    const gravity = 0.065;
    const vx = (goalX - startX) / flightTime;
    const vy = (goalY - horizonY - 0.5 * gravity * flightTime * flightTime) / flightTime;

    rockets.push({
      x: startX,
      y: horizonY,
      vx,
      vy,
      gravity,
      targetY: goalY,
      palette,
      style: chosenStyle,
      trail: [],
      age: 0,
      flightTime,
    });
  }

  function explodeFirework(rocket) {
    const { x, y, palette, style } = rocket;
    const isMobile = width < 640;
    const baseCount = isMobile ? 54 : 84;

    playFireworkPop(style === "heart" ? 0.16 : 0.11);

    // Ambient sky flash
    skyFlash = Math.min(0.24, skyFlash + (style === "heart" ? 0.15 : 0.1));
    const hex = palette[1].replace("#", "");
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    skyFlashColor = `${r}, ${g}, ${b}`;

    if (style === "heart") {
      const heartPalette = ["#ffd9e3", "#ff89a6", "#ffd694"];
      const count = isMobile ? 64 : 92;
      for (let i = 0; i < count; i++) {
        const t = (Math.PI * 2 * i) / count;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = -(
          13 * Math.cos(t) -
          5 * Math.cos(2 * t) -
          2 * Math.cos(3 * t) -
          Math.cos(4 * t)
        );
        const scale = (isMobile ? 0.16 : 0.23) * (0.94 + Math.random() * 0.12);
        sparks.push({
          x,
          y,
          vx: hx * scale,
          vy: hy * scale,
          prevX: x,
          prevY: y,
          color: heartPalette[i % heartPalette.length],
          alpha: 1,
          decay: 0.0085 + Math.random() * 0.004,
          gravity: 0.022,
          drag: 0.968,
          size: 2.1 + Math.random() * 0.9,
          twinkle: Math.random() > 0.65,
        });
      }
      // Gentle gold dust center
      for (let i = 0; i < 18; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = Math.random() * 1.6;
        sparks.push({
          x,
          y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s,
          prevX: x,
          prevY: y,
          color: "#ffe9bc",
          alpha: 1,
          decay: 0.015 + Math.random() * 0.008,
          gravity: 0.02,
          drag: 0.95,
          size: 1.5,
          twinkle: true,
        });
      }
      return;
    }

    if (style === "doubleRing") {
      const inner = Math.floor(baseCount * 0.45);
      const outer = Math.floor(baseCount * 0.72);
      for (let i = 0; i < inner; i++) {
        const a = (Math.PI * 2 * i) / inner;
        const s = 2.0 + Math.random() * 0.35;
        sparks.push({
          x,
          y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s,
          prevX: x,
          prevY: y,
          color: palette[0],
          alpha: 1,
          decay: 0.012 + Math.random() * 0.004,
          gravity: 0.036,
          drag: 0.968,
          size: 2.0,
          twinkle: true,
        });
      }
      for (let i = 0; i < outer; i++) {
        const a = (Math.PI * 2 * i) / outer + 0.05;
        const s = 4.1 + Math.random() * 0.55;
        sparks.push({
          x,
          y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s,
          prevX: x,
          prevY: y,
          color: palette[i % 2 === 0 ? 1 : 2],
          alpha: 1,
          decay: 0.01 + Math.random() * 0.004,
          gravity: 0.042,
          drag: 0.965,
          size: 2.2,
          twinkle: Math.random() > 0.5,
        });
      }
      return;
    }

    const isWillow = style === "willow";
    const count = isWillow ? Math.floor(baseCount * 0.88) : baseCount;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.08;
      const speed = isWillow
        ? 1.4 + Math.random() * 3.4
        : 1.6 + Math.random() * 3.9;
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        prevX: x,
        prevY: y,
        color: isWillow
          ? i % 3 === 0
            ? "#fff3cc"
            : "#ffbe63"
          : palette[i % palette.length],
        alpha: 1,
        decay: isWillow
          ? 0.0068 + Math.random() * 0.0035
          : 0.01 + Math.random() * 0.006,
        gravity: isWillow ? 0.055 : 0.042,
        drag: isWillow ? 0.972 : 0.964,
        size: isWillow ? 1.8 : 1.7 + Math.random() * 1.1,
        twinkle: Math.random() > 0.58,
      });
    }
  }

  function triggerFinale() {
    const cx = width * 0.5;
    // Choreographed romantic salvo
    launchFirework(width * 0.24, height * 0.28, "willow");
    setTimeout(() => launchFirework(width * 0.76, height * 0.26, "doubleRing"), 220);
    setTimeout(() => launchFirework(cx, height * 0.23, "heart"), 520);
    setTimeout(() => launchFirework(width * 0.36, height * 0.19, "chrysanthemum"), 860);
    setTimeout(() => launchFirework(width * 0.64, height * 0.21, "willow"), 1120);
    setTimeout(() => launchFirework(cx, height * 0.27, "heart"), 1550);

    // Release a graceful wave of golden lanterns
    for (let i = 0; i < 6; i++) {
      setTimeout(() => {
        releaseLantern(width * (0.14 + Math.random() * 0.72), horizonY + 12);
      }, i * 240);
    }

    showWhisper(`Happy New Year 2027, ${state.to} ✨`);
  }

  // ----- Optional Soft Web Audio (off by default) -----
  let soundEnabled = false;
  let audioCtx = null;

  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
  }

  function playFireworkPop(gainLevel = 0.1) {
    if (!soundEnabled || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      // Soft filtered noise burst
      const bufferSize = Math.floor(audioCtx.sampleRate * 0.35);
      const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.2));
      }
      const noise = audioCtx.createBufferSource();
      noise.buffer = buffer;

      const filter = audioCtx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(520, now);
      filter.frequency.exponentialRampToValueAtTime(110, now + 0.32);

      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime(gainLevel, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(audioCtx.destination);
      noise.start(now);

      // Delicate sparkle chime
      const osc = audioCtx.createOscillator();
      const oGain = audioCtx.createGain();
      osc.type = "sine";
      const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
      osc.frequency.setValueAtTime(notes[Math.floor(Math.random() * notes.length)], now);
      oGain.gain.setValueAtTime(0.018, now);
      oGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
      osc.connect(oGain);
      oGain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 1.12);
    } catch (_) {}
  }

  function playLanternChime() {
    if (!soundEnabled || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const chord = [523.25, 659.25, 783.99];
      chord.forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.08);
        gain.gain.linearRampToValueAtTime(0.032, now + idx * 0.08 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 1.8);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 1.85);
      });
    } catch (_) {}
  }

  // ----- Main Render Loop -----
  let lastAutoFirework = 0;
  let lastShootingStar = 0;
  let celebratedMidnight = false;

  function render(time) {
    // 1. Deep night sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGrad.addColorStop(0, "#030612");
    skyGrad.addColorStop(0.45, "#070e25");
    skyGrad.addColorStop(0.82, "#131c3d");
    skyGrad.addColorStop(1, "#2a243b");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, horizonY + 1);

    // Subtle firework sky illumination flash
    if (skyFlash > 0.005) {
      const flashGrad = ctx.createRadialGradient(
        width * 0.5,
        horizonY * 0.42,
        0,
        width * 0.5,
        horizonY * 0.5,
        Math.max(width, height) * 0.72
      );
      flashGrad.addColorStop(0, `rgba(${skyFlashColor}, ${skyFlash * 0.55})`);
      flashGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = flashGrad;
      ctx.fillRect(0, 0, width, horizonY + 1);
      skyFlash *= 0.92;
    }

    // 2. Twinkling stars
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const twinkle = 0.6 + 0.4 * Math.sin(time * 0.0016 * s.speed + s.phase);
      ctx.fillStyle = `rgba(${s.color}, ${s.alpha * twinkle})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Occasional shooting stars
    if (time - lastShootingStar > 7500 + Math.random() * 6000) {
      lastShootingStar = time;
      spawnShootingStar();
    }
    for (let i = shootingStars.length - 1; i >= 0; i--) {
      const ss = shootingStars[i];
      ss.x += ss.vx;
      ss.y += ss.vy;
      ss.life -= ss.decay;
      if (ss.life <= 0) {
        shootingStars.splice(i, 1);
        continue;
      }
      const tailX = ss.x - (ss.vx / Math.hypot(ss.vx, ss.vy)) * ss.len;
      const tailY = ss.y - (ss.vy / Math.hypot(ss.vx, ss.vy)) * ss.len;
      const grad = ctx.createLinearGradient(ss.x, ss.y, tailX, tailY);
      grad.addColorStop(0, `rgba(255, 244, 214, ${ss.life})`);
      grad.addColorStop(1, "rgba(255, 244, 214, 0)");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ss.x, ss.y);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();
    }

    // 4. Water surface base (mirrors sky warmth)
    const waterGrad = ctx.createLinearGradient(0, horizonY, 0, height);
    waterGrad.addColorStop(0, "#1d1a2f");
    waterGrad.addColorStop(0.28, "#0e1227");
    waterGrad.addColorStop(1, "#040611");
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, horizonY, width, height - horizonY);

    // 5. Update lanterns (and gentle breathing hover for intro hero lantern)
    if (heroLantern && !heroLantern.lifting) {
      heroLantern.x = heroLantern.baseX + Math.sin(time * 0.0008) * 5;
      heroLantern.y = heroLantern.baseY + Math.sin(time * 0.0014) * 7;
    }

    for (let i = lanterns.length - 1; i >= 0; i--) {
      const l = lanterns[i];
      l.y -= l.speedY;
      l.x = l.baseX + Math.sin(time * l.swayFreq + l.phase) * l.swayAmp;
      if (l.alpha < l.targetAlpha) {
        l.alpha = Math.min(l.targetAlpha, l.alpha + 0.015);
      }
      if (l.y < -l.h * 4) {
        if (l.isWish) {
          lanterns.splice(i, 1);
        } else {
          l.y = horizonY + 18 + Math.random() * 40;
          l.baseX = Math.random() * width;
          l.x = l.baseX;
          l.alpha = 0;
        }
      }
    }

    // 6. Auto-launch fireworks rhythmically (only after intro reveal!)
    if (autoFireworksEnabled && time - lastAutoFirework > 1650 + Math.random() * 1450) {
      lastAutoFirework = time;
      const roll = Math.random();
      if (roll < 0.24) {
        launchFirework(undefined, undefined, "heart");
      } else {
        launchFirework();
      }
      if (Math.random() > 0.62) {
        setTimeout(() => launchFirework(), 380);
      }
    }

    // 7. Update & draw firework rockets
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > 10) r.trail.shift();

      r.x += r.vx;
      r.y += r.vy;
      r.vy += r.gravity;
      r.age++;

      if (r.trail.length > 1) {
        ctx.save();
        ctx.lineCap = "round";
        for (let j = 1; j < r.trail.length; j++) {
          const p0 = r.trail[j - 1];
          const p1 = r.trail[j];
          ctx.strokeStyle = `rgba(255, 224, 168, ${(j / r.trail.length) * 0.7})`;
          ctx.lineWidth = (j / r.trail.length) * 2.2;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      if (r.age >= r.flightTime || r.vy >= 0.4) {
        explodeFirework(r);
        rockets.splice(i, 1);
      }
    }

    // 8. Draw reflections on the water (behind hill rim)
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, horizonY, width, height - horizonY);
    ctx.clip();

    for (let i = 0; i < lanterns.length; i++) {
      drawLanternShape(ctx, lanterns[i], time, true);
    }
    if (heroLantern) {
      drawLanternShape(ctx, heroLantern, time, true);
    }

    for (let i = 0; i < sparks.length; i++) {
      const sp = sparks[i];
      if (sp.y > horizonY) continue;
      const ry = horizonY + (horizonY - sp.y) * 0.42;
      if (ry > height + 10) continue;
      ctx.globalAlpha = sp.alpha * 0.16;
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.ellipse(
        sp.x + Math.sin(time * 0.008 + sp.y * 0.1) * 3,
        ry,
        sp.size * 2.1,
        sp.size * 0.85,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.restore();

    // Subtle shimmering horizontal ripples on lake
    ctx.save();
    for (let i = 0; i < 16; i++) {
      const ry = horizonY + 8 + i * ((height - horizonY) / 16);
      const rx = ((Math.sin(time * 0.0004 + i * 2.3) * 0.5 + 0.5) * width);
      const rw = 40 + (i % 4) * 28;
      ctx.strokeStyle = `rgba(255, 206, 138, ${0.045 - i * 0.002})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(rx - rw, ry);
      ctx.lineTo(rx + rw, ry);
      ctx.stroke();
    }
    ctx.restore();

    // 9. Draw distant hills silhouette
    if (hillsPath.length > 0) {
      ctx.fillStyle = "#060916";
      ctx.beginPath();
      ctx.moveTo(0, horizonY + 2);
      for (let i = 0; i < hillsPath.length; i++) {
        ctx.lineTo(hillsPath[i].x, hillsPath[i].y);
      }
      ctx.lineTo(width, horizonY + 2);
      ctx.closePath();
      ctx.fill();

      // Tiny warm shoreline lights
      ctx.fillStyle = "rgba(255, 204, 128, 0.35)";
      for (let i = 0; i < 14; i++) {
        const idx = Math.floor((i / 14) * (hillsPath.length - 1));
        const pt = hillsPath[idx];
        const flicker = 0.5 + 0.5 * Math.sin(time * 0.002 + i * 3.1);
        ctx.globalAlpha = 0.28 + flicker * 0.32;
        ctx.fillRect(pt.x, horizonY - 2, 2, 2);
      }
      ctx.globalAlpha = 1;
    }

    // 10. Draw background lanterns (behind sparks for depth)
    for (let i = 0; i < lanterns.length; i++) {
      if (lanterns[i].depth < 0.72) {
        drawLanternShape(ctx, lanterns[i], time, false);
      }
    }

    // 11. Update & draw firework sparks
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i];
      sp.prevX = sp.x;
      sp.prevY = sp.y;
      sp.vx *= sp.drag;
      sp.vy = sp.vy * sp.drag + sp.gravity;
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.alpha -= sp.decay;

      if (sp.alpha <= 0.015 || sp.y > horizonY + 12) {
        sparks.splice(i, 1);
        continue;
      }

      const blink = sp.twinkle && Math.random() > 0.7 ? 0.45 : 1;
      ctx.globalAlpha = sp.alpha * blink;
      ctx.strokeStyle = sp.color;
      ctx.lineWidth = sp.size;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(sp.prevX, sp.prevY);
      ctx.lineTo(sp.x, sp.y);
      ctx.stroke();

      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.size * 0.65, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 12. Draw foreground glowing lanterns (floating cleanly in front!)
    for (let i = 0; i < lanterns.length; i++) {
      if (lanterns[i].depth >= 0.72) {
        drawLanternShape(ctx, lanterns[i], time, false);
      }
    }

    // Draw intro single hero lantern front & center before tap
    if (heroLantern) {
      drawLanternShape(ctx, heroLantern, time, false);
    }

    // Draw golden expanding tap ripples
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.r += rp.speed;
      rp.alpha *= 0.945;
      if (rp.alpha < 0.02) {
        ripples.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.strokeStyle = `rgba(255, 224, 150, ${rp.alpha})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    requestAnimationFrame(render);
  }

  // ----- Whisper Toast -----
  let whisperTimer = null;
  function showWhisper(text) {
    const el = document.getElementById("wish-whisper");
    el.textContent = text;
    el.classList.add("show");
    clearTimeout(whisperTimer);
    whisperTimer = setTimeout(() => {
      el.classList.remove("show");
    }, 3600);
  }

  // ----- Countdown to Jan 1, 2027 00:00:00 local time -----
  const targetMidnight = new Date(2027, 0, 1, 0, 0, 0).getTime();

  function updateCountdown() {
    const pillText = document.getElementById("countdown-text");
    const now = Date.now();
    const diff = targetMidnight - now;

    if (diff <= 0) {
      pillText.textContent = "HAPPY 2027 ✨";
      if (hasStarted && !celebratedMidnight) {
        celebratedMidnight = true;
        triggerFinale();
      }
      return;
    }

    const totalSec = Math.floor(diff / 1000);
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const pad = (n) => String(n).padStart(2, "0");
    pillText.textContent = `${pad(hrs)}h ${pad(mins)}m ${pad(secs)}s to 2027`;
  }

  // ----- Modals helper -----
  function openModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
  }

  function closeModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
  }

  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => closeModal(btn.dataset.close));
  });

  document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeModal(backdrop.id);
    });
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      document.querySelectorAll(".modal-backdrop.open").forEach((m) => closeModal(m.id));
    }
  });

  // ----- User interactions -----
  const introTrigger = document.getElementById("intro-trigger");
  const introBtn = document.getElementById("intro-btn");
  const skipWishBtn = document.getElementById("skip-wish-btn");
  if (introTrigger) introTrigger.addEventListener("click", openIntroWishModal);
  if (introBtn) introBtn.addEventListener("click", openIntroWishModal);
  if (skipWishBtn) {
    skipWishBtn.addEventListener("click", () => {
      closeModal("wish-modal");
      startCelebration("");
    });
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (!hasStarted) {
      openIntroWishModal();
      return;
    }
    const x = e.clientX;
    const y = e.clientY;
    // Clicking upper sky launches a firework; lower area releases a lantern too!
    if (y > horizonY - 40) {
      releaseLantern(x, Math.min(y, horizonY + 12));
      playLanternChime();
    } else {
      launchFirework(x, y, Math.random() > 0.65 ? "heart" : undefined);
      if (Math.random() > 0.5) {
        releaseLantern(x + (Math.random() - 0.5) * 30, horizonY + 10);
      }
    }
  });

  document.getElementById("sound-btn").addEventListener("click", (e) => {
    soundEnabled = !soundEnabled;
    if (soundEnabled) {
      ensureAudio();
      playLanternChime();
      showWhisper("Sound on ✨");
    } else {
      showWhisper("Sound muted");
    }
    e.currentTarget.classList.toggle("active", soundEnabled);
  });

  document.getElementById("zen-btn").addEventListener("click", () => {
    document.body.classList.toggle("zen-mode");
  });

  document.getElementById("customize-btn").addEventListener("click", () => {
    openModal("customize-modal");
  });

  document.getElementById("open-wish-btn").addEventListener("click", () => {
    const titleEl = document.getElementById("wish-modal-title");
    const submitBtn = document.getElementById("wish-submit-btn");
    if (titleEl) titleEl.textContent = "Release a Wish for 2027";
    if (submitBtn) submitBtn.textContent = "Release Lantern ✨";
    openModal("wish-modal");
    setTimeout(() => document.getElementById("wish-input").focus(), 120);
  });

  document.getElementById("fireworks-btn").addEventListener("click", () => {
    ensureAudio();
    triggerFinale();
  });

  document.getElementById("letter-btn").addEventListener("click", () => {
    openModal("letter-modal");
  });

  document.getElementById("letter-fireworks-btn").addEventListener("click", () => {
    closeModal("letter-modal");
    ensureAudio();
    triggerFinale();
  });

  document.getElementById("wish-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("wish-input");
    const wish = input.value.trim();
    if (!wish) return;
    closeModal("wish-modal");
    input.value = "";
    if (!hasStarted) {
      startCelebration(wish);
      return;
    }
    ensureAudio();
    playLanternChime();
    releaseLantern(width * (0.36 + Math.random() * 0.28), horizonY - 22, wish);
    setTimeout(() => launchFirework(width * 0.5, height * 0.24, "heart"), 380);
    showWhisper(`Wish released: “${wish}”`);
  });

  document.getElementById("customize-form").addEventListener("submit", (e) => {
    e.preventDefault();
    state = {
      to: document.getElementById("input-to").value.trim() || DEFAULTS.to,
      from: document.getElementById("input-from").value.trim() || DEFAULTS.from,
      subtitle: document.getElementById("input-subtitle").value.trim() || DEFAULTS.subtitle,
      letter: document.getElementById("input-letter").value.trim() || DEFAULTS.letter,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
    applyState();
    closeModal("customize-modal");
    triggerFinale();
  });

  document.getElementById("copy-link-btn").addEventListener("click", async () => {
    const to = document.getElementById("input-to").value.trim() || DEFAULTS.to;
    const from = document.getElementById("input-from").value.trim() || DEFAULTS.from;
    const subtitle = document.getElementById("input-subtitle").value.trim() || DEFAULTS.subtitle;
    const letter = document.getElementById("input-letter").value.trim() || DEFAULTS.letter;

    const url = new URL(window.location.href);
    url.search = "";
    url.searchParams.set("to", to);
    if (from !== DEFAULTS.from) url.searchParams.set("from", from);
    if (subtitle !== DEFAULTS.subtitle) url.searchParams.set("msg", subtitle);
    if (letter !== DEFAULTS.letter) url.searchParams.set("note", letter);

    try {
      await navigator.clipboard.writeText(url.toString());
      showWhisper("Share link copied to clipboard ♥");
    } catch (_) {
      showWhisper("Save first, then copy the browser URL");
    }
  });

  // ----- Boot -----
  applyState();
  resize();
  updateCountdown();
  setInterval(updateCountdown, 1000);
  window.addEventListener("resize", resize);

  requestAnimationFrame(render);
})();
