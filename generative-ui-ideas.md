# Generative UI — 30 Animated Workflow Components

Ideas in the same format as the "Generative UI #3 – Database migration" post (522 likes, 17K views): a chat prompt, an agent working through a real tool, a stateful component that moves through several steps, and a moment where the user has to decide something.

## What makes the reference work

1. **A real request in plain language.** "Can we run this migration on Supabase" — anyone watching knows what's happening right away.
2. **A real connector.** The tool's logo and name, plus a status like "Dry-ran it on acme-prod ✓", make it feel like a product rather than a Dribbble shot.
3. **Realistic data.** UUIDs, emails, `NULL` cells and real SQL. Fake-looking data kills belief.
4. **Visible progress.** Tabs tick ✓ one at a time, a scan line sweeps the rows, `NULL` cells fill in, and a "Running 3.4s" timer counts up.
5. **The composer stays on screen.** Keeping the chat input in frame says "this is generated inside a conversation".

Every idea below uses the same shell:

```
[user bubble]  →  [connector + status line]  →  [one sentence from the agent]
→  [stateful card: header · steps/tabs · live body · footer (code/receipt)]
→  [user intervention]  →  [resolved state]  →  [composer]
```

Each idea lists: **Prompt** · **Connector** · **Steps** · **User steps in** · **Signature motion**.

---

## Dev & Infra

### 01 · Deploy rollback
**Prompt:** "Checkout is throwing 500s since the last deploy, fix it" · **Connector:** Vercel
**Steps:**
1. An error-rate sparkline spikes red at a deploy marker.
2. The agent bisects recent commits. The list narrows (halves fade out) until one commit is left.
3. That commit's diff expands inline and the offending line is highlighted.
4. A traffic-shift bar slides from the bad deployment to the previous one, 0 → 100%.
5. The error line falls back to baseline and the status turns "Healthy".

**User steps in:** Choose "Roll back" or "Hotfix forward" (two cards; the chosen one expands with `layoutId`).
**Signature motion:** Bisect narrowing; the traffic bar draining between two deployment pills.

### 02 · PR review with suggested fix
**Prompt:** "Review #482 before I merge" · **Connector:** GitHub
**Steps:**
1. A file tree appears with a heat bar per file showing risk.
2. Inline review comments pop in on specific lines, staggered.
3. One comment carries a "suggested change" block.
4. Accepting it morphs the diff lines from old to new, character by character.
5. CI checks run as a row of spinners that resolve to ✓ one by one.

**User steps in:** Accept or dismiss each suggestion; "Approve & merge" unlocks once checks pass.
**Signature motion:** Text morph on the diff line; the checks resolving like dominoes.

### 03 · Merge conflict resolver
**Prompt:** "Rebase my branch onto main" · **Connector:** Git (local)
**Steps:**
1. The commit graph replays with dots sliding onto main.
2. It stops at a conflict and a three-way panel opens (ours / base / theirs).
3. The agent proposes a resolution for each hunk.
4. Tests rerun.
5. The graph finishes linear.

**User steps in:** Choose ours / theirs / agent for each hunk; the chosen side slides into the result pane.
**Signature motion:** Commits physically rebasing along an SVG path.

### 04 · Incident response
**Prompt:** "p95 latency on /search just doubled" · **Connector:** Datadog
**Steps:**
1. The latency chart is annotated.
2. A log stream scrolls fast, and the anomalous lines freeze and lift out of it.
3. A trace waterfall draws its spans; one span turns red (a DB call).
4. The runbook suggests "Scale read replicas 2 → 4".
5. New replica tiles boot (skeleton → green) and latency drops.

**User steps in:** Approve the runbook step with a hold-to-confirm button.
**Signature motion:** Log lines freezing mid-scroll; the waterfall spans drawing left to right.

### 05 · Feature flag rollout
**Prompt:** "Roll out new-checkout to everyone, carefully" · **Connector:** PostHog
**Steps:**
1. The rollout ring advances 1% → 5% → 25%, with a hold timer between stages.
2. Guardrail metrics (conversion, errors) track live as sparklines.
3. At 25%, a guardrail breaches and the rollout auto-pauses (the ring shakes, then locks).
4. The agent shows the cohort breakdown: Safari only.

**User steps in:** "Exclude Safari & continue" or "Roll back to 0%".
**Signature motion:** The percentage ring filling in stages; the auto-pause lock snapping shut.

