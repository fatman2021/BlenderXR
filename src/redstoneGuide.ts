// Pure Computational Engine for Redstone Signal Decay (15-block limit),
// Repeater Delay Control, Comparator Container Fill Reading, Acquisition Rules,
// and Common Redstone Crafting Recipes.

import type { Redstone3DDioramaData, Redstone3DDioramaCell } from './viewportTabSync';

export type PickaxeTier = 'wood' | 'stone' | 'iron' | 'diamond' | 'netherite';

export interface SignalTrackBlock {
  index: number; // 1-based block index (1..18)
  kind: 'source' | 'dust' | 'repeater' | 'lamp';
  power: number; // 0..15
  delayTicks: 1 | 2 | 3 | 4; // only relevant if repeater
  cumulativeDelayTicks: number;
  lostPowerAt16: boolean;
}

export interface SignalRangeResult {
  blocks: SignalTrackBlock[];
  lampLit: boolean;
  maxLitBlock: number;
  totalDelayTicks: number;
  totalDelaySeconds: number;
  summary: string;
}

/**
 * Simulates an 18-block redstone line:
 * - Block 1: Power Source (Lever, strength 15)
 * - Blocks 2..17: Redstone Dust (drops 1 per block) OR Redstone Repeater (boosts back to 15 + adds 1..4 redstone ticks)
 * - Block 18: Redstone Lamp (lights if block 17 has power > 0)
 */
export function simulateSignalRangeLine(
  sourceActive: boolean,
  repeaterAtCols: number[], // 1-based block indices in 2..17
  repeaterDelays: Record<number, 1 | 2 | 3 | 4> = {},
  totalBlocks = 18
): SignalRangeResult {
  const repeaterSet = new Set(repeaterAtCols.filter((i) => i >= 2 && i <= totalBlocks - 1));
  const blocks: SignalTrackBlock[] = [];

  let currentPower = sourceActive ? 15 : 0;
  let cumulativeDelay = 0;
  let maxLitBlock = sourceActive ? 1 : 0;

  // Block 1: Power Source
  blocks.push({
    index: 1,
    kind: 'source',
    power: currentPower,
    delayTicks: 1,
    cumulativeDelayTicks: 0,
    lostPowerAt16: false,
  });

  for (let idx = 2; idx <= totalBlocks - 1; idx++) {
    const isRepeater = repeaterSet.has(idx);
    if (isRepeater) {
      const delay = repeaterDelays[idx] ?? 1;
      const lit = currentPower > 0;
      if (lit) {
        cumulativeDelay += delay;
        currentPower = 15;
        maxLitBlock = idx;
      } else {
        currentPower = 0;
      }
      blocks.push({
        index: idx,
        kind: 'repeater',
        power: currentPower,
        delayTicks: delay,
        cumulativeDelayTicks: cumulativeDelay,
        lostPowerAt16: false,
      });
    } else {
      // Dust: Block 2 (right next to source) receives 15, then drops 1 per dust block
      if (idx === 2) {
        currentPower = sourceActive ? 15 : 0;
      } else if (blocks[blocks.length - 1].kind === 'repeater') {
        // Dust right after a repeater receives 15 if repeater was powered
        currentPower = blocks[blocks.length - 1].power;
      } else {
        currentPower = Math.max(0, currentPower - 1);
      }

      if (currentPower > 0) maxLitBlock = idx;
      blocks.push({
        index: idx,
        kind: 'dust',
        power: currentPower,
        delayTicks: 1,
        cumulativeDelayTicks: cumulativeDelay,
        lostPowerAt16: idx === 17 && currentPower === 0 && sourceActive && repeaterSet.size === 0,
      });
    }
  }

  // Note on Block 17 vs Block 16 of dust:
  // Block 1 = Source, Block 2 = Dust #1 (power 15), Block 16 = Dust #15 (power 1), Block 17 = Dust #16 (power 0!).
  const lampPower = blocks[blocks.length - 1]?.power ?? 0;
  const lampLit = lampPower > 0;
  if (lampLit) maxLitBlock = totalBlocks;

  blocks.push({
    index: totalBlocks,
    kind: 'lamp',
    power: lampPower,
    delayTicks: 1,
    cumulativeDelayTicks: cumulativeDelay,
    lostPowerAt16: false,
  });

  const dustZeroIndex = blocks.findIndex((b) => b.kind === 'dust' && b.power === 0);
  let summary = '';
  if (!sourceActive) {
    summary = 'Power Source is OFF. Activate the Lever to send strength 15 down the wire.';
  } else if (lampLit) {
    summary = `Signal reached the Redstone Lamp! Repeater boost kept power above 0 across all ${totalBlocks} blocks (${cumulativeDelay} tick delay = ${(cumulativeDelay * 0.1).toFixed(1)}s).`;
  } else if (dustZeroIndex !== -1) {
    const dustNumber = dustZeroIndex; // because index 0 is source, index 1 is dust #1 (15)... index 16 is dust #16 (0)
    summary = `Signal died on Dust #${dustNumber} (after 15 blocks of decay 15 -> 1 -> 0). Insert a Repeater before block 17 to boost back to 15!`;
  } else {
    summary = 'Signal active along track.';
  }

  return {
    blocks,
    lampLit,
    maxLitBlock,
    totalDelayTicks: cumulativeDelay,
    totalDelaySeconds: Number((cumulativeDelay * 0.1).toFixed(1)),
    summary,
  };
}

