/* ============================================================
   Solution Design Agent — Frontend Logic
   ============================================================ */

// ── Platform question definitions ────────────────────────────

const PLATFORM_QUESTIONS = {
  anaplan: [
    {
      id: 'process',
      label: 'What business process are you building in Anaplan?',
      hint: 'Describe the core planning process this model will support.',
      placeholder: 'e.g., Sales quota planning and forecasting — field reps enter bottoms-up monthly forecasts, managers adjust, finance consolidates into a company rollup...',
      tall: true,
    },
    {
      id: 'dimensions',
      label: 'What are the key dimensions and hierarchies needed?',
      hint: 'List the hierarchical structures that organize your data.',
      placeholder: 'e.g., Geography (Country > Region > Territory > Rep), Products (Division > Category > SKU), Time (FY > H > Q > Month), Cost Center hierarchy...',
      tall: false,
    },
    {
      id: 'datasources',
      label: 'What data sources need to feed into Anaplan?',
      hint: 'Describe where source data lives today and how it gets in.',
      placeholder: 'e.g., Salesforce CRM opportunity data (daily API sync), SAP ERP actuals (monthly flat file), HR system headcount (weekly export), Excel seed data...',
      tall: false,
    },
    {
      id: 'calculations',
      label: 'What key calculations, allocations, or planning logic is required?',
      hint: 'Describe the business logic and formulas the model must handle.',
      placeholder: 'e.g., Top-down quota allocation by revenue potential, attainment % vs quota, year-over-year growth calculations, cost driver allocations by headcount...',
      tall: false,
    },
    {
      id: 'users',
      label: 'Who will use this model and what are their workflows?',
      hint: 'Describe user roles and their planning activities.',
      placeholder: 'e.g., 60 AEs enter monthly forecasts; 12 Regional Managers review and adjust; VP Sales reviews roll-up; Finance locks and publishes. ~75 total users.',
      tall: false,
    },
  ],
  salesforce: [
    {
      id: 'clouds',
      label: 'Which Salesforce Cloud(s) are in scope?',
      hint: 'Specify which Salesforce products this project involves.',
      placeholder: 'e.g., Sales Cloud (core CRM), CPQ for quote-to-cash, Experience Cloud for partner portal, native reports and dashboards...',
      tall: false,
    },
    {
      id: 'process',
      label: 'What is the core business process to be implemented or improved?',
      hint: 'Describe the end-to-end business process in scope.',
      placeholder: 'e.g., End-to-end lead-to-close: lead capture from web forms → MQL qualification → opportunity creation → quote generation → contract close → CRM handoff to CS...',
      tall: true,
    },
    {
      id: 'objects',
      label: 'What custom objects, fields, or record types will be needed?',
      hint: 'Describe the data model customizations required.',
      placeholder: 'e.g., Custom "Partner" object linked to Account, custom fields on Opportunity for deal source and competitive intel, separate record types for SMB vs Enterprise...',
      tall: false,
    },
    {
      id: 'integrations',
      label: 'What external systems need to integrate with Salesforce?',
      hint: 'List all systems that need to exchange data.',
      placeholder: 'e.g., HubSpot → Salesforce lead sync (Zapier), SAP ERP for order fulfilment status, DocuSign for e-signatures, Outreach for sequencing, Snowflake for BI...',
      tall: false,
    },
    {
      id: 'automation',
      label: 'What automation, reporting, or analytics requirements exist?',
      hint: 'Describe automation rules, flows, and reporting needs.',
      placeholder: 'e.g., Auto lead assignment by territory, approval workflows for discounts >20%, automated stage-progression tasks, exec pipeline dashboard by region and segment...',
      tall: false,
    },
  ],
  dashboard: [
    {
      id: 'metrics',
      label: 'What are the primary metrics and KPIs to display?',
      hint: 'List the key business metrics this dashboard must surface.',
      placeholder: 'e.g., Revenue vs target, ARR growth, pipeline coverage ratio, win rate, ACV by segment, churn rate, NRR, sales cycle length, rep attainment distribution...',
      tall: true,
    },
    {
      id: 'audience',
      label: 'Who are the end users and what decisions will this support?',
      hint: 'Describe who uses this and how they act on the data.',
      placeholder: 'e.g., CRO reviews weekly to manage quota attainment and call the number; RevOps monitors daily for pipeline gaps; Board-level view for QBRs...',
      tall: false,
    },
    {
      id: 'datasources',
      label: 'What are the data sources and how is data currently structured?',
      hint: 'Describe where data lives and any known quality issues.',
      placeholder: 'e.g., Salesforce CRM (source of truth for pipeline), Snowflake data warehouse (transformed by dbt), Google Sheets for manual targets, HubSpot marketing data...',
      tall: false,
    },
    {
      id: 'granularity',
      label: 'What time granularity and data freshness is needed?',
      hint: 'Specify refresh frequency and what time periods to show.',
      placeholder: 'e.g., Daily refresh by 7am PT. Need daily, WTD, MTD, QTD, YTD views. Rolling 13-month trend. Ability to compare vs prior period and vs target...',
      tall: false,
    },
    {
      id: 'interactivity',
      label: 'What filtering, drill-down, or interactivity is required?',
      hint: 'Describe how users need to explore and interact with data.',
      placeholder: 'e.g., Filter by region, team, rep, segment, and product. Drill from company rollup → region → individual rep. Click-through to source Salesforce records...',
      tall: false,
    },
  ],
  general: [
    {
      id: 'currentstate',
      label: 'What is the current state and key pain points?',
      hint: 'Describe what exists today and why it is not working.',
      placeholder: 'e.g., Today we use manual Excel files shared via email. Consolidation takes 3 days, version control is chaotic, data is inconsistent across teams, and leadership has no real-time visibility...',
      tall: true,
    },
    {
      id: 'techstack',
      label: 'What technology stack or tools are currently in use?',
      hint: 'List the existing tech landscape relevant to this project.',
      placeholder: 'e.g., Salesforce CRM, SAP ERP, Snowflake data warehouse, Python/SQL for ad-hoc reporting, Google Workspace for collaboration, Okta for SSO...',
      tall: false,
    },
    {
      id: 'users',
      label: 'Who are the primary end users and what are their skill levels?',
      hint: 'Describe the user base and their technical capabilities.',
      placeholder: 'e.g., 200 field sales reps (non-technical, need intuitive UX), 10 RevOps analysts (intermediate technical), 5 IT admins, 3 Finance analysts...',
      tall: false,
    },
    {
      id: 'technicalreqs',
      label: 'Are there specific technical requirements or constraints?',
      hint: 'List non-negotiable technical or architectural requirements.',
      placeholder: 'e.g., Must be cloud-hosted (AWS preferred), data sovereignty in EU, must support SSO via Okta, API-first for future integrations, $50k/yr budget cap...',
      tall: false,
    },
    {
      id: 'successvision',
      label: 'What does success look like at 3 and 12 months post-launch?',
      hint: 'Paint the picture of what "done and successful" looks like.',
      placeholder: 'e.g., 3 months: all teams trained, live on system, old process decommissioned. 12 months: 30% reduction in process time, 95%+ data accuracy, zero Excel-based reporting...',
      tall: false,
    },
  ],
};

