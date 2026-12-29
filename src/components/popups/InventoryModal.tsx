'use client';

import React from 'react';
import { useGameState, CROP_SEED_CATALOG, CROP_UPGRADE_CATALOG } from '@/context/GameStateContext';
import { FARM_CROPS } from '@/data/animals';
import { CropInventoryKey } from '@/types/game';
import { sounds } from '@/utils/soundEffects';
import { X, Backpack, DollarSign, Sprout } from 'lucide-react';

const INVENTORY_CROPS: Array<{
  key: CropInventoryKey;
  label: string;
  price: number;
  icon: string;
  usedAt: string;
}> = [
  { key: 'wheat', label: 'Wheat', price: 15, icon: '/assets/crops/produce_wheat.png', usedAt: 'Bakery, Diner & Red Barn' },
  { key: 'corn', label: 'Sweet Corn', price: 12, icon: '/assets/crops/produce_corn.png', usedAt: 'Grocer, Diner & Red Barn' },
  { key: 'apple', label: 'Oasis Apples', price: 16, icon: '/assets/crops/produce_apple.png', usedAt: 'Grocer, Diner & Red Barn' },
  { key: 'coffee_beans', label: 'Coffee Beans', price: 18, icon: '/assets/crops/produce_coffee.png', usedAt: 'Coffee Shop, Red Barn & 2x Speed' },
  { key: 'rice', label: 'Tidal Rice', price: 15, icon: '/assets/crops/produce_rice.png', usedAt: 'Grocer, Diner & Red Barn' },
  { key: 'sunflower', label: 'Tundra Flowers', price: 13, icon: '/assets/crops/produce_sunflower.png', usedAt: 'Florist, Grocer, Diner & Red Barn' },
];

