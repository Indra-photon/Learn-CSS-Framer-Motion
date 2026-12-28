"use client";

import { useTexture } from "@react-three/drei";
import {
  type ComponentProps,
  type ReactNode,
  type RefObject,
  useRef,
} from "react";
import type { Mesh, Texture } from "three";
import { cover, cropUvs } from "./core/cover";
import { useDomPlane } from "./core/use-dom-plane";
import { type Pointer, usePointerUv } from "./core/use-pointer-uv";
import { webglTeleport } from "./core/webgl-provider";

/* Step 7: a material is now a prop. Given the texture and the live
 * pointer, return any material — this is where every effect plugs in. */
type MaterialFn = (texture: Texture, pointer: Pointer) => ReactNode;

/* Lives inside the canvas (it arrives through the teleport). */
function ImagePlane({
  target,
  src,
  segments,
  pointer,
  material,
}: {
  target: RefObject<HTMLImageElement | null>;
  src: string;
  segments: number;
  pointer: Pointer;
  material?: MaterialFn;
}) {
  const mesh = useRef<Mesh>(null);
  const texture = useTexture(src);

  useDomPlane(target, mesh, (rect) => {
    const m = mesh.current;
    if (!m) return;
    const image = texture.image as HTMLImageElement;
    const { repeatU, repeatV } = cover(
      rect.width / rect.height,
      image.width / image.height,
    );
    cropUvs(m.geometry, segments, repeatU, repeatV);
    /* The pointer needs the crop too, to map box UV → texture UV. */
    pointer.repeat.set(repeatU, repeatV);
    pointer.aspect = rect.width / rect.height;
  });

  return (
    <mesh ref={mesh}>
      <planeGeometry args={[1, 1, segments, segments]} />
      {material ? (
        material(texture, pointer)
      ) : (
        <meshBasicMaterial map={texture} />
      )}
    </mesh>
  );
}

/* Use it like an <img>, anywhere inside <WebglProvider>.
 *
 * It renders two things from one place:
 *   - the real <img> right here in the page (layout, alt, events)
 *   - its plane, sent into the canvas through the teleport
 * Both share one ref, so the plane always knows which box to cover. */
export function WebglImage({
  src,
  alt,
  webgl = true,
  segments = 1,
  material,
  style,
  ...rest
}: {
  src: string;
  alt: string;
  webgl?: boolean;
  segments?: number;
  material?: MaterialFn;
} & Omit<ComponentProps<"img">, "src" | "alt" | "ref">) {
  const el = useRef<HTMLImageElement>(null);
  const pointer = usePointerUv(el, webgl);

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- the plane must measure a plain <img> */}
      <img
        ref={el}
        src={src}
        alt={alt}
        style={{ ...style, opacity: webgl ? 0 : 1 }}
        {...rest}
      />
      {webgl && (
        <webglTeleport.In>
          <ImagePlane
            target={el}
            src={src}
            segments={segments}
            pointer={pointer}
            material={material}
          />
        </webglTeleport.In>
      )}
    </>
  );
}
