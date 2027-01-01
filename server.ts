import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fork, type ChildProcess } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import {
  VOICE_CASTING_BY_STYLE_TAG,
  buildTtsCacheKey,
  getCharacterVoiceCasting,
  isVoiceValidForBiologicalSex,
  type VoiceDspPreset,
} from './src/voiceCasting.ts';
import {
  AI_FORMAT_SPECS,
  analyzeSceneComplexity,
  isValidAiFormat,
  stripMarkdownCodeFence,
  type AiArtifactFormat,
} from './src/aiContentEngine.ts';

const GEMINI_CONTENT_MODEL = 'gemini-3.5-flash-lite';
const MAX_AI_PROMPT_LEN = 64_000;
const MAX_AI_SCENE_PROMPT_LEN = 96_000;
const MAX_AI_CONTENT_LEN = 2_000_000;
const MAX_AI_REQ_PER_MIN = 20;
const GEMINI_TIMEOUT_MS = 120_000;
const aiRateBuckets = new Map<string, number[]>();

let cachedGeminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  if (!cachedGeminiClient) {
    cachedGeminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedGeminiClient;
}

function checkAiRateLimit(clientKey: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const cutoff = now - 60_000;
  const list = (aiRateBuckets.get(clientKey) ?? []).filter((t) => t > cutoff);
  if (list.length >= MAX_AI_REQ_PER_MIN) {
    const retryAfterSec = Math.max(1, Math.ceil((list[0] + 60_000 - now) / 1000));
    aiRateBuckets.set(clientKey, list);
    return { allowed: false, retryAfterSec };
  }
  list.push(now);
  aiRateBuckets.set(clientKey, list);
  return { allowed: true, retryAfterSec: 0 };
}

function buildSystemInstruction(format: AiArtifactFormat, task: 'create' | 'edit' | 'merge'): string {
  const spec = AI_FORMAT_SPECS[format];
  const base = `You are a precision code and content generator inside Blender XR Studio. Task: ${task} a complete, ready-to-use ${spec.label} (.${spec.extension}) artifact.`;
  if (format === 'json') {
    return `${base} Return ONLY valid JSON matching the unified SceneDescription3D schema {"title","summary","environment","objects":[{"name","type","pos":[x,y,z],"rot":[dx,dy,dz],"scale":[sx,sy,sz],"material":{"colorHex":"#RRGGBB","metalness":0.2,"roughness":0.5,"texture":"none"},"grounded":true,"physics":{"bodyType":"dynamic"|"fixed","mass":1,"friction":0.55,"restitution":0.25}}]} (or the exact schema requested by the user). Support simple 1-object scenes cleanly with zero filler and ultra-complex scenes up to 160 objects using compact JSON. Do NOT wrap output in markdown fences.`;
  }
  if (format === 'svg') {
    return `${base} Return ONLY a complete, self-contained <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">...</svg> document with rich vector shapes and gradients. No <script> tags. No markdown fences.`;
  }
  if (format === 'html') {
    return `${base} Return ONLY a single self-contained HTML5 document with inline <style> and <script>. No external network dependencies. No markdown fences.`;
  }
  if (format === 'markdown') {
    return `${base} Return clear, well-structured Markdown.`;
  }
  return `${base} Return ONLY the raw executable ${spec.label} source code with zero conversational preamble and zero markdown code fences.`;
}

interface GeminiInteractionOptions {
  thinkingLevel?: 'minimal' | 'low' | 'medium' | 'high';
  seed?: number;
  maxOutputTokens?: number;
  responseFormat?: Record<string, unknown>;
  timeoutMs?: number;
}

async function runGeminiInteraction(
  input: string,
  systemInstruction: string,
  options?: GeminiInteractionOptions
): Promise<{ text: string; model: string }> {
  const ai = getGeminiClient();
  if (!ai) {
    const err = new Error(
      'GEMINI_API_KEY is not configured on the server. Add or select an API key in Settings > Secrets.'
    ) as Error & { status?: number };
    err.status = 503;
    throw err;
  }

  const effectiveTimeoutMs = options?.timeoutMs ?? GEMINI_TIMEOUT_MS;
  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const generationConfig: Record<string, unknown> = {};
      if (options?.thinkingLevel) generationConfig.thinking_level = options.thinkingLevel;
      if (typeof options?.maxOutputTokens === 'number' && Number.isFinite(options.maxOutputTokens) && options.maxOutputTokens > 0) {
        generationConfig.max_output_tokens = Math.floor(options.maxOutputTokens);
      }
      if (typeof options?.seed === 'number' && Number.isFinite(options.seed) && options.seed > 0) {
        generationConfig.seed = Math.floor(options.seed) % 2147483000;
      }
      const reqPayload: Record<string, unknown> = {
        model: GEMINI_CONTENT_MODEL,
        input,
        system_instruction: systemInstruction,
        store: false,
      };
      if (Object.keys(generationConfig).length > 0) {
        reqPayload.generation_config = generationConfig;
      }
      if (options?.responseFormat) {
        reqPayload.response_format = options.responseFormat;
      }

      const interaction = await Promise.race([
        ai.interactions.create(reqPayload as unknown as Parameters<typeof ai.interactions.create>[0]),
        new Promise<never>((_, reject) =>
          setTimeout(
            () => reject(new Error(`Gemini request timed out after ${Math.round(effectiveTimeoutMs / 1000)}s.`)),
            effectiveTimeoutMs
          )
        ),
      ]);
      const text = interaction.output_text ?? '';
      if (!text.trim()) {
        throw new Error('Model returned an empty response. Try refining your prompt.');
      }
      return { text, model: GEMINI_CONTENT_MODEL };
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const transient = /429|503|UNAVAILABLE|RESOURCE_EXHAUSTED|timeout/i.test(msg);
      if (attempt === 0 && transient) {
        await new Promise((r) => setTimeout(r, 800));
        continue;
      }
      break;
    }
  }
  throw lastErr;
}

