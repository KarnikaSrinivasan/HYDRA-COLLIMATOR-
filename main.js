(() => {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const hudBar = document.getElementById("hud-bar");
  const hudFooter = document.getElementById("hud-footer");
  const level1Guide = document.getElementById("level1-guide");
  const levelCompleteModal = document.getElementById("level-complete-modal");
  const gameOverModal = document.getElementById("game-over-modal");
  const pauseModal = document.getElementById("pause-modal");
  const gameOverReasonEl = document.getElementById("gameover-reason");
  const btnNextLevel = document.getElementById("btn-next-level");
  const btnCompleteMenu = document.getElementById("btn-complete-menu");
  const btnRestartLevel = document.getElementById("btn-restart-level");
  const btnGameOverMenu = document.getElementById("btn-gameover-menu");
  const btnResumeModal = document.getElementById("btn-resume-modal");
  const btnPauseRestart = document.getElementById("btn-pause-restart");
  const btnPauseMenu = document.getElementById("btn-pause-menu");
  const hudLevelEl = document.getElementById("hud-level");
  const flowRateEl = document.getElementById("flow-rate");
  const chuteARateEl = document.getElementById("chute-a-rate");
  const chuteBRateEl = document.getElementById("chute-b-rate");
  const balanceStatusEl = document.getElementById("balance-status");
  const activeChannelsEl = document.getElementById("active-channels");
  const alignmentStatusEl = document.getElementById("alignment-status");
  const levelProgressEl = document.getElementById("level-progress");
  const particleCountEl = document.getElementById("particle-count");
  const btnPause = document.getElementById("btn-pause");
  const btnReset = document.getElementById("btn-reset");
  const btnMenu = document.getElementById("btn-menu");
  const btnHudSound = document.getElementById("btn-hud-sound");

  // Menu elements
  const mainMenu = document.getElementById("main-menu");
  const instructionsModal = document.getElementById("instructions-modal");
  const levelsModal = document.getElementById("levels-modal");
  const btnPlay = document.getElementById("btn-play");
  const btnLevels = document.getElementById("btn-levels");
  const btnInstructions = document.getElementById("btn-instructions");
  const btnSound = document.getElementById("btn-sound");
  const btnCloseInstructions = document.getElementById("btn-close-instructions");
  const btnCloseLevels = document.getElementById("btn-close-levels");
  const levelBtns = document.querySelectorAll(".level-btn");

  let soundEnabled = true;
  let inMenu = true;
  let currentLevel = 1;
  let unlockedLevel = 1;
  let level1Completed = false;
  let level2Completed = false;
  let level3Completed = false;
  let gameOver = false;
  let collapseTimer = 0;

  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let paused = false;
  let time = 0;

  const mouse = { x: -1000, y: -1000, active: false };
  const keysPressed = new Set();
  let selectedNodeIndex = -1;
  let hoveredNodeIndex = -1;
  let hoveredCollimator = false;

  // Multiple Target Apertures with glowing circular openings
  const targetApertures = [
    { id: "APERTURE 1", nx: 0.92, ny: 0.24, radius: 22, aligned: false },
    { id: "APERTURE 2", nx: 0.93, ny: 0.50, radius: 22, aligned: false },
    { id: "APERTURE 3", nx: 0.92, ny: 0.76, radius: 22, aligned: false },
  ];

  // Active Collimators (Level 1 uses 1, Level 2+ uses 2)
  function createCollimator(id, nx, ny, nodeIdx, selected = false) {
    return {
      id,
      nx,
      ny,
      vx: 0,
      vy: 0,
      angle: 0,
      angVel: 0,
      selected,
      dragging: false,
      rotating: false,
      radius: 25,
      handleDist: 50,
      nodeIdx,
    };
  }

  let collimators = [createCollimator("COLLIMATOR", 0.82, 0.50, 7, true)];
  let activeCollimatorIdx = 0;

  // Starfield for space-themed surroundings
  const stars = Array.from({ length: 140 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: Math.random() * 1.4 + 0.3,
    twinkle: Math.random() * Math.PI * 2,
    speed: 0.4 + Math.random() * 1.2,
  }));

  // Normalized (0..1) coordinates for the braided delta aqueduct
  // Left intake -> braided central channels -> right collimator outflow
  const nodeDefs = [
    { id: "N0", nx: 0.12, ny: 0.50, label: "INTAKE", fixed: true, active: true },
    { id: "N1", nx: 0.32, ny: 0.28, label: "VALVE A", fixed: false, active: true },
    { id: "N2", nx: 0.34, ny: 0.50, label: "VALVE B", fixed: false, active: true },
    { id: "N3", nx: 0.32, ny: 0.72, label: "VALVE C", fixed: false, active: true },
    { id: "N4", nx: 0.58, ny: 0.24, label: "VALVE D", fixed: false, active: true },
    { id: "N5", nx: 0.56, ny: 0.50, label: "VALVE E", fixed: false, active: true },
    { id: "N6", nx: 0.58, ny: 0.76, label: "VALVE F", fixed: false, active: true },
    { id: "N7", nx: 0.82, ny: 0.50, label: "COLLIMATOR A", fixed: true, active: true },
    { id: "N8", nx: 0.76, ny: 0.70, label: "COLLIMATOR B", fixed: true, active: true },
  ];

  // Braided channels (Level 1: single chute to N7; Level 2+: two output chutes to N7 & N8)
  const baseChannels = [
    { from: 0, to: 1, c1x: 0.20, c1y: 0.46, c2x: 0.24, c2y: 0.28, width: 14 },
    { from: 0, to: 2, c1x: 0.20, c1y: 0.50, c2x: 0.26, c2y: 0.50, width: 16 },
    { from: 0, to: 3, c1x: 0.20, c1y: 0.54, c2x: 0.24, c2y: 0.72, width: 14 },

    // Braided cross-links
    { from: 1, to: 4, c1x: 0.44, c1y: 0.22, c2x: 0.48, c2y: 0.24, width: 12 },
    { from: 1, to: 5, c1x: 0.44, c1y: 0.32, c2x: 0.46, c2y: 0.48, width: 10 },
    { from: 2, to: 4, c1x: 0.43, c1y: 0.44, c2x: 0.48, c2y: 0.30, width: 10 },
    { from: 2, to: 5, c1x: 0.44, c1y: 0.50, c2x: 0.48, c2y: 0.50, width: 14 },
    { from: 2, to: 6, c1x: 0.43, c1y: 0.56, c2x: 0.48, c2y: 0.70, width: 10 },
    { from: 3, to: 5, c1x: 0.44, c1y: 0.68, c2x: 0.46, c2y: 0.52, width: 10 },
    { from: 3, to: 6, c1x: 0.44, c1y: 0.78, c2x: 0.48, c2y: 0.76, width: 12 },
  ];

  let channelDefs = [
    ...baseChannels,
    { from: 4, to: 7, c1x: 0.72, c1y: 0.24, c2x: 0.78, c2y: 0.44, width: 13 },
    { from: 5, to: 7, c1x: 0.70, c1y: 0.50, c2x: 0.78, c2y: 0.50, width: 16 },
    { from: 6, to: 7, c1x: 0.72, c1y: 0.76, c2x: 0.78, c2y: 0.56, width: 13 },
  ];

  // Mechanical islands / pylons between braided channels
  const structures = [
    { nx: 0.45, ny: 0.38, r: 22 },
    { nx: 0.45, ny: 0.62, r: 22 },
    { nx: 0.71, ny: 0.37, r: 18 },
    { nx: 0.71, ny: 0.63, r: 18 },
  ];

  // Particle pool
  const MAX_PARTICLES = 360;
  const particles = Array.from({ length: MAX_PARTICLES }, (_, i) => ({
    channelIdx: i % channelDefs.length,
    t: Math.random(),
    speed: 0.14 + Math.random() * 0.14,
    offset: (Math.random() - 0.5) * 0.55,
    size: 1.4 + Math.random() * 2.2,
    hue: Math.random() > 0.35 ? "#00f0ff" : "#3b82f6",
  }));

  // Real-time Collimator outlet beam particles (world-space physics, no prerecorded animation)
  const BEAM_PARTICLES = 120;
  const beamParticles = Array.from({ length: BEAM_PARTICLES }, (_, i) => ({
    nozzleIdx: i % 3,
    x: -9999,
    y: -9999,
    vx: 0,
    vy: 0,
    life: Math.random(),
    maxLife: 0.9 + Math.random() * 0.6,
    size: 1.6 + Math.random() * 2.0,
    hue: Math.random() > 0.3 ? "#00f0ff" : "#3b82f6",
  }));

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function toPx(nx, ny) {
    return { x: nx * width, y: ny * height };
  }

  function cubicBezier(p0, p1, p2, p3, t) {
    const u = 1 - t;
    const tt = t * t;
    const uu = u * u;
    const uuu = uu * u;
    const ttt = tt * t;
    return {
      x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
      y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
    };
  }

  // Mechanical floodgate obstacles (active in Level 2+)
  let floodgates = [];

  function isChannelBlockedByGate(chIdx) {
    return floodgates.some((g) => g.channelIdx === chIdx && g.closed);
  }

  function isChannelActive(ch, chIdx) {
    if (chIdx !== undefined && isChannelBlockedByGate(chIdx)) return false;
    return nodeDefs[ch.from].active && nodeDefs[ch.to].active;
  }

  function drawSpaceBackground() {
    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      width * 0.05,
      width * 0.5,
      height * 0.5,
      width * 0.85
    );
    grad.addColorStop(0, "#08142b");
    grad.addColorStop(0.55, "#050b19");
    grad.addColorStop(1, "#02040a");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle orbital grid
    ctx.strokeStyle = "rgba(0, 229, 255, 0.04)";
    ctx.lineWidth = 1;
    const gridSize = 48;
    ctx.beginPath();
    for (let x = 0; x < width; x += gridSize) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = 0; y < height; y += gridSize) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();

    // Twinkling stars
    for (const s of stars) {
      const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(time * s.speed + s.twinkle));
      ctx.fillStyle = `rgba(180, 225, 255, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawMechanicalStructures() {
    // Intake & Collimator outer frames
    const intake = toPx(nodeDefs[0].nx, nodeDefs[0].ny);
    const coll = toPx(nodeDefs[7].nx, nodeDefs[7].ny);

    ctx.save();
    ctx.strokeStyle = "rgba(0, 229, 255, 0.25)";
    ctx.fillStyle = "rgba(10, 22, 46, 0.85)";
    ctx.lineWidth = 2;

    // Left intake bulkhead
    ctx.beginPath();
    ctx.roundRect(intake.x - 42, intake.y - 68, 64, 136, 10);
    ctx.fill();
    ctx.stroke();

    // Right collimator housing
    ctx.beginPath();
    ctx.roundRect(coll.x - 22, coll.y - 68, 64, 136, 10);
    ctx.fill();
    ctx.stroke();

    // Mechanical pylons between channels
    for (const st of structures) {
      const p = toPx(st.nx, st.ny);
      ctx.fillStyle = "#0a1529";
      ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, st.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner mechanical ring
      ctx.strokeStyle = "rgba(0, 229, 255, 0.18)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, st.r * 0.55, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawChannels() {
    for (let i = 0; i < channelDefs.length; i++) {
      const ch = channelDefs[i];
      const p0 = toPx(nodeDefs[ch.from].nx, nodeDefs[ch.from].ny);
      const p1 = toPx(ch.c1x, ch.c1y);
      const p2 = toPx(ch.c2x, ch.c2y);
      const p3 = toPx(nodeDefs[ch.to].nx, nodeDefs[ch.to].ny);
      const active = isChannelActive(ch, i);

      ctx.save();
      ctx.lineCap = "round";

      // Outer mechanical trench
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
      ctx.strokeStyle = "#060e1f";
      ctx.lineWidth = ch.width + 8;
      ctx.stroke();

      // Trench rim
      ctx.strokeStyle = active ? "rgba(0, 229, 255, 0.28)" : "rgba(70, 95, 130, 0.22)";
      ctx.lineWidth = ch.width + 2;
      ctx.stroke();

      // Water-like glowing fluid core
      ctx.strokeStyle = active ? "rgba(0, 140, 255, 0.35)" : "rgba(20, 35, 60, 0.35)";
      ctx.lineWidth = ch.width - 2;
      ctx.stroke();

      if (active) {
        // Animated cyan energy stream
        ctx.strokeStyle = "rgba(0, 240, 255, 0.55)";
        ctx.lineWidth = Math.max(2, ch.width * 0.28);
        ctx.setLineDash([18, 22]);
        ctx.lineDashOffset = -time * 55;
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  function updateAndDrawParticles(dt) {
    let visibleCount = 0;

    for (const pt of particles) {
      const ch = channelDefs[pt.channelIdx];
      if (!isChannelActive(ch, pt.channelIdx)) continue;

      visibleCount++;
      if (!paused) {
        pt.t += pt.speed * dt;
        if (pt.t > 1) pt.t -= 1;
      }

      const p0 = toPx(nodeDefs[ch.from].nx, nodeDefs[ch.from].ny);
      const p1 = toPx(ch.c1x, ch.c1y);
      const p2 = toPx(ch.c2x, ch.c2y);
      const p3 = toPx(nodeDefs[ch.to].nx, nodeDefs[ch.to].ny);

      const pos = cubicBezier(p0, p1, p2, p3, pt.t);
      const px = pos.x;
      const py = pos.y + pt.offset * (ch.width * 0.5);

      ctx.save();
      ctx.shadowBlur = 10;
      ctx.shadowColor = pt.hue;
      ctx.fillStyle = pt.hue;
      ctx.beginPath();
      ctx.arc(px, py, pt.size, 0, Math.PI * 2);
      ctx.fill();

      // Bright white core
      ctx.fillStyle = "#e6ffff";
      ctx.beginPath();
      ctx.arc(px, py, pt.size * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    particleCountEl.textContent = visibleCount;
  }

  function spawnBeamParticle(bp, idx) {
    const col = collimators[idx % collimators.length];
    const p = toPx(col.nx, col.ny);
    const outletAngles = [-0.28, 0, 0.28];
    const worldAngle = col.angle + outletAngles[bp.nozzleIdx];
    const startDist = col.radius * 0.65 + 18;
    const speed = 220 + Math.random() * 100;

    bp.x = p.x + Math.cos(worldAngle) * startDist;
    bp.y = p.y + Math.sin(worldAngle) * startDist;
    bp.vx = Math.cos(worldAngle) * speed;
    bp.vy = Math.sin(worldAngle) * speed;
    bp.life = 0;
    bp.maxLife = 0.8 + Math.random() * 0.55;
  }

  function updateAndDrawBeamParticles(dt) {
    for (let i = 0; i < beamParticles.length; i++) {
      const bp = beamParticles[i];
      if (!paused) {
        bp.life += dt;
        if (bp.life >= bp.maxLife || bp.x < -50 || bp.x > width + 50 || bp.y < -50 || bp.y > height + 50) {
          spawnBeamParticle(bp, i);
        } else {
          bp.x += bp.vx * dt;
          bp.y += bp.vy * dt;

          // Collision detection with target apertures: pass through only when aligned
          let hitObstacle = false;
          for (const ap of targetApertures) {
            const t = toPx(ap.nx, ap.ny);
            const dist = Math.hypot(bp.x - t.x, bp.y - t.y);
            if (dist <= ap.radius && !ap.aligned) {
              bp.life = bp.maxLife;
              hitObstacle = true;
              break;
            }
          }

          // Collision detection with mechanical pylons: redirect/reflect off solid obstacles
          if (!hitObstacle) {
            for (const st of structures) {
              const s = toPx(st.nx, st.ny);
              const dx = bp.x - s.x;
              const dy = bp.y - s.y;
              const dist = Math.hypot(dx, dy);
              if (dist > 0 && dist <= st.r) {
                const nx = dx / dist;
                const ny = dy / dist;
                const dot = bp.vx * nx + bp.vy * ny;
                bp.vx -= 2 * dot * nx;
                bp.vy -= 2 * dot * ny;
                bp.x = s.x + nx * (st.r + 2);
                bp.y = s.y + ny * (st.r + 2);
                break;
              }
            }
          }

          // Keep particles strictly inside game boundaries
          if (bp.x < 0 || bp.x > width || bp.y < 0 || bp.y > height) {
            bp.life = bp.maxLife;
          }
        }
      }

      const alpha = Math.max(0, 1 - bp.life / bp.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.shadowBlur = 10;
      ctx.shadowColor = bp.hue;
      ctx.fillStyle = bp.hue;
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, bp.size, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#e6ffff";
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, bp.size * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function updateFloodgates(dt) {
    if (inMenu || paused || currentLevel < 2) return;
    for (const g of floodgates) {
      if (!g.dynamic) continue;
      g.timer += dt;
      const timeLeft = g.interval - g.timer;
      g.warning = timeLeft <= 2.5 && timeLeft > 0;
      if (g.timer >= g.interval) {
        g.timer = 0;
        g.warning = false;
        g.closed = !g.closed;
        playGateSound();
      }
    }
  }

  function drawFloodgates() {
    for (const g of floodgates) {
      const ch = channelDefs[g.channelIdx];
      if (!ch) continue;

      const p0 = toPx(nodeDefs[ch.from].nx, nodeDefs[ch.from].ny);
      const p1 = toPx(ch.c1x, ch.c1y);
      const p2 = toPx(ch.c2x, ch.c2y);
      const p3 = toPx(nodeDefs[ch.to].nx, nodeDefs[ch.to].ny);
      const pos = cubicBezier(p0, p1, p2, p3, g.t);

      ctx.save();
      ctx.translate(pos.x, pos.y);

      if (g.warning) {
        const pulse = 0.5 + 0.5 * Math.sin(time * 14);
        ctx.strokeStyle = `rgba(251, 191, 36, ${0.4 + 0.6 * pulse})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (g.closed) {
        // Mechanical gate barrier
        ctx.fillStyle = "#2b1218";
        ctx.strokeStyle = g.warning ? "#fbbf24" : "#ff4d4f";
        ctx.lineWidth = 2.5;
        ctx.shadowBlur = 12;
        ctx.shadowColor = g.warning ? "#fbbf24" : "#ff4d4f";
        ctx.beginPath();
        ctx.roundRect(-10, -16, 20, 32, 4);
        ctx.fill();
        ctx.stroke();

        // Hazard stripe
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "#fbbf24";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-6, -8);
        ctx.lineTo(6, 8);
        ctx.moveTo(6, -8);
        ctx.lineTo(-6, 8);
        ctx.stroke();

        ctx.fillStyle = g.warning ? "#fde68a" : "#ff9e9e";
        ctx.font = "700 9px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(g.warning ? "GATE OPENING..." : "FLOODGATE [BLOCKED]", 0, -22);
      } else {
        // Open / retracted gate
        ctx.strokeStyle = g.warning ? "#fbbf24" : "#00ffaa";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = g.warning ? "#fde68a" : "#7dffcc";
        ctx.font = "700 9px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(g.warning ? "GATE CLOSING..." : "FLOODGATE [OPEN]", 0, -20);
      }

      ctx.restore();
    }
  }

  function triggerGameOver(reason) {
    if (gameOver || inMenu || level1Completed || level2Completed) return;
    gameOver = true;
    paused = true;
    if (gameOverReasonEl) gameOverReasonEl.textContent = reason;
    if (gameOverModal) gameOverModal.classList.remove("hidden");
  }

  function checkLoseCondition(dt) {
    if (inMenu || paused || gameOver || level1Completed || level2Completed) return;
    const activeCount = channelDefs.filter((ch, i) => isChannelActive(ch, i)).length;
    const { chuteA, chuteB } = computeChuteSupplies();

    const supplyLost = activeCount === 0 || (currentLevel >= 2 && (chuteA === 0 || chuteB === 0));
    if (supplyLost) {
      collapseTimer += dt;
      if (collapseTimer >= 3.5) {
        triggerGameOver(
          activeCount === 0
            ? "Aqueduct supply collapsed — all channels closed."
            : "Output chute starved — throughput collapsed."
        );
      }
    } else {
      collapseTimer = 0;
    }
  }

  function updateCollimator(dt) {
    if (inMenu || paused) return;

    const col = collimators[activeCollimatorIdx];
    if (!col) return;

    let ix = 0;
    let iy = 0;
    if (col.selected) {
      if (keysPressed.has("ArrowLeft") || keysPressed.has("KeyA")) ix -= 1;
      if (keysPressed.has("ArrowRight") || keysPressed.has("KeyD")) ix += 1;
      if (keysPressed.has("ArrowUp") || keysPressed.has("KeyW")) iy -= 1;
      if (keysPressed.has("ArrowDown") || keysPressed.has("KeyS")) iy += 1;
    }

    if (ix !== 0 && iy !== 0) {
      const inv = 1 / Math.SQRT2;
      ix *= inv;
      iy *= inv;
    }

    const accel = 1.8;
    const damping = Math.exp(-10 * dt);

    col.vx = (col.vx + ix * accel * dt) * damping;
    col.vy = (col.vy + iy * accel * dt) * damping;

    if (Math.abs(col.vx) < 0.0002 && ix === 0) col.vx = 0;
    if (Math.abs(col.vy) < 0.0002 && iy === 0) col.vy = 0;

    col.nx = Math.max(0.06, Math.min(0.94, col.nx + col.vx * dt));
    col.ny = Math.max(0.10, Math.min(0.90, col.ny + col.vy * dt));

    nodeDefs[col.nodeIdx].nx = col.nx;
    nodeDefs[col.nodeIdx].ny = col.ny;

    // Smooth manual rotation with Q (CCW) and E (CW) when selected
    let rotInput = 0;
    if (col.selected) {
      if (keysPressed.has("KeyQ")) rotInput -= 1;
      if (keysPressed.has("KeyE")) rotInput += 1;
    }
    const angAccel = 14.0;
    const angDamping = Math.exp(-10 * dt);
    col.angVel = (col.angVel + rotInput * angAccel * dt) * angDamping;
    if (Math.abs(col.angVel) < 0.001 && rotInput === 0) col.angVel = 0;
    col.angle += col.angVel * dt;
  }

  function getRotateHandlePos(col) {
    const p = toPx(col.nx, col.ny);
    return {
      x: p.x + Math.cos(col.angle) * col.handleDist,
      y: p.y + Math.sin(col.angle) * col.handleDist,
    };
  }

  function drawCollimatorDevice(col, p, isHovered, isSelected) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(col.angle);

    const r = col.radius;

    // 3 adjustable outlet channels/nozzles on the right (+x) side
    const outletAngles = [-0.28, 0, 0.28];
    for (const oa of outletAngles) {
      ctx.save();
      ctx.rotate(oa);

      // Mechanical nozzle barrel
      ctx.fillStyle = "#0b1a36";
      ctx.strokeStyle = "#00e5ff";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(r * 0.65, -4, 18, 8, 2);
      ctx.fill();
      ctx.stroke();

      // Glowing outlet stream
      const streamGrad = ctx.createLinearGradient(r * 0.65 + 18, 0, r + 95, 0);
      streamGrad.addColorStop(0, "rgba(0, 240, 255, 0.85)");
      streamGrad.addColorStop(0.5, "rgba(41, 121, 255, 0.4)");
      streamGrad.addColorStop(1, "rgba(0, 240, 255, 0)");
      ctx.strokeStyle = streamGrad;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(r * 0.65 + 18, 0);
      ctx.lineTo(r + 95, 0);
      ctx.stroke();

      ctx.restore();
    }

    // Inlet funnel on the left (-x) side
    ctx.fillStyle = "#0a162e";
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r - 14, -14);
    ctx.lineTo(-r * 0.6, -8);
    ctx.lineTo(-r * 0.6, 8);
    ctx.lineTo(-r - 14, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Main mechanical chassis
    ctx.fillStyle = "#0d2244";
    ctx.strokeStyle = isSelected ? "#00f0ff" : "#38bdf8";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner turbine ring & glowing core
    ctx.strokeStyle = "rgba(0, 229, 255, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#00f0ff";
    ctx.shadowBlur = 12;
    ctx.shadowColor = "#00f0ff";
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.restore();

    // Selection indicators & rotation handle
    if (isSelected) {
      const pulse = Math.sin(time * 5) * 2;
      ctx.save();
      ctx.strokeStyle = "#00f0ff";
      ctx.lineWidth = 2.5;
      ctx.shadowBlur = 14;
      ctx.shadowColor = "#00f0ff";
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 10 + pulse, 0, Math.PI * 2);
      ctx.stroke();

      // Corner selection brackets
      const b = r + 16;
      const len = 8;
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "#7df9ff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x - b, p.y - b + len); ctx.lineTo(p.x - b, p.y - b); ctx.lineTo(p.x - b + len, p.y - b);
      ctx.moveTo(p.x + b - len, p.y - b); ctx.lineTo(p.x + b, p.y - b); ctx.lineTo(p.x + b, p.y - b + len);
      ctx.moveTo(p.x - b, p.y + b - len); ctx.lineTo(p.x - b, p.y + b); ctx.lineTo(p.x - b + len, p.y + b);
      ctx.moveTo(p.x + b - len, p.y + b); ctx.lineTo(p.x + b, p.y + b); ctx.lineTo(p.x + b, p.y + b - len);
      ctx.stroke();

      // Rotation handle
      const h = getRotateHandlePos(col);
      ctx.strokeStyle = "rgba(0, 240, 255, 0.5)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(h.x, h.y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = col.rotating ? "#ffffff" : "#00f0ff";
      ctx.strokeStyle = "#041024";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(h.x, h.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    } else if (isHovered) {
      ctx.save();
      ctx.strokeStyle = "rgba(0, 240, 255, 0.75)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Label & angle readout
    ctx.save();
    ctx.fillStyle = isSelected ? "#ffffff" : "#bfefff";
    ctx.font = "600 10px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    const deg = Math.round(((col.angle * 180) / Math.PI + 360) % 360);
    ctx.fillText(
      isSelected ? `${col.id} [SELECTED] · ${deg}°` : col.id,
      p.x,
      p.y - r - 20
    );
    ctx.restore();
  }

  function drawNodes() {
    nodeDefs.forEach((node, idx) => {
      if (idx === 7 || idx === 8) return;
      const p = toPx(node.nx, node.ny);

      const isHovered = idx === hoveredNodeIndex;
      const isSelected = idx === selectedNodeIndex && !node.fixed;
      const radius = node.fixed ? 18 : 13;

      ctx.save();

      // Clear visual feedback for selection / hover
      if (isSelected) {
        const pulse = Math.sin(time * 5) * 2;
        ctx.strokeStyle = "#00f0ff";
        ctx.lineWidth = 2.5;
        ctx.shadowBlur = 14;
        ctx.shadowColor = "#00f0ff";
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius + 9 + pulse, 0, Math.PI * 2);
        ctx.stroke();

        // Corner selection brackets
        const b = radius + 14;
        const len = 7;
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "#7df9ff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.x - b, p.y - b + len); ctx.lineTo(p.x - b, p.y - b); ctx.lineTo(p.x - b + len, p.y - b);
        ctx.moveTo(p.x + b - len, p.y - b); ctx.lineTo(p.x + b, p.y - b); ctx.lineTo(p.x + b, p.y - b + len);
        ctx.moveTo(p.x - b, p.y + b - len); ctx.lineTo(p.x - b, p.y + b); ctx.lineTo(p.x - b + len, p.y + b);
        ctx.moveTo(p.x + b - len, p.y + b); ctx.lineTo(p.x + b, p.y + b); ctx.lineTo(p.x + b, p.y + b - len);
        ctx.stroke();
      } else if (isHovered) {
        ctx.strokeStyle = "rgba(0, 240, 255, 0.75)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius + 6, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Node body
      ctx.fillStyle = node.active ? "#0b2747" : "#151b2b";
      ctx.strokeStyle = node.active ? "#00e5ff" : "#4b5e7a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner core
      ctx.fillStyle = node.active ? "#00f0ff" : "#324158";
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius * 0.42, 0, Math.PI * 2);
      ctx.fill();

      // Label
      ctx.fillStyle = isSelected ? "#ffffff" : node.active ? "#bfefff" : "#6b7d99";
      ctx.font = "600 10px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(isSelected ? `${node.label} [SELECTED]` : node.label, p.x, p.y - radius - 14);

      ctx.restore();
    });

    collimators.forEach((col, cIdx) => {
      const p = toPx(col.nx, col.ny);
      drawCollimatorDevice(col, p, hoveredCollimator && activeCollimatorIdx === cIdx, col.selected);
    });
  }

  function drawMouseReticle() {
    if (!mouse.active) return;
    ctx.save();
    ctx.strokeStyle = "rgba(0, 240, 255, 0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(mouse.x, mouse.y, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function checkBeamAlignment() {
    const activeCount = channelDefs.filter(isChannelActive).length;
    if (activeCount === 0) {
      for (const ap of targetApertures) ap.aligned = false;
      return;
    }

    let anyNewAlign = false;
    for (const ap of targetApertures) {
      const wasAligned = ap.aligned;
      ap.aligned = false;
      const t = toPx(ap.nx, ap.ny);

      for (const col of collimators) {
        const c = toPx(col.nx, col.ny);
        const dx = t.x - c.x;
        const dy = t.y - c.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 10) continue;

        const dirX = Math.cos(col.angle);
        const dirY = Math.sin(col.angle);
        const forwardProj = dx * dirX + dy * dirY;
        if (forwardProj <= 0) continue;

        const perpDist = Math.abs(dx * dirY - dy * dirX);
        if (perpDist <= ap.radius * 0.65) {
          ap.aligned = true;
          break;
        }
      }
      if (!wasAligned && ap.aligned) anyNewAlign = true;
    }
    if (anyNewAlign) playAlignSound();
  }

  function drawTargetApertures() {
    for (const ap of targetApertures) {
      const t = toPx(ap.nx, ap.ny);
      const r = ap.radius;
      const aligned = ap.aligned;

      ctx.save();

      // Glowing circular opening
      ctx.shadowBlur = aligned ? 24 : 10;
      ctx.shadowColor = aligned ? "#00ffaa" : "#ff6b6b";

      ctx.fillStyle = aligned ? "rgba(0, 255, 170, 0.22)" : "rgba(255, 107, 107, 0.08)";
      ctx.strokeStyle = aligned ? "#00ffaa" : "#ff6b6b";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(t.x, t.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner target area ring
      ctx.shadowBlur = 0;
      ctx.strokeStyle = aligned ? "#7dffcc" : "rgba(255, 107, 107, 0.5)";
      ctx.lineWidth = 1.5;
      if (!aligned) ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(t.x, t.y, r * 0.58, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Core indicator
      ctx.fillStyle = aligned ? "#00ffaa" : "#ff6b6b";
      ctx.beginPath();
      ctx.arc(t.x, t.y, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Status label
      ctx.fillStyle = aligned ? "#00ffaa" : "#ff9e9e";
      ctx.font = "700 10px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(aligned ? `${ap.id} [ALIGNED]` : ap.id, t.x, t.y - r - 10);

      ctx.restore();
    }
  }

  function computeChuteSupplies() {
    if (currentLevel === 1) {
      const active = channelDefs.filter((ch) => ch.to === 7 && isChannelActive(ch)).length;
      return { chuteA: active > 0 ? 100 : 0, chuteB: 0, balanced: active > 0 };
    }

    const activeA = channelDefs.filter((ch) => ch.to === 7 && isChannelActive(ch)).length;
    const activeB = channelDefs.filter((ch) => ch.to === 8 && isChannelActive(ch)).length;
    const total = activeA + activeB;

    if (total === 0) {
      return { chuteA: 0, chuteB: 0, balanced: false };
    }

    const chuteA = Math.round((activeA / total) * 100);
    const chuteB = 100 - chuteA;
    const balanced = chuteA >= 35 && chuteB >= 35;
    return { chuteA, chuteB, balanced };
  }

  function drawChuteSupplyHUD() {
    if (currentLevel < 2 || inMenu) return;
    const { chuteA, chuteB, balanced } = computeChuteSupplies();

    ctx.save();
    ctx.font = "700 11px 'Segoe UI', sans-serif";
    ctx.textAlign = "left";

    // Chute A readout
    const pA = toPx(0.64, 0.16);
    ctx.fillStyle = chuteA >= 35 ? "#00f0ff" : "#ff6b6b";
    ctx.fillText(`CHUTE A SUPPLY: ${chuteA}%`, pA.x, pA.y);

    // Chute B readout
    const pB = toPx(0.64, 0.86);
    ctx.fillStyle = chuteB >= 35 ? "#00f0ff" : "#ff6b6b";
    ctx.fillText(`CHUTE B SUPPLY: ${chuteB}%`, pB.x, pB.y);

    // Balance status
    const pMid = toPx(0.64, 0.50);
    ctx.fillStyle = balanced ? "#00ffaa" : "#fbbf24";
    ctx.fillText(balanced ? "THROUGHPUT: BALANCED" : "THROUGHPUT: UNBALANCED", pMid.x - 10, pMid.y - 24);
    ctx.restore();
  }

  function updateHUD() {
    const activeCount = channelDefs.filter((ch, i) => isChannelActive(ch, i)).length;
    activeChannelsEl.textContent = `${activeCount} / ${channelDefs.length}`;
    const pct = Math.round((activeCount / channelDefs.length) * 100);
    flowRateEl.textContent = `${pct}%`;

    const { chuteA, chuteB, balanced } = computeChuteSupplies();
    if (chuteARateEl) chuteARateEl.textContent = `${chuteA}%`;
    if (chuteBRateEl) chuteBRateEl.textContent = `${chuteB}%`;
    if (balanceStatusEl) {
      balanceStatusEl.textContent = balanced ? "BALANCED" : "UNBALANCED";
      balanceStatusEl.style.color = balanced ? "#00ffaa" : "#fbbf24";
    }

    const alignedCount = targetApertures.filter((ap) => ap.aligned).length;
    if (levelProgressEl) {
      levelProgressEl.textContent = `${alignedCount} / ${targetApertures.length}`;
    }

    if (alignmentStatusEl) {
      const anyAligned = alignedCount > 0;
      alignmentStatusEl.textContent = anyAligned ? "ALIGNED" : "MISALIGNED";
      alignmentStatusEl.style.color = anyAligned ? "#00ffaa" : "#ff6b6b";

      if (!inMenu && currentLevel === 1 && anyAligned && !level1Completed) {
        level1Completed = true;
        unlockedLevel = Math.max(unlockedLevel, 2);
        updateLevelButtons();
        playLevelCompleteSound();
        if (levelCompleteModal) {
          const titleEl = levelCompleteModal.querySelector(".modal-title");
          const msgEl = levelCompleteModal.querySelector(".menu-tagline");
          if (titleEl) titleEl.textContent = "LEVEL 1 COMPLETED";
          if (msgEl) msgEl.textContent = "Particle rays successfully collimated into the target aperture.";
          if (btnNextLevel) btnNextLevel.onclick = () => startLevel(2);
          levelCompleteModal.classList.remove("hidden");
        }
      }

      if (!inMenu && currentLevel === 3 && pct === 100 && balanced && alignedCount >= 3 && !level3Completed) {
        level3Completed = true;
        playLevelCompleteSound();
        if (levelCompleteModal) {
          const titleEl = levelCompleteModal.querySelector(".modal-title");
          const msgEl = levelCompleteModal.querySelector(".menu-tagline");
          if (titleEl) titleEl.textContent = "LEVEL 3 COMPLETED";
          if (msgEl) msgEl.textContent = "All three apertures aligned and collimator core stabilized!";
          if (btnNextLevel) {
            btnNextLevel.textContent = "PLAY AGAIN";
            btnNextLevel.onclick = () => startLevel(1);
          }
          levelCompleteModal.classList.remove("hidden");
        }
      }
      if (!inMenu && currentLevel === 2 && balanced && alignedCount >= 2 && !level2Completed) {
        level2Completed = true;
        unlockedLevel = Math.max(unlockedLevel, 3);
        updateLevelButtons();
        playLevelCompleteSound();
        if (levelCompleteModal) {
          const titleEl = levelCompleteModal.querySelector(".modal-title");
          const msgEl = levelCompleteModal.querySelector(".menu-tagline");
          if (titleEl) titleEl.textContent = "LEVEL 2 COMPLETED";
          if (msgEl) msgEl.textContent = "Chutes A & B balanced and target apertures aligned!";
          if (btnNextLevel) btnNextLevel.onclick = () => startLevel(3);
          levelCompleteModal.classList.remove("hidden");
        }
      }
    }
  }

  function toggleNode(idx) {
    const node = nodeDefs[idx];
    if (!node || node.fixed) return;
    node.active = !node.active;
    updateHUD();
  }

  function resetAll() {
    nodeDefs.forEach((n) => (n.active = true));
    if (currentLevel === 1) {
      floodgates = [];
      collimators = [createCollimator("COLLIMATOR", 0.82, 0.50, 7, true)];
      channelDefs = [
        ...baseChannels,
        { from: 4, to: 7, c1x: 0.72, c1y: 0.24, c2x: 0.78, c2y: 0.44, width: 13 },
        { from: 5, to: 7, c1x: 0.70, c1y: 0.50, c2x: 0.78, c2y: 0.50, width: 16 },
        { from: 6, to: 7, c1x: 0.72, c1y: 0.76, c2x: 0.78, c2y: 0.56, width: 13 },
      ];
    } else {
      // Level 2+: Two output chutes feeding two independent collimators + active silted floodgates
      floodgates = [
        { channelIdx: 4, t: 0.5, closed: true, dynamic: true, timer: 0, interval: 8.0, warning: false },
        { channelIdx: 8, t: 0.5, closed: false, dynamic: true, timer: 4.0, interval: 8.0, warning: false },
      ];
      collimators = [
        createCollimator("COLLIMATOR A", 0.76, 0.30, 7, true),
        createCollimator("COLLIMATOR B", 0.76, 0.70, 8, false),
      ];
      collimators[0].angle = 0.55;
      collimators[1].angle = -0.55;
      channelDefs = [
        ...baseChannels,
        { from: 4, to: 7, c1x: 0.66, c1y: 0.22, c2x: 0.72, c2y: 0.28, width: 14 },
        { from: 5, to: 7, c1x: 0.65, c1y: 0.42, c2x: 0.70, c2y: 0.34, width: 12 },
        { from: 5, to: 8, c1x: 0.65, c1y: 0.58, c2x: 0.70, c2y: 0.66, width: 12 },
        { from: 6, to: 8, c1x: 0.66, c1y: 0.78, c2x: 0.72, c2y: 0.72, width: 14 },
      ];
    }

    activeCollimatorIdx = 0;
    for (const col of collimators) {
      nodeDefs[col.nodeIdx].nx = col.nx;
      nodeDefs[col.nodeIdx].ny = col.ny;
    }

    selectedNodeIndex = -1;
    gameOver = false;
    collapseTimer = 0;
    if (gameOverModal) gameOverModal.classList.add("hidden");
    if (pauseModal) pauseModal.classList.add("hidden");

    // Reset all particles cleanly
    for (const pt of particles) {
      pt.t = Math.random();
    }
    for (const bp of beamParticles) {
      bp.x = -9999;
      bp.y = -9999;
      bp.life = bp.maxLife;
    }

    paused = false;
    btnPause.textContent = "PAUSE";
    updateHUD();
  }

  // Mouse interaction (select, drag to move, drag handle or wheel to rotate)
  canvas.addEventListener("mousedown", (e) => {
    if (inMenu) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    for (let i = 0; i < collimators.length; i++) {
      const col = collimators[i];
      if (col.selected) {
        const h = getRotateHandlePos(col);
        if (Math.hypot(mx - h.x, my - h.y) <= 14) {
          col.rotating = true;
          activeCollimatorIdx = i;
          playClickSound();
          return;
        }
      }
    }

    for (let i = 0; i < collimators.length; i++) {
      const col = collimators[i];
      const collPx = toPx(col.nx, col.ny);
      if (Math.hypot(mx - collPx.x, my - collPx.y) <= col.radius + 8) {
        collimators.forEach((c, idx) => (c.selected = idx === i));
        activeCollimatorIdx = i;
        col.dragging = true;
        selectedNodeIndex = -1;
        playClickSound();
        return;
      }
    }
  });

  window.addEventListener("mouseup", () => {
    for (const col of collimators) {
      col.dragging = false;
      col.rotating = false;
    }
  });

  canvas.addEventListener("mousemove", (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
    mouse.active = true;

    const activeCol = collimators[activeCollimatorIdx];
    if (!inMenu && activeCol && activeCol.rotating) {
      const collPx = toPx(activeCol.nx, activeCol.ny);
      activeCol.angle = Math.atan2(mouse.y - collPx.y, mouse.x - collPx.x);
      canvas.style.cursor = "grabbing";
      return;
    }

    if (!inMenu && activeCol && activeCol.dragging) {
      activeCol.nx = Math.max(0.06, Math.min(0.94, mouse.x / width));
      activeCol.ny = Math.max(0.10, Math.min(0.90, mouse.y / height));
      nodeDefs[activeCol.nodeIdx].nx = activeCol.nx;
      nodeDefs[activeCol.nodeIdx].ny = activeCol.ny;
      canvas.style.cursor = "grabbing";
      return;
    }

    hoveredNodeIndex = -1;
    hoveredCollimator = false;
    let onHandle = false;

    for (let i = 0; i < collimators.length; i++) {
      const col = collimators[i];
      const collPx = toPx(col.nx, col.ny);
      const h = getRotateHandlePos(col);
      if (col.selected && Math.hypot(mouse.x - h.x, mouse.y - h.y) <= 14) {
        onHandle = true;
        hoveredCollimator = true;
        break;
      }
      if (Math.hypot(mouse.x - collPx.x, mouse.y - collPx.y) <= col.radius + 8) {
        hoveredCollimator = true;
        break;
      }
    }

    if (!hoveredCollimator) {
      for (let i = 0; i < nodeDefs.length; i++) {
        if (nodeDefs[i].fixed) continue;
        const p = toPx(nodeDefs[i].nx, nodeDefs[i].ny);
        if (Math.hypot(mouse.x - p.x, mouse.y - p.y) <= 22) {
          hoveredNodeIndex = i;
          break;
        }
      }
    }
    canvas.style.cursor = onHandle
      ? "grab"
      : hoveredCollimator || hoveredNodeIndex !== -1
      ? "pointer"
      : "crosshair";
  });

  canvas.addEventListener(
    "wheel",
    (e) => {
      const col = collimators[activeCollimatorIdx];
      if (inMenu || !col || !col.selected) return;
      e.preventDefault();
      col.angle += e.deltaY * 0.0025;
    },
    { passive: false }
  );

  canvas.addEventListener("mouseleave", () => {
    mouse.active = false;
    hoveredNodeIndex = -1;
    hoveredCollimator = false;
  });

  canvas.addEventListener("click", () => {
    if (inMenu) return;
    if (hoveredCollimator) {
      // Handled in mousedown
      return;
    } else if (hoveredNodeIndex !== -1) {
      collimators.forEach((c) => (c.selected = false));
      selectedNodeIndex = hoveredNodeIndex;
      toggleNode(hoveredNodeIndex);
      playClickSound();
    } else {
      collimators.forEach((c) => (c.selected = false));
      selectedNodeIndex = -1;
    }
  });

  function togglePause() {
    if (inMenu || gameOver || level1Completed || level2Completed) return;
    paused = !paused;
    btnPause.textContent = paused ? "RESUME" : "PAUSE";
    if (pauseModal) {
      pauseModal.classList.toggle("hidden", !paused);
    }
  }

  // Keyboard interaction (smooth movement with Arrow keys or WASD)
  window.addEventListener("keydown", (e) => {
    if (inMenu) return;
    keysPressed.add(e.code);

    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
      e.preventDefault();
    }

    if (e.code === "Escape" || e.code === "Space") {
      togglePause();
    } else if (e.key === "r" || e.key === "R") {
      startLevel(currentLevel);
    } else if (e.key === "Enter" && selectedNodeIndex !== -1) {
      toggleNode(selectedNodeIndex);
      playClickSound();
    }
  });

  window.addEventListener("keyup", (e) => {
    keysPressed.delete(e.code);
  });

  let sharedAudioCtx = null;
  function getAudioCtx() {
    if (!sharedAudioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx && sharedAudioCtx.state === "suspended") {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  }

  function playTone(freqStart, freqEnd, duration = 0.08, type = "sine", gainVal = 0.07) {
    if (!soundEnabled) return;
    try {
      const ac = getAudioCtx();
      if (!ac) return;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, ac.currentTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), ac.currentTime + duration);
      gain.gain.setValueAtTime(gainVal, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + duration);
    } catch (_) {}
  }

  function playClickSound() {
    playTone(520, 880, 0.07, "sine", 0.07);
  }

  function playAlignSound() {
    playTone(440, 880, 0.16, "triangle", 0.08);
    setTimeout(() => playTone(660, 1320, 0.18, "sine", 0.06), 60);
  }

  function playGateSound() {
    playTone(180, 95, 0.18, "sawtooth", 0.05);
  }

  function playLevelCompleteSound() {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      setTimeout(() => playTone(freq, freq * 1.02, 0.22, "triangle", 0.07), idx * 90);
    });
  }

  function configureLevelApertures(level) {
    targetApertures.length = 0;
    if (level === 1) {
      // Level 1: Guided beginner stage with one target aperture
      targetApertures.push({ id: "TARGET APERTURE", nx: 0.92, ny: 0.28, radius: 24, aligned: false });
    } else if (level === 2) {
      // Level 2: Two target apertures (Aperture 1 & Aperture 2)
      targetApertures.push(
        { id: "APERTURE 1", nx: 0.92, ny: 0.28, radius: 22, aligned: false },
        { id: "APERTURE 2", nx: 0.92, ny: 0.72, radius: 22, aligned: false }
      );
    } else {
      // Level 3: Three target apertures
      targetApertures.push(
        { id: "APERTURE 1", nx: 0.92, ny: 0.24, radius: 22, aligned: false },
        { id: "APERTURE 2", nx: 0.93, ny: 0.50, radius: 22, aligned: false },
        { id: "APERTURE 3", nx: 0.92, ny: 0.76, radius: 22, aligned: false }
      );
    }
  }

  function startLevel(level) {
    playClickSound();
    currentLevel = level;
    inMenu = false;
    mainMenu.classList.add("hidden");
    levelsModal.classList.add("hidden");
    instructionsModal.classList.add("hidden");
    hudBar.classList.remove("hidden");
    hudFooter.classList.remove("hidden");

    if (level1Guide) {
      level1Guide.classList.toggle("hidden", level !== 1);
    }
    if (levelCompleteModal) {
      levelCompleteModal.classList.add("hidden");
    }
    if (level === 1) {
      level1Completed = false;
    } else if (level === 2) {
      level2Completed = false;
    } else if (level === 3) {
      level3Completed = false;
    }
    if (btnNextLevel) btnNextLevel.textContent = "NEXT LEVEL";

    configureLevelApertures(level);

    const levelNames = {
      1: "LEVEL 1 — BRAIDED DELTA",
      2: "LEVEL 2 — TWIN CONDUITS",
      3: "LEVEL 3 — COLLIMATOR CORE",
    };
    hudLevelEl.textContent = levelNames[level] || `LEVEL ${level}`;
    resetAll();
    resize();
  }

  function showMainMenu() {
    playClickSound();
    inMenu = true;
    hudBar.classList.add("hidden");
    hudFooter.classList.add("hidden");
    if (level1Guide) level1Guide.classList.add("hidden");
    if (levelCompleteModal) levelCompleteModal.classList.add("hidden");
    instructionsModal.classList.add("hidden");
    levelsModal.classList.add("hidden");
    mainMenu.classList.remove("hidden");
    updateLevelButtons();
    resize();
  }

  function updateLevelButtons() {
    levelBtns.forEach((btn) => {
      const lvl = Number(btn.dataset.level) || 1;
      const locked = lvl > unlockedLevel;
      btn.disabled = locked;
      btn.classList.toggle("locked", locked);
    });
  }

  if (btnNextLevel) {
    btnNextLevel.addEventListener("click", () => startLevel(2));
  }
  if (btnCompleteMenu) {
    btnCompleteMenu.addEventListener("click", showMainMenu);
  }
  if (btnRestartLevel) {
    btnRestartLevel.addEventListener("click", () => startLevel(currentLevel));
  }
  if (btnGameOverMenu) {
    btnGameOverMenu.addEventListener("click", showMainMenu);
  }

  btnPlay.addEventListener("click", () => startLevel(1));

  btnInstructions.addEventListener("click", () => {
    playClickSound();
    mainMenu.classList.add("hidden");
    instructionsModal.classList.remove("hidden");
  });

  btnCloseInstructions.addEventListener("click", () => {
    playClickSound();
    instructionsModal.classList.add("hidden");
    mainMenu.classList.remove("hidden");
  });

  btnLevels.addEventListener("click", () => {
    playClickSound();
    mainMenu.classList.add("hidden");
    levelsModal.classList.remove("hidden");
  });

  btnCloseLevels.addEventListener("click", () => {
    playClickSound();
    levelsModal.classList.add("hidden");
    mainMenu.classList.remove("hidden");
  });

  levelBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const lvl = Number(btn.dataset.level) || 1;
      startLevel(lvl);
    });
  });

  function toggleSound() {
    soundEnabled = !soundEnabled;
    const label = soundEnabled ? "SOUND: ON" : "SOUND: OFF";
    btnSound.textContent = label;
    if (btnHudSound) btnHudSound.textContent = label;
    if (soundEnabled) playClickSound();
  }

  btnSound.addEventListener("click", toggleSound);
  if (btnHudSound) btnHudSound.addEventListener("click", toggleSound);

  if (btnResumeModal) {
    btnResumeModal.addEventListener("click", togglePause);
  }
  if (btnPauseRestart) {
    btnPauseRestart.addEventListener("click", () => startLevel(currentLevel));
  }
  if (btnPauseMenu) {
    btnPauseMenu.addEventListener("click", showMainMenu);
  }

  btnMenu.addEventListener("click", showMainMenu);

  btnPause.addEventListener("click", () => {
    playClickSound();
    togglePause();
  });

  btnReset.addEventListener("click", () => {
    playClickSound();
    startLevel(currentLevel);
  });

  window.addEventListener("resize", resize);

  // Main loop
  let lastTs = performance.now();
  function frame(ts) {
    const dt = Math.min((ts - lastTs) / 1000, 0.05);
    lastTs = ts;
    if (!paused) time += dt;

    updateCollimator(dt);
    updateFloodgates(dt);
    checkLoseCondition(dt);
    checkBeamAlignment();
    updateHUD();
    drawSpaceBackground();
    drawMechanicalStructures();
    drawChannels();
    drawFloodgates();
    updateAndDrawParticles(dt);
    updateAndDrawBeamParticles(dt);
    drawTargetApertures();
    drawChuteSupplyHUD();
    drawNodes();
    drawMouseReticle();

    requestAnimationFrame(frame);
  }

  // Initialize
  selectedNodeIndex = 1;
  updateLevelButtons();
  resize();
  updateHUD();
  requestAnimationFrame(frame);
})();
