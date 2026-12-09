'use client';

import React, { useEffect, useState } from 'react';
import { useGameState } from '@/context/GameStateContext';
import { sounds } from '@/utils/soundEffects';
import { X, FileText, CheckCircle, Sparkles, PenTool } from 'lucide-react';

const FALLBACK_LETTER = `PETITION TO PROTECT DESERT WATERSHEDS AND OASIS ECOSYSTEMS

To: Regional Water Boards, Conservation Authorities, and Public Land Stewards

We, the undersigned, call for immediate action to protect fragile desert aquifers, seasonal springs, and arid-land ecosystems from unsustainable groundwater extraction and habitat degradation.

Desert landscapes are home to extraordinary wildlife and vital agricultural oases, yet prolonged drought and over-pumping are depleting underground water tables faster than they can naturally recharge.

By signing this letter, we urge decision-makers to:
- Establish enforceable groundwater sustainability limits to prevent aquifer collapse.
- Invest in drought-resilient irrigation, rainwater harvesting, and native desert plant restoration.
- Protect open desert corridors and oasis habitats from unnecessary industrial disturbance.

Every signature represents a commitment to keeping our deserts alive, resilient, and thriving for generations to come.

Signed,`;

export default function DesertAquiferModal() {
  const { activeQuestModal, closeQuestModal, completeQuest, quests, restoration } = useGameState();
  const [letterText, setLetterText] = useState(FALLBACK_LETTER);
  const [signerName, setSignerName] = useState('');
  const [signedName, setSignedName] = useState<string | null>(null);

  useEffect(() => {
    if (activeQuestModal !== 'desert_aquifer') return;
    fetch('/templates/desert_petition_letter.txt')
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error('Letter not found'))))
      .then((txt) => {
        if (txt.trim()) setLetterText(txt.trimEnd());
      })
      .catch(() => {
        // Use fallback letter
      });
  }, [activeQuestModal]);

  if (activeQuestModal !== 'desert_aquifer') return null;

  const quest = quests.find((q) => q.id === 'quest_desert');
  const completed = (!!quest?.completed && (restoration.desert || 0) >= 80) || Boolean(signedName);

  const handleSign = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = signerName.trim();
    if (!trimmed) return;

    sounds.playCoin();
    setSignedName(trimmed);
    completeQuest(
      'quest_desert',
      `Signed the Desert Watershed & Oasis Petition as ${trimmed}.`
    );
  };

  const previewName = signedName || signerName.trim();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm animate-in fade-in font-pixel">
      <div className="relative w-full max-w-2xl pixel-panel overflow-hidden text-[#2e1005] shadow-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-3.5 border-b-4 border-[#2e1005] bg-[#5c2c16] text-[#fffbeb]">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🐆</span>
            <div>
              <h3 className="font-pixel-heading text-xs text-[#fde68a] tracking-wider">
                DESERT PROTECTION PETITION
              </h3>
              <p className="text-[10px] text-[#fde68a]/80 mt-0.5">
                Sunfire Desert • Stand with Zuri the Cheetah
              </p>
            </div>
          </div>
          <button onClick={closeQuestModal} className="p-1 pixel-btn-red">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {/* Petition Letter View */}
          <div className="p-3.5 pixel-card bg-[#fffbf2] border-[#5c2c16] space-y-2.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2 text-[11px] font-bold text-[#78350f] uppercase">
                <FileText className="w-4 h-4 text-[#b45309]" />
                <span>PETITION LETTER</span>
              </div>
              <span className="text-[9px] px-2 py-0.5 bg-[#fef3c7] border border-[#b45309] text-[#78350f]">
                public/templates/desert_petition_letter.txt
              </span>
            </div>

            <div className="bg-[#fffbeb] border-2 border-[#d6c7a9] p-4 max-h-60 overflow-y-auto font-sans text-[12px] leading-relaxed text-[#2e1005] whitespace-pre-wrap">
              {letterText}
              {previewName ? (
                <div className="mt-2 font-bold text-[#15803d] text-[13px]">
                  {previewName}
                </div>
              ) : (
                <div className="mt-2 italic text-[#78350f]/60 text-[11.5px]">
                  [Your signature will appear here]
                </div>
              )}
            </div>
          </div>

          {/* Add Your Name Form */}
          {!signedName ? (
            <form onSubmit={handleSign} className="p-4 pixel-card bg-[#fefce8] border-[#5c2c16] space-y-3">
              <div className="flex items-center gap-2 text-[11px] font-bold text-[#78350f] uppercase">
                <PenTool className="w-4 h-4 text-[#15803d]" />
                <span>ADD YOUR NAME TO SIGN</span>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  required
                  placeholder="Enter your full name..."
                  value={signerName}
                  onChange={(e) => setSignerName(e.target.value)}
                  className="flex-1 bg-[#fffbf2] border-2 border-[#5c2c16] px-3 py-2 text-[11.5px] text-[#2e1005] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!signerName.trim()}
                  className="pixel-btn-green px-5 py-2 text-[11.5px] font-bold disabled:opacity-50"
                >
                  SIGN PETITION
                </button>
              </div>
            </form>
          ) : (
            <div className="p-4 pixel-card bg-[#dcfce7] border-2 border-[#16a34a] flex items-center gap-3 text-[#14532d]">
              <CheckCircle className="w-6 h-6 text-[#16a34a] flex-shrink-0" />
              <div>
                <div className="text-[12px] font-bold flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#16a34a]" />
                  <span>PETITION SIGNED BY {signedName.toUpperCase()}!</span>
                </div>
                <p className="text-[10.5px] mt-0.5">
                  Thank you for adding your voice! Zuri&apos;s Sunfire Desert & Oasis Apples are flourishing!
                </p>
              </div>
            </div>
          )}

          {completed && !signedName && (
            <div className="p-3 bg-[#dcfce7] border-2 border-[#16a34a] flex items-center gap-2 text-[#14532d] text-[11px] font-bold">
              <Sparkles className="w-4 h-4 text-[#16a34a]" />
              <span>Desert Petition already signed! You can still add another name above.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
