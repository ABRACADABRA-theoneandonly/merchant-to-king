import React, { useEffect, useRef, useState } from 'react';
import {
  drawHero,
  drawParrot,
  drawPirate,
  drawTreasureChest,
} from '../engine/characterRenderer';
import { OutfitConfig, ParrotState, PlayerStats } from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import { Anchor, KeyRound, MessageCircle, Search, ShieldAlert, Skull, Sword } from 'lucide-react';

interface ShipLevelCanvasProps {
  outfit: OutfitConfig;
  stats: PlayerStats;
  parrot: ParrotState;
  onUpdateStats: (updater: (prev: PlayerStats) => PlayerStats) => void;
  onOpenParrotTrainer: () => void;
  onVictory: (defeatedCount: number) => void;
  onGameOver: (reason: string) => void;
}

type DeckId = 1 | 2 | 3;

interface CoverSpot {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'barrel' | 'crate' | 'shadow';
}

interface PatrolGuard {
  id: string;
  deck: 1 | 2;
  x: number;
  y: number;
  minX: number;
  maxX: number;
  speed: number;
  facing: 1 | -1;
  pauseTimer: number;
  alert: number; // 0..1
  visionRange: number;
}

interface MessPile {
  id: string;
  x: number;
  y: number;
  label: string;
  kind: 'sail' | 'casks' | 'crates' | 'ropes' | 'kegs' | 'locker';
  hasKey: boolean;
  searched: boolean;
  reward: 'key' | 'coins' | 'heal' | 'junk';
}

interface CombatPirate {
  id: string;
  role: 'rigger' | 'guard' | 'brute' | 'captain';
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  speed: number;
  attackCooldown: number;
  telegraphTimer: number; // windup before strike
  attackType: 'slash' | 'lunge' | 'bomb';
  hurtTimer: number;
  dead: boolean;
}

interface PowderBomb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fuse: number;
  exploded: boolean;
}

interface DeckDrop {
  x: number;
  y: number;
  kind: 'coin' | 'ration';
  collected: boolean;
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

const DECK_1_Y = 695;
const DECK_2_Y = 475;
const DECK_3_Y = 250;
const QUARTERDECK_Y = 188;
const SHIP_MIN_X = 90;
const SHIP_MAX_X = 1580;

export const ShipLevelCanvas: React.FC<ShipLevelCanvasProps> = ({
  outfit,
  stats,
  parrot,
  onUpdateStats,
  onOpenParrotTrainer,
  onVictory,
  onGameOver,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [hudState, setHudState] = useState<{
    deck: DeckId;
    hasKey: boolean;
    searchedCount: number;
    totalPiles: number;
    wave: number;
    piratesLeft: number;
    bossHp: number | null;
    bossMaxHp: number;
    hidden: boolean;
    nearPrompt: string | null;
  }>({
    deck: 1,
    hasKey: false,
    searchedCount: 0,
    totalPiles: 9,
    wave: 0,
    piratesLeft: 0,
    bossHp: null,
    bossMaxHp: 220,
    hidden: false,
    nearPrompt: null,
  });

  const outfitRef = useRef(outfit);
  outfitRef.current = outfit;
  const parrotRef = useRef(parrot);
  parrotRef.current = parrot;
  const statsRef = useRef(stats);
  statsRef.current = stats;
  const onUpdateStatsRef = useRef(onUpdateStats);
  onUpdateStatsRef.current = onUpdateStats;
  const onOpenParrotTrainerRef = useRef(onOpenParrotTrainer);
  onOpenParrotTrainerRef.current = onOpenParrotTrainer;
  const onVictoryRef = useRef(onVictory);
  onVictoryRef.current = onVictory;
  const onGameOverRef = useRef(onGameOver);
  onGameOverRef.current = onGameOver;

  const keysRef = useRef<Record<string, boolean>>({});
  const actionsRef = useRef({
    jump: false,
    interact: false,
    attack: false,
    dash: false,
  });

  const showBanner = (msg: string, ms = 3600) => {
    setBannerMsg(msg);
    setTimeout(() => {
      setBannerMsg((cur) => (cur === msg ? null : cur));
    }, ms);
  };

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        const tag = document.activeElement?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA') e.preventDefault();
      }
      const k = e.key.toLowerCase();
      if (!keysRef.current[k]) {
        if (k === ' ' || k === 'w' || k === 'arrowup') actionsRef.current.jump = true;
        if (k === 'e') actionsRef.current.interact = true;
        if (k === 'f') actionsRef.current.attack = true;
        if (k === 'shift') actionsRef.current.dash = true;
        if (k === 't' && parrotRef.current.met) onOpenParrotTrainerRef.current();
      }
      keysRef.current[k] = true;
    };
    const onUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let globalTime = 0;
    let finished = false;
    let hudSyncTimer = 0;

    // Player state
    const player = {
      deck: 1 as DeckId,
      x: 150,
      y: DECK_1_Y,
      vx: 0,
      vy: 0,
      facing: 1 as 1 | -1,
      grounded: true,
      crouching: false,
      hidden: false,
      invuln: 0,
      attackTimer: 0,
      comboStep: 0,
      attackHitIds: new Set<string>(),
      dashTimer: 0,
      dashCooldown: 0,
      rummageTargetId: null as string | null,
      rummageProgress: 0,
      hasKey: false,
      trapdoorUnlocked: false,
    };

    const ladderX = 1480;
    const trapdoorX = 840;

    // Cover spots in Brig (Deck 1) and Cargo Hold (Deck 2)
    const covers: (CoverSpot & { deck: 1 | 2 })[] = [
      { deck: 1, x: 265, y: DECK_1_Y, w: 68, h: 46, kind: 'barrel' },
      { deck: 1, x: 525, y: DECK_1_Y, w: 74, h: 52, kind: 'crate' },
      { deck: 1, x: 780, y: DECK_1_Y, w: 64, h: 48, kind: 'shadow' },
      { deck: 1, x: 1035, y: DECK_1_Y, w: 72, h: 48, kind: 'barrel' },
      { deck: 1, x: 1295, y: DECK_1_Y, w: 68, h: 50, kind: 'crate' },

      { deck: 2, x: 280, y: DECK_2_Y, w: 66, h: 46, kind: 'crate' },
      { deck: 2, x: 640, y: DECK_2_Y, w: 72, h: 48, kind: 'barrel' },
      { deck: 2, x: 1020, y: DECK_2_Y, w: 72, h: 48, kind: 'crate' },
      { deck: 2, x: 1320, y: DECK_2_Y, w: 68, h: 46, kind: 'barrel' },
    ];

    // Patrol Guards on Decks 1 & 2
    const guards: PatrolGuard[] = [
      {
        id: 'g1',
        deck: 1,
        x: 420,
        y: DECK_1_Y,
        minX: 280,
        maxX: 660,
        speed: 95,
        facing: 1,
        pauseTimer: 0,
        alert: 0,
        visionRange: 215,
      },
      {
        id: 'g2',
        deck: 1,
        x: 920,
        y: DECK_1_Y,
        minX: 690,
        maxX: 1120,
        speed: 110,
        facing: -1,
        pauseTimer: 0.4,
        alert: 0,
        visionRange: 225,
      },
      {
        id: 'g3',
        deck: 1,
        x: 1350,
        y: DECK_1_Y,
        minX: 1150,
        maxX: 1440,
        speed: 105,
        facing: -1,
        pauseTimer: 0.2,
        alert: 0,
        visionRange: 210,
      },
      {
        id: 'g4',
        deck: 2,
        x: 520,
        y: DECK_2_Y,
        minX: 250,
        maxX: 820,
        speed: 100,
        facing: 1,
        pauseTimer: 0,
        alert: 0,
        visionRange: 200,
      },
      {
        id: 'g5',
        deck: 2,
        x: 1180,
        y: DECK_2_Y,
        minX: 860,
        maxX: 1460,
        speed: 112,
        facing: -1,
        pauseTimer: 0.3,
        alert: 0,
        visionRange: 205,
      },
    ];

