// ============================================================================
// THE RELIC ROADS v56 — ROAD TIME & VAULT EDITION
// Pure TypeScript headless simulation engine for Redstone Lab Unified 3D World.
// Zero DOM / Zero Three.js dependencies — 100% testable under `node:test`.
// Ports every system: 10 Acts (150 Levels), 8 Travelers/Guides/Animal Veils,
// 12 Artisan Guilds, Blender-style 3D Atelier & 6-Step Forge (RR24/40/22/43),
// 8 Aeons & Threefold Chorus, Regional Story Chapters (Lv 1/16/31/46/61/76/91/106/121/136/150),
// House of Reckoning (RR42), Seven Gates Archive & Turn-Based Inquiry (RR46),
// Physical Ecology & Diving/Blasting (RR48), Waymark Cloister (RR51),
// Silk Road Frontier 50 Modes (RR52), Regional Interiors 30 Modes (RR53),
// Road Time & Weather Tone (UP56), and Rotating Save Vault (UP55).
// ============================================================================

export type V56GearSlot = 'sword' | 'bow' | 'armor' | 'tool' | 'accessory' | 'supply';
export type V56MaterialKey = 'ore' | 'timber' | 'hide' | 'fiber' | 'crystal';
export type V56StudioKind = 'workshop' | 'forge';
export type V56SelectMode = 'object' | 'vertex' | 'edge' | 'face' | 'sculpt';
export type V56MeshOp =
  | 'extrude'
  | 'inset'
  | 'bevel'
  | 'subdivide'
  | 'smooth'
  | 'sculpt_inflate'
  | 'sculpt_pinch'
  | 'translate'
  | 'rotate'
  | 'scale'
  | 'optimize'
  | 'add_fitting';

export type V56AreaId =
  | 'overworld'
  | 'dungeon'
  | 'temple'
  | 'workshop'
  | 'forge'
  | 'rr51_cloister'
  | 'aeon_cave'
  | 'rr52_frontier'
  | 'rr53_interiors'
  | 'rr42_counting'
  | 'rr46_seven_gates'
  | 'rr46_storehouse'
  | 'rr46_scriptorium'
  | 'rr46_outfitter'
  | 'rr48_root_cellar'
  | 'rr48_sunken_vault'
  | 'rr41_secret'
  | 'jade_ferry'
  | 'niya_barge'
  | 'niya_relay'
  | 'niya_siege'
  | 'niya_upper'
  | 'dunhuang_ferry'
  | 'dunhuang_archive'
  | 'dunhuang_storm'
  | 'dunhuang_grove'
  | 'dunhuang_salt'
  | 'turfan_fault'
  | 'turfan_desert'
  | 'turfan_refuge'
  | 'turfan_hoist'
  | 'turfan_fort'
  | 'rr37_healers'
  | 'rr37_steppe'
  | 'rr37_council'
  | 'rr37_tower'
  | 'rr37_ascension'
  | 'rr37_exodus'
  | 'rr37_wastes'
  | 'rr37_archive'
  | 'rr37_siege'
  | 'rr37_dream'
  | 'rr37_nucleus';

export type V56LessonKey =
  | 'moved'
  | 'turned'
  | 'sword'
  | 'bow'
  | 'market'
  | 'guild'
  | 'atelierCreate'
  | 'forgeCreate'
  | 'forgedSword'
  | 'atelierUpgrade'
  | 'forgeUpgrade'
  | 'supplyCreate'
  | 'sell'
  | 'equip';

export const RR56_ACTS = [
  'Kashgar',
  'Khotan',
  'Niya Ruins',
  'Dunhuang',
  'Turfan',
  'Kucha',
  'Aksu',
  'Bukhara',
  'Merv',
  'Samarkand',
] as const;

export const RR56_SKIES = [
  0xd8c29d, 0xb4dede, 0xedd6ae, 0xe0cda9, 0xe29578,
  0xbab3d5, 0xcbe3fb, 0xbfd7ea, 0x2b2d42, 0x1f3c88,
] as const;

export const RR56_STONES = [
  0x8c6d48, 0x477878, 0x936829, 0x7a532d, 0x6e2616,
  0x4f4268, 0x3d607a, 0x475b63, 0x34304a, 0x234674,
] as const;

export const RR56_ELEMENTS = [
  'Earth',
  'Water',
  'Wind',
  'Light',
  'Fire',
  'Lightning',
  'Ice',
  'Nature',
  'Shadow',
] as const;

export const RR56_NAMES = [
  'Mariam brāt Narsai',
  'Yohannan bar Narsai',
  'Darya bint Rustam al-Sirafiyya',
  'Ahmad ibn Rustam al-Marwazi',
  'Anandi Vaidya',
  'Govinda Vaidya',
  'Altani Qulan',
  'Temür Qara',
] as const;

export const RR56_GUIDES = [
  'The Lamp-Scribe',
  'The Archive Witness',
  'The Star Compass',
  'The Celestial Marker',
  'The Lotus Breath',
  'The Body-Memory Bell',
  'The Sky Oath',
  'The Road Oath',
] as const;

export const RR56_FORMS = [
  'Lamp-Eyed Owl',
  'Raven-Scribe',
  'Sea Falcon',
  'Desert Hawk',
  'White Deer',
  'Elephant-Calf Spirit',
  'Steppe Eagle',
  'Black Horse',
] as const;

export const RR56_ROBES = [
  0x394c83, 0x273f64, 0x1f6fbb, 0x566e8d,
  0xc49a44, 0x7c7538, 0x405b83, 0x272c40,
] as const;

export const RR56_ARTISANS: ReadonlyArray<{
  index: number;
  name: string;
  city: string;
  craft: string;
  color: number;
  benchLabel: string;
}> = [
  { index: 0, name: 'Merv Manuscript & Seal', city: 'Merv', craft: 'Calibrated brass stamps, wax seal matrices & folio bindings', color: 0xb08a58, benchLabel: 'Seal-Press Workbench' },
  { index: 1, name: 'Bukhara Brass Instruments', city: 'Bukhara', craft: 'Planispheric astrolabes & geodesic transit rings', color: 0xd0a95d, benchLabel: 'Astrolabe Lathe Bench' },
  { index: 2, name: 'Kashgar Honest Scales', city: 'Kashgar', craft: 'Counterweighted market balances & civic standard pans', color: 0xc29b61, benchLabel: 'Civic Scale-Beam Bench' },
  { index: 3, name: 'Khotan Silk Loom', city: 'Khotan', craft: 'Reinforced travel silk, heraldic cloth & damp-proof wraps', color: 0x5a8d87, benchLabel: 'Jacquard Draw-Loom' },
  { index: 4, name: 'Niya Pottery & Vessel', city: 'Niya', craft: 'Lathe-thrown acoustic jars, glazes & seal-flasks', color: 0xa66a4b, benchLabel: 'Kick-Wheel Potter Bench' },
  { index: 5, name: 'Dunhuang Stone Relief', city: 'Dunhuang', craft: 'Carved sanctuary plaques, prism mounts & masonry keys', color: 0xa98967, benchLabel: 'Masonry Chisel Table' },
  { index: 6, name: 'Turfan Carpentry', city: 'Turfan', craft: 'Qanat hoist timber joints, caravan spars & crossbows', color: 0x865d3b, benchLabel: 'Joiner Mortise Bench' },
  { index: 7, name: 'Kucha Herbal Apothecary', city: 'Kucha', craft: 'Infused travel balms, brass mortars & field poultices', color: 0x628c68, benchLabel: 'Mortar & Alembic Table' },
  { index: 8, name: 'Aksu Leather & Saddlery', city: 'Aksu', craft: 'Ice-pass harness straps, quivers & padded brigandines', color: 0x73523d, benchLabel: 'Saddler Stitching Pony' },
  { index: 9, name: 'Samarkand Astronomical Foundry', city: 'Samarkand', craft: 'Damascus Crucible Steel, Star-Route Rings & Mirrors', color: 0x6f94a8, benchLabel: 'Crucible & Anvil Hearth' },
  { index: 10, name: 'Steppe Bowyer', city: 'Steppe', craft: 'Composite horn-and-sinew recurve bows & arrows', color: 0x8d7247, benchLabel: 'Recurve Bending Form' },
  { index: 11, name: 'Honest Scales Reliquary', city: 'Seven Gates', craft: 'Certified guild tallies & ceremonial witness reliquaries', color: 0xd4b678, benchLabel: 'Reliquary Finisher Table' },
];

export const RR56_AEONS: ReadonlyArray<{
  index: number;
  name: string;
  aspect: string;
  color: number;
  cost: number;
  unlockLevel: number;
  sideQuest?: boolean;
  description: string;
}> = [
  { index: 0, name: 'Aurelia', aspect: 'Insight', color: 0x9cddf7, cost: 25, unlockLevel: 1, description: 'Reveal the next required object, route and an exposed enemy weak point.' },
  { index: 1, name: 'Veridia', aspect: 'Renewal', color: 0x9ee3ac, cost: 35, unlockLevel: 16, description: 'Restore health and briefly reinforce armor.' },
  { index: 2, name: 'Aegiron', aspect: 'Resolve', color: 0xeac16b, cost: 45, unlockLevel: 31, description: 'Strike a target that is not protected by a dungeon or temple mechanism.' },
  { index: 3, name: 'Concordia', aspect: 'Accord', color: 0xc4b2ef, cost: 40, unlockLevel: 46, description: 'Interrupt nearby attackers and illuminate the Guide route.' },
  { index: 4, name: 'Ignivara', aspect: 'Hearthfire', color: 0xf89a68, cost: 45, unlockLevel: 61, description: 'Release a measured circle of fire against exposed foes.' },
  { index: 5, name: 'Veylan', aspect: 'Pledged Passage', color: 0x9ac5f4, cost: 50, unlockLevel: 76, sideQuest: true, description: 'An oathbound wanderer damages one unshielded target.' },
  { index: 6, name: 'Nemoris', aspect: 'Recalled Memory', color: 0xb2a5f1, cost: 45, unlockLevel: 91, sideQuest: true, description: 'Restore health and briefly disrupt pursuing enemies.' },
  { index: 7, name: 'The Threefold Chorus', aspect: 'Unity', color: 0xf6dba2, cost: 65, unlockLevel: 106, sideQuest: true, description: 'Three linked emanations reinforce the traveler and subdue unshielded enemies.' },
];

export const RR56_GEAR_SLOTS: ReadonlyArray<V56GearSlot> = [
  'sword', 'bow', 'armor', 'tool', 'accessory', 'supply',
];

export const RR56_MATERIALS: Record<V56MaterialKey, { label: string; buy: number; sell: number }> = {
  ore: { label: 'Iron ore', buy: 12, sell: 5 },
  timber: { label: 'Timber', buy: 10, sell: 4 },
  hide: { label: 'Treated hide', buy: 11, sell: 5 },
  fiber: { label: 'Woven fiber', buy: 8, sell: 3 },
  crystal: { label: 'Resonant crystal', buy: 30, sell: 12 },
};

export const RR56_CRAFT_COST: Record<V56StudioKind, Record<V56GearSlot, Partial<Record<V56MaterialKey, number>>>> = {
  workshop: {
    sword: { timber: 1, fiber: 1, crystal: 1 },
    bow: { timber: 2, fiber: 2 },
    armor: { hide: 2, fiber: 2 },
    tool: { timber: 1, crystal: 1 },
    accessory: { fiber: 2, crystal: 1 },
    supply: { fiber: 2, timber: 1 },
  },
  forge: {
    sword: { ore: 2, timber: 1 },
    bow: { ore: 1, timber: 2, fiber: 1 },
    armor: { ore: 2, hide: 2 },
    tool: { ore: 2, timber: 1 },
    accessory: { ore: 1, crystal: 1 },
    supply: { ore: 1, timber: 1, fiber: 1 },
  },
};

export const RR56_MARKET: ReadonlyArray<{ id: string; name: string; buyPrice: number; sellPrice: number }> = [
  { id: 'salt', name: 'Caravan salt', buyPrice: 18, sellPrice: 12 },
  { id: 'silk', name: 'Khotan silk', buyPrice: 27, sellPrice: 18 },
  { id: 'paper', name: 'Samarqand paper', buyPrice: 21, sellPrice: 14 },
  { id: 'turquoise', name: 'Blue turquoise', buyPrice: 32, sellPrice: 22 },
];

export const RR56_LOCAL_GOODS = [
  'Kashgar caravan textiles',
  'Khotan silk bales',
  'Niya oasis provisions',
  'Dunhuang manuscript parcels',
  'Turfan irrigation hardware',
  'Kucha medicine packets',
  'Aksu saddle fittings',
  'Bukhara brass instruments',
  'Merv sealed records',
  'Samarkand celestial charts',
] as const;

export const RR56_LESSONS: ReadonlyArray<{ key: V56LessonKey; title: string; detail: string }> = [
  { key: 'moved', title: 'Move along the road', detail: 'Walk through open terrain with WASD / Arrows.' },
  { key: 'turned', title: 'Orient your traveler', detail: 'Turn & inspect waypoints with Q / E or Left / Right.' },
  { key: 'sword', title: 'Land a manual sword strike', detail: 'Hit a training target or enemy using Space.' },
  { key: 'bow', title: 'Loose an aimed arrow', detail: 'Strike a distant target with F.' },
  { key: 'market', title: 'Trade at the Caravan Stall', detail: 'Buy or sell commodities with dirham.' },
  { key: 'guild', title: 'Inspect an Artisan Guild bench', detail: 'Enter any of the 12 Silk Road craft guilds.' },
  { key: 'atelierCreate', title: 'Create gear in the Atelier', detail: 'Shape a workpiece, set material, & click CREATE.' },
  { key: 'forgeCreate', title: 'Temper gear in the Forge', detail: 'Complete Ore->Hearth->Bellows->Tongs->Hammer->Quench & CREATE.' },
  { key: 'forgedSword', title: 'Forge your expedition blade', detail: 'Create a forged sword in the Forge.' },
  { key: 'atelierUpgrade', title: 'Refine gear in the Atelier', detail: 'Select equipped slot & click UPGRADE.' },
  { key: 'forgeUpgrade', title: 'Re-temper gear in the Forge', detail: 'Heat, hammer, quench & UPGRADE an equipped slot.' },
  { key: 'supplyCreate', title: 'Craft medical supply charges', detail: 'Create or upgrade a supply kit to gain tonic charges (C).' },
  { key: 'sell', title: 'Consign handcrafted equipment', detail: 'Sell a spare item in Backpack (I) / Seven Gates Market.' },
  { key: 'equip', title: 'Equip crafted equipment', detail: 'Swap items inside Backpack (I).' },
];

export const RR56_MASTERY_STAGES = [
  { name: 'Apprentice', model: 1, material: 1, variety: 0, fit: 0, frames: 0, bellows: 1, hammer: 2 },
  { name: 'Journeyman', model: 2, material: 1, variety: 2, fit: 0, frames: 0, bellows: 2, hammer: 3 },
  { name: 'Craftsman', model: 2, material: 2, variety: 2, fit: 1, frames: 0, bellows: 2, hammer: 4 },
  { name: 'Guildmaster', model: 3, material: 2, variety: 3, fit: 1, frames: 2, bellows: 3, hammer: 4 },
  { name: 'Sovereign Artisan', model: 4, material: 3, variety: 3, fit: 2, frames: 2, bellows: 3, hammer: 5 },
] as const;

export const RR56_BEASTS: ReadonlyArray<{ name: string; habitat: 'sand' | 'mountain' | 'water'; color: number }> = [
  { name: 'Oasis Fox', habitat: 'sand', color: 0xb99461 },
  { name: 'Glasswing Moth', habitat: 'sand', color: 0x9ac6a4 },
  { name: 'Salt Antelope', habitat: 'sand', color: 0xb2c7a9 },
  { name: 'Dune Scarab', habitat: 'sand', color: 0xd6a860 },
  { name: 'Rockhorn Ibex', habitat: 'mountain', color: 0x9d8b75 },
  { name: 'Copper Jackal', habitat: 'mountain', color: 0xba7551 },
  { name: 'Slate Tortoise', habitat: 'mountain', color: 0x6c8195 },
  { name: 'Wind Kite', habitat: 'mountain', color: 0x82bcb6 },
  { name: 'Blue Lynx', habitat: 'mountain', color: 0x758dca },
  { name: 'Qanat Eel', habitat: 'water', color: 0x528da8 },
  { name: 'Blind Cavefish', habitat: 'water', color: 0xb0bed0 },
  { name: 'Silt Serpent', habitat: 'water', color: 0x6dbaa9 },
];

export const RR56_MEMORIALS = [1, 16, 31, 46, 61, 76] as const;

export const RR56_CLOISTER_SIGNS = ['Dawn', 'Current', 'Stone'] as const;
export const RR56_CLOISTER_COLORS = [0xe7bb74, 0x74cae3, 0xb2d49a] as const;
export const RR56_CLOISTER_TITLES = [
  'Kashgar Caravan Stars',
  'Khotan River Silk',
  'Niya Lost Measure',
  'Dunhuang Painted Archive',
  'Turfan Ember Route',
  'Kucha Bell Covenant',
  'Aksu Crossing Winds',
  'Bukhara Bronze Measure',
  'Merv Moon Testament',
  'Samarkand Living Map',
] as const;

export const RR56_FRONTIER_LANDSCAPES = [
  { name: 'Kashgar Frontier', modes: ['Amber Canyon', 'Desert Caravan Road', 'Oasis Orchard', 'Cliff Shrine', 'Abandoned Waystation'], biome: 'desert', flora: 'palm', water: 'oasis', weather: 'dust', base: 0xbc9b6b, rock: 0x79624e, leaf: 0x728657, sky: 0xcfa876 },
  { name: 'Khotan Jade River', modes: ['Willow Riverbank', 'Jade Ford', 'Floodplain Gardens', 'Reed-Boat Wharf', 'River-Cut Gorge'], biome: 'wetland', flora: 'willow', water: 'river', weather: 'mist', base: 0x6a947e, rock: 0x5d7975, leaf: 0x639765, sky: 0x8ac7c3 },
  { name: 'Niya Lost Roads', modes: ['Buried Caravan Ruins', 'Eroded Salt Flats', 'Wind-Dune Crossing', 'Dry Riverbed', 'Hidden Oasis'], biome: 'desert', flora: 'brush', water: 'oasis', weather: 'dust', base: 0xc2a575, rock: 0x927756, leaf: 0x7f8752, sky: 0xdfbf96 },
  { name: 'Dunhuang Painted Cliffs', modes: ['Painted Canyon', 'Cave Sanctuary Approach', 'Wind-Carved Mesa', 'Stone Bridge Ravine', 'Moonlit Rock Garden'], biome: 'canyon', flora: 'brush', water: 'none', weather: 'dust', base: 0xb38e75, rock: 0x9d6950, leaf: 0x84865a, sky: 0xba9db0 },
  { name: 'Turfan Fire Basin', modes: ['Ember-Sand Basin', 'Irrigation Valley', 'Redstone Ridge', 'Dry Orchard', 'Sunken Caravan Causeway'], biome: 'hot', flora: 'palm', water: 'oasis', weather: 'heat', base: 0xb26d56, rock: 0x863e32, leaf: 0x8b8451, sky: 0xc77e71 },
  { name: 'Kucha Mountain Roads', modes: ['Cedar Ravine', 'Highland Meadow', 'Cliffside Monastery Road', 'Glacial Stream', 'Old Pass Ruins'], biome: 'highland', flora: 'cedar', water: 'river', weather: 'mist', base: 0x71896f, rock: 0x6a757b, leaf: 0x537665, sky: 0x89aebd },
  { name: 'Aksu Snowmelt Valley', modes: ['Alpine Snowline', 'Frozen River Gorge', 'Pine-Sheltered Pass', 'Icy Lake Shore', 'Mountain Watchtower'], biome: 'snow', flora: 'cedar', water: 'ice', weather: 'snow', base: 0x9daeb0, rock: 0x677f8b, leaf: 0x526a70, sky: 0xa7c6d8 },
  { name: 'Bukhara Green Roads', modes: ['Terraced Garden Road', 'River Meadow', 'Ancient Farm Ruins', 'Canal-Side Docks', 'Tree-Lined Caravan Way'], biome: 'garden', flora: 'willow', water: 'river', weather: 'mist', base: 0x739569, rock: 0x8c8167, leaf: 0x5f8650, sky: 0xb3c7ae },
  { name: 'Merv Twilight Wastes', modes: ['Black Salt Plain', 'Crumbling City Fringe', 'Obsidian Ravine', 'Forgotten Irrigation Trench', 'Dusk Battlefield'], biome: 'wastes', flora: 'brush', water: 'none', weather: 'ash', base: 0x615866, rock: 0x484453, leaf: 0x5e6661, sky: 0x645879 },
  { name: 'Samarkand Star Route', modes: ['Blue-Stone Highlands', 'Sky Observatory Ruins', 'Orchard Terraces', 'High River Crossing', 'Crescent Moon Valley'], biome: 'highland', flora: 'cedar', water: 'river', weather: 'mist', base: 0x729395, rock: 0x526f89, leaf: 0x619084, sky: 0x6888ae },
] as const;

export const RR56_FRONTIER_LOOT = [
  'Compass of the Amber Pass',
  'Jade Current Wristguard',
  'Niya Route-Survey Blade',
  'Dunhuang Memory Amulet',
  'Turfan Heat-Screen Armor',
  'Kucha Passage Hunter Bow',
  'Aksu Frostline Cloak',
  'Bukhara Garden Cartographer Kit',
  'Merv Twilight Seeker',
  'Samarkand Star Atlas',
] as const;

export const RR56_INTERIORS = [
  { title: 'Kashgar Caravanserai Ledger House', kind: 'caravanserai', variants: ['Weighing Gallery', 'Travelers’ Courtyard', 'Merchant Registry'], wall: 0x917655, accent: 0xc6a26d, metal: 0xa77b4a, soft: 0x744d33, loot: 'Sealwright’s Caravan Knife', slot: 'sword' as V56GearSlot },
  { title: 'Khotan Silk and Jade Dye House', kind: 'mill', variants: ['Dyeing Hall', 'Silk Loom Studio', 'Jade-River Store'], wall: 0x56847e, accent: 0x87bcb2, metal: 0xd6b776, soft: 0x527b86, loot: 'River-Weaver’s Shuttle', slot: 'tool' as V56GearSlot },
  { title: 'Niya Buried Letters Archive', kind: 'ruin', variants: ['Sand-Covered Hall', 'Broken Record Gallery', 'Lost Document Vault'], wall: 0x857054, accent: 0xdec49c, metal: 0xa58e72, soft: 0x6d5641, loot: 'Niya Inscribed Guard', slot: 'armor' as V56GearSlot },
  { title: 'Dunhuang Painted Grotto', kind: 'grotto', variants: ['Painted Chamber', 'Cave Passage', 'Rock-Cut Reliquary'], wall: 0xa17d60, accent: 0xe0b583, metal: 0x9b7061, soft: 0x7e4052, loot: 'Painted Grotto Lens', slot: 'accessory' as V56GearSlot },
  { title: 'Turfan Karez Waterworks', kind: 'waterworks', variants: ['Underground Cistern', 'Canal Control Hall', 'Irrigation Service Bay'], wall: 0x835d4e, accent: 0xb0c6ae, metal: 0xb18b51, soft: 0x4c8192, loot: 'Karez Flow Calibrator', slot: 'tool' as V56GearSlot },
  { title: 'Kucha Mountain Apothecary', kind: 'apothecary', variants: ['Herbal Preparation Room', 'Mountain Dispensary', 'Medicinal Garden Passage'], wall: 0x635d71, accent: 0xb1c49c, metal: 0xa7a07b, soft: 0x4d7d6b, loot: 'Kucha Herbalists’ Mantle', slot: 'armor' as V56GearSlot },
  { title: 'Aksu Glacial Watch House', kind: 'icehouse', variants: ['Frostbound Guardroom', 'Ice-Archive Gallery', 'Snowline Rescue Station'], wall: 0x718b96, accent: 0xc5e4ea, metal: 0xa7bbc9, soft: 0x4e7089, loot: 'Snowline Vigil Bow', slot: 'bow' as V56GearSlot },
  { title: 'Bukhara Brass Observatory', kind: 'observatory', variants: ['Astrolabe Hall', 'Instrument Workshop', 'Celestial Calculation Room'], wall: 0x737968, accent: 0xbfcab0, metal: 0xd8b36e, soft: 0x4f6e69, loot: 'Bukhara Harmonic Dial', slot: 'accessory' as V56GearSlot },
  { title: 'Merv Broken Citadel', kind: 'citadel', variants: ['Fallen Garrison', 'Prison Record Chamber', 'Crumbling Defense Vault'], wall: 0x504c55, accent: 0x998e99, metal: 0x857581, soft: 0x363844, loot: 'Citadel Defender’s Cuirass', slot: 'armor' as V56GearSlot },
  { title: 'Samarkand Star Chart Sanctuary', kind: 'sanctuary', variants: ['Astral Map Hall', 'Ceremonial Library', 'Confluence Sky Chamber'], wall: 0x415e84, accent: 0x9cbbdc, metal: 0xc5aa76, soft: 0x466d99, loot: 'Samarkand Star-Route Compass', slot: 'accessory' as V56GearSlot },
] as const;

