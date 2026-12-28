# Agentforce — Allo Internal Agent

The **Allo Internal Agent** is an Agentforce **employee agent** built in the `abdo@telecom.com` dev org and retrieved into this repository on **2026-12-10**. It is a guidance-and-navigation assistant for ALLO advisors: it explains customer context, lifecycle processes and statuses, and points advisors to governed intake Flows. It does **not** read records, calculate prices/fees/eligibility, or write data unless an action is explicitly wired (none are yet).

> **Source of truth:** `force-app/main/default/aiAuthoringBundles/`
> **Org:** `https://orgfarm-b39f661169-dev-ed.develop.my.salesforce.com` (`00Dbm000014hQqrEAE`)

---

## ALLO Portal Agent (customer-facing)

The **ALLO Portal Agent** is a separate Agentforce Service Agent embedded in the ALLO Experience Cloud portal for logged-in customers (English primary, French allowed). It covers fibre eligibility guidance, products/plans, portal navigation and request lifecycle — using the portal's real navigation (Home, My Subscriptions, Track My Requests, Submit a Request).

**Verified read-only actions (live):**

| Action | What it does | Verification |
|---|---|---|
| Get My Subscription | Returns plan, status, monthly amount and renewal date | Customer must provide their line number; no match → refused |
| Get My Request Status | Returns request type, status and fee for a `REQ-xxxx` reference | Line number must match the request; wrong number → "Verification failed", no details disclosed |

Guardrails: no record creation/updates, no price/fee calculation, no definitive eligibility confirmation. Human escalation routes to the Allo Portal Support queue (advisor presence/acceptance still to be completed in the org). Channel User Verification is not yet enabled — enable it before adding any personalised write actions.


## At a glance

| Property | Value |
|---|---|
| Agent label | **Allo Internal Agent** |
| Developer name | `Allo_internal_agent` |
| Agent type | `AgentforceEmployeeAgent` |
| Source metadata type | `AiAuthoringBundle` (bundle type `AGENT`) |
| Model | `model://sfdc_ai__DefaultGPT56Luna` |
| Router model | `model://sfdc_ai__DefaultEinsteinHyperClassifier` |
| Default locale | `en_US` |
| Agent user | `allo_internal_agent@00dbm000014hqqr142310167.ext` (EinsteinServiceAgent User) |
| Agent profile | Einstein Agent User |
| Agent licence | Einstein Agent |
| Actions wired | **None** — only internal `@utils.transition` routing |
| Knowledge / RAG | **None** (`rag_feature_config_id` empty, citations disabled) |

---

## Interactive preview

The walkthrough deck now includes an **Agentforce lab** (chapter 12) that mirrors this agent's router and six subagents as a browser-side chat:

- Live: <https://abdoaddouli.github.io/SFDX_Telecom/presentation/index.html#agent>
- Local: open `presentation/index.html#agent`
- It is a **simulation**: scripted intent routing, sample prompts, subagent cards, guardrails and transcript copy. It does **not** start an Agentforce session, read Salesforce records, call Apex, calculate fees or launch a Flow.

Use it to demo the intended advisor experience while the real agent still has no actions or evaluation tests. The scripted equipment-swap answer deliberately calls out the E6 build gap instead of pretending the Flow exists end-to-end.

---

## What was retrieved

| Bundle | Org record id | Created | Last modified | Repo path |
|---|---|---|---|---|
| `Allo_internal_agent_1` | `1bZbm000001gR4rEAE` | 2026-12-08 13:39 UTC | 2026-12-09 15:13 UTC | `force-app/main/default/aiAuthoringBundles/Allo_internal_agent_1/` |
| `Allo_internal_agent_2` | `1bZbm000001hD4fEAE` | 2026-12-09 15:13 UTC | 2026-12-09 15:15 UTC | `force-app/main/default/aiAuthoringBundles/Allo_internal_agent_2/` |

Each bundle contains:

```text
Allo_internal_agent_<n>/
├── Allo_internal_agent_<n>.agent            # full agent definition (YAML)
└── Allo_internal_agent_<n>.bundle-meta.xml  # <bundleType>AGENT</bundleType>
```

**The two `.agent` files are byte-for-byte identical** (SHA-256 `CF52A612F9ECD213B98675B302334745E1BA1872B643338DFFF1E8406FB0B3CD`). The org exposes both bundles, so both were retrieved. `Allo_internal_agent_2` has the newer created/last-modified timestamps; if you want a single source of truth, confirm which version is active in Agent Builder and remove the stale bundle.

