"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useRef } from "react";
import type { Mesh } from "three";

/* STEP 2 — glue a plane to a DOM element.
 *
 * Two coordinate systems meet here:
 *
 *   DOM (pixels)                    WebGL (world units)
 *   (0,0) ──────► x                       ▲ y
 *     │                                   │
 *     ▼ y                        ─────(0,0)─────► x
 *   origin top-left, y down       origin at the centre, y up
 *
 * Every frame, for each element we:
 *   1. measure it        → getBoundingClientRect() (pixels, viewport-relative)
 *   2. find its centre   → left + width / 2, top + height / 2
 *   3. move the origin   → subtract half the canvas, flip y
 *   4. convert units     → × pxToWorld
 *   5. size the plane    → a 1 × 1 plane scaled to width × height
 */

function DomPlane({
  target,
  color,
}: {
  target: RefObject<HTMLElement | null>;
  color: string;
}) {
  const mesh = useRef<Mesh>(null);

  /* size     — the canvas in pixels.
   * viewport — how many world units are visible at z = 0 with this camera.
   * Their ratio is how many world units one pixel is worth. */
  const size = useThree((s) => s.size);
  const viewport = useThree((s) => s.viewport);

  useFrame(() => {
    const m = mesh.current;
    const el = target.current;
    if (!m || !el) return;

    const pxToWorld = viewport.height / size.height;
    const rect = el.getBoundingClientRect(); // 1. measure

    const centreX = rect.left + rect.width / 2; // 2. centre, in px
    const centreY = rect.top + rect.height / 2;

    m.position.x = (centreX - size.width / 2) * pxToWorld; // 3 + 4
    m.position.y = -(centreY - size.height / 2) * pxToWorld; // flip y

    m.scale.x = rect.width * pxToWorld; // 5. 1×1 plane → box size
    m.scale.y = rect.height * pxToWorld;
  });

  return (
    <mesh ref={mesh}>
      {/* 1 × 1 on purpose: scale then equals the size in world units. */}
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial color={color} />
    </mesh>
  );
}

const BOXES = [
  { color: "#5b5bd6", className: "h-72 w-full" },
  { color: "#e5484d", className: "h-56 w-2/3 self-end" },
  { color: "#30a46c", className: "h-80 w-1/2" },
];

export default function Step02() {
  /* One ref per box, read by its plane inside the Canvas. */
  const refs = [
    useRef<HTMLDivElement>(null),
    useRef<HTMLDivElement>(null),
    useRef<HTMLDivElement>(null),
  ];

  return (
    <>
      <Canvas style={{ position: "fixed", inset: 0, pointerEvents: "none" }}>
        {BOXES.map((box, i) => (
          <DomPlane key={i} target={refs[i]} color={box.color} />
        ))}
      </Canvas>

      {/* The boxes are transparent HTML with a dashed border. Each plane is
       * drawn behind its box — if the maths is right, the colour fills the
       * dashed outline exactly, even while you scroll or resize. */}
      <div className="relative mx-auto flex max-w-3xl flex-col gap-16 px-6 py-24">
        <div className="flex flex-col gap-3">
          <span className="text-muted-foreground text-caption">
            WebGL × DOM · Step 2
          </span>
          <h1 className="text-display text-balance">
            Planes glued to DOM boxes
          </h1>
          <p className="text-muted-foreground text-body text-pretty">
            Each coloured rectangle is WebGL. Each dashed outline is an HTML
            div. Every frame the plane measures its div and moves to cover it.
            Scroll and resize the window.
          </p>
        </div>

        {BOXES.map((box, i) => (
          <div
            key={i}
            ref={refs[i]}
            className={`${box.className} grid place-items-center rounded-none border-2 border-dashed border-white/80 text-sm font-medium text-white`}
          >
            div #{i + 1}
          </div>
        ))}

        <div className="h-[50vh]" />
      </div>
    </>
  );
}