    // 9 Cluttered Cargo Mess Piles on Deck 2 (one randomized pile holds the Trapdoor Key!)
    const keyIndex = 2 + Math.floor(Math.random() * 6); // avoid immediate first pile so searching feels suspenseful
    const rawPiles: { x: number; label: string; kind: MessPile['kind']; reward: MessPile['reward'] }[] = [
      { x: 195, label: 'Tangled Sailcloth', kind: 'sail', reward: 'junk' },
      { x: 365, label: 'Cracked Rum Casks', kind: 'casks', reward: 'coins' },
      { x: 510, label: 'Barnacled Spice Crates', kind: 'crates', reward: 'heal' },
      { x: 690, label: 'Coiled Anchor Ropes', kind: 'ropes', reward: 'junk' },
      { x: 895, label: 'Powder Keg Heap', kind: 'kegs', reward: 'coins' },
      { x: 1075, label: 'Salt-Stained Trunks', kind: 'locker', reward: 'heal' },
      { x: 1215, label: 'Sunken Rigging Heap', kind: 'sail', reward: 'coins' },
      { x: 1375, label: 'Broken Oar Pile', kind: 'ropes', reward: 'junk' },
      { x: 1505, label: "Bosun's Footlocker", kind: 'locker', reward: 'coins' },
    ];
    const messPiles: MessPile[] = rawPiles.map((p, idx) => ({
      id: `pile-${idx}`,
      x: p.x,
      y: DECK_2_Y,
      label: p.label,
      kind: p.kind,
      hasKey: idx === keyIndex,
      searched: false,
      reward: idx === keyIndex ? 'key' : p.reward,
    }));

    // Deck 3 Combat Platforms (Quarterdeck & Rigging Perches)
    const deck3Platforms = [
      { x: 1180, y: QUARTERDECK_Y, w: 420 },
      { x: 380, y: 150, w: 190 }, // Foremast rigging platform
      { x: 760, y: 125, w: 220 }, // Mainmast yardarm platform
    ];

    // Deck 3 Battle Waves
    let currentWave = 0; // 1, 2, 3 (boss)
    let piratesDefeated = 0;
    const enemies: CombatPirate[] = [];
    const bombs: PowderBomb[] = [];
    const drops: DeckDrop[] = [];
    const particles: Particle[] = [];

