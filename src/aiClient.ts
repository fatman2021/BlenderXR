/**
 * Shared browser-side helper for calling the real server-side Gemini Interactions API
 * (/api/ai/*), managing the localStorage AI artifact library, and downloading files.
 * Zero fake fallbacks and zero API key inputs.
 */

import {
  AI_FORMAT_SPECS,
  AI_LIBRARY_STORAGE_KEY,
  buildArtifactFilename,
  createArtifactRecord,
  isValidAiFormat,
  parseLibraryBundle,
  serializeLibraryBundle,
  type AiArtifactFormat,
  type AiContentArtifact,
} from './aiContentEngine';

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadAiArtifact(title: string, content: string, format: AiArtifactFormat): string {
  const spec = AI_FORMAT_SPECS[format];
  const filename = buildArtifactFilename(title, format);
  downloadTextFile(filename, content, spec.mimeType);
  return filename;
}

export function loadAiLibrary(): AiContentArtifact[] {
  try {
    const raw = localStorage.getItem(AI_LIBRARY_STORAGE_KEY);
    if (!raw) return [];
    return parseLibraryBundle(raw);
  } catch {
    return [];
  }
}

export function saveAiLibrary(artifacts: AiContentArtifact[]): void {
  try {
    localStorage.setItem(AI_LIBRARY_STORAGE_KEY, serializeLibraryBundle(artifacts));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function addArtifactToLibrary(rec: AiContentArtifact): AiContentArtifact[] {
  const existing = loadAiLibrary();
  const next = [rec, ...existing.filter((item) => item.id !== rec.id)].slice(0, 60);
  saveAiLibrary(next);
  return next;
}

export interface AiStatusResponse {
  configured: boolean;
  model: string;
}

export async function fetchAiStatus(): Promise<AiStatusResponse | null> {
  try {
    const res = await fetch('/api/ai/status');
    if (!res.ok) return null;
    const data = (await res.json()) as { configured?: boolean; model?: string };
    return {
      configured: Boolean(data.configured),
      model: data.model || 'gemini-helium',
    };
  } catch {
    return null;
  }
}

export async function requestAiCreate(
  prompt: string,
  format: AiArtifactFormat
): Promise<AiContentArtifact> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 90_000);
  try {
    const res = await fetch('/api/ai/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, format }),
      signal: controller.signal,
    });
    const data = (await res.json()) as {
      title?: string;
      format?: AiArtifactFormat;
      content?: string;
      model?: string;
      error?: string;
    };
    if (!res.ok) {
      throw new Error(data.error || `AI creation failed (HTTP ${res.status}).`);
    }
    const rec = createArtifactRecord({
      title: data.title || prompt.slice(0, 44),
      format: data.format && isValidAiFormat(data.format) ? data.format : format,
      content: data.content ?? '',
      prompt,
      model: data.model || 'gemini-helium',
    });
    addArtifactToLibrary(rec);
    return rec;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function requestGeminiScene3D(
  prompt: string,
  mediaKind: 'image' | 'video',
  seed?: number,
  rawPrompt?: string
): Promise<AiContentArtifact> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 96_000);
  const cleanRawPrompt = typeof rawPrompt === 'string' && rawPrompt.trim() ? rawPrompt.trim() : undefined;
  try {
    const res = await fetch('/api/ai/scene', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt,
        ...(cleanRawPrompt ? { rawPrompt: cleanRawPrompt } : {}),
        mediaKind,
        ...(typeof seed === 'number' && seed > 0 ? { seed: Math.floor(seed) } : {}),
      }),
      signal: controller.signal,
    });
    const data = (await res.json()) as {
      title?: string;
      content?: string;
      model?: string;
      error?: string;
    };
    if (!res.ok) {
      throw new Error(data.error || `AI scene generation failed (HTTP ${res.status}).`);
    }
    const displayPrompt = cleanRawPrompt ?? prompt;
    const rec = createArtifactRecord({
      title: data.title || displayPrompt.slice(0, 140),
      format: 'json',
      content: data.content ?? '',
      prompt: displayPrompt,
      model: data.model || 'gemini-helium',
    });
    addArtifactToLibrary(rec);
    return rec;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function requestAiEdit(
  content: string,
  instruction: string,
  format: AiArtifactFormat,
  title: string
): Promise<{ content: string; model: string }> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 90_000);
  try {
    const res = await fetch('/api/ai/edit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content, instruction, format, title }),
      signal: controller.signal,
    });
    const data = (await res.json()) as { content?: string; model?: string; error?: string };
    if (!res.ok) {
      throw new Error(data.error || `AI edit failed (HTTP ${res.status}).`);
    }
    return {
      content: data.content ?? content,
      model: data.model || 'gemini-helium',
    };
  } finally {
    window.clearTimeout(timer);
  }
}

export async function requestAiMerge(
  sources: Array<{ title: string; format: AiArtifactFormat; content: string; id?: string }>,
  targetFormat: AiArtifactFormat,
  instruction: string
): Promise<AiContentArtifact> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 90_000);
  try {
    const res = await fetch('/api/ai/merge', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        artifacts: sources.map((s) => ({ title: s.title, format: s.format, content: s.content })),
        targetFormat,
        instruction,
      }),
      signal: controller.signal,
    });
    const data = (await res.json()) as {
      title?: string;
      content?: string;
      model?: string;
      error?: string;
    };
    if (!res.ok) {
      throw new Error(data.error || `AI merge failed (HTTP ${res.status}).`);
    }
    const rec = createArtifactRecord({
      title: data.title || `Merged ${AI_FORMAT_SPECS[targetFormat].label.split(' ')[0]}`,
      format: targetFormat,
      content: data.content ?? '',
      prompt: `AI merge of ${sources.map((s) => s.title).join(', ')}`,
      model: data.model || 'gemini-helium',
      sourceIds: sources.map((s) => s.id).filter((id): id is string => Boolean(id)),
    });
    addArtifactToLibrary(rec);
    return rec;
  } finally {
    window.clearTimeout(timer);
  }
}
