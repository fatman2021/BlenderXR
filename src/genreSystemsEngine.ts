/**
 * Pure Open-World Action-Adventure (BOTW-style) & Linear Story JRPG (FFX-style) Engine.
 * Zero DOM or Three.js dependencies so all simulation mechanics run identically in Node tests and browsers.
 */

import type { SceneDescription3D, SceneObject3D } from './procedural3dSceneBuilder';

// ==================== PART A: BOTW-STYLE OPEN-WORLD & CHEMISTRY ====================

export type ChemMaterial = 'grass' | 'wood' | 'metal' | 'water' | 'ice' | 'stone';
export type ChemElement = 'fire' | 'lightning' | 'wind' | 'frost';

export interface ChemCell {
  id: string;
  label: string;
  material: ChemMaterial;
  burning: boolean;
  electrified: boolean;
  frozen: boolean;
  updraft: boolean;
}

export interface ChemSimResult {
  cells: ChemCell[];
  events: string[];
  chainCount: number;
  gliderLiftM: number;
  raining?: boolean;
  climbGripPct?: number;
}

export function applyRainWeather(inputCells: ChemCell[], raining: boolean): ChemSimResult {
  const cells = inputCells.map((c) => ({ ...c }));
  const events: string[] = [];
  let chainCount = 0;

  if (raining) {
    for (const c of cells) {
      if (c.burning) {
        c.burning = false;
        c.updraft = false;
        chainCount++;
      }
      if (c.material === 'metal' || c.material === 'water') {
        c.electrified = c.electrified; // stays primed for lightning
      }
    }
    events.push(
      chainCount > 0
        ? `Rain extinguished ${chainCount} burning tile(s) and left surfaces slick for climbing.`
        : 'Rain fell — surfaces are wet (climb grip reduced) and conductive chains are primed.'
    );
  } else {
    events.push('Skies cleared — surfaces drying, full climb grip restored.');
  }

  const updraftCount = cells.filter((c) => c.updraft).length;
  return {
    cells,
    events,
    chainCount,
    gliderLiftM: Math.round(updraftCount * 4.5 * 10) / 10,
    raining,
    climbGripPct: raining ? 42 : 100,
  };
}

export interface DivineBeastSpec {
  id: 'vah_ruta' | 'vah_medoh' | 'vah_rudania' | 'vah_naboris' | 'final_trial';
  beastName: string;
  champion: string;
  people: string;
  ability: string;
  kind: 'heal' | 'updraft' | 'shield' | 'offensive_lightning' | 'vehicle';
  description: string;
}

export const DIVINE_BEASTS: DivineBeastSpec[] = [
  { id: 'vah_ruta', beastName: 'Vah Ruta', champion: 'Mipha', people: 'Zora', ability: "Mipha's Grace", kind: 'heal', description: 'Revives and heals Link automatically upon falling.' },
  { id: 'vah_medoh', beastName: 'Vah Medoh', champion: 'Revali', people: 'Rito', ability: "Revali's Gale", kind: 'updraft', description: 'Summons an instant vertical wind updraft for paragliding.' },
  { id: 'vah_rudania', beastName: 'Vah Rudania', champion: 'Daruk', people: 'Goron', ability: "Daruk's Protection", kind: 'shield', description: 'Wraps Link in a damage-reflecting protective barrier.' },
  { id: 'vah_naboris', beastName: 'Vah Naboris', champion: 'Urbosa', people: 'Gerudo', ability: "Urbosa's Fury", kind: 'offensive_lightning', description: 'Unleashes a wide AoE lightning strike (uniquely offensive).' },
  { id: 'final_trial', beastName: 'Final Trial (DLC)', champion: 'Monk Maz Koshia', people: 'Sheikah', ability: 'Master Cycle Zero', kind: 'vehicle', description: 'Combines all four elements beneath the Shrine of Resurrection.' },
];

export const SHRINE_BREAKDOWN = {
  totalShrines: 120,
  runePuzzles: 72,
  combatTrials: 20,
  blessingShrines: 28,
  shrineQuests: 42,
} as const;

export function createChemistrySandboxCells(): ChemCell[] {
  return [
    { id: 'c0', label: 'Dry Grass A', material: 'grass', burning: false, electrified: false, frozen: false, updraft: false },
    { id: 'c1', label: 'Timber Crate', material: 'wood', burning: false, electrified: false, frozen: false, updraft: false },
    { id: 'c2', label: 'Grass Patch B', material: 'grass', burning: false, electrified: false, frozen: false, updraft: false },
    { id: 'c3', label: 'Iron Broadsword', material: 'metal', burning: false, electrified: false, frozen: false, updraft: false },
    { id: 'c4', label: 'Rain Puddle', material: 'water', burning: false, electrified: false, frozen: false, updraft: false },
    { id: 'c5', label: 'Metal Post', material: 'metal', burning: false, electrified: false, frozen: false, updraft: false },
  ];
}

