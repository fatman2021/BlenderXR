// ============================================================================
// MERCHANT'S JOURNEY: RISE OF THE TRADE EMPIRE (r82 · Road Time & Vault Edition)
// Pure TypeScript headless simulation engine for Redstone Lab Unified 3D World.
// Zero DOM / Zero WebGL dependencies — fully testable under `node:test`.
// ============================================================================

import {
  AURORA_PATTERN,
  MJ50_STAGES,
  MJ65_CAPTURE_NAMES,
  MJ65_REFLECTION_SITES,
  VESPERA_COUNTERS,
  VESPERA_OFFERS,
  applyVesperaHaggleStep,
  createInitialStoryExtension,
  evolvePersonalSpirit,
  getStoryJournalSummary,
  normalizeStoryExtension,
  stepTimedChallengeKey,
  tickTimedChallenge,
  type StoryExtensionState,
} from './merchantsJourneyStory';

export {
  AURORA_PATTERN,
  MJ50_STAGES,
  MJ65_CAPTURE_NAMES,
  MJ65_REFLECTION_SITES,
  VESPERA_COUNTERS,
  VESPERA_OFFERS,
  applyVesperaHaggleStep,
  evolvePersonalSpirit,
  getStoryJournalSummary,
  stepTimedChallengeKey,
  tickTimedChallenge,
  type StoryExtensionState,
};

export const MJ_GRID_SIZE = 37; // 37x37 regional/interior map grid

export type SceneKind = 'world' | 'dungeon' | 'temple';
export type MaterialKey = 'ore' | 'hide' | 'crystal' | 'timber' | 'essence';
export type GearSlot = 'sword' | 'bow' | 'armor' | 'tool' | 'accessory' | 'kit' | 'seal';
export type WorkshopKind = 'atelier' | 'forge';
export type ForgeStage = 'cold' | 'loaded' | 'heating' | 'anvil' | 'hammered' | 'quenched';
export type BlendwrightMode = 'object' | 'edit' | 'sculpt';
export type BlendwrightTool = 'move' | 'rotate' | 'scale';
export type BlendwrightSelectMode = 'vertex' | 'edge' | 'face';
export type BlendwrightBrush = 'inflate' | 'pinch' | 'flatten' | 'draw' | 'grab';
export type RoadWeather = 'clear' | 'rain' | 'snow' | 'storm' | 'sandstorm';
export type DayPhase = 'dawn' | 'day' | 'dusk' | 'night';

export const REGIONS = [
  'Willowmere',
  'Terralon',
  'Velisport',
  'Whisperwood',
  'Broken Peaks',
  'Copperreach',
  'Tide Isles',
  'Duskmarket',
  'Glass Desert',
  'Ivory Peaks',
  'Gilded Capital',
  'Wayheart Nexus',
] as const;

export const GOODS = [
  'Willow Fluvial Timber',
  'Terralon Amber Wheat',
  'Velisport Sea Pearls',
  'Whisperwood Heart-Sap',
  'High Granite Slate',
  'Copperreach Smelted Ingot',
  'Coral Atoll Spice',
  'Duskmarket Damask Silk',
  'Vitrified Sun Glass',
  'Glacial Permafrost Silk',
  'Imperial Gilded Tapestry',
  'Nexus Harmonic Prism',
] as const;

export const COMMODITIES: ReadonlyArray<{ name: string; basePrice: number; desc: string }> = [
  { name: 'Willow Fluvial Timber', basePrice: 18, desc: 'Dense, water-resistant river willow wood used for riverboat keels.' },
  { name: 'Terralon Amber Wheat', basePrice: 22, desc: 'Hardy mountain grain prized by caravan quartermasters across the realm.' },
  { name: 'Velisport Sea Pearls', basePrice: 38, desc: 'Lustrous ocean pearls harvested from the offshore oyster beds.' },
  { name: 'Whisperwood Heart-Sap', basePrice: 32, desc: 'Golden resin tapped from redwood elder boughs, prized for road medicine.' },
  { name: 'High Granite Slate', basePrice: 28, desc: 'Resonant mountain stone utilized for precision aqueduct masonry.' },
  { name: 'Copperreach Smelted Ingot', basePrice: 42, desc: 'Pure red copper ingots cast in the great blast foundries.' },
  { name: 'Coral Atoll Spice', basePrice: 45, desc: 'Fragrant crushed peppercorns and sea salt harvested from atoll reefs.' },
  { name: 'Duskmarket Damask Silk', basePrice: 52, desc: 'Intricately dyed nighttime silk woven in clandestine guild workshops.' },
  { name: 'Vitrified Sun Glass', basePrice: 48, desc: 'Natural fused silica glass formed by ancient desert lightning strikes.' },
  { name: 'Glacial Permafrost Silk', basePrice: 60, desc: 'Frost-insulated wool spun in high-altitude monastery looms.' },
  { name: 'Imperial Gilded Tapestry', basePrice: 75, desc: 'Ceremonial charter textiles embroidered with genuine gold filament.' },
  { name: 'Nexus Harmonic Prism', basePrice: 100, desc: 'Etheric focusing prism that channels universal beacon currents.' },
];

export type SceneTuple = readonly [
  name: string,
  theme: string,
  synopsis: string,
  objective: string,
  biome: string,
  boss: string,
  commission: string,
  item: string,
  qty: number,
  gold: number,
  rep: number,
  shardId: string,
  typeTag: 'OVERWORLD' | 'DUNGEON_1' | 'DUNGEON_2' | 'TEMPLE_1' | 'TEMPLE_2',
];

export const MJ39_SCENES: ReadonlyArray<SceneTuple> = [
  // Ch 0 Willowmere
  ['Willowmere Overworld', 'Riverland trading town, timber watermills, arched stone bridges, and market stalls', 'The verdant cradle of the eastern trade routes where barges gather and young merchants learn their craft.', 'Meet caravan master Oakhaven at the market stalls and prepare for expedition.', 'riverland', '', 'River Barge Timber Consignment', 'Willow Fluvial Timber', 5, 120, 25, 'shard_w1', 'OVERWORLD'],
  ['Shattered Waystone Prison', 'Subterranean stone masonry, training grounds, and cursed Waystone altar', 'The ancient garrison where apprentice merchants test their blade and bow before the road.', 'Complete training drills, confront the cursed Waystone, and escape the chains.', 'riverland', 'Cursed Waystone Sentinel', 'Militia Weaponry Stockpile', 'Training Blade', 1, 100, 30, 'shard_w2', 'DUNGEON_1'],
  ['Reed Toll Catacombs', 'Flooded stone crypts, mechanical balance locks, and forgotten toll ledgers', 'Sealed underground canal locks where illegal tolls were recorded during the old charter wars.', 'Align water sluices to unlock the toll ledger chamber and defeat the Toll Wraith.', 'riverland', 'Sunken Toll Collector', 'Recover Disputed Ledgers', 'Ancient Toll Ledger', 2, 160, 40, 'shard_w3', 'DUNGEON_2'],
  ['Cloister of Seven Glyphs', 'Luminous glyph chambers, sliding weight blocks, and resonant acoustic bells', 'A sanctuary dedicated to the early cartographers who mapped the safe river currents.', 'Solve the glyph reflection beam puzzle and activate the tri-color pedestal.', 'riverland', '', 'Temple Relic Restoration', 'Lapis Glyph Carving', 1, 180, 50, '', 'TEMPLE_1'],
  ['Pavilion of the First Beacon', 'Open water rotunda, rotating crystal prisms, and Beacon Spirit altar', 'The sacred river rotunda where Willowmere’s Beacon Spirit holds dominion over trade passage.', 'Assemble the 3 Willowmere Beacon Shards into the vessel and restore the River Spirit.', 'riverland', 'Corrupted Beacon Warden', 'Beacon Consecration Offering', 'Consecrated River Resin', 2, 220, 70, '', 'TEMPLE_2'],
  // Ch 1 Terralon
  ['Terralon Overworld', 'Terraced mountain plateaus, stone aqueducts, waterfalls, and cliff checkpoints', 'Highland agricultural terraces supplying grain and wine across steep mountain trade roads.', 'Secure trade passes from the Terralon Highland Checkpoint.', 'highland', '', 'Mountain Grain Relief', 'Terralon Amber Wheat', 6, 150, 35, 'shard_t1', 'OVERWORLD'],
  ['Stonewater Treasury', 'Subterranean aqueduct channels, stone sluices, and fortified vaults', 'Deep stone vaults carved beneath the highlands to safeguard municipal bullion and tax ledgers.', 'Navigate flooded water vaults and defeat the Golem Treasurer.', 'highland', 'Stonewater Colossus', 'Recover Treasury Bullion', 'Highland Mint Ingots', 3, 210, 45, 'shard_t2', 'DUNGEON_1'],
  ['Hanging Terraces Vault', 'Suspended wooden platforms, counterweight pulleys, and sheer rock drops', 'A perilous multi-tier elevator vault where cargo cages sway over bottomless ravines.', 'Balance the counterweight platforms to reach the upper vault chest.', 'highland', '', 'Cable Repair Contract', 'Counterweight Pulley Steel', 2, 190, 40, 'shard_t3', 'DUNGEON_2'],
  ['Sanctuary of Tides', 'Hydraulic stone basins, sphere-socket water channels, and rising walkways', 'An ancient highland sanctuary harnessing natural siphon pressure to elevate sacred waters.', 'Roll the three pressure spheres into their matching conduits to raise the central bridge.', 'highland', '', 'Aqueduct Calibration Supply', 'Terralon Siphon Prism', 1, 230, 50, '', 'TEMPLE_1'],
  ['Temple of the Balanced Current', 'Precision water scales, rotating stone gates, and Beacon Spirit chamber', 'The monumental mountain temple where the Highland Beacon Spirit oversees regional rainfall and river trade.', 'Restore the Highland Beacon vessel and defeat the Tempest Guardian.', 'highland', 'Balanced Current Regent', 'Highland Trade Accord', 'Highland Spirit Essence', 1, 260, 75, '', 'TEMPLE_2'],
  // Ch 2 Velisport
  ['Velisport Overworld', 'Thriving maritime docks, towering cargo cranes, ships of line, and sea salt markets', 'The grand oceanic terminus where coastal armadas unload spices, silk, and pearls.', 'Register your merchant ship and investigate black market cargo reports.', 'coastal', '', 'Imperial Pearl Shipment', 'Velisport Sea Pearls', 4, 200, 50, 'shard_v1', 'OVERWORLD'],
  ['Smuggler Galleries', 'Sub-dock warehouses, sea cave tunnels, contraband crates, and tripwire traps', 'Flooded maritime caves carved directly beneath the Velisport customs pier.', 'Infiltrate the contraband cache and expose the forged export manifests.', 'coastal', '', 'Customs Seizure Delivery', 'Contraband Spice Cask', 2, 240, 60, 'shard_v2', 'DUNGEON_1'],
  ['Wreckmaster Hold', 'Half-submerged hulls of wrecked galleons, barnacle stone, and tidal surges', 'A treacherous pirate fortress built out of the remains of dozens of stranded trade vessels.', 'Defeat Wreckmaster Vane and reclaim the sunken merchant fleet insignias.', 'coastal', 'Wreckmaster Vane', 'Harbor Salvage Guild Supply', 'Salvaged Ship Oak', 3, 260, 65, 'shard_v3', 'DUNGEON_2'],
  ['Hall of Petal Light', 'Prismatic crystal lenses, rotating lotus petals, and chromatic beam redirection', 'A luminous lighthouse temple that directs ships through shallow offshore reefs using colored light.', 'Align three chromatic light beams into the lighthouse optic crystal.', 'coastal', '', 'Navigation Lens Maintenance', 'Prismatic Optic Crystal', 1, 280, 70, '', 'TEMPLE_1'],
  ['Tidal Beacon Shrine', 'Multi-story lighthouse sanctuary, tidal vortex basin, and Beacon vessel', 'The oceanic pinnacle where the Tidal Beacon Spirit governs safe passage across the seven seas.', 'Restore the Velisport Tidal Beacon and overcome the Leviathan Harbinger.', 'coastal', 'Leviathan Harbinger', 'Maritime Union Concordat', 'Oceanic Beacon Coral', 1, 320, 90, '', 'TEMPLE_2'],
  // Ch 3 Whisperwood
  ['Whisperwood Overworld', 'Colossal primeval redwoods, suspended rope walkways, canopy villages, and moss ruins', 'An ancient layered forest where timber guilds and wild apothecaries trade rare botanical extracts.', 'Consult the Canopy Guild elder and investigate root decay near the forest heart.', 'forest', '', 'Apothecary Sap Consignment', 'Whisperwood Heart-Sap', 5, 220, 50, 'shard_wh1', 'OVERWORLD'],
  ['Sunken Arsenal', 'Overgrown buried fortress, moss-covered ballistas, and enchanted vine snares', 'An ancient military outpost swallowed by the forest root systems after the fall of the early kings.', 'Disarm the root-entangled siege engines and recover ancient woodcutter charter marks.', 'forest', '', 'Salvage Arsenal Ironwood', 'Ancient Ironwood Bolts', 3, 250, 55, 'shard_wh2', 'DUNGEON_1'],
  ['Thornroot Warrens', 'Subterranean root labyrinths, bioluminescent fungi, and hollow barrows', 'A twisting maze of hollowed-out tree roots housing feral thorn beasts and lost trade caches.', 'Purify the blight nodes choking the forest arteries and defeat the Thorn Matron.', 'forest', 'Thorn Matron Prime', 'Collect Rare Fungal Cultures', 'Bioluminescent Spore Pods', 4, 270, 60, 'shard_wh3', 'DUNGEON_2'],
  ['Temple of Woven Roots', 'Living wooden bridges, light-responsive saplings, and hollow bough sanctuaries', 'A temple shaped from living redwood trunks, with walkways that grow and flex under sunlight.', 'Redirect sunlight through canopy mirrors to stimulate vine bridges to the upper altar.', 'forest', '', 'Sacred Botanical Relic Export', 'Woven Root Talisman', 1, 290, 70, '', 'TEMPLE_1'],
  ['Moonbark Sanctuary', 'Silvery glowing silver-bark grove, tranquil reflecting pools, and Beacon vessel', 'The heart grove where the Forest Beacon Spirit resides, guardian of natural equilibrium and trade pacts.', 'Unite the three Whisperwood Shards to awaken the Sylph Beacon Sovereign.', 'forest', 'Sylph Beacon Sovereign', 'Consign Moonbark Sacred Flitch', 'Moonbark Timber Flitch', 1, 350, 95, '', 'TEMPLE_2'],
  // Ch 4 Broken Peaks
  ['Broken Peaks Overworld', 'Jagged granite pinnacles, hanging chain bridges, cliffside inns, and windy switchbacks', 'A treacherous mountain highway cut through storm-swept cliffs connecting east and west.', 'Escort the quarry convoy past the windy precipice and clear rockslide barriers.', 'peaks', '', 'Mountain Road Stone Supply', 'High Granite Slate', 6, 210, 50, 'shard_bp1', 'OVERWORLD'],
  ['Sunroot Warren', 'Subterranean crystal geodes, unstable mine tracks, and mineral vein deposits', 'Ancient gemstone mines where rare quartz conductors are extracted for trade relays.', 'Realign the broken mine carts to break down the obstructed quartz cavern gate.', 'peaks', '', 'Geode Smuggling Investigation', 'Resonant Quartz Geode', 2, 260, 60, 'shard_bp2', 'DUNGEON_1'],
  ['Frostline Quarry', 'Frozen excavation terraces, giant iron cranes, and icy shale drops', 'A sub-zero stone quarry where bitter mountain gales freeze machinery in place.', 'Thaw the steam winches and confront the Frostline Golem.', 'peaks', 'Frostline Titan', 'Heavy Quarry Tooling Order', 'Tempered Chisel Steel', 3, 290, 65, 'shard_bp3', 'DUNGEON_2'],
  ['Shrine of Echoed Stone', 'Acoustic tuning columns, seismic resonance pads, and stone chime monoliths', 'A sanctuary engineered so that striking monoliths produces vibrations that shift stone passages.', 'Tune the three acoustic chime pillars to open the resonant inner sanctuary.', 'peaks', '', 'Seismic Signal Calibration', 'Echo Stone Resonator', 1, 310, 75, '', 'TEMPLE_1'],
  ['Skybreaker Cloister', 'High altitude wind spire, windmill rotors, and Peak Beacon altar', 'Perched upon the highest summit of the range, directing mountain trade caravans through storms.', 'Harness the storm currents to illuminate the Broken Peaks Beacon Spirit.', 'peaks', 'Skybreaker Gryphon King', 'High Altitude Weather Beacon Pact', 'Skybreaker Wind Crystal', 1, 370, 100, '', 'TEMPLE_2'],
  // Ch 5 Copperreach
  ['Copperreach Overworld', 'Smelting foundries, waterwheel bellows, red-brick smokestacks, and bustling smiths', 'The industrial heart of the continent where copper, bronze, and machinery are forged day and night.', 'Negotiate the foundry cartel contract and inspect the southern furnace exhaust.', 'foundry', '', 'Cartel Metal Allocation', 'Copperreach Smelted Ingot', 6, 270, 60, 'shard_c1', 'OVERWORLD'],
  ['Fallen Watchtower', 'Ruined iron bastions, collapsed spiral ramps, siege crossbeams, and mechanical archers', 'A fortified border citadel that guarded the foundry approaches before its automated weapons went rogue.', 'Scale the multi-story watchtower core and deactivate the siege mechanism.', 'foundry', '', 'Repair Defensive Bastions', 'Siege Tower Cogwheel', 2, 300, 70, 'shard_c2', 'DUNGEON_1'],
  ['Smelter Descent', 'Molten slag rivers, heat vents, iron chain catwalks, and piston elevators', 'Deep smelting pits where molten brass flows through channels to cast massive charter monuments.', 'Reroute the molten copper troughs to freeze the central furnace mechanism and defeat Forge-Master Pyros.', 'foundry', 'Forge-Master Pyros', 'Heavy Crucible Alloys', 'Refined Brass Casing', 3, 340, 80, 'shard_c3', 'DUNGEON_2'],
  ['Sanctum of Embers', 'Flame-sealed gates, thermal conduction rods, and ancient steam locks', 'A consecrated temple where ancient smiths revered the sacred flame that never extinguishes.', 'Align thermal conduction bars to melt the solder seal guarding the altar.', 'foundry', '', 'Consecrated Fuel Shipment', 'Eternal Ember Catalyst', 1, 350, 85, '', 'TEMPLE_1'],
  ['Furnace Observatory', 'Gearwork astronomical sphere, blast-furnace heat shields, and Foundry Beacon', 'A monument of early mechanical engineering where the Forge Beacon Spirit blesses industrial ingenuity.', 'Restore the Copperreach Foundry Beacon and vanquish the Molten Behemoth.', 'foundry', 'Molten Behemoth', 'Foundry Guild Grand Charter', 'Sacred Forge Ingot', 1, 410, 110, '', 'TEMPLE_2'],
  // Ch 6 Tide Isles
  ['Tide Isles Overworld', 'Tropical archipelago, coral atolls, palm timber bridges, and island traders', 'A chain of sun-drenched islands where spices, coral glass, and rare tropical pelts are bartered.', 'Chart safe passage between the three main atolls and speak to the Pearl Matriarch.', 'isles', '', 'Archipelago Spice Contract', 'Coral Atoll Spice', 5, 300, 70, 'shard_ti1', 'OVERWORLD'],
  ['Iron Echo Mine', 'Sub-sea iron deposits, echoing sea caverns, and corroded mining machinery', 'An offshore island mine submerged beneath high tide twice a day, famous for magnetic iron ore.', 'Solve the magnetic crane puzzle before the high tide breaches the mine shaft.', 'isles', '', 'Naval Compass Iron Requisition', 'Magnetic Sea Iron', 3, 330, 75, 'shard_ti2', 'DUNGEON_1'],
  ['Drowned Pearl Vault', 'Deep underwater stone crypts, bioluminescent anemones, and water pressure gates', 'The sunken depository of the ancient Sea Kings, guarded by drowned spirits and reef predators.', 'Equalize pressure in the three diving chambers to access the vault chest and slay the Abyssal Siren.', 'isles', 'Abyssal Siren Empress', 'Reclaim Royal Dowry Pearls', 'Black Pearl Reliquary', 1, 370, 85, 'shard_ti3', 'DUNGEON_2'],
  ['Cloister of Falling Stars', 'Meteorite stone slabs, celestial ceiling apertures, and orbital gravity spheres', 'An ancient observatory where oceanic navigators studied constellations that dropped meteoritic iron.', 'Align the celestial star spheres to their orbital constellations to reveal the inner sanctum.', 'isles', '', 'Astrologer Star Glass Order', 'Meteoritic Star Shard', 1, 390, 90, '', 'TEMPLE_1'],
  ['Coral Star Sanctuary', 'Iridescent living coral architecture, crystal clear tide pools, and Isle Beacon altar', 'A breathtaking underwater coral cathedral where the Island Beacon Spirit sustains sea trade harmony.', 'Awaken the Coral Beacon Spirit with the three Island Shards and tame the Leviathan Spawn.', 'isles', 'Coral Leviathan Sovereign', 'Island Sovereignty Charter', 'Iridescent Island Coral', 1, 450, 120, '', 'TEMPLE_2'],
  // Ch 7 Duskmarket
  ['Duskmarket Overworld', 'Labyrinthine nighttime bazaar, hanging silk lanterns, rooftop stalls, and rival trade houses', 'The shadowy trade city where transactions never cease, famous for rare silks, poisons, and secret contracts.', 'Meet the Guild Broker at the Velvet Court and obtain the Underbazaar key.', 'bazaar', '', 'Noble Silk Consignment', 'Duskmarket Damask Silk', 5, 340, 75, 'shard_dm1', 'OVERWORLD'],
  ['Basalt Observatory', 'Black volcanic basalt halls, rotating astrological dials, and deceptive shadow doors', 'An underground planetary observatory where guild astronomers secretly plotted rival caravan departures.', 'Rotate the planetary rings to match the true lunar cycle and reveal the hidden archive.', 'bazaar', '', 'Recover Caravan Schedule Plate', 'Basalt Astrolabe Plate', 2, 370, 80, 'shard_dm2', 'DUNGEON_1'],
  ['Underbazaar Passage', 'Subterranean criminal vaults, false wall cabinets, and poison dart traps', 'A perilous criminal trade passage operated by the Shadow Factor syndicate.', 'Defeat Shadow Factor Vesper and recover the stolen city toll seals.', 'bazaar', 'Shadow Factor Vesper', 'Confiscate Counterfeit Seals', 'Syndicate Counterfeit Seal', 3, 410, 90, 'shard_dm3', 'DUNGEON_2'],
  ['Hall of Silent Testimony', 'Memory crystals, stone witness statues, and synchronized revolving doors', 'An ancient court where disputes were settled by unanimous verification from stone witness records.', 'Re-align the witness statues to verify the truth of the disputed charter treaty.', 'bazaar', '', 'Judicial Archive Delivery', 'Memory Crystal Facet', 1, 430, 95, '', 'TEMPLE_1'],
  ['Temple of Measured Truth', 'Gigantic golden scales of justice, pendulum blades, and Duskmarket Beacon', 'The monumental sanctuary where the Spirit of Measured Truth weighs merchant contracts against deception.', 'Restore the Duskmarket Beacon Spirit and survive the Arbiter of Shadows.', 'bazaar', 'Arbiter of Shadows', 'Solemn Commercial Accord', 'Scales of Truth Golden Feather', 1, 490, 125, '', 'TEMPLE_2'],
  // Ch 8 Glass Desert
  ['Glass Desert Overworld', 'Vast golden dunes, vitrified glass pillars, canyon oases, and sun mirages', 'An immense shimmering desert where ancient lightning storms fused sand into towering spires of natural glass.', 'Cross the Glass Wastes to reach the Sun Siphon Citadel.', 'desert', '', 'Caravan Glassware Consignment', 'Vitrified Sun Glass', 5, 360, 80, 'shard_gd1', 'OVERWORLD'],
  ['Saltwind Vault', 'Sand-buried fortress halls, shifting sand traps, and collapsing sandstone blocks', 'A subterranean treasury buried by desert storms centuries ago, filled with shifting sand channels.', 'Divert sand cascades to weigh down the vault elevators and open the central tomb.', 'desert', '', 'Numismatic Historical Recovery', 'Ancient Sand Coinage', 3, 390, 85, 'shard_gd2', 'DUNGEON_1'],
  ['Mirrorglass Catacombs', 'Reflective crystal walls, optical refraction corridors, and laser-sharp sunbeams', 'An underground labyrinth of pristine mirror sheets where every turn deceives the senses.', 'Solve the 7-mirror deflection sequence and shatter the Mirage Colossus.', 'desert', 'Mirage Colossus', 'Procure Mirror Prisms', 'Reflective Obsidian Plate', 2, 430, 95, 'shard_gd3', 'DUNGEON_2'],
  ['Temple of the Last Sun', 'Monumental solar spire, rotating heliostats, and solar flare focus prisms', 'A colossal pyramid temple capturing midday solar radiation to empower regional beacon networks.', 'Align three heliostat reflectors to focus solar beams into the central solar furnace.', 'desert', '', 'Solar Energy Matrix Supply', 'Solar Focus Lens', 1, 460, 100, '', 'TEMPLE_1'],
  ['Hall of Hollow Mirages', 'Shifting illusionary corridors, phantom bridges, and Desert Beacon altar', 'The supreme sanctuary where the Solar Beacon Spirit governs caravan navigation across the desert.', 'Restore the Glass Desert Beacon Spirit and triumph over the Solar Archon.', 'desert', 'Solar Archon Emperor', 'Desert Sovereignty Treaty', 'Desert Sunstone Jewel', 1, 530, 135, '', 'TEMPLE_2'],
  // Ch 9 Ivory Peaks
  ['Ivory Peaks Overworld', 'Snow-capped mountain monasteries, glacier chasms, frozen waterfalls, and ice roads', 'The frigid roof of the world where monks preserve ancient trade treaties in permafrost archives.', 'Reach the summit monastery and inspect the frozen aqueduct gears.', 'snow', '', 'Summit Monk Supply Line', 'Glacial Permafrost Silk', 4, 420, 90, 'shard_ip1', 'OVERWORLD'],
  ['Clockwork Aqueduct', 'Frozen gearwork water valves, ice-locked cogwheels, and pressurized steam vents', 'A mechanical masterpiece built to pump liquid meltwater to high-altitude trade caravans.', 'Thaw the frozen gear trains using steam vents to restore water flow.', 'snow', '', 'Aqueduct Mechanical Overhaul', 'Frostproof Valve Cog', 3, 460, 95, 'shard_ip2', 'DUNGEON_1'],
  ['Sky-Chain Foundry', 'Massive suspended iron chains spanning mile-deep glacial rifts, frost giants', 'An aerial foundry suspended on giant links of chain anchored across two mountain summits.', 'Cross the swinging chain platforms and defeat the Glacial Frost Drake.', 'snow', 'Glacial Frost Drake', 'Chain Span Maintenance', 'Cold-Forged Chain Link', 2, 500, 105, 'shard_ip3', 'DUNGEON_2'],
  ['Celestial Observatory', 'Ice crystal telescopes, refractive aurora prisms, and zodiac planetary maps', 'An ancient mountain observatory using lenses carved from pure glacier ice to track heavenly bodies.', 'Align the polar ice prisms with the northern aurora to unlock the celestial telescope.', 'snow', '', 'Astronomer Ice Lens Consignment', 'Aurora Ice Crystal', 1, 530, 110, '', 'TEMPLE_1'],
  ['Temple of the Snow Star', 'Perpetual snowfall sanctuary, crystal spire corridors, and Snow Star Beacon altar', 'The sacred mountain pinnacle where the Snow Star Beacon Spirit watches over northern trade peace.', 'Restore the Ivory Peaks Beacon Spirit and overcome the Snow Star Colossus.', 'snow', 'Snow Star Colossus', 'Northern Frontier Treaty', 'Sacred Snow Star Fragment', 1, 600, 145, '', 'TEMPLE_2'],
  // Ch 10 Gilded Capital
  ['Gilded Capital Overworld', 'Grand imperial palatial avenues, marble guild halls, monumental arches, and royal guards', 'The majestic seat of imperial commerce where all trade taxes, guild charters, and laws originate.', 'Present your merchant credentials at the Grand Guild Hall of Commerce.', 'capital', '', 'Imperial Treasury Tapestry Order', 'Imperial Gilded Tapestry', 4, 500, 100, 'shard_gc1', 'OVERWORLD'],
  ['Night Guild Tunnels', 'Subterranean marble catacombs, secret vault doors, and poison trap corridors', 'A shadowy underground network where corrupt guild factors conspire against independent traders.', 'Infiltrate the secret conclave chamber and seize the conspirators’ ledger.', 'capital', '', 'Deliver Treason Evidence', 'Conspiracy Manifest', 1, 550, 115, 'shard_gc2', 'DUNGEON_1'],
  ['Mint of Stolen Seals', 'Heavy hydraulic coin presses, molten gold vats, and iron-barred bullion cages', 'A clandestine mint where forged imperial charter seals are struck to extort merchant convoys.', 'Smash the illicit stamping presses and defeat Grand Inquisitor Malakor.', 'capital', 'Grand Inquisitor Malakor', 'Seize Illicit Currency Stamps', 'Imperial Mint Die Stamp', 2, 600, 125, 'shard_gc3', 'DUNGEON_2'],
  ['Sanctuary of Four Sigils', 'Four grand elemental sanctums: Earth, Water, Fire, Wind, revolving seals', 'A monumental sanctuary harmonizing the four primary elemental forces that power the trade realm.', 'Unlock the four elemental sigil gates by balancing energy conduits simultaneously.', 'capital', '', 'Elemental Concordat Supply', 'Four-Sigil Keystone', 1, 630, 130, '', 'TEMPLE_1'],
  ['Hall of Lost Charters', 'Towering marble archive stacks, golden legal balance scales, and Capital Beacon', 'The supreme legal sanctuary where original foundation charters of all twelve trade provinces are enshrined.', 'Restore the Gilded Capital Beacon Spirit and overcome the Imperial Sentinel.', 'capital', 'Imperial Prime Sentinel', 'Crown Commercial Pact', 'Imperial Sovereign Seal', 1, 720, 160, '', 'TEMPLE_2'],
  // Ch 11 Wayheart Nexus
  ['Wayheart Nexus Overworld', 'Cosmic convergence of twelve trade highways, floating stone arches, and etheric beacon auroras', 'The legendary epicenter where all trade routes in existence converge into the Great Central Beacon.', 'Journey across the twelve converging stone bridges to the Central Accord Citadel.', 'nexus', '', 'All-Realm Trade Harmonization', 'Nexus Harmonic Prism', 3, 700, 150, 'shard_wn1', 'OVERWORLD'],
  ['Veiled Archive', 'Floating record scrolls, memory phantoms, shifting architectural stairs, and antimatter traps', 'The memory repository of the world where forgotten merchant voyages and forgotten dynasties rest.', 'Collect the four Memory Crystals and bypass the shifting spatial stairs.', 'nexus', '', 'Codex Preservation Contract', 'Timeless Memory Codex', 1, 750, 160, 'shard_wn2', 'DUNGEON_1'],
  ['Rift Treasury', 'Unstable gravity plates, floating bullion platforms, and spatial energy fissures', 'A treasury suspended between dimensional folds, threatened by corruption of the broken waystone grid.', 'Stabilize the three gravity stabilizers and vanquish the Void Rift Tyrant.', 'nexus', 'Void Rift Tyrant', 'Stabilize Rift Gold Vault', 'Gravitational Gold Bar', 2, 820, 175, 'shard_wn3', 'DUNGEON_2'],
  ['Chamber of First Accord', 'Twelve concentric ring pedestals, harmonic prism resonators, and elemental fusion pools', 'The monumental assembly chamber where the ancient founders signed the First Universal Trade Charter.', 'Re-align the twelve regional accord seals to harmonize the world’s trade matrix.', 'nexus', '', 'Restore Universal Accord', 'First Accord Keystone', 1, 880, 190, '', 'TEMPLE_1'],
  ['Inner Chamber of the Trade Charter', 'The Master World Beacon, four golden pillar testimonies, radiant stained glass, ultimate boss arena', 'The supreme summit of creation where the Trade Empire’s fate is determined forever.', 'Place the 4 Charter Testimonies, defeat the Grand Sovereign Arbiter, and inaugurate the Trade Empire!', 'nexus', 'Grand Sovereign Arbiter', 'Inaugurate the Eternal Trade Empire', 'Crown of the Trade Empire', 1, 2000, 500, '', 'TEMPLE_2'],
];

export const REGION_STYLES = [
  { name: 'Riverlands', open: 0.67, road: 'river', enemy: 'marauder' },
  { name: 'High Terraces', open: 0.72, road: 'terraces', enemy: 'scout' },
  { name: 'Harbor Labyrinth', open: 0.79, road: 'harbor', enemy: 'sailor' },
  { name: 'Deepwood', open: 0.59, road: 'forest', enemy: 'wraith' },
  { name: 'Ravine Passes', open: 0.60, road: 'mountain', enemy: 'golem' },
  { name: 'Furnace Quarter', open: 0.63, road: 'industrial', enemy: 'automaton' },
  { name: 'Island Channels', open: 0.76, road: 'islands', enemy: 'serpent' },
  { name: 'Veiled Bazaar', open: 0.58, road: 'maze', enemy: 'wraith' },
  { name: 'Dune Expanse', open: 0.71, road: 'desert', enemy: 'scarab' },
  { name: 'Frost Citadels', open: 0.56, road: 'frost', enemy: 'sentinel' },
  { name: 'Palace District', open: 0.63, road: 'capital', enemy: 'knight' },
  { name: 'Fractured Crossroads', open: 0.66, road: 'nexus', enemy: 'specter' },
] as const;