export function signalRangeToDiorama(
  sim: SignalRangeResult,
  sourceActive: boolean
): { colorGrid: string[][]; diorama: Redstone3DDioramaData } {
  const cols = sim.blocks.length;
  const rows = 3;
  const cells: Redstone3DDioramaCell[] = [];
  const colorGrid: string[][] = Array.from({ length: rows }, () => Array(cols).fill('#1e293b'));

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const b = sim.blocks[c];
      let top: Redstone3DDioramaCell['top'] = 'none';
      let active = false;
      let wirePower = 0;
      let mechanismActive = false;

      if (r === 1) {
        if (b.kind === 'source') {
          top = 'lever';
          active = sourceActive;
          wirePower = b.power;
          colorGrid[r][c] = sourceActive ? '#ef4444' : '#475569';
        } else if (b.kind === 'repeater') {
          top = 'repeater';
          wirePower = b.power;
          colorGrid[r][c] = b.power > 0 ? '#f97316' : '#3f3f46';
        } else if (b.kind === 'lamp') {
          top = 'lamp';
          mechanismActive = b.power > 0;
          colorGrid[r][c] = mechanismActive ? '#fde047' : '#451a03';
        } else {
          top = 'wire';
          wirePower = b.power;
          colorGrid[r][c] = b.power > 0 ? '#ef4444' : '#27272a';
        }
      }

      cells.push({
        row: r,
        col: c,
        base: r === 1 ? 'stone' : 'stone',
        top,
        dir: 'E',
        active,
        inverted: false,
        wirePower,
        chargedBlock: r === 1 && b.kind === 'source' && sourceActive,
        torchLit: false,
        mechanismActive,
        unsupportedWarning: false,
        pushedOffsetCol: 0,
      });
    }
  }

  return {
    colorGrid,
    diorama: {
      rows,
      cols,
      cells,
      minecartActive: false,
    },
  };
}

export interface ComparatorEvalResult {
  rearSignal: number; // 0..15
  sideSignal: number; // 0..15
  outputSignal: number; // 0..15
  mode: 'compare' | 'subtract';
  explanation: string;
}

export function evaluateContainerComparator(
  containerFillPct: number,
  sideSignal: number,
  subtractMode: boolean
): ComparatorEvalResult {
  const pct = Math.max(0, Math.min(100, containerFillPct));
  const rear = pct === 0 ? 0 : Math.min(15, Math.floor(1 + (pct / 100) * 14));
  const side = Math.max(0, Math.min(15, Math.round(sideSignal)));
  const output = subtractMode
    ? Math.max(0, rear - side)
    : rear >= side
      ? rear
      : 0;

  const explanation = subtractMode
    ? `Subtract Mode: Output = max(0, Rear ${rear} - Side ${side}) = ${output}.`
    : rear >= side
      ? `Compare Mode: Rear (${rear}) >= Side (${side}) -> passes full Rear signal ${output}.`
      : `Compare Mode: Side (${side}) > Rear (${rear}) -> output blocked (0).`;

  return {
    rearSignal: rear,
    sideSignal: side,
    outputSignal: output,
    mode: subtractMode ? 'subtract' : 'compare',
    explanation,
  };
}

