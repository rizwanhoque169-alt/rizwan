'use strict';
/* Run with: npm test or pnpm test (Node.js built-in test runner, zero extra dependencies) */
const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const { loadConfig, parseOrigins, isAllowedOrigin, readApiKey } = require('../src/config');
const { validateChatBody } = require('../src/validate');
const { SlidingLimiter } = require('../src/limiter');
const { buildSystemPrompt } = require('../src/prompt');
const { chatCompletion, extractText, formatContents } = require('../src/gemini');
const { createHandlers } = require('../src/handlers');

const cfg = loadConfig({
  ALLOWED_ORIGINS: 'https://me.github.io, http://localhost:8080/'
});

test('config: defaults to gemini-3.6-flash, exact origins only, reads GEMINI_API_KEY', () => {
  assert.strictEqual(cfg.model, 'gemini-3.6-flash');
  assert.strictEqual(cfg.provider, 'gemini');
  assert.deepStrictEqual(cfg.allowedOrigins, ['https://me.github.io', 'http://localhost:8080']);
  assert.deepStrictEqual(parseOrigins('*, https://a.com/path, https://ok.com'), ['https://ok.com']);
  assert.ok(isAllowedOrigin('https://ME.github.io/', cfg.allowedOrigins));
  assert.ok(!isAllowedOrigin('https://evil.com', cfg.allowedOrigins));
  assert.strictEqual(readApiKey({ GEMINI_API_KEY: 'your_gemini_api_key_here' }), '');
  assert.strictEqual(readApiKey({ GEMINI_API_KEY: ' AIzaSyTESTKEY123 ' }), 'AIzaSyTESTKEY123');
});

test('validate: accepts valid input, rejects bad input', () => {
  assert.ok(
    validateChatBody(
      {
        message: 'hi',
        history: [
          { role: 'user', content: 'a' },
          { role: 'assistant', content: 'b' }
        ],
        lang: 'bn',
        extra: 'x'
      },
      cfg
    ).ok
  );
  assert.deepStrictEqual(validateChatBody({ message: ' hello ', extra: 1 }, cfg).value, {
    message: 'hello',
    history: [],
    lang: 'en'
  });
  for (const bad of [
    null,
    [],
    'x',
    {},
    { message: 5 },
    { message: '   ' },
    { message: 'x'.repeat(1501) },
    { message: 'a', history: 'x' },
    { message: 'a', history: [{ role: 'system', content: 'x' }] },
    { message: 'a', history: new Array(17).fill({ role: 'user', content: 'x' }) },
    { message: 'a', lang: 'fr' }
  ]) {
    assert.strictEqual(validateChatBody(bad, cfg).ok, false, JSON.stringify(bad).slice(0, 50));
  }
  assert.strictEqual(validateChatBody({ message: 'a\u0000b' }, cfg).value.message, 'ab');
});

test('limiter: blocks after max, frees after window', () => {
  const l = new SlidingLimiter({ windowMs: 1000, max: 2 });
  assert.ok(l.hit('ip', 0).ok);
  assert.ok(l.hit('ip', 10).ok);
  const r = l.hit('ip', 20);
  assert.strictEqual(r.ok, false);
  assert.ok(r.retryAfterMs > 0);
  assert.ok(l.hit('other', 20).ok);
  assert.ok(l.hit('ip', 1100).ok);
});

test('prompt: system prompt includes portfolio facts, general AI instructions, no secrets inside', () => {
  const p = buildSystemPrompt('en');
  assert.ok(/Rizwanul Hoque/i.test(p));
  assert.ok(/Bengali/i.test(p));
  assert.ok(/MotionVerse 3D/i.test(p));
  assert.ok(/HTML5/i.test(p));
  assert.ok(!/AIzaSy|api[_ ]?key/i.test(p));
});

test('gemini client: formatContents alternates roles correctly', () => {
  const contents = formatContents(
    [
      { role: 'model', content: 'should be dropped since first must be user' },
      { role: 'user', content: 'first turn' },
      { role: 'user', content: 'second user turn merged' },
      { role: 'assistant', content: 'bot turn' }
    ],
    'current query'
  );
  assert.strictEqual(contents[0].role, 'user');
  assert.strictEqual(contents[0].parts[0].text, 'first turn\n\nsecond user turn merged');
  assert.strictEqual(contents[1].role, 'model');
  assert.strictEqual(contents[1].parts[0].text, 'bot turn');
  assert.strictEqual(contents[2].role, 'user');
  assert.strictEqual(contents[2].parts[0].text, 'current query');
});

test('gemini client: extractText filters thinking parts', () => {
  const mockResponse = {
    candidates: [
      {
        content: {
          parts: [
            { thought: true, text: 'Thinking about user prompt...' },
            { thought: false, text: 'Hello, I am RIZWAN GPT!' }
          ]
        }
      }
    ]
  };
  assert.strictEqual(extractText(mockResponse), 'Hello, I am RIZWAN GPT!');

  const mockTags = {
    candidates: [
      {
        content: {
          parts: [{ text: '<thought>Internal monologue</thought>Here is the solution.' }]
        }
      }
    ]
  };
  assert.strictEqual(extractText(mockTags), 'Here is the solution.');
});

