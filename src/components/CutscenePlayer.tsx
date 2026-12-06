import React, { useEffect, useRef, useState } from 'react';
import {
  drawCanoeWithHero,
  drawEmptyCanoe,
  drawHero,
  drawHeroFacePortrait,
  drawKraken,
  drawMaskedStranger,
  drawParrot,
  drawPirate,
  drawSabreTiger,
  drawTreasureChest,
} from '../engine/characterRenderer';
import {
  drawBeachAndOceanBackdrop,
  drawCobblestoneMarketBackdrop,
  drawDarkForestBackdrop,
  drawDetailedPlatform,
  drawJungleRuinsBackdrop,
  drawMountainPeakBackdrop,
} from '../engine/environmentRenderer';
import { OutfitConfig } from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import { ChevronRight, SkipForward } from 'lucide-react';

export type CutsceneId =
  | 'INTRO'
  | 'L1_END'
  | 'L2_END'
  | 'BEACH'
  | 'BOARD_SHIP'
  | 'SHIP_VICTORY'
  | 'KRAKEN_APPROACH'
  | 'KINGDOM_FINALE';

interface CutsceneBeat {
  duration: number;
  speaker: string;
  text: string;
  camX: number;
  camY: number;
  zoom: number;
  sfx?: 'roar' | 'coin' | 'slash' | 'parrot' | 'hurt' | 'victory';
}

const CUTSCENE_SCRIPTS: Record<CutsceneId, CutsceneBeat[]> = {
  INTRO: [
    {
      duration: 4.5,
      speaker: 'Market Square · Dawn',
      text: 'You are a simple merchant tending your modest stall, counting brass scales and spices.',
      camX: 480,
      camY: 320,
      zoom: 1.05,
    },
    {
      duration: 5.0,
      speaker: 'The Masked Stranger',
      text: 'A figure wearing an odd carved mask steps from the mist, presses an ancient map into your palm, and vanishes without a word.',
      camX: 540,
      camY: 295,
      zoom: 1.65,
    },
    {
      duration: 4.8,
      speaker: 'Your Thoughts',
      text: 'Left in confusion, you trace the crimson ink across the parchment. It leads deep into the uncharted jungle...',
      camX: 460,
      camY: 310,
      zoom: 1.85,
    },
    {
      duration: 4.5,
      speaker: 'Ancient Temple Gate',
      text: 'Following the route, you stumble across a mossy stone temple swallowed by vines.',
      camX: 560,
      camY: 280,
      zoom: 1.0,
    },
    {
      duration: 4.5,
      speaker: 'Danger Behind You!',
      text: 'A low, bone-rattling growl echoes from the brush. You spin around—a massive sabre-toothed tiger lunges! Run!',
      camX: 290,
      camY: 315,
      zoom: 1.75,
      sfx: 'roar',
    },
  ],
  L1_END: [
    {
      duration: 4.2,
      speaker: 'Temple Inner Sanctum',
      text: 'You burst into the sunlit chamber, leaving the snarling beast outside—and there it gleams: the Golden Treasure Chest!',
      camX: 670,
      camY: 290,
      zoom: 1.55,
      sfx: 'coin',
    },
    {
      duration: 4.0,
      speaker: 'Trap Triggered!',
      text: 'As your fingers brush the chest, stone gears click beneath your boots—a hidden trapdoor drops wide open!',
      camX: 600,
      camY: 340,
      zoom: 1.9,
      sfx: 'hurt',
    },
    {
      duration: 4.6,
      speaker: 'The Depths Below',
      text: 'You plunge down into subterranean caverns and emerge at the foot of a sheer jungle mountain—yet impossibly, the chest sits atop its peak!',
      camX: 500,
      camY: 220,
      zoom: 0.92,
    },
  ],
  L2_END: [
    {
      duration: 4.4,
      speaker: 'Mountain Summit',
      text: 'Exhausted and battered from the climb, you pull yourself onto the windswept summit beside the chest.',
      camX: 530,
      camY: 270,
      zoom: 1.65,
      sfx: 'coin',
    },
    {
      duration: 4.8,
      speaker: 'The Slip',
      text: 'Before you can latch it, the loose cliff ledge fractures! The chest tumbles into the mist-choked Dark Forest far below.',
      camX: 620,
      camY: 340,
      zoom: 1.15,
      sfx: 'hurt',
    },
    {
      duration: 4.2,
      speaker: 'Gear Up',
      text: 'To survive the shadowed woods below, prepare a new outfit suited for the dark terrain ahead.',
      camX: 500,
      camY: 290,
      zoom: 1.35,
    },
  ],
  BEACH: [
    {
      duration: 4.4,
      speaker: 'Chapter 4 · The Pirate Shore',
      text: 'Shattering the creature’s simulation, you sprint out onto sunlit sands with your loyal parrot flying beside you.',
      camX: 460,
      camY: 315,
      zoom: 1.25,
      sfx: 'parrot',
    },
    {
      duration: 4.2,
      speaker: 'The Discovery',
      text: 'Half-buried beneath the golden dunes, the exact treasure chest you chased from temple to peak is finally unearthed!',
      camX: 560,
      camY: 330,
      zoom: 1.8,
      sfx: 'coin',
    },
    {
      duration: 4.8,
      speaker: 'Pirate Ambush!',
      text: 'Steel rings out! A ruthless Pirate Captain and his crew storm the cove. You clash blades fiercely, but his crew shoves you into the surf!',
      camX: 560,
      camY: 305,
      zoom: 1.45,
      sfx: 'slash',
    },
    {
      duration: 4.6,
      speaker: 'The Pursuit',
      text: 'He hauls your chest aboard his galleon and sets sail—but you spot a small wooden canoe on the shore. Grab the paddle and chase him down!',
      camX: 620,
      camY: 295,
      zoom: 0.95,
    },
  ],
  BOARD_SHIP: [
    {
      duration: 4.4,
      speaker: 'Alongside the Galleon',
      text: 'Your canoe pulls right under the towering dark hull of the Pirate Galleon while cannon lanterns sway above.',
      camX: 520,
      camY: 315,
      zoom: 1.08,
    },
    {
      duration: 4.6,
      speaker: 'Stealth Boarding · Chapter 5',
      text: 'You latch a line onto an open lower-deck porthole, slip unseen past the bilge timbers, and grab a pirate disguise to blend in!',
      camX: 545,
      camY: 312,
      zoom: 1.28,
      sfx: 'parrot',
    },
  ],
  SHIP_VICTORY: [
    {
      duration: 4.5,
      speaker: 'The Fallen Captain',
      text: 'Captain Blacktide drops his cutlass in defeat! Your Golden Treasure Chest gleams open beside the quarterdeck helm.',
      camX: 560,
      camY: 280,
      zoom: 1.45,
      sfx: 'coin',
    },
    {
      duration: 5.0,
      speaker: 'New Captain of the Ship',
      text: 'The surviving crew drops to one knee in salute! With your parrot on your shoulder and hands on the wheel, the galleon is yours!',
      camX: 520,
      camY: 265,
      zoom: 1.15,
    },
  ],
  KRAKEN_APPROACH: [
    {
      duration: 4.8,
      speaker: 'Sailing Toward the Kingdom',
      text: 'At the helm of your captured galleon, golden towers and banners of a distant Kingdom rise across the horizon.',
      camX: 520,
      camY: 285,
      zoom: 1.05,
    },
    {
      duration: 5.0,
      speaker: 'The Abyss Awakens!',
      text: 'Just as the harbor walls draw near, black clouds swallow the sun—a colossal Kraken erupts from the deep to block your ship!',
      camX: 540,
      camY: 270,
      zoom: 1.25,
      sfx: 'roar',
    },
  ],
  KINGDOM_FINALE: [
    {
      duration: 4.8,
      speaker: 'The Harbor Crowd Bows',
      text: 'As the Kraken sinks beneath the waves, you realize hundreds along the Kingdom walls watched your epic battle—and every soul bows in honor!',
      camX: 520,
      camY: 300,
      zoom: 1.1,
      sfx: 'victory',
    },
    {
      duration: 4.8,
      speaker: 'The Royal Coronation',
      text: 'In the grand citadel hall, golden trumpets sound as you are crowned Sovereign of the Realm.',
      camX: 520,
      camY: 275,
      zoom: 1.38,
      sfx: 'coin',
    },
    {
      duration: 5.2,
      speaker: 'Upon the Golden Throne',
      text: 'Seated on your throne with the treasure chest beside you, you stare at it in quiet wonder—how did a humble merchant’s map end up right here?',
      camX: 520,
      camY: 285,
      zoom: 1.55,
    },
    {
      duration: 5.6,
      speaker: 'The Empty Glow',
      text: 'You unlatch the chest at last. A blinding golden glow shines forth into the hall… revealing there is nothing inside at all.',
      camX: 550,
      camY: 305,
      zoom: 1.85,
      sfx: 'coin',
    },
  ],
};

