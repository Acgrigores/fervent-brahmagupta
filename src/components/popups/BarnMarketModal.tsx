'use client';

import React from 'react';
import { useGameState } from '@/context/GameStateContext';
import { CropInventoryKey } from '@/types/game';
import { sounds } from '@/utils/soundEffects';
import { X, DollarSign } from 'lucide-react';

const BARN_CROP_PRICES: Array<{
  key: CropInventoryKey;
  label: string;
  price: number;
  icon: string;
}> = [
  { key: 'wheat', label: 'Wheat', price: 15, icon: '/assets/crops/produce_wheat.png' },
  { key: 'corn', label: 'Sweet Corn', price: 12, icon: '/assets/crops/produce_corn.png' },
  { key: 'apple', label: 'Oasis Apples', price: 16, icon: '/assets/crops/produce_apple.png' },
  { key: 'coffee_beans', label: 'Coffee Beans', price: 18, icon: '/assets/crops/produce_coffee.png' },
  { key: 'rice', label: 'Tidal Rice', price: 15, icon: '/assets/crops/produce_rice.png' },
  { key: 'sunflower', label: 'Tundra Flowers', price: 13, icon: '/assets/crops/produce_tundra_flower.png' },
];

export default function BarnMarketModal() {
  const { isBarnModalOpen, setIsBarnModalOpen, cropInventory, sellCropToFarm, townMoney } = useGameState();

  if (!isBarnModalOpen) return null;

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/75 backdrop-blur-sm animate-in fade-in duration-150 font-pixel"
    >
      <div className="relative w-full max-w-lg pixel-panel overflow-hidden text-[#2e1005] shadow-2xl">
        <div className="flex items-center justify-between p-4 border-b-4 border-[#2e1005] bg-[#78350f] text-[#fffbeb]">
          <div>
            <h3 className="font-pixel-heading text-xs sm:text-sm text-[#fde68a]">
              🌾 RED BARN CROP MARKET
            </h3>
            <p className="text-[10px] text-[#fed7aa] mt-0.5">
              Sell harvested crops to the farm for cash (${townMoney})
            </p>
          </div>
          <button
            onClick={() => {
              sounds.playClick();
              setIsBarnModalOpen(false);
            }}
            className="p-1 pixel-btn-red text-[10px]"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 bg-[#fcf6e8] space-y-2.5 max-h-[65vh] overflow-y-auto">
          {BARN_CROP_PRICES.map((item) => {
            const count = cropInventory[item.key] || 0;
            return (
              <div
                key={item.key}
                className="flex items-center justify-between gap-3 p-2.5 bg-[#fffbf2] border-2 border-[#5c2c16]"
              >
                <div className="flex items-center gap-2.5">
                  <img
                    src={item.icon}
                    alt={item.label}
                    className="w-8 h-8 object-contain border border-[#5c2c16] bg-[#fef3c7] p-0.5"
                  />
                  <div>
                    <div className="text-[11px] font-bold text-[#2e1005]">{item.label}</div>
                    <div className="text-[9.5px] text-[#78350f]">
                      In Bag: <strong>{count}</strong> • ${item.price} each
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => sellCropToFarm(item.key, 1)}
                    disabled={count < 1}
                    className={`px-3 py-1.5 text-[9.5px] font-bold border-2 flex items-center gap-1 ${
                      count >= 1
                        ? 'bg-[#bbf7d0] hover:bg-[#86efac] text-[#052e16] border-[#14532d] cursor-pointer'
                        : 'bg-[#e7e5e4] text-[#78716c] border-[#a8a29e] cursor-not-allowed'
                    }`}
                  >
                    <DollarSign className="w-3 h-3" />
                    <span>Sell 1 (+${item.price})</span>
                  </button>
                  {count > 1 && (
                    <button
                      onClick={() => sellCropToFarm(item.key, count)}
                      className="px-2.5 py-1.5 text-[9.5px] font-bold border-2 bg-[#fde68a] hover:bg-[#fcd34d] text-[#451a03] border-[#78350f] cursor-pointer"
                    >
                      Sell All (+${item.price * count})
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
