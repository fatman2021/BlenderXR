/**
 * Complete WebAudio procedural SFX & regional soundtrack engine (mj76)
 * for Merchant's Journey: Rise of the Trade Empire (r82).
 */

export interface AudioPrefs {
  musicOn: boolean;
  sfxOn: boolean;
  volume: number; // 0..1
}

export type FxShapeStep = {
  t: number;
  d: number;
  f0: number;
  f1?: number;
  w?: OscillatorType;
  g?: number;
  noise?: boolean;
};

export interface ScoreDef {
  tempo: number;
  lead: Array<number | null>;
  bass: Array<number | null>;
  wave: OscillatorType;
  harmonyWave: OscillatorType;
  noiseHat?: boolean;
  pulse?: number;
}

export const MJ76_FX_SHAPES: Record<string, FxShapeStep[]> = {
  sword: [{ t: 0, d: 0.08, f0: 540, f1: 180, w: 'triangle', g: 0.14 }],
  bow: [{ t: 0, d: 0.1, f0: 360, f1: 720, w: 'sine', g: 0.12 }],
  hit: [
    { t: 0, d: 0.09, f0: 145, f1: 68, w: 'sawtooth', g: 0.17 },
    { t: 0, d: 0.05, f0: 90, w: 'sine', g: 0.14, noise: true },
  ],
  wound: [{ t: 0, d: 0.15, f0: 210, f1: 88, w: 'sawtooth', g: 0.16 }],
  lock: [{ t: 0, d: 0.06, f0: 660, f1: 880, w: 'sine', g: 0.09 }],
  unlock: [{ t: 0, d: 0.05, f0: 440, f1: 280, w: 'sine', g: 0.08 }],
  switch: [
    { t: 0, d: 0.05, f0: 320, w: 'square', g: 0.08 },
    { t: 0.05, d: 0.07, f0: 480, w: 'triangle', g: 0.1 },
  ],
  step: [{ t: 0, d: 0.035, f0: 130, f1: 95, w: 'triangle', g: 0.04, noise: true }],
  splash: [{ t: 0, d: 0.11, f0: 420, f1: 190, w: 'sine', g: 0.09, noise: true }],
  grass: [{ t: 0, d: 0.06, f0: 520, f1: 280, w: 'sine', g: 0.06, noise: true }],
  tree: [{ t: 0, d: 0.1, f0: 190, f1: 110, w: 'triangle', g: 0.11, noise: true }],
  rubble: [
    { t: 0, d: 0.14, f0: 140, f1: 58, w: 'sawtooth', g: 0.15, noise: true },
  ],
  pickup: [
    { t: 0, d: 0.06, f0: 587, w: 'triangle', g: 0.1 },
    { t: 0.06, d: 0.09, f0: 880, w: 'triangle', g: 0.11 },
  ],
  chest: [
    { t: 0, d: 0.08, f0: 440, w: 'triangle', g: 0.12 },
    { t: 0.08, d: 0.09, f0: 554, w: 'triangle', g: 0.12 },
    { t: 0.17, d: 0.16, f0: 659, w: 'triangle', g: 0.13 },
  ],
  trade: [
    { t: 0, d: 0.06, f0: 784, w: 'sine', g: 0.11 },
    { t: 0.06, d: 0.09, f0: 1046, w: 'sine', g: 0.12 },
  ],
  forge: [
    { t: 0, d: 0.04, f0: 880, f1: 420, w: 'triangle', g: 0.16 },
    { t: 0.03, d: 0.1, f0: 240, f1: 130, w: 'sawtooth', g: 0.1 },
  ],
  atelier: [
    { t: 0, d: 0.08, f0: 493, f1: 659, w: 'sine', g: 0.1 },
  ],
  puzzle: [
    { t: 0, d: 0.08, f0: 523, w: 'triangle', g: 0.12 },
    { t: 0.08, d: 0.08, f0: 659, w: 'triangle', g: 0.12 },
    { t: 0.16, d: 0.14, f0: 784, w: 'triangle', g: 0.14 },
  ],
  door: [
    { t: 0, d: 0.16, f0: 260, f1: 520, w: 'triangle', g: 0.11 },
  ],
  blast: [
    { t: 0, d: 0.28, f0: 120, f1: 38, w: 'sawtooth', g: 0.22, noise: true },
  ],
  warning: [
    { t: 0, d: 0.09, f0: 480, f1: 360, w: 'sawtooth', g: 0.11 },
  ],
  aeon: [
    { t: 0, d: 0.14, f0: 330, f1: 660, w: 'sine', g: 0.14 },
    { t: 0.1, d: 0.22, f0: 495, f1: 990, w: 'triangle', g: 0.12 },
  ],
  victory: [
    { t: 0, d: 0.11, f0: 523, w: 'triangle', g: 0.14 },
    { t: 0.11, d: 0.11, f0: 659, w: 'triangle', g: 0.14 },
    { t: 0.22, d: 0.11, f0: 784, w: 'triangle', g: 0.14 },
    { t: 0.34, d: 0.26, f0: 1046, w: 'triangle', g: 0.16 },
  ],
  dialogue: [
    { t: 0, d: 0.045, f0: 510, f1: 560, w: 'sine', g: 0.06 },
  ],
  dive: [
    { t: 0, d: 0.18, f0: 290, f1: 110, w: 'sine', g: 0.13 },
  ],
  travel: [
    { t: 0, d: 0.12, f0: 392, f1: 784, w: 'sine', g: 0.11 },
    { t: 0.1, d: 0.18, f0: 587, f1: 1174, w: 'triangle', g: 0.1 },
  ],
};

