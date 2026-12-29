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
  FarmSupplyTab,
  CharacterConfig,
} from '@/types/game';
import { ANIMALS, INITIAL_BADGES, INITIAL_QUESTS, FARM_CROPS } from '@/data/animals';
import { FARMER_INTRO_DIALOGUES, GRANDMA_DIALOGUES, getGrandmaDialogues } from '@/data/dialogues';
import { sounds } from '@/utils/soundEffects';
import { DEFAULT_CHARACTER_CONFIG, composeCharacterDataUrl } from '@/utils/characterSprite';

import {
  CROP_SELL_PRICES,
  COFFEE_BEAN_PRICE,
  COFFEE_CUP_PRICE,
  CROP_PROGRESSION_ORDER,
  CROP_SEED_CATALOG,
  CROP_UPGRADE_CATALOG,
  GameStateContextType,
  defaultCoins,
  defaultRestoration,
  defaultCropPlots,
  defaultBiomeTimeSpent,
  defaultInventory,
  defaultTownFoodSupply,
  STORAGE_KEY,
  RESTORED_LEVEL,
  capUntilQuestDone,
} from './gameStateDefaults';

export { CROP_SELL_PRICES, COFFEE_BEAN_PRICE, COFFEE_CUP_PRICE, CROP_PROGRESSION_ORDER, CROP_SEED_CATALOG, CROP_UPGRADE_CATALOG };