export const RR56_ELEMENT_PUZZLES = [
  { element: 'Earth', prompt: 'Balance stone counterweights across a broken caravan aqueduct', answer: 'Counterweight at fulcrum 2:1 restores water flow' },
  { element: 'Water', prompt: 'Open sluices in ascending silt order to float the Khotan reed-barge', answer: 'Low -> Middle -> Weir sluices' },
  { element: 'Wind', prompt: 'Align three wind vanes into the Niya beacon draft', answer: 'North-West · Updraft · East-Slit' },
  { element: 'Light', prompt: 'Reflect daylight past dust shutters to expose the forged seal', answer: 'Mirror 45° -> Prism -> Seal Pedestal' },
  { element: 'Fire', prompt: 'Vent the Turfan qanat coal damp without cracking the arch', answer: 'Lower Flue -> Bellows -> Quench' },
  { element: 'Lightning', prompt: 'Ground the bronze meridian needles before storm-surge strikes', answer: 'East Needle -> Cistern Rod -> Earth' },
  { element: 'Ice', prompt: 'Split black ice along the Aksu bridge tension seams', answer: 'Wedge Key -> Warm Brine -> Drain' },
  { element: 'Nature', prompt: 'Prune choking salt-tamarisk from the Bukhara orchard sluice', answer: 'Root Cut -> Mulch -> Channel' },
  { element: 'Shadow', prompt: 'Expose concealed undertext behind three ink washes in Samarkand', answer: 'Saffron Wash -> Copper Lamp -> Read' },
] as const;

export const RR56_RECKONING_MACHINES = [
  { id: 0, name: 'Inverting Shutter', desc: 'A closed reed inlet lifts its opposite shutter: NOT A.' },
  { id: 1, name: 'Three-Way Water Gate', desc: 'Arrange two water inlets to match an OR / AND / XOR truth table.' },
  { id: 2, name: 'Twin Abacus Adder', desc: 'Add two two-bit bead counts; the third bead is the carried bit.' },
  { id: 3, name: 'Eight-Address Decoder', desc: 'Encode three switches into one of eight addressed lamps.' },
  { id: 4, name: 'Set-and-Release Latch', desc: 'Set, release, or hold a memory catch through five successive beats.' },
  { id: 5, name: 'Single-Reed Courier', desc: 'Transmit five sequential on/off pulses along one reed channel.' },
  { id: 6, name: 'Connected Mosaic', desc: 'Flood the connected painted stones without crossing the stone partition.' },
  { id: 7, name: 'Watchman Decoy', desc: 'Choose a false lantern and predict a watchman moving one step at a time.' },
] as const;

export const RR56_GATE_NAMES = ['Word', 'Seal', 'Witness', 'Route', 'Bishop', 'Tongue', 'Custody'] as const;
export const RR56_WEIGHT_NAMES = ['Copper', 'Bread', 'Rope', 'Witness Fee', 'Toll', 'Silver', 'Grain'] as const;

export const RR56_SEVEN_GATES_NPCS: Record<string, { name: string; color: number; quote: string; merchant?: boolean }> = {
  rustam: { name: 'Rustam ibn Farrokh', color: 0x8a6a4a, quote: 'Every caravan weighs lighter than it should, yet every debt grows heavier.', merchant: true },
  courier: { name: 'Barhad the Wounded Courier', color: 0x5a493c, quote: 'They cut me down before the gate, not for silver, but for the names.' },
  faridun: { name: 'Faridun the Coin-Tester', color: 0x827049, quote: 'Coins can be shaved and weights hollowed, but balance leaves marks.' },
  porter: { name: 'Debt-Bound Porter', color: 0x645748, quote: 'Do not enter the weight room, for Qutayba says the scales are blessed.' },
  qadi: { name: 'Qadi Yusuf al-Samarqandi', color: 0x526487, quote: 'Bring me proof, not anger, for the law requires witness and measure together.' },
  mariam: { name: 'Mariam brāt Narsai', color: 0x536fa1, quote: 'The seal was opened and pressed again; the hand that used it was not honest.' },
  sanam: { name: 'Sanam the Herbalist', color: 0x607c62, quote: 'Clean herbs and bandages are scarce; take only what you can carry.', merchant: true },
  kamal: { name: 'Vizier Kamal', color: 0x967046, quote: 'The Gilded Scale Stall sells dignity, so of course its prices are high.', merchant: true },
  ahmad: { name: 'Ahmad ibn Rustam al-Marwazi', color: 0x58718f, quote: 'Mark the sky before you trust the sand; routes lie, stars rarely do.' },
  darya: { name: 'Darya bint Rustam al-Sirafiyya', color: 0x9464b0, quote: 'Harbor dates, moon phases and caravan departures must agree.' },
};

export const RR56_SEVEN_GATES_WARES: Record<string, { name: string; price: number; description: string; kind: 'water' | 'bandage' | 'jar' | 'medicine' }> = {
  water_skin: { name: 'Water Skin', price: 10, description: 'Adds one water ration to the Caravan Ledger.', kind: 'water' },
  bandage_roll: { name: 'Bandage Roll', price: 8, description: 'One bandage; restores 25 HP in the Inquiry.', kind: 'bandage' },
  medicine_jar: { name: 'Empty Medicine Jar', price: 15, description: 'Required container for a medicine bundle.', kind: 'jar' },
  medicine_bundle: { name: 'Medicine Bundle', price: 20, description: 'Requires one empty jar; adds one medicine ration.', kind: 'medicine' },
};

export const RR56_SEVEN_GATES_SHOPS: Record<string, ReadonlyArray<string>> = {
  rustam: ['water_skin', 'bandage_roll'],
  sanam: ['medicine_jar', 'medicine_bundle'],
  kamal: ['water_skin'],
};

export const RR56_RANKS: ReadonlyArray<[string, number]> = [
  ['Apprentice', 0],
  ['Pack-Driver', 15],
  ['Factor', 45],
  ['Guildsman', 90],
  ['Caravan Master', 150],
  ['Silk Syndicate', 230],
  ['Caravan Sovereign', 340],
];

// ---- UP56 Road Time Helpers ----
export function phaseNameAtHour(h: number): 'dawn' | 'day' | 'dusk' | 'night' {
  const hr = ((h % 24) + 24) % 24;
  if (hr >= 5 && hr < 8) return 'dawn';
  if (hr >= 8 && hr < 17) return 'day';
  if (hr >= 17 && hr < 20) return 'dusk';
  return 'night';
}

export function formatRoadClock(h: number): string {
  const m = Math.floor((((h % 24) + 24) % 24) * 60) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

export function rankForScore(score: number): string {
  let out = RR56_RANKS[0][0];
  for (const [label, threshold] of RR56_RANKS) {
    if (score >= threshold) out = label;
  }
  return out;
}

export function computeRoadTimeTone(
  hour: number,
  weather: string,
  outdoors: boolean,
  toneStrength = 0.65,
): { c: [number, number, number]; a: number } {
  if (!outdoors) return { c: [0, 0, 0], a: 0 };
  const h = ((hour % 24) + 24) % 24;
  let c: [number, number, number] = [0, 0, 0];
  let baseA = 0;
  if (h >= 5 && h < 8) {
    const t = (h - 5) / 3;
    c = [Math.round(255 - t * 35), Math.round(145 + t * 50), Math.round(90 + t * 65)];
    baseA = 0.22 * (1 - t);
  } else if (h >= 8 && h < 17) {
    c = [255, 240, 210];
    baseA = 0.02;
  } else if (h >= 17 && h < 20) {
    const t = (h - 17) / 3;
    c = [Math.round(240 - t * 185), Math.round(115 - t * 65), Math.round(70 + t * 30)];
    baseA = 0.14 + t * 0.24;
  } else {
    c = [14, 24, 52];
    baseA = 0.42;
  }
  if (weather === 'storm' || weather === 'ash') {
    c = [Math.round(c[0] * 0.6 + 22), Math.round(c[1] * 0.6 + 24), Math.round(c[2] * 0.65 + 34)];
    baseA = Math.max(baseA, 0.28);
  }
  return { c, a: Math.max(0, Math.min(0.95, baseA * toneStrength)) };
}

export function fnvDigest(str: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

// ---- Blender-Style 3D Mesh Workshop / Forge Blueprint (RR24 / RR40 / RR_MESH_V1) ----

export interface V56MeshFitting {
  id: string;
  label: string;
  shape: 'guard' | 'ring' | 'rivet' | 'finial';
  pos: [number, number, number];
  scale: [number, number, number];
  color: string;
}

export interface V56Keyframe {
  frame: number;
  rotY: number;
  scaleY: number;
}

export interface V56MeshBlueprint {
  version: 'RR_MESH_V1';
  name: string;
  slot: V56GearSlot;
  kind: V56StudioKind;
  workshopIndex: number;
  vertices: number[];
  indices: number[];
  color: string;
  rough: number;
  metal: number;
  rotY: number;
  posXYZ?: [number, number, number];
  scaleXYZ: [number, number, number];
  fittings: V56MeshFitting[];
  keys: V56Keyframe[];
  modelSteps: number;
  materialSteps: number;
  modelKinds: string[];
  selectMode: V56SelectMode;
}

export const RR30_SLUICE_ORDER = [1, 0, 2] as const;
export const RR30_SLUICE_VALVES = [
  'Left Valve (Tally II)',
  'Middle Valve (Tally I)',
  'Right Valve (Tally III)',
] as const;

export interface ActiveV56Puzzle {
  propId: string;
  title: string;
  elementIdx: number;
  elementName: string;
  prompt: string;
  hint: string;
  steps: string[];
  displayOrder: number[];
  entered: number[];
  targetOrder?: readonly number[];
}

export interface V56GearItem {
  id: string;
  slot: V56GearSlot;
  name: string;
  rank: number;
  power: number;
  maker: V56StudioKind | string;
  discipline: number;
  craftsmanship: number;
  level: number;
  element: string;
  materialColor: string;
  faces: number;
  vertices: number;
  blueprint: V56MeshBlueprint | null;
}

export interface V56ForgeCycle {
  stage: 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0:ore, 1:hearth, 2:bellows, 3:tongs, 4:hammer, 5:quench, 6:ready
  bellows: number;
  hammer: number;
}

export interface V56DialogueState {
  speaker: string;
  role: string;
  text: string;
  choices: Array<{ label: string; actionId: string }>;
}

export interface V56InquiryCombatState {
  active: boolean;
  turn: number;
  actor: 'yohannan' | 'mariam' | 'enemy';
  queue: Array<'yohannan' | 'mariam' | 'enemy'>;
  enemy: { name: string; hp: number; maxHp: number; atk: number; def: number; spd: number };
  members: {
    mariam: { name: string; hp: number; maxHp: number; mp: number; maxMp: number; atk: number; def: number; spd: number; guard: boolean };
    yohannan: { name: string; hp: number; maxHp: number; mp: number; maxMp: number; atk: number; def: number; spd: number; guard: boolean };
  };
  log: string[];
}

export type V56ConsumableItemKind = 'tonic' | 'arrows' | 'bombs' | 'satchel' | 'caravan_seal';

export const RR56_CONSUMABLE_ITEMS: Record<
  V56ConsumableItemKind,
  { label: string; cost: number; desc: string; studio: V56StudioKind }
> = {
  tonic: { label: 'Apothecary Tonic Pouch', cost: 16, desc: '+2 Healing Tonics [C] & +8 tonic potency per rank', studio: 'workshop' },
  arrows: { label: 'Fletched Silk Quiver', cost: 14, desc: '+10 Arrows [F] & +2 bow edge per rank', studio: 'forge' },
  bombs: { label: 'Masonry Blasting Charge', cost: 20, desc: '+2 Blasting Bombs [K] & wider breach', studio: 'forge' },
  satchel: { label: 'Reinforced Caravan Satchel', cost: 28, desc: '+15 Max HP permanently & +1 Tonic', studio: 'workshop' },
  caravan_seal: { label: 'Guild Charter Assay Seal', cost: 30, desc: '+15% trade profit & +25 score rank', studio: 'workshop' },
};

export interface V56GameState {
  char: number;
  act: number;
  lvl: number;
  area: V56AreaId;
  phase: number; // 0=garrison training, 1=first act/expedition, 2=veil trial, 3=main campaign
  health: number;
  maxHealth: number;
  currency: number; // dirham
  veil: boolean;
  workshop: number; // 0..11
  supply: Record<V56MaterialKey, number>;
  marketStock: Record<string, number>;
  gear: Partial<Record<V56GearSlot, string>>; // slot -> item id
  items: V56GearItem[];
  consignment: V56GearItem[];
  lessons: Partial<Record<V56LessonKey, boolean>>;
  completed: Record<string, boolean>;
  cleared: Record<string, boolean>;
  guildJobs: { workshop: number; forge: number };
  aeon: {
    unlocked: number[];
    selected: number;
    resonance: number;
    cooldown: number;
    activeUntil: number;
    customName: string;
  };
  ammo: number;
  charges: number; // herbal charges (C)
  bombs: number; // blasting charges (K)
  supplyTiers: Record<V56ConsumableItemKind, number>;
  guideUses: Record<string, number>;
  roadTime: {
    hour: number;
    dayLengthSec: number;
    toneStrength: number;
    clockEnabled: boolean;
    weather: string;
  };
  forge: V56ForgeCycle;
  rr32Witnesses: Record<number, boolean>;
  rr32SideComplete: Record<number, boolean>;
  rr32SecretRelics: Record<number, boolean>;
  rr33FerryDone: boolean;
  rr33CarryFlame: boolean;
  rr33CarryLens: boolean;
  rr34RelayTime: number;
  rr34RelayWon: boolean;
  rr34WindProgress: number;
  rr35TribunalStep: number;
  rr35GroveHits: number;
  rr35Insulated: boolean;
  rr35Folio: boolean;
  rr35Brass: boolean;
  rr35DuelActive: boolean;
  rr36HoistRange: 'near' | 'far';
  rr36Copper: boolean;
  rr36Glass: boolean;
  rr36Fracture: boolean;
  rr37Finished: boolean;
  rr38Captures: Record<number, boolean>;
  rr38Memorials: Record<number, boolean>;
  rr38Duels: Record<number, boolean>;
  rr38ContractPaid: number;
  rr38ChorusMode: 'accord' | 'mend' | 'strike';
  rr38CaptureKit: boolean;
  rr38CaptureMode: boolean;
  rr38RouteToken: boolean;
  rr42Solved: Record<string, boolean>;
  rr46: {
    coins: { copper: number; silver: number; gold: number };
    ledger: { water: number; medicine: number; bandage: number; jars: number };
    trust: { rustam: number; sanam: number; kamal: number; road: number };
    talked: Record<string, boolean>;
    tested: string[];
    marked: boolean;
    qutayba: boolean;
    honestScaleToken: boolean;
    balanced: boolean;
    reformed: boolean;
    lamps: number;
    inkSeal: boolean;
  };
  rr48Nodes: Record<string, { hits: number; broken: boolean; shaken: boolean }>;
  rr51Cloister: Record<number, { placed: Array<number | null>; solved: boolean }>;
  rr52Frontier: Record<number, { inspected: string[]; claimed: boolean }>;
  rr53Interiors: Record<number, { inspected: boolean; carry: boolean; installed: boolean; lever: boolean; optionalClue: boolean; optionalOpened: boolean; claimed: boolean; optionalClaimed: boolean }>;
  activeBlueprint: V56MeshBlueprint | null;
  activePuzzle: ActiveV56Puzzle | null;
  dialogue: V56DialogueState | null;
  inquiry: V56InquiryCombatState | null;
  lastNotice: string;
}

export type V56CrossRealmTarget = 'minecraft_hub' | 'relic_roads' | 'merchants_journey';

export interface V56Prop {
  id: string;
  x: number;
  z: number;
  label: string;
  kind:
    | 'portal'
    | 'quest'
    | 'puzzle'
    | 'market'
    | 'shrine'
    | 'cache'
    | 'salvage'
    | 'npc'
    | 'bench'
    | 'waystone'
    | 'training'
    | 'witness'
    | 'cloister_pedestal';
  targetArea?: V56AreaId;
  crossRealmTarget?: V56CrossRealmTarget;
  color: number;
  completed?: boolean;
  npcId?: string;
}

export interface V56Enemy {
  id: string;
  name: string;
  archetype: 'pursuer' | 'kiter' | 'charger' | 'guardian';
  x: number;
  z: number;
  vx: number;
  vz: number;
  hp: number;
  maxHp: number;
  damage: number;
  shielded: boolean;
  boss: boolean;
  windupTimer: number;
  cooldownTimer: number;
  hitFlash: number;
  koTimer: number;
  color: number;
}

export interface V56EcologyNode {
  id: string;
  type: 'tree' | 'grass' | 'bush' | 'ore' | 'barrel' | 'crate' | 'shallow' | 'deepwater' | 'secret';
  x: number;
  z: number;
  hits: number;
  maxHits: number;
  broken: boolean;
}

export interface V56Drop {
  id: string;
  x: number;
  z: number;
  label: string;
  kind: 'material' | 'dirham' | 'ammo' | 'charge';
  mat?: V56MaterialKey;
  amount: number;
  collected: boolean;
}

export interface V56Projectile {
  id: string;
  x: number;
  z: number;
  vx: number;
  vz: number;
  life: number;
  damage: number;
  fromEnemy: boolean;
}

export interface V56SimRuntime {
  playerX: number;
  playerY: number;
  playerZ: number;
  playerYaw: number;
  playerVx: number;
  playerVy: number;
  playerVz: number;
  diveDepth: number;
  breath: number;
  hitstop: number;
  shakeTrauma: number;
  attackCooldown: number;
  bowCooldown: number;
  guideFlash: number;
  carryId: string | null;
  zLockId: string | null;
  nearbyIndex: number;
  nearbyId: string | null;
  escapeTimer: number;
  escapeActive: boolean;
  relayTimer: number;
  relayActive: boolean;
  score: number;
  distanceTraveled: number;
  props: V56Prop[];
  enemies: V56Enemy[];
  ecology: V56EcologyNode[];
  drops: V56Drop[];
  projectiles: V56Projectile[];
  paused: boolean;
  status: 'title' | 'playing' | 'paused' | 'gameover';
}

export interface V56InputState {
  moveX: number;
  moveZ: number;
  turn: number;
  jumpPressed?: boolean;
  swordPressed?: boolean;
  bowPressed?: boolean;
  interactPressed?: boolean;
  liftPressed?: boolean;
  blastPressed?: boolean;
  divePressed?: boolean;
  healPressed?: boolean;
  veilPressed?: boolean;
  guidePressed?: boolean;
  zLockPressed?: boolean;
  cycleNearbyPressed?: boolean;
  aeonPressed?: boolean;
  tahirPressed?: boolean;
}

// ---- Geometry Helpers for 3D Mesh Workshop / Forge ----

function buildBoxGeometryArrays(w: number, h: number, d: number): { vertices: number[]; indices: number[] } {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const hd = d * 0.5;
  const vertices = [
    -hw, -hh, -hd,
     hw, -hh, -hd,
     hw,  hh, -hd,
    -hw,  hh, -hd,
    -hw, -hh,  hd,
     hw, -hh,  hd,
     hw,  hh,  hd,
    -hw,  hh,  hd,
  ];
  const indices = [
    0, 2, 1, 0, 3, 2,
    4, 5, 6, 4, 6, 7,
    0, 1, 5, 0, 5, 4,
    2, 3, 7, 2, 7, 6,
    0, 7, 3, 0, 4, 7,
    1, 2, 6, 1, 6, 5,
  ];
  return { vertices, indices };
}

export function createInitialV56Blueprint(
  slot: V56GearSlot,
  kind: V56StudioKind,
  workshopIndex: number,
): V56MeshBlueprint {
  const dims: Record<V56GearSlot, [number, number, number]> = {
    sword: [0.22, 1.85, 0.08],
    bow: [0.24, 1.65, 0.45],
    armor: [1.05, 1.25, 0.58],
    tool: [0.42, 0.95, 0.35],
    accessory: [0.68, 0.68, 0.18],
    supply: [0.62, 0.52, 0.44],
  };
  const [w, h, d] = dims[slot];
  const { vertices, indices } = buildBoxGeometryArrays(w, h, d);
  const artisan = RR56_ARTISANS[workshopIndex % RR56_ARTISANS.length];
  return {
    version: 'RR_MESH_V1',
    name: `${artisan.city} Handcrafted ${slot}`,
    slot,
    kind,
    workshopIndex: artisan.index,
    vertices,
    indices,
    color: kind === 'forge' ? '#bc8b52' : '#6b8f91',
    rough: kind === 'forge' ? 0.35 : 0.62,
    metal: kind === 'forge' ? 0.68 : 0.22,
    rotY: 0,
    posXYZ: [0, 0, 0],
    scaleXYZ: [1, 1, 1],
    fittings: [],
    keys: [{ frame: 0, rotY: 0, scaleY: 1 }],
    modelSteps: 0,
    materialSteps: 0,
    modelKinds: [],
    selectMode: 'object',
  };
}

export function applyV56MeshOp(bp: V56MeshBlueprint, op: V56MeshOp, brushRadius = 0.55): V56MeshBlueprint {
  const rFactor = Math.max(0.15, Math.min(1.3, brushRadius));
  const next: V56MeshBlueprint = {
    ...bp,
    vertices: [...bp.vertices],
    indices: [...bp.indices],
    scaleXYZ: [...bp.scaleXYZ] as [number, number, number],
    fittings: bp.fittings.map((f) => ({ ...f, pos: [...f.pos] as [number, number, number], scale: [...f.scale] as [number, number, number] })),
    keys: bp.keys.map((k) => ({ ...k })),
    modelKinds: [...bp.modelKinds],
  };

  if (op === 'extrude') {
    // Expand upper vertices & append an extruded crown cap if under cap
    const count = next.vertices.length / 3;
    for (let i = 0; i < count; i++) {
      if (next.vertices[i * 3 + 1] > 0) {
        next.vertices[i * 3 + 1] += 0.14;
      }
    }
    const baseIdx = count;
    if (baseIdx + 4 <= 30000) {
      next.vertices.push(-0.14, 0.95, -0.14, 0.14, 0.95, -0.14, 0.14, 0.95, 0.14, -0.14, 0.95, 0.14);
      next.indices.push(baseIdx, baseIdx + 1, baseIdx + 2, baseIdx, baseIdx + 2, baseIdx + 3);
    }
  } else if (op === 'inset') {
    const count = next.vertices.length / 3;
    for (let i = 0; i < count; i++) {
      next.vertices[i * 3] *= 0.92;
      next.vertices[i * 3 + 2] *= 0.92;
    }
  } else if (op === 'bevel') {
    const count = next.vertices.length / 3;
    for (let i = 0; i < count; i++) {
      const vx = next.vertices[i * 3];
      const vy = next.vertices[i * 3 + 1];
      const vz = next.vertices[i * 3 + 2];
      const chamfer = Math.abs(vy) > 0.35 ? 0.9 : 0.95;
      next.vertices[i * 3] = Number((vx * chamfer).toFixed(4));
      next.vertices[i * 3 + 1] = Number((vy * (vy > 0 ? 0.96 : 0.98)).toFixed(4));
      next.vertices[i * 3 + 2] = Number((vz * chamfer).toFixed(4));
    }
  } else if (op === 'subdivide') {
    const triCount = Math.floor(next.indices.length / 3);
    if (next.vertices.length / 3 + triCount * 3 <= 30000) {
      const newIndices: number[] = [];
      for (let t = 0; t < triCount; t++) {
        const i0 = next.indices[t * 3];
        const i1 = next.indices[t * 3 + 1];
        const i2 = next.indices[t * 3 + 2];
        const mx01 = (next.vertices[i0 * 3] + next.vertices[i1 * 3]) * 0.5;
        const my01 = (next.vertices[i0 * 3 + 1] + next.vertices[i1 * 3 + 1]) * 0.5;
        const mz01 = (next.vertices[i0 * 3 + 2] + next.vertices[i1 * 3 + 2]) * 0.5;
        const mIdx = next.vertices.length / 3;
        next.vertices.push(mx01, my01, mz01);
        newIndices.push(i0, mIdx, i2, mIdx, i1, i2);
      }
      next.indices = newIndices;
    }
  } else if (op === 'smooth') {
    const count = next.vertices.length / 3;
    for (let i = 0; i < count; i++) {
      next.vertices[i * 3] = Number((next.vertices[i * 3] * 0.94).toFixed(4));
      next.vertices[i * 3 + 1] = Number((next.vertices[i * 3 + 1] * 0.97).toFixed(4));
    }
  } else if (op === 'sculpt_inflate') {
    const count = next.vertices.length / 3;
    const inflateMult = 1 + 0.12 * rFactor;
    for (let i = 0; i < count; i++) {
      next.vertices[i * 3] *= inflateMult;
      next.vertices[i * 3 + 2] *= inflateMult;
    }
  } else if (op === 'sculpt_pinch') {
    const count = next.vertices.length / 3;
    const pinchMult = Math.max(0.72, 1 - 0.18 * rFactor);
    const band = Math.max(0.25, 0.72 * rFactor);
    for (let i = 0; i < count; i++) {
      if (Math.abs(next.vertices[i * 3 + 1]) < band) {
        next.vertices[i * 3] *= pinchMult;
        next.vertices[i * 3 + 2] *= pinchMult;
      }
    }
  } else if (op === 'translate') {
    const count = next.vertices.length / 3;
    for (let i = 0; i < count; i++) {
      next.vertices[i * 3 + 1] += 0.05;
    }
  } else if (op === 'rotate') {
    next.rotY = Number((next.rotY + Math.PI / 6).toFixed(4));
  } else if (op === 'scale') {
    next.scaleXYZ[1] = Number(Math.min(1.6, next.scaleXYZ[1] * 1.08).toFixed(4));
  } else if (op === 'optimize') {
    // Deduplicate identical vertices while keeping triangle indices valid
    const map = new Map<string, number>();
    const newVerts: number[] = [];
    const newIdx: number[] = [];
    for (let i = 0; i < next.indices.length; i++) {
      const oldI = next.indices[i];
      const x = next.vertices[oldI * 3];
      const y = next.vertices[oldI * 3 + 1];
      const z = next.vertices[oldI * 3 + 2];
      const k = `${x.toFixed(4)}|${y.toFixed(4)}|${z.toFixed(4)}`;
      let mapped = map.get(k);
      if (mapped === undefined) {
        mapped = newVerts.length / 3;
        map.set(k, mapped);
        newVerts.push(x, y, z);
      }
      newIdx.push(mapped);
    }
    next.vertices = newVerts;
    next.indices = newIdx;
  } else if (op === 'add_fitting') {
    if (next.fittings.length < 8) {
      const idx = next.fittings.length;
      const shapes: V56MeshFitting['shape'][] = ['guard', 'ring', 'rivet', 'finial'];
      next.fittings.push({
        id: `fit_${idx}`,
        label: `Guild Fitting ${idx + 1}`,
        shape: shapes[idx % shapes.length],
        pos: [((idx % 2) * 2 - 1) * 0.22, -0.15 + idx * 0.14, 0.12],
        scale: [0.35, 0.18, 0.35],
        color: '#d6b67b',
      });
    }
  }

  next.modelSteps += 1;
  if (!next.modelKinds.includes(op)) {
    next.modelKinds.push(op);
  }
  return next;
}

export function setV56MeshMaterial(
  bp: V56MeshBlueprint,
  color: string,
  rough = bp.rough,
  metal = bp.metal,
): V56MeshBlueprint {
  const changed = bp.color.toLowerCase() !== color.toLowerCase() || Math.abs(bp.rough - rough) > 0.02 || Math.abs(bp.metal - metal) > 0.02;
  return {
    ...bp,
    color,
    rough: Math.max(0.07, Math.min(1, rough)),
    metal: Math.max(0, Math.min(1, metal)),
    materialSteps: bp.materialSteps + (changed ? 1 : 0),
  };
}

export function addV56Keyframe(bp: V56MeshBlueprint, frame: number): V56MeshBlueprint {
  const clamped = Math.max(0, Math.min(120, Math.round(frame)));
  const existing = bp.keys.filter((k) => k.frame !== clamped);
  existing.push({ frame: clamped, rotY: bp.rotY, scaleY: bp.scaleXYZ[1] });
  existing.sort((a, b) => a.frame - b.frame);
  return { ...bp, keys: existing };
}

export function addV56Primitive(
  bp: V56MeshBlueprint,
  prim: 'cube' | 'sphere' | 'cone' | 'torus' | 'prism',
): V56MeshBlueprint {
  const next: V56MeshBlueprint = {
    ...bp,
    vertices: [...bp.vertices],
    indices: [...bp.indices],
    scaleXYZ: [...bp.scaleXYZ] as [number, number, number],
    posXYZ: bp.posXYZ ? [...bp.posXYZ] as [number, number, number] : [0, 0, 0],
    fittings: bp.fittings.map((f) => ({ ...f, pos: [...f.pos] as [number, number, number], scale: [...f.scale] as [number, number, number] })),
    keys: bp.keys.map((k) => ({ ...k })),
    modelKinds: [...bp.modelKinds],
  };
  const baseV = next.vertices.length / 3;
  if (baseV + 24 <= 30000) {
    const oy = 0.32 + (next.modelSteps % 4) * 0.14;
    if (prim === 'cone' || prim === 'prism') {
      const sides = prim === 'prism' ? 3 : 5;
      const r = 0.26;
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2;
        next.vertices.push(Math.cos(a) * r, oy - 0.18, Math.sin(a) * r);
      }
      next.vertices.push(0, oy + 0.34, 0);
      const apex = baseV + sides;
      for (let i = 0; i < sides; i++) {
        next.indices.push(baseV + i, baseV + ((i + 1) % sides), apex);
      }
    } else if (prim === 'sphere' || prim === 'torus') {
      const segs = 6;
      const r = prim === 'torus' ? 0.34 : 0.24;
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        next.vertices.push(Math.cos(a) * r, oy, Math.sin(a) * r);
      }
      next.vertices.push(0, oy + (prim === 'torus' ? 0.08 : 0.24), 0, 0, oy - 0.2, 0);
      const top = baseV + segs;
      const bot = baseV + segs + 1;
      for (let i = 0; i < segs; i++) {
        const n = (i + 1) % segs;
        next.indices.push(baseV + i, baseV + n, top, baseV + n, baseV + i, bot);
      }
    } else {
      const { vertices, indices } = buildBoxGeometryArrays(0.32, 0.32, 0.32);
      for (let i = 0; i < vertices.length; i += 3) {
        next.vertices.push(vertices[i], vertices[i + 1] + oy, vertices[i + 2]);
      }
      for (const idx of indices) next.indices.push(baseV + idx);
    }
  }
  next.modelSteps += 1;
  const tag = `prim_${prim}`;
  if (!next.modelKinds.includes(tag)) next.modelKinds.push(tag);
  return next;
}