export function applyChemistryImpulse(
  inputCells: ChemCell[],
  targetIdx: number,
  element: ChemElement
): ChemSimResult {
  const cells = inputCells.map((c) => ({ ...c }));
  const events: string[] = [];
  let chainCount = 0;

  if (targetIdx < 0 || targetIdx >= cells.length) {
    return { cells, events: ['Invalid target tile.'], chainCount: 0, gliderLiftM: 0 };
  }

  const target = cells[targetIdx];
  if (element === 'fire') {
    if (target.material === 'grass' || target.material === 'wood') {
      target.burning = true;
      target.updraft = true;
      chainCount++;
      events.push(`${target.label} ignited — rising thermal updraft created.`);
      // Spread fire to adjacent flammable tiles
      for (const delta of [-1, 1]) {
        const nb = cells[targetIdx + delta];
        if (nb && (nb.material === 'grass' || nb.material === 'wood') && !nb.burning) {
          nb.burning = true;
          nb.updraft = true;
          chainCount++;
          events.push(`Fire spread to ${nb.label}.`);
        }
      }
    } else if (target.frozen) {
      target.frozen = false;
      target.material = 'water';
      chainCount++;
      events.push(`${target.label} melted into conductive water.`);
    } else if (target.material === 'water') {
      target.burning = false;
      events.push(`Steam hissed over ${target.label} — fire extinguished.`);
    } else {
      events.push(`${target.label} is non-flammable.`);
    }
  } else if (element === 'lightning') {
    if (target.material === 'metal' || target.material === 'water') {
      // Conduct through connected metal/water chain
      for (let i = 0; i < cells.length; i++) {
        if (cells[i].material === 'metal' || cells[i].material === 'water') {
          cells[i].electrified = true;
          chainCount++;
        }
      }
      events.push(`Lightning arced across ${chainCount} conductive metal/water tiles!`);
    } else {
      events.push(`${target.label} insulated the shock.`);
    }
  } else if (element === 'frost') {
    if (target.material === 'water') {
      target.frozen = true;
      target.electrified = false;
      target.material = 'ice';
      chainCount++;
      events.push(`${target.label} froze into a solid ice platform.`);
    } else if (target.burning) {
      target.burning = false;
      target.updraft = false;
      chainCount++;
      events.push(`Frost quenched flames on ${target.label}.`);
    } else {
      target.frozen = true;
      events.push(`${target.label} chilled with frost.`);
    }
  } else if (element === 'wind') {
    const burningCount = cells.filter((c) => c.burning).length;
    if (burningCount > 0) {
      // Gust pushes flames to the next flammable tile right
      for (let i = cells.length - 2; i >= 0; i--) {
        if (cells[i].burning) {
          const next = cells[i + 1];
          if (next && (next.material === 'grass' || next.material === 'wood')) {
            next.burning = true;
            next.updraft = true;
            chainCount++;
          }
        }
      }
      events.push(`Wind gust pushed fire & amplified thermal glider updraft.`);
    } else {
      events.push(`Wind gust swept across the field (glider tailwind ready).`);
    }
  }

  const updraftCount = cells.filter((c) => c.updraft).length;
  const gliderLiftM = Math.round((updraftCount * 4.5 + (element === 'wind' ? 3.5 : 0)) * 10) / 10;
  return { cells, events, chainCount, gliderLiftM };
}

export interface WeaponGearItem {
  id: string;
  name: string;
  element: 'physical' | 'fire' | 'shock';
  damage: number;
  durability: number;
  maxDurability: number;
}

export interface OpenWorldState {
  hearts: number;
  maxHearts: number;
  staminaRings: number; // 1.0 .. 3.0
  spiritOrbs: number;
  activeWeaponIdx: number;
  weapons: WeaponGearItem[];
  memoriesFound: string[];
  bossAccessibleImmediately: true;
  lastLog: string;
  activeMountId?: 'on_foot' | 'field_steed' | 'climb_harness' | 'gale_glider' | 'sky_airship';
  objectiveDistanceM?: number;
  tutorialComplete?: boolean;
}

export const OPEN_WORLD_MEMORIES: Array<{ id: string; title: string; location: string; summary: string }> = [
  { id: 'mem_courtyard', title: 'Oath at the Courtyard', location: 'Castle Terrace', summary: 'A quiet promise before the crimson sky returned.' },
  { id: 'mem_bridge', title: 'Refuge in the Rain', location: 'Stone Bridge', summary: 'Storm clouds forced two rivals to share shelter.' },
  { id: 'mem_lake', title: 'Mirror of the Lake', location: 'Hylia Overlook', summary: 'Lanterns drifted across still water on the eve of march.' },
  { id: 'mem_woods', title: 'Blade in the Grove', location: 'Ancient Forest', summary: 'A worn sword rested inside a mossy stone plinth.' },
  { id: 'mem_ridge', title: 'Signal at Dusk', location: 'Wind Ridge', summary: 'Smoke columns warned every village simultaneously.' },
  { id: 'mem_gate', title: 'The Last Stand', location: 'Eastern Gate', summary: 'Broken guardians mark where the retreat held firm.' },
  { id: 'mem_daruk', title: "Daruk's Mettle", location: 'Goron City', summary: 'The Goron Champion laughs beside the volcano rim.' },
  { id: 'mem_revali', title: "Revali's Flap", location: 'Rito Village', summary: 'The Rito archer refines his soaring updraft.' },
  { id: 'mem_mipha', title: "Mipha's Grace", location: 'Zora Domain', summary: 'A calm dusk conversation above the reservoir.' },
  { id: 'mem_urbosa', title: "Urbosa's Hand", location: 'Gerudo Canyon', summary: 'Lightning cracks across the desert ridge.' },
  { id: 'mem_resolve', title: 'Resolve and Grief', location: 'Spring of Power', summary: 'An optional, pivotal moment revealing Zelda’s burden.' },
  { id: 'mem_sanctum', title: 'Final Awakening', location: 'Sacred Field', summary: 'The memory of the Shrine of Resurrection.' },
];

