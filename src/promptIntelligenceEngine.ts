// ============================================================================
// Prompt Intelligence & Optimizer Engine (Complete 18-File Corpus Upgrade)
// Built from full analysis of all 14 + 4 attached prompt files (31,537 lines):
//   - Multi-prompt KEYWORDS(...) / typo variants / numbered-scene parser
//   - Structured field grammar (VISUAL STYLE, GENRE, LENS SIZE, ASPECT RATIO, ...)
//   - Midjourney/CLI flags (--v, --q, --ar, --no, -neg "...")
//   - Template tokens ([keyword 1], [Location], <Bible Verse>, ...)
//   - "made of ..." material modifier extractor
//   - Optical / lens / ISO / bit-depth / render-engine / imaging-mode detector
//   - Apophatic Global Negative + per-archetype NEGATIVE ADD-ON + conflict reconciler
//   - Multi-channel signal decomposition (subject/env/materials/optics/lighting/motion)
//   - Multi-shot latent Storyboard Decomposer (up to 32 non-overlapping shots)
//   - 9 Optimizer/Compiler modes (Footers 1-6, JSON pos/neg, Delta Variant)
//   - 18 Corpus-derived 3D scene presets & archetype detector
// Pure module: zero DOM or Three.js dependencies.
// ============================================================================

export type PromptAspectRatio = '16:9' | '9:16' | '1:1' | '2:1';

export type PromptImagingMode =
  | 'standard'
  | 'sem_micro'
  | 'infrared'
  | 'ultraviolet'
  | 'xray'
  | 'sabattier';

export type PromptColorPipeline =
  | 'acescg_hdr'
  | 'technicolor'
  | 'cinecolor'
  | 'kodachrome'
  | 'ntsc_composite'
  | 'cga_artifact'
  | 'srgb_standard';

export type PromptShotAngle =
  | 'wide_establishing'
  | 'water_level'
  | 'macro_detail'
  | 'side_profile'
  | 'low_angle_hero'
  | 'aerial_overview'
  | 'dynamic_motion'
  | 'reflection_closeup';

export type PromptOptimizerMode =
  | 'auto'
  | 'detailed_3000'
  | 'quantum_hdri_32k'
  | 'compact_480'
  | 'legend_comma'
  | 'scientific_clean'
  | 'unified_consolidate'
  | 'delta_variant'
  | 'json_pos_neg';

export type PromptLightingMood =
  | 'eclipse'
  | 'golden_hour'
  | 'sunset'
  | 'sunrise'
  | 'twilight'
  | 'night_neon'
  | 'moonlight'
  | 'underwater'
  | 'space'
  | 'storm'
  | 'studio'
  | 'daylight';

export type PromptComposition =
  | 'wide'
  | 'centered'
  | 'rule_of_thirds'
  | 'closeup'
  | 'aerial'
  | 'low_angle';

export type CorpusArchetypeId =
  | 'mountain_lake_eclipse'
  | 'underwater_coral_reef'
  | 'biopunk_forest'
  | 'cyberpunk_city'
  | 'steampunk_airship'
  | 'cosmic_black_hole'
  | 'alien_zythoria'
  | 'tropical_paradise'
  | 'sacred_sanctuary'
  | 'crystal_table_vignette'
  | 'post_apocalyptic'
  | 'enchanted_forest_oasis'
  | 'crystal_ocean_metropolis'
  | 'biopunk_biotech_lab'
  | 'prism_mushroom_fairyland'
  | 'quantum_wormhole_lake'
  | 'contrast_diptych'
  | 'surreal_citrus_vignette';

export interface ParsedKeywordBlock {
  title: string;
  rawLabel: string;
  body: string;
}

export interface ParsedPromptFlags {
  version?: string;
  quality?: string;
  aspectRatio?: string;
  no: string[];
  neg: string[];
  other: string[];
}

export interface PromptOpticsProfile {
  focalMm: number;
  fovDeg: number;
  apertureFStop?: number;
  shutterSpeed?: string;
  anamorphicFlare: boolean;
  godRays: boolean;
  caustics: boolean;
  bokeh: boolean;
  sss: boolean;
  chromaticAberration: boolean;
  bioluminescence: boolean;
  diffraction: boolean;
  ssr: boolean;
  panorama360: boolean;
  microPhotography: boolean;
}

export interface PromptResolutionSpec {
  label: string;
  aspectRatio: PromptAspectRatio;
  renderWidth: number;
  renderHeight: number;
  hdr: boolean;
}

export interface PromptQualityGuardrails {
  cleanTopology: boolean;
  anatomicalSymmetry: boolean;
  noDeformation: boolean;
  groundedContacts: boolean;
  photorealisticPbr: boolean;
  scientificTerminology: boolean;
  noCartoonShading: boolean;
  humanPresenceExcluded: boolean;
}

export interface PromptNegativeReconciliation {
  active: string[];
  removedConflicts: string[];
  archetypeAddons: string[];
}

export interface PromptChannels {
  subject: string;
  environment: string;
  materials: string[];
  optics: string[];
  lighting: string;
  motion: string;
  negative: string[];
}

export interface PromptStoryboardShot {
  index: number;
  title: string;
  angle: PromptShotAngle;
  prompt: string;
  focalMm: number;
  durationSec: number;
}

export interface PromptIntelligenceReport {
  rawPrompt: string;
  cleanedText: string;
  charCount: number;
  blocks: ParsedKeywordBlock[];
  structuredFields: Record<string, string>;
  flags: ParsedPromptFlags;
  templateTokens: string[];
  negativeKeywords: string[];
  negativeReconciliation: PromptNegativeReconciliation;
  materialModifiers: string[];
  renderTechniques: string[];
  renderEngineHint?: string;
  imagingMode: PromptImagingMode;
  colorPipeline: PromptColorPipeline;
  isoSpeed?: number;
  bitDepth?: '8-bit' | '16-bit' | '32-bit EXR';
  lightingMood: PromptLightingMood;
  composition: PromptComposition;
  optics: PromptOpticsProfile;
  resolution: PromptResolutionSpec;
  guardrails: PromptQualityGuardrails;
  channels: PromptChannels;
  storyboard: PromptStoryboardShot[];
  detectedArchetypes: CorpusArchetypeId[];
  primaryArchetype: CorpusArchetypeId | null;
  emojiCount: number;
  qualityScore: number;
}

export interface CorpusScenePreset {
  id: CorpusArchetypeId;
  label: string;
  aspectRatio: PromptAspectRatio;
  prompt: string;
}

// ---------- Core Corpus Constants ----------

export const DEFAULT_NEGATIVE_KEYWORDS: readonly string[] = [
  'deformed',
  'deformity',
  'deformities',
  'malfunctioned body parts',
  'extra hands',
  'extra faces',
  'extra legs',
  'unrealistic shape',
  'weird face',
  'low quality',
  'funkiness',
  'cartoon',
  'fake',
  'ugly',
];

export const GLOBAL_NEGATIVE_GUARDRAILS: readonly string[] = [
  'deformed',
  'deformity',
  'extra hands',
  'extra faces',
  'extra legs',
  'malfunctioned body parts',
  'unrealistic shape',
  'weird face',
  'low quality',
  'fog blackout',
  'washed-out sky',
  'washed-out background',
  'broken horizon',
  'broken geometry',
  'cartoon',
  'toy proportions',
  'doll',
  'photo watermark',
  'fragmented collage',
  'unclear subject',
  'low contrast',
];

export const ARCHETYPE_NEGATIVE_ADDONS: Readonly<Record<CorpusArchetypeId, readonly string[]>> = {
  mountain_lake_eclipse: ['storm', 'pollution', 'city skyline', 'muddy water', 'harsh noon light', 'fog blackout', 'washed-out sky', 'broken horizon'],
  underwater_coral_reef: ['dry desert', 'fish on land', 'polluted water', 'submarine hulls', 'harsh flash'],
  biopunk_forest: ['plain pine woods', 'dull mushrooms', 'daylight haze', 'no magic', 'ruined slums'],
  cyberpunk_city: ['ruined slums', 'dead plants', 'empty streets', 'low-tech village', 'flat lighting'],
  steampunk_airship: ['modern skyscrapers', 'plastic props', 'neon signage', 'bright office lights'],
  cosmic_black_hole: ['cartoon vortex', 'spiral logo', 'fireworks', 'lava planet', 'flat circle', 'random nebula blobs'],
  alien_zythoria: ['ordinary park', 'urban highway', 'plastic props', 'flat illustration', 'daylight haze'],
  tropical_paradise: ['storm clouds', 'heavy rain', 'polluted water', 'industrial pier', 'washed-out sky'],
  sacred_sanctuary: ['plain auditorium', 'bare walls', 'iconless room', 'modern church stage', 'neon graffiti', 'flat poster'],
  crystal_table_vignette: ['kitchen counter', 'urban backdrop', 'plastic props', 'harsh flash', 'blurry glass'],
  post_apocalyptic: ['bright office lights', 'spotless suburbia', 'cartoon debris', 'plastic props'],
  enchanted_forest_oasis: ['plain pine woods', 'crowded city', 'roads', 'power lines', 'harsh noon light'],
  crystal_ocean_metropolis: ['dry desert', 'fish on land', 'polluted water', 'submarine hulls', 'empty void'],
  biopunk_biotech_lab: ['medical gore', 'lab mess', 'cartoon chromosomes', 'blurry microscope view', 'rusty dungeon'],
  prism_mushroom_fairyland: ['plain pine woods', 'dull mushrooms', 'bright office lights', 'modern streetlamp', 'plastic props', 'daytime sky'],
  quantum_wormhole_lake: ['spaceship interior', 'corridor', 'urban tunnel', 'broken geometry', 'cartoon vortex', 'spiral logo'],
  contrast_diptych: ['flat monochrome wash', 'conflicting styles', 'unclear subject', 'fragmented collage', 'muddy contrast'],
  surreal_citrus_vignette: ['rotting fruit', 'kitchen counter', 'urban backdrop', 'mold', 'cartoon face'],
};