export function setV56BlueprintTransform(
  bp: V56MeshBlueprint,
  updates: { posXYZ?: [number, number, number]; rotY?: number; scaleXYZ?: [number, number, number] },
): V56MeshBlueprint {
  return {
    ...bp,
    posXYZ: updates.posXYZ ? [...updates.posXYZ] as [number, number, number] : bp.posXYZ ?? [0, 0, 0],
    rotY: updates.rotY !== undefined ? Number(updates.rotY.toFixed(4)) : bp.rotY,
    scaleXYZ: updates.scaleXYZ ? [...updates.scaleXYZ] as [number, number, number] : [...bp.scaleXYZ] as [number, number, number],
  };
}

export function exportV56MeshJson(bp: V56MeshBlueprint): string {
  return JSON.stringify(bp, null, 2);
}

export function importV56MeshJson(raw: string): V56MeshBlueprint | null {
  try {
    const parsed = JSON.parse(raw) as Partial<V56MeshBlueprint>;
    if (
      parsed.version !== 'RR_MESH_V1' ||
      !Array.isArray(parsed.vertices) ||
      !Array.isArray(parsed.indices) ||
      parsed.vertices.length < 9 ||
      parsed.vertices.length > 90000
    ) {
      return null;
    }
    const slot: V56GearSlot = RR56_GEAR_SLOTS.includes(parsed.slot as V56GearSlot)
      ? (parsed.slot as V56GearSlot)
      : 'sword';
    return {
      version: 'RR_MESH_V1',
      name: String(parsed.name || 'Imported Guild Mesh').slice(0, 80),
      slot,
      kind: parsed.kind === 'forge' ? 'forge' : 'workshop',
      workshopIndex: Number.isInteger(parsed.workshopIndex) ? Math.max(0, Math.min(11, parsed.workshopIndex!)) : 0,
      vertices: parsed.vertices.map((n) => Number(n) || 0),
      indices: parsed.indices.map((n) => Math.max(0, Math.floor(Number(n) || 0))),
      color: typeof parsed.color === 'string' ? parsed.color : '#bc8b52',
      rough: typeof parsed.rough === 'number' ? parsed.rough : 0.45,
      metal: typeof parsed.metal === 'number' ? parsed.metal : 0.4,
      rotY: typeof parsed.rotY === 'number' ? parsed.rotY : 0,
      scaleXYZ: Array.isArray(parsed.scaleXYZ) && parsed.scaleXYZ.length === 3 ? [parsed.scaleXYZ[0], parsed.scaleXYZ[1], parsed.scaleXYZ[2]] : [1, 1, 1],
      fittings: Array.isArray(parsed.fittings) ? parsed.fittings.slice(0, 8) : [],
      keys: Array.isArray(parsed.keys) ? parsed.keys : [{ frame: 0, rotY: 0, scaleY: 1 }],
      modelSteps: Number(parsed.modelSteps) || 1,
      materialSteps: Number(parsed.materialSteps) || 1,
      modelKinds: Array.isArray(parsed.modelKinds) ? parsed.modelKinds : ['import'],
      selectMode: parsed.selectMode || 'object',
    };
  } catch {
    return null;
  }
}

export function getMasteryStageIndex(state: V56GameState, kind: V56StudioKind): number {
  const jobs = state.guildJobs[kind] || 0;
  const victories = Object.keys(state.cleared).length;
  if (jobs >= 14 && victories >= 12) return 4;
  if (jobs >= 10 && victories >= 8) return 3;
  if (jobs >= 7 && victories >= 5) return 2;
  if (jobs >= 3 && victories >= 2) return 1;
  return 0;
}

export function computeCraftMissingRequirements(state: V56GameState, bp: V56MeshBlueprint | null): string[] {
  if (!bp) return ['Open the Atelier or Forge 3D editor.'];
  if (bp.vertices.length / 3 > 30000) {
    return ['Optimize geometry below 30,000 vertices before crafting.'];
  }
  const stage = RR56_MASTERY_STAGES[getMasteryStageIndex(state, bp.kind)];
  const missing: string[] = [];
  if (bp.modelSteps < stage.model) {
    missing.push(`Shape the 3D workpiece ${stage.model - bp.modelSteps} more time(s).`);
  }
  if (bp.materialSteps < stage.material) {
    missing.push(`Change its material/color ${stage.material - bp.materialSteps} more time(s).`);
  }
  if (stage.variety > 0 && bp.modelKinds.length < stage.variety) {
    missing.push(`Use ${stage.variety - bp.modelKinds.length} more distinct modeling techniques.`);
  }
  if (stage.fit > 0 && bp.fittings.length < stage.fit) {
    missing.push(`Add ${stage.fit - bp.fittings.length} physical fitting(s) in Assembly.`);
  }
  if (stage.frames > 0 && bp.keys.length < stage.frames) {
    missing.push('Set at least 2 animation keyframes.');
  }
  return missing;
}

export function computeCraftRecipe(
  state: V56GameState,
  kind: V56StudioKind,
  slot: V56GearSlot,
  upgrade: boolean,
): { gold: number; materials: Partial<Record<V56MaterialKey, number>>; nextRank: number } {
  const currentId = state.gear[slot];
  const currentItem = currentId ? state.items.find((i) => i.id === currentId) : undefined;
  const rank = currentItem?.rank ?? 0;
  const nextRank = upgrade ? rank + 1 : 1;
  const base = RR56_CRAFT_COST[kind][slot];
  const scale = upgrade ? Math.max(1, Math.ceil(nextRank * 0.75)) : 1;
  const materials: Partial<Record<V56MaterialKey, number>> = {};
  for (const [k, v] of Object.entries(base)) {
    materials[k as V56MaterialKey] = Math.ceil((v ?? 1) * scale);
  }
  const gold = 12 + (upgrade ? 12 + rank * 8 : 8) + state.act * 3;
  return { gold, materials, nextRank };
}

export function stepV56ForgeHearth(state: V56GameState, step: 'ore' | 'hearth' | 'bellows' | 'tongs' | 'hammer' | 'quench'): string {
  const stageCfg = RR56_MASTERY_STAGES[getMasteryStageIndex(state, 'forge')];
  const f = state.forge;
  if (step === 'ore' && f.stage === 0) {
    f.stage = 1;
    return 'Ore selected. Place the workpiece into the Hearth.';
  }
  if (step === 'hearth' && f.stage === 1) {
    f.stage = stageCfg.bellows > 0 ? 2 : 3;
    return `Ore heated. Work the Bellows (${stageCfg.bellows} strokes).`;
  }
  if (step === 'bellows' && f.stage === 2) {
    f.bellows += 1;
    if (f.bellows >= stageCfg.bellows) {
      f.stage = 3;
      return 'Crucible temperature reached! Transfer workpiece with Tongs.';
    }
    return `Bellows ${f.bellows}/${stageCfg.bellows}.`;
  }
  if (step === 'tongs' && f.stage === 3) {
    f.stage = 4;
    return `Placed on Anvil. Strike with Hammer (${stageCfg.hammer} blows).`;
  }
  if (step === 'hammer' && f.stage === 4) {
    f.hammer += 1;
    if (f.hammer >= stageCfg.hammer) {
      f.stage = 5;
      return 'Blade & edge drawn! Quench in oil/water trough.';
    }
    return `Hammer blow ${f.hammer}/${stageCfg.hammer}.`;
  }
  if (step === 'quench' && f.stage === 5) {
    f.stage = 6;
    return 'Quenched & tempered! Click CREATE or UPGRADE.';
  }
  return 'Follow the active highlighted Forge Hearth step.';
}

export function craftOrUpgradeV56Gear(
  state: V56GameState,
  action: 'create' | 'upgrade',
  bp: V56MeshBlueprint,
): { ok: boolean; message: string; item?: V56GearItem } {
  const missing = computeCraftMissingRequirements(state, bp);
  if (missing.length > 0) {
    return { ok: false, message: missing[0] };
  }
  if (bp.kind === 'forge' && state.forge.stage !== 6) {
    return { ok: false, message: 'Complete the 6-step Forge Hearth cycle through Quench first.' };
  }
  const slot = bp.slot;
  const equippedId = state.gear[slot];
  const equipped = equippedId ? state.items.find((i) => i.id === equippedId) : undefined;
  const up = action === 'upgrade';
  if (up && !equipped) {
    return { ok: false, message: `Create a ${slot} before upgrading it.` };
  }
  const recipe = computeCraftRecipe(state, bp.kind, slot, up);
  if (state.currency < recipe.gold) {
    return { ok: false, message: `Need ${recipe.gold} dirham (have ${state.currency}).` };
  }
  for (const [m, count] of Object.entries(recipe.materials)) {
    const key = m as V56MaterialKey;
    if ((state.supply[key] || 0) < (count ?? 0)) {
      return { ok: false, message: `Insufficient ${RR56_MATERIALS[key].label}: need ${count}.` };
    }
  }

  state.currency -= recipe.gold;
  for (const [m, count] of Object.entries(recipe.materials)) {
    state.supply[m as V56MaterialKey] -= count ?? 0;
  }

  const craftsmanship = getMasteryStageIndex(state, bp.kind);
  const power =
    recipe.nextRank * 4 +
    Math.min(6, Math.floor(bp.vertices.length / 40)) +
    Math.floor(bp.materialSteps / 2) +
    bp.fittings.length * 2;
  const elem = RR56_ELEMENTS[Math.floor((state.lvl - 1) / 15) % RR56_ELEMENTS.length];

  let outItem: V56GearItem;
  if (up && equipped) {
    equipped.rank = recipe.nextRank;
    equipped.power = Math.max(equipped.power + 3, power);
    equipped.materialColor = bp.color;
    equipped.blueprint = bp;
    equipped.craftsmanship = craftsmanship;
    outItem = equipped;
  } else {
    const id = `rr56_${slot}_${Date.now()}_${state.items.length + 1}`;
    outItem = {
      id,
      slot,
      name: bp.name || `Handcrafted ${slot}`,
      rank: recipe.nextRank,
      power,
      maker: bp.kind,
      discipline: bp.workshopIndex,
      craftsmanship,
      level: state.lvl,
      element: elem,
      materialColor: bp.color,
      faces: Math.floor(bp.indices.length / 3),
      vertices: Math.floor(bp.vertices.length / 3),
      blueprint: bp,
    };
    state.items.push(outItem);
    state.gear[slot] = outItem.id;
  }

  if (slot === 'supply') {
    state.charges += up ? 2 : 1;
    state.lessons.supplyCreate = true;
  }
  if (bp.kind === 'forge') {
    state.forge = { stage: 0, bellows: 0, hammer: 0 };
    state.lessons[up ? 'forgeUpgrade' : 'forgeCreate'] = true;
    if (!up && slot === 'sword') state.lessons.forgedSword = true;
  } else {
    state.lessons[up ? 'atelierUpgrade' : 'atelierCreate'] = true;
  }
  state.lessons.equip = true;
  state.guildJobs[bp.kind] = (state.guildJobs[bp.kind] || 0) + 1;
  state.lastNotice = `${up ? 'Upgraded' : 'Created'} ${outItem.name} (Rank ${outItem.rank}, Power ${outItem.power}).`;
  return { ok: true, message: state.lastNotice, item: outItem };
}

export function getEquippedPower(state: V56GameState, slot: V56GearSlot): number {
  const id = state.gear[slot];
  if (!id) return 0;
  return state.items.find((i) => i.id === id)?.power ?? 0;
}

export function sellV56GearItem(state: V56GameState, itemId: string): { ok: boolean; price: number } {
  if (Object.values(state.gear).includes(itemId)) {
    return { ok: false, price: 0 };
  }
  const idx = state.items.findIndex((i) => i.id === itemId);
  if (idx < 0) return { ok: false, price: 0 };
  const item = state.items[idx];
  const price = 14 + item.rank * 12 + Math.floor(item.power * 1.4);
  state.items.splice(idx, 1);
  state.consignment.push(item);
  state.currency += price;
  state.lessons.sell = true;
  state.lastNotice = `Sold ${item.name} for +${price} dirham (recoverable in Consignment).`;
  return { ok: true, price };
}

export function buybackV56GearItem(state: V56GameState, itemId: string): { ok: boolean; price: number } {
  const idx = state.consignment.findIndex((i) => i.id === itemId);
  if (idx < 0) return { ok: false, price: 0 };
  const item = state.consignment[idx];
  const price = Math.round((14 + item.rank * 12 + Math.floor(item.power * 1.4)) * 1.15);
  if (state.currency < price) return { ok: false, price };
  state.currency -= price;
  state.consignment.splice(idx, 1);
  state.items.push(item);
  state.lastNotice = `Bought back ${item.name} (-${price} dirham).`;
  return { ok: true, price };
}

export function craftOrUpgradeV56ConsumableItem(
  state: V56GameState,
  itemKind: V56ConsumableItemKind,
  bp: V56MeshBlueprint | null,
): { ok: boolean; message: string; newTier: number } {
  if (!bp || bp.modelSteps < 1) {
    return {
      ok: false,
      message: 'Sculpt or modify the 3D workpiece at least once (Extrude, Subdivide, Sculpt, or Blender XR edit) before fabricating supplies.',
      newTier: state.supplyTiers[itemKind] || 0,
    };
  }
  const spec = RR56_CONSUMABLE_ITEMS[itemKind];
  const curTier = state.supplyTiers[itemKind] || 0;
  const cost = spec.cost + curTier * 10;
  if (state.currency < cost) {
    return { ok: false, message: `Need ${cost} dirham to craft/upgrade ${spec.label}.`, newTier: curTier };
  }
  state.currency -= cost;
  const nextTier = curTier + 1;
  state.supplyTiers[itemKind] = nextTier;
  if (itemKind === 'tonic') state.charges += 2;
  else if (itemKind === 'arrows') state.ammo += 10 + curTier * 2;
  else if (itemKind === 'bombs') state.bombs += 2;
  else if (itemKind === 'satchel') {
    state.maxHealth += 15;
    state.health = Math.min(state.maxHealth, state.health + 15);
    state.charges += 1;
  } else if (itemKind === 'caravan_seal') {
    state.lessons.market = true;
  }
  state.lessons.supplyCreate = true;
  state.guildJobs[bp.kind] = (state.guildJobs[bp.kind] || 0) + 1;
  state.lastNotice = `Crafted & upgraded ${spec.label} (Tier ${nextTier}) via ${bp.kind === 'forge' ? 'Forge' : 'Atelier'} 3D blueprint!`;
  return { ok: true, message: state.lastNotice, newTier: nextTier };
}

// ---- House of Reckoning (RR42) Logic Circuits ----

export const rr42CircuitLogic = {
  gate: (name: 'OR' | 'AND' | 'XOR', a: number, b: number): number =>
    name === 'AND' ? a & b : name === 'XOR' ? a ^ b : a | b,
  adder: (a: number, b: number) => ({
    sum: a + b,
    bits: [(a + b) & 1, ((a + b) >> 1) & 1, ((a + b) >> 2) & 1],
    carry: (a + b) >> 2,
  }),
  address: (bits: number): number[] => Array.from({ length: 8 }, (_, i) => Number(i === (bits & 7))),
  latch: (memory: number, command: 'set' | 'reset' | 'hold'): number =>
    command === 'set' ? 1 : command === 'reset' ? 0 : memory,
  transmit: (buffer: number[], bit: number): number[] => [...buffer, bit & 1].slice(-5),
  flood: (rows: string[], index: number): number[] => {
    const x = index % 5;
    const y = Math.floor(index / 5);
    if (rows[y]?.[x] !== '1') return [];
    const visited = new Set<number>([index]);
    const queue = [index];
    for (let n = 0; n < queue.length; n++) {
      const p = queue[n];
      const cx = p % 5;
      const cy = Math.floor(p / 5);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const xx = cx + dx;
        const yy = cy + dy;
        const q = yy * 5 + xx;
        if (xx >= 0 && xx < 5 && yy >= 0 && yy < 5 && rows[yy][xx] === '1' && !visited.has(q)) {
          visited.add(q);
          queue.push(q);
        }
      }
    }
    return [...visited].sort((a, b) => a - b);
  },
  pursue: (guard: { x: number; y: number }, beacon: { x: number; y: number }) => {
    const candidates = [[1, 0], [-1, 0], [0, 1], [0, -1]]
      .map(([dx, dy]) => ({ x: guard.x + dx, y: guard.y + dy }))
      .filter((p) => p.x >= 0 && p.x < 5 && p.y >= 0 && p.y < 5);
    candidates.sort(
      (a, b) =>
        Math.abs(a.x - beacon.x) + Math.abs(a.y - beacon.y) - (Math.abs(b.x - beacon.x) + Math.abs(b.y - beacon.y)),
    );
    return candidates[0];
  },
};

// ---- Initial State & Save Vault (UP55) ----

export function createInitialV56State(): V56GameState {
  return {
    char: 0,
    act: 0,
    lvl: 1,
    area: 'overworld',
    phase: 0,
    health: 100,
    maxHealth: 100,
    currency: 260,
    veil: false,
    workshop: 0,
    supply: { ore: 4, timber: 5, hide: 4, fiber: 5, crystal: 2 },
    marketStock: { salt: 0, silk: 0, paper: 0, turquoise: 0 },
    gear: {},
    items: [],
    consignment: [],
    lessons: {},
    completed: {},
    cleared: {},
    guildJobs: { workshop: 0, forge: 0 },
    aeon: { unlocked: [], selected: 0, resonance: 100, cooldown: 0, activeUntil: 0, customName: '' },
    ammo: 14,
    charges: 2,
    bombs: 4,
    supplyTiers: { tonic: 0, arrows: 0, bombs: 0, satchel: 0, caravan_seal: 0 },
    guideUses: {},
    roadTime: {
      hour: 8.2,
      dayLengthSec: 480,
      toneStrength: 0.65,
      clockEnabled: true,
      weather: 'clear',
    },
    forge: { stage: 0, bellows: 0, hammer: 0 },
    rr32Witnesses: {},
    rr32SideComplete: {},
    rr32SecretRelics: {},
    rr33FerryDone: false,
    rr33CarryFlame: false,
    rr33CarryLens: false,
    rr34RelayTime: 0,
    rr34RelayWon: false,
    rr34WindProgress: 0,
    rr35TribunalStep: 0,
    rr35GroveHits: 0,
    rr35Insulated: false,
    rr35Folio: false,
    rr35Brass: false,
    rr35DuelActive: false,
    rr36HoistRange: 'near',
    rr36Copper: false,
    rr36Glass: false,
    rr36Fracture: false,
    rr37Finished: false,
    rr38Captures: {},
    rr38Memorials: {},
    rr38Duels: {},
    rr38ContractPaid: 0,
    rr38ChorusMode: 'accord',
    rr38CaptureKit: false,
    rr38CaptureMode: false,
    rr38RouteToken: false,
    rr42Solved: {},
    rr46: {
      coins: { copper: 24, silver: 1, gold: 0 },
      ledger: { water: 1, medicine: 1, bandage: 3, jars: 1 },
      trust: { rustam: 50, sanam: 50, kamal: 30, road: 50 },
      talked: {},
      tested: [],
      marked: false,
      qutayba: false,
      honestScaleToken: false,
      balanced: false,
      reformed: false,
      lamps: 0,
      inkSeal: false,
    },
    rr48Nodes: {},
    rr51Cloister: {},
    rr52Frontier: {},
    rr53Interiors: {},
    activeBlueprint: null,
    activePuzzle: null,
    dialogue: null,
    inquiry: null,
    lastNotice: 'Welcome to Kashgar · Relic Roads v56 (Road Time Edition). Press E near objects or open Atlas [M].',
  };
}

export function exportV56SaveVaultBundle(state: V56GameState): string {
  const payload = JSON.stringify(state);
  return JSON.stringify({
    format: 'UP55_RR56_VAULT_V1',
    digest: fnvDigest(payload),
    savedAt: new Date().toISOString(),
    data: state,
  });
}

export function importV56SaveVaultBundle(raw: string): V56GameState | null {
  try {
    const parsed = JSON.parse(raw) as { format?: string; digest?: string; data?: Partial<V56GameState> };
    if (!parsed || parsed.format !== 'UP55_RR56_VAULT_V1' || !parsed.data) return null;
    const base = createInitialV56State();
    const merged: V56GameState = {
      ...base,
      ...parsed.data,
      supply: { ...base.supply, ...(parsed.data.supply || {}) },
      supplyTiers: { ...base.supplyTiers, ...(parsed.data.supplyTiers || {}) },
      aeon: { ...base.aeon, ...(parsed.data.aeon || {}) },
      roadTime: { ...base.roadTime, ...(parsed.data.roadTime || {}) },
      rr46: { ...base.rr46, ...(parsed.data.rr46 || {}) },
    };
    merged.area = 'overworld';
    merged.dialogue = null;
    merged.inquiry = null;
    return merged;
  } catch {
    return null;
  }
}

// ---- Area & Scene Generation ----

export function createInitialV56Runtime(): V56SimRuntime {
  return {
    playerX: 0,
    playerY: 0,
    playerZ: 18,
    playerYaw: Math.PI,
    playerVx: 0,
    playerVy: 0,
    playerVz: 0,
    diveDepth: 0,
    breath: 100,
    hitstop: 0,
    shakeTrauma: 0,
    attackCooldown: 0,
    bowCooldown: 0,
    guideFlash: 0,
    carryId: null,
    zLockId: null,
    nearbyIndex: 0,
    nearbyId: null,
    escapeTimer: 60,
    escapeActive: false,
    relayTimer: 40,
    relayActive: false,
    score: 0,
    distanceTraveled: 0,
    props: [],
    enemies: [],
    ecology: [],
    drops: [],
    projectiles: [],
    paused: false,
    status: 'playing',
  };
}

