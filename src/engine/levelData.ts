export interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'stone' | 'moss' | 'crumble' | 'wall' | 'branch' | 'cave';
  baseY?: number;
  sinking?: boolean;
  loose?: boolean;
  fallOnce?: boolean;
  grabbedOnce?: boolean;
  falling?: boolean;
  fallVy?: number;
  breakTimer?: number;
  broken?: boolean;
  respawnTimer?: number;
  noCheckpoint?: boolean;
}

export interface SwingBar {
  id: string;
  x: number;
  y: number;
  width: number;
}

export interface ClimbingHold {
  id: string;
  x: number;
  y: number;
  baseY?: number;
  side: 'left' | 'right' | 'center';
  loose?: boolean;
  fallOnce?: boolean;
  falling?: boolean;
  fallVy?: number;
  breakTimer?: number;
  broken?: boolean;
  respawnTimer?: number;
}

export interface ClimbingBoulderWall {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  holds: ClimbingHold[];
}

export interface CliffSpinDisc {
  id: string;
  x: number;
  y: number;
  baseX: number;
  slideRange: number;
  slideSpeed: number;
  radius: number;
  angle: number;
  rotSpeed: number;
  gripOffsets: number[];
}

export interface LowArch {
  x: number;
  y: number; // bottom clearance y
  w: number;
  h: number;
  label?: string;
}

export interface CoinItem {
  id: string;
  x: number;
  y: number;
  secret?: boolean;
  collected?: boolean;
}

export interface GrappleAnchor {
  id: string;
  x: number;
  y: number;
}

export interface InsectHazard {
  id: string;
  x: number;
  y: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  axis: 'x' | 'y';
  speed: number;
  facing: 1 | -1;
}

export interface NettleHazard {
  x: number;
  y: number;
  w: number;
}

export interface FoodItem {
  id: string;
  x: number;
  y: number;
  name: string;
  color: string;
  collected?: boolean;
}

export interface PickupItem {
  id: string;
  x: number;
  y: number;
  kind: 'safety_gear' | 'grapple_hook' | 'dagger' | 'machete' | 'obsidian_blade' | 'parrot';
  label: string;
  collected?: boolean;
}

export interface PendulumTrap {
  cx: number;
  cy: number;
  length: number;
  speed: number;
  phase: number;
}

export interface ShadowEnemy {
  id: string;
  x: number;
  y: number;
  minX: number;
  maxX: number;
  hp: number;
  facing: 1 | -1;
}

export interface TutorialSign {
  x: number;
  y: number;
  text: string;
}

export interface CheckpointShrine {
  id: string;
  x: number;
  y: number;
  zone: string;
  activated?: boolean;
}

