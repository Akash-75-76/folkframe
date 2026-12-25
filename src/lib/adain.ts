/**
 * AdaIN (Huang & Belongie, 2017): give the photo's features the average and spread of the style's features.
 * Features are laid out as [channel][row * column], flattened into one Float32Array.
 */
export const CHANNELS = 512;

export interface Stats {
  mean: Float32Array;
  std: Float32Array;
}

export function statsOf(features: Float32Array, channels = CHANNELS): Stats {
  const n = features.length / channels;
  const mean = new Float32Array(channels);
  const std = new Float32Array(channels);
  for (let c = 0; c < channels; c++) {
    let sum = 0;
    for (let i = c * n; i < (c + 1) * n; i++) sum += features[i]!;
    const m = sum / n;
    let sq = 0;
    for (let i = c * n; i < (c + 1) * n; i++) sq += (features[i]! - m) ** 2;
    mean[c] = m;
    std[c] = Math.sqrt(sq / Math.max(1, n - 1) + 1e-5);
  }
  return { mean, std };
}

/** share = 0 gives only a, share = 1 gives only b. */
export function mixStats(a: Stats, b: Stats, share: number): Stats {
  const blend = (x: Float32Array, y: Float32Array) => x.map((v, i) => v * (1 - share) + y[i]! * share);
  return { mean: blend(a.mean, b.mean), std: blend(a.std, b.std) };
}

/** strength = 0 keeps the photo, strength = 1 is the full style. */
export function applyStyle(features: Float32Array, photo: Stats, style: Stats, strength: number): Float32Array {
  const channels = photo.mean.length;
  const n = features.length / channels;
  const out = new Float32Array(features.length);
  for (let c = 0; c < channels; c++) {
    // out = strength * (((f - pm) / ps) * ss + sm) + (1 - strength) * f, written as f * scale + shift
    const ratio = style.std[c]! / photo.std[c]!;
    const scale = strength * ratio + 1 - strength;
    const shift = strength * (style.mean[c]! - photo.mean[c]! * ratio);
    for (let i = c * n; i < (c + 1) * n; i++) out[i] = features[i]! * scale + shift;
  }
  return out;
}