export type Mj76Zone =
  | 'title'
  | 'craft'
  | 'market'
  | 'haven'
  | 'boss'
  | 'dungeon'
  | 'temple'
  | 'endgame'
  | 'world';

// 9 distinct regional/situational soundtrack scores (MIDI note numbers)
export const MJ76_SCORES: Record<Mj76Zone, ScoreDef> = {
  title: {
    tempo: 0.48,
    lead: [60, 64, 67, 72, 71, 67, 64, null, 62, 65, 69, 72, 71, 69, 67, null],
    bass: [48, null, 48, null, 43, null, 43, null, 45, null, 45, null, 43, null, 43, null],
    wave: 'triangle',
    harmonyWave: 'sine',
  },
  craft: {
    tempo: 0.38,
    lead: [62, 65, 69, 65, 64, 67, 71, 67, 62, 65, 69, 74, 72, 69, 67, null],
    bass: [38, null, 45, null, 40, null, 47, null, 38, null, 45, null, 43, null, 40, null],
    wave: 'triangle',
    harmonyWave: 'sine',
    noiseHat: true,
  },
  market: {
    tempo: 0.34,
    lead: [64, 67, 69, 72, 71, 69, 67, 64, 62, 65, 67, 69, 67, 64, 62, null],
    bass: [48, 55, 48, 55, 43, 50, 43, 50, 45, 52, 45, 52, 43, 50, 43, null],
    wave: 'sine',
    harmonyWave: 'triangle',
  },
  haven: {
    tempo: 0.56,
    lead: [60, 67, 64, null, 62, 69, 67, null, 65, 64, 62, 60, 64, null, 60, null],
    bass: [48, null, null, null, 43, null, null, null, 41, null, null, null, 43, null, null, null],
    wave: 'sine',
    harmonyWave: 'sine',
  },
  boss: {
    tempo: 0.24,
    lead: [57, 60, 64, 63, 60, 57, 56, 57, 60, 64, 68, 67, 64, 60, 59, 57],
    bass: [33, 33, 45, 33, 33, 33, 44, 33, 36, 36, 48, 36, 35, 35, 47, 33],
    wave: 'sawtooth',
    harmonyWave: 'triangle',
    noiseHat: true,
  },
  dungeon: {
    tempo: 0.42,
    lead: [57, null, 60, 59, 57, null, 55, 57, 52, null, 57, 60, 59, null, 55, null],
    bass: [33, null, 33, null, 31, null, 31, null, 28, null, 33, null, 31, null, 28, null],
    wave: 'triangle',
    harmonyWave: 'sine',
  },
  temple: {
    tempo: 0.52,
    lead: [64, 71, 67, null, 69, 71, 74, null, 72, 71, 69, 67, 64, null, 62, null],
    bass: [40, null, 47, null, 45, null, 47, null, 48, null, 45, null, 40, null, 38, null],
    wave: 'sine',
    harmonyWave: 'triangle',
  },
  endgame: {
    tempo: 0.36,
    lead: [62, 69, 65, 67, 69, 74, 72, 69, 67, 65, 64, 62, 64, 67, 69, null],
    bass: [38, 45, 38, 45, 41, 48, 41, 48, 43, 50, 43, 50, 38, 45, 38, null],
    wave: 'triangle',
    harmonyWave: 'sawtooth',
    noiseHat: true,
  },
  world: {
    tempo: 0.44,
    lead: [60, 62, 64, 67, 69, 67, 64, 62, 60, 64, 67, 72, 71, 67, 64, null],
    bass: [48, null, 55, null, 45, null, 52, null, 41, null, 48, null, 43, null, 50, null],
    wave: 'triangle',
    harmonyWave: 'sine',
  },
};

