'use client';

import React, { useState } from 'react';
import { useGameState } from '@/context/GameStateContext';
import { sounds } from '@/utils/soundEffects';
import { X, Lightbulb, ClipboardList, Sparkles, AlertCircle, CheckCircle } from 'lucide-react';

const MIN_IDEA_CHARS = 10;
const MIN_PLAN_CHARS = 40;

export default function WildfireQuenchModal() {
  const { activeQuestModal, closeQuestModal, completeQuest, quests, restoration } = useGameState();
  const [idea, setIdea] = useState('');
  const [actionPlan, setActionPlan] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  if (activeQuestModal !== 'wildfire_quench') return null;

  const quest = quests.find((q) => q.id === 'quest_clearing');
  const completed = (!!quest?.completed && (restoration.clearing || 0) >= 80) || submitted;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedIdea = idea.trim();
    const trimmedPlan = actionPlan.trim();

    if (trimmedIdea.length < MIN_IDEA_CHARS || trimmedPlan.length < MIN_PLAN_CHARS) {
      sounds.playBuzzer();
      setErrorMsg('add more details!');
      return;
    }

    setErrorMsg(null);
    sounds.playCoin();
    setSubmitted(true);
    completeQuest(
      'quest_clearing',
      `Created custom climate initiative "${trimmedIdea}" with action plan: ${trimmedPlan}`
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm animate-in fade-in font-pixel">
      <div className="relative w-full max-w-2xl pixel-panel overflow-hidden text-[#2e1005] shadow-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-3.5 border-b-4 border-[#2e1005] bg-[#5c2c16] text-[#fffbeb]">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🌱</span>
            <div>
              <h3 className="font-pixel-heading text-xs text-[#fde68a] tracking-wider">
                YOUR OWN CLIMATE INITIATIVE
              </h3>
              <p className="text-[10px] text-[#fde68a]/80 mt-0.5">
                Central Farm • Design Your Own Initiative & Action Plan
              </p>
            </div>
          </div>
          <button onClick={closeQuestModal} className="p-1 pixel-btn-red">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Initiative Idea */}
            <div className="p-3.5 pixel-card bg-[#fefce8] border-[#5c2c16] space-y-2">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-[11px] font-bold text-[#78350f] uppercase">
                  <Lightbulb className="w-4 h-4 text-[#ca8a04]" />
                  <span>1. YOUR INITIATIVE IDEA</span>
                </label>
                <span
                  className={`text-[9.5px] font-bold ${
                    idea.trim().length >= MIN_IDEA_CHARS ? 'text-[#15803d]' : 'text-[#78350f]'
                  }`}
                >
                  {idea.trim().length} / {MIN_IDEA_CHARS} min chars
                </span>
              </div>
              <input
                type="text"
                placeholder="e.g. Neighborhood Composting & Native Garden Swap"
                value={idea}
                onChange={(e) => {
                  setIdea(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                className="w-full bg-[#fffbf2] border-2 border-[#5c2c16] px-3 py-2 text-[11.5px] text-[#2e1005] focus:outline-none"
              />
            </div>

            {/* Action Plan */}
            <div className="p-3.5 pixel-card bg-[#fffbf2] border-[#5c2c16] space-y-2">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-[11px] font-bold text-[#78350f] uppercase">
                  <ClipboardList className="w-4 h-4 text-[#15803d]" />
                  <span>2. YOUR STEP-BY-STEP ACTION PLAN</span>
                </label>
                <span
                  className={`text-[9.5px] font-bold ${
                    actionPlan.trim().length >= MIN_PLAN_CHARS ? 'text-[#15803d]' : 'text-[#78350f]'
                  }`}
                >
                  {actionPlan.trim().length} / {MIN_PLAN_CHARS} min chars
                </span>
              </div>
              <textarea
                rows={5}
                placeholder="Describe who you'll team up with, what steps you'll take first, and when you'll start..."
                value={actionPlan}
                onChange={(e) => {
                  setActionPlan(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                className="w-full bg-[#fffbeb] border-2 border-[#5c2c16] px-3 py-2 text-[11.5px] text-[#2e1005] focus:outline-none resize-y"
              />
            </div>

            {errorMsg && (
              <div className="p-3 bg-[#fef2f2] border-2 border-[#dc2626] flex items-center gap-2 text-[#b91c1c] text-[11.5px] font-bold">
                <AlertCircle className="w-4 h-4 text-[#dc2626] flex-shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full pixel-btn-green py-3 text-[11.5px] font-bold"
            >
              COMMIT TO MY INITIATIVE & ACTION PLAN
            </button>
          </form>

          {submitted && (
            <div className="p-4 pixel-card bg-[#dcfce7] border-2 border-[#16a34a] flex items-start gap-3 text-[#14532d]">
              <CheckCircle className="w-5 h-5 text-[#16a34a] flex-shrink-0 mt-0.5" />
              <div className="text-[11px]">
                <div className="font-bold flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#16a34a]" />
                  <span>INITIATIVE SAVED: {idea.trim()}</span>
                </div>
                <p className="mt-1 text-[#166534] leading-relaxed">{actionPlan.trim()}</p>
              </div>
            </div>
          )}

          {completed && !submitted && (
            <div className="p-3 bg-[#dcfce7] border-2 border-[#16a34a] flex items-center gap-2 text-[#14532d] text-[11px] font-bold">
              <Sparkles className="w-4 h-4 text-[#16a34a]" />
              <span>Central Farm Grass is flourishing! You can submit a new initiative anytime.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
