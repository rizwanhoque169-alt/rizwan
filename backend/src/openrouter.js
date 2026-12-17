'use strict';
/* One call to OpenRouter's Chat Completions API. The API key is passed in per call and is never logged or returned. */
class AiError extends Error {
  constructor(code, status, detail) { super(code); this.code = code; this.status = status; this.detail = detail || ''; }
}

function extractText(data) {
  const c = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
  let text = '';
  if (typeof c === 'string') text = c;
  else if (Array.isArray(c)) text = c.map((p) => (p && typeof p.text === 'string' ? p.text : '')).join('');
  return text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim().slice(0, 4000);
}

async function chatCompletion(opts) {
  const fetchImpl = opts.fetchImpl || globalThis.fetch;
  if (typeof fetchImpl !== 'function') throw new AiError('ai_unavailable', 503, 'no fetch');
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), opts.timeoutMs);
  let r;
  try {
    r = await fetchImpl(opts.apiUrl, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + opts.apiKey, 'Content-Type': 'application/json', 'HTTP-Referer': opts.referer || 'https://localhost', 'X-Title': 'RIZWAN GPT' },
      /* model is the fixed free router; no "models" fallback list, no routing options */
      body: JSON.stringify({ model: opts.model, messages: opts.messages, max_tokens: opts.maxTokens, temperature: 0.6, stream: false }),
      signal: ctl.signal
    });
  } catch (e) {
    clearTimeout(timer);
    if (e && e.name === 'AbortError') throw new AiError('ai_timeout', 504, 'timeout');
    throw new AiError('ai_error', 502, 'network');
  }
  try {
    if (!r.ok) {
      if (r.status === 429) throw new AiError('ai_busy', 429, 'upstream 429');
      if (r.status === 401 || r.status === 402 || r.status === 403) throw new AiError('ai_unavailable', 503, 'upstream ' + r.status);
      throw new AiError('ai_error', 502, 'upstream ' + r.status);
    }
    let data;
    try { data = await r.json(); } catch (e) { throw new AiError('ai_error', 502, 'bad json'); }
    const text = extractText(data);
    if (!text) throw new AiError('ai_error', 502, 'empty reply');
    return { text, model: typeof data.model === 'string' ? data.model.slice(0, 80) : opts.model };
  } catch (e) {
    if (e instanceof AiError) throw e;
    if (e && e.name === 'AbortError') throw new AiError('ai_timeout', 504, 'timeout');
    throw new AiError('ai_error', 502, 'read');
  } finally { clearTimeout(timer); }
}

module.exports = { chatCompletion, AiError, extractText };
