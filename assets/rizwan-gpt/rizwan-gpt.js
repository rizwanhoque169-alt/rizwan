/* RIZWAN GPT — Premium Live AI Assistant
   Powered by Google Gemini API with Local Demo Mode Fallback.
   Encapsulated inside a Shadow DOM to strictly isolate styles from the portfolio.
   Verified Portfolio & Developer facts from RIZWANUL HOQUE's project. */
(function () {
  'use strict';
  if (window.__rizwanGPT) return;
  var KB = window.RIZWAN_GPT_KB;
  if (!KB) {
    if (window.console) console.warn('RIZWAN GPT: knowledge base not loaded');
    return;
  }
  window.__rizwanGPT = true;

  var doc = document;
  var win = window;
  var scriptSrc = doc.currentScript && doc.currentScript.src ? doc.currentScript.src : '';
  var LOGO = scriptSrc ? new URL('gpt.jpg', scriptSrc).href : 'assets/rizwan-gpt/gpt.jpg';
  var STORE = 'rizwangpt:v2';
  var FAB = 60;
  var MARGIN = 12;

  var CFG = win.RIZWAN_GPT_API || {};
  var API = String(CFG.endpoint || '').trim().replace(/\/+$/, '');
  var AI = {
    on: /^https?:\/\//i.test(API),
    state: 'unknown', // 'unknown' | 'online' | 'offline' | 'off'
    down: 0,
    warmed: false,
    provider: 'gemini',
    model: 'gemini-3.8-flash'
  };
  if (!AI.on) AI.state = 'off';

  var AI_TIMEOUT = Math.min(Math.max(parseInt(CFG.timeoutMs, 10) || 35000, 5000), 90000);
  var ACTION_INTENTS = {
    skills: 1,
    projects: 1,
    rcs: 1,
    mv: 1,
    sd: 1,
    pc: 1,
    labs: 1,
    navigation: 1,
    contact: 1,
    about: 1
  };

  var reduce = false;
  try {
    reduce = win.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) {}

  /* ---------- Session State ---------- */
  function load() {
    try {
      var j = JSON.parse(sessionStorage.getItem(STORE));
      return j && Array.isArray(j.msgs) ? j : null;
    } catch (e) {
      return null;
    }
  }

  var S = load() || { lang: 'en', open: false, min: false, msgs: [], pos: null };
  if (!KB.ui[S.lang]) S.lang = 'en';
  if (!S.msgs.length) S.msgs = [{ r: 'a', w: 1 }];

  function save() {
    try {
      sessionStorage.setItem(
        STORE,
        JSON.stringify({
          lang: S.lang,
          open: S.open,
          min: S.min,
          msgs: S.msgs.slice(-50),
          pos: S.pos
        })
      );
    } catch (e) {}
  }

  /* ---------- Language & Keyword Matcher (Local Fallback) ---------- */
  function norm(s) {
    return String(s)
      .toLowerCase()
      .normalize('NFC')
      .replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  var LATIN = /^[a-z0-9 ]+$/;
  var index = [];
  KB.intents.forEach(function (it, order) {
    ['en', 'bn', 'hi'].forEach(function (l) {
      (it.keys[l] || []).forEach(function (raw) {
        var prefix = /\*$/.test(raw);
        var k = norm(raw.replace(/\*$/, ''));
        if (!k) return;
        var e = { id: it.id, order: order, len: k.length, k: k };
        if (LATIN.test(k)) {
          e.re = new RegExp('(^| )' + k.replace(/ /g, ' ') + (prefix ? '[a-z0-9]*' : '') + '( |$)');
        }
        index.push(e);
      });
    });
  });

  var byId = {};
  KB.intents.forEach(function (it) {
    byId[it.id] = it;
  });

  function detect(t) {
    var bn = (t.match(/[\u0980-\u09FF]/g) || []).length;
    var hi = (t.match(/[\u0900-\u097F]/g) || []).length;
    if (bn > hi && bn > 0) return 'bn';
    if (hi > bn && hi > 0) return 'hi';
    if (!bn && !hi && (t.match(/[a-z]/gi) || []).length >= 3) return 'en';
    return null;
  }

  function match(text) {
    var n = norm(text);
    var best = null;
    var score = {};
    index.forEach(function (e) {
      var hit = e.re ? e.re.test(n) : n.indexOf(e.k) !== -1;
      if (hit) {
        score[e.id] = (score[e.id] || 0) + e.len;
        if (
          !best ||
          score[e.id] > score[best] ||
          (score[e.id] === score[best] &&
            byId[e.id] &&
            byId[best] &&
            KB.intents.indexOf(byId[e.id]) < KB.intents.indexOf(byId[best]))
        ) {
          best = e.id;
        }
      }
    });
    return best;
  }

  function answer(id, lang) {
    var a = id && byId[id] ? byId[id].answer[lang] : KB.fallback[lang];
    return {
      r: 'a',
      l: lang,
      i: id && byId[id] ? id : 'fallback',
      t: a.text,
      a: a.actions || []
    };
  }

  /* ---------- Shadow DOM & Styles ---------- */
  var host = doc.createElement('div');
  host.id = 'rizwan-gpt-host';
  host.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:2147483000;';
  var root = host.attachShadow({ mode: 'open' });

  root.innerHTML =
    '<style>' +
    [
      ':host{all:initial}',
      '*{box-sizing:border-box;margin:0;padding:0}',
      '.w{font:14px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans","Noto Sans Bengali","Noto Sans Devanagari",sans-serif;color:#f6f1e3;--gold:#d4af37;--gold2:#f5d77a;--gold-glow:rgba(212,175,55,.28);--mute:#b9ad8d;--dark:#0b0905;--card:#16120b;--line:rgba(212,175,55,.24);-webkit-font-smoothing:antialiased}',
      'button{font:inherit;color:inherit;cursor:pointer;background:none;border:0;-webkit-tap-highlight-color:transparent}',
      '.fab{position:fixed;left:0;top:0;width:60px;height:60px;border-radius:50%;padding:0;touch-action:none;user-select:none;-webkit-user-select:none;background:#05040a;box-shadow:0 8px 30px rgba(0,0,0,.7),0 0 0 2px var(--gold),0 0 0 5px rgba(212,175,55,.2),0 0 28px var(--gold-glow);opacity:0;will-change:transform;cursor:grab;transition:opacity .4s ease,box-shadow .3s ease}',
      '.fab.ready{opacity:1}',
      '.fab.snap{transition:transform .28s cubic-bezier(.2,.8,.2,1),opacity .4s}',
      '.fab.drag{cursor:grabbing;box-shadow:0 16px 42px rgba(0,0,0,.75),0 0 0 2.5px var(--gold2),0 0 0 7px rgba(212,175,55,.3),0 0 36px rgba(212,175,55,.5)}',
      '.fab img{width:100%;height:100%;border-radius:50%;object-fit:cover;object-position:center 20%;display:block;pointer-events:none}',
      '.fab::after{content:"";position:absolute;inset:-6px;border-radius:50%;border:2px solid rgba(212,175,55,.5);opacity:0;animation:pulse 3.4s ease-out infinite;pointer-events:none}',
      '.fab.open::after,.fab.drag::after{animation:none}',
      '@keyframes pulse{0%{transform:scale(.92);opacity:.75}70%,100%{transform:scale(1.36);opacity:0}}',
      '.fab:focus-visible,.ib:focus-visible,.lb button:focus-visible,.send:focus-visible,.act:focus-visible,.cp-btn:focus-visible{outline:2px solid var(--gold2);outline-offset:2px}',
      '.panel{position:fixed;left:0;top:0;display:flex;flex-direction:column;overflow:hidden;background:linear-gradient(180deg,#16120b 0%,#0c0905 100%);border:1px solid var(--line);border-radius:22px;box-shadow:0 26px 80px rgba(0,0,0,.75),0 0 0 1px rgba(212,175,55,.14),0 0 45px rgba(212,175,55,.09);opacity:0;visibility:hidden;transform:translateY(16px) scale(.97);transform-origin:bottom right;transition:opacity .25s ease,transform .25s cubic-bezier(.2,.8,.2,1),visibility 0s .25s;max-height:calc(100vh - 24px);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px)}',
      '.panel.open{opacity:1;visibility:visible;transform:none;transition:opacity .25s ease,transform .25s cubic-bezier(.2,.8,.2,1),visibility 0s}',
      '.hd{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 14px;background:linear-gradient(180deg,rgba(212,175,55,.16),rgba(212,175,55,.04));border-bottom:1px solid var(--line);flex:none}',
      '.who{display:flex;align-items:center;gap:11px;min-width:0}',
      '.av{width:38px;height:38px;border-radius:50%;object-fit:cover;object-position:center 20%;box-shadow:0 0 0 2px var(--gold),0 0 12px rgba(212,175,55,.3);flex:none}',
      '.ttl{display:flex;align-items:center;gap:6px;font:700 15px/1.2 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.04em;color:var(--gold2)}',
      '.status-pill{display:inline-flex;align-items:center;gap:5px;font-size:11px;color:var(--mute);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:210px}',
      '.status-dot{width:7px;height:7px;border-radius:50%;background:#48bb78;box-shadow:0 0 8px #48bb78;flex:none;transition:background .3s,box-shadow .3s}',
      '.status-dot.demo{background:#e2b93b;box-shadow:0 0 8px rgba(226,185,59,.7)}',
      '.status-dot.off{background:#e53e3e;box-shadow:0 0 8px rgba(229,62,62,.7)}',
      '.ctl{display:flex;gap:3px;flex:none}',
      '.ib{width:36px;height:36px;border-radius:10px;display:grid;place-items:center;color:var(--mute);transition:background .2s,color .2s}',
      '.ib:hover{background:rgba(212,175,55,.15);color:var(--gold2)}',
      '.ib svg{width:18px;height:18px}',
      '.lb{display:flex;gap:6px;padding:8px 14px;border-bottom:1px solid rgba(212,175,55,.12);flex:none;background:rgba(0,0,0,.2)}',
      '.lb button{flex:1;min-height:32px;border-radius:8px;border:1px solid rgba(212,175,55,.2);color:var(--mute);font-size:12.5px;font-weight:500;transition:all .2s}',
      '.lb button[aria-pressed=true]{background:linear-gradient(180deg,var(--gold2),var(--gold));color:#161205;border-color:transparent;font-weight:700;box-shadow:0 2px 8px rgba(212,175,55,.3)}',
      '.body{flex:1 1 auto;min-height:0;display:flex}',
      '.msgs{flex:1;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:14px 14px 8px;display:flex;flex-direction:column;gap:14px;scrollbar-width:thin;scrollbar-color:rgba(212,175,55,.35) transparent}',
      '.m{display:flex;flex-direction:column;max-width:92%;animation:msgIn .28s cubic-bezier(.2,.8,.2,1) both}',
      '.m.u{align-self:flex-end;align-items:flex-end}',
      '.m.a{align-self:flex-start}',
      '.m.still{animation:none}',
      '@keyframes msgIn{from{opacity:0;transform:translateY(10px)}}',
      '.who2{display:flex;align-items:center;gap:6px;font:700 10.5px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.08em;color:var(--gold);margin:0 4px 6px;text-transform:uppercase}',
      '.badge-ai{background:rgba(212,175,55,.18);border:1px solid rgba(212,175,55,.38);color:var(--gold2);padding:1px 6px;border-radius:4px;font-size:9.5px;letter-spacing:.06em}',
      '.b{padding:12px 15px;border-radius:18px;overflow-wrap:anywhere;word-break:break-word;position:relative}',
      '.u .b{background:linear-gradient(135deg,var(--gold2) 0%,var(--gold) 100%);color:#140f04;border-bottom-right-radius:4px;font-weight:500;box-shadow:0 4px 14px rgba(212,175,55,.25)}',
      '.a .b{background:rgba(22,18,11,.94);border:1px solid var(--line);border-bottom-left-radius:4px;box-shadow:0 4px 20px rgba(0,0,0,.4)}',
      '.b p+p,.b p+.li,.b .li+p,.b p+.code-card,.b .code-card+p,.b .li+.code-card{margin-top:10px}',
      '.b .li{padding-left:18px;position:relative;margin-top:4px}',
      '.b .li::before{content:"›";position:absolute;left:4px;color:var(--gold);font-weight:bold;font-size:16px;line-height:1}',
      '.b .li.num::before{content:none}',
      '.b .li .n{position:absolute;left:0;color:var(--gold);font-weight:700;font-size:12px}',
      '.b strong{color:var(--gold2);font-weight:600}',
      '.u .b strong{color:#000}',
      '.acts{display:flex;flex-wrap:wrap;gap:7px;margin-top:9px}',
      '.act{min-height:34px;display:inline-flex;align-items:center;padding:5px 12px;border-radius:999px;border:1px solid rgba(212,175,55,.45);color:var(--gold2);font-size:12px;font-weight:500;text-decoration:none;transition:background .2s,color .2s,transform .2s;background:rgba(212,175,55,.06)}',
      '.act:hover{background:var(--gold);color:#161205;transform:translateY(-1px);box-shadow:0 4px 12px rgba(212,175,55,.25)}',
      '.try{font-size:11.5px;color:var(--mute);margin:12px 4px 6px;font-weight:500}',
      '.m.n .b{border-style:dashed;font-size:13px;color:var(--mute);background:transparent}',
      '.code-card{margin-top:10px;border-radius:12px;overflow:hidden;background:#080704;border:1px solid rgba(212,175,55,.25);box-shadow:0 4px 16px rgba(0,0,0,.5)}',
      '.code-header{display:flex;align-items:center;justify-content:space-between;padding:6px 12px;background:rgba(212,175,55,.08);border-bottom:1px solid rgba(212,175,55,.15);font:600 11px ui-monospace,monospace;color:var(--gold2)}',
      '.cp-btn{display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:6px;border:1px solid rgba(212,175,55,.3);color:var(--mute);font-size:11px;transition:all .2s}',
      '.cp-btn:hover{background:rgba(212,175,55,.18);color:var(--gold2);border-color:var(--gold)}',
      '.cp-btn.copied{background:#48bb78;color:#0b0905;border-color:transparent;font-weight:700}',
      '.code-block{padding:12px 14px;color:#f6f1e3;font:12.5px/1.55 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;overflow-x:auto;white-space:pre}',
      '.b code.ic{font:12.5px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;background:rgba(212,175,55,.15);color:var(--gold2);padding:2px 6px;border-radius:5px}',
      '.m-actions{display:flex;align-items:center;gap:8px;margin-top:5px;padding-left:4px}',
      '.m-copy{display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:6px;font-size:11px;color:var(--mute);transition:color .2s,background .2s}',
      '.m-copy:hover{color:var(--gold2);background:rgba(212,175,55,.12)}',
      '.m-copy.copied{color:#48bb78;font-weight:600}',
      '.typing{display:inline-flex;align-items:center;gap:6px;padding:12px 16px;border-radius:18px;background:rgba(22,18,11,.92);border:1px solid var(--line);box-shadow:0 4px 18px rgba(0,0,0,.4)}',
      '.typing-dot{width:7.5px;height:7.5px;border-radius:50%;background:var(--gold);box-shadow:0 0 8px var(--gold-glow);animation:thinkPulse 1.3s ease-in-out infinite}',
      '.typing-dot:nth-child(2){animation-delay:.18s}.typing-dot:nth-child(3){animation-delay:.36s}',
      '@keyframes thinkPulse{0%,80%,100%{transform:scale(.75);opacity:.4}40%{transform:scale(1.2);opacity:1}}',
      '.typing-txt{font-size:11.5px;color:var(--mute);margin-left:6px;font-style:italic}',
      '.note{flex:none;padding:6px 14px;font-size:11px;line-height:1.35;color:var(--mute);border-top:1px solid rgba(212,175,55,.12);text-align:center;background:rgba(0,0,0,.15)}',
      '.inp{flex:none;display:flex;align-items:flex-end;gap:8px;padding:10px 12px calc(10px + env(safe-area-inset-bottom,0px));border-top:1px solid var(--line);background:#0d0a05}',
      'textarea{flex:1;min-width:0;resize:none;max-height:130px;padding:11px 14px;border-radius:14px;border:1px solid rgba(212,175,55,.28);background:#16120b;color:#f6f1e3;font-family:inherit;font-size:15px;line-height:1.45;outline:0;transition:border-color .2s,box-shadow .2s}',
      'textarea::placeholder{color:#8f8466}textarea:focus{border-color:var(--gold);box-shadow:0 0 0 3px rgba(212,175,55,.18)}',
      '.send{flex:none;width:44px;height:44px;border-radius:14px;display:grid;place-items:center;background:linear-gradient(135deg,var(--gold2),var(--gold));color:#161205;transition:transform .2s,filter .2s,box-shadow .2s;box-shadow:0 2px 10px rgba(212,175,55,.3)}',
      '.send:hover{filter:brightness(1.08);transform:translateY(-1px);box-shadow:0 4px 14px rgba(212,175,55,.45)}',
      '.send:disabled{opacity:.45;cursor:default;transform:none;box-shadow:none}',
      '.send svg{width:20px;height:20px}',
      '.panel.min .lb,.panel.min .body,.panel.min .note,.panel.min .inp{display:none}',
      '.panel.min .hd{cursor:pointer;border-bottom:0}',
      '.panel.sheet{left:0!important;top:auto!important;right:0;width:auto!important;border-radius:22px 22px 0 0;border-bottom:0;transform-origin:bottom center}',
      '.fab.hide{opacity:0!important;pointer-events:none}',
      '@media (prefers-reduced-motion:reduce){.fab::after{animation:none}.m{animation:none}.panel,.panel.open{transition:none}.typing-dot{animation:none}}'
    ].join('\n') +
    '</style>' +
    '<div class="w">' +
    '<button class="fab" type="button" aria-haspopup="dialog" aria-expanded="false"><img alt="RIZWAN GPT" draggable="false"></button>' +
    '<section class="panel" role="dialog" aria-label="RIZWAN GPT">' +
    '<header class="hd">' +
    '<div class="who">' +
    '<img class="av" alt="RIZWAN GPT">' +
    '<div>' +
    '<b class="ttl">RIZWAN GPT</b>' +
    '<span class="status-pill"><i class="status-dot"></i><span class="sub"></span></span>' +
    '</div>' +
    '</div>' +
    '<div class="ctl">' +
    '<button class="ib" type="button" data-a="clear" title="New chat"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg></button>' +
    '<button class="ib" type="button" data-a="min" title="Minimize"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 12h14"/></svg></button>' +
    '<button class="ib" type="button" data-a="close" title="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
    '</div>' +
    '</header>' +
    '<div class="lb" role="group"><button type="button" data-l="en"></button><button type="button" data-l="bn"></button><button type="button" data-l="hi"></button></div>' +
    '<div class="body"><div class="msgs" role="log" aria-live="polite"></div></div>' +
    '<div class="note"></div>' +
    '<form class="inp" autocomplete="off"><textarea rows="1" maxlength="1500" enterkeyhint="send" autocapitalize="sentences" spellcheck="false"></textarea>' +
    '<button class="send" type="submit" aria-label="Send"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h13"/><path d="M13 6l6 6-6 6"/></svg></button></form>' +
    '</section></div>';

  var $ = function (s) {
    return root.querySelector(s);
  };
  var fab = $('.fab');
  var panel = $('.panel');
  var msgsEl = $('.msgs');
  var ta = $('textarea');
  var sendBtn = $('.send');
  var statusDot = $('.status-dot');

  $('.fab img').src = LOGO;
  $('.av').src = LOGO;
  [$('.fab img'), $('.av')].forEach(function (im) {
    im.addEventListener('error', function () {
      im.replaceWith(
        Object.assign(doc.createElement('span'), {
          textContent: '</>',
          style:
            'color:#d4af37;font:700 18px ui-monospace,monospace;display:grid;place-items:center;width:100%;height:100%'
        })
      );
    });
  });

  /* ---------- Helpers ---------- */
  var T = function () {
    return KB.ui[S.lang] || KB.ui.en;
  };
  function vw() {
    return win.innerWidth;
  }
  function vh() {
    return win.innerHeight;
  }
  function isSheet() {
    try {
      return win.matchMedia('(max-width:540px)').matches;
    } catch (e) {
      return false;
    }
  }
  function clamp(v, a, b) {
    return Math.min(Math.max(v, a), Math.max(a, b));
  }

  /* Safe clipboard copy helper with visual feedback */
  function copyTextToClipboard(text, btnEl, successMsg) {
    var originalHTML = btnEl.innerHTML;
    function showSuccess() {
      btnEl.innerHTML =
        '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg> <span>' +
        (successMsg || 'Copied!') +
        '</span>';
      btnEl.classList.add('copied');
      setTimeout(function () {
        btnEl.innerHTML = originalHTML;
        btnEl.classList.remove('copied');
      }, 2000);
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(showSuccess).catch(function () {
        fallbackCopy(text, showSuccess);
      });
    } else {
      fallbackCopy(text, showSuccess);
    }
  }

  function fallbackCopy(text, cb) {
    var dummy = doc.createElement('textarea');
    dummy.value = text;
    dummy.style.position = 'fixed';
    dummy.style.left = '-9999px';
    dummy.style.top = '0';
    doc.body.appendChild(dummy);
    dummy.focus();
    dummy.select();
    try {
      doc.execCommand('copy');
    } catch (_) {}
    doc.body.removeChild(dummy);
    if (cb) cb();
  }

  /* ---------- Markdown Formatter & Safe Element Builder ---------- */
  function inline(parent, line) {
    // Splits on bold **bold**, inline code `code`, and italic *italic*
    var parts = line.split(/(\*\*[^*]+\*\*|`[^`\n]+`|\*[^*]+\*)/);
    parts.forEach(function (part) {
      if (/^\*\*[^*]+\*\*$/.test(part)) {
        var st = doc.createElement('strong');
        st.textContent = part.slice(2, -2);
        parent.appendChild(st);
      } else if (/^`[^`\n]+`$/.test(part)) {
        var cd = doc.createElement('code');
        cd.className = 'ic';
        cd.textContent = part.slice(1, -1);
        parent.appendChild(cd);
      } else if (/^\*[^*]+\*$/.test(part)) {
        var em = doc.createElement('em');
        em.textContent = part.slice(1, -1);
        parent.appendChild(em);
      } else if (part) {
        parent.appendChild(doc.createTextNode(part));
      }
    });
  }

  function fmt(parent, text) {
    // Regex splits fenced code blocks: ```lang\ncode```
    var codeBlockRegex = /```([a-zA-Z0-9_+-]*)\n?([\s\S]*?)```/g;
    var lastIndex = 0;
    var matchResult;

    function processTextSegment(seg) {
      seg.split('\n').forEach(function (line) {
        line = line.trim();
        if (!line) return;
        var numMatch = line.match(/^(\d+)\.\s+(.*)/);
        var bulletMatch = line.match(/^([•\-*])\s+(.*)/);
        var headMatch = line.match(/^#{1,4}\s+(.*)/);

        if (headMatch) {
          var hp = doc.createElement('p');
          var strongHead = doc.createElement('strong');
          strongHead.textContent = headMatch[1];
          hp.appendChild(strongHead);
          parent.appendChild(hp);
          return;
        }

        if (numMatch) {
          var numEl = doc.createElement('div');
          numEl.className = 'li num';
          var nSpan = doc.createElement('span');
          nSpan.className = 'n';
          nSpan.textContent = numMatch[1] + '.';
          numEl.appendChild(nSpan);
          inline(numEl, numMatch[2]);
          parent.appendChild(numEl);
          return;
        }

        if (bulletMatch) {
          var bEl = doc.createElement('div');
          bEl.className = 'li';
          inline(bEl, bulletMatch[2]);
          parent.appendChild(bEl);
          return;
        }

        var p = doc.createElement('p');
        inline(p, line);
        parent.appendChild(p);
      });
    }

    while ((matchResult = codeBlockRegex.exec(text)) !== null) {
      var beforeText = text.slice(lastIndex, matchResult.index);
      if (beforeText) processTextSegment(beforeText);

      var lang = (matchResult[1] || 'code').toUpperCase();
      var codeText = matchResult[2].replace(/\n+$/, '');

      // Create Code Card
      var card = doc.createElement('div');
      card.className = 'code-card';

      var ch = doc.createElement('div');
      ch.className = 'code-header';
      var lSpan = doc.createElement('span');
      lSpan.textContent = lang;
      ch.appendChild(lSpan);

      var cpBtn = doc.createElement('button');
      cpBtn.type = 'button';
      cpBtn.className = 'cp-btn';
      cpBtn.innerHTML =
        '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> <span>Copy Code</span>';
      (function (cText, btn) {
        btn.addEventListener('click', function () {
          copyTextToClipboard(cText, btn, 'Copied!');
        });
      })(codeText, cpBtn);

      ch.appendChild(cpBtn);
      card.appendChild(ch);

      var pre = doc.createElement('pre');
      pre.className = 'code-block';
      pre.textContent = codeText;
      card.appendChild(pre);

      parent.appendChild(card);
      lastIndex = matchResult.index + matchResult[0].length;
    }

    var remainingText = text.slice(lastIndex);
    if (remainingText) processTextSegment(remainingText);
  }

  function label(a, l) {
    return (a.label && (a.label[l] || a.label.en)) || '';
  }

  function addActions(wrap, actions, l) {
    if (!actions || !actions.length) return;
    var box = doc.createElement('div');
    box.className = 'acts';
    actions.forEach(function (a) {
      var el;
      if (a.href) {
        el = doc.createElement('a');
        el.href = a.href;
      } else {
        el = doc.createElement('button');
        el.type = 'button';
        el.addEventListener('click', function () {
          if (a.scroll) goTo(a.scroll);
          else if (a.ask) askIntent(a.ask, label(a, l));
        });
      }
      el.className = 'act';
      el.textContent = label(a, l);
      box.appendChild(el);
    });
    wrap.appendChild(box);
  }

  /* Render a message in the chat stream */
  function renderMsg(m, animate) {
    var lang = m.l || S.lang;
    var w = doc.createElement('div');
    w.className = 'm ' + (m.r === 'u' ? 'u' : 'a') + (m.n ? ' n' : '') + (animate ? '' : ' still');

    if (m.r === 'a') {
      var who = doc.createElement('div');
      who.className = 'who2';
      var botName = doc.createElement('span');
      botName.textContent = KB.ui[lang].bot;
      who.appendChild(botName);

      if (AI.on && m.ai) {
        var badge = doc.createElement('span');
        badge.className = 'badge-ai';
        badge.textContent = KB.ui[lang].aiTag || 'GEMINI AI';
        who.appendChild(badge);
      } else if (AI.on && m.d) {
        var dBadge = doc.createElement('span');
        dBadge.className = 'badge-ai';
        dBadge.textContent = KB.ui[lang].demoTag || 'DEMO';
        who.appendChild(dBadge);
      }
      w.appendChild(who);
    }

    var b = doc.createElement('div');
    b.className = 'b';
    var textContent = m.w ? welcomeText() : m.t;
    fmt(b, textContent);
    w.appendChild(b);

    if (m.w) {
      if (S.msgs.length === 1) {
        var tr = doc.createElement('div');
        tr.className = 'try';
        tr.textContent = T().tryAsking;
        w.appendChild(tr);

        var box = doc.createElement('div');
        box.className = 'acts';
        KB.suggestions.forEach(function (s) {
          var bt = doc.createElement('button');
          bt.type = 'button';
          bt.className = 'act';
          bt.textContent = s.label[S.lang];
          bt.addEventListener('click', function () {
            askIntent(s.id, s.label[S.lang]);
          });
          box.appendChild(bt);
        });
        w.appendChild(box);
      }
    } else {
      addActions(w, m.a, lang);
      // Assistant message copy button
      if (m.r === 'a' && !m.n && m.t) {
        var footer = doc.createElement('div');
        footer.className = 'm-actions';
        var copyBtn = doc.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'm-copy';
        copyBtn.innerHTML =
          '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> <span>' +
          (T().copy || 'Copy response') +
          '</span>';
        (function (msgText, cBtn) {
          cBtn.addEventListener('click', function () {
            copyTextToClipboard(msgText, cBtn, T().copied || 'Copied!');
          });
        })(m.t, copyBtn);
        footer.appendChild(copyBtn);
        w.appendChild(footer);
      }
    }

    msgsEl.appendChild(w);
    return w;
  }

  function renderAll() {
    msgsEl.textContent = '';
    S.msgs.forEach(function (m) {
      renderMsg(m, false);
    });
    toBottom(false);
  }

  function toBottom(smooth) {
    var go = function () {
      try {
        msgsEl.scrollTo({
          top: msgsEl.scrollHeight,
          behavior: smooth && !reduce ? 'smooth' : 'auto'
        });
      } catch (e) {
        msgsEl.scrollTop = msgsEl.scrollHeight;
      }
    };
    go();
    requestAnimationFrame(go);
  }

  var typingEl = null;
  function showTyping() {
    typingEl = doc.createElement('div');
    typingEl.className = 'm a';
    var who = doc.createElement('div');
    who.className = 'who2';
    who.textContent = T().bot;

    var b = doc.createElement('div');
    b.className = 'b typing';
    b.setAttribute('role', 'status');
    b.setAttribute('aria-label', T().typing);
    b.innerHTML =
      '<i class="typing-dot"></i><i class="typing-dot"></i><i class="typing-dot"></i><span class="typing-txt">' +
      T().typing +
      '</span>';

    typingEl.appendChild(who);
    typingEl.appendChild(b);
    msgsEl.appendChild(typingEl);
    toBottom(true);
  }

  function hideTyping() {
    if (typingEl && typingEl.parentNode) {
      typingEl.parentNode.removeChild(typingEl);
    }
    typingEl = null;
  }

  /* ---------- Conversation Engine ---------- */
  var pending = false;

  function push(m, animate) {
    S.msgs.push(m);
    renderMsg(m, animate !== false);
    toBottom(true);
    save();
  }

  function reply(m, delayText) {
    pending = true;
    sendBtn.disabled = true;
    showTyping();
    var ms = reduce ? 120 : 380 + Math.min(600, String(delayText || m.t).length * 4);
    setTimeout(function () {
      hideTyping();
      push(m);
      pending = false;
      sendBtn.disabled = false;
    }, ms);
  }

  function userSays(text) {
    var firstUser = S.msgs.length === 1;
    var lang = detect(text) || S.lang;
    if (lang !== S.lang) setLang(lang, false);
    if (firstUser) {
      var w = msgsEl.querySelector('.try');
      if (w) {
        var acts = w.nextSibling;
        w.remove();
        if (acts) acts.remove();
      }
    }
    push({ r: 'u', t: text });
    return lang;
  }

  function submit() {
    var text = ta.value.trim();
    if (!text || pending) return;
    ta.value = '';
    grow();
    var lang = userSays(text);
    respondTo(text, lang);
  }

  function askIntent(id, labelText) {
    if (pending) return;
    userSays(labelText);
    reply(answer(id, S.lang), '');
  }

  /* ---------- Google Gemini Live AI Interaction with Fallback ---------- */
  function welcomeText() {
    return ((AI.on && AI.state !== 'offline' && KB.welcomeAI) ? KB.welcomeAI : KB.welcome)[S.lang].text;
  }

  function subText() {
    var t = T();
    return AI.state === 'off' ? t.sub : AI.state === 'offline' ? t.subOff : t.subAI;
  }

  function noteText() {
    var t = T();
    return AI.state === 'off' || AI.state === 'offline' ? t.note : t.noteAI;
  }

  function setState(st) {
    if (AI.state === st) return;
    AI.state = st;
    applyUI();
    if (S.msgs.length === 1) renderAll();
  }

  function demoAnswer(text, lang) {
    var m = answer(match(text), lang);
    if (AI.on) m.d = 1;
    return m;
  }

  function respondTo(text, lang) {
    if (!AI.on || Date.now() < AI.down) {
      reply(demoAnswer(text, lang), text);
      return;
    }
    askAI(text, lang);
  }

  /* Extracts prior session context for the backend AI request */
  function aiHistory() {
    var out = [];
    S.msgs.forEach(function (m) {
      if (m.w || m.n || !m.t || m.i === 'fallback') return;
      out.push({
        role: m.r === 'u' ? 'user' : 'assistant',
        content: String(m.t).slice(0, 2000)
      });
    });
    out.pop(); // The current user message is transmitted separately
    return out.slice(-14);
  }

  function askAI(text, lang) {
    pending = true;
    sendBtn.disabled = true;
    showTyping();

    var ctl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = setTimeout(function () {
      if (ctl) ctl.abort();
    }, AI_TIMEOUT);

    var opts = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: text,
        history: aiHistory(),
        lang: lang
      }),
      credentials: 'omit',
      cache: 'no-store',
      mode: 'cors'
    };
    if (ctl) opts.signal = ctl.signal;

    fetch(API + '/api/chat', opts)
      .then(function (r) {
        return r
          .json()
          .catch(function () {
            return {};
          })
          .then(function (j) {
            return {
              status: r.status,
              j: j || {},
              retry: parseInt(r.headers.get('Retry-After') || '0', 10) || 0
            };
          });
      })
      .then(
        function (x) {
          clearTimeout(timer);
          hideTyping();

          if (x.status === 200 && typeof x.j.reply === 'string' && x.j.reply.trim()) {
            setState('online');
            var id = match(text);
            var acts = id && ACTION_INTENTS[id] ? byId[id].answer[lang].actions || [] : [];
            push({
              r: 'a',
              l: lang,
              ai: 1,
              t: x.j.reply.slice(0, 8000),
              a: acts
            });
            pending = false;
            sendBtn.disabled = false;
            return;
          }
          failToDemo(text, lang, x.status, x.j.error, x.retry);
        },
        function () {
          clearTimeout(timer);
          hideTyping();
          failToDemo(text, lang, 0, '', 0);
        }
      );
  }

  function failToDemo(text, lang, status, code, retry) {
    var quota = code === 'ai_quota';
    var busy = !quota && (status === 429 || code === 'ai_busy');
    var wait;
    if (quota) {
      wait = 300000; // 5-minute cooldown for quota exhaustion
    } else if (busy) {
      wait = Math.min(Math.max(retry || 30, 10), 120) * 1000;
    } else if (status === 403) {
      wait = 300000;
      if (win.console) console.warn('RIZWAN GPT: the backend refused this website (check ALLOWED_ORIGINS).');
    } else if (status >= 400 && status < 500) {
      wait = 0;
    } else {
      wait = 60000;
    }

    AI.down = Date.now() + wait;
    if (wait) setState('offline');
    push({
      r: 'a',
      l: lang,
      n: 1,
      t: quota ? KB.ui[lang].aiQuota : busy ? KB.ui[lang].aiBusy : KB.ui[lang].aiDown,
      a: []
    });

    setTimeout(
      function () {
        push(demoAnswer(text, lang));
        pending = false;
        sendBtn.disabled = false;
      },
      reduce ? 0 : 350
    );
  }

  /* Health ping to test backend connectivity */
  function ping() {
    if (!AI.on || AI.warmed) return;
    AI.warmed = true;
    var ctl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = setTimeout(function () {
      if (ctl) ctl.abort();
    }, 15000);

    var opts = { credentials: 'omit', cache: 'no-store', mode: 'cors' };
    if (ctl) opts.signal = ctl.signal;

    fetch(API + '/api/health', opts)
      .then(function (r) {
        return r.json();
      })
      .then(function (j) {
        clearTimeout(timer);
        if (j && j.ok && j.ai === true) {
          setState('online');
        } else if (j && j.ok) {
          AI.down = Date.now() + 60000;
          setState('offline');
        }
      })
      .catch(function () {
        clearTimeout(timer);
        setState('offline');
      });
  }

  function goTo(id) {
    var a = doc.querySelector('[data-go="' + id + '"]');
    if (a) {
      a.click();
    } else {
      var el = doc.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (isSheet()) setMin(true);
  }

  /* ---------- UI Text & Language Switching ---------- */
  function applyUI() {
    var t = T();
    $('.ttl').textContent = t.title;
    $('.sub').textContent = subText();
    ta.placeholder = t.placeholder;
    $('.note').textContent = noteText();
    sendBtn.setAttribute('aria-label', t.send);
    sendBtn.title = t.send;

    // Status dot color update
    if (statusDot) {
      statusDot.className =
        'status-dot' +
        (AI.state === 'online' ? '' : AI.state === 'offline' ? ' off' : ' demo');
    }

    var b = { clear: t.clear, min: S.min ? t.restore : t.minimize, close: t.close };
    root.querySelectorAll('.ib').forEach(function (el) {
      var k = el.getAttribute('data-a');
      el.setAttribute('aria-label', b[k]);
      el.title = b[k];
    });

    fab.setAttribute('aria-label', t.open);
    panel.setAttribute('aria-label', t.title);
    $('.lb').setAttribute('aria-label', t.langLabel);

    root.querySelectorAll('.lb button').forEach(function (el) {
      var l = el.getAttribute('data-l');
      el.textContent = KB.languages[l];
      el.setAttribute('aria-pressed', String(l === S.lang));
      el.setAttribute('lang', l);
    });
  }

  function setLang(l, announce) {
    if (!KB.ui[l]) return;
    S.lang = l;
    applyUI();
    if (S.msgs.length === 1) renderAll();
    else if (announce) push({ r: 'a', l: l, t: KB.ui[l].langChanged, a: [] });
    save();
  }

  /* ---------- Layout & Positioning ---------- */
  function placePanel() {
    var sheet = isSheet();
    panel.classList.toggle('sheet', sheet);
    if (sheet) {
      panel.style.left = '';
      panel.style.top = '';
      panel.style.width = '';
      var vv = win.visualViewport;
      var H = vv ? vv.height : vh();
      var bottom = vv ? Math.max(0, vh() - vv.height - vv.offsetTop) : 0;
      panel.style.bottom = bottom + 'px';
      panel.style.right = '0';
      panel.style.height = S.min ? 'auto' : Math.min(700, Math.round(H * 0.92)) + 'px';
      panel.style.maxHeight = Math.round(H) + 'px';
      return;
    }

    panel.style.right = '';
    panel.style.bottom = '';
    var w = Math.min(410, vw() - 24);
    var h = S.min ? 64 : Math.min(640, vh() - 24);
    var p = S.pos || defaultPos();

    var left = p.x + FAB / 2 > vw() / 2 ? p.x + FAB - w : p.x;
    left = clamp(left, MARGIN, vw() - w - MARGIN);

    var top = p.y + FAB / 2 > vh() / 2 ? p.y - h - 14 : p.y + FAB + 14;
    top = clamp(top, MARGIN, vh() - h - MARGIN);

    panel.style.width = w + 'px';
    panel.style.height = S.min ? 'auto' : h + 'px';
    panel.style.maxHeight = vh() - 24 + 'px';
    panel.style.left = left + 'px';
    panel.style.top = top + 'px';
    panel.style.transformOrigin =
      (p.x + FAB / 2 > vw() / 2 ? 'right' : 'left') +
      ' ' +
      (p.y + FAB / 2 > vh() / 2 ? 'bottom' : 'top');
  }

  function sync() {
    panel.classList.toggle('open', S.open);
    panel.classList.toggle('min', S.min);
    fab.classList.toggle('open', S.open);
    fab.setAttribute('aria-expanded', String(S.open));
    fab.classList.toggle('hide', S.open && isSheet() && !S.min ? true : false);
    panel.setAttribute('aria-hidden', String(!S.open));
    panel.inert = !S.open;
    applyUI();
    placePanel();
    save();
  }

  function open() {
    S.open = true;
    S.min = false;
    sync();
    toBottom(false);
    ping();
    try {
      if (win.matchMedia('(pointer:fine)').matches) ta.focus({ preventScroll: true });
    } catch (e) {}
  }

  function close() {
    S.open = false;
    sync();
    try {
      fab.focus({ preventScroll: true });
    } catch (e) {}
  }

  function setMin(v) {
    S.min = v;
    S.open = true;
    sync();
    if (!v) toBottom(false);
  }

  function newChat() {
    S.msgs = [{ r: 'a', w: 1 }];
    pending = false;
    sendBtn.disabled = false;
    hideTyping();
    renderAll();
    save();
  }

  /* ---------- Draggable Floating Action Button ---------- */
  function defaultPos() {
    return { x: vw() - FAB - 16, y: vh() - FAB - 96 };
  }

  function setPos(x, y) {
    var p = {
      x: clamp(x, MARGIN, vw() - FAB - MARGIN),
      y: clamp(y, MARGIN, vh() - FAB - MARGIN)
    };
    S.pos = p;
    fab.style.transform = 'translate3d(' + p.x + 'px,' + p.y + 'px,0)';
  }

  var drag = null;
  var lastDrag = 0;

  fab.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    var p = S.pos || defaultPos();
    drag = {
      id: e.pointerId,
      sx: e.clientX,
      sy: e.clientY,
      ox: p.x,
      oy: p.y,
      moved: false
    };
    try {
      fab.setPointerCapture(e.pointerId);
    } catch (er) {}
  });

  fab.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.sx;
    var dy = e.clientY - drag.sy;
    if (!drag.moved && Math.hypot(dx, dy) > 6) {
      drag.moved = true;
      fab.classList.add('drag');
      fab.classList.remove('snap');
    }
    if (drag.moved) {
      setPos(drag.ox + dx, drag.oy + dy);
      if (S.open && !isSheet()) placePanel();
    }
  });

  function endDrag(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    var moved = drag.moved;
    drag = null;
    fab.classList.remove('drag');
    if (moved) {
      lastDrag = Date.now();
      var p = S.pos;
      fab.classList.add('snap');
      setPos(p.x + FAB / 2 < vw() / 2 ? MARGIN : vw() - FAB - MARGIN, p.y);
      if (S.open && !isSheet()) placePanel();
      setTimeout(function () {
        fab.classList.remove('snap');
      }, 300);
      save();
    }
  }

  fab.addEventListener('pointerup', endDrag);
  fab.addEventListener('pointercancel', endDrag);
  fab.addEventListener('click', function () {
    if (Date.now() - lastDrag < 400) return;
    if (S.open && !S.min) close();
    else open();
  });

  /* ---------- Event Handlers ---------- */
  root.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-a],[data-l]');
    if (!b) return;
    if (b.hasAttribute('data-l')) {
      var l = b.getAttribute('data-l');
      if (l !== S.lang) setLang(l, true);
      return;
    }
    var a = b.getAttribute('data-a');
    if (a === 'close') close();
    else if (a === 'min') setMin(!S.min);
    else if (a === 'clear') newChat();
  });

  $('.hd').addEventListener('click', function (e) {
    if (S.min && !(e.target.closest && e.target.closest('.ib'))) setMin(false);
  });

  $('.inp').addEventListener('submit', function (e) {
    e.preventDefault();
    submit();
  });

  function grow() {
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 130) + 'px';
  }
  ta.addEventListener('input', grow);

  ta.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      submit();
    }
  });

  doc.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && S.open) close();
  });

  var rz = 0;
  function onResize() {
    cancelAnimationFrame(rz);
    rz = requestAnimationFrame(function () {
      var p = S.pos || defaultPos();
      setPos(p.x, p.y);
      sync();
    });
  }

  win.addEventListener('resize', onResize);
  win.addEventListener('orientationchange', function () {
    setTimeout(onResize, 250);
  });

  if (win.visualViewport) {
    win.visualViewport.addEventListener('resize', function () {
      if (S.open && isSheet()) placePanel();
    });
    win.visualViewport.addEventListener('scroll', function () {
      if (S.open && isSheet()) placePanel();
    });
  }

  win.addEventListener('pageshow', function (e) {
    if (e.persisted) onResize();
  });

  /* ---------- Initialization ---------- */
  function start() {
    doc.body.appendChild(host);
    var p = S.pos || defaultPos();
    setPos(p.x, p.y);
    renderAll();
    sync();
    requestAnimationFrame(function () {
      fab.classList.add('ready');
    });
  }

  if (doc.body) start();
  else doc.addEventListener('DOMContentLoaded', start);

  /* Diagnostic and testing API */
  win.RizwanGPT = {
    open: open,
    close: close,
    ask: function (t) {
      ta.value = t;
      submit();
    },
    state: function () {
      return JSON.parse(JSON.stringify(S));
    },
    ai: function () {
      return JSON.parse(JSON.stringify(AI));
    }
  };
})();
