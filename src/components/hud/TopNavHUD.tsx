'use client';

import React, { useState, useEffect } from 'react';
import { useGameState } from '@/context/GameStateContext';
import { sounds } from '@/utils/soundEffects';
import {
  Coins,
  Volume2,
  VolumeX,
  Settings,
  Sparkles,
  RotateCcw,
  X,
  FlaskConical,
  DollarSign,
  Backpack,
  Bug,
  Unlock,
  HeartPulse,
  Glasses,
} from 'lucide-react';

export default function TopNavHUD() {
  const {
    globalFlourish,
    restoration,
    totalCoins,
    townMoney,
    cropInventory,
    testHarvestCrop,
    testHarvestAllCrops,
    testUnlockAllCropsAndPaths,
    toggleAllBiomesHealth,
    addTownMoney,
    townFoodSupplyPercent,
    settings,
    updateSettings,
    setIsProfileOpen,
    setIsInventoryOpen,
    isSettingsOpen,
    setIsSettingsOpen,
    isTestHarvestOpen,
    setIsTestHarvestOpen,
    resetGame,
    isMovementBlocked,
    speedBoostUntil,
  } = useGameState();

  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!speedBoostUntil || speedBoostUntil <= Date.now()) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [speedBoostUntil]);

  const speedRemainingSec = speedBoostUntil && speedBoostUntil > now
    ? Math.ceil((speedBoostUntil - now) / 1000)
    : 0;
  const speedMin = Math.floor(speedRemainingSec / 60);
  const speedSec = speedRemainingSec % 60;

  const totalInventoryCrops = Object.values(cropInventory).reduce((sum, count) => sum + (count || 0), 0);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSettingsOpen(false);
  };

  const handleReset = () => {
    sounds.playClick();
    if (confirm('Are you sure you want to reset all game progress, coins, and crop restoration back to the beginning?')) {
      resetGame();
      setIsSettingsOpen(false);
    }
  };

  return (
    <>
      {/* Top HUD Bar - Sow Good Games Banner */}
      <header
        className="w-full bg-[#1c1917] bg-cover bg-center bg-no-repeat border-b-4 border-[#2e1005] px-3 py-2 portrait:px-2 portrait:py-1.5 z-30 flex portrait:flex-wrap items-center justify-between gap-3 portrait:gap-x-2 portrait:gap-y-1.5 select-none text-[#fffbeb] shadow-md font-pixel"
        style={{ backgroundImage: "url('/assets/sow-good-banner.png')" }}
      >
        {/* Logo & Theme Title */}
        <div className="flex items-center gap-2.5 portrait:gap-1.5">
          <div className="w-9 h-9 portrait:w-7 portrait:h-7 rounded-none bg-[#fffbeb] border-2 border-[#fde68a] flex items-center justify-center p-0.5 shadow-inner overflow-hidden flex-shrink-0">
            <img
              src="/assets/sow-good-logo.png"
              alt="Sow Good Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <h1 className="font-pixel-heading text-xs portrait:text-[9.5px] tracking-wider text-[#fde68a] drop-shadow-[1px_1px_0px_#2e1005]">
              SOW GOOD
            </h1>
          </div>
        </div>

        {/* Global Flourish Bar (Middle) */}
        <div className="flex-1 max-w-xs md:max-w-md hidden sm:flex portrait:flex portrait:min-w-[76px] flex-col gap-1 portrait:gap-0.5">
          <div className="flex items-center justify-between text-[10px] portrait:text-[8px] drop-shadow-[1px_1px_0px_#2e1005]">
            <span className="text-[#fde68a] flex items-center gap-1 portrait:gap-0.5">
              <Sparkles className="w-3 h-3 portrait:w-2.5 portrait:h-2.5 text-[#fbbf24]" />
              <span>FLOURISH:</span>
            </span>
            <span className="font-bold text-[#86efac]">{globalFlourish}%</span>
          </div>

          <div className="w-full bg-[#2e1005] h-3 portrait:h-2 border-2 border-[#1a0802] p-0.5 shadow-inner">
            <div
              className="h-full transition-all duration-500 bg-gradient-to-r from-[#ea580c] via-[#eab308] to-[#22c55e]"
              style={{ width: `${globalFlourish}%` }}
            />
          </div>
        </div>

        {/* Portrait-Only Row 1 Cash & Food Summary */}
        <div
          className="hidden portrait:flex items-center gap-1 px-1.5 py-0.5 bg-[#2e1005] border border-[#fde68a] text-[#86efac] text-[8.5px] font-bold shadow-inner flex-shrink-0"
          title="Honeybrook Town Cash & Town Food Supply Level"
        >
          <div className="flex items-center gap-0.5">
            <DollarSign className="w-3 h-3 text-[#fde68a]" />
            <span>${townMoney}</span>
          </div>
          <span className="text-[#fde68a]/60">|</span>
          <span className={townFoodSupplyPercent > 0 ? 'text-[#86efac]' : 'text-[#f87171]'}>
            {townFoodSupplyPercent}%
          </span>
        </div>

        {/* Right HUD Controls (Pixel Farm Buttons) */}
        <div className="flex items-center gap-1.5 portrait:w-full portrait:justify-between portrait:gap-1 portrait:flex-wrap">
          {speedRemainingSec > 0 && (
            <div
              className="flex items-center gap-1 px-2 py-1 portrait:px-1.5 portrait:py-0.5 bg-[#fef08a] border-2 border-[#ca8a04] text-[#451a03] text-[9.5px] portrait:text-[8px] font-bold shadow-inner animate-pulse"
              title="Coffee Rush: 2x movement speed active!"
            >
              <span>2x SPEED</span>
              <span>{speedMin}:{speedSec.toString().padStart(2, '0')}</span>
            </div>
          )}

          {/* Honeybrook Town Cash & Food Supply */}
          <div
            className="flex portrait:hidden items-center gap-1.5 px-2.5 py-1 bg-[#2e1005] border border-[#fde68a] text-[#86efac] text-[10px] font-bold shadow-inner"
            title="Honeybrook Town Cash & Town Food Supply Level"
          >
            <div className="flex items-center gap-0.5">
              <DollarSign className="w-3.5 h-3.5 text-[#fde68a]" />
              <span>${townMoney}</span>
            </div>
            <span className="text-[#fde68a]/60 hidden sm:inline">|</span>
            <span className="text-[#fde68a] text-[9px] hidden sm:inline" title="Town Food Supply Level (0-100%)">
              Food: <span className={townFoodSupplyPercent > 0 ? 'text-[#86efac]' : 'text-[#f87171]'}>{townFoodSupplyPercent}%</span>
            </span>
          </div>

          {/* Test Harvest Menu Button */}
          <button
            onClick={() => {
              sounds.playClick();
              setIsTestHarvestOpen(!isTestHarvestOpen);
            }}
            className="pixel-btn flex items-center gap-1 px-2 py-1 portrait:px-1.5 text-[10px] bg-[#15803d] text-[#fffbeb] border-[#86efac] font-bold shadow-md hover:bg-[#166534]"
            title="Open Test Harvest Menu"
          >
            <FlaskConical className="w-3.5 h-3.5 text-[#fde68a]" />
            <span className="font-extrabold text-[#fde68a] hidden md:inline portrait:hidden">TEST HARVEST</span>
          </button>

          {/* Test Unlock All Crops & Paths Button */}
          <button
            onClick={() => {
              sounds.playClick();
              testUnlockAllCropsAndPaths();
            }}
            className="pixel-btn flex items-center gap-1 px-2 py-1 portrait:px-1.5 text-[10px] bg-[#9a3412] text-[#fffbeb] border-[#fdba74] font-bold shadow-md hover:bg-[#7c2d12]"
            title="Unlock All Crops & Biome Paths (Testing)"
          >
            <Unlock className="w-3.5 h-3.5 text-[#fde68a]" />
            <span className="font-extrabold text-[#fde68a] hidden md:inline portrait:hidden">UNLOCK ALL</span>
          </button>

          {/* Toggle Health of All Biomes Button */}
          {(() => {
            const allBiomesHealthy = (['clearing', 'forest', 'lake', 'tundra', 'grasslands', 'desert', 'reefs'] as const).every(
              (b) => (restoration[b] || 0) >= 80
            );
            return (
              <button
                onClick={toggleAllBiomesHealth}
                className={`pixel-btn flex items-center gap-1 px-2 py-1 portrait:px-1.5 text-[10px] font-bold shadow-md ${
                  allBiomesHealthy
                    ? 'bg-[#0f766e] text-[#fffbeb] border-[#5eead4] hover:bg-[#115e59]'
                    : 'bg-[#7f1d1d] text-[#fffbeb] border-[#fca5a5] hover:bg-[#991b1b]'
                }`}
                title="Toggle all biomes between Healthy and Polluted"
              >
                <HeartPulse className="w-3.5 h-3.5 text-[#fde68a]" />
                <span className="font-extrabold text-[#fde68a] hidden md:inline portrait:hidden">
                  {allBiomesHealthy ? 'BIOMES: HEALTHY' : 'BIOMES: POLLUTED'}
                </span>
              </button>
            );
          })()}

          {/* Farmer Inventory Button */}
          <button
            onClick={() => {
              if (isMovementBlocked) return;
              sounds.playClick();
              setIsInventoryOpen(true);
            }}
            className="pixel-btn flex items-center gap-1 px-2.5 py-1 portrait:px-1.5 text-[10px] portrait:text-[9px]"
            title="Open Farmer's Inventory"
          >
            <Backpack className="w-3.5 h-3.5 text-[#fde68a]" />
            <span className="font-bold hidden md:inline portrait:hidden">INVENTORY</span>
            <span className="px-1 py-0.2 bg-[#2e1005] border border-[#fde68a] text-[#86efac] text-[9px] portrait:text-[8.5px] font-bold">
              {totalInventoryCrops}
            </span>
          </button>

          {/* Farm Treasury & Impact Button */}
          <button
            onClick={() => {
              if (isMovementBlocked) return;
              sounds.playClick();
              setIsProfileOpen(true);
            }}
            className="pixel-btn flex items-center gap-1 px-2.5 py-1 portrait:px-1.5 text-[10px] portrait:text-[9px]"
            title="Farm Treasury & Impact"
          >
            <Coins className="w-3.5 h-3.5 text-[#fde68a]" />
            <span className="font-bold">{totalCoins.toLocaleString()}</span>
          </button>

          {/* Report a Bug Link Button */}
          <a
            href="https://forms.gle/STpJGSr22mNuzVvm8"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => sounds.playClick()}
            className="pixel-btn flex items-center gap-1 px-2 py-1 portrait:px-1.5 text-[10px]"
            title="Report a Bug"
          >
            <Bug className="w-3.5 h-3.5 text-[#fca5a5]" />
            <span className="font-bold hidden md:inline portrait:hidden">REPORT A BUG</span>
          </a>

          {/* Sound Toggle Button */}
          <button
            onClick={() => {
              sounds.playClick();
              updateSettings({ soundEnabled: !settings.soundEnabled });
            }}
            className="p-2 portrait:p-1.5 rounded-xl bg-white hover:bg-amber-50 border border-stone-300 text-stone-700 hover:text-stone-900 transition-all shadow-sm active:scale-95"
            title={settings.soundEnabled ? 'Mute Audio & Biome Music' : 'Enable Audio & Biome Music'}
          >
            {settings.soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-[#86efac]" /> : <VolumeX className="w-3.5 h-3.5 text-[#fca5a5]" />}
          </button>

          {/* Settings Button */}
          <button
            onClick={() => {
              if (isMovementBlocked) return;
              sounds.playClick();
              setIsSettingsOpen(true);
            }}
            className="pixel-btn p-1.5 text-[10px]"
            title="Game & AI Settings"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Test Harvest Menu Dropdown Modal */}
      {isTestHarvestOpen && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className="fixed inset-0 z-50 flex items-start justify-center pt-14 portrait:pt-20 portrait:pb-16 px-4 portrait:px-2.5 bg-stone-900/60 backdrop-blur-sm animate-in fade-in font-pixel select-none overflow-y-auto"
        >
          <div className="relative w-full max-w-lg pixel-panel p-4 text-[#2e1005] bg-[#fffbf2] border-4 border-[#5c2c16] shadow-2xl">
            <div className="flex items-center justify-between border-b-2 border-[#5c2c16] pb-2 mb-3">
              <h3 className="font-pixel-heading text-xs text-[#5c2c16] flex items-center gap-2">
                <FlaskConical className="w-4 h-4 text-[#b45309]" />
                <span>TEST HARVEST MENU</span>
              </h3>
              <button
                onClick={() => setIsTestHarvestOpen(false)}
                className="p-1 pixel-btn-red text-[9px]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <p className="text-[9.5px] text-[#78350f] mb-3 leading-snug">
              Click any button below to instantly harvest crops for testing the town shops (Bakery, Coffee Shop, Grocer, Diner, and Farm Supply Store):
            </p>

            {/* Individual Crop Harvest Buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-3">
              <button
                onClick={() => testHarvestCrop('wheat')}
                className="pixel-btn p-2 text-left flex flex-col justify-between text-[10px] bg-amber-50 hover:bg-amber-100"
              >
                <span className="font-bold flex items-center gap-1">Wheat</span>
                <span className="text-[8.5px] text-stone-600 mt-1">For Bakery & Diner</span>
              </button>

              <button
                onClick={() => testHarvestCrop('corn')}
                className="pixel-btn p-2 text-left flex flex-col justify-between text-[10px] bg-amber-50 hover:bg-amber-100"
              >
                <span className="font-bold flex items-center gap-1">Corn</span>
                <span className="text-[8.5px] text-stone-600 mt-1">For Grocer & Diner</span>
              </button>

              <button
                onClick={() => testHarvestCrop('apple')}
                className="pixel-btn p-2 text-left flex flex-col justify-between text-[10px] bg-amber-50 hover:bg-amber-100"
              >
                <span className="font-bold flex items-center gap-1">Apples</span>
                <span className="text-[8.5px] text-stone-600 mt-1">For Grocer & Diner</span>
              </button>

              <button
                onClick={() => testHarvestCrop('coffee_beans')}
                className="pixel-btn p-2 text-left flex flex-col justify-between text-[10px] bg-amber-50 hover:bg-amber-100"
              >
                <span className="font-bold flex items-center gap-1">Coffee Beans</span>
                <span className="text-[8.5px] text-stone-600 mt-1">Cafe & 2x Speed</span>
              </button>

              <button
                onClick={() => testHarvestCrop('sunflower')}
                className="pixel-btn p-2 text-left flex flex-col justify-between text-[10px] bg-amber-50 hover:bg-amber-100"
              >
                <span className="font-bold flex items-center gap-1">Flowers</span>
                <span className="text-[8.5px] text-stone-600 mt-1">For Florist & Diner</span>
              </button>
            </div>

            {/* Quick All-in-One Buttons */}
            <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t-2 border-[#5c2c16]">
              <button
                onClick={testHarvestAllCrops}
                className="pixel-btn flex-1 py-2 text-[10.5px] font-bold text-amber-950 bg-[#fde68a] flex items-center justify-center gap-1.5"
              >
                <span>HARVEST 1 OF EVERY CROP (+5)</span>
              </button>
              <button
                onClick={() => {
                  sounds.playCoin();
                  addTownMoney(50);
                }}
                className="pixel-btn py-2 px-3 text-[10.5px] font-bold text-emerald-950 bg-[#bbf7d0] flex items-center justify-center gap-1"
              >
                <DollarSign className="w-3.5 h-3.5 text-emerald-800" />
                <span>+$50 CASH</span>
              </button>
            </div>

            {/* Current Inventory Summary */}
            <div className="mt-3 p-2 bg-[#f5ebe0] border border-[#7f5539] text-[9.5px]">
              <span className="font-bold text-[#5c2c16]">Your Current Inventory: </span>
              <span>
                {cropInventory.wheat} Wheat • {cropInventory.coffee_beans} Coffee • {cropInventory.corn} Corn • {cropInventory.apple} Apple • {cropInventory.sunflower} Sunflower • {cropInventory.rice} Rice • ${townMoney} Cash
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal - Pixel Art Farm Theme with Reset Progress */}
      {isSettingsOpen && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm animate-in fade-in font-pixel"
        >
          <div className="relative w-full max-w-md pixel-panel p-5 portrait:p-3.5 portrait:overflow-y-auto text-[#2e1005]">
            <div className="flex items-center justify-between border-b-2 border-[#5c2c16] pb-2.5 mb-4">
              <h3 className="font-pixel-heading text-xs text-[#5c2c16] flex items-center gap-2">
                <Settings className="w-4 h-4 text-[#b45309]" />
                <span>GAME SETTINGS</span>
              </h3>
              <button
                onClick={() => setIsSettingsOpen(false)}
                className="p-1 pixel-btn-red text-[9px]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <form onSubmit={handleSaveSettings} className="space-y-4 text-[10px]">
              <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-stone-700 font-medium">Audio, Steps & Biome Music:</span>
                  <input
                    type="checkbox"
                    checked={settings.soundEnabled}
                    onChange={(e) => updateSettings({ soundEnabled: e.target.checked })}
                    className="accent-emerald-600 w-4 h-4 rounded cursor-pointer"
                  />
                </div>

                <div className="pt-2 border-t border-amber-200/80 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-stone-800 font-bold flex items-center gap-1.5">
                      <Glasses className="w-3.5 h-3.5 text-[#b45309]" />
                      <span>VR Mode (Google Cardboard):</span>
                    </div>
                    <p className="text-[8px] text-stone-600 leading-tight mt-0.5">
                      Split-screen 3D stereo + head tracking &amp; gaze tap on phone
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(settings.vrMode)}
                    onChange={(e) => {
                      const nextVr = e.target.checked;
                      sounds.playClick();
                      if (nextVr) {
                        try {
                          const DOE = (window as any).DeviceOrientationEvent;
                          if (typeof DOE?.requestPermission === 'function') {
                            DOE.requestPermission().catch(() => {});
                          }
                        } catch {}
                        try {
                          document.documentElement.requestFullscreen?.()?.catch?.(() => {});
                          (screen.orientation as any)?.lock?.('landscape')?.catch?.(() => {});
                        } catch {}
                        updateSettings({ vrMode: true });
                        setIsSettingsOpen(false);
                      } else {
                        try {
                          if (document.fullscreenElement) {
                            document.exitFullscreen?.()?.catch?.(() => {});
                          }
                          (screen.orientation as any)?.unlock?.();
                        } catch {}
                        updateSettings({ vrMode: false });
                      }
                    }}
                    className="accent-amber-600 w-4 h-4 rounded cursor-pointer flex-shrink-0"
                  />
                </div>
              </div>

              {/* Test Harvest Tools in Settings */}
              <div className="p-3 bg-emerald-50 border-2 border-emerald-600 space-y-2">
                <div className="font-bold text-emerald-900 text-[10px] flex items-center gap-1.5">
                  <FlaskConical className="w-3.5 h-3.5 text-emerald-700" />
                  <span>TEST HARVEST TOOLS:</span>
                </div>
                <p className="text-[8px] text-emerald-800">Harvest crops instantly for testing Honeybrook town shops:</p>
                <div className="grid grid-cols-3 gap-1">
                  <button type="button" onClick={() => testHarvestCrop('corn')} className="pixel-btn py-1 text-[8.5px]">+1 Corn</button>
                  <button type="button" onClick={() => testHarvestCrop('coffee_beans')} className="pixel-btn py-1 text-[8.5px]">+1 Coffee</button>
                  <button type="button" onClick={() => testHarvestCrop('wheat')} className="pixel-btn py-1 text-[8.5px]">+1 Wheat</button>
                  <button type="button" onClick={() => testHarvestCrop('sunflower')} className="pixel-btn py-1 text-[8.5px]">+1 Sunflwr</button>
                  <button type="button" onClick={() => testHarvestCrop('apple')} className="pixel-btn py-1 text-[8.5px]">+1 Apple</button>
                  <button type="button" onClick={() => testHarvestCrop('rice')} className="pixel-btn py-1 text-[8.5px]">+1 Rice</button>
                </div>
                <button
                  type="button"
                  onClick={testHarvestAllCrops}
                  className="w-full pixel-btn py-1 text-[9px] font-bold text-emerald-950 bg-emerald-200 mt-1"
                >
                  HARVEST 1 OF EVERY CROP (+6)
                </button>
              </div>

              {/* Reset Progress Button KEPT IN SETTINGS ONLY as requested */}
              <div className="p-3 bg-[#fee2e2] border-2 border-[#ef4444] space-y-2">
                <div className="text-[9px] text-[#991b1b] font-bold">
                  RESET PROGRESS:
                </div>
                <p className="text-[8px] text-[#7f1d1d] leading-tight">
                  Wipes all saved restoration, biome coins, and progress back to Day 1.
                </p>
                <button
                  type="button"
                  onClick={handleReset}
                  className="pixel-btn-red w-full py-1.5 text-[9px] font-bold flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>RESET ALL GAME PROGRESS</span>
                </button>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsSettingsOpen(false)}
                  className="pixel-btn px-3 py-1.5 text-[9px]"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  className="pixel-btn-green px-4 py-1.5 text-[9px] font-bold"
                >
                  SAVE SETTINGS
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
