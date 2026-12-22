(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const PALETTE = {
    bgDeep: "#0b241e",
    bgSurface: "#12352c",
    emeraldMid: "#1e5948",
    emeraldBright: "#2fa884",
    amberWarm: "#f4a261",
    amberGold: "#e9c46a",
    coralWarm: "#e76f51",
    coralSoft: "#f28b70",
    cream: "#fdf8f0",
  };

  const state = {
    width: 0,
    height: 0,
    dpr: 1,
    lastTime: 0,
    pointer: { x: 0, y: 0, active: false },
    nodes: [],
  };

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.width = rect.width;
    state.height = rect.height;

    canvas.width = Math.floor(state.width * state.dpr);
    canvas.height = Math.floor(state.height * state.dpr);
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);

    if (state.nodes.length === 0) {
      initNodes();
    }
  }

  function initNodes() {
    const colors = [
      PALETTE.emeraldBright,
      PALETTE.amberGold,
      PALETTE.amberWarm,
      PALETTE.coralWarm,
      PALETTE.coralSoft,
    ];
    const count = 24;
    state.nodes = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * state.width,
      y: Math.random() * state.height,
      vx: (Math.random() - 0.5) * 40,
      vy: (Math.random() - 0.5) * 40,
      radius: 6 + (i % 4) * 4,
      color: colors[i % colors.length],
    }));
  }

  function update(dt) {
    for (const node of state.nodes) {
      if (state.pointer.active) {
        const dx = state.pointer.x - node.x;
        const dy = state.pointer.y - node.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 1 && dist < 220) {
          const force = (1 - dist / 220) * 120;
          node.vx += (dx / dist) * force * dt;
          node.vy += (dy / dist) * force * dt;
        }
      }

      node.x += node.vx * dt;
      node.y += node.vy * dt;

      // Gentle damping
      node.vx *= 0.992;
      node.vy *= 0.992;

      // Wrap or bounce within responsive bounds
      if (node.x < node.radius) {
        node.x = node.radius;
        node.vx = Math.abs(node.vx);
      } else if (node.x > state.width - node.radius) {
        node.x = state.width - node.radius;
        node.vx = -Math.abs(node.vx);
      }

      if (node.y < node.radius) {
        node.y = node.radius;
        node.vy = Math.abs(node.vy);
      } else if (node.y > state.height - node.radius) {
        node.y = state.height - node.radius;
        node.vy = -Math.abs(node.vy);
      }
    }
  }

  function render() {
    ctx.clearRect(0, 0, state.width, state.height);

    // Subtle emerald grid
    ctx.strokeStyle = "rgba(47, 168, 132, 0.08)";
    ctx.lineWidth = 1;
    const step = 48;
    for (let x = 0; x < state.width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, state.height);
      ctx.stroke();
    }
    for (let y = 0; y < state.height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(state.width, y);
      ctx.stroke();
    }

    // Draw nodes
    for (const node of state.nodes) {
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
      ctx.fillStyle = node.color;
      ctx.fill();
    }
  }

  function loop(timestamp) {
    if (!state.lastTime) state.lastTime = timestamp;
    const dt = Math.min((timestamp - state.lastTime) / 1000, 0.05);
    state.lastTime = timestamp;

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // Pointer & touch events
  function updatePointer(e) {
    const rect = canvas.getBoundingClientRect();
    state.pointer.x = e.clientX - rect.left;
    state.pointer.y = e.clientY - rect.top;
  }

  canvas.addEventListener("pointerdown", (e) => {
    state.pointer.active = true;
    updatePointer(e);
  });

  canvas.addEventListener("pointermove", (e) => {
    if (state.pointer.active) {
      updatePointer(e);
    }
  });

  window.addEventListener("pointerup", () => {
    state.pointer.active = false;
  });

  window.addEventListener("resize", resizeCanvas);

  // Boot
  resizeCanvas();
  requestAnimationFrame(loop);
})();
