import React, { useEffect, useRef, useState } from 'react';
import { CutscenePlayer } from './components/CutscenePlayer';
import { KrakenBattleCanvas } from './components/KrakenBattleCanvas';
import { LevelPlayCanvas, PlayableMode } from './components/LevelPlayCanvas';
import { MerchantAnomalyMinigame } from './components/MerchantAnomalyMinigame';
import { OutfitCustomizer } from './components/OutfitCustomizer';
import { ParrotTrainerModal } from './components/ParrotTrainerModal';
import { ShipLevelCanvas } from './components/ShipLevelCanvas';
import {
  drawHero,
  drawHeroFacePortrait,
  drawMaskedStranger,
  drawParrot,
  drawSabreTiger,
  drawTreasureChest,
} from './engine/characterRenderer';
import { drawDetailedPlatform, drawJungleRuinsBackdrop } from './engine/environmentRenderer';
import {
  DEFAULT_FOREST_OUTFIT,
  DEFAULT_MERCHANT_OUTFIT,
  DEFAULT_PIRATE_OUTFIT,
  GamePhase,
  OutfitConfig,
  ParrotState,
  PlayerStats,
} from './types/game';
import { soundEngine } from './audio/soundEngine';
import {
  Anchor,
  Coins,
  Compass,
  Crown,
  Heart,
  Play,
  RotateCcw,
  Shirt,
  Sparkles,
  Sword,
  Utensils,
  Volume2,
  VolumeX,
} from 'lucide-react';

const INITIAL_STATS: PlayerStats = {
  hp: 100,
  maxHp: 100,
  hunger: 100,
  maxHunger: 100,
  coins: 0,
  secretRelics: 0,
  weapons: [],
  equippedWeapon: 'none',
  hasSafetyGear: false,
  hasGrappleHook: false,
};

const CHAPTERS = [
  {
    num: 1,
    title: 'Temple of the Sabre-Tooth',
    subtitle: 'Prologue Cutscene · Mossy Ruins · Tiger Chase',
    playable: true,
    startPhase: 'CUTSCENE_INTRO' as GamePhase,
  },
  {
    num: 2,
    title: 'Ascent of the Jungle Peak',
    subtitle: 'Jungle Cliff Ascent · Spinning Discs · Wall Bars & Grapple',
    playable: true,
    startPhase: 'LEVEL_2' as GamePhase,
  },
  {
    num: 3,
    title: 'The Dark Forest & Shadow Cave',
    subtitle: 'Parrot Companion · Forest Survival · Cave Anomaly Boss',
    playable: true,
    startPhase: 'CUSTOMIZE_OUTFIT' as GamePhase,
  },
  {
    num: 4,
    title: 'The Pirate Shore & Canoe Pursuit',
    subtitle: 'Beach Ambush · Pirate Galleon Chase Across the Swells',
    playable: true,
    startPhase: 'CUTSCENE_BEACH' as GamePhase,
  },
  {
    num: 5,
    title: 'Galleon of the Pirate Captain',
    subtitle: 'Pirate Outfit · Brig Stealth, Cargo Key Hunt & Deck Battle',
    playable: true,
    startPhase: 'CUSTOMIZE_PIRATE_OUTFIT' as GamePhase,
  },
  {
    num: 6,
    title: 'Wrath of the Abyssal Kraken',
    subtitle: 'Kingdom Horizon · Checkpoint Tool Upgrades & Royal Finale',
    playable: true,
    startPhase: 'CUTSCENE_KRAKEN_APPROACH' as GamePhase,
  },
];

