/* =============================================================
   Build the 4-person allocation page: docs/team.html
   - borrows the design-system CSS verbatim from docs/index.html
   - computes the allocation and injects it as a data literal
   Idempotent: re-run any time, markers are regenerated in place.
   ============================================================= */
const fs = require("fs");
const path = require("path");
const ROOT = "C:/Users/addou/OneDrive/Bureau/SalesForce_projects/SFDX-Telecom";
const SRC = path.join(ROOT, "docs/index.html");
const OUT = path.join(ROOT, "docs/team.html");

/* ---------- 1. design system ---------- */
const src = fs.readFileSync(SRC, "utf8");
const s0 = src.indexOf("<style>"), s1 = src.indexOf("</style>");
const CSS = src.slice(s0 + 7, s1).trim();

/* ---------- 2. source epics ---------- */
const re = /<script>([\s\S]*?)<\/script>/g;
let m, blocks = [];
while ((m = re.exec(src))) blocks.push(m[1]);
const EPICS_SRC = eval(blocks[0] + ";EPICS");

/* ---------- 3. demand domains, from the original owner label ---------- */
function domain(owner) {
  const o = String(owner);
  if (/DevOps/.test(o)) return "DEVOPS";
  if (/QA/.test(o)) return "QA";
  if (/Ops Admin/.test(o)) return "OPS";
  if (/Pricing Admin/.test(o)) return "PRICING";
  if (/Solution Architect|Business Analyst|Security Engineer|Finance/.test(o)) return "ARCH";
  if (/Front-end Developer|Experience Cloud/.test(o)) return "FRONTEND";
  if (/Salesforce Admin/.test(o)) return "ADMIN";
  return "DEV";
}

const DOMAINS = {
  ARCH:     { label: "Architecture & decisions",            note: "ADRs, data-model design, security posture, go-live gates" },
  DEV:      { label: "Apex & core transaction",             note: "services, triggers, state machines, activation, penalty" },
  ADMIN:    { label: "Admin, config & Flows",               note: "objects, metadata, permission sets, declarative Flows" },
  PRICING:  { label: "Catalogue & pricing",                 note: "RCA products, pricebooks, decision tables, activation" },
  FRONTEND: { label: "LWC & portal experience",             note: "advisor console, subscriptionWizard, Experience Cloud" },
  DEVOPS:   { label: "CI/CD & environments",                note: "SFDX project, scratch orgs, pipeline, release artefacts" },
  QA:       { label: "QA & test evidence",                  note: "Apex suite, pricing harness, end-to-end proofs" },
  OPS:      { label: "Ops & reconciliation",                note: "observability, BSS reconciliation, runbooks" }
};

/* ---------- 4. the team of four ---------- */
const TEAM = [
  { id: "P1", name: "Person 1", role: "Solution Architect & Tech Lead",
    tagline: "Owns the decisions, the hard Apex and every gate sign-off.",
    domains: ["ARCH", "DEV", "PRICING", "QA"], primary: ["ARCH"],
    skills: ["Architecture & ADRs", "Data-model design", "Senior Apex", "Pricing policy", "Security & go-live gates", "Decision chase"] },
  { id: "P2", name: "Person 2", role: "Core Transaction Developer",
    tagline: "Activation, penalty and integration — the transactional heart.",
    domains: ["DEV", "DEVOPS", "QA"], primary: ["DEV"],
    skills: ["Apex services & triggers", "Activation atomicity", "Penalty engine", "Callouts & platform events", "Reconciliation batches", "CI pipeline"] },
  { id: "P3", name: "Person 3", role: "Config, Data-Model & Pricing Admin",
    tagline: "Builds the data model, catalogue, pricing and security configuration.",
    domains: ["ADMIN", "PRICING", "ARCH"], primary: ["ADMIN"],
    skills: ["Custom objects & metadata", "RCA catalogue & pricebooks", "Decision tables", "Permission sets & FLS", "Validation rules", "Declarative Flows"] },
  { id: "P4", name: "Person 4", role: "Experience & Delivery Engineer",
    tagline: "Advisor console, portal, Flows, pipeline and the runbooks.",
    domains: ["FRONTEND", "ADMIN", "DEVOPS", "QA", "OPS"], primary: ["FRONTEND"],
    skills: ["LWC advisor console & 360°", "subscriptionWizard", "Experience Cloud portal", "Screen & record Flows", "QA harness", "Observability & runbooks"] }
];

