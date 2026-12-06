import React, { useEffect, useRef, useState } from 'react';
import { drawHero, drawHeroFacePortrait } from '../engine/characterRenderer';
import {
  CharacterGender,
  HairStyle,
  HeadgearType,
  OutfitConfig,
  TunicStyle,
} from '../types/game';
import { Anchor, Check, Palette, Scissors, Sparkles, User } from 'lucide-react';

interface OutfitCustomizerProps {
  outfit: OutfitConfig;
  onChange: (next: OutfitConfig) => void;
  onConfirm: () => void;
  confirmLabel?: string;
  theme?: 'forest' | 'pirate';
}

type CustomizerTab = 'presets' | 'hair' | 'colors';
type PreviewPose = 'walk' | 'idle' | 'attack';

const GENDERS: { id: CharacterGender; label: string }[] = [
  { id: 'male', label: 'Male Adventurer' },
  { id: 'female', label: 'Female Adventurer' },
];

const HAIR_STYLES: { id: HairStyle; label: string }[] = [
  { id: 'sleek_parted', label: 'Sleek Parted' },
  { id: 'shaggy_wolf', label: 'Shaggy Wolf' },
  { id: 'wavy_mullet', label: 'Wavy Mullet' },
  { id: 'curly_puff', label: 'Curly Puff' },
  { id: 'side_braid', label: 'Side Braid' },
  { id: 'two_tone_bob', label: 'Two-Tone Bob' },
];

const ADVENTURE_TUNIC_STYLES: { id: TunicStyle; label: string }[] = [
  { id: 'paladin_capelet', label: 'Royal Paladin' },
  { id: 'strapped_ranger', label: 'Strapped Ranger' },
  { id: 'assassin_cloak', label: 'Shadow Scout' },
  { id: 'floral_kimono', label: 'Floral Kimono' },
  { id: 'court_mage', label: 'Court Illusionist' },
  { id: 'obsidian_robe', label: 'Obsidian Haori' },
  { id: 'nomad_poncho', label: 'Nomad Poncho' },
  { id: 'teal_dancer', label: 'Mystic Dancer' },
  { id: 'shadow_mantle', label: 'Hooded Mantle' },
  { id: 'ranger', label: 'Forest Ranger' },
  { id: 'explorer', label: 'Trail Explorer' },
  { id: 'merchant', label: 'Merchant Vest' },
];

const PIRATE_TUNIC_STYLES: { id: TunicStyle; label: string }[] = [
  { id: 'captain_coat', label: 'Captain Coat' },
  { id: 'buccaneer', label: 'Deck Buccaneer' },
  { id: 'swashbuckler', label: 'Swashbuckler' },
  { id: 'quartermaster', label: 'Quartermaster' },
  { id: 'corsair', label: 'Shore Raider' },
  { id: 'paladin_capelet', label: 'Admiral Capelet' },
  { id: 'strapped_ranger', label: 'Corsair Harness' },
  { id: 'court_mage', label: 'Gilded Showman' },
  { id: 'obsidian_robe', label: 'Midnight Haori' },
  { id: 'teal_dancer', label: 'Sea Mystic' },
];

const ADVENTURE_HEADGEAR_OPTS: { id: HeadgearType; label: string }[] = [
  { id: 'none', label: 'No Headgear' },
  { id: 'hood', label: 'Shadow Hood' },
  { id: 'ribbon_tophat', label: 'Ribbon Tophat' },
  { id: 'feather_crest', label: 'Feather Crest' },
  { id: 'leaf_hairpin', label: 'Leaf Hairpin' },
  { id: 'hat', label: 'Traveler Hat' },
  { id: 'bandana', label: 'Cloth Bandana' },
];

const PIRATE_HEADGEAR_OPTS: { id: HeadgearType; label: string }[] = [
  { id: 'tricorn', label: 'Tricorn Hat' },
  { id: 'plumed_hat', label: 'Plumed Captain' },
  { id: 'eyepatch_bandana', label: 'Patch & Bandana' },
  { id: 'ribbon_tophat', label: 'Ribbon Tophat' },
  { id: 'feather_crest', label: 'Feather Crest' },
  { id: 'bandana', label: 'Corsair Scarf' },
  { id: 'hood', label: 'Shadow Hood' },
  { id: 'none', label: 'No Hat' },
];

