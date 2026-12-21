// Pure 16x16 Pixel-Grid Block Texture Generator, Copper Oxidation & Silhouette Math,
// Builder Gradient Palettes, and Tactile Block Audio Parameters.

export type BlockTextureStyle = 'modern' | 'classic';
export type BlockFaceKind = 'top' | 'side' | 'bottom' | 'front' | 'back';
export type BlockSilhouette = 'cube' | 'slab' | 'stairs' | 'wall' | 'fence';
export type BlockAudioMaterial = 'stone' | 'grass' | 'amethyst' | 'wood' | 'copper' | 'quartz';
export type CopperStage = 0 | 1 | 2 | 3; // 0=Fresh, 1=Exposed, 2=Weathered, 3=Oxidized
export type BuildMood =
  | 'modern_bright'
  | 'cozy_cottage'
  | 'medieval_stone'
  | 'copper_patina'
  | 'hidden_tricks';

export interface BlockCraftDef {
  id: string;
  name: string;
  family: 'workstation' | 'copper' | 'palette' | 'nature' | 'fungi_nature' | 'utility_redstone';
  audioMaterial: BlockAudioMaterial;
  hasHiddenUnderside: boolean;
  hasDistinctBack?: boolean;
  rotatableFloorCeiling?: boolean;
  undersideNote?: string;
  hiddenTip?: string;
  summary: string;
  baseHex: string;
}

