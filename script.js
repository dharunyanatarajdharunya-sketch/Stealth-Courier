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
    { id: "PKG-01", x: 235, y: 304, weight: 1.4, destination: 0, condition: 100, status: "ground" },
    { id: "PKG-02", x: 500, y: 110, weight: 2.2, destination: 0, condition: 100, status: "ground" },
    { id: "PKG-03", x: 780, y: 304, weight: 3.1, destination: 1, condition: 100, status: "ground" },
    { id: "PKG-04", x: 500, y: 430, weight: 1.8, destination: 2, condition: 100, status: "ground" },
    { id: "PKG-05", x: 390, y: 175, weight: 2.5, destination: 1, condition: 100, status: "ground" },
    { id: "PKG-06", x: 610, y: 415, weight: 2.8, destination: 2, condition: 100, status: "ground" }
  ];
  const obstacles = [
    { x: 27, y: 269, w: 15, h: 11 },
    { x: 950, y: 364, w: 15, h: 11 },
    { x: 373, y: 364, w: 15, h: 11 }
  ];
  const player = {
    x: 500, y: 486, radius: 10, speed: Number(speedControl.value),
    facing: 0, walkTime: 0, moving: false, vx: 0, vy: 0, impactCooldown: 0
  };
  let lastTime = 0;
  let toastTimer;
  let completed = false;
  let animationId = 0;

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
    roundedRect(pkg.x - 34, pkg.y - 27, 68, 11, 2);
    ctx.fill();
    ctx.fillStyle = "#e2d0b1";
    ctx.font = "6px 'DM Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText(`${pkg.id.slice(-2)} / ${pkg.weight.toFixed(1)}KG`, pkg.x, pkg.y - 19);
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
    drawScenery();
    buildings.forEach(drawBuilding);
    deliveryZones.forEach(drawDeliveryZone);
    packages.forEach(drawPackagePickup);
    drawCourier();
  }

  function isBlocked(x, y) {
    const hitsBuilding = buildings.some(({ x: bx, y: by, w, h }) =>
      x + player.radius > bx && x - player.radius < bx + w &&
      y + player.radius > by && y - player.radius < by + h
    );
    const hitsObstacle = obstacles.some(({ x: ox, y: oy, w, h }) =>
      x + player.radius > ox && x - player.radius < ox + w &&
      y + player.radius > oy && y - player.radius < oy + h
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
    if (completed) return;
    player.impactCooldown = Math.max(0, player.impactCooldown - delta);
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
      completed = true;
      objectiveText.textContent = "LEVEL COMPLETE — every package delivered";
      showToast("LEVEL COMPLETE / ALL PACKAGES DELIVERED", 0);
    } else {
      objectiveText.textContent = `${packages.length - packages.filter(pkg => pkg.status === "delivered").length} packages left · collect and deliver all marked cargo`;
    }
    draw();
  }

  function resetGame() {
    player.x = 500;
    player.y = 486;
    player.facing = 0;
    player.walkTime = 0;
    player.moving = false;
    player.vx = 0;
    player.vy = 0;
    player.impactCooldown = 0;
    packages.forEach(pkg => {
      pkg.status = "ground";
      pkg.condition = 100;
    });
    completed = false;
    updateHud();
    objectiveText.textContent = "OBJECTIVE — Collect packages and deliver them to their marked zones";
    toast.classList.remove("visible");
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
