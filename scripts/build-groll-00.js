const fs = require('fs');
const path = require('path');

const ROOT = '/Users/gaia/GOLDEN-RIVER';
const INDEX_PATH = path.join(ROOT, 'operator-lab', 'operators.index.json');
const OUTPUT_PATH = path.join(ROOT, 'groll-00.html');

function escapeInlineJson(value) {
  return JSON.stringify(value, null, 2).replace(/</g, '\\u003c');
}

function buildHtml(payload) {
  const embeddedJson = escapeInlineJson(payload);
  const html = String.raw`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>GROLL-00</title>
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='12' fill='%23070503'/%3E%3Crect x='10' y='14' width='44' height='36' rx='6' fill='%231b1209' stroke='%23f7b654' stroke-width='3'/%3E%3Crect x='16' y='22' width='32' height='20' rx='2' fill='%23f7b654' opacity='.92'/%3E%3Cg fill='%23070503'%3E%3Crect x='6' y='10' width='6' height='8' rx='2'/%3E%3Crect x='6' y='22' width='6' height='8' rx='2'/%3E%3Crect x='6' y='34' width='6' height='8' rx='2'/%3E%3Crect x='52' y='10' width='6' height='8' rx='2'/%3E%3Crect x='52' y='22' width='6' height='8' rx='2'/%3E%3Crect x='52' y='34' width='6' height='8' rx='2'/%3E%3C/g%3E%3C/svg%3E">
  <style>
    :root {
      --shell-h: 100vh;
      --reel-h: 168px;
      --bottom-safe: env(safe-area-inset-bottom, 0px);
      --bg: #050403;
      --bg-top: #120d08;
      --panel: #0c0907;
      --panel-2: #17120d;
      --line: #2c241a;
      --line-soft: #1c160f;
      --ink: #ead9c3;
      --ink-strong: #fff0db;
      --muted: #c1ab8f;
      --gold: #f7b654;
      --gold-soft: #ffd48d;
      --gold-deep: #e49c2f;
      --ok: #7cc59f;

      --tok-tag: #6ea8ff;
      --tok-attr: #f08bad;
      --tok-string: #86d4a4;
      --tok-comment: #97876f;
      --tok-angle: #ccb291;
    }

    * { box-sizing: border-box; }

    html,
    body {
      margin: 0;
      min-height: 100%;
      background:
        radial-gradient(circle at top, rgba(247, 182, 84, 0.14), transparent 30%),
        linear-gradient(180deg, var(--bg-top), var(--bg));
      color: var(--ink);
      font-family: "Avenir Next", "Segoe UI", system-ui, sans-serif;
      line-height: 1.35;
    }

    body {
      min-height: var(--shell-h);
      overflow: hidden;
      overscroll-behavior: none;
      -webkit-tap-highlight-color: transparent;
    }

    @supports (height: 100dvh) {
      :root {
        --shell-h: 100dvh;
      }
    }

    button,
    select {
      font: inherit;
    }

    .shell {
      height: var(--shell-h);
      display: grid;
      grid-template-rows: minmax(0, 1fr) calc(var(--reel-h) + var(--bottom-safe));
    }

    .prompt-pane {
      margin: 12px 12px 0;
      border: 2px solid var(--line);
      border-radius: 18px;
      background:
        linear-gradient(180deg, rgba(255, 255, 255, 0.02), transparent 16%),
        linear-gradient(180deg, var(--panel-2), var(--panel));
      overflow: hidden;
      display: flex;
      flex-direction: column;
      min-height: 0;
      box-shadow:
        0 24px 60px rgba(0, 0, 0, 0.55),
        inset 0 1px 0 rgba(255, 255, 255, 0.04);
    }

    .prompt-head {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 12px;
      align-items: center;
      padding: 14px 16px;
      border-bottom: 2px solid var(--line);
      background: rgba(8, 6, 4, 0.88);
    }

    .head-copy {
      display: grid;
      gap: 2px;
      min-width: 0;
    }

    .active-id {
      font-family: "SF Mono", Menlo, monospace;
      font-size: 1rem;
      font-weight: 900;
      letter-spacing: 0.09em;
      text-transform: uppercase;
      line-height: 1.05;
      color: var(--gold-soft);
    }

    .active-label {
      margin-top: 4px;
      font-size: 0.9rem;
      color: var(--ink-strong);
      line-height: 1.3;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .active-slug {
      margin-top: 5px;
      font-family: "SF Mono", Menlo, monospace;
      font-size: 0.66rem;
      color: var(--muted);
      letter-spacing: 0.04em;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .head-actions {
      display: flex;
      gap: 0;
      align-items: center;
    }

    .btn {
      border: 2px solid var(--line);
      border-radius: 11px;
      min-height: 38px;
      padding: 0 12px;
      background: #090705;
      color: var(--ink);
      font-size: 0.66rem;
      font-weight: 900;
      letter-spacing: 0.09em;
      text-transform: uppercase;
      cursor: pointer;
      transition: transform 120ms ease, border-color 120ms ease, color 120ms ease, background 120ms ease;
    }

    .btn:hover {
      border-color: #4a3825;
      color: var(--ink-strong);
    }

    .btn:active {
      transform: translateY(1px);
    }

    .btn.primary {
      border-color: var(--gold);
      background: linear-gradient(180deg, var(--gold-soft), var(--gold-deep));
      color: #1b1209;
    }

    .prompt-text {
      flex: 1;
      min-height: 0;
      overflow: auto;
      background:
        linear-gradient(180deg, rgba(247, 182, 84, 0.02), transparent 18%),
        #060504;
      font-family: "SF Mono", Menlo, monospace;
      font-size: 0.82rem;
      line-height: 1.56;
      color: var(--ink);
      user-select: text;
      -webkit-user-select: text;
      -webkit-overflow-scrolling: touch;
      overscroll-behavior: contain;
    }

    .prompt-text::-webkit-scrollbar {
      width: 8px;
    }

    .prompt-text::-webkit-scrollbar-track {
      background: #0d0a07;
      border-left: 1px solid var(--line-soft);
    }

    .prompt-text::-webkit-scrollbar-thumb {
      background: #463722;
      border-radius: 999px;
    }

    .prompt-text::-webkit-scrollbar-thumb:hover {
      background: #634f35;
    }

    .sline {
      display: grid;
      grid-template-columns: 60px minmax(0, 1fr);
      border-bottom: 1px solid #120f0c;
    }

    .sline:last-child {
      border-bottom: none;
    }

    .ln {
      color: #ab9275;
      background: #0e0b09;
      border-right: 1px solid #241c13;
      text-align: right;
      padding: 3px 10px 3px 0;
      user-select: none;
      -webkit-user-select: none;
    }

    .lc {
      display: block;
      white-space: pre-wrap;
      word-break: break-word;
      padding: 3px 12px;
      min-height: 1.45em;
      color: var(--ink-strong);
    }

    .tok-angle { color: var(--tok-angle); }
    .tok-tag { color: var(--tok-tag); font-weight: 700; }
    .tok-attr { color: var(--tok-attr); }
    .tok-string { color: var(--tok-string); }
    .tok-comment { color: var(--tok-comment); font-style: italic; }

    .film-pane {
      position: relative;
      border-top: 2px solid #1f1a14;
      background:
        radial-gradient(circle at center, rgba(255, 214, 147, 0.18), transparent 42%),
        linear-gradient(180deg, #080604, #040302);
      overflow: hidden;
      min-height: calc(var(--reel-h) + var(--bottom-safe));
      padding-bottom: var(--bottom-safe);
    }

    .film-glow {
      position: absolute;
      inset: 0;
      pointer-events: none;
    }

    .film-glow::before,
    .film-glow::after {
      content: "";
      position: absolute;
      left: 50%;
      transform: translateX(-50%);
      border-radius: 999px;
      pointer-events: none;
    }

    .film-glow::before {
      top: 44px;
      width: 78vw;
      height: 86px;
      background: rgba(247, 182, 84, 0.52);
      filter: blur(58px);
    }

    .film-glow::after {
      top: 66px;
      width: 42vw;
      height: 42px;
      background: rgba(255, 240, 212, 0.4);
      filter: blur(32px);
    }

    .carousel-container {
      position: relative;
      z-index: 2;
      width: 100%;
      height: calc(100% - var(--bottom-safe));
      overflow-x: auto;
      display: flex;
      align-items: center;
      scroll-snap-type: x mandatory;
      scrollbar-width: none;
    }

    .carousel-container::-webkit-scrollbar {
      display: none;
    }

    .film-track {
      display: flex;
      align-items: center;
      height: 100px;
      position: relative;
      margin-top: 30px;
      background-image:
        url("data:image/svg+xml,%3Csvg width='24' height='14' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0,0 h24 v14 h-24 Z M6,3 a2,2 0 0,0 -2,2 v2 a2,2 0 0,0 2,2 h8 a2,2 0 0,0 2,-2 v-2 a2,2 0 0,0 -2,-2 Z' fill='%231e130b' fill-rule='evenodd'/%3E%3C/svg%3E"),
        url("data:image/svg+xml,%3Csvg width='24' height='14' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0,0 h24 v14 h-24 Z M6,3 a2,2 0 0,0 -2,2 v2 a2,2 0 0,0 2,2 h8 a2,2 0 0,0 2,-2 v-2 a2,2 0 0,0 -2,-2 Z' fill='%231e130b' fill-rule='evenodd'/%3E%3C/svg%3E"),
        linear-gradient(#1e130b, #1e130b);
      background-position:
        top left,
        bottom left,
        0 14px;
      background-repeat:
        repeat-x,
        repeat-x,
        repeat-x;
      background-size:
        24px 14px,
        24px 14px,
        100% calc(100% - 28px);
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.05),
        inset 0 -1px 0 rgba(255, 255, 255, 0.05),
        0 10px 30px rgba(0, 0, 0, 0.9);
      border-top: 1px solid #000;
      border-bottom: 1px solid #000;
    }

    .frame {
      scroll-snap-align: center;
      height: 72px;
      margin: 0 2px;
      padding: 7px 8px 6px;
      border-radius: 6px;
      border: 1px solid #2e2116;
      background: #140d08;
      color: #8c755c;
      cursor: pointer;
      user-select: none;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      align-items: flex-start;
      text-align: left;
      transition: transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease, background 180ms ease, color 180ms ease, opacity 180ms ease;
      opacity: 0.78;
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.02);
    }

    .frame:hover {
      opacity: 1;
      border-color: #5a452b;
    }

    .frame.active {
      opacity: 1;
      background: linear-gradient(180deg, var(--gold-soft), var(--gold-deep));
      color: #1a1209;
      border-color: #ffe1b4;
      box-shadow: 0 0 18px rgba(247, 182, 84, 0.42);
      transform: translateY(-1px) scale(1.03);
    }

    .frame-id {
      width: 100%;
      font-size: 0.5rem;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      opacity: 0.86;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .frame-main {
      width: 100%;
      font-size: 0.74rem;
      font-weight: 900;
      letter-spacing: 0.03em;
      line-height: 1.08;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .frame-sub {
      width: 100%;
      font-size: 0.51rem;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      opacity: 0.86;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .boot {
      position: fixed;
      inset: 0;
      z-index: 80;
      display: flex;
      align-items: center;
      justify-content: center;
      background:
        radial-gradient(circle at center, rgba(247, 182, 84, 0.08), transparent 32%),
        rgba(5, 4, 3, 0.94);
      transition: opacity 420ms ease, visibility 420ms ease;
    }

    .boot.done {
      opacity: 0;
      visibility: hidden;
    }

    .boot-panel {
      min-width: min(420px, calc(100vw - 36px));
      padding: 18px 18px 16px;
      border: 2px solid var(--line);
      border-radius: 16px;
      background: linear-gradient(180deg, #120d08, #0a0806);
      box-shadow:
        0 22px 60px rgba(0, 0, 0, 0.45),
        inset 0 1px 0 rgba(255, 255, 255, 0.04);
    }

    .boot-mark {
      font-family: "SF Mono", Menlo, monospace;
      font-size: 0.74rem;
      font-weight: 900;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      color: var(--gold-soft);
    }

    .boot-title {
      margin-top: 10px;
      font-size: 1.12rem;
      font-weight: 900;
      color: var(--ink-strong);
      letter-spacing: 0.02em;
    }

    .boot-sub {
      margin-top: 6px;
      font-family: "SF Mono", Menlo, monospace;
      font-size: 0.68rem;
      color: var(--muted);
      letter-spacing: 0.05em;
      text-transform: uppercase;
    }

    .boot-bar {
      margin-top: 16px;
      height: 6px;
      border-radius: 999px;
      background: #1d160f;
      overflow: hidden;
    }

    .boot-bar-fill {
      display: block;
      width: 0;
      height: 100%;
      border-radius: inherit;
      background: linear-gradient(90deg, var(--gold-deep), var(--gold-soft));
      transition: width 760ms cubic-bezier(0.19, 1, 0.22, 1);
    }

    .boot.run .boot-bar-fill {
      width: 100%;
    }

    .film-fade {
      position: absolute;
      inset: 0 auto 0 0;
      width: 64px;
      z-index: 3;
      pointer-events: none;
      background: linear-gradient(90deg, rgba(4, 3, 2, 0.96), transparent);
    }

    .film-fade.right {
      inset: 0 0 0 auto;
      background: linear-gradient(270deg, rgba(4, 3, 2, 0.96), transparent);
    }

    .toast {
      position: fixed;
      left: 50%;
      bottom: calc(var(--reel-h) + var(--bottom-safe) + 16px);
      transform: translateX(-50%) translateY(12px);
      border-radius: 999px;
      padding: 10px 14px;
      background: linear-gradient(180deg, var(--gold-soft), var(--gold));
      color: #1b1209;
      font-size: 0.68rem;
      font-weight: 900;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      box-shadow: 0 12px 28px rgba(0, 0, 0, 0.35);
      opacity: 0;
      pointer-events: none;
      transition: opacity 180ms ease, transform 180ms ease;
      z-index: 40;
    }

    .toast.show {
      opacity: 1;
      transform: translateX(-50%) translateY(0);
    }

    @media (max-width: 820px) {
      .active-id {
        font-size: 1rem;
      }

      .active-label {
        font-size: 0.84rem;
      }
    }

    @media (max-width: 640px) {
      :root {
        --reel-h: 148px;
      }

      .prompt-pane {
        margin: 8px 8px 0;
        border-radius: 14px;
      }

      .prompt-head {
        gap: 8px;
        padding-left: 10px;
        padding-right: 10px;
        padding-top: 10px;
        padding-bottom: 10px;
      }

      .prompt-text {
        font-size: 0.77rem;
      }

      .active-id {
        font-size: 0.9rem;
      }

      .active-label {
        margin-top: 2px;
        font-size: 0.78rem;
      }

      .active-slug {
        margin-top: 3px;
        font-size: 0.58rem;
      }

      .btn {
        min-height: 30px;
        padding: 0 10px;
        border-radius: 10px;
        font-size: 0.58rem;
      }

      .sline {
        grid-template-columns: 42px minmax(0, 1fr);
      }

      .ln {
        padding-right: 6px;
      }

      .lc {
        padding-left: 8px;
        padding-right: 8px;
      }

      .film-track {
        margin-top: 18px;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .boot,
      .boot-bar-fill,
      .btn,
      .frame,
      .toast {
        transition: none;
      }
    }
  </style>
</head>
<body>
  <div id="boot" class="boot" aria-hidden="true">
    <div class="boot-panel">
      <div class="boot-mark">GROLL-00</div>
      <div class="boot-title">Golden Roll Operator Index</div>
      <div id="bootSub" class="boot-sub">Recommended: use with Gemini. Paste a YouTube link or script and inspect how the prompt segments it.</div>
      <div class="boot-bar"><span id="bootBar" class="boot-bar-fill"></span></div>
    </div>
  </div>

  <main class="shell">
    <section class="prompt-pane" aria-label="Operator prompt viewer">
      <div class="prompt-head">
        <div class="head-copy">
          <div id="activeId" class="active-id">T---</div>
          <div id="activeLabel" class="active-label">Loading instructions...</div>
          <div id="activeSlug" class="active-slug">waiting for operator index</div>
        </div>
        <div class="head-actions">
          <button id="copyBtn" class="btn primary" type="button">Copy</button>
        </div>
      </div>

      <div id="promptText" class="prompt-text" role="region" aria-label="Current prompt source"></div>
    </section>

    <section class="film-pane" aria-label="Operator reel">
      <div class="film-glow"></div>
      <div class="film-fade"></div>
      <div class="film-fade right"></div>
      <div id="carousel" class="carousel-container">
        <div id="filmTrack" class="film-track"></div>
      </div>
    </section>
  </main>

  <div id="toast" class="toast"></div>

  <script id="embeddedTemplates" type="application/json">__EMBEDDED_JSON__</script>
  <script>
    const el = {
      activeId: document.getElementById('activeId'),
      activeLabel: document.getElementById('activeLabel'),
      activeSlug: document.getElementById('activeSlug'),
      promptText: document.getElementById('promptText'),
      carousel: document.getElementById('carousel'),
      filmTrack: document.getElementById('filmTrack'),
      copyBtn: document.getElementById('copyBtn'),
      toast: document.getElementById('toast'),
      boot: document.getElementById('boot'),
      bootSub: document.getElementById('bootSub')
    };

    const state = {
      templates: [],
      activeIndex: 0,
      syntaxCache: new Map(),
      itemWidth: 108,
      frameGap: 4,
      lastTickIndex: -1,
      audioCtx: null
    };

    function clamp(value, min, max) {
      return Math.max(min, Math.min(value, max));
    }

    function escapeHtml(value) {
      return String(value || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function showToast(message) {
      el.toast.textContent = message;
      el.toast.classList.add('show');
      window.clearTimeout(showToast.timer);
      showToast.timer = window.setTimeout(function () {
        el.toast.classList.remove('show');
      }, 1400);
    }

    async function copyText(value, label) {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(value);
        } else {
          const ta = document.createElement('textarea');
          ta.value = value;
          document.body.appendChild(ta);
          ta.focus();
          ta.select();
          document.execCommand('copy');
          ta.remove();
        }
        showToast(label);
      } catch (_err) {
        showToast('Copy failed');
      }
    }

    function initAudio() {
      if (!state.audioCtx) {
        state.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (state.audioCtx.state === 'suspended') {
        state.audioCtx.resume();
      }
    }

    function playTick() {
      if (navigator.vibrate) {
        navigator.vibrate([12, 30, 8]);
      }

      if (!state.audioCtx) {
        return;
      }

      const osc = state.audioCtx.createOscillator();
      const gain = state.audioCtx.createGain();
      osc.connect(gain);
      gain.connect(state.audioCtx.destination);

      osc.type = 'square';
      osc.frequency.setValueAtTime(120, state.audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(0.01, state.audioCtx.currentTime + 0.03);

      gain.gain.setValueAtTime(0.035, state.audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, state.audioCtx.currentTime + 0.03);

      osc.start(state.audioCtx.currentTime);
      osc.stop(state.audioCtx.currentTime + 0.03);
    }

    function makeTemplateTag(label) {
      const stop = new Set([
        'a', 'an', 'and', 'as', 'at', 'based', 'by', 'for', 'from',
        'in', 'into', 'of', 'on', 'or', 'the', 'to', 'with'
      ]);

      const words = String(label || '')
        .replace(/[^a-zA-Z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter(Boolean)
        .filter(function (word) {
          return !stop.has(word.toLowerCase());
        });

      if (!words.length) return 'TAG';
      if (words.length === 1) return words[0].slice(0, 4).toUpperCase();
      return words.slice(0, 4).map(function (word) {
        return word[0];
      }).join('').toUpperCase();
    }

    function highlightTagAttrs(inner) {
      return inner.replace(/([a-zA-Z_:][\w:.-]*)(=)(&quot;.*?&quot;|&#39;.*?&#39;)/g, function (_match, name, eq, value) {
        return '<span class="tok-attr">' + name + '</span>' + eq + '<span class="tok-string">' + value + '</span>';
      });
    }

    function highlightLine(line) {
      const escaped = escapeHtml(line);
      const withComments = escaped.replace(/(&lt;!--.*?--&gt;)/g, '<span class="tok-comment">$1</span>');

      return withComments.replace(/(&lt;\/?)([a-zA-Z_][\w:.-]*)([^&]*?)(\/?&gt;)/g, function (_match, open, tag, rest, close) {
        return '<span class="tok-angle">' + open + '</span>' +
          '<span class="tok-tag">' + tag + '</span>' +
          highlightTagAttrs(rest) +
          '<span class="tok-angle">' + close + '</span>';
      });
    }

    function renderSyntaxHtml(templateId, text) {
      const source = String(text || '');
      const cacheKey = templateId + ':' + source.length;
      const cached = state.syntaxCache.get(cacheKey);
      if (cached) return cached;

      const lines = source.replace(/\r\n/g, '\n').split('\n');
      const html = lines.map(function (line, index) {
        const body = line.length ? highlightLine(line) : '&nbsp;';
        return '<div class="sline"><span class="ln">' + (index + 1) + '</span><span class="lc">' + body + '</span></div>';
      }).join('');

      state.syntaxCache.set(cacheKey, html);
      if (state.syntaxCache.size > 2000) {
        state.syntaxCache.clear();
      }
      return html;
    }

    function normalizeTemplate(template) {
      const shortTag = template.short_tag || makeTemplateTag(template.label || template.template_id || 'Template');
      const displayShort = template.display_short || shortTag;
      const operatorSlug = template.workspace && template.workspace.operator_slug
        ? template.workspace.operator_slug
        : '';

      return {
        template_id: template.template_id || 'T---',
        label: template.label || template.template_id || 'Template',
        display_name: template.display_name || template.label || template.template_id || 'Template',
        display_short: displayShort,
        brand_name: template.brand_name || template.display_name || template.label || template.template_id || 'Template',
        short_tag: shortTag,
        template: template.template || '',
        type_label: template.type_label || 'Generalist',
        operator_slug: operatorSlug
      };
    }

    function activeTemplate() {
      if (!state.templates.length) return null;
      return state.templates[state.activeIndex] || null;
    }

    function renderPrompt() {
      const current = activeTemplate();
      if (!current) {
        el.activeId.textContent = 'T---';
        el.activeLabel.textContent = 'No instructions loaded.';
        el.activeSlug.textContent = 'waiting for operator index';
        el.promptText.innerHTML = '';
        return;
      }

      el.activeId.textContent = [
        current.template_id,
        current.display_short || current.short_tag
      ].filter(Boolean).join(' · ');
      el.activeLabel.textContent = current.display_name || current.label;
      el.activeSlug.textContent = [
        current.operator_slug,
        current.type_label
      ].filter(Boolean).join(' · ');
      el.promptText.innerHTML = renderSyntaxHtml(current.template_id, current.template || '');
    }

    function updateFrameStyles() {
      Array.from(el.filmTrack.children).forEach(function (node, index) {
        node.classList.toggle('active', index === state.activeIndex);
      });
    }

    function frameMainText(template) {
      return template.brand_name || template.display_name || template.short_tag || template.template_id || 'T';
    }

    function renderCarousel() {
      el.filmTrack.innerHTML = '';

      const sidePadding = Math.max(18, Math.round(window.innerWidth / 2 - state.itemWidth / 2));
      el.filmTrack.style.paddingLeft = sidePadding + 'px';
      el.filmTrack.style.paddingRight = sidePadding + 'px';

      state.templates.forEach(function (template, index) {
        const frame = document.createElement('button');
        frame.type = 'button';
        frame.className = 'frame';
        frame.style.width = state.itemWidth + 'px';
        frame.dataset.index = String(index);

        const id = document.createElement('div');
        id.className = 'frame-id';
        id.textContent = [
          template.template_id,
          template.short_tag
        ].filter(Boolean).join(' · ');

        const main = document.createElement('div');
        main.className = 'frame-main';
        main.textContent = frameMainText(template);
        main.title = template.display_name || template.label || template.template_id;

        const sub = document.createElement('div');
        sub.className = 'frame-sub';
        sub.textContent = template.display_short || template.type_label;

        frame.appendChild(id);
        frame.appendChild(main);
        frame.appendChild(sub);
        frame.addEventListener('click', function () {
          setActive(index);
          scrollToIndex(index, true);
        });
        frame.title = [
          template.template_id,
          template.display_name || template.label,
          template.operator_slug
        ].filter(Boolean).join(' · ');

        el.filmTrack.appendChild(frame);
      });

      updateFrameStyles();
    }

    function setActive(index) {
      if (!state.templates.length) return;
      state.activeIndex = clamp(index, 0, state.templates.length - 1);
      updateFrameStyles();
      renderPrompt();
    }

    function scrollToIndex(index, smooth) {
      const left = clamp(index, 0, state.templates.length - 1) * (state.itemWidth + state.frameGap);
      el.carousel.scrollTo({
        left: left,
        behavior: smooth ? 'smooth' : 'auto'
      });
    }

    function move(delta) {
      if (!state.templates.length) return;
      const next = clamp(state.activeIndex + delta, 0, state.templates.length - 1);
      if (next === state.activeIndex) return;
      setActive(next);
      scrollToIndex(next, true);
      playTick();
      state.lastTickIndex = next;
    }

    function syncFromScroll() {
      if (!state.templates.length) return;
      const raw = Math.round(el.carousel.scrollLeft / (state.itemWidth + state.frameGap));
      const next = clamp(raw, 0, state.templates.length - 1);

      if (next !== state.lastTickIndex) {
        if (state.lastTickIndex !== -1) {
          playTick();
        }
        state.lastTickIndex = next;
      }

      if (next !== state.activeIndex) {
        setActive(next);
      }
    }

    function resizeFrames() {
      state.itemWidth = window.innerWidth <= 640 ? 108 : 132;
      const current = state.activeIndex;
      renderCarousel();
      scrollToIndex(current, false);
    }

    function runBootSequence() {
      if (!el.boot) return;
      el.bootSub.textContent = 'Recommended: use with Gemini. Paste a YouTube link or script and inspect how the prompt segments it. ' + state.templates.length + ' operators synced from operator-lab.';
      requestAnimationFrame(function () {
        el.boot.classList.add('run');
      });
      window.setTimeout(function () {
        el.boot.classList.add('done');
      }, 2200);
    }

    function loadEmbedded() {
      const node = document.getElementById('embeddedTemplates');
      if (!node) return false;

      const raw = node.textContent.trim();
      if (!raw) return false;

      try {
        const payload = JSON.parse(raw);
        const templates = Array.isArray(payload.templates) ? payload.templates : [];
        if (!templates.length) return false;

        state.templates = templates.map(function (template) {
          return normalizeTemplate(template);
        });
        return true;
      } catch (_err) {
        return false;
      }
    }

    document.body.addEventListener('pointerdown', initAudio, { once: true });
    document.body.addEventListener('keydown', initAudio, { once: true });

    el.copyBtn.addEventListener('click', function () {
      const current = activeTemplate();
      if (!current) return;
      copyText((current.template || '').trim() + '\n', current.template_id + ' copied');
    });

    el.carousel.addEventListener('scroll', syncFromScroll, { passive: true });

    window.addEventListener('resize', function () {
      window.clearTimeout(resizeFrames.timer);
      resizeFrames.timer = window.setTimeout(resizeFrames, 80);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        move(-1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        move(1);
      }
    });

    if (!loadEmbedded()) {
      el.activeLabel.textContent = 'Could not load operator data.';
      el.activeSlug.textContent = 'embedded data missing';
    } else {
      resizeFrames();
      setActive(0);
      scrollToIndex(0, false);
      state.lastTickIndex = 0;
      runBootSequence();
      showToast('Loaded ' + state.templates.length + ' operators');
    }
  </script>
</body>
</html>
`;

  return html.replace('__EMBEDDED_JSON__', embeddedJson);
}

function main() {
  const payload = JSON.parse(fs.readFileSync(INDEX_PATH, 'utf8'));
  fs.writeFileSync(OUTPUT_PATH, buildHtml(payload), 'utf8');
  console.log('Wrote ' + OUTPUT_PATH + ' with ' + (payload.instruction_count || 0) + ' operators.');
}

main();
