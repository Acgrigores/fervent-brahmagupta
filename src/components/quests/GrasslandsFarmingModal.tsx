'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useGameState } from '@/context/GameStateContext';
import { sounds } from '@/utils/soundEffects';
import { X, Download, Copy, Check, Sparkles, Image as ImageIcon, MessageSquare } from 'lucide-react';
import InstagramCooldownOverlay, { INSTAGRAM_URL, InstagramThanksPopup, useInstagramCooldown } from './InstagramCooldown';

interface StoryTheme {
  id: string;
  label: string;
  badge: string;
  headline: string;
  bgTop: string;
  bgBottom: string;
  accent: string;
  imageSrc: string;
  spriteSrc: string;
}

const STORY_THEMES: StoryTheme[] = [
  {
    id: 'monarch_meadow',
    label: 'Goldenrod & Pollinators',
    badge: 'GRASSLANDS POLLINATOR STORY',
    headline: 'SAVE THE PRAIRIE POLLINATORS',
    bgTop: '#0284c7',
    bgBottom: '#15803d',
    accent: '#fde047',
    imageSrc: '/assets/prairie/prairie_1.jpg',
    spriteSrc: '/assets/sprites/butterfly.png',
  },
  {
    id: 'wildflower_buffer',
    label: 'Black-Eyed Susan Meadow',
    badge: 'WILDFLOWER CORRIDOR',
    headline: 'PLANT NATIVE PRAIRIE BLOOMS',
    bgTop: '#7c3aed',
    bgBottom: '#065f46',
    accent: '#fb923c',
    imageSrc: '/assets/prairie/prairie_2.jpg',
    spriteSrc: '/assets/crops/produce_tundra_flower.png',
  },
  {
    id: 'bee_sanctuary',
    label: 'Prairie Pollinator Garden',
    badge: 'POLLINATOR ACTION',
    headline: 'NO POLLINATORS, NO HARVEST',
    bgTop: '#d97706',
    bgBottom: '#166534',
    accent: '#fef08a',
    imageSrc: '/assets/prairie/prairie_3.jpg',
    spriteSrc: '/assets/crops/crop_grasslands_flourish.png',
  },
];

const STORY_CAPTIONS = [
  {
    id: 'cap_1',
    title: 'Pollinator Facts',
    text: '75% of flowering plants rely on pollinators like monarchs and native bees. Planting native wildflowers in grassland buffers brings prairies back to life!',
  },
  {
    id: 'cap_2',
    title: 'Milkweed Lifeline',
    text: 'Every strip of milkweed and prairie wildflowers is a lifeline for migrating butterflies. Let’s protect our grasslands and give pollinators a home!',
  },
  {
    id: 'cap_3',
    title: 'Food & Farms',
    text: 'No pollinators, no food! Native prairie bees and butterflies help our crops thrive. Swap a patch of lawn for native blooms today!',
  },
  {
    id: 'cap_4',
    title: 'Spread the Word',
    text: 'Healthy grasslands store carbon and shelter thousands of pollinators. Share this story to help protect our prairies!',
  },
];

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(' ');
  let line = '';
  let currentY = y;
  for (let i = 0; i < words.length; i++) {
    const testLine = line + words[i] + ' ';
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && i > 0) {
      ctx.fillText(line.trim(), x, currentY);
      line = words[i] + ' ';
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line.trim()) {
    ctx.fillText(line.trim(), x, currentY);
  }
}