export const MJ78_LANDSCAPES = [
  { label: 'Willowmere river basin', vista: 'River oxbows, carved stone bridges, working mills and willow banks', floorHex: '#4f7a4b', roadHex: '#b39d73', wallHex: '#3f5737', fogHex: '#9bbabb', air: 'mist', accentHex: '#66c9a6' },
  { label: 'Terralon highland terraces', vista: 'Stepped orchards, cliff farms, aqueduct falls and sunlit passes', floorHex: '#6b7e48', roadHex: '#bca67c', wallHex: '#6f6452', fogHex: '#aab3a2', air: 'wind', accentHex: '#b0bd5c' },
  { label: 'Velisport ocean approaches', vista: 'Harbor piers, breakwaters, tall rigging and offshore horizons', floorHex: '#5c7c73', roadHex: '#b8aa88', wallHex: '#4d5d6b', fogHex: '#91b6c3', air: 'sea', accentHex: '#54b5c9' },
  { label: 'Whisperwood elder forest', vista: 'Ancient layered canopy, fern hollows and phosphorescent spores', floorHex: '#355c3c', roadHex: '#8d7455', wallHex: '#2c462e', fogHex: '#547b71', air: 'firefly', accentHex: '#70deb8' },
  { label: 'Broken Peaks ravines', vista: 'Rugged stone spires, elevated watch ledges and bridge ravines', floorHex: '#5c6166', roadHex: '#9c968b', wallHex: '#484c52', fogHex: '#9a9c9d', air: 'wind', accentHex: '#b8bdbf' },
  { label: 'Copperreach foundries', vista: 'Tiered industrial yards, ore kilns, chimneys and glowing foundry vents', floorHex: '#4f4640', roadHex: '#8c6e55', wallHex: '#5c3c2e', fogHex: '#73665d', air: 'ash', accentHex: '#fa8740' },
  { label: 'Tide Isles lagoon', vista: 'Sea channels, palms, coral shallows and raised timber wharves', floorHex: '#768d67', roadHex: '#d4c196', wallHex: '#3b6a64', fogHex: '#a1c9c6', air: 'sea', accentHex: '#59d9cf' },
  { label: 'Duskmarket lantern quarter', vista: 'Lantern arcades, layered textiles and dusk-lit caravan courts', floorHex: '#43384a', roadHex: '#987c65', wallHex: '#34293c', fogHex: '#78616b', air: 'dust', accentHex: '#f7a663' },
  { label: 'Glass Desert dune sea', vista: 'Eroded sandstone ribs, dune crests, glassy relics and hidden wells', floorHex: '#c29c68', roadHex: '#dfc18e', wallHex: '#946d45', fogHex: '#d0af86', air: 'dust', accentHex: '#fccf6b' },
  { label: 'Ivory Peaks winter pass', vista: 'Snow ridges, frozen falls, crystalline towers and alpine pines', floorHex: '#a9bfd1', roadHex: '#d2e2ef', wallHex: '#637b92', fogHex: '#c8d7e6', air: 'snow', accentHex: '#b5deff' },
  { label: 'Gilded Capital ceremonial district', vista: 'Multi-level masonry, elevated arcades and distant palace towers', floorHex: '#8e8474', roadHex: '#d9c496', wallHex: '#6c6257', fogHex: '#b3ad9b', air: 'clear', accentHex: '#f0c978' },
  { label: 'Wayheart fractured convergence', vista: 'Floating luminous monoliths, fractured arches and horizon rifts', floorHex: '#3c4166', roadHex: '#8b8db8', wallHex: '#2e3152', fogHex: '#77789c', air: 'shimmer', accentHex: '#a8a6ff' },
] as const;

export const MJ79_INTERIORS = [
  { name: 'Riverstone Waterworks', style: 'water', wallHex: '#597373', trimHex: '#a88a4d', lightHex: '#3da8c7', lore: 'Old river engineers routed springwater beneath the trade halls so residents could keep drinking even during a river blockade.' },
  { name: 'Terralon Granary Vaults', style: 'harvest', wallHex: '#7d6b4a', trimHex: '#b5914f', lightHex: '#ebb040', lore: 'Each terrace village left a store of winter grain under carved lintels marked with the households it protected.' },
  { name: 'Velisport Maritime Galleries', style: 'ship', wallHex: '#4a697d', trimHex: '#ad7d47', lightHex: '#45bade', lore: 'Harbor carpenters used overlapping hull ribs and raised dry ledges to keep navigation ledgers above the highest tide.' },
  { name: 'Whisperwood Root Sanctuaries', style: 'root', wallHex: '#45634d', trimHex: '#99784d', lightHex: '#59e39c', lore: 'Forest keepers grew their records into living root-columns and passed directions between refuges through hollow wooden chimes.' },
  { name: 'Broken Peaks Slate Halls', style: 'cave', wallHex: '#697078', trimHex: '#919ba3', lightHex: '#7dbde8', lore: 'Highland miners marked every safe support beam; older tunnels still bear the seals of those who maintained the mountain shelters.' },
  { name: 'Copperreach Engine Chambers', style: 'engine', wallHex: '#635c54', trimHex: '#c26e3b', lightHex: '#ff8c36', lore: 'Independent metalworkers protected the furnace blueprints in numbered alcoves so no single guild could monopolize their inventions.' },
  { name: 'Tide Isles Coral Galleries', style: 'tide', wallHex: '#52757a', trimHex: '#ad9e69', lightHex: '#59e8f5', lore: 'Island pilots stored bearings in saltproof chambers beneath beacon towers, and passed tide readings along the entire archipelago.' },
  { name: 'Duskmarket Ledger Arcade', style: 'bazaar', wallHex: '#73596e', trimHex: '#bd8752', lightHex: '#e37aba', lore: 'Traveling traders compared public weights in mosaic-lined galleries where every disputed transaction could be witnessed.' },
  { name: 'Glass Desert Prism Crypts', style: 'glass', wallHex: '#8f6e4f', trimHex: '#c9a86b', lightHex: '#c4e8fc', lore: 'Desert surveyors cut narrow lightwells into deep sandstone rooms and used glass prisms to mark the route to buried wells.' },
  { name: 'Ivory Peaks Frost Chambers', style: 'ice', wallHex: '#7891a8', trimHex: '#b3d1eb', lightHex: '#85d4ff', lore: 'Mountain guides sealed their supply tallies inside insulated ice galleries; warm lamps revealed the routes hidden by storms.' },
  { name: 'Gilded Capital Civic Halls', style: 'civic', wallHex: '#91826e', trimHex: '#e0ab4d', lightHex: '#ffc96e', lore: 'The old civic houses maintained open charters in public colonnades so road merchants could challenge corrupt levies.' },
  { name: 'Wayheart Confluence Labyrinth', style: 'nexus', wallHex: '#4d638a', trimHex: '#ada3de', lightHex: '#96d9ff', lore: 'Wayheart architects aligned four inner courts to the crossroads, using mirrored arcs to record how each region contributed to the whole.' },
] as const;

export const MJ79_KINDS = {
  dungeon: ['Service Gallery', 'Deep Reliquary'],
  temple: ['Trial Cloister', 'Inner Sanctuary'],
} as const;

export const WORLD_DESTINATIONS: ReadonlyArray<ReadonlyArray<[number, number]>> = [
  [[5, 6], [30, 15], [8, 22], [29, 24]],
  [[9, 7], [30, 10], [5, 19], [27, 26]],
  [[29, 6], [5, 10], [31, 21], [8, 25]],
  [[6, 5], [27, 9], [7, 24], [31, 20]],
  [[8, 6], [30, 13], [5, 22], [28, 26]],
  [[29, 7], [6, 17], [30, 23], [9, 26]],
  [[5, 10], [28, 6], [8, 23], [30, 25]],
  [[8, 6], [28, 14], [7, 25], [30, 21]],
  [[31, 5], [6, 12], [28, 23], [9, 26]],
  [[5, 9], [30, 7], [9, 22], [27, 27]],
  [[29, 6], [7, 10], [6, 25], [30, 21]],
  [[7, 5], [28, 12], [29, 25], [8, 21]],
];

export const INTERIOR_PLANS: ReadonlyArray<ReadonlyArray<[number, number]>> = [
  [[18, 30], [7, 27], [28, 24], [7, 17], [29, 15], [19, 12], [18, 5]],
  [[18, 30], [27, 28], [26, 17], [17, 15], [8, 22], [7, 10], [18, 5]],
  [[18, 30], [9, 29], [7, 19], [18, 19], [29, 21], [30, 10], [18, 5]],
  [[18, 30], [30, 26], [25, 16], [17, 11], [8, 12], [7, 25], [18, 5]],
  [[18, 30], [8, 26], [9, 15], [19, 9], [29, 13], [28, 25], [18, 5]],
  [[18, 30], [29, 29], [30, 20], [20, 19], [7, 18], [8, 8], [18, 5]],
  [[18, 30], [8, 29], [17, 24], [29, 28], [27, 14], [9, 12], [18, 5]],
  [[18, 30], [27, 25], [17, 19], [8, 23], [9, 11], [28, 9], [18, 5]],
  [[18, 30], [8, 25], [29, 23], [19, 17], [8, 11], [28, 10], [18, 5]],
  [[18, 30], [27, 29], [28, 18], [18, 11], [8, 9], [7, 20], [18, 5]],
  [[18, 30], [9, 27], [7, 15], [19, 20], [29, 13], [28, 25], [18, 5]],
  [[18, 30], [29, 26], [19, 22], [8, 25], [28, 14], [8, 10], [18, 5]],
];

export const MOBS_BY_REGION: ReadonlyArray<readonly [string, string, string]> = [
  ['marauder', 'scout', 'wolf'],
  ['scout', 'sailor', 'wraith'],
  ['sailor', 'serpent', 'marauder'],
  ['wolf', 'wraith', 'scarab'],
  ['golem', 'sentinel', 'wolf'],
  ['automaton', 'knight', 'scout'],
  ['serpent', 'sailor', 'scarab'],
  ['wraith', 'scout', 'knight'],
  ['scarab', 'serpent', 'wraith'],
  ['sentinel', 'golem', 'knight'],
  ['knight', 'automaton', 'marauder'],
  ['specter', 'wraith', 'golem'],
];

export const RR_CAST: ReadonlyArray<{
  name: string;
  roleTitle: string;
  beast: string;
  spiritName: string;
  color: string;
  ability: string;
  profession: string;
}> = [
  { name: 'Elian Marr', roleTitle: 'trade archivist', beast: 'Dusk Raven', spiritName: 'Quill Wisp', color: '#343f62', ability: 'Reconstruct manifests and identify missing evidence', profession: 'scholar' },
  { name: 'Seren Vale', roleTitle: 'contract scholar', beast: 'Moon Owl', spiritName: 'Seal Lantern', color: '#373c78', ability: 'Read damaged seals and trace forged contracts', profession: 'scholar' },
  { name: 'Cassia Vey', roleTitle: 'harbor navigator', beast: 'Tide Falcon', spiritName: 'Tide Compass', color: '#356e8c', ability: 'Trace sea lanes, bearings and concealed crossings', profession: 'navigator' },
  { name: 'Rafiq Solan', roleTitle: 'star chart maker', beast: 'Sun Hawk', spiritName: 'Star Dial', color: '#42617f', ability: 'Calibrate maps and reveal false compass bearings', profession: 'navigator' },
  { name: 'Mira Kest', roleTitle: 'caravan apothecary', beast: 'White Stag', spiritName: 'Hearth Bloom', color: '#ad713c', ability: 'Inspect water, remedies and field hazards', profession: 'healer' },
  { name: 'Bram Fen', roleTitle: 'trail medic', beast: 'River Calf', spiritName: 'Pulse Bell', color: '#648263', ability: 'Aid travelers and stabilize dangerous sites', profession: 'healer' },
  { name: 'Tala Vorn', roleTitle: 'highland scout', beast: 'Steppe Kite', spiritName: 'Highwind', color: '#536a8e', ability: 'Read tracks, protect pack animals and find hidden routes', profession: 'scout' },
  { name: 'Orin Dask', roleTitle: 'road marshal', beast: 'Duskmane Horse', spiritName: 'Oathstone', color: '#3b424b', ability: 'Secure trade roads and uncover bandit trails', profession: 'scout' },
];

export const RR_MASKS: ReadonlyArray<{ name: string; element: string; hex: string }> = [
  { name: 'Ember Veil Mask', element: 'Fire', hex: '#db633b' },
  { name: 'Cistern-Breath Mask', element: 'Water', hex: '#4da6ba' },
  { name: 'Frost-Step Mask', element: 'Ice', hex: '#a3d1e0' },
  { name: 'Sky-Reed Mask', element: 'Wind', hex: '#abc79c' },
  { name: 'Storm-Brass Mask', element: 'Lightning', hex: '#e0b357' },
  { name: 'Stone-Bearer Mask', element: 'Earth', hex: '#9e8f78' },
  { name: 'Root-Warden Mask', element: 'Nature', hex: '#69a861' },
  { name: 'Mirror-Sun Mask', element: 'Light', hex: '#f0d496' },
  { name: 'Veil-Walker Mask', element: 'Shadow', hex: '#8273b3' },
];

export const AEON_BOOK: ReadonlyArray<{ name: string; aspect: string; hex: string; description: string; cost: number }> = [
  { name: 'Aurelia — Aeon of Insight', aspect: 'Wisdom', hex: '#bfbfff', description: 'Reveals a route and exposes a nearby enemy weakness.', cost: 25 },
  { name: 'Veridia — Aeon of Renewal', aspect: 'Life', hex: '#8cf5b5', description: 'Restores 32 health and grants a short protective ward.', cost: 35 },
  { name: 'Aegiron — Aeon of Resolve', aspect: 'Strength', hex: '#f0a859', description: 'Strikes one exposed hostile, respecting shields and encounter puzzles.', cost: 45 },
  { name: 'Concordia — Aeon of Accord', aspect: 'Harmony', hex: '#a6e0ff', description: 'Interrupts nearby hostiles and clarifies an unfinished mechanism.', cost: 40 },
  { name: 'Solenne — Aeon of Passage', aspect: 'Thresholds', hex: '#ffc987', description: 'Restores stamina and staggers attackers after the final charter temple.', cost: 50 },
  { name: 'Vespera — Aeon of Quiet Paths', aspect: 'Silence', hex: '#a19eff', description: 'Disrupts nearby pursuers after the optional three-echo refuge trial.', cost: 35 },
  { name: 'Mnemos — Aeon of Remembrance', aspect: 'Memory', hex: '#8fedde', description: 'Restores health and some resonance after recovering six hidden temple treasures.', cost: 45 },
  { name: 'Trisera — Aeon of Three Roads', aspect: 'Threefold', hex: '#ffabe0', description: 'Three original spirit-lights strike exposed enemies and shelter the player.', cost: 60 },
];

export const MJ57_STORY_SITES = [
  { chapter: 0, site: 0 },
  { chapter: 2, site: 0 },
  { chapter: 5, site: 0 },
  { chapter: 8, site: 0 },
  { chapter: 10, site: 0 },
] as const;

export const MJ57_ELECTIVE_SITES = [
  { chapter: 3, site: 0 },
  { chapter: 7, site: 0 },
  { chapter: 10, site: 0 },
] as const;

export const MJ50_SPIRIT_LORE: ReadonlyArray<[string, string, string]> = [
  ['Quill Wisp', 'memory and ink spirit', 'shifting quills and luminous sealed folios'],
  ['Seal Lantern', 'manuscript-light spirit', 'a hovering lantern surrounded by seals'],
  ['Tide Compass', 'crossing and current spirit', 'concentric compass needles and sea-light'],
  ['Star Dial', 'celestial record spirit', 'orbiting rings and a suspended star map'],
  ['Hearth Bloom', 'restoration spirit', 'luminous petals and water droplets'],
  ['Pulse Bell', 'resonance spirit', 'copper bell geometry and rippling sound'],
  ['Highwind', 'wind-oath spirit', 'sweeping ribbons and a soaring wind crest'],
  ['Oathstone', 'road-oath spirit', 'floating inscribed stones and tethering light'],
];

export const MJ54_ENTRANCE_CATALOG: ReadonlyArray<readonly [string, string, string, string]> = [
  ['burrow', 'tunnel', 'cloister', 'shrine'],
  ['mine', 'fissure', 'gate', 'cloister'],
  ['sewer', 'cellar', 'gate', 'portal'],
  ['hollow', 'burrow', 'shrine', 'cloister'],
  ['mine', 'fissure', 'gate', 'portal'],
  ['mine', 'sewer', 'cloister', 'gate'],
  ['tunnel', 'sea-cave', 'shrine', 'portal'],
  ['cellar', 'sewer', 'gate', 'cloister'],
  ['fissure', 'burrow', 'portal', 'shrine'],
  ['sea-cave', 'fissure', 'cloister', 'portal'],
  ['cellar', 'sewer', 'gate', 'portal'],
  ['portal', 'tunnel', 'portal', 'cloister'],
];

export const MJ54_LABELS: Record<string, string> = {
  burrow: 'Root-buried passage',
  tunnel: 'Stone-lined tunnel',
  cloister: 'Cloister entrance',
  shrine: 'Sanctuary threshold',
  mine: 'Timbered mine shaft',
  fissure: 'Cliff fissure',
  gate: 'Temple gate',
  portal: 'Luminous passage',
  sewer: 'Old aqueduct tunnel',
  cellar: 'Vault door',
  hollow: 'Hollow-tree passage',
  'sea-cave': 'Sea cave',
};

export const DUNGEON_NAMES = [
  'Shattered Waystone Prison',
  'Stonewater Treasury',
  'Smuggler Galleries',
  'Sunken Arsenal',
  'Sunroot Warren',
  'Fallen Watchtower',
  'Iron Echo Mine',
  'Basalt Observatory',
  'Saltwind Vault',
  'Clockwork Aqueduct',
  'Night Guild Tunnels',
  'Veiled Archive',
] as const;

export const TEMPLE_NAMES = [
  'Cloister of Seven Glyphs',
  'Sanctuary of Tides',
  'Hall of Petal Light',
  'Temple of Woven Roots',
  'Shrine of Echoed Stone',
  'Sanctum of Embers',
  'Cloister of Falling Stars',
  'Hall of Silent Testimony',
  'Temple of the Last Sun',
  'Celestial Observatory',
  'Sanctuary of Four Sigils',
  'Chamber of First Accord',
] as const;

export const MJ_DISPATCHES: ReadonlyArray<readonly [string, string, string]> = [
  ['Balance the river-caravan scales', 'Exchange ledger seals for a stamped waybill', 'silk'],
  ['Survey the high terrace passes', 'Compare guideposts with a trader map', 'stone'],
  ['Audit the breakwater manifest', 'Confirm cargo ownership at the wharf', 'salt'],
  ['Recover the woodland route charts', 'Reassemble the lost merchant bearings', 'timber'],
  ['Inspect a mountain supply caravan', 'Verify safe passage before the next crossing', 'ore'],
  ['Investigate furnace ore tariffs', 'Check a forged assay against measured weight', 'copper'],
  ['Trace an island convoy', 'Verify channel markers and cargo provenance', 'pearls'],
  ['Unmask the bazaar scale fraud', 'Compare stall receipts and witness testimony', 'cloth'],
  ['Follow the glass-dune beacon trail', 'Correct a false distance marker', 'relic'],
  ['Repair the winter star dial', 'Recheck a navigational reading', 'crystal'],
  ['Review the royal trade charter', 'Authenticate the exchange seal', 'jewels'],
  ['Reconcile the nexus road accounts', 'Settle outstanding route obligations', 'essence'],
];

export const RR_EVIDENCE_NAMES = [
  'broken seal impression',
  'misread meridian route',
  'contaminated cistern sample',
  'cut caravan girth strap',
] as const;
export const RR_EVIDENCE_ROLES = ['scholar', 'navigator', 'healer', 'scout'] as const;
export const RR_EVIDENCE_RESULTS = [
  'wax marks differ from the legal caravan ledger',
  'route markers contradict the repaired astronomical sightline',
  'the sample identifies unsafe water before travelers reach the cistern',
  'the cut straps reveal deliberate animal theft rather than an accident',
] as const;
export const RR_ELEMENTS = ['Nature', 'Earth', 'Lightning', 'Wind', 'Ice', 'Water', 'Fire', 'Light', 'Shadow'] as const;
export const RR_HOME_CHAPTER = [0, 0, 2, 9, 3, 0, 4, 6] as const;
export const RR_FIELD_NAMES = [
  ['Briarbound Sentinel', 'Vine Runner', 'Blighted Grove Heart'],
  ['Strata Warden', 'Buried Ironclaw', 'Pressure-Plate Golem'],
  ['Brass Circuit Warden', 'Spark Drifter', 'Storm Signal Keeper'],
  ['Banner Gatekeeper', 'Gust Stalker', 'Duststream Shade'],
  ['Frostvault Guardian', 'Ice Bridge Hunter', 'Crystal Record Keeper'],
  ['Sluice Warden', 'Mire Crawler', 'Floodbound Shade'],
  ['Cinder Engine', 'Heat-Vent Stalker', 'Ash Oath Keeper'],
  ['False Sun Warden', 'Prism Twin', 'Dazzling Pretender'],
  ['Veilgate Warden', 'Shadowwall Mimic', 'Memory Echo'],
] as const;

export const MJ70_NAMES = [
  'Inversion Torch',
  'Twin-Switch AND Coupler',
  'Parallel OR Conduit',
  'Exclusive-Signal Splitter',
  'Set/Reset Memory Latch',
  'Merchant Carry Adder',
  'Three-Bit Route Decoder',
  'Serial Waybill Transmitter',
  'Cartographer Dye Propagator',
  'Nine-Sigil Alternating Memory Board',
] as const;

export const MJ70_LESSONS = [
  'NOT inverts a signal. Set the input OFF so the torch produces an ON output.',
  'AND permits power only when BOTH input levers are ON.',
  'OR powers the lamp when at least one of the two levers is ON.',
  'XOR powers the lamp only when exactly ONE input is ON, not both.',
  'Set the memory with A, then release A. With both levers OFF, the lamp must REMAIN ON. B resets it.',
  'A half-adder uses XOR for its sum and AND for its carry. Set A and B to 1: expected Sum 0, Carry 1.',
  'The route decoder reads three address bits. Select binary 101 to energize ONLY route 5.',
  'A single channel sends stored codewords in order. Transmit route 5 (101) and THEN route 2 (010).',
  'The guild dye spreads through four-way-adjacent cells of the original color. Flood the northwest connected section without crossing its borders.',
  'Each placement locks an X or O into a separate memory cell, then toggles the next symbol. Complete a line of three X sigils.',
] as const;

export const MJ70_ORIGINAL_TILES = [0, 0, 1, 1, 2, 0, 1, 1, 2, 2, 0, 0, 1, 2, 2, 3, 0, 1, 1, 2, 3, 3, 1, 1, 2] as const;

export const MJ73_WEIGHT_NAMES = ['Riverstone I', 'Copper II', 'Glass III', 'Iron IV', 'Bronze V', 'Salt VI', 'Moonstone VII'] as const;
export const MJ73_LAMP_NAMES = ['MEASURE', 'SEAL', 'WITNESS', 'ROUTE', 'TRUTH', 'CUSTODY', 'ACCORD'] as const;
export const MJ73_ORDER = [2, 5, 0, 6, 1, 4, 3] as const;
export const MJ73_SPEECHES = [
  'Guild Steward: Six legitimate caravans were fined using seven official measures. Audit the measures and follow the shipment trail.',
  'Wounded Courier: The weighmaster replaced a bronze standard after dusk. The suspicious measure rang hollow.',
  'Coin Assayer: The forged bronze weight has a shaved underside. The stamped number is not sufficient evidence by itself.',
  'Charter Magistrate: Examine every standard, mark only the proven counterfeit, preserve the ledger, and establish the truth before reforming prices.',
] as const;

export const MJ77_MARKS = ['Current', 'Oath', 'Stone'] as const;
export const MJ77_SEQUENCES = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]] as const;
export const MJ77_TALES = [
  'A millwright recorded which flooded paths carried medicine to Willowmere before the first trade charter.',
  'A Terralon courier preserved the names of farmers who supplied the mountain passes during the long freeze.',
  'A Velisport navigator mapped the tidal hours when a relief fleet could cross the hidden reef.',
  'A Whisperwood herbalist left a record of safe woodland paths that required no false passage toll.',
  'A Broken Peaks surveyor marked the chain of shelters maintained by miners during winter storms.',
  'A Copperreach inventor described how independent artisans shared a forge when merchants withheld their tools.',
  'A Tide Isles ferryman recorded families who kept the lighthouse burning through a year of heavy weather.',
  'A Duskmarket bookkeeper concealed a ledger proving that honest weights saved a failing caravan.',
  'A Glass Desert guide preserved the wells that could be trusted when sand hid the old roadstones.',
  'An Ivory Peaks healer listed the warmth stations that sheltered travelers above the tree line.',
  'A Gilded Capital witness recorded the night the guild refused to sell emergency grain at an inflated price.',
  'A Wayheart cartographer completed a world route that welcomed every traveler without requiring an oath of wealth.',
] as const;
export const MJ77_THEMES = ['river', 'harvest', 'tide', 'forest', 'stone', 'forge', 'sail', 'silk', 'glass', 'snow', 'charter', 'confluence'] as const;

export const MJ65_TEMPLE_KEYS: ReadonlyArray<readonly [number, number]> = [[0, 0], [2, 0], [5, 0], [8, 0], [10, 0], [11, 1]];

export const BW43_PALETTE: Record<string, string> = {
  bronze: '#bf8747',
  steel: '#96b0c2',
  copper: '#d67342',
  jade: '#3bab87',
  timber: '#6e4a2b',
  leather: '#784f3b',
  cloth: '#4d789e',
  stone: '#8f8c82',
  obsidian: '#3b4054',
  gold: '#e0b352',
};

export const TRADE_RANKS: ReadonlyArray<readonly [string, number]> = [
  ['Peddler', 0],
  ['Novice Trader', 1],
  ['Journeyman Trader', 15],
  ['Master Merchant', 40],
  ['Trade Empire Founder', 70],
];

export const SCENE_WHISPERS: Record<string, string> = {
  'Willowmere Overworld': 'Welcome to Willowmere, merchant. Your family wagon lies broken, but a new trade empire awaits.',
  'Duskmarket Overworld': 'Duskmarket: every shadow has a price...',
  'Underbazaar Passage': 'Below Duskmarket, the stones remember...',
  'Ivory Peaks Overworld': 'Ivory Peaks: the sky remembers...',
  'Sky-Chain Foundry': 'Above the clouds, the First Traders watched...',
};

export const MJ44_LESSON_KEYS = [
  'found', 'bought', 'sold', 'atelierMade', 'atelierUpgraded', 'atelierTool',
  'forgeMade', 'forgeUpgraded', 'roadBrief', 'routeRepair', 'routeOpen',
  'normal', 'mini', 'templeVisited', 'rested', 'aeonFound', 'aeonUsed', 'level',
] as const;

// ----------------------------------------------------------------------------
// State Types
// ----------------------------------------------------------------------------

export interface GearItem {
  id: string;
  slot: GearSlot;
  name: string;
  power: number;
  rank: number;
  madeAt?: WorkshopKind | string;
  region?: number;
  model?: string;
  material?: string;
  faces?: number;
  vertices?: number;
  crafted?: boolean;
}

export interface BwMeshData {
  v: number[][];
  f: number[][];
}

export interface BwKeyframe {
  f: number;
  pos: number[];
  rot: number;
  scale: number;
  rotX: number;
  rotZ: number;
  scaleVec: number[];
}

export interface BwMeshObject {
  id: number;
  name: string;
  shape: string;
  mat: string;
  mesh: BwMeshData;
  pos: number[];
  rot: number;
  rotX: number;
  rotZ: number;
  scale: number;
  scaleVec: number[];
  roughness: number;
  metallic: number;
  keys: BwKeyframe[];
  visible: boolean;
}

export interface BwProject {
  objects: BwMeshObject[];
  selected: number;
  mode: BlendwrightMode;
  tool: BlendwrightTool;
  selectMode: BlendwrightSelectMode;
  vertex: number;
  edge: number;
  face: number;
  brush: BlendwrightBrush;
  frame: number;
  playing: boolean;
  orbit: { az: number; el: number; dist: number; at: number[]; ortho: boolean };
  axis: 'x' | 'y' | 'z';
  snap: number;
  grid: boolean;
  shading: 'solid' | 'wire';
  focusView: boolean;
  mj49Advanced: boolean;
  showSidebar?: boolean;
  showToolbar?: boolean;
  lessonEdits: Record<string, Record<string, number>>;
  undo: string[];
  redo: string[];
  seq: number;
}

export interface SceneProgress {
  evidenceA?: boolean;
  evidenceB?: boolean;
  evidence?: boolean;
  roadDispatch?: boolean;
  key?: boolean;
  lever?: boolean;
  plate?: boolean;
  seal?: boolean;
  boss?: boolean;
  anchorRestored?: boolean;
  complete?: boolean;
  amber?: boolean;
  azure?: boolean;
  glyph?: boolean;
  pedestal?: boolean;
  relay?: boolean;
  secret?: boolean;
  aeonAttuned?: boolean;
  mj56GlyphOne?: boolean;
  mj56GlyphTwo?: boolean;
  mj56DoorOpen?: boolean;
  charter0?: boolean;
  charter1?: boolean;
  charter2?: boolean;
  charter3?: boolean;
  crate?: { x: number; z: number } | null;
  mj66Loose?: Record<string, { x: number; z: number } | null>;
}

export type MjConsumableItemKind = 'potion' | 'ammo' | 'charge' | 'harness' | 'cargo_seal';

export const MJ_CONSUMABLE_ITEMS: Record<
  MjConsumableItemKind,
  { label: string; gold: number; desc: string; station: WorkshopKind }
> = {
  potion: { label: 'Saffron Salve', gold: 18, desc: '+2 Healing Potions & stronger recovery', station: 'atelier' },
  ammo: { label: 'Bodkin Arrow Quiver', gold: 16, desc: '+10 Bow Arrows', station: 'forge' },
  charge: { label: 'Breach Powder Flask', gold: 22, desc: '+2 Breach Charges for cracked ruins', station: 'forge' },
  harness: { label: 'Reinforced Caravan Harness', gold: 34, desc: '+15 Max HP & +4 Caravan Capacity', station: 'atelier' },
  cargo_seal: { label: 'Charter Assay Wax Seal', gold: 30, desc: '+3 Guild Reputation & +15g Trade Bonus', station: 'atelier' },
};

export interface MerchantsState {
  chapter: number;
  kind: SceneKind;
  site: number;
  gold: number;
  hp: number;
  maxHp: number;
  ammo: number;
  potions: number;
  stamina: number;
  capacity: number;
  character: number;
  mask: number;
  cargo: number[];
  delivered: boolean[];
  found: Record<string, boolean>;
  seen: Record<string, boolean>;
  progress: Record<string, SceneProgress>;
  looted: Record<string, boolean>;
  killed: Record<string, boolean>;
  drops: Record<string, LooseDropItem[]>;
  bossHits: Record<string, number>;
  shaken: Record<string, boolean>;
  materials: Record<MaterialKey, number>;
  gear: GearItem[];
  wear: { sword: string; bow: string; armor: string; tool: string; accessory: string; seal: string };
  consumableTiers: Record<MjConsumableItemKind, number>;
  consigned: GearItem[];
  canon: {
    stage: 'unstarted' | 'training' | 'ready' | 'unconscious' | 'dragging' | 'chained' | 'rescued' | 'light';
    character: number | null;
    form: 'human' | 'veil';
    home: number | null;
    chain: { bound: boolean; struggles: number; rescued: boolean };
    light: Record<string, { orbs: boolean[]; spirit: boolean }>;
    evidence: Record<string, boolean>;
    mercy: Record<string, boolean>;
    abductionSteps: number;
  };
  training: {
    moved: number;
    turned: boolean;
    inspected: boolean;
    provisions: boolean;
    harness: boolean;
    practiceWeapon: boolean;
    sword: boolean;
    bow: boolean;
    dungeonActive: boolean;
    dungeonBoss: boolean;
  };
  apprentice: Record<string, unknown>;
  guildProducts: Array<{
    itemId: string;
    chapter: number;
    station: WorkshopKind;
    slot: GearSlot;
    model: string;
    faces: number;
    vertices: number;
    material: string;
    created: number;
  }>;
  guildSeq: number;
  aeons: {
    unlocked: boolean[];
    selected: number;
    charge: number;
    active: number;
    until: number;
    nextUse: number;
  };
  mj39Survey: Record<string, { visited?: boolean; claimed?: boolean }>;
  mj39Cargo: Record<string, Record<string, boolean>>;
  mj39Fragments: Record<string, boolean>;
  mj39Reputation: number;
  mj40Workshops: Record<string, { profile: number[]; material: string; pattern: string; forgeStage: ForgeStage; heat: number; hits: number; history: number[][] }>;
  bw43Projects: Record<string, BwProject>;
  mj46Guided: Record<string, { done: Record<string, boolean>; trail: Array<{ event: string; scene: string; guide: string; detail: string; at: number }>; rewarded: boolean }>;
  mj54Waypoint: { chapter: number; kind: string; site: number | string } | null;
  mj55: { firstTempleWitnessed: boolean; hiddenLens: boolean; legacyAurelia: boolean };
  mj56: { routeRepaired: boolean; routeOpen: boolean; templeVisited: boolean; roadFolio: boolean; waymark: boolean; checkpoint: boolean };
  mj57: { echoes: boolean[]; pillars: boolean[]; waypointIdx: number };
  mj58: Record<string, unknown>;
  mj65: {
    vStarted: boolean;
    vGuards: boolean[];
    vWon: boolean;
    vHaggle: number;
    vContract: boolean;
    seals: boolean[];
    mnemosStarted: boolean;
    mnemosGuards: boolean[];
    mnemosWon: boolean;
    captureKit: boolean;
    captured: boolean[];
    bloomCrown: boolean;
    duelWins: number;
    duelActive: number;
    duelOpen: boolean;
    flowerSigil: boolean;
    mentorBonus: boolean;
    bonuses: Record<string, boolean>;
  };
  mj67: { broken: Record<string, boolean>; moved: Record<string, { x: number; z: number }>; found: Record<string, boolean>; breached: Record<string, boolean>; charges: number };
  mj70: {
    phase: number;
    a: number;
    b: number;
    c: number;
    latch: number;
    armed: boolean;
    frames: number[];
    tiles: number[];
    board: number[];
    turn: number;
    certified: boolean;
  };
  mj73: {
    started: boolean;
    tracking: boolean;
    witness: boolean[];
    weights: boolean[];
    fraud: boolean;
    ledger: boolean;
    lamps: number;
    restored: boolean;
    reformed: boolean;
    trust: number;
    jarUsed: number;
    stallSold: number;
  };
  mj75: {
    harvested: Record<string, boolean>;
    broken: Record<string, boolean>;
    breached: Record<string, boolean>;
    recovered: Record<string, boolean>;
    splashed: Record<string, boolean>;
  };
  mj77: {
    tablets: Record<string, boolean>;
    vaults: Record<string, { step: number; claimed: boolean; mistakes: number }>;
    certificates: Record<string, boolean>;
    bonuses: Record<string, boolean>;
    pending: GearItem[];
  };
  mj78: { charted: Record<string, boolean>; bonuses: Record<string, boolean> };
  mj79: { records: Record<string, boolean>; milestones: Record<string, boolean> };
  roadTime: {
    hour: number;
    dayLength: 160 | 480 | 900;
    toneStrength: number;
    clockEnabled: boolean;
    weatherMode: 'gentle' | 'faithful' | 'off';
    weather: RoadWeather;
    weatherTimer: number;
    particlesEnabled: boolean;
    seenWhispers: Record<string, boolean>;
  };
  comfort: {
    autoCam: boolean;
    turnSpeed: number;
    lookAhead: number;
    reduceMotion: 'auto' | 'on' | 'off';
    muted: boolean;
  };
  carrying: '' | 'amber' | 'azure';
  carryingProp: { key: string; kind: 'jar' | 'crate' | 'barrel' } | null;
  story: StoryExtensionState;
  canonTimerUntil?: number;
  lastMsg: string;
}

export interface LooseDropItem {
  id: string;
  x: number;
  z: number;
  kind: 'gold' | 'material' | 'potion' | 'arrow';
  mat?: MaterialKey;
  amount: number;
  label: string;
}

export interface TreeNode {
  id: string;
  key: string;
  x: number;
  z: number;
  shaken: boolean;
}