export const BLOCK_CRAFT_CATALOG: BlockCraftDef[] = [
  {
    id: 'smithing_table',
    name: 'Smithing Table',
    family: 'workstation',
    audioMaterial: 'wood',
    hasHiddenUnderside: true,
    undersideNote: 'Hidden terracotta-framed dark plank underside makes an ornate coffered ceiling.',
    hiddenTip: 'Cannot be flipped upside down, so look up to use its underside as an ornate dark-oak ceiling.',
    summary: 'Dark iron top with tool reliefs over warm oak sides and a rich geometric underside.',
    baseHex: '#3f2e21',
  },
  {
    id: 'composter',
    name: 'Composter',
    family: 'workstation',
    audioMaterial: 'wood',
    hasHiddenUnderside: true,
    undersideNote: 'Deep cross-braced barrel underside works cleanly for timber ceiling beams.',
    hiddenTip: 'Pair with stripped logs overhead so its cross-braced base forms a warm slatted ceiling.',
    summary: 'Slatted oak barrel with dark compost interior and sturdy banded bottom face.',
    baseHex: '#8b5e34',
  },
  {
    id: 'loom',
    name: 'Loom',
    family: 'workstation',
    audioMaterial: 'wood',
    hasHiddenUnderside: true,
    undersideNote: 'Clean warm oak-framed bottom without yarn clutter; front doubles as recessed drawers.',
    hiddenTip: 'Clean bottom suits ceilings, while its slotted front reads like wooden base drawers.',
    summary: 'Woven red/cream shuttle threads on top, drawer-like front slits, and clean oak underside.',
    baseHex: '#9c7853',
  },
  {
    id: 'barrel',
    name: 'Barrel',
    family: 'workstation',
    audioMaterial: 'wood',
    hasHiddenUnderside: true,
    rotatableFloorCeiling: true,
    undersideNote: 'Rotatable cross-plank banded bottom works as both a floor AND a ceiling while storing loot.',
    hiddenTip: 'Unlike smithing tables or looms, barrels rotate freely — face the banded bottom up as a usable floor!',
    summary: 'Sturdy iron-hooped oak stave sides, lidded top, and banded cross-plank floor/ceiling underside.',
    baseHex: '#835933',
  },
  {
    id: 'smoker',
    name: 'Smoker',
    family: 'workstation',
    audioMaterial: 'stone',
    hasHiddenUnderside: true,
    undersideNote: 'Smooth cobble-lined bottom & banded stone-wood sides add rustic kitchen trim.',
    hiddenTip: 'Charred round chimney top + clean banded underside blend into dark stone beams.',
    summary: 'Charred circular top vent, timber-framed hearth front, and smooth stone bottom.',
    baseHex: '#5a524a',
  },
  {
    id: 'blast_furnace',
    name: 'Blast Furnace',
    family: 'workstation',
    audioMaterial: 'stone',
    hasHiddenUnderside: true,
    hasDistinctBack: true,
    undersideNote: 'Smooth industrial dark-slab top/bottom & riveted grated iron sides for sleek factory floors.',
    hiddenTip: 'Use top/bottom as smooth industrial slabs or face the grated iron sides out in industrial walls.',
    summary: 'Dark smooth stone top/bottom slabs paired with heavy riveted iron sides and blast grate.',
    baseHex: '#4f5259',
  },
  {
    id: 'stonecutter',
    name: 'Stonecutter',
    family: 'workstation',
    audioMaterial: 'stone',
    hasHiddenUnderside: true,
    undersideNote: 'Clean smooth stone underside & cut-stone base blend cleanly with polished stone trims.',
    hiddenTip: 'Tuck beneath ceilings or trim walkways for a seamless smooth-stone border.',
    summary: 'Spinning saw slot on top over a clean carved stone block and smooth underside.',
    baseHex: '#85858a',
  },
  {
    id: 'crafting_table',
    name: 'Crafting Table',
    family: 'workstation',
    audioMaterial: 'wood',
    hasHiddenUnderside: true,
    undersideNote: 'Underside shares the EXACT 16×16 Oak Planks texture — hide a secret bench in your ceiling!',
    hiddenTip: 'Its bottom uses the exact oak_planks pixel pattern, letting you hide a crafting table flush inside an oak ceiling.',
    summary: '3×3 crafting grid top, saw/hammer sides, and a secret pixel-identical Oak Planks underside.',
    baseHex: '#a8814a',
  },
  {
    id: 'daylight_detector',
    name: 'Daylight Detector',
    family: 'utility_redstone',
    audioMaterial: 'wood',
    hasHiddenUnderside: true,
    undersideNote: 'Rich slatted oak-plank ceiling underside hidden beneath its blue solar glass top.',
    hiddenTip: 'Place overhead for a detailed timber lattice ceiling while keeping redstone sky sensing hidden above.',
    summary: 'Blue photovoltaic glass top with a finely detailed oak-plank underside ceiling lattice.',
    baseHex: '#6b4d29',
  },
  {
    id: 'furnace',
    name: 'Furnace (Backwards)',
    family: 'utility_redstone',
    audioMaterial: 'stone',
    hasHiddenUnderside: true,
    hasDistinctBack: true,
    rotatableFloorCeiling: true,
    undersideNote: 'Back face is a crisp lined stone-brick alternative to Blast Furnaces at a fraction of the cost.',
    hiddenTip: 'Place backwards to show lined smooth stone on walls/floors — cheaper than Blast Furnaces.',
    summary: 'Classic furnace mouth on front, clean lined stone panel on the back, and smooth industrial slabs top/bottom.',
    baseHex: '#71717a',
  },
  {
    id: 'observer',
    name: 'Observer',
    family: 'utility_redstone',
    audioMaterial: 'stone',
    hasHiddenUnderside: true,
    hasDistinctBack: true,
    rotatableFloorCeiling: true,
    undersideNote: '4 distinct sides: scowl front, single redstone dot back, red arrow top, striped stone sides.',
    hiddenTip: 'Rotate any of its 4 unique faces outward for sci-fi indicator dots, arrows, or striped industrial trim.',
    summary: 'Four-sided mechanical block with scowl sensor front, single red dot back, and top arrow.',
    baseHex: '#52525b',
  },
  {
    id: 'piston',
    name: 'Piston',
    family: 'utility_redstone',
    audioMaterial: 'wood',
    hasHiddenUnderside: true,
    rotatableFloorCeiling: true,
    undersideNote: 'Clean framed oak plank head works as an inlaid floor tile; banded stone sides suit wall trims.',
    hiddenTip: 'Point upward for warm oak-bordered flooring or face sideways for sturdy metal-banded wall pillars.',
    summary: 'Beveled oak plank head for inlaid floors paired with iron-banded cobblestone sides.',
    baseHex: '#7c766d',
  },
  {
    id: 'bee_nest',
    name: 'Bee Nest',
    family: 'nature',
    audioMaterial: 'wood',
    hasHiddenUnderside: true,
    undersideNote: 'Warm honey-amber stripes bridge Jungle Planks seamlessly into Gold Blocks.',
    hiddenTip: 'Use Bee Nest sides as the perfect midtone color bridge between Jungle Planks and Gold Blocks!',
    summary: 'Natural golden-amber honeycomb wood grain acting as a midtone bridge in warm gradients.',
    baseHex: '#d4a14a',
  },
  {
    id: 'beehive',
    name: 'Beehive',
    family: 'workstation',
    audioMaterial: 'wood',
    hasHiddenUnderside: true,
    undersideNote: 'Clean warm wooden plank top/bottom for floors and versatile slatted wood sides for paneling.',
    hiddenTip: 'Turn its clean plank top skyward for rich parquet-style wood floors without hive holes.',
    summary: 'Clean slotted beehive front/sides with spotless warm wood planks on top and bottom.',
    baseHex: '#b38953',
  },
  {
    id: 'chiseled_bookshelf',
    name: 'Chiseled Bookshelf',
    family: 'workstation',
    audioMaterial: 'wood',
    hasHiddenUnderside: true,
    undersideNote: 'Slotted wooden cubbies and clean wood-grain top blend smoothly with planks and stripped logs.',
    hiddenTip: 'Use empty slots for shaded wood paneling or top face for clean inlaid oak trim.',
    summary: 'Carved wooden shelf cubbies on front, smooth plank paneling on sides, and crisp wood top.',
    baseHex: '#8d6840',
  },
  {
    id: 'shulker_box',
    name: 'Shulker Box',
    family: 'utility_redstone',
    audioMaterial: 'stone',
    hasHiddenUnderside: true,
    rotatableFloorCeiling: true,
    undersideNote: 'Flip upside-down to reveal a geometric spiral pattern across your usable floor storage!',
    hiddenTip: 'Place upside down on floors so the hidden spiral bottom texture forms decorative tilework.',
    summary: 'Purple carapace lid with a hidden geometric spiral swirl etched across its bottom face.',
    baseHex: '#7e3f98',
  },
  {
    id: 'red_mushroom_block',
    name: 'Red Mushroom Block',
    family: 'fungi_nature',
    audioMaterial: 'wood',
    hasHiddenUnderside: true,
    undersideNote: 'Spotted red cap outside, creamy mushroom pores tucked on the underside.',
    hiddenTip: 'Place two adjacent mushroom blocks and break one to peel the touching face into Mushroom Pores!',
    summary: 'Vivid spotted crimson cap exterior hiding creamy speckled Mushroom Pores underneath.',
    baseHex: '#b92b27',
  },
  {
    id: 'mushroom_pores',
    name: 'Mushroom Pores (Peeled)',
    family: 'fungi_nature',
    audioMaterial: 'wood',
    hasHiddenUnderside: false,
    hiddenTip: 'Exposed when breaking a touching mushroom block — makes a soft organic sand/plaster floor.',
    summary: 'Peeled beige porous interior texture revealed when adjacent mushroom faces are broken away.',
    baseHex: '#c9b489',
  },
  {
    id: 'glow_lichen',
    name: 'Glow Lichen Overlay',
    family: 'fungi_nature',
    audioMaterial: 'grass',
    hasHiddenUnderside: false,
    hiddenTip: 'Overlay onto Stone, Andesite, or Planks so 2 base blocks look like 4 subtly glowing blocks.',
    summary: 'Bioluminescent teal-amber lichen veins that layer over Stone or Andesite to double palette variety.',
    baseHex: '#6ea88f',
  },
  {
    id: 'sculk_vein',
    name: 'Sculk Vein Overlay',
    family: 'fungi_nature',
    audioMaterial: 'stone',
    hasHiddenUnderside: false,
    hiddenTip: 'Thin deep-dark cyan tendrils that transform ordinary cobblestone or slate into ancient ruin walls.',
    summary: 'Translucent deep-dark sculk membrane with glowing cyan nodes overlaid onto host blocks.',
    baseHex: '#0d4a5a',
  },
  {
    id: 'painting_back',
    name: 'Back of a Painting',
    family: 'palette',
    audioMaterial: 'wood',
    hasHiddenUnderside: false,
    hiddenTip: 'Expose the stitched wood canvas backing inside an Oak Sign frame for rustic noticeboards.',
    summary: 'Warm mottled oak canvas backing seen on the rear of Minecraft paintings.',
    baseHex: '#946f47',
  },
  {
    id: 'azalea_bush',
    name: 'Azalea Bush',
    family: 'fungi_nature',
    audioMaterial: 'grass',
    hasHiddenUnderside: false,
    hiddenTip: 'Place directly over or beside Moss Blocks so foliage tones merge into thick mossy hedges.',
    summary: 'Lush leafy crown with subtle blossoms engineered to pair seamlessly with Moss Blocks.',
    baseHex: '#4f7d2f',
  },
  {
    id: 'moss_block',
    name: 'Moss Block',
    family: 'fungi_nature',
    audioMaterial: 'grass',
    hasHiddenUnderside: false,
    hiddenTip: 'Vibrant green moss bed matching Azalea foliage for continuous organic garden floors.',
    summary: 'Textured deep-green mossy block that blends edge-to-edge with Azalea bushes.',
    baseHex: '#55792d',
  },
  {
    id: 'oak_planks',
    name: 'Oak Planks',
    family: 'palette',
    audioMaterial: 'wood',
    hasHiddenUnderside: false,
    hiddenTip: 'Exact 16×16 plank match for the bottom of a Crafting Table!',
    summary: 'Warm classic oak boards that camouflage hidden upside-facing Crafting Tables in ceilings.',
    baseHex: '#a8814a',
  },
  {
    id: 'andesite',
    name: 'Andesite',
    family: 'nature',
    audioMaterial: 'stone',
    hasHiddenUnderside: false,
    hiddenTip: 'Combine with Stone + Glow Lichen overlay to get 4 natural rock variations from 2 blocks.',
    summary: 'Cool mottled grey igneous rock ideal alongside Stone and Glow Lichen overlays.',
    baseHex: '#848688',
  },
  {
    id: 'jungle_planks',
    name: 'Jungle Planks',
    family: 'palette',
    audioMaterial: 'wood',
    hasHiddenUnderside: false,
    hiddenTip: 'Warm peachy timber that transitions cleanly through Bee Nests toward Gold Blocks.',
    summary: 'Warm amber-rose plank siding used to launch golden honey gradients.',
    baseHex: '#a27452',
  },
  {
    id: 'gold_block',
    name: 'Block of Gold',
    family: 'palette',
    audioMaterial: 'copper',
    hasHiddenUnderside: false,
    hiddenTip: 'Gilded highlight paired with Bee Nest & Jungle Planks for warm treasure rooms.',
    summary: 'Bright beveled gold metallic cube anchored cleanly by honey Bee Nest midtones.',
    baseHex: '#f5c736',
  },
  {
    id: 'copper_block',
    name: 'Block of Copper',
    family: 'copper',
    audioMaterial: 'copper',
    hasHiddenUnderside: false,
    summary: 'Shifts smoothly across 4 oxidation stages: Fresh Orange -> Exposed -> Weathered -> Oxidized Teal.',
    baseHex: '#c06c44',
  },
  {
    id: 'quartz_pillar',
    name: 'Quartz Pillar',
    family: 'palette',
    audioMaterial: 'quartz',
    hasHiddenUnderside: false,
    summary: 'Clean, bright ivory vertical flutes beloved for modern architecture and colonnades.',
    baseHex: '#ebe6de',
  },
  {
    id: 'calcite',
    name: 'Calcite',
    family: 'palette',
    audioMaterial: 'stone',
    hasHiddenUnderside: false,
    summary: 'Soft matte white mineral ramp with subtle diagonal cool-grey crystalline veins.',
    baseHex: '#e2e2dc',
  },
  {
    id: 'polished_diorite',
    name: 'Polished Diorite',
    family: 'palette',
    audioMaterial: 'stone',
    hasHiddenUnderside: false,
    summary: 'Crisp beveled white-and-ash tile grid with subtle value dithering.',
    baseHex: '#d4d4d8',
  },
  {
    id: 'pale_oak_log',
    name: 'Stripped Pale Oak',
    family: 'palette',
    audioMaterial: 'wood',
    hasHiddenUnderside: false,
    summary: 'Smooth, desaturated warm-grey vertical grain ideal for cozy or Nordic builds.',
    baseHex: '#9c928b',
  },
  {
    id: 'mushroom_stem',
    name: 'Mushroom Stem',
    family: 'palette',
    audioMaterial: 'wood',
    hasHiddenUnderside: false,
    summary: 'Warm cream fibrous texture favored for plaster walls and organic cottages.',
    baseHex: '#cfc9be',
  },
  {
    id: 'amethyst_block',
    name: 'Block of Amethyst',
    family: 'nature',
    audioMaterial: 'amethyst',
    hasHiddenUnderside: false,
    summary: 'Faceted purple crystal grid famous for its ringing harmonic chime when walked on or mined.',
    baseHex: '#8b5cf6',
  },
  {
    id: 'grass_block',
    name: 'Grass Block',
    family: 'nature',
    audioMaterial: 'grass',
    hasHiddenUnderside: false,
    summary: 'Soft mossy turf top over earthen dirt sides — classic muted natural footstep feel.',
    baseHex: '#5a8f3d',
  },
  {
    id: 'stone',
    name: 'Stone',
    family: 'nature',
    audioMaterial: 'stone',
    hasHiddenUnderside: false,
    summary: 'Seamless 16×16 tiling gray stonework with subtle horizontal value ramps.',
    baseHex: '#7d7d7d',
  },
];

