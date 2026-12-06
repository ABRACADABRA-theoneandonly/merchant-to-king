import React, { useEffect, useRef, useState } from 'react';
import { drawCaveCreature, drawHero } from '../engine/characterRenderer';
import { OutfitConfig } from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import { AlertTriangle, CheckCircle2, Sparkles, Sword } from 'lucide-react';

interface Ingredient {
  id: string;
  label: string;
  color: string;
}

const INGREDIENTS: Ingredient[] = [
  { id: 'saffron', label: 'Crimson Saffron', color: '#DC2626' },
  { id: 'compass', label: 'Brass Compass', color: '#D97706' },
  { id: 'elixir', label: 'Moonlight Elixir', color: '#06B6D4' },
  { id: 'silk', label: 'Woven Silk Scroll', color: '#A855F7' },
  { id: 'jade', label: 'Carved Jade Idol', color: '#10B981' },
];

interface CustomerOrder {
  name: string;
  title: string;
  recipe: string[];
  dialogue: string;
  isAnomaly: boolean;
}

const ORDERS: CustomerOrder[] = [
  {
    name: 'Traveler Veyra',
    title: 'Caravan Navigator',
    recipe: ['compass', 'silk'],
    dialogue: 'Please, merchant—prepare a Brass Compass wrapped in a Woven Silk Scroll before nightfall.',
    isAnomaly: false,
  },
  {
    name: 'Apothecary Ren',
    title: 'Jungle Herbalist',
    recipe: ['saffron', 'elixir', 'jade'],
    dialogue: 'I need Crimson Saffron, Moonlight Elixir, and a Carved Jade Idol to ward off the forest fever.',
    isAnomaly: false,
  },
  {
    name: 'Patron Zero',
    title: 'Familiar Face...?',
    recipe: ['compass', 'jade', 'elixir'],
    dialogue: 'Sell me your memories, merchant... A Brass Compass, Carved Jade Idol, and ERR//0x99_ELIXIR...',
    isAnomaly: true,
  },
];

interface MerchantAnomalyMinigameProps {
  outfit: OutfitConfig;
  onEscapeSuccess: () => void;
  onFail: (reason: string) => void;
}

