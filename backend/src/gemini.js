'use strict';
/* Google Gemini API Client for RIZWAN GPT.
   Calls the official Google Gemini API (generateContent).
   The API key is passed per call and is NEVER logged, exposed, or returned. */

class AiError extends Error {
  constructor(code, status, detail) {
    super(code);
    this.code = code;
    this.status = status;
    this.detail = detail || '';
  }
}

/**
 * Extracts generated text from Gemini API response candidates.
 * Strips out thinking blocks/parts (e.g. thought: true or <thought> tags).
 */
function extractText(data) {
  const candidate = data && data.candidates && data.candidates[0];
  if (!candidate) return '';

  const content = candidate.content;
  if (!content || !Array.isArray(content.parts)) return '';

  // Filter out thinking parts (where part.thought === true)
  const nonThoughtParts = content.parts
    .filter((p) => p && !p.thought && typeof p.text === 'string')
    .map((p) => p.text);

  let text = nonThoughtParts.join('');
  if (!text) {
    // Fallback if no parts had thought: false specified
    text = content.parts
      .map((p) => (p && typeof p.text === 'string' ? p.text : ''))
      .join('');
  }

  // Strip any internal XML thinking tags if present
  text = text.replace(/<(?:thought|think)>[\s\S]*?<\/(?:thought|think)>/gi, '').trim();
  return text.slice(0, 8000);
}

/**
 * Converts conversation history and current message into Gemini contents array.
 * Ensures alternating 'user' and 'model' turns, starting with 'user'.
 */
function formatContents(history, currentMessage) {
  const contents = [];
  const hist = Array.isArray(history) ? history : [];

  let lastRole = null;
  for (const h of hist) {
    if (!h || typeof h.content !== 'string') continue;
    const text = h.content.trim();
    if (!text) continue;

    const role = h.role === 'assistant' || h.role === 'model' ? 'model' : 'user';

    if (role === lastRole && contents.length > 0) {
      // Merge consecutive same-role turns to satisfy Gemini alternation rule
      contents[contents.length - 1].parts[0].text += '\n\n' + text;
    } else {
      contents.push({ role, parts: [{ text }] });
      lastRole = role;
    }
  }

  // Ensure first turn is user turn
  if (contents.length > 0 && contents[0].role !== 'user') {
    contents.shift();
  }

  // Add the current user message
  const userText = String(currentMessage || '').trim();
  if (contents.length > 0 && contents[contents.length - 1].role === 'user') {
    contents[contents.length - 1].parts[0].text += '\n\n' + userText;
  } else {
    contents.push({ role: 'user', parts: [{ text: userText }] });
  }

  // Guarantee at least one valid user turn
  if (contents.length === 0) {
    contents.push({ role: 'user', parts: [{ text: userText || 'Hello' }] });
  }

  return contents;
}

/**
 * Executes a chat request to Google Gemini API.
 */
async function chatCompletion(opts) {
  const fetchImpl = opts.fetchImpl || globalThis.fetch;
  if (typeof fetchImpl !== 'function') {
    throw new AiError('ai_unavailable', 503, 'no fetch');
  }

  const model = opts.model || 'gemini-3.6-flash';
  const apiUrl = opts.apiUrl || `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), opts.timeoutMs || 30000);

  const payload = {
    contents: formatContents(opts.history, opts.message),
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: opts.maxTokens || 1024
    }
  };

  if (opts.systemPrompt) {
    payload.systemInstruction = {
      parts: [{ text: opts.systemPrompt }]
    };
  }

  let r;
  try {
    r = await fetchImpl(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': opts.apiKey,
        'User-Agent': 'RIZWAN-GPT/2.0'
      },
      body: JSON.stringify(payload),
      signal: ctl.signal
    });
  } catch (e) {
    clearTimeout(timer);
    if (e && e.name === 'AbortError') {
      throw new AiError('ai_timeout', 504, 'timeout');
    }
    throw new AiError('ai_error', 502, 'network');
  }

  try {
    if (!r.ok) {
      if (r.status === 429) {
        // Try to detect QUOTA_EXHAUSTED vs transient rate limit
        let errData = null;
        try { errData = await r.json(); } catch (_) {}
        const errMsg = (errData && errData.error && errData.error.message) || '';
        const details = (errData && errData.error && Array.isArray(errData.error.details)) ? errData.error.details : [];
        const reason = details.map(d => d.reason || '').join(' ');
        if (/quota_exhausted|quota exceeded/i.test(reason) || /quota/i.test(errMsg)) {
          throw new AiError('ai_quota', 429, 'quota_exhausted');
        }
        throw new AiError('ai_busy', 429, 'upstream 429');
      }
      if (r.status === 401 || r.status === 403) {
        throw new AiError('ai_unavailable', 503, 'upstream ' + r.status);
      }
      if (r.status === 400) {
        let errJson = null;
        try { errJson = await r.json(); } catch (_) {}
        const msg = (errJson && errJson.error && errJson.error.message) || '';
        if (/api[_ ]?key/i.test(msg) || /invalid.*argument/i.test(msg) && /key/i.test(msg)) {
          throw new AiError('ai_unavailable', 503, 'invalid_key');
        }
        throw new AiError('ai_error', 400, 'upstream 400');
      }
      if (r.status >= 500) {
        throw new AiError('ai_busy', 503, 'upstream ' + r.status);
      }
      throw new AiError('ai_error', 502, 'upstream ' + r.status);
    }

    let data;
    try {
      data = await r.json();
    } catch (e) {
      throw new AiError('ai_error', 502, 'bad json');
    }

    const text = extractText(data);
    if (!text) {
      const candidate = data && data.candidates && data.candidates[0];
      const finishReason = candidate && candidate.finishReason;
      if (finishReason === 'SAFETY') {
        throw new AiError('ai_error', 502, 'safety_blocked');
      }
      throw new AiError('ai_error', 502, 'empty reply');
    }

    return { text, model };
  } catch (e) {
    if (e instanceof AiError) throw e;
    if (e && e.name === 'AbortError') throw new AiError('ai_timeout', 504, 'timeout');
    throw new AiError('ai_error', 502, 'read');
  } finally {
    clearTimeout(timer);
  }
}

module.exports = {
  chatCompletion,
  extractText,
  formatContents,
  AiError
};
