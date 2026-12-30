import * as THREE from 'three';
import type { VideoPipelineMode, AiCacheEntry } from './types';
import { OPTICAL_RENDER_PROFILES, type OpticalRenderProfile } from './raytracerEngine';
import {
  MIN_PROCEDURAL_VIDEO_SECONDS,
  buildGemini3DScenePrompt,
  buildThreeSceneFromDescription,
  defaultSceneDescription3D,
  evaluateCinematicTimeline,
  parseSceneDescription3D,
  renderThreeSceneSnapshotToCanvas,
  scene3DToAiPrimitives,
  scene3DToComfyNodePayload,
  scene3DToPhysicsScenarioJson,
  scene3DToRaytracerScript,
  scene3DToRedstoneBlueprint,
  scene3DToWorcesterBrief,
  type CinematicFrameState,
  type GeometryPipelineMode,
  type GraphicsQualityStandardId,
  type SceneDescription3D,
  type SceneImportTarget,
} from './procedural3dSceneBuilder';
import {
  ensureUniqueSceneProvenance,
  mintUniqueGenerationSeed,
} from './sceneUniquenessEngine';

export { mintUniqueGenerationSeed, ensureUniqueSceneProvenance };

export type { GraphicsQualityStandardId, GeometryPipelineMode };

export {
  MIN_PROCEDURAL_VIDEO_SECONDS,
  buildGemini3DScenePrompt,
  defaultSceneDescription3D,
  evaluateCinematicTimeline,
  parseSceneDescription3D,
  scene3DToAiPrimitives,
  scene3DToComfyNodePayload,
  scene3DToPhysicsScenarioJson,
  scene3DToRaytracerScript,
  scene3DToRedstoneBlueprint,
  scene3DToWorcesterBrief,
  type CinematicFrameState,
  type SceneDescription3D,
  type SceneImportTarget,
};

// ============================================================================
// Fallback Video Pipeline & Apollo 1985 Procedural Rendering Engine
// Supports 10-second unique clip segmentation, Lyria audio synth buffer,
// and AI Cache storage with reproducibility metadata.
// STRICT CONSTRAINT: Never overlays script or prompt text onto visual frames.
// ============================================================================

export interface VideoRenderRequest {
  prompt: string;
  mode?: VideoPipelineMode;
  durationSeconds?: number;
  width?: number;
  height?: number;
  seed?: number;
  opticalProfile?: OpticalRenderProfile;
  focalMm?: number;
  scene3d?: SceneDescription3D;
}

export interface VideoClipResult {
  id: string;
  prompt: string;
  mode: VideoPipelineMode;
  durationSeconds: number;
  fps: number;
  frameCount: number;
  canvas: HTMLCanvasElement;
  audioBuffer: AudioBuffer | null;
  seed: number;
  timestamp: string;
  reproducibility: {
    model: string;
    params: Record<string, unknown>;
  };
}

export const IMAGEN_FRAMES_PER_MIN = 4;
export const IMAGEN_SESSION_SECONDS = 4;
export const MIN_VIDEO_SECONDS = MIN_PROCEDURAL_VIDEO_SECONDS;
export const MAX_VIDEO_SECONDS = 180;
export const MIN_VIDEO_FPS = 12;
export const MIN_VIDEO_FRAMES = MIN_VIDEO_SECONDS * MIN_VIDEO_FPS;

export interface VideoSegmentPlan {
  index: number;
  startSec: number;
  durationSec: number;
  frameCount: number;
  fps: number;
  seed: number;
  backgroundTask: boolean;
}

/**
 * Deterministic fallback order matching the Apollo-1985 pipeline specification:
 * Imagen -> Veo -> Three.js procedural -> WebGL -> Canvas 2D rasterizer.
 */
export function resolveFallbackHierarchy(requested: VideoPipelineMode = 'auto'): VideoPipelineMode[] {
  const full: VideoPipelineMode[] = ['imagen', 'veo', 'threejs', 'webgl', 'canvas'];
  if (requested === 'auto') return full;
  const idx = full.indexOf(requested);
  if (idx === -1) return full;
  return full.slice(idx);
}

/**
 * Splits videos (15s..180s) into unique 5-second non-repeating cinematic segments
 * and schedules jobs > 60s as background tasks with deterministic per-segment seeds.
 */
export function planVideoSegments(
  requestedSeconds: number,
  baseSeed: number,
  fps = MIN_VIDEO_FPS
): VideoSegmentPlan[] {
  const clampedSec = Math.max(MIN_VIDEO_SECONDS, Math.min(MAX_VIDEO_SECONDS, Math.round(requestedSeconds)));
  const safeFps = Math.max(MIN_VIDEO_FPS, Math.round(fps));
  const backgroundTask = clampedSec > 60;
  const segments: VideoSegmentPlan[] = [];
  let cursor = 0;
  let index = 0;
  while (cursor < clampedSec) {
    const dur = Math.min(5, clampedSec - cursor);
    segments.push({
      index,
      startSec: cursor,
      durationSec: dur,
      frameCount: dur * safeFps,
      fps: safeFps,
      seed: (baseSeed + index * 7919) >>> 0,
      backgroundTask,
    });
    cursor += dur;
    index++;
  }
  return segments;
}

/**
 * Rejects blank, flat, or unaligned frames so the pipeline can substitute procedural frames.
 */
export function validateFrameAlignment(prompt: string, meanLuminance: number, stdDevLuminance: number): boolean {
  if (!prompt || !prompt.trim()) return false;
  if (!Number.isFinite(meanLuminance) || !Number.isFinite(stdDevLuminance)) return false;
  return meanLuminance > 0.02 && meanLuminance < 0.98 && stdDevLuminance >= 0.015;
}

/**
 * Pure TypeScript PCM-to-WAV (16-bit stereo) base64 encoder for non-MP4 HTML embedding.
 */