    const spawnBurst = (px: number, py: number, count: number, color: string, spd = 140, grav = 260, size = 3.2) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = spd * (0.35 + Math.random() * 0.75);
        particles.push({
          x: px,
          y: py,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s - spd * 0.35,
          life: 0.35 + Math.random() * 0.45,
          maxLife: 0.8,
          size: size * (0.7 + Math.random() * 0.6),
          color,
          grav,
        });
      }
    };

    const spawnWave = (waveNum: number) => {
      currentWave = waveNum;
      if (waveNum === 1) {
        showBanner('Deck 3 · Top Deck! Defeat the Pirate Crew! [F] Slash · [Shift] Dash · [Space] Jump');
        const specs: { role: CombatPirate['role']; x: number; y: number; hp: number; speed: number }[] = [
          { role: 'rigger', x: 350, y: DECK_3_Y, hp: 55, speed: 155 },
          { role: 'guard', x: 640, y: DECK_3_Y, hp: 70, speed: 125 },
          { role: 'rigger', x: 1090, y: DECK_3_Y, hp: 55, speed: 165 },
          { role: 'rigger', x: 1380, y: QUARTERDECK_Y, hp: 60, speed: 150 },
        ];
        specs.forEach((sp, i) => {
          enemies.push({
            id: `w1-${i}`,
            role: sp.role,
            x: sp.x,
            y: sp.y,
            vx: 0,
            vy: 0,
            facing: -1,
            hp: sp.hp,
            maxHp: sp.hp,
            speed: sp.speed,
            attackCooldown: 0.9 + i * 0.35,
            telegraphTimer: 0,
            attackType: 'slash',
            hurtTimer: 0,
            dead: false,
          });
        });
      } else if (waveNum === 2) {
        soundEngine.playAlert();
        showBanner('Wave 2 · Heavy Brutes & Riggers storm the deck!');
        const specs: { role: CombatPirate['role']; x: number; y: number; hp: number; speed: number }[] = [
          { role: 'brute', x: 220, y: DECK_3_Y, hp: 115, speed: 105 },
          { role: 'rigger', x: 480, y: 150, hp: 60, speed: 175 },
          { role: 'guard', x: 960, y: DECK_3_Y, hp: 75, speed: 135 },
          { role: 'brute', x: 1350, y: QUARTERDECK_Y, hp: 120, speed: 108 },
          { role: 'rigger', x: 1490, y: QUARTERDECK_Y, hp: 65, speed: 170 },
        ];
        specs.forEach((sp, i) => {
          enemies.push({
            id: `w2-${i}`,
            role: sp.role,
            x: sp.x,
            y: sp.y,
            vx: 0,
            vy: 0,
            facing: sp.x < player.x ? 1 : -1,
            hp: sp.hp,
            maxHp: sp.hp,
            speed: sp.speed,
            attackCooldown: 0.7 + i * 0.3,
            telegraphTimer: 0,
            attackType: 'slash',
            hurtTimer: 0,
            dead: false,
          });
        });
      } else if (waveNum === 3) {
        soundEngine.playCannon();
        cam.shake = 14;
        showBanner('BOSS BATTLE · Captain Blacktide leaps from the helm!');
        spawnBurst(1380, QUARTERDECK_Y - 25, 24, '#FDE047', 190, 220, 4.2);
        enemies.push({
          id: 'boss-captain',
          role: 'captain',
          x: 1380,
          y: QUARTERDECK_Y,
          vx: -120,
          vy: -220,
          facing: -1,
          hp: 240,
          maxHp: 240,
          speed: 142,
          attackCooldown: 1.0,
          telegraphTimer: 0,
          attackType: 'lunge',
          hurtTimer: 0,
          dead: false,
        });
      }
    };

    const cam = {
      x: 340,
      y: DECK_1_Y - 85,
      zoom: 1.15,
      shake: 0,
    };

    const damagePlayer = (amount: number, knockX: number, reason: string) => {
      if (player.invuln > 0 || finished) return;
      soundEngine.playHurt();
      player.invuln = 1.15;
      player.vx = knockX;
      player.vy = -180;
      cam.shake = 10;
      spawnBurst(player.x, player.y - 32, 12, '#EF4444', 140, 250, 3);
      onUpdateStatsRef.current((prev) => {
        const nextHp = Math.max(0, prev.hp - amount);
        if (nextHp <= 0 && !finished) {
          finished = true;
          setTimeout(() => onGameOverRef.current(reason), 300);
        }
        return { ...prev, hp: nextHp };
      });
    };

    showBanner('Deck 1 · The Jail Brig! Crouch [S] behind barrels & crates to avoid lantern guards!');

    const loop = (now: number) => {
      const dt = Math.min(0.045, (now - lastTime) / 1000);
      lastTime = now;
      globalTime += dt;
      if (finished) return;

      const keys = keysRef.current;
      const act = actionsRef.current;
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

      // Cooldowns
      if (player.invuln > 0) player.invuln -= dt;
      if (player.attackTimer > 0) player.attackTimer -= dt;
      if (player.dashTimer > 0) player.dashTimer -= dt;
      if (player.dashCooldown > 0) player.dashCooldown -= dt;
      cam.shake = Math.max(0, cam.shake - dt * 24);

      const left = keys['a'] || keys['arrowleft'];
      const right = keys['d'] || keys['arrowright'];
      const down = keys['s'] || keys['arrowdown'];
      const upHold = keys['w'] || keys['arrowup'];

      // Crouch & Stealth Detection
      player.crouching = down && player.grounded && player.dashTimer <= 0;
      const activeCover = covers.find(
        (c) => c.deck === player.deck && Math.abs(player.x - c.x) < c.w * 0.55
      );
      player.hidden = Boolean(player.crouching && activeCover);

      // Dodge Dash (Deck 3 or quick evade)
      if (act.dash && player.dashCooldown <= 0 && player.deck === 3) {
        player.dashTimer = 0.22;
        player.dashCooldown = 0.72;
        player.invuln = Math.max(player.invuln, 0.25);
        player.vx = player.facing * 520;
        soundEngine.playSlide();
        spawnBurst(player.x, player.y - 26, 10, '#FDE047', 110, 80, 2.8);
      }
      act.dash = false;

      // Movement
      if (player.dashTimer <= 0) {
        const moveSpeed = player.crouching ? 118 : player.deck === 3 ? 255 : 225;
        let targetVx = 0;
        if (left) {
          targetVx = -moveSpeed;
          player.facing = -1;
        }
        if (right) {
          targetVx = moveSpeed;
          player.facing = 1;
        }
        player.vx += (targetVx - player.vx) * Math.min(1, dt * 15);
      }

      // Jump (mainly Deck 3 combat & jumping onto quarterdeck/rigging, or small hop on lower decks)
      if (act.jump) {
        if (player.deck === 1 && Math.abs(player.x - ladderX) < 58) {
          // Climb ladder to Deck 2
          player.deck = 2;
          player.y = DECK_2_Y;
          player.x = ladderX - 18;
          player.vx = 0;
          player.vy = 0;
          soundEngine.playJump();
          showBanner('Deck 2 · Cargo Storage Hold! Search through the mess [E / F] for the Trapdoor Key!');
          act.jump = false;
        } else if (player.deck === 2 && Math.abs(player.x - trapdoorX) < 58 && player.hasKey) {
          // Unlock Trapdoor & climb to Deck 3!
          player.trapdoorUnlocked = true;
          player.deck = 3;
          player.y = DECK_3_Y;
          player.x = trapdoorX;
          player.vx = 0;
          player.vy = -260;
          player.grounded = false;
          soundEngine.playUnlock();
          spawnBurst(trapdoorX, DECK_3_Y, 18, '#FACC15', 160, 220, 3.4);
          spawnWave(1);
          act.jump = false;
        } else if (player.grounded) {
          player.vy = player.deck === 3 ? -510 : -340;
          player.grounded = false;
          soundEngine.playJump();
        }
      }
      act.jump = false;

      // Gravity & Deck Floor Collisions
      const deckFloor = player.deck === 1 ? DECK_1_Y : player.deck === 2 ? DECK_2_Y : DECK_3_Y;
      const deckCeil = player.deck === 1 ? 535 : player.deck === 2 ? 305 : -120;
      const prevY = player.y;

      player.vy += 1260 * dt;
      player.x = Math.max(SHIP_MIN_X, Math.min(SHIP_MAX_X, player.x + player.vx * dt));
      player.y += player.vy * dt;

      if (player.y < deckCeil + 68) {
        player.y = deckCeil + 68;
        if (player.vy < 0) player.vy = 0;
      }

      player.grounded = false;
      if (player.deck === 3 && player.vy >= 0) {
        for (const plat of deck3Platforms) {
          if (
            player.x >= plat.x - 10 &&
            player.x <= plat.x + plat.w + 10 &&
            prevY <= plat.y + 8 &&
            player.y >= plat.y
          ) {
            player.y = plat.y;
            player.vy = 0;
            player.grounded = true;
            break;
          }
        }
      }
      if (player.y >= deckFloor) {
        player.y = deckFloor;
        player.vy = 0;
        player.grounded = true;
      }

      // -------------------- INTERACT / SEARCH MESS PILES & HATCHES --------------------
      let nearPrompt: string | null = null;
      if (player.deck === 1 && Math.abs(player.x - ladderX) < 58) {
        nearPrompt = 'Climb Hatch Ladder to Cargo Hold [W / E]';
        if (act.interact || upHold) {
          player.deck = 2;
          player.y = DECK_2_Y;
          player.x = ladderX - 18;
          player.vx = 0;
          player.vy = 0;
          soundEngine.playJump();
          showBanner('Deck 2 · Cargo Storage Hold! Search through the mess [E / F] for the Trapdoor Key!');
          act.interact = false;
        }
      } else if (player.deck === 2) {
        if (Math.abs(player.x - trapdoorX) < 62) {
          if (player.hasKey) {
            nearPrompt = 'Unlock Trapdoor to Main Deck [W / E]';
            if (act.interact || upHold) {
              player.trapdoorUnlocked = true;
              player.deck = 3;
              player.y = DECK_3_Y;
              player.x = trapdoorX;
              player.vx = 0;
              player.vy = -260;
              player.grounded = false;
              soundEngine.playUnlock();
              spawnBurst(trapdoorX, DECK_3_Y, 18, '#FACC15', 160, 220, 3.4);
              spawnWave(1);
              act.interact = false;
            }
          } else {
            nearPrompt = 'Trapdoor Locked — Search cargo mess for the Key!';
          }
        }

        const nearPile = messPiles.find((p) => !p.searched && Math.abs(player.x - p.x) < 52);
        if (nearPile && !nearPrompt) {
          nearPrompt = `Search ${nearPile.label} [E / F]`;
          if (act.interact || act.attack || keys['e']) {
            if (player.rummageTargetId !== nearPile.id) {
              player.rummageTargetId = nearPile.id;
              player.rummageProgress = 0;
              soundEngine.playRummage();
            }
          }
        }

        // Progress rummaging if standing near pile
        if (player.rummageTargetId) {
          const target = messPiles.find((p) => p.id === player.rummageTargetId);
          if (!target || target.searched || Math.abs(player.x - target.x) > 58) {
            player.rummageTargetId = null;
            player.rummageProgress = 0;
          } else {
            player.rummageProgress += dt / 0.55;
            if (Math.random() < 0.3) {
              spawnBurst(target.x, target.y - 20, 1, '#D97706', 85, 220, 2.5);
            }
            if (player.rummageProgress >= 1) {
              target.searched = true;
              player.rummageTargetId = null;
              player.rummageProgress = 0;
              if (target.reward === 'key') {
                player.hasKey = true;
                soundEngine.playCoin(true);
                spawnBurst(target.x, target.y - 24, 22, '#FACC15', 170, 180, 3.8);
                showBanner('FOUND THE IRON TRAPDOOR KEY! Head to the middle Trapdoor [W / E]!');
              } else if (target.reward === 'coins') {
                soundEngine.playCoin(false);
                spawnBurst(target.x, target.y - 18, 12, '#FDE047', 130, 220, 3);
                onUpdateStatsRef.current((s) => ({ ...s, coins: s.coins + 15 }));
                showBanner(`${target.label}: Found 15 stolen Gold Doubloons!`);
              } else if (target.reward === 'heal') {
                soundEngine.playCoin(false);
                spawnBurst(target.x, target.y - 18, 12, '#34D399', 120, 200, 3);
                onUpdateStatsRef.current((s) => ({ ...s, hp: Math.min(s.maxHp, s.hp + 20) }));
                showBanner(`${target.label}: Found fresh galley rations (+20 HP)!`);
              } else {
                soundEngine.playRummage();
                showBanner(`${target.label}: Just damp canvas and a snapping crab!`);
              }
            }
          }
        }
      }
      act.interact = false;

      // -------------------- PATROL GUARDS & LANTERN STEALTH (DECKS 1 & 2) --------------------
      if (player.deck === 1 || player.deck === 2) {
        guards.forEach((g) => {
          if (g.pauseTimer > 0) {
            g.pauseTimer -= dt;
          } else {
            g.x += g.facing * g.speed * dt;
            if (g.x >= g.maxX) {
              g.x = g.maxX;
              g.facing = -1;
              g.pauseTimer = 0.65;
            } else if (g.x <= g.minX) {
              g.x = g.minX;
              g.facing = 1;
              g.pauseTimer = 0.65;
            }
          }

          // Vision check
          const sameDeck = player.deck === g.deck;
          const dx = player.x - g.x;
          const inFront = dx * g.facing > -14 && dx * g.facing < g.visionRange;
          const spotted = sameDeck && inFront && !player.hidden && player.invuln <= 0;

          if (spotted) {
            if (g.alert === 0) soundEngine.playAlert();
            g.alert = Math.min(1, g.alert + dt * 1.35);
            if (g.alert >= 1) {
              g.alert = 0;
              g.pauseTimer = 0.9;
              damagePlayer(18, -g.facing * 180, 'The brig guards caught you sneaking below decks!');
              if (player.deck === 1) {
                player.x = 140;
                showBanner('Caught by the Brig Guard! Crouch [S] behind barrels & crates!');
              } else {
                showBanner('Hold Guard spotted you! Duck [S] behind cargo stacks when lanterns sweep!');
              }
            }
          } else {
            g.alert = Math.max(0, g.alert - dt * 0.9);
          }
        });
      }

      // -------------------- DECK 3: CUTLASS COMBAT & PIRATE BATTLE --------------------
      if (player.deck === 3) {
        if (act.attack && player.attackTimer <= 0) {
          player.attackTimer = 0.3;
          player.comboStep = (player.comboStep + 1) % 3;
          player.attackHitIds.clear();
          soundEngine.playSlash();
        }
        act.attack = false;

        // Check player cutlass hits
        if (player.attackTimer > 0.08) {
          const hitReach = 74;
          const baseDmg = statsRef.current.equippedWeapon === 'obsidian_blade' ? 32 : 24;
          const dmg = !player.grounded ? baseDmg + 10 : player.comboStep === 2 ? baseDmg + 12 : baseDmg;

          enemies.forEach((en) => {
            if (en.dead || player.attackHitIds.has(en.id)) return;
            const dx = en.x - player.x;
            const dy = Math.abs(en.y - player.y);
            if (dx * player.facing >= -18 && Math.abs(dx) <= hitReach && dy < 72) {
              player.attackHitIds.add(en.id);
              en.hp -= dmg;
              en.hurtTimer = 0.2;
              en.vx = player.facing * (en.role === 'captain' ? 110 : 210);
              en.vy = -120;
              cam.shake = 5;
              spawnBurst(en.x, en.y - 34, 10, '#FACC15', 150, 260, 3);

              if (en.hp <= 0) {
                en.dead = true;
                piratesDefeated++;
                soundEngine.playCoin(en.role === 'captain');
                spawnBurst(en.x, en.y - 34, 22, '#F87171', 180, 260, 3.8);
                onUpdateStatsRef.current((s) => ({ ...s, coins: s.coins + (en.role === 'captain' ? 100 : 12) }));
                if (en.role === 'brute' || Math.random() < 0.38) {
                  drops.push({ x: en.x, y: en.y, kind: 'ration', collected: false });
                } else {
                  drops.push({ x: en.x, y: en.y, kind: 'coin', collected: false });
                }
              }
            }
          });
        }

        // Update Pirates & Boss AI
        enemies.forEach((en) => {
          if (en.dead) return;
          if (en.hurtTimer > 0) en.hurtTimer -= dt;
          if (en.attackCooldown > 0) en.attackCooldown -= dt;

          const distToPlayer = player.x - en.x;
          const absDist = Math.abs(distToPlayer);
          en.facing = distToPlayer >= 0 ? 1 : -1;

          if (en.telegraphTimer > 0) {
            en.telegraphTimer -= dt;
            en.vx *= 0.85;
            if (en.telegraphTimer <= 0) {
              // Execute telegraphed strike
              if (en.attackType === 'bomb') {
                soundEngine.playCannon();
                bombs.push({
                  x: en.x + en.facing * 20,
                  y: en.y - 42,
                  vx: Math.max(-340, Math.min(340, distToPlayer * 1.1)),
                  vy: -310,
                  fuse: 1.15,
                  exploded: false,
                });
              } else if (en.attackType === 'lunge') {
                soundEngine.playSlash();
                en.vx = en.facing * 430;
                en.vy = -120;
              } else {
                soundEngine.playSlash();
                if (absDist < 72 && Math.abs(player.y - en.y) < 62) {
                  damagePlayer(
                    en.role === 'captain' ? 20 : en.role === 'brute' ? 16 : 11,
                    en.facing * 210,
                    'The pirate crew overwhelmed you on the main deck!'
                  );
                }
              }
            }
          } else {
            // Chase player horizontally
            const stopDist = en.role === 'captain' ? 68 : 48;
            if (absDist > stopDist) {
              en.vx += (en.facing * en.speed - en.vx) * Math.min(1, dt * 6);
            } else {
              en.vx *= 0.85;
            }

            // Jump onto quarterdeck if player is higher
            if (player.y < en.y - 45 && en.y >= DECK_3_Y - 2 && Math.random() < dt * 1.8) {
              en.vy = -440;
            }

            if (en.role === 'captain' && en.attackCooldown <= 0) {
              const roll = Math.random();
              if (absDist > 165 || roll < 0.34) {
                en.attackType = 'bomb';
                en.telegraphTimer = 0.55;
                en.attackCooldown = 1.9;
              } else if (roll < 0.68) {
                en.attackType = 'lunge';
                en.telegraphTimer = 0.5;
                en.attackCooldown = 1.7;
              } else {
                en.attackType = 'slash';
                en.telegraphTimer = 0.42;
                en.attackCooldown = 1.4;
              }
            } else if (absDist < 66 && en.attackCooldown <= 0) {
              en.attackType = 'slash';
              en.telegraphTimer = en.role === 'brute' ? 0.55 : 0.38;
              en.attackCooldown = en.role === 'brute' ? 1.65 : 1.3;
            }
          }

          // Contact hit during boss lunge
          if (en.role === 'captain' && Math.abs(en.vx) > 260 && absDist < 48 && Math.abs(player.y - en.y) < 52) {
            damagePlayer(18, en.facing * 240, 'Captain Blacktide knocked you overboard!');
          }

          const prevEnY = en.y;
          en.vy += 1200 * dt;
          en.x = Math.max(SHIP_MIN_X + 20, Math.min(SHIP_MAX_X - 20, en.x + en.vx * dt));
          en.y += en.vy * dt;

          if (en.vy >= 0 && en.x >= 1180 && en.x <= 1590 && prevEnY <= QUARTERDECK_Y + 8 && en.y >= QUARTERDECK_Y) {
            en.y = QUARTERDECK_Y;
            en.vy = 0;
          }
          if (en.y >= DECK_3_Y) {
            en.y = DECK_3_Y;
            en.vy = 0;
          }
        });

        // Update Captain's Powder Bombs
        for (const b of bombs) {
          if (b.exploded) continue;
          b.fuse -= dt;
          b.vy += 900 * dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          const bFloor = b.x >= 1180 ? QUARTERDECK_Y : DECK_3_Y;
          if (b.y >= bFloor) {
            b.y = bFloor;
            b.vy = -b.vy * 0.32;
            b.vx *= 0.65;
          }
          if (b.fuse <= 0) {
            b.exploded = true;
            soundEngine.playCannon();
            cam.shake = 12;
            spawnBurst(b.x, b.y - 10, 26, '#F97316', 210, 240, 4.5);
            if (Math.hypot(player.x - b.x, player.y - b.y) < 88) {
              damagePlayer(20, player.x >= b.x ? 220 : -220, 'A pirate powder bomb blasted you across the deck!');
            }
          }
        }

        // Drops pickup
        for (const d of drops) {
          if (d.collected) continue;
          if (Math.hypot(player.x - d.x, player.y - d.y) < 42) {
            d.collected = true;
            soundEngine.playCoin(false);
            if (d.kind === 'ration') {
              onUpdateStatsRef.current((s) => ({ ...s, hp: Math.min(s.maxHp, s.hp + 20) }));
              spawnBurst(d.x, d.y - 12, 10, '#34D399', 120, 180, 3);
            } else {
              onUpdateStatsRef.current((s) => ({ ...s, coins: s.coins + 10 }));
              spawnBurst(d.x, d.y - 12, 10, '#FACC15', 120, 180, 3);
            }
          }
        }

        // Wave progression
        const aliveCount = enemies.filter((e) => !e.dead).length;
        if (aliveCount === 0) {
          if (currentWave === 1) {
            spawnWave(2);
          } else if (currentWave === 2) {
            spawnWave(3);
          } else if (currentWave === 3 && !finished) {
            finished = true;
            soundEngine.playVictory();
            showBanner('VICTORY! You defeated Captain Blacktide and claimed the ship!');
            setTimeout(() => onVictoryRef.current(piratesDefeated), 1400);
          }
        }
      }
      act.attack = false;

      // Update Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life -= dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += pt.grav * dt;
        if (pt.life <= 0) particles.splice(i, 1);
      }

      // Camera Interpolation
      const targetZoom = player.deck === 1 ? 1.15 : player.deck === 2 ? 1.12 : 0.96;
      const targetCamX = Math.max(430, Math.min(1230, player.x));
      const targetCamY = player.deck === 1 ? 615 : player.deck === 2 ? 395 : 165;
      cam.zoom += (targetZoom - cam.zoom) * Math.min(1, dt * 4);
      cam.x += (targetCamX - cam.x) * Math.min(1, dt * 6);
      cam.y += (targetCamY - cam.y) * Math.min(1, dt * 5);

      // Sync React HUD periodically (~10Hz)
      hudSyncTimer += dt;
      if (hudSyncTimer >= 0.1) {
        hudSyncTimer = 0;
        const boss = enemies.find((e) => e.role === 'captain' && !e.dead);
        setHudState({
          deck: player.deck,
          hasKey: player.hasKey,
          searchedCount: messPiles.filter((p) => p.searched).length,
          totalPiles: messPiles.length,
          wave: currentWave,
          piratesLeft: enemies.filter((e) => !e.dead).length,
          bossHp: boss ? Math.max(0, boss.hp) : null,
          bossMaxHp: boss ? boss.maxHp : 240,
          hidden: player.hidden,
          nearPrompt,
        });
      }

      // ==================== RENDER 3-DECK PIRATE GALLEON ====================
      ctx.clearRect(0, 0, W, H);

      // Stormy Twilight Ocean Sky
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#070D19');
      sky.addColorStop(0.5, '#132541');
      sky.addColorStop(1, '#091828');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // Moon halo
      const moon = ctx.createRadialGradient(W * 0.22, H * 0.18, 12, W * 0.22, H * 0.18, 130);
      moon.addColorStop(0, 'rgba(254, 243, 199, 0.92)');
      moon.addColorStop(0.3, 'rgba(253, 224, 138, 0.28)');
      moon.addColorStop(1, 'rgba(253, 224, 138, 0)');
      ctx.fillStyle = moon;
      ctx.beginPath();
      ctx.arc(W * 0.22, H * 0.18, 130, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(W / 2 + (Math.random() - 0.5) * cam.shake, H / 2 + (Math.random() - 0.5) * cam.shake);
      ctx.scale(cam.zoom, cam.zoom);
      ctx.translate(-cam.x, -cam.y);

      // Rolling Moonlit Ocean Swells with Subsurface Glow & Frothy Sea-Foam Crests (Ref 9)
      const seaGrad = ctx.createLinearGradient(0, 560, 0, 920);
      seaGrad.addColorStop(0, '#0E547A');
      seaGrad.addColorStop(0.35, '#072E46');
      seaGrad.addColorStop(1, '#021222');
      ctx.fillStyle = seaGrad;
      ctx.beginPath();
      ctx.moveTo(-200, 950);
      for (let x = -200; x <= 1900; x += 32) {
        ctx.lineTo(x, 600 + Math.sin(x * 0.014 + globalTime * 2.8) * 12 + Math.cos(x * 0.03 - globalTime * 1.9) * 4);
      }
      ctx.lineTo(1900, 950);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.38)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = -200; x <= 1900; x += 32) {
        const wy = 600 + Math.sin(x * 0.014 + globalTime * 2.8) * 12 + Math.cos(x * 0.03 - globalTime * 1.9) * 4;
        if (x === -200) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();

      // Main Masts, Crow's Nests, Shroud Ratlines & Billowing Pirate Sails (Ref 6)
      [475, 870, 1260].forEach((mx, mIdx) => {
        ctx.fillStyle = '#2A180D';
        ctx.fillRect(mx - 10, -210, 20, 470);
        ctx.fillStyle = '#180D06';
        ctx.fillRect(mx + 4, -210, 6, 470);

        // Shroud cables & horizontal rope ratline rungs flanking mast
        ctx.strokeStyle = 'rgba(203, 166, 118, 0.34)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(mx - 6, -155);
        ctx.lineTo(mx - 88, 225);
        ctx.moveTo(mx + 6, -155);
        ctx.lineTo(mx + 88, 225);
        for (let ry = -115; ry <= 200; ry += 26) {
          const frac = (ry + 155) / 380;
          ctx.moveTo(mx - 6 - frac * 82, ry);
          ctx.lineTo(mx + 6 + frac * 82, ry);
        }
        ctx.stroke();

        // Crow's Nest platform atop mast
        ctx.fillStyle = '#4A2511';
        ctx.beginPath();
        ctx.roundRect(mx - 26, -158 + mIdx * 10, 52, 14, 3);
        ctx.fill();
        ctx.strokeStyle = '#92400E';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Sail yardarm
        ctx.fillStyle = '#3E2414';
        ctx.fillRect(mx - 135, -135 + mIdx * 16, 270, 10);
        // Billowing canvas sail with stitched cloth seam lines
        const billow = Math.sin(globalTime * 2 + mIdx) * 10;
        const sailGrad = ctx.createLinearGradient(mx - 110, -125, mx + 120, 75);
        sailGrad.addColorStop(0, '#273449');
        sailGrad.addColorStop(0.55, '#0F172A');
        sailGrad.addColorStop(1, '#090D16');
        ctx.fillStyle = sailGrad;
        ctx.beginPath();
        ctx.moveTo(mx - 115, -125 + mIdx * 16);
        ctx.quadraticCurveTo(mx + 25 + billow, -25, mx - 105, 85);
        ctx.lineTo(mx + 105, 85);
        ctx.quadraticCurveTo(mx + 135 + billow, -25, mx + 115, -125 + mIdx * 16);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
        ctx.lineWidth = 1.4;
        for (let sx = -72; sx <= 72; sx += 36) {
          ctx.beginPath();
          ctx.moveTo(mx + sx, -122 + mIdx * 16);
          ctx.quadraticCurveTo(mx + sx + billow * 0.65, -22, mx + sx * 0.9, 84);
          ctx.stroke();
        }
        ctx.strokeStyle = '#D99B26';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Jolly Roger Gold Skull emblem on center mast sail
        if (mIdx === 1) {
          ctx.fillStyle = 'rgba(234, 179, 8, 0.78)';
          ctx.beginPath();
          ctx.arc(mx + billow * 0.4, -22, 22, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#0F172A';
          ctx.beginPath();
          ctx.arc(mx - 7 + billow * 0.4, -25, 4.5, 0, Math.PI * 2);
          ctx.arc(mx + 7 + billow * 0.4, -25, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Outer Curved Wooden Galleon Hull Shell with Wale Strakes & Brass Rivets (Ref 6)
      const hullGrad = ctx.createLinearGradient(0, 180, 0, 760);
      hullGrad.addColorStop(0, '#542A13');
      hullGrad.addColorStop(0.5, '#2E160A');
      hullGrad.addColorStop(1, '#1A0B04');
      ctx.fillStyle = hullGrad;
      ctx.beginPath();
      ctx.moveTo(10, 225); // Bow beakhead
      ctx.lineTo(1160, 225);
      ctx.lineTo(1180, 170); // Quarterdeck step
      ctx.lineTo(1640, 170); // Stern castle
      ctx.quadraticCurveTo(1655, 580, 1545, 745);
      ctx.lineTo(135, 745);
      ctx.quadraticCurveTo(35, 580, 10, 225);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#783F1D';
      ctx.lineWidth = 5;
      ctx.stroke();

      // Exterior curved wale bands & stern cabin lantern sconces
      ctx.strokeStyle = 'rgba(20, 9, 4, 0.65)';
      ctx.lineWidth = 3;
      [252, 495, 718].forEach((wy) => {
        ctx.beginPath();
        ctx.moveTo(35 + (wy > 400 ? 45 : 0), wy);
        ctx.lineTo(1620 - (wy > 600 ? 60 : 0), wy);
        ctx.stroke();
      });

      // Interior Timber Cavern for Deck 1 (Brig) & Deck 2 (Storage Hold)
      [
        { y: 528, h: 172, dark: '#110A07' },
        { y: 300, h: 178, dark: '#18100A' },
      ].forEach((d) => {
        ctx.fillStyle = d.dark;
        ctx.beginPath();
        ctx.roundRect(70, d.y, 1525, d.h, 8);
        ctx.fill();
        // Horizontal hull plank lining inside cargo/brig walls
        ctx.strokeStyle = 'rgba(66, 36, 18, 0.34)';
        ctx.lineWidth = 1.5;
        for (let py = d.y + 24; py < d.y + d.h - 14; py += 24) {
          ctx.beginPath();
          ctx.moveTo(76, py);
          ctx.lineTo(1590, py);
          ctx.stroke();
        }
        // Vertical oak timber ribs + hanging curved timber knees
        for (let rx = 120; rx < 1580; rx += 130) {
          ctx.fillStyle = '#2A180D';
          ctx.fillRect(rx, d.y, 16, d.h);
          ctx.fillStyle = '#3C2213';
          ctx.fillRect(rx + 2, d.y, 4, d.h);
          ctx.fillStyle = '#2A180D';
          ctx.beginPath();
          ctx.moveTo(rx + 16, d.y);
          ctx.lineTo(rx + 42, d.y);
          ctx.lineTo(rx + 16, d.y + 26);
          ctx.closePath();
          ctx.fill();
        }
        // Horizontal deck planking floor with plank edge seams
        ctx.fillStyle = '#522C16';
        ctx.fillRect(68, d.y + d.h - 10, 1530, 18);
        ctx.fillStyle = '#7C4321';
        ctx.fillRect(68, d.y + d.h - 10, 1530, 4);
      });

      // Deck 1 Background Iron-Barred Jail Cells & Glowing Brass Lantern Torches
      [210, 460, 720, 990, 1250].forEach((cx, i) => {
        ctx.fillStyle = '#070608';
        ctx.fillRect(cx - 55, 558, 110, 134);
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 3.5;
        ctx.strokeRect(cx - 55, 558, 110, 134);
        for (let bx = cx - 36; bx <= cx + 36; bx += 18) {
          ctx.beginPath();
          ctx.moveTo(bx, 558);
          ctx.lineTo(bx, 692);
          ctx.stroke();
        }
        // Cell crossbar & iron lock ring
        ctx.fillStyle = '#334155';
        ctx.fillRect(cx - 55, 618, 110, 5);
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx + 38, 620, 5, 0, Math.PI * 2);
        ctx.stroke();

        // Flickering brass cage sconce between cells
        const tx = cx + 82;
        const fGlow = ctx.createRadialGradient(tx, 595, 2, tx, 595, 42 + Math.sin(globalTime * 9 + i) * 4);
        fGlow.addColorStop(0, 'rgba(251, 146, 60, 0.5)');
        fGlow.addColorStop(1, 'rgba(251, 146, 60, 0)');
        ctx.fillStyle = fGlow;
        ctx.beginPath();
        ctx.arc(tx, 595, 46, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 2;
        ctx.strokeRect(tx - 5, 587, 10, 14);
        ctx.fillStyle = '#FDBA74';
        ctx.beginPath();
        ctx.arc(tx, 595, 4.2, 0, Math.PI * 2);
        ctx.fill();
      });

      // Brig-to-Storage Ladder (Deck 1 far right)
      ctx.strokeStyle = '#B45309';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(ladderX - 16, DECK_1_Y);
      ctx.lineTo(ladderX - 16, DECK_2_Y);
      ctx.moveTo(ladderX + 16, DECK_1_Y);
      ctx.lineTo(ladderX + 16, DECK_2_Y);
      for (let ry = DECK_2_Y + 18; ry < DECK_1_Y; ry += 22) {
        ctx.moveTo(ladderX - 16, ry);
        ctx.lineTo(ladderX + 16, ry);
      }
      ctx.stroke();

      // Deck 2 Brass-Riveted Portholes with Glass Specular Glints + Ceiling Padlocked Trapdoor
      for (let px = 190; px < 1500; px += 230) {
        ctx.fillStyle = '#0B1D30';
        ctx.beginPath();
        ctx.arc(px, 368, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, 368, 12, -2.5, -1.2);
        ctx.stroke();
        ctx.strokeStyle = '#B45309';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(px, 368, 18, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Iron Trapdoor from Deck 2 -> Deck 3
      ctx.save();
      ctx.fillStyle = player.trapdoorUnlocked ? '#064E3B' : '#334155';
      ctx.fillRect(trapdoorX - 38, 286, 76, 20);
      ctx.strokeStyle = player.hasKey ? '#FACC15' : '#94A3B8';
      ctx.lineWidth = 3;
      ctx.strokeRect(trapdoorX - 38, 286, 76, 20);
      if (!player.trapdoorUnlocked) {
        ctx.fillStyle = player.hasKey ? '#FACC15' : '#CBD5E1';
        ctx.beginPath();
        ctx.arc(trapdoorX, 304, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Deck 3 Main Deck Planking, Quarterdeck, Helm Wheel, Cannons & Stolen Treasure Chest
      ctx.fillStyle = '#5C3118';
      ctx.fillRect(55, DECK_3_Y, 1555, 16);
      ctx.fillStyle = '#7C4321';
      ctx.fillRect(55, DECK_3_Y, 1555, 5);
      // Quarterdeck raised stage with balustrade posts
      ctx.fillStyle = '#4A2511';
      ctx.fillRect(1180, QUARTERDECK_Y, 420, DECK_3_Y - QUARTERDECK_Y);
      ctx.fillStyle = '#7C4321';
      ctx.fillRect(1176, QUARTERDECK_Y, 428, 8);
      for (let st = 0; st < 4; st++) {
        ctx.fillStyle = '#6B3B1E';
        ctx.fillRect(1135 + st * 12, DECK_3_Y - (st + 1) * 14, 18, (st + 1) * 14);
      }

      // Broadside Ship Cannons with Muzzle Rings & Iron Carriage Brackets
      [250, 560, 1020].forEach((cx) => {
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.roundRect(cx - 20, DECK_3_Y - 22, 42, 13, 4);
        ctx.fill();
        ctx.fillStyle = '#475569';
        ctx.fillRect(cx + 18, DECK_3_Y - 23, 5, 15);
        ctx.fillRect(cx - 4, DECK_3_Y - 22, 3, 13);
        ctx.fillStyle = '#451A03';
        ctx.fillRect(cx - 14, DECK_3_Y - 12, 28, 12);
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.arc(cx - 8, DECK_3_Y - 5, 5.5, 0, Math.PI * 2);
        ctx.arc(cx + 8, DECK_3_Y - 5, 5.5, 0, Math.PI * 2);
        ctx.fill();
      });

      // Rigging Yardarm Platforms
      deck3Platforms.slice(1).forEach((rp) => {
        ctx.fillStyle = '#45230F';
        ctx.beginPath();
        ctx.roundRect(rp.x, rp.y, rp.w, 12, 4);
        ctx.fill();
        ctx.strokeStyle = '#A16207';
        ctx.lineWidth = 2;
        ctx.stroke();
      });

      // Ship's Helm Wheel & Gleaming Golden Treasure Chest on Quarterdeck
      ctx.save();
      ctx.translate(1515, QUARTERDECK_Y - 34);
      ctx.strokeStyle = '#B45309';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.stroke();
      for (let sp = 0; sp < 8; sp++) {
        const a = (sp / 8) * Math.PI * 2 + Math.sin(globalTime * 1.4) * 0.15;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 30, Math.sin(a) * 30);
        ctx.stroke();
      }
      ctx.restore();
      drawTreasureChest(ctx, 1445, QUARTERDECK_Y, 1.2, true);

      // Cover Barrels (vertical staves + iron hoops) & Crates (planks + cross-brace + rivets)
      covers.forEach((c) => {
        ctx.save();
        if (c.kind === 'barrel') {
          const bg = ctx.createLinearGradient(c.x - 24, c.y - c.h, c.x + 24, c.y);
          bg.addColorStop(0, '#92400E');
          bg.addColorStop(1, '#451A03');
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.roundRect(c.x - 24, c.y - c.h, 48, c.h, 10);
          ctx.fill();
          ctx.strokeStyle = 'rgba(28, 12, 4, 0.5)';
          ctx.lineWidth = 1.5;
          [-12, 0, 12].forEach((sx) => {
            ctx.beginPath();
            ctx.moveTo(c.x + sx, c.y - c.h + 2);
            ctx.lineTo(c.x + sx, c.y - 2);
            ctx.stroke();
          });
          ctx.fillStyle = '#334155';
          ctx.fillRect(c.x - 24, c.y - c.h + 10, 48, 4);
          ctx.fillRect(c.x - 24, c.y - 12, 48, 4);
        } else if (c.kind === 'crate') {
          ctx.fillStyle = '#78350F';
          ctx.fillRect(c.x - 26, c.y - c.h, 52, c.h);
          ctx.strokeStyle = '#522209';
          ctx.lineWidth = 1.5;
          for (let py = c.y - c.h + 14; py < c.y; py += 14) {
            ctx.beginPath();
            ctx.moveTo(c.x - 25, py);
            ctx.lineTo(c.x + 25, py);
            ctx.stroke();
          }
          ctx.strokeStyle = '#B45309';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(c.x - 26, c.y - c.h, 52, c.h);
          ctx.beginPath();
          ctx.moveTo(c.x - 24, c.y - c.h + 2);
          ctx.lineTo(c.x + 24, c.y - 2);
          ctx.stroke();
        } else {
          // Dark shadow alcove pillar
          ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
          ctx.beginPath();
          ctx.roundRect(c.x - 28, c.y - 56, 56, 56, 6);
          ctx.fill();
        }
        ctx.restore();
      });

      // Mess Piles on Deck 2 with textured rope/sailcloth folds
      messPiles.forEach((p) => {
        ctx.save();
        ctx.translate(p.x, p.y);
        if (p.searched) ctx.globalAlpha = 0.42;

        ctx.fillStyle = p.kind === 'sail' ? '#94A3B8' : p.kind === 'kegs' ? '#7F1D1D' : '#854D0E';
        ctx.beginPath();
        ctx.ellipse(-10, -14, 18, 13, -0.2, 0, Math.PI * 2);
        ctx.ellipse(10, -12, 16, 12, 0.3, 0, Math.PI * 2);
        ctx.ellipse(0, -22, 15, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = !p.searched && Math.abs(player.x - p.x) < 52 && player.deck === 2 ? '#FACC15' : '#451A03';
        ctx.lineWidth = 2;
        ctx.stroke();
        // Fold creases
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-16, -16);
        ctx.quadraticCurveTo(0, -10, 14, -15);
        ctx.moveTo(-8, -24);
        ctx.quadraticCurveTo(2, -19, 10, -24);
        ctx.stroke();

        // Subtle golden glint if unsearched & holds the key
        if (!p.searched && p.hasKey && Math.sin(globalTime * 5) > 0.72) {
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.arc(4, -26, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Rummaging progress ring
        if (player.rummageTargetId === p.id) {
          ctx.fillStyle = 'rgba(0,0,0,0.75)';
          ctx.fillRect(p.x - 26, p.y - 46, 52, 8);
          ctx.fillStyle = '#FACC15';
          ctx.fillRect(p.x - 24, p.y - 44, 48 * Math.min(1, player.rummageProgress), 4);
        }
      });

      // Patrol Guard Vision Cones & Sprites (Decks 1 & 2)
      guards.forEach((g) => {
        ctx.save();
        const coneGrad = ctx.createLinearGradient(g.x, g.y - 34, g.x + g.facing * g.visionRange, g.y - 34);
        const coneCol = g.alert > 0.1 ? '239, 68, 68' : '253, 224, 71';
        coneGrad.addColorStop(0, `rgba(${coneCol}, 0.36)`);
        coneGrad.addColorStop(1, `rgba(${coneCol}, 0)`);
        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.moveTo(g.x + g.facing * 20, g.y - 30);
        ctx.lineTo(g.x + g.facing * g.visionRange, g.y - 82);
        ctx.lineTo(g.x + g.facing * g.visionRange, g.y + 4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        drawPirate(ctx, g.x, g.y, g.facing, globalTime, false, g.pauseTimer > 0 ? 'idle' : 'walk', 'guard', true);

        if (g.alert > 0.05) {
          ctx.fillStyle = '#EF4444';
          ctx.font = '800 18px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('!', g.x, g.y - 80);
          ctx.fillStyle = 'rgba(0,0,0,0.7)';
          ctx.fillRect(g.x - 16, g.y - 76, 32, 5);
          ctx.fillStyle = '#EF4444';
          ctx.fillRect(g.x - 15, g.y - 75, 30 * g.alert, 3);
        }
      });

      // Deck 3 Drops
      drops.forEach((d) => {
        if (d.collected) return;
        ctx.save();
        ctx.translate(d.x, d.y - 12 + Math.sin(globalTime * 5 + d.x) * 3);
        ctx.fillStyle = d.kind === 'ration' ? '#10B981' : '#FACC15';
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      });

      // Deck 3 Enemies & Captain Blacktide
      enemies.forEach((en) => {
        if (en.dead) return;
        const pose = en.telegraphTimer > 0 || en.attackCooldown > 1.05 ? 'attack' : Math.abs(en.vx) > 20 ? 'walk' : 'idle';
        drawPirate(ctx, en.x, en.y, en.facing, globalTime, en.role === 'captain', pose, en.role);

        // Enemy HP bar & Attack Telegraph glint
        if (en.hp < en.maxHp && en.role !== 'captain') {
          ctx.fillStyle = 'rgba(0,0,0,0.75)';
          ctx.fillRect(en.x - 20, en.y - 78, 40, 5);
          ctx.fillStyle = '#EF4444';
          ctx.fillRect(en.x - 19, en.y - 77, 38 * Math.max(0, en.hp / en.maxHp), 3);
        }
        if (en.telegraphTimer > 0) {
          ctx.strokeStyle = '#F97316';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(en.x + en.facing * 12, en.y - 46, 16 * en.telegraphTimer + 6, 0, Math.PI * 2);
          ctx.stroke();
        }
      });

      // Active Powder Bombs
      bombs.forEach((b) => {
        if (b.exploded) return;
        ctx.fillStyle = '#18181B';
        ctx.beginPath();
        ctx.arc(b.x, b.y - 6, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = Math.floor(globalTime * 18) % 2 === 0 ? '#F97316' : '#FEF08A';
        ctx.beginPath();
        ctx.arc(b.x + 3, b.y - 14, 4, 0, Math.PI * 2);
        ctx.fill();
      });

      // Player Character
      const heroPose =
        player.attackTimer > 0
          ? 'attack'
          : player.crouching || player.dashTimer > 0
          ? 'slide'
          : !player.grounded
          ? 'jump'
          : Math.abs(player.vx) > 25
          ? player.deck === 3
            ? 'run'
            : 'walk'
          : 'idle';

      drawHero(ctx, {
        x: player.x,
        y: player.y,
        facing: player.facing,
        pose: heroPose,
        time: globalTime,
        outfit: outfitRef.current,
        weapon: player.deck === 3 ? (statsRef.current.equippedWeapon === 'obsidian_blade' ? 'obsidian_blade' : 'cutlass') : 'none',
        attackProgress: player.attackTimer > 0 ? 1 - player.attackTimer / 0.3 : 0,
        invulnerable: player.invuln > 0,
        speedStreak: player.dashTimer > 0 ? 1 : 0,
        scale: 1.05,
      });

      // Hidden tag above player when concealed behind cover
      if (player.hidden) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.beginPath();
        ctx.roundRect(player.x - 28, player.y - 62, 56, 18, 5);
        ctx.fill();
        ctx.fillStyle = '#34D399';
        ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('HIDDEN', player.x, player.y - 49);
      }

      // Loyal Parrot flying beside you
      if (parrotRef.current.met) {
        const px = player.x - player.facing * 38;
        const py = player.y - 68 + Math.sin(globalTime * 3.5) * 6;
        drawParrot(ctx, px, py, player.facing, globalTime, true, false, 0.85);
      }

      // Particles
      particles.forEach((pt) => {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      ctx.restore();
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const deckTitle =
    hudState.deck === 1
      ? 'Deck 1 · Jail Brig (Stealth)'
      : hudState.deck === 2
      ? 'Deck 2 · Cargo Storage Hold'
      : 'Deck 3 · Main Deck Battle';

  return (
    <div className="w-full max-w-[1140px] mx-auto space-y-3">
      <div className="relative aspect-video rounded-xl overflow-hidden border border-[#3B2E22] bg-[#060911] shadow-2xl">
        <canvas ref={canvasRef} width={1040} height={585} className="w-full h-full block" />

        {/* Top-Left Deck & Objective Status */}
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-3 px-3.5 py-2 rounded-lg bg-black/75 border border-[#D99B26]/35 text-xs text-[#F5EFE2]">
          <span className="font-semibold text-[#E8B24B]">{deckTitle}</span>
          <span aria-hidden="true" className="text-white/30">
            ·
          </span>
          {hudState.deck === 1 && (
            <span className="inline-flex items-center gap-1.5 text-[#C8D3CC]">
              <ShieldAlert className="w-3.5 h-3.5 text-[#FACC15]" />
              {hudState.hidden ? 'Hidden Behind Cover' : 'Reach Far-Right Brig Ladder'}
            </span>
          )}
          {hudState.deck === 2 && (
            <span className="inline-flex items-center gap-1.5 font-mono-num">
              <KeyRound className={`w-3.5 h-3.5 ${hudState.hasKey ? 'text-[#FACC15]' : 'text-[#94A3B8]'}`} />
              <span>
                {hudState.hasKey
                  ? 'Trapdoor Key Found!'
                  : `Searched ${hudState.searchedCount}/${hudState.totalPiles} Piles`}
              </span>
            </span>
          )}
          {hudState.deck === 3 && (
            <span className="inline-flex items-center gap-1.5 font-mono-num">
              <Skull className="w-3.5 h-3.5 text-[#EF4444]" />
              <span>
                Wave {hudState.wave}/3 · {hudState.piratesLeft} Pirates Left
              </span>
            </span>
          )}
        </div>

        {/* Boss Health Bar on Deck 3 Wave 3 */}
        {hudState.bossHp !== null && (
          <div className="absolute top-3 right-3 w-64 bg-black/80 border border-[#EF4444]/50 rounded-lg px-3 py-2">
            <div className="flex items-center justify-between text-[11px] font-bold text-[#FCA5A5] mb-1">
              <span>Captain Blacktide</span>
              <span className="font-mono-num">
                {Math.ceil(hudState.bossHp)} / {hudState.bossMaxHp}
              </span>
            </div>
            <div className="w-full h-2.5 bg-[#1F1215] rounded overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#DC2626] to-[#F97316] transition-all"
                style={{ width: `${Math.max(0, (hudState.bossHp / hudState.bossMaxHp) * 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Dynamic Event Banner */}
        {bannerMsg && (
          <div className="absolute top-14 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg bg-black/82 border border-[#D99B26]/45 text-xs sm:text-sm font-medium text-[#F8E7B8] shadow-lg pointer-events-none whitespace-nowrap max-w-[92%] truncate">
            {bannerMsg}
          </div>
        )}

        {/* Context Prompt */}
        {hudState.nearPrompt && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg bg-[#0F172A]/90 border border-[#FACC15]/60 text-xs font-bold text-[#FEF08A] pointer-events-none">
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

          {hudState.deck < 3 ? (
            <>
              <button
                onMouseDown={() => (keysRef.current['s'] = true)}
                onMouseUp={() => (keysRef.current['s'] = false)}
                onMouseLeave={() => (keysRef.current['s'] = false)}
                onTouchStart={() => (keysRef.current['s'] = true)}
                onTouchEnd={() => (keysRef.current['s'] = false)}
                className="px-3 py-1.5 rounded-lg bg-[#1E293B] hover:bg-[#334155] border border-[#475569] text-xs font-semibold text-[#E8DEC8] cursor-pointer select-none"
              >
                Sneak / Hide (S)
              </button>
              <button
                onMouseDown={() => {
                  keysRef.current['e'] = true;
                  actionsRef.current.interact = true;
                }}
                onMouseUp={() => (keysRef.current['e'] = false)}
                onMouseLeave={() => (keysRef.current['e'] = false)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#D99B26] hover:bg-[#E7AD3B] text-[#14100A] text-xs font-bold cursor-pointer select-none"
              >
                {hudState.deck === 2 ? <Search className="w-3.5 h-3.5" /> : <Anchor className="w-3.5 h-3.5" />}
                <span>{hudState.deck === 2 ? 'Search / Unlock (E)' : 'Climb Hatch (W / E)'}</span>
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => (actionsRef.current.jump = true)}
                className="px-3.5 py-1.5 rounded-lg bg-[#D99B26] hover:bg-[#E7AD3B] text-[#14100A] text-xs font-bold cursor-pointer select-none"
              >
                Jump (Space)
              </button>
              <button
                onClick={() => (actionsRef.current.attack = true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#B91C1C] hover:bg-[#DC2626] text-white text-xs font-bold cursor-pointer select-none"
              >
                <Sword className="w-3.5 h-3.5" />
                <span>Cutlass Slash (F)</span>
              </button>
              <button
                onClick={() => (actionsRef.current.dash = true)}
                className="px-3 py-1.5 rounded-lg bg-[#1E293B] hover:bg-[#334155] border border-[#475569] text-xs font-semibold text-[#E8DEC8] cursor-pointer select-none"
              >
                Dodge Dash (Shift)
              </button>
            </>
          )}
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
