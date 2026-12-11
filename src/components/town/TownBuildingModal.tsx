'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useGameState, CROP_SEED_CATALOG } from '@/context/GameStateContext';
import {
  SHOP_DIALOGUES,
  ShopBuildingId,
  formatDialogue,
} from '@/data/dialogues';
import GrandmaDialogueOverlay from '@/components/town/GrandmaDialogueOverlay';
import { sounds } from '@/utils/soundEffects';
import {
  ArrowLeft,
  X,
  MessageCircle,
  DoorOpen,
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

// Check if a player point (px, py in %) collides with any solid counter/fixture
function hitsAnyFixture(px: number, py: number, fixtures: CounterFixture[]): boolean {
  const padX = 2.5;
  const padY = 2.2;
  return fixtures.some(
    (f) =>
      px >= f.box.x1 - padX &&
      px <= f.box.x2 + padX &&
      py >= f.box.y1 - padY &&
      py <= f.box.y2 + padY
  );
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
    canCropGrow,
    buyCropSeed,
    testHarvestCrop,
    addTownMoney,
    hasFarmerRetired,
    drinkCoffee,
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

  const [activeSpeaker, setActiveSpeaker] = useState<'shopkeeper' | 'customer' | null>(null);
  const [grandmaDialogStep, setGrandmaDialogStep] = useState<number>(0);
  const [cookieGiven, setCookieGiven] = useState(false);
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

  const targetPosRef = useRef<{ x: number; y: number } | null>(null);
  const keysPressedRef = useRef<Set<string>>(new Set());
  const openedAtRef = useRef<number>(0);
  const lastStepSoundRef = useRef<number>(0);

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
      targetPosRef.current = null;
      keysPressedRef.current.clear();
      setActiveSpeaker(null);
    }
  }, [activeTownBuilding]);

  const isShop = Boolean(activeTownBuilding && activeTownBuilding !== 'grandma');
  const shopId = (isShop ? activeTownBuilding : 'bakery') as ShopBuildingId;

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
            name: 'OAKVALE GREEN GROCER',
            wallBg: '#dcfce7',
            wallAccent: '#bbf7d0',
            wainscotBg: '#166534',
            floorBg: '#a16207',
            floorTileBorder: '#713f12',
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
                  { src: '/assets/crops/produce_sunflower.png', alt: 'Flowers', active: count > 1 },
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
                  { src: '/assets/crops/produce_sunflower.png', alt: 'Flowers', active: count > 0 || cropInventory.sunflower > 0 },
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
                  { src: '/assets/crops/produce_sunflower.png', alt: 'Flower Special', active: count > 2 },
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
            counterBg: '#0f766e',
            counterTop: '#fef08a',
            counterBorder: '#134e4a',
            pillBg: '#0f766e',
            personSprite: '/assets/sprites/person_florist.png',
            stockCount: count,
            unitLabel: 'Bouquets Arranged',
            emblemSrc: '/assets/crops/produce_sunflower.png',
            fixtures: [
              {
                id: 'main_counter',
                label: 'Floral Wrapping Counter',
                box: { x1: 31, y1: 34, x2: 69, y2: 44 },
                items: Array.from({ length: 5 }).map((_, i) => ({
                  src: '/assets/crops/produce_sunflower.png',
                  alt: 'Sunflower Bouquet',
                  active: i < count,
                })),
              },
              {
                id: 'left_table',
                label: 'Sunlit Flower Stand',
                box: { x1: 12, y1: 52, x2: 27, y2: 66 },
                items: [
                  { src: '/assets/crops/produce_sunflower.png', alt: 'Giant Sunflower', active: count > 0 || cropInventory.sunflower > 0 },
                  { src: '/assets/crops/produce_sunflower.png', alt: 'Vase Display', active: count > 1 },
                ],
              },
              {
                id: 'right_table',
                label: 'Conservatory Bench',
                box: { x1: 73, y1: 52, x2: 88, y2: 66 },
                items: [
                  { src: '/assets/crops/produce_sunflower.png', alt: 'Bouquet', active: count > 0 },
                  { src: '/assets/crops/produce_sunflower.png', alt: 'Bouquet', active: count > 2 },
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
          return {
            name: 'OAKVALE FARM SUPPLY & SEEDS',
            wallBg: '#ffedd5',
            wallAccent: '#fed7aa',
            wainscotBg: '#7c2d12',
            floorBg: '#9a3412',
            floorTileBorder: '#5c2c16',
            counterBg: '#78350f',
            counterTop: '#fde68a',
            counterBorder: '#2e1005',
            pillBg: '#b45309',
            personSprite: '/assets/sprites/person_supply.png',
            stockCount: unlockedCount,
            unitLabel: 'Seeds Unlocked',
            emblemSrc: '/assets/crops/produce_wheat.png',
            fixtures: [
              {
                id: 'main_counter',
                label: 'Seed & Supply Counter',
                box: { x1: 31, y1: 34, x2: 69, y2: 44 },
                items: [
                  { src: '/assets/crops/produce_wheat.png', alt: 'Wheat Seeds', active: true },
                  { src: '/assets/crops/produce_corn.png', alt: 'Corn Seeds', active: true },
                  { src: '/assets/crops/produce_coffee.png', alt: 'Coffee Seeds', active: true },
                  { src: '/assets/crops/produce_sunflower.png', alt: 'Sunflower Seeds', active: true },
                ],
              },
              {
                id: 'left_table',
                label: 'Grain & Melon Crates',
                box: { x1: 12, y1: 52, x2: 27, y2: 66 },
                items: [
                  { src: '/assets/crops/produce_melon.png', alt: 'Melon Crate', active: true },
                  { src: '/assets/crops/produce_rice.png', alt: 'Rice Crate', active: true },
                ],
              },
              {
                id: 'right_table',
                label: 'Roast & Grain Sample Bin',
                box: { x1: 73, y1: 52, x2: 88, y2: 66 },
                items: [
                  { src: '/assets/crops/produce_coffee.png', alt: 'Coffee Sample', active: true },
                  { src: '/assets/crops/produce_wheat.png', alt: 'Wheat Bundle', active: true },
                ],
              },
            ],
          };
        }
      }
    },
    [townFoodSupply, cropInventory, ownedSeeds, cropPlots]
  );

  const theme = buildShopTheme(shopId);

  // Keyboard (WASD / Arrow Keys) & click-to-walk movement loop inside the shop
  useEffect(() => {
    if (!isShop) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        e.preventDefault();
        keysPressedRef.current.add(k);
        targetPosRef.current = null;
      } else if (k === 'escape') {
        closeTownBuilding();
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
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const keys = keysPressedRef.current;
      let vx = 0;
      let vy = 0;
      if (keys.has('a') || keys.has('arrowleft')) vx -= 1;
      if (keys.has('d') || keys.has('arrowright')) vx += 1;
      if (keys.has('w') || keys.has('arrowup')) vy -= 1;
      if (keys.has('s') || keys.has('arrowdown')) vy += 1;

      const cur = farmerPosRef.current;
      let nextX = cur.x;
      let nextY = cur.y;
      let flip = cur.flip;
      let moved = false;

      const speed = 28; // % per second

      if (vx !== 0 || vy !== 0) {
        const len = Math.hypot(vx, vy);
        nextX += (vx / len) * speed * dt;
        nextY += (vy / len) * speed * dt;
        if (vx < 0) flip = true;
        if (vx > 0) flip = false;
        moved = true;
      } else if (targetPosRef.current) {
        const dx = targetPosRef.current.x - cur.x;
        const dy = targetPosRef.current.y - cur.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 1.2) {
          targetPosRef.current = null;
        } else {
          nextX += (dx / dist) * speed * dt;
          nextY += (dy / dist) * speed * dt;
          if (dx < -0.2) flip = true;
          if (dx > 0.2) flip = false;
          moved = true;
        }
      }

      if (moved) {
        // Wall boundaries (left: 6%, right: 94%, top wall: 29%, bottom wall: 89% except doorway!)
        const inDoorwayX = nextX >= 45 && nextX <= 55;
        const maxY = inDoorwayX ? 94 : 89;
        nextX = Math.max(6, Math.min(94, nextX));
        nextY = Math.max(29, Math.min(maxY, nextY));

        // Slide along counters/fixtures cleanly
        let finalX = cur.x;
        let finalY = cur.y;
        if (!hitsAnyFixture(nextX, cur.y, theme.fixtures)) {
          finalX = nextX;
        }
        if (!hitsAnyFixture(finalX, nextY, theme.fixtures)) {
          finalY = nextY;
        }

        if (finalX !== cur.x || finalY !== cur.y || flip !== cur.flip) {
          const updated = { x: finalX, y: finalY, flip };
          farmerPosRef.current = updated;
          setFarmerPos(updated);

          if (now - lastStepSoundRef.current > 260) {
            lastStepSoundRef.current = now;
            sounds.playStep('town');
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
  }, [isShop, closeTownBuilding, theme.fixtures]);

  if (!activeTownBuilding) return null;

  // ============================================================================
  // 1. GRANDMA EVELYN: STAYS RIGHT WHERE SHE IS IN OAKVALE TOWN
  // ============================================================================
  if (activeTownBuilding === 'grandma') {
    return (
      <GrandmaDialogueOverlay
        hasFarmerRetired={hasFarmerRetired}
        grandmaDialogStep={grandmaDialogStep}
        onNextStep={(totalLines) => setGrandmaDialogStep((prev) => (prev + 1) % totalLines)}
        grandmaScreenPos={grandmaScreenPos}
        cookieGiven={cookieGiven}
        onTakeCookie={() => {
          setCookieGiven(true);
          addTownMoney(15);
        }}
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
  const customerText = formatDialogue(
    isEmpty ? dialogueEntry.customerEmpty : dialogueEntry.customerStocked,
    { count: theme.stockCount, cash: townMoney }
  );

  // Click-to-walk on the floor
  const handleFloorClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * 100;
    const clickY = ((e.clientY - rect.top) / rect.height) * 100;
    targetPosRef.current = {
      x: Math.max(6, Math.min(94, clickX)),
      y: Math.max(29, Math.min(91, clickY)),
    };
  };

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className="fixed top-[48px] inset-x-0 bottom-0 z-30 bg-[#140702] flex flex-col select-none font-pixel overflow-hidden animate-in fade-in duration-150"
    >
      {/* Top Interior Room Header Bar */}
      <div className="bg-[#2e1005] border-b-4 border-[#140702] px-4 py-2 flex items-center justify-between text-[#fffbeb] z-20">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              sounds.playClick();
              closeTownBuilding();
            }}
            className="pixel-btn flex items-center gap-1.5 px-3 py-1.5 bg-[#b45309] hover:bg-[#92400e] text-[#fffbeb] border-2 border-[#fde68a] text-[10px] font-bold shadow-md"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#fde68a]" />
            <span>EXIT TO TOWN</span>
          </button>

          <div>
            <h2 className="text-xs sm:text-sm font-bold text-[#fde68a] tracking-wide flex items-center gap-2">
              <img src={theme.emblemSrc} alt="" className="w-4 h-4 object-contain" />
              <span>{theme.name}</span>
            </h2>
            <p className="text-[9px] text-[#fed7aa]">
              Move with <strong className="text-[#fde68a]">WASD / Arrows</strong> or{' '}
              <strong className="text-[#fde68a]">Click Floor</strong> • Walk to the{' '}
              <strong className="text-[#86efac]">Exit Door</strong> to leave
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {shopId !== 'farm_supply' && (
            <div
              className={`px-3 py-1 border-2 text-[10px] font-bold flex items-center gap-2 ${
                isEmpty
                  ? 'bg-[#7f1d1d] border-[#fca5a5] text-[#fecaca]'
                  : 'bg-[#14532d] border-[#86efac] text-[#bbf7d0]'
              }`}
            >
              <span>
                {isEmpty
                  ? `⚠️ EMPTY (0 ${theme.unitLabel})`
                  : `✓ STOCKED: ${theme.stockCount} ${theme.unitLabel}`}
              </span>
            </div>
          )}
          <div className="px-3 py-1 bg-[#451a03] border-2 border-[#fde68a] text-[#86efac] text-[10px] font-bold">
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
          backgroundImage: `
            linear-gradient(to right, ${theme.floorTileBorder}33 2px, transparent 2px),
            linear-gradient(to bottom, ${theme.floorTileBorder}33 2px, transparent 2px)
          `,
          backgroundSize: '48px 48px',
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
          <div className="flex-1 flex items-end justify-between px-10 sm:px-14 pb-0.5">
            {/* Left Illustrated Window */}
            <img
              src="/assets/interiors/shop_window.png"
              alt="Shop Window"
              className="w-24 h-28 sm:w-28 sm:h-32 object-contain drop-shadow-[0_4px_4px_rgba(0,0,0,0.35)] translate-y-2"
            />

            {/* Integrated Center Shop Crest */}
            <div className="self-start mt-3 px-5 py-1.5 bg-[#2e1005]/90 border-2 border-[#fde68a] text-[#fde68a] text-[10px] font-bold tracking-widest shadow-lg flex items-center gap-2">
              <img src={theme.emblemSrc} alt="" className="w-5 h-5 object-contain" />
              <span>{theme.name}</span>
            </div>

            {/* Right Illustrated Window */}
            <img
              src="/assets/interiors/shop_window.png"
              alt="Shop Window"
              className="w-24 h-28 sm:w-28 sm:h-32 object-contain drop-shadow-[0_4px_4px_rgba(0,0,0,0.35)] translate-y-2"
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
          className="absolute top-0 bottom-0 left-0 w-[3.5%] border-r-4 pointer-events-none z-10"
          style={{
            backgroundColor: theme.wainscotBg,
            borderColor: theme.counterBorder,
          }}
        />

        {/* RIGHT EDGE WALL */}
        <div
          className="absolute top-0 bottom-0 right-0 w-[3.5%] border-l-4 pointer-events-none z-10"
          style={{
            backgroundColor: theme.wainscotBg,
            borderColor: theme.counterBorder,
          }}
        />

        {/* BOTTOM EDGE WALL (Left & Right segments framing the center Exit Door) */}
        <div
          className="absolute bottom-0 left-0 w-[43%] h-[6.5%] border-t-4 pointer-events-none z-10"
          style={{
            backgroundColor: theme.wainscotBg,
            borderColor: theme.counterBorder,
          }}
        />
        <div
          className="absolute bottom-0 right-0 w-[43%] h-[6.5%] border-t-4 pointer-events-none z-10"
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
                if (isMain) {
                  sounds.playClick();
                  setActiveSpeaker('shopkeeper');
                }
              }}
              style={{
                left: leftPct,
                top: topPct,
                width: widthPct,
                height: heightPct,
              }}
              className="absolute flex flex-col items-center justify-end z-10"
              title={fixture.label}
            >
              {/* Generated Pixel-Art Counter / Shelf Image */}
              <img
                src={
                  isMain
                    ? '/assets/interiors/shop_counter_wood.png'
                    : '/assets/interiors/shop_shelf_produce.png'
                }
                alt={fixture.label}
                className="w-full h-full object-fill drop-shadow-[0_6px_6px_rgba(0,0,0,0.45)] pointer-events-none"
              />

              {/* Generated Produce Items Displayed on the Counter / Shelf */}
              <div className="absolute inset-x-2 top-[10%] h-[58%] flex items-center justify-around pointer-events-none">
                {fixture.items.map((item, idx) => (
                  <div
                    key={idx}
                    className={`w-7 h-7 sm:w-9 sm:h-9 rounded flex items-center justify-center ${
                      item.active ? '' : 'opacity-25'
                    }`}
                  >
                    {item.active ? (
                      <img
                        src={item.src}
                        alt={item.alt}
                        className="w-7 h-7 sm:w-8 sm:h-8 object-contain drop-shadow-[0_2px_2px_rgba(0,0,0,0.6)]"
                      />
                    ) : (
                      <span className="text-[9px] text-[#3b200d] font-bold">•</span>
                    )}
                  </div>
                ))}
              </div>

              {/* Subtle Wood Plaque Label */}
              <span className="absolute -bottom-2.5 px-2 py-0.5 rounded bg-[#2e1005]/90 border border-[#fde68a]/60 text-[7px] sm:text-[7.5px] font-bold text-[#fde68a] tracking-wide whitespace-nowrap pointer-events-none">
                {fixture.label}
              </span>
            </div>
          );
        })}

        {/* ================================================================ */}
        {/* SHOPKEEPER (BEHIND MAIN COUNTER)                                 */}
        {/* ================================================================ */}
        <div
          onClick={(e) => {
            e.stopPropagation();
            sounds.playClick();
            setActiveSpeaker((prev) => (prev === 'shopkeeper' ? null : 'shopkeeper'));
          }}
          style={{ left: '50%', top: '35%' }}
          className="absolute -translate-x-1/2 -translate-y-full flex flex-col items-center cursor-pointer group z-10"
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
          <span className="px-2 py-0.5 rounded-full bg-[#2e1005] text-[#fde68a] border border-[#fde68a] text-[8px] font-bold -mt-1">
            {dialogueEntry.shopkeeperName}
          </span>
        </div>

        {/* ================================================================ */}
        {/* SHOPKEEPER SPEECH BUBBLE + SELL/BUY ACTIONS                      */}
        {/* ============================================================================ */}
        {activeSpeaker === 'shopkeeper' && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute left-1/2 -translate-x-1/2 top-[18%] z-30 w-[315px] sm:w-[390px] flex flex-col items-center animate-in zoom-in-95 duration-150"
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
                      🥖 Bake 1 Wheat (+$15) [{cropInventory.wheat} left]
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
                      ☕ Brew 1 Coffee (+$18) [{cropInventory.coffee_beans} left]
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
                    onClick={() => drinkCoffee(true)}
                    className="px-3.5 py-1.5 rounded-full bg-[#fed7aa] hover:bg-[#fdba74] text-[#431407] border-2 border-[#9a3412] shadow-[0_3px_0_#9a3412] active:translate-y-0.5 text-[9.5px] font-bold cursor-pointer"
                    title="Gives 2x walking speed for 2 minutes!"
                  >
                    {cropInventory.coffee_beans >= 1
                      ? '⚡ Drink Coffee (2x Speed 2m)'
                      : '⚡ Buy & Drink Espresso ($10 • 2x Speed 2m)'}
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
                      🌽 Stock Corn (+$12)
                    </button>
                  )}
                  {cropInventory.apple >= 1 && (
                    <button
                      onClick={() => sellProduceToGrocer('apple', 1)}
                      className="px-3 py-1.5 rounded-full bg-[#bbf7d0] hover:bg-[#86efac] text-[#052e16] border-2 border-[#14532d] shadow-[0_3px_0_#14532d] text-[9px] font-bold cursor-pointer"
                    >
                      🍎 Stock Apples (+$14)
                    </button>
                  )}
                  {cropInventory.sunflower >= 1 && (
                    <button
                      onClick={() => sellProduceToGrocer('sunflower', 1)}
                      className="px-3 py-1.5 rounded-full bg-[#bbf7d0] hover:bg-[#86efac] text-[#052e16] border-2 border-[#14532d] shadow-[0_3px_0_#14532d] text-[9px] font-bold cursor-pointer"
                    >
                      🌻 Stock Flowers (+$12)
                    </button>
                  )}
                  {cropInventory.corn === 0 && cropInventory.apple === 0 && cropInventory.sunflower === 0 && (
                    <button
                      onClick={() => {
                        testHarvestCrop('corn');
                        testHarvestCrop('apple');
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
                  {cropInventory.corn >= 1 && (
                    <button
                      onClick={() => sellToDiner('corn', 1)}
                      className="px-3 py-1.5 rounded-full bg-[#fecaca] hover:bg-[#fca5a5] text-[#7f1d1d] border-2 border-[#7f1d1d] shadow-[0_3px_0_#7f1d1d] text-[9px] font-bold cursor-pointer"
                    >
                      🌽 Cook Corn (+$14)
                    </button>
                  )}
                  {cropInventory.apple >= 1 && (
                    <button
                      onClick={() => sellToDiner('apple', 1)}
                      className="px-3 py-1.5 rounded-full bg-[#fecaca] hover:bg-[#fca5a5] text-[#7f1d1d] border-2 border-[#7f1d1d] shadow-[0_3px_0_#7f1d1d] text-[9px] font-bold cursor-pointer"
                    >
                      🍎 Bake Apples (+$16)
                    </button>
                  )}
                  {cropInventory.sunflower >= 1 && (
                    <button
                      onClick={() => sellToDiner('sunflower', 1)}
                      className="px-3 py-1.5 rounded-full bg-[#fecaca] hover:bg-[#fca5a5] text-[#7f1d1d] border-2 border-[#7f1d1d] shadow-[0_3px_0_#7f1d1d] text-[9px] font-bold cursor-pointer"
                    >
                      🌻 Flowers (+$13)
                    </button>
                  )}
                  {cropInventory.wheat >= 1 && (
                    <button
                      onClick={() => sellToDiner('wheat', 1)}
                      className="px-3 py-1.5 rounded-full bg-[#fecaca] hover:bg-[#fca5a5] text-[#7f1d1d] border-2 border-[#7f1d1d] shadow-[0_3px_0_#7f1d1d] text-[9px] font-bold cursor-pointer"
                    >
                      🌾 Cook Wheat (+$15)
                    </button>
                  )}
                  {cropInventory.corn === 0 &&
                    cropInventory.apple === 0 &&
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
                      🌻 Arrange 1 Sunflower (+$16) [{cropInventory.sunflower} left]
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

              {shopId === 'farm_supply' &&
                CROP_SEED_CATALOG.filter(
                  (seed) => !ownedSeeds[seed.biome] && !cropPlots[seed.biome]?.planted
                ).map((seed) => {
                  const isUnlocked = canCropGrow(seed.precedingBiome);
                  const canAfford = townMoney >= seed.cost;
                  const isBuyable = isUnlocked && canAfford;
                  return (
                    <button
                      key={seed.id}
                      onClick={() => buyCropSeed(seed.biome)}
                      disabled={!isBuyable}
                      className={`px-3 py-1.5 rounded-full border-2 text-[9px] font-bold ${
                        isBuyable
                          ? 'bg-[#bbf7d0] hover:bg-[#86efac] text-[#052e16] border-[#14532d] shadow-[0_3px_0_#14532d] cursor-pointer'
                          : 'bg-[#e7e5e4] text-[#78716c] border-[#a8a29e] cursor-not-allowed'
                      }`}
                    >
                      {isUnlocked
                        ? `${seed.icon} Buy ${seed.name} ($${seed.cost})`
                        : `🔒 ${seed.name} (Grow ${seed.precedingCropName} first)`}
                    </button>
                  );
                })}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TOWN CUSTOMER (LEO)                                              */}
        {/* ================================================================ */}
        <div
          onClick={(e) => {
            e.stopPropagation();
            sounds.playClick();
            setActiveSpeaker((prev) => (prev === 'customer' ? null : 'customer'));
          }}
          style={{ left: '84%', top: '82%' }}
          className="absolute -translate-x-1/2 -translate-y-full flex flex-col items-center cursor-pointer group z-20"
        >
          {activeSpeaker !== 'customer' && (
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

          {activeSpeaker === 'customer' && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="mb-2 w-60 bg-[#fffdf4] text-[#3b200d] rounded-[20px] border-[3px] border-[#5c2c16] px-4 pt-4 pb-3 shadow-[0_5px_0_rgba(62,26,6,0.32)] text-[10px] leading-snug relative animate-in zoom-in-95"
            >
              <div className="absolute -top-3 left-4 px-2.5 py-0.5 rounded-full bg-[#0284c7] text-white border-2 border-[#3b200d] text-[8.5px] font-bold">
                {dialogueEntry.customerName}
              </div>
              <button
                onClick={() => setActiveSpeaker(null)}
                className="absolute top-2 right-2.5 w-4 h-4 rounded-full bg-[#f5e6c8] hover:bg-[#fca5a5] text-[#5c2c16] flex items-center justify-center"
              >
                <X className="w-2.5 h-2.5" />
              </button>
              &ldquo;{customerText}&rdquo;
              <div
                className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-0 h-0"
                style={{
                  borderLeft: '9px solid transparent',
                  borderRight: '9px solid transparent',
                  borderTop: '12px solid #5c2c16',
                }}
              />
              <div
                className="absolute -bottom-[9px] left-1/2 -translate-x-1/2 w-0 h-0"
                style={{
                  borderLeft: '7px solid transparent',
                  borderRight: '7px solid transparent',
                  borderTop: '9px solid #fffdf4',
                }}
              />
            </div>
          )}

          <img
            src="/assets/sprites/person_customer.png"
            alt={dialogueEntry.customerName}
            className="w-16 h-24 object-contain drop-shadow-[0_4px_4px_rgba(0,0,0,0.45)] group-hover:scale-105 transition-transform"
          />
          <span className="px-2 py-0.5 rounded-full bg-[#1e293b] text-[#bae6fd] border border-[#7dd3fc] text-[8px] font-bold -mt-1">
            {dialogueEntry.customerName}
          </span>
        </div>

        {/* ================================================================ */}
        {/* WALKABLE PLAYER FARMER AVATAR                                    */}
        {/* ================================================================ */}
        <div
          style={{
            left: `${farmerPos.x}%`,
            top: `${farmerPos.y}%`,
          }}
          className="absolute -translate-x-1/2 -translate-y-full pointer-events-none z-20 flex flex-col items-center"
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
            sounds.playClick();
            closeTownBuilding();
          }}
          className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[14%] min-w-[116px] h-[9%] min-h-[44px] bg-[#451a03] hover:bg-[#78350f] border-t-4 border-x-4 border-[#2e1005] flex flex-col items-center justify-center gap-0.5 shadow-[0_-4px_12px_rgba(0,0,0,0.4)] z-20 group cursor-pointer"
          title="Walk here or click to exit back to Oakvale Town"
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
