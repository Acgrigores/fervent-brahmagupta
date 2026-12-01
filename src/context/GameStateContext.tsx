'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react';
import {
  BiomeId,
  AnimalId,
  CoinLedger,
  Quest,
  Badge,
  ActionRecord,
  GameSettings,
  CropPlotState,
  FarmCropBiome,
  TownBuildingId,
  CropInventoryKey,
  CropInventory,
  TownFoodSupply,
  CropSeedItem,
} from '@/types/game';
import { ANIMALS, INITIAL_BADGES, INITIAL_QUESTS, FARM_CROPS, CHARITIES } from '@/data/animals';
import { sounds } from '@/utils/soundEffects';

export const CROP_PROGRESSION_ORDER: FarmCropBiome[] = [
  'tundra',
  'lake',
  'forest',
  'grasslands',
  'desert',
  'reefs',
];

export const CROP_SEED_CATALOG: CropSeedItem[] = [
  {
    id: 'seed_lake',
    biome: 'lake',
    cropKey: 'corn',
    name: 'Golden Sweet Corn Seeds',
    cost: 20,
    icon: '🌽',
    produceIcon: '/assets/crops/produce_corn.png',
    description: 'Plant on the Lake plot to open the path to Crystal Lake.',
    precedingBiome: 'grasslands',
    precedingCropName: 'Prairie Wheat',
  },
  {
    id: 'seed_desert',
    biome: 'desert',
    cropKey: 'melon',
    name: 'Oasis Orchard Apple Seeds',
    cost: 30,
    icon: '🍎',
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
    icon: '☕',
    produceIcon: '/assets/crops/produce_coffee.png',
    description: 'Plant on the Forest plot to open the path to the Cloud Forest.',
    precedingBiome: 'desert',
    precedingCropName: 'Oasis Orchard Apples',
  },
  {
    id: 'seed_tundra',
    biome: 'tundra',
    cropKey: 'wheat',
    name: 'Glacial Winter Wheat Seeds',
    cost: 55,
    icon: '🌾',
    produceIcon: '/assets/crops/produce_wheat.png',
    description: 'Plant on the Tundra plot to open the path to Glacial Permafrost.',
    precedingBiome: 'forest',
    precedingCropName: 'Canopy Coffee Beans',
  },
  {
    id: 'seed_reefs',
    biome: 'reefs',
    cropKey: 'sunflower',
    name: 'Coastal Flower Seeds',
    cost: 70,
    icon: '🌻',
    produceIcon: '/assets/crops/produce_sunflower.png',
    description: 'Plant on the Reefs plot to open the path to the Coral Barrier.',
    precedingBiome: 'tundra',
    precedingCropName: 'Glacial Winter Wheat',
  },
];

interface GameStateContextType {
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
  badges: Badge[];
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
  profileInitialTab: 'coins' | 'badges' | 'donations' | 'actions';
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
  boostGrowingCrops: (ms: number) => number;
  isPremiseOpen: boolean;
  setIsPremiseOpen: (open: boolean) => void;
  openPremiseModal: () => void;
  closePremiseModal: () => void;
  isNemoModalOpen: boolean;
  setIsNemoModalOpen: (open: boolean) => void;
  openNemoModal: () => void;
  closeNemoModal: () => void;
  isNemoGuidedHome: boolean;
  guideNemoHome: (travelToReef?: boolean) => void;
  hasInteractedWithMarlin: boolean;
  setHasInteractedWithMarlin: (val: boolean) => void;
  hasFarmerRetired: boolean;
  isFarmerIntroOpen: boolean;
  openFarmerIntroModal: () => void;
  closeFarmerIntroModal: () => void;
  retireFarmerToTown: () => void;
  isFarmerConsultOpen: boolean;
  openFarmerConsultModal: () => void;
  closeFarmerConsultModal: () => void;
  isAnyPopupOpen: boolean;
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
  townFoodSupply: TownFoodSupply;
  townFoodSupplyPercent: number;
  sellWheatToBakery: (count?: number) => boolean;
  sellCoffeeToCafe: (count?: number) => boolean;
  sellProduceToGrocer: (cropKey: 'corn' | 'sunflower' | 'melon' | 'rice', count?: number) => boolean;
  sellToDiner: (cropKey: 'corn' | 'sunflower' | 'melon' | 'rice' | 'wheat', count?: number) => boolean;
  sellSunflowersToFlorist: (count?: number) => boolean;
  sellCropToFarm: (cropKey: CropInventoryKey, count?: number) => boolean;
  isBarnModalOpen: boolean;
  setIsBarnModalOpen: (open: boolean) => void;
  activeTownBuilding: TownBuildingId | null;
  openTownBuilding: (building: TownBuildingId) => void;
  closeTownBuilding: () => void;
  ownedSeeds: Partial<Record<FarmCropBiome, boolean>>;
  canCropGrow: (biome: FarmCropBiome) => boolean;
  isBiomePathUnlocked: (biome: BiomeId) => boolean;
  buyCropSeed: (biome: FarmCropBiome) => boolean;
  plantCropSeed: (biome: FarmCropBiome) => boolean;
}

const defaultCoins: CoinLedger = {
  forest: 0,
  lake: 0,
  tundra: 0,
  grasslands: 0,
  desert: 0,
  reefs: 0,
};

const defaultRestoration: Record<BiomeId, number> = {
  town: 100,
  clearing: 0,
  forest: 0,
  lake: 0,
  tundra: 0,
  grasslands: 0,
  desert: 0,
  reefs: 0,
};

const defaultCropPlots: Record<FarmCropBiome, CropPlotState> = {
  grasslands: { status: 'crisis', planted: true, growDurationMs: 20 * 60 * 1000, harvestCount: 0 },
  lake: { status: 'empty', planted: false, growDurationMs: 20 * 60 * 1000, harvestCount: 0 },
  desert: { status: 'empty', planted: false, growDurationMs: 20 * 60 * 1000, harvestCount: 0 },
  forest: { status: 'empty', planted: false, growDurationMs: 20 * 60 * 1000, harvestCount: 0 },
  tundra: { status: 'empty', planted: false, growDurationMs: 20 * 60 * 1000, harvestCount: 0 },
  reefs: { status: 'empty', planted: false, growDurationMs: 20 * 60 * 1000, harvestCount: 0 },
};

const defaultBiomeTimeSpent: Record<BiomeId, number> = {
  town: 0,
  clearing: 0,
  forest: 0,
  lake: 0,
  tundra: 0,
  grasslands: 0,
  desert: 0,
  reefs: 0,
};