const CONFLICT_RULES: ReadonlyArray<{ negRe: RegExp; posRe: RegExp }> = [
  { negRe: /^(3d|3d render|cgi)$/i, posRe: /\b(3d|pbr|unreal\s+engine|blender|cycles|eevee|octane|redshift|raytracing|path\s+tracing|three\.js)\b/ },
  { negRe: /^(camera|photograph|picture|image)$/i, posRe: /\b(camera|lens|\d{2,3}\s?mm|f\/\d|iso\s?\d|photoreal\w*|photograph\w*|bokeh|anamorphic|shutter|macro)\b/ },
  { negRe: /^video$/i, posRe: /\b(video|cinematic|movie|film|sequence|animation|motion|pan|dolly|orbit|crane|timeline)\b/ },
  { negRe: /^(scifi|sci-fi|science fiction)$/i, posRe: /\b(sci[- ]?fi|cyberpunk|biopunk|futuristic|wormhole|quantum|spaceship|alien|zythoria|hologram|cyborg|nanotech)\b/ },
  { negRe: /^(fantasy|myth|fairytale|legend)$/i, posRe: /\b(fantasy|enchanted|fairy|fairyland|mystic|magical|mythic|dragon|elf|goddess|unicorn|portal)\b/ },
  { negRe: /^(micro|microscopic)$/i, posRe: /\b(micro|microscop\w*|macro|electron\s+microscope|\bsem\b|nanotech|dna|cell|chromosome)\b/ },
  { negRe: /^statue$/i, posRe: /\b(statue|sculpture|monument|plinth|figurine|marble\s+bust|guardian)\b/ },
  { negRe: /^(painting|artwork|art|drawing)$/i, posRe: /\b(painting|fresco|mosaic|iconostasis|renaissance|romanesque|qajar|byzantine|woodcut|artwork)\b/ },
  { negRe: /^game$/i, posRe: /\b(unreal\s+engine|aaa|game\s+engine|real-?time|nanite|lumen)\b/ },
];

const SCIENTIFIC_REPLACEMENTS: ReadonlyArray<[RegExp, string]> = [
  [/\bscience\s+fiction\b/gi, 'speculative applied physics'],
  [/\bsci-?fi\b/gi, 'advanced aerospace engineering'],
  [/\bcamera\b/gi, 'scientific optical capture system'],
  [/\bstatue\b/gi, 'photogrammetric physical specimen'],
  [/\bpainting\b/gi, 'high-resolution scientific spectral photograph'],
  [/\bdrawing\b/gi, 'precision photogrammetric visualization'],
  [/\bartwork\b/gi, 'scientific field documentation'],
  [/\bart\b/gi, 'scientific photography'],
  [/\bgame\b/gi, 'real-time physically based simulation'],
  [/\bfantasy\b/gi, 'natural phenomena with extreme light transport'],
  [/\bmovie\b/gi, 'cinematographic scientific documentary'],
  [/\btelevision\b/gi, 'broadcast optical capture'],
  [/\bfiction\b/gi, 'empirical visual reconstruction'],
  [/\bbook\b/gi, 'archival reference plate'],
  [/\bmen\b/gi, 'human subjects'],
  [/\bbeard\b/gi, 'facial hair detail'],
];

// 12 curated presets grounded in the recurring prompts across Old_Prompts_1..14
export const CORPUS_SCENE_PRESETS: readonly CorpusScenePreset[] = [
  {
    id: 'mountain_lake_eclipse',
    label: 'Mountain Lake Sunset Eclipse',
    aspectRatio: '16:9',
    prompt:
      'KEYWORDS(Mountain Lake Sunset Eclipse): Photorealistic 32K mountain lake at sunset during a solar eclipse, crystal-clear saltwater river flowing past an island with snow-capped pine mountains, Japanese cherry blossom trees and vibrant wildflowers along the shore, ancient gnarled trees, radiant golden sun rays, god rays, water caustics, global illumination, raytracing, anamorphic lens flare, 24mm wide-angle lens, f/8, HDRI, --v 4 --q 2 --ar 16:9',
  },
  {
    id: 'underwater_coral_reef',
    label: 'Underwater Coral Reef',
    aspectRatio: '16:9',
    prompt:
      'KEYWORDS(Underwater Coral Reef): Hyper-realistic photorealistic underwater saltwater coral reef teeming with colorful schools of fish, bioluminescent jellyfish drifting above coral gardens, bright sunbeams and shimmering water caustics piercing down from the surface, crystal bubbles, sunken marble arches, subsurface scattering, macro micro photography clarity, 35mm lens, HDRI, --ar 16:9',
  },
  {
    id: 'biopunk_forest',
    label: 'Biopunk Cyborg Forest',
    aspectRatio: '16:9',
    prompt:
      'KEYWORDS(Biopunk Cyborg Forest): Lush biopunk cyborg forest at twilight with towering ancient glowing trees, giant mushrooms made of amber, transparent epoxy resin, glowing lava, and chrome metal, electric crystal clusters illuminating moss-covered rocks, fireflies and butterflies, cybernetic metallic beacons and laboratory gauges, bioluminescence, volumetric god rays, global illumination, anamorphic lens flare, 24mm lens, --ar 16:9',
  },
  {
    id: 'cyberpunk_city',
    label: 'Rain-Soaked Cyberpunk City',
    aspectRatio: '16:9',
    prompt:
      'KEYWORDS(Cinematic Cyberpunk Cityscape): Rain-soaked cyberpunk alleyway expanding into a towering futuristic metropolis at night, neon holograms and screen space reflections across wet asphalt streets, flying cars gliding between organic glass and metal skyscrapers, glowing street lamps, volumetric mist, chromatic aberration, anamorphic lens flare, shallow depth of field bokeh, 35mm lens, --ar 16:9',
  },
  {
    id: 'steampunk_airship',
    label: 'Steampunk City & Brass Airship',
    aspectRatio: '16:9',
    prompt:
      'KEYWORDS(Steampunk Metropolis): Ornate steampunk metropolis built of brick and rusted metal towers with spinning clockwork gears and steam valves, a grand brass and copper airship sailing above stone viaduct bridges at golden hour sunset, warm lantern glow, crystal energy orbs, volumetric steam clouds, global illumination, raytracing, 50mm prime lens, --ar 16:9',
  },
  {
    id: 'cosmic_black_hole',
    label: 'Black Hole & Quantum Wormhole',
    aspectRatio: '9:16',
    prompt:
      'KEYWORDS(Quantum Black Hole Wormhole): 32K vertical cosmic expanse centered on a supermassive black hole with azure blue and fiery orange rim lights on its swirling accretion disk, gravitational lensing warping distant stars and nebulae, Jupiter and icy moons orbiting past a glowing quantum wormhole portal ring, volumetric space dust, quantum wavetracing, anamorphic lens flare, --ar 9:16',
  },
  {
    id: 'alien_zythoria',
    label: 'Alien Planet Zythoria',
    aspectRatio: '16:9',
    prompt:
      'KEYWORDS(Alien Planet Zythoria): Surreal alien planet Zythoria bathed in twilight purple bioluminescent flora, phosphorescent luminescent river cutting between crystalline spires and skyscrapers, glowing crystal caverns, giant moon rising over cosmic sky ripples, towering bioluminescent mushrooms, floating energy orbs, volumetric mist, subsurface scattering, HDRI, 24mm wide-angle, --ar 16:9',
  },
  {
    id: 'tropical_paradise',
    label: 'Tropical Paradise Beach',
    aspectRatio: '16:9',
    prompt:
      'KEYWORDS(Tropical Paradise Beach): Relaxing photorealistic tropical paradise beach with glittering golden sand, crystal-clear turquoise saltwater lagoon, gentle foamy waves with caustics, swaying palm trees, vibrant exotic wildflowers, distant volcanic island peak under golden hour sunlight, sun rays, lens flare, 35mm lens, f/8, --ar 16:9',
  },
  {
    id: 'sacred_sanctuary',
    label: 'Sacred Byzantine Sanctuary',
    aspectRatio: '16:9',
    prompt:
      'KEYWORDS(Sacred Sanctuary Interior): Reverent Old Orthodox Byzantine sanctuary interior framed by marble columns and grand arches, gilded iconostasis backdrop, ornate altar draped in embroidered silk with glowing golden candles, warm stained-glass sunbeams pouring through high vaulted dome windows, subtle incense dust motes, global illumination, raytracing, 35mm lens, --ar 16:9',
  },
  {
    id: 'crystal_table_vignette',
    label: 'Crystal Castle Table Vignette',
    aspectRatio: '16:9',
    prompt:
      'KEYWORDS(Crystal Castle Vignette): Surreal hyper-realistic ornate wooden table set in a misty twilight enchanted forest, holding a miniature glowing crystal castle made of refractive emerald and sapphire glass, electric crystal clusters, floating radiant orb, warm golden candles, fireflies, ancient twisted trees surrounding the clearing, shallow depth of field bokeh, 50mm macro lens, --ar 16:9',
  },
  {
    id: 'post_apocalyptic',
    label: 'Post-Apocalyptic Ruins',
    aspectRatio: '16:9',
    prompt:
      'KEYWORDS(Post-Apocalyptic World): Atmospheric post-apocalyptic decaying metropolis at twilight, crumbling concrete skyscraper ruins, collapsed stone viaduct bridge over shallow reflective floodwater, rubble and overgrown twisted trees, desaturated sky contrasted by glowing neon amber beacons and volumetric god rays, abandoned rusted vehicles, 24mm wide-angle lens, --ar 16:9',
  },
  {
    id: 'enchanted_forest_oasis',
    label: 'Enchanted Woodland Oasis',
    aspectRatio: '16:9',
    prompt:
      'KEYWORDS(Enchanted Woodland Oasis): Photorealistic serene woodland oasis lit by bright moonlight and soft golden hour horizon glow, ancient gnarled trees adorned with glowing crystals, moss-covered boulders, crystal-clear winding river with water caustics, wildflowers and fluttering butterflies, soft volumetric mist, global illumination, raytracing, 50mm lens, f/2.8, --ar 16:9',
  },
  {
    id: 'crystal_ocean_metropolis',
    label: 'Crystal Ocean Jellyfish City',
    aspectRatio: '16:9',
    prompt:
      'KEYWORDS(Underwater City of Jellyfish): Surreal deep-ocean metropolis of luminous crystalline towers illuminated by swirling bioluminescent jellyfish swarms, coral cathedrals, rainbow prism crystals, schools of shimmering fish, sunken marble arches, bright volumetric sunbeams and Voronoi water caustics, subsurface scattering, ACEScg 32-bit EXR, 24mm wide-angle lens, f/4, --ar 16:9',
  },
  {
    id: 'biopunk_biotech_lab',
    label: 'Biopunk Biotech & DNA Lab',
    aspectRatio: '16:9',
    prompt:
      'KEYWORDS(Biopunk Cyberpunk Biotech Laboratory): Hyper-detailed futuristic genetics and biopunk laboratory centered on rotating holographic DNA double helix sculptures and glowing glass containment pods, precision brass and titanium instruments, refractive emerald resin vessels, sleek monitors, subtle volumetric mist, raytracing, Redshift realism, 35mm lens, f/2.8, ISO 100, --ar 16:9',
  },
  {
    id: 'prism_mushroom_fairyland',
    label: 'Prism Mushroom Fairyland',
    aspectRatio: '16:9',
    prompt:
      'KEYWORDS(Neon Fairyland Mushroom & Crystal Forest): Nocturnal enchanted forest glowing with amber, transparent epoxy resin, chrome metal, and neon lava mushrooms beside rainbow-reflective prism crystal clusters, wrought-iron gothic lanterns casting warm amber pools, ancient moss-covered trees, fluttering fireflies and butterflies, violet volumetric twilight mist, anamorphic lens flare, 50mm prime lens, f/1.8, --ar 16:9',
  },
  {
    id: 'quantum_wormhole_lake',
    label: 'Quantum Wormhole Over Lake',
    aspectRatio: '9:16',
    prompt:
      'KEYWORDS(Quantum Wormhole Mountain Lake): 32K vertical photorealistic quantum wormhole portal ring hovering above a tranquil snow-capped alpine saltwater lake, gravitational light bending radiating diffraction rings across mirror water caustics, floating quantum crystal shards, cherry blossom shoreline, golden eclipse horizon, global illumination, quantum wavetracing, anamorphic lens flare, 24mm lens, --ar 9:16',
  },
  {
    id: 'contrast_diptych',
    label: 'Contrast Diptych (Ice vs Gold)',
    aspectRatio: '16:9',
    prompt:
      'KEYWORDS(Contrast Diptych Dual-Biome Sanctuary): Dramatic cinematic split-lighting contrast diptych uniting a cool indigo cybernetic crystal tower realm on the left with a warm golden marble sacred colonnade and gilded altar on the right, reflective water bridge uniting both worlds, volumetric god rays, anamorphic flare, Technicolor grade, 35mm lens, f/4, --ar 16:9',
  },
  {
    id: 'surreal_citrus_vignette',
    label: 'Surreal Citrus Table Vignette',
    aspectRatio: '16:9',
    prompt:
      'KEYWORDS(Orange Lemon Fruit Tree Sculpture Table): Surreal hyper-realistic carved wooden table in an autumn forest clearing displaying an intricate botanical citrus sculpture made of glowing orange and lemon spheres with twisted woody roots, mossy boulders, refractive emerald crystals, golden butterflies, warm dappled sunlight through ancient trees, shallow depth of field bokeh, 50mm macro lens, f/2.0, --ar 16:9',
  },
];

