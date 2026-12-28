/* The tip series, in posting order. Each tip is one 16:9 page under
 * /tips/<slug> that plays once on load (R replays), made to be screen
 * recorded. `code` is the tip's id in the ideas list (craftUI Pro's
 * design-engineering-tips.md). */

export type Tip = {
  slug: string;
  code: string;
  title: string;
  about: string;
  seconds: number; // about how long the video runs
};

export const TIPS: Tip[] = [
  {
    slug: "springs-retarget",
    code: "I2",
    title: "Springs keep their speed; eased transitions restart from zero",
    about: "Click a toggle, then click again before it lands. The eased one stops dead and starts over; the spring keeps its speed and turns.",
    seconds: 12,
  },
];
