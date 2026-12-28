import { TIPS } from "@/components/tips/tips";

/* Everything this app has, by category, for the homepage. A new route
 * gets one entry here; a new tip only needs its entry in tips.ts. */

export type Entry = {
  href: string;
  title: string;
  about: string;
  /** Shown on the right of the row: a tip's length; otherwise the route. */
  meta?: string;
};

export type Category = {
  id: string;
  label: string; //   the tab
  heading: string; // the page title under it
  about: string;
  entries: Entry[];
};

export const CATEGORIES: Category[] = [
  {
    id: "tips",
    label: "Tips",
    heading: "Design engineering tips",
    about: "One tip, one short video. Each plays once on load. Press R to replay.",
    entries: TIPS.map((tip) => ({
      href: `/tips/${tip.slug}`,
      title: tip.title,
      about: tip.about,
      meta: `${tip.seconds}s`,
    })),
  },
  {
    id: "webgl",
    label: "WebGL",
    heading: "WebGL",
    about: "Three.js and shaders laid over the page.",
    entries: [
      {
        href: "/webgl/effects/ripple",
        title: "Water ripple",
        about: "A water ripple turns one photo into the next.",
      },
      {
        href: "/webgl/effects",
        title: "Effects gallery",
        about: "Shader effects, each card naming the physical idea behind it.",
      },
      {
        href: "/webgl",
        title: "Ripple material",
        about: "The same WebGL image with its default material and with a ripple.",
      },
    ],
  },
];
