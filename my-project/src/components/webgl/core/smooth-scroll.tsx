"use client";

import "lenis/dist/lenis.css";
import { type LenisRef, ReactLenis } from "lenis/react";
import { cancelFrame, type FrameData, frame } from "motion";
import { type ReactNode, useEffect, useRef } from "react";

/* From Step 4. Lenis smooth scroll with its own loop turned off
 * (autoRaf: false); Motion ticks it in the `update` phase, before WebGL
 * draws in `postRender`. */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const lenis = useRef<LenisRef>(null);

  useEffect(() => {
    const update = (data: FrameData) =>
      lenis.current?.lenis?.raf(data.timestamp);
    frame.update(update, true);
    return () => cancelFrame(update);
  }, []);

  return (
    <ReactLenis root ref={lenis} options={{ autoRaf: false }}>
      {children}
    </ReactLenis>
  );
}
