# ATS Telecom — Interactive Solution Walkthrough

A presentation-ready UI for the whole SFDX Telecom project. It is a static, dependency-free slide deck with small interactive labs, so it can be opened from disk, hosted anywhere, or projected in a meeting.

## Open it

- Double-click `presentation/index.html`, or
- serve the folder: `python -m http.server 8080` then visit `http://localhost:8080/presentation/`.

## What is inside

| Chapter | Interactive part |
| --- | --- |
| 01 Executive overview | Clickable metrics with evidence details |
| 02 Architecture | Clickable five-layer diagram |
| 03 Catalogue & pricing | Illustrative rule simulator (`NOCOMMIT`, bundles, commitments) |
| 04 Quote → activation | Success / BSS failure / double-click retry player |
| 05 Lifecycle | Request-type explorer with fees, approvals and status timelines |
| 06 Allos portal | Clickable Home / Subscriptions / Requests / Submit mock with cross-user guard demo |
| 07 Integration | Live-flag toggles and audit-event outbox animation |
| 08 Proof & next | Evidence cards, gated items and a copyable summary |

## Presenter controls

- `←` / `→` or `Space` — navigate slides
- `Home` / `End` — first / last slide
- `F` — fullscreen presentation mode
- `N` — presenter notes
- `T` — light/dark theme

## Accuracy notes

- The pricing numbers in chapter 03 are **illustrative**; production values live in `Pricing_Rule__mdt` and `Config_Rule__mdt` and are evaluated server-side.
- The portal chapter is a **mock**, not a live Experience Cloud page. Real portal flows use `$User.ContactId` and server-derived Account/Contact only.
- `257/257` is the last recorded full local Apex suite in `docs/BUILD-CHECKPOINT.md`. Recent portal fixes were deployed and checked in the dev org; a new full-suite count was not recorded.
- All live integration flags remain false. Simulated gateways return `SIM-*` references.

For the deeper interactive documentation hub, see [`docs/index.html`](../docs/index.html).
