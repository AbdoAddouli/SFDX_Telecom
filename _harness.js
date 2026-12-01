/* ============================================================
   Headless harness: load docs/team.html in Edge, run _tests.js,
   print the result block, clean up.
   ============================================================ */
const fs = require("fs");
const cp = require("child_process");
const ROOT = "C:/Users/addou/OneDrive/Bureau/SalesForce_projects/SFDX-Telecom";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const TMP = ROOT + "/docs/_itest.html";

let html = fs.readFileSync(ROOT + "/docs/team.html", "utf8");
const tests = fs.readFileSync(ROOT + "/_tests.js", "utf8");
html = html.replace("<head>", "<head>\n<script>window.__ERRORS=[];window.onerror=function(m,s,l,c){window.__ERRORS.push(m+' @'+(s||'').split('/').pop()+':'+l+':'+c);};</script>");
html = html.replace("</body>", "<script>\n" + tests + "\n</script>\n</body>");
fs.writeFileSync(TMP, html);

const url = "file:///" + TMP.replace(/\\/g, "/");
function runEdge(flag) {
  return cp.execFileSync(EDGE, [flag, "--disable-gpu", "--no-sandbox", "--virtual-time-budget=8000", "--dump-dom", url],
    { maxBuffer: 1024 * 1024 * 64, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
}
let dom = "";
try { dom = runEdge("--headless=new"); } catch (e) { dom = runEdge("--headless"); }
fs.writeFileSync(ROOT + "/_dom.txt", dom);

const m = dom.match(/@@@RESULT\r?\n([\s\S]*?)\r?\nRESULT@@@/);
if (!m) {
  console.log("NO RESULT BLOCK — dom " + dom.length + " chars");
  console.log("has __RESULT__: " + (dom.indexOf('id="__RESULT__"') > -1));
  console.log("tail: " + dom.slice(-400));
} else {
  const lines = m[1].split("\n");
  lines.filter(function (l) { return /^FAIL|^TOTAL|^ERRORS/.test(l); }).forEach(function (l) { console.log(l); });
  console.log("(" + lines.filter(function (l) { return /^PASS/.test(l); }).length + " passing checks)");
}
try { fs.unlinkSync(TMP); } catch (e) { }