export interface ThrownPropProjectile {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  kind: 'jar' | 'crate' | 'barrel';
  key: string;
}

export interface SceneObject {
  id: string;
  type: string;
  x: number;
  z: number;
  label: string;
  site?: number;
  orb?: number;
  ring?: number;
  witness?: number;
  aeonIndex?: number;
  mj73Index?: number;
  index?: number;
  kind?: string;
  key?: string;
  gate?: string;
  sphere?: string;
  mat?: MaterialKey;
  cover?: string;
  mj54Style?: string;
}

export interface SceneEnemy {
  id: string;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  boss: boolean;
  kind: string;
  name: string;
  damage: number;
  speed: number;
  range: number;
  lastAttackAt: number;
  warnUntil: number;
  warnStartedAt: number;
  warnMode: 'sweep' | 'line' | 'rush' | 'shockwave';
  aimX: number;
  aimZ: number;
  weakUntil: number;
  stunUntil: number;
  hitFlash: number;
  phase: number;
  mj44Trial?: 'normal' | 'mini' | 'level' | 'dungeon';
  mj65Role?: string;
  mj65Index?: number;
  mj65Capture?: number;
  storyTag?: string;
}

export interface SceneNpc {
  id: string;
  x: number;
  z: number;
  role: 'trader' | 'atelier' | 'forge' | 'witness' | 'vespera' | 'mnemos' | 'trisera';
  job: string;
  name: string;
  tint: string;
  facing: number;
}

export interface GeneratedSceneMap {
  id: string;
  chapter: number;
  kind: SceneKind;
  site: number;
  width: number;
  height: number;
  walls: number[];
  objects: SceneObject[];
  enemies: SceneEnemy[];
  npcs: SceneNpc[];
  trees: TreeNode[];
  drops: LooseDropItem[];
  deep: Array<{ x: number; z: number }>;
  shallows: Array<{ x: number; z: number; key: string }>;
  grass: Array<{ x: number; z: number; key: string }>;
  spawn: { x: number; z: number };
}

export interface SaveBackupSlot {
  savedAt: number;
  kb: string;
  version: string;
  digest: string;
  payload: string;
}

// ----------------------------------------------------------------------------
// Helpers & Procedural Math
// ----------------------------------------------------------------------------

export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function sceneId(ch: number, kind: SceneKind, site: number): string {
  return `${ch}:${kind}:${site}`;
}

export function getSceneTuple(ch: number, kind: SceneKind, site: number): SceneTuple {
  const idx = kind === 'world' ? 0 : kind === 'dungeon' ? 1 + site : 3 + site;
  return MJ39_SCENES[clamp(ch, 0, 11) * 5 + clamp(idx, 0, 4)];
}

export function fnv1aDigest(str: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function createRng(seedVal: number): () => number {
  let s = seedVal >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ----------------------------------------------------------------------------
// Blendwright 3D Primitive & Lathe Geometry (Pure CPU Buffers)
// ----------------------------------------------------------------------------

let bwSeq = 100;

export function bw43Lathe(profile: Array<[number, number]>, n = 20): BwMeshData {
  const v: number[][] = [];
  const f: number[][] = [];
  for (let j = 0; j < profile.length; j++) {
    for (let i = 0; i < n; i++) {
      const a = (i * Math.PI * 2) / n;
      v.push([Math.cos(a) * profile[j][0], profile[j][1], Math.sin(a) * profile[j][0]]);
    }
  }
  for (let j = 0; j < profile.length - 1; j++) {
    for (let i = 0; i < n; i++) {
      const a = j * n + i;
      const b = j * n + ((i + 1) % n);
      const c = (j + 1) * n + i;
      const d = (j + 1) * n + ((i + 1) % n);
      f.push([a, c, b], [b, c, d]);
    }
  }
  v.push([0, profile[0][1], 0], [0, profile[profile.length - 1][1], 0]);
  for (let i = 0; i < n; i++) {
    f.push([v.length - 2, i, (i + 1) % n]);
    const a = (profile.length - 1) * n + i;
    const b = (profile.length - 1) * n + ((i + 1) % n);
    f.push([v.length - 1, b, a]);
  }
  return { v, f };
}

export function bw43Box(): BwMeshData {
  return {
    v: [
      [-0.5, -0.5, -0.5], [0.5, -0.5, -0.5], [0.5, 0.5, -0.5], [-0.5, 0.5, -0.5],
      [-0.5, -0.5, 0.5], [0.5, -0.5, 0.5], [0.5, 0.5, 0.5], [-0.5, 0.5, 0.5],
    ],
    f: [
      [0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7],
      [0, 4, 7], [0, 7, 3], [1, 2, 6], [1, 6, 5],
      [3, 7, 6], [3, 6, 2], [0, 1, 5], [0, 5, 4],
    ],
  };
}

export function bw43Prim(name: string): BwMeshData {
  if (name === 'Plane') {
    const m = bw43Box();
    m.v = m.v.map(([x, y, z]) => [x, y * 0.012, z]);
    return m;
  }
  if (name === 'Cone') return bw43Lathe([[0.55, -0.7], [0.43, -0.35], [0.05, 0.7]], 16);
  if (name === 'Sphere') {
    const p: Array<[number, number]> = [];
    for (let j = 0; j <= 10; j++) {
      const a = (Math.PI * j) / 10;
      p.push([Math.max(0.01, 0.65 * Math.sin(a)), 0.65 * Math.cos(a)]);
    }
    return bw43Lathe(p, 14);
  }
  if (name === 'Cylinder') return bw43Lathe([[0.43, -0.65], [0.43, 0.65]], 16);
  if (name === 'Seal') return bw43Lathe([[0.34, -0.75], [0.48, -0.60], [0.50, -0.25], [0.44, 0.15], [0.60, 0.37], [0.58, 0.56], [0.33, 0.71]], 16);
  if (name === 'Goblet') return bw43Lathe([[0.48, -0.78], [0.53, -0.68], [0.15, -0.63], [0.13, -0.20], [0.19, 0.05], [0.55, 0.24], [0.63, 0.62], [0.57, 0.80]], 16);
  if (name === 'Ring') return bw43Lathe([[0.35, -0.1], [0.52, -0.08], [0.57, 0], [0.52, 0.08], [0.35, 0.1]], 16);
  if (name === 'Blade') {
    const p: Array<[number, number]> = [[0.10, -1.45], [0.24, -1.28], [0.26, -0.8], [0.22, -0.35], [0.18, 0.3], [0.13, 0.95], [0.035, 1.42], [0.003, 1.64]];
    const v: number[][] = [];
    const f: number[][] = [];
    for (const [w, y] of p) {
      v.push([-w, y, -0.09], [0, y, 0.12], [w, y, -0.09], [0, y, -0.16]);
    }
    for (let j = 0; j < p.length - 1; j++) {
      for (let i = 0; i < 4; i++) {
        const a = j * 4 + i;
        const b = j * 4 + ((i + 1) % 4);
        const c = (j + 1) * 4 + i;
        const d = (j + 1) * 4 + ((i + 1) % 4);
        f.push([a, b, d], [a, d, c]);
      }
    }
    f.push([0, 3, 2], [0, 2, 1]);
    return { v, f };
  }
  if (name === 'Banner') {
    const g = bw43Box();
    g.v = g.v.map(([x, y, z]) => [x * 0.9, y * 1.4, z * 0.075]);
    return g;
  }
  if (name === 'Torus') {
    const v: number[][] = [];
    const f: number[][] = [];
    const R = 0.53;
    const r = 0.17;
    const n = 16;
    const m = 10;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < m; j++) {
        const a = (i * 2 * Math.PI) / n;
        const b = (j * 2 * Math.PI) / m;
        v.push([(R + r * Math.cos(b)) * Math.cos(a), r * Math.sin(b), (R + r * Math.cos(b)) * Math.sin(a)]);
      }
    }
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < m; j++) {
        const a = i * m + j;
        const b = i * m + ((j + 1) % m);
        const c = ((i + 1) % n) * m + j;
        const d = ((i + 1) % n) * m + ((j + 1) % m);
        f.push([a, c, b], [b, c, d]);
      }
    }
    return { v, f };
  }
  return bw43Box();
}

export function createBwObject(name: string, shape: string, mat: string, x = 0, y = 0, z = 0): BwMeshObject {
  return {
    id: ++bwSeq,
    name,
    shape,
    mat,
    mesh: bw43Prim(shape),
    pos: [x, y, z],
    rot: 0,
    rotX: 0,
    rotZ: 0,
    scale: 1,
    scaleVec: [1, 1, 1],
    roughness: mat === 'steel' ? 0.27 : 0.62,
    metallic: ['bronze', 'steel', 'copper', 'gold'].includes(mat) ? 0.75 : 0.08,
    keys: [],
    visible: true,
  };
}

export function createBwStartProject(kind: WorkshopKind): BwProject {
  const isForge = kind === 'forge';
  const objects = isForge
    ? [
        createBwObject('Tempered blade', 'Blade', 'steel', -0.2, 0.2, 0),
        createBwObject('Bronze crossguard', 'Box', 'bronze', -0.2, -0.7, 0),
        createBwObject('Leather grip', 'Cylinder', 'leather', -0.2, -1.3, 0),
        createBwObject('Guard shield', 'Cylinder', 'steel', 1.6, -0.3, 0.1),
      ]
    : [
        createBwObject('Merchant seal', 'Seal', 'bronze', 0, 0, 0),
        createBwObject('Turned goblet', 'Goblet', 'jade', -1.7, 0, 0.2),
        createBwObject('Guild banner', 'Banner', 'cloth', 1.8, 0.1, 0.1),
      ];
  if (isForge) {
    objects[1].scale = 0.62;
    objects[2].scale = 0.47;
    objects[3].rot = Math.PI / 2;
  }
  return {
    objects,
    selected: 0,
    mode: 'object',
    tool: 'move',
    selectMode: 'vertex',
    vertex: 0,
    edge: 0,
    face: 0,
    brush: 'inflate',
    frame: 0,
    playing: false,
    orbit: { az: 0.65, el: 0.42, dist: 7.3, at: [0, 0.12, 0], ortho: false },
    axis: 'x',
    snap: 0,
    grid: true,
    shading: 'solid',
    focusView: false,
    mj49Advanced: true,
    showSidebar: true,
    showToolbar: true,
    lessonEdits: {},
    undo: [],
    redo: [],
    seq: 30,
  };
}

// ----------------------------------------------------------------------------
// Initial State & Save Vault (up55)
// ----------------------------------------------------------------------------

export function createInitialMerchantsState(): MerchantsState {
  const s: MerchantsState = {
    chapter: 0,
    kind: 'world',
    site: 0,
    gold: 250,
    hp: 100,
    maxHp: 100,
    ammo: 15,
    potions: 3,
    stamina: 100,
    capacity: 16,
    character: 0,
    mask: 0,
    cargo: Array(12).fill(0),
    delivered: Array(12).fill(false),
    found: {},
    seen: {},
    progress: {},
    looted: {},
    killed: {},
    drops: {},
    bossHits: {},
    shaken: {},
    materials: { ore: 0, hide: 0, crystal: 0, timber: 0, essence: 0 },
    gear: [
      { id: 'blade', slot: 'sword', name: 'Steel Saber', power: 8, rank: 0 },
      { id: 'bow', slot: 'bow', name: 'Traveler Bow', power: 7, rank: 0 },
      { id: 'coat', slot: 'armor', name: 'Traveler Coat', power: 4, rank: 0 },
    ],
    wear: { sword: 'blade', bow: 'bow', armor: 'coat', tool: '', accessory: '', seal: '' },
    consumableTiers: { potion: 0, ammo: 0, charge: 0, harness: 0, cargo_seal: 0 },
    consigned: [],
    canon: {
      stage: 'unstarted',
      character: null,
      form: 'human',
      home: null,
      chain: { bound: false, struggles: 0, rescued: false },
      light: {},
      evidence: {},
      mercy: {},
      abductionSteps: 0,
    },
    training: {
      moved: 0,
      turned: false,
      inspected: false,
      provisions: false,
      harness: false,
      practiceWeapon: false,
      sword: false,
      bow: false,
      dungeonActive: false,
      dungeonBoss: false,
    },
    apprentice: {},
    guildProducts: [],
    guildSeq: 0,
    aeons: {
      unlocked: Array(8).fill(false),
      selected: 0,
      charge: 100,
      active: -1,
      until: 0,
      nextUse: 0,
    },
    mj39Survey: {},
    mj39Cargo: {},
    mj39Fragments: {},
    mj39Reputation: 0,
    mj40Workshops: {},
    bw43Projects: {},
    mj46Guided: {},
    mj54Waypoint: null,
    mj55: { firstTempleWitnessed: false, hiddenLens: false, legacyAurelia: false },
    mj56: { routeRepaired: false, routeOpen: false, templeVisited: false, roadFolio: false, waymark: false, checkpoint: false },
    mj57: { echoes: [false, false, false], pillars: [false, false, false], waypointIdx: 0 },
    mj58: {},
    mj65: {
      vStarted: false,
      vGuards: [false, false],
      vWon: false,
      vHaggle: 0,
      vContract: false,
      seals: [false, false, false, false, false, false],
      mnemosStarted: false,
      mnemosGuards: [false, false],
      mnemosWon: false,
      captureKit: false,
      captured: Array(12).fill(false),
      bloomCrown: false,
      duelWins: 0,
      duelActive: -1,
      duelOpen: false,
      flowerSigil: false,
      mentorBonus: false,
      bonuses: {},
    },
    mj67: { broken: {}, moved: {}, found: {}, breached: {}, charges: 2 },
    mj70: {
      phase: 0,
      a: 1,
      b: 0,
      c: 0,
      latch: 0,
      armed: false,
      frames: [],
      tiles: [...MJ70_ORIGINAL_TILES],
      board: Array(9).fill(0),
      turn: 1,
      certified: false,
    },
    mj73: {
      started: false,
      tracking: false,
      witness: [false, false, false, false],
      weights: [false, false, false, false, false, false, false],
      fraud: false,
      ledger: false,
      lamps: 0,
      restored: false,
      reformed: false,
      trust: 0,
      jarUsed: 0,
      stallSold: 0,
    },
    mj75: { harvested: {}, broken: {}, breached: {}, recovered: {}, splashed: {} },
    mj77: { tablets: {}, vaults: {}, certificates: {}, bonuses: {}, pending: [] },
    mj78: { charted: {}, bonuses: {} },
    mj79: { records: {}, milestones: {} },
    roadTime: {
      hour: 7.5,
      dayLength: 480,
      toneStrength: 0.6,
      clockEnabled: true,
      weatherMode: 'gentle',
      weather: 'clear',
      weatherTimer: 0,
      particlesEnabled: true,
      seenWhispers: {},
    },
    comfort: {
      autoCam: true,
      turnSpeed: 1.0,
      lookAhead: 1.0,
      reduceMotion: 'auto',
      muted: false,
    },
    carrying: '',
    carryingProp: null,
    story: createInitialStoryExtension(),
    lastMsg: 'Welcome to Willowmere! Speak with the Road Witness, open your chest (E), or explore the Blendwright stations.',
  };
  return s;
}

export function normalizeMerchantsState(raw: Partial<MerchantsState> | null | undefined): MerchantsState {
  const base = createInitialMerchantsState();
  if (!raw || typeof raw !== 'object') return base;
  const merged: MerchantsState = {
    ...base,
    ...raw,
    materials: { ...base.materials, ...(raw.materials || {}) },
    wear: { ...base.wear, ...(raw.wear || {}) },
    consumableTiers: { ...base.consumableTiers, ...(raw.consumableTiers || {}) },
    canon: { ...base.canon, ...(raw.canon || {}), chain: { ...base.canon.chain, ...(raw.canon?.chain || {}) } },
    training: { ...base.training, ...(raw.training || {}) },
    aeons: {
      ...base.aeons,
      ...(raw.aeons || {}),
      unlocked: Array.from({ length: 8 }, (_, i) => Boolean(raw.aeons?.unlocked?.[i])),
    },
    mj55: { ...base.mj55, ...(raw.mj55 || {}) },
    mj56: { ...base.mj56, ...(raw.mj56 || {}) },
    mj57: { ...base.mj57, ...(raw.mj57 || {}) },
    mj65: { ...base.mj65, ...(raw.mj65 || {}) },
    mj67: { ...base.mj67, ...(raw.mj67 || {}) },
    mj70: {
      ...base.mj70,
      ...(raw.mj70 || {}),
      tiles: Array.isArray(raw.mj70?.tiles) && raw.mj70.tiles.length === 25 ? raw.mj70.tiles : [...MJ70_ORIGINAL_TILES],
      board: Array.isArray(raw.mj70?.board) && raw.mj70.board.length === 9 ? raw.mj70.board : Array(9).fill(0),
    },
    mj73: { ...base.mj73, ...(raw.mj73 || {}) },
    mj75: { ...base.mj75, ...(raw.mj75 || {}) },
    mj77: { ...base.mj77, ...(raw.mj77 || {}) },
    mj78: { ...base.mj78, ...(raw.mj78 || {}) },
    mj79: { ...base.mj79, ...(raw.mj79 || {}) },
    roadTime: { ...base.roadTime, ...(raw.roadTime || {}) },
    comfort: { ...base.comfort, ...(raw.comfort || {}) },
    story: normalizeStoryExtension(raw.story),
  };
  if (!Array.isArray(merged.cargo) || merged.cargo.length !== 12) merged.cargo = Array(12).fill(0);
  if (!Array.isArray(merged.delivered) || merged.delivered.length !== 12) merged.delivered = Array(12).fill(false);
  return merged;
}

export function createSaveVaultBackup(state: MerchantsState): SaveBackupSlot {
  const payload = JSON.stringify(state);
  return {
    savedAt: Date.now(),
    kb: Math.max(1, Math.round(payload.length / 1024)) + ' KB',
    version: 'r82 · Road Time',
    digest: fnv1aDigest(payload),
    payload,
  };
}

export function exportSaveVaultJson(state: MerchantsState, backups: SaveBackupSlot[]): string {
  const payload = JSON.stringify(state);
  return JSON.stringify(
    {
      format: 'up55-vault',
      game: 'merchants_journey',
      version: 'r82 · Road Time',
      exportedAt: new Date().toISOString(),
      digest: fnv1aDigest(payload),
      state,
      backups: backups.slice(0, 3),
    },
    null,
    2
  );
}

export function parseImportVaultJson(rawText: string): { state: MerchantsState; warning?: string } {
  const parsed = JSON.parse(rawText);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid JSON save vault format.');
  }
  const candidate = parsed.format === 'up55-vault' && parsed.state ? parsed.state : parsed;
  if (!Array.isArray(candidate.cargo) || typeof candidate.chapter !== 'number') {
    throw new Error('This file does not contain valid Merchant’s Journey state.');
  }
  let warning: string | undefined;
  if (parsed.format === 'up55-vault' && parsed.digest) {
    const actual = fnv1aDigest(JSON.stringify(candidate));
    if (actual !== parsed.digest) {
      warning = 'Checksum mismatch detected (edited export); state recovered cautiously.';
    }
  }
  return { state: normalizeMerchantsState(candidate), warning };
}

// ----------------------------------------------------------------------------
// Road Time Engine (r82 Day/Night, Weather, Ranks, Whispers)
// ----------------------------------------------------------------------------

const PHASE_TONES: Record<DayPhase, { c: [number, number, number]; a: number }> = {
  night: { c: [10, 14, 44], a: 165 / 255 },
  dawn: { c: [170, 120, 100], a: 60 / 255 },
  day: { c: [255, 255, 255], a: 0 },
  dusk: { c: [150, 80, 50], a: 70 / 255 },
};
const PHASE_EDGES: ReadonlyArray<[number, DayPhase, DayPhase]> = [
  [5, 'night', 'dawn'],
  [6, 'dawn', 'day'],
  [17, 'day', 'dusk'],
  [20, 'dusk', 'night'],
];

export function getPhaseName(hour: number): DayPhase {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 6 && h < 17) return 'day';
  if (h >= 17 && h < 20) return 'dusk';
  if (h < 5 || h >= 20) return 'night';
  return 'dawn';
}