### Agentforce-generated permission sets

Agent Builder also created two platform-generated permission sets for the agent user. They are retrieved for completeness and **excluded from deployment** via `.forceignore`, because Salesforce regenerates them per org and one is tied to the Einstein Agent licence.

| Permission set | Label | Notes |
|---|---|---|
| `Allo_internal_agent955131374_Permissions` | `Allo_internal_agent955131374 Permissions` | `<license>Einstein Agent</license>`, empty otherwise |
| `NextGen_1bYbm000000uyntEAA_Permissions` | `Agentforce Agent Allo_internal_agent Permissions` | Empty, generated for the agent |

---

## Agent design (from the `.agent` file)

The agent is a single system prompt plus a router and six subagents:

| Subagent | Responsibility |
|---|---|
| `agent_router` | Classifies intent and routes to the best subagent; falls back to `ambiguous_question`. |
| `customer_context_summary` | Interprets Account/Contact, `Subscription__c`, `Engagement__c`, `Customer_Request__c`, Cases, Orders and Assets shared by the advisor. |
| `lifecycle_process` | Explains quote → order → activation and every lifecycle request type (plan change, cancellation, suspension, equipment swap, portability, renewal, information request, new subscription). |
| `status_explanation` | Explains what a status means on requests, cases, orders, subscriptions and assets, and what to check next. |
| `intake_navigation` | Points to the correct governed Flow/screen and provides a "have ready" checklist. |
| `off_topic` | Politely redirects questions outside advisor support. |
| `ambiguous_question` | Asks one focused clarifying question before routing. |

The instructions encode the project's guardrails:

- **Guidance only** — never claim to see live Salesforce data unless an action returns it in-session.
- **No financial logic** — prices, fees, penalties and eligibility are computed server-side by Apex, metadata and gateways.
- **No direct edits** to `Subscription__c`, `Engagement__c`, `Asset` or `Contract` outside a governed Flow.
- **Portal parity** — requests with `Channel__c = Portal` follow the same governed processes.

---

## Org-specific values (read before deploying elsewhere)

The bundle is an **exact snapshot**, not a portable template:

1. `access.default_agent_user` points at the dev-org user  
   `allo_internal_agent@00dbm000014hqqr142310167.ext`.
2. The generated permission sets embed dev-org ids/labels and the Einstein Agent licence.
3. The agent user is created by Agentforce when the agent is activated; it is **data**, not metadata, so it is not in this repo.

To deploy the agent into another org, update `default_agent_user` to that org's agent user (or let Agent Builder create it) before deploying.

---

## Re-retrieve

```bash
# Both authoring bundles only
sf project retrieve start --metadata AiAuthoringBundle --target-org abdo@telecom.com

# Or a specific bundle
sf project retrieve start --metadata AiAuthoringBundle:Allo_internal_agent_2 --target-org abdo@telecom.com
```

To inspect what the org currently has:

```bash
sf org list metadata --metadata-type AiAuthoringBundle --target-org abdo@telecom.com
sf org list metadata --metadata-type PermissionSet --target-org abdo@telecom.com
```

---

## Deployment / validation

The retrieved bundles were validated against the source org:

```bash
sf project deploy validate \
  --source-dir force-app/main/default/aiAuthoringBundles \
  --target-org abdo@telecom.com \
  --test-level RunSpecifiedTests \
  --tests BssProvisioningGatewayFactoryTest
```

Result: **Passed** — deploy id `0Afbm00000rxeqxCAA`, 5 components validated, 0 failures.

> Validation confirms the metadata is well-formed and can be deployed; it does **not** activate or test the agent conversation. Use Agent Builder or `sf agent preview` for that.

---

## What is still missing

- **Actions** — no Apex/Flow actions are wired. The agent cannot read records or start a governed Flow yet.
- **Evaluation tests** — no `AiEvaluationDefinition` / `AiTestingDefinition` exists in the org.
- **Portal agent** — only the internal employee agent exists; the customer-facing portal agent and its permissions are future work.
- **Agent access hardening** — the agent user and generated permission sets need a least-privilege review before wider use.
- **Version cleanup** — decide whether `Allo_internal_agent_1` is a stale duplicate and remove it if so.

---

## Related

- [Agentforce lab (browser preview)](../presentation/index.html#agent)
- [Portal build status](E7-PORTAL-BUILD.md)
- [Build checkpoint](BUILD-CHECKPOINT.md)
- [Architecture](../ARCHITECTURE.md)
- [Technical documentation](../TECHNICAL_DOCUMENTATION.md)
