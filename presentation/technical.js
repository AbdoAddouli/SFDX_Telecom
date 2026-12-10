/* ATS Telecom presentation — technical blueprint. No external dependencies. */
(function () {
  'use strict';

  const data = window.ATS_TECH;
  if (!data) return;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const byName = new Map(data.classes.map((item) => [item.name, item]));
  const flowByName = new Map(data.flows.map((item) => [item.name, item]));
  const lwcByName = new Map(data.lwcs.map((item) => [item.name, item]));

  const state = {
    tab: 'atlas',
    selectedClass: 'LifecycleRequestService',
    query: '',
    domain: 'all',
    role: 'all',
    productionOnly: false,
    selectedFlow: 'Portal_Request_Intake',
    selectedLwc: 'portalRequestForm',
    selectedPath: data.paths[0] ? data.paths[0].id : '',
    pathRunId: 0
  };

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function roleClass(role) {
    return `tech-role-${escapeHtml(role)}`;
  }

  function unique(values) {
    return [...new Set(values.filter(Boolean))];
  }

  function classChips(names, emptyText, limit) {
    if (!names.length) return `<span class="tech-empty">${escapeHtml(emptyText)}</span>`;
    const visible = typeof limit === 'number' ? names.slice(0, limit) : names;
    const rest = typeof limit === 'number' ? names.slice(limit).length : 0;
    return visible.map((name) => {
      const item = byName.get(name);
      return `<button class="tech-link ${item ? roleClass(item.role) : ''}" type="button" data-jump-class="${escapeHtml(name)}">${escapeHtml(name)}</button>`;
    }).join('') + (rest ? `<span class="tech-more">+${rest} more</span>` : '');
  }

  function flowChips(names, emptyText) {
    if (!names.length) return `<span class="tech-empty">${escapeHtml(emptyText)}</span>`;
    return names.map((name) => `<button class="tech-link tech-link-flow" type="button" data-jump-flow="${escapeHtml(name)}">${escapeHtml(name)}</button>`).join('');
  }

  function lwcChips(names, emptyText) {
    if (!names.length) return `<span class="tech-empty">${escapeHtml(emptyText)}</span>`;
    return names.map((name) => `<button class="tech-link tech-link-lwc" type="button" data-jump-lwc="${escapeHtml(name)}">${escapeHtml(name)}</button>`).join('');
  }

  /* ---------- Stats ---------- */
  function renderStats() {
    const target = $('#techStats');
    if (!target) return;
    const stats = data.stats;
    const cards = [
      { value: stats.classes, label: 'Apex classes', hint: `${stats.productionClasses} production · ${stats.testClasses} test` },
      { value: stats.flows, label: 'Flows', hint: 'Screen, autolaunched and validation' },
      { value: stats.lwcs, label: 'LWCs', hint: 'Portal, wizard and shared feedback' },
      { value: stats.triggers, label: 'Apex triggers', hint: 'Domain, CDC and platform events' },
      { value: stats.invocableClasses, label: 'Invocable actions', hint: 'Callable from Flow' },
      { value: stats.runtimeEdges, label: 'Runtime edges', hint: 'Direct production references' }
    ];
    target.innerHTML = cards.map((card) => `
      <div class="tech-stat">
        <strong>${card.value}</strong>
        <span>${escapeHtml(card.label)}</span>
        <small>${escapeHtml(card.hint)}</small>
      </div>`).join('');
  }

  /* ---------- Tabs ---------- */
  function setTab(tab) {
    state.tab = tab;
    $$('#techTabs .chip').forEach((chip) => chip.classList.toggle('on', chip.dataset.techTab === tab));
    const panels = {
      atlas: $('#techAtlas'),
      flows: $('#techFlows'),
      lwcs: $('#techLwcs'),
      paths: $('#techPaths')
    };
    Object.entries(panels).forEach(([name, panel]) => {
      if (panel) panel.hidden = name !== tab;
    });
  }

  /* ---------- Atlas ---------- */
  function renderAtlasFilters() {
    const domainSelect = $('#techDomain');
    const roleSelect = $('#techRole');
    if (!domainSelect || !roleSelect) return;

    const domains = unique(data.classes.map((item) => item.domain)).sort();
    const roles = unique(data.classes.map((item) => item.roleLabel)).sort();
    domainSelect.innerHTML = '<option value="all">All domains</option>' + domains.map((domain) => {
      const count = data.classes.filter((item) => item.domain === domain).length;
      return `<option value="${escapeHtml(domain)}">${escapeHtml(domain)} (${count})</option>`;
    }).join('');
    roleSelect.innerHTML = '<option value="all">All roles</option>' + data.classes.reduce((acc, item) => {
      if (!acc.some((entry) => entry.label === item.roleLabel)) acc.push({ label: item.roleLabel, role: item.role });
      return acc;
    }, []).sort((a, b) => a.label.localeCompare(b.label)).map((entry) => {
      const count = data.classes.filter((item) => item.roleLabel === entry.label).length;
      return `<option value="${escapeHtml(entry.role)}">${escapeHtml(entry.label)} (${count})</option>`;
    }).join('');
  }

  function filteredClasses() {
    const query = state.query.trim().toLowerCase();
    return data.classes.filter((item) => {
      if (state.productionOnly && !item.production) return false;
      if (state.domain !== 'all' && item.domain !== state.domain) return false;
      if (state.role !== 'all' && item.role !== state.role) return false;
      if (!query) return true;
      const haystack = [
        item.name, item.summary, item.domain, item.roleLabel,
        ...(item.dependsOn || []), ...(item.usedBy || []), ...(item.entryPoints || [])
      ].join(' ').toLowerCase();
      return haystack.includes(query);
    });
  }

  function renderClassList() {
    const target = $('#techClassList');
    if (!target) return;
    const items = filteredClasses().sort((a, b) => {
      const byDomain = a.domain.localeCompare(b.domain);
      return byDomain || a.name.localeCompare(b.name);
    });
    const count = $('#techCount');
    if (count) count.textContent = `${items.length} of ${data.classes.length} classes`;

    if (!items.length) {
      target.innerHTML = '<div class="tech-empty-state">No classes match this filter. Try a different domain, role or search term.</div>';
      return;
    }

    let lastDomain = '';
    const html = [];
    for (const item of items) {
      if (item.domain !== lastDomain) {
        lastDomain = item.domain;
        html.push(`<div class="tech-domain-heading">${escapeHtml(item.domain)}</div>`);
      }
      const isActive = item.name === state.selectedClass;
      html.push(`
        <button class="tech-class-row ${isActive ? 'active' : ''} ${item.production ? '' : 'test'}" type="button" data-class="${escapeHtml(item.name)}">
          <span class="tech-class-name">${escapeHtml(item.name)}</span>
          <span class="tech-class-meta">
            <span class="tech-role ${roleClass(item.role)}">${escapeHtml(item.roleLabel)}</span>
            <span class="tech-edge-count" title="Direct calls / direct callers">${item.dependsOn.length} → · ${item.usedBy.length} ←</span>
          </span>
        </button>`);
    }
    target.innerHTML = html.join('');
  }

  function impactRadius(name) {
    const seen = new Set([name]);
    const queue = [name];
    while (queue.length) {
      const current = queue.shift();
      const item = byName.get(current);
      for (const caller of item ? item.usedBy : []) {
        if (!seen.has(caller)) {
          seen.add(caller);
          queue.push(caller);
        }
      }
    }
    return Math.max(0, seen.size - 1);
  }

  function selectClass(name, reveal) {
    const item = byName.get(name);
    if (!item) return;
    if (reveal) {
      state.query = '';
      state.domain = 'all';
      state.role = 'all';
      state.productionOnly = false;
      const search = $('#techSearch');
      const domain = $('#techDomain');
      const role = $('#techRole');
      const prod = $('#techProdOnly');
      if (search) search.value = '';
      if (domain) domain.value = 'all';
      if (role) role.value = 'all';
      if (prod) prod.checked = false;
    }
    state.selectedClass = name;
    renderClassList();
    renderClassDetail();
    if (reveal) {
      setTab('atlas');
      const row = $(`#techClassList [data-class="${name}"]`);
      if (row) row.scrollIntoView({ block: 'nearest' });
    }
  }

  function renderClassDetail() {
    const target = $('#techClassDetail');
    if (!target) return;
    const item = byName.get(state.selectedClass);
    if (!item) {
      target.innerHTML = '<div class="tech-empty-state">Select a class to inspect its connections.</div>';
      return;
    }
    const cover = item.production
      ? (item.testedBy.length ? classChips(item.testedBy, 'No direct test reference.', 12) : '<span class="tech-empty">No direct test reference.</span>')
      : (item.covers ? classChips([item.covers], 'No obvious target.', 1) : '<span class="tech-empty">No obvious target.</span>');
    const entry = item.entryPoints.length
      ? item.entryPoints.map((entryPoint) => `<span class="tech-entry">${escapeHtml(entryPoint)}</span>`).join('')
      : '<span class="tech-empty">Internal collaborator · no direct Flow/LWC entry.</span>';

    target.innerHTML = `
      <div class="tech-detail-top">
        <span class="tech-role ${roleClass(item.role)}">${escapeHtml(item.roleLabel)}</span>
        <span class="tech-domain-label">${escapeHtml(item.domain)}</span>
      </div>
      <h3>${escapeHtml(item.name)}</h3>
      <p>${escapeHtml(item.summary)}</p>
      <div class="tech-impact">
        <div><b>${item.dependsOn.length}</b><span>direct calls</span></div>
        <div><b>${item.usedBy.length}</b><span>direct callers</span></div>
        <div><b>${item.production ? impactRadius(item.name) : '—'}</b><span>impact radius</span></div>
      </div>
      <div class="tech-detail-section">
        <h4>Entry points</h4>
        <div class="tech-entry-row">${entry}</div>
      </div>
      <div class="tech-detail-section">
        <h4>Calls →</h4>
        <div class="tech-chip-list">${classChips(item.dependsOn, 'No production calls.', 18)}</div>
      </div>
      <div class="tech-detail-section">
        <h4>Called by ←</h4>
        <div class="tech-chip-list">${classChips(item.usedBy, 'No direct production caller.', 18)}</div>
      </div>
      <div class="tech-detail-section">
        <h4>${item.production ? 'Covered by' : 'Covers'}</h4>
        <div class="tech-chip-list">${cover}</div>
      </div>`;
  }

  function renderHubs() {
    const target = $('#techHubs');
    if (!target) return;
    const hubs = data.classes
      .filter((item) => item.production)
      .sort((a, b) => b.usedBy.length - a.usedBy.length)
      .slice(0, 7);
    target.innerHTML = '<span class="tech-hubs-label">Most connected</span>' + hubs.map((item) => `
      <button class="tech-hub" type="button" data-jump-class="${escapeHtml(item.name)}">
        <b>${escapeHtml(item.name)}</b><small>${item.usedBy.length} callers</small>
      </button>`).join('');
  }

  function wireAtlas() {
    const search = $('#techSearch');
    const domain = $('#techDomain');
    const role = $('#techRole');
    const prod = $('#techProdOnly');
    if (search) search.addEventListener('input', () => { state.query = search.value; renderClassList(); });
    if (domain) domain.addEventListener('change', () => { state.domain = domain.value; renderClassList(); });
    if (role) role.addEventListener('change', () => { state.role = role.value; renderClassList(); });
    if (prod) prod.addEventListener('change', () => { state.productionOnly = prod.checked; renderClassList(); });

    const list = $('#techClassList');
    if (list) list.addEventListener('click', (event) => {
      const row = event.target.closest('[data-class]');
      if (row) selectClass(row.dataset.class);
    });
    const detail = $('#techClassDetail');
    if (detail) detail.addEventListener('click', (event) => {
      const jump = event.target.closest('[data-jump-class]');
      if (jump) selectClass(jump.dataset.jumpClass, true);
    });
    const hubs = $('#techHubs');
    if (hubs) hubs.addEventListener('click', (event) => {
      const jump = event.target.closest('[data-jump-class]');
      if (jump) selectClass(jump.dataset.jumpClass, true);
    });
  }

  /* ---------- Flows ---------- */
  function renderFlowList() {
    const target = $('#techFlowList');
    if (!target) return;
    target.innerHTML = data.flows.map((flow) => {
      const active = flow.name === state.selectedFlow;
      const apexCount = flow.apex.length;
      const componentCount = flow.components.length;
      return `
        <button class="tech-flow-card ${active ? 'active' : ''}" type="button" data-flow="${escapeHtml(flow.name)}">
          <span class="tech-flow-type">${escapeHtml(flow.processType)}</span>
          <strong>${escapeHtml(flow.label)}</strong>
          <small>${escapeHtml(flow.name)}</small>
          <span class="tech-flow-meta">${apexCount ? `${apexCount} Apex` : 'No Apex'} · ${componentCount ? `${componentCount} LWC` : 'No LWC'} · ${flow.objects.length} objects</span>
        </button>`;
    }).join('');
  }

  function selectFlow(name) {
    if (!flowByName.has(name)) return;
    state.selectedFlow = name;
    renderFlowList();
    renderFlowDetail();
  }

  function renderFlowDetail() {
    const target = $('#techFlowDetail');
    if (!target) return;
    const flow = flowByName.get(state.selectedFlow);
    if (!flow) return;
    const actions = flow.actions.length
      ? flow.actions.map((action) => `
          <div class="tech-flow-action">
            <span class="tech-flow-action-label">${escapeHtml(action.label || action.name)}</span>
            <span class="tech-flow-action-type">${escapeHtml(action.actionType)}</span>
            ${action.actionType === 'apex' ? `<button class="tech-link tech-link-apex" type="button" data-jump-class="${escapeHtml(action.actionName)}">${escapeHtml(action.actionName)}</button>` : escapeHtml(action.actionName)}
          </div>`).join('')
      : '<span class="tech-empty">No Apex action calls.</span>';
    target.innerHTML = `
      <div class="tech-detail-top">
        <span class="tech-flow-type">${escapeHtml(flow.processType)}</span>
        <span class="tech-domain-label">${escapeHtml(flow.name)}</span>
      </div>
      <h3>${escapeHtml(flow.label)}</h3>
      <p>${escapeHtml(flow.description)}</p>
      <div class="tech-detail-section">
        <h4>Apex actions</h4>
        <div class="tech-flow-actions">${actions}</div>
      </div>
      <div class="tech-detail-section">
        <h4>Renders</h4>
        <div class="tech-chip-list">${lwcChips(flow.components.map((name) => name.replace(/^c:/, '')), 'No custom LWC screen.')}</div>
      </div>
      <div class="tech-detail-section">
        <h4>Subflows</h4>
        <div class="tech-chip-list">${flow.subflows.length ? flow.subflows.map((name) => `<span class="tech-chip-static">${escapeHtml(name)}</span>`).join('') : '<span class="tech-empty">None.</span>'}</div>
      </div>
      <div class="tech-detail-section">
        <h4>Objects in the Flow</h4>
        <div class="tech-chip-list">${flow.objects.length ? flow.objects.map((name) => `<span class="tech-chip-static">${escapeHtml(name)}</span>`).join('') : '<span class="tech-empty">No direct object node.</span>'}</div>
      </div>`;
  }

  function renderTriggers() {
    const target = $('#techTriggers');
    if (!target) return;
    target.innerHTML = data.triggers.map((trigger) => `
      <div class="tech-trigger-card">
        <span class="tech-flow-type">${escapeHtml(trigger.object)}</span>
        <strong>${escapeHtml(trigger.name)}</strong>
        <small>${escapeHtml(trigger.description)}</small>
        <div class="tech-chip-list">${trigger.handlers.length ? classChips(trigger.handlers, 'No Apex handler.') : '<span class="tech-empty">No Apex handler class resolved.</span>'}</div>
      </div>`).join('');
  }

  function wireFlows() {
    const list = $('#techFlowList');
    if (list) list.addEventListener('click', (event) => {
      const card = event.target.closest('[data-flow]');
      if (card) selectFlow(card.dataset.flow);
    });
    const detail = $('#techFlowDetail');
    if (detail) detail.addEventListener('click', (event) => {
      const classJump = event.target.closest('[data-jump-class]');
      if (classJump) return selectClass(classJump.dataset.jumpClass, true);
      const lwcJump = event.target.closest('[data-jump-lwc]');
      if (lwcJump) {
        state.selectedLwc = lwcJump.dataset.jumpLwc;
        renderLwcList();
        renderLwcDetail();
        setTab('lwcs');
      }
    });
  }

  /* ---------- LWCs ---------- */
  function renderLwcList() {
    const target = $('#techLwcList');
    if (!target) return;
    target.innerHTML = data.lwcs.map((lwc) => {
      const active = lwc.name === state.selectedLwc;
      return `
        <button class="tech-lwc-card ${active ? 'active' : ''}" type="button" data-lwc="${escapeHtml(lwc.name)}">
          <span class="tech-flow-type">${lwc.flowScreens.length ? 'Flow screen' : 'Page component'}</span>
          <strong>${escapeHtml(lwc.name)}</strong>
          <small>${lwc.apex.length ? `${lwc.apex.length} Apex import${lwc.apex.length === 1 ? '' : 's'}` : 'No Apex import'} · ${lwc.targets.length} targets</small>
        </button>`;
    }).join('');
  }

  function selectLwc(name) {
    if (!lwcByName.has(name)) return;
    state.selectedLwc = name;
    renderLwcList();
    renderLwcDetail();
  }

  function renderLwcDetail() {
    const target = $('#techLwcDetail');
    if (!target) return;
    const lwc = lwcByName.get(state.selectedLwc);
    if (!lwc) return;
    target.innerHTML = `
      <div class="tech-detail-top">
        <span class="tech-flow-type">Lightning Web Component</span>
        <span class="tech-domain-label">${escapeHtml(lwc.name)}</span>
      </div>
      <h3>${escapeHtml(lwc.name)}</h3>
      <p>${escapeHtml(lwc.description)}</p>
      <div class="tech-detail-section">
        <h4>Apex boundary</h4>
        <div class="tech-chip-list">${lwc.apex.length ? classChips(lwc.apex, 'No Apex import.', 8) : '<span class="tech-empty">Renders Flow-supplied data only.</span>'}</div>
      </div>
      <div class="tech-detail-section">
        <h4>Used by Flow</h4>
        <div class="tech-chip-list">${flowChips(lwc.flowScreens, 'Not a Flow screen component.')}</div>
      </div>
      <div class="tech-detail-section">
        <h4>Targets</h4>
        <div class="tech-chip-list">${lwc.targets.map((targetName) => `<span class="tech-chip-static">${escapeHtml(targetName)}</span>`).join('')}</div>
      </div>
      <div class="tech-detail-section">
        <h4>Labels</h4>
        <div class="tech-chip-list">${lwc.labels.length ? lwc.labels.map((label) => `<span class="tech-chip-static">${escapeHtml(label)}</span>`).join('') : '<span class="tech-empty">No custom label import.</span>'}</div>
      </div>`;
  }

  function wireLwcs() {
    const list = $('#techLwcList');
    if (list) list.addEventListener('click', (event) => {
      const card = event.target.closest('[data-lwc]');
      if (card) selectLwc(card.dataset.lwc);
    });
    const detail = $('#techLwcDetail');
    if (detail) detail.addEventListener('click', (event) => {
      const classJump = event.target.closest('[data-jump-class]');
      if (classJump) return selectClass(classJump.dataset.jumpClass, true);
      const flowJump = event.target.closest('[data-jump-flow]');
      if (flowJump) {
        selectFlow(flowJump.dataset.jumpFlow);
        setTab('flows');
      }
    });
  }

  /* ---------- Request paths ---------- */
  function renderPathList() {
    const target = $('#techPathList');
    if (!target) return;
    target.innerHTML = data.paths.map((path) => `
      <button class="tech-path-chip ${path.id === state.selectedPath ? 'active' : ''}" type="button" data-path="${escapeHtml(path.id)}">
        <span>${escapeHtml(path.label)}</span>
        <small>${escapeHtml(path.subtitle)}</small>
      </button>`).join('');
  }

  function selectPath(id) {
    if (!data.paths.some((path) => path.id === id)) return;
    state.selectedPath = id;
    state.pathRunId += 1;
    renderPathList();
    renderPathDetail();
  }

  function pathById(id) {
    return data.paths.find((path) => path.id === id) || data.paths[0];
  }

  function renderPathDetail() {
    const target = $('#techPathDetail');
    if (!target) return;
    const path = pathById(state.selectedPath);
    if (!path) return;
    target.innerHTML = `
      <div class="tech-path-head">
        <div>
          <span class="tech-domain-label">${escapeHtml(path.subtitle)}</span>
          <h3>${escapeHtml(path.label)}</h3>
          <p>${escapeHtml(path.description)}</p>
        </div>
        <button class="action-btn" id="techTracePath" type="button">▶ Trace this path</button>
      </div>
      <div class="tech-path-rail" id="techPathRail">
        ${path.steps.map((step, index) => `
          <div class="tech-path-step" data-step="${index}">
            <span class="tech-path-kind">${escapeHtml(step.kind)}</span>
            <b>${escapeHtml(step.label)}</b>
            <small>${escapeHtml(step.detail)}</small>
          </div>`).join('')}
      </div>
      <div class="tech-path-result" id="techPathResult">Select <b>Trace this path</b> to walk the runtime chain. Every step is a real metadata node in this repository.</div>`;
    const button = $('#techTracePath');
    if (button) button.addEventListener('click', tracePath);
  }

  async function tracePath() {
    const runId = ++state.pathRunId;
    const path = pathById(state.selectedPath);
    if (!path) return;
    const steps = $$('#techPathRail .tech-path-step');
    steps.forEach((step) => step.classList.remove('on', 'done'));
    const button = $('#techTracePath');
    const result = $('#techPathResult');
    if (button) {
      button.disabled = true;
      button.textContent = 'Tracing…';
    }
    if (result) result.innerHTML = `Tracing <b>${escapeHtml(path.label)}</b>…`;
    for (let index = 0; index < steps.length; index += 1) {
      if (runId !== state.pathRunId) return;
      steps.forEach((step, stepIndex) => {
        step.classList.toggle('on', stepIndex === index);
        if (stepIndex < index) step.classList.add('done');
      });
      await new Promise((resolve) => setTimeout(resolve, 520));
    }
    if (runId !== state.pathRunId) return;
    steps.forEach((step) => step.classList.remove('on'));
    if (result) {
      result.innerHTML = `<b>${escapeHtml(path.label)} traced.</b> ${escapeHtml(path.description)}`;
    }
    if (button) {
      button.disabled = false;
      button.textContent = '▶ Trace this path';
    }
  }

  function wirePaths() {
    const list = $('#techPathList');
    if (list) list.addEventListener('click', (event) => {
      const chip = event.target.closest('[data-path]');
      if (chip) selectPath(chip.dataset.path);
    });
  }

  /* ---------- Boot ---------- */
  function boot() {
    renderStats();
    renderAtlasFilters();
    renderHubs();
    wireAtlas();
    renderClassList();
    renderClassDetail();

    renderFlowList();
    renderFlowDetail();
    renderTriggers();
    wireFlows();

    renderLwcList();
    renderLwcDetail();
    wireLwcs();

    renderPathList();
    renderPathDetail();
    wirePaths();

    $('#techTabs').addEventListener('click', (event) => {
      const chip = event.target.closest('[data-tech-tab]');
      if (chip) setTab(chip.dataset.techTab);
    });
    setTab('atlas');
  }

  boot();
})();