// ---------------- LEVEL 1: LUSH JUNGLE & MOSSY RUINS (~24,000px escalating sprint) ----------------
export function createLevel1Data() {
  const groundY = 470;
  // Rare single cracked slabs placed ~4,500px apart, far from slide arches & hurdles
  const crackPositions = [1150, 5600, 10400, 15200, 20100];
  const crackWidth = 92;

  const platforms: Platform[] = [];
  let cursor = -120;
  crackPositions.forEach((cx) => {
    platforms.push({ x: cursor, y: groundY, w: cx - cursor, h: 120, kind: 'stone' });
    platforms.push({ x: cx, y: groundY, baseY: groundY, w: crackWidth, h: 120, kind: 'crumble' });
    cursor = cx + crackWidth;
  });
  platforms.push({ x: cursor, y: groundY, w: 24400 - cursor, h: 120, kind: 'stone' });

  // Challenging solid temple hurdle pillars & stepped monoliths to jump cleanly over
  const hurdleSpecs = [
    { x: 2850, h: 46, w: 46 },
    { x: 3920, h: 52, w: 48 },
    { x: 5150, h: 54, w: 48 },
    { x: 6950, h: 56, w: 50 },
    { x: 8100, h: 48, w: 46 },
    { x: 8290, h: 66, w: 50 }, // double hurdle rhythm!
    { x: 11050, h: 56, w: 48 },
    { x: 12050, h: 62, w: 52 },
    { x: 14050, h: 54, w: 48 },
    { x: 16850, h: 58, w: 50 },
    { x: 17950, h: 64, w: 52 },
    { x: 18160, h: 48, w: 46 },
    { x: 20750, h: 62, w: 52 },
    { x: 22450, h: 66, w: 54 },
  ];
  hurdleSpecs.forEach((hr) => {
    platforms.push({ x: hr.x, y: groundY - hr.h, w: hr.w, h: hr.h, kind: 'stone' });
  });

  // Multi-tiered Secret Alcoves & Mossy Ruin Terraces across the Temple Zones
  const alcoveBaseXs = [1500, 3400, 6300, 8600, 11300, 13450, 16150, 18600, 21100, 22700];
  const coins: CoinItem[] = [];
  alcoveBaseXs.forEach((ax, idx) => {
    platforms.push({ x: ax, y: 390, w: 125, h: 22, kind: 'moss' });
    platforms.push({ x: ax + 140, y: 315, w: 210, h: 24, kind: 'moss' });
    if (idx % 2 === 1) {
      platforms.push({ x: ax + 370, y: 245, w: 165, h: 22, kind: 'moss' });
      coins.push({ id: `l1s-${idx}`, x: ax + 450, y: 205, secret: true });
      coins.push({ id: `l1ac-${idx}`, x: ax + 245, y: 275 });
    } else {
      coins.push({ id: `l1s-${idx}`, x: ax + 245, y: 275, secret: true });
    }
  });

  // Slide Arches + thrilling combo double-arches placed strictly on flat stone clear of cracks & hurdles
  const archXs = [2350, 4550, 7450, 9650, 10080, 12550, 14550, 14920, 17350, 19450, 21750, 23250];
  const arches: LowArch[] = archXs.map((ax, i) => ({
    x: ax,
    y: groundY - 38,
    w: 120,
    h: 90,
    label: i === 0 ? 'SLIDE' : undefined,
  }));

  // Trail coins leading across paths, hurdles, and arches
  for (let x = 360; x < 23600; x += 420) {
    const nearCrack = crackPositions.some((c) => Math.abs(x - c) < 110);
    const nearHurdle = hurdleSpecs.find((h) => Math.abs(x - (h.x + h.w / 2)) < 55);
    if (!nearCrack) {
      coins.push({ id: `l1c-${x}`, x, y: nearHurdle ? groundY - nearHurdle.h - 32 : groundY - 35 });
    }
  }

  const checkpoints: CheckpointShrine[] = [
    { id: 'cp1-1', x: 4200, y: groundY, zone: 'Zone II · Flooded Causeway' },
    { id: 'cp1-2', x: 9200, y: groundY, zone: 'Zone III · Sunken Courtyard' },
    { id: 'cp1-3', x: 14250, y: groundY, zone: 'Zone IV · Sunlit Cloister' },
    { id: 'cp1-4', x: 19000, y: groundY, zone: 'Zone V · Inner Sanctum Approach' },
  ];

  const signs: TutorialSign[] = [
    { x: 960, y: groundY - 55, text: 'Cracked ruin ahead! Jump [Space / W] over or out before it sinks!' },
    { x: 2210, y: groundY - 55, text: 'Slide [S / Down] under the hanging arch! Speed ramps up ahead!' },
    { x: 2740, y: groundY - 55, text: 'Leap over Temple Hurdles — the Sabre-Tooth is picking up pace!' },
    { x: 4200, y: groundY - 68, text: 'Shrine Checkpoint: Flooded Causeway' },
  ];

  return { platforms, arches, coins, signs, checkpoints, goalX: 23950, goalY: groundY };
}

