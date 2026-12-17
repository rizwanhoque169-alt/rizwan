/* PHONK MODE — RIZWAN AUDIO SYSTEM v4 (Neon Redesign) */
(function () {
  'use strict';

  /* ── Persistent shell / child-frame guard ──────────── */
  var inShellFrame = false;
  try {
    inShellFrame = !!(window.parent && window.parent !== window && window.parent.__RIZWAN_PHONK_SHELL__);
  } catch (e) {
    if (window.name === 'rizwan-phonk-viewport') inShellFrame = true;
  }
  /* Child pages rendered inside the persistent shell never mount a duplicate player/audio */
  if (inShellFrame) return;

  /* Singleton guard in case the script is evaluated twice in the same window */
  if (window.__RIZWAN_PHONK_INSTANCE__) return;
  window.__RIZWAN_PHONK_INSTANCE__ = true;

  /* ── Audio path resolution ─────────────────────────── */
  var currentScriptEl = document.currentScript;
  function getAudioBase() {
    if (currentScriptEl && currentScriptEl.src) {
      try {
        return new URL('../audio/', currentScriptEl.src).href;
      } catch (e) {}
    }
    var p = window.location.pathname;
    if (p.indexOf('/labs/') !== -1 || p.indexOf('/projects/') !== -1) return '../assets/audio/';
    return 'assets/audio/';
  }
  var AUDIO_BASE = getAudioBase();

  var TRACKS = [
    { file: 'phonk-01.mp3', title: 'PHONK DRIVE 01', artist: 'RIZWAN PHONK' },
    { file: 'phonk-02.mp3', title: 'DARK CIRCUIT 02', artist: 'RIZWAN PHONK' },
    { file: 'phonk-03.mp3', title: 'NEON DRIFT 03',   artist: 'RIZWAN PHONK' },
    { file: 'phonk-04.mp3', title: 'BASS RUSH 04',    artist: 'RIZWAN PHONK' },
    { file: 'phonk-05.mp3', title: 'CYBER WAVE 05',   artist: 'RIZWAN PHONK' }
  ];

  var STORAGE_KEY = 'rizwan_phonk_v4';
  var POS_KEY     = 'rizwan_phonk_pos_v4';
  var FAB_SIZE    = 48;    // circle diameter
  var GPT_FAB     = 60;    // RIZWAN GPT FAB size
  var GPT_MARGIN  = 16;    // RIZWAN GPT right margin
  var GAP         = 8;     // gap between icons

  /* ── Persistent state ──────────────────────────────── */
  function loadState() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); } catch(e) { return {}; }
  }
  function saveState(s) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch(e) {}
  }
  function loadPos() {
    try { return JSON.parse(localStorage.getItem(POS_KEY) || 'null'); } catch(e) { return null; }
  }
  function savePos(p) {
    try { localStorage.setItem(POS_KEY, JSON.stringify(p)); } catch(e) {}
  }

  /* ── Cross-page audio continuity ───────────────────── */
  function savePlayback() {
    var s = loadState();
    if (!audio) return;
    s.trackIndex = currentTrack;
    s.position   = audio.currentTime;
    s.timestamp  = Date.now();
    s.isOn       = isOn;
    s.wasPlaying = isPlaying;
    s.volume     = audio.volume;
    s.muted      = audio.muted;
    saveState(s);
  }

  /* ── Helpers ───────────────────────────────────────── */
  function vw() { return window.innerWidth; }
  function vh() { return window.innerHeight; }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function fmt(s) {
    s = s || 0;
    var m = Math.floor(s / 60), sec = Math.floor(s % 60);
    return m + ':' + (sec < 10 ? '0' : '') + sec;
  }

  /* ── Default position: above RIZWAN GPT ───────────── */
  function defaultPos() {
    var x = vw() - GPT_MARGIN - GPT_FAB + (GPT_FAB - FAB_SIZE) / 2;  // right-aligned with RIZWAN GPT center
    var y = vh() - GPT_MARGIN - GPT_FAB - 96 - GAP - FAB_SIZE;         // above RIZWAN GPT
    return { x: clamp(x, 8, vw() - FAB_SIZE - 8), y: clamp(y, 8, vh() - FAB_SIZE - 8) };
  }

  /* ── Audio engine ──────────────────────────────────── */
  var audio        = null;
  var currentTrack = 0;
  var isOn         = false;
  var isPlaying    = false;
  var userInteracted = false;
  var eqInterval   = null;

  function initAudio() {
    if (audio) return;
    audio = window.__RIZWAN_PHONK_AUDIO__ || new Audio();
    window.__RIZWAN_PHONK_AUDIO__ = audio;
    audio.volume = 0.7;
    audio.preload = 'metadata';
    audio.addEventListener('ended',    onTrackEnd);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onMeta);
    audio.addEventListener('error', onAudioError);
  }

  function loadTrack(idx, autoplay) {
    initAudio();
    currentTrack = ((idx % TRACKS.length) + TRACKS.length) % TRACKS.length;
    audio.src = AUDIO_BASE + TRACKS[currentTrack].file;
    updateTrackUI();
    updateProgress();
    if (autoplay && isOn) {
      audio.play().then(function() {
        if (!isOn) { audio.pause(); isPlaying = false; updatePlayBtn(); return; }
        isPlaying = true;
        updatePlayBtn();
        startEQ();
        savePlayback();
      }).catch(function() {
        isPlaying = false;
        updatePlayBtn();
        savePlayback();
      });
    } else {
      audio.load();
      isPlaying = false;
      updatePlayBtn();
      savePlayback();
    }
  }

  function onTrackEnd() {
    if (!isOn) return;
    loadTrack(currentTrack + 1, true);
  }
  function onTimeUpdate() { updateProgress(); }
  function onMeta() { updateProgress(); }
  function onAudioError() { console.warn('[PhonkMode] Audio error on track', TRACKS[currentTrack].file); }

  function play() {
    if (!audio) initAudio();
    isOn = true;
    updatePowerBtn();
    if (!audio.src || audio.src === window.location.href) {
      loadTrack(currentTrack, true);
      return;
    }
    audio.play().then(function() {
      if (!isOn) { audio.pause(); isPlaying = false; updatePlayBtn(); return; }
      isPlaying = true;
      updatePlayBtn();
      startEQ();
      savePlayback();
    }).catch(function(e) {
      console.warn('[PhonkMode] play blocked:', e);
      isPlaying = false;
      updatePlayBtn();
    });
  }
  function pause() {
    if (audio) { audio.pause(); }
    isPlaying = false;
    updatePlayBtn();
    stopEQ();
    savePlayback();
  }
  function togglePlay() { isPlaying ? pause() : play(); }
  function prevTrack()  { loadTrack(currentTrack - 1, isPlaying || isOn); }
  function nextTrack()  { loadTrack(currentTrack + 1, isPlaying || isOn); }
  function selectTrack(idx) {
    isOn = true;
    updatePowerBtn();
    loadTrack(idx, true);
  }

  function turnOn() {
    isOn = true;
    updatePowerBtn();
    play();
  }
  function turnOff() {
    isOn = false;
    pause();
    updatePowerBtn();
    savePlayback();
  }
  function togglePower() { isOn ? turnOff() : turnOn(); }

  /* ── BroadcastChannel for multi-tab awareness ─────── */
  var bc = null;
  try { bc = new BroadcastChannel('rizwan_phonk_v4'); } catch(e) {}
  if (bc) bc.onmessage = function(e) {
    if (e.data && e.data.type === 'state') {
      /* another tab took over playback */
    }
  };

  /* ── Build Shadow DOM ──────────────────────────────── */
  var host = document.createElement('div');
  host.id  = 'phonk-mode-host-v4';
  host.style.cssText = 'position:fixed;z-index:2147483647;pointer-events:none;top:0;left:0;width:0;height:0;';
  var shadow = host.attachShadow({ mode: 'open' });

  var CSS = `
    :host { all: initial; }
    *,*::before,*::after { box-sizing: border-box; margin: 0; padding: 0; }

    /* ─── CSS Variables ─── */
    :host {
      --neon-cyan:    #00f5ff;
      --neon-blue:    #4a9eff;
      --neon-purple:  #b44fff;
      --neon-magenta: #ff44ff;
      --bg-dark:      #060810;
      --glass-bg:     rgba(6,8,22,0.93);
      --border-neon:  rgba(0,245,255,0.35);
      --text-main:    #e8f4ff;
      --text-dim:     rgba(180,210,255,0.55);
    }

    /* ─── Floating FAB (circle) ─── */
    #phonk-fab {
      position: fixed;
      width: 48px; height: 48px;
      border-radius: 50%;
      background: radial-gradient(ellipse at 35% 35%, #0d1a2e 0%, #060810 100%);
      border: 2px solid var(--neon-cyan);
      box-shadow:
        0 0 12px rgba(0,245,255,0.7),
        0 0 28px rgba(0,245,255,0.35),
        0 0 50px rgba(0,245,255,0.15),
        inset 0 0 10px rgba(0,245,255,0.08);
      cursor: pointer;
      pointer-events: all;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-direction: column;
      gap: 2px;
      transition: box-shadow 0.3s ease, border-color 0.3s ease, transform 0.15s ease;
      user-select: none;
      touch-action: none;
      will-change: transform;
    }
    #phonk-fab:hover {
      box-shadow:
        0 0 18px rgba(0,245,255,0.9),
        0 0 40px rgba(0,245,255,0.5),
        0 0 70px rgba(180,80,255,0.25),
        inset 0 0 14px rgba(0,245,255,0.12);
      border-color: #40ffff;
    }
    #phonk-fab.on {
      border-color: var(--neon-magenta);
      box-shadow:
        0 0 15px rgba(255,68,255,0.8),
        0 0 35px rgba(255,68,255,0.4),
        0 0 60px rgba(255,68,255,0.2),
        inset 0 0 12px rgba(255,68,255,0.1);
    }
    #phonk-fab.on:hover {
      box-shadow:
        0 0 20px rgba(255,68,255,1),
        0 0 50px rgba(255,68,255,0.6),
        0 0 80px rgba(74,158,255,0.3),
        inset 0 0 16px rgba(255,68,255,0.14);
    }
    #phonk-fab svg.disc-icon {
      width: 22px; height: 22px;
      flex-shrink: 0;
    }
    #phonk-fab.on svg.disc-icon {
      animation: fab-spin 2s linear infinite;
    }
    @keyframes fab-spin {
      from { transform: rotate(0deg); }
      to   { transform: rotate(360deg); }
    }

    /* mini EQ bars in fab */
    .fab-eq {
      display: flex; align-items: flex-end; gap: 2px; height: 10px;
    }
    .fab-eq span {
      display: block; width: 3px; border-radius: 2px;
      background: var(--neon-cyan);
      opacity: 0.85;
      animation: none;
      height: 3px;
    }
    #phonk-fab.playing .fab-eq span:nth-child(1) { animation: feq1 0.6s ease-in-out infinite alternate; }
    #phonk-fab.playing .fab-eq span:nth-child(2) { animation: feq2 0.5s ease-in-out 0.1s infinite alternate; }
    #phonk-fab.playing .fab-eq span:nth-child(3) { animation: feq3 0.7s ease-in-out 0.05s infinite alternate; }
    #phonk-fab.on .fab-eq span { background: var(--neon-magenta); }
    @keyframes feq1 { to { height: 10px; } }
    @keyframes feq2 { to { height: 7px; } }
    @keyframes feq3 { to { height: 9px; } }

    /* ─── Main Panel ─── */
    #phonk-panel {
      position: fixed;
      bottom: 80px; right: 16px;
      width: min(760px, calc(100vw - 24px));
      background: var(--glass-bg);
      border: 1.5px solid var(--border-neon);
      border-radius: 20px;
      box-shadow:
        0 0 0 1px rgba(0,245,255,0.08),
        0 4px 40px rgba(0,0,0,0.85),
        0 0 60px rgba(0,245,255,0.07),
        0 0 120px rgba(180,80,255,0.05);
      backdrop-filter: blur(24px);
      -webkit-backdrop-filter: blur(24px);
      pointer-events: none;
      overflow: hidden;
      opacity: 0;
      visibility: hidden;
      transform: translateY(16px) scale(0.97);
      transform-origin: bottom right;
      transition:
        opacity 0.28s ease,
        transform 0.28s cubic-bezier(0.2,0.8,0.2,1),
        visibility 0s 0.28s;
      z-index: 2147483646;
      max-height: calc(100vh - 100px);
      display: flex;
      flex-direction: column;
    }
    #phonk-panel.open {
      pointer-events: all;
      opacity: 1;
      visibility: visible;
      transform: translateY(0) scale(1);
      transition:
        opacity 0.28s ease,
        transform 0.28s cubic-bezier(0.2,0.8,0.2,1),
        visibility 0s 0s;
    }

    /* top neon accent line */
    #phonk-panel::before {
      content: '';
      position: absolute; top: 0; left: 0; right: 0; height: 1.5px;
      background: linear-gradient(90deg, transparent 0%, var(--neon-cyan) 30%, var(--neon-purple) 70%, transparent 100%);
      border-radius: 20px 20px 0 0;
    }

    /* ─── Main row (vinyl + info + controls) ─── */
    .pm-main {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 18px 20px 14px;
      flex-shrink: 0;
    }

    /* Vinyl / rotating disc */
    .pm-vinyl {
      position: relative;
      width: 76px; height: 76px;
      flex-shrink: 0;
    }
    .pm-vinyl-disc {
      width: 76px; height: 76px;
      border-radius: 50%;
      background:
        repeating-conic-gradient(
          rgba(0,245,255,0.07) 0deg 2deg,
          rgba(6,8,22,0.9) 2deg 6deg
        ),
        radial-gradient(ellipse at center, #1a0a2e 0%, #060810 60%);
      border: 2px solid rgba(0,245,255,0.3);
      box-shadow:
        0 0 15px rgba(0,245,255,0.3),
        0 0 40px rgba(180,80,255,0.15),
        inset 0 0 20px rgba(0,0,0,0.5);
      display: flex; align-items: center; justify-content: center;
      transition: animation 0.3s;
    }
    .pm-vinyl-disc.spinning {
      animation: vinyl-spin 3s linear infinite;
    }
    @keyframes vinyl-spin {
      from { transform: rotate(0deg); }
      to   { transform: rotate(360deg); }
    }
    .pm-vinyl-disc::after {
      content: '';
      width: 18px; height: 18px;
      border-radius: 50%;
      background: radial-gradient(circle, var(--neon-cyan) 0%, var(--neon-purple) 100%);
      box-shadow: 0 0 8px var(--neon-cyan), 0 0 15px var(--neon-purple);
    }
    .pm-vinyl-label {
      position: absolute;
      top: 50%; left: 50%; transform: translate(-50%,-50%);
      font-size: 7px;
      font-weight: 900;
      color: var(--neon-cyan);
      letter-spacing: 1px;
      text-shadow: 0 0 6px var(--neon-cyan);
      pointer-events: none;
      white-space: nowrap;
    }

    /* Center info + controls */
    .pm-center {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .pm-track-info {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 8px;
    }
    .pm-track-text {
      min-width: 0;
    }
    .pm-title {
      font-family: 'Segoe UI', system-ui, sans-serif;
      font-size: 14px;
      font-weight: 700;
      color: var(--text-main);
      letter-spacing: 0.5px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      text-shadow: 0 0 10px rgba(0,245,255,0.4);
    }
    .pm-artist {
      font-size: 11px;
      color: var(--neon-cyan);
      letter-spacing: 1.5px;
      font-weight: 600;
      text-transform: uppercase;
      opacity: 0.8;
    }
    .pm-badge {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 20px;
      border: 1px solid var(--neon-purple);
      color: var(--neon-purple);
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 1.5px;
      text-shadow: 0 0 6px var(--neon-purple);
      flex-shrink: 0;
      white-space: nowrap;
    }

    /* EQ visualizer bars */
    .pm-eq {
      display: flex;
      align-items: flex-end;
      gap: 3px;
      height: 24px;
    }
    .pm-eq-bar {
      width: 4px;
      border-radius: 2px;
      background: linear-gradient(to top, var(--neon-cyan), var(--neon-purple));
      box-shadow: 0 0 4px rgba(0,245,255,0.5);
      height: 4px;
      transition: height 0.1s ease;
    }
    .playing .pm-eq-bar:nth-child(1)  { animation: eq1 0.55s ease-in-out infinite alternate; }
    .playing .pm-eq-bar:nth-child(2)  { animation: eq2 0.65s ease-in-out 0.08s infinite alternate; }
    .playing .pm-eq-bar:nth-child(3)  { animation: eq3 0.45s ease-in-out 0.14s infinite alternate; }
    .playing .pm-eq-bar:nth-child(4)  { animation: eq4 0.70s ease-in-out 0.03s infinite alternate; }
    .playing .pm-eq-bar:nth-child(5)  { animation: eq5 0.50s ease-in-out 0.10s infinite alternate; }
    .playing .pm-eq-bar:nth-child(6)  { animation: eq6 0.60s ease-in-out 0.06s infinite alternate; }
    .playing .pm-eq-bar:nth-child(7)  { animation: eq7 0.42s ease-in-out 0.17s infinite alternate; }
    .playing .pm-eq-bar:nth-child(8)  { animation: eq8 0.68s ease-in-out 0.02s infinite alternate; }
    .playing .pm-eq-bar:nth-child(9)  { animation: eq9 0.57s ease-in-out 0.12s infinite alternate; }
    .playing .pm-eq-bar:nth-child(10) { animation: eq10 0.48s ease-in-out 0.09s infinite alternate; }
    @keyframes eq1  { to { height: 20px; } }
    @keyframes eq2  { to { height: 15px; } }
    @keyframes eq3  { to { height: 24px; } }
    @keyframes eq4  { to { height: 12px; } }
    @keyframes eq5  { to { height: 22px; } }
    @keyframes eq6  { to { height: 18px; } }
    @keyframes eq7  { to { height: 24px; } }
    @keyframes eq8  { to { height: 10px; } }
    @keyframes eq9  { to { height: 20px; } }
    @keyframes eq10 { to { height: 16px; } }

    /* Progress bar */
    .pm-progress-row {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .pm-time {
      font-size: 11px;
      color: var(--text-dim);
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
      min-width: 32px;
    }
    .pm-progress {
      flex: 1;
      height: 4px;
      border-radius: 4px;
      background: rgba(0,245,255,0.12);
      cursor: pointer;
      position: relative;
      overflow: visible;
    }
    .pm-progress-fill {
      height: 100%;
      border-radius: 4px;
      background: linear-gradient(90deg, var(--neon-cyan), var(--neon-purple));
      box-shadow: 0 0 6px rgba(0,245,255,0.6);
      transition: width 0.1s linear;
      pointer-events: none;
    }
    .pm-progress:hover .pm-progress-fill {
      box-shadow: 0 0 10px rgba(0,245,255,0.9);
    }
    .pm-progress-thumb {
      position: absolute;
      top: 50%; right: calc(100% - var(--pct,0%) - 6px);
      transform: translateY(-50%);
      width: 12px; height: 12px;
      border-radius: 50%;
      background: var(--neon-cyan);
      box-shadow: 0 0 8px rgba(0,245,255,0.9);
      pointer-events: none;
      display: none;
    }
    .pm-progress:hover .pm-progress-thumb { display: block; }

    /* Transport controls */
    .pm-controls {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .pm-btn {
      background: none;
      border: none;
      cursor: pointer;
      padding: 6px;
      border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      transition: background 0.2s, box-shadow 0.2s, transform 0.1s;
      color: var(--text-dim);
    }
    .pm-btn:hover { background: rgba(0,245,255,0.08); color: var(--neon-cyan); }
    .pm-btn:active { transform: scale(0.9); }
    .pm-btn svg { width: 18px; height: 18px; fill: currentColor; }
    .pm-btn.play {
      width: 44px; height: 44px;
      background: linear-gradient(135deg, rgba(0,245,255,0.15), rgba(180,80,255,0.15));
      border: 1.5px solid var(--border-neon);
      box-shadow: 0 0 10px rgba(0,245,255,0.2);
    }
    .pm-btn.play:hover {
      background: linear-gradient(135deg, rgba(0,245,255,0.3), rgba(180,80,255,0.3));
      box-shadow: 0 0 18px rgba(0,245,255,0.5);
      color: var(--neon-cyan);
    }
    .pm-btn.play svg { width: 22px; height: 22px; }

    /* ─── Right panel (volume + actions) ─── */
    .pm-right {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
      flex-shrink: 0;
    }
    .pm-action-row {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .pm-btn.power.active {
      color: var(--neon-magenta);
      box-shadow: 0 0 10px rgba(255,68,255,0.5);
    }
    .pm-btn.close-btn { color: var(--text-dim); }
    .pm-btn.close-btn:hover { background: rgba(255,68,255,0.1); color: var(--neon-magenta); }

    .pm-vol-row {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .pm-vol {
      -webkit-appearance: none;
      appearance: none;
      width: 70px; height: 4px;
      border-radius: 4px;
      background: rgba(0,245,255,0.15);
      outline: none;
      cursor: pointer;
    }
    .pm-vol::-webkit-slider-thumb {
      -webkit-appearance: none;
      width: 12px; height: 12px;
      border-radius: 50%;
      background: var(--neon-cyan);
      box-shadow: 0 0 6px rgba(0,245,255,0.8);
      cursor: pointer;
    }
    .pm-vol::-moz-range-thumb {
      width: 12px; height: 12px;
      border-radius: 50%;
      background: var(--neon-cyan);
      box-shadow: 0 0 6px rgba(0,245,255,0.8);
      border: none;
      cursor: pointer;
    }
    .pm-btn.mute.muted { color: var(--neon-magenta); }
    .pm-btn.playlist-toggle { }

    /* ─── Playlist ─── */
    .pm-playlist {
      max-height: 0;
      overflow: hidden;
      transition: max-height 0.3s ease;
      border-top: 0 solid rgba(0,245,255,0.1);
    }
    .pm-playlist.open {
      max-height: 220px;
      border-top-width: 1px;
    }
    .pm-playlist-inner {
      padding: 8px 12px;
      display: flex;
      flex-direction: column;
      gap: 4px;
      overflow-y: auto;
      max-height: 210px;
    }
    .pm-playlist-inner::-webkit-scrollbar { width: 4px; }
    .pm-playlist-inner::-webkit-scrollbar-track { background: transparent; }
    .pm-playlist-inner::-webkit-scrollbar-thumb { background: rgba(0,245,255,0.3); border-radius: 4px; }

    .pm-pl-item {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 7px 10px;
      border-radius: 10px;
      cursor: pointer;
      transition: background 0.2s;
      border: 1px solid transparent;
    }
    .pm-pl-item:hover { background: rgba(0,245,255,0.07); border-color: rgba(0,245,255,0.15); }
    .pm-pl-item.active {
      background: rgba(0,245,255,0.1);
      border-color: rgba(0,245,255,0.3);
    }
    .pm-pl-num {
      width: 20px;
      font-size: 11px;
      color: var(--text-dim);
      font-weight: 700;
      text-align: center;
      flex-shrink: 0;
    }
    .pm-pl-item.active .pm-pl-num { color: var(--neon-cyan); text-shadow: 0 0 6px var(--neon-cyan); }
    .pm-pl-title {
      flex: 1;
      font-size: 12px;
      font-weight: 600;
      color: var(--text-main);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .pm-pl-item.active .pm-pl-title { color: var(--neon-cyan); }
    .pm-pl-dur {
      font-size: 11px;
      color: var(--text-dim);
      flex-shrink: 0;
    }

    /* ─── Mobile responsive (<600px) ─── */
    @media (max-width: 599px) {
      #phonk-panel {
        bottom: 70px;
        right: 8px;
        left: 8px;
        width: auto;
        border-radius: 16px;
      }
      .pm-main {
        flex-wrap: wrap;
        padding: 14px 14px 10px;
        gap: 12px;
      }
      .pm-vinyl { width: 60px; height: 60px; }
      .pm-vinyl-disc { width: 60px; height: 60px; }
      .pm-right {
        flex-direction: row;
        width: 100%;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
      }
      .pm-vol { width: 80px; }
    }
  `;

  /* ── SVG icons ─────────────────────────────────────── */
  var SVG = {
    disc: `<svg class="disc-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="12" cy="12" r="10" stroke="#00f5ff" stroke-width="1.5"/>
      <circle cx="12" cy="12" r="6" stroke="#b44fff" stroke-width="1"/>
      <circle cx="12" cy="12" r="2.5" fill="#00f5ff"/>
      <path d="M12 2 A10 10 0 0 1 20 7" stroke="#ff44ff" stroke-width="1.5" stroke-linecap="round"/>
    </svg>`,
    play:   `<svg viewBox="0 0 24 24"><polygon points="5,3 19,12 5,21"/></svg>`,
    pause:  `<svg viewBox="0 0 24 24"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>`,
    prev:   `<svg viewBox="0 0 24 24"><polygon points="19,4 7,12 19,20"/><rect x="5" y="4" width="2.5" height="16" rx="1"/></svg>`,
    next:   `<svg viewBox="0 0 24 24"><polygon points="5,4 17,12 5,20"/><rect x="16.5" y="4" width="2.5" height="16" rx="1"/></svg>`,
    vol:    `<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3z"/><path d="M16.5 12A4.5 4.5 0 0014 7.97v8.05c1.48-.73 2.5-2.25 2.5-3.97z" fill="currentColor"/></svg>`,
    mute:   `<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3z"/><line x1="23" y1="9" x2="17" y2="15" stroke="currentColor" stroke-width="2"/><line x1="17" y1="9" x2="23" y2="15" stroke="currentColor" stroke-width="2"/></svg>`,
    power:  `<svg viewBox="0 0 24 24"><path d="M12 3v9" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" fill="none"/><path d="M6.3 5.7A9 9 0 1 0 17.7 5.7" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" fill="none"/></svg>`,
    list:   `<svg viewBox="0 0 24 24"><line x1="8" y1="6" x2="21" y2="6" stroke="currentColor" stroke-width="2"/><line x1="8" y1="12" x2="21" y2="12" stroke="currentColor" stroke-width="2"/><line x1="8" y1="18" x2="21" y2="18" stroke="currentColor" stroke-width="2"/><circle cx="4" cy="6" r="1.5" fill="currentColor"/><circle cx="4" cy="12" r="1.5" fill="currentColor"/><circle cx="4" cy="18" r="1.5" fill="currentColor"/></svg>`,
    close:  `<svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18" stroke="currentColor" stroke-width="2"/><line x1="6" y1="6" x2="18" y2="18" stroke="currentColor" stroke-width="2"/></svg>`
  };

  /* ── Build DOM ──────────────────────────────────────── */
  var styleEl = document.createElement('style');
  styleEl.textContent = CSS;
  shadow.appendChild(styleEl);

  /* FAB */
  var fab = document.createElement('div');
  fab.id = 'phonk-fab';
  fab.innerHTML = SVG.disc + `<div class="fab-eq"><span></span><span></span><span></span></div>`;
  shadow.appendChild(fab);

  /* Panel */
  var panel = document.createElement('div');
  panel.id = 'phonk-panel';

  function buildEQBars(n) {
    var html = '';
    for (var i = 0; i < n; i++) html += '<div class="pm-eq-bar"></div>';
    return html;
  }

  function buildPlaylistItems() {
    return TRACKS.map(function(t, i) {
      return `<div class="pm-pl-item${i === currentTrack ? ' active' : ''}" data-idx="${i}">
        <span class="pm-pl-num">${i + 1}</span>
        <span class="pm-pl-title">${t.title}</span>
        <span class="pm-pl-dur" data-dur-idx="${i}">--:--</span>
      </div>`;
    }).join('');
  }

  panel.innerHTML = `
    <div class="pm-main">
      <div class="pm-vinyl">
        <div class="pm-vinyl-disc" id="pm-disc"></div>
      </div>
      <div class="pm-center" id="pm-center">
        <div class="pm-track-info">
          <div class="pm-track-text">
            <div class="pm-title" id="pm-title">${TRACKS[0].title}</div>
            <div class="pm-artist" id="pm-artist">${TRACKS[0].artist}</div>
          </div>
          <span class="pm-badge">PHONK</span>
        </div>
        <div class="pm-eq" id="pm-eq">${buildEQBars(10)}</div>
        <div class="pm-progress-row">
          <span class="pm-time" id="pm-cur">0:00</span>
          <div class="pm-progress" id="pm-progress">
            <div class="pm-progress-fill" id="pm-fill" style="width:0%"></div>
            <div class="pm-progress-thumb" id="pm-thumb"></div>
          </div>
          <span class="pm-time" id="pm-dur">0:00</span>
        </div>
        <div class="pm-controls">
          <button class="pm-btn prev"  id="pm-prev" title="Previous">${SVG.prev}</button>
          <button class="pm-btn play"  id="pm-play" title="Play/Pause">${SVG.play}</button>
          <button class="pm-btn next"  id="pm-next" title="Next">${SVG.next}</button>
        </div>
      </div>
      <div class="pm-right">
        <div class="pm-action-row">
          <button class="pm-btn power" id="pm-power" title="ON/OFF">${SVG.power}</button>
          <button class="pm-btn playlist-toggle" id="pm-plbtn" title="Playlist">${SVG.list}</button>
          <button class="pm-btn close-btn" id="pm-close" title="Close">${SVG.close}</button>
        </div>
        <div class="pm-vol-row">
          <button class="pm-btn mute" id="pm-mute" title="Mute">${SVG.vol}</button>
          <input type="range" class="pm-vol" id="pm-vol" min="0" max="1" step="0.01" value="0.7">
        </div>
      </div>
    </div>
    <div class="pm-playlist" id="pm-playlist">
      <div class="pm-playlist-inner" id="pm-pl-inner">
        ${buildPlaylistItems()}
      </div>
    </div>
  `;
  shadow.appendChild(panel);

  /* ── Element refs ───────────────────────────────────── */
  var pmDisc    = shadow.getElementById('pm-disc');
  var pmCenter  = shadow.getElementById('pm-center');
  var pmTitle   = shadow.getElementById('pm-title');
  var pmArtist  = shadow.getElementById('pm-artist');
  var pmEq      = shadow.getElementById('pm-eq');
  var pmCur     = shadow.getElementById('pm-cur');
  var pmFill    = shadow.getElementById('pm-fill');
  var pmThumb   = shadow.getElementById('pm-thumb');
  var pmDur     = shadow.getElementById('pm-dur');
  var pmProgress = shadow.getElementById('pm-progress');
  var pmPlay    = shadow.getElementById('pm-play');
  var pmPrev    = shadow.getElementById('pm-prev');
  var pmNext    = shadow.getElementById('pm-next');
  var pmPower   = shadow.getElementById('pm-power');
  var pmPlBtn   = shadow.getElementById('pm-plbtn');
  var pmClose   = shadow.getElementById('pm-close');
  var pmMute    = shadow.getElementById('pm-mute');
  var pmVol     = shadow.getElementById('pm-vol');
  var pmPlaylist = shadow.getElementById('pm-playlist');
  var pmPlInner = shadow.getElementById('pm-pl-inner');

  var panelOpen    = false;
  var playlistOpen = false;

  /* ── UI update functions ────────────────────────────── */
  function updateTrackUI() {
    var t = TRACKS[currentTrack];
    if (pmTitle)  pmTitle.textContent  = t.title;
    if (pmArtist) pmArtist.textContent = t.artist;
    // Update playlist highlight
    var items = pmPlInner ? pmPlInner.querySelectorAll('.pm-pl-item') : [];
    for (var i = 0; i < items.length; i++) {
      items[i].classList.toggle('active', parseInt(items[i].dataset.idx) === currentTrack);
    }
    // Scroll active item into view
    var activeItem = pmPlInner ? pmPlInner.querySelector('.pm-pl-item.active') : null;
    if (activeItem) activeItem.scrollIntoView({ block: 'nearest' });
  }

  function updatePlayBtn() {
    if (!pmPlay) return;
    pmPlay.innerHTML = isPlaying ? SVG.pause : SVG.play;
    // EQ animation
    if (pmCenter) pmCenter.classList.toggle('playing', isPlaying);
    if (pmDisc)   pmDisc.classList.toggle('spinning', isPlaying);
    // FAB state
    fab.classList.toggle('playing', isPlaying);
    fab.classList.toggle('on', isOn);
  }

  function updatePowerBtn() {
    if (!pmPower) return;
    pmPower.classList.toggle('active', isOn);
    fab.classList.toggle('on', isOn);
  }

  function updateProgress() {
    if (!audio) return;
    var cur = audio.currentTime || 0;
    var dur = audio.duration || 0;
    var pct = dur > 0 ? (cur / dur) * 100 : 0;
    if (pmCur)  pmCur.textContent = fmt(cur);
    if (pmDur)  pmDur.textContent = dur > 0 ? fmt(dur) : '0:00';
    if (pmFill) pmFill.style.width = pct + '%';
    if (pmThumb) pmThumb.style.setProperty('--pct', pct + '%');
  }

  function startEQ() { /* CSS handles animation */ }
  function stopEQ()  { /* CSS handles animation */ }

  function togglePanel() {
    panelOpen = !panelOpen;
    panel.classList.toggle('open', panelOpen);
    positionPanel();
  }
  function closePanel() {
    panelOpen = false;
    panel.classList.remove('open');
  }
  function togglePlaylist() {
    playlistOpen = !playlistOpen;
    if (pmPlaylist) pmPlaylist.classList.toggle('open', playlistOpen);
  }

  function positionPanel() {
    // Position panel relative to FAB
    var fabX = parseFloat(fab.style.left || 0);
    var fabY = parseFloat(fab.style.top  || 0);
    var pW   = Math.min(760, vw() - 24);
    // Right edge align: panel right edge near right of screen
    var right = Math.max(8, vw() - fabX - FAB_SIZE);
    right = Math.min(right, vw() - pW - 8);
    panel.style.right  = Math.max(8, right) + 'px';
    panel.style.left   = '';
    panel.style.bottom = (vh() - fabY + 8) + 'px';
    panel.style.top    = '';
    // Clamp so panel stays on screen
    var maxBottom = vh() - 100;
    var curBottom = parseFloat(panel.style.bottom);
    if (curBottom > maxBottom) panel.style.bottom = maxBottom + 'px';
  }

  /* ── Dragging ───────────────────────────────────────── */
  var dragState = null;
  var lastDragEnd = 0;

  function setViewportDragShield(active) {
    var vp = document.getElementById('pm-viewport');
    if (vp) vp.style.pointerEvents = active ? 'none' : '';
  }

  function onPointerDown(e) {
    if (e.button && e.button !== 0) return;
    e.preventDefault();
    var rect = fab.getBoundingClientRect();
    dragState = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startFabX: rect.left,
      startFabY: rect.top,
      moved: false
    };
    fab.style.transition = 'box-shadow 0.3s, border-color 0.3s';
    try { fab.setPointerCapture(e.pointerId); } catch (err) {}
    setViewportDragShield(true);
    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup',   onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
  }

  function onPointerMove(e) {
    if (!dragState) return;
    e.preventDefault();
    var dx = e.clientX - dragState.startClientX;
    var dy = e.clientY - dragState.startClientY;
    if (!dragState.moved && Math.abs(dx) + Math.abs(dy) > 6) dragState.moved = true;
    if (!dragState.moved) return;
    var nx = clamp(dragState.startFabX + dx, 8, vw() - FAB_SIZE - 8);
    var ny = clamp(dragState.startFabY + dy, 8, vh() - FAB_SIZE - 8);
    fab.style.left = nx + 'px';
    fab.style.top  = ny + 'px';
    if (panelOpen) positionPanel();
  }

  function endDrag(toggleIfTap) {
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup',   onPointerUp);
    window.removeEventListener('pointercancel', onPointerCancel);
    setViewportDragShield(false);
    if (!dragState) return;
    var pid = dragState.pointerId;
    var moved = dragState.moved;
    try { if (pid != null) fab.releasePointerCapture(pid); } catch (err) {}
    var fx = parseFloat(fab.style.left);
    var midX = vw() / 2;
    var snappedX = fx < midX ? 8 : vw() - FAB_SIZE - 8;
    fab.style.transition = 'left 0.3s cubic-bezier(0.2,0.8,0.2,1), top 0.1s, box-shadow 0.3s, border-color 0.3s';
    fab.style.left = snappedX + 'px';
    savePos({ x: snappedX, y: parseFloat(fab.style.top) });
    dragState = null;
    if (moved) {
      lastDragEnd = Date.now();
      if (panelOpen) setTimeout(positionPanel, 320);
    } else if (toggleIfTap) {
      togglePanel();
    }
  }

  function onPointerUp()     { endDrag(true); }
  function onPointerCancel() { endDrag(false); }

  /* ── Progress bar scrub ─────────────────────────────── */
  if (pmProgress) {
    pmProgress.addEventListener('click', function(e) {
      if (!audio || !audio.duration) return;
      var rect = pmProgress.getBoundingClientRect();
      var pct  = (e.clientX - rect.left) / rect.width;
      audio.currentTime = pct * audio.duration;
    });
  }

  /* ── Button events ──────────────────────────────────── */
  fab.addEventListener('pointerdown', onPointerDown);
  if (pmPlay)  pmPlay.addEventListener('click',  function() { userInteracted = true; togglePlay(); });
  if (pmPrev)  pmPrev.addEventListener('click',  function() { userInteracted = true; prevTrack(); });
  if (pmNext)  pmNext.addEventListener('click',  function() { userInteracted = true; nextTrack(); });
  if (pmPower) pmPower.addEventListener('click', function() { userInteracted = true; togglePower(); });
  if (pmClose) pmClose.addEventListener('click',  closePanel);
  if (pmPlBtn) pmPlBtn.addEventListener('click',  togglePlaylist);
  if (pmMute)  pmMute.addEventListener('click', function() {
    if (!audio) return;
    audio.muted = !audio.muted;
    pmMute.innerHTML = audio.muted ? SVG.mute : SVG.vol;
    pmMute.classList.toggle('muted', audio.muted);
    savePlayback();
  });
  if (pmVol) pmVol.addEventListener('input', function() {
    if (!audio) return;
    audio.volume = parseFloat(pmVol.value);
    if (audio.volume > 0) { audio.muted = false; pmMute.innerHTML = SVG.vol; pmMute.classList.remove('muted'); }
    savePlayback();
  });

  // Playlist item clicks
  if (pmPlInner) {
    pmPlInner.addEventListener('click', function(e) {
      var item = e.target.closest('.pm-pl-item');
      if (!item) return;
      userInteracted = true;
      selectTrack(parseInt(item.dataset.idx, 10));
    });
  }

  /* ── Position FAB ───────────────────────────────────── */
  function applyFabPos() {
    var saved = loadPos();
    var pos   = saved || defaultPos();
    pos.x = clamp(pos.x, 8, vw() - FAB_SIZE - 8);
    pos.y = clamp(pos.y, 8, vh() - FAB_SIZE - 8);
    fab.style.left = pos.x + 'px';
    fab.style.top  = pos.y + 'px';
  }
  applyFabPos();

  window.addEventListener('resize', function() {
    applyFabPos();
    if (panelOpen) positionPanel();
  });

  /* ── Restore state from previous session ─────────────── */
  function restoreSession() {
    var s = loadState();
    isOn         = !!s.isOn;
    var rawIdx   = typeof s.trackIndex === 'number' ? s.trackIndex : 0;
    currentTrack = ((rawIdx % TRACKS.length) + TRACKS.length) % TRACKS.length;
    initAudio();
    var savedVol = typeof s.volume === 'number' ? clamp(s.volume, 0, 1) : 0.7;
    audio.volume = savedVol;
    if (pmVol) pmVol.value = savedVol;
    if (s.muted) { audio.muted = true; if (pmMute) { pmMute.innerHTML = SVG.mute; pmMute.classList.add('muted'); } }
    audio.src = AUDIO_BASE + TRACKS[currentTrack].file;
    audio.preload = 'metadata';

    if (isOn && s.wasPlaying) {
      var seekTo = s.position || 0;
      if (s.timestamp && seekTo > 0) {
        var elapsed = (Date.now() - s.timestamp) / 1000;
        seekTo = seekTo + elapsed;
      }
      audio.addEventListener('canplay', function resume() {
        audio.removeEventListener('canplay', resume);
        if (!isOn) return;
        if (seekTo > 0 && seekTo < (audio.duration || Infinity)) audio.currentTime = seekTo;
        audio.play().then(function() {
          if (!isOn) { audio.pause(); isPlaying = false; updatePlayBtn(); return; }
          isPlaying = true;
          updatePlayBtn();
        }).catch(function() {
          isPlaying = false;
          updatePlayBtn();
        });
      }, { once: true });
      audio.load();
    } else {
      isPlaying = false;
      audio.load();
    }
    updateTrackUI();
    updatePlayBtn();
    updatePowerBtn();
  }

  /* ── Save state before unload ───────────────────────── */
  window.addEventListener('beforeunload', savePlayback);
  window.addEventListener('pagehide',     savePlayback);

  /* ── Mount & init (idempotent single mount) ─────────── */
  var mounted = false;
  function mount() {
    if (mounted || !document.body) return;
    mounted = true;
    document.body.appendChild(host);
    applyFabPos();
    restoreSession();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount, { once: true });
  } else {
    mount();
  }

})();
