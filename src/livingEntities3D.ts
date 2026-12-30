import * as THREE from 'three';

/**
 * 11 living animated 3D entity types spanning playable/enemy/NPC characters
 * plus natural & anthropomorphic plants, animals, minerals, and mythical creatures.
 *
 * Every entity is built uniquely from scratch per seed (no two alike), grounded
 * flush at y = 0, uses calibrated PBR roughness/metalness/emissive contrast
 * (zero washout), and attaches typed joint references on `userData.livingRig`
 * for continuous real-time hierarchical animation across every viewport.
 */
export type LivingEntityType =
  | 'player_character'
  | 'enemy_character'
  | 'npc_character'
  | 'animated_plant'
  | 'anthro_plant'
  | 'animated_animal'
  | 'anthro_animal'
  | 'animated_mineral'
  | 'anthro_mineral'
  | 'mythical_creature'
  | 'anthro_mythical';

export type LivingEntityForm = 'natural' | 'anthropomorphic';

export type LivingEntityRole =
  | 'player'
  | 'enemy'
  | 'npc'
  | 'plant'
  | 'animal'
  | 'mineral'
  | 'mythical';

export type LivingEntityMotionMode =
  | 'idle'
  | 'walk'
  | 'combat'
  | 'fly'
  | 'swim'
  | 'bloom'
  | 'hover'
  | 'prowl';

export type LivingEntitySubtype =
  // Player heroes
  | 'knight'
  | 'mage'
  | 'cyber_runner'
  | 'samurai'
  | 'archer'
  | 'warrior'
  | 'astronaut'
  | 'rogue'
  | 'explorer'
  // Enemies / villains
  | 'shadow_knight'
  | 'orc'
  | 'goblin'
  | 'skeleton'
  | 'demon_soldier'
  | 'dark_mage'
  | 'raider'
  | 'cyber_assassin'
  // NPCs
  | 'villager'
  | 'merchant'
  | 'scholar'
  | 'guard'
  | 'wizard'
  | 'blacksmith'
  | 'monk'
  | 'scientist'
  // Natural plants
  | 'flower'
  | 'lotus'
  | 'venus_flytrap'
  | 'biolum_fern'
  | 'orchid'
  | 'sunflower'
  | 'kelp'
  // Anthro plants
  | 'treant'
  | 'dryad'
  | 'spriggan'
  | 'mushroom_folk'
  | 'flora_spirit'
  // Natural animals
  | 'wolf'
  | 'fox'
  | 'lion'
  | 'tiger'
  | 'bear'
  | 'stag'
  | 'horse'
  | 'panther'
  | 'rabbit'
  | 'eagle'
  | 'owl'
  | 'raven'
  | 'shark'
  | 'whale'
  | 'dolphin'
  | 'snake'
  | 'turtle'
  | 'lizard'
  | 'frog'
  // Anthro animals
  | 'wolf_warrior'
  | 'fox_mage'
  | 'cat_folk'
  | 'lion_paladin'
  | 'bear_berserker'
  | 'stag_druid'
  | 'owl_sage'
  | 'raven_assassin'
  | 'lizardfolk'
  | 'frog_monk'
  | 'rabbit_scout'
  // Natural minerals
  | 'quartz_cluster'
  | 'amethyst_geode'
  | 'emerald_cluster'
  | 'ruby_spire'
  | 'sapphire_cluster'
  | 'obsidian_monolith'
  | 'bismuth_cluster'
  | 'opal_geode'
  | 'magma_core'
  | 'gold_vein'
  // Anthro minerals
  | 'crystal_golem'
  | 'stone_elemental'
  | 'obsidian_sentinel'
  | 'amethyst_guardian'
  | 'quartz_knight'
  | 'emerald_titan'
  | 'magma_golem'
  | 'geode_colossus'
  // Natural mythical
  | 'dragon'
  | 'wyvern'
  | 'phoenix'
  | 'griffin'
  | 'unicorn'
  | 'pegasus'
  | 'hydra'
  | 'basilisk'
  | 'kraken'
  | 'leviathan'
  | 'chimera'
  | 'cerberus'
  | 'kitsune'
  | 'thunderbird'
  | 'fairy'
  // Anthro mythical
  | 'dragonborn'
  | 'phoenix_archon'
  | 'angel'
  | 'demon_lord'
  | 'kitsune_spirit'
  | 'minotaur'
  | 'centaur'
  | 'satyr'
  | 'mermaid'
  | 'sphinx'
  | 'gorgon'
  | 'griffin_paladin'
  | 'gargoyle'
  | 'lich'
  | 'fae_queen';

export const LIVING_ENTITY_TYPES: ReadonlySet<LivingEntityType> = new Set<LivingEntityType>([
  'player_character',
  'enemy_character',
  'npc_character',
  'animated_plant',
  'anthro_plant',
  'animated_animal',
  'anthro_animal',
  'animated_mineral',
  'anthro_mineral',
  'mythical_creature',
  'anthro_mythical',
]);

export function isLivingEntityType(value: string): value is LivingEntityType {
  return LIVING_ENTITY_TYPES.has(value as LivingEntityType);
}

export interface DetectedLivingEntitySpec {
  id: string;
  name: string;
  type: LivingEntityType;
  role: LivingEntityRole;
  form: LivingEntityForm;
  subtype: LivingEntitySubtype;
  motionMode: LivingEntityMotionMode;
  primaryHex: string;
  secondaryHex: string;
  emissiveHex: string;
  emissiveIntensity: number;
  metalness: number;
  roughness: number;
  clearcoat?: number;
  transmission?: number;
  scale: number;
  pos: [number, number, number];
  rotY: number;
  weapon?: 'sword' | 'greatsword' | 'staff' | 'spear' | 'bow' | 'axe' | 'shield' | 'blade' | 'none';
  hasWings?: boolean;
  hasHorns?: boolean;
  hasHalo?: boolean;
  hasTail?: boolean;
  seedOffset: number;
}

export interface LivingEntityRig {
  type: LivingEntityType;
  role: LivingEntityRole;
  form: LivingEntityForm;
  subtype: LivingEntitySubtype;
  motionMode: LivingEntityMotionMode;
  phase: number;
  speedMul: number;
  basePos: THREE.Vector3;
  baseRotY: number;
  hips?: THREE.Object3D;
  spine?: THREE.Object3D;
  chest?: THREE.Object3D;
  head?: THREE.Object3D;
  jaw?: THREE.Object3D;
  leftArm?: THREE.Object3D;
  rightArm?: THREE.Object3D;
  leftForearm?: THREE.Object3D;
  rightForearm?: THREE.Object3D;
  leftLeg?: THREE.Object3D;
  rightLeg?: THREE.Object3D;
  leftLowerLeg?: THREE.Object3D;
  rightLowerLeg?: THREE.Object3D;
  leftWing?: THREE.Object3D;
  rightWing?: THREE.Object3D;
  leftWingTip?: THREE.Object3D;
  rightWingTip?: THREE.Object3D;
  tailSegments: THREE.Object3D[];
  petals: Array<{ obj: THREE.Object3D; baseRotX: number; baseRotZ: number; idx: number }>;
  fronds: Array<{ obj: THREE.Object3D; baseRotX: number; baseRotZ: number; idx: number }>;
  tentacles: Array<{ obj: THREE.Object3D; baseRotX: number; baseRotZ: number; idx: number }>;
  orbitShards: Array<{ obj: THREE.Object3D; radius: number; height: number; angle: number; speed: number }>;
  extraHeads: THREE.Object3D[];
  coreMesh?: THREE.Mesh;
  coreBaseScale?: number;
  coreBaseEmissive?: number;
  cape?: THREE.Object3D;
  weaponPivot?: THREE.Object3D;
  halo?: THREE.Object3D;
  eyes: THREE.Mesh[];
  hoverBaseY?: number;
}

// ---------- Deterministic Seeded RNG & Color Helpers ----------

