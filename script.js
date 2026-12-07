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

  const WORLD = { width: 1000, height: 562.5 };
  const keys = new Set();
  const buildings = [
    { x: 52, y: 48, w: 276, h: 184, name: "NORTH STORAGE", number: "01", color: "#39483d" },
    { x: 672, y: 48, w: 276, h: 184, name: "COLD DEPOT", number: "02", color: "#3d4940" },
    { x: 52, y: 382, w: 296, h: 142, name: "FREIGHT OFFICE", number: "", color: "#3b493d" },
    { x: 652, y: 382, w: 296, h: 142, name: "LOADING BAY", number: "", color: "#414b3f" }
  ];
  const deliveryZones = [
    { id: "A", x: 375, y: 300, label: "NORTH STORAGE" },
    { id: "B", x: 625, y: 300, label: "COLD DEPOT" },
    { id: "C", x: 565, y: 370, label: "LOADING BAY" }
  ];
  const packages = [
    { id: "PKG-01", x: 500, y: 520, weight: 1.8, destination: 2, condition: 100, status: "ground" },
    { id: "PKG-02", x: 235, y: 304, weight: 2.2, destination: 0, condition: 100, status: "ground" },
    { id: "PKG-03", x: 780, y: 360, weight: 2.5, destination: 1, condition: 100, status: "ground" },
    { id: "PKG-04", x: 390, y: 235, weight: 2.8, destination: 0, condition: 100, status: "ground" },
    { id: "PKG-05", x: 640, y: 355, weight: 3.1, destination: 2, condition: 100, status: "ground" }
  ];
  const obstacles = [
    { x: 27, y: 269, w: 15, h: 11 },
    { x: 950, y: 364, w: 15, h: 11 },
    { x: 373, y: 364, w: 15, h: 11 },
    { x: 390, y: 273, w: 20, h: 15, moving: true, baseX: 390, baseY: 273, axis: "x", amplitude: 48, period: 4.2, phase: 0 },
    { x: 590, y: 322, w: 20, h: 15, moving: true, baseX: 590, baseY: 322, axis: "y", amplitude: 24, period: 3.1, phase: 1.4 }
  ];
  const hidingSpots = [
    { x: 402, y: 240, radius: 19 },
    { x: 640, y: 355, radius: 18 }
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
      routeIndex: 1, lastSeen: { x: 350, y: 92 }, searchTimer: 0, seesPlayer: false
    },
    {
      id: "G-02", x: 700, y: 304, radius: 9, angle: Math.PI, speed: 46, range: 185, fov: 1.2, state: "patrol", suspicion: 0,
      route: [{ x: 700, y: 304 }, { x: 930, y: 304 }],
      routeIndex: 1, lastSeen: { x: 700, y: 304 }, searchTimer: 0, seesPlayer: false
    },
    {
      id: "G-03", x: 585, y: 398, radius: 9, angle: 0, speed: 39, range: 170, fov: 1.05, state: "patrol", suspicion: 0,
      route: [{ x: 585, y: 398 }, { x: 640, y: 398 }, { x: 640, y: 510 }, { x: 585, y: 510 }],
      routeIndex: 1, lastSeen: { x: 585, y: 398 }, searchTimer: 0, seesPlayer: false
    }
  ];
  const cameras = [
    { x: 330, y: 240, baseAngle: 0, angle: 0, sweep: .3, phase: 0, range: 220, fov: 1.05 },
    { x: 670, y: 240, baseAngle: Math.PI, angle: Math.PI, sweep: .3, phase: 1.4, range: 220, fov: 1.05 },
    { x: 500, y: 64, baseAngle: Math.PI / 2, angle: Math.PI / 2, sweep: .22, phase: 2.2, range: 230, fov: .95 },
    { x: 650, y: 382, baseAngle: Math.PI, angle: Math.PI, sweep: .38, phase: 3.7, range: 190, fov: 1.05 }
  ];
  const player = {
    x: 500, y: 500, radius: 10, speed: Number(speedControl.value),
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
  let timeRemaining = 180;
  let missionElapsed = 0;
  let missionExpired = false;
  let missionFailed = false;
  let everDetected = false;
  let detectionWarningShown = false;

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
    const groundCount = packages.filter(pkg => pkg.status === "ground").length;
    const carried = getCarriedPackages();
    const averageCondition = Math.round(packages.reduce((total, pkg) => total + pkg.condition, 0) / packages.length);
    const conditionText = averageCondition >= 95 ? "INTACT" : averageCondition >= 75 ? "GOOD" : averageCondition >= 45 ? "SCUFFED" : "DAMAGED";

    deliveryCount.innerHTML = `${String(deliveredCount).padStart(2, "0")} <small>/ ${String(packages.length).padStart(2, "0")}</small>`;
    cargoWeightLabel.textContent = getCargoWeight().toFixed(1);
    cargoConditionLabel.classList.toggle("is-worn", averageCondition < 95 && averageCondition >= 45);
    cargoConditionLabel.classList.toggle("is-damaged", averageCondition < 45);
    cargoConditionLabel.querySelector("b").textContent = `${averageCondition}% ${conditionText}`;
    packageTracker.textContent = `GROUND ${String(groundCount).padStart(2, "0")} · CARRY ${String(carried.length).padStart(2, "0")} · DELIVERED ${String(deliveredCount).padStart(2, "0")}`;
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
    const active = deliveredCount < assigned.length;
    const pulse = 0.5 + Math.sin(performance.now() / 360 + index) * 0.14;
    ctx.save();
    ctx.globalAlpha = active ? pulse : .2;
    ctx.strokeStyle = active ? "#c3fa77" : "#788774";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(zone.x, zone.y, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(zone.x, zone.y, 10, 0, Math.PI * 2);
    ctx.fillStyle = active ? "rgba(195, 250, 119, .14)" : "rgba(131, 150, 121, .35)";
    ctx.fill();
    ctx.strokeStyle = active ? "#d9ff9d" : "#879681";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(zone.x, zone.y, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = active ? "#e6ffc4" : "#9aa794";
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = active ? "rgba(211, 231, 195, .76)" : "rgba(151, 164, 146, .52)";
    ctx.font = "7px 'DM Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText(`ZONE ${zone.id}  ${deliveredCount}/${assigned.length}`, zone.x, zone.y + 35);
    ctx.textAlign = "left";

    if (Math.hypot(player.x - zone.x, player.y - zone.y) < 52) {
      const matching = packages.filter(pkg => pkg.status === "carried" && pkg.destination === index).length;
      ctx.fillStyle = "rgba(10, 16, 11, .88)";
      roundedRect(zone.x - 62, zone.y - 47, 124, 17, 3);
      ctx.fill();
      ctx.fillStyle = "#d4f7a4";
      ctx.font = "8px 'DM Mono', monospace";
      ctx.textAlign = "center";
      ctx.fillText(matching ? `E / DELIVER ${matching}` : `ZONE ${zone.id} / NO MATCHING CARGO`, zone.x, zone.y - 35);
      ctx.textAlign = "left";
    }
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
      carriedPackages.slice(0, 6).forEach((pkg, index) => {
        const parcelX = -5 + (index % 3) * 5;
        const parcelY = 3 + Math.floor(index / 3) * 5 + packBob;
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
    deliveryZones.forEach(drawDeliveryZone);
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
      camera.angle = camera.baseAngle + Math.sin(time * .65 + camera.phase) * camera.sweep;
    });

    let strongestSight = 0;
    let totalSight = 0;
    guards.forEach(guard => {
      const sight = visibilityFactor(guard);
      guard.seesPlayer = sight > 0;
      strongestSight = Math.max(strongestSight, sight);
      totalSight += sight;
      if (guard.seesPlayer) {
        guard.suspicion = Math.min(100, guard.suspicion + (36 + sight * 76) * delta);
        guard.lastSeen = { x: player.x, y: player.y };
        guard.searchTimer = 5;
        if (guard.suspicion >= 50) guard.state = "chase";
      } else if (guard.state !== "chase") {
        guard.suspicion = Math.max(0, guard.suspicion - 12 * delta);
      }
    });
    cameras.forEach(camera => {
      const sight = visibilityFactor(camera);
      strongestSight = Math.max(strongestSight, sight);
      totalSight += sight;
    });
    if (strongestSight > 0 || restricted) {
      everDetected = true;
      if (!detectionWarningShown) {
        detectionWarningShown = true;
        challengeBriefing.classList.add("is-detected");
        challengeStatus.textContent = "DETECTION RECORDED";
        challengeMessage.textContent = "Security has seen you. Finish the route for practice, then restart to qualify for a clean delivery.";
      }
    }

    const detectorGain = totalSight > 0 ? (38 + totalSight * 64) * delta : -32 * delta;
    const restrictedGain = restricted && !hidden ? 18 * delta : 0;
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
      if (nextBand === "spotted") showToast("VISION LOCK / BREAK LINE OF SIGHT");
      if (nextBand === "alert") showToast("ALARM TRIGGERED / GUARDS ARE CLOSING IN");
      alertBand = nextBand;
    }
    updateStealthMonitor(hidden, shadowed, restricted);
  }

  function updateMovingObstacles() {
    obstacles.forEach(obstacle => {
      if (!obstacle.moving) return;
      const previousX = obstacle.x;
      const previousY = obstacle.y;
      const offset = Math.sin(missionElapsed * Math.PI * 2 / obstacle.period + obstacle.phase) * obstacle.amplitude;
      obstacle.x = obstacle.baseX + (obstacle.axis === "x" ? offset : 0);
      obstacle.y = obstacle.baseY + (obstacle.axis === "y" ? offset : 0);
      if (isBlocked(player.x, player.y, player.radius)) {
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
      pkg.x = Math.max(18, Math.min(WORLD.width - 18, caughtAt.x + (index % 3 - 1) * 17));
      pkg.y = Math.max(18, Math.min(WORLD.height - 18, caughtAt.y + (Math.floor(index / 3) - .5) * 17));
    });
    player.x = 500;
    player.y = 500;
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
        target = guard.seesPlayer ? player : guard.lastSeen;
      } else {
        target = guard.route[guard.routeIndex];
        if (Math.hypot(guard.x - target.x, guard.y - target.y) < 7) {
          guard.routeIndex = (guard.routeIndex + 1) % guard.route.length;
          target = guard.route[guard.routeIndex];
        }
      }

      const dx = target.x - guard.x;
      const dy = target.y - guard.y;
      const distance = Math.hypot(dx, dy);
      if (distance > 1) {
        guard.angle = Math.atan2(dy, dx);
        const speed = guard.state === "chase" ? 94 : guard.speed;
        const step = Math.min(distance, speed * delta);
        const nextX = guard.x + dx / distance * step;
        const nextY = guard.y + dy / distance * step;
        if (!isBlocked(nextX, guard.y, guard.radius)) guard.x = nextX;
        if (!isBlocked(guard.x, nextY, guard.radius)) guard.y = nextY;
      }

      if (Math.hypot(player.x - guard.x, player.y - guard.y) < player.radius + guard.radius + 2) {
        capturePlayer(guard);
      }
    });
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
    if (completed || missionExpired || missionFailed) return;
    timeRemaining = Math.max(0, timeRemaining - delta);
    const timerText = formatTime(timeRemaining);
    if (missionTimer.textContent !== timerText) missionTimer.textContent = timerText;
    if (timeRemaining <= 0) {
      missionExpired = true;
      missionFailed = true;
      challengeStatus.textContent = "TIME EXPIRED";
      challengeMessage.textContent = "The security window closed. Restart Level 2 and plan a faster route.";
      showToast("COUNTDOWN EXPIRED / RESTART LEVEL 2", 0);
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
    const nextX = Math.max(player.radius + 3, Math.min(WORLD.width - player.radius - 3, rawX));
    const nextY = Math.max(player.radius + 3, Math.min(WORLD.height - player.radius - 3, rawY));
    let collided = nextX !== rawX || nextY !== rawY;

    if (isBlocked(nextX, player.y)) {
      player.vx = 0;
      collided = true;
    } else {
      player.x = nextX;
    }
    if (isBlocked(player.x, nextY)) {
      player.vy = 0;
      collided = true;
    } else {
      player.y = nextY;
    }
    if (collided) damageCargo(impactSpeed);

    if ((dx || dy) && (player.vx || player.vy)) {
      player.facing = Math.atan2(dy || player.vy, dx || player.vx) + Math.PI / 2;
    }
    player.moving = Math.hypot(player.x - oldX, player.y - oldY) > 0.03;
    if (player.moving) player.walkTime += delta;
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

  function interact() {
    if (missionExpired || missionFailed) {
      showToast("CHALLENGE FAILED / RESTART LEVEL 2", 0);
      return;
    }
    if (completed) {
      resetGame();
      return;
    }

    const pickup = packages.find(pkg => pkg.status === "ground" && Math.hypot(player.x - pkg.x, player.y - pkg.y) < 25);
    if (pickup) {
      pickup.status = "carried";
      updateHud();
      objectiveText.textContent = `${pickup.id} collected · deliver to zone ${deliveryZones[pickup.destination].id}`;
      showToast(`PICKED UP ${pickup.id} / ${pickup.weight.toFixed(1)} KG / ZONE ${deliveryZones[pickup.destination].id}`);
      draw();
      return;
    }

    const zoneIndex = deliveryZones.findIndex(zone => Math.hypot(player.x - zone.x, player.y - zone.y) < 36);
    if (zoneIndex < 0) {
      showToast("MOVE CLOSE TO A PACKAGE OR DELIVERY ZONE");
      return;
    }

    const cargo = getCarriedPackages();
    const matchingCargo = cargo.filter(pkg => pkg.destination === zoneIndex);
    if (!matchingCargo.length) {
      const neededZones = [...new Set(cargo.map(pkg => deliveryZones[pkg.destination].id))];
      showToast(cargo.length ? `WRONG ZONE / CARGO DESTINATION: ${neededZones.join(", ")}` : "NO CARGO TO DELIVER / COLLECT A PACKAGE FIRST");
      return;
    }

    matchingCargo.forEach(pkg => { pkg.status = "delivered"; });
    updateHud();
    const deliveryCondition = Math.round(matchingCargo.reduce((sum, pkg) => sum + pkg.condition, 0) / matchingCargo.length);
    showToast(`DELIVERY ACCEPTED / ${matchingCargo.length} PACKAGE${matchingCargo.length === 1 ? "" : "S"} / ${deliveryCondition}% CONDITION`);

    if (packages.every(pkg => pkg.status === "delivered")) {
      if (everDetected) {
        missionFailed = true;
        challengeBriefing.classList.add("is-detected");
        challengeStatus.textContent = "CLEAN RUN FAILED";
        challengeMessage.textContent = "All five parcels were delivered, but security detected you. Restart and complete every drop unseen.";
        objectiveText.textContent = "CHALLENGE FAILED — security detection voided the clean delivery";
        showToast("DELIVERIES COMPLETE / DETECTION RECORDED / CHALLENGE FAILED", 0);
      } else {
        completed = true;
        challengeBriefing.classList.add("is-clear");
        challengeStatus.textContent = "CLEAN DELIVERY / +1000 XP";
        challengeMessage.textContent = "Perfect route. All five packages delivered without detection. Reward: +1000 Courier XP.";
        objectiveText.textContent = "LEVEL 2 CLEAR — all packages delivered undetected";
        showToast("LEVEL 2 CLEAR / PERFECT STEALTH / +1000 COURIER XP", 0);
      }
    } else {
      objectiveText.textContent = `${packages.length - packages.filter(pkg => pkg.status === "delivered").length} packages left · collect and deliver all marked cargo`;
    }
    draw();
  }

  function resetGame() {
    keys.clear();
    player.x = 500;
    player.y = 486;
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
    });
    completed = false;
    missionExpired = false;
    missionFailed = false;
    timeRemaining = 180;
    missionElapsed = 0;
    missionTimer.textContent = formatTime(timeRemaining);
    everDetected = false;
    detectionWarningShown = false;
    challengeBriefing.classList.remove("is-detected", "is-clear");
    challengeStatus.textContent = "PLAN YOUR ROUTE";
    challengeMessage.textContent = "Collect five fragile parcels and deliver them to zones A–C. Avoid every guard and camera; detection voids the clean delivery.";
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
    objectiveText.textContent = "OBJECTIVE — Collect five packages and deliver them to their marked zones";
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

  window.addEventListener("keydown", event => {
    const key = event.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
    if (key === "e" && !event.repeat) interact();
    keys.add(key);
  });
  window.addEventListener("keyup", event => keys.delete(event.key.toLowerCase()));
  window.addEventListener("blur", () => keys.clear());
  window.addEventListener("resize", resizeCanvas);
  resetButton.addEventListener("click", resetGame);
  updateHud();
  missionTimer.textContent = formatTime(timeRemaining);
  updateStealthMonitor(false, false, false);
  speedControl.addEventListener("input", () => {
    player.speed = Number(speedControl.value);
    speedValue.value = speedControl.value;
    speedValue.textContent = speedControl.value;
  });

  resizeCanvas();
  animationId = window.requestAnimationFrame(frame);

  window.addEventListener("pagehide", () => {
    window.cancelAnimationFrame(animationId);
    window.clearTimeout(toastTimer);
  }, { once: true });
})();