const REFERENCE_PRESETS: { label: string; tag: string; config: Partial<OutfitConfig> }[] = [
  {
    label: 'Royal Paladin',
    tag: 'Royal Guard',
    config: {
      tunicStyle: 'paladin_capelet',
      tunicColor: '#F1F5F9',
      cloakColor: '#1E2D5A',
      accentColor: '#EAB308',
      headgear: 'none',
      hairStyle: 'wavy_mullet',
      hairColor: '#1E293B',
      hairHighlightColor: undefined,
    },
  },
  {
    label: 'Strapped Ranger',
    tag: 'Bounty Hunter',
    config: {
      tunicStyle: 'strapped_ranger',
      tunicColor: '#5B2C1E',
      cloakColor: '#3A1D13',
      accentColor: '#D6C3A5',
      headgear: 'none',
      hairStyle: 'shaggy_wolf',
      hairColor: '#4A2B18',
      hairHighlightColor: '#EAB308',
    },
  },
  {
    label: 'Shadow Scout',
    tag: 'Night Cloak',
    config: {
      tunicStyle: 'assassin_cloak',
      tunicColor: '#27272A',
      cloakColor: '#111827',
      accentColor: '#7C2D12',
      headgear: 'hood',
      hairStyle: 'shaggy_wolf',
      hairColor: '#111116',
      hairHighlightColor: '#DC2626',
    },
  },
  {
    label: 'Floral Kimono',
    tag: 'Silk Court',
    config: {
      tunicStyle: 'floral_kimono',
      tunicColor: '#F8FAFC',
      cloakColor: '#6B7280',
      accentColor: '#E07A68',
      headgear: 'leaf_hairpin',
      hairStyle: 'side_braid',
      hairColor: '#2B1E16',
      hairHighlightColor: '#F43F5E',
    },
  },
  {
    label: 'Court Illusionist',
    tag: 'Velvet Cape',
    config: {
      tunicStyle: 'court_mage',
      tunicColor: '#18181B',
      cloakColor: '#991B1B',
      accentColor: '#DC2626',
      headgear: 'ribbon_tophat',
      hairStyle: 'two_tone_bob',
      hairColor: '#111116',
      hairHighlightColor: '#DC2626',
    },
  },
  {
    label: 'Crescent Haori',
    tag: 'Obsidian Silk',
    config: {
      tunicStyle: 'obsidian_robe',
      tunicColor: '#18181B',
      cloakColor: '#7F1D1D',
      accentColor: '#CBD5E1',
      headgear: 'none',
      hairStyle: 'wavy_mullet',
      hairColor: '#0F172A',
      hairHighlightColor: '#DC2626',
    },
  },
  {
    label: 'Azure Nomad',
    tag: 'Drifter Poncho',
    config: {
      tunicStyle: 'nomad_poncho',
      tunicColor: '#F1F5F9',
      cloakColor: '#334155',
      accentColor: '#38BDF8',
      headgear: 'none',
      hairStyle: 'sleek_parted',
      hairColor: '#1E293B',
      hairHighlightColor: '#14B8A6',
    },
  },
  {
    label: 'Teal Mystic',
    tag: 'Feathered Cape',
    config: {
      tunicStyle: 'teal_dancer',
      tunicColor: '#0D9488',
      cloakColor: '#134E4A',
      accentColor: '#2DD4BF',
      headgear: 'feather_crest',
      hairStyle: 'curly_puff',
      hairColor: '#4A2B18',
      hairHighlightColor: '#14B8A6',
    },
  },
  {
    label: 'Crimson Drifter',
    tag: 'Canyon Cloak',
    config: {
      tunicStyle: 'nomad_poncho',
      tunicColor: '#D6C3A5',
      cloakColor: '#7F1D1D',
      accentColor: '#DC2626',
      headgear: 'feather_crest',
      hairStyle: 'shaggy_wolf',
      hairColor: '#1C1917',
      hairHighlightColor: '#F43F5E',
    },
  },
  {
    label: 'Shadow Mantle',
    tag: 'Slit Tunic',
    config: {
      tunicStyle: 'shadow_mantle',
      tunicColor: '#F8FAFC',
      cloakColor: '#18181B',
      accentColor: '#DC2626',
      headgear: 'hood',
      hairStyle: 'two_tone_bob',
      hairColor: '#111116',
      hairHighlightColor: '#A855F7',
    },
  },
];