export function populateV56Scene(state: V56GameState, sim: V56SimRuntime): void {
  sim.props = [];
  sim.enemies = [];
  sim.ecology = [];
  sim.drops = [];
  sim.projectiles = [];
  sim.carryId = null;
  sim.zLockId = null;

  const lv = state.lvl;
  const act = state.act;
  const area = state.area;

  const addProp = (prop: V56Prop) => {
    sim.props.push({ ...prop, completed: !!state.completed[prop.id] });
  };
  const addEnemy = (
    id: string,
    name: string,
    x: number,
    z: number,
    archetype: V56Enemy['archetype'],
    hpScale = 1,
    boss = false,
  ) => {
    if (state.cleared[id]) return;
    const baseHp = Math.round((36 + lv * 1.35) * hpScale);
    sim.enemies.push({
      id,
      name,
      archetype,
      x,
      z,
      vx: 0,
      vz: 0,
      hp: baseHp,
      maxHp: baseHp,
      damage: 7 + Math.floor(lv / 10) + (boss ? 6 : 0),
      shielded: boss && !state.completed[`temple_unlock_${lv}`] && area === 'temple',
      boss,
      windupTimer: 0,
      cooldownTimer: 0.9,
      hitFlash: 0,
      koTimer: 0,
      color: boss ? 0x6b2f52 : archetype === 'kiter' ? 0x3b6e78 : archetype === 'charger' ? 0x85492c : 0x5c4760,
    });
  };
  const addEco = (id: string, type: V56EcologyNode['type'], x: number, z: number) => {
    const saved = state.rr48Nodes[id];
    const maxHits = type === 'tree' ? 3 : type === 'ore' ? 2 : 1;
    sim.ecology.push({
      id,
      type,
      x,
      z,
      hits: saved?.hits || 0,
      maxHits,
      broken: !!saved?.broken,
    });
  };

  if (area === 'overworld') {
    sim.playerX = 0;
    sim.playerZ = 18;
    sim.playerYaw = Math.PI;
    // Key portals across the Silk Road overworld
    addProp({ id: 'enter_dungeon', x: 0, z: -28, label: 'Enter Regional Dungeon Tunnel', kind: 'portal', targetArea: 'dungeon', color: 0xe69850 });
    addProp({ id: 'enter_forge', x: 24, z: -24, label: 'Enter Historical Forge', kind: 'portal', targetArea: 'forge', color: 0xff8f4d });
    addProp({ id: 'enter_workshop', x: -24, z: -24, label: 'Enter Artisan Atelier (12 Guilds)', kind: 'portal', targetArea: 'workshop', color: 0x72c2d9 });
    addProp({ id: 'enter_cloister', x: 0, z: 32, label: `Enter Waymark Cloister · ${RR56_CLOISTER_TITLES[act]}`, kind: 'portal', targetArea: 'rr51_cloister', color: 0xe7bb74 });
    addProp({ id: 'enter_frontier', x: 16, z: 34, label: `Enter Frontier · ${RR56_FRONTIER_LANDSCAPES[act].name}`, kind: 'portal', targetArea: 'rr52_frontier', color: 0x8fd49c });
    addProp({ id: 'enter_interior', x: -16, z: 34, label: `Enter Interior · ${RR56_INTERIORS[act].title}`, kind: 'portal', targetArea: 'rr53_interiors', color: 0x9cbbdc });
    addProp({ id: 'enter_reckoning', x: -12, z: -28, label: 'Enter House of Reckoning (Logic Circuits)', kind: 'portal', targetArea: 'rr42_counting', color: 0xb0d8c0 });
    addProp({ id: 'enter_seven_gates', x: 8, z: 26, label: 'Enter Caravanserai of the Seven Gates', kind: 'portal', targetArea: 'rr46_seven_gates', color: 0xf4c87a });

    // Cross-Realm Overworld Waygates linking v56 -> Hub, Classic Relic Roads & Merchant's Journey
    addProp({ id: 'cross_realm_hub', x: 0, z: 42, label: 'Cross-Realm Waygate: MC Overworld Hub', kind: 'portal', crossRealmTarget: 'minecraft_hub', color: 0x5ad17a });
    addProp({ id: 'cross_realm_classic', x: -42, z: 0, label: 'Cross-Realm Waygate: Classic Relic Roads', kind: 'portal', crossRealmTarget: 'relic_roads', color: 0xd9a256 });
    addProp({ id: 'cross_realm_merchants', x: 42, z: 0, label: "Cross-Realm Waygate: Merchant's Journey", kind: 'portal', crossRealmTarget: 'merchants_journey', color: 0xf5b84b });

    // Regional story portals & overworld chapter stations (RR33 / RR34 / RR35 / RR36 / RR37 / RR38)
    if (lv === 16) {
      addProp({ id: 'enter_jade_ferry', x: -14, z: 0, label: 'Board Khotan Jade Ferry', kind: 'portal', targetArea: 'jade_ferry', color: 0x74cae3 });
      addProp({ id: 'rr33_escort_16', x: -20, z: 12, label: 'Meet the Khotan Road Captain', kind: 'quest', color: 0xc6d5a5 });
      addProp({ id: 'rr33_aurelia_16', x: -5, z: 14, label: 'Demonstrate Aurelia at Wind Standard (Press P / Aeon)', kind: 'quest', color: 0xbedce9 });
      addProp({ id: 'rr33_ropes_16', x: 16, z: 14, label: 'Pack Ferry Lashings & Quiver', kind: 'quest', color: 0xc1a972 });
      addProp({ id: 'rr33_harbor_16', x: 18, z: -6, label: 'Inspect Damaged Jade River Quay', kind: 'quest', color: 0x8dc8dc });
      addProp({ id: 'rr33_healer_16', x: -18, z: 2, label: 'Treat Wounded Caravan Worker (Requires 1 Tonic [C])', kind: 'quest', color: 0xa9d6ad });
      addProp({ id: 'rr33_rootward_16', x: -20, z: -22, label: 'Orchard Gate Seal (Defeat Both Root-Wards & Guardian)', kind: 'quest', color: 0x748c71 });
      addProp({ id: 'rr33_waystone_16', x: -6, z: -22, label: 'Rest at Khotan Jade Waystone', kind: 'waystone', color: 0xb2ddc6 });
      addProp({ id: 'rr33_rescue_16', x: 24, z: -8, label: 'Optional: Rescue Trapped Khotan Apprentice', kind: 'cache', color: 0xffce94 });
      addEnemy('rr33_rootward_left_16', 'Near Orchard Root-Ward (Blade Vulnerable)', -16, -16, 'guardian', 1.15);
      addEnemy('rr33_rootward_right_16', 'High Orchard Root-Ward (Bow Vulnerable)', -24, -16, 'kiter', 1.1);
      addEnemy('rr33_rootguardian_16', 'Armored Orchard Guardian', -20, -24, 'guardian', 1.55, true);
      addEnemy('rr33_thornlord_16', 'Orchard Thornlord (+80 Dirham)', 22, -18, 'charger', 1.35);
    }
    if (lv === 31) {
      addProp({ id: 'enter_niya_barge', x: 14, z: 0, label: 'Board Niya Beacon Barge', kind: 'portal', targetArea: 'niya_barge', color: 0xedd6ae });
      addProp({ id: 'enter_niya_relay', x: -16, z: -16, label: 'Enter Waymark Relay Courtyard (40s Timed)', kind: 'portal', targetArea: 'niya_relay', color: 0xc8d6b8 });
      addProp({ id: 'enter_niya_siege', x: 22, z: -18, label: 'Enter Niya Signal Fort (2-Phase Assault)', kind: 'portal', targetArea: 'niya_siege', color: 0xdabf8e });
      addProp({ id: 'rr34_scout_31', x: -20, z: 14, label: 'Meet Niya Basin Scout & Collect Supplies', kind: 'quest', color: 0xe3c58b });
      addProp({ id: 'rr34_veridia_31', x: -6, z: 14, label: 'Demonstrate Veridia beside Survey Obelisk', kind: 'quest', color: 0xb5eece });
      addProp({ id: 'rr34_gear_31', x: 18, z: 14, label: 'Pack Conductor Rods & Quiver', kind: 'quest', color: 0xcdb780 });
      addProp({ id: 'rr34_highroad_31', x: -24, z: -6, label: 'Examine Damaged Caravan Milestone', kind: 'quest', color: 0xbabed5 });
      addProp({ id: 'rr34_council_31', x: -18, z: 4, label: 'Assign Support Helper at Signal Council', kind: 'quest', color: 0xe4b98a });
      addProp({ id: 'rr34_aftermath_31', x: 18, z: -4, label: 'Deliver Aid to Niya Survivors', kind: 'quest', color: 0xbfe3b7 });
      addProp({ id: 'rr34_rest_31', x: -4, z: -22, label: 'Rest at Niya Basin Waystone', kind: 'waystone', color: 0xa8cfd8 });
      addProp({ id: 'rr34_ridge_lever_31', x: -14, z: -20, label: 'Release Ridge Counterweight (Strike Guardian First)', kind: 'puzzle', color: 0xd9b57d });
      addProp({ id: 'rr34_wind_31', x: 12, z: -22, label: 'Optional: Veridia Four-Wind Loom Drill', kind: 'quest', color: 0xa9ddd4 });
      addEnemy('rr34_ridge_guard_31', 'Armored Ridge Guardian', -18, -22, 'guardian', 1.5, true);
    }
    if (lv === 46) {
      addProp({ id: 'enter_dunhuang_ferry', x: -14, z: 0, label: 'Board Dunhuang Sand-Skiff', kind: 'portal', targetArea: 'dunhuang_ferry', color: 0xe0b583 });
      addProp({ id: 'enter_dunhuang_archive', x: -18, z: -18, label: 'Enter Dunhuang Ancestral Record Hall', kind: 'portal', targetArea: 'dunhuang_archive', color: 0xd6bb87 });
      addProp({ id: 'enter_dunhuang_storm', x: 20, z: -16, label: 'Enter Storm-Ridge Conductor Passage', kind: 'portal', targetArea: 'dunhuang_storm', color: 0xa3d8d2 });
      addProp({ id: 'enter_dunhuang_grove', x: -24, z: -14, label: 'Enter Changing Resonance Grove', kind: 'portal', targetArea: 'dunhuang_grove', color: 0x8fd49c });
      addProp({ id: 'enter_dunhuang_salt', x: 0, z: -34, label: 'Enter Salt-Pan Pumpworks Tunnel', kind: 'portal', targetArea: 'dunhuang_salt', color: 0x7299a0 });
      addProp({ id: 'rr35_scout_46', x: -20, z: 14, label: 'Meet Dunhuang Waterworks Surveyor', kind: 'quest', color: 0xd6bb87 });
      addProp({ id: 'rr35_evidence_46', x: -18, z: 4, label: 'Present Authenticated Evidence to Council', kind: 'quest', color: 0xc4bb9c });
      addProp({ id: 'rr35_duel_46', x: 20, z: 14, label: 'Optional: Sand-Witness Resonance Duel (Requires Aegiron)', kind: 'quest', color: 0xaacde7 });
      addProp({ id: 'rr35_rest_46', x: -6, z: -22, label: 'Rest at Dunhuang Basin Waystone', kind: 'waystone', color: 0xa3d8d2 });
      addEnemy('rr35_optional_witness_46', 'Dunhuang Sand-Witness (Aegiron Duel)', 22, 18, 'guardian', 1.4);
    }
    if (lv === 61) {
      addProp({ id: 'enter_turfan_fault', x: 14, z: 0, label: 'Enter Turfan Qanat Fault', kind: 'portal', targetArea: 'turfan_fault', color: 0xf89a68 });
      addProp({ id: 'enter_turfan_desert', x: -16, z: 0, label: 'Enter Dry Turfan Basin Passage', kind: 'portal', targetArea: 'turfan_desert', color: 0xd8c8a2 });
      addProp({ id: 'enter_turfan_refuge', x: 20, z: -16, label: 'Enter Caravan Refuge Gate', kind: 'portal', targetArea: 'turfan_refuge', color: 0xbadfd9 });
      addProp({ id: 'enter_turfan_hoist', x: -20, z: -16, label: 'Climb Suspended Cargo-Hoist Stairs', kind: 'portal', targetArea: 'turfan_hoist', color: 0xf0ae6b });
      addProp({ id: 'enter_turfan_fort', x: 0, z: -34, label: 'Enter Ember Watchfort Approach', kind: 'portal', targetArea: 'turfan_fort', color: 0xf3af6f });
      addProp({ id: 'rr36_survey_61', x: -20, z: 14, label: 'Speak to Turfan Qanat Surveyor', kind: 'quest', color: 0xe5c78f });
      addProp({ id: 'rr36_report_61', x: -18, z: 4, label: 'Deliver Refuge Tally & Watchfort Proof', kind: 'quest', color: 0xf0d49d });
      addProp({ id: 'rr36_rest_61', x: -6, z: -22, label: 'Rest at Turfan Waystone', kind: 'waystone', color: 0xbadfd9 });
    }
    if (lv === 76 || lv === 91 || lv === 106 || lv === 121 || lv === 136 || lv === 150) {
      const chapAreas: Record<number, { area: V56AreaId; label: string }> = {
        76: { area: 'rr37_healers', label: 'Enter Kucha Healers Under Siege' },
        91: { area: 'rr37_steppe', label: 'Enter Aksu Steppe Oath Pass' },
        106: { area: 'rr37_council', label: 'Enter Bukhara Council of Seven Roads' },
        121: { area: 'rr37_tower', label: 'Enter Merv Watchtower March' },
        136: { area: 'rr37_ascension', label: 'Enter Samarkand Summit Pilgrimage' },
        150: { area: 'rr37_exodus', label: 'Enter Samarkand Evacuation Citadel' },
      };
      const ch = chapAreas[lv];
      if (ch) addProp({ id: `enter_${ch.area}`, x: -14, z: -16, label: ch.label, kind: 'portal', targetArea: ch.area, color: 0xe9c37d });
      addProp({ id: `rr37_${lv}_intro`, x: -20, z: 14, label: `Receive Act ${act + 1} Dispatch & Provisions`, kind: 'quest', color: 0xf6dba2 });
      addProp({ id: `rr37_${lv}_report`, x: -20, z: 4, label: `Certify Act ${act + 1} Road Covenant`, kind: 'quest', color: 0x9ee3ac });
    }
    if (lv === 76 || lv === 91 || lv === 106) {
      addProp({ id: 'enter_aeon_cave', x: 22, z: 4, label: 'Enter Sidequest Aeon Sanctuary Cave', kind: 'portal', targetArea: 'aeon_cave', color: 0x9ac5f4 });
      if (lv === 76) addProp({ id: 'rr38_route_token_76', x: -18, z: 22, label: 'Optional: Recover Route-Token for 85d Contract Discount', kind: 'quest', color: 0xe6c584 });
      if (lv === 106) {
        addProp({ id: 'rr32_chorus_reed_106', x: -16, z: 22, label: 'Recover Threefold Tuning Reed', kind: 'quest', color: 0xecd4a5 });
        addProp({ id: 'rr32_chorus_bell_106', x: 18, z: 22, label: 'Recover Threefold Chime of Accord', kind: 'quest', color: 0xecd4a5 });
        addProp({ id: 'rr38_capture_equipment_106', x: 24, z: 12, label: state.rr38CaptureKit ? `Toggle Capture Seals (${state.rr38CaptureMode ? 'ON' : 'OFF'})` : 'Buy Humane Capture-Binding Seals (24 Dirham)', kind: 'cache', color: 0x8ac5c4 });
        addProp({ id: 'rr38_chorus_mode_106', x: 16, z: 18, label: `Set Threefold Chorus Command (${state.rr38ChorusMode})`, kind: 'quest', color: 0xf3d6ac });
      }
    }
    if (lv === 150) {
      addProp({ id: 'enter_rr37_wastes', x: 18, z: -20, label: 'Enter Samarkand Salt Wilderness', kind: 'portal', targetArea: 'rr37_wastes', color: 0xd0b481 });
      addProp({ id: 'enter_rr37_archive', x: 26, z: -12, label: 'Enter Honest Samarkand Archive', kind: 'portal', targetArea: 'rr37_archive', color: 0xc2b4ff });
      addProp({ id: 'enter_rr37_siege', x: -26, z: -12, label: 'Enter Armored Citadel Rampart', kind: 'portal', targetArea: 'rr37_siege', color: 0xf89a68 });
      addProp({ id: 'enter_rr37_dream', x: 10, z: -32, label: 'Enter Threshold of Testimony', kind: 'portal', targetArea: 'rr37_dream', color: 0x9ac5f4 });
      addProp({ id: 'enter_nucleus', x: 0, z: -38, label: 'Final Threshold · Enter the Unbinding Nucleus', kind: 'portal', targetArea: 'rr37_nucleus', color: 0x9fe5e0 });
    }

    // Overworld interactables & NPCs
    addProp({ id: 'rr16Market', x: 2, z: 8, label: 'Caravan Merchant Stall · Buy & Sell', kind: 'market', color: 0xffd17a });
    addProp({ id: 'rr16_shrine', x: 11, z: 10, label: 'Silk Roads Aeon Sanctuary', kind: 'shrine', color: 0xa6cfff });
    addProp({ id: 'rr30_cistern_sluice', x: -14, z: 16, label: 'Ruined Cistern Sluice Valves (RR30)', kind: 'puzzle', color: 0x63d6c8 });
    addProp({ id: `trade_weight_${lv}`, x: 8, z: 16, label: 'Verify Honest Trade Weights', kind: 'puzzle', color: 0xffd17a });
    addProp({ id: 'rr16_cache', x: -3, z: 16, label: 'Search Expedition Material Cache', kind: 'cache', color: 0xa8efcd });
    addProp({ id: 'rr25_salvage', x: 18, z: 18, label: 'Search Caravan Salvage Bins', kind: 'cache', color: 0xecc981 });
    addProp({ id: `element_puzzle_${lv}`, x: -9, z: -12, label: `Solve Regional ${RR56_ELEMENTS[act % 9]} Mechanism`, kind: 'puzzle', color: 0x9cddf7 });
    addProp({ id: `waystone_${lv}_ow`, x: -6, z: 22, label: `Waystone · Checkpoint (${RR56_ACTS[act]})`, kind: 'waystone', color: 0xd0d8e8 });

    addProp({ id: 'npc_tahir', x: 5, z: 14, label: 'Tahir the Route-Scout', kind: 'npc', npcId: 'scout', color: 0x9fb8c9 });
    addProp({ id: 'npc_merchant', x: 4, z: 8, label: 'Caravan Quartermaster', kind: 'npc', npcId: 'market', color: 0x8a6a4a });
    addProp({ id: 'npc_healer', x: -10, z: 18, label: 'Road Apothecary', kind: 'npc', npcId: 'healer', color: 0x628c68 });

    // 12 Artisan Guild showcase pedestals on west/east outer arc
    RR56_ARTISANS.forEach((art, idx) => {
      const side = idx < 6 ? -1 : 1;
      const row = idx % 6;
      addProp({
        id: `guild_pedestal_${idx}`,
        x: side * 30,
        z: -16 + row * 6.5,
        label: `Guild ${idx + 1}: ${art.name}`,
        kind: 'bench',
        color: art.color,
      });
    });

    // Combat foes along outer perimeter
    addEnemy(`caravan_mini_${lv}`, 'Steppe Highwayman', 16, -6, 'pursuer', 1.15);
    addEnemy(`caravan_archer_${lv}`, 'Dune Parapet Bowman', -18, -10, 'kiter', 0.95);
    addEnemy(`caravan_charger_${lv}`, 'Armored Escort Breaker', 10, -20, 'charger', 1.25);

    // Physical Ecology (RR48)
    addEco(`ow_${lv}_tree_1`, 'tree', -20, 8);
    addEco(`ow_${lv}_tree_2`, 'tree', 20, -14);
    addEco(`ow_${lv}_ore_1`, 'ore', -26, -6);
    addEco(`ow_${lv}_crate_1`, 'crate', 15, 14);
    addEco(`ow_${lv}_barrel_1`, 'barrel', -14, 14);
    addEco(`ow_${lv}_shallow_1`, 'shallow', 6, -4);
    addEco(`ow_${lv}_deep_1`, 'deepwater', -18, 24);
    addEco(`ow_${lv}_secret_1`, 'secret', 26, 22);
  } else if (area === 'dungeon') {
    sim.playerX = 0;
    sim.playerZ = 22;
    sim.playerYaw = Math.PI;
    addProp({ id: 'return_overworld', x: 0, z: 26, label: 'Exit Dungeon to Overworld', kind: 'portal', targetArea: 'overworld', color: 0x8fd49c });
    addProp({ id: 'enter_temple', x: 0, z: -28, label: 'Enter Inner Temple Chamber', kind: 'portal', targetArea: 'temple', color: 0x9cddf7 });
    addProp({ id: `lever_${lv}`, x: -8, z: -4, label: 'Align Counterweight Lock', kind: 'puzzle', color: 0xe9a6ff });
    addProp({ id: `shaved_weight_${lv}`, x: 8, z: -4, label: 'Identify Shaved Merchant Weight', kind: 'puzzle', color: 0xffde91 });
    addProp({ id: `rr31_warning_${lv}`, x: 0, z: 6, label: 'Sound Collapsing Crossing Horn (60s Escape)', kind: 'quest', color: 0xf89a68 });
    addProp({ id: `rr31_refuge_${lv}`, x: 0, z: -22, label: 'Reach Northern Stone Refuge', kind: 'quest', color: 0x9ee3ac });
    if (state.phase === 0) {
      addProp({ id: 'training_supplies', x: -6, z: 14, label: 'Open Expedition Provisions Chest', kind: 'training', color: 0xaee9cb });
      addProp({ id: 'training_weapon', x: 6, z: 14, label: 'Equip Practice Sword Target', kind: 'training', color: 0xffcb63 });
      addProp({ id: 'training_bow', x: 6, z: 4, label: 'Practice Bow Archery Target', kind: 'training', color: 0x9cddf7 });
    }
    addEnemy(`dungeon_warden_${lv}`, 'Undercroft Toll-Warden', 0, -14, 'guardian', 1.5, true);
    addEnemy(`dungeon_kiter_${lv}`, 'Tunnel Crossbowman', -10, 4, 'kiter', 0.9);
    addEco(`dg_${lv}_crate`, 'crate', -10, 14);
    addEco(`dg_${lv}_secret`, 'secret', 12, -10);
  } else if (area === 'temple') {
    sim.playerX = 0;
    sim.playerZ = 22;
    sim.playerYaw = Math.PI;
    addProp({ id: 'return_dungeon', x: 0, z: 26, label: 'Return to Regional Dungeon', kind: 'portal', targetArea: 'dungeon', color: 0xe69850 });
    addProp({ id: `socket_${lv}_0`, x: -10, z: 6, label: 'Set North-West Resonance Sphere', kind: 'puzzle', color: 0x9cddf7 });
    addProp({ id: `socket_${lv}_1`, x: 10, z: 6, label: 'Set North-East Resonance Sphere', kind: 'puzzle', color: 0x9ee3ac });
    addProp({ id: `socket_${lv}_2`, x: 0, z: -6, label: 'Align Central Sanctuary Conduit', kind: 'puzzle', color: 0xeac16b });
    addProp({ id: `temple_unlock_${lv}`, x: 0, z: -12, label: 'Break Guardian Barrier Seal', kind: 'puzzle', color: 0xc4b2ef });
    addProp({ id: `temple_witness_${lv}`, x: 0, z: -24, label: 'Claim Temple Aeon Witness', kind: 'witness', color: 0xf6dba2 });
    if ([16, 31, 46, 61, 76].includes(lv)) {
      addProp({ id: `rr32_secret_seal_${lv}`, x: -17, z: -7, label: 'Optional: Open Concealed Memory Reliquary Seal', kind: 'quest', color: 0xf1c985 });
      addProp({ id: `rr32_secret_cache_${lv}`, x: -17, z: -17, label: 'Optional: Claim Memory Reliquary Treasure', kind: 'cache', color: 0xf1c985 });
    }
    if (lv === 16) {
      addProp({ id: 'rr33_outer_16', x: -15, z: 13, label: 'Read Outer Flame Inscription', kind: 'quest', color: 0xf0c77e });
      addProp({ id: 'rr33_flame_sphere_16', x: -11, z: 10, label: 'Lift Ember Vessel from Stand', kind: 'quest', color: 0xff9c52 });
      addProp({ id: 'rr33_fire_recess_16', x: -16, z: 0, label: 'Seat Ember Vessel to Open Passage', kind: 'quest', color: 0xffba69 });
      addProp({ id: 'rr33_glyph_16', x: 13, z: 7, label: 'Read Revealed Silk-Road Glyph', kind: 'quest', color: 0xd7cc91 });
      addProp({ id: 'rr33_lens_16', x: 15, z: -4, label: 'Take Recovered Jade Lens', kind: 'quest', color: 0xb7e0b1 });
      addProp({ id: 'rr33_pedestal_16', x: 13, z: -12, label: 'Install Jade Lens in Pedestal', kind: 'quest', color: 0x80d5b1 });
      addProp({ id: 'rr33_gate_16', x: 4, z: -15, label: 'Operate Opened Jade Trial Gate', kind: 'quest', color: 0xf5cb85 });
    }
    if (lv === 31) {
      addProp({ id: 'rr34_enter_upper', x: 15, z: 16, label: 'Ride Stone Platform to Niya Upper Gallery', kind: 'portal', targetArea: 'niya_upper', color: 0x9fe3ec });
      for (const [id, x, z, label, col] of [
        ['rr34_entry_31', -17, 10, 'Read Niya Basin Threshold', 0xa9ddfb],
        ['rr34_copper_31', -13, 5, 'Lift Copper Conductor Sphere', 0xd9af75],
        ['rr34_glass_31', -8, 5, 'Lift Sky-Glass Conductor Sphere', 0xb8ecf3],
        ['rr34_socket_31', -17, -2, 'Install Conductors in Gate Sockets', 0xdfc991],
        ['rr34_charge_31', -7, -10, 'Energize Calibration Pillar', 0x8edbfa],
        ['rr34_pedestal_31', 4, -9, 'Push Charged Traverse Pedestal', 0xf1c279],
        ['rr34_bridge_31', 16, -4, 'Extend Suspended Stone Crossing', 0xb3e9e9],
        ['rr34_remote_31', 17, -12, 'Trip Far-Side Witness Switch', 0xc8e2ea],
        ['rr34_reset_31', 2, 10, 'Reset Traverse & Restore Conductors', 0xd6c099],
        ['rr34_lift_31', 14, 12, 'Awaken Niya Upper Gallery Lift', 0x9fe3ec],
      ] as const) {
        addProp({ id, x, z, label, kind: 'quest', color: col });
      }
    }
    if (lv === 46) {
      for (const [id, x, z, label] of [
        ['rr35_ink_46', -16, 10, 'Examine Counterfeit Custody Seal'],
        ['rr35_folio_46', -13, 1, 'Lift Authenticated Witness Folio'],
        ['rr35_brass_46', -8, -3, 'Lift Brass Scale Weight'],
        ['rr35_recess_46', -16, -10, 'Seat Folio & Weight in Testimony Balance'],
        ['rr35_lens_46', 8, -10, 'Align Three-Color Glass Witness Lens'],
        ['rr35_gate_46', 15, 10, 'Open Archive Tribunal Door'],
      ] as const) {
        addProp({ id, x, z, label, kind: 'quest', color: 0xd2c49e });
      }
      addEnemy('rr35_guard_left_46', 'Tribunal Left Ward', -7, -14, 'pursuer', 1.15);
      addEnemy('rr35_guard_right_46', 'Tribunal Right Ward', 7, -14, 'pursuer', 1.15);
      addEnemy('rr35_magistrate_46', 'False Magistrate First Form', 0, -18, 'guardian', 1.35);
      addEnemy('rr35_veil_46', 'Shadow Witness (Bow or Aegiron Only)', -5, -19, 'kiter', 1.2);
      addEnemy('rr35_magistrate_final_46', 'Unmasked False Magistrate', 0, -21, 'guardian', 1.55);
    }
    if (lv === 61) {
      for (const [id, x, z, label] of [
        ['rr36_diagram_61', -16, 11, 'Read Turfan Cartographers Track Diagram'],
        ['rr36_splitter_61', -11, 5, 'Set First Track Switch'],
        ['rr36_copper_61', -14, -3, 'Recover Copper Conduction Seal'],
        ['rr36_socket_61', -6, -9, 'Install Copper Seal in Track Recess'],
        ['rr36_rails_61', 4, -10, 'Turn Cargo Track through Side Chamber'],
        ['rr36_glass_61', 14, -7, 'Retrieve Blue Glass Calibration Disc'],
        ['rr36_pedestal_61', 14, 1, 'Place Glass Disc in Carrier Pedestal'],
        ['rr36_bridge_61', 7, 10, 'Push Carrier across Marked Floor Rail'],
        ['rr36_memory_61', 0, -16, 'Seat Fracture Crystal to Restore Upper Crossing'],
        ['rr36_lift_61', -7, -16, 'Activate Completed Turfan Temple Lift'],
      ] as const) {
        addProp({ id, x, z, label, kind: 'quest', color: 0xffc37d });
      }
      addEnemy('rr36_amber_ward_61', 'Turfan Amber Ward', -8, -20, 'pursuer', 1.3);
      addEnemy('rr36_cinder_ward_61', 'Turfan Cinder Ward (Bow or Aeon Only)', 8, -20, 'kiter', 1.35);
    }
    addEnemy(`temple_boss_${lv}`, `${RR56_ACTS[act]} Temple Guardian`, 0, -18, 'guardian', 1.85, true);
  } else if (area === 'jade_ferry') {
    sim.playerX = 0;
    sim.playerZ = 16;
    sim.playerYaw = Math.PI;
    addProp({ id: 'rr33_return_ferry', x: 0, z: 22, label: 'Disembark Jade River Ferry to Khotan', kind: 'portal', targetArea: 'overworld', color: 0x8fd49c });
    addProp({ id: 'rr33_ferry_deck_16', x: -7, z: 7, label: 'Inspect Lashings & Brace Jade Cargo', kind: 'quest', color: 0xd7c59c });
    addProp({ id: 'rr33_ferry_chain_16', x: 7, z: -7, label: 'Release Jammed Ferry Anchor Winch', kind: 'quest', color: 0xccad7e });
    addProp({ id: 'rr33_ferry_cache_16', x: 10, z: 12, label: 'Optional: Open Ferryman Provision Chest', kind: 'cache', color: 0xffd58f });
    addEnemy('rr33_river_fin_16', 'Distant River Fin Ambusher (Bow/Ranged)', 0, -15, 'kiter', 1.15);
    addEnemy('rr33_current_16', 'Exposed Flood-Current Guardian', 0, -20, 'guardian', 1.45, true);
  } else if (area === 'niya_barge' || area === 'niya_relay' || area === 'niya_siege' || area === 'niya_upper') {
    sim.playerX = 0;
    sim.playerZ = 18;
    sim.playerYaw = Math.PI;
    if (area === 'niya_barge') {
      addProp({ id: 'rr34_return_barge', x: 0, z: 22, label: 'Disembark Freight Raft to Niya', kind: 'portal', targetArea: 'overworld', color: 0x8fd49c });
      addProp({ id: 'rr34_deck_31', x: -8, z: 8, label: 'Secure Barge Cargo Lashings', kind: 'quest', color: 0xedd6ae });
      addProp({ id: 'rr34_rod_1_31', x: -8, z: -5, label: 'Recover First Conductor Rod', kind: 'quest', color: 0xd9af75 });
      addProp({ id: 'rr34_rod_2_31', x: 8, z: -5, label: 'Recover Second Conductor Rod', kind: 'quest', color: 0xb8ecf3 });
      addProp({ id: 'rr34_rod_3_31', x: -8, z: -15, label: 'Recover Third Conductor Rod', kind: 'quest', color: 0x8edbfa });
      addProp({ id: 'rr34_crane_31', x: 8, z: -15, label: 'Charge & Lower Salvaging Hoist', kind: 'quest', color: 0xf1c279 });
      addProp({ id: 'rr34_ship_rescue_31', x: 0, z: -21, label: 'Release Trapped Archive Courier', kind: 'quest', color: 0x9ee3ac });
      addProp({ id: 'rr34_barge_cache_31', x: 12, z: 13, label: 'Optional: Raft Provision Chest', kind: 'cache', color: 0xf6dba2 });
      addEnemy('rr34_distant_31', 'Distant Canal Raider (Ranged)', 0, -18, 'kiter', 1.2);
      addEnemy('rr34_canal_machine_31', 'Energized Canal Machine', 0, -23, 'guardian', 1.5, true);
    } else if (area === 'niya_relay') {
      addProp({ id: 'rr34_return_relay', x: 0, z: 22, label: 'Exit Waymark Relay Courtyard', kind: 'portal', targetArea: 'overworld', color: 0x8fd49c });
      addProp({ id: 'rr34_relay_start_31', x: 0, z: 12, label: 'Begin 40-Second Waymark Relay Race', kind: 'quest', color: 0xe3c58b });
      addProp({ id: 'rr34_relay_1_31', x: -12, z: -7, label: 'Ring Western Waymark Bell', kind: 'quest', color: 0xc8d6b8 });
      addProp({ id: 'rr34_relay_2_31', x: 12, z: -14, label: 'Ring Eastern Waymark Bell', kind: 'quest', color: 0xc8d6b8 });
      addProp({ id: 'rr34_relay_3_31', x: 0, z: -23, label: 'Close Route at Central Witness Table', kind: 'quest', color: 0x9fe3ec });
    } else if (area === 'niya_siege') {
      addProp({ id: 'rr34_return_siege', x: 0, z: 22, label: 'Return from Signal Fort', kind: 'portal', targetArea: 'overworld', color: 0x8fd49c });
      addProp({ id: 'rr34_siege_plan_31', x: 0, z: 12, label: 'Examine Defensive Beacon Map', kind: 'quest', color: 0xdabf8e });
      addProp({ id: 'rr34_node_1_31', x: -12, z: 0, label: 'Ignite Western Signal Circuit', kind: 'quest', color: 0x8edbfa });
      addProp({ id: 'rr34_node_2_31', x: 12, z: 0, label: 'Ignite Eastern Signal Circuit', kind: 'quest', color: 0x8edbfa });
      addProp({ id: 'rr34_node_3_31', x: 0, z: -10, label: 'Ignite Central Signal Circuit', kind: 'quest', color: 0xf1c279 });
      addProp({ id: 'rr34_siege_cache_31', x: -15, z: 13, label: 'Optional: Fort Medics Reserve', kind: 'cache', color: 0xa8efcd });
      addEnemy('rr34_arm_left_31', 'Assault Left Ram', -7, -17, 'pursuer', 1.1);
      addEnemy('rr34_arm_right_31', 'Assault Right Ram', 7, -17, 'pursuer', 1.1);
      addEnemy('rr34_head_31', 'Elevated Signal Head (Bow/Ranged Only)', 0, -22, 'kiter', 1.25);
      addEnemy('rr34_siege_core_31', 'Siege Engine First Wave', 0, -25, 'guardian', 1.45, true);
      addEnemy('rr34_siege_second_31', 'Siege Engine Second Wave', 0, -27, 'guardian', 1.55, true);
    } else {
      addProp({ id: 'rr34_return_upper', x: 0, z: 21, label: 'Ride Gallery Lift Back to Niya Temple', kind: 'portal', targetArea: 'temple', color: 0x9fe3ec });
      for (let i = 1; i <= 5; i++) {
        const coords = [[-14, 8], [-7, -3], [0, -13], [8, -3], [14, 8]][i - 1];
        addProp({ id: `rr34_pylon_${i}_31`, x: coords[0], z: coords[1], label: `Align Witness Pylon #${i}`, kind: 'quest', color: 0x9ac9eb });
      }
      addProp({ id: 'rr34_upper_treasure_31', x: -16, z: -20, label: 'Optional: Upper Archive Cache', kind: 'cache', color: 0xe9ca94 });
    }
  } else if (
    area === 'dunhuang_ferry' ||
    area === 'dunhuang_archive' ||
    area === 'dunhuang_storm' ||
    area === 'dunhuang_grove' ||
    area === 'dunhuang_salt'
  ) {
    sim.playerX = 0;
    sim.playerZ = 18;
    sim.playerYaw = Math.PI;
    addProp({ id: `rr35_return_${area.replace('dunhuang_', '')}`, x: 0, z: 22, label: 'Return to Dunhuang Overworld', kind: 'portal', targetArea: 'overworld', color: 0x8fd49c });
    if (area === 'dunhuang_ferry') {
      addProp({ id: 'rr35_deck_46', x: -10, z: 9, label: 'Secure Skiff Lashings', kind: 'quest', color: 0xbdcfce });
      addProp({ id: 'rr35_cage_46', x: 8, z: -9, label: 'Release Submerged Drive Cage', kind: 'quest', color: 0xbdcfce });
      addProp({ id: 'rr35_ferry_cache_46', x: 14, z: 12, label: 'Optional: Skiff Medical Provisions', kind: 'cache', color: 0xa8efcd });
      addEnemy('rr35_ambusher_46', 'Elevated Canal Ambusher (Ranged)', 0, -17, 'kiter', 1.25);
      addEnemy('rr35_ferry_engine_46', 'Dunhuang Drive Engine', 0, -23, 'guardian', 1.5, true);
    } else if (area === 'dunhuang_archive') {
      addProp({ id: 'rr35_keeper_46', x: 0, z: 12, label: 'Ask Archive Keeper for Lost Register', kind: 'quest', color: 0xd6bb87 });
      addProp({ id: 'rr35_fragment_a_46', x: -11, z: 2, label: 'Recover Fragment A (Sealed Folio)', kind: 'quest', color: 0xbdcfce });
      addProp({ id: 'rr35_fragment_b_46', x: 10, z: 2, label: 'Recover Fragment B (Reed Cabinet)', kind: 'quest', color: 0xbdcfce });
      addProp({ id: 'rr35_fragment_c_46', x: -11, z: -9, label: 'Recover Fragment C (Witness Box)', kind: 'quest', color: 0xbdcfce });
      addProp({ id: 'rr35_inkproof_46', x: 9, z: -10, label: 'Analyze Ink with Brass Reading Lens', kind: 'quest', color: 0x9cddf7 });
      addProp({ id: 'rr35_archive_seal_46', x: 0, z: -22, label: 'Set Reconstructed Record under Seal', kind: 'quest', color: 0xf6dba2 });
      addProp({ id: 'rr35_crest_46', x: 16, z: -20, label: 'Optional: Family Record Crest', kind: 'cache', color: 0xe6c584 });
    } else if (area === 'dunhuang_storm') {
      addProp({ id: 'rr35_lantern_46', x: 0, z: 11, label: 'Collect Insulated Survey Lantern', kind: 'quest', color: 0xa3d8d2 });
      addProp({ id: 'rr35_spire_a_46', x: -10, z: 1, label: 'Earth Western Storm Spire', kind: 'quest', color: 0x9cddf7 });
      addProp({ id: 'rr35_spire_b_46', x: 10, z: -10, label: 'Earth Middle Storm Spire', kind: 'quest', color: 0x9cddf7 });
      addProp({ id: 'rr35_spire_c_46', x: -9, z: -21, label: 'Earth Eastern Storm Spire', kind: 'quest', color: 0x9cddf7 });
      addProp({ id: 'rr35_storm_stones_46', x: 13, z: -21, label: 'Optional: Tune Decorative Windstones', kind: 'quest', color: 0xc2b4ff });
    } else if (area === 'dunhuang_grove') {
      addProp({ id: 'rr35_read_resonance_46', x: 0, z: 8, label: 'Read Changing Resonance Tablet', kind: 'quest', color: 0x8fd49c });
      addProp({ id: 'rr35_grove_cache_46', x: 15, z: -19, label: 'Optional: Lost Conservator Case', kind: 'cache', color: 0xa8efcd });
      addEnemy('rr35_changing_46', 'Shifting Resonance Guardian (Sword -> Bow -> Aegiron)', 0, -14, 'guardian', 1.65, true);
    } else {
      addProp({ id: 'rr35_calibrate_46', x: 0, z: 7, label: 'Identify Anti-Summoning Current', kind: 'quest', color: 0x7299a0 });
      addProp({ id: 'rr35_salt_cache_46', x: -15, z: -18, label: 'Optional: Insulated Medical Reserve', kind: 'cache', color: 0xa8efcd });
      addEnemy('rr35_suppressor_46', 'Summoning Suppressor Tower (Bow/Ranged)', 8, -16, 'kiter', 1.25);
      addEnemy('rr35_salt_engine_46', 'Fortified Salt-Road Engine', 0, -23, 'guardian', 1.6, true);
    }
  } else if (
    area === 'turfan_fault' ||
    area === 'turfan_desert' ||
    area === 'turfan_refuge' ||
    area === 'turfan_hoist' ||
    area === 'turfan_fort'
  ) {
    sim.playerX = 0;
    sim.playerZ = 18;
    sim.playerYaw = Math.PI;
    addProp({ id: `rr36_return_${area.replace('turfan_', '')}`, x: 0, z: 22, label: 'Exit to Turfan Overworld', kind: 'portal', targetArea: 'overworld', color: 0x8fd49c });
    if (area === 'turfan_fault') {
      addProp({ id: 'rr36_sign_61', x: 0, z: 13, label: 'Examine Fractured Qanat Warning Slab', kind: 'quest', color: 0xf0ae6b });
      addProp({ id: 'rr36_fault_relic_61', x: 12, z: -18, label: 'Optional: Copper Conduit Fragment', kind: 'cache', color: 0xe6c584 });
      addEnemy('rr36_watcher_a_61', 'Qanat Watcher West', -7, -7, 'pursuer', 1.2);
      addEnemy('rr36_watcher_b_61', 'Qanat Watcher East', 8, -14, 'pursuer', 1.2);
      addEnemy('rr36_fault_brute_61', 'Fractured Qanat Brute', 0, -23, 'guardian', 1.65, true);
    } else if (area === 'turfan_desert') {
      addProp({ id: 'rr36_water_61', x: -10, z: 9, label: 'Collect Clean Water from Surviving Cistern', kind: 'cache', color: 0x74cae3 });
      addProp({ id: 'rr36_compass_61', x: 9, z: 1, label: 'Retrieve Displaced Brass Bearing Dial', kind: 'quest', color: 0xf0ae6b });
      addProp({ id: 'rr36_medkit_61', x: -9, z: -10, label: 'Recover Healer Medicines', kind: 'cache', color: 0xb1dabb });
      addProp({ id: 'rr36_traveler_61', x: 10, z: -18, label: 'Guide Stranded Wayfinder to Shelter', kind: 'quest', color: 0x9ee3ac });
      addEnemy('rr36_dune_guard_61', 'Basin Sand Hunter', 0, -23, 'charger', 1.45, true);
    } else if (area === 'turfan_refuge') {
      addProp({ id: 'rr36_refuge_register_61', x: -10, z: 9, label: 'Collect Evacuation Register', kind: 'quest', color: 0xf0ae6b });
      addProp({ id: 'rr36_refuge_witness_61', x: 8, z: 1, label: 'Interview Storehouse Witness', kind: 'quest', color: 0xf0ae6b });
      addProp({ id: 'rr36_refuge_shelter_61', x: -10, z: -11, label: 'Deliver Medicine Charge to Families', kind: 'quest', color: 0xb1dabb });
      addProp({ id: 'rr36_refuge_cipher_61', x: 9, z: -19, label: 'Verify Intact Caravan Tally (Census)', kind: 'quest', color: 0xf6dba2 });
    } else if (area === 'turfan_hoist') {
      addProp({ id: 'rr36_hoist_brake_61', x: -10, z: 9, label: 'Inspect Cargo-Hoist Brake & Tension', kind: 'quest', color: 0xf0ae6b });
      addProp({ id: 'rr36_hoist_range_61', x: 8, z: 1, label: `Move Hoist Carriage (Currently ${state.rr36HoistRange.toUpperCase()})`, kind: 'quest', color: 0x9cddf7 });
      addEnemy('rr36_aerial_warden_61', 'Airborne Lift Guardian (FAR+Bow top / NEAR+Sword bottom)', 0, -22, 'guardian', 1.75, true);
    } else {
      addProp({ id: 'rr36_coupler_a_61', x: -10, z: 9, label: 'Disable Western Fire-Signal Coupler', kind: 'quest', color: 0xf89a68 });
      addProp({ id: 'rr36_coupler_b_61', x: 10, z: -1, label: 'Disable Upper Relay Coupler', kind: 'quest', color: 0xf89a68 });
      addProp({ id: 'rr36_coupler_c_61', x: -10, z: -11, label: 'Disable Ember-Shield Coupler', kind: 'quest', color: 0xf89a68 });
      addProp({ id: 'rr36_fort_cache_61', x: 15, z: 14, label: 'Optional: Fort Medical Stores', kind: 'cache', color: 0xa8efcd });
      addProp({ id: 'rr36_fracture_crystal_61', x: 0, z: -23, label: 'Recover Fractured Crossing Crystal', kind: 'quest', color: 0x9fe5e0 });
      addEnemy('rr36_fort_guard_a_61', 'Watchfort Sentinel West', -8, -12, 'pursuer', 1.25);
      addEnemy('rr36_fort_guard_b_61', 'Watchfort Sentinel East', 8, -15, 'pursuer', 1.25);
      addEnemy('rr36_fort_engine_61', 'Ember Watchfort Engine', 0, -23, 'guardian', 1.7, true);
    }
  } else if (area === 'workshop' || area === 'forge') {
    sim.playerX = 0;
    sim.playerZ = 14;
    sim.playerYaw = Math.PI;
    addProp({ id: 'exit_studio', x: 0, z: 18, label: 'Exit to Overworld', kind: 'portal', targetArea: 'overworld', color: 0x8fd49c });
    addProp({
      id: area === 'forge' ? 'open_forge_editor' : 'open_atelier_editor',
      x: 0,
      z: -4,
      label: area === 'forge' ? 'Open Historical Forge & Blender XR 3D Editor' : 'Open Artisan Atelier & Blender XR 3D Editor',
      kind: 'bench',
      color: area === 'forge' ? 0xf89a68 : 0x74cae3,
    });
  } else if (area === 'rr42_counting') {
    sim.playerX = 0;
    sim.playerZ = 18;
    addProp({ id: 'exit_rr42', x: 0, z: 24, label: 'Exit House of Reckoning to Overworld', kind: 'portal', targetArea: 'overworld', color: 0x8fd49c });
    RR56_RECKONING_MACHINES.forEach((m, i) => {
      addProp({
        id: `rr42_bench_${m.id}`,
        x: i < 4 ? -12 : 12,
        z: 10 - (i % 4) * 9,
        label: `Bench ${i + 1}: ${m.name}`,
        kind: 'puzzle',
        color: state.rr42Solved[`${act}:${m.id}`] ? 0x9ee3ac : 0xeac16b,
      });
    });
  } else if (area === 'rr46_seven_gates') {
    sim.playerX = 0;
    sim.playerZ = 20;
    addProp({ id: 'exit_rr46', x: 0, z: 26, label: 'Exit Seven Gates Caravanserai', kind: 'portal', targetArea: 'overworld', color: 0x8fd49c });
    addProp({ id: 'enter_rr46_storehouse', x: -16, z: -14, label: 'Enter Seven-Weight Storehouse', kind: 'portal', targetArea: 'rr46_storehouse', color: 0xc29b61 });
    addProp({ id: 'enter_rr46_scriptorium', x: 16, z: -14, label: 'Enter Custody Scriptorium (7 Lamps)', kind: 'portal', targetArea: 'rr46_scriptorium', color: 0x9cddf7 });
    addProp({ id: 'enter_rr46_outfitter', x: -16, z: 8, label: 'Enter Rustam’s Outfitter Stall', kind: 'portal', targetArea: 'rr46_outfitter', color: 0x9ee3ac });
    addProp({ id: 'rr46_honor_jar', x: 14, z: 12, label: 'Roadside Honor Water Jar (3 copper)', kind: 'market', color: 0x74cae3 });
    ['rustam', 'courier', 'faridun', 'qadi', 'kamal', 'sanam'].forEach((k, i) => {
      const npc = RR56_SEVEN_GATES_NPCS[k];
      addProp({
        id: `rr46_npc_${k}`,
        x: (i % 2 === 0 ? -1 : 1) * (6 + (i % 3) * 3),
        z: 8 - i * 4,
        label: npc.name,
        kind: 'npc',
        npcId: k,
        color: npc.color,
      });
    });
  } else if (area === 'rr46_storehouse' || area === 'rr46_scriptorium' || area === 'rr46_outfitter') {
    sim.playerX = 0;
    sim.playerZ = 14;
    addProp({ id: 'back_rr46', x: 0, z: 20, label: 'Return to Seven Gates Courtyard', kind: 'portal', targetArea: 'rr46_seven_gates', color: 0xf4c87a });
    if (area === 'rr46_storehouse') {
      RR56_WEIGHT_NAMES.forEach((w, i) => {
        addProp({ id: `rr46_weight_${i}`, x: -12 + i * 4, z: -4, label: `Inspect ${w} Weight`, kind: 'puzzle', color: w === 'Toll' ? 0xf89a68 : 0xeac16b });
      });
      addProp({ id: 'rr46_qutayba_challenge', x: 0, z: -14, label: 'Confront Qutayba in Evidence Inquiry', kind: 'witness', color: 0xc4b2ef });
    } else if (area === 'rr46_scriptorium') {
      RR56_GATE_NAMES.forEach((g, i) => {
        addProp({ id: `rr46_lamp_${i}`, x: -12 + i * 4, z: -6, label: `Light Custody Lamp · Gate of ${g}`, kind: 'puzzle', color: 0xffd17a });
      });
      addProp({ id: 'rr46_ink_seal', x: 0, z: -16, label: 'Recover Ink-Truth Seal', kind: 'witness', color: 0x9cddf7 });
    } else {
      addProp({ id: 'rr46_outfitter_shop', x: 0, z: -4, label: 'Trade Rations & Equipment with Rustam', kind: 'market', color: 0x9ee3ac });
    }
  } else if (area === 'rr51_cloister') {
    sim.playerX = 0;
    sim.playerZ = 18;
    addProp({ id: 'exit_rr51', x: 0, z: 24, label: 'Return to Overworld', kind: 'portal', targetArea: 'overworld', color: 0x8fd49c });
    RR56_CLOISTER_SIGNS.forEach((sign, i) => {
      addProp({ id: `rr51_pedestal_${i}`, x: (i - 1) * 9, z: -8, label: `Waymark Pedestal · ${sign}`, kind: 'cloister_pedestal', color: RR56_CLOISTER_COLORS[i] });
    });
    addEnemy(`rr51_sentinel_${act}`, `${RR56_CLOISTER_TITLES[act]} Sentinel`, 0, -18, 'guardian', 1.5, true);
  } else if (area === 'rr52_frontier') {
    const prof = RR56_FRONTIER_LANDSCAPES[act];
    sim.playerX = 0;
    sim.playerZ = 18;
    addProp({ id: 'exit_rr52', x: 0, z: 24, label: 'Return to Overworld', kind: 'portal', targetArea: 'overworld', color: 0x8fd49c });
    addProp({ id: 'rr52_marker_1', x: -10, z: 4, label: `Survey ${prof.modes[0]}`, kind: 'quest', color: prof.base });
    addProp({ id: 'rr52_marker_2', x: 10, z: -6, label: `Inspect ${prof.modes[(lv - 1) % 5]} Monument`, kind: 'quest', color: prof.rock });
    addProp({ id: 'rr52_loot_chest', x: 0, z: -20, label: `Claim ${RR56_FRONTIER_LOOT[act]}`, kind: 'cache', color: 0xf6dba2 });
    addEnemy(`rr52_raider_${lv}`, `${prof.name} Outrider`, 4, -12, 'charger', 1.25);
    addEco(`rr52_${lv}_ore`, 'ore', -14, -12);
    addEco(`rr52_${lv}_water`, prof.water === 'oasis' || prof.water === 'river' ? 'deepwater' : 'shallow', 14, -14);
  } else if (area === 'rr53_interiors') {
    const prof = RR56_INTERIORS[act];
    sim.playerX = 0;
    sim.playerZ = 18;
    addProp({ id: 'exit_rr53', x: 0, z: 24, label: 'Return to Regional Market', kind: 'portal', targetArea: 'overworld', color: 0x8fd49c });
    addProp({ id: 'rr53_record', x: -10, z: 6, label: `Inspect Guild Register (${prof.title})`, kind: 'quest', color: prof.accent });
    addProp({ id: 'rr53_relic', x: 10, z: -4, label: 'Lift Engraved Way-Key', kind: 'quest', color: prof.metal });
    addProp({ id: 'rr53_socket', x: -10, z: -12, label: 'Seat Way-Key in Wall Socket', kind: 'puzzle', color: prof.accent });
    addProp({ id: 'rr53_lever', x: 10, z: -12, label: 'Pull Counterbalance Lever', kind: 'puzzle', color: prof.metal });
    addProp({ id: 'rr53_chest', x: 0, z: -26, label: `Open Treasury: ${prof.loot}`, kind: 'cache', color: 0xf6dba2 });
    addEnemy(`rr53_keeper_${lv}`, `${prof.title} Keeper`, 0, -20, 'guardian', 1.35, true);
  } else if (area === 'rr37_nucleus') {
    sim.playerX = 0;
    sim.playerZ = 20;
    sim.playerYaw = Math.PI;
    addProp({ id: 'exit_rr37_nucleus', x: 0, z: 24, label: 'Return to Samarkand Overworld', kind: 'portal', targetArea: 'overworld', color: 0x8fd49c });
    const coords = [[-13, 11], [-5, 12], [5, 12], [13, 9], [-14, 2], [14, 1], [-13, -8], [13, -9], [-7, -18], [7, -18]];
    coords.forEach(([x, z], i) => addProp({ id: `rr37_final_shard_${i}`, x, z, label: `Reclaim Covenant Crystal ${i + 1}/10`, kind: 'quest', color: i % 2 ? 0xe5cb91 : 0x9ed9e6 }));
    for (const [id, x, z, lbl] of [
      ['rr37_seal_west', -11, -8, 'Break West Sacrificial Chain Seal'],
      ['rr37_seal_east', 11, -8, 'Break East Sacrificial Chain Seal'],
      ['rr37_seal_south', 0, -15, 'Break South Sacrificial Chain Seal'],
    ] as const) {
      addProp({ id, x, z, label: lbl, kind: 'quest', color: 0xeac16b });
    }
    addEnemy('rr37_binder_first', 'First Pact Binder', -5, -18, 'guardian', 1.8, true);
    addEnemy('rr37_binder_second', 'Second Pact Binder', 5, -18, 'guardian', 1.9, true);
    for (let i = 0; i < 8; i++) {
      if (state.aeon.unlocked.includes(i)) {
        addEnemy(`rr37_echo_${i}`, `${RR56_AEONS[i].name} Echo`, i % 2 ? 9 : -9, -15, 'pursuer', 1.25);
      }
    }
    addEnemy('rr37_final_oathkeeper', 'Final Oathkeeper Sentinel', 0, -21, 'guardian', 2.4, true);
    addProp({ id: 'rr37_final_witness', x: 0, z: -26, label: 'Affirm the Free Road Covenant (Ending)', kind: 'witness', color: 0x9fe5e0 });
  } else if (area === 'aeon_cave') {
    sim.playerX = 0;
    sim.playerZ = 18;
    sim.playerYaw = Math.PI;
    addProp({ id: 'rr32_return_cavern', x: 0, z: 24, label: 'Return to Overworld', kind: 'portal', targetArea: 'overworld', color: 0x8fd49c });
    if (lv === 76) {
      addProp({ id: 'rr32_oath_inspect_76', x: -10, z: 3, label: 'Read Original Caravan-Oath Law', kind: 'quest', color: 0x9ac5f4 });
      addProp({ id: 'rr38_contract_marker_76', x: 9, z: 3, label: 'Inspect Bargaining Rights Charter', kind: 'quest', color: 0x9ac5f4 });
      for (let i = 0; i < 3; i++) addProp({ id: `rr38_urn_${i}_76`, x: -13 + i * 5, z: 11, label: `Inspect Old Caravan Urn Eye #${i + 1}`, kind: 'cache', color: 0xe0b779 });
      addEnemy('rr38_oath_champion_76', 'Oathbound Cavern Champion', 0, -12, 'guardian', 1.65, true);
      addProp({ id: 'rr38_contract_76', x: 10, z: -10, label: 'Negotiate Veylan Binding Contract (120d / 85d w/ Token)', kind: 'quest', color: 0x9ac5f4 });
      addProp({ id: 'rr32_oath_witness_76', x: 0, z: -21, label: 'Receive Veylan Oath Witness', kind: 'witness', color: 0x9ac5f4 });
    } else if (lv === 91) {
      addProp({ id: 'rr32_memory_read_91', x: 0, z: 5, label: 'Read Register of Six Authentic Temple Relics', kind: 'quest', color: 0xc2b4ff });
      [1, 16, 31, 46, 61, 76].forEach((memLv, i) => {
        const a = (i / 6) * Math.PI * 2;
        addProp({ id: `rr38_memorial_${memLv}_91`, x: Math.cos(a) * 12, z: -7 + Math.sin(a) * 9, label: `Inspect Temple Lv ${memLv} Memorial`, kind: 'quest', color: 0x9dedc3 });
      });
      addEnemy('rr38_tide_sentinel_91', 'Flooded Archive Sentinel', 0, -15, 'guardian', 1.75, true);
      addProp({ id: 'rr32_memory_align_91', x: 8, z: -18, label: 'Align Six Authenticated Lights', kind: 'quest', color: 0xc2b4ff });
      addProp({ id: 'rr32_memory_witness_91', x: 0, z: -22, label: 'Claim Nemoris Memory Witness', kind: 'witness', color: 0xc2b4ff });
    } else {
      addProp({ id: 'rr32_chorus_read_106', x: -10, z: 4, label: 'Read Threefold Accord Conditions', kind: 'quest', color: 0xead5a2 });
      RR56_BEASTS.forEach((b, i) => {
        if (state.rr38Captures[i]) return;
        const x = (b.habitat === 'sand' ? -12 : b.habitat === 'mountain' ? 0 : 12) + (i % 2 ? 2.2 : -2.2);
        const z = -6 - (i % 4) * 3.5;
        addEnemy(`rr38_capture_${i}_106`, `${b.name} (${b.habitat}) [Capture Seal + Sword/Bow]`, x, z, 'kiter', 1.05);
      });
      for (let i = 0; i < 5; i++) {
        if (!state.rr38Duels[i]) {
          addEnemy(`rr38_duel_${i}_106`, `${RR56_AEONS[i].name} Oath Echo (Summon Different Aeon)`, (i - 2) * 5, -16, 'guardian', 1.35);
        }
      }
      addProp({ id: 'rr32_chorus_place_106', x: 8, z: -19, label: 'Place Tuning Reed & Chime of Accord', kind: 'quest', color: 0xead5a2 });
      addProp({ id: 'rr32_chorus_witness_106', x: 0, z: -22, label: 'Claim Threefold Chorus Witness', kind: 'witness', color: 0xead5a2 });
    }
  } else if (area.startsWith('rr37_')) {
    sim.playerX = 0;
    sim.playerZ = 18;
    sim.playerYaw = Math.PI;
    addProp({ id: `rr37_return_${area.slice(5)}`, x: 0, z: 24, label: 'Return to Overworld', kind: 'portal', targetArea: 'overworld', color: 0x8fd49c });
    const chapterSpecs: Record<string, Array<[string, string, number, number, boolean?]>> = {
      rr37_healers: [
        ['triage', 'Sort Water & Antidote Packets', -11, 10],
        ['case', 'Retrieve Stolen Healers Case', 10, 4],
        ['poultice', 'Prepare Medicine Poultice (Requires 1 Tonic)', -10, -3],
        ['watch', 'Stop Outer Sickroom Raider', 7, -9, true],
        ['gate', 'Disarm Eastern Quarantine Gate', -9, -17],
        ['captain', 'Protect Wounded Caravan Captain', 8, -21, true],
      ],
      rr37_steppe: [
        ['marker', 'Read Ancient Route Stones', -9, 12],
        ['horn', 'Sound Warning Horn at Rider Pass', 9, 5],
        ['archer', 'Dislodge Hidden Cliff Archer (Bow/Aeon)', -10, -3, true],
        ['bridle', 'Recover Caravan Tack', 9, -11],
        ['well', 'Reopen Blocked Highland Well', -9, -18],
        ['champion', 'Defeat Oathbreaker at Pass', 8, -22, true],
      ],
      rr37_council: [
        ['tablet', 'Retrieve Disputed Caravan Agreement', -10, 12],
        ['scale', 'Calibrate Proof-Weight in Council Hall', 9, 6],
        ['scribe', 'Compare Scribes Original Imprint', -10, -2],
        ['guard', 'Defeat Hired Archive Guard', 9, -9, true],
        ['seal', 'Unbind Forged Council Seal', -10, -17],
        ['arbiter', 'Face Unmasked False Arbiter', 8, -22, true],
      ],
      rr37_tower: [
        ['scout', 'Examine Captured Watchtower Dispatch', -10, 11],
        ['pulley', 'Release West Signal Lift', 10, 4],
        ['archer', 'Defeat Distant Parapet Archer (Bow/Aeon)', -10, -4, true],
        ['conduit', 'Turn East Beacon Conduit', 9, -12],
        ['shield', 'Break Advancing Shield Bearer', -9, -18, true],
        ['beacon', 'Light United Road Signal', 8, -23],
      ],
      rr37_ascension: [
        ['inscription', 'Inspect Three-Era Witness Inscription', -10, 12],
        ['sun', 'Orient Eastern Sun Disc', 10, 5],
        ['water', 'Route Water through Balancing Channel', -10, -2],
        ['guard', 'Defeat Parapet Keeper', 10, -10, true],
        ['pattern_1', 'Activate Floor Stone #1', -12, -15],
        ['pattern_2', 'Activate Floor Stone #2', -5, -14],
        ['pattern_3', 'Activate Floor Stone #3', 2, -15],
        ['pattern_4', 'Activate Floor Stone #4', 10, -14],
        ['oath', 'Face False Pilgrim at Summit', 8, -22, true],
      ],
      rr37_exodus: [
        ['prison', 'Free Caravan Witnesses from Holding Room', -10, 11],
        ['water', 'Recover Clean Water Stores', 9, 5],
        ['rescuer', 'Defeat Oath-Enforcer Blocking Exit', -10, -2, true],
        ['census', 'Reconcile Survivor Count (Census Choice)', 9, -9],
        ['sigil', 'Recover Authentic Three-Road Oath Seal', -10, -17],
        ['warden', 'Defeat Final Exit Jailer', 8, -22, true],
      ],
      rr37_wastes: [
        ['wastes_provisions', 'Find Clean Road Water & Food', -10, 12],
        ['wastes_beacon', 'Align Wastes Horizon Beacon', 10, 4],
        ['wastes_pursuer', 'Defeat Tracking Party', -10, -3, true],
        ['wastes_shelter', 'Open Old Caravan Refuge', 9, -11],
        ['wastes_hunter', 'Drive Guardian from Salt Flats', -8, -20, true],
      ],
      rr37_archive: [
        ['archive_record', 'Collect Unaltered Road History', -10, 12],
        ['archive_comparison', 'Verify Three Competing Testimonies', 9, 4],
        ['archive_sentinel', 'Defeat Record-Thief', -10, -4, true],
        ['archive_memories', 'Restore Broken Oath Tablet', 9, -13],
        ['archive_keeper', 'Face Archive Keeper', -8, -21, true],
      ],
      rr37_siege: [
        ['siege_west', 'Disarm West Signal Coupler', -10, 12],
        ['siege_east', 'Disarm East Signal Coupler', 10, 5],
        ['siege_bow', 'Break Ranged Sky Sentinel (Bow/Aeon)', -10, -3, true],
        ['siege_core', 'Remove Fort Suppression Key', 10, -12],
        ['siege_commander', 'Defeat Masked March Commander', -8, -21, true],
      ],
      rr37_dream: [
        ['dream_first', 'Record First Road Testimony', -10, 12],
        ['dream_second', 'Record Second Road Testimony', 10, 5],
        ['dream_third', 'Record Final Road Testimony', -10, -3],
        ['dream_guardian', 'Defeat False Witness', 9, -12, true],
        ['dream_oath', 'Affirm Covenant without Sacrifice', -8, -21],
      ],
    };
    const steps = chapterSpecs[area] || [];
    for (const [k, label, x, z, isEnemy] of steps) {
      const id = `rr37_${lv}_${k}`;
      if (isEnemy) addEnemy(id, label, x, z, k.includes('archer') || k.includes('bow') ? 'kiter' : 'guardian', 1.45, true);
      else addProp({ id, x, z, label, kind: 'quest', color: 0xe9c37d });
    }
  } else {
    sim.playerX = 0;
    sim.playerZ = 18;
    addProp({ id: `exit_${area}`, x: 0, z: 24, label: 'Return to Overworld', kind: 'portal', targetArea: 'overworld', color: 0x8fd49c });
    addProp({ id: `${area}_trial_1`, x: -8, z: 2, label: `Inspect ${area.replaceAll('_', ' ')} Chronicle`, kind: 'quest', color: 0xe9c37d });
    addProp({ id: `${area}_trial_2`, x: 8, z: -8, label: `Complete ${area.replaceAll('_', ' ')} Seal`, kind: 'puzzle', color: 0x9cddf7 });
    addEnemy(`${area}_guardian`, `${area.replaceAll('_', ' ')} Guardian`, 0, -14, 'guardian', 1.4, true);
  }
}