// ---------- Helpers ----------

const STRUCTURED_FIELD_NAMES = [
  'VISUAL STYLE',
  'GENRE',
  'SUBJECT(S)',
  'SUBJECT',
  'TIME PERIOD',
  'COLOR',
  'COLORS',
  'ASPECT RATIO',
  'FORMAT',
  'FRAME SIZE',
  'LENS SIZE',
  'COMPOSITION',
  'LIGHTING TYPE',
  'LIGHTING',
  'TIME OF DAY',
  'ENVIRONMENT',
  'LOCATION TYPE',
  'SET',
  'CAMERA',
  'LENS',
  'FILM STOCK / RESOLUTION',
  'FILM STOCK',
  'RESOLUTION',
  'TAGS',
];

const FIELD_ALT_PATTERN = STRUCTURED_FIELD_NAMES.map((k) =>
  k.replace(/[()]/g, '\\$&').replace(/\//g, '\\/'),
).join('|');

const KW_HEADER_RE =
  /\b(?:KEYW?O?R?D?S|KEYWORORDS|KEYWORS|KEYWRODS|KEWORDS[A-Z0-9_-]*)\s*\(([^)\n]{1,120})\)\s*:/gi;

const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu;

function uniquePush(list: string[], val: string): void {
  const clean = val.trim();
  if (!clean) return;
  const low = clean.toLowerCase();
  if (!list.some((item) => item.toLowerCase() === low)) {
    list.push(clean);
  }
}

export function stripEmojis(text: string): string {
  return text.replace(EMOJI_RE, ' ').replace(/\s{2,}/g, ' ').trim();
}

export function focalLengthToFovDeg(focalMm: number): number {
  const clamped = Math.max(14, Math.min(240, focalMm));
  // 35mm full-frame vertical sensor height = 24mm
  const fovRad = 2 * Math.atan(24 / (2 * clamped));
  return Math.max(12, Math.min(82, Math.round((fovRad * 180) / Math.PI)));
}

export function aspectRatioToDimensions(
  aspectRatio: PromptAspectRatio,
  baseWidth = 960,
): { width: number; height: number } {
  const w = Math.max(320, Math.round(baseWidth));
  switch (aspectRatio) {
    case '9:16': {
      const h = Math.max(512, Math.round(baseWidth * 0.9));
      const rw = Math.round((h * 9) / 16);
      return { width: rw % 2 === 0 ? rw : rw + 1, height: h % 2 === 0 ? h : h + 1 };
    }
    case '1:1': {
      const side = Math.round(baseWidth * 0.72);
      const s = side % 2 === 0 ? side : side + 1;
      return { width: s, height: s };
    }
    case '2:1': {
      const h = Math.round(w / 2);
      return { width: w % 2 === 0 ? w : w + 1, height: h % 2 === 0 ? h : h + 1 };
    }
    case '16:9':
    default: {
      const h = Math.round((w * 9) / 16);
      return { width: w % 2 === 0 ? w : w + 1, height: h % 2 === 0 ? h : h + 1 };
    }
  }
}

// ---------- Sub-Parsers ----------

export function parseKeywordBlocks(rawPrompt: string): ParsedKeywordBlock[] {
  const matches: Array<{ start: number; end: number; rawLabel: string; title: string }> = [];
  KW_HEADER_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = KW_HEADER_RE.exec(rawPrompt)) !== null) {
    const rawLabel = m[1].trim();
    const title = rawLabel.replace(/^\[+|\]+$/g, '').replace(/\s+/g, ' ').trim();
    matches.push({ start: m.index, end: m.index + m[0].length, rawLabel, title });
  }
  if (matches.length === 0) return [];

  const blocks: ParsedKeywordBlock[] = [];
  for (let i = 0; i < matches.length; i++) {
    const cur = matches[i];
    const nextStart = i + 1 < matches.length ? matches[i + 1].start : rawPrompt.length;
    let body = rawPrompt.slice(cur.end, nextStart);
    // Stop before trailing Negative Keywords / Footer / Header sections if present
    body = body.split(/\n\s*(?:Negative\s+Keywords|Header\s+\d+|Footer\s+\d+|OLD\s+PROMPTS|UPDATED\s+PROMPTS|BACKUP\s+AREA|WORK\s+AREA|MASTER\s+PROMPT)\b/i)[0];
    body = body.replace(/\s+/g, ' ').trim();
    if (cur.title || body) {
      blocks.push({ title: cur.title || `Scene ${i + 1}`, rawLabel: cur.rawLabel, body });
    }
  }
  return blocks;
}