test('gemini client: request shape and error mapping', async () => {
  let seen;
  const okFetch = async (url, init) => {
    seen = { url, init };
    return {
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [{ text: 'Gemini reply verified!' }]
            }
          }
        ]
      })
    };
  };

  const r = await chatCompletion({
    apiKey: 'AIzaSyTEST',
    apiUrl: 'https://test.api',
    model: 'gemini-3.6-flash',
    systemPrompt: 'System instructions',
    history: [{ role: 'user', content: 'hi' }],
    message: 'hello',
    maxTokens: 500,
    timeoutMs: 1000,
    fetchImpl: okFetch
  });

  assert.strictEqual(r.text, 'Gemini reply verified!');
  assert.strictEqual(seen.init.headers['x-goog-api-key'], 'AIzaSyTEST');
  const body = JSON.parse(seen.init.body);
  assert.ok(body.contents && body.contents.length > 0);
  assert.strictEqual(body.systemInstruction.parts[0].text, 'System instructions');

  const mk = (status) => async () => ({ ok: false, status, json: async () => ({}) });
  for (const [st, code] of [
    [429, 'ai_busy'],
    [401, 'ai_unavailable'],
    [403, 'ai_unavailable'],
    [500, 'ai_busy'],
    [503, 'ai_busy']
  ]) {
    await assert.rejects(
      chatCompletion({
        apiKey: 'K',
        apiUrl: 'u',
        model: 'm',
        history: [],
        message: 'x',
        fetchImpl: mk(st)
      }),
      (e) => e.code === code
    );
  }
});

/* ---- End-to-end testing with Node HTTP server ---- */
function startApp(handlers) {
  const srv = http.createServer((req, res) => {
    const p = req.url.split('?')[0];
    if (p === '/api/chat') {
      return req.method === 'POST'
        ? handlers.chat(req, res)
        : req.method === 'OPTIONS'
          ? handlers.preflight(req, res)
          : handlers.methodNotAllowed(req, res);
    }
    if (p === '/api/health') {
      return req.method === 'OPTIONS'
        ? handlers.preflight(req, res)
        : handlers.health(req, res);
    }
    handlers.notFound(req, res);
  });
  return new Promise((resolve) =>
    srv.listen(0, '127.0.0.1', () =>
      resolve({ srv, base: 'http://127.0.0.1:' + srv.address().port })
    )
  );
}

async function call(base, opts) {
  const r = await fetch(base + (opts.path || '/api/chat'), {
    method: opts.method || 'POST',
    headers: Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {}),
    body:
      opts.raw !== undefined
        ? opts.raw
        : opts.body
          ? JSON.stringify(opts.body)
          : undefined
  });
  let j = null;
  try {
    j = await r.json();
  } catch (e) {}
  return { status: r.status, headers: r.headers, json: j };
}

test('end-to-end: success, CORS, validation, limits, errors, privacy', async () => {
  const logs = [];
  let upstream = async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      candidates: [
        {
          content: {
            parts: [{ text: 'Live Gemini response verified' }]
          }
        }
      ]
    })
  });

  const c = loadConfig({
    ALLOWED_ORIGINS: 'https://me.github.io',
    RATE_LIMIT_PER_MINUTE: '5',
    MAX_CONCURRENT: '2'
  });
  const h = createHandlers(c, {
    getApiKey: () => 'AIzaSy-SECRET-KEY',
    fetch: (...a) => upstream(...a),
    log: (l) => logs.push(l)
  });
  const { srv, base } = await startApp(h);

  try {
    const good = { Origin: 'https://me.github.io' };
    let r = await call(base, {
      headers: good,
      body: { message: 'Hello PRIVATE-QUERY-999', history: [], lang: 'en' }
    });
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.json.reply, 'Live Gemini response verified');
    assert.strictEqual(r.json.provider, 'gemini');
    assert.strictEqual(r.headers.get('access-control-allow-origin'), 'https://me.github.io');
    assert.ok(!JSON.stringify(r.json).includes('SECRET-KEY'));

    // Check health endpoint
    r = await call(base, { method: 'GET', path: '/api/health', headers: good });
    assert.deepStrictEqual(r.json, {
      ok: true,
      ai: true,
      provider: 'gemini',
      model: 'gemini-3.6-flash'
    });

    // CORS rejection
    r = await call(base, { headers: { Origin: 'https://evil.com' }, body: { message: 'x' } });
    assert.strictEqual(r.status, 403);
    assert.strictEqual(r.headers.get('access-control-allow-origin'), null);

    // OPTIONS preflight
    r = await call(base, {
      method: 'OPTIONS',
      path: '/api/chat',
      headers: Object.assign({ 'Access-Control-Request-Method': 'POST' }, good)
    });
    assert.strictEqual(r.status, 204);

    // Validation errors
    r = await call(base, {
      headers: Object.assign({ 'Content-Type': 'text/plain' }, good),
      raw: 'hi'
    });
    assert.strictEqual(r.status, 415);
    r = await call(base, { headers: good, raw: '{not json' });
    assert.strictEqual(r.status, 400);
    r = await call(base, { headers: good, body: { message: '' } });
    assert.strictEqual(r.status, 400);

    // Missing API key -> 503 ai_unavailable
    const hNoKey = createHandlers(
      loadConfig({ ALLOWED_ORIGINS: 'https://me.github.io' }),
      { getApiKey: () => '', log: (l) => logs.push(l) }
    );
    const sNoKey = await startApp(hNoKey);
    r = await call(sNoKey.base, { headers: good, body: { message: 'q' } });
    sNoKey.srv.close();
    assert.strictEqual(r.status, 503);
    assert.strictEqual(r.json.error, 'ai_unavailable');

    // Privacy: nothing the visitor wrote or secret key appears in logs
    const all = logs.join('\n');
    assert.ok(!all.includes('PRIVATE-QUERY-999'));
    assert.ok(!all.includes('SECRET-KEY'));
  } finally {
    srv.close();
  }
});
