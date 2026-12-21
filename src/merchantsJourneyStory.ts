/**
 * Pure TypeScript story arcs (mj58..mj65), timed canon curse & mercy (rrCanon),
 * Personal Spirit 5-stage evolution (mj50), exploration props/breaches/trees/diving (mj66/mj67/mj75),
 * and regional challenges (A/D/W/F drills & storm dodge) for Merchant's Journey r82.
 * Zero DOM dependencies so node:test runs cleanly.
 */

export interface Mj58State {
  done: boolean;
  step: number;
  warrants: number;
  guards: number;
  targets: number;
  wardRevealed: boolean;
  beaconLit: boolean;
}

export interface Mj59State {
  done: boolean;
  drill: boolean;
  drillScore: number;
  crane: boolean;
  pushed: number;
  contest: boolean;
  choice: 'none' | 'engineer' | 'scout';
  siege: boolean;
  relic: boolean;
}

export interface Mj60State {
  done: boolean;
  winch: boolean;
  stormSurvived: boolean;
  pylons: number;
  crawler: boolean;
  regent: boolean;
}

export interface Mj61State {
  done: boolean;
  runes: number;
  bridge: boolean;
  patrol: boolean;
  beacon: boolean;
  refuge: boolean;
  barge: boolean;
  ballista: boolean;
  switches: number;
  conductor: boolean;
  templeCleared: boolean;
}

export interface Mj63State {
  survey: boolean;
  water: number;
  compass: boolean;
  medicine: boolean;
  wayfinder: boolean;
  couplers: number;
  dryBasinCleared: boolean;
  fractureCleared: boolean;
}

export interface Mj64State {
  peaks: number;
  aqueduct: boolean;
  auroraStep: number;
  auroraSolved: boolean;
  switches: number;
  gateOpen: boolean;
  counterweights: number;
  sigils: number;
  done: boolean;
  endingSeen: boolean;
}

export interface Mj65CaptureEntry {
  kind: string;
  name: string;
  x: number;
  z: number;
  captured: boolean;
  boss?: boolean;
}

export interface Mj65State {
  vesperaMood: number; // 0 calm, 1 insulted, 2 delighted
  vesperaStep: number; // 0 none, 1 offered, 2 countered
  vesperaBond: boolean;
  mnemosSeals: boolean[]; // 6 secrets/seals
  mnemosObservatory: boolean;
  triseraCaptures: boolean[]; // 12 species
  triseraArenaCleared: boolean;
  reflectionsCleared: boolean[]; // 8 reflection duels (require summoning a DIFFERENT Aeon)
}

export interface Mj50SpiritState {
  stage: number; // 0..4
  name: string;
  giftLevel: number;
}

export interface TimedChallengeState {
  active: boolean;
  kind: 'drill' | 'contest' | 'storm';
  promptKey: 'a' | 'd' | 'w' | 'f';
  score: number;
  target: number;
  remaining: number; // seconds
}

export interface StoryExtensionState {
  mj58: Mj58State;
  mj59: Mj59State;
  mj60: Mj60State;
  mj61: Mj61State;
  mj63: Mj63State;
  mj64: Mj64State;
  mj65: Mj65State;
  mj50: Mj50SpiritState;
  captures: Mj65CaptureEntry[];
  treesShaken: Record<string, boolean>;
  breachesOpened: Record<string, boolean>;
  divesOpened: Record<string, boolean>;
  pushedCrates: Record<string, { x: number; z: number }>;
  diving: boolean;
  breath: number; // 0..18 seconds
  heatExposure: number; // Dry-Basin heat gauge 0..10
  mercyAttempts: number;
  challenge: TimedChallengeState | null;
}

export const MJ65_CAPTURE_NAMES = [
  'Ash-Stag Fawn',
  'Brine-Gull Fledgling',
  'Quarry Beetle',
  'Pine-Needle Wren',
  'Fen-Willisp Toad',
  'Cinder-Moth Spark',
  'Salt-Hare Kit',
  'Dusk-Fox Cub',
  'Glass-Finch Mirage',
  'Frost-Ibex Kid',
  'Gilded-Drake Hatchling',
  'Starlight Seraphine',
] as const;

export const VESPERA_OFFERS = [250, 225, 203, 190] as const;
export const VESPERA_COUNTERS = [126, 113, 142] as const;
export const AURORA_PATTERN = [1, 3, 0, 2] as const;

