/**
 * Story-woven Digital & Analog Electronics Lessons + Interactive Bench Evaluators
 * for all 16 Wonderland (1865) & Through the Looking-Glass (1871) characters.
 *
 * Every lesson teaches:
 *   1) Authentic Lewis Carroll story context & character voice
 *   2) Meaningful in-game mechanics (controls, doors, Redstone, Robot Odyssey chips)
 *   3) Real Digital Electronics / Logic Gates OR Analog Electronics / Analog Logic
 *   4) A live, interactive hands-on bench challenge verified with pure math/logic
 */

import type { LogicGateType } from './redstoneLogic';
import type { WonderlandCharacterId } from './wonderlandCharacters';

export type LogicLabCircuitId =
  | 'gates'
  | 'demorgan'
  | 'flipflops'
  | 'adder'
  | 'rps'
  | 'serial'
  | 'flappy'
  | 'connect4'
  | 'paint'
  | 'qr'
  | 'tetris'
  | 'pacman';

export type BenchDomain = 'digital' | 'analog';

export interface AnalogSliderSpec {
  key: 'p1' | 'p2';
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  defaultVal: number;
}

export interface WonderlandLessonSpec {
  charId: WonderlandCharacterId;
  domain: BenchDomain;
  title: string;
  icOrLaw: string;
  equation: string;
  redstoneAnalog: string;
  gameplayTip: string;
  storyLessonLine: string;
  challengePrompt: string;
  masteryReply: string;
  labCircuitId: LogicLabCircuitId;
  labGateType?: LogicGateType;
  digitalMode?:
    | 'NOT'
    | 'AND'
    | 'OR'
    | 'XOR'
    | 'NAND'
    | 'NOR'
    | 'HALF_ADDER_CARRY'
    | 'D_FLIPFLOP'
    | 'SR_LATCH';
  analogMode?:
    | 'RC_CLOCK'
    | 'TTL_THRESHOLD'
    | 'VOLTAGE_DIVIDER'
    | 'RIPPLE_FILTER'
    | 'FEEDBACK_GAIN'
    | 'SCHMITT_HYSTERESIS'
    | 'OPAMP_COMPARATOR';
  defaultA?: boolean;
  defaultB?: boolean;
  sliders?: [AnalogSliderSpec, AnalogSliderSpec?];
}

export interface WonderlandBenchState {
  a: boolean;
  b: boolean;
  q: boolean;
  clockEdges: number;
  p1: number;
  p2: number;
}

export interface WonderlandBenchEval {
  outputLabel: string;
  numericValue: number;
  normalizedRatio: number; // 0..1 for visual bar
  secondaryText: string;
  curvePoints: number[]; // normalized 0..1 sample points for mini SVG curve
  solved: boolean;
  digitalOut?: boolean;
  truthRows?: Array<{ a: number; b?: number; out: number; active: boolean }>;
}

