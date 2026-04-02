/* ============================================================
   Solution Design Agent — Chat Interface
   ============================================================ */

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

const PLATFORM_DESCS = {
  anaplan:    'Connected planning models',
  salesforce: 'CRM & cloud platform',
  dashboard:  'BI & data visualisation',
  general:    'Custom implementation',
};

const OPENING_MESSAGES = {
  anaplan:    "Great — let's design your Anaplan solution. Start by telling me: what's the core business process you're trying to plan or forecast, and what's broken about how it works today?",
  salesforce: "Let's build your Salesforce solution. First: what's the end-to-end business process you're trying to improve or automate, and where is it currently falling short?",
  dashboard:  "Let's design your dashboard. Tell me: what's the key business decision this needs to support, and who's the primary person making that call?",
  general:    "Let's design your solution. Start here: what problem are you trying to solve, and what does the current situation look like today?",
};

// Phrases that signal the AI has enough context to draft
const READY_PHRASES = [
  'let me draft', 'i have enough', 'i have a solid', 'i have a clear',
  'let me write', 'i have what i need', 'good — i have', 'good—i have',
  'let me now draft', "let's put together", 'enough to design',
];

// ── State ─────────────────────────────────────────────────────

const state = {
  platform:         null,
  messages:         [],
  documentMarkdown: '',
  isAiResponding:   false,
  isDocGenerating:  false,
  userMessageCount: 0,
};

// ── DOM helpers ───────────────────────────────────────────────

const $ = id => document.getElementById(id);

// ── Init ──────────────────────────────────────────────────────

function init() {
  renderPlatformSelector();

  $('chat-input').addEventListener('input', onInputChange);
  $('chat-input').addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!$('send-btn').disabled) sendMessage();
    }
  });
  $('send-btn').addEventListener('click', sendMessage);
  $('new-chat-btn').addEventListener('click', resetChat);
  $('export-docx-btn').addEventListener('click', exportDocx);
}

// ── Platform selector ─────────────────────────────────────────

function renderPlatformSelector() {
  const platforms = ['anaplan', 'salesforce', 'dashboard', 'general'];

  const grid = platforms.map(p => `
    <button class="platform-btn" data-platform="${p}">
      <span class="pb-emoji">${PLATFORM_EMOJIS[p]}</span>
      <div class="pb-name">${PLATFORM_NAMES[p]}</div>
      <div class="pb-desc">${PLATFORM_DESCS[p]}</div>
    </button>
  `).join('');

  const msgEl = appendRawMessage('ai', `
    <div class="platform-select-card">
      <p class="ps-prompt">Hi! I'm your solution design partner. Choose a platform to get started, then describe your project and I'll ask the right questions.</p>
      <div class="platform-grid-inline">${grid}</div>
    </div>
  `);

  msgEl.querySelectorAll('.platform-btn').forEach(btn => {
    btn.addEventListener('click', () => selectPlatform(btn.dataset.platform));
  });
}

