"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { CHANNELS } from "./adain";
import { fitSize, fromPlanes, keepColours, toPlanes } from "./image";
import type { FromWorker, Mix, ToWorker } from "./messages";
import { STYLES } from "./styles";

export type Phase = "idle" | "loading" | "painting" | "done" | "error";
export interface Picture {
  before: ImageData;
  after: ImageData;
}

async function readPixels(src: Blob | string, longest: number): Promise<ImageData> {
  const blob = typeof src === "string" ? await (await fetch(src)).blob() : src;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(blob, { imageOrientation: "from-image" });
  } catch {
    throw new Error("This file could not be opened as a picture. Use a JPG, PNG or WebP file.");
  }
  const { width, height } = fitSize(bitmap.width, bitmap.height, longest);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  return ctx.getImageData(0, 0, width, height);
}

export function useStudio() {
  const worker = useRef<Worker | null>(null);
  const before = useRef<ImageData | null>(null);
  const painted = useRef<Uint8ClampedArray<ArrayBuffer> | null>(null);
  const keep = useRef(false);
  const job = useRef(0);
  const turn = useRef(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState(0);
  const [device, setDevice] = useState<"gpu" | "cpu" | null>(null);
  const [error, setError] = useState("");
  const [seconds, setSeconds] = useState<number | null>(null);
  const [picture, setPicture] = useState<Picture | null>(null);

  const show = useCallback(() => {
    const photo = before.current;
    const raw = painted.current;
    if (!photo || !raw || raw.length !== photo.data.length) return;
    const data = keep.current ? keepColours(raw, photo.data) : raw;
    setPicture({ before: photo, after: new ImageData(data, photo.width, photo.height) });
  }, []);

  const post = useCallback((m: ToWorker, move: Transferable[] = []) => worker.current?.postMessage(m, move), []);

  /** The model is only downloaded once somebody actually uses the page. */
  const wake = useCallback(async () => {
    if (worker.current) return;
    const w = new Worker(new URL("./engine.worker.ts", import.meta.url), { type: "module" });
    worker.current = w;
    setPhase("loading");
    w.onmessage = (e: MessageEvent<FromWorker>) => {
      const m = e.data;
      if (m.type === "progress") setProgress(m.loaded / m.total);
      if (m.type === "ready") {
        setProgress(1);
        setDevice(m.device);
        setPhase("painting");
      }
      if (m.type === "painted" && m.id === job.current) {
        painted.current = fromPlanes(m.planes);
        setSeconds(m.ms / 1000);
        setPhase("done");
        show();
      }
      if (m.type === "error") {
        setError(m.message);
        setPhase("error");
      }
    };
    w.onerror = () => {
      setError("The painter could not start in this browser. Please try the latest Chrome, Edge or Safari.");
      setPhase("error");
    };
    w.postMessage({ type: "load" } satisfies ToWorker);
    const all = new Float32Array(await (await fetch("/styles/stats.bin")).arrayBuffer());
    STYLES.forEach((s, i) => {
      const at = i * 2 * CHANNELS;
      const stats = { mean: all.slice(at, at + CHANNELS), std: all.slice(at + CHANNELS, at + 2 * CHANNELS) };
      w.postMessage({ type: "known", key: s.id, stats } satisfies ToWorker);
    });
  }, [show]);

  useEffect(() => () => worker.current?.terminate(), []);

  const fail = (e: unknown) => {
    setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    setPhase("error");
  };

  const paint = useCallback(
    (mix: Mix) => {
      setError("");
      setPhase((p) => (p === "loading" ? p : "painting"));
      post({ type: "paint", id: ++job.current, mix });
    },
    [post],
  );

  const setPhoto = useCallback(
    async (src: Blob | string, longest: number, mix: Mix) => {
      const mine = ++turn.current;
      try {
        await wake();
        const photo = await readPixels(src, longest);
        if (mine !== turn.current) return;
        before.current = photo;
        painted.current = null;
        setPicture({ before: photo, after: photo });
        const planes = toPlanes(photo.data);
        post({ type: "photo", planes, width: photo.width, height: photo.height }, [planes.buffer]);
        paint(mix);
      } catch (e) {
        fail(e);
      }
    },
    [paint, post, wake],
  );

  const addStyle = useCallback(
    async (file: Blob, key: string) => {
      try {
        const pic = await readPixels(file, 512);
        await wake();
        const planes = toPlanes(pic.data);
        post({ type: "style", key, planes, width: pic.width, height: pic.height }, [planes.buffer]);
        return true;
      } catch (e) {
        fail(e);
        return false;
      }
    },
    [post, wake],
  );

  const setKeep = useCallback(
    (on: boolean) => {
      keep.current = on;
      show();
    },
    [show],
  );

  return { phase, progress, device, error, seconds, picture, setPhoto, addStyle, setKeep, paint, hasPhoto: () => Boolean(before.current) };
}
