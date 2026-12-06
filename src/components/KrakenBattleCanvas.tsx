import React, { useEffect, useRef, useState } from 'react';
import {
  drawHero,
  drawKraken,
  drawParrot,
  drawTaperedTentacle,
  drawTreasureChest,
} from '../engine/characterRenderer';
import { OutfitConfig, ParrotState, PlayerStats, WeaponType } from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import { Anchor, Crosshair, MessageCircle, Shield, Sparkles, Sword, Zap } from 'lucide-react';

interface KrakenBattleCanvasProps {
  outfit: OutfitConfig;
  stats: PlayerStats;
  parrot: ParrotState;
  savedCheckpoint: number;
  onCheckpointReached: (checkpoint: number) => void;
  onUpdateStats: (updater: (prev: PlayerStats) => PlayerStats) => void;
  onOpenParrotTrainer: () => void;
  onVictory: () => void;
  onGameOver: (reason: string) => void;
}

interface TentacleStrike {
  id: number;
  x: number;
  baseY: number;
  state: 'warning' | 'slamming' | 'pinned' | 'retracting';
  timer: number;
  hp: number;
  maxHp: number;
  hurtFlash: number;
  damagedPlayer: boolean;
}

interface SweepWave {
  x: number;
  vx: number;
  side: 1 | -1;
  y: number;
  hitPlayer: boolean;
}

interface InkOrb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  reflected: boolean;
}

interface SupplyCrate {
  checkpoint: number;
  weapon: WeaponType;
  label: string;
  damage: number;
  x: number;
  y: number;
  vy: number;
  collected: boolean;
}

interface DeckCannon {
  x: number;
  y: number;
  facing: 1 | -1;
  cooldown: number;
  maxCooldown: number;
  flash: number;
}

