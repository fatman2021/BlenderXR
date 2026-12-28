import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fork } from 'node:child_process';
import { WONDERLAND_CHARACTERS } from '../src/wonderlandCharacters.ts';
import { WONDERLAND_CANON_PASSAGES } from '../src/wonderlandCanonDialogues.ts';
import {
  UNDERWORLD_CHARACTER_PHYSICS,
  UNDERWORLD_SENTRY_PROFILE,
  splitSpeechForFastPlayback,
} from '../src/underworldInteraction.ts';
import { createInitialLivingActorsState } from '../src/livingActorsEngine.ts';
import {
  buildTtsCacheKey,
  getCharacterVoiceCasting,
  isVoiceValidForBiologicalSex,
} from '../src/voiceCasting.ts';

const DISK_CACHE_DIR = path.resolve('models', 'tts-cache');
const LOCAL_ENGINE_ID = 'kokoro-82m-local-q8';
const EXTRA_CHUNK1_IDS = new Set(['alice', 'white_rabbit', 'cheshire_cat', 'queen_of_hearts']);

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

interface Job {
  label: string;
  cacheKey: string;
  text: string;
  voice: string;
  displayVoice: string;
  biologicalSex: 'female' | 'male';
  speed: number;
  dspPreset: string;
  personaLabel: string;
}

function pushJobIfMissing(
  jobs: Job[],
  seenKeys: Set<string>,
  label: string,
  rawText: string,
  styleTag: string,
  biologicalSex: 'female' | 'male'
): void {
  const text = normalizeSpeechText(rawText);
  const casting = getCharacterVoiceCasting(styleTag, biologicalSex);
  if (!text || !isVoiceValidForBiologicalSex(casting.voice, biologicalSex)) return;
  const cacheKey = buildTtsCacheKey(
    text,
    casting.voice,
    `${casting.speed.toFixed(2)}:${casting.dspPreset}`
  );
  if (seenKeys.has(cacheKey)) return;
  seenKeys.add(cacheKey);
  const hash = hashCacheKey(cacheKey);
  if (
    fs.existsSync(path.join(DISK_CACHE_DIR, `${hash}.wav`)) &&
    fs.existsSync(path.join(DISK_CACHE_DIR, `${hash}.json`))
  ) {
    return;
  }
  jobs.push({
    label,
    cacheKey,
    text,
    voice: casting.voice,
    displayVoice: casting.displayVoice,
    biologicalSex,
    speed: casting.speed,
    dspPreset: casting.dspPreset,
    personaLabel: casting.personaLabel,
  });
}

function collectJobs(): Job[] {
  const jobs: Job[] = [];
  const seenKeys = new Set<string>();

  // 1. All 16 Wonderland & Looking-Glass characters: canon[0] c0 (+c1 for leads), bumpReactionLine c0, openingGreeting c0
  for (const spec of WONDERLAND_CHARACTERS) {
    const profile = (UNDERWORLD_CHARACTER_PHYSICS as Record<
      string,
      { bumpReactionLine: string; voice: { styleTag: string; biologicalSex: 'female' | 'male' } }
    >)[spec.id];
    if (!profile) continue;
    const sex = profile.voice.biologicalSex;
    const tag = profile.voice.styleTag;

    const passage = (WONDERLAND_CANON_PASSAGES as Record<string, Array<{ text: string }>>)[spec.id]?.[0];
    if (passage) {
      const chunks = splitSpeechForFastPlayback(passage.text);
      const maxChunk = EXTRA_CHUNK1_IDS.has(spec.id) ? 2 : 1;
      for (let i = 0; i < Math.min(maxChunk, chunks.length); i += 1) {
        pushJobIfMissing(jobs, seenKeys, `${spec.id}#canon0_c${i}`, chunks[i], tag, sex);
      }
    }

    if (profile.bumpReactionLine) {
      const bumpChunks = splitSpeechForFastPlayback(profile.bumpReactionLine);
      if (bumpChunks[0]) {
        pushJobIfMissing(jobs, seenKeys, `${spec.id}#bump_c0`, bumpChunks[0], tag, sex);
      }
    }

    if (spec.openingGreeting) {
      const greetChunks = splitSpeechForFastPlayback(spec.openingGreeting);
      if (greetChunks[0]) {
        pushJobIfMissing(jobs, seenKeys, `${spec.id}#greet_c0`, greetChunks[0], tag, sex);
      }
    }
  }

  // 2. Underworld sentry bump lines
  UNDERWORLD_SENTRY_PROFILE.bumpLines.forEach((line, i) => {
    const chunks = splitSpeechForFastPlayback(line);
    if (chunks[0]) {
      pushJobIfMissing(
        jobs,
        seenKeys,
        `sentry#bump${i}_c0`,
        chunks[0],
        UNDERWORLD_SENTRY_PROFILE.voice.styleTag,
        UNDERWORLD_SENTRY_PROFILE.voice.biologicalSex ?? 'male'
      );
    }
  });

  // 3. Living-actor non-Wonderland sentries (Valkyrie female, Titan male)
  const la = createInitialLivingActorsState();
  for (const a of la.actors.filter((x) => !x.charId)) {
    const greet = a.dialogues.greetings[0];
    const hurt = a.dialogues.hurtLines[0];
    if (greet) {
      pushJobIfMissing(
        jobs,
        seenKeys,
        `${a.id}#greet_c0`,
        splitSpeechForFastPlayback(greet)[0] ?? greet,
        a.voice.styleTag,
        a.biologicalSex
      );
    }
    if (hurt) {
      pushJobIfMissing(
        jobs,
        seenKeys,
        `${a.id}#hurt_c0`,
        splitSpeechForFastPlayback(hurt)[0] ?? hurt,
        a.voice.styleTag,
        a.biologicalSex
      );
    }
  }

  return jobs;
}

