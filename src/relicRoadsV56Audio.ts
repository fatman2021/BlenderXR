// ============================================================================
// THE RELIC ROADS v56 — Procedural Web Audio Engine (RR49 / RR50)
// Pure browser Web Audio API synthesis: 10 Act Pitches & Motifs, 13 Area Cues,
// Procedural Lute/Reed/Strings/Bell/Bass/Flute voices, & 28 Cooldown-Gated SFX.
// Audio stays completely silent until an explicit user gesture enables it (F8).
// ============================================================================

export type V56CueId =
  | 'overworld'
  | 'market'
  | 'dungeon'
  | 'temple'
  | 'boss'
  | 'combat'
  | 'forge'
  | 'workshop'
  | 'water'
  | 'secret'
  | 'sanctuary'
  | 'archive'
  | 'road';

export type V56SfxKey =
  | 'select'
  | 'confirm'
  | 'cancel'
  | 'step'
  | 'swing'
  | 'bow'
  | 'impact'
  | 'damage'
  | 'defeat'
  | 'victory'
  | 'equip'
  | 'unequip'
  | 'trade'
  | 'coin'
  | 'pickup'
  | 'leaf'
  | 'wood'
  | 'stone'
  | 'break'
  | 'throw'
  | 'splash'
  | 'dive'
  | 'surface'
  | 'explode'
  | 'secret'
  | 'door'
  | 'craft'
  | 'forge'
  | 'puzzle'
  | 'fail'
  | 'summon'
  | 'target'
  | 'untarget'
  | 'warning'
  | 'dialogue'
  | 'heal'
  | 'sword'
  | 'enemy';

export interface V56AudioPrefs {
  music: number;
  effects: number;
  ambience: number;
}

export const RR56_ACT_PITCH = [45, 48, 43, 50, 46, 52, 47, 41, 44, 49] as const;

export const RR56_ACT_MOTIFS: ReadonlyArray<ReadonlyArray<number>> = [
  [0, 2, 3, 5, 7, 5, 3, 2, 0, -2, 0, 3, 5, 3, 2, -2],
  [0, 3, 5, 7, 5, 3, 2, 0, 3, 5, 8, 7, 5, 3, 2, 0],
  [0, 2, 5, 3, 0, -2, -4, -2, 0, 3, 5, 7, 5, 2, 0, -2],
  [0, 1, 3, 5, 6, 5, 3, 1, 0, -2, 1, 3, 6, 3, 1, -2],
  [0, 3, 5, 6, 8, 6, 5, 3, 0, 2, 5, 8, 6, 3, 2, -2],
  [0, 2, 3, 7, 5, 3, 2, 0, -2, 0, 3, 5, 7, 5, 3, 0],
  [0, 2, 5, 7, 9, 7, 5, 2, 0, 2, 4, 7, 5, 2, 0, -2],
  [0, 3, 7, 5, 3, 0, -2, 0, 2, 5, 7, 10, 7, 5, 3, 0],
  [0, 1, 5, 4, 1, -1, -3, 0, 1, 4, 6, 5, 4, 1, -1, -3],
  [0, 2, 3, 7, 10, 7, 3, 2, 0, 3, 5, 7, 10, 8, 5, 2],
];

export const RR56_CUE_CONFIG: Record<
  V56CueId,
  { name: string; bpm: number; wave: OscillatorType; shift: number; brightness: number }
> = {
  overworld: { name: 'Caravan Roads', bpm: 94, wave: 'triangle', shift: 0, brightness: 0.5 },
  market: { name: 'Seven Gates Bazaar', bpm: 104, wave: 'triangle', shift: 2, brightness: 0.58 },
  dungeon: { name: 'Darkened Passage', bpm: 77, wave: 'sawtooth', shift: -5, brightness: 0.3 },
  temple: { name: 'Hall of Relics', bpm: 70, wave: 'sine', shift: 5, brightness: 0.35 },
  boss: { name: 'Trial by Combat', bpm: 132, wave: 'sawtooth', shift: -2, brightness: 0.75 },
  combat: { name: 'The Road Contested', bpm: 118, wave: 'triangle', shift: -2, brightness: 0.68 },
  forge: { name: 'The Smithy', bpm: 100, wave: 'triangle', shift: -5, brightness: 0.47 },
  workshop: { name: 'Artisan Workshop', bpm: 88, wave: 'sine', shift: 2, brightness: 0.45 },
  water: { name: 'Under the Surface', bpm: 61, wave: 'sine', shift: 7, brightness: 0.24 },
  secret: { name: 'Forgotten Vaults', bpm: 67, wave: 'sine', shift: -3, brightness: 0.32 },
  sanctuary: { name: 'Aeon Sanctuary', bpm: 72, wave: 'sine', shift: 7, brightness: 0.4 },
  archive: { name: 'Scriptorium of Seals', bpm: 82, wave: 'triangle', shift: -1, brightness: 0.35 },
  road: { name: 'Moonlit Caravan', bpm: 84, wave: 'sine', shift: 0, brightness: 0.42 },
};

