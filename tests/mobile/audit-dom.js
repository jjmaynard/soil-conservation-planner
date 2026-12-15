/**
 * Mobile DOM auditor (in-page collector).
 *
 * Run via Playwright: `await page.evaluate(fs.readFileSync('tests/mobile/audit-dom.js', 'utf8'))`
 * (the file is a single expression that returns a JSON-serialisable object),
 * or paste into DevTools at a phone-width viewport.
 *
 * Optional options, set before evaluating:
 *   window.__MOBILE_AUDIT_OPTS = { maxItems: 100, phoneMaxWidth: 767 }
 *   maxItems       cap per list (default: unlimited; counts in `summary` are always complete)
 *   phoneMaxWidth  the 16px input-font check only runs at or below this width (default 767)
 *
 * Checks: horizontal overflow (topmost offender, ignoring intentionally clipped/scrolling
 * regions and off-canvas fixed panels), undersized targets (tiered), crowded targets,
 * and iOS auto-zoom inputs (<16px, phone widths only).
 *
 * Does NOT cover: axe, text < 12px, console errors, screenshots (do those in Playwright).
 */
(() => {
  const opts = Object.assign({ maxItems: Infinity, phoneMaxWidth: 767 }, window.__MOBILE_AUDIT_OPTS || {});
  const cap = (arr) => (Number.isFinite(opts.maxItems) ? arr.slice(0, opts.maxItems) : arr);

  const vw = window.innerWidth;
  const FAIL_SIZE = 24; // WCAG 2.2 SC 2.5.8 minimum
  const TARGET_SIZE = 44; // recommended
  const MIN_GAP = 8;

  const cs = (el) => window.getComputedStyle(el);

  const isVisible = (el) => {
    const s = cs(el);
    const r = el.getBoundingClientRect();
    return s.display !== 'none' && s.visibility !== 'hidden' && parseFloat(s.opacity) > 0 && r.width > 0 && r.height > 0;
  };

  // Reasonably unique selector: #id, [data-testid], else tag.classes:nth-of-type up the tree (max 4 levels).
  const part = (el) => {
    const tag = el.tagName.toLowerCase();
    if (el.id) return `${tag}#${CSS.escape(el.id)}`;
    const tid = el.getAttribute('data-testid');
    if (tid) return `${tag}[data-testid="${tid}"]`;
    const classes = typeof el.className === 'string' ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 3) : [];
    let nth = '';
    if (el.parentElement) {
      const same = Array.from(el.parentElement.children).filter((c) => c.tagName === el.tagName);
      if (same.length > 1) nth = `:nth-of-type(${same.indexOf(el) + 1})`;
    }
    return tag + (classes.length ? '.' + classes.map((c) => CSS.escape(c)).join('.') : '') + nth;
  };
  const getSelector = (el) => {
    const parts = [];
    let cur = el;
    for (let i = 0; cur && cur.nodeType === 1 && i < 4; i++, cur = cur.parentElement) {
      parts.unshift(part(cur));
      if (cur.id || cur.getAttribute('data-testid')) break;
    }
    return parts.join(' > ');
  };
  const snippet = (el) => el.outerHTML.replace(/\s+/g, ' ').slice(0, 120);
  const label = (el) => (el.innerText || el.getAttribute('aria-label') || el.getAttribute('title') || '').trim().slice(0, 40);

  const hasClippingAncestor = (el) => {
    for (let p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
      const s = cs(p);
      if (['auto', 'scroll', 'hidden', 'clip'].includes(s.overflowX)) return true;
    }
    return false;
  };
  const inFixedContext = (el) => {
    for (let p = el; p && p !== document.documentElement; p = p.parentElement) {
      const pos = cs(p).position;
      if (pos === 'fixed') return true;
    }
    return false;
  };

  // ---- 1. Horizontal overflow: report only the topmost offending element of each subtree ----
  const overflowSet = new Set();
  document.querySelectorAll('body *').forEach((el) => {
    if (!isVisible(el)) return;
    const r = el.getBoundingClientRect();
    const out = r.right > vw + 1 || r.left < -1;
    if (!out) return;
    const fullyOff = r.right <= 0 || r.left >= vw;
    if (inFixedContext(el) && fullyOff) return; // off-canvas drawer / hidden panel
    if (hasClippingAncestor(el)) return; // lives inside a deliberate scroller or clip
    overflowSet.add(el);
  });
  const overflows = [];
  overflowSet.forEach((el) => {
    if (el.parentElement && overflowSet.has(el.parentElement)) return; // child of an already-reported element
    const r = el.getBoundingClientRect();
    overflows.push({
      selector: getSelector(el),
      html: snippet(el),
      left: Math.round(r.left),
      right: Math.round(r.right),
      width: Math.round(r.width),
      causesScroll: r.right > vw + 1 && cs(el).position !== 'fixed',
      direction: r.left < -1 ? 'left' : 'right',
      text: (el.innerText || '').trim().slice(0, 40),
    });
  });

  // ---- 2. Targets ----
  const interactiveSelector = [
    'a[href]', 'button', 'input:not([type="hidden"])', 'select', 'textarea', 'summary',
    '[role="button"]', '[role="link"]', '[role="tab"]', '[role="menuitem"]', '[role="switch"]',
    '[role="checkbox"]', '[role="radio"]', '[tabindex]:not([tabindex="-1"])',
  ].join(',');

  const measured = [];
  const seen = new Set();
  document.querySelectorAll(interactiveSelector).forEach((el) => {
    // Checkbox/radio/file with a visible <label>: tapping the label toggles it, so the label is the real target
    // (also covers visually-hidden custom controls).
    let target = el;
    if (el.tagName === 'INPUT' && ['checkbox', 'radio', 'file'].includes(el.type)) {
      const r0 = el.getBoundingClientRect();
      const hidden = r0.width <= 2 || r0.height <= 2 || parseFloat(cs(el).opacity) === 0;
      const lab = el.labels && el.labels[0];
      if (lab && (hidden || isVisible(lab))) target = lab;
    }
    if (seen.has(target) || !isVisible(target)) return;
    seen.add(target);
    const rect = target.getBoundingClientRect();
    const inline = cs(target).display === 'inline' && target.tagName === 'A'; // WCAG 2.5.8 inline exception
    measured.push({ el, target, rect, inline, selector: getSelector(target) });
  });

  const smallTargets = [];
  measured.forEach(({ target, rect, inline, selector }) => {
    const w = Math.round(rect.width);
    const h = Math.round(rect.height);
    if (w >= TARGET_SIZE && h >= TARGET_SIZE) return;
    // Visually-hidden controls (sr-only pattern, e.g. the skip link) are 1px until focused.
    // They are not tap targets, so skip them unless they currently have focus.
    if (w <= 1 && h <= 1 && document.activeElement !== target) return;
    const tier = inline ? 'exempt-inline' : w < FAIL_SIZE || h < FAIL_SIZE ? 'fail' : 'warn';
    smallTargets.push({ selector, html: snippet(target), width: w, height: h, tier, text: label(target) });
  });

  // Crowding: sorted sweep, so it is O(n * neighbours) instead of O(n^2). Gap 0 / overlap counts.
  const crowdedTargets = [];
  // Large surfaces (map/canvas/scroll regions with tabindex) are containers, not tap targets: controls overlay them by design.
  const isSurface = (m) => m.rect.width * m.rect.height > 0.25 * vw * window.innerHeight;
  const nonInline = measured.filter((m) => !m.inline && !isSurface(m));
  nonInline.sort((a, b) => a.rect.top - b.rect.top);
  const related = (a, b) =>
    a.target.contains(b.target) || b.target.contains(a.target) ||
    (a.el.labels && Array.from(a.el.labels).includes(b.target)) ||
    (b.el.labels && Array.from(b.el.labels).includes(a.target));
  for (let i = 0; i < nonInline.length; i++) {
    const a = nonInline[i];
    for (let j = i + 1; j < nonInline.length; j++) {
      const b = nonInline[j];
      if (b.rect.top - a.rect.bottom >= MIN_GAP) break; // sorted by top: every later b is at least as far
      if (related(a, b)) continue;
      const hGap = Math.max(0, b.rect.left - a.rect.right, a.rect.left - b.rect.right);
      const vGap = Math.max(0, b.rect.top - a.rect.bottom, a.rect.top - b.rect.bottom);
      const dist = Math.hypot(hGap, vGap);
      if (dist < MIN_GAP) {
        crowdedTargets.push({
          elementA: a.selector,
          elementB: b.selector,
          gapPx: Math.round(dist * 10) / 10,
          overlapping: hGap === 0 && vGap === 0,
        });
      }
    }
  }

  // ---- 3. iOS auto-zoom inputs (phone widths only) ----
  const textInputTypes = ['text', 'search', 'email', 'tel', 'url', 'password', 'number', 'date', 'datetime-local', 'month', 'time', 'week', ''];
  const smallInputs = [];
  const inputCheckRan = vw <= opts.phoneMaxWidth;
  if (inputCheckRan) {
    document.querySelectorAll('input, select, textarea').forEach((el) => {
      if (el.tagName === 'INPUT' && !textInputTypes.includes((el.getAttribute('type') || '').toLowerCase())) return;
      if (!isVisible(el)) return;
      const fontSize = parseFloat(cs(el).fontSize);
      if (fontSize < 16) {
        smallInputs.push({
          selector: getSelector(el),
          html: snippet(el),
          type: el.getAttribute('type') || el.tagName.toLowerCase(),
          fontSizePx: fontSize,
        });
      }
    });
  }

  const count = (arr, tier) => arr.filter((t) => t.tier === tier).length;
  return {
    summary: {
      viewportWidth: vw,
      documentScrollWidth: document.documentElement.scrollWidth,
      hasHorizontalScroll: document.documentElement.scrollWidth > vw,
      overflowCount: overflows.length,
      smallTargetFailCount: count(smallTargets, 'fail'),
      smallTargetWarnCount: count(smallTargets, 'warn'),
      smallTargetExemptInlineCount: count(smallTargets, 'exempt-inline'),
      crowdedTargetCount: crowdedTargets.length,
      iosZoomInputCount: smallInputs.length,
      iosZoomInputCheckRan: inputCheckRan,
    },
    overflows: cap(overflows),
    smallTargets: cap(smallTargets),
    crowdedTargets: cap(crowdedTargets),
    smallInputs: cap(smallInputs),
  };
})();
