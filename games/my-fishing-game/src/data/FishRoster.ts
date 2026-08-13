/**
 * ============================================================================
 * FISH ROSTER - Static game data for rods & fish species
 * ============================================================================
 *
 * Pure data module (no Phaser dependencies) describing:
 * - RodDef: the 6 fishing rod tiers (how many fish species can be equipped)
 * - FishDef: the 20 fish species, each bought once then equipped to a rod slot
 *
 * Every click in the ClickerScene catches one random fish from the player's
 * equipped roster, so a fish only earns gold while it occupies a rod slot.
 *
 * spriteKey values correspond to keys loaded in assets/asset-pack.json from
 * real Kenney fish-pack_2 artwork. Three species reuse an existing sprite with
 * a `tint` applied, the same trick the rods use on the shared rod_icon.
 */

export type CurrencyType = 'gold' | 'diamonds';

export interface RodDef {
  id: string;
  name: string;
  description: string;
  cost: number;
  currency: CurrencyType;
  /** How many fish species can be equipped at once with this rod */
  fishSlots: number;
  /** Tint applied to the shared rod_icon texture for visual variety */
  tint: number;
}

export const ROD_ROSTER: RodDef[] = [
  {
    id: 'twig',
    name: 'Twig Rod',
    description: 'A bent stick and some string. It floats, technically.',
    cost: 0,
    currency: 'gold',
    fishSlots: 1,
    tint: 0xa9825a,
  },
  {
    id: 'bamboo',
    name: 'Bamboo Rod',
    description: 'Lightweight and springy. Room for a second catch.',
    cost: 250,
    currency: 'gold',
    fishSlots: 2,
    tint: 0x7fcf5f,
  },
  {
    id: 'steel',
    name: 'Steel Rod',
    description: 'Sturdy steel core. Handles three species at once.',
    cost: 1500,
    currency: 'gold',
    fishSlots: 3,
    tint: 0xb9c4cc,
  },
  {
    id: 'carbon',
    name: 'Carbon Rod',
    description: 'Featherlight carbon fiber with four rigged lines.',
    cost: 8000,
    currency: 'gold',
    fishSlots: 4,
    tint: 0x3a3a44,
  },
  {
    id: 'enchanted',
    name: 'Enchanted Rod',
    description: 'Hums with a faint magic. Five lines, no tangles.',
    cost: 40,
    currency: 'diamonds',
    fishSlots: 5,
    tint: 0x9a6fe8,
  },
  {
    id: 'void',
    name: 'Void Rod',
    description: 'Forged from something that fell from the deep sky.',
    cost: 200,
    currency: 'diamonds',
    fishSlots: 6,
    tint: 0xffd35c,
  },
];

export const DEFAULT_ROD_ID = 'twig';

export function getRodDef(rodId: string): RodDef {
  return ROD_ROSTER.find((r) => r.id === rodId) ?? ROD_ROSTER[0];
}

export function getNextRod(rodId: string): RodDef | undefined {
  const idx = ROD_ROSTER.findIndex((r) => r.id === rodId);
  if (idx === -1 || idx >= ROD_ROSTER.length - 1) return undefined;
  return ROD_ROSTER[idx + 1];
}

// ============================================================================
// FISH
// ============================================================================

export interface FishDef {
  id: string;
  name: string;
  /** Rarity band 1 (Shallows) - 5 (Legendary Depths), used for grouping/colors */
  tier: 1 | 2 | 3 | 4 | 5;
  spriteKey: string;
  /** Optional tint, for species that reuse another species' sprite */
  tint?: number;
  /** Gold cost to permanently unlock this species */
  unlockCost: number;
  /** Base gold value per catch, before prestige/boost multipliers */
  baseValue: number;
  /** Relative pick weight among the equipped roster (higher = caught more often) */
  weight: number;
  /** Chance (0-1) this fish also drops diamonds when caught */
  diamondChance: number;
  /** Diamonds granted when the diamond chance triggers */
  diamondAmount: number;
  flavorText: string;
}