export interface BuildMoodPalette {
  id: BuildMood;
  label: string;
  description: string;
  blockIds: string[];
  copperStage?: CopperStage;
}

export const BUILD_MOOD_PALETTES: BuildMoodPalette[] = [
  {
    id: 'modern_bright',
    label: 'Modern Bright',
    description: 'Clean ivory & alabaster gradient using Quartz Pillars, Calcite, Polished Diorite, and Pale Oak.',
    blockIds: ['quartz_pillar', 'calcite', 'polished_diorite', 'pale_oak_log'],
  },
  {
    id: 'cozy_cottage',
    label: 'Cozy Cottage',
    description: 'Warm organic timber & plaster blend with Mushroom Stem, Loom, Composter, and Pale Oak.',
    blockIds: ['mushroom_stem', 'pale_oak_log', 'loom', 'composter'],
  },
  {
    id: 'medieval_stone',
    label: 'Medieval Workshop',
    description: 'Tactile Stone, Smithing Table, Grass, and Amethyst accents for keeps and smithies.',
    blockIds: ['stone', 'smithing_table', 'grass_block', 'amethyst_block'],
  },
  {
    id: 'copper_patina',
    label: 'Copper Patina Ramp',
    description: 'Staged oxidation gradient pairing Burnished Copper with Calcite & Amethyst trim.',
    blockIds: ['copper_block', 'calcite', 'stone', 'amethyst_block'],
    copperStage: 2,
  },
  {
    id: 'hidden_tricks',
    label: 'Hidden Texture Tricks',
    description: 'Rotatable Barrels, Smithing ceilings, Spiral Shulker floors, and Glow Lichen stone overlays.',
    blockIds: ['barrel', 'smithing_table', 'shulker_box', 'glow_lichen'],
  },
];

function hash2d(x: number, y: number, seed: number): number {
  const n = Math.sin((x + 1) * 12.9898 + (y + 1) * 78.233 + seed * 37.719) * 43758.5453;
  return n - Math.floor(n);
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((v) => clampByte(v).toString(16).padStart(2, '0'))
      .join('')
  );
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16) || 0,
    parseInt(clean.slice(2, 4), 16) || 0,
    parseInt(clean.slice(4, 6), 16) || 0,
  ];
}

