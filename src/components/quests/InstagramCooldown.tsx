'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ExternalLink, Heart, Timer } from 'lucide-react';

export const INSTAGRAM_URL = 'https://www.instagram.com/';
const COOLDOWN_MS = 60_000;
const COOLDOWN_KEY = 'bloom_instagram_cooldown_ends_at';

/** Tracks the post-to-Instagram lock. The end time is saved so refreshing can't skip it. */
export function useInstagramCooldown() {
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [showThanks, setShowThanks] = useState(false);

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(COOLDOWN_KEY));
      // Never lock for longer than one cooldown, even if the device clock changed
      if (saved > Date.now()) setEndsAt(Math.min(saved, Date.now() + COOLDOWN_MS));
    } catch {
      // Storage unavailable: the cooldown still works until a refresh
    }
  }, []);

  useEffect(() => {
    if (endsAt === null) return;
    // Compare against the clock: browsers slow timers down while the Instagram tab is in front
    const tick = () => {
      const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left === 0) {
        setEndsAt(null);
        setShowThanks(true);
        try {
          localStorage.removeItem(COOLDOWN_KEY);
        } catch {
          // Ignore: an expired time is skipped on load
        }
      }
    };
    tick();
    const interval = setInterval(tick, 250);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [endsAt]);

  const startCooldown = () => {
    const end = Date.now() + COOLDOWN_MS;
    setSecondsLeft(COOLDOWN_MS / 1000);
    setEndsAt(end);
    setShowThanks(false);
    try {
      localStorage.setItem(COOLDOWN_KEY, String(end));
    } catch {
      // Storage unavailable: the cooldown still works until a refresh
    }
  };

  return {
    isCoolingDown: endsAt !== null && secondsLeft > 0,
    secondsLeft,
    startCooldown,
    showThanks,
    dismissThanks: () => setShowThanks(false),
  };
}

/** Full-screen layer above the whole game, including the HUD and ad banner. */
function BlockingOverlay({ title, children }: { title: string; children: React.ReactNode }) {
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    // Each screen has a single link or button
    const focusAction = () => panelRef.current?.querySelector<HTMLElement>('a, button')?.focus();
    focusAction();
    // Capture phase, so keys never reach the game or the modals underneath.
    // keyup is left alone so a held movement key can still be released.
    const blockKeys = (e: KeyboardEvent) => {
      e.stopImmediatePropagation();
      if (e.key === 'Tab') {
        e.preventDefault();
        focusAction();
      } else if (!panelRef.current?.contains(e.target as Node) && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', blockKeys, true);
    return () => window.removeEventListener('keydown', blockKeys, true);
  }, []);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="instagram-cooldown-title"
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-stone-900/80 backdrop-blur-sm font-pixel"
    >
      <div ref={panelRef} className="w-full max-w-md pixel-panel p-5 text-center text-[#2e1005] space-y-4">
        <h3 id="instagram-cooldown-title" className="font-pixel-heading text-xs tracking-wider">
          {title}
        </h3>
        {children}
      </div>
    </div>,
    document.body
  );
}

export function InstagramThanksPopup({ onClose }: { onClose: () => void }) {
  return (
    <BlockingOverlay title="THANKS FOR POSTING!">
      <Heart className="w-8 h-8 mx-auto text-[#dc2626] fill-current" />
      <p className="text-[11px] leading-relaxed">
        Every share helps more people protect the prairie&apos;s bees and butterflies.
      </p>
      <button
        type="button"
        onClick={onClose}
        className="w-full pixel-btn-green py-3 text-[11.5px] font-bold flex items-center justify-center"
      >
        BACK TO THE GAME
      </button>
    </BlockingOverlay>
  );
}

export default function InstagramCooldownOverlay({ secondsLeft }: { secondsLeft: number }) {
  return (
    <BlockingOverlay title="POST YOUR STORY!">
      <p className="text-[11px] leading-relaxed">
        Your image is downloaded. Share it on your Instagram account to help the prairie pollinators!
        The game will be back when the timer runs out.
      </p>
      <div role="timer" className="flex items-center justify-center gap-2 text-2xl font-bold text-[#15803d]">
        <Timer className="w-6 h-6" />
        <span>
          {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
        </span>
      </div>
      <a
        href={INSTAGRAM_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="w-full pixel-btn-green py-3 text-[11.5px] font-bold flex items-center justify-center gap-2"
      >
        <ExternalLink className="w-4 h-4" />
        <span>OPEN INSTAGRAM</span>
      </a>
    </BlockingOverlay>
  );
}
