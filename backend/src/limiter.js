'use strict';
/* Small in-memory sliding-window rate limiter (per key, e.g. per visitor IP). Nothing is written to disk. */
class SlidingLimiter {
  constructor({ windowMs, max }) { this.windowMs = windowMs; this.max = max; this.hits = new Map(); }
  /* returns { ok:true } and records the hit, or { ok:false, retryAfterMs } */
  hit(key, now) {
    now = now || Date.now();
    const cutoff = now - this.windowMs;
    const arr = (this.hits.get(key) || []).filter((t) => t > cutoff);
    if (arr.length >= this.max) { this.hits.set(key, arr); return { ok: false, retryAfterMs: Math.max(1000, arr[0] + this.windowMs - now) }; }
    arr.push(now); this.hits.set(key, arr);
    if (this.hits.size > 20000) this.sweep(now);
    return { ok: true };
  }
  sweep(now) {
    now = now || Date.now();
    const cutoff = now - this.windowMs;
    for (const [k, arr] of this.hits) { const keep = arr.filter((t) => t > cutoff); if (keep.length) this.hits.set(k, keep); else this.hits.delete(k); }
    if (this.hits.size > 20000) this.hits.clear();
  }
}
module.exports = { SlidingLimiter };
