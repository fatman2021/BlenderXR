// Minecraft Building Theory Engine:
// 1) Three Rules Palette Analyzer (Limit 3-4 Colors + Neutral, Shading/Weathering Depth, Block Variants)
// 2) Gradient, Midtone, Saturation Fade, Checkerboard Dithering & Stained Glass Overlay Generator
// 3) Atmospheric Perspective Scale Evaluator & 3D Architectural Prop Definitions

import type { BlockTextureStyle, CopperStage } from './minecraftBlockCraft';

export type PaletteRole = 'main' | 'secondary_neutral' | 'accent';
export type GradientMode =
  | 'linear'
  | 'vertical'
  | 'diagonal'
  | 'directional_sphere'
  | 'saturation_fade'
  | 'dithered';
export type GlassOverlayTint = 'none' | 'smoke' | 'amber' | 'cyan' | 'crimson';
export type BuildComparisonId =
  | 'cottage_plain'
  | 'toddler_rainbow'
  | 'bad_build_fixed'
  | 'cottage_upgraded'
  | 'resin_harmonized';
export type ArchitecturalPropKind =
  | 'stair_roof'
  | 'slab_eave'
  | 'ridge_fence'
  | 'shutter_trapdoor'
  | 'flower_box'
  | 'lantern'
  | 'shelf'
  | 'wall_pillar'
  | 'glass_overlay_pane'
  | 'froglight_sun'
  | 'chimney'
  | 'water_stain'
  | 'leaf_bush'
  | 'window_pane'
  | 'overhead_ceiling_block'
  | 'painting_back'
  | 'sign_frame'
  | 'azalea_bush_prop';

export interface ArchitecturalProp {
  row: number;
  col: number;
  elevation: number; // height offset above y=1.0
  kind: ArchitecturalPropKind;
  blockTexId: string;
  facing?: 'N' | 'S' | 'E' | 'W';
  colorHex?: string;
}

export interface PaletteBlockMeta {
  id: string;
  name: string;
  colorFamily: 'orange' | 'red' | 'neutral_dark' | 'neutral_light' | 'neutral_gray' | 'green' | 'purple' | 'cyan';
  isNeutral: boolean;
  brightness: 1 | 2 | 3 | 4 | 5; // 1=dark shadow, 5=bright highlight
  hasVariants: boolean;
  variants: string[];
  hex: string;
}

