'use client';

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { getGrandmaDialogues } from '@/data/dialogues';
import { sounds } from '@/utils/soundEffects';

interface GrandmaDialogueOverlayProps {
  isBarnabyMode: boolean;
  grandmaDialogStep: number;
  onNextStep: (totalLines: number) => void;
  grandmaScreenPos: { x: number; y: number };
  cookieGiven: boolean;
  onTakeCookie: () => void;
  onClose: () => void;
}

export default function GrandmaDialogueOverlay({
  isBarnabyMode,
  grandmaDialogStep,
  onNextStep,
  grandmaScreenPos,
  cookieGiven,
  onTakeCookie,
  onClose,
}: GrandmaDialogueOverlayProps) {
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

  const grandmaDialogues = getGrandmaDialogues(isBarnabyMode);
  const clampedStep = Math.min(grandmaDialogStep, grandmaDialogues.length - 1);
  const isLastStep = clampedStep >= grandmaDialogues.length - 1;
  const currentGrandmaLine = grandmaDialogues[clampedStep];
  const clampedLeft = isPortrait
    ? `clamp(calc(min(92vw, 340px) / 2 + 8px), ${grandmaScreenPos.x}px, calc(100vw - min(92vw, 340px) / 2 - 8px))`
    : `clamp(185px, ${grandmaScreenPos.x}px, calc(100vw - 185px))`;
  const clampedTop = isPortrait
    ? `clamp(260px, calc(${grandmaScreenPos.y}px - 8px), calc(100dvh - 68px))`
    : `clamp(240px, calc(${grandmaScreenPos.y}px - 8px), calc(100vh - 24px))`;

  return (
    <div className="fixed inset-0 z-40 pointer-events-none font-pixel">
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        style={{ left: clampedLeft, top: clampedTop, transform: 'translate(-50%, -100%)' }}
        className="pointer-events-auto fixed w-[340px] sm:w-[355px] portrait:w-[min(92vw,340px)] flex flex-col items-center animate-in fade-in zoom-in-95 duration-150"
      >
        <div className="relative w-full bg-[#fffdf4] text-[#3b200d] rounded-[26px] border-[3px] border-[#5c2c16] px-5 pt-5 pb-4 shadow-[0_6px_0_rgba(62,26,6,0.32)]">
          <div className="absolute -top-3.5 left-5 px-3 py-0.5 rounded-full bg-[#7e22ce] text-[#fffbeb] border-2 border-[#3b200d] text-[9.5px] font-bold shadow-sm">
            Grandma Evelyn
          </div>

          <button
            onClick={() => {
              sounds.playClick();
              onClose();
            }}
            className="absolute top-2.5 right-3 w-5 h-5 rounded-full bg-[#f5e6c8] hover:bg-[#fca5a5] text-[#5c2c16] flex items-center justify-center transition-colors"
            title="Close"
          >
            <X className="w-3 h-3" />
          </button>

          <p className="text-[11px] leading-relaxed text-[#3b200d] pr-3">
            &ldquo;{currentGrandmaLine}&rdquo;
          </p>

          <div className="mt-2.5 flex items-center justify-between">
            <span className="text-[8.5px] font-bold text-[#78350f]/70">
              {clampedStep + 1} / {grandmaDialogues.length}
            </span>
            <button
              onClick={() => {
                sounds.playClick();
                if (isLastStep) {
                  onClose();
                } else {
                  onNextStep(grandmaDialogues.length);
                }
              }}
              className={`text-[9.5px] font-bold text-[#7e22ce] hover:text-[#581c87] flex items-center gap-1 cursor-pointer ${
                !isLastStep ? 'animate-pulse' : ''
              }`}
            >
              <span>{isLastStep ? 'Close' : 'Next'}</span>
              <span>{isLastStep ? '✕' : '▸'}</span>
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

        {!isBarnabyMode && !cookieGiven && isLastStep && (
          <button
            onClick={onTakeCookie}
            className="mt-5 px-4 py-1.5 rounded-full bg-[#fef08a] hover:bg-[#fde047] text-[#451a03] border-2 border-[#5c2c16] shadow-[0_3px_0_#5c2c16] active:translate-y-0.5 text-[10px] font-bold flex items-center gap-1.5 animate-bounce cursor-pointer"
          >
            <span>Pick Up Money (+$15)</span>
          </button>
        )}
      </div>
    </div>
  );
}