function mixHex(a: string, b: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  return rgbToHex(ar + (br - ar) * t, ag + (bg - ag) * t, ab + (bb - ab) * t);
}

/**
 * Shared exact 16x16 pixel formula for Oak Planks so Crafting Table's hidden underside
 * matches Oak Planks pixel-for-pixel (just like real Minecraft!).
 */
export function oakPlanksPixelColor(
  x: number,
  y: number,
  style: BlockTextureStyle = 'modern'
): string {
  const boost = style === 'classic' ? 1.2 : 0.9;
  const n = hash2d(x, y, 71);
  const plankRow = y % 4 === 0;
  const seam = (y < 8 && x === 7) || (y >= 8 && x === 13);
  if (plankRow || seam) return '#6b4d29';
  const shift = (n - 0.5) * 0.25 * boost;
  return mixHex('#96703d', '#b88f56', Math.max(0, Math.min(1, 0.5 + shift)));
}

function mushroomPoresPixelColor(x: number, y: number, seedShift: number): string {
  const h = hash2d(x, y, 107 + seedShift);
  const pore = (x + y * 2) % 5 === 0 || h > 0.78;
  return pore ? '#a78f65' : h < 0.24 ? '#d8c59e' : '#c9b489';
}

/**
 * Generates an exact 16x16 grid of hex colors following Minecraft's clean pixel-grid rules:
 * cohesive color ramps, subtle hue/value shifts, bevel borders, and distinct hidden undersides/backs.
 */
