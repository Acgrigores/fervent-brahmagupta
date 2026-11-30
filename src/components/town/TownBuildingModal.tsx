'use client';

import React, { useState, useEffect } from 'react';
import { useGameState, CROP_SEED_CATALOG } from '@/context/GameStateContext';
import { sounds } from '@/utils/soundEffects';
import {
  ArrowLeft,
  X,
  MessageCircle,
  DoorOpen,
} from 'lucide-react';

export default function TownBuildingModal() {
  const {
    activeTownBuilding,
    closeTownBuilding,
    townMoney,
    cropInventory,
    townFoodSupply,
    townFoodSupplyPercent,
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
  } = useGameState();

  const [activeSpeaker, setActiveSpeaker] = useState<'shopkeeper' | 'customer' | null>(null);
  const [grandmaDialogStep, setGrandmaDialogStep] = useState<number>(0);
  const [cookieGiven, setCookieGiven] = useState(false);
  const [grandmaScreenPos, setGrandmaScreenPos] = useState<{ x: number; y: number }>({
    x: 980,
    y: 250,
  });

  const [farmerPos, setFarmerPos] = useState<{ x: number; y: number; flip: boolean }>({
    x: 42,
    y: 78,
    flip: false,
  });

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
    } else if (activeTownBuilding) {
      setFarmerPos({ x: 38, y: 78, flip: false });
      setActiveSpeaker(null);
    }
  }, [activeTownBuilding]);

  if (!activeTownBuilding) return null;

  // Grandma dialogue focused purely on Oakvale Town & her stories (no instructions telling the user where to go!)
  const grandmaDialogues = [
    "Oh, hello dearie! It's so lovely to see a friendly face in Oakvale. Look how quiet our little street has been—not a single warm loaf in Pierre's bakery window yet.",
    "I still remember when the aroma of fresh winter-wheat bread and roasted Canopy coffee drifted down Main Street every morning. Everyone used to gather by the fountain!",
    "Oh! I almost forgot—I baked one last batch of oatmeal cookies with the very last bit of flour in my pantry. Would you like one, sweetheart?",
    "Whenever the shops have fresh wheat, coffee beans, corn, melons, rice, and sunflowers again, Oakvale will be bustling like old times!",
  ];

  // ============================================================================
  // 1. GRANDMA EVELYN: STAYS RIGHT WHERE SHE IS IN OAKVALE TOWN
  // Classic rounded game speech bubble anchored directly above her, with
  // external action popups (like "Take Cookie") that vanish once completed!
  // ============================================================================
  if (activeTownBuilding === 'grandma') {
    const clampedLeft = `clamp(16px, calc(${grandmaScreenPos.x}px - 175px), calc(100vw - 366px))`;
    const clampedTop = `clamp(64px, calc(${grandmaScreenPos.y}px - 185px), calc(100vh - 230px))`;

    return (
      <div className="fixed inset-0 z-40 pointer-events-none font-pixel">
        <div
          style={{ left: clampedLeft, top: clampedTop }}
          className="pointer-events-auto fixed w-[340px] sm:w-[355px] flex flex-col items-center animate-in fade-in zoom-in-95 duration-150"
        >
          {/* Classic Rounded Game Speech Bubble */}
          <div className="relative w-full bg-[#fffdf4] text-[#3b200d] rounded-[26px] border-[3px] border-[#5c2c16] px-5 pt-5 pb-4 shadow-[0_6px_0_rgba(62,26,6,0.32)]">
            {/* Rounded Name Pill tucked on top-left edge (classic cozy RPG style) */}
            <div className="absolute -top-3.5 left-5 px-3 py-0.5 rounded-full bg-[#7e22ce] text-[#fffbeb] border-2 border-[#3b200d] text-[9.5px] font-bold shadow-sm">
              Grandma Evelyn
            </div>

            {/* Subtle Close Button */}
            <button
              onClick={() => {
                sounds.playClick();
                closeTownBuilding();
              }}
              className="absolute top-2.5 right-3 w-5 h-5 rounded-full bg-[#f5e6c8] hover:bg-[#fca5a5] text-[#5c2c16] flex items-center justify-center transition-colors"
              title="Close"
            >
              <X className="w-3 h-3" />
            </button>

            <p className="text-[11px] leading-relaxed text-[#3b200d] pr-3">
              &ldquo;{grandmaDialogues[grandmaDialogStep]}&rdquo;
            </p>

            {/* Minimal Next Indicator inside the bubble */}
            <div className="mt-2 flex justify-end">
              <button
                onClick={() => {
                  sounds.playClick();
                  setGrandmaDialogStep((prev) => (prev + 1) % grandmaDialogues.length);
                }}
                className="text-[9.5px] font-bold text-[#7e22ce] hover:text-[#581c87] flex items-center gap-1 cursor-pointer animate-pulse"
              >
                <span>Next</span>
                <span>▸</span>
              </button>
            </div>

            {/* Classic Speech Bubble Pointer Tail */}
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

          {/* External Action Popup OUTSIDE the bubble (appears when talking, goes away once completed!) */}
          {!cookieGiven && grandmaDialogStep >= 1 && (
            <button
              onClick={() => {
                sounds.playCoin();
                setCookieGiven(true);
                addTownMoney(15);
              }}
              className="mt-5 px-4 py-1.5 rounded-full bg-[#fef08a] hover:bg-[#fde047] text-[#451a03] border-2 border-[#5c2c16] shadow-[0_3px_0_#5c2c16] active:translate-y-0.5 text-[10px] font-bold flex items-center gap-1.5 animate-bounce cursor-pointer"
            >
              <span>🍪</span>
              <span>Take Cookie (+$15)</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  // Move player inside the shop interior floor when clicking the floor
  const handleFloorClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * 100;
    const clickY = ((e.clientY - rect.top) / rect.height) * 100;
    const clampedX = Math.max(14, Math.min(86, clickX));
    const clampedY = Math.max(60, Math.min(88, clickY));
    sounds.playStep('town');
    setFarmerPos((prev) => ({
      x: clampedX,
      y: clampedY,
      flip: clampedX < prev.x,
    }));
  };

  // ============================================================================
  // 2. ENTERABLE SHOP INTERIORS (BAKERY, COFFEE SHOP, GROCER, DINER, FARM SUPPLY)
  // ============================================================================
  const shopThemes: Record<
    Exclude<typeof activeTownBuilding, 'grandma'>,
    {
      name: string;
      personName: string;
      personRole: string;
      personSprite: string;
      pillBg: string;
      wallBg: string;
      wallStripe: string;
      floorBg: string;
      counterBg: string;
      counterBorder: string;
      stockCount: number;
      unitLabel: string;
      customerQuoteEmpty: string;
      customerQuoteStocked: string;
    }
  > = {
    bakery: {
      name: "PIERRE'S ARTISAN BAKERY",
      personName: 'Baker Pierre',
      personRole: 'Master Boulanger',
      personSprite: '/assets/sprites/person_baker.png',
      pillBg: '#9a3412',
      wallBg: '#fde68a',
      wallStripe: '#fcd34d',
      floorBg: '#b45309',
      counterBg: '#78350f',
      counterBorder: '#451a03',
      stockCount: townFoodSupply.breadBaked,
      unitLabel: 'Loaves Baked',
      customerQuoteEmpty: "I came in hoping for a warm baguette, but every single shelf is empty!",
      customerQuoteStocked: "Mmm! The smell of Pierre's fresh golden winter-wheat bread fills the whole street!",
    },
    coffee_shop: {
      name: 'CANOPY ROASTERS COFFEE SHOP',
      personName: 'Barista Maya',
      personRole: 'Head Roaster',
      personSprite: '/assets/sprites/person_barista.png',
      pillBg: '#451a03',
      wallBg: '#9a3412',
      wallStripe: '#7c2d12',
      floorBg: '#451a03',
      counterBg: '#292524',
      counterBorder: '#1c1917',
      stockCount: townFoodSupply.coffeeBrewed,
      unitLabel: 'Cups Brewed',
      customerQuoteEmpty: "No coffee beans in the hopper... Oakvale mornings are tough without espresso!",
      customerQuoteStocked: "This shade-grown Canopy Coffee is the smoothest roast I've ever tasted!",
    },
    grocer: {
      name: 'OAKVALE GREEN GROCER',
      personName: 'Grocer Arthur',
      personRole: 'Market Keeper',
      personSprite: '/assets/sprites/person_grocer.png',
      pillBg: '#15803d',
      wallBg: '#dcfce7',
      wallStripe: '#bbf7d0',
      floorBg: '#166534',
      counterBg: '#14532d',
      counterBorder: '#052e16',
      stockCount: townFoodSupply.groceriesStocked,
      unitLabel: 'Crates Stocked',
      customerQuoteEmpty: "Look at these wooden crates—not an ear of corn or melon in sight!",
      customerQuoteStocked: "Fresh sweet corn, crisp melons, and tidal rice! My market basket is full again!",
    },
    diner: {
      name: "ROSIE'S SUNSHINE DINER",
      personName: 'Chef Rosie',
      personRole: 'Diner Cook',
      personSprite: '/assets/sprites/person_diner.png',
      pillBg: '#dc2626',
      wallBg: '#67e8f9',
      wallStripe: '#22d3ee',
      floorBg: '#1e293b',
      counterBg: '#dc2626',
      counterBorder: '#7f1d1d',
      stockCount: townFoodSupply.mealsServed,
      unitLabel: 'Meals Served',
      customerQuoteEmpty: "The booths are clean, but the kitchen grill has zero ingredients to cook!",
      customerQuoteStocked: "Hot corn chowder, steamed rice bowls, and sunflower specials—Rosie's Diner is back!",
    },
    florist: {
      name: "FLORA'S SUNNY CONSERVATORY & FLORIST",
      personName: 'Florist Flora',
      personRole: 'Master Florist',
      personSprite: '/assets/sprites/person_florist.png',
      pillBg: '#0f766e',
      wallBg: '#ccfbf1',
      wallStripe: '#99f6e4',
      floorBg: '#115e59',
      counterBg: '#0f766e',
      counterBorder: '#134e4a',
      stockCount: townFoodSupply.flowersSold || 0,
      unitLabel: 'Bouquets Arranged',
      customerQuoteEmpty: "Every ceramic flower vase in Flora's shop is completely empty!",
      customerQuoteStocked: "Bright golden Giant Sunflowers everywhere! This conservatory smells like sunshine!",
    },
    farm_supply: {
      name: 'OAKVALE FARM SUPPLY & SEEDS',
      personName: 'Shopkeeper Hank',
      personRole: 'Seed Merchant',
      personSprite: '/assets/sprites/person_supply.png',
      pillBg: '#b45309',
      wallBg: '#fed7aa',
      wallStripe: '#fdba74',
      floorBg: '#5c2c16',
      counterBg: '#78350f',
      counterBorder: '#2e1005',
      stockCount: CROP_SEED_CATALOG.filter((s) => ownedSeeds[s.biome] || cropPlots[s.biome]?.planted).length,
      unitLabel: 'Seeds Unlocked',
      customerQuoteEmpty: "Hank sells seeds for each new crop as your farm grows!",
      customerQuoteStocked: "With new seeds planted on the farm, new biome paths will open up!",
    },
  };

  const theme = shopThemes[activeTownBuilding];
  const isEmpty = activeTownBuilding !== 'farm_supply' && theme.stockCount === 0;

  return (
    <div className="fixed top-[48px] inset-x-0 bottom-0 z-30 bg-[#1c1917] flex flex-col select-none font-pixel overflow-hidden animate-in fade-in duration-150">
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
            <h2 className="text-xs sm:text-sm font-bold text-[#fde68a] tracking-wide">
              {theme.name}
            </h2>
            <p className="text-[9px] text-[#fed7aa]">
              Click <strong className="text-[#86efac]">{theme.personName}</strong> to talk • Click floor to walk
            </p>
          </div>
        </div>

        {/* Live Shop Stock Indicator */}
        <div className="flex items-center gap-3">
          {activeTownBuilding !== 'farm_supply' && (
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
      {/* INTERACTIVE SHOP INTERIOR ROOM CANVAS                                */}
      {/* ==================================================================== */}
      <div
        onClick={handleFloorClick}
        className="relative flex-1 w-full h-full overflow-hidden flex flex-col cursor-pointer"
      >
        {/* 1. BACK WALL OF THE SHOP */}
        <div
          className="relative w-full h-[56%] border-b-8 border-[#2e1005] flex flex-col justify-between p-4 sm:px-10"
          style={{
            backgroundColor: theme.wallBg,
            backgroundImage: `repeating-linear-gradient(90deg, ${theme.wallBg} 0px, ${theme.wallBg} 36px, ${theme.wallStripe} 36px, ${theme.wallStripe} 72px)`,
          }}
        >
          {/* Windows & Hanging Pendant Lights */}
          <div className="flex items-start justify-between w-full pointer-events-none">
            <div className="w-28 sm:w-36 h-20 bg-[#bae6fd] border-4 border-[#451a03] shadow-inner relative overflow-hidden hidden sm:block">
              <div className="absolute bottom-0 inset-x-0 h-7 bg-[#4ade80]" />
              <div className="absolute inset-y-0 left-1/2 w-1 bg-[#451a03]" />
              <div className="absolute inset-x-0 top-1/2 h-1 bg-[#451a03]" />
            </div>

            <div className="flex items-center justify-around flex-1 max-w-lg mx-auto">
              {[1, 2, 3].map((lamp) => (
                <div key={lamp} className="flex flex-col items-center">
                  <div className="w-1 h-6 bg-[#2e1005]" />
                  <div className="w-8 h-4 bg-[#2e1005] rounded-t-full" />
                  <div className="w-5 h-3 bg-[#fde047] rounded-b-full shadow-[0_6px_18px_#fde047]" />
                </div>
              ))}
            </div>

            <div className="w-28 sm:w-36 h-20 bg-[#bae6fd] border-4 border-[#451a03] shadow-inner relative overflow-hidden hidden sm:block">
              <div className="absolute bottom-0 inset-x-0 h-7 bg-[#4ade80]" />
              <div className="absolute inset-y-0 left-1/2 w-1 bg-[#451a03]" />
              <div className="absolute inset-x-0 top-1/2 h-1 bg-[#451a03]" />
            </div>
          </div>

          {/* SHOP-SPECIFIC SHELVES, OVENS, CRATES & DISPLAYS (EMPTY -> FULL!) */}
          <div
            onClick={(e) => {
              e.stopPropagation();
              sounds.playClick();
              setActiveSpeaker('shopkeeper');
            }}
            className="w-full max-w-5xl mx-auto mb-1"
            title={`Click shelves or ${theme.personName}`}
          >
            {activeTownBuilding === 'bakery' && (
              <div className="grid grid-cols-12 gap-4 items-end">
                <div className="col-span-4 bg-[#7c2d12] border-4 border-[#2e1005] p-3 shadow-lg flex flex-col items-center">
                  <div className="text-[9px] font-bold text-[#fed7aa] mb-1 uppercase">
                    Wood-Fired Brick Oven
                  </div>
                  <div
                    className={`w-full h-20 rounded-t-full border-4 border-[#2e1005] flex flex-col items-center justify-center transition-all ${
                      townFoodSupply.breadBaked > 0
                        ? 'bg-gradient-to-t from-[#ea580c] via-[#f97316] to-[#fde047] shadow-[inset_0_0_20px_#ef4444]'
                        : 'bg-[#1c1917]'
                    }`}
                  >
                    {townFoodSupply.breadBaked > 0 ? (
                      <>
                        <img
                          src="/assets/crops/produce_bread.png"
                          alt="Baking Bread"
                          className="w-11 h-11 object-contain animate-pulse"
                        />
                        <span className="text-[8px] font-bold text-[#2e1005] bg-[#fde047] px-1">
                          🔥 BAKING FRESH LOAVES
                        </span>
                      </>
                    ) : (
                      <span className="text-[8.5px] text-[#a8a29e] font-bold text-center px-2">
                        OVEN COLD &amp; EMPTY
                      </span>
                    )}
                  </div>
                </div>

                <div className="col-span-8 bg-[#78350f] border-4 border-[#2e1005] p-3 shadow-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[9.5px] font-bold text-[#fde68a]">
                      🥖 BAKERY DISPLAY SHELVES ({townFoodSupply.breadBaked} Loaves)
                    </span>
                    <span className="text-[8.5px] text-[#fed7aa]">
                      {townFoodSupply.breadBaked === 0 ? 'All racks bare!' : 'Filling with fresh bread!'}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-2 bg-[#451a03] p-2 border-2 border-[#2e1005]">
                    {Array.from({ length: 8 }).map((_, idx) => {
                      const isFilled = idx < townFoodSupply.breadBaked;
                      return (
                        <div
                          key={idx}
                          className={`h-14 border-b-4 flex flex-col items-center justify-center transition-all ${
                            isFilled
                              ? 'bg-[#92400e] border-[#fde68a]'
                              : 'bg-[#292524]/70 border-[#57534e] border-dashed'
                          }`}
                        >
                          {isFilled ? (
                            <img
                              src="/assets/crops/produce_bread.png"
                              alt="Fresh Bread Loaf"
                              className="w-11 h-11 object-contain drop-shadow animate-in zoom-in duration-200"
                            />
                          ) : (
                            <span className="text-[7.5px] text-[#a8a29e] uppercase">
                              Empty
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {activeTownBuilding === 'coffee_shop' && (
              <div className="grid grid-cols-12 gap-4 items-end">
                <div className="col-span-4 bg-[#292524] border-4 border-[#1c1917] p-3 shadow-lg flex flex-col items-center">
                  <div className="text-[9px] font-bold text-[#fde68a] mb-1 uppercase">
                    Artisan Espresso Roaster
                  </div>
                  <div
                    className={`w-full h-20 border-4 border-[#1c1917] flex flex-col items-center justify-center ${
                      townFoodSupply.coffeeBrewed > 0 ? 'bg-[#7c2d12]' : 'bg-[#1c1917]'
                    }`}
                  >
                    {townFoodSupply.coffeeBrewed > 0 ? (
                      <>
                        <img
                          src="/assets/crops/produce_coffee_cup.png"
                          alt="Steaming Espresso"
                          className="w-11 h-11 object-contain animate-bounce"
                        />
                        <span className="text-[8px] font-bold text-[#fde68a]">
                          ☕ BREWING ARABICA
                        </span>
                      </>
                    ) : (
                      <span className="text-[8.5px] text-[#a8a29e] font-bold text-center px-2">
                        HOPPER EMPTY
                      </span>
                    )}
                  </div>
                </div>

                <div className="col-span-8 bg-[#451a03] border-4 border-[#1c1917] p-3 shadow-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[9.5px] font-bold text-[#fde68a]">
                      ☕ ROASTED BEAN &amp; ESPRESSO RACKS ({townFoodSupply.coffeeBrewed} Brewed)
                    </span>
                    <span className="text-[8.5px] text-[#fed7aa]">
                      {townFoodSupply.coffeeBrewed === 0 ? 'Jars & cups empty!' : 'Aromatic coffee stocked!'}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-2 bg-[#1c1917] p-2 border-2 border-[#78350f]">
                    {Array.from({ length: 8 }).map((_, idx) => {
                      const isFilled = idx < townFoodSupply.coffeeBrewed;
                      const iconSrc =
                        idx % 2 === 0
                          ? '/assets/crops/produce_coffee.png'
                          : '/assets/crops/produce_coffee_cup.png';
                      return (
                        <div
                          key={idx}
                          className={`h-14 border-b-4 flex flex-col items-center justify-center transition-all ${
                            isFilled
                              ? 'bg-[#78350f] border-[#fde68a]'
                              : 'bg-[#292524]/60 border-[#57534e] border-dashed'
                          }`}
                        >
                          {isFilled ? (
                            <img
                              src={iconSrc}
                              alt="Coffee Stock"
                              className="w-10 h-10 object-contain drop-shadow animate-in zoom-in duration-200"
                            />
                          ) : (
                            <span className="text-[7.5px] text-[#a8a29e] uppercase">
                              Empty
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {activeTownBuilding === 'grocer' && (
              <div className="bg-[#78350f] border-4 border-[#2e1005] p-3 shadow-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[9.5px] font-bold text-[#fde68a]">
                    🥬 MARKET PRODUCE CRATES ({townFoodSupply.groceriesStocked} Stocked)
                  </span>
                  <span className="text-[8.5px] text-[#bbf7d0]">
                    Corn: {townFoodSupply.corn} • Melons: {townFoodSupply.melon} • Rice: {townFoodSupply.rice}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-[#451a03] border-2 border-[#d97706] p-2">
                    <div className="text-[8.5px] font-bold text-[#fde047] mb-1">
                      🌽 SWEET CORN ({townFoodSupply.corn})
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[0, 1, 2].map((slot) => {
                        const filled = slot < townFoodSupply.corn;
                        return (
                          <div
                            key={slot}
                            className={`h-14 border-2 flex items-center justify-center ${
                              filled
                                ? 'bg-[#713f12] border-[#fde047]'
                                : 'bg-[#292524]/70 border-[#57534e] border-dashed'
                            }`}
                          >
                            {filled ? (
                              <img src="/assets/crops/produce_corn.png" alt="Sweet Corn" className="w-10 h-10 object-contain animate-in zoom-in" />
                            ) : (
                              <span className="text-[7px] text-[#a8a29e]">EMPTY</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="bg-[#451a03] border-2 border-[#ea580c] p-2">
                    <div className="text-[8.5px] font-bold text-[#fdba74] mb-1">
                      🍈 SUGAR MELON ({townFoodSupply.melon})
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[0, 1, 2].map((slot) => {
                        const filled = slot < townFoodSupply.melon;
                        return (
                          <div
                            key={slot}
                            className={`h-14 border-2 flex items-center justify-center ${
                              filled
                                ? 'bg-[#7c2d12] border-[#fdba74]'
                                : 'bg-[#292524]/70 border-[#57534e] border-dashed'
                            }`}
                          >
                            {filled ? (
                              <img src="/assets/crops/produce_melon.png" alt="Sugar Melon" className="w-10 h-10 object-contain animate-in zoom-in" />
                            ) : (
                              <span className="text-[7px] text-[#a8a29e]">EMPTY</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="bg-[#451a03] border-2 border-[#0284c7] p-2">
                    <div className="text-[8.5px] font-bold text-[#7dd3fc] mb-1">
                      🌾 TIDAL RICE ({townFoodSupply.rice})
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[0, 1, 2].map((slot) => {
                        const filled = slot < townFoodSupply.rice;
                        return (
                          <div
                            key={slot}
                            className={`h-14 border-2 flex items-center justify-center ${
                              filled
                                ? 'bg-[#0c4a6e] border-[#7dd3fc]'
                                : 'bg-[#292524]/70 border-[#57534e] border-dashed'
                            }`}
                          >
                            {filled ? (
                              <img src="/assets/crops/produce_rice.png" alt="Tidal Rice" className="w-10 h-10 object-contain animate-in zoom-in" />
                            ) : (
                              <span className="text-[7px] text-[#a8a29e]">EMPTY</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTownBuilding === 'diner' && (
              <div className="bg-[#991b1b] border-4 border-[#2e1005] p-3 shadow-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[9.5px] font-bold text-[#fef08a]">
                    🍳 DINER KITCHEN PASS-THROUGH ({townFoodSupply.mealsServed} Meals)
                  </span>
                  <span className="text-[8.5px] text-[#fecaca]">
                    {townFoodSupply.mealsServed === 0 ? 'Grill cold & plates empty!' : 'Sizzling hot meals served!'}
                  </span>
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 bg-[#1e293b] p-2.5 border-2 border-[#e2e8f0]">
                  {Array.from({ length: 8 }).map((_, idx) => {
                    const isFilled = idx < townFoodSupply.mealsServed;
                    const mealSprites = [
                      '/assets/crops/produce_corn.png',
                      '/assets/crops/produce_sunflower.png',
                      '/assets/crops/produce_melon.png',
                      '/assets/crops/produce_rice.png',
                    ];
                    return (
                      <div
                        key={idx}
                        className={`h-14 rounded-sm border-2 flex flex-col items-center justify-center transition-all ${
                          isFilled
                            ? 'bg-[#fef3c7] border-[#f59e0b]'
                            : 'bg-[#334155]/70 border-[#64748b] border-dashed'
                        }`}
                      >
                        {isFilled ? (
                          <>
                            <img src={mealSprites[idx % mealSprites.length]} alt="Hot Diner Platter" className="w-9 h-9 object-contain animate-in zoom-in" />
                            <span className="text-[6.5px] font-bold text-[#991b1b]">HOT MEAL</span>
                          </>
                        ) : (
                          <span className="text-[7px] text-[#94a3b8] text-center">Empty</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTownBuilding === 'florist' && (
              <div className="bg-[#0f766e] border-4 border-[#134e4a] p-3 shadow-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[9.5px] font-bold text-[#fef08a]">
                    🌻 SUNNY FLOWER VASES &amp; BOUQUET DISPLAY ({townFoodSupply.flowersSold || 0} Arranged)
                  </span>
                  <span className="text-[8.5px] text-[#ccfbf1]">
                    {(townFoodSupply.flowersSold || 0) === 0 ? 'All flower vases empty!' : 'Blooming with Giant Sunflowers!'}
                  </span>
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 bg-[#134e4a] p-2.5 border-2 border-[#5eead4]">
                  {Array.from({ length: 8 }).map((_, idx) => {
                    const isFilled = idx < (townFoodSupply.flowersSold || 0);
                    return (
                      <div
                        key={idx}
                        className={`h-14 rounded-sm border-2 flex flex-col items-center justify-center transition-all ${
                          isFilled
                            ? 'bg-[#fef3c7] border-[#facc15]'
                            : 'bg-[#1e293b]/60 border-[#5eead4]/50 border-dashed'
                        }`}
                      >
                        {isFilled ? (
                          <img
                            src="/assets/crops/produce_sunflower.png"
                            alt="Sunflower Bouquet"
                            className="w-10 h-10 object-contain animate-in zoom-in"
                          />
                        ) : (
                          <span className="text-[7px] text-[#99f6e4] text-center">Empty Vase</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTownBuilding === 'farm_supply' && (
              <div className="bg-[#78350f] border-4 border-[#2e1005] p-3 shadow-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[9.5px] font-bold text-[#fde68a]">
                    🌱 HANK&apos;S CROP SEED SHELVES (PROGRESSION)
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 bg-[#451a03] p-2.5 border-2 border-[#2e1005]">
                  {CROP_SEED_CATALOG.map((seed) => {
                    const isPlanted = Boolean(cropPlots[seed.biome]?.planted);
                    const isOwned = Boolean(ownedSeeds[seed.biome]);
                    const isUnlocked = canCropGrow(seed.precedingBiome);
                    return (
                      <div
                        key={seed.id}
                        className={`p-2 border-2 flex flex-col items-center text-center ${
                          isPlanted
                            ? 'bg-[#14532d] border-[#86efac]'
                            : isOwned
                            ? 'bg-[#065f46] border-[#6ee7b7]'
                            : isUnlocked
                            ? 'bg-[#78350f] border-[#fde68a]'
                            : 'bg-[#292524] border-[#57534e] opacity-75'
                        }`}
                      >
                        <img
                          src={seed.produceIcon}
                          alt={seed.name}
                          className={`w-7 h-7 object-contain mb-1 ${!isUnlocked && !isOwned && !isPlanted ? 'grayscale opacity-60' : ''}`}
                        />
                        <span className="text-[8.5px] font-bold text-[#fffbeb] leading-tight">{seed.name}</span>
                        <span
                          className={`mt-1 px-1.5 py-0.5 text-[7.5px] font-bold ${
                            isPlanted
                              ? 'bg-[#22c55e] text-[#052e16]'
                              : isOwned
                              ? 'bg-[#6ee7b7] text-[#064e3b]'
                              : isUnlocked
                              ? 'bg-[#2e1005] text-[#fde68a]'
                              : 'bg-[#1c1917] text-[#a8a29e]'
                          }`}
                        >
                          {isPlanted
                            ? '✓ PLANTED'
                            : isOwned
                            ? '✓ IN BAG'
                            : isUnlocked
                            ? `$${seed.cost}`
                            : `🔒 ${seed.precedingCropName}`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 2. SHOP FLOOR, SERVICE COUNTER, FULL PEOPLE & CLASSIC GAME SPEECH BUBBLES */}
        <div
          className="relative flex-1 w-full"
          style={{
            backgroundColor: theme.floorBg,
            backgroundImage:
              activeTownBuilding === 'diner'
                ? 'repeating-conic-gradient(#1e293b 0% 25%, #f8fafc 0% 50%)'
                : 'repeating-linear-gradient(0deg, rgba(0,0,0,0.12) 0px, rgba(0,0,0,0.12) 4px, transparent 4px, transparent 28px)',
            backgroundSize: activeTownBuilding === 'diner' ? '48px 48px' : '100% 28px',
          }}
        >
          {/* Service Counter */}
          <div
            className="w-full max-w-4xl mx-auto h-10 border-b-4 border-x-4 shadow-xl flex items-center justify-around px-6"
            style={{
              backgroundColor: theme.counterBg,
              borderColor: theme.counterBorder,
            }}
          >
            {Array.from({ length: 5 }).map((_, idx) => {
              const hasItem = idx < theme.stockCount;
              const counterIcon =
                activeTownBuilding === 'bakery'
                  ? '/assets/crops/produce_bread.png'
                  : activeTownBuilding === 'coffee_shop'
                  ? '/assets/crops/produce_coffee_cup.png'
                  : activeTownBuilding === 'grocer'
                  ? '/assets/crops/produce_corn.png'
                  : activeTownBuilding === 'florist'
                  ? '/assets/crops/produce_sunflower.png'
                  : '/assets/crops/produce_rice.png';
              return (
                <div
                  key={idx}
                  className="w-10 h-6 bg-[#fffbeb]/20 border border-[#fffbeb]/30 flex items-center justify-center"
                >
                  {hasItem && activeTownBuilding !== 'farm_supply' && (
                    <img src={counterIcon} alt="Counter food" className="w-6 h-6 object-contain" />
                  )}
                </div>
              );
            })}
          </div>

          {/* FULL PERSON #1: SHOPKEEPER */}
          <div
            onClick={(e) => {
              e.stopPropagation();
              sounds.playClick();
              setActiveSpeaker((prev) => (prev === 'shopkeeper' ? null : 'shopkeeper'));
            }}
            className="absolute left-[62%] top-[14%] -translate-x-1/2 flex flex-col items-center cursor-pointer group z-20"
          >
            {activeSpeaker !== 'shopkeeper' && (
              <div className="mb-1 px-2.5 py-0.5 rounded-full bg-[#fffdf4] text-[#3b200d] border-2 border-[#5c2c16] shadow-md text-[8.5px] font-bold flex items-center gap-1 animate-bounce whitespace-nowrap">
                <MessageCircle className="w-3 h-3" />
                <span>Talk to {theme.personName}</span>
              </div>
            )}

            <img
              src={theme.personSprite}
              alt={theme.personName}
              className="w-24 h-36 sm:w-28 sm:h-40 object-contain drop-shadow-[0_6px_6px_rgba(0,0,0,0.5)] group-hover:scale-105 transition-transform"
            />
            <span className="px-2.5 py-0.5 rounded-full bg-[#2e1005] text-[#fde68a] border border-[#fde68a] text-[8.5px] font-bold -mt-2">
              {theme.personName}
            </span>
          </div>

          {/* ================================================================ */}
          {/* CLASSIC ROUNDED GAME SPEECH BUBBLE + EXTERNAL ACTION POPUPS      */}
          {/* ================================================================ */}
          {activeSpeaker === 'shopkeeper' && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute left-[14%] sm:left-[24%] top-[4%] z-30 w-[315px] sm:w-[370px] flex flex-col items-start animate-in zoom-in-95 duration-150"
            >
              {/* Classic Rounded Speech Bubble (Minimal text + close only!) */}
              <div className="relative w-full bg-[#fffdf4] text-[#3b200d] rounded-[26px] border-[3px] border-[#5c2c16] px-5 pt-5 pb-4 shadow-[0_6px_0_rgba(62,26,6,0.32)]">
                <div
                  style={{ backgroundColor: theme.pillBg }}
                  className="absolute -top-3.5 left-5 px-3 py-0.5 rounded-full text-[#fffbeb] border-2 border-[#3b200d] text-[9.5px] font-bold shadow-sm"
                >
                  {theme.personName}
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
                  {activeTownBuilding === 'bakery' &&
                    (townFoodSupply.breadBaked === 0
                      ? '“Bonjour! Look at my poor bakery—every shelf is empty and the oven is cold. Bring me Winter Wheat and I’ll bake fresh bread for $15 a sheaf!”'
                      : `“Magnifique! We have ${townFoodSupply.breadBaked} golden loaves on the shelves! Care to bake more Winter Wheat?”`)}
                  {activeTownBuilding === 'coffee_shop' &&
                    (townFoodSupply.coffeeBrewed === 0
                      ? '“My espresso hopper is completely empty! Supply Canopy Coffee Beans and I’ll pay $18 a bag!”'
                      : `“Look at those full bean racks—we’ve brewed ${townFoodSupply.coffeeBrewed} cups for Oakvale!”`)}
                  {activeTownBuilding === 'grocer' &&
                    (townFoodSupply.groceriesStocked === 0
                      ? '“Every produce crate in my store is bare! Bring Sweet Corn, Sugar Melons, or Tidal Rice to fill the bins!”'
                      : `“We’ve stocked ${townFoodSupply.groceriesStocked} fresh produce crates! Have more harvest to share?”`)}
                  {activeTownBuilding === 'diner' &&
                    (townFoodSupply.mealsServed === 0
                      ? '“My counter has zero plates of food! Sell me Corn, Sunflowers, Melons, or Rice so I can fire up the grill!”'
                      : `“Order up! We’ve served ${townFoodSupply.mealsServed} hot diner meals today!”`)}
                  {activeTownBuilding === 'florist' &&
                    ((townFoodSupply.flowersSold || 0) === 0
                      ? '“Every vase in my conservatory is empty! Bring me Giant Sunflowers and I’ll pay $16 per bouquet!”'
                      : `“Look how bright the shop is with ${townFoodSupply.flowersSold || 0} sunflower bouquets arranged!”`)}
                  {activeTownBuilding === 'farm_supply' &&
                    `“Howdy! You have $${townMoney} in Town Cash. I sell seeds for new farm crops—each seed unlocks once the preceding crop can grow on your farm!”`}
                </p>

                {/* Tail pointing right at Shopkeeper */}
                <div
                  className="hidden sm:block absolute top-12 -right-3.5 w-0 h-0"
                  style={{
                    borderTop: '10px solid transparent',
                    borderBottom: '10px solid transparent',
                    borderLeft: '14px solid #5c2c16',
                  }}
                />
                <div
                  className="hidden sm:block absolute top-[50px] -right-[10px] w-0 h-0"
                  style={{
                    borderTop: '8px solid transparent',
                    borderBottom: '8px solid transparent',
                    borderLeft: '11px solid #fffdf4',
                  }}
                />
              </div>

              {/* EXTERNAL ACTION POPUPS OUTSIDE THE BUBBLE */}
              <div className="mt-2.5 flex flex-wrap gap-1.5 pl-2">
                {activeTownBuilding === 'bakery' && (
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

                {activeTownBuilding === 'coffee_shop' && (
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

                {activeTownBuilding === 'grocer' && (
                  <>
                    {cropInventory.corn >= 1 && (
                      <button
                        onClick={() => sellProduceToGrocer('corn', 1)}
                        className="px-3 py-1.5 rounded-full bg-[#bbf7d0] hover:bg-[#86efac] text-[#052e16] border-2 border-[#14532d] shadow-[0_3px_0_#14532d] text-[9px] font-bold cursor-pointer"
                      >
                        🌽 Stock Corn (+$12)
                      </button>
                    )}
                    {cropInventory.melon >= 1 && (
                      <button
                        onClick={() => sellProduceToGrocer('melon', 1)}
                        className="px-3 py-1.5 rounded-full bg-[#bbf7d0] hover:bg-[#86efac] text-[#052e16] border-2 border-[#14532d] shadow-[0_3px_0_#14532d] text-[9px] font-bold cursor-pointer"
                      >
                        🍈 Stock Melon (+$14)
                      </button>
                    )}
                    {cropInventory.rice >= 1 && (
                      <button
                        onClick={() => sellProduceToGrocer('rice', 1)}
                        className="px-3 py-1.5 rounded-full bg-[#bbf7d0] hover:bg-[#86efac] text-[#052e16] border-2 border-[#14532d] shadow-[0_3px_0_#14532d] text-[9px] font-bold cursor-pointer"
                      >
                        🌾 Stock Rice (+$14)
                      </button>
                    )}
                    {cropInventory.corn === 0 && cropInventory.melon === 0 && cropInventory.rice === 0 && (
                      <button
                        onClick={() => {
                          testHarvestCrop('corn');
                          testHarvestCrop('melon');
                          testHarvestCrop('rice');
                        }}
                        className="px-3 py-1 rounded-full bg-[#fef3c7] hover:bg-[#fde68a] text-[#78350f] border-2 border-[#92400e] shadow-[0_2px_0_#92400e] text-[8.5px] font-bold cursor-pointer"
                      >
                        +1 Test Produce Set
                      </button>
                    )}
                  </>
                )}

                {activeTownBuilding === 'diner' && (
                  <>
                    {cropInventory.corn >= 1 && (
                      <button
                        onClick={() => sellToDiner('corn', 1)}
                        className="px-3 py-1.5 rounded-full bg-[#fecaca] hover:bg-[#fca5a5] text-[#7f1d1d] border-2 border-[#7f1d1d] shadow-[0_3px_0_#7f1d1d] text-[9px] font-bold cursor-pointer"
                      >
                        🌽 Cook Corn (+$15)
                      </button>
                    )}
                    {cropInventory.sunflower >= 1 && (
                      <button
                        onClick={() => sellToDiner('sunflower', 1)}
                        className="px-3 py-1.5 rounded-full bg-[#fecaca] hover:bg-[#fca5a5] text-[#7f1d1d] border-2 border-[#7f1d1d] shadow-[0_3px_0_#7f1d1d] text-[9px] font-bold cursor-pointer"
                      >
                        🌻 Sunflower (+$15)
                      </button>
                    )}
                    {cropInventory.melon >= 1 && (
                      <button
                        onClick={() => sellToDiner('melon', 1)}
                        className="px-3 py-1.5 rounded-full bg-[#fecaca] hover:bg-[#fca5a5] text-[#7f1d1d] border-2 border-[#7f1d1d] shadow-[0_3px_0_#7f1d1d] text-[9px] font-bold cursor-pointer"
                      >
                        🍈 Cook Melon (+$16)
                      </button>
                    )}
                    {cropInventory.rice >= 1 && (
                      <button
                        onClick={() => sellToDiner('rice', 1)}
                        className="px-3 py-1.5 rounded-full bg-[#fecaca] hover:bg-[#fca5a5] text-[#7f1d1d] border-2 border-[#7f1d1d] shadow-[0_3px_0_#7f1d1d] text-[9px] font-bold cursor-pointer"
                      >
                        🌾 Cook Rice (+$16)
                      </button>
                    )}
                    {cropInventory.corn === 0 &&
                      cropInventory.sunflower === 0 &&
                      cropInventory.melon === 0 &&
                      cropInventory.rice === 0 && (
                        <button
                          onClick={() => {
                            testHarvestCrop('corn');
                            testHarvestCrop('sunflower');
                          }}
                          className="px-3 py-1 rounded-full bg-[#fef3c7] hover:bg-[#fde68a] text-[#78350f] border-2 border-[#92400e] shadow-[0_2px_0_#92400e] text-[8.5px] font-bold cursor-pointer"
                        >
                          +1 Test Diner Ingredients
                        </button>
                      )}
                  </>
                )}

                {activeTownBuilding === 'florist' && (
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

                {activeTownBuilding === 'farm_supply' &&
                  CROP_SEED_CATALOG.filter((seed) => !ownedSeeds[seed.biome] && !cropPlots[seed.biome]?.planted).map((seed) => {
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
                        title={
                          !isUnlocked
                            ? `Restore ${seed.precedingCropName} first so it can grow`
                            : !canAfford
                            ? `Need $${seed.cost}`
                            : `Buy ${seed.name}`
                        }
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

          {/* FULL PERSON #2: TOWN CUSTOMER */}
          <div
            onClick={(e) => {
              e.stopPropagation();
              sounds.playClick();
              setActiveSpeaker((prev) => (prev === 'customer' ? null : 'customer'));
            }}
            className="absolute right-[14%] bottom-[16%] flex flex-col items-center cursor-pointer group z-20"
          >
            {activeSpeaker === 'customer' && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="mb-3 w-64 bg-[#fffdf4] text-[#3b200d] rounded-[22px] border-[3px] border-[#5c2c16] px-4 pt-4 pb-3 shadow-[0_5px_0_rgba(62,26,6,0.32)] text-[10px] leading-snug relative animate-in zoom-in-95"
              >
                <div className="absolute -top-3 left-4 px-2.5 py-0.5 rounded-full bg-[#0284c7] text-white border-2 border-[#3b200d] text-[8.5px] font-bold">
                  Leo
                </div>
                <button
                  onClick={() => setActiveSpeaker(null)}
                  className="absolute top-2 right-2.5 w-4 h-4 rounded-full bg-[#f5e6c8] hover:bg-[#fca5a5] text-[#5c2c16] flex items-center justify-center"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
                &ldquo;{isEmpty ? theme.customerQuoteEmpty : theme.customerQuoteStocked}&rdquo;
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
              alt="Town Customer"
              className="w-20 h-32 object-contain drop-shadow-[0_6px_6px_rgba(0,0,0,0.45)] group-hover:scale-105 transition-transform"
            />
            <span className="px-2.5 py-0.5 rounded-full bg-[#1e293b] text-[#bae6fd] border border-[#7dd3fc] text-[8px] font-bold -mt-2">
              {isEmpty ? 'Hungry Villager' : 'Happy Customer'}
            </span>
          </div>

          {/* PLAYER FARMER AVATAR INSIDE THE SHOP */}
          <div
            style={{
              left: `${farmerPos.x}%`,
              top: `${farmerPos.y}%`,
            }}
            className="absolute -translate-x-1/2 -translate-y-full transition-all duration-300 ease-out pointer-events-none z-20 flex flex-col items-center"
          >
            <img
              src="/assets/sprites/farmer.png"
              alt="You"
              className={`w-16 h-24 object-contain drop-shadow-[0_5px_5px_rgba(0,0,0,0.5)] ${
                farmerPos.flip ? '-scale-x-100' : ''
              }`}
            />
            <span className="px-1.5 py-0.5 rounded-full bg-[#15803d] text-[#fffbeb] border border-[#86efac] text-[7.5px] font-bold -mt-1">
              YOU
            </span>
          </div>

          {/* Bottom Front Door Exit Mat */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              sounds.playClick();
              closeTownBuilding();
            }}
            className="absolute bottom-2 left-1/2 -translate-x-1/2 px-5 py-1.5 rounded-full bg-[#78350f] hover:bg-[#92400e] text-[#fde68a] border-2 border-[#fde68a] shadow-lg text-[9.5px] font-bold flex items-center gap-2 z-20"
          >
            <DoorOpen className="w-3.5 h-3.5" />
            <span>STEP OUTSIDE</span>
          </button>
        </div>
      </div>
    </div>
  );
}
