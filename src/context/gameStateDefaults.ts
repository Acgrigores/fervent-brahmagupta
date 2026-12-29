import type React from 'react';
import {
  BiomeId,
  AnimalId,
  CoinLedger,
  Quest,
  ActionRecord,
  GameSettings,
  CropPlotState,
  FarmCropBiome,
  TownBuildingId,
  CropInventoryKey,
  CropInventory,
  TownFoodSupply,
  CropSeedItem,
  CropAgronomicHarm,
  FarmSupplyTab,
  CharacterConfig,
} from '@/types/game';
import { FARM_CROPS } from '@/data/animals';

export const CROP_SELL_PRICES: Record<CropInventoryKey, number> = {
  wheat: 15,
  corn: 16,
  apple: 17,
  coffee_beans: 18,
  rice: 19,
  sunflower: 20,
};

export const COFFEE_BEAN_PRICE = CROP_SELL_PRICES.coffee_beans;
export const COFFEE_CUP_PRICE = Math.round(COFFEE_BEAN_PRICE / 4);

export const CROP_PROGRESSION_ORDER: FarmCropBiome[] = [
  'grasslands',
  'lake',
  'desert',
  'forest',
  'reefs',
  'tundra',
];

export const CROP_UPGRADE_CATALOG: CropAgronomicHarm[] = CROP_PROGRESSION_ORDER.map(
  (biome) => FARM_CROPS[biome].agronomicHarm
);

export const CROP_SEED_CATALOG: CropSeedItem[] = [
  {
    id: 'seed_lake',
    biome: 'lake',
    cropKey: 'corn',
    name: 'Golden Sweet Corn Seeds',
    cost: 20,
    icon: '',
    produceIcon: '/assets/crops/produce_corn.png',
    description: 'Plant on the Lake plot to open the path to Crystal Lake.',
    precedingBiome: 'grasslands',
    precedingCropName: 'Prairie Wheat',
  },
  {
    id: 'seed_desert',
    biome: 'desert',
    cropKey: 'apple',
    name: 'Sunfire Oasis Apple Seeds',
    cost: 30,
    icon: '',
    produceIcon: '/assets/crops/produce_apple.png',
    description: 'Plant on the Desert plot to open the path to the Sunfire Savanna.',
    precedingBiome: 'lake',
    precedingCropName: 'Golden Sweet Corn',
  },
  {
    id: 'seed_forest',
    biome: 'forest',
    cropKey: 'coffee_beans',
    name: 'Canopy Coffee Bean Seeds',
    cost: 40,
    icon: '',
    produceIcon: '/assets/crops/produce_coffee.png',
    description: 'Plant on the Forest plot to open the path to the Cloud Forest.',
    precedingBiome: 'desert',
    precedingCropName: 'Sunfire Oasis Apples',
  },
  {
    id: 'seed_reefs',
    biome: 'reefs',
    cropKey: 'rice',
    name: 'Coastal Tidal Rice Seeds',
    cost: 55,
    icon: '',
    produceIcon: '/assets/crops/produce_rice.png',
    description: 'Plant on the Reefs plot to open the path to the Coral Barrier.',
    precedingBiome: 'forest',
    precedingCropName: 'Canopy Coffee Beans',
  },
  {
    id: 'seed_tundra',
    biome: 'tundra',
    cropKey: 'sunflower',
    name: 'Tundra Flower Seeds',
    cost: 70,
    icon: '',
    produceIcon: '/assets/crops/produce_tundra_flower.png',
    description: 'Plant on the Tundra plot to open the path to Glacial Permafrost.',
    precedingBiome: 'reefs',
    precedingCropName: 'Coastal Tidal Rice',
  },
];