const RR56_SFX: Record<V56SfxKey, [number, number, number, number, OscillatorType]> = {
  select: [66, 72, 0.12, 0.12, 'sine'],
  confirm: [64, 79, 0.21, 0.16, 'triangle'],
  cancel: [74, 59, 0.12, 0.1, 'triangle'],
  step: [38, 42, 0.06, 0.04, 'sine'],
  swing: [54, 42, 0.16, 0.15, 'sawtooth'],
  bow: [81, 63, 0.19, 0.17, 'triangle'],
  impact: [52, 30, 0.21, 0.17, 'square'],
  damage: [39, 30, 0.26, 0.24, 'sawtooth'],
  defeat: [38, 26, 0.38, 0.31, 'sawtooth'],
  victory: [67, 79, 0.4, 0.24, 'triangle'],
  equip: [62, 74, 0.22, 0.13, 'triangle'],
  unequip: [70, 59, 0.17, 0.12, 'sine'],
  trade: [63, 79, 0.24, 0.15, 'sine'],
  coin: [80, 88, 0.16, 0.17, 'sine'],
  pickup: [72, 86, 0.27, 0.2, 'sine'],
  leaf: [72, 61, 0.13, 0.1, 'triangle'],
  wood: [43, 37, 0.19, 0.18, 'triangle'],
  stone: [53, 35, 0.24, 0.16, 'square'],
  break: [57, 43, 0.23, 0.18, 'sawtooth'],
  throw: [54, 38, 0.23, 0.13, 'triangle'],
  splash: [63, 45, 0.3, 0.15, 'sine'],
  dive: [51, 37, 0.38, 0.16, 'sine'],
  surface: [42, 66, 0.34, 0.16, 'sine'],
  explode: [42, 27, 0.5, 0.3, 'sawtooth'],
  secret: [46, 70, 0.42, 0.23, 'sine'],
  door: [42, 35, 0.22, 0.12, 'triangle'],
  craft: [52, 67, 0.21, 0.18, 'triangle'],
  forge: [49, 38, 0.24, 0.24, 'square'],
  puzzle: [61, 80, 0.29, 0.16, 'sine'],
  fail: [57, 40, 0.3, 0.17, 'triangle'],
  summon: [51, 79, 0.53, 0.21, 'sine'],
  target: [74, 84, 0.15, 0.13, 'sine'],
  untarget: [76, 64, 0.11, 0.11, 'sine'],
  warning: [60, 52, 0.23, 0.19, 'sawtooth'],
  dialogue: [69, 75, 0.1, 0.07, 'sine'],
  heal: [68, 86, 0.48, 0.17, 'sine'],
  sword: [62, 55, 0.11, 0.12, 'triangle'],
  enemy: [52, 45, 0.2, 0.13, 'sawtooth'],
};

const RR56_SFX_COOLDOWN: Partial<Record<V56SfxKey, number>> = {
  step: 185,
  leaf: 130,
  warning: 450,
  impact: 95,
  select: 95,
  dialogue: 180,
};

const midiToHz = (midi: number): number => 440 * Math.pow(2, (midi - 69) / 12);

