/* =========================================================================
   ATS TELECOM — 4-PERSON ALLOCATION · UI
   Renders the allocation from the injected data. No dependencies.
   ========================================================================= */
(function () {
  "use strict";

  /* ---------------------------------------------------------------- utils */
  var $ = function (id) { return document.getElementById(id); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function pv(id) { return "var(--" + String(id).toLowerCase() + ")"; }
  function initials(name) {
    var parts = String(name).trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }
  function slate() { return "var(--surface-2)"; }

  /* -------------------------------------------------------------- lookups */
  var EPIC_BY = {}, DUTY_BY = {}, PERSON_BY = {}, PERSON_ORDER = TEAM.map(function (p) { return p.id; });
  EPICS.forEach(function (e) { EPIC_BY[e.id] = e; });
  DUTIES.forEach(function (d) { DUTY_BY[d.id] = d; });
  TEAM.forEach(function (p) { PERSON_BY[p.id] = p; });
  var PHASES = [];
  EPICS.forEach(function (e) { if (PHASES.indexOf(e.phase) === -1) PHASES.push(e.phase); });

  var STATUS_META = function (s) {
    var v = String(s || "todo").toLowerCase();
    if (v.indexOf("block") > -1) return { c: "blocked", l: "Blocked" };
    if (v.indexOf("done") > -1 || v.indexOf("complete") > -1) return { c: "done", l: "Done" };
    if (v.indexOf("progress") > -1) return { c: "progress", l: "In progress" };
    if (v.indexOf("review") > -1 || v.indexOf("test") > -1) return { c: "review", l: "In review" };
    return { c: "todo", l: "To do" };
  };
  function pname(id) { return PERSON_BY[id] ? PERSON_BY[id].name : id; }
  function ptag(id) { return "<b style='color:" + pv(id) + "'>" + esc(pname(id)) + "</b>"; }
  function pd(s) { return "<span style='color:" + pv(s) + ";font-weight:800'>" + esc(pname(s)) + "</span>"; }
  function dotof(id) { return "<span class='dot' style='background:" + pv(id) + "'></span>"; }
  function elig(d) { return TEAM.filter(function (p) { return p.domains.indexOf(d.dom) > -1; }); }
  function domLabel(k) { return DOMAINS[k] ? DOMAINS[k].label : k; }
  function phaseOf(d) { return EPIC_BY[d.epic].phase; }

  /* ---------------------------------------------------------------- state */
  var LS_NAMES = "ats-team4-names", LS_ASSIGN = "ats-team4-assign", LS_THEME = "ats-theme";
  var state = { focus: null, rebalance: false, f: { phase: "", epic: "", dom: "", status: "", pri: "", q: "" } };
  var assign = {};
  function resetAssign() { DUTIES.forEach(function (d) { assign[d.id] = d.person; }); }
  resetAssign();

  try {
    var savedNames = JSON.parse(localStorage.getItem(LS_NAMES) || "null");
    if (savedNames) TEAM.forEach(function (p) { if (savedNames[p.id]) p.name = savedNames[p.id]; });
  } catch (e) { }
  try {
    var savedAssign = JSON.parse(localStorage.getItem(LS_ASSIGN) || "null");
    if (savedAssign) DUTIES.forEach(function (d) {
      var t = savedAssign[d.id];
      if (t && PERSON_BY[t] && PERSON_BY[t].domains.indexOf(d.dom) > -1) assign[d.id] = t;
    });
  } catch (e) { }

  /* ----------------------------------------------------------- aggregates */
  function stats() {
    var s = {};
    TEAM.forEach(function (p) { s[p.id] = { id: p.id, pts: 0, n: 0, blocked: 0, dom: {}, duties: [] }; });
    DUTIES.forEach(function (d) {
      var t = s[assign[d.id]];
      t.pts += d.pts; t.n++; t.blocked += (d.status === "blocked" ? 1 : 0);
      t.dom[d.dom] = (t.dom[d.dom] || 0) + d.pts;
      t.duties.push(d);
    });
    return s;
  }
  function standingHours() {
    var h = {}; TEAM.forEach(function (p) { h[p.id] = 0; });
    STANDING.forEach(function (s) { h[s.person] = (h[s.person] || 0) + s.hours; });
    return h;
  }
  function spreadOf(s) {
    var v = TEAM.map(function (p) { return s[p.id].pts; });
    return { max: Math.max.apply(null, v), min: Math.min.apply(null, v), spread: Math.max.apply(null, v) - Math.min.apply(null, v) };
  }

  /* -------------------------------------------------------------- toast */
  function toast(msg, ico) {
    var t = document.createElement("div");
    t.className = "toast";
    t.innerHTML = "<span>" + (ico || "✅") + "</span><span>" + esc(msg) + "</span>";
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 2300);
  }

  /* ================================================================ §1 */
  function renderStats() {
    var s = stats(), blocked = 0, blockers = {};
    DUTIES.forEach(function (d) {
      if (d.status === "blocked") { blocked++; var k = d.blocker || "unlabelled"; blockers[k] = (blockers[k] || 0) + 1; }
    });
    var recH = STANDING.reduce(function (a, x) { return a + x.hours; }, 0);
    var cards = [
      ["4", "People — no more", "Every duty below has exactly one owner from these four.", "var(--sf-blue)"],
      [String(DUTIES.length), "Project duties", TOTAL_PTS + " effort points across " + EPICS.length + " epics.", "var(--sf-purple)"],
      ["0", "Unassigned", "Nothing is left to “the team” as a whole.", "var(--sf-green)"],
      [String(blocked), "Blocked duties", Object.keys(blockers).length + " distinct open decisions are holding them.", "var(--sf-red)"],
      [String(STANDING.length), "Recurring duties", recH + " h/week of standing operations on top.", "var(--sf-orange)"],
      [String(PHASES.length), "Phases", "Phase 0 → Phase " + EPICS.length + ", each with an exit gate.", "var(--sf-teal)"]
    ];
    $("statGrid").innerHTML = cards.map(function (c) {
      return "<div class='stat' style='--accent:" + c[3] + "'>" +
        "<div class='sv'>" + esc(c[0]) + "</div><div class='sl'>" + esc(c[1]) + "</div><div class='sn'>" + esc(c[2]) + "</div></div>";
    }).join("");
  }

  function renderBalance() {
    var s = stats(), sp = spreadOf(s);
    var scale = Math.max(sp.max, MEAN * 1.2);
    $("balanceBars").innerHTML = TEAM.map(function (p) {
      var pts = s[p.id].pts, delta = pts - MEAN, hot = pts > MEAN * 1.15;
      var badge = Math.abs(delta) < MEAN * 0.05 ? "<span class='badge b-green'>on target</span>"
        : (delta > 0 ? "<span class='badge b-orange'>+" + delta.toFixed(1) + " vs avg</span>"
          : "<span class='badge b-grey'>" + delta.toFixed(1) + " vs avg</span>");
      return "<div class='bal-row' data-p='" + p.id + "'>" +
        "<div class='bal-top'><span class='dot' style='background:" + pv(p.id) + "'></span><b>" + esc(p.name) + "</b>" +
        "<span class='ref'>" + esc(p.role) + "</span><span style='flex:1'></span>" +
        "<span class='pts'>" + pts + " pts</span>" + badge + "</div>" +
        "<div class='bar-wrap'><i class='" + (hot ? "hot" : "") + "' style='width:" + (pts / scale * 100).toFixed(1) + "%'></i>" +
        "<span class='meanline' style='left:" + (MEAN / scale * 100).toFixed(1) + "%' title='team average " + MEAN.toFixed(1) + "'></span></div></div>";
    }).join("");
    $("balanceLegend").innerHTML =
      "<span><i class='sw' style='background:" + slate() + ";border:1px solid var(--border)'></i> bar = effort points</span>" +
      "<span><i class='sw' style='background:var(--text);opacity:.55'></i> dashed marker = team average (" + MEAN.toFixed(1) + " pts)</span>" +
      "<span>spread <b>" + sp.spread + "</b> pts between heaviest and lightest (" + (sp.spread / MEAN * 100).toFixed(0) + "% of average)</span>";
  }

  function renderBlockers() {
    var byB = {}, duties = [];
    DUTIES.forEach(function (d) { if (d.status === "blocked") duties.push(d); });
    duties.forEach(function (d) { var k = d.blocker || "unlabelled"; (byB[k] = byB[k] || []).push(d); });
    var keys = Object.keys(byB).sort(function (a, b) { return byB[b].length - byB[a].length || (a < b ? -1 : 1); });
    $("blockerSummary").innerHTML = duties.length + " of " + DUTIES.length + " duties are marked <b>blocked</b> in the epic files — " +
      keys.length + " distinct decisions. They are assigned, but cannot start until the decision is recorded.";
    $("blockerPanel").innerHTML = keys.map(function (k) {
      return "<div class='bd-row'><div class='bd-k'><span class='badge b-red'>×" + byB[k].length + "</span> <span class='mono'>" + esc(k) + "</span></div>" +
        "<div class='pill-list'>" + byB[k].map(function (d) {
          return "<button class='chip duty-mini' data-d='" + esc(d.id) + "' title='" + esc(d.title) + "'>" +
            dotof(assign[d.id]) + " " + esc(d.id) + "</button>";
        }).join("") + "</div></div>";
    }).join("");
  }

  /* ================================================================ §2 */
  function renderTeam() {
    var s = stats(), hrs = standingHours(), recH = STANDING.reduce(function (a, x) { return a + x.hours; }, 0);
    var scale = Math.max(s.P1.pts, s.P2.pts, s.P3.pts, s.P4.pts, MEAN * 1.2);
    $("teamCards").innerHTML = TEAM.map(function (p) {
      var t = s[p.id], delta = t.pts - MEAN, hot = t.pts > MEAN * 1.15;
      var domChips = Object.keys(t.dom).sort(function (a, b) { return t.dom[b] - t.dom[a]; }).map(function (k) {
        var prim = p.primary.indexOf(k) > -1;
        return "<span class='skill' title='" + esc(domLabel(k)) + "'>" + (prim ? "★ " : "") + esc(k) + " · " + t.dom[k] + "</span>";
      }).join("");
      var foc = state.focus === p.id;
      return "<div class='person" + (foc ? " focused" : "") + (state.focus && !foc ? " dim" : "") + "' data-p='" + p.id + "' data-focus='" + p.id + "'>" +
        "<div class='p-head'><div class='p-av'>" + esc(initials(p.name)) + "</div>" +
        "<div style='flex:1;min-width:0'><input class='p-name' data-person='" + p.id + "' value='" + esc(p.name) + "' aria-label='Name for " + esc(p.role) + "'>" +
        "<div class='p-role'>" + esc(p.role) + "</div></div>" +
        "<span class='badge " + (hot ? "b-orange" : "b-blue") + "'>" + t.pts + " pts</span></div>" +
        "<div class='p-badges'><span class='badge b-grey'>" + t.n + " duties</span>" +
        (t.blocked ? "<span class='badge b-red'>" + t.blocked + " blocked</span>" : "") +
        "<span class='badge b-grey'>" + hrs[p.id] + " h/wk recurring</span>" +
        "<span class='badge b-grey'>" + Object.keys(t.dom).length + " domains</span></div>" +
        "<div class='small muted' style='margin-top:7px'>" + esc(p.tagline) + "</div>" +
        "<div class='p-skills'>" + p.skills.map(function (k) { return "<span class='skill'>" + esc(k) + "</span>"; }).join("") + "</div>" +
        "<div class='p-stats'>" +
        "<div><b>" + t.n + "</b><span>duties</span></div>" +
        "<div><b>" + t.pts + "</b><span>points</span></div>" +
        "<div><b>" + t.blocked + "</b><span>blocked</span></div>" +
        "<div><b>" + hrs[p.id] + "</b><span>h / week</span></div></div>" +
        "<div class='load'><i class='" + (hot ? "hot" : "") + "' style='width:" + (t.pts / scale * 100).toFixed(1) + "%'></i></div>" +
        "<div class='load-cap'><span>" + t.pts + " / " + MEAN.toFixed(1) + " pts (" + (delta >= 0 ? "+" : "") + delta.toFixed(1) + ")</span>" +
        "<span>" + (state.focus === p.id ? "showing only this person — click to clear" : "click to focus") + "</span></div>" +
        "<div class='p-skills' style='margin-top:9px'>" + domChips + "</div></div>";
    }).join("");
  }

  function renderDomainMatrix() {
    var s = stats();
    var rows = Object.keys(DOMAINS).map(function (k) {
      var pool = DUTIES.filter(function (d) { return d.dom === k; });
      var pts = pool.reduce(function (a, d) { return a + d.pts; }, 0);
      var canDo = TEAM.filter(function (p) { return p.domains.indexOf(k) > -1; });
      var cells = TEAM.map(function (p) {
        var v = s[p.id].dom[k] || 0, prim = p.primary.indexOf(k) > -1;
        var style = v ? " style='color:" + pv(p.id) + ";font-weight:800'" : " style='color:var(--border)'";
        return "<td class='raci-cell'" + style + ">" + (v ? (prim ? "★" : "") + v : "–") + "</td>";
      }).join("");
      var risk = canDo.length === 1
        ? "<span class='single'>single point of failure</span> — " + esc(MITIGATION[k] || "cross-train a second person.")
        : "covered by " + canDo.length + " people";
      return "<tr><td><b>" + esc(DOMAINS[k].label) + "</b><div class='small muted'>" + esc(DOMAINS[k].note) + "</div></td>" +
        "<td>" + pool.length + "</td><td>" + pts + "</td>" + cells +
        "<td>" + canDo.map(function (p) { return "<span class='badge b-grey'>" + esc(p.name) + "</span>"; }).join(" ") + "</td>" +
        "<td class='small'>" + risk + "</td></tr>";
    }).join("");
    $("domainMatrix").innerHTML =
      "<thead><tr><th>Domain</th><th>Duties</th><th>Points</th>" +
      TEAM.map(function (p) { return "<th style='text-align:center'>" + esc(initials(p.name)) + "<div class='small muted' style='font-weight:400'>" + esc(p.name) + "</div></th>"; }).join("") +
      "<th>Eligible</th><th>Key-person risk</th></tr></thead><tbody>" + rows + "</tbody>";
  }
  var MITIGATION = {
    FRONTEND: "pair Person 3 on the Experience Cloud site setup (UC-POR-01) and keep the LWC patterns in the repo.",
    OPS: "rotate reconciliation triage (S-02) to Person 2, who already owns the BSS link, and keep runbooks versioned."
  };

  function renderStanding() {
    var hrs = standingHours(), tot = STANDING.reduce(function (a, x) { return a + x.hours; }, 0);
    var max = Math.max.apply(null, TEAM.map(function (p) { return hrs[p.id]; }));
    $("standingTable").innerHTML =
      "<thead><tr><th>ID</th><th>Recurring duty</th><th>Frequency</th><th>Hrs</th><th>Owner</th></tr></thead><tbody>" +
      STANDING.map(function (x) {
        return "<tr><td class='mono'>" + esc(x.id) + "</td>" +
          "<td><b>" + esc(x.title) + "</b><div class='small muted'>" + esc(x.note) + "</div></td>" +
          "<td><span class='freq'>" + esc(x.freq) + "</span><div class='small muted'>" + esc(x.dom) + "</div></td>" +
          "<td class='hours'>" + x.hours + "</td>" +
          "<td data-p='" + x.person + "'>" + dotof(x.person) + " " + pd(x.person) + "</td></tr>";
      }).join("") + "</tbody>";
    $("recurringBars").innerHTML = TEAM.map(function (p) {
      var over = hrs[p.id] / tot > 0.3;
      return "<div class='bal-row' data-p='" + p.id + "' style='margin-bottom:9px'>" +
        "<div class='bal-top'><span class='dot' style='background:" + pv(p.id) + "'></span><b>" + esc(p.name) + "</b>" +
        "<span style='flex:1'></span><span class='pts'>" + hrs[p.id] + " h/wk</span>" +
        (over ? "<span class='badge b-orange'>" + (hrs[p.id] / tot * 100).toFixed(0) + "% of the recurring load</span>" : "") +
        "</div><div class='bar-wrap'><i class='" + (over ? "hot" : "") + "' style='width:" + (hrs[p.id] / max * 100).toFixed(1) + "%'></i></div></div>";
    }).join("");
    var advice = [];
    TEAM.forEach(function (p) {
      if (hrs[p.id] / tot <= 0.3) return;
      var mine = STANDING.filter(function (x) { return x.person === p.id; });
      var moveable = mine.filter(function (x) {
        return TEAM.some(function (q) { return q.id !== p.id && q.domains.indexOf(x.dom) > -1; });
      });
      if (!moveable.length) return;
      var light = TEAM.filter(function (q) { return q.id !== p.id; }).sort(function (a, b) { return hrs[a.id] - hrs[b.id]; })[0];
      advice.push(p.name + " carries " + hrs[p.id] + " of " + tot + " recurring hours (" + (hrs[p.id] / tot * 100).toFixed(0) + "%). " +
        "Consider handing <b>" + moveable[0].id + " " + esc(moveable[0].title) + "</b> to " + esc(light.name) + " (" + hrs[light.id] + " h/wk).");
    });
    $("recurringNote").innerHTML = advice.length
      ? "<span class='c-ico'>⚠️</span><div><b>Recurring load is not even.</b><br>" + advice.join("<br>") + "</div>"
      : "<span class='c-ico'>✅</span><div>Recurring hours are spread across the team.</div>";
    $("recurringNote").className = advice.length ? "callout co-orange" : "callout co-green";
  }

  /* ================================================================ §3 */
  function renderBoardToolbar() {
    var s = stats(), sp = spreadOf(s);
    var chips = ["<button class='chip" + (state.focus ? "" : " on") + "' data-focus=''>👥 Everyone</button>"];
    TEAM.forEach(function (p) {
      chips.push("<button class='chip" + (state.focus === p.id ? " on" : "") + "' data-focus='" + p.id + "'>" +
        "<span class='dot' style='background:" + pv(p.id) + "'></span> " + esc(p.name) + "</button>");
    });
    $("boardToolbar").innerHTML =
      chips.join(" ") +
      "<span class='sp'></span>" +
      "<button class='chip" + (state.rebalance ? " on" : "") + "' id='rebalBtn'>" + (state.rebalance ? "✋ Rebalancing" : "✋ Rebalance mode") + "</button>" +
      "<button class='chip' id='resetBtn'>↺ Recommended plan</button>";
    var pct = sp.spread / MEAN * 100;
    var over = TEAM.filter(function (p) { return s[p.id].pts > MEAN * 1.15; });
    $("boardMeter").innerHTML = "<div class='meter " + (pct <= 12 && !over.length ? "ok" : "warn") + "'>" +
      "<b>" + (pct <= 12 && !over.length ? "Balanced" : "Watch the load") + "</b> — effort spread is <b>" + sp.spread + " points</b> " +
      "across the four (" + pct.toFixed(0) + "% of the " + MEAN.toFixed(1) + "-point average): " +
      TEAM.map(function (p) { return esc(initials(p.name)) + " " + s[p.id].pts; }).join(" · ") +
      (over.length ? ". <b>" + over.map(function (p) { return esc(p.name); }).join(", ") + "</b> " + (over.length > 1 ? "are" : "is") + " more than 15% above average." : ".") +
      (state.rebalance ? " <br>Rebalance mode is <b>on</b>: use the dropdowns in the board or the Duty explorer to move work. Only people whose skills cover a duty are offered." : "") +
      "</div>";
  }

  function renderBoard() {
    var s = stats();
    $("boardGrid").innerHTML = TEAM.map(function (p) {
      var mine = s[p.id].duties.slice().sort(function (a, b) {
        var ea = EPIC_BY[a.epic].num, eb = EPIC_BY[b.epic].num;
        if (ea !== eb) return ea - eb;
        return a.id < b.id ? -1 : 1;
      });
      var groups = [], last = null;
      mine.forEach(function (d) { if (d.epic !== last) { groups.push({ epic: d.epic, items: [] }); last = d.epic; } groups[groups.length - 1].items.push(d); });
      var body = groups.map(function (g) {
        var e = EPIC_BY[g.epic];
        return "<div class='grp-lbl'>" + esc(e.num) + " · " + esc(e.phase) + " <span style='float:right'>" + g.items.length + "</span></div>" +
          g.items.map(function (d) { return dutyCard(d); }).join("");
      }).join("") || "<div class='small muted'>no duties</div>";
      return "<div class='bcol" + (state.focus && state.focus !== p.id ? " dim" : "") + "' data-p='" + p.id + "'>" +
        "<div class='bcol-h'><span class='dot' style='background:" + pv(p.id) + "'></span><b>" + esc(p.name) + "</b>" +
        "<span class='badge b-grey'>" + s[p.id].n + " · " + s[p.id].pts + " pts</span></div>" +
        "<div class='bcol-body'>" + body + "</div></div>";
    }).join("");
  }
  function dutyCard(d) {
    var st = STATUS_META(d.status), e = EPIC_BY[d.epic];
    var sel = state.rebalance
      ? "<select class='assign' data-d='" + esc(d.id) + "'>" + elig(d).map(function (p) {
        return "<option value='" + p.id + "'" + (assign[d.id] === p.id ? " selected" : "") + ">" + esc(initials(p.name)) + " · " + esc(p.name) + "</option>";
      }).join("") + "</select>" : "";
    return "<div class='duty' data-d='" + esc(d.id) + "' data-p='" + assign[d.id] + "'>" +
      "<div class='duty-top'><span class='dot " + st.c + "'></span><b>" + esc(d.id) + "</b><span class='pts'>" + d.pts + "</span>" +
      "<span style='flex:1'></span>" + sel + "</div>" +
      "<div class='duty-t'>" + esc(d.title) + "</div>" +
      "<div class='duty-m'><span>" + esc(e.num) + " · " + esc(e.phase) + "</span><span>·</span><span>" + esc(d.dom) + "</span>" +
      (d.status === "blocked" ? "<span>·</span><span style='color:var(--sf-red);font-weight:700'>blocked " + esc(d.blocker || "") + "</span>" : "") +
      "</div></div>";
  }

  /* ================================================================ §4 */
  function filterBar() {
    var chips = ["<button class='chip" + (state.focus ? "" : " on") + "' data-focus=''>👥 Everyone</button>"];
    TEAM.forEach(function (p) {
      chips.push("<button class='chip" + (state.focus === p.id ? " on" : "") + "' data-focus='" + p.id + "'>" +
        "<span class='dot' style='background:" + pv(p.id) + "'></span> " + esc(p.name) + " <span class='ref'>" + stats()[p.id].n + "</span></button>");
    });
    return chips.join(" ");
  }
  function initFilters() {
    $("dfChips").innerHTML = filterBar();
    var phaseSel = "<option value=''>All phases</option>" + PHASES.map(function (p) { return "<option value='" + esc(p) + "'>" + esc(p) + "</option>"; }).join("");
    var epicSel = "<option value=''>All epics</option>" + EPICS.map(function (e) { return "<option value='" + esc(e.id) + "'>" + esc(e.id) + " · " + esc(e.title) + "</option>"; }).join("");
    var domSel = "<option value=''>All domains</option>" + Object.keys(DOMAINS).map(function (k) { return "<option value='" + esc(k) + "'>" + esc(k) + " · " + esc(domLabel(k)) + "</option>"; }).join("");
    var stSet = {}; DUTIES.forEach(function (d) { stSet[d.status] = 1; });
    var stSel = "<option value=''>Any status</option>" + Object.keys(stSet).map(function (k) { return "<option value='" + esc(k) + "'>" + esc(k) + "</option>"; }).join("");
    var priSel = "<option value=''>Any priority</option><option value='Must'>Must</option><option value='Should'>Should</option>";
    $("dfSelects").innerHTML =
      "<select class='assign' id='fPhase'>" + phaseSel + "</select>" +
      "<select class='assign' id='fEpic'>" + epicSel + "</select>" +
      "<select class='assign' id='fDom'>" + domSel + "</select>" +
      "<select class='assign' id='fStatus'>" + stSel + "</select>" +
      "<select class='assign' id='fPri'>" + priSel + "</select>" +
      "<input class='assign' id='fQ' type='search' placeholder='Search id, title, epic…' style='min-width:180px' value='" + esc(state.f.q) + "'>" +
      "<button class='chip' id='fClear'>✕ Clear</button>";
    $("fPhase").onchange = function () { state.f.phase = this.value; renderDuties(); };
    $("fEpic").onchange = function () { state.f.epic = this.value; renderDuties(); };
    $("fDom").onchange = function () { state.f.dom = this.value; renderDuties(); };
    $("fStatus").onchange = function () { state.f.status = this.value; renderDuties(); };
    $("fPri").onchange = function () { state.f.pri = this.value; renderDuties(); };
    $("fQ").oninput = function () { state.f.q = this.value; var top = $("dutySearchTop"); if (top) top.value = this.value; renderDuties(); };
    $("fClear").onclick = function () {
      state.f = { phase: "", epic: "", dom: "", status: "", pri: "", q: "" };
      state.focus = null;
      $$("#dfSelects select").forEach(function (s) { s.value = ""; });
      $("fQ").value = ""; $("dutySearchTop").value = "";
      renderAll();
    };
  }
  function matches(d) {
    var f = state.f, foc = state.focus;
    if (foc && assign[d.id] !== foc) return false;
    if (f.phase && phaseOf(d) !== f.phase) return false;
    if (f.epic && d.epic !== f.epic) return false;
    if (f.dom && d.dom !== f.dom) return false;
    if (f.status && d.status !== f.status) return false;
    if (f.pri && d.priority !== f.pri) return false;
    if (f.q) {
      var q = f.q.toLowerCase();
      var hay = (d.id + " " + d.title + " " + d.epic + " " + d.dom + " " + d.owner + " " + pname(assign[d.id]) + " " + (d.goal || "")).toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    return true;
  }
  function renderDuties() {
    var rows = DUTIES.filter(matches).sort(function (a, b) {
      var pa = PERSON_ORDER.indexOf(assign[a.id]), pb = PERSON_ORDER.indexOf(assign[b.id]);
      if (pa !== pb) return pa - pb;
      var ea = EPIC_BY[a.epic].num, eb = EPIC_BY[b.epic].num;
      if (ea !== eb) return ea - eb;
      return a.id < b.id ? -1 : 1;
    });
    var pts = rows.reduce(function (a, d) { return a + d.pts; }, 0);
    var bits = [];
    if (state.focus) bits.push("owner " + pname(state.focus));
    ["phase", "epic", "dom", "status", "pri"].forEach(function (k) { if (state.f[k]) bits.push(k + " " + state.f[k]); });
    if (state.f.q) bits.push("“" + state.f.q + "”");
    $("dutyCount").innerHTML = "Showing <b>" + rows.length + "</b> of " + DUTIES.length + " duties · <b>" + pts + "</b> points" +
      (bits.length ? " · filtered by " + esc(bits.join(", ")) : "") +
      (state.rebalance ? " · <span style='color:var(--sf-orange);font-weight:700'>rebalance mode — change the owner in the last column</span>" : "");
    $("dutyTable").innerHTML =
      "<thead><tr><th>ID</th><th>Duty</th><th>Epic</th><th>Phase</th><th>Domain</th><th>Pri</th><th>Status</th><th>Owner</th><th>Pts</th></tr></thead><tbody>" +
      rows.map(function (d) {
        var st = STATUS_META(d.status), e = EPIC_BY[d.epic];
        var own = state.rebalance
          ? "<select class='assign' data-d='" + esc(d.id) + "'>" + elig(d).map(function (p) {
            return "<option value='" + p.id + "'" + (assign[d.id] === p.id ? " selected" : "") + ">" + esc(p.name) + "</option>";
          }).join("") + "</select>"
          : dotof(assign[d.id]) + " " + pd(assign[d.id]);
        return "<tr data-d='" + esc(d.id) + "'>" +
          "<td class='mono'>" + esc(d.id) + "</td>" +
          "<td><b>" + esc(d.title) + "</b><div class='small muted'>" + esc((d.goal || "").slice(0, 96)) + ((d.goal || "").length > 96 ? "…" : "") + "</div></td>" +
          "<td>" + esc(e.num) + "</td><td class='small'>" + esc(e.phase) + "</td><td class='small'>" + esc(d.dom) + "</td>" +
          "<td><span class='badge " + (d.priority === "Must" ? "b-red" : "b-grey") + "'>" + esc(d.priority) + "</span></td>" +
          "<td><span class='dot " + st.c + "'></span> " + st.l + (d.status === "blocked" && d.blocker ? "<div class='small muted'>" + esc(d.blocker) + "</div>" : "") + "</td>" +
          "<td>" + own + "</td><td class='hours'>" + d.pts + "</td></tr>";
      }).join("") + "</tbody>";
  }

  /* ================================================================ §5 */
  function renderRaci() {
    var s = stats();
    var strong = function (v) {
      if (v.indexOf("A") > -1) return "A";
      if (v.indexOf("R") > -1) return "R";
      if (v.indexOf("C") > -1) return "C";
      if (v.indexOf("I") > -1) return "I";
      return "0";
    };
    var display = function (v) { return v === "RA" ? "R/A" : (v || "–"); };
    $("raciTable").innerHTML =
      "<thead><tr><th>Capability</th><th>Domain</th>" +
      TEAM.map(function (p) { return "<th style='text-align:center'>" + esc(initials(p.name)) + "<div class='small muted' style='font-weight:400'>" + esc(p.name) + "</div></th>"; }).join("") +
      "<th>Points in this domain</th></tr></thead><tbody>" +
      RACI.map(function (r) {
        var pts = r.dom ? DUTIES.filter(function (d) { return d.dom === r.dom; }).reduce(function (a, d) { return a + d.pts; }, 0) : "";
        return "<tr><td><b>" + esc(r.cap) + "</b></td><td class='small muted'>" + (r.dom ? esc(r.dom) : "cross-cutting") + "</td>" +
          r.v.map(function (v) { return "<td class='raci-cell raci-" + strong(v || "") + "'>" + esc(display(v)) + "</td>"; }).join("") +
          "<td class='ref'>" + (pts === "" ? "—" : pts + " pts") + "</td></tr>";
      }).join("") + "</tbody>";
    var acc = TEAM.map(function (p) {
      var i = PERSON_ORDER.indexOf(p.id), a = 0, r = 0;
      RACI.forEach(function (row) { var v = row.v[i] || ""; if (v.indexOf("A") > -1) a++; if (v.indexOf("R") > -1) r++; });
      return { id: p.id, a: a, r: r };
    }).sort(function (x, y) { return y.a - x.a; });
    var maxA = Math.max.apply(null, acc.map(function (x) { return x.a; }));
    $("accLoad").innerHTML = acc.map(function (x) {
      var p = PERSON_BY[x.id];
      return "<div class='bal-row' data-p='" + p.id + "' style='margin-bottom:9px'>" +
        "<div class='bal-top'><b style='color:" + pv(p.id) + "'>" + esc(p.name) + "</b><span class='ref'>" + esc(p.role) + "</span><span style='flex:1'></span>" +
        "<span class='pts'>" + x.a + " accountable · " + x.r + " responsible</span></div>" +
        "<div class='bar-wrap'><i style='width:" + (x.a / maxA * 100).toFixed(1) + "%'></i></div></div>";
    }).join("") +
      "<div class='callout co-blue' style='margin-bottom:0'><span class='c-ico'>🧭</span><div>Accountability is the scarce resource: " + esc(acc[0].name) +
      " signs <b>" + acc[0].a + " of " + RACI.length + "</b> capabilities. That is deliberate for architecture and gates — but it is also the first thing to fail if that person is unavailable, so pair the sign-offs.</div></div>";
    var risks = [];
    RACI.forEach(function (r) {
      if (!r.dom) return;
      r.v.forEach(function (v, i) {
        var id = PERSON_ORDER[i], pts = s[id].dom[r.dom] || 0;
        if (pts > 0 && (!v || v === "I")) {
          risks.push("<li><b style='color:" + pv(id) + "'>" + esc(pname(id)) + "</b> owns <b>" + pts + " points</b> of " + esc(r.dom) +
            " work but is only <i>" + (v ? "informed" : "not involved") + "</i> on <b>" + esc(r.cap) + "</b>.</li>");
        }
      });
    });
    $("hatRisk").innerHTML = risks.length ? "<ul style='margin:0;padding-left:18px;font-size:12.5px'>" + risks.join("") + "</ul>"
      : "<div class='small muted'>No blind spots found.</div>";
  }

  /* ================================================================ §6 */
  function renderPhases() {
    $("phaseList").innerHTML = PHASES.map(function (ph) {
      var epics = EPICS.filter(function (e) { return e.phase === ph; });
      var ds = DUTIES.filter(function (d) { return phaseOf(d) === ph; });
      var per = {}; TEAM.forEach(function (p) { per[p.id] = 0; });
      ds.forEach(function (d) { per[assign[d.id]] += d.pts; });
      var tot = ds.reduce(function (a, d) { return a + d.pts; }, 0) || 1;
      var lead = TEAM.slice().sort(function (a, b) { return per[b.id] - per[a.id] || (a.id < b.id ? -1 : 1); })[0];
      var gates = [];
      epics.forEach(function (e) { if (gates.indexOf(e.gate) === -1) gates.push(e.gate); });
      var stack = TEAM.map(function (p) {
        return per[p.id] ? "<i class='seg-" + p.id.toLowerCase() + "' style='width:" + (per[p.id] / tot * 100).toFixed(1) + "%' title='" + esc(p.name) + " " + per[p.id] + " pts'></i>" : "";
      }).join("");
      return "<details class='card phase' data-p='" + lead.id + "' style='margin-bottom:12px;padding:0'>" +
        "<summary class='ph-h'><span class='ph-num'>" + esc(ph) + "</span>" +
        "<b>" + esc(epics.map(function (e) { return e.title; }).join(" · ")) + "</b>" +
        "<span class='ref'>" + epics.map(function (e) { return e.id; }).join(", ") + " · " + ds.length + " duties · " + tot + " pts</span>" +
        "<span style='flex:1'></span><span class='badge b-blue'>Lead " + esc(initials(lead.name)) + "</span></summary>" +
        "<div class='phase-body'>" +
        "<div class='stack'>" + stack + "</div>" +
        "<div class='legend'>" + TEAM.map(function (p) { return "<span><i class='sw seg-" + p.id.toLowerCase() + "'></i>" + esc(p.name) + " <b>" + per[p.id] + "</b></span>"; }).join("") + "</div>" +
        "<div class='small muted' style='margin-top:10px'><b>Gate:</b> " + esc(gates.join("  ·  ")) + "</div>" +
        "<div class='pill-list' style='margin-top:10px'>" + ds.sort(function (a, b) { return a.id < b.id ? -1 : 1; }).map(function (d) {
          var st = STATUS_META(d.status);
          return "<button class='chip duty-mini' data-d='" + esc(d.id) + "' title='" + esc(d.title) + "'>" +
            "<span class='dot " + st.c + "'></span> " + esc(d.id) + " <span class='ref'>" + esc(initials(pname(assign[d.id]))) + " · " + d.pts + "</span></button>";
        }).join("") + "</div></div></details>";
    }).join("");
  }

  /* ============================================================= modal */
  function moveDuty(id, to) {
    var d = DUTY_BY[id];
    if (!d || assign[id] === to) return;
    if (PERSON_BY[to].domains.indexOf(d.dom) === -1) { toast("That person's skills do not cover " + d.dom, "⛔"); return; }
    var from = assign[id];
    assign[id] = to;
    persistAssign();
    renderAll();
    toast(d.id + " moved from " + pname(from) + " to " + pname(to), "🔀");
  }
  function persistAssign() {
    var o = {};
    var moved = false;
    DUTIES.forEach(function (d) { if (assign[d.id] !== d.person) { o[d.id] = assign[d.id]; moved = true; } });
    try { localStorage.setItem(LS_ASSIGN, JSON.stringify(moved ? o : {})); } catch (e) { }
  }
  function openDuty(id) {
    var d = DUTY_BY[id];
    if (!d) return;
    var e = EPIC_BY[d.epic], st = STATUS_META(d.status);
    $("modalTitle").innerHTML = esc(d.id) + " — " + esc(d.title);
    $("modalSub").innerHTML = esc(e.num) + " · " + esc(e.phase) + " · " + esc(d.dom) + " · " + d.pts + " points · currently " + esc(pname(assign[d.id]));
    var meta = [
      ["Epic", e.num + " — " + e.title],
      ["Phase", e.phase],
      ["Gate", e.gate],
      ["Demand domain", domLabel(d.dom)],
      ["Priority", d.priority],
      ["Status", st.l + (d.blocker ? " (" + d.blocker + ")" : "")],
      ["Effort", d.pts + " points"],
      ["Source owner in use-cases/", d.owner]
    ];
    var canDo = elig(d);
    $("modalBody").innerHTML =
      "<div class='grid g2' style='gap:9px'>" + meta.map(function (m) {
        return "<div style='background:var(--surface-2);border:1px solid var(--border-soft);border-radius:8px;padding:8px 11px'>" +
          "<div class='sl' style='margin:0'>" + esc(m[0]) + "</div><div style='margin-top:3px;font-size:13px'>" + esc(m[1]) + "</div></div>";
      }).join("") + "</div>" +
      "<h4 style='margin:16px 0 4px'>Why this duty exists</h4><p style='margin:0'>" + esc(d.goal) + "</p>" +
      (d.status === "blocked" ? "<div class='callout co-orange'><span class='c-ico'>⛔</span><div><b>Blocked by " + esc(d.blocker || "an open decision") + ".</b> " +
        "It stays assigned, but cannot start until the decision is recorded in the register (see the Overview).</div></div>" : "") +
      "<h4 style='margin:16px 0 4px'>Who can do it</h4>" +
      "<div class='pill-list'>" + canDo.map(function (p) {
        var cur = assign[d.id] === p.id;
        return "<button class='chip" + (cur ? " on" : "") + "' data-move='" + esc(d.id) + "|" + p.id + "'" + (cur ? " disabled" : "") + ">" +
          "<span class='dot' style='background:" + pv(p.id) + "'></span> " + esc(p.name) + (cur ? " · current owner" : "") + "</button>";
      }).join("") + "</div>" +
      "<div class='small muted' style='margin-top:8px'>Only people whose domains cover <b>" + esc(d.dom) + "</b> are offered, so a move can never create impossible work. " +
      "Everyone else is kept informed through the phase board.</div>";
    $("modalBack").style.display = "flex";
  }
  function closeModal() { $("modalBack").style.display = "none"; }

  /* ============================================================ render */
  function syncChips() {
    $$("[data-focus]").forEach(function (b) {
      var f = b.getAttribute("data-focus") || "";
      var on = (f === "" && !state.focus) || (f === state.focus);
      if (b.classList.contains("chip")) b.classList.toggle("on", on);
    });
    if ($("dfChips")) $("dfChips").innerHTML = filterBar();
    var rb = $("rebalBtn"); if (rb) rb.classList.toggle("on", state.rebalance);
  }
  function renderAll() {
    renderStats(); renderBalance(); renderBlockers();
    renderTeam(); renderDomainMatrix(); renderStanding();
    renderBoardToolbar(); renderBoard();
    renderDuties(); renderRaci(); renderPhases(); syncChips();
  }

  /* ============================================================== init */
  function init() {
    /* theme */
    var theme = localStorage.getItem(LS_THEME) || "light";
    var applyTheme = function (t) {
      document.documentElement.setAttribute("data-theme", t);
      try { localStorage.setItem(LS_THEME, t); } catch (e) { }
      $("themeBtn").textContent = t === "dark" ? "☀️" : "🌙";
    };
    applyTheme(theme);
    $("themeBtn").onclick = function () { applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark"); };

    initFilters();
    renderAll();

    /* global click delegation */
    document.addEventListener("click", function (ev) {
      var t = ev.target;
      if (t.closest && t.closest("select")) return;
      var mv = t.closest ? t.closest("[data-move]") : null;
      if (mv) { var pr = mv.getAttribute("data-move").split("|"); moveDuty(pr[0], pr[1]); openDuty(pr[0]); return; }
      var chip = t.closest ? t.closest(".duty-mini") : null;
      if (chip) { openDuty(chip.getAttribute("data-d")); return; }
      var card = t.closest ? t.closest(".duty") : null;
      if (card && card.getAttribute("data-d")) { openDuty(card.getAttribute("data-d")); return; }
      var row = t.closest ? t.closest("tr[data-d]") : null;
      if (row) { openDuty(row.getAttribute("data-d")); return; }
      var fo = t.closest ? t.closest("[data-focus]") : null;
      if (fo && !t.closest(".person")) {
        var f = fo.getAttribute("data-focus");
        state.focus = (!f || state.focus === f) ? null : f;
        renderAll(); return;
      }
      var person = t.closest ? t.closest(".person") : null;
      if (person && !t.closest("input") && !t.closest("select")) {
        var pid = person.getAttribute("data-p");
        state.focus = state.focus === pid ? null : pid;
        renderAll(); return;
      }
      if (t.id === "rebalBtn") {
        state.rebalance = !state.rebalance;
        try { localStorage.setItem("ats-team4-rebal", state.rebalance ? "1" : "0"); } catch (e) { }
        renderAll();
        toast(state.rebalance ? "Rebalance mode on — move duties where they fit" : "Rebalance mode off", "✋");
        return;
      }
      if (t.id === "resetBtn") {
        resetAssign(); persistAssign(); renderAll();
        toast("Back to the recommended allocation", "↺"); return;
      }
      if (t === $("modalBack")) closeModal();
    });

    document.addEventListener("change", function (ev) {
      var t = ev.target;
      if (t.classList && t.classList.contains("assign") && t.getAttribute("data-d")) {
        moveDuty(t.getAttribute("data-d"), t.value);
      }
    });

    /* names */
    document.addEventListener("input", function (ev) {
      var t = ev.target;
      if (t.classList && t.classList.contains("p-name")) {
        var id = t.getAttribute("data-person");
        PERSON_BY[id].name = t.value || id;
        var av = t.closest(".person").querySelector(".p-av");
        if (av) av.textContent = initials(PERSON_BY[id].name);
        var o = {}; TEAM.forEach(function (p) { o[p.id] = p.name; });
        try { localStorage.setItem(LS_NAMES, JSON.stringify(o)); } catch (e) { }
        renderBalance(); renderBoardToolbar(); renderBoard(); renderDomainMatrix(); renderStanding(); renderRaci(); renderPhases(); renderDuties(); syncChips();
      }
    });

    /* modal + keyboard */
    $("modalClose").onclick = closeModal;
    document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") closeModal(); });

    /* top search */
    var top = $("dutySearchTop");
    if (top) {
      top.addEventListener("input", function () {
        state.f.q = this.value;
        if ($("fQ")) $("fQ").value = this.value;
        renderDuties();
        if (this.value.length === 1) { var s = $("duties"); if (s) s.scrollIntoView({ behavior: "smooth", block: "start" }); }
      });
      top.addEventListener("keydown", function (ev) { if (ev.key === "Enter") { var s = $("duties"); if (s) s.scrollIntoView({ behavior: "smooth", block: "start" }); } });
    }

    /* nav, scrollspy, back-to-top */
    var links = $$(".nav-link");
    links.forEach(function (a) {
      a.addEventListener("click", function () {
        $("sidebar").classList.remove("open"); $("overlay").classList.remove("show");
      });
    });
    if ("IntersectionObserver" in window) {
      var obs = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          links.forEach(function (a) { a.classList.toggle("active", a.getAttribute("href") === "#" + en.target.id); });
        });
      }, { rootMargin: "-20% 0px -70% 0px" });
      $$("main section.section").forEach(function (s) { obs.observe(s); });
    }
    $("hamburger").onclick = function () { $("sidebar").classList.toggle("open"); $("overlay").classList.toggle("show"); };
    $("overlay").onclick = function () { $("sidebar").classList.remove("open"); $("overlay").classList.remove("show"); };
    window.addEventListener("scroll", function () {
      $("backTop").classList.toggle("show", window.scrollY > 400);
    });
    $("backTop").onclick = function () { window.scrollTo({ top: 0, behavior: "smooth" }); };

    /* nav duty counter */
    var nb = $("navDutyCount"); if (nb) nb.textContent = String(DUTIES.length);
  }

  /* the script sits at the end of <body>: every container already exists */
  init();
})();