interface Cannonball {
  x: number;
  y: number;
  vx: number;
  vy: number;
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

const DECK_Y = 448;
const SHIP_LEFT = 74;
const SHIP_RIGHT = 966;

const PLATFORMS = [
  { x: 74, y: 356, w: 195, h: 16, label: 'Quarterdeck' },
  { x: 772, y: 356, w: 194, h: 16, label: 'Forecastle' },
  { x: 395, y: 274, w: 250, h: 14, label: 'Rigging Yard' },
];

const KRAKEN_MAX_HP = 1200;

const CHECKPOINT_THRESHOLDS = [
  {
    checkpoint: 1,
    hpThreshold: 860,
    weapon: 'harpoon_pike' as WeaponType,
    label: 'Barbed Harpoon Pike',
    damage: 54,
    heal: 25,
    gold: 20,
    x: 245,
  },
  {
    checkpoint: 2,
    hpThreshold: 500,
    weapon: 'storm_trident' as WeaponType,
    label: 'Storm-Forged Trident',
    damage: 86,
    heal: 30,
    gold: 30,
    x: 785,
  },
  {
    checkpoint: 3,
    hpThreshold: 230,
    weapon: 'leviathan_cleaver' as WeaponType,
    label: 'Leviathan Anchor Cleaver',
    damage: 128,
    heal: 35,
    gold: 45,
    x: 520,
  },
];

function weaponDamage(w: WeaponType): { dmg: number; reach: number; name: string } {
  switch (w) {
    case 'leviathan_cleaver':
      return { dmg: 128, reach: 175, name: 'Leviathan Anchor Cleaver' };
    case 'storm_trident':
      return { dmg: 86, reach: 158, name: 'Storm-Forged Trident' };
    case 'harpoon_pike':
      return { dmg: 54, reach: 142, name: 'Barbed Harpoon Pike' };
    case 'obsidian_blade':
      return { dmg: 38, reach: 112, name: 'Obsidian Blade' };
    case 'cutlass':
    default:
      return { dmg: 28, reach: 108, name: 'Captain’s Cutlass' };
  }
}

function checkpointStartData(cp: number): { hp: number; weapon: WeaponType } {
  if (cp >= 3) return { hp: 230, weapon: 'leviathan_cleaver' };
  if (cp === 2) return { hp: 500, weapon: 'storm_trident' };
  if (cp === 1) return { hp: 860, weapon: 'harpoon_pike' };
  return { hp: KRAKEN_MAX_HP, weapon: 'cutlass' };
}

export const KrakenBattleCanvas: React.FC<KrakenBattleCanvasProps> = ({
  outfit,
  stats,
  parrot,
  savedCheckpoint,
  onCheckpointReached,
  onUpdateStats,
  onOpenParrotTrainer,
  onVictory,
  onGameOver,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const actionsRef = useRef({ jump: false, attack: false, dash: false, interact: false });

  const statsRef = useRef(stats);
  statsRef.current = stats;
  const parrotRef = useRef(parrot);
  parrotRef.current = parrot;

  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const startCfg = checkpointStartData(savedCheckpoint);

  const [hudState, setHudState] = useState({
    krakenHp: startCfg.hp,
    krakenMaxHp: KRAKEN_MAX_HP,
    checkpoint: savedCheckpoint,
    toolName: weaponDamage(stats.equippedWeapon === 'none' ? startCfg.weapon : stats.equippedWeapon).name,
    toolDmg: weaponDamage(stats.equippedWeapon === 'none' ? startCfg.weapon : stats.equippedWeapon).dmg,
    nearPrompt: null as string | null,
    crateWaiting: false,
  });

  useEffect(() => {
    const start = checkpointStartData(savedCheckpoint);
    if (savedCheckpoint > 0) {
      onUpdateStats((prev) => ({
        ...prev,
        hp: prev.maxHp,
        weapons: prev.weapons.includes(start.weapon) ? prev.weapons : [...prev.weapons, start.weapon],
        equippedWeapon: start.weapon,
      }));
      setBannerMsg(`Checkpoint ${savedCheckpoint} Restored · ${weaponDamage(start.weapon).name} Equipped!`);
    } else {
      onUpdateStats((prev) => ({
        ...prev,
        weapons: prev.weapons.includes('cutlass') ? prev.weapons : [...prev.weapons, 'cutlass'],
        equippedWeapon:
          prev.equippedWeapon === 'none' || prev.equippedWeapon === 'dagger' ? 'cutlass' : prev.equippedWeapon,
      }));
      setBannerMsg('The Abyssal Kraken Approaches! Strike Tentacles & Fire Deck Cannons [E]!');
    }
    const timer = window.setTimeout(() => setBannerMsg(null), 3800);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current[k] = true;
      if (k === ' ' || k === 'w' || k === 'arrowup') {
        e.preventDefault();
        actionsRef.current.jump = true;
      } else if (k === 'f' || k === 'j') {
        e.preventDefault();
        actionsRef.current.attack = true;
      } else if (k === 'shift' || k === 'k') {
        actionsRef.current.dash = true;
      } else if (k === 'e') {
        actionsRef.current.interact = true;
      } else if (k === 't' && parrotRef.current.met) {
        onOpenParrotTrainer();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [onOpenParrotTrainer]);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let ended = false;

    const init = checkpointStartData(savedCheckpoint);
    let krakenHp = init.hp;
    let currentCheckpoint = savedCheckpoint;
    let krakenHurtFlash = 0;
    let shakeTimer = 0;
    let victoryTimer = -1;
    let lightningFlash = 0;

    // Player state
    let px = 520;
    let py = DECK_Y;
    let vx = 0;
    let vy = 0;
    let facing: 1 | -1 = 1;
    let onGround = true;
    let invulnTimer = 0;
    let attackTimer = 0;
    let attackCooldown = 0;
    let dashTimer = 0;
    let dashCooldown = 0;
    let dropThroughTimer = 0;

    const tentacles: TentacleStrike[] = [];
    const sweeps: SweepWave[] = [];
    const inkOrbs: InkOrb[] = [];
    const crates: SupplyCrate[] = [];
    const cannonballs: Cannonball[] = [];
    const particles: Particle[] = [];
    const cannons: DeckCannon[] = [
      { x: 155, y: 356, facing: 1, cooldown: 0, maxCooldown: 6.5, flash: 0 },
      { x: 885, y: 356, facing: -1, cooldown: 1.5, maxCooldown: 6.5, flash: 0 },
    ];

    let slamCycleTimer = 1.1;
    let sweepCycleTimer = 4.6;
    let orbCycleTimer = 2.5;
    let tentacleIdSeq = 1;
    let lastHudSync = 0;

    const showBanner = (msg: string) => {
      setBannerMsg(msg);
      window.setTimeout(() => setBannerMsg((curr) => (curr === msg ? null : curr)), 3600);
    };

    const spawnParticles = (x: number, y: number, color: string, count = 12, speed = 150) => {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = (0.35 + Math.random() * 0.75) * speed;
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 45,
          life: 0.45 + Math.random() * 0.35,
          maxLife: 0.8,
          size: 2.5 + Math.random() * 3.5,
          color,
          grav: 280,
        });
      }
    };

    const hurtPlayer = (dmg: number, reason: string) => {
      if (invulnTimer > 0 || dashTimer > 0 || ended || victoryTimer >= 0) return;
      invulnTimer = 1.05;
      shakeTimer = 0.25;
      soundEngine.playHurt();
      spawnParticles(px, py - 24, '#EF4444', 12, 160);
      const nextHp = Math.max(0, statsRef.current.hp - dmg);
      onUpdateStats((prev) => ({ ...prev, hp: nextHp }));
      if (nextHp <= 0) {
        ended = true;
        onGameOver(reason);
      }
    };

    const damageKraken = (amount: number, hitX: number, hitY: number, color = '#38BDF8') => {
      if (victoryTimer >= 0) return;
      krakenHp = Math.max(0, krakenHp - amount);
      krakenHurtFlash = 0.16;
      shakeTimer = Math.max(shakeTimer, 0.15);
      spawnParticles(hitX, hitY, color, 16, 200);

      // Check Checkpoint Tool Upgrade Triggers
      CHECKPOINT_THRESHOLDS.forEach((cp) => {
        if (
          currentCheckpoint < cp.checkpoint &&
          krakenHp <= cp.hpThreshold &&
          krakenHp > 0 &&
          !crates.some((c) => c.checkpoint === cp.checkpoint)
        ) {
          currentCheckpoint = cp.checkpoint;
          onCheckpointReached(cp.checkpoint);
          crates.push({
            checkpoint: cp.checkpoint,
            weapon: cp.weapon,
            label: cp.label,
            damage: cp.damage,
            x: cp.x,
            y: 40,
            vy: 0,
            collected: false,
          });
          soundEngine.playUnlock();
          showBanner(`Checkpoint ${cp.checkpoint} Reached! Grab the ${cp.label} Crate on Deck!`);
        }
      });

      if (krakenHp <= 0 && victoryTimer < 0) {
        victoryTimer = 2.0;
        soundEngine.playVictory();
        shakeTimer = 0.5;
        spawnParticles(520, 230, '#FACC15', 38, 280);
        spawnParticles(520, 230, '#38BDF8', 28, 240);
        showBanner('THE KRAKEN IS VANQUISHED! The Kingdom Watches in Awe!');
      }
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      if (ended) return;

      if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
      if (invulnTimer > 0) invulnTimer = Math.max(0, invulnTimer - dt);
      if (attackTimer > 0) attackTimer = Math.max(0, attackTimer - dt);
      if (attackCooldown > 0) attackCooldown = Math.max(0, attackCooldown - dt);
      if (dashTimer > 0) dashTimer = Math.max(0, dashTimer - dt);
      if (dashCooldown > 0) dashCooldown = Math.max(0, dashCooldown - dt);
      if (dropThroughTimer > 0) dropThroughTimer = Math.max(0, dropThroughTimer - dt);
      if (krakenHurtFlash > 0) krakenHurtFlash = Math.max(0, krakenHurtFlash - dt);
      if (lightningFlash > 0) lightningFlash = Math.max(0, lightningFlash - dt);

      if (victoryTimer >= 0) {
        victoryTimer -= dt;
        if (victoryTimer <= 0 && !ended) {
          ended = true;
          onVictory();
          return;
        }
      }

      const enraged = krakenHp <= KRAKEN_MAX_HP * 0.5;

      // Ambient storm lightning
      if (Math.random() < (enraged ? 0.012 : 0.005)) {
        lightningFlash = 0.35;
      }

      // Movement Controls
      const left = keysRef.current['a'] || keysRef.current['arrowleft'];
      const right = keysRef.current['d'] || keysRef.current['arrowright'];
      const down = keysRef.current['s'] || keysRef.current['arrowdown'];

      if (down && py < DECK_Y - 10) {
        dropThroughTimer = 0.24;
      }

      if (actionsRef.current.dash && dashCooldown <= 0 && victoryTimer < 0) {
        dashTimer = 0.22;
        dashCooldown = 0.85;
        vx = facing * 560;
        soundEngine.playSlide();
        spawnParticles(px, py - 18, '#E0F2FE', 8, 95);
      }
      actionsRef.current.dash = false;

      if (dashTimer <= 0) {
        const moveSpd = 315;
        if (left && !right) {
          vx = -moveSpd;
          facing = -1;
        } else if (right && !left) {
          vx = moveSpd;
          facing = 1;
        } else {
          vx *= Math.pow(0.001, dt);
        }
      }

      if (actionsRef.current.jump && onGround && victoryTimer < 0) {
        vy = -560;
        onGround = false;
        soundEngine.playJump();
      }
      actionsRef.current.jump = false;

      const prevY = py;
      vy += 1280 * dt;
      px += vx * dt;
      py += vy * dt;

      if (px < SHIP_LEFT + 18) px = SHIP_LEFT + 18;
      if (px > SHIP_RIGHT - 18) px = SHIP_RIGHT - 18;

      onGround = false;
      // Upper ship platforms (one-way)
      if (vy >= 0 && dropThroughTimer <= 0) {
        for (const plat of PLATFORMS) {
          if (px >= plat.x - 10 && px <= plat.x + plat.w + 10 && prevY <= plat.y + 8 && py >= plat.y) {
            py = plat.y;
            vy = 0;
            onGround = true;
            break;
          }
        }
      }

      // Main deck floor
      if (py >= DECK_Y) {
        py = DECK_Y;
        vy = 0;
        onGround = true;
      }

      // Weapon Attack
      const weapon = statsRef.current.equippedWeapon === 'none' ? 'cutlass' : statsRef.current.equippedWeapon;
      const wInfo = weaponDamage(weapon);

      if (actionsRef.current.attack && attackCooldown <= 0 && victoryTimer < 0) {
        attackTimer = 0.26;
        attackCooldown = 0.34;
        soundEngine.playSlash();

        const slashX = px + facing * (wInfo.reach * 0.52);
        const slashY = py - 26;

        // 1. Hit pinned or slamming tentacles
        let hitSomething = false;
        for (const t of tentacles) {
          if ((t.state === 'pinned' || t.state === 'slamming') && Math.abs(t.x - slashX) < wInfo.reach * 0.72 && Math.abs(DECK_Y - py) < 115) {
            t.hp -= wInfo.dmg;
            t.hurtFlash = 0.16;
            damageKraken(wInfo.dmg, t.x, DECK_Y - 55, weapon === 'storm_trident' ? '#38BDF8' : weapon === 'leviathan_cleaver' ? '#FACC15' : '#67E8F9');
            hitSomething = true;
            if (t.hp <= 0) {
              t.state = 'retracting';
              t.timer = 0.45;
              spawnParticles(t.x, DECK_Y - 40, '#22D3EE', 18, 220);
            }
          }
        }

        // 2. Direct strike on Kraken Core / Mantle (from Rigging Yard or long-reach upgraded tools)
        const distToCore = Math.hypot(px - 520, py - 220);
        if (distToCore < wInfo.reach + 45 || (py <= 365 && Math.abs(px - 520) < wInfo.reach + 60)) {
          damageKraken(Math.round(wInfo.dmg * 1.15), 520, 225, '#FACC15');
          hitSomething = true;
        }

        // 3. Deflect Ink Orbs!
        for (const orb of inkOrbs) {
          if (!orb.reflected && Math.hypot(orb.x - slashX, orb.y - slashY) < wInfo.reach * 0.68) {
            orb.reflected = true;
            const dx = 520 - orb.x;
            const dy = 210 - orb.y;
            const len = Math.max(1, Math.hypot(dx, dy));
            orb.vx = (dx / len) * 520;
            orb.vy = (dy / len) * 520;
            hitSomething = true;
            soundEngine.playUnlock();
            spawnParticles(orb.x, orb.y, '#38BDF8', 10, 140);
          }
        }

        // Special shockwave for Storm Trident & Leviathan Cleaver
        if (weapon === 'storm_trident' || weapon === 'leviathan_cleaver') {
          spawnParticles(slashX, slashY, weapon === 'leviathan_cleaver' ? '#FACC15' : '#38BDF8', 10, 170);
          if (!hitSomething && Math.abs(px - 520) < 260) {
            // Shockwave arc chips Kraken even from deck!
            damageKraken(Math.round(wInfo.dmg * 0.45), 520, 235, weapon === 'leviathan_cleaver' ? '#FACC15' : '#38BDF8');
          }
        }
      }
      actionsRef.current.attack = false;

      // Update & Interact with Checkpoint Crates and Deck Cannons
      let nearPrompt: string | null = null;

      for (const crate of crates) {
        if (crate.collected) continue;
        crate.vy += 880 * dt;
        crate.y += crate.vy * dt;
        if (crate.y >= DECK_Y) {
          crate.y = DECK_Y;
          crate.vy = 0;
        }
        const dist = Math.hypot(px - crate.x, py - crate.y);
        if (dist < 56) {
          nearPrompt = `Press E or touch Crate to Equip ${crate.label} (${crate.damage} DMG)!`;
          crate.collected = true;
          const cpInfo = CHECKPOINT_THRESHOLDS.find((c) => c.checkpoint === crate.checkpoint)!;
          onUpdateStats((prev) => ({
            ...prev,
            hp: Math.min(prev.maxHp, prev.hp + cpInfo.heal),
            coins: prev.coins + cpInfo.gold,
            weapons: prev.weapons.includes(crate.weapon) ? prev.weapons : [...prev.weapons, crate.weapon],
            equippedWeapon: crate.weapon,
          }));
          soundEngine.playVictory();
          spawnParticles(crate.x, crate.y - 20, '#FACC15', 24, 210);
          showBanner(`Acquired ${crate.label} (${crate.damage} DMG)! +${cpInfo.heal} HP & +${cpInfo.gold} Gold!`);
        }
      }

      for (const cannon of cannons) {
        if (cannon.cooldown > 0) cannon.cooldown = Math.max(0, cannon.cooldown - dt);
        if (cannon.flash > 0) cannon.flash = Math.max(0, cannon.flash - dt);

        if (Math.hypot(px - cannon.x, py - cannon.y) < 58 && victoryTimer < 0) {
          if (cannon.cooldown <= 0) {
            nearPrompt = 'Press [E] to Fire Deck Cannon at the Kraken!';
            if (actionsRef.current.interact) {
              cannon.cooldown = cannon.maxCooldown;
              cannon.flash = 0.25;
              soundEngine.playCannon();
              shakeTimer = 0.22;
              const dx = 520 - cannon.x;
              const dy = 200 - (cannon.y - 18);
              const len = Math.max(1, Math.hypot(dx, dy));
              cannonballs.push({
                x: cannon.x + cannon.facing * 20,
                y: cannon.y - 18,
                vx: (dx / len) * 690,
                vy: (dy / len) * 690,
              });
              spawnParticles(cannon.x + cannon.facing * 22, cannon.y - 18, '#F97316', 14, 180);
            }
          } else if (!nearPrompt) {
            nearPrompt = `Cannon Reloading (${cannon.cooldown.toFixed(1)}s)...`;
          }
        }
      }
      actionsRef.current.interact = false;

      // Update Cannonballs
      for (let i = cannonballs.length - 1; i >= 0; i--) {
        const cb = cannonballs[i];
        cb.x += cb.vx * dt;
        cb.y += cb.vy * dt;
        if (Math.hypot(cb.x - 520, cb.y - 205) < 62) {
          soundEngine.playRoar();
          damageKraken(95, cb.x, cb.y, '#F97316');
          cannonballs.splice(i, 1);
        } else if (cb.y < -50 || cb.x < 0 || cb.x > 1040) {
          cannonballs.splice(i, 1);
        }
      }

      // Kraken AI Attacks
      if (victoryTimer < 0) {
        slamCycleTimer -= dt;
        if (slamCycleTimer <= 0) {
          slamCycleTimer = enraged ? 2.3 : 3.1;
          const lanes = [195, 385, 655, 845];
          const chosenX = lanes[Math.floor(Math.random() * lanes.length)];
          if (!tentacles.some((t) => Math.abs(t.x - chosenX) < 50)) {
            tentacles.push({
              id: tentacleIdSeq++,
              x: chosenX,
              baseY: 230,
              state: 'warning',
              timer: enraged ? 0.95 : 1.15,
              hp: enraged ? 130 : 100,
              maxHp: enraged ? 130 : 100,
              hurtFlash: 0,
              damagedPlayer: false,
            });
          }
        }

        sweepCycleTimer -= dt;
        if (sweepCycleTimer <= 0) {
          sweepCycleTimer = enraged ? 5.2 : 7.0;
          const fromLeft = Math.random() > 0.5;
          sweeps.push({
            x: fromLeft ? SHIP_LEFT - 20 : SHIP_RIGHT + 20,
            vx: fromLeft ? (enraged ? 340 : 270) : enraged ? -340 : -270,
            side: fromLeft ? 1 : -1,
            y: DECK_Y - 14,
            hitPlayer: false,
          });
        }

        orbCycleTimer -= dt;
        if (orbCycleTimer <= 0) {
          orbCycleTimer = enraged ? 1.85 : 2.65;
          const ox = 520 + (Math.random() - 0.5) * 90;
          const oy = 195;
          const dx = px - ox;
          const dy = py - 24 - oy;
          const len = Math.max(1, Math.hypot(dx, dy));
          const spd = enraged ? 310 : 245;
          inkOrbs.push({
            x: ox,
            y: oy,
            vx: (dx / len) * spd,
            vy: (dy / len) * spd,
            r: 12,
            reflected: false,
          });
        }
      }

      // Update Tentacles
      for (let i = tentacles.length - 1; i >= 0; i--) {
        const t = tentacles[i];
        t.timer -= dt;
        if (t.hurtFlash > 0) t.hurtFlash = Math.max(0, t.hurtFlash - dt);

        if (t.state === 'warning' && t.timer <= 0) {
          t.state = 'slamming';
          t.timer = 0.24;
          soundEngine.playCannon();
          shakeTimer = Math.max(shakeTimer, 0.2);
          spawnParticles(t.x, DECK_Y, '#67E8F9', 14, 175);
        } else if (t.state === 'slamming') {
          if (!t.damagedPlayer && Math.abs(px - t.x) < 46 && py > DECK_Y - 65) {
            t.damagedPlayer = true;
            hurtPlayer(16, 'Crushed beneath a colossal Kraken tentacle slam!');
          }
          if (t.timer <= 0) {
            t.state = 'pinned';
            t.timer = 2.6;
          }
        } else if (t.state === 'pinned' && t.timer <= 0) {
          t.state = 'retracting';
          t.timer = 0.45;
        } else if (t.state === 'retracting' && t.timer <= 0) {
          tentacles.splice(i, 1);
        }
      }

      // Update Sweeping Tentacles
      for (let i = sweeps.length - 1; i >= 0; i--) {
        const sw = sweeps[i];
        sw.x += sw.vx * dt;
        if (!sw.hitPlayer && Math.abs(px - sw.x) < 38 && py > DECK_Y - 36) {
          sw.hitPlayer = true;
          hurtPlayer(14, 'Swept across the deck by a thrashing Kraken tentacle!');
        }
        if (sw.x < SHIP_LEFT - 120 || sw.x > SHIP_RIGHT + 120) {
          sweeps.splice(i, 1);
        }
      }

      // Update Ink Orbs
      for (let i = inkOrbs.length - 1; i >= 0; i--) {
        const orb = inkOrbs[i];
        orb.x += orb.vx * dt;
        orb.y += orb.vy * dt;
        if (orb.reflected) {
          if (Math.hypot(orb.x - 520, orb.y - 205) < 62) {
            damageKraken(45, orb.x, orb.y, '#38BDF8');
            inkOrbs.splice(i, 1);
            continue;
          }
        } else if (Math.hypot(orb.x - px, orb.y - (py - 26)) < orb.r + 16) {
          hurtPlayer(12, 'Struck by an Abyssal Storm Orb!');
          inkOrbs.splice(i, 1);
          continue;
        }
        if (orb.x < -30 || orb.x > 1070 || orb.y < -40 || orb.y > 600) {
          inkOrbs.splice(i, 1);
        }
      }

      // Update Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        p.vy += p.grav * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.life <= 0) particles.splice(i, 1);
      }

      // Sync HUD ~12fps
      if (elapsed - lastHudSync > 0.08) {
        lastHudSync = elapsed;
        setHudState({
          krakenHp,
          krakenMaxHp: KRAKEN_MAX_HP,
          checkpoint: currentCheckpoint,
          toolName: wInfo.name,
          toolDmg: wInfo.dmg,
          nearPrompt,
          crateWaiting: crates.some((c) => !c.collected),
        });
      }

      // RENDER SCENE
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.clearRect(0, 0, w, h);

          ctx.save();
          if (shakeTimer > 0) {
            ctx.translate((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9);
          }

          // 1. Parting Storm Thunderclouds & Warm Cloud Break + Distant Kingdom Citadel (References 9 & 10)
          const sky = ctx.createLinearGradient(0, 0, 0, h);
          sky.addColorStop(0, lightningFlash > 0.1 ? '#3B4854' : enraged ? '#180B18' : '#0B1316');
          sky.addColorStop(0.48, enraged ? '#2A1024' : '#24383B');
          sky.addColorStop(1, '#072026');
          ctx.fillStyle = sky;
          ctx.fillRect(0, 0, w, h);

          // Dramatic golden-cream cloud break gleaming amidst sculpted charcoal thundercloud banks (Ref 9)
          const breakGlow = ctx.createRadialGradient(w * 0.48, 125, 18, w * 0.48, 125, 310);
          breakGlow.addColorStop(0, enraged ? 'rgba(253, 186, 116, 0.42)' : 'rgba(254, 243, 199, 0.56)');
          breakGlow.addColorStop(0.5, 'rgba(148, 163, 184, 0.2)');
          breakGlow.addColorStop(1, 'rgba(13, 23, 25, 0)');
          ctx.fillStyle = breakGlow;
          ctx.fillRect(0, 0, w, 345);

          // Multi-lobed sculpted charcoal thunderheads rim-lit by golden-silver storm break (Ref 9)
          const stormClouds = [
            { x: 105, y: 66, w: 280, h: 68, fill: '#111A1E', rim: 'rgba(203, 213, 225, 0.22)' },
            { x: 310, y: 42, w: 240, h: 52, fill: '#1A262B', rim: 'rgba(254, 243, 199, 0.34)' },
            { x: 755, y: 54, w: 295, h: 72, fill: '#0F181C', rim: 'rgba(254, 243, 199, 0.28)' },
            { x: 935, y: 92, w: 230, h: 58, fill: '#172327', rim: 'rgba(148, 163, 184, 0.24)' },
          ];
          stormClouds.forEach((sc) => {
            ctx.fillStyle = sc.fill;
            for (let lobe = -2; lobe <= 2; lobe++) {
              const lx = sc.x + lobe * (sc.w * 0.2);
              const ly = sc.y + (Math.abs(lobe) % 2) * 12;
              const lr = sc.h * (0.62 - Math.abs(lobe) * 0.08);
              ctx.beginPath();
              ctx.ellipse(lx, ly, lr * 1.45, lr, 0, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.strokeStyle = sc.rim;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(sc.x - sc.w * 0.42, sc.y + sc.h * 0.36);
            ctx.quadraticCurveTo(sc.x, sc.y + sc.h * 0.56, sc.x + sc.w * 0.42, sc.y + sc.h * 0.28);
            ctx.stroke();
          });

          // Distant Ivory Gothic Kingdom Citadel, Pine Slope & Arched Viaduct (Ref 10)
          ctx.save();
          ctx.globalAlpha = 0.88;
          // Emerald hillside terrace with cliffside pine tree clusters
          ctx.fillStyle = '#1E3D22';
          ctx.beginPath();
          ctx.moveTo(18, 348);
          ctx.quadraticCurveTo(155, 286, 315, 348);
          ctx.closePath();
          ctx.fill();
          [
            [42, 336, 18],
            [64, 326, 22],
            [88, 322, 20],
            [272, 328, 19],
            [292, 336, 16],
          ].forEach(([px, py, ph]) => {
            ctx.fillStyle = '#142B17';
            ctx.beginPath();
            ctx.moveTo(px, py - ph);
            ctx.lineTo(px - ph * 0.45, py);
            ctx.lineTo(px + ph * 0.45, py);
            ctx.closePath();
            ctx.fill();
          });

          // Tiered ivory limestone spires & shadowed vertical facets
          const citGrad = ctx.createLinearGradient(60, 180, 260, 348);
          citGrad.addColorStop(0, '#EBE3D3');
          citGrad.addColorStop(0.55, '#999287');
          citGrad.addColorStop(1, '#3D4245');
          ctx.fillStyle = citGrad;
          ctx.beginPath();
          ctx.moveTo(46, 344);
          ctx.lineTo(75, 286);
          ctx.lineTo(106, 294);
          ctx.lineTo(122, 232);
          ctx.lineTo(136, 194);
          ctx.lineTo(150, 232);
          ctx.lineTo(170, 266);
          ctx.lineTo(194, 212);
          ctx.lineTo(208, 178);
          ctx.lineTo(222, 212);
          ctx.lineTo(244, 272);
          ctx.lineTo(265, 240);
          ctx.lineTo(278, 280);
          ctx.lineTo(308, 344);
          ctx.closePath();
          ctx.fill();

          // Dark spire roofs & shadowed right facets
          ctx.fillStyle = 'rgba(30, 36, 42, 0.42)';
          ctx.fillRect(136, 226, 13, 88);
          ctx.fillRect(208, 210, 14, 106);
          [
            [136, 194, 12],
            [208, 178, 14],
            [265, 240, 11],
          ].forEach(([sx, sy, sw]) => {
            ctx.fillStyle = '#334155';
            ctx.beginPath();
            ctx.moveTo(sx - sw, sy + 24);
            ctx.lineTo(sx, sy - 8);
            ctx.lineTo(sx + sw, sy + 24);
            ctx.closePath();
            ctx.fill();
          });

          // Curved multi-arch viaduct with carved arch cutouts
          ctx.fillStyle = '#BEB6A6';
          ctx.beginPath();
          ctx.moveTo(146, 326);
          ctx.quadraticCurveTo(230, 318, 312, 342);
          ctx.lineTo(312, 350);
          ctx.lineTo(146, 350);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#19331D';
          for (let ax = 166; ax <= 284; ax += 24) {
            ctx.beginPath();
            ctx.roundRect(ax - 6, 333, 12, 16, [6, 6, 0, 0]);
            ctx.fill();
          }

          ctx.fillStyle = '#FACC15';
          [
            [136, 228],
            [208, 214],
            [202, 244],
            [214, 244],
            [265, 262],
            [92, 312],
          ].forEach(([kx, ky]) => {
            ctx.fillRect(kx, ky, 4, 6);
          });
          ctx.restore();

          // Jagged Storm Lightning Bolt in clouds
          if (lightningFlash > 0.15) {
            ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(780, 0);
            ctx.lineTo(755, 70);
            ctx.lineTo(790, 120);
            ctx.lineTo(760, 210);
            ctx.stroke();
          }

          // Towering Emerald-Teal Translucent Storm Swells with Subsurface Glow & Frothy Crests (Reference 9)
          for (let layer = 0; layer < 3; layer++) {
            const waveGrad = ctx.createLinearGradient(0, 318 + layer * 34, 0, h);
            waveGrad.addColorStop(0, layer === 0 ? '#1E707D' : layer === 1 ? '#11515B' : '#082932');
            waveGrad.addColorStop(0.28, layer === 0 ? '#0F3E47' : '#08262E');
            waveGrad.addColorStop(1, '#04141C');
            ctx.fillStyle = waveGrad;
            ctx.beginPath();
            ctx.moveTo(0, h);
            for (let x = 0; x <= w; x += 20) {
              const wy =
                336 +
                layer * 38 +
                Math.sin(x * 0.02 + elapsed * (2.8 + layer * 0.8) + layer * 2) * 14 +
                Math.sin(x * 0.055 - elapsed * 2.1 + layer) * 5;
              ctx.lineTo(x, wy);
            }
            ctx.lineTo(w, h);
            ctx.closePath();
            ctx.fill();

            // Translucent turquoise subsurface crest band just under foam line
            ctx.strokeStyle = layer === 2 ? 'rgba(45, 212, 191, 0.28)' : 'rgba(45, 212, 191, 0.18)';
            ctx.lineWidth = 7;
            ctx.beginPath();
            for (let x = 0; x <= w; x += 20) {
              const wy =
                341 +
                layer * 38 +
                Math.sin(x * 0.02 + elapsed * (2.8 + layer * 0.8) + layer * 2) * 14 +
                Math.sin(x * 0.055 - elapsed * 2.1 + layer) * 5;
              if (x === 0) ctx.moveTo(x, wy);
              else ctx.lineTo(x, wy);
            }
            ctx.stroke();

            // Frothy curling sea-foam crest along top of wave
            ctx.strokeStyle = layer === 2 ? 'rgba(236, 253, 250, 0.66)' : 'rgba(236, 253, 250, 0.45)';
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            for (let x = 0; x <= w; x += 20) {
              const wy =
                336 +
                layer * 38 +
                Math.sin(x * 0.02 + elapsed * (2.8 + layer * 0.8) + layer * 2) * 14 +
                Math.sin(x * 0.055 - elapsed * 2.1 + layer) * 5;
              if (x === 0) ctx.moveTo(x, wy);
              else ctx.lineTo(x, wy);
            }
            ctx.stroke();
          }

          // Fine flying sea-spray droplets whipped from wave crests
          ctx.fillStyle = 'rgba(236, 253, 250, 0.45)';
          for (let sd = 0; sd < 18; sd++) {
            const sx = (sd * 63 + elapsed * 75) % w;
            const sy = 332 + (sd % 3) * 28 - Math.abs(Math.sin(elapsed * 3.5 + sd)) * 18;
            ctx.beginPath();
            ctx.arc(sx, sy, 1.6, 0, Math.PI * 2);
            ctx.fill();
          }

          // 2. COLOSSAL KRAKEN rising behind ship rail!
          if (victoryTimer < 0) {
            drawKraken(ctx, 520, 310, elapsed, 1.38, enraged, krakenHurtFlash > 0);
          } else {
            // Sinking Kraken upon victory!
            const sinkY = (2.0 - victoryTimer) * 145;
            ctx.save();
            ctx.globalAlpha = Math.max(0.15, victoryTimer / 2.0);
            drawKraken(ctx, 520, 310 + sinkY, elapsed, 1.38, false, true);
            ctx.restore();
          }

          // 3. Galleon Main Mast, Shroud Ratlines, Reefed Storm Sail & Wood Deck Structure (Ref 6)
          ctx.fillStyle = '#3E200E';
          ctx.fillRect(508, 40, 24, DECK_Y - 40);
          ctx.fillStyle = '#251207';
          ctx.fillRect(524, 40, 8, DECK_Y - 40);
          // Yardarm spar & billowing reefed storm sail
          ctx.fillStyle = '#331A0B';
          ctx.fillRect(365, 96, 310, 10);
          const reefGrad = ctx.createLinearGradient(375, 98, 665, 165);
          reefGrad.addColorStop(0, '#CBD5E1');
          reefGrad.addColorStop(1, '#64748B');
          ctx.fillStyle = reefGrad;
          ctx.beginPath();
          ctx.moveTo(375, 102);
          ctx.quadraticCurveTo(445, 152 + Math.sin(elapsed * 3) * 8, 520, 128);
          ctx.quadraticCurveTo(595, 152 + Math.cos(elapsed * 3) * 8, 665, 102);
          ctx.closePath();
          ctx.fill();

          // Shroud rigging cables & horizontal ratline ladder rungs
          ctx.strokeStyle = 'rgba(203, 166, 118, 0.42)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(520, 60);
          ctx.lineTo(110, DECK_Y);
          ctx.moveTo(520, 60);
          ctx.lineTo(930, DECK_Y);
          ctx.moveTo(510, 65);
          ctx.lineTo(440, DECK_Y);
          ctx.moveTo(530, 65);
          ctx.lineTo(600, DECK_Y);
          for (let ry = 100; ry < DECK_Y; ry += 28) {
            const frac = (ry - 65) / (DECK_Y - 65);
            ctx.moveTo(510 - frac * 70, ry);
            ctx.lineTo(530 + frac * 70, ry);
          }
          ctx.stroke();

          // Ship Hull & Main Planking Deck
          const hullGrad = ctx.createLinearGradient(0, DECK_Y, 0, h);
          hullGrad.addColorStop(0, '#6B381B');
          hullGrad.addColorStop(0.35, '#4A2410');
          hullGrad.addColorStop(1, '#1E0E06');
          ctx.fillStyle = hullGrad;
          ctx.beginPath();
          ctx.moveTo(45, DECK_Y);
          ctx.lineTo(995, DECK_Y);
          ctx.lineTo(945, h);
          ctx.lineTo(95, h);
          ctx.closePath();
          ctx.fill();

          // Horizontal plank grooves & brass rivets along hull exterior
          ctx.strokeStyle = 'rgba(28, 12, 4, 0.55)';
          ctx.lineWidth = 1.5;
          for (let py = DECK_Y + 22; py < h; py += 22) {
            ctx.beginPath();
            ctx.moveTo(65, py);
            ctx.lineTo(975, py);
            ctx.stroke();
          }
          ctx.fillStyle = '#B45309';
          for (let rx = 85; rx < 960; rx += 55) {
            ctx.beginPath();
            ctx.arc(rx, DECK_Y + 11, 2, 0, Math.PI * 2);
            ctx.arc(rx, DECK_Y + 33, 2, 0, Math.PI * 2);
            ctx.fill();
          }

          // Golden trim deck rail
          ctx.fillStyle = '#8C4D27';
          ctx.fillRect(45, DECK_Y - 8, 950, 10);
          ctx.fillStyle = '#D99B26';
          ctx.fillRect(45, DECK_Y - 10, 950, 3);

          // Upper Platforms (Quarterdeck, Forecastle, Rigging Yard) with timber diagonal braces
          PLATFORMS.forEach((plat) => {
            ctx.fillStyle = '#5C3016';
            ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
            ctx.fillStyle = '#381B0B';
            ctx.fillRect(plat.x, plat.y + plat.h - 4, plat.w, 4);
            ctx.fillStyle = '#D99B26';
            ctx.fillRect(plat.x, plat.y, plat.w, 3);
            if (plat.y > 300) {
              ctx.fillStyle = '#381B0B';
              ctx.fillRect(plat.x + 14, plat.y + plat.h, 12, DECK_Y - (plat.y + plat.h));
              ctx.fillRect(plat.x + plat.w - 26, plat.y + plat.h, 12, DECK_Y - (plat.y + plat.h));
              // Diagonal brace knees
              ctx.strokeStyle = '#4A2410';
              ctx.lineWidth = 5;
              ctx.beginPath();
              ctx.moveTo(plat.x + 26, plat.y + plat.h + 18);
              ctx.lineTo(plat.x + 48, plat.y + plat.h);
              ctx.moveTo(plat.x + plat.w - 26, plat.y + plat.h + 18);
              ctx.lineTo(plat.x + plat.w - 48, plat.y + plat.h);
              ctx.stroke();
            }
          });

          // Recovered Golden Chest tucked safely by Quarterdeck mast!
          drawTreasureChest(ctx, 112, DECK_Y, 1.05, true);

          // Deck Cannons with spoked carriage wheels, iron barrel bands & muzzle rings
          cannons.forEach((c) => {
            ctx.save();
            ctx.translate(c.x, c.y);
            ctx.scale(c.facing, 1);
            // Wooden carriage with stepped recoil notch
            ctx.fillStyle = '#4A2410';
            ctx.fillRect(-16, -16, 32, 16);
            ctx.strokeStyle = '#78350F';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(-16, -16, 32, 16);
            // Spoked wheels
            ctx.fillStyle = '#1E293B';
            ctx.beginPath();
            ctx.arc(-10, -2, 6.5, 0, Math.PI * 2);
            ctx.arc(10, -2, 6.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#94A3B8';
            ctx.beginPath();
            ctx.arc(-10, -2, 2, 0, Math.PI * 2);
            ctx.arc(10, -2, 2, 0, Math.PI * 2);
            ctx.fill();
            // Iron barrel angled up toward Kraken with reinforcing bands
            ctx.rotate(-0.35);
            ctx.fillStyle = c.cooldown <= 0 ? '#334155' : '#1E293B';
            ctx.beginPath();
            ctx.roundRect(-14, -26, 38, 13, 4);
            ctx.fill();
            ctx.strokeStyle = c.cooldown <= 0 ? '#FACC15' : '#475569';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = '#64748B';
            ctx.fillRect(0, -26, 3, 13);
            ctx.fillRect(21, -27, 4, 15);
            if (c.flash > 0) {
              ctx.fillStyle = '#FDBA74';
              ctx.beginPath();
              ctx.arc(28, -20, 18 * (c.flash / 0.25), 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
            // Ready indicator
            if (c.cooldown <= 0) {
              ctx.fillStyle = '#FACC15';
              ctx.font = 'bold 11px sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText('READY [E]', c.x, c.y - 42);
            }
          });

          // Checkpoint Tool Supply Crates with plank seams, diagonal brace & corner rivets
          crates.forEach((crate) => {
            if (crate.collected) return;
            const pulse = 0.65 + Math.sin(elapsed * 6) * 0.35;
            const glow = ctx.createRadialGradient(crate.x, crate.y - 18, 4, crate.x, crate.y - 18, 42);
            glow.addColorStop(0, `rgba(250, 204, 21, ${0.55 * pulse})`);
            glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(crate.x, crate.y - 18, 42, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#78350F';
            ctx.fillRect(crate.x - 18, crate.y - 34, 36, 34);
            ctx.strokeStyle = '#522209';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(crate.x - 16, crate.y - 23);
            ctx.lineTo(crate.x + 16, crate.y - 23);
            ctx.moveTo(crate.x - 16, crate.y - 12);
            ctx.lineTo(crate.x + 16, crate.y - 12);
            ctx.moveTo(crate.x - 16, crate.y - 32);
            ctx.lineTo(crate.x + 16, crate.y - 2);
            ctx.stroke();
            ctx.strokeStyle = '#FACC15';
            ctx.lineWidth = 2.5;
            ctx.strokeRect(crate.x - 18, crate.y - 34, 36, 34);
            ctx.fillStyle = '#FEF08A';
            ctx.font = 'bold 11px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(crate.label, crate.x, crate.y - 44);
          });

          // 4. Active Kraken Tentacle Slams
          tentacles.forEach((t) => {
            if (t.state === 'warning') {
              const pulse = 0.35 + Math.abs(Math.sin(elapsed * 12)) * 0.45;
              const warnGrad = ctx.createLinearGradient(t.x, 160, t.x, DECK_Y);
              warnGrad.addColorStop(0, 'rgba(239, 68, 68, 0)');
              warnGrad.addColorStop(1, `rgba(239, 68, 68, ${pulse})`);
              ctx.fillStyle = warnGrad;
              ctx.fillRect(t.x - 28, 160, 56, DECK_Y - 160);
              ctx.strokeStyle = '#FCA5A5';
              ctx.lineWidth = 2;
              ctx.strokeRect(t.x - 28, DECK_Y - 10, 56, 10);
            } else {
              const prog =
                t.state === 'slamming'
                  ? 1 - t.timer / 0.24
                  : t.state === 'retracting'
                  ? t.timer / 0.45
                  : 1;
              const tipY = 230 + (DECK_Y - 230) * prog;
              const baseX = t.x + (t.x < 520 ? -25 : 25);
              drawTaperedTentacle(ctx, {
                x0: baseX,
                y0: 210,
                cx: t.x,
                cy: (210 + tipY) / 2 - 25,
                x1: t.x,
                y1: tipY - 8,
                baseRadius: 21,
                tipRadius: 4.5,
                mainColor: t.hurtFlash > 0 ? '#FCA5A5' : enraged ? '#621919' : '#4C604F',
                shadeColorVal: t.hurtFlash > 0 ? '#B91C1C' : enraged ? '#280808' : '#1A241C',
                highlightColor: t.hurtFlash > 0 ? '#FECACA' : enraged ? '#F87171' : '#94AD8D',
                cupRimColor: t.hurtFlash > 0 ? '#FEE2E2' : enraged ? '#F87171' : '#9EB396',
                cupPitColor: t.hurtFlash > 0 ? '#7F1D1D' : enraged ? '#3B0707' : '#0B110C',
                cupCount: 8,
                cupSide: t.x < 520 ? 1 : -1,
                cupScale: 1.0,
                taperPower: 0.72,
              });

              // Tentacle HP bar when pinned
              if (t.state === 'pinned') {
                ctx.fillStyle = 'rgba(0,0,0,0.75)';
                ctx.fillRect(t.x - 24, DECK_Y - 62, 48, 6);
                ctx.fillStyle = '#38BDF8';
                ctx.fillRect(t.x - 24, DECK_Y - 62, 48 * Math.max(0, t.hp / t.maxHp), 6);
              }
            }
          });

          // Sweeping Tentacles (wide muscular base -> slender whip tip with 3D suction cups)
          sweeps.forEach((sw) => {
            drawTaperedTentacle(ctx, {
              x0: sw.x - sw.side * 72,
              y0: DECK_Y - 26,
              cx: sw.x - sw.side * 28,
              cy: DECK_Y - 4,
              x1: sw.x + sw.side * 6,
              y1: DECK_Y - 15,
              baseRadius: 15,
              tipRadius: 2.6,
              mainColor: enraged ? '#621919' : '#4C604F',
              shadeColorVal: enraged ? '#280808' : '#1A241C',
              highlightColor: enraged ? '#F87171' : '#94AD8D',
              cupRimColor: enraged ? '#F87171' : '#9EB396',
              cupPitColor: enraged ? '#3B0707' : '#0B110C',
              cupCount: 6,
              cupSide: sw.side > 0 ? -1 : 1,
              cupScale: 0.9,
              taperPower: 0.78,
            });
          });

          // Ink Orbs & Cannonballs
          inkOrbs.forEach((orb) => {
            const og = ctx.createRadialGradient(orb.x, orb.y, 2, orb.x, orb.y, orb.r * 1.8);
            og.addColorStop(0, orb.reflected ? '#E0F2FE' : '#C084FC');
            og.addColorStop(0.55, orb.reflected ? '#38BDF8' : '#7E22CE');
            og.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = og;
            ctx.beginPath();
            ctx.arc(orb.x, orb.y, orb.r * 1.8, 0, Math.PI * 2);
            ctx.fill();
          });

          cannonballs.forEach((cb) => {
            ctx.fillStyle = '#0F172A';
            ctx.beginPath();
            ctx.arc(cb.x, cb.y, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#F97316';
            ctx.lineWidth = 2.5;
            ctx.stroke();
          });

          // 5. Hero & Parrot Companion
          const heroPose =
            attackTimer > 0
              ? 'attack'
              : invulnTimer > 0.78
              ? 'hurt'
              : dashTimer > 0
              ? 'slide'
              : !onGround
              ? vy < 0
                ? 'jump'
                : 'fall'
              : Math.abs(vx) > 25
              ? 'run'
              : 'idle';

          if (invulnTimer <= 0 || Math.floor(elapsed * 18) % 2 === 0) {
            drawHero(ctx, {
              x: px,
              y: py,
              facing,
              pose: heroPose,
              time: elapsed,
              outfit,
              weapon,
              attackProgress: attackTimer > 0 ? 1 - attackTimer / 0.26 : 0,
              scale: 1.04,
            });
          }

          if (parrotRef.current.met) {
            drawParrot(ctx, px - facing * 32, py - 68, facing, elapsed, true, true, 0.88);
          }

          // Particles
          particles.forEach((p) => {
            ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
          });
          ctx.globalAlpha = 1;

          // Sea-spray mist hugging the lower rail & ocean horizon
          const mistGrad = ctx.createLinearGradient(0, DECK_Y - 55, 0, DECK_Y + 35);
          mistGrad.addColorStop(0, 'rgba(186, 230, 253, 0)');
          mistGrad.addColorStop(0.6, 'rgba(186, 230, 253, 0.09)');
          mistGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
          ctx.fillStyle = mistGrad;
          ctx.fillRect(0, DECK_Y - 55, w, 90);

          // Diagonal Storm Rain Streaks
          ctx.strokeStyle = enraged ? 'rgba(254, 202, 202, 0.22)' : 'rgba(186, 230, 253, 0.24)';
          ctx.lineWidth = 1.4;
          for (let r = 0; r < 48; r++) {
            const rx = ((r * 83 + elapsed * 460) % (w + 120)) - 60;
            const ry = ((r * 61 + elapsed * 740) % (h + 80)) - 40;
            ctx.beginPath();
            ctx.moveTo(rx, ry);
            ctx.lineTo(rx - 14, ry + 26);
            ctx.stroke();
          }

          ctx.restore();

          // Dramatic Storm Vignette
          const stormVig = ctx.createRadialGradient(w * 0.5, h * 0.45, w * 0.25, w * 0.5, h * 0.5, w * 0.68);
          stormVig.addColorStop(0, 'rgba(0,0,0,0)');
          stormVig.addColorStop(1, enraged ? 'rgba(30, 6, 14, 0.55)' : 'rgba(4, 10, 20, 0.48)');
          ctx.fillStyle = stormVig;
          ctx.fillRect(0, 0, w, h);
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [outfit, savedCheckpoint, onCheckpointReached, onGameOver, onUpdateStats, onVictory]);

  return (
    <div className="w-full max-w-[1140px] mx-auto space-y-3">
      <div className="relative aspect-video rounded-xl overflow-hidden border border-[#2B3E4A] bg-[#060911] shadow-2xl">
        <canvas ref={canvasRef} width={1040} height={585} className="w-full h-full block" />

        {/* Top-Left Tool & Checkpoint Status */}
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-3 px-3.5 py-2 rounded-lg bg-black/78 border border-[#38BDF8]/35 text-xs text-[#F5EFE2]">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#67E8F9]">
            <Zap className="w-3.5 h-3.5 text-[#FACC15]" />
            {hudState.toolName} ({hudState.toolDmg} DMG)
          </span>
          <span aria-hidden="true" className="text-white/30">
            ·
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono-num text-[#E8DEC8]">
            <Shield className="w-3.5 h-3.5 text-[#10B981]" />
            Checkpoint {hudState.checkpoint}/3
          </span>
        </div>

        {/* Top-Right Kraken Boss Health Bar with Checkpoint Markers */}
        <div className="absolute top-3 right-3 w-72 bg-black/82 border border-[#38BDF8]/45 rounded-lg px-3.5 py-2">
          <div className="flex items-center justify-between text-[11px] font-bold text-[#BAE6FD] mb-1">
            <span className="inline-flex items-center gap-1.5">
              <Anchor className="w-3.5 h-3.5 text-[#38BDF8]" />
              Abyssal Kraken
            </span>
            <span className="font-mono-num">
              {Math.ceil(hudState.krakenHp)} / {hudState.krakenMaxHp}
            </span>
          </div>
          <div className="relative w-full h-3 bg-[#0D1824] rounded overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#0284C7] via-[#06B6D4] to-[#22D3EE] transition-all"
              style={{ width: `${Math.max(0, (hudState.krakenHp / hudState.krakenMaxHp) * 100)}%` }}
            />
            {/* Checkpoint Notch Lines */}
            {[860, 500, 230].map((cpHp) => (
              <div
                key={cpHp}
                className="absolute top-0 bottom-0 w-0.5 bg-[#FACC15]"
                style={{ left: `${(cpHp / KRAKEN_MAX_HP) * 100}%` }}
              />
            ))}
          </div>
          <div className="mt-1 flex items-center justify-between text-[10px] text-[#94A3B8]">
            <span>Deflect orbs &amp; strike pinned tentacles</span>
            {hudState.crateWaiting && (
              <span className="text-[#FACC15] font-bold inline-flex items-center gap-0.5">
                <Sparkles className="w-2.5 h-2.5" /> Crate Dropped!
              </span>
            )}
          </div>
        </div>

        {/* Dynamic Event Banner */}
        {bannerMsg && (
          <div className="absolute top-16 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg bg-black/85 border border-[#FACC15]/50 text-xs sm:text-sm font-medium text-[#FEF08A] shadow-lg pointer-events-none whitespace-nowrap max-w-[92%] truncate">
            {bannerMsg}
          </div>
        )}

        {/* Context Prompt */}
        {hudState.nearPrompt && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg bg-[#0F172A]/92 border border-[#FACC15]/60 text-xs font-bold text-[#FEF08A] pointer-events-none">
            {hudState.nearPrompt}
          </div>
        )}
      </div>

      {/* Responsive Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0E141F] border border-[#2C3648] rounded-xl px-4 py-2.5">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onMouseDown={() => (keysRef.current['a'] = true)}
            onMouseUp={() => (keysRef.current['a'] = false)}
            onMouseLeave={() => (keysRef.current['a'] = false)}
            onTouchStart={() => (keysRef.current['a'] = true)}
            onTouchEnd={() => (keysRef.current['a'] = false)}
            className="px-3 py-1.5 rounded-lg bg-[#1A2436] hover:bg-[#24324A] border border-[#32425D] text-xs font-semibold text-[#E8DEC8] cursor-pointer select-none"
          >
            ← Left (A)
          </button>
          <button
            onMouseDown={() => (keysRef.current['d'] = true)}
            onMouseUp={() => (keysRef.current['d'] = false)}
            onMouseLeave={() => (keysRef.current['d'] = false)}
            onTouchStart={() => (keysRef.current['d'] = true)}
            onTouchEnd={() => (keysRef.current['d'] = false)}
            className="px-3 py-1.5 rounded-lg bg-[#1A2436] hover:bg-[#24324A] border border-[#32425D] text-xs font-semibold text-[#E8DEC8] cursor-pointer select-none"
          >
            Right (D) →
          </button>
          <button
            onClick={() => (actionsRef.current.jump = true)}
            className="px-3.5 py-1.5 rounded-lg bg-[#D99B26] hover:bg-[#E7AD3B] text-[#14100A] text-xs font-bold cursor-pointer select-none"
          >
            Jump (Space)
          </button>
          <button
            onClick={() => (actionsRef.current.attack = true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0EA5E9] text-white text-xs font-bold cursor-pointer select-none"
          >
            <Sword className="w-3.5 h-3.5" />
            <span>Strike (F)</span>
          </button>
          <button
            onClick={() => (actionsRef.current.interact = true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#7C2D12] hover:bg-[#9A3412] border border-[#F97316]/50 text-[#FED7AA] text-xs font-bold cursor-pointer select-none"
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>Cannon (E)</span>
          </button>
          <button
            onClick={() => (actionsRef.current.dash = true)}
            className="px-3 py-1.5 rounded-lg bg-[#1E293B] hover:bg-[#334155] border border-[#475569] text-xs font-semibold text-[#E8DEC8] cursor-pointer select-none"
          >
            Dodge (Shift)
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs text-[#9BB0A4]">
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