export class RelicRoadsV56Audio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private effectsBus: GainNode | null = null;
  private ambientBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private ambientNoise: AudioBufferSourceNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientMode = '';
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private nextNote = 0;
  private beat = 0;
  private cueKey = '';
  private activeAct = 0;
  private activeCue: V56CueId = 'overworld';
  private sfxTimes = new Map<V56SfxKey, number>();

  public enabled = false;
  public prefs: V56AudioPrefs = { music: 0.38, effects: 0.68, ambience: 0.3 };

  public getCueStatus(): string {
    if (!this.enabled) return 'Muted · Enable Audio (F8)';
    const cfg = RR56_CUE_CONFIG[this.activeCue];
    return `Sound ON · ${cfg.name}`;
  }

  public setContextCue(cue: V56CueId, act: number): void {
    this.activeCue = cue;
    this.activeAct = Math.max(0, Math.min(9, act | 0));
  }

  public applyVolumes(): void {
    if (!this.ctx || !this.musicBus || !this.effectsBus || !this.ambientBus) return;
    const t = this.ctx.currentTime;
    this.musicBus.gain.setTargetAtTime(Math.max(0, Math.min(1, this.prefs.music)), t, 0.09);
    this.effectsBus.gain.setTargetAtTime(Math.max(0, Math.min(1, this.prefs.effects)), t, 0.09);
    this.ambientBus.gain.setTargetAtTime(Math.max(0, Math.min(1, this.prefs.ambience)), t, 0.09);
  }

  private setup(): boolean {
    if (this.ctx) return true;
    const AudioClass =
      typeof window !== 'undefined'
        ? window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        : undefined;
    if (!AudioClass) return false;
    try {
      const ctx = new AudioClass();
      this.ctx = ctx;
      this.master = ctx.createGain();
      this.master.gain.value = 0.7;
      this.musicBus = ctx.createGain();
      this.effectsBus = ctx.createGain();
      this.ambientBus = ctx.createGain();
      this.musicBus.connect(this.master);
      this.effectsBus.connect(this.master);
      this.ambientBus.connect(this.master);
      this.master.connect(ctx.destination);

      const length = Math.floor(ctx.sampleRate * 0.75);
      const buf = ctx.createBuffer(1, length, ctx.sampleRate);
      const dat = buf.getChannelData(0);
      let seed = 774717;
      for (let i = 0; i < length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        dat[i] = (seed / 4294967296) * 2 - 1;
      }
      this.noiseBuffer = buf;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 480;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ambientBus);
      src.start();
      this.ambientNoise = src;
      this.ambientFilter = filter;
      this.ambientGain = gain;
      this.applyVolumes();
      return true;
    } catch {
      return false;
    }
  }

  public async toggle(): Promise<boolean> {
    if (this.enabled) {
      this.enabled = false;
      this.stopMusicScheduler();
      if (this.ctx) {
        try {
          await this.ctx.suspend();
        } catch {
          // ignore
        }
      }
      return false;
    }
    if (!this.setup() || !this.ctx) return false;
    try {
      await this.ctx.resume();
      this.enabled = true;
      this.ambientMode = '';
      this.cueKey = '';
      this.nextNote = this.ctx.currentTime + 0.075;
      this.beat = 0;
      this.stopMusicScheduler();
      this.musicTimer = setInterval(() => this.scheduleMusic(), 65);
      this.playSfx('confirm');
      return true;
    } catch {
      return false;
    }
  }

  public pause(): void {
    if (!this.enabled) return;
    this.enabled = false;
    this.stopMusicScheduler();
    if (this.ctx) {
      this.ctx.suspend().catch(() => undefined);
    }
  }

  private stopMusicScheduler(): void {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
    }
  }

  private playTone(
    bus: GainNode,
    midi: number,
    time: number,
    duration: number,
    vol = 0.14,
    wave: OscillatorType = 'triangle',
    panVal = 0,
  ): void {
    if (!this.ctx || !this.enabled) return;
    const a = this.ctx;
    const at = Math.max(time, a.currentTime);
    const len = Math.max(0.03, duration);
    const end = at + len;
    const osc = a.createOscillator();
    const gain = a.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(midiToHz(midi), at);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), at + Math.min(0.036, len * 0.24));
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    let outNode: AudioNode = gain;
    if (panVal && a.createStereoPanner) {
      const pan = a.createStereoPanner();
      pan.pan.value = Math.max(-1, Math.min(1, panVal));
      gain.connect(pan);
      outNode = pan;
    }
    osc.connect(gain);
    outNode.connect(bus);
    osc.start(at);
    osc.stop(end + 0.025);
    osc.onended = () => {
      try {
        osc.disconnect();
        gain.disconnect();
        if (outNode !== gain) outNode.disconnect();
      } catch {
        // ignore
      }
    };
  }

  private playNoise(time: number, duration: number, volume: number, filterFrequency = 1800): void {
    if (!this.ctx || !this.enabled || !this.noiseBuffer || !this.effectsBus) return;
    const a = this.ctx;
    const src = a.createBufferSource();
    const filter = a.createBiquadFilter();
    const gain = a.createGain();
    const at = Math.max(time, a.currentTime);
    const end = at + duration;
    src.buffer = this.noiseBuffer;
    filter.type = 'lowpass';
    filter.frequency.value = filterFrequency;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, volume), at + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.effectsBus);
    src.start(at);
    src.stop(end + 0.012);
    src.onended = () => {
      try {
        src.disconnect();
        filter.disconnect();
        gain.disconnect();
      } catch {
        // ignore
      }
    };
  }

  private scheduleMusic(): void {
    if (!this.enabled || !this.ctx || !this.musicBus || this.ctx.state !== 'running') return;
    const cue = this.activeCue;
    const act = this.activeAct;
    const id = `${cue}:${act}`;
    if (id !== this.cueKey) {
      this.cueKey = id;
      this.beat = 0;
      this.nextNote = this.ctx.currentTime + 0.07;
    }
    const cfg = RR56_CUE_CONFIG[cue];
    const spacing = 60 / cfg.bpm / 2;
    const melody = RR56_ACT_MOTIFS[act] || RR56_ACT_MOTIFS[0];
    const tonic = (RR56_ACT_PITCH[act] ?? 45) + cfg.shift;
    if (this.nextNote < this.ctx.currentTime - 0.7) {
      this.nextNote = this.ctx.currentTime + 0.03;
    }
    for (let i = 0; this.nextNote < this.ctx.currentTime + 0.21 && i < 7; i++, this.nextNote += spacing, this.beat++) {
      const n = this.beat & 15;
      const k = this.beat >> 4;
      const lead = tonic + 12 + melody[(n + (k % 4) * 4) % 16];
      if (n % 2 === 0 || cue === 'boss' || cue === 'combat') {
        this.playTone(
          this.musicBus,
          lead,
          this.nextNote,
          spacing * (n % 4 === 0 ? 1.85 : 0.9),
          0.085 * cfg.brightness,
          cfg.wave,
          n % 4 === 0 ? -0.15 : 0.12,
        );
      }
      if (n % 4 === 0) {
        this.playTone(
          this.musicBus,
          tonic - 12 + [0, 0, 5, 7][((n / 4 + k) | 0) % 4],
          this.nextNote,
          spacing * 3.6,
          0.085 + cfg.brightness * 0.02,
          'triangle',
          -0.25,
        );
      }
      if (n % 8 === 0) {
        this.playTone(this.musicBus, tonic + [0, 3, 7][k % 3], this.nextNote, spacing * 7.8, 0.027, 'sine', 0.3);
        this.playTone(this.musicBus, tonic + 7, this.nextNote, spacing * 7.8, 0.025, 'sine', 0.3);
      }
      if ((cue === 'boss' || cue === 'combat' || cue === 'forge' || cue === 'market') && n % 2 === 0) {
        this.playTone(this.musicBus, tonic - 24, this.nextNote, 0.09, cue === 'boss' ? 0.055 : 0.02, 'sine');
      }
    }

    const mode =
      cue === 'market' || cue === 'forge' || cue === 'workshop'
        ? 'market'
        : cue === 'water'
          ? 'water'
          : cue === 'secret' || cue === 'archive' || cue === 'temple' || cue === 'dungeon'
            ? 'cave'
            : 'wind';
    if (mode !== this.ambientMode && this.ambientFilter && this.ambientGain) {
      this.ambientMode = mode;
      const freqMap = { market: 1050, water: 350, cave: 145, wind: 450 } as const;
      const gainMap = { market: 0.05, water: 0.035, cave: 0.025, wind: 0.031 } as const;
      this.ambientFilter.frequency.setTargetAtTime(freqMap[mode], this.ctx.currentTime, 0.42);
      this.ambientGain.gain.setTargetAtTime(gainMap[mode], this.ctx.currentTime, 0.75);
    }
  }

  public playSfx(key: V56SfxKey): boolean {
    if (!this.enabled || !this.ctx || !this.effectsBus) return false;
    const def = RR56_SFX[key];
    if (!def) return false;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const hold = RR56_SFX_COOLDOWN[key] ?? 38;
    const last = this.sfxTimes.get(key) ?? -1e9;
    if (now - last < hold) return false;
    this.sfxTimes.set(key, now);

    const [from, to, dur, volume, wave] = def;
    const t = this.ctx.currentTime + 0.007;
    this.playTone(this.effectsBus, from, t, dur, volume, wave);
    this.playTone(this.effectsBus, to, t + Math.min(0.12, dur * 0.42), dur * 0.72, volume * 0.52, wave);

    if (
      key === 'step' ||
      key === 'leaf' ||
      key === 'wood' ||
      key === 'stone' ||
      key === 'break' ||
      key === 'impact' ||
      key === 'swing' ||
      key === 'throw' ||
      key === 'splash' ||
      key === 'explode' ||
      key === 'forge' ||
      key === 'door'
    ) {
      const freqMap: Partial<Record<V56SfxKey, number>> = {
        leaf: 3200,
        step: 900,
        splash: 1000,
        explode: 520,
        forge: 2200,
        wood: 660,
        stone: 1300,
      };
      this.playNoise(t, Math.min(dur, 0.45), key === 'explode' ? 0.28 : volume * 0.65, freqMap[key] ?? 1800);
    }
    if (key === 'victory' || key === 'summon' || key === 'secret') {
      for (let i = 0; i < 3; i++) {
        this.playTone(this.effectsBus, to + (i + 1) * 3, t + 0.13 + i * 0.12, 0.23, volume * 0.44, 'sine');
      }
    }
    return true;
  }

  public dispose(): void {
    this.stopMusicScheduler();
    this.enabled = false;
    if (this.ambientNoise) {
      try {
        this.ambientNoise.stop();
        this.ambientNoise.disconnect();
      } catch {
        // ignore
      }
    }
    if (this.ctx) {
      this.ctx.close().catch(() => undefined);
      this.ctx = null;
    }
  }
}
