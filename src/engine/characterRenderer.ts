import { CharacterPose, OutfitConfig, WeaponType } from '../types/game';

function shadeColor(hex: string, percent: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const amt = Math.round(2.55 * percent);
  const R = Math.max(0, Math.min(255, (num >> 16) + amt));
  const G = Math.max(0, Math.min(255, ((num >> 8) & 0x00ff) + amt));
  const B = Math.max(0, Math.min(255, (num & 0x0000ff) + amt));
  return `#${((1 << 24) + (R << 16) + (G << 8) + B).toString(16).slice(1)}`;
}

// Draws an organically tapered anatomical limb segment with muscle contour, core shadow & rim highlight
function drawOrganicLimb(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  r1: number,
  r2: number,
  baseColor: string,
  highlightColor?: string,
  muscleBias = 0.22
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const ux = dx / len;
  const uy = dy / len;

  // Muscle belly peaks slightly closer to proximal joint (38% down limb) for realistic anatomy
  const bellyX = x1 + ux * (len * 0.38);
  const bellyY = y1 + uy * (len * 0.38);
  const taperX = x1 + ux * (len * 0.72);
  const taperY = y1 + uy * (len * 0.72);
  const bulge = (r1 + r2) * muscleBias;

  const grad = ctx.createLinearGradient(x1 + nx * r1, y1 + ny * r1, x1 - nx * r1, y1 - ny * r1);
  grad.addColorStop(0, highlightColor || shadeColor(baseColor, 20));
  grad.addColorStop(0.35, baseColor);
  grad.addColorStop(0.78, shadeColor(baseColor, -22));
  grad.addColorStop(1, shadeColor(baseColor, -34));

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x1 + nx * r1, y1 + ny * r1);
  ctx.bezierCurveTo(
    bellyX + nx * (r1 * 0.76 + bulge),
    bellyY + ny * (r1 * 0.76 + bulge),
    taperX + nx * (r2 * 1.08),
    taperY + ny * (r2 * 1.08),
    x2 + nx * r2,
    y2 + ny * r2
  );
  ctx.arc(x2, y2, r2, Math.atan2(ny, nx), Math.atan2(-ny, -nx), true);
  ctx.bezierCurveTo(
    taperX - nx * (r2 * 1.04),
    taperY - ny * (r2 * 1.04),
    bellyX - nx * (r1 * 0.68 + bulge * 0.45),
    bellyY - ny * (r1 * 0.68 + bulge * 0.45),
    x1 - nx * r1,
    y1 - ny * r1
  );
  ctx.arc(x1, y1, r1, Math.atan2(-ny, -nx), Math.atan2(ny, nx), true);
  ctx.closePath();
  ctx.fill();

  // Crisp subtle key-light rim on upper/front edge
  ctx.strokeStyle = 'rgba(255, 248, 232, 0.16)';
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.moveTo(x1 + nx * (r1 * 0.85), y1 + ny * (r1 * 0.85));
  ctx.quadraticCurveTo(bellyX + nx * (r1 * 0.75 + bulge * 0.8), bellyY + ny * (r1 * 0.75 + bulge * 0.8), x2 + nx * (r2 * 0.85), y2 + ny * (r2 * 0.85));
  ctx.stroke();
}

function drawSculptedHand(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  angle: number,
  skinColor: string,
  gloved = false,
  scale = 1
) {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  const col = gloved ? '#475569' : skinColor;
  const shade = shadeColor(col, -24);
  const grad = ctx.createRadialGradient(0.8, -0.6, 0.4, 0, 0, 3.6);
  grad.addColorStop(0, shadeColor(col, 14));
  grad.addColorStop(0.65, col);
  grad.addColorStop(1, shade);
  ctx.fillStyle = grad;
  // Tapered palm + curled fingers + thumb silhouette
  ctx.beginPath();
  ctx.moveTo(-2.2, -1.8);
  ctx.quadraticCurveTo(1.8, -2.5, 3.8, -0.6);
  ctx.quadraticCurveTo(4.1, 1.8, 2.2, 3.1);
  ctx.quadraticCurveTo(-1.2, 3.2, -2.4, 1.4);
  ctx.closePath();
  ctx.fill();
  // Thumb crease
  ctx.strokeStyle = shade;
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(0.2, 0.4);
  ctx.quadraticCurveTo(2.0, 0.8, 2.6, 2.1);
  ctx.stroke();
  ctx.restore();
}

export interface TaperedTentacleOptions {
  x0: number;
  y0: number;
  cx: number;
  cy: number;
  x1: number;
  y1: number;
  baseRadius: number;
  tipRadius: number;
  mainColor: string;
  shadeColorVal: string;
  highlightColor: string;
  cupRimColor: string;
  cupPitColor: string;
  cupCount?: number;
  cupSide?: -1 | 1;
  cupScale?: number;
  taperPower?: number;
  showWrinkles?: boolean;
}

