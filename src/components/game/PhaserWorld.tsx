'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useGameState } from '@/context/GameStateContext';
import { BiomeId, AnimalId, FarmCropBiome } from '@/types/game';
import { ANIMALS } from '@/data/animals';
import { sounds } from '@/utils/soundEffects';
import { ArrowLeft } from 'lucide-react';

interface Hotspot {
  id: string;
  name: string;
  x: number;
  y: number;
  iconSprite?: string;
  type: 'animal' | 'crop' | 'gate' | 'quest' | 'town_building' | 'farmer_intro' | 'farmer_consult';
  animalId?: AnimalId;
  targetBiome?: BiomeId;
  questAction?: any;
  buildingId?: any;
}

export default function PhaserWorld() {
  const containerRef = useRef<HTMLDivElement>(null);
  const phaserGameRef = useRef<any>(null);
  const {
    currentBiome,
    setCurrentBiome,
    restoration,
    globalFlourish,
    quests,
    openDialogue,
    openQuestModal,
    openCropModal,
    activeDialogueAnimal,
    activeQuestModal,
    activeCropModal,
    cropPlots,
    harvestCrop,
    boostGrowingCrops,
    addCoins,
    isPremiseOpen,
    isProfileOpen,
    isQuestsOpen,
    isSettingsOpen,
    isHelpOpen,
    isAnyPopupOpen,
    openNemoModal,
    isNemoGuidedHome,
    hasInteractedWithMarlin,
    setHasInteractedWithMarlin,
    hasFarmerRetired,
    isFarmerIntroOpen,
    openFarmerIntroModal,
    isFarmerConsultOpen,
    openFarmerConsultModal,
    setNotification,
    openProfileOnDonations,
    openTownBuilding,
    setIsBarnModalOpen,
    ownedSeeds,
    plantCropSeed,
    isBiomePathUnlocked,
  } = useGameState();

  const [zoomLevel, setZoomLevel] = useState(1.38);
  const [activeNearbyHotspot, setActiveNearbyHotspot] = useState<Hotspot | null>(null);
  const [hotspotScreenPos, setHotspotScreenPos] = useState<{ x: number; y: number } | null>(null);
  const setHotspotScreenPosRef = useRef<((pos: { x: number; y: number } | null) => void) | null>(null);
  const onZoomChangeRef = useRef<((z: number) => void) | null>(null);

  useEffect(() => {
    onZoomChangeRef.current = (z: number) => {
      setZoomLevel(Math.round(z * 100) / 100);
    };
    setHotspotScreenPosRef.current = setHotspotScreenPos;
  }, []);

  const handleZoomChange = (delta: number) => {
    sounds.playClick();
    if (phaserGameRef.current) {
      const scene = phaserGameRef.current.scene.getScene('GardenscapesWorldScene') as any;
      if (scene && typeof scene.applyZoom === 'function') {
        const next = Math.round((scene.currentZoom + delta) * 10) / 10;
        scene.applyZoom(next);
        setZoomLevel(scene.currentZoom);
      }
    }
  };

  const handleResetZoom = () => {
    sounds.playClick();
    if (phaserGameRef.current) {
      const scene = phaserGameRef.current.scene.getScene('GardenscapesWorldScene') as any;
      if (scene && typeof scene.resetZoom === 'function') {
        scene.resetZoom();
        setZoomLevel(scene.defaultZoom);
      }
    }
  };

  const stateRef = useRef({
    currentBiome,
    restoration,
    globalFlourish,
    quests,
    openDialogue,
    setCurrentBiome,
    openQuestModal,
    openCropModal,
    cropPlots,
    harvestCrop,
    boostGrowingCrops,
    addCoins,
    activeDialogueAnimal,
    activeQuestModal,
    activeCropModal,
    isPremiseOpen,
    isProfileOpen,
    isQuestsOpen,
    isSettingsOpen,
    isHelpOpen,
    isAnyPopupOpen,
    openNemoModal,
    isNemoGuidedHome,
    hasInteractedWithMarlin,
    setHasInteractedWithMarlin,
    hasFarmerRetired,
    isFarmerIntroOpen,
    openFarmerIntroModal,
    isFarmerConsultOpen,
    openFarmerConsultModal,
    setNotification,
    openProfileOnDonations,
    openTownBuilding,
    setIsBarnModalOpen,
    ownedSeeds,
    plantCropSeed,
    isBiomePathUnlocked,
    activeHotspotId: null as string | null,
    nearbyHotspot: null as Hotspot | null,
  });

  // Keep stateRef synchronously up-to-date on EVERY render so Phaser never reads stale state
  stateRef.current.currentBiome = currentBiome;
  stateRef.current.restoration = restoration;
  stateRef.current.globalFlourish = globalFlourish;
  stateRef.current.quests = quests;
  stateRef.current.openDialogue = openDialogue;
  stateRef.current.setCurrentBiome = setCurrentBiome;
  stateRef.current.openQuestModal = openQuestModal;
  stateRef.current.openCropModal = openCropModal;
  stateRef.current.cropPlots = cropPlots;
  stateRef.current.harvestCrop = harvestCrop;
  stateRef.current.boostGrowingCrops = boostGrowingCrops;
  stateRef.current.addCoins = addCoins;
  stateRef.current.activeDialogueAnimal = activeDialogueAnimal;
  stateRef.current.activeQuestModal = activeQuestModal;
  stateRef.current.activeCropModal = activeCropModal;
  stateRef.current.isPremiseOpen = isPremiseOpen;
  stateRef.current.isProfileOpen = isProfileOpen;
  stateRef.current.isQuestsOpen = isQuestsOpen;
  stateRef.current.isSettingsOpen = isSettingsOpen;
  stateRef.current.isHelpOpen = isHelpOpen;
  stateRef.current.isAnyPopupOpen = isAnyPopupOpen;
  stateRef.current.openTownBuilding = openTownBuilding;
  stateRef.current.setIsBarnModalOpen = setIsBarnModalOpen;
  stateRef.current.ownedSeeds = ownedSeeds;
  stateRef.current.plantCropSeed = plantCropSeed;
  stateRef.current.isBiomePathUnlocked = isBiomePathUnlocked;

  // Handle Enter key for interacting with nearby world objects; revert to normal for mini-games/modals
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Enter') return;

      const activeTag = (document.activeElement?.tagName || '').toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select') {
        return; // normal browser input behavior
      }

      const s = stateRef.current;
      const isAnyModalOpen = Boolean(
        s.activeDialogueAnimal ||
        s.activeQuestModal ||
        s.activeCropModal ||
        s.isPremiseOpen ||
        s.isProfileOpen ||
        s.isQuestsOpen ||
        s.isSettingsOpen ||
        s.isHelpOpen ||
        s.isFarmerIntroOpen ||
        s.isFarmerConsultOpen
      );

      // In mini-games & modals, revert strictly to normal behavior
      if (isAnyModalOpen) {
        return;
      }

      // In the world: interact with nearby hotspot
      const scene = phaserGameRef.current?.scene?.getScene('GardenscapesWorldScene') as any;
      const targetHotspot = scene?.nearbyHotspot || s.nearbyHotspot;
      if (targetHotspot) {
        e.preventDefault();
        sounds.playClick();
        if (targetHotspot.type === 'town_building' && targetHotspot.buildingId) {
          s.openTownBuilding(targetHotspot.buildingId);
        } else if (targetHotspot.type === 'farmer_intro') {
          s.openFarmerIntroModal();
        } else if (targetHotspot.type === 'farmer_consult') {
          s.openFarmerConsultModal();
        } else if (targetHotspot.type === 'animal' && targetHotspot.animalId) {
          s.openDialogue(targetHotspot.animalId);
        } else if (targetHotspot.type === 'gate' && targetHotspot.targetBiome) {
          s.setCurrentBiome(targetHotspot.targetBiome);
        } else if (targetHotspot.type === 'crop' && targetHotspot.targetBiome && targetHotspot.targetBiome !== 'clearing' && targetHotspot.targetBiome !== 'town') {
          const b = targetHotspot.targetBiome as FarmCropBiome;
          const plot = s.cropPlots?.[b];
          const isPlanted = Boolean(plot?.planted);
          const isRestored = (s.restoration[b] || 0) >= 80;
          const isBaby = plot?.status === 'growing';
          if (!isPlanted) {
            if (s.ownedSeeds?.[b]) {
              s.plantCropSeed(b);
            } else {
              s.setNotification('🕳️ Empty plot! Buy seeds at Oakvale Farm Supply, or ask the retired Farmer by the town pool.');
              setTimeout(() => s.setNotification(null), 4000);
            }
          } else if (isRestored && !isBaby) {
            s.harvestCrop(b);
          } else if (isBaby) {
            s.setNotification('🌱 Baby sprouts are growing! Tap the Eco-Windmill to speed them up, or ask the Farmer in town.');
            setTimeout(() => s.setNotification(null), 4000);
          } else {
            s.setNotification('🥀 This crop won\'t grow! Click the retired Farmer at the Oakvale Town pool to ask about it.');
            setTimeout(() => s.setNotification(null), 4000);
          }
        } else if (targetHotspot.type === 'quest' && targetHotspot.questAction) {
          s.openQuestModal(targetHotspot.questAction);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);
  stateRef.current.openNemoModal = openNemoModal;
  stateRef.current.isNemoGuidedHome = isNemoGuidedHome;
  stateRef.current.hasInteractedWithMarlin = hasInteractedWithMarlin;
  stateRef.current.setHasInteractedWithMarlin = setHasInteractedWithMarlin;
  stateRef.current.hasFarmerRetired = hasFarmerRetired;
  stateRef.current.isFarmerIntroOpen = isFarmerIntroOpen;
  stateRef.current.openFarmerIntroModal = openFarmerIntroModal;
  stateRef.current.isFarmerConsultOpen = isFarmerConsultOpen;
  stateRef.current.openFarmerConsultModal = openFarmerConsultModal;
  stateRef.current.setNotification = setNotification;
  stateRef.current.openProfileOnDonations = openProfileOnDonations;

  // Sync React room state changes into Phaser scene
  useEffect(() => {
    if (phaserGameRef.current) {
      const scene = phaserGameRef.current.scene.getScene('GardenscapesWorldScene');
      if (scene && typeof scene.changeRoom === 'function') {
        scene.changeRoom(currentBiome);
      }
    }
  }, [currentBiome]);

  // Sync restoration changes, quest completions, or game resets into active scene
  useEffect(() => {
    if (phaserGameRef.current) {
      const scene = phaserGameRef.current.scene.getScene('GardenscapesWorldScene');
      if (scene && typeof scene.rebuildCurrentRoom === 'function') {
        scene.rebuildCurrentRoom(restoration);
      }
    }
  }, [restoration, quests, globalFlourish, cropPlots, ownedSeeds, isNemoGuidedHome, hasInteractedWithMarlin, hasFarmerRetired]);

  useEffect(() => {
    let isMounted = true;

    async function initPhaser() {
      if (typeof window !== 'undefined' && containerRef.current && !phaserGameRef.current) {
        const Phaser = (await import('phaser')).default;

        class GardenscapesWorldScene extends Phaser.Scene {
          private player!: Phaser.GameObjects.Container;
          private playerSprite!: Phaser.GameObjects.Image;
          private playerBody!: Phaser.Physics.Arcade.Body;
          private cursors!: any;
          private moveTarget: { x: number; y: number } | null = null;
          private currentPathWaypoints: { x: number; y: number }[] = [];
          private readonly TILE_SIZE: number = 15;
          public currentRoomId: BiomeId = 'clearing';
          public restorationData: Record<BiomeId, number> | null = null;
          private worldContainer!: Phaser.GameObjects.Container;
          private easterEggsContainer!: Phaser.GameObjects.Container;
          private footprintsContainer!: Phaser.GameObjects.Container;
          private signsContainer!: Phaser.GameObjects.Container;
          private lastFootprintPos: { x: number; y: number } = { x: 700, y: 420 };
          private footstepToggle: boolean = false;
          private readonly FOOTSTEP_DISTANCE: number = 16;
          private pathPolygons: Phaser.Geom.Rectangle[] = [];
          private currentHotspots: Hotspot[] = [];
          private nearbyHotspot: Hotspot | null = null;
          private isTransitioning: boolean = false;
          private transitionCooldownUntil: number = 0;
          private speed: number = 290;
          public canvasW: number = 1400;
          public canvasH: number = 750;
          public defaultZoom: number = 1.38;
          public currentZoom: number = 1.38;
          private nextStepTime: number = 0;
          private stepInterval: number = 250;
          private ignorePathClickUntil: number = 0;
          private mushroomObj: Phaser.GameObjects.Container | null = null;
          private mushroomJumpTween: Phaser.Tweens.Tween | null = null;
          private windmillBoostUntil = 0;
          private tundraIcePatch: Phaser.Geom.Rectangle | null = null;
          private isSlidingOnIce: boolean = false;
          private lastIceSlideSoundTime: number = 0;
          private nextFarmerBreathTime: number = 0;
          private isShivering: boolean = false;
          private grasslandsGrassPatch: {
            x: number;
            y: number;
            container: Phaser.GameObjects.Container;
            restingButterflies?: Phaser.GameObjects.Image[];
            triggered: boolean;
            readyAt: number;
          } | null = null;
          private nemoObj: {
            container: Phaser.GameObjects.Container;
            sprite: Phaser.GameObjects.Image;
            baseX: number;
            baseY: number;
            isSpinning: boolean;
          } | null = null;
          private nextNemoBubbleTime: number = 0;
          private currentSpeechBubble: Phaser.GameObjects.Container | null = null;
          private marlinHoverPrompt: Phaser.GameObjects.Container | null = null;
          private interactiveForestTrees: {
            container: Phaser.GameObjects.Container | Phaser.GameObjects.Image;
            sprite: Phaser.GameObjects.Image;
            season: 'summer' | 'autumn';
          }[] = [];
          private roomTimers: Phaser.Time.TimerEvent[] = [];

          constructor() {
            super({ key: 'GardenscapesWorldScene' });
          }

          public applyZoom(zoom: number) {
            const clamped = Phaser.Math.Clamp(zoom, 1.0, 2.2);
            this.currentZoom = clamped;
            this.cameras.main.setZoom(clamped);
            if (onZoomChangeRef.current) {
              onZoomChangeRef.current(clamped);
            }
          }

          public resetZoom() {
            this.applyZoom(this.defaultZoom);
            if (this.player) {
              this.cameras.main.centerOn(this.player.x, this.player.y);
            }
          }

          preload() {
            // Detailed grass backgrounds
            this.load.image('grass_flourish', '/assets/grass_flourish.png');
            this.load.image('grass_dead', '/assets/grass_dead.png');

            // Pixel-art biome backgrounds (Dying/polluted vs Flourishing/clean) - see scripts/generate_biome_backgrounds.py
            this.load.image('biome_lake_dead', '/assets/biomes/lake_dead.png');
            this.load.image('biome_lake_flourish', '/assets/biomes/lake_flourish.png');
            this.load.image('biome_forest_dead', '/assets/biomes/forest_dead.png');
            this.load.image('biome_forest_flourish', '/assets/biomes/forest_flourish.png');
            this.load.image('biome_tundra_dead', '/assets/biomes/tundra_dead.png');
            this.load.image('biome_tundra_flourish', '/assets/biomes/tundra_flourish.png');
            this.load.image('biome_grasslands_dead', '/assets/biomes/grasslands_dead.png');
            this.load.image('biome_grasslands_flourish', '/assets/biomes/grasslands_flourish.png');
            this.load.image('biome_desert_dead', '/assets/biomes/desert_dead.png');
            this.load.image('biome_desert_flourish', '/assets/biomes/desert_flourish.png');
            this.load.image('biome_reefs_dead', '/assets/biomes/reefs_dead.png');
            this.load.image('biome_reefs_flourish', '/assets/biomes/reefs_flourish.png');

            // Sprites & generated images
            this.load.image('farmer', '/assets/sprites/farmer.png');
            this.load.image('house', '/assets/sprites/house.png');
            this.load.image('barn', '/assets/sprites/barn.png');
            this.load.image('trees', '/assets/sprites/trees.png');
            this.load.image('crop_dead', '/assets/crops/crop_dead.png');
            this.load.image('crop_lake_dead', '/assets/crops/crop_lake_dead.png');
            this.load.image('crop_forest_dead', '/assets/crops/crop_forest_dead.png');
            this.load.image('crop_tundra_dead', '/assets/crops/crop_tundra_dead.png');
            this.load.image('crop_grasslands_dead', '/assets/crops/crop_grasslands_dead.png');
            this.load.image('crop_desert_dead', '/assets/crops/crop_desert_dead.png');
            this.load.image('crop_flourish', '/assets/crops/crop_flourish.png');
            this.load.image('crop_baby', '/assets/crops/crop_baby.png');
            this.load.image('crop_empty_plot', '/assets/crops/crop_empty_plot.png');
            this.load.image('windmill_tower', '/assets/sprites/windmill_tower.png');
            this.load.image('windmill_blades', '/assets/sprites/windmill_blades.png');
            this.load.image('buyer', '/assets/sprites/buyer.png');
            this.load.image('glow_aura', '/assets/sprites/glow_aura.png');
            this.load.image('produce_corn', '/assets/crops/produce_corn.png');
            this.load.image('produce_apple', '/assets/crops/produce_apple.png');
            this.load.image('produce_coffee', '/assets/crops/produce_coffee.png');
            this.load.image('produce_wheat', '/assets/crops/produce_wheat.png');
            this.load.image('produce_sunflower', '/assets/crops/produce_sunflower.png');
            this.load.image('produce_melon', '/assets/crops/produce_melon.png');
            this.load.image('produce_rice', '/assets/crops/produce_rice.png');
            this.load.image('produce_bread', '/assets/crops/produce_bread.png');
            this.load.image('produce_coffee_cup', '/assets/crops/produce_coffee_cup.png');

            // Oakvale Town Sprites, NPC Buildings & Full People
            this.load.image('bakery', '/assets/sprites/bakery.png');
            this.load.image('grandma_porch', '/assets/sprites/grandma_porch.png');
            this.load.image('grocer', '/assets/sprites/grocer.png');
            this.load.image('diner', '/assets/sprites/diner.png');
            this.load.image('coffee_shop', '/assets/sprites/coffee_shop.png');
            this.load.image('florist', '/assets/sprites/florist.png');
            this.load.image('farm_supply', '/assets/sprites/farm_supply.png');
            this.load.image('npc_bldg_1', '/assets/sprites/npc_bldg_1.png');
            this.load.image('npc_bldg_2', '/assets/sprites/npc_bldg_2.png');
            this.load.image('npc_bldg_3', '/assets/sprites/npc_bldg_3.png');
            this.load.image('npc_bldg_4', '/assets/sprites/npc_bldg_4.png');
            this.load.image('npc_bldg_5', '/assets/sprites/npc_bldg_5.png');
            this.load.image('person_grandma', '/assets/sprites/person_grandma.png');
            this.load.image('person_baker', '/assets/sprites/person_baker.png');
            this.load.image('person_barista', '/assets/sprites/person_barista.png');
            this.load.image('person_grocer', '/assets/sprites/person_grocer.png');
            this.load.image('person_diner', '/assets/sprites/person_diner.png');
            this.load.image('person_florist', '/assets/sprites/person_florist.png');
            this.load.image('person_supply', '/assets/sprites/person_supply.png');
            this.load.image('person_customer', '/assets/sprites/person_customer.png');
            this.load.image('town_fountain', '/assets/sprites/town_fountain.png');
            this.load.image('town_pool', '/assets/sprites/town_pool.png');
            this.load.image('street_lamp', '/assets/sprites/street_lamp.png');
            this.load.image('town_bush', '/assets/sprites/town_bush.png');
            this.load.image('farm_arrow_sign', '/assets/sprites/farm_arrow_sign.png');
            this.load.image('town_arrow_sign', '/assets/sprites/town_arrow_sign.png');
            this.load.image('path_town', '/assets/paths/path_town.png');
            this.load.image('town_ground', '/assets/town_ground.png');

            // Animals
            this.load.image('manatee', '/assets/sprites/manatee.png');
            this.load.image('red_panda', '/assets/sprites/red_panda.png');
            this.load.image('polar_bear', '/assets/sprites/polar_bear.png');
            this.load.image('butterfly', '/assets/sprites/butterfly.png');
            this.load.image('cheetah', '/assets/sprites/cheetah.png');
            this.load.image('sea_turtle', '/assets/sprites/sea_turtle.png');
            // Sad versions shown until the animal's biome is restored
            (['manatee', 'red_panda', 'polar_bear', 'butterfly', 'cheetah', 'sea_turtle'] as const).forEach((id) => {
              this.load.image(`${id}_sad`, `/assets/sprites/${id}_sad.png`);
            });

            // Biome Paths
            this.load.image('path_farm', '/assets/paths/path_farm.png');
            this.load.image('path_lake', '/assets/paths/path_lake.png');
            this.load.image('path_forest', '/assets/paths/path_forest.png');
            this.load.image('path_tundra', '/assets/paths/path_tundra.png');
            this.load.image('path_grasslands', '/assets/paths/path_grasslands.png');
            this.load.image('path_desert', '/assets/paths/path_desert.png');
            this.load.image('path_reefs', '/assets/paths/path_reefs.png');

            // Miniature Biome Easter Egg Sprites
            this.load.image('mushroom', '/assets/sprites/mushroom.png');
            this.load.image('nemo', '/assets/sprites/nemo.png');
            this.load.image('marlin', '/assets/sprites/marlin.png');
            this.load.image('cactus', '/assets/sprites/cactus.png');
            this.load.image('cactus_trunk', '/assets/sprites/cactus_trunk.png');
            this.load.image('cactus_arm', '/assets/sprites/cactus_arm.png');
            this.load.image('tall_grass', '/assets/sprites/tall_grass.png');
            this.load.image('ice_patch', '/assets/sprites/ice_patch.png');
          }

          create() {
            this.canvasW = this.scale.width || 1400;
            this.canvasH = 750;

            this.physics.world.setBounds(0, 0, this.canvasW, this.canvasH);
            this.cameras.main.setBounds(0, 0, this.canvasW, this.canvasH);
            this.cameras.main.setRoundPixels(true);

            // Set little green sprout custom cursor
            this.input.setDefaultCursor("url('/assets/sprout_cursor.svg') 2 4, auto");

            this.worldContainer = this.add.container(0, 0);
            this.worldContainer.setDepth(1);

            this.easterEggsContainer = this.add.container(0, 0);
            this.easterEggsContainer.setDepth(25);

            this.footprintsContainer = this.add.container(0, 0);
            this.footprintsContainer.setDepth(15);

            this.signsContainer = this.add.container(0, 0);
            this.signsContainer.setDepth(35);

            // Setup Arrow Keys ONLY for keyboard navigation (strictly NO spacebar/letter capture)
            if (this.input.keyboard) {
              this.input.keyboard.clearCaptures();
              this.cursors = {
                up: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP, false),
                down: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN, false),
                left: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT, false),
                right: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT, false),
              };
            }

            // Click-to-move along paths (supports multi-turn navigation & path-snapping)
            this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
              sounds.initCtx();
              if (this.isTransitioning) return;
              if (this.time.now < this.ignorePathClickUntil) return;

              // Use camera-transformed world coordinates for accurate click-to-move while zoomed/panned
              const clickX = pointer.worldX;
              const clickY = pointer.worldY;

              const target = this.getClosestPointOnWalkablePath(clickX, clickY);
              const clickDistFromPath = Phaser.Math.Distance.Between(clickX, clickY, target.x, target.y);

              // Allow clicks directly on path or within 90px (e.g. clicking animals, signs, or path edges)
              if (clickDistFromPath <= 90) {
                this.walkPlayerTo(pointer.x, pointer.y);
              }
            });

            // Smooth mouse wheel / pinch zooming with bounds clamping
            this.input.on('wheel', (_pointer: Phaser.Input.Pointer, _gameObjects: any, _deltaX: number, deltaY: number) => {
              const targetZoom = Phaser.Math.Clamp(this.cameras.main.zoom - deltaY * 0.0012, 1.0, 2.2);
              this.applyZoom(targetZoom);
            });

            // Create Farmer Avatar Sprite at central farm plaza
            this.createFarmerPlayer(this.canvasW / 2, 420);

            // Initial Room Build & Biome Background Music
            this.currentRoomId = stateRef.current.currentBiome;
            this.buildRoom(this.currentRoomId);
            sounds.setBiome(this.currentRoomId);

            // START ZOOMED IN ON MAP & FOLLOW USER AS THEY MOVE IN TIME
            this.applyZoom(this.defaultZoom);
            this.cameras.main.startFollow(this.player, true, 0.15, 0.15);
            this.cameras.main.centerOn(this.player.x, this.player.y);
          }

          private createFarmerPlayer(x: number, y: number) {
            this.player = this.add.container(x, y);
            this.player.setDepth(50);

            // Soft ground shadow anchored precisely directly under the soles of the boots
            const shadow = this.add.ellipse(0, 0, 30, 9, 0x000000, 0.45);

            // Farmer image sprite with origin at the bottom feet (0.5, 1.0)
            this.playerSprite = this.add.image(0, 0, 'farmer');
            this.playerSprite.setDisplaySize(42, 56);
            this.playerSprite.setOrigin(0.5, 1.0);

            this.player.add([shadow, this.playerSprite]);
            this.physics.add.existing(this.player);

            this.playerBody = this.player.body as Phaser.Physics.Arcade.Body;
            this.playerBody.setCircle(14, -14, -20);
            this.playerBody.setCollideWorldBounds(true);
            this.lastFootprintPos = { x, y };
          }

          private walkPlayerTo(targetX: number, targetY: number) {
            const target = this.getClosestPointOnWalkablePath(targetX, targetY);
            const playerStart = this.isPointOnWalkablePath(this.player.x, this.player.y, 0)
              ? { x: this.player.x, y: this.player.y }
              : this.getClosestPointOnWalkablePath(this.player.x, this.player.y);

            const waypoints = this.findPath(playerStart.x, playerStart.y, target.x, target.y);

            if (
              waypoints.length > 0 &&
              Phaser.Math.Distance.Between(this.player.x, this.player.y, waypoints[0].x, waypoints[0].y) < 14
            ) {
              waypoints.shift();
            }

            if (waypoints.length > 0) {
              this.currentPathWaypoints = waypoints;
              this.moveTarget = waypoints[waypoints.length - 1];

              const ripple = this.add.circle(target.x, target.y, 8, 0xfbbf24, 0.9);
              this.tweens.add({
                targets: ripple,
                scale: 2.2,
                alpha: 0,
                duration: 300,
                onComplete: () => ripple.destroy(),
              });
            }
          }

          public rebuildCurrentRoom(newRestoration?: Record<BiomeId, number> | null) {
            if (newRestoration) {
              this.restorationData = newRestoration;
            }
            this.buildRoom(this.currentRoomId);
          }

          /**
           * Opposite-side room transition handler:
           * Spawns comfortably far away from the edge (180-260px buffer)
           * so it never accidentally triggers an immediate room switch.
           */
          public changeRoom(biome: BiomeId, customSpawn?: { x: number; y: number }) {
            if ((biome === this.currentRoomId && !customSpawn) || this.isTransitioning) return;
            this.isTransitioning = true;
            sounds.playBloom();
            sounds.setBiome(biome);
            this.nextStepTime = this.time ? this.time.now + 600 : 0;

            const previousRoom = this.currentRoomId;

            let executed = false;
            const finishTransition = () => {
              if (executed) return;
              executed = true;

              this.currentRoomId = biome;
              this.buildRoom(biome);

              // Maintain user's zoom setting when moving between locations
              this.applyZoom(this.currentZoom);

              // Determine entry coordinates close to the entrance (safely offset from edge to not trigger back-transition)
              const w = this.canvasW;
              if (customSpawn) {
                this.teleportPlayer(customSpawn.x, customSpawn.y);
              } else if (biome === 'town') {
                if (previousRoom === 'clearing') {
                  // Entering town from Farm: spawn at the eastern road
                  this.teleportPlayer(w - 140, 428);
                  if (this.playerSprite) this.playerSprite.setFlipX(true);
                } else {
                  // Initial spawn on Oakvale Town Main Street
                  this.teleportPlayer(632, 428);
                }
              } else if (biome === 'clearing') {
                // Entering Central Farm from Town or a biome:
                if (previousRoom === 'town') {
                  // Entered from Town on the West -> spawn near the town road entrance
                  this.teleportPlayer(130, 210);
                  if (this.playerSprite) this.playerSprite.setFlipX(false);
                } else if (previousRoom === 'lake') {
                  // Lake is on Left -> entered farm on Left edge, spawn close to entrance at x = 70
                  this.teleportPlayer(70, 420);
                  if (this.playerSprite) this.playerSprite.setFlipX(true);
                } else if (previousRoom === 'grasslands') {
                  // Grasslands is on Right -> entered farm on Right edge, spawn close to entrance at x = w - 70
                  this.teleportPlayer(w - 70, 420);
                  if (this.playerSprite) this.playerSprite.setFlipX(false);
                } else if (previousRoom === 'forest') {
                  // Forest is North-West -> entered farm at North-West lane, spawn close to entrance at y = 70
                  this.teleportPlayer(190, 70);
                } else if (previousRoom === 'tundra') {
                  // Tundra is North-Center -> entered farm at North Avenue, spawn close to entrance at y = 70
                  this.teleportPlayer(w / 2, 70);
                } else if (previousRoom === 'reefs') {
                  // Reefs is South-Center -> entered farm at South Avenue, spawn close to entrance at y = 680
                  this.teleportPlayer(w / 2, 680);
                } else if (previousRoom === 'desert') {
                  // Desert is South-East -> entered farm at South-East lane, spawn close to entrance at y = 680
                  this.teleportPlayer(w - 170, 680);
                } else {
                  this.teleportPlayer(w / 2, 420);
                }
              } else {
                // Entering a specific Biome from Central Farm:
                if (biome === 'lake') {
                  // Exited Farm on Left -> enter Lake on RIGHT edge close to entrance at x = w - 70
                  this.teleportPlayer(w - 70, 375);
                  if (this.playerSprite) this.playerSprite.setFlipX(false);
                } else if (biome === 'grasslands') {
                  // Exited Farm on Right -> enter Grasslands on LEFT edge close to entrance at x = 70
                  this.teleportPlayer(70, 375);
                  if (this.playerSprite) this.playerSprite.setFlipX(true);
                } else if (biome === 'forest' || biome === 'tundra') {
                  // Exited Farm on Top -> enter at BOTTOM edge close to entrance at y = 680
                  this.teleportPlayer(w / 2, 680);
                } else if (biome === 'reefs' || biome === 'desert') {
                  // Exited Farm on Bottom -> enter at TOP edge close to entrance at y = 70
                  this.teleportPlayer(w / 2, 70);
                } else {
                  this.teleportPlayer(w / 2, 375);
                }
              }

              if (biome === 'tundra') {
                this.nextFarmerBreathTime = this.time.now + 350;
              } else {
                this.isShivering = false;
                if (this.playerSprite) {
                  this.playerSprite.x = 0;
                  this.playerSprite.angle = 0;
                }
              }

              // Center camera immediately over player at new spawn and follow
              this.cameras.main.centerOn(this.player.x, this.player.y);
              this.cameras.main.startFollow(this.player, true, 0.15, 0.15);

              this.cameras.main.fadeIn(150, 0, 0, 0);
              this.time.delayedCall(200, () => {
                this.isTransitioning = false;
                // Add 1.2s cooldown so rapid edge/gate triggers cannot happen immediately after spawning
                this.transitionCooldownUntil = this.time.now + 1200;
              });
            };

            this.cameras.main.fadeOut(150, 0, 0, 0);
            this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, finishTransition);
            this.time.delayedCall(220, finishTransition);
          }

          private teleportPlayer(x: number, y: number) {
            this.player.setPosition(x, y);
            if (this.playerBody) {
              this.playerBody.reset(x, y);
              this.playerBody.setVelocity(0, 0);
            }
            this.moveTarget = null;
            this.currentPathWaypoints = [];
            this.cameras.main.centerOn(x, y);
            this.nextStepTime = (this.time ? this.time.now : 0) + 400;
          }

          private isPointOnWalkablePath(x: number, y: number, margin: number = 0): boolean {
            for (const poly of this.pathPolygons) {
              const minX = poly.x - margin;
              const maxX = poly.x + poly.width + margin;
              const minY = poly.y - margin;
              const maxY = poly.y + poly.height + margin;
              if (x >= minX && x <= maxX && y >= minY && y <= maxY) {
                return true;
              }
            }
            return false;
          }

          private getClosestPointOnWalkablePath(x: number, y: number): { x: number; y: number } {
            if (this.pathPolygons.length === 0) {
              return { x, y };
            }

            let bestX = x;
            let bestY = y;
            let minDistanceSq = Number.POSITIVE_INFINITY;

            for (const poly of this.pathPolygons) {
              // Clamp with a small internal margin so the point is safely inside the corridor
              const minX = poly.x + 4;
              const maxX = poly.x + poly.width - 4;
              const minY = poly.y + 4;
              const maxY = poly.y + poly.height - 4;

              const clampedX = minX <= maxX ? Phaser.Math.Clamp(x, minX, maxX) : poly.x + poly.width / 2;
              const clampedY = minY <= maxY ? Phaser.Math.Clamp(y, minY, maxY) : poly.y + poly.height / 2;

              const dSq = (x - clampedX) * (x - clampedX) + (y - clampedY) * (y - clampedY);
              if (dSq < minDistanceSq) {
                minDistanceSq = dSq;
                bestX = clampedX;
                bestY = clampedY;
              }
            }

            return { x: bestX, y: bestY };
          }

          private hasDirectLineOfSight(
            x1: number,
            y1: number,
            x2: number,
            y2: number,
            margin: number = 0
          ): boolean {
            const dist = Phaser.Math.Distance.Between(x1, y1, x2, y2);
            if (dist < 6) return true;

            const stepSize = 10;
            const steps = Math.ceil(dist / stepSize);
            const dx = (x2 - x1) / steps;
            const dy = (y2 - y1) / steps;

            for (let i = 1; i < steps; i++) {
              const sx = x1 + dx * i;
              const sy = y1 + dy * i;
              if (!this.isPointOnWalkablePath(sx, sy, margin)) {
                return false;
              }
            }

            return this.isPointOnWalkablePath(x2, y2, margin);
          }

          private findPath(
            startX: number,
            startY: number,
            targetX: number,
            targetY: number
          ): { x: number; y: number }[] {
            // 1. Direct Line-of-Sight check (fastest path: ~0ms)
            if (this.hasDirectLineOfSight(startX, startY, targetX, targetY, 0)) {
              return [{ x: targetX, y: targetY }];
            }

            // 2. Orthogonal A* Grid Pathfinding
            const TILE = this.TILE_SIZE; // 15px
            const COLS = Math.ceil(this.canvasW / TILE);
            const ROWS = Math.ceil(this.canvasH / TILE);
            const TOTAL_CELLS = COLS * ROWS;

            const toCell = (x: number, y: number) => ({
              c: Phaser.Math.Clamp(Math.floor(x / TILE), 0, COLS - 1),
              r: Phaser.Math.Clamp(Math.floor(y / TILE), 0, ROWS - 1),
            });

            const startCell = toCell(startX, startY);
            const targetCell = toCell(targetX, targetY);

            if (startCell.c === targetCell.c && startCell.r === targetCell.r) {
              return [{ x: targetX, y: targetY }];
            }

            const isCellWalkable = (c: number, r: number): boolean => {
              const cx = c * TILE + TILE / 2;
              const cy = r * TILE + TILE / 2;
              return this.isPointOnWalkablePath(cx, cy, 2);
            };

            const getNearestWalkableCell = (orig: { c: number; r: number }) => {
              if (isCellWalkable(orig.c, orig.r)) return orig;
              for (let radius = 1; radius <= 4; radius++) {
                for (let dc = -radius; dc <= radius; dc++) {
                  for (let dr = -radius; dr <= radius; dr++) {
                    const nc = orig.c + dc;
                    const nr = orig.r + dr;
                    if (nc >= 0 && nc < COLS && nr >= 0 && nr < ROWS && isCellWalkable(nc, nr)) {
                      return { c: nc, r: nr };
                    }
                  }
                }
              }
              return orig;
            };

            const actualStart = getNearestWalkableCell(startCell);
            const actualTarget = getNearestWalkableCell(targetCell);

            const startId = actualStart.r * COLS + actualStart.c;
            const targetId = actualTarget.r * COLS + actualTarget.c;

            const gScore = new Float32Array(TOTAL_CELLS).fill(1e9);
            const cameFrom = new Int32Array(TOTAL_CELLS).fill(-1);
            const inClosed = new Uint8Array(TOTAL_CELLS);

            const heapIds: number[] = [startId];
            const heapScores: number[] = [0];

            const pushHeap = (id: number, f: number) => {
              heapIds.push(id);
              heapScores.push(f);
              let idx = heapIds.length - 1;
              while (idx > 0) {
                const parent = (idx - 1) >> 1;
                if (heapScores[idx] < heapScores[parent]) {
                  const tid = heapIds[idx]; heapIds[idx] = heapIds[parent]; heapIds[parent] = tid;
                  const ts = heapScores[idx]; heapScores[idx] = heapScores[parent]; heapScores[parent] = ts;
                  idx = parent;
                } else {
                  break;
                }
              }
            };

            const popHeap = (): number => {
              const topId = heapIds[0];
              const lastId = heapIds.pop()!;
              const lastScore = heapScores.pop()!;
              if (heapIds.length > 0) {
                heapIds[0] = lastId;
                heapScores[0] = lastScore;
                let idx = 0;
                const len = heapIds.length;
                while (true) {
                  const left = (idx << 1) + 1;
                  const right = left + 1;
                  let smallest = idx;
                  if (left < len && heapScores[left] < heapScores[smallest]) smallest = left;
                  if (right < len && heapScores[right] < heapScores[smallest]) smallest = right;
                  if (smallest !== idx) {
                    const tid = heapIds[idx]; heapIds[idx] = heapIds[smallest]; heapIds[smallest] = tid;
                    const ts = heapScores[idx]; heapScores[idx] = heapScores[smallest]; heapScores[smallest] = ts;
                    idx = smallest;
                  } else {
                    break;
                  }
                }
              }
              return topId;
            };

            gScore[startId] = 0;
            const heuristic = (c: number, r: number) =>
              Math.abs(c - actualTarget.c) + Math.abs(r - actualTarget.r);

            let found = false;
            let iterations = 0;
            const maxIterations = 2500;

            while (heapIds.length > 0 && iterations++ < maxIterations) {
              const currentId = popHeap();
              if (currentId === targetId) {
                found = true;
                break;
              }

              if (inClosed[currentId]) continue;
              inClosed[currentId] = 1;

              const currC = currentId % COLS;
              const currR = Math.floor(currentId / COLS);
              const currG = gScore[currentId];

              const neighbors = [
                { c: currC + 1, r: currR },
                { c: currC - 1, r: currR },
                { c: currC, r: currR + 1 },
                { c: currC, r: currR - 1 },
              ];

              for (const nb of neighbors) {
                if (nb.c < 0 || nb.c >= COLS || nb.r < 0 || nb.r >= ROWS) continue;
                const nbId = nb.r * COLS + nb.c;
                if (inClosed[nbId]) continue;
                if (!isCellWalkable(nb.c, nb.r)) continue;

                const tentativeG = currG + 1;
                if (tentativeG < gScore[nbId]) {
                  cameFrom[nbId] = currentId;
                  gScore[nbId] = tentativeG;
                  const fScore = tentativeG + heuristic(nb.c, nb.r);
                  pushHeap(nbId, fScore);
                }
              }
            }

            if (!found) {
              return [{ x: targetX, y: targetY }];
            }

            // Reconstruct path
            const rawPoints: { x: number; y: number }[] = [];
            let curr = targetId;
            while (curr !== -1) {
              const c = curr % COLS;
              const r = Math.floor(curr / COLS);
              rawPoints.push({ x: c * TILE + TILE / 2, y: r * TILE + TILE / 2 });
              if (curr === startId) break;
              curr = cameFrom[curr];
            }
            rawPoints.reverse();

            if (rawPoints.length <= 1) {
              return [{ x: targetX, y: targetY }];
            }

            rawPoints[0] = { x: startX, y: startY };
            rawPoints[rawPoints.length - 1] = { x: targetX, y: targetY };

            // 3. String-Pulling / Line-of-Sight smoothing
            const smoothed: { x: number; y: number }[] = [];
            let currentIndex = 0;

            while (currentIndex < rawPoints.length - 1) {
              let furthestVisible = currentIndex + 1;
              for (let k = rawPoints.length - 1; k > currentIndex; k--) {
                if (
                  this.hasDirectLineOfSight(
                    rawPoints[currentIndex].x,
                    rawPoints[currentIndex].y,
                    rawPoints[k].x,
                    rawPoints[k].y,
                    0
                  )
                ) {
                  furthestVisible = k;
                  break;
                }
              }
              smoothed.push(rawPoints[furthestVisible]);
              currentIndex = furthestVisible;
            }

            if (smoothed.length > 0) {
              smoothed[smoothed.length - 1] = { x: targetX, y: targetY };
            } else {
              smoothed.push({ x: targetX, y: targetY });
            }

            return smoothed;
          }

          private buildRoom(biome: BiomeId) {
            this.worldContainer.removeAll(true);
            this.easterEggsContainer.removeAll(true);
            this.footprintsContainer.removeAll(true);
            this.signsContainer.removeAll(true);
            this.roomTimers.forEach((t) => t.destroy());
            this.roomTimers = [];
            this.pathPolygons = [];
            this.currentHotspots = [];
            this.nearbyHotspot = null;
            stateRef.current.activeHotspotId = null;
            if (this.player) {
              this.lastFootprintPos = { x: this.player.x, y: this.player.y };
            }

            // Reset miniature easter egg state
            this.mushroomObj = null;
            if (this.mushroomJumpTween) {
              this.mushroomJumpTween.stop();
              this.mushroomJumpTween = null;
            }
            this.tundraIcePatch = null;
            this.isSlidingOnIce = false;
            this.grasslandsGrassPatch = null;
            this.nemoObj = null;
            this.interactiveForestTrees = [];
            if (this.currentSpeechBubble) {
              this.currentSpeechBubble.destroy();
              this.currentSpeechBubble = null;
            }
            this.marlinHoverPrompt = null;
            if (this.playerSprite) {
              this.playerSprite.y = 0;
              this.playerSprite.angle = 0;
            }

            const currentRestorationVal = (this.restorationData?.[biome] ?? stateRef.current.restoration?.[biome] ?? 0);
            const isQuestCompleted = Boolean(stateRef.current.quests?.some((q: any) => q.biome === biome && q.completed));
            const isRestored = currentRestorationVal > 0 || isQuestCompleted;

            if (biome === 'town') {
              this.buildCuteUrbanTownRoom();
            } else if (biome === 'clearing') {
              this.buildMaximalistFarmRoom(isRestored);
            } else {
              this.buildMaximalistBiomeRoom(biome, isRestored);
            }
          }

          private registerHotspot(hs: Hotspot) {
            this.currentHotspots.push(hs);
          }

          // ===============================================================
          // ✨ INTERACTIVE OBJECT HOVER GLOW HELPER
          // Makes clickable objects glow radiant golden amber on hover
          // ===============================================================
          private makeClickableAndGlow(
            target: any,
            onClick?: (pointer: Phaser.Input.Pointer) => void,
            options?: {
              glowRadius?: number;
              glowColor?: number;
              parentContainer?: Phaser.GameObjects.Container;
              glowOffset?: { x: number; y: number };
            }
          ) {
            target.setInteractive({ useHandCursor: true });

            let activeGlow: Phaser.GameObjects.Image | null = null;
            let activeTween: Phaser.Tweens.Tween | null = null;

            target.on('pointerover', () => {
              if (stateRef.current.isAnyPopupOpen) return;
              // 1. Highlight tint on sprite
              if (typeof target.setTint === 'function') {
                target.setTint(0xfff8b0);
              }

              // 2. Additive luminous glow halo aura
              if (!activeGlow && this.textures.exists('glow_aura')) {
                const ox = options?.glowOffset?.x ?? 0;
                const oy = options?.glowOffset?.y ?? 0;
                const gx = target.x !== undefined ? target.x + ox : ox;
                const gy = target.y !== undefined ? target.y + oy : oy;
                const container = options?.parentContainer || target.parentContainer;

                if (container && typeof container.add === 'function') {
                  activeGlow = this.add.image(gx, gy, 'glow_aura');
                  const radius = options?.glowRadius || Math.max(target.displayWidth || 60, target.displayHeight || 60) * 1.35;
                  activeGlow.setDisplaySize(radius, radius);
                  activeGlow.setBlendMode(Phaser.BlendModes.ADD);
                  activeGlow.setTint(options?.glowColor || 0xffea00);
                  activeGlow.setAlpha(0.7);
                  container.add(activeGlow);
                  container.sendToBack(activeGlow);
                  activeTween = this.tweens.add({
                    targets: activeGlow,
                    alpha: { from: 0.5, to: 0.95 },
                    duration: 650,
                    yoyo: true,
                    repeat: -1,
                  });
                }
              }

              // 3. WebGL postFX glow if supported
              try {
                if (target.postFX?.addGlow) {
                  target._hoverGlowFX = target.postFX.addGlow(0xfde047, 4, 0, false, 0.1, 8);
                }
              } catch {}
            });

            target.on('pointerout', () => {
              if (typeof target.clearTint === 'function') {
                target.clearTint();
              }
              if (activeTween) {
                activeTween.stop();
                activeTween = null;
              }
              if (activeGlow) {
                activeGlow.destroy();
                activeGlow = null;
              }
              try {
                if (target._hoverGlowFX && target.postFX?.remove) {
                  target.postFX.remove(target._hoverGlowFX);
                  target._hoverGlowFX = null;
                }
              } catch {}
            });

            if (onClick) {
              target.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
                pointer.event?.stopPropagation?.();
                this.ignorePathClickUntil = this.time.now + 250;
                if (stateRef.current.isAnyPopupOpen) return;
                onClick(pointer);
              });
            }
          }

          // ===============================================================
          // 🪵 VINTAGE WOODEN POSTED SIGN HELPER (COMPACT RUSTIC SIGNS)
          // Crisp, high-resolution (3x) text with balanced, slim wooden posts
          // ===============================================================
          private createVintageWoodenSign(
            x: number,
            y: number,
            title: string,
            subtitle?: string,
            width: number = 135,
            baseHeight: number = 28,
            statusColor: string = '#fde68a',
            onClick?: () => void,
            postPos: 'bottom' | 'top' | 'none' = 'bottom'
          ): Phaser.GameObjects.Container {
            const container = this.add.container(x, y);

            // Legible pixel art font: Silkscreen at 3x resolution for tack-sharp camera zoom
            const pixelFont = "'Silkscreen', monospace";

            // Title Text: Pure white, clean 1.0px outline, resolution: 3 to stay crisp and readable
            const titleFontSize = subtitle ? '11px' : '11.5px';
            const titleText = this.add.text(0, 0, title, {
              fontSize: titleFontSize,
              fontStyle: 'bold',
              fontFamily: pixelFont,
              color: '#ffffff',
              stroke: '#140702',
              strokeThickness: 1.0,
              shadow: { offsetX: 0.5, offsetY: 0.8, color: '#140702', blur: 0, fill: true },
              wordWrap: { width: width - 12, useAdvancedWrap: true },
              align: 'center',
              resolution: 3,
            }).setOrigin(0.5);

            let subText: Phaser.GameObjects.Text | null = null;
            if (subtitle) {
              subText = this.add.text(0, 0, subtitle, {
                fontSize: '9.5px',
                fontStyle: 'normal',
                fontFamily: pixelFont,
                color: statusColor || '#fde68a',
                stroke: '#140702',
                strokeThickness: 1.0,
                shadow: { offsetX: 0.5, offsetY: 0.8, color: '#140702', blur: 0, fill: true },
                wordWrap: { width: width - 12, useAdvancedWrap: true },
                align: 'center',
                resolution: 3,
              }).setOrigin(0.5);
            }

            // Compact padding so sign fits Users snugly around text without bulky billboard edges
            const titleHeight = Math.ceil(titleText.height);
            const subHeight = subText ? Math.ceil(subText.height) : 0;
            const textSpacing = 2;
            const verticalPadding = 8;
            const totalContentHeight = titleHeight + (subHeight > 0 ? subHeight + textSpacing : 0);
            const actualHeight = Math.max(baseHeight, Math.round(totalContentHeight + verticalPadding));

            // Integer-rounded positioning to prevent subpixel rasterization blurring
            if (subText) {
              titleText.y = Math.round(-actualHeight / 2 + verticalPadding / 2 + titleHeight / 2);
              subText.y = Math.round(titleText.y + titleHeight / 2 + textSpacing + subHeight / 2);
            } else {
              titleText.y = 0;
            }

            // 1. Slim Sturdy Wooden Post (compact 8px width)
            if (postPos === 'bottom') {
              const post = this.add.rectangle(0, Math.round(actualHeight / 2 + 7), 8, 14, 0x451a03);
              const postHighlight = this.add.rectangle(-1.5, Math.round(actualHeight / 2 + 7), 2, 12, 0x78350f);
              container.add([post, postHighlight]);
            } else if (postPos === 'top') {
              const post = this.add.rectangle(0, Math.round(-actualHeight / 2 - 7), 8, 14, 0x451a03);
              const postHighlight = this.add.rectangle(-1.5, Math.round(-actualHeight / 2 - 7), 2, 12, 0x78350f);
              container.add([post, postHighlight]);
            }

            // 2. Vintage Wooden Plank Board (Pixel-aligned, high contrast)
            const shadow = this.add.rectangle(1.5, 1.5, width, actualHeight, 0x000000, 0.4);
            const boardRim = this.add.rectangle(0, 0, width, actualHeight, 0x3e1a06);
            const boardFace = this.add.rectangle(0, 0, width - 3, actualHeight - 3, 0x78350f);
            const grain1 = this.add.rectangle(0, Math.round(-actualHeight / 4), width - 8, 1, 0x92400e, 0.4);
            const grain2 = this.add.rectangle(0, Math.round(actualHeight / 4), width - 8, 1, 0x5c2c16, 0.4);

            // Small corner nail rivets
            const nail1 = this.add.circle(-Math.round(width / 2) + 5, -Math.round(actualHeight / 2) + 5, 1.5, 0xd97706);
            const nail2 = this.add.circle(Math.round(width / 2) - 5, -Math.round(actualHeight / 2) + 5, 1.5, 0xd97706);
            const nail3 = this.add.circle(-Math.round(width / 2) + 5, Math.round(actualHeight / 2) - 5, 1.5, 0xd97706);
            const nail4 = this.add.circle(Math.round(width / 2) - 5, Math.round(actualHeight / 2) - 5, 1.5, 0xd97706);

            container.add([shadow, boardRim, boardFace, grain1, grain2, nail1, nail2, nail3, nail4]);
            container.add(titleText);
            if (subText) {
              container.add(subText);
            }

            if (onClick) {
              this.makeClickableAndGlow(boardFace, onClick, { parentContainer: container, glowRadius: width * 1.15 });
              titleText.setInteractive({ useHandCursor: true });
              titleText.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
                pointer.event?.stopPropagation?.();
                this.ignorePathClickUntil = this.time.now + 250;
                onClick();
              });
              if (subText) {
                subText.setInteractive({ useHandCursor: true });
                subText.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
                  pointer.event?.stopPropagation?.();
                  this.ignorePathClickUntil = this.time.now + 250;
                  onClick();
                });
              }
            }

            this.signsContainer.add(container);
            return container;
          }

          // ===============================================================
          // 🏷️ INTEGRATED SHOP EMBLEM SIGN (WOODEN HANGING ICON PLAQUE)
          // ===============================================================
          private createIntegratedShopEmblemSign(
            x: number,
            y: number,
            iconSprite: string,
            woodColor: number,
            trimColor: number,
            onClick?: () => void
          ) {
            const container = this.add.container(x, y);

            // Subtle mounting bracket/post connecting sign into the shop eaves
            const bracket = this.add.rectangle(0, -11, 14, 4, 0x3b200d);
            const chainL = this.add.rectangle(-5, -8, 1.5, 5, 0x57534e);
            const chainR = this.add.rectangle(5, -8, 1.5, 5, 0x57534e);

            // Warm wooden plaque blended into the building facade
            const w = 24;
            const h = 20;
            const shadow = this.add.rectangle(1, 2, w, h, 0x000000, 0.28);
            const rim = this.add.rectangle(0, 1, w, h, trimColor);
            const face = this.add.rectangle(0, 1, w - 3, h - 3, woodColor);

            const emblem = this.add.image(0, 1, iconSprite);
            emblem.setDisplaySize(14, 14);

            container.add([bracket, chainL, chainR, shadow, rim, face, emblem]);

            if (onClick) {
              this.makeClickableAndGlow(face, onClick, { parentContainer: container, glowRadius: w + 4 });
            }
            this.worldContainer.add(container);
            return container;
          }

          // ===============================================================
          // 🏘️ CUTE URBAN TOWN: OAKVALE (1400x750 SCREEN-WIDE)
          // ===============================================================
          private buildCuteUrbanTownRoom() {
            const w = this.canvasW;
            const h = this.canvasH;

            // 1. Lush Green Park & Meadow Ground (Not cobblestone-heavy!)
            const ground = this.add.tileSprite(w / 2, h / 2, w, h, 'town_ground');
            this.worldContainer.add(ground);

            // 2. Clean, Even Single Main Street + Dead-End Fountain Cul-de-Sac (NO path going off left side!)
            this.pathPolygons = [
              // Dead-End Fountain Cul-de-Sac on the West end of the road (stops at x = 136, NO left path!)
              new Phaser.Geom.Rectangle(136, 368, 132, 128),
              // Single Smooth Horizontal Main Street running East to the Farm
              new Phaser.Geom.Rectangle(268, 396, w - 208, 72),
              // Short Path South to the Oakvale Town Pool
              new Phaser.Geom.Rectangle(1096, 468, 56, 136),
            ];

            // Render Seamless Pebble Texture on the Road & Cul-de-Sac
            this.renderBiomePaths('path_town');

            // 3. Dead-End Fountain at the West Terminus of the Road (Generated sprite + Animated Flowing Water!)
            const fountainX = 198;
            const fountainY = 426;
            const fountain = this.add.image(fountainX, fountainY, 'town_fountain');
            fountain.setDisplaySize(130, 136);
            this.worldContainer.add(fountain);

            // Animated Flowing Water Jets & Sparkling Basin Ripples
            const fountainFlowTimer = this.time.addEvent({
              delay: 140,
              loop: true,
              callback: () => {
                // Spawn two water droplets arcing left & right from the top spout into the basin
                [-1, 1].forEach((dir) => {
                  const drop = this.add.circle(
                    fountainX + dir * 4,
                    fountainY - 38,
                    Phaser.Math.FloatBetween(1.8, 2.8),
                    Phaser.Math.RND.pick([0xe0f2fe, 0x7dd3fc, 0x38bdf8]),
                    0.9
                  );
                  this.worldContainer.add(drop);
                  const targetX = fountainX + dir * Phaser.Math.Between(22, 34);
                  const targetY = fountainY + Phaser.Math.Between(6, 14);
                  this.tweens.add({
                    targets: drop,
                    x: targetX,
                    y: { value: targetY, ease: 'Quad.easeIn' },
                    alpha: { from: 0.95, to: 0.1 },
                    duration: 520,
                    onComplete: () => {
                      drop.destroy();
                    },
                  });
                });
              },
            });
            this.roomTimers.push(fountainFlowTimer);

            const fountainShimmerTimer = this.time.addEvent({
              delay: 650,
              loop: true,
              callback: () => {
                const rx = fountainX + Phaser.Math.Between(-30, 30);
                const ry = fountainY + Phaser.Math.Between(4, 16);
                const ring = this.add.ellipse(rx, ry, 8, 4, 0xffffff, 0);
                ring.setStrokeStyle(1.2, 0xe0f2fe, 0.75);
                this.worldContainer.add(ring);
                this.tweens.add({
                  targets: ring,
                  scaleX: 2.2,
                  scaleY: 1.8,
                  alpha: 0,
                  duration: 700,
                  ease: 'Sine.easeOut',
                  onComplete: () => ring.destroy(),
                });
              },
            });
            this.roomTimers.push(fountainShimmerTimer);

            // 4. Extra Greenery: Generated Flowering Bushes & Trees (No polygon bushes!)
            const bushPositions = [
              { x: 112, y: 365 },
              { x: 105, y: 428 },
              { x: 112, y: 492 },
              { x: 175, y: 338 },
              { x: 175, y: 520 },
              { x: 1015, y: 342 },
              { x: 1128, y: 342 },
              { x: 1055, y: 520 },
              { x: 1292, y: 520 },
            ];
            bushPositions.forEach((bp) => {
              const bush = this.add.image(bp.x, bp.y, 'town_bush');
              bush.setDisplaySize(54, 46);
              this.worldContainer.add(bush);
            });

            const treePositions = [
              // West Green Park (Blocking off left side behind fountain with lush nature)
              { x: 58, y: 170 },
              { x: 92, y: 275 },
              { x: 52, y: 390 },
              { x: 64, y: 505 },
              { x: 95, y: 625 },
              { x: 185, y: 245 },
              { x: 195, y: 615 },
              // North Canopy Behind Shops
              { x: 255, y: 135 },
              { x: 1185, y: 225 },
              { x: 1315, y: 145 },
              // South-East Park Grove (framing the Town Pool)
              { x: 1058, y: 635 },
              { x: 1308, y: 615 },
            ];
            treePositions.forEach((pos, idx) => {
              const tree = this.add.image(pos.x, pos.y, 'trees');
              tree.setDisplaySize(88, 88).setOrigin(0.5, 0.85);
              this.worldContainer.add(tree);
              this.tweens.add({
                targets: tree,
                angle: { from: -2, to: 2 },
                duration: 2200 + (idx % 5) * 320,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut',
              });
            });

            // 5. COMMERCIAL SHOPS — Closer Together, Along One Road & On the SAME Side (North Side)!
            const shopRow: {
              id: 'bakery' | 'coffee_shop' | 'grocer' | 'diner' | 'florist' | 'farm_supply';
              sprite: string;
              x: number;
              y: number;
              emblemSprite: string;
              signBg: number;
              signBorder: number;
              hotspotName: string;
            }[] = [
              {
                id: 'bakery',
                sprite: 'bakery',
                x: 322,
                y: 262,
                emblemSprite: 'produce_bread',
                signBg: 0x7c2d12,
                signBorder: 0xd97706,
                hotspotName: 'Enter Bakery',
              },
              {
                id: 'coffee_shop',
                sprite: 'coffee_shop',
                x: 456,
                y: 262,
                emblemSprite: 'produce_coffee_cup',
                signBg: 0x451a03,
                signBorder: 0x92400e,
                hotspotName: 'Enter Coffee Shop',
              },
              {
                id: 'grocer',
                sprite: 'grocer',
                x: 590,
                y: 262,
                emblemSprite: 'produce_apple',
                signBg: 0x14532d,
                signBorder: 0x4d7c0f,
                hotspotName: 'Enter Grocery Store',
              },
              {
                id: 'diner',
                sprite: 'diner',
                x: 724,
                y: 262,
                emblemSprite: 'produce_rice',
                signBg: 0x7f1d1d,
                signBorder: 0xb45309,
                hotspotName: 'Enter Diner',
              },
              {
                id: 'florist',
                sprite: 'florist',
                x: 858,
                y: 262,
                emblemSprite: 'produce_sunflower',
                signBg: 0x115e59,
                signBorder: 0xca8a04,
                hotspotName: 'Enter Florist Shop',
              },
              {
                id: 'farm_supply',
                sprite: 'farm_supply',
                x: 992,
                y: 262,
                emblemSprite: 'produce_wheat',
                signBg: 0x5c2c16,
                signBorder: 0xb45309,
                hotspotName: 'Enter Farm Supply',
              },
            ];

            shopRow.forEach((shop) => {
              const bldg = this.add.image(shop.x, shop.y, shop.sprite);
              bldg.setDisplaySize(136, 136);
              const enterShop = () => {
                sounds.playClick();
                stateRef.current.openTownBuilding(shop.id);
              };
              this.makeClickableAndGlow(bldg, enterShop);
              this.worldContainer.add(bldg);

              // Small emblem sign integrated directly into the building facade
              this.createIntegratedShopEmblemSign(
                shop.x,
                shop.y - 26,
                shop.emblemSprite,
                shop.signBg,
                shop.signBorder,
                enterShop
              );

              this.registerHotspot({
                id: `town_bldg_${shop.id}`,
                name: shop.hotspotName,
                x: shop.x,
                y: shop.y + 82,
                iconSprite: shop.sprite,
                type: 'town_building',
                buildingId: shop.id,
              });
            });

            // 6. GRANDMA'S HOUSE (Consistent with the other houses)
            const grandmaHouse = this.add.image(1126, 262, 'grandma_porch');
            grandmaHouse.setDisplaySize(136, 136);
            this.makeClickableAndGlow(grandmaHouse, () => {
              sounds.playClick();
              stateRef.current.openTownBuilding('grandma');
            });
            this.worldContainer.add(grandmaHouse);

            // FULL PERSON: Grandma Evelyn standing right in front of her porch (stays right here when talking!)
            const grandmaPerson = this.add.image(1126, 355, 'person_grandma');
            grandmaPerson.setDisplaySize(38, 76).setOrigin(0.5, 1.0);
            this.tweens.add({
              targets: grandmaPerson,
              y: { from: 355, to: 352 },
              duration: 1300,
              yoyo: true,
              repeat: -1,
              ease: 'Sine.easeInOut',
            });
            this.makeClickableAndGlow(grandmaPerson, () => {
              sounds.playClick();
              stateRef.current.openTownBuilding('grandma');
            }, { glowRadius: 72 });
            this.worldContainer.add(grandmaPerson);

            this.registerHotspot({
              id: 'town_bldg_grandma',
              name: 'Talk to Grandma Evelyn',
              x: 1126,
              y: 355,
              iconSprite: 'person_grandma',
              type: 'town_building',
              buildingId: 'grandma',
            });

            // 7. OTHER SIDE OF THE ROAD (South Side): Decorative NPC Buildings for Street Symmetry
            const npcBuildingKeys = ['npc_bldg_1', 'npc_bldg_2', 'npc_bldg_3', 'npc_bldg_4', 'npc_bldg_5'];
            const npcXs = [322, 488, 654, 820, 986];
            npcXs.forEach((nx, idx) => {
              const npcBldg = this.add.image(nx, 560, npcBuildingKeys[idx]);
              npcBldg.setDisplaySize(140, 140);
              this.worldContainer.add(npcBldg);
            });

            // 7b. OAKVALE TOWN SWIMMING POOL (South-East Park) & RETIRED FARMER
            const poolX = 1200;
            const poolY = 580;

            const poolSprite = this.add.image(poolX, poolY, 'town_pool');
            poolSprite.setDisplaySize(166, 114);
            this.worldContainer.add(poolSprite);

            // Animated sparkling water splashes & shimmering ripples (matching the fountain!)
            const poolSplashTimer = this.time.addEvent({
              delay: 200,
              loop: true,
              callback: () => {
                const sx = poolX + Phaser.Math.Between(-38, 34);
                const sy = poolY + Phaser.Math.Between(-18, 16);
                const drop = this.add.circle(
                  sx,
                  sy,
                  Phaser.Math.FloatBetween(1.6, 2.6),
                  Phaser.Math.RND.pick([0xe0f2fe, 0x7dd3fc, 0x38bdf8]),
                  0.85
                );
                this.worldContainer.add(drop);
                this.tweens.add({
                  targets: drop,
                  x: sx + Phaser.Math.Between(-8, 8),
                  y: { value: sy - Phaser.Math.Between(6, 12), ease: 'Sine.easeOut' },
                  alpha: { from: 0.9, to: 0 },
                  duration: 480,
                  onComplete: () => drop.destroy(),
                });
              },
            });
            this.roomTimers.push(poolSplashTimer);

            const poolRippleTimer = this.time.addEvent({
              delay: 650,
              loop: true,
              callback: () => {
                const rx = poolX + Phaser.Math.Between(-40, 34);
                const ry = poolY + Phaser.Math.Between(-18, 18);
                const ring = this.add.ellipse(rx, ry, 10, 5, 0xffffff, 0);
                ring.setStrokeStyle(1.2, 0xe0f2fe, 0.8);
                this.worldContainer.add(ring);
                this.tweens.add({
                  targets: ring,
                  scaleX: 2.3,
                  scaleY: 1.8,
                  alpha: 0,
                  duration: 800,
                  ease: 'Sine.easeOut',
                  onComplete: () => ring.destroy(),
                });
              },
            });
            this.roomTimers.push(poolRippleTimer);

            if (stateRef.current.hasFarmerRetired) {
              const retiredFarmerX = poolX - 88;
              const retiredFarmerY = poolY + 18;
              const retiredFarmer = this.add.image(retiredFarmerX, retiredFarmerY, 'farmer');
              retiredFarmer.setDisplaySize(44, 62).setOrigin(0.5, 1.0);
              this.tweens.add({
                targets: retiredFarmer,
                y: { from: retiredFarmerY, to: retiredFarmerY - 3 },
                duration: 1400,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut',
              });
              const openConsult = () => {
                sounds.playClick();
                stateRef.current.openFarmerConsultModal();
              };
              this.makeClickableAndGlow(retiredFarmer, openConsult, { glowRadius: 80 });
              this.worldContainer.add(retiredFarmer);

              this.createVintageWoodenSign(
                retiredFarmerX,
                retiredFarmerY + 18,
                '👨‍🌾 Retired Farmer',
                'Ask about any crop!',
                138,
                26,
                '#7dd3fc',
                openConsult,
                'bottom'
              );

              this.registerHotspot({
                id: 'town_retired_farmer',
                name: 'Consult Farmer Barnaby',
                x: retiredFarmerX,
                y: retiredFarmerY,
                iconSprite: 'farmer',
                type: 'farmer_consult',
              });
            }

            // 8. Unlit Street Lampposts Spaced Further Apart & OFF the Road!
            const lampXs = [278, 542, 806, 1070];
            lampXs.forEach((lx) => {
              // North sidewalk lamppost (off the road, base at y = 382)
              const nLamp = this.add.image(lx, 382, 'street_lamp').setDisplaySize(34, 86).setOrigin(0.5, 1.0);
              // South grass/sidewalk lamppost (off the road, base at y = 496)
              const sLamp = this.add.image(lx, 496, 'street_lamp').setDisplaySize(34, 86).setOrigin(0.5, 1.0);
              this.worldContainer.add([nLamp, sLamp]);
            });

            // 9. Eastern Road Edge: Generated Wooden Arrow Sign Pointing to the Central Farm
            const triggerFarm = () => {
              sounds.playClick();
              stateRef.current.setCurrentBiome('clearing');
            };

            const farmRoadContainer = this.add.container(w - 65, 430);
            const roadTile = this.add.tileSprite(15, 0, 130, 68, 'path_farm');
            roadTile.setAlpha(0.0, 1.0, 0.0, 1.0);
            farmRoadContainer.add(roadTile);
            farmRoadContainer.setSize(115, 68);
            farmRoadContainer.setInteractive({ useHandCursor: true });
            farmRoadContainer.on('pointerdown', triggerFarm);
            this.worldContainer.add(farmRoadContainer);

            const farmArrowSign = this.add.image(w - 78, 395, 'farm_arrow_sign');
            farmArrowSign.setDisplaySize(76, 88).setOrigin(0.5, 1.0);
            this.makeClickableAndGlow(farmArrowSign, triggerFarm, { glowRadius: 96 });
            this.worldContainer.add(farmArrowSign);

            this.registerHotspot({
              id: 'town_gate_farm',
              name: 'Travel to Farm',
              x: w - 85,
              y: 430,
              type: 'gate',
              targetBiome: 'clearing',
            });
          }

          // ===============================================================
          // 🏡 FULL-WIDTH HORIZONTAL BAYER FARM (1400x750 SCREEN-WIDE)
          // ===============================================================
          private buildMaximalistFarmRoom(isFarmRestoredParam?: boolean) {
            const w = this.canvasW;
            const h = this.canvasH;
            const currentRestorationVal = (this.restorationData?.['clearing'] ?? stateRef.current.restoration?.['clearing'] ?? 0);
            const isQuestCompleted = Boolean(stateRef.current.quests?.some((q: any) => q.biome === 'clearing' && q.completed));
            const isFarmRestored = isFarmRestoredParam ?? (currentRestorationVal > 0 || isQuestCompleted);

            // 1. Detailed Grass Background spanning full width
            const grassKey = isFarmRestored ? 'grass_flourish' : 'grass_dead';
            const lawn = this.add.image(w / 2, h / 2, grassKey);
            lawn.setDisplaySize(w, h);
            this.worldContainer.add(lawn);

            // 2. Walkable Dirt Path Network (Connected core farm loop + biome exits unlocked as seeds are planted)
            const isPlanted = (b: FarmCropBiome) => stateRef.current.isBiomePathUnlocked(b);
            this.pathPolygons = [
              // Central Main Plaza
              new Phaser.Geom.Rectangle(w / 2 - 70, 350, 140, 140),
              // Core Horizontal Farm Avenue (connects West Town Connector to Central Plaza & East Desert/Grasslands junction)
              new Phaser.Geom.Rectangle(160, 390, w - 300, 60),
              // West Town Road leading offscreen West to Oakvale Town + Connector down to Main Farm Avenue
              new Phaser.Geom.Rectangle(-60, 180, 280, 60),
              new Phaser.Geom.Rectangle(160, 180, 60, 270),
              // Path leading down from Main Farm Avenue to Water Conservation Pledge station
              new Phaser.Geom.Rectangle(w / 2 - 390, 450, 60, 140),
            ];
            if (isPlanted('lake')) {
              // West Highway extending offscreen West to Crystal Lake
              this.pathPolygons.push(new Phaser.Geom.Rectangle(-60, 390, 220, 60));
            }
            if (isPlanted('grasslands')) {
              // East Highway extending offscreen East to Prairie Grasslands
              this.pathPolygons.push(new Phaser.Geom.Rectangle(w - 200, 390, 260, 60));
            }
            if (isPlanted('tundra')) {
              // North Avenue extending offscreen North to Glacial Tundra
              this.pathPolygons.push(new Phaser.Geom.Rectangle(w / 2 - 30, -60, 60, 410));
            }
            if (isPlanted('reefs')) {
              // South Avenue extending offscreen South to Coral Reefs
              this.pathPolygons.push(new Phaser.Geom.Rectangle(w / 2 - 30, 490, 60, 320));
            }
            if (isPlanted('forest')) {
              // North-West Lane extending offscreen North to Forest
              this.pathPolygons.push(new Phaser.Geom.Rectangle(160, -60, 60, 240));
            }
            if (isPlanted('desert')) {
              // South-East Lane extending offscreen South to Desert
              this.pathPolygons.push(new Phaser.Geom.Rectangle(w - 200, 450, 60, 360));
            }

            // Render Packed Dirt Paths
            this.renderBiomePaths('path_farm');

            // 3. Buildings & Orchard Grove
            // Farmhouse Cottage (clickable with hover glow)
            const house = this.add.image(w / 2 - 360, 120, 'house');
            house.setDisplaySize(140, 140);
            this.makeClickableAndGlow(house, () => {
              sounds.playClick();
              stateRef.current.openProfileOnDonations();
            });
            this.worldContainer.add(house);

            // Clumped Orchard Grove
            const trees1 = this.add.image(w / 2 - 230, 115, 'trees').setDisplaySize(95, 95).setOrigin(0.5, 0.85);
            const trees2 = this.add.image(w / 2 - 150, 110, 'trees').setDisplaySize(95, 95).setOrigin(0.5, 0.85);
            const trees3 = this.add.image(w / 2 - 190, 145, 'trees').setDisplaySize(100, 100).setOrigin(0.5, 0.85);
            this.worldContainer.add([trees1, trees2, trees3]);

            // Dynamic tree wind swaying tweens
            [trees1, trees2, trees3].forEach((t, i) => {
              this.tweens.add({
                targets: t,
                angle: { from: -2.2, to: 2.2 },
                duration: 2400 + i * 400,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut',
                delay: i * 300,
              });
            });

            // Ambient gentle leaves drifting from the orchard
            const orchardLeafTimer = this.time.addEvent({
              delay: 1100,
              loop: true,
              callback: () => {
                const lx = Phaser.Math.Between(w / 2 - 260, w / 2 - 130);
                const ly = Phaser.Math.Between(90, 150);
                const leaf = this.add.ellipse(lx, ly, 5, 2.5, isFarmRestored ? 0x22c55e : 0x78716c, 0.8);
                this.worldContainer.add(leaf);
                this.tweens.add({
                  targets: leaf,
                  x: lx + Phaser.Math.Between(40, 110),
                  y: ly + Phaser.Math.Between(70, 160),
                  angle: 180,
                  alpha: 0,
                  duration: 2600,
                  ease: 'Quad.easeOut',
                  onComplete: () => leaf.destroy(),
                });
              },
            });
            this.roomTimers.push(orchardLeafTimer);

            // Barn & Silo (clickable with hover glow - opens Red Barn Crop Market)
            const barn = this.add.image(w / 2 + 350, 120, 'barn');
            barn.setDisplaySize(150, 150);
            this.makeClickableAndGlow(barn, () => {
              sounds.playClick();
              stateRef.current.setIsBarnModalOpen(true);
            });
            this.worldContainer.add(barn);

            // Moving Windmill (Clean energy for the farm, uses images, NOT polygons!)
            // Sits on the open lawn south of the main road, clear of every crop plot
            this.renderFarmWindmill(w / 2 + 150, 565);

            // 4. Six Dedicated Crop Fields (Displays Specific Dead, Baby, or Flourishing Image!)
            this.renderFarmCropField(w / 2 - 360, 290, 'lake', 'Golden Sweet Corn', 'Lake Water Polluted');
            this.renderFarmCropField(w / 2 - 170, 290, 'forest', 'Canopy Coffee Orchard', 'Wildfire Smoke Blight');
            this.renderFarmCropField(w / 2 + 170, 200, 'tundra', 'Glacial Winter Wheat', 'Coal Soot Fallout');
            this.renderFarmCropField(w / 2 + 350, 290, 'grasslands', 'Giant Sunflowers', 'Pesticide & Topsoil Loss');
            this.renderFarmCropField(w / 2 - 170, 580, 'reefs', 'Tidal Rice & Kelp', 'Boat Propellers & Oil');
            this.renderFarmCropField(w / 2 + 330, 580, 'desert', 'Sugar Melons', 'Aquifer Depleted');

            // 5. Elemental Biome Portals (Replaced signs with living environmental indicators)
            this.renderElementalBiomePortals();

            // 6. Farm Activity Station (Extinguish Wildfire Flare-ups)
            this.spawnBiomeQuestStation('clearing', isFarmRestored);

            // 7. Retiring Farmer NPC (present on the farm until the player takes over the farm)
            if (!stateRef.current.hasFarmerRetired) {
              const retiringFarmerX = w / 2 - 115;
              const retiringFarmerY = 415;
              const retiringFarmer = this.add.image(retiringFarmerX, retiringFarmerY, 'farmer');
              retiringFarmer.setDisplaySize(46, 64).setOrigin(0.5, 1.0);
              this.tweens.add({
                targets: retiringFarmer,
                y: { from: retiringFarmerY, to: retiringFarmerY - 3 },
                duration: 1300,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut',
              });
              const openIntro = () => {
                sounds.playClick();
                stateRef.current.openFarmerIntroModal();
              };
              this.makeClickableAndGlow(retiringFarmer, openIntro, { glowRadius: 85 });
              this.worldContainer.add(retiringFarmer);

              this.createVintageWoodenSign(
                retiringFarmerX,
                retiringFarmerY + 18,
                '👨‍🌾 Farmer Barnaby',
                'Click to Talk!',
                135,
                26,
                '#fde68a',
                openIntro,
                'bottom'
              );

              this.registerHotspot({
                id: 'farm_retiring_farmer',
                name: 'Talk to Farmer Barnaby',
                x: retiringFarmerX,
                y: retiringFarmerY,
                iconSprite: 'farmer',
                type: 'farmer_intro',
              });
            }

            // NOTE: Per specification, no easter eggs are on the farm!
          }

          private renderBiomePaths(textureKey: string) {
            this.pathPolygons.forEach((poly) => {
              const tile = this.add.tileSprite(
                poly.x,
                poly.y,
                poly.width,
                poly.height,
                textureKey
              ).setOrigin(0, 0);
              this.worldContainer.add(tile);
            });
          }

          // ===============================================================
          // 💨 RENEWABLE ENERGY MOVING WINDMILL (IMAGES, NOT POLYGONS!)
          // ===============================================================
          private renderFarmWindmill(x: number, y: number) {
            const container = this.add.container(x, y);
            container.setDepth(14);

            // Soft shadow
            const shadow = this.add.ellipse(0, 68, 90, 26, 0x000000, 0.35);

            // Windmill Tower image (real PNG image, NO polygons!)
            const tower = this.add.image(0, 0, 'windmill_tower');
            tower.setDisplaySize(115, 150);

            // Windmill Blades image (centered rotor, real PNG image, NO polygons!)
            // Placed at rotor axle hub near the top of the tower
            const blades = this.add.image(0, -38, 'windmill_blades');
            blades.setDisplaySize(135, 135);
            blades.setOrigin(0.5, 0.5);

            container.add([shadow, tower, blades]);
            this.worldContainer.add(container);

            // Continuous rotating blades tween (windmill that moves!)
            const spinTween = this.tweens.add({
              targets: blades,
              angle: 360,
              duration: 4600,
              repeat: -1,
              ease: 'Linear',
            });

            // Fast spin while a recent boost is active (survives the room rebuild that the boost triggers)
            const applyBoostSpin = () => {
              const remaining = this.windmillBoostUntil - this.time.now;
              if (remaining <= 0) return;
              spinTween.setTimeScale(2.6);
              this.time.delayedCall(remaining, () => spinTween.setTimeScale(1.0));
            };
            applyBoostSpin();

            // Click: shave 10 seconds off the remaining grow time of every restored crop
            const onWindmillClick = () => {
              sounds.playRustle();
              this.windmillBoostUntil = this.time.now + 2200;
              applyBoostSpin();
              const boosted = stateRef.current.boostGrowingCrops(10_000);
              if (boosted === 0) {
                this.spawnFloatingBubble(x, y - 75, '💨 Eco-Windmill: No sprouts growing right now. Harvest a restored crop first!');
              }
            };

            // Clickable and glows on hover!
            this.makeClickableAndGlow(tower, onWindmillClick, { parentContainer: container, glowRadius: 130 });
            this.makeClickableAndGlow(blades, onWindmillClick, { parentContainer: container, glowRadius: 140 });

            // Vintage wooden sign beside the windmill
            this.createVintageWoodenSign(
              x,
              y + 80,
              '💨 ECO-WINDMILL',
              'Tap: crops grow 10s faster!',
              165,
              28,
              '#93c5fd',
              onWindmillClick,
              'bottom'
            );
          }

          // CROP FIELD: Displays Empty Plot, Dead Picture, Baby Sprouts, or Flourishing Picture with Vintage Wooden Sign
          private renderFarmCropField(
            x: number,
            y: number,
            biome: FarmCropBiome,
            cropName: string,
            crisisNotice: string
          ) {
            const isRestored = (this.restorationData?.[biome] ?? stateRef.current.restoration?.[biome] ?? 0) >= 80;
            const currentPlot = stateRef.current.cropPlots?.[biome];
            const isPlanted = Boolean(currentPlot?.planted);
            const hasSeedsInBag = Boolean(stateRef.current.ownedSeeds?.[biome]);
            const isBaby = isPlanted && currentPlot?.status === 'growing';
            const isReadyToHarvest = isPlanted && isRestored && !isBaby;

            const container = this.add.container(x, y);

            // Raise crop position vertically away from the sign so they never overlap
            const cropOffsetY = -26;

            if (!isPlanted) {
              // Generated isometric empty tilled soil plot sprite
              const emptyPlotImg = this.add.image(0, cropOffsetY + 4, 'crop_empty_plot');
              emptyPlotImg.setDisplaySize(98, 66);
              container.add(emptyPlotImg);

              if (hasSeedsInBag) {
                const seedBadge = this.add.text(0, cropOffsetY - 30, '🌱 PLANT SEEDS', {
                  fontFamily: '"Press Start 2P", monospace',
                  fontSize: '7.5px',
                  color: '#86efac',
                  backgroundColor: '#14532d',
                  padding: { x: 5, y: 3 },
                }).setOrigin(0.5);
                container.add(seedBadge);
              }

              this.makeClickableAndGlow(emptyPlotImg, () => {
                if (stateRef.current.ownedSeeds?.[biome]) {
                  stateRef.current.plantCropSeed(biome);
                } else {
                  sounds.playClick();
                  this.spawnFloatingBubble(
                    x,
                    y - 55,
                    '🕳️ Empty plot! Buy seeds at Oakvale Farm Supply, or ask the retired Farmer by the town pool.'
                  );
                }
              }, { parentContainer: container, glowRadius: 110 });

              this.worldContainer.add(container);

              const subLabel = hasSeedsInBag ? '🌱 Click to Plant!' : '🕳️ Empty Plot';
              const subColor = hasSeedsInBag ? '#86efac' : '#cbd5e1';
              this.createVintageWoodenSign(
                x,
                y + 46,
                cropName,
                subLabel,
                145,
                28,
                subColor,
                () => {
                  if (stateRef.current.ownedSeeds?.[biome]) {
                    stateRef.current.plantCropSeed(biome);
                  } else {
                    sounds.playClick();
                    this.spawnFloatingBubble(
                      x,
                      y - 55,
                      '🕳️ Empty plot! Buy seeds at Oakvale Farm Supply, or ask the retired Farmer by the town pool.'
                    );
                  }
                },
                'bottom'
              );

              this.currentHotspots.push({
                id: `crop_${biome}`,
                name: `${cropName} (${hasSeedsInBag ? 'Ready to Plant' : 'Empty Plot'})`,
                x,
                y: y + cropOffsetY,
                type: 'crop',
                targetBiome: biome,
              });
              return;
            }

            // Real Image Sprite (Biome-specific Dead vs Baby Sprout vs Flourishing image) raised cleanly away from sign
            const deadTextureKey = this.textures.exists(`crop_${biome}_dead`) ? `crop_${biome}_dead` : 'crop_dead';
            let textureKey = deadTextureKey;
            if (isBaby) {
              textureKey = 'crop_baby';
            } else if (isReadyToHarvest) {
              textureKey = 'crop_flourish';
            }

            const cropImage = this.add.image(0, cropOffsetY, textureKey);
            cropImage.setDisplaySize(100, 100);

            container.add(cropImage);

            // Clickable & glows on hover!
            this.makeClickableAndGlow(cropImage, () => {
              if (isReadyToHarvest) {
                // Harvest crop!
                sounds.playBloom();
                const success = stateRef.current.harvestCrop(biome);
                if (success) {
                  // Floating produce animation (smaller 22x22, clean generated image, no circle around it)
                  const produceKey = `produce_${biome === 'lake' ? 'corn' : biome === 'forest' ? 'coffee' : biome === 'tundra' ? 'wheat' : biome === 'grasslands' ? 'sunflower' : biome === 'desert' ? 'melon' : 'rice'}`;
                  if (this.textures.exists(produceKey)) {
                    const token = this.add.image(x, y - 20, produceKey).setDisplaySize(22, 22).setDepth(45);
                    this.tweens.add({
                      targets: token,
                      y: y - 65,
                      scale: { from: 0.9, to: 1.15 },
                      alpha: { from: 1, to: 0 },
                      duration: 950,
                      ease: 'Sine.easeOut',
                      onComplete: () => token.destroy(),
                    });
                  }
                  // Sprout particles
                  for (let i = 0; i < 8; i++) {
                    const sp = this.add.circle(x + Phaser.Math.Between(-25, 25), y + Phaser.Math.Between(-15, 15), 3, 0x86efac).setDepth(46);
                    this.tweens.add({
                      targets: sp,
                      y: sp.y - Phaser.Math.Between(20, 50),
                      alpha: 0,
                      duration: 800,
                      onComplete: () => sp.destroy(),
                    });
                  }
                  this.rebuildCurrentRoom(this.restorationData);
                }
              } else if (isBaby) {
                sounds.playClick();
                this.spawnFloatingBubble(
                  x,
                  y - 55,
                  '🌱 Baby sprouts growing! Tap the Eco-Windmill to speed up growth, or ask the Farmer in town.'
                );
              } else {
                sounds.playClick();
                this.spawnFloatingBubble(
                  x,
                  y - 55,
                  '🥀 Won\'t grow! Click the retired Farmer at the Oakvale Town pool to ask about this crop.'
                );
              }
            }, { parentContainer: container, glowRadius: 130 });

            this.worldContainer.add(container);

            // Vintage wooden posted sign cleanly positioned below the raised crop
            let subLabel = `⚠ ${crisisNotice}`;
            let subColor = '#fca5a5';
            if (isBaby) {
              const now = Date.now();
              const timeRemainingMs = currentPlot?.plantedAt ? Math.max(0, currentPlot.growDurationMs - (now - currentPlot.plantedAt)) : 0;
              const mins = Math.ceil(timeRemainingMs / 60000);
              subLabel = `🌱 Baby Sprouts (${mins}m left)`;
              subColor = '#fef08a';
            } else if (isReadyToHarvest) {
              subLabel = '🌾 Click to Harvest!';
              subColor = '#86efac';
            }
            this.createVintageWoodenSign(
              x,
              y + 46,
              cropName,
              subLabel,
              145,
              28,
              subColor,
              () => {
                if (isReadyToHarvest) {
                  cropImage.emit('pointerdown');
                } else if (isBaby) {
                  sounds.playClick();
                  this.spawnFloatingBubble(
                    x,
                    y - 55,
                    '🌱 Baby sprouts growing! Tap the Eco-Windmill to speed up growth, or ask the Farmer in town.'
                  );
                } else {
                  sounds.playClick();
                  this.spawnFloatingBubble(
                    x,
                    y - 55,
                    '🥀 Won\'t grow! Click the retired Farmer at the Oakvale Town pool to ask about this crop.'
                  );
                }
              },
              'bottom'
            );

            this.currentHotspots.push({
              id: `crop_${biome}`,
              name: `${cropName} (${isBaby ? 'Growing' : (isReadyToHarvest ? 'Flourishing' : 'Crisis')})`,
              x,
              y: y + cropOffsetY,
              iconSprite: textureKey,
              type: 'crop',
              targetBiome: biome,
            });
          }

          // ===============================================================
          // 🌿 ELEMENTAL BIOME PORTALS (VISUAL STORYTELLING INDICATORS)
          // Replaces wooden text signs with living environmental indicators:
          // 1. Lake: Wooden pier dock extending into blue water with swimming fish
          // 2. Arctic Tundra: Glacial ice sheet with fractures & frost sparkles
          // 3. Cloud Forest: Forest trees framing the trail with mushrooms & leafy canopy
          // 4. Desert Oasis: Golden sand dunes with saguaro cactus & desert stones
          // 5. Coral Reefs: Turquoise tidal lagoon with swaying sea anemone & bubbles
          // 6. Prairie Grasslands: Waving golden prairie grass with wild sunflowers
          // ===============================================================
          private renderElementalBiomePortals() {
            const w = this.canvasW;
            const isUnlocked = (b: FarmCropBiome) => stateRef.current.isBiomePathUnlocked(b);
            this.createTownRoadPortal(60, 210);
            if (isUnlocked('lake')) this.createLakeDockPortal(60, 420);
            if (isUnlocked('forest')) this.createForestGrovePortal(190, 40);
            if (isUnlocked('tundra')) this.createTundraIcePortal(w / 2, 38);
            if (isUnlocked('grasslands')) this.createGrasslandsPrairiePortal(w - 65, 420);
            if (isUnlocked('desert')) this.createDesertOasisPortal(w - 170, 705);
            if (isUnlocked('reefs')) this.createReefsAnemonePortal(w / 2, 705);
          }

          // 0. 🏘️ TOWN ROAD PORTAL (Paved cobblestone street path + wooden arrow sign leading to Oakvale)
          private createTownRoadPortal(x: number, y: number) {
            const container = this.add.container(x, y);

            // Cobblestone path fading in from the western offscreen edge towards Oakvale Town
            const townTile = this.add.tileSprite(-20, 0, 160, 75, 'path_town');
            townTile.setAlpha(1.0, 0.0, 1.0, 0.0);

            container.add([townTile]);
            this.worldContainer.add(container);

            const triggerTown = () => {
              sounds.playClick();
              stateRef.current.setCurrentBiome('town');
            };

            container.setSize(120, 75);
            container.setInteractive({ useHandCursor: true });
            container.on('pointerdown', triggerTown);

            const townArrowSign = this.add.image(x + 18, y - 28, 'town_arrow_sign');
            townArrowSign.setDisplaySize(76, 88).setOrigin(0.5, 1.0);
            this.makeClickableAndGlow(townArrowSign, triggerTown, { glowRadius: 96 });
            this.worldContainer.add(townArrowSign);

            this.registerHotspot({
              id: 'portal_town',
              name: 'Visit Oakvale Town',
              x: x + 40,
              y: y,
              type: 'gate',
              targetBiome: 'town',
            });
          }

          // 1. 🌊 LAKE DOCK (Fade-in lake water image path + wooden pier + swimming clownfish)
          private createLakeDockPortal(x: number, y: number) {
            const container = this.add.container(x, y);

            // Real seamless lake path texture fading in from the western offscreen edge
            const lakeTile = this.add.tileSprite(-20, 0, 160, 84, 'path_lake');
            lakeTile.setAlpha(1.0, 0.0, 1.0, 0.0);

            // Shimmering water ripple expanding and fading
            const ripple = this.add.ellipse(-25, 12, 55, 26, 0xffffff, 0.4);
            this.tweens.add({
              targets: ripple,
              scaleX: 1.4,
              scaleY: 1.4,
              alpha: 0,
              duration: 2200,
              repeat: -1,
              ease: 'Sine.easeOut',
            });

            // Wooden dock pier planks extending out onto the water
            const dockElements: Phaser.GameObjects.GameObject[] = [lakeTile, ripple];
            const supportTop = this.add.rectangle(-12, -18, 70, 5, 0x3e1a06);
            const supportBottom = this.add.rectangle(-12, 18, 70, 5, 0x3e1a06);
            dockElements.push(supportTop, supportBottom);

            for (let i = 0; i < 5; i++) {
              const px = -40 + i * 14;
              const plank = this.add.rectangle(px, 0, 11, 46, 0x78350f).setStrokeStyle(1, 0x451a03);
              const nailTop = this.add.circle(px, -16, 1.2, 0xd97706);
              const nailBottom = this.add.circle(px, 16, 1.2, 0xd97706);
              dockElements.push(plank, nailTop, nailBottom);
            }

            // Mooring post with wrapped nautical rope
            const piling = this.add.rectangle(26, -20, 10, 18, 0x451a03);
            const rope = this.add.rectangle(26, -20, 12, 4, 0xfde68a);
            dockElements.push(piling, rope);

            // Real clownfish image sprite swimming beside the dock
            const fish = this.add.image(-28, 22, 'nemo');
            fish.setDisplaySize(28, 28);
            this.tweens.add({
              targets: fish,
              y: 16,
              angle: -8,
              duration: 1300,
              yoyo: true,
              repeat: -1,
              ease: 'Sine.easeInOut',
            });

            // Rising water bubbles
            const bubble = this.add.circle(-18, 14, 2.5, 0xffffff, 0.75);
            this.tweens.add({
              targets: bubble,
              y: -14,
              alpha: 0,
              duration: 1800,
              repeat: -1,
              ease: 'Cubic.easeOut',
            });

            dockElements.push(fish, bubble);
            container.add(dockElements);

            const triggerLake = () => {
              sounds.playClick();
              stateRef.current.setCurrentBiome('lake');
            };

            container.setSize(100, 70);
            container.setInteractive({ useHandCursor: true });
            container.on('pointerdown', triggerLake);
            fish.setInteractive({ useHandCursor: true });
            fish.on('pointerdown', triggerLake);

            this.worldContainer.add(container);

            this.currentHotspots.push({
              id: 'gate_lake',
              name: 'Lake Dock',
              x,
              y,
              iconSprite: 'nemo',
              type: 'gate',
              targetBiome: 'lake',
            });
          }

          // 2. 🌲 CLOUD FOREST TREES (Fade-in woodland path image + majestic tree sprites & mushroom)
          private createForestGrovePortal(x: number, y: number) {
            const container = this.add.container(x, y);

            // Real seamless forest path texture fading in from northern offscreen edge
            const forestTile = this.add.tileSprite(0, -10, 96, 110, 'path_forest');
            forestTile.setAlpha(1.0, 1.0, 0.0, 0.0);

            // Two majestic woodland tree sprites flanking the trail exit
            const leftTree = this.add.image(-40, -10, 'trees');
            leftTree.setDisplaySize(70, 70);
            const rightTree = this.add.image(40, -10, 'trees');
            rightTree.setDisplaySize(70, 70);

            // Soft emerald canopy arch connecting treetops overhead
            const canopyArch = this.add.ellipse(0, -30, 76, 24, 0x14532d, 0.65);

            // Wild woodland mushroom beside stepping stones
            const mushroom = this.add.image(-18, 20, 'mushroom');
            mushroom.setDisplaySize(22, 22);
            this.tweens.add({
              targets: mushroom,
              angle: 6,
              duration: 1600,
              yoyo: true,
              repeat: -1,
              ease: 'Sine.easeInOut',
            });

            // Falling woodland leaf drifting down
            const leaf = this.add.ellipse(0, -10, 4, 6, 0x22c55e, 0.85);
            this.tweens.add({
              targets: leaf,
              y: 20,
              x: 8,
              angle: 120,
              duration: 2500,
              repeat: -1,
              ease: 'Sine.easeInOut',
            });

            container.add([forestTile, leftTree, rightTree, mushroom, leaf]);

            const triggerForest = () => {
              sounds.playClick();
              stateRef.current.setCurrentBiome('forest');
            };

            container.setSize(100, 70);
            container.setInteractive({ useHandCursor: true });
            container.on('pointerdown', triggerForest);

            this.worldContainer.add(container);

            this.currentHotspots.push({
              id: 'gate_forest',
              name: 'Cloud Forest',
              x,
              y,
              iconSprite: 'trees',
              type: 'gate',
              targetBiome: 'forest',
            });
          }

          // 3. ❄️ ARCTIC TUNDRA ICE (Fade-in snow path image + layered glacial ice PNG floes)
          private createTundraIcePortal(x: number, y: number) {
            const container = this.add.container(x, y);

            // Real seamless frozen tundra path texture fading in from the northern edge
            const tundraTile = this.add.tileSprite(0, -10, 100, 110, 'path_tundra');
            tundraTile.setAlpha(1.0, 1.0, 0.0, 0.0);

            // Layered realistic glacial pack ice sprites using crisp PNGs
            const iceFloeLeft = this.add.image(-18, 3, 'ice_patch');
            iceFloeLeft.setDisplaySize(48, 34);
            iceFloeLeft.setRotation(-0.12);
            iceFloeLeft.setAlpha(0.9);

            const iceFloeRight = this.add.image(16, 7, 'ice_patch');
            iceFloeRight.setDisplaySize(52, 36);
            iceFloeRight.setRotation(0.18);
            iceFloeRight.setAlpha(0.88);

            const iceTexture = this.add.image(0, 4, 'ice_patch');
            iceTexture.setDisplaySize(82, 56);
            iceTexture.setAlpha(0.95);

            container.add([tundraTile, iceFloeLeft, iceFloeRight, iceTexture]);

            const triggerTundra = () => {
              sounds.playClick();
              stateRef.current.setCurrentBiome('tundra');
            };

            container.setSize(76, 50);
            container.setInteractive({ useHandCursor: true });
            container.on('pointerdown', triggerTundra);

            this.worldContainer.add(container);

            this.currentHotspots.push({
              id: 'gate_tundra',
              name: 'Arctic Tundra',
              x,
              y,
              iconSprite: 'ice_patch',
              type: 'gate',
              targetBiome: 'tundra',
            });
          }

          // 4. 🌻 PRAIRIE GRASSLANDS (Fade-in prairie path image + tall grass sprite & butterfly)
          private createGrasslandsPrairiePortal(x: number, y: number) {
            const container = this.add.container(x, y);

            // Real seamless prairie grasslands path texture fading in from eastern edge
            const grasslandsTile = this.add.tileSprite(20, 0, 160, 84, 'path_grasslands');
            grasslandsTile.setAlpha(0.0, 1.0, 0.0, 1.0);

            // Real tall grass sprite waving in the breeze
            const tallGrass = this.add.image(20, -8, 'tall_grass');
            tallGrass.setDisplaySize(48, 52);
            this.tweens.add({
              targets: tallGrass,
              angle: 5,
              duration: 1700,
              yoyo: true,
              repeat: -1,
              ease: 'Sine.easeInOut',
            });

            container.add([grasslandsTile, tallGrass]);

            const triggerGrasslands = () => {
              sounds.playClick();
              stateRef.current.setCurrentBiome('grasslands');
            };

            container.setSize(80, 60);
            container.setInteractive({ useHandCursor: true });
            container.on('pointerdown', triggerGrasslands);

            this.worldContainer.add(container);

            this.currentHotspots.push({
              id: 'gate_grasslands',
              name: 'Prairie Grasslands',
              x,
              y,
              iconSprite: 'tall_grass',
              type: 'gate',
              targetBiome: 'grasslands',
            });
          }

          // 5. 🌵 DESERT OASIS (Fade-in desert sand path image + saguaro cactus sprite)
          private createDesertOasisPortal(x: number, y: number) {
            const container = this.add.container(x, y);

            // Real seamless desert sand path texture fading in from southern edge
            const desertTile = this.add.tileSprite(0, 15, 96, 110, 'path_desert');
            desertTile.setAlpha(0.0, 0.0, 1.0, 1.0);

            // Real saguaro cactus sprite standing proud beside the sandy trail
            const cactus = this.add.image(22, -4, 'cactus');
            cactus.setDisplaySize(48, 54);

            // Subtle warm desert shimmer sparkle
            const heatShimmer = this.add.circle(-14, -4, 2, 0xfef08a, 0.75);
            this.tweens.add({
              targets: heatShimmer,
              alpha: { from: 0.2, to: 0.9 },
              scale: { from: 0.6, to: 1.3 },
              duration: 1100,
              yoyo: true,
              repeat: -1,
            });

            container.add([desertTile, cactus, heatShimmer]);

            const triggerDesert = () => {
              sounds.playClick();
              stateRef.current.setCurrentBiome('desert');
            };

            container.setSize(85, 60);
            container.setInteractive({ useHandCursor: true });
            container.on('pointerdown', triggerDesert);

            this.worldContainer.add(container);

            this.currentHotspots.push({
              id: 'gate_desert',
              name: 'Desert Oasis',
              x,
              y,
              iconSprite: 'cactus',
              type: 'gate',
              targetBiome: 'desert',
            });
          }

          // 6. 🪸 CORAL REEFS ANEMONE (Fade-in reef ocean path image + marine life sprite & bubbles)
          private createReefsAnemonePortal(x: number, y: number) {
            const container = this.add.container(x, y);

            // Real seamless turquoise coral reef path texture fading in from southern edge
            const reefsTile = this.add.tileSprite(0, 15, 96, 110, 'path_reefs');
            reefsTile.setAlpha(0.0, 0.0, 1.0, 1.0);

            // Real marine life sprite swimming in the translucent tidal water
            const creature = this.add.image(16, 6, 'nemo');
            creature.setDisplaySize(28, 28);
            this.tweens.add({
              targets: creature,
              y: 0,
              angle: 6,
              duration: 1300,
              yoyo: true,
              repeat: -1,
              ease: 'Sine.easeInOut',
            });

            // Ascending sea bubble
            const bubble = this.add.circle(4, 12, 2.5, 0xffffff, 0.7);
            this.tweens.add({
              targets: bubble,
              y: -14,
              alpha: 0,
              duration: 1800,
              repeat: -1,
              ease: 'Cubic.easeOut',
            });

            container.add([reefsTile, creature, bubble]);

            const triggerReefs = () => {
              sounds.playClick();
              stateRef.current.setCurrentBiome('reefs');
            };

            container.setSize(86, 52);
            container.setInteractive({ useHandCursor: true });
            container.on('pointerdown', triggerReefs);

            this.worldContainer.add(container);

            this.currentHotspots.push({
              id: 'gate_reefs',
              name: 'Coral Reefs',
              x,
              y,
              iconSprite: 'sea_turtle',
              type: 'gate',
              targetBiome: 'reefs',
            });
          }

          // 7. 🏡 FARM RETURN GATEWAY (Clear gateway back to Central Farm)
          private createFarmReturnPortal(x: number, y: number) {
            const container = this.add.container(x, y);

            // 1. Subtle, static opaque light on ground (no glowing/pulsing polygons)
            const subtleLight = this.add.ellipse(0, 10, 64, 20, 0xfef3c7, 0.2);

            // 2. Rustic farm wooden gateway arch posts
            const postLeft = this.add.rectangle(-24, 2, 8, 36, 0x451a03).setStrokeStyle(1.5, 0x2e1005);
            const postRight = this.add.rectangle(24, 2, 8, 36, 0x451a03).setStrokeStyle(1.5, 0x2e1005);
            const archBeam = this.add.rectangle(0, -14, 58, 7, 0x78350f).setStrokeStyle(1.5, 0x451a03);
            const crossRail = this.add.rectangle(0, 12, 54, 4.5, 0x78350f);

            // 3. Brass farm lantern hanging on central crook with soft static light
            const crook = this.add.rectangle(0, -18, 3, 7, 0x292524);
            const lanternBody = this.add.rectangle(0, -9, 8, 10, 0xb45309).setStrokeStyle(1, 0x78350f);
            const flame = this.add.circle(0, -9, 3.5, 0xfef08a);
            const halo = this.add.circle(0, -9, 8, 0xfde68a, 0.25);

            // 4. Fresh green farm sprouts at gate base
            const sprout1 = this.add.ellipse(-20, 16, 5, 9, 0x4ade80).setRotation(0.4);
            const sprout2 = this.add.ellipse(20, 16, 5, 9, 0x22c55e).setRotation(-0.4);
            const sprout3 = this.add.ellipse(0, -23, 4, 8, 0x86efac).setRotation(0.2);

            // 5. Single clear illuminated wooden plaque sign "🏡 TO FARM"
            const signBg = this.add.rectangle(0, -31, 98, 20, 0x3e1a06).setStrokeStyle(2, 0xfde68a);
            const signText = this.add.text(0, -31, '🏡 TO FARM', {
              fontFamily: 'Press Start 2P, monospace',
              fontSize: '8px',
              color: '#fef08a',
            }).setOrigin(0.5, 0.5);

            container.add([
              subtleLight,
              postLeft,
              postRight,
              archBeam,
              crossRail,
              crook,
              lanternBody,
              halo,
              flame,
              sprout1,
              sprout2,
              sprout3,
              signBg,
              signText,
            ]);

            const triggerReturn = () => {
              sounds.playClick();
              stateRef.current.setCurrentBiome('clearing');
            };

            container.setSize(100, 56);
            container.setInteractive({ useHandCursor: true });
            container.on('pointerdown', triggerReturn);

            this.worldContainer.add(container);

            this.currentHotspots.push({
              id: 'gate_clearing',
              name: '🏡 Return to Central Farm',
              x,
              y,
              iconSprite: 'barn',
              type: 'gate',
              targetBiome: 'clearing',
            });
          }

          // ===============================================================
          // 🗺️ FULL-WIDTH BIOME ROOMS (SCREEN-WIDE HIGH-RES IMAGES)
          // ===============================================================
          private buildMaximalistBiomeRoom(biome: BiomeId, isRestored: boolean) {
            const w = this.canvasW;
            const h = this.canvasH;

            // 1. Biome Real Image
            const bgKey = `biome_${biome}_${isRestored ? 'flourish' : 'dead'}`;
            const bgImage = this.add.image(w / 2, h / 2, bgKey);
            bgImage.setDisplaySize(w, h);
            this.worldContainer.add(bgImage);

            // 2. Walkable paths designed for opposite-side entry/exit
            let pathKey = 'path_farm';
            if (biome === 'lake') {
              pathKey = 'path_lake';
              this.pathPolygons = [
                new Phaser.Geom.Rectangle(160, 340, w + 60, 70),
                new Phaser.Geom.Rectangle(w / 2 - 40, 140, 80, 480),
              ];
            } else if (biome === 'grasslands') {
              pathKey = 'path_grasslands';
              this.pathPolygons = [
                new Phaser.Geom.Rectangle(-60, 340, w - 100, 70),
                new Phaser.Geom.Rectangle(w / 2 - 40, 140, 80, 480),
              ];
            } else if (biome === 'forest') {
              pathKey = 'path_forest';
              this.pathPolygons = [
                new Phaser.Geom.Rectangle(w / 2 - 40, 140, 80, 670),
                new Phaser.Geom.Rectangle(w / 2 - 460, 340, 920, 70),
              ];
            } else if (biome === 'tundra') {
              pathKey = 'path_tundra';
              this.pathPolygons = [
                new Phaser.Geom.Rectangle(w / 2 - 40, 140, 80, 670),
                new Phaser.Geom.Rectangle(w / 2 - 460, 340, 920, 70),
              ];
            } else if (biome === 'desert') {
              pathKey = 'path_desert';
              this.pathPolygons = [
                new Phaser.Geom.Rectangle(w / 2 - 40, -60, 80, 710),
                new Phaser.Geom.Rectangle(w / 2 - 460, 340, 920, 70),
              ];
            } else if (biome === 'reefs') {
              pathKey = 'path_reefs';
              this.pathPolygons = [
                new Phaser.Geom.Rectangle(w / 2 - 40, -60, 80, 710),
                new Phaser.Geom.Rectangle(w / 2 - 460, 340, 920, 70),
              ];
            }

            this.renderBiomePaths(pathKey);

            // 3. Animal Friend at Center (w / 2, 330)
            const animalId = this.getAnimalForBiome(biome);
            if (animalId) {
              this.spawnBiomeAnimal(animalId, w / 2, 330, isRestored);
            }

            // 4. Action Plan Quest Station at (w / 2, 180)
            this.spawnBiomeQuestStation(biome, isRestored);

            // Dynamic Environmental Effects (Dynamic water ripples/caustics/sparkles and swaying trees/leaves)
            if (biome === 'lake') {
              this.createDynamicLakeWater(isRestored);
            } else if (biome === 'reefs') {
              this.createDynamicReefWater(isRestored);
            } else if (biome === 'forest') {
              this.createDynamicForestEnvironment(isRestored);
            }

            // 5. Miniature Biome Easter Eggs (Only unlocked after environment has been healed!)
            if (isRestored) {
              if (biome === 'forest') {
                this.spawnForestEasterEggs();
              } else if (biome === 'tundra') {
                this.spawnTundraEasterEggs();
              } else if (biome === 'grasslands') {
                this.spawnGrasslandsEasterEggs();
              } else if (biome === 'desert') {
                this.spawnDesertEasterEggs();
              } else if (biome === 'reefs') {
                this.spawnReefEasterEggs();
              } else if (biome === 'lake') {
                this.spawnLakeEasterEggs();
              }
            }

            // 6. Return to Central Farm Portal placed at exit edge (Rustic farm gateway)
            if (biome === 'lake') {
              this.createFarmReturnPortal(w - 70, 375);
            } else if (biome === 'grasslands') {
              this.createFarmReturnPortal(70, 375);
            } else if (biome === 'forest' || biome === 'tundra') {
              this.createFarmReturnPortal(w / 2, 715);
            } else if (biome === 'reefs' || biome === 'desert') {
              this.createFarmReturnPortal(w / 2, 35);
            }
          }

          private spawnBiomeQuestStation(biome: BiomeId, isRestored: boolean) {
            const questMap: Partial<Record<BiomeId, { name: string; action: any }>> = {
              lake: { name: "Saving Mo's Marsh Guide", action: 'lake_recycling' },
              forest: { name: 'Fire Prevention & Email Campaign', action: 'forest_campaign' },
              tundra: { name: 'Coal Plant Shutdown Petition', action: 'tundra_petition' },
              grasslands: { name: 'Bayer Pollinator & Buffer Program', action: 'grasslands_farming' },
              desert: { name: 'Desert Health Across the USA', action: 'desert_aquifer' },
              reefs: { name: 'Safe Passage & Reef-Safe Vacation', action: 'reef_navigation' },
              clearing: { name: 'Water Usage Pledge to Prevent Droughts', action: 'wildfire_quench' },
            };

            const qInfo = questMap[biome];
            if (!qInfo || !qInfo.action) return;

            const triggerAction = () => {
              if (stateRef.current.isAnyPopupOpen) return;
              sounds.playClick();
              stateRef.current.openQuestModal(qInfo.action);
            };

            // Requirement 3: Move the big sign about putting out the fire on the farm to where the pool was (w / 2 - 360, 580)
            const signX = biome === 'clearing' ? (this.canvasW / 2 - 360) : (this.canvasW / 2);
            const signY = biome === 'clearing' ? 580 : 180;
            const signWidth = biome === 'clearing' ? 245 : 210;
            const signColor = biome === 'clearing' ? '#38bdf8' : '#fde68a';

            const title = isRestored
              ? (biome === 'clearing' ? '✓ PLEDGED: Drought Prevention' : `✓ RESTORED: ${qInfo.name}`)
              : `ACTION PLAN: ${qInfo.name}`;
            const subtitle = isRestored
              ? (biome === 'clearing' ? 'Water Conserved • Tap to review pledge' : 'Habitat Flourishing • Tap to review')
              : biome === 'clearing'
                ? 'Pledge water usage to prevent droughts'
                : biome === 'lake'
                  ? 'Tap to read & complete the guide'
                  : 'Tap sign to launch action plan';

            this.createVintageWoodenSign(
              signX,
              signY,
              title,
              subtitle,
              signWidth,
              32,
              signColor,
              triggerAction,
              'bottom'
            );

            this.currentHotspots.push({
              id: `quest_${biome}`,
              name: qInfo.name,
              x: signX,
              y: signY,
              type: 'quest',
              questAction: qInfo.action,
            });
          }

          // ===============================================================
          // 🌊 DYNAMIC WATER & FOREST ENVIRONMENTAL EFFECTS
          // ===============================================================
          private createDynamicLakeWater(isRestored: boolean) {
            // 1. Glistening horizontal surface water ripples
            const rippleStreaks = [
              { x: 260, y: 220, width: 110 },
              { x: 420, y: 270, width: 140 },
              { x: 220, y: 460, width: 95 },
              { x: 360, y: 520, width: 130 },
              { x: 170, y: 320, width: 85 },
              { x: 490, y: 450, width: 105 },
            ];

            rippleStreaks.forEach((pt, i) => {
              const streak = this.add.ellipse(
                pt.x,
                pt.y,
                pt.width,
                5,
                isRestored ? 0xbae6fd : 0x0284c7,
                isRestored ? 0.45 : 0.35
              );
              this.worldContainer.add(streak);
              this.tweens.add({
                targets: streak,
                scaleX: { from: 0.85, to: 1.25 },
                alpha: { from: 0.25, to: 0.65 },
                x: pt.x + (i % 2 === 0 ? 10 : -10),
                duration: 1800 + i * 250,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut',
              });
            });

            // 2. Periodic expanding water ripple rings
            const rippleTimer = this.time.addEvent({
              delay: 1300,
              loop: true,
              callback: () => {
                const rx = Phaser.Math.Between(160, 520);
                const ry = Phaser.Math.Between(190, 540);
                const ring = this.add.ellipse(rx, ry, 18, 9, 0x000000, 0);
                ring.setStrokeStyle(1.5, isRestored ? 0xa5f3fc : 0x38bdf8, 0.75);
                this.worldContainer.add(ring);
                this.tweens.add({
                  targets: ring,
                  scaleX: 3.2,
                  scaleY: 2.5,
                  alpha: 0,
                  duration: 2100,
                  ease: 'Quad.easeOut',
                  onComplete: () => ring.destroy(),
                });
              },
            });
            this.roomTimers.push(rippleTimer);

            // 3. Sunlight water sparkles / glints
            const glintTimer = this.time.addEvent({
              delay: 600,
              loop: true,
              callback: () => {
                const gx = Phaser.Math.Between(150, 540);
                const gy = Phaser.Math.Between(180, 550);
                const star = this.add.star(gx, gy, 4, 2, 5, isRestored ? 0xffffff : 0x7dd3fc, 0);
                this.worldContainer.add(star);
                this.tweens.add({
                  targets: star,
                  scale: { from: 0.2, to: 1.15 },
                  alpha: { from: 0, to: 0.9 },
                  duration: 450,
                  yoyo: true,
                  ease: 'Sine.easeInOut',
                  onComplete: () => star.destroy(),
                });
              },
            });
            this.roomTimers.push(glintTimer);
          }

          private createDynamicReefWater(isRestored: boolean) {
            const w = this.canvasW;

            // 1. Dynamic undersea caustics ribbons
            const caustics = [
              { x: 260, y: 220, w: 120, h: 5 },
              { x: 440, y: 270, w: 150, h: 6 },
              { x: 290, y: 490, w: 130, h: 5 },
              { x: 520, y: 530, w: 110, h: 5 },
              { x: w - 280, y: 230, w: 140, h: 6 },
              { x: w - 220, y: 470, w: 115, h: 5 },
            ];

            caustics.forEach((cp, i) => {
              const band = this.add.ellipse(
                cp.x,
                cp.y,
                cp.w,
                cp.h,
                isRestored ? 0x67e8f9 : 0x0284c7,
                0.4
              );
              this.worldContainer.add(band);
              this.tweens.add({
                targets: band,
                scaleX: { from: 0.85, to: 1.25 },
                scaleY: { from: 0.7, to: 1.4 },
                alpha: { from: 0.2, to: 0.65 },
                x: cp.x + (i % 2 === 0 ? 14 : -14),
                duration: 2200 + i * 300,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut',
              });
            });

            // 2. Translucent bubbles rising from reef seabed
            const bubbleTimer = this.time.addEvent({
              delay: 480,
              loop: true,
              callback: () => {
                const bx = Phaser.Math.Between(180, w - 180);
                const by = Phaser.Math.Between(440, 680);
                const radius = Phaser.Math.Between(2, 5);
                const bubble = this.add.circle(bx, by, radius, isRestored ? 0xe0f2fe : 0x7dd3fc, 0.75);
                bubble.setStrokeStyle(1, 0xffffff, 0.6);
                this.worldContainer.add(bubble);
                this.tweens.add({
                  targets: bubble,
                  y: by - Phaser.Math.Between(130, 250),
                  x: bx + Phaser.Math.Between(-25, 25),
                  alpha: 0,
                  duration: Phaser.Math.Between(2200, 3500),
                  ease: 'Quad.easeOut',
                  onComplete: () => bubble.destroy(),
                });
              },
            });
            this.roomTimers.push(bubbleTimer);

            // 3. Aqua ocean surface sparkles
            const reefGlintTimer = this.time.addEvent({
              delay: 650,
              loop: true,
              callback: () => {
                const gx = Phaser.Math.Between(180, w - 180);
                const gy = Phaser.Math.Between(140, 600);
                const glint = this.add.star(gx, gy, 4, 2, 5, isRestored ? 0x67e8f9 : 0x38bdf8, 0);
                this.worldContainer.add(glint);
                this.tweens.add({
                  targets: glint,
                  scale: { from: 0.2, to: 1.1 },
                  alpha: { from: 0, to: 0.85 },
                  duration: 500,
                  yoyo: true,
                  ease: 'Sine.easeInOut',
                  onComplete: () => glint.destroy(),
                });
              },
            });
            this.roomTimers.push(reefGlintTimer);
          }

          private createDynamicForestEnvironment(isRestored: boolean) {
            const w = this.canvasW;
            const cx = w / 2;

            // Very dense old-growth canopy trees across all 4 quadrants and outer borders
            // Positioned with strict clearance from:
            // - Vertical path: x in [cx - 75, cx + 75]
            // - Horizontal path: y in [310, 440] for x in [cx - 480, cx + 480]
            // - Mushroom Easter Egg at (cx - 410, 375)
            // - Paku at (cx, 330) and Quest station at (cx, 180)
            const denseForestTreePositions = [
              // --- North-West Dense Grove (Top-Left quadrant) ---
              { x: cx - 580, y: 70, size: 110, depth: 10 },
              { x: cx - 480, y: 65, size: 115, depth: 10 },
              { x: cx - 380, y: 70, size: 105, depth: 10 },
              { x: cx - 280, y: 65, size: 110, depth: 10 },
              { x: cx - 180, y: 75, size: 100, depth: 10 },
              { x: cx - 95,  y: 70, size: 95, depth: 10 },

              { x: cx - 550, y: 140, size: 115, depth: 12 },
              { x: cx - 440, y: 135, size: 110, depth: 12 },
              { x: cx - 330, y: 145, size: 115, depth: 12 },
              { x: cx - 220, y: 150, size: 105, depth: 12 },
              { x: cx - 105, y: 145, size: 100, depth: 12 },

              { x: cx - 520, y: 215, size: 110, depth: 14 },
              { x: cx - 410, y: 210, size: 115, depth: 14 },
              { x: cx - 300, y: 220, size: 110, depth: 14 },
              { x: cx - 190, y: 225, size: 105, depth: 14 },
              { x: cx - 100, y: 220, size: 95, depth: 14 },

              { x: cx - 460, y: 285, size: 95, depth: 16 },
              { x: cx - 350, y: 280, size: 95, depth: 16 },
              { x: cx - 240, y: 285, size: 90, depth: 16 },
              { x: cx - 115, y: 280, size: 85, depth: 16 },

              // --- North-East Dense Grove (Top-Right quadrant) ---
              { x: cx + 95,  y: 70, size: 95, depth: 10 },
              { x: cx + 180, y: 75, size: 100, depth: 10 },
              { x: cx + 280, y: 65, size: 110, depth: 10 },
              { x: cx + 380, y: 70, size: 105, depth: 10 },
              { x: cx + 480, y: 65, size: 115, depth: 10 },
              { x: cx + 580, y: 70, size: 110, depth: 10 },

              { x: cx + 105, y: 145, size: 100, depth: 12 },
              { x: cx + 220, y: 150, size: 105, depth: 12 },
              { x: cx + 330, y: 145, size: 115, depth: 12 },
              { x: cx + 440, y: 135, size: 110, depth: 12 },
              { x: cx + 550, y: 140, size: 115, depth: 12 },

              { x: cx + 100, y: 220, size: 95, depth: 14 },
              { x: cx + 190, y: 225, size: 105, depth: 14 },
              { x: cx + 300, y: 220, size: 110, depth: 14 },
              { x: cx + 410, y: 210, size: 115, depth: 14 },
              { x: cx + 520, y: 215, size: 110, depth: 14 },

              { x: cx + 115, y: 280, size: 85, depth: 16 },
              { x: cx + 240, y: 285, size: 90, depth: 16 },
              { x: cx + 350, y: 280, size: 95, depth: 16 },
              { x: cx + 460, y: 285, size: 95, depth: 16 },

              // --- South-West Dense Grove (Bottom-Left quadrant) ---
              { x: cx - 470, y: 460, size: 95, depth: 18 },
              { x: cx - 350, y: 455, size: 95, depth: 18 },
              { x: cx - 230, y: 460, size: 90, depth: 18 },
              { x: cx - 110, y: 455, size: 85, depth: 18 },

              { x: cx - 530, y: 535, size: 115, depth: 20 },
              { x: cx - 420, y: 530, size: 110, depth: 20 },
              { x: cx - 310, y: 535, size: 115, depth: 20 },
              { x: cx - 200, y: 540, size: 105, depth: 20 },
              { x: cx - 100, y: 535, size: 100, depth: 20 },

              { x: cx - 480, y: 625, size: 110, depth: 22 },
              { x: cx - 370, y: 620, size: 115, depth: 22 },
              { x: cx - 260, y: 625, size: 110, depth: 22 },
              { x: cx - 120, y: 620, size: 100, depth: 22 },

              // --- South-East Dense Grove (Bottom-Right quadrant) ---
              { x: cx + 110, y: 455, size: 85, depth: 18 },
              { x: cx + 230, y: 460, size: 90, depth: 18 },
              { x: cx + 350, y: 455, size: 95, depth: 18 },
              { x: cx + 470, y: 460, size: 95, depth: 18 },

              { x: cx + 100, y: 535, size: 100, depth: 20 },
              { x: cx + 200, y: 540, size: 105, depth: 20 },
              { x: cx + 310, y: 535, size: 115, depth: 20 },
              { x: cx + 420, y: 530, size: 110, depth: 20 },
              { x: cx + 530, y: 535, size: 115, depth: 20 },

              { x: cx + 120, y: 620, size: 100, depth: 22 },
              { x: cx + 260, y: 625, size: 110, depth: 22 },
              { x: cx + 370, y: 620, size: 115, depth: 22 },
              { x: cx + 480, y: 625, size: 110, depth: 22 },

              // --- Outer Border Flanks (Far West & Far East) ---
              { x: cx - 570, y: 345, size: 95, depth: 15 },
              { x: cx - 570, y: 420, size: 95, depth: 17 },
              { x: cx + 570, y: 345, size: 95, depth: 15 },
              { x: cx + 570, y: 420, size: 95, depth: 17 },
            ];

            denseForestTreePositions.forEach((pos, i) => {
              const tree = this.add.image(pos.x, pos.y, 'trees');
              tree.setDisplaySize(pos.size, pos.size);
              tree.setOrigin(0.5, 0.85);
              tree.setDepth(pos.depth);
              if (!isRestored) {
                tree.setTint(0x78716c);
              }
              this.worldContainer.add(tree);
              this.tweens.add({
                targets: tree,
                angle: { from: -2.0, to: 2.0 },
                duration: 2400 + (i % 7) * 300,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut',
                delay: (i % 5) * 200,
              });
            });

            // 2. Drifting leaves / embers across the breeze
            const leafColors = isRestored
              ? [0x16a34a, 0x22c55e, 0x4ade80, 0xca8a04]
              : [0x78716c, 0xa8a29e, 0x57534e, 0xef4444];

            const leafTimer = this.time.addEvent({
              delay: 650,
              loop: true,
              callback: () => {
                const lx = Phaser.Math.Between(100, w - 100);
                const ly = Phaser.Math.Between(20, 280);
                const color = Phaser.Utils.Array.GetRandom(leafColors);
                const leaf = this.add.ellipse(lx, ly, 6, 3, color, 0.85);
                this.worldContainer.add(leaf);
                this.tweens.add({
                  targets: leaf,
                  x: lx + Phaser.Math.Between(60, 160),
                  y: ly + Phaser.Math.Between(120, 260),
                  angle: 360,
                  alpha: 0,
                  duration: Phaser.Math.Between(2600, 4200),
                  ease: 'Quad.easeOut',
                  onComplete: () => leaf.destroy(),
                });
              },
            });
            this.roomTimers.push(leafTimer);
          }

          private getAnimalForBiome(biome: BiomeId): AnimalId | null {
            if (biome === 'forest') return 'red_panda';
            if (biome === 'lake') return 'manatee';
            if (biome === 'tundra') return 'polar_bear';
            if (biome === 'grasslands') return 'butterfly';
            if (biome === 'desert') return 'cheetah';
            if (biome === 'reefs') return 'sea_turtle';
            return null;
          }

          private spawnBiomeAnimal(animalId: AnimalId, x: number, y: number, isRestored: boolean) {
            const info = ANIMALS[animalId];
            const hasMiniGame = ['manatee', 'butterfly', 'cheetah', 'polar_bear', 'sea_turtle', 'red_panda'].includes(animalId);
            const container = this.add.container(x, y);

            // Ground shadow
            const shadow = this.add.ellipse(0, 44, 76, 22, 0x000000, 0.35);

            // Ambient breathing glow (gloomy grey until the biome is restored)
            const glow = this.add.circle(0, 0, 46, isRestored ? 0x10b981 : 0x64748b, 0.25);
            this.tweens.add({ targets: glow, scale: 1.25, alpha: 0.08, duration: 900, yoyo: true, repeat: -1 });

            // Animal image sprite: sad until its biome is restored, then happy
            const sprite = this.add.image(0, 0, isRestored ? animalId : `${animalId}_sad`);
            sprite.setDisplaySize(80, 80);
            sprite.setOrigin(0.5, 0.5);

            // Happy friends bounce; sad ones slump slowly
            this.tweens.add({
              targets: sprite,
              y: isRestored ? sprite.y - 6 : sprite.y + 3,
              duration: isRestored ? 1400 : 2200,
              yoyo: true,
              repeat: -1,
            });

            container.add([shadow, glow, sprite]);

            // Little pixel rain cloud hanging over sad friends until their biome is restored
            if (!isRestored) {
              const cloud = this.add.container(0, -66);
              const puffs = this.add.graphics();
              puffs.fillStyle(0x334155, 1);
              puffs.fillRect(-26, -6, 52, 16);
              puffs.fillRect(-18, -14, 20, 8);
              puffs.fillRect(-2, -18, 18, 12);
              puffs.fillStyle(0x64748b, 1);
              puffs.fillRect(-24, -4, 48, 12);
              puffs.fillRect(-16, -12, 16, 8);
              puffs.fillRect(0, -16, 14, 12);
              puffs.fillStyle(0x94a3b8, 1);
              puffs.fillRect(-14, -10, 8, 4);
              puffs.fillRect(2, -14, 8, 4);
              cloud.add(puffs);

              [-16, -4, 8, 18].forEach((dropX, i) => {
                const drop = this.add.rectangle(dropX, 12, 3, 7, 0x60a5fa);
                cloud.add(drop);
                this.tweens.add({
                  targets: drop,
                  y: 34,
                  alpha: { from: 1, to: 0 },
                  duration: 650,
                  delay: i * 170,
                  repeat: -1,
                });
              });

              this.tweens.add({ targets: cloud, x: 5, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
              container.add(cloud);
            }

            const triggerChat = () => {
              sounds.playClick();
              stateRef.current.openDialogue(animalId);
            };

            this.makeClickableAndGlow(sprite, triggerChat, { parentContainer: container, glowRadius: 110 });

            // Floating name label below the animal
            const nameLabel = this.add.text(0, 54, info.name, {
              fontSize: '12px',
              fontStyle: 'bold',
              fontFamily: "'Silkscreen', monospace",
              color: '#ffffff',
              stroke: '#140702',
              strokeThickness: 3,
              align: 'center',
              resolution: 3,
            }).setOrigin(0.5);
            container.add(nameLabel);
            this.tweens.add({
              targets: nameLabel,
              y: 58,
              duration: 1600,
              yoyo: true,
              repeat: -1,
              ease: 'Sine.easeInOut',
            });

            this.worldContainer.add(container);

            this.currentHotspots.push({
              id: `animal_${animalId}`,
              name: hasMiniGame ? `Play with ${info.name}` : `Talk to ${info.name}`,
              x,
              y,
              iconSprite: animalId,
              type: 'animal',
              animalId,
            });
          }

          // ===============================================================
          // 🐣 MINIATURE BIOME EASTER EGGS (UNLOCKED AFTER ENVIRONMENT HEALED)
          // ===============================================================

          // 🏡 CENTRAL FARM EASTER EGGS (Bouncy mushroom, season-changing orchard trees, fluttering butterflies)
          private spawnFarmEasterEggs(orchardTrees: Phaser.GameObjects.Image[]) {
            const w = this.canvasW;

            // 1. 🍄 Bouncy Mushroom on the northern corner of the central plaza
            const mx = w / 2 - 110;
            const my = 365;

            const mContainer = this.add.container(mx, my);
            mContainer.setDepth(22);

            const mShadow = this.add.ellipse(0, 16, 40, 14, 0x000000, 0.45);
            const mSprite = this.add.image(0, 0, 'mushroom');
            mSprite.setDisplaySize(48, 48);
            mSprite.setName('mushroom_sprite');

            const mGlow = this.add.circle(0, 2, 24, 0xef4444, 0.2);
            this.tweens.add({
              targets: mGlow,
              scale: 1.3,
              alpha: 0.05,
              duration: 900,
              yoyo: true,
              repeat: -1,
            });

            mContainer.add([mShadow, mGlow, mSprite]);

            mSprite.setInteractive({ useHandCursor: true });
            mSprite.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
              pointer.event?.stopPropagation?.();
              this.ignorePathClickUntil = this.time.now + 250;
              this.walkPlayerTo(mx, my);
            });

            this.easterEggsContainer.add(mContainer);
            this.mushroomObj = mContainer;

            // 2. 🌲 Interactive Orchard Trees (Change seasons Summer <-> Autumn on click)
            orchardTrees.forEach((tSprite) => {
              const treeData = {
                container: tSprite,
                sprite: tSprite,
                season: 'summer' as 'summer' | 'autumn',
              };
              this.interactiveForestTrees.push(treeData);

              tSprite.setInteractive({ useHandCursor: true });
              tSprite.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
                pointer.event?.stopPropagation?.();
                this.ignorePathClickUntil = this.time.now + 250;
                this.toggleForestTreeSeason(treeData);
              });
            });

            // 3. 🦋 Tall Grass Patch in Farm Meadow (Butterflies swarm only when walked through)
            const gx = w / 2 + 110;
            const gy = 365;

            const grassContainer = this.add.container(gx, gy);
            grassContainer.setDepth(18);

            const grassSprite = this.add.image(0, 0, 'tall_grass');
            grassSprite.setDisplaySize(64, 64);
            grassContainer.add(grassSprite);

            this.easterEggsContainer.add(grassContainer);

            this.grasslandsGrassPatch = {
              x: gx,
              y: gy,
              container: grassContainer,
              restingButterflies: [],
              triggered: false,
              readyAt: 0,
            };

            grassSprite.setInteractive({ useHandCursor: true });
            grassSprite.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
              pointer.event?.stopPropagation?.();
              this.ignorePathClickUntil = this.time.now + 250;
              this.walkPlayerTo(gx, gy);
            });
          }

          // 1. 🍄 FOREST EASTER EGGS: Bouncy mushroom in corner of path & season-changing trees
          private spawnForestEasterEggs() {
            const w = this.canvasW;

            // Mushroom in corner of path (dead-end of western horizontal trail)
            const mx = w / 2 - 410;
            const my = 375;

            const mContainer = this.add.container(mx, my);
            mContainer.setDepth(22);

            const mShadow = this.add.ellipse(0, 16, 40, 14, 0x000000, 0.45);
            const mSprite = this.add.image(0, 0, 'mushroom');
            mSprite.setDisplaySize(48, 48);
            mSprite.setName('mushroom_sprite');

            // Ambient gentle pulse (scale never exceeds 1.0)
            const mGlow = this.add.circle(0, 2, 24, 0xef4444, 0.2);
            this.tweens.add({
              targets: mGlow,
              scale: { from: 1.0, to: 0.75 },
              alpha: { from: 0.25, to: 0.08 },
              duration: 900,
              yoyo: true,
              repeat: -1,
            });

            mContainer.add([mShadow, mGlow, mSprite]);

            // Clickable & glows on hover
            this.makeClickableAndGlow(mSprite, (pointer: Phaser.Input.Pointer) => {
              pointer.event?.stopPropagation?.();
              this.ignorePathClickUntil = this.time.now + 250;
              this.walkPlayerTo(mx, my);
            }, { parentContainer: mContainer, glowRadius: 65 });

            this.easterEggsContainer.add(mContainer);
            this.mushroomObj = mContainer;

            // Interactive season-changing trees around the forest
            this.interactiveForestTrees = [];
            const treePositions = [
              { x: w / 2 - 300, y: 220 },
              { x: w / 2 + 300, y: 220 },
              { x: w / 2 - 300, y: 530 },
              { x: w / 2 + 300, y: 530 },
              { x: w / 2 - 440, y: 210 },
              { x: w / 2 + 440, y: 210 },
            ];

            treePositions.forEach((pos) => {
              const tContainer = this.add.container(pos.x, pos.y);
              tContainer.setDepth(24);

              const tSprite = this.add.image(0, 0, 'trees');
              tSprite.setDisplaySize(115, 115);
              tSprite.setOrigin(0.5, 0.5);

              // Gentle ambient swaying in the breeze
              this.tweens.add({
                targets: tSprite,
                angle: { from: -2.2, to: 2.2 },
                duration: 2500 + Math.random() * 800,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut',
                delay: Math.random() * 500,
              });

              tContainer.add(tSprite);

              const treeData = {
                container: tContainer,
                sprite: tSprite,
                season: 'summer' as 'summer' | 'autumn',
              };
              this.interactiveForestTrees.push(treeData);

              // Clickable & glows on hover
              this.makeClickableAndGlow(tSprite, (pointer: Phaser.Input.Pointer) => {
                pointer.event?.stopPropagation?.();
                this.ignorePathClickUntil = this.time.now + 250;
                this.toggleForestTreeSeason(treeData);
              }, { parentContainer: tContainer, glowRadius: 130 });

              this.easterEggsContainer.add(tContainer);
            });
          }

          private toggleForestTreeSeason(treeData: {
            container: Phaser.GameObjects.Container | Phaser.GameObjects.Image;
            sprite: Phaser.GameObjects.Image;
            season: 'summer' | 'autumn';
          }) {
            sounds.playRustle();

            // Joyful wobble
            this.tweens.add({
              targets: treeData.sprite,
              angle: { from: -4, to: 4 },
              duration: 80,
              yoyo: true,
              repeat: 3,
              onComplete: () => {
                treeData.sprite.angle = 0;
              },
            });

            if (treeData.season === 'summer') {
              treeData.season = 'autumn';
              const autumnTints = [0xf59e0b, 0xea580c, 0xd97706, 0xf97316];
              const tint = autumnTints[Phaser.Math.Between(0, autumnTints.length - 1)];
              treeData.sprite.setTint(tint);
              this.spawnAutumnLeafParticles(treeData.container.x, treeData.container.y - 25);
            } else {
              treeData.season = 'summer';
              treeData.sprite.clearTint();
              this.spawnSummerSparkleParticles(treeData.container.x, treeData.container.y - 25);
            }
          }

          private spawnMushroomSporeParticles(x: number, y: number) {
            const sporeColors = [0xfef08a, 0xfca5a5, 0xffffff, 0xfde047];
            for (let i = 0; i < 7; i++) {
              const sp = this.add.circle(
                x + Phaser.Math.Between(-16, 16),
                y + Phaser.Math.Between(-8, 8),
                Phaser.Math.Between(2, 4),
                sporeColors[i % sporeColors.length],
                0.9
              );
              sp.setDepth(55);
              this.tweens.add({
                targets: sp,
                x: sp.x + Phaser.Math.Between(-28, 28),
                y: sp.y - Phaser.Math.Between(15, 36),
                alpha: 0,
                scale: 0.2,
                duration: Phaser.Math.Between(450, 750),
                onComplete: () => sp.destroy(),
              });
            }
          }

          private spawnAutumnLeafParticles(x: number, y: number) {
            const leafColors = [0xf59e0b, 0xea580c, 0xd97706, 0xef4444, 0xfbbf24];
            for (let i = 0; i < 16; i++) {
              const leaf = this.add.ellipse(
                x + Phaser.Math.Between(-45, 45),
                y + Phaser.Math.Between(-35, 15),
                8,
                5,
                leafColors[i % leafColors.length],
                0.95
              );
              leaf.setDepth(55);
              const driftX = Phaser.Math.Between(-40, 40);
              const fallY = Phaser.Math.Between(60, 110);
              this.tweens.add({
                targets: leaf,
                x: leaf.x + driftX,
                y: leaf.y + fallY,
                angle: Phaser.Math.Between(120, 360),
                alpha: 0,
                duration: Phaser.Math.Between(1200, 2000),
                ease: 'Quad.easeOut',
                onComplete: () => leaf.destroy(),
              });
            }
          }

          private spawnSummerSparkleParticles(x: number, y: number) {
            for (let i = 0; i < 10; i++) {
              const sp = this.add.circle(
                x + Phaser.Math.Between(-35, 35),
                y + Phaser.Math.Between(-25, 25),
                3,
                0x86efac,
                0.9
              );
              sp.setDepth(55);
              this.tweens.add({
                targets: sp,
                y: sp.y - 45,
                alpha: 0,
                scale: 0.3,
                duration: 900,
                onComplete: () => sp.destroy(),
              });
            }
          }

          // 2. ❄️ TUNDRA EASTER EGG: Patch of ice on less-used path that the sprite can slide on
          private spawnTundraEasterEggs() {
            const w = this.canvasW;

            // Ice patch on western horizontal side path
            const iceX = w / 2 - 270;
            const iceY = 375;
            const iceW = 160;
            const iceH = 65;

            this.tundraIcePatch = new Phaser.Geom.Rectangle(iceX - iceW / 2, iceY - iceH / 2, iceW, iceH);

            const iceContainer = this.add.container(iceX, iceY);
            iceContainer.setDepth(12);

            // Sparkling frost glint (scale never exceeds 1.0)
            const glint = this.add.circle(45, -16, 3, 0xffffff, 0.9);
            this.tweens.add({
              targets: glint,
              scale: { from: 0.6, to: 1.0 },
              alpha: { from: 0.3, to: 1.0 },
              duration: 700,
              yoyo: true,
              repeat: -1,
            });

            // Layered realistic crystalline pack ice floes using ice_patch PNGs
            const iceImg1 = this.add.image(-48, 0, 'ice_patch').setDisplaySize(74, 56).setRotation(-0.06).setAlpha(0.92);
            const iceImg2 = this.add.image(0, 2, 'ice_patch').setDisplaySize(82, 60).setAlpha(0.96);
            const iceImg3 = this.add.image(48, -1, 'ice_patch').setDisplaySize(76, 54).setRotation(0.08).setAlpha(0.92);

            iceContainer.setSize(iceW, iceH);
            this.makeClickableAndGlow(iceContainer, (pointer: Phaser.Input.Pointer) => {
              pointer.event?.stopPropagation?.();
              this.ignorePathClickUntil = this.time.now + 250;
              this.walkPlayerTo(iceX, iceY);
            }, { parentContainer: iceContainer, glowRadius: 90 });

            iceContainer.add([iceImg1, iceImg2, iceImg3, glint]);
            this.easterEggsContainer.add(iceContainer);
          }

          private spawnIceGliderParticles(x: number, y: number) {
            for (let i = 0; i < 2; i++) {
              const spark = this.add.circle(
                x + Phaser.Math.Between(-8, 8),
                y + Phaser.Math.Between(-2, 4),
                Phaser.Math.Between(2, 3),
                0xffffff,
                0.85
              );
              spark.setDepth(55);
              this.tweens.add({
                targets: spark,
                alpha: 0,
                scale: 0.2,
                duration: 250,
                onComplete: () => spark.destroy(),
              });
            }
          }

          // 🥶 Farmer shivers from the biting cold before exhaling frosty breath
          private triggerFarmerColdShiverAndBreath() {
            if (!this.player || !this.playerSprite || this.currentRoomId !== 'tundra' || this.isShivering) return;

            this.isShivering = true;
            try {
              sounds.playShiver();
            } catch {}

            // Rapid teeth-chattering shiver tremor on the player sprite
            this.tweens.add({
              targets: this.playerSprite,
              x: { from: -2.5, to: 2.5 },
              angle: { from: -4, to: 4 },
              duration: 38,
              yoyo: true,
              repeat: 7, // ~300ms shiver tremor
              ease: 'Sine.easeInOut',
              onComplete: () => {
                if (this.playerSprite) {
                  this.playerSprite.x = 0;
                  this.playerSprite.angle = 0;
                }
                this.isShivering = false;

                // Right after shivering, the cold breath puff comes out!
                if (this.currentRoomId === 'tundra') {
                  this.spawnFarmerBreath();
                }
              },
            });
          }

          // ❄️ Visible farmer's breath in the freezing Arctic Tundra
          private spawnFarmerBreath() {
            if (!this.player || !this.playerSprite || this.currentRoomId !== 'tundra') return;

            const facingRight = this.playerSprite.flipX;
            const mouthX = this.player.x + (facingRight ? 11 : -11);
            const mouthY = this.player.y - 42;

            // Emit soft drifting puffs of frosty condensed breath
            for (let i = 0; i < 3; i++) {
              this.time.delayedCall(i * 85, () => {
                if (!this.player || this.currentRoomId !== 'tundra') return;

                const size = 2.5 + i * 1.2;
                const breath = this.add.circle(
                  mouthX + (facingRight ? i * 2 : -i * 2),
                  mouthY + (i === 1 ? -1 : 1),
                  size,
                  0xf0f9ff,
                  0.75
                );
                breath.setDepth(55);

                const driftX = facingRight ? (12 + i * 6) : (-12 - i * 6);
                const driftY = -(8 + i * 4);

                this.tweens.add({
                  targets: breath,
                  x: breath.x + driftX,
                  y: breath.y + driftY,
                  scale: 1.8,
                  alpha: 0,
                  duration: 750 + i * 100,
                  ease: 'Sine.easeOut',
                  onComplete: () => breath.destroy(),
                });
              });
            }
          }

          // 3. 🦋 GRASSLANDS EASTER EGG: Patch of grass with butterflies that fly up and away
          private spawnGrasslandsEasterEggs() {
            const w = this.canvasW;

            // Patch of grass along the path
            const gx = w / 2 + 250;
            const gy = 375;

            const grassContainer = this.add.container(gx, gy);
            grassContainer.setDepth(18);

            const grassSprite = this.add.image(0, 0, 'tall_grass');
            grassSprite.setDisplaySize(64, 64);
            grassContainer.add(grassSprite);

            this.easterEggsContainer.add(grassContainer);

            this.grasslandsGrassPatch = {
              x: gx,
              y: gy,
              container: grassContainer,
              restingButterflies: [],
              triggered: false,
              readyAt: 0,
            };

            // Clickable & glows on hover
            this.makeClickableAndGlow(grassSprite, (pointer: Phaser.Input.Pointer) => {
              pointer.event?.stopPropagation?.();
              this.ignorePathClickUntil = this.time.now + 250;
              this.walkPlayerTo(gx, gy);
            }, { parentContainer: grassContainer, glowRadius: 85 });
          }

          private triggerButterflySwarm(
            gx: number,
            gy: number,
            grassContainer: Phaser.GameObjects.Container,
            restingButterflies?: Phaser.GameObjects.Image[]
          ) {
            sounds.playFlutter();

            // Rustle grass blades (wobble only, scale never exceeds 1.0)
            this.tweens.add({
              targets: grassContainer,
              angle: { from: -4, to: 4 },
              scaleX: 1.0,
              scaleY: 0.85,
              duration: 90,
              yoyo: true,
              repeat: 3,
            });

            // Swarm of vibrant butterflies flying up and away into the sky (about half their original size: 12x12)
            const colors = [0xf97316, 0x38bdf8, 0xfacc15, 0xec4899, 0xa855f7, 0x22c55e];

            for (let i = 0; i < 11; i++) {
              const startX = gx + Phaser.Math.Between(-18, 18);
              const startY = gy + Phaser.Math.Between(-15, 5);

              const bf = this.add.image(startX, startY, 'butterfly');
              bf.setDisplaySize(9, 12);
              bf.setTint(colors[i % colors.length]);
              bf.setDepth(60);

              const flapScaleX = bf.scaleX;

              // Gentle, natural butterfly wing flapping
              this.tweens.add({
                targets: bf,
                scaleX: { from: flapScaleX, to: -flapScaleX },
                duration: Phaser.Math.Between(190, 240),
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut',
              });

              // Upward & away flight trajectory
              const targetX = gx + Phaser.Math.Between(-180, 180);
              const targetY = -70; // ascends into the open sky

              this.tweens.add({
                targets: bf,
                x: targetX,
                y: targetY,
                duration: Phaser.Math.Between(1800, 2600),
                ease: 'Sine.easeOut',
                onComplete: () => {
                  bf.destroy();
                },
              });
            }
          }

          private respawnRestingButterflies(patch: {
            container: Phaser.GameObjects.Container;
            restingButterflies?: Phaser.GameObjects.Image[];
          }) {
            // Resting butterflies remain hidden; butterflies only appear in swarm when user walks through grass
          }

          // 4. 🌵 DESERT EASTER EGG: Cacti that wave (two arms; one arm moves as if waving)
          private spawnDesertEasterEggs() {
            const w = this.canvasW;

            const cactusPositions = [
              { x: w / 2 - 250, y: 240, scale: 1.0 },
              { x: w / 2 + 250, y: 480, scale: 1.05 },
              { x: w / 2 - 320, y: 500, scale: 0.95 },
            ];

            cactusPositions.forEach((pos) => {
              const cContainer = this.add.container(pos.x, pos.y);
              cContainer.setDepth(20);
              cContainer.setScale(pos.scale);

              const shadow = this.add.ellipse(0, 36, 56, 18, 0x000000, 0.35);

              // Trunk with stationary left arm
              const trunk = this.add.image(0, 0, 'cactus_trunk');
              trunk.setDisplaySize(76, 76);

              // Right arm that waves back and forth
              const arm = this.add.image(16, -2, 'cactus_arm');
              arm.setDisplaySize(54, 54);
              arm.setOrigin(0.25, 0.8);

              // Friendly waving animation
              const waveTween = this.tweens.add({
                targets: arm,
                angle: { from: -16, to: 32 },
                duration: 520,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut',
              });

              cContainer.add([shadow, trunk, arm]);

              const onCactusClick = (pointer: Phaser.Input.Pointer) => {
                pointer.event?.stopPropagation?.();
                this.ignorePathClickUntil = this.time.now + 200;
                sounds.playClick();

                waveTween.setTimeScale(2.5);
                this.time.delayedCall(1600, () => waveTween.setTimeScale(1.0));

                this.spawnFloatingBubble(pos.x, pos.y - 48, '🌵 👋 Howdy!');
              };

              // Clickable & glows on hover
              this.makeClickableAndGlow(trunk, onCactusClick, { parentContainer: cContainer, glowRadius: 85 });
              this.makeClickableAndGlow(arm, onCactusClick, { parentContainer: cContainer, glowRadius: 65 });

              this.easterEggsContainer.add(cContainer);
            });
          }

          // 5. 🐠 REEF EASTER EGG: Marlin (and reunited Nemo) in their sea anemone
          private spawnReefEasterEggs() {
            const w = this.canvasW;

            const reefX = w / 2 + 250;
            const reefY = 270;

            // Sea anemone cluster on the coral seabed
            const anemoneContainer = this.add.container(reefX, reefY + 45);
            anemoneContainer.setDepth(16);

            const shadow = this.add.ellipse(0, 18, 54, 16, 0x000000, 0.35);
            anemoneContainer.add(shadow);

            const tentacleColors = [0xf472b6, 0xa855f7, 0xec4899, 0x38bdf8];
            for (let i = -4; i <= 4; i++) {
              const tentacle = this.add.ellipse(
                i * 6,
                -10 + Math.abs(i) * 2,
                8,
                28,
                tentacleColors[(i + 4) % tentacleColors.length]
              );
              this.tweens.add({
                targets: tentacle,
                angle: { from: -14, to: 14 },
                duration: 1100 + i * 100,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut',
              });
              anemoneContainer.add(tentacle);
            }
            this.easterEggsContainer.add(anemoneContainer);

            // Marlin (adult clownfish) container
            const marlinContainer = this.add.container(reefX, reefY);
            marlinContainer.setDepth(25);

            const marlinSprite = this.add.image(0, 0, 'marlin');
            marlinSprite.setDisplaySize(62, 62);
            marlinSprite.setOrigin(0.5, 0.5);
            marlinContainer.add(marlinSprite);

            // Reunited Nemo if guided home!
            let nemoSprite: Phaser.GameObjects.Image | null = null;
            if (stateRef.current.isNemoGuidedHome) {
              nemoSprite = this.add.image(-28, -14, 'nemo');
              nemoSprite.setDisplaySize(42, 42);
              nemoSprite.setOrigin(0.5, 0.5);
              nemoSprite.setData('baseScale', nemoSprite.scaleX);
              marlinContainer.add(nemoSprite);
            }

            this.easterEggsContainer.add(marlinContainer);

            const reefFishData = {
              container: marlinContainer,
              sprite: marlinSprite,
              nemoSprite: nemoSprite,
              baseX: reefX,
              baseY: reefY,
              isSpinning: false,
            };
            this.nemoObj = reefFishData as any;

            const onReefFishClick = (pointer: Phaser.Input.Pointer) => {
              pointer.event?.stopPropagation?.();
              this.ignorePathClickUntil = this.time.now + 200;

              if (stateRef.current.isNemoGuidedHome) {
                // Reunited loop-de-loop spin!
                this.triggerNemoLoop(reefFishData as any);
                this.showSpeechBubble(reefX, reefY - 56, [
                  { text: 'Marlin: "Thank you for bringing Nemo home!"', color: '#fed7aa' },
                  { text: 'Nemo: "Just keep swimming"', color: '#fde68a', italic: true },
                ]);
              } else {
                // User interacts with Marlin first:
                // "If a user interacts with Marlin first, the text should say 'I'm searching for my son, have you seen him?'"
                sounds.playBubble();
                stateRef.current.setHasInteractedWithMarlin(true);

                this.showSpeechBubble(reefX, reefY - 56, [
                  { text: 'Marlin: "I\'m searching for my son, have you seen him?"', color: '#fed7aa' },
                ]);

                // Little squish relative to Marlin's on-screen size (scale 1 would be his full image size)
                const marlinBase = marlinSprite.scaleX;
                this.tweens.add({
                  targets: marlinSprite,
                  scaleX: { from: marlinBase, to: marlinBase * 1.15 },
                  scaleY: { from: marlinBase, to: marlinBase * 0.9 },
                  yoyo: true,
                  duration: 250,
                });
              }
            };

            marlinSprite.setInteractive({ useHandCursor: true });
            marlinSprite.on('pointerdown', onReefFishClick);
            if (nemoSprite) {
              nemoSprite.setInteractive({ useHandCursor: true });
              nemoSprite.on('pointerdown', onReefFishClick);
            }

            // Floating interaction indicator when nearby Marlin (no popup at the bottom)
            const hoverContainer = this.add.container(reefX, reefY - 48);
            hoverContainer.setDepth(26);
            hoverContainer.setAlpha(0);

            const crispFont = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
            const hoverText = this.add.text(0, 0, '💬 Tap to interact', {
              fontSize: '10px',
              fontStyle: 'bold',
              fontFamily: crispFont,
              color: '#ffffff',
              stroke: '#140702',
              strokeThickness: 1.2,
              resolution: 3,
              shadow: { offsetX: 0.5, offsetY: 0.8, color: '#140702', blur: 0, fill: true },
            }).setOrigin(0.5);

            const padW = hoverText.width + 16;
            const padH = hoverText.height + 8;
            const hoverBg = this.add.rectangle(0, 0, padW, padH, 0x1c1917, 0.88)
              .setStrokeStyle(1.2, 0xf59e0b, 0.9);

            hoverContainer.add([hoverBg, hoverText]);
            this.easterEggsContainer.add(hoverContainer);
            this.marlinHoverPrompt = hoverContainer;

            hoverBg.setInteractive({ useHandCursor: true });
            hoverBg.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
              pointer.event?.stopPropagation?.();
              this.ignorePathClickUntil = this.time.now + 200;
              this.triggerMarlinInteract();
            });

            this.tweens.add({
              targets: hoverContainer,
              y: reefY - 52,
              duration: 1200,
              yoyo: true,
              repeat: -1,
              ease: 'Sine.easeInOut',
            });
          }

          // 6. 🌊 LAKE EASTER EGGS: Nemo lost in freshwater pond (triggers modal)
          // Note: Butterflies, tall grass, and trees have been removed as lake is an aquatic habitat!
          private spawnLakeEasterEggs() {
            // Northeast pond water coordinates: center (1140, 245) directly in deep blue water right beside the dock
            const nemoX = 1140;
            const nemoY = 245;

            if (!stateRef.current.isNemoGuidedHome) {
              // 1. 🐠 Nemo is lost swimming in the northeast pond water right beside the dock!
              // Layered aquatic ripples under Nemo in the pond
              const rippleContainer = this.add.container(nemoX, nemoY + 18);
              rippleContainer.setDepth(14);
              const waterRipple1 = this.add.ellipse(0, 0, 56, 24, 0x38bdf8, 0.45);
              const waterRipple2 = this.add.ellipse(0, 0, 38, 16, 0xbae6fd, 0.35);
              this.tweens.add({
                targets: waterRipple1,
                scaleX: { from: 0.8, to: 1.35 },
                scaleY: { from: 0.8, to: 1.35 },
                alpha: { from: 0.5, to: 0.05 },
                duration: 1500,
                repeat: -1,
                ease: 'Sine.easeInOut',
              });
              this.tweens.add({
                targets: waterRipple2,
                scaleX: { from: 0.7, to: 1.2 },
                scaleY: { from: 0.7, to: 1.2 },
                alpha: { from: 0.4, to: 0.08 },
                duration: 1200,
                repeat: -1,
                ease: 'Sine.easeInOut',
              });
              rippleContainer.add([waterRipple1, waterRipple2]);
              this.easterEggsContainer.add(rippleContainer);

              const nemoContainer = this.add.container(nemoX, nemoY);
              nemoContainer.setDepth(25);

              const nemoSprite = this.add.image(0, 0, 'nemo');
              nemoSprite.setDisplaySize(54, 54);
              nemoSprite.setOrigin(0.5, 0.5);
              nemoSprite.setData('baseScale', nemoSprite.scaleX);

              nemoContainer.add(nemoSprite);
              this.easterEggsContainer.add(nemoContainer);

              const onNemoInteract = (pointer?: Phaser.Input.Pointer) => {
                pointer?.event?.stopPropagation?.();
                this.ignorePathClickUntil = this.time.now + 200;
                sounds.playBubble();
                this.growNemo(nemoSprite);

                // If user interacts with nemo first (has NOT spoken to Marlin yet):
                if (!stateRef.current.hasInteractedWithMarlin) {
                  // Popup and direct home button should NOT be available!
                  // There should just be text:
                  // "what's nemo doing here?" and nemo should just say "just keep swimming"
                  this.showSpeechBubble(nemoX, nemoY - 45, [
                    { text: "What's Nemo doing here?", color: '#bae6fd' },
                    { text: 'Nemo: "Just keep swimming"', color: '#fde68a', italic: true },
                  ]);
                } else {
                  // User has interacted with Marlin!
                  // Now the popup modal and "Direct Nemo Home to Coral Reefs" button are available:
                  stateRef.current.openNemoModal();
                }
              };

              nemoSprite.setInteractive({ useHandCursor: true });
              nemoSprite.on('pointerdown', onNemoInteract);

              // Register nemoObj so update loop generates swimming path & bubbles in pond
              const lakeNemoData = {
                container: nemoContainer,
                sprite: nemoSprite,
                nemoSprite: null,
                baseX: nemoX,
                baseY: nemoY,
                isSpinning: false,
              };
              this.nemoObj = lakeNemoData as any;
            } else {
              // Nemo has been safely guided home to Coral Reef!
              // Serene freshwater water lily on the lake pond surface (no sign)
              const lilyContainer = this.add.container(nemoX, nemoY);
              lilyContainer.setDepth(15);
              const pad = this.add.ellipse(0, 0, 48, 22, 0x15803d, 0.85);
              const flower = this.add.circle(6, -4, 6, 0xf472b6, 0.9);
              const petal = this.add.circle(6, -4, 3, 0xfde68a, 1.0);
              lilyContainer.add([pad, flower, petal]);
              this.easterEggsContainer.add(lilyContainer);
            }
          }

          private triggerNemoLoop(nemoData: {
            container: Phaser.GameObjects.Container;
            sprite: Phaser.GameObjects.Image;
            nemoSprite?: Phaser.GameObjects.Image | null;
            baseX: number;
            baseY: number;
            isSpinning: boolean;
          }) {
            if (nemoData.isSpinning) return;
            nemoData.isSpinning = true;
            sounds.playBubble();

            // Burst bubbles
            for (let i = 0; i < 7; i++) {
              this.spawnReefBubble(
                nemoData.container.x + Phaser.Math.Between(-18, 18),
                nemoData.container.y + Phaser.Math.Between(-12, 12)
              );
            }

            // 360 loop-de-loop spin. Sizes are left alone here: these sprites are drawn smaller than
            // their image, so forcing scale 1 used to blow them up to full image size.
            const targets = [nemoData.sprite];
            if (nemoData.nemoSprite) targets.push(nemoData.nemoSprite);
            if (nemoData.nemoSprite) this.growNemo(nemoData.nemoSprite);

            this.tweens.add({
              targets,
              angle: 360,
              duration: 650,
              ease: 'Cubic.easeInOut',
              onComplete: () => {
                nemoData.sprite.angle = 0;
                if (nemoData.nemoSprite) nemoData.nemoSprite.angle = 0;
                nemoData.isSpinning = false;
              },
            });
          }

          // Nemo grows a little when clicked (relative to his normal on-screen size),
          // then shrinks back after 5 seconds. Clicking again restarts the 5 seconds.
          private growNemo(sprite: Phaser.GameObjects.Image) {
            const NEMO_GROW = 1.35;
            const base = (sprite.getData('baseScale') as number | undefined) ?? sprite.scaleX;
            sprite.setData('baseScale', base);
            (sprite.getData('shrinkTimer') as Phaser.Time.TimerEvent | undefined)?.remove();
            this.tweens.add({ targets: sprite, scale: base * NEMO_GROW, duration: 250, ease: 'Back.easeOut' });
            sprite.setData(
              'shrinkTimer',
              this.time.delayedCall(5000, () => {
                this.tweens.add({ targets: sprite, scale: base, duration: 400, ease: 'Sine.easeInOut' });
                sprite.setData('shrinkTimer', undefined);
              })
            );
          }

          public triggerNemoInteract() {
            if (this.currentRoomId !== 'lake' || stateRef.current.isNemoGuidedHome) return;
            const nemoX = 1140;
            const nemoY = 245;
            sounds.playBubble();

            if (!stateRef.current.hasInteractedWithMarlin) {
              this.showSpeechBubble(nemoX, nemoY - 45, [
                { text: "What's Nemo doing here?", color: '#bae6fd' },
                { text: 'Nemo: "Just keep swimming"', color: '#fde68a', italic: true },
              ]);
            } else {
              stateRef.current.openNemoModal();
            }
          }

          public triggerMarlinInteract() {
            if (this.currentRoomId !== 'reefs') return;
            const reefX = this.canvasW / 2 + 250;
            const reefY = 270;

            if (stateRef.current.isNemoGuidedHome) {
              if (this.nemoObj) this.triggerNemoLoop(this.nemoObj as any);
              this.showSpeechBubble(reefX, reefY - 56, [
                { text: 'Marlin: "Thank you for bringing Nemo home!"', color: '#fed7aa' },
                { text: 'Nemo: "Just keep swimming"', color: '#fde68a', italic: true },
              ]);
            } else {
              sounds.playBubble();
              stateRef.current.setHasInteractedWithMarlin(true);
              this.showSpeechBubble(reefX, reefY - 56, [
                { text: 'Marlin: "I\'m searching for my son, have you seen him?"', color: '#fed7aa' },
              ]);
            }
          }

          private spawnReefBubble(x: number, y: number) {
            const bubble = this.add.circle(x, y, Phaser.Math.Between(3, 6), 0xbae6fd, 0.85)
              .setStrokeStyle(1, 0xffffff, 0.9);
            bubble.setDepth(55);

            this.tweens.add({
              targets: bubble,
              y: y - Phaser.Math.Between(50, 90),
              x: x + Phaser.Math.Between(-12, 12),
              alpha: 0,
              duration: Phaser.Math.Between(900, 1500),
              ease: 'Sine.easeOut',
              onComplete: () => bubble.destroy(),
            });
          }

          private spawnFloatingBubble(x: number, y: number, text: string) {
            const font = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
            const bubbleCont = this.add.container(x, y);
            bubbleCont.setDepth(60);

            const label = this.add.text(0, 0, text, {
              fontSize: '11px',
              fontStyle: 'bold',
              fontFamily: font,
              color: '#ffffff',
              stroke: '#1c0d02',
              strokeThickness: 2.5,
            }).setOrigin(0.5);

            const padW = label.width + 16;
            const padH = label.height + 8;
            const bg = this.add.rectangle(0, 0, padW, padH, 0x1c1917, 0.85)
              .setStrokeStyle(1.5, 0xfbbf24, 0.9);

            bubbleCont.add([bg, label]);

            this.tweens.add({
              targets: bubbleCont,
              y: y - 26,
              alpha: 0,
              delay: 800,
              duration: 800,
              ease: 'Quad.easeOut',
              onComplete: () => bubbleCont.destroy(),
            });
          }

          private showSpeechBubble(
            x: number,
            y: number,
            lines: { text: string; color?: string; italic?: boolean }[],
            duration: number = 3800
          ) {
            if (this.currentSpeechBubble) {
              this.currentSpeechBubble.destroy();
              this.currentSpeechBubble = null;
            }

            const bubble = this.add.container(x, y);
            bubble.setDepth(70);
            this.currentSpeechBubble = bubble;

            const crispFont = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
            const textObjects: Phaser.GameObjects.Text[] = [];
            let maxW = 0;
            let totalH = 0;

            lines.forEach((l, i) => {
              const txt = this.add.text(0, totalH, l.text, {
                fontSize: i === 0 ? '11px' : '10.5px',
                fontStyle: l.italic ? 'italic' : 'bold',
                fontFamily: crispFont,
                color: l.color || '#ffffff',
                stroke: '#140702',
                strokeThickness: 1.5,
                resolution: 3,
                shadow: { offsetX: 0.5, offsetY: 0.8, color: '#140702', blur: 0, fill: true },
              }).setOrigin(0.5, 0);

              maxW = Math.max(maxW, txt.width);
              totalH += txt.height + 3;
              textObjects.push(txt);
            });

            const padX = 14;
            const padY = 9;
            const bubbleW = Math.max(maxW + padX * 2, 140);
            const bubbleH = totalH + padY * 2 - 3;

            // Rounded background rectangle (rich dark wood slate)
            const bg = this.add.rectangle(0, -bubbleH / 2, bubbleW, bubbleH, 0x1c1917, 0.94)
              .setStrokeStyle(1.5, 0xf59e0b, 0.95);

            // Little triangle pointer tail pointing down toward speaker
            const tail = this.add.triangle(
              0,
              0,
              -5, -1,
              5, -1,
              0, 7,
              0x1c1917
            );

            // Reposition texts centered in bubble
            let startY = -bubbleH + padY;
            textObjects.forEach((txt) => {
              txt.y = startY;
              startY += txt.height + 3;
            });

            bubble.add([bg, tail, ...textObjects]);

            // Subtle gentle bounce pop-in
            bubble.setScale(0.85);
            bubble.setAlpha(0);
            this.tweens.add({
              targets: bubble,
              scaleX: 1,
              scaleY: 1,
              alpha: 1,
              duration: 180,
              ease: 'Back.easeOut',
            });

            // Smooth fade out after duration
            this.time.delayedCall(duration, () => {
              if (bubble && bubble.scene) {
                this.tweens.add({
                  targets: bubble,
                  alpha: 0,
                  y: y - 10,
                  duration: 350,
                  ease: 'Sine.easeIn',
                  onComplete: () => {
                    if (this.currentSpeechBubble === bubble) {
                      this.currentSpeechBubble = null;
                    }
                    bubble.destroy();
                  },
                });
              }
            });

            // Click bubble to dismiss early
            bg.setInteractive({ useHandCursor: true });
            bg.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
              pointer.event?.stopPropagation?.();
              if (this.currentSpeechBubble === bubble) {
                this.currentSpeechBubble = null;
              }
              bubble.destroy();
            });
          }

          update(time: number, delta: number) {
            if (this.isTransitioning) return;

            let vx = 0;
            let vy = 0;

            // 1. Navigation uses ARROW KEYS ONLY
            const isArrowDown =
              this.cursors &&
              (this.cursors.left?.isDown ||
                this.cursors.right?.isDown ||
                this.cursors.up?.isDown ||
                this.cursors.down?.isDown);

            if (isArrowDown) {
              // Arrow keys immediately override click waypoints
              this.currentPathWaypoints = [];
              this.moveTarget = null;

              if (this.cursors.left?.isDown) vx -= 1;
              if (this.cursors.right?.isDown) vx += 1;
              if (this.cursors.up?.isDown) vy -= 1;
              if (this.cursors.down?.isDown) vy += 1;
            } else if (this.currentPathWaypoints.length > 0) {
              // 2. Multi-turn Waypoint navigation
              const target = this.currentPathWaypoints[0];
              const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, target.x, target.y);

              if (dist <= 12) {
                this.currentPathWaypoints.shift();
                if (this.currentPathWaypoints.length > 0) {
                  const nextTarget = this.currentPathWaypoints[0];
                  const angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, nextTarget.x, nextTarget.y);
                  vx = Math.cos(angle);
                  vy = Math.sin(angle);
                } else {
                  this.moveTarget = null;
                }
              } else {
                const angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, target.x, target.y);
                vx = Math.cos(angle);
                vy = Math.sin(angle);
              }
            }

            const dt = delta ? Math.min(delta / 1000, 0.04) : 0.016;
            const closestNow = this.getClosestPointOnWalkablePath(this.player.x, this.player.y);
            const currentDistFromPath = Phaser.Math.Distance.Between(
              this.player.x,
              this.player.y,
              closestNow.x,
              closestNow.y
            );

            // Check if sprite is on Tundra Glacial Ice Patch
            const isOnIce =
              this.currentRoomId === 'tundra' &&
              this.tundraIcePatch &&
              this.tundraIcePatch.contains(this.player.x, this.player.y);

            this.isSlidingOnIce = !!isOnIce;
            const baseSpeed = this.speed;
            const currentSpeed = isOnIce ? 480 : baseSpeed;

            // Path constraint check & Anti-stuck recovery
            if (vx !== 0 || vy !== 0) {
              // Mirror farmer icon so it always faces forward into motion
              if (vx > 0.05) {
                if (this.playerSprite) this.playerSprite.setFlipX(true);
              } else if (vx < -0.05) {
                if (this.playerSprite) this.playerSprite.setFlipX(false);
              }

              const len = Math.sqrt(vx * vx + vy * vy);
              const nvx = vx / len;
              const nvy = vy / len;
              const step = currentSpeed * dt;

              const nextX = this.player.x + nvx * step;
              const nextY = this.player.y + nvy * step;

              const canMoveBoth = this.isPointOnWalkablePath(nextX, nextY, 4);
              const canMoveX = this.isPointOnWalkablePath(nextX, this.player.y, 4);
              const canMoveY = this.isPointOnWalkablePath(this.player.x, nextY, 4);

              if (canMoveBoth) {
                this.playerBody.setVelocity(nvx * currentSpeed, nvy * currentSpeed);
              } else if (canMoveX && !canMoveY) {
                this.playerBody.setVelocity(nvx * currentSpeed, 0);
              } else if (canMoveY && !canMoveX) {
                this.playerBody.setVelocity(0, nvy * currentSpeed);
              } else {
                // If moving toward path when slightly off-path, allow movement that decreases distance
                const nextClosest = this.getClosestPointOnWalkablePath(nextX, nextY);
                const nextDist = Phaser.Math.Distance.Between(
                  nextX,
                  nextY,
                  nextClosest.x,
                  nextClosest.y
                );

                if (nextDist < currentDistFromPath) {
                  this.playerBody.setVelocity(nvx * currentSpeed, nvy * currentSpeed);
                } else {
                  this.playerBody.setVelocity(0, 0);
                  if (this.currentPathWaypoints.length > 0) {
                    this.currentPathWaypoints.shift();
                  }
                }
              }

              if (isOnIce) {
                // Ice skating posture: tilt slightly and spray frost sparks
                if (this.playerSprite && !this.isShivering) {
                  this.playerSprite.angle = nvx >= 0 ? 8 : -8;
                }
                this.spawnIceGliderParticles(this.player.x, this.player.y);
                if (time >= this.lastIceSlideSoundTime) {
                  sounds.playIceSlide();
                  this.lastIceSlideSoundTime = time + 260;
                }
              } else {
                if (this.playerSprite && !this.isShivering) {
                  this.playerSprite.angle = Math.sin(time * 0.015) * 5;
                }
                // Spawn footprints while walking (fading after 3 seconds)
                const movedDist = Phaser.Math.Distance.Between(
                  this.player.x,
                  this.player.y,
                  this.lastFootprintPos.x,
                  this.lastFootprintPos.y
                );
                if (movedDist >= this.FOOTSTEP_DISTANCE) {
                  this.spawnFootprint();
                  this.lastFootprintPos = { x: this.player.x, y: this.player.y };
                }
              }
            } else {
              this.playerBody.setVelocity(0, 0);
              if (this.playerSprite && !this.mushroomJumpTween && !this.isShivering) {
                this.playerSprite.angle = 0;
              }
            }

            // Step sounds for when avatar is moving around on the map (suppressed while sliding on ice)
            const isMoving =
              this.playerBody &&
              (Math.abs(this.playerBody.velocity.x) > 10 || Math.abs(this.playerBody.velocity.y) > 10);

            if (isMoving) {
              if (!isOnIce && time >= this.nextStepTime) {
                sounds.playStep(this.currentRoomId);
                this.nextStepTime = time + this.stepInterval;
              }
            } else {
              // Reset so footsteps trigger promptly when walking starts again
              this.nextStepTime = Math.min(this.nextStepTime, time + 40);
            }

            // ===============================================================
            // ❄️ TUNDRA COLD BREATH & SHIVER: Farmer shivers before frosty breath puff
            // ===============================================================
            if (this.currentRoomId === 'tundra' && this.player && this.playerSprite) {
              if (time >= this.nextFarmerBreathTime && !this.isShivering) {
                this.triggerFarmerColdShiverAndBreath();
                this.nextFarmerBreathTime = time + Phaser.Math.Between(2600, 3600);
              }
            }

            // ===============================================================
            // 🍄 FOREST MUSHROOM BOUNCING EASTER EGG (NOT ON FARM)
            // If sprite gets on top of mushroom, start jumping up and down
            // ===============================================================
            if (this.currentRoomId === 'forest' && this.mushroomObj) {
              const distToMushroom = Phaser.Math.Distance.Between(
                this.player.x,
                this.player.y,
                this.mushroomObj.x,
                this.mushroomObj.y
              );

              if (distToMushroom < 28) {
                if (!this.mushroomJumpTween) {
                  sounds.playBoing();
                  const mSprite = this.mushroomObj.getByName('mushroom_sprite') as Phaser.GameObjects.Image;
                  if (mSprite) {
                    // Squash/stretch peaks at ~100px wide (half the previous 200px max)
                    const maxBounceScale = 100 / mSprite.width;
                    this.tweens.add({
                      targets: mSprite,
                      scaleX: maxBounceScale,
                      scaleY: maxBounceScale * 0.8,
                      duration: 110,
                      yoyo: true,
                      ease: 'Sine.easeInOut',
                    });
                  }
                  this.mushroomJumpTween = this.tweens.add({
                    targets: this.playerSprite,
                    y: -44,
                    duration: 220,
                    yoyo: true,
                    ease: 'Quad.easeOut',
                    onComplete: () => {
                      this.mushroomJumpTween = null;
                    },
                  });
                  this.spawnMushroomSporeParticles(this.mushroomObj.x, this.mushroomObj.y);
                }
              } else if (!this.mushroomJumpTween && this.playerSprite && this.playerSprite.y !== 0) {
                this.playerSprite.y = 0;
              }
            }

            // ===============================================================
            // 🦋 GRASSLANDS & FARM BUTTERFLY PATCH EASTER EGG
            // When sprite walks through grass, butterflies fly up and away
            // ===============================================================
            if ((this.currentRoomId === 'grasslands' || this.currentRoomId === 'clearing') && this.grasslandsGrassPatch) {
              const patch = this.grasslandsGrassPatch;
              const distToPatch = Phaser.Math.Distance.Between(this.player.x, this.player.y, patch.x, patch.y);

              if (distToPatch < 42 && !patch.triggered) {
                patch.triggered = true;
                patch.readyAt = time + 7500;
                this.triggerButterflySwarm(patch.x, patch.y, patch.container, patch.restingButterflies);
              } else if (patch.triggered && time > patch.readyAt && distToPatch > 90) {
                patch.triggered = false;
                this.respawnRestingButterflies(patch);
              }
            }

            // ===============================================================
            // 🐠 REEF & LAKE CLOWNFISH SWIMMING EASTER EGG
            // ===============================================================
            if ((this.currentRoomId === 'reefs' || this.currentRoomId === 'lake') && this.nemoObj) {
              const nemo = this.nemoObj;
              if (!nemo.isSpinning) {
                const t = time * 0.0016;
                nemo.container.x = nemo.baseX + Math.sin(t) * 44;
                nemo.container.y = nemo.baseY + Math.sin(t * 2) * 16;
                nemo.sprite.flipX = Math.cos(t) > 0;
                nemo.sprite.angle = Math.sin(time * 0.012) * 6;
                if ((nemo as any).nemoSprite) {
                  (nemo as any).nemoSprite.flipX = Math.cos(t) > 0;
                  (nemo as any).nemoSprite.angle = Math.sin(time * 0.012 + 0.5) * 8;
                }
              }
              if (time >= this.nextNemoBubbleTime) {
                this.spawnReefBubble(nemo.container.x, nemo.container.y - 10);
                this.nextNemoBubbleTime = time + Phaser.Math.Between(800, 1600);
              }
            }

            // Proximity hover prompt for Marlin in Coral Reefs (fades in when near, disappears when speech active)
            if (this.currentRoomId === 'reefs' && this.marlinHoverPrompt) {
              const reefX = this.canvasW / 2 + 250;
              const reefY = 270;
              const distToMarlin = Phaser.Math.Distance.Between(this.player.x, this.player.y, reefX, reefY);
              const shouldShow = distToMarlin < 140 && !this.currentSpeechBubble;
              const targetAlpha = shouldShow ? 1 : 0;
              if (this.marlinHoverPrompt.alpha !== targetAlpha) {
                const nextAlpha = Phaser.Math.Linear(this.marlinHoverPrompt.alpha, targetAlpha, 0.15);
                this.marlinHoverPrompt.setAlpha(nextAlpha);
                if (Math.abs(this.marlinHoverPrompt.alpha - targetAlpha) < 0.05) {
                  this.marlinHoverPrompt.setAlpha(targetAlpha);
                }
              }
            }

            // ===============================================================
            // OPPOSITE-SIDE SCREEN EDGE TRANSITIONS
            // "If a user exits a page, make them enter the new page on the opposite side"
            // Guarded by transitionCooldownUntil so players can never instantly re-trigger!
            // ===============================================================
            if (time > this.transitionCooldownUntil) {
              const w = this.canvasW;
              const h = this.canvasH;
              if (this.currentRoomId === 'town') {
                if (this.player.x >= w - 28 && this.player.y >= 350 && this.player.y <= 490) {
                  stateRef.current.setCurrentBiome('clearing');
                  return;
                }
              } else if (this.currentRoomId === 'clearing') {
                const isUnlocked = (b: FarmCropBiome) => stateRef.current.isBiomePathUnlocked(b);
                if (this.player.x <= 28 && this.player.y >= 150 && this.player.y <= 270) {
                  stateRef.current.setCurrentBiome('town');
                  return;
                }
                if (this.player.x <= 28 && isUnlocked('lake')) {
                  stateRef.current.setCurrentBiome('lake');
                  return;
                }
                if (this.player.x >= w - 28 && isUnlocked('grasslands')) {
                  stateRef.current.setCurrentBiome('grasslands');
                  return;
                }
                if (this.player.y <= 28 && this.player.x < 450 && isUnlocked('forest')) {
                  stateRef.current.setCurrentBiome('forest');
                  return;
                }
                if (this.player.y <= 28 && this.player.x >= 450 && isUnlocked('tundra')) {
                  stateRef.current.setCurrentBiome('tundra');
                  return;
                }
                if (this.player.y >= h - 28 && this.player.x < w - 450 && isUnlocked('reefs')) {
                  stateRef.current.setCurrentBiome('reefs');
                  return;
                }
                if (this.player.y >= h - 28 && this.player.x >= w - 450 && isUnlocked('desert')) {
                  stateRef.current.setCurrentBiome('desert');
                  return;
                }
              } else {
                if (this.currentRoomId === 'lake' && this.player.x >= w - 28) {
                  stateRef.current.setCurrentBiome('clearing');
                  return;
                }
                if (this.currentRoomId === 'grasslands' && this.player.x <= 28) {
                  stateRef.current.setCurrentBiome('clearing');
                  return;
                }
                if (
                  (this.currentRoomId === 'forest' || this.currentRoomId === 'tundra') &&
                  this.player.y >= h - 28
                ) {
                  stateRef.current.setCurrentBiome('clearing');
                  return;
                }
                if (
                  (this.currentRoomId === 'reefs' || this.currentRoomId === 'desert') &&
                  this.player.y <= 28
                ) {
                  stateRef.current.setCurrentBiome('clearing');
                  return;
                }
              }
            }

            // Proximity to hotspots for interactive prompt display
            let nearest: Hotspot | null = null;
            let minDistance = 75;

            for (const hs of this.currentHotspots) {
              const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, hs.x, hs.y);
              if (dist < minDistance) {
                minDistance = dist;
                nearest = hs;
              }
            }

            this.nearbyHotspot = nearest;

            if (nearest?.id !== stateRef.current.activeHotspotId) {
              stateRef.current.activeHotspotId = nearest?.id || null;
              setActiveNearbyHotspot(nearest);
            }

            // Update screen-space position so the popup tracks the portal during camera movement.
            // Only push to React state when the rounded-pixel position actually changes (avoids 60fps re-renders).
            if (nearest && setHotspotScreenPosRef.current) {
              const cam = this.cameras.main;
              const screenX = Math.round((nearest.x - cam.worldView.x) * cam.zoom);
              const screenY = Math.round((nearest.y - cam.worldView.y) * cam.zoom);
              const prev = (this as any)._lastHotspotScreenPos as { x: number; y: number } | null;
              if (!prev || prev.x !== screenX || prev.y !== screenY) {
                (this as any)._lastHotspotScreenPos = { x: screenX, y: screenY };
                setHotspotScreenPosRef.current({ x: screenX, y: screenY });
              }
            } else if (!nearest && setHotspotScreenPosRef.current) {
              if ((this as any)._lastHotspotScreenPos !== null) {
                (this as any)._lastHotspotScreenPos = null;
                setHotspotScreenPosRef.current(null);
              }
            }

            // Broadcast Grandma Evelyn's viewport coordinates so her speech bubble anchors to her in-world position
            if (this.currentRoomId === 'town' && this.game?.canvas && typeof window !== 'undefined') {
              const cam = this.cameras.main;
              const rect = this.game.canvas.getBoundingClientRect();
              const vx = Math.round(rect.left + ((1126 - cam.worldView.x) * cam.zoom) * (rect.width / this.canvasW));
              const vy = Math.round(rect.top + ((278 - cam.worldView.y) * cam.zoom) * (rect.height / this.canvasH));
              const prevG = (this as any)._lastGrandmaViewPos as { x: number; y: number } | null;
              if (!prevG || prevG.x !== vx || prevG.y !== vy) {
                (this as any)._lastGrandmaViewPos = { x: vx, y: vy };
                window.dispatchEvent(new CustomEvent('grandma-screen-pos', { detail: { x: vx, y: vy } }));
              }
            }
          }

          // Spawn cute little footprints that fade away after 3 seconds
          private spawnFootprint() {
            if (this.isTransitioning) return;

            const moveAngle = Phaser.Math.Angle.Between(
              this.lastFootprintPos.x,
              this.lastFootprintPos.y,
              this.player.x,
              this.player.y
            );

            // Alternate left and right foot offset slightly perpendicular to movement vector
            const sideOffset = this.footstepToggle ? 5 : -5;
            this.footstepToggle = !this.footstepToggle;

            const perpAngle = moveAngle + Math.PI / 2;
            const fx = this.player.x + Math.cos(perpAngle) * sideOffset;
            const fy = this.player.y + Math.sin(perpAngle) * sideOffset;

            // Footprints are gray until a biome is healed
            const currentRestorationVal = (this.restorationData?.[this.currentRoomId] ?? stateRef.current.restoration?.[this.currentRoomId] ?? 0);
            const isCurrentQuestCompleted = Boolean(stateRef.current.quests?.some((q: any) => q.biome === this.currentRoomId && q.completed));
            const isCurrentBiomeHealed = currentRestorationVal > 0 || isCurrentQuestCompleted;

            const hasHealedAnyBiome =
              Object.values(this.restorationData ?? stateRef.current.restoration ?? {}).some((val: any) => Number(val) > 0) ||
              Boolean(stateRef.current.quests?.some((q: any) => q.completed));

            const isHealed = this.currentRoomId === 'clearing'
              ? (isCurrentBiomeHealed || hasHealedAnyBiome)
              : isCurrentBiomeHealed;

            let printColor = 0x808080; // neutral gray until a biome is healed
            let printAlpha = 0.85;
            let strokeColor = 0x404040; // dark gray outline

            if (isHealed) {
              printColor = 0x241105; // rich dark loam boot print
              printAlpha = 0.85;
              strokeColor = 0x140702;

              if (this.currentRoomId === 'tundra') {
                printColor = 0x1d4ed8; // crisp snow blue indentation
                printAlpha = 0.8;
                strokeColor = 0x1e3a8a;
              } else if (this.currentRoomId === 'lake' || this.currentRoomId === 'reefs') {
                printColor = 0x0369a1; // wet splash water print
                printAlpha = 0.85;
                strokeColor = 0x075985;
              } else if (this.currentRoomId === 'desert') {
                printColor = 0x78350f; // deep sand tread
                printAlpha = 0.85;
                strokeColor = 0x451a03;
              } else if (this.currentRoomId === 'forest') {
                printColor = 0x1c1917; // rich woodland humus
                printAlpha = 0.85;
                strokeColor = 0x0c0a09;
              } else if (this.currentRoomId === 'grasslands') {
                printColor = 0x271908; // deep topsoil
                printAlpha = 0.85;
                strokeColor = 0x140b03;
              }
            }

            const foot = this.add.container(fx, fy);
            foot.setRotation(moveAngle);

            // Detailed boot print: Front sole + Back heel with subtle crisp edge
            const sole = this.add.ellipse(3, 0, 9, 6, printColor, printAlpha).setStrokeStyle(1, strokeColor, 0.4);
            const heel = this.add.ellipse(-3.5, 0, 5, 4.5, printColor, printAlpha * 0.95).setStrokeStyle(1, strokeColor, 0.4);

            foot.add([sole, heel]);
            this.footprintsContainer.add(foot);

            // Dynamic footstep ripples & splashes in water biomes
            if (this.currentRoomId === 'lake' || this.currentRoomId === 'reefs') {
              const waterRipple = this.add.ellipse(fx, fy, 14, 8, 0x38bdf8, 0);
              waterRipple.setStrokeStyle(1.5, 0x7dd3fc, 0.85);
              this.footprintsContainer.add(waterRipple);
              this.tweens.add({
                targets: waterRipple,
                scaleX: 2.8,
                scaleY: 2.2,
                alpha: 0,
                duration: 650,
                ease: 'Sine.easeOut',
                onComplete: () => waterRipple.destroy(),
              });

              for (let i = 0; i < 3; i++) {
                const splashDrop = this.add.circle(
                  fx + Phaser.Math.Between(-8, 8),
                  fy + Phaser.Math.Between(-4, 4),
                  Phaser.Math.Between(1.5, 2.5),
                  0xe0f2fe,
                  0.85
                );
                this.footprintsContainer.add(splashDrop);
                this.tweens.add({
                  targets: splashDrop,
                  y: splashDrop.y - Phaser.Math.Between(6, 14),
                  alpha: 0,
                  duration: 350,
                  ease: 'Quad.easeOut',
                  onComplete: () => splashDrop.destroy(),
                });
              }
            }

            // Footprint: fully visible for 0.5s, then smoothly fades out over 1.8s
            this.tweens.add({
              targets: foot,
              alpha: 0,
              delay: 500,
              duration: 1800,
              ease: 'Quad.easeOut',
              onComplete: () => {
                foot.destroy();
              },
            });
          }
        }

        const initialW = containerRef.current?.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 1400);
        const initialH = containerRef.current?.clientHeight || 750;
        const gameH = 750;
        const gameW = Math.max(1400, Math.round(gameH * (initialW / (initialH || 1))));

        const config: Phaser.Types.Core.GameConfig = {
          type: Phaser.AUTO,
          parent: containerRef.current,
          width: gameW,
          height: gameH,
          backgroundColor: '#1b4332',
          render: {
            antialias: true,
            antialiasGL: true,
            roundPixels: true,
          },
          physics: {
            default: 'arcade',
            arcade: { gravity: { x: 0, y: 0 }, debug: false },
          },
          scene: [GardenscapesWorldScene],
          scale: {
            mode: Phaser.Scale.FIT,
            autoCenter: Phaser.Scale.CENTER_BOTH,
          },
        };

        if (isMounted) {
          phaserGameRef.current = new Phaser.Game(config);
        }

        const handleResize = () => {
          if (!containerRef.current || !phaserGameRef.current) return;
          const newW = containerRef.current.clientWidth || window.innerWidth || 1400;
          const newH = containerRef.current.clientHeight || 750;
          const calculatedW = Math.max(1400, Math.round(750 * (newW / (newH || 1))));
          phaserGameRef.current.scale.resize(calculatedW, 750);
          const scene = phaserGameRef.current.scene.getScene('GardenscapesWorldScene') as GardenscapesWorldScene;
          if (scene && typeof scene.rebuildCurrentRoom === 'function') {
            scene.canvasW = calculatedW;
            scene.cameras.main.setBounds(0, 0, calculatedW, 750);
            scene.physics.world.setBounds(0, 0, calculatedW, 750);
            scene.rebuildCurrentRoom();
            if ((scene as any).player) {
              scene.cameras.main.centerOn((scene as any).player.x, (scene as any).player.y);
            }
          }
        };
        window.addEventListener('resize', handleResize);
      }
    }

    initPhaser();

    return () => {
      isMounted = false;
      if (phaserGameRef.current) {
        phaserGameRef.current.destroy(true);
        phaserGameRef.current = null;
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full flex-1 overflow-hidden select-none bg-[#1c1917] flex items-center justify-center font-pixel">
      {/* HTML5 Canvas Stretching Edge-to-Edge Horizontally across the entire screen without beige borders */}
      <div
        ref={containerRef}
        className="w-full h-full flex items-center justify-center overflow-hidden border-y-4 border-[#3e1a06] bg-[#1c1917] shadow-inner [&>canvas]:!w-full [&>canvas]:!h-full [&>canvas]:!object-cover [&>canvas]:![image-rendering:auto]"
        style={{ cursor: "url('/assets/sprout_cursor.svg') 2 4, auto" }}
      />

      {/* Return / Visit Navigation Buttons */}
      <div className="absolute top-3 left-3 z-30 animate-in fade-in flex items-center gap-2">
        {currentBiome === 'town' ? (
          <button
            onClick={() => { sounds.playClick(); setCurrentBiome('clearing'); }}
            className="pixel-btn flex items-center gap-2 px-3.5 py-2 text-[11px] font-bold shadow-md"
          >
            <ArrowLeft className="w-4 h-4 text-[#fde68a]" />
            <span>VISIT CENTRAL FARM 🚜</span>
          </button>
        ) : (
          <>
            <button
              onClick={() => { sounds.playClick(); setCurrentBiome('town'); }}
              className="pixel-btn flex items-center gap-2 px-3.5 py-2 text-[11px] font-bold shadow-md"
            >
              <ArrowLeft className="w-4 h-4 text-[#fde68a]" />
              <span>VISIT OAKVALE TOWN 🏘️</span>
            </button>
            {currentBiome !== 'clearing' && (
              <button
                onClick={() => { sounds.playClick(); setCurrentBiome('clearing'); }}
                className="pixel-btn flex items-center gap-2 px-3.5 py-2 text-[11px] font-bold shadow-md"
              >
                <span>RETURN TO FARM 🌾</span>
              </button>
            )}
          </>
        )}
      </div>

      {/* Retro Zoom Controls Overlay */}
      <div className="absolute bottom-4 right-4 z-30 flex items-center gap-1 pixel-panel p-1 shadow-lg bg-[#fef3c7]/95 border-2 border-[#5c2c16]">
        <button
          type="button"
          onClick={() => handleZoomChange(-0.2)}
          className="w-6 h-6 flex items-center justify-center font-bold text-xs bg-[#fde68a] hover:bg-[#fcd34d] active:scale-95 border border-[#b45309] text-[#78350f] transition-all"
          title="Zoom Out"
          aria-label="Zoom Out"
        >
          −
        </button>
        <button
          type="button"
          onClick={handleResetZoom}
          className="px-1.5 h-6 flex items-center justify-center font-bold text-[9px] bg-[#fffbeb] hover:bg-[#fef3c7] border border-[#ca8a04] text-[#854d0e] transition-all"
          title="Reset to default zoomed-in view (160%)"
        >
          {Math.round(zoomLevel * 100)}%
        </button>
        <button
          type="button"
          onClick={() => handleZoomChange(0.2)}
          className="w-6 h-6 flex items-center justify-center font-bold text-xs bg-[#fde68a] hover:bg-[#fcd34d] active:scale-95 border border-[#b45309] text-[#78350f] transition-all"
          title="Zoom In"
          aria-label="Zoom In"
        >
          +
        </button>
      </div>

      {/* Proximity Interaction Prompt (Retro Pixel Art Dialog Plaque — excluded for town buildings) */}
      {activeNearbyHotspot && activeNearbyHotspot.type !== 'town_building' && activeNearbyHotspot.id !== 'town_gate_farm' && activeNearbyHotspot.id !== 'marlin_reef' && activeNearbyHotspot.id !== 'nemo_lost_lake' && (
        <div
          className="absolute z-30 animate-bounce"
          style={hotspotScreenPos ? {
            // Anchor popup centered above the portal sprite.
            // Clamp so the panel (≈220px wide, ≈70px tall) stays fully on-screen.
            left: `clamp(8px, calc(${hotspotScreenPos.x}px - 110px), calc(100% - 228px))`,
            top: `clamp(8px, calc(${hotspotScreenPos.y}px - 95px), calc(100% - 80px))`,
          } : {
            // Fallback until screen pos is computed
            bottom: '24px',
            left: '50%',
            transform: 'translateX(-50%)',
          }}
        >
          <button
            onClick={() => {
              sounds.playClick();
              if (activeNearbyHotspot.type === 'town_building' && activeNearbyHotspot.buildingId) {
                openTownBuilding(activeNearbyHotspot.buildingId);
              } else if (activeNearbyHotspot.type === 'farmer_intro') {
                openFarmerIntroModal();
              } else if (activeNearbyHotspot.type === 'farmer_consult') {
                openFarmerConsultModal();
              } else if (activeNearbyHotspot.type === 'animal' && activeNearbyHotspot.animalId) {
                openDialogue(activeNearbyHotspot.animalId);
              } else if (activeNearbyHotspot.type === 'gate' && activeNearbyHotspot.targetBiome) {
                setCurrentBiome(activeNearbyHotspot.targetBiome);
              } else if (activeNearbyHotspot.type === 'crop' && activeNearbyHotspot.targetBiome && activeNearbyHotspot.targetBiome !== 'clearing' && activeNearbyHotspot.targetBiome !== 'town') {
                const b = activeNearbyHotspot.targetBiome as FarmCropBiome;
                const plot = cropPlots[b];
                const isPlanted = Boolean(plot?.planted);
                const isRestored = (restoration[b] || 0) >= 80;
                const isBaby = plot?.status === 'growing';
                if (!isPlanted) {
                  if (ownedSeeds[b]) {
                    plantCropSeed(b);
                  } else {
                    setNotification('🕳️ Empty plot! Buy seeds at Oakvale Farm Supply, or ask the retired Farmer by the town pool.');
                    setTimeout(() => setNotification(null), 4000);
                  }
                } else if (isRestored && !isBaby) {
                  harvestCrop(b);
                } else if (isBaby) {
                  setNotification('🌱 Baby sprouts are growing! Tap the Eco-Windmill to speed them up, or ask the Farmer in town.');
                  setTimeout(() => setNotification(null), 4000);
                } else {
                  setNotification('🥀 This crop won\'t grow! Click the retired Farmer at the Oakvale Town pool to ask about it.');
                  setTimeout(() => setNotification(null), 4000);
                }
              } else if (activeNearbyHotspot.type === 'quest' && activeNearbyHotspot.questAction) {
                openQuestModal(activeNearbyHotspot.questAction);
              }
            }}
            className="pixel-panel px-5 py-2.5 flex items-center gap-3 transition-transform active:scale-95 shadow-2xl cursor-pointer bg-[#fffbeb] border-2 border-[#5c2c16]"
          >
            {activeNearbyHotspot.animalId ? (
              <img
                src={`/assets/sprites/${activeNearbyHotspot.animalId}${(restoration[currentBiome] || 0) >= 80 ? '' : '_sad'}.png`}
                alt={activeNearbyHotspot.name}
                className="w-9 h-9 object-cover border-2 border-[#5c2c16] rounded-sm bg-[#fef3c7]"
              />
            ) : activeNearbyHotspot.iconSprite ? (
              <img
                src={`/assets/sprites/${activeNearbyHotspot.iconSprite}.png`}
                alt={activeNearbyHotspot.name}
                className="w-9 h-9 object-contain p-0.5 border-2 border-[#5c2c16] rounded-sm bg-[#fef3c7]"
              />
            ) : null}
            <div className="text-left">
              <div className="text-[11.5px] sm:text-[13px] font-bold text-[#b45309] uppercase tracking-wide">
                {activeNearbyHotspot.name}
              </div>
              <div className="text-[9.5px] sm:text-[11px] text-[#5c2c16] font-medium">
                {activeNearbyHotspot.type === 'animal' && 'TAP TO CHAT WITH ANIMAL'}
                {activeNearbyHotspot.type === 'crop' && 'TAP TO HARVEST OR CHECK CROP'}
                {activeNearbyHotspot.type === 'farmer_intro' && 'TAP TO TALK TO FARMER'}
                {activeNearbyHotspot.type === 'farmer_consult' && 'TAP TO ASK ABOUT CROPS'}
                {activeNearbyHotspot.type === 'gate' && 'TAP TO TRAVEL'}
                {activeNearbyHotspot.type === 'quest' && 'TAP TO START ACTION PLAN'}
              </div>
            </div>
          </button>
        </div>
      )}
    </div>
  );
}