/* ---------- 5. duties ---------- */
const pt = function (u) { return /^\s*Must/.test(u.priority) ? 5 : (/^\s*Should/.test(u.priority) ? 3 : 1); };
const DUTIES = [];
EPICS_SRC.forEach(function (e) {
  e.ucs.forEach(function (u) {
    DUTIES.push({
      id: u.id, epic: e.id, title: u.title, priority: /^\s*Must/.test(u.priority) ? "Must" : "Should",
      status: u.status, blocker: u.blocker || "", goal: u.goal || "",
      owner: u.owner, dom: domain(u.owner), pts: pt(u), person: null
    });
  });
});
const TOTAL = DUTIES.reduce(function (s, d) { return s + d.pts; }, 0);
const MEAN = TOTAL / 4;

/* ---------- 6. allocation: most-constrained-first, then least-loaded ---------- */
const eligible = function (d) { return TEAM.filter(function (p) { return p.domains.indexOf(d.dom) > -1; }); };
const PEN = 0.15;
const load = { P1: 0, P2: 0, P3: 0, P4: 0 };
const order = DUTIES.slice().sort(function (a, b) {
  const ea = eligible(a).length, eb = eligible(b).length;
  if (ea !== eb) return ea - eb;                       // duties only one person can do, first
  if (a.pts !== b.pts) return b.pts - a.pts;           // then the biggest effort
  return a.id < b.id ? -1 : 1;
});
order.forEach(function (d) {
  const el = eligible(d);
  const best = el.slice().sort(function (a, b) {
    const ta = load[a.id] + d.pts * (a.primary.indexOf(d.dom) > -1 ? 0 : PEN);
    const tb = load[b.id] + d.pts * (b.primary.indexOf(d.dom) > -1 ? 0 : PEN);
    return (ta - tb) || (a.id < b.id ? -1 : 1);
  })[0];
  d.person = best.id;
  load[best.id] += d.pts;
});

/* ---------- 7. semantic fix-ups -------------------------------------------
   Three declarative duties the balancer had put on the experience engineer
   are moved to the config admin, who is their primary domain owner.
   -------------------------------------------------------------------------- */
const FIXUPS = { "UC-LIF-04": "P3", "UC-LIF-05": "P3", "UC-FND-07": "P3" };
Object.keys(FIXUPS).forEach(function (id) {
  const d = DUTIES.filter(function (x) { return x.id === id; })[0];
  if (!d || d.person === FIXUPS[id]) return;
  load[d.person] -= d.pts; d.person = FIXUPS[id]; load[FIXUPS[id]] += d.pts;
});