export function formatClockHHMM(hour: number): string {
  const totalMin = Math.floor((((hour % 24) + 24) % 24) * 60) % 1440;
  const hh = String(Math.floor(totalMin / 60)).padStart(2, '0');
  const mm = String(totalMin % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function getToneAt(hour: number, weather: RoadWeather): { c: [number, number, number]; a: number } {
  const h = ((hour % 24) + 24) % 24;
  let t = PHASE_TONES[getPhaseName(h)];
  const win = 0.35;
  for (const [edge, fromP, toP] of PHASE_EDGES) {
    if (Math.abs(h - edge) < win) {
      const k = clamp((h - (edge - win)) / (2 * win), 0, 1);
      const sm = k * k * (3 - 2 * k);
      const a = PHASE_TONES[fromP];
      const b = PHASE_TONES[toP];
      const p0 = a.c[0] * a.a + (b.c[0] * b.a - a.c[0] * a.a) * sm;
      const p1 = a.c[1] * a.a + (b.c[1] * b.a - a.c[1] * a.a) * sm;
      const p2 = a.c[2] * a.a + (b.c[2] * b.a - a.c[2] * a.a) * sm;
      const al = a.a + (b.a - a.a) * sm;
      t = al > 1e-4 ? { c: [p0 / al, p1 / al, p2 / al], a: al } : { c: [0, 0, 0], a: 0 };
      break;
    }
  }
  if (weather === 'storm') {
    t = { c: [40, 44, 56], a: Math.min(0.92, t.a + 75 / 255) };
  }
  return t;
}

export function getTradeRank(reputation: number): string {
  let rank = TRADE_RANKS[0][0];
  for (const [name, minRep] of TRADE_RANKS) {
    if (reputation >= minRep) rank = name;
  }
  return rank;
}

export function getClimateForChapter(chapter: number): 'alpine' | 'desert' | 'temperate' {
  if (chapter === 4 || chapter === 9) return 'alpine';
  if (chapter === 8) return 'desert';
  return 'temperate';
}

export function rollRoadWeather(state: MerchantsState, rand = Math.random()): { weather: RoadWeather; message?: string } {
  if (state.kind !== 'world' || state.roadTime.weatherMode === 'off') {
    state.roadTime.weather = 'clear';
    return { weather: 'clear' };
  }
  const climate = getClimateForChapter(state.chapter);
  const stormChance = state.roadTime.weatherMode === 'faithful' ? 0.35 : 0.14;
  const precipChance = state.roadTime.weatherMode === 'faithful' ? 0.25 : 0.18;
  let next: RoadWeather = 'clear';
  if (rand < stormChance) {
    next = climate === 'desert' ? 'sandstorm' : climate === 'alpine' ? 'snow' : 'storm';
  } else if (rand < stormChance + precipChance) {
    next = climate === 'desert' ? 'sandstorm' : climate === 'alpine' ? 'snow' : 'rain';
  }
  const prev = state.roadTime.weather;
  state.roadTime.weather = next;
  if (next === prev) return { weather: next };
  const msgs: Record<RoadWeather, string> = {
    clear: 'The skies clear over the market.',
    storm: 'Storm clouds gather over the trade road.',
    rain: 'Rain sweeps in over the road.',
    snow: 'Snow begins to settle on the road.',
    sandstorm: 'A sandstorm rises over the road.',
  };
  return { weather: next, message: msgs[next] };
}

export function advanceRoadTime(
  state: MerchantsState,
  dt: number
): { rankUp?: string; weatherMsg?: string; whisper?: string } {
  const out: { rankUp?: string; weatherMsg?: string; whisper?: string } = {};
  if (!state.roadTime.clockEnabled) return out;
  const hoursPerSec = 24 / Math.max(60, state.roadTime.dayLength);
  state.roadTime.hour = (state.roadTime.hour + dt * hoursPerSec) % 24;
  state.roadTime.weatherTimer += dt;
  if (state.roadTime.weatherTimer >= 30) {
    state.roadTime.weatherTimer = 0;
    const rw = rollRoadWeather(state);
    if (rw.message) out.weatherMsg = rw.message;
  }
  const sceneName = getSceneTuple(state.chapter, state.kind, state.site)[0];
  if (SCENE_WHISPERS[sceneName] && !state.roadTime.seenWhispers[sceneName]) {
    state.roadTime.seenWhispers[sceneName] = true;
    out.whisper = SCENE_WHISPERS[sceneName];
  }
  return out;
}

// ----------------------------------------------------------------------------
// 37x37 Map Generation & BFS Navigation (worldMap / interiorMap)
// ----------------------------------------------------------------------------

export function findBfsRoute(
  walls: number[],
  sx: number,
  sz: number,
  tx: number,
  tz: number
): Array<{ x: number; z: number }> {
  const N = MJ_GRID_SIZE;
  const ix = (x: number, z: number) => z * N + x;
  const x0 = clamp(Math.floor(sx), 1, N - 2);
  const z0 = clamp(Math.floor(sz), 1, N - 2);
  const x1 = clamp(Math.floor(tx), 1, N - 2);
  const z1 = clamp(Math.floor(tz), 1, N - 2);
  if (x0 === x1 && z0 === z1) return [{ x: tx, z: tz }];

  const prev = new Int16Array(N * N).fill(-1);
  const queue: number[] = [ix(x0, z0)];
  prev[ix(x0, z0)] = ix(x0, z0);

  let found = false;
  let head = 0;
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  while (head < queue.length) {
    const cur = queue[head++];
    if (cur === ix(x1, z1)) {
      found = true;
      break;
    }
    const cx = cur % N;
    const cz = (cur / N) | 0;
    for (const [dx, dz] of dirs) {
      const nx = cx + dx;
      const nz = cz + dz;
      if (nx <= 0 || nz <= 0 || nx >= N - 1 || nz >= N - 1) continue;
      const ni = ix(nx, nz);
      if (prev[ni] !== -1) continue;
      if (walls[ni] !== 0 && ni !== ix(x1, z1)) continue;
      prev[ni] = cur;
      queue.push(ni);
    }
  }
  if (!found) return [];
  const path: Array<{ x: number; z: number }> = [];
  let cur = ix(x1, z1);
  while (cur !== ix(x0, z0) && cur >= 0) {
    path.push({ x: (cur % N) + 0.5, z: ((cur / N) | 0) + 0.5 });
    cur = prev[cur];
  }
  path.reverse();
  return path;
}

export function generateMerchantsScene(state: MerchantsState): GeneratedSceneMap {
  const N = MJ_GRID_SIZE;
  const ch = clamp(state.chapter, 0, 11);
  const kind = state.kind;
  const site = clamp(state.site, 0, 1);
  const sid = sceneId(ch, kind, site);
  const seed = (ch + 1) * 18431 + (kind === 'world' ? 37 : kind === 'dungeon' ? 900 : 5500) + site * 617;
  const rng = createRng(seed);
  const walls = Array(N * N).fill(1);
  const ix = (x: number, z: number) => z * N + x;

  const objects: SceneObject[] = [];
  const enemies: SceneEnemy[] = [];
  const npcs: SceneNpc[] = [];
  const trees: TreeNode[] = [];
  const drops: LooseDropItem[] = [];
  const deep: Array<{ x: number; z: number }> = [];
  const shallows: Array<{ x: number; z: number; key: string }> = [];
  const grass: Array<{ x: number; z: number; key: string }> = [];

  const carve = (x: number, z: number, w: number, h: number) => {
    for (let j = z; j < z + h; j++) {
      for (let i = x; i < x + w; i++) {
        if (i > 0 && j > 0 && i < N - 1 && j < N - 1) walls[ix(i, j)] = 0;
      }
    }
  };
  const clearCircle = (cx: number, cz: number, r: number) => {
    for (let z = Math.max(2, cz - r); z <= Math.min(N - 3, cz + r); z++) {
      for (let x = Math.max(2, cx - r); x <= Math.min(N - 3, cx + r); x++) {
        if ((x - cx) * (x - cx) + (z - cz) * (z - cz) <= r * r) walls[ix(x, z)] = 0;
      }
    }
  };
  const corridor = (a: [number, number], b: [number, number], wide = 2, mode = 0) => {
    let [x, z] = a;
    const step = (axis: 'x' | 'z', target: number) => {
      let guard = 0;
      while ((axis === 'x' ? x : z) !== target && guard++ < 44) {
        carve(x - wide + 1, z - wide + 1, wide * 2 - 1, wide * 2 - 1);
        if (axis === 'x') x += Math.sign(target - x);
        else z += Math.sign(target - z);
      }
    };
    if (mode % 2) {
      step('z', b[1]);
      step('x', b[0]);
    } else {
      step('x', b[0]);
      step('z', b[1]);
    }
    carve(x - 1, z - 1, 3, 3);
  };
  let objSeq = 0;
  const mark = (type: string, x: number, z: number, label: string, extra: Partial<SceneObject> = {}) => {
    carve(Math.round(x) - 1, Math.round(z) - 1, 3, 3);
    objects.push({ id: `${sid}:${type}:${objSeq++}`, type, x: x + 0.5, z: z + 0.5, label, ...extra });
  };

  const spawnMob = (x: number, z: number, i: number, boss = false, forcedKind: string | null = null, extra: Partial<SceneEnemy> = {}) => {
    const tag = `${sid}:enemy:${i}`;
    if (state.killed[tag] && !extra.mj44Trial) return;
    const archetype = forcedKind || (boss ? 'boss' : MOBS_BY_REGION[ch][(i + site) % 3]);
    const speedMap: Record<string, number> = {
      wolf: 2.5, scout: 2.2, sailor: 1.7, marauder: 1.8, golem: 0.85,
      automaton: 1.1, wraith: 1.45, serpent: 2.15, scarab: 2.05,
      sentinel: 1.05, knight: 1.4, specter: 1.9, boss: 1.16,
    };
    const isRanged = ['scout', 'wraith', 'automaton', 'sentinel', 'specter'].includes(archetype);
    const nameMap: Record<string, string> = {
      wolf: 'Frightened Ridge Wolf', serpent: 'Curse-stricken Serpent', scout: 'Bandit Scout',
      sailor: 'Smuggler', marauder: 'Rival Caravan Enforcer', wraith: 'Record Haunting',
      scarab: 'Shadow Insect Carrier', knight: 'Corrupt Retainer',
    };
    const maxHp = (boss ? 190 : 64) + ch * (boss ? 39 : 12);
    enemies.push({
      id: tag,
      x: x + 0.5,
      z: z + 0.5,
      boss,
      kind: archetype,
      name: boss ? (getSceneTuple(ch, kind, site)[5] || RR_FIELD_NAMES[ch % 9][site === 0 ? 0 : 2]) : (nameMap[archetype] || archetype),
      hp: maxHp,
      maxHp,
      damage: (boss ? 22 : 9) + ch * 2,
      speed: boss ? (ch % 4 === 0 ? 1.85 : ch % 4 === 1 ? 0.92 : 1.18) : (speedMap[archetype] || 1.5),
      range: boss ? (ch % 4 === 1 ? 5.5 : 3.3) : (isRanged ? 5.4 : 2.25),
      lastAttackAt: 0,
      warnUntil: 0,
      warnStartedAt: 0,
      warnMode: boss ? 'shockwave' : isRanged ? 'line' : 'sweep',
      aimX: x + 0.5,
      aimZ: z + 0.5,
      weakUntil: 0,
      stunUntil: 0,
      hitFlash: 0,
      phase: 1,
      ...extra,
    });
  };

  if (kind === 'world') {
    const st = REGION_STYLES[ch];
    const pts = WORLD_DESTINATIONS[ch];
    const market: [number, number] = [ch % 2 ? 29 : 7, 31];
    const broker: [number, number] = [ch % 2 ? 7 : 29, 31];

    for (let z = 2; z < N - 2; z++) {
      for (let x = 2; x < N - 2; x++) {
        const n = Math.sin(x * 0.41 + (ch + 1) * 1.11) * Math.cos(z * 0.31 - ch * 0.7);
        walls[ix(x, z)] = rng() < clamp(st.open + n * 0.16, 0.12, 0.94) ? 0 : 1;
      }
    }
    for (let i = 0; i < N; i++) {
      walls[ix(i, 0)] = walls[ix(0, i)] = walls[ix(i, N - 1)] = walls[ix(N - 1, i)] = 1;
    }
    // Overworld South Trade Highway entry archway (x = 17..19, z = 0..4) leading into plaza
    for (let z = 0; z <= 4; z++) {
      for (let x = 17; x <= 19; x++) walls[ix(x, z)] = 0;
    }
    corridor([18, 3], [18, 18], 2, 0);
    corridor([18, 18], [18, 30], 2, 0);
    clearCircle(18, 30, 5);
    clearCircle(18, 18, 3);

    const anchors: Array<[number, number]> = [[18, 30], market, broker, ...pts];
    for (let i = 1; i < anchors.length; i++) {
      const end = anchors[i];
      const mid: [number, number] = [
        clamp(Math.round((18 + end[0]) / 2 + (((ch + i * 7) % 9) - 4)), 4, 32),
        clamp(Math.round((30 + end[1]) / 2 + (((ch * 3 + i * 5) % 9) - 4)), 4, 32),
      ];
      corridor(anchors[0], mid, 2, i + ch);
      corridor(mid, end, 2, i + ch + 1);
      clearCircle(end[0], end[1], 2);
    }

    // Core Trade & Story Stations
    mark('market', market[0], market[1], `${REGIONS[ch]} Market · Buy & Sell Trade Goods (E)`);
    mark('broker', broker[0], broker[1], `Caravan Brokerage · Deliver ${GOODS[ch]} (E)`);

    // Physical Atelier & Forge pavilions flanking the town square
    clearCircle(12, 29, 2);
    clearCircle(24, 29, 2);
    corridor([18, 30], [12, 29], 2, 1);
    corridor([18, 30], [24, 29], 2, 2);
    mark('mj40Workshop', 12, 29, 'Blue Blendwright Atelier · Craft Armor & Quest Tools (E)');
    mark('mj41Forge', 24, 29, 'Orange Blendwright Forge · Smelt & Forge Swords (E)');

    // Trade Evidence & Road Dispatch
    corridor([18, 30], [22, 26], 2, ch);
    mark('evidenceA', 24, 27, 'Sealed Trade Account · Examine Evidence (E)');
    mark('evidenceB', 20, 26, 'Witness Testimony Stand · Record Statement (E)');
    mark('evidence', 22, 26, `Reconciliation Desk · ${RR_EVIDENCE_NAMES[ch % 4]} (E)`);
    mark('roadDispatch', 24, 24, `Road Dispatch · ${MJ_DISPATCHES[ch][0]} (E)`);

    // Wayfarer Arch & Scene Survey Contract
    clearCircle(18, 33, 2);
    corridor([18, 30], [18, 33], 2, 0);
    mark('mj54Waygate', 18, 33, 'Wayfarer Arch · Travel Across All 12 Regions (E)');
    clearCircle(13, 33, 1);
    clearCircle(23, 33, 1);
    clearCircle(26, 33, 1);
    corridor([18, 33], [13, 33], 1, 901);
    corridor([18, 33], [26, 33], 1, 902);
    mark('crossWaygateHub', 13, 33, 'Cross-Realm Waygate: MC Overworld Hub (E)');
    mark('crossWaygateRelics', 23, 33, 'Cross-Realm Waygate: Classic Relic Roads (E)');
    mark('crossWaygateV56', 26, 33, 'Cross-Realm Waygate: Relic Roads v56 (E)');
    clearCircle(14, 31, 2);
    mark('mj39Survey', 14, 31, `${getSceneTuple(ch, 'world', 0)[0]} Survey Desk (E)`);

    // 4 Interior Entrances (2 Dungeons + 2 Temples)
    pts.forEach(([x, z], i) => {
      const k: SceneKind = i < 2 ? 'dungeon' : 'temple';
      const sIdx = i % 2;
      const style = MJ54_ENTRANCE_CATALOG[ch][(k === 'temple' ? 2 : 0) + sIdx];
      mark(k === 'dungeon' ? 'doorD' : 'doorT', x, z, `${MJ54_LABELS[style]} · ${getSceneTuple(ch, k, sIdx)[0]} (E)`, {
        site: sIdx,
        mj54Style: style,
      });
    });

    // Willowmere First Fairy Apprenticeship Stations (Ch 0 unstarted)
    if (ch === 0 && state.canon.stage === 'unstarted') {
      mark('mj44Find', 15, 28, 'Starter Supply Chest · Recover Ore, Timber & Hide (E)');
      mark('mj56Signal', 21, 28, 'Road Signal Winch · Repair & Raise Practice Route (E)');
      mark('mj55Camp', 16, 25, 'Willowmere Traveler Camp · Rest & Prepare (E)');
      mark('mj44AeonShrine', 19, 25, 'Outer Confluence Shrine · Summon Aurelia (Q/E)');
      mark('mj44Arena', 18, 22, 'Training Combat Arena · Challenge Road Trial (E)');
    }
    if (ch === 0 && state.aeons.unlocked[0] && !state.mj58.departure) {
      mark('mj58Departure', 27, 22, 'Coastal Passage Charter Desk · Velisport Crossing (E)');
    }

    // Beacon Spirit Shards when in 'light' stage
    if (state.canon.stage === 'light') {
      const spots: Array<[number, number]> = [[13, 27], [25, 24], [13, 16]];
      const L = state.canon.light[String(ch)] || { orbs: [false, false, false], spirit: false };
      for (let i = 0; i < 3; i++) {
        if (!L.orbs[i]) {
          corridor([18, 30], spots[i], 2, i + 4);
          mark('lightOrb', spots[i][0], spots[i][1], `Beacon Shard ${i + 1} · Recover (E)`, { orb: i });
        }
      }
      corridor([18, 30], [18, 18], 2, 9);
      mark('lightVessel', 18, 18, 'Beacon Vessel · Restore Regional Spirit (E)');
    }

    // Copperreach Charter Signalworks (Ch 5) & Capital Route Receiver (Ch 10)
    if (ch === 5 || ch === 10) {
      clearCircle(13, 18, 3);
      corridor([18, 30], [13, 18], 2, 170 + ch);
      mark(
        ch === 5 ? 'mj70Console' : 'mj70Receiver',
        13,
        18,
        ch === 5 ? 'Copperreach Charter Signalworks · 10-Stage Logic Desk (E)' : 'Capital Route Receiver · Certify Waybill (E)'
      );
    }

    // Honest Measure Inquiry (Ch 7 Overworld)
    if (ch === 7) {
      const pts73: Array<[string, number, number, number, string]> = [
        ['mj73Witness', 12, 27, 0, 'Caravan Guild Steward (E)'],
        ['mj73Witness', 22, 28, 1, 'Wounded Road Courier (E)'],
        ['mj73Witness', 12, 20, 2, 'Certified Coin Assayer (E)'],
        ['mj73Witness', 24, 21, 3, 'Charter Magistrate (E)'],
        ['mj73Jar', 8, 27, 0, 'Roadside Honor Jar · Water & Supplies (E)'],
        ['mj73Stall', 27, 29, 0, 'Gilded Scale Merchant · Fair-Price Dispute (E)'],
      ];
      for (const [t, x, z, idx, lbl] of pts73) {
        clearCircle(x, z, 2);
        corridor([18, 30], [x, z], 1, 73 + idx);
        mark(t, x, z, lbl, { mj73Index: idx });
      }
    }

    // Wayfarer Pilgrimage Ledger & Memory Tablet (mj77)
    clearCircle(30, 29, 2);
    corridor([25, 30], [30, 29], 1, 771 + ch);
    mark('mj77Ledger', 30, 29, `${REGIONS[ch]} · Pilgrimage Charter Desk (E)`);
    if (state.aeons.unlocked[0] && !state.mj77.tablets[String(ch)]) {
      const tx = ch % 2 === 0 ? 10 : 28;
      const tz = ch % 3 === 0 ? 12 : ch % 3 === 1 ? 16 : 10;
      clearCircle(tx, tz, 2);
      corridor([18, 30], [tx, tz], 1, 777 + ch);
      mark('mj77Tablet', tx, tz, `${REGIONS[ch]} · Wayfarer Memory Tablet (E)`);
    }

    // Survey Lookout (mj78)
    const surveySites: Array<[number, number]> = [[6, 14], [30, 17], [5, 16], [31, 16], [7, 10], [30, 12], [6, 21], [31, 18], [7, 15], [31, 11], [5, 12], [30, 16]];
    const [sx, sz] = surveySites[ch];
    clearCircle(sx, sz, 2);
    corridor([18, 30], [sx, sz], 1, 780 + ch);
    mark('mj78Survey', sx, sz, `Survey Lookout · ${MJ78_LANDSCAPES[ch].label} (E)`);

    // Deep Dive Basin & Underwater Salvage (mj67/mj75)
    if ([0, 2, 3, 6, 11].includes(ch)) {
      const cx = 9;
      const cz = ch === 6 ? 14 : 13;
      corridor([18, 30], [cx + 3, cz + 3], 1, 37 + ch);
      clearCircle(cx + 1, cz + 1, 2);
      for (let dz = 0; dz < 3; dz++) {
        for (let dx = 0; dx < 3; dx++) {
          walls[ix(cx + dx, cz + dz)] = 0;
          deep.push({ x: cx + dx, z: cz + dz });
        }
      }
      mark('mj67DiveCache', cx + 1, cz + 1, 'Submerged Reliquary · Collect (E)', { key: `${sid}:explore:deep` });
    }

    // Breakable Jars/Crates/Barrels & Rubble Ore Deposits
    const propSpots: Array<[number, number]> = [[17, 29], [16, 28], [22, 32], [23, 27], [13, 27]];
    propSpots.forEach(([px, pz], idx) => {
      const pKey = `${sid}:explore:prop:${idx}`;
      if (state.mj67.broken[pKey]) return;
      const pKind = (['jar', 'crate', 'barrel', 'jar', 'crate'] as const)[idx];
      const moved = state.mj67.moved[pKey];
      const fx = moved ? moved.x - 0.5 : px;
      const fz = moved ? moved.z - 0.5 : pz;
      mark('mj67Prop', fx, fz, `${pKind === 'jar' ? 'Clay Jar' : pKind === 'crate' ? 'Wooden Crate' : 'Supply Barrel'} · Open (E) or Smash (Space)`, { key: pKey, kind: pKind });
    });

    const oreProposals: Array<[number, number]> = [[10, 27], [13, 19], [25, 22]];
    oreProposals.forEach(([ox, oz], idx) => {
      const rKey = `${sid}:r75:rubble:${ox}:${oz}`;
      if (state.mj75.broken[rKey] || walls[ix(ox, oz)]) return;
      mark('mj75Rubble', ox, oz, `Fractured Ore Deposit ${idx + 1} · Smash (Space/F) for Ore`, { key: rKey });
    });

    // Grass & Shallows
    for (let z = 7; z <= 29; z += 4) {
      for (let x = 6; x <= 30; x += 4) {
        if (grass.length >= 12) break;
        if (walls[ix(x, z)] || Math.hypot(x - 18, z - 30) < 4) continue;
        const gKey = `${sid}:r75:grass:${x}:${z}`;
        if (!state.mj75.harvested[gKey]) grass.push({ x: x + 0.5, z: z + 0.5, key: gKey });
      }
    }
    if (['river', 'forest', 'harbor', 'islands', 'terraces', 'nexus'].includes(st.road)) {
      for (const [px, pz] of [[10, 23], [24, 15], [9, 19]]) {
        if (!walls[ix(px, pz)]) shallows.push({ x: px + 0.5, z: pz + 0.5, key: `${sid}:r75:pool:${px}:${pz}` });
      }
    }

    // Townsfolk NPCs (mj48)
    const npcNames = ['Mira', 'Celyn', 'Orro', 'Desta', 'Vera', 'Nero', 'Amala', 'Tarin', 'Selka', 'Korin', 'Ysra', 'Nemi'];
    const roles: Array<{ role: SceneNpc['role']; station: string; job: string; tint: string; ox: number; oz: number }> = [
      { role: 'trader', station: 'market', job: 'Caravan Merchant', tint: '#67bbad', ox: 1.5, oz: 0.6 },
      { role: 'atelier', station: 'mj40Workshop', job: 'Guild Artisan', tint: '#97b7df', ox: -1.4, oz: 0.5 },
      { role: 'forge', station: 'mj41Forge', job: 'Master Smith', tint: '#d79361', ox: 1.4, oz: 0.5 },
      { role: 'witness', station: 'mj39Survey', job: 'Road Witness', tint: '#c3a4cb', ox: -1.3, oz: -1.2 },
    ];
    roles.forEach((r, idx) => {
      const station = objects.find((o) => o.type === r.station);
      if (station) {
        const personName = npcNames[(ch * 3 + idx) % 12];
        npcs.push({
          id: `${sid}:npc:${r.role}`,
          x: clamp(station.x + r.ox, 2.5, N - 2.5),
          z: clamp(station.z + r.oz, 2.5, N - 2.5),
          role: r.role,
          job: r.job,
          name: `${personName} · ${r.job}`,
          tint: r.tint,
          facing: 0,
        });
      }
    });

    // Overworld Roaming Enemies
    if (!(ch === 0 && state.canon.stage === 'unstarted')) {
      for (let i = 0; i < 6 + (ch % 4); i++) {
        const ex = 4 + ((rng() * 29) | 0);
        const ez = 5 + ((rng() * 20) | 0);
        if (Math.hypot(ex - 18, ez - 30) < 6) continue;
        clearCircle(ex, ez, 1);
        spawnMob(ex, ez, i, false);
      }
    } else if (state.apprentice.trial) {
      const t = String(state.apprentice.trial) as 'normal' | 'mini' | 'level';
      const hp = t === 'normal' ? 74 : t === 'mini' ? 128 : 185;
      enemies.push({
        id: `trial:${t}`,
        x: 18.5,
        z: 20.5,
        boss: t === 'level',
        kind: t === 'normal' ? 'marauder' : t === 'mini' ? 'scout' : 'boss',
        name: t === 'normal' ? 'Willowmere Raider' : t === 'mini' ? 'Tollway Captain' : 'The Copperhorn Warden',
        hp,
        maxHp: hp,
        damage: t === 'normal' ? 9 : t === 'mini' ? 13 : 18,
        speed: t === 'mini' ? 1.7 : 1.35,
        range: t === 'level' ? 3.2 : 2.3,
        lastAttackAt: 0,
        warnUntil: 0,
        warnStartedAt: 0,
        warnMode: t === 'level' ? 'shockwave' : 'sweep',
        aimX: 18.5,
        aimZ: 20.5,
        weakUntil: 0,
        stunUntil: 0,
        hitFlash: 0,
        phase: 1,
        mj44Trial: t,
      });
    }

    // Overworld Shakeable Trees (mj75 / mj67 exploration)
    const treeCandidates: Array<[number, number]> = [[11, 24], [25, 21], [9, 10], [28, 9]];
    treeCandidates.forEach(([tx, tz], tIdx) => {
      if (walls[ix(tx, tz)] === 0) {
        const tKey = `${sid}:tree:${tIdx}`;
        trees.push({ id: `${sid}:tree:${tIdx}`, key: tKey, x: tx + 0.5, z: tz + 0.5, shaken: Boolean(state.story.treesShaken[tKey]) });
      }
    });

    // Trisera Wildlife Specimen Spawns (12 Capture Species across 12 Overworlds)
    if (!state.story.mj65.triseraCaptures[ch] && !state.mj65.captured[ch]) {
      const capX = ch % 2 === 0 ? 7 : 29;
      const capZ = 14 + (ch % 5);
      clearCircle(capX, capZ, 1);
      corridor([18, 30], [capX, capZ], 1, 650 + ch);
      enemies.push({
        id: `${sid}:trisera:${ch}`,
        x: capX + 0.5,
        z: capZ + 0.5,
        boss: false,
        kind: 'scarab',
        name: `Wild ${MJ65_CAPTURE_NAMES[ch]}`,
        hp: 40,
        maxHp: 40,
        damage: 3,
        speed: 1.9,
        range: 1.8,
        lastAttackAt: 0,
        warnUntil: 0,
        warnStartedAt: 0,
        warnMode: 'sweep',
        aimX: capX + 0.5,
        aimZ: capZ + 0.5,
        weakUntil: 0,
        stunUntil: 0,
        hitFlash: 0,
        phase: 1,
        mj65Role: 'capture',
        mj65Capture: ch,
      });
    }

    // Story Arc Objects in Key Overworlds (mj58..mj65)
    if (ch === 2) {
      // Velisport Ch 2: Warrants x2, Smuggler Guards, Archery Targets, Aurelia Ward
      mark('mj58Warrant', 10, 12, 'Harbor Customs Warrant I (E)', { index: 0 });
      mark('mj58Warrant', 27, 13, 'Maritime Bill Warrant II (E)', { index: 1 });
      mark('mj58Target', 14, 21, 'Pier Boom Target · Shoot with Bow (F)', { index: 0 });
      mark('mj58Target', 23, 21, 'Rigging Lantern Target · Shoot with Bow (F)', { index: 1 });
      mark('mj58Ward', 19, 12, 'Veiled Tide Ward · Summon Aurelia (Q) Nearby (E)');
      if (state.story.mj58.guards < 2) {
        spawnMob(15, 16, 201, false, 'sailor', { name: 'Smuggler Quartermaster', storyTag: 'mj58_guard' });
        spawnMob(22, 16, 202, false, 'sailor', { name: 'Dockside Enforcer', storyTag: 'mj58_guard' });
      }
    }
    if (ch === 5) {
      // Copperreach Ch 5: Foundry Drill, Crane Dynamo, Cliff Push, Contest & Banner Choice, Sieges + mj63 Water/Survey/Medicine/Compass
      mark('mj59Drill', 15, 22, 'Foundry Rhythmic Drill Console · A/D/W/F Cadence (E)');
      mark('mj59Crane', 23, 21, 'Heavy Crane Dynamo · Activate after Drill (E)');
      mark('mj59Boulder', 8, 17, 'Loose Quarry Boulders · Push off Ledge (E)', { index: 0 });
      mark('mj59Boulder', 28, 17, 'Slag Chute Weight · Push off Ledge (E)', { index: 1 });
      mark('mj59Contest', 18, 13, 'Iron Guild Endurance Contest Dais (E)');
      mark('mj59Banner', 16, 11, 'Choose Engineer Guild Banner (E)', { kind: 'engineer' });
      mark('mj59Banner', 20, 11, 'Choose Scout Outrider Banner (E)', { kind: 'scout' });
      if (!state.story.mj59.siege) {
        spawnMob(18, 8, 501, true, 'boss', { name: 'Iron Court Siege Commander', storyTag: 'mj59_siege' });
      }
      // mj63 Ember Caravan overland logistics stations
      mark('mj63Survey', 7, 25, 'Ember Caravan Route Survey Table (E)');
      mark('mj63Water', 10, 22, 'Desert Cistern Sample I (E)', { index: 0 });
      mark('mj63Water', 26, 22, 'Salt-Well Cistern Sample II (E)', { index: 1 });
      mark('mj63Water', 18, 16, 'Foundry Spring Sample III (E)', { index: 2 });
      mark('mj63Compass', 29, 25, 'Calibrate Brass Compass Station (E)');
      mark('mj63Medicine', 11, 27, 'Distill Caravan Fever Medicine (E)');
      mark('mj63Wayfinder', 25, 27, 'Install Ember Caravan Wayfinder Post (E)');
    }
    if (ch === 8) {
      // Glass Desert Ch 8: Ferry Winch, Storm Shelter, Prism Pylons, Skyglass Nullifier, Regent
      mark('mj60Winch', 9, 24, 'Glass-Barge Ferry Winch (E)');
      mark('mj60Storm', 18, 22, 'Squall Weather Station · Brace Storm (E)');
      mark('mj60Pylon', 11, 14, 'Sun-Prism Pylon I (E)', { index: 0 });
      mark('mj60Pylon', 18, 11, 'Sun-Prism Pylon II (E)', { index: 1 });
      mark('mj60Pylon', 25, 14, 'Sun-Prism Pylon III (E)', { index: 2 });
      if (!state.story.mj60.crawler) {
        spawnMob(24, 19, 801, false, 'scarab', { name: 'Dune Mirror Crawler', storyTag: 'mj60_crawler' });
      }
      if (!state.story.mj60.regent) {
        spawnMob(18, 7, 802, true, 'boss', { name: 'Glass Regent of the Null-Sun', storyTag: 'mj60_regent' });
      }
    }
    if (ch === 9) {
      // Ivory Peaks Ch 9: mj64 Summit Survey Beacons
      for (let pk = 0; pk < 3; pk++) {
        mark('mj64Peak', 10 + pk * 8, 12 + (pk % 2) * 5, `Ivory Peak Marker ${pk + 1} (E)`, { index: pk });
      }
    }
    if (ch === 10) {
      // Gilded Capital Ch 10: Night Vespera Haggle NPC + Sigils prelude
      npcs.push({
        id: `${sid}:npc:vespera`,
        x: 26.5,
        z: 24.5,
        role: 'vespera',
        job: 'Moonscale Broker',
        name: 'Vespera · Moonscale Guild Envoy',
        tint: '#a19eff',
        facing: 0,
      });
      mark('mj65VesperaDesk', 26, 25, 'Vespera Moonscale Ledger · Haggle & Pact (E)');
    }
    if (ch === 11) {
      // Wayheart Nexus Ch 11: mj61 Exit Runes x3, Bridge, Patrol, Barge Helm & Ballista, Final Sovereign
      mark('mj61Rune', 11, 21, 'Nexus Convergence Rune I (E)', { index: 0 });
      mark('mj61Rune', 18, 19, 'Nexus Convergence Rune II (E)', { index: 1 });
      mark('mj61Rune', 25, 21, 'Nexus Convergence Rune III (E)', { index: 2 });
      mark('mj61Bridge', 18, 15, 'Wayheart Astral Drawbridge Control (E)');
      mark('mj61BargeHelm', 12, 11, 'Sky-Barge Helm & Throttle (E)');
      mark('mj61Ballista', 24, 11, 'Counter-Rift Charter Ballista (E)');
      if (!state.story.mj61.patrol) {
        spawnMob(18, 13, 1101, false, 'specter', { name: 'Vanguard Rift Patrol', storyTag: 'mj61_patrol' });
      }
      if (!state.story.mj64.done) {
        mark('mj64Counterweight', 15, 7, 'Charter Crown Counterweight I · Shoot with Bow (F)', { index: 0 });
        mark('mj64Counterweight', 21, 7, 'Charter Crown Counterweight II · Shoot with Bow (F)', { index: 1 });
      }
    }
  } else {
    // Interior Map (Dungeon or Temple)
    const plan = INTERIOR_PLANS[ch].map(([x, z]) => [site ? N - 1 - x : x, z] as [number, number]);
    const key = ch * 2 + site + (kind === 'temple' ? 13 : 0);
    for (let i = 0; i < plan.length; i++) {
      const [x, z] = plan[i];
      const r = 2 + ((key * 3 + i * 7) % 3);
      carve(x - r, z - r, r * 2 + 1, r * 2 + 1);
    }
    for (let i = 1; i < plan.length; i++) {
      corridor(plan[i - 1], plan[i], (i + key) % 3 === 0 ? 2 : 1, key + i);
    }
    for (const [a, b] of [[0, 2], [1, 4], [3, 5]] as const) {
      if ((a + b + key) % 3 !== 0) corridor(plan[a], plan[b], 1, a + b + key);
    }
    carve(16, 27, 5, 9);
    mark('exit', 18, 33, `Return to ${REGIONS[ch]} Overworld (E)`);

    // Architectural Register (mj79) in every 48 interiors
    mark('mj79Record', 18, 27, `Architectural Register · ${MJ79_INTERIORS[ch].name} · ${MJ79_KINDS[kind][site]} (E)`);

    // Pushable Stone Puzzle Crate (mj66) near pressure plate in dungeons & temples
    const crateKey = `${sid}:crate:0`;
    const savedCrate = state.story.pushedCrates[crateKey];
    const platePt = kind === 'dungeon' ? plan[3] : [plan[4][0] - 2, plan[4][1]];
    const cx = savedCrate ? savedCrate.x : clamp(platePt[0] - 2, 3, N - 4);
    const cz = savedCrate ? savedCrate.z : clamp(platePt[1], 3, N - 4);
    mark('mj66Crate', cx, cz, 'Weighted Puzzle Block · Walk Against or Press E to Push onto Plate', { key: crateKey });

    if (kind === 'dungeon') {
      mark('key', plan[1][0], plan[1][1], 'Iron Key · Collect (E)');
      mark('lever', plan[2][0], plan[2][1], 'Gear Lever · Pull with Key (E)');
      mark('plate', plan[3][0], plan[3][1], 'Stone Pressure Plate · Push Block or Activate (E)');
      mark('seal', plan[4][0], plan[4][1], 'Guardian Glyph Seal · Break (E)');
      mark('recordAnchor', plan[5][0], plan[5][1], `Field Anchor · Restore ${RR_ELEMENTS[ch % 9]} Record (E)`);
      mark('chest', plan[6][0], plan[6][1], 'Guardian Reliquary · Claim Treasure (E)');

      // Mnemos hidden memory seals in 6 interior sites
      if (site === 1 && ch < 6 && !state.story.mj65.mnemosSeals[ch]) {
        mark('mj65MnemosSeal', plan[2][0] + 2, plan[2][1] - 1, `Mnemos Memory Seal ${ch + 1}/6 (E)`, { index: ch });
      }

      if (ch === 7 && site === 1) {
        // Underbazaar Passage: 7 Balance Weights, Registry, Counterfeit Ledger
        const wCoords: Array<[number, number]> = [[8, 27], [13, 23], [17, 19], [23, 20], [28, 13], [17, 10], [9, 10]];
        wCoords.forEach(([wx, wz], idx) => {
          corridor([18, 30], [wx, wz], 1, 73 + idx);
          mark('mj73Weight', wx, wz, `Calibrated Balance · ${MJ73_WEIGHT_NAMES[idx]} (E)`, { mj73Index: idx });
        });
        corridor([18, 30], [18, 8], 1, 81);
        mark('mj73Registry', 18, 8, 'Seven-Measure Comparison Table (E)');
        corridor([18, 30], [26, 8], 1, 82);
        mark('mj73Ledger', 26, 8, 'Counterfeit Shipment Ledger (E)');
      }

      if (ch === 9 && site === 0) {
        // Clockwork Aqueduct + Aurora 4-Tile Floor Pattern [1, 3, 0, 2]
        mark('mj64Aqueduct', 14, 18, 'Frozen Aqueduct Main Valve (E)');
        for (let t = 0; t < 4; t++) {
          mark('mj64AuroraTile', 15 + t * 2, 13, `Aurora Prism Plate ${t + 1} (E)`, { index: t });
        }
      }

      if (ch === 10 && site === 0) {
        // Night Guild Tunnels: 4 Guild Sigils + Security Gate
        for (let gIdx = 0; gIdx < 4; gIdx++) {
          mark('mj64Sigil', 12 + (gIdx % 2) * 12, 14 + Math.floor(gIdx / 2) * 6, `Night Guild Charter Sigil ${gIdx + 1}/4 (E)`, { index: gIdx });
        }
      }

      if (ch === 11 && site === 0) {
        // Wayheart Refuge D0: 3 Echo Refuge Trials
        mark('mj61Refuge', 18, 19, 'Wayheart Refuge Shelter Registry (E)');
      }
      if (ch === 11 && site === 1) {
        // Rift Treasury D1: Conduit Couplers x2 & Fracture Crystal
        mark('mj63Coupler', 13, 19, 'Rift Conduit Coupler I (E)', { index: 0 });
        mark('mj63Coupler', 23, 19, 'Rift Conduit Coupler II (E)', { index: 1 });
        mark('mj63Fracture', 18, 12, 'Central Fracture Stabilizer Crystal (E)');
      }

      // 8 Reflection Duels check
      const refIdx = MJ65_REFLECTION_SITES.findIndex((r) => r.ch === ch && r.kind === 'dungeon' && r.site === site);
      if (refIdx >= 0 && !state.story.mj65.reflectionsCleared[refIdx]) {
        const spec = MJ65_REFLECTION_SITES[refIdx];
        state.mj65.duelActive = spec.forbidAeon;
        spawnMob(18, 15, 950 + refIdx, true, 'specter', {
          name: `${spec.title} (Summon Aeon != #${spec.forbidAeon + 1})`,
          mj65Role: 'duel',
          mj65Index: refIdx,
        });
      }

      if (ch === 0 && site === 0 && ['training', 'ready'].includes(state.canon.stage)) {
        mark('trainingMarker', 18, 28, 'First Fairy Practice Stone · Inspect (E)');
        mark('trainingSwordTarget', 16, 27, 'Wooden Sword Dummy · Strike with Space');
        mark('trainingBowTarget', 20, 23, 'Archery Target · Fire Arrow with F');
        mark('trainingProvisions', 15, 29, 'Expedition Provisions · Collect (E)');
        mark('trainingHarness', 22, 29, 'Pack Harness · Fit (E)');
        mark('trainingWeapon', 18, 25, 'Practice Bow Rack · Take (E)');
        mark('mj44DungeonArena', 18, 19, 'Dungeon Training Boss Arena (E)');
        mark('falseGlyph', 18, 23, 'Cursed Waystone · Approach AFTER Training (E)');
      } else if (ch === 0 && site === 0 && ['dragging', 'chained', 'rescued'].includes(state.canon.stage)) {
        mark('chain', 18, 29, 'Floor Chain & Leg Shackle · Struggle (E) x2, press R or C (Mercy)');
      } else {
        spawnMob(plan[6][0], plan[6][1], 99, true);
        for (let i = 1; i < 4; i++) {
          spawnMob(plan[i][0] + (i % 2), plan[i][1], i, false);
        }
      }
    } else {
      // Temple
      if (ch === 0 && site === 0) {
        corridor([18, 30], [20, 27], 2, 16);
        mark('mj56GlyphOne', 17, 28, 'First Threshold Inscription (E)');
        mark('mj56GlyphTwo', 21, 27, 'Second Threshold Inscription (E)');
        mark('mj56StoneGate', 18, 25, 'Sealed Threshold Gate (E)');
        mark('mj55Confluence', plan[6][0] - 2, plan[6][1] + 1, 'Inner Confluence · Attune Aurelia (E)');
      }
      if (ch === 2 && site === 0) {
        mark('mj58Beacon', 18, 12, 'Flame Prism Harbor Beacon (E)');
      }
      if (ch === 5 && site === 0) {
        for (let pIdx = 0; pIdx < 5; pIdx++) {
          mark('mj59Pillar', 12 + pIdx * 3, 18 - (pIdx % 2) * 3, `Sanctum Ember Pillar ${pIdx + 1}/5 (E)`, { index: pIdx });
        }
      }
      if (ch === 11 && site === 0) {
        for (let sIdx = 0; sIdx < 3; sIdx++) {
          mark('mj61Switch', 14 + sIdx * 4, 20, `Wayheart Conductor Switch ${sIdx + 1}/3 (E)`, { index: sIdx });
        }
        mark('mj61Conductor', 18, 14, 'Main Conductor Rail Terminal (E)');
      }

      // 8 Reflection Duels check for Temples
      const refIdx = MJ65_REFLECTION_SITES.findIndex((r) => r.ch === ch && r.kind === 'temple' && r.site === site);
      if (refIdx >= 0 && !state.story.mj65.reflectionsCleared[refIdx]) {
        const spec = MJ65_REFLECTION_SITES[refIdx];
        state.mj65.duelActive = spec.forbidAeon;
        spawnMob(18, 14, 950 + refIdx, true, 'specter', {
          name: `${spec.title} (Summon Aeon != #${spec.forbidAeon + 1})`,
          mj65Role: 'duel',
          mj65Index: refIdx,
        });
      }

      // Bloom Crown Trio Trial for Trisera Aeon in Wayheart Temple 1 / Duskmarket Temple 1
      if (ch === 7 && site === 1 && !state.aeons.unlocked[7]) {
        mark('mj65TriseraCrown', 18, 21, 'Bloom Crown Three-Road Altar · Attune Trisera (E)');
      }
      if (ch === 7 && site === 0 && !state.aeons.unlocked[6]) {
        mark('mj65MnemosAltar', 15, 9, 'Mnemos Remembrance Dais · Claim Aeon after 6 Seals (E)');
      }

      mark('amber', plan[1][0], plan[1][1], 'Amber Power Sphere (E)');
      mark('azure', plan[2][0], plan[2][1], 'Azure Power Sphere (E)');
      mark('socketAmber', plan[3][0], plan[3][1], 'Amber Sphere Socket (E)');
      mark('socketAzure', plan[4][0], plan[4][1], 'Azure Sphere Socket (E)');
      mark('glyph', plan[3][0] + 2, plan[3][1], 'Runic Temple Glyph (E)');
      mark('plate', plan[4][0] - 2, plan[4][1], 'Pressure Plate (E)');
      mark('pedestal', plan[5][0], plan[5][1], 'Ceremonial Pedestal (E)');
      mark('relay', plan[6][0] + 2, plan[6][1] + 1, 'Crystal Energy Relay (E)');
      mark('relic', plan[6][0], plan[6][1], 'Sanctuary Relic · Claim (E)');
      mark('secret', plan[2][0] + 2, plan[2][1] + 2, 'Hidden Side Chamber Chest (E)');

      // Optional 3-Ring Archive Vault (mj77)
      mark('mj77Plaque', plan[3][0] - 2, plan[3][1], 'Archive Three-Ring Plaque (E)');
      const ringSpots: Array<[number, number]> = [[plan[1][0] + 2, plan[1][1]], [plan[2][0] - 2, plan[2][1]], [plan[5][0] + 2, plan[5][1]]];
      ringSpots.forEach(([rx, rz], rIdx) => {
        mark('mj77Ring', rx, rz, `${MJ77_MARKS[rIdx]} Archive Ring · Align (E)`, { ring: rIdx });
      });
      if (!state.mj77.vaults[`${ch}:temple:${site}`]?.claimed) {
        corridor(plan[6], [21, 7], 1, 777 + ch + site);
        mark('mj77Vault', 21, 7, 'Sealed Archive Treasury (E)');
      }

      // Honest Measure Inquiry 7 Witness Lamps (Ch 7 Temple 0)
      if (ch === 7 && site === 0) {
        const lamps: Array<[number, number]> = [[9, 26], [12, 23], [15, 20], [19, 17], [22, 14], [26, 11], [28, 8]];
        lamps.forEach(([lx, lz], idx) => {
          corridor([18, 30], [lx, lz], 1, 90 + idx);
          mark('mj73Lamp', lx, lz, `Witness Lamp · ${MJ73_LAMP_NAMES[idx]} (E)`, { mj73Index: idx });
        });
        corridor([18, 30], [18, 7], 1, 99);
        mark('mj73Tribunal', 18, 7, 'Hall of Silent Testimony · Honest-Measure Dais (E)');
      }

      // Story Aeon Confluence Fount (Sites matching MJ57_STORY_SITES)
      const storyAeonIdx = MJ57_STORY_SITES.findIndex((t) => t.chapter === ch && t.site === site);
      if (storyAeonIdx > 0) {
        mark('mj57Fount', plan[6][0] - 2, plan[6][1], `Inner Confluence · Attune ${AEON_BOOK[storyAeonIdx].name.split(' — ')[0]} (E)`, { aeonIndex: storyAeonIdx });
      }

      // Ch 11 Temple 1: 4 Charter Witnesses
      if (ch === 11 && site === 1) {
        const titles = ['River Charter', 'Harbor Charter', 'Forge Charter', 'Caravan Charter'];
        for (let i = 0; i < 4; i++) {
          mark('charterWitness', 13 + (i % 2) * 10, 7 + Math.floor(i / 2) * 4, `Attest ${titles[i]} (E)`, { witness: i });
        }
      }

      for (let i = 1; i <= 2; i++) {
        spawnMob(plan[i][0] + 1, plan[i][1] - 1, i, false, 'sentinel');
      }
      if (getSceneTuple(ch, kind, site)[5]) {
        spawnMob(plan[6][0], plan[6][1], 99, true);
      }
    }

    // Hairline breachable wall niche (mj75)
    if (!state.story.breachesOpened[`${sid}:r75:gate`]) {
      mark('mj75Breach', 11, 18, 'Hairline Wall Seam · Press B to Blast Charge', { key: `${sid}:r75:gate` });
    }
    mark('mj75Niche', 10, 18, 'Hidden Guild Reliquary · Collect (E)', { key: `${sid}:r75:niche`, gate: `${sid}:r75:gate` });
  }

  return {
    id: sid,
    chapter: ch,
    kind,
    site,
    width: N,
    height: N,
    walls,
    objects,
    enemies,
    npcs,
    trees,
    drops,
    deep,
    shallows,
    grass,
    spawn: { x: 18.5, z: 30.5 },
  };
}

// ----------------------------------------------------------------------------
// Equipment, Quotes, Trade & Supplies
// ----------------------------------------------------------------------------

export function getEquippedGear(state: MerchantsState, slot: keyof MerchantsState['wear']): GearItem | null {
  const id = state.wear[slot];
  return state.gear.find((g) => g.id === id) || null;
}

export function getGearBonus(state: MerchantsState): number {
  let b = 0;
  for (const slot of ['sword', 'bow', 'armor', 'tool', 'accessory', 'seal'] as const) {
    const g = getEquippedGear(state, slot);
    if (g) b += g.rank + Math.floor(g.power / 10);
  }
  return b;
}

export function getTradeQuote(state: MerchantsState, goodIdx: number): { buy: number; sell: number } {
  const base = COMMODITIES[clamp(goodIdx, 0, 11)].basePrice;
  const local = Math.max(1, Math.round(base * (1 + Math.abs(state.chapter - goodIdx) * 0.25)));
  const craftBonus = Math.min(0.10, getGearBonus(state) * 0.012);
  return {
    buy: Math.max(1, Math.round(local * 1.2 * (1 - craftBonus))),
    sell: Math.max(1, Math.round(local * (1 + craftBonus * 0.5))),
  };
}

export function totalCargoCount(state: MerchantsState): number {
  return state.cargo.reduce((acc, v) => acc + v, 0);
}

export function buyCommodity(state: MerchantsState, goodIdx: number): string {
  const q = getTradeQuote(state, goodIdx);
  if (totalCargoCount(state) >= state.capacity) return `Wagon full (${totalCargoCount(state)}/${state.capacity}). Sell cargo or equip a harness.`;
  if (state.gold < q.buy) return `Need ${q.buy} gold to purchase ${GOODS[goodIdx]}.`;
  state.gold -= q.buy;
  state.cargo[goodIdx] = (state.cargo[goodIdx] || 0) + 1;
  if (state.chapter === 0 && state.canon.stage === 'unstarted') {
    state.apprentice.bought = true;
    markFieldStep(state, 'bought', GOODS[goodIdx]);
  }
  state.lastMsg = `Bought 1 ${GOODS[goodIdx]} for ${q.buy} gold.`;
  return state.lastMsg;
}

export function sellCommodity(state: MerchantsState, goodIdx: number): string {
  if (!state.cargo[goodIdx]) return `No ${GOODS[goodIdx]} in wagon.`;
  const q = getTradeQuote(state, goodIdx);
  state.cargo[goodIdx]--;
  state.gold += q.sell;
  if (state.chapter === 0 && state.canon.stage === 'unstarted') {
    state.apprentice.sold = true;
    markFieldStep(state, 'sold', GOODS[goodIdx]);
  }
  state.lastMsg = `Sold 1 ${GOODS[goodIdx]} for ${q.sell} gold.`;
  return state.lastMsg;
}

export function buySupply(state: MerchantsState, item: 'potion' | 'arrow' | 'ore' | 'timber' | 'hide' | 'charge'): string {
  const costs: Record<string, { gold: number; label: string }> = {
    potion: { gold: 28, label: 'Field Potion' },
    arrow: { gold: 18, label: '8 Arrows' },
    ore: { gold: 9, label: 'Raw Ore' },
    timber: { gold: 6, label: 'Timber Plank' },
    hide: { gold: 6, label: 'Tanned Hide' },
    charge: { gold: 24, label: 'Blast Charge' },
  };
  const spec = costs[item];
  if (state.gold < spec.gold) return `Need ${spec.gold} gold for ${spec.label}.`;
  state.gold -= spec.gold;
  if (item === 'potion') state.potions++;
  else if (item === 'arrow') state.ammo += 8;
  else if (item === 'charge') state.mj67.charges++;
  else state.materials[item]++;
  state.lastMsg = `Purchased ${spec.label} (-${spec.gold} gold).`;
  return state.lastMsg;
}

export function usePotionOrKit(state: MerchantsState): string {
  if (state.potions < 1) return 'No potions left. Buy from Supplies or find provisions.';
  if (state.hp >= state.maxHp) return 'Health is already full.';
  state.potions--;
  state.hp = Math.min(state.maxHp, state.hp + 45);
  state.stamina = Math.min(100, state.stamina + 35);
  state.lastMsg = `Used healing draught (+45 HP · ${state.hp}/${state.maxHp}).`;
  return state.lastMsg;
}

export function equipGear(state: MerchantsState, gearId: string): string {
  const item = state.gear.find((g) => g.id === gearId);
  if (!item) return 'Item not found in inventory.';
  if (item.slot === 'kit') {
    state.hp = Math.min(state.maxHp, state.hp + Math.max(20, item.power));
    state.stamina = 100;
    state.gear = state.gear.filter((g) => g.id !== gearId);
    state.lastMsg = `Consumed ${item.name} (+${Math.max(20, item.power)} HP).`;
    return state.lastMsg;
  }
  state.wear[item.slot as keyof MerchantsState['wear']] = item.id;
  state.lastMsg = `Equipped ${item.name} (+${item.power + item.rank * 6} power).`;
  return state.lastMsg;
}

export function consignGear(state: MerchantsState, gearId: string): string {
  const idx = state.gear.findIndex((g) => g.id === gearId);
  if (idx < 0) return 'Equipment not found.';
  const g = state.gear[idx];
  if (Object.values(state.wear).includes(g.id)) return 'Unequip an item (equip another) before selling it.';
  const value = Math.max(12, Math.round((g.power + g.rank * 8) * 1.4));
  state.gear.splice(idx, 1);
  state.consigned.push(g);
  state.gold += value;
  state.lastMsg = `Sold ${g.name} for ${value} gold (available for market buyback).`;
  return state.lastMsg;
}

export function buybackGear(state: MerchantsState, gearId: string): string {
  const idx = state.consigned.findIndex((g) => g.id === gearId);
  if (idx < 0) return 'Item is no longer on consignment.';
  const g = state.consigned[idx];
  const price = Math.max(15, Math.round((g.power + g.rank * 8) * 1.6));
  if (state.gold < price) return `Need ${price} gold to buy back ${g.name}.`;
  state.gold -= price;
  state.consigned.splice(idx, 1);
  state.gear.push(g);
  state.lastMsg = `Bought back ${g.name} for ${price} gold.`;
  return state.lastMsg;
}

// ----------------------------------------------------------------------------
// Field Trials & Apprenticeship Tracking (mj44 / mj46)
// ----------------------------------------------------------------------------

export function getGuidePhase(state: MerchantsState): 'fairy' | 'personal' {
  return state.canon.stage === 'unstarted' || state.canon.stage === 'training' || state.canon.stage === 'ready'
    ? 'fairy'
    : 'personal';
}

export function getActiveSpiritInfo(state: MerchantsState): {
  phase: 'fairy' | 'personal';
  name: string;
  role: string;
  desc: string;
  color: string;
} {
  if (getGuidePhase(state) === 'fairy') {
    return {
      phase: 'fairy',
      name: 'First Fairy (Sylph)',
      role: 'Willowmere Trade Companion',
      desc: 'Guides your opening apprenticeship across Willowmere before the first Waystone trial.',
      color: '#9ddcf2',
    };
  }
  const idx = clamp(state.canon.character ?? state.character, 0, 7);
  const cast = RR_CAST[idx];
  const lore = MJ50_SPIRIT_LORE[idx];
  return {
    phase: 'personal',
    name: lore[0],
    role: `${cast.name} · ${lore[1]}`,
    desc: lore[2],
    color: cast.color,
  };
}

export function getFieldSteps(state: MerchantsState): Array<{ event: string; name: string; how: string; done: boolean }> {
  const sid = sceneId(state.chapter, state.kind, state.site);
  const p = state.progress[sid] || {};
  const mode = getGuidePhase(state) === 'fairy' && state.chapter === 0 ? 'firstFairy' : 'field';
  const rec = state.mj46Guided[`${sid}:${mode}`]?.done || {};

  if (mode === 'firstFairy' && state.kind === 'world') {
    const a = state.apprentice;
    const raw: Array<[string, string, string, boolean]> = [
      ['found', 'Recover starter materials', 'Press E at starter supply chest', !!a.found || !!rec.found],
      ['bought', 'Buy a trade commodity', 'Open Market stall (E) and buy 1 good', !!a.bought || !!rec.bought],
      ['sold', 'Sell a trade commodity', 'Sell 1 owned good at Market', !!a.sold || !!rec.sold],
      ['atelierMade', 'Create your first armor', 'Open Blue Atelier (E) and Make armor', !!a.atelierMade || !!rec.atelierMade],
      ['atelierUpgraded', 'Upgrade your first armor', 'Upgrade armor in Blue Atelier', !!a.atelierUpgraded || !!rec.atelierUpgraded],
      ['atelierTool', 'Craft an expedition quest tool', 'Make a Quest Tool in Blue Atelier', !!a.atelierTool || !!rec.atelierTool],
      ['forgeMade', 'Forge your first sword', 'Load ore, heat, tongs, hammer, quench & Make sword', !!a.forgeMade || !!rec.forgeMade],
      ['forgeUpgraded', 'Upgrade your forged sword', 'Run another forge cycle and Upgrade sword', !!a.forgeUpgraded || !!rec.forgeUpgraded],
      ['roadBrief', 'Ask Road Witness about the temple', 'Speak with the Road Witness near town square', !!a.roadBrief || !!rec.roadBrief],
      ['routeRepair', 'Repair road signal with timber', 'Bring 1 timber to Signal Winch (E)', !!state.mj56.routeRepaired || !!rec.routeRepair],
      ['routeOpen', 'Raise the road signal', 'Operate repaired Signal Winch (E)', !!state.mj56.routeOpen || !!rec.routeOpen],
      ['normal', 'Defeat an ordinary enemy', 'Start & win combat trial at Arena (E)', !!a.normal || !!rec.normal],
      ['mini', 'Defeat a mini-boss', 'Win the mini-boss trial at Arena (E)', !!a.mini || !!rec.mini],
      ['templeVisited', 'Inspect first temple entrance', 'Inspect Temple I gate in Willowmere', !!state.mj56.templeVisited || !!rec.templeVisited],
      ['rested', 'Rest at traveler camp', 'Rest at Willowmere camp (E)', !!a.rested || !!rec.rested],
      ['aeonFound', 'Attune Aurelia in Temple I', 'Complete Temple I and touch Inner Confluence', !!state.aeons.unlocked[0] || !!rec.aeonFound],
      ['aeonUsed', 'Summon Aurelia at Shrine', 'Press Q near Outer Confluence Shrine', !!a.aeonUsed || !!rec.aeonUsed],
      ['level', 'Defeat the Willowmere level boss', 'Win the final trial at Combat Arena (E)', !!a.level || !!rec.level],
    ];
    return raw.map(([event, name, how, done]) => ({ event, name, how, done }));
  }

  if (mode === 'firstFairy' && state.kind === 'dungeon' && state.site === 0) {
    const t = state.training;
    const raw: Array<[string, string, string, boolean]> = [
      ['inspect', 'Inspect the practice stone', 'Press E at the glowing practice stone', t.inspected || !!rec.inspect],
      ['provisions', 'Collect expedition provisions', 'Press E at supply chest', t.provisions || !!rec.provisions],
      ['harness', 'Collect pack harness', 'Press E at harness station', t.harness || !!rec.harness],
      ['practiceWeapon', 'Collect practice bow', 'Press E at weapon rack', t.practiceWeapon || !!rec.practiceWeapon],
      ['swordHit', 'Strike wooden sword dummy', 'Face red dummy and press Space', t.sword || !!rec.swordHit],
      ['bowHit', 'Hit archery target', 'Face blue target and press F', t.bow || !!rec.bowHit],
      ['dungeonBoss', 'Defeat training dungeon boss', 'Start arena (E) and defeat boss', t.dungeonBoss || !!rec.dungeonBoss],
      ['waystone', 'Confront the Cursed Waystone', 'Touch the Cursed Waystone (E)', !['training', 'ready'].includes(state.canon.stage)],
    ];
    return raw.map(([event, name, how, done]) => ({ event, name, how, done }));
  }

  if (state.kind === 'world') {
    const hasSword = state.guildProducts.some((g) => g.chapter === state.chapter && g.station === 'forge' && g.slot === 'sword');
    const hasArmor = state.guildProducts.some((g) => g.chapter === state.chapter && g.station === 'atelier' && g.slot === 'armor');
    const hasTool = state.guildProducts.some((g) => g.chapter === state.chapter && g.station === 'atelier' && g.slot === 'tool');
    return [
      { event: 'forgeSword', name: 'Forge regional sword', how: 'Complete Forge hearth & hammer cycle to craft sword', done: hasSword || !!rec.forgeSword },
      { event: 'atelierArmor', name: 'Create regional armor', how: 'Use Blue Atelier to craft armor', done: hasArmor || !!rec.atelierArmor },
      { event: 'atelierTool', name: 'Create regional quest tool', how: 'Use Blue Atelier to craft quest tool', done: hasTool || !!rec.atelierTool },
      { event: 'evidenceA', name: 'Examine sealed account', how: 'Press E beside trade account desk', done: !!p.evidenceA || !!rec.evidenceA },
      { event: 'evidenceB', name: 'Verify witness testimony', how: 'Press E beside witness stand', done: !!p.evidenceB || !!rec.evidenceB },
      { event: 'evidence', name: 'Reconcile dispute evidence', how: 'Press E at Reconciliation Desk', done: !!p.evidence || !!rec.evidence },
      { event: 'dispatch', name: 'Complete road commission', how: 'Press E at Road Dispatch Desk', done: !!p.roadDispatch || !!rec.dispatch },
      { event: 'regionalDelivery', name: 'Deliver regional cargo', how: `Buy ${GOODS[state.chapter]} & deliver to Broker (E)`, done: !!state.delivered[state.chapter] || !!rec.regionalDelivery },
    ];
  }

  if (state.kind === 'dungeon') {
    return [
      { event: 'key', name: 'Pick up dungeon key', how: 'Press E beside Iron Key', done: !!p.key || !!rec.key },
      { event: 'lever', name: 'Turn keyed lever', how: 'Press E at Gear Lever after key', done: !!p.lever || !!rec.lever },
      { event: 'plate', name: 'Activate floor pressure plate', how: 'Press E at Stone Plate', done: !!p.plate || !!rec.plate },
      { event: 'seal', name: 'Deactivate guardian seal', how: 'Press E at Glyph Seal', done: !!p.seal || !!rec.seal },
      { event: 'guardian', name: 'Defeat dungeon boss', how: 'Slay dungeon boss after disabling seal', done: !!p.boss || !!rec.guardian },
      { event: 'anchor', name: 'Restore field anchor', how: 'Press E at Anchor after boss falls', done: !!p.anchorRestored || !!rec.anchor },
      { event: 'chest', name: 'Claim guarded reliquary', how: 'Open reliquary chest (E)', done: !!p.complete || !!rec.chest },
    ];
  }

  return [
    { event: 'amberSocket', name: 'Place Amber Sphere in socket', how: 'Carry Amber Sphere to Amber Socket (E)', done: !!p.amber || !!rec.amberSocket },
    { event: 'azureSocket', name: 'Place Azure Sphere in socket', how: 'Carry Azure Sphere to Azure Socket (E)', done: !!p.azure || !!rec.azureSocket },
    { event: 'glyph', name: 'Activate temple glyph', how: 'Press E at Glyph after both sockets', done: !!p.glyph || !!rec.glyph },
    { event: 'plate', name: 'Activate pressure plate', how: 'Press E at Pressure Plate', done: !!p.plate || !!rec.plate },
    { event: 'pedestal', name: 'Align ceremonial pedestal', how: 'Press E at Pedestal', done: !!p.pedestal || !!rec.pedestal },
    { event: 'relay', name: 'Power inner crystal relay', how: 'Press E at Relay after Pedestal', done: !!p.relay || !!rec.relay },
    { event: 'relic', name: 'Claim sanctuary relic', how: 'Press E at Sanctuary Relic', done: !!p.complete || !!rec.relic },
  ];
}

export function markFieldStep(state: MerchantsState, event: string, detail = ''): void {
  const sid = sceneId(state.chapter, state.kind, state.site);
  const mode = getGuidePhase(state) === 'fairy' && state.chapter === 0 ? 'firstFairy' : 'field';
  const key = `${sid}:${mode}`;
  const rec = (state.mj46Guided[key] ||= { done: {}, trail: [], rewarded: false });
  if (!rec.done[event]) {
    rec.done[event] = true;
    rec.trail.push({ event, scene: sid, guide: getActiveSpiritInfo(state).name, detail, at: Date.now() });
    if (rec.trail.length > 32) rec.trail.shift();
  }
  const steps = getFieldSteps(state);
  if (steps.length > 0 && steps.every((s) => s.done) && !rec.rewarded) {
    rec.rewarded = true;
    state.gold += 25;
    state.materials.essence++;
  }
}

// ----------------------------------------------------------------------------
// Signalworks 10-Stage Engineering Circuit Engine (mj70)
// ----------------------------------------------------------------------------

export function evalSignalworksOutput(p: MerchantsState['mj70']): { v: number; carry?: number; label: string } {
  switch (p.phase) {
    case 0: return { v: 1 - p.a, label: 'NOT A' };
    case 1: return { v: p.a & p.b, label: 'A AND B' };
    case 2: return { v: p.a | p.b, label: 'A OR B' };
    case 3: return { v: p.a ^ p.b, label: 'A XOR B' };
    case 4: return { v: p.latch, label: 'Stored Q' };
    case 5: return { v: p.a ^ p.b, carry: p.a & p.b, label: 'Sum / Carry' };
    case 6:
    case 7:
      return { v: (p.a << 2) | (p.b << 1) | p.c, label: 'Decoded address' };
    default:
      return { v: 0, label: 'Guild device' };
  }
}

export function hasSignalworksBoardWin(board: number[]): boolean {
  const lines = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6],
  ];
  return lines.some((l) => l.every((i) => board[i] === 1));
}