### 06 · Dependency vulnerability fix
**Prompt:** "Fix the critical CVE Dependabot flagged" · **Connector:** GitHub / Snyk
**Steps:**
1. The dependency tree renders and the vulnerable node pulses red.
2. The path from root to the vulnerable package highlights.
3. Upgrade options appear with breaking-change badges.
4. The tree re-resolves, and nodes swap versions with a flip.
5. Tests run and a PR opens.

**User steps in:** Choose the upgrade version (patch vs major).
**Signature motion:** The highlighted path through the tree; version labels flipping.

### 07 · API key rotation
**Prompt:** "Our OpenAI key leaked, rotate it everywhere" · **Connector:** 1Password + Vercel + AWS
**Steps:**
1. The key is found in 6 places; a graph fans out from the key to each service.
2. A new key is generated (masked characters scramble in).
3. Each service updates in turn and its edge redraws in green.
4. Health checks pass.
5. A countdown starts before the old key is revoked.

**User steps in:** Confirm revoke, or cancel during the countdown.
**Signature motion:** The fan-out graph edges redrawing one by one; the scramble text.

### 08 · Point-in-time restore
**Prompt:** "Someone deleted all orders from yesterday, bring them back" · **Connector:** Neon / Supabase
**Steps:**
1. A timeline scrubber of writes shows a cliff where the rows were deleted.
2. The agent places the cursor just before the delete.
3. A diff table shows the 1,204 rows that will come back.
4. Restore to a branch, then merge into main.

**User steps in:** Drag the scrubber to fine-tune the restore point; row counts update live.
**Signature motion:** The deleted rows "un-deleting" back into the table (strike-through reverses).

### 09 · Domain + DNS setup
**Prompt:** "Get me a domain for my app 'Lumen' and hook it up" · **Connector:** Cloudflare
**Steps:**
1. Availability is checked across TLDs as pills; taken ones are struck through.
2. The DNS records table types itself in.
3. A propagation world map shows dots turning green region by region.
4. The SSL certificate is issued (lock icon assembles).

**User steps in:** Pick a domain from the suggestions, showing price.
**Signature motion:** The propagation map; the lock building itself.

### 10 · App Store release
**Prompt:** "Ship v2.4 to the App Store" · **Connector:** App Store Connect
**Steps:**
1. The build uploads and processes.
2. Screenshots are generated for every device size (the frames fan out like a deck).
3. A review checklist ticks itself off.
4. A phased-release ramp chart appears (1% → 100% over 7 days).

**User steps in:** Edit the "What's New" text inline, then submit.
**Signature motion:** The device frames fanning out with each screenshot rendering in.

---

## Money

### 11 · Duplicate charge refunds
**Prompt:** "Refund everyone who got double-charged on Oct 12" · **Connector:** Stripe
**Steps:**
1. Charges scan in and duplicate pairs pull together and link.
2. A total-to-refund counter ticks up.
3. Refunds process row by row (pending → refunded pill).
4. A summary receipt prints out from the card.

**User steps in:** Untick a few customers (already refunded manually); the total recalculates.
**Signature motion:** Duplicate rows magnetising together; the receipt printing.

### 12 · Bank reconciliation
**Prompt:** "Reconcile October" · **Connector:** QuickBooks
**Steps:**
1. Bank transactions sit on the left and invoices on the right.
2. Matching lines draw between them (an SVG path per match).
3. Unmatched items float to the bottom.
4. The "Reconciled 94%" bar fills.

**User steps in:** Drag an unmatched transaction onto an invoice to match it by hand.
**Signature motion:** The connection lines drawing; drag-to-match snapping.

### 13 · Expense report from receipts
**Prompt:** "File my expenses from the Berlin trip" · **Connector:** Ramp / Expensify
**Steps:**
1. Receipt photos drop in as a stack.
2. An OCR scan line sweeps each one and fields fly out into table rows.
3. Each row is categorised (an icon morphs into place).
4. A policy check flags one row (alcohol).
5. An approval chain of avatars lights up one by one.

**User steps in:** Remove or justify the flagged expense with a short note.
**Signature motion:** Scan line → fields flying into cells.

