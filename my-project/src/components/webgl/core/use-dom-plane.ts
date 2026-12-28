import { useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useEffect, useLayoutEffect, useRef } from "react";
import type { Mesh } from "three";

type Bounds = { x: number; y: number; width: number; height: number };

/* From Steps 2–3, as a hook. Keeps `mesh` covering `target`:
 *  - measures in document coordinates on mount and on resize (rare)
 *  - every frame subtracts the scroll and converts px → world units
 *
 * `onMeasure` runs after each measurement with the fresh rect — the place
 * for work that depends on the element's size (Step 5: cropping the
 * texture to object-fit: cover). */
export function useDomPlane(
  target: RefObject<HTMLElement | null>,
  mesh: RefObject<Mesh | null>,
  onMeasure?: (rect: DOMRect) => void,
) {
  const size = useThree((s) => s.size);
  const viewport = useThree((s) => s.viewport);
  const bounds = useRef<Bounds>({ x: 0, y: 0, width: 0, height: 0 });

  /* Latest callback without re-running the effect when it changes. */
  const onMeasureRef = useRef(onMeasure);
  useEffect(() => {
    onMeasureRef.current = onMeasure;
  });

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
      onMeasureRef.current?.(rect);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    observer.observe(document.body);

    /* Step 6: a box can MOVE without anything resizing — remove a card
     * and its neighbours slide over, same sizes, same page height. So we
     * also re-measure when elements are added or removed, batched to one
     * measurement per frame however many changes land at once. */
    let queued = 0;
    const mutations = new MutationObserver(() => {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        measure();
      });
    });
    mutations.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      mutations.disconnect();
      cancelAnimationFrame(queued);
    };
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
}
