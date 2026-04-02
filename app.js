/* ============================================================
   Solution Design Agent — Frontend Logic
   ============================================================ */

// ── Platform question definitions ────────────────────────────

const PLATFORM_QUESTIONS = {
  anaplan: [
    {
      id: 'process',
      label: 'What business process and planning logic are you building?',
      hint: 'Describe the core planning process, key calculations, and dimensions (e.g. time, geography, product hierarchies).',
      placeholder: 'e.g., Sales quota planning — bottoms-up monthly forecasts by rep, rolled up by region and business unit. Key calc: attainment % vs quota, top-down allocation by revenue potential. Dimensions: Geography (Country > Region > Territory), Products (Division > SKU), Time (FY > Q > Month).',
      tall: true,
    },
    {
      id: 'datasources',
      label: 'What data sources feed in, and who are the users?',
      hint: 'List source systems and integration methods, then describe user roles and workflows.',
      placeholder: 'e.g., Salesforce CRM (daily API sync via CloudWorks), SAP ERP actuals (monthly flat file), HR headcount (weekly export). Users: 60 AEs enter forecasts; 12 Regional Managers adjust; VP Sales reviews roll-up; Finance locks and publishes. ~75 total.',
      tall: false,
    },
  ],
  salesforce: [
    {
      id: 'process',
      label: 'What is the core business process and which Salesforce Clouds are in scope?',
      hint: 'Describe the end-to-end process and the specific Salesforce products involved.',
      placeholder: 'e.g., Lead-to-close using Sales Cloud + CPQ: web lead → MQL → opportunity → quote generation → contract close. Custom "Partner" object, separate record types for SMB vs Enterprise, approval workflow for discounts >20%.',
      tall: true,
    },
    {
      id: 'integrations',
      label: 'What external systems integrate, and what automation or reporting is needed?',
      hint: 'List integration points and describe automation flows, reporting, and analytics requirements.',
      placeholder: 'e.g., HubSpot lead sync, SAP ERP for order status, DocuSign for e-signatures. Automation: auto lead assignment by territory, stage-progression tasks. Reporting: exec pipeline dashboard by region/segment, daily activity summary email to managers.',
      tall: false,
    },
  ],
  dashboard: [
    {
      id: 'metrics',
      label: 'What metrics and KPIs must the dashboard show, and who will use it?',
      hint: 'List the key business metrics and describe the audience and decisions they need to make.',
      placeholder: 'e.g., Revenue vs target, ARR growth, pipeline coverage, win rate, ACV by segment, churn/NRR. CRO reviews weekly to call the number; RevOps monitors daily for pipeline gaps; Board-level QBR view. Daily refresh by 7am PT, QTD/YTD comparisons vs prior period.',
      tall: true,
    },
    {
      id: 'datasources',
      label: 'What are the data sources, and what filtering or drill-down is required?',
      hint: 'Describe where data lives, freshness requirements, and how users need to explore the data.',
      placeholder: 'e.g., Salesforce CRM (pipeline source of truth), Snowflake/dbt (transformed actuals), Google Sheets (manual targets). Filters: region, team, rep, segment, product. Drill from company → region → rep. Click-through to source SF records.',
      tall: false,
    },
  ],
  general: [
    {
      id: 'currentstate',
      label: 'What is the current state, tech stack, and key pain points?',
      hint: 'Describe what exists today, the existing tools/systems, and why the current approach is not working.',
      placeholder: 'e.g., Today: manual Excel files shared by email, 3-day consolidation cycle, inconsistent data across 12 teams. Tech stack: Salesforce CRM, SAP ERP, Snowflake, Google Workspace, Okta for SSO. Pain: no real-time visibility, version chaos, data quality issues.',
      tall: true,
    },
    {
      id: 'users',
      label: 'Who are the users, and what does success look like?',
      hint: 'Describe the user base, skill levels, and the measurable outcomes that define a successful project.',
      placeholder: 'e.g., 200 field sales reps (non-technical), 10 RevOps analysts, 5 IT admins. Success at 3 months: all teams live, old process decommissioned. At 12 months: cycle time cut from 3 days to 4 hours, 95%+ data accuracy, zero Excel-based reporting.',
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

// ── Download as .docx ────────────────────────────────────────

$('download-docx-btn').addEventListener('click', () => {
  if (!state.generatedMarkdown) return;

  const projectName = state.projectContext.name || 'Solution Design Document';
  const fileName = projectName.replace(/[^a-z0-9]/gi, '_').replace(/_+/g, '_') + '.docx';

  // Convert rendered HTML to a full HTML document for html-docx-js
  const renderedHtml = marked.parse(state.generatedMarkdown);
  const fullHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; color: #1a1a1a; }
        h1 { font-size: 20pt; color: #1a1a2e; border-bottom: 2px solid #3b82f6; padding-bottom: 6pt; }
        h2 { font-size: 15pt; color: #1e3a5f; margin-top: 18pt; }
        h3 { font-size: 12pt; color: #1e3a5f; }
        p, li { line-height: 1.5; }
        table { border-collapse: collapse; width: 100%; margin: 12pt 0; }
        th, td { border: 1px solid #d1d5db; padding: 6pt 8pt; text-align: left; }
        th { background-color: #eff6ff; font-weight: bold; }
        code { background: #f3f4f6; padding: 1pt 4pt; border-radius: 3pt; font-size: 10pt; }
        pre { background: #f3f4f6; padding: 10pt; border-radius: 4pt; }
        blockquote { border-left: 3px solid #3b82f6; margin-left: 0; padding-left: 12pt; color: #4b5563; }
      </style>
    </head>
    <body>${renderedHtml}</body>
    </html>
  `;

  const blob = htmlDocx.asBlob(fullHtml);
  saveAs(blob, fileName);
  showToast('Document downloaded');
});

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