export default function InventoryModal() {
  const {
    isInventoryOpen,
    setIsInventoryOpen,
    cropInventory,
    ownedSeeds,
    ownedUpgrades,
    cropPlots,
    townMoney,
    drinkCoffee,
    speedBoostUntil,
    openCropModal,
  } = useGameState();

  if (!isInventoryOpen) return null;

  const totalCrops = Object.values(cropInventory).reduce((sum, count) => sum + (count || 0), 0);
  const totalEstimatedValue = INVENTORY_CROPS.reduce(
    (sum, item) => sum + (cropInventory[item.key] || 0) * item.price,
    0
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/75 backdrop-blur-sm animate-in fade-in duration-150 font-pixel">
      <div className="relative w-full max-w-2xl pixel-panel overflow-hidden text-[#2e1005] shadow-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b-4 border-[#2e1005] bg-[#5c2c16] text-[#fffbeb]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-[#78350f] border-2 border-[#fde68a] flex items-center justify-center shadow-inner">
              <Backpack className="w-4 h-4 text-[#fde68a]" />
            </div>
            <div>
              <h3 className="font-pixel-heading text-xs sm:text-sm text-[#fde68a]">
                FARMER&apos;S INVENTORY
              </h3>
              <p className="text-[9.5px] text-[#fed7aa] mt-0.5">
                Harvested produce &amp; seeds ready for Honeybrook Town or Red Barn Market
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              sounds.playClick();
              setIsInventoryOpen(false);
            }}
            className="p-1 pixel-btn-red text-[10px]"
            title="Close Inventory"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Summary Banner */}
        <div className="grid grid-cols-3 gap-2.5 p-3 bg-[#fefce8] border-b-2 border-[#5c2c16]">
          <div className="text-center border-r-2 border-[#5c2c16] pr-2">
            <span className="text-[8.5px] text-[#78350f] uppercase">TOTAL CROPS</span>
            <div className="text-sm font-bold text-[#15803d] mt-0.5">{totalCrops}</div>
          </div>
          <div className="text-center border-r-2 border-[#5c2c16] px-2">
            <span className="text-[8.5px] text-[#78350f] uppercase">EST. VALUE</span>
            <div className="text-sm font-bold text-[#b45309] mt-0.5">${totalEstimatedValue}</div>
          </div>
          <div className="text-center pl-2">
            <span className="text-[8.5px] text-[#78350f] uppercase">FARM CASH</span>
            <div className="text-sm font-bold text-[#15803d] flex items-center justify-center gap-0.5 mt-0.5">
              <DollarSign className="w-3.5 h-3.5" />
              <span>{townMoney}</span>
            </div>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 bg-[#fcf6e8] space-y-4 overflow-y-auto flex-1">
          {speedBoostUntil && speedBoostUntil > Date.now() && (
            <div className="p-2.5 bg-[#fef08a] border-2 border-[#ca8a04] text-[#451a03] text-[10px] font-bold flex items-center justify-between">
              <span>☕ Espresso Rush Active! You have 2x walking speed.</span>
              <span>
                {Math.ceil((speedBoostUntil - Date.now()) / 1000)}s left
              </span>
            </div>
          )}
          {/* Harvested Crops */}
          <div>
            <h4 className="text-[10px] font-bold text-[#5c2c16] uppercase tracking-wide mb-2">
              Harvested Crops
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {INVENTORY_CROPS.map((item) => {
                const count = cropInventory[item.key] || 0;
                const hasStock = count > 0;
                return (
                  <div
                    key={item.key}
                    className={`flex items-center justify-between gap-3 p-2.5 border-2 ${
                      hasStock
                        ? 'bg-[#fffbf2] border-[#5c2c16]'
                        : 'bg-[#f5f5f4] border-[#a8a29e] opacity-75'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={item.icon}
                        alt={item.label}
                        className="w-9 h-9 object-contain border border-[#5c2c16] bg-[#fef3c7] p-0.5 flex-shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold text-[#2e1005] truncate">
                          {item.label}
                        </div>
                        <div className="text-[8.5px] text-[#78350f] truncate">
                          ${item.price} each • {item.usedAt}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      {item.key === 'coffee_beans' && hasStock && (
                        <button
                          onClick={() => drinkCoffee(false)}
                          className="px-2 py-1 border-2 bg-[#fef08a] hover:bg-[#fde047] border-[#92400e] text-[#451a03] text-[9px] font-bold cursor-pointer"
                          title="Drink 1 Coffee for 2x walking speed for 2 minutes!"
                        >
                          ☕ Drink (2x Speed)
                        </button>
                      )}
                      <div
                        className={`px-2.5 py-1 border-2 text-xs font-bold ${
                          hasStock
                            ? 'bg-[#dcfce7] border-[#15803d] text-[#14532d]'
                            : 'bg-[#e7e5e4] border-[#a8a29e] text-[#78716c]'
                        }`}
                      >
                        x{count}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Owned Seeds */}
          <div className="pt-2 border-t-2 border-[#ecd9ba]">
            <h4 className="text-[10px] font-bold text-[#5c2c16] uppercase tracking-wide mb-2 flex items-center gap-1.5">
              <Sprout className="w-3.5 h-3.5 text-[#15803d]" />
              <span>Seed Satchel</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {CROP_SEED_CATALOG.map((seed) => {
                const isPlanted = Boolean(cropPlots[seed.biome]?.planted);
                const isOwned = Boolean(ownedSeeds[seed.biome]);
                return (
                  <div
                    key={seed.id}
                    className={`flex items-center justify-between gap-2 p-2 border-2 text-[9.5px] ${
                      isPlanted
                        ? 'bg-[#f0fdf4] border-[#15803d] text-[#14532d]'
                        : isOwned
                        ? 'bg-[#fefce8] border-[#ca8a04] text-[#713f12]'
                        : 'bg-[#f5f5f4] border-[#d6d3d1] text-[#78716c]'
                    }`}
                  >
                    <span className="font-bold truncate">{seed.name}</span>
                    <span className="text-[8.5px] font-bold uppercase flex-shrink-0">
                      {isPlanted ? 'Planted' : isOwned ? 'In Satchel' : 'Not Owned'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bayer Crop Upgrades & Harm Factor Status */}
          <div className="pt-2 border-t-2 border-[#ecd9ba]">
            <h4 className="text-[10px] font-bold text-[#5c2c16] uppercase tracking-wide mb-2 flex items-center gap-1.5">
              <span>🔬 Bayer Crop Science Upgrades &amp; Harm Factors</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {CROP_UPGRADE_CATALOG.map((upgrade) => {
                const crop = FARM_CROPS[upgrade.biome];
                const isUpgraded = Boolean(ownedUpgrades[upgrade.biome]);
                const isPlanted = Boolean(cropPlots[upgrade.biome]?.planted);
                return (
                  <div
                    key={upgrade.id}
                    className={`p-2 border-2 text-[9px] flex items-center justify-between gap-2 ${
                      isUpgraded
                        ? 'bg-[#f0fdf4] border-[#15803d] text-[#14532d]'
                        : isPlanted
                        ? 'bg-[#fffbeb] border-[#d97706] text-[#78350f]'
                        : 'bg-[#f5f5f4] border-[#d6d3d1] text-[#78716c]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-bold truncate">{crop.produceName || crop.name}</div>
                      <div className="text-[8px] truncate">
                        {isUpgraded
                          ? `✓ ${upgrade.shortUpgradeName} (2x Yield)`
                          : `⚠️ ${upgrade.problemShort} (1x Yield)`}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        sounds.playClick();
                        setIsInventoryOpen(false);
                        openCropModal(upgrade.biome);
                      }}
                      className="px-2 py-1 border border-[#5c2c16] bg-[#fef3c7] hover:bg-[#fde68a] text-[#451a03] text-[8px] font-bold flex-shrink-0 cursor-pointer"
                    >
                      Inspect
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 border-t-2 border-[#5c2c16] bg-[#fffbf2] flex items-center justify-between gap-2">
          <span className="text-[8.5px] text-[#78350f]">
            Tip: Sell crops at the Red Barn or Honeybrook Town shops!
          </span>
          <button
            onClick={() => {
              sounds.playClick();
              setIsInventoryOpen(false);
            }}
            className="pixel-btn px-4 py-1.5 text-[9.5px] font-bold"
          >
            CLOSE
          </button>
        </div>
      </div>
    </div>
  );
}