export const WONDERLAND_LESSONS: Record<WonderlandCharacterId, WonderlandLessonSpec> = {
  // =========================================================================
  // BOOK 1: ALICE'S ADVENTURES IN WONDERLAND (1865)
  // =========================================================================
  white_rabbit: {
    charId: 'white_rabbit',
    domain: 'analog',
    title: 'RC Timing & Clock Pulse',
    icOrLaw: 'NE555 / RC Time Constant',
    equation: 'τ = R × C  (1 kΩ × 1000 µF = 1 s)',
    redstoneAnalog: 'Repeater Delay Chain (1–4 redstone ticks each)',
    gameplayTip:
      'Fall down the Rabbit Hole at (7,-2) or adjust the top-bar tick rate (2Hz–20Hz / +1t) to step clocked circuits in slow motion.',
    storyLessonLine:
      '"Butter ruined my gears because watches aren’t magic — they run on an RC time constant! Multiply Resistance (R) by Capacitance (C) so τ lands right on 1.0 second per tick, or I’ll keep arriving two days late for the Duchess!"',
    challengePrompt: 'Tune R (kΩ) and C (µF) so τ = R·C falls between 0.80 s and 1.20 s (1 Hz heartbeat).',
    masteryReply:
      '"Tick! Tock! Right on the Duchess’s second! My ears and whiskers — a smooth 1-second RC clock saves me from losing my head AND paces your Redstone repeaters!"',
    labCircuitId: 'flipflops',
    analogMode: 'RC_CLOCK',
    sliders: [
      { key: 'p1', label: 'Resistance R', unit: 'kΩ', min: 2, max: 20, step: 1, defaultVal: 5 },
      { key: 'p2', label: 'Capacitance C', unit: 'µF', min: 20, max: 200, step: 10, defaultVal: 60 },
    ],
  },
  alice: {
    charId: 'alice',
    domain: 'analog',
    title: 'Analog Voltage → Digital Logic Level',
    icOrLaw: 'TTL 5V / CMOS Thresholds & ADC',
    equation: 'LOW ≤ 0.8V  |  HIGH ≥ 2.0V  |  MC = ⌊Vin/5 × 15⌋',
    redstoneAnalog: 'Redstone Signal Strength (0..15 discrete steps)',
    gameplayTip:
      'Move with WASD, switch views (1st / 3rd / Orbit), click characters to speak, and use Drink Me (0.45x) / Eat Me (1.65x) to pass Keyhole Doors.',
    storyLessonLine:
      '"Growing tall and shrinking small feels awfully like turning a continuous dial into discrete steps! In electronics, voltage is analog (any height from 0V to 5V), while digital logic snaps it cleanly into LOW (0) or HIGH (1) — just like Redstone power 0 through 15!"',
    challengePrompt: 'Raise Vin above 2.0V (TTL HIGH) and below 4.6V (safe margin) so Alice stands in a crisp logic-1 zone.',
    masteryReply:
      '"Oh, how wonderfully clear! Just like knowing which side of the table I belong on — anything at or above 2.0V counts cleanly as logic HIGH (1), with noise margin to spare!"',
    labCircuitId: 'flappy',
    analogMode: 'TTL_THRESHOLD',
    sliders: [
      { key: 'p1', label: 'Input Voltage Vin', unit: 'V', min: 0, max: 5, step: 0.1, defaultVal: 0.9 },
    ],
  },
  caterpillar: {
    charId: 'caterpillar',
    domain: 'analog',
    title: 'Resistive Voltage Divider',
    icOrLaw: 'Ohm’s Law Divider Network',
    equation: 'Vout = Vin × R2 / (R1 + R2)',
    redstoneAnalog: 'Comparator Subtract Mode / Weighted Hopper Readout',
    gameplayTip:
      'Shrink to 0.45x (right mushroom side or Drink Me) to slip through magenta Keyhole Doors in the Y=-12 Underworld.',
    storyLessonLine:
      '"(Puffs hookah slowly.) One side taller, one side shorter — that is simply a Voltage Divider. Fix R1 at 5 kΩ on top and tune R2 below it. Drop Vout into the sweet spot to fit through the Keyhole."',
    challengePrompt: 'With Vin = 5.0V and R1 = 5 kΩ, tune R2 so Vout lands between 1.50V and 2.20V (Keyhole Shrink Band).',
    masteryReply:
      '"Hmph. Good. You kept your temper and balanced the ratio. Two resistors split any analog voltage cleanly — just like the two halves of my mushroom."',
    labCircuitId: 'paint',
    analogMode: 'VOLTAGE_DIVIDER',
    sliders: [
      { key: 'p1', label: 'Bottom Resistor R2', unit: 'kΩ', min: 1, max: 12, step: 0.5, defaultVal: 7 },
    ],
  },
  cheshire_cat: {
    charId: 'cheshire_cat',
    domain: 'digital',
    title: 'NOT Gate (Inverter) & Active-Low',
    icOrLaw: '74LS04 Hex Inverter',
    equation: 'Y = ¬A  (Inverted Boolean)',
    redstoneAnalog: 'Redstone Torch mounted on the side of an input block',
    gameplayTip:
      'Press [E] or click characters/objects to interact. Redstone torches invert signals — powering the block turns the torch OFF!',
    storyLessonLine:
      '"A dog growls when angry; I growl when pleased. That, curious traveler, is a NOT gate — whatever you put in, the opposite grins back! Watch my body vanish (A = 0) while my pure grin stays luminous (Y = 1)."',
    challengePrompt: 'Set A = 0 (Cat body vanished) so the Inverter output Y = ¬A turns HIGH (1, Grin Only).',
    masteryReply:
      '"Purrfectly inverted! Active-low signals power half the real world — a Reset pin or a torch inverter stays HIGH precisely when its input is LOW."',
    labCircuitId: 'gates',
    labGateType: 'NOT',
    digitalMode: 'NOT',
    defaultA: true,
    defaultB: false,
  },
  mad_hatter: {
    charId: 'mad_hatter',
    domain: 'digital',
    title: 'D Flip-Flop & Clocked Memory',
    icOrLaw: '74LS74 Dual D Flip-Flop',
    equation: 'Q_next = D  (sampled ONLY on rising CLK ↑)',
    redstoneAnalog: 'Locked Repeater Memory Cell (side-locked by clock)',
    gameplayTip:
      'Clocked flip-flops let machines remember state across ticks! Use +1t in the toolbar to watch latches update edge-by-edge.',
    storyLessonLine:
      '"No room! Clean cup, move down! A D Flip-Flop holds your old teacup steady until the clock strikes rising-edge — ONLY when CLK ↑ ticks do we copy D into Q and shift seats around six o’clock!"',
    challengePrompt: 'Set D = 1 (new cup ready) and pulse CLK ↑ at least once so Q latches HIGH (1).',
    masteryReply:
      '"Clean cup! Move down! You just built 1 bit of sequential memory — every CPU register, shift ring, and my eternal tea-table runs on D Flip-Flops!"',
    labCircuitId: 'flipflops',
    digitalMode: 'D_FLIPFLOP',
    defaultA: false,
    defaultB: false,
  },
  march_hare: {
    charId: 'march_hare',
    domain: 'digital',
    title: 'Half Adder & Binary Carry',
    icOrLaw: '74LS83 / XOR + AND Half Adder',
    equation: 'Sum = A ⊕ B   |   Carry = A · B',
    redstoneAnalog: 'Two-input XOR bridge + side AND carry line',
    gameplayTip:
      'Open the Redstone Editor or the 3-Bit Adder in the Logic Lab to chain half/full adders into full arithmetic units.',
    storyLessonLine:
      '"Have some binary! Well, there isn’t any butter left — we smeared it on the watch! Adding 1 + 1 in binary gives Sum = 0 and Carry = 1 (that’s 10₂, or decimal 2!). Make both bits jump!"',
    challengePrompt: 'Turn ON both A = 1 and B = 1 to trigger Carry = 1 (1 + 1 = 10₂).',
    masteryReply:
      '"It was the BEST carry bit, you know! Chain a Sum XOR and Carry AND across three bits and your Redstone computer adds real numbers!"',
    labCircuitId: 'adder',
    digitalMode: 'HALF_ADDER_CARRY',
    defaultA: true,
    defaultB: false,
  },
  dormouse: {
    charId: 'dormouse',
    domain: 'digital',
    title: 'SR Latch & Contact Debouncing',
    icOrLaw: '74LS00 Cross-Coupled SR Latch',
    equation: 'Q = S + (¬R · Q_prev)   (Forbid S=R=1)',
    redstoneAnalog: 'Two cross-coupled Redstone torches (RS NOR Latch)',
    gameplayTip:
      'Use an SR Latch whenever a brief pressure-plate or button tap must keep a door open until a separate Reset button fires.',
    storyLessonLine:
      '"(Yawns in teapot.) Real buttons bounce — chatter-chatter-chatter! Pinching me once sets S = 1 and latches me awake (Q = 1). Even if you stop pinching (S = 0, R = 0), I remember... unless Reset sends me right back to sleep!"',
    challengePrompt: 'Pulse Set (S = 1, R = 0) so the SR Latch locks Q = 1 (Dormouse awake and reciting).',
    masteryReply:
      '"Once upon a time... Q stayed latched at 1! Cross-coupled gates hold memory without a clock AND kill noisy switch bounce dead!"',
    labCircuitId: 'flipflops',
    digitalMode: 'SR_LATCH',
    defaultA: false,
    defaultB: false,
  },
  queen_of_hearts: {
    charId: 'queen_of_hearts',
    domain: 'digital',
    title: 'AND Gate & Safety Interlocks',
    icOrLaw: '74LS08 Quad 2-Input AND',
    equation: 'Y = A · B  (Both required)',
    redstoneAnalog: 'Two torches inverting into a shared wire + output torch',
    gameplayTip:
      'Many Overworld district task gates require an AND condition — complete both prerequisites to unlock the pathway!',
    storyLessonLine:
      '"Sentence first — logic afterwards! NO, silence! The croquet court gate is an AND interlock: A (Roses painted red) AND B (Croquet mallet ready) must BOTH be HIGH before Y = 1 opens the hedge — or off with their heads!"',
    challengePrompt: 'Set BOTH A = 1 AND B = 1 so the AND interlock opens the gate (Y = 1).',
    masteryReply:
      '"Splendid discipline! An AND gate stays strictly 0 whenever even one condition fails — essential for safety interlocks and address decoding!"',
    labCircuitId: 'gates',
    labGateType: 'AND',
    digitalMode: 'AND',
    defaultA: true,
    defaultB: false,
  },
  mock_turtle: {
    charId: 'mock_turtle',
    domain: 'analog',
    title: 'Diode Rectifier & Ripple Filter',
    icOrLaw: 'Full-Wave Bridge + Capacitor Filter',
    equation: 'V_ripple ≈ I_load / (2 · f · C)',
    redstoneAnalog: 'Repeater Pulse Extender smoothing flickering torches',
    gameplayTip:
      'Smooth pulsing clock signals into steady power lines with pulse extenders when driving doors, lamps, or sound blocks.',
    storyLessonLine:
      '"(Sobs over tidal waves.) My sea-school master called AC waves Distraction — they ripple up and down forever! A Diode Rectifier flips negative troughs upward, and a big filter capacitor C smooths them into calm DC soup!"',
    challengePrompt: 'Increase filter capacitor C (µF) and/or load R (kΩ) so ripple drops below 0.50V (calm DC).',
    masteryReply:
      '"Beau-ootiful smooth DC! Larger C holds charge between wave peaks — the heart of every power supply converting wall AC into steady 5V digital logic!"',
    labCircuitId: 'flappy',
    analogMode: 'RIPPLE_FILTER',
    sliders: [
      { key: 'p1', label: 'Filter Cap C', unit: 'µF', min: 10, max: 200, step: 10, defaultVal: 20 },
      { key: 'p2', label: 'Load Resistance R', unit: 'kΩ', min: 1, max: 10, step: 1, defaultVal: 2 },
    ],
  },

  // =========================================================================
  // BOOK 2: THROUGH THE LOOKING-GLASS (1871)
  // =========================================================================
  red_queen: {
    charId: 'red_queen',
    domain: 'analog',
    title: 'Closed-Loop Analog Feedback (PID)',
    icOrLaw: 'Op-Amp / Proportional Feedback Loop',
    equation: 'Error = 1 / (1 + K)  (Higher K lowers drag error)',
    redstoneAnalog: 'Comparator Loop comparing target chest fullness to current',
    gameplayTip:
      'Watch robot sensor feedback loops inside the Apple //e Robot Odyssey district — closed-loop steering beats blind timing!',
    storyLessonLine:
      '"Faster! Faster! It takes all the running you can do just to hold zero error against drag! In analog control, a feedback loop measures output against target and amplifies the difference by gain K."',
    challengePrompt: 'Raise loop gain K (0.5–12) so steady-state tracking error drops to 12% or lower.',
    masteryReply:
      '"Curtsey! Now you’re holding your exact tree on the chessboard! High loop gain crushes disturbances — the secret behind op-amps, cruise control, and self-balancing robots."',
    labCircuitId: 'paint',
    analogMode: 'FEEDBACK_GAIN',
    sliders: [
      { key: 'p1', label: 'Feedback Gain K', unit: '×', min: 0.5, max: 12, step: 0.5, defaultVal: 1.5 },
    ],
  },
  white_queen: {
    charId: 'white_queen',
    domain: 'digital',
    title: 'XOR Gate & Parity Checking',
    icOrLaw: '74LS86 Quad 2-Input XOR',
    equation: 'Y = A ⊕ B = (A · ¬B) + (¬A · B)',
    redstoneAnalog: 'Two Comparators subtracting side-by-side inputs',
    gameplayTip:
      'Use XOR gates for Minecraft two-way stair light switches and Robot Odyssey parity/difference detectors.',
    storyLessonLine:
      '"Through the Looking-Glass, things only match when they disagree! An XOR gate outputs HIGH (1) ONLY when A and B are DIFFERENT — that’s how computers detect single-bit errors and toggle hallway lights from either end!"',
    challengePrompt: 'Set A and B to opposite values (A ≠ B) so XOR outputs HIGH (1).',
    masteryReply:
      '"Oh, marvelous! You believed an impossible difference! XOR is the soul of parity checks, binary addition, and reversible light switches."',
    labCircuitId: 'gates',
    labGateType: 'XOR',
    digitalMode: 'XOR',
    defaultA: true,
    defaultB: true,
  },
  humpty_dumpty: {
    charId: 'humpty_dumpty',
    domain: 'analog',
    title: 'Schmitt Trigger Hysteresis',
    icOrLaw: '74LS14 Schmitt Inverter (Dual Threshold)',
    equation: 'ΔV_hyst = V_UT − V_LT  (Rejects noise < ΔV/2)',
    redstoneAnalog: 'Dual-comparator latch preventing flicker near threshold',
    gameplayTip:
      'Whenever a daylight sensor or pressure signal hovers right near a threshold, hysteresis stops doors and lamps from rapidly chattering!',
    storyLessonLine:
      '"A single switching threshold makes an egg wobble wildly on a narrow wall whenever wind noise hits ±0.5V! Give me a Schmitt Trigger with SEPARATE upper (V_UT) and lower (V_LT) thresholds — there’s glory for you!"',
    challengePrompt: 'Widen hysteresis ΔV (V_UT − V_LT) to at least 1.20V so ±0.5V wall noise cannot flip the output.',
    masteryReply:
      '"Impenetrability! No mere breeze can rattle me now. Schmitt Triggers square up messy analog sensor signals cleanly for digital chips!"',
    labCircuitId: 'gates',
    labGateType: 'NOT',
    analogMode: 'SCHMITT_HYSTERESIS',
    sliders: [
      { key: 'p1', label: 'Upper Threshold V_UT', unit: 'V', min: 2.2, max: 4.5, step: 0.1, defaultVal: 2.7 },
      { key: 'p2', label: 'Lower Threshold V_LT', unit: 'V', min: 0.5, max: 2.4, step: 0.1, defaultVal: 2.2 },
    ],
  },
  tweedledum: {
    charId: 'tweedledum',
    domain: 'digital',
    title: 'OR Gate & Multi-Trigger Wiring',
    icOrLaw: '74LS32 Quad 2-Input OR',
    equation: 'Y = A + B  (Either or both)',
    redstoneAnalog: 'Two Redstone dust lines joining into one bus (diode/repeater isolated)',
    gameplayTip:
      'Wire a pressure plate OR a lever OR a stone button into an OR bus so any one trigger operates your piston door.',
    storyLessonLine:
      '"If you think this door runs on only one switch, nohow! An OR gate fires Y = 1 if A is pressed, OR B is pressed, OR both of us shout at once over our nice new rattle!"',
    challengePrompt: 'Turn ON either A, B, or both so the OR output sounds HIGH (1).',
    masteryReply:
      '"Hooray — nohow you can miss it! Always isolate parallel lines with diodes or repeaters so back-feed doesn’t spoil your circuit like a broken rattle."',
    labCircuitId: 'gates',
    labGateType: 'OR',
    digitalMode: 'OR',
    defaultA: false,
    defaultB: false,
  },
  tweedledee: {
    charId: 'tweedledee',
    domain: 'digital',
    title: 'De Morgan’s Law & NOR Duality',
    icOrLaw: '74LS02 Quad NOR · De Morgan Theorem',
    equation: '¬(A + B) = ¬A · ¬B',
    redstoneAnalog: 'Two dust inputs into one block holding a single Redstone Torch',
    gameplayTip:
      'Open De Morgan & MUX in the Logic Lab to see how every AND/OR/XOR chip reduces to universal NAND or NOR gates in Robot Odyssey.',
    storyLessonLine:
      '"Contrariwise! NOT-(A OR B) equals (NOT-A) AND (NOT-B)! That’s logic! A NOR gate only outputs 1 when BOTH inputs stay LOW — proving two opposite viewpoints describe the exact same circuit!"',
    challengePrompt: 'Make NOR output HIGH (1) by setting BOTH A = 0 and B = 0 (neither input active).',
    masteryReply:
      '"Contrariwise confirmed! With De Morgan’s Law you can swap AND↔OR freely by pushing bubbles (NOTs) through any schematic!"',
    labCircuitId: 'demorgan',
    labGateType: 'NOR',
    digitalMode: 'NOR',
    defaultA: true,
    defaultB: false,
  },
  white_knight: {
    charId: 'white_knight',
    domain: 'analog',
    title: 'Op-Amp Comparator (Analog → Digital)',
    icOrLaw: 'LM358 / LM393 Open-Collector Comparator',
    equation: 'Vout = 5V if (V_sensor > V_ref) else 0V',
    redstoneAnalog: 'Minecraft Comparator in Compare Mode (rear ≥ side)',
    gameplayTip:
      'Comparators bridge analog sensors (daylight, furnace fill, chest weight) into crisp digital gates — and solving this equips the Vorpal Blade!',
    storyLessonLine:
      '"It’s my own invention! My sensor measures the Jabberwock’s heat at V_sensor = 3.4V. Set the reference voltage V_ref safely below 3.4V (above 1.8V so stray sparks don’t trip it), and the Op-Amp Comparator fires a clean 5V Vorpal alert!"',
    challengePrompt: 'Set reference V_ref between 1.8V and 3.2V so V_sensor (3.4V) trips the comparator cleanly.',
    masteryReply:
      '"Oh, wonderful! Take this keen Vorpal Blade into Room (-1,0) West of the hall — now you know how every real sensor speaks digital 1s and 0s!"',
    labCircuitId: 'serial',
    analogMode: 'OPAMP_COMPARATOR',
    sliders: [
      { key: 'p1', label: 'Reference V_ref', unit: 'V', min: 0.5, max: 4.8, step: 0.1, defaultVal: 4.1 },
    ],
  },
  jabberwock: {
    charId: 'jabberwock',
    domain: 'digital',
    title: 'Universal NAND Gate (Complete Logic)',
    icOrLaw: '74LS00 Quad 2-Input NAND',
    equation: 'Y = ¬(A · B)  (Universal: builds ALL gates!)',
    redstoneAnalog: 'Two parallel Redstone torches feeding one shared wire (Wired-OR of NOTs)',
    gameplayTip:
      'Every digital gate in Minecraft, Robot Odyssey, and real silicon chips (CPU, RAM, ALU) can be built using nothing but NAND gates!',
    storyLessonLine:
      '"*Whiffle-burble!* ’Twas brillig, and my guard is a single 74LS00 NAND gate! My shield stays UP (Y = 1) unless BOTH inputs strike together — A (Vorpal Blade ready) AND B (True Aim) pull Y LOW (0) with a snicker-snack!"',
    challengePrompt: 'Set BOTH A = 1 AND B = 1 so NAND drops LOW (0) and breaks the Jabberwock’s shield!',
    masteryReply:
      '"SNICKER-SNACK! Callooh! Callay! You proved NAND is FALSE only when all inputs are TRUE — and because NAND is functionally complete, you now hold the keys to every computer ever built!"',
    labCircuitId: 'gates',
    labGateType: 'NAND',
    digitalMode: 'NAND',
    defaultA: true,
    defaultB: false,
  },
};

