const fs = require("fs");
const h = fs.readFileSync("C:/Users/addou/OneDrive/Bureau/SalesForce_projects/SFDX-Telecom/docs/index.html","utf8");
const re=/<script>([\s\S]*?)<\/script>/g; let m, b=[]; while((m=re.exec(h))) b.push(m[1]);
const EPICS = eval(b[0] + ";EPICS");

function domain(o){
  o=String(o);
  if(/DevOps/.test(o)) return "DEVOPS";
  if(/QA/.test(o)) return "QA";
  if(/Ops Admin/.test(o)) return "OPS";
  if(/Pricing Admin/.test(o)) return "PRICING";
  if(/Solution Architect|Business Analyst|Security Engineer|Finance/.test(o)) return "ARCH";
  if(/Front-end Developer|Experience Cloud/.test(o)) return "FRONTEND";
  if(/Salesforce Admin/.test(o)) return "ADMIN";
  return "DEV";
}
const duties=[];
EPICS.forEach(function(e){ e.ucs.forEach(function(u){
  duties.push({ id:u.id, title:u.title, dom:domain(u.owner), pts:/^\s*Must/.test(u.priority)?5:(/^\s*Should/.test(u.priority)?3:1), epic:e.id, priority:u.priority });
});});
const total=duties.reduce(function(s,d){return s+d.pts;},0);

const TEAM=[
  { id:"P1", domains:["ARCH","DEV","PRICING","QA"], primary:["ARCH"] },
  { id:"P2", domains:["DEV","DEVOPS","QA"],         primary:["DEV"] },
  { id:"P3", domains:["ADMIN","PRICING","FRONTEND","ARCH"], primary:["ADMIN"] },
  { id:"P4", domains:["FRONTEND","ADMIN","DEVOPS","QA","OPS"], primary:["FRONTEND"] }
];
function run(pen){
  const load={P1:0,P2:0,P3:0,P4:0}, assign={};
  duties.slice().sort(function(a,b){ return b.pts-a.pts || (a.id<b.id?-1:1); }).forEach(function(d){
    const elig=TEAM.filter(function(p){return p.domains.indexOf(d.dom)>-1;});
    const best=elig.slice().sort(function(a,b){
      const ta=load[a.id]+d.pts*(a.primary.indexOf(d.dom)>-1?0:pen), tb=load[b.id]+d.pts*(b.primary.indexOf(d.dom)>-1?0:pen);
      return (ta-tb)||(a.id<b.id?-1:1);
    })[0];
    assign[d.id]=best.id; load[best.id]+=d.pts;
  });
  return {load:load, assign:assign};
}
[0,0.05,0.12,0.2,0.3].forEach(function(pen){
  const r=run(pen), mean=total/4;
  console.log("pen",pen,"->",["P1","P2","P3","P4"].map(function(k){return k+":"+r.load[k]+"("+(r.load[k]-mean>=0?"+":"")+(r.load[k]-mean).toFixed(1)+")";}).join("  "));
});
const r=run(0.12), mean=total/4;
console.log("\n=== chosen penalty 0.12 ===");
const TEAMN={P1:"Solution Architect / Tech Lead",P2:"Apex & Core-Transaction Dev",P3:"Catalogue, Pricing & Config Admin",P4:"Experience (LWC) & Portal Dev"};
["P1","P2","P3","P4"].forEach(function(k){
  const mine=duties.filter(function(d){return r.assign[d.id]===k;});
  const doms={}; mine.forEach(function(d){doms[d.dom]=(doms[d.dom]||0)+d.pts;});
  console.log(k, TEAMN[k].padEnd(34), "n="+String(mine.length).padStart(2), "pts="+String(r.load[k]).padStart(3),
    "domains:", JSON.stringify(doms));
});
console.log("\ndomain spread:");
Array.from(new Set(duties.map(function(d){return d.dom;}))).sort().forEach(function(dm){
  const t={P1:0,P2:0,P3:0,P4:0};
  duties.forEach(function(d){ if(d.dom===dm) t[r.assign[d.id]]+=d.pts; });
  const elig=TEAM.filter(function(p){return p.domains.indexOf(dm)>-1;}).map(function(p){return p.id;});
  console.log("  ",dm.padEnd(9),JSON.stringify(t),"elig:",elig.join("/"),elig.length===1?"<-- SINGLE POINT":"");
});
console.log("\nper-phase:");
const phases=[]; EPICS.forEach(function(e){ if(phases.indexOf(e.phase)===-1) phases.push(e.phase); });
phases.forEach(function(ph){
  const t={P1:0,P2:0,P3:0,P4:0};
  duties.forEach(function(d){ const e=EPICS.filter(function(x){return x.id===d.epic;})[0]; if(e.phase===ph) t[r.assign[d.id]]+=d.pts; });
  console.log("  ",ph.padEnd(10),JSON.stringify(t));
});
/* write the resolved plan for inspection */
fs.writeFileSync("_plan-out.json", JSON.stringify({total:total, mean:mean, assign:r.assign, load:r.load}, null, 0));
console.log("\nwrote _plan-out.json");