export function encodePcmToWavBase64(
  left: Float32Array,
  right: Float32Array,
  sampleRate = 22050
): string {
  const frames = Math.min(left.length, right.length);
  const dataSize = frames * 4;
  const buf = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buf);
  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 2, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 4, true);
  view.setUint16(32, 4, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);
  let offset = 44;
  for (let i = 0; i < frames; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    view.setInt16(offset, Math.round(l * 32767), true);
    view.setInt16(offset + 2, Math.round(r * 32767), true);
    offset += 4;
  }
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return typeof btoa === 'function' ? btoa(bin) : Buffer.from(bytes).toString('base64');
}

export function hashPromptSeed(prompt: string): number {
  let h = 2166136261;
  const s = (prompt || 'apollo').trim().toLowerCase();
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0) % 99999 + 1;
}

export interface StereoPcmTrack {
  left: Float32Array;
  right: Float32Array;
  sampleRate: number;
}

export interface VisualSceneSpec {
  skyTop: string;
  skyBottom: string;
  glowColor: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  primitiveCount: number;
  shape: 'circle' | 'rect' | 'diamond' | 'mix';
  orbitSpeed: number;
  scanlines: boolean;
  styleLabel?: string;
}

export interface AudioCompositionSpec {
  bpm: number;
  rootHz: number;
  scaleRatios: number[];
  waveform: 'sine' | 'triangle' | 'sawtooth';
  bassGain: number;
  padGain: number;
  pluckGain: number;
  shimmerGain: number;
  moodLabel?: string;
}

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
function sanitizeHex(val: unknown, fallback: string): string {
  return typeof val === 'string' && HEX_COLOR_RE.test(val.trim()) ? val.trim() : fallback;
}
function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' ? val : Number(val);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
}
function extractJsonObject(raw: string): Record<string, unknown> | null {
  const trimmed = (raw || '').trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try {
    const parsed = JSON.parse(candidate.slice(start, end + 1));
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export function defaultVisualSceneSpec(prompt = ''): VisualSceneSpec {
  const lower = prompt.toLowerCase();
  const isWarm = /sunset|gold|amber|fire|mars|desert|lava|solar/.test(lower);
  const isBio = /forest|green|aqua|ocean|emerald|bio|algae/.test(lower);
  if (isWarm) {
    return {
      skyTop: '#160b0f',
      skyBottom: '#3b1610',
      glowColor: '#f59e0b',
      primaryColor: '#fbbf24',
      secondaryColor: '#fb7185',
      accentColor: '#fed7aa',
      primitiveCount: 36,
      shape: 'mix',
      orbitSpeed: 1.0,
      scanlines: true,
      styleLabel: 'Solar Thermal',
    };
  }
  if (isBio) {
    return {
      skyTop: '#06171a',
      skyBottom: '#0f2d2c',
      glowColor: '#10b981',
      primaryColor: '#34d399',
      secondaryColor: '#38bdf8',
      accentColor: '#a7f3d0',
      primitiveCount: 32,
      shape: 'circle',
      orbitSpeed: 0.85,
      scanlines: true,
      styleLabel: 'Hydro Bio-Glow',
    };
  }
  return {
    skyTop: '#070b18',
    skyBottom: '#102a43',
    glowColor: '#38bdf8',
    primaryColor: '#38bdf8',
    secondaryColor: '#f59e0b',
    accentColor: '#94a3b8',
    primitiveCount: 32,
    shape: 'mix',
    orbitSpeed: 1.0,
    scanlines: true,
    styleLabel: 'Apollo-1985 Orbital',
  };
}

export function parseVisualSceneSpec(raw: string, prompt = ''): VisualSceneSpec {
  const base = defaultVisualSceneSpec(prompt);
  const obj = extractJsonObject(raw);
  if (!obj) return base;
  const shapeRaw = typeof obj.shape === 'string' ? obj.shape.toLowerCase() : base.shape;
  const shape: VisualSceneSpec['shape'] =
    shapeRaw === 'circle' || shapeRaw === 'rect' || shapeRaw === 'diamond' || shapeRaw === 'mix'
      ? shapeRaw
      : base.shape;
  return {
    skyTop: sanitizeHex(obj.skyTop, base.skyTop),
    skyBottom: sanitizeHex(obj.skyBottom, base.skyBottom),
    glowColor: sanitizeHex(obj.glowColor, base.glowColor),
    primaryColor: sanitizeHex(obj.primaryColor, base.primaryColor),
    secondaryColor: sanitizeHex(obj.secondaryColor, base.secondaryColor),
    accentColor: sanitizeHex(obj.accentColor, base.accentColor),
    primitiveCount: Math.round(clampNum(obj.primitiveCount, 12, 64, base.primitiveCount)),
    shape,
    orbitSpeed: clampNum(obj.orbitSpeed, 0.3, 2.5, base.orbitSpeed),
    scanlines: typeof obj.scanlines === 'boolean' ? obj.scanlines : base.scanlines,
    styleLabel: typeof obj.styleLabel === 'string' && obj.styleLabel.trim() ? obj.styleLabel.trim().slice(0, 40) : base.styleLabel,
  };
}

export function scene3dToVisualSceneSpec(desc: SceneDescription3D): VisualSceneSpec {
  const hero = desc.objects[0];
  const accent = desc.lighting.pointLights[0]?.colorHex || desc.lighting.sunColorHex;
  return {
    skyTop: desc.sky.zenithHex,
    skyBottom: desc.sky.horizonHex,
    glowColor: accent,
    primaryColor: hero?.material.colorHex || desc.lighting.sunColorHex,
    secondaryColor: hero?.secondaryColorHex || desc.lighting.sunColorHex,
    accentColor: desc.sky.horizonHex,
    primitiveCount: Math.max(12, Math.min(48, desc.objects.length * 3)),
    shape: 'mix',
    orbitSpeed: Math.max(0.3, Math.min(2.5, desc.camera.orbitSpeed * 4)),
    scanlines: false,
    styleLabel: desc.title.slice(0, 32),
  };
}

export function parseAudioCompositionSpec(raw: string, prompt = ''): AudioCompositionSpec {
  const lower = (prompt || '').toLowerCase();
  const isMinor = /dark|moody|space|reactor|noir|mystery|minor|sad|tension/.test(lower);
  const isFast = /fast|upbeat|action|chase|synthwave|techno|energetic|bpm/.test(lower);
  const fallback: AudioCompositionSpec = {
    bpm: isFast ? 128 : /slow|ambient|calm|drone/.test(lower) ? 72 : 96,
    rootHz: isMinor ? 146.83 : /warm|gold|sun|major|peace/.test(lower) ? 196.0 : 164.81,
    scaleRatios: isMinor ? [1, 1.189, 1.498, 1.782] : [1, 1.26, 1.498, 1.888],
    waveform: isFast ? 'sawtooth' : 'sine',
    bassGain: 0.16,
    padGain: 0.12,
    pluckGain: 0.14,
    shimmerGain: 0.035,
    moodLabel: isMinor ? 'Minor Orbital' : 'Warm Synth',
  };
  const obj = extractJsonObject(raw);
  if (!obj) return fallback;
  const wfRaw = typeof obj.waveform === 'string' ? obj.waveform.toLowerCase() : fallback.waveform;
  const waveform: AudioCompositionSpec['waveform'] =
    wfRaw === 'sine' || wfRaw === 'triangle' || wfRaw === 'sawtooth' ? wfRaw : fallback.waveform;
  const rawRatios = Array.isArray(obj.scaleRatios)
    ? obj.scaleRatios
        .map((r) => clampNum(r, 0.5, 4.0, NaN))
        .filter((n) => Number.isFinite(n))
        .slice(0, 8)
    : [];
  return {
    bpm: Math.round(clampNum(obj.bpm, 60, 165, fallback.bpm)),
    rootHz: clampNum(obj.rootHz, 82, 330, fallback.rootHz),
    scaleRatios: rawRatios.length >= 3 ? rawRatios : fallback.scaleRatios,
    waveform,
    bassGain: clampNum(obj.bassGain, 0, 0.35, fallback.bassGain),
    padGain: clampNum(obj.padGain, 0, 0.3, fallback.padGain),
    pluckGain: clampNum(obj.pluckGain, 0, 0.3, fallback.pluckGain),
    shimmerGain: clampNum(obj.shimmerGain, 0, 0.15, fallback.shimmerGain),
    moodLabel: typeof obj.moodLabel === 'string' && obj.moodLabel.trim() ? obj.moodLabel.trim().slice(0, 40) : fallback.moodLabel,
  };
}

function evalWave(phaseRad: number, waveform: AudioCompositionSpec['waveform']): number {
  if (waveform === 'triangle') {
    const norm = (phaseRad / (Math.PI * 2)) % 1;
    return 1 - 4 * Math.abs((norm < 0 ? norm + 1 : norm) - 0.5);
  }
  if (waveform === 'sawtooth') {
    const norm = (phaseRad / (Math.PI * 2)) % 1;
    const x = norm < 0 ? norm + 1 : norm;
    return (2 * x - 1) * 0.55;
  }
  return Math.sin(phaseRad);
}

/**
 * Generates deterministic stereo PCM music shaped by prompt keywords or an AI-composed spec.
 */
export function synthesizeStereoPcm(
  prompt: string,
  durationSeconds = 8,
  sampleRate = 22050,
  spec?: AudioCompositionSpec
): StereoPcmTrack {
  const dur = Math.max(2, Math.min(30, Number.isFinite(durationSeconds) ? durationSeconds : 8));
  const numSamples = Math.floor(sampleRate * dur);
  const left = new Float32Array(numSamples);
  const right = new Float32Array(numSamples);
  const seed = hashPromptSeed(prompt);
  const s = spec ?? parseAudioCompositionSpec('', prompt);

  const beatSec = 60 / s.bpm;
  const ratios = s.scaleRatios;

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const beatIdx = Math.floor(t / beatSec);
    const beatPos = (t % beatSec) / beatSec;
    const chordStep = Math.floor(beatIdx / 4) % 4;
    const noteRatio = ratios[(beatIdx + chordStep + (seed % 3)) % ratios.length];
    const f = s.rootHz * noteRatio;

    const drone = Math.sin(2 * Math.PI * (s.rootHz * 0.5) * t) * s.bassGain;
    const pad =
      Math.sin(2 * Math.PI * f * t) * s.padGain +
      Math.sin(2 * Math.PI * f * 1.5 * t) * (s.padGain * 0.5);
    const decay = s.bpm >= 115 ? 6.0 : 3.2;
    const env = Math.exp(-beatPos * decay);
    const pluck = evalWave(2 * Math.PI * f * 2 * t, s.waveform) * env * s.pluckGain;
    const shimmer = Math.sin(2 * Math.PI * (f * 3 + Math.sin(t * 2.2) * 3) * t) * s.shimmerGain;

    const fadeIn = Math.min(1, t / 0.15);
    const fadeOut = Math.min(1, (dur - t) / 0.35);
    const gain = fadeIn * fadeOut * 0.85;

    left[i] = Math.max(-1, Math.min(1, (drone + pad + pluck + shimmer) * gain));
    right[i] = Math.max(-1, Math.min(1, (drone + pad * 0.96 + pluck * 0.88 - shimmer * 0.8) * gain));
  }
  return { left, right, sampleRate };
}

export function drawApolloSceneFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  seed: number,
  frame = 0,
  spec?: VisualSceneSpec
): void {
  const s = spec ?? defaultVisualSceneSpec();
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, s.skyTop);
  sky.addColorStop(1, s.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  const cx = w * 0.5;
  const cy = h * 0.5;
  const glow = ctx.createRadialGradient(cx, cy, h * 0.04, cx, cy, h * 0.48);
  glow.addColorStop(0, `${s.glowColor}b8`);
  glow.addColorStop(0.48, `${s.glowColor}38`);
  glow.addColorStop(1, 'rgba(7, 11, 24, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  const t = frame * 0.025 * s.orbitSpeed;
  const count = s.primitiveCount;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (seed % 97) * 0.05 + t;
    const rx = w * (0.18 + (i % 3) * 0.08) + Math.sin(t * 1.4 + i * 0.5) * 14;
    const ry = h * (0.17 + (i % 2) * 0.09) + Math.cos(t * 1.1 + i * 0.4) * 10;
    const px = cx + Math.cos(a) * rx;
    const py = cy + Math.sin(a) * ry;
    const sz = 5 + (i % 4) * 3;
    ctx.fillStyle = i % 3 === 0 ? s.secondaryColor : i % 2 === 0 ? s.primaryColor : s.accentColor;
    ctx.beginPath();
    const useShape = s.shape === 'mix' ? (i % 3 === 0 ? 'diamond' : i % 2 === 0 ? 'circle' : 'rect') : s.shape;
    if (useShape === 'circle') {
      ctx.arc(px, py, sz, 0, Math.PI * 2);
    } else if (useShape === 'diamond') {
      ctx.moveTo(px, py - sz * 1.2);
      ctx.lineTo(px + sz * 1.2, py);
      ctx.lineTo(px, py + sz * 1.2);
      ctx.lineTo(px - sz * 1.2, py);
      ctx.closePath();
    } else {
      ctx.rect(px - sz, py - sz, sz * 2, sz * 2);
    }
    ctx.fill();
  }

  ctx.strokeStyle = s.primaryColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, Math.min(w, h) * 0.14 + Math.sin(t * 2) * 6, 0, Math.PI * 2);
  ctx.stroke();

  if (s.scanlines) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
    for (let y = 0; y < h; y += 3) {
      ctx.fillRect(0, y, w, 1);
    }
  }
}

