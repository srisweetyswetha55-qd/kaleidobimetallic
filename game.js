(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const mainMenu = document.getElementById("mainMenu");
  const infoPanel = document.getElementById("infoPanel");
  const infoTitle = document.getElementById("infoTitle");
  const infoBody = document.getElementById("infoBody");
  const hud = document.getElementById("hud");
  const btnStage = document.getElementById("btnStage");
  const alignStatus = document.getElementById("alignStatus");
  const heatStatus = document.getElementById("heatStatus");
  const heatMeterFill = document.getElementById("heatMeterFill");
  const dangerStatus = document.getElementById("dangerStatus");
  const timerStatus = document.getElementById("timerStatus");
  const moveStatus = document.getElementById("moveStatus");
  const objectiveStatus = document.getElementById("objectiveStatus");
  const btnMute = document.getElementById("btnMute");
  const settingsControls = document.getElementById("settingsControls");
  const volumeSlider = document.getElementById("volumeSlider");
  const tutorialBanner = document.getElementById("tutorialBanner");
  const resultPanel = document.getElementById("resultPanel");
  const resultCard = document.getElementById("resultCard");
  const resultTitle = document.getElementById("resultTitle");
  const resultBody = document.getElementById("resultBody");
  const resultScore = document.getElementById("resultScore");
  const pausePanel = document.getElementById("pausePanel");

  // Web Audio Synthesizer
  const SoundFX = {
    ctx: null,
    muted: false,
    volume: 0.65,
    ensure() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume();
      }
    },
    tone(freq, duration, type = "sine", gainVal = 0.2, delay = 0) {
      if (this.muted || this.volume <= 0) return;
      this.ensure();
      if (!this.ctx) return;

      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      const peak = gainVal * this.volume;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    },
    playGrab() { this.tone(320, 0.07, "triangle", 0.16); },
    playAlign() { this.tone(587.33, 0.18, "sine", 0.2); },
    playHeatWarn() { this.tone(220, 0.16, "sawtooth", 0.1); },
    playLatch() {
      this.tone(523.25, 0.22, "sine", 0.2, 0);
      this.tone(783.99, 0.28, "triangle", 0.18, 0.06);
    },
    playComplete() {
      this.tone(523.25, 0.2, "sine", 0.2, 0);
      this.tone(659.25, 0.2, "sine", 0.2, 0.1);
      this.tone(783.99, 0.35, "triangle", 0.22, 0.2);
    },
    playFail() {
      this.tone(246.94, 0.25, "sawtooth", 0.16, 0);
      this.tone(174.61, 0.4, "sawtooth", 0.16, 0.15);
    },
  };

  const PALETTE = {
    leadDark: "#061310",
    metalLight: "#f6dfa4",
    metalMid: "#d4a359",
    metalDark: "#8c6229",
    // Varied Greens
    greenDeep: "#134234",
    greenEmerald: "#1e5948",
    greenJade: "#2fa884",
    greenSage: "#52b788",
    // Varied Golds
    goldPale: "#f3d98b",
    goldWarm: "#e9c46a",
    goldBurnished: "#d4a359",
    // Varied Oranges
    orangeAmber: "#f4a261",
    orangeTangerine: "#e76f51",
    orangeCopper: "#c85a32",
  };

  const STAGES = [
    {
      name: "Level 1: Tutorial",
      isTutorial: true,
      jointCount: 2,
      alignTol: 0.14,
      radiusTol: 0.09,
      rings: [
        { inner: 0.62, outer: 0.90, count: 12, speed: 0.015, shape: "lancet", colors: [PALETTE.greenEmerald, PALETTE.goldWarm] },
        { inner: 0.26, outer: 0.58, count: 8, speed: -0.02, shape: "wedge", colors: [PALETTE.greenJade, PALETTE.orangeAmber] },
      ],
      oculusColor: PALETTE.goldWarm,
      glowColors: ["rgba(233, 196, 106, 0.22)", "rgba(47, 168, 132, 0.14)", "rgba(231, 111, 81, 0.08)"],
    },
    {
      name: "Level 2: Split-Lane Mandala",
      isTutorial: false,
      splitLanes: true,
      pressureMode: true,
      heatRate: 1.35,
      jointCount: 4,
      alignTol: 0.065,
      radiusTol: 0.045,
      rings: [
        { inner: 0.68, outer: 0.94, count: 32, speed: -0.045, shape: "diamond", colors: [PALETTE.goldWarm, PALETTE.orangeAmber, PALETTE.greenSage, PALETTE.orangeCopper] },
        { inner: 0.40, outer: 0.66, count: 20, speed: 0.07, shape: "lancet", colors: [PALETTE.orangeTangerine, PALETTE.goldPale, PALETTE.greenEmerald] },
        { inner: 0.16, outer: 0.38, count: 10, speed: -0.1, shape: "diamond", colors: [PALETTE.greenJade, PALETTE.goldWarm, PALETTE.orangeAmber] },
      ],
      oculusColor: PALETTE.orangeAmber,
      glowColors: ["rgba(244, 162, 97, 0.28)", "rgba(233, 196, 106, 0.18)", "rgba(30, 89, 72, 0.12)"],
    },
    {
      name: "Stage 3: Copper Rosette",
      isTutorial: false,
      jointCount: 4,
      alignTol: 0.09,
      radiusTol: 0.06,
      rings: [
        { inner: 0.64, outer: 0.94, count: 18, speed: 0.04, shape: "wedge", colors: [PALETTE.orangeCopper, PALETTE.greenDeep, PALETTE.goldBurnished, PALETTE.orangeTangerine] },
        { inner: 0.36, outer: 0.62, count: 24, speed: -0.055, shape: "lancet", colors: [PALETTE.greenSage, PALETTE.orangeAmber, PALETTE.goldPale] },
        { inner: 0.14, outer: 0.34, count: 16, speed: 0.1, shape: "diamond", colors: [PALETTE.goldWarm, PALETTE.orangeTangerine, PALETTE.greenJade] },
      ],
      oculusColor: PALETTE.orangeTangerine,
      glowColors: ["rgba(231, 111, 81, 0.26)", "rgba(212, 163, 89, 0.16)", "rgba(19, 66, 52, 0.15)"],
    },
  ];

  const state = {
    width: 0,
    height: 0,
    dpr: 1,
    time: 0,
    lastTime: 0,
    stageIndex: 0,
    isPlaying: false,
    isPaused: false,
    isFailed: false,
    isComplete: false,
    warnCooldown: 0,
    danger: 0,
    timeLeft: 120,
    moves: 0,
    stageFade: 1,
    draggingJoint: -1,
    joints: [],
    particles: [],
    beam: {
      angle: 0,
      angularVel: 0,
      crystalOffset: 0,
      instability: 0,
    },
    thermal: {
      temp: 28,
      ambient: 25,
      warning: 60,
      threshold: 75,
      max: 100,
      latchTriggered: false,
      triggerFlash: 0,
    },
  };

  const JOINT_COUNT = 4;
  const ALIGN_TOLERANCE = 0.09; // radians
  const RADIUS_TOLERANCE = 0.06;

  function initNetwork() {
    const stage = STAGES[state.stageIndex];
    const count = stage.jointCount;
    state.danger = 0;
    state.isFailed = false;
    state.isComplete = false;
    state.moves = 0;
    state.stageFade = 1;
    state.timeLeft = stage.isTutorial ? 120 : state.stageIndex === 1 ? 75 : 65;
    state.thermal.temp = state.thermal.ambient;
    state.thermal.latchTriggered = false;
    if (btnStage) {
      btnStage.textContent = `Level ${state.stageIndex + 1} / ${STAGES.length}: ${stage.name.replace(/^Stage \d+:\s*|^Level \d+:\s*/i, "")}`;
    }
    if (moveStatus) moveStatus.textContent = "Moves: 0";
    const splitAngles = [Math.PI - 0.45, Math.PI + 0.45, -0.45, 0.45];
    state.joints = Array.from({ length: count }, (_, i) => {
      const targetAngle = stage.splitLanes
        ? splitAngles[i % splitAngles.length]
        : (i * Math.PI * 2) / count + Math.PI / 4;
      const offset = (i % 2 === 0 ? 1 : -1) * (0.35 + i * 0.1);
      const startRadius = 0.52 + (i % 2) * 0.14;
      return {
        angle: targetAngle + offset,
        desiredAngle: targetAngle + offset,
        targetAngle,
        pivotRadiusRatio: 0.24,
        jointRadiusRatio: startRadius,
        desiredRadiusRatio: startRadius,
        targetRadiusRatio: 0.62,
        bend: 0,
        desiredBend: 0,
        aligned: false,
        latchActive: false,
        latchPulse: 0,
      };
    });
    updateAlignmentStatus();
    updateTutorialBanner();
  }

  function spawnSparks(x, y, color, count = 12) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 45 + Math.random() * 90;
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 1,
        color,
      });
    }
  }

  function updateParticles(dt) {
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= dt * 1.6;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
  }

  function normalizeAngleDiff(a, b) {
    let d = (a - b) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  function updateAlignmentStatus() {
    const stage = STAGES[state.stageIndex];
    let alignedCount = 0;
    for (const j of state.joints) {
      const wasAligned = j.aligned;
      const angleOk = Math.abs(normalizeAngleDiff(j.angle, j.targetAngle)) <= stage.alignTol;
      const radiusOk = Math.abs(j.jointRadiusRatio - j.targetRadiusRatio) <= stage.radiusTol;
      j.aligned = angleOk && radiusOk;
      if (j.aligned && !wasAligned) SoundFX.playAlign();
      if (j.aligned) alignedCount++;
    }
    if (alignStatus) {
      alignStatus.textContent = `Aligned: ${alignedCount} / ${state.joints.length}`;
    }
  }

  function updateTutorialBanner() {
    if (!tutorialBanner) return;
    const stage = STAGES[state.stageIndex];
    if (!state.isPlaying || !stage.isTutorial) {
      tutorialBanner.classList.add("is-hidden");
      return;
    }
    tutorialBanner.classList.remove("is-hidden");

    const alignedCount = state.joints.filter((j) => j.aligned).length;
    const anyLatched = state.joints.some((j) => j.latchActive);

    if (anyLatched) {
      tutorialBanner.textContent = "Tutorial Complete! You've aligned the shards and latched the circuit.";
    } else if (alignedCount === state.joints.length) {
      tutorialBanner.textContent = "Great! Now flex a joint (drag or scroll) to build heat (75°) and trigger the outer latches.";
    } else if (alignedCount > 0) {
      tutorialBanner.textContent = "Nice! Align the remaining shard to level the tilting beam and steady the crystal.";
    } else {
      tutorialBanner.textContent = "Drag a golden joint into its glowing target ring to align the shard.";
    }
  }

  function updateNetwork(dt) {
    if (!state.isPlaying || state.isPaused) return;
    const smooth = 1 - Math.exp(-18 * dt);
    for (const j of state.joints) {
      const diff = normalizeAngleDiff(j.desiredAngle, j.angle);
      j.angle += diff * smooth;
      j.jointRadiusRatio += (j.desiredRadiusRatio - j.jointRadiusRatio) * smooth;
      j.bend += (j.desiredBend - j.bend) * smooth;
      // Gentle spring-back on bend when not actively bent
      j.desiredBend *= Math.exp(-3.5 * dt);
    }
    updateAlignmentStatus();
    enforceGameRules(dt);
    updateBeam(dt);
    updateThermal(dt);
    updateDanger(dt);
    updateTimer(dt);
    updateParticles(dt);
    updateTutorialBanner();
  }

  function enforceGameRules(dt) {
    // 1. Stage boundaries & pivot clearance
    const minRadius = 0.32; // Clears pivot hub (0.24) + oculus (0.13)
    const maxRadius = 0.86; // Stays inside decorative outer border (0.94)
    for (const j of state.joints) {
      j.desiredRadiusRatio = Math.max(minRadius, Math.min(maxRadius, j.desiredRadiusRatio));
      j.jointRadiusRatio = Math.max(minRadius, Math.min(maxRadius, j.jointRadiusRatio));
    }

    // 2. Shard-to-shard collision separation (normalized space)
    const minSep = 0.13;
    for (let i = 0; i < state.joints.length; i++) {
      for (let k = i + 1; k < state.joints.length; k++) {
        const a = state.joints[i];
        const b = state.joints[k];
        const ax = Math.cos(a.angle) * a.jointRadiusRatio;
        const ay = Math.sin(a.angle) * a.jointRadiusRatio;
        const bx = Math.cos(b.angle) * b.jointRadiusRatio;
        const by = Math.sin(b.angle) * b.jointRadiusRatio;
        const dx = bx - ax;
        const dy = by - ay;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.0001 && dist < minSep) {
          const push = (minSep - dist) * 0.5;
          const nx = dx / dist;
          const ny = dy / dist;
          a.desiredAngle = Math.atan2(ay - ny * push, ax - nx * push);
          b.desiredAngle = Math.atan2(by + ny * push, bx + nx * push);
        }
      }
    }

    // 3. Crystal safety rule: extreme beam tilt / crystal slip adds danger
    if (Math.abs(state.beam.crystalOffset) > 0.68 || state.beam.instability > 0.9) {
      state.danger = Math.min(100, state.danger + 10 * dt);
    }
  }

  function updateTimer(dt) {
    if (!state.isPlaying || state.isFailed) return;
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    if (timerStatus) {
      timerStatus.textContent = `Time: ${Math.ceil(state.timeLeft)}s`;
    }
    if (state.timeLeft <= 0 && !state.isFailed) {
      state.isFailed = true;
      state.isPlaying = false;
      state.draggingJoint = -1;
      SoundFX.playFail();
      showResult(
        false,
        "Time Expired",
        "The countdown reached zero before all circuit latches were activated."
      );
    }
  }

  function updateDanger(dt) {
    const misaligned = state.joints.filter((j) => !j.aligned).length;
    const stage = STAGES[state.stageIndex];
    const rate = stage.isTutorial ? 3.8 : 7.0;

    if (misaligned > 0) {
      state.danger = Math.min(100, state.danger + misaligned * rate * dt);
    } else {
      state.danger = Math.max(0, state.danger - 14 * dt);
    }

    if (dangerStatus) {
      const pct = Math.round(state.danger);
      dangerStatus.textContent = pct >= 60 ? `Danger: ${pct}% [CRITICAL]` : `Danger: ${pct}%`;
    }

    if (state.danger >= 100 && !state.isFailed) {
      state.isFailed = true;
      state.isPlaying = false;
      state.draggingJoint = -1;
      SoundFX.playFail();
      showResult(
        false,
        "Symmetry Fractured",
        "Misaligned symmetry axes were ignored too long, shattering the crystal payload."
      );
    }
  }

  function updateThermal(dt) {
    const th = state.thermal;
    const stage = STAGES[state.stageIndex];
    const rate = stage.heatRate || 1;
    // Heat rises with instability & active bending, cools toward ambient when balanced
    let bendLoad = 0;
    for (const j of state.joints) {
      bendLoad += Math.abs(j.bend);
    }
    const heatGen = (state.beam.instability * 22 + bendLoad * 4.5) * rate;
    const cooling = (th.temp - th.ambient) * 0.28;
    th.temp = Math.max(th.ambient, Math.min(th.max, th.temp + (heatGen - cooling) * dt));

    // Accurate trigger detection with hysteresis
    if (!th.latchTriggered && th.temp >= th.threshold) {
      th.latchTriggered = true;
      th.triggerFlash = 1;
    } else if (th.latchTriggered && th.temp < th.threshold - 10) {
      th.latchTriggered = false;
    }

    if (th.triggerFlash > 0) {
      th.triggerFlash = Math.max(0, th.triggerFlash - dt * 1.8);
    }

    if (heatStatus) {
      const tag = th.latchTriggered ? " [LATCHED]" : th.temp >= th.warning ? " [WARN]" : "";
      heatStatus.textContent = `Heat: ${Math.round(th.temp)}° / ${th.threshold}°${tag}`;
    }
    if (heatMeterFill) {
      const pct = Math.max(0, Math.min(100, (th.temp / th.max) * 100));
      heatMeterFill.style.width = `${pct}%`;
      heatMeterFill.style.backgroundColor = th.latchTriggered
        ? PALETTE.orangeTangerine
        : th.temp >= th.warning
        ? PALETTE.orangeAmber
        : PALETTE.greenJade;
    }

    // Heat warning sound cooldown
    if (state.warnCooldown > 0) state.warnCooldown -= dt;
    if (th.temp >= th.warning && !th.latchTriggered && state.warnCooldown <= 0) {
      SoundFX.playHeatWarn();
      state.warnCooldown = 2.2;
    }

    // Update circuit latch targets (require BOTH alignment and heat threshold)
    let latchedCount = 0;
    for (const j of state.joints) {
      const shouldActivate = j.aligned && th.latchTriggered;
      if (shouldActivate && !j.latchActive) {
        j.latchPulse = 1;
        SoundFX.playLatch();
        const cx = state.width * 0.5;
        const cy = state.height * 0.5;
        const maxR = Math.min(state.width, state.height) * 0.46;
        spawnSparks(
          cx + Math.cos(j.targetAngle) * maxR * 0.86,
          cy + Math.sin(j.targetAngle) * maxR * 0.86,
          PALETTE.goldPale,
          14
        );
      }
      j.latchActive = shouldActivate;
      if (j.latchActive) latchedCount++;
      if (j.latchPulse > 0) {
        j.latchPulse = Math.max(0, j.latchPulse - dt * 1.6);
      }
    }
    if (latchedCount === state.joints.length && state.joints.length > 0 && !state.isComplete) {
      state.isComplete = true;
      state.isPlaying = false;
      state.draggingJoint = -1;
      SoundFX.playComplete();
      showResult(
        true,
        "Circuit Resonant!",
        "All symmetry shards aligned and circuit latches activated."
      );
    }
    if (objectiveStatus) {
      objectiveStatus.textContent =
        latchedCount === state.joints.length
          ? `Objective: Complete! (${latchedCount}/${state.joints.length})`
          : `Objective: Align & Latch (${latchedCount}/${state.joints.length})`;
    }
  }

  function updateBeam(dt) {
    const stage = STAGES[state.stageIndex];
    let torque = stage.pressureMode ? Math.sin(state.time * 1.9) * 0.14 : 0;
    for (const j of state.joints) {
      const angleErr = normalizeAngleDiff(j.angle, j.targetAngle);
      const radErr = j.jointRadiusRatio - j.targetRadiusRatio;
      torque += angleErr * 0.35 + radErr * 0.6;
    }
    const targetAngle = Math.max(-0.42, Math.min(0.42, torque * 0.35));
    const accel = (targetAngle - state.beam.angle) * 28 - state.beam.angularVel * 6;
    state.beam.angularVel += accel * dt;
    state.beam.angle += state.beam.angularVel * dt;

    // Crystal slides gently with tilt
    const targetOffset = Math.max(-0.75, Math.min(0.75, Math.sin(state.beam.angle) * 1.8));
    state.beam.crystalOffset += (targetOffset - state.beam.crystalOffset) * (1 - Math.exp(-8 * dt));

    // Instability metric (0 = balanced, 1 = high instability)
    const tiltRatio = Math.min(1, Math.abs(state.beam.angle) / 0.32);
    const velRatio = Math.min(1, Math.abs(state.beam.angularVel) / 1.2);
    state.beam.instability = Math.max(tiltRatio, velRatio * 0.8);
  }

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

  function drawGlassPiece(innerR, outerR, a0, a1, shape) {
    const midA = (a0 + a1) * 0.5;
    const midR = (innerR + outerR) * 0.5;

    ctx.beginPath();
    if (shape === "diamond") {
      ctx.moveTo(Math.cos(midA) * outerR, Math.sin(midA) * outerR);
      ctx.lineTo(Math.cos(a1) * midR, Math.sin(a1) * midR);
      ctx.lineTo(Math.cos(midA) * innerR, Math.sin(midA) * innerR);
      ctx.lineTo(Math.cos(a0) * midR, Math.sin(a0) * midR);
      ctx.closePath();
    } else if (shape === "lancet") {
      ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      ctx.quadraticCurveTo(
        Math.cos(a0) * midR,
        Math.sin(a0) * midR,
        Math.cos(midA) * outerR,
        Math.sin(midA) * outerR
      );
      ctx.quadraticCurveTo(
        Math.cos(a1) * midR,
        Math.sin(a1) * midR,
        Math.cos(a1) * innerR,
        Math.sin(a1) * innerR
      );
      ctx.arc(0, 0, innerR, a1, a0, true);
      ctx.closePath();
    } else {
      ctx.arc(0, 0, outerR, a0, a1);
      ctx.arc(0, 0, innerR, a1, a0, true);
      ctx.closePath();
    }
  }

  function drawRoseRing(cx, cy, innerR, outerR, ring, rotation) {
    const step = (Math.PI * 2) / ring.count;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotation);

    for (let i = 0; i < ring.count; i++) {
      const a0 = i * step;
      const a1 = a0 + step;
      const color = ring.colors[i % ring.colors.length];

      drawGlassPiece(innerR, outerR, a0, a1, ring.shape);

      // Subtle glass fill
      ctx.globalAlpha = 0.52;
      ctx.fillStyle = color;
      ctx.fill();

      // Lead came border
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = PALETTE.leadDark;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Subtle inner metallic bevel
      ctx.globalAlpha = 0.25;
      ctx.strokeStyle = PALETTE.metalLight;
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawDecorativeBorder(cx, cy, maxR, t) {
    ctx.save();
    ctx.translate(cx, cy);

    // Outer burnished gold frame
    ctx.beginPath();
    ctx.arc(0, 0, maxR * 0.97, 0, Math.PI * 2);
    ctx.strokeStyle = PALETTE.metalMid;
    ctx.lineWidth = 4;
    ctx.globalAlpha = 0.85;
    ctx.stroke();

    // Inner hairline highlight
    ctx.beginPath();
    ctx.arc(0, 0, maxR * 0.945, 0, Math.PI * 2);
    ctx.strokeStyle = PALETTE.metalLight;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.45;
    ctx.stroke();

    // Decorative metallic rivets around the perimeter
    const rivetCount = 36;
    const rivetR = maxR * 0.97;
    ctx.fillStyle = PALETTE.metalLight;
    ctx.globalAlpha = 0.75;
    for (let i = 0; i < rivetCount; i++) {
      const a = (i * Math.PI * 2) / rivetCount + t * 0.01;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * rivetR, Math.sin(a) * rivetR, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function renderRoseWindow() {
    const cx = state.width * 0.5;
    const cy = state.height * 0.5;
    const maxR = Math.min(state.width, state.height) * 0.46;
    const t = state.time;
    const stage = STAGES[state.stageIndex];

    ctx.clearRect(0, 0, state.width, state.height);

    // Subtle radial backlight
    const glow = ctx.createRadialGradient(cx, cy, maxR * 0.04, cx, cy, maxR * 1.15);
    glow.addColorStop(0, stage.glowColors[0]);
    glow.addColorStop(0.5, stage.glowColors[1]);
    glow.addColorStop(0.85, stage.glowColors[2]);
    glow.addColorStop(1, "rgba(6, 19, 16, 0.96)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, state.width, state.height);

    // Draw geometric glass rings
    for (const ring of stage.rings) {
      drawRoseRing(
        cx,
        cy,
        maxR * ring.inner,
        maxR * ring.outer,
        ring,
        t * ring.speed
      );
    }

    // Subtle sweeping stained-glass light ray
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const sweepAngle = t * 0.22;
    const sx = cx + Math.cos(sweepAngle) * maxR * 0.45;
    const sy = cy + Math.sin(sweepAngle) * maxR * 0.45;
    const sweepGrad = ctx.createRadialGradient(sx, sy, 0, sx, sy, maxR * 0.75);
    sweepGrad.addColorStop(0, "rgba(246, 223, 164, 0.14)");
    sweepGrad.addColorStop(0.5, "rgba(244, 162, 97, 0.05)");
    sweepGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = sweepGrad;
    ctx.fillRect(0, 0, state.width, state.height);
    ctx.restore();

    // Decorative outer border
    drawDecorativeBorder(cx, cy, maxR, t);

    // Center oculus with subtle pulsing light
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, maxR * 0.13, 0, Math.PI * 2);
    ctx.fillStyle = stage.oculusColor;
    ctx.globalAlpha = 0.5 + Math.sin(t * 1.5) * 0.08;
    ctx.fill();
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = PALETTE.metalMid;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    if (state.isPlaying) {
      renderDangerOverlay(cx, cy, maxR);
      renderSplitLanes(cx, cy, maxR);
      renderActivationZones(cx, cy, maxR);
      renderCircuitLatches(cx, cy, maxR);
      renderBimetallicNetwork(cx, cy, maxR);
      renderTiltingBeam(cx, cy, maxR);
      renderParticles();
    }

    // Smooth stage transition fade-in
    if (state.stageFade > 0.005) {
      ctx.save();
      ctx.fillStyle = "#071915";
      ctx.globalAlpha = state.stageFade;
      ctx.fillRect(0, 0, state.width, state.height);
      ctx.restore();
    }
  }

  function renderParticles() {
    for (const p of state.particles) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.2 * p.life, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fill();
      ctx.restore();
    }
  }

  function renderDangerOverlay(cx, cy, maxR) {
    if (state.danger < 15) return;
    const intensity = (state.danger - 15) / 85;
    const pulse = 0.65 + Math.sin(state.time * (4 + intensity * 8)) * 0.35;

    ctx.save();
    const grad = ctx.createRadialGradient(cx, cy, maxR * 0.55, cx, cy, maxR * 1.25);
    grad.addColorStop(0, "rgba(231, 111, 81, 0)");
    grad.addColorStop(1, `rgba(231, 111, 81, ${(intensity * 0.42 * pulse).toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, state.width, state.height);
    ctx.restore();
  }

  function renderSplitLanes(cx, cy, maxR) {
    const stage = STAGES[state.stageIndex];
    if (!stage.splitLanes) return;

    ctx.save();
    ctx.translate(cx, cy);
    // Center metallic divider separating left and right lanes
    ctx.beginPath();
    ctx.moveTo(0, -maxR * 0.9);
    ctx.lineTo(0, maxR * 0.9);
    ctx.strokeStyle = PALETTE.metalMid;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function renderCircuitLatches(cx, cy, maxR) {
    const heatReady = state.thermal.latchTriggered;
    for (const j of state.joints) {
      const sx = cx + Math.cos(j.targetAngle) * maxR * j.targetRadiusRatio;
      const sy = cy + Math.sin(j.targetAngle) * maxR * j.targetRadiusRatio;
      const lx = cx + Math.cos(j.targetAngle) * maxR * 0.86;
      const ly = cy + Math.sin(j.targetAngle) * maxR * 0.86;

      ctx.save();

      // Energy conduit from target socket to latch target
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(lx, ly);
      if (j.latchActive) {
        ctx.strokeStyle = PALETTE.greenJade;
        ctx.lineWidth = 3.5;
        ctx.globalAlpha = 0.95;
      } else {
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = j.aligned || heatReady ? PALETTE.goldPale : PALETTE.metalDark;
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = 0.45;
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Expanding activation pulse
      if (j.latchPulse > 0) {
        ctx.beginPath();
        ctx.arc(lx, ly, 14 + (1 - j.latchPulse) * 26, 0, Math.PI * 2);
        ctx.strokeStyle = PALETTE.goldPale;
        ctx.globalAlpha = j.latchPulse * 0.85;
        ctx.lineWidth = 3 * j.latchPulse;
        ctx.stroke();
      }

      // Latch target diamond housing
      ctx.translate(lx, ly);
      ctx.rotate(j.targetAngle);
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(0, 9);
      ctx.lineTo(-11, 0);
      ctx.lineTo(0, -9);
      ctx.closePath();

      ctx.fillStyle = j.latchActive
        ? PALETTE.greenJade
        : j.aligned || heatReady
        ? PALETTE.orangeAmber
        : PALETTE.leadDark;
      ctx.globalAlpha = j.latchActive ? 0.95 : 0.75;
      ctx.fill();

      ctx.strokeStyle = j.latchActive ? PALETTE.metalLight : PALETTE.metalMid;
      ctx.lineWidth = j.latchActive ? 2.5 : 1.5;
      ctx.globalAlpha = 1;
      ctx.stroke();

      ctx.restore();
    }
  }

  function renderActivationZones(cx, cy, maxR) {
    const th = state.thermal;
    const ratio = th.temp / th.max;
    const isWarn = th.temp >= th.warning;
    const color = th.latchTriggered
      ? PALETTE.orangeTangerine
      : isWarn
      ? PALETTE.orangeAmber
      : PALETTE.greenJade;

    ctx.save();
    ctx.translate(cx, cy);

    // Thermal activation arc around the circuit perimeter
    const zoneR = maxR * 0.86;
    ctx.beginPath();
    ctx.arc(0, 0, zoneR, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * ratio);
    ctx.strokeStyle = color;
    ctx.globalAlpha = th.latchTriggered ? 0.85 : isWarn ? 0.65 : 0.35;
    ctx.lineWidth = th.latchTriggered ? 6 : 4;
    ctx.stroke();

    // Latch trigger flash pulse
    if (th.triggerFlash > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, zoneR, 0, Math.PI * 2);
      ctx.strokeStyle = PALETTE.orangeTangerine;
      ctx.globalAlpha = th.triggerFlash * 0.7;
      ctx.lineWidth = 10 * th.triggerFlash;
      ctx.stroke();
    }

    ctx.restore();
  }

  function renderTiltingBeam(cx, cy, maxR) {
    const bx = cx;
    const by = cy + maxR * 0.72;
    const halfLen = Math.min(150, maxR * 0.42);
    const instab = state.beam.instability;
    const isBalanced = instab < 0.15;

    ctx.save();
    ctx.translate(bx, by);

    // Balance arc guide beneath fulcrum
    ctx.beginPath();
    ctx.arc(0, 0, 26, Math.PI * 1.15, Math.PI * 1.85);
    ctx.strokeStyle = isBalanced ? PALETTE.greenJade : PALETTE.orangeTangerine;
    ctx.globalAlpha = 0.45 + instab * 0.4;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Tilting beam
    ctx.save();
    ctx.rotate(state.beam.angle);

    // Beam body (bimetallic bar)
    ctx.beginPath();
    ctx.moveTo(-halfLen, 0);
    ctx.lineTo(halfLen, 0);
    ctx.strokeStyle = instab > 0.55 ? PALETTE.orangeTangerine : PALETTE.metalMid;
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.globalAlpha = 0.95;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-halfLen + 4, -1.5);
    ctx.lineTo(halfLen - 4, -1.5);
    ctx.strokeStyle = PALETTE.metalLight;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Fragile crystal payload
    const cxPos = state.beam.crystalOffset * (halfLen * 0.55);
    const jitter = instab > 0.4 ? Math.sin(state.time * 38) * instab * 2.5 : 0;
    ctx.save();
    ctx.translate(cxPos + jitter, -18);

    // Instability aura
    if (instab > 0.25) {
      ctx.beginPath();
      ctx.arc(0, 0, 18 + Math.sin(state.time * 12) * 3, 0, Math.PI * 2);
      ctx.strokeStyle = PALETTE.orangeTangerine;
      ctx.globalAlpha = instab * 0.65;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }

    // Crystal facet diamond
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(11, 0);
    ctx.lineTo(0, 12);
    ctx.lineTo(-11, 0);
    ctx.closePath();
    ctx.fillStyle = isBalanced ? PALETTE.greenJade : instab > 0.55 ? PALETTE.orangeTangerine : PALETTE.goldPale;
    ctx.globalAlpha = 0.9;
    ctx.fill();
    ctx.strokeStyle = PALETTE.metalLight;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.restore();
    ctx.restore();

    // Fulcrum pivot hub
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.leadDark;
    ctx.globalAlpha = 1;
    ctx.fill();
    ctx.strokeStyle = isBalanced ? PALETTE.greenJade : PALETTE.metalLight;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.restore();
  }

  function renderBimetallicNetwork(cx, cy, maxR) {
    // 1. Clearly visible alignment guides
    for (const j of state.joints) {
      const tx = cx + Math.cos(j.targetAngle) * maxR * j.targetRadiusRatio;
      const ty = cy + Math.sin(j.targetAngle) * maxR * j.targetRadiusRatio;
      const px = cx + Math.cos(j.targetAngle) * maxR * j.pivotRadiusRatio;
      const py = cy + Math.sin(j.targetAngle) * maxR * j.pivotRadiusRatio;

      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(tx, ty);
      ctx.strokeStyle = j.aligned ? PALETTE.greenJade : PALETTE.goldPale;
      ctx.globalAlpha = j.aligned ? 0.85 : 0.45;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);

      // Target socket ring
      ctx.beginPath();
      ctx.arc(tx, ty, 15, 0, Math.PI * 2);
      ctx.strokeStyle = j.aligned ? PALETTE.greenJade : PALETTE.goldPale;
      ctx.globalAlpha = j.aligned ? 0.95 : 0.55;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // 2. Connected bimetallic segments between adjacent joints
    ctx.save();
    for (let i = 0; i < state.joints.length; i++) {
      const a = state.joints[i];
      const b = state.joints[(i + 1) % state.joints.length];
      const ax = cx + Math.cos(a.angle) * maxR * a.jointRadiusRatio;
      const ay = cy + Math.sin(a.angle) * maxR * a.jointRadiusRatio;
      const bx = cx + Math.cos(b.angle) * maxR * b.jointRadiusRatio;
      const by = cy + Math.sin(b.angle) * maxR * b.jointRadiusRatio;

      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.strokeStyle = PALETTE.metalMid;
      ctx.lineWidth = 4;
      ctx.globalAlpha = 0.85;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.strokeStyle = PALETTE.metalLight;
      ctx.lineWidth = 1.2;
      ctx.globalAlpha = 0.7;
      ctx.stroke();
    }
    ctx.restore();

    // 3. Pivot points, bimetallic arms, and interactive joints
    for (let i = 0; i < state.joints.length; i++) {
      const j = state.joints[i];
      const px = cx + Math.cos(j.angle) * maxR * j.pivotRadiusRatio;
      const py = cy + Math.sin(j.angle) * maxR * j.pivotRadiusRatio;
      const jx = cx + Math.cos(j.angle) * maxR * j.jointRadiusRatio;
      const jy = cy + Math.sin(j.angle) * maxR * j.jointRadiusRatio;

      // Bimetallic arm (warm gold + copper) with smooth bend
      const midX = (px + jx) * 0.5 - Math.sin(j.angle) * j.bend * 34;
      const midY = (py + jy) * 0.5 + Math.cos(j.angle) * j.bend * 34;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.quadraticCurveTo(midX, midY, jx, jy);
      ctx.strokeStyle = PALETTE.orangeCopper;
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.quadraticCurveTo(midX, midY, jx, jy);
      ctx.strokeStyle = PALETTE.goldWarm;
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.restore();

      // Pivot hub
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, 7, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.leadDark;
      ctx.fill();
      ctx.strokeStyle = PALETTE.metalMid;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();

      // Interactive joint handle
      const isDragging = state.draggingJoint === i;
      ctx.save();
      ctx.beginPath();
      ctx.arc(jx, jy, isDragging ? 13 : 11, 0, Math.PI * 2);
      ctx.fillStyle = j.aligned ? PALETTE.greenJade : PALETTE.orangeAmber;
      ctx.fill();
      ctx.strokeStyle = PALETTE.metalLight;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }
  }

  function loop(timestamp) {
    if (!state.lastTime) state.lastTime = timestamp;
    const dt = Math.min((timestamp - state.lastTime) / 1000, 0.05);
    state.lastTime = timestamp;
    state.time += dt;
    if (state.stageFade > 0) {
      state.stageFade = Math.max(0, state.stageFade - dt * 2.4);
    }

    updateNetwork(dt);
    renderRoseWindow();
    requestAnimationFrame(loop);
  }

  // Menu & Stage interactions
  function openInfo(title, body, showSettings = false) {
    infoTitle.textContent = title;
    infoBody.textContent = body;
    if (settingsControls) {
      settingsControls.classList.toggle("is-hidden", !showSettings);
    }
    mainMenu.classList.add("is-hidden");
    infoPanel.classList.remove("is-hidden");
    infoPanel.setAttribute("aria-hidden", "false");
  }

  function closeInfo() {
    infoPanel.classList.add("is-hidden");
    infoPanel.setAttribute("aria-hidden", "true");
    mainMenu.classList.remove("is-hidden");
  }

  function showResult(isVictory, title, body) {
    hud.classList.add("is-hidden");
    tutorialBanner.classList.add("is-hidden");
    const timeBonus = Math.round(state.timeLeft * 12);
    const movePenalty = state.moves * 15;
    const score = isVictory ? Math.max(100, 500 + timeBonus - movePenalty) : 0;
    const stars = !isVictory ? "" : score >= 1100 ? " ★★★" : score >= 750 ? " ★★☆" : " ★☆☆";

    resultTitle.textContent = title + stars;
    resultBody.textContent = body;
    resultScore.textContent = `Final Score: ${score}`;
    resultCard.classList.toggle("result-victory", isVictory);
    resultCard.classList.toggle("result-failure", !isVictory);
    resultPanel.classList.remove("is-hidden");
    resultPanel.setAttribute("aria-hidden", "false");
  }

  document.getElementById("btnRestart").addEventListener("click", () => {
    resultPanel.classList.add("is-hidden");
    resultPanel.setAttribute("aria-hidden", "true");
    state.isPlaying = true;
    initNetwork();
    hud.classList.remove("is-hidden");
  });

  document.getElementById("btnResultMenu").addEventListener("click", () => {
    resultPanel.classList.add("is-hidden");
    resultPanel.setAttribute("aria-hidden", "true");
    state.isPlaying = false;
    mainMenu.classList.remove("is-hidden");
  });

  document.getElementById("btnPlay").addEventListener("click", () => {
    state.isPlaying = true;
    initNetwork();
    mainMenu.classList.add("is-hidden");
    hud.classList.remove("is-hidden");
  });

  document.getElementById("btnHowTo").addEventListener("click", () => {
    openInfo(
      "How to Play",
      "Guide the bimetallic shards through the rose window. Cycle stages in the HUD to explore different geometric stained-glass patterns."
    );
  });

  document.getElementById("btnSettings").addEventListener("click", () => {
    openInfo(
      "Settings",
      "Adjust master audio volume below. You can also mute/unmute anytime from the HUD.",
      true
    );
  });

  if (btnMute) {
    btnMute.addEventListener("click", () => {
      SoundFX.muted = !SoundFX.muted;
      btnMute.textContent = SoundFX.muted ? "Sound: Muted" : "Sound: On";
    });
  }

  if (volumeSlider) {
    volumeSlider.addEventListener("input", (e) => {
      SoundFX.volume = Number(e.target.value) / 100;
    });
  }

  document.getElementById("btnCloseInfo").addEventListener("click", closeInfo);

  function togglePause(forcePause) {
    if (!state.isPlaying || state.isFailed || state.isComplete) return;
    state.isPaused = typeof forcePause === "boolean" ? forcePause : !state.isPaused;
    state.draggingJoint = -1;
    pausePanel.classList.toggle("is-hidden", !state.isPaused);
    pausePanel.setAttribute("aria-hidden", String(!state.isPaused));
  }

  document.getElementById("btnPause").addEventListener("click", () => {
    togglePause(true);
  });

  document.getElementById("btnResume").addEventListener("click", () => {
    togglePause(false);
  });

  document.getElementById("btnPauseRestart").addEventListener("click", () => {
    togglePause(false);
    initNetwork();
  });

  document.getElementById("btnPauseMenu").addEventListener("click", () => {
    state.isPaused = false;
    state.isPlaying = false;
    state.draggingJoint = -1;
    pausePanel.classList.add("is-hidden");
    pausePanel.setAttribute("aria-hidden", "true");
    hud.classList.add("is-hidden");
    tutorialBanner.classList.add("is-hidden");
    mainMenu.classList.remove("is-hidden");
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && state.isPlaying) {
      togglePause();
    }
  });

  btnStage.addEventListener("click", () => {
    state.stageIndex = (state.stageIndex + 1) % STAGES.length;
    btnStage.textContent = STAGES[state.stageIndex].name;
    initNetwork();
  });

  // Interactive joint dragging
  function getPointerPos(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (!state.isPlaying) return;
    const pos = getPointerPos(e);
    const cx = state.width * 0.5;
    const cy = state.height * 0.5;
    const maxR = Math.min(state.width, state.height) * 0.46;

    for (let i = 0; i < state.joints.length; i++) {
      const j = state.joints[i];
      const jx = cx + Math.cos(j.angle) * maxR * j.jointRadiusRatio;
      const jy = cy + Math.sin(j.angle) * maxR * j.jointRadiusRatio;
      if (Math.hypot(pos.x - jx, pos.y - jy) <= 24) {
        state.draggingJoint = i;
        state.moves++;
        SoundFX.playGrab();
        if (moveStatus) moveStatus.textContent = `Moves: ${state.moves}`;
        canvas.setPointerCapture(e.pointerId);
        break;
      }
    }
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!state.isPlaying || state.draggingJoint === -1) return;
    const pos = getPointerPos(e);
    const cx = state.width * 0.5;
    const cy = state.height * 0.5;
    const maxR = Math.min(state.width, state.height) * 0.46;
    const j = state.joints[state.draggingJoint];

    const dx = pos.x - cx;
    const dy = pos.y - cy;
    const newAngle = Math.atan2(dy, dx);
    const angleDelta = normalizeAngleDiff(newAngle, j.desiredAngle);

    j.desiredAngle = newAngle;
    j.desiredRadiusRatio = Math.max(0.34, Math.min(0.86, Math.hypot(dx, dy) / maxR));
    j.desiredBend = Math.max(-1, Math.min(1, j.desiredBend + angleDelta * 1.8));

    // Gentle magnetic snap when close to target
    if (
      Math.abs(normalizeAngleDiff(j.desiredAngle, j.targetAngle)) <= ALIGN_TOLERANCE * 0.65 &&
      Math.abs(j.desiredRadiusRatio - j.targetRadiusRatio) <= RADIUS_TOLERANCE * 0.65
    ) {
      j.desiredAngle = j.targetAngle;
      j.desiredRadiusRatio = j.targetRadiusRatio;
    }
  });

  canvas.addEventListener("wheel", (e) => {
    if (!state.isPlaying) return;
    e.preventDefault();
    const pos = getPointerPos(e);
    const cx = state.width * 0.5;
    const cy = state.height * 0.5;
    const maxR = Math.min(state.width, state.height) * 0.46;

    for (const j of state.joints) {
      const jx = cx + Math.cos(j.angle) * maxR * j.jointRadiusRatio;
      const jy = cy + Math.sin(j.angle) * maxR * j.jointRadiusRatio;
      if (Math.hypot(pos.x - jx, pos.y - jy) <= 36) {
        j.desiredBend = Math.max(-1, Math.min(1, j.desiredBend + Math.sign(e.deltaY) * 0.25));
        break;
      }
    }
  }, { passive: false });

  window.addEventListener("pointerup", () => {
    state.draggingJoint = -1;
  });

  window.addEventListener("pointercancel", () => {
    state.draggingJoint = -1;
  });

  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(resizeCanvas).observe(canvas);
  }
  window.addEventListener("resize", resizeCanvas);

  // Boot
  resizeCanvas();
  requestAnimationFrame(loop);
})();
