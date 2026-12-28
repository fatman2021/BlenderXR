import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AutoTokenizer, StyleTextToSpeech2Model, env as transformersEnv } from '@huggingface/transformers';
import { KokoroTTS } from 'kokoro-js';
import type { VoiceDspPreset } from './src/voiceCasting.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Enforce 100% local, zero-external-service neural TTS execution inside worker process.
const LOCAL_MODELS_DIR = path.resolve(__dirname, 'models');
transformersEnv.allowRemoteModels = false;
transformersEnv.allowLocalModels = true;
transformersEnv.localModelPath = LOCAL_MODELS_DIR;

const INTRA_OP_THREADS = Math.max(1, Number(process.env.TTS_WORKER_THREADS || 3));

interface SynthRequestMsg {
  type: 'synth';
  id: number;
  text: string;
  voice: string;
  speed: number;
  dspPreset: VoiceDspPreset;
}

type WorkerInMsg = SynthRequestMsg | { type: 'ping' };

let ttsInstance: KokoroTTS | null = null;
let ready = false;

/**
 * Transparent broadcast vocal mastering with mathematically continuous (C1) dynamics.
 * Zero slapback comb-filter echoes, zero hard-step clipping discontinuities.
 */
function applyStudioMastering(
  rawSamples: Float32Array,
  sampleRate: number,
  preset: VoiceDspPreset
): Float32Array {
  const n = rawSamples.length;
  const out = new Float32Array(n);
  if (n === 0) return out;

  // 1. Clean 55-60 Hz 1-pole high-pass DC & sub-rumble filter.
  const hpCut = preset === 'boss_colossus' || preset === 'dragon_cavern' ? 45 : 60;
  const hpRc = 1 / (2 * Math.PI * hpCut);
  const dt = 1 / Math.max(8000, sampleRate);
  const hpAlpha = hpRc / (hpRc + dt);
  let prevX = rawSamples[0];
  let prevY = 0;
  for (let i = 0; i < n; i += 1) {
    const x = rawSamples[i];
    const y = hpAlpha * (prevY + x - prevX);
    prevX = x;
    prevY = y;
    out[i] = y;
  }

  // 2. Gentle low-pass smoothing to tame quantized high-frequency sizzle.
  const lpCut = preset === 'warm_intimate' ? 9200 : preset === 'dragon_cavern' ? 8800 : 10200;
  const lpAlpha = Math.min(0.99, (2 * Math.PI * lpCut * dt) / (1 + 2 * Math.PI * lpCut * dt));
  let lpState = out[0];
  for (let i = 0; i < n; i += 1) {
    lpState += lpAlpha * (out[i] - lpState);
    out[i] = lpState;
  }

  // 3. Click-free cosine fade-in (10 ms) and fade-out (25 ms).
  const fadeInLen = Math.min(n, Math.round(sampleRate * 0.01));
  for (let i = 0; i < fadeInLen; i += 1) {
    out[i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / Math.max(1, fadeInLen));
  }
  const fadeOutLen = Math.min(n, Math.round(sampleRate * 0.025));
  for (let i = 0; i < fadeOutLen; i += 1) {
    const idx = n - 1 - i;
    out[idx] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / Math.max(1, fadeOutLen));
  }

  // 4. Transparent RMS leveling targeting -17.5 dBFS with C1-smooth soft-knee limiter.
  let sumSq = 0;
  for (let i = 0; i < n; i += 1) sumSq += out[i] * out[i];
  const rms = Math.sqrt(sumSq / n);
  const targetRms = 0.133;
  const gain = rms > 0.002 ? Math.min(2.6, Math.max(0.55, targetRms / rms)) : 1.0;

  const kneeStart = 0.72;
  const ceiling = 0.94;
  const kneeRange = ceiling - kneeStart;
  for (let i = 0; i < n; i += 1) {
    const s = out[i] * gain;
    const abs = Math.abs(s);
    if (abs <= kneeStart) {
      out[i] = s;
    } else {
      const sign = s < 0 ? -1 : 1;
      const excess = (abs - kneeStart) / kneeRange;
      out[i] = sign * (kneeStart + kneeRange * Math.tanh(excess));
    }
  }
  return out;
}

function encodeFloat32ToWavBuffer(samples: Float32Array, sampleRate: number): Buffer {
  const numSamples = samples.length;
  const dataBytes = numSamples * 2;
  const buffer = Buffer.alloc(44 + dataBytes);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataBytes, 4);
  buffer.write('WAVE', 8);

  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);

  buffer.write('data', 36);
  buffer.writeUInt32LE(dataBytes, 40);
  for (let i = 0; i < numSamples; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(
      clamped < 0 ? Math.round(clamped * 0x8000) : Math.round(clamped * 0x7fff),
      44 + i * 2
    );
  }
  return buffer;
}

async function initModel(): Promise<void> {
  const t0 = performance.now();
  const [model, tokenizer] = await Promise.all([
    StyleTextToSpeech2Model.from_pretrained('kokoro-82m', {
      dtype: 'q8',
      device: 'cpu',
      session_options: {
        intraOpNumThreads: INTRA_OP_THREADS,
        executionMode: 'sequential',
        graphOptimizationLevel: 'all',
      },
    } as Parameters<typeof StyleTextToSpeech2Model.from_pretrained>[1]),
    AutoTokenizer.from_pretrained('kokoro-82m'),
  ]);
  const tts = new KokoroTTS(model, tokenizer);
  await tts.generate('Ready.', { voice: 'bf_emma', speed: 1.0 });
  ttsInstance = tts;
  ready = true;
  process.send?.({
    type: 'ready',
    loadMs: Math.round(performance.now() - t0),
    threads: INTRA_OP_THREADS,
  });
}

process.on('message', async (msg: WorkerInMsg) => {
  if (!msg || typeof msg !== 'object') return;
  if (msg.type === 'ping') {
    process.send?.({ type: 'pong', ready });
    return;
  }
  if (msg.type !== 'synth') return;
  if (!ttsInstance) {
    process.send?.({ type: 'error', id: msg.id, error: 'TTS worker model not initialized.' });
    return;
  }
  try {
    const t0 = performance.now();
    const raw = await ttsInstance.generate(msg.text, {
      voice: msg.voice as Parameters<KokoroTTS['generate']>[1] extends infer O
        ? O extends { voice?: infer V }
          ? V
          : never
        : never,
      speed: msg.speed,
    });
    const mastered = applyStudioMastering(raw.audio, raw.sampling_rate, msg.dspPreset);
    const wavBuffer = encodeFloat32ToWavBuffer(mastered, raw.sampling_rate);
    process.send?.({
      type: 'result',
      id: msg.id,
      wavBase64: wavBuffer.toString('base64'),
      synthMs: Math.round(performance.now() - t0),
      audioSec: Number((raw.audio.length / Math.max(1, raw.sampling_rate)).toFixed(2)),
    });
  } catch (err) {
    process.send?.({
      type: 'error',
      id: msg.id,
      error: err instanceof Error ? err.message.slice(0, 260) : 'Worker synthesis failed.',
    });
  }
});

void initModel().catch((err) => {
  process.send?.({
    type: 'fatal',
    error: err instanceof Error ? err.message : String(err),
  });
  process.exit(1);
});
