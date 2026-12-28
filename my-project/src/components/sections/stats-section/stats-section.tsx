import type { ComponentProps, CSSProperties } from "react";

import { cn } from "@/lib/utils";

import { Smoke } from "./smoke";

/* ─────────────────────────────────────────────────────────────────────────
 * STATS SECTION · "Smoke stat cards": a heading, a call to action and a
 * row of three figures, set in a hairline grid with square corners. The
 * call to action is filled with slow smoke. Each card is plain until you
 * point at it; then it fills with its own colour and a cloud of smoke
 * trails the pointer round it.
 *
 *   ┌────────────────────────────────────┬────────────┐
 *   │ Numbers our customers              │ Measured … │
 *   │ report back.                       │ [Read … ▢] │
 *   ├───────────────────────┬────────────┼────────────┤
 *   │ 4.2×        │ 38 min               │ 9 in 10    │
 *   │             │                      │            │
 *   │ Teams ship… │ The median…          │ Engineers… │
 *   └───────────────────────┴────────────┴────────────┘
 *
 *   grid     a closed frame of hairlines, 72rem wide at most: a line
 *            round the outside, one under the header, one between the
 *            heading and the note, one between each pair of cards.
 *            Nothing runs past the frame, on any side. Everything sits
 *            in a cell with 24px of padding, so the heading, the
 *            figures and their lines share left edges. phone: one
 *            column, a line between each cell.
 *   lines    1px, the text colour at 10%. They are not borders: the
 *            frame is filled with the line colour and the cells sit
 *            1px apart on it.
 *   corners  none. Every corner in the section is square.
 *   type     48 → 60 figures, 36 → 48 heading, 17 for everything else.
 *
 * HOVER STORYBOARD · a card
 *     0ms   the pointer arrives; nothing was being drawn until now
 *     0ms   the card starts to fill with its colour (90% by 230ms)
 *     0ms   figure and line turn white (200ms ease-out)
 *   ~150ms  the pale cloud, coming over from the top right corner,
 *           reaches the pointer and trails it from then on
 *   leave   the colour fades (90% by 290ms), the smoke where it was
 *
 * THE CALL TO ACTION
 *   rest    filled with its colour, a cloud of smoke wandering in it;
 *           its icon box is a plain square of the ink colour
 *   hover   the smoke follows the pointer along the button, and the
 *           arrow moves 2px right (200ms ease-out)
 *
 *   focus    Tab to the call to action, or to a card that is a link: a
 *            card fills as on hover. Focus rings are square.
 *   touch    nothing hovers on a touch screen, so every card shows its
 *            colour all the time.
 *   reduced  colours change at once; the smoke holds still everywhere
 *            and the arrow does not move.
 *
 * This file renders on the server. The only client code is the canvas
 * inside each card and the call to action (smoke-canvas.tsx). A card's
 * draws nothing while the card is at rest.
 *
 * Read DESIGN.md (same folder) before changing a value.
 *
 * Files:
 *   stats-section.tsx   this one: the grid, the heading, the cards
 *   smoke.tsx           a box with the smoke behind its content
 *   smoke-canvas.tsx    client: the canvas and the engine's lifetime
 *   smoke-engine.ts     the shader, the pointer, the frame loop
 *   smoke-config.ts     the smoke's looks and every default
 *   DESIGN.md           how it is designed, and the rules to keep
 * ───────────────────────────────────────────────────────────────────────── */

export interface StatsSectionStat {
  /** The number, as you want it read: "4.2×", "38 min", "9 in 10". */
  figure: string;
  /** One sentence that says what the number measures. */
  line: string;
  /**
   * The colour the card fills with. Text over it is white, so pick one
   * that white reads on (4.5:1 or more). Hex, rgb(), oklch() and
   * var(--token) all work.
   */
  color: string;
  /** Where the card goes when it is a link. Leave out for a plain card. */
  href?: string;
}

export interface StatsSectionCta {
  /** The words on the call to action. */
  label: string;
  /** Where it goes. */
  href: string;
}

/** The demo content: three figures for a developer platform. */
export const demoStats: StatsSectionStat[] = [
  {
    color: "#6d4aff",
    figure: "4.2×",
    line: "Teams ship four times as many releases in their first quarter on the platform.",
  },
  {
    color: "#c2410c",
    figure: "38 min",
    line: "The median time from a failed deploy to a fix in production, down from three hours.",
  },
  {
    color: "#0b7a66",
    figure: "9 in 10",
    line: "Engineers who try the review queue for a week keep it switched on.",
  },
];

const DEMO = {
  cta: { href: "#report", label: "Read the full report" },
  note: "Measured across 1,200 teams in their first year, from their own deploy logs.",
  title: "Numbers our customers report back.",
} as const;

/* The smoke on the cards and in the call to action. */
const SMOKE = {
  /** How solid the pale cloud is on a card. Under 1, text stays readable over it. */
  card: 0.85,
  /**
   * The same, in the call to action. Lower: its smoke thins to the very
   * colour its label is written in, so a solid cloud would hide the label.
   */
  cta: 0.55,
  /** The cloud in the call to action, as large as it goes: the button is 56px tall. */
  ctaSize: 2,
} as const;

/**
 * The hairline grid. The frame is filled with the line colour and its
 * cells, each filled with the page colour, sit 1px apart and 1px in from
 * its edge: the lines are the frame showing between them. No borders,
 * and nothing runs past the frame.
 */
const FRAME =
  "bg-foreground/10 flex flex-col gap-px p-px forced-colors:outline forced-colors:outline-1";
