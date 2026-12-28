import { type RefObject, useEffect, useMemo } from "react";
import { Vector2 } from "three";

/* Where the cursor is on an image, in the same UV space the texture uses.
 *
 * One plain object, mutated in place — never React state. Shaders read it
 * every frame (60×/s); a setState per mousemove would re-render for
 * nothing. Same idea as rotating the mesh through a ref in Step 1.
 *
 *   uv     — cursor over the <img> box: (0,0) bottom-left … (1,1) top-right
 *   texUv  — the same point in texture space, after the cover crop.
 *            The plane only shows the middle part of the texture (Step 5),
 *            so box UV 0.5 is texture UV 0.5, but box UV 0 is texture
 *            UV `offset`, not 0.
 *   repeat — the crop, written by the plane each time it measures
 *   aspect — box width / height, also written by the plane; lets shaders
 *            draw true circles on any box shape
 *   hover  — 1 while the cursor is over the image, else 0
 */
export type Pointer = {
  uv: Vector2;
  texUv: Vector2;
  repeat: Vector2;
  aspect: number;
  hover: number;
};

export function usePointerUv(
  el: RefObject<HTMLElement | null>,
  enabled: boolean,
): Pointer {
  const pointer = useMemo<Pointer>(
    () => ({
      uv: new Vector2(0.5, 0.5),
      texUv: new Vector2(0.5, 0.5),
      repeat: new Vector2(1, 1),
      aspect: 1,
      hover: 0,
    }),
    [],
  );

  useEffect(() => {
    if (!enabled) return;
    const target = el.current;
    if (!target) return;

    /* The <img> is at opacity 0 but still receives pointer events — and
     * the canvas is pointer-events: none — so the browser tells us. */
    const onMove = (e: PointerEvent) => {
      const rect = target.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = 1 - (e.clientY - rect.top) / rect.height; // flip: UV y goes up
      pointer.uv.set(x, y);
      const r = pointer.repeat;
      pointer.texUv.set(x * r.x + (1 - r.x) / 2, y * r.y + (1 - r.y) / 2);
    };
    const onEnter = () => (pointer.hover = 1);
    const onLeave = () => (pointer.hover = 0);

    target.addEventListener("pointermove", onMove);
    target.addEventListener("pointerenter", onEnter);
    target.addEventListener("pointerleave", onLeave);
    return () => {
      target.removeEventListener("pointermove", onMove);
      target.removeEventListener("pointerenter", onEnter);
      target.removeEventListener("pointerleave", onLeave);
    };
  }, [el, enabled, pointer]);

  return pointer;
}
