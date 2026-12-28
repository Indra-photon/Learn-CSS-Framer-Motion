# Selects — Product Requirements (v1)

> **Code name:** `selects`. The brand name is decided before M2. In film editing, "selects" are the best takes an editor pulls for the cut.
> **Status:** planning complete, confirmed 2026-11-15; updated the same day with the M0 Shorts sprint, the motion-component layer and Claude-only clip picking. Decision log: [decisions.md](./decisions.md).
> **Owner:** solo founder, part-time (10–15 h/week), hosted APIs only.
> **Where this lives:** these docs move into the new product folder (`~/Desktop/Projects/selects`) before any code is written.

---

## 1. One-liner

**Long video in, 5 shipped Shorts in 10 minutes. You review, you don't edit.**

Selects turns a long YouTube video (later, a video podcast) into ranked, ready-to-post vertical Shorts and 16:9 highlights, each with animated captions, a hook, auto-placed motion components and a CTA. The product is built around reviewing clips quickly rather than editing them.

### v1 at a glance

**Stage 1 — M0 Shorts sprint (no UI):** 5–10 full videos → **50–60 rendered Shorts and Reels**. Each Short has:
- Claude-picked moments with sentence-snapped cuts
- one caption template
- a hook headline
- auto zoom-ins
- up to 3 auto-placed motion components
- a face-tracked crop
- a CTA end card

These Shorts prove that the clip picks are good and become the first go-to-market material (§15).

**Stage 2 — M1 core loop (smallest product to validate demand):** upload → ranked picks with reasons → **Review mode** (keep/skip, start or end one sentence earlier or later) → vertical MP4 export, plus a "time spent" counter.

**Full v1 (by launch):**

| Area | What ships |
|---|---|
| Input | Audio-first upload (first clips < 3 min), Drive/Dropbox links, analyze-range, length/count presets, "what to look for" prompt |
| Picks | Ranked, story-complete, one-line reasons + tags, channel taste memory |
| Review | Keyboard Review mode (default view), "Keep top 5 and export", one-click fixes, mobile swipe review |
| Styling | 8–10 handmade caption templates, hook headline (+ cold open), auto zoom-ins, **library of 5 motion components auto-placed**, brand kit, CTA end card |
| Captions | Flags its own uncertain words ("3 words to check"), channel vocabulary |
| Outputs | 9:16 Shorts, 16:9 highlights, YouTube chapters + descriptions, MP4/SRT/VTT/ZIP |
| Account | Workspace → Channel → Video → Clips, sample-project onboarding, live processing screen, Dodo payments |
| After launch (v1.1) | Agency tier: batch queue, client review links, roles |

---

## 2. Problem

AI clippers (Opus Clip and similar) turn hours of video into dozens of *candidate* clips. Creators then spend their time sorting and fixing them:

- **Review is now the bottleneck.** "AI doesn't create Shorts. It creates options." One creator reports about 40 min "mostly spent reviewing and rejecting" ([dev.to](https://dev.to/yukinoshita/i-tried-editing-30-shorts-with-ai-in-7-days-heres-what-actually-changed-4h1n), [ClipSpeed](https://www.clipspeed.ai/blog/stop-editing-shorts-manually.html)).
- **Bad picks and cut-off thoughts.** "You didn't use the good parts." "The clips … get cut off before the idea is finished." ([eesel](https://www.eesel.ai/blog/opusclip-reviews), [G2](https://www.g2.com/products/opus-clip/reviews)).
- **Fixing captions.** "I spent almost 2 hours fixing subtitles manually for just 5 Shorts" (dev.to).
- **Waiting.** Opus's own docs quote **20–40 min** for ClipAnything processing ([help](https://help.opus.pro/docs/article/clipanything-qa-4.md)).
- **Billing distrust.** Credits are charged per imported minute and expire after 60 days. This is the top Trustpilot complaint ([Trustpilot](https://www.trustpilot.com/review/opus.pro)).

Meanwhile **basic clipping is now free.** YouTube Studio suggests clips and adds captions with a blurred crop. TikTok Smart Split clips, reframes and captions. CapCut does long-to-short for free.

---

## 3. Target users

| Phase | Segment | Notes |
|---|---|---|
| **Launch** | English-language **YouTube long-form creators**: talking-head, explainer and commentary channels with roughly 10k–500k subscribers that upload weekly | Single long video file, 1–2 people on camera |
| Next | **Video podcasters** | Same engine. Separate-camera (ISO) tracks and recorder integrations come later |
| v1.1 | **Clipping agencies** | Multiple client channels, batch queue, client review links |
| Out of scope | Paid per-view clippers' campaign/payout ops, audio-only podcasts, streamers, non-English (Hindi/Hinglish is the first expansion) | |

---

## 4. Positioning

**What we must match (the minimum):** story-complete clips (Vizard v2 already ships a completeness check plus reasons for each pick), face-tracked vertical crops, and good captions. Free tools already set this bar.

**What we own:**

1. **Review mode, driven from the keyboard or by swiping.** One clip at a time. K keep, X skip, E fix, ← →, plus "Keep top 5 and export". No competitor has a keep/skip queue like this.
2. **One-click fixes.** Start or end one sentence earlier or later, cycle through hooks, "Find more like this", and "Not this kind of clip" (a skip with a reason). Competitors only re-prompt the whole project.
3. **Channel taste memory.** Every keep, skip, trim and skip reason tunes future picks for that channel. The UI says so: "Picks tuned from 23 of your past decisions."
4. **Captions that flag their own uncertain words.** "3 words to check" appear highlighted, and a channel vocabulary is built from the channel's own titles, descriptions and earlier caption fixes.
5. **First clip in under 3 minutes** from dropping the file, using audio-first upload. Opus takes 20–40 min.
6. **YouTube extras.** Chapters and a description for the original video, plus a title and description for each 16:9 highlight.

---

## 5. Market & moat

### Is there a real market?

**Yes for clipping, which is proven and paid for. The open question is whether a speed-first clipper can take share in a crowded, partly free market.**

- **Proof people pay:** OpusClip claims 20M+ users and was valued at $215M (Mar 2025), with an estimated $10–20M revenue in 2025 ([Sacra](https://sacra.com/c/opusclip/)). There are 15+ funded or profitable competitors (Vizard, Klap, Submagic, Descript, Captions/Mirage…). Clouted raised $7M in 2026.
- **Demand keeps growing:** YouTube reports over 1B monthly podcast viewers. Short-form is the main discovery channel on YouTube, TikTok and Instagram. Whop's clipping marketplace alone shows $1.5M+ spent paying people to make clips ([Clipping Collective](https://clippingcollective.com/guides/clipping-campaign-data-2026)).
- **Headwinds:** native tools give away the basics, Opus 4.0 (Nov 2026) is moving into editing, and prices cluster at $10–30/mo.
- **What this means:** this is a real niche SaaS opportunity. **$10k MRR ≈ 400 creators at ~$25/mo**, which is a small slice of a large paying market. Becoming the category winner is not the goal for v1.

### Moat (honest version)

**At launch there is no defensible moat.** Every feature here can be copied in a quarter. What can build up over time, roughly from strongest to weakest:

1. **Counter-positioning.** Incumbents earn money from credit burn and win attention by piling on features (B-roll, motion graphics, AI actors). Selects is optimised for *fewer edits, less time and honest billing*. Opus can't easily copy that without hurting its own revenue model and roadmap.
2. **Per-channel taste data (switching cost).** After about 10 videos, Selects "knows your channel": its style, the hook tone that works, typical trims, its vocabulary and its brand kit. Leaving means starting from zero.
3. **Aggregate decision data (quality flywheel).** Labelled keep/skip/trim decisions with reasons, across thousands of channels, form a private dataset for evaluating and tuning clip picks. Competitors log usage data, but not *why a clip was rejected*.
4. **Agency workflow lock-in (v1.1).** Client review links, multiple channels and roles. Once an agency's clients approve clips inside Selects, switching costs the agency its workflow.
5. **Craft and brand.** Interaction and motion quality that feels instantly better than incumbent editors. It isn't a moat on its own, but it drives word of mouth and the build-in-public audience.

**Not moats:** the AI models (everyone uses the same LLMs and speech-to-text), captions and Remotion.

---

## 6. Goals & success metrics

| Metric | Target |
|---|---|
| Time to first clip suggestions (60-min video, from file drop) | **< 3 min** |
| User time to ship 5 clips | **< 10 min** |
| **Edits per exported clip** (core quality metric) | ≤ 1 on average |
| Top-5 picks rated "would ship as-is" | ≥ 3 of 5 (the M0 gate) |
| Caption words flagged per clip that turn out to be wrong | Track it; aim for the flag to catch most errors |
| Free → paid conversion | Track it from M3 |

---

## 7. v1 scope

### 7.1 Upload & ingest
- Inputs: **resumable direct-to-R2 file upload** plus **Google Drive and Dropbox links**. No YouTube-link import (it breaks YouTube's terms of service and is unreliable). No recorder integrations yet.
- **Audio-first:** the browser extracts the audio track (WebCodecs or similar, about 50 MB per hour) and uploads it before the video. Transcription and clip picking start immediately while the video keeps uploading in the background. If the format is unsupported, it falls back to a full upload.
- Upload options, all optional with sensible defaults:
  - the range to analyze (only that range is billed)
  - clip length: 15–30 s, 30–60 s, 60–90 s or Auto
  - clip count: Auto, 5, 10 or 20
  - a free-text "what to look for" prompt
  - a brand kit or caption template
- Copy on the upload screen: "Drop your final export."

### 7.2 Processing
- A **live processing screen**: transcript lines and candidate clips stream in as they're found (Trigger.dev Realtime). This is a motion showpiece.
- Clips appear in Review as each one is ready, before the whole video has been processed.

### 7.3 Clip picks
- Ranked best-first, each with a **one-line reason** (e.g. "Opening question → surprising answer → punchline at 0:41") and tags (*Hook, Story, Insight, Funny*). **No numeric virality score.**
- Story-complete: boundaries snap to sentences and the payoff is never cut.
- Personalised with the channel's taste memory (§7.9).

### 7.4 Review mode (default view after processing)
- One clip at a time, full screen, autoplay. **K** keep, **X** skip (with an optional reason), **E** fix, **← →** navigate.
- An export tray holds kept clips. **"Keep top 5 and export"** handles everything in one action. A counter shows "4 kept · 3:12 spent".
- "3 words to check" caption flags, jumped to with a single key.
- **Mobile:** Review mode only. Swipe right to keep, left to skip, tap for the fix sheet. Export, or send the clips to the phone.

### 7.5 One-click fixes (no editor needed)
- Start one sentence earlier or later; end one sentence earlier or later.
- Regenerate the hook (cycles through 3 pre-generated headlines).
- **Find more like this:** Claude rereads the transcript, anchored on this clip.
- **Not this kind of clip:** skip with a reason (no context / boring / cut too early / …). This feeds taste memory.

### 7.6 Editor (one key away; no timeline)
- Layout: clip list | preview (Remotion Player) | transcript.
- Trim by transcript: drag the start or end handle on words, snapping to sentences.
- Delete words or filler, with restore.
- Edit the hook text; choose a caption template.
- Layout toggle: face-tracked crop / fixed crop / full frame with blurred bars.
- Edit the CTA and end card.
- **Not in v1:** multi-track timeline, B-roll, music, transitions, manual crop keyframes.

### 7.7 Clip styling
- **Hook:** a bold headline over the first 2–3 s by default. An optional **cold open** moves the strongest line to the very start. No AI voice.
- **CTA:** an end card from the brand kit ("Full episode on YouTube", logo, handle) plus a generated post caption and hashtags.
- **Captions:** **8–10 handmade templates**, word-by-word highlight, auto keyword emphasis (1–2 words per line), platform safe zones, and brand fonts and colours. Auto-emoji is off by default.
- **Cleanup:** gentle filler and silence removal is on by default, with a per-clip toggle and restore.
- **Retention visuals:** subtle auto zoom-ins at emphasis points and after cuts; an optional progress bar for clips longer than 45 s.
- **Motion components:** Remotion components that the AI places on word timestamps anywhere in a clip, alongside the cuts. Starting library of 5:
  1. **Hook card**: the opening headline.
  2. **Keyword pop**: one emphasized word animates in.
  3. **Number/stat callout**: when the speaker says a figure.
  4. **Name lower-third**: speaker or guest name.
  5. **CTA end card.**

  Placement rules:
  - Claude chooses where they go from emphasis moments in the transcript.
  - At most about 3 per clip, so it doesn't feel templated.
  - Brand-kit fonts and colors.
  - In v1 the user can only toggle each one on or off; there's no manual placement UI.
  - Each component respects reduced-motion settings in the preview.

### 7.8 Outputs
- **Vertical Shorts** (9:16, 15–90 s).
- **16:9 highlights** (2–10 min): one continuous cleaned section with captions, a hook card and an end card. Supercuts come in v2.
- **YouTube extras:** chapters with timestamps and a description for the original video; a title and description for each highlight. No thumbnails.
- **Export:**
  - MP4 (H.264): 1080p, or 4K on Pro.
  - SRT/VTT caption files.
  - A ZIP of all kept clips with a text file of post captions.
  - Download only. No direct posting in v1 (YouTube Shorts comes first, later). Premiere/DaVinci export is a v1.1 candidate.

### 7.9 Channel memory
- Every keep, skip, trim, reason and caption fix is logged for each channel.
- Recent decisions are added to the Claude prompt that picks clips for that channel. There is no model training.
- **Channel vocabulary** is seeded from the channel's titles and descriptions and from caption fixes, and sent to transcription as keyword hints.
- The UI shows: "Picks tuned from N of your past decisions."

### 7.10 Onboarding
1. After signup, the user lands in a **sample project** that's already processed, and tries Review mode within 30 seconds.
2. The next step is to drop their own video, plus channel setup (name, logo, brand colours).
3. The live processing screen covers the wait.

### 7.11 Structure
**Workspace → Channel** (brand kit, default template, CTA, taste memory, vocabulary) **→ Video → Clips.** Solo users never see the layers.

### 7.12 Agency tier (v1.1, after launch)
- Multiple client channels and seats.
- **Batch queue** (e.g. drop 10 videos overnight).
- **Client review links:** a no-account page in the same review style where the client keeps or rejects clips and leaves comments.
- Roles: Owner / Editor / Client (view and approve).
- Not included: white-label, campaign/payout tracking, invoicing.

---

## 8. Non-goals (v1)

Timeline editor · manual motion-component placement · B-roll / SFX / music / generated AI imagery · AI voice · numeric virality score · direct posting and scheduling · YouTube-link import · multi-camera (ISO) podcast tracks · audio-only · non-English · thumbnails · supercuts · white-label.

---

## 9. Pipeline

```
Browser: extract audio track ──► upload audio to R2 (first)
                              └► upload video to R2 (multipart, background)
                                        │
Trigger.dev task: transcribe (Deepgram or AssemblyAI; word timestamps, speakers,
                  confidence, keyword hints from channel vocabulary)
                                        │
Trigger.dev task: clip picking (Claude Sonnet 5.5, transcript only)
    pass 1 → ~15 candidates + reason + tags + 3 hooks + post caption
    pass 2 → story-completeness check, snap to sentence boundaries,
             emphasis moments → zoom-ins + motion-component placements (≤ 3)
    (channel taste examples in the prompt; Haiku 5.5 for hashtags/cheap tasks)
    output per clip = an Edit Decision List (EDL, below)
                                        │  streams each clip via Trigger Realtime
Trigger.dev task (after the video arrives): MediaPipe face detection on CPU,
                  ~5 fps sampling, smoothed crop path per clip
                                        │
Browser: Remotion Player preview (live captions/hooks/zooms) — no server render
                                        │
Export: one Trigger.dev task per clip (large-1x/2x machines, Chrome libs via aptGet),
        Remotion renderMedia → R2 → signed download / ZIP
```

- **Claude only** for clip picking, boundaries, emphasis, hooks and captions in v1. TypeSafe's Jev model was evaluated and **parked** (§17).
- Transcription vendor: **decided by the M0 benchmark** (5–10 real videos: accuracy, confidence quality, speed, cost).

### Edit Decision List (EDL)

Each clip is described by one JSON document. This single source drives the browser preview (Remotion Player), the server render (`renderMedia`) and every edit:

```jsonc
{
  "clipId": "…", "format": "9:16",
  "segments": [{ "start": 812.40, "end": 839.10 }, { "start": 841.02, "end": 868.75 }], // cuts, filler removed
  "crop": { "mode": "face", "path": "r2://…/crop.json" },                               // MediaPipe smoothed path
  "captions": { "templateId": "bold-pop", "emphasis": ["word-ids…"] },
  "hook": { "text": "…", "until": 2.8, "coldOpen": null },
  "zooms": [{ "at": 14.2, "scale": 1.12, "dur": 0.6 }],
  "overlays": [                                                                          // motion components
    { "component": "StatCallout", "at": 21.5, "dur": 2.0, "props": { "value": "3x" } },
    { "component": "KeywordPop", "at": 33.1, "dur": 1.2, "props": { "word": "free" } }
  ],
  "cta": { "component": "EndCard", "props": { "text": "Full video on YouTube" } }
}
```
- Clip picks use the transcript only in v1. Picking from video frames is v2.
- "Find more like this" = Claude rereads the transcript. Atlas Vector Search embeddings for searching across all of a channel's videos come later.

---

## 10. Stack

| Layer | Choice | Notes |
|---|---|---|
| App | **Next.js on Vercel** | Node functions (Fluid compute) reuse the Mongo client between requests |
| Database | **MongoDB Atlas** | Module-scope cached `MongoClient`. Vercel has no static outbound IPs on standard plans, so expect a `0.0.0.0/0` allowlist with strong credentials |
| Auth | **Better Auth** + Mongo adapter | Pass `client` to enable transactions |
| Storage | **Cloudflare R2** | Zero egress fees, which matters for 10–20 GB uploads and previews. Direct browser multipart upload. Vercel's ~4.5 MB body limit doesn't apply because uploads bypass Vercel |
| Jobs | **Trigger.dev** | Long tasks, retries, machine sizes. Heavy DB writes happen here |
| Live updates | **Trigger.dev Realtime** | `useRealtimeRun` / streams. Test public-token minting early (issue #2805, Zod v4) |
| Render | **Remotion**: Player in the browser, `renderMedia` on Trigger.dev | Free license while ≤ 3 people. Benchmark a 60 s 1080×1920 render in M1 |
| Face tracking | **MediaPipe** (CPU) | Open source, no GPU |
| LLM | **Claude** (Sonnet 5.5 for picks, boundaries, emphasis and motion placement; Haiku 5.5 for cheap tasks) | Claude only for now; Jev parked |
| Payments | **Dodo Payments** (preferred), **Polar** (fallback) | Both act as merchant of record and have Better Auth plugins |

---

## 11. Data model (MongoDB, draft)

| Collection | Key fields |
|---|---|
| `workspaces` | name, plan, ownerId, hours used/rollover |
| `members` | workspaceId, userId, role (owner/editor/client) |
| `channels` | workspaceId, name, brandKit {logo, fonts, colors}, defaultTemplateId, cta, vocabulary[], tasteSummary |
| `videos` | channelId, r2 keys (audio, video), analyzeRange, durationSec, status, options, chapters[], description |
| `transcripts` | videoId, words[{w, start, end, conf, speaker}] (one document per video; ~0.5–1.5 MB) |
| `clips` | videoId, rank, reason, tags[], hooks[3], hookIndex, status (pending/kept/skipped), **edl** (the EDL above: segments, crop, captions, hook, zooms, overlays, cta), edits[] |
| `decisions` | channelId, clipId, action (keep/skip/trim/hook/caption-fix), reason, deltas, ts. **This is the taste memory and the moat dataset** |
| `exports` | clipIds[], status, r2 keys, triggerRunId |
| Better Auth collections | managed by the adapter |

---

## 12. Pricing (structure only; prices TBD)

Billed by **hours uploaded per month**:

- **Free:** about 1 hr, watermark, 720p.
- **Creator:** about 10 hr.
- **Pro:** about 30 hr, 4K, cold open, 3 brand kits.
- **Agency:** about 100 hr, client workspaces, seats, batch queue.

Pricing rules:
- **Only the analyzed range counts.**
- **Unused hours roll over one month.**
- Cancellation is one click.
- Annual billing gives about 2 months free.

Estimated cost of goods is around $1 or less per input hour (to be verified in M0/M1).

## 13. Data retention (default, revisit)

| Tier | Source video | Clips |
|---|---|---|
| Free | 3 days | 7 days |
| Paid | 30 days | Kept while the subscription is active |

Transcripts and decision data are always kept. To make new clips from a deleted source, the user re-uploads it.

---

## 14. Milestones (10–15 h/week)

| # | Milestone | Weeks | Contents | Gate |
|---|---|---|---|---|
| **M0** | **Shorts sprint** (script-only, no UI) | 1–4 | 5–10 full videos → transcription (benchmark both vendors) → Claude 2-pass → EDL → Remotion render. Output: **50–60 Shorts/Reels** with 1 caption template, hook, zoom-ins, ≤ 3 motion components, face crop and CTA end card. Render benchmark. Build the first 5 motion components | **Go if, for ≥ 70% of videos, at least 3 of the top 5 picks are "would ship as-is"**, and the Shorts get posted |
| **M1** | Core loop (rough UI) | 5–9 | Audio-first upload → transcript → ranked picks with reasons → **Review mode** → vertical MP4 export. Realtime token test | Founder ships own clips with it |
| **M2** | Design-partner alpha | 10–13 | 5 creators. One-click fixes, decision logging, caption flags, vocabulary, 3 templates, brand kit, filler removal. **Name decided** | Edits per clip ≤ 1 for partners |
| **M3** | Public beta | 14–19 | 16:9 highlights, YouTube extras, mobile Review, sample-project onboarding, 8–10 templates, payments, live processing screen. 20 partners | Paying intent from partners |
| **M4** | Launch | ~20 | Pricing live | |

**M0 inputs:** YouTube links are allowed **for M0 only, as an internal test**, using videos the founder owns or has permission to use, downloaded locally (e.g. yt-dlp). For your own channel, prefer the original export files because they're higher quality. The product itself stays upload-only (Q13).
| v1.1 | Agency | post-launch | Client channels, batch queue, client review links, roles, Premiere export | |

---

## 15. Validation & go-to-market

Validation runs **in parallel with M0–M1**, before most of the product is built. The aim is to learn cheaply whether enough creators want this and will pay.

### 15.0 Use the M0 Shorts as go-to-market material
The 50–60 Shorts from M0 serve three purposes:
- **Proof of quality:** post them on your own or partner channels and track views and retention.
- **Demo material:** use them in the landing-page reel and on the waitlist page.
- **Build-in-public content:** "I made 60 Shorts from 8 videos in X minutes. Here's the pipeline."

Track how many of the Shorts were posted unchanged versus fixed first. That number is the earliest evidence for "You review, you don't edit."

### 15.1 Smallest product that tests the promise
For validation the product only needs the **core loop**: upload → ranked picks with reasons → **Review mode** (keep/skip, start or end one sentence earlier or later) → export a vertical MP4 with **one excellent caption template** and a face-tracked crop, plus the **"time spent" counter**. That is M1. Everything else waits until demand is proven.

### 15.2 Validation steps (weeks 1–8, alongside M0–M1)
1. **Landing page + waitlist (week 1).**
   - A 45-second demo of Review mode, built in Framer Motion with hand-cut real clips (the Wizard of Oz method: the result is real, the automation behind it is manual), showing "5 Shorts in 10 minutes".
   - The waitlist asks qualifying questions: channel URL, subscribers, uploads per week, current clipping tool, current monthly spend.
2. **Build in public on X (ongoing).** Post motion clips of the Review UI and processing screen, and side-by-side "same video: Opus vs Selects" comparisons (cut points, edits needed, minutes spent).
3. **Direct outreach.** DM 50–100 creators in the target range (10k–500k subscribers, weekly uploads), plus r/NewTubers and creator Discords, offering a **concierge test**: "send your latest video, get 5 ready Shorts back in 24 h". The M0 pipeline does the work, with manual polish where needed.
4. **Ask for money early.** A "Founding member" pre-order through Dodo (discounted price locked for life, refundable) for concierge users who liked their clips.
5. **Design partners.** The best concierge users become M2/M3 partners: free for 3 months in exchange for weekly feedback and permission to publish case studies.

### 15.3 Continue / pivot thresholds (initial guesses, calibrate)

| Signal (by ~week 8) | Continue if… |
|---|---|
| Waitlist signups | ≥ 300, with **≥ 30% in the target range** (10k+ subs, weekly uploads) |
| Concierge requests | ≥ 20 creators send a video |
| Concierge clips actually posted | ≥ 50% of delivered clips |
| Founding-member pre-orders | ≥ 10 paid |
| M0 gate | Passed (§14) |

If **signups are high but few clips get posted**, the problem is pick quality, so iterate on M0 before building more. If **clips get posted but few people pre-order**, test cheaper price points, or pivot to the agency segment, where the willingness to pay is higher.

### 15.4 Launch (M4)
Launch on X and Product Hunt with partner case studies ("Channel X: 5 Shorts in 8 min, 0.6 edits per clip") and the Opus side-by-side. The free tier serves as the acquisition funnel, and the sample project shows the product's value before anyone uploads.

---

## 16. Risks

| Risk | Mitigation |
|---|---|
| Picks aren't good enough to skip editing | M0 gate; taste memory; one-click fixes keep repairs fast |
| Incumbents copy Review mode | Counter-positioning, taste data and agency lock-in; move fast and own the brand for "review, don't edit" |
| Native tools (YouTube Studio, TikTok Smart Split) improve | Go beyond the free baseline: face tracking, completeness, hooks/CTA, batch review, multiple platforms, taste memory |
| Render cost or speed on Trigger.dev | Benchmark in M1; render only on export; previews run in the browser |
| Audio extraction in the browser fails on some formats | Fall back to a full upload |
| Hinglish and other languages wanted early | Captions are ready for any language and script; Hindi/Hinglish is the first expansion after an accuracy benchmark |
| Solo, part-time capacity | Strict non-goals; hosted services only; milestone gates |
| Motion components feel templated or distracting | Cap at about 3 per clip; let Claude place them only on real emphasis; on/off toggle; vary them across a batch; test with partners |

---

## 17. Open items

- **Brand name**: before M2 ("Selects" is the working direction; check domains and trademarks).
- **Exact prices**: after design-partner feedback.
- **Transcription vendor**: decided by the M0 benchmark.
- **Dodo vs Polar**: confirm Better Auth plugin maturity and payout setup at M3.
- **TypeSafe Jev (parked):** a fast, cheap model that returns typed scores and picks with calibrated probabilities. It reads text and still images only and cannot generate text. It could later **score candidate windows per dimension** (hook, stands alone, payoff, energy), pick cut boundaries from candidate sentences, and rate emphasis. Each channel's keep/skip decisions could then **learn per-dimension weights**, a stronger taste-memory loop. Revisit after M0 by testing it head to head against Claude on the same videos. Docs: https://docs.typesafe.ai