export function createOpenWorldState(): OpenWorldState {
  return {
    hearts: 3,
    maxHearts: 3,
    staminaRings: 1.0,
    spiritOrbs: 4,
    activeWeaponIdx: 0,
    weapons: [
      { id: 'w_branch', name: 'Forest Branch', element: 'physical', damage: 6, durability: 2, maxDurability: 2 },
      { id: 'w_flame', name: 'Flameblade', element: 'fire', damage: 24, durability: 4, maxDurability: 4 },
      { id: 'w_spear', name: 'Conductive Spear', element: 'shock', damage: 20, durability: 3, maxDurability: 3 },
      { id: 'w_royal', name: 'Royal Broadsword', element: 'physical', damage: 34, durability: 5, maxDurability: 5 },
      { id: 'w_master', name: 'Master Sword (Awakened)', element: 'physical', damage: 60, durability: 99, maxDurability: 99 },
    ],
    memoriesFound: [],
    bossAccessibleImmediately: true,
    lastLog: 'Open world ready — walk straight to Calamity Ganon or explore freely.',
    activeMountId: 'on_foot',
    objectiveDistanceM: 480,
    tutorialComplete: false,
  };
}

export function strikeWithActiveWeapon(state: OpenWorldState): { state: OpenWorldState; damageDealt: number; broke: boolean } {
  const weapons = state.weapons.map((w) => ({ ...w }));
  const active = weapons[state.activeWeaponIdx];
  if (!active || active.durability <= 0) {
    return {
      state: { ...state, lastLog: 'All weapons broken! Equip a fresh blade.' },
      damageDealt: 1,
      broke: false,
    };
  }
  active.durability -= 1;
  const broke = active.durability === 0;
  const damageDealt = broke ? active.damage * 2 : active.damage;

  let nextIdx = state.activeWeaponIdx;
  if (broke) {
    const fallbackIdx = weapons.findIndex((w) => w.durability > 0);
    if (fallbackIdx !== -1) nextIdx = fallbackIdx;
  }

  return {
    state: {
      ...state,
      weapons,
      activeWeaponIdx: nextIdx,
      lastLog: broke
        ? `${active.name} shattered for ${damageDealt} CRIT DMG! Switched to ${weapons[nextIdx].name}.`
        : `Hit with ${active.name} for ${damageDealt} DMG (${active.durability}/${active.maxDurability} dur).`,
    },
    damageDealt,
    broke,
  };
}

export function redeemSpiritOrbs(state: OpenWorldState, choice: 'heart' | 'stamina'): OpenWorldState {
  if (state.spiritOrbs < 4) {
    return { ...state, lastLog: `Need 4 Spirit Orbs (have ${state.spiritOrbs}).` };
  }
  if (choice === 'heart') {
    const nextMax = Math.min(30, state.maxHearts + 1);
    return {
      ...state,
      spiritOrbs: state.spiritOrbs - 4,
      maxHearts: nextMax,
      hearts: nextMax,
      lastLog: `Gained +1 Heart Vessel (${nextMax} max).`,
    };
  }
  const nextStamina = Math.min(3.0, Math.round((state.staminaRings + 0.2) * 10) / 10);
  return {
    ...state,
    spiritOrbs: state.spiritOrbs - 4,
    staminaRings: nextStamina,
    lastLog: `Expanded Stamina Wheel (${nextStamina.toFixed(1)} rings).`,
  };
}

export function discoverMemory(state: OpenWorldState, memoryId: string): OpenWorldState {
  if (state.memoriesFound.includes(memoryId)) {
    return { ...state, lastLog: 'Memory already recalled.' };
  }
  const mem = OPEN_WORLD_MEMORIES.find((m) => m.id === memoryId);
  if (!mem) return state;
  const isFirstMemory = state.memoriesFound.length === 0;
  return {
    ...state,
    memoriesFound: [...state.memoriesFound, memoryId],
    spiritOrbs: state.spiritOrbs + 2,
    lastLog: `Recalled "${mem.title}"${isFirstMemory ? " — Impa gifted Champion's Tunic!" : ''} (+2 Orbs, ${state.memoriesFound.length + 1}/${OPEN_WORLD_MEMORIES.length}).`,
  };
}

// ==================== PART B: FFX-STYLE CTB, SPHERE GRID & PILGRIMAGE ====================

export interface CtbCombatant {
  id: string;
  name: string;
  role: string;
  team: 'party' | 'enemy';
  active: boolean;
  hp: number;
  maxHp: number;
  speed: number;
  tick: number;
  hasteTurns: number;
  specialty: 'armored' | 'magic' | 'flying' | 'balanced';
}

