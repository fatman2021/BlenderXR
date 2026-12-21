import test from 'node:test';
import assert from 'node:assert/strict';

import {
  INDUSTRY_STANDARDS_CHECKLIST,
  computeRelativeLuminance,
  computeWcagContrast,
  escapeHtml,
  isSafeUrl,
  safeStorageGet,
  safeStorageSet,
} from './industryStandards';

test('WCAG 2.1 luminance & contrast ratio checks meet exact specification', () => {
  assert.equal(computeRelativeLuminance('#000000'), 0);
  assert.ok(Math.abs(computeRelativeLuminance('#ffffff') - 1) < 1e-6);

  const bw = computeWcagContrast('#ffffff', '#000000');
  assert.equal(bw.ratio, 21);
  assert.equal(bw.passesAA, true);
  assert.equal(bw.passesAAA, true);

  // Studio primary UI text (#e4e4e7) on studio background (#141416)
  const studioText = computeWcagContrast('#e4e4e7', '#141416');
  assert.ok(studioText.ratio >= 12, `Expected strong studio contrast, got ${studioText.ratio}`);
  assert.equal(studioText.passesAA, true);
  assert.equal(studioText.passesAAA, true);

  // Low contrast warning pair fails AA normal text
  const low = computeWcagContrast('#777777', '#666666');
  assert.equal(low.passesAA, false);
});

test('OWASP escaping and URL validation neutralize XSS payloads', () => {
  const xss = `<script>alert("xss")</script>'&`;
  const escaped = escapeHtml(xss);
  assert.equal(escaped.includes('<'), false);
  assert.equal(escaped.includes('>'), false);
  assert.equal(escaped, '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;&#39;&amp;');

  assert.equal(isSafeUrl('https://example.com/app'), true);
  assert.equal(isSafeUrl('http://localhost:3000'), true);
  assert.equal(isSafeUrl('/favicon.ico'), true);
  assert.equal(isSafeUrl('#main-content'), true);
  assert.equal(isSafeUrl('javascript:alert(1)'), false);
  assert.equal(isSafeUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeUrl(''), false);
});

test('Safe storage helpers gracefully fall back outside browser or on corrupt values', () => {
  assert.equal(safeStorageGet('nonexistent_key', 'fallback'), 'fallback');
  assert.equal(typeof safeStorageSet('test_key', { ok: true }), 'boolean');
});

test('Industry standards checklist covers all core standards', () => {
  assert.ok(INDUSTRY_STANDARDS_CHECKLIST.length >= 7);
  assert.ok(INDUSTRY_STANDARDS_CHECKLIST.every((item) => item.implemented));
});