function mulberry32(seed: number): () => number {
  let a = (Math.floor(seed) >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h || 1337;
}

function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(1, s));
  const lig = Math.max(0, Math.min(1, l));
  const c = (1 - Math.abs(2 * lig - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = lig - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hue < 60) [r, g, b] = [c, x, 0];
  else if (hue < 120) [r, g, b] = [x, c, 0];
  else if (hue < 180) [r, g, b] = [0, c, x];
  else if (hue < 240) [r, g, b] = [0, x, c];
  else if (hue < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const toHex = (v: number) =>
    Math.round(Math.max(0, Math.min(1, v + m)) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function jitterHex(hex: string, rand: () => number, hSpan = 18, lSpan = 0.08): string {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  const nh = ((hsl.h * 360 + (rand() - 0.5) * 2 * hSpan) % 360 + 360) % 360;
  const ns = Math.max(0.12, Math.min(0.92, hsl.s + (rand() - 0.5) * 0.14));
  const nl = Math.max(0.12, Math.min(0.76, hsl.l + (rand() - 0.5) * 2 * lSpan));
  return hslToHex(nh, ns, nl);
}

// ---------- Prompt Detection (Pure, Zero DOM/WebGL) ----------

interface EntityMatch {
  type: LivingEntityType;
  role: LivingEntityRole;
  form: LivingEntityForm;
  subtype: LivingEntitySubtype;
  label: string;
  motionMode: LivingEntityMotionMode;
  primaryHex: string;
  secondaryHex: string;
  emissiveHex: string;
  emissiveIntensity: number;
  metalness: number;
  roughness: number;
  clearcoat?: number;
  transmission?: number;
  scale: number;
  weapon?: DetectedLivingEntitySpec['weapon'];
  hasWings?: boolean;
  hasHorns?: boolean;
  hasHalo?: boolean;
  hasTail?: boolean;
}

const ANTHRO_CUE_RE =
  /\b(anthropomorphic|anthro|humanoid|upright|bipedal|walking\s+(?:plant|tree|flower|mushroom|wolf|fox|cat|lion|bear|stag|owl|raven|crystal|stone|mineral|dragon|phoenix)|-?folk|beastfolk|catfolk|lizardfolk|merfolk|treefolk|warrior|knight|paladin|mage|wizard|sorcerer|druid|monk|scout|assassin|berserker|archer|rogue|guard|sentinel|guardian|golem|elemental|titan|colossus|archon|lord|king|queen|prince|princess|spirit|clad|armored|armoured|robed|wielding)\b/i;

function hasLocalAnthroCue(lower: string, keyword: string): boolean {
  const idx = lower.indexOf(keyword);
  if (idx === -1) return false;
  const start = Math.max(0, idx - 34);
  const end = Math.min(lower.length, idx + keyword.length + 34);
  const window = lower.slice(start, end);
  // Treat explicit "natural <noun>" without nearby warrior/anthro suffix as natural
  if (new RegExp(`\\bnatural\\s+${keyword}\\b`, 'i').test(window) && !new RegExp(`\\b${keyword}[\\s-]*(warrior|knight|mage|golem|folk|born|sentinel|guardian|lord|queen|spirit)\\b`, 'i').test(window)) {
    return false;
  }
  return ANTHRO_CUE_RE.test(window);
}

function wantsBothForms(lower: string, categoryRe: RegExp): boolean {
  return /\bboth\b[\s\S]{0,60}\bnatural\b[\s\S]{0,30}\banthro/i.test(lower) && categoryRe.test(lower);
}

function pickFirst(lower: string, list: Array<[RegExp, EntityMatch['subtype'], string]>): [EntityMatch['subtype'], string] | null {
  for (const [re, sub, lbl] of list) {
    if (re.test(lower)) return [sub, lbl];
  }
  return null;
}

/**
 * Pure prompt analyzer returning articulated living entities requested by the user prompt.
 * Distinguishes natural vs. anthropomorphic forms cleanly and stays silent (`[]`) when a
 * prompt describes pure architecture/landscapes with no living subjects.
 */
export function detectLivingEntitiesFromPrompt(
  prompt: string,
  seed = 42026
): DetectedLivingEntitySpec[] {
  const raw = (prompt || '').trim();
  if (!raw) return [];
  const lower = raw.toLowerCase();
  const rand = mulberry32(seed ^ hashString(lower));
  const matches: EntityMatch[] = [];
  const pushUnique = (m: EntityMatch) => {
    if (matches.some((existing) => existing.type === m.type && existing.subtype === m.subtype)) {
      return;
    }
    matches.push(m);
  };

  const hasAnthroWord = /\b(anthropomorphic|anthro|humanoid|bipedal)\b/.test(lower);

  // Mask compound species/anthro/enemy phrases so e.g. "wolf warrior", "dragonborn knight",
  // "crystal knight", or "shadow knight" do not also emit a duplicate human player_character.
  const compoundNonPlayerRe =
    /\b(?:shadow|dark|death|black|dread|demon|hell|wolf|fox|lion|tiger|panther|cat|feline|bear|stag|deer|elk|owl|raven|crow|eagle|lizard|frog|toad|rabbit|bunny|dragonborn|draconic|dragon|phoenix|griffin|gryphon|kitsune|quartz|crystal|amethyst|emerald|ruby|obsidian|stone|rock|magma|lava|geode|mineral|bramble|fungal|mushroom|plant|flora|flower|fern|treant|dryad|spriggan|angel|seraph|valkyrie|fae|beast|animal)[\s-]*(?:warrior|knight|paladin|mage|wizard|sorcerer|druid|monk|scout|assassin|berserker|archer|rogue|guard|sentinel|guardian|soldier|lord|king|queen|archon|priestess|spirit|sage|hunter)\b/gi;
  const playerLower = lower.replace(compoundNonPlayerRe, ' ');
  const anthroCompoundOnlyRe =
    /\b(?:wolf|fox|lion|tiger|panther|cat|feline|bear|stag|deer|elk|owl|raven|crow|eagle|lizard|frog|toad|rabbit|bunny|dragonborn|draconic|dragon|phoenix|griffin|gryphon|kitsune|quartz|crystal|amethyst|emerald|ruby|obsidian|stone|rock|magma|lava|geode|mineral|bramble|fungal|mushroom|plant|flora|flower|fern|treant|dryad|spriggan|angel|seraph|valkyrie|fae|beast|animal)[\s-]*(?:warrior|knight|paladin|mage|wizard|sorcerer|druid|monk|scout|assassin|berserker|archer|rogue|guard|sentinel|guardian|soldier|lord|king|queen|archon|priestess|spirit|sage|hunter)\b/gi;
  const enemyLower = lower.replace(anthroCompoundOnlyRe, ' ');
  const npcLower = enemyLower.replace(/\b(?:dark|evil)\s*(?:mage|wizard|knight)\b/gi, ' ');

  // 1. PLAYER / HERO CHARACTER
  const playerSub = pickFirst(playerLower, [
    [/\b(cyber[- ]?runner|cyberpunk\s+hero|netrunner|sci[- ]?fi\s+hero|space\s+marine|mech\s+pilot)\b/, 'cyber_runner', 'Cyber Runner Hero'],
    [/\b(samurai|ronin|shogun)\b/, 'samurai', 'Samurai Hero'],
    [/\b(astronaut|cosmonaut|space\s+explorer|spaceman)\b/, 'astronaut', 'Astronaut Explorer'],
    [/\b(archer|ranger|hunter|huntress|bowman)\b/, 'archer', 'Ranger Archer'],
    [/\b(paladin|knight|crusader|templar)\b/, 'knight', 'Vanguard Knight'],
    [/\b(mage|sorcerer|sorceress|arcanist|spellcaster|battle\s*mage)\b/, 'mage', 'Arcane Mage'],
    [/\b(rogue|thief|shadow\s+blade|ninja|shinobi)\b/, 'rogue', 'Shadow Rogue'],
    [/\b(warrior|barbarian|gladiator|fighter|champion)\b/, 'warrior', 'Heroic Warrior'],
    [/\b(player\s*character|playable\s*character|protagonist|main\s*character|heroine|hero|adventurer|explorer|traveler|traveller)\b/, 'explorer', 'Hero Explorer'],
  ]);
  if (playerSub) {
    const [sub, label] = playerSub;
    const isCyber = sub === 'cyber_runner' || sub === 'astronaut';
    const isMagic = sub === 'mage';
    pushUnique({
      type: 'player_character',
      role: 'player',
      form: 'anthropomorphic',
      subtype: sub,
      label,
      motionMode: /\b(run|walk|march|stride|charge|patrol)\b/.test(lower) ? 'walk' : /\b(fight|battle|combat|clash|attack|duel|vs)\b/.test(lower) ? 'combat' : 'idle',
      primaryHex: isCyber ? '#1d4ed8' : sub === 'samurai' ? '#991b1b' : isMagic ? '#4338ca' : sub === 'archer' ? '#166534' : '#334155',
      secondaryHex: isCyber ? '#38bdf8' : sub === 'samurai' ? '#d97706' : isMagic ? '#c084fc' : '#eab308',
      emissiveHex: isCyber ? '#38bdf8' : isMagic ? '#a855f7' : '#f59e0b',
      emissiveIntensity: isCyber || isMagic ? 1.45 : 0.75,
      metalness: isMagic || sub === 'archer' ? 0.28 : 0.78,
      roughness: isMagic || sub === 'archer' ? 0.62 : 0.30,
      clearcoat: isCyber ? 0.65 : 0.25,
      scale: 1.0,
      weapon:
        sub === 'mage' ? 'staff' : sub === 'archer' ? 'bow' : sub === 'samurai' ? 'blade' : sub === 'knight' ? 'sword' : sub === 'warrior' ? 'greatsword' : sub === 'cyber_runner' ? 'blade' : sub === 'rogue' ? 'blade' : 'none',
      hasHalo: false,
      hasTail: false,
    });
  }

  // 2. ENEMY / VILLAIN CHARACTER
  const enemySub = pickFirst(enemyLower, [
    [/\b(shadow\s*knight|dark\s*knight|death\s*knight|black\s*knight|dread\s*knight)\b/, 'shadow_knight', 'Shadow Knight'],
    [/\b(cyber[- ]?assassin|mecha[- ]?assassin|hunter\s+drone|terminator|rogue\s+android)\b/, 'cyber_assassin', 'Cyber Assassin'],
    [/\b(dark\s*mage|necromancer|warlock|cultist|evil\s*wizard)\b/, 'dark_mage', 'Dark Mage'],
    [/\b(demon\s*soldier|fiend|hellknight|imp|devil\s*warrior|infernal)\b/, 'demon_soldier', 'Infernal Fiend'],
    [/\b(skeleton|undead|zombie|draugr|wraith|ghoul)\b/, 'skeleton', 'Skeletal Warrior'],
    [/\b(orc|uruk|troll|ogre|brute)\b/, 'orc', 'Orc Warlord'],
    [/\b(goblin|kobold|gremlin)\b/, 'goblin', 'Goblin Raider'],
    [/\b(raider|bandit|pirate|mercenary|villain|enemy\s*character|enemies|boss|adversary|foe|antagonist|assassin)\b/, 'raider', 'Enemy Raider'],
  ]);
  if (enemySub) {
    const [sub, label] = enemySub;
    const isBone = sub === 'skeleton';
    const isOrc = sub === 'orc' || sub === 'goblin';
    pushUnique({
      type: 'enemy_character',
      role: 'enemy',
      form: 'anthropomorphic',
      subtype: sub,
      label,
      motionMode: /\b(fight|battle|combat|clash|attack|duel|vs|enemy|boss)\b/.test(lower) ? 'combat' : 'prowl',
      primaryHex: isBone ? '#d6d3d1' : isOrc ? '#3f6212' : sub === 'demon_soldier' ? '#7f1d1d' : sub === 'dark_mage' ? '#3b0764' : '#1f2937',
      secondaryHex: isBone ? '#44403c' : isOrc ? '#78350f' : sub === 'cyber_assassin' ? '#f43f5e' : '#b91c1c',
      emissiveHex: sub === 'cyber_assassin' ? '#fb7185' : sub === 'dark_mage' ? '#c026d3' : sub === 'skeleton' ? '#22d3ee' : '#ef4444',
      emissiveIntensity: 1.55,
      metalness: isBone || isOrc ? 0.14 : 0.72,
      roughness: isBone ? 0.74 : isOrc ? 0.68 : 0.34,
      clearcoat: sub === 'cyber_assassin' ? 0.6 : 0.18,
      scale: sub === 'orc' ? 1.18 : sub === 'goblin' ? 0.76 : 1.04,
      weapon:
        sub === 'dark_mage' ? 'staff' : sub === 'orc' ? 'axe' : sub === 'demon_soldier' ? 'greatsword' : sub === 'cyber_assassin' ? 'blade' : 'sword',
      hasHorns: sub === 'demon_soldier' || sub === 'shadow_knight',
      hasTail: sub === 'demon_soldier',
    });
  }

  // 3. NPC CHARACTER
  const npcSub = pickFirst(npcLower, [
    [/\b(blacksmith|smith|forgemaster)\b/, 'blacksmith', 'Village Blacksmith'],
    [/\b(merchant|trader|vendor|shopkeeper|peddler)\b/, 'merchant', 'Traveling Merchant'],
    [/\b(scholar|scribe|librarian|professor|sage|alchemist)\b/, 'scholar', 'Arcane Scholar'],
    [/\b(scientist|researcher|doctor|engineer|technician)\b/, 'scientist', 'Field Scientist'],
    [/\b(monk|priest|cleric|acolyte|shaman|healer)\b/, 'monk', 'Temple Monk'],
    [/\b(wizard|elder\s+mage|hermit)\b/, 'wizard', 'Elder Wizard'],
    [/\b(guard|sentinel|watchman|soldier|townsguard)\b/, 'guard', 'City Guard'],
    [/\b(npc|npcs|villager|villagers|citizen|townsfolk|bystander|peasant|innkeeper|bartender|farmer)\b/, 'villager', 'Village NPC'],
  ]);
  if (npcSub && !(playerSub && playerSub[0] === 'mage' && npcSub[0] === 'wizard')) {
    const [sub, label] = npcSub;
    pushUnique({
      type: 'npc_character',
      role: 'npc',
      form: 'anthropomorphic',
      subtype: sub,
      label,
      motionMode: 'idle',
      primaryHex: sub === 'guard' ? '#475569' : sub === 'scientist' ? '#cbd5e1' : sub === 'monk' ? '#b45309' : sub === 'merchant' ? '#0f766e' : sub === 'wizard' ? '#1e3a8a' : '#7c5c3e',
      secondaryHex: sub === 'guard' ? '#eab308' : sub === 'scientist' ? '#0ea5e9' : '#d97706',
      emissiveHex: sub === 'wizard' ? '#60a5fa' : '#f59e0b',
      emissiveIntensity: sub === 'wizard' ? 1.15 : 0.35,
      metalness: sub === 'guard' ? 0.65 : 0.10,
      roughness: sub === 'guard' ? 0.38 : 0.78,
      scale: 0.96,
      weapon: sub === 'guard' ? 'spear' : sub === 'wizard' ? 'staff' : 'none',
    });
  }

  // 4. PLANTS (NATURAL & ANTHROPOMORPHIC)
  const plantCatRe = /\b(plant|plants|flower|flowers|lotus|orchid|rose|sunflower|fern|vine|vines|kelp|flytrap|venus|flora|treant|ent|dryad|spriggan|mushroom[- ]?folk|mandrake|root\s+guardian|alraune)\b/;
  const anthroPlantSub = pickFirst(lower, [
    [/\b(treant|ent|treefolk|living\s+tree|walking\s+tree|elder\s+bark)\b/, 'treant', 'Ancient Treant'],
    [/\b(dryad|nymph|alraune|flora\s+spirit|forest\s+spirit|plant\s+spirit)\b/, 'dryad', 'Forest Dryad'],
    [/\b(spriggan|root\s+guardian|wood\s+sprite|bramble\s+warrior)\b/, 'spriggan', 'Bramble Spriggan'],
    [/\b(mushroom[- ]?folk|myconid|fungal\s+warrior|toadstool\s+folk|walking\s+mushroom)\b/, 'mushroom_folk', 'Myconid Folk'],
  ]);
  const natPlantSub = pickFirst(lower, [
    [/\b(venus\s*flytrap|flytrap|carnivorous\s+plant|pitcher\s+plant|snap\s*trap)\b/, 'venus_flytrap', 'Carnivorous Flytrap'],
    [/\b(lotus|water\s*lily|lily\s+pad)\b/, 'lotus', 'Blooming Lotus'],
    [/\b(orchid|blooming\s+orchid)\b/, 'orchid', 'Luminous Orchid'],
    [/\b(sunflower)\b/, 'sunflower', 'Golden Sunflower'],
    [/\b(kelp|seaweed|seagrass)\b/, 'kelp', 'Swaying Kelp'],
    [/\b(fern|vine|vines|biolum\w*\s+plant|glowing\s+plant|animated\s+plant|living\s+plant|flower|flowers|rose|blossom|flora)\b/, 'biolum_fern', 'Bioluminescent Flora'],
  ]);
  const plantBoth = wantsBothForms(lower, plantCatRe);
  const genericAnthroPlant =
    /\b(anthro\w*|humanoid)\s+(?:\w+\s+){0,2}(plant|flora|flower|fern|vine|mushroom|tree)\b/.test(lower) ||
    /\b(plant|flora|flower|fern)\s+(warrior|knight|mage|folk|spirit|guardian|person|creature)\b/.test(lower);

  if (anthroPlantSub || genericAnthroPlant || plantBoth) {
    const [sub, label] = anthroPlantSub || ['dryad', 'Anthropomorphic Flora'];
    pushUnique({
      type: 'anthro_plant',
      role: 'plant',
      form: 'anthropomorphic',
      subtype: sub,
      label,
      motionMode: 'idle',
      primaryHex: sub === 'mushroom_folk' ? '#b91c1c' : sub === 'treant' ? '#4e3524' : '#15803d',
      secondaryHex: sub === 'mushroom_folk' ? '#fef3c7' : sub === 'dryad' ? '#f472b6' : '#2f6f35',
      emissiveHex: sub === 'dryad' ? '#f472b6' : '#15803d',
      emissiveIntensity: 0.9,
      metalness: 0.06,
      roughness: 0.78,
      scale: sub === 'treant' ? 1.24 : sub === 'mushroom_folk' ? 0.85 : 1.02,
      weapon: sub === 'spriggan' ? 'spear' : sub === 'dryad' ? 'staff' : 'none',
    });
  }
  if (natPlantSub || plantBoth || (plantCatRe.test(lower) && !anthroPlantSub && !genericAnthroPlant)) {
    const [sub, label] = natPlantSub || ['flower', 'Animated Blooming Flower'];
    pushUnique({
      type: 'animated_plant',
      role: 'plant',
      form: 'natural',
      subtype: sub,
      label,
      motionMode: 'bloom',
      primaryHex:
        sub === 'lotus' ? '#f472b6' : sub === 'sunflower' ? '#eab308' : sub === 'orchid' ? '#c084fc' : sub === 'venus_flytrap' ? '#dc2626' : '#10b981',
      secondaryHex: sub === 'sunflower' ? '#3f2e1f' : '#166534',
      emissiveHex:
        sub === 'lotus' ? '#f9a8d4' : sub === 'orchid' ? '#e879f9' : sub === 'biolum_fern' ? '#2dd4bf' : sub === 'sunflower' ? '#fde047' : '#34d399',
      emissiveIntensity: sub === 'biolum_fern' || sub === 'orchid' || sub === 'lotus' ? 1.15 : 0.4,
      metalness: 0.04,
      roughness: 0.56,
      clearcoat: 0.32,
      scale: sub === 'venus_flytrap' ? 1.15 : 0.95,
    });
  }

  // 5. ANIMALS (NATURAL & ANTHROPOMORPHIC)
  const animalCatRe = /\b(animal|animals|wolf|wolves|fox|foxes|lion|tiger|bear|stag|deer|horse|panther|cat|feline|rabbit|hare|eagle|hawk|owl|raven|crow|bird|shark|whale|dolphin|snake|serpent|turtle|lizard|frog|beastfolk|catfolk|lizardfolk|werewolf|tabaxi|kitsune)\b/;
  const anthroAnimalSub = pickFirst(lower, [
    [/\b(werewolf|wolf[- ]?(warrior|knight|mage|folk|man)|lupine)\b/, 'wolf_warrior', 'Wolf Warrior'],
    [/\b(fox[- ]?(mage|warrior|knight|folk|girl|boy)|vulpine)\b/, 'fox_mage', 'Fox Mage'],
    [/\b(cat[- ]?folk|tabaxi|feline[- ]?(warrior|mage|rogue|knight)|khajiit|tiger[- ]?warrior|panther[- ]?assassin)\b/, 'cat_folk', 'Feline Warrior'],
    [/\b(lion[- ]?(paladin|knight|warrior|king|folk)|leonin)\b/, 'lion_paladin', 'Lion Paladin'],
    [/\b(bear[- ]?(berserker|warrior|knight|folk)|ursine|werebear)\b/, 'bear_berserker', 'Bear Berserker'],
    [/\b(stag[- ]?(druid|warrior|lord|folk)|deer[- ]?folk|elk[- ]?warrior)\b/, 'stag_druid', 'Stag Druid'],
    [/\b(owl[- ]?(sage|mage|folk|warrior)|owlin|aarakocra)\b/, 'owl_sage', 'Owl Sage'],
    [/\b(raven[- ]?(assassin|rogue|mage|folk)|kenku|crow[- ]?folk|tengu)\b/, 'raven_assassin', 'Raven Assassin'],
    [/\b(lizard[- ]?folk|saurian|reptilian\s+warrior|lizard\s+warrior)\b/, 'lizardfolk', 'Lizardfolk Warrior'],
    [/\b(frog[- ]?(monk|warrior|folk|sage)|grung|bullywug|toad\s+warrior)\b/, 'frog_monk', 'Frog Monk'],
    [/\b(rabbit[- ]?(scout|rogue|warrior|folk)|harengon|bunny\s+warrior)\b/, 'rabbit_scout', 'Rabbit Scout'],
  ]);
  const natAnimalSub = pickFirst(lower, [
    [/\b(wolf|wolves|direwolf|timberwolf)\b/, 'wolf', 'Articulated Wolf'],
    [/\b(fox|foxes)\b/, 'fox', 'Articulated Fox'],
    [/\b(lion|lioness)\b/, 'lion', 'Regal Lion'],
    [/\b(tiger)\b/, 'tiger', 'Bengal Tiger'],
    [/\b(bear|grizzly|polar\s+bear)\b/, 'bear', 'Grizzly Bear'],
    [/\b(stag|deer|elk|buck)\b/, 'stag', 'Forest Stag'],
    [/\b(horse|stallion|mare|mustang)\b/, 'horse', 'Galloping Stallion'],
    [/\b(panther|jaguar|leopard|cougar|black\s+cat|cat)\b/, 'panther', 'Shadow Panther'],
    [/\b(rabbit|hare|bunny)\b/, 'rabbit', 'Meadow Rabbit'],
    [/\b(eagle|hawk|falcon)\b/, 'eagle', 'Soaring Eagle'],
    [/\b(owl)\b/, 'owl', 'Horned Owl'],
    [/\b(raven|crow|bird)\b/, 'raven', 'Night Raven'],
    [/\b(shark|great\s+white)\b/, 'shark', 'Apex Shark'],
    [/\b(whale|orca)\b/, 'whale', 'Ocean Whale'],
    [/\b(dolphin)\b/, 'dolphin', 'Swift Dolphin'],
    [/\b(snake|cobra|viper|python|serpent)\b/, 'snake', 'Coiled Serpent'],
    [/\b(turtle|tortoise)\b/, 'turtle', 'Ancient Turtle'],
    [/\b(lizard|iguana|gecko|chameleon)\b/, 'lizard', 'Crested Lizard'],
    [/\b(frog|toad)\b/, 'frog', 'Emerald Frog'],
  ]);
  const animalBoth = wantsBothForms(lower, animalCatRe);
  const genericAnthroAnimal =
    /\b(anthro\w*|humanoid)\s+(?:\w+\s+){0,2}(animal|wolf|fox|lion|tiger|bear|stag|deer|cat|feline|owl|raven|eagle|shark|lizard|frog|rabbit|beast)\b/.test(lower) ||
    /\b(beastfolk|animal\s+folk|animal\s+warrior|furry\s+warrior)\b/.test(lower);

  if (anthroAnimalSub || genericAnthroAnimal || animalBoth) {
    let sub: LivingEntitySubtype = anthroAnimalSub ? anthroAnimalSub[0] : 'wolf_warrior';
    let label = anthroAnimalSub ? anthroAnimalSub[1] : 'Anthropomorphic Beastfolk';
    if (!anthroAnimalSub && natAnimalSub) {
      const map: Record<string, [LivingEntitySubtype, string]> = {
        wolf: ['wolf_warrior', 'Anthropomorphic Wolf'],
        fox: ['fox_mage', 'Anthropomorphic Fox'],
        lion: ['lion_paladin', 'Anthropomorphic Lion'],
        tiger: ['cat_folk', 'Anthropomorphic Tiger'],
        panther: ['cat_folk', 'Anthropomorphic Panther'],
        bear: ['bear_berserker', 'Anthropomorphic Bear'],
        stag: ['stag_druid', 'Anthropomorphic Stag'],
        owl: ['owl_sage', 'Anthropomorphic Owl'],
        raven: ['raven_assassin', 'Anthropomorphic Raven'],
        eagle: ['owl_sage', 'Anthropomorphic Eagle'],
        lizard: ['lizardfolk', 'Anthropomorphic Lizard'],
        frog: ['frog_monk', 'Anthropomorphic Frog'],
        rabbit: ['rabbit_scout', 'Anthropomorphic Rabbit'],
      };
      const mapped = map[natAnimalSub[0]];
      if (mapped) {
        sub = mapped[0];
        label = mapped[1];
      }
    }
    pushUnique({
      type: 'anthro_animal',
      role: 'animal',
      form: 'anthropomorphic',
      subtype: sub,
      label,
      motionMode: /\b(fight|battle|combat|clash|attack)\b/.test(lower) ? 'combat' : 'idle',
      primaryHex:
        sub === 'fox_mage' ? '#c2410c' : sub === 'lion_paladin' ? '#b45309' : sub === 'bear_berserker' ? '#573b26' : sub === 'lizardfolk' ? '#15803d' : sub === 'frog_monk' ? '#16a34a' : sub === 'owl_sage' ? '#92400e' : sub === 'raven_assassin' ? '#1e293b' : '#64748b',
      secondaryHex: sub === 'lion_paladin' ? '#f59e0b' : sub === 'fox_mage' ? '#f8fafc' : '#334155',
      emissiveHex: sub === 'fox_mage' ? '#38bdf8' : sub === 'lion_paladin' ? '#fbbf24' : '#f59e0b',
      emissiveIntensity: 0.72,
      metalness: sub === 'lion_paladin' || sub === 'wolf_warrior' ? 0.56 : 0.14,
      roughness: sub === 'lizardfolk' || sub === 'frog_monk' ? 0.42 : 0.78,
      scale: sub === 'bear_berserker' ? 1.24 : sub === 'rabbit_scout' ? 0.86 : 1.02,
      weapon:
        sub === 'fox_mage' || sub === 'stag_druid' || sub === 'owl_sage' ? 'staff' : sub === 'bear_berserker' ? 'axe' : sub === 'raven_assassin' ? 'blade' : sub === 'rabbit_scout' ? 'bow' : 'sword',
      hasWings: sub === 'owl_sage' || sub === 'raven_assassin',
      hasHorns: sub === 'stag_druid',
      hasTail: true,
    });
  }
  if (
    natAnimalSub &&
    (animalBoth || !genericAnthroAnimal || !hasLocalAnthroCue(lower, natAnimalSub[0] === 'panther' ? 'cat' : natAnimalSub[0]))
  ) {
    const [sub, label] = natAnimalSub;
    const isBird = sub === 'eagle' || sub === 'owl' || sub === 'raven';
    const isMarine = sub === 'shark' || sub === 'whale' || sub === 'dolphin';
    const skipBecauseOnlyAnthro =
      anthroAnimalSub &&
      !animalBoth &&
      new RegExp(`\\b(anthro\\w*|humanoid|were)\\w*\\s+${sub}\\b`, 'i').test(lower);
    if (!skipBecauseOnlyAnthro) {
      pushUnique({
        type: 'animated_animal',
        role: 'animal',
        form: 'natural',
        subtype: sub,
        label,
        motionMode: isBird ? 'fly' : isMarine ? 'swim' : 'prowl',
        primaryHex:
          sub === 'fox' ? '#c2410c' : sub === 'lion' ? '#b45309' : sub === 'tiger' ? '#ea580c' : sub === 'bear' ? '#4a3222' : sub === 'stag' ? '#7c5333' : sub === 'panther' || sub === 'raven' ? '#1e293b' : sub === 'shark' ? '#475569' : sub === 'whale' ? '#1e3a8a' : sub === 'dolphin' ? '#64748b' : sub === 'frog' || sub === 'snake' || sub === 'lizard' ? '#15803d' : sub === 'turtle' ? '#3f6212' : sub === 'rabbit' ? '#d6d3d1' : '#64748b',
        secondaryHex: sub === 'lion' ? '#78350f' : sub === 'tiger' ? '#1c1917' : sub === 'eagle' ? '#f8fafc' : '#cbd5e1',
        emissiveHex: sub === 'wolf' || sub === 'panther' ? '#f59e0b' : '#eab308',
        emissiveIntensity: 0.45,
        metalness: isMarine ? 0.12 : 0.05,
        roughness: isMarine ? 0.24 : sub === 'frog' || sub === 'snake' ? 0.34 : 0.80,
        clearcoat: isMarine || sub === 'frog' ? 0.65 : 0.08,
        scale: sub === 'whale' ? 1.55 : sub === 'bear' || sub === 'stag' || sub === 'horse' ? 1.15 : sub === 'rabbit' || sub === 'frog' ? 0.68 : 0.94,
        hasWings: isBird,
        hasHorns: sub === 'stag',
        hasTail: !isBird && sub !== 'frog',
      });
    }
  } else if (/\b(animal|animals)\b/.test(lower) && !anthroAnimalSub && !genericAnthroAnimal) {
    pushUnique({
      type: 'animated_animal',
      role: 'animal',
      form: 'natural',
      subtype: 'wolf',
      label: 'Animated Wolf',
      motionMode: 'prowl',
      primaryHex: '#64748b',
      secondaryHex: '#cbd5e1',
      emissiveHex: '#f59e0b',
      emissiveIntensity: 0.5,
      metalness: 0.05,
      roughness: 0.8,
      scale: 0.96,
      hasTail: true,
    });
  }

  // 6. MINERALS (NATURAL & ANTHROPOMORPHIC)
  const mineralCatRe = /\b(mineral|minerals|crystal|crystals|quartz|amethyst|emerald|ruby|sapphire|obsidian|bismuth|opal|geode|magma|gemstone|golem|elemental|colossus|stone\s+guardian|crystal\s+knight)\b/;
  const anthroMineralSub = pickFirst(lower, [
    [/\b(crystal\s*golem|quartz\s*golem|gem\s*golem)\b/, 'crystal_golem', 'Crystal Golem'],
    [/\b(magma\s*golem|lava\s*golem|fire\s*elemental|volcanic\s*golem)\b/, 'magma_golem', 'Magma Golem'],
    [/\b(obsidian\s*(sentinel|golem|guardian|knight|titan))\b/, 'obsidian_sentinel', 'Obsidian Sentinel'],
    [/\b(amethyst\s*(guardian|golem|knight|titan))\b/, 'amethyst_guardian', 'Amethyst Guardian'],
    [/\b(quartz\s*(knight|guardian|warrior|sentinel))\b/, 'quartz_knight', 'Quartz Knight'],
    [/\b(emerald\s*(titan|golem|guardian|colossus))\b/, 'emerald_titan', 'Emerald Titan'],
    [/\b(geode\s*(colossus|golem|guardian|titan))\b/, 'geode_colossus', 'Geode Colossus'],
    [/\b(stone\s*(elemental|golem|guardian|titan)|earth\s*elemental|rock\s*golem|mineral\s*golem|golem|elemental)\b/, 'stone_elemental', 'Stone Elemental'],
  ]);
  const natMineralSub = pickFirst(lower, [
    [/\b(amethyst)\b/, 'amethyst_geode', 'Amethyst Geode'],
    [/\b(emerald)\b/, 'emerald_cluster', 'Emerald Cluster'],
    [/\b(ruby)\b/, 'ruby_spire', 'Ruby Spire'],
    [/\b(sapphire)\b/, 'sapphire_cluster', 'Sapphire Cluster'],
    [/\b(obsidian)\b/, 'obsidian_monolith', 'Obsidian Monolith'],
    [/\b(bismuth)\b/, 'bismuth_cluster', 'Bismuth Cluster'],
    [/\b(opal)\b/, 'opal_geode', 'Opal Geode'],
    [/\b(magma\s*core|lava\s*crystal)\b/, 'magma_core', 'Magma Core'],
    [/\b(gold\s*(vein|ore|mineral))\b/, 'gold_vein', 'Gold Ore Cluster'],
    [/\b(quartz|crystal\s*cluster|living\s*mineral|animated\s*mineral|mineral|minerals|geode|gemstone)\b/, 'quartz_cluster', 'Resonant Quartz Cluster'],
  ]);
  const mineralBoth = wantsBothForms(lower, mineralCatRe);
  const genericAnthroMineral =
    /\b(anthro\w*|humanoid)\s+(?:\w+\s+){0,2}(mineral|crystal|quartz|amethyst|emerald|ruby|obsidian|stone|rock|geode|gem)\b/.test(lower);

  if (anthroMineralSub || genericAnthroMineral || mineralBoth) {
    const [sub, label] = anthroMineralSub || ['crystal_golem', 'Anthropomorphic Crystal Golem'];
    const isMagma = sub === 'magma_golem';
    const isObs = sub === 'obsidian_sentinel';
    const isEm = sub === 'emerald_titan';
    const isAm = sub === 'amethyst_guardian';
    pushUnique({
      type: 'anthro_mineral',
      role: 'mineral',
      form: 'anthropomorphic',
      subtype: sub,
      label,
      motionMode: 'idle',
      primaryHex: isMagma ? '#292524' : isObs ? '#0f172a' : isEm ? '#059669' : isAm ? '#7c3aed' : sub === 'stone_elemental' ? '#64748b' : '#38bdf8',
      secondaryHex: isMagma ? '#f97316' : isObs ? '#6366f1' : '#e2e8f0',
      emissiveHex: isMagma ? '#fb923c' : isObs ? '#a855f7' : isEm ? '#34d399' : isAm ? '#c084fc' : '#38bdf8',
      emissiveIntensity: 1.5,
      metalness: isObs ? 0.86 : 0.42,
      roughness: isObs || sub === 'crystal_golem' || isEm || isAm ? 0.16 : 0.72,
      clearcoat: 0.88,
      transmission: sub === 'crystal_golem' || isEm || isAm ? 0.42 : 0,
      scale: sub === 'geode_colossus' || sub === 'emerald_titan' ? 1.42 : 1.28,
      weapon: sub === 'quartz_knight' ? 'sword' : 'none',
    });
  }
  if (
    natMineralSub &&
    (mineralBoth ||
      (!anthroMineralSub && !genericAnthroMineral) ||
      /\b(cluster|geode|monolith|spire|ore|vein|core|natural\s+mineral)\b/.test(lower) ||
      (anthroMineralSub && !anthroMineralSub[0].startsWith(natMineralSub[0].split('_')[0])))
  ) {
    const [sub, label] = natMineralSub;
    const hexMap: Record<string, [string, string]> = {
      amethyst_geode: ['#7c3aed', '#d8b4fe'],
      emerald_cluster: ['#059669', '#6ee7b7'],
      ruby_spire: ['#dc2626', '#fda4af'],
      sapphire_cluster: ['#2563eb', '#93c5fd'],
      obsidian_monolith: ['#0f172a', '#a855f7'],
      bismuth_cluster: ['#0ea5e9', '#f472b6'],
      opal_geode: ['#38bdf8', '#fde68a'],
      magma_core: ['#292524', '#f97316'],
      gold_vein: ['#f59e0b', '#fef08a'],
      quartz_cluster: ['#7dd3fc', '#e0f2fe'],
    };
    const [prim, emis] = hexMap[sub] || ['#38bdf8', '#bae6fd'];
    pushUnique({
      type: 'animated_mineral',
      role: 'mineral',
      form: 'natural',
      subtype: sub,
      label,
      motionMode: 'hover',
      primaryHex: prim,
      secondaryHex: '#334155',
      emissiveHex: emis,
      emissiveIntensity: 1.35,
      metalness: sub === 'gold_vein' || sub === 'bismuth_cluster' ? 0.92 : sub === 'obsidian_monolith' ? 0.85 : 0.25,
      roughness: sub === 'gold_vein' ? 0.2 : 0.14,
      clearcoat: 0.95,
      transmission: sub === 'gold_vein' || sub === 'magma_core' || sub === 'obsidian_monolith' ? 0 : 0.58,
      scale: 1.05,
    });
  }

  // 7. MYTHICAL CREATURES (NATURAL & ANTHROPOMORPHIC)
  const mythCatRe = /\b(mythic\w*|dragon|dragons|wyvern|phoenix|griffin|gryphon|unicorn|pegasus|hydra|basilisk|kraken|leviathan|chimera|cerberus|kitsune|thunderbird|fairy|sprite|dragonborn|angel|seraph|valkyrie|demon\s+lord|tiefling|minotaur|centaur|satyr|faun|mermaid|merfolk|siren|sphinx|gorgon|medusa|gargoyle|lich|reaper|fae\s+queen)\b/;
  const anthroMythSub = pickFirst(lower, [
    [/\b(dragonborn|draconic\s+(knight|warrior|mage|paladin)|dragon[- ]?(knight|warrior|folk|man|person))\b/, 'dragonborn', 'Dragonborn Knight'],
    [/\b(phoenix[- ]?(archon|knight|warrior|spirit|queen|lord))\b/, 'phoenix_archon', 'Phoenix Archon'],
    [/\b(angel|archangel|seraph|seraphim|valkyrie|celestial\s+warrior)\b/, 'angel', 'Radiant Seraph'],
    [/\b(demon\s*(lord|king|queen|prince)|tiefling|balrog|archdemon|devil\s*lord)\b/, 'demon_lord', 'Demon Lord'],
    [/\b(kitsune[- ]?(spirit|mage|warrior|priestess)|nine[- ]?tailed\s+spirit)\b/, 'kitsune_spirit', 'Kitsune Spirit'],
    [/\b(minotaur)\b/, 'minotaur', 'Minotaur Champion'],
    [/\b(centaur)\b/, 'centaur', 'Centaur Lancer'],
    [/\b(satyr|faun)\b/, 'satyr', 'Forest Satyr'],
    [/\b(mermaid|merman|merfolk|siren)\b/, 'mermaid', 'Ocean Merfolk'],
    [/\b(sphinx)\b/, 'sphinx', 'Golden Sphinx'],
    [/\b(gorgon|medusa)\b/, 'gorgon', 'Gorgon Oracle'],
    [/\b(griffin[- ]?(paladin|knight|warrior))\b/, 'griffin_paladin', 'Griffin Paladin'],
    [/\b(gargoyle)\b/, 'gargoyle', 'Stone Gargoyle'],
    [/\b(lich|grim\s*reaper|reaper|death\s*lord)\b/, 'lich', 'Arcane Lich'],
    [/\b(fae[- ]?(queen|king|lord|warrior)|fairy\s+queen)\b/, 'fae_queen', 'Fae Sovereign'],
  ]);
  const natMythSub = pickFirst(lower, [
    [/\b(wyvern)\b/, 'wyvern', 'Soaring Wyvern'],
    [/\b(dragon|dragons|drake)\b/, 'dragon', 'Winged Dragon'],
    [/\b(phoenix)\b/, 'phoenix', 'Blazing Phoenix'],
    [/\b(griffin|gryphon)\b/, 'griffin', 'Royal Griffin'],
    [/\b(unicorn)\b/, 'unicorn', 'Celestial Unicorn'],
    [/\b(pegasus)\b/, 'pegasus', 'Winged Pegasus'],
    [/\b(hydra)\b/, 'hydra', 'Multi-Head Hydra'],
    [/\b(basilisk|cockatrice)\b/, 'basilisk', 'Venom Basilisk'],
    [/\b(kraken)\b/, 'kraken', 'Abyssal Kraken'],
    [/\b(leviathan|sea\s*serpent)\b/, 'leviathan', 'Sea Leviathan'],
    [/\b(chimera)\b/, 'chimera', 'Fierce Chimera'],
    [/\b(cerberus)\b/, 'cerberus', 'Three-Head Cerberus'],
    [/\b(kitsune|nine[- ]?tailed\s+fox)\b/, 'kitsune', 'Nine-Tail Kitsune'],
    [/\b(thunderbird)\b/, 'thunderbird', 'Storm Thunderbird'],
    [/\b(fairy|sprite|pixie)\b/, 'fairy', 'Luminous Fairy'],
  ]);
  const mythBoth = wantsBothForms(lower, mythCatRe);
  const genericAnthroMyth =
    /\b(anthro\w*|humanoid)\s+(?:\w+\s+){0,2}(mythic\w*|dragon|phoenix|griffin|gryphon|unicorn|kraken|hydra|kitsune|cerberus)\b/.test(lower);

  if (anthroMythSub || genericAnthroMyth || mythBoth) {
    let sub: LivingEntitySubtype = anthroMythSub ? anthroMythSub[0] : 'dragonborn';
    let label = anthroMythSub ? anthroMythSub[1] : 'Anthropomorphic Dragonborn';
    if (!anthroMythSub && natMythSub) {
      const m: Record<string, [LivingEntitySubtype, string]> = {
        dragon: ['dragonborn', 'Anthropomorphic Dragon'],
        phoenix: ['phoenix_archon', 'Anthropomorphic Phoenix'],
        griffin: ['griffin_paladin', 'Anthropomorphic Griffin'],
        kitsune: ['kitsune_spirit', 'Anthropomorphic Kitsune'],
      };
      if (m[natMythSub[0]]) [sub, label] = m[natMythSub[0]];
    }
    const isLight = sub === 'angel' || sub === 'phoenix_archon' || sub === 'griffin_paladin' || sub === 'fae_queen';
    const isDark = sub === 'demon_lord' || sub === 'lich' || sub === 'gargoyle';
    pushUnique({
      type: 'anthro_mythical',
      role: 'mythical',
      form: 'anthropomorphic',
      subtype: sub,
      label,
      motionMode: sub === 'angel' || sub === 'fae_queen' || sub === 'phoenix_archon' ? 'hover' : 'combat',
      primaryHex:
        sub === 'angel' ? '#f8fafc' : sub === 'demon_lord' ? '#7f1d1d' : sub === 'dragonborn' ? '#991b1b' : sub === 'phoenix_archon' ? '#ea580c' : sub === 'mermaid' ? '#0d9488' : sub === 'gargoyle' ? '#475569' : sub === 'lich' ? '#1e1b4b' : sub === 'fae_queen' ? '#a855f7' : '#b45309',
      secondaryHex: isLight ? '#fbbf24' : isDark ? '#f43f5e' : '#f59e0b',
      emissiveHex:
        sub === 'angel' ? '#fde68a' : sub === 'demon_lord' ? '#f97316' : sub === 'phoenix_archon' ? '#fb923c' : sub === 'lich' ? '#22d3ee' : sub === 'mermaid' ? '#2dd4bf' : sub === 'fae_queen' ? '#e879f9' : '#f59e0b',
      emissiveIntensity: 1.45,
      metalness: sub === 'mermaid' || sub === 'satyr' || sub === 'minotaur' ? 0.18 : 0.66,
      roughness: sub === 'mermaid' || sub === 'dragonborn' ? 0.32 : sub === 'gargoyle' ? 0.86 : 0.42,
      clearcoat: sub === 'mermaid' || sub === 'dragonborn' ? 0.58 : 0.2,
      scale: sub === 'demon_lord' || sub === 'minotaur' ? 1.32 : sub === 'centaur' ? 1.24 : 1.12,
      weapon:
        sub === 'angel' || sub === 'dragonborn' || sub === 'demon_lord' ? 'greatsword' : sub === 'centaur' ? 'spear' : sub === 'minotaur' ? 'axe' : sub === 'lich' || sub === 'fae_queen' || sub === 'kitsune_spirit' ? 'staff' : 'sword',
      hasWings: ['angel', 'demon_lord', 'dragonborn', 'phoenix_archon', 'griffin_paladin', 'gargoyle', 'fae_queen'].includes(sub),
      hasHorns: ['demon_lord', 'dragonborn', 'minotaur', 'satyr', 'gargoyle'].includes(sub),
      hasHalo: sub === 'angel' || sub === 'phoenix_archon',
      hasTail: ['dragonborn', 'demon_lord', 'kitsune_spirit', 'centaur', 'mermaid', 'sphinx', 'gorgon'].includes(sub),
    });
  }
  if (
    natMythSub &&
    (mythBoth || !genericAnthroMyth || /\b(natural\s+myth|beast|wild\s+dragon|flying\s+dragon)\b/.test(lower))
  ) {
    const [sub, label] = natMythSub;
    const isFlyer = ['dragon', 'wyvern', 'phoenix', 'griffin', 'pegasus', 'thunderbird', 'fairy'].includes(sub);
    const isMarine = sub === 'kraken' || sub === 'leviathan';
    const skipOnlyAnthro =
      anthroMythSub &&
      !mythBoth &&
      new RegExp(`\\b${sub}\\s*(born|lord|archon|paladin|knight|warrior|spirit)\\b`, 'i').test(lower) &&
      !new RegExp(`\\b(wild|flying|natural|giant)\\s+${sub}\\b`, 'i').test(lower);
    if (!skipOnlyAnthro) {
      pushUnique({
        type: 'mythical_creature',
        role: 'mythical',
        form: 'natural',
        subtype: sub,
        label,
        motionMode: isFlyer ? 'fly' : isMarine ? 'swim' : 'prowl',
        primaryHex:
          sub === 'dragon' || sub === 'wyvern' ? '#991b1b' : sub === 'phoenix' ? '#ea580c' : sub === 'unicorn' || sub === 'pegasus' ? '#e2e8f0' : sub === 'griffin' || sub === 'chimera' ? '#b45309' : sub === 'hydra' || sub === 'basilisk' ? '#166534' : sub === 'kraken' ? '#312e81' : sub === 'leviathan' ? '#0f766e' : sub === 'kitsune' ? '#f8fafc' : sub === 'thunderbird' ? '#1d4ed8' : sub === 'fairy' ? '#c084fc' : '#334155',
        secondaryHex: sub === 'phoenix' ? '#facc15' : sub === 'unicorn' ? '#f472b6' : sub === 'dragon' ? '#f59e0b' : sub === 'kraken' ? '#ec4899' : '#e2e8f0',
        emissiveHex:
          sub === 'phoenix' ? '#fb923c' : sub === 'unicorn' ? '#f9a8d4' : sub === 'dragon' || sub === 'wyvern' ? '#f97316' : sub === 'kraken' ? '#e879f9' : sub === 'thunderbird' ? '#38bdf8' : sub === 'fairy' ? '#f0abfc' : '#22d3ee',
        emissiveIntensity: sub === 'phoenix' || sub === 'fairy' || sub === 'thunderbird' ? 1.8 : 1.15,
        metalness: sub === 'dragon' || sub === 'wyvern' || sub === 'basilisk' ? 0.36 : 0.14,
        roughness: sub === 'unicorn' || sub === 'pegasus' || sub === 'kitsune' ? 0.48 : 0.36,
        clearcoat: sub === 'dragon' || sub === 'leviathan' || sub === 'kraken' ? 0.62 : 0.25,
        scale: sub === 'dragon' || sub === 'leviathan' || sub === 'kraken' ? 1.38 : sub === 'fairy' ? 0.72 : 1.18,
        hasWings: isFlyer,
        hasHorns: ['dragon', 'wyvern', 'unicorn', 'chimera'].includes(sub),
        hasTail: sub !== 'fairy',
      });
    }
  } else if (/\bmythic(al)?\s*(creature|creatures|beast|beasts)\b/.test(lower) && !anthroMythSub) {
    pushUnique({
      type: 'mythical_creature',
      role: 'mythical',
      form: 'natural',
      subtype: 'dragon',
      label: 'Winged Dragon',
      motionMode: 'fly',
      primaryHex: '#991b1b',
      secondaryHex: '#f59e0b',
      emissiveHex: '#f97316',
      emissiveIntensity: 1.25,
      metalness: 0.36,
      roughness: 0.34,
      clearcoat: 0.62,
      scale: 1.38,
      hasWings: true,
      hasHorns: true,
      hasTail: true,
    });
  }

  // If the prompt explicitly says "all characters" / "anthropomorphic" with no specific subtype matched,
  // make sure we respect the user's intent without polluting pure architectural prompts.
  if (matches.length === 0 && hasAnthroWord && /\b(creature|being|entity|character)\b/.test(lower)) {
    pushUnique({
      type: 'anthro_mythical',
      role: 'mythical',
      form: 'anthropomorphic',
      subtype: 'dragonborn',
      label: 'Draconic Being',
      motionMode: 'idle',
      primaryHex: '#0f766e',
      secondaryHex: '#f59e0b',
      emissiveHex: '#2dd4bf',
      emissiveIntensity: 1.25,
      metalness: 0.58,
      roughness: 0.34,
      clearcoat: 0.45,
      scale: 1.1,
      weapon: 'staff',
      hasWings: true,
      hasHorns: true,
      hasTail: true,
    });
  }

  // Limit gracefully to keep frame clean & legible even on mega-prompts listing 15 creatures
  const capped = matches.slice(0, 12);
  if (capped.length === 0) return [];

  // Semicircle stage layout facing the camera (+Z) or opposing player vs enemy duel
  const hasPlayer = capped.some((m) => m.role === 'player');
  const hasEnemy = capped.some((m) => m.role === 'enemy');
  const count = capped.length;

  return capped.map((m, idx) => {
    const jitterScale = 0.92 + rand() * 0.16;
    const isFlyer = m.motionMode === 'fly';
    const isHover = m.motionMode === 'hover' && m.type === 'anthro_mythical';

    let x = 0;
    let z = 0;
    let rotY = 0;

    if (count === 1) {
      x = (rand() - 0.5) * 0.4;
      z = 1.6;
      rotY = (rand() - 0.5) * 0.25;
    } else if (count === 2 && hasPlayer && hasEnemy) {
      x = m.role === 'player' ? -2.4 : 2.4;
      z = 1.8;
      rotY = m.role === 'player' ? Math.PI * 0.42 : -Math.PI * 0.42;
    } else {
      const cols = Math.min(count, 6);
      const row = Math.floor(idx / cols);
      const col = idx % cols;
      const inRow = Math.min(cols, count - row * cols);
      const spacing = row === 0 && count <= 3 ? 3.4 : 3.1;
      const sameParity = inRow % 2 === cols % 2;
      const rowStagger = row % 2 === 1 && sameParity ? spacing * 0.5 : 0;
      x = (col - (inRow - 1) / 2) * spacing + rowStagger + (rand() - 0.5) * 0.22;
      const arcZ = Math.abs(x) * 0.18;
      z = 2.8 - row * 3.8 - arcZ + (rand() - 0.5) * 0.25;
      rotY = Math.atan2(-x * 0.42, 9.2 - z);
    }

    const baseY = isFlyer ? (m.subtype === 'fairy' ? 2.1 : 2.65) : isHover ? (idx >= 6 ? 2.15 : 1.15) : 0;

    return {
      id: `living_${idx}_${m.subtype}_${Math.floor(rand() * 9999)}`,
      name: m.label,
      type: m.type,
      role: m.role,
      form: m.form,
      subtype: m.subtype,
      motionMode: m.motionMode,
      primaryHex: jitterHex(m.primaryHex, rand, 18, 0.08),
      secondaryHex: jitterHex(m.secondaryHex, rand, 16, 0.07),
      emissiveHex: jitterHex(m.emissiveHex, rand, 14, 0.06),
      emissiveIntensity: Number((m.emissiveIntensity * (0.9 + rand() * 0.25)).toFixed(2)),
      metalness: m.metalness,
      roughness: m.roughness,
      clearcoat: m.clearcoat,
      transmission: m.transmission,
      scale: Number((m.scale * jitterScale).toFixed(2)),
      pos: [Number(x.toFixed(2)), Number(baseY.toFixed(2)), Number(z.toFixed(2))],
      rotY: Number(rotY.toFixed(3)),
      weapon: m.weapon,
      hasWings: m.hasWings,
      hasHorns: m.hasHorns,
      hasHalo: m.hasHalo,
      hasTail: m.hasTail,
      seedOffset: Math.floor(rand() * 100000),
    };
  });
}

// ---------- Material & Sculpt Helper Utilities ----------

function makeMat(
  colorHex: string,
  opts: {
    metalness?: number;
    roughness?: number;
    emissiveHex?: string;
    emissiveIntensity?: number;
    clearcoat?: number;
    transmission?: number;
    opacity?: number;
    side?: THREE.Side;
    monochrome?: boolean;
    isSoftwareGl?: boolean;
  } = {}
): THREE.Material {
  const c = new THREE.Color(colorHex);
  if (opts.monochrome) {
    const lum = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
    c.setRGB(lum, lum * 1.02, lum * 0.96);
  }
  const hasEm = !!opts.emissiveHex && (opts.emissiveIntensity ?? 0) > 0.01;
  const emColor = hasEm ? new THREE.Color(opts.emissiveHex!) : new THREE.Color(0x000000);
  if (hasEm && opts.monochrome) {
    const lum = 0.2126 * emColor.r + 0.7152 * emColor.g + 0.0722 * emColor.b;
    emColor.setRGB(lum, lum, lum);
  }
  const wantPhysical =
    !opts.isSoftwareGl &&
    ((opts.clearcoat ?? 0) > 0.2 || (opts.transmission ?? 0) > 0.15);

  if (wantPhysical) {
    return new THREE.MeshPhysicalMaterial({
      color: c,
      metalness: Math.max(0, Math.min(1, opts.metalness ?? 0.1)),
      roughness: Math.max(0.05, Math.min(1, opts.roughness ?? 0.5)),
      clearcoat: opts.clearcoat ?? 0,
      clearcoatRoughness: 0.18,
      transmission: opts.transmission ?? 0,
      ior: 1.5,
      thickness: (opts.transmission ?? 0) > 0 ? 0.65 : 0,
      transparent: (opts.opacity ?? 1) < 0.99 || (opts.transmission ?? 0) > 0.1,
      opacity: opts.opacity ?? ((opts.transmission ?? 0) > 0.1 ? 0.88 : 1),
      emissive: emColor,
      emissiveIntensity: hasEm ? (opts.emissiveIntensity ?? 0) : 0,
      side: opts.side ?? THREE.FrontSide,
    });
  }

  return new THREE.MeshStandardMaterial({
    color: c,
    metalness: Math.max(0, Math.min(1, opts.metalness ?? 0.12)),
    roughness: Math.max(0.06, Math.min(1, opts.roughness ?? 0.58)),
    transparent: (opts.opacity ?? 1) < 0.99 || (opts.transmission ?? 0) > 0.15,
    opacity: opts.opacity ?? ((opts.transmission ?? 0) > 0.15 ? 0.82 : 1),
    emissive: emColor,
    emissiveIntensity: hasEm ? (opts.emissiveIntensity ?? 0) : 0,
    side: opts.side ?? THREE.FrontSide,
  });
}

function groundGroupToZero(grp: THREE.Group, isAerial = false): void {
  if (isAerial) return;
  grp.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(grp);
  if (Number.isFinite(box.min.y) && Math.abs(box.min.y) > 0.001) {
    grp.position.y -= box.min.y;
  }
}

function inferSubtypeFromName(type: LivingEntityType, name: string): LivingEntitySubtype {
  const n = name.toLowerCase();
  const pairs: Array<[RegExp, LivingEntitySubtype]> = [
    [/cyber.?runner/, 'cyber_runner'],
    [/samurai|ronin/, 'samurai'],
    [/astronaut/, 'astronaut'],
    [/archer|ranger/, 'archer'],
    [/knight|paladin/, 'knight'],
    [/mage|sorcer/, 'mage'],
    [/rogue|ninja/, 'rogue'],
    [/warrior/, 'warrior'],
    [/shadow.?knight|death.?knight/, 'shadow_knight'],
    [/cyber.?assassin/, 'cyber_assassin'],
    [/dark.?mage|necromancer/, 'dark_mage'],
    [/demon.?soldier|infernal|fiend/, 'demon_soldier'],
    [/skeleton|undead/, 'skeleton'],
    [/orc|troll|ogre/, 'orc'],
    [/goblin/, 'goblin'],
    [/blacksmith/, 'blacksmith'],
    [/merchant/, 'merchant'],
    [/scholar|sage/, 'scholar'],
    [/scientist/, 'scientist'],
    [/monk|priest/, 'monk'],
    [/wizard/, 'wizard'],
    [/guard/, 'guard'],
    [/flytrap/, 'venus_flytrap'],
    [/lotus/, 'lotus'],
    [/orchid/, 'orchid'],
    [/sunflower/, 'sunflower'],
    [/kelp/, 'kelp'],
    [/fern|vine/, 'biolum_fern'],
    [/treant|ent/, 'treant'],
    [/dryad/, 'dryad'],
    [/spriggan/, 'spriggan'],
    [/mushroom|myconid/, 'mushroom_folk'],
    [/wolf.*warrior|werewolf/, 'wolf_warrior'],
    [/fox.*mage/, 'fox_mage'],
    [/cat.?folk|feline|tabaxi/, 'cat_folk'],
    [/lion.*paladin/, 'lion_paladin'],
    [/bear.*berserker/, 'bear_berserker'],
    [/stag.*druid/, 'stag_druid'],
    [/owl.*sage/, 'owl_sage'],
    [/raven.*assassin/, 'raven_assassin'],
    [/lizard.?folk/, 'lizardfolk'],
    [/frog.*monk/, 'frog_monk'],
    [/rabbit.*scout/, 'rabbit_scout'],
    [/wolf/, 'wolf'],
    [/fox/, 'fox'],
    [/lion/, 'lion'],
    [/tiger/, 'tiger'],
    [/bear/, 'bear'],
    [/stag|deer/, 'stag'],
    [/horse|stallion/, 'horse'],
    [/panther|cat/, 'panther'],
    [/rabbit|hare/, 'rabbit'],
    [/eagle|hawk/, 'eagle'],
    [/owl/, 'owl'],
    [/raven|crow/, 'raven'],
    [/shark/, 'shark'],
    [/whale/, 'whale'],
    [/dolphin/, 'dolphin'],
    [/snake|serpent/, 'snake'],
    [/turtle/, 'turtle'],
    [/lizard/, 'lizard'],
    [/frog/, 'frog'],
    [/magma.*golem/, 'magma_golem'],
    [/obsidian.*sentinel|obsidian.*golem/, 'obsidian_sentinel'],
    [/amethyst.*guard|amethyst.*golem/, 'amethyst_guardian'],
    [/quartz.*knight/, 'quartz_knight'],
    [/emerald.*titan|emerald.*golem/, 'emerald_titan'],
    [/geode.*colossus/, 'geode_colossus'],
    [/stone.*elemental|earth.*elemental/, 'stone_elemental'],
    [/crystal.*golem/, 'crystal_golem'],
    [/amethyst/, 'amethyst_geode'],
    [/emerald/, 'emerald_cluster'],
    [/ruby/, 'ruby_spire'],
    [/sapphire/, 'sapphire_cluster'],
    [/obsidian/, 'obsidian_monolith'],
    [/bismuth/, 'bismuth_cluster'],
    [/opal/, 'opal_geode'],
    [/magma/, 'magma_core'],
    [/gold/, 'gold_vein'],
    [/dragonborn|draconic/, 'dragonborn'],
    [/phoenix.*archon/, 'phoenix_archon'],
    [/angel|seraph|valkyrie/, 'angel'],
    [/demon.*lord|tiefling/, 'demon_lord'],
    [/kitsune.*spirit/, 'kitsune_spirit'],
    [/minotaur/, 'minotaur'],
    [/centaur/, 'centaur'],
    [/satyr|faun/, 'satyr'],
    [/mermaid|merfolk|siren/, 'mermaid'],
    [/sphinx/, 'sphinx'],
    [/gorgon|medusa/, 'gorgon'],
    [/griffin.*paladin/, 'griffin_paladin'],
    [/gargoyle/, 'gargoyle'],
    [/lich|reaper/, 'lich'],
    [/fae/, 'fae_queen'],
    [/wyvern/, 'wyvern'],
    [/dragon/, 'dragon'],
    [/phoenix/, 'phoenix'],
    [/griffin|gryphon/, 'griffin'],
    [/unicorn/, 'unicorn'],
    [/pegasus/, 'pegasus'],
    [/hydra/, 'hydra'],
    [/basilisk/, 'basilisk'],
    [/kraken/, 'kraken'],
    [/leviathan/, 'leviathan'],
    [/chimera/, 'chimera'],
    [/cerberus/, 'cerberus'],
    [/kitsune/, 'kitsune'],
    [/thunderbird/, 'thunderbird'],
    [/fairy|sprite/, 'fairy'],
  ];
  for (const [re, sub] of pairs) {
    if (re.test(n)) return sub;
  }
  const fallback: Record<LivingEntityType, LivingEntitySubtype> = {
    player_character: 'knight',
    enemy_character: 'shadow_knight',
    npc_character: 'villager',
    animated_plant: 'lotus',
    anthro_plant: 'dryad',
    animated_animal: 'wolf',
    anthro_animal: 'wolf_warrior',
    animated_mineral: 'quartz_cluster',
    anthro_mineral: 'crystal_golem',
    mythical_creature: 'dragon',
    anthro_mythical: 'dragonborn',
  };
  return fallback[type];
}

function addWeaponMesh(
  parent: THREE.Object3D,
  kind: DetectedLivingEntitySpec['weapon'],
  metalMat: THREE.Material,
  woodMat: THREE.Material,
  glowMat: THREE.Material,
  addShadow: (m: THREE.Mesh) => THREE.Mesh
): THREE.Object3D | undefined {
  if (!kind || kind === 'none') return undefined;
  const pivot = new THREE.Group();
  pivot.position.set(0, -0.32, 0.08);
  if (kind === 'sword' || kind === 'greatsword' || kind === 'blade') {
    const len = kind === 'greatsword' ? 1.28 : kind === 'blade' ? 0.96 : 0.88;
    const width = kind === 'greatsword' ? 0.11 : 0.065;
    const hilt = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 8), woodMat));
    hilt.rotation.x = Math.PI / 2;
    pivot.add(hilt);
    const guard = addShadow(new THREE.Mesh(new THREE.BoxGeometry(kind === 'blade' ? 0.14 : 0.24, 0.04, 0.06), metalMat));
    guard.position.set(0, 0, 0.12);
    pivot.add(guard);
    const blade = addShadow(new THREE.Mesh(new THREE.BoxGeometry(width, 0.018, len), kind === 'blade' ? glowMat : metalMat));
    blade.position.set(0, 0, 0.12 + len * 0.5);
    pivot.add(blade);
    const tip = addShadow(new THREE.Mesh(new THREE.ConeGeometry(width * 0.55, 0.16, 4), kind === 'blade' ? glowMat : metalMat));
    tip.rotation.x = Math.PI / 2;
    tip.rotation.z = Math.PI / 4;
    tip.position.set(0, 0, 0.12 + len + 0.08);
    pivot.add(tip);
  } else if (kind === 'staff') {
    const shaft = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 1.75, 10), woodMat));
    shaft.position.set(0, 0.3, 0.08);
    pivot.add(shaft);
    const cradle = addShadow(new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.022, 8, 16), metalMat));
    cradle.position.set(0, 1.2, 0.08);
    pivot.add(cradle);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 1), glowMat);
    orb.position.set(0, 1.2, 0.08);
    pivot.add(orb);
  } else if (kind === 'spear') {
    const shaft = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 1.95, 8), woodMat));
    shaft.position.set(0, 0.32, 0.08);
    pivot.add(shaft);
    const head = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.28, 6), metalMat));
    head.position.set(0, 1.4, 0.08);
    pivot.add(head);
  } else if (kind === 'axe') {
    const shaft = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.032, 1.15, 8), woodMat));
    shaft.position.set(0, 0.18, 0.14);
    shaft.rotation.x = 0.25;
    pivot.add(shaft);
    const head = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.05), metalMat));
    head.position.set(0, 0.65, 0.26);
    pivot.add(head);
  } else if (kind === 'bow') {
    const bow = addShadow(new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.025, 8, 22, Math.PI * 1.1), woodMat));
    bow.rotation.y = Math.PI / 2;
    bow.rotation.z = -Math.PI * 0.55;
    bow.position.set(0, 0.05, 0.12);
    pivot.add(bow);
  }
  parent.add(pivot);
  return pivot;
}