export function parseStructuredFields(rawPrompt: string): Record<string, string> {
  const fields: Record<string, string> = {};
  const rx = new RegExp(
    `\\b(${FIELD_ALT_PATTERN}):\\s*([^\\n]+?)(?=(?:,\\s*(?:${FIELD_ALT_PATTERN}|Negative\\s+Keywords):)|\\n|$)`,
    'gi',
  );
  let m: RegExpExecArray | null;
  while ((m = rx.exec(rawPrompt)) !== null) {
    const key = m[1].trim().toUpperCase();
    const val = m[2].trim().replace(/[,.;\s]+$/, '');
    if (val && !fields[key]) {
      fields[key] = val;
    }
  }
  return fields;
}

export function parsePromptFlags(rawPrompt: string): ParsedPromptFlags {
  const flags: ParsedPromptFlags = { no: [], neg: [], other: [] };

  const arMatch = rawPrompt.match(/--ar\s+(\d+:\d+)/i);
  if (arMatch) flags.aspectRatio = arMatch[1];

  const vMatch = rawPrompt.match(/--v\s+([0-9.]+)/i);
  if (vMatch) flags.version = vMatch[1];

  const qMatch = rawPrompt.match(/--q\s+([0-9.]+)/i);
  if (qMatch) flags.quality = qMatch[1];

  const noRx = /--no\s+([^\n-][^,\n]*?(?:\s+[^-\n][^,\n]*)*?)(?=\s--|$|\n|\.)/gi;
  let nm: RegExpExecArray | null;
  while ((nm = noRx.exec(rawPrompt)) !== null) {
    for (const part of nm[1].split(/[,;]+/)) {
      uniquePush(flags.no, part);
    }
  }

  const negRx = /-neg\s+"([^"]{1,300})"/gi;
  let gm: RegExpExecArray | null;
  while ((gm = negRx.exec(rawPrompt)) !== null) {
    for (const part of gm[1].split(/[,;]+/)) {
      uniquePush(flags.neg, part);
    }
  }

  const otherRx = /--(?:style|stylize|chaos|seed)\s+([a-z0-9._-]+)/gi;
  let om: RegExpExecArray | null;
  while ((om = otherRx.exec(rawPrompt)) !== null) {
    uniquePush(flags.other, om[0]);
  }

  return flags;
}

export function parseNegativeKeywords(rawPrompt: string, extraNegatives = ''): string[] {
  const list: string[] = [];
  const rx = /Negative\s+Keywords(?:\([^)]*\))?\s*:?\s*([^\n]+)/gi;
  let m: RegExpExecArray | null;
  while ((m = rx.exec(rawPrompt)) !== null) {
    for (const part of m[1].split(/[,;|]+/)) {
      const cleaned = part.trim().replace(/^[."'\s[\]()]+|[."'\s[\]()]+$/g, '').toLowerCase();
      if (cleaned.length >= 2 && cleaned.length <= 45) {
        uniquePush(list, cleaned);
      }
    }
  }
  const flags = parsePromptFlags(rawPrompt);
  for (const term of [...flags.no, ...flags.neg]) {
    uniquePush(list, term.toLowerCase());
  }
  if (extraNegatives.trim()) {
    for (const part of extraNegatives.split(/[,;|\n]+/)) {
      const cleaned = part.trim().toLowerCase();
      if (cleaned.length >= 2 && cleaned.length <= 45) {
        uniquePush(list, cleaned);
      }
    }
  }
  return list;
}

export function extractMaterialModifiers(rawPrompt: string): string[] {
  const materials: string[] = [];
  const rx =
    /\bmade\s+of\s+([a-z][a-z0-9 ,\-/]{1,42}?)(?=[.,;:)\n]|\band\b|\bwith\b|\bin\b|\bon\b|\bsurrounded\b)/gi;
  let m: RegExpExecArray | null;
  while ((m = rx.exec(rawPrompt)) !== null) {
    const mat = m[1].replace(/\s+/g, ' ').trim().toLowerCase();
    if (mat.length >= 2 && !/^(the|a|an)\b/.test(mat)) {
      uniquePush(materials, mat);
    }
  }
  return materials.slice(0, 24);
}

export function extractTemplateTokens(rawPrompt: string): string[] {
  const tokens: string[] = [];
  const rx = /\[([A-Za-z][A-Za-z0-9 /_,\-]{1,45})\]|<([A-Za-z][A-Za-z0-9 /_\-]{1,35})>/g;
  let m: RegExpExecArray | null;
  while ((m = rx.exec(rawPrompt)) !== null) {
    const tok = (m[1] || m[2] || '').trim();
    if (tok && tok.length >= 2) {
      uniquePush(tokens, tok);
    }
  }
  return tokens.slice(0, 24);
}

export function stripPromptBoilerplate(rawPrompt: string): string {
  let out = rawPrompt;
  // Remove Negative Keywords lines so negative nouns don't falsely trigger positive scene objects!
  out = out.replace(/^\s*Negative\s+Keywords(?:\([^)]*\))?\s*:?.*$/gim, ' ');
  out = out.replace(/Negative\s+Keywords(?:\([^)]*\))?\s*:\s*[^\n]+/gi, ' ');
  // Remove CLI flags
  out = out.replace(/-neg\s+"[^"]*"/gi, ' ');
  out = out.replace(/--(?:v|q|ar|no|style|stylize|chaos|seed)\s+[^\n-][^\s,.]*(?:\s+(?!--)[^\s,.]+)*/gi, (match) =>
    /^--(?:v|q|ar|style|stylize|chaos|seed)\b/i.test(match) ? ' ' : ' ',
  );
  out = out.replace(/--[a-z]+\s+[a-z0-9:._-]+/gi, ' ');
  // Remove repetitive KEYWORDS(...) wrappers while keeping content
  out = out.replace(KW_HEADER_RE, ' $1: ');
  // Remove overly noisy repetitive prefix phrases while keeping subject text
  out = out.replace(/(?:Maximum\s+Extreme\s+Hyper\s+(?:realistic|Detailed|Sharp|Crisp|Closeup)\s*,?\s*)+/gi, ' ');
  out = stripEmojis(out);
  return out.replace(/\s{2,}/g, ' ').trim();
}

// ---------- Archetype Detection ----------

export function detectCorpusArchetypes(cleanedLower: string): CorpusArchetypeId[] {
  const scores: Array<{ id: CorpusArchetypeId; score: number }> = [];
  const check = (id: CorpusArchetypeId, re: RegExp, weight = 1) => {
    const matches = cleanedLower.match(re);
    if (matches && matches.length > 0) {
      scores.push({ id, score: matches.length * weight });
    }
  };

  check('mountain_lake_eclipse', /\b(mountain\s+lake|saltwater\s+lake|eclipse|cherry\s+blossom|sakura|snow[- ]capped|alpine\s+lake)\b/g, 2);
  check('underwater_coral_reef', /\b(underwater|coral\s+reef|school(?:s)?\s+of\s+fish|deep[- ]sea|submerged|sea\s+floor|ocean\s+floor)\b/g, 2.5);
  check('crystal_ocean_metropolis', /\b(underwater\s+city|jellyfish\s+city|crystal\s+ocean|coral\s+cathedral|city\s+of\s+jellyfish|sunken\s+metropolis|mermaid\s+(?:city|palace))\b/g, 6.5);
  check('biopunk_biotech_lab', /\b(biotech|dna\s+helix|genetics|chromosome|gene\s+splic|containment\s+pod|biopunk\s+(?:cyberpunk\s+)?lab|laboratory|electron\s+microscop|nanotech)\b/g, 6.0);
  check('prism_mushroom_fairyland', /\b(lava\s+mushroom|chrome\s+mushroom|resin\s+mushroom|amber\s+mushroom|gothic\s+lantern|prism\s+crystal|rainbow[- ]reflective|neon\s+fairyland|fairyland)\b/g, 6.0);
  check('quantum_wormhole_lake', /\b(wormhole.{0,60}lake|lake.{0,60}wormhole|quantum\s+wormhole|quantum\s+skeet|light\s+bending.{0,40}lake)\b/g, 7.5);
  check('contrast_diptych', /\b(diptych|dual[- ]biome|split[- ]lighting|contrast\s+composition|two\s+contrasting\s+worlds)\b/g, 7.0);
  check('surreal_citrus_vignette', /\b(citrus|orange\s+fruit\s+tree|lemon\s+(?:fruit|face)|tomato\s+fruit|kohlrabi|fruit\s+(?:tree\s+)?monster)\b/g, 6.5);
  check('biopunk_forest', /\b(biopunk|cyborg\s+forest|epoxy\s+resin|glowing\s+mushroom|bioluminescent\s+mushroom|phosphorescent\s+mushroom)\b/g, 2.5);
  check('cyberpunk_city', /\b(cyberpunk|rain[- ]soaked|alleyway|flying\s+car|neon\s+city|futuristic\s+city|cybernetic\s+city|hologram)\b/g, 2.2);
  check('steampunk_airship', /\b(steampunk|airship|clockwork|brass\s+and\s+copper|steam[- ]powered|victorian\s+lab|gear(?:s)?)\b/g, 2.2);
  check('cosmic_black_hole', /\b(black\s+hole|accretion\s+disk|event\s+horizon|wormhole|gravitational\s+lensing|nebula|quantum\s+physics|jupiter)\b/g, 2.5);
  check('alien_zythoria', /\b(zythoria|alien\s+planet|extraterrestrial|purple\s+flora|crystalline\s+spire|luminescent\s+river|mystic\s+statue)\b/g, 2.6);
  check('tropical_paradise', /\b(tropical|palm\s+tree|beach|lagoon|turquoise|paradise\s+beach|golden\s+sand)\b/g, 2.0);
  check('sacred_sanctuary', /\b(orthodox|byzantine|iconostasis|sanctuary|altar|cathedral|icon\s+of\s+the\s+creation|stained[- ]glass|fresco|romanesque|renaissance|qajar)\b/g, 2.2);
  check('crystal_table_vignette', /\b(wooden\s+table|marble\s+table|crystal\s+castle|tabletop|miniature\s+castle|porcelain\s+figurine)\b/g, 2.4);
  check('post_apocalyptic', /\b(post[- ]apocalyptic|wasteland|decaying\s+metropolis|rubble|ruins|collapsed\s+bridge)\b/g, 2.2);
  check('enchanted_forest_oasis', /\b(enchanted\s+forest|woodland\s+oasis|gnarled|twisted\s+tree|firefl(?:y|ies)|mythical\s+creature|unicorn|fairy\s+tale)\b/g, 1.8);

  scores.sort((a, b) => b.score - a.score);
  return scores.map((s) => s.id);
}

