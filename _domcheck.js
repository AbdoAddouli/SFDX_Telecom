const fs = require("fs");
const d = fs.readFileSync("C:/Users/addou/OneDrive/Bureau/SalesForce_projects/SFDX-Telecom/_dom.txt", "utf8");
const keys = ['id="boardToolbar"', 'id="boardMeter"', 'id="board"', 'id="phaseList"', 'id="statGrid"', 'id="dutyTable"', 'id="raciTable"', 'id="teamCards"', "<section", "p-name"];
keys.forEach(function (k) { console.log(k.padEnd(24) + (d.split(k).length - 1)); });
const i = d.indexOf('id="board"');
console.log("\n--- 900 chars before/after the board id ---");
console.log(i > -1 ? d.slice(Math.max(0, i - 900), i + 200) : "board id not found");
console.log("\n--- does the dumped DOM contain the shell sections? ---");
["One plan, four people", "The team of four", "Workload board", "Duty explorer", "Responsibility matrix", "Phases &amp; gates"].forEach(function (k) {
  console.log(k.padEnd(28) + (d.indexOf(k) > -1));
});
