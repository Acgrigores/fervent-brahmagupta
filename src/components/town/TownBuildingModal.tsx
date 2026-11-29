'use client';

import React, { useState, useEffect } from 'react';
import { useGameState, FARM_SUPPLY_CATALOG } from '@/context/GameStateContext';
import { sounds } from '@/utils/soundEffects';
import {
  ArrowLeft,
  X,
  CheckCircle2,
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
    purchasedSupplies,
    buyFarmSupply,
    setCurrentBiome,
    testHarvestCrop,
    addTownMoney,
  } = useGameState();

  // Which person inside the current shop (or Grandma on the street) has their speech bubble open
  const [activeSpeaker, setActiveSpeaker] = useState<'shopkeeper' | 'customer' | null>(null);
  const [grandmaDialogStep, setGrandmaDialogStep] = useState<number>(0);
  const [cookieGiven, setCookieGiven] = useState(false);
  // Player avatar walking position inside the shop floor (percentage x, y)
  const [farmerPos, setFarmerPos] = useState<{ x: number; y: number; flip: boolean }>({
    x: 42,
    y: 78,
    flip: false,
  });

  // Reset farmer position when entering a new building; for Grandma on street, open her bubble immediately
  useEffect(() => {
    if (activeTownBuilding === 'grandma') {
      setActiveSpeaker('shopkeeper');
    } else if (activeTownBuilding) {
      setFarmerPos({ x: 38, y: 78, flip: false });
      setActiveSpeaker(null);
    }
  }, [activeTownBuilding]);

  if (!activeTownBuilding) return null;

  const grandmaDialogues = [
    "Oh, hello sweetheart! Welcome to my front yard. Our poor little Oakvale Town has empty shelves in every shop—not a single loaf of bread at Pierre's Bakery or a cup of coffee at Maya's Café!",
    "Long ago, the Central Farm just east down Main Street fed everybody in town. Then pollution and ecological crises hit the 6 surrounding biomes, and the farm's crops withered away...",
    "Pierre needs Glacial Winter Wheat for his bread oven, Maya needs Canopy Coffee Beans, and Arthur & Rosie at the Grocer and Diner need Corn, Melons, Rice, and Sunflowers!",
    "When you supply crops to the town shops, they'll pay you Town Cash ($). Take that cash to Hank at the Farm Supply Store for Speed Boots and Super Bio-Fertilizer!",
  ];

  // ============================================================================
  // 1. GRANDMA EVELYN ON THE STREET (IN-WORLD SPEECH BUBBLE COMING OUT OF HER!)
  // ============================================================================
  if (activeTownBuilding === 'grandma') {
    return (
      <div className="fixed inset-0 z-40 pointer-events-none flex items-center justify-end pr-6 sm:pr-16 pb-16 font-pixel">
        {/* Speech Bubble Anchored Directly to Full-Body Grandma Evelyn */}
        <div className="pointer-events-auto relative flex flex-col items-center max-w-md animate-in fade-in zoom-in-95 duration-150">
          {/* Speech Bubble Box */}
          <div className="relative bg-[#fffbeb] text-[#2e1005] border-4 border-[#2e1005] p-4 shadow-[6px_6px_0px_#2e1005] w-[340px] sm:w-[390px]">
            {/* Close X */}
            <button
              onClick={() => {
                sounds.playClick();
                closeTownBuilding();
              }}
              className="absolute top-2 right-2 w-6 h-6 bg-[#ef4444] text-white border-2 border-[#2e1005] flex items-center justify-center hover:bg-[#dc2626] active:translate-y-0.5"
              title="Close Speech Bubble"
            >
              <X className="w-3.5 h-3.5" />
            </button>

            <div className="flex items-center gap-2 mb-2 pr-6">
              <span className="px-2 py-0.5 bg-[#7e22ce] text-[#fffbeb] text-[9px] font-bold border border-[#2e1005]">
                GRANDMA EVELYN
              </span>
              <span className="text-[9px] font-bold text-[#78350f]">
                • Town Food: {townFoodSupplyPercent}%
              </span>
            </div>

            <p className="text-[11px] leading-relaxed text-[#2e1005] bg-[#fef3c7] p-2.5 border-2 border-[#d97706] mb-3">
              &ldquo;{grandmaDialogues[grandmaDialogStep]}&rdquo;
            </p>

            {/* Speech Bubble Action Buttons */}
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => {
                  sounds.playClick();
                  setGrandmaDialogStep((prev) => (prev + 1) % grandmaDialogues.length);
                }}
                className="pixel-btn flex-1 py-1.5 px-2.5 bg-[#7e22ce] text-[#fffbeb] border-2 border-[#2e1005] text-[9.5px] font-bold hover:bg-[#6b21a8]"
              >
                💬 NEXT STORY ({grandmaDialogStep + 1}/{grandmaDialogues.length})
              </button>

              {!cookieGiven ? (
                <button
                  onClick={() => {
                    sounds.playCoin();
                    setCookieGiven(true);
                    addTownMoney(15);
                  }}
                  className="pixel-btn py-1.5 px-2.5 bg-[#15803d] text-[#fffbeb] border-2 border-[#2e1005] text-[9.5px] font-bold hover:bg-[#166534]"
                >
                  🍪 TAKE COOKIE (+$15)
                </button>
              ) : (
                <span className="py-1.5 px-2 bg-[#dcfce7] text-[#15803d] border-2 border-[#15803d] text-[9px] font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> +$15 Gifted
                </span>
              )}

              <button
                onClick={() => {
                  sounds.playClick();
                  closeTownBuilding();
                  setCurrentBiome('clearing');
                }}
                className="pixel-btn w-full py-1.5 px-2.5 bg-[#b45309] text-[#fffbeb] border-2 border-[#2e1005] text-[9.5px] font-bold hover:bg-[#92400e] mt-0.5"
              >
                🚜 HEAD TO CENTRAL FARM →
              </button>
            </div>

            {/* Speech Bubble Tail Pointing Down to Grandma Evelyn */}
            <div
              className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-0 h-0"
              style={{
                borderLeft: '14px solid transparent',
                borderRight: '14px solid transparent',
                borderTop: '16px solid #2e1005',
              }}
            />
            <div
              className="absolute -bottom-[11px] left-1/2 -translate-x-1/2 w-0 h-0"
              style={{
                borderLeft: '10px solid transparent',
                borderRight: '10px solid transparent',
                borderTop: '12px solid #fffbeb',
              }}
            />
          </div>

          {/* Full-Body Grandma Evelyn Person Sprite Standing in Her Yard */}
          <div className="mt-4 flex flex-col items-center">
            <img
              src="/assets/sprites/person_grandma.png"
              alt="Grandma Evelyn"
              className="w-24 h-36 object-contain drop-shadow-[0_6px_6px_rgba(0,0,0,0.45)] animate-bounce"
              style={{ animationDuration: '2.4s' }}
            />
          </div>
        </div>
      </div>
    );
  }

  // Move player inside the shop interior floor when clicking the floor
  const handleFloorClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * 100;
    const clickY = ((e.clientY - rect.top) / rect.height) * 100;
    // Clamp to walkable floor zone (y: 58%..88%, x: 12%..88%)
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
  // See their emptiness, fill them as you harvest crops, and click full people
  // to open speech bubbles with actions!
  // ============================================================================
  const shopThemes: Record<
    Exclude<typeof activeTownBuilding, 'grandma'>,
    {
      name: string;
      personName: string;
      personRole: string;
      personSprite: string;
      wallBg: string;
      wallStripe: string;
      floorBg: string;
      counterBg: string;
      counterBorder: string;
      stockCount: number;
      maxSlots: number;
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
      wallBg: '#fde68a',
      wallStripe: '#fcd34d',
      floorBg: '#b45309',
      counterBg: '#78350f',
      counterBorder: '#451a03',
      stockCount: townFoodSupply.breadBaked,
      maxSlots: 8,
      unitLabel: 'Loaves Baked',
      customerQuoteEmpty: "I came in hoping for a warm baguette, but every single shelf is empty!",
      customerQuoteStocked: "Mmm! The smell of Pierre's fresh golden winter-wheat bread fills the whole street!",
    },
    coffee_shop: {
      name: 'CANOPY ROASTERS COFFEE SHOP',
      personName: 'Barista Maya',
      personRole: 'Head Roaster & Barista',
      personSprite: '/assets/sprites/person_barista.png',
      wallBg: '#9a3412',
      wallStripe: '#7c2d12',
      floorBg: '#451a03',
      counterBg: '#292524',
      counterBorder: '#1c1917',
      stockCount: townFoodSupply.coffeeBrewed,
      maxSlots: 8,
      unitLabel: 'Cups Brewed',
      customerQuoteEmpty: "No coffee beans in the hopper... Oakvale mornings are tough without espresso!",
      customerQuoteStocked: "This shade-grown Canopy Coffee is the smoothest roast I've ever tasted!",
    },
    grocer: {
      name: 'OAKVALE GREEN GROCER',
      personName: 'Grocer Arthur',
      personRole: 'Produce Market Keeper',
      personSprite: '/assets/sprites/person_grocer.png',
      wallBg: '#dcfce7',
      wallStripe: '#bbf7d0',
      floorBg: '#166534',
      counterBg: '#14532d',
      counterBorder: '#052e16',
      stockCount: townFoodSupply.groceriesStocked,
      maxSlots: 9,
      unitLabel: 'Crates Stocked',
      customerQuoteEmpty: "Look at these wooden crates—not an ear of corn or melon in sight!",
      customerQuoteStocked: "Fresh sweet corn, crisp melons, and tidal rice! My market basket is full again!",
    },
    diner: {
      name: "ROSIE'S SUNSHINE DINER",
      personName: 'Chef Rosie',
      personRole: 'Diner Head Cook',
      personSprite: '/assets/sprites/person_diner.png',
      wallBg: '#67e8f9',
      wallStripe: '#22d3ee',
      floorBg: '#1e293b',
      counterBg: '#dc2626',
      counterBorder: '#7f1d1d',
      stockCount: townFoodSupply.mealsServed,
      maxSlots: 8,
      unitLabel: 'Hot Meals Served',
      customerQuoteEmpty: "The booths are clean, but the kitchen grill has zero ingredients to cook!",
      customerQuoteStocked: "Hot corn chowder, steamed rice bowls, and sunflower specials—Rosie's Diner is back!",
    },
    farm_supply: {
      name: 'OAKVALE FARM SUPPLY & TOOLS',
      personName: 'Shopkeeper Hank',
      personRole: 'Hardware & Seed Outfitter',
      personSprite: '/assets/sprites/person_supply.png',
      wallBg: '#fed7aa',
      wallStripe: '#fdba74',
      floorBg: '#5c2c16',
      counterBg: '#78350f',
      counterBorder: '#2e1005',
      stockCount: Object.values(purchasedSupplies).filter(Boolean).length,
      maxSlots: 4,
      unitLabel: 'Upgrades Equipped',
      customerQuoteEmpty: "Hank has the best farm boots and bio-fertilizer in the county!",
      customerQuoteStocked: "With those farm upgrades, your crops will flourish in record time!",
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
            <span>EXIT TO TOWN STREET</span>
          </button>

          <div>
            <h2 className="text-xs sm:text-sm font-bold text-[#fde68a] tracking-wide">
              {theme.name}
            </h2>
            <p className="text-[9px] text-[#fed7aa]">
              Click on <strong className="text-[#86efac]">{theme.personName}</strong> for their speech bubble &amp; actions • Click floor to walk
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
                  ? `⚠️ SHOP EMPTY (0 ${theme.unitLabel})`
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
        {/* 1. BACK WALL OF THE SHOP (Top 55% of room) */}
        <div
          className="relative w-full h-[56%] border-b-8 border-[#2e1005] flex flex-col justify-between p-4 sm:px-10"
          style={{
            backgroundColor: theme.wallBg,
            backgroundImage: `repeating-linear-gradient(90deg, ${theme.wallBg} 0px, ${theme.wallBg} 36px, ${theme.wallStripe} 36px, ${theme.wallStripe} 72px)`,
          }}
        >
          {/* Street-Facing Windows & Hanging Pendant Lights */}
          <div className="flex items-start justify-between w-full pointer-events-none">
            {/* Left Window looking out to Oakvale greenery */}
            <div className="w-28 sm:w-36 h-20 bg-[#bae6fd] border-4 border-[#451a03] shadow-inner relative overflow-hidden hidden sm:block">
              <div className="absolute bottom-0 inset-x-0 h-7 bg-[#4ade80]" />
              <div className="absolute inset-y-0 left-1/2 w-1 bg-[#451a03]" />
              <div className="absolute inset-x-0 top-1/2 h-1 bg-[#451a03]" />
            </div>

            {/* Hanging Warm Lamps */}
            <div className="flex items-center justify-around flex-1 max-w-lg mx-auto">
              {[1, 2, 3].map((lamp) => (
                <div key={lamp} className="flex flex-col items-center">
                  <div className="w-1 h-6 bg-[#2e1005]" />
                  <div className="w-8 h-4 bg-[#2e1005] rounded-t-full" />
                  <div className="w-5 h-3 bg-[#fde047] rounded-b-full shadow-[0_6px_18px_#fde047]" />
                </div>
              ))}
            </div>

            {/* Right Window */}
            <div className="w-28 sm:w-36 h-20 bg-[#bae6fd] border-4 border-[#451a03] shadow-inner relative overflow-hidden hidden sm:block">
              <div className="absolute bottom-0 inset-x-0 h-7 bg-[#4ade80]" />
              <div className="absolute inset-y-0 left-1/2 w-1 bg-[#451a03]" />
              <div className="absolute inset-x-0 top-1/2 h-1 bg-[#451a03]" />
            </div>
          </div>

          {/* ================================================================ */}
          {/* SHOP-SPECIFIC SHELVES, OVENS, CRATES & DISPLAYS (EMPTY -> FULL!) */}
          {/* ================================================================ */}
          <div
            onClick={(e) => {
              e.stopPropagation();
              sounds.playClick();
              setActiveSpeaker('shopkeeper');
            }}
            className="w-full max-w-5xl mx-auto mb-1"
            title={`Click shelves or ${theme.personName} to supply crops`}
          >
            {/* ---------------- A. BAKERY SHELVES & BRICK OVEN ---------------- */}
            {activeTownBuilding === 'bakery' && (
              <div className="grid grid-cols-12 gap-4 items-end">
                {/* Brick Bread Oven (Left) */}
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
                        <br />
                        (Needs Winter Wheat)
                      </span>
                    )}
                  </div>
                </div>

                {/* 8-Slot Wooden Bread Racks (Right) */}
                <div className="col-span-8 bg-[#78350f] border-4 border-[#2e1005] p-3 shadow-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[9.5px] font-bold text-[#fde68a]">
                      🥖 BAKERY DISPLAY SHELVES ({townFoodSupply.breadBaked} Loaves Baked)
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
                              Empty Shelf
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ---------------- B. COFFEE SHOP ESPRESSO BAR & BEAN RACKS ---------------- */}
            {activeTownBuilding === 'coffee_shop' && (
              <div className="grid grid-cols-12 gap-4 items-end">
                {/* Espresso Machine & Roaster (Left) */}
                <div className="col-span-4 bg-[#292524] border-4 border-[#1c1917] p-3 shadow-lg flex flex-col items-center">
                  <div className="text-[9px] font-bold text-[#fde68a] mb-1 uppercase">
                    Artisan Espresso Roaster
                  </div>
                  <div
                    className={`w-full h-20 border-4 border-[#1c1917] flex flex-col items-center justify-center ${
                      townFoodSupply.coffeeBrewed > 0
                        ? 'bg-[#7c2d12]'
                        : 'bg-[#1c1917]'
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
                        <br />
                        (0 Coffee Beans)
                      </span>
                    )}
                  </div>
                </div>

                {/* 8-Slot Coffee Bean & Steaming Cup Shelves (Right) */}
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
                              Empty Rack
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ---------------- C. GROCERY STORE WOODEN PRODUCE CRATES ---------------- */}
            {activeTownBuilding === 'grocer' && (
              <div className="bg-[#78350f] border-4 border-[#2e1005] p-3 shadow-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[9.5px] font-bold text-[#fde68a]">
                    🥬 MARKET PRODUCE CRATES &amp; BINS ({townFoodSupply.groceriesStocked} Produce Stocked)
                  </span>
                  <span className="text-[8.5px] text-[#bbf7d0]">
                    Corn: {townFoodSupply.corn} • Melons: {townFoodSupply.melon} • Tidal Rice: {townFoodSupply.rice}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {/* Corn Crate Section */}
                  <div className="bg-[#451a03] border-2 border-[#d97706] p-2">
                    <div className="text-[8.5px] font-bold text-[#fde047] mb-1">
                      🌽 SWEET CORN CRATES ({townFoodSupply.corn})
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
                              <img
                                src="/assets/crops/produce_corn.png"
                                alt="Sweet Corn"
                                className="w-10 h-10 object-contain animate-in zoom-in"
                              />
                            ) : (
                              <span className="text-[7px] text-[#a8a29e]">EMPTY</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Melon Crate Section */}
                  <div className="bg-[#451a03] border-2 border-[#ea580c] p-2">
                    <div className="text-[8.5px] font-bold text-[#fdba74] mb-1">
                      🍈 SUGAR MELON CRATES ({townFoodSupply.melon})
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
                              <img
                                src="/assets/crops/produce_melon.png"
                                alt="Sugar Melon"
                                className="w-10 h-10 object-contain animate-in zoom-in"
                              />
                            ) : (
                              <span className="text-[7px] text-[#a8a29e]">EMPTY</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Tidal Rice Section */}
                  <div className="bg-[#451a03] border-2 border-[#0284c7] p-2">
                    <div className="text-[8.5px] font-bold text-[#7dd3fc] mb-1">
                      🌾 TIDAL RICE BINS ({townFoodSupply.rice})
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
                              <img
                                src="/assets/crops/produce_rice.png"
                                alt="Tidal Rice"
                                className="w-10 h-10 object-contain animate-in zoom-in"
                              />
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

            {/* ---------------- D. DINER PASS-THROUGH COUNTER & BOOTHS ---------------- */}
            {activeTownBuilding === 'diner' && (
              <div className="bg-[#991b1b] border-4 border-[#2e1005] p-3 shadow-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[9.5px] font-bold text-[#fef08a]">
                    🍳 DINER KITCHEN PASS-THROUGH &amp; HOT MEAL COUNTER ({townFoodSupply.mealsServed} Meals Cooked)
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
                            <img
                              src={mealSprites[idx % mealSprites.length]}
                              alt="Hot Diner Platter"
                              className="w-9 h-9 object-contain animate-in zoom-in"
                            />
                            <span className="text-[6.5px] font-bold text-[#991b1b]">
                              HOT MEAL
                            </span>
                          </>
                        ) : (
                          <span className="text-[7px] text-[#94a3b8] text-center">
                            Empty Plate
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ---------------- E. FARM SUPPLY STORE TOOL RACKS ---------------- */}
            {activeTownBuilding === 'farm_supply' && (
              <div className="bg-[#78350f] border-4 border-[#2e1005] p-3 shadow-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[9.5px] font-bold text-[#fde68a]">
                    🚜 HANK&apos;S HARDWARE &amp; BIO-UPGRADE SHELVES
                  </span>
                  <span className="text-[8.5px] text-[#fed7aa]">
                    Click Hank below to redeem Town Cash ($) for upgrades!
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-3 bg-[#451a03] p-2.5 border-2 border-[#2e1005]">
                  {FARM_SUPPLY_CATALOG.map((item) => {
                    const isOwned = Boolean(purchasedSupplies[item.id]);
                    return (
                      <div
                        key={item.id}
                        className={`p-2 border-2 flex flex-col items-center text-center ${
                          isOwned
                            ? 'bg-[#14532d] border-[#86efac]'
                            : 'bg-[#78350f] border-[#fde68a]'
                        }`}
                      >
                        <span className="text-xl mb-0.5">{item.icon}</span>
                        <span className="text-[8.5px] font-bold text-[#fffbeb] leading-tight">
                          {item.name}
                        </span>
                        <span
                          className={`mt-1 px-1.5 py-0.5 text-[8px] font-bold ${
                            isOwned
                              ? 'bg-[#22c55e] text-[#052e16]'
                              : 'bg-[#2e1005] text-[#fde68a]'
                          }`}
                        >
                          {isOwned ? '✓ EQUIPPED' : `$${item.cost}`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ================================================================== */}
        {/* 2. SHOP FLOOR, SERVICE COUNTER, FULL PEOPLE & SPEECH BUBBLES       */}
        {/* ================================================================== */}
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
          {/* Wooden / Diner Service Counter across middle-back of floor */}
          <div
            className="w-full max-w-4xl mx-auto h-10 border-b-4 border-x-4 shadow-xl flex items-center justify-around px-6"
            style={{
              backgroundColor: theme.counterBg,
              borderColor: theme.counterBorder,
            }}
          >
            {/* Countertop items that appear as you fill the shop */}
            {Array.from({ length: 5 }).map((_, idx) => {
              const hasItem = idx < theme.stockCount;
              const counterIcon =
                activeTownBuilding === 'bakery'
                  ? '/assets/crops/produce_bread.png'
                  : activeTownBuilding === 'coffee_shop'
                  ? '/assets/crops/produce_coffee_cup.png'
                  : activeTownBuilding === 'grocer'
                  ? '/assets/crops/produce_corn.png'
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

          {/* ================================================================ */}
          {/* FULL PERSON #1: SHOPKEEPER (Click to pop out Speech Bubble!)     */}
          {/* ================================================================ */}
          <div
            onClick={(e) => {
              e.stopPropagation();
              sounds.playClick();
              setActiveSpeaker((prev) => (prev === 'shopkeeper' ? null : 'shopkeeper'));
            }}
            className="absolute left-[58%] sm:left-[62%] top-[14%] -translate-x-1/2 flex flex-col items-center cursor-pointer group z-20"
          >
            {/* Bouncing Prompt when speech bubble is closed */}
            {activeSpeaker !== 'shopkeeper' && (
              <div className="mb-1 px-2.5 py-1 bg-[#fde047] text-[#2e1005] border-2 border-[#2e1005] shadow-[2px_2px_0px_#2e1005] text-[9px] font-bold flex items-center gap-1 animate-bounce whitespace-nowrap">
                <MessageCircle className="w-3 h-3 fill-[#2e1005]" />
                <span>CLICK {theme.personName.toUpperCase()}</span>
              </div>
            )}

            {/* Full-Body Shopkeeper Person Image */}
            <img
              src={theme.personSprite}
              alt={theme.personName}
              className="w-24 h-36 sm:w-28 sm:h-40 object-contain drop-shadow-[0_6px_6px_rgba(0,0,0,0.5)] group-hover:scale-105 transition-transform"
            />
            <span className="px-2 py-0.5 bg-[#2e1005] text-[#fde68a] border border-[#fde68a] text-[8.5px] font-bold -mt-2">
              {theme.personName}
            </span>
          </div>

          {/* ================================================================ */}
          {/* SPEECH BUBBLE COMING DIRECTLY OUT OF SHOPKEEPER (WITH ACTIONS!)  */}
          {/* ================================================================ */}
          {activeSpeaker === 'shopkeeper' && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute left-[18%] sm:left-[26%] top-[4%] z-30 w-[320px] sm:w-[395px] bg-[#fffbeb] text-[#2e1005] border-4 border-[#2e1005] p-3.5 shadow-[6px_6px_0px_#2e1005] animate-in zoom-in-95 duration-150"
            >
              {/* Close Speech Bubble */}
              <button
                onClick={() => {
                  sounds.playClick();
                  setActiveSpeaker(null);
                }}
                className="absolute top-2 right-2 w-6 h-6 bg-[#ef4444] text-white border-2 border-[#2e1005] flex items-center justify-center hover:bg-[#dc2626]"
                title="Close Speech Bubble"
              >
                <X className="w-3.5 h-3.5" />
              </button>

              <div className="flex items-center gap-2 mb-1.5 pr-7">
                <span className="px-2 py-0.5 bg-[#2e1005] text-[#fde68a] text-[9px] font-bold">
                  {theme.personName.toUpperCase()}
                </span>
                <span className="text-[8.5px] text-[#78350f] font-bold">
                  {theme.personRole}
                </span>
              </div>

              {/* ---------------- BAKERY SPEECH BUBBLE & ACTIONS ---------------- */}
              {activeTownBuilding === 'bakery' && (
                <>
                  <p className="text-[10px] leading-relaxed bg-[#fef3c7] p-2 border-2 border-[#d97706] mb-2.5">
                    {townFoodSupply.breadBaked === 0
                      ? '“Bonjour! Look at my poor bakery—every shelf is empty and the oven is cold. Bring me Glacial Winter Wheat and I will pay you $15 per sheaf to bake fresh bread!”'
                      : `“Magnifique! We have baked ${townFoodSupply.breadBaked} golden loaves on the shelves! Do you have more Winter Wheat for the oven?”`}
                  </p>
                  <div className="text-[9px] font-bold text-[#78350f] mb-2 flex items-center justify-between">
                    <span>Your Wheat Inventory: {cropInventory.wheat}</span>
                    <span>Pays: $15 / Wheat</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={() => sellWheatToBakery(1)}
                      disabled={cropInventory.wheat < 1}
                      className={`pixel-btn flex-1 py-1.5 px-2 text-[9px] font-bold border-2 border-[#2e1005] ${
                        cropInventory.wheat >= 1
                          ? 'bg-[#15803d] text-[#fffbeb] hover:bg-[#166534]'
                          : 'bg-[#d6d3d1] text-[#78716c] cursor-not-allowed'
                      }`}
                    >
                      🥖 BAKE 1 WHEAT (+$15)
                    </button>
                    {cropInventory.wheat > 1 && (
                      <button
                        onClick={() => sellWheatToBakery(cropInventory.wheat)}
                        className="pixel-btn py-1.5 px-2 bg-[#b45309] text-[#fffbeb] border-2 border-[#2e1005] text-[9px] font-bold hover:bg-[#92400e]"
                      >
                        BAKE ALL ({cropInventory.wheat})
                      </button>
                    )}
                    <button
                      onClick={() => testHarvestCrop('wheat')}
                      className="pixel-btn py-1.5 px-2 bg-[#fde68a] text-[#2e1005] border-2 border-[#2e1005] text-[8.5px] font-bold hover:bg-[#fcd34d]"
                    >
                      +1 Test Wheat
                    </button>
                  </div>
                </>
              )}

              {/* ---------------- COFFEE SHOP SPEECH BUBBLE & ACTIONS ---------------- */}
              {activeTownBuilding === 'coffee_shop' && (
                <>
                  <p className="text-[10px] leading-relaxed bg-[#fef3c7] p-2 border-2 border-[#d97706] mb-2.5">
                    {townFoodSupply.coffeeBrewed === 0
                      ? '“Hey! My espresso hopper is completely empty. Supply shade-grown Canopy Coffee Beans from the forest plot and I’ll pay $18 a bag!”'
                      : `“Awesome! Look at those full bean racks—we’ve brewed ${townFoodSupply.coffeeBrewed} cups for Oakvale! Got more Coffee Beans?”`}
                  </p>
                  <div className="text-[9px] font-bold text-[#78350f] mb-2 flex items-center justify-between">
                    <span>Your Coffee Beans: {cropInventory.coffee_beans}</span>
                    <span>Pays: $18 / Bag</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={() => sellCoffeeToCafe(1)}
                      disabled={cropInventory.coffee_beans < 1}
                      className={`pixel-btn flex-1 py-1.5 px-2 text-[9px] font-bold border-2 border-[#2e1005] ${
                        cropInventory.coffee_beans >= 1
                          ? 'bg-[#15803d] text-[#fffbeb] hover:bg-[#166534]'
                          : 'bg-[#d6d3d1] text-[#78716c] cursor-not-allowed'
                      }`}
                    >
                      ☕ BREW 1 COFFEE (+$18)
                    </button>
                    {cropInventory.coffee_beans > 1 && (
                      <button
                        onClick={() => sellCoffeeToCafe(cropInventory.coffee_beans)}
                        className="pixel-btn py-1.5 px-2 bg-[#b45309] text-[#fffbeb] border-2 border-[#2e1005] text-[9px] font-bold hover:bg-[#92400e]"
                      >
                        BREW ALL ({cropInventory.coffee_beans})
                      </button>
                    )}
                    <button
                      onClick={() => testHarvestCrop('coffee_beans')}
                      className="pixel-btn py-1.5 px-2 bg-[#fde68a] text-[#2e1005] border-2 border-[#2e1005] text-[8.5px] font-bold hover:bg-[#fcd34d]"
                    >
                      +1 Test Coffee
                    </button>
                  </div>
                </>
              )}

              {/* ---------------- GROCER SPEECH BUBBLE & ACTIONS ---------------- */}
              {activeTownBuilding === 'grocer' && (
                <>
                  <p className="text-[10px] leading-relaxed bg-[#fef3c7] p-2 border-2 border-[#d97706] mb-2.5">
                    {townFoodSupply.groceriesStocked === 0
                      ? '“Every produce crate in my store is bare! Bring me Sweet Corn, Sugar Melons, or Tidal Rice and watch these crates fill up!”'
                      : `“We’ve stocked ${townFoodSupply.groceriesStocked} fresh produce crates! Which crop are you bringing in next?”`}
                  </p>
                  <div className="grid grid-cols-3 gap-1.5 mb-1.5">
                    <button
                      onClick={() => sellProduceToGrocer('corn', 1)}
                      disabled={cropInventory.corn < 1}
                      className={`pixel-btn py-1.5 px-1.5 text-[8.5px] font-bold border-2 border-[#2e1005] ${
                        cropInventory.corn >= 1
                          ? 'bg-[#15803d] text-[#fffbeb]'
                          : 'bg-[#d6d3d1] text-[#78716c]'
                      }`}
                    >
                      🌽 Corn ({cropInventory.corn}) +$12
                    </button>
                    <button
                      onClick={() => sellProduceToGrocer('melon', 1)}
                      disabled={cropInventory.melon < 1}
                      className={`pixel-btn py-1.5 px-1.5 text-[8.5px] font-bold border-2 border-[#2e1005] ${
                        cropInventory.melon >= 1
                          ? 'bg-[#15803d] text-[#fffbeb]'
                          : 'bg-[#d6d3d1] text-[#78716c]'
                      }`}
                    >
                      🍈 Melon ({cropInventory.melon}) +$14
                    </button>
                    <button
                      onClick={() => sellProduceToGrocer('rice', 1)}
                      disabled={cropInventory.rice < 1}
                      className={`pixel-btn py-1.5 px-1.5 text-[8.5px] font-bold border-2 border-[#2e1005] ${
                        cropInventory.rice >= 1
                          ? 'bg-[#15803d] text-[#fffbeb]'
                          : 'bg-[#d6d3d1] text-[#78716c]'
                      }`}
                    >
                      🌾 Rice ({cropInventory.rice}) +$14
                    </button>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => {
                        testHarvestCrop('corn');
                        testHarvestCrop('melon');
                        testHarvestCrop('rice');
                      }}
                      className="pixel-btn w-full py-1 px-2 bg-[#fde68a] text-[#2e1005] border-2 border-[#2e1005] text-[8.5px] font-bold"
                    >
                      +1 Test Produce Set (Corn, Melon, Rice)
                    </button>
                  </div>
                </>
              )}

              {/* ---------------- DINER SPEECH BUBBLE & ACTIONS ---------------- */}
              {activeTownBuilding === 'diner' && (
                <>
                  <p className="text-[10px] leading-relaxed bg-[#fef3c7] p-2 border-2 border-[#d97706] mb-2.5">
                    {townFoodSupply.mealsServed === 0
                      ? '“Welcome to the Diner, hon! My counter has zero plates of food. Sell me Corn, Sunflowers, Melons, or Rice so I can fire up the grill!”'
                      : `“Order up! We’ve served ${townFoodSupply.mealsServed} hot diner meals! What ingredients did you bring me?”`}
                  </p>
                  <div className="grid grid-cols-2 gap-1.5 mb-1.5">
                    <button
                      onClick={() => sellToDiner('corn', 1)}
                      disabled={cropInventory.corn < 1}
                      className={`pixel-btn py-1.5 px-2 text-[8.5px] font-bold border-2 border-[#2e1005] ${
                        cropInventory.corn >= 1
                          ? 'bg-[#dc2626] text-[#fffbeb]'
                          : 'bg-[#d6d3d1] text-[#78716c]'
                      }`}
                    >
                      🌽 Cook Corn ({cropInventory.corn}) +$15
                    </button>
                    <button
                      onClick={() => sellToDiner('sunflower', 1)}
                      disabled={cropInventory.sunflower < 1}
                      className={`pixel-btn py-1.5 px-2 text-[8.5px] font-bold border-2 border-[#2e1005] ${
                        cropInventory.sunflower >= 1
                          ? 'bg-[#dc2626] text-[#fffbeb]'
                          : 'bg-[#d6d3d1] text-[#78716c]'
                      }`}
                    >
                      🌻 Sunflower ({cropInventory.sunflower}) +$15
                    </button>
                    <button
                      onClick={() => sellToDiner('melon', 1)}
                      disabled={cropInventory.melon < 1}
                      className={`pixel-btn py-1.5 px-2 text-[8.5px] font-bold border-2 border-[#2e1005] ${
                        cropInventory.melon >= 1
                          ? 'bg-[#dc2626] text-[#fffbeb]'
                          : 'bg-[#d6d3d1] text-[#78716c]'
                      }`}
                    >
                      🍈 Cook Melon ({cropInventory.melon}) +$16
                    </button>
                    <button
                      onClick={() => sellToDiner('rice', 1)}
                      disabled={cropInventory.rice < 1}
                      className={`pixel-btn py-1.5 px-2 text-[8.5px] font-bold border-2 border-[#2e1005] ${
                        cropInventory.rice >= 1
                          ? 'bg-[#dc2626] text-[#fffbeb]'
                          : 'bg-[#d6d3d1] text-[#78716c]'
                      }`}
                    >
                      🌾 Cook Rice ({cropInventory.rice}) +$16
                    </button>
                  </div>
                  <button
                    onClick={() => {
                      testHarvestCrop('corn');
                      testHarvestCrop('sunflower');
                    }}
                    className="pixel-btn w-full py-1 px-2 bg-[#fde68a] text-[#2e1005] border-2 border-[#2e1005] text-[8.5px] font-bold"
                  >
                    +1 Test Corn &amp; Sunflower
                  </button>
                </>
              )}

              {/* ---------------- FARM SUPPLY SPEECH BUBBLE & ACTIONS ---------------- */}
              {activeTownBuilding === 'farm_supply' && (
                <>
                  <p className="text-[10px] leading-relaxed bg-[#fef3c7] p-2 border-2 border-[#d97706] mb-2">
                    &ldquo;Howdy partner! Redeem the Town Cash (${townMoney}) you earned from feeding Oakvale for farm tools and speed boots!&rdquo;
                  </p>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {FARM_SUPPLY_CATALOG.map((item) => {
                      const isOwned = Boolean(purchasedSupplies[item.id]);
                      const canAfford = townMoney >= item.cost;
                      return (
                        <div
                          key={item.id}
                          className="flex items-center justify-between bg-[#fef3c7] border-2 border-[#78350f] px-2 py-1"
                        >
                          <div className="text-[8.5px]">
                            <div className="font-bold text-[#2e1005]">
                              {item.icon} {item.name}
                            </div>
                            <div className="text-[7.5px] text-[#78350f]">
                              {item.description.slice(0, 52)}...
                            </div>
                          </div>
                          {isOwned ? (
                            <span className="px-2 py-0.5 bg-[#dcfce7] text-[#15803d] border border-[#15803d] text-[8px] font-bold">
                              OWNED
                            </span>
                          ) : (
                            <button
                              onClick={() => buyFarmSupply(item.id)}
                              disabled={!canAfford}
                              className={`pixel-btn px-2 py-1 text-[8.5px] font-bold border border-[#2e1005] ${
                                canAfford
                                  ? 'bg-[#15803d] text-[#fffbeb]'
                                  : 'bg-[#d6d3d1] text-[#78716c]'
                              }`}
                            >
                              BUY ${item.cost}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              {/* Speech Bubble Pointer Tail Pointing Right at Shopkeeper */}
              <div
                className="hidden sm:block absolute top-14 -right-4 w-0 h-0"
                style={{
                  borderTop: '12px solid transparent',
                  borderBottom: '12px solid transparent',
                  borderLeft: '16px solid #2e1005',
                }}
              />
            </div>
          )}

          {/* ================================================================ */}
          {/* FULL PERSON #2: TOWN CUSTOMER (Clicks for speech bubble too!)    */}
          {/* ================================================================ */}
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
                className="mb-2 w-60 bg-[#fffbeb] text-[#2e1005] border-4 border-[#2e1005] p-2.5 shadow-[4px_4px_0px_#2e1005] text-[9.5px] leading-snug relative animate-in zoom-in-95"
              >
                <div className="font-bold text-[#0284c7] text-[8.5px] mb-1 flex items-center justify-between">
                  <span>TOWN RESIDENT LEO</span>
                  <button
                    onClick={() => setActiveSpeaker(null)}
                    className="text-[#ef4444] font-bold"
                  >
                    ✕
                  </button>
                </div>
                &ldquo;{isEmpty ? theme.customerQuoteEmpty : theme.customerQuoteStocked}&rdquo;
                <div className="mt-2">
                  <button
                    onClick={() => setActiveSpeaker('shopkeeper')}
                    className="pixel-btn w-full py-1 bg-[#0284c7] text-white border border-[#2e1005] text-[8px] font-bold"
                  >
                    💬 Talk to {theme.personName}
                  </button>
                </div>
              </div>
            )}

            <img
              src="/assets/sprites/person_customer.png"
              alt="Town Customer"
              className="w-20 h-32 object-contain drop-shadow-[0_6px_6px_rgba(0,0,0,0.45)] group-hover:scale-105 transition-transform"
            />
            <span className="px-2 py-0.5 bg-[#1e293b] text-[#bae6fd] border border-[#7dd3fc] text-[8px] font-bold -mt-2">
              {isEmpty ? 'Hungry Villager' : 'Happy Customer'}
            </span>
          </div>

          {/* ================================================================ */}
          {/* PLAYER FARMER AVATAR INSIDE THE SHOP (Walks where you click!)    */}
          {/* ================================================================ */}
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
            <span className="px-1.5 py-0.5 bg-[#15803d] text-[#fffbeb] border border-[#86efac] text-[7.5px] font-bold -mt-1">
              YOU
            </span>
          </div>

          {/* Bottom Front Door Exit Welcome Mat */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              sounds.playClick();
              closeTownBuilding();
            }}
            className="absolute bottom-2 left-1/2 -translate-x-1/2 px-5 py-1.5 bg-[#78350f] hover:bg-[#92400e] text-[#fde68a] border-2 border-[#fde68a] shadow-lg text-[9.5px] font-bold flex items-center gap-2 z-20"
          >
            <DoorOpen className="w-3.5 h-3.5" />
            <span>STEP OUTSIDE TO MAIN STREET</span>
          </button>
        </div>
      </div>
    </div>
  );
}