export const PALETTE_BLOCK_CATALOG: PaletteBlockMeta[] = [
  {
    id: 'deepslate_bricks',
    name: 'Deepslate Bricks',
    colorFamily: 'neutral_gray',
    isNeutral: true,
    brightness: 1,
    hasVariants: true,
    variants: ['stairs', 'slab', 'wall'],
    hex: '#3b3c44',
  },
  {
    id: 'cobblestone',
    name: 'Cobblestone',
    colorFamily: 'neutral_gray',
    isNeutral: true,
    brightness: 3,
    hasVariants: true,
    variants: ['stairs', 'slab', 'wall'],
    hex: '#7a7a7a',
  },
  {
    id: 'mossy_cobblestone',
    name: 'Mossy Cobblestone',
    colorFamily: 'green',
    isNeutral: false,
    brightness: 2,
    hasVariants: true,
    variants: ['stairs', 'slab', 'wall'],
    hex: '#596e4b',
  },
  {
    id: 'stone',
    name: 'Stone',
    colorFamily: 'neutral_gray',
    isNeutral: true,
    brightness: 3,
    hasVariants: true,
    variants: ['stairs', 'slab'],
    hex: '#848484',
  },
  {
    id: 'polished_diorite',
    name: 'Polished Diorite',
    colorFamily: 'neutral_light',
    isNeutral: true,
    brightness: 4,
    hasVariants: true,
    variants: ['stairs', 'slab'],
    hex: '#d4d4d8',
  },
  {
    id: 'calcite',
    name: 'Calcite',
    colorFamily: 'neutral_light',
    isNeutral: true,
    brightness: 5,
    hasVariants: false,
    variants: [],
    hex: '#ebe9e1',
  },
  {
    id: 'dark_oak_planks',
    name: 'Dark Oak Planks',
    colorFamily: 'neutral_dark',
    isNeutral: true,
    brightness: 1,
    hasVariants: true,
    variants: ['stairs', 'slab', 'fence', 'trapdoor', 'shelf'],
    hex: '#462c18',
  },
  {
    id: 'spruce_planks',
    name: 'Spruce Planks',
    colorFamily: 'neutral_dark',
    isNeutral: true,
    brightness: 2,
    hasVariants: true,
    variants: ['stairs', 'slab', 'fence', 'trapdoor', 'shelf'],
    hex: '#6e4c2a',
  },
  {
    id: 'oak_planks',
    name: 'Oak Planks',
    colorFamily: 'neutral_dark',
    isNeutral: true,
    brightness: 3,
    hasVariants: true,
    variants: ['stairs', 'slab', 'fence', 'trapdoor', 'shelf'],
    hex: '#a8814a',
  },
  {
    id: 'pale_oak_log',
    name: 'Pale Oak Wood',
    colorFamily: 'neutral_light',
    isNeutral: true,
    brightness: 4,
    hasVariants: true,
    variants: ['stairs', 'slab', 'fence', 'trapdoor', 'shelf'],
    hex: '#b3a89e',
  },
  {
    id: 'copper_block',
    name: 'Copper Block',
    colorFamily: 'orange',
    isNeutral: false,
    brightness: 3,
    hasVariants: true,
    variants: ['stairs', 'slab', 'trapdoor', 'grate'],
    hex: '#c96f44',
  },
  {
    id: 'terracotta',
    name: 'Terracotta',
    colorFamily: 'orange',
    isNeutral: false,
    brightness: 2,
    hasVariants: false,
    variants: [],
    hex: '#985d45',
  },
  {
    id: 'resin_block',
    name: 'Resin Bricks / Block',
    colorFamily: 'orange',
    isNeutral: false,
    brightness: 5,
    hasVariants: true,
    variants: ['stairs', 'slab', 'wall'],
    hex: '#eb6f1f',
  },
  {
    id: 'red_terracotta',
    name: 'Red Terracotta',
    colorFamily: 'red',
    isNeutral: false,
    brightness: 2,
    hasVariants: false,
    variants: [],
    hex: '#8e3b31',
  },
  {
    id: 'redstone_block',
    name: 'Redstone Block',
    colorFamily: 'red',
    isNeutral: false,
    brightness: 4,
    hasVariants: false,
    variants: [],
    hex: '#d62222',
  },
  {
    id: 'lantern',
    name: 'Warm Lantern',
    colorFamily: 'orange',
    isNeutral: false,
    brightness: 5,
    hasVariants: true,
    variants: ['lantern'],
    hex: '#fbbf24',
  },
  {
    id: 'red_flowers',
    name: 'Poppy / Red Tulip',
    colorFamily: 'red',
    isNeutral: false,
    brightness: 4,
    hasVariants: true,
    variants: ['flower', 'flower_box'],
    hex: '#ef4444',
  },
  {
    id: 'azalea_leaves',
    name: 'Azalea Leaves',
    colorFamily: 'green',
    isNeutral: false,
    brightness: 3,
    hasVariants: true,
    variants: ['leaves', 'bush'],
    hex: '#4e8a33',
  },
  {
    id: 'emerald_ore',
    name: 'Emerald Ore',
    colorFamily: 'green',
    isNeutral: false,
    brightness: 3,
    hasVariants: false,
    variants: [],
    hex: '#22c55e',
  },
  {
    id: 'amethyst_block',
    name: 'Amethyst Block',
    colorFamily: 'purple',
    isNeutral: false,
    brightness: 3,
    hasVariants: false,
    variants: [],
    hex: '#8b5cf6',
  },
  {
    id: 'copper_oxidized',
    name: 'Oxidized Copper',
    colorFamily: 'cyan',
    isNeutral: false,
    brightness: 4,
    hasVariants: true,
    variants: ['stairs', 'slab', 'trapdoor'],
    hex: '#4bb59e',
  },
];

export interface BuildRulesReport {
  distinctColorCount: number;
  hasNeutralAnchor: boolean;
  maxShadeSpread: number;
  variantCoveragePct: number;
  patchWarning: boolean;
  rule1Status: 'ideal' | 'too_few' | 'too_many';
  rule2Status: 'rich_shading' | 'flat';
  rule3Status: 'shaped' | 'boxy';
  overallScore: number;
  grade: 'S' | 'A' | 'B' | 'C' | 'F';
  summary: string;
  tips: string[];
}