export function stepSignalworksAction(
  state: MerchantsState,
  action: 'bit' | 'transmit' | 'tile' | 'cell' | 'reset' | 'check' | 'claim',
  value?: string | number
): { ok: boolean; msg: string } {
  const p = state.mj70;
  if (action === 'claim') {
    if (p.phase < 10) return { ok: false, msg: 'Complete all 10 Copperreach Signalworks stages first.' };
    if (p.certified) return { ok: false, msg: 'Charter Signal Seal already certified.' };
    if (state.chapter !== 10 || state.kind !== 'world') {
      return { ok: false, msg: 'Certify the transmitted waybill at the Gilded Capital Receiver (Region 11).' };
    }
    p.certified = true;
    state.gold += 120;
    state.materials.crystal += 3;
    state.mj39Reputation += 12;
    state.gear.push({
      id: `signalwork-${Date.now()}-${state.gear.length}`,
      name: 'Copperreach Signalwright Charter Seal',
      slot: 'seal',
      power: 18,
      rank: 0,
      crafted: true,
      region: 5,
      madeAt: 'Copperreach Charter Signalworks',
    });
    state.lastMsg = 'Capital Receiver authenticated waybill: +120 gold, +3 crystals, +12 rep & Charter Seal!';
    return { ok: true, msg: state.lastMsg };
  }

  if (p.phase >= 10) return { ok: true, msg: 'All 10 engineering stages complete.' };
  if (state.chapter !== 5 || state.kind !== 'world') {
    return { ok: false, msg: 'Operate Signalworks levers at Copperreach Overworld (Region 6).' };
  }

  if (action === 'bit') {
    const bit = String(value) as 'a' | 'b' | 'c';
    if (!['a', 'b', 'c'].includes(bit)) return { ok: false, msg: 'Invalid bit.' };
    p[bit] = 1 - p[bit];
    if (p.phase === 4) {
      if (p.b) {
        p.latch = 0;
        p.armed = false;
      } else if (p.a) {
        p.latch = 1;
        p.armed = true;
      }
    }
    return { ok: true, msg: `Toggled ${bit.toUpperCase()} -> ${p[bit]}.` };
  }

  if (action === 'transmit') {
    if (p.phase !== 7 || p.frames.length >= 2) return { ok: false, msg: 'Transmitter queue full or wrong phase.' };
    p.frames.push((p.a << 2) | (p.b << 1) | p.c);
    return { ok: true, msg: `Transmitted frame ${p.frames[p.frames.length - 1]}.` };
  }

  if (action === 'tile') {
    if (p.phase !== 8) return { ok: false, msg: 'Not in Dye Propagator stage.' };
    const idx = Number(value);
    if (!Number.isInteger(idx) || idx < 0 || idx >= 25) return { ok: false, msg: 'Invalid cell.' };
    const orig = p.tiles[idx];
    if (orig === 4) return { ok: true, msg: 'Already dyed.' };
    const queue = [idx];
    const seen = new Set<number>();
    while (queue.length) {
      const k = queue.shift()!;
      if (seen.has(k) || p.tiles[k] !== orig) continue;
      seen.add(k);
      p.tiles[k] = 4;
      const x = k % 5;
      const y = (k / 5) | 0;
      if (x > 0) queue.push(k - 1);
      if (x < 4) queue.push(k + 1);
      if (y > 0) queue.push(k - 5);
      if (y < 4) queue.push(k + 5);
    }
    return { ok: true, msg: `Flooded ${seen.size} connected cell(s).` };
  }

  if (action === 'cell') {
    if (p.phase !== 9) return { ok: false, msg: 'Not in Alternating Sigil stage.' };
    const idx = Number(value);
    if (!Number.isInteger(idx) || idx < 0 || idx >= 9 || p.board[idx]) return { ok: false, msg: 'Cell occupied.' };
    p.board[idx] = p.turn;
    p.turn = 3 - p.turn;
    return { ok: true, msg: `Placed sigil on cell ${idx + 1}.` };
  }

  if (action === 'reset') {
    if (p.phase === 7) p.frames = [];
    if (p.phase === 8) p.tiles = [...MJ70_ORIGINAL_TILES];
    if (p.phase === 9) {
      p.board = Array(9).fill(0);
      p.turn = 1;
    }
    return { ok: true, msg: 'Mechanism reset.' };
  }

  if (action === 'check') {
    const out = evalSignalworksOutput(p);
    let pass = false;
    switch (p.phase) {
      case 0: pass = p.a === 0 && out.v === 1; break;
      case 1: pass = p.a === 1 && p.b === 1 && out.v === 1; break;
      case 2: pass = Boolean(p.a || p.b) && out.v === 1; break;
      case 3: pass = (p.a ^ p.b) === 1 && out.v === 1; break;
      case 4: pass = p.a === 0 && p.b === 0 && p.latch === 1 && p.armed; break;
      case 5: pass = p.a === 1 && p.b === 1 && out.v === 0 && out.carry === 1; break;
      case 6: pass = p.a === 1 && p.b === 0 && p.c === 1 && out.v === 5; break;
      case 7: pass = p.frames.length === 2 && p.frames[0] === 5 && p.frames[1] === 2; break;
      case 8: pass = p.tiles.every((v, i) => (MJ70_ORIGINAL_TILES[i] === 0 ? v === 4 : v === MJ70_ORIGINAL_TILES[i])); break;
      case 9: pass = hasSignalworksBoardWin(p.board); break;
    }
    if (!pass) {
      return { ok: false, msg: 'Signalworks output does not yet match the charter diagram.' };
    }
    p.phase++;
    p.a = p.phase === 0 ? 1 : 0;
    p.b = 0;
    p.c = 0;
    p.latch = 0;
    p.armed = false;
    p.frames = [];
    if (p.phase === 8) p.tiles = [...MJ70_ORIGINAL_TILES];
    if (p.phase === 9) {
      p.board = Array(9).fill(0);
      p.turn = 1;
    }
    state.lastMsg = `Signalworks Stage ${p.phase}/10 calibrated!`;
    return { ok: true, msg: state.lastMsg };
  }

  return { ok: false, msg: 'Unknown action.' };
}

// ----------------------------------------------------------------------------
// Honest Measure Inquiry (mj73)
// ----------------------------------------------------------------------------

export function getInquiryPrice(p: MerchantsState['mj73']): number {
  if (!p.reformed) return 48;
  return p.trust < 0 ? 20 : p.trust >= 4 ? 14 : 16;
}

export function getInquiryGoal(p: MerchantsState['mj73']): string {
  if (!p.witness.every(Boolean)) return `Interview 4 Duskmarket witnesses (${p.witness.filter(Boolean).length}/4).`;
  if (!p.weights.every(Boolean)) return `Inspect 7 Underbazaar balance weights (${p.weights.filter(Boolean).length}/7).`;
  if (!p.fraud) return 'Identify the false weight at the Underbazaar comparison table.';
  if (!p.ledger) return 'Secure the counterfeit shipment ledger in Underbazaar Passage.';
  if (p.lamps < 7) return `Activate the 7 Hall of Silent Testimony lamps in ledger sequence (${p.lamps}/7).`;
  if (!p.restored) return 'Complete Duskmarket Temple I & certify the charter at the Tribunal dais.';
  if (!p.reformed) return 'Present authenticated proof at Gilded Scale Stall to reform prices.';
  return 'Inquiry resolved! Fair prices restored on Duskmarket road.';
}

export function stepInquiryAction(
  state: MerchantsState,
  action: 'track' | 'accuse' | 'jar' | 'buy' | 'reform',
  value = 0
): { ok: boolean; msg: string } {
  const p = state.mj73;
  if (action === 'track') {
    p.tracking = !p.tracking;
    return { ok: true, msg: p.tracking ? 'Tracking Honest Measure Inquiry.' : 'Inquiry tracking paused.' };
  }
  if (action === 'accuse') {
    if (!p.witness.every(Boolean) || !p.weights.every(Boolean)) {
      return { ok: false, msg: 'Interview all 4 witnesses and weigh all 7 standards first.' };
    }
    if (value !== 4) {
      return { ok: false, msg: 'Contradicted: that standard agrees with the six true weights. Re-check Bronze V (#5).' };
    }
    p.fraud = true;
    state.lastMsg = 'Bronze V proved shaved & hollow! Counterfeit ledger desk unsealed.';
    return { ok: true, msg: state.lastMsg };
  }
  if (action === 'jar') {
    if (p.jarUsed >= 3) return { ok: false, msg: 'Honor jar is empty.' };
    if (![0, 3, 6].includes(value)) return { ok: false, msg: 'Invalid offering.' };
    if (state.gold < value) return { ok: false, msg: `Need ${value} gold.` };
    state.gold -= value;
    p.jarUsed++;
    p.trust += value === 0 ? -5 : value === 3 ? 1 : 3;
    state.gear.push({ id: `mj73-kit-${Date.now()}-${state.gear.length}`, slot: 'kit', name: 'Roadside Waterskin & Dressing', power: 13, rank: 0, region: 7 });
    state.lastMsg = value ? `Offered ${value} gold to Roadside Honor Jar (+Waterskin, road trust ${p.trust}).` : `Took water without paying (road trust ${p.trust}).`;
    return { ok: true, msg: state.lastMsg };
  }
  if (action === 'buy') {
    if (p.stallSold >= 4) return { ok: false, msg: 'Gilded Scale stall sold out.' };
    const price = getInquiryPrice(p);
    if (state.gold < price) return { ok: false, msg: `Need ${price} gold.` };
    state.gold -= price;
    p.stallSold++;
    state.gear.push({ id: `mj73-parcel-${Date.now()}-${state.gear.length}`, slot: 'kit', name: 'Gilded Scale Recovery Parcel', power: 22, rank: 0, region: 7 });
    state.lastMsg = `Purchased Gilded Scale Recovery Parcel for ${price} gold.`;
    return { ok: true, msg: state.lastMsg };
  }
  if (action === 'reform') {
    if (!p.restored) return { ok: false, msg: 'Certify Honest Measure charter in Temple I first.' };
    if (p.reformed) return { ok: true, msg: 'Fair-price charter already active.' };
    p.reformed = true;
    state.mj39Reputation += 6;
    state.lastMsg = 'Tariff reformed! Recovery kits dropped from 48 to fair road-trust pricing (+6 rep).';
    return { ok: true, msg: state.lastMsg };
  }
  return { ok: false, msg: 'Unknown action.' };
}

// ----------------------------------------------------------------------------
// Blendwright Atelier & Forge Crafting (mj40 / bw43 / mj49 / mj53)
// ----------------------------------------------------------------------------

export function getAtelierWorkshop(state: MerchantsState) {
  const k = `${state.chapter}:atelier`;
  if (!state.mj40Workshops[k]) {
    state.mj40Workshops[k] = {
      profile: [0.34, 0.48, 0.50, 0.44, 0.44, 0.60, 0.58, 0.40, 0.32],
      material: 'bronze',
      pattern: 'solid',
      forgeStage: 'cold',
      heat: 0,
      hits: 0,
      history: [],
    };
  }
  return state.mj40Workshops[k];
}

export function getForgeWorkshop(state: MerchantsState) {
  const k = `${state.chapter}:forge`;
  if (!state.mj40Workshops[k]) {
    state.mj40Workshops[k] = {
      profile: [0.22, 0.24, 0.26, 0.22, 0.18, 0.14, 0.10, 0.05, 0.02],
      material: 'steel',
      pattern: 'solid',
      forgeStage: 'cold',
      heat: 0,
      hits: 0,
      history: [],
    };
  }
  return state.mj40Workshops[k];
}

export function getBwProject(state: MerchantsState, kind: WorkshopKind): BwProject {
  const k = `${state.chapter}:${kind}`;
  if (!state.bw43Projects[k]) {
    state.bw43Projects[k] = createBwStartProject(kind);
  }
  return state.bw43Projects[k];
}

export function getStudioTier(kind: WorkshopKind, ch: number): number {
  if (kind === 'atelier') return ch === 0 ? 0 : ch <= 2 ? 1 : ch <= 5 ? 2 : ch <= 8 ? 3 : 4;
  return ch <= 2 ? 0 : ch <= 5 ? 1 : ch <= 8 ? 2 : 3;
}

export function getRequiredModelingTasks(kind: WorkshopKind, ch: number): string[] {
  const tier = getStudioTier(kind, ch);
  if (tier === 0) return [];
  if (tier === 1) return ['custom'];
  if (tier === 2) return ['shape', 'material'];
  if (tier === 3) return ['shape', 'material', 'sculpt'];
  return ['topology', 'material', 'sculpt', 'key'];
}

export function getForgeTarget(ch: number): { heat: number; hits: number } {
  const heat = [1, 1, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5];
  const hits = [1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7];
  const idx = clamp(ch, 0, 11);
  return { heat: heat[idx], hits: hits[idx] };
}

function recordBwEdit(p: BwProject, o: BwMeshObject, technique: 'shape' | 'material' | 'topology' | 'sculpt' | 'key'): void {
  const w = (p.lessonEdits[String(o.id)] ||= {});
  w[technique] = (w[technique] || 0) + 1;
  if (['shape', 'material', 'topology', 'sculpt'].includes(technique)) {
    w.custom = (w.custom || 0) + 1;
  }
  if (technique === 'topology') w.shape = (w.shape || 0) + 1;
}

export function bwTransformVertex(o: BwMeshObject, v: number[], frame: number): [number, number, number] {
  let pos = o.pos;
  let rot = o.rot;
  let scale = o.scale;
  let rotX = o.rotX || 0;
  let rotZ = o.rotZ || 0;
  let sv = o.scaleVec || [1, 1, 1];
  const ks = o.keys || [];
  if (ks.length > 0) {
    if (frame <= ks[0].f) {
      ({ pos, rot, scale, rotX, rotZ, scaleVec: sv } = ks[0]);
    } else if (frame >= ks[ks.length - 1].f) {
      ({ pos, rot, scale, rotX, rotZ, scaleVec: sv } = ks[ks.length - 1]);
    } else {
      for (let i = 1; i < ks.length; i++) {
        const b = ks[i];
        const a = ks[i - 1];
        if (frame <= b.f) {
          const t = (frame - a.f) / Math.max(1e-4, b.f - a.f);
          pos = [0, 1, 2].map((j) => a.pos[j] + (b.pos[j] - a.pos[j]) * t);
          rot = a.rot + (b.rot - a.rot) * t;
          scale = a.scale + (b.scale - a.scale) * t;
          rotX = a.rotX + (b.rotX - a.rotX) * t;
          rotZ = a.rotZ + (b.rotZ - a.rotZ) * t;
          sv = [0, 1, 2].map((j) => a.scaleVec[j] + (b.scaleVec[j] - a.scaleVec[j]) * t);
          break;
        }
      }
    }
  }
  const x = v[0] * scale * sv[0];
  const y = v[1] * scale * sv[1];
  const z = v[2] * scale * sv[2];
  const cy = Math.cos(rotX);
  const sy = Math.sin(rotX);
  const y1 = y * cy - z * sy;
  const z1 = y * sy + z * cy;
  const c = Math.cos(rot);
  const ss = Math.sin(rot);
  const x2 = x * c + z1 * ss;
  const z2 = z1 * c - x * ss;
  const cz = Math.cos(rotZ);
  const sz = Math.sin(rotZ);
  return [x2 * cz - y1 * sz + pos[0], x2 * sz + y1 * cz + pos[1], z2 + pos[2]];
}

