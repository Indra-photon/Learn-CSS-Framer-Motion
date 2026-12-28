# Selects — Decision Log

Planning interview held on 2026-11-15. Each entry gives the question, the decision and the reason. "Default" marks a decision that was accepted but can be revisited. The spec is in [PRD.md](./PRD.md).

## Strategy

| # | Question | Decision | Why |
|---|---|---|---|
| Q1 | Real business or showcase? | **Real SaaS** with a real pipeline, in its own repo later | The founder wants a product with paying users |
| Q2 / Q5 | Who is it for? | **YouTube long-form creators and video podcasters**, with agencies as a top tier on the same engine. Clipper campaign/payout tooling is out | One engine stays buildable for a solo founder |
| Q11 | Launch order | **YouTube creators first**, podcasters after | Simpler input (single file, 1–2 people on camera) |
| Q6 | The wedge | **Speed**: complete-story clips, so creators ship with little editing | The goal is to cut the time from long video to shipped clips |
| Q31 | Repositioning after research | Headline: **"Long video in, 5 shipped Shorts in 10 minutes. You review, you don't edit."** Completeness, crops and captions are the minimum to match. What we own is Review mode, one-click fixes, taste memory and captions that flag their own uncertain words | Vizard v2 already ships completeness checks; YouTube and TikTok give basic clipping away free; no tool has keyboard review |
| Q7 | Language and market | **English only, global.** The caption system is ready for any script; Hindi/Hinglish comes first after an accuracy benchmark | Opus lacks Hindi, but mixed Hindi-English speech is harder to transcribe |
| Q4 | Team | **Solo, part-time, hosted APIs only** ("as of now") | Keeps it buildable |

## Product

| # | Question | Decision | Why |
|---|---|---|---|
| Q3 / Q8 | Outputs | **Vertical Shorts and 2–10 min 16:9 highlights in v1** | Horizontal is cheap because most source video is already 16:9 |
| Q29 | How 16:9 highlights are built | **One continuous cleaned section**; supercuts in v2 | Reuses the completeness logic |
| Q9 | Hook and CTA | Hook = **headline over the first 2–3 s**, with an optional **cold open**, no AI voice. CTA = **brand-kit end card plus generated post caption and hashtags** | The cold open is distinctive but reorders speech, so it's opt-in |
| Q12 | Speed promise | First clips **< 5 min** for a 60-min video; **5 clips shipped in < 10 min** of user time. Track **edits per exported clip** | Turns "quick" into something measurable |
| Q33 | Tightened speed target | **First clip suggestions < 3 min from file drop**, using **audio-first upload** (the browser extracts audio and uploads it first) | Uploading is the bottleneck; Opus takes 20–40 min |
| Q13 | Inputs | **File upload plus Google Drive and Dropbox links.** No YouTube links, no recorder integrations | YouTube link import breaks YouTube's terms of service and is unreliable |
| Q14 | Editor scope | Edits work through the **transcript and templates**: trim by transcript snapping to sentences, delete words, hook edit, templates, layout toggle, CTA. **No timeline, B-roll or music** | A timeline would turn this into Premiere or Opus 4.0 |
| Q15 | Explaining picks | **Rank plus one-line reasons and tags.** No numeric virality score | Honest; builds trust; users call Opus's score unreliable |
| Q16 | Publishing | **Download plus copy caption in v1.** Direct posting later, YouTube Shorts first | Platform API approvals take weeks; Opus's scheduler draws complaints |
| Q22 | Upload options | Range, length preset, count, an optional "what to look for" prompt, brand kit or template. All optional | The prompt is cheap and makes picks feel personal |
| Q23 | Filler and silence removal | **On by default at a gentle level**, with a toggle and restore | Every avoided fix counts toward the 10-min promise |
| Q24 | Captions | **8–10 handmade templates**, word highlight, auto keyword emphasis, platform safe zones, brand fonts. Emoji off by default | Quality over quantity; avoids the "AI template look" |
| Q25 | Retention visuals | **Subtle auto zoom-ins** plus an optional progress bar. No B-roll, sound effects or emoji pop-ups. *Extended by D3:* auto-placed motion components | Cheap and adds watchability without slowing review |
| Q26 | Review mode | **Keyboard-driven Review mode is the default view** (K, X, E, ←→, export tray, kept/time counter) | The core of the speed wedge |
| Q27 | One-click fixes | Start or end one sentence earlier or later, cycle through 3 hooks, Find more like this, "Not this kind of clip" with a reason | Fix without opening the editor; reasons feed taste memory |
| Q32 | Caption confidence | **Flag uncertain words** ("3 words to check") plus a **channel vocabulary** (titles, descriptions and fixes sent as keyword hints) | "2 hours fixing subtitles for 5 Shorts" |
| Q34 | Taste memory scope | **Log every decision plus recent examples in each channel's Claude prompt.** No training | Cheap, visible ("tuned from N decisions"), and the start of the moat |
| Q35 | YouTube extras | **Chapters and description** for the original video; title and description for highlights. No thumbnails | Nearly free from the transcript; no clipper's docs mention chapters |
| Q28 | Structure | **Workspace → Channel → Video → Clips** | Channel holds the brand kit and taste memory; adding it later would mean a migration |
| Q30 | Onboarding | **Sample project → own upload plus channel setup → live processing screen** | Value before upload; the wait doubles as a showcase |
| Q36 | Agency tier | Batch queue, **client review links**, roles. No white-label or payouts | Extends Review mode to the clients agencies report to |
| Q37 | Export | MP4 (1080p, 4K on Pro), SRT/VTT, ZIP of all kept clips. Premiere/DaVinci in v1.1 | |
| Q38 | Mobile | **Review mode on phones** (swipe); upload and editing on desktop | Creators review on their phones |
| Q45 | Find more like this | **Claude rereads the transcript** in v1; Atlas Vector Search embeddings later | More accurate within one video; no new infrastructure |