function getCutsceneBeats(id: CutsceneId, outfit: OutfitConfig): CutsceneBeat[] {
  if (id !== 'KINGDOM_FINALE') return CUTSCENE_SCRIPTS[id];
  const royalTitle = outfit.gender === 'female' ? 'Queen' : 'King';
  return CUTSCENE_SCRIPTS.KINGDOM_FINALE.map((b, idx) =>
    idx === 1
      ? {
          ...b,
          speaker: `Crowned ${royalTitle} of the Kingdom`,
          text: `In the grand citadel hall, golden trumpets sound as the elders crown you ${royalTitle} of the entire Realm!`,
        }
      : b
  );
}

interface CutscenePlayerProps {
  id: CutsceneId;
  outfit: OutfitConfig;
  onComplete: () => void;
}

export const CutscenePlayer: React.FC<CutscenePlayerProps> = ({ id, outfit, onComplete }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const portraitRef = useRef<HTMLCanvasElement | null>(null);
  const beats = getCutsceneBeats(id, outfit);
  const [beatIndex, setBeatIndex] = useState(0);
  const beatIndexRef = useRef(0);
  const beatElapsedRef = useRef(0);

  useEffect(() => {
    setBeatIndex(0);
    beatIndexRef.current = 0;
    beatElapsedRef.current = 0;
    if (beats[0]?.sfx) triggerSfx(beats[0].sfx);
  }, [id]);

  const triggerSfx = (sfx?: CutsceneBeat['sfx']) => {
    if (!sfx) return;
    if (sfx === 'roar') soundEngine.playRoar();
    if (sfx === 'coin') soundEngine.playCoin(true);
    if (sfx === 'slash') soundEngine.playSlash();
    if (sfx === 'parrot') soundEngine.playParrot();
    if (sfx === 'hurt') soundEngine.playHurt();
    if (sfx === 'victory') soundEngine.playVictory();
  };

  const advanceBeat = () => {
    soundEngine.unlock();
    const next = beatIndexRef.current + 1;
    if (next >= beats.length) {
      onComplete();
    } else {
      beatIndexRef.current = next;
      beatElapsedRef.current = 0;
      setBeatIndex(next);
      triggerSfx(beats[next].sfx);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
        e.preventDefault();
        advanceBeat();
      } else if (e.key === 'Escape') {
        onComplete();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let globalTime = 0;
    let camX = beats[0].camX;
    let camY = beats[0].camY;
    let camZoom = beats[0].zoom;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      globalTime += dt;
      beatElapsedRef.current += dt;

      const currentBeat = beats[beatIndexRef.current];
      if (currentBeat && beatElapsedRef.current >= currentBeat.duration) {
        const next = beatIndexRef.current + 1;
        if (next >= beats.length) {
          onComplete();
          return;
        }
        beatIndexRef.current = next;
        beatElapsedRef.current = 0;
        setBeatIndex(next);
        triggerSfx(beats[next].sfx);
      }

      const activeBeat = beats[beatIndexRef.current];
      // Smooth cinematic camera zoom & pan interpolation
      camX += (activeBeat.camX - camX) * Math.min(1, dt * 2.8);
      camY += (activeBeat.camY - camY) * Math.min(1, dt * 2.8);
      camZoom += (activeBeat.zoom - camZoom) * Math.min(1, dt * 2.4);

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.clearRect(0, 0, w, h);

          ctx.save();
          ctx.translate(w / 2, h / 2);
          ctx.scale(camZoom, camZoom);
          ctx.translate(-camX, -camY);

          const bIdx = beatIndexRef.current;
          const bTime = beatElapsedRef.current;

          if (id === 'INTRO') {
            renderIntroScene(ctx, w, h, bIdx, bTime, globalTime, outfit);
          } else if (id === 'L1_END') {
            renderL1EndScene(ctx, w, h, bIdx, bTime, globalTime, outfit);
          } else if (id === 'L2_END') {
            renderL2EndScene(ctx, w, h, bIdx, bTime, globalTime, outfit);
          } else if (id === 'BEACH') {
            renderBeachScene(ctx, w, h, bIdx, bTime, globalTime, outfit);
          } else if (id === 'BOARD_SHIP') {
            renderBoardShipScene(ctx, w, h, bIdx, bTime, globalTime, outfit);
          } else if (id === 'SHIP_VICTORY') {
            renderShipVictoryScene(ctx, w, h, bIdx, bTime, globalTime, outfit);
          } else if (id === 'KRAKEN_APPROACH') {
            renderKrakenApproachScene(ctx, w, h, bIdx, bTime, globalTime, outfit);
          } else if (id === 'KINGDOM_FINALE') {
            renderKingdomFinaleScene(ctx, w, h, bIdx, bTime, globalTime, outfit);
          }

          ctx.restore();

          // Cinematic radial vignette & subtle atmospheric grading
          const vig = ctx.createRadialGradient(w * 0.5, h * 0.48, w * 0.24, w * 0.5, h * 0.5, w * 0.66);
          vig.addColorStop(0, 'rgba(0,0,0,0)');
          vig.addColorStop(1, id === 'KRAKEN_APPROACH' && beatIndexRef.current === 1 ? 'rgba(2, 6, 16, 0.58)' : 'rgba(3, 6, 8, 0.44)');
          ctx.fillStyle = vig;
          ctx.fillRect(0, 0, w, h);

          // Cinematic letterbox bars + thin gold hairline trim
          ctx.fillStyle = '#050807';
          ctx.fillRect(0, 0, w, 46);
          ctx.fillRect(0, h - 46, w, 46);
          ctx.fillStyle = 'rgba(217, 155, 38, 0.25)';
          ctx.fillRect(0, 46, w, 1);
          ctx.fillRect(0, h - 46, w, 1);
        }
      }

      const pCanvas = portraitRef.current;
      if (pCanvas) {
        const pCtx = pCanvas.getContext('2d');
        if (pCtx) {
          pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height);
          const mood =
            activeBeat.sfx === 'hurt' || activeBeat.sfx === 'roar'
              ? 'hurt'
              : activeBeat.sfx === 'slash'
              ? 'determined'
              : 'normal';
          const portraitOutfit: OutfitConfig =
            id === 'KINGDOM_FINALE' && beatIndexRef.current >= 1
              ? { ...outfit, headgear: 'royal_crown' }
              : outfit;
          drawHeroFacePortrait(
            pCtx,
            pCanvas.width / 2,
            pCanvas.height / 2,
            pCanvas.width / 2 - 2,
            portraitOutfit,
            globalTime,
            mood
          );
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [id, outfit]);

  const beat = beats[beatIndex] || beats[0];

  return (
    <div className="relative w-full max-w-[1140px] mx-auto aspect-video rounded-xl overflow-hidden border border-[#3B4A42] bg-[#070B0A] shadow-2xl">
      <canvas ref={canvasRef} width={1040} height={585} className="w-full h-full block" />

      {/* Top Cutscene Chapter Tag & Skip */}
      <div className="absolute top-3 left-5 right-5 flex items-center justify-between pointer-events-none">
        <div className="text-xs font-medium tracking-wide text-[#D9C7A3]">
          Cutscene · Scene {beatIndex + 1} of {beats.length}
        </div>
        <button
          onClick={() => {
            soundEngine.unlock();
            onComplete();
          }}
          className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-black/60 hover:bg-black/85 border border-white/15 text-xs font-medium text-[#E8DEC8] transition-colors cursor-pointer"
        >
          <span>Skip</span>
          <SkipForward className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Bottom Narrative Dialogue Box */}
      <div className="absolute bottom-3 left-6 right-6 flex items-end justify-between gap-4">
        <div className="relative overflow-hidden flex-1 bg-black/78 backdrop-blur-sm border border-[#D99B26]/30 rounded-lg px-4 py-2.5 flex items-center gap-3.5">
          <div
            className="absolute top-0 left-0 h-[2px] bg-[#E8B24B]/80 transition-all duration-150"
            style={{
              width: `${Math.min(100, Math.round((beatElapsedRef.current / Math.max(0.1, beat.duration)) * 100))}%`,
            }}
          />
          <canvas ref={portraitRef} width={68} height={68} className="w-[62px] h-[62px] shrink-0 rounded-full" />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-[#E8B24B] mb-1">{beat.speaker}</div>
            <p className="text-sm sm:text-base text-[#F5EFE2] leading-snug">{beat.text}</p>
          </div>
        </div>
        <button
          onClick={advanceBeat}
          className="shrink-0 inline-flex items-center gap-1.5 px-4 py-3 rounded-lg bg-[#D99B26] hover:bg-[#E7AD3B] text-[#14100A] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
        >
          <span>{beatIndex === beats.length - 1 ? 'Begin' : 'Continue'}</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

function renderIntroScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  beat: number,
  bTime: number,
  t: number,
  outfit: OutfitConfig
) {
  if (beat <= 2) {
    // Rich Cobblestone Market Village inspired by Reference Image 1
    drawCobblestoneMarketBackdrop(ctx, w, h, t);

    // Merchant wooden spice stall, awning, brass scales & glowing lantern
    ctx.save();
    ctx.fillStyle = '#4A250C';
    ctx.fillRect(320, 272, 9, 102);
    ctx.fillRect(422, 272, 9, 102);
    ctx.fillStyle = '#6B381B';
    ctx.fillRect(314, 336, 124, 38);
    // Striped canvas awning
    for (let s = 0; s < 5; s++) {
      ctx.fillStyle = s % 2 === 0 ? '#B91C1C' : '#FDE68A';
      ctx.fillRect(310 + s * 26, 256, 26, 18);
    }
    // Spice sacks & brass scale on counter
    ctx.fillStyle = '#D97706';
    ctx.beginPath();
    ctx.ellipse(342, 332, 13, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#EAB308';
    ctx.fillRect(388, 316, 3, 20);
    ctx.fillRect(378, 316, 23, 2);
    // Swaying stall lantern halo
    const lanX = 426 + Math.sin(t * 2.2) * 2;
    const lanGlow = ctx.createRadialGradient(lanX, 286, 2, lanX, 286, 34);
    lanGlow.addColorStop(0, 'rgba(253, 224, 71, 0.72)');
    lanGlow.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = lanGlow;
    ctx.beginPath();
    ctx.arc(lanX, 286, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(lanX - 3, 282, 6, 8);
    ctx.restore();

    // Subtle floating sunlit dust motes in market square
    ctx.fillStyle = 'rgba(254, 240, 138, 0.54)';
    for (let i = 0; i < 20; i++) {
      const mx = (i * 73 + t * 14) % w;
      const my = 120 + ((i * 59 + Math.sin(t * 1.4 + i) * 18) % 240);
      ctx.beginPath();
      ctx.arc(mx, my, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Merchant Hero standing beside stall
    drawHero(ctx, {
      x: 450,
      y: 374,
      facing: 1,
      pose: beat === 2 ? 'inspect' : 'idle',
      time: t,
      outfit,
      holdingMap: beat === 2,
      scale: 1.08,
    });

    // Masked Stranger enters in beat 1, vanishes in swirling mist vortex in beat 2
    if (beat === 1) {
      const sx = Math.max(548, 760 - bTime * 95);
      drawMaskedStranger(ctx, sx, 374, -1, t, true, 1);
    } else if (beat === 2) {
      const alpha = Math.max(0, 1 - bTime * 0.72);
      const sx = 578 + bTime * 35;
      const mistGlow = ctx.createRadialGradient(sx, 332, 6, sx, 332, 66);
      mistGlow.addColorStop(0, `rgba(168, 85, 247, ${0.42 * alpha})`);
      mistGlow.addColorStop(0.5, `rgba(217, 155, 38, ${0.22 * alpha})`);
      mistGlow.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = mistGlow;
      ctx.beginPath();
      ctx.arc(sx, 332, 66, 0, Math.PI * 2);
      ctx.fill();
      drawMaskedStranger(ctx, sx, 374, 1, t, false, alpha);
    }
  } else {
    // Lush Mossy Temple Ruins + Sabre-Toothed Tiger Ambush
    drawJungleRuinsBackdrop(ctx, w, h, 140, t);

    // Detailed mossy stone pathway with grass tufts
    drawDetailedPlatform(ctx, { x: -20, y: 370, w: w + 40, h: 120, kind: 'stone' }, t, w / 2, w);

    // Ornate Stepped Ancient Temple Gate ahead
    const gateGrad = ctx.createLinearGradient(665, 140, 860, 370);
    gateGrad.addColorStop(0, '#475569');
    gateGrad.addColorStop(0.5, '#334155');
    gateGrad.addColorStop(1, '#1E293B');
    ctx.fillStyle = gateGrad;
    ctx.beginPath();
    ctx.roundRect(670, 155, 185, 215, [12, 12, 0, 0]);
    ctx.fill();
    ctx.fillStyle = '#070B10';
    ctx.beginPath();
    ctx.roundRect(718, 220, 88, 150, [44, 44, 0, 0]);
    ctx.fill();
    // Carved temple lintel & moss overhang
    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.roundRect(658, 148, 209, 18, 8);
    ctx.fill();

    // Glowing mist at temple doorway
    const doorGlow = ctx.createRadialGradient(762, 295, 6, 762, 295, 68);
    doorGlow.addColorStop(0, 'rgba(250, 204, 21, 0.3)');
    doorGlow.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = doorGlow;
    ctx.beginPath();
    ctx.arc(762, 295, 68, 0, Math.PI * 2);
    ctx.fill();

    const heroX = beat === 3 ? Math.min(545, 380 + bTime * 45) : 545;
    drawHero(ctx, {
      x: heroX,
      y: 370,
      facing: beat === 4 ? -1 : 1,
      pose: beat === 3 ? 'walk' : 'hurt',
      time: t,
      outfit,
      holdingMap: beat === 3,
      scale: 1.06,
    });

    if (beat === 4) {
      const tigerX = Math.min(295, 160 + bTime * 52);
      // Kinetic lunge dust cloud & roar shockwave streaks
      ctx.save();
      ctx.strokeStyle = 'rgba(254, 215, 170, 0.35)';
      ctx.lineWidth = 2;
      for (let s = 0; s < 5; s++) {
        const sy = 315 + s * 11;
        ctx.beginPath();
        ctx.moveTo(tigerX - 88 - s * 10, sy);
        ctx.lineTo(tigerX - 42, sy);
        ctx.stroke();
      }
      ctx.restore();
      drawSabreTiger(ctx, tigerX, 372, 1, t, true, 1.18);
    }
  }
}

function renderL1EndScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  beat: number,
  bTime: number,
  t: number,
  outfit: OutfitConfig
) {
  if (beat < 2) {
    drawJungleRuinsBackdrop(ctx, w, h, 800, t);

    // Carved Sanctum Pillars & Glowing Golden Sun Shaft
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(265, 95, 42, 270);
    ctx.fillRect(765, 95, 42, 270);
    const altarBeam = ctx.createLinearGradient(680, 0, 740, 370);
    altarBeam.addColorStop(0, 'rgba(254, 240, 138, 0.3)');
    altarBeam.addColorStop(1, 'rgba(254, 240, 138, 0.02)');
    ctx.fillStyle = altarBeam;
    ctx.beginPath();
    ctx.moveTo(665, 0);
    ctx.lineTo(765, 0);
    ctx.lineTo(800, 370);
    ctx.lineTo(645, 370);
    ctx.closePath();
    ctx.fill();

    // Detailed stone sanctum platform
    drawDetailedPlatform(ctx, { x: 220, y: 365, w: 620, h: 120, kind: 'stone' }, t, w / 2, w);

    // Trapdoor opening into subterranean depths + tumbling pebbles
    if (beat === 1 && bTime > 0.8) {
      ctx.fillStyle = '#070A0F';
      ctx.beginPath();
      ctx.roundRect(535, 365, 102, 125, 4);
      ctx.fill();
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 3;
      ctx.strokeRect(535, 365, 102, 125);
      // Falling rock pebbles & dust puffs
      ctx.fillStyle = 'rgba(203, 213, 225, 0.72)';
      for (let p = 0; p < 7; p++) {
        const px = 544 + ((p * 17) % 84);
        const py = 368 + ((bTime - 0.8) * 180 + p * 18) % 115;
        ctx.beginPath();
        ctx.arc(px, py, 2.5 + (p % 2), 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 3;
      ctx.strokeRect(535, 365, 102, 14);
    }

    // Treasure Chest gleaming on stone altar
    drawTreasureChest(ctx, 725, 365, 1.25, true);

    const fallY = beat === 1 && bTime > 0.8 ? (bTime - 0.8) * 260 : 0;
    const heroX = beat === 0 ? Math.min(585, 420 + bTime * 60) : 585;
    drawHero(ctx, {
      x: heroX,
      y: 365 + fallY,
      facing: 1,
      pose: fallY > 0 ? 'fall' : beat === 0 && heroX < 580 ? 'walk' : 'idle',
      time: t,
      outfit,
    });
  } else {
    // Emerge at Mountain Base looking up at lush Karst Peak (Reference Image 3)
    drawMountainPeakBackdrop(ctx, w, h, 100, 0, t);

    // Towering Lush Limestone Karst Spire with mossy crags
    const cliffGrad = ctx.createLinearGradient(500, 120, 840, 585);
    cliffGrad.addColorStop(0, '#3C7A3D');
    cliffGrad.addColorStop(0.35, '#28522B');
    cliffGrad.addColorStop(1, '#292524');
    ctx.fillStyle = cliffGrad;
    ctx.beginPath();
    ctx.moveTo(460, 585);
    ctx.quadraticCurveTo(510, 320, 550, 128);
    ctx.quadraticCurveTo(640, 114, 735, 128);
    ctx.quadraticCurveTo(800, 320, 895, 585);
    ctx.closePath();
    ctx.fill();

    // Tropical jungle palms framing left foreground (matching reference image 3)
    ctx.strokeStyle = '#2B4C1E';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(95, 455);
    ctx.quadraticCurveTo(105, 355, 130, 290);
    ctx.stroke();
    ctx.fillStyle = '#225924';
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + Math.sin(t * 1.4) * 0.05;
      ctx.beginPath();
      ctx.ellipse(130 + Math.cos(ang) * 32, 290 + Math.sin(ang) * 14, 34, 9, ang, 0, Math.PI * 2);
      ctx.fill();
    }

    drawDetailedPlatform(ctx, { x: -20, y: 440, w: w + 40, h: 160, kind: 'moss' }, t, w / 2, w);

    drawHero(ctx, {
      x: 340,
      y: 440,
      facing: 1,
      pose: 'inspect',
      time: t,
      outfit,
    });

    // Chest gleaming atop the karst peak
    drawTreasureChest(ctx, 635, 125, 0.9, true);
  }
}

function renderL2EndScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  beat: number,
  bTime: number,
  t: number,
  outfit: OutfitConfig
) {
  // Beat 2 previews the purple-lit moody dark forest valley below (Reference 8)
  if (beat === 2) {
    drawDarkForestBackdrop(ctx, w, h, 260, t, false);
    drawDetailedPlatform(ctx, { x: -20, y: 405, w: w + 40, h: 180, kind: 'moss' }, t, w / 2, w, 'forest');
    drawHero(ctx, {
      x: 490,
      y: 405,
      facing: 1,
      pose: 'idle',
      time: t,
      outfit,
      hasSafetyGear: true,
      scale: 1.15,
    });
    const purpleWash = ctx.createLinearGradient(0, 0, 0, h);
    purpleWash.addColorStop(0, 'rgba(168, 85, 247, 0.16)');
    purpleWash.addColorStop(1, 'rgba(18, 6, 36, 0.36)');
    ctx.fillStyle = purpleWash;
    ctx.fillRect(0, 0, w, h);
    return;
  }

  drawMountainPeakBackdrop(ctx, w, h, 350, 220, t);

  // Cliff Summit Ledge with shaded mossy turf
  const cliffGrad = ctx.createLinearGradient(240, 310, 700, 585);
  cliffGrad.addColorStop(0, '#57534E');
  cliffGrad.addColorStop(1, '#1E293B');
  ctx.fillStyle = cliffGrad;
  ctx.beginPath();
  ctx.moveTo(220, 585);
  ctx.quadraticCurveTo(270, 420, 310, 310);
  ctx.lineTo(660, 310);
  ctx.quadraticCurveTo(695, 420, 725, 585);
  ctx.closePath();
  ctx.fill();
  drawDetailedPlatform(ctx, { x: 305, y: 310, w: 360, h: 28, kind: 'moss' }, t, w / 2, w);

  drawHero(ctx, {
    x: 470,
    y: 310,
    facing: 1,
    pose: beat === 0 ? 'idle' : 'hurt',
    time: t,
    outfit,
    hasSafetyGear: true,
  });

  if (beat === 0) {
    drawTreasureChest(ctx, 565, 310, 1.15, true);
  } else {
    const drop = Math.min(340, bTime * 150);
    // Fracturing rock debris falling alongside the slipping treasure chest
    ctx.fillStyle = '#475569';
    for (let r = 0; r < 8; r++) {
      const rx = 550 + ((r * 23) % 75) + bTime * 12;
      const ry = 315 + ((drop * (0.7 + (r % 3) * 0.2) + r * 14) % 280);
      ctx.fillRect(rx, ry, 6 + (r % 4), 5 + (r % 3));
    }
    drawTreasureChest(ctx, 585 + bTime * 25, 310 + drop, 1.05, true);
  }
}

function renderBeachScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  beat: number,
  bTime: number,
  t: number,
  outfit: OutfitConfig
) {
  const shipX = beat === 3 ? 760 + bTime * 35 : 740;
  drawBeachAndOceanBackdrop(ctx, w, h, t, shipX, false);

  // Chest on golden beach until pirates haul it away
  if (beat <= 1) {
    drawTreasureChest(ctx, 565, 392, 1.18, true);
  } else if (beat === 2 && bTime < 2.2) {
    drawTreasureChest(ctx, 565, 392, 1.18, true);
  }

  // Hero & Parrot
  const heroX = beat === 0 ? Math.min(430, 220 + bTime * 85) : beat === 2 ? 450 - Math.min(80, bTime * 22) : 390;
  const heroPose =
    beat === 0
      ? heroX < 425
        ? 'run'
        : 'idle'
      : beat === 2
      ? bTime < 1.6
        ? 'attack'
        : 'hurt'
      : 'idle';

  drawHero(ctx, {
    x: heroX,
    y: 394,
    facing: 1,
    pose: heroPose,
    time: t,
    outfit,
    weapon: 'obsidian_blade',
    attackProgress: (bTime * 2.2) % 1,
  });

  drawParrot(ctx, heroX - 38, 330, 1, t, true, beat === 0);

  // Pirates ambush in beats 2 & 3
  if (beat >= 2) {
    const pX = beat === 2 ? 560 : 685;
    drawPirate(ctx, pX, 395, -1, t, true, beat === 2 ? 'attack' : 'walk');
    drawPirate(ctx, pX + 52, 402, -1, t, false, beat === 2 ? 'attack' : 'walk');
    drawPirate(ctx, pX + 95, 398, -1, t, false, 'walk');
  }

  // Detailed wooden canoe with paddle waiting on shore in beat 3
  if (beat === 3) {
    drawEmptyCanoe(ctx, 650, 442, t, 0.96);
  }
}

function renderBoardShipScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  beat: number,
  bTime: number,
  t: number,
  outfit: OutfitConfig
) {
  drawBeachAndOceanBackdrop(ctx, w, h, t, 640, true);

  // Close-up towering wooden hull with plank seams, wale trim & riveted lower porthole (Ref 6)
  const hullGrad = ctx.createLinearGradient(480, 90, 980, 480);
  hullGrad.addColorStop(0, '#5C2E14');
  hullGrad.addColorStop(1, '#261106');
  ctx.fillStyle = hullGrad;
  ctx.beginPath();
  ctx.moveTo(520, 470);
  ctx.quadraticCurveTo(500, 260, 560, 120);
  ctx.lineTo(1060, 120);
  ctx.lineTo(1060, 490);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(24, 10, 4, 0.55)';
  ctx.lineWidth = 2;
  for (let py = 155; py < 465; py += 28) {
    ctx.beginPath();
    ctx.moveTo(520, py);
    ctx.lineTo(1060, py);
    ctx.stroke();
  }
  ctx.fillStyle = '#381B0B';
  ctx.fillRect(528, 224, 532, 10);

  // Glowing lower porthole with glass glint & brass rivets
  ctx.fillStyle = '#090D16';
  ctx.beginPath();
  ctx.arc(620, 320, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#D99B26';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.38)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(620, 320, 16, -2.5, -1.2);
  ctx.stroke();

  if (beat === 0) {
    // Canoe with Hero & Parrot pulling up alongside the galleon hull
    const cx = Math.min(472, 290 + bTime * 62);
    drawCanoeWithHero(ctx, cx, 412, t, cx < 470 ? 0.85 : 0.2, outfit, true);
  } else {
    // Canoe remains moored/floating beside the hull while hero grapples up into the porthole
    drawEmptyCanoe(ctx, 472, 414, t, 1.0);

    // Grapple line, metallic latch sparks & hero climbing into lower hull porthole
    ctx.strokeStyle = '#D99B26';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(494, 404);
    ctx.lineTo(615, 322);
    ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    for (let sp = 0; sp < 5; sp++) {
      const ang = t * 6 + sp * 1.25;
      ctx.beginPath();
      ctx.arc(615 + Math.cos(ang) * 9, 322 + Math.sin(ang) * 9, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    const climbProg = Math.min(1, bTime * 0.42);
    drawHero(ctx, {
      x: 492 + climbProg * 112,
      y: 396 - climbProg * 62,
      facing: 1,
      pose: 'grapple',
      time: t,
      outfit,
      scale: 1.02,
    });
    drawParrot(ctx, 466 + climbProg * 86, 336 - climbProg * 36, 1, t, true, true, 0.9);
  }
}

function renderShipVictoryScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  beat: number,
  _bTime: number,
  t: number,
  outfit: OutfitConfig
) {
  drawBeachAndOceanBackdrop(ctx, w, h, t, 880, true);

  // Billowing white-cream main sail corner overhead with seam lines & shroud rigging (Ref 6)
  ctx.strokeStyle = 'rgba(203, 166, 118, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(125, 0);
  ctx.lineTo(65, 370);
  ctx.moveTo(165, 0);
  ctx.lineTo(120, 370);
  for (let ry = 40; ry < 350; ry += 34) {
    const frac = ry / 370;
    ctx.moveTo(125 - frac * 60, ry);
    ctx.lineTo(165 - frac * 45, ry);
  }
  ctx.stroke();

  const sailGrad = ctx.createLinearGradient(80, 0, 420, 210);
  sailGrad.addColorStop(0, '#F8FAFC');
  sailGrad.addColorStop(1, '#CBD5E1');
  ctx.fillStyle = sailGrad;
  ctx.beginPath();
  ctx.moveTo(60, 0);
  ctx.lineTo(440, 0);
  ctx.quadraticCurveTo(380, 145 + Math.sin(t * 2) * 8, 95, 165);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.25)';
  ctx.lineWidth = 1.6;
  [160, 250, 340].forEach((sx) => {
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.quadraticCurveTo(sx - 20, 75, sx - 25, 145);
    ctx.stroke();
  });

  // Quarterdeck wooden planking & ship helm
  ctx.fillStyle = '#5C3118';
  ctx.fillRect(0, 370, w, 220);
  ctx.strokeStyle = 'rgba(28, 12, 4, 0.45)';
  ctx.lineWidth = 1.6;
  for (let py = 398; py < 580; py += 26) {
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(w, py);
    ctx.stroke();
  }
  ctx.fillStyle = '#7C4321';
  ctx.fillRect(0, 370, w, 8);

  // Rising golden victory embers across the deck
  ctx.fillStyle = 'rgba(253, 224, 71, 0.68)';
  for (let e = 0; e < 16; e++) {
    const ex = 160 + ((e * 67 + Math.sin(t * 2 + e) * 18) % 680);
    const ey = 365 - ((t * 48 + e * 29) % 210);
    ctx.beginPath();
    ctx.arc(ex, ey, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Towering Ship's Wheel on right
  ctx.save();
  ctx.translate(650, 330);
  ctx.strokeStyle = '#D99B26';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 32, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.sin(t) * 0.12;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 40, Math.sin(a) * 40);
    ctx.stroke();
  }
  ctx.restore();

  // Recovered Golden Treasure Chest gleaming beside hero
  drawTreasureChest(ctx, 440, 370, 1.35, true);

  // Hero wearing their customized outfit + Captain Hat crowning them Captain of the Ship!
  const captainOutfit: OutfitConfig = {
    ...outfit,
    headgear: outfit.headgear === 'none' || outfit.headgear === 'hood' ? 'plumed_hat' : outfit.headgear,
  };
  drawHero(ctx, {
    x: 545,
    y: 370,
    facing: -1,
    pose: beat === 1 ? 'idle' : 'attack',
    time: t,
    outfit: captainOutfit,
    weapon: 'cutlass',
    attackProgress: 0.35,
    scale: 1.22,
  });

  drawParrot(ctx, 578, 295, -1, t, true, true, 0.95);

  // Kneeling pirate crew saluting their new Captain!
  drawPirate(ctx, 290, 370, 1, t, false, 'idle', 'rigger', false, true);
  drawPirate(ctx, 355, 372, 1, t, false, 'idle', 'brute', false, true);
  if (beat === 1) {
    drawPirate(ctx, 225, 372, 1, t, false, 'idle', 'guard', false, true);
  }
}

function drawKingdomHorizonSilhouette(ctx: CanvasRenderingContext2D, cx: number, y: number, scale = 1, glow = true) {
  ctx.save();
  ctx.translate(cx, y);
  ctx.scale(scale, scale);

  // Sunlit Cumulus Clouds behind the Distant Misty Mountain Peaks (Ref 10)
  ctx.fillStyle = 'rgba(254, 243, 199, 0.28)';
  [
    [-120, -108, 42],
    [-82, -118, 52],
    [-38, -110, 40],
    [135, -104, 46],
    [182, -112, 54],
    [224, -98, 38],
  ].forEach(([cx, cy, cr]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.fill();
  });

  // Distant Misty Mountain Peaks framing a Lush Emerald River Valley (Reference 10)
  const mtnGrad = ctx.createLinearGradient(0, -105, 0, 26);
  mtnGrad.addColorStop(0, 'rgba(100, 116, 139, 0.56)');
  mtnGrad.addColorStop(1, 'rgba(30, 41, 59, 0.34)');
  ctx.fillStyle = mtnGrad;
  ctx.beginPath();
  ctx.moveTo(-250, 26);
  ctx.lineTo(-165, -72);
  ctx.lineTo(-82, -26);
  ctx.lineTo(18, -102);
  ctx.lineTo(106, -34);
  ctx.lineTo(205, -88);
  ctx.lineTo(275, 26);
  ctx.closePath();
  ctx.fill();

  // Valley Mist Layer + Serpentine Winding River ribbon to the right (Reference 10)
  const valleyMist = ctx.createLinearGradient(60, -34, 240, 24);
  valleyMist.addColorStop(0, 'rgba(226, 232, 240, 0.38)');
  valleyMist.addColorStop(1, 'rgba(148, 163, 184, 0)');
  ctx.fillStyle = valleyMist;
  ctx.fillRect(60, -34, 180, 56);

  ctx.strokeStyle = 'rgba(224, 242, 254, 0.58)';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(145, -24);
  ctx.bezierCurveTo(175, -14, 142, 0, 190, 12);
  ctx.bezierCurveTo(212, 18, 188, 22, 224, 26);
  ctx.stroke();

  // Lush Green Terraced Hillside Cliffs + Pine Tree Clusters supporting Citadel & Viaduct
  const hillGrad = ctx.createLinearGradient(0, -64, 0, 26);
  hillGrad.addColorStop(0, '#447A3A');
  hillGrad.addColorStop(0.55, '#254C21');
  hillGrad.addColorStop(1, '#122712');
  ctx.fillStyle = hillGrad;
  ctx.beginPath();
  ctx.moveTo(-180, 26);
  ctx.quadraticCurveTo(-92, -48, 0, -44);
  ctx.quadraticCurveTo(98, -38, 178, 26);
  ctx.closePath();
  ctx.fill();
  [
    [-162, 14, 22],
    [-144, 4, 25],
    [-124, -6, 22],
    [-106, -14, 20],
    [122, 16, 18],
    [142, 20, 16],
  ].forEach(([px, py, ph]) => {
    ctx.fillStyle = '#183619';
    ctx.beginPath();
    ctx.moveTo(px, py - ph);
    ctx.lineTo(px - ph * 0.44, py);
    ctx.lineTo(px + ph * 0.44, py);
    ctx.closePath();
    ctx.fill();
  });

  // Soaring Ivory-Limestone Tiered Gothic Citadel Spires & Colonnades (Reference 10)
  const stoneGrad = ctx.createLinearGradient(-115, -185, 115, 16);
  stoneGrad.addColorStop(0, '#F5EFE2');
  stoneGrad.addColorStop(0.45, '#CFC6B6');
  stoneGrad.addColorStop(1, '#686157');
  ctx.fillStyle = stoneGrad;
  ctx.beginPath();
  ctx.moveTo(-142, 16);
  ctx.lineTo(-132, -58);
  ctx.lineTo(-108, -58);
  ctx.lineTo(-98, -114);
  ctx.lineTo(-82, -156);
  ctx.lineTo(-66, -114);
  ctx.lineTo(-42, -72);
  ctx.lineTo(-20, -146);
  ctx.lineTo(-2, -190);
  ctx.lineTo(16, -146);
  ctx.lineTo(38, -72);
  ctx.lineTo(60, -108);
  ctx.lineTo(74, -148);
  ctx.lineTo(88, -108);
  ctx.lineTo(106, -56);
  ctx.lineTo(140, -56);
  ctx.lineTo(150, 16);
  ctx.closePath();
  ctx.fill();

  // Shadowed right vertical facets on Gothic towers for crisp directional sunlight
  ctx.fillStyle = 'rgba(42, 39, 36, 0.34)';
  [
    [-82, -156, 16, 110],
    [-2, -190, 18, 138],
    [74, -148, 14, 102],
  ].forEach(([tx, ty, tw, th]) => {
    ctx.fillRect(tx, ty + 32, tw, th);
  });

  // Arched Colonnade Gallery Windows along citadel mid-tier
  ctx.fillStyle = '#1E293B';
  for (let gx = -56; gx <= 56; gx += 12) {
    ctx.beginPath();
    ctx.roundRect(gx - 3, -64, 6, 14, [3, 3, 0, 0]);
    ctx.fill();
  }

  // Sweeping Curved Multi-Arch Stone Viaduct Bridge extending right of citadel (Reference 10)
  ctx.fillStyle = '#CFC6B6';
  ctx.beginPath();
  ctx.moveTo(-98, -22);
  ctx.quadraticCurveTo(22, -32, 142, 8);
  ctx.lineTo(142, 24);
  ctx.lineTo(-98, 24);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#EFE9DB';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-98, -22);
  ctx.quadraticCurveTo(22, -32, 142, 8);
  ctx.stroke();

  for (let a = -74; a <= 114; a += 24) {
    ctx.fillStyle = '#1A2E1A';
    ctx.beginPath();
    ctx.roundRect(a - 8, -10, 16, 30, [8, 8, 0, 0]);
    ctx.fill();
  }

  // Dark Slate Conical Spire Roofs & Royal Crimson Pennants
  [
    [-82, -156, 15],
    [-2, -190, 17],
    [74, -148, 15],
  ].forEach(([sx, sy, sw]) => {
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(sx - sw, sy + 30);
    ctx.lineTo(sx, sy - 12);
    ctx.lineTo(sx + sw, sy + 30);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.moveTo(sx, sy - 12);
    ctx.lineTo(sx + 18, sy - 5);
    ctx.lineTo(sx, sy + 2);
    ctx.closePath();
    ctx.fill();
  });

  if (glow) {
    ctx.fillStyle = '#FEF08A';
    [
      [-82, -104],
      [-6, -130],
      [2, -130],
      [74, -100],
      [-110, -38],
      [-2, -48],
      [110, -38],
    ].forEach(([wx, wy]) => {
      ctx.fillRect(wx - 2.5, wy, 5, 8);
    });
  }

  ctx.restore();
}

function renderKrakenApproachScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  beat: number,
  bTime: number,
  t: number,
  outfit: OutfitConfig
) {
  const storm = beat === 1;
  // Sky transitions from sunlit clouds to dramatic Reference 9 parting storm thunderclouds
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  if (storm) {
    sky.addColorStop(0, '#0C1417');
    sky.addColorStop(0.5, '#253536');
    sky.addColorStop(1, '#07222B');
  } else {
    sky.addColorStop(0, '#365878');
    sky.addColorStop(0.5, '#E4A857');
    sky.addColorStop(1, '#FDE68A');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  if (!storm) {
    const sun = ctx.createRadialGradient(735, 215, 8, 735, 215, 110);
    sun.addColorStop(0, 'rgba(255, 250, 224, 0.95)');
    sun.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.arc(735, 215, 110, 0, Math.PI * 2);
    ctx.fill();
    // Golden horizon god-rays behind Kingdom towers
    ctx.save();
    ctx.fillStyle = 'rgba(254, 240, 138, 0.16)';
    for (let r = 0; r < 4; r++) {
      ctx.beginPath();
      ctx.moveTo(735, 215);
      ctx.lineTo(540 + r * 115, 315);
      ctx.lineTo(595 + r * 115, 315);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else {
    // Parting Golden Cloud Break amidst Layered Charcoal Storm Thunderclouds (Reference 9)
    const cloudBreak = ctx.createRadialGradient(w * 0.56, 118, 16, w * 0.56, 118, 250);
    cloudBreak.addColorStop(0, 'rgba(254, 243, 199, 0.78)');
    cloudBreak.addColorStop(0.45, 'rgba(203, 213, 225, 0.28)');
    cloudBreak.addColorStop(1, 'rgba(15, 23, 28, 0)');
    ctx.fillStyle = cloudBreak;
    ctx.fillRect(0, 0, w, 320);

    // Sculpted multi-lobed dark thundercloud banks rim-lit by the bright break (Ref 9)
    [
      { x: 130, y: 60, w: 265, h: 66, col: '#131C20', rim: 'rgba(203, 213, 225, 0.24)' },
      { x: 335, y: 42, w: 235, h: 52, col: '#1B272B', rim: 'rgba(254, 243, 199, 0.36)' },
      { x: 775, y: 56, w: 280, h: 68, col: '#111A1E', rim: 'rgba(254, 243, 199, 0.28)' },
      { x: 938, y: 92, w: 215, h: 56, col: '#182428', rim: 'rgba(148, 163, 184, 0.22)' },
    ].forEach((sc) => {
      ctx.fillStyle = sc.col;
      for (let lobe = -2; lobe <= 2; lobe++) {
        const lx = sc.x + lobe * (sc.w * 0.2);
        const ly = sc.y + (Math.abs(lobe) % 2) * 10;
        const lr = sc.h * (0.6 - Math.abs(lobe) * 0.08);
        ctx.beginPath();
        ctx.ellipse(lx, ly, lr * 1.45, lr, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = sc.rim;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(sc.x - sc.w * 0.4, sc.y + sc.h * 0.35);
      ctx.quadraticCurveTo(sc.x, sc.y + sc.h * 0.52, sc.x + sc.w * 0.4, sc.y + sc.h * 0.26);
      ctx.stroke();
    });

    // Jagged forked storm lightning bolts in the dark clouds
    ctx.save();
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
    ctx.lineWidth = 2.6;
    const lx = 665 + Math.sin(t * 9) * 18;
    ctx.beginPath();
    ctx.moveTo(lx, 12);
    ctx.lineTo(lx - 24, 78);
    ctx.lineTo(lx + 12, 132);
    ctx.lineTo(lx - 18, 205);
    ctx.stroke();
    ctx.restore();
  }

  // Distant Kingdom Citadel rising on horizon
  drawKingdomHorizonSilhouette(ctx, 740, 315, storm ? 1.12 : 0.94, true);

  // Churning Emerald-Teal Translucent Ocean Swells with Subsurface Glow & Sea-Foam Crests (Reference 9)
  const seaBase = ctx.createLinearGradient(0, 305, 0, h);
  seaBase.addColorStop(0, storm ? '#0E3E47' : '#114A6B');
  seaBase.addColorStop(1, storm ? '#051A20' : '#08263D');
  ctx.fillStyle = seaBase;
  ctx.fillRect(0, 305, w, h - 305);

  for (let row = 0; row < 5; row++) {
    const wyBase = 324 + row * 40;
    const waveGrad = ctx.createLinearGradient(0, wyBase - 14, 0, wyBase + 45);
    waveGrad.addColorStop(0, storm ? 'rgba(28, 108, 116, 0.72)' : 'rgba(28, 108, 136, 0.56)');
    waveGrad.addColorStop(1, storm ? 'rgba(6, 26, 32, 0.88)' : 'rgba(8, 38, 60, 0.82)');
    ctx.fillStyle = waveGrad;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 20) {
      const wy =
        wyBase +
        Math.sin(x * 0.022 + t * 3.1 + row) * (storm ? 11 : 6) +
        Math.cos(x * 0.05 - t * 2.2 + row) * (storm ? 4 : 2);
      ctx.lineTo(x, wy);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    if (storm) {
      ctx.strokeStyle = 'rgba(45, 212, 191, 0.22)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 20) {
        const wy =
          wyBase +
          4 +
          Math.sin(x * 0.022 + t * 3.1 + row) * 11 +
          Math.cos(x * 0.05 - t * 2.2 + row) * 4;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }

    ctx.strokeStyle = storm ? 'rgba(236, 253, 250, 0.56)' : 'rgba(254, 240, 138, 0.36)';
    ctx.lineWidth = storm ? 3 : 2;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 20) {
      const wy =
        wyBase +
        Math.sin(x * 0.022 + t * 3.1 + row) * (storm ? 11 : 6) +
        Math.cos(x * 0.05 - t * 2.2 + row) * (storm ? 4 : 2);
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }

  // Hero's Galleon Deck in Foreground with Shroud Ratlines & Planked Hull (Ref 6)
  ctx.strokeStyle = 'rgba(203, 166, 118, 0.42)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(219, 115);
  ctx.lineTo(140, 368);
  ctx.moveTo(219, 115);
  ctx.lineTo(298, 368);
  for (let ry = 150; ry < 355; ry += 26) {
    const frac = (ry - 115) / 253;
    ctx.moveTo(219 - frac * 79, ry);
    ctx.lineTo(219 + frac * 79, ry);
  }
  ctx.stroke();

  const hullGrad = ctx.createLinearGradient(60, 345, 560, 500);
  hullGrad.addColorStop(0, '#6B381B');
  hullGrad.addColorStop(1, '#261106');
  ctx.fillStyle = hullGrad;
  ctx.beginPath();
  ctx.moveTo(40, 368);
  ctx.lineTo(540, 382);
  ctx.lineTo(490, 520);
  ctx.lineTo(40, 520);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(26, 11, 4, 0.52)';
  ctx.lineWidth = 1.6;
  for (let py = 396; py < 515; py += 24) {
    ctx.beginPath();
    ctx.moveTo(40, py);
    ctx.lineTo(525, py + 4);
    ctx.stroke();
  }
  ctx.fillStyle = '#D99B26';
  ctx.fillRect(40, 365, 500, 5);

  // Mast & Hero at Helm
  ctx.fillStyle = '#3E200E';
  ctx.fillRect(210, 110, 18, 258);
  drawTreasureChest(ctx, 290, 368, 1.05, true);
  drawHero(ctx, {
    x: 370,
    y: 372,
    facing: 1,
    pose: storm ? 'hurt' : 'idle',
    time: t,
    outfit,
    weapon: 'cutlass',
    scale: 1.08,
  });
  drawParrot(ctx, 336, 305, 1, t, true, storm, 0.9);

  // Kraken erupts from the deep in Beat 1 with foam spray droplets!
  if (storm) {
    const rise = Math.max(0, 165 - bTime * 95);
    drawKraken(ctx, 685, 355 + rise, t, 1.28, false, false, -1);
    ctx.fillStyle = 'rgba(186, 230, 253, 0.65)';
    for (let sp = 0; sp < 14; sp++) {
      const sx = 595 + ((sp * 19 + t * 90) % 180);
      const sy = 352 - Math.abs(Math.sin(t * 4 + sp)) * 54;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (bTime < 0.45) {
      ctx.fillStyle = 'rgba(224, 242, 254, 0.45)';
      ctx.fillRect(0, 0, w, h);
    }
  }
}

function renderKingdomFinaleScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  beat: number,
  bTime: number,
  t: number,
  outfit: OutfitConfig
) {
  if (beat === 0) {
    // Kingdom Harbor Courtyard & Bowing Crowd
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#1E3A5F');
    sky.addColorStop(0.6, '#E8A85A');
    sky.addColorStop(1, '#FDE68A');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    drawKingdomHorizonSilhouette(ctx, 520, 295, 1.35, true);

    // Harbor Stone Pier with Masonry Block Courses & Royal Carpet
    const pierGrad = ctx.createLinearGradient(0, 345, 0, h);
    pierGrad.addColorStop(0, '#475569');
    pierGrad.addColorStop(1, '#1E293B');
    ctx.fillStyle = pierGrad;
    ctx.fillRect(0, 345, w, 240);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.lineWidth = 1.5;
    for (let fy = 372; fy < h; fy += 28) {
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.lineTo(w, fy);
      ctx.stroke();
    }
    // Carved foreground stone balustrade framing left & right terrace overlooking courtyard (Ref 10)
    [0, w - 165].forEach((bx) => {
      ctx.fillStyle = '#64748B';
      ctx.fillRect(bx, 488, 165, 16);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(bx, 484, 165, 5);
      for (let px = bx + 14; px < bx + 155; px += 28) {
        ctx.fillStyle = '#475569';
        ctx.fillRect(px, 504, 10, 76);
      }
    });

    ctx.fillStyle = '#991B1B';
    ctx.fillRect(455, 345, 130, 240);
    ctx.fillStyle = '#EAB308';
    ctx.fillRect(455, 345, 5, 240);
    ctx.fillRect(580, 345, 5, 240);

    // Bowing Citizens & Guards flanking both sides
    const crowdPositions = [
      [215, 375, 1],
      [285, 392, 1],
      [355, 372, 1],
      [410, 405, 1],
      [630, 405, -1],
      [690, 374, -1],
      [755, 392, -1],
      [825, 376, -1],
    ] as const;

    crowdPositions.forEach(([cx, cy, dir], idx) => {
      const citizenOutfit: OutfitConfig = {
        gender: idx % 2 === 0 ? 'male' : 'female',
        tunicStyle: idx % 3 === 0 ? 'merchant' : 'explorer',
        tunicColor: ['#3B4D63', '#6B4226', '#2D5A47', '#5B3A63'][idx % 4],
        cloakColor: '#1E293B',
        accentColor: '#D99B26',
        headgear: 'none',
        skinTone: '#E8BFA0',
        hairColor: ['#2B1E16', '#5C3A21', '#1E293B', '#8A5E3B'][idx % 4],
      };
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(dir * 0.34); // Reverent deep bow!
      drawHero(ctx, {
        x: 0,
        y: 0,
        facing: dir as 1 | -1,
        pose: 'idle',
        time: t + idx,
        outfit: citizenOutfit,
        scale: 0.94,
      });
      ctx.restore();
    });

    // Flanking Harbor Royal Banner Poles
    [155, 885].forEach((bx) => {
      ctx.fillStyle = '#92400E';
      ctx.fillRect(bx - 3, 210, 6, 140);
      ctx.fillStyle = '#991B1B';
      ctx.beginPath();
      ctx.moveTo(bx + 3, 215);
      ctx.lineTo(bx + 34, 224 + Math.sin(t * 3 + bx) * 4);
      ctx.lineTo(bx + 3, 242);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#EAB308';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });

    // Hero standing victorious at center
    drawHero(ctx, {
      x: 520,
      y: 382,
      facing: 1,
      pose: 'idle',
      time: t,
      outfit,
      scale: 1.15,
    });
    drawParrot(ctx, 480, 308, 1, t, true, true, 0.95);

    // Celebration golden & crimson petals fluttering across harbor square
    for (let pt = 0; pt < 22; pt++) {
      const px = (pt * 49 + t * 28 + Math.sin(t * 2 + pt) * 20) % w;
      const py = (pt * 37 + t * 55) % 440;
      ctx.fillStyle = pt % 2 === 0 ? '#FDE047' : '#F87171';
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(t * 2.5 + pt);
      ctx.fillRect(-3, -1.5, 6, 3);
      ctx.restore();
    }
    return;
  }

  // Beats 1, 2, 3: Grand Marble Throne Room with Fluted Columns & Gothic Ribbed Arches (Ref 10)
  const hallGrad = ctx.createLinearGradient(0, 0, 0, h);
  hallGrad.addColorStop(0, '#141B29');
  hallGrad.addColorStop(0.6, '#1E293B');
  hallGrad.addColorStop(1, '#0F172A');
  ctx.fillStyle = hallGrad;
  ctx.fillRect(0, 0, w, h);

  // Fluted marble columns flanking the hall
  [92, 275, 765, 948].forEach((px) => {
    const colGrad = ctx.createLinearGradient(px - 18, 0, px + 18, 0);
    colGrad.addColorStop(0, '#475569');
    colGrad.addColorStop(0.45, '#94A3B8');
    colGrad.addColorStop(1, '#1E293B');
    ctx.fillStyle = colGrad;
    ctx.fillRect(px - 18, 30, 36, 365);
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(px - 24, 24, 48, 14);
    ctx.fillRect(px - 22, 382, 44, 14);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.lineWidth = 1.5;
    [-8, 0, 8].forEach((fx) => {
      ctx.beginPath();
      ctx.moveTo(px + fx, 40);
      ctx.lineTo(px + fx, 380);
      ctx.stroke();
    });
  });

  // Tall Stained Glass Royal Windows with Diamond Leadwork Tracery & Volumetric Light Shafts
  [190, 850].forEach((wx) => {
    const winGrad = ctx.createLinearGradient(wx, 60, wx, 290);
    winGrad.addColorStop(0, '#FDE047');
    winGrad.addColorStop(0.5, '#F59E0B');
    winGrad.addColorStop(1, '#38BDF8');
    ctx.fillStyle = winGrad;
    ctx.beginPath();
    ctx.roundRect(wx - 34, 65, 68, 210, [34, 34, 0, 0]);
    ctx.fill();
    // Stained-glass iron tracery bars
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(wx - 34, 65, 68, 210);
    for (let wy = 110; wy < 260; wy += 42) {
      ctx.beginPath();
      ctx.moveTo(wx - 34, wy);
      ctx.lineTo(wx + 34, wy);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(wx, 65);
    ctx.lineTo(wx, 275);
    ctx.stroke();

    // Diagonal stained-glass light shaft onto the marble dais
    ctx.save();
    ctx.fillStyle = 'rgba(253, 224, 71, 0.1)';
    ctx.beginPath();
    ctx.moveTo(wx - 28, 150);
    ctx.lineTo(wx + 28, 150);
    ctx.lineTo(520 + (wx < 520 ? -80 : 80), 430);
    ctx.lineTo(520 + (wx < 520 ? -190 : 190), 430);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });

  // Crimson & Gold Royal Banners with Compass Rose Emblem
  [335, 705].forEach((bx) => {
    ctx.fillStyle = '#7F1D1D';
    ctx.beginPath();
    ctx.moveTo(bx - 24, 55);
    ctx.lineTo(bx + 24, 55);
    ctx.lineTo(bx + 24, 240);
    ctx.lineTo(bx, 265);
    ctx.lineTo(bx - 24, 240);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#EAB308';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Gold compass crest
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(bx, 128);
    ctx.lineTo(bx + 12, 148);
    ctx.lineTo(bx, 168);
    ctx.lineTo(bx - 12, 148);
    ctx.closePath();
    ctx.fill();
  });

  // Raised Marble Dais with Stone Step Seams & Golden Throne
  ctx.fillStyle = '#475569';
  ctx.fillRect(340, 365, 360, 30);
  ctx.fillStyle = '#64748B';
  ctx.fillRect(340, 365, 360, 5);
  ctx.fillStyle = '#334155';
  ctx.fillRect(260, 395, 520, 190);
  ctx.fillStyle = '#991B1B';
  ctx.fillRect(455, 365, 130, 220);
  ctx.fillStyle = '#EAB308';
  ctx.fillRect(455, 365, 4, 220);
  ctx.fillRect(581, 365, 4, 220);

  // Ornate Golden Throne at Center with Filigree Crown Finials & Crimson Cushion
  const throneGrad = ctx.createLinearGradient(475, 225, 565, 365);
  throneGrad.addColorStop(0, '#FEF08A');
  throneGrad.addColorStop(0.5, '#EAB308');
  throneGrad.addColorStop(1, '#92400E');
  ctx.fillStyle = throneGrad;
  ctx.beginPath();
  ctx.roundRect(478, 225, 84, 140, [24, 24, 4, 4]);
  ctx.fill();
  ctx.fillStyle = '#7F1D1D';
  ctx.beginPath();
  ctx.roundRect(490, 242, 60, 96, [16, 16, 2, 2]);
  ctx.fill();
  // Royal gem & sunburst filigree atop throne back
  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.arc(520, 234, 4.5, 0, Math.PI * 2);
  ctx.fill();
  // Throne armrests
  ctx.fillStyle = '#D97706';
  ctx.fillRect(470, 318, 16, 48);
  ctx.fillRect(554, 318, 16, 48);

  const royalOutfit: OutfitConfig = { ...outfit, headgear: 'royal_crown' };

  if (beat === 1) {
    // Coronation: Crown descending onto hero's head!
    const crownDrop = Math.max(0, 55 - bTime * 35);
    drawHero(ctx, {
      x: 520,
      y: 365,
      facing: 1,
      pose: 'idle',
      time: t,
      outfit: crownDrop < 4 ? royalOutfit : outfit,
      scale: 1.18,
    });
    if (crownDrop >= 4) {
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(506, 285 - crownDrop);
      ctx.lineTo(503, 268 - crownDrop);
      ctx.lineTo(514, 276 - crownDrop);
      ctx.lineTo(520, 265 - crownDrop);
      ctx.lineTo(526, 276 - crownDrop);
      ctx.lineTo(537, 268 - crownDrop);
      ctx.lineTo(534, 285 - crownDrop);
      ctx.closePath();
      ctx.fill();
    }
    drawTreasureChest(ctx, 605, 365, 1.15, true, false);
  } else {
    // Beats 2 & 3: Seated on Throne looking pensively at the Treasure Chest, then opening it to reveal an empty radiant glow!
    drawHero(ctx, {
      x: 520,
      y: 360,
      facing: 1,
      pose: 'inspect',
      time: t,
      outfit: royalOutfit,
      scale: 1.18,
    });
    drawParrot(ctx, 476, 295, 1, t, true, false, 0.92);

    const openEmpty = beat === 3;
    drawTreasureChest(ctx, 600, 365, 1.25, true, openEmpty);

    if (openEmpty) {
      // Blinding radiant golden-white light rays & ascending motes pouring from the empty chest!
      const glowPulse = 0.72 + Math.sin(t * 4) * 0.16;
      const beam = ctx.createRadialGradient(600, 335, 6, 600, 305, 195);
      beam.addColorStop(0, `rgba(255, 253, 235, ${glowPulse})`);
      beam.addColorStop(0.45, 'rgba(253, 224, 71, 0.38)');
      beam.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.arc(600, 305, 195, 0, Math.PI * 2);
      ctx.fill();

      // Fanning upward light rays
      ctx.save();
      ctx.fillStyle = 'rgba(254, 249, 195, 0.24)';
      for (let ray = -2; ray <= 2; ray++) {
        ctx.beginPath();
        ctx.moveTo(600, 345);
        ctx.lineTo(600 + ray * 42 - 12, 115);
        ctx.lineTo(600 + ray * 42 + 12, 115);
        ctx.closePath();
        ctx.fill();
      }
      // Rising luminous motes
      ctx.fillStyle = '#FEF9C3';
      for (let m = 0; m < 16; m++) {
        const mx = 576 + ((m * 13 + Math.sin(t * 3 + m) * 14) % 48);
        const my = 342 - ((t * 62 + m * 17) % 165);
        ctx.beginPath();
        ctx.arc(mx, my, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}
