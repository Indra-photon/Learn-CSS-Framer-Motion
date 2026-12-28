"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState, type MouseEvent } from "react";

import { cn } from "@/lib/utils";

import type { Category } from "./catalog";

/* ─────────────────────────────────────────────────────────
 * HOME INDEX · a sticky navbar of categories over the list of one.
 *
 * The tab lives in the URL (/?c=webgl, Tips is plain /), so a category
 * can be linked, but switching is client-side: the pill slides to the
 * new tab on one spring and the list fades in, with no round trip.
 * Back and forward walk the tabs. Cmd/Ctrl-click opens a tab in a new
 * browser tab, as any link would.
 * ───────────────────────────────────────────────────────── */

const PILL = { type: "spring" as const, visualDuration: 0.3, bounce: 0 };
const LIST = { duration: 0.2, ease: [0.23, 1, 0.32, 1] as const };

const hrefFor = (id: string, first: string) => (id === first ? "/" : `/?c=${id}`);

export function HomeIndex({ categories, initial }: { categories: Category[]; initial: string }) {
  const first = categories[0].id;
  const [active, setActive] = useState(initial);
  const switched = useRef(false);

  // Back and forward: read the tab back out of the URL.
  useEffect(() => {
    const onPop = () => {
      const id = new URLSearchParams(window.location.search).get("c");
      setActive(categories.some((c) => c.id === id) ? (id as string) : first);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [categories, first]);

  const pick = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    if (id === active) return;
    switched.current = true;
    setActive(id);
    window.history.pushState(null, "", hrefFor(id, first));
  };

  const category = categories.find((c) => c.id === active) ?? categories[0];

  return (
    <div
      className="min-h-dvh bg-[#0a0a0a] text-neutral-100 antialiased"
      style={{ fontFamily: "var(--font-geist-sans), system-ui, sans-serif" }}
    >
      <nav
        aria-label="Categories"
        className="sticky top-0 z-10 bg-[#0a0a0a]/80 shadow-[0_1px_0_rgb(255_255_255/0.06)] backdrop-blur-md"
      >
        {/* px-3 + each tab's px-3 puts the first label on the content's edge. */}
        <div className="mx-auto flex max-w-2xl gap-1 overflow-x-auto px-3 py-3 [scrollbar-width:none]">
          {categories.map((c) => {
            const on = c.id === active;
            return (
              <a
                key={c.id}
                href={hrefFor(c.id, first)}
                onClick={(event) => pick(event, c.id)}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "relative flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-400",
                  on ? "text-neutral-100" : "text-neutral-500 hover:text-neutral-300",
                )}
              >
                {on && (
                  <motion.span
                    layoutId="home-tab"
                    className="absolute inset-0 rounded-full bg-white/[0.08]"
                    transition={PILL}
                  />
                )}
                <span className="relative">{c.label}</span>
                <span className="relative text-xs text-neutral-600 tabular-nums">{c.entries.length}</span>
              </a>
            );
          })}
        </div>
      </nav>

      <main className="mx-auto max-w-2xl px-6 pt-12 pb-24">
        {/* A div, not a section: globals.css makes every <section> a full-height grid. */}
        <motion.div
          key={category.id}
          initial={switched.current ? { opacity: 0, y: 4 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={LIST}
        >
          <h1 className="text-lg font-medium">{category.heading}</h1>
          <p className="mt-1 text-sm text-neutral-500">{category.about}</p>

          <ol className="mt-10 flex flex-col gap-1">
            {category.entries.map((entry, i) => (
              <li key={entry.href}>
                <Link
                  href={entry.href}
                  className="-mx-3 flex items-baseline gap-4 rounded-xl px-3 py-4 transition-colors duration-150 ease-out hover:bg-white/[0.04] focus-visible:bg-white/[0.04] focus-visible:outline-none"
                >
                  <span className="w-5 shrink-0 text-xs text-neutral-600 tabular-nums">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-medium">{entry.title}</span>
                    <span className="mt-1 block text-sm text-pretty text-neutral-500">{entry.about}</span>
                  </span>
                  {entry.meta ? (
                    <span className="shrink-0 text-xs text-neutral-600 tabular-nums">{entry.meta}</span>
                  ) : (
                    <span
                      className="hidden shrink-0 text-xs text-neutral-600 sm:block"
                      style={{ fontFamily: "var(--font-geist-mono), ui-monospace, monospace" }}
                    >
                      {entry.href}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ol>
        </motion.div>
      </main>
    </div>
  );
}