export interface GameStateContextType {
  currentBiome: BiomeId;
  setCurrentBiome: (biome: BiomeId) => void;
  restoration: Record<BiomeId, number>;
  globalFlourish: number;
  coins: CoinLedger;
  totalCoins: number;
  biomeTimeSpent: Record<BiomeId, number>;
  getBiomeMoneyRaised: (biome: BiomeId) => number;
  totalMoneyRaised: number;
  donationPoolDollars: number;
  quests: Quest[];
  actions: ActionRecord[];
  activeDialogueAnimal: AnimalId | null;
  openDialogue: (animalId: AnimalId) => void;
  closeDialogue: () => void;
  activeQuestModal: Quest['actionType'] | null;
  openQuestModal: (actionType: Quest['actionType']) => void;
  closeQuestModal: () => void;
  completeQuest: (questId: string, impactSummary: string) => void;
  addCoins: (biome: BiomeId, amount: number) => void;
  boostRestoration: (biome: BiomeId, amount: number) => void;
  triggerAdBoost: (sponsorName: string) => void;
  settings: GameSettings;
  updateSettings: (newSettings: Partial<GameSettings>) => void;
  isProfileOpen: boolean;
  setIsProfileOpen: (open: boolean) => void;
  profileInitialTab: 'coins' | 'donations' | 'actions';
  openProfileOnDonations: () => void;
  isQuestsOpen: boolean;
  setIsQuestsOpen: (open: boolean) => void;
  isSettingsOpen: boolean;
  setIsSettingsOpen: (open: boolean) => void;
  isHelpOpen: boolean;
  setIsHelpOpen: (open: boolean) => void;
  activeCropModal: FarmCropBiome | null;
  openCropModal: (biome: FarmCropBiome) => void;
  closeCropModal: () => void;
  cropPlots: Record<FarmCropBiome, CropPlotState>;
  harvestCrop: (biome: FarmCropBiome) => boolean;
  fixCrop: (biome: FarmCropBiome) => void;
  forceGrowCrop: (biome: FarmCropBiome) => void;
  isPremiseOpen: boolean;
  setIsPremiseOpen: (open: boolean) => void;
  openPremiseModal: () => void;
  closePremiseModal: () => void;
  isPipModalOpen: boolean;
  setIsPipModalOpen: (open: boolean) => void;
  openPipModal: () => void;
  closePipModal: () => void;
  isPipGuidedHome: boolean;
  guidePipHome: (travelToReef?: boolean) => void;
  hasInteractedWithKoa: boolean;
  setHasInteractedWithKoa: (val: boolean) => void;
  hasFarmerRetired: boolean;
  hasCompletedFarmerIntro: boolean;
  completeFarmerIntro: () => void;
  farmerIntroStep: number;
  setFarmerIntroStep: React.Dispatch<React.SetStateAction<number>>;
  isFarmerIntroOpen: boolean;
  openFarmerIntroModal: () => void;
  closeFarmerIntroModal: () => void;
  retireFarmerToTown: () => void;
  isFarmerConsultOpen: boolean;
  openFarmerConsultModal: () => void;
  closeFarmerConsultModal: () => void;
  hasTalkedToGrandma: boolean;
  isGrandmaBarnabyMode: boolean;
  completeGrandmaIntro: () => void;
  grandmaDialogStep: number;
  setGrandmaDialogStep: React.Dispatch<React.SetStateAction<number>>;
  grandmaCookieGiven: boolean;
  takeGrandmaCookie: () => void;
  isTestHarvestOpen: boolean;
  setIsTestHarvestOpen: (open: boolean) => void;
  isAdInfoOpen: boolean;
  setIsAdInfoOpen: (open: boolean) => void;
  isAnyPopupOpen: boolean;
  isNonShopPopupOpen: boolean;
  isMovementBlocked: boolean;
  isBlockingNonShopPopupOpen: boolean;
  notification: string | null;
  setNotification: (msg: string | null) => void;
  resetGame: () => void;

  // Town Economy, Inventory & Shops
  townMoney: number;
  addTownMoney: (amount: number) => void;
  spendTownMoney: (amount: number) => boolean;
  cropInventory: CropInventory;
  addCropToInventory: (cropKey: CropInventoryKey, count?: number) => void;
  removeCropFromInventory: (cropKey: CropInventoryKey, count?: number) => boolean;
  testHarvestCrop: (cropKey: CropInventoryKey) => void;
  testHarvestAllCrops: () => void;
  testUnlockAllCropsAndPaths: () => void;
  toggleAllBiomesHealth: () => void;
  townFoodSupply: TownFoodSupply;
  townFoodSupplyPercent: number;
  sellWheatToBakery: (count?: number) => boolean;
  sellCoffeeToCafe: (count?: number) => boolean;
  sellProduceToGrocer: (cropKey: 'corn' | 'apple' | 'sunflower' | 'rice', count?: number) => boolean;
  sellToDiner: (cropKey: 'corn' | 'apple' | 'sunflower' | 'rice' | 'wheat', count?: number) => boolean;
  sellSunflowersToFlorist: (count?: number) => boolean;
  speedBoostUntil: number | null;
  drinkCoffee: () => boolean;
  isInventoryOpen: boolean;
  setIsInventoryOpen: (open: boolean) => void;
  activeTownBuilding: TownBuildingId | null;
  openTownBuilding: (building: TownBuildingId) => void;
  closeTownBuilding: () => void;
  ownedSeeds: Partial<Record<FarmCropBiome, boolean>>;
  ownedUpgrades: Partial<Record<FarmCropBiome, boolean>>;
  canCropGrow: (biome: FarmCropBiome) => boolean;
  isBiomePathUnlocked: (biome: BiomeId) => boolean;
  buyCropSeed: (biome: FarmCropBiome) => boolean;
  buyCropUpgrade: (biome: FarmCropBiome) => boolean;
  getCropHarvestYield: (biome: FarmCropBiome) => number;
  plantCropSeed: (biome: FarmCropBiome) => boolean;
  farmSupplyTab: FarmSupplyTab;
  setFarmSupplyTab: (tab: FarmSupplyTab) => void;
  farmSupplyOpenDirect: boolean;
  setFarmSupplyOpenDirect: (direct: boolean) => void;
  openFarmSupply: (tab?: FarmSupplyTab) => void;