// ---------------- LEVEL 2: JUNGLE MOUNTAIN CLIMBING FACE (Astro's Playroom GPU Jungle Style) ----------------
export function createLevel2Data() {
  // Continuous cliff ascent with compact shrine rest ledges and summit sanctuary
  const platforms: Platform[] = [
    // Base Foothills Trailhead (y=5400)
    { x: 40, y: 5400, w: 620, h: 160, kind: 'moss' },

    // Climbing Frame Top Ledges (mossy crest ledges atop each boulder climb)
    { x: 340, y: 4720, w: 340, h: 22, kind: 'moss', noCheckpoint: true },
    { x: 340, y: 3820, w: 340, h: 22, kind: 'moss', noCheckpoint: true },

    // Rest Terrace I atop West Cliff (y=3635)
    { x: 340, y: 3635, w: 360, h: 46, kind: 'moss' },

    // Central Buttress Footing after Waterfall Grapple & Bar (y=3635)
    { x: 860, y: 3635, w: 360, h: 46, kind: 'moss' },

    // Climbing Frame Top Ledges atop Central Buttress climbs
    { x: 860, y: 2800, w: 360, h: 22, kind: 'moss', noCheckpoint: true },
    { x: 860, y: 1960, w: 360, h: 22, kind: 'moss', noCheckpoint: true },

    // Rest Terrace II atop Central Buttress (y=1620)
    { x: 860, y: 1620, w: 360, h: 46, kind: 'stone' },

    // East Summit Spire Base after Skyway Grapple & Bar (y=1620)
    { x: 1400, y: 1620, w: 360, h: 46, kind: 'moss' },

    // Mid-Spire Shrine Ledge (y=1020)
    { x: 1400, y: 1020, w: 360, h: 42, kind: 'stone' },

    // Mountain Summit Sanctuary Plateau (y=320)
    { x: 1360, y: 320, w: 580, h: 74, kind: 'moss' },
  ];

  // Cliff-Mounted Spinning Discs (player clings to outer holds & rides the rotation, some sliding side-to-side!)
  const spinDiscs: CliffSpinDisc[] = [
    {
      id: 'sd1',
      x: 510,
      y: 4645,
      baseX: 510,
      slideRange: 0,
      slideSpeed: 0,
      radius: 52,
      angle: 0,
      rotSpeed: 1.65,
      gripOffsets: [0, Math.PI * 0.66, Math.PI * 1.33],
    },
    {
      id: 'sd2',
      x: 510,
      y: 3755,
      baseX: 510,
      slideRange: 85,
      slideSpeed: 1.45,
      radius: 50,
      angle: 0.7,
      rotSpeed: -1.85,
      gripOffsets: [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5],
    },
    {
      id: 'sd3',
      x: 1040,
      y: 1890,
      baseX: 1040,
      slideRange: 0,
      slideSpeed: 0,
      radius: 54,
      angle: 0.3,
      rotSpeed: 1.95,
      gripOffsets: [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5],
    },
    {
      id: 'sd4',
      x: 1040,
      y: 1740,
      baseX: 1040,
      slideRange: 92,
      slideSpeed: 1.65,
      radius: 50,
      angle: 1.5,
      rotSpeed: -2.05,
      gripOffsets: [0, Math.PI * 0.66, Math.PI * 1.33],
    },
    {
      id: 'sd5',
      x: 1580,
      y: 925,
      baseX: 1580,
      slideRange: 98,
      slideSpeed: 1.8,
      radius: 52,
      angle: 0.9,
      rotSpeed: 2.2,
      gripOffsets: [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5],
    },
  ];

  // Continuous Cliff Boulder Sections (Directional L/R/Both holds + One-Way Purple Falling holds + Loose Orange holds)
  const boulders: ClimbingBoulderWall[] = [
    {
      id: 'boulder-w1',
      x: 340,
      y: 4720,
      w: 340,
      h: 680,
      holds: [
        { id: 'w1-1', x: 415, y: 5345, baseY: 5345, side: 'left' },
        { id: 'w1-2', x: 595, y: 5285, baseY: 5285, side: 'right' },
        { id: 'w1-3', x: 420, y: 5225, baseY: 5225, side: 'left' },
        { id: 'w1-4', x: 510, y: 5165, baseY: 5165, side: 'center', fallOnce: true },
        { id: 'w1-5', x: 595, y: 5105, baseY: 5105, side: 'right' },
        { id: 'w1-6', x: 420, y: 5045, baseY: 5045, side: 'left', loose: true },
        { id: 'w1-7', x: 595, y: 4985, baseY: 4985, side: 'right', fallOnce: true },
        { id: 'w1-8', x: 510, y: 4925, baseY: 4925, side: 'center' },
        { id: 'w1-9', x: 420, y: 4865, baseY: 4865, side: 'left' },
        { id: 'w1-10', x: 590, y: 4805, baseY: 4805, side: 'right', fallOnce: true },
        { id: 'w1-11', x: 510, y: 4745, baseY: 4745, side: 'center' },
      ],
    },
    {
      id: 'boulder-w2',
      x: 340,
      y: 3820,
      w: 340,
      h: 650,
      holds: [
        { id: 'w2-1', x: 510, y: 4440, baseY: 4440, side: 'center' },
        { id: 'w2-2', x: 420, y: 4380, baseY: 4380, side: 'left' },
        { id: 'w2-3', x: 595, y: 4320, baseY: 4320, side: 'right', fallOnce: true },
        { id: 'w2-4', x: 420, y: 4260, baseY: 4260, side: 'left' },
        { id: 'w2-5', x: 510, y: 4200, baseY: 4200, side: 'center', loose: true },
        { id: 'w2-6', x: 595, y: 4140, baseY: 4140, side: 'right', fallOnce: true },
        { id: 'w2-7', x: 420, y: 4080, baseY: 4080, side: 'left' },
        { id: 'w2-8', x: 595, y: 4020, baseY: 4020, side: 'right' },
        { id: 'w2-9', x: 510, y: 3960, baseY: 3960, side: 'center', fallOnce: true },
        { id: 'w2-10', x: 420, y: 3900, baseY: 3900, side: 'left', loose: true },
        { id: 'w2-11', x: 510, y: 3845, baseY: 3845, side: 'center' },
      ],
    },
    {
      id: 'boulder-c1',
      x: 860,
      y: 2800,
      w: 360,
      h: 835,
      holds: [
        { id: 'c1-1', x: 945, y: 3575, baseY: 3575, side: 'left' },
        { id: 'c1-2', x: 1135, y: 3515, baseY: 3515, side: 'right' },
        { id: 'c1-3', x: 1040, y: 3455, baseY: 3455, side: 'center', fallOnce: true },
        { id: 'c1-4', x: 945, y: 3395, baseY: 3395, side: 'left' },
        { id: 'c1-5', x: 1135, y: 3335, baseY: 3335, side: 'right', loose: true },
        { id: 'c1-6', x: 945, y: 3275, baseY: 3275, side: 'left', fallOnce: true },
        { id: 'c1-7', x: 1040, y: 3215, baseY: 3215, side: 'center' },
        { id: 'c1-8', x: 1135, y: 3155, baseY: 3155, side: 'right' },
        { id: 'c1-9', x: 945, y: 3095, baseY: 3095, side: 'left', fallOnce: true },
        { id: 'c1-10', x: 1135, y: 3035, baseY: 3035, side: 'right' },
        { id: 'c1-11', x: 1040, y: 2975, baseY: 2975, side: 'center', loose: true },
        { id: 'c1-12', x: 945, y: 2915, baseY: 2915, side: 'left', fallOnce: true },
        { id: 'c1-13', x: 1130, y: 2865, baseY: 2865, side: 'right' },
        { id: 'c1-14', x: 1040, y: 2820, baseY: 2820, side: 'center' },
      ],
    },
    {
      id: 'boulder-c2',
      x: 860,
      y: 1960,
      w: 360,
      h: 585,
      holds: [
        { id: 'c2-1', x: 1040, y: 2515, baseY: 2515, side: 'center' },
        { id: 'c2-2', x: 945, y: 2455, baseY: 2455, side: 'left' },
        { id: 'c2-3', x: 1135, y: 2395, baseY: 2395, side: 'right', fallOnce: true },
        { id: 'c2-4', x: 945, y: 2335, baseY: 2335, side: 'left', loose: true },
        { id: 'c2-5', x: 1040, y: 2275, baseY: 2275, side: 'center' },
        { id: 'c2-6', x: 1135, y: 2215, baseY: 2215, side: 'right', fallOnce: true },
        { id: 'c2-7', x: 945, y: 2155, baseY: 2155, side: 'left' },
        { id: 'c2-8', x: 1135, y: 2095, baseY: 2095, side: 'right', loose: true },
        { id: 'c2-9', x: 950, y: 2035, baseY: 2035, side: 'left', fallOnce: true },
        { id: 'c2-10', x: 1040, y: 1985, baseY: 1985, side: 'center' },
      ],
    },
    {
      id: 'boulder-e1',
      x: 1400,
      y: 1020,
      w: 360,
      h: 600,
      holds: [
        { id: 'e1-1', x: 1485, y: 1560, baseY: 1560, side: 'left' },
        { id: 'e1-2', x: 1675, y: 1500, baseY: 1500, side: 'right' },
        { id: 'e1-3', x: 1580, y: 1440, baseY: 1440, side: 'center', fallOnce: true },
        { id: 'e1-4', x: 1485, y: 1380, baseY: 1380, side: 'left' },
        { id: 'e1-5', x: 1675, y: 1320, baseY: 1320, side: 'right', loose: true },
        { id: 'e1-6', x: 1485, y: 1260, baseY: 1260, side: 'left', fallOnce: true },
        { id: 'e1-7', x: 1580, y: 1200, baseY: 1200, side: 'center' },
        { id: 'e1-8', x: 1675, y: 1140, baseY: 1140, side: 'right', fallOnce: true },
        { id: 'e1-9', x: 1490, y: 1085, baseY: 1085, side: 'left' },
        { id: 'e1-10', x: 1580, y: 1042, baseY: 1042, side: 'center' },
      ],
    },
    {
      id: 'boulder-e2',
      x: 1400,
      y: 320,
      w: 360,
      h: 430,
      holds: [
        { id: 'e2-1', x: 1580, y: 715, baseY: 715, side: 'center' },
        { id: 'e2-2', x: 1485, y: 655, baseY: 655, side: 'left', fallOnce: true },
        { id: 'e2-3', x: 1675, y: 595, baseY: 595, side: 'right' },
        { id: 'e2-4', x: 1485, y: 535, baseY: 535, side: 'left', loose: true },
        { id: 'e2-5', x: 1580, y: 475, baseY: 475, side: 'center', fallOnce: true },
        { id: 'e2-6', x: 1675, y: 415, baseY: 415, side: 'right' },
        { id: 'e2-7', x: 1580, y: 358, baseY: 358, side: 'center' },
      ],
    },
  ];

  // Long-distance Cliff-to-Cliff Grapple Anchors spanning waterfalls between buttresses
  const anchors: GrappleAnchor[] = [
    { id: 'g1', x: 800, y: 3405 },
    { id: 'g2', x: 1335, y: 1395 },
  ];

  // Cliff-Wall-Mounted Horizontal Climbing Bars (generous catch zone integrated right into the rock wall)
  const bars: SwingBar[] = [
    { id: 'bar1', x: 510, y: 4510, width: 92 },
    { id: 'bar2', x: 985, y: 3495, width: 92 },
    { id: 'bar3', x: 1040, y: 2715, width: 92 },
    { id: 'bar4', x: 1040, y: 2580, width: 92 },
    { id: 'bar5', x: 1520, y: 1490, width: 92 },
    { id: 'bar6', x: 1580, y: 785, width: 92 },
  ];

  const insects: InsectHazard[] = [
    { id: 'ins1', x: 520, y: 3635, minX: 375, maxX: 665, minY: 3635, maxY: 3635, axis: 'x', speed: 82, facing: 1 },
    { id: 'ins2', x: 1040, y: 3635, minX: 900, maxX: 1185, minY: 3635, maxY: 3635, axis: 'x', speed: 88, facing: -1 },
    { id: 'ins3', x: 1040, y: 1620, minX: 895, maxX: 1185, minY: 1620, maxY: 1620, axis: 'x', speed: 92, facing: 1 },
    { id: 'ins4', x: 1580, y: 1620, minX: 1440, maxX: 1720, minY: 1620, maxY: 1620, axis: 'x', speed: 94, facing: -1 },
    { id: 'ins5', x: 1580, y: 1020, minX: 1440, maxX: 1720, minY: 1020, maxY: 1020, axis: 'x', speed: 96, facing: 1 },
  ];

  const pickups: PickupItem[] = [
    { id: 'p-gear', x: 215, y: 5370, kind: 'safety_gear', label: 'Safety Harness & Helmet' },
    { id: 'p-grapple', x: 315, y: 5370, kind: 'grapple_hook', label: 'Long-Range Grapple [Press E]' },
  ];

  const coins: CoinItem[] = [
    { id: 'l2c-1', x: 510, y: 4925 },
    { id: 'l2c-2', x: 510, y: 4580, secret: true },
    { id: 'l2c-3', x: 510, y: 3960 },
    { id: 'l2c-4', x: 800, y: 3530, secret: true },
    { id: 'l2c-5', x: 1040, y: 3215 },
    { id: 'l2c-6', x: 1040, y: 2650, secret: true },
    { id: 'l2c-7', x: 1040, y: 2275 },
    { id: 'l2c-8', x: 1040, y: 1815, secret: true },
    { id: 'l2c-9', x: 1335, y: 1515 },
    { id: 'l2c-10', x: 1580, y: 1200 },
    { id: 'l2c-11', x: 1580, y: 855, secret: true },
    { id: 'l2c-12', x: 1580, y: 475 },
    { id: 'l2c-13', x: 1660, y: 285, secret: true },
  ];

  const checkpoints: CheckpointShrine[] = [
    { id: 'cp2-1', x: 460, y: 3635, zone: 'Terrace I · Waterfall Grapple' },
    { id: 'cp2-2', x: 1040, y: 1620, zone: 'Terrace II · Skyway Overhang' },
    { id: 'cp2-3', x: 1580, y: 1620, zone: 'Terrace III · East Spire Base' },
    { id: 'cp2-4', x: 1580, y: 1020, zone: 'Terrace IV · High Summit Ascent' },
  ];

  const signs: TutorialSign[] = [
    { x: 355, y: 5345, text: 'Climb Holds! Near top ledge press [A] to Grab Ledge, then [W/Space] onto platform!' },
    { x: 530, y: 3585, text: 'Press [E] to Grapple across the waterfall onto the Cliff Bar!' },
    { x: 1580, y: 970, text: 'Leap into Spin Disc, press [A] near any ledge to grab & climb onto the Summit!' },
  ];

  return {
    platforms,
    boulders,
    spinDiscs,
    anchors,
    bars,
    insects,
    pickups,
    coins,
    signs,
    checkpoints,
    startX: 140,
    startY: 5400,
    goalX: 1780,
    goalY: 320,
  };
}

