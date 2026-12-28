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
import { buildShaders, type Effect } from "./library";

/* One material for every effect in the library (Step 7, generalised).
 * It owns the uniforms and the per-frame physics of the INPUT —
 * easing, velocity, enter time — so each effect is only GLSL. */
export function EffectMaterial({
  effect,
  texture,
  pointer,
}: {
  effect: Effect;
  texture: Texture;
  pointer: Pointer;
}) {
  const material = useRef<ShaderMaterial>(null);
  const shaders = useMemo(() => buildShaders(effect), [effect]);

  const uniforms = useMemo(() => {
    texture.colorSpace = SRGBColorSpace;
    return {
      uTexture: { value: texture },
      uTime: { value: 0 },
      uHover: { value: 0 },
      uHoverTime: { value: 0 },
      uMouse: { value: new Vector2(0.5, 0.5) },
      uVelocity: { value: new Vector2() },
      uRepeat: { value: new Vector2(1, 1) },
      uAspect: { value: 1 },
    };
  }, [texture]);

  /* Input state kept between frames — plain refs, no React renders. */
  const last = useRef(new Vector2(0.5, 0.5));
  const raw = useRef(new Vector2());
  const enteredAt = useRef(0);
  const wasHover = useRef(0);

  useFrame((state, delta) => {
    const u = material.current?.uniforms;
    if (!u || delta <= 0) return;
    const t = state.clock.elapsedTime;
    u.uTime.value = t;

    /* Hover: ease toward 0/1. Enter time: for the shockwave. */
    u.uHover.value += (pointer.hover - u.uHover.value) * Math.min(1, delta * 5);
    if (pointer.hover && !wasHover.current) enteredAt.current = t;
    wasHover.current = pointer.hover;
    u.uHoverTime.value = t - enteredAt.current;

    /* Velocity: how far the cursor moved this frame ÷ the frame time,
     * then eased so it builds up and decays like something with mass. */
    raw.current
      .copy(pointer.texUv)
      .sub(last.current)
      .divideScalar(delta)
      .multiplyScalar(pointer.hover);
    last.current.copy(pointer.texUv);
    (u.uVelocity.value as Vector2).lerp(raw.current, Math.min(1, delta * 6));

    (u.uMouse.value as Vector2).lerp(pointer.texUv, Math.min(1, delta * 8));
    (u.uRepeat.value as Vector2).copy(pointer.repeat);
    u.uAspect.value = pointer.aspect;
  });

  return (
    <shaderMaterial
      /* New effect = new program; the key forces a fresh material. */
      key={effect.id}
      ref={material}
      uniforms={uniforms}
      vertexShader={shaders.vertexShader}
      fragmentShader={shaders.fragmentShader}
    />
  );
}
