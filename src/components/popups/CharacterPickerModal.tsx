'use client';

import React, { useEffect, useState } from 'react';
import { useGameState } from '@/context/GameStateContext';
import { sounds } from '@/utils/soundEffects';
import type { CharacterConfig, HairLength } from '@/types/game';
import {
  SKIN_TONES,
  HAIR_COLORS,
  HAIR_OPTIONS,
  composeCharacterDataUrl,
} from '@/utils/characterSprite';
import { Check, Palette, Scissors, Sparkles } from 'lucide-react';

export default function CharacterPickerModal() {
  const {
    isCharacterPickerOpen,
    characterConfig,
    confirmCharacterPicker,
    hasPickedCharacter,
  } = useGameState();

  const [draftConfig, setDraftConfig] = useState<CharacterConfig>(characterConfig);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [blinkPreviewUrl, setBlinkPreviewUrl] = useState<string | null>(null);
  const [isBlinking, setIsBlinking] = useState(false);

  useEffect(() => {
    if (isCharacterPickerOpen) {
      setDraftConfig(characterConfig);
    }
  }, [isCharacterPickerOpen, characterConfig]);

  useEffect(() => {
    if (!isCharacterPickerOpen) return;
    let cancelled = false;
    Promise.all([
      composeCharacterDataUrl(draftConfig, { cropToBounds: true, eyesOpen: true }),
      composeCharacterDataUrl(draftConfig, { cropToBounds: true, eyesOpen: false }),
    ])
      .then(([openUrl, blinkUrl]) => {
        if (!cancelled) {
          if (openUrl) setPreviewUrl(openUrl);
          if (blinkUrl) setBlinkPreviewUrl(blinkUrl);
        }
      })
      .catch((err) => console.warn('Preview composition failed:', err));
    return () => {
      cancelled = true;
    };
  }, [draftConfig, isCharacterPickerOpen]);

  useEffect(() => {
    if (!isCharacterPickerOpen || !blinkPreviewUrl) return;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    const intervalId = setInterval(() => {
      setIsBlinking(true);
      timeoutId = setTimeout(() => setIsBlinking(false), 130);
    }, 2800);
    return () => {
      clearInterval(intervalId);
      if (timeoutId) clearTimeout(timeoutId);
      setIsBlinking(false);
    };
  }, [isCharacterPickerOpen, blinkPreviewUrl]);

  if (!isCharacterPickerOpen) return null;

  const handleSelectSkin = (hex: string) => {
    sounds.playClick();
    setDraftConfig((prev) => ({ ...prev, skinColor: hex }));
  };

  const handleSelectHairColor = (hex: string) => {
    sounds.playClick();
    setDraftConfig((prev) => ({ ...prev, hairColor: hex }));
  };

  const handleSelectHair = (hairLength: HairLength) => {
    sounds.playClick();
    setDraftConfig((prev) => ({ ...prev, hairLength }));
  };

  const handleConfirm = () => {
    confirmCharacterPicker(draftConfig);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-5 bg-stone-950/80 backdrop-blur-sm animate-in fade-in duration-200 font-pixel">
      <div className="relative w-full max-w-xl pixel-panel overflow-hidden text-[#2e1005] shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header - Retro Wooden Plank */}
        <div className="flex items-center justify-between p-3.5 sm:p-4 border-b-4 border-[#2e1005] bg-[#5c2c16] text-[#fffbeb] flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-[#fffbeb] border-2 border-[#fde68a] flex items-center justify-center p-0.5 shadow-inner overflow-hidden">
              <img
                src="/assets/sow-good-logo.png"
                alt="Sow Good Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <h2 className="font-pixel-heading text-xs sm:text-sm text-[#fde68a] tracking-wider">
                CREATE YOUR FARMER
              </h2>
              <p className="text-[8.5px] sm:text-[9.5px] text-[#fde68a]/80 mt-0.5">
                Customize your look before exploring Honeybrook
              </p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 portrait:p-3 overflow-y-auto bg-[#fcf6e8] flex flex-col sm:flex-row gap-5 portrait:gap-3 items-center sm:items-stretch">
          {/* Live Character Preview */}
          <div className="w-full sm:w-48 flex-shrink-0 flex flex-col items-center justify-center p-4 portrait:py-2.5 pixel-card bg-gradient-to-b from-[#d9f99d] via-[#bbf7d0] to-[#86efac] border-2 border-[#15803d]">
            <div className="relative w-32 h-44 portrait:h-32 flex items-end justify-center">
              {/* Ground shadow */}
              <div className="absolute bottom-1 w-20 h-3.5 rounded-full bg-black/30 blur-[1px]" />
              {previewUrl ? (
                <img
                  src={isBlinking && blinkPreviewUrl ? blinkPreviewUrl : previewUrl}
                  alt="Character Preview"
                  className="relative z-10 max-h-40 portrait:max-h-28 w-auto object-contain drop-shadow-[0_3px_4px_rgba(0,0,0,0.25)]"
                />
              ) : (
                <div className="w-24 h-36 flex items-center justify-center text-[9px] text-[#14532d]">
                  Loading...
                </div>
              )}
            </div>
            <span className="mt-2 px-2 py-0.5 bg-[#15803d] text-[#fffbeb] border border-[#bbf7d0] text-[8px] font-bold uppercase tracking-wider">
              Your Farmer
            </span>
          </div>

          {/* Controls */}
          <div className="flex-1 w-full flex flex-col justify-between gap-3.5">
            {/* Skin Color Picker */}
            <div className="p-3 pixel-card bg-[#fffbeb] border-2 border-[#d97706]">
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-[#78350f] text-[10px] uppercase flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-[#b45309]" />
                  Skin Color
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {SKIN_TONES.map((hex) => {
                  const selected = draftConfig.skinColor.toLowerCase() === hex.toLowerCase();
                  return (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => handleSelectSkin(hex)}
                      style={{ backgroundColor: hex }}
                      aria-label="Select skin color"
                      className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-transform ${
                        selected
                          ? 'border-[#2e1005] scale-110 ring-2 ring-[#f59e0b]'
                          : 'border-[#78350f]/50 hover:scale-105'
                      }`}
                    >
                      {selected && (
                        <Check className="w-4 h-4 text-[#2e1005] drop-shadow-[0_0_2px_rgba(255,255,255,0.9)]" />
                      )}
                    </button>
                  );
                })}

                {/* Custom Color Input */}
                <label className="relative w-8 h-8 rounded-full border-2 border-dashed border-[#78350f] flex items-center justify-center cursor-pointer hover:scale-105 transition-transform bg-gradient-to-tr from-[#fde68a] via-[#fca5a5] to-[#fdba74] overflow-hidden">
                  <input
                    type="color"
                    value={draftConfig.skinColor}
                    onChange={(e) => setDraftConfig((prev) => ({ ...prev, skinColor: e.target.value }))}
                    className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                    aria-label="Custom skin color"
                  />
                  <span className="text-[9px] font-bold text-[#2e1005] pointer-events-none">+</span>
                </label>
              </div>
            </div>

            {/* Hair Color Picker */}
            <div className="p-3 pixel-card bg-[#fffbeb] border-2 border-[#d97706]">
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-[#78350f] text-[10px] uppercase flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-[#b45309]" />
                  Hair Color
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {HAIR_COLORS.map((hex) => {
                  const selected = draftConfig.hairColor.toLowerCase() === hex.toLowerCase();
                  return (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => handleSelectHairColor(hex)}
                      style={{ backgroundColor: hex }}
                      aria-label="Select hair color"
                      className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-transform ${
                        selected
                          ? 'border-[#2e1005] scale-110 ring-2 ring-[#f59e0b]'
                          : 'border-[#78350f]/50 hover:scale-105'
                      }`}
                    >
                      {selected && (
                        <Check className="w-4 h-4 text-white drop-shadow-[0_0_2px_rgba(0,0,0,0.9)]" />
                      )}
                    </button>
                  );
                })}

                {/* Custom Hair Color Input */}
                <label className="relative w-8 h-8 rounded-full border-2 border-dashed border-[#78350f] flex items-center justify-center cursor-pointer hover:scale-105 transition-transform bg-gradient-to-tr from-[#f9a8d4] via-[#93c5fd] to-[#fde047] overflow-hidden">
                  <input
                    type="color"
                    value={draftConfig.hairColor}
                    onChange={(e) => setDraftConfig((prev) => ({ ...prev, hairColor: e.target.value }))}
                    className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                    aria-label="Custom hair color"
                  />
                  <span className="text-[9px] font-bold text-[#2e1005] pointer-events-none">+</span>
                </label>
              </div>
            </div>

            {/* Hair Length Picker */}
            <div className="p-3 pixel-card bg-[#fffbeb] border-2 border-[#d97706]">
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-[#78350f] text-[10px] uppercase flex items-center gap-1.5">
                  <Scissors className="w-3.5 h-3.5 text-[#b45309]" />
                  Hair Length
                </span>
                <span className="text-[8.5px] text-[#78350f]/80 capitalize">
                  {draftConfig.hairLength}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {HAIR_OPTIONS.map((opt) => {
                  const selected = draftConfig.hairLength === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectHair(opt.id)}
                      className={`py-2 px-2 border-2 text-[9.5px] font-bold uppercase transition-all flex flex-col items-center gap-1 ${
                        selected
                          ? 'bg-[#fef08a] border-[#2e1005] text-[#2e1005] shadow-[0_2px_0_#2e1005]'
                          : 'bg-white border-[#d6d3d1] text-[#57534e] hover:border-[#78350f]'
                      }`}
                    >
                      <img
                        src={opt.src}
                        alt={opt.label}
                        className="w-10 h-10 object-contain"
                      />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Confirm Button */}
            <button
              type="button"
              onClick={handleConfirm}
              className="w-full py-2.5 px-4 pixel-btn-green text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>{hasPickedCharacter ? 'Save Character' : 'Start Playing'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