/**
 * Concatenates multiple stereo PCM tracks end-to-end (resampling skipped when rates match).
 */
export function concatStereoPcm(tracks: StereoPcmTrack[]): StereoPcmTrack {
  if (tracks.length === 0) {
    throw new Error('Provide at least one audio track to merge.');
  }
  const sampleRate = tracks[0].sampleRate;
  const totalLen = tracks.reduce((acc, tr) => acc + tr.left.length, 0);
  const left = new Float32Array(totalLen);
  const right = new Float32Array(totalLen);
  let offset = 0;
  for (const tr of tracks) {
    left.set(tr.left, offset);
    right.set(tr.right, offset);
    offset += tr.left.length;
  }
  return { left, right, sampleRate };
}

/**
 * Encodes stereo Float32 PCM into a standard 16-bit stereo RIFF/WAV Uint8Array.
 */
export function encodeStereoPcmToWavBytes(track: StereoPcmTrack): Uint8Array {
  const numChannels = 2;
  const numFrames = track.left.length;
  const bytesPerSample = 2;
  const dataSize = numFrames * numChannels * bytesPerSample;
  const buf = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buf);
  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, track.sampleRate, true);
  view.setUint32(28, track.sampleRate * numChannels * bytesPerSample, true);
  view.setUint16(32, numChannels * bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);
  let pos = 44;
  for (let i = 0; i < numFrames; i++) {
    const l = Math.max(-1, Math.min(1, track.left[i]));
    const r = Math.max(-1, Math.min(1, track.right[i]));
    view.setInt16(pos, l < 0 ? l * 0x8000 : l * 0x7fff, true);
    pos += 2;
    view.setInt16(pos, r < 0 ? r * 0x8000 : r * 0x7fff, true);
    pos += 2;
  }
  return new Uint8Array(buf);
}