export function analyzePaletteRules(
  blockIds: string[],
  maxFlatSpan = 3
): BuildRulesReport {
  const resolved = blockIds
    .map((id) => PALETTE_BLOCK_CATALOG.find((b) => b.id === id))
    .filter((b): b is PaletteBlockMeta => Boolean(b));

  const familyKey = (b: PaletteBlockMeta) =>
    b.isNeutral && (b.id.includes('oak') || b.id.includes('spruce')) ? 'neutral_wood' : b.colorFamily;

  const families = new Set(resolved.map(familyKey));
  const distinctColorCount = families.size;
  const hasNeutralAnchor = resolved.some((b) => b.isNeutral);

  const byFamily = new Map<string, Set<number>>();
  for (const b of resolved) {
    const key = familyKey(b);
    const set = byFamily.get(key) ?? new Set<number>();
    set.add(b.brightness);
    byFamily.set(key, set);
  }
  const brightnessSpreadAll = new Set(resolved.map((b) => b.brightness)).size;
  const maxFamilyShades = Math.max(0, ...Array.from(byFamily.values()).map((s) => s.size));
  const maxShadeSpread = Math.max(maxFamilyShades, Math.min(3, brightnessSpreadAll));

  const withVariants = resolved.filter((b) => b.hasVariants).length;
  const variantCoveragePct =
    resolved.length > 0 ? Math.round((withVariants / resolved.length) * 100) : 0;

  let rule1Status: BuildRulesReport['rule1Status'] = 'ideal';
  if (distinctColorCount <= 2) rule1Status = 'too_few';
  else if (distinctColorCount >= 5) rule1Status = 'too_many';

  const rule2Status: BuildRulesReport['rule2Status'] =
    brightnessSpreadAll >= 3 ? 'rich_shading' : 'flat';
  const rule3Status: BuildRulesReport['rule3Status'] =
    variantCoveragePct >= 65 ? 'shaped' : 'boxy';
  const patchWarning = maxFlatSpan > 3 && brightnessSpreadAll < 3;

  let score = 0;
  // Rule 1 (35 pts)
  if (rule1Status === 'ideal') score += 28;
  else if (rule1Status === 'too_few') score += 12;
  else score += 6;
  if (hasNeutralAnchor) score += 7;

  // Rule 2 (35 pts)
  score += Math.min(35, brightnessSpreadAll * 10 + (patchWarning ? 0 : 5));

  // Rule 3 (30 pts)
  score += Math.round((variantCoveragePct / 100) * 30);
  score = Math.max(0, Math.min(100, score));

  const grade: BuildRulesReport['grade'] =
    score >= 90 ? 'S' : score >= 76 ? 'A' : score >= 58 ? 'B' : score >= 40 ? 'C' : 'F';

  const tips: string[] = [];
  if (rule1Status === 'too_few') {
    tips.push('Rule 1: Only 1–2 colors used (plain box). Aim for 3–4 colors: Main + Neutral Support + 5–10% Accent.');
  } else if (rule1Status === 'too_many') {
    tips.push(`Rule 1: ${distinctColorCount} colors causes "block vomit". Trim down to 3–4 colors anchored by a neutral.`);
  } else if (!hasNeutralAnchor) {
    tips.push('Rule 1: Add a neutral brown, gray, or white block so brighter accents pop cleanly.');
  } else {
    tips.push(`Rule 1 OK: ${distinctColorCount} cohesive colors with neutral anchor.`);
  }

  if (rule2Status === 'flat') {
    tips.push('Rule 2: Palette looks flat (>3×3 monochrome patch risk)—add 3+ shades for dark weathered bases, water stains under windows, shaded overhangs, and sunlit roof peaks.');
  } else {
    tips.push('Rule 2 OK: Vertical shading (dark weathered base -> sunlit roof) & water stains break up >3×3 flat patches.');
  }

  if (rule3Status === 'boxy') {
    tips.push('Rule 3: Too many full cubes—carve stairs, slabs, shutters, ridge fences, chimney & flower boxes to break the boxy silhouette.');
  } else {
    tips.push('Rule 3 OK: Overhanging eaves, ridge fences, shutters, chimney, shelves & matching red flowers give rich depth.');
  }

  const summary = `Score ${score}/100 (Grade ${grade}) · ${distinctColorCount} color families · ${brightnessSpreadAll} shades · ${variantCoveragePct}% variant support`;

  return {
    distinctColorCount,
    hasNeutralAnchor,
    maxShadeSpread,
    variantCoveragePct,
    patchWarning,
    rule1Status,
    rule2Status,
    rule3Status,
    overallScore: score,
    grade,
    summary,
    tips,
  };
}