const PIRATE_PRESETS: { label: string; tag: string; config: Partial<OutfitConfig> }[] = [
  {
    label: 'Crimson Captain',
    tag: 'Flagship',
    config: {
      tunicStyle: 'captain_coat',
      tunicColor: '#7F1D1D',
      cloakColor: '#18181B',
      accentColor: '#EAB308',
      headgear: 'plumed_hat',
      hairStyle: 'wavy_mullet',
      hairHighlightColor: '#DC2626',
    },
  },
  {
    label: 'Abyssal Corsair',
    tag: 'Deep Sea',
    config: {
      tunicStyle: 'buccaneer',
      tunicColor: '#1E3A5F',
      cloakColor: '#0F172A',
      accentColor: '#DC2626',
      headgear: 'eyepatch_bandana',
      hairStyle: 'shaggy_wolf',
    },
  },
  {
    label: 'Gilded Admiral',
    tag: 'Capelet',
    config: {
      tunicStyle: 'paladin_capelet',
      tunicColor: '#F1F5F9',
      cloakColor: '#1E2D5A',
      accentColor: '#EAB308',
      headgear: 'tricorn',
      hairStyle: 'wavy_mullet',
    },
  },
  {
    label: 'Court Corsair',
    tag: 'Velvet Trim',
    config: {
      tunicStyle: 'court_mage',
      tunicColor: '#18181B',
      cloakColor: '#7F1D1D',
      accentColor: '#EAB308',
      headgear: 'ribbon_tophat',
      hairStyle: 'two_tone_bob',
      hairHighlightColor: '#DC2626',
    },
  },
  {
    label: 'Teal Sea Mystic',
    tag: 'Tempest',
    config: {
      tunicStyle: 'teal_dancer',
      tunicColor: '#0D9488',
      cloakColor: '#134E4A',
      accentColor: '#2DD4BF',
      headgear: 'feather_crest',
      hairStyle: 'side_braid',
      hairHighlightColor: '#14B8A6',
    },
  },
  {
    label: 'Iron Quartermaster',
    tag: 'Deck Guard',
    config: {
      tunicStyle: 'quartermaster',
      tunicColor: '#27272A',
      cloakColor: '#1C1917',
      accentColor: '#14B8A6',
      headgear: 'bandana',
      hairStyle: 'curly_puff',
    },
  },
];

const ADVENTURE_TUNIC_COLORS = [
  '#F8FAFC',
  '#1E2D5A',
  '#5B2C1E',
  '#18181B',
  '#364A3B',
  '#7F1D1D',
  '#0D9488',
  '#3B2F4A',
];
const PIRATE_TUNIC_COLORS = ['#7F1D1D', '#1E3A5F', '#27272A', '#14532D', '#3B2F4A', '#F1F5F9', '#0D9488'];
const CLOAK_COLORS = ['#111827', '#1E2D5A', '#7F1D1D', '#134E4A', '#3A1D13', '#6B7280', '#1E1B2E'];
const ACCENT_COLORS = ['#EAB308', '#DC2626', '#E07A68', '#14B8A6', '#38BDF8', '#A855F7', '#F8FAFC'];
const SKIN_TONES = ['#F2C6A0', '#E8BFA0', '#D6A378', '#A97149', '#6E4226'];
const HAIR_COLORS = ['#111116', '#2B1E16', '#5A3218', '#8A5E3B', '#1E293B', '#7C5E8A', '#B45309'];
const HIGHLIGHT_DYES: { label: string; color: string | undefined }[] = [
  { label: 'Natural', color: undefined },
  { label: 'Crimson', color: '#DC2626' },
  { label: 'Rose', color: '#F43F5E' },
  { label: 'Violet', color: '#A855F7' },
  { label: 'Teal', color: '#14B8A6' },
  { label: 'Gold', color: '#EAB308' },
  { label: 'Silver', color: '#E2E8F0' },
];