export const FISH_ROSTER: FishDef[] = [
  // Tier 1 - Shallows
  {
    id: 'minnow',
    name: 'Minnow',
    tier: 1,
    spriteKey: 'fish_grey',
    unlockCost: 0,
    baseValue: 3,
    weight: 5,
    diamondChance: 0,
    diamondAmount: 0,
    flavorText: 'Small, quick, and everywhere near the dock.',
  },
  {
    id: 'sunfish',
    name: 'Sunfish',
    tier: 1,
    spriteKey: 'fish_blue',
    unlockCost: 60,
    baseValue: 5,
    weight: 5,
    diamondChance: 0,
    diamondAmount: 0,
    flavorText: 'Bright blue and always basking near the surface.',
  },
  {
    id: 'mudskipper',
    name: 'Mudskipper',
    tier: 1,
    spriteKey: 'fish_brown',
    unlockCost: 150,
    baseValue: 8,
    weight: 4,
    diamondChance: 0,
    diamondAmount: 0,
    flavorText: 'Prefers the murky shallows near the seafloor.',
  },
  // Tier 2 - Reef
  {
    id: 'parrotfish',
    name: 'Parrotfish',
    tier: 2,
    spriteKey: 'fish_green',
    unlockCost: 400,
    baseValue: 18,
    weight: 4,
    diamondChance: 0,
    diamondAmount: 0,
    flavorText: 'Nibbles on coral all day long.',
  },
  {
    id: 'clownfish',
    name: 'Clownfish',
    tier: 2,
    spriteKey: 'fish_orange',
    unlockCost: 700,
    baseValue: 24,
    weight: 4,
    diamondChance: 0,
    diamondAmount: 0,
    flavorText: 'Darts between anemones with surprising speed.',
  },
  {
    id: 'coral_guppy',
    name: 'Coral Guppy',
    tier: 2,
    spriteKey: 'fish_pink',
    unlockCost: 1100,
    baseValue: 32,
    weight: 3,
    diamondChance: 0.02,
    diamondAmount: 1,
    flavorText: 'Rare pink scales that shimmer in the reef light.',
  },
  {
    id: 'silverfin',
    name: 'Silverfin',
    tier: 2,
    spriteKey: 'fish_grey',
    tint: 0xc9d6e3,
    unlockCost: 1600,
    baseValue: 40,
    weight: 3,
    diamondChance: 0.02,
    diamondAmount: 1,
    flavorText: 'A polished flash of silver just below the swell.',
  },
  // Tier 3 - Trench
  {
    id: 'crimson_bass',
    name: 'Crimson Bass',
    tier: 3,
    spriteKey: 'fish_red',
    unlockCost: 2500,
    baseValue: 65,
    weight: 4,
    diamondChance: 0.02,
    diamondAmount: 1,
    flavorText: 'A hard-fighting bass that lurks in the trench walls.',
  },
  {
    id: 'trench_eel',
    name: 'Trench Eel',
    tier: 3,
    spriteKey: 'fish_grey_long_a',
    unlockCost: 3600,
    baseValue: 85,
    weight: 3,
    diamondChance: 0.03,
    diamondAmount: 1,
    flavorText: 'Long, slippery, and surprisingly strong.',
  },
  {
    id: 'shadow_eel',
    name: 'Shadow Eel',
    tier: 3,
    spriteKey: 'fish_grey_long_b',
    unlockCost: 5000,
    baseValue: 105,
    weight: 3,
    diamondChance: 0.03,
    diamondAmount: 1,
    flavorText: 'Almost invisible against the trench floor.',
  },
  {
    id: 'amberscale',
    name: 'Amberscale',
    tier: 3,
    spriteKey: 'fish_orange',
    tint: 0xffb84d,
    unlockCost: 6800,
    baseValue: 130,
    weight: 2,
    diamondChance: 0.04,
    diamondAmount: 1,
    flavorText: 'Scales like warm amber, prized by collectors.',
  },
  // Tier 4 - Abyss
  {
    id: 'frostbone',
    name: 'Frostbone',
    tier: 4,
    spriteKey: 'fish_blue_skeleton',
    unlockCost: 9000,
    baseValue: 220,
    weight: 4,
    diamondChance: 0.05,
    diamondAmount: 1,
    flavorText: 'Its bones glow faintly with icy blue light.',
  },
  {
    id: 'magmafin',
    name: 'Magmafin',
    tier: 4,
    spriteKey: 'fish_orange_skeleton',
    unlockCost: 12000,
    baseValue: 280,
    weight: 3,
    diamondChance: 0.05,
    diamondAmount: 1,
    flavorText: 'Warm to the touch, even in the freezing abyss.',
  },
  {
    id: 'toxigill',
    name: 'Toxigill',
    tier: 4,
    spriteKey: 'fish_green_skeleton',
    unlockCost: 16000,
    baseValue: 340,
    weight: 3,
    diamondChance: 0.06,
    diamondAmount: 1,
    flavorText: 'Best handled with thick gloves.',
  },
  {
    id: 'emberjaw',
    name: 'Emberjaw',
    tier: 4,
    spriteKey: 'fish_red_skeleton',
    unlockCost: 21000,
    baseValue: 410,
    weight: 2,
    diamondChance: 0.07,
    diamondAmount: 1,
    flavorText: 'Jaws that never quite stop smoldering.',
  },
  {
    id: 'arcanetail',
    name: 'Arcanetail',
    tier: 4,
    spriteKey: 'fish_pink_skeleton',
    unlockCost: 27000,
    baseValue: 500,
    weight: 2,
    diamondChance: 0.08,
    diamondAmount: 2,
    flavorText: 'A rare abyssal drifter wrapped in faint magic.',
  },
  // Tier 5 - Legendary Depths
  {
    id: 'leviathan',
    name: 'Leviathan',
    tier: 5,
    spriteKey: 'fish_blue_outline',
    unlockCost: 40000,
    baseValue: 900,
    weight: 3,
    diamondChance: 0.15,
    diamondAmount: 1,
    flavorText: 'A living legend of the deep. Few have reeled one in.',
  },
  {
    id: 'abyssal_serpent',
    name: 'Abyssal Serpent',
    tier: 5,
    spriteKey: 'fish_grey_long_a_outline',
    unlockCost: 60000,
    baseValue: 1400,
    weight: 2,
    diamondChance: 0.25,
    diamondAmount: 2,
    flavorText: 'Coils longer than your boat. Terrifyingly rare.',
  },
  {
    id: 'phoenix_fish',
    name: 'Phoenix Fish',
    tier: 5,
    spriteKey: 'fish_red_outline',
    unlockCost: 90000,
    baseValue: 2200,
    weight: 2,
    diamondChance: 0.4,
    diamondAmount: 3,
    flavorText: 'Said to be reborn from embers at the ocean floor.',
  },
  {
    id: 'voidmaw',
    name: 'Voidmaw',
    tier: 5,
    spriteKey: 'fish_grey_long_b',
    tint: 0x6a3fbf,
    unlockCost: 130000,
    baseValue: 3200,
    weight: 1,
    diamondChance: 0.5,
    diamondAmount: 3,
    flavorText: 'Swallows the light around it. Nobody agrees it is a fish.',
  },
];

export function getFishDef(fishId: string): FishDef | undefined {
  return FISH_ROSTER.find((f) => f.id === fishId);
}

/** The cheapest species, unlocked and equipped on a brand new save. */
export const DEFAULT_FISH_ID = 'minnow';

export function getTierName(tier: number): string {
  switch (tier) {
    case 1:
      return 'Shallows';
    case 2:
      return 'Reef';
    case 3:
      return 'Trench';
    case 4:
      return 'Abyss';
    case 5:
      return 'Legendary Depths';
    default:
      return 'Unknown Waters';
  }
}

/** Weighted random pick from a list of fish (used to decide which fish a click catches). */
export function pickWeightedFish(pool: FishDef[]): FishDef | undefined {
  if (pool.length === 0) return undefined;
  const totalWeight = pool.reduce((sum, f) => sum + f.weight, 0);
  let roll = Math.random() * totalWeight;
  for (const fish of pool) {
    roll -= fish.weight;
    if (roll <= 0) return fish;
  }
  return pool[pool.length - 1];
}