export const MJ50_STAGES = [
  { stage: 0, minCleared: 0, name: 'Wayfarer Spark', gift: 'Pathfinding shimmer' },
  { stage: 1, minCleared: 2, name: 'Lantern Wisp', gift: '+5% Guild trade margin' },
  { stage: 2, minCleared: 5, name: 'Astral Herald', gift: '+12% Aeon charge rate' },
  { stage: 3, minCleared: 8, name: 'Crown Familiar', gift: '+15 Max HP & ward piercer' },
  { stage: 4, minCleared: 11, name: 'Sovereign Seraph', gift: 'Full Charter Resonance' },
] as const;

export const MJ65_REFLECTION_SITES: Array<{ ch: number; kind: 'dungeon' | 'temple'; site: number; forbidAeon: number; title: string }> = [
  { ch: 1, kind: 'temple', site: 1, forbidAeon: 0, title: 'Reflection of Tide-Oath' },
  { ch: 3, kind: 'dungeon', site: 1, forbidAeon: 1, title: 'Reflection of Canopy Ash' },
  { ch: 4, kind: 'temple', site: 1, forbidAeon: 2, title: 'Reflection of Fen-Silence' },
  { ch: 6, kind: 'dungeon', site: 1, forbidAeon: 3, title: 'Reflection of Salt-Echo' },
  { ch: 7, kind: 'temple', site: 1, forbidAeon: 4, title: 'Reflection of Dusk-Scale' },
  { ch: 8, kind: 'temple', site: 1, forbidAeon: 5, title: 'Reflection of Prism-Gaze' },
  { ch: 9, kind: 'temple', site: 1, forbidAeon: 6, title: 'Reflection of Rime-Crown' },
  { ch: 11, kind: 'dungeon', site: 0, forbidAeon: 7, title: 'Reflection of Shattered Throne' },
];

export function createInitialStoryExtension(): StoryExtensionState {
  return {
    mj58: { done: false, step: 0, warrants: 0, guards: 0, targets: 0, wardRevealed: false, beaconLit: false },
    mj59: { done: false, drill: false, drillScore: 0, crane: false, pushed: 0, contest: false, choice: 'none', siege: false, relic: false },
    mj60: { done: false, winch: false, stormSurvived: false, pylons: 0, crawler: false, regent: false },
    mj61: { done: false, runes: 0, bridge: false, patrol: false, beacon: false, refuge: false, barge: false, ballista: false, switches: 0, conductor: false, templeCleared: false },
    mj63: { survey: false, water: 0, compass: false, medicine: false, wayfinder: false, couplers: 0, dryBasinCleared: false, fractureCleared: false },
    mj64: { peaks: 0, aqueduct: false, auroraStep: 0, auroraSolved: false, switches: 0, gateOpen: false, counterweights: 0, sigils: 0, done: false, endingSeen: false },
    mj65: {
      vesperaMood: 0,
      vesperaStep: 0,
      vesperaBond: false,
      mnemosSeals: Array.from({ length: 6 }, () => false),
      mnemosObservatory: false,
      triseraCaptures: Array.from({ length: 12 }, () => false),
      triseraArenaCleared: false,
      reflectionsCleared: Array.from({ length: 8 }, () => false),
    },
    mj50: { stage: 0, name: MJ50_STAGES[0].name, giftLevel: 0 },
    captures: [],
    treesShaken: {},
    breachesOpened: {},
    divesOpened: {},
    pushedCrates: {},
    diving: false,
    breath: 18,
    heatExposure: 0,
    mercyAttempts: 0,
    challenge: null,
  };
}

export function normalizeStoryExtension(raw: Partial<StoryExtensionState> | undefined): StoryExtensionState {
  const base = createInitialStoryExtension();
  if (!raw || typeof raw !== 'object') return base;
  return {
    ...base,
    mj58: { ...base.mj58, ...(raw.mj58 || {}) },
    mj59: { ...base.mj59, ...(raw.mj59 || {}) },
    mj60: { ...base.mj60, ...(raw.mj60 || {}) },
    mj61: { ...base.mj61, ...(raw.mj61 || {}) },
    mj63: { ...base.mj63, ...(raw.mj63 || {}) },
    mj64: { ...base.mj64, ...(raw.mj64 || {}) },
    mj65: {
      ...base.mj65,
      ...(raw.mj65 || {}),
      mnemosSeals: Array.isArray(raw.mj65?.mnemosSeals)
        ? base.mj65.mnemosSeals.map((_, i) => Boolean(raw.mj65!.mnemosSeals[i]))
        : base.mj65.mnemosSeals,
      triseraCaptures: Array.isArray(raw.mj65?.triseraCaptures)
        ? base.mj65.triseraCaptures.map((_, i) => Boolean(raw.mj65!.triseraCaptures[i]))
        : base.mj65.triseraCaptures,
      reflectionsCleared: Array.isArray(raw.mj65?.reflectionsCleared)
        ? base.mj65.reflectionsCleared.map((_, i) => Boolean(raw.mj65!.reflectionsCleared[i]))
        : base.mj65.reflectionsCleared,
    },
    mj50: { ...base.mj50, ...(raw.mj50 || {}) },
    captures: Array.isArray(raw.captures) ? raw.captures : [],
    treesShaken: raw.treesShaken && typeof raw.treesShaken === 'object' ? { ...raw.treesShaken } : {},
    breachesOpened: raw.breachesOpened && typeof raw.breachesOpened === 'object' ? { ...raw.breachesOpened } : {},
    divesOpened: raw.divesOpened && typeof raw.divesOpened === 'object' ? { ...raw.divesOpened } : {},
    pushedCrates: raw.pushedCrates && typeof raw.pushedCrates === 'object' ? { ...raw.pushedCrates } : {},
    diving: Boolean(raw.diving),
    breath: typeof raw.breath === 'number' ? Math.max(0, Math.min(18, raw.breath)) : 18,
    heatExposure: typeof raw.heatExposure === 'number' ? raw.heatExposure : 0,
    mercyAttempts: typeof raw.mercyAttempts === 'number' ? raw.mercyAttempts : 0,
    challenge: null,
  };
}