export interface CtbActionSpec {
  id: 'item' | 'quick_hit' | 'slow' | 'attack' | 'heavy_spell' | 'haste' | 'overdrive';
  label: string;
  rank: number; // Lower = acts again sooner on the CTB timeline
  power: number;
  note: string;
}

export const CTB_ACTIONS: Record<CtbActionSpec['id'], CtbActionSpec> = {
  item: { id: 'item', label: 'Use Item', rank: 1, power: 0, note: 'Fastest CTB recovery (returns quickly) & heals 50 HP' },
  quick_hit: { id: 'quick_hit', label: 'Quick Hit', rank: 2, power: 24, note: 'Fast recovery — keeps turn order tight' },
  slow: { id: 'slow', label: 'Slow Boss', rank: 2, power: 0, note: 'Delays target next turn directly on Act List' },
  attack: { id: 'attack', label: 'Strike', rank: 3, power: 36, note: 'Balanced standard turn cost' },
  heavy_spell: { id: 'heavy_spell', label: 'Flare Spell', rank: 5, power: 68, note: 'Huge damage, slower next turn' },
  haste: { id: 'haste', label: 'Haste Ally', rank: 2, power: 0, note: 'Boosts speed so turns appear more often' },
  overdrive: { id: 'overdrive', label: 'Overdrive', rank: 6, power: 95, note: 'Cinematic finisher, high recovery cost' },
};

export interface CtbBattleState {
  units: CtbCombatant[];
  turnLog: string;
  battleOver: boolean;
  victory: boolean | null;
}

export function createCtbBattleState(): CtbBattleState {
  return {
    units: [
      { id: 'p_tidus', name: 'Tidus', role: 'Time Blade', team: 'party', active: true, hp: 180, maxHp: 180, speed: 20, tick: 10, hasteTurns: 0, specialty: 'balanced' },
      { id: 'p_yuna', name: 'Yuna', role: 'Summoner (Exclusive)', team: 'party', active: true, hp: 140, maxHp: 140, speed: 16, tick: 14, hasteTurns: 0, specialty: 'magic' },
      { id: 'p_auron', name: 'Auron', role: 'Armor Break', team: 'party', active: true, hp: 230, maxHp: 230, speed: 12, tick: 18, hasteTurns: 0, specialty: 'armored' },
      { id: 'p_wakka', name: 'Wakka', role: 'Blitz Ranger', team: 'party', active: false, hp: 165, maxHp: 165, speed: 18, tick: 12, hasteTurns: 0, specialty: 'flying' },
      { id: 'p_lulu', name: 'Lulu', role: 'Black Mage', team: 'party', active: false, hp: 130, maxHp: 130, speed: 13, tick: 17, hasteTurns: 0, specialty: 'magic' },
      { id: 'p_kimahri', name: 'Kimahri', role: 'Ronso Flex', team: 'party', active: false, hp: 195, maxHp: 195, speed: 15, tick: 15, hasteTurns: 0, specialty: 'armored' },
      { id: 'p_rikku', name: 'Rikku', role: 'Al Bhed Thief', team: 'party', active: false, hp: 155, maxHp: 155, speed: 22, tick: 9, hasteTurns: 0, specialty: 'balanced' },
      { id: 'e_sentinel', name: 'Stone Sentinel', role: 'Boss', team: 'enemy', active: true, hp: 360, maxHp: 360, speed: 15, tick: 15, hasteTurns: 0, specialty: 'armored' },
    ],
    turnLog: 'CTB Act List active (7-guardian roster) — swap reserves for free at any time.',
    battleOver: false,
    victory: null,
  };
}

function getTickIncrement(unit: CtbCombatant, rank: number): number {
  const effectiveSpeed = unit.hasteTurns > 0 ? unit.speed * 1.65 : unit.speed;
  return Math.max(4, Math.round((rank * 120) / Math.max(6, effectiveSpeed)));
}

/** Computes the next N visible turns on the CTB timeline without mutating state. */
export function previewCtbTurnOrder(units: CtbCombatant[], count = 8, pendingRank = 3): Array<{ id: string; name: string; team: 'party' | 'enemy'; tick: number }> {
  const sim = units
    .filter((u) => u.active && u.hp > 0)
    .map((u) => ({ ...u }));
  if (sim.length === 0) return [];
  const order: Array<{ id: string; name: string; team: 'party' | 'enemy'; tick: number }> = [];

  for (let i = 0; i < count; i++) {
    sim.sort((a, b) => a.tick - b.tick || b.speed - a.speed);
    const acting = sim[0];
    order.push({ id: acting.id, name: acting.name, team: acting.team, tick: acting.tick });
    const rank = i === 0 ? pendingRank : 3;
    acting.tick += getTickIncrement(acting, rank);
    if (acting.hasteTurns > 0) acting.hasteTurns -= 1;
  }
  return order;
}

/** Free mid-battle party swap — costs 0 CTB ticks, keeping exact timeline tempo. */
export function swapCtbPartyMember(
  state: CtbBattleState,
  activeUnitId: string,
  reserveUnitId: string
): CtbBattleState {
  const units = state.units.map((u) => ({ ...u }));
  const active = units.find((u) => u.id === activeUnitId && u.team === 'party' && u.active);
  const reserve = units.find((u) => u.id === reserveUnitId && u.team === 'party' && !u.active && u.hp > 0);
  if (!active || !reserve) return state;

  reserve.tick = active.tick;
  active.active = false;
  reserve.active = true;
  return {
    ...state,
    units,
    turnLog: `Free swap (0 turns): ${active.name} ⇄ ${reserve.name} (${reserve.role}).`,
  };
}

