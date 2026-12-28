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
    id: "motion",
    label: "Motion",
    heading: "Motion",
    about: "Interaction and animation studies, each storyboarded.",
    entries: [
      {
        href: "/approve",
        title: "Motion studies",
        about:
          "Approve or reject, feedback, subscribe, a profile gate and a roster that opens into a dossier: layout morphs, FLIP and confetti.",
      },
      {
        href: "/interpolation",
        title: "Covers to cylinder",
        about: "Pick a category cover and it travels and grows into the centre card of a cylinder.",
      },
      {
        href: "/negroni",
        title: "Negroni card",
        about: "A storyboarded card for an Italian Negroni.",
      },
      {
        href: "/loaders-typesafe",
        title: "Orbital loaders",
        about: "A gallery of loaders, light and dark, at several sizes.",
      },
      {
        href: "/designs",
        title: "Stacked tower",
        about: "An illustration tuned live with dials, and a notes card.",
      },
    ],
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
  {
    id: "prototypes",
    label: "Prototypes",
    heading: "Prototypes",
    about: "Type and layout experiments along curves.",
    entries: [
      {
        href: "/prototypes/curve-type",
        title: "Curve type",
        about: "Six ways a line of glyphs can move: compose, gravity, pluck, signal, unfurl and wake.",
      },
      {
        href: "/prototypes/curve-paragraph",
        title: "Curve paragraph",
        about: "Ten paragraph effects, from breathe and ink to scramble and vortex.",
      },
      {
        href: "/prototypes/curve-sections",
        title: "Curve sections",
        about: "Four section transitions: flip, orbit, river and terrain.",
      },
    ],
  },
];
