(() => {
  "use strict";

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const deliveryCount = document.getElementById("delivery-count");
  const objectiveText = document.getElementById("objective-text");
  const toast = document.getElementById("game-toast");
  const resetButton = document.getElementById("reset-button");
  const speedControl = document.getElementById("speed-control");
  const speedValue = document.getElementById("speed-value");
  const cargoWeightLabel = document.getElementById("cargo-weight");
  const cargoConditionLabel = document.getElementById("cargo-condition");
  const packageTracker = document.getElementById("package-tracker");
  const stealthMonitor = document.getElementById("stealth-monitor");
  const detectionMeter = document.getElementById("detection-meter");
  const detectionFill = document.getElementById("detection-fill");
  const detectionLabel = document.getElementById("detection-label");
  const coverStatus = document.getElementById("cover-status");
  const missionTimer = document.getElementById("mission-timer");
  const challengeBriefing = document.getElementById("challenge-briefing");
  const challengeStatus = document.getElementById("challenge-status");
  const challengeMessage = document.getElementById("challenge-message");
  const levelEyebrow = document.getElementById("level-eyebrow");
  const hudLevel = document.getElementById("hud-level");
  const collectedCountLabel = document.getElementById("collected-count");
  const scoreCountLabel = document.getElementById("score-count");
  const pauseButton = document.getElementById("pause-button");
  const missionCopy = document.querySelector(".mission-copy");
  const gameFrame = document.querySelector(".game-frame");
  const gameOverlay = document.getElementById("game-overlay");
  const startScreen = document.getElementById("start-screen");
  const pauseScreen = document.getElementById("pause-screen");
  const levelsScreen = document.getElementById("levels-screen");
  const settingsScreen = document.getElementById("settings-screen");
  const victoryScreen = document.getElementById("victory-screen");
  const gameoverScreen = document.getElementById("gameover-screen");
  const musicToggle = document.getElementById("music-toggle");
  const sfxToggle = document.getElementById("sfx-toggle");
  const musicVolume = document.getElementById("music-volume");
  const sfxVolume = document.getElementById("sfx-volume");

  const WORLD = { width: 1000, height: 562.5 };
  const PLAYER_COLLISION_RADIUS = 16;
  const keys = new Set();
  const buildings = [
    { x: 52, y: 48, w: 276, h: 184, name: "NORTH STORAGE", number: "01", color: "#39483d" },
    { x: 672, y: 48, w: 276, h: 184, name: "COLD DEPOT", number: "02", color: "#3d4940" },
    { x: 52, y: 382, w: 296, h: 142, name: "FREIGHT OFFICE", number: "", color: "#3b493d" },
    { x: 652, y: 382, w: 296, h: 142, name: "LOADING BAY", number: "", color: "#414b3f" }
  ];
  const deliveryZones = [
    { id: "SECURE", x: 500, y: 492, label: "HIGH-SECURITY DROP" }
  ];
  const extractionPoint = { x: 500, y: 540 };
  const packages = [
    { id: "PKG-01", x: 500, y: 420, weight: 1.8, destination: 0, condition: 100, status: "ground" },
    { id: "PKG-02", x: 235, y: 304, weight: 2.2, destination: 0, condition: 100, status: "ground" },
    { id: "PKG-03", x: 780, y: 360, weight: 2.5, destination: 0, condition: 100, status: "ground" },
    { id: "PKG-04", x: 390, y: 235, weight: 2.8, destination: 0, condition: 100, status: "ground" },
    { id: "PKG-05", x: 610, y: 365, weight: 3.1, destination: 0, condition: 100, status: "ground" },
    { id: "PKG-06", x: 500, y: 132, weight: 2.4, destination: 0, condition: 100, status: "ground" },
    { id: "PKG-07", x: 540, y: 370, weight: 2.7, destination: 0, condition: 100, status: "ground" }
  ];
  const obstacles = [
    { x: 27, y: 269, w: 15, h: 11 },
    { x: 950, y: 364, w: 15, h: 11 },
    { x: 373, y: 364, w: 15, h: 11 },
    { x: 390, y: 273, w: 20, h: 15, moving: true, baseX: 390, baseY: 273, axis: "x", amplitude: 48, period: 3.2, phase: 0 },
    { x: 590, y: 322, w: 20, h: 15, moving: true, baseX: 590, baseY: 322, axis: "y", amplitude: 24, period: 2.6, phase: 1.4 },
    { x: 472, y: 148, w: 56, h: 14, moving: true, baseX: 472, baseY: 148, axis: "x", amplitude: 31, period: 3.8, phase: 2.1 },
    { x: 686, y: 274, w: 16, h: 48, moving: true, baseX: 686, baseY: 274, axis: "y", amplitude: 18, period: 2.9, phase: .8 },
    { x: 358, y: 294, w: 16, h: 24, moving: true, baseX: 358, baseY: 294, axis: "y", amplitude: 25, period: 3.4, phase: 1.7 },
    { x: 448, y: 281, w: 28, h: 16 },
    { x: 524, y: 316, w: 30, h: 15 },
    { x: 488, y: 384, w: 24, h: 18 }
  ];
  const hidingSpots = [
    { x: 402, y: 240, radius: 16 },
    { x: 450, y: 540, radius: 15 }
  ];
  const shadowPatches = [
    { x: 330, y: 50, w: 18, h: 182 },
    { x: 652, y: 50, w: 18, h: 182 },
    { x: 330, y: 384, w: 18, h: 132 },
    { x: 636, y: 384, w: 14, h: 132 }
  ];
  const restrictedAreas = [
    { id: "NORTH SERVICE LANE", x: 348, y: 57, w: 76, h: 166 },
    { id: "EAST LOADING YARD", x: 690, y: 263, w: 250, h: 82 },
    { id: "SOUTH DOCK ACCESS", x: 575, y: 390, w: 68, h: 122 }
  ];
  const guards = [
    {
      id: "G-01", x: 350, y: 92, radius: 9, angle: 0, speed: 32, range: 165, fov: 1.15, state: "patrol", suspicion: 0,
      route: [{ x: 350, y: 92 }, { x: 407, y: 92 }, { x: 407, y: 210 }, { x: 350, y: 210 }],
      routeIndex: 1, lastSeen: { x: 350, y: 92 }, searchTimer: 0, seesPlayer: false, patrolPause: 0
    },
    {
      id: "G-02", x: 700, y: 304, radius: 9, angle: Math.PI, speed: 50, range: 205, fov: 1.25, state: "patrol", suspicion: 0,
      route: [{ x: 700, y: 284 }, { x: 930, y: 284 }, { x: 930, y: 328 }, { x: 700, y: 328 }],
      routeIndex: 1, lastSeen: { x: 700, y: 304 }, searchTimer: 0, seesPlayer: false, patrolPause: 0
    },
    {
      id: "G-03", x: 585, y: 398, radius: 9, angle: 0, speed: 47, range: 190, fov: 1.15, state: "patrol", suspicion: 0,
      route: [{ x: 585, y: 398 }, { x: 640, y: 398 }, { x: 640, y: 510 }, { x: 585, y: 510 }],
      routeIndex: 1, lastSeen: { x: 585, y: 398 }, searchTimer: 0, seesPlayer: false, patrolPause: 0
    },
    {
      id: "G-04", x: 398, y: 268, radius: 9, angle: Math.PI / 2, speed: 42, range: 175, fov: 1.1, state: "patrol", suspicion: 0,
      route: [{ x: 398, y: 268 }, { x: 422, y: 340 }, { x: 378, y: 340 }, { x: 378, y: 268 }],
      routeIndex: 1, lastSeen: { x: 398, y: 268 }, searchTimer: 0, seesPlayer: false, patrolPause: 0
    },
    {
      id: "G-05", x: 500, y: 82, radius: 9, angle: Math.PI / 2, speed: 45, range: 185, fov: 1.2, state: "patrol", suspicion: 0,
      route: [{ x: 500, y: 82 }, { x: 548, y: 175 }, { x: 452, y: 225 }, { x: 500, y: 82 }],
      routeIndex: 1, lastSeen: { x: 500, y: 82 }, searchTimer: 0, seesPlayer: false, patrolPause: 0
    }
  ];
  const cameras = [
    { x: 330, y: 240, baseAngle: 0, angle: 0, sweep: .45, speed: 1.1, phase: 0, range: 245, fov: 1.05 },
    { x: 670, y: 240, baseAngle: Math.PI, angle: Math.PI, sweep: .44, speed: .85, phase: 1.4, range: 245, fov: 1.05 },
    { x: 500, y: 64, baseAngle: Math.PI / 2, angle: Math.PI / 2, sweep: .34, speed: 1.35, phase: 2.2, range: 250, fov: .95 },
    { x: 650, y: 382, baseAngle: Math.PI / 2, angle: Math.PI / 2, sweep: .38, speed: 1.05, phase: 3.7, range: 195, fov: 1.05 },
    { x: 500, y: 352, baseAngle: -Math.PI / 2, angle: -Math.PI / 2, sweep: .58, speed: 1.7, phase: .6, range: 220, fov: .9 },
    { x: 350, y: 352, baseAngle: 0, angle: 0, sweep: .52, speed: 1.25, phase: 2.9, range: 200, fov: 1.0 }
  ];
  const laserBarriers = [
    { x1: 432, y1: 205, x2: 568, y2: 205, phase: 0, period: 3.6, activeTime: 2.5 },
    { x1: 432, y1: 350, x2: 568, y2: 350, phase: 1.1, period: 4.1, activeTime: 2.9 },
    { x1: 360, y1: 256, x2: 360, y2: 352, phase: 2.2, period: 3.8, activeTime: 2.6 },
    { x1: 640, y1: 256, x2: 640, y2: 352, phase: .7, period: 4.4, activeTime: 3.0 },
    { x1: 432, y1: 460, x2: 568, y2: 460, phase: 1.8, period: 3.4, activeTime: 2.2 }
  ];
  const cloneData = value => JSON.parse(JSON.stringify(value));
  const LEVEL_PRESETS = {
    1: {
      name: "Courier Training",
      description: "Three parcels. One slow guard. Learn the routes and get out clean.",
      time: 480,
      packages: [
        { id: "PKG-01", x: 500, y: 420, weight: 1.4, destination: 0, condition: 100, status: "ground" },
        { id: "PKG-02", x: 235, y: 304, weight: 1.8, destination: 0, condition: 100, status: "ground" },
        { id: "PKG-03", x: 780, y: 360, weight: 2.0, destination: 0, condition: 100, status: "ground" }
      ],
      obstacles: cloneData([obstacles[0], obstacles[1], obstacles[3]]),
      hidingSpots: [{ x: 402, y: 240, radius: 19 }, { x: 594, y: 239, radius: 19 }, { x: 365, y: 360, radius: 18 }, { x: 640, y: 355, radius: 18 }],
      restrictedAreas: [],
      guards: cloneData([{
        ...guards[0],
        speed: 28,
        range: 130,
        fov: .9,
        route: [{ x: 350, y: 92 }, { x: 407, y: 92 }, { x: 407, y: 180 }, { x: 350, y: 180 }]
      }]),
      cameras: cloneData([{ ...cameras[0], range: 125, fov: .7, sweep: .25 }]),
      lasers: []
    },
    2: {
      name: "Security Challenge",
      description: "Five parcels, three guards, overlapping cameras, and active laser lanes.",
      time: 180,
      packages: cloneData(packages.slice(0, 5)),
      obstacles: cloneData(obstacles.slice(0, 7)),
      hidingSpots: cloneData(hidingSpots),
      restrictedAreas: cloneData(restrictedAreas),
      guards: cloneData(guards.slice(0, 3)),
      cameras: cloneData(cameras.slice(0, 4)),
      lasers: cloneData(laserBarriers.slice(0, 2))
    },
    3: {
      name: "Impossible Delivery",
      description: "Seven fragile loads. Five hunters. One clean escape.",
      time: 120,
      packages: cloneData(packages),
      obstacles: cloneData(obstacles),
      hidingSpots: cloneData(hidingSpots),
      restrictedAreas: cloneData(restrictedAreas),
      guards: cloneData(guards),
      cameras: cloneData(cameras),
      lasers: cloneData(laserBarriers)
    }
  };
  const player = {
    x: 450, y: 540, radius: 10, speed: Number(speedControl.value),
    facing: 0, walkTime: 0, moving: false, vx: 0, vy: 0, impactCooldown: 0, captureCooldown: 0
  };
  let lastTime = 0;
  let toastTimer;
  let completed = false;
  let animationId = 0;
  let detectionLevel = 0;
  let currentRestrictedArea = "";
  let alertBand = "clear";
  let alarmSent = false;
  let timeRemaining = 120;
  let missionElapsed = 0;
  let missionExpired = false;
  let missionFailed = false;
  let everDetected = false;
  let detectionWarningShown = false;
  let secureAreaUnlocked = false;
  let laserAlarmSent = false;
  let currentLevel = 3;
  let score = 0;
  let gameState = "start";
  let levelSelectReturn = "start";
  let settingsReturnPanel = "start";
  let settingsReturnState = "start";
  let musicEnabled = true;
  let sfxEnabled = true;
  let musicLevel = Number(musicVolume.value) / 100;
  let sfxLevel = Number(sfxVolume.value) / 100;
  let footstepTimer = 0;
  let audioContext = null;
  let musicGain = null;
  let sfxGain = null;
  let musicOscillator = null;
  let musicHarmonyOscillator = null;
  let musicInterval = 0;
  let musicNoteIndex = 0;
  let footstepIndex = 0;

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(canvas.width / WORLD.width, 0, 0, canvas.height / WORLD.height, 0, 0);
    draw();
  }

  function roundedRect(x, y, width, height, radius) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
  }

  function getCarriedPackages() {
    return packages.filter(pkg => pkg.status === "carried");
  }

  function getCargoWeight() {
    return getCarriedPackages().reduce((total, pkg) => total + pkg.weight, 0);
  }

  function updateHud() {
    const deliveredCount = packages.filter(pkg => pkg.status === "delivered").length;
    const collectedCount = packages.filter(pkg => pkg.status !== "ground").length;
    const groundCount = packages.filter(pkg => pkg.status === "ground").length;
    const carried = getCarriedPackages();
    const averageCondition = Math.round(packages.reduce((total, pkg) => total + pkg.condition, 0) / packages.length);
    const conditionText = averageCondition >= 95 ? "INTACT" : averageCondition >= 75 ? "GOOD" : averageCondition >= 45 ? "SCUFFED" : "DAMAGED";

    deliveryCount.innerHTML = `${String(deliveredCount).padStart(2, "0")} <small>/ ${String(packages.length).padStart(2, "0")}</small>`;
    collectedCountLabel.textContent = `${String(collectedCount).padStart(2, "0")} / ${String(packages.length).padStart(2, "0")}`;
    scoreCountLabel.textContent = String(score).padStart(6, "0");
    hudLevel.textContent = `${String(currentLevel).padStart(2, "0")} / ${LEVEL_PRESETS[currentLevel].name.toUpperCase()}`;
    cargoWeightLabel.textContent = getCargoWeight().toFixed(1);
    cargoConditionLabel.classList.toggle("is-worn", averageCondition < 95 && averageCondition >= 45);
    cargoConditionLabel.classList.toggle("is-damaged", averageCondition < 45);
    cargoConditionLabel.querySelector("b").textContent = `${averageCondition}% ${conditionText}`;
    packageTracker.textContent = `GROUND ${String(groundCount).padStart(2, "0")} · CARRY ${String(carried.length).padStart(2, "0")} · DELIVERED ${String(deliveredCount).padStart(2, "0")}`;
  }

  function replaceArray(target, source) {
    target.splice(0, target.length, ...cloneData(source));
  }

  function applyLevel(level) {
    const preset = LEVEL_PRESETS[level];
    if (!preset) return false;
    currentLevel = level;
    replaceArray(packages, preset.packages);
    replaceArray(obstacles, preset.obstacles);
    replaceArray(hidingSpots, preset.hidingSpots);
    replaceArray(restrictedAreas, preset.restrictedAreas);
    replaceArray(guards, preset.guards);
    replaceArray(cameras, preset.cameras);
    replaceArray(laserBarriers, preset.lasers);
    timeRemaining = preset.time;
    missionElapsed = 0;
    levelEyebrow.textContent = `LEVEL ${currentLevel} — ${preset.name.toUpperCase()}`;
    document.getElementById("challenge-level").textContent = `LEVEL ${currentLevel} / ${preset.name.toUpperCase()}`;
    document.getElementById("start-level-name").textContent = `LEVEL ${currentLevel} / ${preset.name.toUpperCase()}`;
    missionCopy.textContent = preset.description;
    challengeMessage.textContent = `${preset.description} Collect every parcel, secure the drop, and escape without detection.`;
    canvas.setAttribute("aria-label", `Level ${currentLevel}: ${preset.name}. Collect every package, deliver them to the high-security drop, and escape without detection.`);
    return true;
  }

  function showPanel(panel) {
    gameOverlay.hidden = false;
    [startScreen, pauseScreen, levelsScreen, settingsScreen, victoryScreen, gameoverScreen].forEach(screen => {
      screen.hidden = screen !== panel;
    });
    const firstButton = panel.querySelector("button");
    if (firstButton) firstButton.focus();
  }

  function hideOverlay() {
    gameOverlay.hidden = true;
  }

  function openLevelSelect(returnTo) {
    levelSelectReturn = returnTo;
    gameState = "menu";
    showPanel(levelsScreen);
  }

  function openSettings(returnPanel, returnState) {
    settingsReturnPanel = returnPanel;
    settingsReturnState = returnState;
    gameState = "menu";
    showPanel(settingsScreen);
  }

  function pauseGame() {
    if (gameState !== "playing") return;
    gameState = "paused";
    keys.clear();
    showPanel(pauseScreen);
  }

  function resumeGame() {
    gameState = "playing";
    hideOverlay();
    pauseButton.focus();
  }

  function formatTime(seconds) {
    const wholeSeconds = Math.ceil(seconds);
    const minutes = Math.floor(wholeSeconds / 60);
    const remainder = wholeSeconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
  }

  function drawGround() {
    ctx.fillStyle = "#26342a";
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);

    ctx.fillStyle = "#2b3930";
    for (let x = 0; x < WORLD.width; x += 38) {
      for (let y = 0; y < WORLD.height; y += 34) {
        const variation = ((x * 7 + y * 13) % 17) / 170;
        ctx.globalAlpha = variation + 0.025;
        ctx.fillRect(x + 2, y + 3, 2, 2);
      }
    }
    ctx.globalAlpha = 1;

    ctx.fillStyle = "#303833";
    ctx.fillRect(0, 256, WORLD.width, 96);
    ctx.fillRect(431, 0, 138, WORLD.height);
    ctx.fillStyle = "rgba(224, 224, 194, .13)";
    ctx.fillRect(0, 258, WORLD.width, 2);
    ctx.fillRect(0, 349, WORLD.width, 2);
    ctx.fillRect(433, 0, 2, WORLD.height);
    ctx.fillRect(565, 0, 2, WORLD.height);

    ctx.save();
    ctx.setLineDash([12, 14]);
    ctx.strokeStyle = "rgba(220, 207, 150, .34)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 304);
    ctx.lineTo(WORLD.width, 304);
    ctx.moveTo(500, 0);
    ctx.lineTo(500, WORLD.height);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = "rgba(16, 23, 18, .16)";
    ctx.fillRect(0, 256, WORLD.width, 96);
    ctx.fillRect(431, 0, 138, WORLD.height);
  }

  function drawBuilding(building, index) {
    const { x, y, w, h } = building;
    ctx.fillStyle = "rgba(7, 12, 8, .38)";
    roundedRect(x + 7, y + 8, w, h, 5);
    ctx.fill();

    ctx.fillStyle = building.color;
    roundedRect(x, y, w, h, 5);
    ctx.fill();

    ctx.strokeStyle = "rgba(190, 208, 188, .23)";
    ctx.lineWidth = 1;
    roundedRect(x + .5, y + .5, w - 1, h - 1, 5);
    ctx.stroke();

    ctx.fillStyle = index % 2 === 0 ? "#49564a" : "#4b574b";
    ctx.fillRect(x + 12, y + 13, w - 24, 5);
    ctx.fillStyle = "rgba(14, 21, 16, .29)";
    ctx.fillRect(x + 13, y + 27, w - 26, h - 40);

    const isUpper = y < 100;
    const doorX = isUpper ? x + w - 47 : x + 24;
    const doorY = isUpper ? y + h - 12 : y + 10;
    ctx.fillStyle = "#667264";
    ctx.fillRect(doorX, doorY, 24, 7);
    ctx.fillStyle = "rgba(198, 244, 139, .25)";
    ctx.fillRect(doorX + 2, doorY + 2, 20, 2);

    ctx.fillStyle = "rgba(189, 205, 184, .14)";
    for (let i = 0; i < 4; i++) {
      const wx = x + 22 + i * ((w - 55) / 4);
      ctx.fillRect(wx, isUpper ? y + 67 : y + 43, 16, 5);
    }

    if (index === 0 || index === 1) {
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 ? "#65705d" : "#596652";
        ctx.fillRect(x + 25 + i * 48, y + 98, 36, 31);
        ctx.fillStyle = "rgba(215, 227, 203, .11)";
        ctx.fillRect(x + 28 + i * 48, y + 101, 30, 2);
      }
    } else {
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i % 2 ? "#626d5b" : "#576450";
        ctx.fillRect(x + 48 + i * 43, y + 49, 29, 22);
      }
    }
  }

  function drawScenery() {
    const props = [
      [27, 269, "crate"], [95, 365, "light"], [357, 225, "light"],
      [624, 224, "light"], [950, 364, "crate"], [373, 364, "crate"],
      [616, 365, "light"], [962, 248, "light"], [29, 356, "light"]
    ];
    for (const [x, y, kind] of props) {
      if (kind === "light") {
        const glow = ctx.createRadialGradient(x, y, 1, x, y, 25);
        glow.addColorStop(0, "rgba(211, 235, 159, .2)");
        glow.addColorStop(1, "rgba(211, 235, 159, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(x - 25, y - 25, 50, 50);
        ctx.fillStyle = "#c5d58b";
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = "#53614d";
        ctx.fillRect(x, y, 15, 11);
        ctx.strokeStyle = "rgba(220, 228, 199, .16)";
        ctx.strokeRect(x + .5, y + .5, 14, 10);
      }
    }
  }

  function drawMovingObstacles() {
    obstacles.filter(obstacle => obstacle.moving).forEach(obstacle => {
      ctx.fillStyle = "rgba(7, 12, 8, .45)";
      roundedRect(obstacle.x + 3, obstacle.y + 4, obstacle.w, obstacle.h, 2);
      ctx.fill();
      ctx.fillStyle = "#6b6449";
      roundedRect(obstacle.x, obstacle.y, obstacle.w, obstacle.h, 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(240, 205, 121, .5)";
      ctx.lineWidth = 1;
      ctx.strokeRect(obstacle.x + .5, obstacle.y + .5, obstacle.w - 1, obstacle.h - 1);
      ctx.fillStyle = "rgba(238, 210, 144, .72)";
      ctx.fillRect(obstacle.x + 3, obstacle.y + 3, obstacle.w - 6, 2);
      ctx.fillRect(obstacle.x + 3, obstacle.y + obstacle.h - 5, obstacle.w - 6, 2);
    });
  }

  function isLaserActive(laser) {
    return (missionElapsed + laser.phase) % laser.period < laser.activeTime;
  }

  function drawLaserBarriers() {
    laserBarriers.forEach(laser => {
      const active = isLaserActive(laser);
      ctx.save();
      ctx.strokeStyle = active ? "rgba(255, 91, 87, .92)" : "rgba(119, 205, 158, .42)";
      ctx.shadowColor = active ? "#ff454b" : "#71c78c";
      ctx.shadowBlur = active ? 12 : 4;
      ctx.lineWidth = active ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(laser.x1, laser.y1);
      ctx.lineTo(laser.x2, laser.y2);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = active ? "#ffb0a5" : "#b3e4b7";
      ctx.font = "6px 'DM Mono', monospace";
      ctx.textAlign = "center";
      ctx.fillText(active ? "LASER / LIVE" : "LASER / OFF", (laser.x1 + laser.x2) / 2, (laser.y1 + laser.y2) / 2 - 5);
      ctx.restore();
    });
  }

  function drawRestrictedAreas() {
    for (const area of restrictedAreas) {
      ctx.save();
      ctx.fillStyle = "rgba(159, 65, 53, .13)";
      ctx.fillRect(area.x, area.y, area.w, area.h);
      ctx.strokeStyle = "rgba(223, 111, 92, .48)";
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(area.x + .5, area.y + .5, area.w - 1, area.h - 1);
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(237, 151, 129, .78)";
      ctx.font = "7px 'DM Mono', monospace";
      ctx.fillText("RESTRICTED", area.x + 5, area.y + 11);
      ctx.restore();
    }
  }

  function drawCover() {
    for (const patch of shadowPatches) {
      const gradient = ctx.createLinearGradient(patch.x, patch.y, patch.x + patch.w, patch.y);
      gradient.addColorStop(0, "rgba(8, 13, 9, .42)");
      gradient.addColorStop(.55, "rgba(8, 13, 9, .18)");
      gradient.addColorStop(1, "rgba(8, 13, 9, .42)");
      ctx.fillStyle = gradient;
      ctx.fillRect(patch.x, patch.y, patch.w, patch.h);
    }

    hidingSpots.forEach((spot, index) => {
      const shadow = ctx.createRadialGradient(spot.x, spot.y, 3, spot.x, spot.y, spot.radius + 5);
      shadow.addColorStop(0, "rgba(7, 12, 8, .68)");
      shadow.addColorStop(1, "rgba(7, 12, 8, 0)");
      ctx.fillStyle = shadow;
      ctx.fillRect(spot.x - spot.radius - 5, spot.y - spot.radius - 5, (spot.radius + 5) * 2, (spot.radius + 5) * 2);
      ctx.strokeStyle = "rgba(173, 205, 143, .38)";
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.arc(spot.x, spot.y, spot.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(199, 224, 172, .65)";
      ctx.font = "6px 'DM Mono', monospace";
      ctx.textAlign = "center";
      ctx.fillText(index === 0 ? "HIDE" : "SHADOW", spot.x, spot.y + 2);
      ctx.textAlign = "left";
    });
  }

  function drawVisionCone(sensor, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(sensor.x, sensor.y);
    ctx.arc(sensor.x, sensor.y, sensor.range, sensor.angle - sensor.fov / 2, sensor.angle + sensor.fov / 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = color.replace(/[\d.]+\)$/, "0.24)");
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sensor.x, sensor.y);
    ctx.lineTo(sensor.x + Math.cos(sensor.angle - sensor.fov / 2) * sensor.range, sensor.y + Math.sin(sensor.angle - sensor.fov / 2) * sensor.range);
    ctx.moveTo(sensor.x, sensor.y);
    ctx.lineTo(sensor.x + Math.cos(sensor.angle + sensor.fov / 2) * sensor.range, sensor.y + Math.sin(sensor.angle + sensor.fov / 2) * sensor.range);
    ctx.stroke();
    ctx.restore();
  }

  function drawSecurityCamera(camera, index) {
    drawVisionCone(camera, "rgba(235, 119, 88, .075)");
    ctx.save();
    ctx.translate(camera.x, camera.y);
    ctx.rotate(camera.angle);
    ctx.fillStyle = "#18211a";
    roundedRect(-7, -5, 14, 10, 2);
    ctx.fill();
    ctx.fillStyle = "#a9b5a2";
    ctx.fillRect(-6, -4, 8, 8);
    ctx.fillStyle = "#e87d68";
    ctx.beginPath();
    ctx.arc(2, 0, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "rgba(222, 151, 125, .66)";
    ctx.font = "6px 'DM Mono', monospace";
    ctx.fillText(`CAM-${index + 1}`, camera.x - 12, camera.y + 13);
  }

  function drawGuard(guard) {
    const coneColor = guard.state === "chase" ? "rgba(239, 91, 77, .12)" : "rgba(245, 196, 94, .09)";
    drawVisionCone(guard, coneColor);

    ctx.save();
    ctx.translate(guard.x, guard.y);
    ctx.rotate(guard.angle);
    ctx.fillStyle = "#27342b";
    ctx.beginPath();
    ctx.ellipse(0, 1, 8, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = guard.state === "chase" ? "#e46e58" : "#b9a36b";
    ctx.beginPath();
    ctx.ellipse(0, 0, 6, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d4b28e";
    ctx.beginPath();
    ctx.arc(0, -8, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#334037";
    ctx.beginPath();
    ctx.arc(0, -9.5, 5, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = guard.state === "chase" ? "#ff8e72" : "#d7c58e";
    ctx.fillRect(-4, -8, 8, 1.5);
    ctx.restore();

    if (guard.state === "chase" || guard.suspicion > 20) {
      ctx.fillStyle = "rgba(8, 13, 9, .8)";
      roundedRect(guard.x - 12, guard.y - 20, 24, 3, 1);
      ctx.fill();
      ctx.fillStyle = guard.state === "chase" ? "#ed7867" : "#e5bd68";
      ctx.fillRect(guard.x - 11, guard.y - 19, 22 * guard.suspicion / 100, 1);
    }
  }

  function drawDeliveryZone(zone, index) {
    const assigned = packages.filter(pkg => pkg.destination === index);
    const deliveredCount = assigned.filter(pkg => pkg.status === "delivered").length;
    const active = secureAreaUnlocked && deliveredCount < assigned.length;
    const collectedCount = packages.filter(pkg => pkg.status !== "ground").length;
    const pulse = 0.5 + Math.sin(performance.now() / 360 + index) * 0.14;
    ctx.save();
    ctx.globalAlpha = active ? pulse : .2;
    ctx.strokeStyle = active ? "#c3fa77" : "#e58a70";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(zone.x, zone.y, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(zone.x, zone.y, 10, 0, Math.PI * 2);
    ctx.fillStyle = active ? "rgba(195, 250, 119, .14)" : "rgba(193, 91, 73, .22)";
    ctx.fill();
    ctx.strokeStyle = active ? "#d9ff9d" : "#d08170";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(zone.x, zone.y, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = active ? "#e6ffc4" : "#e5a292";
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = active ? "rgba(211, 231, 195, .9)" : "rgba(237, 163, 145, .72)";
    ctx.font = "7px 'DM Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText(active ? `SECURE DROP ${deliveredCount}/${assigned.length}` : `LOCKED ${collectedCount}/${assigned.length}`, zone.x, zone.y + 44);
    ctx.textAlign = "left";

    if (Math.hypot(player.x - zone.x, player.y - zone.y) < 52) {
      const matching = packages.filter(pkg => pkg.status === "carried" && pkg.destination === index).length;
      ctx.fillStyle = "rgba(10, 16, 11, .88)";
      roundedRect(zone.x - 62, zone.y - 47, 124, 17, 3);
      ctx.fill();
      ctx.fillStyle = active ? "#d4f7a4" : "#f0a08d";
      ctx.font = "8px 'DM Mono', monospace";
      ctx.textAlign = "center";
      ctx.fillText(!secureAreaUnlocked ? "COLLECT ALL / AREA LOCKED" : matching ? `E / SECURE ${matching}` : "SECURE DROP / NO CARGO", zone.x, zone.y - 35);
      ctx.textAlign = "left";
    }
  }

  function drawExtractionPoint() {
    const ready = packages.every(pkg => pkg.status === "delivered");
    ctx.save();
    ctx.strokeStyle = ready ? "rgba(195, 250, 119, .9)" : "rgba(131, 150, 121, .35)";
    ctx.fillStyle = ready ? "rgba(195, 250, 119, .12)" : "rgba(131, 150, 121, .06)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.arc(extractionPoint.x, extractionPoint.y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = ready ? "#d9ff9d" : "rgba(173, 186, 169, .6)";
    ctx.font = "7px 'DM Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText(ready ? "EXTRACT / E" : "EXTRACT LOCKED", extractionPoint.x, extractionPoint.y - 19);
    ctx.restore();
  }

  function drawPackagePickup(pkg, index) {
    if (pkg.status !== "ground") return;
    const pulse = 0.7 + Math.sin(performance.now() / 280 + index) * 0.15;
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.strokeStyle = "#f1bd76";
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(pkg.x, pkg.y, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    drawParcel(pkg.x, pkg.y, 11);
    ctx.restore();

    ctx.fillStyle = "rgba(12, 18, 13, .78)";
    roundedRect(pkg.x - 40, pkg.y - 27, 80, 11, 2);
    ctx.fill();
    ctx.fillStyle = "#e2d0b1";
    ctx.font = "6px 'DM Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText(`${pkg.id.slice(-2)} · ${pkg.weight.toFixed(1)}KG · Z${deliveryZones[pkg.destination].id}`, pkg.x, pkg.y - 19);
    ctx.textAlign = "left";

    if (Math.hypot(player.x - pkg.x, player.y - pkg.y) < 48) {
      ctx.fillStyle = "rgba(10, 16, 11, .9)";
      roundedRect(pkg.x - 43, pkg.y - 45, 86, 13, 3);
      ctx.fill();
      ctx.fillStyle = "#f6d29a";
      ctx.font = "7px 'DM Mono', monospace";
      ctx.textAlign = "center";
      ctx.fillText(`E / PICK UP ${pkg.id}`, pkg.x, pkg.y - 36);
      ctx.textAlign = "left";
    }
  }

  function drawParcel(x, y, size) {
    ctx.fillStyle = "#c08a50";
    ctx.fillRect(x - size / 2, y - size / 2, size, size);
    ctx.fillStyle = "#e3bb79";
    ctx.fillRect(x - size / 2 + 1, y - size / 2 + 1, size - 2, 2);
    ctx.fillStyle = "#80603d";
    ctx.fillRect(x - 1, y - size / 2, 2, size);
    ctx.strokeStyle = "rgba(48, 36, 22, .65)";
    ctx.lineWidth = .7;
    ctx.strokeRect(x - size / 2 + .5, y - size / 2 + .5, size - 1, size - 1);
  }

  function drawCourier() {
    const { x, y } = player;
    const carriedPackages = getCarriedPackages();
    const stride = player.moving ? Math.sin(player.walkTime * 13) : 0;
    const bounce = player.moving ? Math.abs(Math.sin(player.walkTime * 13)) * 1.2 : 0;

    ctx.save();
    ctx.translate(x, y + bounce);
    ctx.rotate(player.facing);

    const shadow = ctx.createRadialGradient(0, 8, 2, 0, 8, 20);
    shadow.addColorStop(0, "rgba(5, 9, 6, .52)");
    shadow.addColorStop(1, "rgba(5, 9, 6, 0)");
    ctx.fillStyle = shadow;
    ctx.fillRect(-21, -12, 42, 38);

    if (carriedPackages.length > 0) {
      const packBob = player.moving ? Math.sin(player.walkTime * 13 + .7) * 1.5 : Math.sin(player.walkTime * 2) * .5;
      ctx.fillStyle = "#344537";
      ctx.beginPath();
      ctx.ellipse(0, 5 + packBob, 8, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      carriedPackages.forEach((pkg, index) => {
        const parcelX = -5 + (index % 3) * 5;
        const parcelY = 2 + Math.floor(index / 3) * 4 + packBob;
        drawParcel(parcelX, parcelY, 7);
      });
    }

    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#253629";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-3, 5);
    ctx.lineTo(-4 + stride * 3, 10);
    ctx.lineTo(-4 - stride * 5, 15);
    ctx.moveTo(3, 5);
    ctx.lineTo(4 - stride * 3, 10);
    ctx.lineTo(4 + stride * 5, 15);
    ctx.stroke();

    ctx.fillStyle = "#c3fa77";
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#91c957";
    ctx.fillRect(-5, -2, 10, 4);

    ctx.strokeStyle = "#9cb96f";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-6, -2);
    ctx.lineTo(-9 - stride * 3, 3);
    ctx.moveTo(6, -2);
    ctx.lineTo(9 + stride * 3, 3);
    ctx.stroke();

    ctx.fillStyle = "#ecc99b";
    ctx.beginPath();
    ctx.arc(0, -9, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#27342b";
    ctx.beginPath();
    ctx.arc(0, -10.5, 5.4, Math.PI, Math.PI * 2);
    ctx.lineTo(5, -8);
    ctx.lineTo(-5, -8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#c3fa77";
    ctx.fillRect(-4, -8, 8, 1.5);

    ctx.restore();
  }

  function draw() {
    if (!ctx || !canvas.width || !canvas.height) return;
    ctx.clearRect(0, 0, WORLD.width, WORLD.height);
    drawGround();
    drawCover();
    drawRestrictedAreas();
    cameras.forEach(drawSecurityCamera);
    guards.forEach(drawGuard);
    drawScenery();
    drawMovingObstacles();
    buildings.forEach(drawBuilding);
    drawLaserBarriers();
    deliveryZones.forEach(drawDeliveryZone);
    drawExtractionPoint();
    packages.forEach(drawPackagePickup);
    drawCourier();
  }

  function isPlayerHidden() {
    return !player.moving && Math.hypot(player.vx, player.vy) < 22 &&
      hidingSpots.some(spot => Math.hypot(player.x - spot.x, player.y - spot.y) <= spot.radius);
  }

  function isPlayerInShadow() {
    return shadowPatches.some(patch =>
      player.x >= patch.x && player.x <= patch.x + patch.w &&
      player.y >= patch.y && player.y <= patch.y + patch.h
    );
  }

  function findRestrictedArea() {
    return restrictedAreas.find(area =>
      player.x >= area.x && player.x <= area.x + area.w &&
      player.y >= area.y && player.y <= area.y + area.h
    );
  }

  function angleDifference(a, b) {
    return Math.atan2(Math.sin(a - b), Math.cos(a - b));
  }

  function hasLineOfSight(source, target) {
    const dx = target.x - source.x;
    const dy = target.y - source.y;
    const distance = Math.hypot(dx, dy);
    const steps = Math.ceil(distance / 9);
    for (let step = 1; step < steps; step++) {
      const progress = step / steps;
      if (isBlocked(source.x + dx * progress, source.y + dy * progress, 1)) return false;
    }
    return true;
  }

  function visibilityFactor(sensor) {
    if (isPlayerHidden()) return 0;
    const dx = player.x - sensor.x;
    const dy = player.y - sensor.y;
    const distance = Math.hypot(dx, dy);
    const direction = Math.atan2(dy, dx);
    const angleDelta = Math.abs(angleDifference(direction, sensor.angle));
    if (distance > sensor.range || angleDelta > sensor.fov / 2 || !hasLineOfSight(sensor, player)) return 0;

    const edgeFactor = 1 - angleDelta / (sensor.fov / 2);
    const distanceFactor = 1 - distance / sensor.range;
    const motionFactor = player.moving ? (getCargoWeight() ? 1.12 : 1.25) : .68;
    const shadowFactor = isPlayerInShadow() ? .32 : 1;
    return Math.min(1, (.35 + edgeFactor * .65) * (.5 + distanceFactor * .5) * motionFactor * shadowFactor);
  }

  function updateStealthMonitor(hidden, shadowed, restricted) {
    const band = detectionLevel >= 100 ? "alert" : detectionLevel >= 70 ? "spotted" : detectionLevel >= 25 ? "suspicious" : "clear";
    stealthMonitor.classList.remove("is-alert", "is-spotted", "is-suspicious", "is-hidden");
    stealthMonitor.classList.add(`is-${band}`);
    if (hidden) stealthMonitor.classList.add("is-hidden");
    gameFrame.classList.toggle("is-alert", band === "alert");
    detectionLabel.textContent = band === "alert" ? "FULL ALERT" : band === "spotted" ? "SPOTTED" : band === "suspicious" ? "SUSPICIOUS" : "CLEAR";
    detectionFill.style.width = `${Math.round(detectionLevel)}%`;
    detectionMeter.setAttribute("aria-valuenow", String(Math.round(detectionLevel)));
    coverStatus.textContent = hidden ? "HIDDEN / STAY STILL" : restricted ? "RESTRICTED AREA" : shadowed ? "IN SHADOW" : "EXPOSED";
  }

  function updateSecurity(delta) {
    const restricted = findRestrictedArea();
    const hidden = isPlayerHidden();
    const shadowed = isPlayerInShadow();
    const restrictedId = restricted ? restricted.id : "";
    if (restrictedId && restrictedId !== currentRestrictedArea) {
      showToast(`RESTRICTED AREA / ${restrictedId}`);
    }
    currentRestrictedArea = restrictedId;

    const time = missionElapsed;
    cameras.forEach(camera => {
      camera.angle = camera.baseAngle + Math.sin(time * camera.speed + camera.phase) * camera.sweep;
    });

    let strongestSight = 0;
    let totalSight = 0;
    guards.forEach(guard => {
      const sight = visibilityFactor(guard);
      guard.seesPlayer = sight > 0;
      strongestSight = Math.max(strongestSight, sight);
      totalSight += sight;
      if (guard.seesPlayer) {
        guard.suspicion = Math.min(100, guard.suspicion + (55 + sight * 90) * delta);
        guard.lastSeen = { x: player.x, y: player.y };
        guard.searchTimer = 7;
        if (guard.suspicion >= 35) guard.state = "chase";
      } else if (guard.state !== "chase") {
        guard.suspicion = Math.max(0, guard.suspicion - 12 * delta);
      }
    });
    cameras.forEach(camera => {
      const sight = visibilityFactor(camera);
      strongestSight = Math.max(strongestSight, sight);
      totalSight += sight;
    });
    if (strongestSight > 0 || (restricted && !hidden)) recordDetection();

    const detectorGain = totalSight > 0 ? (55 + totalSight * 90) * delta : -28 * delta;
    const restrictedGain = restricted && !hidden ? 24 * delta : 0;
    detectionLevel = Math.max(0, Math.min(100, detectionLevel + detectorGain + restrictedGain));

    if (detectionLevel >= 100 && !alarmSent) {
      alarmSent = true;
      guards.forEach(guard => {
        guard.state = "chase";
        guard.lastSeen = { x: player.x, y: player.y };
        guard.searchTimer = 5;
      });
    } else if (detectionLevel < 20) {
      alarmSent = false;
    }

    const nextBand = detectionLevel >= 100 ? "alert" : detectionLevel >= 70 ? "spotted" : detectionLevel >= 25 ? "suspicious" : "clear";
    if (nextBand !== alertBand) {
      if (nextBand === "suspicious") showToast("SECURITY SUSPICIOUS / MOVE INTO COVER");
      if (nextBand === "spotted") {
        showToast("VISION LOCK / BREAK LINE OF SIGHT");
        playSound("warning");
      }
      if (nextBand === "alert") {
        showToast("ALARM TRIGGERED / GUARDS ARE CLOSING IN");
        playSound("warning");
      }
      alertBand = nextBand;
    }
    updateStealthMonitor(hidden, shadowed, restricted);
  }

  function recordDetection() {
    everDetected = true;
    if (detectionWarningShown) return;
    detectionWarningShown = true;
    challengeBriefing.classList.add("is-detected");
    challengeStatus.textContent = "DETECTION RECORDED";
    challengeMessage.textContent = "Security has detected you. Continue to practice, but this run can no longer qualify as a clean escape.";
    playSound("warning");
  }

  function updateMovingObstacles() {
    obstacles.forEach(obstacle => {
      if (!obstacle.moving) return;
      const previousX = obstacle.x;
      const previousY = obstacle.y;
      const offset = Math.sin(missionElapsed * Math.PI * 2 / obstacle.period + obstacle.phase) * obstacle.amplitude;
      obstacle.x = obstacle.baseX + (obstacle.axis === "x" ? offset : 0);
      obstacle.y = obstacle.baseY + (obstacle.axis === "y" ? offset : 0);
      if (isPlayerBlocked(player.x, player.y)) {
        obstacle.x = previousX;
        obstacle.y = previousY;
      }
    });
  }

  function capturePlayer(guard) {
    if (player.captureCooldown > 0) return;
    const caughtAt = { x: player.x, y: player.y };
    const cargo = getCarriedPackages();
    cargo.forEach((pkg, index) => {
      pkg.status = "ground";
      pkg.condition = Math.max(0, pkg.condition - 15);
      const dropPosition = findPackageDropPosition(caughtAt, index, pkg);
      pkg.x = dropPosition.x;
      pkg.y = dropPosition.y;
    });
    player.x = 450;
    player.y = 540;
    player.vx = 0;
    player.vy = 0;
    player.captureCooldown = 2.2;
    detectionLevel = Math.min(detectionLevel, 24);
    alarmSent = false;
    guards.forEach(other => {
      other.state = "patrol";
      other.suspicion = 0;
      other.searchTimer = 0;
      other.seesPlayer = false;
    });
    updateHud();
    objectiveText.textContent = cargo.length ? "Caught · cargo dropped nearby; recover it and continue" : "Caught · back at the courier start point";
    showToast(`CAUGHT BY ${guard.id} / ${cargo.length ? "CARGO DROPPED · CONDITION DAMAGED" : "RETURNED TO START"}`);
  }

  function updateGuards(delta) {
    guards.forEach(guard => {
      if (guard.state === "chase" && !guard.seesPlayer) {
        guard.searchTimer -= delta;
        if (Math.hypot(guard.x - guard.lastSeen.x, guard.y - guard.lastSeen.y) < 20) {
          guard.searchTimer -= delta * .8;
        }
        if (guard.searchTimer <= 0) {
          guard.state = "patrol";
          guard.suspicion = 0;
        }
      }

      let target;
      if (guard.state === "chase") {
        guard.patrolPause = 0;
        target = guard.seesPlayer ? player : guard.lastSeen;
      } else {
        if (guard.patrolPause > 0) {
          guard.patrolPause = Math.max(0, guard.patrolPause - delta);
          target = guard;
        } else {
          target = guard.route[guard.routeIndex];
          if (Math.hypot(guard.x - target.x, guard.y - target.y) < 7) {
            const choices = guard.route.map((_, index) => index).filter(index => index !== guard.routeIndex);
            guard.routeIndex = choices[Math.floor(Math.random() * choices.length)];
            guard.patrolPause = .2 + Math.random() * 1.1;
            target = guard;
          }
        }
      }

      const dx = target.x - guard.x;
      const dy = target.y - guard.y;
      const distance = Math.hypot(dx, dy);
      if (distance > 1) {
        guard.angle = Math.atan2(dy, dx);
        const speed = guard.state === "chase" ? 138 : guard.speed;
        const step = Math.min(distance, speed * delta);
        const nextX = guard.x + dx / distance * step;
        const nextY = guard.y + dy / distance * step;
        if (!isBlocked(nextX, guard.y, guard.radius)) guard.x = nextX;
        if (!isBlocked(guard.x, nextY, guard.radius)) guard.y = nextY;
      }

      if (Math.hypot(player.x - guard.x, player.y - guard.y) < PLAYER_COLLISION_RADIUS + guard.radius + 2) {
        capturePlayer(guard);
      }
    });
  }

  function circleIntersectsRect(x, y, radius, rect) {
    const closestX = Math.max(rect.x, Math.min(x, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(y, rect.y + rect.h));
    return (x - closestX) ** 2 + (y - closestY) ** 2 < radius ** 2;
  }

  function isPlayerBlocked(x, y) {
    return buildings.some(building => circleIntersectsRect(x, y, PLAYER_COLLISION_RADIUS, building)) ||
      obstacles.some(obstacle => circleIntersectsRect(x, y, PLAYER_COLLISION_RADIUS, obstacle));
  }

  function isBlocked(x, y, radius = player.radius) {
    const hitsBuilding = buildings.some(({ x: bx, y: by, w, h }) =>
      x + radius > bx && x - radius < bx + w &&
      y + radius > by && y - radius < by + h
    );
    const hitsObstacle = obstacles.some(({ x: ox, y: oy, w, h }) =>
      x + radius > ox && x - radius < ox + w &&
      y + radius > oy && y - radius < oy + h
    );
    return hitsBuilding || hitsObstacle;
  }

  function findPackageDropPosition(origin, packageIndex, droppedPackage) {
    const occupiedByPackage = (x, y) => packages.some(other =>
      other !== droppedPackage && other.status === "ground" && Math.hypot(other.x - x, other.y - y) < 16
    );
    const angleOffset = packageIndex * Math.PI / 4;
    for (let radius = 18; radius <= 126; radius += 18) {
      for (let direction = 0; direction < 8; direction++) {
        const angle = angleOffset + direction * Math.PI / 4;
        const x = Math.max(48, Math.min(WORLD.width - 48, origin.x + Math.cos(angle) * radius));
        const y = Math.max(48, Math.min(WORLD.height - 24, origin.y + Math.sin(angle) * radius));
        if (!isBlocked(x, y, 7) && !occupiedByPackage(x, y)) {
          return { x, y };
        }
      }
    }

    for (let y = 48; y <= WORLD.height - 24; y += 18) {
      for (let x = 48; x <= WORLD.width - 48; x += 18) {
        if (!isBlocked(x, y, 7) && !packages.some(pkg =>
          pkg.status === "ground" && Math.hypot(pkg.x - x, pkg.y - y) < 16
        )) return { x, y };
      }
    }

    return { x: 450 + (packageIndex % 3) * 8, y: 540 };
  }

  function pointSegmentDistance(px, py, ax, ay, bx, by) {
    const dx = bx - ax;
    const dy = by - ay;
    const lengthSquared = dx * dx + dy * dy;
    const progress = lengthSquared ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSquared)) : 0;
    return Math.hypot(px - (ax + progress * dx), py - (ay + progress * dy));
  }

  function segmentsIntersect(ax, ay, bx, by, cx, cy, dx, dy) {
    const orientation = (px, py, qx, qy, rx, ry) => (qy - py) * (rx - qx) - (qx - px) * (ry - qy);
    const onSegment = (px, py, qx, qy, rx, ry) =>
      qx <= Math.max(px, rx) && qx >= Math.min(px, rx) &&
      qy <= Math.max(py, ry) && qy >= Math.min(py, ry);
    const first = orientation(ax, ay, bx, by, cx, cy);
    const second = orientation(ax, ay, bx, by, dx, dy);
    const third = orientation(cx, cy, dx, dy, ax, ay);
    const fourth = orientation(cx, cy, dx, dy, bx, by);
    if (((first > 0 && second < 0) || (first < 0 && second > 0)) &&
        ((third > 0 && fourth < 0) || (third < 0 && fourth > 0))) return true;
    return (first === 0 && onSegment(ax, ay, cx, cy, bx, by)) ||
      (second === 0 && onSegment(ax, ay, dx, dy, bx, by)) ||
      (third === 0 && onSegment(cx, cy, ax, ay, dx, dy)) ||
      (fourth === 0 && onSegment(cx, cy, bx, by, dx, dy));
  }

  function activeLaserContact(fromX, fromY, toX, toY) {
    const clearance = PLAYER_COLLISION_RADIUS + 2;
    return laserBarriers.find(laser => isLaserActive(laser) && (
      segmentsIntersect(fromX, fromY, toX, toY, laser.x1, laser.y1, laser.x2, laser.y2) ||
      pointSegmentDistance(fromX, fromY, laser.x1, laser.y1, laser.x2, laser.y2) <= clearance ||
      pointSegmentDistance(toX, toY, laser.x1, laser.y1, laser.x2, laser.y2) <= clearance
    ));
  }

  function damageCargo(impactSpeed) {
    const cargo = getCarriedPackages();
    if (!cargo.length || impactSpeed < 145 || player.impactCooldown > 0) return;

    const baseDamage = Math.max(1, Math.round((impactSpeed - 125) / 35));
    cargo.forEach(pkg => {
      const damage = Math.ceil(baseDamage * (1 + pkg.weight * .05));
      pkg.condition = Math.max(0, pkg.condition - damage);
    });
    player.impactCooldown = .55;
    updateHud();
    showToast(`HARD IMPACT / CARGO CONDITION ${cargo.map(pkg => `${pkg.condition}%`).join(" · ")}`);
  }

  function update(delta) {
    if (gameState !== "playing" || completed || missionExpired || missionFailed) return;
    timeRemaining = Math.max(0, timeRemaining - delta);
    const timerText = formatTime(timeRemaining);
    if (missionTimer.textContent !== timerText) missionTimer.textContent = timerText;
    if (timeRemaining <= 0) {
      missionExpired = true;
      missionFailed = true;
      challengeStatus.textContent = "TIME EXPIRED";
      challengeMessage.textContent = `Lockdown sealed the site. Restart Level ${currentLevel} and find a faster, undetected route.`;
      showToast(`COUNTDOWN EXPIRED / RESTART LEVEL ${currentLevel}`, 0);
      playSound("failure");
      showGameOver("The countdown expired and lockdown sealed the site.");
      return;
    }

    missionElapsed += delta;
    updateMovingObstacles();
    player.impactCooldown = Math.max(0, player.impactCooldown - delta);
    player.captureCooldown = Math.max(0, player.captureCooldown - delta);
    let dx = 0;
    let dy = 0;
    if (keys.has("arrowleft") || keys.has("a")) dx--;
    if (keys.has("arrowright") || keys.has("d")) dx++;
    if (keys.has("arrowup") || keys.has("w")) dy--;
    if (keys.has("arrowdown") || keys.has("s")) dy++;

    if (dx || dy) {
      const length = Math.hypot(dx, dy);
      dx /= length;
      dy /= length;
    }

    const blend = 1 - Math.exp(-14 * delta);
    const effectiveSpeed = player.speed / (1 + getCargoWeight() * .04);
    player.vx += ((dx * effectiveSpeed) - player.vx) * blend;
    player.vy += ((dy * effectiveSpeed) - player.vy) * blend;
    const oldX = player.x;
    const oldY = player.y;
    const impactSpeed = Math.hypot(player.vx, player.vy);
    const rawX = player.x + player.vx * delta;
    const rawY = player.y + player.vy * delta;
    const nextX = Math.max(PLAYER_COLLISION_RADIUS + 3, Math.min(WORLD.width - PLAYER_COLLISION_RADIUS - 3, rawX));
    const nextY = Math.max(PLAYER_COLLISION_RADIUS + 3, Math.min(WORLD.height - PLAYER_COLLISION_RADIUS - 3, rawY));
    let collided = nextX !== rawX || nextY !== rawY;

    const laserHit = activeLaserContact(oldX, oldY, nextX, nextY);
    if (laserHit) {
      player.vx = 0;
      player.vy = 0;
      collided = true;
      recordDetection();
      detectionLevel = 100;
      alarmSent = true;
      guards.forEach(guard => {
        guard.state = "chase";
        guard.lastSeen = { x: player.x, y: player.y };
        guard.searchTimer = 7;
      });
      if (!laserAlarmSent) showToast("LASER TRIP / FULL SECURITY ALERT");
      laserAlarmSent = true;
    } else {
      laserAlarmSent = false;
    }

    if (laserHit) {
      player.vx = 0;
      player.vy = 0;
    } else if (isPlayerBlocked(nextX, player.y)) {
      player.vx = 0;
      collided = true;
    } else {
      player.x = nextX;
    }
    if (!laserHit && isPlayerBlocked(player.x, nextY)) {
      player.vy = 0;
      collided = true;
    } else if (!laserHit) {
      player.y = nextY;
    }
    if (collided) damageCargo(impactSpeed);

    if ((dx || dy) && (player.vx || player.vy)) {
      player.facing = Math.atan2(dy || player.vy, dx || player.vx) + Math.PI / 2;
    }
    player.moving = Math.hypot(player.x - oldX, player.y - oldY) > 0.03;
    if (player.moving) {
      player.walkTime += delta;
      footstepTimer += delta;
      if (footstepTimer >= .34) {
        footstepTimer = 0;
        playSound("footstep");
      }
    } else {
      footstepTimer = 0;
    }
    updateSecurity(delta);
    updateGuards(delta);
  }

  function showToast(message, duration = 1800) {
    toast.textContent = message;
    toast.classList.add("visible");
    window.clearTimeout(toastTimer);
    if (duration > 0) {
      toastTimer = window.setTimeout(() => toast.classList.remove("visible"), duration);
    }
  }

  function initializeAudio() {
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) {
      showToast("WEB AUDIO IS NOT AVAILABLE IN THIS BROWSER");
      return false;
    }

    if (!audioContext) {
      audioContext = new AudioContextConstructor();
      musicGain = audioContext.createGain();
      musicGain.gain.value = 0;
      musicGain.connect(audioContext.destination);
      sfxGain = audioContext.createGain();
      sfxGain.gain.value = 0;
      sfxGain.connect(audioContext.destination);

      musicOscillator = audioContext.createOscillator();
      musicOscillator.type = "triangle";
      musicOscillator.frequency.value = 110;
      musicOscillator.connect(musicGain);
      musicOscillator.start();

      musicHarmonyOscillator = audioContext.createOscillator();
      musicHarmonyOscillator.type = "sine";
      musicHarmonyOscillator.frequency.value = 164.81;
      musicHarmonyOscillator.connect(musicGain);
      musicHarmonyOscillator.start();
    }

    if (audioContext.state === "suspended") {
      audioContext.resume().catch(() => showToast("AUDIO PLAYBACK IS BLOCKED BY THE BROWSER"));
    }
    updateAudioVolumes();
    return true;
  }

  function updateAudioVolumes() {
    if (!audioContext) return;
    const now = audioContext.currentTime;
    musicGain.gain.setTargetAtTime(musicEnabled ? musicLevel * .12 : 0, now, .08);
    sfxGain.gain.setTargetAtTime(sfxEnabled ? sfxLevel : 0, now, .05);
  }

  function startAmbientMusic() {
    if (!musicEnabled || !initializeAudio()) return;
    if (musicInterval) return;
    const notes = [110, 130.81, 146.83, 98, 123.47, 164.81, 146.83, 82.41];
    musicInterval = window.setInterval(() => {
      if (!audioContext || !musicEnabled) return;
      const note = notes[musicNoteIndex % notes.length];
      const now = audioContext.currentTime;
      musicOscillator.frequency.setTargetAtTime(note, now, .22);
      musicHarmonyOscillator.frequency.setTargetAtTime(note * 1.5, now, .3);
      musicNoteIndex++;
    }, 1050);
  }

  function playTone(frequency, duration, waveform, volume, delay = 0) {
    if (!sfxEnabled || !audioContext || !sfxGain) return;
    const startAt = audioContext.currentTime + delay;
    const oscillator = audioContext.createOscillator();
    const envelope = audioContext.createGain();
    oscillator.type = waveform;
    oscillator.frequency.setValueAtTime(frequency, startAt);
    envelope.gain.setValueAtTime(.0001, startAt);
    envelope.gain.exponentialRampToValueAtTime(Math.max(.0002, volume), startAt + .012);
    envelope.gain.exponentialRampToValueAtTime(.0001, startAt + duration);
    oscillator.connect(envelope);
    envelope.connect(sfxGain);
    oscillator.start(startAt);
    oscillator.stop(startAt + duration + .02);
  }

  function playSound(effect) {
    if (!sfxEnabled || !audioContext) return;
    if (effect === "footstep") {
      playTone(footstepIndex++ % 2 ? 118 : 91, .07, "triangle", .19);
    } else if (effect === "pickup") {
      playTone(440, .12, "sine", .2);
      playTone(660, .16, "sine", .18, .07);
    } else if (effect === "delivery") {
      playTone(392, .18, "triangle", .23);
      playTone(494, .2, "triangle", .21, .08);
      playTone(587, .3, "sine", .19, .16);
    } else if (effect === "warning") {
      playTone(740, .12, "square", .15);
      playTone(560, .15, "square", .17, .16);
      playTone(740, .22, "square", .17, .36);
    } else if (effect === "failure") {
      playTone(294, .24, "triangle", .2);
      playTone(220, .36, "triangle", .17, .18);
    } else if (effect === "victory") {
      playTone(392, .18, "sine", .2);
      playTone(494, .18, "sine", .2, .12);
      playTone(587, .2, "sine", .2, .24);
      playTone(784, .38, "sine", .2, .36);
    } else if (effect === "ui") {
      playTone(520, .06, "sine", .1);
    }
  }

  function showGameOver(message) {
    gameState = "gameover";
    keys.clear();
    document.getElementById("gameover-summary").textContent = message;
    document.getElementById("failed-score").textContent = String(score).padStart(6, "0");
    showPanel(gameoverScreen);
  }

  function showVictory() {
    score += Math.ceil(timeRemaining) * 5 + currentLevel * 250;
    updateHud();
    gameState = "victory";
    keys.clear();
    document.getElementById("victory-summary").textContent =
      `Level ${currentLevel} cleared in ${formatTime(LEVEL_PRESETS[currentLevel].time - timeRemaining)} with every parcel secured and no detection.`;
    document.getElementById("final-score").textContent = String(score).padStart(6, "0");
    playSound("victory");
    showPanel(victoryScreen);
  }

  function startLevel(level) {
    if (!applyLevel(level)) return;
    score = 0;
    resetGame();
    gameState = "playing";
    hideOverlay();
    initializeAudio();
    startAmbientMusic();
  }

  function restartLevel() {
    score = 0;
    resetGame();
    gameState = "playing";
    hideOverlay();
    initializeAudio();
    startAmbientMusic();
  }

  function returnToMainMenu() {
    keys.clear();
    gameState = "start";
    showPanel(startScreen);
  }

  function interact() {
    if (gameState !== "playing") return;
    if (missionExpired || missionFailed) {
      showToast(`CHALLENGE FAILED / RESTART LEVEL ${currentLevel}`, 0);
      return;
    }
    if (completed) {
      return;
    }

    if (packages.every(pkg => pkg.status === "delivered") &&
        Math.hypot(player.x - extractionPoint.x, player.y - extractionPoint.y) < 30) {
      if (everDetected) {
        missionFailed = true;
        challengeBriefing.classList.add("is-detected");
        challengeStatus.textContent = "ESCAPE FAILED / DETECTED";
        challengeMessage.textContent = "You reached extraction, but security detected you during the run. Restart and complete the entire route unseen.";
        objectiveText.textContent = `LEVEL ${currentLevel} FAILED — detection prevents a clean escape`;
        showToast("EXTRACTION REACHED / CLEAN RUN FAILED", 0);
        playSound("failure");
        showGameOver("The courier reached extraction, but security detected the operation.");
      } else {
        completed = true;
        challengeBriefing.classList.add("is-clear");
        challengeStatus.textContent = "CLEAN ESCAPE / LEVEL CLEAR";
        challengeMessage.textContent = `All ${packages.length} packages secured and the site cleared without detection.`;
        objectiveText.textContent = `LEVEL ${currentLevel} CLEAR — all deliveries secured, clean escape confirmed`;
        showToast(`LEVEL ${currentLevel} CLEAR / CLEAN ESCAPE`, 0);
        showVictory();
      }
      draw();
      return;
    }

    const pickup = packages.find(pkg => pkg.status === "ground" && Math.hypot(player.x - pkg.x, player.y - pkg.y) < 25);
    if (pickup) {
      pickup.status = "carried";
      score += 100;
      updateHud();
      objectiveText.textContent = `${pickup.id} collected · ${packages.filter(pkg => pkg.status !== "ground").length}/${packages.length} secured`;
      showToast(`PICKED UP ${pickup.id} / ${pickup.weight.toFixed(1)} KG`);
      playSound("pickup");
      if (!secureAreaUnlocked && packages.every(pkg => pkg.status !== "ground")) {
        secureAreaUnlocked = true;
        challengeStatus.textContent = "SECURE AREA UNLOCKED";
        challengeMessage.textContent = everDetected
          ? `All ${packages.length} packages collected. The high-security drop is open, but detection has voided the clean run.`
          : `All ${packages.length} packages collected. Deliver the full load, then reach extraction unseen.`;
        objectiveText.textContent = `HIGH-SECURITY DROP UNLOCKED — bring all ${packages.length} packages to the marked zone`;
        showToast(`ALL ${packages.length} PACKAGES COLLECTED / HIGH-SECURITY DROP UNLOCKED`);
        playSound("delivery");
      }
      draw();
      return;
    }

    const zoneIndex = deliveryZones.findIndex(zone => Math.hypot(player.x - zone.x, player.y - zone.y) < 36);
    if (zoneIndex < 0) {
      showToast("MOVE CLOSE TO A PACKAGE OR THE SECURE DROP");
      return;
    }

    if (!secureAreaUnlocked) {
      showToast(`HIGH-SECURITY DROP LOCKED / COLLECT ALL ${packages.length} PACKAGES`);
      return;
    }

    const cargo = getCarriedPackages();
    const matchingCargo = cargo.filter(pkg => pkg.destination === zoneIndex);
    if (!matchingCargo.length) {
      showToast(`NO CARGO TO SECURE / COLLECT ALL ${packages.length} PACKAGES FIRST`);
      return;
    }

    matchingCargo.forEach(pkg => { pkg.status = "delivered"; });
    const deliveryCondition = Math.round(matchingCargo.reduce((sum, pkg) => sum + pkg.condition, 0) / matchingCargo.length);
    score += matchingCargo.length * 250 + deliveryCondition;
    updateHud();
    showToast(`SECURE DROP ACCEPTED / ${matchingCargo.length} PACKAGES / ${deliveryCondition}% CONDITION`);
    playSound("delivery");

    if (packages.every(pkg => pkg.status === "delivered")) {
      challengeStatus.textContent = everDetected ? "DROP COMPLETE / RUN COMPROMISED" : "DROP COMPLETE / ESCAPE";
      challengeMessage.textContent = everDetected
        ? "All packages are secured. Reach extraction to finish, but security detection has voided the clean run."
        : `All packages are secured. Reach the extraction marker unseen to clear Level ${currentLevel}.`;
      objectiveText.textContent = "ALL PACKAGES SECURED — reach the extraction point and press E";
      showToast(`ALL ${packages.length} SECURED / REACH EXTRACTION`);
    } else {
      objectiveText.textContent = `SECURE DROP ${packages.filter(pkg => pkg.status === "delivered").length}/${packages.length} · collect and deliver every package`;
    }
    draw();
  }

  function resetGame() {
    keys.clear();
    player.x = 450;
    player.y = 540;
    player.facing = 0;
    player.walkTime = 0;
    player.moving = false;
    player.vx = 0;
    player.vy = 0;
    player.impactCooldown = 0;
    player.captureCooldown = 0;
    packages.forEach(pkg => {
      pkg.status = "ground";
      pkg.condition = 100;
    });
    guards.forEach(guard => {
      const start = guard.route[0];
      guard.x = start.x;
      guard.y = start.y;
      guard.routeIndex = 1;
      guard.angle = 0;
      guard.state = "patrol";
      guard.suspicion = 0;
      guard.lastSeen = { x: start.x, y: start.y };
      guard.searchTimer = 0;
      guard.seesPlayer = false;
      guard.patrolPause = 0;
    });
    completed = false;
    missionExpired = false;
    missionFailed = false;
    timeRemaining = LEVEL_PRESETS[currentLevel].time;
    missionElapsed = 0;
    score = 0;
    missionTimer.textContent = formatTime(timeRemaining);
    everDetected = false;
    detectionWarningShown = false;
    secureAreaUnlocked = false;
    laserAlarmSent = false;
    challengeBriefing.classList.remove("is-detected", "is-clear");
    challengeStatus.textContent = "PLAN YOUR ROUTE";
    challengeMessage.textContent = `${LEVEL_PRESETS[currentLevel].description} Collect all ${packages.length} parcels, secure the drop, and escape without detection.`;
    obstacles.forEach(obstacle => {
      if (!obstacle.moving) return;
      obstacle.x = obstacle.baseX;
      obstacle.y = obstacle.baseY;
    });
    cameras.forEach(camera => { camera.angle = camera.baseAngle; });
    detectionLevel = 0;
    currentRestrictedArea = "";
    alertBand = "clear";
    alarmSent = false;
    updateHud();
    updateStealthMonitor(false, false, false);
    objectiveText.textContent = `OBJECTIVE — Collect all ${packages.length} packages to unlock the secure delivery area`;
    footstepTimer = 0;
    window.clearTimeout(toastTimer);
    toast.classList.remove("visible");
    toast.textContent = "";
    draw();
  }

  function frame(timestamp) {
    const delta = Math.min((timestamp - lastTime) / 1000 || 0, 0.04);
    lastTime = timestamp;
    update(delta);
    draw();
    animationId = window.requestAnimationFrame(frame);
  }

  document.getElementById("start-button").addEventListener("click", () => startLevel(currentLevel));
  document.getElementById("home-link").addEventListener("click", event => {
    event.preventDefault();
    returnToMainMenu();
  });
  document.getElementById("open-level-select").addEventListener("click", () => openLevelSelect("start"));
  document.getElementById("open-level-select-pause").addEventListener("click", () => openLevelSelect("paused"));
  document.getElementById("levels-back-button").addEventListener("click", () => {
    gameState = levelSelectReturn;
    showPanel(levelSelectReturn === "paused" ? pauseScreen : startScreen);
  });
  document.querySelectorAll(".level-option").forEach(button => {
    button.addEventListener("click", () => startLevel(Number(button.dataset.level)));
  });
  document.getElementById("open-settings-start").addEventListener("click", () => openSettings("start", "start"));
  document.getElementById("open-settings-pause").addEventListener("click", () => openSettings("pause", "paused"));
  document.getElementById("settings-back-button").addEventListener("click", () => {
    gameState = settingsReturnState;
    showPanel(settingsReturnPanel === "pause" ? pauseScreen : startScreen);
  });
  document.getElementById("resume-button").addEventListener("click", resumeGame);
  document.getElementById("restart-pause-button").addEventListener("click", restartLevel);
  document.getElementById("victory-restart-button").addEventListener("click", restartLevel);
  document.getElementById("gameover-restart-button").addEventListener("click", restartLevel);
  document.getElementById("victory-levels-button").addEventListener("click", () => openLevelSelect("start"));
  document.getElementById("gameover-levels-button").addEventListener("click", () => openLevelSelect("start"));
  document.getElementById("victory-menu-button").addEventListener("click", returnToMainMenu);
  document.getElementById("gameover-menu-button").addEventListener("click", returnToMainMenu);
  document.getElementById("pause-button").addEventListener("click", pauseGame);
  resetButton.addEventListener("click", restartLevel);

  musicToggle.addEventListener("click", () => {
    musicEnabled = !musicEnabled;
    musicToggle.setAttribute("aria-pressed", String(musicEnabled));
    musicToggle.textContent = musicEnabled ? "ON" : "OFF";
    if (musicEnabled) startAmbientMusic();
    else updateAudioVolumes();
  });
  sfxToggle.addEventListener("click", () => {
    sfxEnabled = !sfxEnabled;
    sfxToggle.setAttribute("aria-pressed", String(sfxEnabled));
    sfxToggle.textContent = sfxEnabled ? "ON" : "OFF";
    if (sfxEnabled) initializeAudio();
    updateAudioVolumes();
  });
  musicVolume.addEventListener("input", () => {
    musicLevel = Number(musicVolume.value) / 100;
    musicVolume.nextElementSibling.textContent = `${musicVolume.value}%`;
    updateAudioVolumes();
  });
  sfxVolume.addEventListener("input", () => {
    sfxLevel = Number(sfxVolume.value) / 100;
    sfxVolume.nextElementSibling.textContent = `${sfxVolume.value}%`;
    updateAudioVolumes();
  });

  window.addEventListener("keydown", event => {
    const key = event.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key) && gameState === "playing") event.preventDefault();
    if (key === "escape" || key === "p") {
      if (gameState === "playing") pauseGame();
      else if (gameState === "paused") resumeGame();
      else if (gameState === "menu" && settingsScreen.hidden === false) document.getElementById("settings-back-button").click();
      else if (gameState === "menu" && levelsScreen.hidden === false) document.getElementById("levels-back-button").click();
      else if (gameState === "victory" || gameState === "gameover") returnToMainMenu();
      return;
    }
    if (gameState !== "playing") return;
    if (key === "e" && !event.repeat) interact();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"].includes(key)) keys.add(key);
  });
  window.addEventListener("keyup", event => keys.delete(event.key.toLowerCase()));
  window.addEventListener("blur", () => keys.clear());
  window.addEventListener("resize", resizeCanvas);
  updateHud();
  missionTimer.textContent = formatTime(timeRemaining);
  updateStealthMonitor(false, false, false);
  speedControl.addEventListener("input", () => {
    player.speed = Number(speedControl.value);
    speedValue.value = speedControl.value;
    speedValue.textContent = speedControl.value;
  });

  showPanel(startScreen);
  resizeCanvas();
  animationId = window.requestAnimationFrame(frame);

  window.addEventListener("pagehide", () => {
    window.cancelAnimationFrame(animationId);
    window.clearTimeout(toastTimer);
    window.clearInterval(musicInterval);
    if (audioContext) audioContext.close();
  }, { once: true });
})();