export function stepBwProjectAction(state: MerchantsState, kind: WorkshopKind, action: string, val = ''): { ok: boolean; msg: string } {
  const p = getBwProject(state, kind);
  const o = p.objects[p.selected] || null;

  const snap = () => {
    p.undo.push(JSON.stringify({ objects: p.objects, selected: p.selected, seq: p.seq }));
    if (p.undo.length > 20) p.undo.shift();
    p.redo = [];
  };

  if (action === 'select') {
    p.selected = clamp(Number(val) || 0, 0, Math.max(0, p.objects.length - 1));
    p.vertex = 0;
    p.face = 0;
    return { ok: true, msg: `Selected ${p.objects[p.selected]?.name || 'None'}.` };
  }
  if (action === 'mode') {
    p.mode = (val as BlendwrightMode) || 'object';
    return { ok: true, msg: `Workspace mode: ${p.mode}.` };
  }
  if (action === 'tool') {
    p.tool = (val as BlendwrightTool) || 'move';
    return { ok: true, msg: `Tool: ${p.tool}.` };
  }
  if (action === 'selectmode') {
    p.selectMode = (val as BlendwrightSelectMode) || 'vertex';
    p.mode = 'edit';
    return { ok: true, msg: `Selection mode: ${p.selectMode}.` };
  }
  if (action === 'axislock') {
    p.axis = (val as 'x' | 'y' | 'z') || 'x';
    return { ok: true, msg: `Locked axis: ${p.axis.toUpperCase()}.` };
  }
  if (action === 'brush') {
    p.brush = (val as BlendwrightBrush) || 'inflate';
    return { ok: true, msg: `Brush: ${p.brush}.` };
  }
  if (action === 'grid') {
    p.grid = !p.grid;
    return { ok: true, msg: p.grid ? 'Grid shown.' : 'Grid hidden.' };
  }
  if (action === 'shade') {
    p.shading = val === 'wire' ? 'wire' : 'solid';
    return { ok: true, msg: `Shading: ${p.shading}.` };
  }
  if (action === 'view') {
    if (val === 'perspective') p.orbit.ortho = !p.orbit.ortho;
    else if (val === 'front') { p.orbit.az = 0; p.orbit.el = 0; }
    else if (val === 'right') { p.orbit.az = Math.PI / 2; p.orbit.el = 0; }
    else if (val === 'top') { p.orbit.az = 0; p.orbit.el = 1.5; }
    else { p.orbit.az = 0.65; p.orbit.el = 0.42; p.orbit.dist = 7.3; p.orbit.at = [0, 0.12, 0]; }
    return { ok: true, msg: `Camera preset: ${val}.` };
  }
  if (action === 'primitive') {
    if (p.objects.length >= 24) return { ok: false, msg: '24 objects max.' };
    snap();
    const obj = createBwObject(`${val} ${++p.seq}`, val, kind === 'forge' ? 'steel' : 'bronze', 0, 0, 0);
    p.objects.push(obj);
    p.selected = p.objects.length - 1;
    return { ok: true, msg: `Added ${obj.name}.` };
  }
  if (action === 'undo' || action === 'redo') {
    const from = action === 'redo' ? p.redo : p.undo;
    const to = action === 'redo' ? p.undo : p.redo;
    if (!from.length) return { ok: false, msg: 'Nothing to undo/redo.' };
    to.push(JSON.stringify({ objects: p.objects, selected: p.selected, seq: p.seq }));
    const parsed = JSON.parse(from.pop()!);
    p.objects = parsed.objects;
    p.selected = parsed.selected;
    p.seq = parsed.seq;
    return { ok: true, msg: action === 'undo' ? 'Undid last edit.' : 'Redid edit.' };
  }
  if (!o) return { ok: false, msg: 'No mesh object selected.' };

  if (action === 'duplicate') {
    snap();
    const copy: BwMeshObject = JSON.parse(JSON.stringify(o));
    copy.id = ++p.seq;
    copy.name = `${o.name} Copy`;
    copy.pos[0] += 0.4;
    p.objects.push(copy);
    p.selected = p.objects.length - 1;
    return { ok: true, msg: `Duplicated ${o.name}.` };
  }
  if (action === 'delete') {
    if (p.objects.length <= 1) return { ok: false, msg: 'Keep at least 1 mesh in the workshop.' };
    snap();
    p.objects.splice(p.selected, 1);
    p.selected = Math.max(0, p.selected - 1);
    return { ok: true, msg: 'Deleted mesh.' };
  }
  if (action === 'mat') {
    if (!BW43_PALETTE[val]) return { ok: false, msg: 'Unknown material.' };
    snap();
    o.mat = val;
    recordBwEdit(p, o, 'material');
    return { ok: true, msg: `Assigned material ${val} to ${o.name}.` };
  }
  if (action === 'rotate') {
    snap();
    o.rot = (o.rot + (Number(val) || 15) * (Math.PI / 180)) % (Math.PI * 2);
    recordBwEdit(p, o, 'shape');
    return { ok: true, msg: `Rotated ${o.name}.` };
  }
  if (action === 'scale') {
    const fac = Number(val) || 1.1;
    snap();
    o.scale = clamp(o.scale * fac, 0.2, 3.5);
    recordBwEdit(p, o, 'shape');
    return { ok: true, msg: `Scaled ${o.name} -> ${o.scale.toFixed(2)}.` };
  }
  if (action === 'axis') {
    const [ax, d] = val.split(':');
    const k = 'xyz'.indexOf(ax);
    const num = Number(d) || 0;
    if (k < 0 || !num) return { ok: false, msg: 'Invalid axis offset.' };
    snap();
    o.pos[k] = clamp(o.pos[k] + num, -8, 8);
    recordBwEdit(p, o, 'shape');
    return { ok: true, msg: `Moved ${o.name} along ${ax.toUpperCase()}.` };
  }
  if (action === 'mesh') {
    const m = o.mesh;
    if (val === 'subdivide' && m.f.length < 900) {
      snap();
      const cache: Record<string, number> = {};
      const mid = (a: number, b: number) => {
        const k = a < b ? `${a}:${b}` : `${b}:${a}`;
        if (cache[k] !== undefined) return cache[k];
        const idx = m.v.length;
        m.v.push([0, 1, 2].map((i) => (m.v[a][i] + m.v[b][i]) * 0.5));
        cache[k] = idx;
        return idx;
      };
      const oldFaces = m.f.slice();
      m.f = [];
      for (const [a, b, c] of oldFaces) {
        const ab = mid(a, b);
        const bc = mid(b, c);
        const ca = mid(c, a);
        m.f.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]);
      }
      recordBwEdit(p, o, 'topology');
      return { ok: true, msg: `Subdivided ${o.name} (${m.f.length} faces).` };
    }
    if (val === 'extrude' && m.f.length < 1200) {
      snap();
      const fi = clamp(p.face, 0, m.f.length - 1);
      const f = m.f[fi];
      const base = m.v.length;
      for (const idx of f) m.v.push([m.v[idx][0], m.v[idx][1] + 0.18, m.v[idx][2] + 0.08]);
      m.f.splice(fi, 1, [base, base + 1, base + 2]);
      for (let k = 0; k < 3; k++) {
        const u = f[k];
        const v = f[(k + 1) % 3];
        m.f.push([u, v, base + ((k + 1) % 3)], [u, base + ((k + 1) % 3), base + k]);
      }
      recordBwEdit(p, o, 'topology');
      return { ok: true, msg: `Extruded face #${fi + 1}.` };
    }
    if (val === 'smooth') {
      snap();
      const adj = m.v.map(() => new Set<number>());
      for (const [a, b, c] of m.f) {
        adj[a].add(b); adj[a].add(c);
        adj[b].add(a); adj[b].add(c);
        adj[c].add(a); adj[c].add(b);
      }
      const orig = m.v.map((v) => [...v]);
      m.v = m.v.map((v, i) => {
        if (!adj[i].size) return v;
        const n = adj[i].size;
        return v.map((coord, cIdx) => {
          let sum = 0;
          adj[i].forEach((j) => { sum += orig[j][cIdx]; });
          return coord * 0.7 + 0.3 * (sum / n);
        });
      });
      recordBwEdit(p, o, 'topology');
      return { ok: true, msg: `Smoothed ${o.name}.` };
    }
    if (val === 'mirrorX' && m.v.length * 2 <= 1600) {
      snap();
      const n = m.v.length;
      for (let i = 0; i < n; i++) m.v.push([-m.v[i][0], m.v[i][1], m.v[i][2]]);
      const fOrig = m.f.slice();
      for (const [a, b, c] of fOrig) m.f.push([n + a, n + c, n + b]);
      recordBwEdit(p, o, 'topology');
      return { ok: true, msg: `Mirrored ${o.name} across X.` };
    }
    if (val === 'merge') {
      snap();
      const res = bw68Merge(o);
      recordBwEdit(p, o, 'topology');
      return { ok: res.ok, msg: res.msg };
    }
  }
  if (action === 'stroke') {
    snap();
    const sel = clamp(p.vertex, 0, o.mesh.v.length - 1);
    const v = o.mesh.v[sel];
    if (p.brush === 'inflate') v[1] += 0.16;
    else if (p.brush === 'pinch') v[0] *= 0.85;
    else if (p.brush === 'flatten') v[1] *= 0.85;
    else if (p.brush === 'draw') v[0] += 0.12;
    else v[2] += 0.14;
    recordBwEdit(p, o, 'sculpt');
    return { ok: true, msg: `Applied ${p.brush} sculpt stroke.` };
  }
  if (action === 'frame') {
    p.frame = clamp(Number(val) || 0, 0, 120);
    p.playing = false;
    return { ok: true, msg: `Timeline frame ${p.frame}.` };
  }
  if (action === 'play') {
    p.playing = !p.playing;
    return { ok: true, msg: p.playing ? 'Playback running.' : 'Playback paused.' };
  }
  if (action === 'key') {
    snap();
    o.keys = o.keys.filter((k) => k.f !== p.frame);
    o.keys.push({ f: p.frame, pos: [...o.pos], rot: o.rot, scale: o.scale, rotX: o.rotX, rotZ: o.rotZ, scaleVec: [...o.scaleVec] });
    o.keys.sort((a, b) => a.f - b.f);
    if (o.keys.length >= 2) recordBwEdit(p, o, 'key');
    return { ok: true, msg: `Keyframe stored at frame ${p.frame}.` };
  }
  if (action === 'reset') {
    const fresh = createBwStartProject(kind);
    p.objects = fresh.objects;
    p.selected = 0;
    p.frame = 0;
    return { ok: true, msg: 'Workshop project reset.' };
  }
  if (action === 'craftapply') {
    const ws = getAtelierWorkshop(state);
    const ys = o.mesh.v.map((v) => v[1]);
    const lo = Math.min(...ys);
    const hi = Math.max(...ys);
    const prof: number[] = [];
    for (let j = 0; j < 9; j++) {
      const y = lo + ((hi - lo) * j) / 8;
      const band = o.mesh.v.filter((v) => Math.abs(v[1] - y) < 0.2);
      const r = band.length ? band.reduce((s, v) => s + Math.hypot(v[0], v[2]), 0) / band.length : 0.36;
      prof.push(clamp(r * 0.7, 0.13, 0.92));
    }
    ws.profile = prof;
    ws.material = o.mat;
    state.lastMsg = `Synced ${o.name} contour to Atelier bench.`;
    return { ok: true, msg: state.lastMsg };
  }
  return { ok: false, msg: 'Operation unavailable.' };
}

export function stepForgeCycleAction(
  state: MerchantsState,
  action: 'buyore' | 'load' | 'bellows' | 'tongs' | 'hammer' | 'quench' | 'finish'
): { ok: boolean; msg: string } {
  const f = getForgeWorkshop(state);
  const tgt = getForgeTarget(state.chapter);

  if (action === 'buyore') {
    if (state.gold < 9) return { ok: false, msg: 'Need 9 gold to buy ore.' };
    state.gold -= 9;
    state.materials.ore++;
    state.lastMsg = `Purchased 1 Ore (${state.materials.ore} total).`;
    return { ok: true, msg: state.lastMsg };
  }
  if (action === 'load') {
    if (f.forgeStage !== 'cold') return { ok: false, msg: 'Forge already loaded.' };
    if (state.materials.ore < 1) return { ok: false, msg: 'Need 1 Ore to load the hearth.' };
    state.materials.ore--;
    f.forgeStage = 'loaded';
    f.heat = 0;
    f.hits = 0;
    state.lastMsg = 'Loaded Ore billet into the hearth. Pump Bellows to heat.';
    return { ok: true, msg: state.lastMsg };
  }
  if (action === 'bellows') {
    if (!['loaded', 'heating'].includes(f.forgeStage)) return { ok: false, msg: 'Load ore first.' };
    f.heat++;
    f.forgeStage = 'heating';
    state.lastMsg = `Hearth heat ${f.heat}/${tgt.heat}.`;
    return { ok: true, msg: state.lastMsg };
  }
  if (action === 'tongs') {
    if (f.heat < tgt.heat) return { ok: false, msg: `Heat billet further (${f.heat}/${tgt.heat}).` };
    if (!['loaded', 'heating'].includes(f.forgeStage)) return { ok: false, msg: 'Billet is not in the hearth.' };
    f.forgeStage = 'anvil';
    state.lastMsg = 'Moved glowing billet to anvil with tongs. Strike with Hammer!';
    return { ok: true, msg: state.lastMsg };
  }
  if (action === 'hammer') {
    if (!['anvil', 'hammered'].includes(f.forgeStage)) return { ok: false, msg: 'Move heated billet to anvil first.' };
    f.hits++;
    f.forgeStage = 'hammered';
    state.lastMsg = `Hammer strikes ${f.hits}/${tgt.hits}.`;
    return { ok: true, msg: state.lastMsg };
  }
  if (action === 'quench') {
    if (f.hits < tgt.hits) return { ok: false, msg: `Hammer billet further (${f.hits}/${tgt.hits}).` };
    if (!['anvil', 'hammered'].includes(f.forgeStage)) return { ok: false, msg: 'Billet must be hammered on the anvil.' };
    f.forgeStage = 'quenched';
    state.lastMsg = 'Quenched tempered billet! Ready to Make or Upgrade at Blendwright Forge.';
    return { ok: true, msg: state.lastMsg };
  }
  if (action === 'finish') {
    if (f.forgeStage !== 'quenched') return { ok: false, msg: 'Quench a heated/hammered billet first.' };
    f.forgeStage = 'cold';
    f.heat = 0;
    f.hits = 0;
    state.gold += 32;
    state.mj39Reputation += 2;
    state.lastMsg = 'Stamped optional Merchant Trade Seal (+32 gold, +2 rep). Forge cooled.';
    return { ok: true, msg: state.lastMsg };
  }
  return { ok: false, msg: 'Unknown forge step.' };
}

export function craftOrUpgradeGear(
  state: MerchantsState,
  kind: WorkshopKind,
  action: 'manufacture' | 'improve',
  slot: GearSlot
): { ok: boolean; msg: string } {
  const p = getBwProject(state, kind);
  const o = p.objects[p.selected] || p.objects[0];
  if (!o) return { ok: false, msg: 'Select a 3D mesh blueprint first.' };

  const requiredTasks = getRequiredModelingTasks(kind, state.chapter);
  const edits = p.lessonEdits[String(o.id)] || {};
  const missingTask = requiredTasks.find((t) => !edits[t]);
  if (missingTask) {
    return { ok: false, msg: `Required 3D edit missing: perform '${missingTask}' on ${o.name} first.` };
  }

  if (kind === 'forge') {
    const f = getForgeWorkshop(state);
    if (f.forgeStage !== 'quenched') {
      return { ok: false, msg: 'Forge billet must reach Quenched stage before crafting equipment.' };
    }
    f.forgeStage = 'cold';
    f.heat = 0;
    f.hits = 0;
  } else {
    if (state.materials.timber < 1 || state.materials.hide < 1) {
      return { ok: false, msg: 'Atelier crafting requires 1 Timber and 1 Hide.' };
    }
    state.materials.timber--;
    state.materials.hide--;
  }

  const slotLabel: Record<GearSlot, string> = {
    sword: 'Blade', bow: 'Bow', armor: 'Armor', tool: 'Quest Device', accessory: 'Talisman', kit: 'Supply Kit', seal: 'Charter Seal',
  };

  if (action === 'manufacture') {
    const n = ++state.guildSeq;
    const basePower = clamp(6 + Math.floor(o.mesh.f.length / 15) + state.chapter * 2, 7, 48);
    const name = `${REGIONS[state.chapter]} ${kind === 'forge' ? 'Forge' : 'Atelier'} ${slotLabel[slot]}`;
    const item: GearItem = {
      id: `guild:${n}`,
      slot,
      name,
      power: basePower,
      rank: 0,
      madeAt: kind,
      region: state.chapter,
      model: o.name,
      material: o.mat,
      faces: o.mesh.f.length,
      vertices: o.mesh.v.length,
      crafted: true,
    };
    state.gear.push(item);
    if (slot !== 'kit') state.wear[slot as keyof MerchantsState['wear']] = item.id;
    state.guildProducts.push({
      itemId: item.id,
      chapter: state.chapter,
      station: kind,
      slot,
      model: o.name,
      faces: o.mesh.f.length,
      vertices: o.mesh.v.length,
      material: o.mat,
      created: Date.now(),
    });
    if (state.chapter === 0 && state.canon.stage === 'unstarted') {
      if (kind === 'forge' && slot === 'sword') { state.apprentice.forgeMade = true; markFieldStep(state, 'forgeMade', name); }
      if (kind === 'atelier' && slot === 'armor') { state.apprentice.atelierMade = true; markFieldStep(state, 'atelierMade', name); }
      if (kind === 'atelier' && slot === 'tool') { state.apprentice.atelierTool = true; markFieldStep(state, 'atelierTool', name); }
    }
    markFieldStep(state, kind === 'forge' ? 'forgeCraft' : 'atelierCraft', name);
    state.lastMsg = `Crafted & equipped ${name} (Power ${basePower})!`;
    return { ok: true, msg: state.lastMsg };
  } else {
    const owned = [...state.guildProducts]
      .reverse()
      .map((gp) => state.gear.find((g) => g.id === gp.itemId && g.slot === slot && g.madeAt === kind))
      .find(Boolean) || state.gear.find((g) => g.slot === slot);
    if (!owned) return { ok: false, msg: `Make a ${slot} here before upgrading.` };
    if (owned.rank >= 8) return { ok: false, msg: `${owned.name} is already +8 max rank.` };
    owned.rank++;
    owned.power += 4;
    if (state.chapter === 0 && state.canon.stage === 'unstarted') {
      if (kind === 'forge' && slot === 'sword') { state.apprentice.forgeUpgraded = true; markFieldStep(state, 'forgeUpgraded', owned.name); }
      if (kind === 'atelier' && slot === 'armor') { state.apprentice.atelierUpgraded = true; markFieldStep(state, 'atelierUpgraded', owned.name); }
    }
    state.lastMsg = `Upgraded ${owned.name} to +${owned.rank} (Power ${owned.power})!`;
    return { ok: true, msg: state.lastMsg };
  }
}

export function craftOrUpgradeConsumableItem(
  state: MerchantsState,
  kind: WorkshopKind,
  itemKind: MjConsumableItemKind
): { ok: boolean; msg: string; newTier: number } {
  const p = getBwProject(state, kind);
  const o = p.objects[p.selected] || p.objects[0];
  if (!o) {
    return { ok: false, msg: 'Select a 3D mesh blueprint first.', newTier: state.consumableTiers?.[itemKind] || 0 };
  }
  const edits = p.lessonEdits[String(o.id)] || {};
  const hasAnyEdit = Object.values(edits).some((count) => Number(count) > 0);
  const requiredTasks = getRequiredModelingTasks(kind, state.chapter);
  const missingTask = requiredTasks.find((t) => !edits[t]);
  if (!hasAnyEdit || missingTask) {
    const needed = missingTask || 'shape';
    return {
      ok: false,
      msg: `Modify ${o.name} in 3D (${needed} / Blender XR edit) before fabricating supplies.`,
      newTier: state.consumableTiers?.[itemKind] || 0,
    };
  }
  const spec = MJ_CONSUMABLE_ITEMS[itemKind];
  const tiers = (state.consumableTiers ||= { potion: 0, ammo: 0, charge: 0, harness: 0, cargo_seal: 0 });
  const curTier = tiers[itemKind] || 0;
  const cost = spec.gold + curTier * 10;
  if (state.gold < cost) {
    return { ok: false, msg: `Need ${cost}g to craft/upgrade ${spec.label}.`, newTier: curTier };
  }
  state.gold -= cost;
  const nextTier = curTier + 1;
  tiers[itemKind] = nextTier;
  if (itemKind === 'potion') {
    state.potions += 2;
  } else if (itemKind === 'ammo') {
    state.ammo += 10 + curTier * 2;
  } else if (itemKind === 'charge') {
    state.mj67.charges += 2;
  } else if (itemKind === 'harness') {
    state.maxHp += 15;
    state.hp = Math.min(state.maxHp, state.hp + 15);
    state.capacity += 4;
  } else if (itemKind === 'cargo_seal') {
    state.mj39Reputation += 3;
    state.gold += 15;
  }
  markFieldStep(state, kind === 'forge' ? 'forgeCraft' : 'atelierCraft', spec.label);
  state.lastMsg = `Fabricated & upgraded ${spec.label} (Tier ${nextTier}) in ${kind === 'forge' ? 'Blendwright Forge' : 'Blendwright Atelier'}!`;
  return { ok: true, msg: state.lastMsg, newTier: nextTier };
}

// ----------------------------------------------------------------------------
// Gameplay Actions: Combat, Interaction & Veil / Aeons
// ----------------------------------------------------------------------------

export function summonActiveAeon(state: MerchantsState, scene: GeneratedSceneMap, px: number, pz: number, idx?: number): string {
  const chosen = idx !== undefined ? idx : state.aeons.selected;
  if (!state.aeons.unlocked[chosen]) {
    const first = state.aeons.unlocked.findIndex(Boolean);
    if (first < 0) return 'No Aeon attuned yet. Complete Temple I in Willowmere to attune Aurelia.';
    state.aeons.selected = first;
  } else {
    state.aeons.selected = chosen;
  }
  const activeIdx = state.aeons.selected;
  const aeon = AEON_BOOK[activeIdx];
  if (state.aeons.charge < aeon.cost) {
    return `Need ${aeon.cost} resonance (${Math.round(state.aeons.charge)}%) to summon ${aeon.name.split(' — ')[0]}.`;
  }
  state.aeons.charge -= aeon.cost;
  state.aeons.active = activeIdx;
  if (activeIdx === 1 || activeIdx === 6) {
    state.hp = Math.min(state.maxHp, state.hp + 32);
  }
  if (activeIdx === 4) state.stamina = 100;

  // Exposed hostile strike / stagger
  for (const e of scene.enemies) {
    if (e.hp > 0 && Math.hypot(e.x - px, e.z - pz) < 9) {
      e.weakUntil = Date.now() + 2600;
      if ([2, 3, 7].includes(activeIdx) && !(e.boss && !(state.kind === 'temple' ? state.progress[scene.id]?.relay : state.progress[scene.id]?.seal))) {
        e.hp = Math.max(0, e.hp - 48);
        e.hitFlash = 1;
      }
    }
  }
  if (state.chapter === 0 && state.kind === 'world' && activeIdx === 0) {
    state.apprentice.aeonUsed = true;
    markFieldStep(state, 'aeonUsed', 'Aurelia');
  }
  if (state.mj65.duelActive >= 0 && activeIdx !== state.mj65.duelActive) {
    state.mj65.duelOpen = true;
  }
  // Velisport Ch 2 Ward reveals Aurelia path
  if (state.chapter === 2 && activeIdx === 0 && !state.story.mj58.wardRevealed) {
    const ward = scene.objects.find((o) => o.type === 'mj58Ward' && Math.hypot(o.x - px, o.z - pz) < 6.5);
    if (ward) {
      state.story.mj58.wardRevealed = true;
      state.lastMsg = `${aeon.name} dispelled the Veiled Tide Ward! Enter Temple I to light the Flame Prism.`;
      return state.lastMsg;
    }
  }
  state.lastMsg = `Summoned ${aeon.name}!`;
  return state.lastMsg;
}

export function toggleVeilForm(state: MerchantsState): string {
  if (state.canon.stage === 'unstarted' || state.canon.stage === 'training' || state.canon.stage === 'ready') {
    return 'Human form is active during early Willowmere training.';
  }
  if (['dragging', 'chained'].includes(state.canon.stage)) {
    return 'Escape the Waystone chains first (R).';
  }
  state.canon.form = state.canon.form === 'human' ? 'veil' : 'human';
  state.lastMsg = state.canon.form === 'veil' ? 'Shifted to Veil-Spirit Form (swift scout traversal & heightened aura).' : 'Returned to Human Merchant Form.';
  return state.lastMsg;
}

export function performPlayerAttack(
  state: MerchantsState,
  scene: GeneratedSceneMap,
  px: number,
  pz: number,
  yaw: number,
  bow = false
): { hit: boolean; msg: string; defeated?: string } {
  if (['unconscious', 'dragging', 'chained'].includes(state.canon.stage)) {
    return { hit: false, msg: 'The chain prevents ordinary weapon attacks.' };
  }
  const stamCost = bow ? 12 : 17;
  if (state.stamina < stamCost) return { hit: false, msg: 'Low stamina! Pause briefly to recover.' };
  if (bow && state.ammo < 1) return { hit: false, msg: 'Out of arrows! Buy from Supplies.' };
  state.stamina -= stamCost;
  if (bow) state.ammo--;

  const range = bow ? 9.5 : 3.1;
  const fx = Math.sin(yaw);
  const fz = -Math.cos(yaw);

  // Bow Targets in Velisport (mj58) & Last Charter Counterweights (mj64)
  if (bow) {
    const storyBowTgt = scene.objects.find(
      (o) => (o.type === 'mj58Target' || o.type === 'mj64Counterweight') && Math.hypot(o.x - px, o.z - pz) <= range + 2
    );
    if (storyBowTgt) {
      if (storyBowTgt.type === 'mj58Target') {
        state.story.mj58.targets = Math.min(2, state.story.mj58.targets + 1);
        scene.objects.splice(scene.objects.indexOf(storyBowTgt), 1);
        state.lastMsg = `Shot Harbor Signal Target (${state.story.mj58.targets}/2)!`;
        return { hit: true, msg: state.lastMsg };
      }
      if (storyBowTgt.type === 'mj64Counterweight') {
        state.story.mj64.counterweights = Math.min(2, state.story.mj64.counterweights + 1);
        scene.objects.splice(scene.objects.indexOf(storyBowTgt), 1);
        if (state.story.mj64.counterweights >= 2) state.story.mj64.done = true;
        state.lastMsg = `Dropped Sovereign Counterweight (${state.story.mj64.counterweights}/2)!`;
        return { hit: true, msg: state.lastMsg };
      }
    }
  }

  // Check enemies
  const hitEnemy = scene.enemies
    .filter((e) => e.hp > 0 && Math.hypot(e.x - px, e.z - pz) <= range)
    .sort((a, b) => Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz))[0];

  if (hitEnemy) {
    const sp = (state.progress[scene.id] ||= {});
    if (hitEnemy.boss && !hitEnemy.mj44Trial && !hitEnemy.storyTag && hitEnemy.mj65Role !== 'duel' && !(state.kind === 'temple' ? sp.relay : sp.seal)) {
      return { hit: false, msg: 'Guardian shield active: complete the room seal/relay mechanism first.' };
    }
    if (hitEnemy.mj65Role === 'duel' && !state.mj65.duelOpen) {
      return { hit: false, msg: 'Reflection shielded! Summon a DIFFERENT Aeon (Q) first.' };
    }
    const w = getEquippedGear(state, bow ? 'bow' : 'sword');
    const dmg = 26 + (w?.power || 6) + (w?.rank || 0) * 6;
    hitEnemy.hp = Math.max(0, hitEnemy.hp - dmg);
    hitEnemy.hitFlash = 1;
    state.aeons.charge = Math.min(100, state.aeons.charge + 10);

    if (hitEnemy.hp === 0) {
      state.killed[hitEnemy.id] = true;
      state.gold += hitEnemy.boss ? 45 + state.chapter * 6 : 12 + state.chapter * 2;
      state.materials.essence += hitEnemy.boss ? 2 : 0;
      state.materials.ore += hitEnemy.boss ? 2 : 1;
      scene.drops.push({
        id: `drop:${hitEnemy.id}`,
        x: hitEnemy.x + 0.4,
        z: hitEnemy.z,
        kind: 'gold',
        amount: 10 + state.chapter * 2,
        label: `Recovered Pouch (+${10 + state.chapter * 2}g)`,
      });
      if (hitEnemy.mj44Trial) {
        if (hitEnemy.mj44Trial === 'dungeon') {
          state.training.dungeonBoss = true;
          markFieldStep(state, 'dungeonBoss', hitEnemy.name);
        } else {
          state.apprentice[hitEnemy.mj44Trial] = true;
          state.apprentice.trial = null;
          markFieldStep(state, hitEnemy.mj44Trial, hitEnemy.name);
        }
      } else if (hitEnemy.storyTag === 'mj58_guard') {
        state.story.mj58.guards++;
      } else if (hitEnemy.storyTag === 'mj59_siege') {
        state.story.mj59.siege = true;
        state.story.mj59.done = true;
      } else if (hitEnemy.storyTag === 'mj60_crawler') {
        state.story.mj60.crawler = true;
      } else if (hitEnemy.storyTag === 'mj60_regent') {
        state.story.mj60.regent = true;
        state.story.mj60.done = true;
      } else if (hitEnemy.storyTag === 'mj61_patrol') {
        state.story.mj61.patrol = true;
      } else if (hitEnemy.mj65Role === 'duel' && hitEnemy.mj65Index !== undefined) {
        state.story.mj65.reflectionsCleared[hitEnemy.mj65Index] = true;
        state.mj65.duelWins++;
        state.mj65.duelOpen = false;
        state.mj65.duelActive = -1;
        state.gold += 80;
      } else if (hitEnemy.boss) {
        sp.boss = true;
        markFieldStep(state, 'guardian', hitEnemy.name);
      }
      state.lastMsg = `Defeated ${hitEnemy.name}! Collected loot.`;
      return { hit: true, msg: state.lastMsg, defeated: hitEnemy.id };
    }
    state.lastMsg = `${bow ? 'Shot' : 'Struck'} ${hitEnemy.name} for ${dmg} dmg (${hitEnemy.hp}/${hitEnemy.maxHp} HP).`;
    return { hit: true, msg: state.lastMsg };
  }

  // Training targets
  if (state.chapter === 0 && state.kind === 'dungeon' && state.site === 0) {
    const tgtType = bow ? 'trainingBowTarget' : 'trainingSwordTarget';
    const tgt = scene.objects.find((o) => o.type === tgtType && Math.hypot(o.x - px, o.z - pz) < range);
    if (tgt) {
      if (bow) {
        state.training.bow = true;
        markFieldStep(state, 'bowHit', 'Archery Target');
      } else {
        state.training.sword = true;
        markFieldStep(state, 'swordHit', 'Wooden Dummy');
      }
      state.lastMsg = bow ? 'Direct arrow hit on Blue Target! Verified.' : 'Solid sword strike on Red Wooden Dummy! Verified.';
      return { hit: true, msg: state.lastMsg };
    }
  }

  // Destructible props (jars/crates/barrels) or Ore rubble or Grass or Trees
  const propIdx = scene.objects.findIndex((o) => o.type === 'mj67Prop' && Math.hypot(o.x - px, o.z - pz) < 3.0);
  if (propIdx >= 0) {
    const prop = scene.objects.splice(propIdx, 1)[0];
    if (prop.key) state.mj67.broken[prop.key] = true;
    const mat: MaterialKey = prop.kind === 'jar' ? 'crystal' : prop.kind === 'crate' ? 'timber' : 'ore';
    state.materials[mat]++;
    state.gold += 6 + state.chapter * 2;
    state.lastMsg = `Smashed ${prop.kind}! Found +1 ${mat} and +${6 + state.chapter * 2} gold.`;
    return { hit: true, msg: state.lastMsg };
  }

  const rubIdx = scene.objects.findIndex((o) => o.type === 'mj75Rubble' && Math.hypot(o.x - px, o.z - pz) < range);
  if (rubIdx >= 0) {
    const rub = scene.objects.splice(rubIdx, 1)[0];
    if (rub.key) state.mj75.broken[rub.key] = true;
    state.materials.ore += 2;
    state.gold += 8 + state.chapter;
    state.lastMsg = `Shattered Ore Seam! Recovered +2 Ore and +${8 + state.chapter} gold.`;
    return { hit: true, msg: state.lastMsg };
  }

  const grassIdx = scene.grass.findIndex((g) => Math.hypot(g.x - px, g.z - pz) < 2.8);
  if (grassIdx >= 0) {
    const g = scene.grass.splice(grassIdx, 1)[0];
    state.mj75.harvested[g.key] = true;
    const mat: MaterialKey = (['timber', 'hide', 'essence', 'crystal'] as const)[(Math.round(g.x) + state.chapter) % 4];
    state.materials[mat]++;
    state.gold += 4 + state.chapter;
    state.lastMsg = `Cut wild grass: recovered +1 ${mat} and +${4 + state.chapter} gold.`;
    return { hit: true, msg: state.lastMsg };
  }

  const tree = scene.trees.find((tr) => !tr.shaken && Math.hypot(tr.x - px, tr.z - pz) < 3.2);
  if (tree) {
    tree.shaken = true;
    state.story.treesShaken[tree.key] = true;
    state.materials.timber += 2;
    scene.drops.push({ id: `drop:${tree.key}`, x: tree.x + 0.5, z: tree.z + 0.3, kind: 'material', mat: 'timber', amount: 1, label: 'Fallen Willow Timber' });
    state.lastMsg = 'Struck tree trunk — loosened Timber and dropped a bundle!';
    return { hit: true, msg: state.lastMsg };
  }

  const lookAheadX = px + fx * 1.5;
  const lookAheadZ = pz + fz * 1.5;
  void lookAheadX;
  void lookAheadZ;
  state.lastMsg = bow ? 'Arrow loosed.' : 'Swung sword.';
  return { hit: false, msg: state.lastMsg };
}

export interface InteractionOutcome {
  kind: 'message' | 'open_panel' | 'scene_change' | 'npc_dialogue';
  panel?:
    | 'trade'
    | 'atelier'
    | 'forge'
    | 'waygate'
    | 'signalworks'
    | 'inquiry'
    | 'vespera'
    | 'cross_realm:minecraft_hub'
    | 'cross_realm:relic_roads'
    | 'cross_realm:relic_roads_v56';
  msg: string;
  npc?: SceneNpc;
}

