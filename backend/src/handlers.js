'use strict';
/* Request handlers for RIZWAN GPT backend.
   Zero storage: no database, no files, and visitor message contents are NEVER logged. */
const { isAllowedOrigin, readApiKey } = require('./config');
const { SlidingLimiter } = require('./limiter');
const { validateChatBody } = require('./validate');
const { buildSystemPrompt } = require('./prompt');
const { chatCompletion, AiError } = require('./gemini');

class HttpError extends Error {
  constructor(status, code, message) {
    super(code);
    this.status = status;
    this.code = code;
    this.userMessage = message;
  }
}

const MESSAGES = {
  forbidden_origin: 'This website is not allowed to use the API.',
  unsupported_media_type: 'Send the request as application/json.',
  payload_too_large: 'The message is too large.',
  invalid_request: 'The request is not valid.',
  rate_limited: 'Too many messages. Please wait a moment and try again.',
  ai_unavailable: 'The AI is not available right now. Please verify GEMINI_API_KEY.',
  ai_quota: 'The AI quota has been exhausted. Please try again in a few minutes.',
  ai_busy: 'The AI is busy or rate-limited right now. Please try again in a minute.',
  ai_timeout: 'The AI took too long to answer.',
  ai_error: 'The AI could not process the answer right now.',
  method_not_allowed: 'Use POST /api/chat.',
  not_found: 'Not found.',
  server_error: 'Something went wrong on the server.'
};

