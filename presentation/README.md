# ATS Telecom — Interactive Solution Walkthrough

A presentation-ready UI for the whole SFDX Telecom project. It is a static, dependency-free slide deck with small interactive labs, so it can be opened from disk, hosted anywhere, or projected in a meeting.

Live: **https://abdoaddouli.github.io/SFDX_Telecom/presentation/index.html** (the site landing page at the repo root links to it, plus the docs hub, board and team pages). Deep-link the agent preview at **https://abdoaddouli.github.io/SFDX_Telecom/presentation/index.html#agent**.

## Open it

- Double-click `presentation/index.html`, or
- serve the folder: `python -m http.server 8080` then visit `http://localhost:8080/presentation/`.

## What is inside

| Chapter | Interactive part |
| --- | --- |
| 01 Executive overview | Clickable metrics with evidence details |
| 02 Architecture | Clickable five-layer diagram + request-path tracer |
| 03 Technical blueprint | Class atlas, Flow/LWC map, trigger fan-out and clickable request paths |
| 04 Business process | Interactive seven-stage value chain with actors, rules and records |
| 05 Data model | Relationship diagram with clickable nodes + object map across commercial spine, telecom domain and config |
| 06 Catalogue & pricing | Illustrative rule simulator (`NOCOMMIT`, bundles, commitments) |
| 07 Quote → activation | Success / BSS failure / double-click retry player |
| 08 Lifecycle | Request-type explorer with fees, approvals and status timelines |
| 09 Allos portal | Clickable Home / Subscriptions / Requests / Submit mock with cross-user guard demo |
| 10 Integration | Live-flag toggles and audit-event outbox animation |
| 11 Proof & next | Evidence cards, gated items and a copyable summary |
| 12 Agentforce lab | Interactive browser-side preview of the Allo Internal Agent: scripted router + six subagent cards, sample prompts and guardrails |
| 13 Gaps & next steps | Filterable backlog (Gates / Next / Docs & hygiene) with expandable closing steps and a copyable open-items list |

## Presenter controls

- `←` / `→` or `Space` — navigate slides
- `Home` / `End` — first / last slide
- `F` — fullscreen presentation mode
- `N` — presenter notes
- `T` — light/dark theme

## Accuracy notes

- The pricing numbers in chapter 06 are **illustrative**; production values live in `Pricing_Rule__mdt` and `Config_Rule__mdt` and are evaluated server-side.
- The business-process and data-model chapters are presentation views of `BUSINESS_PROCESS.md` and `DATA_MODEL.md`; the docs remain the source of truth.
- The portal chapter is a **mock**, not a live Experience Cloud page. Real portal flows use `$User.ContactId` and server-derived Account/Contact only.
- The Agentforce chapter is a **simulation**, not a live Agentforce session. It uses scripted intent routing and the guardrails from the retrieved `AiAuthoringBundle`; it does not call Salesforce, read records, calculate fees or start a Flow.
- `257/257` is the last recorded full local Apex suite in `docs/BUILD-CHECKPOINT.md`. Recent portal fixes were deployed and checked in the dev org; a new full-suite count was not recorded.
- All live integration flags remain false. Simulated gateways return `SIM-*` references.

For the deeper interactive documentation hub, see [`docs/index.html`](../docs/index.html).
