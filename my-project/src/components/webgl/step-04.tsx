"use client";

import "lenis/dist/lenis.css";
import {
  advance,
  Canvas,
  useFrame,
  useStore,
  useThree,
} from "@react-three/fiber";
import { type LenisRef, ReactLenis } from "lenis/react";
import { cancelFrame, type FrameData, frame } from "motion";
import {
  type ReactNode,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { Mesh } from "three";

/* STEP 4 — one clock for scroll and WebGL.
 *
 * Until now, three things ran on their own schedules:
 *   the browser scrolls the page     (its own thread)
 *   React Three Fiber redraws        (its own requestAnimationFrame)
 *   Motion animates                  (its own requestAnimationFrame)
 * Two loops can't agree on order, so a plane can draw with last frame's
 * scroll — it slips behind its box on a fast flick.
 *
 * The fix is one loop with a fixed order. Motion's frame loop has phases
 * that run in sequence every frame:
 *
 *   read → update → render → postRender
 *            │                   │
 *            Lenis scrolls       WebGL draws, reading the final scroll
 *
 * Lenis gets autoRaf: false (we tick it), the Canvas gets
 * frameloop="never" (we tick it). Same frame, scroll first, draw second.
 */

/* ── Scroll: Lenis, ticked in Motion's `update` phase ───────────────── */
function SmoothScroll({ children }: { children: ReactNode }) {
  const lenis = useRef<LenisRef>(null);

  useEffect(() => {
    const update = (data: FrameData) =>
      lenis.current?.lenis?.raf(data.timestamp);
    frame.update(update, true); // true = run every frame, not just once
    return () => cancelFrame(update);
  }, []);

  return (
    <ReactLenis root ref={lenis} options={{ autoRaf: false }}>
      {children}
    </ReactLenis>
  );
}

/* ── WebGL: R3F, ticked in Motion's `postRender` phase ──────────────── */
function MotionFrameloop() {
  const store = useStore(); // this Canvas' internal state

  useEffect(() => {
    let start: number | null = null;
    const tick = (data: FrameData) => {
      if (start === null) start = data.timestamp;
      /* advance() = "render one frame now". It runs every useFrame
       * callback, then draws. It wants elapsed time in seconds. */
      advance((data.timestamp - start) / 1000, true, store.getState());
    };
    frame.postRender(tick, true);
    return () => cancelFrame(tick);
  }, [store]);

  return null;
}

/* ── Same plane as Step 3: measure once, subtract scroll every frame ── */
type Bounds = { x: number; y: number; width: number; height: number };

function DomPlane({
  target,
  color,
}: {
  target: RefObject<HTMLElement | null>;
  color: string;
}) {
  const mesh = useRef<Mesh>(null);
  const size = useThree((s) => s.size);
  const viewport = useThree((s) => s.viewport);
  const bounds = useRef<Bounds>({ x: 0, y: 0, width: 0, height: 0 });

  useLayoutEffect(() => {
    const el = target.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      bounds.current = {
        x: rect.left + window.scrollX,
        y: rect.top + window.scrollY,
        width: rect.width,
        height: rect.height,
      };
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    observer.observe(document.body);
    return () => observer.disconnect();
  }, [target]);

  useFrame(() => {
    const m = mesh.current;
    if (!m) return;
    const pxToWorld = viewport.height / size.height;
    const { x, y, width, height } = bounds.current;
    const left = x - window.scrollX;
    const top = y - window.scrollY;
    m.position.x = (left + width / 2 - size.width / 2) * pxToWorld;
    m.position.y = -(top + height / 2 - size.height / 2) * pxToWorld;
    m.scale.x = width * pxToWorld;
    m.scale.y = height * pxToWorld;
  });

  return (
    <mesh ref={mesh}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial color={color} />
    </mesh>
  );
}

const COLORS = [
  "#5b5bd6",
  "#e5484d",
  "#30a46c",
  "#f5a524",
  "#0090ff",
  "#e93d82",
];
const SHAPES = [
  "h-72 w-full",
  "h-56 w-2/3 self-end",
  "h-80 w-1/2",
  "h-48 w-3/4 self-center",
  "h-72 w-1/2 self-end",
  "h-64 w-full",
];

function Scene({ synced }: { synced: boolean }) {
  const refs = [
    useRef<HTMLDivElement>(null),
    useRef<HTMLDivElement>(null),
    useRef<HTMLDivElement>(null),
    useRef<HTMLDivElement>(null),
    useRef<HTMLDivElement>(null),
    useRef<HTMLDivElement>(null),
  ];

  return (
    <>
      {/* synced:   frameloop="never" + MotionFrameloop drives it.
       * unsynced: R3F's own rAF ("always"), like Steps 1–3. */}
      <Canvas
        frameloop={synced ? "never" : "always"}
        style={{ position: "fixed", inset: 0, pointerEvents: "none" }}
      >
        {synced && <MotionFrameloop />}
        {COLORS.map((color, i) => (
          <DomPlane key={i} target={refs[i]} color={color} />
        ))}
      </Canvas>

      <div className="relative mx-auto flex max-w-3xl flex-col gap-16 px-6 py-24">
        <div className="flex flex-col gap-3">
          <span className="text-muted-foreground text-caption">
            WebGL × DOM · Step 4
          </span>
          <h1 className="text-display text-balance">
            One clock for scroll and WebGL
          </h1>
          <p className="text-muted-foreground text-body text-pretty">
            Flick the trackpad hard and watch the edges of each colour against
            its dashed outline. Then switch modes and do it again.
          </p>
        </div>

        {SHAPES.map((shape, i) => (
          <div
            key={i}
            ref={refs[i]}
            className={`${shape} grid place-items-center border-2 border-dashed border-white/80 text-sm font-medium text-white`}
          >
            div #{i + 1}
          </div>
        ))}

        <div className="h-[50vh]" />
      </div>
    </>
  );
}

export default function Step04() {
  const [synced, setSynced] = useState(true);

  return (
    <>
      {/* Remount on switch so Lenis fully attaches / detaches. */}
      {synced ? (
        <SmoothScroll key="synced">
          <Scene synced />
        </SmoothScroll>
      ) : (
        <Scene key="native" synced={false} />
      )}

      <button
        type="button"
        onClick={() => setSynced((s) => !s)}
        className="bg-foreground text-background fixed top-4 right-4 z-10 flex flex-col items-start rounded-xl px-4 py-3 text-start text-sm transition-[scale] duration-150 active:scale-[0.96]"
      >
        <span className="font-medium">
          {synced ? "Lenis + one clock" : "Native scroll + own rAF"}
        </span>
        <span className="opacity-60">Click to switch</span>
      </button>
    </>
  );
}
