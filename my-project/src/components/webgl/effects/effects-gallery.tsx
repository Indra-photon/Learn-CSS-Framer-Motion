"use client";

import { useState } from "react";
import { WebglProvider } from "../core/webgl-provider";
import { WebglImage } from "../webgl-image";
import { EffectMaterial } from "./effect-material";
import { EFFECTS } from "./library";

/* Every effect in the library on its own image. Hover to trigger; the
 * card says which physical idea drives it. No <section>: globals.css
 * styles every section as a full-height grid. */

const IMAGES = [
  "/Images/conduit-garden.png",
  "/Images/vesper-dusk.png",
  "/Images/nodeq-tulip.png",
  "/Images/wellness-bloom.png",
  "/Images/motion-island.png",
];

export default function EffectsGallery() {
  const [webgl, setWebgl] = useState(true);

  return (
    <WebglProvider>
      <div className="relative mx-auto flex max-w-6xl flex-col gap-16 px-6 py-24">
        <div className="flex max-w-2xl flex-col gap-3">
          <span className="text-muted-foreground text-caption tabular-nums">
            WebGL × DOM · {EFFECTS.length} effects
          </span>
          <h1 className="text-display text-balance">Physics on images</h1>
          <p className="text-muted-foreground text-body text-pretty">
            Each image runs one shader built on a real idea from optics or
            physics — refraction, interference, scattering, inertia. Hover to
            trigger it; some respond to how fast you move.
          </p>
        </div>

        <div className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {EFFECTS.map((effect, i) => (
            <figure key={effect.id} className="flex flex-col gap-3">
              <WebglImage
                src={IMAGES[i % IMAGES.length]}
                alt={effect.name}
                webgl={webgl}
                segments={effect.segments ?? 1}
                material={(texture, pointer) => (
                  <EffectMaterial
                    effect={effect}
                    texture={texture}
                    pointer={pointer}
                  />
                )}
                className="aspect-[4/5] w-full object-cover"
              />
              <figcaption className="flex flex-col gap-1">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-sm font-medium">{effect.name}</span>
                  <span className="text-muted-foreground font-mono text-xs tabular-nums">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </span>
                <span className="text-muted-foreground text-caption text-pretty">
                  {effect.physics}
                  {effect.rest && ` At rest: ${effect.rest.toLowerCase()}.`}
                </span>
              </figcaption>
            </figure>
          ))}
        </div>

        <div className="h-[30vh]" />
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
