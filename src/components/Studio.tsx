"use client";
import { useEffect, useRef, useState } from "react";
import type { Mix } from "@/lib/messages";
import { SAMPLES, STYLES } from "@/lib/styles";
import { useStudio } from "@/lib/useStudio";
import { Compare } from "./Compare";

type Own = { id: string; name: string; url: string };
const SIZES = { fast: 384, sharp: 640 } as const;

export function Studio() {
  const studio = useStudio();
  const [photo, setPhoto] = useState<Blob | string>(SAMPLES[0]!.src);
  const [size, setSize] = useState<keyof typeof SIZES>("fast");
  const [mix, setMix] = useState<Mix>({ a: "madhubani", b: null, share: 0.5, strength: 0.9 });
  const [keep, setKeep] = useState(false);
  const [own, setOwn] = useState<Own[]>([]);
  const [mixing, setMixing] = useState(false);
  const [over, setOver] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  const styleInput = useRef<HTMLInputElement>(null);
  const all = [...own.map((o) => ({ ...o, from: "Your own style picture" })), ...STYLES.map((s) => ({ ...s, url: `/styles/${s.id}.jpg` }))];
  const name = (id: string | null) => all.find((s) => s.id === id)?.name ?? "";
  const busy = studio.phase === "loading" || studio.phase === "painting";

  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  function usePhoto(src: Blob | string, s = size) {
    setPhoto(src);
    void studio.setPhoto(src, SIZES[s], mix);
  }
  function change(next: Mix) {
    setMix(next);
    if (studio.hasPhoto()) studio.paint(next);
    else void studio.setPhoto(photo, SIZES[size], next);
  }
  function pick(id: string) {
    if (!mixing) return change({ ...mix, a: id, b: null });
    if (id === mix.a) return;
    change({ ...mix, b: id });
  }
  async function ownStyle(file: File | undefined) {
    if (!file) return;
    const id = `own-${Date.now()}`;
    if (!(await studio.addStyle(file, id))) return;
    const url = URL.createObjectURL(file);
    urls.current.push(url);
    setOwn((o) => [{ id, name: "Your style", url }, ...o]);
    pick(id);
  }
  function save() {
    const pic = studio.picture;
    if (!pic) return;
    const c = document.createElement("canvas");
    c.width = pic.after.width;
    c.height = pic.after.height;
    c.getContext("2d")!.putImageData(pic.after, 0, 0);
    c.toBlob((b) => {
      if (!b) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = `folkframe-${mix.a.startsWith("own") ? "my-style" : mix.a}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    }, "image/png");
  }

  const status =
    studio.phase === "idle" ? "Pick a style or add your photo to start painting."
    : studio.phase === "loading" ? `Getting the painter ready, first time only: ${Math.round(studio.progress * 100)}%`
    : studio.phase === "painting" ? "Painting…"
    : studio.phase === "error" ? studio.error
    : `Painted in ${studio.seconds!.toFixed(1)} seconds on your device${studio.device === "gpu" ? "'s graphics chip" : ""}.`;

  return (
    <div className="studio">
      <section className="wall" aria-label="Your picture">
        <div
          className={over ? "frame over" : "frame"}
          onDragOver={(e) => (e.preventDefault(), setOver(true))}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            const f = e.dataTransfer.files[0];
            if (f) usePhoto(f);
          }}
        >
          <Compare picture={studio.picture} busy={busy} />
        </div>
        <p className={studio.phase === "error" ? "status bad" : "status"} role="status">{status}</p>
        {studio.phase === "loading" && <progress value={studio.progress} max={1} aria-label="Download progress" />}
        <div className="actions">
          <button className="main" onClick={() => photoInput.current?.click()}>Choose photo</button>
          <button onClick={save} disabled={!studio.picture || busy}>Save painting</button>
          <span className="or">
            or try
            {SAMPLES.map((s) => (
              <button key={s.id} className="link" onClick={() => usePhoto(s.src)}>{s.name.toLowerCase()}</button>
            ))}
          </span>
        </div>
        <input ref={photoInput} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) usePhoto(f); e.target.value = ""; }} />
      </section>

      <section className="panel" aria-label="Style and settings">
        <div className="head">
          <h2>{mixing ? "Pick the second style" : "Pick a style"}</h2>
          <label className="switch">
            <input
              type="checkbox"
              checked={mixing}
              onChange={(e) => {
                setMixing(e.target.checked);
                if (!e.target.checked && mix.b) change({ ...mix, b: null });
              }}
            />
            Mix two styles
          </label>
        </div>
        <ul className="styles">
          {all.map((s) => {
            const on = s.id === mix.a || s.id === mix.b;
            return (
              <li key={s.id}>
                <button className={on ? "swatch on" : "swatch"} aria-pressed={on} onClick={() => pick(s.id)} title={s.from}>
                  <img src={s.url} alt="" loading="lazy" width={160} height={160} />
                  <span>{s.name}</span>
                </button>
              </li>
            );
          })}
          <li>
            <button className="swatch add" onClick={() => styleInput.current?.click()}>
              <span className="plus" aria-hidden="true">+</span>
              <span>Add your own</span>
            </button>
          </li>
        </ul>
        <input ref={styleInput} type="file" accept="image/*" hidden onChange={(e) => { void ownStyle(e.target.files?.[0]); e.target.value = ""; }} />

        {mixing && mix.b && (
          <label className="dial">
            <span>{name(mix.a)} {Math.round((1 - mix.share) * 100)}%, {name(mix.b)} {Math.round(mix.share * 100)}%</span>
            <input type="range" min={0} max={100} step={5} value={mix.share * 100} onChange={(e) => change({ ...mix, share: Number(e.target.value) / 100 })} />
          </label>
        )}
        <label className="dial">
          <span>Strength {Math.round(mix.strength * 100)}%</span>
          <input type="range" min={0} max={100} step={5} value={mix.strength * 100} onChange={(e) => change({ ...mix, strength: Number(e.target.value) / 100 })} />
        </label>
        <label className="switch row">
          <input type="checkbox" checked={keep} onChange={(e) => { setKeep(e.target.checked); studio.setKeep(e.target.checked); if (!studio.hasPhoto()) usePhoto(photo); }} />
          Keep my photo&apos;s real colours
        </label>
        <fieldset className="sizes">
          <legend>Picture size</legend>
          {(["fast", "sharp"] as const).map((s) => (
            <label key={s}>
              <input type="radio" name="size" checked={size === s} onChange={() => { setSize(s); usePhoto(photo, s); }} />
              {s === "fast" ? "Fast" : "Sharp, slower"}
            </label>
          ))}
        </fieldset>
      </section>
    </div>
  );
}
