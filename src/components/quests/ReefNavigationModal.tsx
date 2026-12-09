'use client';

import React, { useState } from 'react';
import { useGameState } from '@/context/GameStateContext';
import { sounds } from '@/utils/soundEffects';
import {
  X,
  CheckSquare,
  Square,
  Megaphone,
  Sparkles,
  Copy,
  Check,
  Building2,
  Waves,
} from 'lucide-react';

const SETTINGS_OPTIONS = [
  { id: 'school', label: 'School', icon: '🏫' },
  { id: 'workplace', label: 'Workplace', icon: '🏢' },
  { id: 'neighborhood', label: 'Neighborhood', icon: '🏘️' },
];

const THEME_OPTIONS = [
  {
    id: 'meatless_mondays',
    label: 'Meatless Mondays',
    desc: 'Cut ocean-warming emissions and runoff by eating plant-based every Monday.',
  },
  {
    id: 'bike_to_work',
    label: 'Bike-to-Work / School Week',
    desc: 'Trade car trips for biking or walking to reduce carbon emissions warming our seas.',
  },
  {
    id: 'waste_reduction',
    label: 'Waste-Reduction Challenge',
    desc: 'Ditch single-use plastics so bottles, bags, and wrappers never reach the ocean.',
  },
  {
    id: 'reef_safe',
    label: 'Ocean-Friendly Habits Week',
    desc: 'Switch to reef-safe sunscreen, reusable bottles, and plastic-free lunches.',
  },
];

const OUTREACH_STEPS = [
  { id: 'flyer', label: 'Create or share a campaign flyer / announcement' },
  { id: 'channel', label: 'Post in our group chat, Slack, or community board' },
  { id: 'invite', label: 'Invite at least 3 friends, classmates, or neighbors to join' },
];

