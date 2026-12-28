"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

import type { SmokeSettings } from "./smoke-config";
import { createSmokeEngine } from "./smoke-engine";
import type { SmokeEngine, SmokeState } from "./smoke-engine";

/* ─────────────────────────────────────────────────────────────────────────
 * SMOKE · CLIENT · the canvas. The only part that ships JavaScript.
 *
 * It starts the engine (smoke-engine.ts) on its canvas, hands it new
 * settings when a prop changes, and stops it when it unmounts. The engine
 * is never rebuilt for a prop change, so the picture never restarts.
 *
 * `data-smoke` says what the canvas is showing:
 *   idle   nothing drawn yet: the canvas is clear, the box's colour shows
 *   on     the shader is drawn (with reveal="hover" that is the box's own
 *          colour until a pointer arrives)
 *   off    no WebGL: the canvas stays clear and the plain CSS picture
 *          after it (smoke.tsx) shows instead
 * ───────────────────────────────────────────────────────────────────────── */

export const SmokeCanvas = ({
  className,
  settings,
}: {
  className?: string;
  settings: SmokeSettings;
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<SmokeEngine | null>(null);
  const latest = useRef(settings);
  const [state, setState] = useState<SmokeState>("idle");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const engine = createSmokeEngine(canvas, latest.current, setState);
    engineRef.current = engine;
    return () => {
      engine?.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    latest.current = settings;
    engineRef.current?.update(settings);
  }, [settings]);

  return (
    <canvas
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 -z-10 size-full opacity-0 transition-opacity duration-300 ease-out data-[smoke=on]:opacity-100 motion-reduce:transition-none",
        className
      )}
      data-smoke={state}
      ref={canvasRef}
    />
  );
};