export function canPickaxeMineRedstone(tier: PickaxeTier): {
  allowed: boolean;
  dropRange: string;
  note: string;
} {
  switch (tier) {
    case 'wood':
    case 'stone':
      return {
        allowed: false,
        dropRange: '0 Redstone Dust',
        note: `${tier.toUpperCase()} Pickaxe is too weak! Redstone Ore & Deepslate Redstone Ore require an Iron, Diamond, or Netherite pickaxe.`,
      };
    case 'iron':
    case 'diamond':
    case 'netherite':
      return {
        allowed: true,
        dropRange: '4–5 Redstone Dust (up to 8 with Fortune III)',
        note: `${tier.toUpperCase()} Pickaxe successfully mines Redstone Ore & Deepslate Redstone Ore underground!`,
      };
  }
}

export interface AcquisitionSourceInfo {
  id: 'mining' | 'mobs_villagers' | 'structures';
  title: string;
  badge: string;
  summary: string;
  bullets: string[];
}

export const REDSTONE_ACQUISITION_METHODS: AcquisitionSourceInfo[] = [
  {
    id: 'mining',
    title: 'Mining Underground Ore',
    badge: 'ORE',
    summary: 'Mine Redstone Ore or Deepslate Redstone Ore deep underground (best around Y = -59).',
    bullets: [
      'Requires Iron, Diamond, or Netherite Pickaxe (Wood/Stone break the block with zero drops).',
      'Drops 4–5 Redstone Dust per ore block (Fortune III boosts yield; Silk Touch collects raw ore).',
      'Ore glows and emits red particles when touched or walked on.',
    ],
  },
  {
    id: 'mobs_villagers',
    title: 'Mobs & Cleric Villagers',
    badge: 'MOB/TRADE',
    summary: 'Obtain renewable Redstone Dust without mining.',
    bullets: [
      'Defeat Witches (drop 0–6 Redstone Dust, boosted by Looting; witch huts yield reliable farms).',
      'Trade Emeralds with Novice/Apprentice Cleric Villagers (typically 1 Emerald -> 2 Redstone Dust).',
    ],
  },
  {
    id: 'structures',
    title: 'Structure Loot & Traps',
    badge: 'LOOT',
    summary: 'Explore generated structures containing loot chests and pre-built traps.',
    bullets: [
      'Jungle Temples: Loot chests plus a hidden lever puzzle and tripwire-dispenser arrow trap.',
      'Woodland Mansions: Loot chests and secret redstone-wired rooms.',
      'Ancient Cities: Hidden redstone demonstration lab under the center portal with Sculk Sensors!',
    ],
  },
];

export type CraftingCategory = 'circuits_power' | 'machines_transport' | 'tools_contraptions';

export interface RedstoneRecipe {
  id: string;
  name: string;
  category: CraftingCategory;
  categoryLabel: string;
  dustCount: number;
  workbenchBrushId?: string;
  description: string;
  // 9 slots row-major [0..8]
  grid3x3: string[];
  legend: Record<string, string>;
}

