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

  const WORLD = { width: 1000, height: 562.5 };
  const keys = new Set();
  const buildings = [
    { x: 52, y: 48, w: 276, h: 184, name: "NORTH STORAGE", number: "01", color: "#39483d" },
    { x: 672, y: 48, w: 276, h: 184, name: "COLD DEPOT", number: "02", color: "#3d4940" },
    { x: 52, y: 382, w: 296, h: 142, name: "FREIGHT OFFICE", number: "", color: "#3b493d" },
    { x: 652, y: 382, w: 296, h: 142, name: "LOADING BAY", number: "", color: "#414b3f" }
  ];
  const drops = [
    { x: 375, y: 300, label: "NORTH STORAGE", delivered: false },
    { x: 625, y: 300, label: "COLD DEPOT", delivered: false },
    { x: 565, y: 370, label: "LOADING BAY", delivered: false }
  ];
  const obstacles = [
    { x: 27, y: 269, w: 15, h: 11 },
    { x: 950, y: 364, w: 15, h: 11 },
    { x: 373, y: 364, w: 15, h: 11 }
  ];
  const player = {
    x: 500, y: 486, radius: 10, speed: Number(speedControl.value),
    facing: 0, walkTime: 0, moving: false, parcels: drops.length, vx: 0, vy: 0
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

  function drawDrop(drop, index) {
    const active = !drop.delivered;
    const pulse = 0.5 + Math.sin(performance.now() / 360 + index) * 0.14;
    ctx.save();
    ctx.globalAlpha = active ? pulse : .2;
    ctx.strokeStyle = drop.delivered ? "#788774" : "#c3fa77";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(drop.x, drop.y, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(drop.x, drop.y, 10, 0, Math.PI * 2);
    ctx.fillStyle = drop.delivered ? "rgba(131, 150, 121, .35)" : "rgba(195, 250, 119, .14)";
    ctx.fill();
    ctx.strokeStyle = drop.delivered ? "#879681" : "#d9ff9d";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(drop.x, drop.y, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = drop.delivered ? "#9aa794" : "#e6ffc4";
    ctx.fill();
    ctx.restore();

    if (active && Math.hypot(player.x - drop.x, player.y - drop.y) < 52) {
      ctx.fillStyle = "rgba(10, 16, 11, .88)";
      roundedRect(drop.x - 49, drop.y - 47, 98, 17, 3);
      ctx.fill();
      ctx.fillStyle = "#d4f7a4";
      ctx.font = "8px 'DM Mono', monospace";
      ctx.textAlign = "center";
      ctx.fillText("E  /  MAKE DROP", drop.x, drop.y - 35);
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

    if (player.parcels > 0) {
      const packBob = player.moving ? Math.sin(player.walkTime * 13 + .7) * 1.5 : Math.sin(player.walkTime * 2) * .5;
      ctx.fillStyle = "#344537";
      ctx.beginPath();
      ctx.ellipse(0, 5 + packBob, 8, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      drawParcel(0, 5 + packBob, 9);
      if (player.parcels > 1) drawParcel(-5, 1 + packBob, 6);
      if (player.parcels > 2) drawParcel(5, 1 + packBob, 6);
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
    drops.forEach(drawDrop);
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

  function update(delta) {
    if (completed) return;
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
    player.vx += ((dx * player.speed) - player.vx) * blend;
    player.vy += ((dy * player.speed) - player.vy) * blend;
    const oldX = player.x;
    const oldY = player.y;
    const nextX = Math.max(player.radius + 3, Math.min(WORLD.width - player.radius - 3, player.x + player.vx * delta));
    const nextY = Math.max(player.radius + 3, Math.min(WORLD.height - player.radius - 3, player.y + player.vy * delta));

    if (isBlocked(nextX, player.y)) player.vx = 0;
    else player.x = nextX;
    if (isBlocked(player.x, nextY)) player.vy = 0;
    else player.y = nextY;

    if ((dx || dy) && (player.vx || player.vy)) {
      player.facing = Math.atan2(dy || player.vy, dx || player.vx) + Math.PI / 2;
    }
    player.moving = Math.hypot(player.x - oldX, player.y - oldY) > 0.03;
    if (player.moving) player.walkTime += delta;
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 1500);
  }

  function interact() {
    if (completed) {
      resetGame();
      return;
    }
    const target = drops.find(drop => !drop.delivered && Math.hypot(player.x - drop.x, player.y - drop.y) < 36);
    if (!target) {
      showToast("NO DROP POINT IN RANGE");
      return;
    }

    target.delivered = true;
    player.parcels = Math.max(0, player.parcels - 1);
    const count = drops.filter(drop => drop.delivered).length;
    deliveryCount.innerHTML = `${String(count).padStart(2, "0")} <small>/ 03</small>`;
    if (count === drops.length) {
      completed = true;
      objectiveText.innerHTML = "MISSION COMPLETE <b>—</b> All parcels delivered. Clean getaway.";
      showToast("ALL DROPS COMPLETE  /  CLEAN GETAWAY");
    } else {
      objectiveText.innerHTML = `OBJECTIVE <b>—</b> ${drops.length - count} drop${drops.length - count === 1 ? "" : "s"} remaining. Find the next marker.`;
      showToast(`PARCEL DELIVERED  /  ${String(count).padStart(2, "0")} OF 03`);
    }
    draw();
  }

  function resetGame() {
    player.x = 500;
    player.y = 486;
    player.facing = 0;
    player.walkTime = 0;
    player.moving = false;
    player.parcels = drops.length;
    player.vx = 0;
    player.vy = 0;
    drops.forEach(drop => { drop.delivered = false; });
    completed = false;
    deliveryCount.innerHTML = "00 <small>/ 03</small>";
    objectiveText.innerHTML = "OBJECTIVE <b>—</b> Deliver the parcel to a marked drop point";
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
