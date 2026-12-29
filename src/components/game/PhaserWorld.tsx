'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useGameState } from '@/context/GameStateContext';
import { FarmCropBiome } from '@/types/game';
import { sounds } from '@/utils/soundEffects';
import type { Hotspot, PhaserWorldState } from '@/game/types';
import {
  createGardenscapesWorldScene,
  type GardenscapesWorldSceneInstance,
} from '@/game/scene/createGardenscapesWorldScene';

export default function PhaserWorld() {
  const containerRef = useRef<HTMLDivElement>(null);
  const phaserGameRef = useRef<any>(null);
  const {
    currentBiome,
    setCurrentBiome,
    restoration,
    globalFlourish,
    quests,
    openDialogue,
    openQuestModal,
    openCropModal,
    activeDialogueAnimal,
    activeQuestModal,
    activeCropModal,
    cropPlots,
    cropInventory,
    townFoodSupply,
    harvestCrop,
    addCoins,
    isPremiseOpen,
    isProfileOpen,
    isQuestsOpen,
    isSettingsOpen,
    isHelpOpen,
    isAnyPopupOpen,
    isMovementBlocked,
    openPipModal,
    isPipGuidedHome,
    hasInteractedWithKoa,
    setHasInteractedWithKoa,
    hasTalkedToGrandma,
    hasFarmerRetired,
    isFarmerIntroOpen,
    openFarmerIntroModal,
    closeFarmerIntroModal,
    isFarmerConsultOpen,
    openFarmerConsultModal,
    setNotification,
    openProfileOnDonations,
    activeTownBuilding,
    isGrandmaBarnabyMode,
    grandmaDialogStep,
    openTownBuilding,
    closeTownBuilding,
    ownedSeeds,
    ownedUpgrades,
    plantCropSeed,
    isBiomePathUnlocked,
    speedBoostUntil,
    characterConfig,
    customCharacterDataUrl,
    customCharacterBlinkDataUrl,
  } = useGameState();

  const [zoomLevel, setZoomLevel] = useState(1.38);
  const [activeNearbyHotspot, setActiveNearbyHotspot] = useState<Hotspot | null>(null);
  const [hotspotScreenPos, setHotspotScreenPos] = useState<{ x: number; y: number } | null>(null);
  const [activeDpadDir, setActiveDpadDir] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const setHotspotScreenPosRef = useRef<((pos: { x: number; y: number } | null) => void) | null>(null);
  const onZoomChangeRef = useRef<((z: number) => void) | null>(null);

  const setSceneVirtualDir = (dx: number, dy: number) => {
    setActiveDpadDir((prev) => (prev.x === dx && prev.y === dy ? prev : { x: dx, y: dy }));
    const scene = phaserGameRef.current?.scene?.getScene('GardenscapesWorldScene') as GardenscapesWorldSceneInstance | undefined;
    scene?.setVirtualDirection?.(dx, dy);
  };

  useEffect(() => {
    if (isMovementBlocked || isAnyPopupOpen) {
      setSceneVirtualDir(0, 0);
    }
  }, [isMovementBlocked, isAnyPopupOpen]);

  useEffect(() => {
    onZoomChangeRef.current = (z: number) => {
      setZoomLevel(Math.round(z * 100) / 100);
    };
    setHotspotScreenPosRef.current = setHotspotScreenPos;
  }, []);

  const handleZoomChange = (delta: number) => {
    sounds.playClick();
    if (phaserGameRef.current) {
      const scene = phaserGameRef.current.scene.getScene('GardenscapesWorldScene') as any;
      if (scene && typeof scene.applyZoom === 'function') {
        const next = Math.round((scene.currentZoom + delta) * 10) / 10;
        scene.applyZoom(next);
        setZoomLevel(scene.currentZoom);
      }
    }
  };

  const handleResetZoom = () => {
    sounds.playClick();
    if (phaserGameRef.current) {
      const scene = phaserGameRef.current.scene.getScene('GardenscapesWorldScene') as any;
      if (scene && typeof scene.resetZoom === 'function') {
        scene.resetZoom();
        setZoomLevel(scene.defaultZoom);
      }
    }
  };

  const stateRef = useRef({
    currentBiome,
    restoration,
    globalFlourish,
    quests,
    openDialogue,
    setCurrentBiome,
    openQuestModal,
    openCropModal,
    cropPlots,
    cropInventory,
    townFoodSupply,
    harvestCrop,
    addCoins,
    activeDialogueAnimal,
    activeQuestModal,
    activeCropModal,
    isPremiseOpen,
    isProfileOpen,
    isQuestsOpen,
    isSettingsOpen,
    isHelpOpen,
    isAnyPopupOpen,
    isMovementBlocked,
    openPipModal,
    isPipGuidedHome,
    hasInteractedWithKoa,
    setHasInteractedWithKoa,
    hasTalkedToGrandma,
    hasFarmerRetired,
    isFarmerIntroOpen,
    openFarmerIntroModal,
    closeFarmerIntroModal,
    isFarmerConsultOpen,
    openFarmerConsultModal,
    setNotification,
    openProfileOnDonations,
    activeTownBuilding,
    isGrandmaBarnabyMode,
    grandmaDialogStep,
    openTownBuilding,
    closeTownBuilding,
    ownedSeeds,
    ownedUpgrades,
    plantCropSeed,
    isBiomePathUnlocked,
    speedBoostUntil,
    characterConfig,
    customCharacterDataUrl,
    customCharacterBlinkDataUrl,
    activeHotspotId: null as string | null,
    nearbyHotspot: null as Hotspot | null,
  });

  // Keep stateRef synchronously up-to-date on EVERY render so Phaser never reads stale state
  stateRef.current.currentBiome = currentBiome;
  stateRef.current.restoration = restoration;
  stateRef.current.globalFlourish = globalFlourish;
  stateRef.current.quests = quests;
  stateRef.current.openDialogue = openDialogue;
  stateRef.current.setCurrentBiome = setCurrentBiome;
  stateRef.current.openQuestModal = openQuestModal;
  stateRef.current.openCropModal = openCropModal;
  stateRef.current.cropPlots = cropPlots;
  stateRef.current.cropInventory = cropInventory;
  stateRef.current.townFoodSupply = townFoodSupply;
  stateRef.current.harvestCrop = harvestCrop;
  stateRef.current.addCoins = addCoins;
  stateRef.current.activeDialogueAnimal = activeDialogueAnimal;
  stateRef.current.activeQuestModal = activeQuestModal;
  stateRef.current.activeCropModal = activeCropModal;
  stateRef.current.isPremiseOpen = isPremiseOpen;
  stateRef.current.isProfileOpen = isProfileOpen;
  stateRef.current.isQuestsOpen = isQuestsOpen;
  stateRef.current.isSettingsOpen = isSettingsOpen;
  stateRef.current.isHelpOpen = isHelpOpen;
  stateRef.current.isAnyPopupOpen = isAnyPopupOpen;
  stateRef.current.isMovementBlocked = isMovementBlocked;
  stateRef.current.activeTownBuilding = activeTownBuilding;
  stateRef.current.isGrandmaBarnabyMode = isGrandmaBarnabyMode;
  stateRef.current.grandmaDialogStep = grandmaDialogStep;
  stateRef.current.openTownBuilding = openTownBuilding;
  stateRef.current.closeTownBuilding = closeTownBuilding;
  stateRef.current.ownedSeeds = ownedSeeds;
  stateRef.current.ownedUpgrades = ownedUpgrades;
  stateRef.current.plantCropSeed = plantCropSeed;
  stateRef.current.isBiomePathUnlocked = isBiomePathUnlocked;
  stateRef.current.speedBoostUntil = speedBoostUntil;
  stateRef.current.characterConfig = characterConfig;
  stateRef.current.customCharacterDataUrl = customCharacterDataUrl;
  stateRef.current.customCharacterBlinkDataUrl = customCharacterBlinkDataUrl;

  useEffect(() => {
    if (!customCharacterDataUrl || !phaserGameRef.current) return;
    const scene = phaserGameRef.current.scene.getScene('GardenscapesWorldScene') as GardenscapesWorldSceneInstance | undefined;
    scene?.updatePlayerSpriteDataUrl?.(customCharacterDataUrl, customCharacterBlinkDataUrl);
  }, [customCharacterDataUrl, customCharacterBlinkDataUrl]);

  // Handle Enter key for interacting with nearby world objects; revert to normal for mini-games/modals
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Enter') return;

      const activeTag = (document.activeElement?.tagName || '').toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select') {
        return; // normal browser input behavior
      }

      const s = stateRef.current;

      // In mini-games & blocking modals/popups, revert strictly to normal behavior
      if (s.isMovementBlocked) {
        return;
      }

      // In the world: interact with nearby hotspot
      const scene = phaserGameRef.current?.scene?.getScene('GardenscapesWorldScene') as any;
      const targetHotspot = scene?.nearbyHotspot || s.nearbyHotspot;
      if (targetHotspot) {
        e.preventDefault();
        sounds.playClick();
        if (targetHotspot.type === 'town_building' && targetHotspot.buildingId) {
          if (targetHotspot.name.includes('(Closed)')) {
            s.setNotification('This shop closed down due to lack of supplies.');
            setTimeout(() => s.setNotification(null), 4000);
          } else {
            s.openTownBuilding(targetHotspot.buildingId);
          }
        } else if (targetHotspot.type === 'farmer_consult') {
          s.openFarmerConsultModal();
        } else if (targetHotspot.type === 'animal' && targetHotspot.animalId) {
          s.openDialogue(targetHotspot.animalId);
        } else if (targetHotspot.type === 'gate' && targetHotspot.targetBiome) {
          s.setCurrentBiome(targetHotspot.targetBiome);
        } else if (targetHotspot.type === 'crop' && targetHotspot.targetBiome && targetHotspot.targetBiome !== 'clearing' && targetHotspot.targetBiome !== 'town') {
          const b = targetHotspot.targetBiome as FarmCropBiome;
          const isFarmGrassRestored = (s.restoration['clearing'] || 0) >= 80;
          if (b === 'grasslands' && (!s.hasFarmerRetired || !isFarmGrassRestored)) {
            sounds.playBuzzer();
            s.setNotification(
              !s.hasFarmerRetired
                ? 'Prairie Wheat is closed until Farmer Barnaby retires!'
                : 'Prairie Wheat is closed until the farm grass is fixed (Water Usage Pledge)!'
            );
            setTimeout(() => s.setNotification(null), 4000);
            return;
          }
          const plot = s.cropPlots?.[b];
          const isPlanted = Boolean(plot?.planted);
          const isRestored = (s.restoration[b] || 0) >= 80;
          const isBaby = plot?.status === 'growing';
          if (!isPlanted) {
            if (s.ownedSeeds?.[b]) {
              s.plantCropSeed(b);
            } else {
              s.setNotification('Nothing seems to be growing... ask Farmer Barnaby what to do.');
              setTimeout(() => s.setNotification(null), 4000);
            }
          } else if (isRestored && !isBaby) {
            s.harvestCrop(b);
          } else if (isBaby) {
            s.setNotification('Not ripe yet!');
            setTimeout(() => s.setNotification(null), 4000);
          } else {
            s.setNotification('2 harm factors: ask Farmer Barnaby in town!');
            setTimeout(() => s.setNotification(null), 4000);
          }
        } else if (targetHotspot.type === 'quest' && targetHotspot.questAction) {
          s.openQuestModal(targetHotspot.questAction);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);
  stateRef.current.openPipModal = openPipModal;
  stateRef.current.isPipGuidedHome = isPipGuidedHome;
  stateRef.current.hasInteractedWithKoa = hasInteractedWithKoa;
  stateRef.current.setHasInteractedWithKoa = setHasInteractedWithKoa;
  stateRef.current.hasTalkedToGrandma = hasTalkedToGrandma;
  stateRef.current.hasFarmerRetired = hasFarmerRetired;
  stateRef.current.isFarmerIntroOpen = isFarmerIntroOpen;
  stateRef.current.openFarmerIntroModal = openFarmerIntroModal;
  stateRef.current.closeFarmerIntroModal = closeFarmerIntroModal;
  stateRef.current.isFarmerConsultOpen = isFarmerConsultOpen;
  stateRef.current.openFarmerConsultModal = openFarmerConsultModal;
  stateRef.current.setNotification = setNotification;
  stateRef.current.openProfileOnDonations = openProfileOnDonations;

  // Sync React room state changes into Phaser scene
  useEffect(() => {
    if (phaserGameRef.current) {
      const scene = phaserGameRef.current.scene.getScene('GardenscapesWorldScene');
      if (scene && typeof scene.changeRoom === 'function') {
        scene.changeRoom(currentBiome);
      }
    }
  }, [currentBiome]);

  // Sync restoration changes, quest completions, or game resets into active scene
  useEffect(() => {
    if (phaserGameRef.current) {
      const scene = phaserGameRef.current.scene.getScene('GardenscapesWorldScene');
      if (scene && typeof scene.rebuildCurrentRoom === 'function') {
        scene.rebuildCurrentRoom(restoration);
      }
    }
  }, [restoration, quests, globalFlourish, cropPlots, cropInventory, townFoodSupply, ownedSeeds, ownedUpgrades, isPipGuidedHome, hasInteractedWithKoa, hasTalkedToGrandma, hasFarmerRetired]);

  useEffect(() => {
    let isMounted = true;

    async function initPhaser() {
      if (typeof window !== 'undefined' && containerRef.current && !phaserGameRef.current) {
        const Phaser = (await import('phaser')).default;


        const GardenscapesWorldScene = createGardenscapesWorldScene(Phaser, {
          stateRef: stateRef as React.MutableRefObject<PhaserWorldState>,
          onNearbyHotspotChange: setActiveNearbyHotspot,
          onHotspotScreenPosChange: (pos) => setHotspotScreenPosRef.current?.(pos),
          onZoomChange: (z) => onZoomChangeRef.current?.(z),
          getContainerElement: () => containerRef.current,
        });

        const computeDimensions = () => {
          const isVertical = typeof window !== 'undefined' && window.innerHeight > window.innerWidth;
          const elW = containerRef.current?.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 1400);
          const elH = containerRef.current?.clientHeight || 750;
          const gameH = 750;
          if (!isVertical) {
            const gameW = Math.max(1400, Math.round(gameH * (elW / (elH || 1))));
            return { scaleW: gameW, scaleH: gameH, worldW: gameW, isVertical: false };
          }
          const scaleW = Math.max(240, Math.min(1400, Math.round(gameH * (elW / (elH || 1)))));
          return { scaleW, scaleH: gameH, worldW: 1400, isVertical: true };
        };

        const initDims = computeDimensions();

        const config: Phaser.Types.Core.GameConfig = {
          type: Phaser.AUTO,
          parent: containerRef.current,
          width: initDims.scaleW,
          height: initDims.scaleH,
          backgroundColor: '#1b4332',
          render: {
            antialias: true,
            antialiasGL: true,
            roundPixels: true,
          },
          fps: {
            smoothStep: false,
          },
          physics: {
            default: 'arcade',
            arcade: { gravity: { x: 0, y: 0 }, debug: false },
          },
          scene: [GardenscapesWorldScene],
          scale: {
            mode: Phaser.Scale.ENVELOP,
            autoCenter: Phaser.Scale.CENTER_BOTH,
          },
        };

        if (isMounted) {
          phaserGameRef.current = new Phaser.Game(config);
          (window as any).__sowGoodPhaserGame = phaserGameRef.current;
        }

        let lastScaleW = initDims.scaleW;
        let lastWorldW = initDims.worldW;
        let lastIsVertical = initDims.isVertical;

        const handleResize = () => {
          if (!containerRef.current || !phaserGameRef.current) return;
          const { scaleW, scaleH, worldW, isVertical } = computeDimensions();
          phaserGameRef.current.scale.resize(scaleW, scaleH);
          const scene = phaserGameRef.current.scene.getScene('GardenscapesWorldScene') as GardenscapesWorldSceneInstance;
          if (scene && typeof scene.rebuildCurrentRoom === 'function') {
            const worldChanged = !isVertical || scene.canvasW !== worldW || lastWorldW !== worldW || lastIsVertical !== isVertical;
            scene.canvasW = worldW;
            scene.cameras.main.setSize(scaleW, scaleH);
            scene.cameras.main.setBounds(0, 0, worldW, 750);
            scene.physics.world.setBounds(0, 0, worldW, 750);
            if (worldChanged) {
              scene.rebuildCurrentRoom();
            }
            if ((scene as any).player) {
              scene.cameras.main.centerOn((scene as any).player.x, (scene as any).player.y);
            }
            scene.broadcastNpcScreenPositions?.(true);
          }
          lastScaleW = scaleW;
          lastWorldW = worldW;
          lastIsVertical = isVertical;
        };
        window.addEventListener('resize', handleResize);
        window.addEventListener('orientationchange', handleResize);

        let resizeObserver: ResizeObserver | null = null;
        if (typeof ResizeObserver !== 'undefined' && containerRef.current) {
          resizeObserver = new ResizeObserver(() => {
            if (typeof window === 'undefined' || window.innerHeight <= window.innerWidth) return;
            const { scaleW } = computeDimensions();
            if (Math.abs(scaleW - lastScaleW) >= 2) {
              handleResize();
            }
          });
          resizeObserver.observe(containerRef.current);
        }

        // Two-finger pinch-to-zoom support for mobile touchscreens
        const containerEl = containerRef.current;
        let pinchStartDist: number | null = null;
        let pinchStartZoom = 1.38;

        const getTouchDistance = (touches: TouchList) => {
          const dx = touches[0].clientX - touches[1].clientX;
          const dy = touches[0].clientY - touches[1].clientY;
          return Math.hypot(dx, dy);
        };

        const handleTouchStart = (e: TouchEvent) => {
          if (e.touches.length === 2 && phaserGameRef.current) {
            const scene = phaserGameRef.current.scene.getScene('GardenscapesWorldScene') as GardenscapesWorldSceneInstance | undefined;
            if (!scene || stateRef.current.isMovementBlocked) return;
            pinchStartDist = getTouchDistance(e.touches);
            pinchStartZoom = scene.currentZoom || 1.38;
            scene.suppressNextPathClick?.(400);
          }
        };

        const handleTouchMove = (e: TouchEvent) => {
          if (e.touches.length === 2 && pinchStartDist && pinchStartDist > 8 && phaserGameRef.current) {
            const scene = phaserGameRef.current.scene.getScene('GardenscapesWorldScene') as GardenscapesWorldSceneInstance | undefined;
            if (!scene || stateRef.current.isMovementBlocked) return;
            e.preventDefault();
            const curDist = getTouchDistance(e.touches);
            const nextZoom = Math.round(pinchStartZoom * (curDist / pinchStartDist) * 100) / 100;
            scene.applyZoom(nextZoom);
            scene.suppressNextPathClick?.(350);
          }
        };

        const handleTouchEnd = (e: TouchEvent) => {
          if (e.touches.length < 2) {
            pinchStartDist = null;
          }
        };

        containerEl?.addEventListener('touchstart', handleTouchStart, { passive: true });
        containerEl?.addEventListener('touchmove', handleTouchMove, { passive: false });
        containerEl?.addEventListener('touchend', handleTouchEnd, { passive: true });
        containerEl?.addEventListener('touchcancel', handleTouchEnd, { passive: true });

        const handleFarmerVisitGrandma = () => {
          const scene = phaserGameRef.current?.scene.getScene('GardenscapesWorldScene') as GardenscapesWorldSceneInstance | undefined;
          scene?.triggerFarmerVisitGrandma?.();
        };
        window.addEventListener('farmer-visit-grandma', handleFarmerVisitGrandma);

        const handleRequestNpcScreenPos = () => {
          const scene = phaserGameRef.current?.scene.getScene('GardenscapesWorldScene') as GardenscapesWorldSceneInstance | undefined;
          scene?.broadcastNpcScreenPositions?.(true);
        };
        window.addEventListener('request-npc-screen-pos', handleRequestNpcScreenPos);

        return () => {
          window.removeEventListener('resize', handleResize);
          window.removeEventListener('orientationchange', handleResize);
          resizeObserver?.disconnect();
          containerEl?.removeEventListener('touchstart', handleTouchStart);
          containerEl?.removeEventListener('touchmove', handleTouchMove);
          containerEl?.removeEventListener('touchend', handleTouchEnd);
          containerEl?.removeEventListener('touchcancel', handleTouchEnd);
          window.removeEventListener('farmer-visit-grandma', handleFarmerVisitGrandma);
          window.removeEventListener('request-npc-screen-pos', handleRequestNpcScreenPos);
        };
      }
    }

    const cleanupPromise = initPhaser();

    return () => {
      isMounted = false;
      cleanupPromise?.then((cleanup) => cleanup?.());
      if (phaserGameRef.current) {
        if ((window as any).__sowGoodPhaserGame === phaserGameRef.current) {
          delete (window as any).__sowGoodPhaserGame;
        }
        phaserGameRef.current.destroy(true);
        phaserGameRef.current = null;
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full flex-1 overflow-hidden select-none bg-[#1c1917] flex items-center justify-center font-pixel">
      {/* HTML5 Canvas Stretching Edge-to-Edge Horizontally across the entire screen without beige borders */}
      <div
        ref={containerRef}
        className="relative w-full h-full overflow-hidden border-y-4 border-[#3e1a06] bg-[#1c1917] shadow-inner [&>canvas]:!max-w-none [&>canvas]:![image-rendering:auto]"
        style={{ cursor: "url('/assets/sprout_cursor.svg') 2 4, auto" }}
      />

      {/* Portrait-Only Retro Touch D-Pad for Smooth Phone Walking */}
      {!isAnyPopupOpen && !isMovementBlocked && (
        <div
          onPointerDown={(e) => {
            e.stopPropagation();
            e.currentTarget.setPointerCapture(e.pointerId);
            const rect = e.currentTarget.getBoundingClientRect();
            const ox = e.clientX - (rect.left + rect.width / 2);
            const oy = e.clientY - (rect.top + rect.height / 2);
            if (Math.hypot(ox, oy) < 8) {
              setSceneVirtualDir(0, 0);
              return;
            }
            const dx = Math.abs(ox) >= Math.abs(oy) * 0.45 ? Math.sign(ox) : 0;
            const dy = Math.abs(oy) >= Math.abs(ox) * 0.45 ? Math.sign(oy) : 0;
            setSceneVirtualDir(dx, dy);
          }}
          onPointerMove={(e) => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
            e.stopPropagation();
            const rect = e.currentTarget.getBoundingClientRect();
            const ox = e.clientX - (rect.left + rect.width / 2);
            const oy = e.clientY - (rect.top + rect.height / 2);
            if (Math.hypot(ox, oy) < 8) {
              setSceneVirtualDir(0, 0);
              return;
            }
            const dx = Math.abs(ox) >= Math.abs(oy) * 0.45 ? Math.sign(ox) : 0;
            const dy = Math.abs(oy) >= Math.abs(ox) * 0.45 ? Math.sign(oy) : 0;
            setSceneVirtualDir(dx, dy);
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
            setSceneVirtualDir(0, 0);
          }}
          onPointerCancel={(e) => {
            e.stopPropagation();
            setSceneVirtualDir(0, 0);
          }}
          onClick={(e) => e.stopPropagation()}
          className="hidden portrait:grid grid-cols-3 grid-rows-3 gap-0.5 w-[92px] h-[92px] p-1 absolute bottom-3 left-3 z-30 touch-none select-none bg-[#fef3c7]/85 border-2 border-[#5c2c16] rounded-xl shadow-lg"
          aria-label="Touch directional pad"
        >
          <div />
          <div
            className={`flex items-center justify-center rounded border border-[#b45309] text-[11px] font-bold transition-colors ${
              activeDpadDir.y < 0 ? 'bg-[#b45309] text-[#fffbeb]' : 'bg-[#fde68a]/95 text-[#78350f]'
            }`}
          >
            ▲
          </div>
          <div />
          <div
            className={`flex items-center justify-center rounded border border-[#b45309] text-[11px] font-bold transition-colors ${
              activeDpadDir.x < 0 ? 'bg-[#b45309] text-[#fffbeb]' : 'bg-[#fde68a]/95 text-[#78350f]'
            }`}
          >
            ◀
          </div>
          <div className="flex items-center justify-center rounded bg-[#fffbeb]/70 border border-[#d97706]/50 text-[8px] text-[#78350f]">
            ●
          </div>
          <div
            className={`flex items-center justify-center rounded border border-[#b45309] text-[11px] font-bold transition-colors ${
              activeDpadDir.x > 0 ? 'bg-[#b45309] text-[#fffbeb]' : 'bg-[#fde68a]/95 text-[#78350f]'
            }`}
          >
            ▶
          </div>
          <div />
          <div
            className={`flex items-center justify-center rounded border border-[#b45309] text-[11px] font-bold transition-colors ${
              activeDpadDir.y > 0 ? 'bg-[#b45309] text-[#fffbeb]' : 'bg-[#fde68a]/95 text-[#78350f]'
            }`}
          >
            ▼
          </div>
          <div />
        </div>
      )}

      {/* Retro Zoom Controls Overlay */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className="absolute bottom-4 right-4 portrait:bottom-3 portrait:right-3 z-30 flex items-center gap-1 pixel-panel p-1 shadow-lg bg-[#fef3c7]/95 border-2 border-[#5c2c16]"
      >
        <button
          type="button"
          onClick={() => handleZoomChange(-0.2)}
          className="w-6 h-6 portrait:w-8 portrait:h-8 flex items-center justify-center font-bold text-xs portrait:text-sm bg-[#fde68a] hover:bg-[#fcd34d] active:scale-95 border border-[#b45309] text-[#78350f] transition-all"
          title="Zoom Out"
          aria-label="Zoom Out"
        >
          −
        </button>
        <button
          type="button"
          onClick={handleResetZoom}
          className="px-1.5 h-6 portrait:h-8 portrait:px-2 flex items-center justify-center font-bold text-[9px] portrait:text-[10px] bg-[#fffbeb] hover:bg-[#fef3c7] border border-[#ca8a04] text-[#854d0e] transition-all"
          title="Reset to default zoomed-in view (160%)"
        >
          {Math.round(zoomLevel * 100)}%
        </button>
        <button
          type="button"
          onClick={() => handleZoomChange(0.2)}
          className="w-6 h-6 portrait:w-8 portrait:h-8 flex items-center justify-center font-bold text-xs portrait:text-sm bg-[#fde68a] hover:bg-[#fcd34d] active:scale-95 border border-[#b45309] text-[#78350f] transition-all"
          title="Zoom In"
          aria-label="Zoom In"
        >
          +
        </button>
      </div>

      {/* Proximity Interaction Prompt (Retro Pixel Art Dialog Plaque — excluded for town buildings & hidden when any popup is open) */}
      {!isAnyPopupOpen && activeNearbyHotspot && activeNearbyHotspot.type !== 'town_building' && activeNearbyHotspot.id !== 'town_gate_farm' && activeNearbyHotspot.id !== 'portal_town' && activeNearbyHotspot.id !== 'koa_reef' && activeNearbyHotspot.id !== 'pip_lost_lake' && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className="absolute z-30 animate-bounce portrait:max-w-[calc(100%-16px)]"
          style={hotspotScreenPos ? {
            // Anchor popup centered above the portal sprite.
            // Clamp so the panel (≈220px wide, ≈70px tall) stays fully on-screen.
            left: `clamp(8px, calc(${hotspotScreenPos.x}px - 110px), calc(100% - 228px))`,
            top: `clamp(8px, calc(${hotspotScreenPos.y}px - 95px), calc(100% - 80px))`,
          } : {
            // Fallback until screen pos is computed
            bottom: '24px',
            left: '50%',
            transform: 'translateX(-50%)',
          }}
        >
          <button
            onClick={() => {
              sounds.playClick();
              if (activeNearbyHotspot.type === 'town_building' && activeNearbyHotspot.buildingId) {
                openTownBuilding(activeNearbyHotspot.buildingId);
              } else if (activeNearbyHotspot.type === 'farmer_consult') {
                openFarmerConsultModal();
              } else if (activeNearbyHotspot.type === 'animal' && activeNearbyHotspot.animalId) {
                openDialogue(activeNearbyHotspot.animalId);
              } else if (activeNearbyHotspot.type === 'gate' && activeNearbyHotspot.targetBiome) {
                setCurrentBiome(activeNearbyHotspot.targetBiome);
              } else if (activeNearbyHotspot.type === 'crop' && activeNearbyHotspot.targetBiome && activeNearbyHotspot.targetBiome !== 'clearing' && activeNearbyHotspot.targetBiome !== 'town') {
                const b = activeNearbyHotspot.targetBiome as FarmCropBiome;
                const isFarmGrassRestored = (restoration['clearing'] || 0) >= 80;
                if (b === 'grasslands' && (!hasFarmerRetired || !isFarmGrassRestored)) {
                  sounds.playBuzzer();
                  setNotification(
                    !hasFarmerRetired
                      ? 'Prairie Wheat is closed until Farmer Barnaby retires!'
                      : 'Prairie Wheat is closed until the farm grass is fixed (Water Usage Pledge)!'
                  );
                  setTimeout(() => setNotification(null), 4000);
                  return;
                }
                const plot = cropPlots[b];
                const isPlanted = Boolean(plot?.planted);
                const isRestored = (restoration[b] || 0) >= 80;
                const isBaby = plot?.status === 'growing';
                if (!isPlanted) {
                  if (ownedSeeds[b]) {
                    plantCropSeed(b);
                  } else {
                    setNotification('Nothing seems to be growing... ask Farmer Barnaby what to do.');
                    setTimeout(() => setNotification(null), 4000);
                  }
                } else if (isRestored && !isBaby) {
                  harvestCrop(b);
                } else if (isBaby) {
                  setNotification('Not ripe yet!');
                  setTimeout(() => setNotification(null), 4000);
                } else {
                  setNotification('2 harm factors: ask Farmer Barnaby in town!');
                  setTimeout(() => setNotification(null), 4000);
                }
              } else if (activeNearbyHotspot.type === 'quest' && activeNearbyHotspot.questAction) {
                openQuestModal(activeNearbyHotspot.questAction);
              }
            }}
            className="pixel-panel px-5 py-2.5 portrait:px-3.5 portrait:py-2 flex items-center gap-3 portrait:gap-2 transition-transform active:scale-95 shadow-2xl cursor-pointer bg-[#fffbeb] border-2 border-[#5c2c16] max-w-full"
          >
            {activeNearbyHotspot.animalId ? (
              <img
                src={`/assets/sprites/${activeNearbyHotspot.animalId}${(restoration[currentBiome] || 0) >= 80 ? '' : '_sad'}.png`}
                alt={activeNearbyHotspot.name}
                className="w-9 h-9 object-cover border-2 border-[#5c2c16] rounded-sm bg-[#fef3c7]"
              />
            ) : activeNearbyHotspot.iconSprite ? (
              <img
                src={
                  activeNearbyHotspot.iconSprite.startsWith('crop_') ||
                  activeNearbyHotspot.iconSprite.startsWith('produce_')
                    ? `/assets/crops/${activeNearbyHotspot.iconSprite}.png`
                    : `/assets/sprites/${activeNearbyHotspot.iconSprite}.png`
                }
                alt={activeNearbyHotspot.name}
                className="w-9 h-9 object-contain p-0.5 border-2 border-[#5c2c16] rounded-sm bg-[#fef3c7]"
              />
            ) : null}
            <div className="text-left">
              <div className="text-[11.5px] sm:text-[13px] font-bold text-[#b45309] uppercase tracking-wide">
                {activeNearbyHotspot.name}
              </div>
              <div className="text-[9.5px] sm:text-[11px] text-[#5c2c16] font-medium">
                {activeNearbyHotspot.type === 'animal' && 'TAP TO CHAT WITH ANIMAL'}
                {activeNearbyHotspot.type === 'crop' && 'TAP TO HARVEST OR CHECK CROP'}
                {activeNearbyHotspot.type === 'farmer_consult' && 'TAP TO ASK FARMER'}
                {activeNearbyHotspot.type === 'gate' && 'TAP TO TRAVEL'}
                {activeNearbyHotspot.type === 'quest' && 'TAP TO START ACTION PLAN'}
              </div>
            </div>
          </button>
        </div>
      )}
    </div>
  );
}