function addArticulatedWings(
  chest: THREE.Object3D,
  wingMat: THREE.Material,
  edgeMat: THREE.Material,
  span: number,
  feathered: boolean,
  addShadow: (m: THREE.Mesh) => THREE.Mesh
): { leftWing: THREE.Group; rightWing: THREE.Group; leftWingTip: THREE.Group; rightWingTip: THREE.Group } {
  // Ensure thin wing surfaces render richly from both front and back angles
  if (wingMat && 'side' in wingMat) {
    (wingMat as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  }
  if (edgeMat && 'side' in edgeMat) {
    (edgeMat as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  }

  const buildSide = (side: -1 | 1) => {
    const root = new THREE.Group();
    root.position.set(side * 0.14, 0.28, -0.16);

    // Muscular shoulder/scapula mount tucked cleanly into the upper back
    const mount = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), feathered ? wingMat : edgeMat));
    mount.scale.set(1.2, 0.9, 1.0);
    root.add(mount);

    const arm = addShadow(
      new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.056, span * 0.46, 8), feathered ? wingMat : edgeMat)
    );
    arm.rotation.z = -side * Math.PI * 0.39;
    arm.position.set(side * span * 0.21, span * 0.08, -0.02);
    root.add(arm);

    const elbow = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), edgeMat));
    elbow.position.set(side * span * 0.40, span * 0.15, -0.03);
    root.add(elbow);

    const tip = new THREE.Group();
    tip.position.set(side * span * 0.40, span * 0.15, -0.03);

    if (feathered) {
      // Overlapping curved covert mantle along the inner wing (eliminates wire-rake gaps)
      const mantleShape = new THREE.Shape();
      mantleShape.moveTo(0, 0.04);
      mantleShape.quadraticCurveTo(side * span * 0.22, span * 0.14, side * span * 0.42, span * 0.16);
      mantleShape.lineTo(side * span * 0.36, -span * 0.16);
      mantleShape.quadraticCurveTo(side * span * 0.18, -span * 0.20, 0, -span * 0.26);
      mantleShape.closePath();
      const mantle = addShadow(
        new THREE.Mesh(new THREE.ExtrudeGeometry(mantleShape, { depth: 0.024, bevelEnabled: false }), wingMat)
      );
      mantle.position.z = -0.02;
      root.add(mantle);

      // 8 broad overlapping primary flight feathers fanning cleanly outward
      for (let f = 0; f < 8; f++) {
        const u = f / 7;
        const len = span * (0.62 - u * 0.24);
        const w = 0.14 + (1 - u) * 0.06;
        const fShape = new THREE.Shape();
        fShape.moveTo(0, 0);
        fShape.quadraticCurveTo(side * len * 0.55, w * 0.55, side * len, 0);
        fShape.quadraticCurveTo(side * len * 0.55, -w * 0.65, 0, -w * 0.42);
        fShape.closePath();
        const feather = addShadow(
          new THREE.Mesh(
            new THREE.ExtrudeGeometry(fShape, { depth: 0.016, bevelEnabled: false }),
            f % 3 === 0 ? edgeMat : wingMat
          )
        );
        feather.position.set(side * -0.02, -u * span * 0.08, -0.015 - f * 0.008);
        feather.rotation.z = -side * (0.04 + u * 0.88);
        feather.rotation.y = side * -0.08;
        tip.add(feather);
      }

      // 5 lush overlapping secondary feathers tucked beneath the inner wing arm
      for (let f = 0; f < 5; f++) {
        const u = f / 4;
        const len = span * (0.38 - u * 0.08);
        const inner = addShadow(
          new THREE.Mesh(new THREE.BoxGeometry(len, 0.022, 0.18), f % 2 === 0 ? wingMat : edgeMat)
        );
        inner.position.set(side * (span * 0.11 + u * span * 0.21), -0.08 - u * 0.03, -0.028 - f * 0.006);
        inner.rotation.z = -side * (1.25 - u * 0.28);
        root.add(inner);
      }
    } else {
      // Inner patagium membrane linking shoulder to elbow to flank
      const innerShape = new THREE.Shape();
      innerShape.moveTo(0, 0.02);
      innerShape.lineTo(side * span * 0.40, span * 0.15);
      innerShape.quadraticCurveTo(side * span * 0.22, -span * 0.08, 0, -span * 0.26);
      innerShape.closePath();
      const innerMem = addShadow(
        new THREE.Mesh(new THREE.ExtrudeGeometry(innerShape, { depth: 0.018, bevelEnabled: false }), wingMat)
      );
      innerMem.position.z = -0.035;
      root.add(innerMem);

      // Sweeping scalloped outer dragon/demon wing membrane with 3 radiating finger spars
      const outerShape = new THREE.Shape();
      outerShape.moveTo(0, 0);
      outerShape.lineTo(side * span * 0.62, span * 0.18);
      outerShape.quadraticCurveTo(side * span * 0.44, -span * 0.02, side * span * 0.46, -span * 0.20);
      outerShape.quadraticCurveTo(side * span * 0.28, -span * 0.14, side * span * 0.22, -span * 0.34);
      outerShape.quadraticCurveTo(side * span * 0.08, -span * 0.22, -side * span * 0.02, -span * 0.36);
      outerShape.closePath();
      const mem = addShadow(
        new THREE.Mesh(new THREE.ExtrudeGeometry(outerShape, { depth: 0.018, bevelEnabled: false }), wingMat)
      );
      mem.position.z = -0.01;
      tip.add(mem);

      const fingerTargets: Array<[number, number]> = [
        [side * span * 0.62, span * 0.18],
        [side * span * 0.46, -span * 0.20],
        [side * span * 0.22, -span * 0.34],
      ];
      for (const [tx, ty] of fingerTargets) {
        const len = Math.hypot(tx, ty);
        const spar = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.042, len, 6), edgeMat));
        spar.position.set(tx * 0.5, ty * 0.5, 0.016);
        spar.rotation.z = Math.atan2(ty, tx) - Math.PI / 2;
        tip.add(spar);
      }
      // Wing thumb claw at elbow apex
      const claw = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.14, 5), edgeMat));
      claw.position.set(0, 0.09, 0.02);
      claw.rotation.x = 0.35;
      tip.add(claw);
    }

    root.add(tip);
    chest.add(root);
    return { root, tip };
  };

  const L = buildSide(-1);
  const R = buildSide(1);
  return { leftWing: L.root, rightWing: R.root, leftWingTip: L.tip, rightWingTip: R.tip };
}