export function getV56Objective(state: V56GameState, sim: V56SimRuntime): { label: string; x: number; z: number } | null {
  const nextProp = sim.props.find((p) => !p.completed && p.kind !== 'portal' && p.kind !== 'npc' && p.kind !== 'bench');
  if (nextProp) {
    return { label: nextProp.label, x: nextProp.x, z: nextProp.z };
  }
  const foe = sim.enemies.find((e) => e.hp > 0);
  if (foe) {
    return { label: `Defeat ${foe.name}`, x: foe.x, z: foe.z };
  }
  const portal = sim.props.find((p) => p.kind === 'portal');
  return portal ? { label: portal.label, x: portal.x, z: portal.z } : null;
}

export function resolveV56DialogueChoice(
  state: V56GameState,
  sim: V56SimRuntime,
  actionId: string,
): { event: string; message: string; openModal?: string } {
  state.dialogue = null;
  if (actionId === 'open_seven_gates') {
    return { event: 'market', message: 'Opened Seven Gates Ledger.', openModal: 'seven_gates' };
  }
  if (actionId === 'rr34_wind_w' || actionId === 'rr34_wind_c' || actionId === 'rr34_wind_e') {
    const seq = [0, 2, 1, 0];
    const picked = actionId === 'rr34_wind_w' ? 0 : actionId === 'rr34_wind_c' ? 1 : 2;
    if (picked !== seq[state.rr34WindProgress]) {
      state.rr34WindProgress = 0;
      state.lastNotice = 'Wind vane slipped back to start! Sequence: West -> East -> Center -> West.';
      return { event: 'warning', message: state.lastNotice };
    }
    state.rr34WindProgress += 1;
    if (state.rr34WindProgress >= 4) {
      state.completed.rr34_wind_31 = true;
      const p = sim.props.find((x) => x.id === 'rr34_wind_31');
      if (p) p.completed = true;
      state.aeon.resonance = Math.min(100, state.aeon.resonance + 25);
      sim.score += 25;
      state.lastNotice = 'Veridia 4-Wind Loom complete! Veridia gusher stun boosted.';
      return { event: 'victory', message: state.lastNotice };
    }
    state.lastNotice = `Wind-loom mark ${state.rr34WindProgress}/4 aligned; examine the vane again.`;
    return { event: 'select', message: state.lastNotice };
  }
  if (actionId === 'rr36_census_four') {
    state.completed.rr36_refuge_cipher_61 = true;
    const p = sim.props.find((x) => x.id === 'rr36_refuge_cipher_61');
    if (p) p.completed = true;
    state.currency += 40;
    sim.score += 20;
    state.lastNotice = 'Turfan intact caravan tally certified (Four)! +40 dirham.';
    return { event: 'victory', message: state.lastNotice };
  }
  if (actionId === 'rr36_census_wrong') {
    state.lastNotice = 'Count only intact caravans (1 eastern + 2 central + 1 western = Four).';
    return { event: 'warning', message: state.lastNotice };
  }
  if (actionId === 'rr37_census_six') {
    state.completed.rr37_150_census = true;
    const p = sim.props.find((x) => x.id === 'rr37_150_census');
    if (p) p.completed = true;
    state.currency += 45;
    sim.score += 20;
    state.lastNotice = 'Samarkand survivor census certified (Six caravans)!';
    return { event: 'victory', message: state.lastNotice };
  }
  if (actionId === 'rr37_census_wrong') {
    state.lastNotice = 'Count each surviving caravan once (3 south + 2 west + 1 east = Six).';
    return { event: 'warning', message: state.lastNotice };
  }
  if (actionId === 'rr38_pay_120' || actionId === 'rr38_pay_85') {
    const price = actionId === 'rr38_pay_85' ? 85 : 120;
    if (actionId === 'rr38_pay_85' && !state.rr38RouteToken) {
      state.lastNotice = 'Find the optional Caravan Route-Token (in cavern urn Eye #2 or Lv 76 overworld) to bargain 85 dirham!';
      return { event: 'warning', message: state.lastNotice };
    }
    if (state.currency < price) {
      state.lastNotice = `Need ${price} dirham to seal Veylan's contract.`;
      return { event: 'warning', message: state.lastNotice };
    }
    state.currency -= price;
    state.rr38ContractPaid = price;
    state.completed.rr38_contract_76 = true;
    const p = sim.props.find((x) => x.id === 'rr38_contract_76');
    if (p) p.completed = true;
    sim.score += 35;
    state.lastNotice = `Sealed Veylan Covenant Charter for ${price} dirham! Claim Veylan Witness.`;
    return { event: 'victory', message: state.lastNotice };
  }
  return { event: 'info', message: state.lastNotice };
}

