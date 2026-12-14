import { getCorsCandidateUrls } from '../services/animeAggregator';

/**
 * Color-Vibe presets shown in the editorial top search bar.
 */
export const COLOR_VIBE_SWATCHES = [
  { id: 'twilight-indigo', name: 'Twilight Indigo', jp: '藍昏', hex: '#1E3A5F' },
  { id: 'sakura-dusk', name: 'Sakura Dusk', jp: '桜暮', hex: '#E899A8' },
  { id: 'cyber-crimson', name: 'Cyber Crimson', jp: '紅電', hex: '#C83E3B' },
  { id: 'emerald-forest', name: 'Emerald Forest', jp: '翠森', hex: '#2D5A4C' },
  { id: 'golden-hour', name: 'Golden Hour', jp: '琥珀', hex: '#D98A3C' },
  { id: 'monochrome-ink', name: 'Monochrome Ink', jp: '墨黒', hex: '#1C1C1E' },
];

export function hexToRgb(hex) {
  if (!hex || typeof hex !== 'string') return { r: 0, g: 0, b: 0 };
  const cleaned = hex.replace('#', '').trim();
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 0, g: 0, b: 0 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex(r, g, b) {
  const toHex = (v) =>
    Math.max(0, Math.min(255, Math.round(v)))
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

/**
 * Perceptually weighted RGB distance ("redmean" metric).
 */
export function colorDistance(hexA, hexB) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const rMean = (a.r + b.r) / 2;
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return Math.sqrt(
    (2 + rMean / 256) * dr * dr +
      4 * dg * dg +
      (2 + (255 - rMean) / 256) * db * db
  );
}

/**
 * Returns true if any color in an asset's palette matches the target color vibe.
 */
export function matchesColorVibe(asset, targetHex, threshold = 95) {
  if (!targetHex) return true;
  if (!asset) return false;
  const palette = asset.palette || [];
  if (palette.length === 0) return false;

  const tRgb = hexToRgb(targetHex);
  const targetChroma =
    Math.max(tRgb.r, tRgb.g, tRgb.b) - Math.min(tRgb.r, tRgb.g, tRgb.b);

  if (targetChroma < 14) {
    const neutralCount = palette.filter((hex) => {
      const c = hexToRgb(hex);
      return Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b) < 24;
    }).length;
    return neutralCount >= 2;
  }

  const minDist = palette.reduce((best, swatch) => {
    const d = colorDistance(swatch, targetHex);
    return d < best ? d : best;
  }, Infinity);
  return minDist <= threshold;
}

export function paletteSimilarityScore(paletteA = [], paletteB = []) {
  if (!paletteA.length || !paletteB.length) return Infinity;
  let total = 0;
  for (const hexA of paletteA) {
    let best = Infinity;
    for (const hexB of paletteB) {
      const d = colorDistance(hexA, hexB);
      if (d < best) best = d;
    }
    total += best;
  }
  return total / paletteA.length;
}

/**
 * Extracts 4 distinct dominant hex colors from a loaded HTMLImageElement.
 */
export function extractDominantColors(source) {
  try {
    const canvas = document.createElement('canvas');
    const size = 48;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(source, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);

    const buckets = new Map();
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a < 128) continue;
      const qr = Math.round(data[i] / 28) * 28;
      const qg = Math.round(data[i + 1] / 28) * 28;
      const qb = Math.round(data[i + 2] / 28) * 28;
      const key = `${qr},${qg},${qb}`;
      const existing = buckets.get(key) || { r: 0, g: 0, b: 0, count: 0 };
      existing.r += data[i];
      existing.g += data[i + 1];
      existing.b += data[i + 2];
      existing.count += 1;
      buckets.set(key, existing);
    }

    const sorted = Array.from(buckets.values())
      .map((b) => ({
        hex: rgbToHex(b.r / b.count, b.g / b.count, b.b / b.count),
        count: b.count,
      }))
      .sort((a, b) => b.count - a.count);

    const chosen = [];
    for (const item of sorted) {
      if (chosen.every((c) => colorDistance(c, item.hex) > 64)) {
        chosen.push(item.hex);
      }
      if (chosen.length === 4) break;
    }

    const fallback = ['#1E3A5F', '#D4AF37', '#F4F1EA', '#16181D'];
    while (chosen.length < 4) {
      chosen.push(fallback[chosen.length]);
    }
    return chosen;
  } catch {
    return [];
  }
}

/**
 * Loads a remote image URL (falling back through CORS proxy candidates if needed)
 * and extracts its 4 dominant hex colors.
 */
export async function extractColorsFromImageUrl(imageUrl) {
  if (!imageUrl) return [];
  const candidates = imageUrl.startsWith('data:') || imageUrl.startsWith('blob:')
    ? [imageUrl]
    : getCorsCandidateUrls(imageUrl, true);

  for (const url of candidates) {
    try {
      const colors = await new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        const timer = setTimeout(() => resolve([]), 5000);
        img.onload = () => {
          clearTimeout(timer);
          resolve(extractDominantColors(img));
        };
        img.onerror = () => {
          clearTimeout(timer);
          resolve([]);
        };
        img.src = url;
      });
      if (colors.length > 0) return colors;
    } catch {
      // Try next candidate
    }
  }
  return [];
}