export default function App() {
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [lastPlayablePhase, setLastPlayablePhase] = useState<GamePhase>('LEVEL_1');
  const [outfitReturnPhase, setOutfitReturnPhase] = useState<GamePhase>('LEVEL_3');
  const [outfit, setOutfit] = useState<OutfitConfig>(DEFAULT_MERCHANT_OUTFIT);
  const [stats, setStats] = useState<PlayerStats>(INITIAL_STATS);
  const [parrot, setParrot] = useState<ParrotState>({
    met: false,
    phrases: ['Squawk! Stay sharp, merchant!', 'Watch for stinging nettles!'],
    activePhraseIndex: 0,
    lastSpokenText: '',
    lastSpokenId: 0,
  });
  const [showParrotModal, setShowParrotModal] = useState(false);
  const [gameOverReason, setGameOverReason] = useState('');
  const [piratesDefeated, setPiratesDefeated] = useState(0);
  const [krakenCheckpoint, setKrakenCheckpoint] = useState(0);
  const [muted, setMuted] = useState(false);

  const titleCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Animated Title Hero Diorama
  useEffect(() => {
    if (phase !== 'TITLE') return;
    let raf = 0;
    const start = performance.now();
    const loop = (now: number) => {
      const t = (now - start) / 1000;
      const canvas = titleCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.clearRect(0, 0, w, h);
          drawJungleRuinsBackdrop(ctx, w, h, t * 22, t);

          drawDetailedPlatform(
            ctx,
            { x: -10, y: 320, w: w + 20, h: 120, kind: 'stone' },
            t,
            w / 2,
            w
          );

          drawMaskedStranger(ctx, 180, 320, 1, t, true, 0.9);
          drawSabreTiger(ctx, 355, 322, 1, t, true, 1.05);
          drawHero(ctx, {
            x: 560,
            y: 320,
            facing: 1,
            pose: 'run',
            time: t,
            outfit,
            weapon: 'machete',
            scale: 1.15,
          });
          drawParrot(ctx, 515, 240, 1, t, true, false, 0.95);
          drawTreasureChest(ctx, 735, 320, 1.25, true);
          drawHeroFacePortrait(ctx, w - 58, 58, 42, outfit, t, 'determined');
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [phase, outfit]);

  const toggleMute = () => {
    const next = !muted;
    soundEngine.muted = next;
    setMuted(next);
  };

  const startNewCampaign = () => {
    soundEngine.unlock();
    setStats({ ...INITIAL_STATS });
    setKrakenCheckpoint(0);
    setParrot({
      met: false,
      phrases: ['Squawk! Stay sharp, merchant!', 'Watch for stinging nettles!'],
      activePhraseIndex: 0,
      lastSpokenText: '',
      lastSpokenId: 0,
    });
    setPhase('CUTSCENE_INTRO');
  };

  const jumpToChapter = (chapterNum: number) => {
    soundEngine.unlock();
    if (chapterNum === 1) {
      startNewCampaign();
    } else if (chapterNum === 2) {
      setStats({ ...INITIAL_STATS, hp: 100 });
      setPhase('LEVEL_2');
    } else if (chapterNum === 3) {
      setOutfit((prev) =>
        prev.tunicStyle === 'merchant'
          ? {
              ...DEFAULT_FOREST_OUTFIT,
              gender: prev.gender,
              skinTone: prev.skinTone,
              hairColor: prev.hairColor,
              hairStyle: prev.hairStyle,
              hairHighlightColor: prev.hairHighlightColor,
            }
          : prev
      );
      setStats({
        ...INITIAL_STATS,
        hp: 100,
        hunger: 100,
        hasSafetyGear: true,
        hasGrappleHook: true,
        weapons: ['dagger'],
        equippedWeapon: 'dagger',
      });
      setOutfitReturnPhase('LEVEL_3');
      setPhase('CUSTOMIZE_OUTFIT');
    } else if (chapterNum === 4) {
      setOutfit((prev) =>
        prev.tunicStyle === 'merchant'
          ? {
              ...DEFAULT_FOREST_OUTFIT,
              gender: prev.gender,
              skinTone: prev.skinTone,
              hairColor: prev.hairColor,
              hairStyle: prev.hairStyle,
              hairHighlightColor: prev.hairHighlightColor,
            }
          : prev
      );
      setParrot((p) => ({ ...p, met: true }));
      setStats({
        ...INITIAL_STATS,
        hp: 100,
        hunger: 100,
        hasSafetyGear: true,
        hasGrappleHook: true,
        weapons: ['dagger', 'obsidian_blade'],
        equippedWeapon: 'obsidian_blade',
      });
      setPhase('CUTSCENE_BEACH');
    } else if (chapterNum === 5) {
      setOutfit((prev) => ({
        ...DEFAULT_PIRATE_OUTFIT,
        gender: prev.gender,
        skinTone: prev.skinTone,
        hairColor: prev.hairColor,
        hairStyle: prev.hairStyle,
        hairHighlightColor: prev.hairHighlightColor,
      }));
      setParrot((p) => ({ ...p, met: true }));
      setStats({
        ...INITIAL_STATS,
        hp: 100,
        hunger: 100,
        hasSafetyGear: true,
        hasGrappleHook: true,
        weapons: ['cutlass'],
        equippedWeapon: 'cutlass',
      });
      setOutfitReturnPhase('LEVEL_5_SHIP');
      setPhase('CUSTOMIZE_PIRATE_OUTFIT');
    } else if (chapterNum === 6) {
      setOutfit((prev) => ({
        ...DEFAULT_PIRATE_OUTFIT,
        headgear: 'plumed_hat',
        gender: prev.gender,
        skinTone: prev.skinTone,
        hairColor: prev.hairColor,
        hairStyle: prev.hairStyle,
        hairHighlightColor: prev.hairHighlightColor,
      }));
      setParrot((p) => ({ ...p, met: true }));
      setKrakenCheckpoint(0);
      setStats({
        ...INITIAL_STATS,
        hp: 100,
        hunger: 100,
        hasSafetyGear: true,
        hasGrappleHook: true,
        weapons: ['cutlass'],
        equippedWeapon: 'cutlass',
      });
      setPhase('CUTSCENE_KRAKEN_APPROACH');
    }
  };

  const handleGameOver = (reason: string) => {
    setGameOverReason(reason);
    setLastPlayablePhase(phase);
    setPhase('GAME_OVER');
  };

  const retryStage = () => {
    soundEngine.unlock();
    setStats((s) => ({ ...s, hp: s.maxHp, hunger: s.maxHunger }));
    setPhase(lastPlayablePhase);
  };

  const isPlayable = (p: GamePhase): p is PlayableMode =>
    ['LEVEL_1', 'LEVEL_2', 'LEVEL_3', 'LEVEL_3_CAVE', 'LEVEL_3_CANOE'].includes(p);

  const stageLabel = (() => {
    switch (phase) {
      case 'CUTSCENE_INTRO':
        return 'Prologue · The Masked Stranger';
      case 'LEVEL_1':
        return 'Chapter 1 · Temple Ruins Chase';
      case 'CUTSCENE_L1_END':
        return 'Sanctum Trapdoor';
      case 'LEVEL_2':
        return 'Chapter 2 · Jungle Mountain Peak';
      case 'CUTSCENE_L2_END':
        return 'Summit Slip';
      case 'CUSTOMIZE_OUTFIT':
        return 'Chapter 3 · Gear & Outfit';
      case 'LEVEL_3':
        return 'Chapter 3 · Dark Whispering Forest';
      case 'LEVEL_3_CAVE':
        return 'Chapter 3 · Shadow Cave';
      case 'LEVEL_3_MERCHANT':
        return 'Chapter 3 · The Anomaly Trial';
      case 'CUTSCENE_BEACH':
        return 'Chapter 4 · Pirate Shore Ambush';
      case 'LEVEL_3_CANOE':
        return 'Chapter 4 · Pirate Shore Canoe Pursuit';
      case 'CUTSCENE_BOARD_SHIP':
        return 'Chapter 5 · Boarding the Galleon';
      case 'CUSTOMIZE_PIRATE_OUTFIT':
        return 'Chapter 5 · Pirate Attire';
      case 'LEVEL_5_SHIP':
        return 'Chapter 5 · 3-Deck Pirate Galleon';
      case 'CUTSCENE_SHIP_VICTORY':
        return 'Chapter 5 · Captain’s Coronation';
      case 'CAPTAIN_VICTORY':
        return 'Captain of the Galleon';
      case 'CUTSCENE_KRAKEN_APPROACH':
        return 'Chapter 6 · Kingdom Horizon';
      case 'LEVEL_6_KRAKEN':
        return 'Chapter 6 · Abyssal Kraken Battle';
      case 'CUTSCENE_KINGDOM_FINALE':
        return 'Finale · Royal Coronation';
      case 'ROYAL_FINALE':
        return outfit.gender === 'female' ? 'Queen of the Realm' : 'King of the Realm';
      case 'CHAPTER_COMPLETE':
        return 'Chapter 4 Complete';
      case 'GAME_OVER':
        return 'Expedition Halted';
      default:
        return 'The Merchant’s Compass';
    }
  })();

  return (
    <div className="min-h-screen flex flex-col bg-[#0B1210] text-[#F2ECE1]">
      {/* Clean Single-Row Top Bar */}
      <header className="border-b border-[#1E2B24] bg-[#0D1613]/95 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-6">
          <button
            onClick={() => setPhase('TITLE')}
            className="font-display text-base sm:text-lg font-bold tracking-wide text-[#F5EFE2] hover:text-[#E8B24B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            The Merchant’s Compass
          </button>

          {phase !== 'TITLE' ? (
            <div className="hidden md:flex items-center gap-5 text-xs text-[#B8C4BC] whitespace-nowrap">
              <span className="text-[#E8B24B] font-semibold">{stageLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5 font-mono-num">
                <Heart className="w-3.5 h-3.5 text-[#EF4444]" />
                HP {stats.hp}/{stats.maxHp}
              </span>
              {(phase === 'LEVEL_3' || phase === 'LEVEL_3_CAVE') && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1.5 font-mono-num">
                    <Utensils className="w-3.5 h-3.5 text-[#10B981]" />
                    Hunger {stats.hunger}%
                  </span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5 font-mono-num">
                <Coins className="w-3.5 h-3.5 text-[#FACC15]" />
                {stats.coins} Gold
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5 font-mono-num">
                <Sparkles className="w-3.5 h-3.5 text-[#38BDF8]" />
                {stats.secretRelics} Relics
              </span>
              {stats.equippedWeapon !== 'none' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 capitalize text-[#E2E8F0]">
                    <Sword className="w-3.5 h-3.5 text-[#A855F7]" />
                    {stats.equippedWeapon.replace('_', ' ')}
                  </span>
                </>
              )}
            </div>
          ) : (
            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#A3B1A8]">
              <a href="#chapters" className="hover:text-[#F5EFE2] transition-colors whitespace-nowrap">
                Chapters
              </a>
              <a href="#mechanics" className="hover:text-[#F5EFE2] transition-colors whitespace-nowrap">
                Mechanics
              </a>
            </nav>
          )}

          <div className="flex items-center gap-2.5 shrink-0">
            {phase !== 'TITLE' && phase !== 'CUSTOMIZE_OUTFIT' && phase !== 'CUSTOMIZE_PIRATE_OUTFIT' && (
              <button
                onClick={() => {
                  const isShipSection = [
                    'LEVEL_5_SHIP',
                    'CUTSCENE_BOARD_SHIP',
                    'CUTSCENE_SHIP_VICTORY',
                    'CAPTAIN_VICTORY',
                    'CUTSCENE_KRAKEN_APPROACH',
                    'LEVEL_6_KRAKEN',
                  ].includes(phase);
                  setOutfitReturnPhase(phase === 'GAME_OVER' ? lastPlayablePhase : phase);
                  setPhase(isShipSection ? 'CUSTOMIZE_PIRATE_OUTFIT' : 'CUSTOMIZE_OUTFIT');
                }}
                title="Customize Character & Outfit"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#16231D] hover:bg-[#20332A] border border-[#2C3E35] text-xs font-medium text-[#E8DEC8] cursor-pointer whitespace-nowrap"
              >
                <Shirt className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Character</span>
              </button>
            )}
            <button
              onClick={toggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="p-2 rounded-lg bg-[#16231D] hover:bg-[#20332A] border border-[#2C3E35] text-[#C8D3CC] cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            {phase === 'TITLE' ? (
              <button
                onClick={startNewCampaign}
                className="px-4 py-2 rounded-lg bg-[#D99B26] hover:bg-[#E7AD3B] text-[#14100A] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                Start Expedition
              </button>
            ) : (
              <button
                onClick={() => setPhase('TITLE')}
                className="px-3 py-1.5 rounded-lg bg-[#16231D] hover:bg-[#20332A] border border-[#2C3E35] text-xs font-medium text-[#E8DEC8] cursor-pointer whitespace-nowrap"
              >
                Chapters
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {phase === 'TITLE' && (
          <div className="space-y-10">
            {/* Hero Showcase */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-5 flex flex-col justify-center space-y-5">
                <p className="text-xs font-semibold tracking-wider text-[#D99B26]">
                  Six-Chapter Action Adventure · All 6 Chapters Playable
                </p>
                <h1 className="text-3xl sm:text-5xl font-extrabold text-[#F8F3E6] leading-tight text-balance">
                  Follow the Stranger’s Map Across Ruins, Peaks &amp; Sea
                </h1>
                <p className="text-sm sm:text-base text-[#B4C2B9] leading-relaxed">
                  Begin as a humble merchant handed a mysterious map. Outrun a sabre-toothed tiger, scale sheer jungle
                  cliffs, command a captured pirate galleon, battle the colossal Kraken toward the Kingdom, and claim
                  the throne at journey’s end.
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <span className="text-xs font-semibold text-[#9BB0A4] mr-1">Character:</span>
                  <button
                    onClick={() => setOutfit((prev) => ({ ...prev, gender: 'male' }))}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      outfit.gender === 'male'
                        ? 'bg-[#D99B26]/20 border-[#D99B26] text-[#F8E7B8]'
                        : 'bg-[#121C18] border-[#293931] text-[#9BB0A4] hover:text-[#E8DEC8]'
                    }`}
                  >
                    Male Adventurer
                  </button>
                  <button
                    onClick={() => setOutfit((prev) => ({ ...prev, gender: 'female' }))}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      outfit.gender === 'female'
                        ? 'bg-[#D99B26]/20 border-[#D99B26] text-[#F8E7B8]'
                        : 'bg-[#121C18] border-[#293931] text-[#9BB0A4] hover:text-[#E8DEC8]'
                    }`}
                  >
                    Female Adventurer
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    onClick={startNewCampaign}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#D99B26] hover:bg-[#E7AD3B] text-[#14100A] text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Begin Prologue &amp; Chapter 1</span>
                  </button>
                  <button
                    onClick={() => {
                      setOutfitReturnPhase('TITLE');
                      setPhase('CUSTOMIZE_OUTFIT');
                    }}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#16241E] hover:bg-[#1E3129] border border-[#D99B26]/55 text-[#F8E7B8] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Shirt className="w-4 h-4 text-[#D99B26]" />
                    <span>Customize Look &amp; Outfit</span>
                  </button>
                  <button
                    onClick={() => jumpToChapter(6)}
                    className="inline-flex items-center gap-2 px-4 py-3 rounded-lg bg-[#16241E] hover:bg-[#1E3129] border border-[#2D4238] text-[#E8DEC8] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Anchor className="w-4 h-4 text-[#38BDF8]" />
                    <span>Chapter 6 Kraken</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7 rounded-xl overflow-hidden border border-[#2B3B33] bg-[#070C0A] shadow-2xl">
                <canvas ref={titleCanvasRef} width={840} height={420} className="w-full h-full object-cover block" />
              </div>
            </section>

            {/* 6-Chapter Campaign Map */}
            <section id="chapters" className="space-y-4">
              <div className="flex items-baseline justify-between border-b border-[#1E2B24] pb-3">
                <h2 className="text-xl sm:text-2xl font-bold text-[#F5EFE2]">Expedition Chapters</h2>
                <span className="text-xs text-[#9BB0A4]">All 6 Chapters Playable</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {CHAPTERS.map((ch) => (
                  <div
                    key={ch.num}
                    className="rounded-xl border p-5 flex flex-col justify-between transition-colors bg-[#111B17] border-[#2C3E35] hover:border-[#D99B26]/60"
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs text-[#9BB0A4] mb-1.5">
                        <span>Chapter 0{ch.num}</span>
                        <span>Playable</span>
                      </div>
                      <h3 className="text-lg font-bold text-[#F5EFE2]">{ch.title}</h3>
                      <p className="mt-1.5 text-xs text-[#A3B1A8] leading-relaxed">{ch.subtitle}</p>
                    </div>
                    <div className="mt-5">
                      <button
                        onClick={() => jumpToChapter(ch.num)}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#1A2B24] hover:bg-[#D99B26] text-[#F5EFE2] hover:text-[#14100A] text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Play Chapter {ch.num}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Controls & Mechanics Overview */}
            <section id="mechanics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
              <div className="bg-[#101815] border border-[#223029] rounded-xl p-4">
                <div className="text-xs font-semibold text-[#D99B26] mb-1">Temple Chase</div>
                <p className="text-xs text-[#B4C2B9] leading-relaxed">
                  Jump broken tiles (<span className="font-mono-num text-[#F5EFE2]">Space/W</span>), slide low arches (
                  <span className="font-mono-num text-[#F5EFE2]">S</span>), and uncover secret relic alcoves.
                </p>
              </div>
              <div className="bg-[#101815] border border-[#223029] rounded-xl p-4">
                <div className="text-xs font-semibold text-[#D99B26] mb-1">Mountain Ascent</div>
                <p className="text-xs text-[#B4C2B9] leading-relaxed">
                  Climb cliffs via Left/Right/Both holds, press <span className="font-mono-num text-[#F5EFE2]">A</span>{' '}
                  near a top ledge to grab onto platforms, ride spinning discs, catch wall bars &amp; grapple (
                  <span className="font-mono-num text-[#F5EFE2]">E</span>).
                </p>
              </div>
              <div className="bg-[#101815] border border-[#223029] rounded-xl p-4">
                <div className="text-xs font-semibold text-[#D99B26] mb-1">Dark Forest &amp; Anomaly</div>
                <p className="text-xs text-[#B4C2B9] leading-relaxed">
                  Teach your parrot (<span className="font-mono-num text-[#F5EFE2]">T</span>), forage food, wield blades (
                  <span className="font-mono-num text-[#F5EFE2]">F</span>), and stab the glitching Anomaly’s heart.
                </p>
              </div>
              <div className="bg-[#101815] border border-[#223029] rounded-xl p-4">
                <div className="text-xs font-semibold text-[#D99B26] mb-1">Sea &amp; Pirate Galleon</div>
                <p className="text-xs text-[#B4C2B9] leading-relaxed">
                  Row to the galleon, crouch (<span className="font-mono-num text-[#F5EFE2]">S</span>) past guards,
                  search cargo (<span className="font-mono-num text-[#F5EFE2]">E</span>) for the key, and slash pirates (
                  <span className="font-mono-num text-[#F5EFE2]">F</span>).
                </p>
              </div>
            </section>
          </div>
        )}

        {/* CUTSCENES */}
        {phase === 'CUTSCENE_INTRO' && (
          <CutscenePlayer id="INTRO" outfit={outfit} onComplete={() => setPhase('LEVEL_1')} />
        )}
        {phase === 'CUTSCENE_L1_END' && (
          <CutscenePlayer
            id="L1_END"
            outfit={outfit}
            onComplete={() => {
              setStats((s) => ({ ...s, hp: s.maxHp }));
              setPhase('LEVEL_2');
            }}
          />
        )}
        {phase === 'CUTSCENE_L2_END' && (
          <CutscenePlayer
            id="L2_END"
            outfit={outfit}
            onComplete={() => {
              setOutfit((prev) =>
                prev.tunicStyle === 'merchant'
                  ? {
                      ...DEFAULT_FOREST_OUTFIT,
                      gender: prev.gender,
                      skinTone: prev.skinTone,
                      hairColor: prev.hairColor,
                      hairStyle: prev.hairStyle,
                      hairHighlightColor: prev.hairHighlightColor,
                    }
                  : prev
              );
              setOutfitReturnPhase('LEVEL_3');
              setPhase('CUSTOMIZE_OUTFIT');
            }}
          />
        )}
        {phase === 'CUTSCENE_BEACH' && (
          <CutscenePlayer
            id="BEACH"
            outfit={outfit}
            onComplete={() => {
              setStats((s) => ({ ...s, hp: s.maxHp }));
              setPhase('LEVEL_3_CANOE');
            }}
          />
        )}
        {phase === 'CUTSCENE_BOARD_SHIP' && (
          <CutscenePlayer
            id="BOARD_SHIP"
            outfit={outfit}
            onComplete={() => {
              setOutfit((prev) => ({
                ...DEFAULT_PIRATE_OUTFIT,
                gender: prev.gender,
                skinTone: prev.skinTone,
                hairColor: prev.hairColor,
                hairStyle: prev.hairStyle,
                hairHighlightColor: prev.hairHighlightColor,
              }));
              setOutfitReturnPhase('LEVEL_5_SHIP');
              setPhase('CUSTOMIZE_PIRATE_OUTFIT');
            }}
          />
        )}
        {phase === 'CUTSCENE_SHIP_VICTORY' && (
          <CutscenePlayer
            id="SHIP_VICTORY"
            outfit={outfit}
            onComplete={() => {
              setOutfit((prev) => ({
                ...prev,
                headgear: prev.headgear === 'none' || prev.headgear === 'hood' ? 'plumed_hat' : prev.headgear,
              }));
              setPhase('CAPTAIN_VICTORY');
            }}
          />
        )}
        {phase === 'CUTSCENE_KRAKEN_APPROACH' && (
          <CutscenePlayer
            id="KRAKEN_APPROACH"
            outfit={outfit}
            onComplete={() => {
              setStats((s) => ({ ...s, hp: s.maxHp }));
              setPhase('LEVEL_6_KRAKEN');
            }}
          />
        )}
        {phase === 'CUTSCENE_KINGDOM_FINALE' && (
          <CutscenePlayer
            id="KINGDOM_FINALE"
            outfit={outfit}
            onComplete={() => {
              setOutfit((prev) => ({ ...prev, headgear: 'royal_crown' }));
              setPhase('ROYAL_FINALE');
            }}
          />
        )}

        {/* OUTFIT CUSTOMIZER (Title, Forest & Pirate Modes) */}
        {phase === 'CUSTOMIZE_OUTFIT' && (
          <OutfitCustomizer
            outfit={outfit}
            onChange={setOutfit}
            theme="forest"
            confirmLabel={
              outfitReturnPhase === 'TITLE'
                ? 'Save Look & Return'
                : outfitReturnPhase === 'LEVEL_3'
                ? 'Enter the Dark Forest'
                : 'Resume Expedition'
            }
            onConfirm={() => {
              if (outfitReturnPhase === 'LEVEL_3') {
                setStats((s) => ({
                  ...s,
                  hp: s.maxHp,
                  hunger: s.maxHunger,
                  weapons: s.weapons.length ? s.weapons : ['dagger'],
                  equippedWeapon: s.equippedWeapon === 'none' ? 'dagger' : s.equippedWeapon,
                }));
              }
              setPhase(outfitReturnPhase);
            }}
          />
        )}
        {phase === 'CUSTOMIZE_PIRATE_OUTFIT' && (
          <OutfitCustomizer
            outfit={outfit}
            onChange={setOutfit}
            theme="pirate"
            confirmLabel={outfitReturnPhase === 'LEVEL_5_SHIP' ? 'Board the Pirate Galleon' : 'Resume Battle'}
            onConfirm={() => {
              setStats((s) => ({
                ...s,
                hp: s.maxHp,
                weapons: s.weapons.includes('cutlass') ? s.weapons : [...s.weapons, 'cutlass'],
                equippedWeapon: s.equippedWeapon === 'obsidian_blade' ? 'obsidian_blade' : 'cutlass',
              }));
              setPhase(outfitReturnPhase);
            }}
          />
        )}

        {/* PLAYABLE LEVELS (1, 2, 3, Cave, Canoe) */}
        {isPlayable(phase) && (
          <LevelPlayCanvas
            mode={phase}
            outfit={outfit}
            stats={stats}
            parrot={parrot}
            onUpdateStats={setStats}
            onParrotMeet={() => setParrot((p) => ({ ...p, met: true }))}
            onOpenParrotTrainer={() => setShowParrotModal(true)}
            onGameOver={handleGameOver}
            onLevelComplete={() => {
              if (phase === 'LEVEL_1') setPhase('CUTSCENE_L1_END');
              else if (phase === 'LEVEL_2') setPhase('CUTSCENE_L2_END');
              else if (phase === 'LEVEL_3') setPhase('LEVEL_3_CAVE');
              else if (phase === 'LEVEL_3_CAVE') setPhase('LEVEL_3_MERCHANT');
              else if (phase === 'LEVEL_3_CANOE') setPhase('CUTSCENE_BOARD_SHIP');
            }}
          />
        )}

        {/* CHAPTER 5: 3-DECK PIRATE GALLEON */}
        {phase === 'LEVEL_5_SHIP' && (
          <ShipLevelCanvas
            outfit={outfit}
            stats={stats}
            parrot={parrot}
            onUpdateStats={setStats}
            onOpenParrotTrainer={() => setShowParrotModal(true)}
            onGameOver={handleGameOver}
            onVictory={(count) => {
              setPiratesDefeated(count);
              setPhase('CUTSCENE_SHIP_VICTORY');
            }}
          />
        )}

        {/* CHAPTER 6: ABYSSAL KRAKEN BATTLE */}
        {phase === 'LEVEL_6_KRAKEN' && (
          <KrakenBattleCanvas
            outfit={outfit}
            stats={stats}
            parrot={parrot}
            savedCheckpoint={krakenCheckpoint}
            onCheckpointReached={setKrakenCheckpoint}
            onUpdateStats={setStats}
            onOpenParrotTrainer={() => setShowParrotModal(true)}
            onGameOver={handleGameOver}
            onVictory={() => setPhase('CUTSCENE_KINGDOM_FINALE')}
          />
        )}

        {/* MERCHANT SIMULATION & ANOMALY BOSS */}
        {phase === 'LEVEL_3_MERCHANT' && (
          <MerchantAnomalyMinigame
            outfit={outfit}
            onEscapeSuccess={() => setPhase('CUTSCENE_BEACH')}
            onFail={handleGameOver}
          />
        )}

        {/* GAME OVER SCREEN */}
        {phase === 'GAME_OVER' && (
          <div className="max-w-lg mx-auto mt-10 bg-[#121A17] border border-[#4A2525] rounded-xl p-8 text-center shadow-2xl">
            <p className="text-xs font-semibold text-[#EF4444]">Expedition Interrupted</p>
            <h2 className="mt-1 text-2xl font-bold text-[#F5EFE2]">You Fell Along the Trail</h2>
            <p className="mt-3 text-sm text-[#B8C4BC]">{gameOverReason}</p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                onClick={retryStage}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#D99B26] hover:bg-[#E7AD3B] text-[#14100A] text-sm font-bold cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Retry Stage</span>
              </button>
              <button
                onClick={() => setPhase('TITLE')}
                className="px-5 py-2.5 rounded-lg bg-[#1A2721] hover:bg-[#23352D] border border-[#2F443A] text-sm font-semibold text-[#E8DEC8] cursor-pointer"
              >
                Main Menu
              </button>
            </div>
          </div>
        )}

        {/* CHAPTER 5 CAPTAIN VICTORY CELEBRATION */}
        {phase === 'CAPTAIN_VICTORY' && (
          <div className="max-w-2xl mx-auto mt-8 bg-[#0E1520] border border-[#D99B26]/55 rounded-xl p-8 text-center shadow-2xl">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#D99B26]/20 border border-[#D99B26]/60 mb-3">
              <Crown className="w-7 h-7 text-[#FACC15]" />
            </div>
            <p className="text-xs font-semibold text-[#D99B26]">Chapter 5 Complete · Victory at Sea</p>
            <h2 className="mt-2 text-3xl font-bold text-[#F8F3E6]">Captain of the Pirate Galleon!</h2>
            <p className="mt-3 text-sm text-[#B8C4BC] leading-relaxed">
              From sneaking unseen through the iron brig and hunting down the trapdoor key in the cargo hold, to
              vanquishing Captain Blacktide on the main deck—you have reclaimed your Golden Treasure Chest and seized
              command of the entire vessel!
            </p>

            <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 bg-[#080C14] border border-[#263245] rounded-lg p-4">
              <div>
                <div className="text-xs text-[#9BB0A4]">Gold Collected</div>
                <div className="text-xl font-bold text-[#FACC15] font-mono-num">{stats.coins}</div>
              </div>
              <div>
                <div className="text-xs text-[#9BB0A4]">Pirates Defeated</div>
                <div className="text-xl font-bold text-[#EF4444] font-mono-num">{piratesDefeated}</div>
              </div>
              <div>
                <div className="text-xs text-[#9BB0A4]">Secret Relics</div>
                <div className="text-xl font-bold text-[#38BDF8] font-mono-num">{stats.secretRelics}</div>
              </div>
              <div>
                <div className="text-xs text-[#9BB0A4]">Parrot Phrases</div>
                <div className="text-xl font-bold text-[#10B981] font-mono-num">{parrot.phrases.length}</div>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={() => {
                  setKrakenCheckpoint(0);
                  setPhase('CUTSCENE_KRAKEN_APPROACH');
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#D99B26] hover:bg-[#E7AD3B] text-[#14100A] text-sm font-bold cursor-pointer"
              >
                <Anchor className="w-4 h-4" />
                <span>Sail to the Kingdom (Chapter 6)</span>
              </button>
              <button
                onClick={() => jumpToChapter(5)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1A2436] hover:bg-[#24324A] border border-[#32425D] text-sm font-semibold text-[#E8DEC8] cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Replay Chapter 5</span>
              </button>
              <button
                onClick={() => setPhase('TITLE')}
                className="px-5 py-2.5 rounded-lg bg-[#16231D] hover:bg-[#20332A] border border-[#2F443A] text-sm font-semibold text-[#E8DEC8] cursor-pointer"
              >
                Chapter Select
              </button>
            </div>
          </div>
        )}

        {/* CHAPTER 6 ROYAL FINALE */}
        {phase === 'ROYAL_FINALE' && (
          <div className="max-w-2xl mx-auto mt-8 bg-[#121622] border border-[#FACC15]/55 rounded-xl p-8 text-center shadow-2xl">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[#FACC15]/15 border border-[#FACC15]/60 mb-3">
              <Crown className="w-8 h-8 text-[#FACC15]" />
            </div>
            <p className="text-xs font-semibold text-[#FACC15]">Expedition Complete · Grand Finale</p>
            <h2 className="mt-2 text-3xl font-bold text-[#F8F3E6]">
              Long Live the {outfit.gender === 'female' ? 'Queen' : 'King'}!
            </h2>
            <p className="mt-3 text-sm text-[#B8C4BC] leading-relaxed">
              Before the cheering harbor crowd, you conquered the Abyssal Kraken and accepted the Golden Crown. Seated
              on the throne, you opened the chest at last—and its blinding empty glow revealed that the true treasure
              was the legend forged along the way.
            </p>

            <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 bg-[#090D16] border border-[#273146] rounded-lg p-4">
              <div>
                <div className="text-xs text-[#9BB0A4]">Gold Treasury</div>
                <div className="text-xl font-bold text-[#FACC15] font-mono-num">{stats.coins}</div>
              </div>
              <div>
                <div className="text-xs text-[#9BB0A4]">Pirates Defeated</div>
                <div className="text-xl font-bold text-[#EF4444] font-mono-num">{piratesDefeated}</div>
              </div>
              <div>
                <div className="text-xs text-[#9BB0A4]">Secret Relics</div>
                <div className="text-xl font-bold text-[#38BDF8] font-mono-num">{stats.secretRelics}</div>
              </div>
              <div>
                <div className="text-xs text-[#9BB0A4]">Royal Tool</div>
                <div className="text-sm font-bold text-[#67E8F9] capitalize pt-1">
                  {stats.equippedWeapon.replace('_', ' ')}
                </div>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={() => jumpToChapter(6)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#D99B26] hover:bg-[#E7AD3B] text-[#14100A] text-sm font-bold cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Replay Chapter 6</span>
              </button>
              <button
                onClick={startNewCampaign}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1A2436] hover:bg-[#24324A] border border-[#32425D] text-sm font-semibold text-[#E8DEC8] cursor-pointer"
              >
                <Compass className="w-4 h-4 text-[#38BDF8]" />
                <span>New Campaign</span>
              </button>
              <button
                onClick={() => setPhase('TITLE')}
                className="px-5 py-2.5 rounded-lg bg-[#16231D] hover:bg-[#20332A] border border-[#2F443A] text-sm font-semibold text-[#E8DEC8] cursor-pointer"
              >
                Chapter Select
              </button>
            </div>
          </div>
        )}

        {/* CHAPTER 4 COMPLETE CLIFFHANGER */}
        {phase === 'CHAPTER_COMPLETE' && (
          <div className="max-w-2xl mx-auto mt-8 bg-[#111C18] border border-[#D99B26]/40 rounded-xl p-8 text-center shadow-2xl">
            <p className="text-xs font-semibold text-[#D99B26]">Chapter 4 Complete</p>
            <h2 className="mt-2 text-3xl font-bold text-[#F8F3E6]">Into the Pirate Horizon!</h2>
            <p className="mt-3 text-sm text-[#B8C4BC] leading-relaxed">
              Your canoe slices through the rolling swells right toward the Pirate Captain’s galleon!
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={() => setPhase('CUTSCENE_BOARD_SHIP')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#D99B26] hover:bg-[#E7AD3B] text-[#14100A] text-sm font-bold cursor-pointer"
              >
                <Anchor className="w-4 h-4" />
                <span>Board the Galleon (Chapter 5)</span>
              </button>
              <button
                onClick={() => setPhase('TITLE')}
                className="px-5 py-2.5 rounded-lg bg-[#1A2721] hover:bg-[#23352D] border border-[#2F443A] text-sm font-semibold text-[#E8DEC8] cursor-pointer"
              >
                Chapter Select
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Parrot Dialogue Trainer Modal */}
      {showParrotModal && (
        <ParrotTrainerModal
          parrot={parrot}
          onTeachPhrase={(phrase) =>
            setParrot((prev) => ({
              ...prev,
              phrases: prev.phrases.includes(phrase) ? prev.phrases : [...prev.phrases, phrase],
            }))
          }
          onTriggerSpeak={(phrase) =>
            setParrot((prev) => ({
              ...prev,
              lastSpokenText: phrase,
              lastSpokenId: prev.lastSpokenId + 1,
            }))
          }
          onClose={() => setShowParrotModal(false)}
        />
      )}
    </div>
  );
}
