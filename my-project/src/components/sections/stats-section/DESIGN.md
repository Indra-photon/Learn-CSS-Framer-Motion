# Smoke stat cards: design notes

These notes are for anyone, person or AI, changing this section. They
record every value the design depends on and the rules that keep it
working. Read the four lists first: **Visual design**, **Interface
design**, **Do** and **Don't**. They come from two reviews of the
section, one of its design and one of its motion, grouped together. The
tables after them are the reference for each value.

The section is five files. `stats-section.tsx` is a server component:
the heading, the note and the cards. Each card is a `Smoke` box
(`smoke.tsx`, server) with one canvas behind its content
(`smoke-canvas.tsx`, the only client code), drawn by `smoke-engine.ts`
from the numbers in `smoke-config.ts`. The four smoke files are the
Smoke background, shipped with the section. A screenshot shows only the
resting state: the cards answer the pointer, so read Interface design
before changing anything.

## Visual design

What the section looks like, and why it holds together.

- **A closed hairline grid.** One frame, 72rem wide at most, with a
  line round the outside, one under the header, one between the heading
  and the note, and one between each pair of cards. Nothing runs past
  the frame on any side: no line reaches the window's edge or the
  section's top or foot. On a phone it is one column with a line
  between each cell.
- **Lines are 1px, the text colour at 10%.** They are not borders. The
  frame is filled with the line colour, and the cells, each filled with
  the page colour, sit 1px apart and 1px in from its edge. A filled
  card takes its whole cell, so the lines stay between cards.
- **Everything sits in a cell, 24px in.** The heading takes the first
  two columns, the note and call to action the third, each card one
  column. The heading, the figures and their lines share one left edge.
- **No rounded corners.** Every corner is square: the cards, the call
  to action, its icon box, the focus rings. The arrow has square ends.
  The smoke is the only soft thing here, and that contrast is the
  design.
- **Cards have no edge of their own.** No shadow, no border: the grid
  is the edge. At rest a card is the page's colour.
- **Each card has its own colour**, seen only when it is pointed at.
  The demo's three (violet, burnt orange, deep teal) each give white
  text 5:1 or more.
- **The call to action is neutral.** It is filled with `color`, the
  theme's `foreground` by default, so the three card colours stay the
  only colours. Its label, its icon box and what its smoke thins to are
  `ink`, the theme's `background`. In dark mode the two swap with the
  theme.
- **Its icon box is a plain square of the ink colour**, 48px, set 4px
  in from the button's top, right and bottom, holding a 20px arrow in
  the button's colour. The smoke is not drawn in it.
- **Three text sizes, two weights.** The heading at 36px (48px from
  `md`), figures at 48px (60px from `md`), everything else at 17px
  (1.0625rem, line height 1.5). Weights are 400 and 500. Nothing is
  under 17px.
- **The smoke is a pale gap in the colour.** On a card it clears at
  most 68% of the colour (`strength` 0.85 × 0.8). In the call to action
  it is fainter (0.55): there it thins to the colour the label is
  written in, so a solid cloud would hide the label.

## Interface design

How it behaves on a page.

- **The call to action is always lit.** Its smoke wanders slowly on its
  own (`reveal="always"`), so the one thing to click is the one thing
  moving. Point at it and the smoke follows the pointer along it.
- **It is a button before the canvas draws.** Its fill is its own
  background colour; the smoke is given `paper` to thin to. Without
  WebGL it is a plain filled button.
- **Its arrow moves 2px right** on hover and focus, 200ms ease-out.
- **A card draws nothing at rest.** Its canvas sleeps until a pointer
  or focus arrives, and stops again when the colour has faded.
- **Point at a card and it fills** with its colour: 90% in about 230ms.
- **Text turns white with the fill**, on a 200ms ease-out colour
  transition, so the two read as one change.
- **The smoke comes over from the top right** of the card, where it
  rests clear of the figure, and follows the pointer, trailing behind.
- **Leaving fades it** in about 290ms, the smoke staying where it was.
  Sweeping along the row lights one card at a time.
- **Focus counts.** A stat with an `href` makes its card a link; Tab to
  it and the card fills. Focus rings are square and 2px: 4px outside
  the call to action, 4px inside a card (its neighbours are 1px away).
- **Touch screens** have no hover, so every card shows its colour all
  the time, with white text.
- **Reduced motion:** colours change at once, all smoke holds still and
  the arrow does not move.
- **A card's text never depends on `:hover`.** It follows `data-shown`
  on the card, set for hover, focus and touch alike.

## Do

- Keep every corner square. If the product is rounded, this is the
  wrong section, not a setting.
- Keep three stats: the grid has three columns.
- Keep figures short: "4.2×", "38 min", "9 in 10".
- Give each card its own `color`, and check white reads on it (4.5:1).
- Keep the call to action neutral, or give it one colour that is not a
  card's.
- When you set `color`, set an `ink` that reads on it (4.5:1 or more).
- Draw any new line the way the grid does: a 1px gap between two
  cells on the frame's colour, never a border.
- Change the smoke through `Smoke`'s props (`strength`, `size`,
  `variant`), not inside the smoke files.

## Don't

- Don't add `rounded-*` anywhere, the focus rings included.
- Don't add a shadow or a border to a card: the grid is its edge.
- Don't widen the 1px gaps between cells: the gap is the line.
- Don't run a line past the frame, to the window's edge or into the
  section's padding.
- Don't raise the lines past about 15%: they become the loudest thing
  in a resting section.
- Don't use `group-hover` for a card's text: it misses touch and
  keyboard, and leaves dark text on the colour.
- Don't set `reveal="always"` on the cards: the row then has no resting
  state and nothing to point at.
- Don't raise the call to action's smoke `strength` past about 0.65:
  the label fades into the cloud.
- Don't add text under 17px, or a third weight.

## Values

| Value                  | Is                                              | Why                                          |
| ---------------------- | ----------------------------------------------- | -------------------------------------------- |
| Corner radius          | 0, everywhere                                   | the smoke is the only soft thing             |
| Hairlines              | 1px, `foreground` at 10%, inside the frame only | seen, but quieter than any text              |
| Columns                | 3 equal, in 72rem at most                       | cards stay near square                       |
| Section padding        | 20 → 32 → 40px sides, 80 → 96px ends            | clear space round the frame                  |
| Small text             | 17px (1.0625rem), line height 1.5               | the note, the lines, the button's label      |
| Cell padding           | 24px sides; header cells 32px, 48px from `md`   | one left edge for all text                   |
| Card height            | 14rem, 20rem from `md`                          | room between figure and line for the smoke   |
| Call to action         | 56px tall, label 20px in                        | a comfortable target on touch                |
| Icon box               | 48px square, 4px in, arrow 20px                 |                                              |
| Arrow move             | 2px right                                       | enough to see, not a slide                   |
| Colour transitions     | 200ms ease-out                                  | match the fill                               |
| Smoke `strength`, card | 0.85                                            | keeps text readable over the cloud           |
| Smoke `strength`, CTA  | 0.55                                            | keeps the label readable                     |
| Smoke `size`, CTA      | 2                                               | the button is short; a default cloud is lost |

The smoke's own values (the trail, the curl, the fade) are in
`smoke-config.ts`, each with its safe range.