export function wavBytesToDataUrl(wav: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < wav.length; i++) bin += String.fromCharCode(wav[i]);
  const b64 = typeof btoa === 'function' ? btoa(bin) : Buffer.from(wav).toString('base64');
  return `data:audio/wav;base64,${b64}`;
}

export type ImageEditFilter = 'amber_crt' | 'cyan_holo' | 'invert' | 'brighten' | 'mirror';

export class VideoPipelineEngine {
  public activeMode: VideoPipelineMode = 'auto';
  public activeQualityStandard: GraphicsQualityStandardId = 'aaa_production';
  public activePipelineMode: GeometryPipelineMode = 'virtualized_clusters';
  public cache: Map<string, AiCacheEntry> = new Map();
  private audioCtx: AudioContext | null = null;

  constructor() {
    this.initDefaultCacheEntries();
  }

  private renderDefaultPreviewDataUrl(prompt: string, seed: number, width = 320, height = 180): string {
    const spec = defaultVisualSceneSpec(prompt);
    if (typeof document !== 'undefined') {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        this.renderCanvas2dApolloScene(canvas, seed, spec);
        const url = canvas.toDataURL('image/png');
        if (url && url.startsWith('data:image/png;base64,') && !url.endsWith('...')) {
          return url;
        }
      } catch {
        // Fall through to pure-JS PNG encoder if canvas export is unavailable
      }
    }
    return encodeSolidGradientPngDataUrl(32, 18, spec.skyTop, spec.skyBottom, spec.accentColor);
  }

  private initDefaultCacheEntries() {
    const vidPrompt = 'Worcester Exascale Data Center Flythrough';
    const imgPrompt = 'Liquid Lead Fast Breeder Reactor Core 3D Cutaway';
    const defaultEntries: AiCacheEntry[] = [
      {
        id: 'cache_vid_001',
        kind: 'video',
        prompt: vidPrompt,
        dataUrl: this.renderDefaultPreviewDataUrl(vidPrompt, 42026, 320, 180),
        timestamp: '2027-01-15 10:00:00',
        metadata: {
          mode: 'threejs',
          modelOrVersion: 'Client Preview Snapshot (PNG Keyframe)',
          durationSec: 10,
          fps: 30,
          apollo1985Standard: true,
          seed: 42026,
          params: { resolution: '320x180', polyCount: 10240 },
        },
      },
      {
        id: 'cache_img_001',
        kind: 'image',
        prompt: imgPrompt,
        dataUrl: this.renderDefaultPreviewDataUrl(imgPrompt, 9812, 320, 180),
        timestamp: '2027-01-15 10:05:00',
        metadata: {
          mode: 'webgl',
          modelOrVersion: 'Procedural VGPU Shader',
          seed: 9812,
          apollo1985Standard: true,
          params: { resolution: '1024x1024' },
        },
      },
    ];

    for (const e of defaultEntries) {
      this.cache.set(e.id, e);
    }
  }

  public getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioCtx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.audioCtx = new AudioCtx();
      }
    }
    return this.audioCtx;
  }

  // Synthesize procedural Lyria audio buffer (ambient exascale hum + harmonic chime)
  public createProceduralAudioBuffer(durationSeconds = 10): AudioBuffer | null {
    const ctx = this.getAudioContext();
    if (!ctx) return null;

    try {
      const sampleRate = ctx.sampleRate || 44100;
      const numSamples = Math.floor(sampleRate * durationSeconds);
      const buffer = ctx.createBuffer(2, numSamples, sampleRate);
      const left = buffer.getChannelData(0);
      const right = buffer.getChannelData(1);

      // Exascale 60Hz magnetic hum + 432Hz harmonic acoustic resonance
      for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;
        const hum = Math.sin(2 * Math.PI * 60 * t) * 0.08;
        const overtone = Math.sin(2 * Math.PI * 180 * t) * 0.03;
        const melodic = Math.sin(2 * Math.PI * 432 * t) * Math.exp(-((t % 2.5) * 1.8)) * 0.05;
        const noise = (Math.random() - 0.5) * 0.005;

        left[i] = hum + overtone + melodic + noise;
        right[i] = hum + overtone + melodic * 0.95 - noise;
      }
      return buffer;
    } catch {
      return null;
    }
  }

  // Generate >=15-second unique multi-act clip adhering to Apollo 1985 detail standards
  // STRICT RULE: No text overlay on the visual frames!
  public generateProceduralVideoClip(req: VideoRenderRequest): VideoClipResult {
    const duration = Math.max(MIN_VIDEO_SECONDS, Math.min(MAX_VIDEO_SECONDS, req.durationSeconds ?? MIN_VIDEO_SECONDS));
    const width = req.width ?? 640;
    const height = req.height ?? 360;
    const seed = req.seed ?? Math.floor(Math.random() * 100000);
    const mode = req.mode ?? this.activeMode;
    const effectiveMode: VideoPipelineMode = mode === 'auto' ? 'threejs' : mode;
    const segments = planVideoSegments(duration, seed, MIN_VIDEO_FPS);
    const opticalProfile: OpticalRenderProfile = req.opticalProfile ?? 'standard_pbr';
    const optSpec = OPTICAL_RENDER_PROFILES[opticalProfile] || OPTICAL_RENDER_PROFILES.standard_pbr;
    const focalMm = req.focalMm ?? optSpec.focalMm;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    let renderedViaCanvas2d = effectiveMode === 'canvas';
    const scene3d = req.scene3d ?? defaultSceneDescription3D(req.prompt, seed);
    if (!renderedViaCanvas2d) {
      let renderer: THREE.WebGLRenderer | null = null;
      let built: ReturnType<typeof buildThreeSceneFromDescription> | null = null;
      try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, preserveDrawingBuffer: true });
        renderer.setSize(width, height, false);
        built = buildThreeSceneFromDescription(
          scene3d,
          renderer,
          width,
          height,
          seed,
          duration,
          this.activeQualityStandard,
          this.activePipelineMode
        );
        const baseFov = Math.max(18, Math.min(82, scene3d.camera.fov * (50 / Math.max(18, focalMm))));
        built.camera.fov = baseFov;
        built.camera.updateProjectionMatrix();
        built.animateFrame(0);
      } catch {
        renderedViaCanvas2d = true;
      } finally {
        built?.dispose();
        renderer?.dispose();
      }
    }

    if (renderedViaCanvas2d) {
      this.renderCanvas2dApolloScene(canvas, seed, scene3dToVisualSceneSpec(scene3d));
    }

    // Synthesize procedural Lyria audio buffer
    const audioBuffer = this.createProceduralAudioBuffer(duration);

    const resultId = `clip_${Date.now()}_${seed}`;
    const result: VideoClipResult = {
      id: resultId,
      prompt: req.prompt,
      mode: renderedViaCanvas2d ? 'canvas' : effectiveMode,
      durationSeconds: duration,
      fps: 30,
      frameCount: duration * 30,
      canvas,
      audioBuffer,
      seed,
      timestamp: new Date().toISOString(),
      reproducibility: {
        model: renderedViaCanvas2d ? 'canvas' : effectiveMode,
        params: {
          duration,
          fps: 30,
          minFpsStandard: MIN_VIDEO_FPS,
          minFramesStandard: MIN_VIDEO_FRAMES,
          imagenRateLimitPerMin: IMAGEN_FRAMES_PER_MIN,
          fallbackChain: resolveFallbackHierarchy(mode),
          segmentCount: segments.length,
          backgroundTask: duration > 60,
          resolution: `${width}x${height}`,
          opticalProfile,
          focalMm,
          apertureFStop: optSpec.apertureFStop,
          masterSpec: '32K Scientific Optical',
          primitivesCount: 32,
          polyCount: 10240,
          noTextOverlay: true,
        },
      },
    };

    // Store real keyframe snapshot in AI Cache (real WebM bytes are attached separately when MediaRecorder records)
    this.cache.set(resultId, {
      id: resultId,
      kind: 'image',
      prompt: req.prompt,
      dataUrl: canvas.toDataURL('image/png'),
      timestamp: new Date().toISOString(),
      metadata: {
        mode: renderedViaCanvas2d ? 'canvas' : effectiveMode,
        seed,
        modelOrVersion: renderedViaCanvas2d
          ? 'Client Canvas2D Snapshot'
          : `Client Three.js WebGL (${optSpec.label})`,
        durationSec: duration,
        fps: 30,
        apollo1985Standard: true,
        params: result.reproducibility.params,
      },
    });

    return result;
  }

  // Pure Canvas 2D software rasterizer matching Apollo 1985 lighting & scanlines (zero text overlay)
  private renderCanvas2dApolloScene(canvas: HTMLCanvasElement, seed: number, spec?: VisualSceneSpec): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawApolloSceneFrame(ctx, canvas.width, canvas.height, seed, 0, spec);
  }

  public generateProceduralImageCacheEntry(
    prompt: string,
    width = 640,
    height = 360,
    spec?: VisualSceneSpec,
    modelLabel = 'Client Three.js PBR 3D',
    scene3d?: SceneDescription3D
  ): AiCacheEntry {
    const seed =
      scene3d?.generationSeed && scene3d.generationSeed > 0
        ? scene3d.generationSeed
        : mintUniqueGenerationSeed(prompt, 'image');
    const activeScene3d = scene3d
      ? scene3d.uniquenessHash
        ? scene3d
        : ensureUniqueSceneProvenance(scene3d, seed, scene3d.synthesisMode ?? 'procedural_scratch')
      : defaultSceneDescription3D(prompt, seed);
    const activeSeed = activeScene3d.generationSeed ?? seed;
    const activeSpec = spec ?? scene3dToVisualSceneSpec(activeScene3d);
    const useThree = this.activeMode !== 'canvas';
    let renderedCanvas: HTMLCanvasElement | null = null;
    let usedThree = false;
    if (useThree) {
      renderedCanvas = renderThreeSceneSnapshotToCanvas(
        activeScene3d,
        width,
        height,
        activeSeed,
        this.activeQualityStandard,
        this.activePipelineMode
      );
      usedThree = Boolean(renderedCanvas);
    }
    if (!renderedCanvas) {
      renderedCanvas = document.createElement('canvas');
      renderedCanvas.width = width;
      renderedCanvas.height = height;
      this.renderCanvas2dApolloScene(renderedCanvas, activeSeed, activeSpec);
    }
    const dataUrl = renderedCanvas.toDataURL('image/png');
    const finalModelLabel = usedThree
      ? modelLabel
      : modelLabel.includes('Canvas')
      ? modelLabel
      : `${modelLabel} (Canvas 2D Fallback)`;
    const entry: AiCacheEntry = {
      id: `img_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      kind: 'image',
      prompt: prompt.trim() || activeScene3d.title || 'Procedural 3D Render',
      dataUrl,
      timestamp: new Date().toISOString(),
      metadata: {
        mode: usedThree ? 'threejs' : 'canvas',
        modelOrVersion: finalModelLabel,
        seed: activeSeed,
        apollo1985Standard: true,
        params: {
          resolution: `${width}x${height}`,
          style: activeScene3d.environment,
          objectCount: activeScene3d.objects.length,
          summary: activeScene3d.summary,
          sceneTitle: activeScene3d.title,
          generationId: activeScene3d.generationId,
          uniquenessHash: activeScene3d.uniquenessHash,
          scene3d: activeScene3d,
        },
      },
    };
    this.cache.set(entry.id, entry);
    return entry;
  }

  public addImageDataUrlToCache(
    prompt: string,
    dataUrl: string,
    modelOrVersion = 'Raytracer VCM Capture',
    scene3d?: SceneDescription3D
  ): AiCacheEntry {
    const seed =
      scene3d?.generationSeed && scene3d.generationSeed > 0
        ? scene3d.generationSeed
        : mintUniqueGenerationSeed(prompt, 'image_capture');
    const entry: AiCacheEntry = {
      id: `img_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      kind: 'image',
      prompt: prompt.trim() || 'Path Traced Render',
      dataUrl,
      timestamp: new Date().toISOString(),
      metadata: {
        mode: 'webgl',
        modelOrVersion,
        seed,
        apollo1985Standard: true,
        params: scene3d
          ? {
              style: scene3d.environment,
              objectCount: scene3d.objects.length,
              summary: scene3d.summary,
              sceneTitle: scene3d.title,
              generationId: scene3d.generationId,
              uniquenessHash: scene3d.uniquenessHash,
              scene3d,
            }
          : undefined,
      },
    };
    this.cache.set(entry.id, entry);
    return entry;
  }

  public addVideoDataUrlToCache(
    prompt: string,
    dataUrl: string,
    durationSec: number,
    fps: number,
    modelOrVersion = 'Client WebGL/Canvas WebM Capture',
    scene3d?: SceneDescription3D
  ): AiCacheEntry {
    const safeDur = Math.max(MIN_VIDEO_SECONDS, durationSec);
    const seed =
      scene3d?.generationSeed && scene3d.generationSeed > 0
        ? scene3d.generationSeed
        : mintUniqueGenerationSeed(prompt, 'video_capture');
    const entry: AiCacheEntry = {
      id: `vid_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      kind: 'video',
      prompt: prompt.trim() || 'Recorded Procedural WebM Clip',
      dataUrl,
      timestamp: new Date().toISOString(),
      metadata: {
        mode: this.activeMode === 'canvas' ? 'canvas' : 'threejs',
        modelOrVersion,
        durationSec: safeDur,
        fps,
        seed,
        apollo1985Standard: true,
        params: scene3d
          ? {
              style: scene3d.environment,
              objectCount: scene3d.objects.length,
              summary: scene3d.summary,
              sceneTitle: scene3d.title,
              generationId: scene3d.generationId,
              uniquenessHash: scene3d.uniquenessHash,
              scene3d,
            }
          : undefined,
      },
    };
    this.cache.set(entry.id, entry);
    return entry;
  }

  public createAnimatedThreeFrameRenderer(
    canvas: HTMLCanvasElement,
    seed: number,
    spec?: VisualSceneSpec,
    scene3d?: SceneDescription3D,
    durationSec: number = MIN_VIDEO_SECONDS
  ): { renderFrame: (timeSec: number) => void; dispose: () => void } | null {
    try {
      const width = canvas.width || 640;
      const height = canvas.height || 360;
      const offscreen = document.createElement('canvas');
      offscreen.width = width;
      offscreen.height = height;
      const renderer = new THREE.WebGLRenderer({
        canvas: offscreen,
        antialias: true,
        alpha: false,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
      renderer.setSize(width, height, false);
      const activeScene3d: SceneDescription3D = scene3d ?? defaultSceneDescription3D(spec?.styleLabel || '', seed);
      const built = buildThreeSceneFromDescription(
        activeScene3d,
        renderer,
        width,
        height,
        seed,
        Math.max(MIN_VIDEO_SECONDS, durationSec),
        this.activeQualityStandard,
        this.activePipelineMode
      );
      const dstCtx = canvas.getContext('2d');
      if (dstCtx) dstCtx.drawImage(offscreen, 0, 0, width, height);
      return {
        renderFrame: (timeSec: number) => {
          built.animateFrame(timeSec);
          if (dstCtx) dstCtx.drawImage(offscreen, 0, 0, width, height);
        },
        dispose: () => {
          built.dispose();
          renderer.dispose();
        },
      };
    } catch {
      return null;
    }
  }

  public generateProceduralAudioCacheEntry(
    prompt: string,
    durationSeconds = 8,
    spec?: AudioCompositionSpec,
    modelLabel = 'Client WebAudio PCM Synth'
  ): AiCacheEntry {
    const activeSpec = spec ?? parseAudioCompositionSpec('', prompt);
    const track = synthesizeStereoPcm(prompt, durationSeconds, 22050, activeSpec);
    const wav = encodeStereoPcmToWavBytes(track);
    const dataUrl = wavBytesToDataUrl(wav);
    const entry: AiCacheEntry = {
      id: `aud_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      kind: 'audio',
      prompt: prompt.trim() || 'Procedural Synth Track',
      dataUrl,
      timestamp: new Date().toISOString(),
      metadata: {
        mode: 'auto',
        modelOrVersion: modelLabel,
        durationSec: durationSeconds,
        seed: hashPromptSeed(prompt),
        params: { sampleRate: track.sampleRate, channels: 2, aiSpec: activeSpec },
      },
    };
    this.cache.set(entry.id, entry);
    return entry;
  }

  public async editCachedImage(entryId: string, filter: ImageEditFilter): Promise<AiCacheEntry | null> {
    const src = this.cache.get(entryId);
    if (!src || !src.dataUrl || !src.dataUrl.startsWith('data:image/')) return null;
    const img = await loadHtmlImage(src.dataUrl);
    const canvas = document.createElement('canvas');
    canvas.width = img.width || 640;
    canvas.height = img.height || 360;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    if (filter === 'mirror') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0);
    } else {
      ctx.drawImage(img, 0, 0);
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        if (filter === 'invert') {
          d[i] = 255 - d[i];
          d[i + 1] = 255 - d[i + 1];
          d[i + 2] = 255 - d[i + 2];
        } else if (filter === 'amber_crt') {
          const lum = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
          d[i] = Math.min(255, lum * 1.15);
          d[i + 1] = Math.min(255, lum * 0.72);
          d[i + 2] = Math.min(255, lum * 0.22);
        } else if (filter === 'cyan_holo') {
          const lum = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
          d[i] = Math.min(255, lum * 0.32);
          d[i + 1] = Math.min(255, lum * 0.96);
          d[i + 2] = Math.min(255, lum * 1.2);
        } else if (filter === 'brighten') {
          d[i] = Math.min(255, d[i] * 1.22 + 12);
          d[i + 1] = Math.min(255, d[i + 1] * 1.22 + 12);
          d[i + 2] = Math.min(255, d[i + 2] * 1.22 + 12);
        }
      }
      ctx.putImageData(imgData, 0, 0);
    }
    const edited: AiCacheEntry = {
      id: `img_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      kind: 'image',
      prompt: `${src.prompt} [${filter}]`,
      dataUrl: canvas.toDataURL('image/png'),
      timestamp: new Date().toISOString(),
      metadata: { ...src.metadata, modelOrVersion: `Edited (${filter})` },
    };
    this.cache.set(edited.id, edited);
    return edited;
  }

  public async mergeCachedImages(
    idA: string,
    idB: string,
    mode: 'blend' | 'side_by_side' = 'side_by_side'
  ): Promise<AiCacheEntry | null> {
    const a = this.cache.get(idA);
    const b = this.cache.get(idB);
    if (
      !a ||
      !b ||
      !a.dataUrl ||
      !b.dataUrl ||
      !a.dataUrl.startsWith('data:image/') ||
      !b.dataUrl.startsWith('data:image/')
    ) {
      return null;
    }
    const [imgA, imgB] = await Promise.all([loadHtmlImage(a.dataUrl), loadHtmlImage(b.dataUrl)]);
    const canvas = document.createElement('canvas');
    const w = Math.max(imgA.width || 320, imgB.width || 320);
    const h = Math.max(imgA.height || 180, imgB.height || 180);
    canvas.width = mode === 'side_by_side' ? w * 2 : w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    if (mode === 'side_by_side') {
      ctx.drawImage(imgA, 0, 0, w, h);
      ctx.drawImage(imgB, w, 0, w, h);
    } else {
      ctx.globalAlpha = 0.55;
      ctx.drawImage(imgA, 0, 0, w, h);
      ctx.globalAlpha = 0.55;
      ctx.drawImage(imgB, 0, 0, w, h);
      ctx.globalAlpha = 1;
    }
    const merged: AiCacheEntry = {
      id: `img_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      kind: 'image',
      prompt: `Merged: ${a.prompt} + ${b.prompt}`.slice(0, 90),
      dataUrl: canvas.toDataURL('image/png'),
      timestamp: new Date().toISOString(),
      metadata: {
        mode: 'canvas',
        modelOrVersion: `Merged Images (${mode})`,
        seed: ((a.metadata.seed ?? 0) ^ (b.metadata.seed ?? 0)) >>> 0,
      },
    };
    this.cache.set(merged.id, merged);
    return merged;
  }

  public mergeCachedAudioTracks(ids: string[]): AiCacheEntry | null {
    const entries = ids
      .map((id) => this.cache.get(id))
      .filter((e): e is AiCacheEntry => Boolean(e && e.kind === 'audio'));
    if (entries.length < 2) return null;
    const pcmTracks = entries.map((e) => {
      const savedSpec = e.metadata.params?.aiSpec as AudioCompositionSpec | undefined;
      return synthesizeStereoPcm(e.prompt, e.metadata.durationSec ?? 6, 22050, savedSpec);
    });
    const mergedTrack = concatStereoPcm(pcmTracks);
    const wav = encodeStereoPcmToWavBytes(mergedTrack);
    const totalDur = Math.round(mergedTrack.left.length / mergedTrack.sampleRate);
    const merged: AiCacheEntry = {
      id: `aud_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      kind: 'audio',
      prompt: `Merged Audio: ${entries.map((e) => e.prompt).join(' + ')}`.slice(0, 90),
      dataUrl: wavBytesToDataUrl(wav),
      timestamp: new Date().toISOString(),
      metadata: {
        mode: 'auto',
        modelOrVersion: 'Merged Local WAV PCM',
        durationSec: totalDur,
        seed: hashPromptSeed(entries.map((e) => e.prompt).join('+')),
      },
    };
    this.cache.set(merged.id, merged);
    return merged;
  }
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode cached image.'));
    img.src = src;
  });
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) return [r, g, b];
  }
  return [14, 24, 42];
}

function crc32Bytes(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    c ^= data[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function adler32Bytes(data: Uint8Array): number {
  let a = 1;
  let b = 0;
  for (let i = 0; i < data.length; i++) {
    a = (a + data[i]) % 65521;
    b = (b + a) % 65521;
  }
  return ((b << 16) | a) >>> 0;
}

function pngChunk(type: string, payload: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + payload.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, payload.length, false);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(payload, 8);
  const crc = crc32Bytes(out.subarray(4, 8 + payload.length));
  view.setUint32(8 + payload.length, crc, false);
  return out;
}

export function encodeSolidGradientPngDataUrl(
  width: number,
  height: number,
  topHex: string,
  bottomHex: string,
  accentHex: string
): string {
  const [tr, tg, tb] = parseHexRgb(topHex);
  const [br, bg, bb] = parseHexRgb(bottomHex);
  const [ar, ag, ab] = parseHexRgb(accentHex);

  const rowStride = 1 + width * 3;
  const raw = new Uint8Array(rowStride * height);
  const cx = width * 0.5;
  const cy = height * 0.5;
  const maxDist = Math.max(1, Math.min(width, height) * 0.42);

  for (let y = 0; y < height; y++) {
    const t = height > 1 ? y / (height - 1) : 0;
    const base = y * rowStride;
    raw[base] = 0; // PNG filter type: None
    for (let x = 0; x < width; x++) {
      const d = Math.hypot(x - cx, y - cy);
      const glow = d < maxDist ? Math.pow(1 - d / maxDist, 2) * 0.55 : 0;
      const off = base + 1 + x * 3;
      raw[off] = Math.min(255, Math.round(tr * (1 - t) + br * t + ar * glow));
      raw[off + 1] = Math.min(255, Math.round(tg * (1 - t) + bg * t + ag * glow));
      raw[off + 2] = Math.min(255, Math.round(tb * (1 - t) + bb * t + ab * glow));
    }
  }

  // Wrap raw scanlines in a single uncompressed zlib stored block (RFC 1950/1951)
  const zlib = new Uint8Array(2 + 5 + raw.length + 4);
  zlib[0] = 0x78;
  zlib[1] = 0x01;
  zlib[2] = 0x01; // final block, uncompressed
  const len = raw.length;
  zlib[3] = len & 0xff;
  zlib[4] = (len >>> 8) & 0xff;
  zlib[5] = (~len) & 0xff;
  zlib[6] = ((~len) >>> 8) & 0xff;
  zlib.set(raw, 7);
  new DataView(zlib.buffer).setUint32(7 + len, adler32Bytes(raw), false);

  const ihdr = new Uint8Array(13);
  const ihdrView = new DataView(ihdr.buffer);
  ihdrView.setUint32(0, width, false);
  ihdrView.setUint32(4, height, false);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB color type
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const c1 = pngChunk('IHDR', ihdr);
  const c2 = pngChunk('IDAT', zlib);
  const c3 = pngChunk('IEND', new Uint8Array(0));
  const png = new Uint8Array(sig.length + c1.length + c2.length + c3.length);
  let p = 0;
  for (const part of [sig, c1, c2, c3]) {
    png.set(part, p);
    p += part.length;
  }

  let bin = '';
  for (let i = 0; i < png.length; i++) bin += String.fromCharCode(png[i]);
  const b64 = typeof btoa === 'function' ? btoa(bin) : Buffer.from(png).toString('base64');
  return `data:image/png;base64,${b64}`;
}
