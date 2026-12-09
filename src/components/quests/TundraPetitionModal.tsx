'use client';

import React, { useState } from 'react';
import { useGameState } from '@/context/GameStateContext';
import { sounds } from '@/utils/soundEffects';
import { X, ExternalLink, Copy, Check, Sparkles, Search, Mail } from 'lucide-react';

const NONPROFIT_RESOURCES = [
  {
    name: 'VolunteerMatch — Environment & Climate',
    desc: 'Filter local environmental and climate nonprofits by zip code.',
    url: 'https://www.volunteermatch.org/search?categories=Environment',
  },
  {
    name: 'Idealist — Climate Volunteer Opportunities',
    desc: 'Discover grassroots climate organizations and volunteer roles near you.',
    url: 'https://www.idealist.org/en/volunteer?q=climate',
  },
  {
    name: '350.org — Find a Local Group',
    desc: 'Connect with local climate action chapters in your city or state.',
    url: 'https://350.org/get-involved/',
  },
  {
    name: 'Sierra Club — Local Chapters',
    desc: 'Join regional conservation outings, advocacy, and clean energy teams.',
    url: 'https://www.sierraclub.org/chapters',
  },
];

export default function TundraPetitionModal() {
  const { activeQuestModal, closeQuestModal, completeQuest, quests, restoration } = useGameState();
  const [nonprofitName, setNonprofitName] = useState('');
  const [userName, setUserName] = useState('');
  const [userCity, setUserCity] = useState('');
  const [copiedEmail, setCopiedEmail] = useState(false);

  if (activeQuestModal !== 'tundra_petition') return null;

  const quest = quests.find((q) => q.id === 'quest_tundra');
  const completed = (!!quest?.completed && (restoration.tundra || 0) >= 80) || copiedEmail;

  const orgDisplay = nonprofitName.trim() || '[Nonprofit Name]';
  const nameDisplay = userName.trim() || '[Your Name]';
  const cityDisplay = userCity.trim() || '[Your City]';

  const outreachSubject = `Volunteer Inquiry: Supporting ${orgDisplay}'s Climate Work`;
  const outreachBody = `Hi ${orgDisplay} Team,

My name is ${nameDisplay}, and I'm a resident of ${cityDisplay}. I've been following your work on local climate action and environmental stewardship, and I'd love to get involved as a volunteer!

I'm available to help with community outreach, local cleanups, event support, or whatever initiatives need extra hands right now. Could you share any upcoming volunteer orientations or ways I can pitch in?

Thank you so much for everything you do for our community and planet!

Best regards,
${nameDisplay}
${cityDisplay}`;

  const handleCopyOutreach = () => {
    sounds.playCoin();
    const fullText = `Subject: ${outreachSubject}\n\n${outreachBody}`;
    try {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(fullText).catch(() => undefined);
      } else {
        const area = document.createElement('textarea');
        area.value = fullText;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        document.body.removeChild(area);
      }
    } catch {
      /* ignore */
    }

    setCopiedEmail(true);
    completeQuest(
      'quest_tundra',
      `Explored local climate nonprofit finder resources and copied outreach email template${
        nonprofitName.trim() ? ` for ${nonprofitName.trim()}` : ''
      }.`
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm animate-in fade-in font-pixel">
      <div className="relative w-full max-w-2xl pixel-panel overflow-hidden text-[#2e1005] shadow-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-3.5 border-b-4 border-[#2e1005] bg-[#5c2c16] text-[#fffbeb]">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🐻‍❄️</span>
            <div>
              <h3 className="font-pixel-heading text-xs text-[#fde68a] tracking-wider">
                LOCAL CLIMATE NONPROFIT FINDER
              </h3>
              <p className="text-[10px] text-[#fde68a]/80 mt-0.5">
                Glacial Tundra • Volunteer Locally with Nanuk the Polar Bear
              </p>
            </div>
          </div>
          <button onClick={closeQuestModal} className="p-1 pixel-btn-red">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {/* Step 1: Suggested Resources */}
          <div className="p-3.5 pixel-card bg-[#f0f9ff] border-[#0284c7] space-y-2.5">
            <div className="flex items-center gap-2 text-[11px] font-bold text-[#0369a1] uppercase">
              <Search className="w-4 h-4 text-[#0284c7]" />
              <span>STEP 1: FIND A CLIMATE NONPROFIT NEAR YOU</span>
            </div>
            <p className="text-[10.5px] text-[#334155]">
              Use any of these trusted directories to discover a climate or environmental nonprofit in your area:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {NONPROFIT_RESOURCES.map((res) => (
                <a
                  key={res.name}
                  href={res.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => sounds.playClick()}
                  className="p-2.5 bg-[#fffbf2] border-2 border-[#0284c7] hover:bg-[#e0f2fe] transition-all flex items-start justify-between gap-2"
                >
                  <div>
                    <div className="text-[10.5px] font-bold text-[#0369a1]">{res.name}</div>
                    <p className="text-[9.5px] text-[#475569] mt-0.5 leading-snug">{res.desc}</p>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-[#0284c7] flex-shrink-0 mt-0.5" />
                </a>
              ))}
            </div>
          </div>

          {/* Step 2: Outreach Email Template */}
          <div className="p-3.5 pixel-card bg-[#fffbf2] border-[#5c2c16] space-y-3">
            <div className="flex items-center gap-2 text-[11px] font-bold text-[#78350f] uppercase">
              <Mail className="w-4 h-4 text-[#15803d]" />
              <span>STEP 2: PERSONALIZE & COPY OUTREACH EMAIL</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="Nonprofit name (optional)"
                value={nonprofitName}
                onChange={(e) => setNonprofitName(e.target.value)}
                className="bg-[#fffbeb] border-2 border-[#5c2c16] px-2.5 py-1.5 text-[10.5px] text-[#2e1005] focus:outline-none"
              />
              <input
                type="text"
                placeholder="Your name (optional)"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                className="bg-[#fffbeb] border-2 border-[#5c2c16] px-2.5 py-1.5 text-[10.5px] text-[#2e1005] focus:outline-none"
              />
              <input
                type="text"
                placeholder="Your city (optional)"
                value={userCity}
                onChange={(e) => setUserCity(e.target.value)}
                className="bg-[#fffbeb] border-2 border-[#5c2c16] px-2.5 py-1.5 text-[10.5px] text-[#2e1005] focus:outline-none"
              />
            </div>

            <div className="text-[10.5px] bg-[#fefce8] border border-[#ca8a04] p-2 text-[#2e1005]">
              <strong>Subject:</strong> {outreachSubject}
            </div>

            <pre className="whitespace-pre-wrap font-sans text-[11.5px] leading-relaxed text-[#2e1005] bg-[#fffbeb] border-2 border-[#d6c7a9] p-3 max-h-48 overflow-y-auto">
              {outreachBody}
            </pre>

            <button
              type="button"
              onClick={handleCopyOutreach}
              className="w-full pixel-btn-green py-3 text-[11.5px] font-bold flex items-center justify-center gap-2"
            >
              {copiedEmail ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copiedEmail ? 'OUTREACH EMAIL COPIED!' : 'COPY OUTREACH EMAIL TEMPLATE'}</span>
            </button>
          </div>

          {completed && (
            <div className="p-3 bg-[#dcfce7] border-2 border-[#16a34a] flex items-center gap-2 text-[#14532d] text-[11px] font-bold">
              <Sparkles className="w-4 h-4 text-[#16a34a]" />
              <span>Outreach Template Copied! Nanuk&apos;s Glacial Tundra & Sunflowers are flourishing!</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