const defaultInventory: CropInventory = {
  wheat: 0,
  coffee_beans: 0,
  corn: 0,
  sunflower: 0,
  melon: 0,
  rice: 0,
};

const defaultTownFoodSupply: TownFoodSupply = {
  wheat: 0,
  coffee_beans: 0,
  corn: 0,
  sunflower: 0,
  melon: 0,
  rice: 0,
  breadBaked: 0,
  coffeeBrewed: 0,
  mealsServed: 0,
  groceriesStocked: 0,
  flowersSold: 0,
  totalSupplied: 0,
};

const GameStateContext = createContext<GameStateContextType | undefined>(undefined);

const STORAGE_KEY = 'field_to_future_state_v1';

// A biome counts as restored at this level, and only its restoration activity (quest) can get it there.
// Other boosts (ads, crop fixes) can raise restoration, but it stays just below this until the quest is done.
const RESTORED_LEVEL = 80;
const capUntilQuestDone = (restoration: Record<BiomeId, number>, quests: Quest[]) =>
  Object.fromEntries(
    (Object.keys(restoration) as BiomeId[]).map((b) => {
      if (b === 'town') return [b, 100];
      const questDone = quests.some((q) => q.biome === b && q.completed);
      return [b, questDone ? restoration[b] : Math.min(restoration[b] || 0, RESTORED_LEVEL - 1)];
    })
  ) as Record<BiomeId, number>;