async function runWorkerPool(jobs: Job[], workerCount = 2): Promise<void> {
  if (jobs.length === 0) {
    console.log('[prebake] All canon, bump, greeting, and sentry opener clips are already cached.');
    return;
  }
  fs.mkdirSync(DISK_CACHE_DIR, { recursive: true });
  const queue = [...jobs];
  let nextId = 1;
  let completed = 0;
  let totalBytes = 0;
  const tStart = performance.now();

  await Promise.all(
    Array.from({ length: Math.min(workerCount, queue.length) }, (_, idx) => {
      return new Promise<void>((resolve, reject) => {
        const proc = fork(path.resolve('ttsWorker.ts'), [], {
          execArgv: process.execArgv,
          env: { ...process.env, TTS_WORKER_THREADS: '3' },
          stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
        });
        let activeJob: Job | null = null;
        let activeId = 0;

        const sendNext = (): void => {
          const job = queue.shift();
          if (!job) {
            proc.kill('SIGTERM');
            resolve();
            return;
          }
          activeJob = job;
          activeId = nextId++;
          proc.send({
            type: 'synth',
            id: activeId,
            text: job.text,
            voice: job.voice,
            speed: job.speed,
            dspPreset: job.dspPreset,
          });
        };

        proc.on('message', (msg: { type: string; id?: number; wavBase64?: string; synthMs?: number; audioSec?: number; error?: string }) => {
          if (msg.type === 'ready') {
            console.log(`[prebake] Worker #${idx + 1} ready.`);
            sendNext();
            return;
          }
          if (msg.type === 'fatal') {
            reject(new Error(msg.error || 'Worker fatal error'));
            return;
          }
          if (!activeJob || msg.id !== activeId) return;
          if (msg.type === 'result' && typeof msg.wavBase64 === 'string') {
            const buf = Buffer.from(msg.wavBase64, 'base64');
            const hash = hashCacheKey(activeJob.cacheKey);
            fs.writeFileSync(path.join(DISK_CACHE_DIR, `${hash}.wav`), buf);
            fs.writeFileSync(
              path.join(DISK_CACHE_DIR, `${hash}.json`),
              JSON.stringify({
                cacheKey: activeJob.cacheKey,
                mimeType: 'audio/wav',
                voice: activeJob.voice,
                displayVoice: activeJob.displayVoice,
                biologicalSex: activeJob.biologicalSex,
                model: LOCAL_ENGINE_ID,
                personaLabel: activeJob.personaLabel,
              })
            );
            completed += 1;
            totalBytes += buf.length;
            console.log(
              `[prebake] (${completed}/${jobs.length}) ${activeJob.label} ${activeJob.voice} ${msg.audioSec}s in ${msg.synthMs}ms (${Math.round(
                buf.length / 1024
              )} KB)`
            );
          } else {
            console.error(`[prebake] Failed ${activeJob.label}:`, msg.error);
          }
          activeJob = null;
          sendNext();
        });
        proc.on('error', reject);
      });
    })
  );

  console.log(
    `[prebake] Done: ${completed}/${jobs.length} clips, ${(totalBytes / (1024 * 1024)).toFixed(2)} MB added in ${(
      (performance.now() - tStart) /
      1000
    ).toFixed(1)}s.`
  );
}

const jobs = collectJobs();
console.log(`[prebake] Generating ${jobs.length} missing canon/bump/greeting/sentry clips into ${DISK_CACHE_DIR}...`);
void runWorkerPool(jobs, 2).catch((err) => {
  console.error('[prebake] Error:', err);
  process.exit(1);
});