export function evolvePersonalSpirit(ext: StoryExtensionState, completedCount: number): { evolved: boolean; stageName: string; bonusHp: number } {
  let target: (typeof MJ50_STAGES)[number] = MJ50_STAGES[0];
  for (const st of MJ50_STAGES) {
    if (completedCount >= st.minCleared) target = st;
  }
  const evolved = target.stage > ext.mj50.stage;
  ext.mj50.stage = target.stage;
  ext.mj50.name = target.name;
  ext.mj50.giftLevel = target.stage;
  return {
    evolved,
    stageName: target.name,
    bonusHp: target.stage >= 3 ? 15 : 0,
  };
}

export function stepTimedChallengeKey(ext: StoryExtensionState, key: string): { hit: boolean; completed?: 'drill' | 'contest' | 'storm'; msg?: string } {
  const ch = ext.challenge;
  if (!ch || !ch.active) return { hit: false };
  const k = key.toLowerCase();
  if (k !== 'a' && k !== 'd' && k !== 'w' && k !== 'f') return { hit: false };
  if (k === ch.promptKey) {
    ch.score += 1;
    const pool: Array<'a' | 'd' | 'w' | 'f'> = ch.kind === 'storm' ? ['a', 'd'] : ['a', 'd', 'w', 'f'];
    ch.promptKey = pool[(ch.score + Math.floor(ch.remaining * 10)) % pool.length];
    if (ch.score >= ch.target) {
      const doneKind = ch.kind;
      ext.challenge = null;
      if (doneKind === 'drill') ext.mj59.drill = true;
      else if (doneKind === 'contest') ext.mj59.contest = true;
      else if (doneKind === 'storm') ext.mj60.stormSurvived = true;
      return {
        hit: true,
        completed: doneKind,
        msg:
          doneKind === 'drill'
            ? 'Copperreach Foundry Drill cleared! Crane Dynamo unlocked.'
            : doneKind === 'contest'
            ? 'Foundry Endurance Contest won! Pick Engineer or Scout Banner.'
            : 'Braced through the Glass Desert sand squall!',
      };
    }
    return { hit: true, msg: `${ch.kind.toUpperCase()} cadence ${ch.score}/${ch.target} — next key [${ch.promptKey.toUpperCase()}]!` };
  }
  ch.remaining = Math.max(0.2, ch.remaining - 0.6);
  return { hit: false, msg: `Missed cadence! Press [${ch.promptKey.toUpperCase()}].` };
}

export function tickTimedChallenge(ext: StoryExtensionState, dt: number): { expired: boolean; kind?: string; msg?: string } {
  const ch = ext.challenge;
  if (!ch || !ch.active) return { expired: false };
  ch.remaining -= dt;
  if (ch.remaining <= 0) {
    const k = ch.kind;
    ext.challenge = null;
    return { expired: true, kind: k, msg: `${k.toUpperCase()} timer expired — interact with the station to try again.` };
  }
  return { expired: false };
}

