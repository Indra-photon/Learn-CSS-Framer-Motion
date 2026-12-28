"use client";

import { Cancel01Icon, Cursor02Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { AnimatePresence, motion, useMotionValue, useTransform, type MotionValue } from "motion/react";
import { useEffect, useRef } from "react";

import {
  COLORS,
  Caption,
  CodeBox,
  FONT,
  STAGE,
  Stage,
  cubicY,
  motionAt,
  stages,
  useStage,
  type CodeLine,
} from "@/components/tips/kit";

/* ─────────────────────────────────────────────────────────
 * I2 · SPRINGS KEEP THEIR SPEED: a ~12s explainer, played once on
 * load (R replays). Two toggles are clicked on, then clicked off
 * again before they land. Left: a 0.25s easeInOut tween, the
 * easing for on-screen movement. Right: a spring with the same
 * visual duration and no bounce. Under each knob runs its trail:
 * time goes down the page, so a sharp corner is a speed that
 * changed in an instant. Times are at PACE 1, after 800ms of
 * stillness.
 *
 *     0ms   both toggles off; their names and transition lines
 *   300ms   "Click a toggle, then click it again before it lands"
 *   900ms   the pointers land on the toggles; the speed pill reads 1×
 *  1500ms   RUN at real speed: click, then 0.1s later click again.
 *           Both knobs draw their trails (0.5s of motion).
 *  2700ms   "Again, 8× slower"; the trails clear; the pill reads 0.125×
 *  3300ms   RUN at 0.125×: the same 0.5s of motion over 4s. A dashed
 *           line marks the second click on both trails.
 *  7700ms   the pointers leave; the eased trail turns red and the
 *           spring's green, with a ring on each at the second click
 *           and the speed there: 958 → 0 px/s (it stops dead) and
 *           810 → 810 px/s (it turns);
 *           "The eased one stops dead. The spring turns around"
 *  9700ms   the fix, a one-line diff;
 *           "Springs keep their speed. Eased transitions restart from zero"
 * 11700ms   hold
 *
 * Nothing is drawn by hand. Both knobs run motion's own formulas:
 * easeInOut is cubic-bezier(0.42, 0, 0.58, 1), and visualDuration
 * and bounce turn into stiffness and damping as in motion-dom. So
 * the trails and speeds are what motion/react does. Both head for
 * the new target from where they are; the difference is speed. A
 * tween started again begins at the speed its curve starts with
 * (zero for easeInOut) and takes its full duration again; a spring
 * keeps the speed it had. Plain CSS transitions also restart their
 * curve, but shorten a reversed transition, so "takes its full
 * duration again" is motion's tween, not CSS.
 * ───────────────────────────────────────────────────────── */

const TIMELINE = [
  ["start", 0],
  ["problem", 300],
  ["aim", 900],
  ["run", 1500],
  ["slow", 2700],
  ["runSlow", 3300],
  ["verdict", 7700],
  ["code", 9700],
  ["end", 11700],
] as const;

const S = stages(TIMELINE);

// Stretches the beats. The runs keep their own speeds (RUN).
const PACE = 1;
const M = motionAt(PACE);
const POINTER = { type: "spring" as const, bounce: 0, visualDuration: 0.5 * PACE };

/** One run, in seconds of motion: click at 0, click again at `again`. */
const RUN = { length: 0.5, again: 0.1, slow: 0.125 };
/** The pointer's press and the click's ripple, in seconds of motion. */
const PRESS = 0.06;
const RIPPLE = 0.16;

/** The two transitions being compared, as you'd hand them to motion. */
// UI motion stays under 300ms; no bounce on a toggle.
const EASED = { duration: 0.25, ease: [0.42, 0, 0.58, 1] as const }; // "easeInOut"
const SPRING = { visualDuration: 0.25, bounce: 0 };

// motion-dom: visualDuration and bounce → stiffness and damping (mass 1).
const ROOT = (2 * Math.PI) / (SPRING.visualDuration * 1.2);
const STIFFNESS = ROOT * ROOT;
const DAMPING = 2 * Math.min(1, Math.max(0.05, 1 - SPRING.bounce)) * ROOT;

/* ── The drawing, in stage px ───────────────────────────────── */

const TOGGLE = { w: 360, h: 210, pad: 14 };
const KNOB = TOGGLE.h - TOGGLE.pad * 2;
/** How far the knob travels from off to on. */
const TRAVEL = TOGGLE.w - TOGGLE.h;

const LAYOUT = {
  centers: [520, 1400], // the two columns' centre lines
  name: 148, //            the name, then its transition line
  toggle: 272, //          the toggles' top
  trail: 524, //           the trails' first point: time 0
  perSecond: 640, //       trail px per second of motion
  code: 900,
};

const COLOR = {
  off: "#e5e5e5",
  on: "#8b5cf6",
  knob: "#ffffff",
  trail: "#171717",
  guide: "#d4d4d4",
  mark: "#a3a3a3",
};

/** The knob's centre when off, for a column. */
const offX = (k: number) => LAYOUT.centers[k] - TRAVEL / 2;
const timeY = (t: number) => LAYOUT.trail + t * LAYOUT.perSecond;

/* ── The motion, sampled every millisecond ───────────────────── */

const DT = 0.001;
const STEPS = Math.round(RUN.length / DT);
const AT = Math.round(RUN.again / DT);

const simulate = () => {
  const d = EASED.duration;
  const ease = (u: number) => cubicY(EASED.ease, Math.min(1, Math.max(0, u)));

  // The tween is started again from where the knob is, at zero speed.
  const turn = TRAVEL * ease(RUN.again / d);
  const eased = Array.from({ length: STEPS + 1 }, (_, i) =>
    i < AT ? TRAVEL * ease((i * DT) / d) : turn * (1 - ease(((i - AT) * DT) / d)),
  );

  // The spring gets a new target and keeps its position and speed.
  const spring: number[] = [];
  let x = 0;
  let v = 0;
  let speedAtTurn = 0;
  for (let i = 0; i <= STEPS; i += 1) {
    if (i === AT) speedAtTurn = v;
    spring.push(x);
    const target = i < AT ? TRAVEL : 0;
    for (let s = 0; s < 10; s += 1) {
      v += (-STIFFNESS * (x - target) - DAMPING * v) * (DT / 10);
      x += v * (DT / 10);
    }
  }

  // Speeds just before and just after the second click, in px/s.
  const h = 1e-5;
  const easedBefore = (TRAVEL * (ease(RUN.again / d) - ease((RUN.again - h) / d))) / h;
  const easedAfter = (turn * (ease(h / d) - ease(0))) / h;

  return {
    paths: [eased, spring],
    speeds: [
      [easedBefore, easedAfter],
      [speedAtTurn, speedAtTurn],
    ],
  };
};

const SIM = simulate();

/** A knob's trail up to sample i, as an SVG path. */
const trailPath = (path: number[], i: number, x0: number) => {
  const point = (j: number) => `${(x0 + path[j]).toFixed(1)} ${timeY(j * DT).toFixed(1)}`;
  let d = "";
  for (let j = 0; j <= i; j += 4) d += `${j ? "L" : "M"}${point(j)}`;
  if (i % 4) d += `L${point(i)}`;
  return d;
};

/* ── Words ──────────────────────────────────────────────────── */

const PANELS = [
  {
    name: "Eased",
    line: 'duration: 0.25, ease: "easeInOut"',
    color: COLORS.red,
    icon: Cancel01Icon,
    verdict: "Stops dead, starts over",
  },
  {
    name: "Spring",
    line: 'type: "spring", visualDuration: 0.25, bounce: 0',
    color: COLORS.green,
    icon: Tick02Icon,
    verdict: "Keeps its speed and turns",
  },
];

const CAPTIONS = [
  { from: S.problem, text: "Click a toggle, then click it again before it lands" },
  { from: S.slow, text: "Again, 8× slower" },
  { from: S.verdict, text: "The eased one stops dead. The spring turns around" },
  { from: S.code, text: "Springs keep their speed. Eased transitions restart from zero" },
];

const CODE: CodeLine[] = [
  { kind: "remove", text: 'transition={{ duration: 0.25, ease: "easeInOut" }}' },
  { kind: "add", text: 'transition={{ type: "spring", visualDuration: 0.25, bounce: 0 }}' },
];

/* ── One column: name, toggle, pointer, labels, readout ─────── */

function Column({
  k,
  knob,
  press,
  ripple,
  again,
  stage,
}: {
  k: number;
  knob: MotionValue<number>;
  press: MotionValue<number>;
  ripple: MotionValue<number>;
  again: MotionValue<number>;
  stage: number;
}) {
  const panel = PANELS[k];
  const c = LAYOUT.centers[k];
  const x0 = offX(k);
  const track = useTransform(knob, [0, TRAVEL], [COLOR.off, COLOR.on]);
  const rippleScale = useTransform(ripple, [0, 1], [0.3, 1.7]);
  const rippleOpacity = useTransform(ripple, [0, 0.12, 1], [0, 0.85, 0]);
  const [before, after] = SIM.speeds[k];
  const pointing = stage >= S.aim && stage < S.verdict;
  const judged = stage >= S.verdict;

  return (
    <>
      <div className="absolute text-center" style={{ left: c - 440, width: 880, top: LAYOUT.name }}>
        <p className="text-[40px] leading-[48px] text-neutral-950">{panel.name}</p>
        <p className="mt-3 text-[26px] leading-9 text-neutral-500" style={{ fontFamily: FONT.mono }}>
          {panel.line}
        </p>
      </div>

      <motion.div
        className="absolute rounded-full"
        style={{
          left: c - TOGGLE.w / 2,
          top: LAYOUT.toggle,
          width: TOGGLE.w,
          height: TOGGLE.h,
          backgroundColor: track,
          boxShadow: "inset 0 1px 3px rgb(0 0 0 / 0.08)",
        }}
      >
        <motion.div
          className="absolute rounded-full"
          style={{
            left: TOGGLE.pad,
            top: TOGGLE.pad,
            width: KNOB,
            height: KNOB,
            x: knob,
            backgroundColor: COLOR.knob,
            boxShadow: "0 0 0 0.5px rgb(0 0 0 / 0.04), 0 6px 16px -4px rgb(0 0 0 / 0.22), 0 2px 4px rgb(0 0 0 / 0.08)",
          }}
        />
      </motion.div>

      {/* The pointer. Its box starts at the arrow's tip. */}
      <motion.div
        className="absolute"
        style={{ left: c + 24, top: LAYOUT.toggle + TOGGLE.h - 56 }}
        initial={false}
        animate={pointing ? { opacity: 1, x: 0, y: 0 } : { opacity: 0, x: 140, y: 180 }}
        transition={POINTER}
      >
        <motion.span
          className="absolute rounded-full border-[3px] border-neutral-900"
          style={{ left: -36, top: -36, width: 72, height: 72, scale: rippleScale, opacity: rippleOpacity }}
        />
        <motion.div className="absolute" style={{ left: -10, top: -10, scale: press, originX: "10px", originY: "10px", filter: "drop-shadow(0 2px 3px rgb(0 0 0 / 0.22))" }}>
          <HugeiconsIcon icon={Cursor02Icon} size={72} color="#fafafa" strokeWidth={1.6} fill="#0a0a0a" />
        </motion.div>
      </motion.div>

      {/* The two clicks, at their times on the trail. */}
      <motion.p
        className="absolute text-[24px] leading-none text-neutral-500"
        style={{ right: STAGE.w - (x0 - 40), top: timeY(0) - 12 }}
        initial={false}
        animate={{ opacity: stage >= S.run ? 1 : 0 }}
        transition={M.FADE}
      >
        click
      </motion.p>
      <motion.p
        className="absolute text-[24px] leading-none whitespace-nowrap text-neutral-700 transition-opacity duration-200"
        style={{ right: STAGE.w - (x0 - 56), top: timeY(RUN.again) - 12, opacity: again }}
      >
        click again
      </motion.p>
      {["off", "on"].map((label, i) => (
        <p
          key={label}
          className="absolute w-20 -translate-x-1/2 text-center text-[24px] leading-none text-neutral-400"
          style={{ left: x0 + i * TRAVEL, top: timeY(RUN.length) + 16 }}
        >
          {label}
        </p>
      ))}

      {/* The speed either side of the second click, and the verdict. */}
      <motion.div
        className="absolute"
        style={{ left: x0 + TRAVEL + 48, top: timeY(RUN.again) - 54, width: 380 }}
        initial={false}
        animate={{ opacity: judged ? 1 : 0, y: judged ? 0 : 12 }}
        transition={{ ...M.FADE, delay: judged ? 0.5 * PACE : 0 }}
      >
        <p className="text-[24px] leading-8 text-neutral-500">Speed at the second click</p>
        <p
          className="mt-1 text-[36px] leading-[44px] whitespace-nowrap tabular-nums"
          style={{ color: panel.color, fontFamily: FONT.mono }}
        >
          {Math.round(before)} → {Math.round(after)} px/s
        </p>
        <p className="mt-3 flex items-center gap-2.5 text-[26px] leading-9 whitespace-nowrap text-neutral-800">
          <HugeiconsIcon icon={panel.icon} size={28} color={panel.color} strokeWidth={2.5} />
          {panel.verdict}
        </p>
      </motion.div>
    </>
  );
}

/* ── The page ───────────────────────────────────────────────── */

export default function SpringsRetargetTip() {
  const { stage } = useStage(TIMELINE, PACE);
  const easedX = useMotionValue(0);
  const springX = useMotionValue(0);
  const press = useMotionValue(1); //  the pointer's scale
  const ripple = useMotionValue(1); // 0 → 1 after a click; 1 is gone
  const again = useMotionValue(0); //  1 once the second click is in
  const trails = useRef<(SVGPathElement | null)[]>([]);
  const heads = useRef<(SVGCircleElement | null)[]>([]);

  // One loop plays a run: every knob, trail and ripple reads the same
  // clock, so what is drawn is what is moving.
  useEffect(() => {
    const knobs = [easedX, springX];

    const draw = (t: number) => {
      const i = Math.min(STEPS, Math.max(0, Math.round(t / DT)));
      SIM.paths.forEach((path, k) => {
        knobs[k].set(path[i]);
        trails.current[k]?.setAttribute("d", trailPath(path, i, offX(k)));
        const head = heads.current[k];
        if (head) {
          head.setAttribute("cx", (offX(k) + path[i]).toFixed(1));
          head.setAttribute("cy", timeY(i * DT).toFixed(1));
          head.setAttribute("opacity", "1");
        }
      });
      const since = t - (t >= RUN.again ? RUN.again : 0);
      press.set(since < PRESS ? 1 - 0.14 * Math.sin((Math.PI * since) / PRESS) : 1);
      ripple.set(Math.min(1, Math.max(0, since / RIPPLE)));
      again.set(t >= RUN.again ? 1 : 0);
    };

    const clear = () => {
      knobs.forEach((knob) => knob.set(0));
      trails.current.forEach((trail) => trail?.setAttribute("d", ""));
      heads.current.forEach((head) => head?.setAttribute("opacity", "0"));
      press.set(1);
      ripple.set(1);
      again.set(0);
    };

    const speed = stage === S.run ? 1 : stage === S.runSlow ? RUN.slow : 0;
    if (!speed) {
      if (stage < S.run || stage === S.slow) clear();
      return;
    }
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(RUN.length, ((now - start) / 1000) * speed);
      draw(t);
      if (t < RUN.length) frame = requestAnimationFrame(tick);
    };
    draw(0);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [stage, easedX, springX, press, ripple, again]);

  const caption = CAPTIONS.findLast((each) => stage >= each.from)?.text ?? "";
  const judged = stage >= S.verdict;
  const slow = stage >= S.slow;

  return (
    <Stage hint={stage === 0 || stage === S.end}>
      <div className="absolute inset-x-0 top-14">
        <Caption text={caption} pace={PACE} />
      </div>

      {/* Guides, trails and rings: one drawing over the whole stage. */}
      <svg aria-hidden className="pointer-events-none absolute inset-0" width={STAGE.w} height={STAGE.h}>
        {PANELS.map((panel, k) => {
          const x0 = offX(k);
          return (
            <g key={panel.name}>
              {[x0, x0 + TRAVEL].map((x) => (
                <line
                  key={x}
                  x1={x}
                  x2={x}
                  y1={timeY(0)}
                  y2={timeY(RUN.length)}
                  stroke={COLOR.guide}
                  strokeWidth={2}
                  strokeDasharray="6 10"
                />
              ))}
              <motion.line
                className="transition-opacity duration-200"
                style={{ opacity: again }}
                x1={x0 - 40}
                x2={x0 + TRAVEL + 40}
                y1={timeY(RUN.again)}
                y2={timeY(RUN.again)}
                stroke={COLOR.mark}
                strokeWidth={2}
                strokeDasharray="6 10"
              />
              <motion.path
                ref={(el) => {
                  trails.current[k] = el;
                }}
                fill="none"
                strokeWidth={5}
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={false}
                animate={{ stroke: judged ? panel.color : COLOR.trail }}
                transition={M.FADE}
              />
              <motion.circle
                ref={(el) => {
                  heads.current[k] = el;
                }}
                r={9}
                opacity={0}
                initial={false}
                animate={{ fill: judged ? panel.color : COLOR.trail }}
                transition={M.FADE}
              />
              <motion.circle
                cx={x0 + SIM.paths[k][AT]}
                cy={timeY(RUN.again)}
                fill="none"
                stroke={panel.color}
                strokeWidth={3}
                initial={false}
                animate={{ r: judged ? 46 : 26, opacity: judged ? 1 : 0 }}
                transition={{ ...M.SHIFT, delay: judged ? 0.3 * PACE : 0 }}
              />
            </g>
          );
        })}
      </svg>

      {PANELS.map((panel, k) => (
        <Column
          key={panel.name}
          k={k}
          knob={k ? springX : easedX}
          press={press}
          ripple={ripple}
          again={again}
          stage={stage}
        />
      ))}

      {/* How fast the clock runs: real speed, then a quarter. */}
      <motion.div
        className="absolute flex w-44 -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2"
        style={{ left: STAGE.w / 2, top: LAYOUT.toggle + TOGGLE.h / 2 }}
        initial={false}
        animate={{ opacity: stage >= S.aim && !judged ? 1 : 0 }}
        transition={M.FADE}
      >
        <span className="text-[22px] leading-none text-neutral-500">speed</span>
        <span
          className="relative h-16 w-full overflow-hidden rounded-full bg-white text-center text-[30px] leading-[64px] text-neutral-950 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05)]"
          style={{ fontFamily: FONT.mono }}
        >
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              key={slow ? "slow" : "real"}
              className="absolute inset-0"
              initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -20, filter: "blur(4px)" }}
              transition={M.CAPTION}
            >
              {slow ? "0.125×" : "1×"}
            </motion.span>
          </AnimatePresence>
        </span>
      </motion.div>

      <div className="absolute left-1/2 -translate-x-1/2" style={{ top: LAYOUT.code }}>
        <CodeBox lines={CODE} show={stage >= S.code} pace={PACE} />
      </div>

      <span className="sr-only">
        Two toggles are clicked on and then off again before they finish. The one with a quarter-second
        easeInOut transition stops dead at the second click and starts its whole transition over. The
        one with a spring keeps its speed and turns around smoothly. Switching the transition to a
        spring with no bounce fixes it.
      </span>
    </Stage>
  );
}
