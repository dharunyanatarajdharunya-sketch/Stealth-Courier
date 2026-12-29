/* ==========================================================================
   Stealth Courier — Single-Screen 2D Warehouse Stealth Game
   Pure HTML5 Canvas + Vanilla JavaScript + Procedural Web Audio
   ========================================================================== */

(() => {
  "use strict";

  // Viewport dimensions (16:9, scaled cleanly via CSS + DPR)
  const VIEW_W = 1280;
  const VIEW_H = 720;
  const WALL_T = 28;

  // Player tuning
  const PLAYER_RADIUS = 14;
  const PLAYER_MAX_HEALTH = 100;
  const WALK_SPEED = 185;
  const SNEAK_SPEED = 100;
  const DASH_SPEED = 415;
  const DASH_DURATION = 0.19;
  const DASH_COOLDOWN = 1.05;

  // Guard tuning (slow, readable patrol)
  const GUARD_RADIUS = 15;
  const GUARD_PATROL_SPEED = 56;
  const GUARD_INVESTIGATE_SPEED = 78;
  const GUARD_CHASE_SPEED = 112;
  const GUARD_ALERT_STING = 15;
  const GUARD_VISION_DPS = 26;
  const GUARD_CONTACT_DAMAGE = 25;

  // DOM References
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const startOverlay = document.getElementById("start-overlay");
  const winOverlay = document.getElementById("win-overlay");
  const caughtOverlay = document.getElementById("caught-overlay");

  const startBtn = document.getElementById("start-btn");
  const startLvl2Btn = document.getElementById("start-lvl2-btn");
  const nextLevelBtn = document.getElementById("next-level-btn");
  const winRestartBtn = document.getElementById("win-restart-btn");
  const retryBtn = document.getElementById("retry-btn");
  const restartBtn = document.getElementById("restart-btn");
  const muteBtn = document.getElementById("mute-btn");
  const lvl1Btn = document.getElementById("lvl1-btn");
  const lvl2Btn = document.getElementById("lvl2-btn");
  const lvl3Btn = document.getElementById("lvl3-btn");
  const sectorBadge = document.getElementById("sector-badge");

  const alertPill = document.getElementById("alert-pill");
  const alertLabel = document.getElementById("alert-label");
  const hpFill = document.getElementById("hp-fill");
  const hpValue = document.getElementById("hp-value");
  const detectFill = document.getElementById("detect-fill");
  const pkgPipsEl = document.getElementById("pkg-pips");
  const pkgCountEl = document.getElementById("pkg-count");
  const pkgHpFillEl = document.getElementById("pkg-hp-fill");
  const pkgHpValueEl = document.getElementById("pkg-hp-value");
  const pkgStatusBadge = document.getElementById("pkg-status-badge");
  const timerDisplay = document.getElementById("timer-display");
  const scoreDisplay = document.getElementById("score-display");
  const objectiveText = document.getElementById("objective-text");

  const winKickerEl = document.getElementById("win-kicker");
  const winTitleEl = document.getElementById("win-title");
  const unlockBannerEl = document.getElementById("unlock-banner");
  const winTimeEl = document.getElementById("win-time");
  const winPackagesEl = document.getElementById("win-packages");
  const winConditionEl = document.getElementById("win-condition");
  const winScoreEl = document.getElementById("win-score");
  const winGradeEl = document.getElementById("win-grade");
  const caughtReasonEl = document.getElementById("caught-reason");
  const goLevelEl = document.getElementById("go-level");
  const goDeliveredEl = document.getElementById("go-delivered");
  const goScoreEl = document.getElementById("go-score");
  const goBestEl = document.getElementById("go-best");

  // ========================================================================
  // Warehouse Level Layout (single-screen, multi-route stealth floorplan)
  // ========================================================================

  const ENTRY_ZONE = { x: 34, y: 286, w: 136, h: 148 };
  // Six dedicated color-coded delivery destinations matched to PKG-1..PKG-6
  const DELIVERY_BAYS = [
    { id: "d1", pkgId: "p1", order: 1, label: "BAY-A", short: "A", color: "#38bdf8", rgb: "56, 189, 248", x: 1106, y: 60, w: 116, h: 80 },
    { id: "d2", pkgId: "p2", order: 2, label: "BAY-B", short: "B", color: "#10b981", rgb: "16, 185, 129", x: 1106, y: 158, w: 116, h: 80 },
    { id: "d3", pkgId: "p3", order: 3, label: "BAY-C", short: "C", color: "#a855f7", rgb: "168, 85, 247", x: 1106, y: 256, w: 116, h: 80 },
    { id: "d4", pkgId: "p4", order: 4, label: "BAY-D", short: "D", color: "#f59e0b", rgb: "245, 158, 11", x: 1106, y: 354, w: 116, h: 80 },
    { id: "d5", pkgId: "p5", order: 5, label: "BAY-E", short: "E", color: "#ec4899", rgb: "236, 72, 153", x: 1106, y: 452, w: 116, h: 80 },
    { id: "d6", pkgId: "p6", order: 6, label: "BAY-F", short: "F", color: "#22d3ee", rgb: "34, 211, 238", x: 1106, y: 550, w: 116, h: 80 },
  ];
  const PLAYER_SPAWN = { x: 96, y: 360 };

  // Painted walkway paths on concrete floor (purely visual navigation guides)
  const WALKWAYS = [
    // Main horizontal freight spine
    { x: 170, y: 324, w: 936, h: 72 },
    // Entry vertical connector
    { x: 178, y: 120, w: 50, h: 480 },
    // West corridor connector
    { x: 280, y: 74, w: 52, h: 572 },
    // North wing lane
    { x: 280, y: 74, w: 690, h: 58 },
    // South wing lane
    { x: 280, y: 588, w: 690, h: 58 },
    // Mid-east vertical connector
    { x: 786, y: 74, w: 54, h: 572 },
    // East vault spine
    { x: 904, y: 178, w: 50, h: 364 },
    { x: 904, y: 178, w: 264, h: 48 },
    { x: 904, y: 494, w: 264, h: 48 },
    // Approach lane directly in front of Drop Zone
    { x: 1024, y: 178, w: 64, h: 364 },
  ];

  // Hiding areas placed behind boxes (crates), walls, and storage shelves (racks)
  const SHADOW_ZONES = [
    // Behind walls
    { x: 266, y: 392, w: 66, h: 48, coverType: "WALL" },
    { x: 472, y: 118, w: 72, h: 32, coverType: "WALL" },
    { x: 472, y: 500, w: 142, h: 46, coverType: "WALL" },
    { x: 884, y: 278, w: 56, h: 164, coverType: "WALL" },

    // Behind boxes / crates
    { x: 306, y: 324, w: 50, h: 74, coverType: "BOX" },
    { x: 774, y: 330, w: 50, h: 60, coverType: "BOX" },
    { x: 1018, y: 244, w: 46, h: 48, coverType: "BOX" },

    // Behind storage shelves / racks
    { x: 344, y: 134, w: 96, h: 44, coverType: "SHELF" },
    { x: 522, y: 290, w: 108, h: 38, coverType: "SHELF" },
    { x: 522, y: 392, w: 108, h: 38, coverType: "SHELF" },
  ];

  // Metal grate acoustic hazards (walking briskly or dashing emits a noise ring)
  const NOISE_GRATES = [
    { x: 484, y: 318, w: 122, h: 84 },
    { x: 696, y: 78, w: 92, h: 54 },
  ];

  // Structural walls (block movement & vision)
  const WALLS = [
    // Perimeter walls
    { x: 0, y: 0, w: 1280, h: WALL_T, kind: "wall" },
    { x: 0, y: 720 - WALL_T, w: 1280, h: WALL_T, kind: "wall" },
    { x: 0, y: 0, w: WALL_T, h: 720, kind: "wall" },
    { x: 1280 - WALL_T, y: 0, w: WALL_T, h: 720, kind: "wall" },

    // West entry baffle walls (gaps at y:190..280 and y:440..530)
    { x: 240, y: WALL_T, w: 24, h: 162, kind: "wall" },
    { x: 240, y: 280, w: 24, h: 160, kind: "wall" },
    { x: 240, y: 530, w: 24, h: 162, kind: "wall" },

    // North & South storage partition walls
    { x: 470, y: 150, w: 210, h: 24, kind: "wall" },
    { x: 470, y: 546, w: 210, h: 24, kind: "wall" },

    // East vault divider walls (gaps at y:160..256 and y:464..560)
    { x: 860, y: WALL_T, w: 24, h: 132, kind: "wall" },
    { x: 860, y: 256, w: 24, h: 208, kind: "wall" },
    { x: 860, y: 560, w: 24, h: 132, kind: "wall" },
  ];

  // Solid warehouse obstacles (block movement & line of sight)
  const OBSTACLES = [
    // Steel pallet racks
    { x: 344, y: 92, w: 96, h: 42, kind: "rack", label: "A-1" },
    { x: 520, y: 248, w: 112, h: 42, kind: "rack", label: "B-2" },
    { x: 520, y: 430, w: 112, h: 42, kind: "rack", label: "B-4" },
    { x: 962, y: 92, w: 120, h: 42, kind: "rack", label: "C-1" },
    { x: 962, y: 586, w: 120, h: 42, kind: "rack", label: "C-3" },

    // Wooden shipping crates (cover islands)
    { x: 118, y: 126, w: 48, h: 48, kind: "crate" },
    { x: 118, y: 546, w: 48, h: 48, kind: "crate" },
    { x: 356, y: 314, w: 50, h: 50, kind: "crate" },
    { x: 356, y: 370, w: 40, h: 40, kind: "crate" },
    { x: 716, y: 206, w: 48, h: 48, kind: "crate" },
    { x: 726, y: 336, w: 48, h: 48, kind: "crate" },
    { x: 716, y: 466, w: 48, h: 48, kind: "crate" },
    { x: 970, y: 244, w: 48, h: 48, kind: "crate" },
    { x: 970, y: 428, w: 48, h: 48, kind: "crate" },

    // Parked industrial forklift (south-west bay)
    { x: 338, y: 582, w: 78, h: 44, kind: "forklift" },
  ];

  // Drum clusters (circular collision, do not block full sightline cleanly? Actually we add bounding box for rays or render low drums)
  const DRUMS = [
    { x: 560, y: 58, r: 14, color: "#0f766e" },
    { x: 590, y: 63, r: 14, color: "#b91c1c" },
    { x: 794, y: 650, r: 14, color: "#b45309" },
    { x: 826, y: 654, r: 14, color: "#0f766e" },
    { x: 1190, y: 74, r: 14, color: "#b91c1c" },
    { x: 1216, y: 98, r: 14, color: "#1d4ed8" },
    { x: 1190, y: 646, r: 14, color: "#0f766e" },
    { x: 1216, y: 622, r: 14, color: "#b45309" },
  ];

  // Combined solid AABBs & occluder segments are rebuilt per level in rebuildLevelGeometry()
  const LVL1_LAYOUT = {
    worldW: 1280,
    worldH: 720,
    entryZone: ENTRY_ZONE,
    playerSpawn: PLAYER_SPAWN,
    deliveryBays: DELIVERY_BAYS,
    walkways: WALKWAYS,
    shadowZones: SHADOW_ZONES,
    noiseGrates: NOISE_GRATES,
    restrictedZones: [],
    roomLabels: [
      { text: "NORTH WING • SEC-A", x: 575, y: 52 },
      { text: "MAIN FREIGHT LANE", x: 620, y: 314 },
      { text: "SOUTH BAY • SEC-C", x: 575, y: 678 },
      { text: "EAST VAULT", x: 1044, y: 168 },
    ],
    walls: WALLS,
    obstacles: OBSTACLES,
    drums: DRUMS,
    movingPlatforms: [],
    movingObstacles: [
      { id: "mo1", w: 46, h: 36, startX: 310, startY: 256, endX: 420, endY: 256, speed: 64, pauseDur: 0.6, label: "LOADER-1" },
    ],
    lockedDoors: [
      { id: "ld1", x: 860, y: 160, w: 24, h: 96, switchId: "sw1", label: "DOOR-A" },
    ],
    switches: [
      { id: "sw1", x: 306, y: 174, r: 16, targetDoorId: "ld1", label: "SW-1", desc: "Opens North Bypass" },
    ],
    securityDoors: [
      { id: "sd1", x: 864, y: 464, w: 16, h: 96, openDur: 3.2, warnDur: 1.1, closedDur: 2.2, phase: 0.5 },
    ],
  };

  // Level 2: Larger 1920x1080 Warehouse with corridors, storage rooms, restricted areas,
  // moving platforms, security doors, and 14 hiding locations
  const LVL2_LAYOUT = {
    worldW: 1920,
    worldH: 1080,
    entryZone: { x: 34, y: 466, w: 136, h: 148 },
    playerSpawn: { x: 96, y: 540 },
    deliveryBays: [
      { id: "d1", pkgId: "p1", order: 1, label: "BAY-A", short: "A", color: "#38bdf8", rgb: "56, 189, 248", x: 1756, y: 80, w: 116, h: 82 },
      { id: "d2", pkgId: "p2", order: 2, label: "BAY-B", short: "B", color: "#10b981", rgb: "16, 185, 129", x: 1756, y: 230, w: 116, h: 82 },
      { id: "d3", pkgId: "p3", order: 3, label: "BAY-C", short: "C", color: "#a855f7", rgb: "168, 85, 247", x: 1756, y: 380, w: 116, h: 82 },
      { id: "d4", pkgId: "p4", order: 4, label: "BAY-D", short: "D", color: "#f59e0b", rgb: "245, 158, 11", x: 1756, y: 530, w: 116, h: 82 },
      { id: "d5", pkgId: "p5", order: 5, label: "BAY-E", short: "E", color: "#ec4899", rgb: "236, 72, 153", x: 1756, y: 680, w: 116, h: 82 },
      { id: "d6", pkgId: "p6", order: 6, label: "BAY-F", short: "F", color: "#22d3ee", rgb: "34, 211, 238", x: 1756, y: 830, w: 116, h: 82 },
    ],
    walkways: [
      // West receiving & main central freight spine
      { x: 170, y: 504, w: 1586, h: 72 },
      // West corridor
      { x: 256, y: 84, w: 54, h: 912 },
      // North corridor & Storage Room A
      { x: 256, y: 84, w: 1010, h: 58 },
      { x: 460, y: 142, w: 52, h: 240 },
      { x: 920, y: 142, w: 52, h: 240 },
      // South corridor & Storage Room B
      { x: 256, y: 938, w: 1010, h: 58 },
      { x: 460, y: 698, w: 52, h: 240 },
      { x: 920, y: 698, w: 52, h: 240 },
      // Central conveyor hall vertical connectors
      { x: 640, y: 380, w: 56, h: 320 },
      { x: 1120, y: 380, w: 56, h: 320 },
      // East restricted vault spine & bay approach
      { x: 1360, y: 140, w: 56, h: 800 },
      { x: 1360, y: 204, w: 396, h: 56 },
      { x: 1360, y: 820, w: 396, h: 56 },
      { x: 1640, y: 186, w: 68, h: 708 },
    ],
    restrictedZones: [
      { x: 1294, y: 28, w: 598, h: 1024, label: "RESTRICTED SECURITY VAULT" },
      { x: 410, y: 382, w: 840, h: 316, label: "AUTOMATED CONVEYOR HALL" },
    ],
    roomLabels: [
      { text: "STORAGE ROOM A", x: 690, y: 64 },
      { text: "NORTH CORRIDOR", x: 355, y: 64 },
      { text: "CONVEYOR HALL • MOVING PLATFORMS", x: 830, y: 406 },
      { text: "STORAGE ROOM B", x: 690, y: 1018 },
      { text: "SOUTH CORRIDOR", x: 355, y: 1018 },
      { text: "RESTRICTED VAULT • SEC-09", x: 1580, y: 64 },
    ],
    shadowZones: [
      // Behind walls
      { x: 246, y: 418, w: 68, h: 52, coverType: "WALL" },
      { x: 246, y: 610, w: 68, h: 52, coverType: "WALL" },
      { x: 414, y: 326, w: 96, h: 46, coverType: "WALL" },
      { x: 414, y: 708, w: 96, h: 46, coverType: "WALL" },
      { x: 1304, y: 460, w: 54, h: 160, coverType: "WALL" },
      // Behind boxes / crates
      { x: 354, y: 164, w: 54, h: 54, coverType: "BOX" },
      { x: 840, y: 164, w: 54, h: 54, coverType: "BOX" },
      { x: 354, y: 862, w: 54, h: 54, coverType: "BOX" },
      { x: 840, y: 862, w: 54, h: 54, coverType: "BOX" },
      { x: 1476, y: 344, w: 54, h: 56, coverType: "BOX" },
      { x: 1476, y: 680, w: 54, h: 56, coverType: "BOX" },
      // Behind storage shelves
      { x: 566, y: 204, w: 120, h: 44, coverType: "SHELF" },
      { x: 566, y: 832, w: 120, h: 44, coverType: "SHELF" },
      { x: 1520, y: 518, w: 112, h: 44, coverType: "SHELF" },
    ],
    noiseGrates: [
      { x: 540, y: 500, w: 110, h: 80 },
      { x: 1000, y: 500, w: 110, h: 80 },
      { x: 1440, y: 204, w: 90, h: 56 },
      { x: 1440, y: 820, w: 90, h: 56 },
    ],
    walls: [
      // Outer perimeter
      { x: 0, y: 0, w: 1920, h: WALL_T, kind: "wall" },
      { x: 0, y: 1080 - WALL_T, w: 1920, h: WALL_T, kind: "wall" },
      { x: 0, y: 0, w: WALL_T, h: 1080, kind: "wall" },
      { x: 1920 - WALL_T, y: 0, w: WALL_T, h: 1080, kind: "wall" },

      // West receiving baffle (openings at y:190..310, y:470..610, y:770..890)
      { x: 216, y: WALL_T, w: 24, h: 162, kind: "wall" },
      { x: 216, y: 310, w: 24, h: 160, kind: "wall" },
      { x: 216, y: 610, w: 24, h: 160, kind: "wall" },
      { x: 216, y: 890, w: 24, h: 162, kind: "wall" },

      // Storage Room A & B horizontal dividers
      { x: 400, y: 372, w: 220, h: 24, kind: "wall" },
      { x: 740, y: 372, w: 260, h: 24, kind: "wall" },
      { x: 400, y: 684, w: 220, h: 24, kind: "wall" },
      { x: 740, y: 684, w: 260, h: 24, kind: "wall" },

      // Restricted Vault divider wall (x=1270) with 3 security door openings:
      // North door y:160..280, Center door y:480..600, South door y:800..920
      { x: 1270, y: WALL_T, w: 24, h: 132, kind: "wall" },
      { x: 1270, y: 280, w: 24, h: 200, kind: "wall" },
      { x: 1270, y: 600, w: 24, h: 200, kind: "wall" },
      { x: 1270, y: 920, w: 24, h: 132, kind: "wall" },
    ],
    obstacles: [
      // Storage Room A shelves & crates
      { x: 566, y: 158, w: 120, h: 42, kind: "rack", label: "A-1" },
      { x: 750, y: 158, w: 120, h: 42, kind: "rack", label: "A-2" },
      { x: 354, y: 220, w: 48, h: 48, kind: "crate" },
      { x: 842, y: 220, w: 48, h: 48, kind: "crate" },

      // Storage Room B shelves, crates & forklift
      { x: 566, y: 880, w: 120, h: 42, kind: "rack", label: "B-1" },
      { x: 750, y: 880, w: 120, h: 42, kind: "rack", label: "B-2" },
      { x: 354, y: 812, w: 48, h: 48, kind: "crate" },
      { x: 842, y: 812, w: 48, h: 48, kind: "crate" },
      { x: 340, y: 944, w: 78, h: 44, kind: "forklift" },

      // Conveyor Hall cover crates
      { x: 430, y: 456, w: 48, h: 48, kind: "crate" },
      { x: 430, y: 576, w: 48, h: 48, kind: "crate" },
      { x: 1126, y: 436, w: 48, h: 48, kind: "crate" },
      { x: 1126, y: 596, w: 48, h: 48, kind: "crate" },

      // Restricted Vault cover
      { x: 1478, y: 288, w: 48, h: 48, kind: "crate" },
      { x: 1478, y: 744, w: 48, h: 48, kind: "crate" },
      { x: 1516, y: 472, w: 120, h: 42, kind: "rack", label: "V-1" },
    ],
    drums: [
      { x: 1060, y: 66, r: 14, color: "#b91c1c" },
      { x: 1094, y: 72, r: 14, color: "#0f766e" },
      { x: 1060, y: 1010, r: 14, color: "#b45309" },
      { x: 1094, y: 1004, r: 14, color: "#0f766e" },
      { x: 1620, y: 110, r: 14, color: "#b91c1c" },
      { x: 1620, y: 970, r: 14, color: "#1d4ed8" },
    ],
    movingPlatforms: [
      {
        id: "mp1",
        w: 84,
        h: 64,
        startX: 690,
        startY: 430,
        endX: 920,
        endY: 430,
        speed: 82,
        pauseDur: 0.7,
        label: "PLAT-01",
      },
      {
        id: "mp2",
        w: 84,
        h: 64,
        startX: 920,
        startY: 586,
        endX: 690,
        endY: 586,
        speed: 82,
        pauseDur: 0.7,
        label: "PLAT-02",
      },
    ],
    movingObstacles: [
      { id: "mo1", w: 50, h: 38, startX: 500, startY: 430, endX: 620, endY: 430, speed: 72, pauseDur: 0.5, label: "DRONE-1" },
      { id: "mo2", w: 50, h: 38, startX: 1410, startY: 610, endX: 1560, endY: 610, speed: 76, pauseDur: 0.5, label: "DRONE-2" },
    ],
    lockedDoors: [
      { id: "ld1", x: 1270, y: 280, w: 24, h: 100, switchId: "sw1", label: "VAULT-N" },
      { id: "ld2", x: 1270, y: 700, w: 24, h: 100, switchId: "sw2", label: "VAULT-S" },
    ],
    switches: [
      { id: "sw1", x: 320, y: 120, r: 16, targetDoorId: "ld1", label: "SW-1", desc: "Unlocks North Vault" },
      { id: "sw2", x: 320, y: 960, r: 16, targetDoorId: "ld2", label: "SW-2", desc: "Unlocks South Vault" },
    ],
    securityDoors: [
      { id: "sd1", x: 1274, y: 160, w: 16, h: 120, openDur: 3.4, warnDur: 1.1, closedDur: 2.4, phase: 0.0 },
      { id: "sd2", x: 1274, y: 480, w: 16, h: 120, openDur: 3.2, warnDur: 1.1, closedDur: 2.4, phase: 2.2 },
      { id: "sd3", x: 1274, y: 800, w: 16, h: 120, openDur: 3.4, warnDur: 1.1, closedDur: 2.4, phase: 4.1 },
    ],
    laserGrids: [],
  };

  // Level 3: Dark High-Security Facility (1920x1080) with laser grids,
  // narrow passages, moving platforms, and limited hiding spaces
  const LVL3_LAYOUT = {
    worldW: 1920,
    worldH: 1080,
    darkTheme: true,
    entryZone: { x: 34, y: 466, w: 120, h: 148 },
    playerSpawn: { x: 92, y: 540 },
    deliveryBays: [
      { id: "d1", pkgId: "p1", order: 1, label: "BAY-A", short: "A", color: "#38bdf8", rgb: "56, 189, 248", x: 1756, y: 80, w: 116, h: 82 },
      { id: "d2", pkgId: "p2", order: 2, label: "BAY-B", short: "B", color: "#10b981", rgb: "16, 185, 129", x: 1756, y: 230, w: 116, h: 82 },
      { id: "d3", pkgId: "p3", order: 3, label: "BAY-C", short: "C", color: "#a855f7", rgb: "168, 85, 247", x: 1756, y: 380, w: 116, h: 82 },
      { id: "d4", pkgId: "p4", order: 4, label: "BAY-D", short: "D", color: "#f59e0b", rgb: "245, 158, 11", x: 1756, y: 530, w: 116, h: 82 },
      { id: "d5", pkgId: "p5", order: 5, label: "BAY-E", short: "E", color: "#ec4899", rgb: "236, 72, 153", x: 1756, y: 680, w: 116, h: 82 },
      { id: "d6", pkgId: "p6", order: 6, label: "BAY-F", short: "F", color: "#22d3ee", rgb: "34, 211, 238", x: 1756, y: 830, w: 116, h: 82 },
    ],
    walkways: [
      { x: 154, y: 512, w: 1602, h: 56 },
      { x: 256, y: 90, w: 48, h: 900 },
      { x: 256, y: 90, w: 1010, h: 48 },
      { x: 256, y: 942, w: 1010, h: 48 },
      { x: 1360, y: 140, w: 50, h: 800 },
      { x: 1360, y: 204, w: 396, h: 50 },
      { x: 1360, y: 826, w: 396, h: 50 },
      { x: 1646, y: 130, w: 56, h: 640 },
    ],
    restrictedZones: [
      { x: 400, y: 382, w: 850, h: 316, label: "LASER CONVEYOR SECTOR" },
      { x: 1294, y: 28, w: 598, h: 1024, label: "BLACK-SITE VAULT" },
    ],
    roomLabels: [
      { text: "NORTH NARROW PASSAGE", x: 640, y: 68 },
      { text: "HIGH-SECURITY LASER HALL", x: 830, y: 406 },
      { text: "SOUTH NARROW PASSAGE", x: 640, y: 1016 },
      { text: "BLACK-SITE VAULT • SEC-12", x: 1580, y: 64 },
    ],
    // Limited hiding spaces (only 5 compact pockets)
    shadowZones: [
      { x: 252, y: 422, w: 54, h: 46, coverType: "WALL" },
      { x: 580, y: 180, w: 68, h: 40, coverType: "SHELF" },
      { x: 580, y: 860, w: 68, h: 40, coverType: "SHELF" },
      { x: 1304, y: 486, w: 48, h: 108, coverType: "WALL" },
      { x: 1480, y: 344, w: 48, h: 48, coverType: "BOX" },
    ],
    noiseGrates: [
      { x: 540, y: 506, w: 100, h: 68 },
      { x: 1000, y: 506, w: 100, h: 68 },
      { x: 1440, y: 204, w: 84, h: 50 },
      { x: 1440, y: 826, w: 84, h: 50 },
    ],
    walls: [
      { x: 0, y: 0, w: 1920, h: WALL_T, kind: "wall" },
      { x: 0, y: 1080 - WALL_T, w: 1920, h: WALL_T, kind: "wall" },
      { x: 0, y: 0, w: WALL_T, h: 1080, kind: "wall" },
      { x: 1920 - WALL_T, y: 0, w: WALL_T, h: 1080, kind: "wall" },
      // Narrower west choke points
      { x: 216, y: WALL_T, w: 24, h: 182, kind: "wall" },
      { x: 216, y: 290, w: 24, h: 190, kind: "wall" },
      { x: 216, y: 600, w: 24, h: 190, kind: "wall" },
      { x: 216, y: 870, w: 24, h: 182, kind: "wall" },
      // Narrow corridor dividers
      { x: 380, y: 372, w: 260, h: 24, kind: "wall" },
      { x: 740, y: 372, w: 280, h: 24, kind: "wall" },
      { x: 380, y: 684, w: 260, h: 24, kind: "wall" },
      { x: 740, y: 684, w: 280, h: 24, kind: "wall" },
      // Black-site vault divider
      { x: 1270, y: WALL_T, w: 24, h: 132, kind: "wall" },
      { x: 1270, y: 280, w: 24, h: 200, kind: "wall" },
      { x: 1270, y: 600, w: 24, h: 200, kind: "wall" },
      { x: 1270, y: 920, w: 24, h: 132, kind: "wall" },
    ],
    obstacles: [
      { x: 566, y: 138, w: 120, h: 40, kind: "rack", label: "S-1" },
      { x: 780, y: 158, w: 120, h: 40, kind: "rack", label: "S-2" },
      { x: 566, y: 902, w: 120, h: 40, kind: "rack", label: "S-3" },
      { x: 780, y: 882, w: 120, h: 40, kind: "rack", label: "S-4" },
      { x: 430, y: 456, w: 48, h: 48, kind: "crate" },
      { x: 430, y: 576, w: 48, h: 48, kind: "crate" },
      { x: 1126, y: 436, w: 48, h: 48, kind: "crate" },
      { x: 1126, y: 596, w: 48, h: 48, kind: "crate" },
      { x: 1478, y: 288, w: 48, h: 48, kind: "crate" },
      { x: 1478, y: 744, w: 48, h: 48, kind: "crate" },
      { x: 1516, y: 472, w: 120, h: 42, kind: "rack", label: "V-9" },
    ],
    drums: [
      { x: 1060, y: 66, r: 14, color: "#b91c1c" },
      { x: 1060, y: 1010, r: 14, color: "#b91c1c" },
      { x: 1620, y: 110, r: 14, color: "#b91c1c" },
      { x: 1620, y: 970, r: 14, color: "#b91c1c" },
    ],
    movingPlatforms: [
      { id: "mp1", w: 78, h: 58, startX: 670, startY: 430, endX: 930, endY: 430, speed: 98, pauseDur: 0.45, label: "PLAT-01" },
      { id: "mp2", w: 78, h: 58, startX: 930, startY: 590, endX: 670, endY: 590, speed: 98, pauseDur: 0.45, label: "PLAT-02" },
      { id: "mp3", w: 78, h: 58, startX: 1420, startY: 420, endX: 1420, endY: 620, speed: 84, pauseDur: 0.5, label: "PLAT-03" },
    ],
    movingObstacles: [
      { id: "mo1", w: 50, h: 38, startX: 495, startY: 430, endX: 625, endY: 430, speed: 88, pauseDur: 0.35, label: "DRONE-1" },
      { id: "mo2", w: 50, h: 38, startX: 1400, startY: 610, endX: 1570, endY: 610, speed: 92, pauseDur: 0.35, label: "DRONE-2" },
    ],
    lockedDoors: [
      { id: "ld1", x: 1270, y: 280, w: 24, h: 100, switchId: "sw1", label: "VAULT-N" },
      { id: "ld2", x: 1270, y: 700, w: 24, h: 100, switchId: "sw2", label: "VAULT-S" },
    ],
    switches: [
      { id: "sw1", x: 320, y: 120, r: 16, targetDoorId: "ld1", label: "SW-1", desc: "Unlocks North Vault" },
      { id: "sw2", x: 320, y: 960, r: 16, targetDoorId: "ld2", label: "SW-2", desc: "Unlocks South Vault" },
    ],
    securityDoors: [
      { id: "sd1", x: 1274, y: 160, w: 16, h: 120, openDur: 2.6, warnDur: 0.9, closedDur: 2.4, phase: 0.0 },
      { id: "sd2", x: 1274, y: 480, w: 16, h: 120, openDur: 2.4, warnDur: 0.9, closedDur: 2.4, phase: 1.8 },
      { id: "sd3", x: 1274, y: 800, w: 16, h: 120, openDur: 2.6, warnDur: 0.9, closedDur: 2.4, phase: 3.4 },
    ],
    laserGrids: [
      { id: "lg1", x1: 690, y1: 396, x2: 690, y2: 684, onDur: 2.2, offDur: 1.8, phase: 0.0 },
      { id: "lg2", x1: 990, y1: 396, x2: 990, y2: 684, onDur: 2.2, offDur: 1.8, phase: 1.5 },
      { id: "lg3", x1: 1470, y1: 140, x2: 1470, y2: 280, onDur: 2.0, offDur: 1.7, phase: 0.8 },
      { id: "lg4", x1: 1470, y1: 800, x2: 1470, y2: 940, onDur: 2.0, offDur: 1.7, phase: 2.2 },
    ],
    movingLasers: [
      { id: "ml1", x1: 420, y1: 410, x2: 420, y2: 670, startX: 420, endX: 640, speed: 68, pauseDur: 0.4 },
      { id: "ml2", x1: 1520, y1: 280, x2: 1640, y2: 280, startY: 280, endY: 780, speed: 74, pauseDur: 0.4 },
    ],
    drones: [
      {
        id: "dr1",
        waypoints: [{ x: 520, y: 240 }, { x: 880, y: 240 }],
        speed: 84,
        fov: 0.72,
        range: 195,
        spinSpeed: 1.6,
      },
      {
        id: "dr2",
        waypoints: [{ x: 1540, y: 220 }, { x: 1540, y: 860 }],
        speed: 92,
        fov: 0.76,
        range: 205,
        spinSpeed: 1.8,
      },
    ],
  };

  // Three Fragile Packages & Multi-Level Configurations (Level 1 + unlocked Level 2)
  const PACKAGE_TOUCH_RADIUS = PLAYER_RADIUS + 18;
  const PACKAGE_INTERACT_RADIUS = PLAYER_RADIUS + 48;

  const LEVELS = [
    {
      id: 1,
      sectorLabel: "LVL 1 • DEPOT-04",
      timeLimit: 110,
      layout: LVL1_LAYOUT,
      packages: [
        { id: "p1", order: 1, weight: 1, bayId: "d1", bayShort: "A", bayColor: "#38bdf8", x: 574, y: 102, label: "PKG-1", zone: "North Wing" },
        { id: "p2", order: 2, weight: 2, bayId: "d2", bayShort: "B", bayColor: "#10b981", x: 658, y: 360, label: "PKG-2", zone: "Freight Lane" },
        { id: "p3", order: 3, weight: 1, bayId: "d3", bayShort: "C", bayColor: "#a855f7", x: 574, y: 620, label: "PKG-3", zone: "South Bay" },
        { id: "p4", order: 4, weight: 2, bayId: "d4", bayShort: "D", bayColor: "#f59e0b", x: 932, y: 360, label: "PKG-4", zone: "East Vault" },
        { id: "p5", order: 5, weight: 2, bayId: "d5", bayShort: "E", bayColor: "#ec4899", x: 306, y: 480, label: "PKG-5", zone: "West Bay" },
        { id: "p6", order: 6, weight: 3, bayId: "d6", bayShort: "F", bayColor: "#22d3ee", x: 980, y: 180, label: "PKG-6", zone: "East North" },
      ],
      guards: [
        {
          name: "Freight Guard",
          waypoints: [
            { x: 458, y: 360 },
            { x: 686, y: 360 },
            { x: 686, y: 212 },
            { x: 458, y: 212 },
          ],
          patrolSpeed: 54,
          investigateSpeed: 76,
          chaseSpeed: 108,
          pauseDuration: 1.15,
          fov: 1.0,
          range: 210,
          detectRate: 1.05,
          awarenessRange: 140,
        },
        {
          name: "South Watch",
          waypoints: [
            { x: 468, y: 616 },
            { x: 794, y: 616 },
          ],
          patrolSpeed: 68,
          investigateSpeed: 92,
          chaseSpeed: 124,
          pauseDuration: 0.95,
          fov: 0.82,
          range: 245,
          detectRate: 1.25,
          awarenessRange: 155,
        },
        {
          name: "East Sentry",
          waypoints: [
            { x: 1056, y: 198 },
            { x: 1056, y: 522 },
          ],
          patrolSpeed: 76,
          investigateSpeed: 100,
          chaseSpeed: 132,
          pauseDuration: 0.85,
          fov: 0.96,
          range: 185,
          detectRate: 1.4,
          awarenessRange: 150,
        },
      ],
      cameras: [
        {
          x: 268,
          y: 360,
          baseAngle: 0,
          sweepAmp: 0.64,
          sweepSpeed: 0.72,
          phase: 0,
          fov: 0.66,
          range: 235,
        },
        {
          x: 1248,
          y: 188,
          baseAngle: Math.PI - 0.34,
          sweepAmp: 0.48,
          sweepSpeed: 0.64,
          phase: 1.4,
          fov: 0.62,
          range: 245,
        },
      ],
    },
    {
      id: 2,
      sectorLabel: "LVL 2 • DEPOT-09",
      timeLimit: 145,
      layout: LVL2_LAYOUT,
      packages: [
        { id: "p1", order: 1, weight: 1, bayId: "d1", bayShort: "A", bayColor: "#38bdf8", x: 710, y: 260, label: "PKG-1", zone: "Storage Room A" },
        { id: "p2", order: 2, weight: 2, bayId: "d2", bayShort: "B", bayColor: "#10b981", x: 1056, y: 540, label: "PKG-2", zone: "Conveyor Hall" },
        { id: "p3", order: 3, weight: 1, bayId: "d3", bayShort: "C", bayColor: "#a855f7", x: 710, y: 820, label: "PKG-3", zone: "Storage Room B" },
        { id: "p4", order: 4, weight: 2, bayId: "d4", bayShort: "D", bayColor: "#f59e0b", x: 1580, y: 540, label: "PKG-4", zone: "Restricted Vault" },
        { id: "p5", order: 5, weight: 2, bayId: "d5", bayShort: "E", bayColor: "#ec4899", x: 320, y: 540, label: "PKG-5", zone: "West Corridor" },
        { id: "p6", order: 6, weight: 3, bayId: "d6", bayShort: "F", bayColor: "#22d3ee", x: 1420, y: 220, label: "PKG-6", zone: "North Vault" },
      ],
      guards: [
        {
          name: "North Guard",
          waypoints: [
            { x: 492, y: 112 },
            { x: 950, y: 112 },
            { x: 950, y: 318 },
            { x: 492, y: 318 },
          ],
          patrolSpeed: 62,
          investigateSpeed: 86,
          chaseSpeed: 118,
          pauseDuration: 0.95,
          fov: 0.98,
          range: 215,
          detectRate: 1.1,
          awarenessRange: 145,
        },
        {
          name: "South Guard",
          waypoints: [
            { x: 492, y: 968 },
            { x: 950, y: 968 },
            { x: 950, y: 762 },
            { x: 492, y: 762 },
          ],
          patrolSpeed: 72,
          investigateSpeed: 96,
          chaseSpeed: 128,
          pauseDuration: 0.85,
          fov: 0.86,
          range: 245,
          detectRate: 1.25,
          awarenessRange: 155,
        },
        {
          name: "Vault Guard",
          waypoints: [
            { x: 1396, y: 204 },
            { x: 1396, y: 876 },
          ],
          patrolSpeed: 80,
          investigateSpeed: 104,
          chaseSpeed: 136,
          pauseDuration: 0.8,
          fov: 1.02,
          range: 195,
          detectRate: 1.45,
          awarenessRange: 165,
        },
      ],
      cameras: [
        {
          x: 244,
          y: 540,
          baseAngle: 0,
          sweepAmp: 0.62,
          sweepSpeed: 0.72,
          phase: 0,
          fov: 0.66,
          range: 245,
        },
        {
          x: 1266,
          y: 390,
          baseAngle: Math.PI,
          sweepAmp: 0.56,
          sweepSpeed: 0.68,
          phase: 1.6,
          fov: 0.64,
          range: 255,
        },
        {
          x: 1888,
          y: 360,
          baseAngle: Math.PI - 0.25,
          sweepAmp: 0.52,
          sweepSpeed: 0.62,
          phase: 2.8,
          fov: 0.62,
          range: 250,
        },
      ],
    },
    {
      id: 3,
      sectorLabel: "LVL 3 • DEPOT-12",
      timeLimit: 165,
      layout: LVL3_LAYOUT,
      packages: [
        { id: "p1", order: 1, weight: 1, bayId: "d1", bayShort: "A", bayColor: "#38bdf8", x: 960, y: 120, label: "PKG-1", zone: "North Corridor" },
        { id: "p2", order: 2, weight: 2, bayId: "d2", bayShort: "B", bayColor: "#10b981", x: 1056, y: 540, label: "PKG-2", zone: "Conveyor Hall" },
        { id: "p3", order: 3, weight: 1, bayId: "d3", bayShort: "C", bayColor: "#a855f7", x: 960, y: 960, label: "PKG-3", zone: "South Corridor" },
        { id: "p4", order: 4, weight: 2, bayId: "d4", bayShort: "D", bayColor: "#f59e0b", x: 1580, y: 540, label: "PKG-4", zone: "Black-Site Vault" },
        { id: "p5", order: 5, weight: 2, bayId: "d5", bayShort: "E", bayColor: "#ec4899", x: 320, y: 540, label: "PKG-5", zone: "West Choke" },
        { id: "p6", order: 6, weight: 3, bayId: "d6", bayShort: "F", bayColor: "#22d3ee", x: 1420, y: 220, label: "PKG-6", zone: "North Vault" },
      ],
      guards: [
        {
          name: "Alpha Sweeper",
          behavior: "sweeper",
          unpredictable: true,
          waypoints: [
            { x: 492, y: 112 },
            { x: 950, y: 112 },
            { x: 950, y: 318 },
            { x: 492, y: 318 },
          ],
          patrolSpeed: 84,
          investigateSpeed: 110,
          chaseSpeed: 144,
          pauseDuration: 0.65,
          fov: 1.24,
          range: 260,
          detectRate: 1.35,
          awarenessRange: 175,
        },
        {
          name: "Beta Sentinel",
          behavior: "sentinel",
          unpredictable: true,
          waypoints: [
            { x: 492, y: 968 },
            { x: 950, y: 968 },
            { x: 950, y: 762 },
            { x: 492, y: 762 },
          ],
          patrolSpeed: 90,
          investigateSpeed: 116,
          chaseSpeed: 150,
          pauseDuration: 0.6,
          fov: 0.98,
          range: 290,
          detectRate: 1.45,
          awarenessRange: 180,
        },
        {
          name: "Gamma Hunter",
          behavior: "hunter",
          unpredictable: true,
          waypoints: [
            { x: 320, y: 220 },
            { x: 320, y: 860 },
          ],
          patrolSpeed: 88,
          investigateSpeed: 120,
          chaseSpeed: 152,
          pauseDuration: 0.55,
          fov: 1.12,
          range: 245,
          detectRate: 1.4,
          awarenessRange: 205,
        },
        {
          name: "Delta Tracker",
          behavior: "tracker",
          unpredictable: true,
          waypoints: [
            { x: 1060, y: 420 },
            { x: 1060, y: 660 },
            { x: 1220, y: 660 },
            { x: 1220, y: 420 },
          ],
          patrolSpeed: 94,
          investigateSpeed: 122,
          chaseSpeed: 156,
          pauseDuration: 0.5,
          fov: 1.16,
          range: 255,
          detectRate: 1.6,
          awarenessRange: 185,
        },
        {
          name: "Omega Interceptor",
          behavior: "interceptor",
          unpredictable: true,
          waypoints: [
            { x: 1396, y: 180 },
            { x: 1396, y: 900 },
          ],
          patrolSpeed: 98,
          investigateSpeed: 126,
          chaseSpeed: 160,
          pauseDuration: 0.55,
          fov: 1.18,
          range: 265,
          detectRate: 1.65,
          awarenessRange: 195,
        },
      ],
      cameras: [
        { x: 244, y: 540, baseAngle: 0, sweepAmp: 0.68, sweepSpeed: 0.85, phase: 0, fov: 0.7, range: 255 },
        { x: 1266, y: 390, baseAngle: Math.PI, sweepAmp: 0.62, sweepSpeed: 0.82, phase: 1.2, fov: 0.68, range: 265 },
        { x: 1888, y: 360, baseAngle: Math.PI - 0.25, sweepAmp: 0.58, sweepSpeed: 0.78, phase: 2.4, fov: 0.66, range: 260 },
        { x: 1888, y: 720, baseAngle: Math.PI + 0.25, sweepAmp: 0.58, sweepSpeed: 0.78, phase: 0.8, fov: 0.66, range: 260 },
      ],
      boss: {
        name: "COMMANDER VEX",
        x: 1620,
        y: 540,
        waypoints: [
          { x: 1620, y: 260 },
          { x: 1620, y: 820 },
        ],
        maxHealth: 100,
        speed: 86,
        chaseSpeed: 138,
        fov: 1.35,
        range: 295,
        detectRate: 1.75,
      },
    },
  ];

  const UNLOCK_STORAGE_KEY = "stealth_courier_lvl2_unlocked";
  const UNLOCK_LVL3_KEY = "stealth_courier_lvl3_unlocked";
  const BEST_SCORE_KEY = "stealth_courier_best_score";
  function loadBestScore() {
    try {
      return parseInt(window.localStorage.getItem(BEST_SCORE_KEY) || "0", 10) || 0;
    } catch {
      return 0;
    }
  }
  function saveBestScore(s) {
    try {
      window.localStorage.setItem(BEST_SCORE_KEY, String(s));
    } catch {
      // Ignore
    }
  }
  function loadLevel2Unlock() {
    try {
      return window.localStorage.getItem(UNLOCK_STORAGE_KEY) === "1";
    } catch {
      return false;
    }
  }
  function saveLevel2Unlock() {
    try {
      window.localStorage.setItem(UNLOCK_STORAGE_KEY, "1");
    } catch {
      // Ignore storage restrictions
    }
  }
  function loadLevel3Unlock() {
    try {
      return window.localStorage.getItem(UNLOCK_LVL3_KEY) === "1";
    } catch {
      return false;
    }
  }
  function saveLevel3Unlock() {
    try {
      window.localStorage.setItem(UNLOCK_LVL3_KEY, "1");
    } catch {
      // Ignore storage restrictions
    }
  }

  // ========================================================================
  // Procedural Audio Engine (Web Audio API — zero external assets)
  // ========================================================================
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    unlock() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    }

    _tone(freq, dur, type = "sine", vol = 0.08, endFreq = null) {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
      }
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }

    step(loud) {
      this._tone(loud ? 115 : 85, loud ? 0.07 : 0.05, "triangle", loud ? 0.04 : 0.02, 48);
    }

    grateStep() {
      this._tone(520, 0.09, "square", 0.035, 190);
      this._tone(880, 0.06, "triangle", 0.025, 340);
    }

    dash() {
      this._tone(260, 0.14, "sawtooth", 0.035, 90);
    }

    pickup() {
      this._tone(587.33, 0.11, "triangle", 0.08);
      setTimeout(() => this._tone(880, 0.16, "triangle", 0.08), 75);
    }

    fragileBump() {
      this._tone(1320, 0.08, "sine", 0.06, 980);
      setTimeout(() => this._tone(1760, 0.09, "triangle", 0.045, 760), 40);
    }

    lockedDrop() {
      this._tone(190, 0.12, "square", 0.045, 145);
    }

    suspicious() {
      this._tone(340, 0.16, "sine", 0.06, 460);
    }

    alert() {
      this._tone(540, 0.12, "sawtooth", 0.07, 740);
      setTimeout(() => this._tone(760, 0.18, "sawtooth", 0.07, 520), 110);
    }

    alarmSiren() {
      this._tone(620, 0.22, "sawtooth", 0.05, 880);
      setTimeout(() => this._tone(880, 0.22, "sawtooth", 0.045, 580), 210);
    }

    hurt() {
      this._tone(185, 0.14, "sawtooth", 0.065, 92);
    }

    caught() {
      this._tone(240, 0.25, "sawtooth", 0.09, 110);
      setTimeout(() => this._tone(160, 0.35, "square", 0.08, 70), 160);
    }

    delivered() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        setTimeout(() => this._tone(n, 0.26, "triangle", 0.08), i * 85);
      });
    }
  }

  const sfx = new SoundEngine();

  // ========================================================================
  // Offscreen Baked Floor Texture (high performance concrete & markings)
  // ========================================================================
  const floorCanvas = document.createElement("canvas");
  floorCanvas.width = VIEW_W;
  floorCanvas.height = VIEW_H;
  const fctx = floorCanvas.getContext("2d");

  function bakeWarehouseFloor() {
    const L = (typeof state !== "undefined" && state.layout) ? state.layout : LVL1_LAYOUT;
    const W = L.worldW;
    const H = L.worldH;
    floorCanvas.width = W;
    floorCanvas.height = H;

    // Base dark industrial concrete (extra dark for Level 3 high-security)
    const baseGrad = fctx.createLinearGradient(0, 0, W, H);
    if (L.darkTheme) {
      baseGrad.addColorStop(0, "#0b1017");
      baseGrad.addColorStop(0.5, "#101722");
      baseGrad.addColorStop(1, "#090d13");
    } else {
      baseGrad.addColorStop(0, "#1c242f");
      baseGrad.addColorStop(0.5, "#212a36");
      baseGrad.addColorStop(1, "#19212c");
    }
    fctx.fillStyle = baseGrad;
    fctx.fillRect(0, 0, W, H);

    // Restricted areas (subtle crimson-tinted floor + hazard border)
    for (const rz of L.restrictedZones || []) {
      fctx.fillStyle = "rgba(127, 29, 29, 0.14)";
      fctx.fillRect(rz.x, rz.y, rz.w, rz.h);
      fctx.strokeStyle = "rgba(239, 68, 68, 0.25)";
      fctx.lineWidth = 2;
      fctx.setLineDash([12, 8]);
      fctx.strokeRect(rz.x + 2, rz.y + 2, rz.w - 4, rz.h - 4);
      fctx.setLineDash([]);
    }

    // Concrete slab joints
    fctx.strokeStyle = "rgba(8, 12, 18, 0.48)";
    fctx.lineWidth = 1.5;
    for (let x = WALL_T; x < W - WALL_T; x += 96) {
      fctx.beginPath();
      fctx.moveTo(x, WALL_T);
      fctx.lineTo(x, H - WALL_T);
      fctx.stroke();
    }
    for (let y = WALL_T; y < H - WALL_T; y += 96) {
      fctx.beginPath();
      fctx.moveTo(WALL_T, y);
      fctx.lineTo(W - WALL_T, y);
      fctx.stroke();
    }

    // Subtle concrete speckles & surface wear (deterministic pseudo-random)
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const speckleCount = Math.round((W * H) / 1480);
    for (let i = 0; i < speckleCount; i++) {
      const px = WALL_T + rand() * (W - WALL_T * 2);
      const py = WALL_T + rand() * (H - WALL_T * 2);
      const sz = 1 + rand() * 3.5;
      fctx.fillStyle = rand() > 0.5 ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.08)";
      fctx.fillRect(px, py, sz, sz);
    }

    // Subtle tire scuff arcs near forklift & entry
    fctx.strokeStyle = "rgba(10, 14, 20, 0.25)";
    fctx.lineWidth = 5;
    fctx.beginPath();
    fctx.arc(360, 520, 95, 0.2, 1.4);
    fctx.stroke();
    fctx.beginPath();
    fctx.arc(360, 520, 76, 0.25, 1.35);
    fctx.stroke();

    // Oil stain accents near drums
    for (const d of DRUMS) {
      const rg = fctx.createRadialGradient(d.x + 6, d.y + 8, 2, d.x + 6, d.y + 8, 26);
      rg.addColorStop(0, "rgba(7, 10, 14, 0.35)");
      rg.addColorStop(1, "rgba(7, 10, 14, 0)");
      fctx.fillStyle = rg;
      fctx.beginPath();
      fctx.arc(d.x + 6, d.y + 8, 26, 0, Math.PI * 2);
      fctx.fill();
    }

    // Painted warehouse walkways (slightly lighter slate with amber borders)
    fctx.fillStyle = "#263140";
    for (const w of WALKWAYS) {
      fctx.fillRect(w.x, w.y, w.w, w.h);
    }

    // Subtle amber edge lines on main horizontal spine & wing lanes
    fctx.strokeStyle = "rgba(245, 158, 11, 0.28)";
    fctx.lineWidth = 2;
    for (const w of WALKWAYS) {
      fctx.strokeRect(w.x + 1, w.y + 1, w.w - 2, w.h - 2);
    }

    // Center dashed directional guide on main freight spine
    fctx.save();
    fctx.setLineDash([16, 14]);
    fctx.strokeStyle = "rgba(245, 158, 11, 0.34)";
    fctx.lineWidth = 2.5;
    fctx.beginPath();
    fctx.moveTo(190, 360);
    fctx.lineTo(1090, 360);
    fctx.stroke();
    fctx.restore();

    // Stenciled floor arrows guiding from West Bay -> East Drop Zone
    fctx.fillStyle = "rgba(245, 158, 11, 0.16)";
    for (const ax of [300, 660, 920]) {
      drawFloorChevron(fctx, ax, 360, 16);
    }

    // Stenciled floor labels
    fctx.save();
    fctx.font = "700 11px ui-monospace, Consolas, monospace";
    fctx.fillStyle = "rgba(203, 213, 225, 0.24)";
    fctx.letterSpacing = "2px";
    fctx.textAlign = "center";
    fctx.fillText("NORTH WING • SEC-A", 575, 52);
    fctx.fillText("MAIN FREIGHT LANE", 620, 314);
    fctx.fillText("SOUTH BAY • SEC-C", 575, 678);
    fctx.fillText("EAST VAULT", 1044, 168);
    fctx.restore();

    // Entry loading bay markings (West)
    fctx.fillStyle = "rgba(56, 189, 248, 0.08)";
    fctx.fillRect(ENTRY_ZONE.x, ENTRY_ZONE.y, ENTRY_ZONE.w, ENTRY_ZONE.h);
    fctx.strokeStyle = "rgba(56, 189, 248, 0.42)";
    fctx.lineWidth = 2;
    fctx.setLineDash([8, 6]);
    fctx.strokeRect(ENTRY_ZONE.x, ENTRY_ZONE.y, ENTRY_ZONE.w, ENTRY_ZONE.h);
    fctx.setLineDash([]);

    // Roll-up bay shutter on left wall
    fctx.fillStyle = "#334155";
    fctx.fillRect(0, 300, WALL_T, 120);
    fctx.fillStyle = "#475569";
    for (let sy = 306; sy < 416; sy += 12) {
      fctx.fillRect(2, sy, WALL_T - 6, 5);
    }
    fctx.fillStyle = "rgba(56, 189, 248, 0.65)";
    fctx.fillRect(WALL_T - 4, 300, 4, 120);

    // Entry label
    fctx.save();
    fctx.font = "800 10px ui-monospace, Consolas, monospace";
    fctx.fillStyle = "rgba(125, 211, 252, 0.58)";
    fctx.textAlign = "center";
    fctx.fillText("ENTRY BAY", ENTRY_ZONE.x + ENTRY_ZONE.w / 2, ENTRY_ZONE.y + 18);
    fctx.restore();

    // Hiding areas behind boxes, walls, and shelves (baked base shadow weave)
    for (const sz of state.layout.shadowZones) {
      fctx.fillStyle = "rgba(8, 16, 28, 0.56)";
      fctx.fillRect(sz.x, sz.y, sz.w, sz.h);

      // Subtle diagonal shadow hatching so hiding zones stand out immediately
      fctx.save();
      fctx.beginPath();
      fctx.rect(sz.x, sz.y, sz.w, sz.h);
      fctx.clip();
      fctx.strokeStyle = "rgba(56, 189, 248, 0.08)";
      fctx.lineWidth = 4;
      for (let sx = sz.x - sz.h; sx < sz.x + sz.w + sz.h; sx += 14) {
        fctx.beginPath();
        fctx.moveTo(sx, sz.y);
        fctx.lineTo(sx + sz.h, sz.y + sz.h);
        fctx.stroke();
      }
      fctx.restore();

      fctx.strokeStyle = "rgba(56, 189, 248, 0.3)";
      fctx.lineWidth = 1.4;
      fctx.setLineDash([5, 4]);
      fctx.strokeRect(sz.x + 1, sz.y + 1, sz.w - 2, sz.h - 2);
      fctx.setLineDash([]);

      // Small corner label indicating hiding cover type
      fctx.font = "700 8px ui-monospace, Consolas, monospace";
      fctx.fillStyle = "rgba(125, 211, 252, 0.42)";
      fctx.textAlign = "center";
      fctx.fillText(`HIDE•${sz.coverType}`, sz.x + sz.w / 2, sz.y + sz.h / 2 + 3);
    }

    // Metal noise grates
    for (const g of L.noiseGrates) {
      fctx.fillStyle = "#1a222c";
      fctx.fillRect(g.x, g.y, g.w, g.h);
      fctx.strokeStyle = "#4b5563";
      fctx.lineWidth = 2;
      fctx.strokeRect(g.x, g.y, g.w, g.h);
      fctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
      fctx.lineWidth = 1.5;
      for (let gx = g.x + 10; gx < g.x + g.w - 4; gx += 12) {
        fctx.beginPath();
        fctx.moveTo(gx, g.y + 4);
        fctx.lineTo(gx, g.y + g.h - 4);
        fctx.stroke();
      }
      fctx.strokeStyle = "rgba(245, 158, 11, 0.28)";
      fctx.lineWidth = 2;
      fctx.strokeRect(g.x - 1, g.y - 1, g.w + 2, g.h + 2);
    }

    // Overhead ambient light pools (warm industrial fixtures)
    const lights = [
      { x: ez.x + 80, y: ez.y + 74, r: 170, c: "rgba(56, 189, 248, 0.08)" },
      { x: W * 0.45, y: H * 0.16, r: 185, c: "rgba(251, 191, 36, 0.065)" },
      { x: W * 0.45, y: H * 0.5, r: 210, c: "rgba(251, 191, 36, 0.075)" },
      { x: W * 0.45, y: H * 0.84, r: 185, c: "rgba(251, 191, 36, 0.065)" },
      { x: W - 120, y: H * 0.5, r: 220, c: "rgba(16, 185, 129, 0.09)" },
    ];
    for (const l of lights) {
      const lg = fctx.createRadialGradient(l.x, l.y, 12, l.x, l.y, l.r);
      lg.addColorStop(0, l.c);
      lg.addColorStop(1, "rgba(0,0,0,0)");
      fctx.fillStyle = lg;
      fctx.beginPath();
      fctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
      fctx.fill();
    }
  }

  function drawFloorChevron(context, x, y, size) {
    context.beginPath();
    context.moveTo(x - size, y - size * 0.9);
    context.lineTo(x + size * 0.2, y);
    context.lineTo(x - size, y + size * 0.9);
    context.lineTo(x - size * 0.4, y + size * 0.9);
    context.lineTo(x + size * 0.85, y);
    context.lineTo(x - size * 0.4, y - size * 0.9);
    context.closePath();
    context.fill();
  }

  bakeWarehouseFloor();

  // ========================================================================
  // Input State
  // ========================================================================
  const keys = new Set();
  window.addEventListener("keydown", (e) => {
    const code = e.code;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(code)) {
      e.preventDefault();
    }
    sfx.unlock();

    if (code === "KeyM") {
      toggleMute();
      return;
    }
    if (code === "KeyR" && (state.phase === "playing" || state.phase === "caught" || state.phase === "won")) {
      startGame();
      return;
    }
    if (code === "Enter" || code === "Space") {
      if (state.phase === "title" || state.phase === "caught" || state.phase === "won") {
        startGame();
        return;
      }
    }
    if (code === "Space" && state.phase === "playing") {
      triggerDash();
    }
    if (code === "KeyE" && state.phase === "playing") {
      if (!tryAmbushBoss() && !tryInteractSwitch()) {
        tryInteractPackage();
      }
    }
    keys.add(code);
  });

  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
  });

  window.addEventListener("blur", () => keys.clear());

  // Buttons
  startBtn.addEventListener("click", () => {
    sfx.unlock();
    selectLevel(0, true);
  });
  startLvl2Btn.addEventListener("click", () => {
    sfx.unlock();
    if (state.level2Unlocked) selectLevel(1, true);
  });
  nextLevelBtn.addEventListener("click", () => {
    sfx.unlock();
    selectLevel(state.levelIndex + 1, true);
  });
  lvl1Btn.addEventListener("click", () => {
    sfx.unlock();
    selectLevel(0, state.phase !== "title");
  });
  lvl2Btn.addEventListener("click", () => {
    sfx.unlock();
    if (state.level2Unlocked) selectLevel(1, state.phase !== "title");
  });
  lvl3Btn.addEventListener("click", () => {
    sfx.unlock();
    if (state.level3Unlocked) selectLevel(2, state.phase !== "title");
  });
  winRestartBtn.addEventListener("click", () => {
    sfx.unlock();
    startGame();
  });
  retryBtn.addEventListener("click", () => {
    sfx.unlock();
    startGame();
  });
  restartBtn.addEventListener("click", () => {
    sfx.unlock();
    startGame();
  });
  muteBtn.addEventListener("click", () => {
    sfx.unlock();
    toggleMute();
  });

  function toggleMute() {
    const muted = sfx.toggleMute();
    muteBtn.textContent = muted ? "SFX: OFF" : "SFX: ON";
    muteBtn.classList.toggle("muted", muted);
  }

  // ========================================================================
  // Game State
  // ========================================================================
  const state = {
    phase: "title", // 'title' | 'playing' | 'won' | 'caught'
    levelIndex: 0,
    level2Unlocked: loadLevel2Unlock(),
    level3Unlocked: loadLevel3Unlock(),
    time: 0,
    elapsed: 0,
    timeRemaining: 110,
    score: 0,
    bestScore: loadBestScore(),
    finalSequenceActive: false,
    globalDetect: 0,
    alertCount: 0,
    alertState: "stealth", // 'stealth' (SAFE) | 'caution' (SUSPICIOUS) | 'alert' (DETECTED)
    alarmActive: false,
    alarmTimer: 0,
    alarmSirenTimer: 0,
    wasInAlert: false,
    shake: 0,
    player: null,
    guards: [],
    cameras: [],
    packages: [],
    movingPlatforms: [],
    movingObstacles: [],
    lockedDoors: [],
    switches: [],
    securityDoors: [],
    laserGrids: [],
    movingLasers: [],
    drones: [],
    boss: null,
    bossProjectiles: [],
    bossShockwaves: [],
    laserCooldown: 0,
    layout: LVL1_LAYOUT,
    worldW: 1280,
    worldH: 720,
    camX: 0,
    camY: 0,
    solidRects: [],
    occluderSegments: [],
    bumpCooldown: 0,
    joltCooldown: 0,
    pkgBarTimer: 0,
    dropWarnTimer: 0,
    orderWarnTimer: 0,
    deliveryAnims: [],
    floatingTexts: [],
    ripples: [],
    particles: [],
  };

  function createPlayer() {
    const sp = state.layout.playerSpawn;
    return {
      x: sp.x,
      y: sp.y,
      vx: 0,
      vy: 0,
      actualSpeed: 0,
      angle: 0,
      health: PLAYER_MAX_HEALTH,
      maxHealth: PLAYER_MAX_HEALTH,
      hurtFlash: 0,
      contactCooldown: 0,
      damageTickTimer: 0,
      sneaking: false,
      inShadow: false,
      isHidden: false,
      hideCoverType: null,
      onGrate: false,
      dashTimer: 0,
      dashCooldown: 0,
      dashDirX: 1,
      dashDirY: 0,
      stride: 0,
      animBlend: 0,
      idlePhase: 0,
      footSide: 1,
      stepTimer: 0,
      delivered: false,
    };
  }

  function getCurrentLevel() {
    return LEVELS[state.levelIndex] || LEVELS[0];
  }

  function updateLevelUI() {
    const lvl = getCurrentLevel();
    sectorBadge.textContent = lvl.sectorLabel;

    lvl1Btn.classList.toggle("active", state.levelIndex === 0);
    lvl2Btn.classList.toggle("active", state.levelIndex === 1);
    lvl3Btn.classList.toggle("active", state.levelIndex === 2);

    if (state.level2Unlocked) {
      lvl2Btn.disabled = false;
      lvl2Btn.classList.remove("locked");
      lvl2Btn.textContent = "L2";
      lvl2Btn.title = "Play Level 2 — DEPOT-09";
      startLvl2Btn.disabled = false;
      startLvl2Btn.classList.remove("locked");
      startLvl2Btn.textContent = "PLAY LEVEL 2";
    } else {
      lvl2Btn.disabled = true;
      lvl2Btn.classList.add("locked");
      lvl2Btn.textContent = "L2 🔒";
      lvl2Btn.title = "Complete Level 1 to unlock Level 2";
      startLvl2Btn.disabled = true;
      startLvl2Btn.classList.add("locked");
      startLvl2Btn.textContent = "LEVEL 2 🔒";
    }

    if (state.level3Unlocked) {
      lvl3Btn.disabled = false;
      lvl3Btn.classList.remove("locked");
      lvl3Btn.textContent = "L3";
      lvl3Btn.title = "Play Level 3 — DEPOT-12";
    } else {
      lvl3Btn.disabled = true;
      lvl3Btn.classList.add("locked");
      lvl3Btn.textContent = "L3 🔒";
      lvl3Btn.title = "Complete Level 2 to unlock Level 3";
    }
  }

  function selectLevel(index, startImmediately = true) {
    if (index === 1 && !state.level2Unlocked) return;
    if (index === 2 && !state.level3Unlocked) return;
    state.levelIndex = clamp(index, 0, LEVELS.length - 1);
    updateLevelUI();
    if (startImmediately) {
      startGame();
    } else {
      resetEntities();
    }
  }

  function createGuards() {
    return getCurrentLevel().guards.map((cfg) => {
      const start = cfg.waypoints[0];
      const next = cfg.waypoints[1];
      return {
        name: cfg.name,
        x: start.x,
        y: start.y,
        angle: Math.atan2(next.y - start.y, next.x - start.x),
        targetAngle: Math.atan2(next.y - start.y, next.x - start.x),
        waypoints: cfg.waypoints,
        wpIndex: 1,
        patrolSpeed: cfg.patrolSpeed ?? GUARD_PATROL_SPEED,
        investigateSpeed: cfg.investigateSpeed ?? GUARD_INVESTIGATE_SPEED,
        chaseSpeed: cfg.chaseSpeed ?? GUARD_CHASE_SPEED,
        pauseTimer: 0,
        pauseDuration: cfg.pauseDuration,
        fov: cfg.fov,
        range: cfg.range,
        detectRate: cfg.detectRate ?? 1.15,
        awarenessRange: cfg.awarenessRange ?? 145,
        behavior: cfg.behavior ?? "standard",
        unpredictable: Boolean(cfg.unpredictable),
        mode: "patrol", // 'patrol' | 'investigate' | 'alert'
        suspicion: 0,
        investigatePos: null,
        investigateTimer: 0,
        stride: 0,
        sweepBase: 0,
        sweepTimer: 0,
      };
    });
  }

  function createCameras() {
    return getCurrentLevel().cameras.map((cfg) => ({
      ...cfg,
      angle: cfg.baseAngle,
      suspicion: 0,
      alerted: false,
    }));
  }

  function createPackages() {
    return getCurrentLevel().packages.map((pkg) => ({
      ...pkg,
      collected: false,
      delivered: false,
      health: 100,
    }));
  }

  function getCollectedPackages() {
    return state.packages.filter((pkg) => pkg.collected);
  }

  function getCarriedPackages() {
    return state.packages.filter((pkg) => pkg.collected && !pkg.delivered);
  }

  function getDeliveredPackages() {
    return state.packages.filter((pkg) => pkg.delivered);
  }

  function getCarriedWeight() {
    return getCarriedPackages().reduce((sum, pkg) => sum + (pkg.weight || 1), 0);
  }

  function getCargoHealthPct() {
    const collected = getCollectedPackages();
    if (collected.length === 0) return null;
    const minHealth = Math.min(...collected.map((pkg) => pkg.health));
    return Math.ceil(clamp(minHealth, 0, 100));
  }

  function getPkgStateFromHealth(hp) {
    if (hp <= 0) return "ruined";
    if (hp < 25) return "critical";
    if (hp < 50) return "cracked";
    if (hp < 80) return "scuffed";
    return "intact";
  }

  function getPackageConditionState() {
    const collected = getCollectedPackages();
    if (state.player && state.player.delivered) return "delivered";
    if (collected.length === 0) return "seeking";
    const pct = getCargoHealthPct();
    if (pct <= 0) return "ruined";
    if (pct < 25) return "critical";
    if (pct < 50) return "cracked";
    if (pct < 80) return "scuffed";
    if (collected.length === state.packages.length) return "ready";
    return "intact";
  }

  function getConditionLabel(cond) {
    if (cond === "delivered") return "DELIVERED";
    if (cond === "seeking") return "SEEKING";
    if (cond === "ruined") return "RUINED";
    if (cond === "critical") return "FRAGILE!";
    if (cond === "cracked") return "CRACKED";
    if (cond === "scuffed") return "SCUFFED";
    if (cond === "ready") return "ALL INTACT";
    return "INTACT";
  }

  function addFloatingText(x, y, text, color = "#fde68a") {
    state.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 1.05,
      maxLife: 1.05,
    });
  }

  function getNextCollectOrder() {
    const next = state.packages.find((pkg) => !pkg.collected);
    return next ? next.order : null;
  }

  function getNextDeliverOrder() {
    const next = state.packages.find((pkg) => !pkg.delivered);
    return next ? next.order : null;
  }

  function collectPackage(pkg) {
    if (!pkg || pkg.collected) return;
    const expectedOrder = getNextCollectOrder();
    if (expectedOrder !== null && pkg.order !== expectedOrder) {
      if (state.orderWarnTimer <= 0) {
        state.orderWarnTimer = 1.6;
        sfx.lockedDrop();
        addFloatingText(pkg.x, pkg.y - 24, `COLLECT PKG-${expectedOrder} FIRST!`, "#fca5a5");
      }
      return;
    }
    pkg.collected = true;
    state.score += 150;
    sfx.pickup();

    const collectedCount = getCollectedPackages().length;
    addFloatingText(
      pkg.x,
      pkg.y - 22,
      `+ ${pkg.label} (${collectedCount}/${state.packages.length})`,
      collectedCount === state.packages.length ? "#6ee7b7" : "#fde68a"
    );

    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 42 + Math.random() * 98;
      state.particles.push({
        x: pkg.x,
        y: pkg.y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        size: 2.5 + Math.random() * 2.2,
        color: i % 2 === 0 ? "#fbbf24" : "#fef08a",
      });
    }

    updateHUD();
  }

  function tryInteractPackage() {
    const p = state.player;
    if (!p) return;
    let nearest = null;
    let bestDist = Infinity;
    for (const pkg of state.packages) {
      if (pkg.collected) continue;
      const d = Math.hypot(p.x - pkg.x, p.y - pkg.y);
      if (d <= PACKAGE_INTERACT_RADIUS && d < bestDist) {
        bestDist = d;
        nearest = pkg;
      }
    }
    if (nearest) collectPackage(nearest);
  }

  function damageCarriedPackages(amount, label, kind = "collision") {
    const collected = getCarriedPackages();
    if (collected.length === 0 || state.phase !== "playing") return;
    if (kind === "collision" && state.bumpCooldown > 0) return;
    if (kind === "jolt" && state.joltCooldown > 0) return;

    if (kind === "collision") state.bumpCooldown = 0.58;
    else if (kind === "jolt") state.joltCooldown = 0.65;

    state.pkgBarTimer = 2.0;
    state.shake = Math.max(state.shake, amount >= 16 ? 6.5 : 3.2);
    sfx.fragileBump();

    for (const pkg of collected) {
      pkg.health = Math.max(0, pkg.health - amount);
    }

    // Impact sparks burst around courier satchel
    const p = state.player;
    const sparkCount = amount >= 16 ? 12 : 6;
    for (let i = 0; i < sparkCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 35 + Math.random() * (amount >= 16 ? 105 : 60);
      state.particles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.28 + Math.random() * 0.2,
        maxLife: 0.48,
        size: amount >= 16 ? 2.8 : 2.1,
        color: amount >= 16 ? "#f87171" : "#fbbf24",
      });
    }

    const col = amount >= 16 ? "#fca5a5" : "#fde68a";
    addFloatingText(p.x, p.y - 28, `${label} -${Math.round(amount)}%`, col);

    // Require every package to remain 100% undamaged throughout the mission
    if (collected.some((pkg) => pkg.health < 100)) {
      triggerCaught("A fragile package was damaged! Every package must remain 100% undamaged.");
      return;
    }

    updateHUD();
  }

  function rebuildLevelGeometry() {
    const L = getCurrentLevel().layout || LVL1_LAYOUT;
    state.layout = L;
    state.worldW = L.worldW;
    state.worldH = L.worldH;
    state.solidRects = [...L.walls, ...L.obstacles];

    state.movingPlatforms = (L.movingPlatforms || []).map((mp) => ({
      ...mp,
      x: mp.startX,
      y: mp.startY,
      dx: 0,
      dy: 0,
      t: 0,
      dir: 1,
      pauseTimer: 0,
    }));

    state.movingObstacles = (L.movingObstacles || []).map((mo) => ({
      ...mo,
      x: mo.startX,
      y: mo.startY,
      t: 0,
      dir: 1,
      pauseTimer: 0,
      kind: "movingObstacle",
    }));

    state.lockedDoors = (L.lockedDoors || []).map((ld) => ({
      ...ld,
      isOpen: false,
    }));

    state.switches = (L.switches || []).map((sw) => ({
      ...sw,
      activated: false,
    }));

    state.securityDoors = (L.securityDoors || []).map((sd) => ({
      ...sd,
      isOpen: true,
      stateLabel: "OPEN",
    }));

    state.laserGrids = (L.laserGrids || []).map((lg) => ({
      ...lg,
      active: true,
    }));

    state.movingLasers = (L.movingLasers || []).map((ml) => ({
      ...ml,
      t: 0,
      dir: 1,
      pauseTimer: 0,
      curX1: ml.x1,
      curY1: ml.y1,
      curX2: ml.x2,
      curY2: ml.y2,
    }));

    state.drones = (L.drones || []).map((dr) => ({
      ...dr,
      x: dr.waypoints[0].x,
      y: dr.waypoints[0].y,
      wpIndex: 1,
      angle: 0,
      suspicion: 0,
    }));

    const bossCfg = getCurrentLevel().boss;
    state.boss = bossCfg
      ? {
          ...bossCfg,
          health: bossCfg.maxHealth,
          defeated: false,
          wpIndex: 1,
          angle: Math.PI,
          suspicion: 0,
          mode: "patrol",
          attackTimer: 2.6,
          attackPattern: 0,
          reinforceStage: 0,
          stunTimer: 0,
          envCooldown: 0,
        }
      : null;
    state.bossProjectiles = [];
    state.bossShockwaves = [];

    rebuildOccluders();
    bakeWarehouseFloor();
  }

  function rebuildOccluders() {
    const segs = [];
    const closedDoors = state.securityDoors.filter((d) => !d.isOpen);
    const closedLocked = state.lockedDoors.filter((d) => !d.isOpen);
    const rects = [...state.solidRects, ...closedDoors, ...closedLocked];
    for (const r of rects) {
      segs.push(
        { x1: r.x, y1: r.y, x2: r.x + r.w, y2: r.y },
        { x1: r.x + r.w, y1: r.y, x2: r.x + r.w, y2: r.y + r.h },
        { x1: r.x + r.w, y1: r.y + r.h, x2: r.x, y2: r.y + r.h },
        { x1: r.x, y1: r.y + r.h, x2: r.x, y2: r.y }
      );
    }
    state.occluderSegments = segs;
  }

  function resetEntities() {
    rebuildLevelGeometry();
    state.elapsed = 0;
    state.score = 0;
    state.timeRemaining = getCurrentLevel().timeLimit || 120;
    state.finalSequenceActive = false;
    state.globalDetect = 0;
    state.alertCount = 0;
    state.alertState = "stealth";
    state.alarmActive = false;
    state.alarmTimer = 0;
    state.alarmSirenTimer = 0;
    state.wasInAlert = false;
    state.shake = 0;
    state.bumpCooldown = 0;
    state.joltCooldown = 0;
    state.pkgBarTimer = 0;
    state.dropWarnTimer = 0;
    state.orderWarnTimer = 0;
    state.deliveryAnims = [];
    state.player = createPlayer();
    state.camX = clamp(state.player.x - VIEW_W / 2, 0, Math.max(0, state.worldW - VIEW_W));
    state.camY = clamp(state.player.y - VIEW_H / 2, 0, Math.max(0, state.worldH - VIEW_H));
    state.guards = createGuards();
    state.cameras = createCameras();
    state.packages = createPackages();
    state.floatingTexts = [];
    state.ripples = [];
    state.particles = [];
    updateHUD();
  }

  function startGame() {
    resetEntities();
    state.phase = "playing";
    startOverlay.classList.add("hidden");
    winOverlay.classList.add("hidden");
    caughtOverlay.classList.add("hidden");
    updateHUD();
  }

  function triggerCaught(reason) {
    if (state.phase !== "playing") return;
    state.phase = "caught";
    state.shake = 10;
    sfx.caught();
    if (state.score > state.bestScore) {
      state.bestScore = state.score;
      saveBestScore(state.bestScore);
    }
    caughtReasonEl.textContent = reason;
    goLevelEl.textContent = String(state.levelIndex + 1);
    goDeliveredEl.textContent = `${getDeliveredPackages().length} / ${state.packages.length}`;
    goScoreEl.textContent = String(state.score);
    goBestEl.textContent = String(state.bestScore);
    caughtOverlay.classList.remove("hidden");
    updateHUD();
  }

  function triggerWin() {
    if (state.phase !== "playing") return;
    state.phase = "won";
    state.player.delivered = true;
    sfx.delivered();

    // Unlock Level 2 after Level 1; unlock Level 3 ONLY after Level 2
    const justUnlockedLvl2 = state.levelIndex === 0 && !state.level2Unlocked;
    const justUnlockedLvl3 = state.levelIndex === 1 && !state.level3Unlocked;
    if (state.levelIndex === 0) {
      state.level2Unlocked = true;
      saveLevel2Unlock();
    } else if (state.levelIndex === 1) {
      state.level3Unlocked = true;
      saveLevel3Unlock();
    }
    updateLevelUI();

    // Burst celebration particles
    for (let i = 0; i < 32; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 55 + Math.random() * 145;
      state.particles.push({
        x: state.player.x,
        y: state.player.y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.65 + Math.random() * 0.45,
        maxLife: 1.0,
        size: 3 + Math.random() * 3,
        color: i % 3 === 0 ? "#38bdf8" : i % 3 === 1 ? "#34d399" : "#fcd34d",
      });
    }

    const totalPkg = state.packages.length;
    const deliveredCount = getDeliveredPackages().length;
    const hpPct = getCargoHealthPct() ?? 100;
    const pkgState = getPkgStateFromHealth(hpPct);
    const condLabel = `${getConditionLabel(pkgState)} ${hpPct}%`;

    let grade = "B";
    if (state.alertCount === 0 && hpPct >= 95 && state.elapsed <= (state.levelIndex === 0 ? 55 : 70)) grade = "S+";
    else if (state.alertCount === 0 && hpPct >= 80) grade = "S";
    else if (hpPct >= 65) grade = "A";
    else if (hpPct >= 40) grade = "B";
    else grade = "C";

    if (state.levelIndex === 0) {
      winKickerEl.textContent = "LEVEL 1 CLEARED • DEPOT-04";
      winTitleEl.textContent = "ALL PACKAGES DELIVERED";
      unlockBannerEl.classList.remove("hidden");
      unlockBannerEl.textContent = justUnlockedLvl2
        ? "LEVEL 2 UNLOCKED — DEPOT-09"
        : "LEVEL 2 READY — DEPOT-09";
      nextLevelBtn.textContent = "PLAY LEVEL 2 →";
      nextLevelBtn.classList.remove("hidden");
      winRestartBtn.textContent = "REPLAY L1";
    } else if (state.levelIndex === 1) {
      winKickerEl.textContent = "LEVEL 2 CLEARED • DEPOT-09";
      winTitleEl.textContent = "ALL PACKAGES DELIVERED";
      unlockBannerEl.classList.remove("hidden");
      unlockBannerEl.textContent = justUnlockedLvl3
        ? "LEVEL 3 UNLOCKED — DEPOT-12"
        : "LEVEL 3 READY — DEPOT-12";
      nextLevelBtn.textContent = "PLAY LEVEL 3 →";
      nextLevelBtn.classList.remove("hidden");
      winRestartBtn.textContent = "REPLAY L2";
    } else {
      winKickerEl.textContent = "ALL 3 LEVELS CLEARED";
      winTitleEl.textContent = "MASTER COURIER";
      unlockBannerEl.classList.add("hidden");
      nextLevelBtn.classList.add("hidden");
      winRestartBtn.textContent = "PLAY AGAIN";
    }

    const timeBonus = Math.round(state.timeRemaining * 10);
    const stealthBonus = state.alertCount === 0 ? 500 : 0;
    state.score += timeBonus + stealthBonus;
    if (state.score > state.bestScore) {
      state.bestScore = state.score;
      saveBestScore(state.bestScore);
    }

    winTimeEl.textContent = formatTime(state.elapsed);
    winPackagesEl.textContent = `${deliveredCount} / ${totalPkg}`;
    winConditionEl.textContent = condLabel;
    winConditionEl.style.color =
      hpPct < 25 ? "#fca5a5" : hpPct < 50 ? "#fdba74" : hpPct < 80 ? "#fcd34d" : "#6ee7b7";
    winScoreEl.textContent = String(state.score);
    winGradeEl.textContent = grade;

    winOverlay.classList.remove("hidden");
    updateHUD();
  }

  function triggerDash() {
    const p = state.player;
    if (p.dashCooldown > 0 || p.dashTimer > 0) return;
    if (getCarriedWeight() >= 6) {
      sfx.lockedDrop();
      addFloatingText(p.x, p.y - 26, "HEAVY CARGO: NO DASH!", "#fca5a5");
      return;
    }

    let dx = 0;
    let dy = 0;
    if (keys.has("KeyW") || keys.has("ArrowUp")) dy -= 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) dy += 1;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) dx -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) dx += 1;

    if (dx === 0 && dy === 0) {
      dx = Math.cos(p.angle);
      dy = Math.sin(p.angle);
    } else {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
    }

    p.dashDirX = dx;
    p.dashDirY = dy;
    p.angle = Math.atan2(dy, dx);
    p.dashTimer = DASH_DURATION;
    p.dashCooldown = DASH_COOLDOWN;
    sfx.dash();

    // Sudden dash jolts carried fragile packages slightly
    if (getCarriedPackages().length > 0) {
      damageCarriedPackages(6, "SHAKEN!", "jolt");
    }

    emitNoise(p.x, p.y, 128, "rgba(56, 189, 248, 0.55)");

    for (let i = 0; i < 8; i++) {
      state.particles.push({
        x: p.x - dx * 8 + (Math.random() - 0.5) * 10,
        y: p.y - dy * 8 + (Math.random() - 0.5) * 10,
        vx: -dx * (40 + Math.random() * 60) + (Math.random() - 0.5) * 40,
        vy: -dy * (40 + Math.random() * 60) + (Math.random() - 0.5) * 40,
        life: 0.28 + Math.random() * 0.16,
        maxLife: 0.44,
        size: 3 + Math.random() * 2.5,
        color: "#7dd3fc",
      });
    }
  }

  function emitNoise(x, y, radius, color = "rgba(251, 191, 36, 0.65)") {
    state.ripples.push({
      x,
      y,
      r: 10,
      maxR: radius,
      life: 0.58,
      maxLife: 0.58,
      color,
    });

    // Nearby guards turn to investigate loud sounds
    for (const g of state.guards) {
      if (g.mode === "alert") continue;
      const dist = Math.hypot(g.x - x, g.y - y);
      if (dist <= radius + 48) {
        g.mode = "investigate";
        g.investigatePos = { x, y };
        g.investigateTimer = 2.6;
        g.suspicion = Math.max(g.suspicion, 0.35);
      }
    }
  }

  // ========================================================================
  // Geometry, Collision & Raycasting Helpers
  // ========================================================================
  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function angleDiff(a, b) {
    let d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  function rotateToward(current, target, maxStep) {
    const diff = angleDiff(current, target);
    if (Math.abs(diff) <= maxStep) return target;
    return current + Math.sign(diff) * maxStep;
  }

  function pointInRect(px, py, r) {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  }

  function clampToPlayableArea(entity, radius) {
    entity.x = clamp(entity.x, WALL_T + radius, state.worldW - WALL_T - radius);
    entity.y = clamp(entity.y, WALL_T + radius, state.worldH - WALL_T - radius);
  }

  function resolveCircleCollisions(entity, radius) {
    // Resolve against walls, solid obstacles, closed security/locked doors, moving obstacles & drums
    const closedDoors = state.securityDoors.filter((d) => !d.isOpen);
    const closedLocked = state.lockedDoors.filter((d) => !d.isOpen);
    const rects = [...state.solidRects, ...closedDoors, ...closedLocked, ...state.movingObstacles];
    for (let pass = 0; pass < 4; pass++) {
      for (const rect of rects) {
        const cx = clamp(entity.x, rect.x, rect.x + rect.w);
        const cy = clamp(entity.y, rect.y, rect.y + rect.h);
        const dx = entity.x - cx;
        const dy = entity.y - cy;
        const distSq = dx * dx + dy * dy;
        if (distSq < radius * radius) {
          if (distSq > 0.0001) {
            const dist = Math.sqrt(distSq);
            const push = radius - dist;
            entity.x += (dx / dist) * push;
            entity.y += (dy / dist) * push;
          } else {
            // Inside rect fallback: push along shallowest axis
            const left = entity.x - rect.x;
            const right = rect.x + rect.w - entity.x;
            const top = entity.y - rect.y;
            const bottom = rect.y + rect.h - entity.y;
            const m = Math.min(left, right, top, bottom);
            if (m === left) entity.x = rect.x - radius;
            else if (m === right) entity.x = rect.x + rect.w + radius;
            else if (m === top) entity.y = rect.y - radius;
            else entity.y = rect.y + rect.h + radius;
          }
        }
      }

      // Resolve against circular oil drums
      for (const drum of state.layout.drums) {
        const dx = entity.x - drum.x;
        const dy = entity.y - drum.y;
        const minDist = radius + drum.r;
        const distSq = dx * dx + dy * dy;
        if (distSq < minDist * minDist && distSq > 0.0001) {
          const dist = Math.sqrt(distSq);
          const push = minDist - dist;
          entity.x += (dx / dist) * push;
          entity.y += (dy / dist) * push;
        }
      }

      // Always keep entity strictly inside playable warehouse perimeter
      clampToPlayableArea(entity, radius);
    }
  }

  function raySegmentDist(ox, oy, dx, dy, seg, maxDist) {
    const sx = seg.x2 - seg.x1;
    const sy = seg.y2 - seg.y1;
    const denom = dx * sy - dy * sx;
    if (Math.abs(denom) < 1e-7) return maxDist;

    const qpx = seg.x1 - ox;
    const qpy = seg.y1 - oy;
    const t = (qpx * sy - qpy * sx) / denom;
    const u = (qpx * dy - qpy * dx) / denom;

    if (t >= 0 && t < maxDist && u >= 0 && u <= 1) {
      return t;
    }
    return maxDist;
  }

  function castRay(ox, oy, angle, maxDist) {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    let closest = maxDist;
    for (let i = 0; i < state.occluderSegments.length; i++) {
      const d = raySegmentDist(ox, oy, dx, dy, state.occluderSegments[i], closest);
      if (d < closest) closest = d;
    }
    return {
      x: ox + dx * closest,
      y: oy + dy * closest,
      dist: closest,
    };
  }

  function hasLineOfSight(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) return true;
    const nx = dx / dist;
    const ny = dy / dist;
    for (let i = 0; i < state.occluderSegments.length; i++) {
      const d = raySegmentDist(x1, y1, nx, ny, state.occluderSegments[i], dist - 2);
      if (d < dist - 2) return false;
    }
    return true;
  }

  function canSeePlayer(ox, oy, angle, fov, range) {
    const p = state.player;
    // Hiding areas behind boxes, walls, and storage shelves conceal the player from guard vision
    if (p.isHidden) return false;
    const dx = p.x - ox;
    const dy = p.y - oy;
    const dist = Math.hypot(dx, dy);
    if (dist > range) return false;
    const toPlayer = Math.atan2(dy, dx);
    if (Math.abs(angleDiff(angle, toPlayer)) > fov * 0.5) return false;
    return hasLineOfSight(ox, oy, p.x, p.y);
  }

  // ========================================================================
  // Simulation Update
  // ========================================================================
  function update(dt) {
    state.time += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 28);
    if (state.bumpCooldown > 0) state.bumpCooldown = Math.max(0, state.bumpCooldown - dt);
    if (state.joltCooldown > 0) state.joltCooldown = Math.max(0, state.joltCooldown - dt);
    if (state.pkgBarTimer > 0) state.pkgBarTimer = Math.max(0, state.pkgBarTimer - dt);
    if (state.dropWarnTimer > 0) state.dropWarnTimer = Math.max(0, state.dropWarnTimer - dt);
    if (state.orderWarnTimer > 0) state.orderWarnTimer = Math.max(0, state.orderWarnTimer - dt);
    if (state.laserCooldown > 0) state.laserCooldown = Math.max(0, state.laserCooldown - dt);

    if (state.alarmActive && state.phase === "playing") {
      state.alarmTimer = Math.max(0, state.alarmTimer - dt);
      state.alarmSirenTimer -= dt;
      if (state.alarmSirenTimer <= 0) {
        state.alarmSirenTimer = 0.95;
        sfx.alarmSiren();
      }
      if (state.alarmTimer <= 0 && state.alertState !== "alert") {
        state.alarmActive = false;
      }
    }

    for (let i = state.deliveryAnims.length - 1; i >= 0; i--) {
      const anim = state.deliveryAnims[i];
      anim.life -= dt;
      if (anim.life <= 0) state.deliveryAnims.splice(i, 1);
    }

    // Update floating status texts
    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.life -= dt;
      ft.y -= 28 * dt;
      if (ft.life <= 0) state.floatingTexts.splice(i, 1);
    }

    // Update ambient FX
    for (let i = state.ripples.length - 1; i >= 0; i--) {
      const r = state.ripples[i];
      r.life -= dt;
      const progress = 1 - r.life / r.maxLife;
      r.r = 10 + (r.maxR - 10) * (1 - Math.pow(1 - progress, 2));
      if (r.life <= 0) state.ripples.splice(i, 1);
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }

    if (state.player) {
      if (state.player.hurtFlash > 0) state.player.hurtFlash = Math.max(0, state.player.hurtFlash - dt * 3.2);
      if (state.player.contactCooldown > 0) state.player.contactCooldown = Math.max(0, state.player.contactCooldown - dt);
      if (state.player.damageTickTimer > 0) state.player.damageTickTimer = Math.max(0, state.player.damageTickTimer - dt);
    }

    if (state.phase === "title") {
      if (state.player) state.player.idlePhase += dt * 2.8;
      updateMovingPlatforms(dt);
      updateSecurityDoors(dt);
      updateCameras(dt, false);
      updateGuards(dt, false);
      return;
    }

    if (state.phase !== "playing") {
      return;
    }

    state.elapsed += dt;
    state.timeRemaining = Math.max(0, state.timeRemaining - dt);
    if (state.timeRemaining <= 0) {
      triggerCaught("Countdown expired! Lockdown sealed the warehouse before all 4 packages were delivered.");
      return;
    }

    updateMovingPlatforms(dt);
    updateSecurityDoors(dt);
    updateLaserGrids(dt);
    updateMovingLasers(dt);
    updateDrones(dt, true);
    updateBoss(dt);
    updatePlayer(dt);
    updateCamera(dt);
    updateCameras(dt, true);
    updateGuards(dt, true);
    updateDetectionHUD();
    updateHUD();
  }

  function updateMovingPlatforms(dt) {
    for (const mp of state.movingPlatforms) {
      const prevX = mp.x;
      const prevY = mp.y;
      if (mp.pauseTimer > 0) {
        mp.pauseTimer = Math.max(0, mp.pauseTimer - dt);
        mp.dx = 0;
        mp.dy = 0;
        continue;
      }
      const dist = Math.hypot(mp.endX - mp.startX, mp.endY - mp.startY);
      if (dist < 1) continue;
      mp.t += (mp.speed * dt * mp.dir) / dist;
      if (mp.t >= 1) {
        mp.t = 1;
        mp.dir = -1;
        mp.pauseTimer = mp.pauseDur;
      } else if (mp.t <= 0) {
        mp.t = 0;
        mp.dir = 1;
        mp.pauseTimer = mp.pauseDur;
      }
      mp.x = mp.startX + (mp.endX - mp.startX) * mp.t;
      mp.y = mp.startY + (mp.endY - mp.startY) * mp.t;
      mp.dx = mp.x - prevX;
      mp.dy = mp.y - prevY;
    }
  }

  function updateSecurityDoors(dt) {
    let changed = false;
    for (const sd of state.securityDoors) {
      const cycle = sd.openDur + sd.warnDur + sd.closedDur;
      const t = (state.time + sd.phase) % cycle;
      const prevOpen = sd.isOpen;
      if (t < sd.openDur) {
        sd.isOpen = true;
        sd.stateLabel = "OPEN";
      } else if (t < sd.openDur + sd.warnDur) {
        sd.isOpen = true;
        sd.stateLabel = "CLOSING";
      } else {
        sd.isOpen = false;
        sd.stateLabel = "LOCKED";
      }
      if (sd.isOpen !== prevOpen) changed = true;
    }
    if (changed) {
      rebuildOccluders();
    }
  }

  function updateLaserGrids(dt) {
    const p = state.player;
    for (const lg of state.laserGrids) {
      const cycle = lg.onDur + lg.offDur;
      const t = (state.time + lg.phase) % cycle;
      lg.active = t < lg.onDur;

      if (!lg.active || !p || state.phase !== "playing" || state.laserCooldown > 0) continue;

      // Distance from player center to laser segment
      const vx = lg.x2 - lg.x1;
      const vy = lg.y2 - lg.y1;
      const lenSq = vx * vx + vy * vy;
      const proj = lenSq > 0 ? clamp(((p.x - lg.x1) * vx + (p.y - lg.y1) * vy) / lenSq, 0, 1) : 0;
      const cx = lg.x1 + vx * proj;
      const cy = lg.y1 + vy * proj;
      if (Math.hypot(p.x - cx, p.y - cy) < PLAYER_RADIUS + 3) {
        state.laserCooldown = 0.85;
        triggerWarehouseAlarm(p.x, p.y);
        damagePlayer(20, "LASER HIT! -20 HP", "You walked into an active security laser grid.");
      }
    }
  }

  function updateMovingLasers(dt) {
    const p = state.player;
    for (const ml of state.movingLasers) {
      if (ml.pauseTimer > 0) {
        ml.pauseTimer = Math.max(0, ml.pauseTimer - dt);
      } else {
        const isHoriz = ml.startX !== undefined && ml.endX !== undefined;
        const span = isHoriz ? Math.abs(ml.endX - ml.startX) : Math.abs(ml.endY - ml.startY);
        if (span > 1) {
          ml.t += (ml.speed * dt * ml.dir) / span;
          if (ml.t >= 1) {
            ml.t = 1;
            ml.dir = -1;
            ml.pauseTimer = ml.pauseDur;
          } else if (ml.t <= 0) {
            ml.t = 0;
            ml.dir = 1;
            ml.pauseTimer = ml.pauseDur;
          }
          if (isHoriz) {
            const x = ml.startX + (ml.endX - ml.startX) * ml.t;
            ml.curX1 = x;
            ml.curX2 = x;
          } else {
            const y = ml.startY + (ml.endY - ml.startY) * ml.t;
            ml.curY1 = y;
            ml.curY2 = y;
          }
        }
      }

      if (!p || state.phase !== "playing" || state.laserCooldown > 0) continue;
      const vx = ml.curX2 - ml.curX1;
      const vy = ml.curY2 - ml.curY1;
      const lenSq = vx * vx + vy * vy;
      const proj = lenSq > 0 ? clamp(((p.x - ml.curX1) * vx + (p.y - ml.curY1) * vy) / lenSq, 0, 1) : 0;
      const cx = ml.curX1 + vx * proj;
      const cy = ml.curY1 + vy * proj;
      if (Math.hypot(p.x - cx, p.y - cy) < PLAYER_RADIUS + 3) {
        state.laserCooldown = 0.85;
        triggerWarehouseAlarm(p.x, p.y);
        damagePlayer(20, "MOVING LASER! -20 HP", "You were hit by a sweeping laser barrier.");
      }
    }
  }

  function updateDrones(dt, canDetect) {
    for (const dr of state.drones) {
      const wp = dr.waypoints[dr.wpIndex];
      const dx = wp.x - dr.x;
      const dy = wp.y - dr.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 4) {
        dr.x += (dx / dist) * dr.speed * dt;
        dr.y += (dy / dist) * dr.speed * dt;
      } else {
        dr.wpIndex = (dr.wpIndex + 1) % dr.waypoints.length;
      }
      dr.angle += dr.spinSpeed * dt;

      if (!canDetect) {
        dr.suspicion = 0;
        continue;
      }
      const sees = canSeePlayer(dr.x, dr.y, dr.angle, dr.fov, dr.range);
      if (sees) {
        dr.suspicion = Math.min(1, dr.suspicion + dt * 1.4);
        if (dr.suspicion >= 1) {
          sfx.alert();
          triggerWarehouseAlarm(state.player.x, state.player.y);
          dr.suspicion = 0.85;
        }
      } else {
        dr.suspicion = Math.max(0, dr.suspicion - dt * 0.5);
      }
    }
  }

  function damageBoss(amount, label) {
    const b = state.boss;
    if (!b || b.defeated) return;
    b.health = Math.max(0, b.health - amount);
    b.stunTimer = 1.2;
    state.shake = Math.max(state.shake, 6);
    sfx.hurt();
    addFloatingText(b.x, b.y - 34, `${label} -${amount} HP`, "#fde68a");

    // Security reinforcements at 66% and 33% boss health
    if (b.reinforceStage === 0 && b.health <= b.maxHealth * 0.66 && b.health > 0) {
      b.reinforceStage = 1;
      spawnBossReinforcement(b);
    } else if (b.reinforceStage === 1 && b.health <= b.maxHealth * 0.33 && b.health > 0) {
      b.reinforceStage = 2;
      spawnBossReinforcement(b);
    }

    if (b.health <= 0) {
      b.defeated = true;
      state.score += 1000;
      sfx.delivered();
      addFloatingText(b.x, b.y - 42, "COMMANDER DEFEATED!", "#6ee7b7");
      for (let i = 0; i < 28; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 50 + Math.random() * 140;
        state.particles.push({
          x: b.x,
          y: b.y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          life: 0.6 + Math.random() * 0.4,
          maxLife: 1.0,
          size: 3.2,
          color: i % 2 === 0 ? "#fbbf24" : "#38bdf8",
        });
      }
    }
  }

  function spawnBossReinforcement(b) {
    sfx.alert();
    addFloatingText(b.x, b.y - 48, "REINFORCEMENTS!", "#fca5a5");
    state.guards.push({
      name: "Reinforcement Unit",
      x: 1340,
      y: b.y,
      angle: 0,
      targetAngle: 0,
      waypoints: [
        { x: 1340, y: 240 },
        { x: 1340, y: 840 },
      ],
      wpIndex: 1,
      patrolSpeed: 92,
      investigateSpeed: 120,
      chaseSpeed: 150,
      pauseTimer: 0,
      pauseDuration: 0.4,
      fov: 1.05,
      range: 230,
      detectRate: 1.45,
      awarenessRange: 185,
      behavior: "hunter",
      unpredictable: false,
      mode: "investigate",
      suspicion: 0.55,
      investigatePos: { x: state.player.x, y: state.player.y },
      investigateTimer: 4.5,
      stride: 0,
      sweepBase: 0,
      sweepTimer: 0,
    });
  }

  function tryAmbushBoss() {
    const b = state.boss;
    const p = state.player;
    if (!b || b.defeated || !p) return false;
    const dist = Math.hypot(p.x - b.x, p.y - b.y);
    if (dist <= 56 && (p.isHidden || b.mode !== "alert")) {
      damageBoss(35, "STEALTH AMBUSH!");
      return true;
    }
    return false;
  }

  function updateBoss(dt) {
    const b = state.boss;
    const p = state.player;
    if (!b || b.defeated || !p) return;

    if (b.stunTimer > 0) b.stunTimer = Math.max(0, b.stunTimer - dt);
    if (b.envCooldown > 0) b.envCooldown = Math.max(0, b.envCooldown - dt);

    // Environmental hazard damage to boss (active laser grids, moving lasers, moving drones)
    if (b.envCooldown <= 0) {
      for (const lg of state.laserGrids) {
        if (!lg.active) continue;
        const vx = lg.x2 - lg.x1;
        const vy = lg.y2 - lg.y1;
        const l2 = vx * vx + vy * vy;
        const t = l2 > 0 ? clamp(((b.x - lg.x1) * vx + (b.y - lg.y1) * vy) / l2, 0, 1) : 0;
        if (Math.hypot(b.x - (lg.x1 + vx * t), b.y - (lg.y1 + vy * t)) < 24) {
          b.envCooldown = 1.2;
          damageBoss(30, "LASER TRAP!");
          break;
        }
      }
      if (b.envCooldown <= 0) {
        for (const ml of state.movingLasers) {
          const vx = ml.curX2 - ml.curX1;
          const vy = ml.curY2 - ml.curY1;
          const l2 = vx * vx + vy * vy;
          const t = l2 > 0 ? clamp(((b.x - ml.curX1) * vx + (b.y - ml.curY1) * vy) / l2, 0, 1) : 0;
          if (Math.hypot(b.x - (ml.curX1 + vx * t), b.y - (ml.curY1 + vy * t)) < 24) {
            b.envCooldown = 1.2;
            damageBoss(30, "SWEEP LASER!");
            break;
          }
        }
      }
    }

    if (b.stunTimer <= 0) {
      const sees = canSeePlayer(b.x, b.y, b.angle, b.fov, b.range);
      if (sees) {
        b.suspicion = Math.min(1, b.suspicion + dt * b.detectRate);
        if (b.suspicion >= 1 && b.mode !== "alert") {
          b.mode = "alert";
          triggerWarehouseAlarm(p.x, p.y);
        }
      } else {
        b.suspicion = Math.max(0, b.suspicion - dt * 0.3);
        if (b.suspicion <= 0.15) b.mode = "patrol";
      }

      // Movement
      if (b.mode === "alert") {
        const dx = p.x - b.x;
        const dy = p.y - b.y;
        const dist = Math.hypot(dx, dy);
        b.angle = rotateToward(b.angle, Math.atan2(dy, dx), dt * 5.2);
        if (dist > 60) {
          b.x += (dx / dist) * b.chaseSpeed * dt;
          b.y += (dy / dist) * b.chaseSpeed * dt;
          resolveCircleCollisions(b, 20);
        }
      } else {
        const wp = b.waypoints[b.wpIndex];
        const dx = wp.x - b.x;
        const dy = wp.y - b.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 6) {
          b.angle = rotateToward(b.angle, Math.atan2(dy, dx), dt * 3.8);
          b.x += (dx / dist) * b.speed * dt;
          b.y += (dy / dist) * b.speed * dt;
          resolveCircleCollisions(b, 20);
        } else {
          b.wpIndex = (b.wpIndex + 1) % b.waypoints.length;
        }
      }

      // Multiple attack patterns when alerted or player is nearby
      b.attackTimer -= dt;
      if (b.attackTimer <= 0 && (b.mode === "alert" || Math.hypot(p.x - b.x, p.y - b.y) < 320)) {
        b.attackTimer = 2.4;
        b.attackPattern = (b.attackPattern + 1) % 2;
        if (b.attackPattern === 0) {
          // Pattern 1: Shockwave Pulse
          state.bossShockwaves.push({ x: b.x, y: b.y, r: 16, maxR: 150, life: 0.65, maxLife: 0.65, hit: false });
        } else {
          // Pattern 2: 3-bolt Laser Barrage
          const baseA = Math.atan2(p.y - b.y, p.x - b.x);
          for (const offset of [-0.22, 0, 0.22]) {
            const a = baseA + offset;
            state.bossProjectiles.push({
              x: b.x + Math.cos(a) * 20,
              y: b.y + Math.sin(a) * 20,
              vx: Math.cos(a) * 290,
              vy: Math.sin(a) * 290,
              life: 2.2,
            });
          }
        }
      }
    }

    // Update boss shockwaves
    for (let i = state.bossShockwaves.length - 1; i >= 0; i--) {
      const sw = state.bossShockwaves[i];
      sw.life -= dt;
      sw.r = 16 + (sw.maxR - 16) * (1 - sw.life / sw.maxLife);
      if (!sw.hit && !p.isHidden && Math.hypot(p.x - sw.x, p.y - sw.y) <= sw.r + PLAYER_RADIUS) {
        sw.hit = true;
        damagePlayer(20, "SHOCKWAVE! -20 HP", "Commander Vex's shockwave drained your health.");
      }
      if (sw.life <= 0) state.bossShockwaves.splice(i, 1);
    }

    // Update boss laser projectiles
    for (let i = state.bossProjectiles.length - 1; i >= 0; i--) {
      const bp = state.bossProjectiles[i];
      bp.life -= dt;
      bp.x += bp.vx * dt;
      bp.y += bp.vy * dt;
      if (Math.hypot(p.x - bp.x, p.y - bp.y) < PLAYER_RADIUS + 6) {
        state.bossProjectiles.splice(i, 1);
        damagePlayer(15, "LASER BOLT! -15 HP", "Commander Vex's laser barrage defeated you.");
        continue;
      }
      const hitWall = state.solidRects.some((r) => pointInRect(bp.x, bp.y, r));
      if (hitWall || bp.life <= 0) {
        state.bossProjectiles.splice(i, 1);
      }
    }
  }

  function updateCamera(dt) {
    const p = state.player;
    if (!p) return;
    const maxCamX = Math.max(0, state.worldW - VIEW_W);
    const maxCamY = Math.max(0, state.worldH - VIEW_H);
    const targetX = clamp(p.x - VIEW_W / 2, 0, maxCamX);
    const targetY = clamp(p.y - VIEW_H / 2, 0, maxCamY);
    const blend = 1 - Math.exp(-8.5 * dt);
    state.camX += (targetX - state.camX) * blend;
    state.camY += (targetY - state.camY) * blend;
  }

  function updatePlayer(dt) {
    const p = state.player;
    p.sneaking = keys.has("ShiftLeft") || keys.has("ShiftRight");
    p.idlePhase += dt * 2.8;
    if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);

    let inputX = 0;
    let inputY = 0;
    if (keys.has("KeyW") || keys.has("ArrowUp")) inputY -= 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) inputY += 1;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) inputX -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) inputX += 1;

    if (p.dashTimer > 0) {
      p.dashTimer = Math.max(0, p.dashTimer - dt);
      p.vx = p.dashDirX * DASH_SPEED;
      p.vy = p.dashDirY * DASH_SPEED;
    } else if (inputX !== 0 || inputY !== 0) {
      // Normalized diagonal movement so diagonal speed matches cardinal speed
      const len = Math.hypot(inputX, inputY);
      const ix = inputX / len;
      const iy = inputY / len;

      // Detect sudden sharp direction reversals while running with fragile packages
      if (!p.sneaking && getCarriedPackages().length > 0) {
        const prevSpeed = Math.hypot(p.vx, p.vy);
        if (prevSpeed > 135) {
          const dot = (p.vx / prevSpeed) * ix + (p.vy / prevSpeed) * iy;
          if (dot < -0.55) {
            damageCarriedPackages(5, "JOLT!", "jolt");
            if (state.phase !== "playing") return;
          }
        }
      }

      const baseSpeed = p.sneaking ? SNEAK_SPEED : WALK_SPEED;
      const weightPenalty = Math.max(0.58, 1 - getCarriedWeight() * 0.045);
      const targetSpeed = baseSpeed * weightPenalty;
      // Frame-rate-independent smooth acceleration
      const accelBlend = 1 - Math.exp(-16 * dt);
      p.vx += (ix * targetSpeed - p.vx) * accelBlend;
      p.vy += (iy * targetSpeed - p.vy) * accelBlend;
      const targetAngle = Math.atan2(iy, ix);
      p.angle = rotateToward(p.angle, targetAngle, dt * 15);
    } else {
      // Smooth exponential deceleration to a crisp halt
      const decelBlend = 1 - Math.exp(-14 * dt);
      p.vx += (0 - p.vx) * decelBlend;
      p.vy += (0 - p.vy) * decelBlend;
      if (Math.hypot(p.vx, p.vy) < 4) {
        p.vx = 0;
        p.vy = 0;
      }
    }

    // Sub-stepped movement prevents wall tunneling during dashes or frame spikes
    const startX = p.x;
    const startY = p.y;
    const moveDist = Math.hypot(p.vx * dt, p.vy * dt);
    const maxStep = PLAYER_RADIUS * 0.45;
    const steps = Math.max(1, Math.ceil(moveDist / maxStep));
    const subDx = (p.vx * dt) / steps;
    const subDy = (p.vy * dt) / steps;

    for (let s = 0; s < steps; s++) {
      p.x += subDx;
      p.y += subDy;
      resolveCircleCollisions(p, PLAYER_RADIUS);
    }

    // Compute actual velocity after wall sliding so animation matches real motion
    const actualDx = p.x - startX;
    const actualDy = p.y - startY;
    const actualVx = actualDx / dt;
    const actualVy = actualDy / dt;
    const actualSpeed = Math.hypot(actualVx, actualVy);
    p.actualSpeed = actualSpeed;

    // Dampen blocked velocity component against walls/obstacles and damage fragile cargo on hard impacts
    const blockedX = Math.abs(p.vx) > 1 && Math.abs(actualVx) < Math.abs(p.vx) * 0.25;
    const blockedY = Math.abs(p.vy) > 1 && Math.abs(actualVy) < Math.abs(p.vy) * 0.25;
    const blockedWall = blockedX || blockedY;

    if (blockedWall && getCarriedPackages().length > 0) {
      const impactSpeed = Math.hypot(blockedX ? p.vx : 0, blockedY ? p.vy : 0);
      if (p.dashTimer > 0 || impactSpeed >= 260) {
        damageCarriedPackages(22, "IMPACT!", "collision");
        if (state.phase !== "playing") return;
      } else if (!p.sneaking && impactSpeed >= 135) {
        const bumpAmt = clamp(Math.round(impactSpeed / 22), 6, 9);
        damageCarriedPackages(bumpAmt, "BUMP!", "collision");
        if (state.phase !== "playing") return;
      }
    }

    if (blockedX) {
      p.vx = actualVx;
    }
    if (blockedY) {
      p.vy = actualVy;
    }

    // Ride moving platforms when standing on them
    for (const mp of state.movingPlatforms) {
      if (pointInRect(p.x, p.y, mp)) {
        p.x += mp.dx;
        p.y += mp.dy;
        resolveCircleCollisions(p, PLAYER_RADIUS);
        break;
      }
    }

    const activeHideZone = state.layout.shadowZones.find((sz) => pointInRect(p.x, p.y, sz)) || null;
    p.inShadow = Boolean(activeHideZone);
    p.hideCoverType = activeHideZone ? activeHideZone.coverType : null;

    // Player is hidden inside hiding zones unless a guard is right beside them (< 54px)
    const guardTooClose = state.guards.some((g) => Math.hypot(g.x - p.x, g.y - p.y) < 54);
    const wasHidden = p.isHidden;
    p.isHidden = p.inShadow && !guardTooClose;
    if (!wasHidden && p.isHidden && state.phase === "playing") {
      addFloatingText(p.x, p.y - 26, `HIDDEN (${p.hideCoverType})`, "#7dd3fc");
    }

    p.onGrate = state.layout.noiseGrates.some((gr) => pointInRect(p.x, p.y, gr));

    // Smooth walking animation blend (ramps cleanly between idle and full stride)
    const speedRatio = clamp(actualSpeed / WALK_SPEED, 0, 1.35);
    const targetAnimBlend = actualSpeed > 12 ? clamp(speedRatio, 0.25, 1) : 0;
    const animLerp = 1 - Math.exp(-12 * dt);
    p.animBlend += (targetAnimBlend - p.animBlend) * animLerp;

    if (actualSpeed > 12) {
      const cycleRate = p.dashTimer > 0 ? 18 : p.sneaking ? 7.2 : 12.2;
      p.stride += dt * cycleRate * clamp(speedRatio, 0.45, 1.35);
    }

    if (actualSpeed > 16 && p.dashTimer <= 0) {
      p.stepTimer -= dt;
      if (p.stepTimer <= 0) {
        p.stepTimer = p.sneaking ? 0.42 : 0.27;
        p.footSide *= -1;

        // Subtle footstep dust puff at alternating boot position
        const footAngle = p.angle + (Math.PI / 2) * p.footSide;
        const fx = p.x + Math.cos(footAngle) * 5 - Math.cos(p.angle) * 4;
        const fy = p.y + Math.sin(footAngle) * 5 - Math.sin(p.angle) * 4;
        state.particles.push({
          x: fx,
          y: fy,
          vx: -Math.cos(p.angle) * (10 + Math.random() * 14) + (Math.random() - 0.5) * 10,
          vy: -Math.sin(p.angle) * (10 + Math.random() * 14) + (Math.random() - 0.5) * 10,
          life: 0.24 + Math.random() * 0.12,
          maxLife: 0.36,
          size: p.sneaking ? 2 : 2.8,
          color: p.onGrate ? "rgba(251, 191, 36, 0.45)" : "rgba(148, 163, 184, 0.38)",
        });

        if (p.onGrate && !p.sneaking) {
          sfx.grateStep();
          emitNoise(p.x, p.y, 152, "rgba(245, 158, 11, 0.72)");
        } else if (!p.sneaking) {
          sfx.step(false);
          state.ripples.push({
            x: p.x,
            y: p.y,
            r: 5,
            maxR: 34,
            life: 0.34,
            maxLife: 0.34,
            color: "rgba(148, 163, 184, 0.28)",
          });
        } else {
          sfx.step(false);
        }
      }
    } else {
      p.stepTimer = 0.08;
    }

    // Collect fragile packages on touch (or press E when nearby)
    for (const pkg of state.packages) {
      if (!pkg.collected && Math.hypot(p.x - pkg.x, p.y - pkg.y) < PACKAGE_TOUCH_RADIUS) {
        collectPackage(pkg);
      }
    }

    // Check per-bay safe delivery (each package must reach its matching destination bay!)
    for (const bay of state.layout.deliveryBays) {
      const insideBay =
        p.x >= bay.x + 8 &&
        p.x <= bay.x + bay.w - 8 &&
        p.y >= bay.y + 8 &&
        p.y <= bay.y + bay.h - 8;
      if (!insideBay) continue;

      const matchingPkg = state.packages.find((pkg) => pkg.id === bay.pkgId);
      if (!matchingPkg || matchingPkg.delivered) continue;

      const expectedDeliver = getNextDeliverOrder();
      if (matchingPkg.collected && matchingPkg.health > 0) {
        if (expectedDeliver !== null && matchingPkg.order !== expectedDeliver) {
          if (state.dropWarnTimer <= 0) {
            state.dropWarnTimer = 1.6;
            sfx.lockedDrop();
            const expectedBay = state.layout.deliveryBays.find((b) => b.order === expectedDeliver);
            addFloatingText(
              bay.x + bay.w / 2,
              bay.y - 8,
              `DELIVER TO ${expectedBay ? expectedBay.label : "BAY-A"} FIRST!`,
              "#fca5a5"
            );
          }
          continue;
        }
        matchingPkg.delivered = true;
        state.score += 250;
        sfx.pickup();
        state.deliveryAnims.push({
          x: bay.x + bay.w / 2,
          y: bay.y + bay.h / 2,
          color: bay.color,
          rgb: bay.rgb,
          label: `${bay.label} CONFIRMED`,
          life: 1.15,
          maxLife: 1.15,
        });
        addFloatingText(
          bay.x + bay.w / 2,
          bay.y - 8,
          `${matchingPkg.label} → ${bay.label} ✓`,
          bay.color
        );
        for (let i = 0; i < 18; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 42 + Math.random() * 110;
          state.particles.push({
            x: bay.x + bay.w / 2,
            y: bay.y + bay.h / 2,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            life: 0.45 + Math.random() * 0.25,
            maxLife: 0.7,
            size: 2.6 + Math.random() * 2.2,
            color: i % 2 === 0 ? bay.color : "#fef08a",
          });
        }
        updateHUD();
        const deliveredNow = getDeliveredPackages().length;
        if (deliveredNow === state.packages.length - 1 && !state.finalSequenceActive) {
          state.finalSequenceActive = true;
          sfx.alert();
          addFloatingText(p.x, p.y - 36, "FINAL DELIVERY: LOCKDOWN SPEEDUP!", "#fcd34d");
        }
        if (deliveredNow >= state.packages.length) {
          triggerWin();
          return;
        }
      } else if (state.dropWarnTimer <= 0) {
        state.dropWarnTimer = 1.8;
        sfx.lockedDrop();
        addFloatingText(
          bay.x + bay.w / 2,
          bay.y - 8,
          `BRING ${matchingPkg.label} HERE`,
          bay.color
        );
      }
    }
  }

  function triggerWarehouseAlarm(x, y) {
    const firstTrigger = !state.alarmActive;
    state.alarmActive = true;
    state.alarmTimer = 8.0;
    if (firstTrigger) {
      state.alarmSirenTimer = 0.05;
      addFloatingText(x, y - 34, "ALARM TRIGGERED!", "#fca5a5");
    }
    // Broadcast player's last known position so all guards converge aggressively
    for (const g of state.guards) {
      if (g.mode !== "alert") {
        g.mode = "investigate";
        g.investigatePos = { x, y };
        g.investigateTimer = Math.max(g.investigateTimer, 4.5);
        g.suspicion = Math.max(g.suspicion, 0.45);
      }
    }
  }

  function updateCameras(dt, canDetect) {
    for (const cam of state.cameras) {
      cam.angle = cam.baseAngle + Math.sin(state.time * cam.sweepSpeed + cam.phase) * cam.sweepAmp;
      cam.alerted = false;

      if (!canDetect) {
        cam.suspicion = 0;
        continue;
      }

      const sees = canSeePlayer(cam.x, cam.y, cam.angle, cam.fov, cam.range);
      if (sees) {
        const rate = state.player.inShadow ? 0.68 : 1.25;
        const prev = cam.suspicion;
        cam.suspicion = Math.min(1, cam.suspicion + dt * rate);
        cam.alerted = cam.suspicion >= 0.3;
        if (prev < 0.25 && cam.suspicion >= 0.25) sfx.suspicious();
        if (cam.suspicion >= 1) {
          sfx.alert();
          emitNoise(state.player.x, state.player.y, 260, "rgba(239, 68, 68, 0.75)");
          triggerWarehouseAlarm(state.player.x, state.player.y);
          // Alert nearest guard immediately
          let nearest = null;
          let bestDist = Infinity;
          for (const g of state.guards) {
            const d = Math.hypot(g.x - state.player.x, g.y - state.player.y);
            if (d < bestDist) {
              bestDist = d;
              nearest = g;
            }
          }
          if (nearest) {
            nearest.mode = "alert";
            nearest.suspicion = 1;
            nearest.investigatePos = { x: state.player.x, y: state.player.y };
            nearest.investigateTimer = 4.2;
          }
          cam.suspicion = 0.85;
        }
      } else {
        cam.suspicion = Math.max(0, cam.suspicion - dt * 0.45);
      }
    }
  }

  function damagePlayer(amount, label = null, reason = "The security guard drained all of your health.") {
    const p = state.player;
    if (!p || state.phase !== "playing") return;
    p.health = Math.max(0, p.health - amount);
    p.hurtFlash = 1;
    state.shake = Math.max(state.shake, amount >= 15 ? 7 : 3.5);

    if (label) {
      sfx.hurt();
      addFloatingText(p.x, p.y - 28, label, "#fca5a5");
    }

    if (p.health <= 0) {
      triggerCaught(reason);
    } else {
      updateHUD();
    }
  }

  function updateGuards(dt, canDetect) {
    const p = state.player;
    const isDetected = state.alertState === "alert" || state.alarmActive;
    const isSuspicious = state.alertState === "caution";
    const finalBoost = state.finalSequenceActive ? 1.15 : 1.0;
    const speedMult = (isDetected ? 1.35 : isSuspicious ? 1.15 : 1.0) * finalBoost;
    const visionMult = isDetected ? 1.2 : isSuspicious ? 1.08 : 1.0;
    const detectMult = (isDetected ? 1.35 : isSuspicious ? 1.15 : 1.0) * finalBoost;

    for (const g of state.guards) {
      const sees = canDetect && canSeePlayer(g.x, g.y, g.angle, g.fov, g.range * visionMult);

      if (sees) {
        const dist = Math.hypot(p.x - g.x, p.y - g.y);
        const proximityBoost = 1 + clamp(1 - dist / (g.range * visionMult), 0, 1) * 1.1;
        const shadowMult = p.inShadow ? (p.sneaking ? 0.42 : 0.68) : 1;
        const prevSusp = g.suspicion;
        g.suspicion = Math.min(1, g.suspicion + dt * g.detectRate * detectMult * proximityBoost * shadowMult);
        g.investigatePos = { x: p.x, y: p.y };
        g.investigateTimer = 3.5;

        if (prevSusp < 0.2 && g.suspicion >= 0.2) {
          sfx.suspicious();
        }
        if (g.suspicion >= 1 && g.mode !== "alert") {
          g.mode = "alert";
          sfx.alert();
          triggerWarehouseAlarm(p.x, p.y);
          // Coordinated enemy response: alert nearby allies to flank/converge
          for (const ally of state.guards) {
            if (ally !== g && ally.mode !== "alert") {
              ally.mode = "investigate";
              ally.investigatePos = {
                x: p.x + (ally.behavior === "interceptor" ? p.vx * 0.35 : 0),
                y: p.y + (ally.behavior === "interceptor" ? p.vy * 0.35 : 0),
              };
              ally.investigateTimer = Math.max(ally.investigateTimer, 5.0);
              ally.suspicion = Math.max(ally.suspicion, 0.52);
            }
          }
          damagePlayer(
            GUARD_ALERT_STING,
            `DETECTED! -${GUARD_ALERT_STING} HP`,
            `${g.name} detected you and drained your health.`
          );
          p.damageTickTimer = 0.42;
          if (state.phase !== "playing") return;
        } else if (g.suspicion >= 0.32 && g.mode === "patrol") {
          g.mode = "investigate";
        }

        // Continuous health loss while staying exposed in the guard's active vision cone
        if (g.mode === "alert" && state.phase === "playing") {
          damagePlayer(
            GUARD_VISION_DPS * dt,
            null,
            `${g.name} kept you in sight until your health hit zero.`
          );
          if (state.phase !== "playing") return;
          if (p.damageTickTimer <= 0) {
            p.damageTickTimer = 0.55;
            sfx.hurt();
            addFloatingText(p.x, p.y - 26, "-HP", "#f87171");
          }
        }
      } else {
        // Respond to suspicious player movements (brisk running/dashing nearby without sneaking)
        if (
          canDetect &&
          !p.isHidden &&
          !p.sneaking &&
          (p.actualSpeed > 135 || p.dashTimer > 0) &&
          g.mode !== "alert"
        ) {
          const moveDist = Math.hypot(p.x - g.x, p.y - g.y);
          if (moveDist <= g.awarenessRange) {
            if (g.mode === "patrol") {
              sfx.suspicious();
              addFloatingText(g.x, g.y - 36, "SUSPICIOUS?", "#fde68a");
            }
            g.mode = "investigate";
            g.investigatePos = { x: p.x, y: p.y };
            g.investigateTimer = Math.max(g.investigateTimer, 2.4);
            g.suspicion = Math.max(g.suspicion, 0.36);
          }
        }

        const coolRate = p.isHidden ? 0.58 : g.mode === "alert" ? 0.24 : 0.34;
        g.suspicion = Math.max(0, g.suspicion - dt * coolRate);
        if (g.mode === "alert" && g.investigateTimer <= 0 && g.suspicion < 0.45) {
          g.mode = "patrol";
          g.investigatePos = null;
        }
      }

      if (g.mode === "alert" && g.investigatePos) {
        g.investigateTimer -= dt;
        const dx = g.investigatePos.x - g.x;
        const dy = g.investigatePos.y - g.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 8) {
          const desired = Math.atan2(dy, dx);
          g.angle = rotateToward(g.angle, desired, dt * 6.5);
          g.x += (dx / dist) * g.chaseSpeed * speedMult * dt;
          g.y += (dy / dist) * g.chaseSpeed * speedMult * dt;
          g.stride += dt * 8.5;
          resolveCircleCollisions(g, GUARD_RADIUS);
        } else {
          g.angle += Math.sin(state.time * 4.2) * dt * 2.2;
          if (g.investigateTimer <= 0) {
            g.mode = "patrol";
            g.investigatePos = null;
          }
        }
      } else if (g.mode === "investigate" && g.investigatePos) {
        g.investigateTimer -= dt;
        const dx = g.investigatePos.x - g.x;
        const dy = g.investigatePos.y - g.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 18 && g.investigateTimer > 1.2) {
          const desired = Math.atan2(dy, dx);
          g.angle = rotateToward(g.angle, desired, dt * 4.2);
          g.x += (dx / dist) * g.investigateSpeed * speedMult * dt;
          g.y += (dy / dist) * g.investigateSpeed * speedMult * dt;
          g.stride += dt * 5.8;
          resolveCircleCollisions(g, GUARD_RADIUS);
        } else {
          const lookAngle = Math.atan2(dy, dx);
          g.angle = rotateToward(g.angle, lookAngle + Math.sin(state.time * 2.6) * 0.65, dt * 3.2);
          if (g.investigateTimer <= 0) {
            g.mode = "patrol";
            g.investigatePos = null;
          }
        }
      } else {
        // Patrol waypoint loop
        const wp = g.waypoints[g.wpIndex];
        const dx = wp.x - g.x;
        const dy = wp.y - g.y;
        const dist = Math.hypot(dx, dy);

        if (g.pauseTimer > 0) {
          g.pauseTimer -= dt;
          g.sweepTimer += dt;
          const lookSweep = g.sweepBase + Math.sin(g.sweepTimer * 2.2) * 0.52;
          g.angle = rotateToward(g.angle, lookSweep, dt * 2.4);
        } else if (dist > 5) {
          const desired = Math.atan2(dy, dx);
          g.angle = rotateToward(g.angle, desired, dt * 4.0);
          g.x += (dx / dist) * g.patrolSpeed * speedMult * dt;
          g.y += (dy / dist) * g.patrolSpeed * speedMult * dt;
          g.stride += dt * 4.6;
          resolveCircleCollisions(g, GUARD_RADIUS);
        } else {
          if (g.unpredictable && g.waypoints.length > 2 && Math.random() < 0.25) {
            g.wpIndex = Math.floor(Math.random() * g.waypoints.length);
          } else {
            g.wpIndex = (g.wpIndex + 1) % g.waypoints.length;
          }
          const nextWp = g.waypoints[g.wpIndex];
          g.pauseTimer = g.unpredictable
            ? g.pauseDuration * (0.55 + Math.random() * 0.9)
            : g.pauseDuration;
          g.sweepTimer = 0;
          g.sweepBase = Math.atan2(nextWp.y - g.y, nextWp.x - g.x);
        }
      }

      // Close-contact damage with knockback (drains health instead of instant unfair loss)
      if (canDetect) {
        const dx = p.x - g.x;
        const dy = p.y - g.y;
        const contactDist = Math.hypot(dx, dy);
        if (contactDist < PLAYER_RADIUS + GUARD_RADIUS + 4 && p.contactCooldown <= 0) {
          p.contactCooldown = 0.9;
          g.mode = "alert";
          g.suspicion = 1;
          g.investigatePos = { x: p.x, y: p.y };
          g.investigateTimer = 3.2;

          // Gentle knockback away from the guard
          const nx = contactDist > 0.01 ? dx / contactDist : 1;
          const ny = contactDist > 0.01 ? dy / contactDist : 0;
          p.vx = nx * 240;
          p.vy = ny * 240;

          damagePlayer(
            GUARD_CONTACT_DAMAGE,
            `-${GUARD_CONTACT_DAMAGE} HP`,
            "The security guard caught you and drained your remaining health."
          );
          if (state.phase !== "playing") return;
          if (getCollectedPackages().length > 0) {
            damageCarriedPackages(10, "GUARD BUMP!", "collision");
            if (state.phase !== "playing") return;
          }
        }
      }
    }
  }

  function updateDetectionHUD() {
    let maxSusp = 0;
    let anyAlert = false;
    for (const g of state.guards) {
      if (g.suspicion > maxSusp) maxSusp = g.suspicion;
      if (g.mode === "alert") anyAlert = true;
    }
    for (const c of state.cameras) {
      if (c.suspicion > maxSusp) maxSusp = c.suspicion;
    }

    state.globalDetect = maxSusp;
    if (anyAlert) {
      state.alertState = "alert";
      if (!state.wasInAlert) {
        state.alertCount += 1;
        state.wasInAlert = true;
      }
    } else if (maxSusp >= 0.25) {
      state.alertState = "caution";
      state.wasInAlert = false;
    } else {
      state.alertState = "stealth";
      state.wasInAlert = false;
    }
  }

  function formatTime(sec) {
    const total = Math.max(0, Math.floor(sec));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function updateHUD() {
    scoreDisplay.textContent = String(state.score);
    timerDisplay.textContent = formatTime(state.timeRemaining);
    timerDisplay.dataset.state =
      state.timeRemaining <= 15 ? "critical" : state.timeRemaining <= 30 ? "warn" : "normal";
    detectFill.style.width = `${Math.round(state.globalDetect * 100)}%`;

    const hp = state.player ? Math.ceil(state.player.health) : PLAYER_MAX_HEALTH;
    const hpPct = clamp((hp / PLAYER_MAX_HEALTH) * 100, 0, 100);
    const hpState = hp <= 30 ? "low" : hp <= 60 ? "warn" : "good";
    hpFill.style.width = `${hpPct}%`;
    hpFill.dataset.state = hpState;
    hpValue.textContent = String(hp);
    hpValue.dataset.state = hpState;

    const hudPillState =
      state.alertState === "alert"
        ? "alert"
        : state.alertState === "caution"
        ? "caution"
        : state.player && state.player.isHidden
        ? "hidden"
        : "stealth";
    alertPill.dataset.state = hudPillState;
    alertLabel.textContent =
      hudPillState === "alert"
        ? "DETECTED"
        : hudPillState === "hidden"
        ? "SAFE • HIDDEN"
        : hudPillState === "caution"
        ? "SUSPICIOUS"
        : "SAFE";

    const total = state.packages.length;
    const collected = getCollectedPackages().length;
    const delivered = getDeliveredPackages().length;
    const condState = getPackageConditionState();
    const cargoPct = getCargoHealthPct();

    pkgCountEl.textContent = `${delivered}/${total}`;
    pkgStatusBadge.dataset.state = condState;
    pkgStatusBadge.textContent = getConditionLabel(condState);

    if (cargoPct === null) {
      pkgHpFillEl.style.width = "0%";
      pkgHpFillEl.dataset.state = "empty";
      pkgHpValueEl.textContent = "--";
      pkgHpValueEl.dataset.state = "empty";
    } else {
      const barState = state.player && state.player.delivered ? "delivered" : getPkgStateFromHealth(cargoPct);
      pkgHpFillEl.style.width = `${cargoPct}%`;
      pkgHpFillEl.dataset.state = barState;
      pkgHpValueEl.textContent = `${cargoPct}%`;
      pkgHpValueEl.dataset.state = barState;
    }

    const pipEls = pkgPipsEl.querySelectorAll(".pkg-pip");
    state.packages.forEach((pkg, idx) => {
      const pip = pipEls[idx];
      if (!pip) return;
      if (pkg.delivered) pip.dataset.state = "delivered";
      else if (!pkg.collected) pip.dataset.state = "empty";
      else pip.dataset.state = getPkgStateFromHealth(pkg.health);
    });

    if (state.player && state.player.delivered) {
      const finalPct = cargoPct ?? 100;
      objectiveText.innerHTML = `MISSION COMPLETE: All <strong>${total}/${total}</strong> packages delivered safely (${getConditionLabel(
        getPkgStateFromHealth(finalPct)
      )} ${finalPct}%).`;
    } else if (state.alertState === "alert") {
      objectiveText.innerHTML = `EVADE! Break line of sight behind cover and protect your fragile cargo.`;
    } else if (collected >= total) {
      const remaining = total - delivered;
      objectiveText.innerHTML = `DELIVER <strong>${remaining}</strong> REMAINING — Drop each parcel in its matching bay (<strong>BAY-A / BAY-B / BAY-C</strong>).`;
    } else if (state.player && state.player.isHidden) {
      objectiveText.innerHTML = `<strong>HIDDEN</strong> (${state.player.hideCoverType} cover) — Guard cannot see you. Collect &amp; deliver to <strong>BAY-A / B / C</strong>.`;
    } else {
      objectiveText.innerHTML = `OBJECTIVE: Collect all <strong>3 packages</strong> (${collected}/${total} grabbed, ${delivered}/${total} delivered) and deliver to <strong>BAY-A / B / C</strong>.`;
    }
  }

  // ========================================================================
  // Rendering
  // ========================================================================
  function render() {
    ctx.save();

    // Subtle screen shake on interception
    if (state.shake > 0.2) {
      const sx = (Math.random() - 0.5) * state.shake;
      const sy = (Math.random() - 0.5) * state.shake;
      ctx.translate(sx, sy);
    }

    // Apply smooth world camera transform for larger warehouses
    ctx.save();
    ctx.translate(-state.camX, -state.camY);

    // 1. Baked concrete warehouse floor, walkways, markings & ambient lights
    ctx.drawImage(floorCanvas, 0, 0);

    // 2. Animated Delivery Bays, Delivery Confirmation FX, Moving Platforms, Active Hiding Highlight & Guard Patrol Route
    drawDropZone();
    drawDeliveryAnimations();
    drawMovingPlatforms();
    drawActiveHidingHighlight();
    drawGuardPatrolPaths();

    // 3. Noise ripples on the floor
    for (const r of state.ripples) {
      const alpha = clamp(r.life / r.maxLife, 0, 1);
      ctx.save();
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Raycasted Vision Cones (cameras use red detection zones)
    for (const cam of state.cameras) {
      const coneState = cam.suspicion >= 0.2 ? "alert" : "camera";
      drawVisionCone(cam.x, cam.y, cam.angle, cam.fov, cam.range, coneState, 32);
    }
    for (const dr of state.drones) {
      const coneState = dr.suspicion >= 0.2 ? "alert" : "camera";
      drawVisionCone(dr.x, dr.y, dr.angle, dr.fov, dr.range, coneState, 28);
    }
    if (state.boss && !state.boss.defeated) {
      const b = state.boss;
      drawVisionCone(b.x, b.y, b.angle, b.fov, b.range, b.mode === "alert" ? "alert" : "caution", 36);
    }
    for (const g of state.guards) {
      const coneState = g.mode === "alert" ? "alert" : g.suspicion >= 0.25 ? "caution" : "patrol";
      drawVisionCone(g.x, g.y, g.angle, g.fov, g.range, coneState, 38);
    }

    // 5. Three Fragile Packages around the warehouse
    drawFragilePackages();

    // 6. Drop shadows under walls, racks, crates, forklift, drums
    drawGeometryShadows();

    // 7. Player character & patrolling guards
    drawPlayer();
    drawGuards();
    drawBoss();

    // 8. Solid warehouse walls, security doors, laser grids, obstacles & drums
    drawObstaclesAndWalls();
    drawSecurityDoors();
    drawLaserGrids();
    drawMovingLasers();
    drawDrones();
    drawDrums();

    // 9. Wall-mounted security cameras (drawn above wall edges)
    drawCameras();

    // 10. Particles & floating status callouts
    for (const pt of state.particles) {
      ctx.save();
      ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const ft of state.floatingTexts) {
      const alpha = clamp(ft.life / ft.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = "800 12px ui-monospace, Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(7, 11, 18, 0.85)";
      ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    // End world camera space, then draw screen-space atmosphere overlay
    ctx.restore();
    drawAtmosphereOverlay();

    ctx.restore();
  }

  function drawDropZone() {
    const pulse = 0.5 + 0.5 * Math.sin(state.time * 3.4);

    for (const bay of state.layout.deliveryBays) {
      const pkg = state.packages.find((p) => p.id === bay.pkgId);
      const isDelivered = Boolean(pkg && pkg.delivered);
      const isReady = Boolean(pkg && pkg.collected && !pkg.delivered);
      const rgb = isDelivered ? "16, 185, 129" : bay.rgb;
      const brightHex = isDelivered ? "#6ee7b7" : bay.color;

      ctx.save();
      const grad = ctx.createRadialGradient(
        bay.x + bay.w / 2,
        bay.y + bay.h / 2,
        8,
        bay.x + bay.w / 2,
        bay.y + bay.h / 2,
        bay.w * 0.72
      );
      const alphaCore = isDelivered ? 0.24 : isReady ? 0.22 + pulse * 0.14 : 0.1 + pulse * 0.05;
      grad.addColorStop(0, `rgba(${rgb}, ${alphaCore})`);
      grad.addColorStop(1, `rgba(${rgb}, 0.02)`);
      ctx.fillStyle = grad;
      ctx.fillRect(bay.x, bay.y, bay.w, bay.h);

      // Diagonal stripes
      ctx.save();
      ctx.beginPath();
      ctx.rect(bay.x, bay.y, bay.w, bay.h);
      ctx.clip();
      ctx.strokeStyle = `rgba(${rgb}, 0.14)`;
      ctx.lineWidth = 5;
      for (let sx = bay.x - bay.h; sx < bay.x + bay.w + bay.h; sx += 18) {
        ctx.beginPath();
        ctx.moveTo(sx, bay.y);
        ctx.lineTo(sx + bay.h, bay.y + bay.h);
        ctx.stroke();
      }
      ctx.restore();

      // Frame border
      ctx.strokeStyle = `rgba(${rgb}, ${isReady ? 0.78 + pulse * 0.22 : isDelivered ? 0.85 : 0.45})`;
      ctx.lineWidth = isReady ? 2.8 : 2;
      ctx.strokeRect(bay.x, bay.y, bay.w, bay.h);

      // Animated corner brackets when player is carrying the matching package
      if (isReady) {
        const bLen = 14;
        const bOff = 3 + pulse * 3.5;
        ctx.strokeStyle = brightHex;
        ctx.lineWidth = 2.6;
        const corners = [
          [bay.x - bOff, bay.y - bOff, 1, 1],
          [bay.x + bay.w + bOff, bay.y - bOff, -1, 1],
          [bay.x + bay.w + bOff, bay.y + bay.h + bOff, -1, -1],
          [bay.x - bOff, bay.y + bay.h + bOff, 1, -1],
        ];
        for (const [cx, cy, dx, dy] of corners) {
          ctx.beginPath();
          ctx.moveTo(cx + dx * bLen, cy);
          ctx.lineTo(cx, cy);
          ctx.lineTo(cx, cy + dy * bLen);
          ctx.stroke();
        }
      }

      const cx = bay.x + bay.w / 2;
      const cy = bay.y + bay.h / 2 - 4;

      // Center icon: checkmark when delivered, package box otherwise
      if (isDelivered) {
        ctx.strokeStyle = "#6ee7b7";
        ctx.lineWidth = 3.5;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(cx - 10, cy + 1);
        ctx.lineTo(cx - 3, cy + 8);
        ctx.lineTo(cx + 11, cy - 8);
        ctx.stroke();
      } else {
        ctx.strokeStyle = `rgba(${rgb}, ${isReady ? 0.55 + pulse * 0.4 : 0.35})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(cx, cy, 16 + (isReady ? pulse * 5 : 0), 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = `rgba(${rgb}, 0.2)`;
        ctx.strokeStyle = brightHex;
        ctx.lineWidth = 1.8;
        ctx.fillRect(cx - 9, cy - 7, 18, 14);
        ctx.strokeRect(cx - 9, cy - 7, 18, 14);
      }

      // Bay label + package matching status
      ctx.font = "800 10px ui-monospace, Consolas, monospace";
      ctx.fillStyle = brightHex;
      ctx.textAlign = "center";
      ctx.fillText(bay.label, cx, bay.y + 15);

      ctx.font = "700 8.5px ui-monospace, Consolas, monospace";
      ctx.fillStyle = isDelivered ? "#a7f3d0" : isReady ? "#fef08a" : "rgba(226, 232, 240, 0.72)";
      const subText = isDelivered
        ? "DELIVERED"
        : isReady
        ? `DROP ${pkg ? pkg.label : ""}!`
        : `FOR ${pkg ? pkg.label : ""}`;
      ctx.fillText(subText, cx, bay.y + bay.h - 9);
      ctx.restore();
    }
  }

  function drawDeliveryAnimations() {
    for (const anim of state.deliveryAnims) {
      const progress = 1 - anim.life / anim.maxLife;
      const alpha = clamp(anim.life / 0.45, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;

      // Expanding confirmation shockwave rings
      for (let rIdx = 0; rIdx < 2; rIdx++) {
        const p = clamp(progress - rIdx * 0.16, 0, 1);
        if (p <= 0) continue;
        const radius = 16 + p * 68;
        ctx.strokeStyle = anim.color;
        ctx.lineWidth = 3.5 * (1 - p);
        ctx.beginPath();
        ctx.arc(anim.x, anim.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Confirmation stamp pill
      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      ctx.strokeStyle = anim.color;
      ctx.lineWidth = 1.6;
      ctx.fillRect(anim.x - 52, anim.y - 11, 104, 22);
      ctx.strokeRect(anim.x - 52, anim.y - 11, 104, 22);

      ctx.font = "800 9.5px ui-monospace, Consolas, monospace";
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`✓ ${anim.label}`, anim.x, anim.y + 0.5);
      ctx.restore();
    }
  }

  function drawVisionCone(ox, oy, angle, fov, range, coneState, steps) {
    const startAngle = angle - fov * 0.5;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    for (let i = 0; i <= steps; i++) {
      const a = startAngle + (fov * i) / steps;
      const hit = castRay(ox, oy, a, range);
      ctx.lineTo(hit.x, hit.y);
    }
    ctx.closePath();

    const grad = ctx.createRadialGradient(ox, oy, 8, ox, oy, range);
    if (coneState === "alert") {
      grad.addColorStop(0, "rgba(239, 68, 68, 0.42)");
      grad.addColorStop(0.75, "rgba(239, 68, 68, 0.16)");
      grad.addColorStop(1, "rgba(239, 68, 68, 0.02)");
      ctx.strokeStyle = "rgba(248, 113, 113, 0.45)";
    } else if (coneState === "camera") {
      grad.addColorStop(0, "rgba(239, 68, 68, 0.26)");
      grad.addColorStop(0.75, "rgba(239, 68, 68, 0.11)");
      grad.addColorStop(1, "rgba(239, 68, 68, 0.02)");
      ctx.strokeStyle = "rgba(248, 113, 113, 0.34)";
    } else if (coneState === "caution") {
      grad.addColorStop(0, "rgba(245, 158, 11, 0.36)");
      grad.addColorStop(0.75, "rgba(245, 158, 11, 0.14)");
      grad.addColorStop(1, "rgba(245, 158, 11, 0.02)");
      ctx.strokeStyle = "rgba(251, 191, 36, 0.4)";
    } else {
      grad.addColorStop(0, "rgba(253, 224, 71, 0.22)");
      grad.addColorStop(0.7, "rgba(253, 224, 71, 0.09)");
      grad.addColorStop(1, "rgba(253, 224, 71, 0.01)");
      ctx.strokeStyle = "rgba(253, 224, 71, 0.16)";
    }

    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  function drawFragilePackages() {
    const p = state.player;
    for (const pkg of state.packages) {
      if (pkg.collected) continue;
      const pulse = 0.5 + 0.5 * Math.sin(state.time * 4.2 + pkg.x * 0.015);
      const bob = Math.sin(state.time * 3.8 + pkg.x * 0.01) * 2.2;
      const dist = p ? Math.hypot(p.x - pkg.x, p.y - pkg.y) : Infinity;
      const inInteractRange = state.phase === "playing" && dist <= PACKAGE_INTERACT_RADIUS;

      ctx.save();
      ctx.translate(pkg.x, pkg.y + bob);

      // Floor halo & fragile beacon ring
      const glow = ctx.createRadialGradient(0, 0, 3, 0, 0, 30);
      glow.addColorStop(0, `rgba(245, 158, 11, ${0.42 + pulse * 0.16})`);
      glow.addColorStop(1, "rgba(245, 158, 11, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 30, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = inInteractRange
        ? "rgba(253, 224, 71, 0.9)"
        : `rgba(251, 191, 36, ${0.35 + pulse * 0.35})`;
      ctx.lineWidth = inInteractRange ? 2.2 : 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 19 + pulse * 4.5, 0, Math.PI * 2);
      ctx.stroke();

      // Contact shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
      ctx.fillRect(-10, -7 + 5 - bob * 0.5, 24, 20);

      // Fragile cardboard parcel body
      ctx.fillStyle = "#b45309";
      ctx.strokeStyle = "#fde68a";
      ctx.lineWidth = 1.6;
      ctx.fillRect(-12, -10, 24, 20);
      ctx.strokeRect(-12, -10, 24, 20);

      // Top flap highlight
      ctx.fillStyle = "#d97706";
      ctx.fillRect(-11, -9, 22, 16);

      // Red "FRAGILE" hazard tape band across center
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(-12, -2.5, 24, 5);
      ctx.fillStyle = "#fef2f2";
      for (let sx = -9; sx <= 9; sx += 6) {
        ctx.fillRect(sx - 1.5, -1, 3, 2);
      }

      // Vertical packing strap
      ctx.fillStyle = "rgba(254, 243, 199, 0.55)";
      ctx.fillRect(-1.5, -10, 3, 20);

      // Corner fragile up-care ticks
      ctx.fillStyle = "#fef08a";
      ctx.fillRect(-9, -7.5, 2, 3.5);
      ctx.fillRect(7, -7.5, 2, 3.5);

      // Package label pill beneath box (shows matching destination bay letter!)
      ctx.font = "800 8.5px ui-monospace, Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      ctx.strokeStyle = pkg.bayColor || "#fde68a";
      ctx.lineWidth = 1;
      ctx.fillRect(-25, 13 - bob, 50, 12);
      ctx.strokeRect(-25, 13 - bob, 50, 12);
      ctx.fillStyle = pkg.bayColor || "#fde68a";
      ctx.fillText(`${pkg.label}→${pkg.bayShort || ""}`, 0, 22 - bob);

      // Interactive pickup cue when player approaches
      if (inInteractRange) {
        ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
        ctx.strokeStyle = "#fde68a";
        ctx.lineWidth = 1.4;
        ctx.fillRect(-34, -32 - bob * 0.6, 68, 16);
        ctx.strokeRect(-34, -32 - bob * 0.6, 68, 16);
        ctx.font = "800 9px ui-monospace, Consolas, monospace";
        ctx.fillStyle = "#fef08a";
        ctx.fillText("[E] COLLECT", 0, -21 - bob * 0.6);
      }

      ctx.restore();
    }
  }

  function drawDeliveryAnimations() {
    for (const anim of state.deliveryAnims) {
      const progress = 1 - anim.life / anim.maxLife;
      const alpha = clamp(anim.life / 0.45, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;

      // Expanding confirmation shockwave rings
      for (let rIdx = 0; rIdx < 2; rIdx++) {
        const p = clamp(progress - rIdx * 0.16, 0, 1);
        if (p <= 0) continue;
        const radius = 16 + p * 68;
        ctx.strokeStyle = anim.color;
        ctx.lineWidth = 3.5 * (1 - p);
        ctx.beginPath();
        ctx.arc(anim.x, anim.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Confirmation stamp pill
      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      ctx.strokeStyle = anim.color;
      ctx.lineWidth = 1.6;
      ctx.fillRect(anim.x - 52, anim.y - 11, 104, 22);
      ctx.strokeRect(anim.x - 52, anim.y - 11, 104, 22);

      ctx.font = "800 9.5px ui-monospace, Consolas, monospace";
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`✓ ${anim.label}`, anim.x, anim.y + 0.5);
      ctx.restore();
    }
  }

  function drawGeometryShadows() {
    ctx.save();
    ctx.fillStyle = "rgba(4, 7, 12, 0.48)";
    for (const r of state.solidRects) {
      ctx.fillRect(r.x + 6, r.y + 8, r.w, r.h);
    }
    for (const d of state.layout.drums) {
      ctx.beginPath();
      ctx.arc(d.x + 5, d.y + 6, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawObstaclesAndWalls() {
    // Draw solid walls first
    for (const r of state.layout.walls) {
      // Base face (2.5D bevel)
      ctx.fillStyle = "#334155";
      ctx.fillRect(r.x, r.y, r.w, r.h);
      // Top cap slightly lifted
      ctx.fillStyle = "#475569";
      ctx.fillRect(r.x + 1, r.y + 1, r.w - 2, r.h - 5);
      // Highlight rim
      ctx.strokeStyle = "rgba(203, 213, 225, 0.24)";
      ctx.lineWidth = 1;
      ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    }

    // Draw interior warehouse obstacles
    for (const o of state.layout.obstacles) {
      if (o.kind === "crate") {
        // Wooden shipping crate
        ctx.fillStyle = "#5c3d1e";
        ctx.fillRect(o.x, o.y, o.w, o.h);
        ctx.fillStyle = "#8a5a2b";
        ctx.fillRect(o.x + 2, o.y + 2, o.w - 4, o.h - 6);

        // Timber frame & diagonal brace
        ctx.strokeStyle = "#4f3318";
        ctx.lineWidth = 3;
        ctx.strokeRect(o.x + 5, o.y + 5, o.w - 10, o.h - 12);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(o.x + 6, o.y + 6);
        ctx.lineTo(o.x + o.w - 6, o.y + o.h - 8);
        ctx.stroke();

        // Subtle shipping tape & top highlight
        ctx.fillStyle = "rgba(255, 228, 181, 0.14)";
        ctx.fillRect(o.x + 2, o.y + 2, o.w - 4, 3);
        ctx.strokeStyle = "#3b2410";
        ctx.lineWidth = 1.2;
        ctx.strokeRect(o.x + 0.5, o.y + 0.5, o.w - 1, o.h - 1);
      } else if (o.kind === "rack") {
        // Heavy steel pallet rack
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(o.x, o.y, o.w, o.h);
        // Steel side rails
        ctx.strokeStyle = "#38bdf8";
        ctx.globalAlpha = 0.5;
        ctx.lineWidth = 2;
        ctx.strokeRect(o.x + 1, o.y + 1, o.w - 2, o.h - 2);
        ctx.globalAlpha = 1;

        // Stacked cardboard pallets inside rack
        const bayW = (o.w - 16) / 3;
        for (let i = 0; i < 3; i++) {
          const px = o.x + 6 + i * (bayW + 2);
          ctx.fillStyle = i === 1 ? "#7c5a37" : "#966b40";
          ctx.fillRect(px, o.y + 6, bayW - 2, o.h - 12);
          ctx.fillStyle = "rgba(255, 240, 210, 0.22)";
          ctx.fillRect(px + bayW * 0.35, o.y + 6, 4, o.h - 12);
        }

        // Cross-beam struts
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 2;
        ctx.strokeRect(o.x + 1, o.y + 1, o.w - 2, 4);
        ctx.strokeRect(o.x + 1, o.y + o.h - 5, o.w - 2, 4);
      } else if (o.kind === "forklift") {
        drawForklift(o);
      }
    }
  }

  function drawForklift(o) {
    ctx.save();
    // Forks pointing right
    ctx.fillStyle = "#64748b";
    ctx.fillRect(o.x + o.w - 20, o.y + 9, 20, 6);
    ctx.fillRect(o.x + o.w - 20, o.y + o.h - 15, 20, 6);
    // Mast bar
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(o.x + o.w - 24, o.y + 4, 6, o.h - 8);
    // Yellow body chassis
    ctx.fillStyle = "#d97706";
    ctx.fillRect(o.x + 2, o.y + 4, o.w - 26, o.h - 8);
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(o.x + 4, o.y + 6, o.w - 30, o.h - 14);
    // Roll cage / cab
    ctx.fillStyle = "#1f2937";
    ctx.fillRect(o.x + 14, o.y + 9, 26, o.h - 18);
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 2;
    ctx.strokeRect(o.x + 14, o.y + 9, 26, o.h - 18);
    // Counterweight stripes
    ctx.fillStyle = "#111827";
    ctx.fillRect(o.x + 2, o.y + 10, 6, o.h - 20);
    // Wheels
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(o.x + 8, o.y + 1, 12, 4);
    ctx.fillRect(o.x + 8, o.y + o.h - 5, 12, 4);
    ctx.fillRect(o.x + 42, o.y + 1, 12, 4);
    ctx.fillRect(o.x + 42, o.y + o.h - 5, 12, 4);
    ctx.restore();
  }

  function drawDrums() {
    for (const d of state.layout.drums) {
      ctx.save();
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Top inner rim
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r - 4, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(0,0,0,0.38)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Bung cap
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(d.x - 4, d.y - 3, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawBoss() {
    const b = state.boss;
    if (!b || b.defeated) return;

    // Shockwaves
    for (const sw of state.bossShockwaves) {
      ctx.save();
      ctx.globalAlpha = clamp(sw.life / sw.maxLife, 0, 1);
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Laser projectiles
    for (const bp of state.bossProjectiles) {
      ctx.save();
      ctx.fillStyle = "#fca5a5";
      ctx.shadowColor = "#ef4444";
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Commander body
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);

    ctx.fillStyle = b.stunTimer > 0 ? "#451a03" : "#1e1b4b";
    ctx.strokeStyle = b.mode === "alert" ? "#ef4444" : "#f59e0b";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f43f5e";
    ctx.fillRect(10, -7, 6, 14);
    ctx.restore();

    // Boss Health Bar & Ambush prompt
    const bw = 64;
    const bx = b.x - bw / 2;
    const by = b.y - 34;
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
    ctx.fillRect(bx - 1, by - 1, bw + 2, 7);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(bx, by, (bw * b.health) / b.maxHealth, 5);

    ctx.font = "800 8.5px ui-monospace, Consolas, monospace";
    ctx.fillStyle = "#fde68a";
    ctx.textAlign = "center";
    ctx.fillText(b.name, b.x, by - 4);

    const p = state.player;
    if (p && Math.hypot(p.x - b.x, p.y - b.y) <= 56 && (p.isHidden || b.mode !== "alert")) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
      ctx.strokeStyle = "#6ee7b7";
      ctx.lineWidth = 1.2;
      ctx.fillRect(b.x - 36, b.y + 24, 72, 14);
      ctx.strokeRect(b.x - 36, b.y + 24, 72, 14);
      ctx.fillStyle = "#6ee7b7";
      ctx.fillText("[E] AMBUSH", b.x, b.y + 34);
    }
    ctx.restore();
  }

  function drawMovingLasers() {
    for (const ml of state.movingLasers) {
      ctx.save();
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = 4;
      ctx.shadowColor = "#ef4444";
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(ml.curX1, ml.curY1);
      ctx.lineTo(ml.curX2, ml.curY2);
      ctx.stroke();

      ctx.strokeStyle = "#fee2e2";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(ml.curX1, ml.curY1);
      ctx.lineTo(ml.curX2, ml.curY2);
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.fillStyle = "#fca5a5";
      ctx.beginPath();
      ctx.arc(ml.curX1, ml.curY1, 5, 0, Math.PI * 2);
      ctx.arc(ml.curX2, ml.curY2, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawBoss() {
    const b = state.boss;
    if (!b || b.defeated) return;

    // Shockwaves
    for (const sw of state.bossShockwaves) {
      ctx.save();
      ctx.globalAlpha = clamp(sw.life / sw.maxLife, 0, 1);
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Laser projectiles
    for (const bp of state.bossProjectiles) {
      ctx.save();
      ctx.fillStyle = "#fca5a5";
      ctx.shadowColor = "#ef4444";
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Commander body
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);

    ctx.fillStyle = b.stunTimer > 0 ? "#451a03" : "#1e1b4b";
    ctx.strokeStyle = b.mode === "alert" ? "#ef4444" : "#f59e0b";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f43f5e";
    ctx.fillRect(10, -7, 6, 14);
    ctx.restore();

    // Boss Health Bar & Ambush prompt
    const bw = 64;
    const bx = b.x - bw / 2;
    const by = b.y - 34;
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
    ctx.fillRect(bx - 1, by - 1, bw + 2, 7);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(bx, by, (bw * b.health) / b.maxHealth, 5);

    ctx.font = "800 8.5px ui-monospace, Consolas, monospace";
    ctx.fillStyle = "#fde68a";
    ctx.textAlign = "center";
    ctx.fillText(b.name, b.x, by - 4);

    const p = state.player;
    if (p && Math.hypot(p.x - b.x, p.y - b.y) <= 56 && (p.isHidden || b.mode !== "alert")) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
      ctx.strokeStyle = "#6ee7b7";
      ctx.lineWidth = 1.2;
      ctx.fillRect(b.x - 36, b.y + 24, 72, 14);
      ctx.strokeRect(b.x - 36, b.y + 24, 72, 14);
      ctx.fillStyle = "#6ee7b7";
      ctx.fillText("[E] AMBUSH", b.x, b.y + 34);
    }
    ctx.restore();
  }

  function drawDrones() {
    for (const dr of state.drones) {
      ctx.save();
      ctx.translate(dr.x, dr.y);
      ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
      ctx.beginPath();
      ctx.arc(4, 10, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(dr.angle);
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = dr.suspicion >= 0.2 ? "#ef4444" : "#38bdf8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = dr.suspicion >= 0.2 ? "#ef4444" : "#f87171";
      ctx.beginPath();
      ctx.arc(5, 0, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawBoss() {
    const b = state.boss;
    if (!b || b.defeated) return;

    // Shockwaves
    for (const sw of state.bossShockwaves) {
      ctx.save();
      ctx.globalAlpha = clamp(sw.life / sw.maxLife, 0, 1);
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Laser projectiles
    for (const bp of state.bossProjectiles) {
      ctx.save();
      ctx.fillStyle = "#fca5a5";
      ctx.shadowColor = "#ef4444";
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Commander body
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);

    ctx.fillStyle = b.stunTimer > 0 ? "#451a03" : "#1e1b4b";
    ctx.strokeStyle = b.mode === "alert" ? "#ef4444" : "#f59e0b";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f43f5e";
    ctx.fillRect(10, -7, 6, 14);
    ctx.restore();

    // Boss Health Bar & Ambush prompt
    const bw = 64;
    const bx = b.x - bw / 2;
    const by = b.y - 34;
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
    ctx.fillRect(bx - 1, by - 1, bw + 2, 7);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(bx, by, (bw * b.health) / b.maxHealth, 5);

    ctx.font = "800 8.5px ui-monospace, Consolas, monospace";
    ctx.fillStyle = "#fde68a";
    ctx.textAlign = "center";
    ctx.fillText(b.name, b.x, by - 4);

    const p = state.player;
    if (p && Math.hypot(p.x - b.x, p.y - b.y) <= 56 && (p.isHidden || b.mode !== "alert")) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
      ctx.strokeStyle = "#6ee7b7";
      ctx.lineWidth = 1.2;
      ctx.fillRect(b.x - 36, b.y + 24, 72, 14);
      ctx.strokeRect(b.x - 36, b.y + 24, 72, 14);
      ctx.fillStyle = "#6ee7b7";
      ctx.fillText("[E] AMBUSH", b.x, b.y + 34);
    }
    ctx.restore();
  }

  function drawLaserGrids() {
    for (const lg of state.laserGrids) {
      ctx.save();
      if (lg.active) {
        const pulse = 0.5 + 0.5 * Math.sin(state.time * 18);
        ctx.strokeStyle = `rgba(239, 68, 68, ${0.75 + pulse * 0.25})`;
        ctx.lineWidth = 4;
        ctx.shadowColor = "#ef4444";
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(lg.x1, lg.y1);
        ctx.lineTo(lg.x2, lg.y2);
        ctx.stroke();

        ctx.strokeStyle = "#fee2e2";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(lg.x1, lg.y1);
        ctx.lineTo(lg.x2, lg.y2);
        ctx.stroke();
        ctx.shadowBlur = 0;
      } else {
        ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 7]);
        ctx.beginPath();
        ctx.moveTo(lg.x1, lg.y1);
        ctx.lineTo(lg.x2, lg.y2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Emitter nodes
      ctx.fillStyle = lg.active ? "#ef4444" : "#475569";
      ctx.beginPath();
      ctx.arc(lg.x1, lg.y1, 4.5, 0, Math.PI * 2);
      ctx.arc(lg.x2, lg.y2, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawBoss() {
    const b = state.boss;
    if (!b || b.defeated) return;

    // Shockwaves
    for (const sw of state.bossShockwaves) {
      ctx.save();
      ctx.globalAlpha = clamp(sw.life / sw.maxLife, 0, 1);
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Laser projectiles
    for (const bp of state.bossProjectiles) {
      ctx.save();
      ctx.fillStyle = "#fca5a5";
      ctx.shadowColor = "#ef4444";
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Commander body
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);

    ctx.fillStyle = b.stunTimer > 0 ? "#451a03" : "#1e1b4b";
    ctx.strokeStyle = b.mode === "alert" ? "#ef4444" : "#f59e0b";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f43f5e";
    ctx.fillRect(10, -7, 6, 14);
    ctx.restore();

    // Boss Health Bar & Ambush prompt
    const bw = 64;
    const bx = b.x - bw / 2;
    const by = b.y - 34;
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
    ctx.fillRect(bx - 1, by - 1, bw + 2, 7);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(bx, by, (bw * b.health) / b.maxHealth, 5);

    ctx.font = "800 8.5px ui-monospace, Consolas, monospace";
    ctx.fillStyle = "#fde68a";
    ctx.textAlign = "center";
    ctx.fillText(b.name, b.x, by - 4);

    const p = state.player;
    if (p && Math.hypot(p.x - b.x, p.y - b.y) <= 56 && (p.isHidden || b.mode !== "alert")) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
      ctx.strokeStyle = "#6ee7b7";
      ctx.lineWidth = 1.2;
      ctx.fillRect(b.x - 36, b.y + 24, 72, 14);
      ctx.strokeRect(b.x - 36, b.y + 24, 72, 14);
      ctx.fillStyle = "#6ee7b7";
      ctx.fillText("[E] AMBUSH", b.x, b.y + 34);
    }
    ctx.restore();
  }

  function drawMovingLasers() {
    for (const ml of state.movingLasers) {
      ctx.save();
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = 4;
      ctx.shadowColor = "#ef4444";
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(ml.curX1, ml.curY1);
      ctx.lineTo(ml.curX2, ml.curY2);
      ctx.stroke();

      ctx.strokeStyle = "#fee2e2";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(ml.curX1, ml.curY1);
      ctx.lineTo(ml.curX2, ml.curY2);
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.fillStyle = "#fca5a5";
      ctx.beginPath();
      ctx.arc(ml.curX1, ml.curY1, 5, 0, Math.PI * 2);
      ctx.arc(ml.curX2, ml.curY2, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawBoss() {
    const b = state.boss;
    if (!b || b.defeated) return;

    // Shockwaves
    for (const sw of state.bossShockwaves) {
      ctx.save();
      ctx.globalAlpha = clamp(sw.life / sw.maxLife, 0, 1);
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Laser projectiles
    for (const bp of state.bossProjectiles) {
      ctx.save();
      ctx.fillStyle = "#fca5a5";
      ctx.shadowColor = "#ef4444";
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Commander body
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);

    ctx.fillStyle = b.stunTimer > 0 ? "#451a03" : "#1e1b4b";
    ctx.strokeStyle = b.mode === "alert" ? "#ef4444" : "#f59e0b";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f43f5e";
    ctx.fillRect(10, -7, 6, 14);
    ctx.restore();

    // Boss Health Bar & Ambush prompt
    const bw = 64;
    const bx = b.x - bw / 2;
    const by = b.y - 34;
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
    ctx.fillRect(bx - 1, by - 1, bw + 2, 7);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(bx, by, (bw * b.health) / b.maxHealth, 5);

    ctx.font = "800 8.5px ui-monospace, Consolas, monospace";
    ctx.fillStyle = "#fde68a";
    ctx.textAlign = "center";
    ctx.fillText(b.name, b.x, by - 4);

    const p = state.player;
    if (p && Math.hypot(p.x - b.x, p.y - b.y) <= 56 && (p.isHidden || b.mode !== "alert")) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
      ctx.strokeStyle = "#6ee7b7";
      ctx.lineWidth = 1.2;
      ctx.fillRect(b.x - 36, b.y + 24, 72, 14);
      ctx.strokeRect(b.x - 36, b.y + 24, 72, 14);
      ctx.fillStyle = "#6ee7b7";
      ctx.fillText("[E] AMBUSH", b.x, b.y + 34);
    }
    ctx.restore();
  }

  function drawDrones() {
    for (const dr of state.drones) {
      ctx.save();
      ctx.translate(dr.x, dr.y);
      ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
      ctx.beginPath();
      ctx.arc(4, 10, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(dr.angle);
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = dr.suspicion >= 0.2 ? "#ef4444" : "#38bdf8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = dr.suspicion >= 0.2 ? "#ef4444" : "#f87171";
      ctx.beginPath();
      ctx.arc(5, 0, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawBoss() {
    const b = state.boss;
    if (!b || b.defeated) return;

    // Shockwaves
    for (const sw of state.bossShockwaves) {
      ctx.save();
      ctx.globalAlpha = clamp(sw.life / sw.maxLife, 0, 1);
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Laser projectiles
    for (const bp of state.bossProjectiles) {
      ctx.save();
      ctx.fillStyle = "#fca5a5";
      ctx.shadowColor = "#ef4444";
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Commander body
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);

    ctx.fillStyle = b.stunTimer > 0 ? "#451a03" : "#1e1b4b";
    ctx.strokeStyle = b.mode === "alert" ? "#ef4444" : "#f59e0b";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f43f5e";
    ctx.fillRect(10, -7, 6, 14);
    ctx.restore();

    // Boss Health Bar & Ambush prompt
    const bw = 64;
    const bx = b.x - bw / 2;
    const by = b.y - 34;
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
    ctx.fillRect(bx - 1, by - 1, bw + 2, 7);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(bx, by, (bw * b.health) / b.maxHealth, 5);

    ctx.font = "800 8.5px ui-monospace, Consolas, monospace";
    ctx.fillStyle = "#fde68a";
    ctx.textAlign = "center";
    ctx.fillText(b.name, b.x, by - 4);

    const p = state.player;
    if (p && Math.hypot(p.x - b.x, p.y - b.y) <= 56 && (p.isHidden || b.mode !== "alert")) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
      ctx.strokeStyle = "#6ee7b7";
      ctx.lineWidth = 1.2;
      ctx.fillRect(b.x - 36, b.y + 24, 72, 14);
      ctx.strokeRect(b.x - 36, b.y + 24, 72, 14);
      ctx.fillStyle = "#6ee7b7";
      ctx.fillText("[E] AMBUSH", b.x, b.y + 34);
    }
    ctx.restore();
  }

  function drawDeliveryAnimations() {
    for (const anim of state.deliveryAnims) {
      const progress = 1 - anim.life / anim.maxLife;
      const alpha = clamp(anim.life / 0.45, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;

      // Expanding confirmation shockwave rings
      for (let rIdx = 0; rIdx < 2; rIdx++) {
        const p = clamp(progress - rIdx * 0.16, 0, 1);
        if (p <= 0) continue;
        const radius = 16 + p * 68;
        ctx.strokeStyle = anim.color;
        ctx.lineWidth = 3.5 * (1 - p);
        ctx.beginPath();
        ctx.arc(anim.x, anim.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Confirmation stamp pill
      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      ctx.strokeStyle = anim.color;
      ctx.lineWidth = 1.6;
      ctx.fillRect(anim.x - 52, anim.y - 11, 104, 22);
      ctx.strokeRect(anim.x - 52, anim.y - 11, 104, 22);

      ctx.font = "800 9.5px ui-monospace, Consolas, monospace";
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`✓ ${anim.label}`, anim.x, anim.y + 0.5);
      ctx.restore();
    }
  }

  function drawMovingPlatforms() {
    for (const mp of state.movingPlatforms) {
      ctx.save();
      // Drop shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
      ctx.fillRect(mp.x + 4, mp.y + 6, mp.w, mp.h);

      // Motorized steel platform deck
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(mp.x, mp.y, mp.w, mp.h);
      ctx.fillStyle = "#334155";
      ctx.fillRect(mp.x + 3, mp.y + 3, mp.w - 6, mp.h - 6);

      // Cyan trim & directional chevrons
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2;
      ctx.strokeRect(mp.x + 1, mp.y + 1, mp.w - 2, mp.h - 2);

      ctx.fillStyle = "rgba(56, 189, 248, 0.35)";
      const cx = mp.x + mp.w / 2;
      const cy = mp.y + mp.h / 2;
      ctx.font = "800 9px ui-monospace, Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText(mp.dir >= 0 ? ">>>" : "<<<", cx, cy - 4);
      ctx.fillStyle = "rgba(226, 232, 240, 0.72)";
      ctx.fillText(mp.label, cx, cy + 10);
      ctx.restore();
    }
  }

  function drawDeliveryAnimations() {
    for (const anim of state.deliveryAnims) {
      const progress = 1 - anim.life / anim.maxLife;
      const alpha = clamp(anim.life / 0.45, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;

      // Expanding confirmation shockwave rings
      for (let rIdx = 0; rIdx < 2; rIdx++) {
        const p = clamp(progress - rIdx * 0.16, 0, 1);
        if (p <= 0) continue;
        const radius = 16 + p * 68;
        ctx.strokeStyle = anim.color;
        ctx.lineWidth = 3.5 * (1 - p);
        ctx.beginPath();
        ctx.arc(anim.x, anim.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Confirmation stamp pill
      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      ctx.strokeStyle = anim.color;
      ctx.lineWidth = 1.6;
      ctx.fillRect(anim.x - 52, anim.y - 11, 104, 22);
      ctx.strokeRect(anim.x - 52, anim.y - 11, 104, 22);

      ctx.font = "800 9.5px ui-monospace, Consolas, monospace";
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`✓ ${anim.label}`, anim.x, anim.y + 0.5);
      ctx.restore();
    }
  }

  function drawSecurityDoors() {
    for (const sd of state.securityDoors) {
      ctx.save();
      const pulse = 0.5 + 0.5 * Math.sin(state.time * 8);
      if (sd.isOpen) {
        // Open or Closing warning laser threshold
        const isWarn = sd.stateLabel === "CLOSING";
        ctx.fillStyle = isWarn
          ? `rgba(245, 158, 11, ${0.14 + pulse * 0.14})`
          : "rgba(16, 185, 129, 0.1)";
        ctx.fillRect(sd.x, sd.y, sd.w, sd.h);
        ctx.strokeStyle = isWarn
          ? `rgba(251, 191, 36, ${0.65 + pulse * 0.35})`
          : "rgba(52, 211, 153, 0.5)";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.strokeRect(sd.x + 1, sd.y + 1, sd.w - 2, sd.h - 2);
        ctx.setLineDash([]);
      } else {
        // Closed blast/laser barrier
        ctx.fillStyle = "#450a0a";
        ctx.fillRect(sd.x, sd.y, sd.w, sd.h);
        ctx.fillStyle = `rgba(239, 68, 68, ${0.65 + pulse * 0.25})`;
        ctx.fillRect(sd.x + 3, sd.y + 2, sd.w - 6, sd.h - 4);
        ctx.strokeStyle = "#fca5a5";
        ctx.lineWidth = 2;
        ctx.strokeRect(sd.x + 0.5, sd.y + 0.5, sd.w - 1, sd.h - 1);
      }

      // Status emitter node at top & bottom of doorway
      const ledColor =
        sd.stateLabel === "LOCKED" ? "#ef4444" : sd.stateLabel === "CLOSING" ? "#f59e0b" : "#10b981";
      ctx.fillStyle = ledColor;
      ctx.beginPath();
      ctx.arc(sd.x + sd.w / 2, sd.y + 6, 4, 0, Math.PI * 2);
      ctx.arc(sd.x + sd.w / 2, sd.y + sd.h - 6, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawBoss() {
    const b = state.boss;
    if (!b || b.defeated) return;

    // Shockwaves
    for (const sw of state.bossShockwaves) {
      ctx.save();
      ctx.globalAlpha = clamp(sw.life / sw.maxLife, 0, 1);
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Laser projectiles
    for (const bp of state.bossProjectiles) {
      ctx.save();
      ctx.fillStyle = "#fca5a5";
      ctx.shadowColor = "#ef4444";
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Commander body
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);

    ctx.fillStyle = b.stunTimer > 0 ? "#451a03" : "#1e1b4b";
    ctx.strokeStyle = b.mode === "alert" ? "#ef4444" : "#f59e0b";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f43f5e";
    ctx.fillRect(10, -7, 6, 14);
    ctx.restore();

    // Boss Health Bar & Ambush prompt
    const bw = 64;
    const bx = b.x - bw / 2;
    const by = b.y - 34;
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
    ctx.fillRect(bx - 1, by - 1, bw + 2, 7);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(bx, by, (bw * b.health) / b.maxHealth, 5);

    ctx.font = "800 8.5px ui-monospace, Consolas, monospace";
    ctx.fillStyle = "#fde68a";
    ctx.textAlign = "center";
    ctx.fillText(b.name, b.x, by - 4);

    const p = state.player;
    if (p && Math.hypot(p.x - b.x, p.y - b.y) <= 56 && (p.isHidden || b.mode !== "alert")) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
      ctx.strokeStyle = "#6ee7b7";
      ctx.lineWidth = 1.2;
      ctx.fillRect(b.x - 36, b.y + 24, 72, 14);
      ctx.strokeRect(b.x - 36, b.y + 24, 72, 14);
      ctx.fillStyle = "#6ee7b7";
      ctx.fillText("[E] AMBUSH", b.x, b.y + 34);
    }
    ctx.restore();
  }

  function drawMovingLasers() {
    for (const ml of state.movingLasers) {
      ctx.save();
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = 4;
      ctx.shadowColor = "#ef4444";
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(ml.curX1, ml.curY1);
      ctx.lineTo(ml.curX2, ml.curY2);
      ctx.stroke();

      ctx.strokeStyle = "#fee2e2";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(ml.curX1, ml.curY1);
      ctx.lineTo(ml.curX2, ml.curY2);
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.fillStyle = "#fca5a5";
      ctx.beginPath();
      ctx.arc(ml.curX1, ml.curY1, 5, 0, Math.PI * 2);
      ctx.arc(ml.curX2, ml.curY2, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawBoss() {
    const b = state.boss;
    if (!b || b.defeated) return;

    // Shockwaves
    for (const sw of state.bossShockwaves) {
      ctx.save();
      ctx.globalAlpha = clamp(sw.life / sw.maxLife, 0, 1);
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Laser projectiles
    for (const bp of state.bossProjectiles) {
      ctx.save();
      ctx.fillStyle = "#fca5a5";
      ctx.shadowColor = "#ef4444";
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Commander body
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);

    ctx.fillStyle = b.stunTimer > 0 ? "#451a03" : "#1e1b4b";
    ctx.strokeStyle = b.mode === "alert" ? "#ef4444" : "#f59e0b";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f43f5e";
    ctx.fillRect(10, -7, 6, 14);
    ctx.restore();

    // Boss Health Bar & Ambush prompt
    const bw = 64;
    const bx = b.x - bw / 2;
    const by = b.y - 34;
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
    ctx.fillRect(bx - 1, by - 1, bw + 2, 7);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(bx, by, (bw * b.health) / b.maxHealth, 5);

    ctx.font = "800 8.5px ui-monospace, Consolas, monospace";
    ctx.fillStyle = "#fde68a";
    ctx.textAlign = "center";
    ctx.fillText(b.name, b.x, by - 4);

    const p = state.player;
    if (p && Math.hypot(p.x - b.x, p.y - b.y) <= 56 && (p.isHidden || b.mode !== "alert")) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
      ctx.strokeStyle = "#6ee7b7";
      ctx.lineWidth = 1.2;
      ctx.fillRect(b.x - 36, b.y + 24, 72, 14);
      ctx.strokeRect(b.x - 36, b.y + 24, 72, 14);
      ctx.fillStyle = "#6ee7b7";
      ctx.fillText("[E] AMBUSH", b.x, b.y + 34);
    }
    ctx.restore();
  }

  function drawDrones() {
    for (const dr of state.drones) {
      ctx.save();
      ctx.translate(dr.x, dr.y);
      ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
      ctx.beginPath();
      ctx.arc(4, 10, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(dr.angle);
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = dr.suspicion >= 0.2 ? "#ef4444" : "#38bdf8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = dr.suspicion >= 0.2 ? "#ef4444" : "#f87171";
      ctx.beginPath();
      ctx.arc(5, 0, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawBoss() {
    const b = state.boss;
    if (!b || b.defeated) return;

    // Shockwaves
    for (const sw of state.bossShockwaves) {
      ctx.save();
      ctx.globalAlpha = clamp(sw.life / sw.maxLife, 0, 1);
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Laser projectiles
    for (const bp of state.bossProjectiles) {
      ctx.save();
      ctx.fillStyle = "#fca5a5";
      ctx.shadowColor = "#ef4444";
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Commander body
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);

    ctx.fillStyle = b.stunTimer > 0 ? "#451a03" : "#1e1b4b";
    ctx.strokeStyle = b.mode === "alert" ? "#ef4444" : "#f59e0b";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f43f5e";
    ctx.fillRect(10, -7, 6, 14);
    ctx.restore();

    // Boss Health Bar & Ambush prompt
    const bw = 64;
    const bx = b.x - bw / 2;
    const by = b.y - 34;
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
    ctx.fillRect(bx - 1, by - 1, bw + 2, 7);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(bx, by, (bw * b.health) / b.maxHealth, 5);

    ctx.font = "800 8.5px ui-monospace, Consolas, monospace";
    ctx.fillStyle = "#fde68a";
    ctx.textAlign = "center";
    ctx.fillText(b.name, b.x, by - 4);

    const p = state.player;
    if (p && Math.hypot(p.x - b.x, p.y - b.y) <= 56 && (p.isHidden || b.mode !== "alert")) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
      ctx.strokeStyle = "#6ee7b7";
      ctx.lineWidth = 1.2;
      ctx.fillRect(b.x - 36, b.y + 24, 72, 14);
      ctx.strokeRect(b.x - 36, b.y + 24, 72, 14);
      ctx.fillStyle = "#6ee7b7";
      ctx.fillText("[E] AMBUSH", b.x, b.y + 34);
    }
    ctx.restore();
  }

  function drawLaserGrids() {
    for (const lg of state.laserGrids) {
      ctx.save();
      if (lg.active) {
        const pulse = 0.5 + 0.5 * Math.sin(state.time * 18);
        ctx.strokeStyle = `rgba(239, 68, 68, ${0.75 + pulse * 0.25})`;
        ctx.lineWidth = 4;
        ctx.shadowColor = "#ef4444";
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(lg.x1, lg.y1);
        ctx.lineTo(lg.x2, lg.y2);
        ctx.stroke();

        ctx.strokeStyle = "#fee2e2";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(lg.x1, lg.y1);
        ctx.lineTo(lg.x2, lg.y2);
        ctx.stroke();
        ctx.shadowBlur = 0;
      } else {
        ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 7]);
        ctx.beginPath();
        ctx.moveTo(lg.x1, lg.y1);
        ctx.lineTo(lg.x2, lg.y2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Emitter nodes
      ctx.fillStyle = lg.active ? "#ef4444" : "#475569";
      ctx.beginPath();
      ctx.arc(lg.x1, lg.y1, 4.5, 0, Math.PI * 2);
      ctx.arc(lg.x2, lg.y2, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawBoss() {
    const b = state.boss;
    if (!b || b.defeated) return;

    // Shockwaves
    for (const sw of state.bossShockwaves) {
      ctx.save();
      ctx.globalAlpha = clamp(sw.life / sw.maxLife, 0, 1);
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Laser projectiles
    for (const bp of state.bossProjectiles) {
      ctx.save();
      ctx.fillStyle = "#fca5a5";
      ctx.shadowColor = "#ef4444";
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Commander body
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);

    ctx.fillStyle = b.stunTimer > 0 ? "#451a03" : "#1e1b4b";
    ctx.strokeStyle = b.mode === "alert" ? "#ef4444" : "#f59e0b";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f43f5e";
    ctx.fillRect(10, -7, 6, 14);
    ctx.restore();

    // Boss Health Bar & Ambush prompt
    const bw = 64;
    const bx = b.x - bw / 2;
    const by = b.y - 34;
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
    ctx.fillRect(bx - 1, by - 1, bw + 2, 7);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(bx, by, (bw * b.health) / b.maxHealth, 5);

    ctx.font = "800 8.5px ui-monospace, Consolas, monospace";
    ctx.fillStyle = "#fde68a";
    ctx.textAlign = "center";
    ctx.fillText(b.name, b.x, by - 4);

    const p = state.player;
    if (p && Math.hypot(p.x - b.x, p.y - b.y) <= 56 && (p.isHidden || b.mode !== "alert")) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
      ctx.strokeStyle = "#6ee7b7";
      ctx.lineWidth = 1.2;
      ctx.fillRect(b.x - 36, b.y + 24, 72, 14);
      ctx.strokeRect(b.x - 36, b.y + 24, 72, 14);
      ctx.fillStyle = "#6ee7b7";
      ctx.fillText("[E] AMBUSH", b.x, b.y + 34);
    }
    ctx.restore();
  }

  function drawMovingLasers() {
    for (const ml of state.movingLasers) {
      ctx.save();
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = 4;
      ctx.shadowColor = "#ef4444";
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(ml.curX1, ml.curY1);
      ctx.lineTo(ml.curX2, ml.curY2);
      ctx.stroke();

      ctx.strokeStyle = "#fee2e2";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(ml.curX1, ml.curY1);
      ctx.lineTo(ml.curX2, ml.curY2);
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.fillStyle = "#fca5a5";
      ctx.beginPath();
      ctx.arc(ml.curX1, ml.curY1, 5, 0, Math.PI * 2);
      ctx.arc(ml.curX2, ml.curY2, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawBoss() {
    const b = state.boss;
    if (!b || b.defeated) return;

    // Shockwaves
    for (const sw of state.bossShockwaves) {
      ctx.save();
      ctx.globalAlpha = clamp(sw.life / sw.maxLife, 0, 1);
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Laser projectiles
    for (const bp of state.bossProjectiles) {
      ctx.save();
      ctx.fillStyle = "#fca5a5";
      ctx.shadowColor = "#ef4444";
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Commander body
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);

    ctx.fillStyle = b.stunTimer > 0 ? "#451a03" : "#1e1b4b";
    ctx.strokeStyle = b.mode === "alert" ? "#ef4444" : "#f59e0b";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f43f5e";
    ctx.fillRect(10, -7, 6, 14);
    ctx.restore();

    // Boss Health Bar & Ambush prompt
    const bw = 64;
    const bx = b.x - bw / 2;
    const by = b.y - 34;
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
    ctx.fillRect(bx - 1, by - 1, bw + 2, 7);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(bx, by, (bw * b.health) / b.maxHealth, 5);

    ctx.font = "800 8.5px ui-monospace, Consolas, monospace";
    ctx.fillStyle = "#fde68a";
    ctx.textAlign = "center";
    ctx.fillText(b.name, b.x, by - 4);

    const p = state.player;
    if (p && Math.hypot(p.x - b.x, p.y - b.y) <= 56 && (p.isHidden || b.mode !== "alert")) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
      ctx.strokeStyle = "#6ee7b7";
      ctx.lineWidth = 1.2;
      ctx.fillRect(b.x - 36, b.y + 24, 72, 14);
      ctx.strokeRect(b.x - 36, b.y + 24, 72, 14);
      ctx.fillStyle = "#6ee7b7";
      ctx.fillText("[E] AMBUSH", b.x, b.y + 34);
    }
    ctx.restore();
  }

  function drawDrones() {
    for (const dr of state.drones) {
      ctx.save();
      ctx.translate(dr.x, dr.y);
      ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
      ctx.beginPath();
      ctx.arc(4, 10, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(dr.angle);
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = dr.suspicion >= 0.2 ? "#ef4444" : "#38bdf8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = dr.suspicion >= 0.2 ? "#ef4444" : "#f87171";
      ctx.beginPath();
      ctx.arc(5, 0, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawBoss() {
    const b = state.boss;
    if (!b || b.defeated) return;

    // Shockwaves
    for (const sw of state.bossShockwaves) {
      ctx.save();
      ctx.globalAlpha = clamp(sw.life / sw.maxLife, 0, 1);
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Laser projectiles
    for (const bp of state.bossProjectiles) {
      ctx.save();
      ctx.fillStyle = "#fca5a5";
      ctx.shadowColor = "#ef4444";
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Commander body
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);

    ctx.fillStyle = b.stunTimer > 0 ? "#451a03" : "#1e1b4b";
    ctx.strokeStyle = b.mode === "alert" ? "#ef4444" : "#f59e0b";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f43f5e";
    ctx.fillRect(10, -7, 6, 14);
    ctx.restore();

    // Boss Health Bar & Ambush prompt
    const bw = 64;
    const bx = b.x - bw / 2;
    const by = b.y - 34;
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
    ctx.fillRect(bx - 1, by - 1, bw + 2, 7);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(bx, by, (bw * b.health) / b.maxHealth, 5);

    ctx.font = "800 8.5px ui-monospace, Consolas, monospace";
    ctx.fillStyle = "#fde68a";
    ctx.textAlign = "center";
    ctx.fillText(b.name, b.x, by - 4);

    const p = state.player;
    if (p && Math.hypot(p.x - b.x, p.y - b.y) <= 56 && (p.isHidden || b.mode !== "alert")) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
      ctx.strokeStyle = "#6ee7b7";
      ctx.lineWidth = 1.2;
      ctx.fillRect(b.x - 36, b.y + 24, 72, 14);
      ctx.strokeRect(b.x - 36, b.y + 24, 72, 14);
      ctx.fillStyle = "#6ee7b7";
      ctx.fillText("[E] AMBUSH", b.x, b.y + 34);
    }
    ctx.restore();
  }

  function drawDeliveryAnimations() {
    for (const anim of state.deliveryAnims) {
      const progress = 1 - anim.life / anim.maxLife;
      const alpha = clamp(anim.life / 0.45, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;

      // Expanding confirmation shockwave rings
      for (let rIdx = 0; rIdx < 2; rIdx++) {
        const p = clamp(progress - rIdx * 0.16, 0, 1);
        if (p <= 0) continue;
        const radius = 16 + p * 68;
        ctx.strokeStyle = anim.color;
        ctx.lineWidth = 3.5 * (1 - p);
        ctx.beginPath();
        ctx.arc(anim.x, anim.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Confirmation stamp pill
      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      ctx.strokeStyle = anim.color;
      ctx.lineWidth = 1.6;
      ctx.fillRect(anim.x - 52, anim.y - 11, 104, 22);
      ctx.strokeRect(anim.x - 52, anim.y - 11, 104, 22);

      ctx.font = "800 9.5px ui-monospace, Consolas, monospace";
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`✓ ${anim.label}`, anim.x, anim.y + 0.5);
      ctx.restore();
    }
  }

  function drawPlayer() {
    const p = state.player;
    if (!p) return;

    ctx.save();
    ctx.translate(p.x, p.y);

    const walkSin = Math.sin(p.stride);
    const walkCos = Math.cos(p.stride);
    const blend = p.animBlend;
    const isDashing = p.dashTimer > 0;
    const breathe = Math.sin(p.idlePhase) * (1 - blend) * 0.45;
    const bob = Math.abs(walkSin) * 1.3 * blend;
    const legStride = (p.sneaking ? 4.8 : 7.4) * blend;
    const armSwing = (p.sneaking ? 3.2 : 5.4) * blend;
    const bodyTwist = walkSin * 0.08 * blend;

    // Visual stealth tint when hidden behind box, wall, or storage shelf
    if (p.isHidden) {
      ctx.globalAlpha = 0.68;
      const pulse = 0.5 + 0.5 * Math.sin(state.time * 4.5);
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.58 + pulse * 0.35})`;
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, PLAYER_RADIUS + 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (state.alertState === "alert" && state.phase === "playing") {
      const pulse = 0.5 + 0.5 * Math.sin(state.time * 10);
      ctx.strokeStyle = `rgba(239, 68, 68, ${0.65 + pulse * 0.35})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, PLAYER_RADIUS + 8 + pulse * 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Ground contact shadow (shifts subtly with walk bob)
    ctx.fillStyle = "rgba(0,0,0,0.42)";
    ctx.beginPath();
    ctx.ellipse(
      3,
      5 + bob * 0.4,
      (p.sneaking || p.isHidden ? PLAYER_RADIUS - 1.5 : PLAYER_RADIUS + 0.5) + (isDashing ? 2.5 : 0),
      p.sneaking || p.isHidden ? PLAYER_RADIUS - 2 : PLAYER_RADIUS - 0.5,
      p.angle,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Rotate toward facing direction with slight torso twist during stride
    ctx.rotate(p.angle + bodyTwist);
    const baseScale = p.isHidden ? 0.85 : p.sneaking ? 0.9 : 1;
    const stretchX = isDashing ? 1.12 : 1 + bob * 0.025;
    const stretchY = isDashing ? 0.9 : 1 - bob * 0.02 + breathe * 0.025;
    ctx.scale(baseScale * stretchX, baseScale * stretchY);

    // Articulated boots/feet stepping alternately forward & back
    const leftFootX = walkSin * legStride;
    const rightFootX = -walkSin * legStride;
    const leftLift = Math.max(0, walkCos) * blend;
    const rightLift = Math.max(0, -walkCos) * blend;

    // Left boot
    ctx.save();
    ctx.translate(leftFootX, -6.5);
    ctx.fillStyle = "#0b1220";
    ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.2 + leftLift * 0.8, 3.1 + leftLift * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Right boot
    ctx.save();
    ctx.translate(rightFootX, 6.5);
    ctx.fillStyle = "#0b1220";
    ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.2 + rightLift * 0.8, 3.1 + rightLift * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Courier parcel satchel tucked on back (shows fragile cargo count & condition)
    if (!p.delivered) {
      const carried = getCarriedPackages();
      const carriedCount = carried.length;
      const cond = getPackageConditionState();
      ctx.save();
      ctx.translate(-8 - bob * 0.4, walkSin * 0.8 * blend);
      ctx.rotate(-walkSin * 0.07 * blend);

      if (carriedCount === 0) {
        // Empty dark courier frame pack
        ctx.fillStyle = "#1e293b";
        ctx.strokeStyle = "rgba(148, 163, 184, 0.55)";
        ctx.lineWidth = 1.2;
        ctx.fillRect(-4.5, -6.5, 9, 13);
        ctx.strokeRect(-4.5, -6.5, 9, 13);
      } else {
        // Loaded fragile parcel pack
        const isBad = cond === "cracked" || cond === "critical" || cond === "ruined";
        const isWarn = cond === "scuffed";
        ctx.fillStyle = isBad ? "#b91c1c" : isWarn ? "#c2410c" : "#d97706";
        ctx.strokeStyle = isBad ? "#fca5a5" : "#fde68a";
        ctx.lineWidth = 1.4;
        ctx.fillRect(-5.5 - carriedCount * 0.8, -7.5, 10 + carriedCount * 0.8, 15);
        ctx.strokeRect(-5.5 - carriedCount * 0.8, -7.5, 10 + carriedCount * 0.8, 15);
        // Fragile red tape stripe
        ctx.fillStyle = "rgba(239, 68, 68, 0.85)";
        ctx.fillRect(-5.5 - carriedCount * 0.8, -1.6, 10 + carriedCount * 0.8, 3.2);
        // Individual carried slot indicator dots
        for (let i = 0; i < carriedCount; i++) {
          const pkg = carried[i];
          const st = getPkgStateFromHealth(pkg.health);
          ctx.fillStyle =
            st === "critical" || st === "ruined" || st === "cracked"
              ? "#fca5a5"
              : st === "scuffed"
              ? "#fcd34d"
              : "#6ee7b7";
          ctx.beginPath();
          ctx.arc(-1, -4.5 + i * 4.5, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Swinging arms (opposing legs for natural top-down walk cycle)
    const leftArmX = 3.5 - walkSin * armSwing;
    const rightArmX = 3.5 + walkSin * armSwing;

    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
    ctx.lineWidth = 1.2;

    // Left forearm & hand
    ctx.beginPath();
    ctx.ellipse(leftArmX, -11.2, 4.8, 3.6, -walkSin * 0.14 * blend, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Right forearm & hand
    ctx.beginPath();
    ctx.ellipse(rightArmX, 11.2, 4.8, 3.6, walkSin * 0.14 * blend, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Shoulders / dark stealth jacket torso
    ctx.fillStyle = p.hurtFlash > 0.2 ? "#450a0a" : "#0f172a";
    ctx.strokeStyle = p.hurtFlash > 0.15 ? "#f87171" : isDashing ? "#7dd3fc" : "#38bdf8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(bob * 0.35, 0, 10.2, 13 + breathe * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Backpack harness straps across shoulders
    ctx.strokeStyle = "rgba(245, 158, 11, 0.6)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-4, -8);
    ctx.lineTo(4, -5);
    ctx.moveTo(-4, 8);
    ctx.lineTo(4, 5);
    ctx.stroke();

    // Hood / head (slight forward lean when walking/dashing)
    const headX = 2.2 + (isDashing ? 1.8 : bob * 0.4);
    const headY = -walkSin * 0.7 * blend;
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.arc(headX, headY, 8.2, 0, Math.PI * 2);
    ctx.fill();

    // Glowing cyan visor strip (crisp forward orientation)
    ctx.fillStyle = isDashing ? "#e0f2fe" : p.sneaking ? "#7dd3fc" : "#38bdf8";
    ctx.shadowColor = "#38bdf8";
    ctx.shadowBlur = isDashing ? 12 : 8;
    ctx.fillRect(headX + 4, headY - 5, 4, 10);
    ctx.shadowBlur = 0;

    ctx.restore();

    // Clear overhead status badge on player (HIDDEN vs DETECTED)
    if (state.phase === "playing") {
      if (state.alertState === "alert") {
        ctx.save();
        ctx.fillStyle = "rgba(127, 29, 29, 0.92)";
        ctx.strokeStyle = "#fca5a5";
        ctx.lineWidth = 1.4;
        ctx.fillRect(p.x - 32, p.y - 36, 64, 15);
        ctx.strokeRect(p.x - 32, p.y - 36, 64, 15);
        ctx.font = "800 8.5px ui-monospace, Consolas, monospace";
        ctx.fillStyle = "#fee2e2";
        ctx.textAlign = "center";
        ctx.fillText("DETECTED!", p.x, p.y - 25.5);
        ctx.restore();
      } else if (p.isHidden) {
        ctx.save();
        ctx.fillStyle = "rgba(8, 47, 73, 0.92)";
        ctx.strokeStyle = "#7dd3fc";
        ctx.lineWidth = 1.3;
        ctx.fillRect(p.x - 26, p.y - 35, 52, 14);
        ctx.strokeRect(p.x - 26, p.y - 35, 52, 14);
        ctx.font = "800 8.5px ui-monospace, Consolas, monospace";
        ctx.fillStyle = "#bae6fd";
        ctx.textAlign = "center";
        ctx.fillText("HIDDEN", p.x, p.y - 25);
        ctx.restore();
      }
    }

    // In-world mini package health bar briefly displayed after impacts or jolts
    if (state.phase === "playing" && state.pkgBarTimer > 0) {
      const cargoPct = getCargoHealthPct();
      if (cargoPct !== null) {
        const bw = 38;
        const bh = 5;
        const bx = p.x - bw / 2;
        const by = p.y + PLAYER_RADIUS + 8;
        const alpha = clamp(state.pkgBarTimer / 0.5, 0, 1);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
        ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
        ctx.fillStyle =
          cargoPct < 25 ? "#ef4444" : cargoPct < 50 ? "#f97316" : cargoPct < 80 ? "#fbbf24" : "#34d399";
        ctx.fillRect(bx, by, (bw * cargoPct) / 100, bh);
        ctx.restore();
      }
    }

    // Dash cooldown arc beneath feet when recharging
    if (p.dashCooldown > 0) {
      const ratio = 1 - p.dashCooldown / DASH_COOLDOWN;
      ctx.save();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, PLAYER_RADIUS + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawDeliveryAnimations() {
    for (const anim of state.deliveryAnims) {
      const progress = 1 - anim.life / anim.maxLife;
      const alpha = clamp(anim.life / 0.45, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;

      // Expanding confirmation shockwave rings
      for (let rIdx = 0; rIdx < 2; rIdx++) {
        const p = clamp(progress - rIdx * 0.16, 0, 1);
        if (p <= 0) continue;
        const radius = 16 + p * 68;
        ctx.strokeStyle = anim.color;
        ctx.lineWidth = 3.5 * (1 - p);
        ctx.beginPath();
        ctx.arc(anim.x, anim.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Confirmation stamp pill
      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      ctx.strokeStyle = anim.color;
      ctx.lineWidth = 1.6;
      ctx.fillRect(anim.x - 52, anim.y - 11, 104, 22);
      ctx.strokeRect(anim.x - 52, anim.y - 11, 104, 22);

      ctx.font = "800 9.5px ui-monospace, Consolas, monospace";
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`✓ ${anim.label}`, anim.x, anim.y + 0.5);
      ctx.restore();
    }
  }

  function drawActiveHidingHighlight() {
    const p = state.player;
    if (!p) return;
    const pulse = 0.5 + 0.5 * Math.sin(state.time * 4.2);

    ctx.save();
    for (const sz of state.layout.shadowZones) {
      const inside = pointInRect(p.x, p.y, sz);
      if (!inside) continue;

      // Active concealment glow inside the occupied hiding area
      ctx.fillStyle = p.isHidden
        ? `rgba(56, 189, 248, ${0.14 + pulse * 0.08})`
        : "rgba(245, 158, 11, 0.14)";
      ctx.fillRect(sz.x, sz.y, sz.w, sz.h);

      ctx.strokeStyle = p.isHidden
        ? `rgba(125, 211, 252, ${0.65 + pulse * 0.3})`
        : "rgba(251, 191, 36, 0.72)";
      ctx.lineWidth = 2.2;
      ctx.strokeRect(sz.x + 1, sz.y + 1, sz.w - 2, sz.h - 2);
    }
    ctx.restore();
  }

  function drawGuardPatrolPaths() {
    ctx.save();
    for (const g of state.guards) {
      if (!g.waypoints || g.waypoints.length < 2) continue;
      ctx.strokeStyle = "rgba(251, 191, 36, 0.2)";
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 8]);
      ctx.beginPath();
      ctx.moveTo(g.waypoints[0].x, g.waypoints[0].y);
      for (let i = 1; i < g.waypoints.length; i++) {
        ctx.lineTo(g.waypoints[i].x, g.waypoints[i].y);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.setLineDash([]);

      // Small corner waypoint nodes
      for (const wp of g.waypoints) {
        ctx.fillStyle = "rgba(251, 191, 36, 0.34)";
        ctx.beginPath();
        ctx.arc(wp.x, wp.y, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawGuards() {
    for (const g of state.guards) {
      // Expanding warning halo around the guard when suspicious or alerted
      if (g.mode === "alert" || g.suspicion >= 0.2) {
        const pulse = (state.time * 2.2) % 1;
        const ringColor = g.mode === "alert" ? "239, 68, 68" : "245, 158, 11";
        ctx.save();
        ctx.strokeStyle = `rgba(${ringColor}, ${(1 - pulse) * 0.7})`;
        ctx.lineWidth = g.mode === "alert" ? 3 : 2;
        ctx.beginPath();
        ctx.arc(g.x, g.y, GUARD_RADIUS + 6 + pulse * 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(g.x, g.y);

      // Ground shadow
      ctx.fillStyle = "rgba(0,0,0,0.42)";
      ctx.beginPath();
      ctx.arc(3, 5, GUARD_RADIUS, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(g.angle);

      const swing = Math.sin(g.stride) * 3;
      const accent =
        g.mode === "alert" ? "#ef4444" : g.suspicion >= 0.25 ? "#f59e0b" : "#94a3b8";

      // Tactical torso
      ctx.fillStyle = "#27303d";
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 11, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Arms + flashlight
      ctx.fillStyle = "#334155";
      ctx.beginPath();
      ctx.arc(5 + swing * 0.5, -10.5, 4.2, 0, Math.PI * 2);
      ctx.arc(7, 9.5, 4.2, 0, Math.PI * 2);
      ctx.fill();

      // Flashlight tube
      ctx.fillStyle = "#111827";
      ctx.fillRect(8, 6.5, 9, 5);
      ctx.fillStyle = g.mode === "alert" ? "#fca5a5" : "#fef08a";
      ctx.fillRect(16, 7, 2.5, 4);

      // Cap / Helmet
      ctx.fillStyle = g.mode === "alert" ? "#7f1d1d" : "#1e293b";
      ctx.beginPath();
      ctx.arc(1, 0, 8.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.fillRect(5, -4.5, 5.5, 9);

      ctx.restore();

      // Overhead suspicion ring & visible warning indicator (? / ! + callout pill)
      if (g.suspicion > 0.08 || g.mode === "alert") {
        const isAlert = g.mode === "alert";
        const col = isAlert ? "#ef4444" : "#f59e0b";
        const badgeY = g.y - 28;
        ctx.save();
        ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
        ctx.beginPath();
        ctx.arc(g.x, badgeY, 11, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = col;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(g.x, badgeY, 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(g.suspicion, isAlert ? 1 : 0));
        ctx.stroke();

        ctx.font = "900 13px system-ui, sans-serif";
        ctx.fillStyle = col;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(isAlert ? "!" : "?", g.x, badgeY + 0.5);

        // High-visibility text warning pill above badge
        const text = isAlert ? "DETECTED!" : "WARNING";
        const pillW = isAlert ? 66 : 58;
        ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.2;
        ctx.fillRect(g.x - pillW / 2, badgeY - 28, pillW, 14);
        ctx.strokeRect(g.x - pillW / 2, badgeY - 28, pillW, 14);
        ctx.font = "800 8.5px ui-monospace, Consolas, monospace";
        ctx.fillStyle = isAlert ? "#fca5a5" : "#fde68a";
        ctx.fillText(text, g.x, badgeY - 20.5);
        ctx.restore();
      }
    }
  }

  function drawCameras() {
    for (const cam of state.cameras) {
      // Expanding red warning ring around camera when it detects movement
      if (cam.suspicion >= 0.15) {
        const pulse = (state.time * 2.5) % 1;
        ctx.save();
        ctx.strokeStyle = `rgba(239, 68, 68, ${(1 - pulse) * 0.78})`;
        ctx.lineWidth = cam.suspicion >= 0.6 ? 2.8 : 2;
        ctx.beginPath();
        ctx.arc(cam.x, cam.y, 12 + pulse * 24, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(cam.x, cam.y);
      ctx.rotate(cam.angle);

      // Mount base
      ctx.fillStyle = "#1e293b";
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();

      // Camera housing
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(-3, -5, 16, 10);
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(10, -4, 4, 8);

      // Blinking status LED
      const ledColor =
        cam.suspicion >= 0.7
          ? "#ef4444"
          : cam.suspicion >= 0.2
          ? "#f59e0b"
          : Math.sin(state.time * 5 + cam.phase) > 0
          ? "#ef4444"
          : "#450a0a";
      ctx.fillStyle = ledColor;
      ctx.beginPath();
      ctx.arc(4, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Overhead camera warning indicator (? / ! + callout)
      if (cam.suspicion > 0.08) {
        const isAlert = cam.suspicion >= 0.65;
        const col = isAlert ? "#ef4444" : "#f87171";
        const badgeY = cam.y - 22;
        ctx.save();
        ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
        ctx.beginPath();
        ctx.arc(cam.x, badgeY, 9.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = col;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(cam.x, badgeY, 9.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * cam.suspicion);
        ctx.stroke();

        ctx.font = "900 11px system-ui, sans-serif";
        ctx.fillStyle = col;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(isAlert ? "!" : "?", cam.x, badgeY + 0.5);

        const text = isAlert ? "CAM ALERT!" : "TRACKING";
        const pillW = isAlert ? 68 : 58;
        ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.2;
        ctx.fillRect(cam.x - pillW / 2, badgeY - 25, pillW, 13);
        ctx.strokeRect(cam.x - pillW / 2, badgeY - 25, pillW, 13);
        ctx.font = "800 8px ui-monospace, Consolas, monospace";
        ctx.fillStyle = "#fecaca";
        ctx.fillText(text, cam.x, badgeY - 18);
        ctx.restore();
      }
    }
  }

  function drawAtmosphereOverlay() {
    // Soft edge vignette for focused stealth readability
    const vig = ctx.createRadialGradient(
      VIEW_W / 2,
      VIEW_H / 2,
      VIEW_H * 0.36,
      VIEW_W / 2,
      VIEW_H / 2,
      VIEW_W * 0.62
    );
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(4, 7, 12, 0.46)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Warning border when spotted (amber) or detected/alarm active (red)
    if (state.phase === "playing") {
      if (state.alertState === "alert" || state.alarmActive || (state.player && state.player.hurtFlash > 0.1)) {
        const hurtBoost = state.player ? state.player.hurtFlash * 0.25 : 0;
        const pulse = 0.24 + 0.16 * Math.sin(state.time * 10) + hurtBoost;
        ctx.save();
        ctx.strokeStyle = `rgba(239, 68, 68, ${Math.min(0.8, pulse)})`;
        ctx.lineWidth = 16;
        ctx.strokeRect(0, 0, VIEW_W, VIEW_H);

        if (state.alarmActive) {
          ctx.fillStyle = `rgba(127, 29, 29, ${0.7 + 0.25 * Math.sin(state.time * 10)})`;
          ctx.strokeStyle = "#fca5a5";
          ctx.lineWidth = 1.5;
          ctx.fillRect(VIEW_W / 2 - 96, 12, 192, 22);
          ctx.strokeRect(VIEW_W / 2 - 96, 12, 192, 22);
          ctx.font = "800 10.5px ui-monospace, Consolas, monospace";
          ctx.fillStyle = "#fee2e2";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(`ALARM ACTIVE • ${Math.ceil(state.alarmTimer)}s`, VIEW_W / 2, 23);
        } else if (state.finalSequenceActive) {
          ctx.fillStyle = "rgba(120, 53, 15, 0.84)";
          ctx.strokeStyle = "#fde68a";
          ctx.lineWidth = 1.4;
          ctx.fillRect(VIEW_W / 2 - 118, 12, 236, 22);
          ctx.strokeRect(VIEW_W / 2 - 118, 12, 236, 22);
          ctx.font = "800 10px ui-monospace, Consolas, monospace";
          ctx.fillStyle = "#fef08a";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("FINAL DELIVERY: REACH BAY-D!", VIEW_W / 2, 23);
        }
        ctx.restore();
      } else if (state.alertState === "caution") {
        const pulse = 0.14 + 0.08 * Math.sin(state.time * 6);
        ctx.save();
        ctx.strokeStyle = `rgba(245, 158, 11, ${pulse})`;
        ctx.lineWidth = 10;
        ctx.strokeRect(0, 0, VIEW_W, VIEW_H);
        ctx.restore();
      }
    }
  }

  // ========================================================================
  // Fixed-capped Game Loop
  // ========================================================================
  let lastFrameTime = performance.now();

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
    lastFrameTime = now;

    update(dt);
    render();

    requestAnimationFrame(frame);
  }

  // Initialize entities & level UI so the warehouse is live right behind the Start overlay
  updateLevelUI();
  resetEntities();
  requestAnimationFrame(frame);
})();