function addSegmentedTail(
  parent: THREE.Object3D,
  mat: THREE.Material,
  segments: number,
  baseRadius: number,
  segLen: number,
  startPos: [number, number, number],
  pitchX: number,
  addShadow: (m: THREE.Mesh) => THREE.Mesh,
  tipMat?: THREE.Material
): THREE.Object3D[] {
  const out: THREE.Object3D[] = [];
  let host: THREE.Object3D = parent;
  for (let i = 0; i < segments; i++) {
    const t = i / Math.max(1, segments - 1);
    const r0 = baseRadius * (1 - t * 0.68);
    const r1 = baseRadius * (1 - Math.min(0.92, (i + 1) / segments * 0.72));
    const piv = new THREE.Group();
    if (i === 0) {
      piv.position.set(startPos[0], startPos[1], startPos[2]);
      piv.rotation.x = pitchX;
    } else {
      piv.position.set(0, 0, -segLen * 0.92);
    }
    const geo = new THREE.CylinderGeometry(r1, r0, segLen, 8);
    geo.rotateX(Math.PI / 2);
    const mesh = addShadow(new THREE.Mesh(geo, i === segments - 1 && tipMat ? tipMat : mat));
    mesh.position.z = -segLen * 0.5;
    piv.add(mesh);
    host.add(piv);
    out.push(piv);
    host = piv;
  }
  return out;
}

