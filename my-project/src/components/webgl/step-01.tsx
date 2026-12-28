"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { DoubleSide, type Mesh } from "three";

/* STEP 1 — a WebGL canvas behind the page.
 *
 * <Canvas> (React Three Fiber) sets up the three things every three.js
 * scene needs, so we don't have to:
 *   renderer — draws to a <canvas> element with WebGL
 *   scene    — the container everything lives in
 *   camera   — a perspective camera at z = 5, looking at the origin
 * It also resizes with its parent and redraws every frame.
 *
 * Everything inside <Canvas> is three.js, written as JSX:
 * <mesh> = new THREE.Mesh, <planeGeometry> = new THREE.PlaneGeometry, …
 */

function Plane() {
  /* A ref gives us the real THREE.Mesh object, so we can change it
   * directly every frame without re-rendering React. */
  const mesh = useRef<Mesh>(null);

  /* useFrame runs once per frame (~60×/s). `delta` is the seconds since
   * the last frame — multiplying by it keeps the speed the same on a
   * 60 Hz and a 120 Hz screen. */
  useFrame((_, delta) => {
    if (mesh.current) mesh.current.rotation.y += delta * 0.6;
  });

  /* A mesh = geometry (the shape) + material (how its surface looks). */
  return (
    <mesh ref={mesh}>
      {/* 3 × 2 world units. Units are not pixels — that's step 2's job. */}
      <planeGeometry args={[3, 2]} />
      {/* Basic = flat colour, no lights needed. DoubleSide so the back
       * face shows while it spins. */}
      <meshBasicMaterial color="#5b5bd6" side={DoubleSide} />
    </mesh>
  );
}

export default function Step01() {
  return (
    <>
      {/* Fixed to the viewport, behind the page, and click-through:
       * the DOM stays fully interactive on top of it. */}
      <Canvas style={{ position: "fixed", inset: 0, pointerEvents: "none" }}>
        <Plane />
      </Canvas>

      {/* Normal HTML. Scroll it: the text moves, the plane doesn't —
       * the canvas knows nothing about the page yet. Fixing that is
       * step 2. (No <section>: globals.css styles every section as a
       * full-height grid.) */}
      <div className="relative mx-auto flex max-w-2xl flex-col gap-6 px-6 py-24">
        <span className="text-muted-foreground text-caption">
          WebGL × DOM · Step 1
        </span>
        <h1 className="text-display text-balance">A canvas behind the page</h1>
        <p className="text-muted-foreground text-body text-pretty">
          The purple plane is drawn by WebGL on a canvas fixed to the viewport.
          This text is regular HTML on top of it. Scroll down and watch: the
          text moves, the plane stays put.
        </p>
        {Array.from({ length: 6 }, (_, i) => (
          <div
            key={i}
            className="text-muted-foreground grid h-64 place-items-center rounded-2xl border border-dashed text-sm"
          >
            DOM block {i + 1}
          </div>
        ))}
      </div>
    </>
  );
}