function sendGeminiError(res: express.Response, err: unknown): void {
  const rawStatus =
    (err as { status?: number; statusCode?: number })?.status ??
    (err as { statusCode?: number })?.statusCode;
  const message = err instanceof Error ? err.message : 'AI generation request failed.';
  const status = typeof rawStatus === 'number' && rawStatus >= 400 && rawStatus < 600
    ? rawStatus
    : /API_KEY_INVALID|INVALID_ARGUMENT/i.test(message)
      ? 400
      : /PERMISSION_DENIED/i.test(message)
        ? 403
        : /RESOURCE_EXHAUSTED|429/i.test(message)
          ? 429
          : 500;
  console.error('[api/ai]', status, message.slice(0, 260));
  res.status(status).json({ error: message.slice(0, 400) });
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Persistent 100% local offline audio disk cache (no external services, survives restarts).
const DISK_CACHE_DIR = path.resolve(__dirname, 'models', 'tts-cache');
const MAX_DISK_CACHE_BYTES = 80 * 1024 * 1024; // 80 MB LRU cap
const MAX_RAM_CACHE_ENTRIES = 240;
const MAX_TEXT_LEN = 800;
const LOCAL_ENGINE_ID = 'kokoro-82m-local-q8';

const WORKER_COUNT = Math.max(1, Math.min(2, Number(process.env.TTS_WORKER_COUNT || 2)));
const WORKER_THREADS = Math.max(1, Math.min(4, Number(process.env.TTS_WORKER_THREADS || 3)));

// Sliding-window rate limits protecting local neural synthesis CPU & honoring fair pacing.
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 60;
const RATE_LIMIT_MAX_SYNTHESES = 24;
const MAX_SYNTHESIS_QUEUE_DEPTH = 10;

interface CachedAudioMeta {
  mimeType: string;
  voice: string;
  displayVoice: string;
  biologicalSex: 'female' | 'male';
  model: string;
  personaLabel: string;
  sizeBytes: number;
  mtimeMs: number;
}

interface CachedAudio extends CachedAudioMeta {
  buffer: Buffer;
}

interface RateLimitBucket {
  requestTimestamps: number[];
  synthesisTimestamps: number[];
}

const rateLimitBuckets = new Map<string, RateLimitBucket>();
let pendingSynthJobs = 0;

function pruneAndCheckRateLimit(
  clientKey: string,
  nowMs: number,
  requiresSynthesis: boolean
): {
  allowed: boolean;
  retryAfterSec: number;
  remaining: number;
  limit: number;
  resetSec: number;
  reason?: string;
} {
  let bucket = rateLimitBuckets.get(clientKey);
  if (!bucket) {
    bucket = { requestTimestamps: [], synthesisTimestamps: [] };
    rateLimitBuckets.set(clientKey, bucket);
  }
  const cutoff = nowMs - RATE_LIMIT_WINDOW_MS;
  bucket.requestTimestamps = bucket.requestTimestamps.filter((t) => t > cutoff);
  bucket.synthesisTimestamps = bucket.synthesisTimestamps.filter((t) => t > cutoff);

  const reqRemaining = Math.max(0, RATE_LIMIT_MAX_REQUESTS - bucket.requestTimestamps.length);
  const synthRemaining = Math.max(0, RATE_LIMIT_MAX_SYNTHESES - bucket.synthesisTimestamps.length);
  const oldestReq = bucket.requestTimestamps[0] ?? nowMs;
  const resetSec = Math.max(1, Math.ceil((oldestReq + RATE_LIMIT_WINDOW_MS - nowMs) / 1000));

  if (bucket.requestTimestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    return {
      allowed: false,
      retryAfterSec: resetSec,
      remaining: 0,
      limit: RATE_LIMIT_MAX_REQUESTS,
      resetSec,
      reason: 'Too many voice requests. Please wait a moment before requesting more lines.',
    };
  }

  if (requiresSynthesis && bucket.synthesisTimestamps.length >= RATE_LIMIT_MAX_SYNTHESES) {
    const oldestSynth = bucket.synthesisTimestamps[0] ?? nowMs;
    const retryAfterSec = Math.max(1, Math.ceil((oldestSynth + RATE_LIMIT_WINDOW_MS - nowMs) / 1000));
    return {
      allowed: false,
      retryAfterSec,
      remaining: 0,
      limit: RATE_LIMIT_MAX_SYNTHESES,
      resetSec: retryAfterSec,
      reason: 'Voice synthesis rate limit reached. Waiting briefly for CPU headroom.',
    };
  }

  if (requiresSynthesis && pendingSynthJobs >= MAX_SYNTHESIS_QUEUE_DEPTH) {
    return {
      allowed: false,
      retryAfterSec: 2,
      remaining: synthRemaining,
      limit: RATE_LIMIT_MAX_SYNTHESES,
      resetSec: 2,
      reason: 'Local voice engine is busy synthesizing earlier lines. Retrying shortly.',
    };
  }

  bucket.requestTimestamps.push(nowMs);
  if (requiresSynthesis) {
    bucket.synthesisTimestamps.push(nowMs);
  }

  return {
    allowed: true,
    retryAfterSec: 0,
    remaining: requiresSynthesis ? Math.max(0, synthRemaining - 1) : Math.max(0, reqRemaining - 1),
    limit: requiresSynthesis ? RATE_LIMIT_MAX_SYNTHESES : RATE_LIMIT_MAX_REQUESTS,
    resetSec,
  };
}

function normalizeSpeechText(raw: string): string {
  return raw
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2014/g, ', ')
    .replace(/\u2013/g, ', ')
    .replace(/\.\.\./g, '…')
    .replace(/[*_`~#<>]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/,\s*,+/g, ',')
    .trim();
}

function hashCacheKey(cacheKey: string): string {
  return crypto.createHash('sha256').update(cacheKey).digest('hex').slice(0, 32);
}

const ramCache = new Map<string, CachedAudio>();
const diskCacheIndex = new Map<string, CachedAudioMeta>();
const inFlightByKey = new Map<string, Promise<CachedAudio>>();
let diskCacheTotalBytes = 0;

function ensureDiskCacheDir(): void {
  fs.mkdirSync(DISK_CACHE_DIR, { recursive: true });
}

function loadDiskCacheIndex(): void {
  ensureDiskCacheDir();
  diskCacheIndex.clear();
  diskCacheTotalBytes = 0;
  let files: string[];
  try {
    files = fs.readdirSync(DISK_CACHE_DIR);
  } catch {
    return;
  }
  for (const name of files) {
    if (!name.endsWith('.json')) continue;
    const hash = name.slice(0, -5);
    const wavPath = path.join(DISK_CACHE_DIR, `${hash}.wav`);
    const metaPath = path.join(DISK_CACHE_DIR, name);
    try {
      if (!fs.existsSync(wavPath)) continue;
      const stat = fs.statSync(wavPath);
      const raw = JSON.parse(fs.readFileSync(metaPath, 'utf8')) as Partial<CachedAudioMeta> & {
        cacheKey?: string;
      };
      if (!raw.cacheKey || !raw.voice || !raw.biologicalSex) continue;
      const meta: CachedAudioMeta = {
        mimeType: raw.mimeType || 'audio/wav',
        voice: raw.voice,
        displayVoice: raw.displayVoice || raw.voice,
        biologicalSex: raw.biologicalSex === 'female' ? 'female' : 'male',
        model: raw.model || LOCAL_ENGINE_ID,
        personaLabel: raw.personaLabel || '',
        sizeBytes: stat.size,
        mtimeMs: stat.mtimeMs,
      };
      diskCacheIndex.set(raw.cacheKey, meta);
      diskCacheTotalBytes += stat.size;
    } catch {
      // Ignore corrupt entry
    }
  }
  console.log(
    `[Local Neural TTS] Indexed ${diskCacheIndex.size} cached audio lines on disk (${(
      diskCacheTotalBytes /
      (1024 * 1024)
    ).toFixed(2)} MB).`
  );
}

function touchRamCache(key: string, value: CachedAudio): void {
  if (ramCache.has(key)) ramCache.delete(key);
  ramCache.set(key, value);
  while (ramCache.size > MAX_RAM_CACHE_ENTRIES) {
    const oldestKey = ramCache.keys().next().value;
    if (oldestKey === undefined) break;
    ramCache.delete(oldestKey);
  }
}

function getCachedAudio(cacheKey: string): CachedAudio | null {
  const ramHit = ramCache.get(cacheKey);
  if (ramHit) {
    touchRamCache(cacheKey, ramHit);
    return ramHit;
  }
  const diskMeta = diskCacheIndex.get(cacheKey);
  if (!diskMeta) return null;
  const hash = hashCacheKey(cacheKey);
  const wavPath = path.join(DISK_CACHE_DIR, `${hash}.wav`);
  try {
    const buffer = fs.readFileSync(wavPath);
    const entry: CachedAudio = { ...diskMeta, buffer, mtimeMs: Date.now() };
    touchRamCache(cacheKey, entry);
    return entry;
  } catch {
    diskCacheIndex.delete(cacheKey);
    diskCacheTotalBytes = Math.max(0, diskCacheTotalBytes - diskMeta.sizeBytes);
    return null;
  }
}

function hasCachedAudio(cacheKey: string): boolean {
  return ramCache.has(cacheKey) || diskCacheIndex.has(cacheKey);
}

function saveAudioToCache(cacheKey: string, audio: CachedAudio): void {
  touchRamCache(cacheKey, audio);
  try {
    ensureDiskCacheDir();
    const hash = hashCacheKey(cacheKey);
    const wavPath = path.join(DISK_CACHE_DIR, `${hash}.wav`);
    const metaPath = path.join(DISK_CACHE_DIR, `${hash}.json`);
    const prevMeta = diskCacheIndex.get(cacheKey);
    if (prevMeta) {
      diskCacheTotalBytes = Math.max(0, diskCacheTotalBytes - prevMeta.sizeBytes);
    }
    fs.writeFileSync(wavPath, audio.buffer);
    fs.writeFileSync(
      metaPath,
      JSON.stringify({
        cacheKey,
        mimeType: audio.mimeType,
        voice: audio.voice,
        displayVoice: audio.displayVoice,
        biologicalSex: audio.biologicalSex,
        model: audio.model,
        personaLabel: audio.personaLabel,
      })
    );
    const newMeta: CachedAudioMeta = {
      mimeType: audio.mimeType,
      voice: audio.voice,
      displayVoice: audio.displayVoice,
      biologicalSex: audio.biologicalSex,
      model: audio.model,
      personaLabel: audio.personaLabel,
      sizeBytes: audio.buffer.length,
      mtimeMs: Date.now(),
    };
    diskCacheIndex.set(cacheKey, newMeta);
    diskCacheTotalBytes += audio.buffer.length;

    // LRU prune if exceeding MAX_DISK_CACHE_BYTES
    if (diskCacheTotalBytes > MAX_DISK_CACHE_BYTES) {
      const sorted = Array.from(diskCacheIndex.entries()).sort((a, b) => a[1].mtimeMs - b[1].mtimeMs);
      for (const [oldKey, oldMeta] of sorted) {
        if (diskCacheTotalBytes <= MAX_DISK_CACHE_BYTES * 0.85) break;
        const oldHash = hashCacheKey(oldKey);
        try {
          fs.rmSync(path.join(DISK_CACHE_DIR, `${oldHash}.wav`), { force: true });
          fs.rmSync(path.join(DISK_CACHE_DIR, `${oldHash}.json`), { force: true });
        } catch {
          // Ignore delete errors
        }
        diskCacheIndex.delete(oldKey);
        diskCacheTotalBytes = Math.max(0, diskCacheTotalBytes - oldMeta.sizeBytes);
      }
    }
  } catch (err) {
    console.warn('[Local Neural TTS] Disk cache write skipped:', err);
  }
}

// ---------- Isolated Multi-Process TTS Worker Pool ----------

interface WorkerOutMsg {
  type: 'ready' | 'pong' | 'result' | 'error' | 'fatal';
  id?: number;
  loadMs?: number;
  threads?: number;
  wavBase64?: string;
  synthMs?: number;
  audioSec?: number;
  error?: string;
}

interface SynthJob {
  id: number;
  cacheKey: string;
  priority: 'high' | 'low';
  text: string;
  voice: string;
  speed: number;
  dspPreset: VoiceDspPreset;
  resolve: (buf: Buffer) => void;
  reject: (err: Error) => void;
}

interface WorkerSlot {
  index: number;
  proc: ChildProcess | null;
  ready: boolean;
  busyJob: SynthJob | null;
  restarting: boolean;
}

const workerSlots: WorkerSlot[] = [];
const highQueue: SynthJob[] = [];
const lowQueue: SynthJob[] = [];
let nextJobId = 1;
let shuttingDown = false;

function dispatchJobs(): void {
  for (const slot of workerSlots) {
    if (!slot.proc || !slot.ready || slot.busyJob) continue;
    const job = highQueue.shift() ?? lowQueue.shift();
    if (!job) break;
    slot.busyJob = job;
    slot.proc.send({
      type: 'synth',
      id: job.id,
      text: job.text,
      voice: job.voice,
      speed: job.speed,
      dspPreset: job.dspPreset,
    });
  }
}

function promoteQueuedJob(cacheKey: string): void {
  const idx = lowQueue.findIndex((j) => j.cacheKey === cacheKey);
  if (idx === -1) return;
  const [job] = lowQueue.splice(idx, 1);
  job.priority = 'high';
  highQueue.push(job);
}

function spawnWorker(slot: WorkerSlot): void {
  if (shuttingDown) return;
  const workerPath = path.resolve(__dirname, 'ttsWorker.ts');
  const proc = fork(workerPath, [], {
    execArgv: process.execArgv,
    env: {
      ...process.env,
      TTS_WORKER_THREADS: String(WORKER_THREADS),
    },
    stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
  });
  slot.proc = proc;
  slot.ready = false;
  slot.busyJob = null;

  proc.on('message', (msg: WorkerOutMsg) => {
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'ready') {
      slot.ready = true;
      console.log(
        `[Local Neural TTS] Worker #${slot.index} ready offline in ${msg.loadMs}ms (${msg.threads} CPU threads, 0 HTTP blocking).`
      );
      dispatchJobs();
      return;
    }
    if (msg.type === 'fatal') {
      console.error(`[Local Neural TTS] Worker #${slot.index} fatal:`, msg.error);
      return;
    }
    const job = slot.busyJob;
    if (!job || msg.id !== job.id) return;
    slot.busyJob = null;
    if (job.priority === 'high') {
      pendingSynthJobs = Math.max(0, pendingSynthJobs - 1);
    }
    if (msg.type === 'result' && typeof msg.wavBase64 === 'string') {
      job.resolve(Buffer.from(msg.wavBase64, 'base64'));
    } else {
      job.reject(new Error(msg.error || 'Worker synthesis failed.'));
    }
    dispatchJobs();
  });

  proc.on('exit', (code) => {
    const failedJob = slot.busyJob;
    slot.proc = null;
    slot.ready = false;
    slot.busyJob = null;
    if (failedJob) {
      if (failedJob.priority === 'high') {
        pendingSynthJobs = Math.max(0, pendingSynthJobs - 1);
      }
      failedJob.reject(new Error(`TTS worker exited unexpectedly (code ${code ?? 'null'}).`));
    }
    if (!shuttingDown && !slot.restarting) {
      slot.restarting = true;
      setTimeout(() => {
        slot.restarting = false;
        spawnWorker(slot);
      }, 1500);
    }
  });
}

