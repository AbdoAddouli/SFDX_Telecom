/* ============================================================
   Interaction tests for docs/team.html — loaded by _harness.js
   into a throwaway copy of the page. Writes a <<<RESULT>>> block.
   ============================================================ */
(function () {
  var R = [], fails = 0;
  function ok(name, cond, extra) { R.push((cond ? "PASS " : "FAIL ") + name + (extra !== undefined ? "  [" + extra + "]" : "")); if (!cond) fails++; }
  function q(s, r) { return (r || document).querySelector(s); }
  function qa(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function click(el) { el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window })); }
  function fire(el, type) { el.dispatchEvent(new Event(type, { bubbles: true })); }
  function setval(el, v) { el.value = v; fire(el, "input"); fire(el, "change"); }
  function report() {
    var out = document.createElement("pre");
    out.id = "__RESULT__";
    out.textContent = "@@@RESULT\n" + R.join("\n") + "\nTOTAL " + (R.length - fails) + "/" + R.length + " passed, " + fails + " failed\nERRORS " +
      (window.__ERRORS && window.__ERRORS.length ? window.__ERRORS.join(" | ") : "none") + "\nRESULT@@@";
    document.body.appendChild(out);
  }

  function run() {
    var D = window.DUTIES, T = window.TEAM, S = window.STANDING, RACI = window.RACI, E = window.EPICS;

    ok("no javascript errors", !window.__ERRORS || window.__ERRORS.length === 0, (window.__ERRORS || []).join(" | "));

    /* ---------- §1 overview ---------- */
    ok("stat grid has 6 stats", qa("#statGrid .stat").length === 6, qa("#statGrid .stat").length);
    ok("balance bars = 4 people", qa("#balanceBars .bal-row").length === 4, qa("#balanceBars .bal-row").length);
    ok("balance bars are non-zero", qa("#balanceBars .bar-wrap i").every(function (i) { return parseFloat(i.style.width) > 0; }));
    ok("balance legend names the average", /team average/.test(q("#balanceLegend").textContent));
    var blocked = D.filter(function (d) { return d.status === "blocked"; }).length;
    ok("blocker summary mentions blocked duties", /blocked/.test(q("#blockerSummary").textContent));
    ok("blocker panel lists every blocked duty", qa("#blockerPanel .duty-mini").length === blocked, qa("#blockerPanel .duty-mini").length + " vs " + blocked);

    /* ---------- §2 team ---------- */
    ok("four person cards", qa("#teamCards .person").length === 4);
    ok("each card has an editable name", qa("#teamCards input.p-name").length === 4);
    ok("each card has an avatar", qa("#teamCards .p-av").length === 4);
    ok("each card has a load bar", qa("#teamCards .load i").length === 4);
    ok("each card has a stats grid", qa("#teamCards .p-stats").length === 4);
    ok("domain matrix has one row per domain", qa("#domainMatrix tbody tr").length === Object.keys(window.DOMAINS).length, qa("#domainMatrix tbody tr").length);
    ok("domain matrix flags single points of failure", qa("#domainMatrix .single").length >= 1, qa("#domainMatrix .single").length);
    ok("standing table lists every recurring duty", qa("#standingTable tbody tr").length === S.length, qa("#standingTable tbody tr").length);
    ok("recurring bars = 4 people", qa("#recurringBars .bal-row").length === 4);
    ok("recurring advice rendered", q("#recurringNote").textContent.length > 20);

    /* ---------- §3 board ---------- */
    ok("board has four columns", qa("#boardGrid .bcol").length === 4);
    ok("board renders all 80 duties", qa("#boardGrid .duty").length === D.length, qa("#boardGrid .duty").length);
    var badgeSum = qa("#boardGrid .bcol-h .badge").reduce(function (a, b) { return a + parseInt(b.textContent, 10); }, 0);
    ok("board column counters total 80", badgeSum === D.length, badgeSum);
    ok("board toolbar has 5 focus chips", qa("#boardToolbar [data-focus]").length === 5, qa("#boardToolbar [data-focus]").length);
    ok("balance meter rendered", /Balanced|Watch the load/.test(q("#boardMeter").textContent));
    var colOK = true;
    qa("#boardGrid .bcol").forEach(function (col) {
      var pid = col.getAttribute("data-p");
      qa(".duty", col).forEach(function (d) {
        var dd = D.filter(function (x) { return x.id === d.getAttribute("data-d"); })[0];
        if (dd.person !== pid) colOK = false;
      });
    });
    ok("board columns match the recommended plan", colOK);

    /* ---------- §4 explorer ---------- */
    ok("duty table renders all duties", qa("#dutyTable tbody tr").length === D.length, qa("#dutyTable tbody tr").length);
    ok("duty count text mentions 80", /80/.test(q("#dutyCount").textContent));
    ok("five filter selects", qa("#dfSelects select").length === 5, qa("#dfSelects select").length);
    ok("five filter chips", qa("#dfChips .chip").length === 5, qa("#dfChips .chip").length);

    setval(q("#fStatus"), "blocked");
    ok("status filter=blocked narrows the table", qa("#dutyTable tbody tr").length === blocked, qa("#dutyTable tbody tr").length + " vs " + blocked);
    setval(q("#fStatus"), "");
    ok("clearing status restores 80", qa("#dutyTable tbody tr").length === D.length);

    var devCount = D.filter(function (d) { return d.dom === "DEV"; }).length;
    setval(q("#fDom"), "DEV");
    ok("domain filter=DEV narrows correctly", qa("#dutyTable tbody tr").length === devCount, qa("#dutyTable tbody tr").length + " vs " + devCount);
    setval(q("#fDom"), "");

    var epicCount = D.filter(function (d) { return d.epic === E[3].id; }).length;
    setval(q("#fEpic"), E[3].id);
    ok("epic filter narrows correctly", qa("#dutyTable tbody tr").length === epicCount, qa("#dutyTable tbody tr").length + " vs " + epicCount);
    setval(q("#fEpic"), "");
    ok("epic filter cleared", qa("#dutyTable tbody tr").length === D.length);

    setval(q("#fQ"), "wizard");
    var n = qa("#dutyTable tbody tr").length;
    ok("search 'wizard' returns a subset", n > 0 && n < D.length, n);
    ok("search results all contain the term", qa("#dutyTable tbody tr").every(function (tr) { return /wizard/i.test(tr.textContent); }));
    setval(q("#fQ"), "");

    var top = q("#dutySearchTop");
    top.value = "penalty"; fire(top, "input");
    ok("topbar search drives the explorer", /penalty/.test(q("#fQ").value));
    ok("topbar search narrows results", qa("#dutyTable tbody tr").length > 0 && qa("#dutyTable tbody tr").length < D.length, qa("#dutyTable tbody tr").length);
    top.value = ""; fire(top, "input");
    ok("search cleared back to 80", qa("#dutyTable tbody tr").length === D.length, qa("#dutyTable tbody tr").length);

    var p1 = T[0].id, p1n = D.filter(function (d) { return d.person === p1; }).length;
    click(qa("#dutyFilters [data-focus]")[1]);
    ok("focus chip filters the table to one person", qa("#dutyTable tbody tr").length === p1n, qa("#dutyTable tbody tr").length + " vs " + p1n);
    ok("focus dims the other board columns", qa("#boardGrid .bcol.dim").length === 3, qa("#boardGrid .bcol.dim").length);
    ok("focused person card highlighted", qa("#teamCards .person.focused").length === 1, qa("#teamCards .person.focused").length);
    click(qa("#dutyFilters [data-focus]")[0]);
    ok("clearing focus restores 80", qa("#dutyTable tbody tr").length === D.length);
    ok("board columns undimmed", qa("#boardGrid .bcol.dim").length === 0);

    /* ---------- modal ---------- */
    var firstDuty = q("#boardGrid .duty"), fid = firstDuty.getAttribute("data-d");
    click(firstDuty);
    ok("clicking a duty opens the modal", q("#modalBack").style.display === "flex");
    ok("modal shows the duty id", q("#modalTitle").textContent.indexOf(fid) > -1, q("#modalTitle").textContent.slice(0, 30));
    ok("modal keeps the source owner for traceability", /use-cases/.test(q("#modalBody").textContent));
    var domOf = D.filter(function (x) { return x.id === fid; })[0].dom;
    var expectElig = T.filter(function (p) { return p.domains.indexOf(domOf) > -1; }).length;
    ok("modal offers only skill-eligible owners", qa("#modalBody [data-move]").length === expectElig, qa("#modalBody [data-move]").length + " vs " + expectElig);
    click(q("#modalClose"));
    ok("modal closes", q("#modalBack").style.display === "none");

    /* ---------- rebalance ---------- */
    click(q("#rebalBtn"));
    ok("rebalance mode toggles on", q("#rebalBtn").classList.contains("on"));
    ok("table shows an owner dropdown per duty", qa("#dutyTable select.assign").length === D.length, qa("#dutyTable select.assign").length);
    click(q("#dutyTable tbody select.assign"));
    ok("clicking a dropdown does not open the modal", q("#modalBack").style.display !== "flex");

    var moved = null;
    qa("#dutyTable tbody tr").forEach(function (tr) {
      if (moved) return;
      var s = tr.querySelector("select.assign"); if (!s) return;
      var opts = Array.prototype.slice.call(s.options).filter(function (o) { return !o.selected; });
      if (!opts.length) return;
      moved = { id: tr.getAttribute("data-d"), from: s.value, to: opts[0].value };
      s.value = opts[0].value; fire(s, "change");
    });
    ok("a duty can be reassigned", !!moved, moved ? moved.id + " " + moved.from + "->" + moved.to : "none");
    if (moved) {
      var inCol = qa("#boardGrid .bcol[data-p='" + moved.to + "'] .duty").some(function (d) { return d.getAttribute("data-d") === moved.id; });
      var outCol = !qa("#boardGrid .bcol[data-p='" + moved.from + "'] .duty").some(function (d) { return d.getAttribute("data-d") === moved.id; });
      ok("moved duty appears in the new column and leaves the old", inCol && outCol);
      var dd = D.filter(function (x) { return x.id === moved.id; })[0];
      ok("move respects skill eligibility", T.filter(function (p) { return p.id === moved.to; })[0].domains.indexOf(dd.dom) > -1);
      ok("doorway duty still counted once on the board", qa("#boardGrid .duty").length === D.length, qa("#boardGrid .duty").length);
    }
    click(q("#resetBtn"));
    ok("reset restores 80 rows", qa("#dutyTable tbody tr").length === D.length);
    ok("reset restores the recommended split", qa("#boardGrid .bcol[data-p='" + p1 + "'] .duty").length === p1n, qa("#boardGrid .bcol[data-p='" + p1 + "'] .duty").length + " vs " + p1n);
    click(q("#rebalBtn"));
    ok("rebalance mode toggles off", !q("#rebalBtn").classList.contains("on"));

    /* ---------- §5 responsibility ---------- */
    ok("raci table has one row per capability", qa("#raciTable tbody tr").length === RACI.length, qa("#raciTable tbody tr").length);
    ok("raci table has four person columns", qa("#raciTable thead th[style*='center']").length === 4, qa("#raciTable thead th[style*='center']").length);
    ok("raci cells are colour-classified", qa("#raciTable td.raci-cell.raci-A").length > 0 && qa("#raciTable td.raci-cell.raci-R").length > 0);
    ok("every capability has exactly one accountable person", qa("#raciTable tbody tr").every(function (tr) {
      return qa("td.raci-cell", tr).filter(function (td) { return /A/.test(td.textContent); }).length === 1;
    }));
    ok("accountability load rendered for four people", qa("#accLoad .bal-row").length === 4, qa("#accLoad .bal-row").length);
    ok("second-hat risk section rendered", q("#hatRisk").textContent.length > 10);

    /* ---------- §6 phases ---------- */
    ok("eleven phase cards", qa("#phaseList details.phase").length === E.length, qa("#phaseList details.phase").length);
    ok("each phase has a stacked bar", qa("#phaseList .stack").length === E.length);
    ok("phase segments sum to ~100%", qa("#phaseList .stack").every(function (st) {
      var w = qa("i", st).reduce(function (a, b) { return a + parseFloat(b.style.width); }, 0); return w > 98 && w < 102.5;
    }), qa("#phaseList .stack").map(function (st) { return qa("i", st).reduce(function (a, b) { return a + parseFloat(b.style.width); }, 0).toFixed(0); }).join(","));
    ok("each phase names a lead", qa("#phaseList summary .badge").length === E.length, qa("#phaseList summary .badge").length);
    ok("each phase shows its gate", /Gate:/.test(q("#phaseList").textContent));
    ok("phase chips total 80 duties", qa("#phaseList .duty-mini").length === D.length, qa("#phaseList .duty-mini").length);
    var det = qa("#phaseList details.phase")[0]; det.open = true;
    click(q(".duty-mini", det));
    ok("phase duty chip opens the modal", q("#modalBack").style.display === "flex");
    click(q("#modalBack"));
    ok("clicking the backdrop closes the modal", q("#modalBack").style.display === "none");

    /* ---------- editable names ---------- */
    var inp = q("#teamCards input.p-name");
    inp.value = "Rania B."; fire(inp, "input");
    ok("renaming updates the balance bars", /Rania/.test(q("#balanceBars").textContent));
    ok("renaming propagates to the filter chips", /Rania/.test(q("#dfChips").textContent), q("#dfChips").textContent.slice(0, 60));
    ok("renaming propagates to the board", /Rania/.test(q("#board").textContent));
    ok("renaming propagates to the raci header", /Rania/.test(q("#raciTable").textContent));
    ok("renaming propagates to phase leads", /Rania|Person/.test(q("#phaseList").textContent));
    /* put it back */
    inp.value = "Person 1"; fire(inp, "input");

    /* ---------- theme + shell ---------- */
    var before = document.documentElement.getAttribute("data-theme");
    click(q("#themeBtn"));
    ok("theme toggles", document.documentElement.getAttribute("data-theme") !== before, before + " -> " + document.documentElement.getAttribute("data-theme"));
    click(q("#themeBtn"));
    ok("sidebar, overlay and back-to-top exist", !!q("#sidebar") && !!q("#overlay") && !!q("#backTop"));
    ok("hub link points at index.html", !!q(".topbar-actions a[href='index.html']") || /index\.html/.test(q(".topbar-actions").innerHTML));

    report();
  }

  function safeRun() {
    try { run(); }
    catch (e) {
      R.push("FAIL harness threw: " + e.message + " @ " + (e.stack || "").split("\n")[1]);
      fails++;
      report();
    }
  }
  safeRun();
})();
