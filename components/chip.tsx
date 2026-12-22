"use client";

import { useEffect, useRef } from "react";

/** The chip behind the page. The text stands on its own, so if WebGL is missing the page just stays dark. */
export default function Chip() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let stop: (() => void) | undefined;
    let gone = false;
    import("./scene")
      .then(({ start }) => { if (!gone) stop = start(canvas.current!); })
      .catch((e) => console.warn("Scene unavailable, showing text only.", e));
    return () => { gone = true; stop?.(); };
  }, []);
  return <canvas ref={canvas} className="chip" aria-hidden="true" />;
}