// ---- Actions & Interactions ----

export function createV56SluicePuzzle(propId = 'rr30_cistern_sluice'): ActiveV56Puzzle {
  return {
    propId,
    title: 'Ruined Caravan Cistern · Sluice Wheel Sequence',
    elementIdx: 1,
    elementName: 'Water Sluice [RR30]',
    prompt: 'Inspect the three painted valve stations and turn them in ascending tally order: Middle (I), Left (II), Right (III).',
    hint: 'Middle Valve (I) -> Left Valve (II) -> Right Valve (III)',
    steps: [...RR30_SLUICE_VALVES],
    displayOrder: [0, 1, 2],
    entered: [],
    targetOrder: [...RR30_SLUICE_ORDER],
  };
}

export function createActiveV56Puzzle(prop: V56Prop, act: number): ActiveV56Puzzle {
  if (prop.id === 'rr30_cistern_sluice' || prop.id.includes('sluice')) {
    return createV56SluicePuzzle(prop.id);
  }
  let h = 0;
  for (let i = 0; i < prop.id.length; i++) h = (h * 31 + prop.id.charCodeAt(i)) >>> 0;
  const elementIdx = (act + h) % RR56_ELEMENT_PUZZLES.length;
  const ep = RR56_ELEMENT_PUZZLES[elementIdx];
  const parts = ep.answer.split('->').map((s) => s.trim()).filter(Boolean);
  const steps = parts.length >= 3 ? parts.slice(0, 3) : ['Align Fulcrum', 'Set Witness Seal', 'Open Conduit'];
  return {
    propId: prop.id,
    title: prop.label,
    elementIdx,
    elementName: ep.element,
    prompt: ep.prompt,
    hint: ep.answer,
    steps,
    displayOrder: [1, 2, 0],
    entered: [],
  };
}

export function stepV56PuzzleNode(
  state: V56GameState,
  sim: V56SimRuntime,
  stepIdx: number,
): { status: 'step' | 'mismatch' | 'solved'; message: string } {
  const puz = state.activePuzzle;
  if (!puz) return { status: 'mismatch', message: 'No active mechanism puzzle.' };
  const targetSeq = puz.targetOrder ?? [0, 1, 2];
  const expected = targetSeq[puz.entered.length] ?? puz.entered.length;
  if (stepIdx !== expected) {
    puz.entered = [];
    return {
      status: 'mismatch',
      message: puz.targetOrder
        ? 'The water pressure reverses; restart the valve sequence (Middle -> Left -> Right).'
        : `Sequence misaligned! Consult ${puz.elementName} inscription (${puz.steps[0]} first).`,
    };
  }
  puz.entered.push(stepIdx);
  if (puz.entered.length >= targetSeq.length) {
    state.completed[puz.propId] = true;
    const sceneProp = sim.props.find((p) => p.id === puz.propId);
    if (sceneProp) sceneProp.completed = true;
    sim.score += 18;
    state.currency += 24;
    if (state.area === 'temple') {
      for (const e of sim.enemies) e.shielded = false;
    }
    const solvedTitle = puz.title;
    state.activePuzzle = null;
    state.lastNotice = `Solved ${solvedTitle}! (+24 dirham, cistern/sanctuary calibrated).`;
    return { status: 'solved', message: state.lastNotice };
  }
  return {
    status: 'step',
    message: puz.targetOrder
      ? `Valves secured ${puz.entered.length}/${targetSeq.length}.`
      : `Aligned rune ${puz.entered.length}/${puz.steps.length}: ${puz.steps[stepIdx]}.`,
  };
}

export function fleeV56Inquiry(state: V56GameState): { ok: boolean; message: string } {
  if (!state.inquiry || !state.inquiry.active) {
    return { ok: false, message: 'No active Evidence Inquiry.' };
  }
  state.inquiry.active = false;
  state.inquiry.log.push('Traveler withdrew to regroup before the Gate Magistrates.');
  state.lastNotice = 'Withdrew from Evidence Inquiry to regroup at Seven Gates.';
  return { ok: true, message: state.lastNotice };
}

export function completeV56FrontierSurvey(
  state: V56GameState,
  sim: V56SimRuntime,
  actIdx: number
): string {
  const cleanIdx = Math.max(0, Math.min(RR56_FRONTIER_LANDSCAPES.length - 1, actIdx));
  const fr = RR56_FRONTIER_LANDSCAPES[cleanIdx];
  const key = `rr52_frontier_${cleanIdx}`;
  if (!state.completed[key]) {
    state.completed[key] = true;
    state.currency += 30;
    sim.score += 20;
    state.lastNotice = `Surveyed ${fr.name} frontier (${fr.biome} · ${fr.weather})! +30 dirham.`;
  } else {
    state.lastNotice = `${fr.name} frontier charter already certified.`;
  }
  return state.lastNotice;
}

export function completeV56InteriorTrial(
  state: V56GameState,
  sim: V56SimRuntime,
  actIdx: number
): string {
  const cleanIdx = Math.max(0, Math.min(RR56_INTERIORS.length - 1, actIdx));
  const intr = RR56_INTERIORS[cleanIdx];
  const key = `rr53_interior_${cleanIdx}`;
  if (!state.completed[key]) {
    state.completed[key] = true;
    state.currency += 28;
    sim.score += 18;
    state.lastNotice = `Restored ${intr.title} interior (${intr.kind} · ${intr.loot})! +28 dirham.`;
  } else {
    state.lastNotice = `${intr.title} already restored.`;
  }
  return state.lastNotice;
}