function initWorkerPool(): void {
  for (let i = 0; i < WORKER_COUNT; i += 1) {
    const slot: WorkerSlot = { index: i + 1, proc: null, ready: false, busyJob: null, restarting: false };
    workerSlots.push(slot);
    spawnWorker(slot);
  }
}

function shutdownWorkers(): void {
  shuttingDown = true;
  for (const slot of workerSlots) {
    try {
      slot.proc?.kill('SIGTERM');
    } catch {
      // Ignore
    }
    slot.proc = null;
  }
}

process.once('SIGTERM', () => {
  shutdownWorkers();
  process.exit(0);
});
process.once('SIGINT', () => {
  shutdownWorkers();
  process.exit(0);
});
process.once('exit', () => {
  shutdownWorkers();
});

function enqueueWorkerSynth(params: {
  cacheKey: string;
  priority: 'high' | 'low';
  text: string;
  voice: string;
  speed: number;
  dspPreset: VoiceDspPreset;
}): Promise<Buffer> {
  if (params.priority === 'high') {
    pendingSynthJobs += 1;
  }
  return new Promise<Buffer>((resolve, reject) => {
    const job: SynthJob = {
      id: nextJobId++,
      cacheKey: params.cacheKey,
      priority: params.priority,
      text: params.text,
      voice: params.voice,
      speed: params.speed,
      dspPreset: params.dspPreset,
      resolve,
      reject,
    };
    if (params.priority === 'high') {
      highQueue.push(job);
    } else {
      lowQueue.push(job);
    }
    dispatchJobs();
  });
}