function selectPlatform(platform) {
  state.platform = platform;

  // Replace selector with confirmation chip
  const firstMsg = $('messages').querySelector('.msg');
  if (firstMsg) {
    firstMsg.querySelector('.msg-bubble').innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;padding:2px 0">
        <span style="font-size:22px">${PLATFORM_EMOJIS[platform]}</span>
        <div>
          <div style="font-weight:700;font-size:14px;color:var(--text)">${PLATFORM_NAMES[platform]}</div>
          <div style="font-size:12px;color:var(--text-muted)">Platform selected</div>
        </div>
      </div>
    `;
  }

  $('chat-input-area').style.display = 'block';
  $('new-chat-btn').style.display = 'flex';

  setTimeout(() => {
    appendTextMessage('ai', OPENING_MESSAGES[platform]);
    $('chat-input').focus();
  }, 180);
}

// ── Message rendering ─────────────────────────────────────────

function appendTextMessage(role, text) {
  const msgEl = document.createElement('div');
  msgEl.className = `msg ${role}`;
  const bubble = document.createElement('div');
  bubble.className = 'msg-bubble';
  bubble.textContent = text;
  msgEl.appendChild(bubble);
  $('messages').appendChild(msgEl);
  scrollMessages();
  return msgEl;
}

function appendRawMessage(role, html) {
  const msgEl = document.createElement('div');
  msgEl.className = `msg ${role}`;
  const bubble = document.createElement('div');
  bubble.className = 'msg-bubble';
  bubble.innerHTML = html;
  msgEl.appendChild(bubble);
  $('messages').appendChild(msgEl);
  scrollMessages();
  return msgEl;
}

function appendTypingIndicator() {
  const el = document.createElement('div');
  el.className = 'typing-wrap';
  el.id = 'typing-indicator';
  el.innerHTML = `
    <div class="typing-indicator">
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
    </div>`;
  $('messages').appendChild(el);
  scrollMessages();
  return el;
}

function scrollMessages() {
  const el = $('messages');
  el.scrollTop = el.scrollHeight;
}

// ── Input handling ────────────────────────────────────────────

function onInputChange() {
  const val = $('chat-input').value.trim();
  $('send-btn').disabled = !val || state.isAiResponding;

  // Auto-resize textarea
  const ta = $('chat-input');
  ta.style.height = 'auto';
  ta.style.height = Math.min(ta.scrollHeight, 120) + 'px';
}

async function sendMessage() {
  const input = $('chat-input');
  const text = input.value.trim();
  if (!text || state.isAiResponding) return;

  input.value = '';
  input.style.height = 'auto';
  $('send-btn').disabled = true;

  appendTextMessage('user', text);
  state.messages.push({ role: 'user', content: text });
  state.userMessageCount++;
  state.isAiResponding = true;

  await streamChatReply();

  // Start/refresh document after 2nd user message
  if (state.userMessageCount >= 2 && !state.isDocGenerating) {
    streamDocument();
  }

  state.isAiResponding = false;
  $('send-btn').disabled = !$('chat-input').value.trim();
  $('chat-input').focus();
}

// ── Stream AI chat reply ──────────────────────────────────────

async function streamChatReply() {
  const typingEl = appendTypingIndicator();

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ platform: state.platform, messages: state.messages }),
    });

    if (!res.ok) throw new Error(`Server error ${res.status}`);

    typingEl.remove();

    // Create streaming message bubble
    const msgEl = document.createElement('div');
    msgEl.className = 'msg ai';
    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble';
    msgEl.appendChild(bubble);
    $('messages').appendChild(msgEl);

    let fullText = '';
    await readSSEStream(res, chunk => {
      fullText += chunk;
      bubble.textContent = fullText;
      scrollMessages();
    });

    state.messages.push({ role: 'assistant', content: fullText });

    // If AI signals it has enough context, trigger document generation
    const lower = fullText.toLowerCase();
    if (READY_PHRASES.some(p => lower.includes(p)) && !state.isDocGenerating) {
      setTimeout(() => streamDocument(), 600);
    }

  } catch (err) {
    typingEl?.remove();
    appendTextMessage('ai', `Something went wrong: ${err.message}. Please try again.`);
  }
}

// ── Stream document generation ────────────────────────────────

async function streamDocument() {
  if (state.isDocGenerating || state.messages.length < 2) return;
  state.isDocGenerating = true;

  setDocStatus('generating', 'Generating…');

  const placeholder = $('doc-placeholder');
  const content = $('doc-content');
  placeholder.style.display = 'none';
  content.style.display = 'block';

  let buffer = '';

  try {
    const res = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        platform: state.platform,
        conversation: state.messages,
      }),
    });

    if (!res.ok) throw new Error(`Server error ${res.status}`);

    await readSSEStream(res, chunk => {
      buffer += chunk;
      state.documentMarkdown = buffer;
      content.innerHTML = marked.parse(buffer) + '<span class="cursor"></span>';
    });

    content.innerHTML = marked.parse(state.documentMarkdown || '*(No content generated)*');
    setDocStatus('done', 'Updated just now');
    $('export-docx-btn').style.display = 'flex';

  } catch (err) {
    setDocStatus('error', 'Generation failed — try again');
    console.error('Doc generation failed:', err);
  } finally {
    state.isDocGenerating = false;
  }
}

// ── SSE stream reader ─────────────────────────────────────────

async function readSSEStream(response, onText) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let partial = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    partial += decoder.decode(value, { stream: true });
    const lines = partial.split('\n');
    partial = lines.pop();

    for (const line of lines) {
      if (!line.startsWith('data: ')) continue;
      const payload = line.slice(6);
      if (payload === '[DONE]') continue;
      try {
        const parsed = JSON.parse(payload);
        if (parsed.error) throw new Error(parsed.error);
        if (parsed.text) onText(parsed.text);
      } catch (e) {
        if (e.message !== 'Unexpected end of JSON input') throw e;
      }
    }
  }
}

// ── Doc status ────────────────────────────────────────────────

function setDocStatus(type, text) {
  const el = $('doc-status');
  el.className = type === 'generating' ? 'doc-status generating' : 'doc-status';
  el.textContent = text;
}

// ── Export to Word ────────────────────────────────────────────

function exportDocx() {
  if (!state.documentMarkdown) return;

  const rendered = marked.parse(state.documentMarkdown);
  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
    body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; color: #1a1a1a; margin: 48pt; }
    h1 { font-size: 20pt; color: #1a1a2e; border-bottom: 2pt solid #3b82f6; padding-bottom: 6pt; margin-bottom: 18pt; }
    h2 { font-size: 14pt; color: #1e3a5f; margin-top: 20pt; margin-bottom: 8pt; }
    h3 { font-size: 12pt; color: #1e3a5f; margin-top: 14pt; margin-bottom: 6pt; }
    p, li { line-height: 1.5; margin-bottom: 6pt; }
    table { border-collapse: collapse; width: 100%; margin: 10pt 0; }
    th, td { border: 1pt solid #d1d5db; padding: 5pt 8pt; text-align: left; font-size: 10pt; }
    th { background: #eff6ff; font-weight: bold; }
    tr:nth-child(even) { background: #fafbfc; }
    code { font-family: Consolas, monospace; background: #f3f4f6; padding: 1pt 3pt; font-size: 9pt; }
    blockquote { border-left: 3pt solid #3b82f6; margin: 8pt 0; padding: 6pt 12pt; background: #eff6ff; }
  </style></head><body>${rendered}</body></html>`;

  const blob = htmlDocx.asBlob(html);
  const name = `Solution_Design_${PLATFORM_NAMES[state.platform] || 'Document'}.docx`.replace(/\s+/g, '_');
  saveAs(blob, name);
  showToast('Document exported');
}

// ── Reset ─────────────────────────────────────────────────────

function resetChat() {
  if (state.documentMarkdown && !confirm('Start a new chat? Your current document will be lost.')) return;

  state.platform         = null;
  state.messages         = [];
  state.documentMarkdown = '';
  state.isAiResponding   = false;
  state.isDocGenerating  = false;
  state.userMessageCount = 0;

  $('messages').innerHTML        = '';
  $('doc-content').innerHTML     = '';
  $('doc-content').style.display = 'none';
  $('doc-placeholder').style.display = 'flex';
  $('chat-input-area').style.display  = 'none';
  $('new-chat-btn').style.display     = 'none';
  $('export-docx-btn').style.display  = 'none';
  $('chat-input').value          = '';
  $('chat-input').style.height   = 'auto';
  $('send-btn').disabled         = true;
  setDocStatus('', '');

  renderPlatformSelector();
}

// ── Toast ─────────────────────────────────────────────────────

let toastTimer;
function showToast(msg) {
  $('toast-msg').textContent = msg;
  $('toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('show'), 2800);
}

// ── marked config ─────────────────────────────────────────────

marked.setOptions({ breaks: true, gfm: true });

init();
