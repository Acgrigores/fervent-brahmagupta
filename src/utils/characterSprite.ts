import type { CharacterConfig, HairLength } from '@/types/game';

export const LAYER_WIDTH = 194;
export const LAYER_HEIGHT = 298;

// Base skin RGB measured from face.png
const BASE_SKIN_R = 236;
const BASE_SKIN_G = 192;
const BASE_SKIN_B = 162;

// Base hair RGB & luminance measured from hair_*.png
const BASE_HAIR_R = 82;
const BASE_HAIR_G = 40;
const BASE_HAIR_B = 23;
const BASE_HAIR_LUM = 0.299 * BASE_HAIR_R + 0.587 * BASE_HAIR_G + 0.114 * BASE_HAIR_B;

// Base hat & overalls luminance measured from clothes.png
const BASE_HAT_LUM = 0.299 * 177 + 0.587 * 129 + 0.114 * 35;
const BASE_OVERALLS_LUM = 0.299 * 65 + 0.587 * 81 + 0.114 * 117;

export const SKIN_TONES: ReadonlyArray<string> = [
  '#FBE5D6',
  '#ECC0A3',
  '#DFAA84',
  '#C68B59',
  '#A56943',
  '#7D4A2D',
  '#52301E',
];

export const HAIR_COLORS: ReadonlyArray<string> = [
  '#1E1A18', // Black
  '#522817', // Default dark brown
  '#7C4728', // Chestnut
  '#B55228', // Auburn / Ginger
  '#E0B463', // Blonde
  '#D8D4CE', // Silver / Platinum
  '#D97A9E', // Rose Pink
  '#4F86C6', // Ocean Blue
];

export const HAIR_OPTIONS: ReadonlyArray<{ id: HairLength; label: string; src: string }> = [
  { id: 'short', label: 'Short', src: '/assets/character/hair_short.png' },
  { id: 'medium', label: 'Medium', src: '/assets/character/hair_medium.png' },
  { id: 'long', label: 'Long', src: '/assets/character/hair_long.png' },
];

export const HAT_COLORS: ReadonlyArray<string> = [
  '#D6BA8A', // Warm Wheat Raffia
  '#6E8B5E', // Sage Moss Green
  '#B85D43', // Terracotta Rust
  '#5B7C99', // Dusty Chambray Blue
  '#8C583A', // Chestnut Felt
  '#8E6C88', // Heather Plum
  '#C98A3B', // Honey Ochre
  '#5A534A', // Espresso Wool
  '#B18123', // Classic Golden Straw
];

export const OVERALLS_COLORS: ReadonlyArray<string> = [
  '#3B6E5C', // Forest Pine Green
  '#8C4A3E', // Barn Red / Brick
  '#7A5C43', // Walnut Canvas Brown
  '#5C5378', // Twilight Slate Plum
  '#2F6678', // Deep Teal
  '#9E7438', // Harvest Mustard Ochre
  '#4A5559', // Charcoal Iron
  '#6B7D47', // Meadow Olive
  '#415175', // Classic Indigo Denim
];

export const DEFAULT_CHARACTER_CONFIG: CharacterConfig = {
  skinColor: '#ECC0A3',
  hairLength: 'long',
  hairColor: '#522817',
};

export function getCharacterConfigKey(config: CharacterConfig): string {
  const hat = (config.hatColor ?? 'default').toLowerCase();
  const overalls = (config.overallsColor ?? 'default').toLowerCase();
  return `${config.skinColor.toLowerCase()}_${config.hairLength}_${config.hairColor.toLowerCase()}_${hat}_${overalls}`;
}

/**
 * Generates a random character configuration using the same options as the
 * main character (skin color, hair color, and hair length) plus randomized
 * hat and overalls colors, avoiding duplicate outfits when possible.
 */
export function createRandomCharacterConfig(
  excludeConfigs: ReadonlyArray<CharacterConfig> = []
): CharacterConfig {
  const excludedKeys = new Set(excludeConfigs.map(getCharacterConfigKey));
  const usedOutfits = new Set(
    excludeConfigs.map(
      (c) =>
        `${(c.hatColor ?? '#b18123').toLowerCase()}_${(c.overallsColor ?? '#415175').toLowerCase()}`
    )
  );
  // Also reserve the main character's default straw-hat + indigo-overalls pairing
  usedOutfits.add('#b18123_#415175');

  for (let attempt = 0; attempt < 36; attempt++) {
    const hatColor = HAT_COLORS[Math.floor(Math.random() * HAT_COLORS.length)];
    const overallsColor = OVERALLS_COLORS[Math.floor(Math.random() * OVERALLS_COLORS.length)];
    const outfitKey = `${hatColor.toLowerCase()}_${overallsColor.toLowerCase()}`;

    const candidate: CharacterConfig = {
      skinColor: SKIN_TONES[Math.floor(Math.random() * SKIN_TONES.length)],
      hairColor: HAIR_COLORS[Math.floor(Math.random() * HAIR_COLORS.length)],
      hairLength: HAIR_OPTIONS[Math.floor(Math.random() * HAIR_OPTIONS.length)].id,
      hatColor,
      overallsColor,
    };

    if (
      !excludedKeys.has(getCharacterConfigKey(candidate)) &&
      (attempt >= 20 || !usedOutfits.has(outfitKey))
    ) {
      return candidate;
    }
  }

  return {
    skinColor: SKIN_TONES[Math.floor(Math.random() * SKIN_TONES.length)],
    hairColor: HAIR_COLORS[Math.floor(Math.random() * HAIR_COLORS.length)],
    hairLength: HAIR_OPTIONS[Math.floor(Math.random() * HAIR_OPTIONS.length)].id,
    hatColor: HAT_COLORS[Math.floor(Math.random() * HAT_COLORS.length)],
    overallsColor: OVERALLS_COLORS[Math.floor(Math.random() * OVERALLS_COLORS.length)],
  };
}