export function generate16x16FacePixels(
  blockId: string,
  face: BlockFaceKind,
  style: BlockTextureStyle = 'modern',
  copperStage: CopperStage = 0
): string[][] {
  const pixels: string[][] = Array.from({ length: 16 }, () => Array(16).fill('#7d7d7d'));
  const contrastBoost = style === 'classic' ? 1.25 : 0.85;
  const faceSeed = face === 'top' ? 1 : face === 'side' ? 2 : face === 'bottom' ? 3 : face === 'front' ? 4 : 5;

  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const n = (hash2d(x, y, faceSeed) - 0.5) * contrastBoost;
      const isOuterBorder = x === 0 || x === 15 || y === 0 || y === 15;
      const isInnerBevel = x === 1 || x === 14 || y === 1 || y === 14;

      if (blockId === 'smithing_table') {
        if (face === 'top') {
          let c = mixHex('#2b2f38', '#3e4450', 0.45 + n * 0.4);
          if (isOuterBorder) c = '#1b1d24';
          if ((y === 5 && x >= 4 && x <= 11) || (x === 7 && y >= 5 && y <= 11)) c = '#8b95a5';
          if (x >= 10 && x <= 12 && y >= 9 && y <= 12) c = '#c27d4b';
          pixels[y][x] = c;
        } else if (face === 'bottom') {
          // Hidden coffered dark-oak & terracotta underside ceiling pattern
          let c = '#4a2e1d';
          if (isOuterBorder) c = '#2b190f';
          else if ((x % 4 === 0 || y % 4 === 0) && x > 1 && x < 14 && y > 1 && y < 14) c = '#6e452b';
          else if ((x >= 5 && x <= 10) && (y >= 5 && y <= 10)) c = '#7c3f2e';
          else c = mixHex('#3d2517', '#543522', 0.5 + n * 0.35);
          pixels[y][x] = c;
        } else {
          if (y <= 2) {
            pixels[y][x] = mixHex('#272b34', '#393f4b', 0.5 + n * 0.4);
          } else {
            const plankBand = y % 4 === 0 ? -0.18 : 0;
            pixels[y][x] = mixHex('#4b2e1b', '#684229', 0.5 + n * 0.35 + plankBand);
          }
        }
      } else if (blockId === 'composter') {
        if (face === 'top') {
          if (x <= 1 || x >= 14 || y <= 1 || y >= 14) {
            pixels[y][x] = mixHex('#85572f', '#a26e3f', 0.5 + n * 0.3);
          } else {
            pixels[y][x] = mixHex('#3a2614', '#5c4024', 0.5 + n * 0.5);
          }
        } else if (face === 'bottom') {
          const diag = Math.abs(x - y) <= 1 || Math.abs(x + y - 15) <= 1;
          if (isOuterBorder) pixels[y][x] = '#5e3c1f';
          else if (diag) pixels[y][x] = mixHex('#744b27', '#8f5f34', 0.5 + n * 0.3);
          else pixels[y][x] = mixHex('#4e321a', '#634022', 0.5 + n * 0.3);
        } else {
          const hoop = y === 3 || y === 12;
          const slat = x % 4 === 0;
          pixels[y][x] = hoop
            ? '#52341b'
            : slat
              ? '#664223'
              : mixHex('#84572f', '#9f6d3d', 0.5 + n * 0.35);
        }
      } else if (blockId === 'loom') {
        if (face === 'top') {
          if (isOuterBorder || isInnerBevel) {
            pixels[y][x] = mixHex('#8f6840', '#ab8052', 0.5 + n * 0.3);
          } else if (x % 2 === 0) {
            pixels[y][x] = y % 3 === 0 ? '#d9483b' : '#ebe2d0';
          } else {
            pixels[y][x] = '#6e4e30';
          }
        } else if (face === 'bottom') {
          if (isOuterBorder) pixels[y][x] = '#6e4e30';
          else if (x === 7 || x === 8 || y === 7 || y === 8) pixels[y][x] = '#7d5938';
          else pixels[y][x] = mixHex('#9a734a', '#b08659', 0.5 + n * 0.3);
        } else if (face === 'front') {
          // Drawer-like recessed horizontal slots & handles
          const topSlot = y >= 4 && y <= 6 && x >= 3 && x <= 12;
          const botSlot = y >= 10 && y <= 12 && x >= 3 && x <= 12;
          const handle = (y === 5 || y === 11) && (x === 7 || x === 8);
          if (isOuterBorder) pixels[y][x] = '#6a4b2d';
          else if (handle) pixels[y][x] = '#cbb694';
          else if (topSlot || botSlot) pixels[y][x] = '#47301b';
          else pixels[y][x] = mixHex('#8e6943', '#a67d52', 0.5 + n * 0.3);
        } else {
          if (isOuterBorder) pixels[y][x] = '#755333';
          else if (x >= 3 && x <= 12 && y >= 3 && y <= 12) {
            pixels[y][x] = (x + y) % 3 === 0 ? '#c98a5b' : '#dfcdb2';
          } else {
            pixels[y][x] = mixHex('#946e46', '#ad8356', 0.5 + n * 0.3);
          }
        }
      } else if (blockId === 'barrel') {
        if (face === 'top') {
          // Lidded top with center handle notch
          const ring = isOuterBorder || isInnerBevel;
          const latch = x >= 6 && x <= 9 && y >= 6 && y <= 9;
          if (ring) pixels[y][x] = '#5e3f22';
          else if (latch) pixels[y][x] = '#382412';
          else pixels[y][x] = mixHex('#875d36', '#a07246', 0.5 + n * 0.3);
        } else if (face === 'bottom') {
          // Hidden cross-plank banded bottom usable on BOTH floors and ceilings!
          const cross = Math.abs(x - y) <= 1 || Math.abs(x + y - 15) <= 1;
          const band = x === 3 || x === 12 || y === 3 || y === 12;
          if (isOuterBorder) pixels[y][x] = '#492e17';
          else if (cross) pixels[y][x] = '#5c3c20';
          else if (band) pixels[y][x] = '#6e4a29';
          else pixels[y][x] = mixHex('#8b6038', '#a37548', 0.5 + n * 0.3);
        } else {
          // Vertical planks with two dark iron barrel hoops
          const ironHoop = y === 3 || y === 12;
          const stave = x % 4 === 0;
          if (ironHoop) pixels[y][x] = x % 3 === 0 ? '#3f444e' : '#565c68';
          else if (stave) pixels[y][x] = '#593b1f';
          else pixels[y][x] = mixHex('#835933', '#9d6e42', 0.5 + n * 0.35);
        }
      } else if (blockId === 'smoker') {
        if (face === 'top') {
          const dist = Math.hypot(x - 7.5, y - 7.5);
          if (dist < 4.4) pixels[y][x] = dist < 2.2 ? '#231f1e' : '#3d3735';
          else if (dist < 5.6) pixels[y][x] = '#57534e';
          else pixels[y][x] = mixHex('#664c34', '#7f5e41', 0.5 + n * 0.3);
        } else if (face === 'bottom') {
          // Smooth banded underside
          const ring = isOuterBorder || x === 4 || x === 11 || y === 4 || y === 11;
          pixels[y][x] = ring ? '#49494f' : mixHex('#6b6b73', '#7e7e86', 0.5 + n * 0.3);
        } else if (face === 'front') {
          const hearth = x >= 4 && x <= 11 && y >= 8 && y <= 13;
          const timberFrame = y <= 2 || x <= 2 || x >= 13;
          if (hearth) pixels[y][x] = '#1c1917';
          else if (timberFrame) pixels[y][x] = mixHex('#5f4329', '#755334', 0.5 + n * 0.3);
          else pixels[y][x] = mixHex('#57534e', '#78716c', 0.5 + n * 0.3);
        } else {
          const woodTrim = y <= 3 || y >= 13 || x <= 2 || x >= 13;
          pixels[y][x] = woodTrim
            ? mixHex('#5f4329', '#775536', 0.5 + n * 0.3)
            : mixHex('#57534e', '#78716c', 0.5 + n * 0.35);
        }
      } else if (blockId === 'blast_furnace') {
        if (face === 'top' || face === 'bottom') {
          // Smooth industrial dark-slab top/bottom
          const tileEdge = isOuterBorder || x === 8 || y === 8;
          pixels[y][x] = tileEdge ? '#34373e' : mixHex('#51555f', '#646975', 0.5 + n * 0.28);
        } else if (face === 'front') {
          const vent = y >= 7 && y <= 13 && x >= 4 && x <= 11;
          const bar = vent && (x % 2 === 0 || y === 9);
          if (vent) pixels[y][x] = bar ? '#272930' : '#111216';
          else pixels[y][x] = isOuterBorder ? '#2d3038' : mixHex('#4b4f58', '#616672', 0.5 + n * 0.3);
        } else {
          // Industrial grated & riveted iron sides/back
          const plateSeam = y === 4 || y === 11 || x === 4 || x === 11;
          const grateSlot = y >= 5 && y <= 10 && x >= 5 && x <= 10 && x % 2 === 0;
          if (grateSlot) pixels[y][x] = '#262930';
          else if (plateSeam || isOuterBorder) pixels[y][x] = '#32353d';
          else pixels[y][x] = mixHex('#525660', '#696e7a', 0.5 + n * 0.3);
        }
      } else if (blockId === 'stonecutter') {
        if (face === 'top') {
          const blade = y === 7 && x >= 3 && x <= 12;
          const teeth = (y === 6 || y === 8) && x >= 4 && x <= 11 && x % 2 === 0;
          if (blade || teeth) pixels[y][x] = '#d4d8df';
          else pixels[y][x] = isOuterBorder ? '#5d5f66' : mixHex('#85878f', '#9a9ca4', 0.5 + n * 0.3);
        } else if (face === 'bottom') {
          pixels[y][x] = isOuterBorder ? '#5f6168' : mixHex('#85878e', '#989aa2', 0.5 + n * 0.25);
        } else {
          const sawArc = y <= 5 && x >= 4 && x <= 11 && (y >= 2 || (x >= 6 && x <= 9));
          const sawTooth = sawArc && (x + y) % 2 === 0;
          if (sawArc) pixels[y][x] = sawTooth ? '#e2e8f0' : '#94a3b8';
          else pixels[y][x] = y === 6 ? '#4e5057' : mixHex('#7c7e86', '#94969e', 0.5 + n * 0.3);
        }
      } else if (blockId === 'oak_planks') {
        pixels[y][x] = oakPlanksPixelColor(x, y, style);
      } else if (blockId === 'crafting_table') {
        if (face === 'top') {
          const gridLine = x === 4 || x === 8 || x === 12 || y === 4 || y === 8 || y === 12;
          pixels[y][x] = isOuterBorder ? '#593b1a' : gridLine ? '#472c12' : n > 0 ? '#c4935a' : '#ad7d45';
        } else if (face === 'bottom') {
          // Secret: identical 16x16 pixel grid to Oak Planks!
          pixels[y][x] = oakPlanksPixelColor(x, y, style);
        } else {
          const saw = x >= 3 && x <= 6 && y >= 4 && y <= 10;
          const hammer = x >= 10 && x <= 12 && y >= 4 && y <= 11;
          pixels[y][x] = isOuterBorder ? '#593b1a' : saw ? '#94a3b8' : hammer ? '#64748b' : n > 0 ? '#9c6e38' : '#855b2b';
        }
      } else if (blockId === 'daylight_detector') {
        if (face === 'top') {
          const cellEdge = x % 4 === 0 || y % 4 === 0;
          pixels[y][x] = isOuterBorder ? '#3f4552' : cellEdge ? '#5b677a' : n > 0 ? '#93c5fd' : '#cbd5e1';
        } else if (face === 'bottom') {
          // Rich wooden grid underside for ornate ceilings
          const beam = x % 4 === 0 || y % 4 === 0 || isOuterBorder;
          pixels[y][x] = beam ? '#4d3319' : mixHex('#78522d', '#92673c', 0.5 + n * 0.3);
        } else {
          pixels[y][x] = y <= 2 ? '#475569' : mixHex('#6b4d29', '#835f34', 0.5 + n * 0.3);
        }
      } else if (blockId === 'furnace') {
        if (face === 'front') {
          if (x >= 4 && x <= 11 && y >= 7 && y <= 13) pixels[y][x] = '#18181b';
          else if (x >= 4 && x <= 11 && y >= 2 && y <= 4) pixels[y][x] = '#27272a';
          else pixels[y][x] = isOuterBorder ? '#4f4f57' : mixHex('#6d6d75', '#878791', 0.5 + n * 0.35);
        } else if (face === 'back') {
          // Distinct clean lined smooth stone brick back face (cheaper blast-furnace alternative)
          const line = y % 4 === 0 || isOuterBorder;
          const seam = (y % 8 < 4 ? x === 7 : x === 11 || x === 3);
          pixels[y][x] = line || seam ? '#51515a' : mixHex('#75757f', '#898994', 0.5 + n * 0.3);
        } else if (face === 'top' || face === 'bottom') {
          const slabRim = isOuterBorder || x === 8 || y === 8;
          pixels[y][x] = slabRim ? '#57575f' : mixHex('#7c7c85', '#8f8f99', 0.5 + n * 0.25);
        } else {
          const band = y === 4 || y === 11;
          pixels[y][x] = band ? '#585860' : mixHex('#6f6f78', '#868690', 0.5 + n * 0.35);
        }
      } else if (blockId === 'observer') {
        if (face === 'front') {
          if (x >= 4 && x <= 11 && y >= 4 && y <= 11) {
            const eye = (x === 5 || x === 10) && y === 6;
            const mouth = y === 9 && x >= 6 && x <= 9;
            pixels[y][x] = eye ? '#f8fafc' : mouth ? '#1e293b' : '#475569';
          } else {
            pixels[y][x] = isOuterBorder ? '#38383f' : mixHex('#56565f', '#6b6b75', 0.5 + n * 0.3);
          }
        } else if (face === 'back') {
          // Distinct single redstone dot output face!
          const dotCore = x >= 6 && x <= 9 && y >= 6 && y <= 9;
          const dotRing = x >= 5 && x <= 10 && y >= 5 && y <= 10;
          if (dotCore) pixels[y][x] = '#ef4444';
          else if (dotRing) pixels[y][x] = '#7f1d1d';
          else pixels[y][x] = isOuterBorder ? '#323238' : mixHex('#4f4f58', '#62626c', 0.5 + n * 0.3);
        } else if (face === 'top') {
          // Distinct top arrow pointing forward
          const arrowShaft = (x === 7 || x === 8) && y >= 4 && y <= 12;
          const arrowHead = (y === 4 && x >= 5 && x <= 10) || (y === 3 && x >= 6 && x <= 9) || (y === 2 && (x === 7 || x === 8));
          pixels[y][x] = arrowShaft || arrowHead ? '#dc2626' : isOuterBorder ? '#38383f' : mixHex('#57534e', '#6c6863', 0.5 + n * 0.3);
        } else {
          // Striped industrial stone sides & bottom
          const stripe = y % 4 === 0 || isOuterBorder;
          pixels[y][x] = stripe ? '#3c3c44' : mixHex('#585862', '#6f6f79', 0.5 + n * 0.3);
        }
      } else if (blockId === 'piston') {
        if (face === 'top') {
          // Warm framed oak floor plank face
          pixels[y][x] = isOuterBorder ? '#6b4d29' : oakPlanksPixelColor(x, y, style);
        } else if (face === 'bottom') {
          const seam = x % 4 === 0 || y % 4 === 0;
          pixels[y][x] = seam ? '#4f5158' : mixHex('#6c6f78', '#7d808a', 0.5 + n * 0.3);
        } else {
          if (y < 4) pixels[y][x] = isOuterBorder ? '#6b4d29' : '#a8814a';
          else if (y === 4 || y === 12) pixels[y][x] = '#3f434c';
          else pixels[y][x] = isOuterBorder ? '#475569' : mixHex('#646b75', '#7b828e', 0.5 + n * 0.35);
        }
      } else if (blockId === 'bee_nest') {
        if (face === 'top' || face === 'bottom') {
          const ring = isOuterBorder || x === 4 || x === 11 || y === 4 || y === 11;
          pixels[y][x] = ring ? '#c18c37' : mixHex('#dba64b', '#ebc069', 0.5 + n * 0.3);
        } else {
          const band = y % 3 === 0;
          const hole = face === 'front' && x >= 5 && x <= 10 && y >= 7 && y <= 10;
          if (hole) pixels[y][x] = '#36220a';
          else if (band) pixels[y][x] = '#b6802b';
          else pixels[y][x] = mixHex('#cf9b42', '#eab85e', 0.5 + n * 0.35);
        }
      } else if (blockId === 'beehive') {
        if (face === 'top' || face === 'bottom') {
          // Clean warm wooden plank floor face!
          const plank = y % 4 === 0;
          const seam = (y < 8 && x === 5) || (y >= 8 && x === 11);
          pixels[y][x] = plank || seam ? '#826137' : mixHex('#a57d4a', '#bd9259', 0.5 + n * 0.25);
        } else {
          const slit = (y === 5 || y === 10) && x >= 3 && x <= 12;
          const trim = y === 0 || y === 7 || y === 15;
          if (slit && face === 'front') pixels[y][x] = '#382510';
          else if (trim) pixels[y][x] = '#7b5b33';
          else pixels[y][x] = mixHex('#a07846', '#ba8f57', 0.5 + n * 0.3);
        }
      } else if (blockId === 'chiseled_bookshelf') {
        if (face === 'top' || face === 'bottom') {
          const grain = y % 4 === 0 || isOuterBorder;
          pixels[y][x] = grain ? '#6b4d2b' : mixHex('#8e693e', '#a37b4b', 0.5 + n * 0.25);
        } else if (face === 'front') {
          const shelfBar = y === 0 || y === 7 || y === 8 || y === 15;
          const divider = x === 0 || x === 5 || x === 10 || x === 15;
          if (shelfBar || divider) pixels[y][x] = '#73532f';
          else pixels[y][x] = mixHex('#322112', '#47301b', 0.5 + n * 0.3);
        } else {
          const plank = y % 4 === 0 || isOuterBorder;
          pixels[y][x] = plank ? '#6d4e2b' : mixHex('#8b673d', '#9e7749', 0.5 + n * 0.3);
        }
      } else if (blockId === 'shulker_box') {
        if (face === 'bottom') {
          // Hidden decorative spiral bottom texture revealed when placed upside-down!
          const spiral =
            isOuterBorder ||
            ((x >= 2 && x <= 13 && (y === 2 || y === 13)) ||
              (y >= 2 && y <= 13 && x === 13) ||
              (y >= 4 && y <= 11 && x === 2) ||
              (x >= 4 && x <= 11 && (y === 4 || y === 11)) ||
              (y >= 6 && y <= 9 && (x === 4 || x === 11)) ||
              (x >= 6 && x <= 9 && y === 6));
          pixels[y][x] = spiral ? '#58256e' : mixHex('#8648a1', '#9c5bb8', 0.5 + n * 0.25);
        } else {
          const rim = y === 7 || y === 8;
          const clasp = face === 'front' && x >= 6 && x <= 9 && y >= 6 && y <= 9;
          if (clasp) pixels[y][x] = '#d6b4e6';
          else if (rim) pixels[y][x] = '#55246b';
          else if (isOuterBorder) pixels[y][x] = '#5d2875';
          else pixels[y][x] = mixHex('#7b3c96', '#9452b0', 0.5 + n * 0.3);
        }
      } else if (blockId === 'red_mushroom_block') {
        if (face === 'bottom') {
          pixels[y][x] = mushroomPoresPixelColor(x, y, faceSeed);
        } else {
          const spot =
            (x >= 2 && x <= 4 && y >= 2 && y <= 4) ||
            (x >= 10 && x <= 13 && y >= 3 && y <= 6) ||
            (x >= 4 && x <= 7 && y >= 9 && y <= 12) ||
            (x >= 11 && x <= 13 && y >= 11 && y <= 13);
          pixels[y][x] = spot ? '#f3ece0' : mixHex('#9f211e', '#c9342d', 0.5 + n * 0.35);
        }
      } else if (blockId === 'mushroom_pores') {
        pixels[y][x] = mushroomPoresPixelColor(x, y, faceSeed);
      } else if (blockId === 'glow_lichen') {
        // Teal moss filigree with warm amber glowing spores over cool grey stone preview
        const branch =
          ((x + y) % 5 === 0 && hash2d(x, y, 21) > 0.35) ||
          ((x * 2 - y + 16) % 7 === 0 && hash2d(x, y, 29) > 0.4);
        const spore = branch && hash2d(x, y, 91) > 0.62;
        if (spore) pixels[y][x] = '#fde68a';
        else if (branch) pixels[y][x] = '#63a893';
        else pixels[y][x] = mixHex('#4b5357', '#5d666b', 0.5 + n * 0.25);
      } else if (blockId === 'sculk_vein') {
        const vein = ((x * 3 + y * 2) % 6 === 0 && hash2d(x, y, 47) > 0.28) || (x === y && hash2d(x, y, 11) > 0.45);
        const node = vein && hash2d(x, y, 63) > 0.65;
        if (node) pixels[y][x] = '#22d3ee';
        else if (vein) pixels[y][x] = '#0c4a6e';
        else pixels[y][x] = mixHex('#07131a', '#0f232e', 0.5 + n * 0.3);
      } else if (blockId === 'painting_back') {
        const cross = x === 0 || x === 15 || y === 0 || y === 15 || Math.abs(x - y) <= 0;
        const grain = x % 3 === 0 && n > 0.1;
        pixels[y][x] = cross ? '#6a4b2a' : grain ? '#815e38' : mixHex('#926d44', '#a88153', 0.5 + n * 0.35);
      } else if (blockId === 'azalea_bush') {
        const blossom =
          (x === 4 && y === 4) ||
          (x === 11 && y === 5) ||
          (x === 7 && y === 10) ||
          (x === 12 && y === 11);
        if (blossom) pixels[y][x] = '#f472b6';
        else pixels[y][x] = mixHex('#3c6821', '#649a3d', 0.5 + n * 0.45);
      } else if (blockId === 'moss_block') {
        pixels[y][x] = mixHex('#466923', '#6b943a', 0.5 + n * 0.45);
      } else if (blockId === 'andesite') {
        const speck = hash2d(x, y, 53);
        pixels[y][x] = speck > 0.8 ? '#9ea0a3' : speck < 0.22 ? '#67696c' : mixHex('#7d7f82', '#8f9194', 0.5 + n * 0.3);
      } else if (blockId === 'jungle_planks') {
        const plankRow = y % 4 === 0;
        const seam = (y < 8 && x === 8) || (y >= 8 && x === 3);
        pixels[y][x] = plankRow || seam ? '#7a5236' : mixHex('#9a6c4b', '#b5835e', 0.5 + n * 0.3);
      } else if (blockId === 'gold_block') {
        const glint = (x === 3 && y === 3) || (x === 4 && y === 4);
        if (isOuterBorder) pixels[y][x] = '#c79318';
        else if (isInnerBevel || glint) pixels[y][x] = '#fef08a';
        else pixels[y][x] = mixHex('#eab308', '#facc15', 0.5 + n * 0.35);
      } else if (blockId === 'copper_block') {
        const stageRamps: Record<CopperStage, [string, string, string]> = {
          0: ['#b05a33', '#d97b4c', '#e6996b'],
          1: ['#9c6548', '#b87d5b', '#769a87'],
          2: ['#67947e', '#84b099', '#a67454'],
          3: ['#3b8779', '#52ad9d', '#73c7b6'],
        };
        const [dark, mid, accent] = stageRamps[copperStage];
        const tileLine = x % 8 === 0 || y % 8 === 0;
        let c = mixHex(dark, mid, 0.5 + n * 0.4);
        if (tileLine) c = dark;
        else if (isInnerBevel || hash2d(x, y, 19 + copperStage) > 0.72) c = accent;
        pixels[y][x] = c;
      } else if (blockId === 'quartz_pillar') {
        if (face === 'top' || face === 'bottom') {
          const ring = x === 2 || x === 13 || y === 2 || y === 13;
          pixels[y][x] = ring ? '#d6cfc2' : mixHex('#ebe6dc', '#f6f3ec', 0.5 + n * 0.25);
        } else {
          const groove = x % 4 === 0;
          pixels[y][x] = groove
            ? '#d5cec0'
            : mixHex('#ebe6dc', '#f7f4ed', 0.55 + n * 0.2);
        }
      } else if (blockId === 'calcite') {
        const diag = ((x + y) % 7 === 0) || ((x + y + 1) % 11 === 0);
        pixels[y][x] = diag
          ? mixHex('#c8c9c2', '#d7d8d1', 0.5 + n * 0.3)
          : mixHex('#e2e2db', '#f1f1ec', 0.5 + n * 0.3);
      } else if (blockId === 'polished_diorite') {
        if (isOuterBorder) {
          pixels[y][x] = '#a1a1aa';
        } else if (isInnerBevel) {
          pixels[y][x] = '#e4e4e7';
        } else {
          const speckle = hash2d(x, y, 42);
          pixels[y][x] = speckle > 0.8 ? '#9ca3af' : speckle < 0.22 ? '#f4f4f5' : '#d4d4d8';
        }
      } else if (blockId === 'pale_oak_log') {
        if (face === 'top' || face === 'bottom') {
          const dist = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
          pixels[y][x] = dist > 5.5 ? '#857b75' : dist % 2 < 1 ? '#b2a8a0' : '#9d938c';
        } else {
          const streak = (x * 3 + Math.floor(hash2d(x, y, 7) * 2)) % 5 === 0;
          pixels[y][x] = streak
            ? '#847a74'
            : mixHex('#9c928b', '#b8aea6', 0.5 + n * 0.3);
        }
      } else if (blockId === 'mushroom_stem') {
        const pore = hash2d(x, y, 31) > 0.84;
        pixels[y][x] = pore
          ? '#b8b0a2'
          : mixHex('#ccc5b8', '#ded8cd', 0.5 + n * 0.3);
      } else if (blockId === 'amethyst_block') {
        const crystalEdge = Math.abs(x - y) <= 1 || Math.abs(x + y - 15) <= 1;
        const sparkle = hash2d(x, y, 88) > 0.86;
        if (sparkle) pixels[y][x] = '#e9d5ff';
        else if (crystalEdge) pixels[y][x] = '#a855f7';
        else pixels[y][x] = mixHex('#5b21b6', '#7c3aed', 0.5 + n * 0.45);
      } else if (blockId === 'grass_block') {
        if (face === 'top') {
          pixels[y][x] = mixHex('#4b7c2f', '#6ca945', 0.5 + n * 0.45);
        } else if (face === 'bottom') {
          pixels[y][x] = mixHex('#66462d', '#845b3b', 0.5 + n * 0.45);
        } else {
          const grassDepth = 3 + Math.floor(hash2d(x, 0, 12) * 3);
          pixels[y][x] =
            y < grassDepth
              ? mixHex('#4b7c2f', '#6ca945', 0.5 + n * 0.4)
              : mixHex('#66462d', '#865c3c', 0.5 + n * 0.45);
        }
      } else {
        // Default Stone
        const band = y % 5 === 0 ? -0.15 : 0;
        pixels[y][x] = mixHex('#686868', '#8d8d8d', 0.5 + n * 0.45 + band);
      }
    }
  }

  return pixels;
}

