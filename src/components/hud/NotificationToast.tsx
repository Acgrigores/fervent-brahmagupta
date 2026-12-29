'use client';

import React from 'react';
import { useGameState } from '@/context/GameStateContext';
import { Sprout } from 'lucide-react';

export default function NotificationToast() {
  const { notification } = useGameState();

  if (!notification) return null;

  return (
    <div className="fixed top-16 portrait:top-20 left-1/2 -translate-x-1/2 z-50 max-w-[92vw] sm:max-w-xl animate-in slide-in-from-top duration-200 pointer-events-none font-pixel">
      <div className="flex items-center gap-2.5 px-4 py-2.5 bg-[#fffdf4] border-[3px] border-[#5c2c16] rounded-xl shadow-[0_4px_0_rgba(62,26,6,0.35)] text-[10px] sm:text-[11px] font-bold text-[#3b200d]">
        <div className="w-6 h-6 rounded-md bg-[#fef08a] border-2 border-[#5c2c16] flex items-center justify-center flex-shrink-0 shadow-inner">
          <Sprout className="w-3.5 h-3.5 text-[#15803d]" />
        </div>
        <span className="leading-snug">{notification}</span>
      </div>
    </div>
  );
}
