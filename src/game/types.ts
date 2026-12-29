import type React from 'react';
import type {
  AnimalId,
  BiomeId,
  CropInventory,
  CropPlotState,
  FarmCropBiome,
  Quest,
  TownBuildingId,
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
  openNemoModal: () => void;
  isNemoGuidedHome: boolean;
  hasInteractedWithMarlin: boolean;
  setHasInteractedWithMarlin: (val: boolean) => void;
  hasFarmerRetired: boolean;
  isFarmerIntroOpen: boolean;
  openFarmerIntroModal: () => void;
  isFarmerConsultOpen: boolean;
  openFarmerConsultModal: () => void;
  setNotification: (msg: string | null) => void;
  openProfileOnDonations: () => void;
  activeTownBuilding: TownBuildingId | null;
  openTownBuilding: (buildingId: TownBuildingId | null) => void;
  setIsBarnModalOpen: (open: boolean) => void;
  ownedSeeds: Partial<Record<FarmCropBiome, boolean>>;
  ownedUpgrades: Partial<Record<FarmCropBiome, boolean>>;
  plantCropSeed: (biome: FarmCropBiome) => boolean;
  isBiomePathUnlocked: (biome: BiomeId) => boolean;
  speedBoostUntil: number | null;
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