export default function ReefNavigationModal() {
  const { activeQuestModal, closeQuestModal, completeQuest, quests, restoration } = useGameState();
  const [selectedSetting, setSelectedSetting] = useState<string>('');
  const [selectedTheme, setSelectedTheme] = useState<string>('');
  const [outreachDone, setOutreachDone] = useState<Record<string, boolean>>({});
  const [copiedBlurb, setCopiedBlurb] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (activeQuestModal !== 'reef_navigation') return null;

  const quest = quests.find((q) => q.id === 'quest_reefs');
  const completed = (!!quest?.completed && (restoration.reefs || 0) >= 80) || submitted;

  const settingObj = SETTINGS_OPTIONS.find((s) => s.id === selectedSetting);
  const themeObj = THEME_OPTIONS.find((t) => t.id === selectedTheme);

  const isSettingDone = Boolean(settingObj);
  const isThemeDone = Boolean(themeObj);
  const outreachCount = Object.values(outreachDone).filter(Boolean).length;
  const isOutreachDone = outreachCount >= 2;
  const allDone = isSettingDone && isThemeDone && isOutreachDone;

  const announcementText = `Hey everyone! I'm starting a ${
    themeObj ? themeObj.label : 'Sea-Saving'
  } challenge in our ${
    settingObj ? settingObj.label.toLowerCase() : 'community'
  } to help protect our oceans and coral reefs! Who wants to join me this week?`;

  const toggleOutreach = (id: string) => {
    sounds.playClick();
    setOutreachDone((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopyBlurb = () => {
    sounds.playClick();
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(announcementText).catch(() => undefined);
    }
    setCopiedBlurb(true);
    setTimeout(() => setCopiedBlurb(false), 2000);
  };

  const handleLaunch = () => {
    if (!allDone || !settingObj || !themeObj) return;
    sounds.playCoin();
    setSubmitted(true);
    completeQuest(
      'quest_reefs',
      `Launched "${themeObj.label}" campaign for our ${settingObj.label} to protect the sea and coral reefs.`
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm animate-in fade-in font-pixel">
      <div className="relative w-full max-w-2xl pixel-panel overflow-hidden text-[#2e1005] shadow-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-3.5 border-b-4 border-[#2e1005] bg-[#5c2c16] text-[#fffbeb]">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🐢</span>
            <div>
              <h3 className="font-pixel-heading text-xs text-[#fde68a] tracking-wider">
                SEA THEMED CAMPAIGN CHECKLIST
              </h3>
              <p className="text-[10px] text-[#fde68a]/80 mt-0.5">
                Coral Reefs & Sea • Rally Your Community with Coralia
              </p>
            </div>
          </div>
          <button onClick={closeQuestModal} className="p-1 pixel-btn-red">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-3.5">
          {/* 1. Pick Community */}
          <div className={`p-3.5 pixel-card border-2 ${isSettingDone ? 'bg-[#f0fdf4] border-[#15803d]' : 'bg-[#fffbf2] border-[#5c2c16]'}`}>
            <div className="flex items-center gap-2 text-[11px] font-bold mb-2.5">
              {isSettingDone ? (
                <CheckSquare className="w-4 h-4 text-[#16a34a]" />
              ) : (
                <Square className="w-4 h-4 text-[#78350f]" />
              )}
              <Building2 className="w-4 h-4 text-[#0284c7]" />
              <span>1. WHERE ARE YOU RUNNING THIS EFFORT?</span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {SETTINGS_OPTIONS.map((opt) => {
                const active = selectedSetting === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setSelectedSetting(opt.id);
                    }}
                    className={`p-2.5 border-2 text-center transition-all ${
                      active
                        ? 'bg-[#dcfce7] border-[#16a34a] text-[#14532d] font-bold'
                        : 'bg-[#fffbeb] border-[#d6c7a9] text-[#5c2c16] hover:border-[#5c2c16]'
                    }`}
                  >
                    <div className="text-lg">{opt.icon}</div>
                    <div className="text-[10.5px] mt-1">{opt.label}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Pick a Theme */}
          <div className={`p-3.5 pixel-card border-2 ${isThemeDone ? 'bg-[#f0fdf4] border-[#15803d]' : 'bg-[#fffbf2] border-[#5c2c16]'}`}>
            <div className="flex items-center gap-2 text-[11px] font-bold mb-2.5">
              {isThemeDone ? (
                <CheckSquare className="w-4 h-4 text-[#16a34a]" />
              ) : (
                <Square className="w-4 h-4 text-[#78350f]" />
              )}
              <Waves className="w-4 h-4 text-[#0284c7]" />
              <span>2. PICK A CAMPAIGN THEME</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {THEME_OPTIONS.map((t) => {
                const active = selectedTheme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setSelectedTheme(t.id);
                    }}
                    className={`p-2.5 text-left border-2 transition-all ${
                      active
                        ? 'bg-[#dcfce7] border-[#16a34a] text-[#14532d]'
                        : 'bg-[#fffbeb] border-[#d6c7a9] text-[#5c2c16] hover:border-[#5c2c16]'
                    }`}
                  >
                    <div className="text-[11px] font-bold">{t.label}</div>
                    <p className="text-[9.5px] mt-0.5 opacity-85 leading-snug">{t.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Get the Word Out */}
          <div className={`p-3.5 pixel-card border-2 ${isOutreachDone ? 'bg-[#f0fdf4] border-[#15803d]' : 'bg-[#fffbf2] border-[#5c2c16]'}`}>
            <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
              <div className="flex items-center gap-2 text-[11px] font-bold">
                {isOutreachDone ? (
                  <CheckSquare className="w-4 h-4 text-[#16a34a]" />
                ) : (
                  <Square className="w-4 h-4 text-[#78350f]" />
                )}
                <Megaphone className="w-4 h-4 text-[#b45309]" />
                <span>3. GET THE WORD OUT (CHECK AT LEAST 2)</span>
              </div>
              <button
                type="button"
                onClick={handleCopyBlurb}
                className="text-[9.5px] px-2 py-1 bg-[#fef3c7] border border-[#b45309] text-[#78350f] font-bold flex items-center gap-1"
              >
                {copiedBlurb ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedBlurb ? 'COPIED!' : 'COPY ANNOUNCEMENT'}</span>
              </button>
            </div>

            <div className="p-2 bg-[#fefce8] border border-[#ca8a04] text-[10px] text-[#5c2c16] mb-2.5 italic">
              &ldquo;{announcementText}&rdquo;
            </div>

            <div className="space-y-1.5">
              {OUTREACH_STEPS.map((step) => {
                const checked = Boolean(outreachDone[step.id]);
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => toggleOutreach(step.id)}
                    className={`w-full p-2 text-left border flex items-center gap-2 text-[10.5px] transition-all ${
                      checked
                        ? 'bg-[#dcfce7] border-[#16a34a] text-[#14532d] font-bold'
                        : 'bg-[#fffbeb] border-[#d6c7a9] text-[#5c2c16]'
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="w-3.5 h-3.5 text-[#16a34a] flex-shrink-0" />
                    ) : (
                      <Square className="w-3.5 h-3.5 text-[#78350f] flex-shrink-0" />
                    )}
                    <span>{step.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            disabled={!allDone}
            onClick={handleLaunch}
            className="w-full pixel-btn-green py-3 text-[11.5px] font-bold disabled:opacity-50"
          >
            {allDone ? 'LAUNCH SEA CAMPAIGN!' : 'COMPLETE ALL CHECKLIST STEPS ABOVE'}
          </button>

          {completed && (
            <div className="p-3 bg-[#dcfce7] border-2 border-[#16a34a] flex items-center gap-2 text-[#14532d] text-[11px] font-bold">
              <Sparkles className="w-4 h-4 text-[#16a34a]" />
              <span>Sea Campaign Launched! Coralia&apos;s Coral Reefs & Coastal Tidal Rice are flourishing!</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
