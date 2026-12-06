import React, { useEffect, useRef, useState } from 'react';
import {
  drawCanoeWithHero,
  drawCaveCreature,
  drawClimbingInsect,
  drawHero,
  drawParrot,
  drawSabreTiger,
  drawTreasureChest,
} from '../engine/characterRenderer';
import {
  drawBeachAndOceanBackdrop,
  drawCheckpointShrine,
  drawCliffColumnBacking,
  drawCliffSpinDisc,
  drawClimbingBoulderWall,
  drawCollectableCoin,
  drawDarkForestBackdrop,
  drawDetailedArch,
  drawDetailedPlatform,
  drawJungleRuinsBackdrop,
  drawMountainPeakBackdrop,
  drawSwingBar,
} from '../engine/environmentRenderer';
import {
  CheckpointShrine,
  createLevel1Data,
  createLevel2Data,
  createLevel3CaveData,
  createLevel3ForestData,
  Platform,
} from '../engine/levelData';
import { CharacterPose, OutfitConfig, ParrotState, PlayerStats } from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import { Anchor, Compass, MessageCircle, Shield, Sword } from 'lucide-react';

export type PlayableMode = 'LEVEL_1' | 'LEVEL_2' | 'LEVEL_3' | 'LEVEL_3_CAVE' | 'LEVEL_3_CANOE';

interface LevelPlayCanvasProps {
  mode: PlayableMode;
  outfit: OutfitConfig;
  stats: PlayerStats;
  parrot: ParrotState;
  onUpdateStats: (updater: (prev: PlayerStats) => PlayerStats) => void;
  onParrotMeet: () => void;
  onOpenParrotTrainer: () => void;
  onLevelComplete: () => void;
  onGameOver: (reason: string) => void;
}

interface DriftObstacle {
  x: number;
  y: number;
  kind: 'log' | 'reef';
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  grav: number;
}

