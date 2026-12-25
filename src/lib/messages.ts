import type { Stats } from "./adain";

export type Mix = { a: string; b: string | null; share: number; strength: number };

export type ToWorker =
  | { type: "load" }
  | { type: "photo"; planes: Float32Array; width: number; height: number }
  | { type: "style"; key: string; planes: Float32Array; width: number; height: number }
  | { type: "known"; key: string; stats: Stats }
  | { type: "paint"; id: number; mix: Mix };

export type FromWorker =
  | { type: "progress"; loaded: number; total: number }
  | { type: "ready"; device: "gpu" | "cpu" }
  | { type: "photo-ready" }
  | { type: "style-ready"; key: string }
  | { type: "painted"; id: number; planes: Float32Array; ms: number }
  | { type: "error"; message: string };
