/** Picture helpers that work on plain RGBA bytes, so they can be tested without a browser. */

/** Longest side becomes `longest`; both sides are multiples of 8 because the model halves the picture three times. */
export function fitSize(width: number, height: number, longest: number): { width: number; height: number } {
  const k = longest / Math.max(width, height);
  const snap = (v: number) => Math.max(64, Math.round((v * k) / 8) * 8);
  return { width: snap(width), height: snap(height) };
}

/** RGBA bytes to the model's [r..., g..., b...] numbers between 0 and 1. */
export function toPlanes(rgba: Uint8ClampedArray): Float32Array {
  const n = rgba.length / 4;
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    out[i] = rgba[i * 4]! / 255;
    out[n + i] = rgba[i * 4 + 1]! / 255;
    out[2 * n + i] = rgba[i * 4 + 2]! / 255;
  }
  return out;
}

export function fromPlanes(planes: Float32Array): Uint8ClampedArray<ArrayBuffer> {
  const n = planes.length / 3;
  const out = new Uint8ClampedArray(n * 4);
  for (let i = 0; i < n; i++) {
    out[i * 4] = planes[i]! * 255;
    out[i * 4 + 1] = planes[n + i]! * 255;
    out[i * 4 + 2] = planes[2 * n + i]! * 255;
    out[i * 4 + 3] = 255;
  }
  return out;
}

/** Light and dark from the painting, colour from the photo. */
export function keepColours(painted: Uint8ClampedArray, photo: Uint8ClampedArray): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(painted.length);
  for (let i = 0; i < painted.length; i += 4) {
    const y = 0.299 * painted[i]! + 0.587 * painted[i + 1]! + 0.114 * painted[i + 2]!;
    const y0 = 0.299 * photo[i]! + 0.587 * photo[i + 1]! + 0.114 * photo[i + 2]!;
    for (let k = 0; k < 3; k++) out[i + k] = photo[i + k]! + y - y0;
    out[i + 3] = 255;
  }
  return out;
}