/* ---------- 8. recurring / standing duties ---------- */
const STANDING = [
  { id: "S-01", title: "Pricing export & decision-table activation", dom: "PRICING", freq: "per release", hours: 3, person: "P3",
    note: "ARCHITECTURE.md §11.3 — the pricing export must be activated after every deployment." },
  { id: "S-02", title: "BSS reconciliation triage", dom: "OPS", freq: "daily", hours: 2, person: "P2",
    note: "Nightly external reconciliation with the BSS; exceptions triaged the next morning." },
  { id: "S-03", title: "Integration_Log__c dead-letter review", dom: "DEV", freq: "daily", hours: 2, person: "P2",
    note: "The rollback path in EPIC-08 depends on this queue being watched." },
  { id: "S-04", title: "Release runbook upkeep & deployment", dom: "DEVOPS", freq: "per release", hours: 3, person: "P4",
    note: "Freeze windows, deploy order, smoke checks (EPIC-00 / EPIC-09)." },
  { id: "S-05", title: "CI pipeline & scratch-org maintenance", dom: "DEVOPS", freq: "weekly", hours: 2, person: "P4",
    note: "Keep scratch orgs, validation runs and package versions healthy." },
  { id: "S-06", title: "FLS & permission-set review on every PR", dom: "ARCH", freq: "per PR", hours: 2, person: "P3",
    note: "Every PR touching fields or objects needs a FLS review (ARCHITECTURE.md §10)." },
  { id: "S-07", title: "Duplicate-rule & MSISDN uniqueness monitoring", dom: "ADMIN", freq: "weekly", hours: 1, person: "P3",
    note: "Duplicate rules and MSISDN uniqueness are business-critical; monitor rule health." },
  { id: "S-08", title: "Renewal scan & outreach monitoring", dom: "OPS", freq: "daily", hours: 1, person: "P4",
    note: "T−60/30/7 scan output and outreach progress during lifecycle windows." },
  { id: "S-09", title: "Data-load & migration windows", dom: "DEV", freq: "per release", hours: 2, person: "P2",
    note: "Seed and reference-data loads run in controlled windows." },
  { id: "S-10", title: "Advisor console defect triage", dom: "FRONTEND", freq: "weekly", hours: 2, person: "P4",
    note: "Triage defects raised against the console and the 360° view." },
  { id: "S-11", title: "Backlog refinement & blocked-decision chase", dom: "ARCH", freq: "weekly", hours: 3, person: "P1",
    note: "Clear the Q/BQ register before refinement so blocked duties can start." },
  { id: "S-12", title: "Phase-gate evidence pack", dom: "ARCH", freq: "per phase", hours: 2, person: "P1",
    note: "Assemble the evidence each gate asks for before sign-off." }
];

/* ---------- 9. responsibility matrix (delivery RACI for four people) ---------- */
const RACI = [
  { cap: "Solution architecture & decisions",            dom: "ARCH",     v: ["RA", "C", "C", "I"] },
  { cap: "Data model, metadata & ERD",                   dom: "ARCH",     v: ["A", "C", "R", "I"] },
  { cap: "Catalogue & Revenue Cloud pricing config",     dom: "PRICING",  v: ["C", "I", "RA", "I"] },
  { cap: "Apex services & trigger handlers",             dom: "DEV",      v: ["A", "R", "C", "I"] },
  { cap: "Activation atomicity & idempotency",           dom: "DEV",      v: ["C", "RA", "I", "I"] },
  { cap: "Integrations, callouts & platform events",     dom: "DEV",      v: ["C", "RA", "I", "I"] },
  { cap: "Advisor console & 360° LWC",                   dom: "FRONTEND", v: ["I", "C", "C", "RA"] },
  { cap: "Experience Cloud portal request paths",        dom: "FRONTEND", v: ["C", "I", "I", "RA"] },
  { cap: "Flows & declarative automation",               dom: "ADMIN",    v: ["I", "C", "A", "R"] },
  { cap: "Validation rules & formulas",                  dom: "ADMIN",    v: ["I", "C", "RA", "C"] },
  { cap: "Permission sets, FLS & portal security",       dom: "ARCH",     v: ["A", "I", "R", "C"] },
  { cap: "CI/CD, environments & releases",               dom: "DEVOPS",   v: ["A", "C", "I", "R"] },
  { cap: "QA suite, pricing harness & test evidence",    dom: "QA",       v: ["I", "C", "C", "RA"] },
  { cap: "Ops, reconciliation & runbooks",               dom: "OPS",      v: ["I", "C", "I", "RA"] },
  { cap: "Phase gates & go-live sign-off",               dom: null,       v: ["RA", "C", "C", "C"] },
  { cap: "Blocked-decision chasing (Q/BQ register)",     dom: null,       v: ["RA", "I", "I", "I"] }
];