export const OutfitCustomizer: React.FC<OutfitCustomizerProps> = ({
  outfit,
  onChange,
  onConfirm,
  confirmLabel = 'Enter the Dark Forest',
  theme = 'forest',
}) => {
  const previewRef = useRef<HTMLCanvasElement | null>(null);
  const [tab, setTab] = useState<CustomizerTab>('presets');
  const [pose, setPose] = useState<PreviewPose>('walk');
  const isPirate = theme === 'pirate';

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const loop = (now: number) => {
      const t = (now - start) / 1000;
      const canvas = previewRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.clearRect(0, 0, w, h);

          const bg = ctx.createRadialGradient(w / 2, h * 0.44, 24, w / 2, h * 0.5, 225);
          if (isPirate) {
            bg.addColorStop(0, '#3B2514');
            bg.addColorStop(0.6, '#141B29');
            bg.addColorStop(1, '#060911');
          } else {
            bg.addColorStop(0, '#1D3E34');
            bg.addColorStop(0.65, '#0F1B17');
            bg.addColorStop(1, '#070D0B');
          }
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, w, h);

          if (isPirate) {
            ctx.strokeStyle = 'rgba(217, 155, 38, 0.08)';
            ctx.lineWidth = 1.5;
            for (let py = 45; py < h; py += 42) {
              ctx.beginPath();
              ctx.moveTo(0, py);
              ctx.lineTo(w, py);
              ctx.stroke();
            }
          }

          ctx.fillStyle = isPirate ? '#2B1B10' : '#18241E';
          ctx.beginPath();
          ctx.ellipse(w / 2, h * 0.79, 98, 17, 0, 0, Math.PI * 2);
          ctx.fill();

          drawHero(ctx, {
            x: w / 2,
            y: h * 0.77,
            facing: 1,
            pose,
            time: t,
            outfit,
            weapon: isPirate ? 'cutlass' : pose === 'attack' ? 'obsidian_blade' : 'dagger',
            scale: 2.35,
          });

          drawHeroFacePortrait(ctx, 56, 56, 42, outfit, t, isPirate ? 'determined' : 'normal');
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [outfit, isPirate, pose]);

  const presets = isPirate ? PIRATE_PRESETS : REFERENCE_PRESETS;
  const tunicOpts = isPirate ? PIRATE_TUNIC_STYLES : ADVENTURE_TUNIC_STYLES;
  const headgearOpts = isPirate ? PIRATE_HEADGEAR_OPTS : ADVENTURE_HEADGEAR_OPTS;
  const tunicColors = isPirate ? PIRATE_TUNIC_COLORS : ADVENTURE_TUNIC_COLORS;
  const currentHairStyle = outfit.hairStyle ?? (outfit.gender === 'female' ? 'sleek_parted' : 'shaggy_wolf');

  return (
    <div
      className={`w-full max-w-[1080px] mx-auto rounded-xl p-6 sm:p-8 shadow-2xl border ${
        isPirate ? 'bg-[#0F1520] border-[#3B2E22]' : 'bg-[#111A16] border-[#2C3D34]'
      }`}
    >
      <div
        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b ${
          isPirate ? 'border-[#2B2520]' : 'border-[#25332C]'
        }`}
      >
        <div>
          <p className="text-xs font-medium text-[#D99B26]">
            {isPirate ? 'Chapter 5 · Pirate Disguise & Wardrobe' : 'Appearance, Hair & Fantasy Wardrobe'}
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#F5EFE2]">
            {isPirate ? 'Choose Your Pirate Attire' : 'Customize Your Adventurer'}
          </h2>
        </div>
        <button
          onClick={onConfirm}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#D99B26] hover:bg-[#E7AD3B] text-[#14100A] text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>{confirmLabel}</span>
          <Check className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 pt-6 items-stretch">
        {/* Live Animated Preview + Pose Selector */}
        <div
          className={`lg:col-span-5 flex flex-col items-center justify-between rounded-xl p-4 border ${
            isPirate ? 'bg-[#080B12] border-[#2B2520]' : 'bg-[#09110E] border-[#25332C]'
          }`}
        >
          <canvas ref={previewRef} width={350} height={370} className="w-full max-w-[350px] h-auto rounded-lg" />

          <div className="w-full flex items-center justify-between gap-2 mt-3 pt-3 border-t border-white/10">
            <span className="text-xs text-[#A3B1A8]">Preview Pose</span>
            <div className="flex items-center gap-1.5">
              {(['walk', 'idle', 'attack'] as PreviewPose[]).map((p) => (
                <button
                  key={p}
                  onClick={() => setPose(p)}
                  className={`px-2.5 py-1 rounded text-xs font-semibold capitalize border transition-colors cursor-pointer ${
                    pose === p
                      ? 'bg-[#D99B26]/20 border-[#D99B26] text-[#F8E7B8]'
                      : 'bg-[#141E1A] border-[#2A3B33] text-[#9BB0A4] hover:text-[#F5EFE2]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Tabbed Customization Controls */}
        <div className="lg:col-span-7 flex flex-col space-y-5">
          {/* Character Body + Tab Switcher */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="grid grid-cols-2 gap-2">
              {GENDERS.map((g) => (
                <button
                  key={g.id}
                  onClick={() => onChange({ ...outfit, gender: g.id })}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    outfit.gender === g.id
                      ? 'bg-[#D99B26]/20 border-[#D99B26] text-[#F8E7B8]'
                      : 'bg-[#17231E] border-[#2C3D34] text-[#B8C4BC] hover:border-[#496355]'
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  <span>{g.label}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 bg-[#0A110E] p-1 rounded-lg border border-[#25332C]">
              <button
                onClick={() => setTab('presets')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  tab === 'presets'
                    ? 'bg-[#D99B26] text-[#14100A]'
                    : 'text-[#B8C4BC] hover:text-[#F5EFE2]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Outfits</span>
              </button>
              <button
                onClick={() => setTab('hair')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  tab === 'hair'
                    ? 'bg-[#D99B26] text-[#14100A]'
                    : 'text-[#B8C4BC] hover:text-[#F5EFE2]'
                }`}
              >
                <Scissors className="w-3.5 h-3.5" />
                <span>Hair &amp; Hats</span>
              </button>
              <button
                onClick={() => setTab('colors')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  tab === 'colors'
                    ? 'bg-[#D99B26] text-[#14100A]'
                    : 'text-[#B8C4BC] hover:text-[#F5EFE2]'
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Colors</span>
              </button>
            </div>
          </div>

          {tab === 'presets' && (
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-semibold text-[#E8B24B] mb-2">
                  {isPirate ? 'Pirate & Corsair Presets' : 'Curated Fantasy Outfit Looks'}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                  {presets.map((preset) => (
                    <button
                      key={preset.label}
                      onClick={() => onChange({ ...outfit, ...preset.config })}
                      className={`flex flex-col items-start px-2.5 py-2 rounded-lg text-left border transition-colors cursor-pointer ${
                        outfit.tunicStyle === preset.config.tunicStyle &&
                        outfit.cloakColor === preset.config.cloakColor
                          ? 'bg-[#D99B26]/20 border-[#D99B26] text-[#F8E7B8]'
                          : 'bg-[#17231E] border-[#2C3D34] text-[#F5EFE2] hover:border-[#496355]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold leading-tight">
                        {isPirate && <Anchor className="w-3 h-3 text-[#D99B26] shrink-0" />}
                        <span>{preset.label}</span>
                      </span>
                      <span className="text-[10px] text-[#9BB0A4] mt-0.5">{preset.tag}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#C8D3CC] mb-2">
                  {isPirate ? 'Pirate Coat & Armor Silhouette' : 'Outfit Silhouette (Mix & Match)'}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                  {tunicOpts.map((st) => (
                    <button
                      key={st.id}
                      onClick={() => onChange({ ...outfit, tunicStyle: st.id })}
                      className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        outfit.tunicStyle === st.id
                          ? 'bg-[#D99B26]/20 border-[#D99B26] text-[#F8E7B8]'
                          : 'bg-[#17231E] border-[#2C3D34] text-[#B8C4BC] hover:border-[#496355]'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'hair' && (
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-semibold text-[#C8D3CC] mb-2">Hairstyle</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {HAIR_STYLES.map((hs) => (
                    <button
                      key={hs.id}
                      onClick={() => onChange({ ...outfit, hairStyle: hs.id })}
                      className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        currentHairStyle === hs.id
                          ? 'bg-[#D99B26]/20 border-[#D99B26] text-[#F8E7B8]'
                          : 'bg-[#17231E] border-[#2C3D34] text-[#B8C4BC] hover:border-[#496355]'
                      }`}
                    >
                      {hs.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <SwatchRow
                  label="Base Hair Color"
                  colors={HAIR_COLORS}
                  selected={outfit.hairColor}
                  onSelect={(c) => onChange({ ...outfit, hairColor: c })}
                />
                <div>
                  <span className="block text-xs font-semibold text-[#C8D3CC] mb-2">
                    Two-Tone / Under-Dye Highlight
                  </span>
                  <div className="flex items-center gap-2 flex-wrap">
                    {HIGHLIGHT_DYES.map((dye) => {
                      const active = (outfit.hairHighlightColor ?? undefined) === dye.color;
                      return (
                        <button
                          key={dye.label}
                          onClick={() => onChange({ ...outfit, hairHighlightColor: dye.color })}
                          title={dye.label}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                            active
                              ? 'bg-[#D99B26]/20 border-[#D99B26] text-[#F8E7B8]'
                              : 'bg-[#17231E] border-[#2C3D34] text-[#B8C4BC] hover:border-[#496355]'
                          }`}
                        >
                          {dye.color && (
                            <span
                              className="w-3 h-3 rounded-full border border-white/30 inline-block"
                              style={{ backgroundColor: dye.color }}
                            />
                          )}
                          <span>{dye.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#C8D3CC] mb-2">
                  {isPirate ? 'Pirate Headgear & Hairpins' : 'Headgear & Hair Accessories'}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {headgearOpts.map((hg) => (
                    <button
                      key={hg.id}
                      onClick={() => onChange({ ...outfit, headgear: hg.id })}
                      className={`px-2.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        outfit.headgear === hg.id
                          ? 'bg-[#D99B26]/20 border-[#D99B26] text-[#F8E7B8]'
                          : 'bg-[#17231E] border-[#2C3D34] text-[#B8C4BC] hover:border-[#496355]'
                      }`}
                    >
                      {hg.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'colors' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1">
              <SwatchRow
                label={isPirate ? 'Coat / Tunic Fabric' : 'Primary Tunic & Robe'}
                colors={tunicColors}
                selected={outfit.tunicColor}
                onSelect={(c) => onChange({ ...outfit, tunicColor: c })}
              />
              <SwatchRow
                label={isPirate ? 'Cape & Lapel Trim' : 'Cloak, Poncho & Cape'}
                colors={CLOAK_COLORS}
                selected={outfit.cloakColor}
                onSelect={(c) => onChange({ ...outfit, cloakColor: c })}
              />
              <SwatchRow
                label={isPirate ? 'Sash, Plume & Gems' : 'Ribbon, Gems & Trim'}
                colors={ACCENT_COLORS}
                selected={outfit.accentColor}
                onSelect={(c) => onChange({ ...outfit, accentColor: c })}
              />
              <SwatchRow
                label="Skin Tone"
                colors={SKIN_TONES}
                selected={outfit.skinTone}
                onSelect={(c) => onChange({ ...outfit, skinTone: c })}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

function SwatchRow({
  label,
  colors,
  selected,
  onSelect,
}: {
  label: string;
  colors: string[];
  selected: string;
  onSelect: (c: string) => void;
}) {
  return (
    <div>
      <span className="block text-xs font-semibold text-[#C8D3CC] mb-2">{label}</span>
      <div className="flex items-center gap-2.5 flex-wrap">
        {colors.map((c) => (
          <button
            key={c}
            onClick={() => onSelect(c)}
            aria-label={`Select color ${c}`}
            style={{ backgroundColor: c }}
            className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
              selected === c ? 'border-[#F8E7B8] scale-110' : 'border-white/20 hover:scale-105'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
