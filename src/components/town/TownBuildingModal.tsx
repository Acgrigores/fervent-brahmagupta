'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  useGameState,
  CROP_SELL_PRICES,
  COFFEE_BEAN_PRICE,
  COFFEE_CUP_PRICE,
  CROP_SEED_CATALOG,
  CROP_UPGRADE_CATALOG,
} from '@/context/GameStateContext';
import { FARM_CROPS } from '@/data/animals';
import {
  SHOP_DIALOGUES,
  ShopBuildingId,
  formatDialogue,
} from '@/data/dialogues';
import GrandmaDialogueOverlay from '@/components/town/GrandmaDialogueOverlay';
import { sounds } from '@/utils/soundEffects';
import {
  WalkableRect,
  isPointOnWalkablePath,
  getClosestPointOnWalkablePath,
  findPath,
} from '@/game/scene/pathfinding';
import {
  ArrowLeft,
  X,
  MessageCircle,
  DoorOpen,
  Info,
} from 'lucide-react';

interface RectBox {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

interface CounterFixture {
  id: string;
  label: string;
  box: RectBox;
  items: { src: string; alt: string; active: boolean }[];
}

interface ShopThemeConfig {
  name: string;
  wallBg: string;
  wallAccent: string;
  wainscotBg: string;
  floorBg: string;
  floorTileBorder: string;
  floorImage: string;
  counterBg: string;
  counterTop: string;
  counterBorder: string;
  pillBg: string;
  personSprite: string;
  stockCount: number;
  unitLabel: string;
  emblemSrc: string;
  fixtures: CounterFixture[];
}

// Walkable floor regions in shop percentage coordinates (0-100)
const SHOP_WALKABLE_POLYS: WalkableRect[] = [
  // Main interior customer floor (clears left/right 3.5% walls and top 24% wall)
  { x: 6.8, y: 29.5, width: 86.4, height: 59.0 },
  // Center front exit doorway threshold
  { x: 45.0, y: 86.0, width: 10.0, height: 8.5 },
];

// Build padded solid collision rectangles for counters, display tables, and the employee area behind the counter
function getShopObstacles(fixtures: CounterFixture[]): WalkableRect[] {
  const padX = 3.5;
  const padTop = 1.5;
  const padBottom = 3.8;

  return fixtures.map((f) => {
    if (f.id === 'main_counter') {
      // Extend main service counter collision up to the back wall so the player cannot walk behind it or into the shopkeeper
      const x = f.box.x1 - padX;
      const y = 24;
      return {
        x,
        y,
        width: f.box.x2 - f.box.x1 + padX * 2,
        height: f.box.y2 + padBottom - y,
      };
    }

    return {
      x: f.box.x1 - padX,
      y: f.box.y1 - padTop,
      width: f.box.x2 - f.box.x1 + padX * 2,
      height: f.box.y2 - f.box.y1 + padTop + padBottom,
    };
  });
}

export default function TownBuildingModal() {
  const {
    activeTownBuilding,
    closeTownBuilding,
    townMoney,
    cropInventory,
    townFoodSupply,
    sellWheatToBakery,
    sellCoffeeToCafe,
    sellProduceToGrocer,
    sellToDiner,
    sellSunflowersToFlorist,
    cropPlots,
    ownedSeeds,
    ownedUpgrades,
    canCropGrow,
    buyCropSeed,
    buyCropUpgrade,
    farmSupplyTab,
    setFarmSupplyTab,
    farmSupplyOpenDirect,
    setFarmSupplyOpenDirect,
    testHarvestCrop,
    isGrandmaBarnabyMode,
    completeGrandmaIntro,
    grandmaDialogStep,
    setGrandmaDialogStep,
    grandmaCookieGiven,
    takeGrandmaCookie,
    drinkCoffee,
    speedBoostUntil,
    isBlockingNonShopPopupOpen,
    customCharacterDataUrl,
    customCharacterBlinkDataUrl,
  } = useGameState();

  const [isPlayerBlinking, setIsPlayerBlinking] = useState(false);

  useEffect(() => {
    if (!activeTownBuilding || !customCharacterBlinkDataUrl) return;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    const intervalId = setInterval(() => {
      setIsPlayerBlinking(true);
      timeoutId = setTimeout(() => setIsPlayerBlinking(false), 130);
    }, 2800);
    return () => {
      clearInterval(intervalId);
      if (timeoutId) clearTimeout(timeoutId);
      setIsPlayerBlinking(false);
    };
  }, [activeTownBuilding, customCharacterBlinkDataUrl]);

  const [activeSpeaker, setActiveSpeaker] = useState<'shopkeeper' | null>(null);
  const [farmSupplyView, setFarmSupplyView] = useState<'dialogue' | 'shop'>('dialogue');
  const [hankDialogStep, setHankDialogStep] = useState(0);
  const [hasCompletedHankDialogue, setHasCompletedHankDialogue] = useState(false);
  const [selectedSeedId, setSelectedSeedId] = useState<string | null>(null);
  const [selectedUpgradeId, setSelectedUpgradeId] = useState<string | null>(null);
  const [grandmaScreenPos, setGrandmaScreenPos] = useState<{ x: number; y: number }>({
    x: 980,
    y: 250,
  });

  // Walkable player state inside shop (percentage coordinates 0-100)
  const [farmerPos, setFarmerPos] = useState<{ x: number; y: number; flip: boolean }>({
    x: 50,
    y: 78,
    flip: false,
  });
  const farmerPosRef = useRef(farmerPos);
  farmerPosRef.current = farmerPos;

  const shopWaypointsRef = useRef<{ x: number; y: number }[]>([]);
  const keysPressedRef = useRef<Set<string>>(new Set());
  const openedAtRef = useRef<number>(0);
  const lastStepSoundRef = useRef<number>(0);
  const speedBoostUntilRef = useRef<number | null>(speedBoostUntil);
  speedBoostUntilRef.current = speedBoostUntil;
  const farmSupplyOpenDirectRef = useRef<boolean>(farmSupplyOpenDirect);
  farmSupplyOpenDirectRef.current = farmSupplyOpenDirect;

  const isShop = Boolean(activeTownBuilding && activeTownBuilding !== 'grandma');
  const shopId = (isShop ? activeTownBuilding : 'bakery') as ShopBuildingId;

  // All shopkeeper overlays either display the interactive store catalog (farm_supply)
  // or render action/sell/buy buttons beneath the speech bubble.
  const hasShopkeeperActionButtons = (() => {
    if (!isShop) return false;
    switch (shopId) {
      case 'farm_supply':
      case 'coffee_shop':
        return true;
      case 'bakery':
        return cropInventory.wheat >= 1 || cropInventory.wheat === 0;
      case 'grocer':
        return (
          cropInventory.corn >= 1 ||
          cropInventory.apple >= 1 ||
          cropInventory.rice >= 1 ||
          cropInventory.sunflower >= 1 ||
          (cropInventory.corn === 0 &&
            cropInventory.apple === 0 &&
            cropInventory.rice === 0 &&
            cropInventory.sunflower === 0)
        );
      case 'diner':
        return (
          cropInventory.wheat >= 1 ||
          cropInventory.corn >= 1 ||
          cropInventory.apple >= 1 ||
          cropInventory.rice >= 1 ||
          cropInventory.sunflower >= 1 ||
          (cropInventory.corn === 0 &&
            cropInventory.apple === 0 &&
            cropInventory.rice === 0 &&
            cropInventory.sunflower === 0 &&
            cropInventory.wheat === 0)
        );
      case 'florist':
        return cropInventory.sunflower >= 1 || cropInventory.sunflower === 0;
    }
  })();

  const isShopPopupOpen =
    isBlockingNonShopPopupOpen || (activeSpeaker !== null && hasShopkeeperActionButtons);
  const isShopPopupOpenRef = useRef<boolean>(isShopPopupOpen);
  isShopPopupOpenRef.current = isShopPopupOpen;

  useEffect(() => {
    if (isShopPopupOpen) {
      shopWaypointsRef.current = [];
      keysPressedRef.current.clear();
    }
  }, [isShopPopupOpen]);

  // Listen to Grandma's in-world viewport coordinates so she stays where she is
  useEffect(() => {
    const onGrandmaPos = (e: Event) => {
      const detail = (e as CustomEvent<{ x: number; y: number }>).detail;
      if (detail) {
        setGrandmaScreenPos(detail);
      }
    };
    window.addEventListener('grandma-screen-pos', onGrandmaPos);
    return () => window.removeEventListener('grandma-screen-pos', onGrandmaPos);
  }, []);

  useEffect(() => {
    if (activeTownBuilding === 'grandma') {
      setActiveSpeaker('shopkeeper');
      window.dispatchEvent(new CustomEvent('request-npc-screen-pos'));
    } else if (activeTownBuilding) {
      openedAtRef.current = Date.now();
      const startPos = { x: 50, y: 78, flip: false };
      setFarmerPos(startPos);
      farmerPosRef.current = startPos;
      shopWaypointsRef.current = [];
      keysPressedRef.current.clear();
      if (activeTownBuilding === 'farm_supply') {
        setHankDialogStep(0);
        setSelectedSeedId(null);
        setSelectedUpgradeId(null);
        if (farmSupplyOpenDirectRef.current) {
          setHasCompletedHankDialogue(true);
          setFarmSupplyView('shop');
          setActiveSpeaker('shopkeeper');
          setFarmSupplyOpenDirect(false);
        } else {
          setHasCompletedHankDialogue(false);
          setFarmSupplyView('dialogue');
          setActiveSpeaker(null);
        }
      } else {
        setActiveSpeaker(null);
      }
    }
  }, [activeTownBuilding, setFarmSupplyOpenDirect]);

  useEffect(() => {
    if (activeTownBuilding === 'farm_supply' && farmSupplyOpenDirect) {
      setHasCompletedHankDialogue(true);
      setSelectedSeedId(null);
      setSelectedUpgradeId(null);
      setFarmSupplyView('shop');
      setActiveSpeaker('shopkeeper');
      setFarmSupplyOpenDirect(false);
    }
  }, [activeTownBuilding, farmSupplyOpenDirect, setFarmSupplyOpenDirect]);

  // Build shop theme & fixtures (memoized per render from live inventory/supply)
  const buildShopTheme = useCallback(
    (id: ShopBuildingId): ShopThemeConfig => {
      switch (id) {
        case 'bakery': {
          const count = townFoodSupply.breadBaked;
          return {
            name: "PIERRE'S ARTISAN BAKERY",
            wallBg: '#fef3c7',
            wallAccent: '#fde68a',
            wainscotBg: '#92400e',
            floorBg: '#b45309',
            floorTileBorder: '#78350f',
            floorImage: '/assets/interiors/floor_wood.jpg',
            counterBg: '#78350f',
            counterTop: '#fcd34d',
            counterBorder: '#451a03',
            pillBg: '#9a3412',
            personSprite: '/assets/sprites/person_baker.png',
            stockCount: count,
            unitLabel: 'Loaves Baked',
            emblemSrc: '/assets/crops/produce_bread.png',
            fixtures: [
              {
                id: 'main_counter',
                label: 'Bakery Counter',
                box: { x1: 31, y1: 34, x2: 69, y2: 44 },
                items: Array.from({ length: 5 }).map((_, i) => ({
                  src: '/assets/crops/produce_bread.png',
                  alt: 'Fresh Bread',
                  active: i < count,
                })),
              },
              {
                id: 'left_table',
                label: 'Pastry Display',
                box: { x1: 12, y1: 52, x2: 27, y2: 66 },
                items: [
                  { src: '/assets/crops/produce_bread.png', alt: 'Artisan Loaf', active: count > 0 },
                  { src: '/assets/crops/produce_wheat.png', alt: 'Prairie Wheat', active: count > 0 || cropInventory.wheat > 0 },
                ],
              },
              {
                id: 'right_table',
                label: 'Warm Rack',
                box: { x1: 73, y1: 52, x2: 88, y2: 66 },
                items: [
                  { src: '/assets/crops/produce_bread.png', alt: 'Baguette', active: count > 1 },
                  { src: '/assets/crops/produce_bread.png', alt: 'Brioche', active: count > 2 },
                ],
              },
            ],
          };
        }
        case 'coffee_shop': {
          const count = townFoodSupply.coffeeBrewed;
          return {
            name: 'CANOPY ROASTERS COFFEE SHOP',
            wallBg: '#7c2d12',
            wallAccent: '#9a3412',
            wainscotBg: '#451a03',
            floorBg: '#573620',
            floorTileBorder: '#3b200d',
            floorImage: '/assets/interiors/floor_wood.jpg',
            counterBg: '#292524',
            counterTop: '#d6d3d1',
            counterBorder: '#1c1917',
            pillBg: '#451a03',
            personSprite: '/assets/sprites/person_barista.png',
            stockCount: count,
            unitLabel: 'Cups Brewed',
            emblemSrc: '/assets/crops/produce_coffee_cup.png',
            fixtures: [
              {
                id: 'main_counter',
                label: 'Espresso Bar',
                box: { x1: 31, y1: 34, x2: 69, y2: 44 },
                items: Array.from({ length: 5 }).map((_, i) => ({
                  src: i % 2 === 0 ? '/assets/crops/produce_coffee_cup.png' : '/assets/crops/produce_coffee.png',
                  alt: 'Canopy Coffee',
                  active: i < count,
                })),
              },
              {
                id: 'left_table',
                label: 'Bean Tasting Table',
                box: { x1: 12, y1: 52, x2: 27, y2: 66 },
                items: [
                  { src: '/assets/crops/produce_coffee.png', alt: 'Roasted Beans', active: count > 0 || cropInventory.coffee_beans > 0 },
                  { src: '/assets/crops/produce_coffee_cup.png', alt: 'Latte', active: count > 0 },
                ],
              },
              {
                id: 'right_table',
                label: 'Cafe Lounge Table',
                box: { x1: 73, y1: 52, x2: 88, y2: 66 },
                items: [
                  { src: '/assets/crops/produce_coffee_cup.png', alt: 'Espresso', active: count > 1 },
                  { src: '/assets/crops/produce_coffee_cup.png', alt: 'Pour Over', active: count > 2 },
                ],
              },
            ],
          };
        }
        case 'grocer': {
          const count = townFoodSupply.groceriesStocked;
          return {
            name: 'HONEYBROOK GREEN GROCER',
            wallBg: '#dcfce7',
            wallAccent: '#bbf7d0',
            wainscotBg: '#166534',
            floorBg: '#a16207',
            floorTileBorder: '#713f12',
            floorImage: '/assets/interiors/floor_wood.jpg',
            counterBg: '#14532d',
            counterTop: '#86efac',
            counterBorder: '#052e16',
            pillBg: '#15803d',
            personSprite: '/assets/sprites/person_grocer.png',
            stockCount: count,
            unitLabel: 'Crates Stocked',
            emblemSrc: '/assets/crops/produce_corn.png',
            fixtures: [
              {
                id: 'main_counter',
                label: 'Checkout Counter',
                box: { x1: 31, y1: 34, x2: 69, y2: 44 },
                items: [
                  { src: '/assets/crops/produce_corn.png', alt: 'Sweet Corn', active: count > 0 },
                  { src: '/assets/crops/produce_apple.png', alt: 'Oasis Apple', active: count > 0 },
                  { src: '/assets/crops/produce_tundra_flower.png', alt: 'Flowers', active: count > 1 },
                  { src: '/assets/crops/produce_apple.png', alt: 'Fresh Apple', active: count > 1 },
                ],
              },
              {
                id: 'left_table',
                label: 'Corn & Apple Bin',
                box: { x1: 12, y1: 52, x2: 27, y2: 66 },
                items: [
                  { src: '/assets/crops/produce_corn.png', alt: 'Corn', active: count > 0 || cropInventory.corn > 0 },
                  { src: '/assets/crops/produce_apple.png', alt: 'Apples', active: count > 0 || cropInventory.apple > 0 },
                ],
              },
              {
                id: 'right_table',
                label: 'Flower & Apple Crate',
                box: { x1: 73, y1: 52, x2: 88, y2: 66 },
                items: [
                  { src: '/assets/crops/produce_tundra_flower.png', alt: 'Flowers', active: count > 0 || cropInventory.sunflower > 0 },
                  { src: '/assets/crops/produce_apple.png', alt: 'Oasis Apples', active: count > 1 },
                ],
              },
            ],
          };
        }
        case 'diner': {
          const count = townFoodSupply.mealsServed;
          return {
            name: "ROSIE'S SUNSHINE DINER",
            wallBg: '#cffafe',
            wallAccent: '#a5f3fc',
            wainscotBg: '#0e7490',
            floorBg: '#334155',
            floorTileBorder: '#1e293b',
            floorImage: '/assets/interiors/floor_wood.jpg',
            counterBg: '#dc2626',
            counterTop: '#f8fafc',
            counterBorder: '#7f1d1d',
            pillBg: '#dc2626',
            personSprite: '/assets/sprites/person_diner.png',
            stockCount: count,
            unitLabel: 'Meals Served',
            emblemSrc: '/assets/crops/produce_apple.png',
            fixtures: [
              {
                id: 'main_counter',
                label: 'Diner Service Counter',
                box: { x1: 31, y1: 34, x2: 69, y2: 44 },
                items: [
                  { src: '/assets/crops/produce_corn.png', alt: 'Corn Chowder', active: count > 0 },
                  { src: '/assets/crops/produce_apple.png', alt: 'Apple Tart', active: count > 0 },
                  { src: '/assets/crops/produce_wheat.png', alt: 'Flapjacks', active: count > 1 },
                  { src: '/assets/crops/produce_tundra_flower.png', alt: 'Flower Special', active: count > 2 },
                ],
              },
              {
                id: 'left_table',
                label: 'Booth Table #1',
                box: { x1: 12, y1: 52, x2: 27, y2: 66 },
                items: [
                  { src: '/assets/crops/produce_corn.png', alt: 'Corn Dish', active: count > 0 },
                  { src: '/assets/crops/produce_apple.png', alt: 'Apple Dish', active: count > 1 },
                ],
              },
              {
                id: 'right_table',
                label: 'Booth Table #2',
                box: { x1: 73, y1: 52, x2: 88, y2: 66 },
                items: [
                  { src: '/assets/crops/produce_wheat.png', alt: 'Wheat Dish', active: count > 0 },
                  { src: '/assets/crops/produce_coffee_cup.png', alt: 'Diner Coffee', active: count > 1 },
                ],
              },
            ],
          };
        }
        case 'florist': {
          const count = townFoodSupply.flowersSold || 0;
          return {
            name: "FLORA'S SUNNY CONSERVATORY & FLORIST",
            wallBg: '#ccfbf1',
            wallAccent: '#99f6e4',
            wainscotBg: '#0f766e',
            floorBg: '#854d0e',
            floorTileBorder: '#713f12',
            floorImage: '/assets/interiors/floor_wood.jpg',
            counterBg: '#0f766e',
            counterTop: '#fef08a',
            counterBorder: '#134e4a',
            pillBg: '#0f766e',
            personSprite: '/assets/sprites/person_florist.png',
            stockCount: count,
            unitLabel: 'Bouquets Arranged',
            emblemSrc: '/assets/crops/produce_tundra_flower.png',
            fixtures: [
              {
                id: 'main_counter',
                label: 'Floral Wrapping Counter',
                box: { x1: 31, y1: 34, x2: 69, y2: 44 },
                items: Array.from({ length: 5 }).map((_, i) => ({
                  src: '/assets/crops/produce_tundra_flower.png',
                  alt: 'Sunflower Bouquet',
                  active: i < count,
                })),
              },
              {
                id: 'left_table',
                label: 'Sunlit Flower Stand',
                box: { x1: 12, y1: 52, x2: 27, y2: 66 },
                items: [
                  { src: '/assets/crops/produce_tundra_flower.png', alt: 'Giant Sunflower', active: count > 0 || cropInventory.sunflower > 0 },
                  { src: '/assets/crops/produce_tundra_flower.png', alt: 'Vase Display', active: count > 1 },
                ],
              },
              {
                id: 'right_table',
                label: 'Conservatory Bench',
                box: { x1: 73, y1: 52, x2: 88, y2: 66 },
                items: [
                  { src: '/assets/crops/produce_tundra_flower.png', alt: 'Bouquet', active: count > 0 },
                  { src: '/assets/crops/produce_tundra_flower.png', alt: 'Bouquet', active: count > 2 },
                ],
              },
            ],
          };
        }
        case 'farm_supply':
        default: {
          const unlockedCount = CROP_SEED_CATALOG.filter(
            (s) => ownedSeeds[s.biome] || cropPlots[s.biome]?.planted
          ).length;
          const upgradesBought = CROP_UPGRADE_CATALOG.filter((u) => ownedUpgrades[u.biome]).length;
          return {
            name: 'HONEYBROOK FARM SUPPLY, SEEDS & BAYER UPGRADES',
            wallBg: '#ffedd5',
            wallAccent: '#fed7aa',
            wainscotBg: '#7c2d12',
            floorBg: '#9a3412',
            floorTileBorder: '#5c2c16',
            floorImage: '/assets/interiors/floor_wood.jpg',
            counterBg: '#78350f',
            counterTop: '#fde68a',
            counterBorder: '#2e1005',
            pillBg: '#b45309',
            personSprite: '/assets/sprites/person_supply.png',
            stockCount: unlockedCount + upgradesBought,
            unitLabel: 'Seeds & Upgrades',
            emblemSrc: '/assets/crops/produce_wheat.png',
            fixtures: [
              {
                id: 'main_counter',
                label: '',
                box: { x1: 35, y1: 34, x2: 65, y2: 45 },
                items: [],
              },
              {
                id: 'crate_wheat',
                label: 'Prairie Wheat',
                box: { x1: 8, y1: 33, x2: 26, y2: 47 },
                items: [
                  { src: '/assets/crops/produce_wheat.png', alt: 'Prairie Wheat', active: true },
                ],
              },
              {
                id: 'crate_corn',
                label: 'Sweet Corn',
                box: { x1: 8, y1: 51, x2: 26, y2: 65 },
                items: [
                  { src: '/assets/crops/produce_corn.png', alt: 'Sweet Corn', active: true },
                ],
              },
              {
                id: 'crate_apple',
                label: 'Oasis Apples',
                box: { x1: 8, y1: 69, x2: 26, y2: 83 },
                items: [
                  { src: '/assets/crops/produce_apple.png', alt: 'Oasis Apples', active: true },
                ],
              },
              {
                id: 'crate_coffee',
                label: 'Coffee Beans',
                box: { x1: 74, y1: 33, x2: 92, y2: 47 },
                items: [
                  { src: '/assets/crops/produce_coffee.png', alt: 'Coffee Beans', active: true },
                ],
              },
              {
                id: 'crate_rice',
                label: 'Tidal Rice',
                box: { x1: 74, y1: 51, x2: 92, y2: 65 },
                items: [
                  { src: '/assets/crops/produce_rice.png', alt: 'Tidal Rice', active: true },
                ],
              },
              {
                id: 'crate_tundra',
                label: 'Tundra Flowers',
                box: { x1: 74, y1: 69, x2: 92, y2: 83 },
                items: [
                  { src: '/assets/crops/produce_tundra_flower.png', alt: 'Tundra Flowers', active: true },
                ],
              },
            ],
          };
        }
      }
    },
    [townFoodSupply, cropInventory, ownedSeeds, ownedUpgrades, cropPlots]
  );

  const theme = buildShopTheme(shopId);

  // Keyboard (WASD / Arrow Keys) & obstacle-avoiding click-to-walk movement loop inside the shop
  useEffect(() => {
    if (!isShop) return;

    const obstacles = getShopObstacles(theme.fixtures);
    const isWalkable = (px: number, py: number) =>
      isPointOnWalkablePath(SHOP_WALKABLE_POLYS, px, py, 0, obstacles, 0);

    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = (document.activeElement?.tagName || '').toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select') {
        return;
      }

      const k = e.key.toLowerCase();
      if (k === 'escape') {
        if (activeSpeaker !== null) {
          setActiveSpeaker(null);
        } else if (!isShopPopupOpenRef.current) {
          closeTownBuilding();
        }
        return;
      }

      if (isShopPopupOpenRef.current) return;

      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        e.preventDefault();
        keysPressedRef.current.add(k);
        shopWaypointsRef.current = [];
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressedRef.current.delete(e.key.toLowerCase());
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    let animId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.12, (now - lastTime) / 1000);
      lastTime = now;

      if (isShopPopupOpenRef.current) {
        shopWaypointsRef.current = [];
        keysPressedRef.current.clear();
        animId = requestAnimationFrame(tick);
        return;
      }

      const keys = keysPressedRef.current;
      let vx = 0;
      let vy = 0;
      if (keys.has('a') || keys.has('arrowleft')) vx -= 1;
      if (keys.has('d') || keys.has('arrowright')) vx += 1;
      if (keys.has('w') || keys.has('arrowup')) vy -= 1;
      if (keys.has('s') || keys.has('arrowdown')) vy += 1;

      const cur = farmerPosRef.current;
      let finalX = cur.x;
      let finalY = cur.y;
      let flip = cur.flip;
      let attemptedMove = false;

      // Actual speed boost multiplier is 1.5x (UI displays 2x speed)
      const isCoffeeBoosted = Boolean(
        speedBoostUntilRef.current && Date.now() < speedBoostUntilRef.current
      );
      const speed = isCoffeeBoosted ? 28 * 1.5 : 28; // % per second

      if (vx !== 0 || vy !== 0) {
        attemptedMove = true;
        if (vx < 0) flip = true;
        if (vx > 0) flip = false;

        const len = Math.hypot(vx, vy);
        const nvx = vx / len;
        const nvy = vy / len;
        const totalDist = speed * dt;
        const subSteps = Math.max(1, Math.ceil(totalDist / 0.45));
        const stepDist = totalDist / subSteps;

        for (let i = 0; i < subSteps; i++) {
          const candX = finalX + nvx * stepDist;
          const candY = finalY + nvy * stepDist;

          if (isWalkable(candX, candY)) {
            finalX = candX;
            finalY = candY;
          } else {
            if (nvx !== 0 && isWalkable(candX, finalY)) {
              finalX = candX;
            }
            if (nvy !== 0 && isWalkable(finalX, candY)) {
              finalY = candY;
            }
          }
        }
      } else if (shopWaypointsRef.current.length > 0) {
        attemptedMove = true;
        let remainingStep = speed * dt;

        while (remainingStep > 0 && shopWaypointsRef.current.length > 0) {
          const target = shopWaypointsRef.current[0];
          const dx = target.x - finalX;
          const dy = target.y - finalY;
          const dist = Math.hypot(dx, dy);

          if (dx < -0.05) flip = true;
          else if (dx > 0.05) flip = false;

          if (dist <= remainingStep) {
            if (isWalkable(target.x, target.y)) {
              finalX = target.x;
              finalY = target.y;
            }
            remainingStep -= dist;
            shopWaypointsRef.current.shift();
          } else {
            const nx = finalX + (dx / dist) * remainingStep;
            const ny = finalY + (dy / dist) * remainingStep;
            if (isWalkable(nx, ny)) {
              finalX = nx;
              finalY = ny;
            } else {
              // Stop cleanly instead of bumping or grinding against an obstacle
              shopWaypointsRef.current = [];
            }
            remainingStep = 0;
          }
        }
      }

      if (attemptedMove) {
        const actuallyMoved = Math.hypot(finalX - cur.x, finalY - cur.y) > 0.001;
        if (actuallyMoved || flip !== cur.flip) {
          const updated = { x: finalX, y: finalY, flip };
          farmerPosRef.current = updated;
          setFarmerPos(updated);

          if (actuallyMoved && now - lastStepSoundRef.current > (isCoffeeBoosted ? 190 : 260)) {
            lastStepSoundRef.current = now;
            sounds.playStep('town');
          }

          if (
            actuallyMoved &&
            activeSpeaker !== null &&
            !isShopPopupOpenRef.current &&
            Math.hypot(finalX - 50, finalY - 48) > 22
          ) {
            setActiveSpeaker(null);
          }
        }

        // Auto-exit when walking into the front exit door
        if (
          Date.now() - openedAtRef.current > 500 &&
          finalX >= 45 &&
          finalX <= 55 &&
          finalY >= 90.5
        ) {
          sounds.playClick();
          closeTownBuilding();
          return;
        }
      }

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [isShop, closeTownBuilding, theme.fixtures, activeSpeaker]);

