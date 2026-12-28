"use client";

import { useState } from "react";
import { WebglProvider } from "./core/webgl-provider";
import { WebglImage } from "./webgl-image";

/* STEP 6 — <WebglImage> anywhere.
 *
 * Compare with Step 5: no refs array, no planes listed inside <Canvas>,
 * no Suspense. The page just writes <WebglImage> where an <img> would go —
 * even deep inside other components — and each one teleports its own
 * plane into the shared canvas. Add and remove cards to watch planes
 * appear and disappear with their components. */

const POOL = [
  { src: "/Images/vesper-dusk.png", alt: "Dusk landscape" },
  { src: "/Images/conduit-garden.png", alt: "Garden" },
  { src: "/Images/nodeq-tulip.png", alt: "Tulip" },
  { src: "/Images/wellness-bloom.png", alt: "Bloom" },
  { src: "/Images/motion-island.png", alt: "Island" },
];

/* An ordinary card component. It has no idea a canvas exists. */
function Card({
  src,
  alt,
  webgl,
  onRemove,
}: {
  src: string;
  alt: string;
  webgl: boolean;
  onRemove: () => void;
}) {
  return (
    <figure className="flex flex-col gap-3">
      <WebglImage
        src={src}
        alt={alt}
        webgl={webgl}
        className="aspect-[4/5] w-full object-cover"
      />
      <figcaption className="text-muted-foreground flex items-center justify-between text-sm">
        {alt}
        <button
          type="button"
          onClick={onRemove}
          className="hover:text-foreground relative transition-colors duration-150 after:absolute after:-inset-3"
        >
          Remove
        </button>
      </figcaption>
    </figure>
  );
}

export default function Step06() {
  const [webgl, setWebgl] = useState(true);
  const [cards, setCards] = useState([0, 1, 2]);
  const nextId = cards.length ? Math.max(...cards) + 1 : 0;

  return (
    <WebglProvider>
      <div className="relative mx-auto flex max-w-4xl flex-col gap-16 px-6 py-24">
        <div className="flex max-w-xl flex-col gap-3">
          <span className="text-muted-foreground text-caption">
            WebGL × DOM · Step 6
          </span>
          <h1 className="text-display text-balance">
            &lt;WebglImage&gt; anywhere
          </h1>
          <p className="text-muted-foreground text-body text-pretty">
            Each card writes a WebglImage like a normal image. The image sends
            its own plane into the shared canvas. Add or remove cards: planes
            come and go with them, and the others reflow and stay aligned.
          </p>
        </div>

        <WebglImage
          src="/Images/vesper-dusk.png"
          alt="Dusk landscape"
          webgl={webgl}
          className="aspect-[16/9] w-full object-cover"
        />

        <div className="grid gap-8 sm:grid-cols-2 md:grid-cols-3">
          {cards.map((id) => {
            const img = POOL[id % POOL.length];
            return (
              <Card
                key={id}
                {...img}
                webgl={webgl}
                onRemove={() => setCards((c) => c.filter((x) => x !== id))}
              />
            );
          })}
        </div>

        <div className="h-[40vh]" />
      </div>

      <div className="fixed top-4 right-4 z-10 flex gap-2">
        <button
          type="button"
          onClick={() => setCards((c) => [...c, nextId])}
          className="bg-foreground text-background h-10 rounded-full px-4 text-sm font-medium transition-[scale] duration-150 active:scale-[0.96]"
        >
          Add card
        </button>
        <button
          type="button"
          onClick={() => setWebgl((w) => !w)}
          aria-pressed={webgl}
          className="bg-foreground text-background h-10 rounded-full px-4 text-sm font-medium transition-[scale] duration-150 active:scale-[0.96]"
        >
          WebGL {webgl ? "on" : "off"}
        </button>
      </div>
    </WebglProvider>
  );
}