// ---------------- LEVEL 3A: DARK WHISPERING FOREST (~18,000px deep exploration) ----------------
export function createLevel3ForestData() {
  const groundY = 470;
  const platforms: Platform[] = [];
  const gapStarts = [1650, 4200, 7400, 10800, 14200];
  let cursor = -100;
  gapStarts.forEach((gs) => {
    platforms.push({ x: cursor, y: groundY, w: gs - cursor, h: 120, kind: 'moss' });
    cursor = gs + 75;
  });
  platforms.push({ x: cursor, y: groundY, w: 18400 - cursor, h: 120, kind: 'moss' });

  // Elevated canopy branches across the forest
  const branchXs = [620, 1280, 2200, 3100, 4800, 5850, 6750, 8150, 9400, 11500, 12650, 13600, 15000, 16200, 17100];
  branchXs.forEach((bx, idx) => {
    platforms.push({ x: bx, y: 365, w: 200, h: 24, kind: 'branch' });
    if (idx % 2 === 1) {
      platforms.push({ x: bx + 220, y: 280, w: 180, h: 24, kind: 'branch' });
    }
  });

  const nettles: NettleHazard[] = [
    { x: 700, y: groundY, w: 85 },
    { x: 1950, y: groundY, w: 95 },
    { x: 3450, y: groundY, w: 95 },
    { x: 5150, y: groundY, w: 100 },
    { x: 6400, y: groundY, w: 100 },
    { x: 8400, y: groundY, w: 105 },
    { x: 9900, y: groundY, w: 95 },
    { x: 11850, y: groundY, w: 105 },
    { x: 13200, y: groundY, w: 100 },
    { x: 15350, y: groundY, w: 105 },
    { x: 16650, y: groundY, w: 100 },
  ];

  const foods: FoodItem[] = [
    { id: 'f1', x: 710, y: 330, name: 'Wild Mango', color: '#F59E0B' },
    { id: 'f2', x: 1590, y: 245, name: 'Glowing Berries', color: '#38BDF8' },
    { id: 'f3', x: 2650, y: groundY - 32, name: 'Roasted Jungle Nuts', color: '#D97706' },
    { id: 'f4', x: 3410, y: 245, name: 'Moonfruit', color: '#A855F7' },
    { id: 'f5', x: 4900, y: 330, name: 'Forest Honeyfig', color: '#FACC15' },
    { id: 'f6', x: 6160, y: 245, name: 'Starlight Plum', color: '#EC4899' },
    { id: 'f7', x: 7750, y: groundY - 32, name: 'Wild Mango', color: '#F59E0B' },
    { id: 'f8', x: 9710, y: 245, name: 'Glowing Berries', color: '#38BDF8' },
    { id: 'f9', x: 11600, y: 330, name: 'Moonfruit', color: '#A855F7' },
    { id: 'f10', x: 12960, y: 245, name: 'Forest Honeyfig', color: '#FACC15' },
    { id: 'f11', x: 15100, y: 330, name: 'Roasted Jungle Nuts', color: '#D97706' },
    { id: 'f12', x: 16510, y: 245, name: 'Moonfruit', color: '#A855F7' },
  ];

  const pickups: PickupItem[] = [
    { id: 'p-parrot', x: 340, y: groundY - 65, kind: 'parrot', label: 'Forest Parrot Companion' },
    { id: 'p-machete', x: 3390, y: 245, kind: 'machete', label: 'Bronze Jungle Machete [Press F]' },
    { id: 'p-obsidian', x: 11250, y: groundY - 35, kind: 'obsidian_blade', label: 'Obsidian Ceremonial Blade' },
  ];

  const enemies: ShadowEnemy[] = [
    { id: 'se1', x: 2450, y: groundY, minX: 2300, maxX: 2590, hp: 2, facing: -1 },
    { id: 'se2', x: 3850, y: groundY, minX: 3700, maxX: 4050, hp: 2, facing: -1 },
    { id: 'se3', x: 5600, y: groundY, minX: 5400, maxX: 5800, hp: 3, facing: -1 },
    { id: 'se4', x: 7050, y: groundY, minX: 6850, maxX: 7250, hp: 3, facing: -1 },
    { id: 'se5', x: 9050, y: groundY, minX: 8850, maxX: 9300, hp: 3, facing: -1 },
    { id: 'se6', x: 10450, y: groundY, minX: 10200, maxX: 10650, hp: 3, facing: -1 },
    { id: 'se7', x: 12450, y: groundY, minX: 12200, maxX: 12700, hp: 4, facing: -1 },
    { id: 'se8', x: 14750, y: groundY, minX: 14500, maxX: 15000, hp: 4, facing: -1 },
    { id: 'se9', x: 17050, y: groundY, minX: 16850, maxX: 17300, hp: 4, facing: -1 },
  ];

  const coins: CoinItem[] = [
    { id: 'l3c-1', x: 520, y: groundY - 35 },
    { id: 'l3c-2', x: 1590, y: 210, secret: true },
    { id: 'l3c-3', x: 2850, y: groundY - 35 },
    { id: 'l3c-4', x: 6160, y: 210, secret: true },
    { id: 'l3c-5', x: 8250, y: 325 },
    { id: 'l3c-6', x: 9710, y: 210, secret: true },
    { id: 'l3c-7', x: 12960, y: 210, secret: true },
    { id: 'l3c-8', x: 15100, y: 295 },
    { id: 'l3c-9', x: 16510, y: 210, secret: true },
  ];

  const checkpoints: CheckpointShrine[] = [
    { id: 'cp3-1', x: 4450, y: groundY, zone: 'Forest II · Nettle Thickets' },
    { id: 'cp3-2', x: 8900, y: groundY, zone: 'Forest III · Canopy Glade' },
    { id: 'cp3-3', x: 13800, y: groundY, zone: 'Forest IV · Whispering Hollow' },
  ];

  return { platforms, nettles, foods, pickups, enemies, coins, checkpoints, caveEntranceX: 17850, groundY };
}

