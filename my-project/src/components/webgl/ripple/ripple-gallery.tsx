"use client";

import { useRef, useState } from "react";
import { type RippleHandle, RippleSurface } from "./ripple-surface";

/* RippleGallery — slides that ripple in from where you click.
 * Brand: Hollow Lake, a handful of cabins on quiet water.
 * Click the photo (or a thumbnail) and the next view spreads out from that
 * point like a stone dropped in the lake. */

const PLACES = [
  {
    src: "/webgl/ripple/lake-1.jpg",
    name: "The Boathouse",
    detail: "Sleeps 4 · Private pier",
  },
  {
    src: "/webgl/ripple/lake-2.jpg",
    name: "Reed Dock Cabin",
    detail: "Sleeps 2 · Wood-fired sauna",
  },
  {
    src: "/webgl/ripple/lake-3.jpg",
    name: "Island View House",
    detail: "Sleeps 6 · Rowing boat",
  },
  {
    src: "/webgl/ripple/lake-4.jpg",
    name: "Fog Bay Studio",
    detail: "Sleeps 2 · Floor-to-ceiling view",
  },
];

export function RippleGallery() {
  const surface = useRef<RippleHandle>(null);
  const [index, setIndex] = useState(0);

  const go = (next: number, x = 0.5, y = 0.5) => {
    if (next === index) return;
    setIndex(next);
    surface.current?.reveal(next, x, y);
  };

  return (
    <div
      role="region"
      aria-label="Hollow Lake cabins"
      className="bg-[oklch(0.93_0.01_200)] px-12 py-28 text-[oklch(0.27_0.02_220)]"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-10">
        <div className="flex items-end justify-between gap-12">
          <div className="flex flex-col gap-4">
            <span className="text-sm tracking-[0.18em] uppercase opacity-60">
              Hollow Lake · Cabins
            </span>
            <h2 className="font-serif text-6xl leading-[1.02] tracking-tight text-balance">
              Four places to do nothing.
            </h2>
          </div>
          <p className="max-w-sm text-lg leading-relaxed text-pretty opacity-75">
            Click the water to drift to the next one.
          </p>
        </div>

        <RippleSurface
          ref={surface}
          images={PLACES.map((p) => p.src)}
          alt={`${PLACES[index].name}, ${PLACES[index].detail}`}
          splash={false}
          wake={0.7}
          damping={0.988}
          revealSpeed={0.85}
          className="aspect-[16/8] w-full cursor-pointer rounded-[28px]"
        >
          {/* A transparent button over the photo: click → next, from there. */}
          <button
            type="button"
            aria-label="Next cabin"
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              go(
                (index + 1) % PLACES.length,
                (e.clientX - r.left) / r.width,
                (e.clientY - r.top) / r.height,
              );
            }}
            className="absolute inset-0 cursor-pointer"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-[oklch(0.2_0.02_220/0.55)] to-transparent px-8 pt-24 pb-7 text-white">
            <div className="flex flex-col gap-1">
              <span className="font-serif text-4xl">{PLACES[index].name}</span>
              <span className="text-sm opacity-85">{PLACES[index].detail}</span>
            </div>
            <span className="text-sm tabular-nums opacity-85">
              {String(index + 1).padStart(2, "0")} /{" "}
              {String(PLACES.length).padStart(2, "0")}
            </span>
          </div>
        </RippleSurface>

        <div className="grid grid-cols-4 gap-4">
          {PLACES.map((p, i) => (
            <button
              key={p.src}
              type="button"
              onClick={() => go(i, (i + 0.5) / PLACES.length, 0.95)}
              aria-current={i === index}
              className="group flex flex-col gap-2 text-start"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- small thumbnails */}
              <img
                src={p.src}
                alt=""
                className={`aspect-[16/10] w-full rounded-2xl object-cover transition-opacity duration-300 ${
                  i === index
                    ? "opacity-100"
                    : "opacity-55 group-hover:opacity-80"
                }`}
              />
              <span
                className={`text-sm ${i === index ? "font-medium" : "opacity-60"}`}
              >
                {p.name}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
