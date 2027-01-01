/**
 * Organic in-world integration of Hyrule-inspired item acquisition AND Werkkzeug
 * procedural geometry/textures directly inside Redstone Lab's built-in game
 * (both Overworld at Y = 1 and Underworld at Y = -11).
 *
 * - NO kiosk plazas, NO floating label sprites, NO separate Rupee pouch.
 * - Werkkzeug procedural albedo + Sobel normal maps dress real game architecture
 *   (Underworld cavern walls/floors, grates, Overworld ruins, chests, crates, barrels).
 * - Curved procedural arches (createProceduralCorridor + applyMeshBend/Twist) form
 *   natural stone ruin arches in the Overworld and cavern vault ribs in the Underworld.
 * - Every loot prop is scattered organically into the world and directly grants/uses
 *   real Minecraft/Redstone Lab survival inventory items, health, hunger, XP & quests.
 */

import * as THREE from 'three';
import {
  DEMO_MACRO_SCORES,
  WERKKZEUG_PRESETS,
  applyMeshBend,
  applyMeshTwist,
  createProceduralCorridor,
  evaluateProceduralRecipe,
  midiToHz,
} from './proceduralOperatorEngine';
import {
  WORLD_LOOT_META,
  applyWorldLootToSurvivalPlayer,
  formatLootSummary,
  type WorldLootDropItem,
  type WorldLootKind,
  type WorldLootRealm,
} from './worldLootDrops';
import type { MinecraftWorldState } from './minecraftSimulator';
import {
  computeCalibratedRespawnSec,
  createDefaultPacingConfig,
  getNarrativeProfileForGenre,
  type GenreEconomyId,
  type NarrativeArchitecture,
  type ProgressionPacingConfig,
} from './progressionPacingEngine';

export interface WerkkzeugTexturePair {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
}

export interface WerkkzeugSurfaceSet {
  stoneAshlar: WerkkzeugTexturePair;
  concreteWall: WerkkzeugTexturePair;
  woodGrain: WerkkzeugTexturePair;
  sewerGrate: WerkkzeugTexturePair;
  circuitPanel: WerkkzeugTexturePair;
}

export interface WorldStationInstance {
  id: string;
  realm: WorldLootRealm;
  kind: WorldLootKind;
  prompt: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  group: THREE.Group;
  lidPivot?: THREE.Object3D;
  targetOpenAngle?: number;
  spinner?: THREE.Object3D;
  pulseMesh?: THREE.Object3D;
  respawnTimer?: number;
  broken?: boolean;
  bodyMesh?: THREE.Object3D;
}

export interface WorldStationEventPayload {
  stationId: string;
  realm: WorldLootRealm;
  kind: WorldLootKind;
  ok: boolean;
  headline: string;
  detail: string;
  summary: string;
  itemsGranted: WorldLootDropItem[];
  usedItems: WorldLootDropItem[];
  colorHex: string;
  x: number;
  y: number;
  z: number;
}

let sharedAudioCtx: AudioContext | null = null;
let sharedSynthTimer: number | null = null;
let sharedSynthEnabled = false;
const SYNTH_SCORE_INDEX = 0;

export function stopWorldMacroSynth(): void {
  if (sharedSynthTimer !== null) {
    window.clearInterval(sharedSynthTimer);
    sharedSynthTimer = null;
  }
  sharedSynthEnabled = false;
}

/**
 * Quiet optional ambient soundtrack driven by Redstone Lab's existing Audio button
 * (no speaker kiosk inside the 3D scene).
 */
export function setAmbientMacroSynthEnabled(enabled: boolean): void {
  if (!enabled) {
    stopWorldMacroSynth();
    return;
  }
  if (sharedSynthEnabled && sharedSynthTimer !== null) return;
  const score = DEMO_MACRO_SCORES[SYNTH_SCORE_INDEX];
  if (!score) return;

  const AudioCtor =
    window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return;
  if (!sharedAudioCtx) sharedAudioCtx = new AudioCtor();
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume();
  }

  sharedSynthEnabled = true;
  const stepMs = 60_000 / Math.max(60, score.bpm) / 4;
  let step = 0;
  const playStep = () => {
    if (!sharedAudioCtx || !sharedSynthEnabled) return;
    const now = sharedAudioCtx.currentTime;
    const durBase = (stepMs / 1000) * 0.9;
    for (const ev of score.events) {
      if (ev.step !== step) continue;
      const osc = sharedAudioCtx.createOscillator();
      const gain = sharedAudioCtx.createGain();
      const filter = sharedAudioCtx.createBiquadFilter();
      osc.type = ev.wave;
      osc.frequency.setValueAtTime(midiToHz(ev.midi), now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(ev.midi < 48 ? 360 : 1400, now);
      const dur = Math.max(0.06, ev.durSteps * durBase);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(ev.vel * 0.032, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(sharedAudioCtx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }
    step = (step + 1) % score.loopSteps;
  };
  playStep();
  sharedSynthTimer = window.setInterval(playStep, stepMs);
}

function rgbaToCanvas(rgba: Uint8ClampedArray, size: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(size, size);
    img.data.set(rgba);
    ctx.putImageData(img, 0, 0);
  }
  return c;
}

function buildTexturePair(presetId: string, repeatX = 1, repeatY = 1, size = 64): WerkkzeugTexturePair {
  const preset = WERKKZEUG_PRESETS.find((p) => p.id === presetId) ?? WERKKZEUG_PRESETS[0];
  const evalRes = evaluateProceduralRecipe(preset, size);
  const map = new THREE.CanvasTexture(rgbaToCanvas(evalRes.rgba, size));
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);

  const normalMap = new THREE.CanvasTexture(rgbaToCanvas(evalRes.normalRgba, size));
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(repeatX, repeatY);

  return { map, normalMap };
}

function buildChest(
  woodPair: WerkkzeugTexturePair,
  accentPair: WerkkzeugTexturePair | null,
  bodyTint: number,
  trimHex: number,
  glowHex?: number
): { group: THREE.Group; lidPivot: THREE.Object3D } {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color: bodyTint,
    map: accentPair ? accentPair.map : woodPair.map,
    normalMap: accentPair ? accentPair.normalMap : woodPair.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.68,
    metalness: accentPair ? 0.35 : 0.08,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: trimHex,
    roughness: 0.34,
    metalness: 0.72,
    emissive: glowHex ?? 0x000000,
    emissiveIntensity: glowHex ? 0.42 : 0,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.52, 0.64), baseMat);
  body.position.y = 0.26;
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.08), trimMat);
  lock.position.set(0, 0.42, 0.34);

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.52, -0.32);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.24, 0.66), baseMat);
  lid.position.set(0, 0.12, 0.32);
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.97, 0.06, 0.69), trimMat);
  band.position.set(0, 0.22, 0.32);
  lidPivot.add(lid, band);

  g.add(body, lock, lidPivot);
  return { group: g, lidPivot };
}