### 14 · International payroll
**Prompt:** "Run payroll for October" · **Connector:** Deel / Gusto
**Steps:**
1. The employee list loads with hours imported.
2. Each salary splits into a stacked bar (net / tax / benefits).
3. FX conversion shows per country with a live ticking rate.
4. Funds go out (flag chips light up per country).

**User steps in:** Approve a flagged overtime anomaly.
**Signature motion:** Salary bars splitting into stacked segments.

### 15 · International wire with FX
**Prompt:** "Send €12,000 to our contractor in Lisbon" · **Connector:** Wise / Mercury
**Steps:**
1. The amount locks in while the FX rate ticks live, with a 30s lock timer.
2. A compliance check runs.
3. The 2FA step appears.
4. A parcel-style tracker follows the money (Sent → Intermediary → Received).

**User steps in:** Enter the OTP (6 digit slots with a shake on error).
**Signature motion:** The rate-lock countdown ring; the tracker dot travelling.

### 16 · Cloud cost cleanup
**Prompt:** "Why is our AWS bill up 40%?" · **Connector:** AWS
**Steps:**
1. A cost treemap renders and one block is oversized.
2. Drilling in shows idle resources (forgotten GPU instances).
3. Rightsizing suggestions appear.
4. A savings counter animates.

**User steps in:** Multi-select the resources to stop; the treemap reflows live.
**Signature motion:** The treemap reflowing as blocks shrink.

---

## Product, Data & Design

### 17 · Funnel drop-off investigation
**Prompt:** "Why did signups drop this week?" · **Connector:** PostHog / Amplitude
**Steps:**
1. Funnel bars render and one step drops sharply.
2. A segment breakdown splits that bar by device.
3. Session replay thumbnails play muted in a grid.
4. The agent forms a hypothesis and drafts an A/B experiment.

**User steps in:** Set the variant split with a draggable divider.
**Signature motion:** The funnel bar splitting into segments; the replay grid.

### 18 · CSV import into CRM
**Prompt:** "Import this leads.csv into HubSpot" · **Connector:** HubSpot
**Steps:**
1. CSV headers sit on the left and CRM fields on the right; mapping lines draw between them.
2. Duplicates are detected and two contact cards slide together.
3. Rows import with a progress bar.

**User steps in:** Resolve a merge conflict by picking which value wins for each field.
**Signature motion:** The mapping lines; two cards merging into one.

### 19 · Figma → code handoff
**Prompt:** "Turn this Figma frame into a component" · **Connector:** Figma
**Steps:**
1. The frame's layers parse into a tree.
2. Colour swatches and type styles fly into a tokens list.
3. Layers map to existing components (a badge appears per match).
4. Code streams in and a live preview renders beside the frame.

**User steps in:** Map an ambiguous layer ("is this a Button or a Link?").
**Signature motion:** Tokens flying out of the design into the list.

### 20 · Localization rollout
**Prompt:** "Translate the onboarding into German, Japanese, Arabic" · **Connector:** Lokalise / Crowdin
**Steps:**
1. The strings table gains a column per language, filling cell by cell.
2. A UI preview flips between languages; Arabic mirrors to right-to-left.
3. Overflow is detected and the German button text spills out with a red outline.

**User steps in:** Pick the shorter alternative translation from 3 suggestions.
**Signature motion:** The right-to-left mirror flip; the overflow highlight.

### 21 · Sprint planning
**Prompt:** "Plan next sprint from the backlog" · **Connector:** Linear
**Steps:**
1. Backlog cards get point estimates (badges pop).
2. Cards distribute to engineers and each capacity bar fills.
3. One engineer overflows (the bar turns amber and wobbles).

**User steps in:** Drag a card to the next sprint or to another engineer; the bars rebalance with springs.
**Signature motion:** Capacity bars filling and rebalancing.

### 22 · Podcast → short clips
**Prompt:** "Cut 3 clips from this episode for Reels" · **Connector:** Descript / YouTube
**Steps:**
1. A waveform and transcript load.
2. Highlight regions light up on the waveform.
3. Clips cut out and lift off the timeline.
4. Captions burn in word by word.
5. The frame morphs 16:9 → 9:16 with smart reframing.

**User steps in:** Drag the trim handles on a clip.
**Signature motion:** The aspect-ratio morph; karaoke captions.

### 23 · Email campaign send
**Prompt:** "Send the launch email to active users in the EU" · **Connector:** Resend / Loops
**Steps:**
1. Segment filters stack and the audience count rolls down (48,210 → 9,804).
2. The preview toggles between light and dark mode.
3. A test send goes out.
4. Sending runs with live delivered / opened counters.