  if (!activeTownBuilding) return null;

  // ============================================================================
  // 1. GRANDMA EVELYN: STAYS RIGHT WHERE SHE IS IN HONEYBROOK TOWN
  // ============================================================================
  if (activeTownBuilding === 'grandma') {
    return (
      <GrandmaDialogueOverlay
        isBarnabyMode={isGrandmaBarnabyMode}
        grandmaDialogStep={grandmaDialogStep}
        onNextStep={(totalLines) => {
          if (grandmaDialogStep >= totalLines - 1) {
            closeTownBuilding();
          } else {
            const nextStep = Math.min(grandmaDialogStep + 1, totalLines - 1);
            setGrandmaDialogStep(nextStep);
            if (!isGrandmaBarnabyMode && nextStep >= totalLines - 1) {
              completeGrandmaIntro();
            }
          }
        }}
        grandmaScreenPos={grandmaScreenPos}
        cookieGiven={grandmaCookieGiven}
        onTakeCookie={takeGrandmaCookie}
        onClose={closeTownBuilding}
      />
    );
  }

  // ============================================================================
  // 2. NAVIGABLE SHOP INTERIORS WITH FLOOR, EDGE WALLS, COUNTERS & EXIT DOOR
  // ============================================================================
  const dialogueEntry = SHOP_DIALOGUES[shopId];
  const isEmpty = shopId !== 'farm_supply' && theme.stockCount === 0;

