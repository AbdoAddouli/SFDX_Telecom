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
  let archTraceRunId = 0;
  let processRunId = 0;

  const notes = {
    overview: [
      'Open with the problem: telecom quote-to-activation demos usually stop at the product picker.',
      'Emphasise the four design principles: one catalogue read path, no client-side pricing, atomic/idempotent activation, least privilege.',
      'The 257 figure is the last recorded full local suite in the build checkpoint; portal fixes after that were deployed to the dev org but a new full suite was not recorded.'
    ],
    architecture: [
      'The key boundary is the service facade: clients never talk directly to data or gateways.',
      'CatalogQueryService is the only catalogue/pricing read path. LifecycleRequestService is the only request intake path.',
      'Use the Trace a call buttons: catalogue read, activation and lifecycle intake each cross the same five layers but stop at different boundaries.',
      'No Revenue Cloud Advanced licence in the target org — pricing lives in custom metadata evaluated by Apex.'
    ],
    technical: [
      'Chapter 03 is generated from force-app/main/default: 192 classes, 13 Flows, 10 LWCs, 8 triggers with direct runtime edges.',
      'Use the Class atlas to pick any Apex class and see what it calls and what calls it. Test classes are shown but excluded from runtime edges.',
      'Switch to Flows and LWCs to connect metadata together. Request paths show a click-through trace of public, portal, activation, cancellation, plan change and integration.',
      'Be clear about what is simulated: BSS gateways are scaffolds unless live flags are turned on with credentials.'
    ],
    'business-process': [
      'The governing principle is on the slide: no service state changes except through a controlled process.',
      'Walk the value chain: Acquire → Qualify → Quote → Order → Activate → Serve → Retain/Offboard.',
      'Stress the traceability guarantee: every actionable lifecycle change creates Customer_Request__c and a linked Case. Info is the documented exception.',
      'Portal requests are not a separate process — only Channel__c = Portal differs.'
    ],
    'data-model': [
      'Start with the relationship diagram: Subscription__c is the hub. Click a node to isolate its links, then use Show all links to reset.',
      'Call out the deliberate design decisions: Account uses lookup not master-detail, Asset is the parent of truth for Subscription__c, and Is_Committed__c is a formula never a stored checkbox.',
      'Customer_Request__c is the controlled write surface: Account__c and Contact__c are derived server-side, and Calculated_Fee__c is server-computed only.',
      'Configuration is small on purpose: two custom metadata types plus the ATS_Feature_Flags__c hierarchy setting.'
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
    ],
    agent: [
      'This is a browser-side simulation of the retrieved AiAuthoringBundle, not a live Agentforce session. It uses scripted intent routing and the same guardrails.',
      'Walk the four supported areas: context, lifecycle, status and intake. Click a subagent on the right to show the router choice, then try a vague question to show the ambiguous fallback.',
      'The real agent has no actions or knowledge wired, so it cannot read records or start a Flow. Next work is read-only actions plus evaluation tests.',
      'The equipment-swap answer calls out the E6 gap on purpose: the agent should not pretend the Flow exists end-to-end.'
    ],
    gaps: [
      'This is the honest open-items list from the repo review, not a sales slide. Filter by Gates, Next or Docs, then expand a card for the closing steps.',
      'The internal Allo Internal Agent is now retrieved into source (AiAuthoringBundle); the remaining agent work is actions, evaluation tests and the portal-facing agent.',
      'Six gates block go-live: publish the portal pages, create a portal user, add IDOR/FLS tests, connect real BSS, build equipment swap, and re-run the full suite.',
      'Docs and hygiene are quick wins: fix the E7 status drift, add DEPLOYMENT/ASSUMPTIONS/LICENSE/CONTRIBUTING/SECURITY, and archive the ~70 root debug JSON files.',
      'Copy open items pastes only the visible backlog as text so it can go straight into a tracker.'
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

  const archTraces = {
    catalog: {
      path: ['experience', 'services', 'domain', 'data'],
      text: 'The advisor or portal LWC asks <code>CatalogQueryService</code> for offers. The service validates input, evaluates metadata rules in the domain layer and reads Product2/Eligibility__c — it stops before the integration boundary. No LWC calculates a price.'
    },
    activation: {
      path: ['experience', 'services', 'domain', 'data', 'integration'],
      text: 'Finish &amp; Activate enters <code>ActivationService</code>. Local Asset/Subscription/Engagement writes are wrapped in a savepoint, the BSS gateway is called through the integration boundary, and a failure rolls the whole transaction back.'
    },
    lifecycle: {
      path: ['experience', 'services', 'domain', 'data', 'integration'],
      text: 'A portal request enters <code>LifecycleRequestService</code>, which derives Account/Contact from <code>$User.ContactId</code>, creates <code>Customer_Request__c</code> + <code>Case</code>, computes fees server-side, then hands fulfilment to the domain and gateway layers.'
    }
  };

  async function runArchTrace(name) {
    const runId = ++archTraceRunId;
    const trace = archTraces[name];
    $$('.arch-layer').forEach((layer) => layer.classList.remove('trace-on'));
    $('#archTraceResult').innerHTML = '<b>Path:</b> tracing request through the layers…';
    for (const layerId of trace.path) {
      $(`.arch-layer[data-layer="${layerId}"]`)?.classList.add('trace-on');
      await delay(260);
      if (runId !== archTraceRunId) return;
    }
    $('#archTraceResult').innerHTML = `<b>${name === 'catalog' ? 'Catalogue read' : name === 'activation' ? 'Activation' : 'Lifecycle intake'}:</b> ${trace.text}`;
  }

  /* ---------- Business process ---------- */
  const processStages = [
    {
      id: 'acquire', num: '01', title: 'Acquire', actor: 'Prospect → Advisor',
      trigger: 'Inbound signal from portal form, bulk import or marketing',
      system: 'Lead form · LeadImportService',
      records: 'Lead → Account · Contact · Opportunity',
      steps: ['Capture consent, source and dedupe stamp', 'Score and route to the Lead queue', 'Convert idempotently into a Person Account, Contact and Opportunity'],
      rule: 'BR-01.1 consent before marketing · BR-01.4 idempotent conversion'
    },
    {
      id: 'qualify', num: '02', title: 'Qualify', actor: 'Advisor · Service Agent',
      trigger: 'Lead marked Ready or fibre address entered',
      system: 'Eligibility check · Account 360°',
      records: 'Eligibility__c · Opportunity',
      steps: ['Check postcode coverage and max downstream speed', 'Record the eligibility decision on the Opportunity', 'Offer an alternative where fibre is not serviceable'],
      rule: 'One Eligibility__c row per postcode · no eligibility, no fibre quote'
    },
    {
      id: 'quote', num: '03', title: 'Quote', actor: 'Advisor · Customer',
      trigger: 'Subscribe on the 360° view or portal request',
      system: 'subscriptionWizard · CatalogQueryService',
      records: 'Quote · QuoteLineItem · Subscription_Wizard_State__c',
      steps: ['1 Confirm information → 2 Choose offer type → 3 Select plan + commitment', '4 Add an eligible device → 5 Confirm authoritative server price', 'Persist wizard state so a dropped session can resume'],
      rule: 'BR-03.2 commitment binds the engagement · BR-03.5 price never computed client-side'
    },
    {
      id: 'order', num: '04', title: 'Order', actor: 'Advisor · Customer',
      trigger: 'Accepted quote / Finish &amp; Activate',
      system: 'OfferBuilderService (Flow-invoked Apex)',
      records: 'Contract · ContractLineItem · Order · OrderItem',
      steps: ['Validate priced lines, commitment option and eligibility', 'Create or amend the Contract — the term of record', 'Create Order with Activation_State__c = Ready and pre-allocated subscription numbers'],
      rule: 'BR-04.3 an Order cannot be activated twice · default plan-change semantics are amend'
    },
    {
      id: 'activate', num: '05', title: 'Activate', actor: 'ActivationService · BSS',
      trigger: 'Finish &amp; Activate or BSS batch',
      system: 'Savepoint transaction · simulated BSS gateway',
      records: 'Asset · Subscription__c · Engagement__c · Integration_Log__c',
      steps: ['Upsert Asset, create Subscription__c and conditional Engagement__c', 'Call BSS with idempotency key = Subscription_Number__c', 'On success publish ats.service.activated.v1; on failure roll back to Ready'],
      rule: 'BR-05.1 all or nothing · BR-05.2 double-click safe · BR-05.8 flag off holds in Ready'
    },
    {
      id: 'serve', num: '06', title: 'Serve', actor: 'Customer · Advisor · Manager',
      trigger: 'Plan change, suspension, equipment swap, portability or Info',
      system: 'LifecycleRequestService · approvals',
      records: 'Customer_Request__c · Case · Quote · Order',
      steps: ['Create request and linked Case with Channel__c stamped', 'Resolve subscription and impacted engagement; re-check eligibility if needed', 'Re-quote, apply conditional approval, then reuse activation for fulfilment'],
      rule: 'No direct field edits · fees server-computed · Info creates no Case'
    },
    {
      id: 'retain', num: '07', title: 'Retain / Offboard', actor: 'Customer · Manager · Scheduled batch',
      trigger: 'Cancellation intent or renewal scan at T−60/30/7',
      system: 'EngagementPenaltyService · cancellation batch',
      records: 'Customer_Request__c · Engagement__c · Asset · Contract',
      steps: ['Cancellation: mandatory reason, 30-day notice, penalty matrix and approval gate', 'On effective date: Subscription → Cancelled, Asset retired, Contract terminated', 'Renewal: outreach tasks, same-terms renewal or new-plan re-quote'],
      rule: 'BR-08.8 PendingCancellation keeps service live · BR-08.11 BSS failure rolls back'
    }
  ];

  function renderProcessMap() {
    $('#processMap').innerHTML = processStages.map((stage) => `
      <button class="chain-step" type="button" data-process="${stage.id}">
        <span class="num">${stage.num}</span><b>${stage.title}</b><small>${stage.actor}</small>
      </button>`).join('');
    selectProcess('activate');
  }

  function selectProcess(id) {
    const stage = processStages.find((item) => item.id === id) || processStages[0];
    $$('#processMap .chain-step').forEach((button) => button.classList.toggle('active', button.dataset.process === id));
    $('#processDetail').innerHTML = `
      <h3>${stage.num} · ${stage.title}</h3>
      <p class="actor"><b>Trigger:</b> ${stage.trigger} · <b>Actor:</b> ${stage.actor}</p>
      <div class="proc-grid">
        <div><small>System surface</small><b>${stage.system}</b></div>
        <div><small>Records touched</small><b>${stage.records}</b></div>
        <div><small>Governing rule</small><b>${stage.rule}</b></div>
      </div>
      <ol class="proc-steps">${stage.steps.map((step) => `<li>${step}</li>`).join('')}</ol>`;
  }

  async function playProcess() {
    const runId = ++processRunId;
    const button = $('#playProcess');
    button.disabled = true;
    button.textContent = 'Playing…';
    $$('#processMap .chain-step').forEach((step) => step.classList.remove('playing'));
    for (const stage of processStages) {
      const node = $(`#processMap .chain-step[data-process="${stage.id}"]`);
      node?.classList.add('playing');
      selectProcess(stage.id);
      await delay(560);
      if (runId !== processRunId) return;
    }
    $$('#processMap .chain-step').forEach((step) => step.classList.remove('playing'));
    button.disabled = false;
    button.textContent = '▶ Play value chain';
  }

  /* ---------- Data model ---------- */
  const modelGroups = [
    { id: 'commercial', title: 'Identity & commercial spine' },
    { id: 'domain', title: 'Telecom domain' },
    { id: 'config', title: 'Configuration & control' }
  ];

  const modelObjects = [
    {
      id: 'account', group: 'commercial', name: 'Account', kind: 'Standard · extended',
      purpose: 'Person Account is the customer root. Segment and status drive pricing and penalty policy.',
      fields: ['Segment__c — Consumer / Business', 'Customer_Status__c — derived, not a drifting flag', 'Legacy_Customer_Id__c — idempotent conversion key'],
      rel: ['1 → N Subscription__c (Lookup, never master-detail)', '1 → N Customer_Request__c', '1 → N Opportunity · Asset · Order']
    },
    {
      id: 'contact', group: 'commercial', name: 'Contact', kind: 'Standard · extended',
      purpose: 'Primary requester and portal identity source through User.ContactId.',
      fields: ['Do_Not_Call__c — global outbound suppression', 'Preferred_Method__c', 'Primary flag'],
      rel: ['Referenced by Subscription__c.Contact__c', 'Referenced by Customer_Request__c.Contact__c (server-derived)']
    },
    {
      id: 'lead', group: 'commercial', name: 'Lead', kind: 'Standard · extended',
      purpose: 'Unqualified prospect from public Start Service, bulk import or marketing.',
      fields: ['Lead_Source_Detail__c', 'Consent_Given__c', 'Duplicate_Checked__c', 'Convert_Score__c'],
      rel: ['Public intake routes to the New Service Requests queue', 'Converts to Account + Contact + Opportunity']
    },
    {
      id: 'opportunity', group: 'commercial', name: 'Opportunity', kind: 'Standard · extended',
      purpose: 'Carries the guided journey step from capture through activation.',
      fields: ['Journey_Step__c', 'Eligibility_Checked__c', 'Primary_Contact__c'],
      rel: ['1 → N Quote', 'Owns Subscription_Wizard_State__c']
    },
    {
      id: 'product2', group: 'commercial', name: 'Product2', kind: 'Standard · extended',
      purpose: 'One product per plan; commitment options are variants, not separate products.',
      fields: ['Plan_Type__c', 'Requires_Commitment__c', 'Speed_Mbps__c', 'Device_Image_URL__c'],
      rel: ['Referenced by QuoteLineItem and Subscription__c', 'Matched to Eligibility__c for fibre']
    },
    {
      id: 'quote', group: 'commercial', name: 'Quote / QuoteLineItem', kind: 'Revenue Cloud · referenced',
      purpose: 'Authoritative priced offer produced by OfferBuilderService.',
      fields: ['Wizard_Session__c', 'Portal_Source__c', 'Commitment_Option_Code__c (snapshot)'],
      rel: ['Quote → QuoteLineItem → Product2', 'Linked to Customer_Request__c for plan changes']
    },
    {
      id: 'order', group: 'commercial', name: 'Order / OrderItem', kind: 'Revenue Cloud · referenced',
      purpose: 'Executable commercial container with a strict activation state machine.',
      fields: ['Activation_State__c — Ready → Activating → Activated', 'Subscription_Number__c', 'BSS idempotency key'],
      rel: ['OrderItem creates Asset on activation', 'Correlated with Integration_Log__c']
    },
    {
      id: 'asset', group: 'commercial', name: 'Asset', kind: 'Standard · extended',
      purpose: 'Parent of truth for the live service. Portal equipment section reads this via LDS.',
      fields: ['Service_Line_Type__c', 'Provisioned_Status__c', 'Primary_Line__c', 'Serial / IMEI'],
      rel: ['1 ↔ 1 Subscription__c', 'Linked to Contract via AssetContractRelationship']
    },
    {
      id: 'contract', group: 'commercial', name: 'Contract / ContractLineItem', kind: 'Revenue Cloud · referenced',
      purpose: 'Term of record. ATS references it; RCA owns it. Plan changes amend by default.',
      fields: ['ATS_Contract_Type__c — Mobile / Fiber / Bundle', 'Signature date', 'Auto_Renew'],
      rel: ['ContractLineItem → Engagement__c back-link', 'Subscription__c → Contract lookup']
    },
    {
      id: 'case', group: 'commercial', name: 'Case', kind: 'Standard · extended',
      purpose: 'Traceability guarantee for every actionable request.',
      fields: ['Request_Link__c', 'Subscription__c', 'Channel__c'],
      rel: ['Required lookup on Customer_Request__c except Info', 'Feeds interactions timeline in the 360° cockpit']
    },
    {
      id: 'subscription', group: 'domain', name: 'Subscription__c', kind: 'Custom · high volume',
      purpose: 'One telecom service instance per line. Designed for millions of records.',
      fields: ['Account__c — indexed query root', 'Asset__c — 1:1 parent of truth', 'Engagement__c — active commitment', 'Root_Engagement__c — bundle penalty once', 'Parent_Subscription__c — plan + device display', 'Status__c · MSISDN__c · External_Reference__c', 'Is_Committed__c — formula, never stored'],
      rel: ['Account 1 → N Subscription__c', 'Subscription__c 1 → N Engagement__c history', 'Targeted by Customer_Request__c']
    },
    {
      id: 'engagement', group: 'domain', name: 'Engagement__c', kind: 'Custom · high volume',
      purpose: 'Commitment period and immutable financial snapshots used for penalties.',
      fields: ['Duration_Months__c — 12 / 24', 'Start_Date__c · End_Date__c', 'Monthly_Amount__c — snapshot', 'Penalty_Rate__c — snapshot', 'Status__c'],
      rel: ['Current on Subscription__c + child history', 'Resolved as Impacted_Engagement__c at intake', 'Penalty rules from Engagement_Penalty__mdt']
    },
    {
      id: 'request', group: 'domain', name: 'Customer_Request__c', kind: 'Custom · controlled write',
      purpose: 'The only supported entry point for lifecycle changes.',
      fields: ['Request_Type__c · Channel__c · Status__c', 'Account__c / Contact__c — server-derived', 'Subscription__c — except NewSubscription', 'Case__c — required except Info', 'Calculated_Fee__c — server-computed only', 'Is_Compliant_Request__c — formula hint'],
      rel: ['N → 1 Subscription__c · Case · Engagement__c', 'N → 0..1 Quote · Order · Eligibility__c', 'Submitted by User, approved by User']
    },
    {
      id: 'eligibility', group: 'domain', name: 'Eligibility__c', kind: 'Custom · configuration data',
      purpose: 'One fibre serviceability row per geography unit.',
      fields: ['Postcode / geography key', 'Max_Downstream_Mbps__c', 'Is_Serviceable__c'],
      rel: ['Validates Opportunity and fibre requests', 'Linked from Customer_Request__c']
    },
    {
      id: 'integrationlog', group: 'domain', name: 'Integration_Log__c', kind: 'Custom · technical',
      purpose: 'Callout audit trail with a shared correlation id. Retires after 13 months.',
      fields: ['Correlation_Id__c', 'Method__c · Operation__c', 'Byte_Count__c', 'Status__c'],
      rel: ['Correlated to Subscription__c and Order', 'Written by bulk platform-event subscriber', 'No raw payload, no customer PII']
    },
    {
      id: 'wizardstate', group: 'domain', name: 'Subscription_Wizard_State__c', kind: 'Custom · UI state',
      purpose: 'Resumable five-step journey state; one active row per advisor.',
      fields: ['Current_Step__c', 'Opportunity__c', 'Expires_On__c — 7 days'],
      rel: ['Belongs to Opportunity', 'Hard-deleted by cleanup batch — not a financial record']
    },
    {
      id: 'penalty', group: 'config', name: 'Engagement_Penalty__mdt', kind: 'Custom Metadata',
      purpose: 'Penalty matrix. Configuration, not transactional data.',
      fields: ['Customer_Segment__c · Product_Category__c', 'Commitment_Months__c', 'Penalty_Applicable_After_Months__c', 'Penalty_Rate__c · Max_Penalty_Cap__c', 'Priority__c — lowest wins'],
      rel: ['Resolved by EngagementPenaltyService during intake', 'Snapshots stamped onto Engagement__c and the request']
    },
    {
      id: 'externalapi', group: 'config', name: 'External_Api__mdc', kind: 'Custom Metadata',
      purpose: 'Endpoint registry for the integration facade. Secrets stay in Named Credentials.',
      fields: ['Base_Url__c · AuthType__c', 'NamedCredential__c — reference by name only', 'Cache_Ttl_Seconds__c — 0 for BSS', 'Is_Active__c'],
      rel: ['Read by ExternalApiService', 'No live BSS endpoint configured in this build']
    },
    {
      id: 'flags', group: 'config', name: 'ATS_Feature_Flags__c', kind: 'Hierarchy Custom Setting',
      purpose: 'Kill switches queried by Flow without SOQL.',
      fields: ['BSS_Provisioning_Enabled__c', 'Portal_Requests_Enabled__c', 'Wizard_Enabled__c', 'Cancellation_Approval_Threshold__c'],
      rel: ['Gate activation, portal intake, wizard and approvals', 'All live integration flags currently false']
    }
  ];

  function renderModelMap() {
    $('#modelMap').innerHTML = modelGroups.map((group) => `
      <div class="model-group">
        <h4>${group.title}</h4>
        ${modelObjects.filter((item) => item.group === group.id).map((item) => `
          <button class="model-node" type="button" data-model="${item.id}">${item.name}<small>${item.kind}</small></button>`).join('')}
      </div>`).join('');
    selectModel('subscription');
  }

  function highlightErd(id) {
    const allLinks = $$('#erd .erd-link');
    const hasLinks = Boolean(id) && allLinks.some((link) => link.dataset.from === id || link.dataset.to === id);
    const connected = new Set();
    if (id) connected.add(id);
    allLinks.forEach((link) => {
      const active = hasLinks && (link.dataset.from === id || link.dataset.to === id);
      link.classList.toggle('active', active);
      link.classList.toggle('related', Boolean(id) && !active && hasLinks);
      link.classList.toggle('dim', hasLinks && !active);
      if (active) { connected.add(link.dataset.from); connected.add(link.dataset.to); }
    });
    $$('#erd .erd-link-label').forEach((label) => {
      const active = hasLinks && (label.dataset.from === id || label.dataset.to === id);
      label.classList.toggle('active', active);
      label.classList.toggle('dim', hasLinks && !active);
    });
    $$('#erd .erd-node').forEach((node) => {
      const nodeId = node.dataset.model;
      node.classList.toggle('active', hasLinks && nodeId === id);
      node.classList.toggle('related', hasLinks && nodeId !== id && connected.has(nodeId));
      node.classList.toggle('dim', hasLinks && !connected.has(nodeId));
    });
  }

  function selectModel(id) {
    const item = modelObjects.find((entry) => entry.id === id) || modelObjects[0];
    $$('#modelMap .model-node').forEach((node) => node.classList.toggle('active', node.dataset.model === id));
    $('#modelDetail').innerHTML = `
      <span class="kind">${item.kind}</span>
      <h3>${item.name}</h3>
      <p>${item.purpose}</p>
      <h5>Key fields</h5><ul>${item.fields.map((field) => `<li><code>${field}</code></li>`).join('')}</ul>
      <h5>Relationships</h5><ul>${item.rel.map((rel) => `<li>${rel}</li>`).join('')}</ul>`;
    highlightErd(id);
  }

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

  /* ---------- Gaps & next steps ---------- */
  function initGaps() {
    const grid = $('#gapGrid');
    if (!grid) return;
    const cards = $$('.gap-card', grid);
    const count = $('#gapCount');

    function applyFilter(filter) {
      let shown = 0;
      cards.forEach((card) => {
        const match = filter === 'all' || card.dataset.cat === filter;
        card.hidden = !match;
        if (match) shown++;
      });
      count.textContent = `${shown} of ${cards.length} open items`;
    }

    $('#gapFilters').addEventListener('click', (event) => {
      const chip = event.target.closest('.chip[data-gap-filter]');
      if (!chip) return;
      $$('#gapFilters .chip').forEach((item) => item.classList.toggle('on', item === chip));
      applyFilter(chip.dataset.gapFilter);
    });

    grid.addEventListener('click', (event) => {
      const toggle = event.target.closest('.gap-toggle');
      if (!toggle) return;
      const card = toggle.closest('.gap-card');
      const fix = card.querySelector('.gap-fix');
      const open = !card.classList.contains('is-open');
      card.classList.toggle('is-open', open);
      fix.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      toggle.innerHTML = open
        ? 'Hide steps <span aria-hidden="true">−</span>'
        : 'How to close <span aria-hidden="true">+</span>';
    });

    $('#copyGaps').addEventListener('click', async () => {
      const lines = ['ATS Telecom — open items'];
      cards.filter((card) => !card.hidden).forEach((card) => {
        const tag = card.querySelector('.gap-tag').textContent.trim();
        const title = card.querySelector('h3').textContent.trim();
        const why = card.querySelector('.gap-why').textContent.trim();
        lines.push(`- [${tag}] ${title} — ${why}`);
      });
      try {
        await navigator.clipboard.writeText(lines.join('\n'));
        $('#gapCopyStatus').textContent = 'Copied';
      } catch (error) {
        $('#gapCopyStatus').textContent = 'Copy unavailable — select manually';
      }
      setTimeout(() => { $('#gapCopyStatus').textContent = ''; }, 2200);
    });

    applyFilter('all');
  }

  /* ---------- Agentforce lab ---------- */
  const agentRouteLabels = {
    router: 'Router',
    context: 'Customer Context',
    lifecycle: 'Lifecycle Process',
    status: 'Status Explanation',
    intake: 'Intake Navigation',
    offTopic: 'Off Topic',
    ambiguous: 'Ambiguous Question'
  };

  const agentLifecycleCopy = {
    cancellation: {
      title: 'Lifecycle · Cancellation',
      html: `<p><b>Cancellation</b></p><ol><li>Use the <b>Cancellation intake Flow</b>; it creates <code>Customer_Request__c</code> plus a linked Case.</li><li>Capture the reason, requested effective date and notice period.</li><li>Eligibility, notice and any fee are computed server-side by <code>EngagementPenaltyService</code> — I will not quote an amount.</li><li>Fulfilment ends the <code>Subscription__c</code>; check the request and Case for status.</li></ol><p><b>Have ready:</b> Account ID, <code>Subscription__c</code> ID, reason, requested effective date.</p>`
    },
    planChange: {
      title: 'Lifecycle · Plan change',
      html: `<p><b>Plan change</b></p><ol><li>Use the <b>Plan Change intake Flow</b>; it creates <code>Customer_Request__c</code> plus a linked Case.</li><li>It modifies the active <code>Subscription__c</code>; validation and pricing are server-side.</li><li>Check the <code>Engagement__c</code> and commitment before choosing the effective date.</li></ol><p><b>Have ready:</b> Account ID, <code>Subscription__c</code> ID, target plan, effective date.</p>`
    },
    suspension: {
      title: 'Lifecycle · Suspension',
      html: `<p><b>Suspension</b></p><ol><li>Use the <b>Suspension intake Flow</b>; it creates <code>Customer_Request__c</code> plus a linked Case.</li><li>The line is temporarily paused; resumption rules and billing adjustments are server-side.</li><li>Confirm whether the commitment clock continues before you promise an outcome.</li></ol><p><b>Have ready:</b> Account ID, <code>Subscription__c</code> ID, reason, requested start date.</p>`
    },
    swap: {
      title: 'Lifecycle · Equipment swap',
      html: `<p><b>Equipment swap</b></p><ol><li>The governed path replaces the <code>Asset</code> associated with the line and tracks the work through <code>Customer_Request__c</code> plus a linked Case.</li><li>Eligibility, logistics and any fee are governed by the intake Flow.</li></ol><p><b>Have ready:</b> Account ID, Asset ID, replacement device details.</p><p><b>Build note:</b> the deck flags equipment swap as the last E6 gap — the Flow and service are not deployed end-to-end yet. Do not substitute direct edits.</p>`
    },
    portability: {
      title: 'Lifecycle · Portability',
      html: `<p><b>Portability</b></p><ol><li>Use the <b>Portability intake Flow</b>; it creates <code>Customer_Request__c</code> plus a linked Case.</li><li>Donor-carrier validation and regulatory timelines are handled server-side/externally.</li></ol><p><b>Have ready:</b> Account ID, <code>Subscription__c</code> ID, number to port, donor carrier.</p>`
    },
    renewal: {
      title: 'Lifecycle · Renewal',
      html: `<p><b>Renewal</b></p><ol><li>Use the <b>Renewal intake Flow</b>; it creates <code>Customer_Request__c</code> plus a linked Case.</li><li>It extends or renegotiates the <code>Engagement__c</code>; terms and eligibility are server-side.</li></ol><p><b>Have ready:</b> Account ID, <code>Subscription__c</code> ID, <code>Engagement__c</code> ID, new term parameters.</p>`
    },
    info: {
      title: 'Lifecycle · Information request',
      html: `<p><b>Information request</b></p><p>This is the documented exception: a purely informational request may not need a linked Case. If it changes service state, use the governed intake path. Confirm the handling with your process owner and document the interaction.</p>`
    },
    newSubscription: {
      title: 'Lifecycle · New subscription',
      html: `<p><b>New subscription</b></p><ol><li>Follow <b>quote → order → activation</b> through the New Subscription or Quote intake Flow.</li><li>Activation is atomic and idempotent; BSS remains simulated until the live flag and credential exist.</li></ol><p><b>Have ready:</b> Account ID, desired plan, service address.</p>`
    }
  };

  const agentIntakeCopy = {
    cancellation: {
      title: 'Intake · Cancellation',
      html: `<p><b>Cancellation intake Flow</b></p><p>The Flow creates <code>Customer_Request__c</code> plus a linked Case and records the reason, notice and effective date. Fees and eligibility stay server-side.</p><p><b>Have ready:</b> Account ID, <code>Subscription__c</code> ID, reason, requested effective date.</p><p>For portal-originated requests, <code>Channel__c = Portal</code>; the same governed process applies.</p>`
    },
    planChange: {
      title: 'Intake · Plan change',
      html: `<p><b>Plan Change intake Flow</b></p><p>It creates <code>Customer_Request__c</code> plus a linked Case, validates the target plan and computes pricing server-side.</p><p><b>Have ready:</b> Account ID, <code>Subscription__c</code> ID, target plan, effective date.</p>`
    },
    suspension: {
      title: 'Intake · Suspension',
      html: `<p><b>Suspension intake Flow</b></p><p>It creates <code>Customer_Request__c</code> plus a linked Case and captures the pause window.</p><p><b>Have ready:</b> Account ID, <code>Subscription__c</code> ID, reason, requested start date.</p>`
    },
    swap: {
      title: 'Intake · Equipment swap',
      html: `<p><b>Equipment Swap intake Flow</b></p><p>The agent's instruction points here, but this is the remaining E6 gap in the deck: the Flow and service are not deployed end-to-end yet. Use the governed intake once it exists; do not bypass with direct Asset edits.</p><p><b>Have ready:</b> Account ID, Asset ID, replacement device details.</p>`
    },
    portability: {
      title: 'Intake · Portability',
      html: `<p><b>Portability intake Flow</b></p><p>It creates <code>Customer_Request__c</code> plus a linked Case and captures the number and donor carrier.</p><p><b>Have ready:</b> Account ID, <code>Subscription__c</code> ID, number to port, donor carrier.</p>`
    },
    renewal: {
      title: 'Intake · Renewal',
      html: `<p><b>Renewal intake Flow</b></p><p>It creates <code>Customer_Request__c</code> plus a linked Case and captures the new term parameters.</p><p><b>Have ready:</b> Account ID, <code>Subscription__c</code> ID, <code>Engagement__c</code> ID, new term parameters.</p>`
    },
    info: {
      title: 'Intake · Information request',
      html: `<p><b>Information Request path</b></p><p>Use Case creation or the Information Request path; confirm with your process documentation. If the request changes service state, use the governed lifecycle Flow instead.</p>`
    },
    newSubscription: {
      title: 'Intake · New subscription',
      html: `<p><b>New Subscription or Quote intake Flow</b></p><p>Follow quote → order → activation. Activation is atomic and idempotent.</p><p><b>Have ready:</b> Account ID, desired plan, service address.</p>`
    }
  };

  function escapeAgentHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[character]));
  }

  function agentPairs(raw) {
    return raw
      .split(/[\n;]+/)
      .map((part) => part.trim())
      .map((part) => {
        const separator = part.indexOf(':');
        if (separator < 1) return null;
        const key = part.slice(0, separator).trim();
        const value = part.slice(separator + 1).trim();
        if (!value) return null;
        return [key, value];
      })
      .filter((pair) => pair && !/^summari[sz]e|^sample/i.test(pair[0]))
      .slice(0, 8);
  }

  function agentRequestType(text) {
    if (/\bcancel(?:lation|led|ling|ed|ing|s)?\b|\bunsubscribe\b/.test(text)) return 'cancellation';
    if (/\bplan change\b|\bchange (?:my |the )?plan\b|\bupgrade\b|\bdowngrade\b/.test(text)) return 'planChange';
    if (/\bsuspend(?:ed|ing|sion)?\b|\bpause\b/.test(text)) return 'suspension';
    if (/\bequipment swap\b|\bdevice swap\b|\bswap\b/.test(text)) return 'swap';
    if (/\bport(?:ability|ing)?\b|\bnumber transfer\b/.test(text)) return 'portability';
    if (/\brenew(?:al|ing|ed)?\b/.test(text)) return 'renewal';
    if (/\binformation request\b|\binfo request\b|\bgeneral (?:enquiry|inquiry)\b/.test(text)) return 'info';
    if (/\bnew subscription\b|\bnew line\b|\badd a line\b|\bnew service\b/.test(text)) return 'newSubscription';
    return null;
  }

  function detectAgentRoute(raw) {
    const text = raw.toLowerCase();
    if (/\b(weather|joke|news|stock market|football|poem|recipe|movie|music|bitcoin|politics)\b/.test(text)) return 'offTopic';
    if (/(summar|summary|customer context|paste.*context|interpret.*context)/.test(text)) return 'context';
    if (/\b(status|pending|ready|failed|activated|submitted|in review|in progress|approved|fulfilled|active|suspended|cancelled|canceled|stuck)\b/.test(text)) return 'status';
    if (/(which flow|what flow|where do i|where can i|how do i submit|submit a|submit an|intake|have ready|start a request)/.test(text)) return 'intake';
    if (agentRequestType(text) || /(lifecycle|process|steps|journey|quote to activation)/.test(text)) return 'lifecycle';
    if (/(what can you|what do you do|who are you|capabilit|how can you help|what are you)/.test(text)) return 'router';
    if (/(customer|account|subscription|engagement|case|order|asset|line|context)/.test(text)) return 'context';
    if (/(help|this|something|not sure|can you)/.test(text)) return 'ambiguous';
    return 'ambiguous';
  }

  function agentStatusReply(text) {
    if (/pending activation/.test(text)) {
      return {
        title: 'Order · Pending Activation',
        html: `<p><b>Order · Pending Activation</b></p><p>The order passed local validation and provisioning has been requested. The BSS call is in flight or queued. Check <code>Integration_Log__c</code> with the order's correlation key, and do not re-run activation unless the idempotency key shows no success. If it is stuck, escalate with the order number and log row.</p>`
      };
    }
    if (/\bready\b/.test(text)) {
      return {
        title: 'Order · Ready',
        html: `<p><b>Order · Ready</b></p><p>The order is validated and waiting to be activated. Check the feature flags, the account and the order items, then run the activation action. If it stays Ready, look for a validation blocker or a missing prerequisite.</p>`
      };
    }
    if (/\bfailed\b/.test(text)) {
      return {
        title: 'Order · Failed',
        html: `<p><b>Order · Failed</b></p><p>The activation transaction rolled back, so local DML did not commit. Read <code>Failure_Reason__c</code> and <code>Integration_Log__c</code>, fix the cause, then retry. The activation key makes a safe retry possible.</p>`
      };
    }
    if (/\bactivated\b/.test(text)) {
      return {
        title: 'Order · Activated',
        html: `<p><b>Order · Activated</b></p><p>The service was provisioned and the local Asset/Subscription records were written. Confirm the BSS reference and the linked Asset, then use the lifecycle path for any change. Do not edit the live records directly.</p>`
      };
    }
    if (/\bsubmitted\b/.test(text)) {
      return {
        title: 'Request · Submitted',
        html: `<p><b>Customer_Request__c · Submitted</b></p><p>The request was captured and a linked Case was created (except Info requests). Check the case owner and the next action; fees and eligibility remain server-side.</p>`
      };
    }
    if (/\bin review\b/.test(text)) {
      return {
        title: 'Request · In Review',
        html: `<p><b>Customer_Request__c · In Review</b></p><p>Someone is assessing the request. Check the linked Case for the owner and next action, and confirm whether it is waiting on the customer or on an internal team.</p>`
      };
    }
    if (/\bapproved\b/.test(text)) {
      return {
        title: 'Request · Approved',
        html: `<p><b>Customer_Request__c · Approved</b></p><p>The request is approved for fulfilment. Follow the lifecycle path for that request type; the linked Case carries the audit trail. Do not change the Subscription or Asset directly.</p>`
      };
    }
    if (/\bfulfilled\b/.test(text)) {
      return {
        title: 'Request · Fulfilled',
        html: `<p><b>Customer_Request__c · Fulfilled</b></p><p>The request is complete. Confirm the service record and the linked Case, and use the record history if you need to explain what changed.</p>`
      };
    }
    if (/\bactive\b/.test(text)) {
      return {
        title: 'Subscription · Active',
        html: `<p><b>Subscription__c · Active</b></p><p>The line is in service. For a change, use the governed lifecycle Flow for that request type; do not edit <code>Subscription__c</code> or <code>Engagement__c</code> directly.</p>`
      };
    }
    if (/\bsuspended\b/.test(text)) {
      return {
        title: 'Subscription · Suspended',
        html: `<p><b>Subscription__c · Suspended</b></p><p>The line is temporarily paused. Resumption rules and billing adjustments are server-side; use the suspension/resume path and check the linked request and Case.</p>`
      };
    }
    if (/\bcancelled\b|\bcanceled\b/.test(text)) {
      return {
        title: 'Subscription · Cancelled',
        html: `<p><b>Subscription__c · Cancelled</b></p><p>The line is ended. Final billing and any penalty are server-side and should be in the request breakdown. Use the record history and linked Case for the audit trail.</p>`
      };
    }
    if (/\bin progress\b/.test(text)) {
      return {
        title: 'In Progress',
        html: `<p><b>In Progress</b></p><p>Work is underway. Tell me which object — Order, Request, Case or Subscription — so I can be precise about the next check.</p>`
      };
    }
    return {
      title: 'Status Explanation',
      html: `<p><b>Which object and value?</b></p><p>Common values I can explain:</p><ul><li><b>Order:</b> Ready, Pending Activation, Activated, Failed</li><li><b>Customer_Request__c:</b> Submitted, In Review, Approved, Fulfilled</li><li><b>Subscription__c:</b> Active, Suspended, Cancelled</li></ul><p>Reply with the object and value you see.</p>`
    };
  }

  function agentLifecycleReply(text) {
    const type = agentRequestType(text);
    if (type && agentLifecycleCopy[type]) return agentLifecycleCopy[type];
    return {
      title: 'Lifecycle Process',
      html: `<p><b>Core lifecycle</b></p><p>Quote → order → activation. Request types: plan change, cancellation, suspension, equipment swap, portability, renewal, information request and new subscription.</p><p>Every actionable type creates <code>Customer_Request__c</code> plus a linked Case; Information Request is the documented exception. Ask me about one type for steps and the have-ready list.</p>`
    };
  }

  function agentIntakeReply(text) {
    const type = agentRequestType(text);
    if (type && agentIntakeCopy[type]) return agentIntakeCopy[type];
    return {
      title: 'Intake Navigation',
      html: `<p><b>Which request type?</b></p><p>I can point you to the governed path for:</p><ul><li>Plan change</li><li>Cancellation</li><li>Suspension</li><li>Equipment swap</li><li>Portability</li><li>Renewal</li><li>Information request</li><li>New subscription</li></ul><p>Tell me the type and I will give you the Flow plus the have-ready checklist.</p>`
    };
  }

  function agentContextReply(raw) {
    const sample = /sample/i.test(raw);
    const cleaned = raw.replace(/^\s*(?:summari[sz]e|interpret|review|read)\b[^:]*:\s*/i, '');
    const pairs = agentPairs(cleaned);
    if (pairs.length >= 2) {
      const items = pairs.map(([key, value]) => `<li><b>${escapeAgentHtml(key)}:</b> ${escapeAgentHtml(value)}</li>`).join('');
      const values = pairs.map(([, value]) => value.toLowerCase());
      const signals = [];
      if (values.some((value) => /\bactive\b/.test(value))) signals.push('an active line');
      if (values.some((value) => /\bin review\b/.test(value))) signals.push('a request in review');
      if (values.some((value) => /\bopen\b/.test(value))) signals.push('an open linked Case');
      const signalText = signals.length > 1
        ? `${signals.slice(0, -1).join(', ')} and ${signals[signals.length - 1]}`
        : signals[0];
      const read = signals.length
        ? `The pasted context includes ${signalText}. Confirm the owner and next action on the request/Case before you act.`
        : 'Scan for open requests, a suspended line, a pending order or a stale case. Tell me which record to interpret next.';
      return {
        title: sample ? 'Customer Context · Sample' : 'Customer Context',
        html: `<p>Here is the structured read of the ${sample ? '<b>sample</b> ' : ''}fields you pasted (not a Salesforce query):</p><ul>${items}</ul><p><b>Read:</b> ${read}</p>${sample ? '<p>In the real agent this would come from a read-only action; here it is scripted from the text above.</p>' : ''}`
      };
    }
    return {
      title: 'Customer Context',
      html: `<p>I do not have record access in this preview, so I will only interpret fields you paste in.</p><p>Share the key values:</p><ul><li>Account / Contact</li><li><code>Subscription__c</code> and status</li><li><code>Engagement__c</code> and term</li><li><code>Customer_Request__c</code> / Case and status</li><li>Orders and Assets</li></ul><p>I will not claim to see live data or calculate fees.</p>`
    };
  }

  function getAgentReply(raw) {
    const text = raw.toLowerCase();
    const route = detectAgentRoute(text);
    if (route === 'router') {
      return {
        route,
        title: 'Router',
        html: `<p>I am the ATS Telecom advisor assistant. My lane is:</p><ul><li><b>Customer context</b> — interpret Account, Contact, Subscription, Engagement, Request, Case, Order and Asset fields you paste in.</li><li><b>Lifecycle process</b> — quote to order to activation, and every request type.</li><li><b>Status meaning</b> — what a value means and what to check next.</li><li><b>Intake navigation</b> — the governed Flow and a have-ready checklist.</li></ul><p>I will not quote prices, fees or eligibility, and I will not suggest direct edits to core records. Tell me which customer, line, request or status you are working on.</p>`
      };
    }
    if (route === 'offTopic') {
      return {
        route,
        title: 'Off Topic',
        html: `<p>That is outside my scope. I am focused on ATS Telecom advisor support: customer context, lifecycle process, status meaning and intake navigation.</p><p>If you tell me which line, request or status you are looking at, I will point you to the governed path.</p>`
      };
    }
    if (route === 'status') {
      const reply = agentStatusReply(text);
      return { route, title: reply.title, html: reply.html };
    }
    if (route === 'lifecycle') {
      const reply = agentLifecycleReply(text);
      return { route, title: reply.title, html: reply.html };
    }
    if (route === 'intake') {
      const reply = agentIntakeReply(text);
      return { route, title: reply.title, html: reply.html };
    }
    if (route === 'context') {
      const reply = agentContextReply(raw);
      return { route, title: reply.title, html: reply.html };
    }
    return {
      route: 'ambiguous',
      title: 'Ambiguous Question',
      html: `<p>I can help, but I need one detail first: <b>which customer, line or request are you looking at, and what do you want to understand?</b></p><p>Pick one: customer context, a status, a lifecycle process, or the right intake Flow.</p>`
    };
  }

  function initAgent() {
    const chat = $('#agentChat');
    const form = $('#agentForm');
    const input = $('#agentInput');
    const topics = $('#agentTopics');
    const suggest = $('#agentSuggest');
    if (!chat || !form || !input || !topics || !suggest) return;

    let busy = false;
    let runId = 0;

    function scrollChat() {
      chat.scrollTop = chat.scrollHeight;
    }

    function addMessage(kind, content, routeLabel) {
      const message = document.createElement('div');
      message.className = `agent-msg ${kind}`;
      const avatar = document.createElement('span');
      avatar.className = 'agent-avatar';
      avatar.setAttribute('aria-hidden', 'true');
      avatar.textContent = kind === 'user' ? 'You' : 'AI';
      const bubble = document.createElement('div');
      bubble.className = 'agent-bubble';
      if (routeLabel) {
        const label = document.createElement('div');
        label.className = 'agent-route';
        label.textContent = routeLabel;
        bubble.appendChild(label);
      }
      const body = document.createElement('div');
      body.className = 'agent-text';
      if (kind === 'user') body.textContent = content;
      else body.innerHTML = content;
      bubble.appendChild(body);
      message.appendChild(avatar);
      message.appendChild(bubble);
      chat.appendChild(message);
      scrollChat();
      return message;
    }

    function addTyping() {
      const message = document.createElement('div');
      message.className = 'agent-msg agent agent-typing-msg';
      message.innerHTML = '<span class="agent-avatar" aria-hidden="true">AI</span><div class="agent-bubble"><div class="agent-typing"><i></i><i></i><i></i></div></div>';
      chat.appendChild(message);
      scrollChat();
      return message;
    }

    function highlight(route) {
      $$('.agent-topic', topics).forEach((button) => {
        button.classList.toggle('active', button.dataset.agentTopic === route);
      });
    }

    function welcome() {
      chat.innerHTML = '';
      addMessage('agent', `<p>Hello. I am the <b>Allo Internal Agent</b>, a browser-side preview of the employee agent retrieved from the org.</p><p>I can help with:</p><ul><li><b>Customer context</b> — interpret Account, Subscription, Engagement, Request, Case, Order and Asset fields you paste in.</li><li><b>Lifecycle process</b> — quote to order to activation, and every request type.</li><li><b>Status meaning</b> — what a value means and what to check next.</li><li><b>Intake navigation</b> — the governed Flow and a have-ready checklist.</li></ul><p>I cannot read Salesforce records, calculate fees or start a Flow in this preview. Pick a prompt or type your own question.</p>`, 'System');
      highlight(null);
    }

    function reset() {
      runId++;
      busy = false;
      input.value = '';
      welcome();
      input.focus();
    }

    function send(raw) {
      const text = String(raw || '').trim();
      if (!text || busy) return;
      busy = true;
      input.value = '';
      addMessage('user', text);
      const typing = addTyping();
      const currentRun = ++runId;
      setTimeout(() => {
        if (currentRun !== runId) return;
        typing.remove();
        const reply = getAgentReply(text);
        const routeLabel = agentRouteLabels[reply.route] || reply.title;
        addMessage('agent', reply.html, `Routed to · ${routeLabel}`);
        highlight(reply.route);
        busy = false;
        scrollChat();
        input.focus();
      }, 520 + Math.random() * 320);
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      send(input.value);
    });

    topics.addEventListener('click', (event) => {
      const button = event.target.closest('[data-agent-topic]');
      if (button) send(button.dataset.agentSample);
    });

    suggest.addEventListener('click', (event) => {
      const button = event.target.closest('[data-prompt]');
      if (button) send(button.dataset.prompt);
    });

    $('#agentClear').addEventListener('click', reset);

    $('#agentCopy').addEventListener('click', async () => {
      const lines = $$('.agent-msg', chat)
        .filter((message) => !message.classList.contains('agent-typing-msg'))
        .map((message) => {
          const body = message.querySelector('.agent-text');
          const text = body ? body.textContent.replace(/\s+/g, ' ').trim() : '';
          return `${message.classList.contains('user') ? 'You' : 'Allo Internal Agent'}: ${text}`;
        })
        .filter((line) => !line.endsWith(': '));
      try {
        await navigator.clipboard.writeText(lines.join('\n\n'));
        $('#agentCopyStatus').textContent = 'Copied';
      } catch (error) {
        $('#agentCopyStatus').textContent = 'Copy unavailable';
      }
      setTimeout(() => { $('#agentCopyStatus').textContent = ''; }, 2200);
    });

    welcome();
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

    $('#archTrace').addEventListener('click', (event) => {
      const chip = event.target.closest('.chip');
      if (!chip) return;
      $$('#archTrace .chip').forEach((item) => item.classList.toggle('on', item === chip));
      runArchTrace(chip.dataset.trace);
    });
    runArchTrace('catalog');

    $('#processMap').addEventListener('click', (event) => {
      const button = event.target.closest('.chain-step');
      if (button) selectProcess(button.dataset.process);
    });
    $('#playProcess').addEventListener('click', playProcess);
    renderProcessMap();

    $('#modelMap').addEventListener('click', (event) => {
      const node = event.target.closest('.model-node');
      if (node) selectModel(node.dataset.model);
    });
    $('#erd').addEventListener('click', (event) => {
      const node = event.target.closest('.erd-node');
      if (node) selectModel(node.dataset.model);
    });
    $('#erd').addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const node = event.target.closest('.erd-node');
      if (node) { event.preventDefault(); selectModel(node.dataset.model); }
    });
    $('#erdShowAll').addEventListener('click', () => highlightErd(null));
    renderModelMap();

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

    initGaps();
    initAgent();

    $('#copySummary').addEventListener('click', async () => {
      const summary = [
        'ATS Telecom — Solution Walkthrough',
        'Server-authoritative Salesforce platform: five-layer architecture, seven-stage business value chain, commercial + telecom data model, catalogue/pricing, activation, lifecycle, Allos portal and integration boundary.',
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

  let initialId = '';
  try {
    initialId = decodeURIComponent((location.hash || '').replace(/^#/, ''));
  } catch (error) {
    initialId = '';
  }
  const initialIndex = slides.findIndex((slide) => slide.dataset.id === initialId);

  buildRail();
  wire();
  show(initialIndex >= 0 ? initialIndex : 0);
})();
