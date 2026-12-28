"use client";

import { useState } from "react";
import { WebglProvider } from "./core/webgl-provider";
import { RippleMaterial } from "./materials/ripple-material";
import { WebglImage } from "./webgl-image";

/* STEP 7 — shaders.
 * Same <WebglImage>, now with a `material` prop. The first image keeps the
 * default material for comparison; the rest run RippleMaterial.
 * `segments` gives the vertex shader enough points to bend smoothly:
 * 1 segment = 4 points (only corners move), 48 = 49 × 49 points. */

const ripple = (
  texture: Parameters<typeof RippleMaterial>[0]["texture"],
  pointer: Parameters<typeof RippleMaterial>[0]["pointer"],
) => <RippleMaterial texture={texture} pointer={pointer} />;

export default function Step07() {
  const [webgl, setWebgl] = useState(true);

  return (
    <WebglProvider>
      <div className="relative mx-auto flex max-w-4xl flex-col gap-16 px-6 py-24">
        <div className="flex max-w-xl flex-col gap-3">
          <span className="text-muted-foreground text-caption">
            WebGL × DOM · Step 7
          </span>
          <h1 className="text-display text-balance">Shaders</h1>
          <p className="text-muted-foreground text-body text-pretty">
            Hover the images. A vertex shader lifts ripples out of the surface
            around your cursor; a fragment shader splits the colours along them.
            The first image is the plain material, for comparison.
          </p>
        </div>

        <figure className="flex flex-col gap-3">
          <WebglImage
            src="/Images/vesper-dusk.png"
            alt="Dusk landscape"
            webgl={webgl}
            className="aspect-[16/9] w-full object-cover"
          />
          <figcaption className="text-muted-foreground text-caption">
            Default material: hover does nothing
          </figcaption>
        </figure>

        <div className="grid gap-8 md:grid-cols-2">
          {[
            { src: "/Images/conduit-garden.png", alt: "Garden" },
            { src: "/Images/nodeq-tulip.png", alt: "Tulip" },
          ].map((img) => (
            <figure key={img.src} className="flex flex-col gap-3">
              <WebglImage
                {...img}
                webgl={webgl}
                segments={48}
                material={ripple}
                className="aspect-[4/5] w-full object-cover"
              />
              <figcaption className="text-muted-foreground text-caption">
                RippleMaterial, 48 segments: hover me
              </figcaption>
            </figure>
          ))}
        </div>

        <figure className="flex flex-col gap-3">
          <WebglImage
            src="/Images/wellness-bloom.png"
            alt="Bloom"
            webgl={webgl}
            segments={48}
            material={ripple}
            className="aspect-[21/9] w-full object-cover"
          />
          <figcaption className="text-muted-foreground text-caption">
            Same material on a wide crop: the cursor maps through the crop
          </figcaption>
        </figure>

        <div className="h-[40vh]" />
      </div>

      <button
        type="button"
        onClick={() => setWebgl((w) => !w)}
        aria-pressed={webgl}
        className="bg-foreground text-background fixed top-4 right-4 z-10 h-10 rounded-full px-4 text-sm font-medium transition-[scale] duration-150 active:scale-[0.96]"
      >
        WebGL {webgl ? "on" : "off"}
      </button>
    </WebglProvider>
  );
}
