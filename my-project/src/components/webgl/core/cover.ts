import type { BufferGeometry } from "three";

/* From Step 5: object-fit: cover through the UVs. */
export function cover(boxAspect: number, imageAspect: number) {
  let repeatU = 1;
  let repeatV = 1;
  if (boxAspect > imageAspect) repeatV = imageAspect / boxAspect;
  else repeatU = boxAspect / imageAspect;
  return { repeatU, repeatV };
}

/* Rewrites the UVs of a plane with `segments` × `segments` cells to the
 * cropped window. Step 5 had 1 segment (4 corners); shaders that bend the
 * plane need more vertices, so this walks the whole grid. */
export function cropUvs(
  geometry: BufferGeometry,
  segments: number,
  repeatU: number,
  repeatV: number,
) {
  const uv = geometry.attributes.uv;
  const offsetU = (1 - repeatU) / 2;
  const offsetV = (1 - repeatV) / 2;
  for (let iy = 0; iy <= segments; iy++) {
    for (let ix = 0; ix <= segments; ix++) {
      const u = ix / segments;
      const v = 1 - iy / segments; // rows go top → bottom
      uv.setXY(
        iy * (segments + 1) + ix,
        u * repeatU + offsetU,
        v * repeatV + offsetV,
      );
    }
  }
  uv.needsUpdate = true;
}