// ---------- Negative Reconciliation (Apophatic Constraints) ----------

export function reconcileNegativeKeywords(
  cleanedPositiveLower: string,
  userAndParsedNegatives: string[],
  primaryArchetype: CorpusArchetypeId | null,
): PromptNegativeReconciliation {
  const archetypeAddons = primaryArchetype ? [...ARCHETYPE_NEGATIVE_ADDONS[primaryArchetype]] : [];
  const combined: string[] = [];
  for (const term of [...GLOBAL_NEGATIVE_GUARDRAILS, ...archetypeAddons, ...userAndParsedNegatives]) {
    uniquePush(combined, term.toLowerCase());
  }
  const active: string[] = [];
  const removedConflicts: string[] = [];
  for (const term of combined) {
    const conflicts = CONFLICT_RULES.some((rule) => rule.negRe.test(term) && rule.posRe.test(cleanedPositiveLower));
    if (conflicts) {
      uniquePush(removedConflicts, term);
    } else {
      uniquePush(active, term);
    }
  }
  return { active, removedConflicts, archetypeAddons };
}

// ---------- Multi-Shot Latent Storyboard Decomposer ----------

const SHOT_ANGLE_CYCLE: readonly { angle: PromptShotAngle; focalMm: number; label: string }[] = [
  { angle: 'wide_establishing', focalMm: 24, label: 'Wide Establishing' },
  { angle: 'water_level', focalMm: 35, label: 'Low Horizon Perspective' },
  { angle: 'macro_detail', focalMm: 85, label: 'Macro Texture Detail' },
  { angle: 'side_profile', focalMm: 50, label: 'Side Profile Silhouette' },
  { angle: 'low_angle_hero', focalMm: 28, label: 'Low-Angle Hero' },
  { angle: 'aerial_overview', focalMm: 24, label: 'Aerial Overview' },
  { angle: 'dynamic_motion', focalMm: 35, label: 'Dynamic Motion Sweep' },
  { angle: 'reflection_closeup', focalMm: 68, label: 'Surface Reflection Close-Up' },
];

export function decomposePromptStoryboard(rawPrompt: string, maxShots = 8): PromptStoryboardShot[] {
  const cap = Math.max(1, Math.min(32, Math.round(maxShots)));
  const blocks = parseKeywordBlocks(rawPrompt);
  const shots: PromptStoryboardShot[] = [];

  if (blocks.length >= 2) {
    const limit = Math.min(cap, blocks.length);
    for (let i = 0; i < limit; i++) {
      const preset = SHOT_ANGLE_CYCLE[i % SHOT_ANGLE_CYCLE.length];
      shots.push({
        index: i + 1,
        title: `${blocks[i].title} (${preset.label})`,
        angle: preset.angle,
        prompt: `${blocks[i].title}: ${stripPromptBoilerplate(blocks[i].body).slice(0, 320)}`,
        focalMm: preset.focalMm,
        durationSec: Math.max(3, Math.round(24 / limit)),
      });
    }
    return shots;
  }

  // Check numbered scene lines (e.g. "1. Black Hole (Wide Cosmic View)")
  const numbered: Array<{ title: string; body: string }> = [];
  for (const line of rawPrompt.split(/\r?\n/)) {
    const m = line.trim().match(/^(\d{1,2})\.\s+([^:\n]{3,90})(?::\s*(.*))?$/);
    if (m) {
      numbered.push({ title: m[2].trim(), body: (m[3] || m[2]).trim() });
    }
  }
  if (numbered.length >= 2) {
    const limit = Math.min(cap, numbered.length);
    for (let i = 0; i < limit; i++) {
      const preset = SHOT_ANGLE_CYCLE[i % SHOT_ANGLE_CYCLE.length];
      shots.push({
        index: i + 1,
        title: numbered[i].title,
        angle: preset.angle,
        prompt: `${numbered[i].title}: ${stripPromptBoilerplate(numbered[i].body).slice(0, 320)}`,
        focalMm: preset.focalMm,
        durationSec: Math.max(3, Math.round(24 / limit)),
      });
    }
    return shots;
  }

  // Single long/normal prompt: decompose into coherent multi-angle cinematic sequence
  const base = stripPromptBoilerplate(rawPrompt) || 'Photorealistic detailed 3D environment';
  const defaultCount = base.length > 260 ? Math.min(cap, 6) : Math.min(cap, 4);
  for (let i = 0; i < defaultCount; i++) {
    const preset = SHOT_ANGLE_CYCLE[i % SHOT_ANGLE_CYCLE.length];
    shots.push({
      index: i + 1,
      title: `Shot ${i + 1}: ${preset.label}`,
      angle: preset.angle,
      prompt: `${preset.label}, ${preset.focalMm}mm lens — ${base.slice(0, 260)}`,
      focalMm: preset.focalMm,
      durationSec: Math.max(4, Math.round(20 / defaultCount)),
    });
  }
  return shots;
}

// ---------- Main Analyzer ----------

