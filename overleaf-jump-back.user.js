// ==UserScript==
// @name         Overleaf – Jump Back
// @namespace    https://github.com/Andi-3108/overleaf-jump-back
// @version      1.0.0
// @description  Go Back / Go Forward for jumps in the Overleaf PDF viewer (links, \ref, citations, jump-to-PDF) – Alt+, / Alt+.
// @author       Andreas Kagerbauer
// @match        https://*.overleaf.com/project/*
// @match        https://overleaf.com/project/*
// @grant        none
// @run-at       document-start
// @license      MIT
// @homepageURL  https://github.com/Andi-3108/overleaf-jump-back
// @supportURL   https://github.com/Andi-3108/overleaf-jump-back/issues
// @updateURL    https://raw.githubusercontent.com/Andi-3108/overleaf-jump-back/main/overleaf-jump-back.user.js
// @downloadURL  https://raw.githubusercontent.com/Andi-3108/overleaf-jump-back/main/overleaf-jump-back.user.js
// ==/UserScript==

(function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Configuration
  // ---------------------------------------------------------------------------
  const CONFIG = {
    // A cursor move counts as a "jump" if it spans at least this many lines.
    minJumpLines: 8,
    // Maximum number of remembered positions.
    maxHistory: 100,
    // Where Alt+, / Alt+. jump:
    //   'pdf'    – always in the PDF viewer
    //   'editor' – always in the code editor
    //   'auto'   – in whichever pane you used last
    target: 'pdf',
  };

  const TAG = '[overleaf-jump-back]';
  // Shortcuts: Alt+,  = back   Alt+.  = forward   (macOS: Option+, / Option+.)
  // Chosen because neither the browser nor Overleaf uses them.
  // e.code is the physical key, so this works on German, US, … layouts alike.
  function shortcutOf(e) {
    if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return null;
    if (e.code === 'Comma') return 'back';
    if (e.code === 'Period') return 'forward';
    return null;
  }

  let api = null; // editor history, set once the editor hook has fired
  let lastPane = 'editor'; // which pane Alt+, / Alt+. acts on: 'editor' | 'pdf'

  // ---------------------------------------------------------------------------
  // PDF viewer history
  // ---------------------------------------------------------------------------
  // Overleaf's PDF viewer is PDF.js. We find its scroll container (the element
  // that scrolls and contains the rendered pages) and remember where it was
  // before every "programmatic" jump – clicking a link in the PDF, Overleaf's
  // "jump to PDF" arrow, double-click sync … – while ignoring normal scrolling
  // with mouse wheel, scrollbar or keyboard.
  const pdf = {
    container: null,
    back: [], // entries: { frac, height }  (position as fraction of total height)
    fwd: [],
    settled: null, // last resting position
    pendingFrom: null, // resting position before the current programmatic move
    lastManual: 0, // time of last wheel / scrollbar / key interaction
    ignoreUntil: 0, // ignore scroll events caused by our own navigation
    timer: null,
  };

  const PDF_SELECTOR = '.pdfViewer, .pdfjs-viewer, .pdf-viewer, [data-page-number]';

  function isPdfContainer(el) {
    return (
      el instanceof Element &&
      el.scrollHeight > el.clientHeight + 10 &&
      (el.matches(PDF_SELECTOR) || !!el.querySelector('.pdfViewer, .page[data-page-number]'))
    );
  }

  function inPdfArea(el) {
    if (!(el instanceof Element)) return false;
    if (pdf.container && pdf.container.contains(el)) return true;
    return !!el.closest('.pdfViewer, .pdfjs-viewer, .pdf-viewer, .pdf, [class*="pdf-viewer"]');
  }

  const snapshot = (c) => ({ top: c.scrollTop, height: c.scrollHeight, view: c.clientHeight });

  // Manual scrolling – remember the time so the scroll it causes is not a "jump".
  const markManual = () => {
    pdf.lastManual = Date.now();
  };
  window.addEventListener('wheel', (e) => inPdfArea(e.target) && markManual(), { capture: true, passive: true });
  window.addEventListener('touchmove', (e) => inPdfArea(e.target) && markManual(), { capture: true, passive: true });
  window.addEventListener(
    'keydown',
    (e) => {
      if (inPdfArea(document.activeElement) && /^(Page|Arrow|Home|End|Space)/.test(e.code)) markManual();
    },
    true,
  );

  // Track which pane the user works in.
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (pdf.container && e.target === pdf.container) markManual(); // scrollbar drag
      else pdf.lastManual = 0; // a click (e.g. on a link) ends manual scrolling
      lastPane = inPdfArea(e.target) ? 'pdf' : 'editor';
    },
    true,
  );

  // Scroll does not bubble, but it can be captured on document.
  document.addEventListener(
    'scroll',
    (e) => {
      const c = e.target;
      if (c !== pdf.container) {
        if (!isPdfContainer(c)) return;
        // New / re-rendered PDF viewer.
        pdf.container = c;
        pdf.settled = snapshot(c);
        pdf.pendingFrom = null;
        return;
      }
      const now = Date.now();
      if (now < pdf.ignoreUntil) {
        pdf.settled = snapshot(c);
        return;
      }
      const manual = now - pdf.lastManual < 700;
      if (!manual && pdf.pendingFrom === null && pdf.settled) pdf.pendingFrom = pdf.settled;

      clearTimeout(pdf.timer);
      pdf.timer = setTimeout(() => {
        const cur = snapshot(c);
        const from = pdf.pendingFrom;
        pdf.pendingFrom = null;
        pdf.settled = cur;
        if (!from) return;
        // Zoom or recompile changes the total height – that's not a jump.
        if (Math.abs(cur.height - from.height) / from.height > 0.03) return;
        if (Math.abs(cur.top - from.top) < cur.view * 0.6) return;
        pdf.back.push({ frac: from.top / from.height });
        if (pdf.back.length > CONFIG.maxHistory) pdf.back.shift();
        pdf.fwd = [];
        lastPane = 'pdf';
      }, 250);
    },
    true,
  );

  function pdfJump(fromStack, toStack) {
    const c = pdf.container;
    if (!c || !c.isConnected) return false;
    const target = fromStack.pop();
    if (!target) return false;
    toStack.push({ frac: c.scrollTop / c.scrollHeight });
    clearTimeout(pdf.timer);
    pdf.pendingFrom = null;
    pdf.ignoreUntil = Date.now() + 500;
    c.scrollTop = target.frac * c.scrollHeight;
    return true;
  }

  // Listen on the whole page (capture phase), so the shortcut works no matter
  // where the focus is – e.g. right after clicking in the file outline – and
  // the browser never navigates back to the project list.
  window.addEventListener(
    'keydown',
    (e) => {
      const action = shortcutOf(e);
      if (!action) return;
      e.preventDefault();
      e.stopPropagation();
      const pane = CONFIG.target === 'auto' ? lastPane : CONFIG.target;
      if (pane === 'pdf') {
        if (action === 'back') pdfJump(pdf.back, pdf.fwd);
        else pdfJump(pdf.fwd, pdf.back);
        return;
      }
      if (!api) {
        console.warn(TAG, 'editor not hooked yet – Overleaf may have changed its editor API.');
        return;
      }
      if (action === 'back') api.back();
      else api.forward();
    },
    true,
  );

  // Debugging helper for the PDF part.
  window.__overleafJumpBackPdf = pdf;

  window.addEventListener('UNSTABLE_editor:extensions', (event) => {
    const { CodeMirror, extensions } = (event && event.detail) || {};
    if (!CodeMirror || !CodeMirror.EditorView || !CodeMirror.EditorSelection || !extensions) {
      console.warn(TAG, 'CodeMirror API not available – Overleaf may have changed its editor.');
      return;
    }
    const { EditorView, EditorSelection } = CodeMirror;

    let back = []; // positions to go back to (document offsets)
    let fwd = []; // positions to go forward to
    let lastState = null; // last EditorState seen, to detect file switches
    let activeView = null; // the editor view we last saw
    let navigating = false; // true while we dispatch our own jump

    const lineOf = (state, pos) => state.doc.lineAt(Math.min(pos, state.doc.length)).number;

    function reset(state) {
      back = [];
      fwd = [];
      lastState = state;
    }

    // Observe every editor update and record large cursor jumps.
    const recorder = EditorView.updateListener.of((update) => {
      activeView = update.view;

      // Overleaf swaps the whole editor state when you open another file.
      // History is per file for now, so start fresh in that case.
      if (lastState !== null && update.startState !== lastState) {
        reset(update.state);
        return;
      }
      lastState = update.state;

      // Keep stored positions valid while the text is edited.
      if (update.docChanged) {
        const map = (p) => update.changes.mapPos(p);
        back = back.map(map);
        fwd = fwd.map(map);
      }

      if (!update.selectionSet || navigating) return;

      // Typing, deleting, undo/redo move the cursor too – those are not jumps.
      const isEdit = update.transactions.some(
        (tr) =>
          tr.isUserEvent('input') ||
          tr.isUserEvent('delete') ||
          tr.isUserEvent('undo') ||
          tr.isUserEvent('redo') ||
          tr.isUserEvent('move.drop'),
      );
      if (isEdit) return;

      let from = update.startState.selection.main.head;
      if (update.docChanged) from = update.changes.mapPos(from);
      const to = update.state.selection.main.head;

      const distance = Math.abs(lineOf(update.state, to) - lineOf(update.state, from));
      if (distance < CONFIG.minJumpLines) return;

      const top = back[back.length - 1];
      if (top === undefined || lineOf(update.state, top) !== lineOf(update.state, from)) {
        back.push(from);
        if (back.length > CONFIG.maxHistory) back.shift();
      }
      fwd = []; // a new jump invalidates the forward history (like a browser)
      lastPane = 'editor';
    });

    function jump(fromStack, toStack) {
      const view = activeView;
      if (!view) return;
      if (lastState !== null && view.state !== lastState) {
        // File was switched without any further editor update.
        reset(view.state);
        return;
      }
      const target = fromStack.pop();
      if (target === undefined) return;
      const pos = Math.min(target, view.state.doc.length);
      toStack.push(view.state.selection.main.head);
      navigating = true;
      try {
        view.dispatch({
          selection: EditorSelection.cursor(pos),
          effects: EditorView.scrollIntoView(pos, { y: 'center' }),
          userEvent: 'select.jumpback',
        });
      } finally {
        navigating = false;
      }
      view.focus();
    }

    extensions.push(recorder);

    api = {
      back: () => jump(back, fwd),
      forward: () => jump(fwd, back),
      get history() {
        return { back: [...back], forward: [...fwd] };
      },
    };
    // Handy for debugging in the browser console.
    window.__overleafJumpBack = api;

    console.info(TAG, 'editor hooked – ready');
  });

  console.info(TAG, 'script loaded, waiting for editor …');
})();
