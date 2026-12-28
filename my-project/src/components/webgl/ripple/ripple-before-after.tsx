"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight02Icon } from "@hugeicons/core-free-icons";
import NumberFlow from "@number-flow/react";
import {
  animate,
  motion,
  type TargetAndTransition,
  useInView,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { type RippleHandle, RippleSurface } from "./ripple-surface";

/* RippleBeforeAfter — before and after, in time: the water arrives faint
 * and a single ripple clears it.
 * Brand: Clearwell, a countertop water filter.
 * The image is a Himalayan waterfall. It pours in at half opacity —
 * washed out, like water you'd hesitate to drink — then a drop lands at
 * the foot of the waterfall and the picture turns solid inside the ring
 * as it spreads. After that, the cursor stirs the water.
 *
 * Layout on pure white, one section tall (--h):
 *   top    — the serif headline across 3/4 of the width
 *   left   — intro, the numbers, the button, sitting on the bottom margin
 *   right  — the spring, flush to the section's right and bottom edges:
 *            half the width, 3/4 of the height
 * Square corners and hairlines throughout; no shadows.
 *
 * ─────────────────────────────────────────────────────────
 * ENTRANCE STORYBOARD (once, when 35% of the section is in view)
 *
 *     0ms   nothing on the right yet
 *     0ms   headline line 1 rises out of its mask   (900ms, ease-out)
 *    90ms   headline line 2 follows
 *   100ms   the spring pours in at 50% opacity: the picture rises from
 *           the bottom with a swaying waterline      (1000ms, ease-out)
 *   450ms   intro fades up 12px                     (600ms)
 *   550ms   stat rows, 90ms apart: hairline draws left → right, then the
 *           numeral counts up and the sentence fades in
 *  1000ms   button fades up 8px                     (500ms)
 *  1300ms   a drop lands at the foot of the waterfall; the picture turns
 *           solid inside the ring as it spreads      (1800ms, ease-out)
 *  3100ms   clear → cursor wake switches on
 *
 * Reduced motion: everything renders in its final state, no ripple.
 * ───────────────────────────────────────────────────────── */

const TIMING = {
  lineStagger: 0.09, // s between headline lines
  intro: 0.45,
  fill: 0.1, // s before the glass starts pouring in
  fillDuration: 1.0,
  clear: 1.3, // s before the drop lands — once the spring is full
  clearDuration: 1.8,
  rows: 0.55,
  rowStagger: 0.09,
  rowContent: 0.12, // number + text, after their row's hairline starts
  button: 1.0,
};
const EASE_OUT = [0.23, 1, 0.32, 1] as const; // ease-out-quint
const EASE_OUT_CUBIC = [0.215, 0.61, 0.355, 1] as const; // the pour
const EASE_OUT_QUAD = [0.25, 0.46, 0.45, 0.94] as const; // the clear ring

/* The water before it clears: this opaque over the white. */
const DIM = 0.5;
/* Where the drop lands: the foot of the waterfall (DOM coordinates). */
const SOURCE: [number, number] = [0.53, 0.61];

const INK = "oklch(0.18 0.01 250)";
const SOFT = "oklch(0.18 0.01 250 / 0.6)";
const LINE = "oklch(0.18 0.01 250 / 0.12)";

/* Set as two lines on purpose: each one is masked and rises on its own. */
const HEADLINE = ["From tap to spring,", "in one pour."];

/* Each claim leads with its number; the unit stays small so the figure
 * reads first. */
const STATS: {
  value: number;
  decimals?: number;
  unit: string;
  text: string;
}[] = [
  { value: 99.6, decimals: 1, unit: "%", text: "of microplastics taken out" },
  { value: 100, unit: "%", text: "of the calcium and magnesium kept in" },
  { value: 40, unit: "sec", text: "to pour a full litre" },
  { value: 4, unit: "months", text: "on a single cartridge" },
];

export function RippleBeforeAfter() {
  /* How full the spring is; it pours in with the headline. MotionValues,
   * not state: Motion animates them and the canvas reads them each frame,
   * so the 3s entrance never re-renders this section. */
  const fill = useMotionValue(0);
  /* The clear ring, 0 → 1 (reaches the farthest corner). */
  const clear = useMotionValue(0);
  /* Entrance finished: the cursor wake is live. */
  const [settled, setSettled] = useState(false);
  const section = useRef<HTMLDivElement>(null);
  const surface = useRef<RippleHandle>(null);
  const reduce = useReducedMotion() ?? false;
  const inView = useInView(section, { once: true, amount: 0.35 });
  const play = inView || reduce;
  /* The water is drawing. The pour waits for it — otherwise a slow
   * image load plays the whole entrance behind the fallback <img>. */
  const [glReady, setGlReady] = useState(false);
  /* Rows whose numeral has started counting, in order. */
  const [counted, setCounted] = useState(0);

  /* Reduced motion: jump straight to the finished state. */
  useEffect(() => {
    if (!reduce) return;
    fill.set(1);
    clear.set(1);
    setSettled(true);
  }, [reduce, fill, clear]);

  useEffect(() => {
    if (!inView || reduce) return;
    const timers = STATS.map((_, i) =>
      window.setTimeout(
        () => setCounted(i + 1),
        (TIMING.rows + i * TIMING.rowStagger + TIMING.rowContent) * 1000,
      ),
    );
    return () => timers.forEach(window.clearTimeout);
  }, [inView, reduce]);

  useEffect(() => {
    if (!inView || !glReady || reduce) return;
    const pour = animate(fill, 1, {
      delay: TIMING.fill,
      duration: TIMING.fillDuration,
      ease: EASE_OUT_CUBIC,
    });

    /* The drop, and the ring it clears. The ring eases out a little
     * ahead of the wave, then the wave catches up at the edges. */
    const drop = window.setTimeout(
      () =>
        surface.current?.drop(SOURCE[0], SOURCE[1], {
          radius: 0.09, // wide and gentle: no white splash
          strength: 0.45,
        }),
      TIMING.clear * 1000,
    );
    const ring = animate(clear, 1, {
      delay: TIMING.clear,
      duration: TIMING.clearDuration,
      ease: EASE_OUT_QUAD,
      onComplete: () => setSettled(true),
    });

    return () => {
      pour.stop();
      window.clearTimeout(drop);
      ring.stop();
    };
  }, [inView, glReady, reduce, fill, clear]);

  /* Entrance props: hidden until `play`, then animate to `shown`.
   * initial={false} under reduced motion = start in the final state. */
  const enter = (
    delay: number,
    hidden: TargetAndTransition,
    shown: TargetAndTransition,
    duration = 0.6,
  ) => ({
    initial: reduce ? false : hidden,
    animate: play ? shown : hidden,
    transition: { duration, ease: EASE_OUT, delay },
  });

  return (
    /* Paint order matters here: the white lives on this NON-positioned
     * wrapper, which paints below the fixed WebGL canvas. Put it on the
     * relative container instead and it would cover the water plane. */
    <div
      role="region"
      aria-label="Clearwell countertop filter"
      className="bg-white"
      style={
        {
          color: INK,
          "--h": "max(760px, min(100svh, 960px))",
        } as CSSProperties
      }
    >
      <div ref={section} className="relative h-[var(--h)] overflow-hidden">
        <h2 className="absolute top-16 left-12 w-3/4 font-serif text-[88px] leading-[0.95] tracking-tight">
          {HEADLINE.map((line, i) => (
            /* The mask. Padding + negative margin give descenders (p, g)
             * room inside it without changing the line spacing. */
            <span
              key={line}
              className="-mb-[0.12em] block overflow-hidden pb-[0.12em]"
            >
              <motion.span
                className="block"
                {...enter(
                  i * TIMING.lineStagger,
                  { y: "105%" },
                  { y: "0%" },
                  0.9,
                )}
              >
                {line}
              </motion.span>
            </span>
          ))}
        </h2>

        {/* ── Left: story, numbers, action ─────────────────────── */}
        <div className="absolute bottom-16 left-12 flex w-[calc(50%-8rem)] max-w-[34rem] flex-col gap-10">
          <motion.p
            className="text-lg leading-relaxed text-pretty"
            style={{ color: SOFT }}
            {...enter(
              TIMING.intro,
              { opacity: 0, y: 12 },
              { opacity: 1, y: 0 },
            )}
          >
            A filter that sits on the counter and cleans water as you pour. No
            plumbing, no installation.
          </motion.p>

          <ul className="relative flex flex-col">
            {/* Top hairline draws first, with the first row. */}
            <Hairline
              className="top-0"
              {...enter(TIMING.rows, { scaleX: 0 }, { scaleX: 1 }, 0.7)}
            />
            {STATS.map((s, i) => {
              const at = TIMING.rows + i * TIMING.rowStagger;
              return (
                <li
                  key={s.text}
                  className="relative grid grid-cols-[10rem_1fr] items-baseline gap-6 py-4"
                >
                  <motion.span
                    className="flex items-baseline gap-1.5"
                    {...enter(
                      at + TIMING.rowContent,
                      { opacity: 0, y: 8 },
                      { opacity: 1, y: 0 },
                    )}
                  >
                    <span className="font-serif text-[44px] leading-none tabular-nums">
                      <NumberFlow
                        value={reduce || i < counted ? s.value : 0}
                        format={{
                          minimumFractionDigits: s.decimals ?? 0,
                          maximumFractionDigits: s.decimals ?? 0,
                        }}
                      />
                    </span>
                    <span className="text-sm" style={{ color: SOFT }}>
                      {s.unit}
                    </span>
                  </motion.span>
                  <motion.span
                    className="text-[15px] leading-snug text-pretty"
                    {...enter(
                      at + TIMING.rowContent + 0.05,
                      { opacity: 0, y: 8 },
                      { opacity: 1, y: 0 },
                    )}
                  >
                    {s.text}
                  </motion.span>
                  <Hairline
                    className="bottom-0"
                    {...enter(at, { scaleX: 0 }, { scaleX: 1 }, 0.7)}
                  />
                </li>
              );
            })}
          </ul>

          <motion.a
            href="#"
            className="flex h-14 w-fit items-center gap-3 px-7 text-[15px] font-medium text-white transition-[opacity] duration-150 hover:opacity-90"
            style={{ backgroundColor: INK }}
            whileTap={{ scale: 0.96 }}
            {...enter(
              TIMING.button,
              { opacity: 0, y: 8 },
              { opacity: 1, y: 0 },
              0.5,
            )}
          >
            Shop the filter
            <HugeiconsIcon
              icon={ArrowRight02Icon}
              size={18}
              strokeWidth={1.5}
            />
          </motion.a>
        </div>

        {/* ── Right: the spring, edge to edge ──────────────────── */}
        <RippleSurface
          ref={surface}
          images={["/webgl/ripple/himalaya-spring.jpg"]}
          alt="A Himalayan waterfall spilling over mossy boulders into a clear pool"
          fill={fill}
          dim={settled ? 1 : DIM}
          clear={clear}
          clearFrom={SOURCE}
          focus={[0.5, 0.5]}
          onReady={() => setGlReady(true)}
          wake={settled ? 0.6 : 0}
          splash={false}
          damping={0.982}
          refraction={0.09}
          className="absolute right-0 bottom-0 h-3/4 w-1/2"
        />
      </div>
    </div>
  );
}

/* A 1px rule that draws itself left → right. scaleX is a transform, so
 * it animates on the compositor — no layout work. */
function Hairline({
  className,
  ...motionProps
}: { className: string } & React.ComponentProps<typeof motion.span>) {
  return (
    <motion.span
      aria-hidden
      className={`absolute inset-x-0 h-px origin-left ${className}`}
      style={{ backgroundColor: LINE }}
      {...motionProps}
    />
  );
}
