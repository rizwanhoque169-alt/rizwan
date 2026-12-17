'use strict';
/* Configuration for RIZWAN GPT backend.
   All secret keys originate from environment variables or backend/.env -
   nothing confidential is ever stored in client-accessible code. */
const fs = require('fs');

/* Lightweight .env loader without third-party dependencies */
function loadEnvFile(file) {
  let txt;
  try {
    txt = fs.readFileSync(file, 'utf8');
  } catch (e) {
    return false;
  }
  for (const line of txt.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!m || line.trim().startsWith('#')) continue;
    let v = m[2];
    if (
      (v.startsWith('"') && v.endsWith('"') && v.length > 1) ||
      (v.startsWith("'") && v.endsWith("'") && v.length > 1)
    ) {
      v = v.slice(1, -1);
    } else {
      v = v.replace(/\s+#.*$/, '');
    }
    if (process.env[m[1]] === undefined) process.env[m[1]] = v;
  }
  return true;
}

function int(env, name, def, min, max) {
  const n = parseInt(env[name], 10);
  if (!Number.isFinite(n)) return def;
  return Math.min(Math.max(n, min), max);
}

/* Parse comma-delimited origins strictly, without allowing wildcard '*' */
function parseOrigins(str) {
  const out = [];
  for (const raw of String(str || '').split(',')) {
    const o = raw.trim().replace(/\/+$/, '').toLowerCase();
    if (/^https?:\/\/[^\/\s*]+$/.test(o) && !out.includes(o)) out.push(o);
  }
  return out;
}

function isAllowedOrigin(origin, allowed) {
  if (typeof origin !== 'string') return false;
  return allowed.includes(origin.trim().replace(/\/+$/, '').toLowerCase());
}

const PLACEHOLDER = /^(|your_gemini_api_key_here|your_openrouter_key_here|your_key_here|changeme)$/i;
function readApiKey(env) {
  env = env || process.env;
  const k = String(env.GEMINI_API_KEY || '').trim();
  return PLACEHOLDER.test(k) ? '' : k;
}

function loadConfig(env) {
  env = env || process.env;
  const model = String(env.GEMINI_MODEL || 'gemini-3.6-flash').trim();
  const apiUrl =
    env.GEMINI_API_URL ||
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

  return {
    port: int(env, 'PORT', 3000, 1, 65535),
    provider: 'gemini',
    model,
    apiUrl,
    allowedOrigins: parseOrigins(env.ALLOWED_ORIGINS),
    trustProxy: int(env, 'TRUST_PROXY', 0, 0, 5),
    bodyLimitBytes: 32 * 1024,
    maxMessageChars: 1500,
    maxHistoryItems: 16,
    maxHistoryItemChars: 2500,
    maxHistoryChars: 14000,
    maxTokens: int(env, 'MAX_TOKENS', 1024, 100, 4096),
    timeoutMs: int(env, 'AI_TIMEOUT_MS', 35000, 3000, 90000),
    perMinute: int(env, 'RATE_LIMIT_PER_MINUTE', 12, 1, 120),
    perHour: int(env, 'RATE_LIMIT_PER_HOUR', 120, 1, 3000),
    maxConcurrent: int(env, 'MAX_CONCURRENT', 10, 1, 50)
  };
}

module.exports = {
  loadEnvFile,
  loadConfig,
  parseOrigins,
  isAllowedOrigin,
  readApiKey
};
