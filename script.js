'use strict';

(() => {
  const GameState = Object.freeze({
    BOOT: 'BOOT',
    READY: 'READY',
    RUNNING: 'RUNNING',
    PAUSED: 'PAUSED',
    WARD_CLEARED: 'WARD_CLEARED',
    GAME_OVER: 'GAME_OVER',
  });

  const MenuView = Object.freeze({
    HOME: 'HOME',
    LEVELS: 'LEVELS',
    SETTINGS: 'SETTINGS',
    PAUSE: 'PAUSE',
    RESULT: 'RESULT',
  });

  const CONFIG = Object.freeze({
    LOGICAL_WIDTH: 960,
    LOGICAL_HEIGHT: 540,
    MAX_DELTA_SECONDS: 0.05,
    GRID_SIZE: 40,
    WARD_PADDING: 16,
    PLAYER_RADIUS: 14,
    PLAYER_SPEED: 265,
    PLAYER_ACCEL: 2100,
    PLAYER_FRICTION: 15,
    INTERACT_RADIUS: 76,
    CLICK_INTERACT_RADIUS: 125,
    PARABOLIC_DEFAULT_APERTURE: 32,
    PARABOLIC_DEFAULT_FOCAL: 130,
    SUNLIGHT_OFFSETS: Object.freeze([-6, 0, 6]),
    MAX_BEAM_BOUNCES: 10,
  });

  const INTENSITY_PRESETS = Object.freeze({
    low: { emberCount: 55, aetherCount: 18, rayCount: 5, glowAlpha: 0.7 },
    medium: { emberCount: 110, aetherCount: 34, rayCount: 8, glowAlpha: 0.95 },
    high: { emberCount: 175, aetherCount: 52, rayCount: 11, glowAlpha: 1.2 },
  });

  const BEAM_COLORS = Object.freeze({
    solar: {
      core: '#fffbe6',
      mid: '#ffd166',
      outer: 'rgba(255, 162, 42, 0.5)',
      haze: 'rgba(255, 196, 64, 0.16)',
      spark: '#ffe484',
      label: 'SOLAR',
    },
    aether: {
      core: '#e6fbff',
      mid: '#38bdf8',
      outer: 'rgba(37, 99, 235, 0.48)',
      haze: 'rgba(56, 189, 248, 0.14)',
      spark: '#7be3ff',
      label: 'AETHER',
    },
  });

  /**
   * Blueprints for the 5 playable steampunk foundry halls.
   * Each hall contains solid iron walls/pillars, walkable platforms/catwalks,
   * glowing furnaces (beam emitters), rotatable catoptric mirrors, steam valves,
   * blast shutters, optical receptors, and a ward exit gate.
   */
  const WARD_BLUEPRINTS = [
    {
      ward: 1,
      name: 'Ember Hearth',
      parTime: 45,
      parActions: 8,
      rewardBadge: 'Solar Apprentice Crest',
      rewardDetail: 'First Prism Mastery',
      tutorial: true,
      subtitle: 'Calm tutorial hall: learn mirror movement, sunlight reflection, and solar receiver activation.',
      spawn: { x: 145, y: 390 },
      platforms: [
        { x: 55, y: 75, w: 485, h: 120, label: 'STEP 1 · MIRROR CATWALK' },
        { x: 245, y: 330, w: 355, h: 120, label: 'STEP 2 · REFLECTOR TRACK' },
        { x: 700, y: 95, w: 205, h: 355, label: 'STEP 3 · SOLAR RECEIVER' },
      ],
      walls: [
        { x: 260, y: 222, w: 120, h: 38, style: 'boiler' },
      ],
      slagCrusts: [],
      shutters: [],
      valves: [
        { id: 'sw_m1', x: 375, y: 162, radius: 19, targetMirrors: ['m1'], active: false, color: 'solar' },
      ],
      furnaces: [
        { id: 'f1', x: 110, y: 135, dirX: 1, dirY: 0, type: 'solar', radius: 24 },
      ],
      mirrors: [
        { id: 'm1', x: 470, y: 135, angleIndex: 0, radius: 18 }, // 1 switch activation -> 1 (\) -> South
      ],
      parabolics: [
        {
          id: 'p1',
          x: 365,
          y: 390,
          angleIndex: 14, // 315 deg (North-East); slide onto (470, 390) to reflect East
          aperture: 32,
          focalLength: 130,
          radius: 24,
          rail: { x1: 325, y1: 390, x2: 545, y2: 390 },
          targetAlign: { x: 470, y: 390 },
        },
      ],
      receptors: [
        { id: 'r1', x: 805, y: 390, type: 'solar', radius: 22, powered: false },
      ],
      gate: { x: 805, y: 160, radius: 24 },
    },
    {
      ward: 2,
      name: 'Reflector Workshop',
      timeLimit: 180,
      parTime: 75,
      parActions: 12,
      rewardBadge: 'Catoptric Artificer Seal',
      rewardDetail: 'Coupled Array Harmonized',
      subtitle: 'Coordinate coupled 45° mirror switches, melt the slag crust, and power both Solar Receivers.',
      spawn: { x: 480, y: 270 },
      platforms: [
        { x: 50, y: 55, w: 860, h: 105, label: 'UPPER BENCH' },
        { x: 185, y: 215, w: 590, h: 110, label: 'CENTRAL ASSEMBLY FLOOR' },
        { x: 50, y: 380, w: 860, h: 105, label: 'LOWER RECEIVER BAY' },
      ],
      walls: [
        { x: 140, y: 165, w: 36, h: 160, style: 'pillar' },
        { x: 495, y: 196, w: 68, h: 36, style: 'boiler' },
      ],
      slagCrusts: [
        { id: 'slag1', x: 205, y: 332, w: 68, h: 40, meltable: false },
        { id: 'slag2', x: 604, y: 168, w: 32, h: 42, meltable: true },
      ],
      shutters: [
        { id: 's1', x: 400, y: 340, w: 80, h: 22, open: false },
      ],
      valves: [
        { id: 'v1', x: 230, y: 270, radius: 20, targetShutter: 's1', active: false, color: 'solar' },
        { id: 'sw_a', x: 235, y: 138, radius: 19, targetMirrors: ['m1', 'm2'], active: false, color: 'solar' },
        { id: 'sw_m3', x: 565, y: 300, radius: 19, targetMirrors: ['m3'], active: false, color: 'solar' },
        { id: 'sw_m4', x: 685, y: 138, radius: 19, targetMirrors: ['m4'], active: false, color: 'solar' },
      ],
      furnaces: [
        { id: 'f1', x: 100, y: 105, dirX: 1, dirY: 0, type: 'solar', radius: 24 },
        { id: 'f2', x: 100, y: 435, dirX: 1, dirY: 0, type: 'solar', radius: 24 },
      ],
      mirrors: [
        { id: 'm1', x: 320, y: 105, angleIndex: 3, radius: 18 }, // 2x +45 deg via sw_a -> 1 (\) -> South
        { id: 'm2', x: 320, y: 270, angleIndex: 3, radius: 18 }, // 2x +45 deg via sw_a -> 1 (\) -> East
        { id: 'm3', x: 620, y: 270, angleIndex: 2, radius: 18 }, // 1x +45 deg via sw_m3 -> 3 (/) -> North
        { id: 'm4', x: 620, y: 105, angleIndex: 2, radius: 18 }, // 1x +45 deg via sw_m4 -> 3 (/) -> East
      ],
      parabolics: [
        {
          id: 'p1',
          x: 340,
          y: 385,
          angleIndex: 8, // Free-moving; position at (440, 435) & aim 10 (225 deg) -> North
          aperture: 32,
          focalLength: 130,
          radius: 24,
          rail: null,
        },
      ],
      receptors: [
        { id: 'r1', x: 835, y: 105, type: 'solar', radius: 22, powered: false },
        { id: 'r2', x: 440, y: 185, type: 'solar', radius: 22, powered: false },
      ],
      gate: { x: 835, y: 435, radius: 24 },
    },
    {
      ward: 3,
      name: 'Molten Chamber',
      timeLimit: 210,
      parTime: 105,
      parActions: 16,
      rewardBadge: 'Slag-Melter Medallion',
      rewardDetail: 'Twin Dish Convergence',
      subtitle: 'Route dual sunbeams across 5 mirrors, burn through cooling slag crusts, and align both parabolic dishes.',
      spawn: { x: 480, y: 278 },
      platforms: [
        { x: 45, y: 55, w: 870, h: 100, label: 'UPPER SLAG BRIDGE' },
        { x: 140, y: 205, w: 680, h: 120, label: 'MOLTEN SMELTER CORE' },
        { x: 45, y: 375, w: 870, h: 110, label: 'CRUCIBLE BASIN' },
      ],
      walls: [
        { x: 140, y: 220, w: 36, h: 110, style: 'pillar' },
        { x: 790, y: 158, w: 36, h: 150, style: 'boiler' },
      ],
      slagCrusts: [
        { id: 'slag_h1', x: 165, y: 162, w: 76, h: 38, meltable: false },
        { id: 'slag_h2', x: 745, y: 332, w: 76, h: 38, meltable: false },
        { id: 'slag_m1', x: 284, y: 162, w: 32, h: 38, meltable: true },
        { id: 'slag_m2', x: 399, y: 158, w: 32, h: 40, meltable: true },
      ],
      shutters: [
        { id: 's1', x: 540, y: 340, w: 80, h: 22, open: false },
        { id: 's2', x: 642, y: 162, w: 76, h: 22, open: false },
      ],
      valves: [
        { id: 'v1', x: 485, y: 228, radius: 18, targetShutter: 's1', active: false, color: 'solar' },
        { id: 'v2', x: 755, y: 265, radius: 18, targetShutter: 's2', active: false, color: 'solar' },
        { id: 'sw_12', x: 225, y: 130, radius: 19, targetMirrors: ['m1', 'm2'], active: false, color: 'solar' },
        { id: 'sw_m3', x: 525, y: 298, radius: 19, targetMirrors: ['m3'], active: false, color: 'solar' },
        { id: 'sw_45', x: 535, y: 130, radius: 19, targetMirrors: ['m4', 'm5'], active: false, color: 'solar' },
      ],
      furnaces: [
        { id: 'f1', x: 95, y: 100, dirX: 1, dirY: 0, type: 'solar', radius: 24 },
        { id: 'f2', x: 95, y: 435, dirX: 1, dirY: 0, type: 'solar', radius: 24 },
      ],
      mirrors: [
        { id: 'm1', x: 300, y: 100, angleIndex: 0, radius: 18 }, // 1x +45 deg via sw_12 -> 1 (\) -> South
        { id: 'm2', x: 300, y: 265, angleIndex: 0, radius: 18 }, // 1x +45 deg via sw_12 -> 1 (\) -> East
        { id: 'm3', x: 580, y: 265, angleIndex: 0, radius: 18 }, // 1x +45 deg via sw_m3 -> 1 (\) -> South
        { id: 'm4', x: 415, y: 100, angleIndex: 2, radius: 18 }, // 1x +45 deg via sw_45 -> 3 (/) -> East
        { id: 'm5', x: 680, y: 100, angleIndex: 0, radius: 18 }, // 1x +45 deg via sw_45 -> 1 (\) -> South
      ],
      parabolics: [
        {
          id: 'p1',
          x: 665,
          y: 435,
          angleIndex: 12, // Rail dish; slide to (580, 435) & aim 14 (315 deg) -> East
          aperture: 32,
          focalLength: 135,
          radius: 24,
          rail: { x1: 495, y1: 435, x2: 685, y2: 435 },
        },
        {
          id: 'p2',
          x: 330,
          y: 395,
          angleIndex: 8, // Free-moving long-focus dish; move to (415, 435) & aim 10 (225 deg) -> North
          aperture: 32,
          focalLength: 220,
          radius: 24,
          rail: null,
        },
      ],
      receptors: [
        { id: 'r1', x: 855, y: 435, type: 'solar', radius: 22, powered: false },
        { id: 'r2', x: 680, y: 265, type: 'solar', radius: 22, powered: false },
      ],
      gate: { x: 855, y: 100, radius: 24 },
    },
    {
      ward: 4,
      name: 'Furnace Labyrinth',
      timeLimit: 240,
      parTime: 135,
      parActions: 24,
      rewardBadge: 'Labyrinth Tactician Key',
      rewardDetail: 'Piston Timing Mastered',
      subtitle: 'Outmaneuver oscillating pistons, align coupled 45° switches & both dishes to power all 3 vault seals.',
      spawn: { x: 105, y: 318 },
      platforms: [
        { x: 40, y: 40, w: 880, h: 110, label: 'NORTH LABYRINTH GALLERY' },
        { x: 130, y: 190, w: 700, h: 145, label: 'PISTON CONDUIT CORE' },
        { x: 40, y: 380, w: 880, h: 120, label: 'LOWER CRUCIBLE VAULT' },
      ],
      walls: [
        { x: 112, y: 152, w: 34, h: 120, style: 'pillar' },
        { x: 380, y: 118, w: 80, h: 32, style: 'boiler' },
        { x: 698, y: 132, w: 38, h: 72, style: 'boiler' },
        { x: 825, y: 118, w: 95, h: 28, style: 'boiler' },
        { x: 825, y: 392, w: 95, h: 28, style: 'boiler' },
        { x: 360, y: 342, w: 26, h: 68, style: 'pillar' },
        { x: 386, y: 326, w: 72, h: 22, style: 'boiler' },
        { x: 386, y: 404, w: 72, h: 22, style: 'boiler' },
      ],
      slagCrusts: [
        { id: 'slag_m1', x: 304, y: 132, w: 32, h: 36, meltable: true },
        { id: 'slag_h1', x: 752, y: 124, w: 46, h: 34, meltable: false },
        { id: 'slag_h2', x: 560, y: 342, w: 72, h: 24, meltable: false },
      ],
      movingObstacles: [
        { id: 'mob1', x1: 235, y1: 196, x2: 335, y2: 196, w: 54, h: 28, speed: 0.9, phase: 0 },
        { id: 'mob2', x1: 505, y1: 455, x2: 505, y2: 358, w: 28, h: 54, speed: 0.9, phase: 0.35 },
      ],
      shutters: [
        { id: 's1', x: 535, y: 278, w: 22, h: 54, open: false },
        { id: 's2', x: 158, y: 348, w: 54, h: 22, open: false },
      ],
      valves: [
        { id: 'v1', x: 608, y: 215, radius: 18, targetShutter: 's1', active: false, color: 'solar' },
        { id: 'v2', x: 245, y: 358, radius: 18, targetShutter: 's2', active: false, color: 'solar' },
        { id: 'sw_a', x: 245, y: 130, radius: 19, targetMirrors: ['m1', 'm4'], active: false, color: 'solar' },
        { id: 'sw_b', x: 248, y: 280, radius: 19, targetMirrors: ['m2', 'm5'], active: false, color: 'solar' },
        { id: 'sw_c', x: 605, y: 120, radius: 19, targetMirrors: ['m3', 'm6'], active: false, color: 'solar' },
        { id: 'sw_d', x: 842, y: 305, radius: 19, targetMirrors: ['m7', 'm8'], active: false, color: 'aether' },
      ],
      furnaces: [
        { id: 'f1', x: 75, y: 85, dirX: 1, dirY: 0, type: 'solar', radius: 24 },
        { id: 'f2', x: 75, y: 455, dirX: 1, dirY: 0, type: 'solar', radius: 24 },
        { id: 'f3', x: 885, y: 240, dirX: -1, dirY: 0, type: 'aether', radius: 24 },
      ],
      mirrors: [
        { id: 'm1', x: 320, y: 85, angleIndex: 2, radius: 18 },  // sw_a: -1 (+3) -> 1 (\) -> South
        { id: 'm2', x: 320, y: 305, angleIndex: 3, radius: 18 }, // sw_b: +2 -> 1 (\) -> East
        { id: 'm3', x: 660, y: 305, angleIndex: 0, radius: 18 }, // sw_c: +1 -> 1 (\) -> South
        { id: 'm4', x: 185, y: 455, angleIndex: 0, radius: 18 }, // sw_a: -1 (+3) -> 3 (/) -> North
        { id: 'm5', x: 185, y: 240, angleIndex: 1, radius: 18 }, // sw_b: +2 -> 3 (/) -> East
        { id: 'm6', x: 500, y: 85, angleIndex: 2, radius: 18 },  // sw_c: +1 -> 3 (/) -> East
        { id: 'm7', x: 775, y: 240, angleIndex: 1, radius: 18 }, // sw_d: +2 -> 3 (/) -> South
        { id: 'm8', x: 775, y: 375, angleIndex: 1, radius: 18 }, // sw_d: +2 -> 3 (/) -> West
      ],
      parabolics: [
        {
          id: 'p1',
          x: 735,
          y: 455,
          angleIndex: 12, // Rail dish; slide to (660, 455) & aim 14 (315 deg) -> East into r1
          aperture: 32,
          focalLength: 165,
          radius: 24,
          rail: { x1: 540, y1: 455, x2: 750, y2: 455 },
        },
        {
          id: 'p2',
          x: 560,
          y: 195,
          angleIndex: 6, // Free-moving dish; place at (500, 240) & aim 10 (225 deg) -> North to m6
          aperture: 32,
          focalLength: 260,
          radius: 24,
          rail: null,
        },
      ],
      receptors: [
        { id: 'r1', x: 885, y: 455, type: 'solar', radius: 22, powered: false },
        { id: 'r2', x: 885, y: 85, type: 'solar', radius: 22, powered: false },
        { id: 'r3', x: 415, y: 375, type: 'aether', radius: 22, powered: false },
      ],
      gate: { x: 420, y: 188, radius: 24 },
    },
    {
      ward: 5,
      name: 'Crucible Core',
      timeLimit: 300,
      parTime: 180,
      parActions: 34,
      rewardBadge: 'Grand Crucible Crown',
      rewardDetail: 'Supreme Catoptric Steward',
      ambientCore: true,
      subtitle: 'Master the Crucible Core: harmonize 4 furnaces, 10 mirrors, active slag hazards & 4 vault receivers.',
      spawn: { x: 145, y: 395 },
      platforms: [
        { x: 35, y: 36, w: 890, h: 120, label: 'UPPER HEARTH RING' },
        { x: 145, y: 176, w: 670, h: 186, label: 'CRUCIBLE CORE REACTOR' },
        { x: 35, y: 382, w: 890, h: 122, label: 'LOWER SLAG BASIN' },
      ],
      walls: [
        { x: 825, y: 128, w: 92, h: 24, style: 'boiler' },
        { x: 825, y: 406, w: 92, h: 24, style: 'boiler' },
        { x: 42, y: 406, w: 92, h: 24, style: 'boiler' },
        { x: 42, y: 128, w: 92, h: 24, style: 'boiler' },
        { x: 375, y: 210, w: 34, h: 98, style: 'pillar' },
        { x: 525, y: 192, w: 28, h: 66, style: 'boiler' },
      ],
      slagCrusts: [
        { id: 'slag_m1', x: 199, y: 318, w: 32, h: 36, meltable: true, activeSlag: true },
        { id: 'slag_m2', x: 378, y: 127, w: 34, h: 36, meltable: true, activeSlag: true },
        { id: 'slag_m3', x: 639, y: 185, w: 32, h: 36, meltable: true, activeSlag: true },
        { id: 'slag_h1', x: 750, y: 188, w: 68, h: 30, meltable: false },
        { id: 'slag_h2', x: 138, y: 204, w: 46, h: 32, meltable: false },
      ],
      movingObstacles: [
        { id: 'mob1', x1: 600, y1: 436, x2: 600, y2: 376, w: 28, h: 54, speed: 0.95, phase: 0, style: 'slag' },
        { id: 'mob2', x1: 262, y1: 290, x2: 325, y2: 290, w: 54, h: 28, speed: 0.95, phase: 0.35, style: 'slag' },
      ],
      shutters: [
        { id: 's1', x: 410, y: 368, w: 22, h: 54, open: false },
        { id: 's2', x: 248, y: 435, w: 22, h: 54, open: false },
        { id: 's3', x: 250, y: 68, w: 22, h: 54, open: false },
      ],
      valves: [
        { id: 'v1', x: 420, y: 326, radius: 18, targetShutter: 's1', active: false, color: 'solar' },
        { id: 'v2', x: 258, y: 355, radius: 18, targetShutter: 's2', active: false, color: 'solar' },
        { id: 'v3', x: 260, y: 146, radius: 18, targetShutter: 's3', active: false, color: 'aether' },
        { id: 'sw_west', x: 142, y: 316, radius: 19, targetMirrors: ['m1', 'm4'], active: false, color: 'solar' },
        { id: 'sw_core1', x: 420, y: 442, radius: 19, targetMirrors: ['m2', 'm6', 'm9'], active: false, color: 'aether' },
        { id: 'sw_north', x: 538, y: 142, radius: 19, targetMirrors: ['m5', 'm8'], active: false, color: 'solar' },
        { id: 'sw_east', x: 778, y: 382, radius: 19, targetMirrors: ['m3', 'm7'], active: false, color: 'solar' },
      ],
      furnaces: [
        { id: 'f1', x: 70, y: 270, dirX: 1, dirY: 0, type: 'solar', radius: 24 },
        { id: 'f2', x: 480, y: 46, dirX: 0, dirY: 1, type: 'solar', radius: 24 },
        { id: 'f3', x: 480, y: 492, dirX: 0, dirY: -1, type: 'solar', radius: 24 },
        { id: 'f4', x: 890, y: 270, dirX: -1, dirY: 0, type: 'aether', radius: 24 },
      ],
      mirrors: [
        { id: 'm1', x: 215, y: 270, angleIndex: 2, radius: 18 }, // sw_west: -1 (+3) -> 1 (\) -> South
        { id: 'm2', x: 215, y: 395, angleIndex: 3, radius: 18 }, // sw_core1: +2 -> 1 (\) -> East
        { id: 'm3', x: 725, y: 462, angleIndex: 0, radius: 18 }, // sw_east: +1 -> 1 (\) -> East
        { id: 'm4', x: 480, y: 145, angleIndex: 0, radius: 18 }, // sw_west: -1 (+3) -> 3 (/) -> West
        { id: 'm5', x: 325, y: 145, angleIndex: 2, radius: 18 }, // sw_north: +1 -> 3 (/) -> South
        { id: 'm6', x: 325, y: 462, angleIndex: 1, radius: 18 }, // sw_core1: +2 -> 3 (/) -> West
        { id: 'm7', x: 655, y: 338, angleIndex: 2, radius: 18 }, // sw_east: +1 -> 3 (/) -> North
        { id: 'm8', x: 655, y: 95, angleIndex: 2, radius: 18 },  // sw_north: +1 -> 3 (/) -> East
        { id: 'm9', x: 575, y: 270, angleIndex: 3, radius: 18 }, // sw_core1: +2 -> 1 (\) -> North
        { id: 'm10', x: 575, y: 95, angleIndex: 3, radius: 18 }, // Manual mirror [E]/[Q]: +2 -> 1 (\) -> West
      ],
      parabolics: [
        {
          id: 'p1',
          x: 780,
          y: 395,
          angleIndex: 12, // Rail dish; slide to (725, 395) & aim 6 (135 deg) -> South to m3
          aperture: 32,
          focalLength: 175,
          radius: 24,
          rail: { x1: 635, y1: 395, x2: 790, y2: 395 },
        },
        {
          id: 'p2',
          x: 635,
          y: 326,
          angleIndex: 8, // Free-moving dish; move to (480, 338) & aim 2 (45 deg) -> East to m7
          aperture: 32,
          focalLength: 320,
          radius: 24,
          rail: null,
        },
      ],
      receptors: [
        { id: 'r1', x: 885, y: 95, type: 'solar', radius: 22, powered: false },
        { id: 'r2', x: 885, y: 462, type: 'solar', radius: 22, powered: false },
        { id: 'r3', x: 105, y: 462, type: 'solar', radius: 22, powered: false },
        { id: 'r4', x: 105, y: 95, type: 'aether', radius: 22, powered: false },
      ],
      gate: { x: 480, y: 270, radius: 26 },
    },
  ];

  /**
   * Web Audio synthesizer for steampunk brass, steam, and optical feedback.
   */
  /**
   * Web Audio synthesizer for steampunk ambience, furnace roar, switches,
   * mirror/dish movement, slag sizzling, and celebratory ward completion audio.
   */
  class ForgeAudio {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.enabled = true;
      this.ambienceEnabled = true;
      this.masterVolume = 0.85;
      this.ambienceMode = 'menu';
      this.ambienceNodes = null;
      this.noiseBuffer = null;
      this.lastSlideAt = 0;
      this.lastSizzleAt = 0;
    }

    ensureContext() {
      if (!this.enabled) return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (!this.masterGain) {
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(this.enabled ? this.masterVolume : 0.0001, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);
      }
      if (!this.noiseBuffer) {
        const sampleRate = this.ctx.sampleRate;
        const length = Math.floor(sampleRate * 1.5);
        const buffer = this.ctx.createBuffer(1, length, sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i += 1) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buffer;
      }
      if (!this.ambienceNodes) {
        this.startAmbience();
      }
      return this.ctx;
    }

    setEnabled(enabled) {
      this.enabled = Boolean(enabled);
      if (this.masterGain && this.ctx) {
        const target = this.enabled ? Math.max(0.0001, this.masterVolume) : 0.0001;
        this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
      }
      if (this.ambienceNodes && this.ctx) {
        const targetAmb =
          this.enabled && this.ambienceEnabled
            ? this.getAmbienceGainForMode(this.ambienceMode)
            : 0.0001;
        this.ambienceNodes.master.gain.setTargetAtTime(targetAmb, this.ctx.currentTime, 0.18);
      }
    }

    setVolume(level) {
      this.masterVolume = Math.max(0, Math.min(1, Number(level) || 0));
      if (this.masterGain && this.ctx) {
        const target = this.enabled ? Math.max(0.0001, this.masterVolume) : 0.0001;
        this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.05);
      }
    }

    setAmbienceEnabled(enabled) {
      this.ambienceEnabled = Boolean(enabled);
      if (this.ambienceNodes && this.ctx) {
        const targetAmb =
          this.enabled && this.ambienceEnabled
            ? this.getAmbienceGainForMode(this.ambienceMode)
            : 0.0001;
        this.ambienceNodes.master.gain.setTargetAtTime(targetAmb, this.ctx.currentTime, 0.22);
      }
    }

    getAmbienceGainForMode(mode) {
      if (mode === 'playing') return 0.085;
      if (mode === 'paused') return 0.022;
      return 0.042;
    }

    setAmbienceMode(mode) {
      this.ambienceMode = mode;
      if (!this.ctx || !this.ambienceNodes) return;
      const target =
        this.enabled && this.ambienceEnabled ? this.getAmbienceGainForMode(mode) : 0.0001;
      this.ambienceNodes.master.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
    }

    startAmbience() {
      if (!this.ctx || !this.noiseBuffer || !this.masterGain || this.ambienceNodes) return;
      const ctx = this.ctx;
      const now = ctx.currentTime;

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, now);
      master.connect(this.masterGain);

      // Deep foundry bellows drone (54 Hz + 81 Hz fifth)
      const droneFilter = ctx.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.setValueAtTime(145, now);

      const droneGain = ctx.createGain();
      droneGain.gain.setValueAtTime(0.24, now);
      droneFilter.connect(droneGain);
      droneGain.connect(master);

      const oscSub = ctx.createOscillator();
      oscSub.type = 'sine';
      oscSub.frequency.setValueAtTime(54, now);
      oscSub.connect(droneFilter);

      const oscFifth = ctx.createOscillator();
      oscFifth.type = 'triangle';
      oscFifth.frequency.setValueAtTime(81, now);
      const fifthGain = ctx.createGain();
      fifthGain.gain.setValueAtTime(0.35, now);
      oscFifth.connect(fifthGain);
      fifthGain.connect(droneFilter);

      // Continuous filtered furnace roar
      const roarSource = ctx.createBufferSource();
      roarSource.buffer = this.noiseBuffer;
      roarSource.loop = true;

      const roarFilter = ctx.createBiquadFilter();
      roarFilter.type = 'lowpass';
      roarFilter.frequency.setValueAtTime(175, now);
      roarFilter.Q.setValueAtTime(1.4, now);

      const roarGain = ctx.createGain();
      roarGain.gain.setValueAtTime(0.48, now);
      roarSource.connect(roarFilter);
      roarFilter.connect(roarGain);
      roarGain.connect(master);

      // Subtle high hearth crackle & pressurized air shimmer
      const airSource = ctx.createBufferSource();
      airSource.buffer = this.noiseBuffer;
      airSource.loop = true;

      const airFilter = ctx.createBiquadFilter();
      airFilter.type = 'bandpass';
      airFilter.frequency.setValueAtTime(1750, now);
      airFilter.Q.setValueAtTime(2.6, now);

      const airGain = ctx.createGain();
      airGain.gain.setValueAtTime(0.11, now);
      airSource.connect(airFilter);
      airFilter.connect(airGain);
      airGain.connect(master);

      // Slow LFO modulating furnace draft warmth
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.22, now);
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.setValueAtTime(55, now);
      lfo.connect(lfoDepth);
      lfoDepth.connect(roarFilter.frequency);

      oscSub.start(now);
      oscFifth.start(now);
      roarSource.start(now);
      airSource.start(now);
      lfo.start(now);

      this.ambienceNodes = { master, oscSub, oscFifth, roarSource, airSource, lfo };
      master.gain.setTargetAtTime(
        this.enabled ? this.getAmbienceGainForMode(this.ambienceMode) : 0.0001,
        now,
        0.35
      );
    }

    playChime(freq = 440, duration = 0.09, gainPeak = 0.05, type = 'triangle', endFreq = null) {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq || freq * 1.18, now + duration);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.masterGain || ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playNoiseBurst(freq = 900, q = 1.6, filterType = 'bandpass', duration = 0.14, gainPeak = 0.045, endFreq = null) {
      const ctx = this.ensureContext();
      if (!ctx || !this.noiseBuffer) return;

      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(freq, now);
      if (endFreq) {
        filter.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
      }
      filter.Q.setValueAtTime(q, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain || ctx.destination);
      src.start(now);
      src.stop(now + duration + 0.02);
    }

    playFurnaceIgnite() {
      this.playNoiseBurst(160, 1.1, 'lowpass', 0.36, 0.075, 420);
      this.playChime(145, 0.28, 0.055, 'sawtooth', 195);
      this.playChime(290, 0.24, 0.032, 'triangle', 435);
    }

    playMirrorTurn(angleIndex, direction = 1) {
      const base = 420 + angleIndex * 48 + (direction > 0 ? 30 : -20);
      this.playNoiseBurst(1900, 3.2, 'bandpass', 0.045, 0.024, 1200);
      this.playChime(base, 0.085, 0.05, 'triangle');
      this.playChime(base * 1.5, 0.055, 0.025, 'sine');
    }

    playParabolicTurn(angleIndex, direction = 1) {
      const base = 240 + (angleIndex % 8) * 26 + (direction > 0 ? 18 : -14);
      this.playNoiseBurst(520, 1.8, 'bandpass', 0.11, 0.038, 340);
      this.playChime(base, 0.12, 0.052, 'triangle', base * (direction > 0 ? 1.14 : 0.9));
      this.playChime(base * 2, 0.09, 0.024, 'sine');
    }

    playDishGrab() {
      this.playNoiseBurst(1100, 2.5, 'bandpass', 0.05, 0.03, 700);
      this.playChime(320, 0.06, 0.038, 'triangle', 390);
    }

    playDishSlide() {
      const nowMs = performance.now();
      if (nowMs - this.lastSlideAt < 115) return;
      this.lastSlideAt = nowMs;
      this.playNoiseBurst(440, 2.2, 'bandpass', 0.075, 0.022, 580);
      this.playChime(210, 0.045, 0.014, 'triangle', 230);
    }

    playMirrorSwitch(rotatedCount = 1, direction = 1) {
      const shift = direction > 0 ? 1 : -1;
      this.playNoiseBurst(1450, 2.1, 'bandpass', 0.09, 0.04, 880);
      this.playChime(260, 0.07, 0.048, 'sawtooth', 260 + shift * 55);
      for (let i = 0; i < Math.min(3, rotatedCount); i += 1) {
        const delayMs = 35 + i * 38;
        window.setTimeout(() => {
          this.playChime(520 + i * 95 + shift * 25, 0.09, 0.038, 'triangle');
        }, delayMs);
      }
    }

    playSwitchToggle(isOpen) {
      this.playNoiseBurst(isOpen ? 1600 : 1100, 1.8, 'bandpass', 0.16, 0.05, isOpen ? 750 : 480);
      if (isOpen) {
        this.playChime(260, 0.11, 0.052, 'sawtooth', 390);
        this.playChime(560, 0.16, 0.048, 'triangle', 680);
      } else {
        this.playChime(420, 0.11, 0.048, 'triangle', 290);
        this.playChime(220, 0.14, 0.045, 'sawtooth', 165);
      }
    }

    playSlagSizzle() {
      const nowMs = performance.now();
      if (nowMs - this.lastSizzleAt < 460) return;
      this.lastSizzleAt = nowMs;
      this.playNoiseBurst(2400, 2.2, 'bandpass', 0.18, 0.024, 1500);
    }

    playSlagMelted() {
      this.playNoiseBurst(950, 1.4, 'bandpass', 0.26, 0.06, 360);
      this.playChime(320, 0.16, 0.055, 'sawtooth', 480);
      this.playChime(640, 0.24, 0.05, 'triangle', 880);
    }

    playSealCharged() {
      this.playChime(523.25, 0.14, 0.055, 'triangle');
      this.playChime(659.25, 0.18, 0.05, 'sine');
    }

    playGateUnsealed() {
      this.playNoiseBurst(1200, 1.5, 'bandpass', 0.22, 0.04, 2200);
      this.playChime(523.25, 0.18, 0.058, 'triangle');
      this.playChime(659.25, 0.22, 0.055, 'triangle');
      this.playChime(783.99, 0.28, 0.06, 'sine');
    }

    playLevelComplete(wardNumber = 1) {
      const notes = wardNumber >= 5
        ? [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51]
        : [523.25, 659.25, 783.99, 987.77, 1046.5];
      this.playNoiseBurst(1400, 1.3, 'bandpass', 0.34, 0.055, 620);
      this.playChime(130.81, 0.55, 0.055, 'triangle', 130.81);
      this.playChime(196.0, 0.55, 0.045, 'sine', 196.0);
      notes.forEach((freq, idx) => {
        window.setTimeout(() => {
          this.playChime(freq, 0.26, 0.058, 'triangle', freq);
          this.playChime(freq * 1.5, 0.18, 0.024, 'sine', freq * 1.5);
        }, idx * 85);
      });
    }

    playDenied() {
      this.playChime(190, 0.08, 0.04, 'square', 165);
    }

    playOverloadWarning() {
      this.playChime(680, 0.09, 0.042, 'sawtooth', 520);
    }

    playGameOver() {
      this.playNoiseBurst(750, 1.2, 'lowpass', 0.48, 0.075, 160);
      [340, 260, 185, 115].forEach((freq, idx) => {
        window.setTimeout(() => {
          this.playChime(freq, 0.24, 0.058, 'sawtooth', freq * 0.78);
        }, idx * 95);
      });
    }
  }

  /**
   * Colourful Steampunk Foundry background:
   * - Brushed dark steel plates & riveted brass/copper pipework
   * - Interlocking rotating brass, copper, and gunmetal gears
   * - Glowing red/orange molten crucible hearth + sapphire/cyan aether-arc coils
   * - Volumetric warm & cool refracted light beams, steam plumes, and dual-hue particles
   */
  class SteampunkFoundryBackground {
    constructor() {
      this.embers = [];
      this.aetherMotes = [];
      this.sparks = [];
      this.steamPuffs = [];
      this.intensity = 'medium';
      this.reducedMotion = false;

      this.gears = this.createGearTrain();
      this.rebuildParticles();
    }

    createGearTrain() {
      return [
        { x: 118, y: 405, outerR: 88, innerR: 68, teeth: 16, speed: 0.28, angle: 0.2, tone: 'brass' },
        { x: 222, y: 472, outerR: 54, innerR: 40, teeth: 11, speed: -0.45, angle: 0.5, tone: 'copper' },
        { x: 74, y: 245, outerR: 52, innerR: 38, teeth: 10, speed: -0.48, angle: 0.1, tone: 'steel' },
        { x: 842, y: 405, outerR: 88, innerR: 68, teeth: 16, speed: -0.28, angle: 0.4, tone: 'copper' },
        { x: 738, y: 472, outerR: 54, innerR: 40, teeth: 11, speed: 0.45, angle: 0.1, tone: 'brass' },
        { x: 886, y: 245, outerR: 52, innerR: 38, teeth: 10, speed: 0.48, angle: 0.7, tone: 'steel' },
        { x: 245, y: 74, outerR: 46, innerR: 34, teeth: 12, speed: 0.36, angle: 0, tone: 'brass' },
        { x: 715, y: 74, outerR: 46, innerR: 34, teeth: 12, speed: -0.36, angle: 0.3, tone: 'brass' },
      ];
    }

    setIntensity(level) {
      if (!INTENSITY_PRESETS[level]) return;
      this.intensity = level;
      this.rebuildParticles();
    }

    setReducedMotion(enabled) {
      this.reducedMotion = Boolean(enabled);
    }

    rebuildParticles() {
      const preset = INTENSITY_PRESETS[this.intensity];
      this.embers = [];
      this.aetherMotes = [];
      this.sparks = [];
      this.steamPuffs = [];

      for (let i = 0; i < preset.emberCount; i += 1) {
        this.embers.push(this.createEmber(true));
      }
      for (let i = 0; i < preset.aetherCount; i += 1) {
        this.aetherMotes.push(this.createAetherMote(true));
      }
      const sparkCount = Math.round(preset.emberCount * 0.24);
      for (let i = 0; i < sparkCount; i += 1) {
        this.sparks.push(this.createSpark(true));
      }
      for (let i = 0; i < 16; i += 1) {
        this.steamPuffs.push(this.createSteamPuff(true));
      }
    }

    createEmber(randomY = false) {
      const w = CONFIG.LOGICAL_WIDTH;
      const h = CONFIG.LOGICAL_HEIGHT;
      const paletteRoll = Math.random();
      let hue = 24;
      if (paletteRoll < 0.25) hue = 4;
      else if (paletteRoll > 0.68) hue = 44;

      return {
        x: w * 0.5 + (Math.random() - 0.5) * w * 0.88,
        y: randomY ? Math.random() * h : h + 12 + Math.random() * 40,
        vx: (Math.random() - 0.5) * 24,
        vy: -(32 + Math.random() * 76),
        size: 1.4 + Math.random() * 3.1,
        life: randomY ? Math.random() : 0,
        decay: 0.14 + Math.random() * 0.24,
        phase: Math.random() * Math.PI * 2,
        sway: 10 + Math.random() * 24,
        hue,
      };
    }

    createAetherMote(randomY = false) {
      const w = CONFIG.LOGICAL_WIDTH;
      const h = CONFIG.LOGICAL_HEIGHT;
      const fromLeft = Math.random() < 0.5;
      const originX = fromLeft ? w * (0.08 + Math.random() * 0.22) : w * (0.7 + Math.random() * 0.22);

      return {
        x: originX,
        y: randomY ? Math.random() * h : h * (0.55 + Math.random() * 0.4),
        vx: (fromLeft ? 1 : -1) * (8 + Math.random() * 18),
        vy: -(24 + Math.random() * 42),
        size: 1.5 + Math.random() * 2.6,
        life: randomY ? Math.random() : 0,
        decay: 0.18 + Math.random() * 0.22,
        phase: Math.random() * Math.PI * 2,
        hue: Math.random() < 0.5 ? 192 : 208,
      };
    }

    createSpark(randomY = false) {
      const w = CONFIG.LOGICAL_WIDTH;
      const h = CONFIG.LOGICAL_HEIGHT;
      const isBlue = Math.random() < 0.25;
      return {
        x: w * 0.18 + Math.random() * (w * 0.64),
        y: randomY ? Math.random() * h : h + 6,
        vx: (Math.random() - 0.5) * 65,
        vy: -(115 + Math.random() * 145),
        alpha: 0.5 + Math.random() * 0.48,
        color: isBlue ? '125, 226, 255' : '255, 214, 130',
      };
    }

    createSteamPuff(randomY = false) {
      const w = CONFIG.LOGICAL_WIDTH;
      const h = CONFIG.LOGICAL_HEIGHT;
      const side = Math.random() < 0.5 ? -1 : 1;
      return {
        x: w * 0.5 + side * (160 + Math.random() * 260),
        y: randomY ? Math.random() * h : h - 20 + Math.random() * 40,
        radius: 36 + Math.random() * 68,
        vy: -(18 + Math.random() * 24),
        vx: side * (4 + Math.random() * 10),
        alpha: 0.035 + Math.random() * 0.045,
        tint: side < 0 ? 'blue' : 'warm',
      };
    }

    update(dt) {
      const speedFactor = this.reducedMotion ? 0.35 : 1;

      for (let i = 0; i < this.gears.length; i += 1) {
        this.gears[i].angle += this.gears[i].speed * dt * speedFactor;
      }

      for (let i = 0; i < this.embers.length; i += 1) {
        const e = this.embers[i];
        e.phase += dt * 2.4 * speedFactor;
        e.x += (e.vx + Math.sin(e.phase) * e.sway) * dt * speedFactor;
        e.y += e.vy * dt * speedFactor;
        e.life += e.decay * dt * speedFactor;
        if (e.y < -20 || e.life >= 1) {
          this.embers[i] = this.createEmber(false);
        }
      }

      for (let i = 0; i < this.aetherMotes.length; i += 1) {
        const m = this.aetherMotes[i];
        m.phase += dt * 3.1 * speedFactor;
        m.x += (m.vx + Math.cos(m.phase) * 14) * dt * speedFactor;
        m.y += m.vy * dt * speedFactor;
        m.life += m.decay * dt * speedFactor;
        if (m.y < -15 || m.life >= 1) {
          this.aetherMotes[i] = this.createAetherMote(false);
        }
      }

      for (let i = 0; i < this.sparks.length; i += 1) {
        const s = this.sparks[i];
        s.x += s.vx * dt * speedFactor;
        s.y += s.vy * dt * speedFactor;
        if (s.y < -30) {
          this.sparks[i] = this.createSpark(false);
        }
      }

      for (let i = 0; i < this.steamPuffs.length; i += 1) {
        const p = this.steamPuffs[i];
        p.x += p.vx * dt * speedFactor;
        p.y += p.vy * dt * speedFactor;
        if (p.y < -p.radius) {
          this.steamPuffs[i] = this.createSteamPuff(false);
        }
      }
    }

    render(ctx, time, dimForGameplay = false, calmMode = false) {
      const w = CONFIG.LOGICAL_WIDTH;
      const h = CONFIG.LOGICAL_HEIGHT;
      const preset = INTENSITY_PRESETS[this.intensity];
      const glowScale = calmMode ? 0.62 : 1;
      const pulse = this.reducedMotion ? 1 : 0.92 + Math.sin(time * (calmMode ? 1.5 : 2.5)) * 0.08;

      this.renderMetallicBackdrop(ctx, w, h);
      this.renderLightingBlooms(ctx, w, h, pulse, preset.glowAlpha * glowScale);

      for (let i = 0; i < this.gears.length; i += 1) {
        this.renderGear(ctx, this.gears[i], dimForGameplay ? (calmMode ? 0.25 : 0.35) : 0.72);
      }

      this.renderPipework(ctx, w, h, time, preset.glowAlpha * glowScale);
      this.renderVolumetricRays(ctx, w, h, time, preset, pulse);
      this.renderSteamPlumes(ctx, preset.glowAlpha * glowScale);
      this.renderParticles(ctx);
      this.renderFurnaceGrate(ctx, w, h, pulse, preset.glowAlpha * glowScale);

      if (dimForGameplay) {
        ctx.fillStyle = calmMode ? 'rgba(9, 11, 18, 0.58)' : 'rgba(7, 6, 11, 0.52)';
        ctx.fillRect(0, 0, w, h);
      }
    }

    renderMetallicBackdrop(ctx, w, h) {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#090a10');
      bg.addColorStop(0.5, '#130c12');
      bg.addColorStop(1, '#260b08');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.strokeStyle = 'rgba(255, 200, 140, 0.06)';
      ctx.lineWidth = 1;
      for (let x = 160; x < w; x += 160) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 135; y < h; y += 135) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      ctx.fillStyle = 'rgba(212, 150, 58, 0.18)';
      for (let x = 160; x < w; x += 160) {
        for (let y = 135; y < h; y += 135) {
          ctx.beginPath();
          ctx.arc(x - 6, y - 6, 2, 0, Math.PI * 2);
          ctx.arc(x + 6, y - 6, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    renderLightingBlooms(ctx, w, h, pulse, glowAlpha) {
      const coreR = 450 * pulse;
      const hearth = ctx.createRadialGradient(w * 0.5, h + 24, 18, w * 0.5, h + 24, coreR);
      hearth.addColorStop(0, `rgba(255, 245, 200, ${0.85 * glowAlpha})`);
      hearth.addColorStop(0.16, `rgba(255, 180, 64, ${0.62 * glowAlpha})`);
      hearth.addColorStop(0.38, `rgba(255, 78, 24, ${0.38 * glowAlpha})`);
      hearth.addColorStop(0.65, `rgba(205, 24, 48, ${0.2 * glowAlpha})`);
      hearth.addColorStop(1, 'rgba(18, 6, 10, 0)');
      ctx.fillStyle = hearth;
      ctx.fillRect(0, 0, w, h);

      [w * 0.11, w * 0.89].forEach((cx) => {
        const blueGlow = ctx.createRadialGradient(cx, h * 0.36, 8, cx, h * 0.36, 240 * pulse);
        blueGlow.addColorStop(0, `rgba(125, 236, 255, ${0.36 * glowAlpha})`);
        blueGlow.addColorStop(0.35, `rgba(37, 99, 235, ${0.18 * glowAlpha})`);
        blueGlow.addColorStop(1, 'rgba(10, 18, 36, 0)');
        ctx.fillStyle = blueGlow;
        ctx.fillRect(0, 0, w, h);
      });
    }

    renderGear(ctx, gear, alpha = 0.72) {
      const { x, y, outerR, innerR, teeth, angle, tone } = gear;
      const palettes = {
        brass: { light: '#f4c76b', mid: '#b97b28', dark: '#4d2f0c', rim: 'rgba(255, 226, 148, 0.35)' },
        copper: { light: '#f59c6c', mid: '#b34d28', dark: '#47180c', rim: 'rgba(255, 174, 128, 0.32)' },
        steel: { light: '#9cb4cc', mid: '#4e6073', dark: '#1e2530', rim: 'rgba(148, 210, 255, 0.25)' },
      };
      const pal = palettes[tone] || palettes.brass;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.globalAlpha = alpha;

      const metalGrad = ctx.createLinearGradient(-outerR, -outerR, outerR, outerR);
      metalGrad.addColorStop(0, pal.light);
      metalGrad.addColorStop(0.45, pal.mid);
      metalGrad.addColorStop(1, pal.dark);

      ctx.beginPath();
      const step = (Math.PI * 2) / teeth;
      for (let i = 0; i < teeth; i += 1) {
        const a0 = i * step;
        const a1 = a0 + step * 0.24;
        const a2 = a0 + step * 0.5;
        const a3 = a0 + step * 0.74;
        ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
        ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
        ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
        ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
      }
      ctx.closePath();

      const hubR = innerR * 0.34;
      const spokeInner = hubR + 5;
      const spokeOuter = innerR * 0.78;
      const spokeCount = 5;
      for (let s = 0; s < spokeCount; s += 1) {
        const sa0 = (s * Math.PI * 2) / spokeCount + 0.14;
        const sa1 = ((s + 1) * Math.PI * 2) / spokeCount - 0.14;
        ctx.moveTo(Math.cos(sa0) * spokeOuter, Math.sin(sa0) * spokeOuter);
        ctx.arc(0, 0, spokeOuter, sa0, sa1, false);
        ctx.lineTo(Math.cos(sa1) * spokeInner, Math.sin(sa1) * spokeInner);
        ctx.arc(0, 0, spokeInner, sa1, sa0, true);
        ctx.closePath();
      }

      ctx.fillStyle = metalGrad;
      ctx.fill('evenodd');

      ctx.strokeStyle = pal.rim;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, hubR * 0.48, 0, Math.PI * 2);
      ctx.fillStyle = '#0c090d';
      ctx.fill();
      ctx.strokeStyle = pal.light;
      ctx.stroke();
      ctx.restore();
    }

    renderPipework(ctx, w, h, time, glowAlpha) {
      ctx.save();
      const pipeGrad = ctx.createLinearGradient(0, 20, 0, 42);
      pipeGrad.addColorStop(0, '#5c3b1e');
      pipeGrad.addColorStop(0.35, '#df9e48');
      pipeGrad.addColorStop(0.75, '#78421b');
      pipeGrad.addColorStop(1, '#26140a');
      ctx.fillStyle = pipeGrad;
      ctx.fillRect(0, 24, w, 14);

      ctx.fillStyle = '#d4963a';
      [140, 320, 640, 820].forEach((fx) => {
        ctx.fillRect(fx - 5, 20, 10, 22);
        ctx.fillStyle = '#26140a';
        ctx.fillRect(fx - 2, 20, 2, 22);
        ctx.fillStyle = '#d4963a';
      });

      const pulseBlue = this.reducedMotion ? 0.85 : 0.7 + Math.sin(time * 3.4) * 0.25;
      const pulseRed = this.reducedMotion ? 0.85 : 0.7 + Math.cos(time * 2.9) * 0.25;

      this.renderSightGlass(ctx, 26, 95, 16, 250, 'blue', pulseBlue * glowAlpha);
      this.renderSightGlass(ctx, w - 42, 95, 16, 250, 'blue', pulseBlue * glowAlpha);
      this.renderSightGlass(ctx, 50, 155, 10, 185, 'red', pulseRed * glowAlpha);
      this.renderSightGlass(ctx, w - 60, 155, 10, 185, 'red', pulseRed * glowAlpha);
      ctx.restore();
    }

    renderSightGlass(ctx, x, y, width, height, variant, intensity) {
      ctx.fillStyle = '#1b1418';
      ctx.fillRect(x - 3, y - 8, width + 6, height + 16);
      ctx.strokeStyle = 'rgba(224, 168, 76, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x - 3, y - 8, width + 6, height + 16);

      const coreGrad = ctx.createLinearGradient(x, y, x + width, y);
      if (variant === 'blue') {
        coreGrad.addColorStop(0, `rgba(37, 99, 235, ${0.48 * intensity})`);
        coreGrad.addColorStop(0.5, `rgba(125, 240, 255, ${0.86 * intensity})`);
        coreGrad.addColorStop(1, `rgba(37, 99, 235, ${0.48 * intensity})`);
      } else {
        coreGrad.addColorStop(0, `rgba(184, 29, 42, ${0.52 * intensity})`);
        coreGrad.addColorStop(0.5, `rgba(255, 120, 62, ${0.88 * intensity})`);
        coreGrad.addColorStop(1, `rgba(184, 29, 42, ${0.52 * intensity})`);
      }

      ctx.fillStyle = coreGrad;
      ctx.fillRect(x, y, width, height);

      ctx.fillStyle = '#c88b36';
      for (let ry = y + 45; ry < y + height - 20; ry += 55) {
        ctx.fillRect(x - 4, ry, width + 8, 5);
      }
    }

    renderVolumetricRays(ctx, w, h, time, preset, pulse) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < preset.rayCount; i += 1) {
        const t = i / Math.max(1, preset.rayCount - 1) - 0.5;
        const sway = this.reducedMotion ? 0 : Math.sin(time * 0.9 + i * 1.4) * 28;
        const topX = w * 0.5 + t * w * 0.95 + sway;
        const rayWidth = 52 + (i % 3) * 24;

        const rayGrad = ctx.createLinearGradient(w * 0.5, h, topX, 0);
        const isCrimson = i % 3 === 0;
        rayGrad.addColorStop(
          0,
          isCrimson
            ? `rgba(255, 65, 55, ${0.11 * preset.glowAlpha * pulse})`
            : `rgba(255, 182, 72, ${0.11 * preset.glowAlpha * pulse})`
        );
        rayGrad.addColorStop(0.55, `rgba(255, 110, 32, ${0.04 * preset.glowAlpha})`);
        rayGrad.addColorStop(1, 'rgba(255, 90, 20, 0)');

        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(w * 0.5 - 24, h + 10);
        ctx.lineTo(w * 0.5 + 24, h + 10);
        ctx.lineTo(topX + rayWidth * 0.5, -10);
        ctx.lineTo(topX - rayWidth * 0.5, -10);
        ctx.closePath();
        ctx.fill();
      }

      const blueBeamAlpha = 0.07 * preset.glowAlpha;
      [
        { sx: 36, sy: 120, tx: w * 0.62, ty: h },
        { sx: w - 36, sy: 120, tx: w * 0.38, ty: h },
      ].forEach((b, idx) => {
        const offset = this.reducedMotion ? 0 : Math.sin(time * 0.75 + idx * 2) * 32;
        const g = ctx.createLinearGradient(b.sx, b.sy, b.tx + offset, b.ty);
        g.addColorStop(0, `rgba(56, 210, 255, ${blueBeamAlpha})`);
        g.addColorStop(0.6, `rgba(37, 99, 235, ${blueBeamAlpha * 0.45})`);
        g.addColorStop(1, 'rgba(37, 99, 235, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(b.sx, b.sy - 14);
        ctx.lineTo(b.sx, b.sy + 14);
        ctx.lineTo(b.tx + offset + 56, b.ty);
        ctx.lineTo(b.tx + offset - 56, b.ty);
        ctx.closePath();
        ctx.fill();
      });

      ctx.restore();
    }

    renderSteamPlumes(ctx, glowAlpha) {
      for (let i = 0; i < this.steamPuffs.length; i += 1) {
        const p = this.steamPuffs[i];
        const g = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, p.radius);
        const rgb = p.tint === 'blue' ? '96, 195, 255' : '255, 142, 74';
        g.addColorStop(0, `rgba(${rgb}, ${p.alpha * glowAlpha})`);
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    renderParticles(ctx) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < this.embers.length; i += 1) {
        const e = this.embers[i];
        const alpha = Math.max(0, (1 - e.life) * 0.85);
        const radius = e.size * (1 - e.life * 0.35);

        ctx.fillStyle = `hsla(${e.hue}, 100%, 64%, ${alpha})`;
        ctx.beginPath();
        ctx.arc(e.x, e.y, radius, 0, Math.PI * 2);
        ctx.fill();

        if (e.size > 2.3) {
          ctx.fillStyle = `hsla(${e.hue}, 100%, 54%, ${alpha * 0.25})`;
          ctx.beginPath();
          ctx.arc(e.x, e.y, radius * 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      for (let i = 0; i < this.aetherMotes.length; i += 1) {
        const m = this.aetherMotes[i];
        const alpha = Math.max(0, (1 - m.life) * 0.75);
        ctx.fillStyle = `hsla(${m.hue}, 96%, 68%, ${alpha})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `hsla(${m.hue}, 96%, 62%, ${alpha * 0.22})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.size * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = 0; i < this.sparks.length; i += 1) {
        const s = this.sparks[i];
        ctx.strokeStyle = `rgba(${s.color}, ${s.alpha})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.vx * 0.04, s.y - s.vy * 0.04);
        ctx.stroke();
      }

      ctx.restore();
    }

    renderFurnaceGrate(ctx, w, h, pulse, glowAlpha) {
      ctx.save();
      const bedGrad = ctx.createLinearGradient(0, h - 42, 0, h);
      bedGrad.addColorStop(0, 'rgba(255, 80, 30, 0)');
      bedGrad.addColorStop(0.6, `rgba(255, 92, 28, ${0.4 * pulse * glowAlpha})`);
      bedGrad.addColorStop(1, `rgba(255, 206, 86, ${0.62 * pulse * glowAlpha})`);
      ctx.fillStyle = bedGrad;
      ctx.fillRect(0, h - 42, w, 42);

      const barCount = 13;
      const span = w * 0.72;
      const startX = (w - span) * 0.5;
      for (let i = 0; i < barCount; i += 1) {
        const bx = startX + (span / (barCount - 1)) * i - 5;
        ctx.fillStyle = '#0c080b';
        ctx.fillRect(bx, h - 22, 10, 24);
        ctx.fillStyle = 'rgba(224, 168, 76, 0.35)';
        ctx.fillRect(bx, h - 22, 2, 24);
      }
      ctx.restore();
    }
  }

  /**
   * 2D Foundry Hall Environment:
   * Manages walkable platforms, solid iron walls/boilers, animated blast shutters,
   * steam valve switches, furnace emitters, flat catoptric mirrors, movable
   * parabolic reflectors with analytic ray-parabola optics, and solar receivers.
   */
  class FoundryEnvironment {
    constructor(audio) {
      this.audio = audio;
      this.blueprint = null;
      this.platforms = [];
      this.walls = [];
      this.slagCrusts = [];
      this.movingObstacles = [];
      this.shutters = [];
      this.motionTime = 0;
      this.valves = [];
      this.furnaces = [];
      this.mirrors = [];
      this.parabolics = [];
      this.receptors = [];
      this.gate = { x: 820, y: 135, radius: 24, open: false, openProgress: 0 };
      this.beams = [];
      this.beamMotes = [];
      this.sparkles = [];
      this.focalHits = [];
      this.ripples = [];
      this.floatingLabels = [];
      this.wardTransition = 0;
      this.mirrorActions = 0;
      this.reducedMotion = false;
      this.toastMessage = '';
      this.toastTimer = 0;
    }

    setReducedMotion(enabled) {
      this.reducedMotion = Boolean(enabled);
    }

    loadWard(wardNumber) {
      const bp = WARD_BLUEPRINTS.find((b) => b.ward === wardNumber) || WARD_BLUEPRINTS[0];
      this.blueprint = bp;
      this.platforms = bp.platforms.map((p) => ({ ...p }));
      this.walls = bp.walls.map((w) => ({ ...w }));
      this.slagCrusts = (bp.slagCrusts || []).map((c) => ({
        ...c,
        isSlag: true,
        meltProgress: 0,
        melted: false,
        beingHeated: false,
      }));
      this.motionTime = 0;
      this.movingObstacles = (bp.movingObstacles || []).map((m) => {
        const u = 0.5 - 0.5 * Math.cos(m.phase || 0);
        const cx = m.x1 + (m.x2 - m.x1) * u;
        const cy = m.y1 + (m.y2 - m.y1) * u;
        return {
          ...m,
          isMovingObstacle: true,
          cx,
          cy,
          x: cx - m.w / 2,
          y: cy - m.h / 2,
        };
      });
      this.shutters = bp.shutters.map((s) => ({
        ...s,
        slideProgress: s.open ? 1 : 0,
      }));
      this.valves = bp.valves.map((v) => ({
        ...v,
        wasStanding: false,
        spinAngle: 0,
        glowProgress: v.active ? 1 : 0,
      }));
      this.furnaces = bp.furnaces.map((f) => ({ ...f }));
      this.mirrors = bp.mirrors.map((m) => ({
        ...m,
        linkedSwitchId: null,
        visualSteps: m.angleIndex,
        displayAngle: (m.angleIndex * Math.PI) / 4,
      }));
      this.valves.forEach((v) => {
        if (Array.isArray(v.targetMirrors)) {
          v.targetMirrors.forEach((mid) => {
            const mirror = this.mirrors.find((m) => m.id === mid);
            if (mirror) {
              mirror.linkedSwitchId = v.id;
            }
          });
        }
      });
      this.parabolics = (bp.parabolics || []).map((p) => ({
        ...p,
        aperture: p.aperture || CONFIG.PARABOLIC_DEFAULT_APERTURE,
        focalLength: p.focalLength || CONFIG.PARABOLIC_DEFAULT_FOCAL,
        visualSteps: p.angleIndex,
        displayAngle: (p.angleIndex * Math.PI) / 8,
        litBySunlight: false,
      }));
      this.receptors = bp.receptors.map((r) => ({
        ...r,
        hitCount: 0,
        totalRays: r.type === 'solar' ? CONFIG.SUNLIGHT_OFFSETS.length : 1,
        requiredRays: r.type === 'solar' ? 2 : 1,
        aligned: false,
        wrongBeamHit: false,
        chargeRatio: 0,
        chargeLevel: 0,
        chargeProgress: 0,
        surged: false,
      }));
      this.gate = { ...bp.gate, open: false, openProgress: 0 };
      this.beamMotes = [];
      this.sparkles = [];
      this.ripples = [];
      this.floatingLabels = [];
      this.wardTransition = 1;
      this.mirrorActions = 0;
      this.toastMessage = bp.tutorial
        ? 'Welcome to Ember Hearth • Follow the tutorial steps below'
        : `${bp.name}: Align mirrors & parabolic dishes to power all seals`;
      this.toastTimer = 3.2;

      this.recomputeBeams(true);
      return { ...bp.spawn };
    }

    showToast(text, duration = 1.9) {
      this.toastMessage = text;
      this.toastTimer = duration;
    }

    addRipple(x, y, maxR = 44, color = '#7be3ff') {
      this.ripples.push({ x, y, r: 8, maxR, color, alpha: 0.9 });
    }

    addFloatingLabel(x, y, text, color = '#fff3c4') {
      this.floatingLabels.push({ x, y: y - 10, text, color, life: 0, maxLife: 0.95 });
    }

    emitSparkle(x, y, color = '#ffd166', speed = 42, size = 3.2) {
      const cap = this.reducedMotion ? 22 : 64;
      if (this.sparkles.length >= cap) return;
      const angle = Math.random() * Math.PI * 2;
      const mag = (0.35 + Math.random() * 0.75) * speed;
      this.sparkles.push({
        x,
        y,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag - 10,
        size: size * (0.7 + Math.random() * 0.65),
        color,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.45,
        spin: Math.random() * Math.PI,
      });
    }

    getSolidColliders() {
      const solids = [...this.walls];
      for (let i = 0; i < this.slagCrusts.length; i += 1) {
        if (!this.slagCrusts[i].melted) {
          solids.push(this.slagCrusts[i]);
        }
      }
      for (let i = 0; i < this.movingObstacles.length; i += 1) {
        solids.push(this.movingObstacles[i]);
      }
      for (let i = 0; i < this.shutters.length; i += 1) {
        if (!this.shutters[i].open) {
          solids.push(this.shutters[i]);
        }
      }
      return solids;
    }

    resolvePlayerCollisions(player, skipParabolicId = null) {
      const pad = CONFIG.WARD_PADDING + player.radius;
      player.x = Math.max(pad, Math.min(CONFIG.LOGICAL_WIDTH - pad, player.x));
      player.y = Math.max(pad, Math.min(CONFIG.LOGICAL_HEIGHT - pad, player.y));

      const solids = this.getSolidColliders();
      for (let i = 0; i < solids.length; i += 1) {
        this.pushCircleOutOfRect(player, solids[i]);
      }

      for (let i = 0; i < this.furnaces.length; i += 1) {
        this.pushCircleOutOfCircle(player, this.furnaces[i]);
      }

      for (let i = 0; i < this.parabolics.length; i += 1) {
        const p = this.parabolics[i];
        if (p.id === skipParabolicId) continue;
        this.pushCircleOutOfCircle(player, p);
      }
    }

    moveParabolic(parabola, targetX, targetY) {
      const prevX = parabola.x;
      const prevY = parabola.y;

      let nx = targetX;
      let ny = targetY;

      // Constrain to rail segment if rail-mounted
      if (parabola.rail) {
        const { x1, y1, x2, y2 } = parabola.rail;
        const rdx = x2 - x1;
        const rdy = y2 - y1;
        const lenSq = rdx * rdx + rdy * rdy;
        if (lenSq > 0.0001) {
          const t = Math.max(0, Math.min(1, ((nx - x1) * rdx + (ny - y1) * rdy) / lenSq));
          nx = x1 + t * rdx;
          ny = y1 + t * rdy;
        }
      }

      parabola.x = nx;
      parabola.y = ny;

      // Accurate physical collision against hall bounds, walls, shutters, furnaces, mirrors & dishes
      const pad = CONFIG.WARD_PADDING + parabola.radius;
      parabola.x = Math.max(pad, Math.min(CONFIG.LOGICAL_WIDTH - pad, parabola.x));
      parabola.y = Math.max(pad, Math.min(CONFIG.LOGICAL_HEIGHT - pad, parabola.y));

      const solids = this.getSolidColliders();
      for (let i = 0; i < solids.length; i += 1) {
        this.pushCircleOutOfRect(parabola, solids[i]);
      }

      for (let i = 0; i < this.furnaces.length; i += 1) {
        this.pushCircleOutOfCircle(parabola, this.furnaces[i]);
      }

      for (let i = 0; i < this.mirrors.length; i += 1) {
        this.pushCircleOutOfCircle(parabola, this.mirrors[i]);
      }

      for (let i = 0; i < this.parabolics.length; i += 1) {
        const other = this.parabolics[i];
        if (other.id === parabola.id) continue;
        this.pushCircleOutOfCircle(parabola, other);
      }

      // Re-clamp onto rail after obstacle resolution so track dishes never leave rails
      if (parabola.rail) {
        const { x1, y1, x2, y2 } = parabola.rail;
        const rdx = x2 - x1;
        const rdy = y2 - y1;
        const lenSq = rdx * rdx + rdy * rdy;
        if (lenSq > 0.0001) {
          const t = Math.max(0, Math.min(1, ((parabola.x - x1) * rdx + (parabola.y - y1) * rdy) / lenSq));
          parabola.x = x1 + t * rdx;
          parabola.y = y1 + t * rdy;
        }
      }

      const movedDist = Math.hypot(parabola.x - prevX, parabola.y - prevY);
      if (movedDist > 0.15) {
        if (movedDist > 1.5) {
          this.audio.playDishSlide();
        }
        this.recomputeBeams();
        return true;
      }
      return false;
    }

    pushCircleOutOfRect(circle, rect) {
      const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.w));
      const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.h));
      const dx = circle.x - closestX;
      const dy = circle.y - closestY;
      const distSq = dx * dx + dy * dy;

      if (distSq >= circle.radius * circle.radius) return;

      if (distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        const overlap = circle.radius - dist;
        circle.x += (dx / dist) * overlap;
        circle.y += (dy / dist) * overlap;
      } else {
        const left = circle.x - rect.x;
        const right = rect.x + rect.w - circle.x;
        const top = circle.y - rect.y;
        const bottom = rect.y + rect.h - circle.y;
        const minEdge = Math.min(left, right, top, bottom);
        if (minEdge === left) circle.x = rect.x - circle.radius;
        else if (minEdge === right) circle.x = rect.x + rect.w + circle.radius;
        else if (minEdge === top) circle.y = rect.y - circle.radius;
        else circle.y = rect.y + rect.h + circle.radius;
      }
    }

    pushCircleOutOfCircle(a, b) {
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const minDist = a.radius + b.radius;
      const distSq = dx * dx + dy * dy;
      if (distSq >= minDist * minDist || distSq < 0.0001) return;
      const dist = Math.sqrt(distSq);
      const overlap = minDist - dist;
      a.x += (dx / dist) * overlap;
      a.y += (dy / dist) * overlap;
    }

    update(dt, player) {
      if (this.toastTimer > 0) {
        this.toastTimer = Math.max(0, this.toastTimer - dt);
      }
      if (this.wardTransition > 0) {
        this.wardTransition = Math.max(0, this.wardTransition - dt * 1.9);
      }

      // Smoothly animate flat mirror panels
      for (let i = 0; i < this.mirrors.length; i += 1) {
        const m = this.mirrors[i];
        const target = (m.visualSteps * Math.PI) / 4;
        m.displayAngle += (target - m.displayAngle) * Math.min(1, dt * 18);
      }

      // Smoothly animate parabolic reflectors
      for (let i = 0; i < this.parabolics.length; i += 1) {
        const p = this.parabolics[i];
        const target = (p.visualSteps * Math.PI) / 8;
        p.displayAngle += (target - p.displayAngle) * Math.min(1, dt * 18);
      }

      // Smoothly animate blast shutters
      for (let i = 0; i < this.shutters.length; i += 1) {
        const s = this.shutters[i];
        const target = s.open ? 1 : 0;
        s.slideProgress += (target - s.slideProgress) * Math.min(1, dt * 9);
      }

      // Check valve pressure plates & animate switch wheels
      for (let i = 0; i < this.valves.length; i += 1) {
        const valve = this.valves[i];
        const dist = Math.hypot(player.x - valve.x, player.y - valve.y);
        const standing = dist <= valve.radius + player.radius * 0.65;

        if (standing && !valve.wasStanding) {
          this.toggleValve(valve);
        }
        valve.wasStanding = standing;

        const targetGlow = valve.active ? 1 : 0;
        valve.glowProgress += (targetGlow - valve.glowProgress) * Math.min(1, dt * 8);
        if (valve.targetMirrors) {
          const targetSpin = valve.targetSpin || 0;
          valve.spinAngle += (targetSpin - valve.spinAngle) * Math.min(1, dt * 16);
        } else if (valve.active) {
          valve.spinAngle += dt * 1.8;
        }
      }

      // Update oscillating foundry piston obstacles & recompute optical rays live
      if (this.movingObstacles.length > 0) {
        this.motionTime += dt;
        for (let i = 0; i < this.movingObstacles.length; i += 1) {
          const m = this.movingObstacles[i];
          const u = 0.5 - 0.5 * Math.cos(this.motionTime * m.speed + (m.phase || 0));
          m.cx = m.x1 + (m.x2 - m.x1) * u;
          m.cy = m.y1 + (m.y2 - m.y1) * u;
          m.x = m.cx - m.w / 2;
          m.y = m.cy - m.h / 2;
          this.pushCircleOutOfRect(player, m);
          for (let j = 0; j < this.parabolics.length; j += 1) {
            const p = this.parabolics[j];
            if (!p.rail) {
              this.pushCircleOutOfRect(p, m);
              this.moveParabolic(p, p.x, p.y);
            }
          }
        }
        this.resolvePlayerCollisions(player);
        this.recomputeBeams();
      }

      // Update cooling slag crusts (meltable crusts liquefy under focused sunlight)
      let slagMeltedNow = false;
      for (let i = 0; i < this.slagCrusts.length; i += 1) {
        const c = this.slagCrusts[i];
        if (c.melted || !c.meltable) continue;

        if (c.beingHeated) {
          c.meltProgress = Math.min(1, c.meltProgress + dt * 0.85);
          this.audio.playSlagSizzle();
          if (c.meltProgress >= 1) {
            c.melted = true;
            c.beingHeated = false;
            slagMeltedNow = true;
            const cx = c.x + c.w / 2;
            const cy = c.y + c.h / 2;
            this.audio.playSlagMelted();
            this.addRipple(cx, cy, 56, '#ff9c47');
            this.addFloatingLabel(cx, cy - 10, 'SLAG MELTED!', '#ffd166');
            this.showToast('Cooling Slag Crust melted by sunlight!');
          }
        } else if (c.meltProgress > 0) {
          c.meltProgress = Math.max(0, c.meltProgress - dt * (c.activeSlag ? 0.62 : 0.35));
        }
      }

      if (slagMeltedNow) {
        this.recomputeBeams();
      }

      // Smoothly charge/discharge optical receivers & unlock Ward Gate when all hit 100%
      let newlyCharged = false;
      for (let i = 0; i < this.receptors.length; i += 1) {
        const r = this.receptors[i];
        if (r.aligned) {
          r.chargeLevel = Math.min(1, r.chargeLevel + dt * 2.4);
          if (r.chargeLevel >= 0.999 && !r.powered) {
            r.powered = true;
            r.chargeLevel = 1;
            newlyCharged = true;
            this.addRipple(r.x, r.y, 62, BEAM_COLORS[r.type].spark);
            this.addFloatingLabel(r.x, r.y - 20, 'CHARGED 100%', '#5eead4');
          }
        } else {
          const floorRatio = r.chargeRatio * 0.45;
          if (r.chargeLevel > floorRatio) {
            r.chargeLevel = Math.max(floorRatio, r.chargeLevel - dt * 1.9);
          } else {
            r.chargeLevel = Math.min(floorRatio, r.chargeLevel + dt * 1.5);
          }
          if (r.chargeLevel < 0.95) {
            r.powered = false;
          }
        }
        r.chargeProgress = r.chargeLevel;
      }

      const wasOpen = this.gate.open;
      this.gate.open = this.receptors.length > 0 && this.receptors.every((r) => r.powered);

      if (this.gate.open && !wasOpen) {
        this.audio.playGateUnsealed();
        this.addRipple(this.gate.x, this.gate.y, 74, '#5eead4');
        this.showToast('All Receivers Charged! Enter the Ward Gate!', 3.2);
      } else if (newlyCharged) {
        this.audio.playSealCharged();
        this.showToast('Solar Receiver Charged!');
      }

      const gateTarget = this.gate.open ? 1 : 0;
      this.gate.openProgress += (gateTarget - this.gate.openProgress) * Math.min(1, dt * 6);

      for (let i = this.ripples.length - 1; i >= 0; i -= 1) {
        const rp = this.ripples[i];
        rp.r += (rp.maxR - rp.r) * Math.min(1, dt * 10);
        rp.alpha -= dt * 1.9;
        if (rp.alpha <= 0.02) {
          this.ripples.splice(i, 1);
        }
      }

      for (let i = this.floatingLabels.length - 1; i >= 0; i -= 1) {
        const lbl = this.floatingLabels[i];
        lbl.life += dt;
        lbl.y -= dt * 26;
        if (lbl.life >= lbl.maxLife) {
          this.floatingLabels.splice(i, 1);
        }
      }

      this.updateSparkles(dt);
      this.updateBeamMotes(dt);
    }

    updateSparkles(dt) {
      const motionScale = this.reducedMotion ? 0.35 : 1;
      for (let i = this.sparkles.length - 1; i >= 0; i -= 1) {
        const sp = this.sparkles[i];
        sp.life += dt * motionScale;
        sp.x += sp.vx * dt * motionScale;
        sp.y += sp.vy * dt * motionScale;
        sp.vx *= 0.96;
        sp.vy *= 0.96;
        sp.spin += dt * 4.5 * motionScale;
        if (sp.life >= sp.maxLife) {
          this.sparkles.splice(i, 1);
        }
      }

      // Ambient sparkles from reflections, furnaces, heating slag, and open receivers
      const emitChance = this.reducedMotion ? 0.22 : 0.72;
      if (Math.random() < emitChance) {
        for (let i = 0; i < this.furnaces.length; i += 1) {
          if (Math.random() < 0.35) {
            const f = this.furnaces[i];
            const pal = BEAM_COLORS[f.type] || BEAM_COLORS.solar;
            this.emitSparkle(
              f.x + (Math.random() - 0.5) * f.radius,
              f.y + (Math.random() - 0.5) * f.radius,
              pal.spark,
              32,
              2.8
            );
          }
        }
        for (let i = 0; i < this.slagCrusts.length; i += 1) {
          const c = this.slagCrusts[i];
          if (!c.melted && (c.beingHeated || c.activeSlag) && Math.random() < (c.beingHeated ? 0.7 : 0.25)) {
            this.emitSparkle(
              c.x + Math.random() * c.w,
              c.y + Math.random() * c.h,
              c.beingHeated ? '#fff3c4' : '#ff7b1c',
              48,
              c.beingHeated ? 3.5 : 2.4
            );
          }
        }
        for (let i = 0; i < this.receptors.length; i += 1) {
          const r = this.receptors[i];
          if (r.powered && Math.random() < 0.45) {
            const pal = BEAM_COLORS[r.type] || BEAM_COLORS.solar;
            this.emitSparkle(
              r.x + (Math.random() - 0.5) * 26,
              r.y + (Math.random() - 0.5) * 26,
              '#5eead4',
              36,
              3.1
            );
          }
        }
      }
    }

    updateBeamMotes(dt) {
      const motionScale = this.reducedMotion ? 0.35 : 1;

      for (let i = this.beamMotes.length - 1; i >= 0; i -= 1) {
        const m = this.beamMotes[i];
        m.life += dt * motionScale;
        m.x += m.vx * dt * motionScale;
        m.y += m.vy * dt * motionScale;
        if (m.life >= m.maxLife) {
          this.beamMotes.splice(i, 1);
        }
      }

      const targetMotes = this.reducedMotion ? 16 : 36;
      if (this.beams.length === 0) return;

      while (this.beamMotes.length < targetMotes) {
        const beam = this.beams[Math.floor(Math.random() * this.beams.length)];
        if (!beam.segments || beam.segments.length === 0) break;
        const seg = beam.segments[Math.floor(Math.random() * beam.segments.length)];
        const dx = seg.x2 - seg.x1;
        const dy = seg.y2 - seg.y1;
        const len = Math.hypot(dx, dy);
        if (len < 12) break;

        const t = Math.random();
        const ux = dx / len;
        const uy = dy / len;
        const perpX = -uy;
        const perpY = ux;
        const jitter = (Math.random() - 0.5) * 8;
        const speed = 42 + Math.random() * 58;

        this.beamMotes.push({
          x: seg.x1 + dx * t + perpX * jitter,
          y: seg.y1 + dy * t + perpY * jitter,
          vx: ux * speed + (Math.random() - 0.5) * 10,
          vy: uy * speed + (Math.random() - 0.5) * 10,
          size: 1.4 + Math.random() * 1.8,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.55,
          type: beam.type,
        });
      }
    }

    findNearestMirror(x, y, maxRadius) {
      let best = null;
      let bestDist = maxRadius;
      for (let i = 0; i < this.mirrors.length; i += 1) {
        const m = this.mirrors[i];
        const d = Math.hypot(x - m.x, y - m.y);
        if (d <= bestDist) {
          bestDist = d;
          best = m;
        }
      }
      return best;
    }

    findNearestParabolic(x, y, maxRadius) {
      let best = null;
      let bestDist = maxRadius;
      for (let i = 0; i < this.parabolics.length; i += 1) {
        const p = this.parabolics[i];
        const d = Math.hypot(x - p.x, y - p.y);
        if (d <= bestDist) {
          bestDist = d;
          best = p;
        }
      }
      return best;
    }

    findNearestValve(x, y, maxRadius) {
      let best = null;
      let bestDist = maxRadius;
      for (let i = 0; i < this.valves.length; i += 1) {
        const v = this.valves[i];
        const d = Math.hypot(x - v.x, y - v.y);
        if (d <= bestDist) {
          bestDist = d;
          best = v;
        }
      }
      return best;
    }

    findNearestReceptor(x, y, maxRadius) {
      let best = null;
      let bestDist = maxRadius;
      for (let i = 0; i < this.receptors.length; i += 1) {
        const r = this.receptors[i];
        const d = Math.hypot(x - r.x, y - r.y);
        if (d <= bestDist) {
          bestDist = d;
          best = r;
        }
      }
      return best;
    }

    findNearestInteractable(x, y, maxRadius) {
      const candidates = [];
      const m = this.findNearestMirror(x, y, maxRadius);
      if (m) candidates.push({ kind: 'mirror', item: m, dist: Math.hypot(x - m.x, y - m.y) });
      const p = this.findNearestParabolic(x, y, maxRadius);
      if (p) candidates.push({ kind: 'parabolic', item: p, dist: Math.hypot(x - p.x, y - p.y) });
      const v = this.findNearestValve(x, y, maxRadius);
      if (v) candidates.push({ kind: 'valve', item: v, dist: Math.hypot(x - v.x, y - v.y) });
      const r = this.findNearestReceptor(x, y, maxRadius);
      if (r) candidates.push({ kind: 'receptor', item: r, dist: Math.hypot(x - r.x, y - r.y) });

      candidates.sort((a, b) => a.dist - b.dist);
      return candidates.length > 0 ? candidates[0] : null;
    }

    detectHover(mx, my) {
      const parabolic = this.findNearestParabolic(mx, my, 32);
      if (parabolic) return { kind: 'parabolic', item: parabolic };

      const mirror = this.findNearestMirror(mx, my, 28);
      if (mirror) return { kind: 'mirror', item: mirror };

      const valve = this.findNearestValve(mx, my, 28);
      if (valve) return { kind: 'valve', item: valve };

      if (Math.hypot(mx - this.gate.x, my - this.gate.y) <= this.gate.radius + 8) {
        return { kind: 'gate', item: this.gate };
      }

      for (let i = 0; i < this.receptors.length; i += 1) {
        const r = this.receptors[i];
        if (Math.hypot(mx - r.x, my - r.y) <= r.radius + 8) {
          return { kind: 'receptor', item: r };
        }
      }

      for (let i = 0; i < this.shutters.length; i += 1) {
        const s = this.shutters[i];
        if (mx >= s.x - 6 && mx <= s.x + s.w + 6 && my >= s.y - 6 && my <= s.y + s.h + 6) {
          return { kind: 'shutter', item: s };
        }
      }

      for (let i = 0; i < this.slagCrusts.length; i += 1) {
        const c = this.slagCrusts[i];
        if (!c.melted && mx >= c.x - 4 && mx <= c.x + c.w + 4 && my >= c.y - 4 && my <= c.y + c.h + 4) {
          return { kind: 'slag', item: c };
        }
      }

      for (let i = 0; i < this.movingObstacles.length; i += 1) {
        const m = this.movingObstacles[i];
        if (mx >= m.x - 4 && mx <= m.x + m.w + 4 && my >= m.y - 4 && my <= m.y + m.h + 4) {
          return { kind: 'movingObstacle', item: m };
        }
      }

      for (let i = 0; i < this.furnaces.length; i += 1) {
        const f = this.furnaces[i];
        if (Math.hypot(mx - f.x, my - f.y) <= f.radius + 6) {
          return { kind: 'furnace', item: f };
        }
      }

      return null;
    }

    interactNearest(player, direction = 1) {
      const target = this.findNearestInteractable(player.x, player.y, CONFIG.INTERACT_RADIUS);
      if (!target) return false;

      if (target.kind === 'mirror') {
        if (target.item.linkedSwitchId) {
          this.nudgeLinkedSwitch(target.item);
          return false;
        }
        this.rotateMirror(target.item, direction);
        return true;
      }

      if (target.kind === 'parabolic') {
        this.rotateParabolic(target.item, direction);
        return true;
      }

      if (target.kind === 'valve') {
        this.toggleValve(target.item, direction);
        return true;
      }

      if (target.kind === 'receptor') {
        return this.activateReceptorDiagnostic(target.item);
      }

      return false;
    }

    activateReceptorDiagnostic(receptor) {
      const pal = BEAM_COLORS[receptor.type] || BEAM_COLORS.solar;
      if (receptor.powered) {
        this.audio.playSealCharged();
        this.addRipple(receptor.x, receptor.y, 68, '#5eead4');
        this.addRipple(this.gate.x, this.gate.y, 50, '#5eead4');
        if (!receptor.surged) {
          receptor.surged = true;
          this.addFloatingLabel(receptor.x, receptor.y - 22, 'RESONANCE +50', '#ffd166');
          this.showToast(`${pal.label} Receiver Surge! +50 Bonus`);
          return 50;
        }
        this.addFloatingLabel(receptor.x, receptor.y - 22, '100% SEALED', '#5eead4');
        this.showToast(`${pal.label} Receiver at full resonance`);
        return true;
      }

      this.audio.playDenied();
      this.addRipple(receptor.x, receptor.y, 44, pal.spark);
      const sourceFurnace = this.furnaces.find((f) => f.type === receptor.type);
      if (sourceFurnace) {
        this.addRipple(sourceFurnace.x, sourceFurnace.y, 54, pal.spark);
      }
      const needMsg =
        receptor.type === 'solar'
          ? 'Direct at least 2 golden sunlight rays here'
          : 'Direct the azure aether beam here';
      this.addFloatingLabel(receptor.x, receptor.y - 20, `${receptor.hitCount}/${receptor.requiredRays} RAYS`, '#ffd166');
      this.showToast(`${pal.label} Receiver: ${needMsg}`);
      return false;
    }

    nudgeLinkedSwitch(mirror) {
      const sw = this.valves.find((v) => v.id === mirror.linkedSwitchId);
      this.audio.playDenied();
      if (sw) {
        this.addRipple(sw.x, sw.y, 48, '#ffd166');
        this.showToast('Activate the linked Mirror Switch to rotate this panel 45°');
      }
    }

    rotateMirror(mirror, direction = 1) {
      const step = direction >= 0 ? 1 : -1;
      mirror.visualSteps += step;
      mirror.angleIndex = ((mirror.visualSteps % 4) + 4) % 4;
      this.mirrorActions += 1;

      this.audio.playMirrorTurn(mirror.angleIndex, step);
      this.addRipple(mirror.x, mirror.y, 44, '#7be3ff');
      this.addFloatingLabel(mirror.x, mirror.y - 16, step > 0 ? '+45°' : '-45°', '#7be3ff');
      this.recomputeBeams();
    }

    rotateParabolic(parabola, direction = 1) {
      const step = direction >= 0 ? 1 : -1;
      parabola.visualSteps += step;
      parabola.angleIndex = ((parabola.visualSteps % 16) + 16) % 16;
      this.mirrorActions += 1;

      this.audio.playParabolicTurn(parabola.angleIndex % 8, step);
      this.addRipple(parabola.x, parabola.y, 50, '#ffd166');
      this.addFloatingLabel(
        parabola.x,
        parabola.y - 18,
        step > 0 ? '+22.5°' : '-22.5°',
        '#ffd166'
      );
      this.recomputeBeams();
    }

    toggleValve(valve, direction = 1) {
      if (Array.isArray(valve.targetMirrors) && valve.targetMirrors.length > 0) {
        const step = direction >= 0 ? 1 : -1;
        valve.active = !valve.active;
        valve.targetSpin = (valve.targetSpin || 0) + (step * Math.PI) / 4;
        this.addRipple(valve.x, valve.y, 46, '#ffd166');
        this.addFloatingLabel(
          valve.x,
          valve.y - 16,
          step > 0 ? 'SWITCH +45°' : 'SWITCH -45°',
          '#ffd166'
        );

        let rotatedCount = 0;
        for (let i = 0; i < valve.targetMirrors.length; i += 1) {
          const mirror = this.mirrors.find((m) => m.id === valve.targetMirrors[i]);
          if (mirror) {
            mirror.visualSteps += step;
            mirror.angleIndex = ((mirror.visualSteps % 4) + 4) % 4;
            this.addRipple(mirror.x, mirror.y, 48, '#7be3ff');
            this.addFloatingLabel(mirror.x, mirror.y - 16, step > 0 ? '+45°' : '-45°', '#7be3ff');
            rotatedCount += 1;
          }
        }

        if (rotatedCount > 0) {
          this.mirrorActions += 1;
          this.audio.playMirrorSwitch(rotatedCount, step);
          this.showToast(`Mirror rotated ${step > 0 ? '+45°' : '-45°'}`);
          this.recomputeBeams();
        }
        return;
      }

      valve.active = !valve.active;
      valve.spinAngle += 0.85;
      this.mirrorActions += 1;
      const shutter = this.shutters.find((s) => s.id === valve.targetShutter);
      if (shutter) {
        shutter.open = valve.active;
        this.audio.playSwitchToggle(valve.active);
        this.addRipple(valve.x, valve.y, 46, valve.active ? '#5eead4' : '#ff7b1c');
        this.addRipple(
          shutter.x + shutter.w / 2,
          shutter.y + shutter.h / 2,
          56,
          valve.active ? '#5eead4' : '#ff3547'
        );
        this.addFloatingLabel(
          valve.x,
          valve.y - 16,
          valve.active ? 'OPENED' : 'CLOSED',
          valve.active ? '#5eead4' : '#ffb347'
        );
        this.showToast(valve.active ? 'Blast Shutter Opened!' : 'Blast Shutter Closed');
        this.recomputeBeams();
      }
    }

    recomputeBeams(silent = false) {
      for (let i = 0; i < this.receptors.length; i += 1) {
        this.receptors[i].hitCount = 0;
        this.receptors[i].aligned = false;
        this.receptors[i].wrongBeamHit = false;
        this.receptors[i].totalRays =
          this.receptors[i].type === 'solar' ? CONFIG.SUNLIGHT_OFFSETS.length : 1;
        this.receptors[i].requiredRays = this.receptors[i].type === 'solar' ? 2 : 1;
        this.receptors[i].chargeRatio = 0;
      }

      for (let i = 0; i < this.parabolics.length; i += 1) {
        this.parabolics[i].litBySunlight = false;
      }

      for (let i = 0; i < this.slagCrusts.length; i += 1) {
        this.slagCrusts[i].beingHeated = false;
      }

      this.beams = [];
      this.focalHits = [];
      const solids = this.getSolidColliders();

      for (let i = 0; i < this.furnaces.length; i += 1) {
        const furnace = this.furnaces[i];
        const offsets = furnace.type === 'solar' ? CONFIG.SUNLIGHT_OFFSETS : [0];
        const perpX = -furnace.dirY;
        const perpY = furnace.dirX;

        for (let r = 0; r < offsets.length; r += 1) {
          const off = offsets[r];
          const ox = furnace.x + furnace.dirX * (furnace.radius + 2) + perpX * off;
          const oy = furnace.y + furnace.dirY * (furnace.radius + 2) + perpY * off;
          const segments = this.traceRay(ox, oy, furnace.dirX, furnace.dirY, furnace.type, solids);
          this.beams.push({
            type: furnace.type,
            isSubRay: offsets.length > 1 && off !== 0,
            segments,
          });
        }
      }

      for (let i = 0; i < this.receptors.length; i += 1) {
        const r = this.receptors[i];
        r.chargeRatio = Math.min(1, r.hitCount / r.requiredRays);
        r.aligned = r.hitCount >= r.requiredRays;

        if (silent && r.aligned) {
          r.powered = true;
          r.chargeLevel = 1;
          r.chargeProgress = 1;
        }
      }

      if (silent) {
        this.gate.open = this.receptors.length > 0 && this.receptors.every((r) => r.powered);
        this.gate.openProgress = this.gate.open ? 1 : 0;
      }
    }

    traceRay(startX, startY, startDirX, startDirY, beamType, solids) {
      const segments = [];
      let originX = startX;
      let originY = startY;
      let dirX = startDirX;
      let dirY = startDirY;
      let lastReflectorId = null;

      for (let bounce = 0; bounce < CONFIG.MAX_BEAM_BOUNCES; bounce += 1) {
        let closestT = Infinity;
        let hitKind = 'bounds';
        let hitObj = null;
        let hitMeta = null;

        const boundT = this.intersectRayBounds(originX, originY, dirX, dirY);
        if (boundT < closestT) {
          closestT = boundT;
          hitKind = 'bounds';
        }

        for (let i = 0; i < solids.length; i += 1) {
          const t = this.intersectRayRect(originX, originY, dirX, dirY, solids[i]);
          if (t !== null && t < closestT) {
            closestT = t;
            hitKind = solids[i].isSlag ? 'slag' : 'wall';
            hitObj = solids[i];
          }
        }

        for (let i = 0; i < this.receptors.length; i += 1) {
          const r = this.receptors[i];
          const t = this.intersectRayCircle(originX, originY, dirX, dirY, r.x, r.y, r.radius);
          if (t !== null && t < closestT) {
            closestT = t;
            hitKind = 'receptor';
            hitObj = r;
          }
        }

        for (let i = 0; i < this.mirrors.length; i += 1) {
          const m = this.mirrors[i];
          if (m.id === lastReflectorId) continue;
          const t = this.intersectRayCircle(originX, originY, dirX, dirY, m.x, m.y, 14);
          if (t !== null && t < closestT) {
            closestT = t;
            hitKind = 'mirror';
            hitObj = m;
          }
        }

        for (let i = 0; i < this.parabolics.length; i += 1) {
          const p = this.parabolics[i];
          if (p.id === lastReflectorId) continue;
          const hit = this.intersectRayParabola(originX, originY, dirX, dirY, p);
          if (hit && hit.t < closestT) {
            closestT = hit.t;
            hitKind = 'parabolic';
            hitObj = p;
            hitMeta = hit;
          }
        }

        if (!Number.isFinite(closestT)) break;

        let endX = originX + dirX * closestT;
        let endY = originY + dirY * closestT;
        if (hitKind === 'mirror') {
          endX = hitObj.x;
          endY = hitObj.y;
        }

        segments.push({ x1: originX, y1: originY, x2: endX, y2: endY, hitKind });

        if (hitKind === 'slag') {
          if (hitObj.meltable && beamType === 'solar') {
            hitObj.beingHeated = true;
          }
          break;
        }

        if (hitKind === 'receptor') {
          if (hitObj.type === beamType || hitObj.type === 'any') {
            hitObj.hitCount += 1;
          } else {
            hitObj.wrongBeamHit = true;
          }
          break;
        }

        if (hitKind === 'mirror') {
          const phi = (hitObj.angleIndex * Math.PI) / 4;
          let nx = -Math.sin(phi);
          let ny = Math.cos(phi);
          let dot = dirX * nx + dirY * ny;
          if (dot > 0) {
            nx = -nx;
            ny = -ny;
            dot = -dot;
          }
          if (Math.abs(dot) < 0.2) break;

          const rx = dirX - 2 * dot * nx;
          const ry = dirY - 2 * dot * ny;
          const len = Math.hypot(rx, ry) || 1;
          dirX = rx / len;
          dirY = ry / len;
          originX = hitObj.x;
          originY = hitObj.y;
          lastReflectorId = hitObj.id;
          continue;
        }

        if (hitKind === 'parabolic' && hitMeta) {
          // Ray struck convex brass backing: block cleanly
          if (!hitMeta.frontFace) {
            break;
          }

          hitObj.litBySunlight = true;
          const dot = dirX * hitMeta.nx + dirY * hitMeta.ny;
          const rx = dirX - 2 * dot * hitMeta.nx;
          const ry = dirY - 2 * dot * hitMeta.ny;
          const len = Math.hypot(rx, ry) || 1;
          dirX = rx / len;
          dirY = ry / len;
          originX = endX;
          originY = endY;
          lastReflectorId = hitObj.id;

          // Record focal point marker when dish receives sunlight
          const axisAngle = (hitObj.angleIndex * Math.PI) / 8;
          const depth = (hitObj.aperture * hitObj.aperture) / (4 * hitObj.focalLength);
          const vx = hitObj.x - Math.cos(axisAngle) * (depth * 0.5);
          const vy = hitObj.y - Math.sin(axisAngle) * (depth * 0.5);
          this.focalHits.push({
            x: vx + Math.cos(axisAngle) * hitObj.focalLength,
            y: vy + Math.sin(axisAngle) * hitObj.focalLength,
            type: beamType,
          });
          continue;
        }

        break;
      }

      return segments;
    }

    /**
     * Exact analytic intersection between a 2D ray and a finite parabolic reflector
     * u = v^2 / (4f), |v| <= aperture, returning hit distance t, world normal, and face flag.
     */
    intersectRayParabola(ox, oy, dx, dy, parabola) {
      const f = parabola.focalLength;
      const aperture = parabola.aperture;
      const angle = (parabola.angleIndex * Math.PI) / 8;
      const ax = Math.cos(angle);
      const ay = Math.sin(angle);
      const tx = -ay;
      const ty = ax;

      // Center the parabolic arc symmetrically over the carriage
      const depth = (aperture * aperture) / (4 * f);
      const vx = parabola.x - ax * (depth * 0.5);
      const vy = parabola.y - ay * (depth * 0.5);

      const relX = ox - vx;
      const relY = oy - vy;
      const ou = relX * ax + relY * ay;
      const ov = relX * tx + relY * ty;
      const du = dx * ax + dy * ay;
      const dv = dx * tx + dy * ty;

      const a = dv * dv;
      const b = 2 * ov * dv - 4 * f * du;
      const c = ov * ov - 4 * f * ou;

      const roots = [];
      if (Math.abs(a) < 1e-8) {
        if (Math.abs(b) > 1e-8) {
          roots.push(-c / b);
        }
      } else {
        const disc = b * b - 4 * a * c;
        if (disc >= 0) {
          const sqrtDisc = Math.sqrt(disc);
          roots.push((-b - sqrtDisc) / (2 * a));
          roots.push((-b + sqrtDisc) / (2 * a));
        }
      }

      roots.sort((r1, r2) => r1 - r2);
      for (let i = 0; i < roots.length; i += 1) {
        const t = roots[i];
        if (t <= 2) continue;

        const vHit = ov + t * dv;
        if (Math.abs(vHit) > aperture) continue;

        // Exact parabola surface normal pointing into concave focal interior
        const nu = 2 * f;
        const nv = -vHit;
        const nLen = Math.hypot(nu, nv) || 1;
        const lnu = nu / nLen;
        const lnv = nv / nLen;

        const nx = lnu * ax + lnv * tx;
        const ny = lnu * ay + lnv * ty;
        const frontFace = dx * nx + dy * ny < 0;

        return { t, nx, ny, frontFace };
      }

      return null;
    }

    intersectRayBounds(ox, oy, dx, dy) {
      const pad = CONFIG.WARD_PADDING;
      const minX = pad;
      const maxX = CONFIG.LOGICAL_WIDTH - pad;
      const minY = pad;
      const maxY = CONFIG.LOGICAL_HEIGHT - pad;

      let best = Infinity;
      if (dx > 0.0001) best = Math.min(best, (maxX - ox) / dx);
      if (dx < -0.0001) best = Math.min(best, (minX - ox) / dx);
      if (dy > 0.0001) best = Math.min(best, (maxY - oy) / dy);
      if (dy < -0.0001) best = Math.min(best, (minY - oy) / dy);
      return best > 0 ? best : Infinity;
    }

    intersectRayRect(ox, oy, dx, dy, rect) {
      const invDx = Math.abs(dx) > 1e-6 ? 1 / dx : 1e9;
      const invDy = Math.abs(dy) > 1e-6 ? 1 / dy : 1e9;

      const t1 = (rect.x - ox) * invDx;
      const t2 = (rect.x + rect.w - ox) * invDx;
      const t3 = (rect.y - oy) * invDy;
      const t4 = (rect.y + rect.h - oy) * invDy;

      const tmin = Math.max(Math.min(t1, t2), Math.min(t3, t4));
      const tmax = Math.min(Math.max(t1, t2), Math.max(t3, t4));

      if (tmax < 0 || tmin > tmax) return null;
      return tmin > 2 ? tmin : tmax > 2 ? tmax : null;
    }

    intersectRayCircle(ox, oy, dx, dy, cx, cy, r) {
      const fx = ox - cx;
      const fy = oy - cy;
      const b = 2 * (fx * dx + fy * dy);
      const c = fx * fx + fy * fy - r * r;
      const disc = b * b - 4 * c;
      if (disc < 0) return null;

      const sqrtDisc = Math.sqrt(disc);
      const t1 = (-b - sqrtDisc) / 2;
      const t2 = (-b + sqrtDisc) / 2;
      if (t1 > 2) return t1;
      if (t2 > 2) return t2;
      return null;
    }

    isPlayerAtOpenGate(player) {
      if (!this.gate.open) return false;
      const dist = Math.hypot(player.x - this.gate.x, player.y - this.gate.y);
      return dist <= this.gate.radius + player.radius * 0.4;
    }

    getSealProgress() {
      const powered = this.receptors.filter((r) => r.powered).length;
      return { powered, total: this.receptors.length };
    }

    getPuzzleProgress() {
      if (this.gate.open) return 100;
      const scores = [];
      for (let i = 0; i < this.receptors.length; i += 1) {
        scores.push(this.receptors[i].chargeProgress || 0);
      }
      for (let i = 0; i < this.slagCrusts.length; i += 1) {
        const s = this.slagCrusts[i];
        if (s.meltable) {
          scores.push(s.melted ? 1 : s.meltProgress || 0);
        }
      }
      for (let i = 0; i < this.shutters.length; i += 1) {
        scores.push(this.shutters[i].open ? 1 : 0);
      }
      if (scores.length === 0) return 0;
      const avg = scores.reduce((sum, val) => sum + val, 0) / scores.length;
      return Math.min(99, Math.round(avg * 100));
    }

    getActiveObjective() {
      if (this.gate.open) {
        return { text: 'All seals powered! Enter the unsealed Ward Gate.', gateOpen: true };
      }

      const tutorial = this.getTutorialStep();
      if (tutorial) {
        return { text: tutorial.text.replace(/^STEP \d+\/\d+ · /, ''), gateOpen: false };
      }

      const unmeltedSlag = this.slagCrusts.filter((s) => s.meltable && !s.melted).length;
      const closedShutters = this.shutters.filter((s) => !s.open).length;
      const seals = this.getSealProgress();

      if (unmeltedSlag > 0 && closedShutters > 0) {
        return {
          text: `Melt ${unmeltedSlag} slag crust${unmeltedSlag > 1 ? 's' : ''}, open ${closedShutters} shutter${closedShutters > 1 ? 's' : ''} & power ${seals.total} receivers.`,
          gateOpen: false,
        };
      }
      if (unmeltedSlag > 0) {
        return {
          text: `Focus sunlight onto ${unmeltedSlag} cooling slag crust${unmeltedSlag > 1 ? 's' : ''} & power ${seals.total} receivers.`,
          gateOpen: false,
        };
      }
      if (closedShutters > 0) {
        return {
          text: `Open ${closedShutters} blast shutter${closedShutters > 1 ? 's' : ''} via valve switches & power ${seals.total} receivers.`,
          gateOpen: false,
        };
      }
      return {
        text: `Align mirrors & parabolic dishes to charge all ${seals.total} optical receivers (${seals.powered}/${seals.total}).`,
        gateOpen: false,
      };
    }

    render(ctx, time, player, hoverTarget, moveTarget, grabbedParabolic) {
      this.renderHallFloor(ctx);
      this.renderMoltenMetals(ctx, time);
      this.renderCrucibleCoreBackdrop(ctx, time);
      this.renderPlatforms(ctx);
      this.renderParabolicRails(ctx);
      this.renderTutorialTargets(ctx, time);
      this.renderConduitLinks(ctx, time);
      this.renderReceiverConduits(ctx, time);
      this.renderValves(ctx, time, hoverTarget);
      this.renderGate(ctx, time, hoverTarget);
      this.renderWalls(ctx);
      this.renderSlagCrusts(ctx, time);
      this.renderMovingObstacles(ctx, time);
      this.renderShutters(ctx, time);
      this.renderBeams(ctx, time);
      this.renderFocalFlares(ctx, time);
      this.renderFurnaces(ctx, time);
      this.renderMirrors(ctx, time, player, hoverTarget);
      this.renderParabolics(ctx, time, player, hoverTarget, grabbedParabolic);
      this.renderReceptors(ctx, time);
      this.renderMoveTarget(ctx, time, moveTarget);
      this.renderEffects(ctx);
      this.renderHoverFeedback(ctx, time, player, hoverTarget);
      this.renderInteractionPrompt(ctx, player, hoverTarget, grabbedParabolic);
      this.renderTutorialBanner(ctx, time);
      this.renderToast(ctx);
    }

    renderHallFloor(ctx) {
      const pad = CONFIG.WARD_PADDING;
      const w = CONFIG.LOGICAL_WIDTH - pad * 2;
      const h = CONFIG.LOGICAL_HEIGHT - pad * 2;

      ctx.save();
      ctx.strokeStyle = 'rgba(212, 150, 58, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = CONFIG.GRID_SIZE; x < CONFIG.LOGICAL_WIDTH; x += CONFIG.GRID_SIZE) {
        ctx.moveTo(x, pad);
        ctx.lineTo(x, CONFIG.LOGICAL_HEIGHT - pad);
      }
      for (let y = CONFIG.GRID_SIZE; y < CONFIG.LOGICAL_HEIGHT; y += CONFIG.GRID_SIZE) {
        ctx.moveTo(pad, y);
        ctx.lineTo(CONFIG.LOGICAL_WIDTH - pad, y);
      }
      ctx.stroke();

      ctx.strokeStyle = 'rgba(212, 150, 58, 0.48)';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(pad, pad, w, h);
      ctx.restore();
    }

    renderMoltenMetals(ctx, time) {
      const pad = CONFIG.WARD_PADDING;
      const w = CONFIG.LOGICAL_WIDTH - pad * 2;
      const h = CONFIG.LOGICAL_HEIGHT - pad * 2;
      const t = this.reducedMotion ? time * 0.35 : time;
      const shimmer = 0.72 + Math.sin(t * 2.4) * 0.22;

      ctx.save();
      // Glowing molten perimeter smelter channels inside foundry wall border
      const riverGrad = ctx.createLinearGradient(pad, pad, pad + w, pad + h);
      riverGrad.addColorStop(0, `rgba(214, 48, 28, ${0.26 * shimmer})`);
      riverGrad.addColorStop(0.35, `rgba(255, 118, 30, ${0.34 * shimmer})`);
      riverGrad.addColorStop(0.7, `rgba(255, 200, 74, ${0.28 * shimmer})`);
      riverGrad.addColorStop(1, `rgba(230, 52, 42, ${0.26 * shimmer})`);

      ctx.strokeStyle = riverGrad;
      ctx.lineWidth = 8;
      ctx.strokeRect(pad + 5, pad + 5, w - 10, h - 10);

      // Animated molten convection beads along north/south perimeter channels
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i += 1) {
        const fracTop = ((t * 0.08 + i / 6) % 1 + 1) % 1;
        const fracBot = ((1 - t * 0.07 + i / 6) % 1 + 1) % 1;
        const tx = pad + 24 + fracTop * (w - 48);
        const bx = pad + 24 + fracBot * (w - 48);

        ctx.fillStyle = `rgba(255, 168, 64, ${0.32 * shimmer})`;
        ctx.beginPath();
        ctx.ellipse(tx, pad + 5, 18, 3, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.ellipse(bx, pad + h - 5, 18, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Under-platform glowing molten hearth spill glow
      for (let i = 0; i < this.platforms.length; i += 1) {
        const p = this.platforms[i];
        const wave = 0.65 + Math.sin(t * 2.1 + i * 1.3) * 0.25;
        const glow = ctx.createRadialGradient(
          p.x + p.w * 0.5,
          p.y + p.h * 0.5,
          12,
          p.x + p.w * 0.5,
          p.y + p.h * 0.5,
          Math.max(p.w, p.h) * 0.56
        );
        glow.addColorStop(0, `rgba(255, 124, 34, ${0.1 * wave})`);
        glow.addColorStop(0.6, `rgba(210, 46, 30, ${0.06 * wave})`);
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(p.x - 10, p.y - 10, p.w + 20, p.h + 20);
      }

      ctx.restore();
    }

    renderCrucibleCoreBackdrop(ctx, time) {
      if (!this.blueprint || !this.blueprint.ambientCore) return;
      const cx = this.gate.x;
      const cy = this.gate.y;
      const pulse = 0.78 + Math.sin(time * 2.8) * 0.22;

      ctx.save();
      const aura = ctx.createRadialGradient(cx, cy, 18, cx, cy, 240);
      aura.addColorStop(0, `rgba(255, 130, 38, ${0.24 * pulse})`);
      aura.addColorStop(0.45, `rgba(230, 52, 42, ${0.14 * pulse})`);
      aura.addColorStop(0.8, 'rgba(56, 189, 248, 0.05)');
      aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, 240, 0, Math.PI * 2);
      ctx.fill();

      // Diagonal magma & aether floor conduits radiating from core toward all 4 vault corners
      ctx.lineWidth = 2;
      for (let i = 0; i < this.receptors.length; i += 1) {
        const r = this.receptors[i];
        ctx.strokeStyle =
          r.type === 'aether'
            ? `rgba(56, 189, 248, ${0.16 * pulse})`
            : `rgba(255, 148, 48, ${0.18 * pulse})`;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(r.x, r.y);
        ctx.stroke();
      }

      // Concentric brass crucible furnace rings beneath the central core
      [68, 118, 168].forEach((radius, idx) => {
        ctx.strokeStyle =
          idx === 1
            ? `rgba(56, 189, 248, ${0.24 * pulse})`
            : `rgba(255, 184, 77, ${0.22 * pulse})`;
        ctx.lineWidth = 1.5;
        ctx.setLineDash(idx % 2 === 0 ? [12, 8] : [6, 10]);
        ctx.lineDashOffset = (idx % 2 === 0 ? -1 : 1) * time * (18 + idx * 6);
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.setLineDash([]);
      ctx.restore();
    }

    renderPlatforms(ctx) {
      ctx.save();
      for (let i = 0; i < this.platforms.length; i += 1) {
        const p = this.platforms[i];
        const grad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
        grad.addColorStop(0, 'rgba(42, 34, 44, 0.84)');
        grad.addColorStop(1, 'rgba(20, 17, 25, 0.88)');

        ctx.fillStyle = grad;
        ctx.fillRect(p.x, p.y, p.w, p.h);

        ctx.strokeStyle = 'rgba(255, 198, 112, 0.07)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let gx = p.x + 16; gx < p.x + p.w; gx += 18) {
          ctx.moveTo(gx, p.y + 4);
          ctx.lineTo(gx, p.y + p.h - 4);
        }
        ctx.stroke();

        ctx.strokeStyle = 'rgba(212, 150, 58, 0.42)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(p.x, p.y, p.w, p.h);

        ctx.fillStyle = 'rgba(255, 209, 102, 0.55)';
        [
          [p.x + 6, p.y + 6],
          [p.x + p.w - 6, p.y + 6],
          [p.x + 6, p.y + p.h - 6],
          [p.x + p.w - 6, p.y + p.h - 6],
        ].forEach(([rx, ry]) => {
          ctx.beginPath();
          ctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
          ctx.fill();
        });

        if (p.label) {
          ctx.fillStyle = 'rgba(255, 215, 150, 0.22)';
          ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
          ctx.fillText(p.label, p.x + 12, p.y + 18);
        }
      }
      ctx.restore();
    }

    renderParabolicRails(ctx) {
      ctx.save();
      for (let i = 0; i < this.parabolics.length; i += 1) {
        const p = this.parabolics[i];
        if (!p.rail) continue;
        const { x1, y1, x2, y2 } = p.rail;

        // Twin steel rail tracks with brass cross-ties
        ctx.strokeStyle = 'rgba(212, 150, 58, 0.35)';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        ctx.strokeStyle = '#141118';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        // End bumper stops
        [
          [x1, y1],
          [x2, y2],
        ].forEach(([bx, by]) => {
          ctx.fillStyle = '#d4963a';
          ctx.beginPath();
          ctx.arc(bx, by, 5, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      ctx.restore();
    }

    renderConduitLinks(ctx, time) {
      ctx.save();
      for (let i = 0; i < this.valves.length; i += 1) {
        const v = this.valves[i];

        if (Array.isArray(v.targetMirrors)) {
          for (let j = 0; j < v.targetMirrors.length; j += 1) {
            const m = this.mirrors.find((mr) => mr.id === v.targetMirrors[j]);
            if (!m) continue;
            ctx.strokeStyle = 'rgba(123, 227, 255, 0.42)';
            ctx.lineWidth = 2;
            ctx.setLineDash([6, 5]);
            ctx.lineDashOffset = -time * 22;
            ctx.beginPath();
            ctx.moveTo(v.x, v.y);
            ctx.lineTo(m.x, m.y);
            ctx.stroke();
          }
        }

        const s = this.shutters.find((sh) => sh.id === v.targetShutter);
        if (!s) continue;

        const sx = s.x + s.w / 2;
        const sy = s.y + s.h / 2;

        ctx.strokeStyle = v.active
          ? 'rgba(94, 234, 212, 0.42)'
          : 'rgba(255, 123, 28, 0.24)';
        ctx.lineWidth = v.active ? 2.4 : 1.6;
        ctx.setLineDash([8, 6]);
        ctx.lineDashOffset = v.active ? -time * 28 : 0;
        ctx.beginPath();
        ctx.moveTo(v.x, v.y);
        ctx.lineTo(sx, sy);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
    }

    renderWalls(ctx) {
      ctx.save();
      for (let i = 0; i < this.walls.length; i += 1) {
        const w = this.walls[i];
        const grad = ctx.createLinearGradient(w.x, w.y, w.x + w.w, w.y + w.h);
        if (w.style === 'boiler') {
          grad.addColorStop(0, '#5a3122');
          grad.addColorStop(0.5, '#2b1817');
          grad.addColorStop(1, '#140c0f');
        } else {
          grad.addColorStop(0, '#444b5a');
          grad.addColorStop(0.5, '#252935');
          grad.addColorStop(1, '#12141c');
        }

        ctx.fillStyle = grad;
        ctx.fillRect(w.x, w.y, w.w, w.h);

        ctx.strokeStyle = w.style === 'boiler' ? 'rgba(255, 132, 62, 0.6)' : 'rgba(148, 178, 214, 0.45)';
        ctx.lineWidth = 2;
        ctx.strokeRect(w.x, w.y, w.w, w.h);

        if (w.style === 'boiler') {
          ctx.fillStyle = 'rgba(255, 88, 36, 0.72)';
          ctx.fillRect(w.x + 8, w.y + w.h * 0.5 - 3, Math.max(8, w.w - 16), 6);
        }
      }
      ctx.restore();
    }

    renderSlagCrusts(ctx, time) {
      ctx.save();
      for (let i = 0; i < this.slagCrusts.length; i += 1) {
        const c = this.slagCrusts[i];
        if (c.melted) {
          // Faint cooled slag residue stain on floor
          ctx.strokeStyle = 'rgba(255, 123, 28, 0.2)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(c.x + 2, c.y + 2, c.w - 4, c.h - 4);
          ctx.setLineDash([]);
          continue;
        }

        const heat = c.meltProgress || 0;
        const pulse = 0.72 + Math.sin(time * (c.beingHeated ? 12 : 3.5) + i) * 0.22;

        // Craggy obsidian-slag crust body
        ctx.fillStyle = c.meltable ? '#241315' : '#18141a';
        ctx.beginPath();
        ctx.moveTo(c.x + 4, c.y);
        ctx.lineTo(c.x + c.w - 5, c.y + 2);
        ctx.lineTo(c.x + c.w, c.y + c.h * 0.45);
        ctx.lineTo(c.x + c.w - 3, c.y + c.h);
        ctx.lineTo(c.x + 6, c.y + c.h - 2);
        ctx.lineTo(c.x, c.y + c.h * 0.52);
        ctx.closePath();
        ctx.fill();

        // Crust rim glow (brightens white-orange as sunlight heats it)
        ctx.strokeStyle = c.meltable
          ? heat > 0.1
            ? `rgba(255, 224, 140, ${0.7 + heat * 0.3})`
            : `rgba(255, 123, 28, ${0.75 * pulse})`
          : `rgba(200, 50, 20, ${0.65 * pulse})`;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Internal molten magma fissures
        ctx.strokeStyle = c.meltable
          ? `rgba(255, ${Math.round(115 + heat * 135)}, ${Math.round(32 + heat * 180)}, ${0.65 + heat * 0.35})`
          : `rgba(255, 68, 30, ${0.5 * pulse})`;
        ctx.lineWidth = c.meltable ? 1.8 + heat * 1.4 : 1.5;
        ctx.beginPath();
        ctx.moveTo(c.x + 6, c.y + c.h * 0.25);
        ctx.lineTo(c.x + c.w * 0.48, c.y + c.h * 0.52);
        ctx.lineTo(c.x + c.w - 6, c.y + c.h * 0.32);
        ctx.moveTo(c.x + c.w * 0.48, c.y + c.h * 0.52);
        ctx.lineTo(c.x + c.w * 0.6, c.y + c.h * 0.84);
        ctx.stroke();

        // Heating progress bar when meltable slag crust is actively receiving sunlight
        if (c.meltable && heat > 0.02) {
          const barW = Math.max(36, c.w);
          const bx = c.x + c.w / 2 - barW / 2;
          const by = c.y - 12;
          ctx.fillStyle = 'rgba(10, 8, 12, 0.88)';
          ctx.fillRect(bx, by, barW, 5);
          ctx.fillStyle = '#ffd166';
          ctx.fillRect(bx, by, barW * heat, 5);
        }
      }
      ctx.restore();
    }

    renderMovingObstacles(ctx, time) {
      if (!this.movingObstacles || this.movingObstacles.length === 0) return;
      ctx.save();
      for (let i = 0; i < this.movingObstacles.length; i += 1) {
        const m = this.movingObstacles[i];

        // Overhead piston guide track
        ctx.strokeStyle = 'rgba(212, 150, 58, 0.28)';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(m.x1, m.y1);
        ctx.lineTo(m.x2, m.y2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(18, 16, 24, 0.85)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(m.x1, m.y1);
        ctx.lineTo(m.x2, m.y2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Piston / Active Slag Skimmer body
        const isSlag = m.style === 'slag';
        const pulse = 0.72 + Math.sin(time * (isSlag ? 8 : 6) + i * 1.4) * 0.24;
        const grad = ctx.createLinearGradient(m.x, m.y, m.x + m.w, m.y + m.h);
        if (isSlag) {
          grad.addColorStop(0, '#6a2416');
          grad.addColorStop(0.5, '#351419');
          grad.addColorStop(1, '#180c12');
        } else {
          grad.addColorStop(0, '#5a3928');
          grad.addColorStop(0.5, '#2d232b');
          grad.addColorStop(1, '#16131c');
        }

        ctx.fillStyle = grad;
        ctx.fillRect(m.x, m.y, m.w, m.h);

        ctx.strokeStyle = isSlag
          ? `rgba(255, 96, 38, ${0.92 * pulse})`
          : `rgba(255, 168, 76, ${0.85 * pulse})`;
        ctx.lineWidth = 2;
        ctx.strokeRect(m.x, m.y, m.w, m.h);

        // Inner hazard stripe & heated piston core
        ctx.fillStyle = isSlag ? `rgba(255, 68, 28, ${0.76 * pulse})` : `rgba(255, 110, 36, ${0.58 * pulse})`;
        if (m.w >= m.h) {
          ctx.fillRect(m.x + 6, m.y + m.h * 0.5 - 3, m.w - 12, 6);
        } else {
          ctx.fillRect(m.x + m.w * 0.5 - 3, m.y + 6, 6, m.h - 12);
        }

        // Brass corner rivets
        ctx.fillStyle = '#ffd166';
        [
          [m.x + 4, m.y + 4],
          [m.x + m.w - 4, m.y + 4],
          [m.x + 4, m.y + m.h - 4],
          [m.x + m.w - 4, m.y + m.h - 4],
        ].forEach(([rx, ry]) => {
          ctx.beginPath();
          ctx.arc(rx, ry, 1.8, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      ctx.restore();
    }

    renderShutters(ctx, time) {
      ctx.save();
      for (let i = 0; i < this.shutters.length; i += 1) {
        const s = this.shutters[i];
        const openFrac = s.slideProgress;

        ctx.strokeStyle = openFrac > 0.5 ? 'rgba(94, 234, 212, 0.42)' : 'rgba(255, 65, 75, 0.5)';
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(s.x, s.y, s.w, s.h);
        ctx.setLineDash([]);

        if (openFrac >= 0.98) continue;

        const pulse = 0.75 + Math.sin(time * 5) * 0.2;
        ctx.fillStyle = '#2d1519';
        ctx.strokeStyle = `rgba(255, 65, 75, ${0.88 * pulse})`;
        ctx.lineWidth = 2;

        if (s.w > s.h) {
          const leafW = (s.w / 2) * (1 - openFrac);
          ctx.fillRect(s.x, s.y, leafW, s.h);
          ctx.fillRect(s.x + s.w - leafW, s.y, leafW, s.h);
          ctx.strokeRect(s.x, s.y, leafW, s.h);
          ctx.strokeRect(s.x + s.w - leafW, s.y, leafW, s.h);
        } else {
          const leafH = (s.h / 2) * (1 - openFrac);
          ctx.fillRect(s.x, s.y, s.w, leafH);
          ctx.fillRect(s.x, s.y + s.h - leafH, s.w, leafH);
          ctx.strokeRect(s.x, s.y, s.w, leafH);
          ctx.strokeRect(s.x, s.y + s.h - leafH, s.w, leafH);
        }
      }
      ctx.restore();
    }

    renderValves(ctx, time, hoverTarget) {
      ctx.save();
      for (let i = 0; i < this.valves.length; i += 1) {
        const v = this.valves[i];
        const isMirrorSwitch = Array.isArray(v.targetMirrors) && v.targetMirrors.length > 0;
        const isHovered = hoverTarget && hoverTarget.kind === 'valve' && hoverTarget.item.id === v.id;
        const isBlue = v.color === 'aether';
        const glowColor = isMirrorSwitch
          ? 'rgba(123, 227, 255, 0.8)'
          : v.active
            ? 'rgba(94, 234, 212, 0.85)'
            : isBlue
              ? 'rgba(56, 189, 248, 0.7)'
              : 'rgba(255, 123, 28, 0.75)';

        if (v.glowProgress > 0.05 && !isMirrorSwitch) {
          ctx.beginPath();
          ctx.arc(v.x, v.y, v.radius + 10, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(94, 234, 212, ${0.18 * v.glowProgress})`;
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(v.x, v.y, v.radius + 5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(18, 14, 20, 0.92)';
        ctx.fill();
        ctx.lineWidth = isHovered ? 2.6 : 2;
        ctx.strokeStyle = isHovered ? '#ffffff' : glowColor;
        ctx.stroke();

        ctx.save();
        ctx.translate(v.x, v.y);
        ctx.rotate(v.spinAngle);

        if (isMirrorSwitch) {
          // 45-degree brass gear dial indicator
          ctx.strokeStyle = '#ffd166';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, 0, v.radius * 0.68, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = '#7be3ff';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(-v.radius * 0.45, 0);
          ctx.lineTo(v.radius * 0.45, 0);
          ctx.moveTo(0, -v.radius * 0.45);
          ctx.lineTo(0, v.radius * 0.45);
          ctx.stroke();
        } else {
          ctx.strokeStyle = v.active ? '#5eead4' : '#ffd166';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, v.radius * 0.65, 0, Math.PI * 2);
          ctx.moveTo(-v.radius * 0.65, 0);
          ctx.lineTo(v.radius * 0.65, 0);
          ctx.moveTo(0, -v.radius * 0.65);
          ctx.lineTo(0, v.radius * 0.65);
          ctx.stroke();
        }
        ctx.restore();

        ctx.fillStyle = isMirrorSwitch ? '#7be3ff' : 'rgba(255, 240, 200, 0.8)';
        ctx.font = '600 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(
          isMirrorSwitch ? '45° TURN' : v.active ? 'OPEN' : 'SWITCH',
          v.x,
          v.y + v.radius + 15
        );
      }
      ctx.restore();
    }

    renderFurnaces(ctx, time) {
      const t = this.reducedMotion ? time * 0.35 : time;
      ctx.save();
      for (let i = 0; i < this.furnaces.length; i += 1) {
        const f = this.furnaces[i];
        const palette = BEAM_COLORS[f.type] || BEAM_COLORS.solar;
        const pulse = 1 + Math.sin(t * 5 + i) * 0.1;
        const isAether = f.type === 'aether';

        // Outer volumetric furnace halo
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const aura = ctx.createRadialGradient(f.x, f.y, 4, f.x, f.y, f.radius * 2.2 * pulse);
        aura.addColorStop(0, palette.spark);
        aura.addColorStop(0.38, palette.outer);
        aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius * 2.2 * pulse, 0, Math.PI * 2);
        ctx.fill();

        // Swirling furnace flame tongues around crucible rim
        const emitAngle = Math.atan2(f.dirY, f.dirX);
        for (let fl = 0; fl < 4; fl += 1) {
          const swing = Math.sin(t * 8.5 + fl * 1.6 + i) * 0.28;
          const a = emitAngle + (fl - 1.5) * 0.34 + swing;
          const reach = f.radius * (1.2 + (fl % 2) * 0.26) * pulse;
          ctx.fillStyle = isAether
            ? fl % 2 === 0
              ? 'rgba(56, 189, 248, 0.38)'
              : 'rgba(186, 244, 255, 0.28)'
            : fl % 2 === 0
              ? 'rgba(255, 110, 28, 0.42)'
              : 'rgba(255, 209, 102, 0.32)';
          ctx.beginPath();
          ctx.moveTo(f.x, f.y);
          ctx.quadraticCurveTo(
            f.x + Math.cos(a - 0.32) * reach * 0.65,
            f.y + Math.sin(a - 0.32) * reach * 0.65,
            f.x + Math.cos(a) * reach,
            f.y + Math.sin(a) * reach
          );
          ctx.quadraticCurveTo(
            f.x + Math.cos(a + 0.32) * reach * 0.65,
            f.y + Math.sin(a + 0.32) * reach * 0.65,
            f.x,
            f.y
          );
          ctx.fill();
        }
        ctx.restore();

        // Heavy cast-iron furnace shell
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#1b1318';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#d4963a';
        ctx.stroke();

        // Rotating segmented brass aperture ring
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(t * 0.75 + i);
        ctx.strokeStyle = isAether ? 'rgba(123, 227, 255, 0.55)' : 'rgba(255, 198, 92, 0.55)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, f.radius * 0.78, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Living incandescent furnace heart
        const heartGrad = ctx.createRadialGradient(f.x, f.y, 1, f.x, f.y, f.radius * 0.62);
        heartGrad.addColorStop(0, '#ffffff');
        heartGrad.addColorStop(0.45, palette.core);
        heartGrad.addColorStop(1, palette.mid);
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius * 0.58 * (0.94 + Math.sin(t * 11 + i) * 0.06), 0, Math.PI * 2);
        ctx.fillStyle = heartGrad;
        ctx.fill();

        const nx = f.x + f.dirX * (f.radius - 2);
        const ny = f.y + f.dirY * (f.radius - 2);
        ctx.beginPath();
        ctx.arc(nx, ny, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = palette.core;
        ctx.fill();
      }
      ctx.restore();
    }

    renderBeams(ctx, time) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const motionSpeed = this.reducedMotion ? 0.35 : 1;

      for (let i = 0; i < this.beams.length; i += 1) {
        const beam = this.beams[i];
        const pal = BEAM_COLORS[beam.type] || BEAM_COLORS.solar;
        const flicker = this.reducedMotion ? 0.95 : 0.88 + Math.sin(time * 16 + i) * 0.12;
        const widthScale = beam.isSubRay ? 0.62 : 1;

        for (let s = 0; s < beam.segments.length; s += 1) {
          const seg = beam.segments[s];
          const dx = seg.x2 - seg.x1;
          const dy = seg.y2 - seg.y1;
          const len = Math.hypot(dx, dy);
          if (len < 1) continue;

          const ux = dx / len;
          const uy = dy / len;
          const angle = Math.atan2(dy, dx);

          // 1. Wide volumetric atmospheric sunlight haze on primary beams
          if (!beam.isSubRay) {
            ctx.strokeStyle = pal.haze;
            ctx.lineWidth = 22 * flicker;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(seg.x1, seg.y1);
            ctx.lineTo(seg.x2, seg.y2);
            ctx.stroke();
          }

          // 2. Outer warm/cool bloom
          ctx.strokeStyle = pal.outer;
          ctx.lineWidth = 10 * flicker * widthScale;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(seg.x1, seg.y1);
          ctx.lineTo(seg.x2, seg.y2);
          ctx.stroke();

          // 3. Radiant mid beam
          ctx.strokeStyle = pal.mid;
          ctx.lineWidth = 4.2 * widthScale;
          ctx.beginPath();
          ctx.moveTo(seg.x1, seg.y1);
          ctx.lineTo(seg.x2, seg.y2);
          ctx.stroke();

          // 4. White-gold core
          ctx.strokeStyle = pal.core;
          ctx.lineWidth = 1.8 * widthScale;
          ctx.beginPath();
          ctx.moveTo(seg.x1, seg.y1);
          ctx.lineTo(seg.x2, seg.y2);
          ctx.stroke();

          // 5. Shimmering animated energy stream along the beam
          ctx.save();
          ctx.strokeStyle = '#ffffff';
          ctx.globalAlpha = 0.42 * widthScale;
          ctx.lineWidth = 2.2 * widthScale;
          ctx.setLineDash([12, 22]);
          ctx.lineDashOffset = -time * 110 * motionSpeed;
          ctx.beginPath();
          ctx.moveTo(seg.x1, seg.y1);
          ctx.lineTo(seg.x2, seg.y2);
          ctx.stroke();
          ctx.restore();

          // 6. Traveling glowing light-trail photon packets
          if (len > 36) {
            const pulseCount = Math.max(1, Math.min(3, Math.floor(len / 130) + 1));
            for (let p = 0; p < pulseCount; p += 1) {
              const frac = ((time * 0.65 * motionSpeed + p / pulseCount + s * 0.19) % 1 + 1) % 1;
              const px = seg.x1 + dx * frac;
              const py = seg.y1 + dy * frac;
              const trailLen = Math.min(26, frac * len);

              const trailGrad = ctx.createLinearGradient(
                px - ux * trailLen,
                py - uy * trailLen,
                px,
                py
              );
              trailGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
              trailGrad.addColorStop(1, pal.core);

              ctx.strokeStyle = trailGrad;
              ctx.lineWidth = 3.6 * widthScale;
              ctx.beginPath();
              ctx.moveTo(px - ux * trailLen, py - uy * trailLen);
              ctx.lineTo(px, py);
              ctx.stroke();

              ctx.fillStyle = '#ffffff';
              ctx.beginPath();
              ctx.arc(px, py, 2.4 * widthScale, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // 7. Visual light-direction chevrons along primary beams
          if (!beam.isSubRay && len > 40) {
            const spacing = 76;
            const count = Math.ceil(len / spacing);
            const drift = (time * 32 * motionSpeed) % spacing;

            for (let c = 0; c < count; c += 1) {
              const distAlong = drift + c * spacing;
              if (distAlong < 18 || distAlong > len - 18) continue;

              const cx = seg.x1 + ux * distAlong;
              const cy = seg.y1 + uy * distAlong;
              const edgeFade = Math.min(1, (distAlong - 14) / 16, (len - 14 - distAlong) / 16);
              const chevronAlpha = edgeFade * (0.7 + Math.sin(time * 6 + c) * 0.2);

              ctx.save();
              ctx.translate(cx, cy);
              ctx.rotate(angle);
              ctx.strokeStyle = pal.core;
              ctx.globalAlpha = chevronAlpha;
              ctx.lineWidth = 1.8;
              ctx.lineJoin = 'round';
              ctx.beginPath();
              ctx.moveTo(-5, -5);
              ctx.lineTo(3, 0);
              ctx.lineTo(-5, 5);
              ctx.stroke();
              ctx.restore();
            }
          }

          // 8. Reflection starbursts & impact glow effects
          if (seg.hitKind === 'mirror' || seg.hitKind === 'parabolic') {
            const starSize = (seg.hitKind === 'parabolic' ? 12 : 10) * flicker * widthScale;
            ctx.save();
            ctx.translate(seg.x2, seg.y2);
            ctx.rotate(time * 0.9 * motionSpeed + s);

            ctx.fillStyle = pal.outer;
            ctx.beginPath();
            ctx.arc(0, 0, starSize * 0.8, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.6 * widthScale;
            ctx.beginPath();
            ctx.moveTo(-starSize, 0);
            ctx.lineTo(starSize, 0);
            ctx.moveTo(0, -starSize);
            ctx.lineTo(0, starSize);
            ctx.stroke();
            ctx.restore();
          } else {
            ctx.fillStyle = pal.spark;
            ctx.beginPath();
            ctx.arc(seg.x2, seg.y2, 5 * flicker * widthScale, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 9. Drifting sunbeam dust motes with glowing trails
      for (let i = 0; i < this.beamMotes.length; i += 1) {
        const m = this.beamMotes[i];
        const pal = BEAM_COLORS[m.type] || BEAM_COLORS.solar;
        const progress = m.life / m.maxLife;
        const alpha = Math.sin(progress * Math.PI) * 0.85;
        if (alpha <= 0.02) continue;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = pal.spark;
        ctx.lineWidth = m.size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(m.x - m.vx * 0.07, m.y - m.vy * 0.07);
        ctx.lineTo(m.x, m.y);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    }

    renderFocalFlares(ctx, time) {
      if (this.focalHits.length === 0) return;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < this.focalHits.length; i += 1) {
        const fh = this.focalHits[i];
        const pal = BEAM_COLORS[fh.type] || BEAM_COLORS.solar;
        const pulse = 1 + Math.sin(time * 10 + i) * 0.18;

        ctx.fillStyle = pal.outer;
        ctx.beginPath();
        ctx.arc(fh.x, fh.y, 11 * pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = pal.core;
        ctx.beginPath();
        ctx.arc(fh.x, fh.y, 3.2 * pulse, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    renderMirrors(ctx, time, player, hoverTarget) {
      const nearest = this.findNearestMirror(player.x, player.y, CONFIG.INTERACT_RADIUS);

      ctx.save();
      for (let i = 0; i < this.mirrors.length; i += 1) {
        const m = this.mirrors[i];
        const isHighlighted = nearest && nearest.id === m.id;
        const isHovered = hoverTarget && hoverTarget.kind === 'mirror' && hoverTarget.item.id === m.id;
        const phi = m.displayAngle;

        ctx.beginPath();
        ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#18141c';
        ctx.fill();
        ctx.lineWidth = isHighlighted || isHovered ? 2.5 : 1.5;
        ctx.strokeStyle = isHovered ? '#ffffff' : isHighlighted ? '#7be3ff' : 'rgba(212, 150, 58, 0.72)';
        ctx.stroke();

        if (isHighlighted || isHovered) {
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.radius + 6 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
          ctx.strokeStyle = isHovered ? 'rgba(255, 224, 140, 0.6)' : 'rgba(123, 227, 255, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        const len = 14;
        const dx = Math.cos(phi) * len;
        const dy = Math.sin(phi) * len;

        ctx.lineCap = 'round';
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.moveTo(m.x - dx, m.y - dy);
        ctx.lineTo(m.x + dx, m.y + dy);
        ctx.stroke();

        ctx.strokeStyle = '#e6fbff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(m.x - dx, m.y - dy);
        ctx.lineTo(m.x + dx, m.y + dy);
        ctx.stroke();
      }
      ctx.restore();
    }

    renderParabolics(ctx, time, player, hoverTarget, grabbedParabolic) {
      const nearest = this.findNearestParabolic(player.x, player.y, CONFIG.INTERACT_RADIUS);

      ctx.save();
      for (let i = 0; i < this.parabolics.length; i += 1) {
        const p = this.parabolics[i];
        const isHovered = hoverTarget && hoverTarget.kind === 'parabolic' && hoverTarget.item.id === p.id;
        const isGrabbed = grabbedParabolic && grabbedParabolic.id === p.id;
        const isHighlighted = (nearest && nearest.id === p.id) || isGrabbed;

        const angle = p.displayAngle;
        const f = p.focalLength;
        const aperture = p.aperture;
        const depth = (aperture * aperture) / (4 * f);

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(angle);

        // Wheeled brass carriage base
        ctx.beginPath();
        ctx.arc(0, 0, p.radius - 2, 0, Math.PI * 2);
        ctx.fillStyle = isGrabbed ? 'rgba(56, 40, 22, 0.95)' : 'rgba(24, 18, 22, 0.92)';
        ctx.fill();
        ctx.lineWidth = isGrabbed || isHovered ? 2.5 : 1.6;
        ctx.strokeStyle = isGrabbed
          ? '#ffd166'
          : isHovered
            ? '#ffffff'
            : isHighlighted
              ? '#7be3ff'
              : 'rgba(212, 150, 58, 0.72)';
        ctx.stroke();

        // Corner carriage wheels
        ctx.fillStyle = '#c88b36';
        [
          [-10, -p.radius + 2],
          [10, -p.radius + 2],
          [-10, p.radius - 2],
          [10, p.radius - 2],
        ].forEach(([wx, wy]) => {
          ctx.fillRect(wx - 4, wy - 2, 8, 4);
        });

        // Subtle focal axis & focal point guide when hovered, grabbed, or nearby
        if (isHovered || isGrabbed || isHighlighted) {
          ctx.strokeStyle = 'rgba(255, 209, 102, 0.34)';
          ctx.lineWidth = 1.2;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(-depth * 0.5, 0);
          ctx.lineTo(f * 0.55, 0);
          ctx.stroke();
          ctx.setLineDash([]);

          // Aim direction chevron
          ctx.fillStyle = '#ffd166';
          ctx.beginPath();
          ctx.moveTo(f * 0.55 + 6, 0);
          ctx.lineTo(f * 0.55 - 2, -4);
          ctx.lineTo(f * 0.55 - 2, 4);
          ctx.closePath();
          ctx.fill();
        }

        // Exact parabolic curve sampled in local coordinates around carriage center
        const steps = 16;
        const drawParabolaPath = (uOffset) => {
          ctx.beginPath();
          for (let s = 0; s <= steps; s += 1) {
            const v = -aperture + (2 * aperture * s) / steps;
            const u = (v * v) / (4 * f) - depth * 0.5 + uOffset;
            if (s === 0) ctx.moveTo(u, v);
            else ctx.lineTo(u, v);
          }
        };

        // Heavy brass backing shell
        ctx.lineCap = 'round';
        drawParabolaPath(-4);
        ctx.strokeStyle = '#9c6222';
        ctx.lineWidth = 8;
        ctx.stroke();

        // Gold parabolic frame
        drawParabolaPath(0);
        ctx.strokeStyle = p.litBySunlight ? '#ffe08a' : '#d4963a';
        ctx.lineWidth = 6;
        ctx.stroke();

        // Specular reflective inner dish lining
        drawParabolaPath(1.2);
        ctx.strokeStyle = p.litBySunlight ? '#ffffff' : '#bceeff';
        ctx.lineWidth = 2.6;
        ctx.stroke();

        ctx.restore();

        if (isGrabbed) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius + 7 + Math.sin(time * 8) * 2, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(255, 209, 102, 0.72)';
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    renderReceiverConduits(ctx, time) {
      ctx.save();
      for (let i = 0; i < this.receptors.length; i += 1) {
        const r = this.receptors[i];
        const pal = BEAM_COLORS[r.type] || BEAM_COLORS.solar;

        ctx.strokeStyle = r.powered
          ? 'rgba(94, 234, 212, 0.55)'
          : r.chargeLevel > 0.1
            ? pal.outer
            : 'rgba(212, 150, 58, 0.16)';
        ctx.lineWidth = r.powered ? 2.6 : 1.5;
        ctx.setLineDash([7, 6]);
        ctx.lineDashOffset = r.powered ? -time * 38 : r.aligned ? -time * 18 : 0;
        ctx.beginPath();
        ctx.moveTo(r.x, r.y);
        ctx.lineTo(this.gate.x, this.gate.y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
    }

    renderReceptors(ctx, time) {
      ctx.save();
      for (let i = 0; i < this.receptors.length; i += 1) {
        const r = this.receptors[i];
        const pal = BEAM_COLORS[r.type] || BEAM_COLORS.solar;
        const pulse = r.powered ? 1 + Math.sin(time * 7) * 0.14 : 1;

        // Outer ambient bloom proportional to charge
        if (r.chargeProgress > 0.04) {
          ctx.beginPath();
          ctx.arc(r.x, r.y, r.radius * (1.2 + 0.85 * r.chargeProgress) * pulse, 0, Math.PI * 2);
          ctx.fillStyle = pal.outer;
          ctx.globalAlpha = r.chargeProgress;
          ctx.fill();
          ctx.globalAlpha = 1;
        }

        // Rotating 8-ray solar corona when charged
        if (r.powered) {
          ctx.save();
          ctx.translate(r.x, r.y);
          ctx.rotate(time * 0.65);
          ctx.strokeStyle = pal.spark;
          ctx.globalAlpha = 0.72;
          ctx.lineWidth = 1.8;
          for (let ray = 0; ray < 8; ray += 1) {
            const a = (ray * Math.PI) / 4;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * (r.radius + 5), Math.sin(a) * (r.radius + 5));
            ctx.lineTo(Math.cos(a) * (r.radius + 12), Math.sin(a) * (r.radius + 12));
            ctx.stroke();
          }
          ctx.restore();
        }

        // Circular steampunk charge gauge ring
        const ringR = r.radius + 6;
        ctx.beginPath();
        ctx.arc(r.x, r.y, ringR, 0, Math.PI * 2);
        ctx.strokeStyle = r.wrongBeamHit
          ? 'rgba(255, 53, 71, 0.65)'
          : 'rgba(212, 150, 58, 0.28)';
        ctx.lineWidth = 3;
        ctx.stroke();

        if (r.chargeProgress > 0.01) {
          ctx.beginPath();
          ctx.arc(
            r.x,
            r.y,
            ringR,
            -Math.PI / 2,
            -Math.PI / 2 + Math.PI * 2 * r.chargeProgress
          );
          ctx.strokeStyle = r.powered ? '#5eead4' : pal.mid;
          ctx.lineWidth = 3.2;
          ctx.lineCap = 'round';
          ctx.stroke();
        }

        // Diamond crystal seal core
        ctx.save();
        ctx.translate(r.x, r.y);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = r.powered ? pal.core : r.hitCount > 0 ? pal.mid : '#16121b';
        ctx.strokeStyle = r.powered
          ? '#5eead4'
          : r.wrongBeamHit
            ? '#ff3547'
            : 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 2.4;
        const s = r.radius * 1.1;
        ctx.fillRect(-s / 2, -s / 2, s, s);
        ctx.strokeRect(-s / 2, -s / 2, s, s);
        ctx.restore();

        // Ray-alignment indicator pips above receiver
        if (r.requiredRays > 1) {
          const pipGap = 10;
          const startPx = r.x - ((r.requiredRays - 1) * pipGap) / 2;
          for (let p = 0; p < r.requiredRays; p += 1) {
            const lit = p < r.hitCount;
            ctx.beginPath();
            ctx.arc(startPx + p * pipGap, r.y - ringR - 8, 3, 0, Math.PI * 2);
            ctx.fillStyle = lit ? pal.core : 'rgba(255, 255, 255, 0.16)';
            ctx.fill();
            ctx.strokeStyle = lit ? pal.mid : 'rgba(212, 150, 58, 0.45)';
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }

        const pct = Math.round(r.chargeProgress * 100);
        let statusText = pal.label;
        if (r.powered) statusText = 'CHARGED 100%';
        else if (r.wrongBeamHit && r.hitCount === 0) statusText = 'WRONG BEAM';
        else if (r.aligned) statusText = `CHARGING ${pct}%`;
        else if (r.hitCount > 0) statusText = `${r.hitCount}/${r.requiredRays} RAYS`;

        ctx.fillStyle = r.powered
          ? '#5eead4'
          : r.wrongBeamHit && r.hitCount === 0
            ? '#ff6b78'
            : r.aligned
              ? '#ffd166'
              : 'rgba(255, 230, 190, 0.72)';
        ctx.font = '700 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(statusText, r.x, r.y + r.radius + 17);
      }
      ctx.restore();
    }

    renderGate(ctx, time, hoverTarget) {
      const g = this.gate;
      const isHovered = hoverTarget && hoverTarget.kind === 'gate';
      ctx.save();

      if (g.openProgress > 0.04) {
        const pulse = 1 + Math.sin(time * 5) * 0.1;
        const portalR = g.radius * (1.1 + 0.65 * g.openProgress) * pulse;
        const portal = ctx.createRadialGradient(g.x, g.y, 4, g.x, g.y, portalR);
        portal.addColorStop(0, '#ffffff');
        portal.addColorStop(0.35, '#5eead4');
        portal.addColorStop(0.7, 'rgba(56, 189, 248, 0.55)');
        portal.addColorStop(1, 'rgba(37, 99, 235, 0)');
        ctx.fillStyle = portal;
        ctx.globalAlpha = g.openProgress;
        ctx.beginPath();
        ctx.arc(g.x, g.y, portalR, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      ctx.beginPath();
      ctx.arc(g.x, g.y, g.radius, 0, Math.PI * 2);
      ctx.fillStyle = g.open ? 'rgba(18, 42, 52, 0.82)' : 'rgba(20, 14, 18, 0.9)';
      ctx.fill();
      ctx.lineWidth = isHovered ? 3.5 : 3;
      ctx.strokeStyle = g.open ? '#5eead4' : isHovered ? '#ffd166' : 'rgba(212, 150, 58, 0.5)';
      ctx.stroke();

      ctx.fillStyle = g.open ? '#e0f2fe' : 'rgba(212, 150, 58, 0.78)';
      ctx.font = '700 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(g.open ? 'EXIT GATE' : 'LOCKED', g.x, g.y + g.radius + 14);
      ctx.restore();
    }

    renderMoveTarget(ctx, time, moveTarget) {
      if (!moveTarget) return;

      ctx.save();
      const pulse = 0.85 + Math.sin(time * 8) * 0.15;
      ctx.strokeStyle = moveTarget.interact ? 'rgba(123, 227, 255, 0.85)' : 'rgba(255, 209, 102, 0.78)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(moveTarget.x, moveTarget.y, 14 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    renderEffects(ctx) {
      ctx.save();

      // Sparkling particles (twinkling 4-point star flares)
      if (this.sparkles.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < this.sparkles.length; i += 1) {
          const sp = this.sparkles[i];
          const progress = sp.life / sp.maxLife;
          const alpha = Math.sin(progress * Math.PI);
          if (alpha <= 0.02) continue;
          const r = sp.size * (0.65 + alpha * 0.65);

          ctx.save();
          ctx.translate(sp.x, sp.y);
          ctx.rotate(sp.spin);
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = sp.color;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(-r * 1.45, 0);
          ctx.lineTo(r * 1.45, 0);
          ctx.moveTo(0, -r * 1.45);
          ctx.lineTo(0, r * 1.45);
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(1, r * 0.36), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }

      for (let i = 0; i < this.ripples.length; i += 1) {
        const rp = this.ripples[i];
        ctx.strokeStyle = rp.color;
        ctx.globalAlpha = Math.max(0, rp.alpha);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.textAlign = 'center';
      for (let i = 0; i < this.floatingLabels.length; i += 1) {
        const lbl = this.floatingLabels[i];
        const alpha = Math.max(0, 1 - lbl.life / lbl.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = lbl.color;
        ctx.fillText(lbl.text, lbl.x, lbl.y);
      }

      // Smooth golden-aether ward entry fade transition
      if (this.wardTransition > 0.01) {
        const transGrad = ctx.createRadialGradient(
          CONFIG.LOGICAL_WIDTH * 0.5,
          CONFIG.LOGICAL_HEIGHT * 0.5,
          30,
          CONFIG.LOGICAL_WIDTH * 0.5,
          CONFIG.LOGICAL_HEIGHT * 0.5,
          CONFIG.LOGICAL_WIDTH * 0.65
        );
        transGrad.addColorStop(0, `rgba(255, 226, 150, ${0.18 * this.wardTransition})`);
        transGrad.addColorStop(0.55, `rgba(56, 189, 248, ${0.12 * this.wardTransition})`);
        transGrad.addColorStop(1, `rgba(12, 8, 14, ${0.65 * this.wardTransition})`);
        ctx.fillStyle = transGrad;
        ctx.fillRect(0, 0, CONFIG.LOGICAL_WIDTH, CONFIG.LOGICAL_HEIGHT);
      }

      ctx.restore();
    }

    renderHoverFeedback(ctx, time, player, hoverTarget) {
      if (!hoverTarget) return;
      const { kind, item } = hoverTarget;

      let cx = item.x;
      let cy = item.y;
      let label = '';

      if (kind === 'parabolic') {
        const deg = (item.angleIndex * 22.5).toFixed(1).replace(/\.0$/, '');
        const mode = item.rail ? 'Rail Dish' : 'Mobile Dish';
        label = `${mode} (${deg}°) • Drag to move • Click/Scroll or [E]/[Q] to aim`;
      } else if (kind === 'mirror') {
        const dist = Math.hypot(player.x - item.x, player.y - item.y);
        const deg = item.angleIndex * 45;
        if (item.linkedSwitchId) {
          label = `Mirror (${deg}°) • Activate connected Switch to rotate 45°`;
        } else {
          label =
            dist <= CONFIG.CLICK_INTERACT_RADIUS
              ? `Mirror (${deg}°) • Click/Scroll or [E]/[Q]`
              : `Mirror (${deg}°) • Click to approach & turn`;
        }
      } else if (kind === 'valve') {
        const dist = Math.hypot(player.x - item.x, player.y - item.y);
        if (Array.isArray(item.targetMirrors)) {
          const count = item.targetMirrors.length;
          const prefix = count > 1 ? `Coupled Mirror Switch (${count}x)` : 'Mirror Switch';
          label =
            dist <= CONFIG.CLICK_INTERACT_RADIUS
              ? `${prefix} • Step, Click, or [E]/[Q] to turn ±45°`
              : `${prefix} • Click to approach & turn 45°`;
        } else {
          label =
            dist <= CONFIG.CLICK_INTERACT_RADIUS
              ? `Shutter Switch (${item.active ? 'OPEN' : 'CLOSED'}) • Click or [E]`
              : `Shutter Switch (${item.active ? 'OPEN' : 'CLOSED'}) • Click to approach`;
        }
      } else if (kind === 'shutter') {
        cx = item.x + item.w / 2;
        cy = item.y + item.h / 2;
        label = item.open ? 'Blast Shutter • Open' : 'Blast Shutter • Controlled by Switch';
      } else if (kind === 'slag') {
        cx = item.x + item.w / 2;
        cy = item.y + item.h / 2;
        if (item.meltable) {
          const pct = Math.round((item.meltProgress || 0) * 100);
          label =
            pct > 0
              ? `Cooling Slag Crust (Melting ${pct}%) • Keep sunlight focused`
              : 'Cooling Slag Crust • Focus golden sunlight to melt';
        } else {
          label = 'Hardened Slag Crust • Blocks sunlight and movement';
        }
      } else if (kind === 'movingObstacle') {
        cx = item.cx;
        cy = item.cy;
        label =
          item.style === 'slag'
            ? 'Active Molten Slag Skimmer • Periodically sweeps beam path'
            : 'Oscillating Piston Baffle • Periodically blocks beams and passage';
      } else if (kind === 'receptor') {
        const pal = BEAM_COLORS[item.type] || BEAM_COLORS.solar;
        const pct = Math.round(item.chargeProgress * 100);
        label = item.powered
          ? `${pal.label} Receiver (100%) • Click or [E] for Resonance Surge`
          : `${pal.label} Receiver (${item.hitCount}/${item.requiredRays} rays, ${pct}%) • Click or [E] to ping`;
      } else if (kind === 'gate') {
        label = item.open ? 'Ward Gate • Step inside to clear' : 'Ward Gate • Power all seals first';
      } else if (kind === 'furnace') {
        const pal = BEAM_COLORS[item.type] || BEAM_COLORS.solar;
        label = `${pal.label} Furnace Emitter`;
      }

      if (!label) return;

      ctx.save();
      if (kind === 'mirror' || kind === 'valve' || kind === 'parabolic') {
        ctx.strokeStyle = kind === 'parabolic' ? 'rgba(255, 209, 102, 0.36)' : 'rgba(123, 227, 255, 0.25)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(cx, cy, 30 + Math.sin(time * 5) * 1.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      const tw = ctx.measureText(label).width;
      const boxW = tw + 18;
      const boxH = 22;
      const bx = Math.max(18, Math.min(CONFIG.LOGICAL_WIDTH - boxW - 18, cx - boxW / 2));
      const by = cy - 52 < 22 ? cy + 34 : cy - 52;

      ctx.fillStyle = 'rgba(9, 10, 16, 0.92)';
      ctx.fillRect(bx, by, boxW, boxH);
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.72)';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, boxW, boxH);

      ctx.fillStyle = '#fff3c4';
      ctx.textAlign = 'center';
      ctx.fillText(label, bx + boxW / 2, by + 15);
      ctx.restore();
    }

    renderInteractionPrompt(ctx, player, hoverTarget, grabbedParabolic) {
      if (grabbedParabolic) return;
      const target = this.findNearestInteractable(player.x, player.y, CONFIG.INTERACT_RADIUS);
      if (!target) return;
      if (hoverTarget && hoverTarget.item && hoverTarget.item.id === target.item.id) {
        return;
      }

      const item = target.item;
      let prompt = '[E] Toggle Switch';
      if (target.kind === 'mirror') {
        prompt = item.linkedSwitchId ? 'Use Linked Switch (45°)' : '[E]/[Q] Rotate Mirror';
      } else if (target.kind === 'parabolic') {
        prompt = '[F]+Move Slide • [E]/[Q] Aim';
      } else if (target.kind === 'valve' && Array.isArray(item.targetMirrors)) {
        prompt = '[E]/[Q] Rotate Mirror 45°';
      } else if (target.kind === 'receptor') {
        prompt = item.powered ? '[E] Resonance Surge' : '[E] Ping Receiver';
      }

      ctx.save();
      ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      const boxW = ctx.measureText(prompt).width + 16;
      const boxH = 22;
      const bx = Math.max(20, Math.min(CONFIG.LOGICAL_WIDTH - boxW - 20, item.x - boxW / 2));
      const by = item.y - 46 < 20 ? item.y + 30 : item.y - 46;

      ctx.fillStyle = 'rgba(10, 12, 18, 0.88)';
      ctx.strokeStyle = target.kind === 'parabolic' ? '#ffd166' : '#7be3ff';
      ctx.lineWidth = 1;
      ctx.fillRect(bx, by, boxW, boxH);
      ctx.strokeRect(bx, by, boxW, boxH);

      ctx.fillStyle = '#fff3c4';
      ctx.textAlign = 'center';
      ctx.fillText(prompt, bx + boxW / 2, by + 15);
      ctx.restore();
    }

    renderToast(ctx) {
      if (this.toastTimer <= 0 || !this.toastMessage) return;

      ctx.save();
      const alpha = Math.min(1, this.toastTimer * 1.6);
      ctx.globalAlpha = alpha;
      ctx.font = '600 12px system-ui, -apple-system, sans-serif';
      const textW = ctx.measureText(this.toastMessage).width;
      const padX = 16;
      const boxW = textW + padX * 2;
      const bx = (CONFIG.LOGICAL_WIDTH - boxW) / 2;
      const by = 24;

      ctx.fillStyle = 'rgba(14, 11, 18, 0.88)';
      ctx.fillRect(bx, by, boxW, 28);
      ctx.strokeStyle = 'rgba(255, 193, 94, 0.65)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(bx, by, boxW, 28);

      ctx.fillStyle = '#fff3c4';
      ctx.textAlign = 'center';
      ctx.fillText(this.toastMessage, CONFIG.LOGICAL_WIDTH / 2, by + 18);
      ctx.restore();
    }

    getTutorialStep() {
      if (!this.blueprint || !this.blueprint.tutorial) return null;

      const m1 = this.mirrors[0];
      const sw1 = this.valves[0];
      const p1 = this.parabolics[0];
      const r1 = this.receptors[0];

      if (m1 && m1.angleIndex !== 1) {
        return {
          step: 1,
          target: sw1 || m1,
          color: '#7be3ff',
          text: 'STEP 1/3 · MIRROR ROTATION: Step on or click the 45° Switch to turn the mirror south.',
        };
      }

      if (p1 && p1.targetAlign && r1 && !r1.aligned) {
        const offPos = Math.hypot(p1.x - p1.targetAlign.x, p1.y - p1.targetAlign.y) > 16;
        if (offPos) {
          return {
            step: 2,
            target: p1.targetAlign,
            color: '#ffd166',
            text: 'STEP 2/3 · MIRROR MOVEMENT: Drag the Parabolic Dish (or hold F + Move) onto the glowing mark.',
          };
        }
        return {
          step: 2,
          target: p1,
          color: '#ffd166',
          text: 'STEP 2/3 · SUNLIGHT REFLECTION: Aim the Dish East (315°) with Click or [E]/[Q].',
        };
      }

      if (r1 && !r1.powered) {
        return {
          step: 3,
          target: r1,
          color: '#ffd166',
          text: 'STEP 3/3 · SOLAR RECEIVER: Sunlight aligned! Charging the Solar Receiver...',
        };
      }

      return {
        step: 3,
        target: this.gate,
        color: '#5eead4',
        text: 'COMPLETE · Receiver Charged! Click or [E] for Surge, then enter the Exit Gate.',
      };
    }

    renderTutorialTargets(ctx, time) {
      const info = this.getTutorialStep();
      if (!info) return;

      ctx.save();
      const p1 = this.parabolics[0];
      if (p1 && p1.targetAlign && info.step <= 2) {
        const tx = p1.targetAlign.x;
        const ty = p1.targetAlign.y;
        const pulse = 1 + Math.sin(time * 4) * 0.08;

        ctx.strokeStyle = 'rgba(255, 209, 102, 0.58)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(tx, ty, 24 * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = 'rgba(255, 209, 102, 0.8)';
        ctx.font = '700 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('SLIDE HERE', tx, ty + 38);
      }

      if (info.target) {
        const ringR = 28 + Math.sin(time * 4.5) * 4;
        ctx.strokeStyle = info.color;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(info.target.x, info.target.y, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    renderTutorialBanner(ctx, time) {
      const info = this.getTutorialStep();
      if (!info) return;

      ctx.save();
      ctx.font = '600 11.5px system-ui, -apple-system, sans-serif';
      const textW = ctx.measureText(info.text).width;
      const boxW = Math.min(CONFIG.LOGICAL_WIDTH - 48, textW + 30);
      const boxH = 28;
      const bx = (CONFIG.LOGICAL_WIDTH - boxW) / 2;
      const by = CONFIG.LOGICAL_HEIGHT - 44;

      ctx.fillStyle = 'rgba(11, 12, 20, 0.88)';
      ctx.fillRect(bx, by, boxW, boxH);
      ctx.strokeStyle = info.color;
      ctx.globalAlpha = 0.72 + Math.sin(time * 3) * 0.14;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(bx, by, boxW, boxH);

      ctx.globalAlpha = 1;
      ctx.fillStyle = '#fff6dc';
      ctx.textAlign = 'center';
      ctx.fillText(info.text, CONFIG.LOGICAL_WIDTH / 2, by + 18);
      ctx.restore();
    }
  }

  /**
   * Core Crucible Catoptric game controller.
   */
  class CrucibleGame {
    constructor() {
      this.state = GameState.BOOT;
      this.menuView = MenuView.HOME;
      this.ward = 1;
      this.wardName = 'Ember Hearth';
      this.score = 0;
      this.wardStartScore = 0;
      this.elapsedTime = 0;
      this.overloadHeat = 0;
      this.lastCountdownWarn = null;
      this.failureReason = '';
      this.lastResult = null;
      this.menuTime = 0;
      this.lastTimestamp = 0;
      this.fps = 60;
      this.animationFrameId = null;
      this.newlyUnlockedWard = null;

      this.progression = {
        highestUnlockedWard: 1,
        completedWards: [],
        bestScores: {},
        bestTimes: {},
        bestStars: {},
        earnedRewards: [],
      };

      this.settings = {
        intensity: 'medium',
        audio: true,
        ambience: true,
        volume: 85,
        reducedMotion: false,
        telemetry: false,
      };

      this.keys = new Set();
      this.mouse = { x: -100, y: -100, active: false, hovered: null };
      this.moveTarget = null;
      this.dragState = null;
      this.touchTap = null;
      this.suppressNextClick = false;
      this.grabbedParabolic = null;
      this.stallTimer = 0;

      this.dom = {};
      this.hudReceiverNodes = [];
      this.playerTrail = [];
      this.ctx = null;

      this.audio = new ForgeAudio();
      this.foundry = new SteampunkFoundryBackground();
      this.environment = new FoundryEnvironment(this.audio);
      this.player = this.createInitialPlayer();

      this.handleFrame = this.loop.bind(this);
      this.handleKeyDown = this.onKeyDown.bind(this);
      this.handleKeyUp = this.onKeyUp.bind(this);
      this.handleResize = this.configureCanvasResolution.bind(this);
      this.handleCanvasClick = this.onCanvasClick.bind(this);
      this.handleCanvasMouseDown = this.onCanvasMouseDown.bind(this);
      this.handleWindowMouseUp = this.onWindowMouseUp.bind(this);
      this.handleCanvasContextMenu = this.onCanvasContextMenu.bind(this);
      this.handleCanvasMouseMove = this.onCanvasMouseMove.bind(this);
      this.handleCanvasMouseLeave = this.onCanvasMouseLeave.bind(this);
      this.handleCanvasWheel = this.onCanvasWheel.bind(this);
      this.handleCanvasTouchStart = this.onCanvasTouchStart.bind(this);
      this.handleCanvasTouchMove = this.onCanvasTouchMove.bind(this);
      this.handleCanvasTouchEnd = this.onCanvasTouchEnd.bind(this);
    }

    createInitialPlayer() {
      return {
        x: CONFIG.LOGICAL_WIDTH / 2,
        y: CONFIG.LOGICAL_HEIGHT / 2,
        vx: 0,
        vy: 0,
        radius: CONFIG.PLAYER_RADIUS,
        speed: CONFIG.PLAYER_SPEED,
      };
    }

    init() {
      if (!this.bindDom()) {
        return false;
      }

      this.loadSettings();
      this.loadProgression();
      this.applySettings();
      this.configureCanvasResolution();
      this.bindEvents();
      this.selectWard(this.ward, this.wardName);
      this.syncProgressionUI();
      this.resetWorld();
      this.setState(GameState.READY);

      this.dom.initStatus.textContent = 'Foundry Ignited';
      this.render();
      this.startLoop();

      return true;
    }

    bindDom() {
      const canvas = document.getElementById('game-canvas');
      if (!canvas) return false;

      const ctx = canvas.getContext('2d');
      if (!ctx) return false;

      this.ctx = ctx;
      this.dom = {
        canvas,
        hudState: document.getElementById('hud-state'),
        hudWard: document.getElementById('hud-ward'),
        hudWardName: document.getElementById('hud-ward-name'),
        hudTimer: document.getElementById('hud-timer'),
        hudProgress: document.getElementById('hud-progress'),
        hudProgressFill: document.getElementById('hud-progress-fill'),
        hudSeals: document.getElementById('hud-seals'),
        hudSealsPill: document.getElementById('hud-seals').closest('.stat-pill'),
        hudScore: document.getElementById('hud-score'),
        hudObjectiveWrap: document.querySelector('.hud-objective-wrap'),
        hudObjective: document.getElementById('hud-objective'),
        hudReceivers: document.getElementById('hud-receivers'),
        btnPause: document.getElementById('btn-pause'),
        btnRestartWard: document.getElementById('btn-restart-ward'),
        btnReset: document.getElementById('btn-reset'),
        overlay: document.getElementById('stage-overlay'),
        menuView: document.getElementById('menu-view'),
        levelsView: document.getElementById('levels-view'),
        settingsView: document.getElementById('settings-view'),
        pauseView: document.getElementById('pause-view'),
        pauseEyebrow: document.getElementById('pause-eyebrow'),
        pauseTime: document.getElementById('pause-time'),
        pauseSeals: document.getElementById('pause-seals'),
        pauseProgress: document.getElementById('pause-progress'),
        pauseActions: document.getElementById('pause-actions'),
        btnPauseResume: document.getElementById('btn-pause-resume'),
        btnPauseRestart: document.getElementById('btn-pause-restart'),
        btnPauseSettings: document.getElementById('btn-pause-settings'),
        btnPauseMenu: document.getElementById('btn-pause-menu'),
        btnPauseMute: document.getElementById('btn-pause-mute'),
        pauseVolumeRange: document.getElementById('pause-volume-range'),
        pauseVolumeValue: document.getElementById('pause-volume-value'),
        resultView: document.getElementById('result-view'),
        resultEmblem: document.getElementById('result-emblem'),
        resultEyebrow: document.getElementById('result-eyebrow'),
        resultTitle: document.getElementById('result-title'),
        resultSubtitle: document.getElementById('result-subtitle'),
        resultUnlockBanner: document.getElementById('result-unlock-banner'),
        resultUnlockText: document.getElementById('result-unlock-text'),
        resultStars: document.getElementById('result-stars'),
        resultStarItems: Array.from(document.querySelectorAll('#result-stars .result-star')),
        resultStarsLabel: document.getElementById('result-stars-label'),
        resultReward: document.getElementById('result-reward'),
        resultRewardName: document.getElementById('result-reward-name'),
        resultRewardDetail: document.getElementById('result-reward-detail'),
        resultBreakdown: document.getElementById('result-breakdown'),
        bdCompletion: document.getElementById('bd-completion'),
        bdTime: document.getElementById('bd-time'),
        bdEfficiency: document.getElementById('bd-efficiency'),
        bdSurgeChip: document.getElementById('bd-surge-chip'),
        bdSurge: document.getElementById('bd-surge'),
        resultTime: document.getElementById('result-time'),
        resultSeals: document.getElementById('result-seals'),
        resultProgress: document.getElementById('result-progress'),
        resultScore: document.getElementById('result-score'),
        btnResultNext: document.getElementById('btn-result-next'),
        btnResultNextLabel: document.getElementById('btn-result-next-label'),
        btnResultRetry: document.getElementById('btn-result-retry'),
        btnResultRetryLabel: document.getElementById('btn-result-retry-label'),
        btnResultLevels: document.getElementById('btn-result-levels'),
        btnResultMenu: document.getElementById('btn-result-menu'),
        hudTimerPill: document.getElementById('hud-timer').closest('.stat-pill'),
        overlayEyebrow: document.getElementById('overlay-eyebrow'),
        overlayTitle: document.getElementById('overlay-title'),
        overlaySubtitle: document.getElementById('overlay-subtitle'),
        selectedWardLabel: document.getElementById('selected-ward-label'),
        btnStart: document.getElementById('btn-start'),
        btnStartLabel: document.querySelector('#btn-start .glow-btn__label'),
        btnLevels: document.getElementById('btn-levels'),
        btnSettings: document.getElementById('btn-settings'),
        btnLevelsBack: document.getElementById('btn-levels-back'),
        btnResetProgress: document.getElementById('btn-reset-progress'),
        btnLevelsPlay: document.getElementById('btn-levels-play'),
        btnSettingsBack: document.getElementById('btn-settings-back'),
        btnSettingsBackLabel: document.getElementById('btn-settings-back-label'),
        btnSettingsReset: document.getElementById('btn-settings-reset'),
        rangeVolume: document.getElementById('range-volume'),
        volumeValue: document.getElementById('volume-value'),
        toggleAmbience: document.getElementById('toggle-ambience'),
        levelCards: Array.from(document.querySelectorAll('.level-card')),
        levelsProgressText: document.getElementById('levels-progress-text'),
        levelsUnlockedText: document.getElementById('levels-unlocked-text'),
        levelsProgressFill: document.getElementById('levels-progress-fill'),
        levelsProgressTrack: document.querySelector('#levels-view .progress-track'),
        levelsHint: document.getElementById('levels-hint'),
        menuProgressPips: Array.from(document.querySelectorAll('#menu-progress-pips .progress-pip')),
        menuProgressSummary: document.getElementById('menu-progress-summary'),
        intensityBtns: Array.from(document.querySelectorAll('[data-setting="intensity"]')),
        toggleAudio: document.getElementById('toggle-audio'),
        toggleMotion: document.getElementById('toggle-motion'),
        toggleTelemetry: document.getElementById('toggle-telemetry'),
        initStatus: document.getElementById('init-status'),
      };

      return true;
    }

    configureCanvasResolution() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.dom.canvas.width = CONFIG.LOGICAL_WIDTH * dpr;
      this.dom.canvas.height = CONFIG.LOGICAL_HEIGHT * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    bindEvents() {
      window.addEventListener('keydown', this.handleKeyDown);
      window.addEventListener('keyup', this.handleKeyUp);
      window.addEventListener('resize', this.handleResize);
      window.addEventListener('mouseup', this.handleWindowMouseUp);

      this.dom.canvas.addEventListener('mousedown', this.handleCanvasMouseDown);
      this.dom.canvas.addEventListener('click', this.handleCanvasClick);
      this.dom.canvas.addEventListener('contextmenu', this.handleCanvasContextMenu);
      this.dom.canvas.addEventListener('mousemove', this.handleCanvasMouseMove);
      this.dom.canvas.addEventListener('mouseleave', this.handleCanvasMouseLeave);
      this.dom.canvas.addEventListener('wheel', this.handleCanvasWheel, { passive: false });
      this.dom.canvas.addEventListener('touchstart', this.handleCanvasTouchStart, { passive: false });
      this.dom.canvas.addEventListener('touchmove', this.handleCanvasTouchMove, { passive: false });
      this.dom.canvas.addEventListener('touchend', this.handleCanvasTouchEnd, { passive: false });

      this.dom.btnStart.addEventListener('click', () => {
        this.audio.playChime(520, 0.12, 0.06);
        if (this.state === GameState.PAUSED) {
          this.resume();
        } else if (this.state === GameState.WARD_CLEARED) {
          this.advanceToNextWard();
        } else {
          this.start();
        }
      });

      this.dom.btnLevels.addEventListener('click', () => {
        this.audio.playChime(390, 0.08, 0.05);
        this.setMenuView(MenuView.LEVELS);
      });

      this.dom.btnSettings.addEventListener('click', () => {
        this.audio.playChime(390, 0.08, 0.05);
        this.setMenuView(MenuView.SETTINGS);
      });

      this.dom.btnLevelsBack.addEventListener('click', () => {
        this.audio.playChime(310, 0.08, 0.04);
        this.setMenuView(MenuView.HOME);
      });

      if (this.dom.btnResetProgress) {
        this.dom.btnResetProgress.addEventListener('click', () => {
          this.resetProgression();
        });
      }

      this.dom.btnLevelsPlay.addEventListener('click', () => {
        this.audio.playChime(560, 0.12, 0.06);
        this.start();
      });

      this.dom.btnSettingsBack.addEventListener('click', () => {
        this.audio.playChime(310, 0.08, 0.04);
        this.setMenuView(this.state === GameState.PAUSED ? MenuView.PAUSE : MenuView.HOME);
      });

      if (this.dom.btnSettingsReset) {
        this.dom.btnSettingsReset.addEventListener('click', () => {
          this.settings = {
            intensity: 'medium',
            audio: true,
            ambience: true,
            volume: 85,
            reducedMotion: false,
            telemetry: false,
          };
          this.applySettings();
          this.saveSettings();
          this.audio.playChime(440, 0.09, 0.05);
        });
      }

      if (this.dom.btnPauseResume) {
        this.dom.btnPauseResume.addEventListener('click', () => {
          this.audio.playChime(520, 0.1, 0.05);
          this.resume();
        });
      }
      if (this.dom.btnPauseRestart) {
        this.dom.btnPauseRestart.addEventListener('click', () => {
          this.restartCurrentWard();
        });
      }
      if (this.dom.btnPauseSettings) {
        this.dom.btnPauseSettings.addEventListener('click', () => {
          this.audio.playChime(390, 0.08, 0.05);
          this.setMenuView(MenuView.SETTINGS);
        });
      }
      if (this.dom.btnPauseMenu) {
        this.dom.btnPauseMenu.addEventListener('click', () => {
          this.audio.playChime(310, 0.08, 0.04);
          this.resetToMenu();
        });
      }
      if (this.dom.btnPauseMute) {
        this.dom.btnPauseMute.addEventListener('click', () => {
          this.settings.audio = !this.settings.audio;
          this.applySettings();
          this.saveSettings();
          if (this.settings.audio) {
            this.audio.playChime(520, 0.08, 0.05);
          }
        });
      }

      const handleVolumeChange = (value) => {
        this.settings.volume = Math.max(0, Math.min(100, Number(value) || 0));
        this.applySettings();
        this.saveSettings();
      };
      if (this.dom.rangeVolume) {
        this.dom.rangeVolume.addEventListener('input', (e) => handleVolumeChange(e.target.value));
      }
      if (this.dom.pauseVolumeRange) {
        this.dom.pauseVolumeRange.addEventListener('input', (e) => handleVolumeChange(e.target.value));
      }
      if (this.dom.toggleAmbience) {
        this.dom.toggleAmbience.addEventListener('click', () => {
          this.settings.ambience = !this.settings.ambience;
          this.applySettings();
          this.saveSettings();
          if (this.settings.audio) {
            this.audio.playChime(460, 0.08, 0.045);
          }
        });
      }

      if (this.dom.btnResultNext) {
        this.dom.btnResultNext.addEventListener('click', () => {
          this.audio.playChime(560, 0.12, 0.06);
          if (this.ward < WARD_BLUEPRINTS.length) {
            this.advanceToNextWard();
          } else {
            this.selectWard(1, WARD_BLUEPRINTS[0].name);
            this.start();
          }
        });
      }

      if (this.dom.btnResultRetry) {
        this.dom.btnResultRetry.addEventListener('click', () => {
          this.audio.playChime(460, 0.1, 0.05);
          this.resetWorld('retry');
          this.setMenuView(MenuView.HOME);
          this.setState(GameState.RUNNING);
          this.audio.playFurnaceIgnite();
        });
      }

      if (this.dom.btnResultLevels) {
        this.dom.btnResultLevels.addEventListener('click', () => {
          this.audio.playChime(390, 0.08, 0.05);
          this.setMenuView(MenuView.LEVELS);
        });
      }

      if (this.dom.btnResultMenu) {
        this.dom.btnResultMenu.addEventListener('click', () => {
          this.audio.playChime(310, 0.08, 0.04);
          this.resetToMenu();
        });
      }

      this.dom.levelCards.forEach((card) => {
        card.addEventListener('click', () => {
          const ward = Number(card.dataset.ward) || 1;
          const name = card.dataset.name || 'Ember Hearth';
          if (!this.isWardUnlocked(ward)) {
            this.audio.playDenied();
            this.setLevelsHint(
              `Ward ${['I', 'II', 'III', 'IV', 'V'][ward - 1] || ward} (${name}) is locked — complete Ward ${ward - 1} to unlock!`,
              true
            );
            return;
          }
          this.selectWard(ward, name);
          this.setLevelsHint(`Selected Ward ${['I', 'II', 'III', 'IV', 'V'][ward - 1] || ward}: ${name}.`);
          this.audio.playChime(460, 0.07, 0.05);
        });
      });

      this.dom.intensityBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          this.settings.intensity = btn.dataset.value || 'medium';
          this.applySettings();
          this.saveSettings();
          this.audio.playChime(440, 0.07, 0.04);
        });
      });

      this.dom.toggleAudio.addEventListener('click', () => {
        this.settings.audio = !this.settings.audio;
        this.applySettings();
        this.saveSettings();
        if (this.settings.audio) {
          this.audio.playChime(520, 0.08, 0.05);
        }
      });

      this.dom.toggleMotion.addEventListener('click', () => {
        this.settings.reducedMotion = !this.settings.reducedMotion;
        this.applySettings();
        this.saveSettings();
        this.audio.playChime(420, 0.07, 0.04);
      });

      this.dom.toggleTelemetry.addEventListener('click', () => {
        this.settings.telemetry = !this.settings.telemetry;
        this.applySettings();
        this.saveSettings();
        this.audio.playChime(420, 0.07, 0.04);
      });

      this.dom.btnPause.addEventListener('click', () => this.togglePause());
      this.dom.btnRestartWard.addEventListener('click', () => this.restartCurrentWard());
      this.dom.btnReset.addEventListener('click', () => this.resetToMenu());
    }

    loadSettings() {
      try {
        const raw = window.localStorage.getItem('crucible_catoptric_settings');
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          if (INTENSITY_PRESETS[parsed.intensity]) {
            this.settings.intensity = parsed.intensity;
          }
          if (typeof parsed.audio === 'boolean') {
            this.settings.audio = parsed.audio;
          }
          if (typeof parsed.ambience === 'boolean') {
            this.settings.ambience = parsed.ambience;
          }
          if (typeof parsed.volume === 'number' && !Number.isNaN(parsed.volume)) {
            this.settings.volume = Math.max(0, Math.min(100, Math.round(parsed.volume)));
          }
          if (typeof parsed.reducedMotion === 'boolean') {
            this.settings.reducedMotion = parsed.reducedMotion;
          }
          if (typeof parsed.telemetry === 'boolean') {
            this.settings.telemetry = parsed.telemetry;
          }
        }
      } catch {
        // Ignore storage errors in restricted contexts
      }
    }

    saveSettings() {
      try {
        window.localStorage.setItem(
          'crucible_catoptric_settings',
          JSON.stringify(this.settings)
        );
      } catch {
        // Ignore storage errors
      }
    }

    applySettings() {
      this.audio.setEnabled(this.settings.audio);
      this.audio.setAmbienceEnabled(this.settings.ambience);
      this.audio.setVolume(this.settings.volume / 100);
      this.foundry.setIntensity(this.settings.intensity);
      this.foundry.setReducedMotion(this.settings.reducedMotion);
      this.environment.setReducedMotion(this.settings.reducedMotion);
      document.body.classList.toggle('reduced-motion', this.settings.reducedMotion);

      this.dom.intensityBtns.forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.value === this.settings.intensity);
      });

      this.syncToggleButton(this.dom.toggleAudio, this.settings.audio);
      if (this.dom.toggleAmbience) {
        this.syncToggleButton(this.dom.toggleAmbience, this.settings.ambience);
      }
      if (this.dom.btnPauseMute) {
        this.dom.btnPauseMute.classList.toggle('is-on', this.settings.audio);
        this.dom.btnPauseMute.setAttribute('aria-pressed', String(this.settings.audio));
        const muteText = this.dom.btnPauseMute.querySelector('.toggle-text');
        if (muteText) {
          muteText.textContent = this.settings.audio ? 'Sound On' : 'Sound Off';
        }
      }
      if (this.dom.rangeVolume) {
        this.dom.rangeVolume.value = String(this.settings.volume);
      }
      if (this.dom.volumeValue) {
        this.dom.volumeValue.textContent = `${this.settings.volume}%`;
      }
      if (this.dom.pauseVolumeRange) {
        this.dom.pauseVolumeRange.value = String(this.settings.volume);
      }
      if (this.dom.pauseVolumeValue) {
        this.dom.pauseVolumeValue.textContent = `${this.settings.volume}%`;
      }
      this.syncToggleButton(this.dom.toggleMotion, this.settings.reducedMotion);
      this.syncToggleButton(this.dom.toggleTelemetry, this.settings.telemetry);
    }

    syncToggleButton(button, isOn) {
      button.classList.toggle('is-on', isOn);
      button.setAttribute('aria-pressed', String(isOn));
      const label = button.querySelector('.toggle-text');
      if (label) {
        label.textContent = isOn ? 'On' : 'Off';
      }
    }

    loadProgression() {
      const maxWards = WARD_BLUEPRINTS.length;
      try {
        const raw = window.localStorage.getItem('crucible_catoptric_progress');
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return;

        const completed = Array.isArray(parsed.completedWards)
          ? [...new Set(parsed.completedWards.map(Number).filter((w) => Number.isInteger(w) && w >= 1 && w <= maxWards))].sort((a, b) => a - b)
          : [];
        const highestFromCompleted = completed.length > 0 ? Math.min(maxWards, Math.max(...completed) + 1) : 1;
        const storedUnlock = Number(parsed.highestUnlockedWard) || 1;

        this.progression.completedWards = completed;
        this.progression.highestUnlockedWard = Math.max(1, Math.min(maxWards, Math.max(storedUnlock, highestFromCompleted)));
        this.progression.bestScores =
          parsed.bestScores && typeof parsed.bestScores === 'object' ? { ...parsed.bestScores } : {};
        this.progression.bestTimes =
          parsed.bestTimes && typeof parsed.bestTimes === 'object' ? { ...parsed.bestTimes } : {};
        this.progression.bestStars =
          parsed.bestStars && typeof parsed.bestStars === 'object' ? { ...parsed.bestStars } : {};
        this.progression.earnedRewards = Array.isArray(parsed.earnedRewards)
          ? [...new Set(parsed.earnedRewards.filter((r) => typeof r === 'string'))]
          : [];
      } catch {
        // Ignore storage errors in restricted contexts
      }
    }

    saveProgression() {
      try {
        window.localStorage.setItem(
          'crucible_catoptric_progress',
          JSON.stringify(this.progression)
        );
      } catch {
        // Ignore storage errors
      }
    }

    isWardUnlocked(ward) {
      return ward <= this.progression.highestUnlockedWard;
    }

    isWardCompleted(ward) {
      return this.progression.completedWards.includes(ward);
    }

    computeWardScoreBreakdown(ward) {
      const bp = WARD_BLUEPRINTS.find((b) => b.ward === ward) || WARD_BLUEPRINTS[0];
      const seals = this.environment.getSealProgress();
      const completionScore = 400 * ward + seals.powered * 150;

      const limit = bp.timeLimit || null;
      const parTime = bp.parTime || 60;
      let timeBonus = 0;
      if (limit) {
        const remaining = Math.max(0, limit - this.elapsedTime);
        timeBonus = Math.round(remaining * 4) + (this.elapsedTime <= parTime ? 150 : 0);
      } else {
        timeBonus = Math.max(100, Math.round((90 - Math.min(90, this.elapsedTime)) * 4));
      }

      const parActions = bp.parActions || 10;
      const actions = Math.max(1, this.environment.mirrorActions || 1);
      const maxEffBonus = 250 + ward * 75;
      const extraActions = Math.max(0, actions - parActions);
      const efficiencyBonus = Math.max(75, Math.round(maxEffBonus - extraActions * 25));

      const surgeBonus = Math.max(0, this.score - this.wardStartScore);

      let stars = 1;
      const effOk = actions <= Math.ceil(parActions * 1.15);
      const timeOk = limit ? limit - this.elapsedTime >= limit * 0.35 : this.elapsedTime <= parTime;
      if (effOk && (timeOk || this.elapsedTime <= parTime * 1.35)) {
        stars = 3;
      } else if (actions <= Math.ceil(parActions * 1.85) || this.elapsedTime <= parTime * 2) {
        stars = 2;
      }

      const wardEarned = completionScore + timeBonus + efficiencyBonus + surgeBonus;
      return {
        completionScore,
        timeBonus,
        efficiencyBonus,
        surgeBonus,
        wardEarned,
        stars,
        actions,
        rewardBadge: bp.rewardBadge || `Ward ${ward} Seal`,
        rewardDetail: bp.rewardDetail || 'Chamber Stabilized',
      };
    }

    recordWardCompletion(ward, wardScore, clearTimeSeconds, stars = 1, rewardBadge = '') {
      const maxWards = WARD_BLUEPRINTS.length;
      if (!this.progression.completedWards.includes(ward)) {
        this.progression.completedWards.push(ward);
        this.progression.completedWards.sort((a, b) => a - b);
      }

      const prevBest = Number(this.progression.bestScores[ward]) || 0;
      this.progression.bestScores[ward] = Math.max(prevBest, Math.round(wardScore));

      const roundedTime = Math.max(1, Math.round(clearTimeSeconds));
      const prevTime = Number(this.progression.bestTimes[ward]);
      this.progression.bestTimes[ward] = prevTime ? Math.min(prevTime, roundedTime) : roundedTime;

      const prevStars = Number(this.progression.bestStars[ward]) || 0;
      this.progression.bestStars[ward] = Math.max(prevStars, Math.min(3, Math.max(1, stars)));

      if (rewardBadge && !this.progression.earnedRewards.includes(rewardBadge)) {
        this.progression.earnedRewards.push(rewardBadge);
      }

      this.newlyUnlockedWard = null;
      if (ward < maxWards) {
        const nextUnlock = ward + 1;
        if (nextUnlock > this.progression.highestUnlockedWard) {
          this.progression.highestUnlockedWard = nextUnlock;
          this.newlyUnlockedWard = nextUnlock;
        }
      }

      this.saveProgression();
      this.syncProgressionUI();
    }

    resetProgression() {
      this.progression = {
        highestUnlockedWard: 1,
        completedWards: [],
        bestScores: {},
        bestTimes: {},
        bestStars: {},
        earnedRewards: [],
      };
      this.newlyUnlockedWard = null;
      this.saveProgression();
      const firstBp = WARD_BLUEPRINTS[0];
      this.selectWard(firstBp.ward, firstBp.name);
      this.syncProgressionUI();
      this.setLevelsHint('Progress reset — Ward I unlocked. Complete chambers to unlock Wards II–V.');
      this.audio.playChime(340, 0.1, 0.05);
    }

    setLevelsHint(text, isWarning = false) {
      if (!this.dom.levelsHint) return;
      this.dom.levelsHint.textContent = text;
      this.dom.levelsHint.classList.toggle('is-warning', isWarning);
    }

    syncProgressionUI() {
      const total = WARD_BLUEPRINTS.length;
      const completedCount = this.progression.completedWards.length;
      const unlockedCount = this.progression.highestUnlockedWard;
      const totalStars = WARD_BLUEPRINTS.reduce(
        (sum, bp) => sum + (Number(this.progression.bestStars[bp.ward]) || 0),
        0
      );
      const maxStars = total * 3;
      const pct = Math.round((completedCount / total) * 100);

      if (this.dom.levelsProgressText) {
        this.dom.levelsProgressText.textContent = `${completedCount} / ${total} Wards Sealed`;
      }
      if (this.dom.levelsUnlockedText) {
        this.dom.levelsUnlockedText.textContent = `★ ${totalStars}/${maxStars} • ${unlockedCount}/${total} Unlocked`;
      }
      if (this.dom.levelsProgressFill) {
        this.dom.levelsProgressFill.style.width = `${pct}%`;
      }
      if (this.dom.levelsProgressTrack) {
        this.dom.levelsProgressTrack.setAttribute('aria-valuenow', String(completedCount));
      }
      if (this.dom.menuProgressSummary) {
        this.dom.menuProgressSummary.textContent = `${completedCount}/${total} Wards • ★ ${totalStars}/${maxStars}`;
      }

      this.dom.menuProgressPips.forEach((pip) => {
        const w = Number(pip.dataset.ward) || 1;
        const completed = this.isWardCompleted(w);
        const unlocked = this.isWardUnlocked(w);
        pip.classList.toggle('is-completed', completed);
        pip.classList.toggle('is-unlocked', unlocked && !completed);
        pip.classList.toggle('is-locked', !unlocked);
        pip.classList.toggle('is-current', w === this.ward);
      });

      this.dom.levelCards.forEach((card) => {
        const w = Number(card.dataset.ward) || 1;
        const unlocked = this.isWardUnlocked(w);
        const completed = this.isWardCompleted(w);
        card.classList.toggle('is-locked', !unlocked);
        card.classList.toggle('is-completed', completed);
        card.classList.toggle('is-selected', w === this.ward);
        card.setAttribute('aria-disabled', String(!unlocked));

        const statusEl = card.querySelector('.level-card__status');
        const metaEl = card.querySelector('.level-card__meta');

        if (statusEl) {
          statusEl.textContent = completed ? 'SEALED ✓' : unlocked ? 'UNLOCKED' : 'LOCKED';
        }
        if (metaEl) {
          if (completed) {
            const bestScore = this.progression.bestScores[w] || 0;
            const bestTime = this.progression.bestTimes[w];
            const stars = Math.max(1, Number(this.progression.bestStars[w]) || 1);
            const starStr = `${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`;
            const bp = WARD_BLUEPRINTS.find((b) => b.ward === w);
            const rewardLabel = bp && bp.rewardBadge ? ` • ${bp.rewardBadge}` : '';
            metaEl.textContent = bestTime
              ? `${starStr} • ${bestScore.toLocaleString()} pts (${bestTime}s)${rewardLabel}`
              : `${starStr} • ${bestScore.toLocaleString()} pts${rewardLabel}`;
          } else if (unlocked) {
            metaEl.textContent = 'Ready to explore';
          } else {
            const prevRoman = ['I', 'II', 'III', 'IV', 'V'][w - 2] || String(w - 1);
            metaEl.textContent = `Clear Ward ${prevRoman} to unlock`;
          }
        }
      });
    }

    selectWard(ward, name) {
      if (!this.isWardUnlocked(ward)) {
        const bp = WARD_BLUEPRINTS[0];
        this.ward = bp.ward;
        this.wardName = bp.name;
      } else {
        this.ward = ward;
        this.wardName = name;
      }

      const roman = ['I', 'II', 'III', 'IV', 'V'][this.ward - 1] || String(this.ward);
      this.dom.selectedWardLabel.textContent = `${roman} — ${this.wardName}`;
      this.syncProgressionUI();
      this.syncHud();
    }

    setMenuView(view) {
      this.menuView = view;
      this.dom.menuView.classList.toggle('is-hidden', view !== MenuView.HOME);
      this.dom.levelsView.classList.toggle('is-hidden', view !== MenuView.LEVELS);
      this.dom.settingsView.classList.toggle('is-hidden', view !== MenuView.SETTINGS);
      if (this.dom.pauseView) {
        this.dom.pauseView.classList.toggle('is-hidden', view !== MenuView.PAUSE);
      }
      if (this.dom.resultView) {
        this.dom.resultView.classList.toggle('is-hidden', view !== MenuView.RESULT);
      }
      if (this.dom.btnSettingsBackLabel) {
        this.dom.btnSettingsBackLabel.textContent =
          this.state === GameState.PAUSED ? 'Back to Pause' : 'Back to Menu';
      }
      if (view === MenuView.LEVELS || view === MenuView.HOME) {
        this.syncProgressionUI();
      }
    }

    resetWorld(mode = 'fresh') {
      if (mode === 'retry') {
        this.score = this.wardStartScore;
      } else if (mode === 'advance') {
        this.wardStartScore = this.score;
      } else {
        this.score = 0;
        this.wardStartScore = 0;
      }
      this.lastResult = null;
      this.newlyUnlockedWard = null;
      this.elapsedTime = 0;
      this.overloadHeat = 0;
      this.lastCountdownWarn = null;
      this.failureReason = '';
      this.moveTarget = null;
      this.dragState = null;
      this.grabbedParabolic = null;
      this.suppressNextClick = false;
      this.stallTimer = 0;
      this.player = this.createInitialPlayer();
      this.playerTrail = [];
      const spawn = this.environment.loadWard(this.ward);
      this.player.x = spawn.x;
      this.player.y = spawn.y;
      this.keys.clear();
      this.rebuildHudReceivers();
      this.syncHud();
    }

    rebuildHudReceivers() {
      if (!this.dom.hudReceivers) return;
      this.dom.hudReceivers.innerHTML = '';
      this.hudReceiverNodes = [];

      const receptors = this.environment.receptors || [];
      for (let i = 0; i < receptors.length; i += 1) {
        const r = receptors[i];
        const chip = document.createElement('div');
        chip.className = `hud-rcp hud-rcp--${r.type === 'aether' ? 'aether' : 'solar'}`;

        const dot = document.createElement('span');
        dot.className = 'hud-rcp__dot';

        const label = document.createElement('span');
        label.textContent = `R${i + 1}`;

        const bar = document.createElement('span');
        bar.className = 'hud-rcp__bar';
        const fill = document.createElement('span');
        fill.className = 'hud-rcp__fill';
        bar.appendChild(fill);

        const status = document.createElement('span');
        status.textContent = 'IDLE';

        chip.appendChild(dot);
        chip.appendChild(label);
        chip.appendChild(bar);
        chip.appendChild(status);
        this.dom.hudReceivers.appendChild(chip);

        this.hudReceiverNodes.push({ chip, fill, status });
      }
    }

    formatTimer(seconds) {
      const total = Math.max(0, Math.floor(seconds));
      const mins = Math.floor(total / 60);
      const secs = total % 60;
      return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }

    start() {
      if (!this.isWardUnlocked(this.ward)) {
        const bp = WARD_BLUEPRINTS[0];
        this.selectWard(bp.ward, bp.name);
      }
      this.resetWorld('fresh');
      this.setMenuView(MenuView.HOME);
      this.setState(GameState.RUNNING);
      this.audio.playFurnaceIgnite();
    }

    restartCurrentWard() {
      if (this.state !== GameState.RUNNING && this.state !== GameState.PAUSED) return;
      this.audio.playFurnaceIgnite();
      this.resetWorld('retry');
      this.setMenuView(MenuView.HOME);
      this.setState(GameState.RUNNING);
    }

    advanceToNextWard() {
      const nextWard = this.ward < WARD_BLUEPRINTS.length ? this.ward + 1 : 1;
      const nextBp = WARD_BLUEPRINTS[nextWard - 1];
      this.selectWard(nextWard, nextBp.name);
      this.resetWorld(nextWard !== 1 ? 'advance' : 'fresh');
      this.setMenuView(MenuView.HOME);
      this.setState(GameState.RUNNING);
      this.audio.playFurnaceIgnite();
    }

    resume() {
      if (this.state === GameState.PAUSED) {
        this.setState(GameState.RUNNING);
      }
    }

    togglePause() {
      if (this.state === GameState.RUNNING) {
        this.dragState = null;
        this.grabbedParabolic = null;
        this.setState(GameState.PAUSED);
      } else if (this.state === GameState.PAUSED) {
        this.setState(GameState.RUNNING);
      }
    }

    resetToMenu() {
      this.resetWorld('fresh');
      this.setMenuView(MenuView.HOME);
      this.setState(GameState.READY);
    }

    setState(nextState) {
      this.state = nextState;
      if (nextState === GameState.RUNNING) {
        this.audio.setAmbienceMode('playing');
      } else if (nextState === GameState.PAUSED) {
        this.audio.setAmbienceMode('paused');
      } else {
        this.audio.setAmbienceMode('menu');
      }
      this.syncHud();
      this.syncOverlay();
    }

    syncHud() {
      const seals = this.environment.getSealProgress();
      const progressPct = this.environment.getPuzzleProgress();
      const roman = ['I', 'II', 'III', 'IV', 'V'][this.ward - 1] || String(this.ward);

      this.dom.hudState.textContent = this.state;
      this.dom.hudWard.textContent = `${roman}/${WARD_BLUEPRINTS.length}`;
      if (this.dom.hudWardName) {
        this.dom.hudWardName.textContent = `Ward ${roman} • ${this.wardName}`;
      }
      if (this.dom.hudTimer) {
        const bp = this.environment.blueprint;
        const limit = bp && bp.timeLimit ? bp.timeLimit : null;
        if (limit) {
          const remaining = Math.max(0, limit - this.elapsedTime);
          this.dom.hudTimer.textContent = this.formatTimer(remaining);
          if (this.dom.hudTimerPill) {
            this.dom.hudTimerPill.classList.toggle('is-warning', remaining <= 30 && remaining > 10);
            this.dom.hudTimerPill.classList.toggle('is-danger', remaining <= 10);
          }
        } else {
          this.dom.hudTimer.textContent = this.formatTimer(this.elapsedTime);
          if (this.dom.hudTimerPill) {
            this.dom.hudTimerPill.classList.remove('is-warning', 'is-danger');
          }
        }
      }
      if (this.dom.hudProgress) {
        this.dom.hudProgress.textContent = `${progressPct}%`;
      }
      if (this.dom.hudProgressFill) {
        this.dom.hudProgressFill.style.width = `${progressPct}%`;
      }
      this.dom.hudSeals.textContent = `${seals.powered}/${seals.total}`;
      if (this.dom.hudSealsPill) {
        this.dom.hudSealsPill.classList.toggle(
          'is-sealed',
          seals.total > 0 && seals.powered === seals.total
        );
      }
      this.dom.hudScore.textContent = String(this.score);

      if (this.dom.hudObjective && this.dom.hudObjectiveWrap) {
        if (this.state === GameState.READY || this.state === GameState.BOOT) {
          this.dom.hudObjective.textContent = `Ready in Ward ${roman} (${this.wardName}) — Press Start Game to begin.`;
          this.dom.hudObjectiveWrap.classList.remove('is-gate-open');
        } else if (this.state === GameState.PAUSED) {
          this.dom.hudObjective.textContent = 'Ward simulation paused — Resume or Restart to continue.';
          this.dom.hudObjectiveWrap.classList.remove('is-gate-open');
        } else if (this.state === GameState.WARD_CLEARED) {
          this.dom.hudObjective.textContent = `Ward ${roman} sealed in ${this.formatTimer(this.elapsedTime)}!`;
          this.dom.hudObjectiveWrap.classList.add('is-gate-open');
        } else if (this.state === GameState.GAME_OVER) {
          this.dom.hudObjective.textContent = 'Containment breach! Retry the ward or select another chamber.';
          this.dom.hudObjectiveWrap.classList.remove('is-gate-open');
        } else {
          const obj = this.environment.getActiveObjective();
          this.dom.hudObjective.textContent = obj.text;
          this.dom.hudObjectiveWrap.classList.toggle('is-gate-open', obj.gateOpen);
        }
      }

      const receptors = this.environment.receptors || [];
      if (this.hudReceiverNodes.length !== receptors.length) {
        this.rebuildHudReceivers();
      }
      for (let i = 0; i < receptors.length; i += 1) {
        const r = receptors[i];
        const node = this.hudReceiverNodes[i];
        if (!node) continue;
        const pct = Math.round((r.chargeProgress || 0) * 100);
        node.chip.classList.toggle('is-active', Boolean(r.powered));
        node.chip.classList.toggle('is-charging', !r.powered && (r.aligned || pct > 0));
        node.fill.style.width = `${pct}%`;
        node.status.textContent = r.powered ? 'SEALED' : r.aligned ? `${pct}%` : r.hitCount > 0 ? `${r.hitCount}/${r.requiredRays}` : 'IDLE';
      }

      const isActive = this.state === GameState.RUNNING || this.state === GameState.PAUSED;
      this.dom.btnPause.disabled = !isActive;
      this.dom.btnRestartWard.disabled = !isActive;
      this.dom.btnReset.disabled = this.state === GameState.READY || this.state === GameState.BOOT;
      this.dom.btnPause.textContent = this.state === GameState.PAUSED ? 'Resume' : 'Pause';
    }

    syncOverlay() {
      const { overlay, overlayEyebrow, overlayTitle, overlaySubtitle, btnStartLabel } = this.dom;

      if (this.state === GameState.RUNNING) {
        overlay.classList.add('is-hidden');
        return;
      }

      overlay.classList.remove('is-hidden');
      this.dom.canvas.style.cursor = 'default';

      if (this.state === GameState.PAUSED) {
        this.setMenuView(MenuView.PAUSE);
        const roman = ['I', 'II', 'III', 'IV', 'V'][this.ward - 1] || String(this.ward);
        const seals = this.environment.getSealProgress();
        if (this.dom.pauseEyebrow) {
          this.dom.pauseEyebrow.textContent = `Ward ${roman} — ${this.wardName}`;
        }
        if (this.dom.pauseTime) {
          this.dom.pauseTime.textContent = this.formatTimer(this.elapsedTime);
        }
        if (this.dom.pauseSeals) {
          this.dom.pauseSeals.textContent = `${seals.powered}/${seals.total}`;
        }
        if (this.dom.pauseProgress) {
          this.dom.pauseProgress.textContent = `${this.environment.getPuzzleProgress()}%`;
        }
        if (this.dom.pauseActions) {
          this.dom.pauseActions.textContent = String(this.environment.mirrorActions || 0);
        }
      } else if (this.state === GameState.WARD_CLEARED) {
        this.setMenuView(MenuView.RESULT);
        const hasNext = this.ward < WARD_BLUEPRINTS.length;
        const roman = ['I', 'II', 'III', 'IV', 'V'][this.ward - 1] || String(this.ward);
        const unlockedBp = this.newlyUnlockedWard
          ? WARD_BLUEPRINTS.find((b) => b.ward === this.newlyUnlockedWard)
          : null;
        const unlockedRoman = this.newlyUnlockedWard
          ? ['I', 'II', 'III', 'IV', 'V'][this.newlyUnlockedWard - 1] || String(this.newlyUnlockedWard)
          : '';
        const seals = this.environment.getSealProgress();

        this.dom.resultView.classList.add('result-panel--victory');
        this.dom.resultView.classList.remove('result-panel--defeat');
        this.dom.resultEyebrow.textContent = `Ward ${roman} Sealed`;
        this.dom.resultTitle.textContent = hasNext ? 'CHAMBER CLEARED' : 'FOUNDRY MASTERED';
        this.dom.resultSubtitle.textContent = hasNext
          ? `${this.wardName} optical lattice stabilized! Ready for the next foundry chamber.`
          : `All ${WARD_BLUEPRINTS.length} Crucible Catoptric chambers stabilized at full brilliance!`;

        if (unlockedBp) {
          this.dom.resultUnlockText.textContent = `Unlocked Ward ${unlockedRoman} — ${unlockedBp.name}!`;
          this.dom.resultUnlockBanner.classList.remove('is-hidden');
        } else {
          this.dom.resultUnlockBanner.classList.add('is-hidden');
        }

        this.dom.resultTime.textContent = this.formatTimer(this.elapsedTime);
        this.dom.resultSeals.textContent = `${seals.powered}/${seals.total}`;
        this.dom.resultProgress.textContent = '100%';
        this.dom.resultScore.textContent = this.score.toLocaleString();

        this.dom.btnResultNext.classList.remove('is-hidden');
        this.dom.btnResultNextLabel.textContent = hasNext ? `Next: Ward ${['I', 'II', 'III', 'IV', 'V'][this.ward] || this.ward + 1}` : 'Replay Campaign';
        this.dom.btnResultRetryLabel.textContent = 'Retry Ward';

        const res = this.lastResult;
        if (res && this.dom.resultStars) {
          this.dom.resultStars.classList.remove('is-hidden');
          this.dom.resultStarItems.forEach((starEl, idx) => {
            starEl.classList.toggle('is-earned', idx < res.stars);
          });
          if (this.dom.resultStarsLabel) {
            this.dom.resultStarsLabel.textContent = `${res.stars} / 3 Stars`;
          }
        }
        if (res && this.dom.resultReward) {
          this.dom.resultReward.classList.remove('is-hidden');
          if (this.dom.resultRewardName) this.dom.resultRewardName.textContent = res.rewardBadge;
          if (this.dom.resultRewardDetail) this.dom.resultRewardDetail.textContent = res.rewardDetail;
        }
        if (res && this.dom.resultBreakdown) {
          this.dom.resultBreakdown.classList.remove('is-hidden');
          if (this.dom.bdCompletion) this.dom.bdCompletion.textContent = `+${res.completionScore}`;
          if (this.dom.bdTime) this.dom.bdTime.textContent = `+${res.timeBonus}`;
          if (this.dom.bdEfficiency) this.dom.bdEfficiency.textContent = `+${res.efficiencyBonus}`;
          if (this.dom.bdSurgeChip && this.dom.bdSurge) {
            this.dom.bdSurgeChip.classList.toggle('is-hidden', res.surgeBonus <= 0);
            this.dom.bdSurge.textContent = `+${res.surgeBonus}`;
          }
        }
      } else if (this.state === GameState.GAME_OVER) {
        this.setMenuView(MenuView.RESULT);
        const roman = ['I', 'II', 'III', 'IV', 'V'][this.ward - 1] || String(this.ward);
        const seals = this.environment.getSealProgress();

        this.dom.resultView.classList.add('result-panel--defeat');
        this.dom.resultView.classList.remove('result-panel--victory');
        this.dom.resultUnlockBanner.classList.add('is-hidden');
        if (this.dom.resultStars) this.dom.resultStars.classList.add('is-hidden');
        if (this.dom.resultReward) this.dom.resultReward.classList.add('is-hidden');
        if (this.dom.resultBreakdown) this.dom.resultBreakdown.classList.add('is-hidden');
        this.dom.resultEyebrow.textContent = `Ward ${roman} — Containment Breach`;
        this.dom.resultTitle.textContent = 'FURNACE OVERFLOW';
        this.dom.resultSubtitle.textContent =
          this.failureReason || 'Crucible containment pressure exceeded safe limits before sealing the ward.';

        this.dom.resultTime.textContent = this.formatTimer(this.elapsedTime);
        this.dom.resultSeals.textContent = `${seals.powered}/${seals.total}`;
        this.dom.resultProgress.textContent = `${this.environment.getPuzzleProgress()}%`;
        this.dom.resultScore.textContent = this.score.toLocaleString();

        this.dom.btnResultNext.classList.add('is-hidden');
        this.dom.btnResultRetryLabel.textContent = 'Retry Ward';
      } else {
        overlayEyebrow.textContent = 'Aether & Ember Foundry • Mirror Ward';
        overlayTitle.textContent = 'CRUCIBLE CATOPTRIC';
        overlaySubtitle.textContent =
          'Channel the molten hearth and azure arc-lenses through the foundry halls to unseal the ward gate.';
        btnStartLabel.textContent = 'Start Game';
      }
    }

    getCanvasLogicalCoords(clientX, clientY) {
      const rect = this.dom.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      return {
        x: ((clientX - rect.left) / rect.width) * CONFIG.LOGICAL_WIDTH,
        y: ((clientY - rect.top) / rect.height) * CONFIG.LOGICAL_HEIGHT,
      };
    }

    onCanvasMouseDown(event) {
      if (this.state !== GameState.RUNNING || event.button !== 0) return;
      const pt = this.getCanvasLogicalCoords(event.clientX, event.clientY);
      if (!pt) return;

      const hover = this.environment.detectHover(pt.x, pt.y);
      if (hover && hover.kind === 'parabolic') {
        this.moveTarget = null;
        this.audio.playDishGrab();
        this.dragState = {
          item: hover.item,
          startX: pt.x,
          startY: pt.y,
          offsetX: hover.item.x - pt.x,
          offsetY: hover.item.y - pt.y,
          moved: false,
        };
        this.dom.canvas.style.cursor = 'grabbing';
      }
    }

    onWindowMouseUp(event) {
      if (!this.dragState || event.button !== 0) return;
      const { item, moved } = this.dragState;
      this.dragState = null;
      this.suppressNextClick = true;
      this.dom.canvas.style.cursor = 'pointer';

      if (!moved) {
        this.environment.rotateParabolic(item, event.shiftKey ? -1 : 1);
        this.syncHud();
      }
    }

    onCanvasTouchStart(event) {
      if (this.state !== GameState.RUNNING || !event.touches || event.touches.length === 0) return;
      const touch = event.touches[0];
      event.preventDefault();
      this.touchTap = { x: touch.clientX, y: touch.clientY, dragged: false };
      this.onCanvasMouseDown({ button: 0, clientX: touch.clientX, clientY: touch.clientY });
    }

    onCanvasTouchMove(event) {
      if (this.state !== GameState.RUNNING || !event.touches || event.touches.length === 0) return;
      const touch = event.touches[0];
      event.preventDefault();
      if (this.touchTap && Math.hypot(touch.clientX - this.touchTap.x, touch.clientY - this.touchTap.y) > 8) {
        this.touchTap.dragged = true;
      }
      this.onCanvasMouseMove({ clientX: touch.clientX, clientY: touch.clientY });
    }

    onCanvasTouchEnd(event) {
      if (this.state !== GameState.RUNNING) return;
      event.preventDefault();
      if (this.dragState) {
        this.onWindowMouseUp({ button: 0, shiftKey: false });
        this.suppressNextClick = false;
        this.touchTap = null;
        return;
      }
      if (this.touchTap && !this.touchTap.dragged) {
        const { x, y } = this.touchTap;
        this.suppressNextClick = false;
        this.onCanvasClick({ clientX: x, clientY: y, shiftKey: false });
      }
      this.touchTap = null;
    }

    onCanvasMouseMove(event) {
      const pt = this.getCanvasLogicalCoords(event.clientX, event.clientY);
      if (!pt) return;
      this.mouse.x = pt.x;
      this.mouse.y = pt.y;
      this.mouse.active = true;

      if (this.state !== GameState.RUNNING) return;

      if (this.dragState) {
        if (Math.hypot(pt.x - this.dragState.startX, pt.y - this.dragState.startY) > 5) {
          this.dragState.moved = true;
        }
        if (this.dragState.moved) {
          const movedDish = this.environment.moveParabolic(
            this.dragState.item,
            pt.x + this.dragState.offsetX,
            pt.y + this.dragState.offsetY
          );
          if (movedDish) {
            this.environment.pushCircleOutOfCircle(this.player, this.dragState.item);
            this.syncHud();
          }
        }
        this.dom.canvas.style.cursor = 'grabbing';
        return;
      }

      this.mouse.hovered = this.environment.detectHover(pt.x, pt.y);
      const isInteractive =
        this.mouse.hovered &&
        (this.mouse.hovered.kind === 'mirror' ||
          this.mouse.hovered.kind === 'parabolic' ||
          this.mouse.hovered.kind === 'valve' ||
          this.mouse.hovered.kind === 'receptor' ||
          (this.mouse.hovered.kind === 'gate' && this.mouse.hovered.item.open));
      this.dom.canvas.style.cursor = isInteractive ? 'pointer' : 'crosshair';
    }

    onCanvasMouseLeave() {
      this.mouse.active = false;
      this.mouse.hovered = null;
      if (!this.dragState) {
        this.dom.canvas.style.cursor = 'crosshair';
      }
    }

    onCanvasClick(event) {
      if (this.suppressNextClick) {
        this.suppressNextClick = false;
        return;
      }
      if (this.state !== GameState.RUNNING) return;
      const pt = this.getCanvasLogicalCoords(event.clientX, event.clientY);
      if (!pt) return;

      const hover = this.environment.detectHover(pt.x, pt.y);

      if (hover && (hover.kind === 'mirror' || hover.kind === 'valve' || hover.kind === 'parabolic')) {
        if (hover.kind === 'mirror' && hover.item.linkedSwitchId) {
          this.environment.nudgeLinkedSwitch(hover.item);
          return;
        }

        const dist = Math.hypot(this.player.x - hover.item.x, this.player.y - hover.item.y);
        if (dist <= CONFIG.CLICK_INTERACT_RADIUS) {
          if (hover.kind === 'mirror') {
            this.environment.rotateMirror(hover.item, event.shiftKey ? -1 : 1);
          } else if (hover.kind === 'parabolic') {
            this.environment.rotateParabolic(hover.item, event.shiftKey ? -1 : 1);
          } else {
            this.environment.toggleValve(hover.item, event.shiftKey ? -1 : 1);
          }
          this.syncHud();
        } else {
          this.moveTarget = {
            x: hover.item.x,
            y: hover.item.y,
            interact: { kind: hover.kind, item: hover.item, dir: event.shiftKey ? -1 : 1 },
          };
          this.stallTimer = 0;
          this.environment.addRipple(hover.item.x, hover.item.y, 34, '#ffd166');
        }
        return;
      }

      if (hover && hover.kind === 'receptor') {
        const dist = Math.hypot(this.player.x - hover.item.x, this.player.y - hover.item.y);
        if (dist <= CONFIG.CLICK_INTERACT_RADIUS) {
          const bonus = this.environment.activateReceptorDiagnostic(hover.item);
          if (typeof bonus === 'number') {
            this.score += bonus;
          }
          this.syncHud();
        } else {
          this.moveTarget = {
            x: hover.item.x,
            y: hover.item.y,
            interact: { kind: 'receptor', item: hover.item, dir: 1 },
          };
          this.stallTimer = 0;
          this.environment.addRipple(hover.item.x, hover.item.y, 34, '#ffd166');
        }
        return;
      }

      if (hover && hover.kind === 'gate') {
        if (!hover.item.open) {
          this.audio.playDenied();
          this.environment.addRipple(hover.item.x, hover.item.y, 40, '#ff3547');
          this.environment.showToast('Power all Optical Seals to unlock the Ward Gate');
          return;
        }
        this.moveTarget = { x: hover.item.x, y: hover.item.y, interact: null };
        this.stallTimer = 0;
        this.environment.addRipple(hover.item.x, hover.item.y, 34, '#5eead4');
        return;
      }

      if (hover && hover.kind === 'shutter' && !hover.item.open) {
        this.audio.playDenied();
        this.environment.showToast('Blast Shutter is sealed — toggle the connected Switch');
        return;
      }

      if (hover && hover.kind === 'slag') {
        this.audio.playDenied();
        const cx = hover.item.x + hover.item.w / 2;
        const cy = hover.item.y + hover.item.h / 2;
        this.environment.addRipple(cx, cy, 42, hover.item.meltable ? '#ff9c47' : '#ff3547');
        this.environment.showToast(
          hover.item.meltable
            ? 'Cooling Slag Crust — focus golden sunlight onto it to melt'
            : 'Hardened Slag Crust — blocks light and movement'
        );
        return;
      }

      if (hover && hover.kind === 'movingObstacle') {
        this.audio.playDenied();
        this.environment.addRipple(hover.item.cx, hover.item.cy, 44, '#ff9c47');
        this.environment.showToast('Oscillating Piston Baffle — time beams with its open stroke');
        return;
      }

      this.moveTarget = { x: pt.x, y: pt.y, interact: null };
      this.stallTimer = 0;
      this.environment.addRipple(pt.x, pt.y, 26, '#ffd166');
    }

    onCanvasContextMenu(event) {
      if (this.state !== GameState.RUNNING) return;
      event.preventDefault();
      const pt = this.getCanvasLogicalCoords(event.clientX, event.clientY);
      if (!pt) return;

      const hover = this.environment.detectHover(pt.x, pt.y);
      if (hover && hover.kind === 'parabolic') {
        this.environment.rotateParabolic(hover.item, -1);
        this.syncHud();
        return;
      }

      if (hover && hover.kind === 'valve' && Array.isArray(hover.item.targetMirrors)) {
        const dist = Math.hypot(this.player.x - hover.item.x, this.player.y - hover.item.y);
        if (dist <= CONFIG.CLICK_INTERACT_RADIUS) {
          this.environment.toggleValve(hover.item, -1);
          this.syncHud();
        } else {
          this.moveTarget = {
            x: hover.item.x,
            y: hover.item.y,
            interact: { kind: 'valve', item: hover.item, dir: -1 },
          };
          this.stallTimer = 0;
        }
        return;
      }

      if (hover && hover.kind === 'mirror') {
        if (hover.item.linkedSwitchId) {
          this.environment.nudgeLinkedSwitch(hover.item);
          return;
        }
        const dist = Math.hypot(this.player.x - hover.item.x, this.player.y - hover.item.y);
        if (dist <= CONFIG.CLICK_INTERACT_RADIUS) {
          this.environment.rotateMirror(hover.item, -1);
          this.syncHud();
        } else {
          this.moveTarget = {
            x: hover.item.x,
            y: hover.item.y,
            interact: { kind: 'mirror', item: hover.item, dir: -1 },
          };
          this.stallTimer = 0;
        }
      }
    }

    onCanvasWheel(event) {
      if (this.state !== GameState.RUNNING) return;
      const pt = this.getCanvasLogicalCoords(event.clientX, event.clientY);
      if (!pt) return;

      const hover = this.environment.detectHover(pt.x, pt.y);
      if (hover && hover.kind === 'parabolic') {
        event.preventDefault();
        const dir = event.deltaY > 0 ? 1 : -1;
        this.environment.rotateParabolic(hover.item, dir);
        this.syncHud();
        return;
      }

      if (hover && hover.kind === 'valve' && Array.isArray(hover.item.targetMirrors)) {
        event.preventDefault();
        const dist = Math.hypot(this.player.x - hover.item.x, this.player.y - hover.item.y);
        if (dist <= CONFIG.CLICK_INTERACT_RADIUS) {
          const dir = event.deltaY > 0 ? 1 : -1;
          this.environment.toggleValve(hover.item, dir);
          this.syncHud();
        } else {
          this.audio.playDenied();
          this.environment.showToast('Move closer to turn this Mirror Switch');
        }
        return;
      }

      if (hover && hover.kind === 'mirror') {
        event.preventDefault();
        if (hover.item.linkedSwitchId) {
          this.environment.nudgeLinkedSwitch(hover.item);
          return;
        }
        const dist = Math.hypot(this.player.x - hover.item.x, this.player.y - hover.item.y);
        if (dist <= CONFIG.CLICK_INTERACT_RADIUS) {
          const dir = event.deltaY > 0 ? 1 : -1;
          this.environment.rotateMirror(hover.item, dir);
          this.syncHud();
        } else {
          this.audio.playDenied();
          this.environment.showToast('Move closer to scroll-rotate this mirror');
        }
      }
    }

    onKeyDown(event) {
      const code = event.code;
      const activeTag = document.activeElement ? document.activeElement.tagName : '';

      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        (code === 'Space' && activeTag !== 'BUTTON')
      ) {
        event.preventDefault();
      }

      if (code === 'Escape') {
        if (this.state === GameState.READY && this.menuView !== MenuView.HOME) {
          this.setMenuView(MenuView.HOME);
          return;
        }
        if (this.state === GameState.PAUSED && this.menuView !== MenuView.PAUSE) {
          this.setMenuView(MenuView.PAUSE);
          return;
        }
        if (this.state === GameState.RUNNING || this.state === GameState.PAUSED) {
          this.togglePause();
          return;
        }
      }

      if (code === 'KeyP') {
        if (this.state === GameState.RUNNING || this.state === GameState.PAUSED) {
          this.togglePause();
          return;
        }
      }

      if (this.state === GameState.RUNNING) {
        if (code === 'KeyR' && !event.repeat) {
          this.restartCurrentWard();
          return;
        }

        if ((code === 'KeyE' || code === 'Space') && !event.repeat) {
          const dir = event.shiftKey ? -1 : 1;
          const result = this.environment.interactNearest(this.player, dir);
          if (typeof result === 'number') {
            this.score += result;
          }
          if (result) {
            this.syncHud();
          }
          return;
        }

        if (code === 'KeyQ' && !event.repeat) {
          const result = this.environment.interactNearest(this.player, -1);
          if (typeof result === 'number') {
            this.score += result;
          }
          if (result) {
            this.syncHud();
          }
          return;
        }

        if ((code === 'KeyF' || code === 'ShiftLeft' || code === 'ShiftRight') && !event.repeat) {
          const dish = this.environment.findNearestParabolic(
            this.player.x,
            this.player.y,
            CONFIG.INTERACT_RADIUS
          );
          if (dish) {
            this.grabbedParabolic = dish;
            this.audio.playDishGrab();
            this.environment.addFloatingLabel(dish.x, dish.y - 18, 'GRABBED', '#ffd166');
          }
        }
      }

      if (code === 'Enter' && activeTag !== 'BUTTON') {
        if (this.state === GameState.READY && this.menuView === MenuView.HOME) {
          event.preventDefault();
          this.audio.playChime(520, 0.12, 0.06);
          this.start();
          return;
        }
        if (this.state === GameState.GAME_OVER && this.menuView === MenuView.RESULT) {
          event.preventDefault();
          this.audio.playChime(460, 0.1, 0.05);
          this.resetWorld('retry');
          this.setMenuView(MenuView.HOME);
          this.setState(GameState.RUNNING);
          this.audio.playFurnaceIgnite();
          return;
        }
        if (this.state === GameState.WARD_CLEARED && this.menuView === MenuView.RESULT) {
          event.preventDefault();
          this.audio.playChime(560, 0.12, 0.06);
          this.advanceToNextWard();
          return;
        }
      }

      this.keys.add(code);
    }

    onKeyUp(event) {
      this.keys.delete(event.code);
      if (
        event.code === 'KeyF' ||
        event.code === 'ShiftLeft' ||
        event.code === 'ShiftRight'
      ) {
        if (!this.keys.has('KeyF') && !this.keys.has('ShiftLeft') && !this.keys.has('ShiftRight')) {
          this.grabbedParabolic = null;
        }
      }
    }

    startLoop() {
      if (this.animationFrameId !== null) {
        cancelAnimationFrame(this.animationFrameId);
      }
      this.lastTimestamp = performance.now();
      this.animationFrameId = requestAnimationFrame(this.handleFrame);
    }

    loop(timestamp) {
      const rawDelta = (timestamp - this.lastTimestamp) / 1000;
      this.lastTimestamp = timestamp;
      const dt = Math.min(Math.max(rawDelta, 0), CONFIG.MAX_DELTA_SECONDS);

      if (rawDelta > 0) {
        const instantFps = 1 / rawDelta;
        this.fps = this.fps * 0.9 + instantFps * 0.1;
      }

      this.menuTime += dt;
      if (this.state !== GameState.PAUSED) {
        this.foundry.update(dt);
      }

      if (this.state === GameState.RUNNING) {
        this.update(dt);
      }

      this.render();
      this.animationFrameId = requestAnimationFrame(this.handleFrame);
    }

    update(dt) {
      this.elapsedTime += dt;

      let moveX = 0;
      let moveY = 0;

      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveY -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveY += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveX -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;

      const usingKeyboard = moveX !== 0 || moveY !== 0;
      if (usingKeyboard) {
        this.moveTarget = null;
      } else if (this.moveTarget) {
        const dx = this.moveTarget.x - this.player.x;
        const dy = this.moveTarget.y - this.player.y;
        const dist = Math.hypot(dx, dy);

        if (this.moveTarget.interact && dist <= CONFIG.INTERACT_RADIUS - 8) {
          const { kind, item, dir } = this.moveTarget.interact;
          this.moveTarget = null;
          if (kind === 'mirror') {
            if (item.linkedSwitchId) {
              this.environment.nudgeLinkedSwitch(item);
            } else {
              this.environment.rotateMirror(item, dir);
            }
          } else if (kind === 'parabolic') {
            this.environment.rotateParabolic(item, dir);
          } else if (kind === 'valve') {
            this.environment.toggleValve(item, dir);
          } else if (kind === 'receptor') {
            const bonus = this.environment.activateReceptorDiagnostic(item);
            if (typeof bonus === 'number') {
              this.score += bonus;
            }
          }
          this.syncHud();
        } else if (dist <= 8) {
          this.moveTarget = null;
        } else {
          moveX = dx / dist;
          moveY = dy / dist;
        }
      }

      if (moveX !== 0 && moveY !== 0 && usingKeyboard) {
        const invSqrt2 = Math.SQRT1_2;
        moveX *= invSqrt2;
        moveY *= invSqrt2;
      }

      const speedCap = this.grabbedParabolic ? this.player.speed * 0.72 : this.player.speed;

      if (moveX !== 0 || moveY !== 0) {
        const targetVx = moveX * speedCap;
        const targetVy = moveY * speedCap;
        const blend = Math.min(1, dt * (CONFIG.PLAYER_ACCEL / this.player.speed));
        this.player.vx += (targetVx - this.player.vx) * blend;
        this.player.vy += (targetVy - this.player.vy) * blend;
      } else {
        const damping = Math.exp(-CONFIG.PLAYER_FRICTION * dt);
        this.player.vx *= damping;
        this.player.vy *= damping;
        if (Math.hypot(this.player.vx, this.player.vy) < 4) {
          this.player.vx = 0;
          this.player.vy = 0;
        }
      }

      const prevX = this.player.x;
      const prevY = this.player.y;

      this.player.x += this.player.vx * dt;
      this.player.y += this.player.vy * dt;

      if (this.grabbedParabolic) {
        const stepDx = this.player.x - prevX;
        const stepDy = this.player.y - prevY;
        if (Math.hypot(stepDx, stepDy) > 0.01) {
          this.environment.moveParabolic(
            this.grabbedParabolic,
            this.grabbedParabolic.x + stepDx,
            this.grabbedParabolic.y + stepDy
          );
        }
        this.environment.resolvePlayerCollisions(this.player, this.grabbedParabolic.id);
        const grabDist = Math.hypot(
          this.player.x - this.grabbedParabolic.x,
          this.player.y - this.grabbedParabolic.y
        );
        if (grabDist > CONFIG.INTERACT_RADIUS + 18) {
          this.grabbedParabolic = null;
        }
      } else {
        this.environment.resolvePlayerCollisions(this.player);
      }

      if (this.moveTarget) {
        const moved = Math.hypot(this.player.x - prevX, this.player.y - prevY);
        if (moved < 0.25) {
          this.stallTimer += dt;
          if (this.stallTimer > 0.35) {
            this.moveTarget = null;
            this.stallTimer = 0;
          }
        } else {
          this.stallTimer = 0;
        }
      }

      if (this.mouse.active && !this.dragState) {
        this.mouse.hovered = this.environment.detectHover(this.mouse.x, this.mouse.y);
      }

      this.environment.update(dt, this.player);

      // Check Wrong-Beam Receiver Overload & Containment Timer limits
      const wrongHit = this.environment.receptors.some((r) => r.wrongBeamHit);
      if (wrongHit) {
        const prevHeat = this.overloadHeat;
        this.overloadHeat = Math.min(1, this.overloadHeat + dt * 0.22);
        if (prevHeat <= 0.05 && this.overloadHeat > 0.05) {
          this.audio.playOverloadWarning();
          this.environment.showToast('Arc Mismatch! Redirect beam off the wrong receiver!', 2.2);
        }
        if (this.overloadHeat >= 1) {
          this.failureReason = 'Arc resonance overload triggered by mismatched beam energy hitting a receiver.';
          this.audio.playGameOver();
          this.setState(GameState.GAME_OVER);
          return;
        }
      } else if (this.overloadHeat > 0) {
        this.overloadHeat = Math.max(0, this.overloadHeat - dt * 0.35);
      }

      const activeBp = this.environment.blueprint;
      if (activeBp && activeBp.timeLimit) {
        const remaining = activeBp.timeLimit - this.elapsedTime;
        const ceilRem = Math.ceil(remaining);
        if (ceilRem <= 10 && ceilRem >= 1 && ceilRem !== this.lastCountdownWarn) {
          this.lastCountdownWarn = ceilRem;
          this.audio.playOverloadWarning();
          if (ceilRem === 10) {
            this.environment.showToast('Warning: 10s until Furnace Overflow!', 2.0);
          }
        }
        if (remaining <= 0) {
          this.failureReason = `Containment timer expired in ${this.wardName} before the Ward Gate was unsealed.`;
          this.audio.playGameOver();
          this.setState(GameState.GAME_OVER);
          return;
        }
      }

      this.syncHud();

      // Update player sunlight-prism trail snapshots
      for (let i = this.playerTrail.length - 1; i >= 0; i -= 1) {
        this.playerTrail[i].life -= dt;
        if (this.playerTrail[i].life <= 0) {
          this.playerTrail.splice(i, 1);
        }
      }
      if (Math.hypot(this.player.vx, this.player.vy) > 25) {
        const last = this.playerTrail[this.playerTrail.length - 1];
        if (!last || Math.hypot(this.player.x - last.x, this.player.y - last.y) > 5) {
          this.playerTrail.push({ x: this.player.x, y: this.player.y, life: 0.34, maxLife: 0.34 });
          if (this.playerTrail.length > 18) {
            this.playerTrail.shift();
          }
        }
      }

      if (this.environment.isPlayerAtOpenGate(this.player)) {
        const result = this.computeWardScoreBreakdown(this.ward);
        this.lastResult = result;
        this.score = this.wardStartScore + result.wardEarned;
        this.recordWardCompletion(
          this.ward,
          result.wardEarned,
          this.elapsedTime,
          result.stars,
          result.rewardBadge
        );
        this.audio.playLevelComplete(this.ward);
        this.setState(GameState.WARD_CLEARED);
      }
    }

    render() {
      const ctx = this.ctx;
      const isPlaying =
        this.state === GameState.RUNNING ||
        this.state === GameState.PAUSED ||
        this.state === GameState.WARD_CLEARED ||
        this.state === GameState.GAME_OVER;

      this.foundry.render(ctx, this.menuTime, isPlaying, isPlaying && this.ward === 1);

      if (isPlaying) {
        this.environment.render(
          ctx,
          this.menuTime,
          this.player,
          this.mouse.hovered,
          this.moveTarget,
          this.grabbedParabolic
        );
        this.renderPlayer(ctx);
        this.renderDangerFeedback(ctx);
      }

      if (this.settings.telemetry) {
        this.renderTelemetry(ctx);
      }
    }

    renderPlayer(ctx) {
      const { x, y, radius } = this.player;
      const speedRatio = Math.min(1, Math.hypot(this.player.vx, this.player.vy) / this.player.speed);
      const pulse = 1 + Math.sin(this.elapsedTime * 4) * 0.08 + speedRatio * 0.08;

      ctx.save();
      // Tapered sunlight-aether trail behind the moving prism orb
      if (this.playerTrail.length > 1) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 1; i < this.playerTrail.length; i += 1) {
          const prev = this.playerTrail[i - 1];
          const curr = this.playerTrail[i];
          const frac = Math.max(0, curr.life / curr.maxLife);
          ctx.strokeStyle = `rgba(255, 198, 92, ${frac * 0.42})`;
          ctx.lineWidth = Math.max(1.5, radius * 0.9 * frac);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.beginPath();
      ctx.arc(x, y, radius * 2.0 * pulse, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(x, y, radius * 1.4 * pulse, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 140, 48, 0.26)';
      ctx.fill();

      const orbGrad = ctx.createRadialGradient(x - 4, y - 4, 2, x, y, radius);
      orbGrad.addColorStop(0, '#fff7d6');
      orbGrad.addColorStop(0.55, '#ffb347');
      orbGrad.addColorStop(1, '#e63946');
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = orbGrad;
      ctx.fill();

      ctx.lineWidth = 2;
      ctx.strokeStyle = '#7be3ff';
      ctx.stroke();
      ctx.restore();
    }

    renderDangerFeedback(ctx) {
      const bp = this.environment.blueprint;
      const limit = bp && bp.timeLimit ? bp.timeLimit : null;
      const remaining = limit ? Math.max(0, limit - this.elapsedTime) : Infinity;
      const timerRatio = remaining <= 20 ? 1 - remaining / 20 : 0;
      const intensity = Math.max(this.overloadHeat, timerRatio * 0.85);
      if (intensity <= 0.04) return;

      const pulse = 0.65 + Math.sin(this.menuTime * 8) * 0.35;
      ctx.save();
      const grad = ctx.createRadialGradient(
        CONFIG.LOGICAL_WIDTH * 0.5,
        CONFIG.LOGICAL_HEIGHT * 0.5,
        CONFIG.LOGICAL_HEIGHT * 0.32,
        CONFIG.LOGICAL_WIDTH * 0.5,
        CONFIG.LOGICAL_HEIGHT * 0.5,
        CONFIG.LOGICAL_WIDTH * 0.58
      );
      grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      grad.addColorStop(1, `rgba(255, 53, 71, ${0.42 * intensity * pulse})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, CONFIG.LOGICAL_WIDTH, CONFIG.LOGICAL_HEIGHT);
      ctx.restore();
    }

    renderTelemetry(ctx) {
      const totalParticles =
        this.foundry.embers.length +
        this.foundry.aetherMotes.length +
        this.foundry.sparks.length;

      ctx.save();
      ctx.fillStyle = 'rgba(10, 8, 14, 0.78)';
      ctx.fillRect(24, 24, 174, 42);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(24, 24, 174, 42);

      ctx.fillStyle = '#7be3ff';
      ctx.font = '12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.fillText(`FPS: ${Math.round(this.fps)}`, 34, 42);
      ctx.fillStyle = '#ffd166';
      ctx.fillText(`PARTICLES: ${totalParticles}`, 34, 58);
      ctx.restore();
    }
  }

  function bootstrap() {
    const game = new CrucibleGame();
    const initialized = game.init();

    if (!initialized) {
      const status = document.getElementById('init-status');
      if (status) {
        status.textContent = 'Initialization failed';
      }
      return;
    }

    window.CrucibleCatoptric = game;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
