import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

import { SmokeCanvas } from "./smoke-canvas";
import { fallbackStyle, settingsOf } from "./smoke-config";
import type { SmokeOptions } from "./smoke-config";

/* ─────────────────────────────────────────────────────────────────────────
 * SMOKE · SERVER · a soft cloud of colour that follows the pointer round
 * a card, trailing a little behind it and curling like smoke.
 *
 * It is made for a card in a row of cards: a stat, a feature, a plan.
 * At rest the card is plain. Point at it and the cloud comes in under
 * the pointer (`variant="cloud"`), or the whole card fills with your
 * colour and the cloud is a pale gap in it (`variant="flood"`).
 *
 * This file is the box and your content, rendered on the server: no
 * JavaScript of its own. The moving picture is one canvas behind the
 * content, drawn on the client by smoke-canvas.tsx.
 *
 *   <Smoke className="rounded-2xl p-6" variant="flood">
 *     <p className="text-5xl group-data-[shown=true]/smoke:text-white">
 *       96%
 *     </p>
 *   </Smoke>
 *
 * The box is a named group, `group/smoke`, and carries `data-shown` while
 * the smoke is in, so what is inside can change with it:
 * `group-data-[shown=true]/smoke:text-white` turns text white as a flood
 * comes in. Use that and not `group-hover`: on a touch screen and with
 * keyboard focus the smoke shows without a hover.
 *
 * Read DESIGN.md (same folder) before tuning: it lists every value, why
 * it is what it is, and what breaks if it changes.
 *
 * Files:
 *   smoke.tsx          this one: server, the box and your content
 *   smoke-canvas.tsx   client: the canvas and the engine's lifetime
 *   smoke-engine.ts    the shader, the pointer, the frame loop
 *   smoke-config.ts    the two looks, the cloud's trail, every default
 *   DESIGN.md          how it is designed, and the rules to keep
 * ───────────────────────────────────────────────────────────────────────── */

export interface SmokeProps
  extends SmokeOptions, Omit<ComponentProps<"div">, "color"> {}

export const Smoke = ({
  accent,
  children,
  className,
  color,
  grain,
  paper,
  paused,
  reveal,
  size,
  speed,
  strength,
  variant,
  within,
  ...props
}: SmokeProps) => {
  const settings = settingsOf({
    accent,
    color,
    grain,
    paper,
    paused,
    reveal,
    size,
    speed,
    strength,
    variant,
    within,
  });
  return (
    // `isolate` keeps the canvas (-z-10) above this box's own background
    // and under everything inside it, with no wrapper round your content.
    <div
      className={cn(
        "group/smoke bg-background relative isolate overflow-hidden",
        className
      )}
      data-reveal={settings.reveal}
      data-slot="smoke"
      data-variant={settings.variant}
      {...props}
    >
      <SmokeCanvas className="peer" settings={settings} />
      {/* Without WebGL: a still picture of it, in CSS, when it is always on.
          A hover one stays plain: nothing says when it is pointed at. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 hidden opacity-0 transition-opacity duration-300 ease-out group-data-[reveal=always]/smoke:opacity-100 peer-data-[smoke=off]:block motion-reduce:transition-none"
      >
        <div className="absolute inset-0" style={fallbackStyle(settings)} />
      </div>
      {children}
    </div>
  );
};

export default Smoke;
