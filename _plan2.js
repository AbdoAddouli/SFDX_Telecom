const fs = require("fs");
const path = "C:/Users/addou/OneDrive/Bureau/SalesForce_projects/SFDX-Telecom/docs/index.html";
const h = fs.readFileSync(path, "utf8");
const re = /<script>([\s\S]*?)<\/script>/g;
let m, blocks = [];
while ((m = re.exec(h))) blocks.push(m[1]);
const EPICS = eval(blocks[0] + ";EPICS");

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
const TEAM = [
  { id:"P1", domains:["ARCH","DEV","PRICING","QA"], primary:["ARCH"] },
  { id:"P2", domains:["DEV","DEVOPS","QA"],         primary:["DEV"] },
  { id:"P3", domains:["ADMIN","PRICING","FRONTEND"],primary:["ADMIN"] },
  { id:"P4", domains:["FRONTEND","ADMIN","DEVOPS","QA","OPS"], primary:["FRONTEND"] }
];
const duties = [];
EPICS.forEach(function(e){
  e.ucs.forEach(function(u){
    duties.push({ id:u.id, dom:domain(u.owner), pts:/^\s*Must/.test(u.priority)?5:(/^\s*Should/.test(u.priority)?3:1), epic:e.id });
  });
});
const total = duties.reduce(function(s,d){return s+d.pts;},0);

function run(penalty){
  const load = {P1:0,P2:0,P3:0,P4:0}, assign = {};
  duties.slice().sort(function(a,b){ return b.pts-a.pts || (a.id<b.id?-1:1); }).forEach(function(d){
    const elig = TEAM.filter(function(p){ return p.domains.indexOf(d.dom)>-1; });
    const best = elig.slice().sort(function(a,b){
      const ta = load[a.id] + d.pts*(a.primary.indexOf(d.dom)>-1?0:penalty);
      const tb = load[b.id] + d.pts*(b.primary.indexOf(d.dom)>-1?0:penalty);
      return (ta-tb) || (a.id<b.id?-1:1);
    })[0];
    assign[d.id] = best.id; load[best.id] += d.pts;
  });
  return { load:load, assign:assign };
}

[0, 0.05, 0.12, 0.30].forEach(function(pen){
  const r = run(pen);
  const mean = total/4;
  console.log("penalty", pen, "->",
    ["P1","P2","P3","P4"].map(function(k){ return k+":"+r.load[k]+"("+(r.load[k]-mean>=0?"+":"")+(r.load[k]-mean).toFixed(1)+")"; }).join("  "));
});

const best = run(0.05);
console.log("\n--- domain spread at penalty 0.05 ---");
const doms = Array.from(new Set(duties.map(function(d){return d.dom;}))).sort();
doms.forEach(function(dm){
  const t = {P1:0,P2:0,P3:0,P4:0};
  duties.forEach(function(d){ if(d.dom===dm) t[best.assign[d.id]] += d.pts; });
  const elig = TEAM.filter(function(p){ return p.domains.indexOf(dm)>-1; }).map(function(p){return p.id;});
  console.log("  ", dm.padEnd(9), JSON.stringify(t), "eligible:", elig.join("/"), elig.length===1?"<-- SINGLE POINT":"");
});
console.log("\n--- per person: domains owned (points) ---");
["P1","P2","P3","P4"].forEach(function(k){
  const t = {};
  duties.forEach(function(d){ if(best.assign[d.id]===k) t[d.dom]=(t[d.dom]||0)+d.pts; });
  console.log("  ", k, JSON.stringify(t));
});
console.log("\n--- per person: epics touched ---");
["P1","P2","P3","P4"].forEach(function(k){
  const set = {};
  duties.forEach(function(d){ if(best.assign[d.id]===k) set[d.epic]=(set[d.epic]||0)+1; });
  console.log("  ", k, Object.keys(set).sort().join(","), "(" + Object.keys(set).length + " epics)");
});