async function synthesizeLocalWithCache(params: {
  text: string;
  voice: string;
  displayVoice: string;
  biologicalSex: 'female' | 'male';
  speed: number;
  dspPreset: VoiceDspPreset;
  direction: string;
  personaLabel: string;
  priority?: 'high' | 'low';
}): Promise<{ audio: CachedAudio; fromCache: boolean }> {
  if (!isVoiceValidForBiologicalSex(params.voice, params.biologicalSex)) {
    throw new Error(`Voice "${params.voice}" does not match biologicalSex "${params.biologicalSex}".`);
  }

  const priority = params.priority ?? 'high';
  const cacheKey = buildTtsCacheKey(
    params.text,
    params.voice,
    `${params.speed.toFixed(2)}:${params.dspPreset}`
  );
  const hit = getCachedAudio(cacheKey);
  if (hit) {
    return { audio: hit, fromCache: true };
  }

  const inflight = inFlightByKey.get(cacheKey);
  if (inflight) {
    if (priority === 'high') {
      promoteQueuedJob(cacheKey);
    }
    return { audio: await inflight, fromCache: false };
  }

  const promise = enqueueWorkerSynth({
    cacheKey,
    priority,
    text: params.text,
    voice: params.voice,
    speed: params.speed,
    dspPreset: params.dspPreset,
  })
    .then((buffer) => {
      const result: CachedAudio = {
        buffer,
        mimeType: 'audio/wav',
        voice: params.voice,
        displayVoice: params.displayVoice,
        biologicalSex: params.biologicalSex,
        model: LOCAL_ENGINE_ID,
        personaLabel: params.personaLabel,
        sizeBytes: buffer.length,
        mtimeMs: Date.now(),
      };
      saveAudioToCache(cacheKey, result);
      return result;
    })
    .finally(() => {
      inFlightByKey.delete(cacheKey);
    });

  inFlightByKey.set(cacheKey, promise);
  return { audio: await promise, fromCache: false };
}

