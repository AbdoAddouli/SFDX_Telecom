/* _board-gen.js — generates docs/board-data.js from use-cases/*.md + docs/team.html
   Run: node _board-gen.js
   Output: docs/board-data.js  (window.BOARD_DATA = {...}) consumed by docs/board.html */
const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const UC_DIR = path.join(ROOT, "use-cases");
const TEAM_HTML = path.join(ROOT, "docs", "team.html");
const OUT = path.join(ROOT, "docs", "board-data.js");

/* ---------- helpers ---------- */
const clean = (s) =>
  (s || "")
    .replace(/\r/g, "")
    .replace(/`/g, "")
    .trim();

const stripMd = (s) =>
  clean(s)
    .replace(/\*\*/g, "")
    .replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,;:!?]|$)/g, "$1$2")
    .replace(/\|$/, "")
    .trim();

/* extract a balanced [...] or {...} JS literal from text starting at marker */
function extractArray(text, marker) {
  const i = text.indexOf(marker);
  if (i < 0) return null;
  const start = text.indexOf("[", i);
  let depth = 0, inStr = null, esc = false;
  for (let j = start; j < text.length; j++) {
    const c = text[j];
    if (inStr) {
      if (esc) { esc = false; continue; }
      if (c === "\\") { esc = true; continue; }
      if (c === inStr) inStr = null;
      continue;
    }
    if (c === '"' || c === "'") { inStr = c; continue; }
    if (c === "[") depth++;
    if (c === "]") { depth--; if (depth === 0) return text.slice(start, j + 1); }
  }
  return null;
}

/* ---------- 1. team.html : TEAM + DUTIES ---------- */
const html = fs.readFileSync(TEAM_HTML, "utf8");
const TEAM = JSON.parse(extractArray(html, "var TEAM ="));
const DUTIES = JSON.parse(extractArray(html, "var DUTIES ="));
const dutyById = Object.fromEntries(DUTIES.map((d) => [d.id, d]));

/* ---------- 2. epic files ---------- */
const epicFiles = fs
  .readdirSync(UC_DIR)
  .filter((f) => /^EPIC-\d+.*\.md$/.test(f))
  .sort();

const epics = [];
const tasks = [];

for (const file of epicFiles) {
  const raw = fs.readFileSync(path.join(UC_DIR, file), "utf8").replace(/\r/g, "");
  const lines = raw.split("\n");

  /* header */
  const h1 = lines.find((l) => l.startsWith("# "));
  const m = h1.match(/^#\s+(E\d+)\s*[—–-]\s*(.+?)\s*(?:\(Phase (\d+)\))?\s*$/);
  const epicId = m ? m[1] : clean(h1).split(" ")[0];
  const epicTitle = m ? m[2] : clean(h1);
  const phase = m && m[3] ? Number(m[3]) : Number(epicId.replace(/\D/g, ""));

  const objLine = lines.find((l) => l.startsWith("**Objective:**"));
  const gateLine = lines.find((l) => l.startsWith("**Exit gate:**"));
  const critical = lines.some((l) => l.startsWith("> **Critical path warning"));

  const epic = {
    id: epicId,
    file: "use-cases/" + file,
    title: epicTitle,
    phase,
    objective: stripMd((objLine || "").replace(/^\*\*Objective:\*\*\s*/, "")),
    exitGate: stripMd((gateLine || "").replace(/^\*\*Exit gate:\*\*\s*/, "")),
    criticalPath: critical,
  };

  /* cards */
  const sections = raw.split(/^###\s+/m).slice(1);
  for (const sec of sections) {
    const firstLine = sec.split("\n")[0];
    const cm = firstLine.match(/^(UC-[A-Z]+-\d+)\s*[—–-]\s*(.+)$/);
    if (!cm) continue;
    const id = cm[1];
    const body = sec;

    /* field table */
    const fields = {};
    const tbl = body.match(/\|\s*Field\s*\|\s*Value\s*\|\s*\n\|[-| ]+\|\s*\n((?:\|[^\n]*\n)+)/);
    if (tbl) {
      for (const row of tbl[1].split("\n")) {
        const rm = row.match(/^\|\s*([^|]+?)\s*\|\s*(.*?)\s*\|\s*$/);
        if (rm) fields[stripMd(rm[1])] = stripMd(rm[2]);
      }
    }

    /* goal */
    const gm = body.match(/\*\*Goal\.\*\*\s*([\s\S]*?)\n\n/);
    const goal = stripMd(gm ? gm[1].replace(/\n+/g, " ") : "");

    /* preconditions / main flow / alternates */
    const sectionOf = (label) => {
      const re = new RegExp("\\*\\*" + label + "\\*\\*[^\\n]*\\n([\\s\\S]*?)(?=\\n\\*\\*|\\n###|$)");
      const sm = body.match(re);
      return sm ? sm[1] : "";
    };
    const preRaw = sectionOf("Preconditions");
    const preconditions = preRaw
      .split("\n")
      .filter((l) => /^\s*[-*\d]/.test(l))
      .map((l) => stripMd(l.replace(/^\s*[-*\d.)]+\s*/, "")));
    const flowRaw = sectionOf("Main flow");
    const mainFlow = flowRaw
      .split("\n")
      .filter((l) => /^\s*\d+\./.test(l))
      .map((l) => stripMd(l.replace(/^\s*\d+\.\s*/, "")));

    /* checklists (acceptance criteria + definition of done) */
    const checklistOf = (label) => {
      const re = new RegExp("\\*\\*" + label + "\\*\\*[^\\n]*\\n([\\s\\S]*?)(?=\\n\\*\\*|\\n###|$)");
      const sm = body.match(re);
      if (!sm) return [];
      return sm[1]
        .split("\n")
        .filter((l) => /^\s*- \[[ x]\]/.test(l))
        .map((l) => stripMd(l.replace(/^\s*- \[[ x]\]\s*/, "")));
    };
    const acceptance = checklistOf("Acceptance criteria");
    const dod = checklistOf("Definition of done");

    /* test scenarios table */
    const tsSec = body.match(/\*\*Test scenarios\*\*[^\n]*\n([\s\S]*?)(?=\n\*\*|\n###|$)/);
    const tests = [];
    if (tsSec) {
      const rows = tsSec[1].match(/^\|[^\n]*\n/gm) || [];
      for (const row of rows) {
        if (/^\|\s*-/.test(row) || /^\|\s*#\s*\|/.test(row)) continue;
        const cells = row.split("|").slice(1, -1).map((c) => stripMd(c));
        if (cells.length >= 4) tests.push({ given: cells[1], when: cells[2], then: cells[3] });
      }
    }

    /* business rules mini-table */
    const brSec = body.match(/\*\*Business rules\*\*[^\n]*\n([\s\S]*?)(?=\n\*\*|\n###|$)/);
    const bizRules = [];
    if (brSec) {
      const rows = brSec[1].match(/^\|[^\n]*\n/gm) || [];
      for (const row of rows) {
        if (/^\|\s*-/.test(row) || /^\|\s*Rule\s*\|/i.test(row)) continue;
        const cells = row.split("|").slice(1, -1).map((c) => stripMd(c));
        if (cells.length >= 2) bizRules.push({ rule: cells[0], source: cells[1] });
      }
    }

    /* open questions / risks */
    const oq = body.match(/\*\*Open questions \/ risks\*\*[^\n]*\s*([\s\S]*?)(?=\n###|$)/);
    const openQuestions = oq ? stripMd(oq[1].replace(/\n+/g, " ").replace(/\s*—\s*none\.?$/i, "")) : "";

    const duty = dutyById[id] || {};
    tasks.push({
      id,
      epic: epicId,
      phase,
      title: stripMd(cm[2]),
      priority: fields.Priority || duty.priority || "Must",
      owner: fields["Suggested owner"] || duty.owner || "",
      assignee: duty.person || "",
      domain: duty.dom || "",
      pts: duty.pts ?? (fields.Priority === "Must" ? 5 : fields.Priority === "Should" ? 3 : 1),
      actors: fields["Actor(s)"] || "",
      dependsOn: (fields["Depends on"] || "").replace(/^—$/, ""),
      blocks: (fields.Blocks || "").replace(/^—$/, ""),
      businessProcess: fields["Business process"] || "",
      archRef: fields["Architecture ref"] || "",
      dmRef: fields["Data model ref"] || "",
      blockedReason: duty.blocker || "",
      goal: goal || duty.goal || "",
      preconditions,
      mainFlow,
      acceptance,
      tests,
      dod,
      bizRules,
      openQuestions,
      source: "use-cases/" + file,
    });
  }
  epics.push(epic);
}

/* ---------- 3. decision register (use-cases/README.md §8) ---------- */
const readme = fs.readFileSync(path.join(UC_DIR, "README.md"), "utf8").replace(/\r/g, "");
const decSec = readme.match(/## 8\. Open decisions register[\s\S]*?\n([\s\S]*?)(?=\n## 9\.|$)/);
const decisions = [];
if (decSec) {
  const rows = decSec[1].match(/^\|[^\n]*\n/gm) || [];
  for (const row of rows) {
    if (/^\|\s*-/.test(row) || /^\|\s*ID\s*\|/i.test(row)) continue;
    const cells = row.split("|").slice(1, -1).map((c) => stripMd(c));
    if (cells.length >= 4)
      decisions.push({ id: cells[0], question: cells[1], owner: cells[2], blocks: cells[3] });
  }
}

/* ============================================================
   3b. DATA_MODEL.md — objects, fields, rules, indexes, seeds
   ============================================================ */
const DM_TEXT = fs.readFileSync(path.join(ROOT, "DATA_MODEL.md"), "utf8").replace(/\r/g, "");

function splitRow(line) {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => stripMd(c));
}
function mdTables(text) {
  const lines = text.split("\n");
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    if (!/^\s*\|/.test(lines[i])) continue;
    if (!/^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1] || "")) continue;
    const header = splitRow(lines[i]);
    const rows = [];
    let j = i + 2;
    for (; j < lines.length; j++) {
      if (!/^\s*\|/.test(lines[j])) break;
      rows.push(splitRow(lines[j]));
    }
    out.push({ header, rows });
    i = j - 1;
  }
  return out;
}
function mdSections(text) {
  const lines = text.split("\n");
  const heads = [];
  lines.forEach((l, idx) => {
    const m = l.match(/^#{2,4}\s+(\d+(?:\.\d+)?)\.?\s+(.*)$/);
    if (m) heads.push({ num: m[1], title: stripMd(m[2]), idx });
  });
  const map = {};
  heads.forEach((h, k) => {
    const end = k + 1 < heads.length ? heads[k + 1].idx : lines.length;
    map[h.num] = { title: h.title, raw: lines.slice(h.idx, end).join("\n") };
  });
  return map;
}
const SEC = mdSections(DM_TEXT);
const secTables = (num) => mdTables((SEC[num] || { raw: "" }).raw);

function typeKind(t) {
  const s = (t || "").toLowerCase();
  if (/formula/.test(s)) return "formula";
  if (/auto number/.test(s)) return "autonumber";
  if (/lookup\(/.test(s)) return "lookup";
  if (/multi-select/.test(s)) return "multiselect";
  if (/picklist/.test(s)) return "picklist";
  if (/currency/.test(s)) return "currency";
  if (/percent/.test(s)) return "percent";
  if (/checkbox/.test(s)) return "checkbox";
  if (/date\s*time|datetime/.test(s)) return "datetime";
  if (/date/.test(s)) return "date";
  if (/number|integer|decimal/.test(s)) return "number";
  if (/long text area|textarea/.test(s)) return "textarea";
  if (/url/.test(s)) return "url";
  if (/text/.test(s)) return "text";
  return "other";
}
function colMap(header) {
  const c = {};
  header.forEach((h, i) => {
    const k = (h || "").toLowerCase();
    if (/^field api name$|^field$/.test(k)) c.name = i;
    else if (/^label$/.test(k)) c.label = i;
    else if (/^type$/.test(k)) c.type = i;
    else if (/^required$/.test(k)) c.required = i;
    else if (/^unique$/.test(k)) c.unique = i;
    else if (/^ext\.?\s*id$|^external id$/.test(k)) c.extId = i;
    else if (/^notes?$/.test(k) || /^purpose$/.test(k)) c.notes = i;
  });
  return c;
}
const YES = /✔|\bYes\b|\bY\b/i;
function normField(r, cols) {
  const g = (i) => (i != null && r[i] != null ? stripMd(r[i]) : "");
  const name = g(cols.name);
  const label = cols.label != null ? g(cols.label) : "";
  const type = g(cols.type);
  const notes = (cols.notes != null ? g(cols.notes) : "").replace(/^\*(?=[A-Za-z])/, "");
  const required = cols.required != null && YES.test(g(cols.required));
  const unique = cols.unique != null && YES.test(g(cols.unique));
  const extId = (cols.extId != null && YES.test(g(cols.extId))) || /external id/i.test(notes);
  const rca = /(^|\s)R\s*[—–-]/.test(notes) || /revenue cloud/i.test(notes);
  return { name, label, type, required, unique, extId, notes, rca, kind: typeKind(type) };
}

const objects = {};
function ensureObject(name, kind, extra) {
  if (!objects[name])
    objects[name] = Object.assign(
      { name, kind, label: name, purpose: "", records: "", rca: false, fields: [], seedTables: [] },
      extra || {}
    );
  return objects[name];
}

/* object inventory §1.2 + standard-object extensions §1.3 */
const objMeta = {};
for (const t of secTables("1.2"))
  if (/^Object$/i.test(t.header[0]) || /^Object$/i.test(t.header[0] || ""))
    for (const r of t.rows)
      if (/__c$/.test(r[0])) objMeta[r[0]] = { label: r[1], purpose: r[2], records: r[3] };

const stdExt = {};
for (const t of secTables("1.3"))
  for (const r of t.rows) {
    const raw = r[0] || "";
    if (!raw || /^Object$/i.test(raw)) continue;
    const name = raw.replace(/\s*\(R\)\s*/i, "").trim();
    stdExt[name] = { ext: r[1] || "", rca: /\(R\)/i.test(raw) };
  }

/* custom objects §3–§8 */
const CUSTOM_SEC = {
  Subscription__c: "3.2",
  Engagement__c: "4.2",
  Customer_Request__c: "5.2",
  Eligibility__c: "6.2",
  Integration_Log__c: "7.2",
  Subscription_Wizard_State__c: "8.1",
};
for (const [name, num] of Object.entries(CUSTOM_SEC)) {
  const o = ensureObject(name, "custom", {
    label: (objMeta[name] && objMeta[name].label) || name,
    purpose: (objMeta[name] && objMeta[name].purpose) || "",
    records: (objMeta[name] && objMeta[name].records) || "",
    section: "DATA_MODEL.md §" + num,
  });
  const tables = secTables(num);
  const tbl = tables.find((t) => /^Field API Name$/i.test(t.header[0]) || /^Field$/i.test(t.header[0]));
  if (tbl) {
    const c = colMap(tbl.header);
    o.fields = tbl.rows.map((r) => normField(r, c));
    o.seedTables = tables
      .filter((t) => t !== tbl)
      .map((t) => ({ header: t.header, rows: t.rows }));
  }
}

/* custom metadata types + hierarchy setting §9.1, 9.2, 9.4 */
const META_SEC = [
  ["Engagement_Penalty__mdt", "9.1", "metadata", "Commitment penalty matrix (configuration, not data)"],
  ["External_Api__mdc", "9.2", "metadata", "External API endpoints, auth and cache policy"],
  ["ATS_Feature_Flags__c", "9.4", "setting", "Hierarchy custom setting used as Flow kill-switches"],
];
for (const [name, num, kind, purpose] of META_SEC) {
  const o = ensureObject(name, kind, { label: name, purpose, section: "DATA_MODEL.md §" + num });
  const tables = secTables(num);
  const tbl = tables.find((t) => /^Field$/i.test(t.header[0]));
  if (tbl) {
    const c = colMap(tbl.header);
    o.fields = tbl.rows.map((r) => normField(r, c));
    o.seedTables = tables
      .filter((t) => t !== tbl)
      .map((t) => ({ header: t.header, rows: t.rows }));
  }
}

/* standard-object extensions §10.1–§10.11 */
Object.keys(SEC)
  .filter((k) => /^10\.\d+$/.test(k))
  .sort()
  .forEach((num) => {
    const tables = secTables(num);
    if (!tables.length) return;
    const names = (SEC[num].title || "")
      .replace(/\(R\)/gi, "")
      .split("·")
      .map((s) => stripMd(s).trim())
      .filter(Boolean);
    const t0 = tables[0];
    if (/^Object$/i.test(t0.header[0])) {
      for (const r of t0.rows) {
        const oname = stripMd(r[0]).replace(/\s*\(R\)\s*/i, "").trim();
        if (!oname) continue;
        const o = ensureObject(oname, "standard", {
          label: oname,
          rca: !!(stdExt[oname] && stdExt[oname].rca),
          purpose: (stdExt[oname] && stdExt[oname].ext) || "",
          section: "DATA_MODEL.md §" + num,
        });
        o.fields.push(normField([r[1], r[2], r[3]], { name: 0, type: 1, notes: 2 }));
      }
    } else {
      const oname = names[0];
      if (!oname) return;
      const o = ensureObject(oname, "standard", {
        label: oname,
        rca: !!(stdExt[oname] && stdExt[oname].rca),
        purpose: (stdExt[oname] && stdExt[oname].ext) || "",
        section: "DATA_MODEL.md §" + num,
      });
      const c = colMap(t0.header);
      o.fields = t0.rows.map((r) => normField(r, c));
    }
  });

/* shared configuration §9.5–9.7 */
const valueSets = secTables("9.6")
  .filter((t) => /^Value Set$/i.test(t.header[0]))
  .flatMap((t) => t.rows.map((r) => ({ name: r[0], reusedBy: r[1] })));
const labels = secTables("9.7")
  .filter((t) => /^API Name$/i.test(t.header[0]))
  .flatMap((t) => t.rows.map((r) => ({ api: r[0], en: r[1], fr: r[2] })));
const permissions = secTables("9.5")
  .filter((t) => /^API Name$/i.test(t.header[0]))
  .flatMap((t) => t.rows.map((r) => ({ name: r[0], label: r[1], grants: r[2] })));

/* validation rules §11.2 */
const validations = [];
for (const block of (SEC["11.2"] || { raw: "" }).raw.split(/\n(?=\*\*)/)) {
  const hm = block.match(/^\*\*`?([\w.]+)`?\s*[—–-]\s*([^*\n]+)\*\*/);
  if (!hm) continue;
  const cm = block.match(/```\n([\s\S]*?)```/);
  const qm = block.match(/^>\s*(.+)$/m);
  const note = qm ? stripMd(qm[1]) : "";
  validations.push({
    object: hm[1],
    title: stripMd(hm[2]).replace(/\.$/, ""),
    formula: cm ? cm[1].replace(/^\s+|\s+$/g, "") : "",
    note,
    via: /flow/i.test(note) ? "Flow" : /duplicate rule/i.test(note) ? "Duplicate rule" : "Validation rule",
  });
}

/* FLS matrix §17 + non-negotiables §17.1 */
const fls = { legend: "", columns: [], rows: [], rules: [] };
const lm = (SEC["17"] || { raw: "" }).raw.match(/Legend:([^\n]*)/);
fls.legend = lm ? stripMd(lm[1]) : "";
const ftbl = secTables("17").find((t) => /^Object$/i.test(t.header[0]));
if (ftbl) {
  fls.columns = ftbl.header.slice(1);
  fls.rows = ftbl.rows.map((r) => ({ object: r[0], grants: r.slice(1) }));
}
fls.rules = secTables("17.1")
  .filter((t) => /^#$/.test(t.header[0]) || /^#\s*$/.test(t.header[0] || ""))
  .flatMap((t) => t.rows.map((r) => r[1]));

/* indexes §13.1 / §13.2 */
const indexes = {
  external: secTables("13.1")
    .filter((t) => /^Object$/i.test(t.header[0]))
    .flatMap((t) => t.rows.map((r) => ({ object: stripMd(r[0]).replace(/\s*\(R\)\s*/i, ""), field: r[1], key: r[2] }))),
  compound: secTables("13.2")
    .filter((t) => /^Object$/i.test(t.header[0]))
    .flatMap((t) => t.rows.map((r) => ({ object: stripMd(r[0]).replace(/\s*\(R\)\s*/i, ""), fields: r[1], serves: r[2] }))),
};

/* seed catalogue §15 */
const seeds = Object.keys(SEC)
  .filter((k) => /^15\.\d+$/.test(k))
  .sort()
  .map((num) => {
    const t = secTables(num)[0];
    return t ? { id: num, title: SEC[num].title, header: t.header, rows: t.rows } : null;
  })
  .filter(Boolean);

/* deployment sequence §19 */
const deployOrder = [];
const dblock = (SEC["19"] || { raw: "" }).raw.match(/```\n([\s\S]*?)```/);
if (dblock)
  dblock[1]
    .split("\n")
    .map((l) => stripMd(l.replace(/^\s*\d+\.\s*/, "")).replace(/\s{2,}/g, " "))
    .filter(Boolean)
    .forEach((l) => deployOrder.push(l));

/* ============================================================
   3c. task → artefact mapping + hand-authored build steps
   ============================================================ */
const OBJ = (k) => ({ type: "object", key: k });
const ARTS = {
  "UC-DM-01": [{ type: "objectsIndex" }],
  "UC-DM-02": [OBJ("Subscription__c")],
  "UC-DM-03": [OBJ("Engagement__c")],
  "UC-DM-04": [OBJ("Customer_Request__c")],
  "UC-DM-05": [OBJ("Eligibility__c")],
  "UC-DM-06": [OBJ("Integration_Log__c")],
  "UC-DM-07": [OBJ("Subscription_Wizard_State__c")],
  "UC-DM-08": [OBJ("Engagement_Penalty__mdt"), OBJ("External_Api__mdc")],
  "UC-DM-09": [OBJ("ATS_Feature_Flags__c"), { type: "permissions" }, { type: "valueSets" }, { type: "labels" }],
  "UC-DM-10": Object.keys(stdExt).map(OBJ),
  "UC-DM-11": [{ type: "validations" }],
  "UC-DM-12": [{ type: "fls" }],
  "UC-DM-13": [{ type: "indexes" }],
  "UC-DM-14": [{ type: "seeds" }],
  "UC-CAT-02": [OBJ("Product2")],
  "UC-CAT-04": [OBJ("Pricebook2")],
  "UC-COM-01": [OBJ("Quote"), OBJ("QuoteLineItem")],
  "UC-COM-02": [OBJ("Contract"), OBJ("ContractLineItem")],
  "UC-COM-03": [OBJ("Order"), OBJ("OrderItem"), OBJ("Asset")],
  "UC-LIF-08": [OBJ("Case")],
  "UC-ACQ-04": [OBJ("Lead")],
};

/* which task "owns" (first creates) each object — shown in the Objects view */
const OBJECT_TASK = {
  Subscription__c: "UC-DM-02",
  Engagement__c: "UC-DM-03",
  Customer_Request__c: "UC-DM-04",
  Eligibility__c: "UC-DM-05",
  Integration_Log__c: "UC-DM-06",
  Subscription_Wizard_State__c: "UC-DM-07",
  "Engagement_Penalty__mdt": "UC-DM-08",
  "External_Api__mdc": "UC-DM-08",
  ATS_Feature_Flags__c: "UC-DM-09",
};
Object.keys(stdExt).forEach((n) => (OBJECT_TASK[n] = "UC-DM-10"));
Object.keys(OBJECT_TASK).forEach((k) => {
  if (objects[k]) objects[k].task = OBJECT_TASK[k];
});

const STEPS = {
  "UC-FND-01": [
    "Install the Salesforce CLI (`npm i -g @salesforce/cli`) and verify with `sf version`.",
    "Create the repo folders: `force-app/main/default`, `manifest/`, `scripts/`, `config/`, `pricing-export/`.",
    "Create `sfdx-project.json` with `packageDirectories` = force-app and `sourceApiVersion` matching the target org (e.g. 62.0).",
    "Add `.gitignore` (`.sfdx/`, `.sf/`, `node_modules/`) and `.forceignore` (exclude `pricing-export/` from deploys).",
    "Write `README.md`: branch strategy, and the deployment order copied from DATA_MODEL.md §19.",
    "Commit and push the scaffold; prove it with `sf project deploy preview`.",
  ],
  "UC-FND-02": [
    "Write `config/ats-dev.json` (scratch org definition: edition `developer`, language `fr`).",
    "Run `sf org create scratch -f config/ats-dev.json -a ats-dev -d` then `sf org open -o ats-dev`.",
    "Create / collect the integration, UAT and production orgs; alias them `ats-int`, `ats-uat`, `ats-prod`.",
    "Record each org's URL and credentials in the team password manager — never in Git.",
    "Verify with `sf org list --all` and document every environment in the runbook.",
  ],
  "UC-FND-03": [
    "Raise Revenue Cloud Advanced (RCA) enablement with your Salesforce AE / partner; confirm the SKU on top of Sales Cloud.",
    "Verify the RCA objects exist: `SELECT QualifiedApiName FROM EntityDefinition WHERE QualifiedApiName IN ('ProductClassification','ProductSellingModel','ProductSellingModelOption','SalesTransactionType')`.",
    "Create the `ATS Pricing Admin` permission set (RCA admin objects) and assign it to the pricing owner.",
    "Create the Named Credentials (`BSS_Api`, product-image API) under Setup → Named Credentials; record the endpoint.",
    "Activate the pricing procedure and every decision table — an inactive table silently produces wrong prices (risk R13).",
    "Confirm the `pricing-export/` refresh convention with DevOps (RCA pricing is not fully deployable metadata — risk R2).",
  ],
  "UC-FND-04": [
    "Publish the naming rules: objects `PascalCase__c`, fields `Pascal_Case__c`, autonumbers `PREFIX-{0000}`.",
    "Decide namespace usage (`ats_` applies to namespaced metadata types only — DATA_MODEL.md §0).",
    "Scaffold one folder per layer: `classes/`, `triggers/`, `lwc/`, `flows/`, `objects/`, `permissionsets/`, `customMetadata/`.",
    "Add helper scripts (seed upsert, pre-deploy validation) under `scripts/`.",
    "Record the conventions in `docs/` and link them from the README so every branch follows them.",
  ],
  "UC-FND-05": [
    "Connect the Git repo to DevOps Center and create the pipeline: dev → int → uat → prod.",
    "Add a validate step (`sf project deploy validate`) that runs on every pull request.",
    "Add the mandatory `pricing-export/` refresh gate before the production stage (risk R2).",
    "Fallback: a GitHub Actions workflow that runs the same validate + deploy commands.",
    "Document the release runbook: deploy order §19, approval, and rollback.",
  ],
  "UC-FND-06": [
    "Open the **Decisions** view in this board and review the 14 items (Q1–Q4, BQ1–BQ12).",
    "Book the decision workshop with the owners shown on each card (Finance, Commercial, Network, sponsors).",
    "For each decision, record the outcome, decider, date and rationale in the note box, then tick **Resolved**.",
    "Click **Unblock** on a resolved decision to move its blocked tasks to Not started.",
    "Export the board JSON and attach it to the phase-0 sign-off. Q1 / BQ1 must not slip past phase 1.",
  ],
  "UC-FND-07": [
    "Setup → Translation Workbench → Enable, then add French as a supported language.",
    "Set the org default language and the language for each French user.",
    "Translate the 12 custom labels (DATA_MODEL.md §9.7) using the provided EN / FR values.",
    "Decide the scope for standard picklist values and add their French translations.",
    "Verify a French user sees translated labels across the board, wizard and portal.",
  ],
  "UC-DM-01": [
    "Setup → Object Manager → Create → Custom Object. Create all six with the exact API name and label: `Subscription__c` (Subscription), `Engagement__c` (Engagement), `Customer_Request__c` (Customer Request), `Eligibility__c` (Fiber Eligibility), `Integration_Log__c` (Integration Log), `Subscription_Wizard_State__c` (Subscription Wizard State).",
    "For each object add a description, set the data classification (DATA_MODEL.md §16.2) and leave the deployment status In Development until fields are ready.",
    "Do NOT add fields yet — DM-02…DM-07 add them object by object (deploy order §19: objects first, then fields).",
    "Create a Named tab and a compact layout per object.",
    "Verify the six objects appear in Object Manager and deploy cleanly to the dev org.",
  ],
  "UC-DM-02": [
    "Object Manager → `Subscription__c` → Fields & Relationships → New; add every field in the **Fields to create** list below with the exact API name, type and Required / Unique flags.",
    "Set `Name` to Auto Number with display format `SUB-{0000}`.",
    "Create the global value set `ATS_Subscription_Status` first, then bind `Status__c` to it (do not type the values twice).",
    "Add the two formulas exactly as specified: `Display_Name__c` (§3.4) and `Is_Committed__c` (§3.5) — **Is_Committed__c must stay a formula, never a stored checkbox** (risk R11).",
    "Mark `External_Reference__c` and `MSISDN__c` as External IDs and keep `Account__c` indexed.",
    "Add a description + data classification to every field, deploy, then tick them off in the **Objects** view.",
  ],
  "UC-DM-03": [
    "Add every field from the list below to `Engagement__c` with the exact types.",
    "Set `Name` to Auto Number `ENG-{0000}`.",
    "Add the formulas `Planned_End_Date__c` = `EDATE(Start_Date__c, Duration_Months__c)` and `Months_Remaining__c` (§4.4, with the guarding nested IF).",
    "Point `Penalty_Rule__c` at `Engagement_Penalty__mdt` (create the metadata type in DM-08 first).",
    "Leave the snapshot fields (`Monthly_Amount__c`, `Penalty_Rate__c`) empty in config — Apex writes them once at inception (§12).",
    "Restrict `Duration_Months__c` to 12 / 24 and add descriptions + classification, then deploy.",
  ],
  "UC-DM-04": [
    "Add every field from the list below to `Customer_Request__c`.",
    "Set `Name` to Auto Number `REQ-{0000}`.",
    "Create the restricted picklists `Request_Type__c`, `Status__c`, `Priority__c`, `Cancellation_Reason__c` and bind `Channel__c` to the global value set `ATS_Request_Channel` (§5.3 / §5.4).",
    "Add the formula `Is_Compliant_Request__c` (§5.6).",
    "Make `Case__c` a Flow-enforced conditional requirement so the `Info` request type stays legal (§5.5).",
    "Keep `Calculated_Fee__c` server-computed only — the client value is display-only; the validation rules land in DM-11.",
  ],
  "UC-DM-05": [
    "Add every field from the list below to `Eligibility__c`.",
    "Set `Name` = Text(80) and Required (the locality name, not the lookup key).",
    "Set `Postal_Code__c` = Text(10), **Unique** — this is the lookup key; `Country__c` = Text(2) ISO code.",
    "Set `Technologies__c` as a multi-select picklist: `FTTH / FTTC / DSL / Cable / 5G`.",
    "Populate `Coverage_Polygon__c` only where `Geo_Hash__c` is blank (§6.2); leave `Is_Active__c` defaulted to true.",
    "Seed the 7 postcodes later in DM-14 (§15.6).",
  ],
  "UC-DM-06": [
    "Add every field from the list below to `Integration_Log__c`.",
    "Set `Name` to Auto Number `LOG-{0000}`.",
    "Set `Payload_Doc__c` as Lookup(ContentDocument) — payloads are stored as Files, **never** in a text field (keeps PII out).",
    "Create the restricted picklists `Direction__c`, `System__c`, `Status__c` with the §7.2 values.",
    "Note that `Error_Stack__c` FLS is restricted to Ops + Integration users only (done in DM-12, §7.3).",
    "Record the 13-month hard-delete retention requirement for DM-14 (§14.1).",
  ],
  "UC-DM-07": [
    "Add every field from the list below to `Subscription_Wizard_State__c`.",
    "Mark `Advisor__c`, `Step__c`, `Is_Active__c` and `Last_Activity_On__c` as Required.",
    "Set `Step__c` = Number(1,0) and `State_Json__c` = Long Text Area(32768).",
    "The (R) fields `Selling_Model_Option__c` and `Quote__c` deploy only after RCA is enabled (§19 step 6 caveat).",
    "One active state per advisor is enforced by a trigger (E5/E6), not declaratively — note it for the Apex work.",
    "`Price_Breakdown__c` is server-computed only — never accept it from the client.",
  ],
  "UC-DM-08": [
    "Setup → Custom Metadata Types → New: create `Engagement_Penalty__mdt` with every field in the list below (§9.1) and `External_Api__mdc` (§9.2).",
    "Create the 6 penalty seed rows (§9.1) as custom metadata records — remember **lowest `Priority__c` wins**.",
    "Create the 3 endpoint rows (`Bss_Provisioning`, `Product_Image`, `Weather`); keep `Cache_Ttl_Seconds__c` = 0 for provisioning — never cache a provisioning callout.",
    "Deploy the metadata types **before** the objects that reference them (deploy order §19 step 2).",
    "Do NOT create a general `Product_Rule__mdt` — RCA owns product rules (§9.3).",
  ],
  "UC-DM-09": [
    "Create the Hierarchy custom setting `ATS_Feature_Flags__c` with all 6 fields (§9.4) and set the org-default values.",
    "Create the 4 custom permissions (§9.5) — they are Flow entry conditions, not profiles.",
    "Create the 3 global value sets (§9.6) and bind the dependent picklists on Subscription / Asset / Case.",
    "Create the 12 custom labels (§9.7) with both the EN and FR text.",
    "Deploy value sets and labels first (deploy order §19 step 1).",
  ],
  "UC-DM-10": [
    "For each of the 14 standard objects, add the fields in the lists below (Account, Contact, Lead, Opportunity, Product2, Pricebook2, Quote, QuoteLineItem, Order, OrderItem, Asset, Contract, ContractLineItem, Case).",
    "Mark `Account.Legacy_Customer_Id__c` and `Product2.ATS_Product_Code__c` as unique External IDs — they are the migration and seed keys (§13.1).",
    "The (R) objects (Quote, QuoteLineItem, Order, OrderItem, Asset, Contract, ContractLineItem) deploy only after RCA is enabled — split them into a second increment if needed (§19 step 6 caveat).",
    "Create `Order.Activation_State__c` with its exact restricted picklist — it is the activation idempotency guard.",
    "Reuse the global value sets for `Case.Channel__c` and `Asset.Service_Line_Type__c` rather than re-typing values.",
  ],
  "UC-DM-11": [
    "Implement every entry in the list below as a Validation Rule with the exact formula and error message.",
    "`Customer_Request__c`: cancellation reason, target subscription, 30-day notice, rejection reason.",
    "`Engagement__c`: goodwill justification, duration 12/24, end-after-start.",
    "`Subscription__c`: MSISDN format, termination-after-activation. `Eligibility__c`: fibre requires speeds.",
    "The entries marked **Flow** or **Duplicate rule** are NOT validation rules: `Breach requires an amount` is a Flow condition and `MSISDN uniqueness` is a duplicate rule + trigger (§11.2, §13.2).",
    "Add a description on each rule citing DATA_MODEL.md §11.2 so a reviewer can trace it.",
  ],
  "UC-DM-12": [
    "Create the 8 permission sets (advisor, advisor manager, service agent, portal user, integration user, ops admin, pricing admin, …).",
    "Apply the §17 FLS matrix row by row — the full matrix is in the section below.",
    "Non-negotiables (§17.1): portal user has no `Approved_By__c` / fee write, no permission set grants delete on Subscription / Engagement / Customer_Request, portal never sees `Integration_Log__c`.",
    "CRUD/FLS is off by default on custom objects — every permission set needs an explicit object + field grant.",
    "Verify with the 'View user access' / login-as checks, and record the evidence for UC-HRD-02.",
  ],
  "UC-DM-13": [
    "Confirm every External ID in the list below is marked Unique + External ID (§13.1).",
    "Raise a Salesforce Support case for the 7 compound indexes (§13.2) and record the case number.",
    "Build the duplicate rule on `Subscription__c.MSISDN__c` with the agreed scope (org-wide or per Account — decision Q6).",
    "Prove with the Developer Console Query Plan tool that the 360° subscription query uses the index.",
    "Add a non-selective-query note for the renewal and reconciliation batches.",
  ],
  "UC-DM-14": [
    "Prepare the seed files (CSV/JSON) keyed on `Product2.ATS_Product_Code__c` and `Eligibility__c.Postal_Code__c` — always **upsert**, never insert.",
    "Load the catalogue: 4 mobile plans, 2 fibre plans, 3 devices (§15.1–15.3).",
    "Configure the 4 selling-model options and the 2 bundle adjustments together with E2 (§15.4–15.5).",
    "Load the 7 eligibility postcodes (§15.6).",
    "Re-run the whole seed to prove idempotency — no duplicates on the second pass.",
    "Deploy the schedulers: `IntegrationLogCleanupBatch` (weekly hard delete, 13 months), `WizardStateCleanupBatch` (nightly), renewal outreach and BSS reconciliation (§14.2) — the Apex classes land in E6/E9.",
  ],
  "UC-CAT-01": [
    "Confirm RCA is enabled and the pricing admin access is in place (UC-FND-03).",
    "Setup → Product Classification: build the hierarchy (for example Mobile → Plans / Devices, Fiber, Landline).",
    "Assign each seeded product to its classification — this replaces `Product2.Family`.",
    "Verify the 360° view groups Subscriptions vs Hardware using the classification.",
  ],
  "UC-CAT-02": [
    "Add the Product2 attribute fields listed below (owned by UC-DM-10) to the catalogue object.",
    "Populate `Data_GB__c`, `Speed_Mbps__c`, `Unlimited_Calls__c`, `Unlimited_SMS__c`, `Requires_Commitment__c`, `Recurring__c` and `Is_Active__c` for every seeded product.",
    "Wire attribute-driven behaviour: `Requires_Commitment__c` feeds the RCA product configuration rule in UC-CAT-06.",
    "Ensure `Device_Image_URL__c` is written by the image sync — never resolved live per row.",
  ],
  "UC-CAT-03": [
    "Create the selling models `TELCO_RECURRING` and `TELCO_DEVICE` (RCA).",
    "Add the options to `TELCO_RECURRING`: `NOCOMMIT` (0%), `COMMIT12` (−10%), `COMMIT24` (−20%) (§15.4).",
    "Add `STANDARD` to `TELCO_DEVICE` with **no** commitment option — a device inherits `Root_Engagement__c` from the plan.",
    "Prove a bundled plan + device creates exactly one engagement (no double penalty).",
  ],
  "UC-CAT-04": [
    "Resolve the pricebook topology question (Q3 / BQ pricing) from the **Decisions** view first.",
    "Create the pricebook(s) and set `Is_Active__c` plus the effective dates (Pricebook2 extension fields below).",
    "Add a pricebook entry for every product using the base price from §15.1–15.3, plus a standard pricebook entry.",
    "Verify the pricebook is the one the wizard and quote resolve against.",
  ],
  "UC-CAT-05": [
    "Create the RCA bundle-based adjustment `Bundle_PlanDevice_30`: a recurring mobile plan **and** a device present → −30% on the device line (§15.5).",
    "Create `Bundle_FiberMobile_15`: fibre line + recurring mobile plan → −15% on the mobile line.",
    "Document the sequence in which adjustments apply inside the pricing procedure.",
    "Test: committed 5 GB plan + iPhone 15 Pro must show the −30% on the device line.",
  ],
  "UC-CAT-06": [
    "Create the RCA product configuration rule: a commitment option is required when `Requires_Commitment__c = TRUE`.",
    "Block a commitment-required device from being added without a plan line.",
    "Verify the rule fires in the quote configurator, not only in the wizard UI (server-side enforcement).",
  ],
  "UC-CAT-07": [
    "Create / extend the pricing procedure and its decision tables.",
    "**Activate** every decision table — an inactive table silently returns wrong prices with no error (risk R13).",
    "Add a smoke price test for a committed 5 GB plan and record the expected values (feeds UC-HRD-06).",
    "Version the procedure and note that it is configuration, not fully deployable metadata (risk R2).",
  ],
  "UC-CAT-08": [
    "Generate the class: `sf apex generate class --name CatalogQueryService --output-dir force-app/main/default/classes`.",
    "Implement the server-side catalogue query: products by classification + attributes, pricebook entries and selling-model options (§ARCHITECTURE CatalogQueryService).",
    "Use `WITH SECURITY_ENFORCED` and pagination; never trust a client-supplied price.",
    "Expose read-only data to LWC with `@AuraEnabled(cacheable=true)`.",
    "Write the test class to the coverage target and prove bulk safety (200 records).",
  ],
  "UC-CAT-09": [
    "Export the pricing configuration (procedure, decision tables, bundle adjustments) into `pricing-export/`.",
    "Commit the export to Git but exclude it from deploys via `.forceignore`.",
    "Add the refresh step to the CI/CD pipeline from UC-FND-05.",
    "Make 'pricing export refreshed + reviewed' a required gate before the production stage (risk R2).",
  ],
};

const unguided = tasks.filter((t) => !STEPS[t.id] && !t.mainFlow.length).map((t) => t.id);
if (unguided.length) console.warn("WARN tasks with no steps at all:", unguided);

tasks.forEach((t) => {
  t.artifacts = ARTS[t.id] || [];
  if (STEPS[t.id]) t.guideSteps = STEPS[t.id];
});

/* objects referenced by tasks (reverse index for the Objects view) */
Object.values(objects).forEach((o) => {
  if (!o.task) {
    const owner = Object.keys(ARTS).find((id) =>
      ARTS[id].some((a) => a.type === "object" && a.key === o.name)
    );
    if (owner) o.task = owner;
  }
});

const dmStats = {
  objects: Object.keys(objects).length,
  fields: Object.values(objects).reduce((a, o) => a + o.fields.length, 0),
  validations: validations.length,
  valueSets: valueSets.length,
  labels: labels.length,
  permissions: permissions.length,
  indexes: indexes.external.length + indexes.compound.length,
  seeds: seeds.length,
  deploySteps: deployOrder.length,
};

/* ---------- 4. sanity + emit ---------- */
const dutyIds = new Set(DUTIES.map((d) => d.id));
const taskIds = new Set(tasks.map((t) => t.id));
const missing = [...dutyIds].filter((x) => !taskIds.has(x));
const unassigned = tasks.filter((t) => !t.assignee).map((t) => t.id);
if (missing.length) console.warn("WARN tasks in team.html missing from epics:", missing);
if (unassigned.length) console.warn("WARN tasks without assignee:", unassigned);

const data = {
  generatedAt: new Date().toISOString(),
  team: TEAM,
  epics,
  tasks,
  decisions,
  objects,
  valueSets,
  labels,
  permissions,
  validations,
  fls,
  indexes,
  seeds,
  deployOrder,
  stats: dmStats,
};

fs.writeFileSync(
  OUT,
  "/* GENERATED by _board-gen.js — do not edit by hand. Run: node _board-gen.js */\n" +
    "window.BOARD_DATA = " +
    JSON.stringify(data) +
    ";\n",
  "utf8"
);

console.log(
  `OK  epics=${epics.length} tasks=${tasks.length} decisions=${decisions.length} ` +
    `objects=${dmStats.objects} fields=${dmStats.fields} rules=${dmStats.validations} ` +
    `seeds=${dmStats.seeds} guideSteps=${tasks.filter((t) => t.guideSteps).length} ` +
    `bytes=${fs.statSync(OUT).size}`
);