export interface BuildComparisonDef {
  id: BuildComparisonId;
  label: string;
  subtitle: string;
  paletteIds: string[];
  maxFlatSpan: number;
  notes: string;
}

export const BUILD_COMPARISON_PRESETS: BuildComparisonDef[] = [
  {
    id: 'cottage_plain',
    label: 'Before: Plain Box (2 Colors)',
    subtitle: 'Oak + Cobblestone only, no shading, no overhang, flat box.',
    paletteIds: ['oak_planks', 'cobblestone'],
    maxFlatSpan: 5,
    notes: 'Classic boring villager hut: 2 colors, 1 shade per block, boxy 90° edges.',
  },
  {
    id: 'toddler_rainbow',
    label: 'Bad: 7-Color Block Vomit',
    subtitle: 'Too many saturated competing colors (emerald, amethyst, copper, redstone, wood, stone, cyan).',
    paletteIds: [
      'emerald_ore',
      'amethyst_block',
      'copper_block',
      'redstone_block',
      'oak_planks',
      'cobblestone',
      'copper_oxidized',
    ],
    maxFlatSpan: 2,
    notes: 'Breaks Rule 1: 7 uncoordinated color families create visual noise up close ("block vomit").',
  },
  {
    id: 'bad_build_fixed',
    label: 'Fix: Swap Bad Build -> 3 Rules',
    subtitle: 'Swaps clashing colors in-place: Copper/Orange Main + Light/Dark Wood Neutral + Matching Red Flowers & Azalea.',
    paletteIds: [
      'copper_block',
      'terracotta',
      'resin_block',
      'pale_oak_log',
      'dark_oak_planks',
      'red_flowers',
      'azalea_leaves',
      'lantern',
    ],
    maxFlatSpan: 2,
    notes: 'Proves you can fix an ugly build without tearing it down: swap competing colors to Orange + Wood + Matching Red accents & bushes!',
  },
  {
    id: 'cottage_upgraded',
    label: 'After: 3-Rule Cozy Cottage',
    subtitle: 'Weathered Dark Oak/Mossy base + Wood framing + Shaded Copper/Resin roof overhang, Chimney, Shutters & Red Flowers.',
    paletteIds: [
      'copper_block',
      'terracotta',
      'resin_block',
      'dark_oak_planks',
      'spruce_planks',
      'oak_planks',
      'pale_oak_log',
      'red_flowers',
      'azalea_leaves',
      'lantern',
    ],
    maxFlatSpan: 2,
    notes: 'Follows all 3 Rules: 4 cohesive colors, dark weathered foundation & window water stains -> bright sunlit roof, chimney, overhang & matching red plants!',
  },
  {
    id: 'resin_harmonized',
    label: 'Resin Block Harmonizer',
    subtitle: 'Tames bright new Resin Bricks using muted Red Terracotta midtones + Dark Oak shadows + Lantern warmth.',
    paletteIds: [
      'resin_block',
      'copper_block',
      'terracotta',
      'red_terracotta',
      'dark_oak_planks',
      'spruce_planks',
      'lantern',
    ],
    maxFlatSpan: 2,
    notes: 'Uses muted terracotta midtones and dark neutral framing so vivid orange Resin glows naturally.',
  },
];

export const GLASS_OVERLAY_MAP: Record<
  GlassOverlayTint,
  { label: string; hex: string; alpha: number }
> = {
  none: { label: 'No Glass Overlay', hex: '#ffffff', alpha: 0 },
  smoke: { label: 'Aged Gray Glass (Wood Ageing)', hex: '#475569', alpha: 0.34 },
  amber: { label: 'Warm Amber Glass (Sun/Lantern)', hex: '#f59e0b', alpha: 0.28 },
  cyan: { label: 'Fog Cyan Glass (Depth Haze)', hex: '#22d3ee', alpha: 0.26 },
  crimson: { label: 'Red Glass (Resin/Heat Blend)', hex: '#ef4444', alpha: 0.25 },
};

