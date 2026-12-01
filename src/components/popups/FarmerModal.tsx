'use client';

import React, { useState, useEffect } from 'react';
import { useGameState, CROP_SEED_CATALOG } from '@/context/GameStateContext';
import { FARM_CROPS, ANIMALS, BIOMES_INFO } from '@/data/animals';
import { FARMER_INTRO_DIALOGUES, FARMER_CONSULT_GREETING } from '@/data/dialogues';
import { FarmCropBiome } from '@/types/game';
import { sounds } from '@/utils/soundEffects';
import { X, ArrowRight } from 'lucide-react';

const FARM_CROP_ORDER: FarmCropBiome[] = [
  'grasslands',
  'lake',
  'desert',
  'forest',
  'tundra',
  'reefs',
];

export default function FarmerModal() {
  const {
    isFarmerIntroOpen,
    closeFarmerIntroModal,
    retireFarmerToTown,
    isFarmerConsultOpen,
    closeFarmerConsultModal,
    restoration,
    setCurrentBiome,
    cropPlots,
    ownedSeeds,
    canCropGrow,
    openTownBuilding,
    forceGrowCrop,
  } = useGameState();

  const [introStep, setIntroStep] = useState(0);
  const [selectedCrop, setSelectedCrop] = useState<FarmCropBiome>('grasslands');
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (isFarmerIntroOpen) setIntroStep(0);
  }, [isFarmerIntroOpen]);

  useEffect(() => {
    if (!isFarmerConsultOpen) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [isFarmerConsultOpen]);

  // 1. Retiring Farmer Intro Speech Bubble (Grandma-style, no dark popup!)
  if (isFarmerIntroOpen) {
    return (
      <div className="fixed inset-0 z-40 pointer-events-none font-pixel flex items-center justify-center">
        <div className="pointer-events-auto relative w-[350px] sm:w-[400px] -translate-y-12 flex flex-col items-center animate-in fade-in zoom-in-95 duration-150">
          <div className="relative w-full bg-[#fffdf4] text-[#3b200d] rounded-[26px] border-[3px] border-[#5c2c16] px-5 pt-5 pb-4 shadow-[0_6px_0_rgba(62,26,6,0.32)]">
            <div className="absolute -top-3.5 left-5 px-3 py-0.5 rounded-full bg-[#15803d] text-[#fffbeb] border-2 border-[#3b200d] text-[9.5px] font-bold shadow-sm">
              Farmer Barnaby
            </div>

            <button
              onClick={() => {
                sounds.playClick();
                closeFarmerIntroModal();
              }}
              className="absolute top-2.5 right-3 w-5 h-5 rounded-full bg-[#f5e6c8] hover:bg-[#fca5a5] text-[#5c2c16] flex items-center justify-center transition-colors"
              title="Close"
            >
              <X className="w-3 h-3" />
            </button>

            <p className="text-[11px] leading-relaxed text-[#3b200d] pr-3">
              &ldquo;{FARMER_INTRO_DIALOGUES[introStep]}&rdquo;
            </p>

            <div className="mt-2 flex justify-end">
              <button
                onClick={() => {
                  sounds.playClick();
                  setIntroStep((prev) => (prev + 1) % FARMER_INTRO_DIALOGUES.length);
                }}
                className="text-[9.5px] font-bold text-[#15803d] hover:text-[#14532d] flex items-center gap-1 cursor-pointer animate-pulse"
              >
                <span>Next</span>
                <span>▸</span>
              </button>
            </div>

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

          <button
            onClick={retireFarmerToTown}
            className="mt-5 px-4 py-1.5 rounded-full bg-[#bbf7d0] hover:bg-[#86efac] text-[#052e16] border-2 border-[#14532d] shadow-[0_3px_0_#14532d] active:translate-y-0.5 text-[10px] font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <span>🌾 Take Over the Farm!</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  // 2. Retired Farmer Poolside Speech Bubble (Grandma-style, no dark popup!)
  if (!isFarmerConsultOpen) return null;

  const crop = FARM_CROPS[selectedCrop];
  const biomeInfo = BIOMES_INFO[selectedCrop];
  const currentRestoration = restoration[selectedCrop] || 0;
  const isFlourished = currentRestoration >= 80;
  const currentPlot = cropPlots[selectedCrop] || {
    status: 'empty',
    planted: false,
    growDurationMs: 20 * 60 * 1000,
    harvestCount: 0,
  };
  const isPlanted = Boolean(currentPlot.planted);
  const hasSeedsInBag = Boolean(ownedSeeds[selectedCrop]);
  const seedInfo = CROP_SEED_CATALOG.find((s) => s.biome === selectedCrop);
  const isPrecedingGrown = seedInfo ? canCropGrow(seedInfo.precedingBiome) : true;
  const isGrowing = isPlanted && currentPlot.status === 'growing';
  const guardianAnimal = crop.guardianAnimalId ? ANIMALS[crop.guardianAnimalId] : null;

  const timeRemainingMs =
    isGrowing && currentPlot.plantedAt
      ? Math.max(0, currentPlot.growDurationMs - (now - currentPlot.plantedAt))
      : 0;
  const minutesLeft = Math.floor(timeRemainingMs / 60000);
  const secondsLeft = Math.floor((timeRemainingMs % 60000) / 1000);
  const formattedTime = `${minutesLeft.toString().padStart(2, '0')}:${secondsLeft
    .toString()
    .padStart(2, '0')}`;

  let adviceLine = '';
  if (!isPlanted) {
    if (hasSeedsInBag) {
      adviceLine = `You already have ${seedInfo?.name || 'those seeds'} in your bag! Head to the farm and click the empty plot to plant them and open the path to ${biomeInfo.name}.`;
    } else if (isPrecedingGrown) {
      adviceLine = `${seedInfo?.precedingCropName} can now grow! Visit Oakvale Farm Supply to buy ${seedInfo?.name} for $${seedInfo?.cost}.`;
    } else {
      adviceLine = `Seeds for ${crop.name} stay locked at Farm Supply until ${seedInfo?.precedingCropName} can grow on your farm.`;
    }
  } else if (isGrowing) {
    adviceLine = `${crop.name} is sprouting! ${formattedTime} remaining until harvest.`;
  } else if (isFlourished) {
    adviceLine = `${crop.name} is flourishing! Harvest it on the farm and sell it in Oakvale Town.`;
  } else {
    adviceLine = `${crop.name} is withering because ${biomeInfo.name} needs help! Travel there and talk to ${guardianAnimal?.name || 'the guardian'} to restore the ecosystem.`;
  }

  return (
    <div className="fixed inset-0 z-40 pointer-events-none font-pixel flex items-end sm:items-center justify-end p-4 sm:pr-12">
      <div className="pointer-events-auto relative w-[355px] sm:w-[410px] flex flex-col items-center animate-in fade-in zoom-in-95 duration-150">
        {/* Classic Rounded Game Speech Bubble */}
        <div className="relative w-full bg-[#fffdf4] text-[#3b200d] rounded-[26px] border-[3px] border-[#5c2c16] px-5 pt-5 pb-4 shadow-[0_6px_0_rgba(62,26,6,0.32)]">
          <div className="absolute -top-3.5 left-5 px-3 py-0.5 rounded-full bg-[#0284c7] text-[#fffbeb] border-2 border-[#3b200d] text-[9.5px] font-bold shadow-sm">
            Farmer Barnaby (Poolside)
          </div>

          <button
            onClick={() => {
              sounds.playClick();
              closeFarmerConsultModal();
            }}
            className="absolute top-2.5 right-3 w-5 h-5 rounded-full bg-[#f5e6c8] hover:bg-[#fca5a5] text-[#5c2c16] flex items-center justify-center transition-colors"
            title="Close"
          >
            <X className="w-3 h-3" />
          </button>

          <p className="text-[10px] text-[#0369a1] font-bold mb-1.5 pr-4">
            &ldquo;{FARMER_CONSULT_GREETING}&rdquo;
          </p>

          {/* Compact Crop Selector Pills inside bubble */}
          <div className="grid grid-cols-3 gap-1.5 my-2">
            {FARM_CROP_ORDER.map((biomeKey) => {
              const c = FARM_CROPS[biomeKey];
              const isSelected = selectedCrop === biomeKey;
              return (
                <button
                  key={biomeKey}
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setSelectedCrop(biomeKey);
                  }}
                  className={`px-2 py-1 rounded-lg border-2 text-[8.5px] font-bold flex items-center gap-1 truncate cursor-pointer ${
                    isSelected
                      ? 'bg-[#fef08a] border-[#5c2c16] text-[#3b200d]'
                      : 'bg-[#f5e6c8]/60 border-[#d6d3d1] text-[#5c2c16] hover:border-[#5c2c16]'
                  }`}
                >
                  <img src={c.produceIcon || c.icon} alt="" className="w-3.5 h-3.5 object-contain flex-shrink-0" />
                  <span className="truncate">{c.produceName || c.name}</span>
                </button>
              );
            })}
          </div>

          <p className="text-[10.5px] leading-relaxed text-[#3b200d] mt-1.5">
            &ldquo;{adviceLine}&rdquo;
          </p>

          {/* Pointer Tail */}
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

        {/* External Action Pills OUTSIDE the bubble (matching Grandma's) */}
        <div className="mt-4 flex flex-wrap justify-center gap-1.5">
          {!isPlanted && !hasSeedsInBag && isPrecedingGrown && (
            <button
              onClick={() => {
                sounds.playClick();
                closeFarmerConsultModal();
                openTownBuilding('farm_supply');
              }}
              className="px-3.5 py-1.5 rounded-full bg-[#fef08a] hover:bg-[#fde047] text-[#451a03] border-2 border-[#5c2c16] shadow-[0_3px_0_#5c2c16] text-[9.5px] font-bold cursor-pointer"
            >
              🛒 Visit Farm Supply
            </button>
          )}
          {isPlanted && !isFlourished && (
            <button
              onClick={() => {
                sounds.playClick();
                closeFarmerConsultModal();
                setCurrentBiome(selectedCrop);
              }}
              className="px-3.5 py-1.5 rounded-full bg-[#bbf7d0] hover:bg-[#86efac] text-[#052e16] border-2 border-[#14532d] shadow-[0_3px_0_#14532d] text-[9.5px] font-bold cursor-pointer"
            >
              🧭 Go to {biomeInfo.name}
            </button>
          )}
          {isGrowing && (
            <button
              onClick={() => forceGrowCrop(selectedCrop)}
              className="px-3.5 py-1.5 rounded-full bg-[#fef08a] hover:bg-[#fde047] text-[#451a03] border-2 border-[#5c2c16] shadow-[0_3px_0_#5c2c16] text-[9.5px] font-bold cursor-pointer"
            >
              ⚡ Instant Grow
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