export default function GrasslandsFarmingModal() {
  const {
    activeQuestModal,
    closeQuestModal,
    completeQuest,
    quests,
    restoration,
    currentBiome,
    setCurrentBiome,
  } = useGameState();
  const [selectedThemeId, setSelectedThemeId] = useState<string>(STORY_THEMES[0].id);
  const [selectedCaptionId, setSelectedCaptionId] = useState<string>(STORY_CAPTIONS[0].id);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const { isCoolingDown, secondsLeft, startCooldown, showThanks, dismissThanks } = useInstagramCooldown();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const theme = STORY_THEMES.find((t) => t.id === selectedThemeId) || STORY_THEMES[0];
  const caption = STORY_CAPTIONS.find((c) => c.id === selectedCaptionId) || STORY_CAPTIONS[0];

  useEffect(() => {
    if (activeQuestModal !== 'grasslands_farming') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 540;
    const H = 960;
    let cancelled = false;

    const drawStory = (bgImg?: HTMLImageElement, spriteImg?: HTMLImageElement) => {
      if (cancelled) return;

      // Gradient sky-to-meadow base
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, theme.bgTop);
      grad.addColorStop(1, theme.bgBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Background biome photo/art in upper-middle frame (center-cropped cover fit)
      if (bgImg) {
        ctx.save();
        ctx.globalAlpha = 0.9;
        const targetX = 24;
        const targetY = 130;
        const targetW = W - 48;
        const targetH = 420;
        const imgAspect = bgImg.width / bgImg.height;
        const boxAspect = targetW / targetH;
        let sx = 0;
        let sy = 0;
        let sw = bgImg.width;
        let sh = bgImg.height;
        if (imgAspect > boxAspect) {
          sw = bgImg.height * boxAspect;
          sx = (bgImg.width - sw) / 2;
        } else {
          sh = bgImg.width / boxAspect;
          sy = (bgImg.height - sh) / 2;
        }
        ctx.drawImage(bgImg, sx, sy, sw, sh, targetX, targetY, targetW, targetH);
        ctx.restore();

        ctx.strokeStyle = theme.accent;
        ctx.lineWidth = 6;
        ctx.strokeRect(targetX, targetY, targetW, targetH);
      }

      // Top badge
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(36, 40, W - 72, 54);
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 3;
      ctx.strokeRect(36, 40, W - 72, 54);

      ctx.fillStyle = theme.accent;
      ctx.font = 'bold 20px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(theme.badge, W / 2, 74);

      // Centerpiece sprite
      if (spriteImg) {
        const size = 150;
        ctx.save();
        ctx.fillStyle = 'rgba(255, 251, 242, 0.9)';
        ctx.beginPath();
        ctx.arc(W / 2, 480, 92, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = theme.accent;
        ctx.stroke();
        ctx.drawImage(spriteImg, W / 2 - size / 2, 480 - size / 2, size, size);
        ctx.restore();
      }

      // Headline
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 28px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(theme.headline, W / 2, 625);

      // Caption card
      ctx.fillStyle = 'rgba(28, 25, 23, 0.86)';
      ctx.fillRect(32, 655, W - 64, 215);
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 3;
      ctx.strokeRect(32, 655, W - 64, 215);

      ctx.fillStyle = '#fef3c7';
      ctx.font = '20px sans-serif';
      ctx.textAlign = 'left';
      wrapCanvasText(ctx, caption.text, 54, 700, W - 108, 30);

      // Footer tag
      ctx.fillStyle = theme.accent;
      ctx.font = 'bold 17px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('#SavePollinators  •  #Grasslands', W / 2, 915);
    };

    drawStory();

    const bgImg = new Image();
    const spriteImg = new Image();
    let loadedBg: HTMLImageElement | undefined;
    let loadedSprite: HTMLImageElement | undefined;

    bgImg.onload = () => {
      loadedBg = bgImg;
      drawStory(loadedBg, loadedSprite);
    };
    spriteImg.onload = () => {
      loadedSprite = spriteImg;
      drawStory(loadedBg, loadedSprite);
    };

    bgImg.src = theme.imageSrc;
    spriteImg.src = theme.spriteSrc;

    return () => {
      cancelled = true;
    };
  }, [activeQuestModal, theme, caption]);

  const cooldownOverlay = isCoolingDown ? (
    <InstagramCooldownOverlay secondsLeft={secondsLeft} />
  ) : showThanks ? (
    <InstagramThanksPopup
      onClose={() => {
        sounds.playClick();
        dismissThanks();
        // Reveal the healed prairie, travelling there if a refresh put them back in town
        closeQuestModal();
        if (currentBiome !== 'grasslands') setCurrentBiome('grasslands');
      }}
    />
  ) : null;

  // The cooldown outlives this modal (e.g. after a page refresh)
  if (activeQuestModal !== 'grasslands_farming') return cooldownOverlay;

  const quest = quests.find((q) => q.id === 'quest_grasslands');
  const completed = !!quest?.completed && (restoration.grasslands || 0) >= 80;

  const handleDownloadStory = () => {
    const canvas = canvasRef.current;
    if (!canvas || isCoolingDown) return;
    sounds.playCoin();

    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `pollinator-story-${theme.id}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Must run directly in the click handler or popup blockers will stop it.
    // If it is blocked anyway, the cooldown screen has its own Instagram link.
    window.open(INSTAGRAM_URL, '_blank', 'noopener,noreferrer');
    startCooldown();

    setDownloaded(true);
    if (!completed) {
      completeQuest(
        'quest_grasslands',
        `Downloaded "${theme.label}" pollinator social media story image with "${caption.title}" caption.`
      );
    }
  };

  const handleCopyCaption = () => {
    sounds.playClick();
    const fullCaption = `${caption.text} #SavePollinators #Grasslands`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(fullCaption).catch(() => undefined);
    }
    setCopiedCaption(true);
    setTimeout(() => setCopiedCaption(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm animate-in fade-in font-pixel">
      {cooldownOverlay}
      <div className="relative w-full max-w-3xl pixel-panel overflow-hidden text-[#2e1005] shadow-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-3.5 border-b-4 border-[#2e1005] bg-[#5c2c16] text-[#fffbeb]">
          <div className="flex items-center gap-3">
            <div>
              <h3 className="font-pixel-heading text-xs text-[#fde68a] tracking-wider">
                POLLINATOR STORY STUDIO
              </h3>
              <p className="text-[10px] text-[#fde68a]/80 mt-0.5">
                Golden Grasslands • Social Media Campaign with Pip the Butterfly
              </p>
            </div>
          </div>
          <button onClick={closeQuestModal} className="p-1 pixel-btn-red">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
          {/* Left: Controls */}
          <div className="space-y-4">
            {/* Choose Image Theme */}
            <div className="p-3.5 pixel-card bg-[#fefce8] border-[#5c2c16] space-y-2.5">
              <div className="flex items-center gap-2 text-[11px] font-bold text-[#78350f] uppercase">
                <ImageIcon className="w-4 h-4 text-[#15803d]" />
                <span>1. CHOOSE A STORY IMAGE</span>
              </div>
              <div className="grid grid-cols-1 gap-2">
                {STORY_THEMES.map((t) => {
                  const active = t.id === selectedThemeId;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        sounds.playClick();
                        setSelectedThemeId(t.id);
                      }}
                      className={`p-2.5 text-left border-2 flex items-center gap-3 transition-all ${
                        active
                          ? 'bg-[#dcfce7] border-[#15803d] text-[#14532d] font-bold'
                          : 'bg-[#fffbf2] border-[#d6c7a9] text-[#5c2c16] hover:border-[#5c2c16]'
                      }`}
                    >
                      <img
                        src={t.imageSrc}
                        alt={t.label}
                        className="w-11 h-11 object-cover border border-[#5c2c16] bg-[#fef3c7] shrink-0"
                      />
                      <div>
                        <div className="text-[11px]">{t.label}</div>
                        <div className="text-[9.5px] opacity-80">{t.headline}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Choose Caption */}
            <div className="p-3.5 pixel-card bg-[#fffbf2] border-[#5c2c16] space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-[11px] font-bold text-[#78350f] uppercase">
                  <MessageSquare className="w-4 h-4 text-[#b45309]" />
                  <span>2. CHOOSE A CAPTION</span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyCaption}
                  className="text-[9.5px] px-2 py-1 bg-[#fef3c7] border border-[#b45309] text-[#78350f] font-bold flex items-center gap-1"
                >
                  {copiedCaption ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedCaption ? 'COPIED' : 'COPY CAPTION'}</span>
                </button>
              </div>

              <div className="space-y-2">
                {STORY_CAPTIONS.map((c) => {
                  const active = c.id === selectedCaptionId;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        sounds.playClick();
                        setSelectedCaptionId(c.id);
                      }}
                      className={`w-full p-2.5 text-left border-2 transition-all ${
                        active
                          ? 'bg-[#fef3c7] border-[#b45309] text-[#2e1005]'
                          : 'bg-[#fffbeb] border-[#e7dcc6] text-[#5c2c16] hover:border-[#b45309]'
                      }`}
                    >
                      <div className="text-[10.5px] font-bold">{c.title}</div>
                      <p className="text-[10px] leading-snug mt-0.5 opacity-90">{c.text}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={handleDownloadStory}
              className="w-full pixel-btn-green py-3 text-[11.5px] font-bold flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>DOWNLOAD & POST TO INSTAGRAM</span>
            </button>

            {(downloaded || completed) && (
              <div className="p-2.5 bg-[#dcfce7] border-2 border-[#16a34a] flex items-center gap-2 text-[#14532d] text-[10.5px] font-bold">
                <Sparkles className="w-4 h-4 text-[#16a34a] flex-shrink-0" />
                <span>Story graphic downloaded! Grasslands & Prairie Wheat are flourishing!</span>
              </div>
            )}
          </div>

          {/* Right: Live 9:16 Story Preview */}
          <div className="flex flex-col items-center">
            <div className="text-[10px] font-bold text-[#78350f] uppercase mb-2">
              LIVE STORY PREVIEW (9:16)
            </div>
            <div className="border-4 border-[#2e1005] shadow-xl bg-[#1c1917] p-1">
              <canvas
                ref={canvasRef}
                width={540}
                height={960}
                className="w-[230px] sm:w-[250px] h-auto block"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
