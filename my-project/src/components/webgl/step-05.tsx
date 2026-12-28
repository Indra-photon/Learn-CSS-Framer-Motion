"use client";

import { useTexture } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { type RefObject, Suspense, useRef, useState } from "react";
import type { BufferGeometry, Mesh } from "three";
import { MotionFrameloop } from "./core/motion-frameloop";
import { SmoothScroll } from "./core/smooth-scroll";
import { useDomPlane } from "./core/use-dom-plane";

/* STEP 5 — real images as textures.
 *
 * The <img> stays in the page: it holds the layout, the alt text, the
 * hover, the right-click "save image". We only set opacity: 0. A plane
 * on the canvas draws the same picture as a texture in its place — and
 * once it's a texture, a shader can do anything to it (Step 7).
 *
 * The new problem is object-fit: cover. CSS crops the image to fill the
 * box; a texture stretched over a plane would squash instead. So we crop
 * through the UVs:
 *
 *   UV = which point of the texture each corner of the plane shows.
 *   (0,0) bottom-left … (1,1) top-right = the whole image.
 *
 *   Box wider than the image → show less height:
 *     repeatV = imageAspect / boxAspect   (e.g. 0.6 = middle 60%)
 *   Box taller than the image → show less width:
 *     repeatU = boxAspect / imageAspect
 *   offset = (1 − repeat) / 2   → keep the crop centred
 */

function cover(boxAspect: number, imageAspect: number) {
  let repeatU = 1;
  let repeatV = 1;
  if (boxAspect > imageAspect) repeatV = imageAspect / boxAspect;
  else repeatU = boxAspect / imageAspect;
  return { repeatU, repeatV };
}

/* A 1×1 plane has 4 vertices; rewrite their UVs to the cropped window. */
function cropUvs(geometry: BufferGeometry, repeatU: number, repeatV: number) {
  const uv = geometry.attributes.uv;
  const offsetU = (1 - repeatU) / 2;
  const offsetV = (1 - repeatV) / 2;
  const corners = [
    [0, 1], // top-left
    [1, 1], // top-right
    [0, 0], // bottom-left
    [1, 0], // bottom-right
  ];
  corners.forEach(([u, v], i) =>
    uv.setXY(i, u * repeatU + offsetU, v * repeatV + offsetV),
  );
  uv.needsUpdate = true; // tell three.js to re-upload the UVs to the GPU
}

function ImagePlane({
  target,
  src,
}: {
  target: RefObject<HTMLImageElement | null>;
  src: string;
}) {
  const mesh = useRef<Mesh>(null);
  /* useTexture loads the image and *suspends* until it's ready — hence
   * the <Suspense> around each plane below. */
  const texture = useTexture(src);

  useDomPlane(target, mesh, (rect) => {
    const m = mesh.current;
    if (!m) return;
    const image = texture.image as HTMLImageElement;
    const { repeatU, repeatV } = cover(
      rect.width / rect.height,
      image.width / image.height,
    );
    cropUvs(m.geometry, repeatU, repeatV);
  });

  return (
    <mesh ref={mesh}>
      <planeGeometry args={[1, 1]} />
      {/* The texture becomes the surface colour. R3F marks it sRGB, so
       * colours match the <img> exactly. */}
      <meshBasicMaterial map={texture} />
    </mesh>
  );
}

const IMAGES = [
  {
    src: "/Images/vesper-dusk.png",
    alt: "Dusk landscape",
    box: "aspect-[16/9] w-full",
  },
  {
    src: "/Images/conduit-garden.png",
    alt: "Garden",
    box: "aspect-[4/5] w-full",
  },
  {
    src: "/Images/nodeq-tulip.png",
    alt: "Tulip",
    box: "aspect-[4/5] w-full md:mt-32",
  },
  {
    src: "/Images/wellness-bloom.png",
    alt: "Bloom",
    box: "aspect-[21/9] w-full",
  },
];

export default function Step05() {
  const [webgl, setWebgl] = useState(true);
  const refs = [
    useRef<HTMLImageElement>(null),
    useRef<HTMLImageElement>(null),
    useRef<HTMLImageElement>(null),
    useRef<HTMLImageElement>(null),
  ];

  const image = (i: number) => (
    <figure className="flex flex-col gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element -- the plane must measure a plain <img> */}
      <img
        ref={refs[i]}
        src={IMAGES[i].src}
        alt={IMAGES[i].alt}
        className={`${IMAGES[i].box} object-cover`}
        style={{ opacity: webgl ? 0 : 1 }}
      />
      <figcaption className="text-muted-foreground text-caption">
        {IMAGES[i].box.split(" ")[0].replace("aspect-", "")} · object-cover
      </figcaption>
    </figure>
  );

  return (
    <SmoothScroll>
      <Canvas
        frameloop="never"
        style={{ position: "fixed", inset: 0, pointerEvents: "none" }}
      >
        <MotionFrameloop />
        {webgl &&
          IMAGES.map((img, i) => (
            <Suspense key={img.src} fallback={null}>
              <ImagePlane target={refs[i]} src={img.src} />
            </Suspense>
          ))}
      </Canvas>

      <div className="relative mx-auto flex max-w-4xl flex-col gap-24 px-6 py-24">
        <div className="flex max-w-xl flex-col gap-3">
          <span className="text-muted-foreground text-caption">
            WebGL × DOM · Step 5
          </span>
          <h1 className="text-display text-balance">Images as textures</h1>
          <p className="text-muted-foreground text-body text-pretty">
            Every picture here is drawn by WebGL. The real &lt;img&gt; is still
            in the page at opacity 0. Toggle WebGL off: the real images appear
            in exactly the same place, cropped exactly the same way.
          </p>
        </div>

        {image(0)}
        <div className="grid gap-8 md:grid-cols-2">
          {image(1)}
          {image(2)}
        </div>
        {image(3)}

        <div className="h-[40vh]" />
      </div>

      <button
        type="button"
        onClick={() => setWebgl((w) => !w)}
        aria-pressed={webgl}
        className="bg-foreground text-background fixed top-4 right-4 z-10 flex flex-col items-start rounded-xl px-4 py-3 text-start text-sm transition-[scale] duration-150 active:scale-[0.96]"
      >
        <span className="font-medium">WebGL {webgl ? "on" : "off"}</span>
        <span className="opacity-60">
          {webgl ? "Planes drawing the images" : "Real <img> elements"}
        </span>
      </button>
    </SmoothScroll>
  );
}
