export type GamePhase =
  | 'TITLE'
  | 'CUTSCENE_INTRO'
  | 'LEVEL_1'
  | 'CUTSCENE_L1_END'
  | 'LEVEL_2'
  | 'CUTSCENE_L2_END'
  | 'CUSTOMIZE_OUTFIT'
  | 'LEVEL_3'
  | 'LEVEL_3_CAVE'
  | 'LEVEL_3_MERCHANT'
  | 'CUTSCENE_BEACH'
  | 'LEVEL_3_CANOE'
  | 'CUTSCENE_BOARD_SHIP'
  | 'CUSTOMIZE_PIRATE_OUTFIT'
  | 'LEVEL_5_SHIP'
  | 'CUTSCENE_SHIP_VICTORY'
  | 'CAPTAIN_VICTORY'
  | 'CUTSCENE_KRAKEN_APPROACH'
  | 'LEVEL_6_KRAKEN'
  | 'CUTSCENE_KINGDOM_FINALE'
  | 'ROYAL_FINALE'
  | 'CHAPTER_COMPLETE'
  | 'GAME_OVER';

export type CharacterGender = 'male' | 'female';
export type HairStyle =
  | 'sleek_parted'
  | 'shaggy_wolf'
  | 'wavy_mullet'
  | 'curly_puff'
  | 'side_braid'
  | 'two_tone_bob';
export type TunicStyle =
  | 'merchant'
  | 'explorer'
  | 'ranger'
  | 'corsair'
  | 'captain_coat'
  | 'buccaneer'
  | 'swashbuckler'
  | 'quartermaster'
  | 'floral_kimono'
  | 'court_mage'
  | 'obsidian_robe'
  | 'nomad_poncho'
  | 'teal_dancer'
  | 'shadow_mantle'
  | 'paladin_capelet'
  | 'strapped_ranger'
  | 'assassin_cloak';
export type HeadgearType =
  | 'none'
  | 'hood'
  | 'bandana'
  | 'hat'
  | 'ribbon_tophat'
  | 'feather_crest'
  | 'leaf_hairpin'
  | 'tricorn'
  | 'plumed_hat'
  | 'eyepatch_bandana'
  | 'royal_crown';
export type WeaponType =
  | 'none'
  | 'dagger'
  | 'machete'
  | 'obsidian_blade'
  | 'cutlass'
  | 'harpoon_pike'
  | 'storm_trident'
  | 'leviathan_cleaver';

export interface OutfitConfig {
  gender: CharacterGender;
  tunicStyle: TunicStyle;
  tunicColor: string;
  cloakColor: string;
  accentColor: string;
  headgear: HeadgearType;
  skinTone: string;
  hairColor: string;
  hairStyle?: HairStyle;
  hairHighlightColor?: string;
}

export const DEFAULT_MERCHANT_OUTFIT: OutfitConfig = {
  gender: 'male',
  tunicStyle: 'paladin_capelet',
  tunicColor: '#F1EDE4',
  cloakColor: '#1E3A5F',
  accentColor: '#D99B26',
  headgear: 'none',
  skinTone: '#E8BFA0',
  hairColor: '#1F1B24',
  hairStyle: 'wavy_mullet',
  hairHighlightColor: 'none',
};

export const DEFAULT_FOREST_OUTFIT: OutfitConfig = {
  gender: 'male',
  tunicStyle: 'assassin_cloak',
  tunicColor: '#2E3138',
  cloakColor: '#16181D',
  accentColor: '#9A5B32',
  headgear: 'hood',
  skinTone: '#E8BFA0',
  hairColor: '#1F1B24',
  hairStyle: 'shaggy_wolf',
  hairHighlightColor: 'none',
};

export const DEFAULT_PIRATE_OUTFIT: OutfitConfig = {
  gender: 'male',
  tunicStyle: 'captain_coat',
  tunicColor: '#7F1D1D',
  cloakColor: '#18181B',
  accentColor: '#EAB308',
  headgear: 'tricorn',
  skinTone: '#E8BFA0',
  hairColor: '#1F1B24',
  hairStyle: 'wavy_mullet',
  hairHighlightColor: '#DC2626',
};

export interface ParrotState {
  met: boolean;
  phrases: string[];
  activePhraseIndex: number;
  lastSpokenText: string;
  lastSpokenId: number;
}

export interface PlayerStats {
  hp: number;
  maxHp: number;
  hunger: number;
  maxHunger: number;
  coins: number;
  secretRelics: number;
  weapons: WeaponType[];
  equippedWeapon: WeaponType;
  hasSafetyGear: boolean;
  hasGrappleHook: boolean;
}

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
  targetX: number;
  targetY: number;
  targetZoom: number;
  shake: number;
}

export type CharacterPose =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'slide'
  | 'wall_cling'
  | 'cliff_climb'
  | 'bar_swing'
  | 'grapple'
  | 'attack'
  | 'stab'
  | 'row'
  | 'fall'
  | 'hurt'
  | 'inspect';
