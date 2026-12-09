'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useGameState } from '@/context/GameStateContext';
import { sounds } from '@/utils/soundEffects';
import { US_SENATORS } from '@/data/usSenators';
import { X, Copy, Check, Mail, Sparkles, ExternalLink, Landmark, FileText } from 'lucide-react';

const FALLBACK_TEMPLATE = `Subject: Urgent Action Needed: Protect America's Forests & Fund Canopy Conservation

Dear Senator {{SENATOR_NAME}},

I am writing to you as a constituent from {{STATE}} to urge your strong support for federal forest conservation, wildfire prevention, and sustainable forestry funding.

Healthy forests are essential for clean drinking water, carbon sequestration, biodiversity, and rural livelihoods. Escalating mega-wildfires, deforestation, and habitat fragmentation threaten both our old-growth canopies and the communities that depend on them.

I respectfully ask that you support policies and budget allocations that:
1. Invest in early-warning wildfire detection and community firebreak programs.
2. Protect old-growth and mature forests on public lands from commercial clear-cutting.
3. Expand grants for sustainable agroforestry and reforestation efforts.

Thank you for your leadership and commitment to safeguarding our forests for future generations.

Sincerely,
{{USER_NAME}}
{{STATE}} Resident`;

function parseTemplate(raw: string): { subject: string; body: string } {
  const normalized = raw.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  if (lines[0]?.toLowerCase().startsWith('subject:')) {
    const subject = lines[0].slice('subject:'.length).trim();
    const body = lines.slice(1).join('\n').replace(/^\n+/, '');
    return { subject, body };
  }
  return {
    subject: "Urgent Action Needed: Protect America's Forests & Fund Canopy Conservation",
    body: normalized.trim(),
  };
}