export function executeCtbAction(
  state: CtbBattleState,
  actionId: CtbActionSpec['id']
): CtbBattleState {
  if (state.battleOver) return state;
  const spec = CTB_ACTIONS[actionId];
  const units = state.units.map((u) => ({ ...u }));
  const live = units.filter((u) => u.active && u.hp > 0);
  if (live.length === 0) return state;

  live.sort((a, b) => a.tick - b.tick || b.speed - a.speed);
  const actor = live[0];
  let log = '';

  if (actor.team === 'party') {
    if (actionId === 'haste') {
      actor.hasteTurns = 4;
      log = `${actor.name} cast Haste! Turns advance 1.65× faster.`;
    } else if (actionId === 'item') {
      actor.hp = Math.min(actor.maxHp, actor.hp + 50);
      log = `${actor.name} used Potion (Rank 1 — back near front of Act List, +50 HP).`;
    } else if (actionId === 'slow') {
      const enemy = units.find((u) => u.team === 'enemy' && u.active && u.hp > 0);
      if (enemy) {
        enemy.tick += 22;
        log = `${actor.name} cast Slow on ${enemy.name}! Enemy turn pushed back (+22 ticks).`;
      }
    } else {
      const enemy = units.find((u) => u.team === 'enemy' && u.active && u.hp > 0);
      if (enemy) {
        const counterBonus =
          (actor.specialty === 'armored' && enemy.specialty === 'armored') ||
          (actor.specialty === 'magic' && actionId === 'heavy_spell')
            ? 1.3
            : 1.0;
        const dmg = Math.round(spec.power * counterBonus);
        enemy.hp = Math.max(0, enemy.hp - dmg);
        log = `${actor.name} used ${spec.label} (rank ${spec.rank}) for ${dmg} DMG.`;
      }
    }
    actor.tick += getTickIncrement(actor, spec.rank);
    if (actor.hasteTurns > 0) actor.hasteTurns -= 1;
  } else {
    const targets = units.filter((u) => u.team === 'party' && u.active && u.hp > 0);
    const tgt = targets[0];
    if (tgt) {
      tgt.hp = Math.max(0, tgt.hp - 28);
      log = `${actor.name} struck ${tgt.name} for 28 DMG.`;
    }
    actor.tick += getTickIncrement(actor, 3);
  }

  const enemyAlive = units.some((u) => u.team === 'enemy' && u.hp > 0);
  const partyAlive = units.some((u) => u.team === 'party' && u.hp > 0);
  const battleOver = !enemyAlive || !partyAlive;
  const victory = battleOver ? !enemyAlive : null;
  if (battleOver) log += victory ? ' VICTORY!' : ' PARTY DEFEATED.';

  return { units, turnLog: log, battleOver, victory };
}

// ---------- Sphere Grid Progression Board ----------

export interface SphereNode {
  id: string;
  label: string;
  branch: 'warrior' | 'mage' | 'speed' | 'nexus';
  kind: 'stat' | 'ability' | 'spell' | 'lock';
  bonusText: string;
  neighbors: string[];
  unlocked: boolean;
}

export interface SphereGridState {
  mode: 'standard' | 'expert';
  sphereLevels: number;
  positionNodeId: string;
  nodes: SphereNode[];
  stats: { hp: number; str: number; mag: number; spd: number };
  learned: string[];
  lastLog: string;
}