**User steps in:** Approve, or schedule with a time picker.
**Signature motion:** The rolling audience counter.

---

## Ops & Everyday

### 24 · Flight rebooking
**Prompt:** "My flight to Tokyo got cancelled" · **Connector:** an airline / Duffel
**Steps:**
1. The cancelled flight card cracks or strikes through.
2. Alternatives appear as horizontal timelines with layover segments.
3. A seat map follows the chosen option.
4. A boarding pass assembles.

**User steps in:** Pick a flight, then pick a seat on the seat map.
**Signature motion:** The layover timelines; the boarding pass building piece by piece.

### 25 · Hiring pipeline + interview scheduling
**Prompt:** "Shortlist the frontend applicants and book interviews" · **Connector:** Ashby + Google Calendar
**Steps:**
1. Resumes are scored (ring meters).
2. The top candidates move across a kanban.
3. The interviewers' calendars overlay and free slots crystallise.
4. Invites are sent.

**User steps in:** Choose a time slot from the overlap grid.
**Signature motion:** Calendar layers stacking with the overlap highlighting.

### 26 · Inventory restock
**Prompt:** "What do I need to reorder this week?" · **Connector:** Shopify
**Steps:**
1. Low-stock products appear with sales-velocity sparklines.
2. A forecast line projects the stock-out date.
3. A purchase order to the supplier assembles line by line.

**User steps in:** Adjust quantities with steppers; the PO total and stock-out date update live.
**Signature motion:** The forecast line extending; the PO document building.

### 27 · Support ticket → refund + reply
**Prompt:** "Handle the angry tickets from this morning" · **Connector:** Intercom / Zendesk
**Steps:**
1. Tickets cluster by issue (bubbles group together).
2. Sentiment meters appear.
3. Order lookups show inline.
4. Replies are drafted.

**User steps in:** Adjust the tone with a slider (formal ↔ friendly) and watch the draft rewrite, then send.
**Signature motion:** Bubbles clustering; the text rewriting as the slider moves.

### 28 · Contract redline + signature
**Prompt:** "Review this vendor contract and send it for signature" · **Connector:** DocuSign
**Steps:**
1. Clauses highlight by risk colour.
2. Redlines animate in (strike-through draws, insertions type in).
3. A summary of the changes appears.
4. The document is sent and the signature draws itself along an SVG path.

**User steps in:** Accept or reject each redline.
**Signature motion:** Strike-throughs drawing; the handwritten signature path.

### 29 · Meal plan → grocery cart
**Prompt:** "Plan 5 dinners for two and order the groceries" · **Connector:** Instacart
**Steps:**
1. Recipe cards appear.
2. Ingredients aggregate and duplicates merge (2 onions + 1 onion → 3 onions).
3. A pantry check runs.
4. The cart fills, with substitutions where something is out of stock.

**User steps in:** Untick what you already have; accept or reject substitutions.
**Signature motion:** Ingredient chips merging with count roll-ups.

### 30 · Car insurance claim
**Prompt:** "Someone hit my car in the parking lot" · **Connector:** an insurer (Lemonade-style)
**Steps:**
1. Photos upload.
2. Damaged areas highlight on a car diagram (top-down SVG).
3. Estimate line items appear (bumper, paint, labour).
4. A repair shop is booked on a mini map.

**User steps in:** Confirm the damage areas by tapping regions on the car diagram, and pick the repair shop.
**Signature motion:** Damage zones pulsing on the diagram; the estimate total stacking up.

---

## Reusable pieces to build once

These show up in almost every idea. Build them first and each post after that gets faster:

- **Connector header:** logo, name, status line with a check or spinner, and a running timer.
- **Step tabs:** each tab goes from pending to spinner to ✓, with an auto-advance and a `layoutId` underline.
- **Scan line:** a gradient bar sweeping over rows or images.
- **Number ticker:** rolling digits for counts and money.
- **Draw-on line:** SVG `pathLength` for connections, graphs and signatures.
- **Confirm controls:** hold-to-confirm, slide-to-confirm, and a countdown with cancel.
- **Code footer:** a tag plus a mono line that types itself and truncates with "…".
- **Composer shell:** the chat input at the bottom, so every clip reads as generative UI.
