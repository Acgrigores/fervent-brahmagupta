'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useGameState } from '@/context/GameStateContext';
import { BIOMES_INFO } from '@/data/animals';
import { sounds } from '@/utils/soundEffects';
import type { Hotspot } from '@/game/types';

type Mat3 = [
  [number, number, number],
  [number, number, number],
  [number, number, number],
];

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
const MAX_YAW_DEG = 22;
const MAX_PITCH_DEG = 16;
const DWELL_DURATION_MS = 1250;

function matMul(a: Mat3, b: Mat3): Mat3 {
  return [
    [
      a[0][0] * b[0][0] + a[0][1] * b[1][0] + a[0][2] * b[2][0],
      a[0][0] * b[0][1] + a[0][1] * b[1][1] + a[0][2] * b[2][1],
      a[0][0] * b[0][2] + a[0][1] * b[1][2] + a[0][2] * b[2][2],
    ],
    [
      a[1][0] * b[0][0] + a[1][1] * b[1][0] + a[1][2] * b[2][0],
      a[1][0] * b[0][1] + a[1][1] * b[1][1] + a[1][2] * b[2][1],
      a[1][0] * b[0][2] + a[1][1] * b[1][2] + a[1][2] * b[2][2],
    ],
    [
      a[2][0] * b[0][0] + a[2][1] * b[1][0] + a[2][2] * b[2][0],
      a[2][0] * b[0][1] + a[2][1] * b[1][1] + a[2][2] * b[2][1],
      a[2][0] * b[0][2] + a[2][1] * b[1][2] + a[2][2] * b[2][2],
    ],
  ];
}

function matTranspose(m: Mat3): Mat3 {
  return [
    [m[0][0], m[1][0], m[2][0]],
    [m[0][1], m[1][1], m[2][1]],
    [m[0][2], m[1][2], m[2][2]],
  ];
}

function rotZ(rad: number): Mat3 {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [
    [c, -s, 0],
    [s, c, 0],
    [0, 0, 1],
  ];
}

function rotX(rad: number): Mat3 {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [
    [1, 0, 0],
    [0, c, -s],
    [0, s, c],
  ];
}

function rotY(rad: number): Mat3 {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [
    [c, 0, s],
    [0, 1, 0],
    [-s, 0, c],
  ];
}

function orthonormalize(m: Mat3): Mat3 {
  // Gram-Schmidt orthonormalization on columns to prevent floating-point drift
  let x0 = m[0][0], x1 = m[1][0], x2 = m[2][0];
  const lx = Math.hypot(x0, x1, x2) || 1;
  x0 /= lx; x1 /= lx; x2 /= lx;

  let y0 = m[0][1], y1 = m[1][1], y2 = m[2][1];
  const dotXY = x0 * y0 + x1 * y1 + x2 * y2;
  y0 -= dotXY * x0; y1 -= dotXY * x1; y2 -= dotXY * x2;
  const ly = Math.hypot(y0, y1, y2) || 1;
  y0 /= ly; y1 /= ly; y2 /= ly;

  const z0 = x1 * y2 - x2 * y1;
  const z1 = x2 * y0 - x0 * y2;
  const z2 = x0 * y1 - x1 * y0;

  return [
    [x0, y0, z0],
    [x1, y1, z1],
    [x2, y2, z2],
  ];
}

function getScreenOrientationDeg(): number {
  if (typeof window === 'undefined') return 0;
  const scrAngle = window.screen?.orientation?.angle;
  if (typeof scrAngle === 'number') return scrAngle;
  const legacy = (window as any).orientation;
  if (typeof legacy === 'number') return legacy;
  return 0;
}

// W3C DeviceOrientation intrinsic Z-X'-Y'' rotation adjusted for screen orientation
function buildScreenRotationMatrix(alphaDeg: number, betaDeg: number, gammaDeg: number): Mat3 {
  const a = alphaDeg * DEG2RAD;
  const b = betaDeg * DEG2RAD;
  const g = gammaDeg * DEG2RAD;
  const theta = getScreenOrientationDeg() * DEG2RAD;
  return matMul(matMul(matMul(rotZ(a), rotX(b)), rotY(g)), rotZ(-theta));
}

interface ModalFrameMetrics {
  focusX: number;
  focusY: number;
  scale: number;
  mainW: number;
  mainH: number;
}