// 12 Regional root shifts / modal motifs corresponding to the 12 Chapters
export const MJ76_REGIONAL_MOTIFS: Array<{ shift: number; label: string }> = [
  { shift: 0, label: 'Willowmere Pastoral (C Major)' },
  { shift: 2, label: 'Velisport Harbor Breeze (D Mixolydian)' },
  { shift: -3, label: 'Bramber Quarry Stone (A Minor)' },
  { shift: 5, label: 'Kestrel Pines Timber (F Lydian)' },
  { shift: 4, label: 'Mirewatch Fenn Reed (E Phrygian)' },
  { shift: 7, label: 'Copperreach Foundry Pulse (G Major)' },
  { shift: -1, label: 'Sable Saltflats Haze (B Locrian)' },
  { shift: -5, label: 'Duskmarket Oasis Caravan (G Minor)' },
  { shift: 1, label: 'Glass Desert Mirage (Db Lydian)' },
  { shift: -2, label: 'Ivory Peaks Frost (Bb Major)' },
  { shift: -4, label: 'Wayheart Guildhall March (Ab Major)' },
  { shift: 0, label: 'Shattered Citadel Sovereign (C Harmonic Minor)' },
];

export function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export interface ZoneResolveContext {
  chapter: number;
  kind: 'world' | 'dungeon' | 'temple';
  site: number;
  modal: string | null;
  hasActiveBoss: boolean;
  nearMarket: boolean;
  nearShelter: boolean;
}

export function resolveMusicZone(ctx: ZoneResolveContext): Mj76Zone {
  if (ctx.modal === 'atelier' || ctx.modal === 'forge') return 'craft';
  if (ctx.modal === 'trade' || ctx.nearMarket) return 'market';
  if (ctx.hasActiveBoss) return 'boss';
  if (ctx.chapter >= 9 && (ctx.kind !== 'world' || ctx.chapter === 11)) return 'endgame';
  if (ctx.kind === 'temple') return 'temple';
  if (ctx.kind === 'dungeon') return 'dungeon';
  if (ctx.nearShelter) return 'haven';
  return 'world';
}

export class MerchantsJourneyAudio {
  private ctx: AudioContext | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private prefs: AudioPrefs = { musicOn: true, sfxOn: true, volume: 0.72 };
  private stepIdx = 0;
  private nextNoteAt = 0;

  public getPrefs(): AudioPrefs {
    return { ...this.prefs };
  }

  public setPrefs(patch: Partial<AudioPrefs>): void {
    this.prefs = { ...this.prefs, ...patch };
  }