export function GameStateProvider({ children }: { children: ReactNode }) {
  const [currentBiome, setCurrentBiomeState] = useState<BiomeId>('town');
  const [restoration, setRestoration] = useState<Record<BiomeId, number>>(defaultRestoration);
  const [coins, setCoins] = useState<CoinLedger>(defaultCoins);
  const [biomeTimeSpent, setBiomeTimeSpent] = useState<Record<BiomeId, number>>(defaultBiomeTimeSpent);
  const [quests, setQuests] = useState<Quest[]>(INITIAL_QUESTS);
  const questsRef = useRef<Quest[]>(INITIAL_QUESTS);
  questsRef.current = quests;
  const [badges, setBadges] = useState<Badge[]>(INITIAL_BADGES);
  const [actions, setActions] = useState<ActionRecord[]>([]);
  const [activeDialogueAnimal, setActiveDialogueAnimal] = useState<AnimalId | null>(null);
  const [activeQuestModal, setActiveQuestModal] = useState<Quest['actionType'] | null>(null);
  const [notification, setNotification] = useState<string | null>(null);
  const [cropPlots, setCropPlots] = useState<Record<FarmCropBiome, CropPlotState>>(defaultCropPlots);

  // Town Economy, Inventory & Food Supply
  const [townMoney, setTownMoney] = useState<number>(20);
  const [cropInventory, setCropInventory] = useState<CropInventory>(defaultInventory);
  const [townFoodSupply, setTownFoodSupply] = useState<TownFoodSupply>(defaultTownFoodSupply);
  const [ownedSeeds, setOwnedSeeds] = useState<Partial<Record<FarmCropBiome, boolean>>>({});
  const [activeTownBuilding, setActiveTownBuildingState] = useState<TownBuildingId | null>(null);

  // Modals
  const [isProfileOpen, setIsProfileOpenState] = useState(false);
  const [profileInitialTab, setProfileInitialTab] = useState<'coins' | 'badges' | 'donations' | 'actions'>('coins');
  const [isQuestsOpen, setIsQuestsOpenState] = useState(false);
  const [isSettingsOpen, setIsSettingsOpenState] = useState(false);
  const [isHelpOpen, setIsHelpOpenState] = useState(false);
  const [activeCropModal, setActiveCropModalState] = useState<FarmCropBiome | null>(null);
  const [isPremiseOpen, setIsPremiseOpenState] = useState(false);
  const [isNemoModalOpen, setIsNemoModalOpenState] = useState(false);
  const [isBarnModalOpen, setIsBarnModalOpen] = useState(false);
  const [isNemoGuidedHome, setIsNemoGuidedHome] = useState(false);
  const [hasInteractedWithMarlin, setHasInteractedWithMarlin] = useState(false);
  const [hasFarmerRetired, setHasFarmerRetired] = useState(false);
  const [isFarmerIntroOpen, setIsFarmerIntroOpenState] = useState(false);
  const [isFarmerConsultOpen, setIsFarmerConsultOpenState] = useState(false);

  // Synchronous refs to prevent multiple modals opening simultaneously or on top of each other
  const activeDialogueAnimalRef = useRef<AnimalId | null>(null);
  const activeQuestModalRef = useRef<Quest['actionType'] | null>(null);
  const activeCropModalRef = useRef<FarmCropBiome | null>(null);
  const activeTownBuildingRef = useRef<TownBuildingId | null>(null);
  const isProfileOpenRef = useRef(false);
  const isQuestsOpenRef = useRef(false);
  const isSettingsOpenRef = useRef(false);
  const isHelpOpenRef = useRef(false);
  const isPremiseOpenRef = useRef(false);
  const isNemoModalOpenRef = useRef(false);
  const isFarmerIntroOpenRef = useRef(false);
  const isFarmerConsultOpenRef = useRef(false);

  activeDialogueAnimalRef.current = activeDialogueAnimal;
  activeQuestModalRef.current = activeQuestModal;
  activeCropModalRef.current = activeCropModal;
  activeTownBuildingRef.current = activeTownBuilding;
  isProfileOpenRef.current = isProfileOpen;
  isQuestsOpenRef.current = isQuestsOpen;
  isSettingsOpenRef.current = isSettingsOpen;
  isHelpOpenRef.current = isHelpOpen;
  isPremiseOpenRef.current = isPremiseOpen;
  isNemoModalOpenRef.current = isNemoModalOpen;
  isFarmerIntroOpenRef.current = isFarmerIntroOpen;
  isFarmerConsultOpenRef.current = isFarmerConsultOpen;

  const checkIsAnyPopupOpen = useCallback(() => {
    return Boolean(
      activeDialogueAnimalRef.current ||
      activeQuestModalRef.current ||
      activeCropModalRef.current ||
      isProfileOpenRef.current ||
      isQuestsOpenRef.current ||
      isSettingsOpenRef.current ||
      isHelpOpenRef.current ||
      isPremiseOpenRef.current ||
      isNemoModalOpenRef.current ||
      isFarmerIntroOpenRef.current ||
      isFarmerConsultOpenRef.current
    );
  }, []);

  const isAnyPopupOpen = Boolean(
    activeDialogueAnimal ||
    activeQuestModal ||
    activeCropModal ||
    isProfileOpen ||
    isQuestsOpen ||
    isSettingsOpen ||
    isHelpOpen ||
    isPremiseOpen ||
    isNemoModalOpen ||
    isFarmerIntroOpen ||
    isFarmerConsultOpen
  );

  const openTownBuilding = useCallback((building: TownBuildingId) => {
    sounds.playClick();
    activeTownBuildingRef.current = building;
    setActiveTownBuildingState(building);
  }, []);

  const closeTownBuilding = useCallback(() => {
    activeTownBuildingRef.current = null;
    setActiveTownBuildingState(null);
  }, []);

  useEffect(() => {
    if (currentBiome !== 'town') {
      activeTownBuildingRef.current = null;
      setActiveTownBuildingState(null);
    }
  }, [currentBiome]);

  const openCropModal = useCallback((biome: FarmCropBiome) => {
    if (checkIsAnyPopupOpen()) return;
    sounds.playClick();
    activeCropModalRef.current = biome;
    setActiveCropModalState(biome);
  }, [checkIsAnyPopupOpen]);

  const closeCropModal = useCallback(() => {
    activeCropModalRef.current = null;
    setActiveCropModalState(null);
  }, []);

  const setIsPremiseOpen = useCallback((open: boolean) => {
    if (open) {
      if (checkIsAnyPopupOpen()) return;
      sounds.playClick();
      isPremiseOpenRef.current = true;
      setIsPremiseOpenState(true);
    } else {
      isPremiseOpenRef.current = false;
      setIsPremiseOpenState(false);
    }
  }, [checkIsAnyPopupOpen]);

  const openPremiseModal = useCallback(() => {
    setIsPremiseOpen(true);
  }, [setIsPremiseOpen]);

  const closePremiseModal = useCallback(() => {
    setIsPremiseOpen(false);
  }, [setIsPremiseOpen]);

  const setIsProfileOpen = useCallback((open: boolean) => {
    if (open) {
      if (checkIsAnyPopupOpen()) return;
      sounds.playClick();
      setProfileInitialTab('coins');
      isProfileOpenRef.current = true;
      setIsProfileOpenState(true);
    } else {
      isProfileOpenRef.current = false;
      setIsProfileOpenState(false);
    }
  }, [checkIsAnyPopupOpen]);

  const openProfileOnDonations = useCallback(() => {
    if (checkIsAnyPopupOpen()) return;
    sounds.playClick();
    setProfileInitialTab('donations');
    isProfileOpenRef.current = true;
    setIsProfileOpenState(true);
  }, [checkIsAnyPopupOpen]);

  const setIsQuestsOpen = useCallback((open: boolean) => {
    if (open) {
      if (checkIsAnyPopupOpen()) return;
      sounds.playClick();
      isQuestsOpenRef.current = true;
      setIsQuestsOpenState(true);
    } else {
      isQuestsOpenRef.current = false;
      setIsQuestsOpenState(false);
    }
  }, [checkIsAnyPopupOpen]);

  const setIsSettingsOpen = useCallback((open: boolean) => {
    if (open) {
      if (checkIsAnyPopupOpen()) return;
      sounds.playClick();
      isSettingsOpenRef.current = true;
      setIsSettingsOpenState(true);
    } else {
      isSettingsOpenRef.current = false;
      setIsSettingsOpenState(false);
    }
  }, [checkIsAnyPopupOpen]);

  const setIsHelpOpen = useCallback((open: boolean) => {
    if (open) {
      if (checkIsAnyPopupOpen()) return;
      sounds.playClick();
      isHelpOpenRef.current = true;
      setIsHelpOpenState(true);
    } else {
      isHelpOpenRef.current = false;
      setIsHelpOpenState(false);
    }
  }, [checkIsAnyPopupOpen]);

  const openNemoModal = useCallback(() => {
    if (checkIsAnyPopupOpen()) return;
    sounds.playBubble();
    isNemoModalOpenRef.current = true;
    setIsNemoModalOpenState(true);
  }, [checkIsAnyPopupOpen]);

  const closeNemoModal = useCallback(() => {
    isNemoModalOpenRef.current = false;
    setIsNemoModalOpenState(false);
  }, []);

  const openFarmerIntroModal = useCallback(() => {
    if (checkIsAnyPopupOpen()) return;
    sounds.playClick();
    isFarmerIntroOpenRef.current = true;
    setIsFarmerIntroOpenState(true);
  }, [checkIsAnyPopupOpen]);

  const closeFarmerIntroModal = useCallback(() => {
    isFarmerIntroOpenRef.current = false;
    setIsFarmerIntroOpenState(false);
  }, []);

  const retireFarmerToTown = useCallback(() => {
    sounds.playBloom();
    setHasFarmerRetired(true);
    isFarmerIntroOpenRef.current = false;
    setIsFarmerIntroOpenState(false);
    setNotification('🌾 You took over the Central Eco-Farm! The Farmer has retired to the Oakvale Town pool — visit him anytime with crop questions.');
    setTimeout(() => setNotification(null), 6000);
  }, []);

  const openFarmerConsultModal = useCallback(() => {
    if (checkIsAnyPopupOpen()) return;
    sounds.playClick();
    isFarmerConsultOpenRef.current = true;
    setIsFarmerConsultOpenState(true);
  }, [checkIsAnyPopupOpen]);

  const closeFarmerConsultModal = useCallback(() => {
    isFarmerConsultOpenRef.current = false;
    setIsFarmerConsultOpenState(false);
  }, []);

  const setIsNemoModalOpen = useCallback((open: boolean) => {
    if (open) {
      if (checkIsAnyPopupOpen()) return;
      sounds.playBubble();
      isNemoModalOpenRef.current = true;
      setIsNemoModalOpenState(true);
    } else {
      isNemoModalOpenRef.current = false;
      setIsNemoModalOpenState(false);
    }
  }, [checkIsAnyPopupOpen]);

  const guideNemoHome = useCallback((travelToReef: boolean = false) => {
    sounds.playBloom();
    setIsNemoGuidedHome(true);
    isNemoModalOpenRef.current = false;
    setIsNemoModalOpenState(false);
    // Note: No notification banner at the top to preserve narrative immersion
    if (travelToReef) {
      setCurrentBiomeState('reefs');
      sounds.setBiome('reefs');
    }
  }, []);

  // Settings
  const [settings, setSettings] = useState<GameSettings>({
    soundEnabled: true,
    geminiApiKey: '',
    reducedMotion: false,
  });

  // Load from local storage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Older saves may have a biome restored without its activity done, so cap those back down
        if (parsed.restoration) setRestoration(capUntilQuestDone({ ...defaultRestoration, ...parsed.restoration }, parsed.quests ?? INITIAL_QUESTS));
        if (parsed.coins) setCoins(parsed.coins);
        if (parsed.quests) setQuests(parsed.quests);
        if (parsed.badges) setBadges(parsed.badges);
        if (parsed.actions) setActions(parsed.actions);
        if (parsed.cropPlots) {
          const normalizedPlots: Record<FarmCropBiome, CropPlotState> = { ...defaultCropPlots };
          (Object.keys(defaultCropPlots) as Array<FarmCropBiome>).forEach((b) => {
            const savedPlot = parsed.cropPlots[b];
            if (savedPlot) {
              const isPlanted =
                savedPlot.planted !== undefined
                  ? Boolean(savedPlot.planted)
                  : b === 'tundra' || (parsed.restoration?.[b] || 0) >= 80 || (savedPlot.harvestCount || 0) > 0;
              normalizedPlots[b] = {
                ...defaultCropPlots[b],
                ...savedPlot,
                planted: isPlanted,
                status: isPlanted ? (savedPlot.status === 'empty' ? 'crisis' : savedPlot.status) : 'empty',
              };
            }
          });
          setCropPlots(normalizedPlots);
        }
        if (parsed.biomeTimeSpent) setBiomeTimeSpent(parsed.biomeTimeSpent);
        if (parsed.isNemoGuidedHome !== undefined) setIsNemoGuidedHome(parsed.isNemoGuidedHome);
        if (parsed.hasFarmerRetired !== undefined) setHasFarmerRetired(Boolean(parsed.hasFarmerRetired));
        if (parsed.townMoney !== undefined) setTownMoney(parsed.townMoney);
        if (parsed.cropInventory) setCropInventory({ ...defaultInventory, ...parsed.cropInventory });
        if (parsed.townFoodSupply) setTownFoodSupply({ ...defaultTownFoodSupply, ...parsed.townFoodSupply });
        if (parsed.ownedSeeds) setOwnedSeeds(parsed.ownedSeeds);
        if (parsed.settings) {
          setSettings(parsed.settings);
          sounds.setEnabled(parsed.settings.soundEnabled ?? true);
        }
      }
    } catch (e) {
      console.warn('Could not read saved game state:', e);
    }
  }, []);

  // Save to local storage
  const saveState = useCallback(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          restoration,
          coins,
          biomeTimeSpent,
          quests,
          badges,
          actions,
          cropPlots,
          isNemoGuidedHome,
          hasFarmerRetired,
          townMoney,
          cropInventory,
          townFoodSupply,
          ownedSeeds,
          settings,
        })
      );
    } catch (e) {
      console.warn('Could not persist game state:', e);
    }
  }, [restoration, coins, biomeTimeSpent, quests, badges, actions, cropPlots, isNemoGuidedHome, hasFarmerRetired, townMoney, cropInventory, townFoodSupply, ownedSeeds, settings]);

  useEffect(() => {
    saveState();
  }, [saveState]);

  // First time the player visits the farm, the retiring farmer greets them
  useEffect(() => {
    if (currentBiome === 'clearing' && !hasFarmerRetired && !checkIsAnyPopupOpen()) {
      const timer = setTimeout(() => {
        if (!hasFarmerRetired && !checkIsAnyPopupOpen()) {
          openFarmerIntroModal();
        }
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [currentBiome, hasFarmerRetired, checkIsAnyPopupOpen, openFarmerIntroModal]);

  // Biome change handler
  const setCurrentBiome = (biome: BiomeId) => {
    setCurrentBiomeState(biome);
    sounds.setBiome(biome);
  };

  // Sync active biome music whenever currentBiome changes
  useEffect(() => {
    sounds.setBiome(currentBiome);
  }, [currentBiome]);

  // Sound toggle
  const updateSettings = (newSettings: Partial<GameSettings>) => {
    setSettings((prev) => {
      const updated = { ...prev, ...newSettings };
      if (newSettings.soundEnabled !== undefined) {
        sounds.setEnabled(newSettings.soundEnabled);
      }
      return updated;
    });
  };

  // Active biome time ticker:
  // Tracks seconds spent in each biome so corporate sponsor donations are automatically
  // allocated to the organization associated with that specific biome.
  useEffect(() => {
    const timer = setInterval(() => {
      setBiomeTimeSpent((prev) => ({
        ...prev,
        [currentBiome]: (prev[currentBiome] || 0) + 1,
      }));
    }, 1000);

    return () => clearInterval(timer);
  }, [currentBiome]);

  // Passive coin & time ticker:
  // "The more time you spend in a biome or talking to an animal, the more coins you get for the biome/animal"
  useEffect(() => {
    const timer = setInterval(() => {
      // Award passive coins based on current biome
      if (currentBiome !== 'clearing') {
        const targetCoinKey = currentBiome as keyof CoinLedger;
        setCoins((prev) => ({
          ...prev,
          [targetCoinKey]: prev[targetCoinKey] + 1,
        }));
      }

      // If active dialogue is open, extra token awarded for learning!
      if (activeDialogueAnimal) {
        const animal = ANIMALS[activeDialogueAnimal];
        if (animal && animal.biome !== 'clearing') {
          const coinKey = animal.biome as keyof CoinLedger;
          setCoins((prev) => ({
            ...prev,
            [coinKey]: prev[coinKey] + 2,
          }));
        }
      }
    }, 2500);

    return () => clearInterval(timer);
  }, [currentBiome, activeDialogueAnimal]);

  // Global flourish index (average of all biomes 0-100)
  const biomesList: BiomeId[] = ['clearing', 'forest', 'lake', 'tundra', 'grasslands', 'desert', 'reefs'];
  const globalFlourish = Math.round(
    biomesList.reduce((acc, b) => acc + (restoration[b] || 0), 0) / biomesList.length
  );

  // Total coins
  const totalCoins =
    coins.forest +
    coins.lake +
    coins.tundra +
    coins.grasslands +
    coins.desert +
    coins.reefs;

  // Donations are automatically allocated to different organizations based on time spent in that specific biome:
  // - Corporate sponsor matching rate based on time spent in that biome ($0.002/sec = $0.12/minute)
  // - Plus activity bonuses (500 biome coins = $1.00 USD)
  const getBiomeMoneyRaised = useCallback(
    (biome: BiomeId): number => {
      const timeSeconds = biomeTimeSpent[biome] || 0;
      const timeDollars = timeSeconds * 0.002;
      const coinDollars =
        biome === 'clearing'
          ? (totalCoins / 6) / 500
          : ((coins[biome as keyof CoinLedger] || 0) / 500);
      return Number((timeDollars + coinDollars).toFixed(2));
    },
    [biomeTimeSpent, coins, totalCoins]
  );

  const totalMoneyRaised = Number(
    biomesList.reduce((acc, b) => acc + getBiomeMoneyRaised(b), 0).toFixed(2)
  );

  // Backward-compatible alias for total money raised
  const donationPoolDollars = totalMoneyRaised;

  // Add coins
  const addCoins = (biome: BiomeId, amount: number) => {
    sounds.playCoin();
    if (biome === 'clearing') {
      // Distribute evenly among all biomes
      const share = Math.ceil(amount / 6);
      setCoins((prev) => ({
        forest: prev.forest + share,
        lake: prev.lake + share,
        tundra: prev.tundra + share,
        grasslands: prev.grasslands + share,
        desert: prev.desert + share,
        reefs: prev.reefs + share,
      }));
    } else {
      const key = biome as keyof CoinLedger;
      setCoins((prev) => ({
        ...prev,
        [key]: (prev[key] || 0) + amount,
      }));
    }
  };

  // Boost restoration
  const boostRestoration = useCallback((biome: BiomeId, amount: number) => {
    setRestoration((prev) => {
      const current = prev[biome] || 0;
      const questDone = questsRef.current.some((q) => q.biome === biome && q.completed);
      // Only the biome's restoration activity can push it to "restored"
      const next = Math.min(questDone ? 100 : RESTORED_LEVEL - 1, current + amount);
      return {
        ...prev,
        [biome]: next,
      };
    });
  }, []);

  // Open & Close Dialogue
  const openDialogue = useCallback((animalId: AnimalId) => {
    if (checkIsAnyPopupOpen()) return;
    sounds.playClick();
    activeDialogueAnimalRef.current = animalId;
    setActiveDialogueAnimal(animalId);
  }, [checkIsAnyPopupOpen]);

  const closeDialogue = useCallback(() => {
    activeDialogueAnimalRef.current = null;
    setActiveDialogueAnimal(null);
  }, []);

  // Quest Modals
  const openQuestModal = useCallback((actionType: Quest['actionType']) => {
    if (checkIsAnyPopupOpen()) return;
    sounds.playClick();
    activeQuestModalRef.current = actionType;
    setActiveQuestModal(actionType);
  }, [checkIsAnyPopupOpen]);

  const closeQuestModal = useCallback(() => {
    activeQuestModalRef.current = null;
    setActiveQuestModal(null);
  }, []);

  // Complete Quest
  const completeQuest = (questId: string, impactSummary: string) => {
    const quest = quests.find((q) => q.id === questId);
    if (!quest) return;
    if (quest.completed) {
      // Already rewarded (e.g. from an older save): just make sure the biome is restored
      setRestoration((prev) => ({ ...prev, [quest.biome]: 100 }));
      return;
    }

    sounds.playFanfare();
    sounds.playBloom();

    // Dynamically trigger confetti
    if (typeof window !== 'undefined') {
      import('canvas-confetti').then((confettiModule) => {
        const confetti = confettiModule.default;
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#22c55e', '#38bdf8', '#eab308', '#f97316', '#a855f7'],
        });
      });
    }

    // Mark quest completed
    setQuests((prev) =>
      prev.map((q) => (q.id === questId ? { ...q, completed: true } : q))
    );

    // Boost restoration to 100% for this biome
    setRestoration((prev) => ({
      ...prev,
      [quest.biome]: 100,
    }));

    // Reward coins
    addCoins(quest.biome, quest.rewardCoins);

    // Unlock corresponding badge
    setBadges((prev) =>
      prev.map((b) => {
        if (b.biome === quest.biome) {
          return { ...b, unlocked: true, unlockedAt: new Date().toLocaleDateString() };
        }
        return b;
      })
    );

    // Add action record
    const newAction: ActionRecord = {
      id: `act_${Date.now()}`,
      title: quest.title,
      type: quest.actionType,
      biome: quest.biome,
      timestamp: new Date().toLocaleString(),
      impactMetrics: impactSummary,
    };
    setActions((prev) => [newAction, ...prev]);

    setNotification(`🎉 Quest Completed! +${quest.rewardCoins} Coins & ${quest.biome.toUpperCase()} Biome Flourished to 100%!`);
    setTimeout(() => setNotification(null), 5000);
  };

  // Check for World Flourish 100% completion badge
  useEffect(() => {
    if (globalFlourish >= 100) {
      setBadges((prev) =>
        prev.map((b) => {
          if (b.id === 'badge_world_flourish' && !b.unlocked) {
            sounds.playFanfare();
            return { ...b, unlocked: true, unlockedAt: new Date().toLocaleDateString() };
          }
          return b;
        })
      );
    }
  }, [globalFlourish]);

  // Dummy Ad Sponsor Boost:
  // "Ads at the bottom to pay for stuff. Dummy ads for demo if not approved"
  const triggerAdBoost = (sponsorName: string) => {
    sounds.playCoin();
    sounds.playBloom();

    const currentOrGeneral = currentBiome === 'clearing' ? 'grasslands' : currentBiome;
    addCoins(currentOrGeneral, 150);
    boostRestoration(currentOrGeneral, 20);

    const targetOrg = CHARITIES.find((c) => c.biome === currentOrGeneral);
    const orgLabel = targetOrg ? targetOrg.name : 'Conservation Partners';
    setNotification(`🌟 Sponsored by ${sponsorName}! +150 Biome Coins & +$0.30 automatically allocated to ${orgLabel}!`);
    setTimeout(() => setNotification(null), 4500);
  };

  // Maturation ticker: monitors crops and matures baby sprouts after 20 minutes (1,200,000 ms)
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      setCropPlots((prev) => {
        let changed = false;
        const next = { ...prev };
        (Object.keys(next) as Array<FarmCropBiome>).forEach((b) => {
          const plot = next[b];
          if (!plot.planted) {
            if (plot.status !== 'empty') {
              next[b] = { ...plot, status: 'empty', plantedAt: undefined };
              changed = true;
            }
            return;
          }
          const isRestored = (restoration[b] || 0) >= 80;
          if (isRestored) {
            if (plot.status === 'growing' && plot.plantedAt) {
              if (now - plot.plantedAt >= plot.growDurationMs) {
                next[b] = { ...plot, status: 'grown', plantedAt: undefined };
                changed = true;
              }
            } else if (plot.status === 'crisis' || plot.status === 'empty') {
              next[b] = { ...plot, status: 'grown' };
              changed = true;
            }
          } else if (!isRestored && plot.status !== 'growing') {
            if (plot.status !== 'crisis') {
              next[b] = { ...plot, status: 'crisis' };
              changed = true;
            }
          }
        });
        return changed ? next : prev;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [restoration]);

  // Harvest fixed crop: produces grown crop and re-plants baby sprout that takes 20 mins to grow
  const harvestCrop = useCallback((biome: FarmCropBiome): boolean => {
    const isRestored = (restoration[biome] || 0) >= 80;
    const currentPlot = cropPlots[biome];
    if (!currentPlot?.planted || !isRestored || currentPlot.status === 'growing' || currentPlot.status === 'empty') {
      return false;
    }

    sounds.playBloom();
    const crop = FARM_CROPS[biome];
    const now = Date.now();

    // Map biome to player crop inventory
    const biomeToCropKey: Record<FarmCropBiome, CropInventoryKey> = {
      grasslands: 'wheat',
      lake: 'corn',
      desert: 'melon',
      forest: 'coffee_beans',
      tundra: 'wheat',
      reefs: 'sunflower',
    };
    const cKey = biomeToCropKey[biome];
    if (cKey) {
      setCropInventory((prev) => ({
        ...prev,
        [cKey]: (prev[cKey] || 0) + 1,
      }));
    }

    setCropPlots((prev) => ({
      ...prev,
      [biome]: {
        ...prev[biome],
        status: 'growing',
        plantedAt: now,
        harvestCount: (prev[biome]?.harvestCount || 0) + 1,
      },
    }));

    setNotification(`🌾 Bountiful Harvest: Collected 1x ${crop.name}! Sell it to earn cash.`);
    setTimeout(() => setNotification(null), 4000);

    return true;
  }, [restoration, cropPlots]);

  const fixCrop = useCallback((biome: FarmCropBiome) => {
    sounds.playBloom();
    boostRestoration(biome, 100);
    setCropPlots((prev) => ({
      ...prev,
      [biome]: {
        ...prev[biome],
        planted: true,
        status: 'grown',
        plantedAt: undefined,
      },
    }));
    const crop = FARM_CROPS[biome];
    setNotification(`✨ ${crop.name} has been restored! The crop is flourishing and ready for harvest.`);
    setTimeout(() => setNotification(null), 4000);
  }, [boostRestoration]);

  const forceGrowCrop = useCallback((biome: FarmCropBiome) => {
    if (!cropPlots[biome]?.planted) return;
    sounds.playBloom();
    setCropPlots((prev) => ({
      ...prev,
      [biome]: {
        ...prev[biome],
        status: 'grown',
        plantedAt: undefined,
      },
    }));
    const crop = FARM_CROPS[biome];
    setNotification(`🌱 Baby sprouts for ${crop.name} have matured into full harvest!`);
    setTimeout(() => setNotification(null), 4000);
  }, [cropPlots]);

  // Eco-windmill boost: shaves `ms` off the remaining grow time of every restored, growing crop.
  // Returns how many crops were boosted.
  const boostGrowingCrops = useCallback((ms: number): number => {
    const isBoostable = (b: FarmCropBiome, plot: CropPlotState) =>
      Boolean(plot.planted) && (restoration[b] || 0) >= 80 && plot.status === 'growing' && Boolean(plot.plantedAt);

    const boostedCount = (Object.keys(cropPlots) as Array<FarmCropBiome>)
      .filter((b) => isBoostable(b, cropPlots[b])).length;
    if (boostedCount === 0) return 0;

    setCropPlots((prev) => {
      const next = { ...prev };
      (Object.keys(next) as Array<FarmCropBiome>).forEach((b) => {
        const plot = next[b];
        if (isBoostable(b, plot)) {
          next[b] = { ...plot, plantedAt: (plot.plantedAt as number) - ms };
        }
      });
      return next;
    });
    setNotification(`💨 Eco-Windmill boost! ${boostedCount} growing crop${boostedCount === 1 ? '' : 's'} ${boostedCount === 1 ? 'is' : 'are'} now ${Math.round(ms / 1000)}s closer to harvest.`);
    setTimeout(() => setNotification(null), 3000);
    return boostedCount;
  }, [restoration, cropPlots]);

  // Town Economy Methods
  const addTownMoney = useCallback((amount: number) => {
    sounds.playCoin();
    setTownMoney((prev) => prev + amount);
  }, []);

  const spendTownMoney = useCallback((amount: number): boolean => {
    if (townMoney < amount) {
      sounds.playBuzzer();
      return false;
    }
    sounds.playCoin();
    setTownMoney((prev) => prev - amount);
    return true;
  }, [townMoney]);

  const addCropToInventory = useCallback((cropKey: CropInventoryKey, count: number = 1) => {
    setCropInventory((prev) => ({
      ...prev,
      [cropKey]: (prev[cropKey] || 0) + count,
    }));
  }, []);

  const removeCropFromInventory = useCallback((cropKey: CropInventoryKey, count: number = 1): boolean => {
    if ((cropInventory[cropKey] || 0) < count) return false;
    setCropInventory((prev) => ({
      ...prev,
      [cropKey]: Math.max(0, (prev[cropKey] || 0) - count),
    }));
    return true;
  }, [cropInventory]);

  const testHarvestCrop = useCallback((cropKey: CropInventoryKey) => {
    sounds.playBloom();
    setCropInventory((prev) => ({
      ...prev,
      [cropKey]: (prev[cropKey] || 0) + 1,
    }));
    const cropNames: Record<CropInventoryKey, string> = {
      wheat: 'Glacial Winter Wheat',
      coffee_beans: 'Canopy Coffee Beans',
      corn: 'Golden Sweet Corn',
      sunflower: 'Giant Sunflowers',
      melon: 'Arid Sugar Melons',
      rice: 'Coastal Tidal Rice',
    };
    setNotification(`🧪 Harvested 1x ${cropNames[cropKey]}! Added to Inventory.`);
    setTimeout(() => setNotification(null), 3000);
  }, []);

  const testHarvestAllCrops = useCallback(() => {
    sounds.playFanfare();
    setCropInventory((prev) => ({
      wheat: prev.wheat + 1,
      coffee_beans: prev.coffee_beans + 1,
      corn: prev.corn + 1,
      sunflower: prev.sunflower + 1,
      melon: prev.melon + 1,
      rice: prev.rice + 1,
    }));
    setNotification(`🎉 Harvested 1x of ALL 6 crops! Added to Inventory.`);
    setTimeout(() => setNotification(null), 3500);
  }, []);

  const townFoodSupplyPercent = Math.min(100, Math.round(townFoodSupply.totalSupplied * 5));

  const sellWheatToBakery = useCallback((count: number = 1): boolean => {
    if (cropInventory.wheat < count) return false;
    setCropInventory((prev) => ({ ...prev, wheat: prev.wheat - count }));
    const earned = count * 15;
    setTownMoney((prev) => prev + earned);
    setTownFoodSupply((prev) => ({
      ...prev,
      wheat: prev.wheat + count,
      breadBaked: prev.breadBaked + count,
      totalSupplied: prev.totalSupplied + count,
    }));
    sounds.playCoin();
    setNotification(`🥖 Bakery: Sold ${count}x Wheat for $${earned}! Baker Pierre baked ${count} warm fresh loaves!`);
    setTimeout(() => setNotification(null), 4000);
    return true;
  }, [cropInventory.wheat]);

  const sellCoffeeToCafe = useCallback((count: number = 1): boolean => {
    if (cropInventory.coffee_beans < count) return false;
    setCropInventory((prev) => ({ ...prev, coffee_beans: prev.coffee_beans - count }));
    const earned = count * 18;
    setTownMoney((prev) => prev + earned);
    setTownFoodSupply((prev) => ({
      ...prev,
      coffee_beans: prev.coffee_beans + count,
      coffeeBrewed: prev.coffeeBrewed + count,
      totalSupplied: prev.totalSupplied + count,
    }));
    sounds.playCoin();
    setNotification(`☕ Coffee Shop: Sold ${count}x Coffee Beans for $${earned}! Barista Maya brewed ${count} fresh cups of espresso!`);
    setTimeout(() => setNotification(null), 4000);
    return true;
  }, [cropInventory.coffee_beans]);

  const sellProduceToGrocer = useCallback((cropKey: 'corn' | 'sunflower' | 'melon' | 'rice', count: number = 1): boolean => {
    if ((cropInventory[cropKey] || 0) < count) return false;
    const prices: Record<string, number> = {
      corn: 12,
      sunflower: 12,
      melon: 15,
      rice: 14,
    };
    const earned = count * (prices[cropKey] || 12);
    setCropInventory((prev) => ({ ...prev, [cropKey]: prev[cropKey] - count }));
    setTownMoney((prev) => prev + earned);
    setTownFoodSupply((prev) => ({
      ...prev,
      [cropKey]: prev[cropKey] + count,
      groceriesStocked: prev.groceriesStocked + count,
      totalSupplied: prev.totalSupplied + count,
    }));
    sounds.playCoin();
    setNotification(`🛒 Grocer: Sold ${count}x ${cropKey} for $${earned}! Arthur restocked the grocery shelves!`);
    setTimeout(() => setNotification(null), 4000);
    return true;
  }, [cropInventory]);

  const sellToDiner = useCallback((cropKey: 'corn' | 'sunflower' | 'melon' | 'rice' | 'wheat', count: number = 1): boolean => {
    if ((cropInventory[cropKey] || 0) < count) return false;
    const prices: Record<string, number> = {
      corn: 14,
      sunflower: 13,
      melon: 16,
      rice: 15,
      wheat: 15,
    };
    const meals: Record<string, string> = {
      corn: 'Golden Corn Chowder',
      sunflower: 'Sunflower Crunch Bowl',
      melon: 'Sweet Melon Parfait',
      rice: 'Savory Coastal Rice Skillet',
      wheat: 'Fluffy Country Flapjacks',
    };
    const earned = count * (prices[cropKey] || 14);
    setCropInventory((prev) => ({ ...prev, [cropKey]: prev[cropKey] - count }));
    setTownMoney((prev) => prev + earned);
    setTownFoodSupply((prev) => ({
      ...prev,
      [cropKey]: prev[cropKey] + count,
      mealsServed: prev.mealsServed + count,
      totalSupplied: prev.totalSupplied + count,
    }));
    sounds.playCoin();
    setNotification(`🍳 Diner: Sold ${count}x ${cropKey} for $${earned}! Chef Rosie cooked ${count}x ${meals[cropKey]}!`);
    setTimeout(() => setNotification(null), 4000);
    return true;
  }, [cropInventory]);

  const sellCropToFarm = useCallback((cropKey: CropInventoryKey, count: number = 1): boolean => {
    if ((cropInventory[cropKey] || 0) < count) return false;
    const prices: Record<CropInventoryKey, number> = {
      wheat: 15,
      corn: 12,
      coffee_beans: 18,
      sunflower: 13,
      melon: 16,
      rice: 15,
    };
    const labels: Record<CropInventoryKey, string> = {
      wheat: 'Winter Wheat',
      corn: 'Sweet Corn',
      coffee_beans: 'Coffee Beans',
      sunflower: 'Sunflowers',
      melon: 'Sugar Melons',
      rice: 'Tidal Rice',
    };
    const earned = count * prices[cropKey];
    setCropInventory((prev) => ({ ...prev, [cropKey]: prev[cropKey] - count }));
    setTownMoney((prev) => prev + earned);
    sounds.playCoin();
    setNotification(`🌾 Farm Barn: Sold ${count}x ${labels[cropKey]} for $${earned}!`);
    setTimeout(() => setNotification(null), 4000);
    return true;
  }, [cropInventory]);

  const sellSunflowersToFlorist = useCallback((count: number = 1): boolean => {
    if ((cropInventory.sunflower || 0) < count) return false;
    const earned = count * 16;
    setCropInventory((prev) => ({ ...prev, sunflower: prev.sunflower - count }));
    setTownMoney((prev) => prev + earned);
    setTownFoodSupply((prev) => ({
      ...prev,
      sunflower: prev.sunflower + count,
      flowersSold: (prev.flowersSold || 0) + count,
      totalSupplied: prev.totalSupplied + count,
    }));
    sounds.playCoin();
    setNotification(`🌻 Florist: Sold ${count}x Sunflowers for $${earned}! Flora arranged fresh bouquets!`);
    setTimeout(() => setNotification(null), 4000);
    return true;
  }, [cropInventory]);

  // A crop can grow once it is planted and its biome has been restored (>= 80)
  const canCropGrow = useCallback((biome: FarmCropBiome): boolean => {
    return Boolean(cropPlots[biome]?.planted) && (restoration[biome] || 0) >= RESTORED_LEVEL;
  }, [cropPlots, restoration]);

  // The path to a biome exists only if that biome's seed is planted on the farm
  const isBiomePathUnlocked = useCallback((biome: BiomeId): boolean => {
    if (biome === 'town' || biome === 'clearing') return true;
    return Boolean(cropPlots[biome as FarmCropBiome]?.planted);
  }, [cropPlots]);

  const buyCropSeed = useCallback((biome: FarmCropBiome): boolean => {
    const seed = CROP_SEED_CATALOG.find((s) => s.biome === biome);
    if (!seed) return false;
    if (cropPlots[biome]?.planted || ownedSeeds[biome]) {
      setNotification(`✓ You already have ${seed.name}!`);
      setTimeout(() => setNotification(null), 3000);
      return false;
    }
    if (!canCropGrow(seed.precedingBiome)) {
      sounds.playBuzzer();
      setNotification(`🔒 Restore ${seed.precedingCropName} first so it can grow before buying ${seed.name}!`);
      setTimeout(() => setNotification(null), 4000);
      return false;
    }
    if (townMoney < seed.cost) {
      sounds.playBuzzer();
      setNotification(`❌ Insufficient funds! You need $${seed.cost} to buy ${seed.name}.`);
      setTimeout(() => setNotification(null), 3500);
      return false;
    }

    sounds.playCoin();
    sounds.playFanfare();
    setTownMoney((prev) => prev - seed.cost);
    setOwnedSeeds((prev) => ({ ...prev, [biome]: true }));
    setNotification(`🌱 Bought ${seed.name}! Visit the Central Farm and click the empty plot to plant it.`);
    setTimeout(() => setNotification(null), 4500);
    return true;
  }, [cropPlots, ownedSeeds, canCropGrow, townMoney]);

  const plantCropSeed = useCallback((biome: FarmCropBiome): boolean => {
    if (cropPlots[biome]?.planted) return false;
    if (!ownedSeeds[biome]) {
      sounds.playBuzzer();
      setNotification(`🛒 Buy seeds for ${FARM_CROPS[biome].name} at Oakvale Farm Supply first!`);
      setTimeout(() => setNotification(null), 3500);
      return false;
    }

    sounds.playBloom();
    const isRestored = (restoration[biome] || 0) >= RESTORED_LEVEL;
    setCropPlots((prev) => ({
      ...prev,
      [biome]: {
        ...prev[biome],
        planted: true,
        status: isRestored ? 'grown' : 'crisis',
        plantedAt: undefined,
      },
    }));
    const crop = FARM_CROPS[biome];
    setNotification(`🌱 Planted ${crop.name}! The path to ${crop.biomeDisplayName || biome} is now open!`);
    setTimeout(() => setNotification(null), 4500);
    return true;
  }, [cropPlots, ownedSeeds, restoration]);

  const resetGame = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      console.error(e);
    }
    setRestoration(defaultRestoration);
    setCoins(defaultCoins);
    setBiomeTimeSpent(defaultBiomeTimeSpent);
    setQuests(INITIAL_QUESTS);
    setBadges(INITIAL_BADGES);
    setActions([]);
    setCropPlots(defaultCropPlots);
    setIsNemoGuidedHome(false);
    setHasInteractedWithMarlin(false);
    setHasFarmerRetired(false);
    isFarmerIntroOpenRef.current = false;
    setIsFarmerIntroOpenState(false);
    isFarmerConsultOpenRef.current = false;
    setIsFarmerConsultOpenState(false);
    setTownMoney(20);
    setCropInventory(defaultInventory);
    setTownFoodSupply(defaultTownFoodSupply);
    setOwnedSeeds({});
    setCurrentBiomeState('town');
    sounds.playBloom();
    setNotification('Game progress successfully reset to beginning! Welcome to Oakvale Town.');
    setTimeout(() => setNotification(null), 4000);
  };

  return (
    <GameStateContext.Provider
      value={{
        currentBiome,
        setCurrentBiome,
        restoration,
        globalFlourish,
        coins,
        totalCoins,
        biomeTimeSpent,
        getBiomeMoneyRaised,
        totalMoneyRaised,
        donationPoolDollars,
        quests,
        badges,
        actions,
        activeDialogueAnimal,
        openDialogue,
        closeDialogue,
        activeQuestModal,
        openQuestModal,
        closeQuestModal,
        completeQuest,
        addCoins,
        boostRestoration,
        triggerAdBoost,
        settings,
        updateSettings,
        isProfileOpen,
        setIsProfileOpen,
        profileInitialTab,
        openProfileOnDonations,
        isQuestsOpen,
        setIsQuestsOpen,
        isSettingsOpen,
        setIsSettingsOpen,
        isHelpOpen,
        setIsHelpOpen,
        activeCropModal,
        openCropModal,
        closeCropModal,
        cropPlots,
        harvestCrop,
        fixCrop,
        forceGrowCrop,
        boostGrowingCrops,
        isPremiseOpen,
        setIsPremiseOpen,
        openPremiseModal,
        closePremiseModal,
        isNemoModalOpen,
        setIsNemoModalOpen,
        openNemoModal,
        closeNemoModal,
        isNemoGuidedHome,
        guideNemoHome,
        hasInteractedWithMarlin,
        setHasInteractedWithMarlin,
        hasFarmerRetired,
        isFarmerIntroOpen,
        openFarmerIntroModal,
        closeFarmerIntroModal,
        retireFarmerToTown,
        isFarmerConsultOpen,
        openFarmerConsultModal,
        closeFarmerConsultModal,
        isAnyPopupOpen,
        notification,
        setNotification,
        resetGame,

        // Town economy & shops
        townMoney,
        addTownMoney,
        spendTownMoney,
        cropInventory,
        addCropToInventory,
        removeCropFromInventory,
        testHarvestCrop,
        testHarvestAllCrops,
        townFoodSupply,
        townFoodSupplyPercent,
        sellWheatToBakery,
        sellCoffeeToCafe,
        sellProduceToGrocer,
        sellToDiner,
        sellSunflowersToFlorist,
        sellCropToFarm,
        isBarnModalOpen,
        setIsBarnModalOpen,
        activeTownBuilding,
        openTownBuilding,
        closeTownBuilding,
        ownedSeeds,
        canCropGrow,
        isBiomePathUnlocked,
        buyCropSeed,
        plantCropSeed,
      }}
    >
      {children}
    </GameStateContext.Provider>
  );
}

export function useGameState() {
  const context = useContext(GameStateContext);
  if (!context) {
    throw new Error('useGameState must be used within a GameStateProvider');
  }
  return context;
}
