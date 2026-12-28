"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  SRGBColorSpace,
  type ShaderMaterial,
  type Texture,
  Vector2,
} from "three";
import type { Pointer } from "../core/use-pointer-uv";

/* STEP 7 — our first shader.
 *
 * GLSL runs on the GPU. Two programs per material:
 *   vertex shader   — runs once per POINT of the plane; decides where it goes
 *   fragment shader — runs once per PIXEL the plane covers; decides its colour
 *
 * Words you'll see:
 *   uniform  — a value sent from JavaScript, the same for every point/pixel
 *   varying  — a value the vertex shader hands to the fragment shader,
 *              blended smoothly across the surface in between
 *   uv       — this point's position on the texture, 0 → 1 (Step 5)
 *   vec2/3/4 — 2, 3 or 4 numbers (x,y / x,y,z / r,g,b,a)
 */

const vertexShader = /* glsl */ `
  uniform float uTime;   // seconds, so the waves move
  uniform float uHover;  // 0 → 1, eased in JS
  uniform vec2  uMouse;  // cursor, in texture UV
  varying vec2  vUv;     // → fragment shader
  varying float vWave;   // → fragment shader

  void main() {
    vUv = uv;
    vec3 p = position;

    // How far this point is from the cursor (in UV, 0 = under the cursor).
    float d = distance(uv, uMouse);

    // Rings: a sine of the distance, moving outward with time.
    // smoothstep(0.5, 0.0, d) fades them to nothing 0.5 UV away.
    float wave = sin(d * 18.0 - uTime * 4.0) * smoothstep(0.5, 0.0, d);

    // Lift the surface toward the camera — only while hovered.
    p.z += wave * 0.15 * uHover;
    vWave = wave * uHover;

    // Standard last line: model → camera → screen.
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D uTexture;
  uniform float uHover;
  uniform vec2  uMouse;
  varying vec2  vUv;
  varying float vWave;

  void main() {
    // Direction from the cursor to this pixel, and a split amount that is
    // strongest under the cursor and gone 0.5 UV away.
    vec2 dir = normalize(vUv - uMouse + 0.0001);
    float split = 0.012 * uHover * smoothstep(0.5, 0.0, distance(vUv, uMouse));

    // RGB split: read red a little outward, blue a little inward.
    vec4 color;
    color.r = texture2D(uTexture, vUv + dir * split).r;
    color.g = texture2D(uTexture, vUv).g;
    color.b = texture2D(uTexture, vUv - dir * split).b;
    color.a = 1.0;

    // Catch a little light on the wave crests.
    color.rgb += vWave * 0.05;

    gl_FragColor = color;
    #include <colorspace_fragment>  // match the <img> colours (sRGB)
  }
`;

export function RippleMaterial({
  texture,
  pointer,
}: {
  texture: Texture;
  pointer: Pointer;
}) {
  const material = useRef<ShaderMaterial>(null);

  /* Created once per texture. These objects ARE the uniforms — changing
   * `.value` in useFrame updates the GPU without re-rendering React. */
  const uniforms = useMemo(() => {
    /* meshBasicMaterial got this from R3F; a raw shader must say it. */
    texture.colorSpace = SRGBColorSpace;
    return {
      uTexture: { value: texture },
      uTime: { value: 0 },
      uHover: { value: 0 },
      uMouse: { value: new Vector2(0.5, 0.5) },
    };
  }, [texture]);

  useFrame((state, delta) => {
    const u = material.current?.uniforms;
    if (!u) return;
    u.uTime.value = state.clock.elapsedTime;

    /* Ease instead of snapping: move a fraction of the remaining distance
     * each frame. × delta keeps it the same speed at 60 and 120 Hz. */
    u.uHover.value += (pointer.hover - u.uHover.value) * Math.min(1, delta * 5);
    (u.uMouse.value as Vector2).lerp(pointer.texUv, Math.min(1, delta * 8));
  });

  return (
    <shaderMaterial
      ref={material}
      uniforms={uniforms}
      vertexShader={vertexShader}
      fragmentShader={fragmentShader}
    />
  );
}