export function createSphereGridState(mode: 'standard' | 'expert' = 'standard'): SphereGridState {
  return {
    mode,
    sphereLevels: mode === 'expert' ? 6 : 5,
    positionNodeId: 'n_hub',
    stats: { hp: 220, str: 14, mag: 12, spd: 12 },
    learned: [],
    lastLog:
      mode === 'expert'
        ? 'Expert Grid active (36 fewer nodes, no fixed regional gates — branch anywhere immediately).'
        : 'Standard Grid active — unlock adjacent nodes (Summon remains exclusive to Yuna).',
    nodes: [
      { id: 'n_hub', label: 'Pilgrim Nexus', branch: 'nexus', kind: 'stat', bonusText: '+0 (Start)', neighbors: ['n_str1', 'n_mag1', 'n_spd1'], unlocked: true },
      { id: 'n_str1', label: 'Strength +4', branch: 'warrior', kind: 'stat', bonusText: '+4 STR', neighbors: ['n_hub', 'n_hp1', 'n_break'], unlocked: false },
      { id: 'n_hp1', label: 'HP +200', branch: 'warrior', kind: 'stat', bonusText: '+200 HP', neighbors: ['n_str1', 'n_cross'], unlocked: false },
      { id: 'n_break', label: 'Armor Break', branch: 'warrior', kind: 'ability', bonusText: 'Ability', neighbors: ['n_str1', 'n_ultima'], unlocked: false },
      { id: 'n_mag1', label: 'Magic +4', branch: 'mage', kind: 'stat', bonusText: '+4 MAG', neighbors: ['n_hub', 'n_fira', 'n_cure'], unlocked: false },
      { id: 'n_fira', label: 'Fira', branch: 'mage', kind: 'spell', bonusText: 'Fire Spell', neighbors: ['n_mag1', 'n_cross'], unlocked: false },
      { id: 'n_cure', label: 'Cura', branch: 'mage', kind: 'spell', bonusText: 'Heal Spell', neighbors: ['n_mag1', 'n_ultima'], unlocked: false },
      { id: 'n_spd1', label: 'Agility +3', branch: 'speed', kind: 'stat', bonusText: '+3 SPD', neighbors: ['n_hub', 'n_haste'], unlocked: false },
      { id: 'n_haste', label: 'Hastega', branch: 'speed', kind: 'spell', bonusText: 'Party Haste', neighbors: ['n_spd1', 'n_quick'], unlocked: false },
      { id: 'n_quick', label: 'Quick Hit', branch: 'speed', kind: 'ability', bonusText: 'Rank-2 Skill', neighbors: ['n_haste', 'n_cross'], unlocked: false },
      { id: 'n_cross', label: 'Omni-Link Bridge', branch: 'nexus', kind: 'lock', bonusText: mode === 'expert' ? 'Open Hub' : 'Key Lv.1', neighbors: ['n_hp1', 'n_fira', 'n_quick', 'n_ultima'], unlocked: false },
      { id: 'n_ultima', label: 'Flare Nova', branch: 'nexus', kind: 'spell', bonusText: 'Ultimate Spell', neighbors: ['n_cross', 'n_break', 'n_cure'], unlocked: false },
    ],
  };
}

export function unlockSphereNode(state: SphereGridState, nodeId: string): SphereGridState {
  const target = state.nodes.find((n) => n.id === nodeId);
  if (!target) return state;
  if (target.unlocked) {
    return { ...state, positionNodeId: target.id, lastLog: `Moved to ${target.label}.` };
  }
  const adjacentToUnlocked =
    state.mode === 'expert' || state.nodes.some((n) => n.unlocked && n.neighbors.includes(target.id));
  if (!adjacentToUnlocked) {
    return { ...state, lastLog: `Cannot jump to ${target.label} — unlock a connected node first (or switch to Expert Grid).` };
  }
  if (state.sphereLevels < 1) {
    return { ...state, lastLog: 'No Sphere Levels left — defeat enemies or click +1 S.Lv.' };
  }

  const stats = { ...state.stats };
  const learned = [...state.learned];
  if (target.id === 'n_str1') stats.str += 4;
  if (target.id === 'n_hp1') stats.hp += 200;
  if (target.id === 'n_mag1') stats.mag += 4;
  if (target.id === 'n_spd1') stats.spd += 3;
  if (target.kind === 'ability' || target.kind === 'spell') {
    learned.push(target.label);
  }

  return {
    ...state,
    sphereLevels: state.sphereLevels - 1,
    positionNodeId: target.id,
    stats,
    learned,
    nodes: state.nodes.map((n) => (n.id === target.id ? { ...n, unlocked: true } : n)),
    lastLog: `Activated ${target.label} (${target.bonusText})!`,
  };
}

// ---------- Blitzball Underwater Mini-Game Simulator ----------

export function simulateBlitzballMatch(seed = 1): {
  besaidGoals: number;
  lucaGoals: number;
  winner: 'Besaid Aurochs' | 'Luca Goers' | 'Overtime Tie';
  summary: string;
} {
  const s = Math.abs(Math.floor(seed)) || 1;
  const besaidGoals = 1 + (s % 4);
  const lucaGoals = (s * 3) % 3;
  const winner =
    besaidGoals > lucaGoals ? 'Besaid Aurochs' : lucaGoals > besaidGoals ? 'Luca Goers' : 'Overtime Tie';
  return {
    besaidGoals,
    lucaGoals,
    winner,
    summary: `Blitzball FT: Besaid ${besaidGoals} – ${lucaGoals} Luca (${winner}${besaidGoals > lucaGoals ? ' · Celestial Crest unlocked!' : ''}).`,
  };
}

// ---------- Linear Pilgrimage Narrative Progression ----------

export interface PilgrimageChapter {
  idx: number;
  title: string;
  location: string;
  voicedBeat: string;
  airshipOpen: boolean;
  estimatedDurationMin: number;
  cutsceneDurationSec: number;
  vistaIntervalMin: number;
  hasBossSetPiece: boolean;
}