function buildCurvedStoneArchGeometry(length: number, width: number, height: number, bendRad: number, twistRad = 0): THREE.BufferGeometry {
  const base = createProceduralCorridor(length, width, height, 10);
  const bent = twistRad !== 0 ? applyMeshTwist(applyMeshBend(base, bendRad), twistRad) : applyMeshBend(base, bendRad);
  // Keep left wall, ceiling, and right wall (skip bottom floor face s=0 so player walks cleanly through)
  const archIndices: number[] = [];
  for (let i = 0; i < bent.indices.length; i += 24) {
    // 4 sides * 2 tris * 3 indices = 24 indices per segment; indices 0..5 are floor (s=0)
    for (let j = 6; j < 24 && i + j < bent.indices.length; j += 1) {
      archIndices.push(bent.indices[i + j]);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(bent.vertices, 3));
  geo.setIndex(archIndices);
  geo.computeVertexNormals();
  // Assign clean planar/box-projected UVs so procedural ashlar texture tiles along the arch
  const pos = geo.getAttribute('position');
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    uvs[i * 2] = (px + pz) * 0.42;
    uvs[i * 2 + 1] = (py + pz * 0.25) * 0.42;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geo;
}

export class WorldStationsManager {
  public readonly root = new THREE.Group();
  public stations: WorldStationInstance[] = [];
  private surfaces: WerkkzeugSurfaceSet | null = null;
  private built = false;
  private pacingConfig: ProgressionPacingConfig = createDefaultPacingConfig('open_world_action');

  constructor() {
    this.root.name = 'Organic_World_Loot_And_Procedural_Architecture';
  }

  public setPacingEconomy(genre: GenreEconomyId): ProgressionPacingConfig {
    this.pacingConfig = createDefaultPacingConfig(genre);
    return this.pacingConfig;
  }

  public setPacingConfig(config: ProgressionPacingConfig): void {
    this.pacingConfig = { ...config };
  }

  public getPacingConfig(): ProgressionPacingConfig {
    return { ...this.pacingConfig };
  }

  public getActiveNarrativeSummary(): {
    architecture: NarrativeArchitecture;
    poiIntervalSec: number;
    poiSpacingM: number;
    cutsceneIntervalMin: number;
    bossIntervalMin: number;
  } {
    const narr = getNarrativeProfileForGenre(this.pacingConfig.genre);
    return {
      architecture: narr.architecture,
      poiIntervalSec: narr.poiTravelIntervalSec.target,
      poiSpacingM: narr.poiSpacingM.target,
      cutsceneIntervalMin: narr.cutsceneIntervalMin.target,
      bossIntervalMin: narr.setPieceBossIntervalMin.target,
    };
  }

  public getWerkkzeugSurfaces(): WerkkzeugSurfaceSet {
    if (!this.surfaces) {
      this.surfaces = {
        stoneAshlar: buildTexturePair('stone_ashlar', 1, 1, 64),
        concreteWall: buildTexturePair('concrete_wall', 6, 4, 64),
        woodGrain: buildTexturePair('wood_grain', 1, 1, 64),
        sewerGrate: buildTexturePair('glyph_sewer_grate', 1, 1, 64),
        circuitPanel: buildTexturePair('cyber_circuit_panel', 1, 1, 64),
      };
    }
    return this.surfaces;
  }

  public buildAll(): void {
    if (this.built) return;
    this.built = true;
    const surfaces = this.getWerkkzeugSurfaces();

    // ------------------------------------------------------------------
    // 1. REAL WERKZEUUG PROCEDURAL ARCHITECTURE (Curved stone arches & ruins)
    //    Blends naturally into the terrain — zero labels, zero wireframes.
    // ------------------------------------------------------------------
    this.buildNaturalRuinArch(
      surfaces.stoneAshlar,
      -9.8,
      1.0,
      3.8,
      Math.PI * 0.14,
      3.8,
      2.6,
      2.8,
      Math.PI * 0.26,
      0.08,
      0x7c8a82
    );
    this.buildNaturalRuinArch(
      surfaces.stoneAshlar,
      10.6,
      1.0,
      5.2,
      -Math.PI * 0.32,
      3.4,
      2.4,
      2.6,
      Math.PI * 0.22,
      0,
      0x75837d
    );

    // Subtle cavern stone drain grates embedded flush in the Underworld hub floor
    const grateMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      map: surfaces.sewerGrate.map,
      normalMap: surfaces.sewerGrate.normalMap,
      normalScale: new THREE.Vector2(1.0, 1.0),
      roughness: 0.45,
      metalness: 0.65,
    });
    const grateCoords: Array<[number, number]> = [
      [0.5, -2.5],
      [6.5, -2.5],
      [11.5, -2.5],
    ];
    for (const [gx, gz] of grateCoords) {
      const grate = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.04, 1.4), grateMat);
      grate.position.set(gx, -10.98, gz);
      this.root.add(grate);
    }

    // ------------------------------------------------------------------
    // 2. ORGANIC OVERWORLD LOOT PROPS (Y = 1.0)
    //    Naturally scattered across meadows, ruins, trees, shore & trails
    //    (clear of center Redstone circuit, RABBIT_HOLE (7,-2), BED_HOLE (-7,-4)).
    // ------------------------------------------------------------------
    this.addRealmProps('overworld', 1.0, [
      { kind: 'standard_chest', x: -10.2, z: 4.1, rotY: 0.4 },
      { kind: 'wooden_crate', x: -11.4, z: 3.1, rotY: 0.15 },
      { kind: 'clay_pot', x: -8.9, z: 5.2, rotY: 0 },
      { kind: 'tall_grass', x: -6.4, z: 6.8, rotY: 0.2 },
      { kind: 'dig_spot', x: -4.2, z: 7.4, rotY: 0 },
      { kind: 'campfire_pot', x: -1.8, z: 7.9, rotY: 0.3 },
      { kind: 'supply_barrel', x: -2.8, z: 7.1, rotY: 0.7 },
      { kind: 'standard_chest', x: 1.9, z: 8.6, rotY: Math.PI },
      { kind: 'trade_post', x: 4.6, z: 6.2, rotY: -0.4 },
      { kind: 'traveling_cart', x: 8.1, z: 6.8, rotY: -0.8 },
      { kind: 'locked_chest', x: 10.9, z: 4.7, rotY: -1.1 },
      { kind: 'forge_anvil', x: 11.8, z: 2.3, rotY: -1.4 },
      { kind: 'ice_cache', x: -12.6, z: -2.8, rotY: 0.5 },
      { kind: 'shrine_relic', x: -11.2, z: -6.6, rotY: 0.25 },
      { kind: 'wild_mushroom', x: -8.6, z: -6.9, rotY: 0 },
      { kind: 'tall_grass', x: -3.4, z: -6.8, rotY: 1.1 },
      { kind: 'puzzle_chest', x: 1.2, z: -7.5, rotY: 0 },
      { kind: 'clay_pot', x: 9.8, z: -5.2, rotY: 0.6 },
      { kind: 'wild_mushroom', x: 12.2, z: -4.4, rotY: 0 },
      { kind: 'dig_spot', x: 5.8, z: 8.9, rotY: 0 },
      { kind: 'wooden_crate', x: 9.4, z: 1.6, rotY: 0.45 },
      { kind: 'clay_pot', x: -5.8, z: -5.6, rotY: 0 },
      // Organic FFX-inspired combat, exploration, NPC & minigame props (Overworld)
      { kind: 'albhed_chest', x: -12.8, z: 1.4, rotY: 0.9 },
      { kind: 'field_primer', x: -7.8, z: 1.8, rotY: 0.3 },
      { kind: 'butterfly_cluster', x: -5.2, z: 8.8, rotY: 0 },
      { kind: 'lightning_rod', x: 12.6, z: -1.8, rotY: 0.2 },
      { kind: 'cactuar_totem', x: 13.4, z: 5.6, rotY: -0.6 },
      { kind: 'overkill_drop', x: -11.4, z: -3.8, rotY: 0.5 },
      { kind: 'steal_cache', x: 6.4, z: -7.6, rotY: -0.3 },
      { kind: 'bribe_tribute', x: 4.2, z: 9.2, rotY: Math.PI },
      { kind: 'distill_node', x: -1.6, z: -8.6, rotY: 0 },
      { kind: 'magic_urn', x: -8.8, z: -2.4, rotY: 0.7 },
      { kind: 'mimic_chest', x: 11.4, z: -7.2, rotY: -2.1 },
      { kind: 'destruction_sphere', x: -13.6, z: -5.4, rotY: 0.4 },
      { kind: 'airship_beacon', x: 13.6, z: -6.4, rotY: -1.2 },
      { kind: 'npc_gift', x: 0.2, z: 7.4, rotY: 0.2 },
      { kind: 'merchant_patron', x: 9.6, z: 5.9, rotY: -0.9 },
      { kind: 'arena_conquest', x: -12.4, z: 6.8, rotY: 0.8 },
      { kind: 'aeon_duel_pedestal', x: 8.4, z: -8.4, rotY: -0.5 },
      // Additional 3D Zelda exploration, commerce, quest & crafting props (Overworld)
      { kind: 'ore_vein', x: -14.2, z: -1.4, rotY: 0.4 },
      { kind: 'sunken_chest', x: 14.6, z: 2.8, rotY: -0.9 },
      { kind: 'goddess_cube', x: -14.8, z: 4.8, rotY: 0.2 },
      { kind: 'korok_pinwheel', x: -7.4, z: -8.8, rotY: 0.6 },
      { kind: 'boss_reliquary', x: 2.8, z: -9.8, rotY: 0 },
      { kind: 'bargainer_statue', x: -14.4, z: -8.2, rotY: 0.7 },
      { kind: 'auction_block', x: 6.8, z: 7.4, rotY: -0.5 },
      { kind: 'great_fairy', x: -4.2, z: 10.6, rotY: 0 },
      { kind: 'mail_postbox', x: 1.6, z: 6.2, rotY: -0.2 },
      { kind: 'archery_target', x: 14.8, z: -3.2, rotY: -Math.PI * 0.5 },
      { kind: 'zonai_dispenser', x: 12.8, z: 8.2, rotY: -1.0 },
      { kind: 'legacy_bottle', x: 8.2, z: 10.4, rotY: 0.3 },
      // Additional Final Fantasy X memory, village, Blitzball, Chocobo, Omega Ruins & Wantz props (Overworld)
      { kind: 'jecht_sphere', x: -10.8, z: -9.0, rotY: 0.35 },
      { kind: 'village_hound', x: 3.2, z: 5.4, rotY: -0.6 },
      { kind: 'blitz_trophy', x: -1.2, z: 11.4, rotY: 0 },
      { kind: 'chocobo_gate', x: 15.6, z: 6.4, rotY: -1.2 },
      { kind: 'omega_chest', x: 15.4, z: -7.8, rotY: -2.2 },
      { kind: 'wantz_pack', x: 11.4, z: 9.8, rotY: -0.8 },
      // Additional Wartune campaign, blitz, raid, synthesis, salvage, farm & bounty props (Overworld)
      { kind: 'campaign_card', x: -16.2, z: -3.2, rotY: 0.4 },
      { kind: 'blitz_hourglass', x: -16.2, z: 2.2, rotY: 0.6 },
      { kind: 'titan_obelisk', x: 16.4, z: -1.8, rotY: -0.5 },
      { kind: 'crypt_brazier', x: -15.8, z: -6.8, rotY: 0.3 },
      { kind: 'mystery_wheel', x: 16.2, z: 4.2, rotY: -0.9 },
      { kind: 'guild_ledger', x: 5.2, z: 11.4, rotY: Math.PI },
      { kind: 'synthesis_crucible', x: 13.8, z: 2.0, rotY: -1.2 },
      { kind: 'gem_converter', x: -13.8, z: 8.8, rotY: 0.8 },
      { kind: 'salvage_grinder', x: 14.4, z: 9.8, rotY: -1.0 },
      { kind: 'ancient_tree', x: -7.8, z: 10.6, rotY: 0.2 },
      { kind: 'mineral_cart', x: -11.6, z: 10.4, rotY: 0.5 },
      { kind: 'bounty_board', x: 2.6, z: 11.6, rotY: Math.PI },
      // Additional League of Angels PvE, guild, tavern, minigame & event props (Overworld)
      { kind: 'erebus_rift', x: -17.4, z: -5.2, rotY: 0.4 },
      { kind: 'zodiac_altar', x: -17.6, z: 0.2, rotY: 0.2 },
      { kind: 'eternal_spire', x: 17.8, z: -4.4, rotY: -0.6 },
      { kind: 'elemental_shrine', x: 17.8, z: 1.6, rotY: -0.8 },
      { kind: 'twilight_banner', x: 17.4, z: 7.4, rotY: -1.1 },
      { kind: 'angel_tavern', x: -15.4, z: 10.6, rotY: 0.7 },
      { kind: 'gemology_board', x: -10.0, z: 12.2, rotY: 0.3 },
      { kind: 'alchemy_alembic', x: -4.6, z: 12.6, rotY: 0.1 },
      { kind: 'angel_quiz', x: 0.4, z: 12.8, rotY: Math.PI },
      { kind: 'tycoon_vault', x: 8.6, z: 12.4, rotY: -0.5 },
      { kind: 'prismatic_wheel', x: 13.6, z: 11.8, rotY: -0.9 },
      { kind: 'djinni_lamp', x: -16.8, z: 6.4, rotY: 0.5 },
      // Additional authentic Minecraft gathering, crafting, bartering & generator props (Overworld)
      { kind: 'suspicious_sand', x: -18.8, z: -2.2, rotY: 0.3 },
      { kind: 'fishing_pier', x: 15.8, z: 0.4, rotY: -Math.PI * 0.5 },
      { kind: 'bee_nest', x: -11.2, z: 12.8, rotY: 0.2 },
      { kind: 'composter_bin', x: -7.2, z: 12.8, rotY: 0.4 },
      { kind: 'brewing_stand', x: -2.4, z: 13.0, rotY: 0 },
      { kind: 'smithing_table', x: 14.8, z: 5.2, rotY: -1.1 },
      { kind: 'stonecutter_saw', x: 15.6, z: 11.4, rotY: -0.9 },
      { kind: 'piglin_barter', x: -18.4, z: -7.6, rotY: 0.5 },
      { kind: 'trial_spawner', x: 18.4, z: -6.8, rotY: -2.2 },
      { kind: 'dripstone_cauldron', x: -18.2, z: 3.4, rotY: 0.6 },
      { kind: 'sniffer_nest', x: 6.8, z: 13.6, rotY: -0.4 },
      { kind: 'item_display', x: 11.2, z: 13.4, rotY: -0.8 },
      // Additional Roblox account-wide & in-experience loot props (Overworld)
      { kind: 'marketplace_rack', x: -19.8, z: -0.2, rotY: 0.3 },
      { kind: 'free_ugc_plinth', x: -19.6, z: 5.2, rotY: 0.5 },
      { kind: 'promo_terminal', x: -15.2, z: 12.6, rotY: 0.7 },
      { kind: 'event_hub_gate', x: -12.8, z: 14.2, rotY: 0.2 },
      { kind: 'hunt_badge_stand', x: -5.4, z: 14.4, rotY: 0.1 },
      { kind: 'timed_gift_box', x: 1.8, z: 14.2, rotY: Math.PI },
      { kind: 'ugc_prize_wheel', x: 19.6, z: -1.8, rotY: -0.7 },
      { kind: 'gift_card_stand', x: 19.4, z: 3.4, rotY: -0.9 },
      { kind: 'limited_trader', x: 18.8, z: 8.8, rotY: -1.1 },
      { kind: 'ugc_studio_desk', x: 14.8, z: 13.6, rotY: -0.8 },
      { kind: 'egg_hatchery', x: 9.2, z: 14.6, rotY: -0.5 },
      { kind: 'login_streak_clock', x: -19.2, z: -5.2, rotY: 0.4 },
      // Modern AAA Open-Zone systemic props (Overworld)
      { kind: 'stealth_barrel', x: -16.6, z: -12.4, rotY: 0.3 },
      { kind: 'disguise_wardrobe', x: -12.2, z: -15.4, rotY: 0.1 },
      { kind: 'signal_jammer', x: -6.4, z: -15.8, rotY: -0.2 },
      { kind: 'weather_vane', x: 0.6, z: -16.2, rotY: 0 },
      { kind: 'parry_dummy', x: 7.4, z: -15.8, rotY: -0.3 },
      { kind: 'oil_brazier', x: 13.8, z: -14.8, rotY: -0.6 },
      { kind: 'boss_totem', x: 19.8, z: -11.4, rotY: -1.2 },
      { kind: 'reality_rift', x: 19.8, z: -15.2, rotY: -0.8 },
      { kind: 'loadout_rack', x: -19.6, z: 11.2, rotY: 0.9 },
      { kind: 'companion_horn', x: -10.2, z: 15.6, rotY: 0.2 },
      { kind: 'accessibility_bell', x: -1.6, z: 15.8, rotY: 0 },
      { kind: 'season_monolith', x: 16.4, z: 15.2, rotY: -0.6 },
    ]);

    // ------------------------------------------------------------------
    // 3. ORGANIC UNDERWORLD LOOT PROPS (Y = -11.0)
    //    Tucked naturally into corners & alcoves of the Hub room AND
    //    adjacent rooms so exploration is genuinely rewarded.
    // ------------------------------------------------------------------
    this.addRealmProps('underworld', -11.0, [
      // Hub room (X: -4..16, Z: -8..4) — tucked near stone walls
      { kind: 'standard_chest', x: -2.4, z: 2.4, rotY: Math.PI * 0.8 },
      { kind: 'clay_pot', x: -1.2, z: 2.5, rotY: 0 },
      { kind: 'clay_pot', x: 1.8, z: 2.4, rotY: 0.3 },
      { kind: 'wild_mushroom', x: 3.6, z: 2.3, rotY: 0.5 },
      { kind: 'campfire_pot', x: 9.4, z: 2.2, rotY: 0.1 },
      { kind: 'supply_barrel', x: 10.6, z: 2.4, rotY: 0.6 },
      { kind: 'shrine_relic', x: 13.8, z: 1.6, rotY: -0.9 },
      { kind: 'traveling_cart', x: 13.7, z: -2.6, rotY: -1.5 },
      { kind: 'forge_anvil', x: 13.3, z: -5.8, rotY: -2.2 },
      { kind: 'locked_chest', x: 11.2, z: -6.1, rotY: 0 },
      { kind: 'puzzle_chest', x: 2.2, z: -6.1, rotY: 0.2 },
      { kind: 'dig_spot', x: -2.1, z: -5.8, rotY: 0 },
      // Hub room FFX props tucked cleanly along walls
      { kind: 'albhed_chest', x: 5.4, z: -6.2, rotY: 0.1 },
      { kind: 'magic_urn', x: -2.4, z: -2.2, rotY: 1.4 },
      { kind: 'field_primer', x: 7.4, z: 2.1, rotY: 0.4 },
      { kind: 'distill_node', x: 8.6, z: -6.2, rotY: 0 },
      { kind: 'npc_gift', x: 0.2, z: 2.3, rotY: Math.PI },
      // Hub room additional 3D Zelda props along alcoves
      { kind: 'bargainer_statue', x: -2.2, z: -0.1, rotY: Math.PI * 0.5 },
      { kind: 'mail_postbox', x: 12.2, z: 2.2, rotY: Math.PI },
      { kind: 'ore_vein', x: 0.0, z: -6.1, rotY: 0.2 },
      { kind: 'village_hound', x: 5.4, z: 2.3, rotY: Math.PI },
      { kind: 'jecht_sphere', x: -2.2, z: -4.0, rotY: 1.4 },
      { kind: 'bounty_board', x: 3.6, z: -6.2, rotY: 0 },
      { kind: 'salvage_grinder', x: 13.6, z: -0.4, rotY: -Math.PI * 0.5 },
      { kind: 'synthesis_crucible', x: 13.4, z: -4.2, rotY: -Math.PI * 0.5 },
      { kind: 'angel_quiz', x: 7.0, z: -6.2, rotY: 0 },
      { kind: 'alchemy_alembic', x: 13.7, z: 0.4, rotY: -Math.PI * 0.5 },
      { kind: 'djinni_lamp', x: 8.4, z: 2.3, rotY: Math.PI },
      { kind: 'smithing_table', x: 11.4, z: -4.2, rotY: -Math.PI * 0.5 },
      { kind: 'stonecutter_saw', x: -0.4, z: -4.0, rotY: 0.2 },
      { kind: 'piglin_barter', x: 10.6, z: -0.2, rotY: Math.PI },
      { kind: 'free_ugc_plinth', x: -1.6, z: -1.2, rotY: 0.4 },
      { kind: 'promo_terminal', x: 4.4, z: 2.3, rotY: Math.PI },
      { kind: 'timed_gift_box', x: 12.6, z: -4.4, rotY: -0.5 },
      // East room (rx=1, rz=0 -> X: 16..36, Z: -8..4)
      { kind: 'standard_chest', x: 20.5, z: -5.5, rotY: 0.2 },
      { kind: 'ice_cache', x: 29.0, z: -4.2, rotY: 0.4 },
      { kind: 'clay_pot', x: 24.5, z: 1.8, rotY: 0 },
      { kind: 'wild_mushroom', x: 31.8, z: 1.2, rotY: 0 },
      { kind: 'mimic_chest', x: 26.8, z: -5.8, rotY: 0 },
      { kind: 'lightning_rod', x: 33.4, z: -3.0, rotY: 0.3 },
      { kind: 'overkill_drop', x: 22.0, z: 1.6, rotY: Math.PI * 0.8 },
      { kind: 'bribe_tribute', x: 31.0, z: -6.0, rotY: 0 },
      { kind: 'sunken_chest', x: 27.6, z: 1.4, rotY: -0.5 },
      { kind: 'zonai_dispenser', x: 33.8, z: 1.2, rotY: -1.4 },
      { kind: 'omega_chest', x: 34.4, z: -5.8, rotY: -0.3 },
      { kind: 'titan_obelisk', x: 19.2, z: -2.6, rotY: 0.4 },
      { kind: 'mineral_cart', x: 24.4, z: -5.8, rotY: 0 },
      { kind: 'campaign_card', x: 31.2, z: 2.0, rotY: Math.PI },
      { kind: 'eternal_spire', x: 33.8, z: -0.8, rotY: -Math.PI * 0.5 },
      { kind: 'twilight_banner', x: 20.4, z: 1.8, rotY: 0.4 },
      { kind: 'prismatic_wheel', x: 28.4, z: 2.0, rotY: Math.PI },
      { kind: 'trial_spawner', x: 24.4, z: -2.0, rotY: 0 },
      { kind: 'dripstone_cauldron', x: 18.6, z: -6.0, rotY: 0.3 },
      { kind: 'fishing_pier', x: 26.2, z: 2.0, rotY: Math.PI },
      { kind: 'ugc_prize_wheel', x: 21.8, z: -5.6, rotY: 0.2 },
      { kind: 'gift_card_stand', x: 30.0, z: -1.4, rotY: -Math.PI * 0.5 },
      { kind: 'ugc_studio_desk', x: 34.0, z: -4.2, rotY: -0.9 },
      // West room (rx=-1, rz=0 -> X: -24..-4, Z: -8..4)
      { kind: 'puzzle_chest', x: -16.5, z: -5.6, rotY: 0.15 },
      { kind: 'wooden_crate', x: -10.2, z: 1.6, rotY: 0.5 },
      { kind: 'dig_spot', x: -19.2, z: 0.8, rotY: 0 },
      { kind: 'trade_post', x: -14.0, z: 1.7, rotY: Math.PI },
      { kind: 'steal_cache', x: -12.4, z: -5.8, rotY: 0.2 },
      { kind: 'merchant_patron', x: -20.8, z: -4.8, rotY: 1.2 },
      { kind: 'cactuar_totem', x: -21.2, z: 1.2, rotY: 0.8 },
      { kind: 'auction_block', x: -8.6, z: -5.8, rotY: 0 },
      { kind: 'archery_target', x: -21.8, z: -2.0, rotY: Math.PI * 0.5 },
      { kind: 'wantz_pack', x: -17.0, z: 1.7, rotY: 0.9 },
      { kind: 'mystery_wheel', x: -8.6, z: 1.6, rotY: 0.8 },
      { kind: 'guild_ledger', x: -18.8, z: -5.8, rotY: 0 },
      { kind: 'gem_converter', x: -15.2, z: -1.8, rotY: 0.3 },
      { kind: 'angel_tavern', x: -21.2, z: -6.0, rotY: 0.8 },
      { kind: 'gemology_board', x: -12.0, z: -2.0, rotY: 0.2 },
      { kind: 'tycoon_vault', x: -7.2, z: -3.2, rotY: -0.4 },
      { kind: 'composter_bin', x: -6.4, z: 1.4, rotY: 0.4 },
      { kind: 'brewing_stand', x: -14.6, z: -5.8, rotY: 0 },
      { kind: 'item_display', x: -6.6, z: -6.0, rotY: 0 },
      { kind: 'marketplace_rack', x: -18.6, z: -2.4, rotY: 0.6 },
      { kind: 'limited_trader', x: -10.8, z: -4.2, rotY: 0.3 },
      { kind: 'login_streak_clock', x: -20.8, z: -1.2, rotY: 0.4 },
      // South room (rx=0, rz=1 -> X: -4..16, Z: 4..16)
      { kind: 'locked_chest', x: 6.2, z: 12.6, rotY: Math.PI },
      { kind: 'clay_pot', x: 1.2, z: 11.4, rotY: 0 },
      { kind: 'shrine_relic', x: 11.8, z: 11.8, rotY: -2.6 },
      { kind: 'butterfly_cluster', x: -1.4, z: 10.6, rotY: 0 },
      { kind: 'arena_conquest', x: 9.2, z: 13.0, rotY: Math.PI },
      { kind: 'aeon_duel_pedestal', x: 3.6, z: 13.0, rotY: 0 },
      { kind: 'great_fairy', x: -1.8, z: 13.4, rotY: 0.6 },
      { kind: 'korok_pinwheel', x: 13.2, z: 9.2, rotY: -0.9 },
      { kind: 'blitz_trophy', x: 6.4, z: 10.6, rotY: 0 },
      { kind: 'ancient_tree', x: -1.2, z: 7.4, rotY: 0.2 },
      { kind: 'blitz_hourglass', x: 12.6, z: 13.0, rotY: -0.6 },
      { kind: 'zodiac_altar', x: 6.0, z: 13.8, rotY: Math.PI },
      { kind: 'elemental_shrine', x: 13.6, z: 11.2, rotY: -1.1 },
      { kind: 'bee_nest', x: -2.2, z: 10.2, rotY: 0.4 },
      { kind: 'sniffer_nest', x: 1.6, z: 7.4, rotY: 0.2 },
      { kind: 'egg_hatchery', x: 9.8, z: 7.8, rotY: -0.4 },
      { kind: 'event_hub_gate', x: 4.8, z: 7.8, rotY: 0 },
      // North room (rx=0, rz=-1 -> X: -4..16, Z: -20..-8)
      { kind: 'ice_cache', x: 5.5, z: -15.8, rotY: 0.25 },
      { kind: 'supply_barrel', x: 11.6, z: -14.2, rotY: 0.8 },
      { kind: 'wild_mushroom', x: -0.6, z: -14.5, rotY: 0 },
      { kind: 'destruction_sphere', x: 1.8, z: -16.8, rotY: 0.1 },
      { kind: 'airship_beacon', x: 9.8, z: -16.8, rotY: -0.3 },
      { kind: 'boss_reliquary', x: 5.8, z: -17.6, rotY: 0 },
      { kind: 'goddess_cube', x: -1.8, z: -17.2, rotY: 0.4 },
      { kind: 'legacy_bottle', x: 12.6, z: -17.0, rotY: -0.6 },
      { kind: 'chocobo_gate', x: 12.8, z: -12.4, rotY: -1.1 },
      { kind: 'crypt_brazier', x: -1.6, z: -11.4, rotY: 0.3 },
      { kind: 'erebus_rift', x: -1.8, z: -14.0, rotY: 0.5 },
      { kind: 'suspicious_sand', x: 2.8, z: -12.6, rotY: 0.1 },
      { kind: 'hunt_badge_stand', x: 8.6, z: -11.8, rotY: -0.3 },
      // Modern AAA Open-Zone systemic props (Underworld)
      { kind: 'stealth_barrel', x: 4.4, z: -10.8, rotY: 0.2 },
      { kind: 'disguise_wardrobe', x: 1.0, z: -11.2, rotY: 0.4 },
      { kind: 'signal_jammer', x: 6.4, z: -13.6, rotY: 0 },
      { kind: 'weather_vane', x: 10.6, z: -10.8, rotY: -0.3 },
      { kind: 'parry_dummy', x: 13.8, z: -15.2, rotY: -1.0 },
      { kind: 'oil_brazier', x: 4.0, z: -16.2, rotY: 0.1 },
      { kind: 'boss_totem', x: 7.8, z: -17.6, rotY: 0 },
      { kind: 'reality_rift', x: 14.2, z: -17.4, rotY: -0.8 },
      { kind: 'loadout_rack', x: -2.2, z: -15.6, rotY: 1.2 },
      { kind: 'companion_horn', x: 11.4, z: -14.8, rotY: -0.5 },
      { kind: 'accessibility_bell', x: 6.0, z: -11.2, rotY: 0 },
      { kind: 'season_monolith', x: 0.6, z: -17.4, rotY: 0.2 },
    ]);
  }

  private buildNaturalRuinArch(
    stonePair: WerkkzeugTexturePair,
    x: number,
    y: number,
    z: number,
    rotY: number,
    length: number,
    width: number,
    height: number,
    bendRad: number,
    twistRad: number,
    tintHex: number
  ): void {
    const geo = buildCurvedStoneArchGeometry(length, width, height, bendRad, twistRad);
    const mat = new THREE.MeshStandardMaterial({
      color: tintHex,
      map: stonePair.map,
      normalMap: stonePair.normalMap,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughness: 0.84,
      metalness: 0.08,
      side: THREE.DoubleSide,
    });
    const arch = new THREE.Mesh(geo, mat);
    arch.position.set(x, y + height * 0.5, z);
    arch.rotation.y = rotY;
    arch.castShadow = true;
    arch.receiveShadow = true;
    this.root.add(arch);

    // Subtle stone footing plinths so the curved arch sits grounded in terrain
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      map: stonePair.map,
      normalMap: stonePair.normalMap,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughness: 0.9,
    });
    const hw = width * 0.52;
    const baseL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.9, 0.6), plinthMat);
    baseL.position.set(x - Math.cos(rotY) * hw, y + 0.45, z + Math.sin(rotY) * hw);
    const baseR = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.9, 0.6), plinthMat);
    baseR.position.set(x + Math.cos(rotY) * hw, y + 0.45, z - Math.sin(rotY) * hw);
    this.root.add(baseL, baseR);
  }

  private addRealmProps(
    realm: WorldLootRealm,
    floorY: number,
    specs: Array<{ kind: WorldLootKind; x: number; z: number; rotY: number }>
  ): void {
    const surfaces = this.getWerkkzeugSurfaces();
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      map: surfaces.stoneAshlar.map,
      normalMap: surfaces.stoneAshlar.normalMap,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughness: 0.82,
    });
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0xb47b47,
      map: surfaces.woodGrain.map,
      normalMap: surfaces.woodGrain.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.82,
    });

    specs.forEach((spec, idx) => {
      const meta = WORLD_LOOT_META[spec.kind];
      const id = `${realm === 'overworld' ? 'ow' : 'uw'}_${spec.kind}_${idx}`;
      const g = new THREE.Group();
      g.position.set(spec.x, floorY, spec.z);
      g.rotation.y = spec.rotY;
      g.userData.worldStationId = id;

      const inst: WorldStationInstance = {
        id,
        realm,
        kind: spec.kind,
        prompt: meta.prompt,
        x: spec.x,
        y: floorY,
        z: spec.z,
        radius: 2.15,
        group: g,
      };

      switch (spec.kind) {
        case 'standard_chest': {
          const ch = buildChest(surfaces.woodGrain, null, 0xc08a53, 0xeab308);
          g.add(ch.group);
          inst.lidPivot = ch.lidPivot;
          break;
        }
        case 'locked_chest': {
          const ch = buildChest(surfaces.woodGrain, surfaces.stoneAshlar, 0x64748b, 0xf59e0b, 0x92400e);
          g.add(ch.group);
          inst.lidPivot = ch.lidPivot;
          break;
        }
        case 'puzzle_chest': {
          const ch = buildChest(surfaces.woodGrain, surfaces.circuitPanel, 0x3b82f6, 0x38bdf8, 0x0284c7);
          g.add(ch.group);
          inst.lidPivot = ch.lidPivot;
          break;
        }
        case 'clay_pot': {
          const pot = new THREE.Mesh(
            new THREE.CylinderGeometry(0.22, 0.28, 0.54, 12),
            new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.78 })
          );
          pot.position.y = 0.27;
          const rim = new THREE.Mesh(
            new THREE.TorusGeometry(0.22, 0.04, 6, 12),
            new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.75 })
          );
          rim.rotation.x = Math.PI / 2;
          rim.position.y = 0.53;
          const potGrp = new THREE.Group();
          potGrp.add(pot, rim);
          g.add(potGrp);
          inst.bodyMesh = potGrp;
          break;
        }
        case 'wooden_crate': {
          const crate = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.66, 0.66), woodMat);
          crate.position.y = 0.33;
          g.add(crate);
          inst.bodyMesh = crate;
          break;
        }
        case 'supply_barrel': {
          const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.30, 0.74, 12), woodMat);
          barrel.position.y = 0.37;
          const hoopMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.35 });
          const hoopTop = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 6, 14), hoopMat);
          hoopTop.rotation.x = Math.PI / 2;
          hoopTop.position.y = 0.56;
          const hoopBot = hoopTop.clone();
          hoopBot.position.y = 0.18;
          const bGrp = new THREE.Group();
          bGrp.add(barrel, hoopTop, hoopBot);
          g.add(bGrp);
          inst.bodyMesh = bGrp;
          break;
        }
        case 'tall_grass': {
          const clump = new THREE.Group();
          const mat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.9, side: THREE.DoubleSide });
          for (let i = 0; i < 6; i++) {
            const blade = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.58, 4), mat);
            const a = (i / 6) * Math.PI * 2;
            blade.position.set(Math.cos(a) * 0.22, 0.29, Math.sin(a) * 0.22);
            blade.rotation.z = Math.cos(a) * 0.14;
            clump.add(blade);
          }
          g.add(clump);
          inst.bodyMesh = clump;
          break;
        }
        case 'wild_mushroom': {
          const cluster = new THREE.Group();
          const stemMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.9 });
          const capMat = new THREE.MeshStandardMaterial({
            color: realm === 'underworld' ? 0xc084fc : 0xef4444,
            emissive: realm === 'underworld' ? 0x6b21a8 : 0x000000,
            emissiveIntensity: realm === 'underworld' ? 0.35 : 0,
            roughness: 0.65,
          });
          const positions: Array<[number, number, number]> = [
            [0, 0, 1.0],
            [0.26, 0.16, 0.72],
            [-0.22, 0.18, 0.6],
          ];
          for (const [mx, mz, sc] of positions) {
            const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * sc, 0.08 * sc, 0.28 * sc, 8), stemMat);
            stem.position.set(mx, 0.14 * sc, mz);
            const cap = new THREE.Mesh(new THREE.SphereGeometry(0.2 * sc, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), capMat);
            cap.position.set(mx, 0.26 * sc, mz);
            cluster.add(stem, cap);
          }
          g.add(cluster);
          inst.bodyMesh = cluster;
          break;
        }
        case 'dig_spot': {
          const mound = new THREE.Mesh(
            new THREE.CylinderGeometry(0.52, 0.7, 0.13, 12),
            new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.95 })
          );
          mound.position.y = 0.065;
          const glint = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.12),
            new THREE.MeshBasicMaterial({ color: 0xfde047 })
          );
          glint.position.y = 0.32;
          g.add(mound, glint);
          inst.spinner = glint;
          break;
        }
        case 'ice_cache': {
          const ice = new THREE.Mesh(
            new THREE.BoxGeometry(0.84, 0.86, 0.84),
            new THREE.MeshStandardMaterial({
              color: 0x7dd3fc,
              transparent: true,
              opacity: 0.72,
              roughness: 0.14,
              emissive: 0x0284c7,
              emissiveIntensity: 0.3,
            })
          );
          ice.position.y = 0.43;
          const core = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.19),
            new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
          );
          core.position.y = 0.44;
          g.add(ice, core);
          inst.bodyMesh = ice;
          inst.spinner = core;
          break;
        }
        case 'campfire_pot': {
          const logMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.95 });
          for (let i = 0; i < 3; i++) {
            const log = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.85, 6), logMat);
            log.position.y = 0.06;
            log.rotation.z = Math.PI / 2;
            log.rotation.y = (i * Math.PI) / 3;
            g.add(log);
          }
          const fire = new THREE.Mesh(
            new THREE.ConeGeometry(0.28, 0.42, 7),
            new THREE.MeshBasicMaterial({ color: 0xf97316 })
          );
          fire.position.y = 0.24;
          const pot = new THREE.Mesh(
            new THREE.CylinderGeometry(0.42, 0.34, 0.46, 12),
            new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.4 })
          );
          pot.position.y = 0.52;
          const broth = new THREE.Mesh(
            new THREE.CircleGeometry(0.36, 12),
            new THREE.MeshBasicMaterial({ color: 0x4ade80 })
          );
          broth.rotation.x = -Math.PI / 2;
          broth.position.y = 0.76;
          g.add(fire, pot, broth);
          inst.pulseMesh = broth;
          break;
        }
        case 'shrine_relic': {
          const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.08, 0.84), stoneMat);
          plinth.position.y = 0.54;
          const orb = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.24),
            new THREE.MeshStandardMaterial({ color: 0x60a5fa, emissive: 0x2563eb, emissiveIntensity: 0.85 })
          );
          orb.position.y = 1.44;
          g.add(plinth, orb);
          inst.spinner = orb;
          break;
        }
        case 'traveling_cart': {
          const counter = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.78, 0.72), woodMat);
          counter.position.y = 0.39;
          const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.72, 6), woodMat);
          p1.position.set(-0.66, 0.86, -0.28);
          const p2 = p1.clone();
          p2.position.x = 0.66;
          const awning = new THREE.Mesh(
            new THREE.BoxGeometry(1.68, 0.12, 1.06),
            new THREE.MeshStandardMaterial({ color: realm === 'underworld' ? 0x6d28d9 : 0xb91c1c, roughness: 0.7 })
          );
          awning.position.set(0, 1.72, 0.02);
          awning.rotation.x = 0.18;
          g.add(counter, p1, p2, awning);
          break;
        }
        case 'forge_anvil': {
          const block = new THREE.Mesh(
            new THREE.BoxGeometry(0.7, 0.44, 0.48),
            new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.82, roughness: 0.35 })
          );
          block.position.y = 0.22;
          const anvilTop = new THREE.Mesh(
            new THREE.BoxGeometry(0.96, 0.22, 0.38),
            new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.9, roughness: 0.25 })
          );
          anvilTop.position.y = 0.56;
          g.add(block, anvilTop);
          break;
        }
        case 'trade_post': {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.24, 6), woodMat);
          post.position.y = 0.62;
          const board = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.4, 0.08), woodMat);
          board.position.y = 1.08;
          g.add(post, board);
          break;
        }
        case 'albhed_chest': {
          const ch = buildChest(surfaces.woodGrain, surfaces.circuitPanel, 0x0e7490, 0x22d3ee, 0x0891b2);
          g.add(ch.group);
          inst.lidPivot = ch.lidPivot;
          break;
        }
        case 'mimic_chest': {
          const ch = buildChest(surfaces.woodGrain, surfaces.sewerGrate, 0x1e3a8a, 0x60a5fa, 0x1d4ed8);
          g.add(ch.group);
          inst.lidPivot = ch.lidPivot;
          break;
        }
        case 'overkill_drop': {
          const cairn = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.56, 0.58, 7), stoneMat);
          cairn.position.y = 0.29;
          const blade = new THREE.Mesh(
            new THREE.BoxGeometry(0.08, 0.92, 0.22),
            new THREE.MeshStandardMaterial({ color: 0xfb7185, emissive: 0x9f1239, emissiveIntensity: 0.45, metalness: 0.8, roughness: 0.25 })
          );
          blade.position.y = 0.84;
          blade.rotation.z = 0.2;
          g.add(cairn, blade);
          inst.spinner = blade;
          break;
        }
        case 'steal_cache': {
          const satchel = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.4, 0.36), new THREE.MeshStandardMaterial({ color: 0x6b21a8, roughness: 0.72 }));
          satchel.position.y = 0.2;
          const clasp = new THREE.Mesh(new THREE.OctahedronGeometry(0.11), new THREE.MeshBasicMaterial({ color: 0xd8b4fe }));
          clasp.position.y = 0.52;
          g.add(satchel, clasp);
          inst.spinner = clasp;
          break;
        }
        case 'bribe_tribute': {
          const bowlBase = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.26, 0.48, 10), stoneMat);
          bowlBase.position.y = 0.24;
          const bowl = new THREE.Mesh(
            new THREE.CylinderGeometry(0.46, 0.22, 0.18, 12),
            new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.82, roughness: 0.28 })
          );
          bowl.position.y = 0.56;
          const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 10), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
          coin.rotation.x = Math.PI / 2;
          coin.position.y = 0.88;
          g.add(bowlBase, bowl, coin);
          inst.spinner = coin;
          break;
        }
        case 'distill_node': {
          const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 0.42, 6), stoneMat);
          base.position.y = 0.21;
          const crystal = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.26),
            new THREE.MeshStandardMaterial({ color: 0xf87171, emissive: 0xdc2626, emissiveIntensity: 0.75, roughness: 0.2 })
          );
          crystal.position.y = 0.86;
          g.add(base, crystal);
          inst.spinner = crystal;
          break;
        }
        case 'magic_urn': {
          const urn = new THREE.Mesh(
            new THREE.CylinderGeometry(0.26, 0.34, 0.72, 12),
            new THREE.MeshStandardMaterial({ color: 0x581c87, roughness: 0.45, metalness: 0.3 })
          );
          urn.position.y = 0.36;
          const rim = new THREE.Mesh(
            new THREE.TorusGeometry(0.27, 0.045, 6, 12),
            new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.2 })
          );
          rim.rotation.x = Math.PI / 2;
          rim.position.y = 0.72;
          const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
          eye.position.set(0, 0.48, 0.31);
          g.add(urn, rim, eye);
          inst.pulseMesh = eye;
          break;
        }
        case 'destruction_sphere': {
          const ped = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.88, 0.72), stoneMat);
          ped.position.y = 0.44;
          const sphere = new THREE.Mesh(
            new THREE.SphereGeometry(0.26, 16, 14),
            new THREE.MeshStandardMaterial({ color: 0xa78bfa, emissive: 0x6d28d9, emissiveIntensity: 0.9, roughness: 0.15 })
          );
          sphere.position.y = 1.24;
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.36, 0.03, 6, 20),
            new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
          );
          ring.position.y = 1.24;
          ring.rotation.x = Math.PI * 0.35;
          const orbGrp = new THREE.Group();
          orbGrp.add(sphere, ring);
          g.add(ped, orbGrp);
          inst.spinner = orbGrp;
          break;
        }
        case 'field_primer': {
          const book = new THREE.Mesh(
            new THREE.BoxGeometry(0.46, 0.1, 0.34),
            new THREE.MeshStandardMaterial({ color: 0x059669, emissive: 0x047857, emissiveIntensity: 0.45, roughness: 0.55 })
          );
          book.position.y = 0.1;
          book.rotation.y = 0.25;
          const orb = new THREE.Mesh(
            new THREE.SphereGeometry(0.11, 10, 8),
            new THREE.MeshBasicMaterial({ color: 0x6ee7b7 })
          );
          orb.position.y = 0.38;
          g.add(book, orb);
          inst.spinner = orb;
          break;
        }
        case 'airship_beacon': {
          const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.6, 0.12, 8), stoneMat);
          pad.position.y = 0.06;
          const mast = new THREE.Mesh(
            new THREE.CylinderGeometry(0.05, 0.08, 1.32, 6),
            new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.3 })
          );
          mast.position.y = 0.72;
          const beacon = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.18),
            new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
          );
          beacon.position.y = 1.48;
          g.add(pad, mast, beacon);
          inst.spinner = beacon;
          break;
        }
        case 'npc_gift': {
          const pack = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.44, 0.48), woodMat);
          pack.position.y = 0.22;
          const ribbon = new THREE.Mesh(
            new THREE.BoxGeometry(0.65, 0.09, 0.12),
            new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x16a34a, emissiveIntensity: 0.35 })
          );
          ribbon.position.y = 0.44;
          const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.12), new THREE.MeshBasicMaterial({ color: 0x86efac }));
          lantern.position.y = 0.76;
          g.add(pack, ribbon, lantern);
          inst.pulseMesh = lantern;
          break;
        }
        case 'merchant_patron': {
          const box = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.54), woodMat);
          box.position.y = 0.34;
          const slot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.08), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
          slot.position.set(0, 0.58, 0.28);
          const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 8), new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.25 }));
          seal.position.set(0, 0.76, 0);
          g.add(box, slot, seal);
          inst.spinner = seal;
          break;
        }
        case 'arena_conquest': {
          const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.18, 0.56), stoneMat);
          pillar.position.y = 0.59;
          const crest = new THREE.Mesh(
            new THREE.TorusGeometry(0.24, 0.05, 6, 14),
            new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xc2410c, emissiveIntensity: 0.55, metalness: 0.7, roughness: 0.3 })
          );
          crest.position.y = 1.4;
          g.add(pillar, crest);
          inst.spinner = crest;
          break;
        }
        case 'lightning_rod': {
          const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 0.28, 8), stoneMat);
          base.position.y = 0.14;
          const pole = new THREE.Mesh(
            new THREE.CylinderGeometry(0.04, 0.06, 1.65, 6),
            new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.2 })
          );
          pole.position.y = 1.0;
          const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
          spark.position.y = 1.88;
          g.add(base, pole, spark);
          inst.pulseMesh = spark;
          inst.spinner = spark;
          break;
        }
        case 'butterfly_cluster': {
          const swarm = new THREE.Group();
          const wingMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide });
          for (let i = 0; i < 4; i++) {
            const a = (i / 4) * Math.PI * 2;
            const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.12), wingMat);
            const wingR = wingL.clone();
            const b = new THREE.Group();
            wingL.position.x = -0.09;
            wingR.position.x = 0.09;
            b.add(wingL, wingR);
            b.position.set(Math.cos(a) * 0.42, 0.7 + (i % 2) * 0.26, Math.sin(a) * 0.42);
            swarm.add(b);
          }
          g.add(swarm);
          inst.spinner = swarm;
          inst.bodyMesh = swarm;
          break;
        }
        case 'cactuar_totem': {
          const greenMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.72 });
          const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.88, 8), greenMat);
          torso.position.y = 0.44;
          const armL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.1), greenMat);
          armL.position.set(-0.26, 0.62, 0);
          const armR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.1), greenMat);
          armR.position.set(0.26, 0.56, 0);
          const headDot = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
          headDot.position.set(0.06, 0.74, 0.16);
          const headDot2 = headDot.clone();
          headDot2.position.x = -0.06;
          g.add(torso, armL, armR, headDot, headDot2);
          break;
        }
        case 'aeon_duel_pedestal': {
          const disc = new THREE.Mesh(
            new THREE.CylinderGeometry(0.68, 0.72, 0.1, 16),
            new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.65 })
          );
          disc.position.y = 0.05;
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.54, 0.04, 6, 20),
            new THREE.MeshBasicMaterial({ color: 0xf43f5e })
          );
          ring.rotation.x = Math.PI / 2;
          ring.position.y = 0.12;
          const sigil = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.22),
            new THREE.MeshStandardMaterial({ color: 0xfb7185, emissive: 0xe11d48, emissiveIntensity: 0.8 })
          );
          sigil.position.y = 0.92;
          g.add(disc, ring, sigil);
          inst.spinner = sigil;
          inst.pulseMesh = ring;
          break;
        }
        case 'ore_vein': {
          const rock = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.46, 0),
            new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.88 })
          );
          rock.position.y = 0.34;
          const gemMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.6, roughness: 0.2 });
          const g1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.14), gemMat);
          g1.position.set(0.24, 0.56, 0.22);
          const g2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.11), gemMat);
          g2.position.set(-0.22, 0.44, -0.18);
          const veinGrp = new THREE.Group();
          veinGrp.add(rock, g1, g2);
          g.add(veinGrp);
          inst.bodyMesh = veinGrp;
          break;
        }
        case 'sunken_chest': {
          const ch = buildChest(surfaces.woodGrain, surfaces.sewerGrate, 0x115e59, 0x2dd4bf, 0x0f766e);
          g.add(ch.group);
          inst.lidPivot = ch.lidPivot;
          break;
        }
        case 'goddess_cube': {
          const cube = new THREE.Mesh(
            new THREE.BoxGeometry(0.68, 0.68, 0.68),
            new THREE.MeshStandardMaterial({ color: 0x60a5fa, emissive: 0x1d4ed8, emissiveIntensity: 0.55, metalness: 0.72, roughness: 0.22 })
          );
          cube.position.y = 0.48;
          cube.rotation.set(0.12, Math.PI * 0.25, 0.12);
          g.add(cube);
          inst.spinner = cube;
          break;
        }
        case 'korok_pinwheel': {
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.92, 6), woodMat);
          stem.position.y = 0.46;
          const wheel = new THREE.Group();
          wheel.position.set(0, 0.92, 0.06);
          const leafMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.75 });
          for (let i = 0; i < 4; i++) {
            const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.09, 0.03), leafMat);
            const a = (i / 4) * Math.PI * 2;
            blade.position.set(Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0);
            blade.rotation.z = a;
            wheel.add(blade);
          }
          g.add(stem, wheel);
          inst.spinner = wheel;
          break;
        }
        case 'boss_reliquary': {
          const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.58, 0.42, 8), stoneMat);
          ped.position.y = 0.21;
          const heart = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.28),
            new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xbe123c, emissiveIntensity: 0.9, roughness: 0.15 })
          );
          heart.position.y = 0.92;
          g.add(ped, heart);
          inst.spinner = heart;
          inst.pulseMesh = heart;
          break;
        }
        case 'bargainer_statue': {
          const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 1.05, 8), stoneMat);
          body.position.y = 0.525;
          const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 0), stoneMat);
          head.position.y = 1.24;
          const eyeMat = new THREE.MeshBasicMaterial({ color: 0xc084fc });
          const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), eyeMat);
          eyeL.position.set(-0.09, 1.26, 0.22);
          const eyeR = eyeL.clone();
          eyeR.position.x = 0.09;
          g.add(body, head, eyeL, eyeR);
          inst.pulseMesh = eyeL;
          break;
        }
        case 'auction_block': {
          const stand = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.72, 0.58), woodMat);
          stand.position.y = 0.36;
          const gavel = new THREE.Mesh(
            new THREE.CylinderGeometry(0.08, 0.08, 0.28, 8),
            new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.25 })
          );
          gavel.rotation.z = Math.PI / 2;
          gavel.position.y = 0.8;
          g.add(stand, gavel);
          break;
        }
        case 'great_fairy': {
          const basin = new THREE.Mesh(
            new THREE.CylinderGeometry(0.76, 0.62, 0.34, 14),
            stoneMat
          );
          basin.position.y = 0.17;
          const water = new THREE.Mesh(
            new THREE.CircleGeometry(0.64, 14),
            new THREE.MeshBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.82 })
          );
          water.rotation.x = -Math.PI / 2;
          water.position.y = 0.36;
          const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.18), new THREE.MeshBasicMaterial({ color: 0xfbcfe8 }));
          orb.position.y = 0.88;
          g.add(basin, water, orb);
          inst.spinner = orb;
          inst.pulseMesh = water;
          break;
        }
        case 'mail_postbox': {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.76, 0.14), woodMat);
          post.position.y = 0.38;
          const box = new THREE.Mesh(
            new THREE.BoxGeometry(0.46, 0.48, 0.36),
            new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.6 })
          );
          box.position.y = 0.96;
          const flag = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.16), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
          flag.position.set(0.25, 1.06, 0.04);
          g.add(post, box, flag);
          break;
        }
        case 'archery_target': {
          const stand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.12, 0.12), woodMat);
          stand.position.y = 0.56;
          const outer = new THREE.Mesh(
            new THREE.CylinderGeometry(0.46, 0.46, 0.09, 16),
            new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.65 })
          );
          outer.rotation.x = Math.PI / 2;
          outer.position.set(0, 0.98, 0.05);
          const bull = new THREE.Mesh(
            new THREE.CylinderGeometry(0.18, 0.18, 0.11, 14),
            new THREE.MeshBasicMaterial({ color: 0xfef08a })
          );
          bull.rotation.x = Math.PI / 2;
          bull.position.set(0, 0.98, 0.06);
          g.add(stand, outer, bull);
          break;
        }
        case 'zonai_dispenser': {
          const base = new THREE.Mesh(
            new THREE.CylinderGeometry(0.42, 0.48, 0.54, 10),
            stoneMat
          );
          base.position.y = 0.27;
          const dome = new THREE.Mesh(
            new THREE.SphereGeometry(0.42, 12, 10),
            new THREE.MeshStandardMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.68, roughness: 0.15 })
          );
          dome.position.y = 0.86;
          const capsule = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshBasicMaterial({ color: 0x99f6e4 }));
          capsule.position.y = 0.86;
          g.add(base, dome, capsule);
          inst.spinner = capsule;
          break;
        }
        case 'legacy_bottle': {
          const glass = new THREE.Mesh(
            new THREE.CylinderGeometry(0.16, 0.22, 0.48, 10),
            new THREE.MeshStandardMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.72, roughness: 0.15 })
          );
          glass.position.y = 0.24;
          const cork = new THREE.Mesh(
            new THREE.CylinderGeometry(0.08, 0.08, 0.14, 8),
            new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.9 })
          );
          cork.position.y = 0.52;
          const scroll = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.06), new THREE.MeshBasicMaterial({ color: 0xfef3c7 }));
          scroll.position.y = 0.22;
          g.add(glass, cork, scroll);
          inst.spinner = scroll;
          break;
        }
        case 'jecht_sphere': {
          const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.46, 10), stoneMat);
          base.position.y = 0.23;
          const orb = new THREE.Mesh(
            new THREE.SphereGeometry(0.28, 16, 14),
            new THREE.MeshStandardMaterial({ color: 0x93c5fd, emissive: 0x2563eb, emissiveIntensity: 0.85, roughness: 0.12 })
          );
          orb.position.y = 0.94;
          const halo = new THREE.Mesh(
            new THREE.TorusGeometry(0.38, 0.025, 6, 20),
            new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
          );
          halo.position.y = 0.94;
          halo.rotation.x = Math.PI * 0.4;
          const grp = new THREE.Group();
          grp.add(orb, halo);
          g.add(base, grp);
          inst.spinner = grp;
          break;
        }
        case 'village_hound': {
          const furMat = new THREE.MeshStandardMaterial({ color: 0xd9a066, roughness: 0.88 });
          const earMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
          const body = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.3, 0.62), furMat);
          body.position.y = 0.36;
          const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.28), furMat);
          head.position.set(0, 0.56, 0.32);
          const snout = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.16), earMat);
          snout.position.set(0, 0.52, 0.48);
          const earL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.08), earMat);
          earL.position.set(-0.1, 0.72, 0.28);
          const earR = earL.clone();
          earR.position.x = 0.1;
          const tail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.08), furMat);
          tail.position.set(0, 0.54, -0.34);
          tail.rotation.x = -0.5;
          const legCoords: Array<[number, number]> = [
            [-0.12, 0.22],
            [0.12, 0.22],
            [-0.12, -0.22],
            [0.12, -0.22],
          ];
          for (const [lx, lz] of legCoords) {
            const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.26, 0.1), earMat);
            leg.position.set(lx, 0.13, lz);
            g.add(leg);
          }
          g.add(body, head, snout, earL, earR, tail);
          inst.pulseMesh = tail;
          break;
        }
        case 'blitz_trophy': {
          const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.48, 0.68), stoneMat);
          plinth.position.y = 0.24;
          const cup = new THREE.Mesh(
            new THREE.CylinderGeometry(0.28, 0.12, 0.42, 12),
            new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.22 })
          );
          cup.position.y = 0.69;
          const ball = new THREE.Mesh(
            new THREE.SphereGeometry(0.18, 12, 10),
            new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.55, roughness: 0.3 })
          );
          ball.position.y = 1.08;
          g.add(plinth, cup, ball);
          inst.spinner = ball;
          break;
        }
        case 'chocobo_gate': {
          const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 1.48, 6), woodMat);
          pL.position.set(-0.62, 0.74, 0);
          const pR = pL.clone();
          pR.position.x = 0.62;
          const beam = new THREE.Mesh(
            new THREE.BoxGeometry(1.42, 0.14, 0.12),
            new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xca8a04, emissiveIntensity: 0.35, roughness: 0.4 })
          );
          beam.position.y = 1.48;
          const feather = new THREE.Mesh(new THREE.OctahedronGeometry(0.18), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
          feather.position.y = 1.78;
          g.add(pL, pR, beam, feather);
          inst.spinner = feather;
          break;
        }
        case 'omega_chest': {
          const ch = buildChest(surfaces.woodGrain, surfaces.circuitPanel, 0x312e81, 0x818cf8, 0x4338ca);
          g.add(ch.group);
          inst.lidPivot = ch.lidPivot;
          break;
        }
        case 'wantz_pack': {
          const pack = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.58, 0.52), woodMat);
          pack.position.y = 0.29;
          const socketMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
          for (let i = 0; i < 4; i++) {
            const sock = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.06), socketMat);
            sock.position.set(-0.22 + i * 0.146, 0.44, 0.27);
            g.add(sock);
          }
          const crest = new THREE.Mesh(
            new THREE.BoxGeometry(0.62, 0.08, 0.32),
            new THREE.MeshStandardMaterial({ color: 0xfb923c, metalness: 0.65, roughness: 0.35 })
          );
          crest.position.y = 0.62;
          g.add(pack, crest);
          break;
        }
        case 'campaign_card': {
          const table = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.56, 0.62), woodMat);
          table.position.y = 0.28;
          const cardMat = new THREE.MeshStandardMaterial({ color: 0x7e22ce, emissive: 0x581c87, emissiveIntensity: 0.5, roughness: 0.35 });
          const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.32), cardMat);
          c1.position.set(-0.26, 0.59, 0);
          const c2 = c1.clone();
          c2.position.set(0, 0.59, 0);
          c2.rotation.y = 0.1;
          const c3 = c1.clone();
          c3.position.set(0.26, 0.59, 0);
          g.add(table, c1, c2, c3);
          inst.spinner = c2;
          break;
        }
        case 'blitz_hourglass': {
          const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.2, 8), stoneMat);
          plinth.position.y = 0.1;
          const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.22 });
          const bot = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.42, 10), goldMat);
          bot.position.y = 0.41;
          const top = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.42, 10), goldMat);
          top.rotation.x = Math.PI;
          top.position.y = 0.78;
          const hg = new THREE.Group();
          hg.add(bot, top);
          g.add(plinth, hg);
          inst.spinner = hg;
          break;
        }
        case 'titan_obelisk': {
          const shaft = new THREE.Mesh(
            new THREE.BoxGeometry(0.54, 1.56, 0.54),
            new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.65 })
          );
          shaft.position.y = 0.78;
          const cap = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.26),
            new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0x9f1239, emissiveIntensity: 0.85 })
          );
          cap.position.y = 1.78;
          g.add(shaft, cap);
          inst.spinner = cap;
          break;
        }
        case 'crypt_brazier': {
          const base = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.26, 0.62, 8), stoneMat);
          base.position.y = 0.31;
          const bowl = new THREE.Mesh(
            new THREE.CylinderGeometry(0.46, 0.24, 0.2, 10),
            new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.35 })
          );
          bowl.position.y = 0.68;
          const flame = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.44, 7), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
          flame.position.y = 0.96;
          g.add(base, bowl, flame);
          inst.pulseMesh = flame;
          break;
        }
        case 'mystery_wheel': {
          const stand = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.98, 0.24), woodMat);
          stand.position.y = 0.49;
          const wheel = new THREE.Mesh(
            new THREE.TorusGeometry(0.42, 0.08, 6, 14),
            new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45, metalness: 0.6, roughness: 0.3 })
          );
          wheel.position.set(0, 1.06, 0.14);
          g.add(stand, wheel);
          inst.spinner = wheel;
          break;
        }
        case 'guild_ledger': {
          const desk = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 0.5), woodMat);
          desk.position.y = 0.36;
          const tome = new THREE.Mesh(
            new THREE.BoxGeometry(0.46, 0.12, 0.36),
            new THREE.MeshStandardMaterial({ color: 0xca8a04, metalness: 0.5, roughness: 0.4 })
          );
          tome.position.y = 0.78;
          tome.rotation.x = 0.18;
          g.add(desk, tome);
          break;
        }
        case 'synthesis_crucible': {
          const basin = new THREE.Mesh(
            new THREE.CylinderGeometry(0.46, 0.36, 0.56, 10),
            new THREE.MeshStandardMaterial({ color: 0x312e81, metalness: 0.7, roughness: 0.35 })
          );
          basin.position.y = 0.28;
          const glow = new THREE.Mesh(new THREE.CircleGeometry(0.36, 10), new THREE.MeshBasicMaterial({ color: 0xa78bfa }));
          glow.rotation.x = -Math.PI / 2;
          glow.position.y = 0.57;
          const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshBasicMaterial({ color: 0xe9d5ff }));
          crystal.position.y = 0.86;
          g.add(basin, glow, crystal);
          inst.spinner = crystal;
          break;
        }
        case 'gem_converter': {
          const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.52, 6), stoneMat);
          ped.position.y = 0.26;
          const prism = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.24),
            new THREE.MeshStandardMaterial({ color: 0x2dd4bf, emissive: 0x0f766e, emissiveIntensity: 0.7, roughness: 0.15 })
          );
          prism.position.y = 0.88;
          g.add(ped, prism);
          inst.spinner = prism;
          break;
        }
        case 'salvage_grinder': {
          const base = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.58, 0.62), stoneMat);
          base.position.y = 0.29;
          const gear = new THREE.Mesh(
            new THREE.TorusGeometry(0.26, 0.07, 6, 8),
            new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.28 })
          );
          gear.position.set(0, 0.74, 0);
          g.add(base, gear);
          inst.spinner = gear;
          break;
        }
        case 'ancient_tree': {
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.96, 8), woodMat);
          trunk.position.y = 0.48;
          const canopy = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.56, 0),
            new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x15803d, emissiveIntensity: 0.35, roughness: 0.75 })
          );
          canopy.position.y = 1.24;
          const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
          fruit.position.set(0.32, 1.06, 0.32);
          g.add(trunk, canopy, fruit);
          inst.pulseMesh = canopy;
          break;
        }
        case 'mineral_cart': {
          const cart = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.46, 0.58), woodMat);
          cart.position.y = 0.32;
          const ore = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.28, 0),
            new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.45, roughness: 0.35 })
          );
          ore.position.y = 0.58;
          const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.4 });
          for (const [wx, wz] of [[-0.28, 0.32], [0.28, 0.32], [-0.28, -0.32], [0.28, -0.32]]) {
            const w = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 8), wheelMat);
            w.rotation.x = Math.PI / 2;
            w.position.set(wx, 0.14, wz);
            g.add(w);
          }
          g.add(cart, ore);
          break;
        }
        case 'bounty_board': {
          const pL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.26, 0.1), woodMat);
          pL.position.set(-0.46, 0.63, 0);
          const pR = pL.clone();
          pR.position.x = 0.46;
          const board = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.62, 0.08), woodMat);
          board.position.y = 0.96;
          const paperMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
          const note1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.02), paperMat);
          note1.position.set(-0.22, 0.98, 0.05);
          const note2 = note1.clone();
          note2.position.set(0.18, 0.94, 0.05);
          g.add(pL, pR, board, note1, note2);
          break;
        }
        case 'erebus_rift': {
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.56, 0.09, 8, 18),
            new THREE.MeshStandardMaterial({ color: 0x6b21a8, emissive: 0x581c87, emissiveIntensity: 0.75, roughness: 0.25 })
          );
          ring.position.y = 0.78;
          const core = new THREE.Mesh(
            new THREE.CircleGeometry(0.46, 16),
            new THREE.MeshBasicMaterial({ color: 0x3b0764, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
          );
          core.position.y = 0.78;
          g.add(ring, core);
          inst.pulseMesh = core;
          break;
        }
        case 'zodiac_altar': {
          const base = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.66, 0.26, 12), stoneMat);
          base.position.y = 0.13;
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.44, 0.04, 6, 12),
            new THREE.MeshStandardMaterial({ color: 0x93c5fd, emissive: 0x2563eb, emissiveIntensity: 0.65 })
          );
          ring.rotation.x = Math.PI / 2;
          ring.position.y = 0.88;
          const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
          star.position.y = 0.88;
          g.add(base, ring, star);
          inst.spinner = ring;
          break;
        }
        case 'eternal_spire': {
          const t1 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 0.72, 6), stoneMat);
          t1.position.y = 0.36;
          const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 0.72, 6), stoneMat);
          t2.position.y = 1.08;
          const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.18), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
          gem.position.y = 1.66;
          g.add(t1, t2, gem);
          inst.spinner = gem;
          break;
        }
        case 'elemental_shrine': {
          const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.42, 0.66), stoneMat);
          plinth.position.y = 0.21;
          const colors = [0xef4444, 0x38bdf8, 0x22c55e, 0xfacc15];
          const grp = new THREE.Group();
          grp.position.y = 0.92;
          for (let i = 0; i < 4; i++) {
            const a = (i / 4) * Math.PI * 2;
            const orb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshBasicMaterial({ color: colors[i] }));
            orb.position.set(Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3);
            grp.add(orb);
          }
          g.add(plinth, grp);
          inst.spinner = grp;
          break;
        }
        case 'twilight_banner': {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.56, 6), woodMat);
          pole.position.y = 0.78;
          const flag = new THREE.Mesh(
            new THREE.BoxGeometry(0.64, 0.82, 0.05),
            new THREE.MeshStandardMaterial({ color: 0xe11d48, emissive: 0x881337, emissiveIntensity: 0.4, roughness: 0.65 })
          );
          flag.position.set(0.32, 1.12, 0);
          const gold = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.07), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
          gold.position.set(0.32, 1.12, 0);
          g.add(pole, flag, gold);
          break;
        }
        case 'angel_tavern': {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.66, 0.56), woodMat);
          bar.position.y = 0.33;
          const awning = new THREE.Mesh(
            new THREE.BoxGeometry(1.28, 0.12, 0.78),
            new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.65 })
          );
          awning.position.set(0, 1.44, 0.04);
          const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.22, 8), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4 }));
          mug.position.set(0, 0.78, 0);
          const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.42, 6), woodMat);
          pL.position.set(-0.5, 0.71, -0.22);
          const pR = pL.clone();
          pR.position.x = 0.5;
          g.add(bar, awning, mug, pL, pR);
          break;
        }
        case 'gemology_board': {
          const table = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.54, 0.84), woodMat);
          table.position.y = 0.27;
          const cols = [0xf472b6, 0x38bdf8, 0xfacc15, 0x4ade80];
          for (let i = 0; i < 4; i++) {
            const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11), new THREE.MeshBasicMaterial({ color: cols[i] }));
            gem.position.set((i % 2 === 0 ? -0.18 : 0.18), 0.66, (i < 2 ? -0.18 : 0.18));
            g.add(gem);
          }
          g.add(table);
          break;
        }
        case 'alchemy_alembic': {
          const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.46, 8), stoneMat);
          stand.position.y = 0.23;
          const flask = new THREE.Mesh(
            new THREE.SphereGeometry(0.24, 12, 10),
            new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xa16207, emissiveIntensity: 0.65, transparent: true, opacity: 0.82 })
          );
          flask.position.y = 0.72;
          const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.28, 8), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.2 }));
          neck.position.y = 1.02;
          g.add(stand, flask, neck);
          inst.pulseMesh = flask;
          break;
        }
        case 'angel_quiz': {
          const lectern = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.82, 0.48), woodMat);
          lectern.position.y = 0.41;
          const scroll = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.34), new THREE.MeshBasicMaterial({ color: 0x60a5fa }));
          scroll.position.y = 0.86;
          scroll.rotation.x = 0.25;
          g.add(lectern, scroll);
          break;
        }
        case 'tycoon_vault': {
          const vault = new THREE.Mesh(
            new THREE.BoxGeometry(0.84, 0.76, 0.68),
            new THREE.MeshStandardMaterial({ color: 0x78350f, metalness: 0.65, roughness: 0.35 })
          );
          vault.position.y = 0.38;
          const dial = new THREE.Mesh(
            new THREE.CylinderGeometry(0.18, 0.18, 0.08, 12),
            new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.9, roughness: 0.2 })
          );
          dial.rotation.x = Math.PI / 2;
          dial.position.set(0, 0.44, 0.37);
          g.add(vault, dial);
          inst.spinner = dial;
          break;
        }
        case 'prismatic_wheel': {
          const base = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.98, 0.28), stoneMat);
          base.position.y = 0.49;
          const wheel = new THREE.Mesh(
            new THREE.TorusGeometry(0.44, 0.09, 6, 16),
            new THREE.MeshStandardMaterial({ color: 0xc084fc, emissive: 0x7e22ce, emissiveIntensity: 0.55, metalness: 0.5, roughness: 0.25 })
          );
          wheel.position.set(0, 1.08, 0.16);
          const hub = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
          hub.position.set(0, 1.08, 0.18);
          g.add(base, wheel, hub);
          inst.spinner = wheel;
          break;
        }
        case 'djinni_lamp': {
          const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.36, 8), stoneMat);
          plinth.position.y = 0.18;
          const lamp = new THREE.Mesh(
            new THREE.SphereGeometry(0.22, 12, 8),
            new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.9, roughness: 0.18 })
          );
          lamp.scale.set(1.4, 0.72, 0.95);
          lamp.position.y = 0.52;
          const smoke = new THREE.Mesh(new THREE.OctahedronGeometry(0.14), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
          smoke.position.set(0.24, 0.84, 0);
          g.add(plinth, lamp, smoke);
          inst.spinner = smoke;
          break;
        }
        case 'suspicious_sand': {
          const block = new THREE.Mesh(
            new THREE.BoxGeometry(0.84, 0.52, 0.84),
            new THREE.MeshStandardMaterial({ color: 0xd6b57c, roughness: 0.96 })
          );
          block.position.y = 0.26;
          const glint = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.18), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
          glint.position.set(0.14, 0.54, 0.08);
          g.add(block, glint);
          inst.pulseMesh = glint;
          break;
        }
        case 'fishing_pier': {
          const deck = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 1.12), woodMat);
          deck.position.y = 0.08;
          const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 1.48, 6), woodMat);
          rod.position.set(0.24, 0.72, 0.26);
          rod.rotation.x = 0.55;
          const bobber = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
          bobber.position.set(0.24, 0.36, 0.86);
          g.add(deck, rod, bobber);
          inst.pulseMesh = bobber;
          break;
        }
        case 'bee_nest': {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.44, 6), woodMat);
          post.position.y = 0.22;
          const hive = new THREE.Mesh(
            new THREE.BoxGeometry(0.68, 0.68, 0.68),
            new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.72 })
          );
          hive.position.y = 0.72;
          const hole = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.06), new THREE.MeshBasicMaterial({ color: 0x451a03 }));
          hole.position.set(0, 0.68, 0.35);
          g.add(post, hive, hole);
          break;
        }
        case 'composter_bin': {
          const bin = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.76, 0.76), woodMat);
          bin.position.y = 0.38;
          const mulch = new THREE.Mesh(
            new THREE.BoxGeometry(0.62, 0.12, 0.62),
            new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.92 })
          );
          mulch.position.y = 0.74;
          g.add(bin, mulch);
          break;
        }
        case 'brewing_stand': {
          const base = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.18, 0.68), stoneMat);
          base.position.y = 0.09;
          const rod = new THREE.Mesh(
            new THREE.CylinderGeometry(0.05, 0.05, 0.92, 6),
            new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.55 })
          );
          rod.position.y = 0.55;
          const bottle = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), new THREE.MeshBasicMaterial({ color: 0xf472b6 }));
          bottle.position.set(0.24, 0.32, 0);
          g.add(base, rod, bottle);
          inst.pulseMesh = bottle;
          break;
        }
        case 'smithing_table': {
          const base = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.68, 0.84), woodMat);
          base.position.y = 0.34;
          const top = new THREE.Mesh(
            new THREE.BoxGeometry(0.88, 0.14, 0.88),
            new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.3 })
          );
          top.position.y = 0.74;
          g.add(base, top);
          break;
        }
        case 'stonecutter_saw': {
          const slab = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.44, 0.82), stoneMat);
          slab.position.y = 0.22;
          const saw = new THREE.Mesh(
            new THREE.CylinderGeometry(0.26, 0.26, 0.05, 14),
            new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.2 })
          );
          saw.rotation.z = Math.PI / 2;
          saw.position.y = 0.56;
          g.add(slab, saw);
          inst.spinner = saw;
          break;
        }
        case 'piglin_barter': {
          const base = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.48, 0.42), new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.8 }));
          base.position.y = 0.24;
          const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.42), new THREE.MeshStandardMaterial({ color: 0xf4a29e, roughness: 0.75 }));
          head.position.y = 0.68;
          const ingot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.14), new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.9, roughness: 0.2 }));
          ingot.position.set(0, 0.98, 0);
          g.add(base, head, ingot);
          inst.spinner = ingot;
          break;
        }
        case 'trial_spawner': {
          const cage = new THREE.Mesh(
            new THREE.BoxGeometry(0.78, 0.78, 0.78),
            new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.72, roughness: 0.35, wireframe: true })
          );
          cage.position.y = 0.46;
          const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), new THREE.MeshBasicMaterial({ color: 0x2dd4bf }));
          core.position.y = 0.46;
          g.add(cage, core);
          inst.spinner = core;
          break;
        }
        case 'dripstone_cauldron': {
          const cauldron = new THREE.Mesh(
            new THREE.CylinderGeometry(0.42, 0.36, 0.56, 10),
            new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.82, roughness: 0.35 })
          );
          cauldron.position.y = 0.28;
          const fill = new THREE.Mesh(new THREE.CircleGeometry(0.35, 10), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
          fill.rotation.x = -Math.PI / 2;
          fill.position.y = 0.56;
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.48, 6), stoneMat);
          spike.rotation.x = Math.PI;
          spike.position.y = 1.28;
          g.add(cauldron, fill, spike);
          inst.pulseMesh = fill;
          break;
        }
        case 'sniffer_nest': {
          const nest = new THREE.Mesh(
            new THREE.TorusGeometry(0.42, 0.14, 6, 12),
            new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.95 })
          );
          nest.rotation.x = Math.PI / 2;
          nest.position.y = 0.12;
          const egg = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.45 }));
          egg.scale.y = 1.28;
          egg.position.y = 0.26;
          g.add(nest, egg);
          break;
        }
        case 'item_display': {
          const stand = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.88, 0.22), woodMat);
          stand.position.y = 0.44;
          const frame = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.08), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 }));
          frame.position.set(0, 0.68, 0.14);
          const relic = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshBasicMaterial({ color: 0x60a5fa }));
          relic.position.set(0, 0.68, 0.22);
          g.add(stand, frame, relic);
          inst.spinner = relic;
          break;
        }
        case 'marketplace_rack': {
          const frame = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.04, 0.42), woodMat);
          frame.position.y = 0.52;
          const bar = new THREE.Mesh(
            new THREE.CylinderGeometry(0.035, 0.035, 0.88, 8),
            new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.75, roughness: 0.25 })
          );
          bar.rotation.z = Math.PI / 2;
          bar.position.y = 0.82;
          const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.13), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
          gem.position.y = 1.24;
          g.add(frame, bar, gem);
          inst.spinner = gem;
          break;
        }
        case 'free_ugc_plinth': {
          const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.56, 8), stoneMat);
          plinth.position.y = 0.28;
          const hat = new THREE.Mesh(
            new THREE.CylinderGeometry(0.2, 0.34, 0.24, 10),
            new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.55 })
          );
          hat.position.y = 0.78;
          g.add(plinth, hat);
          inst.spinner = hat;
          break;
        }
        case 'promo_terminal': {
          const body = new THREE.Mesh(
            new THREE.BoxGeometry(0.62, 1.08, 0.46),
            new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.35 })
          );
          body.position.y = 0.54;
          const screen = new THREE.Mesh(
            new THREE.BoxGeometry(0.46, 0.3, 0.06),
            new THREE.MeshBasicMaterial({ color: 0xa78bfa })
          );
          screen.position.set(0, 0.82, 0.24);
          g.add(body, screen);
          inst.pulseMesh = screen;
          break;
        }
        case 'event_hub_gate': {
          const postL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.56, 0.18), stoneMat);
          postL.position.set(-0.56, 0.78, 0);
          const postR = postL.clone();
          postR.position.x = 0.56;
          const beam = new THREE.Mesh(
            new THREE.BoxGeometry(1.42, 0.22, 0.26),
            new THREE.MeshStandardMaterial({ color: 0x14b8a6, emissive: 0x0f766e, emissiveIntensity: 0.45 })
          );
          beam.position.y = 1.56;
          const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.14), new THREE.MeshBasicMaterial({ color: 0x5eead4 }));
          star.position.y = 1.05;
          g.add(postL, postR, beam, star);
          inst.spinner = star;
          break;
        }
        case 'hunt_badge_stand': {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.92, 6), stoneMat);
          col.position.y = 0.46;
          const badge = new THREE.Mesh(
            new THREE.CylinderGeometry(0.28, 0.28, 0.08, 12),
            new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.9, roughness: 0.2, emissive: 0x92400e, emissiveIntensity: 0.4 })
          );
          badge.rotation.x = Math.PI / 2;
          badge.position.y = 1.18;
          g.add(col, badge);
          inst.spinner = badge;
          break;
        }
        case 'timed_gift_box': {
          const box = new THREE.Mesh(
            new THREE.BoxGeometry(0.68, 0.62, 0.68),
            new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.45 })
          );
          box.position.y = 0.31;
          const ribbonMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
          const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.71, 0.64, 0.12), ribbonMat);
          r1.position.y = 0.32;
          const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.64, 0.71), ribbonMat);
          r2.position.y = 0.32;
          const bow = new THREE.Mesh(new THREE.OctahedronGeometry(0.14), ribbonMat);
          bow.position.y = 0.72;
          g.add(box, r1, r2, bow);
          inst.pulseMesh = bow;
          break;
        }
        case 'ugc_prize_wheel': {
          const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.78, 0.36), stoneMat);
          base.position.y = 0.39;
          const wheel = new THREE.Mesh(
            new THREE.TorusGeometry(0.44, 0.1, 8, 16),
            new THREE.MeshStandardMaterial({ color: 0xc084fc, emissive: 0x6b21a8, emissiveIntensity: 0.4, metalness: 0.5 })
          );
          wheel.position.set(0, 1.04, 0.16);
          g.add(base, wheel);
          inst.spinner = wheel;
          break;
        }
        case 'gift_card_stand': {
          const rack = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.94, 0.24), woodMat);
          rack.position.y = 0.47;
          const cardMat = new THREE.MeshBasicMaterial({ color: 0xfb923c });
          const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 0.04), cardMat);
          c1.position.set(-0.14, 0.72, 0.14);
          const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 0.04), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
          c2.position.set(0.14, 0.72, 0.14);
          g.add(rack, c1, c2);
          break;
        }
        case 'limited_trader': {
          const desk = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.66, 0.54), woodMat);
          desk.position.y = 0.33;
          const coinL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 10), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
          coinL.rotation.x = Math.PI / 2;
          coinL.position.set(-0.22, 0.9, 0);
          const coinR = new THREE.Mesh(new THREE.OctahedronGeometry(0.13), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
          coinR.position.set(0.22, 0.9, 0);
          g.add(desk, coinL, coinR);
          inst.spinner = coinR;
          break;
        }
        case 'ugc_studio_desk': {
          const desk = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.68, 0.62), woodMat);
          desk.position.y = 0.34;
          const model = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.18),
            new THREE.MeshStandardMaterial({ color: 0x60a5fa, emissive: 0x1d4ed8, emissiveIntensity: 0.45, roughness: 0.3 })
          );
          model.position.y = 0.94;
          g.add(desk, model);
          inst.spinner = model;
          break;
        }
        case 'egg_hatchery': {
          const pad = new THREE.Mesh(
            new THREE.CylinderGeometry(0.46, 0.54, 0.24, 10),
            new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 })
          );
          pad.position.y = 0.12;
          const egg = new THREE.Mesh(
            new THREE.SphereGeometry(0.26, 12, 10),
            new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xca8a04, emissiveIntensity: 0.25, roughness: 0.32 })
          );
          egg.scale.y = 1.32;
          egg.position.y = 0.52;
          g.add(pad, egg);
          inst.pulseMesh = egg;
          break;
        }
        case 'login_streak_clock': {
          const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.74, 8), stoneMat);
          stand.position.y = 0.37;
          const dial = new THREE.Mesh(
            new THREE.CylinderGeometry(0.32, 0.32, 0.1, 14),
            new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x059669, emissiveIntensity: 0.45, metalness: 0.6 })
          );
          dial.rotation.x = Math.PI / 2;
          dial.position.y = 1.02;
          g.add(stand, dial);
          inst.spinner = dial;
          break;
        }
        case 'stealth_barrel': {
          const cask = new THREE.Mesh(
            new THREE.CylinderGeometry(0.42, 0.38, 0.96, 10),
            new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 })
          );
          cask.position.y = 0.48;
          const band = new THREE.Mesh(
            new THREE.TorusGeometry(0.41, 0.04, 6, 14),
            new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.35 })
          );
          band.rotation.x = Math.PI / 2;
          band.position.y = 0.62;
          g.add(cask, band);
          break;
        }
        case 'disguise_wardrobe': {
          const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.84, 0.52), woodMat);
          trunk.position.y = 0.42;
          const clasp = new THREE.Mesh(
            new THREE.BoxGeometry(0.22, 0.18, 0.58),
            new THREE.MeshStandardMaterial({ color: 0xa78bfa, emissive: 0x6d28d9, emissiveIntensity: 0.4, metalness: 0.6 })
          );
          clasp.position.y = 0.52;
          g.add(trunk, clasp);
          break;
        }
        case 'signal_jammer': {
          const base = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.48, 0.56), stoneMat);
          base.position.y = 0.24;
          const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.88, 8), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.8 }));
          mast.position.y = 0.88;
          const beacon = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.16),
            new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.6 })
          );
          beacon.position.y = 1.38;
          g.add(base, mast, beacon);
          inst.spinner = beacon;
          break;
        }
        case 'weather_vane': {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.35, 8), stoneMat);
          pole.position.y = 0.675;
          const arrow = new THREE.Mesh(
            new THREE.BoxGeometry(0.78, 0.1, 0.08),
            new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x0369a1, emissiveIntensity: 0.35, metalness: 0.7 })
          );
          arrow.position.y = 1.36;
          g.add(pole, arrow);
          inst.spinner = arrow;
          break;
        }
        case 'parry_dummy': {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.25, 8), woodMat);
          post.position.y = 0.625;
          const cross = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.16, 0.16), woodMat);
          cross.position.y = 0.92;
          const helm = new THREE.Mesh(
            new THREE.SphereGeometry(0.2, 10, 8),
            new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.5 })
          );
          helm.position.y = 1.34;
          g.add(post, cross, helm);
          break;
        }
        case 'oil_brazier': {
          const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.28, 0.42, 8), stoneMat);
          bowl.position.y = 0.38;
          const flame = new THREE.Mesh(
            new THREE.ConeGeometry(0.28, 0.56, 8),
            new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.75, roughness: 0.25 })
          );
          flame.position.y = 0.84;
          g.add(bowl, flame);
          inst.pulseMesh = flame;
          break;
        }
        case 'boss_totem': {
          const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.48, 0.48), stoneMat);
          pillar.position.y = 0.74;
          const crown = new THREE.Mesh(
            new THREE.TorusKnotGeometry(0.18, 0.055, 32, 6),
            new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xbe123c, emissiveIntensity: 0.65, metalness: 0.5 })
          );
          crown.position.y = 1.72;
          g.add(pillar, crown);
          inst.spinner = crown;
          break;
        }
        case 'reality_rift': {
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.46, 0.08, 10, 20),
            new THREE.MeshStandardMaterial({ color: 0xc084fc, emissive: 0x7e22ce, emissiveIntensity: 0.7, metalness: 0.6 })
          );
          ring.position.y = 0.86;
          const core = new THREE.Mesh(
            new THREE.IcosahedronGeometry(0.24),
            new THREE.MeshStandardMaterial({ color: 0xe879f9, emissive: 0xa21caf, emissiveIntensity: 0.55 })
          );
          core.position.y = 0.86;
          g.add(ring, core);
          inst.spinner = ring;
          inst.pulseMesh = core;
          break;
        }
        case 'loadout_rack': {
          const frame = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.14, 0.42), woodMat);
          frame.position.y = 0.07;
          const bar = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.96, 0.14), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.65, roughness: 0.4 }));
          bar.position.y = 0.62;
          g.add(frame, bar);
          break;
        }
        case 'companion_horn': {
          const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.62, 8), stoneMat);
          plinth.position.y = 0.31;
          const horn = new THREE.Mesh(
            new THREE.ConeGeometry(0.18, 0.68, 10),
            new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xb45309, emissiveIntensity: 0.4, metalness: 0.75 })
          );
          horn.rotation.z = -Math.PI * 0.38;
          horn.position.y = 0.82;
          g.add(plinth, horn);
          inst.pulseMesh = horn;
          break;
        }
        case 'accessibility_bell': {
          const arch = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.07, 8, 16, Math.PI), woodMat);
          arch.position.y = 0.68;
          const bell = new THREE.Mesh(
            new THREE.ConeGeometry(0.24, 0.38, 12),
            new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x15803d, emissiveIntensity: 0.4, metalness: 0.7 })
          );
          bell.position.y = 0.86;
          g.add(arch, bell);
          inst.pulseMesh = bell;
          break;
        }
        case 'season_monolith': {
          const slab = new THREE.Mesh(
            new THREE.BoxGeometry(0.56, 1.56, 0.24),
            new THREE.MeshStandardMaterial({ color: 0x0f766e, emissive: 0x14b8a6, emissiveIntensity: 0.32, roughness: 0.45, metalness: 0.4 })
          );
          slab.position.y = 0.78;
          const orb = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.18),
            new THREE.MeshStandardMaterial({ color: 0x2dd4bf, emissive: 0x0d9488, emissiveIntensity: 0.7 })
          );
          orb.position.y = 1.76;
          g.add(slab, orb);
          inst.spinner = orb;
          break;
        }
      }

      // Stamp interaction ID recursively so direct clicks hit immediately
      g.traverse((obj) => {
        obj.userData.worldStationId = id;
      });

      this.root.add(g);
      this.stations.push(inst);
    });
  }

  public animate(timeSec: number, dt: number): void {
    for (const st of this.stations) {
      if (st.lidPivot && st.targetOpenAngle !== undefined) {
        st.lidPivot.rotation.x += (st.targetOpenAngle - st.lidPivot.rotation.x) * Math.min(1, dt * 8);
      }
      if (st.spinner) {
        st.spinner.rotation.y += dt * 1.4;
        if (st.kind === 'shrine_relic' || st.kind === 'dig_spot') {
          st.spinner.position.y = (st.kind === 'shrine_relic' ? 1.44 : 0.32) + Math.sin(timeSec * 2.8) * 0.06;
        }
      }
      if (st.pulseMesh) {
        const s = 1 + Math.sin(timeSec * 2.8) * 0.06;
        st.pulseMesh.scale.setScalar(s);
      }
      if (st.broken && st.respawnTimer !== undefined) {
        st.respawnTimer -= dt;
        if (st.respawnTimer <= 0) {
          st.broken = false;
          st.respawnTimer = undefined;
          if (st.bodyMesh) st.bodyMesh.visible = true;
          if (st.lidPivot) st.targetOpenAngle = 0;
        }
      }
    }
  }

  public findNearestStation(px: number, py: number, pz: number): WorldStationInstance | null {
    const realm: WorldLootRealm = py < -2.0 ? 'underworld' : 'overworld';
    let best: WorldStationInstance | null = null;
    let bestDist = Infinity;
    for (const st of this.stations) {
      if (st.realm !== realm) continue;
      if (st.broken) continue;
      const d = Math.hypot(px - st.x, pz - st.z);
      if (d <= st.radius && d < bestDist) {
        bestDist = d;
        best = st;
      }
    }
    return best;
  }

  public getStationById(id: string): WorldStationInstance | null {
    return this.stations.find((s) => s.id === id) ?? null;
  }

  public interactWithStation(id: string, world: MinecraftWorldState | null | undefined): WorldStationEventPayload | null {
    const st = this.getStationById(id);
    if (!st || !world || st.broken) return null;

    const meta = WORLD_LOOT_META[st.kind];
    const outcome = applyWorldLootToSurvivalPlayer(world, st.kind, st.realm, Math.random, this.pacingConfig);
    const calibratedRespawn = computeCalibratedRespawnSec(st.kind, meta.respawnSec, this.pacingConfig);

    if (outcome.ok) {
      if (
        st.kind === 'standard_chest' ||
        st.kind === 'locked_chest' ||
        st.kind === 'puzzle_chest' ||
        st.kind === 'albhed_chest' ||
        st.kind === 'mimic_chest' ||
        st.kind === 'sunken_chest' ||
        st.kind === 'omega_chest'
      ) {
        st.targetOpenAngle = -1.72;
      }
      if (
        st.kind === 'clay_pot' ||
        st.kind === 'wooden_crate' ||
        st.kind === 'supply_barrel' ||
        st.kind === 'tall_grass' ||
        st.kind === 'wild_mushroom' ||
        st.kind === 'ice_cache' ||
        st.kind === 'butterfly_cluster' ||
        st.kind === 'ore_vein'
      ) {
        st.broken = true;
        st.respawnTimer = calibratedRespawn ?? 12;
        if (st.bodyMesh) st.bodyMesh.visible = false;
      } else if (calibratedRespawn) {
        st.broken = true;
        st.respawnTimer = calibratedRespawn;
      }
    }

    return {
      stationId: st.id,
      realm: st.realm,
      kind: st.kind,
      ok: outcome.ok,
      headline: outcome.headline,
      detail: outcome.detail,
      summary: formatLootSummary(outcome),
      itemsGranted: outcome.itemsGranted,
      usedItems: outcome.usedItems,
      colorHex: outcome.colorHex,
      x: st.x,
      y: st.y + 0.9,
      z: st.z,
    };
  }

  public dispose(): void {
    stopWorldMacroSynth();
    if (this.surfaces) {
      for (const pair of Object.values(this.surfaces)) {
        pair.map.dispose();
        pair.normalMap.dispose();
      }
      this.surfaces = null;
    }
    this.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments || obj instanceof THREE.Sprite) {
        obj.geometry?.dispose?.();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => m?.dispose?.());
      }
    });
  }
}

export { buildCurvedStoneArchGeometry };