export interface TactileSoundProfile {
  material: BlockAudioMaterial;
  label: string;
  baseHz: number;
  harmonicHz?: number;
  noiseLevel: number;
  decaySec: number;
}

export function getTactileSoundProfile(
  material: BlockAudioMaterial,
  action: 'step' | 'place' | 'mine'
): TactileSoundProfile {
  const actionPitch = action === 'place' ? 1.15 : action === 'mine' ? 0.85 : 1.0;
  switch (material) {
    case 'amethyst':
      return {
        material,
        label: `Ringing Amethyst (${action})`,
        baseHz: Math.round(1046 * actionPitch),
        harmonicHz: Math.round(1568 * actionPitch),
        noiseLevel: 0.05,
        decaySec: action === 'mine' ? 0.42 : 0.34,
      };
    case 'grass':
      return {
        material,
        label: `Soft Grass/Turf (${action})`,
        baseHz: Math.round(160 * actionPitch),
        noiseLevel: 0.45,
        decaySec: 0.14,
      };
    case 'copper':
      return {
        material,
        label: `Metallic Copper (${action})`,
        baseHz: Math.round(520 * actionPitch),
        harmonicHz: Math.round(785 * actionPitch),
        noiseLevel: 0.1,
        decaySec: 0.24,
      };
    case 'quartz':
      return {
        material,
        label: `Bright Quartz (${action})`,
        baseHz: Math.round(660 * actionPitch),
        harmonicHz: Math.round(990 * actionPitch),
        noiseLevel: 0.08,
        decaySec: 0.18,
      };
    case 'wood':
      return {
        material,
        label: `Resonant Timber (${action})`,
        baseHz: Math.round(230 * actionPitch),
        noiseLevel: 0.22,
        decaySec: 0.15,
      };
    case 'stone':
    default:
      return {
        material: 'stone',
        label: `Crisp Stone (${action})`,
        baseHz: Math.round(310 * actionPitch),
        noiseLevel: 0.28,
        decaySec: 0.12,
      };
  }
}

