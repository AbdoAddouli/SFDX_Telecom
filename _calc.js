const fs = require("fs");
const path = "C:/Users/addou/OneDrive/Bureau/SalesForce_projects/SFDX-Telecom/docs/index.html";
const h = fs.readFileSync(path, "utf8");
const blocks = [];
const re = /<script>([\s\S]*?)<\/script>/g;
let m;
while ((m = re.exec(h))) blocks.push(m[1]);
const data = blocks[0];
const EPICS = eval(data + ";EPICS");
const PROCESSES = eval(data + ";PROCESSES");
const RACI = eval(data + ";RACI");

/* ---- owner label -> 4-person mapping (primary token before + / , / &) ---- */
function tokenize(o){
  return String(o).split(/[+,/&]/)[0].replace(/\(.*?\)/g, "").trim();
}
const MAP = {
  "Solution Architect": "P1",
  "Business Analyst": "P1",
  "Security Engineer": "P1",
  "Finance": "P1",
  "Salesforce Developer": "P2",
  "Integration Developer": "P2",
  "Salesforce Admin": "P3",
  "A7 Pricing Admin": "P3",
  "Pricing Admin": "P3",
  "Front-end Developer": "P3",
  "Experience Cloud Developer": "P3",
  "DevOps / Release Engineer": "P4",
  "QA Engineer": "P4",
  "Ops Admin": "P4"
};
const unk = new Set();
const per = { P1:{n:0,p:0,blocked:0,epics:{}}, P2:{n:0,p:0,blocked:0,epics:{}}, P3:{n:0,p:0,blocked:0,epics:{}}, P4:{n:0,p:0,blocked:0,epics:{}} };
const pts = { Must:5, Should:3, Could:1 };
const rows = [];
EPICS.forEach(function(e){
  e.ucs.forEach(function(u){
    var t = tokenize(u.owner);
    var p = MAP[t];
    if(!p){ unk.add(t); p = "P1"; }
    var points = pts[u.priority] || 3;
    if(String(u.priority).indexOf("Must") === 0) points = 5;
    per[p].n++; per[p].p += points;
    if(u.status === "blocked") per[p].blocked++;
    per[p].epics[e.id] = (per[p].epics[e.id] || 0) + 1;
    rows.push([u.id, p, u.priority, u.status, e.id, u.owner, points]);
  });
});
console.log("UNKNOWN TOKENS:", Array.from(unk));
console.log("total duties:", rows.length);
Object.keys(per).forEach(function(k){
  console.log(k, "duties:", per[k].n, "points:", per[k].p, "blocked:", per[k].blocked,
    "epics:", Object.keys(per[k].epics).sort().join(","));
});
console.log("total points:", Object.keys(per).reduce(function(s,k){return s+per[k].p;},0));
console.log("\n--- owner tokens seen ---");
var toks = {};
EPICS.forEach(function(e){ e.ucs.forEach(function(u){ var t = tokenize(u.owner); toks[t] = (toks[t]||0)+1; }); });
Object.keys(toks).sort().forEach(function(t){ console.log(("  " + t).padEnd(42), toks[t]); });
console.log("\n--- priority histogram ---");
var pri = {};
EPICS.forEach(function(e){ e.ucs.forEach(function(u){ pri[u.priority]=(pri[u.priority]||0)+1; }); });
console.log(pri);
console.log("\n--- RACI process rows ---", RACI.rows.length);