  const shopkeeperText = formatDialogue(
    isEmpty ? dialogueEntry.shopkeeperEmpty : dialogueEntry.shopkeeperStocked,
    { count: theme.stockCount, cash: townMoney }
  );

  // Click-to-walk on the floor (blocked while any pop-up is open; routes around counters & tables)
  const handleFloorClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isShopPopupOpenRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * 100;
    const clickY = ((e.clientY - rect.top) / rect.height) * 100;

    const obstacles = getShopObstacles(theme.fixtures);
    const cur = farmerPosRef.current;
    const startPt = isPointOnWalkablePath(SHOP_WALKABLE_POLYS, cur.x, cur.y, 0, obstacles, 0)
      ? { x: cur.x, y: cur.y }
      : getClosestPointOnWalkablePath(SHOP_WALKABLE_POLYS, cur.x, cur.y, obstacles, 0.4, 0.3);
    const destPt = getClosestPointOnWalkablePath(
      SHOP_WALKABLE_POLYS,
      clickX,
      clickY,
      obstacles,
      0.4,
      0.3
    );

    const waypoints = findPath(
      SHOP_WALKABLE_POLYS,
      100,
      100,
      1.0,
      startPt.x,
      startPt.y,
      destPt.x,
      destPt.y,
      obstacles,
      0.1
    );