export default function ForestFireModal() {
  const { activeQuestModal, closeQuestModal, completeQuest, quests, restoration } = useGameState();
  const [rawTemplate, setRawTemplate] = useState(FALLBACK_TEMPLATE);
  const [selectedState, setSelectedState] = useState<string>('All States');
  const [selectedSenatorEmail, setSelectedSenatorEmail] = useState<string>(US_SENATORS[0].email);
  const [userName, setUserName] = useState<string>('');
  const [copiedEmail, setCopiedEmail] = useState(false);

  useEffect(() => {
    if (activeQuestModal !== 'forest_campaign') return;
    fetch('/templates/forest_senator_email.txt')
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error('Template not found'))))
      .then((txt) => {
        if (txt.trim()) setRawTemplate(txt);
      })
      .catch(() => {
        // Use fallback template
      });
  }, [activeQuestModal]);

  const statesList = useMemo(() => {
    const unique = Array.from(new Set(US_SENATORS.map((s) => s.state)));
    return ['All States', ...unique];
  }, []);

  const filteredSenators = useMemo(() => {
    if (selectedState === 'All States') return US_SENATORS;
    return US_SENATORS.filter((s) => s.state === selectedState);
  }, [selectedState]);

  useEffect(() => {
    if (!filteredSenators.some((s) => s.email === selectedSenatorEmail) && filteredSenators[0]) {
      setSelectedSenatorEmail(filteredSenators[0].email);
    }
  }, [filteredSenators, selectedSenatorEmail]);

  if (activeQuestModal !== 'forest_campaign') return null;

  const forestQuest = quests.find((q) => q.id === 'quest_forest');
  const completed = !!forestQuest?.completed && (restoration.forest || 0) >= 80;

  const senator =
    US_SENATORS.find((s) => s.email === selectedSenatorEmail) || filteredSenators[0] || US_SENATORS[0];

  const { subject, body: templateBody } = parseTemplate(rawTemplate);
  const displayUserName = userName.trim() || 'A Concerned Constituent';

  const personalizedBody = templateBody
    .replace(/\{\{SENATOR_NAME\}\}/g, senator.name)
    .replace(/\{\{STATE\}\}/g, senator.state)
    .replace(/\{\{USER_NAME\}\}/g, displayUserName);

  const mailtoHref = `mailto:${encodeURIComponent(senator.email)}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(personalizedBody)}`;

  const restoreForest = () => {
    if (completed) return;
    completeQuest(
      'quest_forest',
      `Launched forest protection email campaign to US Senator ${senator.name} (${senator.state}).`
    );
  };

  const copyText = (text: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).catch(() => undefined);
        return;
      }
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
    } catch {
      /* ignore */
    }
  };

  const handleOpenMailto = () => {
    sounds.playCoin();
    restoreForest();
  };

  const handleCopyEmail = () => {
    restoreForest();
    copyText(`To: ${senator.email}\nSubject: ${subject}\n\n${personalizedBody}`);
    sounds.playCoin();
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm animate-in fade-in font-pixel">
      <div className="relative w-full max-w-2xl pixel-panel overflow-hidden text-[#2e1005] shadow-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-3.5 border-b-4 border-[#2e1005] bg-[#5c2c16] text-[#fffbeb]">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🎋</span>
            <div>
              <h3 className="font-pixel-heading text-xs text-[#fde68a] tracking-wider">
                FOREST EMAIL CAMPAIGN
              </h3>
              <p className="text-[10px] text-[#fde68a]/80 mt-0.5">
                Cloud Forest • Email a US Senator with Paku the Red Panda
              </p>
            </div>
          </div>
          <button onClick={closeQuestModal} className="p-1 pixel-btn-red">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {/* Senator Selection */}
          <div className="p-3.5 pixel-card bg-[#fefce8] border-[#5c2c16] space-y-3">
            <div className="flex items-center gap-2 text-[11px] font-bold text-[#78350f] uppercase">
              <Landmark className="w-4 h-4 text-[#15803d]" />
              <span>STEP 1: SELECT A US SENATOR</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-[#5c2c16] mb-1">
                  FILTER BY STATE
                </label>
                <select
                  value={selectedState}
                  onChange={(e) => {
                    sounds.playClick();
                    setSelectedState(e.target.value);
                  }}
                  className="w-full bg-[#fffbf2] border-2 border-[#5c2c16] px-2.5 py-1.5 text-[11px] text-[#2e1005] focus:outline-none"
                >
                  {statesList.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-[#5c2c16] mb-1">
                  US SENATOR
                </label>
                <select
                  value={senator.email}
                  onChange={(e) => {
                    sounds.playClick();
                    setSelectedSenatorEmail(e.target.value);
                  }}
                  className="w-full bg-[#fffbf2] border-2 border-[#5c2c16] px-2.5 py-1.5 text-[11px] text-[#2e1005] focus:outline-none"
                >
                  {filteredSenators.map((s) => (
                    <option key={`${s.state}-${s.name}`} value={s.email}>
                      Sen. {s.name} ({s.party} - {s.state})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-[#5c2c16] mb-1">
                YOUR NAME (OPTIONAL)
              </label>
              <input
                type="text"
                placeholder="e.g. Alex Morgan"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                className="w-full bg-[#fffbf2] border-2 border-[#5c2c16] px-2.5 py-1.5 text-[11px] text-[#2e1005] focus:outline-none"
              />
            </div>
          </div>

          {/* Email Template Preview */}
          <div className="p-3.5 pixel-card bg-[#fffbf2] border-[#5c2c16] space-y-2.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2 text-[11px] font-bold text-[#78350f] uppercase">
                <FileText className="w-4 h-4 text-[#b45309]" />
                <span>STEP 2: EMAIL TEMPLATE PREVIEW</span>
              </div>
              <span className="text-[9px] px-2 py-0.5 bg-[#fef3c7] border border-[#b45309] text-[#78350f]">
                public/templates/forest_senator_email.txt
              </span>
            </div>

            <div className="text-[10.5px] bg-[#fefce8] border border-[#ca8a04] p-2 text-[#2e1005]">
              <div>
                <strong>To:</strong> Sen. {senator.name} &lt;{senator.email}&gt;
              </div>
              <div className="mt-0.5">
                <strong>Subject:</strong> {subject}
              </div>
            </div>

            <pre className="whitespace-pre-wrap font-sans text-[11.5px] leading-relaxed text-[#2e1005] bg-[#fffbeb] border-2 border-[#d6c7a9] p-3 max-h-52 overflow-y-auto">
              {personalizedBody}
            </pre>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <a
                href={mailtoHref}
                onClick={handleOpenMailto}
                className="pixel-btn-green flex-1 min-w-[200px] py-2.5 px-4 text-[11px] font-bold flex items-center justify-center gap-2"
              >
                <Mail className="w-4 h-4" />
                <span>OPEN MAILTO TO SEN. {senator.name.toUpperCase()}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              <button
                type="button"
                onClick={handleCopyEmail}
                className="pixel-btn py-2.5 px-3.5 text-[10.5px] font-bold text-[#fde68a] flex items-center gap-1.5"
              >
                {copiedEmail ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedEmail ? 'COPIED!' : 'COPY EMAIL'}</span>
              </button>
            </div>
          </div>

          {completed && (
            <div className="p-3 bg-[#dcfce7] border-2 border-[#16a34a] flex items-center gap-2 text-[#14532d] text-[11px] font-bold">
              <Sparkles className="w-4 h-4 text-[#16a34a]" />
              <span>FOREST ADVOCACY COMPLETED! Paku&apos;s Cloud Forest & Canopy Coffee Beans are flourishing!</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
