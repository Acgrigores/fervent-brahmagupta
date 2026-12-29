import type React from 'react';
import type {
  AnimalId,
  BiomeId,
  CharacterConfig,
  CropInventory,
  CropPlotState,
  FarmCropBiome,
  Quest,
  TownBuildingId,
  TownFoodSupply,
} from '@/types/game';

export interface Hotspot {
  id: string;
  name: string;
  x: number;
  y: number;
  iconSprite?: string;
  type: 'animal' | 'crop' | 'gate' | 'quest' | 'town_building' | 'farmer_consult';
  animalId?: AnimalId;
  targetBiome?: BiomeId;
  questAction?: any;
  buildingId?: TownBuildingId;
}

export interface PhaserWorldState {
  currentBiome: BiomeId;
  restoration: Record<BiomeId, number>;
  globalFlourish: number;
  quests: Quest[];
  openDialogue: (animalId: AnimalId) => void;
  setCurrentBiome: (biome: BiomeId) => void;
  openQuestModal: (action: any) => void;
  openCropModal: (biome: FarmCropBiome) => void;
  cropPlots: Record<FarmCropBiome, CropPlotState>;
  cropInventory: CropInventory;
  townFoodSupply: TownFoodSupply;
  harvestCrop: (biome: FarmCropBiome) => boolean;
  addCoins: (biome: BiomeId, amount: number) => void;
  activeDialogueAnimal: AnimalId | null;
  activeQuestModal: any;
  activeCropModal: FarmCropBiome | null;
  isPremiseOpen: boolean;
  isProfileOpen: boolean;
  isQuestsOpen: boolean;
  isSettingsOpen: boolean;
  isHelpOpen: boolean;
  isAnyPopupOpen: boolean;
  isMovementBlocked: boolean;
  openPipModal: () => void;
  isPipGuidedHome: boolean;
  hasInteractedWithKoa: boolean;
  setHasInteractedWithKoa: (val: boolean) => void;
  hasTalkedToGrandma: boolean;
  hasFarmerRetired: boolean;
  isFarmerIntroOpen: boolean;
  openFarmerIntroModal: () => void;
  closeFarmerIntroModal: () => void;
  isFarmerConsultOpen: boolean;
  openFarmerConsultModal: () => void;
  setNotification: (msg: string | null) => void;
  openProfileOnDonations: () => void;
  activeTownBuilding: TownBuildingId | null;
  isGrandmaBarnabyMode: boolean;
  grandmaDialogStep: number;
  openTownBuilding: (buildingId: TownBuildingId) => void;
  closeTownBuilding: () => void;
  ownedSeeds: Partial<Record<FarmCropBiome, boolean>>;
  ownedUpgrades: Partial<Record<FarmCropBiome, boolean>>;
  plantCropSeed: (biome: FarmCropBiome) => boolean;
  isBiomePathUnlocked: (biome: BiomeId) => boolean;
  speedBoostUntil: number | null;
  characterConfig: CharacterConfig;
  customCharacterDataUrl: string | null;
  customCharacterBlinkDataUrl: string | null;
  activeHotspotId: string | null;
  nearbyHotspot: Hotspot | null;
}

export interface PhaserWorldBridge {
  stateRef: React.MutableRefObject<PhaserWorldState>;
  onNearbyHotspotChange: (hotspot: Hotspot | null) => void;
  onHotspotScreenPosChange: (pos: { x: number; y: number } | null) => void;
  onZoomChange: (zoom: number) => void;
  getContainerElement: () => HTMLDivElement | null;
}