## Tech

| # | Question | Decision | Why |
|---|---|---|---|
| Q10 / Q48 | Rendering | **Remotion.** **Player preview in the browser**; export renders **per clip in parallel on Trigger.dev** large machines | Captions and hooks as React components; nobody waits during review |
| Q18 | Pipeline | FFmpeg/browser audio → **Deepgram or AssemblyAI** (benchmark) → **Claude 2-pass** (Sonnet 5.5 picks, Haiku 5.5 cheap tasks) → **EDL** → **MediaPipe** on CPU → Remotion | Hosted APIs plus CPU only; picks from the transcript only in v1 |
| Q19 / Q43 | Stack | **Next.js on Vercel, MongoDB Atlas, Better Auth, Trigger.dev, Cloudflare R2, Remotion** | Founder's choice. Cloudflare Workers was considered and dropped, because MongoDB can't reuse connections there (~300 ms per request) |
| Q46 | MongoDB connections | Resolved by moving to Vercel: a module-scope cached client; heavy writes in Trigger.dev tasks | Vercel's Node functions reuse connections |
| Q47 | Live updates | **Trigger.dev Realtime** (`useRealtimeRun` / streams) | No custom WebSocket setup; test token minting early (issue #2805) |
| Q49 | Storage | **Cloudflare R2** | Zero egress fees for 10–20 GB files |
| Q44 | Payments | **Dodo Payments** preferred, **Polar** as fallback | Both act as merchant of record, have Better Auth plugins and cover the founder's payout needs |

## Business

| # | Question | Decision | Why |
|---|---|---|---|
| Q17 | Pricing model | **Hours uploaded per month** (Free/Creator/Pro/Agency); only the analyzed range counts; unused hours roll over 1 month; one-click cancel. **Prices TBD** | Answers Opus's credit complaints |
| Q20 | Go-to-market | *Default:* build in public on X → waitlist → 20 design partners → side-by-side comparisons against Opus. Expanded into the validation plan in PRD §15 | |
| Q21 | Retention | *Default:* Free keeps source 3 days and clips 7; paid keeps source 30 days and clips while subscribed; transcripts and decisions kept | |
| Q39 | De-risking | **M0 first.** *Updated by D1:* it becomes a Shorts sprint. Go if ≥ 70% of videos have ≥ 3 of their top 5 picks "ship as-is" | Every other decision depends on pick quality |
| Q40 | Milestones | *Updated by D1:* M0 Shorts sprint (wk 1–4) → M1 core loop (5–9) → M2 alpha (10–13) → M3 beta (14–19) → M4 launch (~20) → v1.1 agency | Each milestone ships to a real user |
| Q41 | Name | **Later, before M2.** Working direction "Selects" | |
| Q42 / Q50 | Where the spec lives | `docs/selects/` in this repo for now; the founder moves it into `~/Desktop/Projects/selects` **before any code is written** | |

## Update (2026-11-15): M0 sprint, motion layer, Claude-only

| # | Question | Decision | Why |
|---|---|---|---|
| D1 | What does M0 become? | A **script-only Shorts sprint**: 5–10 full videos → **50–60 rendered Shorts/Reels** (1 caption template, hook, zoom-ins, ≤ 3 motion components, face crop, CTA end card). Takes about 3–4 weeks | Real rendered Shorts test pick quality *and* become go-to-market material |
| D2 | Which model picks clips? | **Claude only** for now (picks, boundaries, emphasis, motion placement, hooks, captions). **TypeSafe Jev is parked**. It was evaluated as a possible scorer for candidate windows that could learn each channel's weights; revisit after M0 by testing it against Claude | Founder's call: keep one model and one integration while proving quality |
| D3 | Motion components | A library of **5 Remotion components** (hook card, keyword pop, stat callout, name lower-third, CTA end card), **auto-placed by Claude**, at most about 3 per clip, on/off toggle only. Every clip is described by an **EDL** JSON (segments, crop, captions, hook, zooms, overlays, CTA) that drives both preview and render | Puts the founder's motion craft in every clip without adding editing work |
| D4 | YouTube links | **For M0 only, internal:** download (e.g. yt-dlp) videos the founder owns or has permission to use. The product stays upload-only | Speeds up the test; the terms-of-service risk applies to a public feature, not an internal test |
| D5 | Code location | `~/Desktop/Projects/selects`, **created later**. Docs move there first | No code until the docs are in place |

## Parked / later
- TypeSafe Jev as a scorer for candidate windows and a learner of per-channel weights (revisit after M0)
- Multi-camera (ISO) podcast tracks and recorder integrations (Riverside, Zoom, StreamYard)
- Direct posting and scheduling (YouTube Shorts first)
- Clip picks that use video frames; supercuts; thumbnails
- Hindi/Hinglish
- Vector search across all of a channel's videos
- Caption styles varied within a batch (weak evidence; test with partners)
- Campaign/payout tooling for paid clippers (possibly a separate product)