// ---------- Builder Entry Point ----------

export interface LivingBuilderInputSpec {
  name: string;
  type: LivingEntityType;
  secondaryColorHex?: string;
  material: {
    colorHex: string;
    metalness: number;
    roughness: number;
    emissiveHex?: string;
    emissiveIntensity?: number;
    clearcoat?: number;
    transmission?: number;
    opacity?: number;
  };
}

/**
 * Constructs a richly sculpted, articulated PBR THREE.Group for any of the 11 living entity types.
 * Returns null if `spec.type` is not a living entity type.
 */
export function buildLivingEntityGroup(
  spec: LivingBuilderInputSpec,
  seed: number,
  isSoftwareGl: boolean,
  monochrome: boolean,
  addShadow: (m: THREE.Mesh, cast?: boolean, receive?: boolean) => THREE.Mesh
): THREE.Group | null {
  if (!isLivingEntityType(spec.type)) return null;

  const rand = mulberry32(seed ^ hashString(spec.name));
  const subtype = inferSubtypeFromName(spec.type, spec.name);
  const g = new THREE.Group();
  g.name = spec.name;
  g.userData.isLivingEntity = true;

  const primHex = spec.material.colorHex || '#475569';
  const secHex = spec.secondaryColorHex || '#d97706';
  const emisHex = spec.material.emissiveHex && spec.material.emissiveHex !== '#000000'
    ? spec.material.emissiveHex
    : '#38bdf8';
  const emisInt = Math.max(0.25, spec.material.emissiveIntensity ?? 0.9);

  const primaryMat = makeMat(primHex, {
    metalness: spec.material.metalness,
    roughness: spec.material.roughness,
    clearcoat: spec.material.clearcoat,
    transmission: spec.material.transmission,
    opacity: spec.material.opacity,
    monochrome,
    isSoftwareGl,
  });
  const secondaryMat = makeMat(secHex, {
    metalness: Math.min(0.85, spec.material.metalness * 0.8 + 0.15),
    roughness: Math.max(0.22, spec.material.roughness * 0.8),
    clearcoat: 0.25,
    monochrome,
    isSoftwareGl,
  });
  const glowMat = makeMat(emisHex, {
    metalness: 0.12,
    roughness: 0.18,
    emissiveHex: emisHex,
    emissiveIntensity: Math.max(0.95, emisInt * 1.15),
    monochrome,
    isSoftwareGl,
  });
  const skinMat = makeMat(
    subtype === 'orc' || subtype === 'goblin'
      ? '#4d7c0f'
      : subtype === 'skeleton' || subtype === 'lich'
      ? '#d6d3d1'
      : subtype === 'dryad'
      ? '#86efac'
      : subtype === 'mermaid'
      ? '#2dd4bf'
      : subtype === 'demon_lord' || subtype === 'demon_soldier'
      ? '#991b1b'
      : jitterHex('#c89f81', rand, 10, 0.08),
    { metalness: 0.04, roughness: 0.68, monochrome, isSoftwareGl }
  );
  const darkTrim = makeMat('#1e293b', { metalness: 0.66, roughness: 0.34, monochrome, isSoftwareGl });
  const woodMat = makeMat('#5c3a21', { metalness: 0.04, roughness: 0.86, monochrome, isSoftwareGl });
  const boneMat = makeMat('#e5e0d5', { metalness: 0.06, roughness: 0.68, monochrome, isSoftwareGl });
  const eyeMat = makeMat(emisHex, {
    metalness: 0.05,
    roughness: 0.1,
    emissiveHex: emisHex,
    emissiveIntensity: 1.85,
    monochrome,
    isSoftwareGl,
  });

  const rig: LivingEntityRig = {
    type: spec.type,
    role:
      spec.type === 'player_character'
        ? 'player'
        : spec.type === 'enemy_character'
        ? 'enemy'
        : spec.type === 'npc_character'
        ? 'npc'
        : spec.type === 'animated_plant' || spec.type === 'anthro_plant'
        ? 'plant'
        : spec.type === 'animated_animal' || spec.type === 'anthro_animal'
        ? 'animal'
        : spec.type === 'animated_mineral' || spec.type === 'anthro_mineral'
        ? 'mineral'
        : 'mythical',
    form:
      spec.type === 'animated_plant' ||
      spec.type === 'animated_animal' ||
      spec.type === 'animated_mineral' ||
      spec.type === 'mythical_creature'
        ? 'natural'
        : 'anthropomorphic',
    subtype,
    motionMode: 'idle',
    phase: rand() * Math.PI * 2,
    speedMul: 0.88 + rand() * 0.28,
    basePos: new THREE.Vector3(),
    baseRotY: 0,
    tailSegments: [],
    petals: [],
    fronds: [],
    tentacles: [],
    orbitShards: [],
    extraHeads: [],
    eyes: [],
  };

  // --- A. NATURAL ANIMATED PLANT ---
  if (spec.type === 'animated_plant') {
    rig.motionMode = 'bloom';
    const soil = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 0.14, 12), woodMat));
    soil.position.y = 0.07;
    g.add(soil);

    const stemH = subtype === 'sunflower' ? 1.85 : subtype === 'kelp' ? 2.1 : 1.05;
    const stem = new THREE.Group();
    stem.position.y = 0.12;
    const stalk = addShadow(
      new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.095, stemH, 10), makeMat('#15803d', { roughness: 0.68, monochrome, isSoftwareGl }))
    );
    stalk.position.y = stemH * 0.5;
    stem.add(stalk);
    rig.spine = stem;

    // Grounded arching fronds / basal leaves
    const frondCount = subtype === 'biolum_fern' || subtype === 'kelp' ? 8 : 5;
    const leafMat = makeMat(subtype === 'biolum_fern' ? primHex : '#166534', {
      roughness: 0.52,
      clearcoat: 0.25,
      emissiveHex: subtype === 'biolum_fern' ? emisHex : undefined,
      emissiveIntensity: subtype === 'biolum_fern' ? 0.55 : 0,
      side: THREE.DoubleSide,
      monochrome,
      isSoftwareGl,
    });
    for (let i = 0; i < frondCount; i++) {
      const ang = (i / frondCount) * Math.PI * 2 + rand() * 0.25;
      const fp = new THREE.Group();
      fp.position.set(0, subtype === 'kelp' ? 0.35 + i * 0.22 : 0.12, 0);
      fp.rotation.y = ang;
      const leafLen = subtype === 'biolum_fern' ? 1.15 : 0.8;
      const blade = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.16, leafLen, 5), leafMat));
      blade.scale.set(1, 1, 0.16);
      blade.position.set(0, leafLen * 0.45, 0.1);
      blade.rotation.x = 0.45;
      fp.add(blade);
      const baseRx = subtype === 'kelp' ? 0.28 : 0.52 + rand() * 0.2;
      fp.rotation.x = baseRx;
      stem.add(fp);
      rig.fronds.push({ obj: fp, baseRotX: baseRx, baseRotZ: 0, idx: i });
    }

    // Blossom / flytrap head
    const head = new THREE.Group();
    head.position.y = stemH;
    rig.head = head;
    if (subtype === 'venus_flytrap') {
      const jawUpper = new THREE.Group();
      const cupU = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), primaryMat));
      cupU.scale.set(1.2, 0.72, 1.0);
      jawUpper.add(cupU);
      for (let t = 0; t < 7; t++) {
        const ang = -0.9 + (t / 6) * 1.8;
        const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.14, 5), boneMat);
        tooth.position.set(Math.sin(ang) * 0.34, 0.04, Math.cos(ang) * 0.28);
        tooth.rotation.x = Math.PI;
        jawUpper.add(tooth);
      }
      jawUpper.rotation.x = -0.55;
      head.add(jawUpper);
      rig.jaw = jawUpper;

      const cupL = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52), secondaryMat));
      cupL.scale.set(1.2, 0.65, 1.0);
      head.add(cupL);
    } else {
      const core = new THREE.Mesh(new THREE.SphereGeometry(subtype === 'sunflower' ? 0.30 : 0.22, 12, 10), subtype === 'sunflower' ? secondaryMat : glowMat);
      core.scale.set(1, 0.62, 1);
      head.add(core);
      rig.coreMesh = core;
      rig.coreBaseScale = 1;
      // Calyx / sepal collar beneath petals
      const calyx = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.26, 8), makeMat('#166534', { roughness: 0.62, monochrome, isSoftwareGl })));
      calyx.rotation.x = Math.PI;
      calyx.position.y = -0.11;
      head.add(calyx);
      // Inner cupped ring + outer unfurled ring for lush botanical depth
      const outerCount = subtype === 'lotus' ? 10 : subtype === 'sunflower' ? 14 : 8;
      for (let p = 0; p < outerCount; p++) {
        const ang = (p / outerCount) * Math.PI * 2;
        const pp = new THREE.Group();
        pp.rotation.y = ang;
        const pLen = subtype === 'lotus' ? 0.72 : subtype === 'sunflower' ? 0.56 : 0.62;
        const petal = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), primaryMat));
        petal.scale.set(0.85, pLen * 1.4, 0.22);
        petal.position.set(0, pLen * 0.38, 0.16);
        pp.add(petal);
        const baseRx = 1.05 + (p % 2) * 0.14;
        pp.rotation.x = baseRx;
        head.add(pp);
        rig.petals.push({ obj: pp, baseRotX: baseRx, baseRotZ: 0, idx: p });
      }
      const innerCount = Math.max(5, Math.floor(outerCount * 0.6));
      for (let p = 0; p < innerCount; p++) {
        const ang = (p / innerCount) * Math.PI * 2 + Math.PI / innerCount;
        const pp = new THREE.Group();
        pp.rotation.y = ang;
        const petal = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), subtype === 'lotus' ? glowMat : primaryMat));
        petal.scale.set(0.78, 0.92, 0.20);
        petal.position.set(0, 0.24, 0.12);
        pp.add(petal);
        const baseRx = 0.52;
        pp.rotation.x = baseRx;
        head.add(pp);
        rig.petals.push({ obj: pp, baseRotX: baseRx, baseRotZ: 0, idx: outerCount + p });
      }
    }
    stem.add(head);
    g.add(stem);
    groundGroupToZero(g, false);
    g.userData.livingRig = rig;
    return g;
  }

  // --- B. NATURAL ANIMATED MINERAL ---
  if (spec.type === 'animated_mineral') {
    rig.motionMode = 'hover';
    // Craggy layered geode matrix base with glowing fissure ring
    const baseRock = addShadow(new THREE.Mesh(new THREE.DodecahedronGeometry(0.72, 1), darkTrim));
    baseRock.scale.set(1.32, 0.52, 1.22);
    baseRock.position.y = 0.28;
    g.add(baseRock);
    const fissureRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.045, 6, 16), glowMat);
    fissureRing.rotation.x = Math.PI / 2;
    fissureRing.position.y = 0.48;
    g.add(fissureRing);

    const core = new THREE.Mesh(
      subtype === 'obsidian_monolith' ? new THREE.BoxGeometry(0.62, 2.2, 0.42) : new THREE.OctahedronGeometry(0.54, 0),
      subtype === 'magma_core' ? glowMat : primaryMat
    );
    core.scale.set(1, subtype === 'obsidian_monolith' ? 1 : 1.65, 1);
    core.position.y = subtype === 'obsidian_monolith' ? 1.55 : 1.32;
    addShadow(core);
    g.add(core);
    rig.coreMesh = core;
    rig.coreBaseScale = 1;
    rig.coreBaseEmissive = emisInt;

    const shardCount = subtype === 'bismuth_cluster' ? 10 : 8;
    for (let i = 0; i < shardCount; i++) {
      const ang = (i / shardCount) * Math.PI * 2 + rand() * 0.35;
      const h = 0.72 + rand() * 0.95;
      const rBase = 0.14 + rand() * 0.07;
      const matChoice = i % 3 === 0 ? glowMat : primaryMat;
      const sGrp = new THREE.Group();
      if (subtype === 'bismuth_cluster') {
        sGrp.add(addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.24 + rand() * 0.14, h * 0.65, 0.24 + rand() * 0.14), matChoice)));
      } else {
        // Authentic hexagonal quartz prism + sharp pyramidal termination cap
        const body = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(rBase * 0.88, rBase, h * 0.76, 6), matChoice));
        const tip = addShadow(new THREE.Mesh(new THREE.ConeGeometry(rBase * 0.88, h * 0.34, 6), matChoice));
        tip.position.y = h * 0.55;
        sGrp.add(body);
        sGrp.add(tip);
      }
      sGrp.position.set(Math.cos(ang) * (0.40 + rand() * 0.18), 0.36 + h * 0.30, Math.sin(ang) * (0.40 + rand() * 0.18));
      sGrp.rotation.z = -Math.cos(ang) * (0.30 + rand() * 0.28);
      sGrp.rotation.x = Math.sin(ang) * (0.30 + rand() * 0.28);
      g.add(sGrp);
    }

    // Orbiting harmonic resonance shards
    for (let s = 0; s < 5; s++) {
      const oShard = new THREE.Mesh(new THREE.OctahedronGeometry(0.14 + rand() * 0.08, 0), s % 2 === 0 ? glowMat : primaryMat);
      const radius = 0.92 + rand() * 0.45;
      const height = 1.0 + rand() * 1.1;
      const angle = (s / 5) * Math.PI * 2;
      oShard.position.set(Math.cos(angle) * radius, height, Math.sin(angle) * radius);
      g.add(oShard);
      rig.orbitShards.push({ obj: oShard, radius, height, angle, speed: 0.75 + rand() * 0.65 });
    }
    groundGroupToZero(g, false);
    g.userData.livingRig = rig;
    return g;
  }

  // --- C. NATURAL ANIMALS & MYTHICAL CREATURES (ADAPTIVE MORPHOLOGY) ---
  if (spec.type === 'animated_animal' || spec.type === 'mythical_creature') {
    const isKraken = subtype === 'kraken';
    const isSnake = subtype === 'snake' || subtype === 'basilisk' || subtype === 'leviathan';
    const isMarine = subtype === 'shark' || subtype === 'whale' || subtype === 'dolphin';
    const isBird = subtype === 'eagle' || subtype === 'owl' || subtype === 'raven' || subtype === 'phoenix' || subtype === 'thunderbird';
    const isFairy = subtype === 'fairy';
    const isWingedQuad = ['dragon', 'wyvern', 'griffin', 'pegasus'].includes(subtype);
    const isMultiHead = subtype === 'hydra' || subtype === 'cerberus';

    if (isBird || isWingedQuad || isFairy) rig.motionMode = 'fly';
    else if (isMarine || isKraken || subtype === 'leviathan') rig.motionMode = 'swim';
    else rig.motionMode = 'prowl';

    if (isKraken) {
      const mantle = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.68, 16, 12), primaryMat));
      mantle.scale.set(1.0, 1.45, 0.92);
      mantle.position.set(0, 1.35, 0);
      g.add(mantle);
      rig.chest = mantle;
      for (const s of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), eyeMat);
        eye.position.set(s * 0.42, 0.92, 0.48);
        g.add(eye);
        rig.eyes.push(eye);
      }
      for (let t = 0; t < 8; t++) {
        const ang = (t / 8) * Math.PI * 2;
        const tp = new THREE.Group();
        tp.position.set(Math.cos(ang) * 0.42, 0.72, Math.sin(ang) * 0.42);
        tp.rotation.y = ang;
        const seg1 = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.15, 7), secondaryMat));
        seg1.rotation.x = Math.PI * 0.78;
        seg1.position.set(0, -0.35, 0.38);
        tp.add(seg1);
        g.add(tp);
        rig.tentacles.push({ obj: tp, baseRotX: 0.15, baseRotZ: 0, idx: t });
      }
      groundGroupToZero(g, false);
      g.userData.livingRig = rig;
      return g;
    }

    if (isSnake) {
      const root = new THREE.Group();
      root.position.y = 0.22;
      rig.hips = root;
      const coils = 8;
      let host: THREE.Object3D = root;
      for (let i = 0; i < coils; i++) {
        const piv = new THREE.Group();
        if (i > 0) piv.position.set(0, i < 3 ? 0.24 : 0.04, -0.38);
        const r = 0.24 * (1 - i * 0.06);
        const seg = addShadow(new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), i % 2 === 0 ? primaryMat : secondaryMat));
        seg.scale.set(1, 0.9, 1.65);
        piv.add(seg);
        host.add(piv);
        rig.tailSegments.push(piv);
        host = piv;
      }
      const head = new THREE.Group();
      head.position.set(0, 0.72, 0.35);
      const skull = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.48), primaryMat));
      head.add(skull);
      for (const s of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeMat);
        eye.position.set(s * 0.13, 0.06, 0.14);
        head.add(eye);
        rig.eyes.push(eye);
      }
      const neck = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.78, 8), primaryMat));
      neck.position.set(0, 0.35, 0.18);
      neck.rotation.x = 0.28;
      root.add(neck);
      root.add(head);
      rig.head = head;
      g.add(root);
      groundGroupToZero(g, false);
      g.userData.livingRig = rig;
      return g;
    }

    if (isMarine) {
      const body = new THREE.Group();
      body.position.y = 0.95;
      rig.chest = body;
      const torsoLen = subtype === 'whale' ? 2.8 : 2.1;
      const hull = addShadow(new THREE.Mesh(new THREE.CapsuleGeometry(subtype === 'whale' ? 0.56 : 0.36, torsoLen * 0.58, 8, 16), primaryMat));
      hull.rotation.x = Math.PI / 2;
      body.add(hull);
      const dorsal = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.62, 5), secondaryMat));
      dorsal.scale.set(0.32, 1, 1.3);
      dorsal.position.set(0, subtype === 'whale' ? 0.62 : 0.44, -0.05);
      dorsal.rotation.x = -0.35;
      body.add(dorsal);
      for (const s of [-1, 1]) {
        const fin = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.32), secondaryMat));
        fin.position.set(s * 0.52, -0.14, 0.28);
        fin.rotation.y = -s * 0.42;
        fin.rotation.z = -s * 0.18;
        body.add(fin);
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), eyeMat);
        eye.position.set(s * 0.28, 0.08, 0.85);
        body.add(eye);
        rig.eyes.push(eye);
      }
      rig.tailSegments = addSegmentedTail(body, primaryMat, 4, subtype === 'whale' ? 0.34 : 0.22, 0.46, [0, 0, -0.92], 0, (m) => addShadow(m), secondaryMat);
      const fluke = addShadow(new THREE.Mesh(new THREE.BoxGeometry(subtype === 'whale' ? 1.3 : 0.82, 0.06, 0.38), secondaryMat));
      fluke.position.set(0, 0, -0.38);
      if (rig.tailSegments.length > 0) rig.tailSegments[rig.tailSegments.length - 1].add(fluke);
      g.add(body);
      g.userData.livingRig = rig;
      return g;
    }

    if (isBird) {
      const body = new THREE.Group();
      body.position.y = 0.85;
      rig.chest = body;
      const torso = addShadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.62, 8, 12), primaryMat));
      torso.rotation.x = Math.PI * 0.36;
      body.add(torso);
      const head = new THREE.Group();
      head.position.set(0, 0.38, 0.42);
      const skull = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), subtype === 'eagle' ? secondaryMat : primaryMat));
      head.add(skull);
      const beak = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.24, 6), makeMat('#f59e0b', { roughness: 0.45, monochrome, isSoftwareGl })));
      beak.rotation.x = Math.PI * 0.52;
      beak.position.set(0, -0.02, 0.24);
      head.add(beak);
      for (const s of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), eyeMat);
        eye.position.set(s * 0.11, 0.04, 0.14);
        head.add(eye);
        rig.eyes.push(eye);
      }
      body.add(head);
      rig.head = head;
      const wings = addArticulatedWings(body, subtype === 'phoenix' ? glowMat : primaryMat, secondaryMat, subtype === 'phoenix' || subtype === 'thunderbird' ? 1.85 : 1.45, true, (m) => addShadow(m));
      rig.leftWing = wings.leftWing;
      rig.rightWing = wings.rightWing;
      rig.leftWingTip = wings.leftWingTip;
      rig.rightWingTip = wings.rightWingTip;
      rig.tailSegments = addSegmentedTail(body, subtype === 'phoenix' ? glowMat : secondaryMat, 3, 0.16, 0.34, [0, -0.14, -0.42], -0.25, (m) => addShadow(m));
      g.add(body);
      g.userData.livingRig = rig;
      return g;
    }

    if (isFairy) {
      const core = new THREE.Group();
      rig.chest = core;
      const torso = addShadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.42, 8, 10), primaryMat));
      core.add(torso);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), skinMat);
      head.position.y = 0.44;
      core.add(head);
      rig.head = head;
      const wMat = makeMat(emisHex, { emissiveHex: emisHex, emissiveIntensity: 1.5, opacity: 0.68, side: THREE.DoubleSide, monochrome, isSoftwareGl });
      const wings = addArticulatedWings(core, wMat, glowMat, 1.15, false, (m) => addShadow(m));
      rig.leftWing = wings.leftWing;
      rig.rightWing = wings.rightWing;
      rig.leftWingTip = wings.leftWingTip;
      rig.rightWingTip = wings.rightWingTip;
      g.add(core);
      g.userData.livingRig = rig;
      return g;
    }

    // Quadruped animal / Dragon / Wyvern / Unicorn / Pegasus / Griffin / Hydra / Cerberus / Kitsune
    const isDragon = subtype === 'dragon' || subtype === 'wyvern';
    const torsoL = isDragon ? 1.45 : subtype === 'horse' || subtype === 'unicorn' || subtype === 'pegasus' ? 1.25 : 0.98;
    const bodyH = isDragon ? 1.25 : subtype === 'bear' ? 0.92 : subtype === 'turtle' ? 0.48 : subtype === 'rabbit' || subtype === 'frog' ? 0.42 : 0.88;
    const hips = new THREE.Group();
    hips.position.y = bodyH;
    rig.hips = hips;
    const chest = new THREE.Group();
    hips.add(chest);
    rig.chest = chest;

    const torso = addShadow(
      new THREE.Mesh(
        subtype === 'turtle'
          ? new THREE.SphereGeometry(0.68, 14, 10)
          : new THREE.CapsuleGeometry(isDragon ? 0.38 : subtype === 'bear' ? 0.42 : 0.30, torsoL, 8, 14),
        primaryMat
      )
    );
    if (subtype === 'turtle') torso.scale.set(1.05, 0.56, 1.32);
    else torso.rotation.x = Math.PI / 2;
    chest.add(torso);

    // Muscular chest/shoulder mass and dragon dorsal spine ridge
    if (subtype !== 'turtle') {
      const ribcage = addShadow(
        new THREE.Mesh(new THREE.SphereGeometry(isDragon ? 0.44 : subtype === 'bear' ? 0.48 : 0.34, 12, 10), primaryMat)
      );
      ribcage.scale.set(1.02, 1.08, 1.25);
      ribcage.position.set(0, 0.04, torsoL * 0.30);
      chest.add(ribcage);
    }
    if (isDragon) {
      for (let r = 0; r < 6; r++) {
        const crest = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.24 - r * 0.018, 4), boneMat));
        crest.position.set(0, 0.40, torsoL * 0.42 - r * 0.28);
        crest.rotation.x = -0.35;
        chest.add(crest);
      }
    }

    // Lion mane
    if (subtype === 'lion' || subtype === 'chimera' || subtype === 'griffin') {
      const mane = addShadow(new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 1), secondaryMat));
      mane.position.set(0, 0.14, 0.56);
      mane.scale.set(1.05, 1.15, 0.88);
      chest.add(mane);
    }

    // Neck + articulated head (plus extra heads for Hydra / Cerberus)
    const buildHead = (offsetX: number, neckLen: number): THREE.Group => {
      const hp = new THREE.Group();
      hp.position.set(offsetX, 0.22 + neckLen * 0.55, torsoL * 0.5 + 0.28);
      const neck = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, neckLen, 8), primaryMat));
      neck.position.set(0, -neckLen * 0.42, -0.18);
      neck.rotation.x = 0.52;
      hp.add(neck);
      const skull = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.26, 0.46), primaryMat));
      hp.add(skull);
      const snout = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.32), subtype === 'unicorn' || subtype === 'horse' ? primaryMat : secondaryMat));
      snout.position.set(0, -0.04, 0.30);
      hp.add(snout);
      const jaw = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.28), darkTrim));
      jaw.position.set(0, -0.13, 0.24);
      hp.add(jaw);
      if (offsetX === 0) rig.jaw = jaw;
      for (const s of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeMat);
        eye.position.set(s * 0.14, 0.06, 0.18);
        hp.add(eye);
        rig.eyes.push(eye);
        if (subtype === 'wolf' || subtype === 'fox' || subtype === 'kitsune' || subtype === 'panther' || subtype === 'rabbit') {
          const ear = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.075, subtype === 'rabbit' ? 0.42 : 0.22, 6), primaryMat));
          ear.position.set(s * 0.12, subtype === 'rabbit' ? 0.28 : 0.2, -0.04);
          ear.rotation.z = -s * 0.15;
          hp.add(ear);
        }
      }
      if (subtype === 'stag') {
        for (const s of [-1, 1]) {
          const antler = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.042, 0.85, 6), boneMat));
          antler.position.set(s * 0.26, 0.45, -0.02);
          antler.rotation.z = -s * 0.48;
          hp.add(antler);
          const tine = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.025, 0.36, 5), boneMat));
          tine.position.set(s * 0.42, 0.56, 0.08);
          tine.rotation.x = 0.55;
          hp.add(tine);
        }
      } else if (subtype === 'unicorn') {
        const horn = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.62, 8), glowMat));
        horn.position.set(0, 0.26, 0.28);
        horn.rotation.x = 0.72;
        hp.add(horn);
      } else if (isDragon || subtype === 'chimera') {
        for (const s of [-1, 1]) {
          const horn = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.42, 6), boneMat));
          horn.position.set(s * 0.15, 0.22, -0.14);
          horn.rotation.x = -0.68;
          horn.rotation.z = -s * 0.24;
          hp.add(horn);
        }
      }
      chest.add(hp);
      return hp;
    };

    const neckLen = isDragon || subtype === 'hydra' ? 0.92 : subtype === 'horse' || subtype === 'unicorn' || subtype === 'pegasus' || subtype === 'stag' ? 0.72 : 0.42;
    rig.head = buildHead(0, neckLen);
    if (isMultiHead) {
      rig.extraHeads.push(buildHead(-0.48, neckLen * 0.92));
      rig.extraHeads.push(buildHead(0.48, neckLen * 0.92));
    }

    // Articulated 4 legs (2 for wyvern) with shoulder/haunch thighs, knee/hock spheres & sculpted paws
    const legH = bodyH * 0.96;
    const makeLeg = (sx: number, sz: number): THREE.Group => {
      const lp = new THREE.Group();
      lp.position.set(sx, -0.08, sz);
      const haunch = addShadow(
        new THREE.Mesh(new THREE.SphereGeometry(isDragon ? 0.18 : 0.145, 10, 8), primaryMat)
      );
      haunch.scale.set(0.95, 1.25, 1.18);
      lp.add(haunch);
      const upper = addShadow(
        new THREE.Mesh(new THREE.CylinderGeometry(isDragon ? 0.135 : 0.115, 0.088, legH * 0.56, 10), primaryMat)
      );
      upper.position.y = -legH * 0.28;
      upper.rotation.x = sz < 0 ? 0.14 : -0.08;
      lp.add(upper);
      const knee = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.088, 8, 8), secondaryMat));
      knee.position.set(0, -legH * 0.52, sz < 0 ? -0.04 : 0.02);
      lp.add(knee);
      const lower = addShadow(
        new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.068, legH * 0.52, 10), secondaryMat)
      );
      lower.position.y = -legH * 0.76;
      lp.add(lower);
      const paw = addShadow(
        new THREE.Mesh(new THREE.BoxGeometry(isDragon ? 0.22 : 0.18, 0.09, isDragon ? 0.30 : 0.25), darkTrim)
      );
      paw.position.set(0, -legH, 0.06);
      lp.add(paw);
      hips.add(lp);
      return lp;
    };
    const fz = torsoL * 0.36;
    const rz = -torsoL * 0.38;
    const lx = isDragon ? 0.34 : 0.24;
    if (subtype !== 'wyvern') {
      rig.leftArm = makeLeg(-lx, fz);
      rig.rightArm = makeLeg(lx, fz);
    }
    rig.leftLeg = makeLeg(-lx, rz);
    rig.rightLeg = makeLeg(lx, rz);

    // Wings for Dragon, Wyvern, Griffin, Pegasus
    if (isWingedQuad) {
      const feathered = subtype === 'griffin' || subtype === 'pegasus';
      const wings = addArticulatedWings(chest, feathered ? secondaryMat : primaryMat, isDragon ? secondaryMat : boneMat, isDragon ? 2.25 : 1.75, feathered, (m) => addShadow(m));
      rig.leftWing = wings.leftWing;
      rig.rightWing = wings.rightWing;
      rig.leftWingTip = wings.leftWingTip;
      rig.rightWingTip = wings.rightWingTip;
    }

    // Tail(s) — nine-tailed fan for Kitsune!
    if (subtype === 'kitsune') {
      for (let k = -2; k <= 2; k++) {
        const fan = addSegmentedTail(hips, k % 2 === 0 ? primaryMat : glowMat, 3, 0.14, 0.34, [k * 0.14, 0.08, -torsoL * 0.5], 0.35, (m) => addShadow(m));
        if (fan.length > 0) fan[0].rotation.y = k * 0.32;
        rig.tailSegments.push(...fan);
      }
    } else if (subtype !== 'frog') {
      rig.tailSegments = addSegmentedTail(
        hips,
        primaryMat,
        isDragon ? 5 : 4,
        isDragon ? 0.22 : 0.12,
        isDragon ? 0.42 : 0.26,
        [0, 0.05, -torsoL * 0.5],
        isDragon ? -0.15 : 0.22,
        (m) => addShadow(m),
        isDragon ? glowMat : secondaryMat
      );
    }

    g.add(hips);
    groundGroupToZero(g, isWingedQuad);
    g.userData.livingRig = rig;
    return g;
  }

  // --- D. HUMANOID / ANTHROPOMORPHIC RIG (Players, Enemies, NPCs, Anthro Plants/Animals/Minerals/Mythicals) ---
  const isGolem = spec.type === 'anthro_mineral';
  const isTreant = subtype === 'treant';
  const isCentaur = subtype === 'centaur';
  const isMermaid = subtype === 'mermaid';
  const isMushroom = subtype === 'mushroom_folk';
  const isAnthroAnimal = spec.type === 'anthro_animal';
  const isAnthroMyth = spec.type === 'anthro_mythical';
  const isPlayer = spec.type === 'player_character';
  const isEnemy = spec.type === 'enemy_character';
  const isNpc = spec.type === 'npc_character';

  const bodyScale = isGolem ? 1.24 : isTreant ? 1.18 : isMushroom ? 0.78 : 1.0;
  // Nest shoulders tightly into upper torso so arms never float detached
  const shoulderW = isGolem ? 0.40 : isTreant ? 0.34 : isNpc ? 0.22 : 0.25;
  const torsoH = isGolem ? 0.86 : 0.68;
  const legLen = isCentaur ? 0.96 : isMermaid ? 1.15 : isGolem ? 0.96 : 0.88;

  const hips = new THREE.Group();
  hips.position.y = legLen * bodyScale;
  rig.hips = hips;

  const spine = new THREE.Group();
  hips.add(spine);
  rig.spine = spine;

  const chest = new THREE.Group();
  chest.position.y = 0.24 * bodyScale;
  spine.add(chest);
  rig.chest = chest;

  // Pelvis / waist + sculpted belt collar linking hips cleanly to torso
  const pelvis = addShadow(
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.24 * bodyScale, 0.21 * bodyScale, 0.30 * bodyScale, 12),
      isGolem ? primaryMat : isTreant ? woodMat : isNpc ? primaryMat : darkTrim
    )
  );
  pelvis.position.y = 0.06 * bodyScale;
  spine.add(pelvis);

  // Chest / torso
  const torsoGeo = isGolem
    ? new THREE.DodecahedronGeometry(0.48 * bodyScale, 0)
    : isTreant
    ? new THREE.CylinderGeometry(0.38 * bodyScale, 0.26 * bodyScale, torsoH * bodyScale, 10)
    : new THREE.CylinderGeometry(0.30 * bodyScale, 0.21 * bodyScale, torsoH * bodyScale, 14);
  const torso = addShadow(new THREE.Mesh(torsoGeo, isNpc ? primaryMat : isTreant ? woodMat : primaryMat));
  torso.position.y = 0.22 * bodyScale;
  if (isGolem) torso.scale.set(1.24, 1.06, 0.86);
  chest.add(torso);

  // Sculpted shoulder yoke / clavicle bridge + solid neck joining head seamlessly
  const yoke = addShadow(
    new THREE.Mesh(
      new THREE.CapsuleGeometry(isGolem ? 0.22 * bodyScale : 0.14 * bodyScale, shoulderW * 1.65 * bodyScale, 6, 12),
      isGolem ? secondaryMat : isTreant ? woodMat : primaryMat
    )
  );
  yoke.rotation.z = Math.PI / 2;
  yoke.position.set(0, 0.42 * bodyScale, 0);
  chest.add(yoke);

  const neckCol = addShadow(
    new THREE.Mesh(
      new THREE.CylinderGeometry((isGolem ? 0.15 : 0.09) * bodyScale, (isGolem ? 0.20 : 0.12) * bodyScale, 0.24 * bodyScale, 10),
      isGolem ? secondaryMat : isTreant ? woodMat : isAnthroAnimal || isAnthroMyth ? primaryMat : skinMat
    )
  );
  neckCol.position.set(0, (torsoH * 0.5 + 0.16) * bodyScale, 0);
  chest.add(neckCol);

  // Armor breastplate / mineral glowing core & dorsal spikes / treant moss mantle
  if (isGolem) {
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.20 * bodyScale, 0), glowMat);
    core.position.set(0, 0.24 * bodyScale, 0.36 * bodyScale);
    chest.add(core);
    rig.coreMesh = core;
    rig.coreBaseScale = 1;
    rig.coreBaseEmissive = emisInt;
    // Radiating crystal dorsal spikes anchored into back shoulders
    for (const s of [-1, 1]) {
      const spike = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.11 * bodyScale, 0.58 * bodyScale, 6), glowMat));
      spike.position.set(s * 0.32 * bodyScale, 0.62 * bodyScale, -0.14 * bodyScale);
      spike.rotation.z = -s * 0.42;
      spike.rotation.x = -0.22;
      chest.add(spike);
    }
    const belt = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.56 * bodyScale, 0.16 * bodyScale, 0.44 * bodyScale), secondaryMat));
    belt.position.set(0, -0.12 * bodyScale, 0);
    chest.add(belt);
  } else if (isTreant) {
    // Organic moss shoulder mounds resting directly over trunk shoulders
    for (const s of [-1, 1]) {
      const moss = addShadow(new THREE.Mesh(new THREE.DodecahedronGeometry(0.24 * bodyScale, 1), secondaryMat));
      moss.scale.set(1.2, 0.72, 1.0);
      moss.position.set(s * 0.30 * bodyScale, 0.46 * bodyScale, 0);
      chest.add(moss);
    }
  } else if (isPlayer || isEnemy || isAnthroMyth || subtype === 'lion_paladin' || subtype === 'wolf_warrior') {
    const plate = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.46 * bodyScale, 0.44 * bodyScale, 0.28 * bodyScale), secondaryMat));
    plate.position.set(0, 0.24 * bodyScale, 0.08 * bodyScale);
    chest.add(plate);
    const belt = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.24 * bodyScale, 0.24 * bodyScale, 0.09 * bodyScale, 12), secondaryMat));
    belt.position.set(0, -0.06 * bodyScale, 0);
    chest.add(belt);
  }

  // Cape / cloak for heroes, enemies, wizards, angels, demons
  if (isPlayer || isEnemy || subtype === 'wizard' || subtype === 'lich' || subtype === 'fae_queen' || subtype === 'lion_paladin') {
    const cape = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.58 * bodyScale, 1.18 * bodyScale, 0.04), makeMat(isEnemy ? '#450a0a' : secHex, { roughness: 0.86, side: THREE.DoubleSide, monochrome, isSoftwareGl })));
    cape.position.set(0, -0.10 * bodyScale, -0.22 * bodyScale);
    cape.rotation.x = 0.14;
    chest.add(cape);
    rig.cape = cape;
  }

  // Head + Subtype Silhouette Features (tucked seamlessly onto neck column)
  const head = new THREE.Group();
  head.position.set(0, (torsoH * 0.5 + 0.28) * bodyScale, 0);
  rig.head = head;

  const headMat =
    isGolem || isTreant
      ? isTreant
        ? woodMat
        : primaryMat
      : isAnthroAnimal || isAnthroMyth
      ? primaryMat
      : isPlayer || isEnemy
      ? secondaryMat
      : skinMat;

  const skull = addShadow(
    new THREE.Mesh(
      isGolem
        ? new THREE.OctahedronGeometry(0.24 * bodyScale, 0)
        : new THREE.SphereGeometry(0.21 * bodyScale, 14, 12),
      headMat
    )
  );
  if (isGolem) skull.scale.set(0.95, 1.25, 0.92);
  head.add(skull);

  // Glowing visor / eyes
  if (isPlayer && (subtype === 'cyber_runner' || subtype === 'astronaut' || subtype === 'knight')) {
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.28 * bodyScale, 0.075 * bodyScale, 0.14 * bodyScale), eyeMat);
    visor.position.set(0, 0.02 * bodyScale, 0.16 * bodyScale);
    head.add(visor);
    rig.eyes.push(visor);
  } else {
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036 * bodyScale, 8, 8), eyeMat);
      eye.position.set(s * 0.08 * bodyScale, 0.03 * bodyScale, 0.175 * bodyScale);
      head.add(eye);
      rig.eyes.push(eye);
    }
  }

  // Anthro animal snout/ears
  if (isAnthroAnimal || subtype === 'dragonborn' || subtype === 'minotaur') {
    const snout = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.18 * bodyScale, 0.12 * bodyScale, 0.24 * bodyScale), primaryMat));
    snout.position.set(0, -0.04 * bodyScale, 0.2 * bodyScale);
    head.add(snout);
    if (!['lizardfolk', 'frog_monk', 'dragonborn'].includes(subtype)) {
      for (const s of [-1, 1]) {
        const ear = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.065 * bodyScale, subtype === 'rabbit_scout' ? 0.36 * bodyScale : 0.2 * bodyScale, 6), primaryMat));
        ear.position.set(s * 0.14 * bodyScale, (subtype === 'rabbit_scout' ? 0.32 : 0.22) * bodyScale, 0);
        ear.rotation.z = -s * 0.16;
        head.add(ear);
      }
    }
  }

  // Mushroom cap / wizard hat / treant crown / samurai crest / horns / halo
  if (isMushroom) {
    const cap = addShadow(new THREE.Mesh(new THREE.SphereGeometry(0.46 * bodyScale, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), primaryMat));
    cap.position.y = 0.06 * bodyScale;
    head.add(cap);
  } else if (subtype === 'wizard' || subtype === 'mage' || subtype === 'dark_mage' || subtype === 'fox_mage') {
    const brim = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.32 * bodyScale, 0.32 * bodyScale, 0.03, 14), primaryMat));
    brim.position.y = 0.16 * bodyScale;
    head.add(brim);
    const cone = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.2 * bodyScale, 0.44 * bodyScale, 10), primaryMat));
    cone.position.set(0, 0.38 * bodyScale, -0.03);
    cone.rotation.x = -0.14;
    head.add(cone);
  } else if (subtype === 'treant' || subtype === 'dryad' || subtype === 'spriggan') {
    // Lush layered foliage canopy sitting directly on the head/brow with zero floating gaps
    const crownBase = addShadow(new THREE.Mesh(new THREE.DodecahedronGeometry(0.32 * bodyScale, 1), secondaryMat));
    crownBase.scale.set(1.25, 0.78, 1.12);
    crownBase.position.set(0, 0.22 * bodyScale, -0.02);
    head.add(crownBase);
    for (let f = 0; f < 5; f++) {
      const ang = (f / 5) * Math.PI * 2;
      const puff = addShadow(new THREE.Mesh(new THREE.DodecahedronGeometry(0.20 * bodyScale, 1), f % 2 === 0 ? primaryMat : secondaryMat));
      puff.position.set(Math.cos(ang) * 0.22 * bodyScale, 0.28 * bodyScale, Math.sin(ang) * 0.18 * bodyScale);
      head.add(puff);
    }
    const antlerTwigL = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.05 * bodyScale, 0.42 * bodyScale, 6), woodMat));
    antlerTwigL.position.set(-0.26 * bodyScale, 0.36 * bodyScale, 0);
    antlerTwigL.rotation.z = 0.48;
    head.add(antlerTwigL);
    const antlerTwigR = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.05 * bodyScale, 0.42 * bodyScale, 6), woodMat));
    antlerTwigR.position.set(0.26 * bodyScale, 0.36 * bodyScale, 0);
    antlerTwigR.rotation.z = -0.48;
    head.add(antlerTwigR);
  } else if (subtype === 'samurai') {
    const crest = addShadow(new THREE.Mesh(new THREE.TorusGeometry(0.18 * bodyScale, 0.025, 6, 14, Math.PI), secondaryMat));
    crest.rotation.z = Math.PI;
    crest.position.set(0, 0.24 * bodyScale, 0.14 * bodyScale);
    head.add(crest);
  } else if (subtype === 'gorgon') {
    for (let s = 0; s < 6; s++) {
      const ang = (s / 6) * Math.PI * 2;
      const coil = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.32, 6), primaryMat));
      coil.position.set(Math.cos(ang) * 0.18, 0.24, Math.sin(ang) * 0.18);
      coil.rotation.z = -Math.cos(ang) * 0.65;
      head.add(coil);
    }
  }

  if (['demon_lord', 'demon_soldier', 'shadow_knight', 'dragonborn', 'minotaur', 'satyr', 'gargoyle', 'stag_druid'].includes(subtype)) {
    for (const s of [-1, 1]) {
      const horn = addShadow(new THREE.Mesh(new THREE.ConeGeometry(0.052 * bodyScale, subtype === 'stag_druid' ? 0.52 : 0.36 * bodyScale, 6), boneMat));
      horn.position.set(s * 0.18 * bodyScale, 0.24 * bodyScale, -0.02);
      horn.rotation.z = -s * 0.45;
      horn.rotation.x = -0.18;
      head.add(horn);
    }
  }
  if (subtype === 'angel' || subtype === 'phoenix_archon') {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.28 * bodyScale, 0.026, 8, 22), glowMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 0.36 * bodyScale, -0.04);
    head.add(halo);
    rig.halo = halo;
  }

  chest.add(head);

  // Arms (with seamless shoulder pauldrons & elbow joint spheres) + Weapons
  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * (shoulderW + 0.04) * bodyScale, 0.40 * bodyScale, 0);
    const pauldron = addShadow(
      new THREE.Mesh(
        isGolem ? new THREE.DodecahedronGeometry(0.22 * bodyScale, 0) : new THREE.SphereGeometry(0.145 * bodyScale, 12, 10),
        isPlayer || isEnemy || isGolem || isAnthroMyth ? secondaryMat : primaryMat
      )
    );
    pauldron.scale.set(1.12, 0.96, 1.05);
    arm.add(pauldron);
    const upper = addShadow(
      new THREE.Mesh(
        new THREE.CylinderGeometry((isGolem ? 0.14 : 0.10) * bodyScale, (isGolem ? 0.12 : 0.086) * bodyScale, 0.38 * bodyScale, 10),
        isTreant ? woodMat : primaryMat
      )
    );
    upper.position.y = -0.20 * bodyScale;
    arm.add(upper);

    const forearm = new THREE.Group();
    forearm.position.y = -0.37 * bodyScale;
    const elbowJoint = addShadow(
      new THREE.Mesh(new THREE.SphereGeometry((isGolem ? 0.125 : 0.085) * bodyScale, 10, 8), isGolem ? secondaryMat : isTreant ? woodMat : primaryMat)
    );
    forearm.add(elbowJoint);
    const lower = addShadow(
      new THREE.Mesh(
        new THREE.CylinderGeometry((isGolem ? 0.145 : 0.088) * bodyScale, (isGolem ? 0.125 : 0.072) * bodyScale, 0.38 * bodyScale, 10),
        isGolem ? primaryMat : isTreant ? woodMat : primaryMat
      )
    );
    lower.position.y = -0.19 * bodyScale;
    forearm.add(lower);
    const hand = addShadow(
      new THREE.Mesh(
        isGolem ? new THREE.BoxGeometry(0.20 * bodyScale, 0.18 * bodyScale, 0.18 * bodyScale) : new THREE.SphereGeometry(0.08 * bodyScale, 10, 8),
        isGolem ? glowMat : isTreant ? woodMat : skinMat
      )
    );
    hand.position.y = -0.38 * bodyScale;
    forearm.add(hand);

    arm.add(forearm);
    chest.add(arm);
    return { arm, forearm };
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);
  rig.leftArm = armL.arm;
  rig.leftForearm = armL.forearm;
  rig.rightArm = armR.arm;
  rig.rightForearm = armR.forearm;

  // Choose weapon based on subtype
  const weaponKind: DetectedLivingEntitySpec['weapon'] =
    ['mage', 'dark_mage', 'wizard', 'dryad', 'fox_mage', 'stag_druid', 'owl_sage', 'lich', 'fae_queen', 'kitsune_spirit'].includes(subtype)
      ? 'staff'
      : ['archer', 'rabbit_scout'].includes(subtype)
      ? 'bow'
      : ['orc', 'bear_berserker', 'minotaur'].includes(subtype)
      ? 'axe'
      : ['guard', 'spriggan', 'centaur'].includes(subtype)
      ? 'spear'
      : ['angel', 'demon_lord', 'demon_soldier', 'dragonborn', 'warrior'].includes(subtype)
      ? 'greatsword'
      : ['cyber_runner', 'cyber_assassin', 'samurai', 'rogue', 'raven_assassin'].includes(subtype)
      ? 'blade'
      : ['knight', 'shadow_knight', 'raider', 'wolf_warrior', 'lion_paladin', 'quartz_knight', 'griffin_paladin'].includes(subtype)
      ? 'sword'
      : 'none';
  rig.weaponPivot = addWeaponMesh(armR.forearm, weaponKind, secondaryMat, woodMat, glowMat, (m) => addShadow(m));

  // Optional shield on off-hand for knights/paladins
  if (['knight', 'lion_paladin', 'quartz_knight', 'griffin_paladin'].includes(subtype)) {
    const shield = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.42 * bodyScale, 0.56 * bodyScale, 0.05), secondaryMat));
    shield.position.set(-0.08 * bodyScale, -0.22 * bodyScale, 0.14 * bodyScale);
    armL.forearm.add(shield);
  }

  // Legs / Centaur body / Mermaid tail
  if (isMermaid) {
    rig.tailSegments = addSegmentedTail(hips, primaryMat, 5, 0.24 * bodyScale, 0.32 * bodyScale, [0, -0.05, 0], Math.PI * 0.48, (m) => addShadow(m), glowMat);
    const fin = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.68 * bodyScale, 0.05, 0.36 * bodyScale), glowMat));
    fin.position.set(0, 0, -0.32 * bodyScale);
    if (rig.tailSegments.length > 0) rig.tailSegments[rig.tailSegments.length - 1].add(fin);
    rig.motionMode = 'hover';
  } else if (isCentaur) {
    const eqBody = addShadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 1.05, 8, 12), secondaryMat));
    eqBody.rotation.x = Math.PI / 2;
    eqBody.position.set(0, -0.18, -0.52);
    hips.add(eqBody);
    const makeEqLeg = (sx: number, sz: number) => {
      const lp = new THREE.Group();
      lp.position.set(sx, -0.22, sz);
      const col = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, legLen * 0.85, 8), secondaryMat));
      col.position.y = -legLen * 0.42;
      lp.add(col);
      hips.add(lp);
      return lp;
    };
    rig.leftArm = rig.leftArm || makeEqLeg(-0.22, -0.18);
    rig.leftLeg = makeEqLeg(-0.22, -0.92);
    rig.rightLeg = makeEqLeg(0.22, -0.92);
    rig.tailSegments = addSegmentedTail(hips, primaryMat, 3, 0.1, 0.26, [0, -0.14, -1.1], 0.35, (m) => addShadow(m));
  } else {
    const makeBipedLeg = (side: -1 | 1) => {
      const leg = new THREE.Group();
      leg.position.set(side * (isGolem ? 0.22 : isTreant ? 0.18 : 0.15) * bodyScale, -0.02, 0);
      const hipBall = addShadow(new THREE.Mesh(new THREE.SphereGeometry((isGolem || isTreant ? 0.16 : 0.115) * bodyScale, 10, 8), isGolem ? primaryMat : isTreant ? woodMat : darkTrim));
      leg.add(hipBall);
      const thigh = addShadow(
        new THREE.Mesh(
          new THREE.CylinderGeometry((isGolem || isTreant ? 0.165 : 0.125) * bodyScale, (isGolem || isTreant ? 0.14 : 0.10) * bodyScale, legLen * 0.54 * bodyScale, 10),
          isGolem ? primaryMat : isTreant ? woodMat : darkTrim
        )
      );
      thigh.position.y = -legLen * 0.26 * bodyScale;
      leg.add(thigh);
      const lower = new THREE.Group();
      lower.position.y = -legLen * 0.5 * bodyScale;
      const knee = addShadow(new THREE.Mesh(new THREE.SphereGeometry((isGolem || isTreant ? 0.145 : 0.098) * bodyScale, 10, 8), isGolem ? secondaryMat : isTreant ? woodMat : primaryMat));
      lower.add(knee);
      const shin = addShadow(
        new THREE.Mesh(
          new THREE.CylinderGeometry((isGolem ? 0.155 : isTreant ? 0.145 : 0.10) * bodyScale, (isGolem ? 0.17 : isTreant ? 0.20 : 0.082) * bodyScale, legLen * 0.50 * bodyScale, 10),
          isGolem || isPlayer || isEnemy ? secondaryMat : isTreant ? woodMat : primaryMat
        )
      );
      shin.position.y = -legLen * 0.24 * bodyScale;
      lower.add(shin);
      const boot = addShadow(
        new THREE.Mesh(
          new THREE.BoxGeometry((isGolem ? 0.28 : isTreant ? 0.32 : 0.19) * bodyScale, 0.12 * bodyScale, (isGolem ? 0.36 : isTreant ? 0.40 : 0.30) * bodyScale),
          isTreant ? woodMat : darkTrim
        )
      );
      boot.position.set(0, -legLen * 0.46 * bodyScale, 0.06 * bodyScale);
      lower.add(boot);
      leg.add(lower);
      hips.add(leg);
      return { leg, lower };
    };
    const lLeg = makeBipedLeg(-1);
    const rLeg = makeBipedLeg(1);
    rig.leftLeg = lLeg.leg;
    rig.leftLowerLeg = lLeg.lower;
    rig.rightLeg = rLeg.leg;
    rig.rightLowerLeg = rLeg.lower;
  }

  // Wings for winged anthros
  if (['angel', 'demon_lord', 'dragonborn', 'phoenix_archon', 'griffin_paladin', 'gargoyle', 'fae_queen', 'owl_sage', 'raven_assassin'].includes(subtype)) {
    const feathered = ['angel', 'phoenix_archon', 'griffin_paladin', 'owl_sage', 'raven_assassin'].includes(subtype);
    const wings = addArticulatedWings(
      chest,
      subtype === 'fae_queen' ? glowMat : feathered ? (subtype === 'angel' ? primaryMat : secondaryMat) : primaryMat,
      secondaryMat,
      subtype === 'angel' || subtype === 'demon_lord' ? 1.75 : 1.4,
      feathered,
      (m) => addShadow(m)
    );
    rig.leftWing = wings.leftWing;
    rig.rightWing = wings.rightWing;
    rig.leftWingTip = wings.leftWingTip;
    rig.rightWingTip = wings.rightWingTip;
  }

  // Orbiting mineral shards for anthro mineral golems
  if (isGolem) {
    for (let s = 0; s < 4; s++) {
      const sh = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), s % 2 === 0 ? glowMat : primaryMat);
      const radius = 0.85 + rand() * 0.3;
      const height = 1.6 + rand() * 0.9;
      const angle = (s / 4) * Math.PI * 2;
      sh.position.set(Math.cos(angle) * radius, height, Math.sin(angle) * radius);
      g.add(sh);
      rig.orbitShards.push({ obj: sh, radius, height, angle, speed: 0.9 + rand() * 0.5 });
    }
  }

  // Tails for tailed anthros
  if (['dragonborn', 'demon_lord', 'demon_soldier', 'wolf_warrior', 'fox_mage', 'cat_folk', 'lion_paladin', 'lizardfolk', 'kitsune_spirit'].includes(subtype)) {
    if (!isMermaid && !isCentaur) {
      rig.tailSegments = addSegmentedTail(hips, primaryMat, 3, 0.1 * bodyScale, 0.28 * bodyScale, [0, 0.05, -0.2], 0.25, (m) => addShadow(m));
    }
  }

  g.add(hips);
  const isAerial = subtype === 'angel' || subtype === 'fae_queen' || subtype === 'phoenix_archon';
  groundGroupToZero(g, isAerial);
  g.userData.livingRig = rig;
  return g;
}