// ---------------- LEVEL 3B: MYSTERIOUS SHADOW CAVE (~11,000px labyrinth) ----------------
export function createLevel3CaveData() {
  const groundY = 470;
  const platforms: Platform[] = [
    { x: -80, y: groundY, w: 1200, h: 120, kind: 'cave' },
    { x: 1190, y: 425, w: 420, h: 160, kind: 'cave' },
    { x: 1680, y: groundY, w: 1600, h: 120, kind: 'cave' },
    { x: 2150, y: 345, w: 210, h: 24, kind: 'cave' },
    { x: 3355, y: 425, baseY: 425, w: 220, h: 160, kind: 'crumble' },
    { x: 3650, y: groundY, w: 1950, h: 120, kind: 'cave' },
    { x: 4300, y: 350, w: 240, h: 24, kind: 'cave' },
    { x: 5675, y: 425, w: 380, h: 160, kind: 'cave' },
    { x: 6130, y: groundY, w: 1850, h: 120, kind: 'cave' },
    { x: 6900, y: 345, w: 220, h: 24, kind: 'cave' },
    { x: 8055, y: 425, baseY: 425, w: 220, h: 160, kind: 'crumble' },
    { x: 8350, y: groundY, w: 2450, h: 120, kind: 'cave' },
  ];

  const pendulums: PendulumTrap[] = [
    { cx: 1400, cy: 110, length: 240, speed: 2.2, phase: 0 },
    { cx: 2250, cy: 100, length: 270, speed: 2.5, phase: 1.4 },
    { cx: 4050, cy: 100, length: 270, speed: 2.6, phase: 2.2 },
    { cx: 5860, cy: 110, length: 240, speed: 2.4, phase: 0.7 },
    { cx: 7020, cy: 100, length: 270, speed: 2.7, phase: 1.9 },
    { cx: 9250, cy: 100, length: 275, speed: 2.8, phase: 2.6 },
  ];

  const spikes: NettleHazard[] = [
    { x: 1900, y: groundY, w: 85 },
    { x: 2750, y: groundY, w: 90 },
    { x: 4650, y: groundY, w: 90 },
    { x: 6500, y: groundY, w: 95 },
    { x: 7550, y: groundY, w: 95 },
    { x: 8850, y: groundY, w: 95 },
    { x: 9650, y: groundY, w: 95 },
  ];

  const enemies: ShadowEnemy[] = [
    { id: 'ce1', x: 2480, y: groundY, minX: 2320, maxX: 2660, hp: 3, facing: -1 },
    { id: 'ce2', x: 3920, y: groundY, minX: 3750, maxX: 4180, hp: 3, facing: -1 },
    { id: 'ce3', x: 5250, y: groundY, minX: 5000, maxX: 5480, hp: 3, facing: -1 },
    { id: 'ce4', x: 6780, y: groundY, minX: 6620, maxX: 7050, hp: 4, facing: -1 },
    { id: 'ce5', x: 7800, y: groundY, minX: 7660, maxX: 7940, hp: 4, facing: -1 },
    { id: 'ce6', x: 9080, y: groundY, minX: 8960, maxX: 9220, hp: 4, facing: -1 },
    { id: 'ce7', x: 9980, y: groundY, minX: 9800, maxX: 10200, hp: 4, facing: -1 },
  ];

  const murals = [
    { x: 450, text: 'Mural I: You were once no ordinary merchant—you traded forbidden relics.' },
    { x: 2050, text: 'Mural II: Your compass once charted realms beneath the ocean floor.' },
    { x: 4300, text: 'Mural III: Your memories were sealed inside the golden temple chest.' },
    { x: 6850, text: 'Mural IV: The Masked Stranger was once your trusted guild partner.' },
    { x: 8700, text: 'Mural V: The Cave Guardian waits ahead—prepare to confront your past!' },
  ];

  const checkpoints: CheckpointShrine[] = [
    { id: 'cpc-1', x: 3720, y: groundY, zone: 'Cavern II · Pendulum Gallery' },
    { id: 'cpc-2', x: 6250, y: groundY, zone: 'Cavern III · Forgotten Murals' },
    { id: 'cpc-3', x: 8450, y: groundY, zone: 'Cavern IV · Guardian Threshold' },
  ];

  return { platforms, pendulums, spikes, enemies, murals, checkpoints, creatureX: 10550, groundY };
}