/* ---------- 10. epic metadata ---------- */
const EPICS = EPICS_SRC.map(function (e) {
  return { id: e.id, num: e.num, title: e.title, sub: e.sub || "", phase: e.phase, gate: e.gate };
});

/* ---------- 11. data literal ---------- */
const DATA =
  "var DOMAINS = " + JSON.stringify(DOMAINS, null, 0) + ";\n" +
  "var TEAM = " + JSON.stringify(TEAM, null, 0) + ";\n" +
  "var EPICS = " + JSON.stringify(EPICS, null, 0) + ";\n" +
  "var DUTIES = " + JSON.stringify(DUTIES, null, 0) + ";\n" +
  "var STANDING = " + JSON.stringify(STANDING, null, 0) + ";\n" +
  "var RACI = " + JSON.stringify(RACI, null, 0) + ";\n" +
  "var MEAN = " + MEAN + ";\n" +
  "var TOTAL_PTS = " + TOTAL + ";\n";

/* ---------- 12. inject ---------- */
let out = fs.readFileSync(OUT, "utf8");
const cssRe = /\/\*CSS-INJECT-START\*\/([\s\S]*?)\/\*CSS-INJECT-END\*\//;
const dataRe = /\/\*DATA-INJECT-START\*\/([\s\S]*?)\/\*DATA-INJECT-END\*\//;
if (!cssRe.test(out)) throw new Error("CSS markers not found in " + OUT);
if (!dataRe.test(out)) throw new Error("DATA markers not found in " + OUT);
out = out.replace(cssRe, function () { return "/*CSS-INJECT-START*/\n" + CSS + "\n/*CSS-INJECT-END*/"; });
out = out.replace(dataRe, function () { return "/*DATA-INJECT-START*/\n" + DATA + "/*DATA-INJECT-END*/"; });
/* keep the UI region intact, refresh it only if it was wiped */
fs.writeFileSync(OUT, out);

/* ---------- 13. report ---------- */
console.log("total points " + TOTAL + "  mean " + MEAN.toFixed(1));
TEAM.forEach(function (p) {
  const mine = DUTIES.filter(function (d) { return d.person === p.id; });
  const dm = {}; mine.forEach(function (d) { dm[d.dom] = (dm[d.dom] || 0) + d.pts; });
  const hrs = STANDING.filter(function (s) { return s.person === p.id; }).reduce(function (s, x) { return s + x.hours; }, 0);
  console.log("  " + p.id + " " + String(load[p.id]).padStart(3) + " pts (" + (load[p.id] - MEAN >= 0 ? "+" : "") + (load[p.id] - MEAN).toFixed(1) + ")" +
    "  n=" + String(mine.length).padStart(2) +
    "  blocked=" + String(mine.filter(function (d) { return d.status === "blocked"; }).length).padStart(2) +
    "  recur=" + hrs + "h/wk  " + JSON.stringify(dm));
});
console.log("spread: " + (Math.max.apply(null, Object.keys(load).map(function (k) { return load[k]; })) -
  Math.min.apply(null, Object.keys(load).map(function (k) { return load[k]; }))).toFixed(0) + " (max-min)");
const unassigned = DUTIES.filter(function (d) { return !d.person; });
console.log("unassigned duties: " + unassigned.length);
console.log("\nblocked duties by blocker:");
const byB = {};
DUTIES.filter(function (d) { return d.status === "blocked"; }).forEach(function (d) {
  (byB[d.blocker] = byB[d.blocker] || []).push(d.id + "/" + d.person);
});
Object.keys(byB).forEach(function (k) { console.log("  " + (k || "(none)") + " ×" + byB[k].length + "  " + byB[k].join(" ")); });
console.log("\nwrote " + OUT + " (" + out.length + " chars)");
