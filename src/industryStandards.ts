/**
 * Industry-standard engineering utilities:
 * - WCAG 2.1 AA / AAA relative luminance & contrast ratio verification
 * - Safe HTML escaping to prevent XSS in dynamic template literals
 * - Quota-safe localStorage JSON helpers (ISO/IEC 25010 fault tolerance)
 * - Global error & unhandled-rejection resilience handler
 * - Accessible live-region announcer helper
 */

export interface ContrastCheckResult {
  ratio: number;
  passesAA: boolean;
  passesAALarge: boolean;
  passesAAA: boolean;
}

export interface StandardsChecklistItem {
  id: string;
  standard: 'WCAG 2.1 AA' | 'WAI-ARIA 1.2' | 'OWASP Web' | 'ISO/IEC 25010' | 'Web Metadata';
  requirement: string;
  implemented: boolean;
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.trim().replace(/^#/, '');
  const full =
    clean.length === 3
      ? `${clean[0]}${clean[0]}${clean[1]}${clean[1]}${clean[2]}${clean[2]}`
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    throw new Error(`Invalid hex color: ${hex}`);
  }
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function srgbChannelToLinear(channel255: number): number {
  const s = Math.max(0, Math.min(1, channel255 / 255));
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

/** WCAG 2.1 relative luminance L in [0, 1]. */
export function computeRelativeLuminance(hexColor: string): number {
  const [r, g, b] = parseHexRgb(hexColor);
  return (
    0.2126 * srgbChannelToLinear(r) +
    0.7152 * srgbChannelToLinear(g) +
    0.0722 * srgbChannelToLinear(b)
  );
}

/** WCAG 2.1 contrast ratio between foreground and background hex colors. */
export function computeWcagContrast(fgHex: string, bgHex: string): ContrastCheckResult {
  const l1 = computeRelativeLuminance(fgHex);
  const l2 = computeRelativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  const ratio = Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
  return {
    ratio,
    passesAA: ratio >= 4.5,
    passesAALarge: ratio >= 3.0,
    passesAAA: ratio >= 7.0,
  };
}

/** Escapes untrusted strings before interpolation into HTML markup (OWASP XSS defense). */
export function escapeHtml(raw: string): string {
  return String(raw)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Validates that a URL uses an allowed safe scheme (blocks javascript:/data: injection). */
export function isSafeUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') || trimmed.startsWith('#') || trimmed.startsWith('./')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'blob:';
  } catch {
    return false;
  }
}

/** Safe JSON read from storage (returns fallback if unavailable or corrupted). */
export function safeStorageGet<T>(key: string, fallback: T): T {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/** Safe JSON write to storage (guards against quota errors or restricted contexts). */
export function safeStorageSet(key: string, value: unknown): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** Announces a status message politely to assistive technologies when available. */
export function announceStatus(message: string): void {
  if (typeof document === 'undefined') return;
  const region = document.getElementById('sr-live-announcer');
  if (region) {
    region.textContent = '';
    requestAnimationFrame(() => {
      region.textContent = message;
    });
  }
}

let resilienceInstalled = false;

/**
 * Installs global window error & unhandledrejection handlers once to record
 * fatal/unexpected runtime issues cleanly and prevent silent crashes.
 */
export function installGlobalErrorResilience(): void {
  if (resilienceInstalled || typeof window === 'undefined') return;
  resilienceInstalled = true;

  const logIssue = (kind: string, detail: string) => {
    try {
      const key = 'xr_studio_last_runtime_issue';
      safeStorageSet(key, { kind, detail: detail.slice(0, 240), at: Date.now() });
    } catch {
      // Ignore secondary storage errors inside error handler
    }
  };

  window.addEventListener('error', (event) => {
    if (event.message) {
      logIssue('error', event.message);
      console.warn('[Resilience] Caught runtime error:', event.message);
    }
  });

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason instanceof Error ? event.reason.message : String(event.reason ?? 'unknown');
    logIssue('unhandledrejection', reason);
    console.warn('[Resilience] Caught unhandled rejection:', reason);
  });
}

export const INDUSTRY_STANDARDS_CHECKLIST: readonly StandardsChecklistItem[] = [
  { id: 'wcag-landmarks', standard: 'WAI-ARIA 1.2', requirement: 'Semantic banner, nav, main, tablist/tab, and live-region landmarks', implemented: true },
  { id: 'wcag-labels', standard: 'WCAG 2.1 AA', requirement: 'Accessible labels on all visible buttons, inputs, selects, and sliders', implemented: true },
  { id: 'wcag-focus', standard: 'WCAG 2.1 AA', requirement: 'High-contrast :focus-visible keyboard outlines and skip-to-main link', implemented: true },
  { id: 'wcag-motion', standard: 'WCAG 2.1 AA', requirement: 'Respects prefers-reduced-motion user preference', implemented: true },
  { id: 'owasp-xss', standard: 'OWASP Web', requirement: 'No hardcoded secrets, no window.alert/open, HTML escaping & safe URL checks', implemented: true },
  { id: 'iso-resilience', standard: 'ISO/IEC 25010', requirement: 'Global error/rejection recovery and fault-tolerant storage helpers', implemented: true },
  { id: 'web-meta', standard: 'Web Metadata', requirement: 'Synced title, OpenGraph, Twitter Card, theme-color, color-scheme, and favicon', implemented: true },
] as const;
