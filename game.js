(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const mainMenu = document.getElementById("mainMenu");
  const infoPanel = document.getElementById("infoPanel");
  const infoTitle = document.getElementById("infoTitle");
  const infoBody = document.getElementById("infoBody");
  const hud = document.getElementById("hud");

  const PALETTE = {
    bgDeep: "#071915",
    bgSurface: "#0e2c24",
    emeraldMid: "#1e5948",
    emeraldBright: "#2fa884",
    amberWarm: "#f4a261",
    amberGold: "#e9c46a",
    coralWarm: "#e76f51",
    coralSoft: "#f28b70",
    metalLight: "#f6dfa4",
    metalMid: "#d4a359",
    leadDark: "#061310",
  };

  const state = {
    width: 0,
    height: 0,
    dpr: 1,
    time: 0,
    lastTime: 0,
  };

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.width = rect.width;
    state.height = rect.height;

    canvas.width = Math.round(state.width * state.dpr);
    canvas.height = Math.round(state.height * state.dpr);
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
  }

  function drawRoseRing(cx, cy, innerR, outerR, segments, rotation, colors, alpha) {
    const step = (Math.PI * 2) / segments;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotation);

    for (let i = 0; i < segments; i++) {
      const a0 = i * step;
      const a1 = a0 + step;
      const midA = (a0 + a1) * 0.5;

      // Stained-glass petal/wedge
      ctx.beginPath();
      ctx.arc(0, 0, outerR, a0, a1);
      ctx.arc(0, 0, innerR, a1, a0, true);
      ctx.closePath();

      ctx.globalAlpha = alpha;
      ctx.fillStyle = colors[i % colors.length];
      ctx.fill();

      // Lead came & warm metallic highlight
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = PALETTE.leadDark;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Inner lancet arch detail
      const tipR = outerR * 0.94;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      ctx.quadraticCurveTo(
        Math.cos(midA) * tipR,
        Math.sin(midA) * tipR,
        Math.cos(a1) * innerR,
        Math.sin(a1) * innerR
      );
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = PALETTE.metalLight;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.restore();
  }

  function renderRoseWindow() {
    const cx = state.width * 0.5;
    const cy = state.height * 0.5;
    const maxR = Math.min(state.width, state.height) * 0.46;
    const t = state.time;

    ctx.clearRect(0, 0, state.width, state.height);

    // Warm radial backlight behind the stained glass
    const glow = ctx.createRadialGradient(cx, cy, maxR * 0.05, cx, cy, maxR);
    glow.addColorStop(0, "rgba(233, 196, 106, 0.22)");
    glow.addColorStop(0.45, "rgba(47, 168, 132, 0.14)");
    glow.addColorStop(0.8, "rgba(231, 111, 81, 0.1)");
    glow.addColorStop(1, "rgba(7, 25, 21, 0.95)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, state.width, state.height);

    // Outer ring
    drawRoseRing(
      cx,
      cy,
      maxR * 0.62,
      maxR * 0.95,
      24,
      t * 0.04,
      [PALETTE.emeraldMid, PALETTE.coralWarm, PALETTE.amberWarm, PALETTE.emeraldBright],
      0.34
    );

    // Middle ring (counter-rotating)
    drawRoseRing(
      cx,
      cy,
      maxR * 0.34,
      maxR * 0.62,
      16,
      -t * 0.07,
      [PALETTE.amberGold, PALETTE.emeraldBright, PALETTE.coralSoft],
      0.42
    );

    // Inner ring
    drawRoseRing(
      cx,
      cy,
      maxR * 0.12,
      maxR * 0.34,
      12,
      t * 0.11,
      [PALETTE.coralWarm, PALETTE.amberGold, PALETTE.emeraldMid],
      0.5
    );

    // Center oculus
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, maxR * 0.12, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.amberGold;
    ctx.globalAlpha = 0.45 + Math.sin(t * 1.4) * 0.08;
    ctx.fill();
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = PALETTE.metalMid;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  function loop(timestamp) {
    if (!state.lastTime) state.lastTime = timestamp;
    const dt = Math.min((timestamp - state.lastTime) / 1000, 0.05);
    state.lastTime = timestamp;
    state.time += dt;

    renderRoseWindow();
    requestAnimationFrame(loop);
  }

  // Menu interactions
  function openInfo(title, body) {
    infoTitle.textContent = title;
    infoBody.textContent = body;
    mainMenu.classList.add("is-hidden");
    infoPanel.classList.remove("is-hidden");
    infoPanel.setAttribute("aria-hidden", "false");
  }

  function closeInfo() {
    infoPanel.classList.add("is-hidden");
    infoPanel.setAttribute("aria-hidden", "true");
    mainMenu.classList.remove("is-hidden");
  }

  document.getElementById("btnPlay").addEventListener("click", () => {
    mainMenu.classList.add("is-hidden");
    hud.classList.remove("is-hidden");
  });

  document.getElementById("btnHowTo").addEventListener("click", () => {
    openInfo(
      "How to Play",
      "Guide the bimetallic shards through the rose window. Align emerald, amber, and coral facets to resonate."
    );
  });

  document.getElementById("btnSettings").addEventListener("click", () => {
    openInfo(
      "Settings",
      "Audio and visual resonance controls will appear here. Enjoy the stained-glass rose window in full-screen."
    );
  });

  document.getElementById("btnCloseInfo").addEventListener("click", closeInfo);

  document.getElementById("btnMenu").addEventListener("click", () => {
    hud.classList.add("is-hidden");
    mainMenu.classList.remove("is-hidden");
  });

  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(resizeCanvas).observe(canvas);
  }
  window.addEventListener("resize", resizeCanvas);

  // Boot
  resizeCanvas();
  requestAnimationFrame(loop);
})();