const imageCache = new Map<string, Promise<HTMLImageElement>>();

function loadLayerImage(src: string): Promise<HTMLImageElement> {
  const existing = imageCache.get(src);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => {
      imageCache.delete(src);
      reject(err);
    };
    img.src = src;
  });

  imageCache.set(src, promise);
  return promise;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

/**
 * Recolors the face layer to the selected skin color.
 */
function createTintedFaceCanvas(faceImg: HTMLImageElement, skinColor: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = LAYER_WIDTH;
  canvas.height = LAYER_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.drawImage(faceImg, 0, 0, LAYER_WIDTH, LAYER_HEIGHT);
  const imgData = ctx.getImageData(0, 0, LAYER_WIDTH, LAYER_HEIGHT);
  const data = imgData.data;
  const [tr, tg, tb] = hexToRgb(skinColor);

  const scaleR = tr / BASE_SKIN_R;
  const scaleG = tg / BASE_SKIN_G;
  const scaleB = tb / BASE_SKIN_B;

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue;
    data[i] = clampByte(data[i] * scaleR);
    data[i + 1] = clampByte(data[i + 1] * scaleG);
    data[i + 2] = clampByte(data[i + 2] * scaleB);
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

/**
 * Recolors the hair layer to the selected hair color while preserving strand highlights.
 */
function createTintedHairCanvas(hairImg: HTMLImageElement, hairColor: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = LAYER_WIDTH;
  canvas.height = LAYER_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.drawImage(hairImg, 0, 0, LAYER_WIDTH, LAYER_HEIGHT);
  const imgData = ctx.getImageData(0, 0, LAYER_WIDTH, LAYER_HEIGHT);
  const data = imgData.data;
  const [tr, tg, tb] = hexToRgb(hairColor);

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue;
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    const ratio = Math.min(1.65, Math.max(0.55, lum / BASE_HAIR_LUM));
    data[i] = clampByte(tr * ratio);
    data[i + 1] = clampByte(tg * ratio);
    data[i + 2] = clampByte(tb * ratio);
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

/**
 * Recolors the hat and/or overalls on the clothes layer while preserving the
 * hatband shading, daisy flower, shirt, brass strap buttons, pocket stitching, and shoes.
 */
function createTintedClothesCanvas(
  clothesImg: HTMLImageElement,
  hatColor?: string,
  overallsColor?: string
): HTMLCanvasElement | HTMLImageElement {
  if (!hatColor && !overallsColor) {
    return clothesImg;
  }

  const canvas = document.createElement('canvas');
  canvas.width = LAYER_WIDTH;
  canvas.height = LAYER_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return clothesImg;

  ctx.drawImage(clothesImg, 0, 0, LAYER_WIDTH, LAYER_HEIGHT);
  const imgData = ctx.getImageData(0, 0, LAYER_WIDTH, LAYER_HEIGHT);
  const data = imgData.data;

  const hatRgb = hatColor ? hexToRgb(hatColor) : null;
  const overallsRgb = overallsColor ? hexToRgb(overallsColor) : null;

  for (let y = 0; y < LAYER_HEIGHT; y++) {
    for (let x = 0; x < LAYER_WIDTH; x++) {
      const i = (y * LAYER_WIDTH + x) * 4;
      if (data[i + 3] === 0) continue;

      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      if (y < 120) {
        if (!hatRgb) continue;
        // Preserve the yellow daisy flower under the right side of the brim
        if (x >= 127 && x <= 146 && y >= 74 && y <= 88) continue;
        if (y <= 85 && (r > 25 || g > 35)) {
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const ratio = Math.min(1.45, Math.max(0.32, lum / BASE_HAT_LUM));
          data[i] = clampByte(hatRgb[0] * ratio);
          data[i + 1] = clampByte(hatRgb[1] * ratio);
          data[i + 2] = clampByte(hatRgb[2] * ratio);
        }
      } else if (overallsRgb) {
        // Preserve brass strap buttons and brown boots
        if (r > b + 15 && g < r) continue;
        if (y < 175 && r > 120 && g > 115 && b < 115 && r >= b) continue;

        if (b > r + 12 && g >= r - 6) {
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const ratio = Math.min(1.45, Math.max(0.45, lum / BASE_OVERALLS_LUM));
          data[i] = clampByte(overallsRgb[0] * ratio);
          data[i + 1] = clampByte(overallsRgb[1] * ratio);
          data[i + 2] = clampByte(overallsRgb[2] * ratio);
        } else if (b > g && y < 205 && !(r > g + 35 && b > g + 35 && r > 215)) {
          // Smooth anti-aliased seam blend between overalls straps and shirt
          const wt = Math.max(0, Math.min(1, (250 - r) / (250 - 65)));
          data[i] = clampByte(wt * overallsRgb[0] + (1 - wt) * r);
          data[i + 1] = clampByte(wt * overallsRgb[1] + (1 - wt) * g);
          data[i + 2] = clampByte(wt * overallsRgb[2] + (1 - wt) * b);
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

const FEATURES_EYE_CUTOFF_Y = 110;

/**
 * Stacks the 4 character layers in exact order:
 * 1. Face (recolored with skinColor)
 * 2. Features (eyes + blush + nose + mouth + shoes, unchanged; eyes omitted when eyesOpen=false)
 * 3. Hair (short / medium / long, recolored with hairColor)
 * 4. Clothes & accessory (hat, flower, shirt, overalls)
 *
 * When `cropToBounds` is true (default), trims empty transparent padding so
 * the character's shoes sit directly at the bottom edge (origin 0.5, 1.0).
 */
export async function composeCharacterDataUrl(
  config: CharacterConfig,
  options: { cropToBounds?: boolean; eyesOpen?: boolean } = {}
): Promise<string> {
  const { cropToBounds = true, eyesOpen = true } = options;
  const hairSrc =
    HAIR_OPTIONS.find((h) => h.id === config.hairLength)?.src ?? HAIR_OPTIONS[2].src;

  const [faceImg, featuresImg, hairImg, clothesImg] = await Promise.all([
    loadLayerImage('/assets/character/face.png'),
    loadLayerImage('/assets/character/features.png'),
    loadLayerImage(hairSrc),
    loadLayerImage('/assets/character/clothes.png'),
  ]);

  const canvas = document.createElement('canvas');
  canvas.width = LAYER_WIDTH;
  canvas.height = LAYER_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const tintedFace = createTintedFaceCanvas(faceImg, config.skinColor);
  const tintedHair = createTintedHairCanvas(hairImg, config.hairColor);
  const tintedClothes = createTintedClothesCanvas(
    clothesImg,
    config.hatColor,
    config.overallsColor
  );

  // Stack in exact order without moving any layer
  ctx.drawImage(tintedFace, 0, 0);
  if (eyesOpen) {
    ctx.drawImage(featuresImg, 0, 0, LAYER_WIDTH, LAYER_HEIGHT);
  } else {
    ctx.drawImage(
      featuresImg,
      0,
      FEATURES_EYE_CUTOFF_Y,
      LAYER_WIDTH,
      LAYER_HEIGHT - FEATURES_EYE_CUTOFF_Y,
      0,
      FEATURES_EYE_CUTOFF_Y,
      LAYER_WIDTH,
      LAYER_HEIGHT - FEATURES_EYE_CUTOFF_Y
    );
  }
  ctx.drawImage(tintedHair, 0, 0);
  ctx.drawImage(tintedClothes, 0, 0, LAYER_WIDTH, LAYER_HEIGHT);

  if (!cropToBounds) {
    return canvas.toDataURL('image/png');
  }

  // Trim outer transparent padding so feet touch the bottom edge
  const { data } = ctx.getImageData(0, 0, LAYER_WIDTH, LAYER_HEIGHT);
  let minX = LAYER_WIDTH;
  let minY = LAYER_HEIGHT;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < LAYER_HEIGHT; y++) {
    for (let x = 0; x < LAYER_WIDTH; x++) {
      const alpha = data[(y * LAYER_WIDTH + x) * 4 + 3];
      if (alpha > 8) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return canvas.toDataURL('image/png');
  }

  const padX = 2;
  const padTop = 2;
  const cropX = Math.max(0, minX - padX);
  const cropY = Math.max(0, minY - padTop);
  const cropW = Math.min(LAYER_WIDTH - cropX, maxX - minX + 1 + padX * 2);
  const cropH = Math.min(LAYER_HEIGHT - cropY, maxY - cropY + 1);

  const trimmed = document.createElement('canvas');
  trimmed.width = cropW;
  trimmed.height = cropH;
  const tCtx = trimmed.getContext('2d');
  if (!tCtx) return canvas.toDataURL('image/png');

  tCtx.drawImage(canvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
  return trimmed.toDataURL('image/png');
}