const PLATFORM_NAMES = {
  anaplan:    'Anaplan',
  salesforce: 'Salesforce',
  dashboard:  'Dashboard / Unidash',
  general:    'General',
};

const PLATFORM_EMOJIS = {
  anaplan:    '📊',
  salesforce: '☁️',
  dashboard:  '📈',
  general:    '⚙️',
};

// ── State ─────────────────────────────────────────────────────

const state = {
  currentStep: 1,
  platform: null,
  projectContext: {},
  platformAnswers: {},
  requirements: {},
  generatedMarkdown: '',
};

// ── DOM refs ──────────────────────────────────────────────────

const $ = id => document.getElementById(id);

// ── Step navigation ───────────────────────────────────────────

function goTo(step) {
  // Hide all panels
  document.querySelectorAll('.step-panel').forEach(p => p.classList.remove('active'));

  if (step === 'output') {
    $('step-output').classList.add('active');
    $('progress').style.display = 'none';
  } else {
    $(`step-${step}`).classList.add('active');
    $('progress').style.display = 'flex';
    state.currentStep = step;
    updateProgress(step);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function updateProgress(activeStep) {
  [1, 2, 3, 4].forEach(n => {
    const pill = $(`sp-${n}`);
    const conn = $(`sc-${n}`);
    pill.classList.remove('active', 'done');
    if (conn) conn.classList.remove('done');

    if (n < activeStep) {
      pill.classList.add('done');
      // Show checkmark in circle
      pill.querySelector('.circle').innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"
          stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px">
          <polyline points="20 6 9 17 4 12"/>
        </svg>`;
      if (conn) conn.classList.add('done');
    } else if (n === activeStep) {
      pill.classList.add('active');
      pill.querySelector('.circle').textContent = n;
    } else {
      pill.querySelector('.circle').textContent = n;
    }
  });
}

// ── Platform selection ────────────────────────────────────────

document.querySelectorAll('.platform-card').forEach(card => {
  const activate = () => {
    document.querySelectorAll('.platform-card').forEach(c => {
      c.classList.remove('selected');
      c.setAttribute('aria-pressed', 'false');
    });
    card.classList.add('selected');
    card.setAttribute('aria-pressed', 'true');
    state.platform = card.dataset.platform;
    $('next-1').disabled = false;
  };

  card.addEventListener('click', activate);
  card.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(); }
  });
});

// ── Step 1 → 2 ───────────────────────────────────────────────

$('next-1').addEventListener('click', () => {
  if (!state.platform) return;
  goTo(2);
});

// ── Step 2 → 3 ───────────────────────────────────────────────

$('next-2').addEventListener('click', () => {
  state.projectContext = {
    name:         $('proj-name').value.trim(),
    problem:      $('proj-problem').value.trim(),
    stakeholders: $('proj-stakeholders').value.trim(),
    goals:        $('proj-goals').value.trim(),
  };

  if (!state.projectContext.problem) {
    $('proj-problem').focus();
    $('proj-problem').style.borderColor = 'var(--error)';
    setTimeout(() => { $('proj-problem').style.borderColor = ''; }, 2000);
    return;
  }

  renderPlatformQuestions();
  goTo(3);
});

$('back-2').addEventListener('click', () => goTo(1));

// ── Render platform-specific questions ───────────────────────

function renderPlatformQuestions() {
  const questions = PLATFORM_QUESTIONS[state.platform] || [];
  $('step3-title').textContent = `${PLATFORM_NAMES[state.platform]} details`;

  const html = questions.map((q, i) => `
    <div class="card">
      <div class="card-title">Question ${i + 1} of ${questions.length}</div>
      <div class="field">
        <label for="pq-${q.id}">${q.label}</label>
        ${q.hint ? `<div class="field-hint">${q.hint}</div>` : ''}
        <textarea
          id="pq-${q.id}"
          ${q.tall ? 'class="tall"' : ''}
          placeholder="${q.placeholder}"
        >${state.platformAnswers[q.id] || ''}</textarea>
      </div>
    </div>
  `).join('');

  $('platform-questions').innerHTML = html;
}

// ── Step 3 → 4 ───────────────────────────────────────────────

$('next-3').addEventListener('click', () => {
  const questions = PLATFORM_QUESTIONS[state.platform] || [];
  state.platformAnswers = {};
  questions.forEach(q => {
    state.platformAnswers[q.id] = $(`pq-${q.id}`)?.value.trim() || '';
  });
  renderReview();
  goTo(4);
});

$('back-3').addEventListener('click', () => goTo(2));

// ── Render review summary ─────────────────────────────────────

function renderReview() {
  const p = state.platform;
  const ctx = state.projectContext;

  const banner = `
    <div class="review-banner">
      <div class="platform-badge">
        <span>${PLATFORM_EMOJIS[p]}</span>
        ${PLATFORM_NAMES[p]}
      </div>
      <div class="review-meta">
        <strong>${ctx.name || 'Untitled Project'}</strong>
        ${ctx.problem ? ` — ${ctx.problem.substring(0, 80)}${ctx.problem.length > 80 ? '…' : ''}` : ''}
      </div>
    </div>
  `;

  const items = [
    { label: 'Stakeholders', value: ctx.stakeholders },
    { label: 'Business Goals', value: ctx.goals },
    ...Object.entries(state.platformAnswers)
      .filter(([, v]) => v)
      .slice(0, 4)
      .map(([k, v]) => ({
        label: (PLATFORM_QUESTIONS[p] || []).find(q => q.id === k)?.label?.replace(/\?$/, '') || k,
        value: v,
      })),
  ].filter(i => i.value);

  const grid = `
    <div class="review-grid">
      ${items.map(item => `
        <div class="review-item">
          <div class="ri-label">${item.label}</div>
          <div class="ri-value">${item.value}</div>
        </div>
      `).join('')}
    </div>
  `;

  $('review-summary').innerHTML = banner + grid;
}

// ── Step 4 back ───────────────────────────────────────────────

$('back-4').addEventListener('click', () => goTo(3));

// ── Generate document ─────────────────────────────────────────

$('generate-btn').addEventListener('click', generateDocument);

async function generateDocument() {
  // Collect requirements
  state.requirements = {
    timeline:       $('req-timeline').value.trim(),
    budget:         $('req-budget').value.trim(),
    constraints:    $('req-constraints').value.trim(),
    successMetrics: $('req-metrics').value.trim(),
    notes:          $('req-notes').value.trim(),
  };

  // Build platform questions array for API
  const questions = PLATFORM_QUESTIONS[state.platform] || [];
  const platformQA = questions.map(q => ({
    question: q.label,
    answer: state.platformAnswers[q.id] || '',
  }));

  const payload = {
    platform: state.platform,
    projectContext: state.projectContext,
    platformQuestions: platformQA,
    requirements: state.requirements,
  };

  // Show loading overlay and switch to output panel
  $('loading-overlay').classList.add('active');
  $('error-banner').style.display = 'none';
  $('error-banner').innerHTML = '';

  goTo('output');

  state.generatedMarkdown = '';
  let rawBuffer = '';
  const outputEl = $('doc-output');
  outputEl.innerHTML = '<span class="cursor"></span>';

  try {
    const response = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`Server error: ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let partial = '';

    $('loading-overlay').classList.remove('active');

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      partial += decoder.decode(value, { stream: true });
      const lines = partial.split('\n');
      partial = lines.pop(); // keep incomplete line

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const payload = line.slice(6);
        if (payload === '[DONE]') continue;

        try {
          const parsed = JSON.parse(payload);
          if (parsed.error) throw new Error(parsed.error);
          if (parsed.text) {
            rawBuffer += parsed.text;
            state.generatedMarkdown = rawBuffer;
            // Render markdown with trailing cursor
            outputEl.innerHTML = marked.parse(rawBuffer) + '<span class="cursor"></span>';
            // Scroll to bottom gently
            window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
          }
        } catch (parseErr) {
          if (parseErr.message !== 'Unexpected end of JSON input') {
            throw parseErr;
          }
        }
      }
    }

    // Final render without cursor
    outputEl.innerHTML = marked.parse(state.generatedMarkdown || '*(No content generated)*');

  } catch (err) {
    $('loading-overlay').classList.remove('active');
    console.error('Generation failed:', err);

    const banner = $('error-banner');
    banner.style.display = 'flex';
    banner.className = 'error-msg';
    banner.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
      </svg>
      <span>Generation failed: ${err.message}. Please check your API key and try again.</span>
    `;
    outputEl.innerHTML = '';
  }
}

// ── Copy buttons ──────────────────────────────────────────────

$('copy-btn').addEventListener('click', async () => {
  if (!state.generatedMarkdown) return;
  try {
    await navigator.clipboard.writeText(state.generatedMarkdown);
    showToast('Markdown copied to clipboard');
  } catch {
    fallbackCopy(state.generatedMarkdown);
  }
});

$('copy-text-btn').addEventListener('click', async () => {
  const el = $('doc-output');
  if (!el.textContent) return;
  try {
    await navigator.clipboard.writeText(el.innerText);
    showToast('Plain text copied to clipboard');
  } catch {
    fallbackCopy(el.innerText);
  }
});

function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0';
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  document.body.removeChild(ta);
  showToast('Copied to clipboard');
}

// ── Reset ─────────────────────────────────────────────────────

$('reset-btn').addEventListener('click', () => {
  if (!confirm('Start over? Your current document will be lost.')) return;
  resetApp();
});

function resetApp() {
  state.platform = null;
  state.projectContext = {};
  state.platformAnswers = {};
  state.requirements = {};
  state.generatedMarkdown = '';

  // Clear form fields
  ['proj-name', 'proj-problem', 'proj-stakeholders', 'proj-goals',
   'req-timeline', 'req-budget', 'req-constraints', 'req-metrics', 'req-notes']
    .forEach(id => { const el = $(id); if (el) el.value = ''; });

  // Deselect platform cards
  document.querySelectorAll('.platform-card').forEach(c => {
    c.classList.remove('selected');
    c.setAttribute('aria-pressed', 'false');
  });

  $('next-1').disabled = true;
  $('doc-output').innerHTML = '';
  $('error-banner').style.display = 'none';
  $('progress').style.display = 'flex';

  goTo(1);
}

// ── Toast ─────────────────────────────────────────────────────

let toastTimer;
function showToast(msg) {
  const toast = $('toast');
  $('toast-msg').textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
}

// ── marked.js config ─────────────────────────────────────────

marked.setOptions({
  breaks: true,
  gfm: true,
});

// ── Init ──────────────────────────────────────────────────────

updateProgress(1);
