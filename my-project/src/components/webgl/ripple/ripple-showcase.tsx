"use client";

import { WebglProvider } from "../core/webgl-provider";
import { RippleBeforeAfter } from "./ripple-before-after";
import { RippleGallery } from "./ripple-gallery";

/* /webgl/effects/ripple — components built on one water simulation
 * (ripple-surface.tsx), each as a full desktop section for a hypothetical
 * brand. One shared canvas draws them all. */

/* Wikimedia Commons photographers (public/webgl/ripple/credits.json has the
 * links and licenses). */
const CREDITS = [
  "Nir gurung",
  "OKJaguar",
  "Steffen Mokosch",
  "Александр Байдуков",
  "U.S. Department of Agriculture",
];

export default function RippleShowcase() {
  return (
    <WebglProvider>
      <RippleBeforeAfter />
      <RippleGallery />
      <p className="text-muted-foreground mx-auto max-w-6xl px-12 pt-10 pb-4 text-xs text-pretty">
        Photos from Wikimedia Commons: {CREDITS.join(", ")} (CC BY-SA 4.0 and
        CC0). Brands are fictional.
      </p>
    </WebglProvider>
  );
}