export const MerchantAnomalyMinigame: React.FC<MerchantAnomalyMinigameProps> = ({
  outfit,
  onEscapeSuccess,
  onFail,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [orderIdx, setOrderIdx] = useState(0);
  const [tray, setTray] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<string>('Assemble the requested goods on your counter.');
  const [glitchDetected, setGlitchDetected] = useState(false);
  const [bladeGrabbed, setBladeGrabbed] = useState(false);
  const [txProgress, setTxProgress] = useState(0); // 0..100
  const [stabbed, setStabbed] = useState(false);
  const [anomalyIntensity, setAnomalyIntensity] = useState(0);

  const currentOrder = ORDERS[orderIdx];
  const stabAnimRef = useRef(0);

  // Transaction timer & anomaly emergence
  useEffect(() => {
    if (stabbed) return;
    const interval = setInterval(() => {
      setTxProgress((prev) => {
        const speed = currentOrder.isAnomaly ? 0.52 : 0.3;
        const next = prev + speed;
        if (currentOrder.isAnomaly && next > 22) {
          setAnomalyIntensity(Math.min(1, (next - 22) / 35));
          if (Math.random() < 0.14) soundEngine.playGlitch();
        }
        if (next >= 100) {
          clearInterval(interval);
          if (currentOrder.isAnomaly) {
            onFail('The Anomaly finalized the transaction and consumed your memories!');
          } else {
            onFail('Customer grew impatient inside the Creature’s memory trial.');
          }
          return 100;
        }
        return next;
      });
    }, 60);
    return () => clearInterval(interval);
  }, [orderIdx, currentOrder.isAnomaly, stabbed, onFail]);

  // Canvas scene rendering with zoom-in during anomaly & fatal heart stab
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const loop = (now: number) => {
      const t = (now - start) / 1000;
      if (stabbed) {
        stabAnimRef.current = Math.min(1, stabAnimRef.current + 0.045);
      }
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.clearRect(0, 0, w, h);

          // Cavern illusion backdrop
          const bg = ctx.createLinearGradient(0, 0, 0, h);
          bg.addColorStop(0, anomalyIntensity > 0.25 ? '#1B0B14' : '#141B29');
          bg.addColorStop(1, '#090C12');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, w, h);

          ctx.save();
          // Dramatic camera zoom in when blade grabbed or stabbing heart
          const zoom = stabbed ? 1.55 : bladeGrabbed ? 1.32 : 1.0 + anomalyIntensity * 0.12;
          ctx.translate(w / 2, h / 2);
          ctx.scale(zoom, zoom);
          ctx.translate(-w / 2 - (bladeGrabbed ? 40 : 0), -h / 2 + (bladeGrabbed ? 15 : 0));

          // Massive Creature looming in background shadow
          drawCaveCreature(ctx, w * 0.55, 250, t, 1.3, anomalyIntensity > 0.2);

          // Wooden Merchant Stall Counter
          ctx.fillStyle = '#4A2B18';
          ctx.fillRect(100, 235, 600, 120);
          ctx.fillStyle = '#6B3E22';
          ctx.fillRect(90, 224, 620, 18);

          // Sharp Obsidian Dagger resting on right side of counter
          if (!bladeGrabbed) {
            ctx.save();
            ctx.translate(585, 221);
            ctx.rotate(0.25);
            ctx.fillStyle = '#A855F7';
            ctx.beginPath();
            ctx.moveTo(-22, 0);
            ctx.lineTo(14, -4);
            ctx.lineTo(14, 4);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#D99B26';
            ctx.fillRect(14, -6, 4, 12);
            ctx.fillStyle = '#3B281B';
            ctx.fillRect(18, -3, 14, 6);
            ctx.restore();
          }

          // Merchant Hero behind counter
          drawHero(ctx, {
            x: 255,
            y: 255,
            facing: 1,
            pose: stabbed ? 'stab' : 'idle',
            time: t,
            outfit,
            weapon: bladeGrabbed ? 'obsidian_blade' : 'none',
            attackProgress: stabAnimRef.current,
            scale: 1.15,
          });

          // Customer across counter (glitches violently if Anomaly)
          const custX = stabbed ? 430 + stabAnimRef.current * 28 : 445;
          const jitterX = anomalyIntensity > 0.15 ? (Math.random() - 0.5) * 14 * anomalyIntensity : 0;
          const jitterY = anomalyIntensity > 0.15 ? (Math.random() - 0.5) * 8 * anomalyIntensity : 0;

          ctx.save();
          ctx.translate(jitterX, jitterY);
          if (currentOrder.isAnomaly && anomalyIntensity > 0.35) {
            // Shifting between customer & Creature Heart
            drawCaveCreature(ctx, custX, 255, t, 0.88, true);
          } else {
            drawHero(ctx, {
              x: custX,
              y: 255,
              facing: -1,
              pose: 'idle',
              time: t,
              outfit: {
                gender: orderIdx % 2 === 1 ? 'female' : 'male',
                tunicStyle: 'explorer',
                tunicColor: orderIdx === 0 ? '#334155' : '#1E3A5F',
                cloakColor: '#0F172A',
                accentColor: '#EAB308',
                headgear: orderIdx === 0 ? 'hood' : 'none',
                skinTone: '#D6A378',
                hairColor: '#1E1B18',
              },
              scale: 1.1,
            });
          }
          ctx.restore();

          // Glitch scanline artifacts when anomaly erupts
          if (anomalyIntensity > 0.15 && !stabbed) {
            for (let g = 0; g < Math.floor(anomalyIntensity * 12); g++) {
              ctx.fillStyle = g % 2 === 0 ? 'rgba(239, 68, 68, 0.28)' : 'rgba(56, 189, 248, 0.24)';
              ctx.fillRect(Math.random() * w, Math.random() * h, 120 + Math.random() * 180, 4);
            }
          }

          ctx.restore();
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [anomalyIntensity, bladeGrabbed, currentOrder.isAnomaly, orderIdx, outfit, stabbed]);

  const addIngredient = (id: string) => {
    if (stabbed) return;
    soundEngine.playCoin(false);
    const nextTray = [...tray, id];
    setTray(nextTray);

    if (currentOrder.isAnomaly && nextTray.length >= 1) {
      setAnomalyIntensity((a) => Math.max(a, 0.65));
      soundEngine.playGlitch();
      setFeedback('Wait—technical glitch detected! The customer is the Anomaly! Identify the glitch and grab the sharp blade!');
      return;
    }

    // Check if normal order complete
    const needed = [...currentOrder.recipe].sort().join(',');
    const have = [...nextTray].sort().join(',');
    if (nextTray.length >= currentOrder.recipe.length) {
      if (needed === have) {
        soundEngine.playVictory();
        setFeedback(`Satisfied ${currentOrder.name}!`);
        setTimeout(() => {
          setTray([]);
          setTxProgress(0);
          setOrderIdx((i) => Math.min(ORDERS.length - 1, i + 1));
          setFeedback('Next patron approaching the counter...');
        }, 700);
      } else {
        soundEngine.playHurt();
        setTray([]);
        setFeedback('Wrong items! Check the exact order recipe.');
      }
    }
  };

  const handleIdentifyGlitch = () => {
    if (!currentOrder.isAnomaly || anomalyIntensity < 0.15) {
      soundEngine.playHurt();
      setFeedback('No glitch present on this patron—finish their order honestly.');
      return;
    }
    soundEngine.playSlash();
    setGlitchDetected(true);
    setBladeGrabbed(true);
    setFeedback('Blade drawn! Click directly on the Anomaly’s exposed glowing heart to shatter the simulation!');
  };

  const handleStabHeart = () => {
    if (!bladeGrabbed || stabbed) return;
    setStabbed(true);
    soundEngine.playSlash();
    soundEngine.playRoar();
    setFeedback('Direct strike into the Anomaly’s heart! The simulation collapses!');
    setTimeout(() => {
      onEscapeSuccess();
    }, 1500);
  };

  return (
    <div className="w-full max-w-[1040px] mx-auto bg-[#0D131A] border border-[#2C3648] rounded-xl p-5 sm:p-6 shadow-2xl">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#202A3A]">
        <div>
          <p className="text-xs font-medium text-[#38BDF8]">Shadow Cave Memory Trial · Former Merchant Life</p>
          <h2 className="text-xl sm:text-2xl font-bold text-[#F5EFE2]">
            Patron {orderIdx + 1} of {ORDERS.length}: {currentOrder.name}
          </h2>
        </div>
        <div className="w-56">
          <div className="flex justify-between text-xs text-[#94A3B8] mb-1">
            <span>Transaction Timer</span>
            <span className="font-mono-num">{Math.round(txProgress)}%</span>
          </div>
          <div className="h-2.5 bg-[#1E293B] rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-100 ${
                currentOrder.isAnomaly ? 'bg-[#EF4444]' : 'bg-[#D99B26]'
              }`}
              style={{ width: `${txProgress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Live Merchant Simulation Canvas */}
      <div className={`relative mt-4 rounded-lg overflow-hidden border border-[#293548] ${anomalyIntensity > 0.5 && !stabbed ? 'glitch-jitter' : ''}`}>
        <canvas ref={canvasRef} width={800} height={340} className="w-full h-auto block" />

        {/* Heart Target Overlay when Glitch is Identified & Blade Drawn */}
        {bladeGrabbed && !stabbed && (
          <button
            onClick={handleStabHeart}
            className="absolute left-[54%] top-[44%] -translate-x-1/2 -translate-y-1/2 w-20 h-20 rounded-full border-2 border-[#EF4444] bg-[#EF4444]/25 hover:bg-[#EF4444]/45 flex flex-col items-center justify-center text-white shadow-[0_0_25px_rgba(239,68,68,0.8)] animate-pulse cursor-pointer"
          >
            <Sword className="w-6 h-6" />
            <span className="text-[11px] font-bold">STAB HEART</span>
          </button>
        )}

        {/* Anomaly Alert Banner */}
        {currentOrder.isAnomaly && anomalyIntensity > 0.22 && !bladeGrabbed && (
          <div className="absolute top-3 right-3">
            <button
              onClick={handleIdentifyGlitch}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#DC2626] hover:bg-[#EF4444] text-white text-xs font-bold shadow-lg cursor-pointer animate-bounce"
            >
              <AlertTriangle className="w-4 h-4" />
              <span>Spot Glitch &amp; Grab Sharp Blade!</span>
            </button>
          </div>
        )}
      </div>

      {/* Customer Dialogue & Status */}
      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-5 bg-[#121A24] border border-[#243042] rounded-lg p-4">
          <div className="text-xs font-semibold text-[#E8B24B] mb-1">
            {currentOrder.name} · {currentOrder.title}
          </div>
          <p className="text-sm text-[#E2E8F0] italic">“{currentOrder.dialogue}”</p>
          <div className="mt-3 pt-3 border-t border-[#202A38]">
            <div className="text-xs text-[#94A3B8] mb-1.5">Requested Goods:</div>
            <div className="flex flex-wrap gap-1.5">
              {currentOrder.recipe.map((rId, idx) => {
                const item = INGREDIENTS.find((i) => i.id === rId)!;
                const filled = tray.filter((x) => x === rId).length > 0;
                return (
                  <span
                    key={`${rId}-${idx}`}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium ${
                      filled ? 'bg-[#10B981]/20 text-[#6EE7B7]' : 'bg-[#1E293B] text-[#CBD5E1]'
                    }`}
                  >
                    {filled && <CheckCircle2 className="w-3 h-3" />}
                    {item.label}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        {/* Counter Assembly Shelf */}
        <div className="lg:col-span-7 bg-[#121A24] border border-[#243042] rounded-lg p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-[#CBD5E1]">Prepare Product on Counter</span>
              <span className="text-xs text-[#38BDF8] flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                {feedback}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {INGREDIENTS.map((ing) => (
                <button
                  key={ing.id}
                  disabled={bladeGrabbed || stabbed}
                  onClick={() => addIngredient(ing.id)}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-[#1A2535] hover:bg-[#233247] disabled:opacity-45 border border-[#2E3D54] text-xs font-medium text-[#F1F5F9] transition-colors cursor-pointer text-left"
                >
                  <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: ing.color }} />
                  <span className="truncate">{ing.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between pt-3 border-t border-[#202A38]">
            <span className="text-xs text-[#94A3B8]">
              Tray: {tray.length > 0 ? tray.map((id) => INGREDIENTS.find((i) => i.id === id)?.label).join(' · ') : 'Empty'}
            </span>
            {!bladeGrabbed && !stabbed && (
              <button
                onClick={handleIdentifyGlitch}
                className="px-3 py-1.5 rounded-md bg-[#2A171C] hover:bg-[#451E27] border border-[#7F1D1D] text-xs font-semibold text-[#FCA5A5] cursor-pointer whitespace-nowrap"
              >
                Report Glitch
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