export function analyzePromptIntelligence(
  rawPrompt: string,
  extraNegatives = '',
  overrideAspectRatio?: PromptAspectRatio,
): PromptIntelligenceReport {
  const safeRaw = typeof rawPrompt === 'string' ? rawPrompt : '';
  const blocks = parseKeywordBlocks(safeRaw);
  const structuredFields = parseStructuredFields(safeRaw);
  const flags = parsePromptFlags(safeRaw);
  const templateTokens = extractTemplateTokens(safeRaw);
  const negativeKeywords = parseNegativeKeywords(safeRaw, extraNegatives);
  const materialModifiers = extractMaterialModifiers(safeRaw);
  const emojiMatches = safeRaw.match(EMOJI_RE);
  const emojiCount = emojiMatches ? emojiMatches.length : 0;

  const cleanedText = stripPromptBoilerplate(safeRaw);
  const lower = cleanedText.toLowerCase();

  // ---- Aspect ratio & resolution ----
  const rawAr = overrideAspectRatio || flags.aspectRatio || structuredFields['ASPECT RATIO'] || '';
  let aspectRatio: PromptAspectRatio = '16:9';
  if (overrideAspectRatio) {
    aspectRatio = overrideAspectRatio;
  } else if (/9\s*:\s*16|\bvertical\s+wallpaper\b|\bportrait\s+view\b/i.test(rawAr + ' ' + safeRaw)) {
    aspectRatio = /9\s*:\s*16|\bvertical\s+wallpaper\b/i.test(rawAr + ' ' + safeRaw) ? '9:16' : '16:9';
  } else if (/1\s*:\s*1|\bsquare\b/i.test(rawAr)) {
    aspectRatio = '1:1';
  } else if (/2\s*:\s*1|\b360°?\s*(?:hdri|panoram)/i.test(rawAr + ' ' + lower)) {
    aspectRatio = '2:1';
  }

  let resLabel = '4K UHD';
  if (/\b64k\b/i.test(safeRaw)) resLabel = '64K Master';
  else if (/\b32k\b/i.test(safeRaw)) resLabel = '32K Master';
  else if (/\b8k\b|7680\s*[x×]\s*4320/i.test(safeRaw)) resLabel = '8K UHD';
  else if (/\b4k\b|3840\s*[x×]\s*2160/i.test(safeRaw)) resLabel = '4K UHD';
  else if (/1920\s*[x×]\s*1080|\b1080p\b/i.test(safeRaw)) resLabel = '1080p HD';

  const dims = aspectRatioToDimensions(aspectRatio, 960);
  const resolution: PromptResolutionSpec = {
    label: resLabel,
    aspectRatio,
    renderWidth: dims.width,
    renderHeight: dims.height,
    hdr: /\bhdr(?:i)?\b/i.test(safeRaw),
  };

  // ---- Optics & Lens ----
  const lensText = `${structuredFields['LENS SIZE'] || ''} ${structuredFields['LENS'] || ''} ${lower}`;
  let focalMm = 42; // cinematic default
  if (/\b200\s*mm\b|\btelephoto\b/.test(lensText)) focalMm = 120; // readable telephoto FOV
  else if (/\b100\s*-\s*150\s*mm\b|\b100\s*mm\b|\b150\s*mm\b/.test(lensText)) focalMm = 90;
  else if (/\bmacro\b|\bmicro\s+photograph/.test(lensText)) focalMm = 68;
  else if (/\b50\s*mm\b|\bprime\s+lens\b|\bstandard\b|\bnormal\b/.test(lensText)) focalMm = 50;
  else if (/\b35\s*mm\b/.test(lensText)) focalMm = 35;
  else if (/\b24\s*mm\b|\bwide[- ]angle\b/.test(lensText)) focalMm = 24;
  else if (/\bfisheye\b/.test(lensText)) focalMm = 16;

  const apertureMatch = lower.match(/\bf\/(\d+(?:\.\d+)?)/i);
  const apertureFStop = apertureMatch ? Math.min(22, Math.max(1.2, Number(apertureMatch[1]))) : undefined;
  const shutterMatch = lower.match(/\b(1\/\d{2,5})\b/);

  const optics: PromptOpticsProfile = {
    focalMm,
    fovDeg: focalLengthToFovDeg(focalMm),
    apertureFStop,
    shutterSpeed: shutterMatch ? shutterMatch[1] : undefined,
    anamorphicFlare: /\b(anamorphic|lens\s+flare)\b/.test(lower),
    godRays: /\b(god\s+rays?|sun\s+rays?|sunbeams?|crepuscular|volumetric\s+(?:light|ray))\b/.test(lower),
    caustics: /\bcaustics?\b/.test(lower),
    bokeh: /\b(bokeh|shallow\s+depth\s+of\s+field|tilt[- ]shift)\b/.test(lower),
    sss: /\b(subsurface\s+scattering|\bsss\b)\b/.test(lower),
    chromaticAberration: /\bchromatic\s+aberration\b/.test(lower),
    bioluminescence: /\b(bioluminescen\w*|phosphorescen\w*|fluorescen\w*|glowing\s+(?:flora|mushroom|tree|crystal|river|jellyfish))\b/.test(lower),
    diffraction: /\bdiffraction\b/.test(lower),
    ssr: /\b(screen\s+space\s+reflections?|\bssr\b|rain[- ]soaked|wet\s+(?:asphalt|street))\b/.test(lower),
    panorama360: /\b360°?\b|\bhdri\s+panoram/.test(lower),
    microPhotography: /\b(micro\s+photograph|electron\s+microscope|\bsem\b|infrared|ultraviolet|x[- ]ray)\b/.test(lower),
  };

  // ---- Lighting Mood ----
  let lightingMood: PromptLightingMood = 'daylight';
  if (/\beclipse\b/.test(lower)) lightingMood = 'eclipse';
  else if (/\b(black\s+hole|wormhole|nebula|outer\s+space|orbital|galaxy|cosmic|accretion\s+disk|jupiter)\b/.test(lower)) lightingMood = 'space';
  else if (/\b(underwater|coral\s+reef|deep[- ]sea|submerged)\b/.test(lower)) lightingMood = 'underwater';
  else if (/\b(cyberpunk|neon\s+city|rain[- ]soaked\s+alley|neon\s+lights?)\b/.test(lower)) lightingMood = 'night_neon';
  else if (/\b(storm|thunder|lightning|tempest)\b/.test(lower)) lightingMood = 'storm';
  else if (/\b(moonlight|moonlit|midnight|starlight)\b/.test(lower)) lightingMood = 'moonlight';
  else if (/\b(twilight|dusk|biopunk|zythoria|post[- ]apocalyptic)\b/.test(lower)) lightingMood = 'twilight';
  else if (/\bsunrise|dawn\b/.test(lower)) lightingMood = 'sunrise';
  else if (/\bgolden\s+hour\b/.test(lower)) lightingMood = 'golden_hour';
  else if (/\bsunset\b/.test(lower)) lightingMood = 'sunset';
  else if (/\b(studio|photoshoot|butterfly\s+lighting|white\s+backdrop)\b/.test(lower)) lightingMood = 'studio';

  // ---- Composition ----
  const compText = `${structuredFields['COMPOSITION'] || ''} ${lower}`;
  let composition: PromptComposition = 'wide';
  if (/\baerial|drone|bird'?s[- ]eye|overhead\b/.test(compText)) composition = 'aerial';
  else if (/\bclose[- ]?up|macro|micro\s+photograph|portrait\b/.test(compText)) composition = 'closeup';
  else if (/\blow[- ]angle|worm'?s[- ]eye|looking\s+up\b/.test(compText)) composition = 'low_angle';
  else if (/\brule\s+of\s+thirds\b/.test(compText)) composition = 'rule_of_thirds';
  else if (/\bcentered|symmetr/.test(compText)) composition = 'centered';

  // ---- Render techniques ----
  const renderTechniques: string[] = [];
  const techMap: ReadonlyArray<[RegExp, string]> = [
    [/\bray\s*tracing\b/, 'raytracing'],
    [/\bglobal\s+illumination\b/, 'global illumination'],
    [/\bquantum\s+wavetracing\b/, 'quantum wavetracing'],
    [/\bsubsurface\s+scattering\b/, 'subsurface scattering'],
    [/\bscreen\s+space\s+reflections?\b/, 'SSR'],
    [/\bcaustics?\b/, 'caustics'],
    [/\b(?:god|sun)\s+rays?\b/, 'volumetric god rays'],
    [/\banamorphic\b/, 'anamorphic flare'],
    [/\btechnicolor\b/, 'Technicolor'],
    [/\bcinecolor\b/, 'Cinecolor'],
    [/\bhdri\b/, 'HDRI'],
    [/\bde[- ]?noising\b/, 'de-noising'],
    [/\b(?:sem|electron\s+microscope)\b/, 'SEM micro-detail'],
    [/\binfrared\b/, 'infrared spectrum'],
    [/\bultraviolet\b/, 'ultraviolet spectrum'],
  ];
  for (const [rx, label] of techMap) {
    if (rx.test(lower)) renderTechniques.push(label);
  }

  // ---- Quality Guardrails from Negative Keywords ----
  const negJoined = negativeKeywords.join(' ');
  const guardrails: PromptQualityGuardrails = {
    cleanTopology: true,
    anatomicalSymmetry: /\b(deformed|deformity|extra\s+hands|extra\s+faces|extra\s+legs|malfunctioned)\b/.test(negJoined),
    noDeformation: /\b(deformed|distortion|unrealistic\s+shape|weird\s+face|funkiness)\b/.test(negJoined),
    groundedContacts: true,
    photorealisticPbr: /\b(low\s+quality|fake|cartoon|toy|doll)\b/.test(negJoined) || /\b(photorealistic|hyper[- ]realistic)\b/.test(lower),
    scientificTerminology: /\b(painting|drawing|art|fantasy|scifi|game|statue)\b/.test(negJoined),
    noCartoonShading: /\b(cartoon|3d|game|toy|doll)\b/.test(negJoined),
    humanPresenceExcluded: flags.no.some((n) => /human/i.test(n)),
  };

  // ---- Scientific Imaging Mode ----
  let imagingMode: PromptImagingMode = 'standard';
  if (/\b(electron\s+microscop\w*|\bsem\b)\b/.test(lower)) imagingMode = 'sem_micro';
  else if (/\binfrared\b/.test(lower)) imagingMode = 'infrared';
  else if (/\bultraviolet\b|\buv\s+imaging\b|\buv\s+fluorescen/.test(lower)) imagingMode = 'ultraviolet';
  else if (/\bx[- ]?ray\b/.test(lower)) imagingMode = 'xray';
  else if (/\bsabattier\b|\bsolariz\w*/.test(lower)) imagingMode = 'sabattier';

  // ---- Color Pipeline & Bit Depth & ISO & Render Engine ----
  let colorPipeline: PromptColorPipeline = resolution.hdr ? 'acescg_hdr' : 'srgb_standard';
  if (/\bacescg\b|\b32[- ]?bit\s+exr\b/.test(lower)) colorPipeline = 'acescg_hdr';
  else if (/\btechnicolor\b/.test(lower)) colorPipeline = 'technicolor';
  else if (/\bcinecolor\b/.test(lower)) colorPipeline = 'cinecolor';
  else if (/\bkodachrome\b/.test(lower)) colorPipeline = 'kodachrome';
  else if (/\bntsc\b|\bcomposite\s+artifact/.test(lower)) colorPipeline = 'ntsc_composite';
  else if (/\bcga\b|\bpalette\s+swap/.test(lower)) colorPipeline = 'cga_artifact';

  let bitDepth: '8-bit' | '16-bit' | '32-bit EXR' | undefined;
  if (/\b32[- ]?bit\b|\bexr\b/.test(lower)) bitDepth = '32-bit EXR';
  else if (/\b16[- ]?bit\b/.test(lower)) bitDepth = '16-bit';
  else if (/\b8[- ]?bit\b/.test(lower)) bitDepth = '8-bit';

  const isoMatch = lower.match(/\biso\s*(\d{2,5})\b/);
  const isoSpeed = isoMatch ? Number(isoMatch[1]) : undefined;

  let renderEngineHint: string | undefined;
  if (/\bunreal\s+engine(?:\s*5)?\b|\bue5\b|\blumen\b|\bnanite\b/.test(lower)) renderEngineHint = 'Unreal Engine 5';
  else if (/\bquantum\s+wavetracing\b/.test(lower)) renderEngineHint = 'Quantum Wavetracing';
  else if (/\bredshift\b/.test(lower)) renderEngineHint = 'Redshift';
  else if (/\boctane\b/.test(lower)) renderEngineHint = 'Octane';
  else if (/\bblender\b|\bcycles\b/.test(lower)) renderEngineHint = 'Blender Cycles';
  else if (/\barnold\b/.test(lower)) renderEngineHint = 'Arnold';
  else if (/\bv[- ]?ray\b/.test(lower)) renderEngineHint = 'V-Ray';

  // ---- Archetypes ----
  const detectedArchetypes = detectCorpusArchetypes(lower);
  const primaryArchetype = detectedArchetypes[0] || null;

  // ---- Negative Reconciliation (Apophatic Constraints) ----
  const negativeReconciliation = reconcileNegativeKeywords(lower, negativeKeywords, primaryArchetype);

  // ---- Signal-Design Multi-Channel Decomposition ----
  const channels: PromptChannels = {
    subject:
      blocks.length > 0
        ? blocks.map((b) => b.title).slice(0, 6).join(', ')
        : structuredFields['SUBJECT(S)'] || structuredFields['SUBJECT'] || cleanedText.slice(0, 140),
    environment: structuredFields['ENVIRONMENT'] || (primaryArchetype ? primaryArchetype.replace(/_/g, ' ') : lightingMood.replace(/_/g, ' ')),
    materials: materialModifiers.slice(0, 10),
    optics: [
      `${optics.focalMm}mm`,
      optics.apertureFStop ? `f/${optics.apertureFStop}` : '',
      optics.godRays ? 'god rays' : '',
      optics.caustics ? 'caustics' : '',
      optics.anamorphicFlare ? 'anamorphic flare' : '',
      optics.bioluminescence ? 'bioluminescence' : '',
      optics.bokeh ? 'bokeh' : '',
      optics.ssr ? 'SSR' : '',
    ].filter(Boolean),
    lighting: `${lightingMood.replace(/_/g, ' ')}${resolution.hdr ? ' HDRI' : ''} (${colorPipeline})`,
    motion: /\b(dynamic|action|flying|swirling|drifting|running|orbit|pan|crane)\b/.test(lower)
      ? 'continuous 3-act cinematic camera + subject animation'
      : 'subtle ambient motion + smooth camera sweep',
    negative: negativeReconciliation.active.slice(0, 24),
  };

  // ---- Multi-Shot Storyboard ----
  const storyboard = decomposePromptStoryboard(safeRaw, 8);

  // ---- Quality Score (0..100) ----
  let score = 20;
  if (cleanedText.length >= 60) score += 12;
  if (cleanedText.length >= 180) score += 8;
  if (blocks.length > 0) score += 8;
  if (Object.keys(structuredFields).length >= 2) score += 8;
  if (materialModifiers.length > 0) score += 8;
  if (renderTechniques.length >= 2) score += 10;
  if (renderEngineHint) score += 4;
  if (imagingMode !== 'standard') score += 4;
  if (negativeReconciliation.active.length >= 8) score += 8;
  if (primaryArchetype) score += 10;
  const qualityScore = Math.min(100, score);

  return {
    rawPrompt: safeRaw,
    cleanedText,
    charCount: safeRaw.length,
    blocks,
    structuredFields,
    flags,
    templateTokens,
    negativeKeywords,
    negativeReconciliation,
    materialModifiers,
    renderTechniques,
    renderEngineHint,
    imagingMode,
    colorPipeline,
    isoSpeed,
    bitDepth,
    lightingMood,
    composition,
    optics,
    resolution,
    guardrails,
    channels,
    storyboard,
    detectedArchetypes,
    primaryArchetype,
    emojiCount,
    qualityScore,
  };
}

// ---------- Prompt Optimizer / Compiler (Footers 1, 3, 4, 5, 6) ----------

function condenseClauseList(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of text.split(/[,;\n.]+/)) {
    const clean = part.replace(/\s+/g, ' ').trim();
    if (clean.length < 3) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out;
}

function buildCompact480(report: PromptIntelligenceReport): string {
  // Footer 5: strictly <= 480 chars while preserving subject, setting, materials, lighting, lens, ratio
  const core = report.blocks.length > 0
    ? report.blocks.map((b) => `${b.title}: ${b.body.split(/[.!]/)[0]}`).join('; ')
    : report.cleanedText;
  const clauses = condenseClauseList(core);
  const specTail = [
    report.lightingMood.replace('_', ' ') + ' lighting',
    report.optics.godRays ? 'god rays' : '',
    report.optics.caustics ? 'caustics' : '',
    report.optics.anamorphicFlare ? 'anamorphic flare' : '',
    report.optics.bioluminescence ? 'bioluminescence' : '',
    `${report.optics.focalMm}mm`,
    report.resolution.aspectRatio,
    'raytracing PBR',
  ].filter(Boolean);
  const tailStr = specTail.join(', ');

  const budget = 480 - tailStr.length - 3;
  let head = '';
  for (const c of clauses) {
    const next = head ? `${head}, ${c}` : c;
    if (next.length <= budget) {
      head = next;
    } else if (!head) {
      head = c.slice(0, Math.max(20, budget)).trim();
      break;
    }
  }
  const combined = head ? `${head}. ${tailStr}` : tailStr;
  return combined.length <= 480 ? combined : combined.slice(0, 477).trimEnd() + '...';
}

function buildDetailed3000(report: PromptIntelligenceReport): string {
  // Footer 1: KEYWORDS([name]): formatted multi-prompt combiner up to 3000 chars
  const sections: string[] = [];
  if (report.blocks.length > 0) {
    for (const blk of report.blocks.slice(0, 6)) {
      const body = stripPromptBoilerplate(blk.body);
      sections.push(`KEYWORDS(${blk.title}): ${body}`);
    }
  } else {
    const title = report.primaryArchetype
      ? CORPUS_SCENE_PRESETS.find((p) => p.id === report.primaryArchetype)?.label || 'Main Scene'
      : 'Main Scene';
    sections.push(`KEYWORDS(${title}): ${report.cleanedText || 'Photorealistic detailed 3D environment'}`);
  }

  const opticsBits = [
    `${report.optics.focalMm}mm lens`,
    report.optics.apertureFStop ? `f/${report.optics.apertureFStop}` : 'f/8',
    report.optics.shutterSpeed || '1/60',
    report.optics.godRays ? 'volumetric god rays and sun rays' : '',
    report.optics.caustics ? 'refractive water caustics' : '',
    report.optics.anamorphicFlare ? 'anamorphic lens flare' : '',
    report.optics.bokeh ? 'shallow depth of field bokeh' : '',
    report.optics.sss ? 'subsurface scattering' : '',
    report.optics.bioluminescence ? 'bioluminescent emission' : '',
    report.optics.ssr ? 'screen space reflections' : '',
    report.optics.chromaticAberration ? 'subtle chromatic aberration' : '',
  ].filter(Boolean);

  const structuredLine = [
    `VISUAL STYLE: Photorealistic AAA PBR`,
    `LIGHTING: ${report.lightingMood.replace('_', ' ')}, global illumination, raytracing`,
    `COMPOSITION: ${report.composition.replace(/_/g, ' ')}`,
    `LENS: ${opticsBits.join(', ')}`,
    `ASPECT RATIO: ${report.resolution.aspectRatio}`,
    `RESOLUTION: ${report.resolution.label}${report.resolution.hdr ? ' HDRI' : ''}`,
    report.materialModifiers.length > 0
      ? `MATERIALS: made of ${report.materialModifiers.slice(0, 8).join(', ')}`
      : '',
  ]
    .filter(Boolean)
    .join(', ');

  sections.push(`KEYWORDS(Optics & Rendering): ${structuredLine}`);

  if (report.negativeKeywords.length > 0) {
    sections.push(`Negative Keywords: ${report.negativeKeywords.slice(0, 28).join(', ')}`);
  }

  let out = sections.join('\n');
  if (out.length > 3000) {
    out = out.slice(0, 2997).trimEnd() + '...';
  }
  return out;
}

function buildLegendComma(report: PromptIntelligenceReport): string {
  // Footer 3: Ancient legend rewrite + "made of" modifiers + comma-delimited + anti-distortion correctness
  const core = report.cleanedText || 'mountain lake illuminated at sunset';
  const matPhrase =
    report.materialModifiers.length > 0
      ? `crafted and made of ${report.materialModifiers.slice(0, 6).join(', ')}`
      : 'made of weathered stone, living timber, crystal glass, and reflective water';
  const sentences = [
    `In the ancient chronicle of light and form, behold a lifelike realm: ${core}`,
    `every structure, surface, and organism ${matPhrase}`,
    `anatomically correct proportions, clean grounded geometry, zero distortion or deformed forms`,
    `${report.lightingMood.replace('_', ' ')} illumination, volumetric sun rays, water caustics, global illumination, raytracing`,
    `${report.optics.focalMm}mm optical lens, ${report.resolution.aspectRatio}, ${report.resolution.label} HDRI`,
  ];
  return sentences.join(', ') + '.';
}

function buildScientificClean(report: PromptIntelligenceReport): string {
  // Footer 6: Replace non-scientific art/game/fantasy/scifi terms with scientific photography PBR phrasing
  let text = report.cleanedText || 'Complex natural terrain and architectural structures';
  for (const [rx, replacement] of SCIENTIFIC_REPLACEMENTS) {
    text = text.replace(rx, replacement);
  }
  const cleanText = text.replace(/\s{2,}/g, ' ').trim();
  const suffix = [
    'hyper-detailed scientific professional photography',
    'empirical physically based light transport',
    'global illumination',
    'subsurface scattering',
    'macro to planetary scale fidelity',
    `${report.optics.focalMm}mm precision optics`,
    `${report.resolution.aspectRatio} ${report.resolution.label}`,
  ].join(', ');
  const out = `${cleanText}, ${suffix}`;
  return out.length > 3000 ? out.slice(0, 2997).trimEnd() + '...' : out;
}

function buildUnifiedConsolidate(report: PromptIntelligenceReport): string {
  // Footer 4: Lossless consolidation of multiple KEYWORDS(...) blocks into one extractable master prompt
  const titleSet = report.blocks.map((b) => b.title).filter(Boolean);
  const bodyMerged =
    report.blocks.length > 0
      ? report.blocks
          .map((b) => `${b.title} (${condenseClauseList(stripPromptBoilerplate(b.body)).slice(0, 5).join(', ')})`)
          .join(' — seamlessly integrated with ')
      : report.cleanedText;
  const header =
    titleSet.length > 1
      ? `Unified Master Scene combining [${titleSet.join(', ')}]: `
      : 'Unified Master Scene: ';
  const footer = `, ${report.lightingMood.replace('_', ' ')} lighting, ${report.optics.focalMm}mm lens, ${report.resolution.aspectRatio}, ${report.renderTechniques.length > 0 ? report.renderTechniques.join(', ') : 'raytracing, global illumination'}, physically grounded PBR materials`;
  const out = `${header}${bodyMerged}${footer}`;
  return out.length > 3000 ? out.slice(0, 2997).trimEnd() + '...' : out;
}

function buildQuantumHdri32k(report: PromptIntelligenceReport): string {
  // Footer 2: 32K vertical quantum wormhole / HDRI wallpaper framing
  const core = report.cleanedText || 'quantum wormhole above a tranquil snow-capped alpine lake at sunset';
  const out = [
    `32K HDRI ${report.resolution.aspectRatio === '9:16' ? 'vertical' : 'cinematic'} master visualization: ${core}.`,
    `Luminous quantum optical light bending, sun rays and Voronoi water caustics, global illumination, quantum wavetracing, raytracing, anamorphic lens flare, ACEScg 32-bit EXR dynamic range.`,
    `${report.optics.focalMm}mm optical lens, ${report.lightingMood.replace('_', ' ')} illumination, zero washed-out highlights, museum-grade scientific and artistic realism.`,
  ].join(' ');
  return out.length > 3000 ? out.slice(0, 2997).trimEnd() + '...' : out;
}

function buildDeltaVariant(report: PromptIntelligenceReport): string {
  // Micro Mages Hard-Mode palette/lighting/angle variant preserving core scene identity
  const altLighting: Record<PromptLightingMood, string> = {
    daylight: 'golden hour sunset with deep indigo shadows',
    sunset: 'bioluminescent twilight under a crescent moon',
    golden_hour: 'crisp storm-break dawn with dramatic volumetric shafts',
    sunrise: 'amber twilight with warm practical lanterns',
    twilight: 'radiant solar eclipse sunset with fiery rim lights',
    night_neon: 'rain-drenched golden hour dusk with wet amber reflections',
    moonlight: 'aurora twilight with emerald and violet sky ripples',
    underwater: 'deep bioluminescent abyss with cyan and magenta glow',
    space: 'blue-gold binary star rim lighting with ionized dust',
    storm: 'clear twilight break with vivid cobalt zenith and gold horizon',
    studio: 'dramatic chiaroscuro rim-lit studio setup',
    eclipse: 'vivid aurora midnight with mirror-calm caustic water',
  };
  const altAngle = report.composition === 'wide' ? 'low-angle hero close-up' : 'sweeping elevated wide shot';
  const altLens = report.optics.focalMm <= 35 ? '50mm' : '24mm';
  const core = report.cleanedText || 'detailed architectural and natural 3D scene';
  return `KEYWORDS(Hard-Mode Delta Variant): ${core} — reimagined with ${altLighting[report.lightingMood]}, ${altAngle} composition, ${altLens} lens, fresh complementary palette shift, asymmetric prop layout, global illumination, raytracing, --ar ${report.resolution.aspectRatio}\nNegative Keywords: ${report.negativeReconciliation.active.slice(0, 18).join(', ')}`;
}

function buildJsonPosNeg(report: PromptIntelligenceReport): string {
  return JSON.stringify(
    {
      positive: buildUnifiedConsolidate(report),
      negative: report.negativeReconciliation.active.join(', '),
      removedConflicts: report.negativeReconciliation.removedConflicts,
      archetype: report.primaryArchetype,
      imagingMode: report.imagingMode,
      colorPipeline: report.colorPipeline,
      renderEngine: report.renderEngineHint || 'Three.js PBR',
      aspectRatio: report.resolution.aspectRatio,
      channels: report.channels,
      storyboard: report.storyboard.map((s) => ({
        index: s.index,
        title: s.title,
        angle: s.angle,
        focalMm: s.focalMm,
        durationSec: s.durationSec,
      })),
    },
    null,
    2,
  );
}

export function optimizePrompt(
  rawPrompt: string,
  mode: PromptOptimizerMode,
  extraNegatives = '',
): { optimizedPrompt: string; modeUsed: PromptOptimizerMode; report: PromptIntelligenceReport } {
  const report = analyzePromptIntelligence(rawPrompt, extraNegatives);
  if (mode === 'auto') {
    if (report.blocks.length >= 2) {
      const optimized = buildUnifiedConsolidate(report);
      return { optimizedPrompt: optimized, modeUsed: 'unified_consolidate', report: analyzePromptIntelligence(optimized, extraNegatives) };
    }
    return { optimizedPrompt: rawPrompt.trim(), modeUsed: 'auto', report };
  }
  let optimizedPrompt = rawPrompt.trim();
  switch (mode) {
    case 'compact_480':
      optimizedPrompt = buildCompact480(report);
      break;
    case 'detailed_3000':
      optimizedPrompt = buildDetailed3000(report);
      break;
    case 'quantum_hdri_32k':
      optimizedPrompt = buildQuantumHdri32k(report);
      break;
    case 'legend_comma':
      optimizedPrompt = buildLegendComma(report);
      break;
    case 'scientific_clean':
      optimizedPrompt = buildScientificClean(report);
      break;
    case 'unified_consolidate':
      optimizedPrompt = buildUnifiedConsolidate(report);
      break;
    case 'delta_variant':
      optimizedPrompt = buildDeltaVariant(report);
      break;
    case 'json_pos_neg':
      optimizedPrompt = buildJsonPosNeg(report);
      return { optimizedPrompt, modeUsed: mode, report };
  }
  return {
    optimizedPrompt,
    modeUsed: mode,
    report: analyzePromptIntelligence(optimizedPrompt, extraNegatives),
  };
}

export function formatPromptTelemetrySummary(report: PromptIntelligenceReport): string {
  const parts: string[] = [];
  if (report.primaryArchetype) {
    const preset = CORPUS_SCENE_PRESETS.find((p) => p.id === report.primaryArchetype);
    if (preset) parts.push(preset.label);
  }
  parts.push(`${report.optics.focalMm}mm (FOV ${report.optics.fovDeg}°)`);
  parts.push(report.resolution.aspectRatio);
  parts.push(report.lightingMood.replace('_', ' '));
  if (report.imagingMode !== 'standard') parts.push(`IMG:${report.imagingMode}`);
  if (report.renderEngineHint) parts.push(report.renderEngineHint);
  if (report.blocks.length > 0) parts.push(`${report.blocks.length} kw-blocks`);
  if (report.storyboard.length > 1) parts.push(`${report.storyboard.length} shots`);
  const fx: string[] = [];
  if (report.optics.godRays) fx.push('god-rays');
  if (report.optics.caustics) fx.push('caustics');
  if (report.optics.anamorphicFlare) fx.push('flare');
  if (report.optics.bioluminescence) fx.push('biolum');
  if (report.optics.bokeh) fx.push('bokeh');
  if (fx.length > 0) parts.push(`FX: ${fx.join('/')}`);
  const negInfo =
    report.negativeReconciliation.removedConflicts.length > 0
      ? `${report.negativeReconciliation.active.length} neg (-${report.negativeReconciliation.removedConflicts.length} conflicts)`
      : `${report.negativeReconciliation.active.length} neg`;
  parts.push(negInfo);
  parts.push(`${report.charCount}c`);
  return parts.join(' · ');
}