export const PILGRIMAGE_CHAPTERS: PilgrimageChapter[] = [
  { idx: 0, title: 'Ch. 1 · Island Calling', location: 'Besaid Harbor', voicedBeat: 'First voiced farewell by the sunlit dock.', airshipOpen: false, estimatedDurationMin: 35, cutsceneDurationSec: 150, vistaIntervalMin: 3.5, hasBossSetPiece: false },
  { idx: 1, title: 'Ch. 2 · Temple Road', location: 'Kilika Steps', voicedBeat: 'Torchlit sending ceremony over the water.', airshipOpen: false, estimatedDurationMin: 40, cutsceneDurationSec: 180, vistaIntervalMin: 4, hasBossSetPiece: false },
  { idx: 2, title: 'Ch. 3 · Stadium Tournament', location: 'Luca Arena', voicedBeat: 'Crowd erupts as the rival striker enters.', airshipOpen: false, estimatedDurationMin: 45, cutsceneDurationSec: 360, vistaIntervalMin: 4, hasBossSetPiece: true },
  { idx: 3, title: 'Ch. 4 · Storm Crossing', location: 'Thunder Plains', voicedBeat: 'Quiet confession beneath lightning rods.', airshipOpen: false, estimatedDurationMin: 45, cutsceneDurationSec: 120, vistaIntervalMin: 3.5, hasBossSetPiece: false },
  { idx: 4, title: 'Ch. 5 · Sacred Ascent', location: 'Snow Peak', voicedBeat: 'Pilgrims honor the fallen on the ridge.', airshipOpen: false, estimatedDurationMin: 55, cutsceneDurationSec: 180, vistaIntervalMin: 4.5, hasBossSetPiece: true },
  { idx: 5, title: 'Ch. 6 · Ruined Gate', location: 'Zanarkand Outskirts', voicedBeat: 'Campfire reflection before the final trial.', airshipOpen: false, estimatedDurationMin: 50, cutsceneDurationSec: 420, vistaIntervalMin: 5, hasBossSetPiece: false },
  { idx: 6, title: 'Ch. 7 · Sky Freedom', location: 'Airship Deck', voicedBeat: 'Full world map unlocks for endgame hunts.', airshipOpen: true, estimatedDurationMin: 60, cutsceneDurationSec: 540, vistaIntervalMin: 4, hasBossSetPiece: true },
];

// ==================== PART C: 3D SCENE EXPORTERS ====================