export function createDefaultBenchState(charId: WonderlandCharacterId): WonderlandBenchState {
  const spec = WONDERLAND_LESSONS[charId];
  return {
    a: spec.defaultA ?? false,
    b: spec.defaultB ?? false,
    q: false,
    clockEdges: 0,
    p1: spec.sliders?.[0]?.defaultVal ?? 0,
    p2: spec.sliders?.[1]?.defaultVal ?? 0,
  };
}

export function evaluateWonderlandBench(
  charId: WonderlandCharacterId,
  bench: WonderlandBenchState
): WonderlandBenchEval {
  const spec = WONDERLAND_LESSONS[charId];

  if (spec.domain === 'digital') {
    const a = bench.a;
    const b = bench.b;
    let out = false;
    let solved = false;
    let secondaryText = '';
    let truthRows: WonderlandBenchEval['truthRows'] = [];

    switch (spec.digitalMode) {
      case 'NOT':
        out = !a;
        solved = !a && out;
        secondaryText = a ? 'Body visible (A=1) → Grin gate OFF (0)' : 'Body vanished (A=0) → Grin gate HIGH (1)';
        truthRows = [
          { a: 0, out: 1, active: !a },
          { a: 1, out: 0, active: a },
        ];
        break;
      case 'AND':
        out = a && b;
        solved = out;
        secondaryText = out ? 'Both prerequisites HIGH → Gate open!' : 'Need BOTH A=1 and B=1.';
        truthRows = [
          { a: 0, b: 0, out: 0, active: !a && !b },
          { a: 0, b: 1, out: 0, active: !a && b },
          { a: 1, b: 0, out: 0, active: a && !b },
          { a: 1, b: 1, out: 1, active: a && b },
        ];
        break;
      case 'OR':
        out = a || b;
        solved = out;
        secondaryText = out ? 'Signal triggered → Rattle alarm HIGH!' : 'Turn ON either A or B (or both).';
        truthRows = [
          { a: 0, b: 0, out: 0, active: !a && !b },
          { a: 0, b: 1, out: 1, active: !a && b },
          { a: 1, b: 0, out: 1, active: a && !b },
          { a: 1, b: 1, out: 1, active: a && b },
        ];
        break;
      case 'XOR':
        out = a !== b;
        solved = out;
        secondaryText = out ? 'Inputs differ → Parity pin HIGH (1)!' : 'Match gives 0 — make A and B opposite.';
        truthRows = [
          { a: 0, b: 0, out: 0, active: !a && !b },
          { a: 0, b: 1, out: 1, active: !a && b },
          { a: 1, b: 0, out: 1, active: a && !b },
          { a: 1, b: 1, out: 0, active: a && b },
        ];
        break;
      case 'NAND':
        out = !(a && b);
        solved = a && b && !out;
        secondaryText = solved ? 'Shield dropped (Y=0) → SNICKER-SNACK!' : 'Shield holds (Y=1) until BOTH A=1 and B=1.';
        truthRows = [
          { a: 0, b: 0, out: 1, active: !a && !b },
          { a: 0, b: 1, out: 1, active: !a && b },
          { a: 1, b: 0, out: 1, active: a && !b },
          { a: 1, b: 1, out: 0, active: a && b },
        ];
        break;
      case 'NOR':
        out = !(a || b);
        solved = out;
        secondaryText = out ? '¬(0+0) = ¬0·¬0 = 1 → Contrariwise proved!' : 'Set BOTH A=0 and B=0 for NOR=1.';
        truthRows = [
          { a: 0, b: 0, out: 1, active: !a && !b },
          { a: 0, b: 1, out: 0, active: !a && b },
          { a: 1, b: 0, out: 0, active: a && !b },
          { a: 1, b: 1, out: 0, active: a && b },
        ];
        break;
      case 'HALF_ADDER_CARRY': {
        const sum = a !== b;
        const carry = a && b;
        out = carry;
        solved = carry;
        secondaryText = `Sum=${sum ? 1 : 0}, Carry=${carry ? 1 : 0}  (${a ? 1 : 0}+${b ? 1 : 0}=${carry ? '1' : ''}${sum ? '1' : '0'}₂)`;
        truthRows = [
          { a: 0, b: 0, out: 0, active: !a && !b },
          { a: 0, b: 1, out: 0, active: !a && b },
          { a: 1, b: 0, out: 0, active: a && !b },
          { a: 1, b: 1, out: 1, active: a && b },
        ];
        break;
      }
      case 'D_FLIPFLOP':
        out = bench.q;
        solved = bench.q && bench.clockEdges > 0;
        secondaryText = `D=${a ? 1 : 0} | Q=${bench.q ? 1 : 0} | Clock edges: ${bench.clockEdges}`;
        break;
      case 'SR_LATCH': {
        const invalid = a && b;
        out = invalid ? false : bench.q;
        solved = !invalid && bench.q;
        secondaryText = invalid
          ? 'Forbidden state S=1, R=1! Drop Reset (R=0).'
          : `S=${a ? 1 : 0}, R=${b ? 1 : 0} → Latched Q=${bench.q ? 1 : 0}`;
        break;
      }
    }

    return {
      outputLabel: `Y = ${out ? '1 (5V HIGH)' : '0 (0V LOW)'}`,
      numericValue: out ? 1 : 0,
      normalizedRatio: out ? 1 : 0,
      secondaryText,
      curvePoints: out ? [0, 0, 1, 1, 1, 1, 1, 1] : [0, 0, 0, 0, 0, 0, 0, 0],
      solved,
      digitalOut: out,
      truthRows,
    };
  }

  // Analog electronics evaluators
  switch (spec.analogMode) {
    case 'RC_CLOCK': {
      const rK = bench.p1;
      const cUf = bench.p2;
      const tauSec = (rK * cUf) / 1000; // kΩ * µF = ms -> /1000 = s
      const solved = tauSec >= 0.8 && tauSec <= 1.2;
      const curve = Array.from({ length: 12 }, (_, i) => {
        const t = (i / 11) * 3.0;
        return 1 - Math.exp(-t / Math.max(0.05, tauSec));
      });
      return {
        outputLabel: `τ = ${tauSec.toFixed(2)} s`,
        numericValue: tauSec,
        normalizedRatio: Math.max(0, Math.min(1, tauSec / 2.0)),
        secondaryText: solved
          ? `63.2% charged at ${tauSec.toFixed(2)}s — 1 Hz watch locked!`
          : `Target 0.80–1.20s (R×C/1000). Currently ${tauSec < 0.8 ? 'too fast' : 'too slow'}.`,
        curvePoints: curve,
        solved,
      };
    }
    case 'TTL_THRESHOLD': {
      const vin = bench.p1;
      const mcPower = Math.max(0, Math.min(15, Math.floor((vin / 5) * 15)));
      const zone = vin <= 0.8 ? 'LOW (0)' : vin >= 2.0 ? 'HIGH (1)' : 'Indeterminate!';
      const solved = vin >= 2.0 && vin <= 4.6;
      const curve = Array.from({ length: 12 }, (_, i) => {
        const x = i / 11;
        return x * (vin / 5);
      });
      return {
        outputLabel: `${vin.toFixed(1)}V → ${zone}`,
        numericValue: vin,
        normalizedRatio: vin / 5,
        secondaryText: `Redstone Strength: ${mcPower}/15 · ${solved ? 'Valid noise-safe HIGH!' : 'Aim 2.0V–4.6V.'}`,
        curvePoints: curve,
        solved,
      };
    }
    case 'VOLTAGE_DIVIDER': {
      const r1 = 5;
      const r2 = bench.p1;
      const vout = 5 * (r2 / (r1 + r2));
      const solved = vout >= 1.5 && vout <= 2.2;
      const curve = Array.from({ length: 12 }, (_, i) => {
        const rr = 1 + (i / 11) * 11;
        return rr / (r1 + rr);
      });
      return {
        outputLabel: `Vout = ${vout.toFixed(2)} V`,
        numericValue: vout,
        normalizedRatio: vout / 5,
        secondaryText: solved
          ? 'Keyhole shrink band hit (1.50–2.20V)!'
          : `R1=5kΩ, R2=${r2.toFixed(1)}kΩ → need 1.50–2.20V.`,
        curvePoints: curve,
        solved,
      };
    }
    case 'RIPPLE_FILTER': {
      const cUf = bench.p1;
      const rK = bench.p2;
      const iMa = 5 / rK; // mA
      // Full-wave 60Hz ripple approximation Vpp = I / (2*f*C)
      const rippleV = Math.min(4.5, (iMa / (120 * Math.max(10, cUf))) * 1000 * 0.48);
      const solved = rippleV < 0.5;
      const curve = Array.from({ length: 12 }, (_, i) => {
        const saw = 1 - ((i % 4) / 3) * (rippleV / 4.5);
        return Math.max(0.1, Math.min(1, saw));
      });
      return {
        outputLabel: `V_ripple ≈ ${rippleV.toFixed(2)} Vpp`,
        numericValue: rippleV,
        normalizedRatio: Math.max(0, Math.min(1, 1 - rippleV / 3.0)),
        secondaryText: solved ? 'Smooth DC soup (< 0.50 Vpp)!' : 'Raise C or load R to lower ripple below 0.50 Vpp.',
        curvePoints: curve,
        solved,
      };
    }
    case 'FEEDBACK_GAIN': {
      const gain = bench.p1;
      const errPct = (1 / (1 + gain)) * 100;
      const solved = errPct <= 12.0;
      const curve = Array.from({ length: 12 }, (_, i) => {
        const k = 0.5 + (i / 11) * 11.5;
        return 1 / (1 + k);
      });
      return {
        outputLabel: `Error = ${errPct.toFixed(1)}%`,
        numericValue: errPct,
        normalizedRatio: Math.max(0, Math.min(1, 1 - errPct / 65)),
        secondaryText: solved ? 'Steady-state error ≤ 12% — locked!' : 'Increase feedback gain K until error ≤ 12%.',
        curvePoints: curve,
        solved,
      };
    }
    case 'SCHMITT_HYSTERESIS': {
      const vut = bench.p1;
      const vlt = bench.p2;
      const band = vut - vlt;
      const solved = band >= 1.2;
      const curve = [0, 0.2, 0.5, 0.8, 1, 1, 0.8, 0.5, 0.2, 0, 0, 0].map((v, i) =>
        i < 5 ? (v >= vut / 5 ? 1 : 0.15) : v <= vlt / 5 ? 0.15 : 1
      );
      return {
        outputLabel: `ΔV = ${band.toFixed(2)} V`,
        numericValue: band,
        normalizedRatio: Math.max(0, Math.min(1, band / 2.5)),
        secondaryText: solved
          ? 'Noise-immune band (≥ 1.20V) rejects wall wobble!'
          : band < 0
            ? 'V_UT must exceed V_LT!'
            : 'Widen V_UT − V_LT to ≥ 1.20V.',
        curvePoints: curve,
        solved,
      };
    }
    case 'OPAMP_COMPARATOR':
    default: {
      const vRef = bench.p1;
      const vSensor = 3.4;
      const fired = vSensor > vRef;
      const solved = vRef >= 1.8 && vRef <= 3.2;
      const curve = Array.from({ length: 12 }, (_, i) => {
        const x = (i / 11) * 5;
        return x > vRef ? 0.95 : 0.08;
      });
      return {
        outputLabel: `OUT = ${fired ? '5V HIGH' : '0V LOW'}`,
        numericValue: vRef,
        normalizedRatio: vRef / 5,
        secondaryText: solved
          ? 'Clean comparator trip! Vorpal Blade armed.'
          : vRef > 3.2
            ? 'V_ref too high — sensor (3.4V) won’t trip cleanly!'
            : 'V_ref too low — false alarms from stray noise (< 1.8V)!',
        curvePoints: curve,
        solved,
      };
    }
  }
}

export function stepDigitalClock(charId: WonderlandCharacterId, bench: WonderlandBenchState): WonderlandBenchState {
  const spec = WONDERLAND_LESSONS[charId];
  const next = { ...bench };
  if (spec.digitalMode === 'D_FLIPFLOP') {
    next.q = bench.a;
    next.clockEdges += 1;
  } else if (spec.digitalMode === 'SR_LATCH') {
    if (bench.a && !bench.b) next.q = true;
    else if (!bench.a && bench.b) next.q = false;
    else if (bench.a && bench.b) next.q = false;
    next.clockEdges += 1;
  }
  return next;
}