/** A row of the grid: three columns from md, its cells 1px apart. */
const ROW = "grid gap-px md:grid-cols-3";
/** Small text: 17px, in rem. */
const TEXT = "text-[1.0625rem]/[1.5]";

/** Text that turns white as a card fills, at the fill's own tempo. */
const TURNS_WHITE =
  "transition-colors duration-200 ease-out group-data-[shown=true]/smoke:text-white motion-reduce:transition-none";

/** The arrow in the icon box: square ends, to go with the square corners. */
const Arrow = ({ className }: { className?: string }) => (
  <svg
    aria-hidden
    className={className}
    fill="none"
    stroke="currentColor"
    strokeLinecap="square"
    strokeLinejoin="miter"
    strokeWidth="1.5"
    viewBox="0 0 20 20"
  >
    <path d="M3.5 10h12" />
    <path d="M10.5 4.5 16 10l-5.5 5.5" />
  </svg>
);

export interface StatsSectionProps extends Omit<
  ComponentProps<"section">,
  "color" | "title"
> {
  /**
   * The heading.
   *
   * @default "Numbers our customers report back."
   */
  title?: string;
  /**
   * A short note beside the heading: where the numbers come from.
   *
   * @default "Measured across 1,200 teams in their first year, from their own deploy logs."
   */
  note?: string;
  /**
   * The call to action under the note. Pass null to leave it out.
   *
   * @default { label: "Read the full report", href: "#report" }
   */
  cta?: StatsSectionCta | null;
  /**
   * The figures, one card each, each with its own colour. Three fill the
   * grid's columns.
   *
   * @default demoStats
   */
  stats?: StatsSectionStat[];
  /**
   * The call to action's colour: what it is filled with. Hex, rgb(),
   * oklch() and var(--token) all work.
   *
   * @default "var(--foreground)"
   */
  color?: string;
  /**
   * The call to action's second colour: its label, its icon box, and
   * what its smoke thins to. It must read on `color` (4.5:1 or more).
   *
   * @default "var(--background)"
   */
  ink?: string;
  /**
   * The heading's level, to fit your page's outline.
   *
   * @default 2
   */
  headingLevel?: 1 | 2 | 3;
}

export const StatsSection = ({
  className,
  color = "var(--foreground)",
  cta = DEMO.cta,
  headingLevel = 2,
  ink = "var(--background)",
  note = DEMO.note,
  stats = demoStats,
  style,
  title = DEMO.title,
  ...props
}: StatsSectionProps) => {
  const Heading = `h${headingLevel}` as "h1" | "h2" | "h3";
  return (
    <section
      className={cn(
        "bg-background text-foreground px-5 py-20 sm:px-8 md:py-24 lg:px-10",
        className
      )}
      data-slot="stats-section"
      style={
        { "--stats-cta": color, "--stats-ink": ink, ...style } as CSSProperties
      }
      {...props}
    >
      <div className={cn("mx-auto w-full max-w-6xl", FRAME)}>
        <div className={ROW}>
          <div className="bg-background px-6 py-8 md:col-span-2 md:py-12">
            <Heading className="max-w-xl text-4xl font-medium tracking-tight text-balance md:text-5xl">
              {title}
            </Heading>
          </div>
          <div className="bg-background flex flex-col items-start justify-end gap-6 px-6 py-8 md:py-12">
            <p className={cn("text-muted-foreground text-pretty", TEXT)}>
              {note}
            </p>
            {cta ? (
              <a
                className="group/cta inline-flex rounded-none outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
                data-slot="stats-cta"
                href={cta.href}
              >
                {/* Filled with its colour by its own background, so it
                    is a button before the canvas draws; `paper` gives
                    the smoke the ink colour to thin to. */}
                <Smoke
                  className="flex h-14 items-center gap-5 rounded-none bg-[var(--stats-cta)] pr-1 pl-5 text-[1.0625rem]/[1.5] font-medium text-[color:var(--stats-ink)]"
                  color={color}
                  paper={ink}
                  reveal="always"
                  size={SMOKE.ctaSize}
                  strength={SMOKE.cta}
                  variant="flood"
                  within="a"
                >
                  {cta.label}
                  <span className="grid size-12 place-items-center bg-[var(--stats-ink)] text-[color:var(--stats-cta)]">
                    <Arrow className="size-5 transition-[translate] duration-200 ease-out group-hover/cta:translate-x-0.5 group-focus-visible/cta:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover/cta:translate-x-0" />
                  </span>
                </Smoke>
              </a>
            ) : null}
          </div>
        </div>

        <ul className={ROW}>
          {stats.map((stat) => (
            <li key={stat.figure}>
              <Smoke
                className="flex min-h-56 flex-col justify-between gap-8 rounded-none p-6 md:min-h-80"
                color={stat.color}
                strength={SMOKE.card}
                variant="flood"
              >
                <p
                  className={cn(
                    "text-5xl font-medium tracking-tight md:text-6xl",
                    TURNS_WHITE
                  )}
                >
                  {stat.figure}
                </p>
                <p
                  className={cn(
                    "text-muted-foreground text-pretty",
                    TEXT,
                    TURNS_WHITE
                  )}
                >
                  {stat.href ? (
                    // The link covers the card, so the whole card is the
                    // target; its text is the card's line.
                    <a
                      className="rounded-none outline-none after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:-outline-offset-4 focus-visible:after:outline-current"
                      href={stat.href}
                    >
                      {stat.line}
                    </a>
                  ) : (
                    stat.line
                  )}
                </p>
              </Smoke>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default StatsSection;