export function playBlockTactileSound(
  material: BlockAudioMaterial,
  action: 'step' | 'place' | 'mine'
): TactileSoundProfile {
  const profile = getTactileSoundProfile(material, action);
  if (typeof window === 'undefined') return profile;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return profile;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.18, now);
    master.gain.exponentialRampToValueAtTime(0.001, now + profile.decaySec);
    master.connect(ctx.destination);

    const osc = ctx.createOscillator();
    osc.type = material === 'amethyst' || material === 'copper' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(profile.baseHz, now);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(60, profile.baseHz * (action === 'mine' ? 0.68 : 0.88)),
      now + profile.decaySec
    );
    osc.connect(master);
    osc.start(now);
    osc.stop(now + profile.decaySec);

    if (profile.harmonicHz) {
      const harm = ctx.createOscillator();
      harm.type = 'sine';
      harm.frequency.setValueAtTime(profile.harmonicHz, now);
      const hGain = ctx.createGain();
      hGain.gain.setValueAtTime(0.1, now);
      hGain.gain.exponentialRampToValueAtTime(0.001, now + profile.decaySec);
      harm.connect(hGain);
      hGain.connect(ctx.destination);
      harm.start(now);
      harm.stop(now + profile.decaySec);
    }

    if (profile.noiseLevel > 0.06) {
      const bufferSize = Math.floor(ctx.sampleRate * Math.min(0.12, profile.decaySec));
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * profile.noiseLevel;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = material === 'grass' ? 650 : 1400;
      noise.connect(filter);
      filter.connect(master);
      noise.start(now);
    }

    setTimeout(() => void ctx.close().catch(() => {}), Math.ceil(profile.decaySec * 1000) + 120);
  } catch {
    // Headless or blocked autoplay contexts safely return profile metadata
  }
  return profile;
}