export function interactWithObject(
  state: MerchantsState,
  scene: GeneratedSceneMap,
  obj: SceneObject
): InteractionOutcome {
  const sp = (state.progress[scene.id] ||= {});
  const t = obj.type;

  if (t === 'market') return { kind: 'open_panel', panel: 'trade', msg: 'Opened Regional Market.' };
  if (t === 'mj40Workshop') return { kind: 'open_panel', panel: 'atelier', msg: 'Opened Blue Blendwright Atelier.' };
  if (t === 'mj41Forge') return { kind: 'open_panel', panel: 'forge', msg: 'Opened Orange Blendwright Forge.' };
  if (t === 'mj54Waygate') return { kind: 'open_panel', panel: 'waygate', msg: 'Opened Wayfarer Arch Destination Gate.' };
  if (t === 'crossWaygateHub') return { kind: 'open_panel', panel: 'cross_realm:minecraft_hub', msg: 'Traveling to MC Overworld Spawn Hub...' };
  if (t === 'crossWaygateRelics') return { kind: 'open_panel', panel: 'cross_realm:relic_roads', msg: 'Crossing Waygate to Classic Relic Roads...' };
  if (t === 'crossWaygateV56') return { kind: 'open_panel', panel: 'cross_realm:relic_roads_v56', msg: 'Crossing Waygate to Relic Roads v56...' };
  if (t === 'mj70Console' || t === 'mj70Receiver') {
    if (t === 'mj70Receiver' && state.mj70.phase >= 10 && !state.mj70.certified) {
      const res = stepSignalworksAction(state, 'claim');
      return { kind: 'message', msg: res.msg };
    }
    return { kind: 'open_panel', panel: 'signalworks', msg: 'Opened Charter Signalworks Console.' };
  }
  if (t === 'mj73Jar' || t === 'mj73Stall' || t === 'mj73Registry') {
    return { kind: 'open_panel', panel: 'inquiry', msg: 'Opened Duskmarket Honest Measure Inquiry.' };
  }

  if (t === 'broker') {
    if (state.delivered[state.chapter]) return { kind: 'message', msg: `${REGIONS[state.chapter]} delivery already completed.` };
    if (!state.cargo[state.chapter]) return { kind: 'message', msg: `Buy ${GOODS[state.chapter]} at the Market stall first.` };
    state.cargo[state.chapter]--;
    state.gold += 70;
    state.delivered[state.chapter] = true;
    markFieldStep(state, 'regionalDelivery', GOODS[state.chapter]);
    state.lastMsg = `Delivered ${GOODS[state.chapter]}! Earned 70 gold.`;
    return { kind: 'message', msg: state.lastMsg };
  }

  if (t === 'doorD' || t === 'doorT') {
    const nextKind: SceneKind = t === 'doorD' ? 'dungeon' : 'temple';
    const nextSite = obj.site ?? 0;
    if (nextKind === 'temple' && nextSite === 0 && state.chapter === 0 && !state.mj56.templeVisited && state.canon.stage === 'unstarted') {
      state.mj56.templeVisited = true;
      state.apprentice.templeVisited = true;
      markFieldStep(state, 'templeVisited', 'Temple I');
      state.lastMsg = 'Inspected Cloister of Seven Glyphs! Rest at the Willowmere traveler camp before entering.';
      return { kind: 'message', msg: state.lastMsg };
    }
    state.kind = nextKind;
    state.site = nextSite;
    state.carrying = '';
    state.found[sceneId(state.chapter, nextKind, nextSite)] = true;
    const nextScene = getSceneTuple(state.chapter, nextKind, nextSite);
    state.lastMsg = `Entered ${nextScene[0]} (${nextKind.toUpperCase()}).`;
    return { kind: 'scene_change', msg: state.lastMsg };
  }

  if (t === 'exit') {
    if (state.canon.stage === 'rescued' && state.chapter === 0 && state.kind === 'dungeon' && state.site === 0) {
      state.canon.stage = 'light';
      state.canon.form = 'human';
      state.lastMsg = 'Escaped Shattered Waystone Prison! Seek the 3 Beacon Shards in Willowmere.';
    } else {
      state.lastMsg = `Returned to ${REGIONS[state.chapter]} Overworld.`;
    }
    state.kind = 'world';
    state.site = 0;
    state.carrying = '';
    return { kind: 'scene_change', msg: state.lastMsg };
  }

  if (t === 'mj44Find') {
    if (state.apprentice.found) return { kind: 'message', msg: 'Starter supply chest already collected.' };
    state.apprentice.found = true;
    state.materials.ore += 3;
    state.materials.timber += 3;
    state.materials.hide += 3;
    state.gold += 35;
    markFieldStep(state, 'found', 'Starter Chest');
    state.lastMsg = 'Recovered Starter Supplies (+3 Ore, +3 Timber, +3 Hide, +35 Gold)!';
    return { kind: 'message', msg: state.lastMsg };
  }

  if (t === 'mj56Signal') {
    if (!state.mj56.routeRepaired) {
      if (state.materials.timber < 1) return { kind: 'message', msg: 'Bring 1 Timber plank to repair the Signal Winch.' };
      state.materials.timber--;
      state.mj56.routeRepaired = true;
      state.apprentice.routeRepair = true;
      markFieldStep(state, 'routeRepair');
      state.lastMsg = 'Repaired the Road Signal Winch! Press E again to raise the signal.';
      return { kind: 'message', msg: state.lastMsg };
    }
    if (!state.mj56.routeOpen) {
      state.mj56.routeOpen = true;
      state.apprentice.routeOpen = true;
      markFieldStep(state, 'routeOpen');
      state.lastMsg = 'Raised the Road Signal! Training Arena challenges are now open.';
      return { kind: 'message', msg: state.lastMsg };
    }
    return { kind: 'message', msg: 'Road signal raised and active.' };
  }

  if (t === 'mj55Camp') {
    state.hp = state.maxHp;
    state.stamina = 100;
    state.apprentice.rested = true;
    markFieldStep(state, 'rested');
    state.lastMsg = 'Rested at Willowmere Traveler Camp (Full HP & Stamina restored)!';
    return { kind: 'message', msg: state.lastMsg };
  }

  if (t === 'mj44Arena' || t === 'mj44DungeonArena') {
    const trial: 'normal' | 'mini' | 'level' | 'dungeon' =
      t === 'mj44DungeonArena'
        ? 'dungeon'
        : !state.apprentice.normal
        ? 'normal'
        : !state.apprentice.mini
        ? 'mini'
        : 'level';
    if (trial === 'dungeon') state.training.dungeonActive = true;
    else state.apprentice.trial = trial;
    state.lastMsg = `Started Combat Trial (${trial})! Press Z to target and Space/F to fight.`;
    return { kind: 'scene_change', msg: state.lastMsg };
  }

  if (t === 'mj44AeonShrine') {
    const msg = summonActiveAeon(state, scene, obj.x, obj.z, 0);
    return { kind: 'message', msg };
  }

  if (t === 'mj55Confluence' || t === 'mj57Fount') {
    const idx = t === 'mj55Confluence' ? 0 : (obj.aeonIndex ?? 1);
    if (!sp.complete && idx === 0) sp.complete = true;
    state.aeons.unlocked[idx] = true;
    state.aeons.selected = idx;
    state.aeons.charge = 100;
    if (idx === 0) {
      sp.aeonAttuned = true;
      state.apprentice.aeonFound = true;
      markFieldStep(state, 'aeonFound', 'Aurelia');
    }
    state.lastMsg = `Attuned ${AEON_BOOK[idx].name}! Summon any time with Q.`;
    return { kind: 'message', msg: state.lastMsg };
  }

  // Training dungeon objects
  if (t === 'trainingMarker') { state.training.inspected = true; markFieldStep(state, 'inspect'); return { kind: 'message', msg: 'Inspected Practice Stone. Next, strike the Red Dummy (Space) and Blue Target (F).' }; }
  if (t === 'trainingProvisions') { if (!state.training.provisions) { state.training.provisions = true; state.potions++; state.ammo += 5; markFieldStep(state, 'provisions'); } return { kind: 'message', msg: 'Collected Expedition Provisions (+1 Potion, +5 Arrows).' }; }
  if (t === 'trainingHarness') { if (!state.training.harness) { state.training.harness = true; state.capacity += 4; markFieldStep(state, 'harness'); } return { kind: 'message', msg: `Fitted Pack Harness (+4 Wagon Capacity -> ${state.capacity}).` }; }
  if (t === 'trainingWeapon') { if (!state.training.practiceWeapon) { state.training.practiceWeapon = true; state.gear.push({ id: 'dungeon:practicebow', slot: 'bow', name: 'Dungeon Practice Bow', power: 6, rank: 0 }); markFieldStep(state, 'practiceWeapon'); } return { kind: 'message', msg: 'Collected Practice Bow from rack.' }; }
  if (t === 'falseGlyph') {
    state.canon.stage = 'unconscious';
    state.canon.form = 'veil';
    state.canon.chain.bound = true;
    state.canonTimerUntil = Date.now() + 1500;
    state.lastMsg = 'Counterfeit Waystone erupted! Losing footing in the shadow surge...';
    return { kind: 'scene_change', msg: state.lastMsg };
  }
  if (t === 'chain') {
    state.canon.chain.struggles++;
    if (state.canon.chain.struggles >= 2) {
      state.canon.stage = 'rescued';
      state.canon.chain.bound = false;
      state.canon.chain.rescued = true;
      state.lastMsg = 'Your Personal Guide snapped the Waystone shackles! Head to the dungeon exit (E).';
    } else {
      state.lastMsg = `Struggled against the Waystone shackle (${state.canon.chain.struggles}/2). Pull once more or press R/C!`;
    }
    return { kind: 'message', msg: state.lastMsg };
  }

  // Story Arc Interactions (mj58..mj66)
  if (t === 'mj58Warrant') {
    scene.objects.splice(scene.objects.indexOf(obj), 1);
    state.story.mj58.warrants++;
    state.gold += 30;
    if (state.story.mj58.warrants >= 2 && state.story.mj58.beaconLit) state.story.mj58.done = true;
    return { kind: 'message', msg: `Seized Harbor Customs Warrant (${state.story.mj58.warrants}/2) +30 Gold.` };
  }
  if (t === 'mj58Ward') {
    return { kind: 'message', msg: state.story.mj58.wardRevealed ? 'Veiled Tide Ward is dispelled.' : 'Summon Aurelia (Q) right beside this Tide Ward to reveal the Temple approach.' };
  }
  if (t === 'mj58Beacon') {
    state.story.mj58.beaconLit = true;
    state.story.mj58.done = true;
    state.gold += 80;
    return { kind: 'message', msg: 'Ignited the Velisport Flame Prism Beacon! Maritime seal restored (+80g).' };
  }
  if (t === 'mj59Drill' || t === 'mj59Contest') {
    const kindChallenge = t === 'mj59Drill' ? 'drill' : 'contest';
    state.story.challenge = { active: true, kind: kindChallenge, promptKey: 'a', score: 0, target: 6, remaining: 13 };
    return { kind: 'message', msg: `Started ${kindChallenge.toUpperCase()} cadence (13s)! Press highlighted [A/D/W/F] keys.` };
  }
  if (t === 'mj59Crane') {
    if (!state.story.mj59.drill) return { kind: 'message', msg: 'Pass the Foundry Drill (E) at the Drill Console first.' };
    state.story.mj59.crane = true;
    state.gold += 45;
    return { kind: 'message', msg: 'Engaged Copperreach Crane Dynamo (+45g)!' };
  }
  if (t === 'mj59Boulder') {
    scene.objects.splice(scene.objects.indexOf(obj), 1);
    state.story.mj59.pushed++;
    return { kind: 'message', msg: `Pushed quarry weight into sluice (${state.story.mj59.pushed}/2).` };
  }
  if (t === 'mj59Banner') {
    state.story.mj59.choice = obj.kind === 'engineer' ? 'engineer' : 'scout';
    state.gold += 40;
    return { kind: 'message', msg: `Pledged ${state.story.mj59.choice.toUpperCase()} Foundry Banner! Confront Iron Court Siege.` };
  }
  if (t === 'mj59Pillar') {
    scene.objects.splice(scene.objects.indexOf(obj), 1);
    return { kind: 'message', msg: `${obj.label} consecrated!` };
  }
  if (t === 'mj60Winch') { state.story.mj60.winch = true; return { kind: 'message', msg: 'Turned Glass-Barge Ferry Winch.' }; }
  if (t === 'mj60Storm') {
    state.story.challenge = { active: true, kind: 'storm', promptKey: 'a', score: 0, target: 4, remaining: 3.5 };
    return { kind: 'message', msg: 'Sand Squall Incoming! Rapidly press A/D within 3.5s to brace!' };
  }
  if (t === 'mj60Pylon') {
    scene.objects.splice(scene.objects.indexOf(obj), 1);
    state.story.mj60.pylons++;
    return { kind: 'message', msg: `Aligned Sun-Prism Pylon (${state.story.mj60.pylons}/3).` };
  }
  if (t === 'mj61Rune') { scene.objects.splice(scene.objects.indexOf(obj), 1); state.story.mj61.runes++; return { kind: 'message', msg: `Nexus Rune attuned (${state.story.mj61.runes}/3).` }; }
  if (t === 'mj61Bridge') {
    if (state.story.mj61.runes < 3) return { kind: 'message', msg: 'Attune all 3 Nexus Convergence Runes first.' };
    state.story.mj61.bridge = true;
    return { kind: 'message', msg: 'Extended Wayheart Astral Drawbridge!' };
  }
  if (t === 'mj61BargeHelm') { state.story.mj61.barge = true; return { kind: 'message', msg: 'Sky-Barge Helm locked on Rift Treasury azimuth.' }; }
  if (t === 'mj61Ballista') { state.story.mj61.ballista = true; state.gold += 50; return { kind: 'message', msg: 'Fired Counter-Rift Ballista (+50g).' }; }
  if (t === 'mj61Refuge') { state.story.mj61.refuge = true; return { kind: 'message', msg: 'Registered Wayheart Three-Echo Refuge (+30g).' }; }
  if (t === 'mj61Switch') { scene.objects.splice(scene.objects.indexOf(obj), 1); state.story.mj61.switches++; return { kind: 'message', msg: `Conductor Switch thrown (${state.story.mj61.switches}/3).` }; }
  if (t === 'mj61Conductor') {
    if (state.story.mj61.switches < 3) return { kind: 'message', msg: 'Flip all 3 Conductor Switches first.' };
    state.story.mj61.conductor = true;
    state.story.mj61.templeCleared = true;
    state.story.mj61.done = true;
    return { kind: 'message', msg: 'Energized Main Conductor Rail! Wayheart Skyway synchronized.' };
  }
  if (t === 'mj63Survey') { state.story.mj63.survey = true; return { kind: 'message', msg: 'Ember Caravan terrain survey logged.' }; }
  if (t === 'mj63Water') { scene.objects.splice(scene.objects.indexOf(obj), 1); state.story.mj63.water++; return { kind: 'message', msg: `Sampled Cistern (${state.story.mj63.water}/3).` }; }
  if (t === 'mj63Compass') { state.story.mj63.compass = true; return { kind: 'message', msg: 'Calibrated Caravan Brass Compass.' }; }
  if (t === 'mj63Medicine') { state.story.mj63.medicine = true; state.potions++; return { kind: 'message', msg: 'Distilled Caravan Medicine (+1 Potion).' }; }
  if (t === 'mj63Wayfinder') { state.story.mj63.wayfinder = true; return { kind: 'message', msg: 'Installed Ember Caravan Wayfinder Post.' }; }
  if (t === 'mj63Coupler') { scene.objects.splice(scene.objects.indexOf(obj), 1); state.story.mj63.couplers++; return { kind: 'message', msg: `Engaged Rift Conduit Coupler (${state.story.mj63.couplers}/2).` }; }
  if (t === 'mj63Fracture') {
    if (state.story.mj63.couplers < 2) return { kind: 'message', msg: 'Engage both Rift Conduit Couplers first.' };
    state.story.mj63.fractureCleared = true;
    state.gold += 140;
    return { kind: 'message', msg: 'Stabilized Rift Fracture Crystal (+140 Gold)!' };
  }
  if (t === 'mj64Peak') { scene.objects.splice(scene.objects.indexOf(obj), 1); state.story.mj64.peaks++; return { kind: 'message', msg: `Ivory Peak Surveyed (${state.story.mj64.peaks}/3).` }; }
  if (t === 'mj64Aqueduct') { state.story.mj64.aqueduct = true; return { kind: 'message', msg: 'Thawed Clockwork Aqueduct Main Valve!' }; }
  if (t === 'mj64AuroraTile') {
    const idx = obj.index ?? 0;
    if (idx === AURORA_PATTERN[state.story.mj64.auroraStep]) {
      state.story.mj64.auroraStep++;
      if (state.story.mj64.auroraStep >= 4) {
        state.story.mj64.auroraSolved = true;
        return { kind: 'message', msg: 'Aurora 4-Plate Sequence harmonized! (+60g)' };
      }
      return { kind: 'message', msg: `Aurora Plate stepped (${state.story.mj64.auroraStep}/4).` };
    }
    state.story.mj64.auroraStep = 0;
    return { kind: 'message', msg: 'Aurora pattern reset — sequence is Plate 2 -> 4 -> 1 -> 3.' };
  }
  if (t === 'mj64Sigil') {
    scene.objects.splice(scene.objects.indexOf(obj), 1);
    state.story.mj64.sigils++;
    if (state.story.mj64.sigils >= 4) state.story.mj64.gateOpen = true;
    return { kind: 'message', msg: `Attuned Guild Charter Sigil (${state.story.mj64.sigils}/4).` };
  }
  if (t === 'mj65MnemosSeal') {
    const idx = obj.index ?? 0;
    scene.objects.splice(scene.objects.indexOf(obj), 1);
    state.story.mj65.mnemosSeals[idx] = true;
    state.mj65.seals[idx] = true;
    state.gold += 45;
    return { kind: 'message', msg: `Recovered Mnemos Remembrance Seal (${state.story.mj65.mnemosSeals.filter(Boolean).length}/6)!` };
  }
  if (t === 'mj65MnemosAltar') {
    if (state.story.mj65.mnemosSeals.filter(Boolean).length < 6) {
      return { kind: 'message', msg: `Collect all 6 Mnemos Seals (${state.story.mj65.mnemosSeals.filter(Boolean).length}/6) first.` };
    }
    state.aeons.unlocked[6] = true;
    state.aeons.selected = 6;
    return { kind: 'message', msg: `Attuned ${AEON_BOOK[6].name}!` };
  }
  if (t === 'mj65TriseraCrown') {
    const caps = state.story.mj65.triseraCaptures.filter(Boolean).length;
    if (caps < 3) return { kind: 'message', msg: `Capture at least 3 wildlife specimens with your Quest Tool before attuning Trisera (${caps}/12).` };
    state.aeons.unlocked[7] = true;
    state.aeons.selected = 7;
    state.story.mj65.triseraArenaCleared = true;
    return { kind: 'message', msg: `Bloom Crown Resonance awakened ${AEON_BOOK[7].name}!` };
  }
  if (t === 'mj65VesperaDesk') {
    return { kind: 'open_panel', panel: 'vespera' as unknown as InteractionOutcome['panel'], msg: 'Opened Vespera Moonscale Negotiation Table.' };
  }
  if (t === 'mj66Crate') {
    const res = pushBlockIfNear(state, scene, obj.x, obj.z, true);
    return { kind: 'message', msg: res.msg };
  }
  if (t === 'mj67DiveCache') {
    if (!state.story.diving) return { kind: 'message', msg: 'Press N to Dive beneath the basin surface first (18s breath).' };
    if (obj.key) state.mj75.recovered[obj.key] = true;
    state.story.divesOpened[obj.key || scene.id] = true;
    scene.objects.splice(scene.objects.indexOf(obj), 1);
    state.materials.crystal += 2;
    state.gold += 35 + state.chapter * 3;
    return { kind: 'message', msg: `Recovered Underwater Salvage (+2 Crystal, +${35 + state.chapter * 3} Gold)!` };
  }
  if (t === 'mj75Breach') {
    return { kind: 'message', msg: 'Hairline crack in ancient masonry — press B to place a Blast Charge!' };
  }
  if (t === 'mj75Niche') {
    if (obj.gate && !state.story.breachesOpened[obj.gate]) {
      return { kind: 'message', msg: 'Sealed behind cracked masonry — press B near the Hairline Seam to blast open!' };
    }
    if (obj.key) state.mj75.recovered[obj.key] = true;
    scene.objects.splice(scene.objects.indexOf(obj), 1);
    state.materials.crystal += 2;
    state.gold += 32 + state.chapter * 3;
    return { kind: 'message', msg: `Recovered Secret Wall Reliquary (+2 Crystal, +${32 + state.chapter * 3} Gold)!` };
  }
  if (t === 'mj67Prop') {
    const idx = scene.objects.indexOf(obj);
    if (idx >= 0) scene.objects.splice(idx, 1);
    if (obj.key) state.mj67.broken[obj.key] = true;
    const mat: MaterialKey = obj.kind === 'jar' ? 'crystal' : obj.kind === 'crate' ? 'timber' : 'ore';
    state.materials[mat]++;
    state.gold += 7;
    return { kind: 'message', msg: `Opened ${obj.kind}: +1 ${mat}, +7 Gold. (Tip: press T to lift & throw props!)` };
  }

  if (t === 'charterWitness') {
    const w = obj.witness ?? 0;
    (sp as Record<string, unknown>)[`charter${w}`] = true;
    state.gold += 25;
    if ([0, 1, 2, 3].every((k) => Boolean((sp as Record<string, unknown>)[`charter${k}`]))) {
      state.story.mj64.done = true;
    }
    return { kind: 'message', msg: `Attested ${obj.label} (+25 Gold).` };
  }

  if (t === 'mj39Survey') {
    const key = scene.id;
    const tuple = getSceneTuple(state.chapter, state.kind, state.site);
    const entry = (state.mj39Survey[key] ||= { visited: false, claimed: false });
    if (entry.claimed) return { kind: 'message', msg: `Trade commission already completed: ${tuple[6]}.` };
    if (!entry.visited) {
      entry.visited = true;
      state.gold += 8;
      return { kind: 'message', msg: `Inspected ${tuple[0]} Survey Desk (+8g). Contract: ${tuple[6]}.` };
    }
    entry.claimed = true;
    state.gold += tuple[9];
    state.mj39Reputation += tuple[10];
    return { kind: 'message', msg: `Contract fulfilled: ${tuple[6]} (+${tuple[9]} Gold, +${tuple[10]} Rep)!` };
  }
  if (t === 'evidenceA') {
    if (sp.evidenceA) return { kind: 'message', msg: 'Sealed trade account already examined.' };
    sp.evidenceA = true;
    markFieldStep(state, 'evidenceA');
    return { kind: 'message', msg: 'Examined Sealed Trade Account. Record witness testimony next.' };
  }
  if (t === 'evidenceB') {
    if (sp.evidenceB) return { kind: 'message', msg: 'Witness testimony already recorded.' };
    sp.evidenceB = true;
    markFieldStep(state, 'evidenceB');
    return { kind: 'message', msg: 'Recorded Witness Testimony Statement. Reconcile at desk.' };
  }
  if (t === 'evidence') {
    if (sp.evidence) return { kind: 'message', msg: 'Trade dispute already reconciled.' };
    if (!sp.evidenceA || !sp.evidenceB) return { kind: 'message', msg: 'Examine Sealed Account and Witness Statement first.' };
    sp.evidence = true;
    markFieldStep(state, 'evidence');
    state.gold += 35;
    state.materials.essence++;
    return { kind: 'message', msg: 'Reconciled Trade Evidence! (+35 Gold, +1 Essence).' };
  }
  if (t === 'roadDispatch') {
    if (sp.roadDispatch) return { kind: 'message', msg: 'Road dispatch already settled.' };
    if (!sp.evidence) return { kind: 'message', msg: 'Reconcile both trade evidence pieces before accepting this dispatch.' };
    sp.roadDispatch = true;
    markFieldStep(state, 'dispatch');
    state.gold += 35 + state.chapter * 4;
    state.materials.ore++;
    state.materials.timber++;
    return { kind: 'message', msg: `Completed Road Dispatch (+${35 + state.chapter * 4}g, +1 Ore, +1 Timber)!` };
  }
  if (t === 'mj58Departure') {
    if (!state.mj58.departure) {
      state.mj58.departure = true;
      state.gold += 30;
    }
    return { kind: 'message', msg: 'Stamped Velisport Coastal Passage Charter (+30 Gold)!' };
  }

  // Canon Light Orbs & Beacon Vessel
  if (t === 'lightOrb') {
    const chKey = String(state.chapter);
    const loc = (state.canon.light[chKey] ||= { orbs: [false, false, false], spirit: false });
    const orbIdx = obj.orb ?? 0;
    if (loc.orbs[orbIdx]) return { kind: 'message', msg: `Beacon Shard ${orbIdx + 1}/3 already recovered.` };
    loc.orbs[orbIdx] = true;
    markFieldStep(state, `beacon${orbIdx}`);
    const idx = scene.objects.indexOf(obj);
    if (idx >= 0) scene.objects.splice(idx, 1);
    return { kind: 'message', msg: `Recovered Beacon Shard ${loc.orbs.filter(Boolean).length}/3 for ${REGIONS[state.chapter]}!` };
  }
  if (t === 'lightVessel') {
    const chKey = String(state.chapter);
    const loc = (state.canon.light[chKey] ||= { orbs: [false, false, false], spirit: false });
    if (loc.spirit) return { kind: 'message', msg: 'Local Beacon Spirit already restored.' };
    if (!loc.orbs.every(Boolean)) return { kind: 'message', msg: `Recover all 3 Beacon Shards first (${loc.orbs.filter(Boolean).length}/3).` };
    loc.spirit = true;
    state.canon.form = 'human';
    markFieldStep(state, 'beaconRestored');
    return { kind: 'message', msg: `Beacon Spirit restored in ${REGIONS[state.chapter]}! Human/Veil form switching unlocked.` };
  }

  // Honest Measure Inquiry (mj73)
  if (t === 'mj73Witness') {
    const i = obj.mj73Index ?? 0;
    state.mj73.started = true;
    state.mj73.witness[i] = true;
    state.lastMsg = `${MJ73_SPEECHES[i]} (${state.mj73.witness.filter(Boolean).length}/4 witnesses recorded.)`;
    return { kind: 'message', msg: state.lastMsg };
  }
  if (t === 'mj73Weight') {
    const i = obj.mj73Index ?? 0;
    if (!state.mj73.witness.every(Boolean)) {
      return { kind: 'message', msg: 'Interview all 4 Duskmarket witnesses before weighing standards.' };
    }
    state.mj73.weights[i] = true;
    state.lastMsg = `Measured ${MJ73_WEIGHT_NAMES[i]}: ${i === 4 ? 'pan tilts light & rings hollow!' : 'matches guild standard.'} (${state.mj73.weights.filter(Boolean).length}/7)`;
    return { kind: 'message', msg: state.lastMsg };
  }
  if (t === 'mj73Ledger') {
    if (!state.mj73.fraud) {
      return { kind: 'message', msg: 'Counterfeit ledger sealed — compare all 7 weights and accuse Bronze V (#5) at Comparison Table.' };
    }
    state.mj73.ledger = true;
    state.lastMsg = `Recovered falsified tariff records! Lamp chain: ${MJ73_ORDER.map((k) => MJ73_LAMP_NAMES[k]).join(' -> ')}.`;
    return { kind: 'message', msg: state.lastMsg };
  }
  if (t === 'mj73Lamp') {
    const i = obj.mj73Index ?? 0;
    if (!state.mj73.ledger) return { kind: 'message', msg: 'Recover the falsified tariff ledger in Underbazaar Passage first.' };
    if (state.mj73.lamps >= 7) return { kind: 'message', msg: 'All 7 witness lamps are illuminated.' };
    if (i !== MJ73_ORDER[state.mj73.lamps]) {
      state.mj73.lamps = 0;
      return { kind: 'message', msg: 'Witness sequence broke! Lamps reset — check ledger order.' };
    }
    state.mj73.lamps++;
    state.lastMsg = `${MJ73_LAMP_NAMES[i]} illuminated (${state.mj73.lamps}/7).`;
    return { kind: 'message', msg: state.lastMsg };
  }
  if (t === 'mj73Tribunal') {
    if (state.mj73.restored) return { kind: 'message', msg: 'Honest Measure charter certified! Confront Gilded Scale Stall.' };
    if (!state.mj73.ledger || state.mj73.lamps < 7) {
      return { kind: 'message', msg: 'Recover ledger and light all 7 witness lamps in order first.' };
    }
    state.mj73.restored = true;
    state.gold += 85;
    state.mj39Reputation += 25;
    state.gear.push({ id: `mj73-honest-measure-${state.gear.length}`, name: 'Honest Measure Charter Seal', slot: 'seal', power: 22, rank: 0, region: 7 });
    state.lastMsg = 'Honest Measure Charter restored! (+85g, +25 rep, Honest Measure Charter Seal). Reform stall prices next!';
    return { kind: 'message', msg: state.lastMsg };
  }

  // Pilgrimage (mj77), Survey Lookout (mj78), Architectural Register (mj79)
  if (t === 'mj77Ledger') {
    const ch = state.chapter;
    if (state.mj77.certificates[String(ch)]) return { kind: 'message', msg: `${REGIONS[ch]} Pilgrimage Charter already certified.` };
    state.mj77.certificates[String(ch)] = true;
    state.gold += 70 + ch * 13;
    state.mj39Reputation += 8;
    state.materials.essence += 2;
    return { kind: 'message', msg: `Certified ${REGIONS[ch]} Pilgrimage Charter (+${70 + ch * 13}g, +8 rep, +2 Essence).` };
  }
  if (t === 'mj77Tablet') {
    if (!state.aeons.unlocked[0]) return { kind: 'message', msg: 'Attune Aurelia at Confluence before transcribing tablets.' };
    state.mj77.tablets[String(state.chapter)] = true;
    state.materials.crystal += 1;
    const count = Object.values(state.mj77.tablets).filter(Boolean).length;
    return { kind: 'message', msg: `Wayfarer Memory ${count}/12: ${MJ77_TALES[state.chapter]} (+1 Crystal).` };
  }
  if (t === 'mj77Plaque') {
    const seq = MJ77_SEQUENCES[state.chapter % MJ77_SEQUENCES.length];
    return { kind: 'message', msg: `Archive Inscription (${MJ77_THEMES[state.chapter]}): touch ${seq.map((i) => MJ77_MARKS[i]).join(' -> ')} after restoring the temple relay.` };
  }
  if (t === 'mj77Ring') {
    const vKey = `${state.chapter}:temple:${state.site}`;
    const v = (state.mj77.vaults[vKey] ||= { step: 0, claimed: false, mistakes: 0 });
    if (v.claimed) return { kind: 'message', msg: 'Archive treasury already claimed.' };
    if (!sp.relay) return { kind: 'message', msg: 'Restore the main temple Crystal Relay first.' };
    const seq = MJ77_SEQUENCES[state.chapter % MJ77_SEQUENCES.length];
    const ring = obj.ring ?? 0;
    if (ring !== seq[v.step]) {
      v.step = 0;
      v.mistakes++;
      return { kind: 'message', msg: `Ring sequence reset (${v.mistakes} mismatches). Check the plaque order.` };
    }
    v.step++;
    return { kind: 'message', msg: `${MJ77_MARKS[ring]} Archive Ring aligned (${v.step}/3).` };
  }
  if (t === 'mj77Vault') {
    const vKey = `${state.chapter}:temple:${state.site}`;
    const v = (state.mj77.vaults[vKey] ||= { step: 0, claimed: false, mistakes: 0 });
    if (v.claimed) return { kind: 'message', msg: 'Sealed archive treasury already recovered.' };
    if (v.step < 3) return { kind: 'message', msg: `Align all 3 archive rings in sequence first (${v.step}/3).` };
    v.claimed = true;
    state.materials.crystal += 2;
    state.materials.essence += 1;
    const rewardGold = 35 + state.chapter * 4 + state.site * 10;
    state.gold += rewardGold;
    return { kind: 'message', msg: `Recovered Archive Treasury (+2 Crystal, +1 Essence, +${rewardGold}g)!` };
  }
  if (t === 'mj78Survey') {
    const ch = state.chapter;
    const l = MJ78_LANDSCAPES[ch];
    if (state.mj78.charted[String(ch)]) return { kind: 'message', msg: `Already charted: ${l.label} — ${l.vista}.` };
    state.mj78.charted[String(ch)] = true;
    const total = Object.values(state.mj78.charted).filter(Boolean).length;
    const gold = 25 + ch * 3;
    state.gold += gold;
    if (total % 4 === 0 && !state.mj78.bonuses[String(total)]) {
      state.mj78.bonuses[String(total)] = true;
      state.materials.crystal += 2;
      state.materials.essence += 1;
    }
    return { kind: 'message', msg: `Survey Panorama (${total}/12): ${l.vista} (+${gold}g).` };
  }
  if (t === 'mj79Record') {
    const ch = state.chapter;
    const key = scene.id;
    const p = MJ79_INTERIORS[ch];
    if (state.mj79.records[key]) return { kind: 'message', msg: `${p.name}: ${p.lore} (Already recorded)` };
    state.mj79.records[key] = true;
    const total = Object.values(state.mj79.records).filter(Boolean).length;
    const gold = 12 + state.site * 4;
    state.gold += gold;
    if (total % 8 === 0 && !state.mj79.milestones[String(total)]) {
      state.mj79.milestones[String(total)] = true;
      state.materials.ore += 2;
      state.materials.crystal += 2;
      state.materials.essence += 1;
    }
    return { kind: 'message', msg: `Architectural Register (${total}/48): ${p.name} (+${gold}g).` };
  }

  // Temple 0 Ch0 Threshold Inscriptions + Core Dungeon/Temple Puzzle Chains
  if (t === 'mj56GlyphOne') {
    sp.mj56GlyphOne = true;
    markFieldStep(state, 'thresholdOne');
    return { kind: 'message', msg: 'First threshold inscription pulses — inspect the second marker!' };
  }
  if (t === 'mj56GlyphTwo') {
    if (!sp.mj56GlyphOne) return { kind: 'message', msg: 'Read the First Threshold Inscription first.' };
    sp.mj56GlyphTwo = true;
    markFieldStep(state, 'thresholdTwo');
    return { kind: 'message', msg: 'Both inscriptions resonate! Unseal the Threshold Gate.' };
  }
  if (t === 'mj56StoneGate') {
    if (!sp.mj56GlyphOne || !sp.mj56GlyphTwo) return { kind: 'message', msg: 'Activate both threshold inscriptions first.' };
    sp.mj56DoorOpen = true;
    markFieldStep(state, 'thresholdDoor');
    return { kind: 'message', msg: 'Sealed Threshold Gate withdrawn! Two-sphere circuit accessible.' };
  }
  if (t === 'key') {
    sp.key = true;
    markFieldStep(state, 'key');
    return { kind: 'message', msg: 'Collected Iron Key for the Gear Lever.' };
  }
  if (t === 'lever') {
    if (!sp.key) return { kind: 'message', msg: 'Requires the Iron Key first.' };
    sp.lever = true;
    markFieldStep(state, 'lever');
    return { kind: 'message', msg: 'Pulled Gear Lever! Next, activate the Stone Pressure Plate.' };
  }
  if (t === 'plate') {
    sp.plate = true;
    markFieldStep(state, 'plate');
    return { kind: 'message', msg: 'Activated Stone Pressure Plate! Break the Guardian Glyph Seal next.' };
  }
  if (t === 'seal') {
    if (!sp.plate) return { kind: 'message', msg: 'Activate the Stone Pressure Plate first.' };
    sp.seal = true;
    markFieldStep(state, 'seal');
    return { kind: 'message', msg: 'Shattered Guardian Glyph Seal! Guardian shield is down.' };
  }
  if (t === 'recordAnchor') {
    if (!sp.boss) return { kind: 'message', msg: 'Defeat the dungeon guardian before restoring the Field Anchor.' };
    if (!sp.seal) return { kind: 'message', msg: 'Break the Guardian Glyph Seal first.' };
    sp.anchorRestored = true;
    markFieldStep(state, 'anchor');
    return { kind: 'message', msg: 'Restored Field Anchor & True Record!' };
  }
  if (t === 'chest') {
    if (!sp.boss) return { kind: 'message', msg: 'Defeat the guardian before opening the Reliquary.' };
    if (!sp.anchorRestored) return { kind: 'message', msg: 'Restore the Field Anchor before claiming victory.' };
    sp.complete = true;
    markFieldStep(state, 'chest');
    state.gold += 120;
    state.potions++;
    return { kind: 'message', msg: 'Opened Guardian Reliquary! Dungeon completed (+120 Gold, +1 Potion).' };
  }
  if (t === 'amber' || t === 'azure') {
    if (sp[t]) return { kind: 'message', msg: `${t} sphere already socketed.` };
    if (state.carrying) return { kind: 'message', msg: `Socket the ${state.carrying} sphere you are holding first.` };
    state.carrying = t;
    markFieldStep(state, `${t}Pickup`);
    return { kind: 'message', msg: `Picked up ${t} Power Sphere — bring to matching socket.` };
  }
  if (t === 'socketAmber' || t === 'socketAzure') {
    const col = t === 'socketAmber' ? 'amber' : 'azure';
    if (state.carrying !== col) return { kind: 'message', msg: `Carry the ${col} Power Sphere here first.` };
    sp[col] = true;
    state.carrying = '';
    markFieldStep(state, `${col}Socket`);
    return { kind: 'message', msg: `Installed ${col} Power Sphere!` };
  }
  if (t === 'glyph') {
    if (!sp.amber || !sp.azure) return { kind: 'message', msg: 'Requires both Amber and Azure spheres socketed.' };
    sp.glyph = true;
    markFieldStep(state, 'glyph');
    return { kind: 'message', msg: 'Activated Runic Temple Glyph!' };
  }
  if (t === 'pedestal') {
    if (!sp.glyph || !sp.plate) return { kind: 'message', msg: 'Activate Runic Glyph and Pressure Plate first.' };
    sp.pedestal = true;
    markFieldStep(state, 'pedestal');
    return { kind: 'message', msg: 'Aligned Ceremonial Pedestal!' };
  }
  if (t === 'relay') {
    if (!sp.pedestal) return { kind: 'message', msg: 'Align Ceremonial Pedestal first.' };
    sp.relay = true;
    markFieldStep(state, 'relay');
    return { kind: 'message', msg: 'Energized Crystal Energy Relay! Sanctuary Relic unlocked.' };
  }
  if (t === 'relic') {
    if (!sp.relay) return { kind: 'message', msg: 'Complete the Crystal Energy Relay circuit first.' };
    if (scene.enemies.some((e) => e.boss && e.hp > 0)) return { kind: 'message', msg: 'Defeat the Temple Guardian before claiming the Relic.' };
    sp.complete = true;
    markFieldStep(state, 'relic');
    state.gold += 145;
    state.materials.essence++;
    return { kind: 'message', msg: 'Claimed Sanctuary Relic! Temple completed (+145 Gold, +1 Essence).' };
  }
  if (t === 'secret') {
    if (!sp.amber || !sp.azure) return { kind: 'message', msg: 'Hidden niche needs both Amber and Azure sockets powered.' };
    if (!sp.secret) {
      sp.secret = true;
      state.gold += 35;
      state.materials.crystal += 2;
    }
    return { kind: 'message', msg: 'Claimed Hidden Side Chamber Chest (+35 Gold, +2 Crystal)!' };
  }

  return { kind: 'message', msg: obj.label };
}

