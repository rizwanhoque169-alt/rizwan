'use strict';
/* Strict validation of the JSON a visitor's browser sends. Anything unexpected is rejected (400). */
const LANGS = ['en', 'bn', 'hi'];

function clean(s) {
  return String(s).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
}

function validateChatBody(body, cfg) {
  const bad = (message) => ({ ok: false, message });
  if (!body || typeof body !== 'object' || Array.isArray(body)) return bad('Send a JSON object.');
  if (typeof body.message !== 'string') return bad('"message" must be text.');
  const message = clean(body.message);
  if (!message) return bad('"message" is empty.');
  if (message.length > cfg.maxMessageChars) return bad('"message" is too long (max ' + cfg.maxMessageChars + ' characters).');

  let history = [];
  if (body.history !== undefined && body.history !== null) {
    if (!Array.isArray(body.history)) return bad('"history" must be a list.');
    if (body.history.length > cfg.maxHistoryItems) return bad('"history" has too many items.');
    let total = 0;
    for (const h of body.history) {
      if (!h || typeof h !== 'object' || (h.role !== 'user' && h.role !== 'assistant') || typeof h.content !== 'string') return bad('Each "history" item needs a role (user/assistant) and text content.');
      const content = clean(h.content);
      if (!content) continue;
      if (content.length > cfg.maxHistoryItemChars) return bad('A "history" item is too long.');
      total += content.length;
      history.push({ role: h.role, content });
    }
    if (total > cfg.maxHistoryChars) return bad('"history" is too long.');
  }
  let lang = 'en';
  if (body.lang !== undefined && body.lang !== null) {
    if (!LANGS.includes(body.lang)) return bad('"lang" must be en, bn or hi.');
    lang = body.lang;
  }
  return { ok: true, value: { message, history, lang } };   /* only these three fields are ever used - extra fields are dropped */
}

module.exports = { validateChatBody, clean };
