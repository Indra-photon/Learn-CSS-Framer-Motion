import Link from "next/link";

import { TIPS } from "@/components/tips/tips";

/* ─────────────────────────────────────────────────────────
 * HOME · the design engineering tips, in posting order. Each links
 * to its 16:9 video page, which plays once on load (R replays).
 * ───────────────────────────────────────────────────────── */

export default function Home() {
  return (
    <div
      className="min-h-dvh bg-[#0a0a0a] px-6 py-24 text-neutral-100 antialiased"
      style={{ fontFamily: "var(--font-geist-sans), system-ui, sans-serif" }}
    >
      <div className="mx-auto max-w-2xl">
        <h1 className="text-lg font-medium">Design engineering tips</h1>
        <p className="mt-1 text-sm text-neutral-500">
          One tip, one short video. Each plays once on load. Press R to replay.
        </p>

        <ol className="mt-10 flex flex-col gap-1">
          {TIPS.map((tip, i) => (
            <li key={tip.slug}>
              <Link
                href={`/tips/${tip.slug}`}
                className="-mx-3 flex items-baseline gap-4 rounded-xl px-3 py-4 transition-colors duration-150 ease-out hover:bg-white/[0.04] focus-visible:bg-white/[0.04] focus-visible:outline-none"
              >
                <span className="w-5 shrink-0 text-xs text-neutral-600 tabular-nums">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-medium">{tip.title}</span>
                  <span className="mt-1 block text-sm text-pretty text-neutral-500">{tip.about}</span>
                </span>
                <span className="shrink-0 text-xs text-neutral-600 tabular-nums">{tip.seconds}s</span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