const GameStateContext = createContext<GameStateContextType | undefined>(undefined);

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
  const [townMoney, setTownMoney] = useState<number>(0);
  const [cropInventory, setCropInventory] = useState<CropInventory>(defaultInventory);
  const [townFoodSupply, setTownFoodSupply] = useState<TownFoodSupply>(defaultTownFoodSupply);
  const [ownedSeeds, setOwnedSeeds] = useState<Partial<Record<FarmCropBiome, boolean>>>({});
  const [ownedUpgrades, setOwnedUpgrades] = useState<Partial<Record<FarmCropBiome, boolean>>>({});
  const [farmSupplyTab, setFarmSupplyTab] = useState<FarmSupplyTab>('upgrades');
  const [speedBoostUntil, setSpeedBoostUntil] = useState<number | null>(null);
  const [activeTownBuilding, setActiveTownBuildingState] = useState<TownBuildingId | null>(null);

  // Modals
  const [isProfileOpen, setIsProfileOpenState] = useState(false);
  const [profileInitialTab, setProfileInitialTab] = useState<'coins' | 'badges' | 'donations' | 'actions'>('coins');
  const [isQuestsOpen, setIsQuestsOpenState] = useState(false);
  const [isSettingsOpen, setIsSettingsOpenState] = useState(false);
  const [isHelpOpen, setIsHelpOpenState] = useState(false);
  const [activeCropModal, setActiveCropModalState] = useState<FarmCropBiome | null>(null);
  const [isPremiseOpen, setIsPremiseOpenState] = useState(false);
  const [isPipModalOpen, setIsPipModalOpenState] = useState(false);
  const [isInventoryOpen, setIsInventoryOpenState] = useState(false);
  const [isTestHarvestOpen, setIsTestHarvestOpen] = useState(false);
  const [isAdInfoOpen, setIsAdInfoOpen] = useState(false);
  const [isPipGuidedHome, setIsPipGuidedHome] = useState(false);
  const [hasInteractedWithKoa, setHasInteractedWithKoa] = useState(false);
  const [hasFarmerRetired, setHasFarmerRetired] = useState(false);
  const [hasCompletedFarmerIntro, setHasCompletedFarmerIntro] = useState(false);
  const [farmerIntroStep, setFarmerIntroStep] = useState<number>(0);
  const [isFarmerIntroOpen, setIsFarmerIntroOpenState] = useState(false);
  const [isFarmerConsultOpen, setIsFarmerConsultOpenState] = useState(false);
  const [grandmaDialogStep, setGrandmaDialogStep] = useState<number>(0);
  const [grandmaCookieGiven, setGrandmaCookieGiven] = useState<boolean>(false);
  const [hasTalkedToGrandma, setHasTalkedToGrandma] = useState<boolean>(false);
  const [isGrandmaBarnabyMode, setIsGrandmaBarnabyMode] = useState<boolean>(false);
  const [characterConfig, setCharacterConfig] = useState<CharacterConfig>(DEFAULT_CHARACTER_CONFIG);
  const [customCharacterDataUrl, setCustomCharacterDataUrl] = useState<string | null>(null);
  const [customCharacterBlinkDataUrl, setCustomCharacterBlinkDataUrl] = useState<string | null>(null);
  const [hasPickedCharacter, setHasPickedCharacter] = useState(false);
  const [isCharacterPickerOpen, setIsCharacterPickerOpenState] = useState(false);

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
  const isPipModalOpenRef = useRef(false);
  const hasFarmerRetiredRef = useRef(false);
  const hasCompletedFarmerIntroRef = useRef(false);
  const farmerIntroStepRef = useRef(0);
  const isFarmerIntroOpenRef = useRef(false);
  const isFarmerConsultOpenRef = useRef(false);
  const grandmaDialogStepRef = useRef(0);
  const grandmaCookieGivenRef = useRef(false);
  const hasTalkedToGrandmaRef = useRef(false);
  const isGrandmaBarnabyModeRef = useRef(false);
  const isInventoryOpenRef = useRef(false);
  const isCharacterPickerOpenRef = useRef(false);
  const isTestHarvestOpenRef = useRef(false);
  const isAdInfoOpenRef = useRef(false);

  activeDialogueAnimalRef.current = activeDialogueAnimal;
  activeQuestModalRef.current = activeQuestModal;
  activeCropModalRef.current = activeCropModal;
  activeTownBuildingRef.current = activeTownBuilding;
  isProfileOpenRef.current = isProfileOpen;
  isQuestsOpenRef.current = isQuestsOpen;
  isSettingsOpenRef.current = isSettingsOpen;
  isHelpOpenRef.current = isHelpOpen;
  isPremiseOpenRef.current = isPremiseOpen;
  isPipModalOpenRef.current = isPipModalOpen;
  hasFarmerRetiredRef.current = hasFarmerRetired;
  hasCompletedFarmerIntroRef.current = hasCompletedFarmerIntro;
  farmerIntroStepRef.current = farmerIntroStep;
  isFarmerIntroOpenRef.current = isFarmerIntroOpen;
  isFarmerConsultOpenRef.current = isFarmerConsultOpen;
  grandmaDialogStepRef.current = grandmaDialogStep;
  grandmaCookieGivenRef.current = grandmaCookieGiven;
  hasTalkedToGrandmaRef.current = hasTalkedToGrandma;
  isGrandmaBarnabyModeRef.current = isGrandmaBarnabyMode;
  isInventoryOpenRef.current = isInventoryOpen;
  isCharacterPickerOpenRef.current = isCharacterPickerOpen;
  isTestHarvestOpenRef.current = isTestHarvestOpen;
  isAdInfoOpenRef.current = isAdInfoOpen;

  const checkIsFarmerIntroBlocking = useCallback(() => {
    if (!isFarmerIntroOpenRef.current) return false;
    const hasButtons = hasCompletedFarmerIntroRef.current;
    const isAtEnd = farmerIntroStepRef.current >= FARMER_INTRO_DIALOGUES.length - 1;
    return hasButtons || !isAtEnd;
  }, []);

  const checkIsGrandmaBlocking = useCallback(() => {
    if (activeTownBuildingRef.current !== 'grandma') return false;
    const totalLines = getGrandmaDialogues(isGrandmaBarnabyModeRef.current).length;
    const isAtEnd = grandmaDialogStepRef.current >= totalLines - 1;
    const hasMoneyButton = !isGrandmaBarnabyModeRef.current && !grandmaCookieGivenRef.current && isAtEnd;
    return hasMoneyButton || !isAtEnd;
  }, []);

  const checkIsAnyPopupOpen = useCallback(() => {
    return Boolean(
      activeDialogueAnimalRef.current ||
      activeQuestModalRef.current ||
      activeCropModalRef.current ||
      (activeTownBuildingRef.current && activeTownBuildingRef.current !== 'grandma') ||
      checkIsGrandmaBlocking() ||
      isProfileOpenRef.current ||
      isQuestsOpenRef.current ||
      isSettingsOpenRef.current ||
      isHelpOpenRef.current ||
      isPremiseOpenRef.current ||
      isPipModalOpenRef.current ||
      checkIsFarmerIntroBlocking() ||
      isFarmerConsultOpenRef.current ||
      isInventoryOpenRef.current ||
      isCharacterPickerOpenRef.current ||
      isTestHarvestOpenRef.current ||
      isAdInfoOpenRef.current
    );
  }, [checkIsFarmerIntroBlocking, checkIsGrandmaBlocking]);

  const dismissNonBlockingPopups = useCallback(() => {
    if (activeTownBuildingRef.current === 'grandma' && !checkIsGrandmaBlocking()) {
      activeTownBuildingRef.current = null;
      setActiveTownBuildingState(null);
    }
    if (isFarmerIntroOpenRef.current && !checkIsFarmerIntroBlocking()) {
      isFarmerIntroOpenRef.current = false;
      setIsFarmerIntroOpenState(false);
    }
  }, [checkIsFarmerIntroBlocking, checkIsGrandmaBlocking]);

  const grandmaTotalLines = getGrandmaDialogues(isGrandmaBarnabyMode).length;
  const isGrandmaBlocking =
    activeTownBuilding === 'grandma' &&
    ((!isGrandmaBarnabyMode && !grandmaCookieGiven && grandmaDialogStep >= grandmaTotalLines - 1) ||
      grandmaDialogStep < grandmaTotalLines - 1);

  const isFarmerIntroBlocking =
    isFarmerIntroOpen &&
    (hasCompletedFarmerIntro || farmerIntroStep < FARMER_INTRO_DIALOGUES.length - 1);

  const isNonShopPopupOpen = Boolean(
    activeDialogueAnimal ||
    activeQuestModal ||
    activeCropModal ||
    activeTownBuilding === 'grandma' ||
    isProfileOpen ||
    isQuestsOpen ||
    isSettingsOpen ||
    isHelpOpen ||
    isPremiseOpen ||
    isPipModalOpen ||
    isFarmerIntroOpen ||
    isFarmerConsultOpen ||
    isInventoryOpen ||
    isCharacterPickerOpen ||
    isTestHarvestOpen ||
    isAdInfoOpen
  );

  const isBlockingNonShopPopupOpen = Boolean(
    activeDialogueAnimal ||
    activeQuestModal ||
    activeCropModal ||
    isGrandmaBlocking ||
    isProfileOpen ||
    isQuestsOpen ||
    isSettingsOpen ||
    isHelpOpen ||
    isPremiseOpen ||
    isPipModalOpen ||
    isFarmerIntroBlocking ||
    isFarmerConsultOpen ||
    isInventoryOpen ||
    isCharacterPickerOpen ||
    isTestHarvestOpen ||
    isAdInfoOpen
  );

  const isAnyPopupOpen = Boolean(
    isNonShopPopupOpen ||
    activeTownBuilding
  );

  const isMovementBlocked = Boolean(
    isBlockingNonShopPopupOpen ||
    (activeTownBuilding && activeTownBuilding !== 'grandma')
  );

  const completeGrandmaIntro = useCallback(() => {
    if (hasTalkedToGrandmaRef.current) return;
    hasTalkedToGrandmaRef.current = true;
    setHasTalkedToGrandma(true);
    sounds.playBloom();
    setNotification('Central Farm unlocked! Head east down Main Street to visit the farm.');
    setTimeout(() => setNotification(null), 4500);
  }, []);

  const openTownBuilding = useCallback((building: TownBuildingId) => {
    if (checkIsAnyPopupOpen()) return;
    if (building === 'grandma' && activeTownBuildingRef.current === 'grandma') return;
    dismissNonBlockingPopups();
    sounds.playClick();
    if (building === 'grandma') {
      const barnabyMode = hasTalkedToGrandmaRef.current;
      isGrandmaBarnabyModeRef.current = barnabyMode;
      setIsGrandmaBarnabyMode(barnabyMode);
      grandmaDialogStepRef.current = 0;
      setGrandmaDialogStep(0);
      if (!barnabyMode && GRANDMA_DIALOGUES.length <= 1) {
        completeGrandmaIntro();
      }
    }
    activeTownBuildingRef.current = building;
    setActiveTownBuildingState(building);
  }, [checkIsAnyPopupOpen, dismissNonBlockingPopups, completeGrandmaIntro]);

  const openFarmSupply = useCallback((tab: FarmSupplyTab = 'upgrades') => {
    sounds.playClick();
    setFarmSupplyTab(tab);
    setCurrentBiomeState('town');
    sounds.setBiome('town');
    activeTownBuildingRef.current = 'farm_supply';
    setActiveTownBuildingState('farm_supply');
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
    dismissNonBlockingPopups();
    sounds.playClick();
    activeCropModalRef.current = biome;
    setActiveCropModalState(biome);
  }, [checkIsAnyPopupOpen, dismissNonBlockingPopups]);

  const closeCropModal = useCallback(() => {
    activeCropModalRef.current = null;
    setActiveCropModalState(null);
  }, []);

  const setIsPremiseOpen = useCallback((open: boolean) => {
    if (open) {
      if (checkIsAnyPopupOpen()) return;
      dismissNonBlockingPopups();
      sounds.playClick();
      isPremiseOpenRef.current = true;
      setIsPremiseOpenState(true);
    } else {
      isPremiseOpenRef.current = false;
      setIsPremiseOpenState(false);
    }
  }, [checkIsAnyPopupOpen, dismissNonBlockingPopups]);

  const openPremiseModal = useCallback(() => {
    setIsPremiseOpen(true);
  }, [setIsPremiseOpen]);

  const closePremiseModal = useCallback(() => {
    setIsPremiseOpen(false);
  }, [setIsPremiseOpen]);

  const setIsProfileOpen = useCallback((open: boolean) => {
    if (open) {
      if (checkIsAnyPopupOpen()) return;
      dismissNonBlockingPopups();
      sounds.playClick();
      setProfileInitialTab('coins');
      isProfileOpenRef.current = true;
      setIsProfileOpenState(true);
    } else {
      isProfileOpenRef.current = false;
      setIsProfileOpenState(false);
    }
  }, [checkIsAnyPopupOpen, dismissNonBlockingPopups]);

  const openProfileOnDonations = useCallback(() => {
    if (checkIsAnyPopupOpen()) return;
    dismissNonBlockingPopups();
    sounds.playClick();
    setProfileInitialTab('donations');
    isProfileOpenRef.current = true;
    setIsProfileOpenState(true);
  }, [checkIsAnyPopupOpen, dismissNonBlockingPopups]);

  const setIsQuestsOpen = useCallback((open: boolean) => {
    if (open) {
      if (checkIsAnyPopupOpen()) return;
      dismissNonBlockingPopups();
      sounds.playClick();
      isQuestsOpenRef.current = true;
      setIsQuestsOpenState(true);
    } else {
      isQuestsOpenRef.current = false;
      setIsQuestsOpenState(false);
    }
  }, [checkIsAnyPopupOpen, dismissNonBlockingPopups]);

  const setIsSettingsOpen = useCallback((open: boolean) => {
    if (open) {
      if (checkIsAnyPopupOpen()) return;
      dismissNonBlockingPopups();
      sounds.playClick();
      isSettingsOpenRef.current = true;
      setIsSettingsOpenState(true);
    } else {
      isSettingsOpenRef.current = false;
      setIsSettingsOpenState(false);
    }
  }, [checkIsAnyPopupOpen, dismissNonBlockingPopups]);

  const setIsInventoryOpen = useCallback((open: boolean) => {
    if (open) {
      if (checkIsAnyPopupOpen()) return;
      dismissNonBlockingPopups();
      sounds.playClick();
      isInventoryOpenRef.current = true;
      setIsInventoryOpenState(true);
    } else {
      isInventoryOpenRef.current = false;
      setIsInventoryOpenState(false);
    }
  }, [checkIsAnyPopupOpen, dismissNonBlockingPopups]);

  const setIsHelpOpen = useCallback((open: boolean) => {
    if (open) {
      if (checkIsAnyPopupOpen()) return;
      dismissNonBlockingPopups();
      sounds.playClick();
      isHelpOpenRef.current = true;
      setIsHelpOpenState(true);
    } else {
      isHelpOpenRef.current = false;
      setIsHelpOpenState(false);
    }
  }, [checkIsAnyPopupOpen, dismissNonBlockingPopups]);

  const openPipModal = useCallback(() => {
    if (checkIsAnyPopupOpen()) return;
    dismissNonBlockingPopups();
    sounds.playBubble();
    isPipModalOpenRef.current = true;
    setIsPipModalOpenState(true);
  }, [checkIsAnyPopupOpen, dismissNonBlockingPopups]);

  const closePipModal = useCallback(() => {
    isPipModalOpenRef.current = false;
    setIsPipModalOpenState(false);
  }, []);

  const openFarmerIntroModal = useCallback(() => {
    if (checkIsAnyPopupOpen()) return;
    if (isFarmerIntroOpenRef.current) return;
    dismissNonBlockingPopups();
    sounds.playClick();
    farmerIntroStepRef.current = 0;
    setFarmerIntroStep(0);
    isFarmerIntroOpenRef.current = true;
    setIsFarmerIntroOpenState(true);
  }, [checkIsAnyPopupOpen, dismissNonBlockingPopups]);

  const closeFarmerIntroModal = useCallback(() => {
    isFarmerIntroOpenRef.current = false;
    setIsFarmerIntroOpenState(false);
  }, []);

  const completeFarmerIntro = useCallback(() => {
    hasCompletedFarmerIntroRef.current = true;
    setHasCompletedFarmerIntro(true);
  }, []);

  const retireFarmerToTown = useCallback(() => {
    if (!hasCompletedFarmerIntroRef.current) return;
    sounds.playBloom();
    setHasFarmerRetired(true);
    isFarmerIntroOpenRef.current = false;
    setIsFarmerIntroOpenState(false);
    setNotification('You took over the Central Eco-Farm! The Farmer has retired to the Oakvale Town pool — visit him anytime with crop questions.');
    setTimeout(() => setNotification(null), 6000);
  }, []);

  const openFarmerConsultModal = useCallback(() => {
    if (checkIsAnyPopupOpen()) return;
    dismissNonBlockingPopups();
    sounds.playClick();
    isFarmerConsultOpenRef.current = true;
    setIsFarmerConsultOpenState(true);
  }, [checkIsAnyPopupOpen, dismissNonBlockingPopups]);

  const closeFarmerConsultModal = useCallback(() => {
    isFarmerConsultOpenRef.current = false;
    setIsFarmerConsultOpenState(false);
  }, []);

  const takeGrandmaCookie = useCallback(() => {
    if (grandmaCookieGivenRef.current) return;
    grandmaCookieGivenRef.current = true;
    setGrandmaCookieGiven(true);
    sounds.playCoin();
    setTownMoney((prev) => prev + 15);
  }, []);

  const setIsPipModalOpen = useCallback((open: boolean) => {
    if (open) {
      if (checkIsAnyPopupOpen()) return;
      dismissNonBlockingPopups();
      sounds.playBubble();
      isPipModalOpenRef.current = true;
      setIsPipModalOpenState(true);
    } else {
      isPipModalOpenRef.current = false;
      setIsPipModalOpenState(false);
    }
  }, [checkIsAnyPopupOpen, dismissNonBlockingPopups]);

  const guidePipHome = useCallback((travelToReef: boolean = false) => {
    sounds.playBloom();
    setIsPipGuidedHome(true);
    isPipModalOpenRef.current = false;
    setIsPipModalOpenState(false);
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
        if (parsed.isPipGuidedHome !== undefined) setIsPipGuidedHome(parsed.isPipGuidedHome);
        if (parsed.hasFarmerRetired !== undefined) setHasFarmerRetired(Boolean(parsed.hasFarmerRetired));
        if (parsed.hasCompletedFarmerIntro !== undefined) {
          const completedIntro = Boolean(parsed.hasCompletedFarmerIntro);
          hasCompletedFarmerIntroRef.current = completedIntro;
          setHasCompletedFarmerIntro(completedIntro);
        }
        if (parsed.grandmaCookieGiven !== undefined) {
          const cookieTaken = Boolean(parsed.grandmaCookieGiven);
          grandmaCookieGivenRef.current = cookieTaken;
          setGrandmaCookieGiven(cookieTaken);
        }
        const talkedToGrandma =
          parsed.hasTalkedToGrandma !== undefined
            ? Boolean(parsed.hasTalkedToGrandma)
            : Boolean(parsed.grandmaCookieGiven || parsed.hasFarmerRetired);
        hasTalkedToGrandmaRef.current = talkedToGrandma;
        setHasTalkedToGrandma(talkedToGrandma);
        if (parsed.townMoney !== undefined) setTownMoney(parsed.townMoney);
        if (parsed.cropInventory) setCropInventory({ ...defaultInventory, ...parsed.cropInventory });
        if (parsed.townFoodSupply) setTownFoodSupply({ ...defaultTownFoodSupply, ...parsed.townFoodSupply });
        if (parsed.ownedSeeds) setOwnedSeeds(parsed.ownedSeeds);
        if (parsed.ownedUpgrades) setOwnedUpgrades(parsed.ownedUpgrades);
        if (parsed.speedBoostUntil && parsed.speedBoostUntil > Date.now()) {
          setSpeedBoostUntil(parsed.speedBoostUntil);
        }
        if (parsed.settings) {
          setSettings(parsed.settings);
          sounds.setEnabled(parsed.settings.soundEnabled ?? true);
        }
        if (parsed.characterConfig && parsed.hasPickedCharacter) {
          setCharacterConfig({ ...DEFAULT_CHARACTER_CONFIG, ...parsed.characterConfig });
          setHasPickedCharacter(true);
        } else {
          isCharacterPickerOpenRef.current = true;
          setIsCharacterPickerOpenState(true);
        }
      } else {
        isCharacterPickerOpenRef.current = true;
        setIsCharacterPickerOpenState(true);
      }
    } catch (e) {
      console.warn('Could not read saved game state:', e);
      isCharacterPickerOpenRef.current = true;
      setIsCharacterPickerOpenState(true);
    }
  }, []);

  // Recompute composed character sprite (open & blinking frames) whenever config changes
  useEffect(() => {
    let cancelled = false;
    Promise.all([
      composeCharacterDataUrl(characterConfig, { eyesOpen: true }),
      composeCharacterDataUrl(characterConfig, { eyesOpen: false }),
    ])
      .then(([openUrl, blinkUrl]) => {
        if (!cancelled) {
          if (openUrl) setCustomCharacterDataUrl(openUrl);
          if (blinkUrl) setCustomCharacterBlinkDataUrl(blinkUrl);
        }
      })
      .catch((err) => console.warn('Could not compose character sprite:', err));
    return () => {
      cancelled = true;
    };
  }, [characterConfig]);

  const openCharacterPicker = useCallback(() => {
    sounds.playClick();
    isCharacterPickerOpenRef.current = true;
    setIsCharacterPickerOpenState(true);
  }, []);

  const confirmCharacterPicker = useCallback((config: CharacterConfig) => {
    setCharacterConfig(config);
    setHasPickedCharacter(true);
    isCharacterPickerOpenRef.current = false;
    setIsCharacterPickerOpenState(false);
    sounds.playBloom();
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
          isPipGuidedHome,
          hasFarmerRetired,
          hasCompletedFarmerIntro,
          hasTalkedToGrandma,
          grandmaCookieGiven,
          townMoney,
          cropInventory,
          townFoodSupply,
          ownedSeeds,
          ownedUpgrades,
          speedBoostUntil,
          settings,
          characterConfig,
          hasPickedCharacter,
      })
    );
  } catch (e) {
    console.warn('Could not persist game state:', e);
  }
}, [restoration, coins, biomeTimeSpent, quests, badges, actions, cropPlots, isPipGuidedHome, hasFarmerRetired, hasCompletedFarmerIntro, hasTalkedToGrandma, grandmaCookieGiven, townMoney, cropInventory, townFoodSupply, ownedSeeds, ownedUpgrades, speedBoostUntil, settings, characterConfig, hasPickedCharacter]);

  useEffect(() => {
    saveState();
  }, [saveState]);

  // Biome change handler — close room-specific character speech bubbles when leaving a room
  const setCurrentBiome = (biome: BiomeId) => {
    if (biome !== 'town' && !hasTalkedToGrandmaRef.current) {
      sounds.playBuzzer();
      setNotification('Talk to Grandma Evelyn in town before heading to the Central Farm!');
      setTimeout(() => setNotification(null), 4000);
      return;
    }
    if (
      biome === 'grasslands' &&
      (!hasFarmerRetired || (restoration['clearing'] || 0) < RESTORED_LEVEL)
    ) {
      sounds.playBuzzer();
      setNotification(
        !hasFarmerRetired
          ? 'Prairie & Prairie Wheat are closed until Farmer Barnaby retires!'
          : 'Prairie & Prairie Wheat are closed until the farm grass is restored (Water Usage Pledge)!'
      );
      setTimeout(() => setNotification(null), 4000);
      return;
    }
    if (biome !== currentBiome) {
      isFarmerIntroOpenRef.current = false;
      setIsFarmerIntroOpenState(false);
      isFarmerConsultOpenRef.current = false;
      setIsFarmerConsultOpenState(false);
      if (activeTownBuildingRef.current === 'grandma') {
        activeTownBuildingRef.current = null;
        setActiveTownBuildingState(null);
      }
    }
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
    dismissNonBlockingPopups();
    sounds.playClick();
    activeDialogueAnimalRef.current = animalId;
    setActiveDialogueAnimal(animalId);
  }, [checkIsAnyPopupOpen, dismissNonBlockingPopups]);

  const closeDialogue = useCallback(() => {
    activeDialogueAnimalRef.current = null;
    setActiveDialogueAnimal(null);
  }, []);

  // Quest Modals
  const openQuestModal = useCallback((actionType: Quest['actionType']) => {
    if (checkIsAnyPopupOpen()) return;
    dismissNonBlockingPopups();
    sounds.playClick();
    activeQuestModalRef.current = actionType;
    setActiveQuestModal(actionType);
  }, [checkIsAnyPopupOpen, dismissNonBlockingPopups]);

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
  const triggerAdBoost = (_sponsorName: string) => {
    sounds.playCoin();
    sounds.playBloom();

    const currentOrGeneral = currentBiome === 'clearing' ? 'grasslands' : currentBiome;
    addCoins(currentOrGeneral, 150);
    boostRestoration(currentOrGeneral, 20);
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

  const getCropHarvestYield = useCallback(
    (biome: FarmCropBiome): number => {
      const harm = FARM_CROPS[biome].agronomicHarm;
      return ownedUpgrades[biome] ? harm.upgradedYield : harm.baseYield;
    },
    [ownedUpgrades]
  );

  // Harvest fixed crop: produces grown crop and re-plants baby sprout that takes 20 mins to grow
  const harvestCrop = useCallback((biome: FarmCropBiome): boolean => {
    const isRestored = (restoration[biome] || 0) >= 80;
    const isFarmGrassRestored = (restoration['clearing'] || 0) >= RESTORED_LEVEL;
    const currentPlot = cropPlots[biome];
    if (!currentPlot?.planted || !isRestored || currentPlot.status === 'growing' || currentPlot.status === 'empty') {
      return false;
    }
    if (biome === 'grasslands' && !isFarmGrassRestored) {
      sounds.playBuzzer();
      setNotification('Restore the farm grass (complete the Water Usage Pledge) before harvesting Prairie Wheat!');
      setTimeout(() => setNotification(null), 4000);
      return false;
    }

    sounds.playBloom();
    const crop = FARM_CROPS[biome];
    const harm = crop.agronomicHarm;
    const isUpgraded = Boolean(ownedUpgrades[biome]);
    const yieldAmount = isUpgraded ? harm.upgradedYield : harm.baseYield;
    const now = Date.now();

    // Map biome to player crop inventory
    const biomeToCropKey: Record<FarmCropBiome, CropInventoryKey> = {
      grasslands: 'wheat',
      lake: 'corn',
      desert: 'apple',
      forest: 'coffee_beans',
      reefs: 'rice',
      tundra: 'sunflower',
    };
    const cKey = biomeToCropKey[biome];
    if (cKey) {
      setCropInventory((prev) => ({
        ...prev,
        [cKey]: (prev[cKey] || 0) + yieldAmount,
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

    if (isUpgraded) {
      setNotification(
        `Optimal harvest: Collected ${yieldAmount}x ${crop.name}! (${harm.shortUpgradeName} active)`
      );
    } else {
      setNotification(
        `Harvested ${yieldAmount}x ${crop.name} (Suboptimal Production — ${harm.problemShort}). Ask Farmer Barnaby by the town pool how to boost yield!`
      );
    }
    setTimeout(() => setNotification(null), 5000);

    return true;
  }, [restoration, cropPlots, ownedUpgrades]);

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
    setNotification(`${crop.name} has been restored! The crop is flourishing and ready for harvest.`);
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
  }, [cropPlots]);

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
      wheat: 'Prairie Wheat',
      corn: 'Golden Sweet Corn',
      apple: 'Sunfire Oasis Apples',
      coffee_beans: 'Canopy Coffee Beans',
      sunflower: 'Coastal Flowers',
      rice: 'Coastal Tidal Rice',
    };
    setNotification(`Harvested 1x ${cropNames[cropKey]}! Added to Inventory.`);
    setTimeout(() => setNotification(null), 3000);
  }, []);

  const testHarvestAllCrops = useCallback(() => {
    sounds.playFanfare();
    setCropInventory((prev) => ({
      ...prev,
      wheat: prev.wheat + 1,
      corn: prev.corn + 1,
      apple: (prev.apple || 0) + 1,
      coffee_beans: prev.coffee_beans + 1,
      sunflower: prev.sunflower + 1,
    }));
    setNotification(`Harvested 1x of ALL 5 crops (Wheat, Corn, Apples, Coffee, Flowers)! Added to Inventory.`);
    setTimeout(() => setNotification(null), 3500);
  }, []);

  const testUnlockAllCropsAndPaths = useCallback(() => {
    sounds.playFanfare();
    hasTalkedToGrandmaRef.current = true;
    setHasTalkedToGrandma(true);
    setHasFarmerRetired(true);
    setOwnedSeeds({
      lake: true,
      desert: true,
      forest: true,
      reefs: true,
      tundra: true,
    });
    setRestoration((prev) => ({
      ...prev,
      clearing: Math.max(prev.clearing || 0, RESTORED_LEVEL),
    }));
    setQuests((prev) =>
      prev.map((q) => (q.biome === 'clearing' ? { ...q, completed: true } : q))
    );
    setCropPlots((prev) => {
      const next = { ...prev };
      for (const biome of CROP_PROGRESSION_ORDER) {
        const current = prev[biome];
        const isRestored = (restoration[biome] || 0) >= RESTORED_LEVEL;
        next[biome] = {
          ...current,
          planted: true,
          status:
            current?.status === 'grown' || isRestored
              ? 'grown'
              : current?.status === 'growing'
              ? 'growing'
              : 'crisis',
        };
      }
      return next;
    });
    setNotification('Testing Mode: All crops planted & all biome paths unlocked!');
    setTimeout(() => setNotification(null), 4000);
  }, [restoration]);

  const toggleAllBiomesHealth = useCallback(() => {
    const targetBiomes: BiomeId[] = ['clearing', 'forest', 'lake', 'tundra', 'grasslands', 'desert', 'reefs'];
    const allHealthy = targetBiomes.every((b) => (restoration[b] || 0) >= RESTORED_LEVEL);
    const nextVal = allHealthy ? 0 : 100;

    if (allHealthy) {
      sounds.playClick();
    } else {
      sounds.playFanfare();
    }

    setRestoration((prev) => {
      const next = { ...prev };
      for (const b of targetBiomes) {
        next[b] = nextVal;
      }
      return next;
    });

    setQuests((prev) =>
      prev.map((q) => (targetBiomes.includes(q.biome) ? { ...q, completed: !allHealthy } : q))
    );

    setNotification(
      allHealthy
        ? 'All biomes set to Polluted / Dying!'
        : 'All biomes set to Healthy / Flourishing!'
    );
    setTimeout(() => setNotification(null), 3500);
  }, [restoration]);

  const townFoodSupplyPercent = Math.min(100, Math.round(townFoodSupply.totalSupplied * 5));

  const sellWheatToBakery = useCallback((count: number = 1): boolean => {
    if (cropInventory.wheat < count) return false;
    setCropInventory((prev) => ({ ...prev, wheat: prev.wheat - count }));
    const earned = count * CROP_SELL_PRICES.wheat;
    setTownMoney((prev) => prev + earned);
    setTownFoodSupply((prev) => ({
      ...prev,
      wheat: prev.wheat + count,
      breadBaked: prev.breadBaked + count,
      totalSupplied: prev.totalSupplied + count,
    }));
    sounds.playCoin();
    setNotification(`Bakery: Sold ${count}x Wheat for $${earned}! Baker Pierre baked ${count} warm fresh loaves!`);
    setTimeout(() => setNotification(null), 4000);
    return true;
  }, [cropInventory.wheat]);

  const sellCoffeeToCafe = useCallback((count: number = 1): boolean => {
    if (cropInventory.coffee_beans < count) return false;
    setCropInventory((prev) => ({ ...prev, coffee_beans: prev.coffee_beans - count }));
    const earned = count * CROP_SELL_PRICES.coffee_beans;
    setTownMoney((prev) => prev + earned);
    setTownFoodSupply((prev) => ({
      ...prev,
      coffee_beans: prev.coffee_beans + count,
      coffeeBrewed: prev.coffeeBrewed + count,
      totalSupplied: prev.totalSupplied + count,
    }));
    sounds.playCoin();
    setNotification(`Coffee Shop: Sold ${count}x Coffee Beans for $${earned}! Barista Maya brewed ${count} fresh cups of espresso!`);
    setTimeout(() => setNotification(null), 4000);
    return true;
  }, [cropInventory.coffee_beans]);

  const sellProduceToGrocer = useCallback((cropKey: 'corn' | 'apple' | 'sunflower' | 'rice', count: number = 1): boolean => {
    if ((cropInventory[cropKey] || 0) < count) return false;
    const earned = count * CROP_SELL_PRICES[cropKey];
    setCropInventory((prev) => ({ ...prev, [cropKey]: prev[cropKey] - count }));
    setTownMoney((prev) => prev + earned);
    setTownFoodSupply((prev) => ({
      ...prev,
      [cropKey]: (prev[cropKey] || 0) + count,
      groceriesStocked: prev.groceriesStocked + count,
      totalSupplied: prev.totalSupplied + count,
    }));
    sounds.playCoin();
    setNotification(`Grocer: Sold ${count}x ${cropKey} for $${earned}! Arthur restocked the grocery shelves!`);
    setTimeout(() => setNotification(null), 4000);
    return true;
  }, [cropInventory]);

  const sellToDiner = useCallback((cropKey: 'corn' | 'apple' | 'sunflower' | 'rice' | 'wheat', count: number = 1): boolean => {
    if ((cropInventory[cropKey] || 0) < count) return false;
    const meals: Record<string, string> = {
      corn: 'Golden Corn Chowder',
      apple: 'Caramelized Apple Tart',
      sunflower: 'Sunflower Crunch Bowl',
      rice: 'Savory Coastal Rice Skillet',
      wheat: 'Fluffy Country Flapjacks',
    };
    const earned = count * CROP_SELL_PRICES[cropKey];
    setCropInventory((prev) => ({ ...prev, [cropKey]: prev[cropKey] - count }));
    setTownMoney((prev) => prev + earned);
    setTownFoodSupply((prev) => ({
      ...prev,
      [cropKey]: (prev[cropKey] || 0) + count,
      mealsServed: prev.mealsServed + count,
      totalSupplied: prev.totalSupplied + count,
    }));
    sounds.playCoin();
    setNotification(`Diner: Sold ${count}x ${cropKey} for $${earned}! Chef Rosie cooked ${count}x ${meals[cropKey]}!`);
    setTimeout(() => setNotification(null), 4000);
    return true;
  }, [cropInventory]);

  const sellSunflowersToFlorist = useCallback((count: number = 1): boolean => {
    if ((cropInventory.sunflower || 0) < count) return false;
    const earned = count * CROP_SELL_PRICES.sunflower;
    setCropInventory((prev) => ({ ...prev, sunflower: prev.sunflower - count }));
    setTownMoney((prev) => prev + earned);
    setTownFoodSupply((prev) => ({
      ...prev,
      sunflower: prev.sunflower + count,
      flowersSold: (prev.flowersSold || 0) + count,
      totalSupplied: prev.totalSupplied + count,
    }));
    sounds.playCoin();
    setNotification(`Florist: Sold ${count}x Flowers for $${earned}! Flora arranged fresh bouquets!`);
    setTimeout(() => setNotification(null), 4000);
    return true;
  }, [cropInventory]);

  // Buying & drinking a cup of coffee costs ~1/4th of coffee bean price ($5) and gives 2x movement speed for 2 minutes
  const drinkCoffee = useCallback((): boolean => {
    const TWO_MINUTES_MS = 2 * 60 * 1000;
    if (townMoney >= COFFEE_CUP_PRICE) {
      setTownMoney((prev) => prev - COFFEE_CUP_PRICE);
      setSpeedBoostUntil(Date.now() + TWO_MINUTES_MS);
      sounds.playCoin();
      sounds.playBloom();
      setNotification(`Bought & drank a fresh cup of coffee ($${COFFEE_CUP_PRICE})! 2x walking speed for 2 minutes!`);
      setTimeout(() => setNotification(null), 4500);
      return true;
    }
    sounds.playBuzzer();
    setNotification(`You need $${COFFEE_CUP_PRICE} to buy a cup of coffee! (Have $${townMoney})`);
    setTimeout(() => setNotification(null), 3500);
    return false;
  }, [townMoney]);

  // A crop can grow once it is planted and its biome has been restored (>= 80).
  // Prairie Wheat (grasslands) also requires the farmer to be retired and the farm grass (clearing) to be restored.
  const canCropGrow = useCallback((biome: FarmCropBiome): boolean => {
    const biomeReady = Boolean(cropPlots[biome]?.planted) && (restoration[biome] || 0) >= RESTORED_LEVEL;
    if (biome === 'grasslands') {
      return biomeReady && hasFarmerRetired && (restoration['clearing'] || 0) >= RESTORED_LEVEL;
    }
    return biomeReady;
  }, [cropPlots, restoration, hasFarmerRetired]);

  // The path to a biome exists only if that biome's seed is planted on the farm.
  // Central Farm (clearing) remains locked until the player talks to Grandma Evelyn in town.
  // Prairie (grasslands) also remains closed off until the farmer has retired and the farm grass is restored.
  const isBiomePathUnlocked = useCallback((biome: BiomeId): boolean => {
    if (biome === 'town') return true;
    if (biome === 'clearing') return hasTalkedToGrandma;
    if (!hasTalkedToGrandma) return false;
    if (biome === 'grasslands') {
      return (
        hasFarmerRetired &&
        (restoration['clearing'] || 0) >= RESTORED_LEVEL &&
        Boolean(cropPlots.grasslands?.planted)
      );
    }
    return Boolean(cropPlots[biome as FarmCropBiome]?.planted);
  }, [cropPlots, hasFarmerRetired, hasTalkedToGrandma, restoration]);

  const buyCropSeed = useCallback((biome: FarmCropBiome): boolean => {
    const seed = CROP_SEED_CATALOG.find((s) => s.biome === biome);
    if (!seed) return false;
    if (cropPlots[biome]?.planted || ownedSeeds[biome]) {
      setNotification(`You already have ${seed.name}!`);
      setTimeout(() => setNotification(null), 3000);
      return false;
    }
    if (!canCropGrow(seed.precedingBiome)) {
      sounds.playBuzzer();
      setNotification(`Restore ${seed.precedingCropName} first so it can grow before buying ${seed.name}!`);
      setTimeout(() => setNotification(null), 4000);
      return false;
    }
    if (townMoney < seed.cost) {
      sounds.playBuzzer();
      setNotification(`Insufficient funds! You need $${seed.cost} to buy ${seed.name}.`);
      setTimeout(() => setNotification(null), 3500);
      return false;
    }

    sounds.playCoin();
    sounds.playFanfare();
    setTownMoney((prev) => prev - seed.cost);
    setOwnedSeeds((prev) => ({ ...prev, [biome]: true }));
    setNotification(`Bought ${seed.name}! Visit the Central Farm and click the empty plot to plant it.`);
    setTimeout(() => setNotification(null), 4500);
    return true;
  }, [cropPlots, ownedSeeds, canCropGrow, townMoney]);

  const buyCropUpgrade = useCallback((biome: FarmCropBiome): boolean => {
    const crop = FARM_CROPS[biome];
    const upgrade = crop?.agronomicHarm;
    if (!upgrade) return false;

    if (ownedUpgrades[biome]) {
      setNotification(`${upgrade.bayerUpgradeName} is already active on ${crop.name}!`);
      setTimeout(() => setNotification(null), 3000);
      return false;
    }

    if (!cropPlots[biome]?.planted) {
      sounds.playBuzzer();
      setNotification(`Plant ${crop.name} on the Central Farm first before applying ${upgrade.shortUpgradeName}!`);
      setTimeout(() => setNotification(null), 4000);
      return false;
    }

    if (townMoney < upgrade.cost) {
      sounds.playBuzzer();
      setNotification(`Insufficient funds! You need $${upgrade.cost} to buy ${upgrade.bayerUpgradeName}.`);
      setTimeout(() => setNotification(null), 3500);
      return false;
    }

    sounds.playCoin();
    sounds.playFanfare();
    setTownMoney((prev) => prev - upgrade.cost);
    setOwnedUpgrades((prev) => ({ ...prev, [biome]: true }));
    setActions((prev) => [
      {
        id: `upgrade_${biome}_${Date.now()}`,
        title: `Deployed ${upgrade.bayerUpgradeName}`,
        type: 'bayer_agronomic_upgrade',
        biome,
        timestamp: new Date().toLocaleString(),
        impactMetrics: `Solved ${upgrade.problemShort} on ${crop.name}; boosted harvest production from ${upgrade.baseYield}x to ${upgrade.upgradedYield}x.`,
      },
      ...prev,
    ]);
    setNotification(
      `Applied ${upgrade.bayerUpgradeName}! Solved "${upgrade.problemShort}" — ${crop.name} production doubled to ${upgrade.upgradedYield}x per harvest!`
    );
    setTimeout(() => setNotification(null), 5000);
    return true;
  }, [ownedUpgrades, cropPlots, townMoney]);

  const plantCropSeed = useCallback((biome: FarmCropBiome): boolean => {
    if (cropPlots[biome]?.planted) return false;
    if (!ownedSeeds[biome]) {
      sounds.playBuzzer();
      setNotification('Nothing seems to be growing... ask Farmer Barnaby what to do.');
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
    setNotification(`Planted ${crop.name}! The path to ${crop.biomeDisplayName || biome} is now open!`);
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
    setIsPipGuidedHome(false);
    setHasInteractedWithKoa(false);
    setHasFarmerRetired(false);
    hasCompletedFarmerIntroRef.current = false;
    setHasCompletedFarmerIntro(false);
    farmerIntroStepRef.current = 0;
    setFarmerIntroStep(0);
    isFarmerIntroOpenRef.current = false;
    setIsFarmerIntroOpenState(false);
    isFarmerConsultOpenRef.current = false;
    setIsFarmerConsultOpenState(false);
    grandmaDialogStepRef.current = 0;
    setGrandmaDialogStep(0);
    grandmaCookieGivenRef.current = false;
    setGrandmaCookieGiven(false);
    hasTalkedToGrandmaRef.current = false;
    setHasTalkedToGrandma(false);
    isGrandmaBarnabyModeRef.current = false;
    setIsGrandmaBarnabyMode(false);
    activeTownBuildingRef.current = null;
    setActiveTownBuildingState(null);
    setIsTestHarvestOpen(false);
    setIsAdInfoOpen(false);
    setTownMoney(0);
    setCropInventory(defaultInventory);
    setTownFoodSupply(defaultTownFoodSupply);
    setOwnedSeeds({});
    setOwnedUpgrades({});
    setFarmSupplyTab('upgrades');
    setSpeedBoostUntil(null);
    setCharacterConfig(DEFAULT_CHARACTER_CONFIG);
    setHasPickedCharacter(false);
    isCharacterPickerOpenRef.current = true;
    setIsCharacterPickerOpenState(true);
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
        isPremiseOpen,
        setIsPremiseOpen,
        openPremiseModal,
        closePremiseModal,
        isPipModalOpen,
        setIsPipModalOpen,
        openPipModal,
        closePipModal,
        isPipGuidedHome,
        guidePipHome,
        hasInteractedWithKoa,
        setHasInteractedWithKoa,
        hasFarmerRetired,
        hasCompletedFarmerIntro,
        completeFarmerIntro,
        farmerIntroStep,
        setFarmerIntroStep,
        isFarmerIntroOpen,
        openFarmerIntroModal,
        closeFarmerIntroModal,
        retireFarmerToTown,
        isFarmerConsultOpen,
        openFarmerConsultModal,
        closeFarmerConsultModal,
        hasTalkedToGrandma,
        isGrandmaBarnabyMode,
        completeGrandmaIntro,
        grandmaDialogStep,
        setGrandmaDialogStep,
        grandmaCookieGiven,
        takeGrandmaCookie,
        isTestHarvestOpen,
        setIsTestHarvestOpen,
        isAdInfoOpen,
        setIsAdInfoOpen,
        isAnyPopupOpen,
        isNonShopPopupOpen,
        isMovementBlocked,
        isBlockingNonShopPopupOpen,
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
        testUnlockAllCropsAndPaths,
        toggleAllBiomesHealth,
        townFoodSupply,
        townFoodSupplyPercent,
        sellWheatToBakery,
        sellCoffeeToCafe,
        sellProduceToGrocer,
        sellToDiner,
        sellSunflowersToFlorist,
        speedBoostUntil,
        drinkCoffee,
        isInventoryOpen,
        setIsInventoryOpen,
        activeTownBuilding,
        openTownBuilding,
        closeTownBuilding,
        ownedSeeds,
        ownedUpgrades,
        canCropGrow,
        isBiomePathUnlocked,
        buyCropSeed,
        buyCropUpgrade,
        getCropHarvestYield,
        plantCropSeed,
        farmSupplyTab,
        setFarmSupplyTab,
        openFarmSupply,
        characterConfig,
        customCharacterDataUrl,
        customCharacterBlinkDataUrl,
        hasPickedCharacter,
        isCharacterPickerOpen,
        openCharacterPicker,
        confirmCharacterPicker,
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
