/// <reference lib="webworker" />
import type { InferenceSession, Tensor } from "onnxruntime-web";
import { applyStyle, CHANNELS, mixStats, statsOf, type Stats } from "./adain";
import type { FromWorker, ToWorker } from "./messages";

type Runtime = typeof import("onnxruntime-web");
let ort: Runtime;
let encoder: InferenceSession;
let decoder: InferenceSession;
let photo: { features: Float32Array; stats: Stats; rows: number; cols: number } | null = null;
const styles = new Map<string, Stats>();

const send = (m: FromWorker, move: Transferable[] = []) => (self as DedicatedWorkerGlobalScope).postMessage(m, move);

/** Download both model files and report one shared progress number. */
async function fetchModels(urls: string[]) {
  const sizes = urls.map(() => 7_100_000);
  const done = urls.map(() => 0);
  return Promise.all(
    urls.map(async (url, i) => {
      const res = await fetch(url);
      if (!res.ok || !res.body) throw new Error("The art model could not be downloaded. Check your internet and reload the page.");
      const parts: Uint8Array[] = [];
      const reader = res.body.getReader();
      for (;;) {
        const { value, done: end } = await reader.read();
        if (end) break;
        parts.push(value);
        done[i]! += value.length;
        send({ type: "progress", loaded: done[0]! + done[1]!, total: Math.max(sizes[0]! + sizes[1]!, done[0]! + done[1]!) });
      }
      const all = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
      let at = 0;
      for (const p of parts) (all.set(p, at), (at += p.length));
      return all;
    }),
  );
}

async function hasGpu() {
  try {
    const gpu = (navigator as unknown as { gpu?: { requestAdapter(): Promise<{ info?: { isFallbackAdapter?: boolean } } | null> } }).gpu;
    const adapter = await gpu?.requestAdapter();
    return Boolean(adapter && !adapter.info?.isFallbackAdapter);
  } catch {
    return false;
  }
}

async function load() {
  const files = fetchModels(["/models/encoder.onnx", "/models/decoder.onnx"]);
  const start = async (gpu: boolean) => {
    ort = (gpu ? await import("onnxruntime-web/webgpu") : await import("onnxruntime-web/wasm")) as unknown as Runtime;
    ort.env.wasm.wasmPaths = `${self.location.origin}/ort/`;
    ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(6, navigator.hardwareConcurrency || 2) : 1;
    const [e, d] = await files;
    const options: InferenceSession.SessionOptions = { executionProviders: [gpu ? "webgpu" : "wasm"] };
    encoder = await ort.InferenceSession.create(e!, options);
    decoder = await ort.InferenceSession.create(d!, options);
    if (gpu) await encode(new Float32Array(3 * 64 * 64), 64, 64); // some GPUs only fail on the first run
  };
  let gpu = await hasGpu();
  try {
    await start(gpu);
  } catch (e) {
    if (!gpu) throw e;
    gpu = false;
    await start(false);
  }
  send({ type: "ready", device: gpu ? "gpu" : "cpu" });
}

async function encode(planes: Float32Array, width: number, height: number) {
  const input = new ort.Tensor("float32", planes, [1, 3, height, width]);
  const { output } = await encoder.run({ input });
  const features = (await (output as Tensor).getData()) as Float32Array;
  return { features, rows: output!.dims[2]!, cols: output!.dims[3]! };
}

async function handle(m: ToWorker) {
  if (m.type === "load") return load();
  if (m.type === "known") return void styles.set(m.key, m.stats);
  if (m.type === "photo") {
    const { features, rows, cols } = await encode(m.planes, m.width, m.height);
    photo = { features, stats: statsOf(features), rows, cols };
    return send({ type: "photo-ready" });
  }
  if (m.type === "style") {
    styles.set(m.key, statsOf((await encode(m.planes, m.width, m.height)).features));
    return send({ type: "style-ready", key: m.key });
  }
  const t = performance.now();
  const a = styles.get(m.mix.a);
  if (!photo || !a) return;
  const b = m.mix.b ? styles.get(m.mix.b) : undefined;
  const styled = applyStyle(photo.features, photo.stats, b ? mixStats(a, b, m.mix.share) : a, m.mix.strength);
  const { output } = await decoder.run({ input: new ort.Tensor("float32", styled, [1, CHANNELS, photo.rows, photo.cols]) });
  const planes = Float32Array.from((await (output as Tensor).getData()) as Float32Array);
  send({ type: "painted", id: m.id, planes, ms: performance.now() - t }, [planes.buffer]);
}

// One job at a time. If several paint jobs are waiting, only the newest one matters.
const queue: ToWorker[] = [];
let busy = false;
self.onmessage = async (e: MessageEvent<ToWorker>) => {
  if (e.data.type === "paint") {
    const old = queue.findIndex((q) => q.type === "paint");
    if (old >= 0) queue.splice(old, 1);
  }
  queue.push(e.data);
  if (busy) return;
  busy = true;
  while (queue.length) {
    try {
      await handle(queue.shift()!);
    } catch (err) {
      const text = err instanceof Error ? err.message : String(err);
      send({ type: "error", message: /memory|alloc/i.test(text) ? "This picture is too big for your device's memory. Choose the Fast size and try again." : text });
    }
  }
  busy = false;
};
