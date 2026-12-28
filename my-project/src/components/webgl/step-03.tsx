"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useLayoutEffect, useRef, useState } from "react";
import type { Mesh } from "three";

/* STEP 3 — measure once, scroll every frame.
 *
 * Step 2 called getBoundingClientRect() every frame for every plane. That
 * forces the browser to recalculate layout — 60× a second, per element.
 *
 * The trick: a box's position *in the document* only changes when layout
 * changes. Scrolling doesn't move it in the document, it moves the window.
 *
 *   measure (rare)  →  docY = rect.top + window.scrollY      ← fixed
 *   every frame     →  top  = docY     - window.scrollY      ← cheap
 *
 * Reading window.scrollY doesn't trigger layout. So the per-frame cost
 * drops to a subtraction, and we re-measure only when something resizes.
 */

type Bounds = { x: number; y: number; width: number; height: number };

function DomPlane({
  target,
  color,
  onMeasure,
}: {
  target: RefObject<HTMLElement | null>;
  color: string;
  onMeasure: () => void;
}) {
  const mesh = useRef<Mesh>(null);
  const size = useThree((s) => s.size);
  const viewport = useThree((s) => s.viewport);

  /* Document coordinates — stable while scrolling. A ref, not state:
   * it changes without re-rendering React. */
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
      onMeasure();
    };

    measure();
    /* Re-measure when this box resizes, or when anything changes the page
     * (body resize) — e.g. a box above grows and pushes this one down. */
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    observer.observe(document.body);
    return () => observer.disconnect();
  }, [target, onMeasure]);

  useFrame(() => {
    const m = mesh.current;
    if (!m) return;
    const pxToWorld = viewport.height / size.height;
    const { x, y, width, height } = bounds.current;

    /* Document → viewport: subtract the scroll. No layout read. */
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

const BOXES = [
  { color: "#5b5bd6", className: "h-72 w-full" },
  { color: "#e5484d", className: "w-2/3 self-end" },
  { color: "#30a46c", className: "h-80 w-1/2" },
];

export default function Step03() {
  const refs = [
    useRef<HTMLDivElement>(null),
    useRef<HTMLDivElement>(null),
    useRef<HTMLDivElement>(null),
  ];
  /* How many times we actually read layout. Compare with Step 2:
   * 3 planes × 60 fps = 180 reads every second. */
  const [reads, setReads] = useState(0);
  const countRead = useRef(() => setReads((n) => n + 1)).current;
  const [tall, setTall] = useState(false);

  return (
    <>
      <Canvas style={{ position: "fixed", inset: 0, pointerEvents: "none" }}>
        {BOXES.map((box, i) => (
          <DomPlane
            key={i}
            target={refs[i]}
            color={box.color}
            onMeasure={countRead}
          />
        ))}
      </Canvas>

      <div className="bg-foreground text-background fixed top-4 right-4 z-10 flex flex-col rounded-xl px-4 py-3 text-sm tabular-nums">
        <span className="font-medium">Layout reads: {reads}</span>
        <span className="opacity-60">Step 2 did ~180 per second</span>
      </div>

      <div className="relative mx-auto flex max-w-3xl flex-col gap-16 px-6 py-24">
        <div className="flex flex-col gap-3">
          <span className="text-muted-foreground text-caption">
            WebGL × DOM · Step 3
          </span>
          <h1 className="text-display text-balance">
            Measure once, scroll for free
          </h1>
          <p className="text-muted-foreground text-body text-pretty">
            Scroll as much as you like: the counter doesn&rsquo;t move. It only
            goes up when layout really changes — resize the window, or grow the
            red box.
          </p>
        </div>

        <div
          ref={refs[0]}
          className={`${BOXES[0].className} grid place-items-center border-2 border-dashed border-white/80 text-sm font-medium text-white`}
        >
          div #1
        </div>

        {/* Height animates over 300ms: the observer fires as it grows, and
         * the green box below — which never resized — follows too, because
         * the body changed size. */}
        <div
          ref={refs[1]}
          className={`${BOXES[1].className} ${tall ? "h-[28rem]" : "h-56"} grid place-items-center border-2 border-dashed border-white/80 text-white transition-[height] duration-300 ease-in-out`}
        >
          <button
            type="button"
            onClick={() => setTall((t) => !t)}
            className="rounded-full bg-white/90 px-4 py-2 text-sm font-medium text-black transition-[scale] duration-150 active:scale-[0.96]"
          >
            {tall ? "Shrink" : "Grow"} div #2
          </button>
        </div>

        <div
          ref={refs[2]}
          className={`${BOXES[2].className} grid place-items-center border-2 border-dashed border-white/80 text-sm font-medium text-white`}
        >
          div #3
        </div>

        <div className="h-[50vh]" />
      </div>
    </>
  );
}
