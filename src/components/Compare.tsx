"use client";
import { useEffect, useRef, useState } from "react";
import type { Picture } from "@/lib/useStudio";

function Pixels({ data, label }: { data: ImageData; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    c.width = data.width;
    c.height = data.height;
    c.getContext("2d")!.putImageData(data, 0, 0);
  }, [data]);
  return <canvas ref={ref} role="img" aria-label={label} />;
}

/** The photo on the left of the line, the painting on the right. */
export function Compare({ picture, busy }: { picture: Picture | null; busy: boolean }) {
  const [cut, setCut] = useState(38);
  const size = picture ? { width: picture.before.width, height: picture.before.height } : { width: 451, height: 300 };
  return (
    <div className={busy ? "compare busy" : "compare"} style={{ aspectRatio: `${size.width} / ${size.height}`, "--ratio": size.width / size.height, "--cut": `${cut}%` } as React.CSSProperties}>
      <div className="layer">
        {picture ? <Pixels data={picture.after} label="Painted version" /> : <img src="/samples/first-look.jpg" alt="A cat painted in Madhubani style" />}
      </div>
      <div className="layer photo">
        {picture ? <Pixels data={picture.before} label="Original photo" /> : <img src="/samples/cat.jpg" alt="Photo of a cat" />}
      </div>
      <span className="line" aria-hidden="true">
        <span className="knob" />
      </span>
      <input type="range" min={0} max={100} value={cut} onChange={(e) => setCut(Number(e.target.value))} aria-label="Slide to compare the photo with the painting" />
    </div>
  );
}