// ----------------------------------------------------------------------------
// Additional Exploration, Canon Curse Timer, Mercy & Evolution Helpers
// ----------------------------------------------------------------------------

export function tickCanonCurse(state: MerchantsState, nowMs: number): { stageChanged: boolean; msg?: string } {
  if (state.canon.stage === 'unconscious' && state.canonTimerUntil && nowMs >= state.canonTimerUntil) {
    state.canon.stage = 'dragging';
    state.canonTimerUntil = nowMs + 2400;
    return { stageChanged: true, msg: 'Shadow Spawn dragging you toward the Waystone shackles!' };
  }
  if (state.canon.stage === 'dragging' && state.canonTimerUntil && nowMs >= state.canonTimerUntil) {
    state.canon.stage = 'chained';
    state.canon.chain.bound = true;
    state.canonTimerUntil = undefined;
    return { stageChanged: true, msg: 'Bound to Waystone Shackle! Press E twice, R (Guide), or C (Mercy Release).' };
  }
  return { stageChanged: false };
}

export function attemptMercyRelease(state: MerchantsState): { released: boolean; msg: string } {
  if (!['dragging', 'chained'].includes(state.canon.stage)) {
    return { released: false, msg: 'Mercy Release only applies while bound in Waystone chains.' };
  }
  state.story.mercyAttempts++;
  state.canon.stage = 'rescued';
  state.canon.chain.bound = false;
  state.canon.chain.rescued = true;
  state.canonTimerUntil = undefined;
  state.lastMsg = 'Mercy Charter invoked [C]: Shackles released cleanly! Head for the dungeon exit (E).';
  return { released: true, msg: state.lastMsg };
}

export function triggerGuideRescueOrAbility(state: MerchantsState): string {
  if (['dragging', 'chained'].includes(state.canon.stage)) {
    state.canon.stage = 'rescued';
    state.canon.chain.bound = false;
    state.canon.chain.rescued = true;
    state.canonTimerUntil = undefined;
    state.lastMsg = 'Your Personal Spirit severed the Waystone chain [R]! Head to the exit (E).';
    return state.lastMsg;
  }
  const evo = evolvePersonalSpirit(state.story, Object.values(state.progress).filter((p) => p.complete).length);
  state.stamina = Math.min(100, state.stamina + 30);
  state.aeons.charge = Math.min(100, state.aeons.charge + 15);
  state.lastMsg = `${evo.stageName} pulsed with guide light (+30 STM, +15% Aeon charge).`;
  return state.lastMsg;
}

export function triggerBlastCharge(state: MerchantsState, scene: GeneratedSceneMap, px: number, pz: number): { ok: boolean; msg: string } {
  if (state.mj67.charges < 1) {
    return { ok: false, msg: 'No Blast Charges left — buy at Regional Market Supplies (24g).' };
  }
  const breach = scene.objects.find((o) => o.type === 'mj75Breach' && Math.hypot(o.x - px, o.z - pz) < 4.5);
  if (!breach) {
    return { ok: false, msg: 'Stand beside a Hairline Wall Seam (B) to place a Blast Charge.' };
  }
  state.mj67.charges--;
  if (breach.key) state.story.breachesOpened[breach.key] = true;
  scene.objects.splice(scene.objects.indexOf(breach), 1);
  // Carve adjacent cells cleanly
  const N = scene.width;
  const gx = clamp(Math.floor(breach.x), 2, N - 3);
  const gz = clamp(Math.floor(breach.z), 2, N - 3);
  for (let dz = -1; dz <= 1; dz++) {
    for (let dx = -1; dx <= 1; dx++) scene.walls[(gz + dz) * N + (gx + dx)] = 0;
  }
  state.lastMsg = 'Blast Charge detonated! Secret Guild Reliquary chamber unsealed (press E at Niche).';
  return { ok: true, msg: state.lastMsg };
}

export function pushBlockIfNear(
  state: MerchantsState,
  scene: GeneratedSceneMap,
  px: number,
  pz: number,
  fromInteract = false
): { pushed: boolean; msg: string } {
  const crate = scene.objects.find((o) => o.type === 'mj66Crate' && Math.hypot(o.x - px, o.z - pz) < (fromInteract ? 1.5 : 1.75));
  if (!crate) return { pushed: false, msg: '' };
  const plate = scene.objects.find((o) => o.type === 'plate');
  const dx = plate ? Math.sign(plate.x - crate.x) : 1;
  const dz = plate ? Math.sign(plate.z - crate.z) : 0;
  const nx = crate.x + (dx !== 0 ? dx : 0);
  const nz = crate.z + (dx === 0 ? dz : 0);
  if (isMerchantsTileWalkable(scene, nx, nz)) {
    crate.x = nx;
    crate.z = nz;
    if (crate.key) state.story.pushedCrates[crate.key] = { x: Math.floor(nx), z: Math.floor(nz) };
    if (plate && Math.hypot(crate.x - plate.x, crate.z - plate.z) < 1.35) {
      const sp = (state.progress[scene.id] ||= {});
      sp.plate = true;
      markFieldStep(state, 'plate', 'Weighted Puzzle Block');
      return { pushed: true, msg: 'Pushed Weighted Block onto Stone Plate — Guardian lock depressed!' };
    }
    return { pushed: true, msg: 'Shoved Weighted Puzzle Block toward the Stone Plate.' };
  }
  return { pushed: false, msg: 'Puzzle Block is against a wall.' };
}

export function liftOrThrowProp(
  state: MerchantsState,
  scene: GeneratedSceneMap,
  px: number,
  pz: number,
  yaw: number
): { action: 'lifted' | 'thrown' | 'none'; projectile?: ThrownPropProjectile; msg: string } {
  if (state.carryingProp) {
    const held = state.carryingProp;
    state.carryingProp = null;
    const fx = Math.sin(yaw);
    const fz = -Math.cos(yaw);
    return {
      action: 'thrown',
      projectile: { x: px, y: 1.2, z: pz, vx: fx * 9.5, vy: 3.4, vz: fz * 9.5, kind: held.kind, key: held.key },
      msg: `Threw ${held.kind}!`,
    };
  }
  const idx = scene.objects.findIndex((o) => o.type === 'mj67Prop' && Math.hypot(o.x - px, o.z - pz) < 3.0);
  if (idx < 0) return { action: 'none', msg: 'Stand near a Clay Jar, Crate, or Barrel to lift [T].' };
  const prop = scene.objects.splice(idx, 1)[0];
  state.carryingProp = {
    key: prop.key || prop.id,
    kind: (prop.kind as 'jar' | 'crate' | 'barrel') || 'jar',
  };
  state.lastMsg = `Lifted ${state.carryingProp.kind}! Press T to Throw or J to Set Down.`;
  return { action: 'lifted', msg: state.lastMsg };
}

export function putDownProp(state: MerchantsState, scene: GeneratedSceneMap, px: number, pz: number, yaw: number): string {
  if (!state.carryingProp) return '';
  const held = state.carryingProp;
  state.carryingProp = null;
  const nx = clamp(px + Math.sin(yaw) * 1.1, 2, scene.width - 2);
  const nz = clamp(pz - Math.cos(yaw) * 1.1, 2, scene.height - 2);
  scene.objects.push({
    id: `${scene.id}:mj67Prop:${Date.now()}`,
    type: 'mj67Prop',
    x: nx,
    z: nz,
    kind: held.kind,
    key: held.key,
    label: `${held.kind} · Open (E) or Lift (T)`,
  });
  return `Set down ${held.kind} gently.`;
}

export function tickThrownProjectile(
  state: MerchantsState,
  scene: GeneratedSceneMap,
  proj: ThrownPropProjectile,
  dt: number
): { finished: boolean; hitEnemy?: boolean; msg?: string } {
  proj.x += proj.vx * dt;
  proj.z += proj.vz * dt;
  proj.y += proj.vy * dt;
  proj.vy -= 12 * dt;

  const hitEnemy = scene.enemies.find((e) => e.hp > 0 && Math.hypot(e.x - proj.x, e.z - proj.z) < 1.35);
  if (hitEnemy) {
    hitEnemy.hp = Math.max(0, hitEnemy.hp - 24);
    hitEnemy.stunUntil = Date.now() + 1400;
    hitEnemy.hitFlash = 1;
    state.mj67.broken[proj.key] = true;
    return { finished: true, hitEnemy: true, msg: `Hurled ${proj.kind} smashed ${hitEnemy.name} for 24 stun damage!` };
  }
  if (proj.y <= 0.1 || !isMerchantsTileWalkable(scene, proj.x, proj.z)) {
    state.mj67.broken[proj.key] = true;
    state.gold += 5;
    return { finished: true, msg: `Hurled ${proj.kind} shattered (+5 Gold).` };
  }
  return { finished: false };
}

export function toggleDive(state: MerchantsState, scene: GeneratedSceneMap, px: number, pz: number): string {
  const inWater = scene.deep.some((d) => Math.hypot(d.x + 0.5 - px, d.z + 0.5 - pz) < 2.2) ||
    scene.shallows.some((s) => Math.hypot(s.x - px, s.z - pz) < 1.9);
  if (!state.story.diving && !inWater) {
    return 'Wade into a Water Basin first before pressing N to Dive.';
  }
  state.story.diving = !state.story.diving;
  if (state.story.diving) {
    state.story.breath = Math.max(8, state.story.breath);
    return 'Diving beneath surface [N] (18s breath — press E at Submerged Reliquary!).';
  }
  state.story.breath = 18;
  return 'Surfaced for air.';
}

export function tickDiveAndExploration(
  state: MerchantsState,
  scene: GeneratedSceneMap,
  px: number,
  pz: number,
  dt: number
): { msg?: string; surfaced?: boolean } {
  if (state.story.diving) {
    const inWater = scene.deep.some((d) => Math.hypot(d.x + 0.5 - px, d.z + 0.5 - pz) < 2.6);
    if (!inWater) {
      state.story.diving = false;
      state.story.breath = 18;
      return { surfaced: true, msg: 'Stepped onto dry bank — surfaced cleanly.' };
    }
    state.story.breath = Math.max(0, state.story.breath - dt);
    if (state.story.breath === 0) {
      state.story.diving = false;
      state.hp = Math.max(10, state.hp - 12);
      state.story.breath = 18;
      return { surfaced: true, msg: 'Out of breath! Surfaced gasping (-12 HP).' };
    }
  } else {
    state.story.breath = Math.min(18, state.story.breath + dt * 4);
  }
  // Auto-pickup nearby drops within 1.8m
  const dropIdx = scene.drops.findIndex((d) => Math.hypot(d.x - px, d.z - pz) < 1.8);
  if (dropIdx >= 0) {
    const d = scene.drops.splice(dropIdx, 1)[0];
    if (d.kind === 'gold') state.gold += d.amount;
    else if (d.kind === 'material' && d.mat) state.materials[d.mat] += d.amount;
    else if (d.kind === 'potion') state.potions += d.amount;
    else if (d.kind === 'arrow') state.ammo += d.amount;
    return { msg: `Picked up ${d.label}!` };
  }
  return {};
}

export function captureNearbyCreature(state: MerchantsState, scene: GeneratedSceneMap, px: number, pz: number): { ok: boolean; msg: string } {
  const hasTool = Boolean(getEquippedGear(state, 'tool'));
  if (!hasTool) {
    return { ok: false, msg: 'Craft & equip a Quest Device [tool] in the Blue Atelier first to capture specimens!' };
  }
  const creature = scene.enemies.find((e) => e.hp > 0 && e.mj65Role === 'capture' && Math.hypot(e.x - px, e.z - pz) < 4.2);
  if (!creature || creature.mj65Capture === undefined) {
    return { ok: false, msg: 'Approach a wild regional specimen before using Capture Net [H].' };
  }
  creature.hp = 0;
  state.mj65.captured[creature.mj65Capture] = true;
  state.story.mj65.triseraCaptures[creature.mj65Capture] = true;
  state.gold += 35;
  state.mj39Reputation += 4;
  const total = state.story.mj65.triseraCaptures.filter(Boolean).length;
  state.lastMsg = `Captured ${MJ65_CAPTURE_NAMES[creature.mj65Capture]} (${total}/12 for Trisera)! +35g`;
  return { ok: true, msg: state.lastMsg };
}

// ----------------------------------------------------------------------------
// Walkability, Objective Waypoint, Dialogue & Real-Time Enemy AI
// ----------------------------------------------------------------------------

export function isMerchantsTileWalkable(scene: GeneratedSceneMap, x: number, z: number): boolean {
  const N = scene.width;
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  if (ix < 1 || iz < 1 || ix >= N - 1 || iz >= N - 1) return false;
  return scene.walls[iz * N + ix] === 0;
}

export function getPrimaryObjectiveCoord(
  state: MerchantsState,
  scene: GeneratedSceneMap
): { x: number; z: number; label: string } | null {
  const steps = getFieldSteps(state);
  const nextStep = steps.find((s) => !s.done);
  const findObj = (type: string) => scene.objects.find((o) => o.type === type);

  if (nextStep) {
    const mapType: Record<string, string> = {
      found: 'mj44Find',
      bought: 'market',
      sold: 'market',
      atelierMade: 'mj40Workshop',
      atelierUpgraded: 'mj40Workshop',
      atelierTool: 'mj40Workshop',
      atelierArmor: 'mj40Workshop',
      atelierCraft: 'mj40Workshop',
      forgeMade: 'mj41Forge',
      forgeUpgraded: 'mj41Forge',
      forgeSword: 'mj41Forge',
      forgeCraft: 'mj41Forge',
      routeRepair: 'mj56Signal',
      routeOpen: 'mj56Signal',
      normal: 'mj44Arena',
      mini: 'mj44Arena',
      level: 'mj44Arena',
      templeVisited: 'doorT',
      rested: 'mj55Camp',
      aeonFound: 'mj55Confluence',
      aeonUsed: 'mj44AeonShrine',
      evidenceA: 'evidenceA',
      evidenceB: 'evidenceB',
      evidence: 'evidence',
      dispatch: 'roadDispatch',
      regionalDelivery: 'broker',
      inspect: 'trainingMarker',
      provisions: 'trainingProvisions',
      harness: 'trainingHarness',
      practiceWeapon: 'trainingWeapon',
      swordHit: 'trainingSwordTarget',
      bowHit: 'trainingBowTarget',
      dungeonBoss: 'mj44DungeonArena',
      waystone: 'falseGlyph',
      key: 'key',
      lever: 'lever',
      plate: 'plate',
      seal: 'seal',
      anchor: 'recordAnchor',
      chest: 'chest',
      amberSocket: 'socketAmber',
      azureSocket: 'socketAzure',
      glyph: 'glyph',
      pedestal: 'pedestal',
      relay: 'relay',
      relic: 'relic',
    };
    const t = mapType[nextStep.event];
    if (t) {
      const obj = findObj(t);
      if (obj) return { x: obj.x, z: obj.z, label: nextStep.name };
    }
    if (nextStep.event === 'roadBrief') {
      const wit = scene.npcs.find((n) => n.role === 'witness');
      if (wit) return { x: wit.x, z: wit.z, label: nextStep.name };
    }
    if (nextStep.event === 'guardian') {
      const boss = scene.enemies.find((e) => e.boss && e.hp > 0);
      if (boss) return { x: boss.x, z: boss.z, label: boss.name };
    }
  }

  if (state.canon.stage === 'chained') {
    const chain = findObj('chain');
    if (chain) return { x: chain.x, z: chain.z, label: 'Break Waystone Chains' };
  }
  if (state.canon.stage === 'rescued' && state.kind !== 'world') {
    const ex = findObj('exit');
    if (ex) return { x: ex.x, z: ex.z, label: 'Escape to Overworld' };
  }
  if (state.canon.stage === 'light') {
    const orb = findObj('lightOrb') || findObj('lightVessel');
    if (orb) return { x: orb.x, z: orb.z, label: orb.label };
  }
  const fallback = findObj('mj54Waygate') || findObj('exit') || findObj('market');
  return fallback ? { x: fallback.x, z: fallback.z, label: fallback.label } : null;
}

export interface MerchantsNpcDialogue {
  speaker: string;
  role: string;
  text: string;
  color: string;
  choices: Array<{ label: string; action: 'close' | 'open_market' | 'open_atelier' | 'open_forge' | 'open_waygate' | 'brief_road' | 'heal' | 'open_inquiry' }>;
}

export function buildNpcDialogue(state: MerchantsState, npc: SceneNpc): MerchantsNpcDialogue {
  const regName = REGIONS[state.chapter];
  if (npc.role === 'trader') {
    return {
      speaker: npc.name.split(' · ')[0],
      role: `${regName} Caravan Merchant`,
      color: npc.tint,
      text: `Fair weights and open roads in ${regName}. We quote ${GOODS[state.chapter]} at ${getTradeQuote(state, state.chapter).buy} gold today, and the Brokerage pays 70 gold upon delivery.`,
      choices: [
        { label: 'Open Regional Market & Supplies', action: 'open_market' },
        { label: 'Ask about Wayfarer destinations', action: 'open_waygate' },
        { label: 'Keep walking', action: 'close' },
      ],
    };
  }
  if (npc.role === 'atelier') {
    return {
      speaker: npc.name.split(' · ')[0],
      role: 'Blue Blendwright Guild Artisan',
      color: npc.tint,
      text: `Every regional caravan outfit, charm, and survey device starts in Blendwright 3D. Shape a vertex, change material, or lathe-profile your armor and press Make at the Atelier bench.`,
      choices: [
        { label: 'Open Blue Blendwright Atelier', action: 'open_atelier' },
        { label: 'Keep walking', action: 'close' },
      ],
    };
  }
  if (npc.role === 'forge') {
    return {
      speaker: npc.name.split(' · ')[0],
      role: 'Orange Blendwright Master Smith',
      color: npc.tint,
      text: `Steel remembers both heat and hammer. Load Ore in the hearth, pump the bellows, move with tongs to the anvil, hammer & quench, then temper your blade blueprint.`,
      choices: [
        { label: 'Open Orange Blendwright Forge', action: 'open_forge' },
        { label: 'Keep walking', action: 'close' },
      ],
    };
  }

  // Road Witness
  if (state.chapter === 0 && state.canon.stage === 'unstarted' && !state.apprentice.roadBrief) {
    state.apprentice.roadBrief = true;
    markFieldStep(state, 'roadBrief', 'Cloister of Seven Glyphs');
    return {
      speaker: npc.name.split(' · ')[0],
      role: 'Willowmere Road Witness',
      color: npc.tint,
      text: 'I saw traders vanish toward the Cloister of Seven Glyphs after the false road sign went up. Gather timber to repair our Road Signal Winch, inspect Temple I, and attune Aurelia before crossing Velisport.',
      choices: [
        { label: 'Consult 60-Scene Atlas & Travel', action: 'open_waygate' },
        { label: 'Patch wounds at camp rate (+20 HP)', action: 'heal' },
        { label: 'Understood', action: 'close' },
      ],
    };
  }
  if (state.chapter === 7) {
    return {
      speaker: npc.name.split(' · ')[0],
      role: 'Duskmarket Inquiry Clerk',
      color: npc.tint,
      text: getInquiryGoal(state.mj73),
      choices: [
        { label: 'Open Honest Measure Inquiry', action: 'open_inquiry' },
        { label: 'Consult 60-Scene Atlas', action: 'open_waygate' },
        { label: 'Close', action: 'close' },
      ],
    };
  }
  return {
    speaker: npc.name.split(' · ')[0],
    role: `${regName} Road Witness`,
    color: npc.tint,
    text: `${MJ_DISPATCHES[state.chapter][0]}: ${MJ_DISPATCHES[state.chapter][1]} Reconcile the sealed trade account and witness stand in the courtyard, or open the Wayfarer Arch for distant regions.`,
    choices: [
      { label: 'Open Wayfarer Destination Arch', action: 'open_waygate' },
      { label: 'Field dressing (+20 HP)', action: 'heal' },
      { label: 'Keep walking', action: 'close' },
    ],
  };
}

export interface EnemyTickResult {
  playerDamaged: number;
  koRespawn: boolean;
  msg?: string;
}

export function tickMerchantsEnemies(
  state: MerchantsState,
  scene: GeneratedSceneMap,
  px: number,
  pz: number,
  dt: number,
  now: number,
  guarding = false
): EnemyTickResult {
  const res: EnemyTickResult = { playerDamaged: 0, koRespawn: false };
  // Passive stamina & Aeon charge recovery
  state.stamina = Math.min(100, state.stamina + dt * 24);
  if (state.aeons.active >= 0 && state.aeons.until && now > state.aeons.until) {
    state.aeons.active = -1;
  }

  for (const e of scene.enemies) {
    if (e.hp <= 0) continue;
    if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt * 3.5);
    if (e.stunUntil > now) continue;

    const dx = px - e.x;
    const dz = pz - e.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 13.5) {
      e.warnUntil = 0;
      continue;
    }

    // Windup telegraph resolution
    if (e.warnUntil > 0) {
      if (now >= e.warnUntil) {
        e.warnUntil = 0;
        e.lastAttackAt = now;
        const hitDist = e.warnMode === 'shockwave' ? e.range + 0.6 : e.range + 0.35;
        if (dist <= hitDist) {
          const armor = getEquippedGear(state, 'armor');
          const defense = Math.floor(((armor?.power || 4) + (armor?.rank || 0) * 3) / 3);
          const mult = guarding ? 0.3 : state.canon.form === 'veil' ? 0.75 : 1.0;
          const raw = Math.max(2, Math.round((e.damage - defense) * mult));
          state.hp = Math.max(0, state.hp - raw);
          res.playerDamaged += raw;
          res.msg = guarding
            ? `Guarded ${e.name}'s ${e.warnMode} (${raw} chip dmg).`
            : `${e.name} hit you for ${raw} dmg!`;
          if (state.hp === 0) {
            state.hp = Math.max(45, Math.round(state.maxHp * 0.65));
            state.stamina = 100;
            res.koRespawn = true;
            res.msg = 'Knocked out on the road — Personal Guide pulled you back to the courtyard square!';
            return res;
          }
        }
      }
      continue;
    }

    // Trigger windup when in range and cooldown elapsed
    if (dist <= e.range && now - e.lastAttackAt >= (e.boss ? 2100 : 1850)) {
      e.warnStartedAt = now;
      e.warnUntil = now + (e.boss ? 720 : 580);
      e.aimX = px;
      e.aimZ = pz;
      continue;
    }

    // Approach movement (or kiting if ranged & too close)
    const isKiter = ['scout', 'wraith', 'automaton', 'sentinel', 'specter'].includes(e.kind);
    const moveDir = isKiter && dist < 3.1 ? -1 : dist > Math.max(1.3, e.range * 0.78) ? 1 : 0;
    if (moveDir !== 0 && dist > 0.05) {
      const step = e.speed * dt * moveDir;
      const nx = e.x + (dx / dist) * step;
      const nz = e.z + (dz / dist) * step;
      if (isMerchantsTileWalkable(scene, nx, e.z)) e.x = nx;
      if (isMerchantsTileWalkable(scene, e.x, nz)) e.z = nz;
    }
  }

  return res;
}

export interface ActiveMjPuzzle {
  objId: string;
  title: string;
  element: string;
  prompt: string;
  steps: [string, string, string];
  order: number[];
  entered: number[];
  kind: 'seal' | 'glyph' | 'recordAnchor';
}

const MJ_ELEMENT_CIPHERS: Array<{ prompt: string; steps: [string, string, string] }> = [
  { prompt: 'Trace the living sap from root through reed to blossom.', steps: ['Root Stone', 'Reed Conduit', 'Bloom Crest'] },
  { prompt: 'Anchor the basalt base before locking the keystone lintel.', steps: ['Base Plinth', 'Arch Pillar', 'Keystone Cap'] },
  { prompt: 'Channel the spark across copper wire to the storm prism.', steps: ['Copper Lug', 'Arc Coil', 'Storm Prism'] },
  { prompt: 'Open the leeward vane first so the high flute rings true.', steps: ['Leeward Vane', 'Draft Channel', 'Resonance Flute'] },
  { prompt: 'Set the frost latch, chill the mirror, then seal the vault.', steps: ['Frost Latch', 'Mirror Pane', 'Rime Seal'] },
  { prompt: 'Fill the upper basin before releasing the sluice gate.', steps: ['Upper Basin', 'Weir Notch', 'Sluice Gate'] },
  { prompt: 'Kindle the wick, fan the bellows, and ignite the brazier.', steps: ['Oil Wick', 'Hearth Bellows', 'Crown Brazier'] },
  { prompt: 'Align east prism to zenith lens and focus the golden beam.', steps: ['East Prism', 'Zenith Lens', 'Sun Focus'] },
  { prompt: 'Mute the ward chime, slip the dusk pin, and unbind the lock.', steps: ['Mute Chime', 'Dusk Pin', 'Unbind Lock'] },
];

export function createMjCipherPuzzle(state: MerchantsState, obj: SceneObject): ActiveMjPuzzle {
  const elIdx = state.chapter % RR_ELEMENTS.length;
  const spec = MJ_ELEMENT_CIPHERS[elIdx];
  const kind: ActiveMjPuzzle['kind'] =
    obj.type === 'glyph' ? 'glyph' : obj.type === 'recordAnchor' ? 'recordAnchor' : 'seal';
  return {
    objId: obj.id,
    title: obj.label,
    element: RR_ELEMENTS[elIdx],
    prompt: spec.prompt,
    steps: spec.steps,
    order: [2, 0, 1],
    entered: [],
    kind,
  };
}

export function stepMjCipherPuzzle(
  state: MerchantsState,
  scene: GeneratedSceneMap,
  puzzle: ActiveMjPuzzle,
  stepIdx: number
): { status: 'step' | 'mismatch' | 'solved'; message: string } {
  const expected = puzzle.entered.length;
  if (stepIdx !== expected) {
    puzzle.entered = [];
    return {
      status: 'mismatch',
      message: `Cipher misalignment! Begin with "${puzzle.steps[0]}".`,
    };
  }
  puzzle.entered.push(stepIdx);
  if (puzzle.entered.length >= puzzle.steps.length) {
    const obj = scene.objects.find((o) => o.id === puzzle.objId);
    const out = obj ? interactWithObject(state, scene, obj) : { kind: 'message', msg: `${puzzle.title} unsealed!` };
    state.gold += 18;
    state.lastMsg = `${out.msg} (+18g Cipher Bonus)`;
    return { status: 'solved', message: state.lastMsg };
  }
  return {
    status: 'step',
    message: `Aligned ${puzzle.steps[stepIdx]} (${puzzle.entered.length}/${puzzle.steps.length}).`,
  };
}

// ---- bw68 Blendwright CAD Helpers (Edges, Selection, Mirror, Merge, Precision) ----

export function bw68Edges(o: BwMeshObject): Array<[number, number]> {
  const map = new Map<string, [number, number]>();
  for (const f of o.mesh.f) {
    for (let k = 0; k < f.length; k++) {
      const a = f[k];
      const b = f[(k + 1) % f.length];
      const key = a < b ? `${a}:${b}` : `${b}:${a}`;
      if (!map.has(key)) map.set(key, [a, b]);
    }
  }
  return [...map.values()];
}

export function bw68SelectedVertices(p: BwProject, o: BwMeshObject): number[] {
  if (p.mode !== 'edit') return [];
  if (p.selectMode === 'face') {
    const fi = clamp(p.face, 0, Math.max(0, o.mesh.f.length - 1));
    return [...new Set(o.mesh.f[fi] || [])];
  }
  if (p.selectMode === 'edge') {
    const edges = bw68Edges(o);
    if (edges.length === 0) return [clamp(p.vertex, 0, Math.max(0, o.mesh.v.length - 1))];
    const ei = clamp(p.edge || 0, 0, edges.length - 1);
    return [...edges[ei]];
  }
  return [clamp(p.vertex, 0, Math.max(0, o.mesh.v.length - 1))];
}

export function bw68Mirror(o: BwMeshObject): { ok: boolean; msg: string } {
  const m = o.mesh;
  const n = m.v.length;
  if (n * 2 > 1600 || m.f.length * 2 > 2400) {
    return { ok: false, msg: 'Mirror exceeds the current mesh density limit.' };
  }
  for (let i = 0; i < n; i++) {
    m.v.push([-m.v[i][0], m.v[i][1], m.v[i][2]]);
  }
  const origFaces = m.f.slice();
  for (const [a, b, c] of origFaces) {
    m.f.push([n + a, n + c, n + b]);
  }
  return { ok: true, msg: `Mirrored ${o.name} vertices & inverted winding faces (${m.v.length}v).` };
}

export function bw68Merge(o: BwMeshObject): { ok: boolean; msg: string; removedVerts: number } {
  const m = o.mesh;
  const before = m.v.length;
  const map = new Map<string, number>();
  const idxMap: number[] = [];
  const nextVerts: number[][] = [];
  m.v.forEach((pt, i) => {
    const key = pt.map((x) => Math.round(x * 1000)).join(':');
    let j = map.get(key);
    if (j === undefined) {
      j = nextVerts.length;
      map.set(key, j);
      nextVerts.push(pt);
    }
    idxMap[i] = j;
  });
  m.f = m.f.map((f) => f.map((i) => idxMap[i])).filter((f) => new Set(f).size === 3);
  m.v = nextVerts;
  const removedVerts = Math.max(0, before - m.v.length);
  return {
    ok: true,
    msg: `Merged duplicate vertices on ${o.name} (removed ${removedVerts}, now ${m.v.length}v).`,
    removedVerts,
  };
}

export function bw68Precision(
  state: MerchantsState,
  kind: WorkshopKind,
  operation: 'move' | 'rotate' | 'scale',
  axis: 'x' | 'y' | 'z' | 'xyz',
  amount: number
): { ok: boolean; msg: string } {
  const p = getBwProject(state, kind);
  const o = p.objects[p.selected];
  if (!o || !Number.isFinite(amount) || Math.abs(amount) > 3600) {
    return { ok: false, msg: 'Invalid precision transform operand.' };
  }
  const k = axis === 'xyz' ? -1 : 'xyz'.indexOf(axis);
  const axes = k < 0 ? [0, 1, 2] : [k];
  const step = operation === 'rotate' ? (amount * Math.PI) / 180 : amount;
  if (operation === 'move') {
    if (p.mode === 'edit') {
      const sel = bw68SelectedVertices(p, o);
      for (const vi of sel) {
        if (!o.mesh.v[vi]) continue;
        for (const ax of axes) o.mesh.v[vi][ax] += step;
      }
      recordBwEdit(p, o, 'shape');
    } else {
      for (const ax of axes) o.pos[ax] = clamp(o.pos[ax] + step, -8, 8);
      recordBwEdit(p, o, 'shape');
    }
    return { ok: true, msg: `Moved ${o.name} ${axis.toUpperCase()} by ${amount}.` };
  }
  if (operation === 'rotate') {
    o.rot = (o.rot + step) % (Math.PI * 2);
    recordBwEdit(p, o, 'shape');
    return { ok: true, msg: `Rotated ${o.name} by ${amount}°.` };
  }
  const mult = Math.max(0.2, Math.min(3.0, amount));
  o.scale = clamp(o.scale * mult, 0.2, 3.5);
  recordBwEdit(p, o, 'shape');
  return { ok: true, msg: `Scaled ${o.name} ×${mult.toFixed(2)}.` };
}

// ---- Fairy Guide & Live Field Trial Summary ----

export interface FairyGuideSummary {
  spiritName: string;
  spiritColor: string;
  lessonTitle: string;
  lessonAdvice: string;
  doneCount: number;
  totalCount: number;
  pct: number;
  currentTrialName: string;
  currentTrialHow: string;
}

export function getFairyGuideLessonAndTrial(state: MerchantsState): FairyGuideSummary {
  const info = getActiveSpiritInfo(state);
  const steps = getFieldSteps(state);
  const doneCount = steps.filter((s) => s.done).length;
  const totalCount = Math.max(1, steps.length);
  const pct = Math.round((doneCount / totalCount) * 100);
  const nextStep = steps.find((s) => !s.done);
  const tup = getSceneTuple(state.chapter, state.kind, state.site);
  const lessonTitle =
    info.phase === 'fairy'
      ? `${info.name} · Apprentice Guide`
      : `${info.name} · Regional Spirit Guide`;
  const lessonAdvice = nextStep
    ? `${nextStep.name}: ${nextStep.how}`
    : `All ${tup[0]} trials verified! Follow Wayfarer Arch or Atlas [M] for the next commission.`;
  return {
    spiritName: info.name,
    spiritColor: info.color,
    lessonTitle,
    lessonAdvice,
    doneCount,
    totalCount,
    pct,
    currentTrialName: nextStep ? nextStep.name : 'Province Trial Complete',
    currentTrialHow: nextStep ? nextStep.how : 'Claim scene commission or step through the Wayfarer Arch.',
  };
}

// ---- mj39 Scene Commission Status & Claiming ----

export interface Mj39ContractStatus {
  sceneKey: string;
  contractTitle: string;
  cargoItem: string;
  visited: boolean;
  claimed: boolean;
  eligible: boolean;
  collected: number;
  required: number;
  base: boolean;
  goldReward: number;
  repReward: number;
}

export function getMj39ContractStatus(
  state: MerchantsState,
  chapter = state.chapter,
  kind = state.kind,
  site = state.site
): Mj39ContractStatus {
  const key = sceneId(chapter, kind, site);
  const survey = state.mj39Survey[key] || {};
  const p = state.progress[key] || {};
  const base = kind === 'world' ? Boolean(p.evidence && p.roadDispatch) : Boolean(p.complete && (kind === 'temple' || p.anchorRestored));
  const d = getSceneTuple(chapter, kind, site);
  const required = d[8];
  const cargoMap = state.mj39Cargo[key] || {};
  const collected = Object.keys(cargoMap).filter((k) => Boolean(cargoMap[k])).length;
  return {
    sceneKey: key,
    contractTitle: d[6],
    cargoItem: d[7],
    visited: Boolean(survey.visited),
    claimed: Boolean(survey.claimed),
    eligible: base && collected >= required,
    collected,
    required,
    base,
    goldReward: d[9],
    repReward: d[10],
  };
}

export function claimMj39ContractReward(
  state: MerchantsState,
  chapter = state.chapter,
  kind = state.kind,
  site = state.site
): { ok: boolean; msg: string } {
  const st = getMj39ContractStatus(state, chapter, kind, site);
  if (st.claimed) {
    return { ok: false, msg: `Commission "${st.contractTitle}" already paid.` };
  }
  if (!st.eligible) {
    return {
      ok: false,
      msg: `Collect ${st.collected}/${st.required} ${st.cargoItem} and finish scene evidence/seal first.`,
    };
  }
  state.mj39Survey[st.sceneKey] = { ...(state.mj39Survey[st.sceneKey] || {}), visited: true, claimed: true };
  state.gold += st.goldReward;
  state.mj39Reputation += st.repReward;
  state.lastMsg = `Charter Paid: "${st.contractTitle}" (+${st.goldReward}g, +${st.repReward} Rep)!`;
  return { ok: true, msg: state.lastMsg };
}


