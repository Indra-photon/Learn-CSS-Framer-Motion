"use client";

import { Canvas } from "@react-three/fiber";
import type { ReactNode } from "react";
import { MotionFrameloop } from "./motion-frameloop";
import { SmoothScroll } from "./smooth-scroll";
import { createTeleport } from "./teleport";

/* Every <WebglImage> sends its plane here. */
export const webglTeleport = createTeleport();

/* Wrap a page once: smooth scroll, the shared canvas behind it, and the
 * teleport's exit inside the canvas. Steps 1–5 all built this inline. */
export function WebglProvider({ children }: { children: ReactNode }) {
  return (
    <SmoothScroll>
      <Canvas
        frameloop="never"
        style={{ position: "fixed", inset: 0, pointerEvents: "none" }}
      >
        <MotionFrameloop />
        <webglTeleport.Out />
      </Canvas>
      {children}
    </SmoothScroll>
  );
}