  // Character Customization
  characterConfig: CharacterConfig;
  customCharacterDataUrl: string | null;
  customCharacterBlinkDataUrl: string | null;
  hasPickedCharacter: boolean;
  isCharacterPickerOpen: boolean;
  openCharacterPicker: () => void;
  confirmCharacterPicker: (config: CharacterConfig) => void;
}

export const defaultCoins: CoinLedger = {
  forest: 0,
  lake: 0,
  tundra: 0,
  grasslands: 0,
  desert: 0,
  reefs: 0,
};

export const defaultRestoration: Record<BiomeId, number> = {
  town: 100,
  clearing: 0,
  forest: 0,
  lake: 0,
  tundra: 0,
  grasslands: 0,
  desert: 0,
  reefs: 0,
};

export const CROP_GROW_DURATION_MS = 3 * 60 * 1000;

export const defaultCropPlots: Record<FarmCropBiome, CropPlotState> = {
  grasslands: { status: 'crisis', planted: true, growDurationMs: CROP_GROW_DURATION_MS, harvestCount: 0 },
  lake: { status: 'empty', planted: false, growDurationMs: CROP_GROW_DURATION_MS, harvestCount: 0 },
  desert: { status: 'empty', planted: false, growDurationMs: CROP_GROW_DURATION_MS, harvestCount: 0 },
  forest: { status: 'empty', planted: false, growDurationMs: CROP_GROW_DURATION_MS, harvestCount: 0 },
  tundra: { status: 'empty', planted: false, growDurationMs: CROP_GROW_DURATION_MS, harvestCount: 0 },
  reefs: { status: 'empty', planted: false, growDurationMs: CROP_GROW_DURATION_MS, harvestCount: 0 },
};

export const defaultBiomeTimeSpent: Record<BiomeId, number> = {
  town: 0,
  clearing: 0,
  forest: 0,
  lake: 0,
  tundra: 0,
  grasslands: 0,
  desert: 0,
  reefs: 0,
};

export const defaultInventory: CropInventory = {
  wheat: 0,
  corn: 0,
  apple: 0,
  coffee_beans: 0,
  sunflower: 0,
  rice: 0,
};

export const defaultTownFoodSupply: TownFoodSupply = {
  wheat: 0,
  corn: 0,
  apple: 0,
  coffee_beans: 0,
  sunflower: 0,
  rice: 0,
  breadBaked: 0,
  coffeeBrewed: 0,
  mealsServed: 0,
  groceriesStocked: 0,
  flowersSold: 0,
  totalSupplied: 0,
};

export const STORAGE_KEY = 'field_to_future_state_v1';

// A biome counts as restored at this level, and only its restoration activity (quest) can get it there.
// Other boosts (ads, crop fixes) can raise restoration, but it stays just below this until the quest is done.
export const RESTORED_LEVEL = 80;

export const capUntilQuestDone = (restoration: Record<BiomeId, number>, quests: Quest[]) =>
  Object.fromEntries(
    (Object.keys(restoration) as BiomeId[]).map((b) => {
      if (b === 'town') return [b, 100];
      const questDone = quests.some((q) => q.biome === b && q.completed);
      return [b, questDone ? restoration[b] : Math.min(restoration[b] || 0, RESTORED_LEVEL - 1)];
    })
  ) as Record<BiomeId, number>;
