import type { CSSProperties } from "react";

/* ─────────────────────────────────────────────────────────────────────────
 * SMOKE · SETTINGS · the two looks, the cloud's trail and every default.
 *
 * No React and no browser API here, so both halves read it: the server
 * shell (smoke.tsx) for the no-WebGL picture, the client engine
 * (smoke-engine.ts) for the shader's numbers.
 *
 * Read DESIGN.md (same folder) before changing a value: it gives each
 * one's safe range and what breaks past it.
 * ───────────────────────────────────────────────────────────────────────── */

/**
 * The two looks. `cloud`: the box keeps its own colour and a cloud of
 * your colour follows the pointer. `flood`: the whole box fills with your
 * colour and the cloud is a pale gap in it, like smoke in coloured light.
 */
export type SmokeVariant = "cloud" | "flood";

/**
 * When it shows. `hover`: only while the pointer is over the box, or
 * something inside it has focus. `always`: all the time; the cloud
 * wanders on its own until a pointer arrives.
 */
export type SmokeReveal = "always" | "hover";

/** What you can set. Every number is clamped to its range. */
export interface SmokeOptions {
  /**
   * The look: a cloud of colour on the box's own colour, or the whole box
   * flooded with colour and a pale cloud in it.
   *
   * @default "cloud"
   */
  variant?: SmokeVariant;
  /**
   * When it shows: while the pointer is over the box, or all the time. On
   * a touch screen, where nothing hovers, `hover` shows it all the time.
   *
   * @default "hover"
   */
  reveal?: SmokeReveal;
  /**
   * The colour. Hex, rgb(), oklch() and var(--token) all work.
   *
   * @default "var(--primary)"
   */
  color?: string;
  /**
   * The colour the smoke thins to: what shows through a flood, and what a
   * cloud is laid on. Set it when the box's own background is the colour
   * itself (a filled button), so the smoke has something to thin to.
   *
   * @default the box's own background
   */
  paper?: string;
  /**
   * The small warm patch in the middle of the cloud, right behind the
   * pointer. Leave it out and it is made from `color`: lighter, with the
   * hue turned a little.
   *
   * @default made from color
   */
  accent?: string;
  /**
   * The cloud's size, 0.5 → 2.
   *
   * @default 1
   */
  size?: number;
  /**
   * How solid the cloud is, 0 → 1. Lower it when text sits over a
   * `cloud`.
   *
   * @default 1
   */
  strength?: number;
  /**
   * How fast the smoke curls, 0 → 3. 0 holds its shape; it still follows
   * the pointer.
   *
   * @default 1
   */
  speed?: number;
  /**
   * Film grain over the colour, 0 → 1.
   *
   * @default 0.2
   */
  grain?: number;
  /**
   * Holds the frame it is on.
   *
   * @default false
   */
  paused?: boolean;
  /**
   * A CSS selector for something round the box (a link, a card) whose
   * hover and focus show the smoke, in place of the box's own. Use it
   * when the smoke is a small part of what is pointed at: an icon box
   * inside a button. Read once, when the background starts.
   *
   * @default the box itself
   */
  within?: string;
}

/** The options with every default filled in and every number in range. */
export interface SmokeSettings {
  /** Empty when it is to be made from `color`. */
  accent: string;
  color: string;
  grain: number;
  /** Empty when it is the box's own background. */
  paper: string;
  paused: boolean;
  reveal: SmokeReveal;
  size: number;
  speed: number;
  strength: number;
  variant: SmokeVariant;
  /** Empty when the box itself is what is pointed at. */
  within: string;
}

const within = (
  value: number | undefined,
  fallback: number,
  low: number,
  high: number
) => Math.min(high, Math.max(low, value ?? fallback));

export const settingsOf = (options: SmokeOptions): SmokeSettings => ({
  accent: options.accent ?? "",
  color: options.color ?? "var(--primary)",
  grain: within(options.grain, 0.2, 0, 1),
  paper: options.paper ?? "",
  paused: options.paused ?? false,
  reveal: options.reveal === "always" ? "always" : "hover",
  size: within(options.size, 1, 0.5, 2),
  speed: within(options.speed, 1, 0, 3),
  strength: within(options.strength, 1, 0, 1),
  variant: options.variant === "flood" ? "flood" : "cloud",
  within: options.within ?? "",
});