    shopWaypointsRef.current = waypoints;
  };

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className="fixed top-[48px] inset-x-0 bottom-0 portrait:absolute portrait:inset-0 portrait:top-0 z-30 bg-[#140702] flex flex-col select-none font-pixel overflow-hidden animate-in fade-in duration-150"
    >
      {/* Top Interior Room Header Bar */}
      <div className="bg-[#2e1005] border-b-4 border-[#140702] px-4 py-2 portrait:px-2.5 portrait:py-1.5 flex portrait:flex-wrap items-center justify-between portrait:gap-1.5 text-[#fffbeb] z-[130]">
        <div className="flex items-center gap-3 portrait:gap-2 portrait:min-w-0 portrait:flex-1">
          <button
            onClick={() => {
              sounds.playClick();
              closeTownBuilding();
            }}
            className="pixel-btn flex items-center gap-1.5 px-3 py-1.5 portrait:px-2 portrait:py-1 bg-[#b45309] hover:bg-[#92400e] text-[#fffbeb] border-2 border-[#fde68a] text-[10px] portrait:text-[8.5px] font-bold shadow-md flex-shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5 portrait:w-3 portrait:h-3 text-[#fde68a]" />
            <span>EXIT TO TOWN</span>
          </button>

          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm portrait:text-[9.5px] portrait:leading-tight font-bold text-[#fde68a] tracking-wide flex items-center gap-2 portrait:gap-1.5">
              <img src={theme.emblemSrc} alt="" className="w-4 h-4 portrait:w-3.5 portrait:h-3.5 object-contain flex-shrink-0" />
              <span className="portrait:truncate">{theme.name}</span>
            </h2>
            <p className="text-[9px] text-[#fed7aa] portrait:hidden">
              Move with <strong className="text-[#fde68a]">WASD / Arrows</strong> or{' '}
              <strong className="text-[#fde68a]">Click Floor</strong> • Walk to the{' '}
              <strong className="text-[#86efac]">Exit Door</strong> to leave
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 portrait:gap-1.5 portrait:w-full portrait:justify-between">
          {shopId === 'farm_supply' ? (
            <button
              onClick={() => {
                sounds.playClick();
                if (activeSpeaker === 'shopkeeper' && farmSupplyView === 'shop') {
                  setActiveSpeaker(null);
                } else {
                  setSelectedSeedId(null);
                  setSelectedUpgradeId(null);
                  setHasCompletedHankDialogue(true);
                  setFarmSupplyView('shop');
                  setActiveSpeaker('shopkeeper');
                }
              }}
              className="px-3 py-1 portrait:px-2 portrait:py-0.5 bg-[#14532d] hover:bg-[#166534] border-2 border-[#86efac] text-[#bbf7d0] text-[10px] portrait:text-[8.5px] font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5 portrait:w-3 portrait:h-3 text-[#fde68a]" />
              <span>
                {activeSpeaker === 'shopkeeper' && farmSupplyView === 'shop'
                  ? 'HIDE STORE CATALOG'
                  : 'OPEN SEEDS & BAYER UPGRADES'}
              </span>
            </button>
          ) : (
            <div
              className={`px-3 py-1 portrait:px-2 portrait:py-0.5 border-2 text-[10px] portrait:text-[8.5px] font-bold flex items-center gap-2 ${
                isEmpty
                  ? 'bg-[#7f1d1d] border-[#fca5a5] text-[#fecaca]'
                  : 'bg-[#14532d] border-[#86efac] text-[#bbf7d0]'
              }`}
            >
              <span>
                {isEmpty
                  ? `EMPTY (0 ${theme.unitLabel})`
                  : `STOCKED: ${theme.stockCount} ${theme.unitLabel}`}
              </span>
            </div>
          )}
          <div className="px-3 py-1 portrait:px-2 portrait:py-0.5 bg-[#451a03] border-2 border-[#fde68a] text-[#86efac] text-[10px] portrait:text-[8.5px] font-bold">
            Cash: ${townMoney}
          </div>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* WALKABLE SHOP ROOM (WALLS AT EDGES + TILED FLOOR + COUNTERS + DOOR)  */}
      {/* ==================================================================== */}
      <div
        onClick={handleFloorClick}
        className="relative flex-1 w-full h-full overflow-hidden cursor-pointer"
        style={{
          backgroundColor: theme.floorBg,
          backgroundImage: `url(${theme.floorImage})`,
          backgroundSize: '280px auto',
          backgroundRepeat: 'repeat',
        }}
      >
        {/* TOP WALL (0% - 24%) */}
        <div
          className="absolute top-0 inset-x-0 h-[24%] border-b-[6px] shadow-md pointer-events-none flex flex-col justify-between"
          style={{
            backgroundColor: theme.wallBg,
            borderColor: theme.counterBorder,
            backgroundImage: `repeating-linear-gradient(90deg, transparent, transparent 36px, ${theme.wallAccent}66 36px, ${theme.wallAccent}66 40px)`,
          }}
        >
          {/* Upper Wall Windows & Hanging Sign */}
          <div className="flex-1 flex items-end justify-between px-10 sm:px-14 portrait:px-2.5 pb-0.5">
            {/* Left Illustrated Window */}
            <img
              src="/assets/interiors/shop_window.png"
              alt="Shop Window"
              className="w-24 h-28 sm:w-28 sm:h-32 portrait:w-14 portrait:h-16 object-contain drop-shadow-[0_4px_4px_rgba(0,0,0,0.35)] translate-y-2 flex-shrink-0"
            />

            {/* Integrated Center Shop Crest */}
            <div className="self-start mt-3 portrait:mt-1.5 px-5 py-1.5 portrait:px-2 portrait:py-1 bg-[#2e1005]/90 border-2 border-[#fde68a] text-[#fde68a] text-[10px] portrait:text-[7.5px] font-bold tracking-widest portrait:tracking-normal shadow-lg flex items-center justify-center gap-2 portrait:gap-1 portrait:max-w-[58%] portrait:text-center portrait:leading-tight">
              <img src={theme.emblemSrc} alt="" className="w-5 h-5 portrait:w-3.5 portrait:h-3.5 object-contain flex-shrink-0" />
              <span>{theme.name}</span>
            </div>

            {/* Right Illustrated Window */}
            <img
              src="/assets/interiors/shop_window.png"
              alt="Shop Window"
              className="w-24 h-28 sm:w-28 sm:h-32 portrait:w-14 portrait:h-16 object-contain drop-shadow-[0_4px_4px_rgba(0,0,0,0.35)] translate-y-2 flex-shrink-0"
            />
          </div>

          {/* Wainscoting Trim along bottom of Top Wall */}
          <div
            className="w-full h-5 border-t-2"
            style={{
              backgroundColor: theme.wainscotBg,
              borderColor: theme.counterBorder,
            }}
          />
        </div>

        {/* LEFT EDGE WALL */}
        <div
          className="absolute top-0 bottom-0 left-0 w-[3.5%] border-r-4 pointer-events-none z-[95]"
          style={{
            backgroundColor: theme.wainscotBg,
            borderColor: theme.counterBorder,
          }}
        />

        {/* RIGHT EDGE WALL */}
        <div
          className="absolute top-0 bottom-0 right-0 w-[3.5%] border-l-4 pointer-events-none z-[95]"
          style={{
            backgroundColor: theme.wainscotBg,
            borderColor: theme.counterBorder,
          }}
        />

        {/* BOTTOM EDGE WALL (Left & Right segments framing the center Exit Door) */}
        <div
          className="absolute bottom-0 left-0 w-[43%] h-[6.5%] border-t-4 pointer-events-none z-[95]"
          style={{
            backgroundColor: theme.wainscotBg,
            borderColor: theme.counterBorder,
          }}
        />
        <div
          className="absolute bottom-0 right-0 w-[43%] h-[6.5%] border-t-4 pointer-events-none z-[95]"
          style={{
            backgroundColor: theme.wainscotBg,
            borderColor: theme.counterBorder,
          }}
        />

        {/* ================================================================ */}
        {/* COUNTERS & DISPLAY TABLES WITH GENERATED PRODUCE IMAGES          */}
        {/* ================================================================ */}
        {theme.fixtures.map((fixture) => {
          const leftPct = `${fixture.box.x1}%`;
          const topPct = `${fixture.box.y1}%`;
          const widthPct = `${fixture.box.x2 - fixture.box.x1}%`;
          const heightPct = `${fixture.box.y2 - fixture.box.y1}%`;
          const isMain = fixture.id === 'main_counter';

          return (
            <div
              key={fixture.id}
              onClick={(e) => {
                e.stopPropagation();
                if (isBlockingNonShopPopupOpen) return;
                if (shopId === 'farm_supply') {
                  sounds.playClick();
                  setSelectedSeedId(null);
                  setSelectedUpgradeId(null);
                  const crateSeedMap: Record<string, string> = {
                    crate_corn: 'seed_lake',
                    crate_apple: 'seed_desert',
                    crate_coffee: 'seed_forest',
                    crate_rice: 'seed_reefs',
                    crate_tundra: 'seed_tundra',
                  };
                  if (fixture.id === 'crate_wheat') {
                    const wheatUpgrade = CROP_UPGRADE_CATALOG.find((u) => u.biome === 'grasslands');
                    setFarmSupplyTab('upgrades');
                    setSelectedUpgradeId(wheatUpgrade?.id ?? null);
                    setFarmSupplyView('shop');
                  } else if (crateSeedMap[fixture.id]) {
                    setFarmSupplyTab('seeds');
                    setSelectedSeedId(crateSeedMap[fixture.id]);
                    setFarmSupplyView('shop');
                  } else {
                    setFarmSupplyView('dialogue');
                    setHankDialogStep(0);
                  }
                  setActiveSpeaker('shopkeeper');
                } else if (isMain) {
                  sounds.playClick();
                  setActiveSpeaker('shopkeeper');
                }
              }}
              style={{
                left: leftPct,
                top: topPct,
                width: widthPct,
                height: heightPct,
                zIndex: Math.round(fixture.box.y2),
              }}
              className="absolute flex flex-col items-center justify-end cursor-pointer"
              title={fixture.label || undefined}
            >
              {/* Shop Counter / Shelf Image */}
              <img
                src="/assets/interiors/shop_shelf_produce.png"
                alt={fixture.label || 'Shop Counter'}
                className="w-full h-full object-fill drop-shadow-[0_6px_6px_rgba(0,0,0,0.45)] pointer-events-none"
              />

              {/* Generated Produce Items Displayed on the Counter / Shelf */}
              <div className="absolute inset-x-2 portrait:inset-x-0.5 top-[8%] h-[62%] flex items-center justify-around pointer-events-none">
                {fixture.items.map((item, idx) => (
                  <div
                    key={idx}
                    className={`w-9 h-9 sm:w-12 sm:h-12 portrait:w-6 portrait:h-6 rounded flex items-center justify-center ${
                      item.active ? '' : 'opacity-25'
                    }`}
                  >
                    {item.active ? (
                      <img
                        src={item.src}
                        alt={item.alt}
                        className="w-9 h-9 sm:w-11 sm:h-11 portrait:w-5 portrait:h-5 object-contain drop-shadow-[0_2px_2px_rgba(0,0,0,0.6)]"
                      />
                    ) : (
                      <span className="text-[9px] text-[#3b200d] font-bold">•</span>
                    )}
                  </div>
                ))}
              </div>

              {/* Subtle Wood Plaque Label */}
              {fixture.label && (
                <span className="absolute -bottom-3.5 px-2.5 py-0.5 portrait:px-1 rounded bg-[#2e1005]/90 border border-[#fde68a]/70 text-[9px] sm:text-[10.5px] portrait:text-[6.5px] font-bold text-[#fde68a] tracking-wide whitespace-nowrap pointer-events-none shadow-sm">
                  {fixture.label}
                </span>
              )}
            </div>
          );
        })}

        {/* ================================================================ */}
        {/* SHOPKEEPER (BEHIND MAIN COUNTER)                                 */}
        {/* ================================================================ */}
        <div
          onClick={(e) => {
            e.stopPropagation();
            if (isBlockingNonShopPopupOpen) return;
            sounds.playClick();
            setActiveSpeaker((prev) => (prev === 'shopkeeper' ? null : 'shopkeeper'));
          }}
          style={{ left: '50%', top: '35%', zIndex: 35 }}
          className="absolute -translate-x-1/2 -translate-y-full flex flex-col items-center cursor-pointer group"
        >
          {activeSpeaker !== 'shopkeeper' && (
            <div className="relative mb-2 px-3 py-1 rounded-[14px] bg-[#fffdf4] text-[#3b200d] border-2 border-[#5c2c16] shadow-md text-[11px] font-bold leading-none animate-bounce">
              ...
              <div
                className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-0 h-0"
                style={{
                  borderLeft: '5px solid transparent',
                  borderRight: '5px solid transparent',
                  borderTop: '7px solid #5c2c16',
                }}
              />
              <div
                className="absolute -bottom-[5px] left-1/2 -translate-x-1/2 w-0 h-0"
                style={{
                  borderLeft: '3.5px solid transparent',
                  borderRight: '3.5px solid transparent',
                  borderTop: '5px solid #fffdf4',
                }}
              />
            </div>
          )}

          <img
            src={theme.personSprite}
            alt={dialogueEntry.shopkeeperName}
            className="w-16 h-24 sm:w-20 sm:h-28 object-contain drop-shadow-[0_4px_4px_rgba(0,0,0,0.5)] group-hover:scale-105 transition-transform"
          />
          <span className="relative z-10 px-2 py-0.5 rounded-full bg-[#2e1005] text-[#fde68a] border border-[#fde68a] text-[8px] font-bold -mt-5 sm:-mt-6">
            {dialogueEntry.shopkeeperName}
          </span>
        </div>

        {/* ================================================================ */}
        {/* SHOPKEEPER SPEECH BUBBLE + SELL/BUY ACTIONS                      */}
        {/* ============================================================================ */}
        {activeSpeaker === 'shopkeeper' && shopId === 'farm_supply' && farmSupplyView === 'dialogue' && (() => {
          const hankLines = [
            shopkeeperText,
            'Start with Crop Seeds to unlock new plots on your farm, or browse Bayer Crop Science upgrades to double your harvest yields!',
          ];
          const clampedStep = Math.min(hankDialogStep, hankLines.length - 1);
          const isLastStep = clampedStep >= hankLines.length - 1;
          const placeOnLeft = farmerPos.x > 55;
          const openSeedShop = () => {
            sounds.playClick();
            setHasCompletedHankDialogue(true);
            setSelectedSeedId(null);
            setSelectedUpgradeId(null);
            setFarmSupplyTab('seeds');
            setFarmSupplyView('shop');
          };

          return (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              className={`absolute top-[9%] z-[120] w-[36%] min-w-[215px] max-w-[300px] flex flex-col animate-in zoom-in-95 duration-150 ${
                placeOnLeft ? 'right-[56%] items-end' : 'left-[56%] items-start'
              }`}
            >
              <div className="relative w-full bg-[#fffdf4] text-[#3b200d] rounded-[22px] border-[3px] border-[#5c2c16] px-4 pt-4 pb-3.5 shadow-[0_6px_0_rgba(62,26,6,0.32)]">
                <div
                  style={{ backgroundColor: theme.pillBg }}
                  className="absolute -top-3.5 left-4 px-2.5 py-0.5 rounded-full text-[#fffbeb] border-2 border-[#3b200d] text-[9px] font-bold shadow-sm"
                >
                  {dialogueEntry.shopkeeperName}
                </div>

                <button
                  onClick={() => {
                    sounds.playClick();
                    setActiveSpeaker(null);
                  }}
                  className="absolute top-2 right-2.5 w-5 h-5 rounded-full bg-[#f5e6c8] hover:bg-[#fca5a5] text-[#5c2c16] flex items-center justify-center cursor-pointer"
                  title="Close"
                >
                  <X className="w-3 h-3" />
                </button>

                <p className="text-[10px] leading-relaxed pr-3">
                  &ldquo;{hankLines[clampedStep]}&rdquo;
                </p>

                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[8px] font-bold text-[#78350f]/70">
                      {clampedStep + 1} / {hankLines.length}
                    </span>
                    <button
                      type="button"
                      onClick={openSeedShop}
                      className="text-[8px] font-bold text-[#78350f] hover:text-[#2e1005] underline cursor-pointer"
                    >
                      Skip to Shop
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      if (isLastStep) {
                        openSeedShop();
                      } else {
                        setHankDialogStep((prev) => prev + 1);
                      }
                    }}
                    className="text-[9px] font-bold text-[#15803d] hover:text-[#14532d] flex items-center gap-1 cursor-pointer animate-pulse"
                  >
                    <span>{isLastStep ? 'Open Shop' : 'Next'}</span>
                    <span>▸</span>
                  </button>
                </div>

                {/* Side Pointer Tail toward Hank (center) */}
                {placeOnLeft ? (
                  <>
                    <div
                      className="absolute top-[42%] -right-3.5 -translate-y-1/2 w-0 h-0"
                      style={{
                        borderTop: '9px solid transparent',
                        borderBottom: '9px solid transparent',
                        borderLeft: '14px solid #5c2c16',
                      }}
                    />
                    <div
                      className="absolute top-[42%] -right-[10px] -translate-y-1/2 w-0 h-0"
                      style={{
                        borderTop: '7px solid transparent',
                        borderBottom: '7px solid transparent',
                        borderLeft: '11px solid #fffdf4',
                      }}
                    />
                  </>
                ) : (
                  <>
                    <div
                      className="absolute top-[42%] -left-3.5 -translate-y-1/2 w-0 h-0"
                      style={{
                        borderTop: '9px solid transparent',
                        borderBottom: '9px solid transparent',
                        borderRight: '14px solid #5c2c16',
                      }}
                    />
                    <div
                      className="absolute top-[42%] -left-[10px] -translate-y-1/2 w-0 h-0"
                      style={{
                        borderTop: '7px solid transparent',
                        borderBottom: '7px solid transparent',
                        borderRight: '11px solid #fffdf4',
                      }}
                    />
                  </>
                )}
              </div>

              {(isLastStep || hasCompletedHankDialogue) && (
                <button
                  type="button"
                  onClick={openSeedShop}
                  className="mt-2.5 px-3.5 py-1.5 rounded-full bg-[#fef08a] hover:bg-[#fde047] text-[#451a03] border-2 border-[#5c2c16] shadow-[0_3px_0_#5c2c16] active:translate-y-0.5 text-[9px] font-bold flex items-center gap-1.5 cursor-pointer animate-pulse"
                >
                  <span>Open Seed Store Inventory</span>
                  <span>▸</span>
                </button>
              )}
            </div>
          );
        })()}

        {activeSpeaker === 'shopkeeper' && shopId === 'farm_supply' && farmSupplyView === 'shop' && (() => {
          const selectedSeed = selectedSeedId
            ? CROP_SEED_CATALOG.find((s) => s.id === selectedSeedId) || null
            : null;
          const selectedUpgrade = selectedUpgradeId
            ? CROP_UPGRADE_CATALOG.find((u) => u.id === selectedUpgradeId) || null
            : null;

          return (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              className="absolute left-1/2 -translate-x-1/2 top-[5%] portrait:top-[2%] z-[120] w-[94%] max-w-[680px] max-h-[83%] portrait:max-h-[87%] flex flex-col bg-[#fffdf4] text-[#3b200d] rounded-[18px] border-[3px] border-[#5c2c16] shadow-[0_8px_0_rgba(46,16,5,0.45)] overflow-hidden animate-in zoom-in-95 duration-150"
            >
              {/* Shopkeeper Hank Header */}
              <div className="px-4 py-2.5 portrait:px-2.5 portrait:py-2 bg-[#78350f] text-[#fffbeb] border-b-[3px] border-[#5c2c16] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={theme.personSprite}
                    alt={dialogueEntry.shopkeeperName}
                    className="w-8 h-10 object-contain bg-[#fef3c7] border-2 border-[#fde68a] rounded px-0.5 flex-shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-[10.5px] font-bold text-[#fde68a] flex flex-wrap items-center gap-2">
                      <span>Honeybrook Farm Store</span>
                      <span className="px-2 py-0.5 bg-[#14532d] border border-[#86efac] text-[#bbf7d0] text-[8.5px]">
                        Cash: ${townMoney}
                      </span>
                    </div>
                    <p className="text-[8.5px] text-[#fed7aa] mt-0.5">
                      Click any crop card for details
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setSelectedSeedId(null);
                      setSelectedUpgradeId(null);
                      setHankDialogStep(0);
                      setFarmSupplyView('dialogue');
                    }}
                    className="px-2 py-1 rounded bg-[#5c2c16] hover:bg-[#451a03] border border-[#fde68a] text-[#fde68a] text-[8.5px] font-bold flex items-center gap-1 cursor-pointer"
                    title="Talk to Hank"
                  >
                    <MessageCircle className="w-3 h-3" />
                    <span className="hidden sm:inline">Talk</span>
                  </button>
                  <button
                    onClick={() => {
                      sounds.playClick();
                      setSelectedSeedId(null);
                      setSelectedUpgradeId(null);
                      setActiveSpeaker(null);
                    }}
                    className="p-1 pixel-btn-red text-[9px] flex-shrink-0 cursor-pointer"
                    title="Close Store Catalog"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Store Tabs: Crop Seeds FIRST, Bayer Crop Upgrades SECOND */}
              <div className="grid grid-cols-2 bg-[#f5e6c8] border-b-2 border-[#5c2c16]">
                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setSelectedSeedId(null);
                    setSelectedUpgradeId(null);
                    setFarmSupplyTab('seeds');
                  }}
                  className={`py-2 px-3 portrait:px-1.5 portrait:py-1.5 text-[10px] portrait:text-[8.5px] font-bold flex items-center justify-center gap-1.5 portrait:gap-1 cursor-pointer border-r border-[#5c2c16] ${
                    farmSupplyTab === 'seeds'
                      ? 'bg-[#fef08a] text-[#451a03] shadow-inner'
                      : 'bg-[#f5e6c8] text-[#5c2c16] hover:bg-[#fef3c7]'
                  }`}
                >
                  <span>CROP SEEDS</span>
                  <span className="px-1.5 py-0.5 rounded bg-[#78350f] text-[#fde68a] text-[8px]">
                    {CROP_SEED_CATALOG.filter((s) => ownedSeeds[s.biome] || cropPlots[s.biome]?.planted).length}/5
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setSelectedSeedId(null);
                    setSelectedUpgradeId(null);
                    setFarmSupplyTab('upgrades');
                  }}
                  className={`py-2 px-3 portrait:px-1.5 portrait:py-1.5 text-[10px] portrait:text-[8.5px] font-bold flex items-center justify-center gap-1.5 portrait:gap-1 cursor-pointer ${
                    farmSupplyTab === 'upgrades'
                      ? 'bg-[#dcfce7] text-[#14532d] shadow-inner'
                      : 'bg-[#f5e6c8] text-[#5c2c16] hover:bg-[#fef3c7]'
                  }`}
                >
                  <span>BAYER CROP UPGRADES</span>
                  <span className="px-1.5 py-0.5 rounded bg-[#14532d] text-[#bbf7d0] text-[8px]">
                    {CROP_UPGRADE_CATALOG.filter((u) => ownedUpgrades[u.biome]).length}/6
                  </span>
                </button>
              </div>

              {/* Scrollable Store Body */}
              <div className="p-3.5 overflow-y-auto flex-1 bg-[#fcf6e8]">
                {farmSupplyTab === 'seeds' ? (
                  selectedSeed ? (
                    (() => {
                      const isOwnedOrPlanted = Boolean(ownedSeeds[selectedSeed.biome] || cropPlots[selectedSeed.biome]?.planted);
                      const isPlanted = Boolean(cropPlots[selectedSeed.biome]?.planted);
                      const isUnlocked = canCropGrow(selectedSeed.precedingBiome);
                      const canAfford = townMoney >= selectedSeed.cost;
                      const isBuyable = !isOwnedOrPlanted && isUnlocked && canAfford;

                      return (
                        <div className="space-y-3 animate-in fade-in duration-150">
                          <button
                            type="button"
                            onClick={() => {
                              sounds.playClick();
                              setSelectedSeedId(null);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#f5e6c8] hover:bg-[#fde68a] border-2 border-[#5c2c16] text-[#2e1005] text-[9px] font-bold cursor-pointer"
                          >
                            <ArrowLeft className="w-3 h-3" />
                            <span>Back to Seeds</span>
                          </button>

                          <div className="p-4 bg-[#fffbf2] border-2 border-[#5c2c16] flex flex-col sm:flex-row items-center gap-4">
                            <div className="w-24 h-24 bg-[#fef3c7] border-2 border-[#5c2c16] flex items-center justify-center p-2 flex-shrink-0">
                              <img
                                src={selectedSeed.produceIcon}
                                alt={selectedSeed.name}
                                className="w-full h-full object-contain"
                              />
                            </div>
                            <div className="flex-1 text-center sm:text-left space-y-2">
                              <div className="text-[12px] font-bold text-[#2e1005]">
                                {selectedSeed.name}
                              </div>
                              <p className="text-[9.5px] text-[#78350f] leading-relaxed">
                                {selectedSeed.description}
                              </p>
                              <div className="pt-1">
                                {isOwnedOrPlanted ? (
                                  <span className="inline-block px-3 py-1.5 bg-[#bbf7d0] border-2 border-[#15803d] text-[#052e16] text-[9px] font-bold">
                                    {isPlanted ? 'PLANTED' : 'IN SATCHEL'}
                                  </span>
                                ) : !isUnlocked ? (
                                  <span className="inline-block px-3 py-1.5 bg-[#e7e5e4] border-2 border-[#a8a29e] text-[#57534e] text-[9px] font-bold">
                                    Grow {selectedSeed.precedingCropName} First (${selectedSeed.cost})
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => buyCropSeed(selectedSeed.biome)}
                                    disabled={!isBuyable}
                                    className={`px-4 py-1.5 border-2 text-[9.5px] font-bold ${
                                      isBuyable
                                        ? 'bg-[#bbf7d0] hover:bg-[#86efac] text-[#052e16] border-[#14532d] shadow-[0_2px_0_#14532d] cursor-pointer'
                                        : 'bg-[#fee2e2] text-[#991b1b] border-[#fca5a5] cursor-not-allowed'
                                    }`}
                                  >
                                    {canAfford ? `Buy Seeds ($${selectedSeed.cost})` : `Need $${selectedSeed.cost} (Have $${townMoney})`}
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })()
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {CROP_SEED_CATALOG.map((seed) => {
                        const isOwnedOrPlanted = Boolean(ownedSeeds[seed.biome] || cropPlots[seed.biome]?.planted);
                        const isPlanted = Boolean(cropPlots[seed.biome]?.planted);
                        const isUnlocked = canCropGrow(seed.precedingBiome);
                        const canAfford = townMoney >= seed.cost;
                        const isBuyable = !isOwnedOrPlanted && isUnlocked && canAfford;

                        return (
                          <div
                            key={seed.id}
                            role="button"
                            tabIndex={0}
                            onClick={() => {
                              sounds.playClick();
                              setSelectedSeedId(seed.id);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                sounds.playClick();
                                setSelectedSeedId(seed.id);
                              }
                            }}
                            className={`relative p-2.5 border-2 flex flex-col items-center text-center gap-2 cursor-pointer transition-transform hover:-translate-y-0.5 ${
                              isOwnedOrPlanted
                                ? 'bg-[#f0fdf4] border-[#15803d]'
                                : isUnlocked
                                ? 'bg-[#fffbf2] border-[#5c2c16] hover:bg-[#fef9c3]'
                                : 'bg-[#f5f5f4] border-[#a8a29e] opacity-90 hover:opacity-100'
                            }`}
                          >
                            <span
                              className="absolute top-1.5 right-1.5 text-[#78350f]/60"
                              title="View details"
                            >
                              <Info className="w-3 h-3" />
                            </span>

                            <div className="w-16 h-16 bg-[#fef3c7] border-2 border-[#5c2c16]/70 flex items-center justify-center p-1.5">
                              <img
                                src={seed.produceIcon}
                                alt={seed.name}
                                className="w-full h-full object-contain"
                              />
                            </div>

                            <div className="text-[9.5px] font-bold text-[#2e1005] leading-tight min-h-[24px] flex items-center justify-center">
                              {seed.name.replace(/ Seeds$/, '')}
                            </div>

                            <div className="w-full mt-auto pt-0.5">
                              {isOwnedOrPlanted ? (
                                <span className="inline-block w-full py-1 bg-[#bbf7d0] border border-[#15803d] text-[#052e16] text-[8px] font-bold">
                                  {isPlanted ? 'PLANTED' : 'IN SATCHEL'}
                                </span>
                              ) : !isUnlocked ? (
                                <span className="inline-block w-full py-1 bg-[#e7e5e4] border border-[#a8a29e] text-[#57534e] text-[8px] font-bold">
                                  LOCKED • ${seed.cost}
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    buyCropSeed(seed.biome);
                                  }}
                                  disabled={!isBuyable}
                                  className={`w-full py-1 border-2 text-[8.5px] font-bold ${
                                    isBuyable
                                      ? 'bg-[#bbf7d0] hover:bg-[#86efac] text-[#052e16] border-[#14532d] cursor-pointer'
                                      : 'bg-[#fee2e2] text-[#991b1b] border-[#fca5a5] cursor-not-allowed'
                                  }`}
                                >
                                  Buy ${seed.cost}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )
                ) : selectedUpgrade ? (
                  (() => {
                    const crop = FARM_CROPS[selectedUpgrade.biome];
                    const isBought = Boolean(ownedUpgrades[selectedUpgrade.biome]);
                    const isPlanted = Boolean(cropPlots[selectedUpgrade.biome]?.planted);
                    const canAfford = townMoney >= selectedUpgrade.cost;
                    const isBuyable = !isBought && isPlanted && canAfford;

                    return (
                      <div className="space-y-3 animate-in fade-in duration-150">
                        <button
                          type="button"
                          onClick={() => {
                            sounds.playClick();
                            setSelectedUpgradeId(null);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#f5e6c8] hover:bg-[#dcfce7] border-2 border-[#5c2c16] text-[#2e1005] text-[9px] font-bold cursor-pointer"
                        >
                          <ArrowLeft className="w-3 h-3" />
                          <span>Back to Upgrades</span>
                        </button>

                        <div className="p-3.5 bg-[#fffbf2] border-2 border-[#5c2c16] space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2.5">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-16 h-16 bg-[#fef3c7] border-2 border-[#5c2c16] flex items-center justify-center p-1.5 flex-shrink-0">
                                <img
                                  src={crop.produceIcon || crop.icon}
                                  alt={crop.name}
                                  className="w-full h-full object-contain"
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="text-[11px] font-bold text-[#2e1005] flex flex-wrap items-center gap-1.5">
                                  <span>{selectedUpgrade.bayerUpgradeName}</span>
                                  <span className="px-1.5 py-0.5 bg-[#0284c7] text-white text-[7.5px] uppercase">
                                    {selectedUpgrade.bayerPillar}
                                  </span>
                                </div>
                                <div className="text-[9px] text-[#78350f] font-bold mt-0.5">
                                  {crop.name} • Yield Boost: {selectedUpgrade.baseYield}x → {selectedUpgrade.upgradedYield}x per Harvest
                                </div>
                              </div>
                            </div>

                            <div className="flex-shrink-0">
                              {isBought ? (
                                <span className="inline-block px-3 py-1.5 bg-[#bbf7d0] border-2 border-[#15803d] text-[#052e16] text-[9px] font-bold">
                                  ACTIVE (2x YIELD)
                                </span>
                              ) : !isPlanted ? (
                                <span className="inline-block px-3 py-1.5 bg-[#e7e5e4] border-2 border-[#a8a29e] text-[#57534e] text-[9px] font-bold">
                                  Plant {crop.produceName || crop.name} First (${selectedUpgrade.cost})
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => buyCropUpgrade(selectedUpgrade.biome)}
                                  disabled={!isBuyable}
                                  className={`px-3.5 py-1.5 border-2 text-[9.5px] font-bold ${
                                    isBuyable
                                      ? 'bg-[#bbf7d0] hover:bg-[#86efac] text-[#052e16] border-[#14532d] shadow-[0_2px_0_#14532d] cursor-pointer'
                                      : 'bg-[#fee2e2] text-[#991b1b] border-[#fca5a5] cursor-not-allowed'
                                  }`}
                                >
                                  {canAfford
                                    ? `Buy Upgrade ($${selectedUpgrade.cost})`
                                    : `Need $${selectedUpgrade.cost} (Have $${townMoney})`}
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[9px] leading-relaxed pt-2 border-t border-[#ecd9ba]">
                            <div className="p-2.5 bg-[#fff1f2] border border-[#fda4af] text-[#881337]">
                              <div className="font-bold uppercase text-[8.5px] text-[#9f1239] mb-1">
                                Harm Factor: {selectedUpgrade.problemTitle}
                              </div>
                              <p>{selectedUpgrade.problemExplanation}</p>
                            </div>
                            <div className="p-2.5 bg-[#f0f9ff] border border-[#7dd3fc] text-[#0c4a6e]">
                              <div className="font-bold uppercase text-[8.5px] text-[#0369a1] mb-1">
                                How Bayer Helps ({selectedUpgrade.problemCategory}):
                              </div>
                              <p>{selectedUpgrade.bayerSolutionExplanation}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {CROP_UPGRADE_CATALOG.map((upgrade) => {
                      const crop = FARM_CROPS[upgrade.biome];
                      const isBought = Boolean(ownedUpgrades[upgrade.biome]);
                      const isPlanted = Boolean(cropPlots[upgrade.biome]?.planted);
                      const canAfford = townMoney >= upgrade.cost;
                      const isBuyable = !isBought && isPlanted && canAfford;

                      return (
                        <div
                          key={upgrade.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => {
                            sounds.playClick();
                            setSelectedUpgradeId(upgrade.id);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              sounds.playClick();
                              setSelectedUpgradeId(upgrade.id);
                            }
                          }}
                          className={`relative p-2.5 border-2 flex flex-col items-center text-center gap-2 cursor-pointer transition-transform hover:-translate-y-0.5 ${
                            isBought
                              ? 'bg-[#f0fdf4] border-[#15803d]'
                              : isPlanted
                              ? 'bg-[#fffbf2] border-[#5c2c16] hover:bg-[#ecfdf5]'
                              : 'bg-[#f5f5f4] border-[#a8a29e] opacity-90 hover:opacity-100'
                          }`}
                        >
                          <span
                            className="absolute top-1.5 right-1.5 text-[#78350f]/60"
                            title="View details"
                          >
                            <Info className="w-3 h-3" />
                          </span>

                          <div className="w-16 h-16 bg-[#fef3c7] border-2 border-[#5c2c16]/70 flex items-center justify-center p-1.5">
                            <img
                              src={crop.produceIcon || crop.icon}
                              alt={crop.name}
                              className="w-full h-full object-contain"
                            />
                          </div>

                          <div className="space-y-0.5">
                            <div className="text-[9.5px] font-bold text-[#2e1005] leading-tight">
                              {crop.produceName || crop.name}
                            </div>
                            <span className="inline-block px-1.5 py-0.5 bg-[#0284c7] text-white text-[7px] uppercase">
                              {upgrade.baseYield}x → {upgrade.upgradedYield}x Yield
                            </span>
                          </div>

                          <div className="w-full mt-auto pt-0.5">
                            {isBought ? (
                              <span className="inline-block w-full py-1 bg-[#bbf7d0] border border-[#15803d] text-[#052e16] text-[8px] font-bold">
                                ACTIVE (2x)
                              </span>
                            ) : !isPlanted ? (
                              <span className="inline-block w-full py-1 bg-[#e7e5e4] border border-[#a8a29e] text-[#57534e] text-[8px] font-bold">
                                PLANT FIRST
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  buyCropUpgrade(upgrade.biome);
                                }}
                                disabled={!isBuyable}
                                className={`w-full py-1 border-2 text-[8.5px] font-bold ${
                                  isBuyable
                                    ? 'bg-[#bbf7d0] hover:bg-[#86efac] text-[#052e16] border-[#14532d] cursor-pointer'
                                    : 'bg-[#fee2e2] text-[#991b1b] border-[#fca5a5] cursor-not-allowed'
                                }`}
                              >
                                Buy ${upgrade.cost}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {activeSpeaker === 'shopkeeper' && shopId !== 'farm_supply' && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            className="absolute left-1/2 -translate-x-1/2 top-[18%] portrait:top-[14%] z-[120] w-[315px] sm:w-[390px] portrait:w-[min(92%,320px)] flex flex-col items-center animate-in zoom-in-95 duration-150"
          >
            <div className="relative w-full bg-[#fffdf4] text-[#3b200d] rounded-[24px] border-[3px] border-[#5c2c16] px-5 pt-5 pb-4 shadow-[0_6px_0_rgba(62,26,6,0.32)]">
              <div
                style={{ backgroundColor: theme.pillBg }}
                className="absolute -top-3.5 left-5 px-3 py-0.5 rounded-full text-[#fffbeb] border-2 border-[#3b200d] text-[9.5px] font-bold shadow-sm"
              >
                {dialogueEntry.shopkeeperName}
              </div>

              <button
                onClick={() => {
                  sounds.playClick();
                  setActiveSpeaker(null);
                }}
                className="absolute top-2.5 right-3 w-5 h-5 rounded-full bg-[#f5e6c8] hover:bg-[#fca5a5] text-[#5c2c16] flex items-center justify-center"
                title="Close"
              >
                <X className="w-3 h-3" />
              </button>

              <p className="text-[10.5px] leading-relaxed pr-2">
                &ldquo;{shopkeeperText}&rdquo;
              </p>

              {/* Grandma-style Pointer Tail */}
              <div
                className="absolute -bottom-3.5 left-1/2 -translate-x-1/2 w-0 h-0"
                style={{
                  borderLeft: '11px solid transparent',
                  borderRight: '11px solid transparent',
                  borderTop: '14px solid #5c2c16',
                }}
              />
              <div
                className="absolute -bottom-[10px] left-1/2 -translate-x-1/2 w-0 h-0"
                style={{
                  borderLeft: '8px solid transparent',
                  borderRight: '8px solid transparent',
                  borderTop: '11px solid #fffdf4',
                }}
              />
            </div>

            {/* EXTERNAL ACTION BUTTONS */}
            <div className="mt-2.5 flex flex-wrap justify-center gap-1.5">
              {shopId === 'bakery' && (
                <>
                  {cropInventory.wheat >= 1 && (
                    <button
                      onClick={() => sellWheatToBakery(1)}
                      className="px-3.5 py-1.5 rounded-full bg-[#bbf7d0] hover:bg-[#86efac] text-[#052e16] border-2 border-[#14532d] shadow-[0_3px_0_#14532d] active:translate-y-0.5 text-[9.5px] font-bold cursor-pointer"
                    >
                      Bake 1 Wheat (+${CROP_SELL_PRICES.wheat}) [{cropInventory.wheat} left]
                    </button>
                  )}
                  {cropInventory.wheat > 1 && (
                    <button
                      onClick={() => sellWheatToBakery(cropInventory.wheat)}
                      className="px-3.5 py-1.5 rounded-full bg-[#fef08a] hover:bg-[#fde047] text-[#451a03] border-2 border-[#78350f] shadow-[0_3px_0_#78350f] text-[9.5px] font-bold cursor-pointer"
                    >
                      Bake All ({cropInventory.wheat})
                    </button>
                  )}
                  {cropInventory.wheat === 0 && (
                    <button
                      onClick={() => testHarvestCrop('wheat')}
                      className="px-3 py-1 rounded-full bg-[#fef3c7] hover:bg-[#fde68a] text-[#78350f] border-2 border-[#92400e] shadow-[0_2px_0_#92400e] text-[8.5px] font-bold cursor-pointer"
                    >
                      +1 Test Wheat
                    </button>
                  )}
                </>
              )}

              {shopId === 'coffee_shop' && (
                <>
                  {cropInventory.coffee_beans >= 1 && (
                    <button
                      onClick={() => sellCoffeeToCafe(1)}
                      className="px-3.5 py-1.5 rounded-full bg-[#bbf7d0] hover:bg-[#86efac] text-[#052e16] border-2 border-[#14532d] shadow-[0_3px_0_#14532d] active:translate-y-0.5 text-[9.5px] font-bold cursor-pointer"
                    >
                      Brew 1 Coffee (+${COFFEE_BEAN_PRICE}) [{cropInventory.coffee_beans} left]
                    </button>
                  )}
                  {cropInventory.coffee_beans > 1 && (
                    <button
                      onClick={() => sellCoffeeToCafe(cropInventory.coffee_beans)}
                      className="px-3.5 py-1.5 rounded-full bg-[#fef08a] hover:bg-[#fde047] text-[#451a03] border-2 border-[#78350f] shadow-[0_3px_0_#78350f] text-[9.5px] font-bold cursor-pointer"
                    >
                      Brew All ({cropInventory.coffee_beans})
                    </button>
                  )}
                  <button
                    onClick={() => drinkCoffee()}
                    className="px-3.5 py-1.5 rounded-full bg-[#fed7aa] hover:bg-[#fdba74] text-[#431407] border-2 border-[#9a3412] shadow-[0_3px_0_#9a3412] active:translate-y-0.5 text-[9.5px] font-bold cursor-pointer"
                    title={`Buy a cup of coffee for $${COFFEE_CUP_PRICE} — gives 2x walking speed for 2 minutes!`}
                  >
                    {`Buy Cup of Coffee ($${COFFEE_CUP_PRICE} • 2x Speed 2m)`}
                  </button>
                  {cropInventory.coffee_beans === 0 && (
                    <button
                      onClick={() => testHarvestCrop('coffee_beans')}
                      className="px-3 py-1 rounded-full bg-[#fef3c7] hover:bg-[#fde68a] text-[#78350f] border-2 border-[#92400e] shadow-[0_2px_0_#92400e] text-[8.5px] font-bold cursor-pointer"
                    >
                      +1 Test Coffee
                    </button>
                  )}
                </>
              )}

              {shopId === 'grocer' && (
                <>
                  {cropInventory.corn >= 1 && (
                    <button
                      onClick={() => sellProduceToGrocer('corn', 1)}
                      className="px-3 py-1.5 rounded-full bg-[#bbf7d0] hover:bg-[#86efac] text-[#052e16] border-2 border-[#14532d] shadow-[0_3px_0_#14532d] text-[9px] font-bold cursor-pointer"
                    >
                      Stock Corn (+${CROP_SELL_PRICES.corn})
                    </button>
                  )}
                  {cropInventory.apple >= 1 && (
                    <button
                      onClick={() => sellProduceToGrocer('apple', 1)}
                      className="px-3 py-1.5 rounded-full bg-[#bbf7d0] hover:bg-[#86efac] text-[#052e16] border-2 border-[#14532d] shadow-[0_3px_0_#14532d] text-[9px] font-bold cursor-pointer"
                    >
                      Stock Apples (+${CROP_SELL_PRICES.apple})
                    </button>
                  )}
                  {cropInventory.rice >= 1 && (
                    <button
                      onClick={() => sellProduceToGrocer('rice', 1)}
                      className="px-3 py-1.5 rounded-full bg-[#bbf7d0] hover:bg-[#86efac] text-[#052e16] border-2 border-[#14532d] shadow-[0_3px_0_#14532d] text-[9px] font-bold cursor-pointer"
                    >
                      Stock Rice (+${CROP_SELL_PRICES.rice})
                    </button>
                  )}
                  {cropInventory.sunflower >= 1 && (
                    <button
                      onClick={() => sellProduceToGrocer('sunflower', 1)}
                      className="px-3 py-1.5 rounded-full bg-[#bbf7d0] hover:bg-[#86efac] text-[#052e16] border-2 border-[#14532d] shadow-[0_3px_0_#14532d] text-[9px] font-bold cursor-pointer"
                    >
                      Stock Flowers (+${CROP_SELL_PRICES.sunflower})
                    </button>
                  )}
                  {cropInventory.corn === 0 &&
                    cropInventory.apple === 0 &&
                    cropInventory.rice === 0 &&
                    cropInventory.sunflower === 0 && (
                    <button
                      onClick={() => {
                        testHarvestCrop('corn');
                        testHarvestCrop('apple');
                        testHarvestCrop('rice');
                        testHarvestCrop('sunflower');
                      }}
                      className="px-3 py-1 rounded-full bg-[#fef3c7] hover:bg-[#fde68a] text-[#78350f] border-2 border-[#92400e] shadow-[0_2px_0_#92400e] text-[8.5px] font-bold cursor-pointer"
                    >
                      +1 Test Produce Set
                    </button>
                  )}
                </>
              )}

              {shopId === 'diner' && (
                <>
                  {cropInventory.wheat >= 1 && (
                    <button
                      onClick={() => sellToDiner('wheat', 1)}
                      className="px-3 py-1.5 rounded-full bg-[#fecaca] hover:bg-[#fca5a5] text-[#7f1d1d] border-2 border-[#7f1d1d] shadow-[0_3px_0_#7f1d1d] text-[9px] font-bold cursor-pointer"
                    >
                      Cook Wheat (+${CROP_SELL_PRICES.wheat})
                    </button>
                  )}
                  {cropInventory.corn >= 1 && (
                    <button
                      onClick={() => sellToDiner('corn', 1)}
                      className="px-3 py-1.5 rounded-full bg-[#fecaca] hover:bg-[#fca5a5] text-[#7f1d1d] border-2 border-[#7f1d1d] shadow-[0_3px_0_#7f1d1d] text-[9px] font-bold cursor-pointer"
                    >
                      Cook Corn (+${CROP_SELL_PRICES.corn})
                    </button>
                  )}
                  {cropInventory.apple >= 1 && (
                    <button
                      onClick={() => sellToDiner('apple', 1)}
                      className="px-3 py-1.5 rounded-full bg-[#fecaca] hover:bg-[#fca5a5] text-[#7f1d1d] border-2 border-[#7f1d1d] shadow-[0_3px_0_#7f1d1d] text-[9px] font-bold cursor-pointer"
                    >
                      Bake Apples (+${CROP_SELL_PRICES.apple})
                    </button>
                  )}
                  {cropInventory.rice >= 1 && (
                    <button
                      onClick={() => sellToDiner('rice', 1)}
                      className="px-3 py-1.5 rounded-full bg-[#fecaca] hover:bg-[#fca5a5] text-[#7f1d1d] border-2 border-[#7f1d1d] shadow-[0_3px_0_#7f1d1d] text-[9px] font-bold cursor-pointer"
                    >
                      Cook Rice (+${CROP_SELL_PRICES.rice})
                    </button>
                  )}
                  {cropInventory.sunflower >= 1 && (
                    <button
                      onClick={() => sellToDiner('sunflower', 1)}
                      className="px-3 py-1.5 rounded-full bg-[#fecaca] hover:bg-[#fca5a5] text-[#7f1d1d] border-2 border-[#7f1d1d] shadow-[0_3px_0_#7f1d1d] text-[9px] font-bold cursor-pointer"
                    >
                      Flowers (+${CROP_SELL_PRICES.sunflower})
                    </button>
                  )}
                  {cropInventory.corn === 0 &&
                    cropInventory.apple === 0 &&
                    cropInventory.rice === 0 &&
                    cropInventory.sunflower === 0 &&
                    cropInventory.wheat === 0 && (
                      <button
                        onClick={() => {
                          testHarvestCrop('corn');
                          testHarvestCrop('apple');
                        }}
                        className="px-3 py-1 rounded-full bg-[#fef3c7] hover:bg-[#fde68a] text-[#78350f] border-2 border-[#92400e] shadow-[0_2px_0_#92400e] text-[8.5px] font-bold cursor-pointer"
                      >
                        +1 Test Diner Ingredients
                      </button>
                    )}
                </>
              )}

              {shopId === 'florist' && (
                <>
                  {cropInventory.sunflower >= 1 && (
                    <button
                      onClick={() => sellSunflowersToFlorist(1)}
                      className="px-3.5 py-1.5 rounded-full bg-[#99f6e4] hover:bg-[#5eead4] text-[#134e4a] border-2 border-[#0f766e] shadow-[0_3px_0_#0f766e] active:translate-y-0.5 text-[9.5px] font-bold cursor-pointer"
                    >
                      Arrange 1 Sunflower (+${CROP_SELL_PRICES.sunflower}) [{cropInventory.sunflower} left]
                    </button>
                  )}
                  {cropInventory.sunflower > 1 && (
                    <button
                      onClick={() => sellSunflowersToFlorist(cropInventory.sunflower)}
                      className="px-3.5 py-1.5 rounded-full bg-[#fef08a] hover:bg-[#fde047] text-[#451a03] border-2 border-[#78350f] shadow-[0_3px_0_#78350f] text-[9.5px] font-bold cursor-pointer"
                    >
                      Arrange All ({cropInventory.sunflower})
                    </button>
                  )}
                  {cropInventory.sunflower === 0 && (
                    <button
                      onClick={() => testHarvestCrop('sunflower')}
                      className="px-3 py-1 rounded-full bg-[#fef3c7] hover:bg-[#fde68a] text-[#78350f] border-2 border-[#92400e] shadow-[0_2px_0_#92400e] text-[8.5px] font-bold cursor-pointer"
                    >
                      +1 Test Sunflower
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* WALKABLE PLAYER FARMER AVATAR                                    */}
        {/* ================================================================ */}
        <div
          style={{
            left: `${farmerPos.x}%`,
            top: `${farmerPos.y}%`,
            zIndex: Math.round(farmerPos.y),
          }}
          className="absolute -translate-x-1/2 -translate-y-full pointer-events-none flex flex-col items-center"
        >
          {customCharacterDataUrl && (
            <img
              src={isPlayerBlinking && customCharacterBlinkDataUrl ? customCharacterBlinkDataUrl : customCharacterDataUrl}
              alt="You"
              className={`w-14 h-20 sm:w-16 sm:h-24 object-contain drop-shadow-[0_5px_5px_rgba(0,0,0,0.5)] ${
                farmerPos.flip ? '-scale-x-100' : ''
              }`}
            />
          )}
          <span className="px-1.5 py-0.5 rounded-full bg-[#15803d] text-[#fffbeb] border border-[#86efac] text-[7.5px] font-bold -mt-1">
            YOU
          </span>
        </div>

        {/* ================================================================ */}
        {/* FRONT EXIT DOOR (BOTTOM CENTER)                                  */}
        {/* ================================================================ */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            if (isShopPopupOpenRef.current) return;
            sounds.playClick();
            closeTownBuilding();
          }}
          className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[14%] min-w-[116px] h-[9%] min-h-[44px] bg-[#451a03] hover:bg-[#78350f] border-t-4 border-x-4 border-[#2e1005] flex flex-col items-center justify-center gap-0.5 shadow-[0_-4px_12px_rgba(0,0,0,0.4)] z-[96] group cursor-pointer"
          title="Walk here or click to exit back to Honeybrook Town"
        >
          <div className="flex items-center gap-1.5 text-[#fde68a] text-[9.5px] font-bold">
            <DoorOpen className="w-3.5 h-3.5 text-[#86efac] group-hover:translate-x-0.5 transition-transform" />
            <span>EXIT DOOR</span>
          </div>
          <div className="w-16 h-1.5 rounded-full bg-[#b45309] border border-[#fde68a]/60" />
        </button>
      </div>
    </div>
  );
}
