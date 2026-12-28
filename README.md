<div align="center">

# ALLO — SFDX Telecom

### Salesforce Revenue, Catalogue, Subscription & Activation Platform

Deployable Salesforce metadata for a telecom operator’s catalogue, server-side pricing, fibre eligibility, advisor journey, activation, lifecycle flows, and an Experience Cloud **ALLO portal** — built to be server-authoritative, auditable, and bulk-safe.

[![Salesforce API](https://img.shields.io/badge/Salesforce%20API-68.0-00A1E0?logo=salesforce&logoColor=white)](https://developer.salesforce.com/)
[![Live site](https://img.shields.io/badge/live%20site-GitHub%20Pages-2ea44f?logo=githubpages&logoColor=white)](https://abdoaddouli.github.io/SFDX_Telecom/)
[![Source](https://img.shields.io/badge/source-force--app%2Fmain%2Fdefault-1798c1)](force-app/main/default)
[![CI](https://img.shields.io/badge/CI-GitHub%20Actions-2088FF?logo=githubactions&logoColor=white)](.github/workflows/ci.yml)
[![Metadata](https://img.shields.io/badge/metadata-deployable-blueviolet)](force-app/main/default)

</div>

---

## Watch ALLO in action

| Demo | What it shows |
|---|---|
| [▶ Client Demo](https://abdoaddouli.github.io/portfolio/videos/ALLO-Client-Scenario-Final.mp4) | End-to-end customer story: eligibility, pricing, guided selling, activation, lifecycle |
| [▶ Technical Demo](https://abdoaddouli.github.io/portfolio/videos/ALLO-CTO-Org-Demonstration.mp4) | Inside the org: catalogue, pricing, quote → order → subscription, data connections |
| [▶ Portal Demo](https://abdoaddouli.github.io/portfolio/videos/ALLO-Portal-Navigation-Demo.mp4) | Customer portal navigation, self-service requests and the ALLO Portal Agent |

## Quick start

```bash
git clone https://github.com/AbdoAddouli/SFDX_Telecom.git
cd SFDX_Telecom
sf org login web --alias allo-dev --set-default
sf project deploy start --source-dir force-app/main/default --target-org allo-dev --wait 30
sf apex run test --target-org allo-dev --test-level RunLocalTests --result-format human --wait 60
```

Deploy proof in this repo: API **68.0** metadata in `force-app/main/default`, **192 Apex classes / 30 test classes / 13 Flows**, GitHub Actions CI validating metadata XML/JSON (org validation when `SFDX_AUTH_URL` is configured), and the seed scripts under `scripts/`. Honest limits: the BSS gateway is **simulated** today, and agent actions are **read-only**.

**Agents:** the **ALLO Portal Agent** (Experience Cloud, English + French) answers guidance questions and, after line-number verification, read-only verified actions — *Get My Subscription* and *Get My Request Status* (a wrong line number is refused with no details disclosed). The **Allo Internal Agent** remains guidance-only for advisors. See [`docs/AGENTFORCE.md`](docs/AGENTFORCE.md).

---

## What this repo is

**SFDX Telecom** is a working Salesforce (SFDX) implementation for a telecom operator: catalogue and pricing without a Revenue Cloud Advanced licence (custom metadata + Apex), guided selling, atomic quote-to-activation, subscription lifecycle tooling, integration boundaries, and a customer self-service **Experience Cloud portal (ALLO)**. An interactive **HTML presentation** under [`presentation/`](presentation/) documents the solution (including a **Technical blueprint** generated from repo metadata).

---

## Highlights (what we’ve built)

| Area | Highlights |
|---|---|
| **Catalogue & pricing** | Metadata-driven rules (`Pricing_Rule__mdt`, `Config_Rule__mdt`, …), `PricingService` + bounded bulk pricing, **no pricing in LWCs**. One read facade: `CatalogQueryService`. |
| **Fibre eligibility** | Postcode eligibility, speed gating, earliest activation rules via `EligibilityService` / repository patterns. |
| **Advisor journey** | Five-step subscription wizard (LWC + Apex controller/state) with resumable state and quote/activation hand-off. |
| **Commerce → activation** | `OfferBuilderService` for quotes; `ActivationService` (savepoint-guarded) with idempotency, BSS gateway boundary (`SimulatedBssProvisioningGateway` today), batch orchestration patterns. |
| **Lifecycle** | Penalty/engagement services, shared intake patterns, plan change / cancellation / suspension / portability flows and services (per repo metadata and docs). |
| **Experience Cloud — ALLO portal** | LWCs under `force-app/main/default/lwc/portal*` (home, subscriptions, requests, request form/feedback/success/start service, login shell). Branding uses **ALLO** logo with CMS label + static resource fallback; **logo sizing refined** across portal screens (deployed to the dev org in this workstream). Inline validation and UX polish applied to request flows. |
| **Integration & ops** | `Integration_Log__c`, platform events/outbox patterns in codebase, feature flags (`ATS_Feature_Flags__c`), permission sets for personas. |
| **Documentation & demo** | `ARCHITECTURE.md`, `BUSINESS_PROCESS.md`, `DATA_MODEL.md`, `TECHNICAL_DOCUMENTATION.md`, `IMPLEMENTATION_PLAN.md`, and [`presentation/`](presentation/) (Executive → Technical blueprint → Business process → … → Agentforce lab → Gaps). |

### Recent notable work (changelog-style)

- **Agentforce — Allo Internal Agent**: retrieved the **employee agent** authored in the dev org into `force-app/main/default/aiAuthoringBundles/` (`Allo_internal_agent_1` and `Allo_internal_agent_2`; router + six subagents, guidance-only, no actions wired). See [`docs/AGENTFORCE.md`](docs/AGENTFORCE.md) for the full inventory, org-specific values and re-retrieval steps.
- **Agentforce lab**: added chapter 12 to the deck — an in-browser, scripted chat preview of the Allo Internal Agent (router + six subagents, sample prompts, guardrails, transcript copy). It is explicitly a **simulation**, not a live Agentforce session; deep-link it at `presentation/index.html#agent`.
- **ALLO portal logo**: made the **ALLO** logo larger and consistent across portal LWCs (home, subscriptions, requests, request form, feedback, success, start service, login shell) with responsive tweaks; deployed to the connected dev org.
- **Portal request experience**: iterative polish including **inline validation** improvements (per commit history, e.g. *“Polish portal request flow and add inline validation”*).
- **Interactive presentation**: added a **Technical blueprint** slide with generated metadata view (`presentation/technical-data.js`, `presentation/technical.js`), updated navigation/notes/styles, and wired scripts into `presentation/index.html`.

- **Gaps & next steps slide**: a filterable backlog (Gates / Next / Docs & hygiene) with expandable closing steps and a **Copy open items** action, so the honest open-items review lives in the deck itself.
- **GitHub Pages**: the repo root is now a landing page (walkthrough, docs hub, board, team), with the deck and docs served as static paths; portal wireframes moved to `docs/wireframes/`.

> For a precise history, see `git log` and the `presentation/` folder.

---

## Current status (high level)

| Area | State (summary) |
|---|---|
| Data model, security model, layouts, validation, seed approach | Substantially in place (see metadata in repo) |
| Pricing engine, catalogue facade, eligibility | Implemented in Apex/metadata patterns as designed |
| Advisor wizard + quote/activation path | Implemented; continue hardening per `IMPLEMENTATION_PLAN.md` |
| Lifecycle (cancellation, suspension, portability, renewals, etc.) | In progress across epics; see `IMPLEMENTATION_PLAN.md` and `use-cases/` |
| Experience Cloud portal (ALLO) | Active development: key LWCs and flows present; publish/assignment/test hardening ongoing |
| Agentforce | **ALLO Portal Agent** live in the portal with verified read-only actions (subscription + request status, line-number check, wrong number refused); **Allo Internal Agent** retrieved into source (`AiAuthoringBundle`), guidance-only for advisors |
| Real BSS callouts / reconciliation | Partial — simulated gateway today; real integration pending credentials/endpoints |
| CI | GitHub Actions: metadata XML/JSON validation; optional org validation when `SFDX_AUTH_URL` secret is configured |

> **Tip:** counts below are **directory-based snapshots** (they change as you develop). For authoritative inventory, browse `force-app/main/default/`.
>

### Repo snapshot (from this tree)

| Metric | Count (approx.) |
|---|---:|
| Apex classes (`.cls`) | 192 |
| Apex test classes (`*Test.cls`) | 30 |
| Flows (`.flow-meta.xml`) | 13 |
| LWC bundles (`lwc/*`) | 10 |
| Triggers | 8 |
| Permission sets | 10 (8 project + 2 Agentforce-generated, excluded from deploy) |
| Agent authoring bundles (`aiAuthoringBundles/*`) | 2 |

---

## Documentation map

| Doc | Purpose |
|---|---|
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | Target architecture and design decisions |
| [`BUSINESS_PROCESS.md`](BUSINESS_PROCESS.md) | Business processes and flows |
| [`DATA_MODEL.md`](DATA_MODEL.md) | Data model specification |
| [`TECHNICAL_DOCUMENTATION.md`](TECHNICAL_DOCUMENTATION.md) | Component-level technical reference |
| [`docs/AGENTFORCE.md`](docs/AGENTFORCE.md) | Allo Internal Agent: design, retrieved files, org-specific values, re-retrieval |
| [Agentforce lab](presentation/index.html#agent) | Interactive browser preview of the agent router, six subagents and guardrails |
| [`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md) | Phased plan and gates |
| [`presentation/README.md`](presentation/README.md) | How to run the slide deck |
| [`use-cases/`](use-cases/) | Use-case catalogue and status |

---

## Live site (GitHub Pages)

**🌐 Start here: <https://abdoaddouli.github.io/SFDX_Telecom/>**

The repo is published as a static site from `main` / root. Direct links:

| Page | Link |
|---|---|
| **Interactive walkthrough** (13 chapters, incl. Technical blueprint, Agentforce lab and Gaps & next steps) | <https://abdoaddouli.github.io/SFDX_Telecom/presentation/> |
| **Agentforce lab** (deep link) | <https://abdoaddouli.github.io/SFDX_Telecom/presentation/index.html#agent> |
| **Documentation hub** | <https://abdoaddouli.github.io/SFDX_Telecom/docs/> |
| **Delivery board** | <https://abdoaddouli.github.io/SFDX_Telecom/docs/board.html> |
| **Team & RACI** | <https://abdoaddouli.github.io/SFDX_Telecom/docs/team.html> |
| **Portal wireframes** | <https://abdoaddouli.github.io/SFDX_Telecom/docs/wireframes/home.html> |

There is no build step: GitHub Pages serves the committed static files, and every page is plain HTML/CSS/JS. First deploy after enabling Pages can take a minute; hard-refresh if you still see an old page.

Deck controls: **← / →** or **Space** to navigate, **N** presenter notes, **T** light/dark theme, **F** fullscreen.

Local preview: open `index.html`, `presentation/index.html` or `docs/index.html` directly.

---

## Architecture (at a glance)

High-level flow (simplified):

```mermaid
flowchart LR
  UI["LWC (wizard / portal)"] --> FACADES["Apex facades\n(CatalogQueryService, OfferBuilderService, ActivationService, ...)"]
  FACADES --> REPOS["Repositories / evaluators"]
  FACADES --> GATEWAYS["Gateways\n(BSS, integrations)"]
  GATEWAYS --> SIM["Simulated / real external systems"]
```

- **Single catalogue/pricing read path:** `CatalogQueryService` (+ repository + eligibility filter + `PricingService`). UI never computes prices.
- **Activation:** orchestrated by `ActivationService` with savepoints, idempotency guards, and a replaceable BSS gateway (`SimulatedBssProvisioningGateway` by default).
- **Portal (ALLO):** Experience Cloud LWCs (`portalHome`, `portalSubscriptions`, `portalRequests`, `portalRequestForm`, `portalRequestFeedback`, `portalRequestSuccess`, `portalStartService`, `portalLoginShell`) backed by Apex/Flows per implementation in the repo.

For full diagrams and component detail, see [`ARCHITECTURE.md`](ARCHITECTURE.md) and [`TECHNICAL_DOCUMENTATION.md`](TECHNICAL_DOCUMENTATION.md).

---

## Project layout (key paths)

```text
force-app/main/default/
├── aiAuthoringBundles/ Agentforce agents (.agent files)
├── classes/          Apex (services, controllers, tests, jobs, …)
├── flows/            Record/screen/autolaunched flows
├── lwc/              Lightning Web Components (advisor + portal*)
├── objects/          Custom objects, fields, metadata types (as in repo)
├── permissionsets/   Persona permission sets (+ Agentforce-generated sets, not deployed)
├── triggers/
└── …                 layouts, labels, custom metadata, etc.

presentation/         Interactive HTML deck (open index.html)
data/                 Seed CSVs / data assets (where present)
scripts/              Utility scripts (where present)
docs/                 Documentation hub (index.html, board.html, team.html)
docs/wireframes/      Original portal HTML wireframes (design reference)
index.html            Static GitHub Pages landing page
```

---

## Deploy (Salesforce CLI)

### Prerequisites

- [Salesforce CLI (`sf`)](https://developer.salesforce.com/tools/salesforcecli)
- Access to a target org (API **68.0** aligned with `sfdx-project.json`)

### Authenticate

```bash
sf org login web --alias allo-dev --set-default
```

### Deploy source

```bash
sf project deploy start --source-dir force-app/main/default --target-org allo-dev --wait 30
```

### Run Apex tests (example)

```bash
sf apex run test --target-org allo-dev --test-level RunLocalTests --result-format human --wait 60
```

Adjust test level/waits to your org and CI needs.

---

## Local quality checks

- **Metadata syntax (CI-style):** the GitHub Action validates XML/JSON under `force-app` on pushes/PRs that touch relevant paths.
- **Apex:** run tests in an authorized org as above.

---

## Contributing / workflow notes

- Prefer small, focused commits with clear messages.
- Keep pricing and eligibility decisions **server-side** (Apex/metadata), not in LWCs.
- If you change `presentation/` data generation, regenerate `presentation/technical-data.js` via the documented process in that folder when applicable.

---

## Activation Model

Activation is the transaction boundary between the Salesforce order and external BSS provisioning.

1. The Flow/quick action validates that the Order is `Ready`, has an account and order items, and that the `Wizard_Enabled__c` and `BSS_Provisioning_Enabled__c` feature flags are enabled.
2. `ActivationService` locks the Order row with `FOR UPDATE` and confirms it is not already activated.
3. Contract binding is resolved first; the current implementation reuses or creates a `Contract` and activates it after BSS success.
4. Local records are created for recurring plan lines: Asset, Subscription, and Engagement. Device lines inherit the nearest preceding plan engagement.
5. BSS provisioning runs behind `BssProvisioningGateway`. The current `SimulatedBssProvisioningGateway` returns `SIM-{SubscriptionNumber}` until the real named credential exists.
6. On success, the Order is marked `Activated`, item numbers are written back, and a success `Integration_Log__c` entry is recorded.
7. On failure, all local DML is rolled back, the Order returns to `Ready`, `Order.Failure_Reason__c` receives a user-safe message, and a failure log is written. Stack traces are never exposed.

### Idempotency and batch behaviour

- An already activated Order returns `NoOp`; no second Subscription or BSS call is created.
- `Order.BSS_Order_Key__c` is unique per order: shared correlation ID plus `OrderNumber`.
- Successful activation stores the BSS key; retries remain safe.
- `ActivationBatchJob.enqueue()` rejects batches over **500 orders** and creates one queueable job per **10-order** chunk.
- Each chunk writes an `Integration_Log__c` summary with `Operation__c = 'activationBatch'`, status/code `200` or `207`, and counts in `Payload_Summary__c`.
- The 200-order execution test activated 200 subscriptions/assets/contracts across 20 chunks. The 500-order execution test exercised 50 chunks with isolated failures and 50 summaries at the ceiling.

### Wizard hand-off

`SubscriptionWizardController.finishAndActivate(sessionId, quoteId)`:

- locks the wizard session row so a double-click cannot create two orders;
- validates the Quote against the session Account/Contact;
- finds an existing Order by `Order.Name = Quote.QuoteNumber`;
- stores the Quote Id in `Order.Description` because standard Order has no Quote lookup;
- copies product, pricebook entry, quantity, price, description, service date, and commitment from each QuoteLineItem;
- marks the Quote `Accepted`, then calls `ActivationService`;
- deactivates the wizard session only after successful activation or a no-op retry.

If activation fails, the Order remains visible and retryable, and the wizard state is preserved for the user to retry.

---

## Domain Model

| Domain | Objects |
|---|---|
| Catalogue | `Product2`, `Pricebook2`, `Product_Classification__c` |
| Commerce | `Quote`, `QuoteLineItem`, `Order`, `OrderItem`, `Contract`, `Asset` |
| Subscriptions | `Subscription__c`, `Engagement__c` |
| Serviceability | `Eligibility__c` |
| Customer operations | `Customer_Request__c`, `Case` |
| Guided selling | `Subscription_Wizard_State__c`, `Opportunity`, `Quote` |
| Integration and audit | `Integration_Log__c` |
| Feature flags | `ATS_Feature_Flags__c` |

### Core relationships

- An `Account` owns many `Subscription__c` records.
- A `Subscription__c` can have an `Engagement__c` commitment period.
- A `Customer_Request__c` links the request, customer, subscription, case, and — for fibre — the serviceability record.
- `Eligibility__c` is keyed by unique postcode and drives fibre availability, speed caps, and earliest activation.
- `OrderItem.Subscription_Number__c` is the activation back-link to the created Subscription.
- `Integration_Log__c` provides a correlation-friendly audit trail for external operations and activation batches.

---

## Repository Layout

```text
force-app/main/default/
├── classes/              # 50 Apex classes, including 12 test classes
├── customMetadata/       # 19 records across 5 metadata types
├── customPermissions/    # 4 custom permissions
├── duplicateRules/       # MSISDN duplicate protection
├── flows/                # 3 Flows (engagement validation + order activation)
├── globalValueSets/      # 3 shared value sets
├── labels/               # 12 custom labels
├── layouts/              # 20 page layouts
├── lwc/                  # subscriptionWizard component
├── matchingRules/        # MSISDN matching rule
├── objects/              # 7 custom objects, 1 hierarchy setting, 5 metadata types, 14 extended standard objects
├── permissionsets/       # 8 persona permission sets
├── quickActions/         # Order.Validate_the_Order Flow quick action
├── tabs/                 # 6 custom object tabs
├── translations/         # French translations
└── triggers/             # 1 trigger
```

Supporting project assets:

```text
data/seed/                # idempotent catalogue seed CSVs
docs/                     # build checkpoint and verification evidence
pricing-export/           # tracked pricing export, excluded from deploys
scripts/                  # seed, export, restore, and verification scripts
use-cases/                # 80-use-case delivery catalogue and status
```

### Metadata at a glance

| Metadata | Count |
|---|---:|
| Custom objects | 7 |
| Hierarchy custom settings | 1 |
| Custom metadata types | 5 |
| Standard objects extended | 14 |
| Field definitions | 226 |
| Validation rules | 11 |
| Compact layouts | 6 |
| Page layouts | 20 |
| Permission sets | 8 |
| Custom permissions | 4 |
| Global value sets | 3 |
| Custom labels | 12 |
| Apex classes | 50 |
| Test classes | 12 |
| Triggers | 1 |
| Flows | 3 |
| Quick actions | 1 |
| LWC components | 1 |
| Custom object tabs | 6 |
| Duplicate rules | 1 |
| Matching rules | 1 |

---

## Security Model

Security is intentionally permission-set-first.

| Permission set | Persona |
|---|---|
| `ats_Admin` | System administrator / full build access |
| `ats_Advisor` | Sales advisor guided journey |
| `ats_AdvisorManager` | Advisor manager with elevated visibility |
| `ats_ServiceAgent` | Customer service and request handling |
| `ats_PortalUser` | Portal self-service persona |
| `ats_PricingAdmin` | Pricing and catalogue administration |
| `ats_OpsAdmin` | Operations and integration support |
| `ats_IntegrationUser` | Read-oriented integration user |

Key controls:

- catalogue and eligibility reads use `WITH USER_MODE`;
- pricing, catalogue, wizard, offer, and activation classes are `with sharing`;
- the pricing engine performs no DML;
- custom permissions gate force activation, penalty-approval bypass, margin visibility, and BSS batch execution;
- `ActivationService` Apex class access is granted to `ats_Admin`, `ats_OpsAdmin`, `ats_Advisor`, and `ats_AdvisorManager`;
- advisor and manager activation grants are intentionally narrow: Order/OrderItem, Asset, Contract, `Subscription__c`, `Engagement__c`, and `Integration_Log__c` are create/read or create/read/edit as required, with Delete disabled;
- `ActivateContract` and `ActivateOrder` are granted because contract and order activation require those user permissions;
- no custom profiles are required;
- the integration user is deliberately excluded from human-facing UI class access.

**Persona verification:** `ActivationPermissionSetTest` creates low-privilege Standard User test personas, assigns the advisor/manager permission sets, and runs a complete user-mode activation. It asserts the required object/field permissions and proves that both personas can activate an order without falling back to admin mode. The org still uses the shared System Administrator profile for human users, so assigning these permission sets to real non-admin users remains an org administration step.

---

## Deploy

### Prerequisites

- Salesforce CLI (`sf`)
- A Salesforce org that supports **API 68.0**
- Permission to deploy metadata and assign permission sets

### Authenticate

```bash
sf org login web --alias allo-dev --set-default
```

### Deploy the metadata

```bash
sf project deploy start \
  --source-dir force-app/main/default \
  --target-org allo-dev \
  --wait 30
```

`pricing-export/` is tracked in git but excluded from deployment by `.forceignore`.

### Run the local test suite

```bash
sf apex run test \
  --target-org allo-dev \
  --test-level RunLocalTests \
  --result-format human \
  --wait 60
```

Focused activation suite:

```bash
sf apex run test \
  --target-org allo-dev \
  --tests ActivationServiceTest \
  --result-format human \
  --wait 30
```

The 200-order and 500-order activation execution tests add several minutes to the local suite; the fast planner test remains available for chunk-size regression checks.

### Assign a persona

```bash
sf org assign permset --name ats_Admin --target-org allo-dev
```

Repeat for the persona sets required by the target org.

### Seed catalogue data

The repository includes idempotent seed CSVs under `data/seed/`:

```powershell
pwsh ./scripts/seed-catalogue.ps1 -TargetOrg allo-dev
```

Products and eligibility records are upserted by external ID, and pricebook entries are matched by pricebook and product.

---

## Testing & quality

- Run the full local suite in a scratch/dev org when ready:
  ```bash
  sf apex run test --target-org <alias> --test-level RunLocalTests --result-format human --wait 60
  ```
- Focused examples (activation):  
  `sf apex run test --target-org <alias> --tests ActivationServiceTest --result-format human --wait 30`
- Historical smoke notes (example values from prior runs) are kept in project docs such as `TECHNICAL_DOCUMENTATION.md` / `docs/` artifacts; treat the repo and your org runs as the source of truth.

---

## Roadmap (snapshot)

- [x] Core data model, security scaffolding, validation patterns, and seed approach
- [x] Custom pricing engine and catalogue/eligibility read paths
- [x] Advisor wizard + quote/activation foundation (iterating)
- [x] Activation hardening (idempotency patterns, batch considerations) and permission verification work
- [ ] Lifecycle gaps (e.g. remaining items such as equipment swap) — see `IMPLEMENTATION_PLAN.md`
- [ ] **E7 (Experience Cloud / ALLO portal):** in progress — LWCs and flows exist; finish publishing, user/permission assignment, and end-to-end validation
- [ ] **E8:** real BSS callouts, reconciliation, named credentials (simulated gateway today)
- [x] CI: metadata validation + optional org validation tests when `SFDX_AUTH_URL` is set

---

## Notes

- Deployable contract: `force-app/main/default` (API **68.0**).
- CI validates XML/JSON on relevant paths; org deploy/test validation runs only when `SFDX_AUTH_URL` is configured in GitHub Actions.
- BSS is currently **simulated** (`SimulatedBssProvisioningGateway`); live integration is pending credentials/endpoints.
- Pricing is implemented via custom metadata + Apex (no Revenue Cloud Advanced licence assumed here).
- Generated/local artifacts and auth files should stay out of source control (see `.gitignore` / `.forceignore`).

---

<div align="center">

**Built for clarity, auditability, and scale.**

</div>
