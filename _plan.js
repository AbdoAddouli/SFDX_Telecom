const fs = require("fs");
const path = "C:/Users/addou/OneDrive/Bureau/SalesForce_projects/SFDX-Telecom/docs/index.html";
const h = fs.readFileSync(path, "utf8");
const re = /<script>([\s\S]*?)<\/script>/g;
let m, blocks = [];
while ((m = re.exec(h))) blocks.push(m[1]);
const EPICS = eval(blocks[0] + ";EPICS");

/* ============================================================
   DEMAND DOMAIN — derived from the original "owner" label
   ============================================================ */
function domain(owner){
  const o = String(owner);
  if(/DevOps/.test(o)) return "DEVOPS";
  if(/QA/.test(o)) return "QA";
  if(/Ops Admin/.test(o)) return "OPS";
  if(/Pricing Admin/.test(o)) return "PRICING";
  if(/Solution Architect|Business Analyst|Security Engineer|Finance/.test(o)) return "ARCH";
  if(/Front-end Developer|Experience Cloud/.test(o)) return "FRONTEND";
  if(/Salesforce Admin/.test(o)) return "ADMIN";
  return "DEV";
}

/* ============================================================
   THE TEAM OF FOUR — roles, and which domains each can cover
   ============================================================ */
const TEAM = [
  { id:"P1", role:"Solution Architect / Tech Lead",
    domains:["ARCH","DEV","PRICING","QA"],
    primary:["ARCH","PRICING"],
    skills:["Architecture & decisions","Data model & ERD","Security / FLS / IDOR","Pricing policy","Release gates"] },
  { id:"P2", role:"Apex & Core-Transaction Developer",
    domains:["DEV","DEVOPS","QA"],
    primary:["DEV","DEVOPS"],
    skills:["Apex services & triggers","Activation atomicity","Penalty engine","Integrations & platform events","CI/CD pipeline"] },
  { id:"P3", role:"Catalogue, Pricing & Config Admin",
    domains:["PRICING","ADMIN","FRONTEND"],
    primary:["ADMIN"],
    skills:["RCA catalogue & pricing","Pricebooks & decision tables","Custom metadata & FLS","Permission sets","Validation rules"] },
  { id:"P4", role:"Experience (LWC) & Portal Developer",
    domains:["FRONTEND","ADMIN","DEVOPS","QA","OPS"],
    primary:["FRONTEND","QA","OPS"],
    skills:["LWC advisor console","subscriptionWizard","Experience Cloud portal","Flows (screen/record)","QA suite & runbooks"] }
];

/* ============================================================
   GREEDY BALANCED ALLOCATION
   - Must duties first, biggest effort first
   - pick the eligible person with lowest load
   - prefer the domain's primary owner unless it costs > 12% imbalance
   ============================================================ */
const pts = function(u){ return /^\s*Must/.test(u.priority) ? 5 : (/^\s*Should/.test(u.priority) ? 3 : 1); };
const duties = [];
EPICS.forEach(function(e){
  e.ucs.forEach(function(u){
    duties.push({ id:u.id, title:u.title, priority:u.priority, status:u.status, blocker:u.blocker||"",
      goal:u.goal, epic:e.id, epicNum:e.num, epicTitle:e.title, phase:e.phase, gate:e.gate,
      srcOwner:u.owner, dom:domain(u.owner), pts:pts(u) });
  });
});

const load = { P1:0, P2:0, P3:0, P4:0 };
const eligible = function(d){ return TEAM.filter(function(p){ return p.domains.indexOf(d.dom) > -1; }); };
const isPrimary = function(p, d){ return p.primary.indexOf(d.dom) > -1; };

const ordered = duties.slice().sort(function(a,b){
  if(a.pts !== b.pts) return b.pts - a.pts;
  return a.id < b.id ? -1 : 1;
});
const total = duties.reduce(function(s,d){ return s + d.pts; }, 0);
const mean = total / 4;

ordered.forEach(function(d){
  const elig = eligible(d);
  const best = elig.slice().sort(function(a,b){
    const ta = load[a.id] + d.pts * (isPrimary(a, d) ? 0 : 0.12);
    const tb = load[b.id] + d.pts * (isPrimary(b, d) ? 0 : 0.12);
    if(ta !== tb) return ta - tb;
    return a.id < b.id ? -1 : 1;
  })[0];
  d.person = best.id;
  load[best.id] += d.pts;
});

console.log("total points", total, "mean", mean.toFixed(1));
TEAM.forEach(function(p){
  const mine = duties.filter(function(d){ return d.person === p.id; });
  console.log(p.id, p.role.padEnd(38), "duties:", String(mine.length).padStart(2),
    "points:", String(load[p.id]).padStart(3),
    "delta:", (load[p.id]-mean>=0?"+":"") + (load[p.id]-mean).toFixed(1),
    "blocked:", mine.filter(function(d){return d.status==="blocked";}).length,
    "epics:", Array.from(new Set(mine.map(function(d){return d.epic;}))).sort().join(","));
});

/* per-phase spread */
const phases = [];
EPICS.forEach(function(e){ if(phases.indexOf(e.phase) === -1) phases.push(e.phase); });
console.log("\nper phase (P1/P2/P3/P4 points):");
phases.forEach(function(ph){
  const t = { P1:0, P2:0, P3:0, P4:0 };
  duties.forEach(function(d){ if(d.phase === ph) t[d.person] += d.pts; });
  console.log("  ", ph.padEnd(10), JSON.stringify(t));
});

/* domain coverage check */
const doms = Array.from(new Set(duties.map(function(d){ return d.dom; })));
console.log("\ndomain coverage:");
doms.forEach(function(dm){
  const owners = TEAM.filter(function(p){ return p.domains.indexOf(dm) > -1; }).map(function(p){ return p.id; });
  const pool = duties.filter(function(d){ return d.dom === dm; });
  console.log("  ", dm.padEnd(9), "duties:", String(pool.length).padStart(2),
    "points:", String(pool.reduce(function(s,d){return s+d.pts;},0)).padStart(3),
    "eligible:", owners.join("/"), owners.length === 1 ? "  <-- SINGLE POINT" : "");
});