export interface GradientRampSpec {
  id: string;
  label: string;
  blocks: string[]; // ordered dark -> mid -> light (up to 6 blocks)
  ditherPair: [string, string]; // high-contrast pair that lacks a midtone
}

export const GRADIENT_RAMP_SPECS: GradientRampSpec[] = [
  {
    id: 'copper_sunrise',
    label: 'Copper & Resin Warmth',
    blocks: ['deepslate_bricks', 'terracotta', 'copper_block', 'resin_block', 'lantern'],
    ditherPair: ['terracotta', 'calcite'],
  },
  {
    id: 'saturation_red',
    label: 'Red -> Gray Saturation Fade',
    blocks: ['stone', 'polished_diorite', 'terracotta', 'red_terracotta', 'redstone_block'],
    ditherPair: ['redstone_block', 'stone'],
  },
  {
    id: 'cottage_timber',
    label: 'Timber Weathering & Light',
    blocks: ['dark_oak_planks', 'spruce_planks', 'oak_planks', 'pale_oak_log', 'calcite'],
    ditherPair: ['dark_oak_planks', 'pale_oak_log'],
  },
  {
    id: 'stone_moss',
    label: 'Mossy Stone & Oxidized Copper',
    blocks: ['deepslate_bricks', 'mossy_cobblestone', 'cobblestone', 'copper_oxidized', 'calcite'],
    ditherPair: ['emerald_ore', 'copper_block'],
  },
];

export interface GradientCell {
  row: number;
  col: number;
  blockId: string;
  hex: string;
  overlayHex: string | null;
  glassAlpha: number;
  brightnessLabel: 'shadow' | 'midtone' | 'highlight';
}

function getBlockHex(blockId: string): string {
  return PALETTE_BLOCK_CATALOG.find((b) => b.id === blockId)?.hex ?? '#7a7a7a';
}

function blendHexClient(baseHex: string, overlayHex: string, alpha: number): string {
  const parse = (h: string) => {
    const clean = h.replace('#', '');
    return [
      parseInt(clean.slice(0, 2), 16) || 0,
      parseInt(clean.slice(2, 4), 16) || 0,
      parseInt(clean.slice(4, 6), 16) || 0,
    ];
  };
  const [br, bg, bb] = parse(baseHex);
  const [or, og, ob] = parse(overlayHex);
  const mix = (a: number, b: number) =>
    Math.max(0, Math.min(255, Math.round(a * (1 - alpha) + b * alpha)))
      .toString(16)
      .padStart(2, '0');
  return `#${mix(br, or)}${mix(bg, og)}${mix(bb, ob)}`;
}

/**
 * Generates an N x M block gradient matrix demonstrating:
 * - Linear / Vertical / Diagonal value gradients
 * - Asymmetric Sphere/Teardrop froglight directional shading
 * - Constant-hue Saturation fading
 * - Checkerboard Dithering between missing-midtone blocks
 * - Stained Glass / Pane color-smoothing overlay
 */