export const REDSTONE_CRAFTING_RECIPES: RedstoneRecipe[] = [
  // Circuits & Power
  {
    id: 'recipe_torch',
    name: 'Redstone Torch',
    category: 'circuits_power',
    categoryLabel: 'Circuits & Power',
    dustCount: 1,
    workbenchBrushId: 'redstone_torch',
    description: 'Constant power source (15) & NOT signal inverter when its supporting block is powered.',
    grid3x3: ['', 'RD', '', '', 'STK', '', '', '', ''],
    legend: { RD: 'Redstone Dust', STK: 'Stick' },
  },
  {
    id: 'recipe_repeater',
    name: 'Redstone Repeater',
    category: 'circuits_power',
    categoryLabel: 'Circuits & Power',
    dustCount: 1,
    workbenchBrushId: 'repeater',
    description: 'Boosts decaying signals back to 15, blocks backflow, and adds 1–4 ticks of delay.',
    grid3x3: ['', '', '', 'RT', 'RD', 'RT', 'STN', 'STN', 'STN'],
    legend: { RT: 'Redstone Torch', RD: 'Redstone Dust', STN: 'Stone' },
  },
  {
    id: 'recipe_comparator',
    name: 'Redstone Comparator',
    category: 'circuits_power',
    categoryLabel: 'Circuits & Power',
    dustCount: 0,
    workbenchBrushId: 'comparator',
    description: 'Reads container fill levels (0–15) and compares or subtracts analog signal strengths.',
    grid3x3: ['', 'RT', '', 'RT', 'QTZ', 'RT', 'STN', 'STN', 'STN'],
    legend: { RT: 'Redstone Torch (crafted w/ Dust)', QTZ: 'Nether Quartz', STN: 'Stone' },
  },
  {
    id: 'recipe_redstone_block',
    name: 'Block of Redstone',
    category: 'circuits_power',
    categoryLabel: 'Circuits & Power',
    dustCount: 9,
    workbenchBrushId: 'redstone_block',
    description: 'Compact storage for 9 dust and a movable, always-ON 15-strength power block.',
    grid3x3: ['RD', 'RD', 'RD', 'RD', 'RD', 'RD', 'RD', 'RD', 'RD'],
    legend: { RD: 'Redstone Dust' },
  },

  // Machines & Transport
  {
    id: 'recipe_piston',
    name: 'Piston',
    category: 'machines_transport',
    categoryLabel: 'Machines & Transport',
    dustCount: 1,
    workbenchBrushId: 'piston',
    description: 'Pushes up to 12 blocks forward when energized by redstone.',
    grid3x3: ['PLK', 'PLK', 'PLK', 'COB', 'IRN', 'COB', 'COB', 'RD', 'COB'],
    legend: { PLK: 'Wood Planks', COB: 'Cobblestone', IRN: 'Iron Ingot', RD: 'Redstone Dust' },
  },
  {
    id: 'recipe_dispenser',
    name: 'Dispenser',
    category: 'machines_transport',
    categoryLabel: 'Machines & Transport',
    dustCount: 1,
    workbenchBrushId: 'dispenser',
    description: 'Fires arrows, water/lava buckets, TNT, or bone meal when triggered by redstone.',
    grid3x3: ['COB', 'COB', 'COB', 'COB', 'BOW', 'COB', 'COB', 'RD', 'COB'],
    legend: { COB: 'Cobblestone', BOW: 'Bow', RD: 'Redstone Dust' },
  },
  {
    id: 'recipe_dropper',
    name: 'Dropper',
    category: 'machines_transport',
    categoryLabel: 'Machines & Transport',
    dustCount: 1,
    workbenchBrushId: 'dropper',
    description: 'Ejects items as pickups or pushes items cleanly into adjacent containers.',
    grid3x3: ['COB', 'COB', 'COB', 'COB', '', 'COB', 'COB', 'RD', 'COB'],
    legend: { COB: 'Cobblestone', RD: 'Redstone Dust' },
  },
  {
    id: 'recipe_powered_rail',
    name: 'Powered Rail (×6)',
    category: 'machines_transport',
    categoryLabel: 'Machines & Transport',
    dustCount: 1,
    workbenchBrushId: 'powered_rail',
    description: 'Accelerates Minecarts when powered (and brakes them when unpowered).',
    grid3x3: ['GLD', '', 'GLD', 'GLD', 'STK', 'GLD', 'GLD', 'RD', 'GLD'],
    legend: { GLD: 'Gold Ingot', STK: 'Stick', RD: 'Redstone Dust' },
  },

  // Tools & Contraptions
  {
    id: 'recipe_clock',
    name: 'Clock',
    category: 'tools_contraptions',
    categoryLabel: 'Tools & Contraptions',
    dustCount: 1,
    description: 'Tracks Overworld sun/moon time underground and when mounted in Item Frames.',
    grid3x3: ['', 'GLD', '', 'GLD', 'RD', 'GLD', '', 'GLD', ''],
    legend: { GLD: 'Gold Ingot', RD: 'Redstone Dust' },
  },
  {
    id: 'recipe_compass',
    name: 'Compass',
    category: 'tools_contraptions',
    categoryLabel: 'Tools & Contraptions',
    dustCount: 1,
    description: 'Points toward World Spawn (or a Lodestone) for navigation & crafting maps.',
    grid3x3: ['', 'IRN', '', 'IRN', 'RD', 'IRN', '', 'IRN', ''],
    legend: { IRN: 'Iron Ingot', RD: 'Redstone Dust' },
  },
  {
    id: 'recipe_target',
    name: 'Target Block',
    category: 'tools_contraptions',
    categoryLabel: 'Tools & Contraptions',
    dustCount: 4,
    workbenchBrushId: 'target_block',
    description: 'Redirects adjacent redstone dust and emits 1–15 strength based on projectile bullseye accuracy.',
    grid3x3: ['', 'RD', '', 'RD', 'HAY', 'RD', '', 'RD', ''],
    legend: { RD: 'Redstone Dust', HAY: 'Hay Bale' },
  },
];
