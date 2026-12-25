import { describe, expect, it } from "vitest";
import { applyStyle, mixStats, statsOf } from "../src/lib/adain";
import { fitSize, fromPlanes, keepColours, toPlanes } from "../src/lib/image";

const noise = (n: number, seed: number, scale = 1, shift = 0) =>
  Float32Array.from({ length: n }, (_, i) => (Math.sin(i * 12.9898 + seed) * 43758.5453 % 1) * scale + shift);

describe("AdaIN", () => {
  const photo = noise(4 * 100, 1, 2, 3);
  const style = statsOf(noise(4 * 64, 9, 5, -1), 4);
  it("gives the photo the style's average and spread at full strength", () => {
    const got = statsOf(applyStyle(photo, statsOf(photo, 4), style, 1), 4);
    for (let c = 0; c < 4; c++) {
      expect(got.mean[c]).toBeCloseTo(style.mean[c]!, 3);
      expect(got.std[c]).toBeCloseTo(style.std[c]!, 2);
    }
  });
  it("leaves the photo alone at zero strength", () => {
    applyStyle(photo, statsOf(photo, 4), style, 0).forEach((v, i) => expect(v).toBeCloseTo(photo[i]!, 4));
  });
  it("mixes two styles by share", () => {
    const a = { mean: Float32Array.of(0), std: Float32Array.of(2) };
    const b = { mean: Float32Array.of(10), std: Float32Array.of(4) };
    expect(mixStats(a, b, 0.25)).toEqual({ mean: Float32Array.of(2.5), std: Float32Array.of(2.5) });
  });
});

describe("pictures", () => {
  it("fits to a size the model accepts", () => {
    expect(fitSize(4000, 3000, 640)).toEqual({ width: 640, height: 480 });
    const odd = fitSize(1234, 777, 512);
    expect(odd.width % 8 + odd.height % 8).toBe(0);
    expect(fitSize(5000, 100, 640).height).toBe(64);
  });
  it("survives a round trip", () => {
    const px = Uint8ClampedArray.of(0, 128, 255, 255, 10, 20, 30, 255);
    expect([...fromPlanes(toPlanes(px))]).toEqual([...px]);
  });
  it("keeps the photo's colour but the painting's brightness", () => {
    const out = keepColours(Uint8ClampedArray.of(100, 100, 100, 255), Uint8ClampedArray.of(120, 60, 60, 255));
    expect(out[0]! - out[1]!).toBeCloseTo(60, 0);
  });
});
