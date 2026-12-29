'use client';

import React, { useState, useEffect } from 'react';
import { useGameState, CROP_SEED_CATALOG, CROP_GROW_DURATION_MS } from '@/context/GameStateContext';
import { FARM_CROPS, ANIMALS, BIOMES_INFO } from '@/data/animals';
import { FARMER_INTRO_DIALOGUES, FARMER_CONSULT_GREETING } from '@/data/dialogues';
import { FarmCropBiome } from '@/types/game';
import { sounds } from '@/utils/soundEffects';
import { X, ArrowRight, Droplets } from 'lucide-react';

type ConsultTopic = FarmCropBiome | 'water_pledge' | 'grandma_cookies';

const FARM_CROP_ORDER: FarmCropBiome[] = [
  'grasslands',
  'lake',
  'desert',
  'forest',
  'reefs',
  'tundra',
];

export default function FarmerModal() {
  const {
    isFarmerIntroOpen,
    closeFarmerIntroModal,
    hasCompletedFarmerIntro,
    completeFarmerIntro,
    farmerIntroStep: introStep,
    setFarmerIntroStep: setIntroStep,
    retireFarmerToTown,
    isFarmerConsultOpen,
    closeFarmerConsultModal,
    restoration,
    setCurrentBiome,
    cropPlots,
    ownedSeeds,
    ownedUpgrades,
    canCropGrow,
    openFarmSupply,
    openCropModal,
    forceGrowCrop,
    openQuestModal,
    quests,
  } = useGameState();

  const [selectedTopic, setSelectedTopic] = useState<ConsultTopic>('grasslands');
  const [now, setNow] = useState(Date.now());
  const [isPortrait, setIsPortrait] = useState(false);
  useEffect(() => {
    const check = () => setIsPortrait(window.innerHeight > window.innerWidth);
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
    };
  }, []);
  const [introScreenPos, setIntroScreenPos] = useState<{ x: number; y: number }>(() => ({
    x: typeof window !== 'undefined' ? window.innerWidth * 0.5 : 500,
    y: typeof window !== 'undefined' ? window.innerHeight * 0.5 : 320,
  }));
  const [consultScreenPos, setConsultScreenPos] = useState<{ x: number; y: number }>(() => ({
    x: typeof window !== 'undefined' ? window.innerWidth * 0.72 : 700,
    y: typeof window !== 'undefined' ? window.innerHeight * 0.65 : 420,
  }));

  useEffect(() => {
    const onIntroPos = (e: Event) => {
      const detail = (e as CustomEvent<{ x: number; y: number }>).detail;
      if (detail) setIntroScreenPos(detail);
    };
    const onConsultPos = (e: Event) => {
      const detail = (e as CustomEvent<{ x: number; y: number }>).detail;
      if (detail) setConsultScreenPos(detail);
    };
    window.addEventListener('farmer-intro-screen-pos', onIntroPos);
    window.addEventListener('farmer-consult-screen-pos', onConsultPos);
    return () => {
      window.removeEventListener('farmer-intro-screen-pos', onIntroPos);
      window.removeEventListener('farmer-consult-screen-pos', onConsultPos);
    };
  }, []);

  useEffect(() => {
    if (isFarmerIntroOpen || isFarmerConsultOpen) {
      window.dispatchEvent(new CustomEvent('request-npc-screen-pos'));
    }
  }, [isFarmerIntroOpen, isFarmerConsultOpen]);

  const isWaterPledgeCompleted = Boolean(quests?.find((q) => q.id === 'quest_clearing')?.completed);
  const isFarmGrassRestored = (restoration['clearing'] || 0) >= 80 || isWaterPledgeCompleted;

  // Compute all actionable crop & farm questions (including suboptimal production!).
  // Prioritize planted crops with suboptimal yield or active ecological crises first.
  const suboptimalOptions: ConsultTopic[] = [];
  const otherActionableOptions: ConsultTopic[] = [];
  for (const biomeKey of FARM_CROP_ORDER) {
    // Prairie Wheat & Prairie are closed off until the farm grass is fixed.
    if (biomeKey === 'grasslands' && !isFarmGrassRestored) continue;

    const plot = cropPlots[biomeKey];
    const isPlanted = Boolean(plot?.planted);
    const hasSeedsInBag = Boolean(ownedSeeds[biomeKey]);
    const hasUpgrade = Boolean(ownedUpgrades[biomeKey]);
    const seedInfo = CROP_SEED_CATALOG.find((s) => s.biome === biomeKey);
    const isPrecedingGrown = seedInfo ? canCropGrow(seedInfo.precedingBiome) : true;
    const isFlourished = (restoration[biomeKey] || 0) >= 80;
    const isGrowing = isPlanted && plot?.status === 'growing';

    const isUnlocked = isPlanted || hasSeedsInBag || isPrecedingGrown;
    const needsAction = !isPlanted || !isFlourished || !hasUpgrade || isGrowing;
    if (isUnlocked && needsAction) {
      if (isPlanted && isFlourished && !hasUpgrade) {
        suboptimalOptions.push(biomeKey);
      } else {
        otherActionableOptions.push(biomeKey);
      }
    }
  }
  const rawActionableOptions: ConsultTopic[] = [...suboptimalOptions, ...otherActionableOptions];
  if (!isWaterPledgeCompleted) {
    rawActionableOptions.push('water_pledge');
  }

  const availableOptions: ConsultTopic[] = [...rawActionableOptions];
  if (availableOptions.length < 3) {
    availableOptions.push('grandma_cookies');
  }

  useEffect(() => {
    if (isFarmerIntroOpen) {
      setIntroStep(0);
      if (FARMER_INTRO_DIALOGUES.length <= 1) {
        completeFarmerIntro();
      }
    }
  }, [isFarmerIntroOpen, completeFarmerIntro, setIntroStep]);

  useEffect(() => {
    if (isFarmerConsultOpen && !availableOptions.includes(selectedTopic)) {
      setSelectedTopic(availableOptions[0] ?? 'grandma_cookies');
    }
  }, [isFarmerConsultOpen, availableOptions, selectedTopic]);

  useEffect(() => {
    if (!isFarmerConsultOpen) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [isFarmerConsultOpen]);

  // 1. Retiring Farmer Intro Speech Bubble (attached to Farmer Barnaby in-world!)
  if (isFarmerIntroOpen) {
    const isLastIntroStep = introStep >= FARMER_INTRO_DIALOGUES.length - 1;
    const clampedLeft = isPortrait
      ? `clamp(calc(min(92vw, 340px) / 2 + 8px), ${introScreenPos.x}px, calc(100vw - min(92vw, 340px) / 2 - 8px))`
      : `clamp(200px, ${introScreenPos.x}px, calc(100vw - 200px))`;
    const clampedTop = isPortrait
      ? `clamp(285px, calc(${introScreenPos.y}px - 8px), calc(100dvh - 68px))`
      : `clamp(250px, calc(${introScreenPos.y}px - 8px), calc(100vh - 24px))`;
    return (
      <div className="fixed inset-0 z-40 pointer-events-none font-pixel">
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          style={{ left: clampedLeft, top: clampedTop, transform: 'translate(-50%, -100%)' }}
          className="pointer-events-auto fixed w-[340px] sm:w-[390px] portrait:w-[min(92vw,340px)] flex flex-col items-center animate-in fade-in zoom-in-95 duration-150"
        >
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

            <div className="mt-2.5 flex items-center justify-between">
              <span className="text-[8.5px] font-bold text-[#78350f]/70">
                {introStep + 1} / {FARMER_INTRO_DIALOGUES.length}
              </span>
              <button
                onClick={() => {
                  sounds.playClick();
                  if (isLastIntroStep) {
                    closeFarmerIntroModal();
                    return;
                  }
                  const nextStep = introStep + 1;
                  setIntroStep(nextStep);
                  if (nextStep >= FARMER_INTRO_DIALOGUES.length - 1) {
                    completeFarmerIntro();
                  }
                }}
                className={`text-[9.5px] font-bold text-[#15803d] hover:text-[#14532d] flex items-center gap-1 cursor-pointer ${
                  !isLastIntroStep ? 'animate-pulse' : ''
                }`}
              >
                <span>{isLastIntroStep ? 'Close' : 'Next'}</span>
                <span>{isLastIntroStep ? '✕' : '▸'}</span>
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

          {hasCompletedFarmerIntro && (
            <div className="mt-5 flex flex-wrap justify-center gap-2 animate-in fade-in zoom-in-95 duration-150">
              <button
                onClick={retireFarmerToTown}
                className="px-4 py-1.5 rounded-full bg-[#bbf7d0] hover:bg-[#86efac] text-[#052e16] border-2 border-[#14532d] shadow-[0_3px_0_#14532d] active:translate-y-0.5 text-[10px] font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <span>Take Over the Farm!</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => {
                  sounds.playClick();
                  closeFarmerIntroModal();
                  openQuestModal('wildfire_quench');
                }}
                className="px-3.5 py-1.5 rounded-full bg-[#bae6fd] hover:bg-[#7dd3fc] text-[#0c4a6e] border-2 border-[#0369a1] shadow-[0_3px_0_#0369a1] active:translate-y-0.5 text-[10px] font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <span>{isWaterPledgeCompleted ? 'Water Pledge Completed' : 'Ask About Water Usage'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 2. Retired Farmer Poolside Speech Bubble (Grandma-style, no dark popup!)
  if (!isFarmerConsultOpen) return null;

  const isWaterTopic = selectedTopic === 'water_pledge';
  const isGrandmaCookiesTopic = selectedTopic === 'grandma_cookies';
  const selectedCrop: FarmCropBiome =
    isWaterTopic || isGrandmaCookiesTopic ? 'grasslands' : selectedTopic;
  const crop = FARM_CROPS[selectedCrop];
  const biomeInfo = BIOMES_INFO[selectedCrop];
  const currentRestoration = restoration[selectedCrop] || 0;
  const isFlourished = currentRestoration >= 80;
  const currentPlot = cropPlots[selectedCrop] || {
    status: 'empty',
    planted: false,
    growDurationMs: CROP_GROW_DURATION_MS,
    harvestCount: 0,
  };
  const isPlanted = Boolean(currentPlot.planted);
  const hasSeedsInBag = Boolean(ownedSeeds[selectedCrop]);
  const hasUpgrade = Boolean(ownedUpgrades[selectedCrop]);
  const harm = crop.agronomicHarm;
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
  if (isGrandmaCookiesTopic) {
    adviceLine =
      "Grandma Evelyn's oatmeal cookies? Well I'll be—I haven't had one in ages! Tell you what, let me stroll right over and say hello!";
  } else if (isWaterTopic) {
    adviceLine = isWaterPledgeCompleted
      ? "Thank you kindly for signing the Water Usage Pledge! Your daily water-saving habits are keeping the valley's aquifers full and our farm drought-free."
      : "Droughts are drying out the valley's groundwater! Take the Water Usage Pledge to commit to water-saving habits and keep the farm's grass flourishing.";
  } else if (!isPlanted) {
    if (hasSeedsInBag) {
      adviceLine = `You already have ${seedInfo?.name || 'those seeds'} in your bag! Head to the farm and click the empty plot to plant them and open the path to ${biomeInfo.name}.`;
    } else if (isPrecedingGrown) {
      adviceLine = `${seedInfo?.precedingCropName} can now grow! Visit Honeybrook Farm Supply to buy ${seedInfo?.name} for $${seedInfo?.cost}.`;
    } else {
      adviceLine = `Seeds for ${crop.name} stay locked at Farm Supply until ${seedInfo?.precedingCropName} can grow on your farm.`;
    }
  } else if (!isFlourished) {
    adviceLine = !hasUpgrade
      ? `${crop.name} faces two harm factors: first, ${biomeInfo.name} is in crisis—talk to ${guardianAnimal?.name || 'its guardian'} to revive growth! Second, ${harm.problemShort.toLowerCase()} makes production suboptimal (1x)—buy ${harm.bayerUpgradeName} ($${harm.cost}) at Farm Supply to double yield to 2x!`
      : `${crop.name} already has ${harm.shortUpgradeName} ready for 2x yield, but it's still withering because ${biomeInfo.name} needs help! Travel there and talk to ${guardianAnimal?.name || 'the guardian'} to restore the ecosystem.`;
  } else if (!hasUpgrade) {
    adviceLine = isGrowing
      ? `Sprouts mature in ${formattedTime}, but watch out: ${harm.farmerSuboptimalAdvice}`
      : harm.farmerSuboptimalAdvice;
  } else if (isGrowing) {
    adviceLine = `${crop.name} is sprouting at optimal 2x production with ${harm.shortUpgradeName}! ${formattedTime} remaining until harvest.`;
  } else {
    adviceLine = `${crop.name} is flourishing at full 2x optimal yield thanks to ${harm.shortUpgradeName}! Harvest it on the farm and sell it in Honeybrook Town.`;
  }

  const clampedConsultLeft = isPortrait
    ? `clamp(calc(min(94vw, 355px) / 2 + 8px), ${consultScreenPos.x}px, calc(100vw - min(94vw, 355px) / 2 - 8px))`
    : `clamp(210px, ${consultScreenPos.x}px, calc(100vw - 210px))`;
  const clampedConsultTop = isPortrait
    ? `clamp(370px, calc(${consultScreenPos.y}px - 8px), calc(100dvh - 68px))`
    : `clamp(340px, calc(${consultScreenPos.y}px - 8px), calc(100vh - 24px))`;

  return (
    <div className="fixed inset-0 z-40 pointer-events-none font-pixel">
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        style={{ left: clampedConsultLeft, top: clampedConsultTop, transform: 'translate(-50%, -100%)' }}
        className="pointer-events-auto fixed w-[355px] sm:w-[410px] portrait:w-[min(94vw,355px)] flex flex-col items-center animate-in fade-in zoom-in-95 duration-150"
      >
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

          {/* Actionable Dialogue Options (scrollable if >3 crops need attention) */}
          <div className="flex flex-col gap-1.5 my-2 max-h-[126px] overflow-y-auto pr-1">
            {availableOptions.map((topic) => {
              const isSelected = selectedTopic === topic;
              if (topic === 'water_pledge') {
                return (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setSelectedTopic('water_pledge');
                    }}
                    className={`w-full px-2.5 py-1.5 rounded-lg border-2 text-[9px] font-bold flex items-center gap-1.5 cursor-pointer ${
                      isSelected
                        ? 'bg-[#bae6fd] border-[#0369a1] text-[#0c4a6e]'
                        : 'bg-[#e0f2fe]/70 border-[#bae6fd] text-[#0369a1] hover:border-[#0369a1]'
                    }`}
                  >
                    <Droplets className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>Ask About Farm Grass &amp; Water Usage</span>
                  </button>
                );
              }
              if (topic === 'grandma_cookies') {
                return (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setSelectedTopic('grandma_cookies');
                    }}
                    className={`w-full px-2.5 py-1.5 rounded-lg border-2 text-[9px] font-bold flex items-center gap-1.5 cursor-pointer ${
                      isSelected
                        ? 'bg-[#fed7aa] border-[#9a3412] text-[#431407]'
                        : 'bg-[#ffedd5]/70 border-[#fdba74] text-[#9a3412] hover:border-[#9a3412]'
                    }`}
                  >
                    <span>Encourage him to try Grandma&apos;s cookies</span>
                  </button>
                );
              }
              const c = FARM_CROPS[topic];
              const tPlot = cropPlots[topic];
              const tPlanted = Boolean(tPlot?.planted);
              const tFlourished = (restoration[topic] || 0) >= 80;
              const tUpgraded = Boolean(ownedUpgrades[topic]);
              const labelText = !tPlanted
                ? `Ask how to plant ${c.produceName || c.name}`
                : tFlourished && !tUpgraded
                ? `Why is ${c.produceName || c.name} production suboptimal?`
                : !tFlourished && !tUpgraded
                ? `Why is ${c.produceName || c.name} dying & suboptimal?`
                : `Ask about ${c.produceName || c.name}`;
              return (
                <button
                  key={topic}
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setSelectedTopic(topic);
                  }}
                  className={`w-full px-2.5 py-1.5 rounded-lg border-2 text-[9px] font-bold flex items-center gap-1.5 truncate cursor-pointer ${
                    isSelected
                      ? 'bg-[#fef08a] border-[#5c2c16] text-[#3b200d]'
                      : 'bg-[#f5e6c8]/60 border-[#d6d3d1] text-[#5c2c16] hover:border-[#5c2c16]'
                  }`}
                >
                  <img src={c.produceIcon || c.icon} alt="" className="w-3.5 h-3.5 object-contain flex-shrink-0" />
                  <span className="truncate">{labelText}</span>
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
          {isGrandmaCookiesTopic ? (
            <button
              onClick={() => {
                sounds.playClick();
                closeFarmerConsultModal();
                window.dispatchEvent(new CustomEvent('farmer-visit-grandma'));
              }}
              className="px-3.5 py-1.5 rounded-full bg-[#fed7aa] hover:bg-[#fdba74] text-[#431407] border-2 border-[#9a3412] shadow-[0_3px_0_#9a3412] text-[9.5px] font-bold cursor-pointer"
            >
              Send Barnaby to Grandma&apos;s
            </button>
          ) : isWaterTopic ? (
            <button
              onClick={() => {
                sounds.playClick();
                closeFarmerConsultModal();
                openQuestModal('wildfire_quench');
              }}
              className="px-3.5 py-1.5 rounded-full bg-[#bae6fd] hover:bg-[#7dd3fc] text-[#0c4a6e] border-2 border-[#0369a1] shadow-[0_3px_0_#0369a1] text-[9.5px] font-bold cursor-pointer"
            >
              {isWaterPledgeCompleted ? 'Review Water Usage Pledge' : 'Take Water Usage Pledge'}
            </button>
          ) : (
            <>
              {!isPlanted && !hasSeedsInBag && isPrecedingGrown && (
                <button
                  onClick={() => {
                    sounds.playClick();
                    closeFarmerConsultModal();
                    openFarmSupply('seeds');
                  }}
                  className="px-3.5 py-1.5 rounded-full bg-[#fef08a] hover:bg-[#fde047] text-[#451a03] border-2 border-[#5c2c16] shadow-[0_3px_0_#5c2c16] text-[9.5px] font-bold cursor-pointer"
                >
                  Buy Seeds at Farm Supply
                </button>
              )}
              {isPlanted && !hasUpgrade && (
                <button
                  onClick={() => {
                    sounds.playClick();
                    closeFarmerConsultModal();
                    openFarmSupply('upgrades');
                  }}
                  className="px-3.5 py-1.5 rounded-full bg-[#fef08a] hover:bg-[#fde047] text-[#451a03] border-2 border-[#5c2c16] shadow-[0_3px_0_#5c2c16] text-[9.5px] font-bold cursor-pointer"
                >
                  Buy {harm.shortUpgradeName} (${harm.cost})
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
                  Go to {biomeInfo.name}
                </button>
              )}
              {isPlanted && (
                <button
                  onClick={() => {
                    sounds.playClick();
                    closeFarmerConsultModal();
                    openCropModal(selectedCrop);
                  }}
                  className="px-3 py-1.5 rounded-full bg-[#e0f2fe] hover:bg-[#bae6fd] text-[#0c4a6e] border-2 border-[#0369a1] shadow-[0_3px_0_#0369a1] text-[9.5px] font-bold cursor-pointer"
                >
                  Harm Factors Info
                </button>
              )}
              {isGrowing && (
                <button
                  onClick={() => forceGrowCrop(selectedCrop)}
                  className="px-3.5 py-1.5 rounded-full bg-[#fef08a] hover:bg-[#fde047] text-[#451a03] border-2 border-[#5c2c16] shadow-[0_3px_0_#5c2c16] text-[9.5px] font-bold cursor-pointer"
                >
                  Instant Grow
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