async function startServer(): Promise<void> {
  loadDiskCacheIndex();

  const app = express();
  const ttsJsonParser = express.json({ limit: '64kb' });
  app.use((req, res, next) => {
    if (req.path.startsWith('/api/ai/')) {
      next();
      return;
    }
    ttsJsonParser(req, res, next);
  });

  app.get('/api/tts/status', (_req, res) => {
    const workersReady = workerSlots.filter((s) => s.ready).length;
    res.json({
      configured: true,
      offline: true,
      externalServices: false,
      engine: LOCAL_ENGINE_ID,
      modelLoaded: workersReady > 0,
      workerCount: workerSlots.length,
      workersReady,
      cacheSize: ramCache.size,
      diskCacheSize: diskCacheIndex.size,
      diskCacheMB: Number((diskCacheTotalBytes / (1024 * 1024)).toFixed(2)),
      queueDepth: pendingSynthJobs,
      rateLimits: {
        windowSec: RATE_LIMIT_WINDOW_MS / 1000,
        maxRequestsPerWindow: RATE_LIMIT_MAX_REQUESTS,
        maxSynthesesPerWindow: RATE_LIMIT_MAX_SYNTHESES,
        maxQueueDepth: MAX_SYNTHESIS_QUEUE_DEPTH,
      },
    });
  });

  app.post('/api/tts', async (req, res) => {
    const body = (req.body ?? {}) as {
      text?: unknown;
      styleTag?: unknown;
      biologicalSex?: unknown;
      mood?: unknown;
      speakerName?: unknown;
    };

    const rawText = typeof body.text === 'string' ? body.text : '';
    const text = normalizeSpeechText(rawText);
    if (!text) {
      res.status(400).json({ error: 'Request field "text" must be a non-empty string.' });
      return;
    }
    if (text.length > MAX_TEXT_LEN) {
      res.status(400).json({ error: `Text chunk exceeds maximum length of ${MAX_TEXT_LEN} characters.` });
      return;
    }

    const styleTag = typeof body.styleTag === 'string' ? body.styleTag.trim().toLowerCase() : 'default';
    let sex: 'female' | 'male';
    if (body.biologicalSex === 'female' || body.biologicalSex === 'male') {
      sex = body.biologicalSex;
    } else if (body.biologicalSex === undefined || body.biologicalSex === null || body.biologicalSex === '') {
      const known = VOICE_CASTING_BY_STYLE_TAG[styleTag];
      if (!known) {
        res.status(400).json({ error: 'Request field "biologicalSex" must be "female" or "male".' });
        return;
      }
      sex = known.biologicalSex;
    } else {
      res.status(400).json({ error: 'Request field "biologicalSex" must be "female" or "male".' });
      return;
    }

    const casting = getCharacterVoiceCasting(styleTag, sex);
    if (!isVoiceValidForBiologicalSex(casting.voice, sex)) {
      res.status(500).json({ error: 'Voice casting failed biological sex validation.' });
      return;
    }

    const cacheKey = buildTtsCacheKey(
      text,
      casting.voice,
      `${casting.speed.toFixed(2)}:${casting.dspPreset}`
    );
    const isCached = hasCachedAudio(cacheKey);
    const clientKey = req.ip || req.socket.remoteAddress || 'local';
    const rl = pruneAndCheckRateLimit(clientKey, Date.now(), !isCached);

    res.setHeader('X-RateLimit-Limit', String(rl.limit));
    res.setHeader('X-RateLimit-Remaining', String(rl.remaining));
    res.setHeader('X-RateLimit-Reset', String(rl.resetSec));

    if (!rl.allowed) {
      res.setHeader('Retry-After', String(rl.retryAfterSec));
      res.status(429).json({
        error: rl.reason ?? 'Rate limit exceeded.',
        retryAfterSec: rl.retryAfterSec,
      });
      return;
    }

    try {
      const { audio, fromCache } = await synthesizeLocalWithCache({
        text,
        voice: casting.voice,
        displayVoice: casting.displayVoice,
        biologicalSex: sex,
        speed: casting.speed,
        dspPreset: casting.dspPreset,
        direction: casting.direction,
        personaLabel: casting.personaLabel,
        priority: 'high',
      });

      res.setHeader('Content-Type', audio.mimeType);
      res.setHeader('Content-Length', String(audio.buffer.length));
      res.setHeader('Cache-Control', 'private, max-age=3600');
      res.setHeader('X-TTS-Voice', audio.displayVoice);
      res.setHeader('X-TTS-Voice-Id', audio.voice);
      res.setHeader('X-TTS-Sex', audio.biologicalSex);
      res.setHeader('X-TTS-Model', audio.model);
      res.setHeader('X-TTS-Offline', '1');
      res.setHeader('X-TTS-Cached', fromCache ? '1' : '0');
      res.setHeader('X-TTS-Persona', encodeURIComponent(audio.personaLabel));
      res.status(200).send(audio.buffer);
    } catch (err) {
      const safeMsg = err instanceof Error ? err.message.slice(0, 260) : 'Local neural TTS synthesis failed.';
      console.error('[api/tts local]', safeMsg);
      res.status(500).json({ error: safeMsg });
    }
  });

  // ---------- Real Server-Side AI Content Routes (Create / Edit / Merge) ----------
  const aiJsonParser = express.json({ limit: '4mb' });

  app.get('/api/ai/status', (_req, res) => {
    res.json({
      configured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      model: GEMINI_CONTENT_MODEL,
      capabilities: ['create', 'edit', 'merge', 'scene', 'download', 'execute'],
      formats: Object.keys(AI_FORMAT_SPECS),
    });
  });

  const SCENE_3D_RESPONSE_SCHEMA = {
    type: 'object',
    properties: {
      title: { type: 'string' },
      summary: { type: 'string' },
      environment: {
        type: 'string',
        enum: ['outdoor_day', 'sunset', 'night', 'storm', 'studio', 'interior', 'underwater', 'space'],
      },
      aspectRatio: { type: 'string' },
      sky: {
        type: 'object',
        properties: {
          zenithHex: { type: 'string' },
          horizonHex: { type: 'string' },
          groundHex: { type: 'string' },
          cloudDensity: { type: 'number' },
          stars: { type: 'boolean' },
        },
        required: ['zenithHex', 'horizonHex', 'groundHex', 'cloudDensity', 'stars'],
      },
      fog: {
        type: 'object',
        properties: {
          colorHex: { type: 'string' },
          density: { type: 'number' },
        },
        required: ['colorHex', 'density'],
      },
      ground: {
        type: 'object',
        properties: {
          type: { type: 'string' },
          colorHex: { type: 'string' },
          roughness: { type: 'number' },
          waveHeight: { type: 'number' },
          size: { type: 'number' },
        },
        required: ['type', 'colorHex', 'roughness', 'waveHeight', 'size'],
      },
      lighting: {
        type: 'object',
        properties: {
          sunColorHex: { type: 'string' },
          sunIntensity: { type: 'number' },
          sunElevationDeg: { type: 'number' },
          sunAzimuthDeg: { type: 'number' },
          hemiSkyHex: { type: 'string' },
          hemiGroundHex: { type: 'string' },
          hemiIntensity: { type: 'number' },
          ambientIntensity: { type: 'number' },
          exposure: { type: 'number' },
          pointLights: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                colorHex: { type: 'string' },
                intensity: { type: 'number' },
                pos: { type: 'array', items: { type: 'number' } },
                distance: { type: 'number' },
              },
              required: ['colorHex', 'intensity', 'pos', 'distance'],
            },
          },
        },
        required: [
          'sunColorHex',
          'sunIntensity',
          'sunElevationDeg',
          'sunAzimuthDeg',
          'hemiSkyHex',
          'hemiGroundHex',
          'hemiIntensity',
          'ambientIntensity',
          'exposure',
          'pointLights',
        ],
      },
      camera: {
        type: 'object',
        properties: {
          position: { type: 'array', items: { type: 'number' } },
          target: { type: 'array', items: { type: 'number' } },
          fov: { type: 'number' },
          motion: { type: 'string', enum: ['static', 'orbit', 'dolly', 'pan', 'crane'] },
          orbitSpeed: { type: 'number' },
        },
        required: ['position', 'target', 'fov', 'motion', 'orbitSpeed'],
      },
      optics: {
        type: 'object',
        properties: {
          focalMm: { type: 'number' },
          anamorphicFlare: { type: 'boolean' },
          godRays: { type: 'boolean' },
          caustics: { type: 'boolean' },
          bokeh: { type: 'boolean' },
          sss: { type: 'boolean' },
          bioluminescence: { type: 'boolean' },
          eclipseHalo: { type: 'boolean' },
        },
      },
      objects: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            type: { type: 'string' },
            pos: { type: 'array', items: { type: 'number' } },
            rot: { type: 'array', items: { type: 'number' } },
            scale: { type: 'array', items: { type: 'number' } },
            material: {
              type: 'object',
              properties: {
                colorHex: { type: 'string' },
                metalness: { type: 'number' },
                roughness: { type: 'number' },
                emissiveHex: { type: 'string' },
                emissiveIntensity: { type: 'number' },
                clearcoat: { type: 'number' },
                transmission: { type: 'number' },
                opacity: { type: 'number' },
                texture: { type: 'string' },
                proceduralTexture: { type: 'object' },
                customMaterial: { type: 'object' },
              },
              required: ['colorHex', 'metalness', 'roughness', 'texture'],
            },
            secondaryColorHex: { type: 'string' },
            animation: { type: 'string' },
            grounded: { type: 'boolean' },
            repeatCount: { type: 'number' },
            repeatSpread: { type: 'number' },
            customMesh: { type: 'object' },
            physics: {
              type: 'object',
              properties: {
                bodyType: { type: 'string', enum: ['dynamic', 'fixed'] },
                mass: { type: 'number' },
                friction: { type: 'number' },
                restitution: { type: 'number' },
              },
            },
            lodProfile: { type: 'object' },
            uvChannels: { type: 'array', items: { type: 'string' } },
            solverBinding: { type: 'object' },
            surfaceDetailNotes: { type: 'string' },
          },
          required: ['name', 'type', 'pos', 'rot', 'scale', 'material', 'grounded'],
        },
      },
      materialNotes: { type: 'array', items: { type: 'string' } },
      negativeConstraints: { type: 'array', items: { type: 'string' } },
      sourceKeywords: { type: 'array', items: { type: 'string' } },
      liveSim: { type: 'object' },
      pacingProfile: { type: 'string' },
      narrativePacing: { type: 'object' },
      simulationManifest: { type: 'object' },
    },
    required: ['title', 'summary', 'environment', 'sky', 'fog', 'ground', 'lighting', 'camera', 'objects'],
  };

  app.post('/api/ai/scene', aiJsonParser, async (req, res) => {
    const rl = checkAiRateLimit(req.ip || req.socket.remoteAddress || 'local');
    if (!rl.allowed) {
      res.setHeader('Retry-After', String(rl.retryAfterSec));
      res.status(429).json({ error: 'AI scene rate limit reached. Please retry shortly.' });
      return;
    }
    const body = (req.body ?? {}) as { prompt?: unknown; rawPrompt?: unknown; mediaKind?: unknown; seed?: unknown };
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    if (!prompt || prompt.length > MAX_AI_SCENE_PROMPT_LEN) {
      res.status(400).json({ error: `"prompt" must be a non-empty string up to ${MAX_AI_SCENE_PROMPT_LEN} chars.` });
      return;
    }
    const rawPrompt = typeof body.rawPrompt === 'string' ? body.rawPrompt.trim() : '';
    const userPrompt = rawPrompt ? rawPrompt.slice(0, MAX_AI_PROMPT_LEN) : prompt;
    const rawSeed = typeof body.seed === 'number' && Number.isFinite(body.seed) && body.seed > 0 ? Math.floor(body.seed) : undefined;
    const mediaKind = body.mediaKind === 'video' ? 'video' : 'image';
    const complexity = analyzeSceneComplexity(userPrompt);
    const typeVocabulary =
      'Allowed object types — primitives: box, sphere, cylinder, cone, torus, torus_knot, capsule, plane, icosahedron, ring, dodecahedron; composites: tree, pine_tree, cherry_tree, palm_tree, ancient_tree, wildflower_patch, glowing_mushroom, building, house, column, arch, bridge, dome, lighthouse, water_tower, altar, mountain, rock, coral_reef, lamp_post, gothic_lantern, vehicle, flying_car, airship, robot, clockwork_gear, reactor, biotech_pod, crystal, prism_crystal, portal_ring, dna_helix, mystic_statue, citrus_sculpture, table, chair, wheel, planet, cloud, black_hole, wormhole, fish_school, jellyfish, butterfly_swarm; living entities (natural & anthropomorphic): player_character, enemy_character, npc_character, animated_plant, anthro_plant, animated_animal, anthro_animal, animated_mineral, anthro_mineral, mythical_creature, anthro_mythical.';
    const systemInstruction = [
      'You are a Principal Technical Artist, Cinematographer, and Physics Simulation Architect inside Blender XR Studio.',
      'Stage subjects clearly with staggered non-overlapping footprints, frame them inside the lens frustum, pair warm key lighting with cool hemisphere fill for crisp shadows, and vary PBR roughness/metalness/transmission/clearcoat across adjacent surfaces.',
      'For rich or multi-subject scenes, favor dense handcrafted environmental storytelling vignettes, vertical/multi-tier staging, and weather- or era-appropriate color grading (never apply extra clutter to simple single-object prompts).',
      'Convert the user prompt (from a single simple primitive to an ultra-complex multi-subject scene or multiphysics simulation) into the LONGEST, most exhaustively detailed valid JSON object matching the full SceneDescription3D PBR + simulation schema.',
      'Include comprehensive multi-paragraph summary, sky, fog, ground, lighting, camera, optics, materialNotes, negativeConstraints, sourceKeywords, narrativePacing, simulationManifest, and material-accurate per-object customMesh, material.proceduralTexture, material.customMaterial, lodProfile, uvChannels, solverBinding, surfaceDetailNotes, and physics hints ({bodyType:"dynamic"|"fixed",mass,friction,restitution}): wood/grass flammable medium friction (0.55–0.7), metal conductive dense (0.35–0.45), ice/wet glass slick low friction (0.08–0.18), stone/architecture heavy fixed anchors (0.75–0.9).',
      'Prefer bespoke unbounded procedural mesh/texture/material specs and matching composite/living-entity types over bare primitives. Use repeatCount and repeatSpread for dense clusters up to 512 total instances.',
      typeVocabulary,
      complexity.targetHint,
      'Return ONLY the complete, richly populated, un-abbreviated JSON object with zero markdown fences and zero conversational preamble.',
    ].join(' ');
    try {
      let result: { text: string; model: string };
      try {
        result = await runGeminiInteraction(prompt, systemInstruction, {
          seed: rawSeed,
          maxOutputTokens: 65536,
          timeoutMs: complexity.timeoutMs,
          responseFormat: {
            type: 'text',
            mime_type: 'application/json',
            schema: SCENE_3D_RESPONSE_SCHEMA,
          },
        });
      } catch (schemaErr) {
        const msg = schemaErr instanceof Error ? schemaErr.message : String(schemaErr);
        // Retry once with unconstrained JSON mode only for schema or max_output_tokens rejection errors
        if (/schema|max_output_tokens|INVALID_ARGUMENT/i.test(msg) && !/API_KEY|PERMISSION/i.test(msg)) {
          result = await runGeminiInteraction(prompt, systemInstruction, {
            seed: rawSeed,
            timeoutMs: complexity.timeoutMs,
            responseFormat: {
              type: 'text',
              mime_type: 'application/json',
            },
          });
        } else {
          throw schemaErr;
        }
      }
      const content = stripMarkdownCodeFence(result.text, 'json');
      res.status(200).json({
        title: userPrompt.slice(0, 140).trim(),
        mediaKind,
        format: 'json',
        complexityTier: complexity.tier,
        content,
        model: result.model,
        seed: rawSeed,
      });
    } catch (err) {
      sendGeminiError(res, err);
    }
  });

  app.post('/api/ai/create', aiJsonParser, async (req, res) => {
    const rl = checkAiRateLimit(req.ip || req.socket.remoteAddress || 'local');
    if (!rl.allowed) {
      res.setHeader('Retry-After', String(rl.retryAfterSec));
      res.status(429).json({ error: 'AI generation rate limit reached. Please retry shortly.' });
      return;
    }
    const body = (req.body ?? {}) as { prompt?: unknown; format?: unknown; title?: unknown };
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    if (!prompt || prompt.length > MAX_AI_PROMPT_LEN) {
      res.status(400).json({ error: `"prompt" must be a non-empty string up to ${MAX_AI_PROMPT_LEN} chars.` });
      return;
    }
    if (!isValidAiFormat(body.format)) {
      res.status(400).json({ error: 'Invalid or unsupported "format".' });
      return;
    }
    const format: AiArtifactFormat = body.format;
    try {
      const opts: GeminiInteractionOptions | undefined =
        format === 'json'
          ? { responseFormat: { type: 'text', mime_type: 'application/json' } }
          : undefined;
      const { text, model } = await runGeminiInteraction(prompt, buildSystemInstruction(format, 'create'), opts);
      const content = stripMarkdownCodeFence(text, format);
      const title =
        typeof body.title === 'string' && body.title.trim()
          ? body.title.trim().slice(0, 64)
          : prompt.slice(0, 44).trim();
      res.status(200).json({ title, format, content, model });
    } catch (err) {
      sendGeminiError(res, err);
    }
  });

  app.post('/api/ai/edit', aiJsonParser, async (req, res) => {
    const rl = checkAiRateLimit(req.ip || req.socket.remoteAddress || 'local');
    if (!rl.allowed) {
      res.setHeader('Retry-After', String(rl.retryAfterSec));
      res.status(429).json({ error: 'AI edit rate limit reached. Please retry shortly.' });
      return;
    }
    const body = (req.body ?? {}) as { content?: unknown; instruction?: unknown; format?: unknown; title?: unknown };
    const contentIn = typeof body.content === 'string' ? body.content : '';
    const instruction = typeof body.instruction === 'string' ? body.instruction.trim() : '';
    if (!contentIn || contentIn.length > MAX_AI_CONTENT_LEN) {
      res.status(400).json({ error: `"content" must be a non-empty string up to ${MAX_AI_CONTENT_LEN} chars.` });
      return;
    }
    if (!instruction || instruction.length > MAX_AI_PROMPT_LEN) {
      res.status(400).json({ error: `"instruction" must be a non-empty string up to ${MAX_AI_PROMPT_LEN} chars.` });
      return;
    }
    if (!isValidAiFormat(body.format)) {
      res.status(400).json({ error: 'Invalid or unsupported "format".' });
      return;
    }
    const format: AiArtifactFormat = body.format;
    try {
      const prompt = `Existing ${AI_FORMAT_SPECS[format].label} artifact:\n\n${contentIn}\n\nEdit instruction:\n${instruction}`;
      const opts: GeminiInteractionOptions | undefined =
        format === 'json'
          ? { responseFormat: { type: 'text', mime_type: 'application/json' } }
          : undefined;
      const { text, model } = await runGeminiInteraction(prompt, buildSystemInstruction(format, 'edit'), opts);
      const content = stripMarkdownCodeFence(text, format);
      res.status(200).json({ format, content, model });
    } catch (err) {
      sendGeminiError(res, err);
    }
  });

  app.post('/api/ai/merge', aiJsonParser, async (req, res) => {
    const rl = checkAiRateLimit(req.ip || req.socket.remoteAddress || 'local');
    if (!rl.allowed) {
      res.setHeader('Retry-After', String(rl.retryAfterSec));
      res.status(429).json({ error: 'AI merge rate limit reached. Please retry shortly.' });
      return;
    }
    const body = (req.body ?? {}) as {
      artifacts?: unknown;
      targetFormat?: unknown;
      instruction?: unknown;
      title?: unknown;
    };
    if (!Array.isArray(body.artifacts) || body.artifacts.length < 2 || body.artifacts.length > 8) {
      res.status(400).json({ error: '"artifacts" must be an array of 2 to 8 items.' });
      return;
    }
    if (!isValidAiFormat(body.targetFormat)) {
      res.status(400).json({ error: 'Invalid or unsupported "targetFormat".' });
      return;
    }
    const targetFormat: AiArtifactFormat = body.targetFormat;
    const segments: string[] = [];
    let totalLen = 0;
    for (const raw of body.artifacts) {
      if (!raw || typeof raw !== 'object') {
        res.status(400).json({ error: 'Each artifact must be an object with title, format, and content.' });
        return;
      }
      const item = raw as { title?: unknown; format?: unknown; content?: unknown };
      if (typeof item.content !== 'string' || !item.content.trim()) {
        res.status(400).json({ error: 'Each artifact must include non-empty "content".' });
        return;
      }
      totalLen += item.content.length;
      if (totalLen > MAX_AI_CONTENT_LEN) {
        res.status(400).json({ error: `Combined artifact content exceeds ${MAX_AI_CONTENT_LEN} chars.` });
        return;
      }
      const safeTitle = typeof item.title === 'string' ? item.title.slice(0, 64) : 'Untitled';
      const safeFmt = typeof item.format === 'string' ? item.format.slice(0, 24) : 'text';
      segments.push(`--- ARTIFACT: ${safeTitle} (${safeFmt}) ---\n${item.content}`);
    }
    const extra = typeof body.instruction === 'string' ? body.instruction.trim().slice(0, MAX_AI_PROMPT_LEN) : '';
    const prompt = `Intelligently merge the following ${segments.length} artifacts into a single coherent ${AI_FORMAT_SPECS[targetFormat].label} artifact.${
      extra ? `\nMerge direction: ${extra}` : ''
    }\n\n${segments.join('\n\n')}`;
    try {
      const opts: GeminiInteractionOptions | undefined =
        targetFormat === 'json'
          ? { responseFormat: { type: 'text', mime_type: 'application/json' } }
          : undefined;
      const { text, model } = await runGeminiInteraction(prompt, buildSystemInstruction(targetFormat, 'merge'), opts);
      const content = stripMarkdownCodeFence(text, targetFormat);
      const title =
        typeof body.title === 'string' && body.title.trim()
          ? body.title.trim().slice(0, 64)
          : `Merged ${AI_FORMAT_SPECS[targetFormat].label.split(' ')[0]}`;
      res.status(200).json({ title, format: targetFormat, content, model });
    } catch (err) {
      sendGeminiError(res, err);
    }
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, allowedHosts: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `[Blender XR Studio] Server running on http://0.0.0.0:${PORT} (Voice Engine: 100% Local Offline ${LOCAL_ENGINE_ID}, ${WORKER_COUNT} isolated workers)`
    );
    initWorkerPool();
  });
}

startServer().catch((err) => {
  console.error('[Blender XR Studio] Failed to start server:', err);
  process.exit(1);
});