export const LevelPlayCanvas: React.FC<LevelPlayCanvasProps> = ({
  mode,
  outfit,
  stats,
  parrot,
  onUpdateStats,
  onParrotMeet,
  onOpenParrotTrainer,
  onLevelComplete,
  onGameOver,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [whisperClock, setWhisperClock] = useState(0); // 0..240s visual progression in Level 3

  // Keep latest props & callbacks in refs so state updates never restart the level loop
  const statsRef = useRef(stats);
  statsRef.current = stats;
  const outfitRef = useRef(outfit);
  outfitRef.current = outfit;
  const parrotRef = useRef(parrot);
  parrotRef.current = parrot;
  const onUpdateStatsRef = useRef(onUpdateStats);
  onUpdateStatsRef.current = onUpdateStats;
  const onParrotMeetRef = useRef(onParrotMeet);
  onParrotMeetRef.current = onParrotMeet;
  const onOpenParrotTrainerRef = useRef(onOpenParrotTrainer);
  onOpenParrotTrainerRef.current = onOpenParrotTrainer;
  const onLevelCompleteRef = useRef(onLevelComplete);
  onLevelCompleteRef.current = onLevelComplete;
  const onGameOverRef = useRef(onGameOver);
  onGameOverRef.current = onGameOver;

  const [isClimbingCliff, setIsClimbingCliff] = useState(false);
  const isClimbingCliffRef = useRef(false);
  const keysRef = useRef<Record<string, boolean>>({});
  const climbHoldRef = useRef<'left' | 'right' | 'both' | null>(null);
  const actionQueueRef = useRef<{
    jump: boolean;
    grapple: boolean;
    attack: boolean;
    row: boolean;
    climbLeft: boolean;
    climbRight: boolean;
    climbBoth: boolean;
  }>({
    jump: false,
    grapple: false,
    attack: false,
    row: false,
    climbLeft: false,
    climbRight: false,
    climbBoth: false,
  });

  const showBanner = (msg: string, ms = 3200) => {
    setBannerMsg(msg);
    setTimeout(() => {
      setBannerMsg((cur) => (cur === msg ? null : cur));
    }, ms);
  };

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        const activeTag = document.activeElement?.tagName;
        if (activeTag !== 'INPUT' && activeTag !== 'TEXTAREA') {
          e.preventDefault();
        }
      }
      const k = e.key.toLowerCase();
      if (!keysRef.current[k]) {
        if (k === ' ') actionQueueRef.current.jump = true;
        if (k === 'w' || k === 'arrowup') {
          actionQueueRef.current.climbBoth = true;
          if (!isClimbingCliffRef.current) actionQueueRef.current.jump = true;
        }
        if (k === 'a' || k === 'arrowleft') actionQueueRef.current.climbLeft = true;
        if (k === 'd' || k === 'arrowright') actionQueueRef.current.climbRight = true;
        if (k === 'e') actionQueueRef.current.grapple = true;
        if (k === 'f') actionQueueRef.current.attack = true;
        if (k === 't' && parrotRef.current.met) onOpenParrotTrainerRef.current();
      }
      keysRef.current[k] = true;
    };
    const up = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let globalTime = 0;
    let finished = false;

    // Load level data
    const l1 = mode === 'LEVEL_1' ? createLevel1Data() : null;
    const l2 = mode === 'LEVEL_2' ? createLevel2Data() : null;
    const l3f = mode === 'LEVEL_3' ? createLevel3ForestData() : null;
    const l3c = mode === 'LEVEL_3_CAVE' ? createLevel3CaveData() : null;

    // Player physics state
    const player = {
      x: l2 ? l2.startX : 120,
      y: l2 ? l2.startY : 470,
      vx: 0,
      vy: 0,
      facing: 1 as 1 | -1,
      grounded: false,
      coyoteTimer: 0,
      jumpBuffer: 0,
      wallSide: 0 as -1 | 0 | 1,
      lastWallSide: 0 as -1 | 0 | 1,
      wallGraceTimer: 0,
      sliding: 0,
      invuln: 0,
      attackTimer: 0,
      grappleTarget: null as { x: number; y: number; ropeLen: number } | null,
      swingBar: null as { id: string; x: number; y: number; angle: number; angVel: number } | null,
      barCooldown: 0,
      spinningDisc: null as { id: string; gripIndex: number } | null,
      discCooldown: 0,
      climbingWall: null as string | null,
      activeHoldId: null as string | null,
      nextHoldId: null as string | null,
      climbTargetX: l2 ? l2.startX : 120,
      climbTargetY: l2 ? l2.startY : 470,
      climbLeftReach: 0,
      climbRightReach: 0,
      climbReleaseCooldown: 0,
      climbStepCooldown: 0,
      climbWrongTimer: 0,
      climbHintText: '',
      ledgeGrab: null as {
        plat: Platform;
        x: number;
        y: number;
        mantleX: number;
        facing: 1 | -1;
        holdTime: number;
      } | null,
      ledgeCooldown: 0,
      pose: 'idle' as CharacterPose,
      checkpointX: l2 ? l2.startX : 120,
      checkpointY: l2 ? l2.startY : 470,
    };

    const particles: Particle[] = [];
    const spawnBurst = (
      px: number,
      py: number,
      count: number,
      color: string,
      speed = 130,
      grav = 240,
      size = 3.2
    ) => {
      if (particles.length > 200) particles.splice(0, particles.length - 160);
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = speed * (0.35 + Math.random() * 0.8);
        particles.push({
          x: px,
          y: py,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - speed * 0.25,
          life: 0.35 + Math.random() * 0.4,
          maxLife: 0.75,
          size: size * (0.7 + Math.random() * 0.6),
          color,
          grav,
        });
      }
    };
    let footstepTimer = 0;
    let ambientTimer = 0;

    // Level 1 Sabre-toothed tiger pursuit
    const tiger = {
      x: -110,
      y: 470,
      slowTimer: 0,
    };

    // Level 3 whisper & hunger
    let forestElapsed = 0;
    let hungerTimer = 0;
    let parrotSpeakCooldown = 3.5;
    let activeParrotBubble = '';
    let parrotBubbleTimer = 0;
    let handledSpokenId = parrotRef.current.lastSpokenId;
    const seenMurals = new Set<number>();

    // Canoe Chase state
    const canoe = {
      progress: 0, // 0..100%
      laneY: 390,
      speed: 140,
      rowPulse: 0,
      shipDist: 520,
      obstacles: [] as DriftObstacle[],
      spawnTimer: 1.4,
    };

    // Camera with smooth zoom-in / zoom-out
    const cam = {
      x: player.x + 150,
      y: player.y - 110,
      zoom: 1.0,
      shake: 0,
    };

    if (mode === 'LEVEL_1') showBanner('Outrun the Sabre-Toothed Tiger! Pace accelerates—jump hurdles & slide arches!');
    if (mode === 'LEVEL_2') showBanner('Scale the Jungle Cliff! Climb Holds, ride Spinning Discs, catch Wall Bars & Grapple [E]!');
    if (mode === 'LEVEL_3') showBanner('Explore the Dark Forest! Forage food, avoid nettles & listen to whispers.');
    if (mode === 'LEVEL_3_CAVE') showBanner('Shadow Cave: Survive hidden traps and uncover your forgotten past.');
    if (mode === 'LEVEL_3_CANOE') showBanner('Chapter 4 · Pirate Shore — Row fiercely [Space / A / D] to chase the Pirate Galleon!');

    const damagePlayer = (amount: number, knockX = -140, knockY = -220, reason = 'You succumbed to the jungle hazards.') => {
      if (player.invuln > 0 || finished) return;
      soundEngine.playHurt();
      player.invuln = 1.25;
      player.vx = knockX;
      player.vy = knockY;
      cam.shake = 10;
      onUpdateStatsRef.current((prev) => {
        const nextHp = Math.max(0, prev.hp - amount);
        if (nextHp <= 0 && !finished) {
          finished = true;
          setTimeout(() => onGameOverRef.current(reason), 250);
        }
        return { ...prev, hp: nextHp };
      });
    };

    const loop = (now: number) => {
      const dt = Math.min(0.045, (now - lastTime) / 1000);
      lastTime = now;
      globalTime += dt;

      if (finished) return;

      const keys = keysRef.current;
      const act = actionQueueRef.current;
      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(loop);
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafId = requestAnimationFrame(loop);
        return;
      }

      const W = canvas.width;
      const H = canvas.height;

      // -------------------- CANOE CHASE LOOP --------------------
      if (mode === 'LEVEL_3_CANOE') {
        const up = keys['w'] || keys['arrowup'];
        const down = keys['s'] || keys['arrowdown'];
        const rowPress = act.jump || act.row || keys['a'] || keys['d'] || keys['arrowright'] || keys['arrowleft'];
        if (act.jump || act.row) {
          canoe.rowPulse = 1.0;
          soundEngine.playPaddle();
          spawnBurst(245, canoe.laneY + 8, 9, '#E0F2FE', 110, 260, 3);
        } else if (rowPress) {
          canoe.rowPulse = Math.max(canoe.rowPulse, 0.58);
          if (Math.random() < 0.25) {
            spawnBurst(242, canoe.laneY + 8, 2, '#BAE6FD', 70, 180, 2.5);
          }
        }
        act.jump = false;
        act.row = false;

        canoe.rowPulse = Math.max(0, canoe.rowPulse - dt * 1.35);
        const speed = 145 + canoe.rowPulse * 215;
        canoe.speed += (speed - canoe.speed) * dt * 4;
        canoe.progress = Math.min(100, canoe.progress + (canoe.speed / 280) * dt * 1.25);
        canoe.shipDist = Math.max(180, 560 - canoe.progress * 3.4);

        if (up) canoe.laneY -= 195 * dt;
        if (down) canoe.laneY += 195 * dt;
        canoe.laneY = Math.max(330, Math.min(505, canoe.laneY));

        canoe.spawnTimer -= dt;
        if (canoe.spawnTimer <= 0) {
          canoe.spawnTimer = 0.9 + Math.random() * 0.7;
          canoe.obstacles.push({
            x: W + 90,
            y: 345 + Math.random() * 155,
            kind: Math.random() < 0.55 ? 'log' : 'reef',
          });
        }

        canoe.obstacles.forEach((ob) => {
          ob.x -= canoe.speed * dt;
          if (Math.abs(ob.x - 260) < 48 && Math.abs(ob.y - canoe.laneY) < 22 && player.invuln <= 0) {
            player.invuln = 1.1;
            cam.shake = 9;
            canoe.speed = 90;
            spawnBurst(260, canoe.laneY, 14, '#E0F2FE', 150, 280, 3.6);
            damagePlayer(15, 0, 0, 'Your canoe capsized in the reef swells!');
          }
        });
        canoe.obstacles = canoe.obstacles.filter((ob) => ob.x > -100);
        if (player.invuln > 0) player.invuln -= dt;

        for (let i = particles.length - 1; i >= 0; i--) {
          const pt = particles[i];
          pt.life -= dt;
          pt.x += (pt.vx - canoe.speed * 0.4) * dt;
          pt.y += pt.vy * dt;
          pt.vy += pt.grav * dt;
          if (pt.life <= 0) particles.splice(i, 1);
        }

        // Render Canoe Chase with subtle zoom-in on rowing bursts
        const targetZoom = 1.0 + canoe.rowPulse * 0.08;
        cam.zoom += (targetZoom - cam.zoom) * dt * 3;
        cam.shake = Math.max(0, cam.shake - dt * 20);

        ctx.clearRect(0, 0, W, H);
        ctx.save();
        ctx.translate(W / 2 + (Math.random() - 0.5) * cam.shake, H / 2 + (Math.random() - 0.5) * cam.shake);
        ctx.scale(cam.zoom, cam.zoom);
        ctx.translate(-W / 2, -H / 2);

        drawBeachAndOceanBackdrop(ctx, W, H, globalTime, 260 + canoe.shipDist, true);

        // Detailed shaded Obstacles
        canoe.obstacles.forEach((ob) => {
          if (ob.kind === 'log') {
            const lg = ctx.createLinearGradient(ob.x, ob.y - 10, ob.x, ob.y + 10);
            lg.addColorStop(0, '#784B2A');
            lg.addColorStop(1, '#3B2312');
            ctx.fillStyle = lg;
            ctx.beginPath();
            ctx.ellipse(ob.x, ob.y, 30, 9, 0.08, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(ob.x, ob.y + 4, 25, 0.1, Math.PI - 0.1);
            ctx.stroke();
          } else {
            const rg = ctx.createLinearGradient(ob.x, ob.y - 16, ob.x, ob.y + 10);
            rg.addColorStop(0, '#64748B');
            rg.addColorStop(1, '#1E293B');
            ctx.fillStyle = rg;
            ctx.beginPath();
            ctx.moveTo(ob.x - 24, ob.y + 9);
            ctx.quadraticCurveTo(ob.x - 14, ob.y - 12, ob.x - 6, ob.y - 16);
            ctx.quadraticCurveTo(ob.x + 2, ob.y - 6, ob.x + 12, ob.y - 11);
            ctx.quadraticCurveTo(ob.x + 20, ob.y, ob.x + 25, ob.y + 9);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = 'rgba(224, 242, 254, 0.45)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(ob.x, ob.y + 9, 24, Math.PI, Math.PI * 2);
            ctx.stroke();
          }
        });

        drawCanoeWithHero(ctx, 260, canoe.laneY, globalTime, canoe.rowPulse, outfitRef.current, parrotRef.current.met);

        particles.forEach((pt) => {
          ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.globalAlpha = 1;
        ctx.restore();

        // Rounded Progress overlay
        ctx.fillStyle = 'rgba(10, 18, 24, 0.78)';
        ctx.beginPath();
        ctx.roundRect(W / 2 - 180, 16, 360, 28, 8);
        ctx.fill();
        ctx.fillStyle = '#D99B26';
        ctx.beginPath();
        ctx.roundRect(W / 2 - 176, 20, Math.max(8, (352 * canoe.progress) / 100), 20, 5);
        ctx.fill();
        ctx.fillStyle = '#F8FAFC';
        ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`Chapter 4 · Pirate Shore Pursuit · ${Math.round(canoe.progress)}%`, W / 2, 34);

        if (canoe.progress >= 100 && !finished) {
          finished = true;
          soundEngine.playVictory();
          setTimeout(() => onLevelCompleteRef.current(), 350);
        }

        rafId = requestAnimationFrame(loop);
        return;
      }

      // -------------------- PLATFORMING LEVELS (1, 2, 3, 3_CAVE) --------------------
      const platforms: Platform[] = l1?.platforms || l2?.platforms || l3f?.platforms || l3c?.platforms || [];

      const left = keys['a'] || keys['arrowleft'];
      const right = keys['d'] || keys['arrowright'];
      const down = keys['s'] || keys['arrowdown'];

      // Slide mechanic in Level 1 (tap or hold S / Down; stay crouched while directly under a low arch)
      if (mode === 'LEVEL_1' && down && player.grounded) {
        if (player.sliding <= 0) soundEngine.playSlide();
        player.sliding = Math.max(player.sliding, 0.45);
      }
      if (player.sliding > 0) player.sliding -= dt;
      if (l1 && player.sliding <= 0) {
        const underArch = l1.arches.some(
          (arch) =>
            player.x + 12 > arch.x &&
            player.x - 12 < arch.x + arch.w &&
            player.y > arch.y + 4 &&
            player.y - 62 < arch.y
        );
        if (underArch) player.sliding = 0.08;
      }
      if (player.invuln > 0) player.invuln -= dt;
      if (player.attackTimer > 0) player.attackTimer -= dt;
      if (player.barCooldown > 0) player.barCooldown -= dt;
      if (player.discCooldown > 0) player.discCooldown -= dt;
      if (player.climbReleaseCooldown > 0) player.climbReleaseCooldown -= dt;
      if (player.climbStepCooldown > 0) player.climbStepCooldown -= dt;
      if (player.climbWrongTimer > 0) player.climbWrongTimer -= dt;
      if (player.ledgeCooldown > 0) player.ledgeCooldown -= dt;
      player.climbLeftReach = Math.max(0, player.climbLeftReach - dt * 3.8);
      player.climbRightReach = Math.max(0, player.climbRightReach - dt * 3.8);

      // Level 1 progressive speed factor (0.0 -> 1.0 across temple run)
      const l1Prog = l1 ? Math.max(0, Math.min(1, player.x / l1.goalX)) : 0;

      // Update Level 2 Cliff-Mounted Spinning Discs, Loose Platforms & Boulder Holds
      if (l2) {
        for (const disc of l2.spinDiscs) {
          disc.angle += disc.rotSpeed * dt;
          if (disc.slideRange > 0) {
            disc.x = disc.baseX + Math.sin(globalTime * disc.slideSpeed) * disc.slideRange;
          }
        }

        for (const plat of l2.platforms) {
          if (plat.falling) {
            plat.fallVy = (plat.fallVy ?? 45) + 720 * dt;
            plat.y += plat.fallVy * dt;
            continue;
          }
          if (!plat.loose) continue;
          if (plat.broken) {
            plat.respawnTimer = (plat.respawnTimer ?? 3.5) - dt;
            if ((plat.respawnTimer ?? 0) <= 0) {
              plat.broken = false;
              plat.breakTimer = 0;
              plat.respawnTimer = 0;
            }
          } else if ((plat.breakTimer || 0) > 0) {
            plat.breakTimer = (plat.breakTimer || 0) + dt;
            if (Math.random() < 0.38) {
              spawnBurst(plat.x + Math.random() * plat.w, plat.y + 12, 1, '#D97706', 55, 280, 2.5);
            }
            if ((plat.breakTimer || 0) >= 0.85) {
              plat.broken = true;
              plat.breakTimer = 0;
              plat.respawnTimer = 3.5;
              soundEngine.playHurt();
              spawnBurst(plat.x + plat.w * 0.5, plat.y + 10, 14, '#B45309', 135, 320, 3.2);
            }
          }
        }

        for (const wall of l2.boulders) {
          for (const hold of wall.holds) {
            if (hold.falling) {
              hold.fallVy = (hold.fallVy ?? 45) + 680 * dt;
              hold.y += hold.fallVy * dt;
              continue;
            }
            if (!hold.loose) continue;
            if (hold.broken) {
              hold.respawnTimer = (hold.respawnTimer ?? 3.5) - dt;
              if ((hold.respawnTimer ?? 0) <= 0) {
                hold.broken = false;
                hold.breakTimer = 0;
                hold.respawnTimer = 0;
              }
            } else if ((hold.breakTimer || 0) > 0) {
              hold.breakTimer = (hold.breakTimer || 0) + dt;
              if (Math.random() < 0.38) {
                spawnBurst(hold.x, hold.y, 1, '#EA580C', 50, 240, 2.4);
              }
              if ((hold.breakTimer || 0) >= 0.85) {
                hold.broken = true;
                hold.breakTimer = 0;
                hold.respawnTimer = 3.5;
                spawnBurst(hold.x, hold.y, 12, '#EA580C', 110, 280, 3.0);
                if (player.climbingWall === wall.id && player.activeHoldId === hold.id) {
                  player.activeHoldId = null;
                  player.nextHoldId = null;
                  player.climbingWall = null;
                  player.climbReleaseCooldown = 0.28;
                  player.vy = 50;
                }
              }
            }
          }
        }
      }

      // Long-Distance Grapple Hook Latch & Catapult Release in Level 2
      if (mode === 'LEVEL_2' && act.grapple) {
        if (player.grappleTarget) {
          player.vx = player.vx * 1.25 + player.facing * 140;
          player.vy = Math.min(player.vy - 120, -470);
          player.grappleTarget = null;
          soundEngine.playJump();
          spawnBurst(player.x, player.y - 36, 12, '#FACC15', 140, 180, 3);
        } else if (statsRef.current.hasGrappleHook && l2) {
          let best = null;
          let bestDist = 580;
          for (const a of l2.anchors) {
            const d = Math.hypot(a.x - player.x, a.y - (player.y - 38));
            if (d < bestDist) {
              bestDist = d;
              best = a;
            }
          }
          if (best) {
            const ropeLen = Math.max(115, Math.min(430, bestDist));
            player.grappleTarget = { x: best.x, y: best.y, ropeLen };
            player.climbingWall = null;
            player.activeHoldId = null;
            player.spinningDisc = null;
            player.swingBar = null;
            if (Math.abs(player.vx) < 130) player.vx = player.facing * 260;
            soundEngine.playGrapple();
            spawnBurst(best.x, best.y, 10, '#FACC15', 120, 140, 2.8);
          }
        }
      }
      act.grapple = false;

      // Weapon attack in Level 3 & Cave
      if ((mode === 'LEVEL_3' || mode === 'LEVEL_3_CAVE') && act.attack && statsRef.current.equippedWeapon !== 'none') {
        player.attackTimer = 0.34;
        soundEngine.playSlash();
        const enemyList = l3f?.enemies || l3c?.enemies || [];
        enemyList.forEach((en) => {
          if (en.hp > 0 && Math.abs(en.x - (player.x + player.facing * 44)) < 58 && Math.abs(en.y - player.y) < 55) {
            en.hp -= statsRef.current.equippedWeapon === 'obsidian_blade' ? 2 : 1;
            cam.shake = 5;
            spawnBurst(en.x, en.y - 28, 12, statsRef.current.equippedWeapon === 'obsidian_blade' ? '#C084FC' : '#38BDF8', 180, 140, 3.4);
          }
        });
      }
      act.attack = false;

      // Easy-Grab Swing Bar Catch Check in Level 2 (generous 84px radius on cliff face)
      if (
        l2 &&
        !player.grounded &&
        !player.climbingWall &&
        !player.spinningDisc &&
        !player.grappleTarget &&
        !player.swingBar &&
        player.barCooldown <= 0
      ) {
        for (const bar of l2.bars) {
          if (Math.hypot(bar.x - player.x, bar.y - (player.y - 44)) < 84) {
            const initAngle = Math.max(
              -0.75,
              Math.min(0.75, Math.atan2(player.x - bar.x, Math.max(24, player.y - 42 - bar.y)))
            );
            const initAngVel = Math.max(-5.2, Math.min(5.2, player.vx / 78)) || player.facing * 2.4;
            player.swingBar = { id: bar.id, x: bar.x, y: bar.y, angle: initAngle, angVel: initAngVel };
            player.vx = 0;
            player.vy = 0;
            act.jump = false;
            act.climbBoth = false;
            soundEngine.playGrapple();
            spawnBurst(bar.x, bar.y, 12, '#FACC15', 120, 140, 3);
            break;
          }
        }
      }

      // Cliff-Mounted Spinning Disc Catch Check in Level 2
      if (
        l2 &&
        !player.grounded &&
        !player.climbingWall &&
        !player.spinningDisc &&
        !player.grappleTarget &&
        !player.swingBar &&
        player.discCooldown <= 0
      ) {
        for (const disc of l2.spinDiscs) {
          const centerDist = Math.hypot(disc.x - player.x, disc.y - (player.y - 42));
          if (centerDist < disc.radius + 36) {
            let bestGripIdx = 0;
            let bestGripDist = Infinity;
            disc.gripOffsets.forEach((off, idx) => {
              const a = disc.angle + off;
              const gx = disc.x + Math.cos(a) * disc.radius;
              const gy = disc.y + Math.sin(a) * disc.radius;
              const gd = Math.hypot(gx - player.x, gy - (player.y - 42));
              if (gd < bestGripDist) {
                bestGripDist = gd;
                bestGripIdx = idx;
              }
            });
            if (bestGripDist < 62 || centerDist < disc.radius + 16) {
              player.spinningDisc = { id: disc.id, gripIndex: bestGripIdx };
              player.vx = 0;
              player.vy = 0;
              player.grounded = false;
              act.jump = false;
              act.climbBoth = false;
              act.climbLeft = false;
              act.climbRight = false;
              soundEngine.playGrapple();
              spawnBurst(disc.x, disc.y, 12, '#38BDF8', 110, 140, 2.8);
              break;
            }
          }
        }
      }

      // Climbing Boulder Latch Check in Level 2
      if (
        l2 &&
        !player.climbingWall &&
        !player.spinningDisc &&
        !player.grappleTarget &&
        !player.swingBar &&
        player.climbReleaseCooldown <= 0
      ) {
        for (const wall of l2.boulders) {
          if (
            player.x >= wall.x - 24 &&
            player.x <= wall.x + wall.w + 24 &&
            player.y >= wall.y + 16 &&
            player.y <= wall.y + wall.h + 24
          ) {
            let nearestHold = null;
            let bestH = 108;
            for (const h of wall.holds) {
              if (h.broken || h.falling) continue;
              const hd = Math.hypot(h.x - player.x, h.y - (player.y - 42));
              if (hd < bestH) {
                bestH = hd;
                nearestHold = h;
              }
            }
            const wantsClimb =
              !player.grounded ||
              keys['w'] ||
              keys['arrowup'] ||
              act.jump ||
              act.climbLeft ||
              act.climbRight ||
              act.climbBoth ||
              (right && player.x > wall.x - 8);
            if (nearestHold && wantsClimb) {
              player.climbingWall = wall.id;
              player.activeHoldId = nearestHold.id;
              player.climbTargetX = Math.max(wall.x + 28, Math.min(wall.x + wall.w - 28, nearestHold.x));
              player.climbTargetY = Math.min(wall.y + wall.h - 2, nearestHold.y + 42);
              player.x = player.climbTargetX;
              player.y = player.climbTargetY;
              const nextH = wall.holds.find((h) => !h.broken && !h.falling && h.y < nearestHold!.y - 8);
              player.nextHoldId = nextH ? nextH.id : null;
              player.vx = 0;
              player.vy = 0;
              player.grounded = false;
              player.climbWrongTimer = 0;
              act.jump = false;
              act.climbLeft = false;
              act.climbRight = false;
              act.climbBoth = false;
              soundEngine.playGrapple();
              spawnBurst(nearestHold.x, nearestHold.y, 8, '#38BDF8', 85, 160, 2.6);
              break;
            }
          }
        }
      }

      // Ledge Grab Detection near Top of Climbing Frames & Elevated Platform Ledges (Press A to Grab Ledge)
      const findGrabbableLedge = () => {
        if (!l2 || player.grounded || player.ledgeGrab || player.ledgeCooldown > 0) return null;
        if (player.climbingWall) {
          const wall = l2.boulders.find((b) => b.id === player.climbingWall);
          if (!wall) return null;
          const curHold = wall.holds.find((h) => h.id === player.activeHoldId && !h.broken && !h.falling) || null;
          const nextHold =
            wall.holds.find((h) => !h.broken && !h.falling && h.y < (curHold ? curHold.y - 8 : player.y - 46)) || null;
          if (nextHold && nextHold.side === 'left') return null;
          const nearWallTop = !nextHold || (curHold ? curHold.y <= wall.y + 62 : false);
          if (!nearWallTop) return null;
          const topPlat = l2.platforms.find(
            (p) =>
              !p.broken &&
              !p.falling &&
              p.y < l2.startY &&
              Math.abs(p.y - wall.y) <= 36 &&
              player.x >= p.x - 42 &&
              player.x <= p.x + p.w + 42
          );
          if (!topPlat) return null;
          const grabX = Math.max(topPlat.x + 28, Math.min(topPlat.x + topPlat.w - 28, player.x));
          return { plat: topPlat, grabX, grabY: topPlat.y + 78, mantleX: grabX, facing: 1 as 1 | -1 };
        }

        let best: { plat: Platform; grabX: number; grabY: number; mantleX: number; facing: 1 | -1 } | null = null;
        let bestDist = Infinity;
        for (const plat of l2.platforms) {
          if (plat.broken || plat.falling || plat.y >= l2.startY) continue;
          if (player.x < plat.x - 52 || player.x > plat.x + plat.w + 52) continue;
          const maxReachBelow = player.spinningDisc || player.swingBar ? 142 : 124;
          if (player.y < plat.y - 8 || player.y > plat.y + maxReachBelow) continue;
          const dist = Math.abs(player.y - (plat.y + 58));
          if (dist < bestDist) {
            bestDist = dist;
            const fromLeft = player.x < plat.x + 16;
            const fromRight = player.x > plat.x + plat.w - 16;
            const grabX = fromLeft
              ? plat.x - 10
              : fromRight
              ? plat.x + plat.w + 10
              : Math.max(plat.x + 26, Math.min(plat.x + plat.w - 26, player.x));
            const mantleX = fromLeft ? plat.x + 34 : fromRight ? plat.x + plat.w - 34 : grabX;
            const facing: 1 | -1 = fromRight ? -1 : 1;
            best = { plat, grabX, grabY: plat.y + 78, mantleX, facing };
          }
        }
        return best;
      };

      const grabbableLedge = findGrabbableLedge();
      const canAutoAOnWallTop =
        Boolean(player.climbingWall) &&
        (() => {
          const w = l2?.boulders.find((b) => b.id === player.climbingWall);
          const ch = w?.holds.find((h) => h.id === player.activeHoldId && !h.broken && !h.falling) || null;
          const nh = w?.holds.find((h) => !h.broken && !h.falling && h.y < (ch ? ch.y - 8 : player.y - 46)) || null;
          return !nh;
        })();
      if (grabbableLedge && (act.climbLeft || (keys['a'] && (!player.climbingWall || canAutoAOnWallTop)))) {
        player.ledgeGrab = {
          plat: grabbableLedge.plat,
          x: grabbableLedge.grabX,
          y: grabbableLedge.grabY,
          mantleX: grabbableLedge.mantleX,
          facing: grabbableLedge.facing,
          holdTime: 0,
        };
        player.x = grabbableLedge.grabX;
        player.y = grabbableLedge.grabY;
        player.facing = grabbableLedge.facing;
        player.vx = 0;
        player.vy = 0;
        player.grounded = false;
        player.climbingWall = null;
        player.activeHoldId = null;
        player.nextHoldId = null;
        player.spinningDisc = null;
        player.swingBar = null;
        player.grappleTarget = null;
        act.climbLeft = false;
        act.climbRight = false;
        act.climbBoth = false;
        act.jump = false;
        soundEngine.playGrapple();
        spawnBurst(grabbableLedge.grabX, grabbableLedge.plat.y, 12, '#38BDF8', 120, 160, 2.8);
      }

      // Movement & State-Specific Physics
      const prevX = player.x;
      const prevY = player.y;
      const pHalfW = 14;
      const pH = player.sliding > 0 ? 28 : 62;

      if (player.ledgeGrab) {
        const lg = player.ledgeGrab;
        lg.holdTime += dt;
        player.x += (lg.x - player.x) * Math.min(1, dt * 18);
        player.y += (lg.y - player.y) * Math.min(1, dt * 18);
        player.vx = 0;
        player.vy = 0;

        if (down) {
          player.ledgeGrab = null;
          player.ledgeCooldown = 0.35;
          player.vy = 45;
          act.climbLeft = false;
          act.climbRight = false;
          act.climbBoth = false;
          act.jump = false;
        } else if (
          act.jump ||
          act.climbBoth ||
          act.climbRight ||
          keys['w'] ||
          keys['arrowup'] ||
          (act.climbLeft && lg.holdTime > 0.16)
        ) {
          player.x = lg.mantleX;
          player.y = lg.plat.y;
          player.grounded = true;
          player.vx = 0;
          player.vy = 0;
          if (lg.plat.loose && !lg.plat.breakTimer) lg.plat.breakTimer = 0.01;
          if (lg.plat.fallOnce && !lg.plat.grabbedOnce) {
            lg.plat.grabbedOnce = true;
            lg.plat.breakTimer = 0.01;
          }
          player.ledgeGrab = null;
          player.ledgeCooldown = 0.35;
          act.jump = false;
          act.climbLeft = false;
          act.climbRight = false;
          act.climbBoth = false;
          soundEngine.playJump();
          spawnBurst(player.x, player.y, 12, '#4ADE80', 110, 200, 3);
        } else {
          act.climbLeft = false;
          act.climbRight = false;
          act.climbBoth = false;
        }
      } else if (player.grappleTarget) {
        // Pendulum Grapple Hook Swing
        if (act.jump) {
          player.vx = player.vx * 1.22 + player.facing * 150;
          player.vy = Math.min(player.vy - 125, -505);
          player.grappleTarget = null;
          act.jump = false;
          soundEngine.playJump();
          spawnBurst(player.x, player.y - 35, 14, '#38BDF8', 150, 180, 3.2);
        } else {
          const anchor = player.grappleTarget;
          player.vy += 980 * dt;
          if (left) player.vx -= 540 * dt;
          if (right) player.vx += 540 * dt;
          const spd = Math.hypot(player.vx, player.vy);
          if (spd > 760) {
            player.vx = (player.vx / spd) * 760;
            player.vy = (player.vy / spd) * 760;
          }
          player.x += player.vx * dt;
          player.y += player.vy * dt;

          const dx = player.x - anchor.x;
          const dy = player.y - 42 - anchor.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist > anchor.ropeLen) {
            const nx = dx / dist;
            const ny = dy / dist;
            player.x = anchor.x + nx * anchor.ropeLen;
            player.y = anchor.y + ny * anchor.ropeLen + 42;
            const radVel = player.vx * nx + player.vy * ny;
            if (radVel > 0) {
              player.vx -= radVel * nx;
              player.vy -= radVel * ny;
            }
          }
          player.vx *= Math.pow(0.96, dt * 60);
          if (Math.abs(player.vx) > 20) player.facing = player.vx > 0 ? 1 : -1;
          if (Math.random() < 0.38) {
            spawnBurst(player.x, player.y - 34, 1, 'rgba(250, 204, 21, 0.72)', 45, 80, 2.2);
          }
        }
      } else if (player.swingBar && l2) {
        // Overhead Cliff Bar Pendulum & Smart Upward Catapult Release
        const sb = player.swingBar;
        if (act.jump || act.climbBoth) {
          let assistVx = 0;
          let bestUpY = sb.y - 280;
          let targetX: number | null = null;
          for (const b of l2.bars) {
            if (b.id !== sb.id && b.y < sb.y - 35 && b.y > bestUpY && Math.abs(b.x - sb.x) < 220) {
              bestUpY = b.y;
              targetX = b.x;
            }
          }
          for (const d of l2.spinDiscs) {
            if (d.y < sb.y - 35 && d.y > bestUpY && Math.abs(d.x - sb.x) < 220) {
              bestUpY = d.y;
              targetX = d.x;
            }
          }
          for (const w of l2.boulders) {
            for (const h of w.holds) {
              if (!h.broken && !h.falling && h.y < sb.y - 20 && h.y > bestUpY && Math.abs(h.x - sb.x) < 220) {
                bestUpY = h.y;
                targetX = h.x;
              }
            }
          }
          if (left && !right) assistVx = -240;
          else if (right && !left) assistVx = 240;
          else if (targetX !== null) assistVx = Math.max(-220, Math.min(220, (targetX - player.x) * 2.2));

          player.vx = assistVx + Math.cos(sb.angle) * sb.angVel * 32;
          player.vy = -610;
          player.facing = (player.vx >= 0 ? 1 : -1) as 1 | -1;
          player.barCooldown = 0.24;
          player.swingBar = null;
          act.jump = false;
          act.climbBoth = false;
          soundEngine.playJump();
          spawnBurst(player.x, player.y - 36, 14, '#38BDF8', 150, 200, 3.2);
        } else {
          const pump = right ? 7.8 : left ? -7.8 : 0;
          const angAcc = -14.5 * Math.sin(sb.angle) + pump;
          sb.angVel = Math.max(-6.8, Math.min(6.8, (sb.angVel + angAcc * dt) * (1 - 0.1 * dt)));
          sb.angle = Math.max(-1.35, Math.min(1.35, sb.angle + sb.angVel * dt));
          player.x = sb.x + Math.sin(sb.angle) * 44;
          player.y = sb.y + Math.cos(sb.angle) * 44 + 42;
          if (Math.abs(sb.angVel) > 0.3) player.facing = sb.angVel > 0 ? 1 : -1;
          if (Math.random() < 0.3) {
            spawnBurst(player.x, player.y - 34, 1, 'rgba(56, 189, 248, 0.7)', 40, 80, 2);
          }
        }
      } else if (player.spinningDisc && l2) {
        // Clinging to Cliff-Mounted Spinning Disc — orbits around wheel whilst holding on!
        const disc = l2.spinDiscs.find((d) => d.id === player.spinningDisc!.id);
        if (!disc) {
          player.spinningDisc = null;
        } else {
          const gripOffset = disc.gripOffsets[player.spinningDisc.gripIndex] ?? 0;
          const curAngle = disc.angle + gripOffset;
          const gx = disc.x + Math.cos(curAngle) * disc.radius;
          const gy = disc.y + Math.sin(curAngle) * disc.radius;
          player.x = gx;
          player.y = gy + 42;
          player.climbLeftReach = 0.92;
          player.climbRightReach = 0.92;
          act.climbLeft = false;
          act.climbRight = false;

          if (act.jump || act.climbBoth) {
            // Fling/leap off spinning disc toward upper Bar, next Spin Disc, or Boulder Holds!
            let assistVx = 0;
            let bestUpY = disc.y - 280;
            let targetX: number | null = null;
            for (const b of l2.bars) {
              if (b.y < disc.y - 40 && b.y > bestUpY && Math.abs(b.x - player.x) < 230) {
                bestUpY = b.y;
                targetX = b.x;
              }
            }
            for (const d of l2.spinDiscs) {
              if (d.id !== disc.id && d.y < disc.y - 40 && d.y > bestUpY && Math.abs(d.x - player.x) < 230) {
                bestUpY = d.y;
                targetX = d.x;
              }
            }
            for (const w of l2.boulders) {
              for (const h of w.holds) {
                if (!h.broken && !h.falling && h.y < disc.y - 30 && h.y > bestUpY && Math.abs(h.x - player.x) < 230) {
                  bestUpY = h.y;
                  targetX = h.x;
                }
              }
            }
            const tanVx = -Math.sin(curAngle) * disc.rotSpeed * disc.radius * 0.45;
            if (left && !right) assistVx = -245;
            else if (right && !left) assistVx = 245;
            else if (targetX !== null) assistVx = Math.max(-230, Math.min(230, (targetX - player.x) * 2.3));
            else assistVx = tanVx;

            player.vx = assistVx;
            player.vy = -595;
            player.discCooldown = 0.34;
            player.spinningDisc = null;
            act.jump = false;
            act.climbBoth = false;
            soundEngine.playJump();
            spawnBurst(gx, gy, 12, '#38BDF8', 135, 180, 3);
          }
        }
      } else if (player.climbingWall && l2) {
        // Zoomed-In Directional Rock-by-Rock Boulder Climbing
        const wall = l2.boulders.find((b) => b.id === player.climbingWall);
        if (!wall) {
          player.climbingWall = null;
        } else {
          const holdMode = climbHoldRef.current;
          const upKey = keys['w'] || keys['arrowup'];
          const leftHeld = left || holdMode === 'left' || holdMode === 'both';
          const rightHeld = right || holdMode === 'right' || holdMode === 'both';
          const bothClick = act.climbBoth || (act.climbLeft && act.climbRight);
          const leftClick = !bothClick && act.climbLeft;
          const rightClick = !bothClick && act.climbRight;
          act.climbLeft = false;
          act.climbRight = false;
          act.climbBoth = false;

          // Smoothly glide climber onto active hold target
          player.x += (player.climbTargetX - player.x) * Math.min(1, dt * 18);
          player.y += (player.climbTargetY - player.y) * Math.min(1, dt * 18);

          const curHold = wall.holds.find((h) => h.id === player.activeHoldId && !h.broken && !h.falling) || null;
          const nextHold = wall.holds.find(
            (h) => !h.broken && !h.falling && h.y < (curHold ? curHold.y - 8 : player.y - 46)
          ) || null;
          player.nextHoldId = nextHold ? nextHold.id : null;

          // Check if a CliffSpinDisc or SwingBar sits right above this boulder section
          const upperDisc = l2.spinDiscs.find(
            (d) => d.y < wall.y + 40 && d.y > wall.y - 240 && Math.abs(d.x - player.x) < 220
          );
          const upperBar = l2.bars.find(
            (b) => b.y < wall.y + 40 && b.y > wall.y - 240 && Math.abs(b.x - player.x) < 220
          );
          const upperTargetX = upperDisc?.x ?? upperBar?.x ?? null;

          if (act.jump) {
            player.climbingWall = null;
            player.activeHoldId = null;
            player.nextHoldId = null;
            player.climbReleaseCooldown = 0.32;
            player.vy = -590;
            if (leftHeld && !rightHeld) player.vx = -260;
            else if (rightHeld && !leftHeld) player.vx = 260;
            else if (!nextHold && upperTargetX !== null) {
              player.vx = Math.max(-220, Math.min(220, (upperTargetX - player.x) * 2.2));
            } else {
              player.vx = 0;
            }
            act.jump = false;
            soundEngine.playJump();
            spawnBurst(player.x, player.y - 30, 10, '#E2E8F0', 110, 220, 3);
          } else {
            let pickedSide: 'left' | 'right' | 'center' | null = null;
            if (bothClick) pickedSide = 'center';
            else if (leftClick) pickedSide = 'left';
            else if (rightClick) pickedSide = 'right';
            else if (player.climbStepCooldown <= 0) {
              if ((leftHeld && rightHeld) || upKey) pickedSide = 'center';
              else if (leftHeld) pickedSide = 'left';
              else if (rightHeld) pickedSide = 'right';
            }

            if (pickedSide) {
              player.climbStepCooldown = 0.24;

              if (!nextHold) {
                if (curHold?.fallOnce) {
                  curHold.falling = true;
                  curHold.fallVy = 45;
                  spawnBurst(curHold.x, curHold.y, 10, '#A855F7', 100, 280, 3);
                }
                const hasTopPlatform = l2.platforms.some(
                  (p) =>
                    !p.broken &&
                    !p.falling &&
                    p.y < l2.startY &&
                    Math.abs(p.y - wall.y) <= 36 &&
                    player.x >= p.x - 36 &&
                    player.x <= p.x + p.w + 36
                );
                if (upperTargetX !== null && (pickedSide === 'center' || upKey) && !hasTopPlatform) {
                  // Leap straight off the top rock hold onto the Cliff Spin Disc or Swing Bar above!
                  player.climbingWall = null;
                  player.activeHoldId = null;
                  player.nextHoldId = null;
                  player.climbReleaseCooldown = 0.32;
                  player.vy = -595;
                  player.vx = Math.max(-220, Math.min(220, (upperTargetX - player.x) * 2.2));
                  soundEngine.playJump();
                  spawnBurst(player.x, player.y - 36, 12, '#38BDF8', 130, 190, 3);
                } else {
                  // Crest onto the mountain rest terrace / summit plateau!
                  player.y = wall.y;
                  player.climbingWall = null;
                  player.activeHoldId = null;
                  player.nextHoldId = null;
                  player.grounded = true;
                  player.vy = 0;
                  player.vx = 95;
                  soundEngine.playJump();
                  spawnBurst(player.x, player.y, 12, '#4ADE80', 110, 200, 3);
                }
              } else if (pickedSide === nextHold.side) {
                // Correct directional move matched!
                if (curHold?.fallOnce) {
                  curHold.falling = true;
                  curHold.fallVy = 45;
                  spawnBurst(curHold.x, curHold.y, 10, '#A855F7', 100, 280, 3);
                }
                player.activeHoldId = nextHold.id;
                player.climbTargetX = Math.max(wall.x + 28, Math.min(wall.x + wall.w - 28, nextHold.x));
                player.climbTargetY = nextHold.y + 42;
                player.climbWrongTimer = 0;
                if (pickedSide === 'left') player.climbLeftReach = 1;
                else if (pickedSide === 'right') player.climbRightReach = 1;
                else {
                  player.climbLeftReach = 1;
                  player.climbRightReach = 1;
                }
                if (nextHold.loose && !nextHold.breakTimer) {
                  nextHold.breakTimer = 0.01;
                }
                soundEngine.playGrapple();
                spawnBurst(nextHold.x, nextHold.y, 6, '#38BDF8', 75, 160, 2.4);
              } else {
                // Wrong move picked! Slip briefly & prompt correct side
                if (pickedSide === 'left') player.climbLeftReach = 0.65;
                else if (pickedSide === 'right') player.climbRightReach = 0.65;
                else {
                  player.climbLeftReach = 0.55;
                  player.climbRightReach = 0.55;
                }
                player.climbWrongTimer = 0.75;
                player.climbHintText =
                  nextHold.side === 'left'
                    ? 'Rock is LEFT — Press Left!'
                    : nextHold.side === 'right'
                    ? 'Rock is RIGHT — Press Right!'
                    : 'Center Rock — Press Both!';
                cam.shake = 2.5;
                soundEngine.playSlide();
                spawnBurst(player.x, player.y - 46, 5, '#F97316', 75, 180, 2.4);
              }
            }
          }
        }
      } else {
        act.climbLeft = false;
        act.climbRight = false;
        act.climbBoth = false;

        const moveSpeed = l1 ? 275 + l1Prog * 145 : 255;
        if (left) {
          player.vx += (-moveSpeed - player.vx) * Math.min(1, dt * 12);
          player.facing = -1;
        } else if (right) {
          player.vx += (moveSpeed - player.vx) * Math.min(1, dt * 12);
          player.facing = 1;
        } else {
          player.vx *= Math.pow(0.001, dt);
        }

        if (player.grounded) {
          player.coyoteTimer = 0.12;
        } else if (player.coyoteTimer > 0) {
          player.coyoteTimer -= dt;
        }

        if (act.jump) {
          player.jumpBuffer = 0.13;
        } else if (player.jumpBuffer > 0) {
          player.jumpBuffer -= dt;
        }
        act.jump = false;

        if (player.jumpBuffer > 0) {
          const underLowArchCeiling =
            !!l1 &&
            l1.arches.some(
              (arch) =>
                player.x + 12 > arch.x &&
                player.x - 12 < arch.x + arch.w &&
                player.y > arch.y + 2 &&
                player.y - 62 < arch.y
            );
          if (player.coyoteTimer > 0 && !underLowArchCeiling) {
            player.vy = -560;
            player.grounded = false;
            player.coyoteTimer = 0;
            player.jumpBuffer = 0;
            player.sliding = 0;
            soundEngine.playJump();
            spawnBurst(player.x, player.y - 2, 6, 'rgba(214, 211, 209, 0.85)', 85, 180, 2.8);
          }
        }

        player.vy = Math.min(740, player.vy + 1140 * dt);

        // Integrate X + Solid Wall/Block collisions
        player.x += player.vx * dt;
        player.wallSide = 0;

        if (mode !== 'LEVEL_2' && player.x - pHalfW < -40) {
          player.x = -40 + pHalfW;
          player.vx = Math.max(0, player.vx);
        }
        const maxWorldX = l1 ? 24360 : l3f ? 18360 : l3c ? 10760 : Infinity;
        if (player.x + pHalfW > maxWorldX) {
          player.x = maxWorldX - pHalfW;
          player.vx = Math.min(0, player.vx);
        }

        for (const plat of platforms) {
          if (plat.broken || plat.falling) continue;
          const isSolidBlock =
            mode === 'LEVEL_2' && plat.y < 5400 ? false : plat.kind === 'wall' || (plat.h >= 40 && !plat.sinking);
          if (!isSolidBlock) continue;
          if (player.y > plat.y + 8 && player.y - pH < plat.y + plat.h - 6) {
            if (player.x + pHalfW > plat.x && player.x - pHalfW < plat.x + plat.w) {
              if (prevX + pHalfW <= plat.x + 10) {
                player.x = plat.x - pHalfW;
                player.vx = 0;
              } else if (prevX - pHalfW >= plat.x + plat.w - 10) {
                player.x = plat.x + plat.w + pHalfW;
                player.vx = 0;
              } else {
                const penLeft = player.x + pHalfW - plat.x;
                const penRight = plat.x + plat.w - (player.x - pHalfW);
                if (penLeft <= penRight) {
                  player.x = plat.x - pHalfW;
                } else {
                  player.x = plat.x + plat.w + pHalfW;
                }
                player.vx = 0;
              }
            }
          }
        }

        // Low Arch solid lintel horizontal collision in Level 1
        if (l1) {
          for (const arch of l1.arches) {
            const archTop = arch.y - arch.h;
            if (player.y > archTop + 8 && player.y - pH < arch.y - 2) {
              if (player.x + pHalfW > arch.x && player.x - pHalfW < arch.x + arch.w) {
                if (prevX <= arch.x + arch.w * 0.5) {
                  player.x = arch.x - pHalfW;
                } else {
                  player.x = arch.x + arch.w + pHalfW;
                }
                player.vx = 0;
                if (player.sliding <= 0 && player.invuln <= 0) {
                  damagePlayer(15, -95, -135, 'You slammed into a low temple arch!');
                }
              }
            }
          }
        }

        // Integrate Y + Ground collisions
        const impactVy = player.vy;
        player.y += player.vy * dt;
        player.grounded = false;
        let landedPlat: Platform | null = null;

        for (const plat of platforms) {
          if (plat.broken || plat.falling) continue;
          if (player.x + pHalfW > plat.x && player.x - pHalfW < plat.x + plat.w) {
            const isSolidBlock =
              mode === 'LEVEL_2' && plat.y < 5400 ? false : plat.kind === 'wall' || (plat.h >= 40 && !plat.sinking);
            if (player.vy >= 0 && prevY <= plat.y + 18 && player.y >= plat.y - 2) {
              player.y = plat.y;
              player.vy = 0;
              player.grounded = true;
              landedPlat = plat;
              if (impactVy > 220) {
                spawnBurst(player.x, player.y, 7, 'rgba(203, 213, 225, 0.75)', 95, 220, 2.8);
              }
              if (plat.kind === 'crumble') {
                plat.sinking = true;
              }
              if (plat.loose && !plat.breakTimer) {
                plat.breakTimer = 0.01;
              }
              if (plat.fallOnce && !plat.grabbedOnce) {
                plat.grabbedOnce = true;
                plat.breakTimer = 0.01;
                spawnBurst(player.x, plat.y, 6, '#C084FC', 80, 200, 2.5);
              }
              if (
                !plat.loose &&
                !plat.fallOnce &&
                (plat.kind === 'stone' || plat.kind === 'moss' || plat.kind === 'cave') &&
                player.x > plat.x + 25 &&
                player.x < plat.x + plat.w - 50
              ) {
                if (mode === 'LEVEL_2') {
                  if (!plat.noCheckpoint && plat.w >= 200 && plat.y <= player.checkpointY) {
                    player.checkpointX = player.x;
                    player.checkpointY = plat.y;
                  }
                } else {
                  player.checkpointX = Math.max(player.checkpointX, player.x);
                }
              }
            } else if (
              isSolidBlock &&
              player.vy < 0 &&
              prevY - pH >= plat.y + plat.h - 14 &&
              player.y - pH <= plat.y + plat.h
            ) {
              player.y = plat.y + plat.h + pH;
              player.vy = 0;
            }
          }
        }

        if (l2) {
          // One-way falling rock platforms drop permanently behind you once jumped off or after 1.1s
          for (const plat of l2.platforms) {
            if (plat.fallOnce && plat.grabbedOnce && !plat.falling) {
              plat.breakTimer = (plat.breakTimer || 0) + dt;
              if (landedPlat !== plat || (plat.breakTimer || 0) >= 1.1) {
                plat.falling = true;
                plat.fallVy = 45;
                soundEngine.playSlide();
                spawnBurst(plat.x + plat.w * 0.5, plat.y + 10, 14, '#A855F7', 135, 320, 3.2);
              }
            }
          }
        }

        // Low Arch vertical roof/underside collisions in Level 1
        if (l1) {
          for (const arch of l1.arches) {
            if (player.x + pHalfW > arch.x && player.x - pHalfW < arch.x + arch.w) {
              const archTop = arch.y - arch.h;
              if (player.vy >= 0 && prevY <= archTop + 18 && player.y >= archTop - 2) {
                player.y = archTop;
                player.vy = 0;
                player.grounded = true;
              } else if (player.vy < 0 && prevY - pH >= arch.y - 14 && player.y - pH <= arch.y) {
                player.y = arch.y + pH;
                player.vy = 0;
              } else if (player.y - pH < arch.y - 2 && player.y > archTop + 8) {
                if (player.sliding <= 0 && player.invuln <= 0) {
                  damagePlayer(15, -95, -135, 'You slammed into a low temple arch!');
                }
              }
            }
          }
        }
      }

      // Sync climbing state for UI helper buttons
      const climbingActive = Boolean(player.climbingWall || player.spinningDisc || player.ledgeGrab);
      if (isClimbingCliffRef.current !== climbingActive) {
        isClimbingCliffRef.current = climbingActive;
        setIsClimbingCliff(climbingActive);
      }

      // Update slow-sinking cracked ruin slabs & crumble pebbles
      for (const plat of platforms) {
        if (plat.kind === 'crumble' && plat.sinking) {
          plat.y += 68 * dt;
          if (Math.random() < 0.45) {
            spawnBurst(plat.x + Math.random() * plat.w, plat.y + 18, 1, '#78716C', 45, 380, 2.8);
          }
        }
      }

      // Footstep, Sprint Wind & Slide dust motes
      if (player.grounded && Math.abs(player.vx) > 120) {
        footstepTimer += dt;
        if (player.sliding > 0 && footstepTimer >= 0.06) {
          footstepTimer = 0;
          spawnBurst(player.x - player.facing * 12, player.y - 2, 2, '#A8A29E', 65, 160, 2.6);
        } else if (l1 && l1Prog > 0.35 && Math.abs(player.vx) > 315 && footstepTimer >= 0.09) {
          footstepTimer = 0;
          spawnBurst(player.x - player.facing * 14, player.y - 4, 3, '#FEF08A', 85, 110, 2.5);
        } else if (footstepTimer >= 0.22) {
          footstepTimer = 0;
          spawnBurst(player.x, player.y - 2, 2, mode === 'LEVEL_3_CAVE' ? '#475569' : '#86EFAC', 50, 150, 2.2);
        }
      }

      // Checkpoint Shrines progression across all long chapters
      const checkpoints: CheckpointShrine[] =
        l1?.checkpoints || l2?.checkpoints || l3f?.checkpoints || l3c?.checkpoints || [];
      for (const cp of checkpoints) {
        if (!cp.activated && Math.hypot(cp.x - player.x, cp.y - player.y) < 58) {
          cp.activated = true;
          player.checkpointX = cp.x;
          player.checkpointY = cp.y;
          soundEngine.playCoin(true);
          spawnBurst(cp.x, cp.y - 42, 18, '#FACC15', 165, 180, 3.4);
          showBanner(`Checkpoint Lit · ${cp.zone}`);
        }
      }

      // Pit fall recovery / game over
      const deathY = mode === 'LEVEL_2' ? Math.min(5850, player.checkpointY + 600) : 660;
      if (player.y > deathY) {
        damagePlayer(25, 0, 0, mode === 'LEVEL_1' ? 'You sank through the cracked ruin into the river!' : 'You slipped off the sheer mountain peak!');
        platforms.forEach((p) => {
          if (p.kind === 'crumble' && p.baseY !== undefined) {
            p.y = p.baseY;
            p.sinking = false;
          }
          if (p.loose) {
            p.broken = false;
            p.breakTimer = 0;
            p.respawnTimer = 0;
          }
          if (p.fallOnce) {
            p.y = p.baseY ?? p.y;
            p.falling = false;
            p.grabbedOnce = false;
            p.fallVy = 0;
            p.breakTimer = 0;
          }
        });
        if (l2) {
          l2.boulders.forEach((b) =>
            b.holds.forEach((h) => {
              h.broken = false;
              h.falling = false;
              h.fallVy = 0;
              h.y = h.baseY ?? h.y;
              h.breakTimer = 0;
              h.respawnTimer = 0;
            })
          );
        }
        player.climbingWall = null;
        player.activeHoldId = null;
        player.nextHoldId = null;
        player.spinningDisc = null;
        player.grappleTarget = null;
        player.swingBar = null;
        player.ledgeGrab = null;
        if (mode === 'LEVEL_1') {
          player.x = player.checkpointX;
          player.y = 470;
          tiger.x = player.checkpointX - 280;
          tiger.slowTimer = 1.8;
          showBanner(
            player.checkpointX > 200
              ? 'Fell through the sinking ruin! Returned to last lit shrine.'
              : 'Fell through the sinking ruin! Back to the temple start.'
          );
        } else {
          player.x = player.checkpointX;
          player.y = player.checkpointY - 12;
        }
        player.vx = 0;
        player.vy = 0;
      }

      // -------------------- LEVEL-SPECIFIC LOGIC --------------------
      if (l1) {
        // Sabre-toothed tiger chase (ramps up progressively; slows down cleanly if it catches you once)
        if (tiger.slowTimer > 0) {
          tiger.slowTimer = Math.max(0, tiger.slowTimer - dt);
        }
        const baseTigerSpeed = player.x > 280 ? 195 + l1Prog * 165 : 170;
        const targetTigerSpeed = tiger.slowTimer > 0 ? 120 : baseTigerSpeed;
        tiger.x += targetTigerSpeed * dt;
        // Keep tiger within thrilling visible pursuit distance across 24,000px
        if (player.x - tiger.x > 460) tiger.x = player.x - 460;
        tiger.y = 470;

        if (player.invuln <= 0 && Math.abs(player.x - tiger.x) < 42 && Math.abs(player.y - tiger.y) < 65) {
          soundEngine.playRoar();
          damagePlayer(35, 220, -240, 'The Sabre-Toothed Tiger caught you on the ruins!');
          tiger.x = player.x - 240;
          tiger.slowTimer = 3.2;
        }

        // Collect coins
        l1.coins.forEach((c) => {
          if (!c.collected && Math.hypot(c.x - player.x, c.y - (player.y - 30)) < 32) {
            c.collected = true;
            soundEngine.playCoin(!!c.secret);
            spawnBurst(c.x, c.y, c.secret ? 16 : 9, c.secret ? '#38BDF8' : '#FACC15', 140, 160, 3);
            onUpdateStatsRef.current((s) => ({
              ...s,
              coins: s.coins + (c.secret ? 5 : 1),
              secretRelics: s.secretRelics + (c.secret ? 1 : 0),
            }));
            if (c.secret) showBanner('Secret Alcove Relic Discovered! (+5 Gold)');
          }
        });

        if (player.x >= l1.goalX) {
          finished = true;
          soundEngine.playVictory();
          onLevelCompleteRef.current();
        }
      }

      if (l2) {
        // Pickups (Safety Gear & Grappling Hook)
        l2.pickups.forEach((pk) => {
          if (!pk.collected && Math.hypot(pk.x - player.x, pk.y - (player.y - 30)) < 38) {
            pk.collected = true;
            soundEngine.playCoin(true);
            showBanner(`Acquired: ${pk.label}!`);
            onUpdateStatsRef.current((s) => ({
              ...s,
              hasSafetyGear: pk.kind === 'safety_gear' ? true : s.hasSafetyGear,
              hasGrappleHook: pk.kind === 'grapple_hook' ? true : s.hasGrappleHook,
            }));
          }
        });

        // Crawling Biting Insects
        l2.insects.forEach((ins) => {
          if (ins.axis === 'x') {
            ins.x += ins.speed * ins.facing * dt;
            if (ins.x > ins.maxX) {
              ins.x = ins.maxX;
              ins.facing = -1;
            }
            if (ins.x < ins.minX) {
              ins.x = ins.minX;
              ins.facing = 1;
            }
          } else {
            ins.y += ins.speed * ins.facing * dt;
            if (ins.y > ins.maxY) {
              ins.y = ins.maxY;
              ins.facing = -1;
            }
            if (ins.y < ins.minY) {
              ins.y = ins.minY;
              ins.facing = 1;
            }
          }
          if (Math.hypot(ins.x - player.x, ins.y - (player.y - 26)) < 28) {
            damagePlayer(18, -player.facing * 160, -210, 'Bitten by venomous cliff insects!');
          }
        });

        // Coins
        l2.coins.forEach((c) => {
          if (!c.collected && Math.hypot(c.x - player.x, c.y - (player.y - 30)) < 32) {
            c.collected = true;
            soundEngine.playCoin(!!c.secret);
            spawnBurst(c.x, c.y, c.secret ? 16 : 9, c.secret ? '#38BDF8' : '#FACC15', 140, 160, 3);
            onUpdateStatsRef.current((s) => ({
              ...s,
              coins: s.coins + (c.secret ? 5 : 1),
              secretRelics: s.secretRelics + (c.secret ? 1 : 0),
            }));
          }
        });

        if (player.x >= l2.goalX - 35 && player.y <= l2.goalY + 25) {
          finished = true;
          soundEngine.playVictory();
          onLevelCompleteRef.current();
        }
      }

      if (l3f) {
        forestElapsed += dt;
        setWhisperClock(Math.min(420, Math.floor(forestElapsed * 3))); // Extended 7-min dusk whisper arc

        // Hunger drains gently across the 18,000px forest
        hungerTimer += dt;
        if (hungerTimer >= 2.1) {
          hungerTimer = 0;
          onUpdateStatsRef.current((s) => {
            const nextHunger = Math.max(0, s.hunger - 1);
            if (nextHunger <= 0 && !finished) {
              finished = true;
              setTimeout(() => onGameOverRef.current('You collapsed from hunger in the Dark Forest before reaching shelter.'), 200);
            }
            return { ...s, hunger: nextHunger };
          });
        }

        // Parrot periodic dialogue using taught phrases!
        if (parrotRef.current.met) {
          parrotSpeakCooldown -= dt;
          if (parrotSpeakCooldown <= 0) {
            parrotSpeakCooldown = 7.5;
            const list = parrotRef.current.phrases;
            const phrase = list[Math.floor(Math.random() * list.length)] || 'Squawk! Watch the shadows!';
            activeParrotBubble = phrase;
            parrotBubbleTimer = 3.4;
            soundEngine.playParrot();
          }
        }
        if (parrotRef.current.lastSpokenId !== handledSpokenId && parrotRef.current.lastSpokenText) {
          handledSpokenId = parrotRef.current.lastSpokenId;
          activeParrotBubble = parrotRef.current.lastSpokenText;
          parrotBubbleTimer = 3.4;
        }
        if (parrotBubbleTimer > 0) parrotBubbleTimer -= dt;

        // Pickups (Parrot, Machete, Obsidian Blade)
        l3f.pickups.forEach((pk) => {
          if (!pk.collected && Math.hypot(pk.x - player.x, pk.y - (player.y - 30)) < 44) {
            pk.collected = true;
            if (pk.kind === 'parrot') {
              soundEngine.playParrot();
              onParrotMeetRef.current();
              activeParrotBubble = 'Squawk! Teach me words [T] and I’ll guide you!';
              parrotBubbleTimer = 4.5;
              showBanner('Met the Forest Parrot! Press [T] anytime to teach it custom dialogue.');
            } else {
              soundEngine.playCoin(true);
              showBanner(`Equipped: ${pk.label}!`);
              onUpdateStatsRef.current((s) => ({
                ...s,
                weapons: [...s.weapons, pk.kind as 'machete' | 'obsidian_blade'],
                equippedWeapon: pk.kind as 'machete' | 'obsidian_blade',
              }));
            }
          }
        });

        // Foraging Food
        l3f.foods.forEach((fd) => {
          if (!fd.collected && Math.hypot(fd.x - player.x, fd.y - (player.y - 28)) < 34) {
            fd.collected = true;
            soundEngine.playCoin(false);
            spawnBurst(fd.x, fd.y, 12, '#4ADE80', 120, 140, 3);
            showBanner(`Ate ${fd.name} (+30 Hunger)`);
            onUpdateStatsRef.current((s) => ({ ...s, hunger: Math.min(s.maxHunger, s.hunger + 30) }));
          }
        });

        // Stinging Nettles
        l3f.nettles.forEach((net) => {
          if (player.x > net.x && player.x < net.x + net.w && Math.abs(player.y - net.y) < 16) {
            damagePlayer(14, -player.facing * 120, -230, 'Overcome by toxic Dark Forest nettles!');
          }
        });

        // Shadow Prowler Enemies
        l3f.enemies.forEach((en) => {
          if (en.hp <= 0) return;
          en.x += en.facing * 75 * dt;
          if (en.x > en.maxX) {
            en.x = en.maxX;
            en.facing = -1;
          }
          if (en.x < en.minX) {
            en.x = en.minX;
            en.facing = 1;
          }
          if (Math.hypot(en.x - player.x, en.y - player.y) < 30) {
            damagePlayer(18, -player.facing * 170, -200, 'Ambushed by a shadow prowler in the dark woods!');
          }
        });

        l3f.coins.forEach((c) => {
          if (!c.collected && Math.hypot(c.x - player.x, c.y - (player.y - 30)) < 32) {
            c.collected = true;
            soundEngine.playCoin(!!c.secret);
            spawnBurst(c.x, c.y, c.secret ? 16 : 9, c.secret ? '#38BDF8' : '#FACC15', 140, 160, 3);
            onUpdateStatsRef.current((s) => ({
              ...s,
              coins: s.coins + (c.secret ? 5 : 1),
              secretRelics: s.secretRelics + (c.secret ? 1 : 0),
            }));
          }
        });

        if (player.x >= l3f.caveEntranceX) {
          finished = true;
          soundEngine.playVictory();
          onLevelCompleteRef.current();
        }
      }

      if (l3c) {
        // Cave murals revealing forgotten past
        l3c.murals.forEach((m, idx) => {
          if (!seenMurals.has(idx) && Math.abs(player.x - m.x) < 60) {
            seenMurals.add(idx);
            showBanner(m.text, 4200);
          }
        });

        // Pendulum traps
        l3c.pendulums.forEach((p) => {
          const ang = Math.sin(globalTime * p.speed + p.phase) * 0.95;
          const bx = p.cx + Math.sin(ang) * p.length;
          const by = p.cy + Math.cos(ang) * p.length;
          if (Math.hypot(bx - player.x, by - (player.y - 32)) < 28) {
            damagePlayer(22, -player.facing * 160, -210, 'Sliced by a hidden shadow-cave pendulum!');
          }
        });

        // Shadow spikes
        l3c.spikes.forEach((sp) => {
          if (player.x > sp.x && player.x < sp.x + sp.w && Math.abs(player.y - sp.y) < 16) {
            damagePlayer(18, -player.facing * 130, -220, 'Impaled on hidden shadow spikes!');
          }
        });

        // Cave enemies
        l3c.enemies.forEach((en) => {
          if (en.hp <= 0) return;
          en.x += en.facing * 85 * dt;
          if (en.x > en.maxX) {
            en.x = en.maxX;
            en.facing = -1;
          }
          if (en.x < en.minX) {
            en.x = en.minX;
            en.facing = 1;
          }
          if (Math.hypot(en.x - player.x, en.y - player.y) < 30) {
            damagePlayer(20, -player.facing * 170, -210, 'Dragged into the cave shadows!');
          }
        });

        if (player.x >= l3c.creatureX - 60) {
          finished = true;
          soundEngine.playRoar();
          onLevelCompleteRef.current();
        }
      }

      // Compute Character Animation Pose
      if (player.ledgeGrab) {
        player.pose = 'wall_cling';
      } else if (player.climbingWall || player.spinningDisc) {
        player.pose = 'cliff_climb';
      } else if (player.swingBar) {
        player.pose = 'bar_swing';
      } else if (player.grappleTarget) {
        player.pose = 'grapple';
      } else if (player.attackTimer > 0) {
        player.pose = 'attack';
      } else if (player.invuln > 0.95) {
        player.pose = 'hurt';
      } else if (player.sliding > 0) {
        player.pose = 'slide';
      } else if (!player.grounded) {
        player.pose = player.vy < 40 ? 'jump' : 'fall';
      } else if (Math.abs(player.vx) > 190) {
        player.pose = 'run';
      } else if (Math.abs(player.vx) > 20) {
        player.pose = 'walk';
      } else {
        player.pose = 'idle';
      }

      // Dynamic Camera Follow + Zoom-in/Zoom-out tension
      let targetZoom = 1.04;
      if (mode === 'LEVEL_1' && player.x - tiger.x < 175) {
        targetZoom = 1.16; // Dramatic zoom-in when tiger surges close!
      } else if (mode === 'LEVEL_2' && (player.climbingWall || player.spinningDisc || player.ledgeGrab)) {
        targetZoom = 1.28; // Close-up cinematic jungle cliff-climbing shot!
      } else if (mode === 'LEVEL_2' && (player.grappleTarget || player.swingBar)) {
        targetZoom = 0.88; // Wide sweeping view during cliff bar & waterfall grapple swings!
      } else if (mode === 'LEVEL_2') {
        targetZoom = 1.04;
      } else if (mode === 'LEVEL_3_CAVE' && l3c && player.x > l3c.creatureX - 320) {
        targetZoom = 1.18; // Zoom in approaching the massive Creature
      }

      const targetCamX =
        player.climbingWall || player.spinningDisc || player.ledgeGrab ? player.x : player.x + player.facing * 65;
      const targetCamY =
        mode === 'LEVEL_2'
          ? player.y - (player.climbingWall || player.spinningDisc || player.ledgeGrab ? 68 : 110)
          : 320;
      cam.x += (targetCamX - cam.x) * Math.min(1, dt * 6);
      cam.y += (targetCamY - cam.y) * Math.min(1, dt * 6);
      cam.zoom += (targetZoom - cam.zoom) * Math.min(1, dt * 3.4);
      cam.shake = Math.max(0, cam.shake - dt * 24);

      // Ambient floating atmosphere particles & particle physics update
      ambientTimer += dt;
      if (ambientTimer >= 0.14) {
        ambientTimer = 0;
        const ambColor =
          mode === 'LEVEL_1'
            ? 'rgba(253, 224, 71, 0.55)'
            : mode === 'LEVEL_2'
            ? 'rgba(241, 245, 249, 0.65)'
            : mode === 'LEVEL_3_CAVE'
            ? 'rgba(56, 189, 248, 0.5)'
            : 'rgba(167, 139, 250, 0.5)';
        particles.push({
          x: cam.x + (Math.random() - 0.5) * 950,
          y: cam.y + (Math.random() - 0.5) * 480,
          vx: -18 + Math.random() * 36,
          vy: -12 + Math.random() * 24,
          life: 1.4,
          maxLife: 1.4,
          size: 2.2,
          color: ambColor,
          grav: 0,
        });
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life -= dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += pt.grav * dt;
        if (pt.life <= 0) particles.splice(i, 1);
      }

      // -------------------- RENDER SCENE --------------------
      ctx.clearRect(0, 0, W, H);
      if (mode === 'LEVEL_1') {
        drawJungleRuinsBackdrop(ctx, W, H, cam.x, globalTime);
      } else if (mode === 'LEVEL_2') {
        drawMountainPeakBackdrop(ctx, W, H, cam.x, cam.y, globalTime);
      } else {
        drawDarkForestBackdrop(ctx, W, H, cam.x, globalTime, mode === 'LEVEL_3_CAVE');
      }

      ctx.save();
      ctx.translate(W / 2 + (Math.random() - 0.5) * cam.shake, H / 2 + (Math.random() - 0.5) * cam.shake);
      ctx.scale(cam.zoom, cam.zoom);
      ctx.translate(-cam.x, -cam.y);

      // Draw Continuous Mountain Cliff Column Backing behind Level 2 rock climbing zones
      if (l2) {
        drawCliffColumnBacking(ctx, 340, 3635, 340, 1920, globalTime);
        drawCliffColumnBacking(ctx, 860, 1620, 360, 2060, globalTime);
        drawCliffColumnBacking(ctx, 1400, 320, 360, 1360, globalTime);
      }

      // Draw Detailed Curved Platforms with Grass, Masonry Shading & Biome Tint
      const viewW = W / cam.zoom;
      const biomeTint =
        mode === 'LEVEL_3'
          ? 'forest'
          : mode === 'LEVEL_3_CAVE'
          ? 'cave'
          : mode === 'LEVEL_2'
          ? 'mountain'
          : 'jungle';
      platforms.forEach((p) => drawDetailedPlatform(ctx, p, globalTime, cam.x, viewW, biomeTint));

      // Draw Checkpoint Shrines
      checkpoints.forEach((cp) => {
        if (Math.abs(cp.x - cam.x) < viewW) {
          drawCheckpointShrine(ctx, cp.x, cp.y, !!cp.activated, globalTime);
        }
      });

      // Level 1 specific visuals
      if (l1) {
        l1.arches.forEach((a) => {
          if (Math.abs(a.x - cam.x) < viewW) drawDetailedArch(ctx, a, globalTime);
        });
        l1.signs.forEach((sg) => {
          if (Math.abs(sg.x - cam.x) > viewW) return;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
          ctx.strokeStyle = 'rgba(217, 155, 38, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(sg.x - 140, sg.y - 24, 280, 26, 7);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FDE68A';
          ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(sg.text, sg.x, sg.y - 7);
        });
        l1.coins.forEach((c) => {
          if (!c.collected && Math.abs(c.x - cam.x) < viewW) {
            drawCollectableCoin(ctx, c.x, c.y, globalTime, c.secret);
          }
        });
        // Sanctum goal chest
        drawTreasureChest(ctx, l1.goalX, l1.goalY, 1.2);
        // Chasing Sabre-Toothed Tiger
        drawSabreTiger(ctx, tiger.x, tiger.y, 1, globalTime, tiger.slowTimer > 2.2, 1.18);
      }

      // Level 2 specific visuals
      if (l2) {
        const targetHoldSet = player.nextHoldId ? new Set([player.nextHoldId]) : undefined;
        // Massive Rock-Climbing Boulder Cliffs (rendered behind Hero)
        l2.boulders.forEach((wall) => {
          if (wall.x + wall.w < cam.x - viewW || wall.x > cam.x + viewW) return;
          drawClimbingBoulderWall(ctx, wall, globalTime, player.activeHoldId, targetHoldSet);
        });
        // Cliff-Mounted Spinning Discs (integrated directly into rock face)
        l2.spinDiscs.forEach((disc) => {
          if (Math.abs(disc.y - cam.y) > H / cam.zoom + 160) return;
          const activeGrip = player.spinningDisc?.id === disc.id ? player.spinningDisc.gripIndex : null;
          const inReach =
            activeGrip === null &&
            Math.hypot(disc.x - player.x, disc.y - (player.y - 42)) < 210 &&
            disc.y < player.y;
          drawCliffSpinDisc(ctx, disc, globalTime, activeGrip, inReach);
        });
        // Cliff-Wall-Mounted Climbing Bars (generous catch zone)
        l2.bars.forEach((bar) => {
          if (Math.abs(bar.y - cam.y) > H / cam.zoom + 140) return;
          const inCatchRange =
            player.swingBar?.id !== bar.id &&
            Math.hypot(bar.x - player.x, bar.y - (player.y - 44)) < 200 &&
            bar.y < player.y + 20;
          drawSwingBar(ctx, bar, globalTime, player.swingBar?.id === bar.id, inCatchRange);
        });
        l2.signs.forEach((sg) => {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
          ctx.strokeStyle = 'rgba(217, 155, 38, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(sg.x - 195, sg.y - 24, 390, 26, 7);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FDE68A';
          ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(sg.text, sg.x, sg.y - 7);
        });
        // Detailed Grapple anchors + In-Range Latch Target Ring
        let inRangeAnchorId: string | null = null;
        if (statsRef.current.hasGrappleHook && !player.grappleTarget) {
          let bestDist = 580;
          for (const a of l2.anchors) {
            const d = Math.hypot(a.x - player.x, a.y - (player.y - 38));
            if (d < bestDist) {
              bestDist = d;
              inRangeAnchorId = a.id;
            }
          }
        }
        l2.anchors.forEach((a) => {
          const isTarget = a.id === inRangeAnchorId;
          const pulse = (isTarget ? 26 : 18) + Math.sin(globalTime * 5) * 3;
          const ag = ctx.createRadialGradient(a.x, a.y, 4, a.x, a.y, pulse);
          ag.addColorStop(0, isTarget ? 'rgba(56, 189, 248, 0.72)' : 'rgba(250, 204, 21, 0.45)');
          ag.addColorStop(1, 'rgba(250, 204, 21, 0)');
          ctx.fillStyle = ag;
          ctx.beginPath();
          ctx.arc(a.x, a.y, pulse, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#475569';
          ctx.beginPath();
          ctx.roundRect(a.x - 10, a.y - 18, 20, 12, 4);
          ctx.fill();
          ctx.strokeStyle = isTarget ? '#38BDF8' : '#FACC15';
          ctx.lineWidth = isTarget ? 4 : 3.5;
          ctx.beginPath();
          ctx.arc(a.x, a.y, 11, 0, Math.PI * 2);
          ctx.stroke();
          if (isTarget) {
            ctx.fillStyle = '#BAE6FD';
            ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('GRAPPLE [E]', a.x, a.y - 24);
          }
        });
        // Active Pendulum Grapple Rope
        if (player.grappleTarget) {
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 3.4;
          ctx.beginPath();
          ctx.moveTo(player.x, player.y - 42);
          ctx.lineTo(player.grappleTarget.x, player.grappleTarget.y);
          ctx.stroke();
        }
        // Shaded Gear Pickups
        l2.pickups.forEach((pk) => {
          if (pk.collected) return;
          const bob = Math.sin(globalTime * 3.5) * 4;
          const og = ctx.createRadialGradient(pk.x, pk.y + bob, 2, pk.x, pk.y + bob, 26);
          og.addColorStop(0, 'rgba(250, 204, 21, 0.75)');
          og.addColorStop(1, 'rgba(250, 204, 21, 0)');
          ctx.fillStyle = og;
          ctx.beginPath();
          ctx.arc(pk.x, pk.y + bob, 26, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#FACC15';
          ctx.beginPath();
          ctx.arc(pk.x, pk.y + bob, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#92400E';
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = '#F8FAFC';
          ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(pk.label, pk.x, pk.y + bob - 22);
        });
        // Crawling Insects
        l2.insects.forEach((ins) => {
          const biting = Math.hypot(ins.x - player.x, ins.y - player.y) < 75;
          drawClimbingInsect(ctx, ins.x, ins.y, globalTime, biting, ins.facing);
        });
        l2.coins.forEach((c) => !c.collected && drawCollectableCoin(ctx, c.x, c.y, globalTime, c.secret));
        drawTreasureChest(ctx, l2.goalX, l2.goalY, 1.15);

        // Glowing Ledge-Grab Rim & Prompt when near top of climbing frame or platform ledge
        if (grabbableLedge && !player.ledgeGrab) {
          const gp = grabbableLedge.plat;
          ctx.save();
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(Math.max(gp.x, grabbableLedge.grabX - 42), gp.y + 1);
          ctx.lineTo(Math.min(gp.x + gp.w, grabbableLedge.grabX + 42), gp.y + 1);
          ctx.stroke();

          ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(grabbableLedge.grabX - 66, gp.y - 26, 132, 20, 5);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#BAE6FD';
          ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('PRESS [A] GRAB LEDGE', grabbableLedge.grabX, gp.y - 12);
          ctx.restore();
        }
      }

      // Level 3 Forest visuals
      if (l3f) {
        // Curved thorny nettles with violet tips
        l3f.nettles.forEach((net) => {
          if (Math.abs(net.x - cam.x) > viewW) return;
          for (let nx = net.x; nx < net.x + net.w; nx += 14) {
            const sway = Math.sin(globalTime * 2.5 + nx) * 2;
            const ng = ctx.createLinearGradient(nx, net.y - 24, nx, net.y);
            ng.addColorStop(0, '#C084FC');
            ng.addColorStop(0.4, '#6B21A8');
            ng.addColorStop(1, '#3B0764');
            ctx.fillStyle = ng;
            ctx.beginPath();
            ctx.moveTo(nx, net.y);
            ctx.quadraticCurveTo(nx + 4, net.y - 12, nx + 7 + sway, net.y - 22);
            ctx.quadraticCurveTo(nx + 10, net.y - 12, nx + 14, net.y);
            ctx.closePath();
            ctx.fill();
          }
        });
        // Shaded glossy foods with leaves
        l3f.foods.forEach((fd) => {
          if (fd.collected || Math.abs(fd.x - cam.x) > viewW) return;
          const bob = Math.sin(globalTime * 3 + fd.x) * 2.5;
          const fg = ctx.createRadialGradient(fd.x - 3, fd.y - 3 + bob, 2, fd.x, fd.y + bob, 11);
          fg.addColorStop(0, '#FFFFFF');
          fg.addColorStop(0.25, fd.color);
          fg.addColorStop(1, '#1E293B');
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.arc(fd.x, fd.y + bob, 10.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#22C55E';
          ctx.beginPath();
          ctx.ellipse(fd.x + 3, fd.y - 11 + bob, 5, 2.5, -0.5, 0, Math.PI * 2);
          ctx.fill();
        });
        // Pickups
        l3f.pickups.forEach((pk) => {
          if (pk.collected) return;
          if (pk.kind === 'parrot') {
            drawParrot(ctx, pk.x, pk.y, -1, globalTime, true, true, 1.1);
          } else {
            const col = pk.kind === 'obsidian_blade' ? '#A855F7' : '#F59E0B';
            const glow = ctx.createRadialGradient(pk.x, pk.y, 2, pk.x, pk.y, 26);
            glow.addColorStop(0, col);
            glow.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(pk.x, pk.y, 26, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.arc(pk.x, pk.y, 12, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#F8FAFC';
            ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(pk.label, pk.x, pk.y - 19);
          }
        });
        // Enemies
        l3f.enemies.forEach((en) => {
          if (en.hp <= 0 || Math.abs(en.x - cam.x) > viewW) return;
          drawCaveCreature(ctx, en.x, en.y, globalTime, 0.80, false, player.x < en.x ? -1 : 1);
        });
        l3f.coins.forEach((c) => {
          if (!c.collected && Math.abs(c.x - cam.x) < viewW) {
            drawCollectableCoin(ctx, c.x, c.y, globalTime, c.secret);
          }
        });
        // Layered Cave entrance arch with eerie cyan aura
        const cg = ctx.createRadialGradient(l3f.caveEntranceX, l3f.groundY - 25, 10, l3f.caveEntranceX, l3f.groundY - 25, 90);
        cg.addColorStop(0, 'rgba(56, 189, 248, 0.35)');
        cg.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(l3f.caveEntranceX, l3f.groundY - 25, 90, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.arc(l3f.caveEntranceX, l3f.groundY, 68, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#020617';
        ctx.beginPath();
        ctx.arc(l3f.caveEntranceX, l3f.groundY, 54, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#38BDF8';
        ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('WHISPERING CAVE', l3f.caveEntranceX, l3f.groundY - 76);
      }

      // Level 3 Cave visuals
      if (l3c) {
        l3c.pendulums.forEach((p) => {
          if (Math.abs(p.cx - cam.x) > viewW) return;
          const ang = Math.sin(globalTime * p.speed + p.phase) * 0.95;
          const bx = p.cx + Math.sin(ang) * p.length;
          const by = p.cy + Math.cos(ang) * p.length;
          ctx.strokeStyle = '#64748B';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(p.cx, p.cy);
          ctx.lineTo(bx, by);
          ctx.stroke();

          // Shaded curved crescent axe-blade
          ctx.save();
          ctx.translate(bx, by);
          ctx.rotate(-ang);
          const bg = ctx.createLinearGradient(-26, -12, 26, 22);
          bg.addColorStop(0, '#F8FAFC');
          bg.addColorStop(0.5, '#94A3B8');
          bg.addColorStop(1, '#334155');
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.arc(0, 0, 23, 0, Math.PI, false);
          ctx.quadraticCurveTo(0, 6, -23, 0);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        });
        l3c.spikes.forEach((sp) => {
          if (Math.abs(sp.x - cam.x) > viewW) return;
          for (let sx = sp.x; sx < sp.x + sp.w; sx += 14) {
            const sg = ctx.createLinearGradient(sx, sp.y - 24, sx + 14, sp.y);
            sg.addColorStop(0, '#E2E8F0');
            sg.addColorStop(1, '#475569');
            ctx.fillStyle = sg;
            ctx.beginPath();
            ctx.moveTo(sx, sp.y);
            ctx.lineTo(sx + 7, sp.y - 24);
            ctx.lineTo(sx + 14, sp.y);
            ctx.closePath();
            ctx.fill();
          }
        });
        l3c.enemies.forEach((en) => {
          if (en.hp <= 0 || Math.abs(en.x - cam.x) > viewW) return;
          drawCaveCreature(ctx, en.x, en.y, globalTime, 0.85, false, player.x < en.x ? -1 : 1);
        });
        // Massive Memory Creature awaiting at end
        drawCaveCreature(ctx, l3c.creatureX, l3c.groundY, globalTime, 1.68, false, -1);
      }

      // Draw Hero
      drawHero(ctx, {
        x: player.x,
        y: player.y,
        facing: player.facing,
        pose: player.pose,
        time: globalTime,
        outfit: outfitRef.current,
        weapon: statsRef.current.equippedWeapon,
        hasSafetyGear: statsRef.current.hasSafetyGear,
        invulnerable: player.invuln > 0,
        attackProgress: player.attackTimer > 0 ? 1 - player.attackTimer / 0.34 : 0,
        climbLeftReach: player.climbLeftReach,
        climbRightReach: player.climbRightReach,
        speedStreak: l1
          ? Math.min(1, l1Prog * (Math.abs(player.vx) / 360))
          : Math.min(1, Math.hypot(player.vx, player.vy) / 520),
        swingTilt: player.swingBar
          ? player.swingBar.angle * 0.45
          : player.grappleTarget
          ? Math.max(-0.4, Math.min(0.4, player.vx / 700))
          : 0,
      });

      // Kinetic Wind Streaks when grappling, bar-swinging, or sprinting fast
      const heroSpd = Math.hypot(player.vx, player.vy);
      if (player.grappleTarget || player.swingBar || heroSpd > 335) {
        ctx.save();
        ctx.strokeStyle = player.swingBar || player.grappleTarget ? 'rgba(186, 230, 253, 0.45)' : 'rgba(254, 240, 138, 0.32)';
        ctx.lineWidth = 1.6;
        const dirX = player.vx >= 0 ? -1 : 1;
        for (let s = 0; s < 4; s++) {
          const sx = player.x + dirX * (22 + ((globalTime * 190 + s * 19) % 34));
          const sy = player.y - 16 - s * 13;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + dirX * 26, sy - player.vy * 0.025);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Wrong-move warning badge above climber on cliff
      if (player.climbingWall && player.climbWrongTimer > 0 && player.climbHintText) {
        ctx.save();
        ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
        const tw = Math.max(150, ctx.measureText(player.climbHintText).width + 22);
        ctx.fillStyle = 'rgba(124, 45, 18, 0.94)';
        ctx.strokeStyle = '#FB923C';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(player.x - tw * 0.5, player.y - 102, tw, 22, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFEDD5';
        ctx.textAlign = 'center';
        ctx.fillText(player.climbHintText, player.x, player.y - 87);
        ctx.restore();
      }

      // Ledge-Grabbed prompt above hero instructing climb onto platform
      if (player.ledgeGrab) {
        ctx.save();
        const msg = 'LEDGE GRABBED! Press [W / Space / D] onto Platform';
        ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
        const tw = Math.max(220, ctx.measureText(msg).width + 22);
        ctx.fillStyle = 'rgba(8, 47, 73, 0.94)';
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(player.x - tw * 0.5, player.y - 112, tw, 22, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#E0F2FE';
        ctx.textAlign = 'center';
        ctx.fillText(msg, player.x, player.y - 97);
        ctx.restore();
      }

      // Flying Parrot Companion in Level 3 & Cave
      if ((mode === 'LEVEL_3' || mode === 'LEVEL_3_CAVE') && parrotRef.current.met) {
        const px = player.x - player.facing * 42;
        const py = player.y - 72;
        drawParrot(ctx, px, py, player.facing, globalTime, true, parrotBubbleTimer > 0, 0.92);
        if (parrotBubbleTimer > 0 && activeParrotBubble) {
          ctx.save();
          ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
          const tw = Math.max(110, ctx.measureText(activeParrotBubble).width + 20);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(px - tw / 2, py - 46, tw, 24, 7);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FEF08A';
          ctx.textAlign = 'center';
          ctx.fillText(activeParrotBubble, px, py - 30);
          ctx.restore();
        }
      }

      // World particles
      particles.forEach((pt) => {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      // World-space Dark Forest Purple-Light Illumination & Hero Ground Cast Shadow
      if (mode === 'LEVEL_3') {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const heroAura = ctx.createRadialGradient(player.x, player.y - 36, 8, player.x, player.y - 36, 155);
        heroAura.addColorStop(0, 'rgba(192, 132, 252, 0.22)');
        heroAura.addColorStop(0.55, 'rgba(126, 34, 206, 0.11)');
        heroAura.addColorStop(1, 'rgba(88, 28, 135, 0)');
        ctx.fillStyle = heroAura;
        ctx.beginPath();
        ctx.arc(player.x, player.y - 36, 155, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();

      // Dark Forest Purple-Light Color Theory & Volumetric Beams Pass
      if (mode === 'LEVEL_3') {
        ctx.save();
        // Diagonal purple moonlight beams across foreground
        for (let b = 0; b < 4; b++) {
          const bx = ((b * 340 - cam.x * 0.22) % (W + 380) + (W + 380)) % (W + 380) - 160;
          const beam = ctx.createLinearGradient(bx, 0, bx + 160, H * 0.92);
          beam.addColorStop(0, 'rgba(216, 180, 254, 0.14)');
          beam.addColorStop(0.55, 'rgba(147, 51, 234, 0.08)');
          beam.addColorStop(1, 'rgba(59, 7, 100, 0)');
          ctx.fillStyle = beam;
          ctx.beginPath();
          ctx.moveTo(bx, 0);
          ctx.lineTo(bx + 70, 0);
          ctx.lineTo(bx + 240, H);
          ctx.lineTo(bx + 90, H);
          ctx.closePath();
          ctx.fill();
        }
        // Subtle cool-amethyst global light tint + warm-plum shadow balance
        const purpleTint = ctx.createLinearGradient(0, 0, 0, H);
        purpleTint.addColorStop(0, 'rgba(168, 85, 247, 0.14)');
        purpleTint.addColorStop(0.55, 'rgba(126, 34, 206, 0.08)');
        purpleTint.addColorStop(1, 'rgba(22, 8, 42, 0.24)');
        ctx.fillStyle = purpleTint;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }

      // Biome-matched subtle edge vignette
      const biomeVig = ctx.createRadialGradient(W * 0.5, H * 0.48, W * 0.28, W * 0.5, H * 0.5, W * 0.72);
      biomeVig.addColorStop(0, 'rgba(0,0,0,0)');
      biomeVig.addColorStop(
        1,
        mode === 'LEVEL_3_CAVE'
          ? 'rgba(2, 6, 20, 0.52)'
          : mode === 'LEVEL_3'
          ? 'rgba(16, 6, 34, 0.56)'
          : 'rgba(8, 18, 14, 0.28)'
      );
      ctx.fillStyle = biomeVig;
      ctx.fillRect(0, 0, W, H);

      // Subtle screen-space progress indicator (top-left)
      const pct = (() => {
        if (l1) return Math.max(0, Math.min(100, Math.round((player.x / l1.goalX) * 100)));
        if (l2) {
          const climbProg = (l2.startY - player.y) / (l2.startY - l2.goalY);
          return Math.max(0, Math.min(100, Math.round(climbProg * 100)));
        }
        if (l3f) return Math.max(0, Math.min(100, Math.round((player.x / l3f.caveEntranceX) * 100)));
        if (l3c) return Math.max(0, Math.min(100, Math.round((player.x / l3c.creatureX) * 100)));
        return 0;
      })();
      ctx.fillStyle = 'rgba(10, 18, 16, 0.72)';
      ctx.beginPath();
      ctx.roundRect(16, 16, 148, 26, 7);
      ctx.fill();
      ctx.fillStyle = '#D99B26';
      ctx.beginPath();
      ctx.roundRect(20, 20, Math.max(6, (140 * pct) / 100), 18, 4);
      ctx.fill();
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Stage · ${pct}%`, 90, 33);

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [mode]);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (mode !== 'LEVEL_2' || !isClimbingCliffRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
    if (relX < 0.38) {
      actionQueueRef.current.climbLeft = true;
      climbHoldRef.current = 'left';
    } else if (relX > 0.62) {
      actionQueueRef.current.climbRight = true;
      climbHoldRef.current = 'right';
    } else {
      actionQueueRef.current.climbBoth = true;
      climbHoldRef.current = 'both';
    }
  };

  const handleCanvasPointerUp = () => {
    climbHoldRef.current = null;
  };

  return (
    <div className="w-full max-w-[1140px] mx-auto space-y-3">
      <div className="relative aspect-video rounded-xl overflow-hidden border border-[#2F4037] bg-[#070B0A] shadow-2xl">
        <canvas
          ref={canvasRef}
          width={1040}
          height={585}
          onPointerDown={handleCanvasPointerDown}
          onPointerUp={handleCanvasPointerUp}
          onPointerLeave={handleCanvasPointerUp}
          className={`w-full h-full block ${isClimbingCliff ? 'cursor-grab active:cursor-grabbing' : ''}`}
        />

        {/* Dynamic Event Banner */}
        {bannerMsg && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg bg-black/80 border border-[#D99B26]/45 text-xs sm:text-sm font-medium text-[#F8E7B8] shadow-lg pointer-events-none whitespace-nowrap max-w-[92%] truncate">
            {bannerMsg}
          </div>
        )}

        {/* Whispering Dusk Indicator in Level 3 */}
        {mode === 'LEVEL_3' && (
          <div className="absolute top-4 right-4 px-3 py-1.5 rounded-lg bg-black/70 border border-[#38BDF8]/30 text-xs text-[#BAE6FD] flex items-center gap-2">
            <Compass className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span className="font-mono-num">
              Whispers: {Math.floor(whisperClock / 60)}:{String(whisperClock % 60).padStart(2, '0')} / 7:00
            </span>
          </div>
        )}
      </div>

      {/* Responsive Controls Bar (Keyboard hints + clickable touch controls) */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#101915] border border-[#26362E] rounded-xl px-4 py-2.5">
        <div className="flex items-center gap-2 flex-wrap">
          {mode !== 'LEVEL_3_CANOE' ? (
            <>
              <button
                onMouseDown={() => {
                  keysRef.current['a'] = true;
                  actionQueueRef.current.climbLeft = true;
                }}
                onMouseUp={() => (keysRef.current['a'] = false)}
                onMouseLeave={() => (keysRef.current['a'] = false)}
                onTouchStart={() => {
                  keysRef.current['a'] = true;
                  actionQueueRef.current.climbLeft = true;
                }}
                onTouchEnd={() => (keysRef.current['a'] = false)}
                className="px-3 py-1.5 rounded-lg bg-[#1A2721] hover:bg-[#23352D] border border-[#2F443A] text-xs font-semibold text-[#E8DEC8] cursor-pointer select-none"
              >
                ← Left / Grab Ledge (A)
              </button>
              <button
                onMouseDown={() => (keysRef.current['d'] = true)}
                onMouseUp={() => (keysRef.current['d'] = false)}
                onMouseLeave={() => (keysRef.current['d'] = false)}
                onTouchStart={() => (keysRef.current['d'] = true)}
                onTouchEnd={() => (keysRef.current['d'] = false)}
                className="px-3 py-1.5 rounded-lg bg-[#1A2721] hover:bg-[#23352D] border border-[#2F443A] text-xs font-semibold text-[#E8DEC8] cursor-pointer select-none"
              >
                Move Right (D) →
              </button>
              <button
                onClick={() => (actionQueueRef.current.jump = true)}
                className="px-3.5 py-1.5 rounded-lg bg-[#D99B26] hover:bg-[#E7AD3B] text-[#14100A] text-xs font-bold cursor-pointer select-none"
              >
                Jump (Space)
              </button>
              {mode === 'LEVEL_1' && (
                <button
                  onMouseDown={() => (keysRef.current['s'] = true)}
                  onMouseUp={() => (keysRef.current['s'] = false)}
                  className="px-3 py-1.5 rounded-lg bg-[#1A2721] hover:bg-[#23352D] border border-[#2F443A] text-xs font-semibold text-[#E8DEC8] cursor-pointer select-none"
                >
                  Slide (S)
                </button>
              )}
              {mode === 'LEVEL_2' && (
                <>
                  <button
                    onMouseDown={() => {
                      actionQueueRef.current.climbLeft = true;
                      climbHoldRef.current = 'left';
                    }}
                    onMouseUp={() => (climbHoldRef.current = null)}
                    onMouseLeave={() => (climbHoldRef.current = null)}
                    onTouchStart={() => {
                      actionQueueRef.current.climbLeft = true;
                      climbHoldRef.current = 'left';
                    }}
                    onTouchEnd={() => (climbHoldRef.current = null)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer select-none transition-colors ${
                      isClimbingCliff
                        ? 'bg-[#0E7490] hover:bg-[#0891B2] border-[#38BDF8] text-white'
                        : 'bg-[#1A2721] hover:bg-[#23352D] border-[#2F443A] text-[#E8DEC8]'
                    }`}
                  >
                    Climb Left
                  </button>
                  <button
                    onMouseDown={() => {
                      actionQueueRef.current.climbBoth = true;
                      climbHoldRef.current = 'both';
                    }}
                    onMouseUp={() => (climbHoldRef.current = null)}
                    onMouseLeave={() => (climbHoldRef.current = null)}
                    onTouchStart={() => {
                      actionQueueRef.current.climbBoth = true;
                      climbHoldRef.current = 'both';
                    }}
                    onTouchEnd={() => (climbHoldRef.current = null)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer select-none transition-colors ${
                      isClimbingCliff
                        ? 'bg-[#0369A1] hover:bg-[#0284C7] border-[#38BDF8] text-white'
                        : 'bg-[#1A2721] hover:bg-[#23352D] border-[#2F443A] text-[#E8DEC8]'
                    }`}
                  >
                    Climb Both (W)
                  </button>
                  <button
                    onMouseDown={() => {
                      actionQueueRef.current.climbRight = true;
                      climbHoldRef.current = 'right';
                    }}
                    onMouseUp={() => (climbHoldRef.current = null)}
                    onMouseLeave={() => (climbHoldRef.current = null)}
                    onTouchStart={() => {
                      actionQueueRef.current.climbRight = true;
                      climbHoldRef.current = 'right';
                    }}
                    onTouchEnd={() => (climbHoldRef.current = null)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer select-none transition-colors ${
                      isClimbingCliff
                        ? 'bg-[#0E7490] hover:bg-[#0891B2] border-[#38BDF8] text-white'
                        : 'bg-[#1A2721] hover:bg-[#23352D] border-[#2F443A] text-[#E8DEC8]'
                    }`}
                  >
                    Climb Right
                  </button>
                  {stats.hasGrappleHook && (
                    <button
                      onClick={() => (actionQueueRef.current.grapple = true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0EA5E9] text-white text-xs font-bold cursor-pointer select-none"
                    >
                      <Anchor className="w-3.5 h-3.5" />
                      <span>Grapple (E)</span>
                    </button>
                  )}
                </>
              )}
              {(mode === 'LEVEL_3' || mode === 'LEVEL_3_CAVE') && stats.equippedWeapon !== 'none' && (
                <button
                  onClick={() => (actionQueueRef.current.attack = true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#B91C1C] hover:bg-[#DC2626] text-white text-xs font-bold cursor-pointer select-none"
                >
                  <Sword className="w-3.5 h-3.5" />
                  <span>Attack (F)</span>
                </button>
              )}
            </>
          ) : (
            <>
              <button
                onMouseDown={() => (keysRef.current['w'] = true)}
                onMouseUp={() => (keysRef.current['w'] = false)}
                onMouseLeave={() => (keysRef.current['w'] = false)}
                className="px-3 py-1.5 rounded-lg bg-[#1A2721] border border-[#2F443A] text-xs font-semibold text-[#E8DEC8] cursor-pointer"
              >
                Steer Up (W)
              </button>
              <button
                onMouseDown={() => (keysRef.current['s'] = true)}
                onMouseUp={() => (keysRef.current['s'] = false)}
                onMouseLeave={() => (keysRef.current['s'] = false)}
                className="px-3 py-1.5 rounded-lg bg-[#1A2721] border border-[#2F443A] text-xs font-semibold text-[#E8DEC8] cursor-pointer"
              >
                Steer Down (S)
              </button>
              <button
                onClick={() => (actionQueueRef.current.row = true)}
                className="px-4 py-1.5 rounded-lg bg-[#D99B26] hover:bg-[#E7AD3B] text-[#14100A] text-xs font-bold cursor-pointer"
              >
                Row Paddle (Space)
              </button>
            </>
          )}
        </div>

        <div className="flex items-center gap-3 text-xs text-[#9BB0A4]">
          {stats.hasSafetyGear && (
            <span className="inline-flex items-center gap-1 text-[#FACC15]">
              <Shield className="w-3.5 h-3.5" /> Safety Gear
            </span>
          )}
          {parrot.met && (
            <button
              onClick={onOpenParrotTrainer}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#162923] hover:bg-[#203B32] border border-[#38BDF8]/40 text-[#BAE6FD] font-semibold cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Teach Parrot (T)</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