function drawRealisticSuctionCup(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  rx: number,
  ry: number,
  rimColor: string,
  shadeColorVal: string,
  pitColor: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // 1. Soft cast shadow underneath the protruding suction stalk
  ctx.fillStyle = 'rgba(4, 9, 8, 0.56)';
  ctx.beginPath();
  ctx.ellipse(0.6, ry * 0.42, rx * 1.12, ry * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Raised fleshy outer rim dome (lit top edge -> darker stalk underside)
  const rimGrad = ctx.createLinearGradient(0, -ry, 0, ry);
  rimGrad.addColorStop(0, shadeColorVal);
  rimGrad.addColorStop(0.45, rimColor);
  rimGrad.addColorStop(1, shadeColor(rimColor, -26));
  ctx.fillStyle = rimGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // 3. Beveled inner fleshy lip highlight ring
  ctx.strokeStyle = 'rgba(232, 245, 224, 0.34)';
  ctx.lineWidth = Math.max(0.65, rx * 0.14);
  ctx.beginPath();
  ctx.ellipse(0, -ry * 0.08, rx * 0.78, ry * 0.74, 0, Math.PI * 0.08, Math.PI * 0.92);
  ctx.stroke();

  // 4. Deep recessed concave suction cavity / dark hole
  const pitGrad = ctx.createRadialGradient(-rx * 0.1, -ry * 0.12, rx * 0.06, 0, 0, rx * 0.62);
  pitGrad.addColorStop(0, '#040605');
  pitGrad.addColorStop(0.72, pitColor);
  pitGrad.addColorStop(1, shadeColor(pitColor, 14));
  ctx.fillStyle = pitGrad;
  ctx.beginPath();
  ctx.ellipse(0, ry * 0.06, rx * 0.56, ry * 0.52, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tiny wet specular rim inside cavity lip
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.beginPath();
  ctx.ellipse(-rx * 0.18, -ry * 0.14, Math.max(0.5, rx * 0.16), Math.max(0.35, ry * 0.11), -0.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawTaperedTentacle(ctx: CanvasRenderingContext2D, opts: TaperedTentacleOptions) {
  const {
    x0,
    y0,
    cx,
    cy,
    x1,
    y1,
    baseRadius,
    tipRadius,
    mainColor,
    shadeColorVal,
    highlightColor,
    cupRimColor,
    cupPitColor,
    cupCount = 9,
    cupSide = 1,
    cupScale = 1,
    taperPower = 0.76,
    showWrinkles = true,
  } = opts;

  const steps = 22;
  const leftPts: [number, number][] = [];
  const rightPts: [number, number][] = [];
  const spinePts: { x: number; y: number; nx: number; ny: number; tx: number; ty: number; r: number; t: number }[] = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const omt = 1 - t;
    const px = omt * omt * x0 + 2 * omt * t * cx + t * t * x1;
    const py = omt * omt * y0 + 2 * omt * t * cy + t * t * y1;

    const dxdt = 2 * omt * (cx - x0) + 2 * t * (x1 - cx);
    const dydt = 2 * omt * (cy - y0) + 2 * t * (y1 - cy);
    const len = Math.hypot(dxdt, dydt) || 1;
    const ux = dxdt / len;
    const uy = dydt / len;
    const nx = -uy;
    const ny = ux;

    // Smooth organic muscular taper: wide sturdy bottom -> slender whip-like tip
    const r = tipRadius + (baseRadius - tipRadius) * Math.pow(1 - t, taperPower);
    leftPts.push([px + nx * r, py + ny * r]);
    rightPts.push([px - nx * r, py - ny * r]);
    spinePts.push({ x: px, y: py, nx, ny, tx: ux, ty: uy, r, t });
  }

  // 1. Filled Tapered Tentacle Body (overlapping sequential segment quads + joint discs to eliminate self-intersection holes on sharp curves)
  const grad = ctx.createLinearGradient(x0, y0, x1, y1);
  grad.addColorStop(0, shadeColorVal);
  grad.addColorStop(0.28, mainColor);
  grad.addColorStop(0.78, shadeColor(mainColor, 10));
  grad.addColorStop(1, shadeColor(mainColor, -14));
  ctx.fillStyle = grad;
  for (let i = 0; i < steps; i++) {
    ctx.beginPath();
    ctx.moveTo(leftPts[i][0], leftPts[i][1]);
    ctx.lineTo(leftPts[i + 1][0], leftPts[i + 1][1]);
    ctx.lineTo(rightPts[i + 1][0], rightPts[i + 1][1]);
    ctx.lineTo(rightPts[i][0], rightPts[i][1]);
    ctx.closePath();
    ctx.fill();

    const p = spinePts[i];
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(1, p.r), 0, Math.PI * 2);
    ctx.fill();
  }
  const tipNode = spinePts[steps];
  ctx.beginPath();
  ctx.arc(tipNode.x, tipNode.y, Math.max(1, tipNode.r), 0, Math.PI * 2);
  ctx.fill();

  // 2. Underside Core Shadow Band along the cup-side / shaded flank (solid layered quads so curve bends stay clean)
  ctx.fillStyle = shadeColorVal;
  ctx.globalAlpha = 0.56;
  for (let i = 0; i < steps; i++) {
    const p0 = spinePts[i];
    const p1 = spinePts[i + 1];
    ctx.beginPath();
    ctx.moveTo(p0.x + p0.nx * cupSide * (p0.r * 0.96), p0.y + p0.ny * cupSide * (p0.r * 0.96));
    ctx.lineTo(p1.x + p1.nx * cupSide * (p1.r * 0.96), p1.y + p1.ny * cupSide * (p1.r * 0.96));
    ctx.lineTo(p1.x + p1.nx * cupSide * (p1.r * 0.24), p1.y + p1.ny * cupSide * (p1.r * 0.24));
    ctx.lineTo(p0.x + p0.nx * cupSide * (p0.r * 0.24), p0.y + p0.ny * cupSide * (p0.r * 0.24));
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // 3. Wet Specular Highlight Ridge along dorsal/opposite edge
  ctx.strokeStyle = highlightColor;
  ctx.lineWidth = Math.max(1.2, baseRadius * 0.11);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const p = spinePts[i];
    const hx = p.x - p.nx * cupSide * (p.r * 0.62);
    const hy = p.y - p.ny * cupSide * (p.r * 0.62);
    if (i === 0) ctx.moveTo(hx, hy);
    else ctx.lineTo(hx, hy);
  }
  ctx.stroke();

  // 4. Transverse cephalopod muscle striations on thicker lower/mid sections
  if (showWrinkles && baseRadius >= 9) {
    ctx.strokeStyle = 'rgba(10, 18, 14, 0.34)';
    ctx.lineWidth = 1.05;
    for (let w = 1; w <= 8; w++) {
      const idx = Math.min(steps - 2, Math.floor((w / 10) * steps));
      const p = spinePts[idx];
      ctx.beginPath();
      ctx.moveTo(p.x - p.nx * cupSide * (p.r * 0.68), p.y - p.ny * cupSide * (p.r * 0.68));
      ctx.quadraticCurveTo(
        p.x + p.tx * (p.r * 0.25),
        p.y + p.ty * (p.r * 0.25),
        p.x + p.nx * cupSide * (p.r * 0.72),
        p.y + p.ny * cupSide * (p.r * 0.72)
      );
      ctx.stroke();
    }
  }

  // 5. Realistic Staggered Double-Row 3D Concave Suction Cups (large near base -> tiny at tip)
  if (cupCount > 0) {
    for (let s = 0; s < cupCount; s++) {
      const t = 0.09 + (s / Math.max(1, cupCount)) * 0.78;
      const omt = 1 - t;
      const px = omt * omt * x0 + 2 * omt * t * cx + t * t * x1;
      const py = omt * omt * y0 + 2 * omt * t * cy + t * t * y1;
      const dxdt = 2 * omt * (cx - x0) + 2 * t * (x1 - cx);
      const dydt = 2 * omt * (cy - y0) + 2 * t * (y1 - cy);
      const len = Math.hypot(dxdt, dydt) || 1;
      const ux = dxdt / len;
      const uy = dydt / len;
      const nx = -uy;
      const ny = ux;
      const r = tipRadius + (baseRadius - tipRadius) * Math.pow(1 - t, taperPower);
      const cupAngle = Math.atan2(uy, ux);

      // Primary protruding outer suction cup along underside contour
      const cupRx = Math.max(1.4, r * 0.31 * cupScale);
      const cupRy = Math.max(1.0, cupRx * 0.66);
      const ox1 = px + nx * cupSide * (r * 0.86);
      const oy1 = py + ny * cupSide * (r * 0.86);
      drawRealisticSuctionCup(ctx, ox1, oy1, cupAngle, cupRx, cupRy, cupRimColor, shadeColorVal, cupPitColor);

      // Staggered secondary inner suction cup slightly shifted down the spine
      if (r > 3.6 && s < cupCount - 1) {
        const t2 = Math.min(0.9, t + 0.036);
        const omt2 = 1 - t2;
        const px2 = omt2 * omt2 * x0 + 2 * omt2 * t2 * cx + t2 * t2 * x1;
        const py2 = omt2 * omt2 * y0 + 2 * omt2 * t2 * cy + t2 * t2 * y1;
        const r2 = tipRadius + (baseRadius - tipRadius) * Math.pow(1 - t2, taperPower);
        const ox2 = px2 + nx * cupSide * (r2 * 0.34);
        const oy2 = py2 + ny * cupSide * (r2 * 0.34);
        drawRealisticSuctionCup(
          ctx,
          ox2,
          oy2,
          cupAngle,
          Math.max(1.2, cupRx * 0.78),
          Math.max(0.9, cupRy * 0.74),
          shadeColor(cupRimColor, -8),
          shadeColorVal,
          cupPitColor
        );
      }
    }
  }
}

export interface HeroRenderOptions {
  x: number;
  y: number;
  facing: 1 | -1;
  pose: CharacterPose;
  time: number;
  outfit: OutfitConfig;
  weapon?: WeaponType;
  hasSafetyGear?: boolean;
  scale?: number;
  attackProgress?: number; // 0..1
  invulnerable?: boolean;
  holdingMap?: boolean;
  holdingChest?: boolean;
  climbLeftReach?: number; // 0..1
  climbRightReach?: number; // 0..1
  speedStreak?: number; // 0..1
  swingTilt?: number;
}

export function drawHero(ctx: CanvasRenderingContext2D, opts: HeroRenderOptions) {
  const {
    x,
    y,
    facing,
    pose,
    time,
    outfit,
    weapon = 'none',
    hasSafetyGear = false,
    scale = 1,
    attackProgress = 0,
    invulnerable = false,
    holdingMap = false,
    holdingChest = false,
    climbLeftReach = 0,
    climbRightReach = 0,
    speedStreak = 0,
    swingTilt = 0,
  } = opts;

  if (invulnerable && Math.floor(time * 16) % 2 === 0) {
    ctx.save();
    ctx.globalAlpha = 0.45;
    renderHeroInternal(
      ctx,
      x,
      y,
      facing,
      pose,
      time,
      outfit,
      weapon,
      hasSafetyGear,
      scale,
      attackProgress,
      holdingMap,
      holdingChest,
      climbLeftReach,
      climbRightReach,
      speedStreak,
      swingTilt
    );
    ctx.restore();
    return;
  }

  renderHeroInternal(
    ctx,
    x,
    y,
    facing,
    pose,
    time,
    outfit,
    weapon,
    hasSafetyGear,
    scale,
    attackProgress,
    holdingMap,
    holdingChest,
    climbLeftReach,
    climbRightReach,
    speedStreak,
    swingTilt
  );
}

function renderHeroInternal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: 1 | -1,
  pose: CharacterPose,
  time: number,
  outfit: OutfitConfig,
  weapon: WeaponType,
  hasSafetyGear: boolean,
  scale: number,
  attackProgress: number,
  holdingMap: boolean,
  holdingChest: boolean,
  climbLeftReach: number,
  climbRightReach: number,
  speedStreak: number,
  swingTilt: number
) {
  const isFemale = outfit.gender === 'female';

  // Back-Facing Cliff Rock Climbing View with clear Male vs Female anatomical silhouettes
  if (pose === 'cliff_climb') {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    const pantsColor = isFemale ? '#3A322A' : '#352C23';
    const bootColor = '#462B19';
    const beltColor = '#3E2514';
    const leatherStrap = '#573620';

    const leftPull = Math.max(0, Math.min(1, climbLeftReach));
    const rightPull = Math.max(0, Math.min(1, climbRightReach));
    const bodySway = (rightPull - leftPull) * 2.5;
    const climbBob = (leftPull + rightPull) * -2.2;

    // Cliff wall drop shadow behind explorer
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(bodySway + 2, -26 + climbBob, 16, 29, 0, 0, Math.PI * 2);
    ctx.fill();

    // Anatomical hip/pelvis stance + thigh/calf proportions
    const hipOffset = isFemale ? 6.4 : 5.2;
    const thighTopR = isFemale ? 5.6 : 5.8;
    const kneeR = isFemale ? 3.5 : 4.3;
    const calfR = isFemale ? 3.5 : 4.5;
    const ankleR = isFemale ? 2.3 : 3.2;
    const upperArmR = isFemale ? 3.2 : 4.7;
    const elbowR = isFemale ? 2.5 : 3.6;
    const wristR = isFemale ? 2.0 : 2.8;

    const lHipX = -hipOffset + bodySway;
    const lHipY = -28 + climbBob;
    const lKneeX = -15 + leftPull * 3;
    const lKneeY = -20 - leftPull * 7;
    const lFootX = -10 + leftPull * 2;
    const lFootY = -5 - leftPull * 6;
    drawOrganicLimb(ctx, lHipX, lHipY, lKneeX, lKneeY, thighTopR, kneeR, pantsColor, undefined, isFemale ? 0.28 : 0.22);
    drawOrganicLimb(ctx, lKneeX, lKneeY, lFootX, lFootY, calfR, ankleR, bootColor, undefined, isFemale ? 0.22 : 0.30);

    const rHipX = hipOffset + bodySway;
    const rHipY = -28 + climbBob;
    const rKneeX = 15 - rightPull * 3;
    const rKneeY = -20 - rightPull * 7;
    const rFootX = 10 - rightPull * 2;
    const rFootY = -5 - rightPull * 6;
    drawOrganicLimb(ctx, rHipX, rHipY, rKneeX, rKneeY, thighTopR, kneeR, pantsColor, undefined, isFemale ? 0.28 : 0.22);
    drawOrganicLimb(ctx, rKneeX, rKneeY, rFootX, rFootY, calfR, ankleR, bootColor, undefined, isFemale ? 0.22 : 0.30);

    // Climbing Arms reaching upward independently (slender feminine arms vs broad muscular male arms)
    const shHalf = isFemale ? 7.6 : 11.2;
    const waistHalf = isFemale ? 4.6 : 7.4;
    const hipHalf = isFemale ? 8.0 : 7.0;

    const lShX = -shHalf + bodySway;
    const lShY = -49 + climbBob;
    const lElbX = (isFemale ? -15.5 : -18.5) - leftPull * 2;
    const lElbY = -56 - leftPull * 10;
    const lHandX = -13 - leftPull * 2;
    const lHandY = -67 - leftPull * 16;
    drawOrganicLimb(ctx, lShX, lShY, lElbX, lElbY, upperArmR, elbowR, outfit.tunicColor, undefined, isFemale ? 0.14 : 0.26);
    drawOrganicLimb(ctx, lElbX, lElbY, lHandX, lHandY, elbowR, wristR, outfit.skinTone, undefined, isFemale ? 0.12 : 0.22);

    const rShX = shHalf + bodySway;
    const rShY = -49 + climbBob;
    const rElbX = (isFemale ? 15.5 : 18.5) + rightPull * 2;
    const rElbY = -56 - rightPull * 10;
    const rHandX = 13 + rightPull * 2;
    const rHandY = -67 - rightPull * 16;
    drawOrganicLimb(ctx, rShX, rShY, rElbX, rElbY, upperArmR, elbowR, outfit.tunicColor, undefined, isFemale ? 0.14 : 0.26);
    drawOrganicLimb(ctx, rElbX, rElbY, rHandX, rHandY, elbowR, wristR, outfit.skinTone, undefined, isFemale ? 0.12 : 0.22);

    // Gripping Hands + Cyan/Gold Climb Sparks on Active Reach
    [
      [lHandX, lHandY, leftPull],
      [rHandX, rHandY, rightPull],
    ].forEach(([hx, hy, pull]) => {
      ctx.fillStyle = hasSafetyGear ? '#475569' : outfit.skinTone;
      ctx.beginPath();
      ctx.arc(hx, hy, isFemale ? 3.1 : 3.8, 0, Math.PI * 2);
      ctx.fill();
      if (pull > 0.25) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(hx, hy, 5.8 + pull * 2, 0, Math.PI * 2);
        ctx.stroke();
      }
    });

    // Back of Torso (Hourglass waist-to-hip flare for female vs broad V-taper lats/traps for male)
    const torsoGrad = ctx.createLinearGradient(-12, -52 + climbBob, 12, -25 + climbBob);
    torsoGrad.addColorStop(0, shadeColor(outfit.tunicColor, 18));
    torsoGrad.addColorStop(0.55, outfit.tunicColor);
    torsoGrad.addColorStop(1, shadeColor(outfit.tunicColor, -24));
    ctx.fillStyle = torsoGrad;
    ctx.beginPath();
    if (isFemale) {
      ctx.moveTo(-hipHalf + bodySway, -25 + climbBob);
      ctx.bezierCurveTo(-hipHalf + 0.5 + bodySway, -31 + climbBob, -waistHalf - 0.8 + bodySway, -35 + climbBob, -waistHalf + bodySway, -38 + climbBob);
      ctx.bezierCurveTo(-waistHalf - 0.8 + bodySway, -43 + climbBob, -shHalf + bodySway, -47 + climbBob, -shHalf + bodySway, -50 + climbBob);
      ctx.quadraticCurveTo(bodySway, -53 + climbBob, shHalf + bodySway, -50 + climbBob);
      ctx.bezierCurveTo(shHalf + bodySway, -47 + climbBob, waistHalf + 0.8 + bodySway, -43 + climbBob, waistHalf + bodySway, -38 + climbBob);
      ctx.bezierCurveTo(waistHalf + 0.8 + bodySway, -35 + climbBob, hipHalf - 0.5 + bodySway, -31 + climbBob, hipHalf + bodySway, -25 + climbBob);
    } else {
      ctx.moveTo(-hipHalf + bodySway, -26 + climbBob);
      ctx.bezierCurveTo(-waistHalf + bodySway, -33 + climbBob, -shHalf + 1.0 + bodySway, -43 + climbBob, -shHalf + bodySway, -50 + climbBob);
      ctx.quadraticCurveTo(-5 + bodySway, -54 + climbBob, bodySway, -55 + climbBob); // muscular trapezius rise
      ctx.quadraticCurveTo(5 + bodySway, -54 + climbBob, shHalf + bodySway, -50 + climbBob);
      ctx.bezierCurveTo(shHalf - 1.0 + bodySway, -43 + climbBob, waistHalf + bodySway, -33 + climbBob, hipHalf + bodySway, -26 + climbBob);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 250, 230, 0.22)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Back Utility Belt, Leather Satchel Pack with Flap & Brass Compass Glint
    ctx.fillStyle = beltColor;
    ctx.fillRect(-waistHalf - 1.2 + bodySway, -32 + climbBob, (waistHalf + 1.2) * 2, 4.2);
    ctx.fillStyle = leatherStrap;
    ctx.beginPath();
    ctx.roundRect(-5.2 + bodySway, -46 + climbBob, 10.4, 12.5, 2.8);
    ctx.fill();
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 1;
    ctx.strokeRect(-4.2 + bodySway, -45 + climbBob, 8.4, 4.8);
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(5 + bodySway, -23 + climbBob, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(5.8 + bodySway, -24 + climbBob, 1.0, 0, Math.PI * 2);
    ctx.fill();

    // Cowl Scarf around back of neck
    ctx.fillStyle = outfit.accentColor;
    ctx.beginPath();
    ctx.ellipse(bodySway, -51 + climbBob, isFemale ? 7.2 : 10.4, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Safety Climbing Harness X-Straps
    if (hasSafetyGear) {
      ctx.strokeStyle = '#EAB308';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(-(shHalf - 2) + bodySway, -49 + climbBob);
      ctx.lineTo(waistHalf + bodySway, -30 + climbBob);
      ctx.moveTo(shHalf - 2 + bodySway, -49 + climbBob);
      ctx.lineTo(-waistHalf + bodySway, -30 + climbBob);
      ctx.stroke();
    }

    // Back of Head & Hair Style / Two-Tone Highlight / Hood / Hat
    const hX = bodySway;
    const hY = -60 + climbBob;
    const hairStyle = outfit.hairStyle ?? (isFemale ? 'sleek_parted' : 'wavy_mullet');
    const highlightCol = outfit.hairHighlightColor && outfit.hairHighlightColor !== 'none' ? outfit.hairHighlightColor : null;
    if (highlightCol && outfit.headgear !== 'hood') {
      ctx.fillStyle = highlightCol;
      ctx.beginPath();
      ctx.arc(hX, hY + 3, isFemale ? 8.8 : 9.0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = outfit.hairColor;
    ctx.beginPath();
    ctx.arc(hX, hY, hairStyle === 'curly_puff' ? 10.6 : isFemale ? 8.0 : 8.5, 0, Math.PI * 2);
    ctx.fill();
    if ((isFemale || hairStyle === 'sleek_parted' || hairStyle === 'side_braid' || hairStyle === 'wavy_mullet') && outfit.headgear !== 'hood') {
      const wave = Math.sin(time * 4.5) * 2;
      ctx.fillStyle = highlightCol && hairStyle === 'two_tone_bob' ? highlightCol : outfit.hairColor;
      ctx.beginPath();
      if (hairStyle === 'side_braid') {
        ctx.moveTo(hX + 2, hY);
        ctx.quadraticCurveTo(hX + 10, hY + 12, hX + 6 + wave, hY + 28);
        ctx.lineTo(hX + 2 + wave, hY + 27);
        ctx.quadraticCurveTo(hX + 5, hY + 12, hX - 2, hY + 2);
      } else {
        ctx.moveTo(hX - 7.5, hY - 2);
        ctx.quadraticCurveTo(hX - 10 + wave, hY + 14, hX - 6 + wave, hY + (hairStyle === 'two_tone_bob' ? 14 : 24));
        ctx.quadraticCurveTo(hX, hY + (hairStyle === 'two_tone_bob' ? 16 : 27), hX + 6 + wave, hY + (hairStyle === 'two_tone_bob' ? 14 : 24));
        ctx.quadraticCurveTo(hX + 10 + wave, hY + 14, hX + 7.5, hY - 2);
      }
      ctx.closePath();
      ctx.fill();
    }
    if (outfit.headgear === 'hood') {
      ctx.fillStyle = outfit.cloakColor;
      ctx.beginPath();
      ctx.arc(hX, hY - 1, 9.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (outfit.headgear === 'hat' || outfit.headgear === 'ribbon_tophat') {
      ctx.fillStyle = '#1E1B24';
      ctx.beginPath();
      ctx.ellipse(hX, hY - 4, 13, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(hX, hY - 7, 7, Math.PI, 0);
      ctx.fill();
    } else if (hasSafetyGear) {
      ctx.fillStyle = '#EAB308';
      ctx.beginPath();
      ctx.arc(hX, hY - 2, 8.6, Math.PI, 0);
      ctx.fill();
    }

    ctx.restore();
    return;
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * scale, scale);

  // Speedlines / Air Afterimage Streaks when sprinting fast, grappling, or swinging on bars
  if (speedStreak > 0.25 || pose === 'grapple' || pose === 'bar_swing') {
    const intensity = pose === 'grapple' || pose === 'bar_swing' ? 0.65 : speedStreak;
    ctx.save();
    ctx.strokeStyle = `rgba(253, 230, 138, ${0.28 * intensity})`;
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    for (let s = 0; s < 4; s++) {
      const sy = -14 - s * 13 + Math.sin(time * 22 + s) * 2;
      const slen = 18 + s * 6 + intensity * 14;
      ctx.beginPath();
      ctx.moveTo(-14, sy);
      ctx.lineTo(-14 - slen, sy + 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Kinetic speed afterimage aura + animated ground dust wisps when sprinting or sliding
  if (speedStreak > 0.38 || pose === 'slide') {
    ctx.save();
    const trailAlpha = pose === 'slide' ? 0.32 : (speedStreak - 0.35) * 0.45;
    ctx.fillStyle = `rgba(226, 232, 240, ${trailAlpha * 0.45})`;
    ctx.beginPath();
    ctx.ellipse(-16, -24, 14, 24, 0.25, 0, Math.PI * 2);
    ctx.fill();
    for (let d = 0; d < 3; d++) {
      const dx = -12 - ((time * 90 + d * 18) % 34);
      const dy = -2 - d * 3 + Math.sin(time * 14 + d) * 2;
      ctx.fillStyle = `rgba(214, 198, 168, ${trailAlpha})`;
      ctx.beginPath();
      ctx.arc(dx, dy, 4.5 - d * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Multi-layered soft ground contact shadow
  if (pose !== 'fall' && pose !== 'grapple' && pose !== 'bar_swing' && pose !== 'wall_cling' && pose !== 'row') {
    const shGrad = ctx.createRadialGradient(0, 2, 2, 0, 2, pose === 'slide' ? 26 : 18);
    shGrad.addColorStop(0, 'rgba(0, 0, 0, 0.46)');
    shGrad.addColorStop(0.65, 'rgba(0, 0, 0, 0.18)');
    shGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.ellipse(0, 2, pose === 'slide' ? 26 : 18, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Compute skeletal pose parameters with expressive overlap & foot pitch
  let bodyLean = 0;
  let hipY = -36;
  let hipX = 0;
  let stride = 0;
  let frontHipAngle = 0.08;
  let frontKneeAngle = 0.1;
  let frontFootPitch = 0.05;
  let backHipAngle = -0.08;
  let backKneeAngle = 0.14;
  let backFootPitch = 0.05;
  let frontShoulderAngle = 0.18;
  let frontElbowAngle = -0.35;
  let backShoulderAngle = -0.18;
  let backElbowAngle = -0.3;
  let headTilt = 0;
  let cloakBillow = 0;
  let motionEnergy = 0;

  if (pose === 'idle') {
    const breath = Math.sin(time * 2.5);
    hipY = -36 + breath * 0.65;
    bodyLean = 0.03 + breath * 0.015;
    frontShoulderAngle = 0.14 + breath * 0.04;
    backShoulderAngle = -0.14 - breath * 0.04;
    cloakBillow = 2 + Math.sin(time * 2.1) * 2.5;
    motionEnergy = 0.12;
  } else if (pose === 'walk') {
    const c = time * 6.8;
    stride = Math.sin(c);
    const lift = Math.abs(Math.cos(c));
    hipY = -36 - lift * 2.6;
    bodyLean = 0.11 + Math.sin(c * 2) * 0.025;
    frontHipAngle = stride * 0.58;
    frontKneeAngle = Math.max(0.06, -Math.cos(c) * 0.5 + 0.35);
    frontFootPitch = -stride * 0.25 + 0.08;
    backHipAngle = -stride * 0.58;
    backKneeAngle = Math.max(0.06, Math.cos(c) * 0.5 + 0.35);
    backFootPitch = stride * 0.25 + 0.08;
    frontShoulderAngle = -stride * 0.55;
    frontElbowAngle = -0.58 + stride * 0.12;
    backShoulderAngle = stride * 0.55;
    backElbowAngle = -0.48 - stride * 0.12;
    cloakBillow = 7 + Math.sin(c * 2) * 3.5;
    motionEnergy = 0.55;
  } else if (pose === 'run') {
    const c = time * 13.8;
    stride = Math.sin(c);
    const bounce = Math.abs(Math.cos(c));
    hipY = -35 - bounce * 5.2;
    bodyLean = 0.36 + Math.sin(c * 2) * 0.035;
    headTilt = -0.15;
    frontHipAngle = stride * 0.96;
    frontKneeAngle = Math.max(0.12, -Math.cos(c) * 0.92 + 0.58);
    frontFootPitch = -stride * 0.42;
    backHipAngle = -stride * 0.96;
    backKneeAngle = Math.max(0.12, Math.cos(c) * 0.92 + 0.58);
    backFootPitch = stride * 0.42;
    frontShoulderAngle = -stride * 0.98;
    frontElbowAngle = -1.2;
    backShoulderAngle = stride * 0.98;
    backElbowAngle = -1.15;
    cloakBillow = 18 + Math.sin(c * 2) * 6;
    motionEnergy = 1.0;
  } else if (pose === 'jump') {
    hipY = -38;
    bodyLean = 0.18;
    frontHipAngle = 0.78;
    frontKneeAngle = 0.88;
    frontFootPitch = 0.28;
    backHipAngle = -0.52;
    backKneeAngle = 0.98;
    backFootPitch = 0.35;
    frontShoulderAngle = -1.05;
    frontElbowAngle = -0.42;
    backShoulderAngle = 0.68;
    backElbowAngle = -0.58;
    cloakBillow = 15;
    motionEnergy = 0.85;
  } else if (pose === 'fall') {
    hipY = -38;
    bodyLean = -0.12;
    frontHipAngle = 0.38 + Math.sin(time * 12) * 0.12;
    frontKneeAngle = 0.65;
    frontFootPitch = 0.22;
    backHipAngle = -0.28 - Math.sin(time * 12) * 0.12;
    backKneeAngle = 0.58;
    frontShoulderAngle = -1.85 + Math.sin(time * 14) * 0.26;
    frontElbowAngle = -0.25;
    backShoulderAngle = -1.55 - Math.sin(time * 14) * 0.26;
    backElbowAngle = -0.32;
    cloakBillow = 24;
    motionEnergy = 1.05;
  } else if (pose === 'slide') {
    hipY = -13.5;
    hipX = -6;
    bodyLean = -0.84;
    headTilt = 0.55;
    frontHipAngle = 1.38;
    frontKneeAngle = 0.12;
    frontFootPitch = -0.4;
    backHipAngle = 0.68;
    backKneeAngle = 1.48;
    frontShoulderAngle = 0.82;
    frontElbowAngle = -0.5;
    backShoulderAngle = -0.85;
    backElbowAngle = -0.35;
    cloakBillow = 20;
    motionEnergy = 0.9;
  } else if (pose === 'wall_cling') {
    hipY = -36;
    bodyLean = 0.14;
    frontHipAngle = 0.42;
    frontKneeAngle = 0.88;
    backHipAngle = -0.14;
    backKneeAngle = 0.46;
    frontShoulderAngle = 2.68;
    frontElbowAngle = 0.25;
    backShoulderAngle = 2.52;
    backElbowAngle = 0.30;
    headTilt = -0.18;
    cloakBillow = 5;
    motionEnergy = 0.25;
  } else if (pose === 'grapple') {
    hipY = -38;
    bodyLean = 0.24 + swingTilt * 0.35;
    frontHipAngle = 0.42 + swingTilt * 0.25;
    frontKneeAngle = 0.68;
    backHipAngle = -0.34 + swingTilt * 0.25;
    backKneeAngle = 0.72;
    frontShoulderAngle = -2.42;
    frontElbowAngle = -0.1;
    backShoulderAngle = 0.52;
    backElbowAngle = -0.55;
    cloakBillow = 20;
    motionEnergy = 1.0;
  } else if (pose === 'bar_swing') {
    hipY = -36;
    bodyLean = 0.16 + swingTilt * 0.45;
    frontHipAngle = 0.48 + swingTilt * 0.35;
    frontKneeAngle = 0.85;
    backHipAngle = -0.2 + swingTilt * 0.35;
    backKneeAngle = 0.92;
    frontShoulderAngle = -2.65;
    frontElbowAngle = -0.05;
    backShoulderAngle = -2.55;
    backElbowAngle = -0.08;
    headTilt = -0.15;
    cloakBillow = 22;
    motionEnergy = 1.05;
  } else if (pose === 'attack' || pose === 'stab') {
    const swing = Math.sin(attackProgress * Math.PI);
    const windup = attackProgress < 0.25 ? -0.35 * (1 - attackProgress * 4) : 0;
    hipY = -34;
    bodyLean = 0.22 + swing * 0.36 + windup * 0.4;
    frontHipAngle = 0.58 + swing * 0.14;
    frontKneeAngle = 0.45;
    backHipAngle = -0.58;
    backKneeAngle = 0.32;
    if (pose === 'stab') {
      frontShoulderAngle = -0.2 - swing * 1.25;
      frontElbowAngle = -0.08;
    } else {
      frontShoulderAngle = -1.7 + swing * 2.38;
      frontElbowAngle = -0.22;
    }
    backShoulderAngle = 0.64;
    backElbowAngle = -0.7;
    cloakBillow = 14 + swing * 6;
    motionEnergy = 0.85;
  } else if (pose === 'hurt') {
    hipY = -34;
    bodyLean = -0.34;
    headTilt = -0.22;
    frontHipAngle = 0.25;
    backHipAngle = -0.36;
    frontShoulderAngle = -0.82;
    backShoulderAngle = 0.72;
    cloakBillow = 10;
    motionEnergy = 0.6;
  } else if (pose === 'inspect') {
    hipY = -36;
    bodyLean = 0.15;
    headTilt = 0.25;
    frontShoulderAngle = -0.85;
    frontElbowAngle = -0.55;
    backShoulderAngle = -0.55;
    backElbowAngle = -0.65;
    cloakBillow = 3;
    motionEnergy = 0.15;
  } else if (pose === 'row') {
    const rc = time * 4.8;
    const stroke = Math.sin(rc);
    hipY = -18;
    bodyLean = 0.16 + stroke * 0.3;
    frontHipAngle = 1.15;
    frontKneeAngle = 0.75;
    backHipAngle = 1.05;
    backKneeAngle = 0.8;
    frontShoulderAngle = -0.55 + stroke * 0.6;
    frontElbowAngle = -0.45 - stroke * 0.28;
    backShoulderAngle = -0.75 + stroke * 0.6;
    backElbowAngle = -0.35 - stroke * 0.28;
    cloakBillow = 6 + Math.max(0, stroke) * 6;
    motionEnergy = 0.65;
  }

  if (holdingMap) {
    frontShoulderAngle = -0.85;
    frontElbowAngle = -0.55;
    backShoulderAngle = -0.65;
    backElbowAngle = -0.6;
    headTilt = 0.18;
  }
  if (holdingChest) {
    frontShoulderAngle = -0.95;
    frontElbowAngle = -0.45;
    backShoulderAngle = -0.9;
    backElbowAngle = -0.45;
  }

  const hairStyle = outfit.hairStyle ?? (isFemale ? 'sleek_parted' : 'wavy_mullet');
  const highlightCol = outfit.hairHighlightColor && outfit.hairHighlightColor !== 'none' ? outfit.hairHighlightColor : null;
  const isLightTrouserStyle =
    outfit.tunicStyle === 'court_mage' ||
    outfit.tunicStyle === 'paladin_capelet' ||
    outfit.tunicStyle === 'floral_kimono' ||
    outfit.tunicStyle === 'obsidian_robe';
  const pantsColor = isLightTrouserStyle
    ? '#E8EDF2'
    : outfit.tunicStyle === 'strapped_ranger'
    ? '#3B4834'
    : outfit.tunicStyle === 'assassin_cloak' || outfit.tunicStyle === 'shadow_mantle'
    ? '#18181D'
    : isFemale
    ? '#3A322A'
    : '#2C2621';
  const bootColor = isLightTrouserStyle
    ? '#3B2B25'
    : outfit.tunicStyle === 'nomad_poncho' || outfit.tunicStyle === 'teal_dancer'
    ? '#262932'
    : '#3E2517';
  const beltColor = outfit.tunicStyle === 'obsidian_robe' ? '#333845' : '#3E2514';
  const leatherStrap = '#573620';
  const tunicShade = shadeColor(outfit.tunicColor, -22);
  const tunicDeep = shadeColor(outfit.tunicColor, -34);
  const tunicLight = shadeColor(outfit.tunicColor, 20);

  const torsoLen = isFemale ? 25.2 : 27.5;
  const shoulderX = hipX + Math.sin(bodyLean) * torsoLen;
  const shoulderY = hipY - Math.cos(bodyLean) * torsoLen;
  const headX = shoulderX + Math.sin(bodyLean) * (isFemale ? 8.2 : 9.0);
  const headY = shoulderY - Math.cos(bodyLean) * (isFemale ? 8.2 : 9.0) - 3;

  // Dynamic Back Hair Silhouette (sleek_parted, shaggy_wolf, wavy_mullet, curly_puff, side_braid, two_tone_bob)
  if (outfit.headgear !== 'hood') {
    const hairWave = Math.sin(time * (4 + motionEnergy * 5)) * (2.5 + motionEnergy * 3.5);
    ctx.save();
    if (hairStyle === 'curly_puff') {
      // Voluminous bouncy curls behind crown & neck
      ctx.fillStyle = highlightCol ?? shadeColor(outfit.hairColor, -14);
      [
        [-8, -5, 6.2],
        [-10, 2, 5.8],
        [-7, 8, 5.2],
        [-2, -9, 6.0],
      ].forEach(([cx, cy, cr]) => {
        ctx.beginPath();
        ctx.arc(headX + cx - cloakBillow * 0.12, headY + cy, cr, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (hairStyle === 'side_braid') {
      // Thick long braid cascading over back/shoulder
      ctx.fillStyle = outfit.hairColor;
      for (let b = 0; b < 5; b++) {
        const bx = headX - 5 - b * 1.4 - cloakBillow * (0.12 * b) + hairWave * (b * 0.16);
        const by = headY + 2 + b * 4.8;
        ctx.beginPath();
        ctx.ellipse(bx, by, 3.2 - b * 0.3, 2.5, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = highlightCol ?? outfit.accentColor;
      ctx.beginPath();
      ctx.arc(headX - 11 - cloakBillow * 0.55 + hairWave * 0.7, headY + 24, 2.1, 0, Math.PI * 2);
      ctx.fill();
    } else if (hairStyle === 'shaggy_wolf' || hairStyle === 'wavy_mullet') {
      // Flared layered spiky/wavy wolfcut locks at nape + two-tone under-dye
      const backLen = hairStyle === 'wavy_mullet' ? 20 : 16;
      if (highlightCol) {
        ctx.fillStyle = highlightCol;
        ctx.beginPath();
        ctx.moveTo(headX - 5, headY - 2);
        ctx.lineTo(headX - 14 - cloakBillow * 0.45 + hairWave, headY + backLen);
        ctx.lineTo(headX - 4, headY + backLen - 3);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = shadeColor(outfit.hairColor, -10);
      ctx.beginPath();
      ctx.moveTo(headX - 4, headY - 6);
      ctx.quadraticCurveTo(headX - 13 - cloakBillow * 0.35, headY + 5, headX - 15 - cloakBillow * 0.5 + hairWave, headY + backLen - 2);
      ctx.lineTo(headX - 9 - cloakBillow * 0.25 + hairWave * 0.5, headY + backLen - 6);
      ctx.lineTo(headX - 10 - cloakBillow * 0.2, headY + backLen + 2);
      ctx.lineTo(headX - 2, headY + 10);
      ctx.closePath();
      ctx.fill();
    } else if (hairStyle === 'two_tone_bob') {
      // Rounded bob back silhouette with vivid under-dye inner glow
      if (highlightCol) {
        ctx.fillStyle = highlightCol;
        ctx.beginPath();
        ctx.moveTo(headX - 5, headY - 4);
        ctx.quadraticCurveTo(headX - 14 - cloakBillow * 0.3, headY + 7, headX - 11 - cloakBillow * 0.35 + hairWave * 0.4, headY + 15);
        ctx.lineTo(headX - 2, headY + 12);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = outfit.hairColor;
      ctx.beginPath();
      ctx.moveTo(headX - 4, headY - 7);
      ctx.quadraticCurveTo(headX - 13, headY + 4, headX - 10 + hairWave * 0.35, headY + 13);
      ctx.quadraticCurveTo(headX - 4, headY + 12, headX - 1, headY + 4);
      ctx.closePath();
      ctx.fill();
    } else if (isFemale || hairStyle === 'sleek_parted') {
      // Long flowing parted locks
      const hairGrad = ctx.createLinearGradient(headX - 4, headY - 4, headX - 18 - cloakBillow, headY + 34);
      hairGrad.addColorStop(0, outfit.hairColor);
      hairGrad.addColorStop(0.62, highlightCol ?? shadeColor(outfit.hairColor, -14));
      hairGrad.addColorStop(1, highlightCol ? shadeColor(highlightCol, -22) : shadeColor(outfit.hairColor, -30));
      ctx.fillStyle = hairGrad;
      ctx.beginPath();
      ctx.moveTo(headX - 4, headY - 6);
      ctx.quadraticCurveTo(headX - 15 - cloakBillow * 0.5, headY + 10, headX - 17 - cloakBillow * 0.85 + hairWave, headY + 31);
      ctx.quadraticCurveTo(headX - 10 - cloakBillow * 0.4, headY + 34, headX - 5 - cloakBillow * 0.25, headY + 25);
      ctx.quadraticCurveTo(headX - 2, headY + 10, headX + 1, headY + 2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Trailing silk scarf / court ribbons / floral shawl streamers behind shoulders
  if (outfit.tunicStyle === 'floral_kimono' || outfit.tunicStyle === 'teal_dancer' || outfit.tunicStyle === 'court_mage') {
    const sashWave = Math.sin(time * (4.8 + motionEnergy * 5)) * (2.5 + motionEnergy * 3.5);
    ctx.save();
    ctx.globalAlpha = outfit.tunicStyle === 'floral_kimono' ? 0.72 : 0.92;
    const ribGrad = ctx.createLinearGradient(shoulderX, shoulderY, shoulderX - 30 - cloakBillow, shoulderY + 28);
    ribGrad.addColorStop(0, outfit.accentColor);
    ribGrad.addColorStop(1, shadeColor(outfit.cloakColor, 14));
    ctx.fillStyle = ribGrad;
    ctx.beginPath();
    ctx.moveTo(shoulderX - 3, shoulderY);
    ctx.quadraticCurveTo(shoulderX - 18 - cloakBillow * 0.65, shoulderY + 8 + sashWave, shoulderX - 30 - cloakBillow * 0.95, shoulderY + 24 + sashWave);
    ctx.lineTo(shoulderX - 24 - cloakBillow * 0.8, shoulderY + 27 + sashWave);
    ctx.quadraticCurveTo(shoulderX - 12 - cloakBillow * 0.45, shoulderY + 12, shoulderX - 2, shoulderY + 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Flowing Cloak / Cape / Poncho / Haori Coat behind body
  if (outfit.tunicStyle !== 'merchant' && outfit.tunicStyle !== 'strapped_ranger') {
    ctx.save();
    const flutter = Math.sin(time * (6 + motionEnergy * 6)) * (2.2 + motionEnergy * 2.8);
    const isLongCape =
      outfit.tunicStyle === 'court_mage' ||
      outfit.tunicStyle === 'paladin_capelet' ||
      outfit.tunicStyle === 'shadow_mantle' ||
      outfit.tunicStyle === 'assassin_cloak' ||
      outfit.tunicStyle === 'teal_dancer' ||
      outfit.tunicStyle === 'nomad_poncho';
    const cloakGrad = ctx.createLinearGradient(shoulderX, shoulderY, shoulderX - 28 - cloakBillow, hipY + 28);
    cloakGrad.addColorStop(0, shadeColor(outfit.cloakColor, 14));
    cloakGrad.addColorStop(0.5, outfit.cloakColor);
    cloakGrad.addColorStop(1, shadeColor(outfit.cloakColor, -32));
    ctx.fillStyle = cloakGrad;
    ctx.beginPath();
    ctx.moveTo(shoulderX - 3, shoulderY - 2);
    ctx.quadraticCurveTo(
      shoulderX - 22 - cloakBillow * 0.7,
      shoulderY + 15 + flutter * 0.4,
      hipX - (isLongCape ? 22 : 17) - cloakBillow,
      hipY + (isLongCape ? 28 : 22) + flutter
    );
    ctx.quadraticCurveTo(hipX - 8 - cloakBillow * 0.4, hipY + (isLongCape ? 29 : 24) - flutter * 0.3, hipX - 2, hipY + 5);
    ctx.closePath();
    ctx.fill();

    // Inner lining pop for Court Mage / Obsidian Robe / Paladin Capelet
    if (outfit.tunicStyle === 'court_mage' || outfit.tunicStyle === 'obsidian_robe') {
      ctx.fillStyle = outfit.accentColor;
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      ctx.moveTo(hipX - 7, hipY + 4);
      ctx.lineTo(hipX - 18 - cloakBillow * 0.85, hipY + 25 + flutter);
      ctx.lineTo(hipX - 5 - cloakBillow * 0.3, hipY + 24 + flutter * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Geometric diamond hem trim on Nomad Poncho (#649/#650)
    if (outfit.tunicStyle === 'nomad_poncho') {
      ctx.strokeStyle = outfit.accentColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(hipX - 19 - cloakBillow * 0.85, hipY + 23 + flutter);
      ctx.lineTo(hipX - 6 - cloakBillow * 0.3, hipY + 23 + flutter * 0.4);
      ctx.stroke();
    }

    // Inner drapery fold shadow + rim sheen
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.32)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(shoulderX - 6, shoulderY + 4);
    ctx.quadraticCurveTo(shoulderX - 15 - cloakBillow * 0.45, shoulderY + 16, hipX - 13 - cloakBillow * 0.65, hipY + 21 + flutter * 0.7);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 245, 224, 0.24)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(shoulderX - 3, shoulderY - 1);
    ctx.quadraticCurveTo(
      shoulderX - 19 - cloakBillow * 0.65,
      shoulderY + 14 + flutter * 0.4,
      hipX - 18 - cloakBillow,
      hipY + 23 + flutter
    );
    ctx.stroke();
    ctx.restore();
  }

  // Back Leg + Contoured Ankle + Boot/Sandal (anatomical thigh/calf musculature)
  const thighLen = isFemale ? 17.2 : 18.0;
  const shinLen = isFemale ? 17.2 : 18.0;
  const bKneeX = hipX + Math.sin(backHipAngle) * thighLen;
  const bKneeY = hipY + Math.cos(backHipAngle) * thighLen;
  const bFootX = bKneeX + Math.sin(backHipAngle - backKneeAngle) * shinLen;
  const bFootY = bKneeY + Math.cos(backHipAngle - backKneeAngle) * shinLen;

  drawOrganicLimb(
    ctx,
    hipX - (isFemale ? 0.5 : 0),
    hipY,
    bKneeX,
    bKneeY,
    isFemale ? 5.3 : 5.8,
    isFemale ? 3.3 : 4.3,
    shadeColor(pantsColor, -14),
    undefined,
    isFemale ? 0.26 : 0.24
  );
  drawOrganicLimb(
    ctx,
    bKneeX,
    bKneeY,
    bFootX,
    bFootY,
    isFemale ? 3.3 : 4.2,
    isFemale ? 2.1 : 2.8,
    shadeColor(bootColor, -16),
    undefined,
    isFemale ? 0.22 : 0.30
  );
  ctx.save();
  ctx.translate(bFootX, bFootY);
  ctx.rotate(backFootPitch);
  ctx.fillStyle = shadeColor(bootColor, -18);
  ctx.beginPath();
  ctx.moveTo(-2.5, -1.5);
  ctx.quadraticCurveTo(3.5, -2.2, 8.6, 0.8);
  ctx.lineTo(8.2, 2.6);
  ctx.quadraticCurveTo(2.5, 2.8, -2.5, 2.4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Back Arm + Wide Ceremonial Flowing Sleeve + Sculpted Hand
  const upperArmLen = isFemale ? 12.8 : 14.0;
  const foreArmLen = isFemale ? 11.8 : 13.0;
  const bElbowX = shoulderX + Math.sin(backShoulderAngle) * upperArmLen;
  const bElbowY = shoulderY + Math.cos(backShoulderAngle) * upperArmLen;
  const bHandX = bElbowX + Math.sin(backShoulderAngle - backElbowAngle) * foreArmLen;
  const bHandY = bElbowY + Math.cos(backShoulderAngle - backElbowAngle) * foreArmLen;

  drawOrganicLimb(
    ctx,
    shoulderX - 1,
    shoulderY + 2,
    bElbowX,
    bElbowY,
    isFemale ? 3.1 : 4.6,
    isFemale ? 2.3 : 3.5,
    tunicShade,
    undefined,
    isFemale ? 0.14 : 0.26
  );
  drawOrganicLimb(
    ctx,
    bElbowX,
    bElbowY,
    bHandX,
    bHandY,
    isFemale ? 2.3 : 3.4,
    isFemale ? 1.8 : 2.3,
    isFemale && outfit.tunicStyle === 'ranger' ? shadeColor(outfit.tunicColor, -14) : shadeColor(outfit.skinTone, -14),
    undefined,
    isFemale ? 0.12 : 0.22
  );
  drawSculptedHand(ctx, bHandX, bHandY, backShoulderAngle - backElbowAngle - 1.2, shadeColor(outfit.skinTone, -14), hasSafetyGear, isFemale ? 0.82 : 0.94);

  // Back draped overskirt / kimono dress / split robe panels matching chosen TunicStyle
  if (
    outfit.tunicStyle === 'floral_kimono' ||
    outfit.tunicStyle === 'obsidian_robe' ||
    outfit.tunicStyle === 'shadow_mantle' ||
    outfit.tunicStyle === 'teal_dancer' ||
    isFemale
  ) {
    ctx.save();
    const isKimono = outfit.tunicStyle === 'floral_kimono';
    const isObsidianRobe = outfit.tunicStyle === 'obsidian_robe';
    const isShadow = outfit.tunicStyle === 'shadow_mantle';
    const skirtGrad = ctx.createLinearGradient(hipX, hipY, hipX - 18, hipY + 28);
    if (isKimono) {
      skirtGrad.addColorStop(0, outfit.tunicColor);
      skirtGrad.addColorStop(0.76, outfit.tunicColor);
      skirtGrad.addColorStop(1, outfit.accentColor);
    } else if (isObsidianRobe) {
      skirtGrad.addColorStop(0, outfit.cloakColor);
      skirtGrad.addColorStop(1, '#0F1117');
    } else if (isShadow) {
      skirtGrad.addColorStop(0, outfit.tunicColor);
      skirtGrad.addColorStop(1, shadeColor(outfit.cloakColor, -14));
    } else {
      skirtGrad.addColorStop(0, shadeColor(outfit.tunicColor, -10));
      skirtGrad.addColorStop(0.55, outfit.accentColor);
      skirtGrad.addColorStop(1, shadeColor(outfit.accentColor, -24));
    }
    ctx.fillStyle = skirtGrad;
    ctx.beginPath();
    ctx.moveTo(hipX - 6.5, hipY - 1);
    ctx.quadraticCurveTo(hipX - 15 - cloakBillow * 0.4, hipY + 14, hipX - 16 - cloakBillow * 0.55, hipY + (isKimono || isObsidianRobe ? 29 : 23));
    ctx.lineTo(hipX + 6, hipY + (isKimono || isObsidianRobe ? 27 : 21));
    ctx.quadraticCurveTo(hipX + 7.5, hipY + 10, hipX + 6, hipY);
    ctx.closePath();
    ctx.fill();

    if (isKimono) {
      // Gold leaf floral sprigs embroidered on skirt hem (Ref 1 top-left)
      ctx.strokeStyle = '#C99A4A';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(hipX - 9, hipY + 23);
      ctx.quadraticCurveTo(hipX - 3, hipY + 16, hipX + 2, hipY + 12);
      ctx.stroke();
    } else if (isObsidianRobe) {
      // Swirling wave pattern along robe front
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(hipX - 1, hipY + 4);
      ctx.quadraticCurveTo(hipX - 5, hipY + 14, hipX - 2, hipY + 24);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(hipX - 4, hipY + 3);
    ctx.quadraticCurveTo(hipX - 9, hipY + 13, hipX - 11 - cloakBillow * 0.35, hipY + 22);
    ctx.stroke();
    ctx.restore();
  } else {
    // Tailored coat-tails flanking trousers
    ctx.save();
    const coatGrad = ctx.createLinearGradient(hipX, hipY, hipX - 12, hipY + 25);
    coatGrad.addColorStop(0, shadeColor(outfit.cloakColor, -10));
    coatGrad.addColorStop(1, '#110D10');
    ctx.fillStyle = coatGrad;
    ctx.beginPath();
    ctx.moveTo(hipX - 6.5, hipY);
    ctx.lineTo(hipX - 10 - cloakBillow * 0.35, hipY + 24);
    ctx.lineTo(hipX + 4, hipY + 21);
    ctx.lineTo(hipX + 6, hipY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(234, 179, 8, 0.55)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();
  }

  // Torso (true anatomical Male V-taper pectorals vs Female bust/slender-waist/curved-hip silhouette)
  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(bodyLean);
  const torsoGrad = ctx.createLinearGradient(-11, -28, 11, 3);
  torsoGrad.addColorStop(0, tunicLight);
  torsoGrad.addColorStop(0.45, outfit.tunicColor);
  torsoGrad.addColorStop(0.85, tunicShade);
  torsoGrad.addColorStop(1, tunicDeep);
  ctx.fillStyle = torsoGrad;

  if (isFemale) {
    // Distinct Female Silhouette: curved fuller pelvis/hips -> slender pinched waist -> sculpted chest/bust -> narrower sloped shoulders
    ctx.beginPath();
    ctx.moveTo(-7.2, 2.5);
    ctx.bezierCurveTo(-7.4, -2.5, -4.6, -5.5, -4.4, -9.2); // hip curve into slender waist
    ctx.bezierCurveTo(-4.3, -13.5, -5.8, -19.5, -6.6, -24.2); // waist up to back shoulder
    ctx.quadraticCurveTo(0, -27.2, 6.4, -24.0); // collarbone/shoulder cap
    ctx.bezierCurveTo(7.4, -21.2, 9.6, -18.5, 9.1, -15.6); // anatomical chest/bust contour projecting forward
    ctx.bezierCurveTo(8.5, -13.2, 5.2, -11.4, 4.5, -8.5); // clean taper beneath bust into narrow waist
    ctx.bezierCurveTo(4.7, -4.8, 7.2, -1.8, 7.0, 2.5); // waist flaring into feminine hip curve
    ctx.closePath();
    ctx.fill();

    // Subtle under-bust anatomical shadow & highlight for 3D depth
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.beginPath();
    ctx.moveTo(2.0, -15.4);
    ctx.quadraticCurveTo(6.2, -13.8, 8.9, -15.5);
    ctx.quadraticCurveTo(6.0, -12.6, 1.5, -13.8);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 250, 240, 0.20)';
    ctx.beginPath();
    ctx.ellipse(6.5, -18.2, 2.1, 1.4, -0.35, 0, Math.PI * 2);
    ctx.fill();

    // Cross-over kimono collar V-fold & sky-blue inner trim (Reference 2 left) or pirate bodice trim
    ctx.strokeStyle = outfit.tunicStyle === 'explorer' || outfit.tunicStyle === 'merchant' ? '#7DD3FC' : '#EAB308';
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(-4.2, -23.5);
    ctx.lineTo(2.4, -14.2);
    ctx.moveTo(4.0, -23.5);
    ctx.lineTo(-0.8, -16.2);
    ctx.stroke();

    // Fitted hourglass waist corset/obi contouring neatly around slender waist
    ctx.fillStyle = leatherStrap;
    ctx.beginPath();
    ctx.moveTo(-6.2, 0.5);
    ctx.bezierCurveTo(-5.0, -3.5, -4.4, -6.5, -4.5, -10.8);
    ctx.lineTo(4.7, -10.8);
    ctx.bezierCurveTo(4.6, -6.5, 5.4, -3.5, 6.2, 0.5);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#EAB308';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(-1.8, -9.5);
    ctx.lineTo(1.8, -6.8);
    ctx.moveTo(1.8, -9.5);
    ctx.lineTo(-1.8, -6.8);
    ctx.moveTo(-1.8, -5.2);
    ctx.lineTo(1.8, -2.5);
    ctx.moveTo(1.8, -5.2);
    ctx.lineTo(-1.8, -2.5);
    ctx.stroke();

    // Ornate choker necklace with golden medallion
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-3.2, -25.2);
    ctx.quadraticCurveTo(0, -23.2, 3.6, -25.2);
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(0.5, -23.2, 1.35, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Distinct Male Silhouette: broad shoulders + strong trapezius slope -> deep pectoral chest -> lean muscular waist -> straight narrow hips
    ctx.beginPath();
    ctx.moveTo(-6.4, 2.2);
    ctx.bezierCurveTo(-6.6, -5.0, -9.0, -14.5, -11.4, -25.2); // broad lat V-taper
    ctx.quadraticCurveTo(-5.2, -29.2, 0, -29.6); // trapezius crown
    ctx.quadraticCurveTo(5.8, -29.0, 10.6, -25.0); // broad front deltoid
    ctx.bezierCurveTo(10.8, -19.5, 9.6, -14.2, 8.2, -11.2); // proud muscular pectoral projection
    ctx.bezierCurveTo(7.0, -7.2, 6.8, -3.2, 6.5, 2.2); // flat abdominal core to squared hip
    ctx.closePath();
    ctx.fill();

    // Cast shadow beneath pectoral muscle plane & ribcage separation
    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    ctx.beginPath();
    ctx.moveTo(-7.8, -16.2);
    ctx.quadraticCurveTo(1.5, -13.0, 8.8, -15.4);
    ctx.lineTo(7.4, -10.8);
    ctx.quadraticCurveTo(1.0, -9.4, -7.0, -11.2);
    ctx.closePath();
    ctx.fill();

    // Gold sun-crest embroidery on chest (Reference 2 right)
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-4, -22.5);
    ctx.lineTo(0, -15.5);
    ctx.lineTo(4, -22.5);
    ctx.stroke();

    // Silhouette-specific chest trim & belts
    if (outfit.tunicStyle === 'paladin_capelet') {
      // High collar capelet over gold-piped white vest (Ref 3 #1)
      ctx.fillStyle = outfit.cloakColor;
      ctx.beginPath();
      ctx.moveTo(-11.5, -24);
      ctx.quadraticCurveTo(0, -14, 11, -24);
      ctx.lineTo(12, -16);
      ctx.quadraticCurveTo(0, -10, -12, -16);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#EAB308';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else if (outfit.tunicStyle === 'strapped_ranger') {
      // Cropped leather bolero jacket & chest X-straps over cream shirt (Ref 3 #2)
      ctx.fillStyle = '#E8DFCF';
      ctx.fillRect(-4.5, -26, 9, 24);
      ctx.strokeStyle = '#1E1611';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-6, -23);
      ctx.lineTo(5, -13);
      ctx.moveTo(6, -23);
      ctx.lineTo(-5, -13);
      ctx.stroke();
    } else if (outfit.tunicStyle === 'assassin_cloak') {
      // Diagonal leather harness over ribbed sweater (Ref 3 #3)
      ctx.strokeStyle = '#573620';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-8, -24);
      ctx.lineTo(6, -4);
      ctx.moveTo(5, -24);
      ctx.lineTo(-5, -10);
      ctx.stroke();
    } else if (outfit.tunicStyle === 'court_mage') {
      // Frilled jabot & gem brooch (Ref 1 top-mid)
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.moveTo(-4, -25);
      ctx.lineTo(4, -25);
      ctx.lineTo(0, -14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = outfit.accentColor;
      ctx.beginPath();
      ctx.arc(0.5, -19.5, 2.1, 0, Math.PI * 2);
      ctx.fill();
    } else if (outfit.tunicStyle === 'captain_coat') {
      ctx.fillStyle = shadeColor(outfit.cloakColor, 8);
      ctx.beginPath();
      ctx.moveTo(-7, -25.5);
      ctx.lineTo(-2, -8);
      ctx.lineTo(-6, -2);
      ctx.lineTo(-8, -2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FACC15';
      for (let by = -20; by <= -6; by += 5) {
        ctx.beginPath();
        ctx.arc(-2.4, by, 1.35, 0, Math.PI * 2);
        ctx.arc(3.4, by, 1.35, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (outfit.tunicStyle === 'buccaneer') {
      ctx.fillStyle = 'rgba(248, 250, 252, 0.25)';
      for (let sy = -21; sy <= -6; sy += 5) {
        ctx.fillRect(-7.5, sy, 15, 2);
      }
    } else if (outfit.tunicStyle === 'quartermaster') {
      ctx.strokeStyle = leatherStrap;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-8.5, -24.5);
      ctx.lineTo(7, -2);
      ctx.stroke();
      ctx.fillStyle = '#EAB308';
      ctx.fillRect(-1.5, -14.5, 4, 4);
    } else if (outfit.tunicStyle === 'swashbuckler') {
      ctx.fillStyle = '#F1F5F9';
      ctx.beginPath();
      ctx.moveTo(-4, -25.5);
      ctx.lineTo(0, -14);
      ctx.lineTo(4, -25.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#EAB308';
      ctx.lineWidth = 1.1;
      ctx.strokeRect(-4.5, -22, 9, 17);
    } else {
      ctx.fillStyle = leatherStrap;
      ctx.fillRect(-5.8, -25.5, 2.7, 22.5);
      ctx.fillRect(3.2, -25.5, 2.7, 22.5);
      ctx.fillStyle = '#D99B26';
      ctx.fillRect(-6.0, -12, 3.1, 2);
      ctx.fillRect(3.0, -12, 3.1, 2);
    }
  }

  // Wide Utility Obi Sash / Crescent Waist Clasp contoured cleanly to waist width
  const beltHalf = isFemale ? 6.0 : 7.5;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
  ctx.fillRect(-beltHalf, 1.0, beltHalf * 2, 2.5);
  ctx.fillStyle = outfit.tunicStyle === 'obsidian_robe' ? '#1E293B' : beltColor;
  ctx.fillRect(-beltHalf, -3.5, beltHalf * 2, 4.8);
  ctx.strokeStyle = outfit.tunicStyle === 'obsidian_robe' ? '#CBD5E1' : '#EAB308';
  ctx.lineWidth = 1.25;
  ctx.strokeRect(-beltHalf, -3.5, beltHalf * 2, 4.8);

  // Waist Ribbon Knot & Brooch (Crescent clasp on obsidian_robe, gold diamond on others)
  ctx.fillStyle = outfit.accentColor;
  ctx.beginPath();
  ctx.moveTo(-2, 0.5);
  ctx.lineTo(-6, 12.5);
  ctx.lineTo(-1, 10.5);
  ctx.lineTo(3, 13);
  ctx.lineTo(1.5, 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#D99B26';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  if (outfit.tunicStyle === 'obsidian_robe') {
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0.5, -1.2, 3.1, 0.5, Math.PI * 1.65);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(0.5, -4.8);
    ctx.lineTo(3.8, -1.2);
    ctx.lineTo(0.5, 2.4);
    ctx.lineTo(-2.8, -1.2);
    ctx.closePath();
    ctx.fill();
  }

  // Stitched leather pouch on hip
  ctx.fillStyle = leatherStrap;
  ctx.beginPath();
  ctx.roundRect(-8.5, -1, 6.5, 7.5, 2);
  ctx.fill();
  ctx.fillStyle = '#D99B26';
  ctx.fillRect(-6, 1, 2, 1.6);

  // Dangling brass pocket compass on front strap with specular sheen
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(3.5, 1);
  ctx.lineTo(4.2, 6);
  ctx.stroke();
  ctx.fillStyle = '#EAB308';
  ctx.beginPath();
  ctx.arc(4.2, 7.5, 3.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F1F5F9';
  ctx.beginPath();
  ctx.arc(4.2, 7.5, 1.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(4.9, 6.6, 0.7, 0, Math.PI * 2);
  ctx.fill();

  // Safety Climbing Gear Harness (Level 2+)
  if (hasSafetyGear) {
    ctx.strokeStyle = '#EAB308';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-6, -24);
    ctx.lineTo(5, -2);
    ctx.moveTo(5, -24);
    ctx.lineTo(-5, -2);
    ctx.stroke();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(6.5, -1, 3, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Thick draped cowl scarf / Nomad poncho collar / Shadow cowl
  if (
    outfit.tunicStyle === 'nomad_poncho' ||
    outfit.tunicStyle === 'shadow_mantle' ||
    outfit.tunicStyle === 'ranger' ||
    outfit.tunicStyle === 'explorer' ||
    !isFemale
  ) {
    const scarfCol = outfit.tunicStyle === 'nomad_poncho' || outfit.tunicStyle === 'shadow_mantle' ? outfit.cloakColor : outfit.accentColor;
    const scarfGrad = ctx.createLinearGradient(-8, -28, 8, -16);
    scarfGrad.addColorStop(0, shadeColor(scarfCol, 18));
    scarfGrad.addColorStop(1, shadeColor(scarfCol, -24));
    ctx.fillStyle = scarfGrad;
    ctx.beginPath();
    ctx.ellipse(0, -24.5, isFemale ? 8.8 : 10.2, outfit.tunicStyle === 'nomad_poncho' ? 5.6 : 4.6, 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-5, -24);
    ctx.quadraticCurveTo(-16 - cloakBillow * 0.55, -21, -20 - cloakBillow * 0.75, -14);
    ctx.quadraticCurveTo(-13 - cloakBillow * 0.3, -15, -4, -20);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();

  // Front Leg + Contoured Knee Cap + Laced Boot / Strapped Greave
  const fKneeX = hipX + Math.sin(frontHipAngle) * thighLen;
  const fKneeY = hipY + Math.cos(frontHipAngle) * thighLen;
  const fFootX = fKneeX + Math.sin(frontHipAngle - frontKneeAngle) * shinLen;
  const fFootY = fKneeY + Math.cos(frontHipAngle - frontKneeAngle) * shinLen;

  drawOrganicLimb(
    ctx,
    hipX + (isFemale ? 0.6 : 1),
    hipY,
    fKneeX,
    fKneeY,
    isFemale ? 5.5 : 6.0,
    isFemale ? 3.5 : 4.5,
    pantsColor,
    undefined,
    isFemale ? 0.27 : 0.25
  );
  drawOrganicLimb(
    ctx,
    fKneeX,
    fKneeY,
    fFootX,
    fFootY,
    isFemale ? 3.5 : 4.4,
    isFemale ? 2.2 : 2.9,
    bootColor,
    undefined,
    isFemale ? 0.22 : 0.30
  );

  // Folded leather boot cuff + subtle lace marks (or Asymmetric Strapped Greave for Fantasy #2)
  if (outfit.tunicStyle === 'strapped_ranger') {
    drawOrganicLimb(
      ctx,
      fKneeX,
      fKneeY - 2,
      fFootX,
      fFootY,
      isFemale ? 4.3 : 5.1,
      isFemale ? 2.8 : 3.4,
      '#8B5E3C',
      undefined,
      0.24
    );
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 1.25;
    for (let s = 0.25; s <= 0.78; s += 0.26) {
      const sx = fKneeX + (fFootX - fKneeX) * s;
      const sy = fKneeY + (fFootY - fKneeY) * s;
      ctx.beginPath();
      ctx.moveTo(sx - 3.5, sy - 0.5);
      ctx.lineTo(sx + 3.5, sy + 0.5);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = shadeColor(bootColor, 16);
    ctx.beginPath();
    ctx.arc(fKneeX, fKneeY, isFemale ? 3.8 : 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = outfit.tunicStyle === 'paladin_capelet' ? '#EAB308' : '#D6C3A5';
    ctx.lineWidth = 1;
    const midShinX = (fKneeX + fFootX) * 0.5;
    const midShinY = (fKneeY + fFootY) * 0.5;
    ctx.beginPath();
    ctx.moveTo(midShinX - 1.5, midShinY - 2);
    ctx.lineTo(midShinX + 2, midShinY);
    ctx.moveTo(midShinX - 1.5, midShinY + 2);
    ctx.lineTo(midShinX + 2, midShinY + 4);
    ctx.stroke();
  }

  // Sculpted front boot/sandal foot with heel, arch & tread
  ctx.save();
  ctx.translate(fFootX, fFootY);
  ctx.rotate(frontFootPitch);
  ctx.fillStyle = bootColor;
  ctx.beginPath();
  ctx.moveTo(-3.2, -1.6);
  ctx.quadraticCurveTo(3.8, -2.5, 9.6, 0.8);
  ctx.lineTo(9.2, 2.8);
  ctx.quadraticCurveTo(3.0, 3.0, -3.2, 2.6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1E140D';
  ctx.fillRect(-3.0, 2.6, 12.2, 1.5);
  ctx.restore();

  // Front asymmetrical draped ruffle sash & sky-blue trim (Female Reference 2 left)
  if (isFemale) {
    ctx.save();
    const frontSashGrad = ctx.createLinearGradient(hipX, hipY, hipX - 10, hipY + 22);
    frontSashGrad.addColorStop(0, '#E0F2FE');
    frontSashGrad.addColorStop(0.5, outfit.accentColor);
    frontSashGrad.addColorStop(1, shadeColor(outfit.accentColor, -22));
    ctx.fillStyle = frontSashGrad;
    ctx.beginPath();
    ctx.moveTo(hipX + 4, hipY);
    ctx.quadraticCurveTo(hipX - 2, hipY + 13, hipX - 12 - cloakBillow * 0.35, hipY + 22);
    ctx.lineTo(hipX - 10 - cloakBillow * 0.3, hipY + 15);
    ctx.quadraticCurveTo(hipX - 1, hipY + 6, hipX + 5, hipY + 3);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
    ctx.lineWidth = 0.85;
    ctx.stroke();
    ctx.restore();
  }

  // Head & Expressive Sculpted Face (inspired by dark-fantasy RPG portraits)
  ctx.save();
  ctx.translate(headX, headY);
  ctx.rotate(bodyLean * 0.45 + headTilt);

  const irisColor = isFemale
    ? outfit.hairColor.toLowerCase() === '#8a5e3b' || outfit.hairColor.toLowerCase() === '#b45309'
      ? '#4B8BBF'
      : '#B77D39'
    : outfit.hairColor.toLowerCase() === '#0f172a'
    ? '#6FA5C7'
    : '#76A67D';

  // Shaded Neck + Under-jaw cast shadow (slender neck for female, strong muscular neck for male)
  const neckGrad = ctx.createLinearGradient(0, 1, 0, 10);
  neckGrad.addColorStop(0, shadeColor(outfit.skinTone, -26));
  neckGrad.addColorStop(0.55, shadeColor(outfit.skinTone, -12));
  neckGrad.addColorStop(1, shadeColor(outfit.skinTone, -18));
  ctx.fillStyle = neckGrad;
  ctx.fillRect(isFemale ? -2.4 : -3.7, 2, isFemale ? 4.8 : 7.4, 7.8);

  // Sculpted Face silhouette (delicate tapered V-chin & soft cheek for female, chiseled square jaw & brow for male)
  const skinGrad = ctx.createRadialGradient(2.8, -2.2, 1.5, -0.5, -1, 11.5);
  skinGrad.addColorStop(0, shadeColor(outfit.skinTone, 16));
  skinGrad.addColorStop(0.65, outfit.skinTone);
  skinGrad.addColorStop(1, shadeColor(outfit.skinTone, -22));
  ctx.fillStyle = skinGrad;
  ctx.beginPath();
  ctx.moveTo(-6.4, -5);
  if (isFemale) {
    ctx.quadraticCurveTo(-5.8, 2.4, -0.6, 6.8);
    ctx.quadraticCurveTo(4.0, 7.2, 6.4, 3.0);
    ctx.quadraticCurveTo(7.7, -1.8, 6.1, -7.2);
  } else {
    ctx.lineTo(-6.0, 4.2);
    ctx.quadraticCurveTo(-2.2, 8.6, 2.2, 8.5);
    ctx.quadraticCurveTo(5.9, 8.2, 7.5, 4.0);
    ctx.quadraticCurveTo(8.6, -1.8, 6.6, -7.6);
  }
  ctx.quadraticCurveTo(0, -11.2, -6.4, -5);
  ctx.closePath();
  ctx.fill();

  // Cheekbone highlight + Blush (female) or Chiseled Stubble & Scar (male)
  ctx.fillStyle = 'rgba(255, 240, 228, 0.22)';
  ctx.beginPath();
  ctx.ellipse(2.8, 0.6, 2.3, 1.1, -0.2, 0, Math.PI * 2);
  ctx.fill();

  if (isFemale) {
    const blush = ctx.createRadialGradient(1.8, 2.1, 0.4, 1.8, 2.1, 3.6);
    blush.addColorStop(0, 'rgba(218, 92, 92, 0.42)');
    blush.addColorStop(1, 'rgba(218, 92, 92, 0)');
    ctx.fillStyle = blush;
    ctx.beginPath();
    ctx.arc(1.8, 2.1, 3.6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Rugged jaw/chin stubble contour
    ctx.fillStyle = 'rgba(28, 20, 16, 0.25)';
    ctx.beginPath();
    ctx.moveTo(-5.4, 2.2);
    ctx.quadraticCurveTo(-2.0, 7.9, 2.2, 7.9);
    ctx.quadraticCurveTo(5.4, 7.6, 6.7, 4.4);
    ctx.quadraticCurveTo(3.2, 5.8, -1.2, 4.4);
    ctx.closePath();
    ctx.fill();

    // Subtle cheek scar
    ctx.strokeStyle = 'rgba(138, 62, 56, 0.55)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(1.2, 0.4);
    ctx.lineTo(4.0, 2.5);
    ctx.stroke();
  }

  // Sculpted Nose Bridge + Tip highlight + Nostril shadow
  ctx.fillStyle = shadeColor(outfit.skinTone, -24);
  ctx.beginPath();
  ctx.moveTo(6.6, -2.2);
  ctx.lineTo(9.1, 0.8);
  ctx.lineTo(6.6, 1.6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 244, 232, 0.28)';
  ctx.beginPath();
  ctx.ellipse(7.5, -0.4, 0.9, 1.4, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = shadeColor(outfit.skinTone, -36);
  ctx.beginPath();
  ctx.arc(7.1, 1.2, 0.55, 0, Math.PI * 2);
  ctx.fill();

  // Sculpted Two-Tone Lips (shaded upper lip + glossy lower lip)
  ctx.fillStyle = isFemale ? '#9D4347' : shadeColor(outfit.skinTone, -28);
  ctx.beginPath();
  ctx.moveTo(4.0, 4.0);
  ctx.quadraticCurveTo(5.4, 3.2, 6.7, 3.8);
  ctx.lineTo(4.2, 4.3);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = isFemale ? '#C96662' : shadeColor(outfit.skinTone, -14);
  ctx.beginPath();
  ctx.moveTo(4.1, 4.2);
  ctx.quadraticCurveTo(5.5, 5.5, 6.6, 4.1);
  ctx.closePath();
  ctx.fill();
  if (isFemale) {
    ctx.fillStyle = 'rgba(255, 240, 240, 0.55)';
    ctx.beginPath();
    ctx.ellipse(5.5, 4.6, 0.8, 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Expressive Almond Eye (eyeshadow/socket, piercing iris, dark limbal ring, lash wing, blinking)
  const isBlinking = (time % 3.8) > 3.68;
  // Subtle eye socket & lid shading
  ctx.fillStyle = isFemale ? 'rgba(155, 75, 68, 0.26)' : 'rgba(24, 16, 14, 0.22)';
  ctx.beginPath();
  ctx.ellipse(4.1, -1.8, 2.7, 1.8, -0.06, 0, Math.PI * 2);
  ctx.fill();

  if (isBlinking) {
    ctx.strokeStyle = '#181412';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(2.0, -1.5);
    ctx.quadraticCurveTo(4.1, -1.1, 6.2, -1.6);
    ctx.stroke();
  } else {
    // Sclera
    ctx.fillStyle = '#F3F5F7';
    ctx.beginPath();
    ctx.ellipse(4.1, -1.6, 2.25, isFemale ? 1.4 : 1.15, -0.05, 0, Math.PI * 2);
    ctx.fill();

    // Colored Iris + Dark Limbal Ring + Pupil + Catchlight
    ctx.fillStyle = '#1B242B';
    ctx.beginPath();
    ctx.arc(4.5, -1.6, isFemale ? 1.18 : 1.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = irisColor;
    ctx.beginPath();
    ctx.arc(4.5, -1.6, isFemale ? 0.96 : 0.88, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0D1114';
    ctx.beginPath();
    ctx.arc(4.55, -1.6, 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(4.95, -2.0, 0.36, 0, Math.PI * 2);
    ctx.fill();

    // Crisp upper lash line (+ subtle winged liner on female)
    ctx.strokeStyle = '#14100E';
    ctx.lineWidth = isFemale ? 1.25 : 1.1;
    ctx.beginPath();
    ctx.moveTo(1.8, -1.7);
    ctx.quadraticCurveTo(4.0, -3.1, 6.35, -1.85);
    if (isFemale) {
      ctx.lineTo(1.3, -2.2);
    }
    ctx.stroke();

    // Upper eyelid crease
    ctx.strokeStyle = 'rgba(28, 18, 15, 0.45)';
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(2.1, -2.9);
    ctx.quadraticCurveTo(4.1, -3.7, 6.1, -2.8);
    ctx.stroke();
  }

  // Sculpted Eyebrow (arched for female, thicker angled/furrowed for male)
  ctx.strokeStyle = shadeColor(outfit.hairColor, -14);
  ctx.lineWidth = isFemale ? 1.15 : 1.55;
  ctx.beginPath();
  if (isFemale) {
    ctx.moveTo(1.6, -3.8);
    ctx.quadraticCurveTo(3.8, -4.8, 6.4, pose === 'attack' || pose === 'run' || pose === 'stab' ? -3.4 : -4.1);
  } else {
    ctx.moveTo(1.7, -3.9);
    ctx.lineTo(6.4, pose === 'attack' || pose === 'run' || pose === 'stab' ? -2.9 : -3.7);
  }
  ctx.stroke();

  // Detailed Ear + Earring (gold crescent/ruby drop for female, silver hoops for male)
  ctx.fillStyle = shadeColor(outfit.skinTone, -8);
  ctx.beginPath();
  ctx.ellipse(-4.6, 0.1, 1.5, 2.3, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = shadeColor(outfit.skinTone, -28);
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.arc(-4.5, 0.1, 0.85, -1.2, 1.8);
  ctx.stroke();

  if (isFemale) {
    ctx.strokeStyle = '#EAB308';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(-4.7, 3.0, 1.4, -0.3, Math.PI * 1.4);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(-4.6, 2.2, 0.9, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Front Hair Crown, Style Silhouettes & Two-Tone Bang Highlights (Refs 4-6)
  ctx.fillStyle = outfit.hairColor;
  if (hairStyle === 'curly_puff') {
    // Voluminous bouncy curly tufts framing crown and forehead
    [
      [-5.5, -7.5, 4.4],
      [0, -9.8, 4.6],
      [5.5, -7.2, 4.0],
      [-7.2, -2.5, 4.0],
      [-5.2, 2.2, 3.6],
    ].forEach(([cx, cy, cr]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
    });
    if (highlightCol) {
      ctx.fillStyle = highlightCol;
      ctx.beginPath();
      ctx.arc(3.2, -6.5, 2.4, 0, Math.PI * 2);
      ctx.arc(-4.5, -5.2, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (hairStyle === 'shaggy_wolf') {
    // Choppy shaggy bangs covering brow + spiky side locks
    ctx.beginPath();
    ctx.moveTo(-8.2, -1.5);
    ctx.quadraticCurveTo(-9.2, -11.5, 0, -12.4);
    ctx.quadraticCurveTo(8.2, -11.5, 7.6, -4.2);
    ctx.lineTo(5.8, -1.2);
    ctx.lineTo(3.4, -4.6);
    ctx.lineTo(1.2, -0.8);
    ctx.lineTo(-1.8, -4.8);
    ctx.lineTo(-4.6, 1.8);
    ctx.lineTo(-7.2, 3.2);
    ctx.closePath();
    ctx.fill();
    if (highlightCol) {
      ctx.fillStyle = highlightCol;
      ctx.beginPath();
      ctx.moveTo(0.8, -7.5);
      ctx.lineTo(5.6, -1.5);
      ctx.lineTo(3.2, -4.8);
      ctx.closePath();
      ctx.fill();
    }
  } else if (hairStyle === 'two_tone_bob') {
    // Sleek bob with dramatic face-framing dyed curtain bangs (Ref 6)
    ctx.beginPath();
    ctx.moveTo(-8.0, 2);
    ctx.quadraticCurveTo(-9.0, -11.2, 0, -11.8);
    ctx.quadraticCurveTo(8.0, -11.2, 7.4, -5.0);
    ctx.quadraticCurveTo(2.0, -7.8, -2.5, -4.2);
    ctx.quadraticCurveTo(-5.5, 1.2, -6.5, 8.0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = highlightCol ?? shadeColor(outfit.hairColor, 18);
    ctx.beginPath();
    ctx.moveTo(0.8, -7.2);
    ctx.quadraticCurveTo(5.2, -4.8, 4.4, 3.8);
    ctx.quadraticCurveTo(1.6, -1.5, -0.5, -6.2);
    ctx.closePath();
    ctx.fill();
  } else if (isFemale || hairStyle === 'sleek_parted' || hairStyle === 'side_braid') {
    ctx.beginPath();
    ctx.moveTo(-7.8, -1);
    ctx.quadraticCurveTo(-8.8, -11, 0.5, -11.8);
    ctx.quadraticCurveTo(7.8, -11.2, 7.2, -5.2);
    ctx.quadraticCurveTo(3.2, -7.8, -0.5, -4.5);
    ctx.quadraticCurveTo(-3.5, 0.5, -5.8, 6);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(1.5, -6.5);
    ctx.quadraticCurveTo(-1.2, -1.5, -0.2, 4.5);
    ctx.quadraticCurveTo(-2.5, 1.5, -2.2, -5.5);
    ctx.closePath();
    ctx.fill();
    if (highlightCol) {
      ctx.fillStyle = highlightCol;
      ctx.beginPath();
      ctx.moveTo(1.2, -6.2);
      ctx.quadraticCurveTo(-0.5, -1.2, -0.2, 3.8);
      ctx.lineTo(-1.4, 0.2);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // wavy_mullet tousled swept wavy hair locks
    ctx.beginPath();
    ctx.moveTo(-7.8, -1.5);
    ctx.quadraticCurveTo(-9, -11.2, 0, -12.4);
    ctx.quadraticCurveTo(8, -11.6, 7.6, -5.2);
    ctx.lineTo(5.6, -3.4);
    ctx.lineTo(4.0, -5.6);
    ctx.lineTo(1.8, -3.5);
    ctx.lineTo(-0.5, -5.5);
    ctx.quadraticCurveTo(-4.8, -2, -6.4, 2.5);
    ctx.closePath();
    ctx.fill();
    if (highlightCol) {
      ctx.fillStyle = highlightCol;
      ctx.beginPath();
      ctx.moveTo(1.2, -6.5);
      ctx.lineTo(5.2, -3.4);
      ctx.lineTo(3.2, -5.8);
      ctx.closePath();
      ctx.fill();
    }
  }
  // Multi-strand hair sheen & shadow parting lines
  ctx.strokeStyle = shadeColor(outfit.hairColor, 28);
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-5.5, -8.5);
  ctx.quadraticCurveTo(0, -10.8, 4.8, -8.4);
  ctx.moveTo(-3.8, -6.5);
  ctx.quadraticCurveTo(0.8, -8.5, 3.8, -6.4);
  ctx.stroke();

  // Headgear options (including new Court Ribbon Hat, Feather Crest, Leaf Hairpin)
  if (outfit.headgear === 'hood') {
    ctx.fillStyle = outfit.cloakColor;
    ctx.beginPath();
    ctx.moveTo(-9.5, 3);
    ctx.quadraticCurveTo(-10.5, -13.5, 2, -12.8);
    ctx.quadraticCurveTo(8.2, -12.2, 7.6, -6);
    ctx.quadraticCurveTo(-2, -9.2, -6.2, 3);
    ctx.closePath();
    ctx.fill();
  } else if (outfit.headgear === 'ribbon_tophat') {
    // Sleek Court Brim Hat with ribbon badge & trailing ribbon tails (Ref 1 top-mid/bottom-mid)
    ctx.save();
    ctx.rotate(-0.18);
    ctx.fillStyle = '#141418';
    ctx.beginPath();
    ctx.ellipse(0, -8.2, 11.2, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-5.8, -8.2);
    ctx.lineTo(-4.6, -15.6);
    ctx.lineTo(4.6, -15.6);
    ctx.lineTo(5.8, -8.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = outfit.accentColor;
    ctx.fillRect(-5.0, -10.2, 10.0, 2.0);
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(3.5, -9.6, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (outfit.headgear === 'feather_crest') {
    // Dramatic sweeping dual wing feathers from ear/temple (Ref 2 #650/#652)
    ctx.save();
    ctx.fillStyle = outfit.accentColor;
    ctx.beginPath();
    ctx.moveTo(-4, -3);
    ctx.quadraticCurveTo(-15, -16, -9, -22);
    ctx.quadraticCurveTo(-6, -13, -3, -4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.moveTo(-5, -2);
    ctx.quadraticCurveTo(-17, -11, -14, -18);
    ctx.quadraticCurveTo(-9, -10, -4, -3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (outfit.headgear === 'leaf_hairpin') {
    // Gilded leaf pin & flowing silk ribbon at temple (Ref 1 top-left/bottom-left)
    ctx.fillStyle = '#EAB308';
    ctx.beginPath();
    ctx.ellipse(-4.5, -5.5, 2.8, 1.2, -0.5, 0, Math.PI * 2);
    ctx.ellipse(-2.5, -6.5, 2.5, 1.1, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = outfit.accentColor;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-4.5, -5.2);
    ctx.quadraticCurveTo(-9, 1, -11 - cloakBillow * 0.25, 9);
    ctx.stroke();
  } else if (outfit.headgear === 'bandana') {
    ctx.fillStyle = outfit.accentColor;
    ctx.beginPath();
    ctx.moveTo(-7.5, -5.5);
    ctx.quadraticCurveTo(0, -8, 7.2, -5.5);
    ctx.lineTo(7.0, -3.2);
    ctx.quadraticCurveTo(0, -5, -7.5, -3);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-7.5, -4.5);
    ctx.lineTo(-14 - cloakBillow * 0.3, -2);
    ctx.lineTo(-12 - cloakBillow * 0.2, 0.5);
    ctx.closePath();
    ctx.fill();
  } else if (outfit.headgear === 'eyepatch_bandana') {
    ctx.fillStyle = outfit.accentColor;
    ctx.beginPath();
    ctx.moveTo(-8, -4.5);
    ctx.quadraticCurveTo(0, -13, 7.6, -5.5);
    ctx.lineTo(7.2, -3.2);
    ctx.quadraticCurveTo(0, -5.2, -8, -2.5);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-8, -4);
    ctx.lineTo(-15 - cloakBillow * 0.3, -1);
    ctx.lineTo(-12.5 - cloakBillow * 0.2, 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-5, -4.5);
    ctx.lineTo(6.5, 0.2);
    ctx.stroke();
    ctx.fillStyle = '#090D12';
    ctx.beginPath();
    ctx.ellipse(4.1, -1.6, 2.6, 1.9, -0.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (outfit.headgear === 'hat') {
    ctx.fillStyle = '#3B281B';
    ctx.beginPath();
    ctx.ellipse(0, -7, 12.8, 2.5, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-6.5, -7);
    ctx.lineTo(-4.5, -14.8);
    ctx.lineTo(4.5, -14.8);
    ctx.lineTo(6.5, -7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = outfit.accentColor;
    ctx.fillRect(-5.8, -9, 11.6, 2);
  } else if (outfit.headgear === 'tricorn' || outfit.headgear === 'plumed_hat') {
    const hatColor = outfit.cloakColor === '#18181B' || outfit.cloakColor === '#0F172A' ? '#171717' : '#291B12';
    if (outfit.headgear === 'plumed_hat') {
      ctx.fillStyle = outfit.accentColor;
      ctx.beginPath();
      ctx.moveTo(-4, -12);
      ctx.quadraticCurveTo(-18 - cloakBillow * 0.25, -23, -22 - cloakBillow * 0.35, -12);
      ctx.quadraticCurveTo(-13, -10, -4, -9);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = hatColor;
    ctx.beginPath();
    ctx.moveTo(-14.5, -5.5);
    ctx.quadraticCurveTo(-8, -16.5, 0, -16);
    ctx.quadraticCurveTo(9, -15.5, 14.5, -6);
    ctx.quadraticCurveTo(4, -3.8, -14.5, -5.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#EAB308';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-13, -6);
    ctx.quadraticCurveTo(0, -16.5, 13, -6.5);
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(3.2, -10, 1.7, 0, Math.PI * 2);
    ctx.fill();
  } else if (outfit.headgear === 'royal_crown') {
    const crownGrad = ctx.createLinearGradient(-8, -16, 8, -5);
    crownGrad.addColorStop(0, '#FEF08A');
    crownGrad.addColorStop(0.5, '#EAB308');
    crownGrad.addColorStop(1, '#B45309');
    ctx.fillStyle = crownGrad;
    ctx.beginPath();
    ctx.moveTo(-7.5, -6);
    ctx.lineTo(-8.5, -14.5);
    ctx.lineTo(-4, -10.5);
    ctx.lineTo(0, -16.8);
    ctx.lineTo(4, -10.5);
    ctx.lineTo(8.5, -14.5);
    ctx.lineTo(7.5, -6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.arc(0, -9.2, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(-4.5, -8.5, 1.0, 0, Math.PI * 2);
    ctx.arc(4.5, -8.5, 1.0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (hasSafetyGear && outfit.headgear === 'none') {
    ctx.fillStyle = '#EAB308';
    ctx.beginPath();
    ctx.arc(0, -5.5, 8.4, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(5, -7.5, 3, 2.5);
  }

  ctx.restore();

  // Front Arm + Ceremonial Wide Draped Cuff (Reference 2) + Held Item / Weapon
  const fElbowX = shoulderX + Math.sin(frontShoulderAngle) * upperArmLen;
  const fElbowY = shoulderY + Math.cos(frontShoulderAngle) * upperArmLen;
  const fHandX = fElbowX + Math.sin(frontShoulderAngle - frontElbowAngle) * foreArmLen;
  const fHandY = fElbowY + Math.cos(frontShoulderAngle - frontElbowAngle) * foreArmLen;

  const sleeveUpperColor =
    outfit.tunicStyle === 'paladin_capelet'
      ? outfit.cloakColor
      : outfit.tunicStyle === 'court_mage'
      ? '#F8FAFC'
      : outfit.tunicStyle === 'strapped_ranger'
      ? '#4A2318'
      : outfit.tunicStyle === 'teal_dancer'
      ? '#A5F3FC'
      : outfit.tunicColor;
  const sleeveForeColor =
    outfit.tunicStyle === 'court_mage' || outfit.tunicStyle === 'floral_kimono'
      ? '#F8FAFC'
      : outfit.tunicStyle === 'paladin_capelet'
      ? '#E2E8F0'
      : outfit.tunicStyle === 'teal_dancer'
      ? '#67E8F9'
      : outfit.tunicStyle === 'strapped_ranger'
      ? '#E7D8C9'
      : outfit.tunicStyle === 'assassin_cloak'
      ? '#3B2316'
      : isFemale
      ? shadeColor(outfit.tunicColor, 8)
      : outfit.skinTone;

  drawOrganicLimb(
    ctx,
    shoulderX + 1,
    shoulderY + 2,
    fElbowX,
    fElbowY,
    isFemale ? 3.4 : 4.8,
    isFemale ? 2.5 : 3.6,
    sleeveUpperColor,
    undefined,
    isFemale ? 0.14 : 0.26
  );
  drawOrganicLimb(
    ctx,
    fElbowX,
    fElbowY,
    fHandX,
    fHandY,
    outfit.tunicStyle === 'court_mage' || outfit.tunicStyle === 'teal_dancer' ? 4.4 : isFemale ? 2.5 : 3.5,
    isFemale ? 1.9 : 2.5,
    sleeveForeColor,
    undefined,
    isFemale ? 0.12 : 0.22
  );

  // Flowing Ceremonial Bell-Sleeve / Lantern Cuff / Ribbon Drape
  if (
    outfit.tunicStyle === 'explorer' ||
    outfit.tunicStyle === 'merchant' ||
    outfit.tunicStyle === 'ranger' ||
    outfit.tunicStyle === 'floral_kimono' ||
    outfit.tunicStyle === 'court_mage' ||
    outfit.tunicStyle === 'obsidian_robe' ||
    outfit.tunicStyle === 'teal_dancer'
  ) {
    ctx.save();
    const cuffAngle = Math.atan2(fHandY - fElbowY, fHandX - fElbowX);
    ctx.translate((fElbowX + fHandX) * 0.5, (fElbowY + fHandY) * 0.5);
    ctx.rotate(cuffAngle);
    ctx.fillStyle =
      outfit.tunicStyle === 'obsidian_robe'
        ? '#F8FAFC'
        : outfit.tunicStyle === 'floral_kimono'
        ? shadeColor(outfit.accentColor, 18)
        : outfit.tunicStyle === 'teal_dancer'
        ? '#5EEAD4'
        : outfit.tunicStyle === 'court_mage'
        ? outfit.tunicColor
        : isFemale
        ? '#BAE6FD'
        : shadeColor(outfit.cloakColor, -12);
    ctx.beginPath();
    ctx.moveTo(-4, 2);
    ctx.lineTo(5, outfit.tunicStyle === 'obsidian_robe' || outfit.tunicStyle === 'floral_kimono' ? 14 : 11);
    ctx.lineTo(8, 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = outfit.tunicStyle === 'obsidian_robe' ? outfit.accentColor : '#EAB308';
    ctx.lineWidth = 0.85;
    ctx.stroke();
    ctx.restore();
  }

  // Equipped weapon
  if (weapon !== 'none' && !holdingMap && !holdingChest && pose !== 'row') {
    ctx.save();
    ctx.translate(fHandX, fHandY);
    const wAngle = frontShoulderAngle - frontElbowAngle - Math.PI * 0.45;
    ctx.rotate(-wAngle);
    if (weapon === 'dagger') {
      ctx.fillStyle = '#573B26';
      ctx.fillRect(-2, -3, 4, 8);
      ctx.fillStyle = '#CBD5E1';
      ctx.beginPath();
      ctx.moveTo(-2, -3);
      ctx.lineTo(0, -16);
      ctx.lineTo(2, -3);
      ctx.closePath();
      ctx.fill();
    } else if (weapon === 'machete') {
      ctx.fillStyle = '#4A2C18';
      ctx.fillRect(-2, -2, 4, 8);
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.moveTo(-2, -2);
      ctx.lineTo(-2.5, -24);
      ctx.quadraticCurveTo(3.5, -26, 3, -18);
      ctx.lineTo(2, -2);
      ctx.closePath();
      ctx.fill();
    } else if (weapon === 'obsidian_blade') {
      ctx.fillStyle = '#D99B26';
      ctx.fillRect(-3, -3, 6, 3);
      ctx.fillStyle = '#3B281B';
      ctx.fillRect(-1.8, 0, 3.6, 7);
      const obGrad = ctx.createLinearGradient(0, -26, 0, -3);
      obGrad.addColorStop(0, '#A855F7');
      obGrad.addColorStop(0.5, '#1E1B2E');
      obGrad.addColorStop(1, '#312E81');
      ctx.fillStyle = obGrad;
      ctx.beginPath();
      ctx.moveTo(-2.8, -3);
      ctx.lineTo(0, -28);
      ctx.lineTo(2.8, -3);
      ctx.closePath();
      ctx.fill();
    } else if (weapon === 'cutlass') {
      // Curved steel pirate cutlass with brass basket guard
      ctx.strokeStyle = '#EAB308';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(1.5, 2, 4.5, -Math.PI * 0.65, Math.PI * 0.65);
      ctx.stroke();
      ctx.fillStyle = '#3B281B';
      ctx.fillRect(-1.6, -1, 3.2, 6.5);
      const cutGrad = ctx.createLinearGradient(0, -27, 0, -2);
      cutGrad.addColorStop(0, '#F8FAFC');
      cutGrad.addColorStop(0.6, '#CBD5E1');
      cutGrad.addColorStop(1, '#64748B');
      ctx.fillStyle = cutGrad;
      ctx.beginPath();
      ctx.moveTo(-2.2, -2);
      ctx.quadraticCurveTo(-1.5, -15, -0.5, -26);
      ctx.quadraticCurveTo(5.8, -22, 3.2, -11);
      ctx.lineTo(1.8, -2);
      ctx.closePath();
      ctx.fill();
    } else if (weapon === 'harpoon_pike') {
      // Barbed Iron Harpoon Pike with electric cyan tip
      ctx.fillStyle = '#573B26';
      ctx.fillRect(-1.5, -6, 3, 18);
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.lineTo(-5, -22);
      ctx.lineTo(-1.5, -24);
      ctx.lineTo(-1.5, -6);
      ctx.lineTo(1.5, -6);
      ctx.lineTo(1.5, -24);
      ctx.lineTo(5, -22);
      ctx.closePath();
      ctx.fill();
    } else if (weapon === 'storm_trident') {
      // Storm-Forged Golden & Cyan Trident
      ctx.fillStyle = '#B45309';
      ctx.fillRect(-1.6, -8, 3.2, 20);
      ctx.fillStyle = '#67E8F9';
      ctx.beginPath();
      ctx.moveTo(0, -38);
      ctx.lineTo(-2.5, -22);
      ctx.lineTo(2.5, -22);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-6.5, -31);
      ctx.quadraticCurveTo(-7, -20, 0, -19);
      ctx.quadraticCurveTo(7, -20, 6.5, -31);
      ctx.stroke();
    } else if (weapon === 'leviathan_cleaver') {
      // Colossal Golden-Rim Leviathan Anchor Cleaver
      ctx.fillStyle = '#3B281B';
      ctx.fillRect(-2, -4, 4, 12);
      const levGrad = ctx.createLinearGradient(0, -36, 0, -4);
      levGrad.addColorStop(0, '#FEF08A');
      levGrad.addColorStop(0.45, '#F59E0B');
      levGrad.addColorStop(1, '#7C2D12');
      ctx.fillStyle = levGrad;
      ctx.beginPath();
      ctx.moveTo(-2.5, -4);
      ctx.lineTo(-3, -34);
      ctx.quadraticCurveTo(9, -30, 8, -16);
      ctx.lineTo(2.5, -4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Dual-tone luminous crescent slash trail + kinetic hit sparks during attack/stab
  if ((pose === 'attack' || pose === 'stab') && attackProgress > 0.06 && attackProgress < 0.94) {
    ctx.save();
    const intensity = Math.sin(attackProgress * Math.PI);
    ctx.globalAlpha = intensity * 0.92;
    const isObs = weapon === 'obsidian_blade';
    const isStorm = weapon === 'storm_trident' || weapon === 'harpoon_pike';
    const isLev = weapon === 'leviathan_cleaver';
    const outerCol = isStorm ? '#38BDF8' : isObs ? '#C084FC' : isLev ? '#FDE047' : '#F8FAFC';
    const innerCol = isStorm ? '#E0F2FE' : isObs ? '#F3E8FF' : '#FACC15';
    const rad = isStorm || isLev ? 45 : 37;

    // Outer luminous glow arc
    ctx.strokeStyle = outerCol;
    ctx.lineWidth = isStorm || isLev ? 9.5 : 7;
    ctx.lineCap = 'round';
    ctx.globalAlpha = intensity * 0.34;
    ctx.beginPath();
    ctx.arc(shoulderX + 6, shoulderY + 4, rad, -0.95 + attackProgress * 1.5, 0.45 + attackProgress * 1.5);
    ctx.stroke();

    // Crisp primary blade trail
    ctx.globalAlpha = intensity * 0.94;
    ctx.lineWidth = isStorm || isLev ? 5.2 : isObs ? 4.6 : 3.8;
    ctx.beginPath();
    ctx.arc(shoulderX + 6, shoulderY + 4, rad, -0.9 + attackProgress * 1.5, 0.38 + attackProgress * 1.5);
    ctx.stroke();

    ctx.strokeStyle = innerCol;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(shoulderX + 6, shoulderY + 4, rad - 7, -0.78 + attackProgress * 1.5, 0.28 + attackProgress * 1.5);
    ctx.stroke();

    // Tapered impact sparks spraying off arc tip
    const tipAng = 0.35 + attackProgress * 1.5;
    for (let sp = 0; sp < 4; sp++) {
      const sa = tipAng - sp * 0.24;
      const sx = shoulderX + 6 + Math.cos(sa) * (rad + sp * 3);
      const sy = shoulderY + 4 + Math.sin(sa) * (rad + sp * 3);
      ctx.fillStyle = sp % 2 === 0 ? '#FFFFFF' : innerCol;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.4 - sp * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Sculpted hand over weapon grip
  drawSculptedHand(ctx, fHandX, fHandY, frontShoulderAngle - frontElbowAngle - 1.2, outfit.skinTone, hasSafetyGear, 1);

  // Held map during intro cutscene
  if (holdingMap) {
    ctx.save();
    ctx.translate(fHandX + 5, fHandY - 2);
    ctx.rotate(-0.35);
    ctx.fillStyle = '#E9D8B4';
    ctx.strokeStyle = '#8A6B3F';
    ctx.lineWidth = 1.2;
    ctx.fillRect(-8, -6, 16, 12);
    ctx.strokeRect(-8, -6, 16, 12);
    ctx.strokeStyle = '#B91C1C';
    ctx.beginPath();
    ctx.moveTo(-5, 3);
    ctx.quadraticCurveTo(0, -2, 5, -3);
    ctx.stroke();
    ctx.restore();
  }

  // Held treasure chest
  if (holdingChest) {
    drawTreasureChest(ctx, fHandX + 8, fHandY - 2, 0.52);
  }

  ctx.restore();
}

export function drawMaskedStranger(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: 1 | -1,
  time: number,
  offeringMap = true,
  alpha = 1
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  // Towering weathered charcoal-cloaked figure inspired by Reference 3
  ctx.scale(facing * 1.18, 1.18);

  const sway = Math.sin(time * 2.0) * 2.5;

  // Heavy ground cast shadow & drifting ground mist
  const groundSh = ctx.createRadialGradient(-2, 2, 4, -2, 2, 34);
  groundSh.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
  groundSh.addColorStop(0.65, 'rgba(0, 0, 0, 0.25)');
  groundSh.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = groundSh;
  ctx.beginPath();
  ctx.ellipse(-2, 2, 34, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cold silver-slate atmospheric backlight halo behind tall hooded silhouette
  const fogHalo = ctx.createRadialGradient(0, -52, 8, 0, -50, 68);
  fogHalo.addColorStop(0, 'rgba(203, 213, 225, 0.26)');
  fogHalo.addColorStop(0.5, 'rgba(71, 85, 105, 0.14)');
  fogHalo.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = fogHalo;
  ctx.beginPath();
  ctx.arc(0, -50, 68, 0, Math.PI * 2);
  ctx.fill();

  // Broad-shouldered floor-length wool cloak with sculpted drapery silhouette
  const cloakGrad = ctx.createLinearGradient(-26, -70, 26, 4);
  cloakGrad.addColorStop(0, '#3C4047');
  cloakGrad.addColorStop(0.28, '#202328');
  cloakGrad.addColorStop(0.68, '#101216');
  cloakGrad.addColorStop(1, '#040507');
  ctx.fillStyle = cloakGrad;
  ctx.beginPath();
  ctx.moveTo(-17, -64);
  ctx.quadraticCurveTo(-28 - sway, -28, -30 - sway, 2);
  ctx.lineTo(-19 - sway * 0.8, 0);
  ctx.lineTo(-10 - sway * 0.5, 3);
  ctx.lineTo(0, -1);
  ctx.lineTo(10, 3);
  ctx.lineTo(20, 0);
  ctx.lineTo(27, 2);
  ctx.quadraticCurveTo(23, -30, 17, -64);
  ctx.closePath();
  ctx.fill();

  // Deep recessed vertical fabric fold shadows (alternating dark troughs & midtone ridges)
  const folds = [
    [-14, -60, -21 - sway * 0.7, -28, -23 - sway * 0.75, 1],
    [-6, -56, -9 - sway * 0.35, -24, -8 - sway * 0.4, 2],
    [3, -56, 4, -24, 5, 1],
    [11, -58, 15, -26, 17, 1],
  ];
  folds.forEach(([x0, y0, cx, cy, x1, y1], idx) => {
    ctx.strokeStyle = idx % 2 === 0 ? 'rgba(2, 3, 5, 0.85)' : 'rgba(10, 12, 16, 0.72)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.stroke();

    // Cool silver-mist edge catchlight along fold crest
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.24)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x0 + 1.8, y0);
    ctx.quadraticCurveTo(cx + 1.8, cy, x1 + 1.8, y1);
    ctx.stroke();
  });

  // Frayed tattered lower robe edge & subtle woven wool texture flecks (Reference 3)
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.lineWidth = 1.1;
  for (let fr = -26; fr <= 22; fr += 6) {
    ctx.beginPath();
    ctx.moveTo(fr - sway * 0.4, 0);
    ctx.lineTo(fr - 2 - sway * 0.5, 5 + (Math.abs(fr) % 3));
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(203, 213, 225, 0.14)';
  for (let fl = 0; fl < 10; fl++) {
    const fx = -18 + (fl * 7) % 36 - sway * 0.3;
    const fy = -52 + ((fl * 13) % 46);
    ctx.fillRect(fx, fy, 1.4, 2.6);
  }

  // Frayed diagonal front robe lapel sweeping across chest (Reference 3)
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(10, -56);
  ctx.quadraticCurveTo(-2, -32, -16 - sway * 0.4, -2);
  ctx.stroke();

  // Cast shadow beneath draped shoulder mantle onto lower cloak
  ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
  ctx.beginPath();
  ctx.moveTo(-21, -50);
  ctx.quadraticCurveTo(0, -35, 20, -50);
  ctx.lineTo(18, -44);
  ctx.quadraticCurveTo(0, -29, -20, -44);
  ctx.closePath();
  ctx.fill();

  // Heavy Layered Wool Shoulder Mantle / Cowl Collar
  const mantleGrad = ctx.createLinearGradient(-22, -66, 22, -40);
  mantleGrad.addColorStop(0, '#4E535C');
  mantleGrad.addColorStop(0.45, '#262930');
  mantleGrad.addColorStop(1, '#0C0E11');
  ctx.fillStyle = mantleGrad;
  ctx.beginPath();
  ctx.moveTo(-22, -50);
  ctx.quadraticCurveTo(-13, -38, 0, -37);
  ctx.quadraticCurveTo(13, -38, 21, -50);
  ctx.lineTo(15, -65);
  ctx.lineTo(-15, -65);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Deep Pointed Overhanging Cowl Hood casting total pitch darkness inside
  const hoodGrad = ctx.createLinearGradient(-16, -88, 15, -52);
  hoodGrad.addColorStop(0, '#5A606A');
  hoodGrad.addColorStop(0.45, '#252930');
  hoodGrad.addColorStop(1, '#08090C');
  ctx.fillStyle = hoodGrad;
  ctx.beginPath();
  ctx.moveTo(-16, -52);
  ctx.quadraticCurveTo(-20, -76, -3, -88);
  ctx.quadraticCurveTo(14, -84, 16, -60);
  ctx.lineTo(10, -51);
  ctx.closePath();
  ctx.fill();

  // Crisp silver-lit frayed hood peak rim (Reference 3)
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.54)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-13, -72);
  ctx.quadraticCurveTo(-2, -88, 12, -74);
  ctx.stroke();

  // Deep cloth crease folds & weave hatch on outer hood
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.68)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-8, -79);
  ctx.quadraticCurveTo(-12, -66, -11, -55);
  ctx.moveTo(4, -83);
  ctx.quadraticCurveTo(9, -71, 11, -58);
  ctx.stroke();

  // Pitch-Black Recessed Face Void inside hood
  ctx.fillStyle = '#010103';
  ctx.beginPath();
  ctx.ellipse(2.5, -65, 8.8, 11.8, 0.05, 0, Math.PI * 2);
  ctx.fill();

  // Dim half-shrouded carved bone/ivory mask edge & faint ember glint in shadow
  ctx.fillStyle = 'rgba(186, 174, 148, 0.52)';
  ctx.beginPath();
  ctx.moveTo(-0.5, -72);
  ctx.quadraticCurveTo(5.5, -73, 9.2, -66);
  ctx.lineTo(9.4, -60);
  ctx.quadraticCurveTo(6.2, -55, 2.2, -55.5);
  ctx.quadraticCurveTo(-1.8, -60, -0.5, -72);
  ctx.closePath();
  ctx.fill();

  const eyeGlow = ctx.createRadialGradient(5.6, -64.5, 0.4, 5.6, -64.5, 5.5);
  eyeGlow.addColorStop(0, '#FEF08A');
  eyeGlow.addColorStop(0.45, 'rgba(245, 158, 11, 0.68)');
  eyeGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = eyeGlow;
  ctx.beginPath();
  ctx.arc(5.6, -64.5, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FEF9C3';
  ctx.beginPath();
  ctx.ellipse(5.8, -64.5, 1.8, 0.85, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // Articulated Cloaked Forearm & Sculpted Gloved Hand extending crimson-sealed map scroll
  if (offeringMap) {
    const handY = -45 + Math.sin(time * 3) * 1.5;
    drawOrganicLimb(ctx, 5, -51, 15, -47, 4.6, 3.4, '#202329', '#475569');
    drawOrganicLimb(ctx, 15, -47, 24.5, handY, 3.6, 2.7, '#2A2522', '#475569');
    drawSculptedHand(ctx, 25, handY, 0.25, '#24201E', false, 1);

    ctx.save();
    ctx.translate(27.5, handY);
    ctx.rotate(0.38);
    const scrollGrad = ctx.createLinearGradient(-3.5, -10.5, 3.5, 10.5);
    scrollGrad.addColorStop(0, '#F5E6C4');
    scrollGrad.addColorStop(1, '#C4A876');
    ctx.fillStyle = scrollGrad;
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.roundRect(-3.6, -11, 7.2, 22, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#991B1B';
    ctx.fillRect(-4.0, -1.8, 8.0, 3.6);
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(0, 0, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

export function drawSabreTiger(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: 1 | -1,
  time: number,
  isGrowling = false,
  scale = 1
) {
  ctx.save();
  ctx.translate(x, y);
  // True Smilodon sloped-spine predator anatomy anchored on ground (Reference 1)
  const predScale = scale * 1.32;
  ctx.scale(facing * predScale, predScale);

  const cycle = time * (isGrowling ? 4.2 : 14.2);
  const stride = isGrowling ? 0 : Math.sin(cycle);
  const bodyBob = isGrowling ? Math.sin(cycle) * 1.6 : Math.abs(Math.cos(cycle)) * -5.5;

  // Heavy multi-falloff Ground Shadow + animated chase dust puffs
  const shGrad = ctx.createRadialGradient(2, 2, 6, 2, 2, 52);
  shGrad.addColorStop(0, 'rgba(0, 0, 0, 0.54)');
  shGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0.24)');
  shGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(2, 2, 52, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  if (!isGrowling) {
    for (let d = 0; d < 3; d++) {
      const dx = -26 - ((time * 95 + d * 20) % 42);
      const dy = -1 - d * 2.5;
      ctx.fillStyle = `rgba(217, 179, 130, ${0.32 - d * 0.08})`;
      ctx.beginPath();
      ctx.arc(dx, dy, 5.2 - d * 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const furMain = '#C6854B';
  const furHighlight = '#E4B179';
  const furShade = '#844C24';
  const furDark = '#522C13';
  const furBelly = '#F4E6CE';

  // Characteristic Smilodon Short Bobbed Tail curving upward with white tip & dark sub-ring (Reference 1)
  const tailWag = Math.sin(time * 8.5) * 2.8;
  ctx.strokeStyle = furMain;
  ctx.lineWidth = 6.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-27, -30 + bodyBob);
  ctx.quadraticCurveTo(-40, -31 + bodyBob, -43, -40 + tailWag + bodyBob);
  ctx.stroke();
  ctx.fillStyle = '#3B1B0B';
  ctx.beginPath();
  ctx.arc(-42.5, -37 + tailWag * 0.7 + bodyBob, 3.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FAF5EC';
  ctx.beginPath();
  ctx.arc(-43.2, -41 + tailWag + bodyBob, 3.6, 0, Math.PI * 2);
  ctx.fill();

  // Anatomically distinct Hind Leg (compact, shorter, hock-angled) vs Massive Pillar Foreleg
  const rearAngle = isGrowling ? -0.34 : -stride * 0.85;
  const frontAngle = isGrowling ? 0.24 : stride * 0.85;

  const drawHindLeg = (hx: number, hy: number, ang: number, color: string, isNear: boolean) => {
    // Thigh sweeps slightly forward, tibia angles sharply back to hock, short metatarsus to paw
    const kneeX = hx + Math.sin(ang + 0.36) * 12;
    const kneeY = hy + Math.cos(ang + 0.36) * 12;
    const hockX = kneeX + Math.sin(ang - 0.58) * 11;
    const hockY = kneeY + Math.cos(ang - 0.58) * 11;
    const pawX = hockX + Math.sin(ang + 0.08) * 8;
    const pawY = hockY + Math.cos(ang + 0.08) * 8;

    drawOrganicLimb(ctx, hx, hy, kneeX, kneeY, 8.2, 5.4, color, isNear ? furHighlight : shadeColor(color, 14));
    drawOrganicLimb(ctx, kneeX, kneeY, hockX, hockY, 5.2, 3.8, color, isNear ? furHighlight : shadeColor(color, 12));
    drawOrganicLimb(ctx, hockX, hockY, pawX, pawY, 3.7, 3.1, color, isNear ? furHighlight : shadeColor(color, 10));
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(kneeX, kneeY, 5.3, 0, Math.PI * 2);
    ctx.arc(hockX, hockY, 3.8, 0, Math.PI * 2);
    ctx.fill();

    if (isNear) {
      ctx.fillStyle = '#4A240C';
      ctx.beginPath();
      ctx.arc((hx + kneeX) * 0.5, (hy + kneeY) * 0.5, 2.3, 0, Math.PI * 2);
      ctx.arc((kneeX + hockX) * 0.5, (kneeY + hockY) * 0.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = isNear ? furBelly : color;
    ctx.beginPath();
    ctx.ellipse(pawX + 2.8, pawY, 5.8, 3.3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hind paw claws (all 4 paws armed)
    ctx.fillStyle = isNear ? '#FFFDF5' : '#CBD5E1';
    for (let c = 0; c < 3; c++) {
      ctx.beginPath();
      ctx.moveTo(pawX + 6.2 + c * 1.1, pawY - 1.0 + c * 0.6);
      ctx.lineTo(pawX + 10.6 + c * 1.1, pawY + 1.2 + c * 0.6);
      ctx.lineTo(pawX + 5.6 + c * 1.1, pawY + 1.4 + c * 0.6);
      ctx.closePath();
      ctx.fill();
    }
  };

  const drawForeLeg = (sx: number, sy: number, ang: number, color: string, isNear: boolean) => {
    // Heavy muscular Smilodon upper arm + thick straight pillar forearm
    const elbX = sx + Math.sin(ang - 0.14) * 16.5;
    const elbY = sy + Math.cos(ang - 0.14) * 16.5;
    const pawX = elbX + Math.sin(ang + 0.12) * 16;
    const pawY = elbY + Math.cos(ang + 0.12) * 16;

    drawOrganicLimb(ctx, sx, sy, elbX, elbY, 9.0, 6.2, color, isNear ? furHighlight : shadeColor(color, 14));
    drawOrganicLimb(ctx, elbX, elbY, pawX, pawY, 5.8, 4.2, color, isNear ? furHighlight : shadeColor(color, 12));
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(elbX, elbY, 6.0, 0, Math.PI * 2);
    ctx.fill();

    if (isNear) {
      ctx.fillStyle = '#4A240C';
      ctx.beginPath();
      ctx.arc((sx + elbX) * 0.5, (sy + elbY) * 0.5, 2.5, 0, Math.PI * 2);
      ctx.arc((elbX + pawX) * 0.5, (elbY + pawY) * 0.5, 2.0, 0, Math.PI * 2);
      ctx.arc(pawX - 0.5, pawY - 5, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Broad muscular paw + curved ivory claws
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(pawX + 3.6, pawY, 7.0, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();

    if (isNear) {
      ctx.fillStyle = '#FFFDF5';
      for (let c = 0; c < 3; c++) {
        ctx.beginPath();
        ctx.moveTo(pawX + 7.5 + c * 1.4, pawY - 1.2 + c * 0.7);
        ctx.lineTo(pawX + 12.8 + c * 1.4, pawY + 1.4 + c * 0.7);
        ctx.lineTo(pawX + 6.8 + c * 1.4, pawY + 1.6 + c * 0.7);
        ctx.closePath();
        ctx.fill();
      }
    }
  };

  // Far-side shadow limbs
  drawHindLeg(-24, -24 + bodyBob, -rearAngle, furDark, false);
  drawForeLeg(21, -30 + bodyBob, -frontAngle, furDark, false);

  // Lean Angular Smilodon Torso: High sharp shoulder withers -> taut spine -> angular rump + deep chest keel -> tight tucked flank (zero round oval)
  const torsoGrad = ctx.createLinearGradient(0, -50 + bodyBob, 0, -14 + bodyBob);
  torsoGrad.addColorStop(0, furHighlight);
  torsoGrad.addColorStop(0.42, furMain);
  torsoGrad.addColorStop(0.80, furShade);
  torsoGrad.addColorStop(1, furBelly);
  ctx.fillStyle = torsoGrad;
  ctx.beginPath();
  ctx.moveTo(-34, -27 + bodyBob); // angled haunch
  ctx.lineTo(-24, -39 + bodyBob); // angular pelvic hip crest
  ctx.quadraticCurveTo(-8, -40 + bodyBob, 6, -44 + bodyBob); // taut muscular lower back
  ctx.lineTo(22, -49 + bodyBob); // sharp high Smilodon scapula/withers ridge
  ctx.lineTo(35, -43 + bodyBob); // muscular neck-to-shoulder slope
  ctx.lineTo(33, -24 + bodyBob); // deep angular chest prow
  ctx.quadraticCurveTo(23, -17 + bodyBob, 11, -20 + bodyBob); // ribcage keel
  ctx.quadraticCurveTo(-6, -26 + bodyBob, -19, -22 + bodyBob); // tight tucked-in athletic flank/abdomen!
  ctx.lineTo(-30, -18 + bodyBob); // stifle fold
  ctx.closePath();
  ctx.fill();

  // Warm rim highlight along angular dorsal ridge & scapula crest
  ctx.strokeStyle = 'rgba(253, 224, 130, 0.44)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-24, -39 + bodyBob);
  ctx.quadraticCurveTo(-6, -40 + bodyBob, 22, -48 + bodyBob);
  ctx.lineTo(34, -42 + bodyBob);
  ctx.stroke();

  // Lean pale chest/flank fur trim (hugging tucked flank, not a round oval)
  ctx.fillStyle = 'rgba(247, 239, 224, 0.85)';
  ctx.beginPath();
  ctx.moveTo(-20, -21.5 + bodyBob);
  ctx.quadraticCurveTo(-4, -25.5 + bodyBob, 12, -20.5 + bodyBob);
  ctx.lineTo(26, -19.5 + bodyBob);
  ctx.lineTo(14, -24 + bodyBob);
  ctx.quadraticCurveTo(-5, -28 + bodyBob, -20, -23.5 + bodyBob);
  ctx.closePath();
  ctx.fill();

  // Angular shoulder blade muscle definition & rib shadow
  const shoulderMusc = ctx.createLinearGradient(14, -46 + bodyBob, 28, -22 + bodyBob);
  shoulderMusc.addColorStop(0, 'rgba(255, 232, 195, 0.28)');
  shoulderMusc.addColorStop(1, 'rgba(0, 0, 0, 0.14)');
  ctx.fillStyle = shoulderMusc;
  ctx.beginPath();
  ctx.moveTo(13, -44 + bodyBob);
  ctx.lineTo(26, -46 + bodyBob);
  ctx.lineTo(31, -26 + bodyBob);
  ctx.lineTo(17, -23 + bodyBob);
  ctx.closePath();
  ctx.fill();

  // Irregular Angular Dark-Chocolate Leopard Rosettes & Mottled Coat Speckles (Reference 1)
  const rosettes: [number, number, number][] = [
    [-25, -31, 3.6],
    [-16, -34, 3.9],
    [-6, -33, 3.7],
    [4, -38, 4.1],
    [15, -39, 3.8],
    [-20, -25, 3.2],
    [-9, -27, 3.5],
    [2, -28, 3.4],
    [12, -28, 3.3],
    [23, -36, 3.4],
  ];
  rosettes.forEach(([rx, ry, rr], idx) => {
    ctx.fillStyle = '#3D1C08';
    ctx.beginPath();
    ctx.ellipse(rx, ry + bodyBob, rr * 1.15, rr * 0.82, idx % 2 === 0 ? 0.3 : -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9D5B2B';
    ctx.beginPath();
    ctx.arc(rx + (idx % 2 === 0 ? 0.6 : -0.6), ry + bodyBob + 0.3, rr * 0.45, 0, Math.PI * 2);
    ctx.fill();
  });

  // Directional Fur Tuft Strokes along dorsal ridge, shoulder crest, belly fringe & haunches (Reference 1)
  ctx.strokeStyle = 'rgba(255, 240, 212, 0.42)';
  ctx.lineWidth = 1.05;
  ctx.lineCap = 'round';
  for (let f = -22; f <= 26; f += 6) {
    const dorsalY = -40 - Math.max(0, (f + 10) * 0.22) + bodyBob;
    ctx.beginPath();
    ctx.moveTo(f, dorsalY);
    ctx.lineTo(f - 4.5, dorsalY - 2.2);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(82, 44, 19, 0.52)';
  for (let s = -18; s <= 22; s += 7) {
    ctx.beginPath();
    ctx.moveTo(s, -24 + bodyBob);
    ctx.lineTo(s - 4, -20 + bodyBob);
    ctx.stroke();
  }

  // Angular sharp fur-tuft throat/chest ruff (no round ball!)
  ctx.fillStyle = '#F7EFE0';
  ctx.beginPath();
  ctx.moveTo(27, -36 + bodyBob);
  ctx.lineTo(36, -34 + bodyBob);
  ctx.lineTo(35, -24 + bodyBob);
  ctx.lineTo(30, -20 + bodyBob);
  ctx.lineTo(27, -25 + bodyBob);
  ctx.lineTo(24, -22 + bodyBob);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(132, 76, 36, 0.35)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(28, -32 + bodyBob);
  ctx.lineTo(34, -30 + bodyBob);
  ctx.moveTo(27, -27 + bodyBob);
  ctx.lineTo(32, -24 + bodyBob);
  ctx.stroke();

  // Near-side lit limbs (casting subtle drop shadow behind them)
  drawHindLeg(-21, -24 + bodyBob, rearAngle, furMain, true);
  drawForeLeg(24, -30 + bodyBob, frontAngle, furMain, true);

  // Chiseled Angular Smilodon Skull, Flat Predator Brow, Angular Jaw & Sabre Fangs (Reference 1)
  const headX = 39;
  const headY = -42 + bodyBob;
  ctx.save();
  ctx.translate(headX, headY);
  ctx.rotate(isGrowling ? -0.14 : 0.06);

  // Angular muscular neck flow (replaces round cheek balls)
  ctx.fillStyle = furDark;
  ctx.beginPath();
  ctx.moveTo(-16, 12);
  ctx.lineTo(-13, -7);
  ctx.lineTo(-2, -11);
  ctx.lineTo(1, 10);
  ctx.lineTo(-8, 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = furMain;
  ctx.beginPath();
  ctx.moveTo(-14, 10);
  ctx.lineTo(-11, -6);
  ctx.lineTo(0, -10);
  ctx.lineTo(2, 8);
  ctx.lineTo(-7, 13);
  ctx.closePath();
  ctx.fill();

  // Far-side peeking ear silhouette behind skull crown
  ctx.fillStyle = furShade;
  ctx.beginPath();
  ctx.moveTo(-2, -12);
  ctx.lineTo(1, -20);
  ctx.lineTo(5.5, -12.5);
  ctx.closePath();
  ctx.fill();

  // Angular Boxy Feline Cranium & Flat-Bridged Muzzle
  const headGrad = ctx.createLinearGradient(-10, -14, 20, 8);
  headGrad.addColorStop(0, furHighlight);
  headGrad.addColorStop(0.58, furMain);
  headGrad.addColorStop(1, furDark);
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.moveTo(-11, -11); // occiput
  ctx.lineTo(4, -13);   // flat feline forehead
  ctx.lineTo(15, -7);   // straight nasal bridge
  ctx.lineTo(22.5, -1); // squared feline nose/muzzle prow
  ctx.lineTo(21.5, 4);  // boxy upper lip
  ctx.lineTo(4, 6.2);   // cheek zygomatic arch
  ctx.lineTo(-9, 8.5);  // sharp jaw angle
  ctx.lineTo(-13, -2);
  ctx.closePath();
  ctx.fill();

  // Angular Low Back-Set Predator Ear (Reference 1)
  ctx.fillStyle = furDark;
  ctx.beginPath();
  ctx.moveTo(-9, -11);
  ctx.lineTo(-7, -19);
  ctx.lineTo(-1, -13);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#D9A773';
  ctx.beginPath();
  ctx.moveTo(-7.5, -12);
  ctx.lineTo(-6.2, -16.8);
  ctx.lineTo(-2.8, -13);
  ctx.closePath();
  ctx.fill();

  // Battle scar across muzzle bridge
  ctx.strokeStyle = '#7F1D1D';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(2, -8);
  ctx.lineTo(8, -2);
  ctx.stroke();

  // Wide Open Roaring Maw + Tongue + Molars + Gums
  const jawOpen = isGrowling ? 9.5 + Math.sin(time * 20) * 2 : 7;
  ctx.fillStyle = '#4A0C10';
  ctx.beginPath();
  ctx.moveTo(4, 2);
  ctx.lineTo(21, 2);
  ctx.lineTo(17, 4 + jawOpen);
  ctx.lineTo(3, 6 + jawOpen * 0.7);
  ctx.closePath();
  ctx.fill();

  // Snarling pink-crimson tongue inside maw
  ctx.fillStyle = '#BE4B5C';
  ctx.beginPath();
  ctx.ellipse(11.5, 4.2 + jawOpen * 0.45, 5.2, 2.2, 0.15, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#F8FAFC';
  for (let t = 5; t <= 11; t += 3) {
    ctx.beginPath();
    ctx.moveTo(t, 2);
    ctx.lineTo(t + 1.5, 5);
    ctx.lineTo(t + 3, 2);
    ctx.fill();
  }

  // Angular lower jaw + tawny underside + pale chin fur + paired lower canines
  ctx.fillStyle = furMain;
  ctx.beginPath();
  ctx.moveTo(-2, 7.5 + jawOpen * 0.55);
  ctx.lineTo(19, 5.5 + jawOpen);
  ctx.lineTo(15, 10.5 + jawOpen);
  ctx.lineTo(-4, 10.2 + jawOpen * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = furBelly;
  ctx.beginPath();
  ctx.moveTo(1, 5 + jawOpen * 0.55);
  ctx.lineTo(19, 5 + jawOpen);
  ctx.lineTo(15, 9.2 + jawOpen);
  ctx.lineTo(-2, 8.6 + jawOpen * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FFFDF5';
  ctx.beginPath();
  ctx.moveTo(13, 5 + jawOpen * 0.85);
  ctx.lineTo(15, 0 + jawOpen * 0.75);
  ctx.lineTo(17, 5 + jawOpen * 0.9);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(17.2, 5 + jawOpen * 0.88);
  ctx.lineTo(18.8, 0.8 + jawOpen * 0.78);
  ctx.lineTo(20.2, 5.2 + jawOpen * 0.92);
  ctx.closePath();
  ctx.fill();

  // Massive Curved Twin Sabre-Toothed Fangs with subtle shadow edge
  const fangGrad = ctx.createLinearGradient(12, 1, 10, 22);
  fangGrad.addColorStop(0, '#FDE68A');
  fangGrad.addColorStop(0.35, '#FFFDF5');
  fangGrad.addColorStop(1, '#94A3B8');
  ctx.fillStyle = fangGrad;
  ctx.beginPath();
  ctx.moveTo(12, 1.5);
  ctx.quadraticCurveTo(15.5, 14.5, 9.2, 21.5);
  ctx.quadraticCurveTo(8.2, 11.5, 8.8, 1.5);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(17.5, 1.5);
  ctx.quadraticCurveTo(20.2, 12.8, 15.0, 18.8);
  ctx.quadraticCurveTo(14.2, 10.2, 14.5, 1.5);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(11.4, 4);
  ctx.quadraticCurveTo(13, 12, 9.8, 19);
  ctx.stroke();

  // Dark nostrils & whiskers
  ctx.fillStyle = '#1E1410';
  ctx.beginPath();
  ctx.ellipse(20.8, 0.5, 2.2, 1.5, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 248, 232, 0.55)';
  ctx.lineWidth = 0.7;
  for (let w = 0; w < 3; w++) {
    ctx.beginPath();
    ctx.moveTo(12, w * 1.4);
    ctx.lineTo(5 - w * 1.2, 2 + w * 2.2);
    ctx.stroke();
  }

  // Glowing Molten Predator Eye + Furrowed Dark Brow
  const eyeHalo = ctx.createRadialGradient(6, -6, 1, 6, -6, 7);
  eyeHalo.addColorStop(0, 'rgba(250, 204, 21, 0.85)');
  eyeHalo.addColorStop(1, 'rgba(239, 68, 68, 0)');
  ctx.fillStyle = eyeHalo;
  ctx.beginPath();
  ctx.arc(6, -6, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.ellipse(6, -6, 3.4, 2.0, -0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0B0B0B';
  ctx.beginPath();
  ctx.ellipse(6.5, -6, 0.9, 1.8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#241308';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(2, -9.2);
  ctx.lineTo(10, -7.2);
  ctx.stroke();

  ctx.restore();
  ctx.restore();
}

export function drawParrot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: 1 | -1,
  time: number,
  flying = true,
  speaking = false,
  scale = 1
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * scale, scale);

  const bob = flying ? Math.sin(time * 7) * 4 : Math.sin(time * 3) * 1;
  ctx.translate(0, bob);

  // Far Wing Silhouette peeking above shoulder when flapping upward
  const wingAngle = flying ? Math.sin(time * 18) * 0.9 - 0.3 : 0.15;
  if (flying) {
    ctx.save();
    ctx.translate(1, -4);
    ctx.rotate(-wingAngle * 0.85 - 0.35);
    ctx.fillStyle = '#B45309';
    ctx.beginPath();
    ctx.ellipse(-4, -1, 8.5, 3.8, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1E40AF';
    ctx.beginPath();
    ctx.ellipse(-8.5, -0.5, 5.2, 2.2, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Articulated Scaly Avian Legs & 3-Toed Gripping Talons (tucked in flight, perched when landed)
  [-1, 1].forEach((side, idx) => {
    const legRootX = idx === 0 ? -1.5 : 2.2;
    const legRootY = 5.5;
    const footX = flying ? legRootX - 5.5 : legRootX + 1.5;
    const footY = flying ? legRootY + 3.2 : legRootY + 8.5;
    const kneeX = flying ? legRootX - 2.5 : legRootX - 0.5;
    const kneeY = flying ? legRootY + 2.5 : legRootY + 4.5;

    // Feathered thigh puff
    ctx.fillStyle = '#991B1B';
    ctx.beginPath();
    ctx.arc(legRootX, legRootY - 0.5, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Scaly ochre tarsus leg
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.65;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(legRootX, legRootY);
    ctx.lineTo(kneeX, kneeY);
    ctx.lineTo(footX, footY);
    ctx.stroke();

    // Gripping toes & sharp dark talons
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(footX, footY);
    ctx.lineTo(footX + (flying ? -2.2 : 3.2), footY + (flying ? 1.5 : 0.8));
    ctx.moveTo(footX, footY);
    ctx.lineTo(footX + (flying ? -0.5 : 2.5), footY + (flying ? 2.4 : 1.9));
    ctx.moveTo(footX, footY);
    ctx.lineTo(footX - 2.2, footY + (flying ? 1.2 : 1.0));
    ctx.stroke();
    void side;
  });

  // Tail feathers
  ctx.fillStyle = '#1D4ED8';
  ctx.beginPath();
  ctx.moveTo(-6, 4);
  ctx.lineTo(-22, 13);
  ctx.lineTo(-18, 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.moveTo(-6, 2);
  ctx.lineTo(-20, 8);
  ctx.lineTo(-14, 1);
  ctx.closePath();
  ctx.fill();

  // Body
  const bodyGrad = ctx.createRadialGradient(2, -2, 2, 0, 0, 12);
  bodyGrad.addColorStop(0, '#EF4444');
  bodyGrad.addColorStop(1, '#991B1B');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, 9.5, 7, -0.35, 0, Math.PI * 2);
  ctx.fill();

  // Near Wing (layered scalloped feathers flapping when flying)
  ctx.save();
  ctx.translate(-2, -2);
  ctx.rotate(wingAngle);
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.ellipse(-4, 0, 9.5, 4.8, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#10B981';
  ctx.beginPath();
  ctx.ellipse(-7, 1, 7.5, 3.4, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2563EB';
  ctx.beginPath();
  ctx.ellipse(-10, 1.5, 5.5, 2.2, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(-1, -1);
  ctx.lineTo(-9, 1);
  ctx.moveTo(-2, 1.5);
  ctx.lineTo(-11, 3);
  ctx.stroke();
  ctx.restore();

  // Head & Crown Crest Feathers
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.arc(7, -6, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.moveTo(4, -11);
  ctx.lineTo(1, -15);
  ctx.lineTo(6, -12);
  ctx.lineTo(5, -16);
  ctx.lineTo(8, -11.5);
  ctx.closePath();
  ctx.fill();
  // White facial eye patch & eye
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.arc(8.5, -6.5, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(9.2, -6.5, 1.3, 0, Math.PI * 2);
  ctx.fill();

  // Hooked Beak + Cere Nostril (animates when speaking)
  const beakGap = speaking ? Math.abs(Math.sin(time * 18)) * 2.5 : 0;
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.moveTo(12, -7.5);
  ctx.quadraticCurveTo(18, -6, 15.5, -2);
  ctx.lineTo(11.5, -4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#B45309';
  ctx.beginPath();
  ctx.arc(12.6, -6.4, 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.moveTo(11.5, -3.5 + beakGap);
  ctx.lineTo(15, -2.5 + beakGap);
  ctx.lineTo(11.5, -1.5 + beakGap);
  ctx.closePath();
  ctx.fill();

  // Subtle wing-flutter golden dust when flying
  if (flying) {
    ctx.fillStyle = 'rgba(253, 224, 71, 0.55)';
    ctx.beginPath();
    ctx.arc(-14, 2 + Math.sin(time * 12) * 3, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawClimbingInsect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  biting = false,
  facing: 1 | -1 = 1
) {
  ctx.save();
  ctx.translate(x, y);
  // Larger, menacing armored cliff predator arachnid/centipede
  ctx.scale(facing * 1.55, 1.55);

  // Dark contact shadow beneath armored body
  ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 22, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // 8 Complete Articulated Spiked Chitin Legs (both near & far rows reach ground with tarsal claws)
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = -2; i <= 1; i++) {
    const legPhase = Math.sin(time * 18 + i * 1.45) * 4.5;
    const baseX = i * 6.5;

    // Far-side leg (complete femur -> knee -> tibia -> foot claw)
    const fKneeX = baseX - 3 - legPhase * 0.45;
    const fKneeY = -14 - Math.abs(legPhase) * 0.3;
    const fFootX = baseX - 5 - legPhase * 0.75;
    const fFootY = 1;
    ctx.strokeStyle = '#180602';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(baseX - 2, -4);
    ctx.lineTo(fKneeX, fKneeY);
    ctx.lineTo(fFootX, fFootY);
    ctx.lineTo(fFootX - 1.5, fFootY + 1.5);
    ctx.stroke();

    // Near-side leg (femur -> spiked knee -> tibia -> tarsal claw)
    const nKneeX = baseX + legPhase * 0.45;
    const nKneeY = -12 - Math.abs(legPhase) * 0.4;
    const nFootX = baseX + legPhase * 0.8 + 2;
    const nFootY = 2;
    ctx.strokeStyle = '#290C05';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(baseX, -2);
    ctx.lineTo(nKneeX, nKneeY);
    ctx.lineTo(nFootX, nFootY);
    ctx.lineTo(nFootX + 1.8, nFootY + 1.2);
    ctx.stroke();

    ctx.fillStyle = '#7C2D12';
    ctx.beginPath();
    ctx.arc(nKneeX, nKneeY, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pulsing Toxic Venom Sac & Curved Tail Stinger firmly bridged to rear abdomen
  const venomPulse = 1 + Math.sin(time * 6) * 0.14;
  const sacGrad = ctx.createRadialGradient(-15, -6, 1, -15, -5, 7.5 * venomPulse);
  sacGrad.addColorStop(0, '#BEF264');
  sacGrad.addColorStop(0.5, '#65A30D');
  sacGrad.addColorStop(1, '#1A2E05');
  ctx.fillStyle = sacGrad;
  ctx.beginPath();
  ctx.ellipse(-15, -5, 6.8 * venomPulse, 5 * venomPulse, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#142604';
  ctx.beginPath();
  ctx.moveTo(-20, -6.5);
  ctx.quadraticCurveTo(-26, -12, -23, -17);
  ctx.quadraticCurveTo(-21, -11, -18, -5);
  ctx.closePath();
  ctx.fill();

  // Glossy Armored Carapace Segments + Specular Sheen + Jagged Dorsal Spines
  for (let s = -2; s <= 1; s++) {
    const segX = s * 6.2;
    const grad = ctx.createRadialGradient(segX + 1, -7, 1, segX, -4, 7.5);
    grad.addColorStop(0, '#F87171');
    grad.addColorStop(0.45, '#991B1B');
    grad.addColorStop(1, '#1C0A05');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(segX, -4.5, 6.2, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Iridescent specular ridge highlight
    ctx.strokeStyle = 'rgba(254, 215, 170, 0.35)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(segX, -5.5, 3.8, Math.PI * 1.1, Math.PI * 1.85);
    ctx.stroke();

    // Sharp dorsal spine
    ctx.fillStyle = '#0F0704';
    ctx.beginPath();
    ctx.moveTo(segX - 2, -9);
    ctx.lineTo(segX - 4, -14.5);
    ctx.lineTo(segX + 2, -9.5);
    ctx.closePath();
    ctx.fill();
  }

  // Armored Predator Head + Twitching Antennae + 4 Glowing Crimson Eyes
  ctx.fillStyle = '#1E0804';
  ctx.beginPath();
  ctx.ellipse(12, -4.5, 6.5, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Twitching segmented feelers
  const antTwitch = Math.sin(time * 16) * 2.5;
  ctx.strokeStyle = '#7C2D12';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(14, -9);
  ctx.quadraticCurveTo(20, -16 + antTwitch, 25, -13 + antTwitch);
  ctx.moveTo(12, -9.5);
  ctx.quadraticCurveTo(17, -18 - antTwitch, 22, -16 - antTwitch);
  ctx.stroke();

  // Cluster of 4 glowing eyes
  ctx.fillStyle = '#EF4444';
  [
    [14.5, -6.2, 1.5],
    [16.5, -4.5, 1.2],
    [12.5, -6.8, 1.1],
    [14.2, -3.5, 0.9],
  ].forEach(([ex, ey, er]) => {
    ctx.beginPath();
    ctx.arc(ex, ey, er, 0, Math.PI * 2);
    ctx.fill();
  });

  // Massive Curved Serrated Mandibles dripping bright venom
  const snap = biting ? Math.sin(time * 30) * 0.4 + 0.5 : 0.18;
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(17, -5.5);
  ctx.quadraticCurveTo(25, -9 - snap * 6.5, 27, -2 - snap * 3.5);
  ctx.moveTo(17, -2);
  ctx.quadraticCurveTo(25, 1.5 + snap * 6.5, 27, -2 + snap * 3.5);
  ctx.stroke();

  if (biting) {
    ctx.fillStyle = '#A3E635';
    ctx.beginPath();
    ctx.arc(26, -1 + Math.sin(time * 12) * 2, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawPirate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: 1 | -1,
  time: number,
  isCaptain = true,
  pose: 'idle' | 'walk' | 'attack' = 'idle',
  variant?: 'captain' | 'guard' | 'rigger' | 'brute',
  carryingLantern = false,
  kneeling = false
) {
  const role = variant || (isCaptain ? 'captain' : 'rigger');
  const pirateOutfit: OutfitConfig =
    role === 'captain'
      ? {
          gender: 'male',
          tunicStyle: 'captain_coat',
          tunicColor: '#7F1D1D',
          cloakColor: '#18181B',
          accentColor: '#EAB308',
          headgear: 'plumed_hat',
          skinTone: '#C89268',
          hairColor: '#1F1713',
        }
      : role === 'guard'
      ? {
          gender: 'male',
          tunicStyle: 'quartermaster',
          tunicColor: '#1E293B',
          cloakColor: '#0F172A',
          accentColor: '#D97706',
          headgear: 'tricorn',
          skinTone: '#BE8A62',
          hairColor: '#2D2018',
        }
      : role === 'brute'
      ? {
          gender: 'male',
          tunicStyle: 'corsair',
          tunicColor: '#451A03',
          cloakColor: '#1C1917',
          accentColor: '#DC2626',
          headgear: 'eyepatch_bandana',
          skinTone: '#B07B52',
          hairColor: '#1C1917',
        }
      : {
          gender: 'male',
          tunicStyle: 'buccaneer',
          tunicColor: '#334155',
          cloakColor: '#1E293B',
          accentColor: '#B91C1C',
          headgear: 'bandana',
          skinTone: '#BE8A62',
          hairColor: '#2D2018',
        };

  const pScale = role === 'captain' ? 1.18 : role === 'brute' ? 1.14 : role === 'guard' ? 1.02 : 0.96;

  drawHero(ctx, {
    x,
    y: kneeling ? y + 14 : y,
    facing,
    pose: kneeling ? 'inspect' : pose === 'attack' ? 'attack' : pose === 'walk' ? 'walk' : 'idle',
    time,
    outfit: pirateOutfit,
    weapon: 'cutlass',
    scale: pScale,
    attackProgress: pose === 'attack' ? (Math.sin(time * 9) + 1) * 0.5 : 0,
  });

  // Add captain braided beard
  if (role === 'captain') {
    ctx.save();
    ctx.translate(x + facing * 6, (kneeling ? y + 14 : y) - 58);
    ctx.fillStyle = '#1F1713';
    ctx.beginPath();
    ctx.moveTo(-4.5, 0);
    ctx.lineTo(0, 14);
    ctx.lineTo(4.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Swinging brass lantern held forward by patrolling ship guards
  if (carryingLantern) {
    const lx = x + facing * 24;
    const ly = y - 26 + Math.sin(time * 6) * 2.5;
    ctx.save();
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 36);
    glow.addColorStop(0, 'rgba(253, 224, 71, 0.58)');
    glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(lx - 4, ly - 6, 8, 11);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(lx - 2.5, ly - 4, 5, 7);
    ctx.restore();
  }
}

export function drawCaveCreature(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  scale = 1,
  glitching = false,
  reachDir: -1 | 1 = -1
) {
  ctx.save();
  ctx.translate(x, y);
  // Towering Elden-style Skeletal Ribcage & Branched Horn Aberration with massive claws reaching out for the player (Reference 4)
  ctx.scale(scale * 1.15, scale * 1.15);

  const hover = Math.sin(time * 2.3) * 3.0;
  const lunge = Math.sin(time * 3.1) * 5.0;
  const specCol = glitching ? 'rgba(248, 113, 113, 0.52)' : 'rgba(186, 230, 253, 0.36)';

  // Helper to draw a gnarled skeletal claw hand with 5 long curved razor talons rooted cleanly at wrist (0, 0)
  const drawReachingClawHand = (
    hx: number,
    hy: number,
    dir: -1 | 1,
    handScale: number,
    spreadAngle: number
  ) => {
    ctx.save();
    ctx.translate(hx, hy);
    ctx.scale(dir * handScale, handScale);
    ctx.rotate(spreadAngle);

    // Chitinous armored palm + wrist socket anchored directly over forearm wrist
    const palmGrad = ctx.createRadialGradient(7, -1, 2, 5, 0, 14);
    palmGrad.addColorStop(0, '#1E293B');
    palmGrad.addColorStop(0.65, '#0F151D');
    palmGrad.addColorStop(1, '#04070B');
    ctx.fillStyle = palmGrad;
    ctx.beginPath();
    ctx.moveTo(-3, -5);
    ctx.quadraticCurveTo(6, -9, 14, -4);
    ctx.lineTo(15, 5);
    ctx.quadraticCurveTo(5, 9, -3, 5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = specCol;
    ctx.lineWidth = 1.0;
    ctx.stroke();

    // 5 Long Jointed Fingers + Curved Hooked Scythe Talons reaching out toward player
    const fingerSpecs = [
      { y0: -5.5, ang: -0.52, len1: 11, len2: 12, hook: 0.48 },
      { y0: -2.8, ang: -0.24, len1: 13.5, len2: 14.5, hook: 0.42 },
      { y0: 0, ang: 0.02, len1: 15, len2: 16, hook: 0.38 },
      { y0: 2.8, ang: 0.28, len1: 13, len2: 14, hook: 0.35 },
      { y0: 5.5, ang: 0.62, len1: 9.5, len2: 11, hook: 0.32 },
    ];
    fingerSpecs.forEach((f) => {
      const kX = 12 + Math.cos(f.ang) * f.len1;
      const kY = f.y0 + Math.sin(f.ang) * f.len1;
      const cX = kX + Math.cos(f.ang + f.hook * 0.45) * (f.len2 * 0.55);
      const cY = kY + Math.sin(f.ang + f.hook * 0.45) * (f.len2 * 0.55) + 2.5;
      const tipX = kX + Math.cos(f.ang + f.hook) * f.len2;
      const tipY = kY + Math.sin(f.ang + f.hook) * f.len2 + 5.5;

      // Proximal skeletal phalanx
      drawOrganicLimb(ctx, 11, f.y0, kX, kY, 2.3, 1.5, '#111827', '#475569');
      // Knuckle node
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(kX, kY, 1.8, 0, Math.PI * 2);
      ctx.fill();

      // Tapered curved bone-ivory razor claw
      ctx.fillStyle = glitching ? '#FCA5A5' : '#CBD5E1';
      ctx.beginPath();
      ctx.moveTo(kX - 0.8, kY - 1.5);
      ctx.quadraticCurveTo(cX, cY - 1.8, tipX, tipY);
      ctx.quadraticCurveTo(cX - 1.5, cY + 1.4, kX - 0.6, kY + 1.4);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(kX, kY - 1.0);
      ctx.quadraticCurveTo(cX, cY - 1.2, tipX, tipY);
      ctx.stroke();
    });
    ctx.restore();
  };

  // Heavy ground cast shadow beneath tendrils + reaching claw shadow
  const groundSh = ctx.createRadialGradient(reachDir * 14, 2, 10, reachDir * 14, 2, 74);
  groundSh.addColorStop(0, 'rgba(0, 0, 0, 0.76)');
  groundSh.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = groundSh;
  ctx.beginPath();
  ctx.ellipse(reachDir * 14, 2, 74, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Deep cold abyssal fog halo behind colossal silhouette
  const auraGrad = ctx.createRadialGradient(0, -72 + hover, 12, 0, -72 + hover, 124);
  auraGrad.addColorStop(0, glitching ? 'rgba(220, 38, 38, 0.45)' : 'rgba(56, 110, 124, 0.36)');
  auraGrad.addColorStop(0.65, 'rgba(10, 18, 26, 0.32)');
  auraGrad.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = auraGrad;
  ctx.beginPath();
  ctx.arc(0, -72 + hover, 124, 0, Math.PI * 2);
  ctx.fill();

  if (glitching) {
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.78)';
    ctx.lineWidth = 1.8;
    for (let g = 0; g < 3; g++) {
      const gx = Math.sin(time * 24 + g * 2) * 44;
      const gy = -110 + g * 28 + hover;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + 10, gy + 8);
      ctx.lineTo(gx - 6, gy + 16);
      ctx.stroke();
    }
  }

  // Branched Stag-Demon Antler Crown (main curving horns + secondary jagged tines)
  [-1, 1].forEach((side) => {
    ctx.strokeStyle = '#070B10';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(side * 12 + reachDir * 4, -106 + hover);
    ctx.quadraticCurveTo(side * 48 + reachDir * 6, -144 + hover, side * 24 + reachDir * 8, -172 + hover);
    ctx.stroke();
    ctx.strokeStyle = specCol;
    ctx.lineWidth = 2.0;
    ctx.stroke();

    // Branched secondary bone tine
    ctx.strokeStyle = '#090D13';
    ctx.lineWidth = 5.2;
    ctx.beginPath();
    ctx.moveTo(side * 28 + reachDir * 4, -130 + hover);
    ctx.quadraticCurveTo(side * 48 + reachDir * 4, -138 + hover, side * 52 + reachDir * 4, -154 + hover);
    ctx.stroke();
    ctx.strokeStyle = specCol;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  });

  // Far/Opposite-Shoulder Arm visibly rooted to left/opposite deltoid & reaching outward (Reference 4)
  const otherShX = -reachDir * 22;
  const otherShY = -86 + hover;
  const otherElbX = -reachDir * 52;
  const otherElbY = -98 + hover + Math.cos(time * 2.4) * 3;
  const otherHandX = -reachDir * (80 + lunge * 0.45);
  const otherHandY = -72 + hover + Math.cos(time * 2.7) * 5;
  ctx.fillStyle = '#0B1017';
  ctx.beginPath();
  ctx.ellipse(otherShX - reachDir * 3, otherShY, 10, 7.5, reachDir * 0.3, 0, Math.PI * 2);
  ctx.fill();
  drawOrganicLimb(ctx, otherShX, otherShY, otherElbX, otherElbY, 8.2, 5.8, '#0D131C', '#475569');
  drawOrganicLimb(ctx, otherElbX, otherElbY, otherHandX, otherHandY, 6.4, 4.8, '#090D14', '#64748B');
  drawReachingClawHand(otherHandX, otherHandY, -reachDir as -1 | 1, 1.12, 0.16);

  // Back-Layer Dark Ribcage Depth Pass (gives hollow 3D rib cavity!)
  for (let r = 0; r < 7; r++) {
    const ry = -96 + r * 10 + hover;
    const span = 20 + Math.sin((r / 6) * Math.PI) * 28;
    [-1, 1].forEach((side) => {
      ctx.strokeStyle = '#030508';
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(side * 6, ry + 4);
      ctx.quadraticCurveTo(side * (span * 0.8), ry + 10, side * (span - 4), ry - 6);
      ctx.stroke();
    });
  }

  // Central Segmented Obsidian Spine & Swirling Gnarled Lower Root Tendrils
  const spineGrad = ctx.createLinearGradient(-28, -114 + hover, 28, 4);
  spineGrad.addColorStop(0, '#222A35');
  spineGrad.addColorStop(0.55, '#0D1218');
  spineGrad.addColorStop(1, '#030508');
  ctx.fillStyle = spineGrad;
  ctx.beginPath();
  ctx.moveTo(-40, 0);
  ctx.quadraticCurveTo(-28, -54 + hover, -18 + reachDir * 3, -110 + hover);
  ctx.quadraticCurveTo(reachDir * 4, -126 + hover, 18 + reachDir * 3, -110 + hover);
  ctx.quadraticCurveTo(28, -54 + hover, 40, 0);
  ctx.lineTo(15, 0);
  ctx.quadraticCurveTo(7, -34 + hover, 0, -24 + hover);
  ctx.quadraticCurveTo(-7, -34 + hover, -15, 0);
  ctx.closePath();
  ctx.fill();

  // Pulsing Abyssal Core visible inside central ribcage cavity
  const pulse = 1 + Math.sin(time * (glitching ? 14 : 4)) * (glitching ? 0.24 : 0.12);
  const cg = ctx.createRadialGradient(0, -64 + hover, 2, 0, -64 + hover, glitching ? 26 * pulse : 18 * pulse);
  cg.addColorStop(0, glitching ? '#FEF2F2' : '#E0F2FE');
  cg.addColorStop(0.45, glitching ? 'rgba(239, 68, 68, 0.78)' : 'rgba(56, 189, 248, 0.44)');
  cg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.arc(0, -64 + hover, glitching ? 26 * pulse : 18 * pulse, 0, Math.PI * 2);
  ctx.fill();

  // Dense Bristling Front Bone-Rib Spines Wrapping Inward with Wet Rim Speculars (Reference 4)
  for (let r = 0; r < 9; r++) {
    const ry = -99 + r * 8.8 + hover;
    const span = 22 + Math.sin((r / 8) * Math.PI) * 34;
    [-1, 1].forEach((side) => {
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.65)';
      ctx.lineWidth = 6.2;
      ctx.beginPath();
      ctx.moveTo(side * 4, ry + 2.5);
      ctx.quadraticCurveTo(side * (span * 0.72), ry + 9, side * span, ry - 10);
      ctx.stroke();

      ctx.strokeStyle = '#111720';
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(side * 4, ry);
      ctx.quadraticCurveTo(side * (span * 0.72), ry + 6, side * span, ry - 12);
      ctx.stroke();

      ctx.strokeStyle = specCol;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(side * 6, ry - 1.2);
      ctx.quadraticCurveTo(side * (span * 0.7), ry + 4, side * (span - 2), ry - 11.5);
      ctx.stroke();

      // Jagged chitin bone spur & fracture hash on outer ribs (Reference 4)
      if (r % 2 === 1) {
        ctx.fillStyle = '#090D13';
        ctx.beginPath();
        ctx.moveTo(side * (span * 0.65), ry + 2);
        ctx.lineTo(side * (span * 0.78), ry - 5);
        ctx.lineTo(side * (span * 0.72), ry + 5);
        ctx.closePath();
        ctx.fill();
      }
    });
  }

  // Segmented Vertebral Nodes & Bone Fracture Striations down sternum
  for (let v = 0; v < 6; v++) {
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.ellipse(0, -90 + v * 12 + hover, 4.4, 3.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = specCol;
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(-2, -91 + v * 12 + hover);
    ctx.lineTo(2, -91 + v * 12 + hover);
    ctx.stroke();
  }

  // Deep Armored Abyssal Skull, Cheek Spikes & Hollow Glowing Eyes (hunched slightly forward toward player)
  ctx.fillStyle = '#070A0F';
  ctx.beginPath();
  ctx.ellipse(reachDir * 4, -106 + hover, 13.5, 16.5, reachDir * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = specCol;
  ctx.lineWidth = 1.3;
  ctx.stroke();

  const eyeCol = glitching ? '#EF4444' : '#38BDF8';
  [-1, 1].forEach((side) => {
    const ex = reachDir * 5 + side * 5.2;
    const ey = -106 + hover;
    const eg = ctx.createRadialGradient(ex, ey, 0.5, ex, ey, 6.5);
    eg.addColorStop(0, eyeCol);
    eg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.arc(ex, ey, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#E0F2FE';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 2.5, 1.15, side * -0.25, 0, Math.PI * 2);
    ctx.fill();
  });

  // MASSIVE FOREGROUND REACHING CLAW ARM: thrusts far forward toward player with foreshortened chitin palm & 5 hooked scythe talons!
  const nearShX = reachDir * 20;
  const nearShY = -82 + hover;
  const nearElbX = reachDir * 44;
  const nearElbY = -74 + hover + Math.sin(time * 2.4) * 3;
  const nearHandX = reachDir * (82 + lunge);
  const nearHandY = -58 + hover + Math.sin(time * 3.1) * 5;

  // Armored deltoid shoulder plate
  ctx.fillStyle = '#0F151D';
  ctx.beginPath();
  ctx.ellipse(nearShX + reachDir * 4, nearShY, 11, 8, reachDir * -0.35, 0, Math.PI * 2);
  ctx.fill();

  drawOrganicLimb(ctx, nearShX, nearShY, nearElbX, nearElbY, 9.2, 6.6, '#111822', '#475569');
  drawOrganicLimb(ctx, nearElbX, nearElbY, nearHandX, nearHandY, 7.2, 5.4, '#0D131C', '#64748B');
  drawReachingClawHand(nearHandX, nearHandY, reachDir, 1.32, 0.14);

  ctx.restore();
}

export function drawTreasureChest(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
  glow = true,
  openEmpty = false
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (glow || openEmpty) {
    const rad = openEmpty ? 68 : 38;
    const halo = ctx.createRadialGradient(0, -16, 4, 0, -16, rad);
    halo.addColorStop(0, openEmpty ? 'rgba(255, 253, 232, 0.92)' : 'rgba(251, 191, 36, 0.55)');
    halo.addColorStop(0.5, openEmpty ? 'rgba(253, 224, 71, 0.45)' : 'rgba(251, 191, 36, 0.18)');
    halo.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, -16, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Oak chest body with plank grain & lower shadow bevel
  const bodyG = ctx.createLinearGradient(0, -16, 0, 0);
  bodyG.addColorStop(0, '#7C4321');
  bodyG.addColorStop(1, '#43200D');
  ctx.fillStyle = bodyG;
  ctx.fillRect(-18, -16, 36, 16);
  ctx.strokeStyle = 'rgba(20, 10, 4, 0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-18, -10.5);
  ctx.lineTo(18, -10.5);
  ctx.moveTo(-18, -5);
  ctx.lineTo(18, -5);
  ctx.stroke();

  if (openEmpty) {
    // Open dark hollow interior showing nothing inside + radiant upward beam
    ctx.fillStyle = '#140B06';
    ctx.fillRect(-16, -20, 32, 6);
    const beam = ctx.createLinearGradient(0, -18, 0, -78);
    beam.addColorStop(0, 'rgba(255, 252, 220, 0.92)');
    beam.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(-14, -18);
    ctx.lineTo(-34, -78);
    ctx.lineTo(34, -78);
    ctx.lineTo(14, -18);
    ctx.closePath();
    ctx.fill();

    // Tilted open domed lid behind chest
    ctx.save();
    ctx.translate(-18, -18);
    ctx.rotate(-1.05);
    ctx.fillStyle = '#854D27';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(18, -14, 36, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(0, -2, 36, 3);
    ctx.restore();
  } else {
    // Domed closed lid with curved wood grain
    const lidG = ctx.createLinearGradient(0, -28, 0, -16);
    lidG.addColorStop(0, '#9A5A2E');
    lidG.addColorStop(1, '#6B3B1E');
    ctx.fillStyle = lidG;
    ctx.beginPath();
    ctx.moveTo(-18, -16);
    ctx.quadraticCurveTo(0, -30, 18, -16);
    ctx.closePath();
    ctx.fill();
  }

  // Beveled Gold/Brass Straps, Rivets & Ornate Lock Bezel
  const brassG = ctx.createLinearGradient(-18, -22, 18, 0);
  brassG.addColorStop(0, '#FDE047');
  brassG.addColorStop(0.5, '#F59E0B');
  brassG.addColorStop(1, '#B45309');
  ctx.fillStyle = brassG;
  ctx.fillRect(-18, -17, 36, 3);
  ctx.fillRect(-12, openEmpty ? -16 : -23, 3.5, openEmpty ? 16 : 23);
  ctx.fillRect(8.5, openEmpty ? -16 : -23, 3.5, openEmpty ? 16 : 23);
  ctx.fillStyle = '#FEF08A';
  [-15, -10.3, 10.3, 15].forEach((rx) => {
    ctx.beginPath();
    ctx.arc(rx, -15.5, 0.75, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = '#FDE047';
  ctx.fillRect(-3.8, -18, 7.6, 8.5);
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 0.8;
  ctx.strokeRect(-3.8, -18, 7.6, 8.5);
  ctx.fillStyle = '#1E1B18';
  ctx.beginPath();
  ctx.arc(0, -14.2, 1.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawEmptyCanoe(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  scale = 1
) {
  ctx.save();
  const bobY = Math.sin(time * 3.4) * 3.0;
  const tilt = Math.cos(time * 2.8) * 0.03;
  ctx.translate(x, y + bobY);
  ctx.scale(scale, scale);
  ctx.rotate(tilt);

  // Dark carved interior cavity & wooden seat plank
  ctx.fillStyle = '#2A1407';
  ctx.beginPath();
  ctx.moveTo(-54, -3);
  ctx.quadraticCurveTo(0, 4, 58, -6);
  ctx.quadraticCurveTo(0, -10, -54, -3);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#7C431E';
  ctx.fillRect(-16, -5, 28, 5);
  ctx.strokeStyle = '#3D1E0C';
  ctx.lineWidth = 1;
  ctx.strokeRect(-16, -5, 28, 5);

  // Resting wooden paddle inside the canoe
  ctx.save();
  ctx.rotate(-0.08);
  ctx.strokeStyle = '#C48A47';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-26, -2);
  ctx.lineTo(24, -6);
  ctx.stroke();
  ctx.fillStyle = '#925B28';
  ctx.beginPath();
  ctx.ellipse(27, -6, 8, 3.6, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Carved Wooden Canoe Hull
  const hullGrad = ctx.createLinearGradient(0, -8, 0, 16);
  hullGrad.addColorStop(0, '#9A5B2F');
  hullGrad.addColorStop(0.6, '#6B3A1B');
  hullGrad.addColorStop(1, '#3D1E0C');
  ctx.fillStyle = hullGrad;
  ctx.beginPath();
  ctx.moveTo(-58, -4);
  ctx.quadraticCurveTo(-45, 16, 0, 17);
  ctx.quadraticCurveTo(48, 16, 62, -7);
  ctx.quadraticCurveTo(50, 2, 0, 2);
  ctx.quadraticCurveTo(-45, 2, -58, -4);
  ctx.closePath();
  ctx.fill();

  // Gunwale trim
  ctx.strokeStyle = '#C98952';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-58, -4);
  ctx.quadraticCurveTo(0, 3, 62, -7);
  ctx.stroke();

  // Gentle water ripples around hull
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.42)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-64, 13);
  ctx.quadraticCurveTo(0, 18 + Math.sin(time * 4) * 2, 66, 11);
  ctx.stroke();

  ctx.restore();
}

export function drawCanoeWithHero(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  rowingSpeed: number,
  outfit: OutfitConfig,
  hasParrot: boolean
) {
  ctx.save();
  const bobY = Math.sin(time * 3.8) * 3.5;
  const tilt = Math.cos(time * 3.2) * 0.035;
  ctx.translate(x, y + bobY);
  ctx.rotate(tilt);

  // Seated Hero inside canoe
  drawHero(ctx, {
    x: -4,
    y: 4,
    facing: 1,
    pose: 'row',
    time: time * (0.6 + rowingSpeed * 1.1),
    outfit,
    scale: 0.95,
  });

  // Carved Wooden Canoe Hull
  const hullGrad = ctx.createLinearGradient(0, -8, 0, 16);
  hullGrad.addColorStop(0, '#9A5B2F');
  hullGrad.addColorStop(0.6, '#6B3A1B');
  hullGrad.addColorStop(1, '#3D1E0C');
  ctx.fillStyle = hullGrad;
  ctx.beginPath();
  ctx.moveTo(-58, -4);
  ctx.quadraticCurveTo(-45, 16, 0, 17);
  ctx.quadraticCurveTo(48, 16, 62, -7);
  ctx.quadraticCurveTo(50, 2, 0, 2);
  ctx.quadraticCurveTo(-45, 2, -58, -4);
  ctx.closePath();
  ctx.fill();

  // Gunwale trim
  ctx.strokeStyle = '#C98952';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-58, -4);
  ctx.quadraticCurveTo(0, 3, 62, -7);
  ctx.stroke();

  // Animated Wooden Paddle
  const rc = time * (0.6 + rowingSpeed * 1.1) * 4.5;
  const paddleAng = Math.sin(rc) * 0.65;
  const paddleDip = Math.cos(rc) * 7;
  ctx.save();
  ctx.translate(6, -12);
  ctx.rotate(paddleAng + 0.35);
  ctx.strokeStyle = '#C48A47';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(0, 28 + paddleDip * 0.3);
  ctx.stroke();
  ctx.fillStyle = '#925B28';
  ctx.beginPath();
  ctx.ellipse(0, 32 + paddleDip * 0.3, 4.5, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Parrot perched on canoe bow
  if (hasParrot) {
    drawParrot(ctx, 48, -14, 1, time, false, false, 0.88);
  }

  // Water splash droplets & wake ripples when paddling
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-60, 11);
  ctx.quadraticCurveTo(-86, 14 + Math.sin(time * 9) * 3, -112, 12);
  ctx.stroke();

  if (Math.cos(rc) > 0.2) {
    ctx.fillStyle = 'rgba(224, 242, 254, 0.8)';
    for (let i = 0; i < 6; i++) {
      const sx = -8 - i * 6 - Math.sin(time * 12 + i) * 5;
      const sy = 10 - Math.abs(Math.cos(time * 14 + i)) * 10;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

/**
 * High-detail RPG Face Portrait (front / subtle 3/4) inspired by realistic dark-fantasy portraits
 */
export function drawHeroFacePortrait(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  outfit: OutfitConfig,
  time: number,
  mood: 'normal' | 'determined' | 'hurt' = 'normal'
) {
  const isFemale = outfit.gender === 'female';
  const s = radius / 48; // normalized around 96px diameter portrait

  ctx.save();
  ctx.translate(cx, cy);

  // Dark obsidian portrait vignette backdrop
  const bg = ctx.createRadialGradient(0, -radius * 0.12, radius * 0.1, 0, 0, radius);
  bg.addColorStop(0, '#1C252B');
  bg.addColorStop(0.68, '#0D1216');
  bg.addColorStop(1, '#06080A');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  // Clip portrait cleanly inside medallion
  ctx.beginPath();
  ctx.arc(0, 0, radius - 1.5, 0, Math.PI * 2);
  ctx.clip();

  ctx.scale(s, s);

  const irisColor = isFemale
    ? outfit.hairColor.toLowerCase() === '#8a5e3b' || outfit.hairColor.toLowerCase() === '#b45309'
      ? '#4B8BBF'
      : '#B77D39'
    : outfit.hairColor.toLowerCase() === '#0f172a'
    ? '#6FA5C7'
    : '#76A67D';

  const hairStyle = outfit.hairStyle ?? (isFemale ? 'sleek_parted' : 'shaggy_wolf');
  const highlightCol = outfit.hairHighlightColor && outfit.hairHighlightColor.length > 0 ? outfit.hairHighlightColor : null;
  const backHairCol = shadeColor(outfit.hairColor, -22);

  // Back Hair Layer (6 distinct reference hairstyles + two-tone under-dye)
  ctx.fillStyle = backHairCol;
  if (hairStyle === 'curly_puff') {
    [
      [-23, -14, 13],
      [23, -14, 13],
      [-26, 2, 12],
      [26, 2, 12],
      [-18, -28, 13],
      [18, -28, 13],
      [0, -33, 14],
      [-22, 18, 10],
      [22, 18, 10],
    ].forEach(([bx, by, br]) => {
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    });
    if (highlightCol) {
      ctx.fillStyle = shadeColor(highlightCol, -12);
      ctx.beginPath();
      ctx.arc(-22, 16, 8, 0, Math.PI * 2);
      ctx.arc(22, 16, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (hairStyle === 'wavy_mullet') {
    ctx.beginPath();
    ctx.moveTo(-26, -20);
    ctx.quadraticCurveTo(-33, 8, -28, 42);
    ctx.quadraticCurveTo(-18, 32, -16, 46);
    ctx.lineTo(16, 46);
    ctx.quadraticCurveTo(18, 32, 28, 42);
    ctx.quadraticCurveTo(33, 8, 26, -20);
    ctx.quadraticCurveTo(0, -43, -26, -20);
    ctx.closePath();
    ctx.fill();
    if (highlightCol) {
      ctx.fillStyle = highlightCol;
      ctx.beginPath();
      ctx.moveTo(-25, 10);
      ctx.quadraticCurveTo(-29, 30, -24, 43);
      ctx.lineTo(-14, 43);
      ctx.lineTo(-15, 16);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(25, 10);
      ctx.quadraticCurveTo(29, 30, 24, 43);
      ctx.lineTo(14, 43);
      ctx.lineTo(15, 16);
      ctx.closePath();
      ctx.fill();
    }
  } else if (hairStyle === 'two_tone_bob') {
    ctx.beginPath();
    ctx.moveTo(-25, -18);
    ctx.quadraticCurveTo(-32, 8, -33, 24);
    ctx.quadraticCurveTo(-24, 21, -20, 25);
    ctx.lineTo(20, 25);
    ctx.quadraticCurveTo(24, 21, 33, 24);
    ctx.quadraticCurveTo(32, 8, 25, -18);
    ctx.quadraticCurveTo(0, -40, -25, -18);
    ctx.closePath();
    ctx.fill();
    if (highlightCol) {
      // Iconic bright under-dye peeking beneath dark bob
      ctx.fillStyle = highlightCol;
      ctx.beginPath();
      ctx.moveTo(-26, 4);
      ctx.quadraticCurveTo(-29, 22, -19, 28);
      ctx.lineTo(19, 28);
      ctx.quadraticCurveTo(29, 22, 26, 4);
      ctx.closePath();
      ctx.fill();
    }
  } else if (hairStyle === 'side_braid') {
    ctx.beginPath();
    ctx.ellipse(0, -14, 26, 25, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 === 1 && highlightCol ? highlightCol : i % 2 === 0 ? backHairCol : outfit.hairColor;
      ctx.beginPath();
      ctx.ellipse(-20 - i * 1.5, 6 + i * 8, 5.5 - i * 0.4, 5.2, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (hairStyle === 'shaggy_wolf') {
    ctx.beginPath();
    ctx.moveTo(-26, -16);
    ctx.lineTo(-34, 4);
    ctx.lineTo(-27, 10);
    ctx.lineTo(-31, 24);
    ctx.lineTo(-20, 29);
    ctx.lineTo(20, 29);
    ctx.lineTo(31, 24);
    ctx.lineTo(27, 10);
    ctx.lineTo(34, 4);
    ctx.lineTo(26, -16);
    ctx.quadraticCurveTo(0, -42, -26, -16);
    ctx.closePath();
    ctx.fill();
    if (highlightCol) {
      ctx.fillStyle = highlightCol;
      ctx.beginPath();
      ctx.moveTo(-27, 8);
      ctx.lineTo(-32, 24);
      ctx.lineTo(-20, 28);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(27, 8);
      ctx.lineTo(32, 24);
      ctx.lineTo(20, 28);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // sleek_parted
    if (isFemale) {
      ctx.beginPath();
      ctx.moveTo(-28, -16);
      ctx.quadraticCurveTo(-35, 14, -31, 48);
      ctx.lineTo(31, 48);
      ctx.quadraticCurveTo(35, 14, 28, -16);
      ctx.quadraticCurveTo(0, -44, -28, -16);
      ctx.closePath();
      ctx.fill();
      if (highlightCol) {
        ctx.fillStyle = highlightCol;
        ctx.beginPath();
        ctx.moveTo(-26, 8);
        ctx.quadraticCurveTo(-30, 32, -24, 48);
        ctx.lineTo(-14, 48);
        ctx.lineTo(-16, 12);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(26, 8);
        ctx.quadraticCurveTo(30, 32, 24, 48);
        ctx.lineTo(14, 48);
        ctx.lineTo(16, 12);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      ctx.beginPath();
      ctx.ellipse(0, -13, 27, 26, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Anatomically distinct Shoulders, Trapezius & Outfit Collar Contour
  const shoulderTone =
    outfit.tunicStyle === 'paladin_capelet'
      ? outfit.cloakColor
      : outfit.tunicStyle === 'court_mage'
      ? '#1E293B'
      : outfit.tunicStyle === 'strapped_ranger'
      ? '#4A2318'
      : outfit.tunicStyle === 'floral_kimono'
      ? '#F8FAFC'
      : shadeColor(outfit.tunicColor, -10);
  ctx.fillStyle = shoulderTone;
  ctx.beginPath();
  if (isFemale) {
    ctx.moveTo(-32, 50);
    ctx.quadraticCurveTo(-29, 36, -11, 33);
    ctx.lineTo(11, 33);
    ctx.quadraticCurveTo(29, 36, 32, 50);
  } else {
    ctx.moveTo(-43, 50);
    ctx.quadraticCurveTo(-39, 34, -15, 29);
    ctx.lineTo(15, 29);
    ctx.quadraticCurveTo(39, 34, 43, 50);
  }
  ctx.closePath();
  ctx.fill();

  // Reference Outfit Collar Details in Portrait
  if (outfit.tunicStyle === 'paladin_capelet') {
    ctx.strokeStyle = '#EAB308';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-24, 38);
    ctx.quadraticCurveTo(0, 46, 24, 38);
    ctx.stroke();
    ctx.fillStyle = '#EAB308';
    ctx.beginPath();
    ctx.moveTo(0, 34);
    ctx.lineTo(5, 39);
    ctx.lineTo(0, 44);
    ctx.lineTo(-5, 39);
    ctx.closePath();
    ctx.fill();
  } else if (outfit.tunicStyle === 'court_mage') {
    // Ruffled white jabot & diamond gem
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.ellipse(0, 40, 12, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = outfit.accentColor;
    ctx.beginPath();
    ctx.moveTo(0, 36);
    ctx.lineTo(4.5, 42);
    ctx.lineTo(0, 48);
    ctx.lineTo(-4.5, 42);
    ctx.closePath();
    ctx.fill();
  } else if (outfit.tunicStyle === 'floral_kimono' || outfit.tunicStyle === 'obsidian_robe') {
    ctx.strokeStyle = outfit.tunicStyle === 'obsidian_robe' ? outfit.accentColor : '#D99B26';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-14, 33);
    ctx.lineTo(2, 49);
    ctx.moveTo(14, 33);
    ctx.lineTo(-2, 49);
    ctx.stroke();
  } else if (outfit.tunicStyle === 'strapped_ranger' || outfit.tunicStyle === 'assassin_cloak') {
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-20, 35);
    ctx.lineTo(14, 50);
    ctx.moveTo(20, 35);
    ctx.lineTo(-14, 50);
    ctx.stroke();
  } else if (
    outfit.tunicStyle === 'nomad_poncho' ||
    outfit.tunicStyle === 'shadow_mantle' ||
    outfit.tunicStyle === 'teal_dancer' ||
    !isFemale ||
    outfit.tunicStyle === 'ranger' ||
    outfit.tunicStyle === 'explorer'
  ) {
    const scarfCol =
      outfit.tunicStyle === 'nomad_poncho' || outfit.tunicStyle === 'shadow_mantle'
        ? outfit.cloakColor
        : outfit.accentColor;
    const scarfGrad = ctx.createLinearGradient(-22, 26, 22, 48);
    scarfGrad.addColorStop(0, shadeColor(scarfCol, 14));
    scarfGrad.addColorStop(1, shadeColor(scarfCol, -26));
    ctx.fillStyle = scarfGrad;
    ctx.beginPath();
    ctx.ellipse(0, 41, isFemale ? 22 : 27, outfit.tunicStyle === 'nomad_poncho' ? 12.5 : 10.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sculpted Neck & Collarbone Shadow
  const neckGrad = ctx.createLinearGradient(0, 16, 0, 44);
  neckGrad.addColorStop(0, shadeColor(outfit.skinTone, -28));
  neckGrad.addColorStop(0.5, shadeColor(outfit.skinTone, -8));
  neckGrad.addColorStop(1, shadeColor(outfit.skinTone, -20));
  ctx.fillStyle = neckGrad;
  const neckW = isFemale ? 9.8 : 15.2;
  ctx.beginPath();
  ctx.moveTo(-neckW, 14);
  ctx.lineTo(-neckW - (isFemale ? 2.5 : 4.2), 44);
  ctx.lineTo(neckW + (isFemale ? 2.5 : 4.2), 44);
  ctx.lineTo(neckW, 14);
  ctx.closePath();
  ctx.fill();

  // Collarbone & sternocleidomastoid contour
  ctx.strokeStyle = shadeColor(outfit.skinTone, -26);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-neckW - 7, 42);
  ctx.quadraticCurveTo(-5, 44, -1.5, 41.5);
  ctx.moveTo(neckW + 7, 42);
  ctx.quadraticCurveTo(5, 44, 1.5, 41.5);
  ctx.stroke();

  if (isFemale) {
    // Delicate choker necklace
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-11.5, 31);
    ctx.quadraticCurveTo(0, 35, 11.5, 31);
    ctx.stroke();
    ctx.fillStyle = '#EAB308';
    ctx.beginPath();
    ctx.arc(0, 35.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ears + Earrings
  [-1, 1].forEach((side) => {
    const ex = side * (isFemale ? 20.5 : 22.5);
    ctx.fillStyle = shadeColor(outfit.skinTone, -12);
    ctx.beginPath();
    ctx.ellipse(ex, -1, 3.6, 7.2, side * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = shadeColor(outfit.skinTone, -32);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(ex - side * 0.5, -1, 2.2, side > 0 ? -1.4 : 1.7, side > 0 ? 1.4 : 4.5);
    ctx.stroke();

    if (isFemale) {
      // Gold crescent / ruby drop earring
      ctx.strokeStyle = '#EAB308';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(ex + side * 0.5, 8.2, 3.2, 0.3, Math.PI * 1.65);
      ctx.stroke();
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.arc(ex + side * 0.5, 8.8, 1.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (side === -1) {
      // Silver double hoops
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(ex - 0.5, 5.2, 2.1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ex - 0.3, 7.8, 1.7, 0, Math.PI * 2);
      ctx.stroke();
    }
  });

  // Sculpted Face Base
  const faceGrad = ctx.createRadialGradient(0, -8, 4, 0, -2, 30);
  faceGrad.addColorStop(0, shadeColor(outfit.skinTone, 18));
  faceGrad.addColorStop(0.62, outfit.skinTone);
  faceGrad.addColorStop(1, shadeColor(outfit.skinTone, -24));
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  if (isFemale) {
    // Oval / tapered V-chin
    ctx.moveTo(-20, -14);
    ctx.quadraticCurveTo(-21, 5, -13, 18);
    ctx.quadraticCurveTo(-5, 27, 0, 27.5);
    ctx.quadraticCurveTo(5, 27, 13, 18);
    ctx.quadraticCurveTo(21, 5, 20, -14);
    ctx.quadraticCurveTo(18, -33, 0, -33.5);
    ctx.quadraticCurveTo(-18, -33, -20, -14);
  } else {
    // Chiseled angular jaw
    ctx.moveTo(-21.5, -14);
    ctx.lineTo(-20, 7);
    ctx.quadraticCurveTo(-16, 20, -6.5, 27.2);
    ctx.lineTo(6.5, 27.2);
    ctx.quadraticCurveTo(16, 20, 20, 7);
    ctx.lineTo(21.5, -14);
    ctx.quadraticCurveTo(19, -34, 0, -34.5);
    ctx.quadraticCurveTo(-19, -34, -21.5, -14);
  }
  ctx.closePath();
  ctx.fill();

  // Temple & Cheekbone Contour + Blush (female) or Stubble & Scar (male)
  ctx.fillStyle = 'rgba(255, 242, 232, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, -19, 10, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  [-1, 1].forEach((side) => {
    // Cheekbone specular
    ctx.fillStyle = 'rgba(255, 240, 230, 0.2)';
    ctx.beginPath();
    ctx.ellipse(side * 11, 2.5, 5.2, 2.4, side * -0.25, 0, Math.PI * 2);
    ctx.fill();

    if (isFemale) {
      // Warm rosy blush
      const blush = ctx.createRadialGradient(side * 11.5, 5.5, 1, side * 11.5, 5.5, 9.5);
      blush.addColorStop(0, 'rgba(222, 92, 92, 0.38)');
      blush.addColorStop(1, 'rgba(222, 92, 92, 0)');
      ctx.fillStyle = blush;
      ctx.beginPath();
      ctx.arc(side * 11.5, 5.5, 9.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Hollowed cheek shadow
      ctx.fillStyle = 'rgba(28, 18, 14, 0.14)';
      ctx.beginPath();
      ctx.ellipse(side * 14, 9, 4.5, 7, side * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  if (!isFemale) {
    // Male sculpted jaw/chin beard stubble & bridge scar
    const stubble = ctx.createLinearGradient(0, 10, 0, 28);
    stubble.addColorStop(0, 'rgba(25, 18, 14, 0)');
    stubble.addColorStop(0.4, 'rgba(25, 18, 14, 0.22)');
    stubble.addColorStop(1, 'rgba(22, 16, 12, 0.36)');
    ctx.fillStyle = stubble;
    ctx.beginPath();
    ctx.moveTo(-20, 7);
    ctx.quadraticCurveTo(-16, 20, -6.5, 27.2);
    ctx.lineTo(6.5, 27.2);
    ctx.quadraticCurveTo(16, 20, 20, 7);
    ctx.quadraticCurveTo(12, 16, 0, 14);
    ctx.quadraticCurveTo(-12, 16, -20, 7);
    ctx.closePath();
    ctx.fill();

    // Faint nose-bridge / cheek scar
    ctx.strokeStyle = 'rgba(135, 58, 52, 0.55)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-5.5, -1.5);
    ctx.quadraticCurveTo(1.5, 1.8, 12.5, 9.5);
    ctx.stroke();
  }

  // Nose (bridge highlight + side plane shadow + nostrils + tip highlight)
  ctx.fillStyle = 'rgba(25, 16, 12, 0.16)';
  ctx.beginPath();
  ctx.moveTo(-1.5, -6);
  ctx.lineTo(-4.8, 6.2);
  ctx.quadraticCurveTo(0, 9.2, 4.8, 6.2);
  ctx.lineTo(1.5, -6);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 245, 236, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 1.5, 6.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 5.2, 1.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = shadeColor(outfit.skinTone, -42);
  ctx.beginPath();
  ctx.ellipse(-2.6, 6.8, 1.3, 0.75, 0.25, 0, Math.PI * 2);
  ctx.ellipse(2.6, 6.8, 1.3, 0.75, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // Sculpted Lips (Cupid's bow upper lip, crisp parting line, glossy lower lip)
  const mouthY = 14.8;
  const mouthW = isFemale ? 7.8 : 8.8;
  // Upper lip
  ctx.fillStyle = isFemale ? '#9C4246' : shadeColor(outfit.skinTone, -28);
  ctx.beginPath();
  ctx.moveTo(-mouthW, mouthY);
  ctx.quadraticCurveTo(-mouthW * 0.45, mouthY - 2.6, -1.4, mouthY - 1.5);
  ctx.lineTo(0, mouthY - 0.8);
  ctx.lineTo(1.4, mouthY - 1.5);
  ctx.quadraticCurveTo(mouthW * 0.45, mouthY - 2.6, mouthW, mouthY);
  ctx.quadraticCurveTo(0, mouthY + 0.9, -mouthW, mouthY);
  ctx.closePath();
  ctx.fill();

  // Lower lip
  ctx.fillStyle = isFemale ? '#CA6863' : shadeColor(outfit.skinTone, -14);
  ctx.beginPath();
  ctx.moveTo(-mouthW + 1, mouthY + 0.3);
  ctx.quadraticCurveTo(0, mouthY + (isFemale ? 4.4 : 3.6), mouthW - 1, mouthY + 0.3);
  ctx.quadraticCurveTo(0, mouthY + 1.0, -mouthW + 1, mouthY + 0.3);
  ctx.closePath();
  ctx.fill();

  // Lip parting line & glossy shine
  ctx.strokeStyle = 'rgba(30, 12, 12, 0.65)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(-mouthW, mouthY + 0.1);
  ctx.quadraticCurveTo(0, mouthY + 0.9, mouthW, mouthY + 0.1);
  ctx.stroke();

  ctx.fillStyle = isFemale ? 'rgba(255, 240, 242, 0.62)' : 'rgba(255, 240, 235, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, mouthY + 2.0, 2.6, 0.7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Symmetrical Eyes & Eyebrows
  const isBlinking = (time % 3.8) > 3.68;
  [-1, 1].forEach((side) => {
    const ex = side * 9.2;
    const ey = -6.2;

    // Eyeshadow / brow ridge shadow
    ctx.fillStyle = isFemale ? 'rgba(164, 78, 68, 0.3)' : 'rgba(22, 14, 12, 0.25)';
    ctx.beginPath();
    ctx.ellipse(ex, ey - 0.8, 6.2, 3.8, side * -0.06, 0, Math.PI * 2);
    ctx.fill();

    if (isBlinking) {
      ctx.strokeStyle = '#181311';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ex - 4.8, ey);
      ctx.quadraticCurveTo(ex, ey + 1.1, ex + 4.8, ey);
      ctx.stroke();
    } else {
      // Almond Sclera
      ctx.fillStyle = '#F2F5F7';
      ctx.beginPath();
      ctx.moveTo(ex - 4.9, ey + 0.2);
      ctx.quadraticCurveTo(ex, ey - (isFemale ? 3.5 : 2.8), ex + 4.9, ey + 0.2);
      ctx.quadraticCurveTo(ex, ey + (isFemale ? 2.8 : 2.3), ex - 4.9, ey + 0.2);
      ctx.closePath();
      ctx.fill();

      // Iris + Limbal ring + Pupil + Dual Catchlights
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#182228';
      ctx.beginPath();
      ctx.arc(ex, ey, isFemale ? 2.85 : 2.65, 0, Math.PI * 2);
      ctx.fill();
      const ig = ctx.createRadialGradient(ex, ey, 0.6, ex, ey, 2.5);
      ig.addColorStop(0, shadeColor(irisColor, 24));
      ig.addColorStop(0.7, irisColor);
      ig.addColorStop(1, '#121A20');
      ctx.fillStyle = ig;
      ctx.beginPath();
      ctx.arc(ex, ey, isFemale ? 2.45 : 2.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0B0E11';
      ctx.beginPath();
      ctx.arc(ex, ey, 1.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex + 0.9, ey - 0.85, 0.75, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.arc(ex - 0.8, ey + 0.7, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Dark upper lash line (+ subtle winged eyeliner for female)
      ctx.strokeStyle = '#120E0D';
      ctx.lineWidth = isFemale ? 1.65 : 1.45;
      ctx.beginPath();
      ctx.moveTo(ex - 5.0, ey + 0.2);
      ctx.quadraticCurveTo(ex, ey - (isFemale ? 3.5 : 2.8), ex + 5.0, ey + 0.1);
      if (isFemale) {
        ctx.lineTo(ex + side * 6.4, ey - 1.1);
      }
      ctx.stroke();

      // Upper eyelid crease
      ctx.strokeStyle = 'rgba(28, 16, 14, 0.48)';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(ex - 4.2, ey - 2.6);
      ctx.quadraticCurveTo(ex, ey - (isFemale ? 4.8 : 4.0), ex + 4.2, ey - 2.5);
      ctx.stroke();
    }

    // Eyebrows
    const browTilt = mood === 'determined' || mood === 'hurt' ? 1.2 : 0;
    ctx.strokeStyle = shadeColor(outfit.hairColor, -14);
    ctx.lineWidth = isFemale ? 1.85 : 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (isFemale) {
      ctx.moveTo(ex - side * 5.2, ey - 5.2 + browTilt);
      ctx.quadraticCurveTo(ex + side * 0.5, ey - 7.6, ex + side * 5.6, ey - 5.4);
    } else {
      ctx.moveTo(ex - side * 5.4, ey - 4.8 + browTilt);
      ctx.quadraticCurveTo(ex, ey - 6.8, ex + side * 5.8, ey - 5.4);
    }
    ctx.stroke();
  });

  // Hair Crown, Bangs & Two-Tone Face-Framing Strands (6 Reference Styles)
  ctx.fillStyle = outfit.hairColor;
  if (hairStyle === 'curly_puff') {
    [
      [-18, -26, 11],
      [-6, -31, 11.5],
      [7, -30, 11.5],
      [18, -25, 10.5],
      [-22, -14, 8.5],
      [22, -14, 8.5],
    ].forEach(([cxp, cyp, cr]) => {
      ctx.beginPath();
      ctx.arc(cxp, cyp, cr, 0, Math.PI * 2);
      ctx.fill();
    });
    if (highlightCol) {
      ctx.fillStyle = highlightCol;
      ctx.beginPath();
      ctx.arc(-11, -24, 4.8, 0, Math.PI * 2);
      ctx.arc(10, -25, 4.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (hairStyle === 'shaggy_wolf') {
    ctx.beginPath();
    ctx.moveTo(-24, -2);
    ctx.quadraticCurveTo(-26, -37, -1, -40);
    ctx.quadraticCurveTo(25, -38, 24, -2);
    ctx.lineTo(17, -14);
    ctx.lineTo(11, -6);
    ctx.lineTo(3, -15);
    ctx.lineTo(-4, -5);
    ctx.lineTo(-12, -14);
    ctx.lineTo(-18, -7);
    ctx.closePath();
    ctx.fill();
    // Ahoge sprig
    ctx.beginPath();
    ctx.moveTo(-2, -39);
    ctx.quadraticCurveTo(5, -48, 12, -42);
    ctx.quadraticCurveTo(4, -42, 0, -37);
    ctx.fill();
    if (highlightCol) {
      ctx.fillStyle = highlightCol;
      ctx.beginPath();
      ctx.moveTo(-13, -24);
      ctx.lineTo(-18, -6);
      ctx.lineTo(-10, -13);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(13, -24);
      ctx.lineTo(18, -5);
      ctx.lineTo(10, -13);
      ctx.closePath();
      ctx.fill();
    }
  } else if (hairStyle === 'wavy_mullet') {
    ctx.beginPath();
    ctx.moveTo(-24, 4);
    ctx.quadraticCurveTo(-26, -36, 0, -39);
    ctx.quadraticCurveTo(26, -36, 24, 4);
    ctx.quadraticCurveTo(18, -20, 4, -25);
    ctx.lineTo(-4, -25);
    ctx.quadraticCurveTo(-18, -20, -24, 4);
    ctx.closePath();
    ctx.fill();
    // Wavy swept curtain bangs
    ctx.beginPath();
    ctx.moveTo(-3, -29);
    ctx.quadraticCurveTo(-18, -14, -15, 11);
    ctx.quadraticCurveTo(-21, -2, -20, -21);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(3, -29);
    ctx.quadraticCurveTo(19, -14, 15, 11);
    ctx.quadraticCurveTo(21, -2, 20, -21);
    ctx.closePath();
    ctx.fill();
    if (highlightCol) {
      ctx.fillStyle = highlightCol;
      ctx.beginPath();
      ctx.moveTo(-4, -27);
      ctx.quadraticCurveTo(-16, -12, -14, 10);
      ctx.quadraticCurveTo(-18, -3, -14, -22);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(4, -27);
      ctx.quadraticCurveTo(16, -12, 14, 10);
      ctx.quadraticCurveTo(18, -3, 14, -22);
      ctx.closePath();
      ctx.fill();
    }
  } else if (hairStyle === 'two_tone_bob') {
    ctx.beginPath();
    ctx.moveTo(-24, 4);
    ctx.quadraticCurveTo(-26, -36, 0, -38);
    ctx.quadraticCurveTo(26, -36, 24, 4);
    ctx.lineTo(20, -14);
    ctx.quadraticCurveTo(0, -21, -20, -14);
    ctx.closePath();
    ctx.fill();
    if (highlightCol) {
      // Face-framing front dyed streaks (Image 12 style)
      ctx.fillStyle = highlightCol;
      ctx.beginPath();
      ctx.moveTo(-13, -21);
      ctx.quadraticCurveTo(-18, -6, -16, 15);
      ctx.lineTo(-10, 12);
      ctx.quadraticCurveTo(-11, -6, -7, -20);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(13, -21);
      ctx.quadraticCurveTo(18, -6, 16, 15);
      ctx.lineTo(10, 12);
      ctx.quadraticCurveTo(11, -6, 7, -20);
      ctx.closePath();
      ctx.fill();
    }
  } else if (hairStyle === 'side_braid') {
    ctx.beginPath();
    ctx.moveTo(-24, 5);
    ctx.quadraticCurveTo(-26, -35, 0, -38);
    ctx.quadraticCurveTo(26, -35, 24, 5);
    ctx.quadraticCurveTo(18, -19, 0, -24);
    ctx.quadraticCurveTo(-18, -19, -24, 5);
    ctx.closePath();
    ctx.fill();
    if (highlightCol) {
      ctx.fillStyle = highlightCol;
      ctx.beginPath();
      ctx.moveTo(-18, -24);
      ctx.quadraticCurveTo(-20, -6, -17, 14);
      ctx.lineTo(-12, 12);
      ctx.quadraticCurveTo(-14, -6, -12, -23);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // sleek_parted
    ctx.beginPath();
    ctx.moveTo(-24, 6);
    ctx.quadraticCurveTo(-26, -34, 0, -37);
    ctx.quadraticCurveTo(26, -34, 24, 6);
    ctx.quadraticCurveTo(21, -18, 3, -24);
    ctx.lineTo(0, -28);
    ctx.lineTo(-3, -24);
    ctx.quadraticCurveTo(-21, -18, -24, 6);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-4, -27);
    ctx.quadraticCurveTo(-20, -14, -17, 14);
    ctx.quadraticCurveTo(-22, -2, -21, -19);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(4, -27);
    ctx.quadraticCurveTo(21, -12, 18, 12);
    ctx.quadraticCurveTo(22, -4, 21, -20);
    ctx.closePath();
    ctx.fill();

    if (highlightCol) {
      ctx.fillStyle = highlightCol;
      ctx.beginPath();
      ctx.moveTo(-5, -26);
      ctx.quadraticCurveTo(-17, -12, -16, 12);
      ctx.lineTo(-13, 10);
      ctx.quadraticCurveTo(-13, -10, -3, -24);
      ctx.closePath();
      ctx.fill();
    }

    ctx.strokeStyle = shadeColor(outfit.skinTone, 8);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -35);
    ctx.lineTo(0, -26);
    ctx.stroke();
  }

  // Hair shine highlights
  ctx.strokeStyle = highlightCol ? shadeColor(highlightCol, 28) : shadeColor(outfit.hairColor, 28);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-14, -29);
  ctx.quadraticCurveTo(-5, -34, 8, -30);
  ctx.stroke();

  // Headgear Overlay inside Portrait
  if (outfit.headgear === 'hood') {
    ctx.fillStyle = outfit.cloakColor;
    ctx.beginPath();
    ctx.moveTo(-36, 46);
    ctx.quadraticCurveTo(-36, -38, 0, -43);
    ctx.quadraticCurveTo(36, -38, 36, 46);
    ctx.lineTo(24, 46);
    ctx.quadraticCurveTo(25, -28, 0, -30);
    ctx.quadraticCurveTo(-25, -28, -24, 46);
    ctx.closePath();
    ctx.fill();
  } else if (outfit.headgear === 'bandana' || outfit.headgear === 'eyepatch_bandana') {
    ctx.fillStyle = outfit.accentColor;
    ctx.beginPath();
    ctx.moveTo(-23, -22);
    ctx.quadraticCurveTo(0, -36, 23, -22);
    ctx.lineTo(22, -16);
    ctx.quadraticCurveTo(0, -23, -22, -16);
    ctx.closePath();
    ctx.fill();
    if (outfit.headgear === 'eyepatch_bandana') {
      ctx.strokeStyle = '#0B0E11';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-18, -19);
      ctx.lineTo(20, 2);
      ctx.stroke();
      ctx.fillStyle = '#090D12';
      ctx.beginPath();
      ctx.ellipse(9.2, -6.2, 6.2, 4.6, -0.1, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (outfit.headgear === 'hat') {
    ctx.fillStyle = '#3B281B';
    ctx.beginPath();
    ctx.ellipse(0, -25, 34, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-18, -25);
    ctx.lineTo(-14, -44);
    ctx.lineTo(14, -44);
    ctx.lineTo(18, -25);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = outfit.accentColor;
    ctx.fillRect(-16, -29, 32, 4);
  } else if (outfit.headgear === 'ribbon_tophat') {
    // Tilted Court Ribbon Hat (Image 7 top/bottom center)
    ctx.save();
    ctx.translate(6, -32);
    ctx.rotate(0.24);
    ctx.fillStyle = '#18181B';
    ctx.beginPath();
    ctx.ellipse(0, 4, 24, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-13, 3);
    ctx.lineTo(-10, -14);
    ctx.lineTo(10, -14);
    ctx.lineTo(13, 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = outfit.accentColor;
    ctx.fillRect(-11, -1, 22, 4);
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(8, -1, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (outfit.headgear === 'feather_crest') {
    // Mystic Headband + Tall Feathers (#650 / #652)
    ctx.strokeStyle = '#EAB308';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-21, -22);
    ctx.quadraticCurveTo(0, -27, 21, -22);
    ctx.stroke();
    ctx.fillStyle = outfit.accentColor;
    ctx.beginPath();
    ctx.ellipse(-18, -32, 4.5, 14, -0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.ellipse(-12, -31, 3.2, 11, -0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (outfit.headgear === 'leaf_hairpin') {
    // Gilded Botanical Leaf Hairpin (Image 7 left column)
    ctx.save();
    ctx.translate(16, -24);
    ctx.fillStyle = '#EAB308';
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.5, 2.5, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = outfit.accentColor;
    ctx.beginPath();
    ctx.ellipse(-5, -4, 4.5, 2.2, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (outfit.headgear === 'tricorn' || outfit.headgear === 'plumed_hat') {
    if (outfit.headgear === 'plumed_hat') {
      ctx.fillStyle = outfit.accentColor;
      ctx.beginPath();
      ctx.ellipse(-20, -36, 18, 6.5, -0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#171717';
    ctx.beginPath();
    ctx.moveTo(-36, -20);
    ctx.quadraticCurveTo(-20, -45, 0, -43);
    ctx.quadraticCurveTo(20, -45, 36, -20);
    ctx.quadraticCurveTo(0, -27, -36, -20);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#EAB308';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-33, -21);
    ctx.quadraticCurveTo(0, -43, 33, -21);
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(0, -31, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (outfit.headgear === 'royal_crown') {
    const crownGrad = ctx.createLinearGradient(-26, -45, 26, -20);
    crownGrad.addColorStop(0, '#FEF08A');
    crownGrad.addColorStop(0.5, '#EAB308');
    crownGrad.addColorStop(1, '#B45309');
    ctx.fillStyle = crownGrad;
    ctx.beginPath();
    ctx.moveTo(-22, -21);
    ctx.lineTo(-26, -43);
    ctx.lineTo(-11, -33);
    ctx.lineTo(0, -47);
    ctx.lineTo(11, -33);
    ctx.lineTo(26, -43);
    ctx.lineTo(22, -21);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.arc(0, -29, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(-13, -27, 2.3, 0, Math.PI * 2);
    ctx.arc(13, -27, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // Gold filigree portrait border ring
  ctx.save();
  ctx.strokeStyle = '#D99B26';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 1.2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawKraken(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  scale = 1,
  enraged = false,
  hurtFlash = false,
  facing: 1 | -1 = 1
) {
  ctx.save();
  ctx.translate(x, y + Math.sin(time * 2.1) * 7);
  ctx.scale(facing * scale, scale);

  // Abyssal Olive-Slate Cephalopod Kraken faithful to Reference 5 (Horizontal Bulbous Mantle + Tapered Whip Tentacles + 3D Concave Cups)
  const aura = ctx.createRadialGradient(0, -60, 20, 0, -60, 225);
  aura.addColorStop(0, enraged ? 'rgba(185, 28, 28, 0.48)' : 'rgba(20, 82, 92, 0.44)');
  aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, -60, 225, 0, Math.PI * 2);
  ctx.fill();

  // Churning sea whirlpool foam rings at waterline
  ctx.strokeStyle = enraged ? 'rgba(248, 113, 113, 0.45)' : 'rgba(186, 230, 226, 0.4)';
  ctx.lineWidth = 2.6;
  for (let r = 0; r < 2; r++) {
    ctx.beginPath();
    ctx.ellipse(0, 22, 112 + r * 40 + Math.sin(time * 3 + r) * 8, 14 + r * 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tentMain = hurtFlash ? '#FCA5A5' : enraged ? '#621919' : '#4C604F';
  const tentRim = hurtFlash ? '#FECACA' : enraged ? '#F87171' : '#94AD8D';
  const tentShade = hurtFlash ? '#B91C1C' : enraged ? '#280808' : '#1A241C';
  const cupRim = hurtFlash ? '#FEE2E2' : enraged ? '#F87171' : '#9EB396';
  const cupPit = hurtFlash ? '#7F1D1D' : enraged ? '#3B0707' : '#0B110C';

  // Far/Lower Submerged Arms (tapered wide-base to slender coiled tips)
  const backTentacles: { x0: number; y0: number; cx: number; cy: number; x1: number; y1: number; bR: number; tR: number; side: -1 | 1 }[] = [
    { x0: -26, y0: 4, cx: -66 + Math.sin(time * 2.1) * 18, cy: 36, x1: -118 + Math.sin(time * 2.3) * 24, y1: 16, bR: 17, tR: 2.2, side: 1 },
    { x0: 26, y0: 6, cx: 88 + Math.cos(time * 2.2) * 18, cy: 32, x1: 138 + Math.cos(time * 2.4) * 22, y1: -12, bR: 16, tR: 2.2, side: -1 },
    { x0: -4, y0: 10, cx: -24 + Math.sin(time * 2.5) * 14, cy: 52, x1: 16 + Math.cos(time * 2.5) * 16, y1: 68, bR: 15, tR: 2.0, side: 1 },
  ];
  backTentacles.forEach((bt) => {
    drawTaperedTentacle(ctx, {
      x0: bt.x0,
      y0: bt.y0,
      cx: bt.cx,
      cy: bt.cy,
      x1: bt.x1,
      y1: bt.y1,
      baseRadius: bt.bR,
      tipRadius: bt.tR,
      mainColor: shadeColor(tentMain, -16),
      shadeColorVal: tentShade,
      highlightColor: shadeColor(tentRim, -14),
      cupRimColor: shadeColor(cupRim, -16),
      cupPitColor: cupPit,
      cupCount: 8,
      cupSide: bt.side,
      cupScale: 0.9,
      taperPower: 0.78,
    });
  });

  // Solid Opaque Central Cephalopod Body / Muscular Trunk & Webbed Tentacle Skirt (eliminates see-through torso gaps)
  const bodyGrad = ctx.createRadialGradient(-16, -24, 8, -8, -4, 72);
  if (hurtFlash) {
    bodyGrad.addColorStop(0, '#FECACA');
    bodyGrad.addColorStop(0.55, '#EF4444');
    bodyGrad.addColorStop(1, '#7F1D1D');
  } else if (enraged) {
    bodyGrad.addColorStop(0, '#8A2020');
    bodyGrad.addColorStop(0.5, '#4A0D0D');
    bodyGrad.addColorStop(1, '#1A0505');
  } else {
    bodyGrad.addColorStop(0, '#62765F');
    bodyGrad.addColorStop(0.45, '#384839');
    bodyGrad.addColorStop(0.82, '#1D271E');
    bodyGrad.addColorStop(1, '#0F1510');
  }
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-46, -42);
  ctx.bezierCurveTo(-56, -18, -58, 10, -54, 32);
  ctx.quadraticCurveTo(-8, 42, 46, 30);
  ctx.bezierCurveTo(48, 6, 40, -24, 24, -48);
  ctx.quadraticCurveTo(-12, -56, -46, -42);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = enraged ? 'rgba(248, 113, 113, 0.34)' : 'rgba(148, 173, 141, 0.32)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Solid Muscular Body Ridges & Fold Shading on Torso Trunk
  ctx.fillStyle = tentShade;
  [-24, -6, 14].forEach((rx, rIdx) => {
    ctx.beginPath();
    ctx.ellipse(rx, 4 + rIdx * 2, 11, 22, rIdx * 0.14 - 0.14, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.strokeStyle = tentRim;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-34, -28);
  ctx.quadraticCurveTo(-24, -4, -26, 22);
  ctx.moveTo(-10, -32);
  ctx.quadraticCurveTo(-4, -2, -6, 24);
  ctx.moveTo(14, -30);
  ctx.quadraticCurveTo(22, -2, 20, 22);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // 5 Giant Sweeping Primary Tentacles — VERY WIDE muscular roots (~21–26px) tapering smoothly to slender coiled tips (~2.2–3px) with 3D concave suction cups (Reference 5)
  const primarySpecs = [
    {
      x0: -24,
      y0: -14,
      cx: -68 + Math.sin(time * 2.6) * 22,
      cy: -108,
      x1: -12 + Math.sin(time * 2.8) * 28,
      y1: -194 + Math.cos(time * 2.4) * 12,
      bR: 23,
      tR: 2.6,
      cupSide: -1 as const,
      cups: 12,
    },
    {
      x0: -42,
      y0: -4,
      cx: -136 + Math.sin(time * 2.2 + 1) * 24,
      cy: -58,
      x1: -186 + Math.cos(time * 2.1) * 26,
      y1: -148 + Math.sin(time * 2.3) * 16,
      bR: 25,
      tR: 2.8,
      cupSide: -1 as const,
      cups: 12,
    },
    {
      x0: -38,
      y0: 12,
      cx: -112 + Math.cos(time * 2.4) * 20,
      cy: 42,
      x1: -196 + Math.sin(time * 2.2) * 24,
      y1: 24 + Math.cos(time * 2.5) * 14,
      bR: 22,
      tR: 2.5,
      cupSide: 1 as const,
      cups: 11,
    },
    {
      x0: 28,
      y0: -4,
      cx: 124 + Math.sin(time * 2.3 + 2) * 22,
      cy: -24,
      x1: 184 + Math.cos(time * 2.5) * 24,
      y1: 38 + Math.sin(time * 2.7) * 18,
      bR: 24,
      tR: 2.6,
      cupSide: 1 as const,
      cups: 12,
    },
    {
      x0: 18,
      y0: 10,
      cx: 94 + Math.cos(time * 2.6) * 20,
      cy: 56,
      x1: 152 + Math.sin(time * 2.4) * 22,
      y1: 82 + Math.cos(time * 2.2) * 14,
      bR: 20,
      tR: 2.2,
      cupSide: 1 as const,
      cups: 10,
    },
  ];
  primarySpecs.forEach((sp) => {
    drawTaperedTentacle(ctx, {
      x0: sp.x0,
      y0: sp.y0,
      cx: sp.cx,
      cy: sp.cy,
      x1: sp.x1,
      y1: sp.y1,
      baseRadius: sp.bR,
      tipRadius: sp.tR,
      mainColor: tentMain,
      shadeColorVal: tentShade,
      highlightColor: tentRim,
      cupRimColor: cupRim,
      cupPitColor: cupPit,
      cupCount: sp.cups,
      cupSide: sp.cupSide,
      cupScale: 1.05,
      taperPower: 0.74,
    });
  });

  // Solid Opaque Muscular Neck Collar Dome supporting the bulbous head (no background bleed-through)
  const collarGrad = ctx.createLinearGradient(-44, -52, 26, -16);
  if (hurtFlash) {
    collarGrad.addColorStop(0, '#FCA5A5');
    collarGrad.addColorStop(1, '#991B1B');
  } else if (enraged) {
    collarGrad.addColorStop(0, '#4E0D0D');
    collarGrad.addColorStop(1, '#190505');
  } else {
    collarGrad.addColorStop(0, '#2F3D30');
    collarGrad.addColorStop(0.55, '#19221A');
    collarGrad.addColorStop(1, '#0C120D');
  }
  ctx.fillStyle = collarGrad;
  ctx.beginPath();
  ctx.ellipse(-8, -32, 46, 22, -0.08, 0, Math.PI * 2);
  ctx.fill();

  // REFERENCE 5 CEPHALOPOD HEAD: Horizontal Bulbous Warty Mantle extending backward + sculpted facial ridge & snout
  const mantleGrad = ctx.createRadialGradient(-44, -96, 10, -24, -78, 86);
  if (hurtFlash) {
    mantleGrad.addColorStop(0, '#FECACA');
    mantleGrad.addColorStop(1, '#991B1B');
  } else if (enraged) {
    mantleGrad.addColorStop(0, '#A62121');
    mantleGrad.addColorStop(0.52, '#4E0D0D');
    mantleGrad.addColorStop(1, '#120506');
  } else {
    mantleGrad.addColorStop(0, '#8FA385');
    mantleGrad.addColorStop(0.45, '#465845');
    mantleGrad.addColorStop(0.84, '#243125');
    mantleGrad.addColorStop(1, '#111812');
  }

  ctx.fillStyle = mantleGrad;
  ctx.beginPath();
  ctx.moveTo(-30, -32); // lower neck collar
  ctx.bezierCurveTo(-56, -38, -74, -58, -72, -88); // back-bottom lobe
  ctx.bezierCurveTo(-70, -118, -42, -130, -10, -120); // bulbous horizontal dorsal crown
  ctx.quadraticCurveTo(10, -112, 18, -94); // heavy protruding brow ridge
  ctx.quadraticCurveTo(32, -92, 42, -78); // upper facial snout
  ctx.quadraticCurveTo(36, -60, 14, -54); // beak underside cheek
  ctx.quadraticCurveTo(-4, -36, -30, -32); // throat ridge back to collar
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = enraged ? 'rgba(248, 113, 113, 0.45)' : 'rgba(182, 212, 174, 0.42)';
  ctx.lineWidth = 1.9;
  ctx.stroke();

  // Horizontal muscular crease separating bulbous dorsal mantle from lower cheek/siphon area
  ctx.strokeStyle = 'rgba(8, 15, 11, 0.62)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-64, -76);
  ctx.quadraticCurveTo(-36, -68, -14, -64);
  ctx.stroke();

  // Siphon & Recessed Gill/Pore Pits along lower flank of mantle (signature Reference 5 detail!)
  const pores: [number, number, number][] = [
    [-56, -64, 4.4],
    [-43, -61, 5.2],
    [-29, -57, 3.8],
    [-48, -50, 3.0],
  ];
  pores.forEach(([px, py, pr]) => {
    ctx.fillStyle = tentRim;
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.ellipse(px, py, pr * 1.35, pr * 1.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#070C09';
    ctx.beginPath();
    ctx.ellipse(px, py + 0.5, pr * 0.78, pr * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // Warty Tubercles & Mottled Cephalopod Skin Speckles across horizontal mantle dome (Reference 5)
  [
    [-54, -104, 5.5],
    [-34, -114, 6.2],
    [-16, -108, 4.8],
    [-44, -88, 5.0],
    [-24, -88, 4.2],
    [-60, -82, 4.4],
    [2, -98, 3.6],
    [-46, -98, 2.8],
    [-28, -102, 2.6],
    [-10, -96, 2.4],
  ].forEach(([bx, by, br], idx) => {
    ctx.fillStyle = enraged ? 'rgba(251, 146, 60, 0.38)' : 'rgba(198, 224, 186, 0.36)';
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(8, 14, 10, 0.52)';
    ctx.beginPath();
    ctx.arc(bx + 1.0, by + 1.4, br * 0.55, 0, Math.PI * 2);
    ctx.fill();
    if (idx % 2 === 0) {
      ctx.fillStyle = 'rgba(236, 253, 245, 0.25)';
      ctx.beginPath();
      ctx.arc(bx - br * 0.3, by - br * 0.3, br * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Wet glistening skin specular sheen along mantle dome crest
  ctx.strokeStyle = enraged ? 'rgba(254, 202, 202, 0.35)' : 'rgba(220, 252, 231, 0.38)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-58, -108);
  ctx.quadraticCurveTo(-30, -124, 4, -110);
  ctx.stroke();

  // Far-side peeking brow & eye rim tucked on far edge of face
  ctx.fillStyle = '#18221A';
  ctx.beginPath();
  ctx.ellipse(22, -88, 6.5, 4.0, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = enraged ? '#EF4444' : '#CA9A2E';
  ctx.beginPath();
  ctx.ellipse(23, -86, 3.6, 2.2, 0.15, 0, Math.PI * 2);
  ctx.fill();

  // Dominant Fierce Hooded Cephalopod Eye + Heavy Furrowed Brow Crest (Reference 5)
  const ex = -2;
  const ey = -78;
  ctx.fillStyle = 'rgba(6, 10, 8, 0.78)';
  ctx.beginPath();
  ctx.ellipse(ex, ey, 14, 9.5, -0.14, 0, Math.PI * 2);
  ctx.fill();

  const eg = ctx.createRadialGradient(ex, ey, 2, ex, ey, 19);
  eg.addColorStop(0, enraged ? 'rgba(239, 68, 68, 0.92)' : 'rgba(234, 179, 8, 0.65)');
  eg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = eg;
  ctx.beginPath();
  ctx.arc(ex, ey, 19, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = enraged ? '#EF4444' : '#D4A738';
  ctx.beginPath();
  ctx.ellipse(ex + 1, ey + 0.5, 8.8, 5.4, -0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#070A0B';
  ctx.beginPath();
  ctx.ellipse(ex + 1.5, ey + 0.5, 4.8, 1.9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FEF9C3';
  ctx.beginPath();
  ctx.arc(ex - 1.5, ey - 1.2, 1.4, 0, Math.PI * 2);
  ctx.fill();

  // Heavy knotted overhanging brow ridge over eye
  ctx.strokeStyle = '#111813';
  ctx.lineWidth = 5.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ex - 13, ey - 5);
  ctx.quadraticCurveTo(ex + 1, ey - 11, ex + 14, ey - 4);
  ctx.stroke();
  ctx.strokeStyle = tentRim;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(ex - 11, ey - 7);
  ctx.quadraticCurveTo(ex + 1, ey - 12.5, ex + 12, ey - 6);
  ctx.stroke();

  // Dark Mouth Cavity & Hooked Chitinous Kraken Beak tucked beneath oral arms
  ctx.fillStyle = '#060907';
  ctx.beginPath();
  ctx.ellipse(26, -66, 10, 7.5, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1E1B18';
  ctx.beginPath();
  ctx.moveTo(24, -71);
  ctx.quadraticCurveTo(35, -69, 32, -62);
  ctx.lineTo(25, -65);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  // Forward-Sweeping Cluster of 5 Tapered Oral Feeding Tentacles curling upward & downward from the snout (Reference 5!)
  const oralArms = [
    { x0: 14, y0: -70, cx: 58, cy: -66 + Math.sin(time * 4.2) * 8, x1: 88, y1: -116 + Math.cos(time * 4.2) * 10, bR: 7.5, tR: 1.3, side: 1 as const },
    { x0: 18, y0: -66, cx: 74, cy: -74 + Math.cos(time * 4.6) * 7, x1: 112, y1: -102 + Math.sin(time * 4.5) * 9, bR: 8.8, tR: 1.5, side: 1 as const },
    { x0: 20, y0: -60, cx: 66, cy: -52 + Math.sin(time * 4.0) * 6, x1: 98, y1: -70 + Math.cos(time * 3.8) * 8, bR: 7.8, tR: 1.4, side: -1 as const },
    { x0: 12, y0: -56, cx: 52, cy: -42 + Math.cos(time * 4.4) * 7, x1: 82, y1: -48 + Math.sin(time * 4.1) * 7, bR: 8.5, tR: 1.5, side: -1 as const },
    { x0: 4, y0: -52, cx: 36, cy: -34 + Math.sin(time * 3.9) * 6, x1: 62, y1: -30 + Math.cos(time * 3.7) * 6, bR: 7.2, tR: 1.3, side: -1 as const },
  ];
  oralArms.forEach((oa) => {
    drawTaperedTentacle(ctx, {
      x0: oa.x0,
      y0: oa.y0,
      cx: oa.cx,
      cy: oa.cy,
      x1: oa.x1,
      y1: oa.y1,
      baseRadius: oa.bR,
      tipRadius: oa.tR,
      mainColor: tentMain,
      shadeColorVal: tentShade,
      highlightColor: tentRim,
      cupRimColor: cupRim,
      cupPitColor: cupPit,
      cupCount: 6,
      cupSide: oa.side,
      cupScale: 0.72,
      taperPower: 0.82,
      showWrinkles: false,
    });
  });

  if (enraged) {
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.75)';
    ctx.lineWidth = 2;
    const lx = Math.sin(time * 19) * 32;
    ctx.beginPath();
    ctx.moveTo(lx, -162);
    ctx.lineTo(lx + 12, -140);
    ctx.lineTo(lx - 8, -124);
    ctx.stroke();
  }

  ctx.restore();
}