function createHandlers(config, deps) {
  deps = deps || {};
  const getKey = deps.getApiKey || (() => readApiKey(process.env));
  const log = deps.log || ((line) => console.log(line));
  const minute = new SlidingLimiter({ windowMs: 60 * 1000, max: config.perMinute });
  const hour = new SlidingLimiter({ windowMs: 60 * 60 * 1000, max: config.perHour });
  let active = 0;

  const sweeper = setInterval(() => {
    minute.sweep();
    hour.sweep();
  }, 60 * 1000);
  if (sweeper.unref) sweeper.unref();

  function secure(res) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
  }

  function send(res, status, obj, headers) {
    if (res.headersSent) return;
    res.statusCode = status;
    secure(res);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    if (headers) {
      for (const k of Object.keys(headers)) {
        res.setHeader(k, headers[k]);
      }
    }
    res.end(JSON.stringify(obj));
  }

  function fail(res, status, code, extra, headers) {
    send(
      res,
      status,
      Object.assign({ error: code, message: MESSAGES[code] || MESSAGES.server_error }, extra || {}),
      headers
    );
  }

  /* CORS: only explicitly approved origins in ALLOWED_ORIGINS receive access headers.
     Requests without an Origin (curl, local backend scripts) are permitted with rate-limiting. */
  function cors(req, res) {
    const origin = req.headers.origin;
    if (!origin) return true;
    if (!isAllowedOrigin(origin, config.allowedOrigins)) return false;
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Max-Age', '600');
    return true;
  }

  function clientIp(req) {
    const n = config.trustProxy;
    if (n > 0) {
      const xff = String(req.headers['x-forwarded-for'] || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (xff.length) return xff[Math.max(0, xff.length - n)];
    }
    return (req.socket && req.socket.remoteAddress) || 'unknown';
  }

  function readJson(req) {
    return new Promise((resolve, reject) => {
      const declared = parseInt(req.headers['content-length'] || '0', 10);
      if (declared > config.bodyLimitBytes) return reject(new HttpError(413, 'payload_too_large'));
      const chunks = [];
      let size = 0;
      let done = false;

      req.on('data', (c) => {
        if (done) return;
        size += c.length;
        if (size > config.bodyLimitBytes) {
          done = true;
          chunks.length = 0;
          return reject(new HttpError(413, 'payload_too_large'));
        }
        chunks.push(c);
      });

      req.on('end', () => {
        if (done) return;
        done = true;
        try {
          resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
        } catch (e) {
          reject(new HttpError(400, 'invalid_request', 'The request is not valid JSON.'));
        }
      });

      req.on('error', () => {
        if (!done) {
          done = true;
          reject(new HttpError(400, 'invalid_request'));
        }
      });
    });
  }

  async function chat(req, res) {
    const t0 = Date.now();
    let outcome = 'error';

    try {
      if (!cors(req, res)) {
        outcome = 'forbidden_origin';
        return fail(res, 403, 'forbidden_origin');
      }

      const ct = String(req.headers['content-type'] || '').toLowerCase();
      if (ct.indexOf('application/json') !== 0) {
        outcome = 'unsupported_media_type';
        return fail(res, 415, 'unsupported_media_type');
      }

      const ip = clientIp(req);
      const m = minute.hit(ip);
      const h = m.ok ? hour.hit(ip) : null;
      if (!m.ok || !h.ok) {
        const ms = (!m.ok ? m : h).retryAfterMs;
        const secs = Math.ceil(ms / 1000);
        outcome = 'rate_limited';
        return fail(
          res,
          429,
          'rate_limited',
          { retryAfterSeconds: secs },
          { 'Retry-After': String(secs) }
        );
      }

      const body = await readJson(req);
      const v = validateChatBody(body, config);
      if (!v.ok) {
        outcome = 'invalid_request';
        return fail(res, 400, 'invalid_request', { detail: v.message });
      }

      const apiKey = getKey();
      if (!apiKey) {
        outcome = 'no_key';
        return fail(res, 503, 'ai_unavailable');
      }

      if (active >= config.maxConcurrent) {
        outcome = 'busy';
        return fail(res, 503, 'ai_busy', null, { 'Retry-After': '10' });
      }

      active++;
      let out;
      try {
        out = await chatCompletion({
          apiKey,
          apiUrl: config.apiUrl,
          model: config.model,
          systemPrompt: buildSystemPrompt(v.value.lang),
          history: v.value.history,
          message: v.value.message,
          maxTokens: config.maxTokens,
          timeoutMs: config.timeoutMs,
          fetchImpl: deps.fetch
        });
      } finally {
        active--;
      }

      outcome = 'ok';
      return send(res, 200, {
        reply: out.text,
        model: out.model,
        provider: 'gemini'
      });
    } catch (e) {
      if (e instanceof HttpError) {
        outcome = e.code;
        return fail(
          res,
          e.status,
          e.code,
          e.userMessage && e.status === 400 ? { detail: e.userMessage } : null
        );
      }
      if (e instanceof AiError) {
        outcome = e.code + (e.detail ? ':' + e.detail : '');
        const retryAfter = e.code === 'ai_quota' ? '300' : e.code === 'ai_busy' ? '30' : null;
        return fail(
          res,
          e.status,
          e.code,
          null,
          retryAfter ? { 'Retry-After': retryAfter } : null
        );
      }
      outcome = 'server_error';
      return fail(res, 500, 'server_error');
    } finally {
      // High-privacy logging: only execution outcome code and latency in milliseconds.
      // NEVER log user queries, responses, IP addresses, or secrets.
      log('chat outcome=' + outcome + ' ms=' + (Date.now() - t0));
    }
  }

  function health(req, res) {
    if (!cors(req, res)) return fail(res, 403, 'forbidden_origin');
    send(res, 200, {
      ok: true,
      ai: Boolean(getKey()),
      provider: 'gemini',
      model: config.model
    });
  }

  function preflight(req, res) {
    if (!cors(req, res) || !req.headers.origin) return fail(res, 403, 'forbidden_origin');
    res.statusCode = 204;
    secure(res);
    res.end();
  }

  function root(req, res) {
    secure(res);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('RIZWAN GPT API is running (Google Gemini powered). Use POST /api/chat');
  }

  function methodNotAllowed(req, res) {
    fail(res, 405, 'method_not_allowed', null, { Allow: 'POST, OPTIONS' });
  }

  function notFound(req, res) {
    fail(res, 404, 'not_found');
  }

  function errorHandler(err, req, res, next) {
    log('server error type=' + (err && err.name));
    fail(res, 500, 'server_error');
  }

  return {
    chat,
    health,
    preflight,
    root,
    methodNotAllowed,
    notFound,
    errorHandler,
    _state: () => ({ active })
  };
}

module.exports = { createHandlers, HttpError };
