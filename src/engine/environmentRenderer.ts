import type { CliffSpinDisc, ClimbingBoulderWall, LowArch, Platform, SwingBar } from './levelData';

function shadeColorHex(hex: string, percent: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 0xff) + Math.round(2.55 * percent)));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + Math.round(2.55 * percent)));
  const b = Math.min(255, Math.max(0, (num & 0xff) + Math.round(2.55 * percent)));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export function drawJungleRuinsBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  camX: number,
  time: number
) {
  // Sunlit Emerald Misty Jungle Canopy (inspired by Reference 7)
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#D4E9B8');
  sky.addColorStop(0.28, '#538642');
  sky.addColorStop(0.68, '#1B4323');
  sky.addColorStop(1, '#0A2216');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Warm morning sun glow filtering through bright lime canopy fog
  const sunGlow = ctx.createRadialGradient(w * 0.35, h * 0.14, 18, w * 0.35, h * 0.14, 410);
  sunGlow.addColorStop(0, 'rgba(254, 249, 195, 0.52)');
  sunGlow.addColorStop(0.5, 'rgba(190, 242, 100, 0.16)');
  sunGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, w, h);

  // Volumetric sunbeams slicing through canopy
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const raw = (i * 320 - camX * 0.06) % (w + 480);
    const bx = (raw < -180 ? raw + w + 480 : raw) - 60;
    const beamGrad = ctx.createLinearGradient(bx, 0, bx + 170, h * 0.88);
    beamGrad.addColorStop(0, 'rgba(253, 230, 138, 0.13)');
    beamGrad.addColorStop(0.7, 'rgba(167, 243, 208, 0.04)');
    beamGrad.addColorStop(1, 'rgba(253, 230, 138, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(bx, 0);
    ctx.lineTo(bx + 95, 0);
    ctx.lineTo(bx + 290, h);
    ctx.lineTo(bx + 95, h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Far terraced stone aqueduct arches with block seams & hanging moss (Reference 7)
  for (let i = -1; i < 6; i++) {
    const ax = i * 480 - (((camX * 0.06) % 480 + 480) % 480);
    ctx.fillStyle = '#09201B';
    ctx.fillRect(ax + 48, h * 0.34, 22, h * 0.36);
    ctx.fillRect(ax + 148, h * 0.34, 22, h * 0.36);
    ctx.beginPath();
    ctx.arc(ax + 109, h * 0.38, 42, Math.PI, 0);
    ctx.lineWidth = 16;
    ctx.strokeStyle = '#09201B';
    ctx.stroke();

    // Subtle sunlit upper rim & masonry seams on distant ruin arches
    ctx.strokeStyle = 'rgba(190, 242, 100, 0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ax + 109, h * 0.38, 49, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    ctx.fillStyle = '#143828';
    ctx.beginPath();
    ctx.ellipse(ax + 86, h * 0.33, 18, 6, -0.2, 0, Math.PI * 2);
    ctx.ellipse(ax + 132, h * 0.34, 16, 5, 0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stepped Ancient Temple Pyramids with stone course seams & sunlit crest foliage
  for (let i = -1; i < 6; i++) {
    const px = i * 390 - (((camX * 0.12) % 390 + 390) % 390);
    const pyrGrad = ctx.createLinearGradient(px + 90, h * 0.36, px + 320, h);
    pyrGrad.addColorStop(0, '#143A2F');
    pyrGrad.addColorStop(0.55, '#0C2822');
    pyrGrad.addColorStop(1, '#061512');
    ctx.fillStyle = pyrGrad;
    ctx.beginPath();
    ctx.moveTo(px, h);
    ctx.quadraticCurveTo(px + 55, h * 0.62, px + 100, h * 0.44);
    ctx.lineTo(px + 130, h * 0.44);
    ctx.lineTo(px + 140, h * 0.37);
    ctx.lineTo(px + 220, h * 0.37);
    ctx.lineTo(px + 230, h * 0.44);
    ctx.lineTo(px + 260, h * 0.44);
    ctx.quadraticCurveTo(px + 315, h * 0.62, px + 390, h);
    ctx.closePath();
    ctx.fill();

    // Subtle carved temple masonry tier lines
    ctx.strokeStyle = 'rgba(134, 239, 172, 0.1)';
    ctx.lineWidth = 1.2;
    for (let st = 0; st < 4; st++) {
      const sy = h * 0.42 + st * 26;
      ctx.beginPath();
      ctx.moveTo(px + 120 - st * 24, sy);
      ctx.lineTo(px + 240 + st * 24, sy);
      ctx.stroke();
    }
  }

  // Soft curved mist band & animated multi-tier cascading temple waterfalls
  const mistGrad = ctx.createLinearGradient(0, h * 0.44, 0, h * 0.82);
  mistGrad.addColorStop(0, 'rgba(167, 243, 208, 0)');
  mistGrad.addColorStop(0.5, 'rgba(110, 231, 183, 0.16)');
  mistGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
  ctx.fillStyle = mistGrad;
  ctx.fillRect(0, h * 0.44, w, h * 0.38);

  for (let i = 0; i < 3; i++) {
    const wx = i * 440 - (((camX * 0.16) % 440 + 440) % 440) + 190;
    const wfGrad = ctx.createLinearGradient(wx, h * 0.44, wx, h * 0.87);
    wfGrad.addColorStop(0, 'rgba(240, 249, 255, 0.42)');
    wfGrad.addColorStop(0.55, 'rgba(103, 232, 249, 0.2)');
    wfGrad.addColorStop(1, 'rgba(103, 232, 249, 0)');
    ctx.fillStyle = wfGrad;
    ctx.fillRect(wx, h * 0.44, 22, h * 0.43);

    // Frothy white top lip & stepped whitewater streaks
    ctx.fillStyle = 'rgba(255, 255, 255, 0.46)';
    ctx.beginPath();
    ctx.ellipse(wx + 11, h * 0.445, 13, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    for (let s = 0; s < 5; s++) {
      const sy = h * 0.45 + ((time * 95 + s * 36 + i * 25) % (h * 0.36));
      ctx.fillRect(wx + 2 + (s % 4) * 4.5, sy, 2.2, 18);
    }

    // Animated mist spray plume at waterfall base
    const sprayR = 30 + Math.sin(time * 3 + i) * 5;
    const spray = ctx.createRadialGradient(wx + 11, h * 0.85, 4, wx + 11, h * 0.85, sprayR);
    spray.addColorStop(0, 'rgba(224, 242, 254, 0.32)');
    spray.addColorStop(1, 'rgba(224, 242, 254, 0)');
    ctx.fillStyle = spray;
    ctx.beginPath();
    ctx.arc(wx + 11, h * 0.85, sprayR, 0, Math.PI * 2);
    ctx.fill();
  }

  // Drifting golden canopy bokeh pollen motes, falling jungle leaves & fluttering tropical butterflies
  for (let i = 0; i < 28; i++) {
    const px = ((i * 137 - camX * 0.32 + time * 18) % (w + 40) + (w + 40)) % (w + 40) - 20;
    const py = ((i * 79 + Math.sin(time * 1.4 + i) * 24) % (h * 0.78));
    const a = 0.28 + Math.sin(time * 2.5 + i) * 0.18;
    ctx.fillStyle = `rgba(253, 230, 138, ${a})`;
    ctx.beginPath();
    ctx.arc(px, py, i % 4 === 0 ? 3.6 : 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 7; i++) {
    const lx = ((i * 210 + time * 22 - camX * 0.38) % (w + 60) + (w + 60)) % (w + 60) - 30;
    const ly = ((time * 36 + i * 95) % (h * 0.85));
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(time * 1.8 + i);
    ctx.fillStyle = 'rgba(74, 222, 128, 0.5)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (let i = 0; i < 4; i++) {
    const bx = ((i * 310 + time * 32 - camX * 0.36) % (w + 80) + (w + 80)) % (w + 80) - 40;
    const by = h * 0.32 + (i % 3) * 65 + Math.sin(time * 3.5 + i * 2) * 14;
    const wing = Math.abs(Math.cos(time * 11 + i)) * 5 + 1.5;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(56, 189, 248, 0.82)' : 'rgba(251, 191, 36, 0.82)';
    ctx.beginPath();
    ctx.ellipse(bx - 2, by, wing, 3, -0.3, 0, Math.PI * 2);
    ctx.ellipse(bx + 2, by, wing, 3, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sweeping Overarching Gnarled Mossy Boughs Draped in Spanish Moss Curtains & Multi-Leaf Crowns (Reference 7)
  for (let i = -1; i < 10; i++) {
    const tx = i * 220 - (((camX * 0.28) % 220 + 220) % 220);
    const sway = Math.sin(time * 0.9 + i) * 4;

    // Dark bark shadow core + warm sunlit side edge + buttress roots
    const trunkGrad = ctx.createLinearGradient(tx + 14, 0, tx + 64, 0);
    trunkGrad.addColorStop(0, '#0C1A0D');
    trunkGrad.addColorStop(0.6, '#1E341C');
    trunkGrad.addColorStop(1, '#42641A');
    ctx.fillStyle = trunkGrad;
    ctx.beginPath();
    ctx.moveTo(tx + 10, h);
    ctx.quadraticCurveTo(tx + 24, h * 0.84, tx + 24, h * 0.58);
    ctx.quadraticCurveTo(tx + 34, h * 0.35, tx + 30 + sway, h * 0.14);
    ctx.lineTo(tx + 52 + sway, h * 0.14);
    ctx.quadraticCurveTo(tx + 54, h * 0.56, tx + 64, h * 0.84);
    ctx.quadraticCurveTo(tx + 68, h * 0.94, tx + 74, h);
    ctx.closePath();
    ctx.fill();

    // Fine vertical bark ridges & moss patches on trunk
    ctx.strokeStyle = 'rgba(7, 14, 8, 0.55)';
    ctx.lineWidth = 1.4;
    for (let bk = 0; bk < 3; bk++) {
      ctx.beginPath();
      ctx.moveTo(tx + 29 + bk * 8, h * 0.28);
      ctx.quadraticCurveTo(tx + 31 + bk * 8, h * 0.58, tx + 27 + bk * 10, h * 0.88);
      ctx.stroke();
    }

    // Sweeping gnarled overarching mossy branch + secondary fork
    ctx.strokeStyle = '#142613';
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tx + 44 + sway, h * 0.27);
    ctx.quadraticCurveTo(tx + 125, h * 0.08 + sway * 0.5, tx + 220, h * 0.2);
    ctx.stroke();
    ctx.strokeStyle = '#213D1D';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(tx + 95 + sway * 0.4, h * 0.16);
    ctx.quadraticCurveTo(tx + 135, h * 0.05, tx + 178, h * 0.08);
    ctx.stroke();

    // Hanging Spanish moss curtains beneath the overarching limb (Reference 7)
    for (let m = 0; m < 6; m++) {
      const mx = tx + 68 + m * 24 + sway * 0.5;
      const my = h * 0.16 + Math.sin(m * 0.7) * 14;
      const mLen = 38 + (m % 3) * 20;
      ctx.fillStyle = m % 2 === 0 ? 'rgba(34, 84, 34, 0.76)' : 'rgba(65, 130, 42, 0.64)';
      ctx.beginPath();
      ctx.moveTo(mx - 6, my);
      ctx.quadraticCurveTo(mx + sway * 0.4, my + mLen, mx + 3 + sway * 0.6, my + mLen);
      ctx.quadraticCurveTo(mx + 8, my + mLen * 0.55, mx + 6, my);
      ctx.closePath();
      ctx.fill();
    }

    // Warm sunlit moss rim highlight along right edge of trunk & branch
    ctx.strokeStyle = 'rgba(217, 249, 157, 0.36)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(tx + 51 + sway, h * 0.2);
    ctx.quadraticCurveTo(tx + 55, h * 0.6, tx + 61, h * 0.88);
    ctx.stroke();

    // Layered multi-tone organic leaf canopy sprigs (replaces flat circles!)
    const canopyCenterX = tx + 42 + sway;
    const canopyCenterY = h * 0.2;
    const sprigAngles = [-2.4, -1.7, -1.0, -0.35, 0.25, 0.85, 1.55, 2.25, 2.9];
    sprigAngles.forEach((ang, sIdx) => {
      const dist = 24 + (sIdx % 3) * 18;
      const sx = canopyCenterX + Math.cos(ang) * dist;
      const sy = canopyCenterY + Math.sin(ang) * dist * 0.68;
      ctx.fillStyle = sIdx % 3 === 0 ? '#163D19' : sIdx % 3 === 1 ? '#225924' : '#327632';
      ctx.beginPath();
      ctx.ellipse(sx, sy, 26, 14, ang * 0.45, 0, Math.PI * 2);
      ctx.fill();
      if (ang < 0.2) {
        ctx.fillStyle = 'rgba(190, 242, 100, 0.28)';
        ctx.beginPath();
        ctx.ellipse(sx + 2, sy - 4, 16, 7, ang * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Understory detailed pinnate fern fronds along jungle floor (Reference 7)
    for (let fl = -2; fl <= 2; fl++) {
      const fx0 = tx + 110;
      const fy0 = h - 72;
      const fx1 = fx0 + fl * 32;
      const fy1 = h - 88 + Math.abs(fl) * 6;
      ctx.strokeStyle = fl % 2 === 0 ? '#2E7D32' : '#4D9B36';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(fx0, fy0);
      ctx.quadraticCurveTo(fx0 + fl * 16, h - 106, fx1, fy1);
      ctx.stroke();
      ctx.fillStyle = fl % 2 === 0 ? '#388E3C' : '#65A30D';
      for (let lf = 1; lf <= 4; lf++) {
        const lt = lf / 5;
        const lx = fx0 + (fx1 - fx0) * lt;
        const ly = fy0 + (fy1 - fy0 - 14 * Math.sin(lt * Math.PI)) * lt;
        ctx.beginPath();
        ctx.ellipse(lx, ly - 3, 5.5, 2.2, fl * 0.35 - 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Hanging jungle lianas with leaf clusters
  for (let i = -1; i < 12; i++) {
    const vx = i * 165 - (((camX * 0.44) % 165 + 165) % 165);
    const sway = Math.sin(time * 1.4 + i) * 14;
    const len = 140 + (i % 3) * 42;
    ctx.strokeStyle = '#19543F';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(vx, 0);
    ctx.quadraticCurveTo(vx + sway * 0.6, len * 0.5, vx + sway, len);
    ctx.stroke();

    // Small leaves along vine
    ctx.fillStyle = '#227252';
    for (let l = 1; l <= 4; l++) {
      const t = l / 4.5;
      const lx = vx + sway * t;
      const ly = len * t;
      ctx.beginPath();
      ctx.ellipse(lx + (l % 2 === 0 ? 7 : -7), ly, 6, 3, l % 2 === 0 ? 0.5 : -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Swirling turquoise river water at bottom
  const waterY = h - 76;
  const waterGrad = ctx.createLinearGradient(0, waterY, 0, h);
  waterGrad.addColorStop(0, '#0E7490');
  waterGrad.addColorStop(0.45, '#083344');
  waterGrad.addColorStop(1, '#04171F');
  ctx.fillStyle = waterGrad;
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 28) {
    ctx.lineTo(x, waterY + Math.sin(x * 0.025 + time * 2.8) * 3.5);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Shimmering water highlights
  ctx.strokeStyle = 'rgba(103, 232, 249, 0.38)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 18; i++) {
    const rawRx = (i * 105 - camX * 0.8 + time * 42) % (w + 140);
    const rx = (rawRx < 0 ? rawRx + w + 140 : rawRx) - 70;
    const ry = waterY + 12 + (i % 4) * 14;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.quadraticCurveTo(rx + 26, ry + Math.sin(time * 4 + i) * 3.5, rx + 52, ry);
    ctx.stroke();
  }
}

export function drawMountainPeakBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  camX: number,
  camY: number,
  time: number
) {
  // Cinematic Astro's Playroom GPU Jungle / GTA6-inspired sunlit misty highland canyon
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#D4EAE7');
  sky.addColorStop(0.32, '#99C5BC');
  sky.addColorStop(0.68, '#3B6654');
  sky.addColorStop(1, '#12261E');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Warm golden-hour sun bloom & volumetric canyon sunbeams
  const sunX = w * 0.58;
  const sunY = h * 0.12;
  const sun = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 340);
  sun.addColorStop(0, 'rgba(255, 251, 224, 0.88)');
  sun.addColorStop(0.38, 'rgba(253, 230, 138, 0.34)');
  sun.addColorStop(1, 'rgba(253, 230, 138, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  for (let i = 0; i < 5; i++) {
    const bx = sunX - 240 + i * 115 + Math.sin(time * 0.4 + i) * 18;
    const beam = ctx.createLinearGradient(bx, 0, bx + 180, h);
    beam.addColorStop(0, 'rgba(254, 249, 195, 0.18)');
    beam.addColorStop(0.6, 'rgba(187, 247, 208, 0.06)');
    beam.addColorStop(1, 'rgba(254, 249, 195, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(bx, 0);
    ctx.lineTo(bx + 70, 0);
    ctx.lineTo(bx + 260, h);
    ctx.lineTo(bx + 110, h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Far aerial-perspective limestone spires
  ctx.fillStyle = '#7AA297';
  for (let i = -1; i < 6; i++) {
    const mx = i * 360 - (((camX * 0.05) % 360 + 360) % 360);
    const my = h * 0.4 - camY * 0.025;
    ctx.beginPath();
    ctx.moveTo(mx, h);
    ctx.quadraticCurveTo(mx + 75, my - 115, mx + 165, my - 140);
    ctx.quadraticCurveTo(mx + 250, my - 90, mx + 380, h);
    ctx.closePath();
    ctx.fill();
  }

  // Drifting high-altitude canyon clouds
  for (let i = 0; i < 5; i++) {
    const rawCx = (i * 280 + time * 9 - camX * 0.08) % (w + 340);
    const cx = (rawCx < 0 ? rawCx + w + 340 : rawCx) - 170;
    const cy = h * 0.24 + (i % 3) * 42 - camY * 0.02;
    const cloud = ctx.createRadialGradient(cx, cy, 8, cx, cy, 130);
    cloud.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
    cloud.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = cloud;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 130, 32, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Towering lush green limestone karst cliffs with sunlit rim lighting & cascading waterfalls
  for (let i = -1; i < 5; i++) {
    const kx = i * 420 - (((camX * 0.14) % 420 + 420) % 420);
    const ky = h * 0.56 - camY * 0.055;
    const peakH = 210 + (i % 2) * 60;

    const karstGrad = ctx.createLinearGradient(kx, ky - peakH, kx + 320, h);
    karstGrad.addColorStop(0, '#468744');
    karstGrad.addColorStop(0.4, '#25582C');
    karstGrad.addColorStop(1, '#0F2916');
    ctx.fillStyle = karstGrad;
    ctx.beginPath();
    ctx.moveTo(kx - 25, h);
    ctx.quadraticCurveTo(kx + 48, ky - peakH * 0.65, kx + 130, ky - peakH);
    ctx.quadraticCurveTo(kx + 195, ky - peakH * 1.06, kx + 245, ky - peakH * 0.55);
    ctx.quadraticCurveTo(kx + 325, ky - 20, kx + 425, h);
    ctx.closePath();
    ctx.fill();

    // Sunlit cliff edge specular highlight
    ctx.strokeStyle = 'rgba(190, 242, 100, 0.26)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(kx + 128, ky - peakH);
    ctx.quadraticCurveTo(kx + 195, ky - peakH * 1.06, kx + 245, ky - peakH * 0.55);
    ctx.stroke();

    // Layered cliff rock fracture strata on karst face
    ctx.strokeStyle = 'rgba(8, 22, 12, 0.38)';
    ctx.lineWidth = 1.8;
    for (let st = 0; st < 3; st++) {
      const sy = ky - peakH * 0.55 + st * 44;
      ctx.beginPath();
      ctx.moveTo(kx + 45, sy);
      ctx.quadraticCurveTo(kx + 160, sy + 14, kx + 275, sy - 6);
      ctx.stroke();
    }

    // Lush sunlit jagged moss canopy leaf tufts along ridge crest
    for (let c = 0; c < 7; c++) {
      const cx = kx + 88 + c * 26;
      const cy = ky - peakH * 0.84 + Math.abs(c - 3) * 16;
      ctx.fillStyle = c % 2 === 0 ? '#4D9B45' : '#327636';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 24, 15, (c - 3) * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(217, 249, 157, 0.24)';
      ctx.beginPath();
      ctx.ellipse(cx - 2, cy - 5, 13, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Roaring multi-tier background waterfall spilling down karst cliff
    const wfX = kx + 165;
    const wfTop = ky - peakH * 0.42;
    const wfGrad = ctx.createLinearGradient(wfX, wfTop, wfX, h);
    wfGrad.addColorStop(0, 'rgba(240, 249, 255, 0.68)');
    wfGrad.addColorStop(0.45, 'rgba(186, 230, 253, 0.38)');
    wfGrad.addColorStop(1, 'rgba(186, 230, 253, 0.08)');
    ctx.fillStyle = wfGrad;
    ctx.fillRect(wfX, wfTop, 24, h - wfTop);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    for (let s = 0; s < 5; s++) {
      const sy = wfTop + ((time * 130 + s * 45 + i * 30) % Math.max(40, h - wfTop));
      ctx.fillRect(wfX + 3 + (s % 4) * 4.5, sy, 2.6, 22);
    }

    // Mist plume + faint rainbow prism arc at waterfall splash zone
    const sprayR = 38 + Math.sin(time * 2.8 + i) * 6;
    const spray = ctx.createRadialGradient(wfX + 12, h * 0.86, 6, wfX + 12, h * 0.86, sprayR);
    spray.addColorStop(0, 'rgba(240, 249, 255, 0.5)');
    spray.addColorStop(1, 'rgba(240, 249, 255, 0)');
    ctx.fillStyle = spray;
    ctx.beginPath();
    ctx.arc(wfX + 12, h * 0.86, sprayR, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(253, 224, 71, 0.18)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(wfX + 12, h * 0.85, sprayR * 0.85, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  }

  // Rolling valley mist ribbons
  for (let i = 0; i < 6; i++) {
    const rawCx = (i * 310 + time * 14 - camX * 0.18) % (w + 360);
    const cx = (rawCx < 0 ? rawCx + w + 360 : rawCx) - 180;
    const cy = h * 0.58 + (i % 3) * 46 - camY * 0.04;
    const mistGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, 155);
    mistGrad.addColorStop(0, 'rgba(241, 248, 246, 0.46)');
    mistGrad.addColorStop(1, 'rgba(241, 248, 246, 0)');
    ctx.fillStyle = mistGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 155, 38, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Deep emerald sculpted canopy foothills with layered leaf sprigs
  for (let i = -1; i < 10; i++) {
    const fx = i * 190 - (((camX * 0.25) % 190 + 190) % 190);
    const fy = h * 0.88 - camY * 0.06;
    ctx.fillStyle = '#14381B';
    ctx.beginPath();
    ctx.ellipse(fx + 52, fy + 6, 84, 58, -0.08, 0, Math.PI * 2);
    ctx.ellipse(fx + 140, fy + 18, 72, 50, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(132, 204, 22, 0.16)';
    ctx.beginPath();
    ctx.ellipse(fx + 52, fy - 34, 44, 14, -0.08, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soaring tropical macaws & fluttering canyon butterflies
  for (let i = 0; i < 5; i++) {
    const birdX = ((i * 220 + time * 30 - camX * 0.08) % (w + 140) + (w + 140)) % (w + 140) - 70;
    const birdY = 64 + (i % 3) * 40 + Math.sin(time * 2.2 + i) * 9;
    const flap = Math.sin(time * 7.5 + i * 2) * 5.5;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(239, 68, 68, 0.72)' : 'rgba(14, 165, 233, 0.68)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(birdX - 10, birdY + flap);
    ctx.quadraticCurveTo(birdX - 4, birdY - 5, birdX, birdY);
    ctx.quadraticCurveTo(birdX + 4, birdY - 5, birdX + 10, birdY + flap);
    ctx.stroke();
  }
  for (let i = 0; i < 8; i++) {
    const bx = ((i * 155 + time * 24 - camX * 0.22) % (w + 80) + (w + 80)) % (w + 80) - 40;
    const by = h * 0.35 + (i % 4) * 75 + Math.sin(time * 4 + i) * 14;
    const wing = Math.abs(Math.cos(time * 12 + i)) * 4.5 + 1.2;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(250, 204, 21, 0.72)' : 'rgba(56, 189, 248, 0.72)';
    ctx.beginPath();
    ctx.ellipse(bx - 2, by, wing, 2.8, -0.3, 0, Math.PI * 2);
    ctx.ellipse(bx + 2, by, wing, 2.8, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawDarkForestBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  camX: number,
  time: number,
  isCave = false
) {
  if (isCave) {
    const cave = ctx.createLinearGradient(0, 0, 0, h);
    cave.addColorStop(0, '#05070D');
    cave.addColorStop(0.5, '#0F172A');
    cave.addColorStop(1, '#070B14');
    ctx.fillStyle = cave;
    ctx.fillRect(0, 0, w, h);

    // Subtle glowing crystal ambient veins on cavern wall
    for (let i = -1; i < 10; i++) {
      const cx = i * 240 - (((camX * 0.25) % 240 + 240) % 240);
      const glow = ctx.createRadialGradient(cx + 80, h * 0.42, 4, cx + 80, h * 0.42, 110);
      glow.addColorStop(0, 'rgba(56, 189, 248, 0.12)');
      glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx + 80, h * 0.42, 110, 0, Math.PI * 2);
      ctx.fill();
    }

    // Organic curved stalactites
    for (let i = -1; i < 16; i++) {
      const sx = i * 110 - (((camX * 0.45) % 110 + 110) % 110);
      const len = 48 + (i % 4) * 26;
      const sg = ctx.createLinearGradient(sx, 0, sx + 44, len);
      sg.addColorStop(0, '#1E293B');
      sg.addColorStop(1, '#0B1220');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.quadraticCurveTo(sx + 16, len * 0.7, sx + 22, len);
      ctx.quadraticCurveTo(sx + 28, len * 0.7, sx + 44, 0);
      ctx.closePath();
      ctx.fill();
    }

    // Glowing forgotten-past murals carved into back cavern wall
    for (let i = 0; i < 8; i++) {
      const mx = 220 + i * 540 - camX * 0.55;
      if (mx < -220 || mx > w + 220) continue;
      ctx.save();
      const muralGrad = ctx.createLinearGradient(mx, h * 0.22, mx, h * 0.54);
      muralGrad.addColorStop(0, 'rgba(30, 41, 59, 0.85)');
      muralGrad.addColorStop(1, 'rgba(15, 23, 42, 0.92)');
      ctx.fillStyle = muralGrad;
      ctx.beginPath();
      ctx.roundRect(mx, h * 0.23, 180, 155, 16);
      ctx.fill();

      const pulse = 0.35 + Math.sin(time * 2.2 + i) * 0.18;
      ctx.strokeStyle = `rgba(56, 189, 248, ${pulse})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(mx + 8, h * 0.23 + 8, 164, 139, 10);
      ctx.stroke();

      // Carved merchant scale & sun compass motif
      ctx.beginPath();
      ctx.arc(mx + 90, h * 0.23 + 52, 22, 0, Math.PI * 2);
      ctx.moveTo(mx + 52, h * 0.23 + 100);
      ctx.quadraticCurveTo(mx + 90, h * 0.23 + 88, mx + 128, h * 0.23 + 100);
      ctx.moveTo(mx + 90, h * 0.23 + 74);
      ctx.lineTo(mx + 90, h * 0.23 + 122);
      ctx.stroke();
      ctx.restore();
    }
    return;
  }

  // Nocturnal Jungle Canopy with Purple Moonlight Color Theory & Deep Emerald-Teal Shadows (Reference 8)
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#070614');
  sky.addColorStop(0.35, '#191336');
  sky.addColorStop(0.7, '#0D2626');
  sky.addColorStop(1, '#040B0D');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Luminous Amethyst-Purple Moonlit Canopy Glade & Soft Violet Haze
  const clearingGlow = ctx.createRadialGradient(w * 0.44, h * 0.2, 18, w * 0.44, h * 0.34, 410);
  clearingGlow.addColorStop(0, 'rgba(233, 213, 255, 0.62)');
  clearingGlow.addColorStop(0.32, 'rgba(168, 85, 247, 0.34)');
  clearingGlow.addColorStop(0.68, 'rgba(56, 40, 108, 0.18)');
  clearingGlow.addColorStop(1, 'rgba(6, 18, 22, 0)');
  ctx.fillStyle = clearingGlow;
  ctx.fillRect(0, 0, w, h);

  // Diagonal Volumetric Purple Moonlight Shafts slicing through canopy
  ctx.save();
  for (let b = 0; b < 5; b++) {
    const rawBx = (b * 290 - camX * 0.08) % (w + 420);
    const bx = (rawBx < -140 ? rawBx + w + 420 : rawBx) - 40;
    const beam = ctx.createLinearGradient(bx, 0, bx + 185, h * 0.9);
    beam.addColorStop(0, 'rgba(216, 180, 254, 0.2)');
    beam.addColorStop(0.55, 'rgba(147, 51, 234, 0.09)');
    beam.addColorStop(1, 'rgba(88, 28, 135, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(bx, 0);
    ctx.lineTo(bx + 76, 0);
    ctx.lineTo(bx + 260, h);
    ctx.lineTo(bx + 100, h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Far Hazy Jungle Canopy Silhouette Trees in Cool Plum-Teal Atmospheric Perspective
  for (let ft = -1; ft < 7; ft++) {
    const fx = ft * 290 - (((camX * 0.14) % 290 + 290) % 290);
    ctx.fillStyle = 'rgba(14, 24, 34, 0.72)';
    ctx.beginPath();
    ctx.moveTo(fx + 35, h);
    ctx.quadraticCurveTo(fx + 48, h * 0.5, fx + 40, 0);
    ctx.lineTo(fx + 74, 0);
    ctx.quadraticCurveTo(fx + 68, h * 0.5, fx + 92, h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(28, 24, 58, 0.45)';
    ctx.beginPath();
    ctx.arc(fx + 56, h * 0.22, 68, 0, Math.PI * 2);
    ctx.fill();
  }

  // Silky hanging forest lianas silhouetted in violet clearing mist
  ctx.strokeStyle = 'rgba(14, 10, 28, 0.78)';
  ctx.lineWidth = 2.2;
  for (let v = 0; v < 10; v++) {
    const vx = w * 0.16 + v * 72 - (((camX * 0.16) % 72 + 72) % 72);
    const sway = Math.sin(time * 1.2 + v) * 9;
    ctx.beginPath();
    ctx.moveTo(vx, 0);
    ctx.quadraticCurveTo(vx + sway * 0.5, 115, vx + sway, 205 + (v % 3) * 38);
    ctx.stroke();
  }

  // Gnarled Bark Trunks, Detailed Split-Leaf Tropical Palm/Monstera Fronds & Glowing Purple Mushrooms (Reference 8)
  for (let i = -1; i < 9; i++) {
    const tx = i * 240 - (((camX * 0.28) % 240 + 240) % 240);

    // Gnarled bark trunk with deep teal shadow on far side & crisp amethyst rim light facing glade
    const barkGrad = ctx.createLinearGradient(tx + 8, 0, tx + 82, 0);
    barkGrad.addColorStop(0, '#061414');
    barkGrad.addColorStop(0.55, '#0F2426');
    barkGrad.addColorStop(1, '#2D1D46');
    ctx.fillStyle = barkGrad;
    ctx.beginPath();
    ctx.moveTo(tx + 8, h);
    ctx.quadraticCurveTo(tx + 34, h * 0.55, tx + 16, 0);
    ctx.lineTo(tx + 54, 0);
    ctx.quadraticCurveTo(tx + 58, h * 0.52, tx + 82, h);
    ctx.closePath();
    ctx.fill();

    // Bark texture furrows & hanging amethyst-lit moss strands
    ctx.strokeStyle = 'rgba(4, 10, 12, 0.65)';
    ctx.lineWidth = 1.6;
    for (let bf = 0; bf < 3; bf++) {
      ctx.beginPath();
      ctx.moveTo(tx + 24 + bf * 10, h * 0.05);
      ctx.quadraticCurveTo(tx + 36 + bf * 10, h * 0.52, tx + 32 + bf * 12, h * 0.95);
      ctx.stroke();
    }

    // Violet moonlight rim edge on trunk
    ctx.strokeStyle = 'rgba(216, 180, 254, 0.38)';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(tx + 53, 0);
    ctx.quadraticCurveTo(tx + 57, h * 0.52, tx + 80, h);
    ctx.stroke();

    // Detailed Split-Leaflet Tropical Palm / Monstera Fronds (with purple rim highlights!)
    for (let f = 0; f < 4; f++) {
      const fx = tx + 108 + f * 18;
      const fy = h * 0.46 + (f % 2) * 40;
      const ang = -0.38 + f * 0.27 + Math.sin(time * 1.4 + i + f) * 0.04;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(ang);

      // Serrated / split leaf lobes along central stem + center rib crease
      for (let lf = 0; lf < 7; lf++) {
        const lx = 12 + lf * 11;
        const lw = Math.max(5, 16 - lf * 1.4);
        ctx.fillStyle = f % 2 === 0 ? '#0E2E2B' : '#143D36';
        ctx.beginPath();
        ctx.ellipse(lx, -lw * 0.45, 5.2, lw * 0.65, -0.35, 0, Math.PI * 2);
        ctx.ellipse(lx, lw * 0.45, 5.2, lw * 0.65, 0.35, 0, Math.PI * 2);
        ctx.fill();
        if (lf < 4) {
          ctx.strokeStyle = 'rgba(216, 180, 254, 0.18)';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(lx, 0);
          ctx.lineTo(lx - 2, -lw * 0.8);
          ctx.stroke();
        }
      }
      // Amethyst rim-lit frond spine
      ctx.strokeStyle = 'rgba(216, 180, 254, 0.42)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(44, -4, 88, 3);
      ctx.stroke();
      ctx.restore();
    }

    // Bioluminescent Purple Mushroom Clusters casting Violet Light Pools onto moss bank
    const mushX = tx + 64;
    const mushY = h * 0.84;
    const mGlow = ctx.createRadialGradient(mushX, mushY - 8, 2, mushX, mushY - 8, 36);
    mGlow.addColorStop(0, 'rgba(192, 132, 252, 0.52)');
    mGlow.addColorStop(0.55, 'rgba(126, 34, 206, 0.22)');
    mGlow.addColorStop(1, 'rgba(88, 28, 135, 0)');
    ctx.fillStyle = mGlow;
    ctx.beginPath();
    ctx.arc(mushX, mushY - 8, 36, 0, Math.PI * 2);
    ctx.fill();

    // Main + side cap mushrooms
    ctx.fillStyle = '#DDD6FE';
    ctx.fillRect(mushX - 2, mushY - 7, 4, 9);
    ctx.fillRect(mushX + 7, mushY - 4, 2.5, 6);
    ctx.fillStyle = '#A855F7';
    ctx.beginPath();
    ctx.arc(mushX, mushY - 8, 8.5, Math.PI, 0);
    ctx.arc(mushX + 8.5, mushY - 5, 5, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#F3E8FF';
    ctx.beginPath();
    ctx.arc(mushX - 2.5, mushY - 11, 1.4, 0, Math.PI * 2);
    ctx.arc(mushX + 2.5, mushY - 10, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rolling Deep Plum & Teal Ground Fog + Shimmering Purple-Lit Reflective Forest Pool & Stepping Stones (Reference 8)
  const fogGrad = ctx.createLinearGradient(0, h * 0.6, 0, h);
  fogGrad.addColorStop(0, 'rgba(168, 85, 247, 0)');
  fogGrad.addColorStop(0.55, 'rgba(58, 28, 96, 0.24)');
  fogGrad.addColorStop(1, 'rgba(7, 10, 22, 0.52)');
  ctx.fillStyle = fogGrad;
  ctx.fillRect(0, h * 0.6, w, h * 0.4);

  const poolGlow = ctx.createLinearGradient(w * 0.25, h * 0.84, w * 0.75, h);
  poolGlow.addColorStop(0, 'rgba(192, 132, 252, 0.26)');
  poolGlow.addColorStop(0.5, 'rgba(56, 189, 248, 0.16)');
  poolGlow.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = poolGlow;
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.91, w * 0.34, 26, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rippling moonlight specular lines across the forest stream pool
  ctx.strokeStyle = 'rgba(216, 180, 254, 0.28)';
  ctx.lineWidth = 1.4;
  for (let r = 0; r < 6; r++) {
    const rx = w * 0.34 + r * 54 + Math.sin(time * 1.8 + r) * 8;
    const ry = h * 0.88 + (r % 3) * 8;
    ctx.beginPath();
    ctx.moveTo(rx - 18, ry);
    ctx.lineTo(rx + 18, ry);
    ctx.stroke();
  }

  // Bioluminescent Purple & Emerald Spores Drifting in Moonlight
  for (let i = 0; i < 40; i++) {
    const rawSx = (i * 173 - camX * 0.5 + time * 18) % (w + 40);
    const sx = rawSx < 0 ? rawSx + w + 40 : rawSx;
    const sy = (i * 97 + Math.sin(time * 1.6 + i) * 28) % (h * 0.82);
    const alpha = 0.34 + Math.sin(time * 3.2 + i) * 0.24;
    const color = i % 3 === 0 ? `rgba(110, 231, 183, ${alpha})` : `rgba(216, 180, 254, ${alpha})`;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(sx, sy, i % 4 === 0 ? 3.4 : 2.3, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawBeachAndOceanBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  shipX: number,
  openOcean = false
) {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.65);
  sky.addColorStop(0, '#0284C7');
  sky.addColorStop(0.55, '#7DD3FC');
  sky.addColorStop(1, '#FDE68A');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Sun bloom
  const sunBloom = ctx.createRadialGradient(w * 0.72, h * 0.24, 15, w * 0.72, h * 0.24, 110);
  sunBloom.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
  sunBloom.addColorStop(0.5, 'rgba(254, 240, 138, 0.28)');
  sunBloom.addColorStop(1, 'rgba(254, 240, 138, 0)');
  ctx.fillStyle = sunBloom;
  ctx.beginPath();
  ctx.arc(w * 0.72, h * 0.24, 110, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.arc(w * 0.72, h * 0.24, 36, 0, Math.PI * 2);
  ctx.fill();

  // Sunlit puffy multi-lobed coastal cumulus clouds & soaring gulls
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 290 + time * 10) % (w + 260)) - 130;
    const cy = 62 + (i % 2) * 34;
    ctx.fillStyle = 'rgba(203, 213, 225, 0.34)';
    ctx.beginPath();
    ctx.ellipse(cx + 12, cy + 8, 76, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 250, 235, 0.72)';
    ctx.beginPath();
    ctx.arc(cx - 26, cy + 2, 20, 0, Math.PI * 2);
    ctx.arc(cx + 2, cy - 8, 28, 0, Math.PI * 2);
    ctx.arc(cx + 34, cy - 2, 22, 0, Math.PI * 2);
    ctx.arc(cx + 56, cy + 4, 15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.52)';
  ctx.lineWidth = 1.6;
  for (let g = 0; g < 4; g++) {
    const gx = ((g * 220 + time * 26) % (w + 100)) - 50;
    const gy = 88 + (g % 3) * 28 + Math.sin(time * 3 + g) * 6;
    const flap = Math.sin(time * 8 + g) * 4;
    ctx.beginPath();
    ctx.moveTo(gx - 8, gy + flap);
    ctx.quadraticCurveTo(gx - 3, gy - 4, gx, gy);
    ctx.quadraticCurveTo(gx + 3, gy - 4, gx + 8, gy + flap);
    ctx.stroke();
  }

  const horizonY = openOcean ? h * 0.5 : h * 0.6;

  // Ocean surface
  const seaGrad = ctx.createLinearGradient(0, horizonY, 0, h);
  seaGrad.addColorStop(0, '#0284C7');
  seaGrad.addColorStop(0.5, '#0369A1');
  seaGrad.addColorStop(1, '#082F49');
  ctx.fillStyle = seaGrad;
  ctx.fillRect(0, horizonY, w, h - horizonY);

  // Shimmering sun reflection on ocean
  ctx.fillStyle = 'rgba(254, 240, 138, 0.26)';
  for (let i = 0; i < 6; i++) {
    const ry = horizonY + 12 + i * 16;
    const rw = 50 + i * 18 + Math.sin(time * 3 + i) * 12;
    ctx.beginPath();
    ctx.ellipse(w * 0.72, ry, rw, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pirate Galleon on the water
  drawPirateShip(ctx, shipX, horizonY + (openOcean ? 45 : 18), time, openOcean ? 0.96 : 0.72);

  if (!openOcean) {
    const sandGrad = ctx.createLinearGradient(0, h * 0.66, 0, h);
    sandGrad.addColorStop(0, '#F5D08A');
    sandGrad.addColorStop(1, '#B87E35');
    ctx.fillStyle = sandGrad;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.7);
    ctx.quadraticCurveTo(w * 0.45, h * 0.64, w * 0.85, h * 0.76);
    ctx.lineTo(w, h * 0.78);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Wet sand shoreline tide line & frothy surf curl
    ctx.strokeStyle = 'rgba(120, 72, 24, 0.25)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.715 + Math.sin(time * 2.5) * 4);
    ctx.quadraticCurveTo(w * 0.45, h * 0.655 + Math.cos(time * 2.5) * 4, w, h * 0.785);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.82)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.7 + Math.sin(time * 2.5) * 4);
    ctx.quadraticCurveTo(w * 0.45, h * 0.64 + Math.cos(time * 2.5) * 4, w, h * 0.77);
    ctx.stroke();

    // Segmented curved tropical palm trunk & arched pinnate palm fronds
    ctx.strokeStyle = '#5C3A21';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(75, h * 0.76);
    ctx.quadraticCurveTo(95, h * 0.48, 125, h * 0.25);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(42, 22, 10, 0.45)';
    ctx.lineWidth = 2;
    for (let r = 1; r <= 7; r++) {
      const rt = r / 8;
      const rx = 75 + 50 * rt * rt;
      const ry = h * (0.76 - 0.51 * rt);
      ctx.beginPath();
      ctx.moveTo(rx - 6, ry);
      ctx.lineTo(rx + 6, ry - 2);
      ctx.stroke();
    }
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + Math.sin(time * 1.5) * 0.06;
      const fx = 125 + Math.cos(ang) * 58;
      const fy = h * 0.25 + Math.sin(ang) * 26 + 8;
      ctx.strokeStyle = '#15803D';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(125, h * 0.25);
      ctx.quadraticCurveTo(125 + Math.cos(ang) * 32, h * 0.25 + Math.sin(ang) * 10 - 6, fx, fy);
      ctx.stroke();
      ctx.fillStyle = i % 2 === 0 ? '#166534' : '#15803D';
      for (let lf = 1; lf <= 5; lf++) {
        const lt = lf / 6;
        const lx = 125 + (fx - 125) * lt;
        const ly = h * 0.25 + (fy - h * 0.25) * lt - Math.sin(lt * Math.PI) * 5;
        ctx.beginPath();
        ctx.ellipse(lx, ly + 4, 2.5, 9, ang * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    // Layered rolling ocean swells with subsurface turquoise glow & frothy curling foam crests (Ref 9)
    for (let layer = 0; layer < 3; layer++) {
      const wg = ctx.createLinearGradient(0, horizonY + layer * 48, 0, h);
      wg.addColorStop(0, layer === 0 ? '#0E7490' : layer === 1 ? '#075985' : '#0C4A6E');
      wg.addColorStop(0.28, layer === 0 ? '#0369A1' : '#082F49');
      wg.addColorStop(1, '#041E30');
      ctx.fillStyle = wg;
      ctx.beginPath();
      const baseY = horizonY + 35 + layer * 55;
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 22) {
        const phase = x * 0.017 + time * (3.2 + layer) + layer * 2;
        const wy = baseY + Math.sin(phase) * 11 + Math.sin(phase * 2.1) * 3.5;
        ctx.lineTo(x, wy);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Translucent subsurface turquoise crest glow
      ctx.strokeStyle = 'rgba(45, 212, 191, 0.24)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 22) {
        const phase = x * 0.017 + time * (3.2 + layer) + layer * 2;
        const wy = baseY + 4 + Math.sin(phase) * 11 + Math.sin(phase * 2.1) * 3.5;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();

      // Frothy crest line
      ctx.strokeStyle = 'rgba(236, 254, 255, 0.48)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 22) {
        const phase = x * 0.017 + time * (3.2 + layer) + layer * 2;
        const wy = baseY + Math.sin(phase) * 11 + Math.sin(phase * 2.1) * 3.5;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
  }
}

export function drawPirateShip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  scale = 1
) {
  ctx.save();
  ctx.translate(x, y + Math.sin(time * 2.4) * 4);
  ctx.rotate(Math.cos(time * 2.1) * 0.03);
  ctx.scale(scale, scale);

  // Three-Masted Weathered Obsidian Galleon inspired by Reference 6
  const hullGrad = ctx.createLinearGradient(0, -28, 0, 22);
  hullGrad.addColorStop(0, '#303238');
  hullGrad.addColorStop(0.5, '#18181C');
  hullGrad.addColorStop(1, '#070709');
  ctx.fillStyle = hullGrad;
  ctx.beginPath();
  ctx.moveTo(-92, -32);
  ctx.lineTo(-64, -19);
  ctx.quadraticCurveTo(0, -10, 76, -24);
  ctx.lineTo(96, -29);
  ctx.quadraticCurveTo(80, 18, 56, 20);
  ctx.lineTo(-58, 20);
  ctx.quadraticCurveTo(-80, 14, -92, -32);
  ctx.closePath();
  ctx.fill();

  // Curved Horizontal Hull Wales & Weathered Plank Seams (Reference 6)
  ctx.strokeStyle = 'rgba(228, 228, 231, 0.26)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-84, -12);
  ctx.quadraticCurveTo(0, 0, 88, -14);
  ctx.moveTo(-76, 4);
  ctx.quadraticCurveTo(0, 11, 78, 3);
  ctx.stroke();

  // Tilted Bowsprit Spar, Curved Headrails & Emerald-Patina Winged Figurehead (Reference 6)
  ctx.strokeStyle = '#141210';
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.moveTo(76, -20);
  ctx.lineTo(138, -54);
  ctx.stroke();
  ctx.strokeStyle = '#3F3F46';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(74, -14);
  ctx.quadraticCurveTo(92, -16, 102, -26);
  ctx.stroke();

  // Emerald-patina winged maiden figurehead on prow
  ctx.fillStyle = '#4ADE80';
  ctx.beginPath();
  ctx.arc(95, -24, 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#22C55E';
  ctx.beginPath();
  ctx.moveTo(92, -23);
  ctx.lineTo(84, -31);
  ctx.lineTo(91, -28);
  ctx.closePath();
  ctx.fill();

  // Gunports + Protruding Dark-Iron Cannons
  for (let gp = -48; gp <= 52; gp += 18) {
    ctx.fillStyle = '#070709';
    ctx.fillRect(gp, -4, 7.5, 6.5);
    ctx.strokeStyle = 'rgba(212, 212, 216, 0.28)';
    ctx.lineWidth = 0.9;
    ctx.strokeRect(gp, -4, 7.5, 6.5);
    // Cannon muzzle tip
    ctx.fillStyle = '#3F3F46';
    ctx.fillRect(gp + 2, -2, 4, 3);
  }

  // Warm Candlelit Stern Cabin Windows & Ornate Hanging Stern Lanterns (Reference 6)
  ctx.fillStyle = 'rgba(253, 224, 71, 0.85)';
  for (let sw = -88; sw <= -74; sw += 6) {
    ctx.fillRect(sw, -22, 4, 7);
  }
  [-86, -77].forEach((lx, idx) => {
    const lanGlow = ctx.createRadialGradient(lx, -36 - idx * 2, 2, lx, -36 - idx * 2, 14);
    lanGlow.addColorStop(0, 'rgba(253, 224, 71, 0.82)');
    lanGlow.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = lanGlow;
    ctx.beginPath();
    ctx.arc(lx, -36 - idx * 2, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(lx - 1.5, -38 - idx * 2, 3, 4);
  });

  // Three Black Masts (Mizzen, Main, Fore) + Crow's Nests + Yardarms + Full Criss-Cross Ratline Shroud Grids
  const masts = [
    { mx: -48, topY: -90 },
    { mx: -4, topY: -128 },
    { mx: 42, topY: -106 },
  ];
  masts.forEach((m) => {
    ctx.fillStyle = '#18181B';
    ctx.fillRect(m.mx - 2.6, m.topY, 5.2, 112 - (m.topY + 128) * 0.15);
    // Crow's nest
    ctx.fillStyle = '#27272A';
    ctx.fillRect(m.mx - 10, m.topY + 26, 20, 4.5);
    // Horizontal Yardarm Spars
    ctx.strokeStyle = '#52525B';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(m.mx - 26, m.topY + 34);
    ctx.lineTo(m.mx + 26, m.topY + 34);
    ctx.moveTo(m.mx - 19, m.topY + 62);
    ctx.lineTo(m.mx + 19, m.topY + 62);
    ctx.stroke();

    // Shroud Ropes + Horizontal Ratline Ladder Rungs (Reference 6)
    ctx.strokeStyle = 'rgba(228, 228, 231, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(m.mx, m.topY + 28);
    ctx.lineTo(m.mx - 17, -14);
    ctx.moveTo(m.mx, m.topY + 28);
    ctx.lineTo(m.mx + 17, -14);
    ctx.moveTo(m.mx, m.topY + 28);
    ctx.lineTo(m.mx - 6, -14);
    ctx.moveTo(m.mx, m.topY + 28);
    ctx.lineTo(m.mx + 6, -14);
    for (let r = 1; r <= 6; r++) {
      const t = r / 7;
      const ry = m.topY + 28 + (-14 - (m.topY + 28)) * t;
      ctx.moveTo(m.mx - 17 * t, ry);
      ctx.lineTo(m.mx + 17 * t, ry);
    }
    ctx.stroke();
  });

  // Reefed & Billowing Weathered Charcoal Pirate Sails across all 3 masts with stitched panel ribs
  const drawSail = (sx: number, topY: number, wSail: number, hSail: number, baseCol: string) => {
    const sailG = ctx.createLinearGradient(sx, topY, sx + wSail, topY + hSail);
    sailG.addColorStop(0, shadeColorHex(baseCol, 14));
    sailG.addColorStop(1, baseCol);
    ctx.fillStyle = sailG;
    ctx.beginPath();
    ctx.moveTo(sx, topY);
    ctx.quadraticCurveTo(sx + wSail * 0.72, topY + hSail * 0.5, sx + 2, topY + hSail);
    ctx.lineTo(sx + wSail, topY + hSail - 2);
    ctx.quadraticCurveTo(sx + wSail * 1.18, topY + hSail * 0.5, sx + wSail, topY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(212, 212, 216, 0.2)';
    ctx.lineWidth = 1;
    ctx.stroke();
    // Vertical canvas seam lines
    for (let k = 1; k <= 3; k++) {
      const kx = sx + (wSail * k) / 4;
      ctx.beginPath();
      ctx.moveTo(kx, topY + 2);
      ctx.quadraticCurveTo(kx + 8, topY + hSail * 0.5, kx + 1, topY + hSail - 2);
      ctx.stroke();
    }
  };
  drawSail(-64, -56, 30, 30, '#18181B');
  drawSail(-26, -92, 44, 44, '#27272A');
  drawSail(22, -72, 36, 38, '#1F2937');

  // Fore-stay rigging & jib stays to bowsprit tip
  ctx.strokeStyle = 'rgba(228, 228, 231, 0.34)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(42, -104);
  ctx.lineTo(136, -53);
  ctx.moveTo(-4, -126);
  ctx.lineTo(130, -50);
  ctx.moveTo(-48, -88);
  ctx.lineTo(-4, -126);
  ctx.stroke();

  // Foaming ocean bow wave & dark hull reflection shadow on water
  ctx.fillStyle = 'rgba(2, 10, 14, 0.36)';
  ctx.beginPath();
  ctx.ellipse(0, 24, 72, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.8)';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-68, 19);
  ctx.quadraticCurveTo(0, 23 + Math.sin(time * 5) * 2, 82, 17);
  ctx.stroke();

  // Waving Black Jolly Roger Pennant atop mainmast
  const flagWave = Math.sin(time * 5) * 2.5;
  ctx.fillStyle = '#09090B';
  ctx.beginPath();
  ctx.moveTo(-4, -142);
  ctx.quadraticCurveTo(8, -144 + flagWave, 22, -140 - flagWave);
  ctx.lineTo(20, -128 - flagWave);
  ctx.quadraticCurveTo(8, -131 + flagWave, -4, -128);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.arc(7, -135.5 + flagWave * 0.3, 3.0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawCollectableCoin(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  isSecretRelic = false
) {
  ctx.save();
  ctx.translate(x, y + Math.sin(time * 4 + x * 0.05) * 4);
  const spinWidth = Math.max(0.25, Math.abs(Math.cos(time * 3.5 + x * 0.03)));

  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, isSecretRelic ? 26 : 18);
  glow.addColorStop(0, isSecretRelic ? 'rgba(56, 189, 248, 0.6)' : 'rgba(250, 204, 21, 0.5)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, isSecretRelic ? 26 : 18, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(spinWidth, 1);
  if (isSecretRelic) {
    const goldGrad = ctx.createLinearGradient(-12, -12, 12, 12);
    goldGrad.addColorStop(0, '#FDE047');
    goldGrad.addColorStop(1, '#B45309');
    ctx.fillStyle = goldGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 13.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#06B6D4';
    ctx.beginPath();
    ctx.moveTo(0, -8.5);
    ctx.lineTo(7, 0);
    ctx.lineTo(0, 8.5);
    ctx.lineTo(-7, 0);
    ctx.closePath();
    ctx.fill();
  } else {
    const coinGrad = ctx.createLinearGradient(-10, -10, 10, 10);
    coinGrad.addColorStop(0, '#FEF08A');
    coinGrad.addColorStop(0.5, '#FACC15');
    coinGrad.addColorStop(1, '#CA8A04');
    ctx.fillStyle = coinGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#92400E';
    ctx.fillRect(-3.2, -3.2, 6.4, 6.4);
  }
  ctx.restore();
}

// ---------------- DETAILED CURVED & SHADED PLATFORMS WITH GRASS ----------------
export function drawDetailedPlatform(
  ctx: CanvasRenderingContext2D,
  p: Platform,
  time: number,
  camX: number,
  viewW: number,
  biomeTint: 'jungle' | 'mountain' | 'forest' | 'cave' = 'jungle'
) {
  // Frustum cull horizontal platforms outside view
  if (p.x + p.w < camX - viewW || p.x > camX + viewW) return;
  const isForest = biomeTint === 'forest';

  if (p.kind === 'wall') {
    const wg = ctx.createLinearGradient(p.x, 0, p.x + p.w, 0);
    wg.addColorStop(0, '#44403C');
    wg.addColorStop(0.35, '#78716C');
    wg.addColorStop(0.75, '#57534E');
    wg.addColorStop(1, '#292524');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.w, p.h, 8);
    ctx.fill();

    // Stratified horizontal rock curves
    ctx.strokeStyle = 'rgba(28, 25, 23, 0.45)';
    ctx.lineWidth = 1.6;
    for (let ry = p.y + 32; ry < p.y + p.h - 20; ry += 42) {
      ctx.beginPath();
      ctx.moveTo(p.x + 2, ry);
      ctx.quadraticCurveTo(p.x + p.w * 0.5, ry + 5, p.x + p.w - 2, ry - 2);
      ctx.stroke();
    }

    // Clinging mossy vines & side tufts
    ctx.strokeStyle = '#15803D';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x + 9, p.y + 4);
    ctx.quadraticCurveTo(p.x + 16, p.y + p.h * 0.5, p.x + 11, p.y + p.h - 6);
    ctx.stroke();
    return;
  }

  if (p.kind === 'crumble') {
    const jitterX = p.sinking ? Math.sin(time * 48) * 1.8 : 0;
    const rx = p.x + jitterX;
    const cg = ctx.createLinearGradient(rx, p.y, rx, p.y + p.h);
    cg.addColorStop(0, '#6B6661');
    cg.addColorStop(0.3, '#57534E');
    cg.addColorStop(1, '#292524');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.roundRect(rx, p.y, p.w, p.h, [8, 8, 2, 2]);
    ctx.fill();

    // Curved mossy top rim
    ctx.fillStyle = '#4D7C0F';
    ctx.beginPath();
    ctx.roundRect(rx, p.y, p.w, 8, [8, 8, 2, 2]);
    ctx.fill();

    // Jagged dark fracture lines
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(rx + p.w * 0.25, p.y);
    ctx.lineTo(rx + p.w * 0.38, p.y + 22);
    ctx.lineTo(rx + p.w * 0.28, p.y + 46);
    ctx.lineTo(rx + p.w * 0.42, p.y + 74);
    ctx.moveTo(rx + p.w * 0.72, p.y);
    ctx.lineTo(rx + p.w * 0.6, p.y + 26);
    ctx.lineTo(rx + p.w * 0.75, p.y + 52);
    ctx.moveTo(rx + p.w * 0.38, p.y + 22);
    ctx.lineTo(rx + p.w * 0.6, p.y + 26);
    ctx.stroke();
    return;
  }

  if (p.broken) {
    // Faint crumbling ghost outline while waiting to respawn
    ctx.save();
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.28)';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.w, p.h, 8);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Stone, Moss, Branch, Cave, Loose, or One-Way Falling Rock Platform
  const jitterX = (p.loose || p.fallOnce) && (p.breakTimer || 0) > 0 && !p.falling ? Math.sin(time * 55) * 3.2 : 0;
  const jitterY = (p.loose || p.fallOnce) && (p.breakTimer || 0) > 0 && !p.falling ? Math.cos(time * 48) * 1.4 : 0;
  const drawX = p.x + jitterX;
  const drawY = p.y + jitterY;
  const isCave = p.kind === 'cave';
  const isBranch = p.kind === 'branch';

  ctx.save();
  if (p.falling) {
    const fallDist = Math.max(0, p.y - (p.baseY ?? p.y));
    ctx.globalAlpha = Math.max(0, 1 - fallDist / 420);
    ctx.translate(drawX + p.w * 0.5, drawY + p.h * 0.5);
    ctx.rotate(Math.min(0.45, fallDist * 0.0018));
    ctx.translate(-(drawX + p.w * 0.5), -(drawY + p.h * 0.5));
  }

  const bodyGrad = ctx.createLinearGradient(drawX, drawY, drawX, drawY + p.h);
  if (isCave) {
    bodyGrad.addColorStop(0, '#334155');
    bodyGrad.addColorStop(0.35, '#1E293B');
    bodyGrad.addColorStop(1, '#0B111E');
  } else if (isBranch) {
    bodyGrad.addColorStop(0, isForest ? '#4A3142' : '#784B2A');
    bodyGrad.addColorStop(0.5, isForest ? '#2C1E2E' : '#5C3A21');
    bodyGrad.addColorStop(1, isForest ? '#130D1B' : '#3B2312');
  } else if (p.fallOnce) {
    bodyGrad.addColorStop(0, '#6D5A7A');
    bodyGrad.addColorStop(0.45, '#4A3B59');
    bodyGrad.addColorStop(1, '#261D30');
  } else if (p.loose) {
    bodyGrad.addColorStop(0, '#9A6B4C');
    bodyGrad.addColorStop(0.45, '#6B442D');
    bodyGrad.addColorStop(1, '#3B2214');
  } else if (isForest) {
    // Dark Forest purple-light stone color theory: cool plum-slate shaded bedrock
    bodyGrad.addColorStop(0, '#383254');
    bodyGrad.addColorStop(0.35, '#1E1B32');
    bodyGrad.addColorStop(1, '#0A0918');
  } else {
    bodyGrad.addColorStop(0, '#64748B');
    bodyGrad.addColorStop(0.28, '#475569');
    bodyGrad.addColorStop(1, '#1E293B');
  }

  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.roundRect(drawX, drawY, p.w, p.h, p.h < 40 ? 10 : [10, 10, 0, 0]);
  ctx.fill();

  // Overhang drop shadow cast beneath top turf cap
  ctx.fillStyle = isForest ? 'rgba(12, 4, 28, 0.52)' : 'rgba(6, 12, 16, 0.34)';
  ctx.fillRect(drawX + 2, drawY + 9, p.w - 4, 5);

  if (p.loose || p.fallOnce) {
    ctx.strokeStyle = p.fallOnce ? '#C084FC' : '#F59E0B';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(drawX + p.w * 0.25, drawY);
    ctx.lineTo(drawX + p.w * 0.34, drawY + p.h * 0.65);
    ctx.moveTo(drawX + p.w * 0.68, drawY);
    ctx.lineTo(drawX + p.w * 0.58, drawY + p.h * 0.75);
    ctx.stroke();
  }

  // Staggered carved masonry block courses on stone platforms (with subtle top-bevel highlights)
  if (!isBranch && p.w > 120) {
    ctx.strokeStyle = isCave || isForest ? 'rgba(9, 10, 24, 0.58)' : 'rgba(15, 23, 42, 0.38)';
    ctx.lineWidth = 1.5;
    const startBlock = Math.max(drawX + 28, Math.floor((camX - viewW) / 56) * 56);
    const endBlock = Math.min(drawX + p.w - 16, camX + viewW);
    for (let bx = startBlock; bx < endBlock; bx += 56) {
      ctx.beginPath();
      ctx.moveTo(bx, drawY + 10);
      ctx.lineTo(bx, drawY + Math.min(p.h - 4, 38));
      ctx.stroke();
      if (p.h > 42) {
        const bx2 = Math.min(endBlock, bx + 28);
        ctx.beginPath();
        ctx.moveTo(bx2, drawY + 38);
        ctx.lineTo(bx2, drawY + Math.min(p.h - 4, 72));
        ctx.stroke();
      }
    }
    if (p.h > 40) {
      ctx.beginPath();
      ctx.moveTo(drawX + 8, drawY + 38);
      ctx.lineTo(drawX + p.w - 8, drawY + 38);
      ctx.stroke();
      ctx.strokeStyle = isForest ? 'rgba(192, 132, 252, 0.14)' : 'rgba(255, 255, 255, 0.08)';
      ctx.beginPath();
      ctx.moveTo(drawX + 8, drawY + 39.5);
      ctx.lineTo(drawX + p.w - 8, drawY + 39.5);
      ctx.stroke();
    }
  } else if (isBranch) {
    // Organic wood bark grain lines & knots on branch platforms
    ctx.strokeStyle = isForest ? 'rgba(15, 10, 25, 0.55)' : 'rgba(42, 24, 10, 0.42)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(drawX + 12, drawY + p.h * 0.55);
    ctx.quadraticCurveTo(drawX + p.w * 0.5, drawY + p.h * 0.45, drawX + p.w - 12, drawY + p.h * 0.62);
    ctx.stroke();
  }

  // Curved shaded turf / moss / rim on top (tinted amethyst-teal in Dark Forest!)
  const turfGrad = ctx.createLinearGradient(drawX, drawY, drawX, drawY + 11);
  if (isCave) {
    turfGrad.addColorStop(0, '#475569');
    turfGrad.addColorStop(1, '#1E293B');
  } else if (isForest && isBranch) {
    turfGrad.addColorStop(0, '#7E57C2');
    turfGrad.addColorStop(0.55, '#2E5A4E');
    turfGrad.addColorStop(1, '#132A24');
  } else if (isBranch) {
    turfGrad.addColorStop(0, '#65A30D');
    turfGrad.addColorStop(1, '#365314');
  } else if (p.fallOnce) {
    turfGrad.addColorStop(0, '#A855F7');
    turfGrad.addColorStop(1, '#581C87');
  } else if (isForest) {
    turfGrad.addColorStop(0, '#387A68');
    turfGrad.addColorStop(0.55, '#1D4D42');
    turfGrad.addColorStop(1, '#0F2B28');
  } else {
    turfGrad.addColorStop(0, '#22C55E');
    turfGrad.addColorStop(0.55, '#15803D');
    turfGrad.addColorStop(1, '#14532D');
  }
  ctx.fillStyle = turfGrad;
  ctx.beginPath();
  ctx.roundRect(drawX, drawY, p.w, 10, [10, 10, 3, 3]);
  ctx.fill();

  // Ambient Purple Moonlight Rim along top surface in Dark Forest
  if (isForest) {
    ctx.strokeStyle = 'rgba(216, 180, 254, 0.52)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(drawX + 6, drawY + 1);
    ctx.lineTo(drawX + p.w - 6, drawY + 1);
    ctx.stroke();
  }

  ctx.restore();
  if (p.falling) return;

  // Swaying curved grass blades & hanging moss along visible stretch
  if (!isCave) {
    const startX = Math.max(p.x + 8, Math.floor((camX - viewW) / 18) * 18);
    const endX = Math.min(p.x + p.w - 8, camX + viewW);
    ctx.strokeStyle = isForest ? '#A78BFA' : isBranch ? '#84CC16' : '#4ADE80';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (let gx = startX; gx < endX; gx += 18) {
      const sway = Math.sin(time * 2.4 + gx * 0.04) * 3.2;
      const gh = 6 + ((gx * 7) % 6);
      ctx.beginPath();
      ctx.moveTo(gx, p.y + 2);
      ctx.quadraticCurveTo(gx + sway * 0.5, p.y - gh * 0.6, gx + sway, p.y - gh);
      ctx.moveTo(gx + 5, p.y + 2);
      ctx.quadraticCurveTo(gx + 5 + sway * 0.6, p.y - (gh - 2) * 0.5, gx + 7 + sway, p.y - (gh - 2));
      ctx.stroke();

      // Occasional hanging moss drape over the front edge
      if ((gx / 18) % 3 === 0) {
        ctx.fillStyle = isForest ? '#1B4B40' : '#15803D';
        ctx.beginPath();
        ctx.moveTo(gx - 3, p.y + 8);
        ctx.quadraticCurveTo(gx + 2, p.y + 18, gx + 7, p.y + 8);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
}

export function drawDetailedArch(ctx: CanvasRenderingContext2D, a: LowArch, time: number) {
  const topY = a.y - a.h;
  // Curved carved stone lintel & hanging ivy
  const archGrad = ctx.createLinearGradient(a.x, topY, a.x, a.y);
  archGrad.addColorStop(0, '#475569');
  archGrad.addColorStop(0.6, '#334155');
  archGrad.addColorStop(1, '#1E293B');
  ctx.fillStyle = archGrad;
  ctx.beginPath();
  ctx.roundRect(a.x, topY, a.w, a.h, [12, 12, 8, 8]);
  ctx.fill();

  // Carved keystone relief
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(a.x + 8, topY + 12, a.w - 16, a.h - 24, 6);
  ctx.stroke();

  // Lush mossy canopy on top & hanging vine tendrils
  ctx.fillStyle = '#15803D';
  ctx.beginPath();
  ctx.roundRect(a.x - 6, topY, a.w + 12, 14, 7);
  ctx.fill();

  ctx.strokeStyle = '#22C55E';
  ctx.lineWidth = 2;
  for (let vx = a.x + 12; vx < a.x + a.w - 8; vx += 24) {
    const sway = Math.sin(time * 2.1 + vx) * 3;
    ctx.beginPath();
    ctx.moveTo(vx, a.y - 2);
    ctx.quadraticCurveTo(vx + sway, a.y + 8, vx + sway * 1.2, a.y + 14);
    ctx.stroke();
  }

  ctx.fillStyle = '#FACC15';
  ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SLIDE UNDER', a.x + a.w / 2, a.y - 10);
}

export function drawCheckpointShrine(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  activated: boolean,
  time: number
) {
  ctx.save();
  ctx.translate(x, y);

  // Carved stone pedestal
  const stoneGrad = ctx.createLinearGradient(-12, -38, 12, 0);
  stoneGrad.addColorStop(0, '#64748B');
  stoneGrad.addColorStop(1, '#334155');
  ctx.fillStyle = stoneGrad;
  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.lineTo(-9, -34);
  ctx.lineTo(9, -34);
  ctx.lineTo(14, 0);
  ctx.closePath();
  ctx.fill();

  // Bowl
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.ellipse(0, -35, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (activated) {
    const glow = ctx.createRadialGradient(0, -46, 3, 0, -46, 34);
    glow.addColorStop(0, 'rgba(251, 191, 36, 0.7)');
    glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -46, 34, 0, Math.PI * 2);
    ctx.fill();

    const flicker = Math.sin(time * 16) * 3;
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.moveTo(-8, -36);
    ctx.quadraticCurveTo(-5, -52, 0 + flicker * 0.4, -60 - flicker);
    ctx.quadraticCurveTo(5, -52, 8, -36);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.moveTo(-4, -36);
    ctx.quadraticCurveTo(0, -48, 0 + flicker * 0.2, -52 - flicker * 0.5);
    ctx.quadraticCurveTo(4, -46, 4, -36);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// ---------------- DETAILED COBBLESTONE MARKET VILLAGE (PROLOGUE CUTSCENE) ----------------
export function drawCobblestoneMarketBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  // Crisp sunlit blue sky & soft cumulus clouds
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.55);
  sky.addColorStop(0, '#1D70B8');
  sky.addColorStop(0.65, '#68BBE3');
  sky.addColorStop(1, '#D7ECF7');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Multi-lobed sculpted cumulus clouds with soft warm undersides
  ctx.fillStyle = 'rgba(203, 213, 225, 0.38)';
  ctx.beginPath();
  ctx.ellipse(360, 114, 104, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 253, 246, 0.92)';
  [
    [290, 96, 48],
    [340, 82, 56],
    [398, 94, 46],
    [540, 112, 44],
    [584, 118, 32],
  ].forEach(([cx, cy, r]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  });

  // Distant village spire
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.moveTo(150, 210);
  ctx.lineTo(175, 72);
  ctx.lineTo(202, 210);
  ctx.closePath();
  ctx.fill();

  // Perspective cobblestone village street
  const roadGrad = ctx.createLinearGradient(0, 350, 0, h);
  roadGrad.addColorStop(0, '#5B5046');
  roadGrad.addColorStop(0.5, '#7A6B5C');
  roadGrad.addColorStop(1, '#3D342C');
  ctx.fillStyle = roadGrad;
  ctx.fillRect(0, 355, w, h - 355);

  // Individual shaded cobblestones
  for (let row = 0; row < 8; row++) {
    const ry = 365 + row * 24;
    const stoneW = 24 + row * 5;
    const stoneH = 12 + row * 2;
    for (let cx = (row % 2) * 18; cx < w + 40; cx += stoneW + 6) {
      const sunLit = cx > 300 && cx < 720;
      ctx.fillStyle = sunLit ? (row % 2 === 0 ? '#A59582' : '#968572') : '#52473D';
      ctx.beginPath();
      ctx.roundRect(cx, ry, stoneW, stoneH, 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(24, 19, 15, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }

  // Row of quaint stone & timber village cottages (left, center, right)
  const cottages = [
    { x: 30, y: 120, bw: 210, bh: 245, gableY: 45, wall: '#8F877B', roof: '#9C4221' },
    { x: 260, y: 95, bw: 240, bh: 270, gableY: 18, wall: '#A89F91', roof: '#85361B' },
    { x: 525, y: 75, bw: 440, bh: 290, gableY: 0, wall: '#8B949E', roof: '#7C2D12' },
  ];

  cottages.forEach((c, idx) => {
    // Stone cottage body
    const wallGrad = ctx.createLinearGradient(c.x, c.y, c.x + c.bw, c.y + c.bh);
    wallGrad.addColorStop(0, c.wall);
    wallGrad.addColorStop(1, '#57534E');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(c.x, c.y, c.bw, c.bh);

    // Gabled terracotta shingled roof
    ctx.fillStyle = c.roof;
    ctx.beginPath();
    ctx.moveTo(c.x - 12, c.y + 8);
    ctx.quadraticCurveTo(c.x + c.bw * 0.5, c.gableY - 12, c.x + c.bw + 12, c.y + 8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#E7D5AE';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Arched mullioned windows with flower boxes
    const winCount = idx === 2 ? 3 : 2;
    for (let wi = 0; wi < winCount; wi++) {
      const wx = c.x + 28 + wi * (c.bw / winCount);
      const wy = c.y + 52;
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.roundRect(wx, wy, 44, 58, [18, 18, 2, 2]);
      ctx.fill();
      ctx.strokeStyle = '#E7D5AE';
      ctx.lineWidth = 3;
      ctx.stroke();
      // Window mullions
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(wx + 22, wy + 2);
      ctx.lineTo(wx + 22, wy + 56);
      ctx.moveTo(wx + 2, wy + 28);
      ctx.lineTo(wx + 42, wy + 28);
      ctx.stroke();

      // Overflowing orange-flower planter box
      ctx.fillStyle = '#5C3A21';
      ctx.fillRect(wx - 6, wy + 56, 56, 13);
      ctx.fillStyle = '#15803D';
      ctx.beginPath();
      ctx.ellipse(wx + 22, wy + 54, 28, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#EA580C';
      for (let fl = 0; fl < 5; fl++) {
        ctx.beginPath();
        ctx.arc(wx + 4 + fl * 9, wy + 50 + (fl % 2) * 3, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });

  // Glowing shop doorway & carved wooden merchant sign on right
  ctx.fillStyle = '#29180D';
  ctx.beginPath();
  ctx.roundRect(745, 225, 115, 140, [8, 8, 0, 0]);
  ctx.fill();
  // Warm interior lantern glow
  const doorGlow = ctx.createRadialGradient(802, 285, 8, 802, 285, 72);
  doorGlow.addColorStop(0, 'rgba(251, 191, 36, 0.55)');
  doorGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = doorGlow;
  ctx.fillRect(745, 225, 115, 140);

  // Wooden Merchant Signboard
  ctx.fillStyle = '#3B281B';
  ctx.beginPath();
  ctx.roundRect(732, 186, 140, 26, 4);
  ctx.fill();
  ctx.strokeStyle = '#D99B26';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#FDE68A';
  ctx.font = '700 11px "Cinzel", serif';
  ctx.textAlign = 'center';
  ctx.fillText('SPICE & RELICS', 802, 203);

  // Colorful Striped Market Awning (red, sky blue, cream, golden ochre)
  const stripeColors = ['#C2410C', '#FDE68A', '#0EA5E9', '#E7D5AE', '#DC2626', '#38BDF8', '#D97706', '#FEF3C7'];
  const awningStartX = 330;
  const awningW = 360;
  const stripeW = awningW / stripeColors.length;
  stripeColors.forEach((col, i) => {
    const sx = awningStartX + i * stripeW;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(sx + 18, 178);
    ctx.lineTo(sx + stripeW + 18, 178);
    ctx.lineTo(sx + stripeW, 238);
    ctx.quadraticCurveTo(sx + stripeW * 0.5, 248, sx, 238);
    ctx.closePath();
    ctx.fill();
  });

  // Merchant Wooden Display Table + Wares (herbs, bread baskets, brass scales)
  ctx.fillStyle = '#5C3A21';
  ctx.fillRect(365, 305, 230, 14);
  ctx.fillRect(380, 319, 14, 52);
  ctx.fillRect(566, 319, 14, 52);

  // Woven herb & produce baskets on table
  ['#16A34A', '#D97706', '#DC2626', '#22C55E'].forEach((col, i) => {
    const bx = 395 + i * 44;
    ctx.fillStyle = '#92400E';
    ctx.beginPath();
    ctx.arc(bx, 303, 14, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(bx, 298, 12, Math.PI, 0);
    ctx.fill();
  });

  // Brass Merchant Scales on the stall
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(575, 305);
  ctx.lineTo(575, 275);
  ctx.moveTo(560, 281);
  ctx.lineTo(590, 281);
  ctx.stroke();

  // Stacked Apple Pyramid in barrel on foreground left (from image 1!)
  ctx.fillStyle = '#5C3A21';
  ctx.beginPath();
  ctx.roundRect(105, 325, 75, 65, 6);
  ctx.fill();
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4 - row; col++) {
      ctx.fillStyle = (row + col) % 2 === 0 ? '#DC2626' : '#EA580C';
      ctx.beginPath();
      ctx.arc(118 + row * 8 + col * 16, 322 - row * 12, 8.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Festive bunting pennants strung across village cottages & glowing street lantern
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(190, 140);
  ctx.quadraticCurveTo(440, 185, 700, 130);
  ctx.stroke();
  const penCols = ['#EF4444', '#FACC15', '#38BDF8', '#22C55E', '#F97316'];
  for (let p = 0; p < 12; p++) {
    const pt = p / 11;
    const px = 195 + pt * 500;
    const py = 140 + Math.sin(pt * Math.PI) * 28 + Math.sin(time * 3 + p) * 2;
    ctx.fillStyle = penCols[p % penCols.length];
    ctx.beginPath();
    ctx.moveTo(px - 6, py);
    ctx.lineTo(px + 6, py);
    ctx.lineTo(px, py + 12);
    ctx.closePath();
    ctx.fill();
  }

  // Sunlit foreground tree leaves upper-left & warm sunlight shafts
  const beamGrad = ctx.createLinearGradient(0, 0, 520, 420);
  beamGrad.addColorStop(0, 'rgba(254, 240, 138, 0.28)');
  beamGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(240, 0);
  ctx.lineTo(640, h);
  ctx.lineTo(180, h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#2B4C1E';
  for (let i = 0; i < 7; i++) {
    const sway = Math.sin(time * 1.4 + i) * 3;
    ctx.beginPath();
    ctx.ellipse(30 + i * 26 + sway, 20 + (i % 3) * 28, 38, 18, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---------------- CONTINUOUS MOUNTAIN CLIFF COLUMN BACKING (CHAPTER 2) ----------------
export function drawCliffColumnBacking(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  time: number
) {
  ctx.save();
  const cliffGrad = ctx.createLinearGradient(x, y, x + w, y);
  cliffGrad.addColorStop(0, '#1B231D');
  cliffGrad.addColorStop(0.22, '#2F3B31');
  cliffGrad.addColorStop(0.55, '#3E4B3E');
  cliffGrad.addColorStop(0.85, '#252E27');
  cliffGrad.addColorStop(1, '#141B16');

  ctx.fillStyle = cliffGrad;
  ctx.beginPath();
  ctx.roundRect(x - 36, y - 24, w + 72, h + 64, 34);
  ctx.fill();

  // Sunlit cliff rim specular edge
  ctx.strokeStyle = 'rgba(190, 242, 100, 0.16)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Horizontal canyon rock strata & mossy cliff shelves
  ctx.strokeStyle = 'rgba(10, 14, 11, 0.42)';
  ctx.lineWidth = 2.2;
  for (let sy = y + 70; sy < y + h; sy += 135) {
    ctx.beginPath();
    ctx.moveTo(x - 24, sy);
    ctx.quadraticCurveTo(x + w * 0.5, sy + 16, x + w + 24, sy - 8);
    ctx.stroke();

    // Hanging jungle fern tuft on cliff edge
    const sway = Math.sin(time * 1.8 + sy * 0.02) * 3;
    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.ellipse(x - 22 + sway, sy + 4, 18, 8, -0.35, 0, Math.PI * 2);
    ctx.ellipse(x + w + 22 - sway, sy - 4, 18, 8, 0.35, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---------------- ROCK-CLIMBING BOULDER CLIFF (ASTRO'S PLAYROOM / REFERENCE STYLE) ----------------
export function drawClimbingBoulderWall(
  ctx: CanvasRenderingContext2D,
  wall: ClimbingBoulderWall,
  time: number,
  activeHoldId?: string | null,
  targetHoldIds?: Set<string>
) {
  ctx.save();

  // Photoreal sculpted boulder mass with wet rock specular highlight & deep ambient occlusion shadow
  const rockGrad = ctx.createRadialGradient(
    wall.x + wall.w * 0.36,
    wall.y + wall.h * 0.25,
    24,
    wall.x + wall.w * 0.52,
    wall.y + wall.h * 0.52,
    wall.h * 0.78
  );
  rockGrad.addColorStop(0, '#6B7468');
  rockGrad.addColorStop(0.45, '#464E44');
  rockGrad.addColorStop(0.82, '#2B312B');
  rockGrad.addColorStop(1, '#181C18');

  ctx.fillStyle = rockGrad;
  ctx.beginPath();
  ctx.roundRect(wall.x, wall.y, wall.w, wall.h, [42, 42, 20, 20]);
  ctx.fill();

  // Wet stone specular rim along upper-left lit face
  ctx.strokeStyle = 'rgba(217, 249, 157, 0.16)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Stratified rock fracture crevices & moss pockets
  ctx.strokeStyle = 'rgba(12, 16, 13, 0.5)';
  ctx.lineWidth = 2.4;
  for (let sy = wall.y + 64; sy < wall.y + wall.h - 40; sy += 84) {
    ctx.beginPath();
    ctx.moveTo(wall.x + 16, sy);
    ctx.quadraticCurveTo(wall.x + wall.w * 0.5, sy + 18, wall.x + wall.w - 16, sy - 6);
    ctx.stroke();
  }

  // Trailing golden jungle roots & hanging lianas across rock face (like Astro's Playroom & reference image)
  ctx.strokeStyle = '#CA8A04';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(wall.x - 14, wall.y + 18);
  ctx.quadraticCurveTo(wall.x + wall.w * 0.45, wall.y + 42, wall.x + wall.w + 14, wall.y + 14);
  ctx.stroke();

  // Animated swaying fern & moss clusters along sides and top crest
  for (let i = 0; i < 6; i++) {
    const vx = wall.x + 24 + i * ((wall.w - 48) / 5);
    const sway = Math.sin(time * 2 + i) * 3;
    ctx.fillStyle = i % 2 === 0 ? '#15803D' : '#166534';
    ctx.beginPath();
    ctx.ellipse(vx + sway, wall.y + 10, 24, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4ADE80';
    ctx.beginPath();
    ctx.ellipse(vx - 4 + sway, wall.y + 5, 11, 6, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rock-Climbing Holds (permanent gold/cyan, loose crumbling orange, one-way falling violet, & directional target prompts)
  wall.holds.forEach((hold) => {
    if (hold.falling) {
      const fallDist = Math.max(0, hold.y - (hold.baseY ?? hold.y));
      const alpha = Math.max(0, 1 - fallDist / 340);
      if (alpha <= 0.02) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(hold.x, hold.y);
      ctx.rotate(fallDist * 0.015);
      ctx.fillStyle = '#581C87';
      ctx.beginPath();
      ctx.ellipse(0, 0, 15, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (hold.broken) {
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(hold.x, hold.y, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      return;
    }

    const shake = hold.loose && (hold.breakTimer || 0) > 0 ? Math.sin(time * 60) * 3.5 : 0;
    const hx = hold.x + shake;
    const hy = hold.y + (hold.loose && (hold.breakTimer || 0) > 0 ? Math.cos(time * 52) * 1.8 : 0);
    const isActive = activeHoldId === hold.id;
    const isNextTarget = targetHoldIds?.has(hold.id) ?? false;

    if (isActive || isNextTarget || hold.loose || hold.fallOnce) {
      const pulseR = isNextTarget ? 29 + Math.sin(time * 7) * 4 : 24;
      const halo = ctx.createRadialGradient(hx, hy, 2, hx, hy, pulseR);
      halo.addColorStop(
        0,
        isNextTarget
          ? 'rgba(56, 189, 248, 0.82)'
          : hold.fallOnce
          ? 'rgba(192, 132, 252, 0.58)'
          : hold.loose
          ? 'rgba(249, 115, 22, 0.58)'
          : 'rgba(56, 189, 248, 0.55)'
      );
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(hx, hy, pulseR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Hold carved stone socket & glowing grip crystal
    const hg = ctx.createRadialGradient(hx - 3, hy - 4, 2, hx, hy, 16);
    if (hold.fallOnce) {
      hg.addColorStop(0, '#E9D5FF');
      hg.addColorStop(0.55, '#9333EA');
      hg.addColorStop(1, '#3B0764');
    } else if (hold.loose) {
      hg.addColorStop(0, '#FDBA74');
      hg.addColorStop(0.55, '#EA580C');
      hg.addColorStop(1, '#7C2D12');
    } else {
      hg.addColorStop(0, '#FEF08A');
      hg.addColorStop(0.55, '#EAB308');
      hg.addColorStop(1, '#854D0E');
    }
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.ellipse(hx, hy, 15.5, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (hold.loose || hold.fallOnce) {
      ctx.strokeStyle = '#1E1B18';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(hx - 6, hy - 5);
      ctx.lineTo(hx + 1, hy + 1);
      ctx.lineTo(hx + 7, hy - 3);
      ctx.stroke();
    } else {
      ctx.fillStyle = isActive || isNextTarget ? '#38BDF8' : '#E0F2FE';
      ctx.beginPath();
      ctx.arc(hx, hy - 1, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }

    if (isNextTarget) {
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(hx, hy, 20, 14, 0, 0, Math.PI * 2);
      ctx.stroke();

      const label = hold.side === 'left' ? '← LEFT' : hold.side === 'right' ? 'RIGHT →' : '↑ BOTH';
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.beginPath();
      ctx.roundRect(hx - 25, hy - 30, 50, 16, 4);
      ctx.fill();
      ctx.fillStyle = '#BAE6FD';
      ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, hx, hy - 19);
    }
  });

  ctx.restore();
}

// ---------------- CLIFF-MOUNTED HORIZONTAL CLIMBING BAR (EASY-GRAB) ----------------
export function drawSwingBar(
  ctx: CanvasRenderingContext2D,
  bar: SwingBar,
  time: number,
  isGrabbed: boolean,
  inCatchRange = false
) {
  ctx.save();
  const bx = bar.x;
  const by = bar.y;

  // Iron & bronze cliff piton brackets anchored straight into the rock wall behind the bar
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.roundRect(bx - bar.width * 0.5 - 6, by - 12, 12, 24, 3);
  ctx.roundRect(bx + bar.width * 0.5 - 6, by - 12, 12, 24, 3);
  ctx.fill();

  // Generous cyan/gold catch aura showing players can leap & catch easily
  const pulse = (inCatchRange ? 54 : 42) + Math.sin(time * 5) * 4;
  const halo = ctx.createRadialGradient(bx, by, 6, bx, by, pulse);
  halo.addColorStop(0, isGrabbed || inCatchRange ? 'rgba(56, 189, 248, 0.65)' : 'rgba(250, 204, 21, 0.4)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(bx, by, pulse, 0, Math.PI * 2);
  ctx.fill();

  // Heavy gold-bronze climbing bar
  const barGrad = ctx.createLinearGradient(bx - bar.width / 2, by - 6, bx - bar.width / 2, by + 6);
  barGrad.addColorStop(0, '#FEF08A');
  barGrad.addColorStop(0.5, '#D97706');
  barGrad.addColorStop(1, '#78350F');
  ctx.fillStyle = barGrad;
  ctx.beginPath();
  ctx.roundRect(bx - bar.width / 2, by - 5.5, bar.width, 11, 5.5);
  ctx.fill();

  // Gold end-caps & specular highlight line
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(bx - bar.width * 0.46, by, 6.5, 0, Math.PI * 2);
  ctx.arc(bx + bar.width * 0.46, by, 6.5, 0, Math.PI * 2);
  ctx.fill();

  if (inCatchRange && !isGrabbed) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.beginPath();
    ctx.roundRect(bx - 42, by - 32, 84, 16, 4);
    ctx.fill();
    ctx.fillStyle = '#BAE6FD';
    ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('↑ BAR [SPACE / W]', bx, by - 21);
  }

  ctx.restore();
}

// ---------------- CLIFF-MOUNTED ROTATING (AND SLIDING) SPIN DISC ----------------
export function drawCliffSpinDisc(
  ctx: CanvasRenderingContext2D,
  disc: CliffSpinDisc,
  time: number,
  activeGripIdx: number | null,
  inReach = false
) {
  ctx.save();

  // Carved slide rail on rock cliff if this spinning disc slides side to side
  if (disc.slideRange > 0) {
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(disc.baseX - disc.slideRange, disc.y);
    ctx.lineTo(disc.baseX + disc.slideRange, disc.y);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Ambient catch aura around spinning wheel
  const auraR = disc.radius * (inReach ? 1.55 : 1.32);
  const aura = ctx.createRadialGradient(disc.x, disc.y, disc.radius * 0.4, disc.x, disc.y, auraR);
  aura.addColorStop(0, activeGripIdx !== null || inReach ? 'rgba(56, 189, 248, 0.38)' : 'rgba(250, 204, 21, 0.16)');
  aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(disc.x, disc.y, auraR, 0, Math.PI * 2);
  ctx.fill();

  // Rotating circular cliff wheel
  ctx.save();
  ctx.translate(disc.x, disc.y);
  ctx.rotate(disc.angle);

  const stoneGrad = ctx.createRadialGradient(-disc.radius * 0.28, -disc.radius * 0.28, 6, 0, 0, disc.radius);
  stoneGrad.addColorStop(0, '#8A948A');
  stoneGrad.addColorStop(0.55, '#4A544C');
  stoneGrad.addColorStop(1, '#1E2420');
  ctx.fillStyle = stoneGrad;
  ctx.beginPath();
  ctx.arc(0, 0, disc.radius, 0, Math.PI * 2);
  ctx.fill();

  // Carved radial stone spokes & mossy segments
  ctx.strokeStyle = 'rgba(12, 17, 14, 0.6)';
  ctx.lineWidth = 2.6;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
    ctx.lineTo(Math.cos(a) * (disc.radius - 5), Math.sin(a) * (disc.radius - 5));
    ctx.stroke();
  }

  // Central bronze axle hub
  const hubGrad = ctx.createRadialGradient(-3, -3, 2, 0, 0, 15);
  hubGrad.addColorStop(0, '#FDE047');
  hubGrad.addColorStop(0.6, '#B45309');
  hubGrad.addColorStop(1, '#451A03');
  ctx.fillStyle = hubGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();

  // Outer stone rim
  ctx.strokeStyle = activeGripIdx !== null ? '#38BDF8' : '#94A3B8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, disc.radius - 1.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Perimeter glowing climbing handholds that rotate around the wheel with the player
  disc.gripOffsets.forEach((offset, idx) => {
    const a = disc.angle + offset;
    const gx = disc.x + Math.cos(a) * disc.radius;
    const gy = disc.y + Math.sin(a) * disc.radius;
    const isGrabbed = activeGripIdx === idx;

    const gg = ctx.createRadialGradient(gx - 2, gy - 2, 2, gx, gy, 13);
    gg.addColorStop(0, isGrabbed ? '#BAE6FD' : '#FEF08A');
    gg.addColorStop(0.55, isGrabbed ? '#0284C7' : '#EAB308');
    gg.addColorStop(1, isGrabbed ? '#082F49' : '#854D0E');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.arc(gx, gy, isGrabbed ? 12 : 10.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isGrabbed ? '#FFFFFF' : '#38BDF8';
    ctx.beginPath();
    ctx.arc(gx, gy, 3.8, 0, Math.PI * 2);
    ctx.fill();
  });

  if (inReach && activeGripIdx === null) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.beginPath();
    ctx.roundRect(disc.x - 46, disc.y - disc.radius - 26, 92, 16, 4);
    ctx.fill();
    ctx.fillStyle = '#BAE6FD';
    ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('↑ SPIN DISC [SPACE]', disc.x, disc.y - disc.radius - 15);
  } else if (activeGripIdx !== null) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.beginPath();
    ctx.roundRect(disc.x - 52, disc.y - disc.radius - 28, 104, 16, 4);
    ctx.fill();
    ctx.fillStyle = '#FDE68A';
    ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LEAP OFF [SPACE / W]', disc.x, disc.y - disc.radius - 17);
  }

  // Subtle curved rotation arrow hint
  const spinDir = Math.sign(disc.rotSpeed) || 1;
  const arrowAngle = Math.sin(time * 2) * 0.25 - Math.PI * 0.5;
  const ax = disc.x + Math.cos(arrowAngle) * (disc.radius * 0.58);
  const ay = disc.y + Math.sin(arrowAngle) * (disc.radius * 0.58);
  ctx.fillStyle = 'rgba(224, 242, 254, 0.65)';
  ctx.beginPath();
  ctx.arc(ax, ay, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(disc.x, disc.y, disc.radius * 0.58, arrowAngle, arrowAngle + spinDir * 0.7, spinDir < 0);
  ctx.stroke();

  ctx.restore();
}