/* ------------------------------------------------------------------ trail */

export interface Puff {
  /** How fast it closes on the puff ahead of it (the first: on the pointer), per second. */
  rate: number;
  /** How far it reaches at `size` 1, in frame heights. */
  radius: number;
  /** Its share of the cloud, 0 → 1. */
  weight: number;
}

/**
 * The cloud is four puffs in a chain. The first follows the pointer, each
 * of the others follows the one ahead, slower and wider. Move the pointer
 * and the chain stretches into a tail; stop and it gathers again.
 */
export const TRAIL: readonly Puff[] = [
  { radius: 0.26, rate: 7, weight: 1 },
  { radius: 0.32, rate: 3.6, weight: 0.8 },
  { radius: 0.4, rate: 2.1, weight: 0.62 },
  { radius: 0.5, rate: 1.3, weight: 0.46 },
];

/**
 * The cloud's size in each look, as a share of the trail's radii. A
 * flood's is smaller: the colour has to stay the larger part of the card,
 * or the card reads as pale with a coloured rim.
 */
export const REACH: Record<SmokeVariant, number> = {
  cloud: 1,
  flood: 0.6,
};

/**
 * The cloud is sized from the box's height, up to this many CSS pixels of
 * it. A card's cloud fills a good part of the card; on a full screen the
 * same share would cover the page, so past this height it stops growing.
 */
export const SPAN_MAX = 420;

/**
 * How it comes and goes. Both are fast: it answers a hover, and in a row
 * of cards a slow fade leaves two cards lit at once.
 */
export const REVEAL = {
  /** How fast it comes in when the pointer arrives, per second: 90% in about 230ms. */
  inRate: 10,
  /** How fast it goes when the pointer leaves, per second: 90% in about 290ms. */
  outRate: 8,
} as const;

/**
 * Where the cloud rests with no pointer, from the middle of the box: x in
 * half widths, y in half heights (up is positive). A flood rests in the
 * top right corner, clear of a heading at the top left; a cloud rests
 * near the middle.
 */
export const HOME: Record<SmokeVariant, { x: number; y: number }> = {
  cloud: { x: 0.2, y: 0.05 },
  flood: { x: 0.62, y: 0.55 },
};

/** With no pointer the cloud wanders round its rest this far, in the same units. */
export const WANDER = {
  /** Radians a second across and up: unequal, so the path does not close. */
  rx: 0.37,
  ry: 0.29,
  x: 0.42,
  y: 0.34,
} as const;

/** How the smoke is shaped. */
export const SMOKE = {
  /** How much of a flood the cloud clears at its thickest, 0 → 1. */
  clear: 0.8,
  /** The size of the curls: larger is finer. */
  scale: 1.5,
  /** How fast the curls turn over, in radians a second at `speed` 1. */
  turn: 0.16,
  /** How far the smoke is pushed about, in frame heights. */
  warp: 0.3,
} as const;

/* ---------------------------------------------------------------- fallback */

/**
 * The picture a browser without WebGL shows: the colour, with a pale or
 * coloured patch where the cloud rests, in CSS.
 */
export const fallbackStyle = (settings: SmokeSettings): CSSProperties => {
  const home = HOME[settings.variant];
  const at = `${50 + home.x * 50}% ${50 - home.y * 50}%`;
  if (settings.variant === "flood") {
    return {
      backgroundColor: settings.color,
      backgroundImage: `radial-gradient(circle at ${at}, color-mix(in oklab, var(--background, #fff) ${Math.round(settings.strength * 85)}%, transparent), transparent 55%)`,
    };
  }
  return {
    backgroundImage: `radial-gradient(circle at ${at}, ${settings.color}, transparent 60%)`,
    opacity: settings.strength * 0.8,
  };
};
