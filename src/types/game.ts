export type BiomeId = 'town' | 'clearing' | 'forest' | 'lake' | 'tundra' | 'grasslands' | 'desert' | 'reefs';

export type FarmCropBiome = Exclude<BiomeId, 'clearing' | 'town'>;

export type TownBuildingId = 'bakery' | 'grandma' | 'grocer' | 'diner' | 'coffee_shop' | 'florist' | 'farm_supply';

export type CropInventoryKey = 'wheat' | 'corn' | 'apple' | 'coffee_beans' | 'sunflower' | 'rice';

export type CropInventory = Record<CropInventoryKey, number>;

export interface TownFoodSupply {
  wheat: number;
  corn: number;
  apple: number;
  coffee_beans: number;
  sunflower: number;
  rice: number;
  breadBaked: number;
  coffeeBrewed: number;
  mealsServed: number;
  groceriesStocked: number;
  flowersSold: number;
  totalSupplied: number;
}

export interface CropSeedItem {
  id: string;
  biome: FarmCropBiome;
  cropKey: CropInventoryKey;
  name: string;
  cost: number;
  icon: string;
  produceIcon: string;
  description: string;
  precedingBiome: FarmCropBiome;
  precedingCropName: string;
}

export type AnimalId = 'red_panda' | 'manatee' | 'polar_bear' | 'butterfly' | 'cheetah' | 'sea_turtle';

export interface AnimalInfo {
  id: AnimalId;
  name: string;
  species: string;
  biome: BiomeId;
  biomeName: string;
  avatar: string;
  tagline: string;
  description: string;
  threat: string;
  solution: string;
  coinName: string;
  coinIcon: string;
  voicePitch: number;
  initialGreeting: string;
  suggestedQuestions: string[];
}

export interface CropInfo {
  biome: BiomeId;
  name: string;
  icon: string;
  deadIcon: string;
  crisisDescription: string;
  flourishDescription: string;
  yieldMultiplier: number;
  crisisHeadline?: string;
  detailedCrisisReason?: string;
  threatFactors?: string[];
  restorationSolution?: string;
  guardianAnimalId?: AnimalId;
  produceIcon?: string;
  produceName?: string;
  biomeDisplayName?: string;
  agronomicHarm: CropAgronomicHarm;
}

export type CropHarvestStatus = 'empty' | 'crisis' | 'grown' | 'growing';

export interface CropPlotState {
  status: CropHarvestStatus;
  planted: boolean;
  plantedAt?: number;
  growDurationMs: number;
  harvestCount: number;
}

export interface CoinLedger {
  forest: number;
  lake: number;
  tundra: number;
  grasslands: number;
  desert: number;
  reefs: number;
}

export interface Quest {
  id: string;
  biome: BiomeId;
  title: string;
  subtitle: string;
  description: string;
  rewardCoins: number;
  rewardRestoration: number;
  completed: boolean;
  actionType: 'wildfire_quench' | 'forest_campaign' | 'lake_recycling' | 'tundra_petition' | 'grasslands_farming' | 'reef_navigation' | 'desert_aquifer';
  icon: string;
}

export interface Badge {
  id: string;
  title: string;
  description: string;
  icon: string;
  biome: BiomeId | 'global';
  unlocked: boolean;
  unlockedAt?: string;
  rarity: 'Common' | 'Rare' | 'Epic' | 'Legendary';
}

export interface ActionRecord {
  id: string;
  title: string;
  type: string;
  biome: BiomeId;
  timestamp: string;
  impactMetrics: string;
}

export interface GameSettings {
  soundEnabled: boolean;
  geminiApiKey: string;
  reducedMotion: boolean;
}

export interface CharityOrg {
  id: string;
  biome: BiomeId;
  name: string;
  mission: string;
  cause: string;
  icon: string;
  matchSponsor: string;
}

export type HairLength = 'short' | 'medium' | 'long';

export type FarmSupplyTab = 'upgrades' | 'seeds';

export interface CropAgronomicHarm {
  id: string;
  biome: FarmCropBiome;
  cropKey: CropInventoryKey;
  problemTitle: string;
  problemShort: string;
  problemCategory: string;
  problemExplanation: string;
  bayerUpgradeName: string;
  shortUpgradeName: string;
  bayerPillar: string;
  bayerSolutionExplanation: string;
  farmerSuboptimalAdvice: string;
  cost: number;
  baseYield: number;
  upgradedYield: number;
}

export interface CharacterConfig {
  skinColor: string;
  hairLength: HairLength;
  hairColor: string;
  hatColor?: string;
  overallsColor?: string;
}