export function buildGenreScene3D(preset: 'botw_chemistry' | 'ffx_pilgrimage'): SceneDescription3D {
  if (preset === 'botw_chemistry') {
    const objects: SceneObject3D[] = [
      { name: 'Shrine_Arch', type: 'arch', pos: [0, 0, -9], rot: [0, 0, 0], scale: [2.4, 2.6, 1.4], material: { colorHex: '#64748b', metalness: 0.25, roughness: 0.65, emissiveHex: '#38bdf8', emissiveIntensity: 0.45, texture: 'stone' }, animation: 'none', grounded: true },
      { name: 'Camp_Tree_W', type: 'pine_tree', pos: [-6.5, 0, -4.5], rot: [0, 15, 0], scale: [1.8, 2.0, 1.8], material: { colorHex: '#15803d', metalness: 0, roughness: 0.85, texture: 'bark' }, animation: 'sway', grounded: true },
      { name: 'Camp_Tree_E', type: 'tree', pos: [6.8, 0, -5.0], rot: [0, -20, 0], scale: [1.9, 1.9, 1.9], material: { colorHex: '#22c55e', metalness: 0, roughness: 0.82, texture: 'bark' }, animation: 'sway', grounded: true },
      { name: 'Conductive_Sword_Rod', type: 'column', pos: [3.2, 0, 0.5], rot: [0, 0, 0], scale: [0.35, 2.2, 0.35], material: { colorHex: '#e2e8f0', metalness: 0.95, roughness: 0.18, texture: 'metal' }, animation: 'none', grounded: true, physics: { bodyType: 'fixed', mass: 30, friction: 0.5, restitution: 0.2 } },
      { name: 'Timber_Crate_A', type: 'box', pos: [-2.2, 0.7, 1.2], rot: [0, 18, 0], scale: [1.0, 1.0, 1.0], material: { colorHex: '#b45309', metalness: 0.05, roughness: 0.85, texture: 'wood' }, animation: 'none', grounded: false, physics: { bodyType: 'dynamic', mass: 1.8, friction: 0.65, restitution: 0.15 } },
      { name: 'Updraft_Glider_Ring', type: 'portal_ring', pos: [0, 3.2, -1.2], rot: [90, 0, 0], scale: [1.9, 1.9, 1.9], material: { colorHex: '#f59e0b', metalness: 0.2, roughness: 0.3, emissiveHex: '#f97316', emissiveIntensity: 1.2, texture: 'none' }, animation: 'float', grounded: false },
      { name: 'Explorer_Hero', type: 'player_character', pos: [-0.8, 0, 2.6], rot: [0, 155, 0], scale: [1.0, 1.0, 1.0], material: { colorHex: '#38bdf8', metalness: 0.2, roughness: 0.6, texture: 'fabric' }, animation: 'none', grounded: true },
      { name: 'Distant_Mountain', type: 'mountain', pos: [0, 0, -24], rot: [0, 0, 0], scale: [6.0, 5.2, 5.0], material: { colorHex: '#475569', metalness: 0.05, roughness: 0.92, texture: 'stone' }, animation: 'none', grounded: true },
    ];
    return {
      title: 'Open-World Chemistry Meadow',
      summary: 'Flammable crates, conductive steel rod, shrine arch & thermal updraft ring.',
      environment: 'outdoor_day',
      aspectRatio: '16:9',
      pacingProfile: 'open_world_action',
      narrativePacing: {
        architecture: 'open_world_aaa',
        beatKind: 'poi_weenie',
        targetDurationSec: 40,
        nextLandmarkDistM: 240,
      },
      sky: { zenithHex: '#2563eb', horizonHex: '#93c5fd', groundHex: '#365314', cloudDensity: 0.32, stars: false },
      fog: { colorHex: '#bfdbfe', density: 0.008 },
      ground: { type: 'grass', colorHex: '#4d7c0f', roughness: 0.88, waveHeight: 0, size: 120 },
      lighting: {
        sunColorHex: '#fef3c7',
        sunIntensity: 2.9,
        sunElevationDeg: 34,
        sunAzimuthDeg: 42,
        hemiSkyHex: '#7dd3fc',
        hemiGroundHex: '#365314',
        hemiIntensity: 0.82,
        ambientIntensity: 0.26,
        exposure: 1.05,
        pointLights: [{ colorHex: '#fb923c', intensity: 12, pos: [-2, 2.2, 1.0], distance: 18 }],
      },
      camera: { position: [10, 5.2, 12.5], target: [0, 1.6, -2], fov: 48, motion: 'orbit', orbitSpeed: 0.16 },
      objects,
    };
  }

  // ffx_pilgrimage
  const objects: SceneObject3D[] = [
    { name: 'Pilgrim_Summoner', type: 'npc_character', pos: [-2.6, 0, 2.2], rot: [0, 140, 0], scale: [1.0, 1.0, 1.0], material: { colorHex: '#e2e8f0', metalness: 0.2, roughness: 0.55, texture: 'fabric' }, animation: 'none', grounded: true },
    { name: 'Guardian_Knight', type: 'player_character', pos: [-4.0, 0, 0.4], rot: [0, 115, 0], scale: [1.08, 1.08, 1.08], material: { colorHex: '#b91c1c', metalness: 0.45, roughness: 0.42, texture: 'metal' }, animation: 'none', grounded: true },
    { name: 'Boss_Sentinel', type: 'anthro_mineral', pos: [3.8, 0, -1.5], rot: [0, -70, 0], scale: [1.4, 1.4, 1.4], material: { colorHex: '#475569', metalness: 0.55, roughness: 0.35, emissiveHex: '#38bdf8', emissiveIntensity: 0.6, texture: 'stone' }, animation: 'pulse', grounded: true },
    { name: 'Sphere_Grid_Core', type: 'prism_crystal', pos: [0, 2.6, -6.5], rot: [0, 0, 0], scale: [1.4, 2.0, 1.4], material: { colorHex: '#38bdf8', metalness: 0.2, roughness: 0.12, emissiveHex: '#0ea5e9', emissiveIntensity: 1.5, transmission: 0.55, texture: 'glass' }, animation: 'spin_y', grounded: false },
    { name: 'CTB_Timeline_Ring', type: 'ring', pos: [0, 0.6, -6.5], rot: [90, 0, 0], scale: [4.2, 4.2, 1.0], material: { colorHex: '#fbbf24', metalness: 0.85, roughness: 0.22, emissiveHex: '#f59e0b', emissiveIntensity: 0.9, texture: 'metal' }, animation: 'spin_y', grounded: false },
    { name: 'Causeway_Arch', type: 'arch', pos: [0, 0, -11.5], rot: [0, 0, 0], scale: [2.6, 2.9, 1.6], material: { colorHex: '#cbd5e1', metalness: 0.2, roughness: 0.58, texture: 'marble' }, animation: 'none', grounded: true },
    { name: 'Sky_Airship_Endgame', type: 'airship', pos: [9, 6.5, -14], rot: [0, -35, 0], scale: [2.1, 2.1, 2.1], material: { colorHex: '#f59e0b', metalness: 0.5, roughness: 0.35, texture: 'metal' }, animation: 'float', grounded: false },
  ];
  return {
    title: 'Linear Pilgrimage & Sphere Grid Arena',
    summary: 'CTB battle line, glowing Sphere Grid crystal core, causeway arch & airship.',
    environment: 'sunset',
    aspectRatio: '16:9',
    pacingProfile: 'curated_soulslike',
    narrativePacing: {
      architecture: 'linear_action',
      beatKind: 'set_piece_boss',
      targetDurationSec: 150,
      nextLandmarkDistM: 180,
    },
    sky: { zenithHex: '#1e1b4b', horizonHex: '#f97316', groundHex: '#0f172a', cloudDensity: 0.4, stars: true },
    fog: { colorHex: '#fb923c', density: 0.009 },
    ground: { type: 'water', colorHex: '#0e7490', roughness: 0.22, waveHeight: 0.08, size: 120 },
    lighting: {
      sunColorHex: '#fed7aa',
      sunIntensity: 2.5,
      sunElevationDeg: 14,
      sunAzimuthDeg: 28,
      hemiSkyHex: '#7dd3fc',
      hemiGroundHex: '#0f172a',
      hemiIntensity: 0.78,
      ambientIntensity: 0.24,
      exposure: 1.05,
      pointLights: [{ colorHex: '#38bdf8', intensity: 16, pos: [0, 3.0, -6.0], distance: 26 }],
    },
    camera: { position: [10.5, 4.8, 11.5], target: [0, 1.6, -2.5], fov: 45, motion: 'orbit', orbitSpeed: 0.14 },
    objects,
  };
}