export default function CardboardVROverlay() {
  const {
    settings,
    updateSettings,
    currentBiome,
    globalFlourish,
    townMoney,
    totalCoins,
    notification,
    isAnyPopupOpen,
    setIsSettingsOpen,
    setIsInventoryOpen,
  } = useGameState();

  const isVrActive = Boolean(settings.vrMode);

  const overlayRef = useRef<HTMLDivElement>(null);
  const leftLensRef = useRef<HTMLDivElement>(null);
  const leftCanvasRef = useRef<HTMLCanvasElement>(null);
  const rightCanvasRef = useRef<HTMLCanvasElement>(null);
  const leftModalMirrorRef = useRef<HTMLDivElement>(null);
  const rightModalMirrorRef = useRef<HTMLDivElement>(null);

  // Live gaze & stereo tracking refs (updated at 60fps without forcing full React re-renders)
  const gazeRef = useRef({
    u: 0.5,
    v: 0.5,
    targetU: 0.5,
    targetV: 0.5,
    yawDeg: 0,
    pitchDeg: 0,
    hasGyro: false,
    requestedPermOnTap: false,
  });
  const refMatrixRef = useRef<Mat3 | null>(null);
  const latestDeviceMatrixRef = useRef<Mat3 | null>(null);
  const cropMetricsRef = useRef({ startFracX: 0, ratioX: 1, aspect: 1.3 });
  const modalFrameRef = useRef<ModalFrameMetrics>({
    focusX: 400,
    focusY: 250,
    scale: 0.65,
    mainW: 800,
    mainH: 500,
  });

  // Direct DOM refs for 60fps reticle, dwell ring, and 3D board tilt updates
  const leftBoardRef = useRef<HTMLDivElement>(null);
  const rightBoardRef = useRef<HTMLDivElement>(null);
  const leftWorldReticleRef = useRef<HTMLDivElement>(null);
  const rightWorldReticleRef = useRef<HTMLDivElement>(null);
  const leftHudReticleRef = useRef<HTMLDivElement>(null);
  const rightHudReticleRef = useRef<HTMLDivElement>(null);
  const leftDwellCircleRef = useRef<SVGCircleElement>(null);
  const rightDwellCircleRef = useRef<SVGCircleElement>(null);
  const leftWorldDwellCircleRef = useRef<SVGCircleElement>(null);
  const rightWorldDwellCircleRef = useRef<SVGCircleElement>(null);

  const [isPortrait, setIsPortrait] = useState(false);
  const [nearbyHotspot, setNearbyHotspot] = useState<Hotspot | null>(null);
  const [hoveredHudAction, setHoveredHudAction] = useState<'bag' | 'settings' | 'prompt' | null>(null);
  const hoveredHudActionRef = useRef<'bag' | 'settings' | 'prompt' | null>(null);
  const nearbyHotspotRef = useRef<Hotspot | null>(null);
  const isAnyPopupOpenRef = useRef(isAnyPopupOpen);
  isAnyPopupOpenRef.current = isAnyPopupOpen;

  const dwellStateRef = useRef<{
    targetKey: string | null;
    startedAt: number;
    firedForKey: string | null;
  }>({
    targetKey: null,
    startedAt: 0,
    firedForKey: null,
  });

  const handleExitVR = useCallback(() => {
    sounds.playClick();
    try {
      if (document.fullscreenElement) {
        document.exitFullscreen?.()?.catch?.(() => {});
      }
      (screen.orientation as any)?.unlock?.();
    } catch {}
    updateSettings({ vrMode: false });
  }, [updateSettings]);

  const handleRecenter = useCallback(() => {
    sounds.playClick();
    refMatrixRef.current = latestDeviceMatrixRef.current;
    gazeRef.current.targetU = 0.5;
    gazeRef.current.targetV = 0.5;
    gazeRef.current.u = 0.5;
    gazeRef.current.v = 0.5;
    gazeRef.current.yawDeg = 0;
    gazeRef.current.pitchDeg = 0;
  }, []);

  // Resolve what VR HUD quick-pill (if any) is currently under normalized eye coordinates (u, v)
  const detectHudPillAt = useCallback((u: number, v: number): 'bag' | 'settings' | 'prompt' | null => {
    if (isAnyPopupOpenRef.current) return null;
    const lensEl = leftLensRef.current;
    if (!lensEl) return null;
    const lr = lensEl.getBoundingClientRect();
    const rx = lr.left + (0.08 + u * 0.84) * lr.width;
    const ry = lr.top + (0.08 + v * 0.84) * lr.height;
    const pills = lensEl.querySelectorAll<HTMLElement>('[data-vr-pill]');
    for (let i = 0; i < pills.length; i++) {
      const pr = pills[i].getBoundingClientRect();
      if (rx >= pr.left - 6 && rx <= pr.right + 6 && ry >= pr.top - 6 && ry <= pr.bottom + 6) {
        return pills[i].getAttribute('data-vr-pill') as 'bag' | 'settings' | 'prompt';
      }
    }
    return null;
  }, []);

  // Map normalized gaze (u, v) to exact client coordinates in <main> or Phaser canvas
  const getTargetClientCoords = useCallback((u: number, v: number): { clientX: number; clientY: number } | null => {
    if (typeof window === 'undefined') return null;

    if (isAnyPopupOpenRef.current) {
      const mf = modalFrameRef.current;
      const lensEl = leftLensRef.current;
      const lensW = lensEl ? lensEl.clientWidth : (window.innerWidth / 2) * 0.96;
      const lensH = lensEl ? lensEl.clientHeight : window.innerHeight * 0.94;
      const eyeX = (0.08 + u * 0.84) * lensW;
      const eyeY = (0.08 + v * 0.84) * lensH;
      const clientX = mf.focusX + (eyeX - lensW / 2) / (mf.scale || 1);
      const clientY = mf.focusY + (eyeY - lensH / 2) / (mf.scale || 1);
      return { clientX, clientY };
    }

    const game = (window as any).__sowGoodPhaserGame;
    const phaserCanvas: HTMLCanvasElement | null =
      game?.canvas || document.querySelector('[data-vr-main] canvas');
    if (!phaserCanvas) return null;

    const cRect = phaserCanvas.getBoundingClientRect();
    const { startFracX, ratioX } = cropMetricsRef.current;
    const clientX = cRect.left + (startFracX + u * ratioX) * cRect.width;
    const clientY = cRect.top + v * cRect.height;
    return { clientX, clientY };
  }, []);

  // Trigger a primary interaction at the current Gaze Reticle position
  const fireGazeTrigger = useCallback(() => {
    sounds.initCtx();
    const { u, v } = gazeRef.current;

    // 1. Check VR HUD quick buttons / proximity prompt first
    const hudHit = detectHudPillAt(u, v);
    if (hudHit === 'bag') {
      sounds.playClick();
      setIsInventoryOpen(true);
      return;
    }
    if (hudHit === 'settings') {
      sounds.playClick();
      setIsSettingsOpen(true);
      return;
    }
    if (hudHit === 'prompt' && nearbyHotspotRef.current) {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      return;
    }

    const coords = getTargetClientCoords(u, v);
    if (!coords) return;
    const { clientX, clientY } = coords;

    // 2. If a modal/popup is open, hit-test the live DOM underneath our VR overlay
    if (isAnyPopupOpenRef.current) {
      const overlayEl = overlayRef.current;
      if (!overlayEl) return;
      const prevPe = overlayEl.style.pointerEvents;
      overlayEl.style.pointerEvents = 'none';
      const targetEl = document.elementFromPoint(clientX, clientY) as HTMLElement | null;
      overlayEl.style.pointerEvents = prevPe;

      if (targetEl) {
        const eventInit: MouseEventInit & PointerEventInit = {
          bubbles: true,
          cancelable: true,
          clientX,
          clientY,
          button: 0,
          buttons: 1,
          view: window,
        };
        if (typeof PointerEvent !== 'undefined') {
          targetEl.dispatchEvent(new PointerEvent('pointerdown', eventInit));
        }
        targetEl.dispatchEvent(new MouseEvent('mousedown', eventInit));
        const upInit = { ...eventInit, buttons: 0 };
        if (typeof PointerEvent !== 'undefined') {
          targetEl.dispatchEvent(new PointerEvent('pointerup', upInit));
        }
        targetEl.dispatchEvent(new MouseEvent('mouseup', upInit));
        targetEl.dispatchEvent(new MouseEvent('click', upInit));

        if (
          targetEl.tagName === 'INPUT' ||
          targetEl.tagName === 'TEXTAREA' ||
          targetEl.tagName === 'SELECT'
        ) {
          targetEl.focus();
        }
      }
      return;
    }

    // 3. World exploration mode: dispatch mouse click directly to Phaser's canvas
    const game = (window as any).__sowGoodPhaserGame;
    const phaserCanvas: HTMLCanvasElement | null =
      game?.canvas || document.querySelector('[data-vr-main] canvas');
    if (!phaserCanvas) return;

    phaserCanvas.dispatchEvent(
      new MouseEvent('mousemove', {
        bubbles: true,
        cancelable: true,
        clientX,
        clientY,
        view: window,
      })
    );
    phaserCanvas.dispatchEvent(
      new MouseEvent('mousedown', {
        bubbles: true,
        cancelable: true,
        clientX,
        clientY,
        button: 0,
        buttons: 1,
        view: window,
      })
    );
    phaserCanvas.dispatchEvent(
      new MouseEvent('mouseup', {
        bubbles: true,
        cancelable: true,
        clientX,
        clientY,
        button: 0,
        buttons: 0,
        view: window,
      })
    );
  }, [detectHudPillAt, getTargetClientCoords, setIsInventoryOpen, setIsSettingsOpen]);

  // Reset Phaser camera offset when exiting VR mode
  useEffect(() => {
    if (!isVrActive) {
      const game = (window as any).__sowGoodPhaserGame;
      const scene = game?.scene?.getScene?.('GardenscapesWorldScene');
      scene?.cameras?.main?.setFollowOffset?.(0, 0);
      refMatrixRef.current = null;
      return;
    }

    const checkOrientation = () => {
      setIsPortrait(window.innerHeight > window.innerWidth);
    };
    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);

    // DeviceOrientation gyroscope head-tracking listener
    const onDeviceOrientation = (e: DeviceOrientationEvent) => {
      if (e.alpha === null || e.beta === null || e.gamma === null) return;
      if (e.alpha === 0 && e.beta === 0 && e.gamma === 0) return;

      gazeRef.current.hasGyro = true;
      const currentM = buildScreenRotationMatrix(e.alpha, e.beta, e.gamma);
      latestDeviceMatrixRef.current = currentM;

      if (!refMatrixRef.current) {
        refMatrixRef.current = currentM;
      }

      let rel = matMul(matTranspose(refMatrixRef.current), currentM);
      let vx = -rel[0][2];
      let vy = -rel[1][2];
      let vz = -rel[2][2];

      let yawDeg = Math.atan2(vx, Math.max(0.08, -vz)) * RAD2DEG;
      let pitchDeg = Math.atan2(vy, Math.max(0.08, -vz)) * RAD2DEG;

      // Soft-leash reference matrix when user turns head beyond FOV bounds
      let leashYawDeg = 0;
      let leashPitchDeg = 0;
      if (yawDeg > MAX_YAW_DEG) leashYawDeg = yawDeg - MAX_YAW_DEG;
      else if (yawDeg < -MAX_YAW_DEG) leashYawDeg = yawDeg + MAX_YAW_DEG;

      if (pitchDeg > MAX_PITCH_DEG) leashPitchDeg = pitchDeg - MAX_PITCH_DEG;
      else if (pitchDeg < -MAX_PITCH_DEG) leashPitchDeg = pitchDeg + MAX_PITCH_DEG;

      if (leashYawDeg !== 0 || leashPitchDeg !== 0) {
        refMatrixRef.current = orthonormalize(
          matMul(
            matMul(refMatrixRef.current, rotY(-leashYawDeg * DEG2RAD)),
            rotX(leashPitchDeg * DEG2RAD)
          )
        );
        rel = matMul(matTranspose(refMatrixRef.current), currentM);
        vx = -rel[0][2];
        vy = -rel[1][2];
        vz = -rel[2][2];
        yawDeg = Math.atan2(vx, Math.max(0.08, -vz)) * RAD2DEG;
        pitchDeg = Math.atan2(vy, Math.max(0.08, -vz)) * RAD2DEG;
      }

      const normU = 0.5 + (yawDeg / MAX_YAW_DEG) * 0.46;
      const normV = 0.5 - (pitchDeg / MAX_PITCH_DEG) * 0.44;
      gazeRef.current.targetU = Math.max(0.03, Math.min(0.97, normU));
      gazeRef.current.targetV = Math.max(0.04, Math.min(0.96, normV));
      gazeRef.current.yawDeg = yawDeg;
      gazeRef.current.pitchDeg = pitchDeg;
    };

    window.addEventListener('deviceorientation', onDeviceOrientation, true);

    // Keyboard shortcuts (Space / Escape) for testing or Bluetooth VR controllers
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleExitVR();
      } else if (e.key === ' ' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        fireGazeTrigger();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('orientationchange', checkOrientation);
      window.removeEventListener('deviceorientation', onDeviceOrientation, true);
      window.removeEventListener('keydown', onKeyDown);
      const game = (window as any).__sowGoodPhaserGame;
      const scene = game?.scene?.getScene?.('GardenscapesWorldScene');
      scene?.cameras?.main?.setFollowOffset?.(0, 0);
    };
  }, [isVrActive, fireGazeTrigger, handleExitVR]);

  // Block raw pointer/touch events on the VR overlay from leaking to Phaser's window listeners,
  // and map Cardboard trigger taps / desktop fallback cursor cleanly.
  useEffect(() => {
    if (!isVrActive || !overlayRef.current) return;
    const el = overlayRef.current;

    let touchStartX = 0;
    let touchStartY = 0;
    let touchMoved = false;

    const isControlBtn = (target: EventTarget | null) =>
      target instanceof Element && Boolean(target.closest('[data-vr-hw-btn]'));

    const maybeRequestGyroPermission = () => {
      if (gazeRef.current.hasGyro || gazeRef.current.requestedPermOnTap) return;
      gazeRef.current.requestedPermOnTap = true;
      try {
        const DOE = (window as any).DeviceOrientationEvent;
        if (typeof DOE?.requestPermission === 'function') {
          DOE.requestPermission().catch(() => {});
        }
      } catch {}
    };

    const updateFallbackPointer = (clientX: number, clientY: number) => {
      if (gazeRef.current.hasGyro) return;
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      // Map pointer relative to whichever eye half the cursor is inside
      const halfW = w / 2;
      const localX = clientX < halfW ? clientX / halfW : (clientX - halfW) / halfW;
      const localY = clientY / h;
      gazeRef.current.targetU = Math.max(0.03, Math.min(0.97, localX));
      gazeRef.current.targetV = Math.max(0.04, Math.min(0.96, localY));
      gazeRef.current.yawDeg = (gazeRef.current.targetU - 0.5) * 2 * MAX_YAW_DEG * 0.5;
      gazeRef.current.pitchDeg = (0.5 - gazeRef.current.targetV) * 2 * MAX_PITCH_DEG * 0.5;
    };

    const onTouchStart = (e: TouchEvent) => {
      maybeRequestGyroPermission();
      if (isControlBtn(e.target)) return;
      e.stopPropagation();
      e.preventDefault();
      const t = e.touches[0];
      if (t) {
        touchStartX = t.clientX;
        touchStartY = t.clientY;
        touchMoved = false;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (isControlBtn(e.target)) return;
      e.stopPropagation();
      e.preventDefault();
      const t = e.touches[0];
      if (!t) return;
      if (Math.hypot(t.clientX - touchStartX, t.clientY - touchStartY) > 10) {
        touchMoved = true;
        updateFallbackPointer(t.clientX, t.clientY);
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (isControlBtn(e.target)) return;
      e.stopPropagation();
      e.preventDefault();
      if (!touchMoved || gazeRef.current.hasGyro) {
        fireGazeTrigger();
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      e.stopPropagation();
      updateFallbackPointer(e.clientX, e.clientY);
    };

    const onMouseDown = (e: MouseEvent) => {
      maybeRequestGyroPermission();
      if (isControlBtn(e.target)) return;
      e.stopPropagation();
      e.preventDefault();
      updateFallbackPointer(e.clientX, e.clientY);
      gazeRef.current.u = gazeRef.current.targetU;
      gazeRef.current.v = gazeRef.current.targetV;
      fireGazeTrigger();
    };

    const stopOnly = (e: Event) => {
      if (isControlBtn(e.target)) return;
      e.stopPropagation();
      e.preventDefault();
    };

    el.addEventListener('touchstart', onTouchStart, { passive: false });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd, { passive: false });
    el.addEventListener('mousemove', onMouseMove, { passive: false });
    el.addEventListener('mousedown', onMouseDown, { passive: false });
    el.addEventListener('mouseup', stopOnly, { passive: false });

    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('mousemove', onMouseMove);
      el.removeEventListener('mousedown', onMouseDown);
      el.removeEventListener('mouseup', stopOnly);
    };
  }, [isVrActive, fireGazeTrigger]);

  // Mirror open React modals into both Left & Right eye floating 3D screens when a popup is open
  useEffect(() => {
    if (!isVrActive || !isAnyPopupOpen) {
      if (leftModalMirrorRef.current) leftModalMirrorRef.current.innerHTML = '';
      if (rightModalMirrorRef.current) rightModalMirrorRef.current.innerHTML = '';
      return;
    }

    const mainEl = document.querySelector('[data-vr-main]') as HTMLElement | null;
    if (!mainEl) return;

    let syncScheduled = false;

    const getActiveModalRoots = (): HTMLElement[] => {
      const roots: HTMLElement[] = [];
      const modalsContainer = mainEl.querySelector('[data-vr-modals]');
      if (modalsContainer) {
        Array.from(modalsContainer.children).forEach((child) => {
          if (child instanceof HTMLElement) roots.push(child);
        });
      }
      // Also include Settings / Test Harvest / Ad modals rendered as .fixed inside <main>
      Array.from(mainEl.querySelectorAll('.fixed.inset-0')).forEach((el) => {
        if (
          el instanceof HTMLElement &&
          !roots.some((r) => r === el || r.contains(el))
        ) {
          roots.push(el);
        }
      });
      return roots;
    };

    const syncModalDom = () => {
      syncScheduled = false;
      const leftContainer = leftModalMirrorRef.current;
      const rightContainer = rightModalMirrorRef.current;
      if (!leftContainer || !rightContainer) return;

      const roots = getActiveModalRoots();
      const mainW = window.innerWidth || 800;
      const mainH = window.innerHeight || 500;
      const lensEl = leftLensRef.current;
      const eyeW = lensEl ? lensEl.clientWidth : (mainW / 2) * 0.96;
      const eyeH = lensEl ? lensEl.clientHeight : mainH * 0.94;

      // Compute tight union bounding box of active modal card(s) so speech bubbles & dialogs center cleanly in each lens
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;

      roots.forEach((root) => {
        const cards = root.children.length > 0 ? Array.from(root.children) : [root];
        cards.forEach((c) => {
          const r = c.getBoundingClientRect();
          if (r.width > 24 && r.height > 24) {
            minX = Math.min(minX, r.left);
            minY = Math.min(minY, r.top);
            maxX = Math.max(maxX, r.right);
            maxY = Math.max(maxY, r.bottom);
          }
        });
      });

      let focusX = mainW / 2;
      let focusY = mainH / 2;
      let boxW = mainW * 0.85;
      let boxH = mainH * 0.85;

      if (minX < maxX && minY < maxY) {
        focusX = (minX + maxX) / 2;
        focusY = (minY + maxY) / 2;
        boxW = Math.max(260, maxX - minX + 28);
        boxH = Math.max(180, maxY - minY + 28);
      }

      const scale = Math.min(0.88, (eyeW * 0.82) / boxW, (eyeH * 0.8) / boxH);
      modalFrameRef.current = { focusX, focusY, scale, mainW, mainH };

      const applyWrapperStyle = (el: HTMLDivElement, disparityPx: number) => {
        el.style.width = `${mainW}px`;
        el.style.height = `${mainH}px`;
        el.style.left = `${eyeW / 2 + disparityPx - focusX * scale}px`;
        el.style.top = `${eyeH / 2 - focusY * scale}px`;
        el.style.transformOrigin = '0 0';
        el.style.transform = `scale(${scale})`;
      };

      applyWrapperStyle(leftContainer, 4);
      applyWrapperStyle(rightContainer, -4);

      leftContainer.innerHTML = '';
      rightContainer.innerHTML = '';

      roots.forEach((root) => {
        const cloneL = root.cloneNode(true) as HTMLElement;
        const cloneR = root.cloneNode(true) as HTMLElement;
        leftContainer.appendChild(cloneL);
        rightContainer.appendChild(cloneR);
      });

      // Sync form inputs & scroll offsets
      const syncLiveState = (dstRoot: HTMLElement) => {
        const srcInputs = roots.flatMap((r) =>
          Array.from(r.querySelectorAll('input, textarea, select'))
        );
        const dstInputs = Array.from(dstRoot.querySelectorAll('input, textarea, select'));
        srcInputs.forEach((src, i) => {
          const dst = dstInputs[i];
          if (!dst) return;
          if (src instanceof HTMLInputElement && dst instanceof HTMLInputElement) {
            dst.value = src.value;
            dst.checked = src.checked;
          } else if (src instanceof HTMLTextAreaElement && dst instanceof HTMLTextAreaElement) {
            dst.value = src.value;
          } else if (src instanceof HTMLSelectElement && dst instanceof HTMLSelectElement) {
            dst.selectedIndex = src.selectedIndex;
          }
        });
      };

      syncLiveState(leftContainer);
      syncLiveState(rightContainer);
    };

    const scheduleSync = () => {
      if (!syncScheduled) {
        syncScheduled = true;
        requestAnimationFrame(syncModalDom);
      }
    };

    syncModalDom();

    const observer = new MutationObserver(scheduleSync);
    observer.observe(mainEl, {
      childList: true,
      subtree: true,
      attributes: true,
      characterData: true,
    });
    window.addEventListener('resize', scheduleSync);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', scheduleSync);
    };
  }, [isVrActive, isAnyPopupOpen]);

  // 60fps Stereo World Render, Mini-Game Canvas Sync, Hover Glow Forwarding & Gaze Dwell Loop
  useEffect(() => {
    if (!isVrActive) return;

    let rafId = 0;
    let boundGame: any = null;
    let lastHoverDispatchAt = 0;

    const copyPhaserWorldToEyes = () => {
      const game = (window as any).__sowGoodPhaserGame;
      const phaserCanvas: HTMLCanvasElement | null =
        game?.canvas || document.querySelector('[data-vr-main] canvas');
      const leftCanvas = leftCanvasRef.current;
      const rightCanvas = rightCanvasRef.current;
      if (!phaserCanvas || !leftCanvas || !rightCanvas) return;

      const srcW = phaserCanvas.width;
      const srcH = phaserCanvas.height;
      if (!srcW || !srcH) return;

      // Crop a distortion-free 1:1 aspect-ratio window centered on Phaser's camera so sprites never stretch
      const eyeW = Math.max(1, window.innerWidth / 2);
      const eyeH = Math.max(1, window.innerHeight);
      const targetAspect = Math.min(1.42, Math.max(1.05, (eyeW * 0.9) / (eyeH * 0.78)));
      const cropH = srcH;
      const cropW = Math.min(srcW, Math.round(cropH * targetAspect));
      const cropX = Math.round((srcW - cropW) / 2);

      cropMetricsRef.current = {
        startFracX: cropX / srcW,
        ratioX: cropW / srcW,
        aspect: cropW / cropH,
      };

      const targetW = Math.min(960, cropW);
      const targetH = Math.round(targetW / (cropW / cropH));

      if (leftCanvas.width !== targetW || leftCanvas.height !== targetH) {
        leftCanvas.width = targetW;
        leftCanvas.height = targetH;
      }
      if (rightCanvas.width !== targetW || rightCanvas.height !== targetH) {
        rightCanvas.width = targetW;
        rightCanvas.height = targetH;
      }

      const ctxL = leftCanvas.getContext('2d');
      const ctxR = rightCanvas.getContext('2d');
      if (ctxL && ctxR) {
        ctxL.drawImage(phaserCanvas, cropX, 0, cropW, cropH, 0, 0, targetW, targetH);
        ctxR.drawImage(phaserCanvas, cropX, 0, cropW, cropH, 0, 0, targetW, targetH);
      }
    };

    const tick = (now: number) => {
      const game = (window as any).__sowGoodPhaserGame;

      // Attach to Phaser's postrender event so WebGL buffer is always captured immediately after draw
      if (game && game !== boundGame && game.events?.on) {
        if (boundGame?.events?.off) {
          boundGame.events.off('postrender', copyPhaserWorldToEyes);
        }
        boundGame = game;
        game.events.on('postrender', copyPhaserWorldToEyes);
      }
      if (!boundGame) {
        copyPhaserWorldToEyes();
      }

      // Smooth gaze interpolation
      const g = gazeRef.current;
      g.u += (g.targetU - g.u) * 0.34;
      g.v += (g.targetV - g.v) * 0.34;

      const scene = game?.scene?.getScene?.('GardenscapesWorldScene') as any;

      // Sync nearby hotspot from Phaser scene for the floating VR interaction plaque
      const currentNearby: Hotspot | null = scene?.nearbyHotspot || null;
      if (currentNearby?.id !== nearbyHotspotRef.current?.id) {
        nearbyHotspotRef.current = currentNearby;
        setNearbyHotspot(currentNearby);
      }

      // Pan Phaser's camera smoothly as user looks around with their head
      if (scene?.cameras?.main) {
        if (!isAnyPopupOpenRef.current) {
          const normX = (g.u - 0.5) * 2;
          const normY = (g.v - 0.5) * 2;
          scene.cameras.main.setFollowOffset(-normX * 115, -normY * 68);
        } else {
          scene.cameras.main.setFollowOffset(0, 0);
        }
      }

      // Update 3D diorama board tilt & size in both eyes
      const lensEl = leftLensRef.current;
      const eyeW = Math.max(1, lensEl ? lensEl.clientWidth : (window.innerWidth / 2) * 0.96);
      const eyeH = Math.max(1, lensEl ? lensEl.clientHeight : window.innerHeight * 0.94);
      const aspect = cropMetricsRef.current.aspect || 1.3;
      let boardW = eyeW * 0.86;
      let boardH = boardW / aspect;
      if (boardH > eyeH * 0.76) {
        boardH = eyeH * 0.76;
        boardW = boardH * aspect;
      }

      const tiltX = (19 + g.pitchDeg * 0.16).toFixed(2);
      const tiltY = (-g.yawDeg * 0.18).toFixed(2);
      const boardTransform = `rotateX(${tiltX}deg) rotateY(${tiltY}deg)`;

      if (leftBoardRef.current) {
        leftBoardRef.current.style.width = `${Math.round(boardW)}px`;
        leftBoardRef.current.style.height = `${Math.round(boardH)}px`;
        leftBoardRef.current.style.transform = boardTransform;
      }
      if (rightBoardRef.current) {
        rightBoardRef.current.style.width = `${Math.round(boardW)}px`;
        rightBoardRef.current.style.height = `${Math.round(boardH)}px`;
        rightBoardRef.current.style.transform = boardTransform;
      }

      // Copy any active mini-game / character picker <canvas> elements into the mirrored modals
      if (isAnyPopupOpenRef.current && leftModalMirrorRef.current && rightModalMirrorRef.current) {
        const mainEl = document.querySelector('[data-vr-main]');
        const modalsEl = mainEl?.querySelector('[data-vr-modals]');
        if (modalsEl) {
          const srcCanvases = Array.from(modalsEl.querySelectorAll('canvas'));
          if (srcCanvases.length > 0) {
            const leftCanvases = Array.from(leftModalMirrorRef.current.querySelectorAll('canvas'));
            const rightCanvases = Array.from(rightModalMirrorRef.current.querySelectorAll('canvas'));
            srcCanvases.forEach((srcC, idx) => {
              if (!srcC.width || !srcC.height) return;
              [leftCanvases[idx], rightCanvases[idx]].forEach((dstC) => {
                if (!dstC) return;
                if (dstC.width !== srcC.width || dstC.height !== srcC.height) {
                  dstC.width = srcC.width;
                  dstC.height = srcC.height;
                }
                dstC.getContext('2d')?.drawImage(srcC, 0, 0);
              });
            });
          }
        }
      }

      // Check hover state & Gaze Dwell target (~30Hz hover dispatch)
      const hudPill = detectHudPillAt(g.u, g.v);
      if (hudPill !== hoveredHudActionRef.current) {
        hoveredHudActionRef.current = hudPill;
        setHoveredHudAction(hudPill);
      }

      let activeDwellKey: string | null = hudPill ? `hud:${hudPill}` : null;
      let isInteractiveHover = Boolean(hudPill);

      const phaserCanvas: HTMLCanvasElement | null = game?.canvas || null;

      if (!hudPill && now - lastHoverDispatchAt > 32) {
        lastHoverDispatchAt = now;
        const coords = getTargetClientCoords(g.u, g.v);
        if (coords) {
          if (isAnyPopupOpenRef.current) {
            const overlayEl = overlayRef.current;
            if (overlayEl) {
              const prevPe = overlayEl.style.pointerEvents;
              overlayEl.style.pointerEvents = 'none';
              const el = document.elementFromPoint(coords.clientX, coords.clientY) as HTMLElement | null;
              overlayEl.style.pointerEvents = prevPe;

              if (el) {
                el.dispatchEvent(
                  new MouseEvent('mousemove', {
                    bubbles: true,
                    clientX: coords.clientX,
                    clientY: coords.clientY,
                    view: window,
                  })
                );
                const clickable = el.closest(
                  'button, a, input, select, textarea, label, [role="button"]'
                ) as HTMLElement | null;
                if (clickable) {
                  isInteractiveHover = true;
                  const r = clickable.getBoundingClientRect();
                  activeDwellKey = `dom:${clickable.tagName}:${Math.round(r.left)}:${Math.round(r.top)}`;
                } else if (el.tagName === 'CANVAS') {
                  isInteractiveHover = true;
                }
              }
            }
          } else if (phaserCanvas) {
            phaserCanvas.dispatchEvent(
              new MouseEvent('mousemove', {
                bubbles: true,
                cancelable: true,
                clientX: coords.clientX,
                clientY: coords.clientY,
                view: window,
              })
            );
          }
        }
      }

      if (!hudPill && !isAnyPopupOpenRef.current && phaserCanvas) {
        if (phaserCanvas.style.cursor === 'pointer') {
          isInteractiveHover = true;
          const qU = Math.round(g.u * 14);
          const qV = Math.round(g.v * 14);
          activeDwellKey = `world:${qU}:${qV}`;
        }
      } else if (!hudPill && isAnyPopupOpenRef.current && dwellStateRef.current.targetKey?.startsWith('dom:')) {
        // Preserve dwell key between 32ms hit-test intervals
        activeDwellKey = dwellStateRef.current.targetKey;
        isInteractiveHover = true;
      }

      // Update Gaze Dwell progress (0..1)
      let dwellProgress = 0;
      const ds = dwellStateRef.current;
      if (activeDwellKey) {
        if (ds.targetKey !== activeDwellKey) {
          ds.targetKey = activeDwellKey;
          ds.startedAt = now;
          if (ds.firedForKey !== activeDwellKey) {
            ds.firedForKey = null;
          }
        } else if (ds.firedForKey !== activeDwellKey) {
          dwellProgress = Math.min(1, (now - ds.startedAt) / DWELL_DURATION_MS);
          if (dwellProgress >= 1) {
            ds.firedForKey = activeDwellKey;
            dwellProgress = 0;
            fireGazeTrigger();
          }
        }
      } else {
        ds.targetKey = null;
        ds.firedForKey = null;
      }

      // Position reticles & dwell progress rings in both eyes
      const showHudPlaneReticle = isAnyPopupOpenRef.current || Boolean(hudPill);
      const worldLeftPct = `${(g.u * 100).toFixed(2)}%`;
      const worldTopPct = `${(g.v * 100).toFixed(2)}%`;
      const hudLeftPx = `${((0.08 + g.u * 0.84) * eyeW).toFixed(1)}px`;
      const hudTopPx = `${((0.08 + g.v * 0.84) * eyeH).toFixed(1)}px`;

      [leftWorldReticleRef.current, rightWorldReticleRef.current].forEach((el) => {
        if (!el) return;
        el.style.display = showHudPlaneReticle ? 'none' : 'flex';
        el.style.left = worldLeftPct;
        el.style.top = worldTopPct;
        el.style.transform = `translate(-50%, -50%) translateZ(10px) scale(${isInteractiveHover ? 1.2 : 1})`;
      });

      [leftHudReticleRef.current, rightHudReticleRef.current].forEach((el, idx) => {
        if (!el) return;
        const disp = idx === 0 ? 5 : -5;
        el.style.display = showHudPlaneReticle ? 'flex' : 'none';
        el.style.left = hudLeftPx;
        el.style.top = hudTopPx;
        el.style.transform = `translate(calc(-50% + ${disp}px), -50%) scale(${isInteractiveHover ? 1.18 : 1})`;
      });

      const circumference = 88;
      const dashOffset = `${(circumference * (1 - dwellProgress)).toFixed(1)}`;
      [
        leftDwellCircleRef.current,
        rightDwellCircleRef.current,
        leftWorldDwellCircleRef.current,
        rightWorldDwellCircleRef.current,
      ].forEach((circle) => {
        if (!circle) return;
        circle.style.strokeDashoffset = dashOffset;
        circle.style.opacity = dwellProgress > 0.04 ? '1' : '0';
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      if (boundGame?.events?.off) {
        boundGame.events.off('postrender', copyPhaserWorldToEyes);
      }
    };
  }, [isVrActive, detectHudPillAt, getTargetClientCoords, fireGazeTrigger]);

  if (!isVrActive) return null;

  const biomeLabel =
    BIOMES_INFO[currentBiome]?.name ||
    (currentBiome === 'town'
      ? 'Honeybrook Town'
      : currentBiome === 'clearing'
      ? 'Bayer Farm'
      : currentBiome);

  const renderEye = (side: 'left' | 'right') => {
    const isLeft = side === 'left';
    const ipdPx = isLeft ? -24 : 24;
    const uiStereoPx = isLeft ? 4 : -4;

    return (
      <div
        key={side}
        className="relative w-1/2 h-full overflow-hidden bg-black flex items-center justify-center"
      >
        {/* Cardboard Lens Barrel Aperture */}
        <div
          ref={isLeft ? leftLensRef : undefined}
          className="relative w-[96%] h-[94%] rounded-[24%] overflow-hidden bg-[#0c0a09] flex items-center justify-center shadow-[inset_0_0_36px_18px_#000000]"
          style={{
            perspective: '620px',
            perspectiveOrigin: `calc(50% + ${ipdPx}px) 50%`,
          }}
        >
          {/* 3D Tilted Stereoscopic Phaser World Board */}
          <div
            ref={isLeft ? leftBoardRef : rightBoardRef}
            className="relative rounded-lg border-2 border-[#3e1a06] shadow-[0_18px_40px_rgba(0,0,0,0.85)] bg-[#1b4332]"
            style={{
              transformStyle: 'preserve-3d',
              opacity: isAnyPopupOpen ? 0.35 : 1,
            }}
          >
            <canvas
              ref={isLeft ? leftCanvasRef : rightCanvasRef}
              className="w-full h-full block rounded-[6px]"
            />

            {/* 3D Surface-Locked Gaze Reticle (World Exploration) */}
            <div
              ref={isLeft ? leftWorldReticleRef : rightWorldReticleRef}
              className="pointer-events-none absolute w-8 h-8 items-center justify-center"
              style={{ left: '50%', top: '50%' }}
            >
              <svg className="w-8 h-8 -rotate-90 drop-shadow-[0_0_6px_rgba(0,0,0,0.95)]" viewBox="0 0 36 36">
                <circle
                  cx="18"
                  cy="18"
                  r="11"
                  fill="rgba(253, 224, 71, 0.14)"
                  stroke="#fef08a"
                  strokeWidth="2.2"
                />
                <circle cx="18" cy="18" r="2.6" fill="#86efac" />
                <circle
                  ref={isLeft ? leftWorldDwellCircleRef : rightWorldDwellCircleRef}
                  cx="18"
                  cy="18"
                  r="14"
                  fill="none"
                  stroke="#4ade80"
                  strokeWidth="3"
                  strokeDasharray="88"
                  strokeDashoffset="88"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>

          {/* Floating Stereo Mini-HUD at Top of Lens */}
          {!isAnyPopupOpen && (
            <div
              className="pointer-events-none absolute top-[6%] left-1/2 flex items-center gap-1.5 px-2.5 py-1 bg-[#2e1005]/90 border border-[#fde68a]/80 rounded-full text-[#fffbeb] text-[8.5px] font-pixel shadow-lg whitespace-nowrap"
              style={{
                transform: `translate(calc(-50% + ${uiStereoPx}px), 0)`,
              }}
            >
              <span className="text-[#fde68a] font-bold uppercase">{biomeLabel}</span>
              <span className="text-[#fde68a]/50">•</span>
              <span className="text-[#86efac] font-bold">{globalFlourish}%</span>
              <span className="text-[#fde68a]/50">•</span>
              <span className="text-[#fde68a]">${townMoney}</span>
              <span className="text-[#fde68a]/50">•</span>
              <span>{totalCoins}c</span>
              <span
                data-vr-pill={isLeft ? 'bag' : undefined}
                className={`ml-1 px-1.5 py-0.5 rounded border text-[7.5px] font-bold ${
                  hoveredHudAction === 'bag'
                    ? 'bg-[#fde047] text-[#2e1005] border-white scale-105'
                    : 'bg-[#78350f] text-[#fde68a] border-[#fde68a]/60'
                }`}
              >
                BAG
              </span>
              <span
                data-vr-pill={isLeft ? 'settings' : undefined}
                className={`px-1.5 py-0.5 rounded border text-[7.5px] font-bold ${
                  hoveredHudAction === 'settings'
                    ? 'bg-[#fde047] text-[#2e1005] border-white scale-105'
                    : 'bg-[#78350f] text-[#fde68a] border-[#fde68a]/60'
                }`}
              >
                ⚙
              </span>
            </div>
          )}

          {/* Floating Stereo Notification Toast */}
          {notification && (
            <div
              className="pointer-events-none absolute top-[18%] left-1/2 max-w-[78%] px-3 py-1.5 bg-[#2e1005]/95 border-2 border-[#fde68a] text-[#fef08a] text-[8.5px] font-pixel text-center rounded shadow-xl z-20"
              style={{
                transform: `translate(calc(-50% + ${uiStereoPx}px), 0)`,
              }}
            >
              {notification}
            </div>
          )}

          {/* Floating Stereo Proximity Action Plaque */}
          {!isAnyPopupOpen && nearbyHotspot && (
            <div
              data-vr-pill={isLeft ? 'prompt' : undefined}
              className={`pointer-events-none absolute bottom-[8%] left-1/2 px-3.5 py-1.5 rounded-lg border-2 font-pixel text-center shadow-2xl transition-transform ${
                hoveredHudAction === 'prompt'
                  ? 'bg-[#fef08a] border-[#15803d] text-[#2e1005] scale-105'
                  : 'bg-[#fffbeb]/95 border-[#5c2c16] text-[#5c2c16]'
              }`}
              style={{
                transform: `translate(calc(-50% + ${uiStereoPx}px), 0)`,
              }}
            >
              <div className="text-[9px] font-bold text-[#b45309] uppercase leading-tight">
                {nearbyHotspot.name}
              </div>
              <div className="text-[7.5px] font-bold text-[#15803d]">
                LOOK HERE &amp; TAP TO INTERACT
              </div>
            </div>
          )}

          {/* Auto-Framed Stereoscopic Mirrored Modal Layer */}
          <div
            ref={isLeft ? leftModalMirrorRef : rightModalMirrorRef}
            aria-hidden="true"
            className="vr-modal-mirror pointer-events-none absolute z-10"
            style={{ display: isAnyPopupOpen ? 'block' : 'none' }}
          />

          {/* Floating HUD / Modal Plane Gaze Reticle */}
          <div
            ref={isLeft ? leftHudReticleRef : rightHudReticleRef}
            className="pointer-events-none absolute z-30 w-8 h-8 items-center justify-center"
            style={{ display: 'none', left: '50%', top: '50%' }}
          >
            <svg className="w-8 h-8 -rotate-90 drop-shadow-[0_0_6px_rgba(0,0,0,0.95)]" viewBox="0 0 36 36">
              <circle
                cx="18"
                cy="18"
                r="11"
                fill="rgba(74, 222, 128, 0.2)"
                stroke="#fef08a"
                strokeWidth="2.4"
              />
              <circle cx="18" cy="18" r="2.8" fill="#ffffff" />
              <circle
                ref={isLeft ? leftDwellCircleRef : rightDwellCircleRef}
                cx="18"
                cy="18"
                r="14"
                fill="none"
                stroke="#4ade80"
                strokeWidth="3"
                strokeDasharray="88"
                strokeDashoffset="88"
                strokeLinecap="round"
              />
            </svg>
          </div>

          {/* Subtle Inner Lens Vignette Ring */}
          <div
            className="pointer-events-none absolute inset-0 rounded-[24%]"
            style={{
              boxShadow: 'inset 0 0 28px 12px rgba(0, 0, 0, 0.92)',
              border: '1.5px solid rgba(253, 230, 138, 0.14)',
            }}
          />
        </div>
      </div>
    );
  };

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[100] bg-black flex items-center justify-center select-none touch-none overflow-hidden"
    >
      <style>{`
        .vr-modal-mirror, .vr-modal-mirror * {
          pointer-events: none !important;
          animation: none !important;
          transition: none !important;
        }
        .vr-modal-mirror .backdrop-blur-sm {
          backdrop-filter: none !important;
          background-color: transparent !important;
        }
      `}</style>

      {renderEye('left')}

      {/* Google Cardboard Center Alignment Divider Line */}
      <div className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-[3px] bg-black z-40 flex flex-col items-center justify-between py-2">
        <div className="w-[1.5px] h-full bg-white/35" />
      </div>

      {renderEye('right')}

      {/* Top-Center Hardware Controls (Accessible on Cardboard Center Nose Seam) */}
      <div className="absolute top-1.5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1.5">
        <button
          type="button"
          data-vr-hw-btn="true"
          onClick={handleRecenter}
          className="px-2 py-1 rounded-full bg-stone-900/90 hover:bg-stone-800 text-[#fde68a] border border-[#fde68a]/50 text-[8.5px] font-pixel shadow-md active:scale-95"
          title="Recenter Head Tracking"
        >
          ⟳ CENTER
        </button>
        <button
          type="button"
          data-vr-hw-btn="true"
          onClick={handleExitVR}
          className="px-2.5 py-1 rounded-full bg-[#991b1b]/95 hover:bg-[#b91c1c] text-white border border-[#fca5a5]/70 text-[8.5px] font-pixel font-bold shadow-md active:scale-95"
          title="Exit Google Cardboard VR Mode"
        >
          ✕ EXIT VR
        </button>
      </div>

      {/* Portrait Hint Banner on Phones Before Rotating Sideways */}
      {isPortrait && (
        <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 z-50 px-3 py-1.5 rounded-full bg-stone-900/95 border border-[#fde68a] text-[#fde68a] text-[9px] font-pixel text-center shadow-lg">
          ↻ Rotate phone to landscape &amp; place in Google Cardboard
        </div>
      )}
    </div>
  );
}