export function interactWithV56Prop(
  state: V56GameState,
  sim: V56SimRuntime,
  prop: V56Prop,
): { event: string; message: string; openModal?: string } {
  if (prop.crossRealmTarget) {
    return {
      event: 'portal',
      message: `Opening Waygate to ${prop.crossRealmTarget}...`,
      openModal: `cross_realm:${prop.crossRealmTarget}`,
    };
  }
  if (prop.kind === 'portal' && prop.targetArea) {
    state.area = prop.targetArea;
    populateV56Scene(state, sim);
    if (prop.targetArea === 'workshop' || prop.targetArea === 'forge') {
      state.lessons.guild = true;
      const defaultSlot: V56GearSlot = prop.targetArea === 'forge' ? 'sword' : 'tool';
      state.activeBlueprint = createInitialV56Blueprint(defaultSlot, prop.targetArea, state.workshop);
      return {
        event: 'portal',
        message: `Entered ${prop.targetArea === 'forge' ? 'Historical Forge' : RR56_ARTISANS[state.workshop].name}.`,
        openModal: 'studio',
      };
    }
    return { event: 'portal', message: `Entered ${prop.label}.` };
  }

  if (prop.kind === 'bench') {
    if (prop.id.startsWith('guild_pedestal_')) {
      const idx = Number(prop.id.replace('guild_pedestal_', '')) || 0;
      state.workshop = idx;
      state.lessons.guild = true;
      state.area = 'workshop';
      populateV56Scene(state, sim);
      state.activeBlueprint = createInitialV56Blueprint('tool', 'workshop', idx);
      return { event: 'studio', message: `Selected ${RR56_ARTISANS[idx].name}.`, openModal: 'studio' };
    }
    const isForge = state.area === 'forge' || prop.id.includes('forge');
    const slot: V56GearSlot = isForge ? 'sword' : 'tool';
    state.activeBlueprint = createInitialV56Blueprint(slot, isForge ? 'forge' : 'workshop', state.workshop);
    return { event: 'studio', message: `Opened 3D Workbench.`, openModal: 'studio' };
  }

  if (prop.kind === 'market') {
    state.lessons.market = true;
    return { event: 'market', message: `Opened Market & Equipment Trade.`, openModal: prop.id.startsWith('rr46') ? 'seven_gates' : 'market' };
  }

  if (prop.kind === 'shrine') {
    state.health = state.maxHealth;
    state.aeon.resonance = 100;
    const storyMap: Record<number, number> = { 1: 0, 16: 1, 31: 2, 46: 3, 61: 4 };
    const idx = storyMap[state.lvl];
    if (idx !== undefined && !state.aeon.unlocked.includes(idx)) {
      if (idx === 0 || state.rr32Witnesses[state.lvl]) {
        state.aeon.unlocked.push(idx);
        state.aeon.selected = idx;
        return { event: 'aeon', message: `Attuned Aeon ${RR56_AEONS[idx].name} (${RR56_AEONS[idx].aspect})!`, openModal: 'aeons' };
      }
    }
    return { event: 'heal', message: 'Health & Aeon Resonance restored at the Sanctuary.', openModal: 'aeons' };
  }

  if (prop.kind === 'cache') {
    if (prop.id === 'rr38_capture_equipment_106') {
      if (!state.rr38CaptureKit) {
        if (state.currency < 24) return { event: 'warning', message: 'Humane capture-binding seals cost 24 dirham.' };
        state.currency -= 24;
        state.rr38CaptureKit = true;
        state.rr38CaptureMode = true;
        prop.label = 'Toggle Capture Seals (ON)';
        return { event: 'pickup', message: 'Bought & fitted humane capture-binding seals to Sword & Bow!' };
      }
      state.rr38CaptureMode = !state.rr38CaptureMode;
      prop.label = `Toggle Capture Seals (${state.rr38CaptureMode ? 'ON' : 'OFF'})`;
      return { event: 'select', message: `Humane capture bindings ${state.rr38CaptureMode ? 'fitted to Sword & Bow' : 'removed'}.` };
    }
    if (prop.id.startsWith('rr38_urn_')) {
      if (state.completed[prop.id]) return { event: 'info', message: 'Urn eye already inspected.' };
      state.completed[prop.id] = true;
      prop.completed = true;
      const eyeIdx = Number(prop.id.split('_')[2]) || 0;
      if (eyeIdx === 1) {
        state.rr38RouteToken = true;
        state.currency += 25;
        return { event: 'pickup', message: 'Found authenticated Caravan Route-Token & +25 dirham in center urn eye!' };
      }
      state.health = Math.max(5, state.health - 12);
      state.supply.crystal += 1;
      return { event: 'damage', message: 'False urn trap! -12 HP, recovered +1 crystal.' };
    }
    if (!state.completed[prop.id]) {
      state.completed[prop.id] = true;
      prop.completed = true;
      if (prop.id.startsWith('rr32_secret_cache_')) {
        if (!state.completed[`rr32_secret_seal_${state.lvl}`]) {
          delete state.completed[prop.id];
          prop.completed = false;
          return { event: 'warning', message: 'Open the concealed memory reliquary seal first.' };
        }
        state.rr32SecretRelics[state.lvl] = true;
      }
      if (prop.id === 'rr36_water_61') {
        state.charges += 1;
      }
      state.supply.ore += 2;
      state.supply.timber += 2;
      state.supply.fiber += 2;
      state.supply.hide += 2;
      state.supply.crystal += 1;
      state.currency += 35;
      state.ammo += 6;
      sim.score += 10;
      return { event: 'pickup', message: `Recovered expedition cache (+2 materials, +1 crystal, +35 dirham, +6 arrows).` };
    }
    return { event: 'info', message: 'This expedition cache has already been cleared.' };
  }

  if (prop.kind === 'waystone') {
    state.health = state.maxHealth;
    state.aeon.resonance = Math.min(100, state.aeon.resonance + 35);
    if (!state.completed[prop.id]) {
      state.completed[prop.id] = true;
      prop.completed = true;
      sim.score += 10;
    }
    return { event: 'heal', message: `Waystone attuned in ${RR56_ACTS[state.act]}. Health & Resonance restored.` };
  }

  if (prop.kind === 'npc') {
    const npc = prop.npcId ? RR56_SEVEN_GATES_NPCS[prop.npcId] : undefined;
    if (npc && prop.npcId) {
      state.rr46.talked[prop.npcId] = true;
    }
    state.dialogue = {
      speaker: npc?.name || prop.label,
      role: 'Silk Road Witness',
      text: npc?.quote || `The road through ${RR56_ACTS[state.act]} holds fair measure for those who verify before trusting.`,
      choices: [
        { label: 'Record Testimony', actionId: 'record_testimony' },
        ...(npc?.merchant ? [{ label: 'Open Trade Ledger', actionId: 'open_seven_gates' }] : []),
        { label: 'Continue', actionId: 'close' },
      ],
    };
    return { event: 'dialogue', message: `${state.dialogue.speaker}: ${state.dialogue.text}` };
  }

  if (prop.kind === 'puzzle') {
    if (prop.id === 'rr34_ridge_lever_31') {
      const guard = sim.enemies.find((e) => e.id === 'rr34_ridge_guard_31' && e.hp > 0);
      if (!guard) return { event: 'info', message: 'Ridge guardian is already cleared.' };
      if (guard.hp > guard.maxHp * 0.72) {
        return { event: 'warning', message: 'Stagger the Ridge Guardian with sword or bow strikes first before dropping the counterweight!' };
      }
      guard.hp = 0;
      guard.koTimer = 0.4;
      state.cleared[guard.id] = true;
      state.completed[prop.id] = true;
      prop.completed = true;
      sim.score += 35;
      state.currency += 45;
      return { event: 'victory', message: 'Released counterweight dislodged the staggered Ridge Guardian! +45 dirham.' };
    }
    if (prop.id.startsWith('rr42_bench_')) {
      return { event: 'puzzle', message: `Opened House of Reckoning logic bench.`, openModal: `reckoning:${prop.id.replace('rr42_bench_', '')}` };
    }
    if (prop.id.startsWith('rr46_weight_')) {
      const idx = Number(prop.id.replace('rr46_weight_', ''));
      const wName = RR56_WEIGHT_NAMES[idx] || 'Copper';
      if (!state.rr46.tested.includes(wName)) state.rr46.tested.push(wName);
      if (wName === 'Toll') state.rr46.marked = true;
      return {
        event: 'puzzle',
        message: wName === 'Toll'
          ? 'EXPOSED: The Toll Weight is hollow-core loaded! Qutayba Inquiry unlocked.'
          : `Tested ${wName} Weight (${state.rr46.tested.length}/7): True civic mass.`,
      };
    }
    if (prop.id.startsWith('rr46_lamp_')) {
      const idx = Number(prop.id.replace('rr46_lamp_', ''));
      if (!state.completed[prop.id]) {
        state.completed[prop.id] = true;
        prop.completed = true;
        state.rr46.lamps = Math.min(7, state.rr46.lamps + 1);
      }
      return { event: 'puzzle', message: `Lit Custody Lamp for Gate of ${RR56_GATE_NAMES[idx]} (${state.rr46.lamps}/7).` };
    }
    if (!state.completed[prop.id]) {
      state.activePuzzle = createActiveV56Puzzle(prop, state.act);
      return { event: 'puzzle', message: `Examining ${prop.label}...`, openModal: 'puzzle' };
    }
    return { event: 'info', message: `${prop.label} already calibrated.` };
  }

  if (prop.kind === 'cloister_pedestal') {
    const slotIdx = Number(prop.id.replace('rr51_pedestal_', '')) || 0;
    const cl = (state.rr51Cloister[state.act] ||= { placed: [null, null, null], solved: false });
    cl.placed[slotIdx] = slotIdx;
    if (cl.placed.every((v, i) => v === i)) {
      cl.solved = true;
      sim.score += 25;
      return { event: 'victory', message: `Waymark Cloister Confluence Resonated! Sentinel exposed.` };
    }
    return { event: 'puzzle', message: `Placed ${RR56_CLOISTER_SIGNS[slotIdx]} sign on pedestal ${slotIdx + 1}/3.` };
  }

  if (prop.kind === 'witness') {
    if (prop.id === 'rr46_qutayba_challenge') {
      if (!state.rr46.marked) {
        return { event: 'warning', message: 'Test the Toll Weight in the Storehouse first to expose the hollow fraud.' };
      }
      state.inquiry = {
        active: true,
        turn: 1,
        actor: 'yohannan',
        queue: ['yohannan', 'mariam', 'enemy'],
        enemy: { name: 'Qutayba the False Weigher', hp: 50, maxHp: 50, atk: 8, def: 4, spd: 7 },
        members: {
          mariam: { name: 'Mariam', hp: 32, maxHp: 32, mp: 24, maxMp: 24, atk: 5, def: 2, spd: 12, guard: false },
          yohannan: { name: 'Yohannan', hp: 55, maxHp: 55, mp: 10, maxMp: 10, atk: 11, def: 4, spd: 9, guard: false },
        },
        log: ['The marked Toll weight establishes formal grounds for an Inquiry.'],
      };
      return { event: 'combat', message: 'Evidence Inquiry begun against Qutayba!', openModal: 'seven_gates' };
    }
    if (prop.id === 'rr46_ink_seal') {
      state.rr46.inkSeal = true;
      state.completed[prop.id] = true;
      prop.completed = true;
      return { event: 'victory', message: 'Ink-Truth Seal recovered! Archival honesty restored.' };
    }
    if (prop.id === 'rr37_final_witness') {
      if (sim.enemies.some((e) => e.id === 'rr37_final_oathkeeper' && e.hp > 0)) {
        return { event: 'warning', message: 'Defeat the Final Oathkeeper Sentinel before freeing the Road Covenant.' };
      }
      state.rr37Finished = true;
      state.completed[prop.id] = true;
      prop.completed = true;
      sim.score += 100;
      return { event: 'victory', message: 'THE LAST UNBINDING: The Caravan Covenant is freed across all 10 Silk Road Acts!', openModal: 'ending' };
    }
    if (prop.id === 'rr32_oath_witness_76' && (!state.cleared.rr38_oath_champion_76 || !state.completed.rr38_contract_76)) {
      return { event: 'warning', message: 'Defeat the Oath Champion and finalize Veylan’s binding contract first.' };
    }
    if (prop.id === 'rr32_memory_witness_91' && (!state.completed.rr32_memory_align_91 || !state.cleared.rr38_tide_sentinel_91)) {
      return { event: 'warning', message: 'Illuminate the 6 memorials and defeat the Flooded Sentinel first.' };
    }
    if (prop.id === 'rr32_chorus_witness_106' && !state.completed.rr32_chorus_place_106) {
      return { event: 'warning', message: 'Place the Tuning Reed & Chime of Accord after captures and duels first.' };
    }
    if (sim.enemies.some((e) => e.boss && e.hp > 0)) {
      return { event: 'warning', message: 'Defeat the sanctuary guardian before claiming the witness.' };
    }
    state.rr32Witnesses[state.lvl] = true;
    state.completed[prop.id] = true;
    prop.completed = true;
    if (state.area === 'aeon_cave') state.rr32SideComplete[state.lvl] = true;
    const match = RR56_AEONS.find((a) => a.unlockLevel === state.lvl);
    if (match && !state.aeon.unlocked.includes(match.index)) {
      state.aeon.unlocked.push(match.index);
      state.aeon.selected = match.index;
    }
    sim.score += 35;
    return { event: 'aeon', message: `Witnessed & attuned at Level ${state.lvl}!` };
  }

  // Regional mechanical interactions (RR33 / RR34 / RR35 / RR36 / RR37 / RR38)
  if (prop.id === 'rr33_aurelia_16') {
    return { event: 'warning', message: 'Stand near this Wind Standard and press P / Summon Aeon with Aurelia selected!' };
  }
  if (prop.id === 'rr33_rootward_16') {
    return { event: 'warning', message: 'Defeat both Orchard Root-Wards (Left w/ Sword, Right w/ Bow) and the Guardian!' };
  }
  if (prop.id === 'rr33_healer_16') {
    if (state.charges < 1) return { event: 'warning', message: 'Need 1 Herbal Tonic [C] to treat the wounded worker.' };
    state.charges -= 1;
    state.health = Math.min(state.maxHealth, state.health + 25);
  }
  if (prop.id === 'rr33_ferry_chain_16' && sim.enemies.some((e) => e.id === 'rr33_river_fin_16' && e.hp > 0)) {
    return { event: 'warning', message: 'Defeat the distant River Fin Ambusher with Bowfire [F] before releasing the winch!' };
  }
  if (prop.id === 'rr33_flame_sphere_16') state.rr33CarryFlame = true;
  if (prop.id === 'rr33_fire_recess_16') {
    if (!state.rr33CarryFlame) return { event: 'warning', message: 'Lift the Ember Vessel from its stand first.' };
    state.rr33CarryFlame = false;
  }
  if (prop.id === 'rr33_lens_16') state.rr33CarryLens = true;
  if (prop.id === 'rr33_pedestal_16') {
    if (!state.rr33CarryLens) return { event: 'warning', message: 'Take the Recovered Jade Lens before working the pedestal.' };
    state.rr33CarryLens = false;
  }

  if (prop.id === 'rr34_veridia_31') {
    return { event: 'warning', message: 'Summon Veridia beside this Survey Obelisk to demonstrate storm resonance!' };
  }
  if (prop.id === 'rr34_wind_31') {
    if (!state.aeon.unlocked.includes(1)) return { event: 'warning', message: 'Attune Veridia at Khotan Lv 16 before attempting the Wind Loom.' };
    const cues = ['west', 'east', 'still', 'west'];
    state.dialogue = {
      speaker: RR56_GUIDES[state.char],
      role: 'Veridia Wind-Loom Drill',
      text: `Vane points ${cues[state.rr34WindProgress % 4]} (${state.rr34WindProgress}/4). Open which channel?`,
      choices: [
        { label: 'West', actionId: 'rr34_wind_w' },
        { label: 'Center', actionId: 'rr34_wind_c' },
        { label: 'East', actionId: 'rr34_wind_e' },
      ],
    };
    return { event: 'dialogue', message: 'Examining the bronze wind-loom vane.' };
  }
  if (prop.id === 'rr34_relay_start_31') {
    sim.relayActive = true;
    sim.relayTimer = 40;
    state.completed[prop.id] = true;
    prop.completed = true;
    return { event: 'warning', message: '40-Second Waymark Relay started! Ring West, East, and Central Witness bells quickly!' };
  }
  if (prop.id === 'rr34_relay_3_31' && (!state.completed.rr34_relay_1_31 || !state.completed.rr34_relay_2_31)) {
    return { event: 'warning', message: 'Ring both Western and Eastern waymark bells before closing the relay.' };
  }
  if (prop.id === 'rr34_crane_31' && (!state.completed.rr34_rod_1_31 || !state.completed.rr34_rod_2_31 || !state.completed.rr34_rod_3_31)) {
    return { event: 'warning', message: 'Recover all 3 Conductor Rods in the hold before charging the crane hoist.' };
  }
  if (prop.id === 'rr34_ship_rescue_31' && sim.enemies.some((e) => e.id === 'rr34_canal_machine_31' && e.hp > 0)) {
    return { event: 'warning', message: 'Defeat the Canal Machine before freeing the archive courier.' };
  }

  if (prop.id === 'rr35_duel_46') {
    if (!state.aeon.unlocked.includes(2)) return { event: 'warning', message: 'Attune Aegiron at Niya Lv 31 before challenging the Sand-Witness.' };
    state.rr35DuelActive = true;
    return { event: 'warning', message: 'Sand-Witness challenged! Strike/summon Aegiron against the witness!' };
  }
  if (prop.id === 'rr35_lantern_46') state.rr35Insulated = true;
  if (prop.id === 'rr35_inkproof_46' && (!state.completed.rr35_fragment_a_46 || !state.completed.rr35_fragment_b_46 || !state.completed.rr35_fragment_c_46)) {
    return { event: 'warning', message: 'Collect Fragments A, B, and C before analyzing the ink.' };
  }
  if (prop.id === 'rr35_folio_46') state.rr35Folio = true;
  if (prop.id === 'rr35_brass_46') state.rr35Brass = true;
  if (prop.id === 'rr35_recess_46') {
    if (!state.rr35Folio || !state.rr35Brass) return { event: 'warning', message: 'Carry both the Witness Folio and Brass Weight to the Testimony Balance.' };
    state.rr35Folio = false;
    state.rr35Brass = false;
  }

  if (prop.id === 'rr36_hoist_range_61') {
    if (!state.completed.rr36_hoist_brake_61) return { event: 'warning', message: 'Inspect the Cargo-Hoist Brake first.' };
    state.rr36HoistRange = state.rr36HoistRange === 'far' ? 'near' : 'far';
    prop.label = `Move Hoist Carriage (Currently ${state.rr36HoistRange.toUpperCase()})`;
    return { event: 'select', message: `Carriage moved to ${state.rr36HoistRange.toUpperCase()}! FAR allows bow aerial strike; NEAR allows blade/Aeon finisher.` };
  }
  if (prop.id === 'rr36_refuge_shelter_61') {
    if (state.charges < 1) return { event: 'warning', message: 'Bring at least 1 Tonic [C] for the sheltered families.' };
    state.charges -= 1;
  }
  if (prop.id === 'rr36_refuge_cipher_61') {
    state.dialogue = {
      speaker: RR56_GUIDES[state.char],
      role: 'Turfan Refuge Census',
      text: 'The ledger lists 1 eastern, 2 central, and 1 western intact caravan (plus 2 damaged wrecks). Total intact caravans?',
      choices: [
        { label: 'Four', actionId: 'rr36_census_four' },
        { label: 'Six', actionId: 'rr36_census_wrong' },
        { label: 'Eight', actionId: 'rr36_census_wrong' },
      ],
    };
    return { event: 'dialogue', message: 'Verifying intact Turfan caravan count...' };
  }
  if (prop.id === 'rr36_fracture_crystal_61') {
    if (sim.enemies.some((e) => e.id === 'rr36_fort_engine_61' && e.hp > 0)) {
      return { event: 'warning', message: 'Defeat the Ember Watchfort Engine first.' };
    }
    state.rr36Fracture = true;
  }
  if (prop.id === 'rr36_copper_61') state.rr36Copper = true;
  if (prop.id === 'rr36_socket_61') {
    if (!state.rr36Copper) return { event: 'warning', message: 'Recover the Copper Conduction Seal first.' };
    state.rr36Copper = false;
  }
  if (prop.id === 'rr36_glass_61') state.rr36Glass = true;
  if (prop.id === 'rr36_pedestal_61') {
    if (!state.rr36Glass) return { event: 'warning', message: 'Retrieve the Blue Glass Calibration Disc first.' };
    state.rr36Glass = false;
  }
  if (prop.id === 'rr36_memory_61' && !state.rr36Fracture) {
    return { event: 'warning', message: 'Recover the Fractured Crossing Crystal from Turfan Watchfort first.' };
  }

  if (prop.id === 'rr37_150_census') {
    state.dialogue = {
      speaker: RR56_GUIDES[state.char],
      role: 'Samarkand Evacuation Census',
      text: 'Three caravans returned from the south, two from the west, and one from the east. Total arrived?',
      choices: [
        { label: 'Six caravans', actionId: 'rr37_census_six' },
        { label: 'Five caravans', actionId: 'rr37_census_wrong' },
        { label: 'Eight caravans', actionId: 'rr37_census_wrong' },
      ],
    };
    return { event: 'dialogue', message: 'Reconciling Samarkand survivor census...' };
  }
  if (prop.id === 'rr38_contract_76') {
    if (sim.enemies.some((e) => e.id === 'rr38_oath_champion_76' && e.hp > 0)) {
      return { event: 'warning', message: 'Defeat the Oathbound Cavern Champion first.' };
    }
    state.dialogue = {
      speaker: 'Veylan Oath-Keeper',
      role: 'Caravan Covenant Contract',
      text: `Veylan demands 120 dirham for the covenant charter.${state.rr38RouteToken ? ' (Route-Token detected: 85 dirham bargain available!)' : ''}`,
      choices: [
        { label: 'Accept Contract (120 dirham)', actionId: 'rr38_pay_120' },
        { label: 'Bargain w/ Route-Token (85 dirham)', actionId: 'rr38_pay_85' },
        { label: 'Decline for now', actionId: 'close' },
      ],
    };
    return { event: 'dialogue', message: 'Negotiating Veylan binding contract...' };
  }
  if (prop.id === 'rr38_chorus_mode_106') {
    const modes: Array<'accord' | 'mend' | 'strike'> = ['accord', 'mend', 'strike'];
    state.rr38ChorusMode = modes[(modes.indexOf(state.rr38ChorusMode) + 1) % modes.length];
    prop.label = `Set Threefold Chorus Command (${state.rr38ChorusMode})`;
    return { event: 'select', message: `Threefold Chorus command set to ${state.rr38ChorusMode.toUpperCase()}.` };
  }
  if (prop.id.startsWith('rr38_memorial_')) {
    const memLv = Number(prop.id.split('_')[2]) || 1;
    if (!state.completed.rr32_memory_read_91) return { event: 'warning', message: 'Read the Register of Six Authentic Temple Relics first.' };
    if (memLv !== 1 && !state.rr32SecretRelics[memLv]) {
      return { event: 'warning', message: `Temple Lv ${memLv} concealed memory reliquary not yet recovered! Visit Temple Lv ${memLv} first.` };
    }
    state.rr38Memorials[memLv] = true;
  }
  if (prop.id === 'rr32_memory_align_91') {
    const count = [1, 16, 31, 46, 61, 76].filter((m) => state.rr38Memorials[m]).length;
    if (count < 6) return { event: 'warning', message: `Authenticate all 6 temple memorials first (${count}/6).` };
  }
  if (prop.id === 'rr32_chorus_place_106') {
    const caps = RR56_BEASTS.filter((_, i) => state.rr38Captures[i]).length;
    const duels = [0, 1, 2, 3, 4].filter((i) => state.rr38Duels[i]).length;
    if (!state.completed.rr32_chorus_reed_106 || !state.completed.rr32_chorus_bell_106) {
      return { event: 'warning', message: 'Recover both the Tuning Reed & Chime of Accord from Lv 106 overworld first.' };
    }
    if (caps < 12) return { event: 'warning', message: `Capture all 12 Silk Road creatures with humane seals (${caps}/12).` };
    if (duels < 5) return { event: 'warning', message: `Defeat all 5 Aeon Oath Echo duels using a different summoned Aeon (${duels}/5).` };
  }

  // Generic quest / training steps
  if (!state.completed[prop.id]) {
    state.completed[prop.id] = true;
    prop.completed = true;
    sim.score += 10;
    if (prop.id.startsWith('rr31_warning_')) {
      sim.escapeActive = true;
      sim.escapeTimer = 60;
      return { event: 'warning', message: 'Crossing collapsing! Reach Northern Refuge in 60s!' };
    }
    if (prop.id.startsWith('rr31_refuge_')) {
      sim.escapeActive = false;
      state.currency += 45;
      return { event: 'victory', message: 'Escaped the collapsing crossing! +45 dirham.' };
    }
    if (prop.id === 'rr34_relay_3_31' && sim.relayActive) {
      sim.relayActive = false;
      state.rr34RelayTime = Math.max(0, Number((40 - sim.relayTimer).toFixed(1)));
      state.rr34RelayWon = sim.relayTimer > 0;
      if (state.rr34RelayWon) {
        state.currency += 80;
        sim.score += 35;
        return { event: 'victory', message: `Waymark Relay won in ${state.rr34RelayTime}s! +80 dirham.` };
      }
      return { event: 'confirm', message: 'Waymark Relay completed!' };
    }
    if (prop.id === 'training_supplies' || prop.id === 'rr33_ropes_16' || prop.id === 'rr34_scout_31' || prop.id === 'rr35_scout_46' || prop.id === 'rr36_survey_61' || prop.id.endsWith('_intro')) {
      state.supply.fiber += 3;
      state.supply.timber += 2;
      state.ammo += 10;
      state.charges += 2;
      state.currency += 25;
    }
    if (prop.id === 'rr37_150_report' || prop.id === 'rr36_report_61' || prop.id === 'rr35_evidence_46') {
      state.currency += 65;
      sim.score += 25;
    }
    return { event: 'confirm', message: `Completed: ${prop.label}.` };
  }

  return { event: 'info', message: prop.label };
}

