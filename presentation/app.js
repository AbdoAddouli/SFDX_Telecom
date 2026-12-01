/* ATS Telecom presentation UI — no external dependencies */
(function () {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const slides = $$('.slide');
  const rail = $('#rail');
  const notesPanel = $('#notesPanel');
  const notesContent = $('#notesContent');
  let current = 0;
  let actRunId = 0;
  let eventRunId = 0;

  const notes = {
    overview: [
      'Open with the problem: telecom quote-to-activation demos usually stop at the product picker.',
      'Emphasise the four design principles: one catalogue read path, no client-side pricing, atomic/idempotent activation, least privilege.',
      'The 257 figure is the last recorded full local suite in the build checkpoint; portal fixes after that were deployed to the dev org but a new full suite was not recorded.'
    ],
    architecture: [
      'The key boundary is the service facade: clients never talk directly to data or gateways.',
      'CatalogQueryService is the only catalogue/pricing read path. LifecycleRequestService is the only request intake path.',
      'No Revenue Cloud Advanced licence in the target org — pricing lives in custom metadata evaluated by Apex.'
    ],
    pricing: [
      'Say explicitly that the on-screen numbers are illustrative; production values come from Pricing_Rule__mdt and Config_Rule__mdt.',
      'Point out NOCOMMIT: adding a device without a commitment is blocked by configuration rules.',
      'priceBulk() is capped at 200 requests per call; larger loads are chunked by the caller.'
    ],
    activation: [
      'Run the BSS failure scenario first: local DML rolls back and the Order returns to Ready.',
      'Then run the double-click scenario: the activation key makes the retry a no-op — no second Subscription, no second BSS call.',
      'Real BSS is still a simulated gateway returning SIM-*; live flag is off until a Named Credential exists.'
    ],
    lifecycle: [
      'Every lifecycle action becomes a Customer_Request__c plus a linked Case — nobody edits Subscription__c directly from the UI.',
      'Fees are computed by EngagementPenaltyService on the server and stored on the request breakdown.',
      'Cancellation fulfilment is a scheduled batch; suspension is reversible and does not pause the commitment clock.'
    ],
    portal: [
      'The Experience Cloud site is Allos (vforcesite). Login, self-registration and logout use standard components.',
      'Flows filter by $User.ContactId; the browser never supplies Account or Contact IDs. A null Contact now stops before any customer query.',
      'Submit a Request was fixed end-to-end: blank subscription text is normalised in Apex, and the Flow footer was removed from the custom screens.',
      'The numbered 1/2/3 items in Track My Requests are the status timeline for one selected request — not three separate requests.'
    ],
    integration: [
      'All four live flags are false. Gateways are scaffolds; no endpoint or secret is deployed.',
      'Integration_Log_Event__e is published with PublishImmediately so audit survives rollback of the domain transaction.',
      'Audit records store only method, operation and byte count — no raw payload and no customer PII.'
    ],
    proof: [
      'Be transparent: 257/257 is the last recorded full local suite; targeted portal verification was done in the dev org.',
      'Call out the gated items rather than hiding them: real BSS Named Credential, guest Lead permissions, IDOR/FLS tests.',
      'Close with the principle: nothing goes live until an endpoint, auth and a real consumer exist.'
    ]
  };

  function buildRail() {
    rail.innerHTML = '<div class="rail-label">Chapters</div>' + slides.map((slide, i) => `
      <button type="button" data-index="${i}" class="${i === current ? 'active' : ''}">
        <span>${String(i + 1).padStart(2, '0')}</span>${slide.dataset.title}
      </button>`).join('');
    rail.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-index]');
      if (button) show(Number(button.dataset.index));
    });
  }

  function show(index) {
    current = Math.max(0, Math.min(slides.length - 1, index));
    slides.forEach((slide, i) => slide.classList.toggle('active', i === current));
    $$('#rail button[data-index]').forEach((button, i) => button.classList.toggle('active', i === current));
    $('#progressBar').style.width = `${((current + 1) / slides.length) * 100}%`;
    $('#slideNow').textContent = String(current + 1);
    $('#slideTotal').textContent = String(slides.length);
    $('#slideName').textContent = slides[current].dataset.title;
    $('#prevBtn').disabled = current === 0;
    $('#nextBtn').disabled = current === slides.length - 1;
    const id = slides[current].dataset.id;
    notesContent.innerHTML = `<p><b>${slides[current].dataset.title}</b></p><ul>${(notes[id] || []).map((line) => `<li>${line}</li>`).join('')}</ul>`;
    $('#stage').scrollTop = 0;
  }

  function toggleNotes(force) {
    const open = typeof force === 'boolean' ? force : !notesPanel.classList.contains('open');
    notesPanel.classList.toggle('open', open);
    notesPanel.setAttribute('aria-hidden', String(!open));
  }

  function toggleTheme() {
    const root = document.documentElement;
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    $('#themeBtn').textContent = next === 'dark' ? 'Light' : 'Dark';
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch (error) {
      $('#fullBtn').textContent = 'Unavailable';
      setTimeout(() => { $('#fullBtn').textContent = 'Present'; }, 1400);
    }
  }

  /* ---------- Overview ---------- */
  const overviewDetails = {
    epics: '<strong>E0 → E8</strong><p>Foundation, data model, catalogue/pricing, acquisition, advisor experience, commerce/activation, lifecycle, Experience Cloud portal and integration. Lifecycle and portal are the most recently advanced areas.</p>',
    tests: '<strong>Verification evidence</strong><p>Last recorded full local Apex suite: 257/257 (run <code>707bm00001Yovlk</code>). README also records earlier 216/216 and focused suites. Recent portal changes were deployed and checked in the dev org.</p>',
    flags: '<strong>Safety gates</strong><p><code>BSS_Provisioning_Live__c</code>, <code>BSS_Status_Live__c</code>, <code>Product_Image_Live__c</code> and <code>CDC_Reporting_Live__c</code> are all false. Scaffolds exist; live cutover needs endpoints, auth and consumers.</p>',
    portal: '<strong>Allos portal</strong><p>Home, My Subscriptions, Track My Requests and Submit a Request. Flow + LWC, server-derived Contact/Account, self-registration, and a null-Contact guard added after the cross-user data review.</p>'
  };

  /* ---------- Architecture ---------- */
  const architecture = {
    experience: {
      title: 'Experience layer',
      body: 'Advisor console, subscription wizard, Flow screens and the Allos customer portal. Clients render state; they do not compute price or identity.',
      items: ['subscriptionWizard (5 steps)', 'customer360Shell composed zones', 'portalHome / portalSubscriptions / portalRequests / portalRequestForm', 'Standard login and self-register components']
    },
    services: {
      title: 'Service facade',
      body: 'The single governed entry point per domain. This is where validation, identity derivation and input normalisation belong.',
      items: ['CatalogQueryService — only catalogue/pricing read path', 'LifecycleRequestService — only request intake path', 'OfferBuilderService — quote creation, no arithmetic', 'Platform events for audit and post-commit work']
    },
    domain: {
      title: 'Domain services',
      body: 'Pure or near-pure collaborators do the deterministic work; transaction facades own savepoints and orchestration.',
      items: ['PricingService + rule evaluators', 'ActivationService + reader/provisioner/BSS client/writer', 'Penalty, plan change, cancellation, suspension, renewal, portability, equipment swap', 'ExternalApiService + IntegrationLogService']
    },
    data: {
      title: 'Data model',
      body: 'Custom objects carry the telecom domain; standard Quote/Order/Contract/Asset/Case provide the commercial backbone.',
      items: ['Subscription__c, Engagement__c, Eligibility__c', 'Customer_Request__c linked to Case', 'Integration_Log__c and ATS_Feature_Flags__c', 'WITH USER_MODE reads and permission-set-first access']
    },
    integration: {
      title: 'Integration boundary',
      body: 'Replaceable gateways keep callouts out of domain logic. Failures roll back local DML and leave an audit trail.',
      items: ['BssProvisioningGateway → simulated by default', 'Real gateways behind feature flags', 'Integration_Log_Event__e with PublishImmediately', 'No Named Credential or secret deployed for live paths']
    }
  };

  /* ---------- Pricing lab ---------- */
  const plans = {
    mobile: { label: 'Mobile 20 GB', base: 19.99 },
    fibre: { label: 'Fibre 100', base: 29.99 },
    landline: { label: 'Landline', base: 14.99 }
  };
  const priceState = { plan: 'mobile', commit: '12', device: false, bundle: false };

  function money(value) {
    return new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' }).format(value);
  }

  function renderPricing() {
    const plan = plans[priceState.plan];
    const rows = [{ label: `${plan.label} base`, value: plan.base }];
    const rules = [];
    let blocked = null;

    if (priceState.commit === '12') {
      rows.push({ label: 'Commitment 12 months (−10%)', value: -plan.base * 0.1 });
      rules.push('COMMIT12');
    } else if (priceState.commit === '24') {
      rows.push({ label: 'Commitment 24 months (−15%)', value: -plan.base * 0.15 });
      rules.push('COMMIT24');
    }

    if (priceState.device) {
      rows.push({ label: 'Device', value: 49.99 });
      if (priceState.commit === 'none') {
        blocked = 'NOCOMMIT — a device requires a commitment; configuration rule blocks the bundle.';
        rules.push('NOCOMMIT (blocking)');
      } else {
        rows.push({ label: 'Device bundle adjustment (−30%)', value: -49.99 * 0.3 });
        rules.push('DEVICE_BUNDLE_30');
      }
    }

    if (priceState.bundle && priceState.plan === 'mobile') {
      rows.push({ label: 'Fibre companion adjustment (−15%)', value: -plan.base * 0.15 });
      rules.push('FIBRE_COMPANION');
    } else if (priceState.bundle) {
      blocked = 'COMPANION_SCOPE — fibre bundle adjustment only applies to the mobile plan.';
      rules.push('COMPANION_SCOPE (blocking)');
    }

    const total = rows.reduce((sum, row) => sum + row.value, 0);
    $('#priceBreakdown').innerHTML = rows.map((row) => `
      <div class="br-row"><span>${row.label}</span><span>${money(row.value)}</span></div>`).join('') +
      `<div class="br-row total"><span>Server-computed monthly</span><span>${money(total)}</span></div>`;
    $('#priceRules').innerHTML = rules.map((rule) => `<span class="rule-chip">${rule}</span>`).join('') || '<span class="small">No rule fired</span>';
    $('#priceLesson').innerHTML = blocked
      ? `<b>Blocking reason:</b> ${blocked} The real engine returns this in <code>PriceBreakdown.blockingReasons</code>.`
      : 'The client only renders this breakdown. The real engine stores the applied rule names alongside the price.';
  }

  /* ---------- Activation player ---------- */
  const activationSteps = [
    { title: 'Validate &amp; lock', sub: 'Order state, idempotency key' },
    { title: 'Provision locally', sub: 'Asset, Subscription, Engagement + savepoint' },
    { title: 'Call BSS gateway', sub: 'SimulatedBssProvisioningGateway' },
    { title: 'Commit / rollback', sub: 'Release or roll back savepoint' },
    { title: 'Audit &amp; event', sub: 'Integration_Log__c + Service_Activated__e' }
  ];

  function renderActivationSteps() {
    $('#actTimeline').innerHTML = activationSteps.map((step, i) => `
      <div class="step" data-step="${i}"><b>${step.title}</b><small>${step.sub}</small></div>`).join('');
  }

  async function runActivation(kind) {
    const runId = ++actRunId;
    renderActivationSteps();
    const result = $('#actResult');
    result.className = 'player-result';
    result.textContent = kind === 'double' ? 'Checking activation key before doing any work…' : 'Starting activation transaction…';

    const setStep = (i, cls) => {
      const el = $(`.step[data-step="${i}"]`);
      if (el) el.classList.add('on', cls);
    };
    const active = (ms = 330) => delay(ms);

    if (kind === 'double') {
      setStep(0, 'ok');
      await active();
      if (runId !== actRunId) return;
      setStep(3, 'ok');
      await active();
      if (runId !== actRunId) return;
      result.className = 'player-result ok';
      result.innerHTML = '<b>Idempotent no-op.</b> The order was already Activated. No second Subscription, no second BSS call, audit entry marked <code>DUPLICATE_NOOP</code>.';
      return;
    }

    for (let i = 0; i < 3; i++) {
      setStep(i, 'ok');
      await active();
      if (runId !== actRunId) return;
    }

    if (kind === 'fail') {
      setStep(2, 'bad');
      setStep(3, 'bad');
      await active();
      if (runId !== actRunId) return;
      setStep(4, 'ok');
      result.className = 'player-result bad';
      result.innerHTML = '<b>BSS returned 500.</b> Local DML rolled back, Order returned to <code>Ready</code> with a user-safe reason, and the failure was logged. Retry is safe.';
      return;
    }

    setStep(3, 'ok');
    await active();
    if (runId !== actRunId) return;
    setStep(4, 'ok');
    result.className = 'player-result ok';
    result.innerHTML = '<b>Activated.</b> Assets, Subscription and Engagement committed; BSS reference <code>SIM-SUB-1042</code>; post-commit event and integration log written.';
  }

  /* ---------- Lifecycle ---------- */
  const lifecycle = [
    {
      id: 'planchange', label: 'Plan change', title: 'Plan change (scoped amend)',
      sub: 'Re-quote via CatalogQueryService; supersede the source line, keep the engagement context.',
      fee: '€0.00', approval: 'Not required', fulfilment: 'Amend order line',
      track: ['Submitted', 'Approved', 'In fulfilment', 'Completed'],
      note: 'No ContractLineItem is written — the contract binding model is amend.'
    },
    {
      id: 'cancellation', label: 'Cancellation', title: 'Cancellation with notice',
      sub: '30-day notice, reason and goodwill justification; approved work moves to the fulfilment batch.',
      fee: 'Engagement penalty', approval: 'Threshold / waiver', fulfilment: 'Scheduled batch',
      track: ['Submitted', 'Awaiting approval', 'Approved', 'Pending cancellation', 'Completed'],
      note: 'BSS is called before local writes; on failure the Salesforce changes roll back.'
    },
    {
      id: 'suspension', label: 'Suspension', title: 'Suspension / unfreeze',
      sub: 'Reversible Active ⇄ Suspended transition. Contract and engagement stay untouched.',
      fee: '€0.00', approval: 'Approval required', fulfilment: 'Reversible gateway update',
      track: ['Submitted', 'Awaiting approval', 'Approved', 'Completed'],
      note: 'The commitment clock is not paused by a suspension.'
    },
    {
      id: 'equipment', label: 'Equipment swap', title: 'Equipment swap',
      sub: 'Same family/tier rules, serial validation and duplicate guard; old asset is superseded.',
      fee: '€0.00', approval: 'Policy rules', fulfilment: 'Asset replacement',
      track: ['Submitted', 'Approved', 'In fulfilment', 'Completed'],
      note: 'Subscription, price, engagement and contract remain unchanged.'
    },
    {
      id: 'renewal', label: 'Renewal', title: 'Renewal management',
      sub: 'Outreach tasks at T-60/30/7, then server-computed same-terms or new-plan decision.',
      fee: 'Server-computed', approval: 'Terms decision', fulfilment: 'New engagement',
      track: ['Submitted', 'Approved', 'Renewed', 'Completed'],
      note: 'Let-lapse rolls the billing end; early cancellation is rejected back to the cancellation path.'
    },
    {
      id: 'portability', label: 'Portability', title: 'Number portability',
      sub: 'Two-phase inbound/outbound with MSISDN validation and dedicated simulated gateway.',
      fee: 'Penalty policy', approval: 'Approval required', fulfilment: 'Confirmation step',
      track: ['Submitted', 'Awaiting approval', 'Approved', 'Confirmed', 'Completed'],
      note: 'Confirmation updates MSISDN and previous MSISDN with rollback on BSS failure.'
    },
    {
      id: 'info', label: 'Information', title: 'Information request',
      sub: 'Portal-only enquiry. No Case is created and no lifecycle write occurs.',
      fee: '€0.00', approval: 'No', fulfilment: 'No Case created',
      track: ['Submitted', 'Completed'],
      note: 'Blank subscription input is normalised to null in Apex before the invocable call.'
    },
    {
      id: 'newsub', label: 'New subscription', title: 'New subscription request',
      sub: 'Portal intake without an existing line; routed into the wizard/activation path.',
      fee: 'Server-computed', approval: 'Plan dependent', fulfilment: 'Wizard → activation',
      track: ['Submitted', 'Awaiting approval', 'Approved', 'Activated'],
      note: 'This is the path that exposed the empty subscription Id bug; fixed server-side.'
    }
  ];

  function renderLifecycleTypes() {
    $('#lifecycleTypes').innerHTML = lifecycle.map((item, i) => `
      <button type="button" data-life="${item.id}" class="${i === 1 ? 'active' : ''}">${item.label}</button>`).join('');
    selectLifecycle('cancellation');
  }

  function selectLifecycle(id) {
    const item = lifecycle.find((entry) => entry.id === id) || lifecycle[0];
    $$('#lifecycleTypes button').forEach((button) => button.classList.toggle('active', button.dataset.life === id));
    $('#lifecycleDetail').innerHTML = `
      <h3>${item.title}</h3>
      <p class="sub">${item.sub}</p>
      <div class="lc-grid">
        <div><small>Server fee</small><b>${item.fee}</b></div>
        <div><small>Approval</small><b>${item.approval}</b></div>
        <div><small>Fulfilment</small><b>${item.fulfilment}</b></div>
      </div>
      <div class="status-track">${item.track.map((step, i) => `
        <span class="${i === 0 ? 'done' : i === 1 ? 'current' : ''}">${i + 1} ${step}</span>${i < item.track.length - 1 ? '<i>→</i>' : ''}`).join('')}</div>
      <div class="callout">${item.note}</div>
      <div style="margin-top:12px"><button class="action-btn" type="button" data-life-submit="${item.id}">Simulate intake</button></div>`;
  }

  /* ---------- Portal mock ---------- */
  const portalPages = {
    home: () => `
      <div class="pmock-head"><div><h2>Welcome back, Amina</h2><p>Your Allos portal · identity derived from the signed-in session</p></div><span class="pill ok">Self-registered</span></div>
      <div class="pmock-grid">
        <div class="pmock-card"><b>2 active lines</b><small>Fibre 100 · Mobile 20 GB</small></div>
        <div class="pmock-card"><b>1 open request</b><small>Plan change · Awaiting approval</small></div>
        <div class="pmock-card"><b>Need something else?</b><small>Submit a request in two clicks</small></div>
      </div>
      <div class="callout">The greeting, Account and Contact come from <code>$User.ContactId</code>. No hidden field in the page carries a customer ID.</div>`,
    subs: () => `
      <div class="pmock-head"><div><h2>My Subscriptions</h2><p>Active plans and equipment linked to your lines</p></div><span class="pill ok">2 lines</span></div>
      <div class="pmock-grid">
        <div class="pmock-card"><b>Fibre 100</b><small>Line 05•• ••42 · renews 12 Dec</small><span class="pill ok">Active</span></div>
        <div class="pmock-card"><b>Mobile 20 GB</b><small>Line 06•• ••17 · renews 03 Jan</small><span class="pill ok">Active</span></div>
      </div>
      <h3 style="font-size:15px;margin:18px 0 8px">Equipment</h3>
      <table><thead><tr><th>Item</th><th>Serial</th><th>Linked line</th><th>Status</th></tr></thead><tbody>
        <tr><td>Fibre router</td><td>SN-••••-0418</td><td>Fibre 100</td><td><span class="pill ok">Installed</span></td></tr>
        <tr><td>SIM card</td><td>SIM-••••-2290</td><td>Mobile 20 GB</td><td><span class="pill ok">Installed</span></td></tr>
      </tbody></table>
      <div class="callout">Equipment is read-only Asset data fetched with LDS from server-derived IDs. No Flow footer appears on this screen.</div>`,
    requests: () => `
      <div class="pmock-head"><div><h2>Track My Requests</h2><p>Only requests linked to your Contact are returned</p></div><button class="chip" type="button" data-action="cross-user">Try a cross-user ID</button></div>
      <table><thead><tr><th>Request</th><th>Type</th><th>Submitted</th><th>Status</th></tr></thead><tbody>
        <tr><td>REQ-0001</td><td>Plan change</td><td>30 Nov 2026</td><td><span class="pill ok">Approved</span></td></tr>
        <tr><td>REQ-0002</td><td>New subscription</td><td>30 Nov 2026</td><td><span class="pill ok">Approved</span></td></tr>
        <tr><td>REQ-0003</td><td>New subscription</td><td>30 Nov 2026</td><td><span class="pill wait">In fulfilment</span></td></tr>
      </tbody></table>
      <div class="callout"><b>1 Submitted → 2 Awaiting approval → 3 Completed</b> is the status timeline of the selected request, not three separate requests.</div>
      <div id="portalAlert"></div>`,
    submit: () => `
      <div class="pmock-head"><div><h2>Submit a Request</h2><p>Server-derived Account and Contact · no standard Flow footer</p></div><span class="pill wait">Portal channel</span></div>
      <div class="form-row">
        <select id="mockType"><option>New subscription</option><option>Information</option><option>Plan change</option><option>Cancellation</option></select>
        <input id="mockComment" placeholder="Tell us what you need" style="flex:1">
        <button class="action-btn" type="button" data-action="portal-submit">Submit request</button>
      </div>
      <div class="callout">For Info and New subscription the line field is cleared to <code>null</code>. The Apex action also accepts text and normalises blank values, so a stale browser cannot break intake.</div>
      <div id="portalAlert"></div>`
  };

  function renderPortalPage(page) {
    $$('#portalTabs .chip').forEach((chip) => chip.classList.toggle('on', chip.dataset.page === page));
    $('#portalBody').innerHTML = portalPages[page]();
  }

  function portalAlert(html, kind) {
    const target = $('#portalAlert');
    if (target) target.innerHTML = `<div class="portal-alert ${kind}">${html}</div>`;
  }

  /* ---------- Integration ---------- */
  function renderFlags() {
    const flags = {
      bss: $('#flagBss').checked,
      status: $('#flagStatus').checked,
      image: $('#flagImage').checked,
      cdc: $('#flagCdc').checked
    };
    const gateway = flags.bss ? 'RealBssProvisioningGateway' : 'SimulatedBssProvisioningGateway';
    const status = flags.status ? 'RealBssStatusReconciliationGateway' : 'SimulatedBssStatusGateway';
    $('#flagResult').innerHTML = `
      <b>Provisioning:</b> <code>${gateway}</code><br>
      <b>Status:</b> <code>${status}</code><br>
      <b>Image sync:</b> ${flags.image ? 'live batch (gated)' : 'off'}<br>
      <b>CDC reporting:</b> ${flags.cdc ? 'live feed (gated)' : 'off'}<br>
      ${Object.values(flags).some(Boolean)
        ? '<span class="pill wait">Flag on — still blocked until endpoint + Named Credential + consumer exist</span>'
        : '<span class="pill ok">All live flags off — safe simulated paths</span>'}`;
  }

  async function publishEvent() {
    const runId = ++eventRunId;
    const nodes = [
      'Apex transaction completes (or rolls back)',
      'Integration_Log_Event__e published — PublishImmediately',
      'Bulk platform-event subscriber receives the event',
      'Integration_Log__c row written (method · operation · bytes)'
    ];
    $('#eventFlow').innerHTML = nodes.map((node, i) => `<div class="event-node" data-node="${i}">${i + 1}. ${node}</div>`).join('');
    for (let i = 0; i < nodes.length; i++) {
      $(`.event-node[data-node="${i}"]`)?.classList.add('on');
      await delay(360);
      if (runId !== eventRunId) return;
    }
  }

  /* ---------- Wiring ---------- */
  function wire() {
    $('#prevBtn').addEventListener('click', () => show(current - 1));
    $('#nextBtn').addEventListener('click', () => show(current + 1));
    $('#notesBtn').addEventListener('click', () => toggleNotes());
    $('#notesClose').addEventListener('click', () => toggleNotes(false));
    $('#themeBtn').addEventListener('click', toggleTheme);
    $('#fullBtn').addEventListener('click', toggleFullscreen);

    document.addEventListener('keydown', (event) => {
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(event.target.tagName)) return;
      if (event.key === 'ArrowRight' || event.key === ' ') { event.preventDefault(); show(current + 1); }
      if (event.key === 'ArrowLeft') { event.preventDefault(); show(current - 1); }
      if (event.key === 'Home') show(0);
      if (event.key === 'End') show(slides.length - 1);
      if (event.key.toLowerCase() === 'n') toggleNotes();
      if (event.key.toLowerCase() === 't') toggleTheme();
      if (event.key.toLowerCase() === 'f') toggleFullscreen();
      if (event.key === 'Escape') toggleNotes(false);
    });

    $('#metricGrid').addEventListener('click', (event) => {
      const metric = event.target.closest('.metric');
      if (metric) $('#overviewDetail').innerHTML = overviewDetails[metric.dataset.detail];
    });

    $('#archStack').addEventListener('click', (event) => {
      const layer = event.target.closest('.arch-layer');
      if (!layer) return;
      $$('.arch-layer').forEach((item) => item.classList.toggle('active', item === layer));
      const data = architecture[layer.dataset.layer];
      $('#archDetail').innerHTML = `<h3>${data.title}</h3><p>${data.body}</p><ul>${data.items.map((item) => `<li>${item}</li>`).join('')}</ul>`;
    });
    $('#archStack .arch-layer.active').click();

    $('#priceCommit').addEventListener('click', (event) => {
      const chip = event.target.closest('.chip');
      if (!chip) return;
      priceState.commit = chip.dataset.value;
      $$('#priceCommit .chip').forEach((item) => item.classList.toggle('on', item === chip));
      renderPricing();
    });
    $('#pricePlan').addEventListener('change', (event) => { priceState.plan = event.target.value; renderPricing(); });
    $('#priceDevice').addEventListener('change', (event) => { priceState.device = event.target.checked; renderPricing(); });
    $('#priceBundle').addEventListener('change', (event) => { priceState.bundle = event.target.checked; renderPricing(); });
    $('#priceReset').addEventListener('click', () => {
      Object.assign(priceState, { plan: 'mobile', commit: '12', device: false, bundle: false });
      $('#pricePlan').value = 'mobile';
      $('#priceDevice').checked = false;
      $('#priceBundle').checked = false;
      $$('#priceCommit .chip').forEach((chip) => chip.classList.toggle('on', chip.dataset.value === '12'));
      renderPricing();
    });
    renderPricing();

    $('.player-controls').addEventListener('click', (event) => {
      const button = event.target.closest('button[data-act]');
      if (!button) return;
      $$('.player-controls .chip').forEach((chip) => chip.classList.toggle('on', chip === button));
      if (button.dataset.act === 'reset') {
        actRunId++;
        renderActivationSteps();
        $('#actResult').className = 'player-result';
        $('#actResult').textContent = 'Choose a scenario to run the activation path.';
      } else {
        runActivation(button.dataset.act);
      }
    });
    renderActivationSteps();

    $('#lifecycleTypes').addEventListener('click', (event) => {
      const button = event.target.closest('button[data-life]');
      if (button) selectLifecycle(button.dataset.life);
    });
    $('#lifecycleDetail').addEventListener('click', (event) => {
      const button = event.target.closest('button[data-life-submit]');
      if (!button) return;
      const item = lifecycle.find((entry) => entry.id === button.dataset.lifeSubmit);
      button.textContent = 'Intake created ✓';
      button.disabled = true;
      const callout = $('#lifecycleDetail .callout');
      if (callout) callout.innerHTML = `<b>Request created:</b> ${item.title} · fee <code>${item.fee}</code> · a linked Case was created unless this is an Info request. Intake ran through <code>LifecycleRequestService</code>.`;
    });
    renderLifecycleTypes();

    $('#portalTabs').addEventListener('click', (event) => {
      const chip = event.target.closest('.chip');
      if (chip) renderPortalPage(chip.dataset.page);
    });
    $('#portalBody').addEventListener('click', (event) => {
      const action = event.target.closest('button[data-action]');
      if (!action) return;
      if (action.dataset.action === 'cross-user') {
        portalAlert('<b>Blocked.</b> The Flow records are filtered by <code>$User.ContactId</code> before they reach the component. A null Contact stops the query entirely.', 'bad');
      }
      if (action.dataset.action === 'portal-submit') {
        const type = $('#mockType').value;
        portalAlert(`<b>Request created.</b> REQ-0007 · ${type} · linked Case 00001042 · Channel <code>Portal</code>. Blank subscription input was normalised to <code>null</code> in Apex.`, 'ok');
      }
    });
    renderPortalPage('home');

    ['flagBss', 'flagStatus', 'flagImage', 'flagCdc'].forEach((id) => {
      $('#' + id).addEventListener('change', renderFlags);
    });
    renderFlags();
    $('#publishEvent').addEventListener('click', publishEvent);

    $('#copySummary').addEventListener('click', async () => {
      const summary = [
        'ATS Telecom — Solution Walkthrough',
        'Server-authoritative Salesforce platform: catalogue/pricing, activation, lifecycle, Allos portal, integration boundary.',
        'Key guards: CatalogQueryService sole read path; no client-side pricing; atomic/idempotent activation; server-derived portal identity.',
        'Evidence: 257/257 last recorded Apex suite; portal submit fixed and deployed; all live integration flags off.',
        'Next: real BSS Named Credential, guest Lead permissions, IDOR/FLS regressions.'
      ].join('\n');
      try {
        await navigator.clipboard.writeText(summary);
        $('#copyStatus').textContent = 'Copied';
      } catch (error) {
        $('#copyStatus').textContent = 'Copy unavailable — select manually';
      }
      setTimeout(() => { $('#copyStatus').textContent = ''; }, 2200);
    });
  }

  buildRail();
  wire();
  show(0);
})();