// ---------- Continuous Real-Time Hierarchical Joint Animator ----------

/**
 * Updates all articulated joints on a living entity group using non-commensurate
 * trigonometric frequencies so motion feels organic and never loops stiffly.
 * Returns true if the group carried a `livingRig` and was animated.
 */
export function animateLivingEntityRig(group: THREE.Object3D, timeSec: number): boolean {
  const rig = group.userData?.livingRig as LivingEntityRig | undefined;
  if (!rig) return false;
  const t = timeSec * rig.speedMul + rig.phase;

  // Initialize base position/rotation on first tick
  if (rig.basePos.lengthSq() === 0 && group.position.lengthSq() > 0) {
    rig.basePos.copy(group.position);
    rig.baseRotY = group.rotation.y;
  }

  const breath = Math.sin(t * 1.93) * 0.5 + Math.cos(t * 0.87) * 0.25;
  const shift = Math.sin(t * 0.71) * 0.04;

  // Plant blooming & frond sway
  if (rig.type === 'animated_plant') {
    if (rig.spine) {
      rig.spine.rotation.z = Math.sin(t * 0.89) * 0.09 + Math.cos(t * 0.41) * 0.04;
      rig.spine.rotation.x = Math.cos(t * 0.67) * 0.06;
    }
    if (rig.jaw) {
      rig.jaw.rotation.x = -0.35 - Math.abs(Math.sin(t * 1.35)) * 0.65;
    }
    for (const p of rig.petals) {
      p.obj.rotation.x = p.baseRotX + Math.sin(t * 0.78 + p.idx * 0.12) * 0.26;
    }
    for (const f of rig.fronds) {
      f.obj.rotation.x = f.baseRotX + Math.sin(t * 1.15 + f.idx * 0.7) * 0.14;
      f.obj.rotation.z = f.baseRotZ + Math.cos(t * 0.83 + f.idx * 0.9) * 0.09;
    }
    if (rig.coreMesh) {
      const s = 1 + Math.sin(t * 1.65) * 0.08;
      rig.coreMesh.scale.set(s, s * 0.55, s);
    }
    return true;
  }

  // Natural living mineral floating resonance & shard orbit
  if (rig.type === 'animated_mineral') {
    if (rig.coreMesh) {
      rig.coreMesh.position.y = (rig.subtype === 'obsidian_monolith' ? 1.5 : 1.25) + Math.sin(t * 1.12) * 0.18;
      rig.coreMesh.rotation.y = t * 0.65;
      const mat = rig.coreMesh.material as THREE.MeshStandardMaterial;
      if (mat && 'emissiveIntensity' in mat && rig.coreBaseEmissive) {
        mat.emissiveIntensity = rig.coreBaseEmissive * (0.85 + Math.sin(t * 2.15) * 0.28);
      }
    }
    for (const s of rig.orbitShards) {
      const a = s.angle + t * s.speed;
      s.obj.position.set(
        Math.cos(a) * s.radius,
        s.height + Math.sin(t * 1.85 + s.angle) * 0.18,
        Math.sin(a) * s.radius
      );
      s.obj.rotation.x = t * 1.3 + s.angle;
      s.obj.rotation.y = t * 0.9;
    }
    return true;
  }

  // Shared living kinematics (characters, animals, mythical creatures, anthros)
  if (rig.hips) {
    const mode = rig.motionMode;
    const isMoving = mode === 'walk' || mode === 'prowl' || mode === 'combat';
    const gaitSpeed = mode === 'walk' ? 3.8 : mode === 'prowl' ? 2.6 : mode === 'combat' ? 2.9 : 1.2;
    const gaitAmp = mode === 'walk' ? 0.42 : mode === 'prowl' ? 0.34 : mode === 'combat' ? 0.28 : 0.05;

    if (rig.chest) {
      rig.chest.rotation.y = Math.sin(t * 0.63) * 0.08 + (mode === 'combat' ? Math.sin(t * 1.7) * 0.14 : 0);
      rig.chest.rotation.x = breath * 0.032 + (mode === 'combat' ? 0.12 : 0);
      const bScale = 1 + breath * 0.025;
      rig.chest.scale.set(bScale, 1, bScale);
    }

    if (rig.spine) {
      rig.spine.rotation.z = shift;
      rig.spine.position.y = Math.abs(Math.sin(t * gaitSpeed)) * (isMoving ? 0.035 : 0.012);
    }

    if (rig.head) {
      rig.head.rotation.y = Math.sin(t * 0.57 + 0.5) * 0.24 + Math.cos(t * 0.23) * 0.1;
      rig.head.rotation.x = Math.sin(t * 0.79) * 0.09;
    }
    for (let i = 0; i < rig.extraHeads.length; i++) {
      rig.extraHeads[i].rotation.y = Math.sin(t * 0.85 + i * 2.1) * 0.34;
      rig.extraHeads[i].rotation.x = Math.cos(t * 1.1 + i * 1.6) * 0.16;
    }
    if (rig.jaw) {
      rig.jaw.rotation.x = Math.max(0, Math.sin(t * 1.45)) * 0.22;
    }

    if (rig.leftArm) {
      const sw = Math.sin(t * gaitSpeed) * gaitAmp;
      rig.leftArm.rotation.x = mode === 'combat' ? -0.35 + sw * 0.8 : sw;
      rig.leftArm.rotation.z = -0.1 - Math.abs(breath) * 0.03;
    }
    if (rig.leftForearm) {
      rig.leftForearm.rotation.x = mode === 'combat' ? -0.58 + Math.sin(t * 1.8) * 0.14 : -0.18 + Math.sin(t * gaitSpeed) * 0.12;
    }
    if (rig.rightArm) {
      const sw = -Math.sin(t * gaitSpeed) * gaitAmp;
      rig.rightArm.rotation.x = mode === 'combat' ? -0.68 + Math.sin(t * 2.35) * 0.34 : sw;
      rig.rightArm.rotation.z = 0.12 + Math.abs(breath) * 0.03;
    }
    if (rig.rightForearm) {
      rig.rightForearm.rotation.x = mode === 'combat' ? -0.72 + Math.cos(t * 2.35) * 0.26 : -0.22 - Math.sin(t * gaitSpeed) * 0.14;
    }
    if (rig.leftLeg) {
      rig.leftLeg.rotation.x = -Math.sin(t * gaitSpeed) * gaitAmp * 0.85;
    }
    if (rig.leftLowerLeg) {
      rig.leftLowerLeg.rotation.x = Math.max(0, Math.sin(t * gaitSpeed + 0.6)) * gaitAmp * 0.7;
    }
    if (rig.rightLeg) {
      rig.rightLeg.rotation.x = Math.sin(t * gaitSpeed) * gaitAmp * 0.85;
    }
    if (rig.rightLowerLeg) {
      rig.rightLowerLeg.rotation.x = Math.max(0, -Math.sin(t * gaitSpeed + 0.6)) * gaitAmp * 0.7;
    }
  } else if (rig.chest) {
    // Aerial/marine root bob
    rig.chest.position.y =
      (rig.motionMode === 'swim' ? 0.95 : 0.85) + Math.sin(t * 1.85) * 0.14;
    rig.chest.rotation.x = Math.sin(t * 0.95) * 0.08;
    if (rig.motionMode === 'swim') {
      rig.chest.rotation.y = Math.sin(t * 1.4) * 0.12;
    }
  }

  // Wing flap (dragons, phoenixes, angels, demons, birds, fae, owls, ravens)
  if (rig.leftWing && rig.rightWing) {
    const flapFreq = rig.motionMode === 'fly' ? 4.4 : 1.7;
    const flapAmp = rig.motionMode === 'fly' ? 0.56 : 0.16;
    const f = Math.sin(t * flapFreq) * flapAmp;
    rig.leftWing.rotation.z = f;
    rig.rightWing.rotation.z = -f;
    if (rig.leftWingTip && rig.rightWingTip) {
      const tipLag = Math.sin(t * flapFreq - 0.85) * flapAmp * 0.65;
      rig.leftWingTip.rotation.z = tipLag;
      rig.rightWingTip.rotation.z = -tipLag;
    }
  }

  // Multi-segment sinuous tail wave
  for (let i = 0; i < rig.tailSegments.length; i++) {
    const seg = rig.tailSegments[i];
    const amp = rig.motionMode === 'swim' ? 0.24 : 0.15;
    seg.rotation.y = Math.sin(t * 2.2 - i * 0.65) * amp;
  }

  // Kraken tentacles
  for (const ten of rig.tentacles) {
    ten.obj.rotation.x = ten.baseRotX + Math.sin(t * 1.75 + ten.idx * 0.85) * 0.34;
    ten.obj.rotation.z = ten.baseRotZ + Math.cos(t * 1.42 + ten.idx * 1.05) * 0.26;
  }

  // Cape billow
  if (rig.cape) {
    rig.cape.rotation.x = 0.16 + Math.abs(Math.sin(t * 1.65)) * 0.18 + Math.cos(t * 0.72) * 0.06;
  }

  // Orbiting shards on mineral golems
  for (const s of rig.orbitShards) {
    const a = s.angle + t * s.speed;
    s.obj.position.set(
      Math.cos(a) * s.radius,
      s.height + Math.sin(t * 1.9 + s.angle) * 0.16,
      Math.sin(a) * s.radius
    );
    s.obj.rotation.y = t * 1.2;
  }

  // Halo slow hover spin
  if (rig.halo) {
    rig.halo.rotation.z = t * 0.75;
    rig.halo.position.y = 0.36 + Math.sin(t * 2.1) * 0.03;
  }

  // Mineral golem core pulse
  if (rig.coreMesh) {
    const s = 1 + Math.sin(t * 2.35) * 0.12;
    rig.coreMesh.scale.setScalar(s);
    rig.coreMesh.rotation.y = t * 0.9;
  }

  return true;
}