function checkV56CombatGuard(
  state: V56GameState,
  sim: V56SimRuntime,
  e: V56Enemy,
  source: 'sword' | 'bow' | 'aeon',
  aeonIdx?: number,
): string | null {
  if (e.shielded) return `${e.name} is shielded! Activate sanctuary mechanisms first.`;
  const id = e.id;
  if (id === 'rr33_rootward_left_16' && source !== 'sword') return 'Near Root-Ward is armored against arrows! Sever with Sword [Space].';
  if (id === 'rr33_rootward_right_16' && source !== 'bow') return 'High Root-Ward cannot be reached by sword! Strike with Bow [F].';
  if (id === 'rr33_rootguardian_16' && (!state.cleared.rr33_rootward_left_16 || !state.cleared.rr33_rootward_right_16)) {
    return 'Both living Root-Wards shield the Orchard Guardian! Defeat both first.';
  }
  if (id === 'rr33_river_fin_16') {
    if (!state.completed.rr33_ferry_deck_16) return 'Secure the ferry cargo lashings first.';
    if (source === 'sword') return 'River Fin Ambusher is out of sword reach! Use Bow [F] or Aeon.';
  }
  if (id === 'rr33_current_16' && !state.completed.rr33_ferry_chain_16) return 'Release the ferry anchor winch first.';
  if (id === 'rr34_distant_31' && (!state.completed.rr34_deck_31 || source === 'sword')) return 'Secure cargo lashings and strike Distant Raider with Bow [F].';
  if (id === 'rr34_canal_machine_31' && !state.completed.rr34_crane_31) return 'Charge conductors & crane hoist first.';
  if (id === 'rr34_head_31' && source === 'sword') return 'Elevated Signal Head requires Bow [F] or ranged Aeon.';
  if ((id === 'rr34_siege_core_31' || id === 'rr34_siege_second_31') && (!state.cleared.rr34_arm_left_31 || !state.cleared.rr34_arm_right_31 || !state.cleared.rr34_head_31)) {
    return 'Clear both Assault Arms and the Elevated Head first.';
  }
  if (id === 'rr35_optional_witness_46' && (!state.rr35DuelActive || source !== 'aeon' || aeonIdx !== 2)) {
    return 'Accept the duel marker and summon Aegiron to answer the Sand-Witness.';
  }
  if (id === 'rr35_ambusher_46' && (!state.completed.rr35_deck_46 || source === 'sword')) return 'Secure the skiff and strike from range with Bow [F].';
  if (id === 'rr35_ferry_engine_46' && !state.completed.rr35_cage_46) return 'Release the submerged drive cage first.';
  if (id === 'rr35_changing_46') {
    if (!state.completed.rr35_read_resonance_46) return 'Read the Changing Resonance Tablet before attacking!';
    const expected: 'sword' | 'bow' | 'aeon' = state.rr35GroveHits === 0 ? 'sword' : state.rr35GroveHits === 1 ? 'bow' : 'aeon';
    if (state.rr35GroveHits < 3 && (source !== expected || (expected === 'aeon' && aeonIdx !== 2))) {
      return `Shifting Ward phase ${state.rr35GroveHits + 1}/3 requires ${expected === 'aeon' ? 'summoning Aegiron' : expected.toUpperCase()}!`;
    }
    if (state.rr35GroveHits < 3) state.rr35GroveHits += 1;
  }
  if (id === 'rr35_suppressor_46' && (source === 'sword' || !state.completed.rr35_calibrate_46)) return 'Calibrate current and shoot the raised Suppressor with Bow [F].';
  if (id === 'rr35_salt_engine_46' && !state.cleared.rr35_suppressor_46) return 'Destroy the Summoning Suppressor Tower first.';
  if (id === 'rr35_veil_46' && source === 'sword') return 'Shadow Witness repels close blades; strike with Bow [F] or Aegiron.';
  if (id === 'rr36_aerial_warden_61') {
    if (!state.completed.rr36_hoist_brake_61) return 'Inspect the hoist brake before fighting.';
    if (e.hp > e.maxHp * 0.5 && (state.rr36HoistRange === 'near' || source !== 'bow')) {
      return 'Airborne Lift Guardian is across the gulf! Set Hoist to FAR and land Bow [F] shots!';
    }
    if (e.hp <= e.maxHp * 0.5 && (state.rr36HoistRange === 'far' || source === 'bow')) {
      return 'Move Hoist Carriage to NEAR and defeat the grounded guardian with Sword [Space] or Aeon!';
    }
  }
  if (id.startsWith('rr36_fort_') && (!state.completed.rr36_coupler_a_61 || !state.completed.rr36_coupler_b_61 || !state.completed.rr36_coupler_c_61)) {
    return 'Disable all three watchfort couplers first.';
  }
  if (id === 'rr36_cinder_ward_61' && source === 'sword') return 'Cinder Ward repels blades! Strike with Bow [F] or Aeon.';
  if ((id === 'rr37_91_archer' || id === 'rr37_121_archer' || id === 'rr37_150_siege_bow') && source === 'sword') {
    return 'High parapet archer must be struck with Bow [F] or Aeon!';
  }
  if (id === 'rr37_final_oathkeeper' && (!state.cleared.rr37_binder_first || !state.cleared.rr37_binder_second)) {
    return 'Defeat both Pact Binders before confronting the Final Oathkeeper!';
  }
  if (id.startsWith('rr38_capture_')) {
    if (!state.rr38CaptureKit || !state.rr38CaptureMode) return 'Purchase/fit Humane Capture-Binding Seals in Lv 106 Overworld first!';
    if (source === 'aeon') return 'Deliver capture finishing blows with Sword or Bow, not Aeon summons.';
  }
  if (id.startsWith('rr38_duel_')) {
    const oppIdx = Number(id.split('_')[2]) || 0;
    if (source !== 'aeon' || aeonIdx === undefined || aeonIdx === oppIdx) {
      return `Aeon Witness Duel: summon an attuned Aeon DIFFERENT from ${RR56_AEONS[oppIdx]?.name}!`;
    }
  }
  return null;
}

function handleV56EnemyDefeated(state: V56GameState, sim: V56SimRuntime, e: V56Enemy): void {
  e.koTimer = 0.45;
  state.cleared[e.id] = true;
  if (e.id === 'rr33_rootguardian_16') {
    state.completed.rr33_rootward_16 = true;
    const p = sim.props.find((x) => x.id === 'rr33_rootward_16');
    if (p) p.completed = true;
    state.lastNotice = 'Orchard Guardian defeated! Rest at the Khotan Jade Waystone.';
  } else if (e.id === 'rr33_thornlord_16') {
    state.currency += 80;
    state.supply.crystal += 2;
    state.lastNotice = 'Optional Thornlord defeated! +80 dirham, +2 crystals.';
  } else if (e.id === 'rr34_ridge_guard_31') {
    state.lastNotice = 'Armored Ridge Guardian defeated! Speak to the Niya Council.';
  } else if (e.id === 'rr35_optional_witness_46') {
    state.rr35DuelActive = false;
    state.completed.rr35_duel_46 = true;
    state.aeon.resonance = Math.min(100, state.aeon.resonance + 25);
    state.supply.crystal += 2;
    state.lastNotice = 'Optional Sand-Witness Aegiron duel won! +25% Resonance, +2 crystals.';
  } else if (e.id === 'rr36_aerial_warden_61') {
    state.rr36HoistRange = 'near';
    state.lastNotice = 'Aerial Lift Guardian defeated!';
  } else if (e.id.startsWith('rr38_capture_')) {
    const idx = Number(e.id.split('_')[2]) || 0;
    state.rr38Captures[idx] = true;
    const capCount = RR56_BEASTS.filter((_, i) => state.rr38Captures[i]).length;
    state.lastNotice = `Humane capture recorded: ${RR56_BEASTS[idx]?.name} (${capCount}/12)!`;
  } else if (e.id.startsWith('rr38_duel_')) {
    const idx = Number(e.id.split('_')[2]) || 0;
    state.rr38Duels[idx] = true;
    state.aeon.resonance = Math.min(100, state.aeon.resonance + 30);
    state.lastNotice = `Aeon Witness Duel ${idx + 1}/5 won!`;
  }
}

// ---- Simulation Loop (Clamped dt, Hitstop, Enemy AI, Telegraphs, Combat, Ecology) ----

export function stepV56Simulation(
  state: V56GameState,
  sim: V56SimRuntime,
  input: V56InputState,
  rawDt: number,
): string[] {
  const events: string[] = [];
  if (sim.paused || sim.status !== 'playing') return events;
  const dt = Math.min(0.05, Math.max(0.001, rawDt));

  // Road Time Progression
  if (state.roadTime.clockEnabled) {
    state.roadTime.hour = (state.roadTime.hour + (dt * 24) / Math.max(30, state.roadTime.dayLengthSec)) % 24;
  }

  // Decaying visual FX timers
  sim.shakeTrauma = Math.max(0, sim.shakeTrauma - dt * 1.8);
  sim.guideFlash = Math.max(0, sim.guideFlash - dt);
  sim.attackCooldown = Math.max(0, sim.attackCooldown - dt);
  sim.bowCooldown = Math.max(0, sim.bowCooldown - dt);
  state.aeon.cooldown = Math.max(0, state.aeon.cooldown - dt);

  if (sim.hitstop > 0) {
    sim.hitstop = Math.max(0, sim.hitstop - dt);
    return events;
  }

  // Movement & Orientation
  const spdMul = state.veil ? 1.38 : sim.diveDepth > 0 ? 0.85 : 1.0;
  const moveSpeed = 10.5 * spdMul;
  const len = Math.hypot(input.moveX, input.moveZ);
  if (len > 0.01) {
    const nx = input.moveX / len;
    const nz = input.moveZ / len;
    const stepX = nx * moveSpeed * dt;
    const stepZ = nz * moveSpeed * dt;
    sim.playerX = Math.max(-48, Math.min(48, sim.playerX + stepX));
    sim.playerZ = Math.max(-48, Math.min(48, sim.playerZ + stepZ));
    sim.playerYaw = Math.atan2(nx, nz);
    const dist = Math.hypot(stepX, stepZ);
    sim.distanceTraveled += dist;
    if (sim.distanceTraveled > 6) state.lessons.moved = true;
  }
  if (Math.abs(input.turn) > 0.01) {
    sim.playerYaw += input.turn * 2.6 * dt;
    state.lessons.turned = true;
  }

  // Vertical Jump
  if (input.jumpPressed && sim.playerY <= 0.01 && sim.diveDepth <= 0) {
    sim.playerVy = 8.4;
    events.push('step');
  }
  sim.playerVy -= 22 * dt;
  sim.playerY = Math.max(0, sim.playerY + sim.playerVy * dt);
  if (sim.playerY === 0) sim.playerVy = 0;

  // Toggle Animal Veil [V]
  if (input.veilPressed) {
    state.veil = !state.veil;
    events.push('select');
    state.lastNotice = state.veil
      ? `Animal Veil Active: ${RR56_FORMS[state.char]} (+38% speed, spirit scent).`
      : 'Returned to Traveler form.';
  }

  // Dive / Submerged Exploration [O]
  if (input.divePressed) {
    const nearPool = sim.ecology.find(
      (n) => (n.type === 'deepwater' || n.type === 'shallow') && Math.hypot(n.x - sim.playerX, n.z - sim.playerZ) < 6,
    );
    if (nearPool) {
      sim.diveDepth = sim.diveDepth > 0 ? 0 : 1.8;
      events.push(sim.diveDepth > 0 ? 'dive' : 'surface');
      if (sim.diveDepth > 0 && !state.completed[`dive_find_${nearPool.id}`]) {
        state.completed[`dive_find_${nearPool.id}`] = true;
        state.supply.crystal += 1;
        state.currency += 22;
        sim.score += 15;
        state.lastNotice = 'Submerged relic recovered! +1 Resonant crystal, +22 dirham.';
      }
    }
  }

  // Heal [C]
  if (input.healPressed) {
    if (state.charges > 0 && state.health < state.maxHealth) {
      state.charges -= 1;
      const healAmt = 38 + (state.supplyTiers.tonic || 0) * 8;
      state.health = Math.min(state.maxHealth, state.health + healAmt);
      events.push('heal');
      state.lastNotice = `Apothecary poultice applied (+${healAmt} HP, ${state.charges} charges left).`;
    }
  }

  // Guide Spirit Power [H]
  if (input.guidePressed) {
    sim.guideFlash = 3.0;
    state.guideUses[state.area] = (state.guideUses[state.area] || 0) + 1;
    for (const e of sim.enemies) {
      if (Math.hypot(e.x - sim.playerX, e.z - sim.playerZ) < 12) {
        e.windupTimer = 0;
        e.cooldownTimer = Math.max(e.cooldownTimer, 1.8);
      }
    }
    events.push('summon');
    state.lastNotice = `${RR56_GUIDES[state.char]} reveals path & disrupts hostile focus.`;
  }

  // Summon Selected Aeon [P / button]
  if (input.aeonPressed) {
    const idx = state.aeon.selected;
    const aeon = RR56_AEONS[idx];
    if (aeon && state.aeon.unlocked.includes(idx) && state.aeon.resonance >= aeon.cost && state.aeon.cooldown <= 0) {
      state.aeon.resonance -= aeon.cost;
      state.aeon.cooldown = 4.0;
      const bonus = getEquippedPower(state, 'accessory') * 2;
      if (idx === 1 || idx === 6 || (idx === 7 && state.rr38ChorusMode === 'mend')) {
        state.health = Math.min(state.maxHealth, state.health + 45 + bonus);
      }
      if (state.lvl === 16 && idx === 0 && !state.completed.rr33_aurelia_16) {
        const std = sim.props.find((p) => p.id === 'rr33_aurelia_16');
        if (std && Math.hypot(std.x - sim.playerX, std.z - sim.playerZ) < 8) {
          state.completed.rr33_aurelia_16 = true;
          std.completed = true;
          sim.score += 20;
        }
      }
      if (state.lvl === 31 && idx === 1 && !state.completed.rr34_veridia_31) {
        const ob = sim.props.find((p) => p.id === 'rr34_veridia_31');
        if (ob && Math.hypot(ob.x - sim.playerX, ob.z - sim.playerZ) < 8) {
          state.completed.rr34_veridia_31 = true;
          ob.completed = true;
          sim.score += 20;
        }
      }
      const strikeMult = idx === 7 && state.rr38ChorusMode === 'strike' ? 1.45 : 1.0;
      for (const e of sim.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - sim.playerX, e.z - sim.playerZ) < 15) {
          const guardMsg = checkV56CombatGuard(state, sim, e, 'aeon', idx);
          if (guardMsg) {
            state.lastNotice = guardMsg;
            continue;
          }
          const dmg = Math.round((28 + bonus) * strikeMult);
          e.hp = Math.max(0, e.hp - dmg);
          e.hitFlash = 0.2;
          if (e.hp <= 0) {
            handleV56EnemyDefeated(state, sim, e);
            sim.score += e.boss ? 45 : 15;
          }
        }
      }
      sim.shakeTrauma = 0.45;
      events.push('summon');
      if (!state.lastNotice.includes('duel') && !state.lastNotice.includes('captured')) {
        state.lastNotice = `Summoned ${aeon.name} (${aeon.aspect})!`;
      }
    }
  }

  // Blast Rock / Masonry [K]
  if (input.blastPressed && state.bombs > 0) {
    state.bombs -= 1;
    events.push('explode');
    sim.shakeTrauma = 0.6;
    const radius = 8 + (state.supplyTiers.bombs || 0) * 2;
    for (const n of sim.ecology) {
      if (!n.broken && (n.type === 'secret' || n.type === 'ore') && Math.hypot(n.x - sim.playerX, n.z - sim.playerZ) < radius) {
        n.broken = true;
        state.rr48Nodes[n.id] = { hits: n.maxHits, broken: true, shaken: true };
        state.supply.ore += 3;
        state.currency += 30;
        sim.score += 18;
        events.push('secret');
        state.lastNotice = 'Charge breached secret masonry! +3 Iron Ore, +30 dirham.';
      }
    }
  }

  // Nearby Cycling [T] & Z-Lock [Z]
  const nearbyList = sim.props.filter((p) => Math.hypot(p.x - sim.playerX, p.z - sim.playerZ) < 6.5);
  if (input.cycleNearbyPressed && nearbyList.length > 0) {
    sim.nearbyIndex = (sim.nearbyIndex + 1) % nearbyList.length;
    events.push('select');
  }
  const activeNearby = nearbyList.length > 0 ? nearbyList[sim.nearbyIndex % nearbyList.length] : null;
  sim.nearbyId = activeNearby?.id ?? null;

  if (input.zLockPressed) {
    if (sim.zLockId) {
      sim.zLockId = null;
      events.push('untarget');
    } else {
      let best: { id: string; dist: number } | null = null;
      for (const e of sim.enemies) {
        if (e.hp <= 0) continue;
        const d = Math.hypot(e.x - sim.playerX, e.z - sim.playerZ);
        if (d < 24 && (!best || d < best.dist)) best = { id: e.id, dist: d };
      }
      if (best) {
        sim.zLockId = best.id;
        events.push('target');
      }
    }
  }

  // Interact [E]
  if (input.interactPressed && activeNearby) {
    const res = interactWithV56Prop(state, sim, activeNearby);
    events.push(res.event);
    state.lastNotice = res.message;
  }

  // Sword Swing [Space]
  if (input.swordPressed && sim.attackCooldown <= 0) {
    sim.attackCooldown = 0.34;
    events.push('swing');
    const swordPower = 16 + getEquippedPower(state, 'sword') * 2 + (state.phase === 0 ? 4 : 0);
    let hitAny = false;
    for (const e of sim.enemies) {
      if (e.hp <= 0) continue;
      if (Math.hypot(e.x - sim.playerX, e.z - sim.playerZ) <= 4.2) {
        const guardMsg = checkV56CombatGuard(state, sim, e, 'sword');
        if (guardMsg) {
          events.push('warning');
          state.lastNotice = guardMsg;
          continue;
        }
        e.hp = Math.max(0, e.hp - swordPower);
        e.hitFlash = 0.16;
        const dx = e.x - sim.playerX;
        const dz = e.z - sim.playerZ;
        const m = Math.max(0.1, Math.hypot(dx, dz));
        e.x += (dx / m) * 1.1;
        e.z += (dz / m) * 1.1;
        hitAny = true;
        if (e.hp <= 0) {
          handleV56EnemyDefeated(state, sim, e);
          state.currency += e.boss ? 65 : 18;
          sim.score += e.boss ? 40 : 12;
          events.push('defeat');
        }
      }
    }
    // Check salvageable ecology nodes too
    for (const eco of sim.ecology) {
      if (!eco.broken && Math.hypot(eco.x - sim.playerX, eco.z - sim.playerZ) <= 3.6) {
        eco.hits += 1;
        events.push(eco.type === 'tree' || eco.type === 'crate' || eco.type === 'barrel' ? 'wood' : 'stone');
        if (eco.hits >= eco.maxHits) {
          eco.broken = true;
          state.rr48Nodes[eco.id] = { hits: eco.hits, broken: true, shaken: true };
          const dropMat: V56MaterialKey = eco.type === 'ore' ? 'ore' : eco.type === 'tree' ? 'timber' : eco.type === 'grass' || eco.type === 'bush' ? 'fiber' : 'hide';
          state.supply[dropMat] += 2;
          sim.drops.push({
            id: `drop_${eco.id}`,
            x: eco.x,
            z: eco.z,
            label: `+2 ${RR56_MATERIALS[dropMat].label}`,
            kind: 'material',
            mat: dropMat,
            amount: 2,
            collected: true,
          });
        }
      }
    }
    if (hitAny) {
      state.lessons.sword = true;
      sim.hitstop = 0.04;
      sim.shakeTrauma = 0.3;
      events.push('impact');
    }
  }

  // Bow Shot [F]
  if (input.bowPressed && sim.bowCooldown <= 0 && state.ammo > 0) {
    state.ammo -= 1;
    sim.bowCooldown = 0.42;
    events.push('bow');
    let dirX = Math.sin(sim.playerYaw);
    let dirZ = Math.cos(sim.playerYaw);
    if (sim.zLockId) {
      const target = sim.enemies.find((e) => e.id === sim.zLockId && e.hp > 0);
      if (target) {
        const d = Math.max(0.1, Math.hypot(target.x - sim.playerX, target.z - sim.playerZ));
        dirX = (target.x - sim.playerX) / d;
        dirZ = (target.z - sim.playerZ) / d;
      }
    }
    const bowDmg = 14 + getEquippedPower(state, 'bow') * 2 + (state.supplyTiers.arrows || 0) * 2;
    sim.projectiles.push({
      id: `arrow_${Date.now()}_${sim.projectiles.length}`,
      x: sim.playerX + dirX * 0.9,
      z: sim.playerZ + dirZ * 0.9,
      vx: dirX * 26,
      vz: dirZ * 26,
      life: 1.4,
      damage: bowDmg,
      fromEnemy: false,
    });
  }

  // Step Projectiles
  const aliveProj: V56Projectile[] = [];
  for (const p of sim.projectiles) {
    p.x += p.vx * dt;
    p.z += p.vz * dt;
    p.life -= dt;
    if (p.life <= 0) continue;
    let consumed = false;
    if (!p.fromEnemy) {
      for (const e of sim.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - p.x, e.z - p.z) < 1.55) {
          consumed = true;
          const guardMsg = checkV56CombatGuard(state, sim, e, 'bow');
          if (guardMsg) {
            state.lastNotice = guardMsg;
            events.push('warning');
          } else {
            e.hp = Math.max(0, e.hp - p.damage);
            e.hitFlash = 0.14;
            state.lessons.bow = true;
            events.push('impact');
            if (e.hp <= 0) {
              handleV56EnemyDefeated(state, sim, e);
              state.currency += 20;
              sim.score += 12;
              events.push('defeat');
            }
          }
          break;
        }
      }
    } else if (Math.hypot(p.x - sim.playerX, p.z - sim.playerZ) < 1.1) {
      consumed = true;
      const armorMit = Math.min(8, Math.floor(getEquippedPower(state, 'armor') * 0.5));
      state.health = Math.max(0, state.health - Math.max(2, p.damage - armorMit));
      sim.shakeTrauma = 0.32;
      events.push('damage');
    }
    if (!consumed) aliveProj.push(p);
  }
  sim.projectiles = aliveProj;

  // Step Enemies (Distinct Archetypes + Attack Token Cap + Telegraphs)
  let activeAttackers = 0;
  for (const e of sim.enemies) {
    e.hitFlash = Math.max(0, e.hitFlash - dt);
    if (e.hp <= 0) {
      if (e.koTimer > 0) e.koTimer = Math.max(0, e.koTimer - dt);
      continue;
    }
    const dx = sim.playerX - e.x;
    const dz = sim.playerZ - e.z;
    const dist = Math.max(0.05, Math.hypot(dx, dz));
    const nx = dx / dist;
    const nz = dz / dist;

    if (e.windupTimer > 0) {
      e.windupTimer -= dt;
      if (e.windupTimer <= 0) {
        e.cooldownTimer = 1.65;
        if (e.archetype === 'kiter') {
          sim.projectiles.push({
            id: `eproj_${e.id}_${Date.now()}`,
            x: e.x,
            z: e.z,
            vx: nx * 15,
            vz: nz * 15,
            life: 1.6,
            damage: e.damage,
            fromEnemy: true,
          });
        } else if (dist < 3.6) {
          const armorMit = Math.min(10, Math.floor(getEquippedPower(state, 'armor') * 0.5));
          state.health = Math.max(0, state.health - Math.max(2, e.damage - armorMit));
          sim.shakeTrauma = 0.35;
          events.push('damage');
        }
      }
      continue;
    }

    e.cooldownTimer = Math.max(0, e.cooldownTimer - dt);

    if (e.archetype === 'kiter') {
      // Maintains ~11m firing range
      const wantSpeed = dist < 8 ? -3.4 : dist > 15 ? 3.8 : 0;
      e.x += nx * wantSpeed * dt;
      e.z += nz * wantSpeed * dt;
      if (dist < 17 && e.cooldownTimer <= 0 && activeAttackers < 3) {
        e.windupTimer = 0.5;
        activeAttackers++;
        events.push('warning');
      }
    } else if (e.archetype === 'charger') {
      if (dist < 16 && dist > 2.2) {
        const dashSpeed = e.cooldownTimer <= 0.2 ? 7.2 : 3.2;
        e.x += nx * dashSpeed * dt;
        e.z += nz * dashSpeed * dt;
      }
      if (dist <= 3.0 && e.cooldownTimer <= 0 && activeAttackers < 3) {
        e.windupTimer = 0.45;
        activeAttackers++;
        events.push('warning');
      }
    } else {
      // Pursuer / Guardian
      if (dist < 18 && dist > 2.1) {
        const spd = e.archetype === 'guardian' ? 3.5 : 4.2;
        e.x += nx * spd * dt;
        e.z += nz * spd * dt;
      }
      if (dist <= 2.9 && e.cooldownTimer <= 0 && activeAttackers < 3) {
        e.windupTimer = 0.45;
        activeAttackers++;
        events.push('warning');
      }
    }
  }

  // Collapsing crossing timer (RR31)
  if (sim.escapeActive) {
    sim.escapeTimer = Math.max(0, sim.escapeTimer - dt);
    if (sim.escapeTimer === 0) {
      sim.escapeActive = false;
      state.health = Math.max(15, state.health - 30);
      state.lastNotice = 'The crossing stone gave way! Recovered near the south bank.';
    }
  }

  // Waymark Relay 40s countdown (RR34)
  if (sim.relayActive && state.area === 'niya_relay') {
    sim.relayTimer = Math.max(0, sim.relayTimer - dt);
  }

  // Environmental storm / heat hazards (RR35 Dunhuang Storm & RR36 Turfan Desert/Fault)
  if (
    state.area === 'dunhuang_storm' &&
    sim.playerZ < 5 &&
    sim.playerZ > -24 &&
    Math.abs(sim.playerX) < 14 &&
    !(state.completed.rr35_spire_a_46 && state.completed.rr35_spire_b_46 && state.completed.rr35_spire_c_46) &&
    Math.random() < dt * 0.28
  ) {
    const dmg = state.rr35Insulated ? 5 : 14;
    state.health = Math.max(10, state.health - dmg);
    state.lastNotice = state.rr35Insulated
      ? 'Storm spire discharges nearby! Ground all 3 spires to stabilize the ridge.'
      : 'Storm discharge! Collect the Insulated Survey Lantern first.';
    events.push('damage');
  }
  if (
    state.area === 'turfan_desert' &&
    !state.completed.rr36_water_61 &&
    sim.playerZ < 3 &&
    sim.playerZ > -20 &&
    state.health > 15 &&
    Math.random() < dt * 0.25
  ) {
    state.health = Math.max(15, state.health - 6);
    state.lastNotice = 'Dry Turfan basin heat! Recover clean water from the surviving cistern.';
    events.push('damage');
  }

  // Defeat Recovery
  if (state.health <= 0) {
    state.health = state.maxHealth;
    state.area = 'overworld';
    populateV56Scene(state, sim);
    events.push('defeat');
    state.lastNotice = 'Traveler tended at the Kashgar caravanserai sanctuary.';
  }

  return events;
}