export function generateBlockGradientWall(params: {
  rows: number;
  cols: number;
  mode: GradientMode;
  rampId: string;
  glassOverlay: GlassOverlayTint;
}): {
  grid: GradientCell[][];
  colorGrid: string[][];
  subtitle: string;
} {
  const { rows, cols, mode, rampId, glassOverlay } = params;
  const ramp = GRADIENT_RAMP_SPECS.find((r) => r.id === rampId) ?? GRADIENT_RAMP_SPECS[0];
  const glass = GLASS_OVERLAY_MAP[glassOverlay] ?? GLASS_OVERLAY_MAP.none;

  const grid: GradientCell[][] = [];
  const colorGrid: string[][] = [];

  for (let r = 0; r < rows; r++) {
    const cellRow: GradientCell[] = [];
    const hexRow: string[] = [];
    const ny = rows <= 1 ? 0.5 : 1 - r / (rows - 1); // 0 bottom (dark), 1 top (sunlit)

    for (let c = 0; c < cols; c++) {
      const nx = cols <= 1 ? 0.5 : c / (cols - 1);
      let t = nx;

      if (mode === 'vertical') {
        t = ny; // Dark blocks at ground -> light blocks at top for perspective height!
      } else if (mode === 'diagonal') {
        t = 0.5 * nx + 0.5 * ny;
      } else if (mode === 'directional_sphere') {
        // Off-center highlight near upper-left Froglight Sun (0.28, 0.78), fast shadow falloff toward lower-right
        const dx = nx - 0.28;
        const dy = ny - 0.78;
        const dist = Math.hypot(dx, dy);
        t = Math.max(0, Math.min(1, 1 - Math.pow(dist * 1.15, 1.35)));
      } else if (mode === 'saturation_fade') {
        // Monotonic desaturation sweep across horizontal span
        t = nx;
      } else if (mode === 'dithered') {
        t = nx;
      }

      let blockId: string;
      if (mode === 'dithered') {
        const [bA, bB] = ramp.ditherPair;
        // Checkerboard mix zone in middle 50%, denser dithering smoothly transitioning A -> B
        if (t < 0.25) {
          blockId = bA;
        } else if (t > 0.75) {
          blockId = bB;
        } else {
          const checker = (r + c) % 2 === 0;
          if (t < 0.42) {
            blockId = checker && r % 2 === 0 ? bB : bA;
          } else if (t > 0.58) {
            blockId = checker || c % 2 === 0 ? bB : bA;
          } else {
            blockId = checker ? bB : bA;
          }
        }
      } else {
        const idx = Math.max(
          0,
          Math.min(ramp.blocks.length - 1, Math.round(t * (ramp.blocks.length - 1)))
        );
        blockId = ramp.blocks[idx];
      }

      const rawHex = getBlockHex(blockId);
      const finalHex =
        glass.alpha > 0 ? blendHexClient(rawHex, glass.hex, glass.alpha) : rawHex;
      const brightnessLabel: GradientCell['brightnessLabel'] =
        t < 0.34 ? 'shadow' : t > 0.68 ? 'highlight' : 'midtone';

      cellRow.push({
        row: r,
        col: c,
        blockId,
        hex: finalHex,
        overlayHex: glass.alpha > 0 ? glass.hex : null,
        glassAlpha: glass.alpha,
        brightnessLabel,
      });
      hexRow.push(finalHex);
    }
    grid.push(cellRow);
    colorGrid.push(hexRow);
  }

  return {
    grid,
    colorGrid,
    subtitle: `${mode.replace(/_/g, ' ')} · ${ramp.label}${glass.alpha > 0 ? ` + ${glass.label}` : ''}`,
  };
}

export interface AtmosphericScaleReadout {
  distanceMeters: number;
  label: 'Close-Up Detail (4m)' | 'Medium Courtyard (11m)' | 'Scenic Frame (24m)';
  cracksVisible: boolean;
  recommendedMaxBlocks: string;
  guidance: string;
}

export function evaluateScaleVisibility(distanceMeters: number): AtmosphericScaleReadout {
  if (distanceMeters <= 6) {
    return {
      distanceMeters,
      label: 'Close-Up Detail (4m)',
      cracksVisible: true,
      recommendedMaxBlocks: '3–4 cohesive blocks',
      guidance:
        'Cobblestone cracks are sharp up close. Keep block count tight (3–4 colors) to prevent noisy block vomit.',
    };
  }
  if (distanceMeters <= 16) {
    return {
      distanceMeters,
      label: 'Medium Courtyard (11m)',
      cracksVisible: true,
      recommendedMaxBlocks: '4–6 shaded blocks',
      guidance:
        'Mid-range view: use roof overhang shadows, weathered lower walls, stairs/slabs, and subtle stained glass blending.',
    };
  }
  return {
    distanceMeters,
    label: 'Scenic Frame (24m)',
    cracksVisible: false,
    recommendedMaxBlocks: '8–14+ gradient blocks',
    guidance:
      'Atmospheric perspective blurs cracks & dithering into smooth gradients—ideal for large-scale terrain shading and color transitions.',
  };
}

export function hexForArchitecturalTex(
  texId: string,
  style: BlockTextureStyle,
  copperStage: CopperStage
): string {
  if (texId === 'copper_block') {
    return ['#c96f44', '#b07b5e', '#6f9c85', '#4bb59e'][copperStage];
  }
  if (style === 'classic' && texId === 'cobblestone') return '#6e6e6e';
  return getBlockHex(texId);
}
