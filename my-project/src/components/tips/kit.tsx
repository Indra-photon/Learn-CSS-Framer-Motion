"use client";

import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useLayoutEffect, useState, type ReactNode } from "react";

/* ─────────────────────────────────────────────────────────
 * TIPS KIT · the shared pieces of every tip video.
 * Ported from craftUI Pro's prototype explainers, so the series looks
 * like the posts that came before it.
 *
 *   Stage      a 1920 × 1080 light stage scaled to the window, for a
 *              16:9 screen recording, with a way back to all the tips
 *   useStage   plays a timeline once on load (800ms of stillness first,
 *              so a recording starts on a clean frame); R replays
 *   stages     a timeline's beat names → their index, for `stage >= S.x`
 *   Caption    one line at the top, sliding between beats
 *   CodeBox    the fix as a diff: removed lines red, added lines blue
 *
 * Every tip keeps a storyboard comment and a TIMELINE at its top; PACE
 * stretches beats and animations together.
 * ───────────────────────────────────────────────────────── */

export const STAGE = { w: 1920, h: 1080 };

export const COLORS = {
  canvas: "#fafafa",
  red: "#dc2626", //   before, wrong
  green: "#16a34a", // after, right
  blue: "#2563eb", //  the line of code that fixes it
};

export const FONT = {
  sans: "var(--font-geist-sans), system-ui, sans-serif",
  mono: "var(--font-geist-mono), ui-monospace, monospace",
};

export const EASE_OUT = [0.23, 1, 0.32, 1] as const;

/** A CSS cubic-bezier's progress at time x (0–1), by bisection. */
export const cubicY = (curve: readonly number[], x: number) => {
  const [x1 = 0, y1 = 0, x2 = 1, y2 = 1] = curve;
  let lo = 0;
  let hi = 1;
  let t = x;
  for (let i = 0; i < 40; i += 1) {
    t = (lo + hi) / 2;
    const bx = 3 * (1 - t) ** 2 * t * x1 + 3 * (1 - t) * t * t * x2 + t ** 3;
    if (bx < x) lo = t;
    else hi = t;
  }
  return 3 * (1 - t) ** 2 * t * y1 + 3 * (1 - t) * t * t * y2 + t ** 3;
};

/** Timings at a given pace (1 = as written). */
export const motionAt = (pace: number) => ({
  CAPTION: { duration: 0.45 * pace, ease: [0.215, 0.61, 0.355, 1] as const },
  FADE: { duration: 0.35 * pace, ease: EASE_OUT },
  DRAW: { duration: 0.5 * pace, ease: EASE_OUT },
  /** Things moving to where they belong. */
  SHIFT: { type: "spring" as const, bounce: 0, visualDuration: 0.6 * pace },
});

/* ── Playback ─────────────────────────────────────────────── */

export type Timeline = readonly (readonly [string, number])[];

export const stages = <T extends Timeline>(timeline: T) =>
  Object.fromEntries(timeline.map(([name], index) => [name, index])) as Record<T[number][0], number>;

export const useStage = (timeline: Timeline, pace: number) => {
  const [stage, setStage] = useState(0);
  const [run, setRun] = useState(0);
  useEffect(() => {
    setStage(0);
    const timers = timeline.map(([, at], index) => window.setTimeout(() => setStage(index), at * pace + 800));
    return () => timers.forEach(window.clearTimeout);
  }, [pace, run, timeline]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "r" || event.key === "R") setRun((value) => value + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return { stage, run };
};

/* ── The stage ────────────────────────────────────────────── */

export function Stage({ children, hint }: { children: ReactNode; hint: boolean }) {
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const fit = () => setScale(Math.min(window.innerWidth / STAGE.w, window.innerHeight / STAGE.h));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  return (
    <div
      className="fixed inset-0 overflow-hidden antialiased"
      style={{ background: COLORS.canvas, fontFamily: FONT.sans }}
    >
      <div
        className="absolute top-1/2 left-1/2"
        style={{ width: STAGE.w, height: STAGE.h, transform: `translate(-50%, -50%) scale(${scale})` }}
      >
        {children}
      </div>
      {/* Only before it starts and once it ends, so it stays out of the
          take. Hidden, it's inert: no clicks, no focus. */}
      <motion.div
        inert={!hint}
        initial={false}
        animate={{ opacity: hint ? 1 : 0 }}
        transition={{ duration: 0.2, ease: EASE_OUT }}
        className="fixed right-4 bottom-4 flex items-center gap-4"
      >
        <span aria-hidden className="text-xs text-neutral-400">
          R to replay
        </span>
        {/* The icon side is 2px tighter: its box carries air of its own. */}
        <Link
          href="/"
          className="flex h-9 items-center gap-1.5 rounded-full bg-white pr-4 pl-3 text-sm text-neutral-900 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_1px_2px_rgb(0_0_0/0.05)] transition-[background-color,scale] duration-150 ease-out hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 active:scale-[0.97]"
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} size={16} strokeWidth={2} />
          All tips
        </Link>
      </motion.div>
    </div>
  );
}

export function Caption({ text, pace }: { text: string; pace: number }) {
  return (
    <div className="relative h-16 w-full overflow-hidden text-center text-[48px] font-normal tracking-tight text-neutral-950">
      <AnimatePresence initial={false} mode="popLayout">
        {text ? (
          <motion.p
            key={text}
            className="absolute inset-x-0"
            initial={{ opacity: 0, y: 24, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -24, filter: "blur(6px)" }}
            transition={motionAt(pace).CAPTION}
          >
            {text}
          </motion.p>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export type CodeLine = { kind: "same" | "remove" | "add"; text: string };

/** The fix as a diff. Removed lines show at once; added lines open after. */
export function CodeBox({ lines, show, pace }: { lines: CodeLine[]; show: boolean; pace: number }) {
  const M = motionAt(pace);
  return (
    <motion.div
      initial={false}
      animate={{ opacity: show ? 1 : 0, y: show ? 0 : 16 }}
      transition={M.FADE}
      className="overflow-hidden rounded-3xl bg-white py-6 text-[28px] leading-[48px] text-neutral-500 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-16px_rgb(0_0_0/0.12)]"
      style={{ fontFamily: FONT.mono }}
    >
      {lines.map((line, i) => {
        const color = line.kind === "remove" ? COLORS.red : line.kind === "add" ? COLORS.blue : undefined;
        const row = (
          <p
            className="relative px-12 whitespace-pre"
            style={color ? { color, backgroundColor: `${color}14` } : undefined}
          >
            {line.kind !== "same" && (
              <span aria-hidden className="absolute left-5">
                {line.kind === "remove" ? "−" : "+"}
              </span>
            )}
            {line.text}
          </p>
        );
        if (line.kind !== "add") return <div key={i}>{row}</div>;
        return (
          <motion.div
            key={i}
            initial={false}
            animate={{ height: show ? "auto" : 0, opacity: show ? 1 : 0 }}
            transition={{ ...M.SHIFT, delay: show ? 0.45 * pace : 0 }}
            className="overflow-hidden"
          >
            {row}
          </motion.div>
        );
      })}
    </motion.div>
  );
}