export function applyVesperaHaggleStep(
  ext: StoryExtensionState,
  action: 'offer' | 'counter' | 'sweeten',
  gold: number
): { ok: boolean; goldDelta: number; repDelta: number; msg: string } {
  if (ext.mj65.vesperaBond) {
    return { ok: true, goldDelta: 0, repDelta: 0, msg: 'Vespera’s Moonscale Ledger is already sealed with full guild discount.' };
  }
  if (action === 'offer') {
    const idx = Math.min(VESPERA_OFFERS.length - 1, ext.mj65.vesperaStep);
    const price = VESPERA_OFFERS[idx];
    if (gold < price) {
      return { ok: false, goldDelta: 0, repDelta: 0, msg: `Need ${price}g for Vespera's initial offer.` };
    }
    ext.mj65.vesperaBond = true;
    ext.mj65.vesperaMood = 2;
    return { ok: true, goldDelta: -price, repDelta: 12, msg: `Sealed Moonscale Pact with Vespera for ${price}g! (+12 Rep)` };
  }
  if (action === 'counter') {
    const c = VESPERA_COUNTERS[ext.mj65.vesperaStep % VESPERA_COUNTERS.length];
    ext.mj65.vesperaStep = Math.min(3, ext.mj65.vesperaStep + 1);
    if (ext.mj65.vesperaStep >= 3) {
      if (gold < c) return { ok: false, goldDelta: 0, repDelta: 0, msg: `Counter agreed at ${c}g — earn ${c - gold}g more.` };
      ext.mj65.vesperaBond = true;
      ext.mj65.vesperaMood = 2;
      return { ok: true, goldDelta: -c, repDelta: 16, msg: `Sharp bargaining! Vespera accepted ${c}g counter-offer (+16 Rep).` };
    }
    ext.mj65.vesperaMood = ext.mj65.vesperaStep === 1 ? 1 : 2;
    const nextAsk = VESPERA_OFFERS[ext.mj65.vesperaStep];
    return { ok: true, goldDelta: 0, repDelta: 0, msg: `Countered at ${c}g. Vespera counters back at ${nextAsk}g.` };
  }
  // sweeten with velvet silk etiquette
  ext.mj65.vesperaMood = 2;
  ext.mj65.vesperaStep = 3;
  return { ok: true, goldDelta: -20, repDelta: 4, msg: 'Presented caravan tea & seal sample (-20g). Vespera drops final terms to 142g!' };
}

export function getStoryJournalSummary(ext: StoryExtensionState, clearedCount: number, aeonCount: number, charterCount: number) {
  const seals = ext.mj65.mnemosSeals.filter(Boolean).length;
  const caps = ext.mj65.triseraCaptures.filter(Boolean).length;
  const refs = ext.mj65.reflectionsCleared.filter(Boolean).length;
  return {
    spirit: ext.mj50,
    arcs: [
      { id: 'mj58', title: 'Ch.2 Velisport Harbor & Flame Prism', done: ext.mj58.done, progress: `${ext.mj58.warrants}/2 Warrants · ${ext.mj58.targets}/2 Targets · ${ext.mj58.beaconLit ? 'Beacon Lit' : 'Harbor'}` },
      { id: 'mj59', title: 'Ch.5 Copperreach Foundry & Iron Siege', done: ext.mj59.done, progress: `${ext.mj59.drill ? 'Drill ✓' : 'Drill ○'} · Banner: ${ext.mj59.choice} · ${ext.mj59.siege ? 'Siege Won' : 'Foundry'}` },
      { id: 'mj60', title: 'Ch.8 Glass Desert Mirage & Regent', done: ext.mj60.done, progress: `Pylons ${ext.mj60.pylons}/3 · ${ext.mj60.stormSurvived ? 'Squall ✓' : 'Storm'} · ${ext.mj60.regent ? 'Regent Fallen' : 'Active'}` },
      { id: 'mj61', title: 'Ch.11 Wayheart Skyway & Ember Caravan', done: ext.mj61.done && ext.mj63.fractureCleared, progress: `Runes ${ext.mj61.runes}/3 · Rails ${ext.mj61.switches}/3 · Couplers ${ext.mj63.couplers}/2 · Water ${ext.mj63.water}/3` },
      { id: 'mj64', title: 'Ch.9–11 Last Charter & Sovereign', done: ext.mj64.done, progress: `Peaks ${ext.mj64.peaks}/3 · Aurora ${ext.mj64.auroraSolved ? '✓' : `${ext.mj64.auroraStep}/4`} · Sigils ${ext.mj64.sigils}/4` },
      { id: 'mj65', title: 'Elective Aeons, Vespera, Mnemos & Trisera', done: ext.mj65.vesperaBond && seals === 6 && caps === 12 && refs === 8, progress: `Vespera ${ext.mj65.vesperaBond ? '✓' : '○'} · Mnemos ${seals}/6 · Trisera ${caps}/12 · Duels ${refs}/8` },
    ],
    endingReady: ext.mj64.done || (clearedCount >= 50 && aeonCount >= 6 && charterCount >= 10),
  };
}