  public unlock(): boolean {
    if (typeof window === 'undefined') return false;
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return false;
    if (!this.ctx) {
      this.ctx = new Ctx();
      this.buildNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx.state === 'running';
  }

  private buildNoiseBuffer(): void {
    if (!this.ctx || this.noiseBuf) return;
    const len = this.ctx.sampleRate * 0.5;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuf = buf;
  }

  public playTone(freq: number, dur = 0.08, type: OscillatorType = 'triangle', gainVal = 0.06): void {
    if (!this.prefs.sfxOn || this.prefs.volume <= 0.01) return;
    if (!this.unlock() && !this.ctx) return;
    const ac = this.ctx;
    if (!ac) return;
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), t);
    const v = Math.max(0.001, gainVal * this.prefs.volume);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + Math.max(0.025, dur));
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t);
    osc.stop(t + Math.max(0.03, dur));
  }

  public playFx(name: string, strength = 1): void {
    if (!this.prefs.sfxOn || this.prefs.volume <= 0.01) return;
    if (!this.ctx) this.unlock();
    const ac = this.ctx;
    if (!ac || ac.state !== 'running') return;
    const shape = MJ76_FX_SHAPES[name] || MJ76_FX_SHAPES.pickup;
    const now = ac.currentTime;

    for (const s of shape) {
      const start = now + s.t;
      const dur = Math.max(0.025, s.d);
      const vol = Math.max(0.002, (s.g ?? 0.1) * strength * this.prefs.volume);

      if (s.noise && this.noiseBuf) {
        const src = ac.createBufferSource();
        src.buffer = this.noiseBuf;
        const filt = ac.createBiquadFilter();
        filt.type = 'bandpass';
        filt.frequency.setValueAtTime(Math.max(80, s.f0 * 2.2), start);
        const ng = ac.createGain();
        ng.gain.setValueAtTime(vol * 0.75, start);
        ng.gain.exponentialRampToValueAtTime(0.0008, start + dur);
        src.connect(filt);
        filt.connect(ng);
        ng.connect(ac.destination);
        src.start(start);
        src.stop(start + dur);
      }

      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = s.w || 'triangle';
      osc.frequency.setValueAtTime(Math.max(40, s.f0), start);
      if (s.f1 && s.f1 !== s.f0) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, s.f1), start + dur);
      }
      g.gain.setValueAtTime(vol, start);
      g.gain.exponentialRampToValueAtTime(0.0008, start + dur);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start(start);
      osc.stop(start + dur);
    }
  }

  public playObjectSound(objType: string): void {
    if (objType === 'market' || objType === 'broker') this.playFx('trade');
    else if (objType === 'mj40Workshop') this.playFx('atelier');
    else if (objType === 'mj41Forge') this.playFx('forge');
    else if (objType === 'doorD' || objType === 'doorT' || objType === 'exit' || objType === 'mj54Waygate') {
      this.playFx('door');
    } else if (objType === 'chest' || objType === 'secret' || objType === 'mj44Find' || objType === 'trainingProvisions') {
      this.playFx('chest');
    } else if (objType === 'mj44AeonShrine' || objType === 'mj57Fount' || objType === 'relic') {
      this.playFx('aeon');
    } else {
      this.playFx('switch');
    }
  }

  public tickSoundtrack(nowMs: number, ctx: ZoneResolveContext): { zone: Mj76Zone; motifLabel: string } {
    const zone = resolveMusicZone(ctx);
    const safeChapter = Math.abs(Math.floor(Number(ctx?.chapter ?? 0) || 0));
    const motif = MJ76_REGIONAL_MOTIFS[safeChapter % MJ76_REGIONAL_MOTIFS.length] || MJ76_REGIONAL_MOTIFS[0];
    if (!this.prefs.musicOn || this.prefs.volume <= 0.01) {
      return { zone, motifLabel: motif.label };
    }
    const ac = this.ctx;
    if (!ac || ac.state !== 'running') {
      return { zone, motifLabel: motif.label };
    }

    const score = MJ76_SCORES[zone] || MJ76_SCORES.world;
    const stepMs = score.tempo * 1000;
    if (nowMs < this.nextNoteAt) {
      return { zone, motifLabel: motif.label };
    }
    this.nextNoteAt = nowMs + stepMs;
    const idx = this.stepIdx % score.lead.length;
    this.stepIdx++;

    const t = ac.currentTime;
    const masterScale = this.prefs.volume * 0.24;
    const shift = zone === 'world' || zone === 'endgame' ? motif.shift : 0;

    const leadNote = score.lead[idx];
    if (leadNote !== null) {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = score.wave;
      osc.frequency.setValueAtTime(midiToHz(leadNote + shift), t);
      g.gain.setValueAtTime(0.065 * masterScale, t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + score.tempo * 0.85);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start(t);
      osc.stop(t + score.tempo * 0.9);
    }

    const bassNote = score.bass[idx];
    if (bassNote !== null) {
      const bOsc = ac.createOscillator();
      const bg = ac.createGain();
      bOsc.type = score.harmonyWave;
      bOsc.frequency.setValueAtTime(midiToHz(bassNote + shift), t);
      bg.gain.setValueAtTime(0.055 * masterScale, t);
      bg.gain.exponentialRampToValueAtTime(0.0008, t + score.tempo * 0.9);
      bOsc.connect(bg);
      bg.connect(ac.destination);
      bOsc.start(t);
      bOsc.stop(t + score.tempo * 0.95);
    }

    if (score.noiseHat && this.noiseBuf && idx % 2 === 1) {
      const src = ac.createBufferSource();
      src.buffer = this.noiseBuf;
      const filt = ac.createBiquadFilter();
      filt.type = 'highpass';
      filt.frequency.value = 5400;
      const hg = ac.createGain();
      hg.gain.setValueAtTime(0.018 * masterScale, t);
      hg.gain.exponentialRampToValueAtTime(0.0005, t + 0.04);
      src.connect(filt);
      filt.connect(hg);
      hg.connect(ac.destination);
      src.start(t);
      src.stop(t + 0.045);
    }

    return { zone, motifLabel: motif.label };
  }
}
