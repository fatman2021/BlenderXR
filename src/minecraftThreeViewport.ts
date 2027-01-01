import * as THREE from 'three';
import {
  WorldStationsManager,
  buildCurvedStoneArchGeometry,
  type WorldStationEventPayload,
} from './worldStations3D';
import type { GenreEconomyId, ProgressionPacingConfig } from './progressionPacingEngine';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  MIN_PROCEDURAL_VIDEO_SECONDS,
  buildDetailedSceneObjectsForViewport,
  evaluateCinematicTimeline,
  type DetailedViewportSceneBundle,
  type SceneDescription3D,
} from './procedural3dSceneBuilder';
import { mintUniqueGenerationSeed } from './sceneUniquenessEngine';
import type { GeometryPipelineMode } from './aaaGeometryPipeline';
import type { GraphicsQualityStandardId } from './apolloGraphicsStandard';
import type { CardinalDir, ChargeStrength, SimulatedCellState } from './redstoneFundamentals';
import {
  BLOCK_CRAFT_CATALOG,
  generate16x16FacePixels,
  type BlockFaceKind,
  type BlockTextureStyle,
  type CopperStage,
} from './minecraftBlockCraft';
import {
  MINECRAFT_PLACEABLE_ITEMS,
  type BlockFaceOrientation,
  type BlockSurfaceOverlay,
  type MinecraftCellMeta,
  type MinecraftWorldState,
} from './minecraftSimulator';
import type { ArchitecturalProp } from './minecraftBuildCraft';
import type { RedstoneColorMatrixPayload } from './viewportTabSync';
import {
  BED_HOLE_CENTER,
  CHUNK_SIZE,
  RABBIT_HOLE_CENTER,
  UNDERWORLD_FLOOR_Y,
  WATER_LEVEL,
  WORLD_MAX_Y,
  WORLD_MIN_Y,
  attackEndlessMob,
  ensureEndlessEntitiesInRadius,
  getBaseVoxelAt,
  getEndlessSurfaceHeightAt,
  getEndlessVoxelParticleColor,
  getVoxelAt,
  isBedHoleShaftXZ,
  isCoreArenaXZ,
  isRabbitHoleShaftXZ,
  mineEndlessVoxel,
  placeEndlessVoxel,
  raycastEndlessVoxels,
  sampleEndlessColumn,
  stepEndlessEntities,
  type EndlessBiomeId,
  type MobCombatFeedback,
  type WorldVoxelKind,
} from './minecraftEndlessWorld';
import {
  BUILTIN_CLIMBABLE_VOLUMES,
  classifyVoxelClimbSurface,
  createInitialClimbingState,
  findClimbableVolumeAt,
  sampleClimbPlatformHeight,
  stepClimbingPhysics,
  type ClimbSurfaceKind,
  type ClimbableVolume,
  type ClimbingState,
} from './climbingEngine';
import { evaluateReactiveKinematics } from './proceduralOperatorEngine';
import type { WorldEntity } from './minecraftSurvivalGuide';
import {
  UNIFIED_COMPOUNDS,
  getUnifiedCompoundAtXZ,
  isAnyCompoundPadXZ,
  isCausewayColumnXZ,
  sampleCompoundWalkHeightAt,
  type DistrictGateStatus,
  type UnifiedDistrictId,
} from './unifiedMinecraftWorld';
import {
  BLOCK_CATALOG,
  getBlock,
  type Facing6,
  type VoxelBlock,
  type VoxelWorldState,
} from './redstoneVoxelEngine';
import {
  APPLE2_PALETTE,
  ROOM_H,
  ROOM_W,
  type RobotId,
  type RobotOdysseyWorld,
} from './robotOdysseyEngine';
import type { RobloxPlaceState } from './robloxEngine';
import type { WorcesterWalkthroughState } from './worcesterWalkthroughEngine';
import { getEndlessUnderworldRoom, type HybridGameState } from './hybridWorldEngine';
import {
  RelicRoadsUnifiedGroup,
  type RelicRoadsSyncSnapshot,
} from './relicRoadsUnifiedMesh';
import {
  RelicRoadsV56UnifiedGroup,
  type RelicV56SyncSnapshot,
} from './relicRoadsV56UnifiedMesh';
import {
  MerchantsJourneyUnifiedGroup,
  type MerchantsSyncSnapshot,
} from './merchantsJourneyUnifiedMesh';
import {
  merchantsLocalToWorldXZ,
  relicLocalToWorldXZ,
  relicV56LocalToWorldXZ,
} from './unifiedMinecraftWorld';
import {
  createWonderlandNarrativeState,
  getWonderlandCharacterById,
  getWonderlandCharactersInRoom,
  type WonderlandCharacterId,
  type WonderlandNarrativeState,
} from './wonderlandCharacters';
import {
  applyWonderlandRigPose,
  buildLivingActorRig3D,
  buildUnderworldSentryRig3D,
  buildWonderlandCharacterRig3D,
  buildWonderlandRoomProps3D,
  createSpeechBubble3D,
  setRigSpeechLine,
  updateLivingActorRig3D,
  updateSpeechBubbleVisual3D,
  type LivingActorRig3D,
  type SpeechBubbleVisual3D,
  type UnderworldSentryRig3D,
  type WonderlandCharacterRig3D,
} from './wonderlandCharacterMeshes';
import {
  assignBiologicalSexForId,
  getDialogueBankForMobOrEnemy,
  getVoiceProfileForActorKind,
  type BiologicalSex,
  type LivingActorsState,
} from './livingActorsEngine';
import {
  PLAYER_UNDERWORLD_RADIUS,
  UNDERWORLD_SENTRY_PROFILE,
  buildSentryCanonPassageEvent,
  computeFacingYawToward,
  estimateSpeechDurationSec,
  findNearestInteractableWonderlandCharacter,
  getCharacterPhysicsProfile,
  resolvePlayerCharacterCollision,
  shortestAngleDelta,
  stepUnderworldCharacterInteraction,
  type UnderworldInteractionEvent,
} from './underworldInteraction';

export type MinecraftCameraMode = 'fpv' | 'third_person' | 'orbit';

export interface UnifiedCompoundsSyncPayload {
  voxelWorld: VoxelWorldState;
  selectedVoxelCoord: [number, number, number] | null;
  odysseyWorld: RobotOdysseyWorld;
  robloxPlace: RobloxPlaceState;
  worcesterSim: WorcesterWalkthroughState;
  hybridGame: HybridGameState;
  relicState?: RelicRoadsSyncSnapshot | null;
  relicV56State?: RelicV56SyncSnapshot | null;
  merchantsState?: MerchantsSyncSnapshot | null;
  odysseyMazeLocked?: boolean;
  districtGates?: Record<UnifiedDistrictId, DistrictGateStatus>;
  underworldCollectedKeys?: string[];
  wonderlandState?: WonderlandNarrativeState;
  showSignals?: boolean;
  showChargeXRay?: boolean;
  showGrid?: boolean;
  toolMode?: string;
  selectedFacing?: string;
  selectedBlock?: string;
}

export interface MinecraftTargetedVoxel {
  row: number;
  col: number;
  base: string;
  top: string;
  ore: string;
  faceOrientation?: BlockFaceOrientation;
  surfaceOverlay?: BlockSurfaceOverlay;
  entityKind?: string;
  mobId?: string;
  voxelCoord?: [number, number, number];
  odysseyRobotId?: RobotId;
  robloxPartId?: string;
  worcesterInteractableId?: string;
  relicInteractId?: string;
  relicEnemyId?: string;
  relicV56InteractId?: string;
  relicV56EnemyId?: string;
  merchantsInteractId?: string;
  merchantsEnemyId?: string;
  crossRealmDistrictId?: UnifiedDistrictId;
  underworldAction?: 'exit_surface' | 'drink_me' | 'eat_me' | 'bed_fall';
  wonderlandCharId?: WonderlandCharacterId;
  underworldSentryIndex?: number;
  livingActorId?: string;
  worldStationId?: string;
  compoundLabel?: string;
  endlessPos?: {
    wx: number;
    wy: number;
    wz: number;
    voxel: WorldVoxelKind;
    normal: [number, number, number];
  };
  wirePower: number;
  mechanismActive: boolean;
  repeaterLocked: boolean;
  containerFill: number;
  hitY: number;
  isBaseHit: boolean;
  isCeilingHit?: boolean;
  elevation?: number;
  ceilingBlock?: 'none' | 'stone' | 'wood' | 'slime' | 'glass' | 'glowstone' | 'slab';
  overheadWire?: boolean;
  wireShape?: string;
  cutDirs?: string[];
  feedbackLoop?: boolean;
  dir?: string;
  chargeStrength?: ChargeStrength;
  baseChargedStrength?: ChargeStrength;
  isPowered?: boolean;
  isActivated?: boolean;
  isOCB?: boolean;
}

export interface MinecraftViewportCallbacks {
  onPlayerGridStep?: (dr: number, dc: number) => void;
  onMineVoxel?: (row: number, col: number) => void;
  onUseOrPlaceVoxel?: (row: number, col: number, action: 'use_or_place' | 'place_only' | 'use_only') => void;
  onRotateVoxel?: (row: number, col: number) => void;
  onAdjustElevation?: (row: number, col: number, delta: 1 | -1) => void;
  onEndlessWorldMutated?: () => void;
  onCombatUpdate?: (feedback: MobCombatFeedback) => void;
  onPlayerWorldMove?: (x: number, y: number, z: number, biome: EndlessBiomeId, districtId: UnifiedDistrictId | null) => void;
  onDistrictChanged?: (districtId: UnifiedDistrictId | null) => void;
  onVoxelSelect?: (x: number, y: number, z: number) => void;
  onVoxelInteract?: (x: number, y: number, z: number) => void;
  onVoxelPlace?: (x: number, y: number, z: number, facing: Facing6) => void;
  onVoxelMine?: (x: number, y: number, z: number) => void;
  onSelectOdysseyRobot?: (robotId: RobotId) => void;
  onSelectRobloxPart?: (partId: string) => void;
  onSelectWorcesterInteractable?: (interactableId: string) => void;
  onRelicInteract?: (interactId: string) => void;
  onRelicAttackEnemy?: (enemyId: string) => void;
  onRelicV56Interact?: (interactId: string) => void;
  onRelicV56AttackEnemy?: (enemyId: string) => void;
  onMerchantsInteract?: (interactId: string) => void;
  onMerchantsAttackEnemy?: (enemyId: string) => void;
  onNavigateDistrict?: (districtId: UnifiedDistrictId) => void;
  onEnterUnderworldBedFall?: () => void;
  onEnterUnderworldRabbitHole?: () => void;
  onExitUnderworldToOverworld?: () => void;
  onAliceConsumablePicked?: (kind: 'drink_me' | 'eat_me') => void;
  onWonderlandInteract?: (charId: WonderlandCharacterId) => void;
  onLivingActorInteract?: (actorId: string, action: 'talk' | 'attack') => void;
  onUnderworldSpeechEvent?: (ev: UnderworldInteractionEvent) => void;
  onLocationGateBlocked?: (message: string) => void;
  onUnderworldRoomEntered?: (rx: number, rz: number) => void;
  onTaskGateBlocked?: (districtId: UnifiedDistrictId, requirementText: string) => void;
  onHoverVoxelChange?: (target: MinecraftTargetedVoxel | null) => void;
  onHotbarWheel?: (deltaSlot: number) => void;
  onCameraModeChange?: (mode: MinecraftCameraMode) => void;
  onCrouchChange?: (crouching: boolean) => void;
  onClimbStateChange?: (state: ClimbingState) => void;
  onWorldStationPromptChange?: (prompt: { id: string; prompt: string; realm: 'overworld' | 'underworld' } | null) => void;
  onWorldStationEvent?: (payload: WorldStationEventPayload) => void;
  onToggleCrafting?: () => void;
  onEatFood?: () => void;
  onToggleShield?: () => void;
}

export interface SkyAtmosphereParams {
  skyHex: string;
  fogHex: string;
  sunIntensity: number;
  ambientIntensity: number;
  sunAngleRad: number;
  isNight: boolean;
}

export const CHUNK_COLS = 10;
export const CHUNK_ROWS = 6;
export const OUTER_RADIUS_X = 11;
export const OUTER_RADIUS_Z = 9;

export function gridCellToWorld(row: number, col: number): { x: number; z: number } {
  return {
    x: col - 4.5,
    z: row - 2.5,
  };
}

export function voxelWorldToCell(x: number, z: number): { row: number; col: number } {
  return {
    row: Math.floor(z + 3),
    col: Math.floor(x + 5),
  };
}

export function clampPlayerWorldPos(x: number, z: number): { x: number; z: number } {
  return {
    x: Math.max(-7.4, Math.min(7.4, x)),
    z: Math.max(-5.4, Math.min(5.8, z)),
  };
}

export function facingToYaw(facing: CardinalDir): number {
  switch (facing) {
    case 'N':
      return 0; // looking toward -Z
    case 'E':
      return -Math.PI / 2; // looking toward +X
    case 'S':
      return Math.PI; // looking toward +Z
    case 'W':
    default:
      return Math.PI / 2; // looking toward -X
  }
}

export function yawToFacing(yaw: number): CardinalDir {
  const fx = -Math.sin(yaw);
  const fz = -Math.cos(yaw);
  if (Math.abs(fx) >= Math.abs(fz)) {
    return fx >= 0 ? 'E' : 'W';
  }
  return fz <= 0 ? 'N' : 'S';
}

export function skyColorForLightLevel(skyLight: number): SkyAtmosphereParams {
  const t = Math.max(0, Math.min(1, skyLight / 15));
  const cDay = new THREE.Color('#78b4ff');
  const cDusk = new THREE.Color('#c87654');
  const cNight = new THREE.Color('#0a1126');

  const outSky = new THREE.Color();
  if (t < 0.5) {
    outSky.copy(cNight).lerp(cDusk, t * 2);
  } else {
    outSky.copy(cDusk).lerp(cDay, (t - 0.5) * 2);
  }
  const outFog = outSky.clone().lerp(new THREE.Color(t < 0.35 ? '#0f172a' : '#dbeafe'), 0.16);
  const skyHex = '#' + outSky.getHexString();
  const fogHex = '#' + outFog.getHexString();

  return {
    skyHex,
    fogHex,
    sunIntensity: 0.40 + t * 1.45,
    ambientIntensity: 0.28 + t * 0.26, // balanced PBR fill matching zero-washout studio exposure
    sunAngleRad: (t - 0.15) * Math.PI * 0.85,
    isNight: skyLight <= 5,
  };
}

export function computeMinecraftCameraPose(
  mode: MinecraftCameraMode,
  playerX: number,
  playerY: number,
  playerZ: number,
  yaw: number,
  pitch: number,
  crouching: boolean,
  orbitDistance = 8.2
): { position: [number, number, number]; target: [number, number, number] } {
  const eyeOffset = crouching ? 1.28 : 1.62;
  const clampedPitch = Math.max(-1.28, Math.min(1.22, pitch));
  const dirX = -Math.sin(yaw) * Math.cos(clampedPitch);
  const dirY = Math.sin(clampedPitch);
  const dirZ = -Math.cos(yaw) * Math.cos(clampedPitch);

  if (mode === 'fpv') {
    const eyeY = playerY + eyeOffset;
    return {
      position: [playerX, eyeY, playerZ],
      target: [playerX + dirX * 5, eyeY + dirY * 5, playerZ + dirZ * 5],
    };
  }

  if (mode === 'third_person') {
    const dist = 3.4;
    const focusY = playerY + (crouching ? 1.15 : 1.42);
    const camX = playerX - dirX * dist;
    const camY = Math.max(1.35, focusY - dirY * dist + 0.55);
    const camZ = playerZ - dirZ * dist;
    return {
      position: [camX, camY, camZ],
      target: [playerX + dirX * 1.4, focusY + dirY * 0.6, playerZ + dirZ * 1.4],
    };
  }

  // Orbit mode centered on player
  const orbitPitch = Math.max(-1.35, Math.min(-0.18, clampedPitch));
  const cosP = Math.cos(orbitPitch);
  const nearCenter = Math.hypot(playerX, playerZ) < 10;
  const cx = nearCenter ? 0 : playerX;
  const cy = nearCenter ? 1.25 : playerY + 0.8;
  const cz = nearCenter ? 0 : playerZ;
  return {
    position: [
      cx + Math.sin(yaw) * cosP * orbitDistance,
      cy - Math.sin(orbitPitch) * orbitDistance,
      cz + Math.cos(yaw) * cosP * orbitDistance,
    ],
    target: [cx, cy, cz],
  };
}

// ---------- Deterministic 16x16 Minecraft Texture Generator ----------

function hash2d(x: number, y: number, seed: number): number {
  const n = Math.sin((x + 1) * 12.9898 + (y + 1) * 78.233 + seed * 37.719) * 43758.5453;
  return n - Math.floor(n);
}

const CATALOG_TEX_IDS = new Set(BLOCK_CRAFT_CATALOG.map((b) => b.id));

export function build16x16PixelsExtra(
  texId: string,
  face: BlockFaceKind,
  style: BlockTextureStyle,
  copperStage: CopperStage
): string[][] {
  const normalizedId = texId === 'daylight_detector_block' ? 'daylight_detector' : texId;
  // Reuse the curated workstation / copper / hidden texture catalog generator first
  if (CATALOG_TEX_IDS.has(normalizedId)) {
    return generate16x16FacePixels(normalizedId, face, style, copperStage);
  }

  const px: string[][] = Array.from({ length: 16 }, () => Array(16).fill('#7c7c7c'));
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const n = hash2d(x, y, texId.length * 13 + (face === 'top' ? 1 : face === 'side' ? 2 : 3));
      const border = x === 0 || x === 15 || y === 0 || y === 15;
      if (texId === 'wood' || texId === 'oak_planks') {
        const plankRow = y % 4 === 0;
        const seam = (y < 8 && x === 7) || (y >= 8 && x === 13);
        px[y][x] = plankRow || seam ? '#6b4d29' : n > 0.6 ? '#b88f56' : n < 0.25 ? '#96703d' : '#a8814a';
      } else if (texId === 'oak_log') {
        if (face === 'top' || face === 'bottom') {
          const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
          px[y][x] = d > 6 ? '#543c23' : d % 2 < 1 ? '#b68e58' : '#967142';
        } else {
          const bark = x % 3 === 0 && n > 0.35;
          px[y][x] = bark ? '#4b351e' : n > 0.65 ? '#755331' : '#634527';
        }
      } else if (texId === 'oak_leaves') {
        px[y][x] = n > 0.72 ? '#2b5e1c' : n < 0.28 ? '#4e9133' : '#3d7a27';
      } else if (texId === 'glass') {
        const glint = (x === 3 && y === 3) || (x === 4 && y === 4) || (x === 11 && y === 11);
        px[y][x] = border ? '#9ed4e6' : glint ? '#ffffff' : '#bfe8f5';
      } else if (texId === 'bedrock') {
        px[y][x] = n > 0.66 ? '#262629' : n < 0.28 ? '#5c5c63' : '#3d3d42';
      } else if (texId === 'redstone_block') {
        const bevel = x <= 1 || x >= 14 || y <= 1 || y >= 14;
        px[y][x] = bevel ? '#8a0f0f' : n > 0.78 ? '#ff5447' : n < 0.25 ? '#a81414' : '#d62222';
      } else if (texId === 'redstone_ore' || texId === 'redstone_ore_lit') {
        const lit = texId === 'redstone_ore_lit';
        const speck =
          (x >= 3 && x <= 5 && y >= 3 && y <= 5 && n > 0.4) ||
          (x >= 10 && x <= 12 && y >= 5 && y <= 8 && n > 0.35) ||
          (x >= 5 && x <= 8 && y >= 10 && y <= 12 && n > 0.35);
        px[y][x] = speck ? (lit ? '#ff4242' : '#c91818') : n > 0.6 ? '#858585' : '#6e6e6e';
      } else if (texId === 'deepslate_redstone_ore' || texId === 'deepslate_redstone_ore_lit') {
        const lit = texId === 'deepslate_redstone_ore_lit';
        const speck =
          (x >= 3 && x <= 5 && y >= 4 && y <= 6 && n > 0.35) ||
          (x >= 10 && x <= 12 && y >= 9 && y <= 12 && n > 0.35);
        px[y][x] = speck ? (lit ? '#ff4a4a' : '#b91c1c') : n > 0.65 ? '#484852' : '#34343c';
      } else if (texId === 'redstone_lamp_off' || texId === 'redstone_lamp_on') {
        const on = texId === 'redstone_lamp_on';
        const frame = border || (x === 7 && y === 7 && !on);
        if (frame) {
          px[y][x] = on ? '#7a4d22' : '#4a311e';
        } else {
          const inner = x >= 4 && x <= 11 && y >= 4 && y <= 11;
          px[y][x] = on
            ? inner
              ? n > 0.7 ? '#fff8cc' : '#fde047'
              : '#f59e0b'
            : inner
              ? '#855830'
              : '#634123';
        }
      } else if (texId === 'tnt') {
        if (face === 'top' || face === 'bottom') {
          px[y][x] = border ? '#991b1b' : (x + y) % 3 === 0 ? '#78716c' : '#b91c1c';
        } else if (y >= 5 && y <= 10) {
          const letter =
            (y >= 6 && y <= 9 && (x === 3 || x === 12)) ||
            (y === 6 && ((x >= 2 && x <= 4) || (x >= 11 && x <= 13))) ||
            (y >= 6 && y <= 9 && (x === 6 || x === 9 || (x === 7 && y === 7) || (x === 8 && y === 8)));
          px[y][x] = letter ? '#18181b' : '#f4f4f5';
        } else {
          px[y][x] = x % 2 === 0 ? '#b91c1c' : '#dc2626';
        }
      } else if (texId === 'chest') {
        if (face === 'side' && x >= 7 && x <= 8 && y >= 5 && y <= 8) {
          px[y][x] = '#e2e8f0'; // silver clasp
        } else {
          px[y][x] = border ? '#593b1a' : n > 0.6 ? '#ad793c' : '#92632d';
        }
      } else if (texId === 'observer') {
        if (face === 'side' && x >= 4 && x <= 11 && y >= 4 && y <= 11) {
          const eye = (x === 5 || x === 10) && y === 6;
          const mouth = y === 9 && x >= 6 && x <= 9;
          px[y][x] = eye ? '#f8fafc' : mouth ? '#1e293b' : '#475569';
        } else if (face === 'top') {
          const arrow = x === 7 || x === 8 || (y === 4 && x >= 5 && x <= 10);
          px[y][x] = arrow ? '#dc2626' : '#57534e';
        } else {
          px[y][x] = border ? '#3f3f46' : n > 0.6 ? '#6b7280' : '#52525b';
        }
      } else if (texId === 'dispenser' || texId === 'dropper') {
        const hole = face === 'side' && x >= 6 && x <= 9 && y >= 5 && y <= 8;
        px[y][x] = hole ? '#111827' : border ? '#4b5563' : n > 0.6 ? '#7e8691' : '#646b75';
      } else if (texId === 'target_block') {
        const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
        px[y][x] = d < 2 ? '#dc2626' : d < 4 ? '#f8fafc' : d < 6 ? '#dc2626' : '#e5d4b3';
      } else if (texId === 'note_block') {
        px[y][x] = border ? '#3b1e0f' : (x + y) % 5 === 0 ? '#7c3f23' : '#5e2f19';
      } else if (texId === 'sculk_sensor') {
        const deep = x <= 1 || x >= 14 || y <= 1 || y >= 14;
        px[y][x] = deep ? '#082f49' : n > 0.72 ? '#22d3ee' : '#0e7490';
      } else if (texId === 'daylight_detector') {
        px[y][x] = face === 'top' ? (border ? '#475569' : n > 0.5 ? '#93c5fd' : '#cbd5e1') : '#6b4d29';
      } else if (texId === 'door') {
        const panel = (x >= 3 && x <= 6 && y >= 2 && y <= 6) || (x >= 9 && x <= 12 && y >= 2 && y <= 6);
        px[y][x] = panel ? '#6e4a22' : border ? '#593b1a' : '#9c6e38';
      } else if (texId === 'iron_door') {
        const windowHole = (x >= 3 && x <= 6 && y >= 2 && y <= 6) || (x >= 9 && x <= 12 && y >= 2 && y <= 6);
        px[y][x] = windowHole ? '#475569' : border ? '#94a3b8' : n > 0.65 ? '#f1f5f9' : '#cbd5e1';
      } else if (texId === 'trapdoor') {
        const cutout = (x >= 3 && x <= 6 && y >= 3 && y <= 6) || (x >= 9 && x <= 12 && y >= 3 && y <= 6) || (x >= 3 && x <= 6 && y >= 9 && y <= 12) || (x >= 9 && x <= 12 && y >= 9 && y <= 12);
        px[y][x] = cutout ? '#593b1a' : border ? '#6e4a22' : '#a8814a';
      } else if (texId === 'fence_gate') {
        const bar = x <= 2 || x >= 13 || y === 4 || y === 5 || y === 10 || y === 11 || x === 7 || x === 8;
        px[y][x] = bar ? (border ? '#6e4a22' : '#9c6e38') : '#3b2814';
      } else if (texId === 'bell') {
        const gold = x >= 4 && x <= 11 && y >= 4 && y <= 13;
        px[y][x] = gold ? (n > 0.6 ? '#fef08a' : '#eab308') : y <= 3 ? '#57534e' : '#334155';
      } else if (texId === 'hopper') {
        const basin = x >= 2 && x <= 13 && y >= 2 && y <= 13;
        px[y][x] = border ? '#334155' : basin ? '#1e293b' : n > 0.6 ? '#64748b' : '#475569';
      } else if (texId === 'rail' || texId === 'activator_rail' || texId === 'powered_rail') {
        const railBar = x === 3 || x === 4 || x === 11 || x === 12;
        const sleeper = y % 4 === 1;
        const centerRed = texId === 'activator_rail' && (x === 7 || x === 8) && y >= 3 && y <= 12;
        const goldRail = texId === 'powered_rail' && railBar;
        px[y][x] = centerRed ? '#ef4444' : goldRail ? '#fbbf24' : railBar ? '#cbd5e1' : sleeper ? '#784e30' : '#1e293b';
      } else if (texId === 'command_block' || texId === 'command_block_chain' || texId === 'command_block_repeating') {
        const baseHex = texId === 'command_block_chain' ? '#63b49b' : texId === 'command_block_repeating' ? '#7f6bc4' : '#d98c58';
        const inner = x >= 4 && x <= 11 && y >= 4 && y <= 11;
        const dot = inner && ((x + y) % 3 === 0);
        px[y][x] = border ? '#334155' : dot ? '#fde047' : inner ? '#1e293b' : baseHex;
      } else if (texId === 'piston' || texId === 'sticky_piston') {
        if (face === 'top') {
          const slimeCenter = texId === 'sticky_piston' && x >= 3 && x <= 12 && y >= 3 && y <= 12;
          px[y][x] = slimeCenter ? (n > 0.5 ? '#84cc16' : '#65a30d') : border ? '#714e29' : '#a8814a';
        } else if (y < 4) {
          px[y][x] = texId === 'sticky_piston' && y === 3 ? '#84cc16' : '#a8814a';
        } else {
          px[y][x] = border ? '#475569' : '#6b7280';
        }
      } else if (texId === 'slime') {
        const core = x >= 4 && x <= 11 && y >= 4 && y <= 11;
        px[y][x] = core ? '#4ade80' : '#86efac';
      } else if (texId === 'resin_block') {
        const mortar = y % 4 === 0 || (y % 8 < 4 ? x % 8 === 0 : (x + 4) % 8 === 0);
        px[y][x] = mortar ? '#c85212' : n > 0.7 ? '#ff933e' : n < 0.28 ? '#d65d18' : '#eb6f1f';
      } else if (texId === 'terracotta') {
        px[y][x] = n > 0.72 ? '#a86a52' : n < 0.25 ? '#854e39' : '#985d45';
      } else if (texId === 'red_terracotta') {
        px[y][x] = n > 0.72 ? '#9c463b' : n < 0.25 ? '#7b3128' : '#8e3b31';
      } else if (texId === 'cobblestone' || texId === 'mossy_cobblestone') {
        const crack =
          y === 0 || y === 5 || y === 10 || y === 15 ||
          (y < 5 && (x === 4 || x === 11)) ||
          (y >= 5 && y < 10 && (x === 2 || x === 8 || x === 14)) ||
          (y >= 10 && (x === 6 || x === 12));
        if (crack) {
          px[y][x] = texId === 'mossy_cobblestone' && n > 0.3 ? '#4d7c2b' : '#525257';
        } else {
          const mossPatch = texId === 'mossy_cobblestone' && n > 0.68;
          px[y][x] = mossPatch ? '#65a30d' : n > 0.72 ? '#949499' : n < 0.25 ? '#66666c' : '#7a7a80';
        }
      } else if (texId === 'deepslate_bricks') {
        const mortar = y % 4 === 0 || (y % 8 < 4 ? x === 0 || x === 8 : x === 4 || x === 12);
        px[y][x] = mortar ? '#23242b' : n > 0.72 ? '#4c4e59' : n < 0.28 ? '#313239' : '#3b3c44';
      } else if (texId === 'tuff_bricks') {
        const mortar = y % 4 === 0 || (y % 8 < 4 ? x === 0 || x === 8 : x === 4 || x === 12);
        px[y][x] = mortar ? '#3f433d' : n > 0.7 ? '#6e7369' : n < 0.28 ? '#4e524a' : '#5c6158';
      } else if (texId === 'trial_vault') {
        const keyhole = x >= 6 && x <= 9 && y >= 5 && y <= 11;
        const copperTrim = border || (y >= 3 && y <= 12 && (x === 2 || x === 13));
        px[y][x] = keyhole ? (y <= 7 ? '#fbbf24' : '#0f172a') : copperTrim ? '#c2410c' : n > 0.65 ? '#155e75' : '#0e7490';
      } else if (texId === 'dark_oak_planks') {
        const plankRow = y % 4 === 0;
        const seam = (y < 8 && x === 6) || (y >= 8 && x === 12);
        px[y][x] = plankRow || seam ? '#2b190c' : n > 0.65 ? '#573820' : n < 0.25 ? '#3b2413' : '#462c18';
      } else if (texId === 'spruce_planks') {
        const plankRow = y % 4 === 0;
        const seam = (y < 8 && x === 9) || (y >= 8 && x === 3);
        px[y][x] = plankRow || seam ? '#4c3219' : n > 0.65 ? '#7e5a34' : n < 0.25 ? '#5e3f21' : '#6e4c2a';
      } else if (texId === 'emerald_ore') {
        const gem =
          (x >= 3 && x <= 5 && y >= 4 && y <= 6) ||
          (x >= 10 && x <= 12 && y >= 3 && y <= 5) ||
          (x >= 6 && x <= 8 && y >= 10 && y <= 12);
        px[y][x] = gem ? (n > 0.55 ? '#86efac' : '#22c55e') : n > 0.65 ? '#858585' : '#6e6e6e';
      } else if (texId === 'lantern') {
        const core = x >= 5 && x <= 10 && y >= 5 && y <= 11;
        const cap = x >= 4 && x <= 11 && (y === 3 || y === 4 || y === 12 || y === 13);
        px[y][x] = core ? (n > 0.6 ? '#fef08a' : '#fbbf24') : cap ? '#1e293b' : '#334155';
      } else if (texId === 'red_flowers') {
        const petal = (x >= 3 && x <= 6 && y >= 2 && y <= 5) || (x >= 10 && x <= 13 && y >= 4 && y <= 7);
        const stem = (x === 4 || x === 11) && y >= 6;
        px[y][x] = petal ? (n > 0.5 ? '#ef4444' : '#dc2626') : stem ? '#22c55e' : '#3d7a27';
      } else if (texId === 'crafting_table') {
        if (face === 'top') {
          const gridLine = x === 4 || x === 8 || x === 12 || y === 4 || y === 8 || y === 12;
          px[y][x] = border ? '#593b1a' : gridLine ? '#472c12' : n > 0.5 ? '#c4935a' : '#ad7d45';
        } else {
          const saw = x >= 3 && x <= 6 && y >= 4 && y <= 10;
          const hammer = x >= 10 && x <= 12 && y >= 4 && y <= 11;
          px[y][x] = border ? '#593b1a' : saw ? '#94a3b8' : hammer ? '#64748b' : n > 0.5 ? '#9c6e38' : '#855b2b';
        }
      } else if (texId === 'furnace' || texId === 'furnace_lit') {
        const lit = texId === 'furnace_lit';
        if (face === 'side' && x >= 4 && x <= 11 && y >= 7 && y <= 13) {
          const flame = lit && y >= 9 && (x + y) % 2 === 0;
          px[y][x] = flame ? (y >= 11 ? '#fde047' : '#f97316') : lit ? '#dc2626' : '#18181b';
        } else if (face === 'side' && x >= 4 && x <= 11 && y >= 2 && y <= 4) {
          px[y][x] = '#27272a';
        } else {
          px[y][x] = border ? '#52525b' : n > 0.65 ? '#8b8b94' : '#71717a';
        }
      } else if (texId === 'torch') {
        const isFlame = x >= 6 && x <= 9 && y >= 2 && y <= 5;
        const isStick = x >= 7 && x <= 8 && y >= 6 && y <= 14;
        px[y][x] = isFlame ? (y <= 3 ? '#fef08a' : '#f97316') : isStick ? '#92632d' : '#1e293b';
      } else if (texId === 'bed') {
        if (face === 'top' || y <= 7) {
          const pillow = x >= 2 && x <= 13 && y >= 2 && y <= 5;
          px[y][x] = border ? '#6b4d29' : pillow ? '#f8fafc' : n > 0.5 ? '#dc2626' : '#b91c1c';
        } else {
          px[y][x] = border ? '#593b1a' : '#96703d';
        }
      } else if (texId === 'coal_ore') {
        const speck =
          (x >= 3 && x <= 5 && y >= 3 && y <= 5) ||
          (x >= 10 && x <= 12 && y >= 6 && y <= 8) ||
          (x >= 5 && x <= 8 && y >= 11 && y <= 13);
        px[y][x] = speck ? '#111827' : n > 0.6 ? '#858585' : '#6e6e6e';
      } else if (texId === 'iron_ore') {
        const speck =
          (x >= 3 && x <= 5 && y >= 4 && y <= 6) ||
          (x >= 9 && x <= 12 && y >= 5 && y <= 7) ||
          (x >= 5 && x <= 8 && y >= 10 && y <= 12);
        px[y][x] = speck ? (n > 0.5 ? '#fed7aa' : '#e7c3a8') : n > 0.6 ? '#858585' : '#6e6e6e';
      } else if (texId === 'copper_ore') {
        const speck =
          (x >= 3 && x <= 5 && y >= 3 && y <= 6) ||
          (x >= 10 && x <= 13 && y >= 8 && y <= 11);
        px[y][x] = speck ? (n > 0.65 ? '#2dd4bf' : '#ea580c') : n > 0.6 ? '#858585' : '#6e6e6e';
      } else if (texId === 'diamond_ore') {
        const speck =
          (x >= 3 && x <= 5 && y >= 4 && y <= 6) ||
          (x >= 10 && x <= 12 && y >= 3 && y <= 5) ||
          (x >= 6 && x <= 8 && y >= 10 && y <= 12);
        px[y][x] = speck ? (n > 0.5 ? '#67e8f9' : '#06b6d4') : n > 0.6 ? '#858585' : '#6e6e6e';
      } else if (texId === 'lapis_ore') {
        const speck =
          (x >= 3 && x <= 6 && y >= 4 && y <= 6) ||
          (x >= 9 && x <= 12 && y >= 9 && y <= 12);
        px[y][x] = speck ? (n > 0.5 ? '#60a5fa' : '#1d4ed8') : n > 0.6 ? '#858585' : '#6e6e6e';
      } else if (texId === 'water') {
        const wave = (x + y) % 5 === 0 && n > 0.45;
        px[y][x] = wave ? '#60a5fa' : n > 0.6 ? '#3b82f6' : '#2563eb';
      } else if (texId === 'farmland') {
        const furrow = y % 3 === 0;
        px[y][x] = furrow ? '#3b2313' : n > 0.6 ? '#5c3a21' : '#4a2e1a';
      } else if (texId === 'wheat_crop') {
        const stalk = x % 4 === 1 || x % 4 === 2;
        px[y][x] = stalk ? (y < 6 ? '#facc15' : '#eab308') : '#4d7c2b';
      } else if (texId === 'hay_bale') {
        const strap = y === 5 || y === 10;
        px[y][x] = strap ? '#b91c1c' : n > 0.6 ? '#facc15' : '#ca8a04';
      } else if (texId === 'short_grass') {
        const blade = (x === 3 || x === 7 || x === 12) && y >= 4;
        px[y][x] = blade ? '#4ade80' : '#22c55e';
      } else if (texId === 'sweet_berries') {
        const berry = ((x === 4 && y === 5) || (x === 10 && y === 4) || (x === 7 && y === 10) || (x === 12 && y === 11));
        px[y][x] = berry ? '#ef4444' : n > 0.6 ? '#166534' : '#14532d';
      } else if (texId === 'ice_block') {
        const streak = x + y === 10 || x + y === 20;
        px[y][x] = streak ? '#e0f2fe' : n > 0.5 ? '#bae6fd' : '#7dd3fc';
      } else if (texId === 'sand') {
        px[y][x] = n > 0.72 ? '#fef08a' : n < 0.25 ? '#d9bd78' : '#ebd494';
      } else if (texId === 'bookshelf') {
        if (face === 'top' || face === 'bottom' || y <= 1 || y >= 14 || y === 7 || y === 8) {
          px[y][x] = n > 0.6 ? '#b88f56' : '#96703d';
        } else {
          const palette = ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#e2e8f0'];
          px[y][x] = palette[(x + (y > 7 ? 2 : 0)) % palette.length];
        }
      } else if (texId === 'enchanting_table') {
        if (face === 'top') {
          const cloth = x >= 2 && x <= 13 && y >= 2 && y <= 13;
          const corner = (x <= 2 || x >= 13) && (y <= 2 || y >= 13);
          px[y][x] = corner ? '#22d3ee' : cloth ? '#b91c1c' : '#1e1b2e';
        } else {
          const trim = y <= 3;
          px[y][x] = trim ? '#b91c1c' : n > 0.6 ? '#312e4a' : '#181424';
        }
      } else if (texId === 'oak_sapling') {
        const trunk = x >= 7 && x <= 8 && y >= 9;
        const crown = x >= 4 && x <= 11 && y >= 3 && y <= 9;
        px[y][x] = trunk ? '#6b4d29' : crown ? (n > 0.5 ? '#4ade80' : '#22c55e') : '#14532d';
      } else if (texId === 'obsidian') {
        px[y][x] = n > 0.72 ? '#3b0764' : n < 0.28 ? '#09090b' : '#1e1b2e';
      } else if (texId === 'dirt') {
        px[y][x] = n > 0.72 ? '#9a6842' : n < 0.25 ? '#5e3b22' : '#7c5030';
      } else if (texId === 'snow_block') {
        px[y][x] = n > 0.8 ? '#e2e8f0' : n < 0.2 ? '#f1f5f9' : '#ffffff';
      } else if (texId === 'gravel') {
        px[y][x] = n > 0.72 ? '#a1a1aa' : n < 0.28 ? '#52525b' : '#71717a';
      } else if (texId === 'clay') {
        px[y][x] = n > 0.7 ? '#cbd5e1' : n < 0.25 ? '#64748b' : '#94a3b8';
      } else if (texId === 'sandstone') {
        px[y][x] = y < 3 && face === 'side' ? '#ebd494' : n > 0.65 ? '#e2c985' : '#cdb16a';
      } else if (texId === 'spruce_log') {
        if (face === 'top' || face === 'bottom') {
          px[y][x] = n > 0.6 ? '#7e5a34' : '#5e3f21';
        } else {
          px[y][x] = x % 3 === 0 && n > 0.4 ? '#2b1b0e' : n > 0.6 ? '#4a3019' : '#3a2411';
        }
      } else if (texId === 'spruce_leaves') {
        px[y][x] = n > 0.7 ? '#14532d' : n < 0.28 ? '#22543d' : '#1b4332';
      } else if (texId === 'sugar_cane') {
        const stalk = (x >= 2 && x <= 5) || (x >= 10 && x <= 13);
        const node = y % 5 === 0;
        px[y][x] = stalk ? (node ? '#bef264' : n > 0.5 ? '#4ade80' : '#22c55e') : '#14532d';
      } else if (texId === 'lectern') {
        if (face === 'top') {
          const book = x >= 4 && x <= 11 && y >= 3 && y <= 12;
          px[y][x] = book ? (x === 7 || x === 8 ? '#b91c1c' : '#f8fafc') : n > 0.5 ? '#b47d44' : '#966332';
        } else {
          px[y][x] = y <= 2 || y >= 13 ? '#78350f' : n > 0.6 ? '#b47d44' : '#966332';
        }
      } else if (texId === 'mob_spawner') {
        const bar = border || x % 4 === 0 || y % 4 === 0;
        const ember = x >= 6 && x <= 9 && y >= 6 && y <= 9;
        px[y][x] = bar ? '#1e3a5f' : ember ? '#fb923c' : '#090d16';
      } else if (texId === 'glowstone') {
        const crack = border || (x + y) % 5 === 0 || (x - y + 16) % 7 === 0;
        const core = x >= 4 && x <= 11 && y >= 4 && y <= 11;
        px[y][x] = crack ? '#a16207' : core ? (n > 0.5 ? '#fef9c3' : '#fde047') : n > 0.55 ? '#facc15' : '#eab308';
      } else if (texId === 'slab') {
        const seam = y === 7 || y === 8 || border;
        px[y][x] = seam ? '#64748b' : n > 0.6 ? '#b8bcc4' : n < 0.25 ? '#9498a2' : '#a3a8b2';
      } else if (texId === 'stairs') {
        const stepLine = y === 7 || y === 8 || x === 7 || border;
        px[y][x] = stepLine ? '#5c3c1e' : n > 0.6 ? '#c49254' : n < 0.28 ? '#916734' : '#ab7b41';
      } else {
        px[y][x] = n > 0.6 ? '#858585' : '#6d6d6d';
      }
    }
  }
  return px;
}

export class MinecraftTextureBank {
  private texCache = new Map<string, THREE.CanvasTexture>();
  private cubeMatCache = new Map<string, THREE.Material[]>();
  private swatchCache = new Map<string, string>();
  public style: BlockTextureStyle = 'modern';

  public getFaceTexture(
    texId: string,
    face: BlockFaceKind,
    copperStage: CopperStage = 0
  ): THREE.CanvasTexture {
    const key = `${this.style}:${texId}:${face}:${copperStage}`;
    const existing = this.texCache.get(key);
    if (existing) return existing;

    const grid = build16x16PixelsExtra(texId, face, this.style, copperStage);
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          ctx.fillStyle = grid[y][x];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.generateMipmaps = false;
    texture.needsUpdate = true;
    this.texCache.set(key, texture);
    return texture;
  }

  public getCubeMaterials(
    texId: string,
    copperStage: CopperStage = 0,
    opts?: {
      transparent?: boolean;
      opacity?: number;
      emissive?: number;
      emissiveIntensity?: number;
      flippedCeiling?: boolean;
      faceOrientation?: BlockFaceOrientation;
      depthWrite?: boolean;
    }
  ): THREE.Material[] {
    const trans = Boolean(opts?.transparent);
    const op = opts?.opacity ?? 1;
    const em = opts?.emissive ?? 0x000000;
    const emI = opts?.emissiveIntensity ?? 0;
    const orient = opts?.faceOrientation ?? (opts?.flippedCeiling ? 'ceiling_flip' : 'normal');
    const flip = Boolean(opts?.flippedCeiling) || orient === 'ceiling_flip' || orient === 'floor_inverted';
    const reversed = orient === 'reversed_back';
    const dWrite = opts?.depthWrite ?? !trans;
    const key = `${this.style}:${texId}:${copperStage}:${trans}:${op}:${em}:${emI}:${orient}:${flip}:${dWrite}`;
    const cached = this.cubeMatCache.get(key);
    if (cached) return cached;

    const topFace: BlockFaceKind = flip ? 'bottom' : 'top';
    const bottomFace: BlockFaceKind = flip ? 'top' : 'bottom';
    const topTex = this.getFaceTexture(texId, topFace, copperStage);
    const sideTex = this.getFaceTexture(texId, 'side', copperStage);
    const bottomTex = this.getFaceTexture(texId, bottomFace, copperStage);
    const frontTex = this.getFaceTexture(texId, 'front', copperStage);
    const backTex = this.getFaceTexture(texId, 'back', copperStage);

    const mk = (map: THREE.CanvasTexture) =>
      new THREE.MeshStandardMaterial({
        map,
        roughness: texId === 'glass' ? 0.15 : 0.88,
        metalness: texId === 'copper_block' || texId === 'gold_block' ? 0.35 : 0.04,
        transparent: trans,
        opacity: op,
        depthWrite: dWrite,
        emissive: em,
        emissiveIntensity: emI,
      });

    // [+X, -X, +Y, -Y, +Z (front), -Z (back)]
    const sideMat = mk(sideTex);
    const frontMat = mk(reversed ? backTex : frontTex);
    const backMat = mk(reversed ? frontTex : backTex);
    const mats = [sideMat, sideMat, mk(topTex), mk(bottomTex), frontMat, backMat];
    this.cubeMatCache.set(key, mats);
    return mats;
  }

  public getSwatchDataUrl(itemId: string): string {
    const key = `${this.style}:${itemId}`;
    const cached = this.swatchCache.get(key);
    if (cached) return cached;

    const mapItemToTex: Record<string, { texId: string; face: BlockFaceKind }> = {
      base_stone: { texId: 'stone', face: 'side' },
      base_wood: { texId: 'oak_planks', face: 'side' },
      base_glass: { texId: 'glass', face: 'side' },
      base_dirt: { texId: 'dirt', face: 'top' },
      base_slime: { texId: 'slime', face: 'side' },
      base_glowstone: { texId: 'glowstone', face: 'side' },
      base_leaves: { texId: 'oak_leaves', face: 'top' },
      base_ice: { texId: 'ice_block', face: 'side' },
      base_slab: { texId: 'slab', face: 'side' },
      base_stairs: { texId: 'stairs', face: 'side' },
      lamp: { texId: 'redstone_lamp_off', face: 'side' },
      redstone_block: { texId: 'redstone_block', face: 'side' },
      redstone_ore: { texId: 'redstone_ore', face: 'side' },
      copper_block: { texId: 'copper_block', face: 'side' },
      smithing_table: { texId: 'smithing_table', face: 'side' },
      composter: { texId: 'composter', face: 'side' },
      loom: { texId: 'loom', face: 'front' },
      barrel: { texId: 'barrel', face: 'bottom' },
      smoker: { texId: 'smoker', face: 'front' },
      blast_furnace: { texId: 'blast_furnace', face: 'front' },
      stonecutter: { texId: 'stonecutter', face: 'side' },
      shulker_box: { texId: 'shulker_box', face: 'bottom' },
      chiseled_bookshelf: { texId: 'chiseled_bookshelf', face: 'front' },
      bee_nest: { texId: 'bee_nest', face: 'front' },
      beehive: { texId: 'beehive', face: 'top' },
      red_mushroom_block: { texId: 'red_mushroom_block', face: 'side' },
      mushroom_pores: { texId: 'mushroom_pores', face: 'side' },
      glow_lichen: { texId: 'glow_lichen', face: 'side' },
      sculk_vein: { texId: 'sculk_vein', face: 'side' },
      painting_back: { texId: 'painting_back', face: 'side' },
      azalea_bush: { texId: 'azalea_bush', face: 'top' },
      moss_block: { texId: 'moss_block', face: 'top' },
      andesite: { texId: 'andesite', face: 'side' },
      jungle_planks: { texId: 'jungle_planks', face: 'side' },
      gold_block: { texId: 'gold_block', face: 'side' },
      oak_planks: { texId: 'oak_planks', face: 'side' },
      amethyst_block: { texId: 'amethyst_block', face: 'side' },
      tnt: { texId: 'tnt', face: 'side' },
      chest: { texId: 'chest', face: 'side' },
      observer: { texId: 'observer', face: 'front' },
      dispenser: { texId: 'dispenser', face: 'side' },
      dropper: { texId: 'dropper', face: 'side' },
      target_block: { texId: 'target_block', face: 'side' },
      note_block: { texId: 'note_block', face: 'side' },
      sculk_sensor: { texId: 'sculk_sensor', face: 'top' },
      daylight_detector: { texId: 'daylight_detector', face: 'top' },
      door: { texId: 'door', face: 'side' },
      iron_door: { texId: 'iron_door', face: 'side' },
      trapdoor: { texId: 'trapdoor', face: 'top' },
      fence_gate: { texId: 'fence_gate', face: 'side' },
      bell: { texId: 'bell', face: 'side' },
      hopper: { texId: 'hopper', face: 'side' },
      powered_rail: { texId: 'powered_rail', face: 'top' },
      rail: { texId: 'rail', face: 'top' },
      activator_rail: { texId: 'activator_rail', face: 'top' },
      command_block: { texId: 'command_block', face: 'side' },
      piston: { texId: 'piston', face: 'side' },
      sticky_piston: { texId: 'sticky_piston', face: 'side' },
      slime: { texId: 'slime', face: 'side' },
      resin_block: { texId: 'resin_block', face: 'side' },
      terracotta: { texId: 'terracotta', face: 'side' },
      red_terracotta: { texId: 'red_terracotta', face: 'side' },
      cobblestone: { texId: 'cobblestone', face: 'side' },
      mossy_cobblestone: { texId: 'mossy_cobblestone', face: 'side' },
      deepslate_bricks: { texId: 'deepslate_bricks', face: 'side' },
      dark_oak_planks: { texId: 'dark_oak_planks', face: 'side' },
      spruce_planks: { texId: 'spruce_planks', face: 'side' },
      emerald_ore: { texId: 'emerald_ore', face: 'side' },
      lantern: { texId: 'lantern', face: 'side' },
      red_flowers: { texId: 'red_flowers', face: 'side' },
      oak_log: { texId: 'oak_log', face: 'side' },
      crafting_table: { texId: 'crafting_table', face: 'top' },
      furnace: { texId: 'furnace', face: 'front' },
      torch: { texId: 'torch', face: 'side' },
      bed: { texId: 'bed', face: 'top' },
      water: { texId: 'water', face: 'top' },
      wheat_crop: { texId: 'wheat_crop', face: 'side' },
      oak_sapling: { texId: 'oak_sapling', face: 'side' },
      bookshelf: { texId: 'bookshelf', face: 'side' },
      enchanting_table: { texId: 'enchanting_table', face: 'top' },
      coal_ore: { texId: 'coal_ore', face: 'side' },
      iron_ore: { texId: 'iron_ore', face: 'side' },
      copper_ore: { texId: 'copper_ore', face: 'side' },
      diamond_ore: { texId: 'diamond_ore', face: 'side' },
      lapis_ore: { texId: 'lapis_ore', face: 'side' },
      hay_bale: { texId: 'hay_bale', face: 'side' },
      short_grass: { texId: 'short_grass', face: 'side' },
      sweet_berries: { texId: 'sweet_berries', face: 'side' },
      ice_block: { texId: 'ice_block', face: 'side' },
      sand: { texId: 'sand', face: 'top' },
      farmland: { texId: 'farmland', face: 'top' },
      obsidian: { texId: 'obsidian', face: 'side' },
      dirt: { texId: 'dirt', face: 'top' },
      snow_block: { texId: 'snow_block', face: 'top' },
      sugar_cane: { texId: 'sugar_cane', face: 'side' },
      lectern: { texId: 'lectern', face: 'top' },
      mob_spawner: { texId: 'mob_spawner', face: 'side' },
      tuff_bricks: { texId: 'tuff_bricks', face: 'side' },
      trial_vault: { texId: 'trial_vault', face: 'side' },
    };

    const spec = mapItemToTex[itemId];
    if (spec && typeof document !== 'undefined') {
      const tex = this.getFaceTexture(spec.texId, spec.face, 0);
      const canvas = tex.image as HTMLCanvasElement;
      const url = canvas.toDataURL();
      this.swatchCache.set(key, url);
      return url;
    }
    return '';
  }

  public clearMaterials() {
    for (const mats of this.cubeMatCache.values()) {
      for (const m of mats) m.dispose();
    }
    this.cubeMatCache.clear();
  }

  public dispose() {
    this.clearMaterials();
    for (const tex of this.texCache.values()) {
      tex.dispose();
    }
    this.texCache.clear();
    this.swatchCache.clear();
  }
}

// ---------- Software WebGL Detection ----------

export function probeSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    probe.width = 1;
    probe.height = 1;
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const str = dbg
      ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '')
      : String(gl.getParameter(gl.RENDERER) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(str);
  } catch {
    return false;
  }
}

// ---------- Main Three.js Minecraft Clone Engine ----------

export class MinecraftThreeViewport {
  private container: HTMLElement;
  private callbacks: MinecraftViewportCallbacks;

  private renderer!: THREE.WebGLRenderer;
  private isSoftwareGl = false;
  private contextLost = false;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;
  private resizeObserver: ResizeObserver | null = null;

  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private skyMat!: THREE.MeshBasicMaterial;
  private sunMesh!: THREE.Mesh;
  private moonMesh!: THREE.Mesh;
  private cloudGroup!: THREE.Group;

  // Exported AAA 3D PBR scene override (matches Multimedia preview 1:1 + live movie animation)
  private exportedSceneActive = false;
  private exportedBundle: DetailedViewportSceneBundle | null = null;
  private exportedMoviePlaying = true;
  private exportedMovieCinematicCam = false;
  private exportedMovieTimeSec = 0;
  private exportedSceneGroup: THREE.Group | null = null;
  private exportedOpticsGroup: THREE.Group | null = null;
  private exportedSkyTexture: THREE.CanvasTexture | null = null;
  private exportedPointLights: THREE.PointLight[] = [];
  private exportedRimLight: THREE.DirectionalLight | null = null;
  private exportedTexturesToDispose: THREE.Texture[] = [];
  private exportedOrbitTarget = new THREE.Vector3();
  private exportedOrbitDist = 18;
  private exportedOrbitTheta = 0;
  private exportedOrbitPhi = 1.1;
  private exportedCameraFov = 50;
  private exportedTitle = '';

  private texBank = new MinecraftTextureBank();
  private chunkGroup = new THREE.Group();
  private lampWallGroup = new THREE.Group();
  private surroundingsGroup = new THREE.Group();
  private compoundsGroup = new THREE.Group();
  private underworld3DGroup = new THREE.Group();
  private gateBarriersGroup = new THREE.Group();
  private entitiesGroup = new THREE.Group();
  private particleGroup = new THREE.Group();
  private underworldFillLight = new THREE.PointLight(0x38bdf8, 0, 38, 1.1);
  private skySphere!: THREE.Mesh;
  private targetOutline!: THREE.LineSegments;
  private hitBoxMat!: THREE.MeshBasicMaterial;
  private robloxStudsTex: THREE.CanvasTexture | null = null;
  private compoundTargets: THREE.Object3D[] = [];
  private underworldTargets: THREE.Object3D[] = [];
  private underworldCharacterRigs: WonderlandCharacterRig3D[] = [];
  private underworldSentryRigs: UnderworldSentryRig3D[] = [];
  private wonderlandAnimClock = 0;
  private activeDistrictId: UnifiedDistrictId | null = 'minecraft_hub';
  private unifiedPayload: UnifiedCompoundsSyncPayload | null = null;
  private relicGroup: RelicRoadsUnifiedGroup | null = null;
  private relicV56Group: RelicRoadsV56UnifiedGroup | null = null;
  private merchantsGroup: MerchantsJourneyUnifiedGroup | null = null;
  private inputBlocked = false;
  private odysseyMazeLocked = false;
  private underworldBuiltKey = '';
  private underworldEnteredTriggered = false;
  private underworldAliceTriggered = false;
  private underworldPadCooldown = 0;
  private underworldPotionCooldown = 0;
  private lastGateWarnMs = 0;
  private aliceSizeScale = 1.0;
  private rabbitHoleClockHands: THREE.Object3D[] = [];

  // Endless world chunk streaming cache
  private loadedChunks = new Map<string, { group: THREE.Group; revisionBuilt: number }>();
  private dirtyChunkKeys = new Set<string>();
  private lastStreamChunkX = Number.NaN;
  private lastStreamChunkZ = Number.NaN;
  private lastChunkRevision = -1;
  private lastBiomeEmitTime = 0;
  private lastReportedX = 0;
  private lastReportedZ = 0;
  private mobSpawnAccum = 0;
  private lastCombatNotifyMs = 0;

  // Persistent articulated mob rigs for smooth real-time animation
  private mobRigs = new Map<
    string,
    {
      kind: string;
      root: THREE.Group;
      bodyGroup: THREE.Group;
      headPivot?: THREE.Group;
      tailPivot?: THREE.Group;
      legFL?: THREE.Group;
      legFR?: THREE.Group;
      legBL?: THREE.Group;
      legBR?: THREE.Group;
      armL?: THREE.Group;
      armR?: THREE.Group;
      spiderLegs?: THREE.Group[];
      hitMesh: THREE.Mesh;
      hpBarBg: THREE.Mesh;
      hpBarFill: THREE.Mesh;
      bodyMats: THREE.MeshStandardMaterial[];
      speechBubble?: SpeechBubbleVisual3D;
      biologicalSex: BiologicalSex;
    }
  >();
  private mobHitMeshes: THREE.Object3D[] = [];
  private livingActorsGroup = new THREE.Group();
  private livingActorRigs = new Map<string, LivingActorRig3D>();
  private livingActorHitMeshes: THREE.Object3D[] = [];
  private livingActorsRef: LivingActorsState | null = null;
  private activeLocationGateLocked = false;
  private activeLocationGateMessage = '';
  private lastLocationGateWarnMs = 0;
  private lastReportedUnderworldRoomKey = '';
  private activeSpeakerKey3D = '';
  private suppressed3DSpeakerKey: string | null = null;
  private activeSpeakerLine3D = '';
  private activeSpeakerChunkText3D = '';
  private activeSpeakerChunkBadge3D = '';
  private activeOverworldRabbitSpeakTimer = 0;
  private overworldRabbitBumpCooldown = 0;
  private livingActorBumpCooldowns = new Map<string, number>();

  // Player & first-person viewmodel
  private steveGroup!: THREE.Group;
  private steveLeftArm!: THREE.Mesh;
  private steveRightArm!: THREE.Mesh;
  private steveLeftLeg!: THREE.Mesh;
  private steveRightLeg!: THREE.Mesh;
  private steveHead!: THREE.Mesh;
  private fpvHandGroup = new THREE.Group();
  private fpvHeldMesh!: THREE.Mesh;
  private fpvShieldMesh!: THREE.Mesh;
  private steveShieldMesh!: THREE.Mesh;

  // Dynamic per-cell interactive meshes & references
  private interactiveTargets: THREE.Object3D[] = [];
  private sharedGeo = {
    unitBox: new THREE.BoxGeometry(1, 1, 1),
    wireCenter: new THREE.BoxGeometry(0.28, 0.04, 0.28),
    wireDot: new THREE.BoxGeometry(0.32, 0.045, 0.32),
    wireArmZ: new THREE.BoxGeometry(0.18, 0.036, 0.52),
    wireArmX: new THREE.BoxGeometry(0.52, 0.036, 0.18),
    vertWireNS: new THREE.BoxGeometry(0.18, 1.0, 0.04),
    vertWireEW: new THREE.BoxGeometry(0.04, 1.0, 0.18),
    cutMarkerNS: new THREE.BoxGeometry(0.72, 0.06, 0.08),
    cutMarkerEW: new THREE.BoxGeometry(0.08, 0.06, 0.72),
    plate: new THREE.BoxGeometry(0.78, 0.07, 0.78),
    button: new THREE.BoxGeometry(0.28, 0.11, 0.18),
    torchStick: new THREE.BoxGeometry(0.12, 0.44, 0.12),
    torchTip: new THREE.BoxGeometry(0.14, 0.14, 0.14),
    slab: new THREE.BoxGeometry(1, 0.14, 1),
    sensorBase: new THREE.BoxGeometry(1, 0.38, 1),
    tendril: new THREE.BoxGeometry(0.12, 0.28, 0.12),
    leverBase: new THREE.BoxGeometry(0.32, 0.12, 0.44),
    leverStick: new THREE.BoxGeometry(0.1, 0.46, 0.1),
    doorHalf: new THREE.BoxGeometry(0.92, 1.94, 0.18),
    trapdoorSlab: new THREE.BoxGeometry(0.96, 0.16, 0.96),
    fencePost: new THREE.BoxGeometry(0.16, 0.92, 0.16),
    fenceBar: new THREE.BoxGeometry(0.42, 0.62, 0.14),
    bellFrame: new THREE.BoxGeometry(0.92, 0.14, 0.18),
    bellBody: new THREE.BoxGeometry(0.46, 0.54, 0.46),
    hopperTop: new THREE.BoxGeometry(0.96, 0.34, 0.96),
    hopperNeck: new THREE.BoxGeometry(0.56, 0.32, 0.56),
    hopperSpout: new THREE.BoxGeometry(0.26, 0.24, 0.26),
    pistonArm: new THREE.BoxGeometry(0.3, 0.3, 0.9),
    pistonHead: new THREE.BoxGeometry(0.98, 0.98, 0.22),
    railTrack: new THREE.BoxGeometry(0.96, 0.06, 0.78),
    cartBody: new THREE.BoxGeometry(0.76, 0.48, 0.64),
    daylightSlab: new THREE.BoxGeometry(0.96, 0.36, 0.96),
    baseSlab: new THREE.BoxGeometry(1.0, 0.5, 1.0),
    stairLower: new THREE.BoxGeometry(1.0, 0.5, 1.0),
    stairUpper: new THREE.BoxGeometry(1.0, 0.5, 0.5),
    chargeCollar: new THREE.BoxGeometry(1.03, 0.09, 1.03),
    hitBox: new THREE.BoxGeometry(1.0, 1.0, 1.0),
    outlineBox: new THREE.EdgesGeometry(new THREE.BoxGeometry(1.02, 1.02, 1.02)),
  };
  private strongChargeCollarMat = new THREE.MeshStandardMaterial({
    color: 0xff453a,
    emissive: 0xef4444,
    emissiveIntensity: 0.95,
    roughness: 0.35,
  });
  private weakChargeCollarMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xb45309,
    emissiveIntensity: 0.55,
    roughness: 0.48,
  });

  private particles: Array<{
    mesh: THREE.Mesh;
    vel: THREE.Vector3;
    life: number;
    maxLife: number;
  }> = [];

  // Camera & continuous physics state
  public cameraMode: MinecraftCameraMode = 'fpv';
  private climbCamPos: THREE.Vector3 | null = null;
  private yaw = -Math.PI * 0.44; // Looking from [3,1] slightly SE/E across the cottage circuit & lamp wall
  private pitch = -0.22;
  private orbitDist = 8.4;
  private playerWorldX = -3.5; // col 1
  private playerWorldY = 1.0; // standing cleanly atop y=0..1 base block
  private playerWorldZ = 0.5; // row 3
  private playerVelY = 0;
  private isGrounded = true;
  private inWater = false;
  private walkAnimTime = 0;
  private swingTime = 0;
  private crouching = false;
  private climbingState: ClimbingState = createInitialClimbingState();
  private climbInputOverride: -1 | 0 | 1 = 0;
  private lastReportedClimbKey = '';
  private climbLandmarksGroup = new THREE.Group();
  private worldStations = new WorldStationsManager();
  private lastStationPromptKey = '__init__';

  // Input & raycast state (zero-GC pre-allocations)
  private pressedKeys = new Set<string>();
  private draggingLook = false;
  private dragMoved = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private pointerNdc = new THREE.Vector2(0, 0);
  private rayOriginScratch = new THREE.Vector3();
  private rayDirScratch = new THREE.Vector3();
  private raycaster = new THREE.Raycaster();
  private hoveredVoxel: MinecraftTargetedVoxel | null = null;
  private currentWorld: MinecraftWorldState | null = null;
  private currentWallMatrix: RedstoneColorMatrixPayload | null = null;

  // Render loop state
  private rafId: number | null = null;
  private softwareTimerId: number | null = null;
  private paused = false;
  private disposed = false;
  private lastWidth = 0;
  private lastHeight = 0;
  private lastFrameMs = performance.now();

  constructor(
    container: HTMLElement,
    world: MinecraftWorldState,
    wallMatrix: RedstoneColorMatrixPayload | null,
    callbacks: MinecraftViewportCallbacks = {}
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.currentWorld = world;
    this.currentWallMatrix = wallMatrix;
    this.syncPlayerFromGrid(world, true);

    this.initRendererAndScene();
    this.buildSurroundings();
    this.buildPlayerCharacters();
    this.syncWorld(world, wallMatrix);
    this.bindInputEvents();
    this.startLoop();
  }

  private isContextSafe(): boolean {
    if (this.disposed || this.contextLost || !this.renderer) return false;
    try {
      const gl = this.renderer.getContext();
      return Boolean(gl && !gl.isContextLost());
    } catch {
      return false;
    }
  }

  private safeRender(): void {
    if (!this.isContextSafe() || !this.scene || !this.camera) return;
    if (!this.isRedstoneCanvasVisible()) return;
    this.renderer.render(this.scene, this.camera);
  }

  private rebuildEnvironmentReflection(): void {
    if (!this.isContextSafe() || !this.scene) return;
    let pmrem: THREE.PMREMGenerator | null = null;
    let roomEnv: RoomEnvironment | null = null;
    try {
      pmrem = new THREE.PMREMGenerator(this.renderer);
      roomEnv = new RoomEnvironment();
      const nextEnv = pmrem.fromScene(roomEnv, 0.04);
      this.envRenderTarget?.dispose();
      this.envRenderTarget = nextEnv;
      this.scene.environment = nextEnv.texture;
      this.scene.environmentIntensity = 0.34;
    } catch {
      // Ignore transient WebGL failures during context loss
    } finally {
      roomEnv?.dispose();
      pmrem?.dispose();
    }
  }

  private initRendererAndScene() {
    this.isSoftwareGl = probeSoftwareWebGL();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: this.isSoftwareGl ? 'default' : 'high-performance',
    });
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.84;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.className = 'mc-three-canvas';
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';

    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.contextLost = true;
      this.pause();
    });
    this.renderer.domElement.addEventListener('webglcontextrestored', () => {
      this.contextLost = false;
      this.rebuildEnvironmentReflection();
      this.buildSurroundings(true);
      if (this.currentWorld) {
        this.syncWorld(this.currentWorld, this.currentWallMatrix);
      }
      if (this.isRedstoneCanvasVisible()) {
        this.resume();
      }
    });

    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#78b4ff');
    this.scene.fog = new THREE.Fog('#93c5fd', this.isSoftwareGl ? 28 : 36, this.isSoftwareGl ? 54 : 74);

    const w = Math.max(320, this.container.clientWidth || 800);
    const h = Math.max(240, this.container.clientHeight || 540);
    this.camera = new THREE.PerspectiveCamera(68, w / h, 0.08, 160);
    this.renderer.setSize(w, h, false);

    // Populate IBL environment safely using RoomEnvironment
    this.rebuildEnvironmentReflection();

    // Sky dome + directional sunlight + hemisphere sky fill
    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x3b4d2b, 0.52);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfffbeb, 1.85);
    this.sunLight.position.set(14, 22, 10);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 70;
    this.sunLight.shadow.camera.left = -20;
    this.sunLight.shadow.camera.right = 20;
    this.sunLight.shadow.camera.top = 20;
    this.sunLight.shadow.camera.bottom = -20;
    this.scene.add(this.sunLight);

    this.skyMat = new THREE.MeshBasicMaterial({
      color: 0x78b4ff,
      side: THREE.BackSide,
      fog: false,
    });
    this.skySphere = new THREE.Mesh(new THREE.SphereGeometry(110, 16, 12), this.skyMat);
    this.skySphere.name = 'SkyDome';
    this.scene.add(this.skySphere);

    this.sunMesh = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 5.2, 5.2),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, fog: false })
    );
    this.moonMesh = new THREE.Mesh(
      new THREE.BoxGeometry(4.0, 4.0, 4.0),
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0, fog: false })
    );
    this.scene.add(this.sunMesh, this.moonMesh);

    this.cloudGroup = new THREE.Group();
    const cloudMat = new THREE.MeshBasicMaterial({
      color: 0xf8fafc,
      transparent: true,
      opacity: 0.88,
    });
    const cloudGeo = new THREE.BoxGeometry(1, 0.65, 1);
    const cloudSpecs = [
      [-18, 25, -20, 8, 4],
      [8, 27, -24, 9, 5],
      [-24, 24, 14, 7, 4],
      [20, 26, 10, 8, 4],
      [0, 28, 24, 7, 5],
      [-6, 26, 2, 6, 3],
    ];
    for (const [cx, cy, cz, sx, sz] of cloudSpecs) {
      const m = new THREE.Mesh(cloudGeo, cloudMat);
      m.position.set(cx, cy, cz);
      m.scale.set(sx, 1, sz);
      this.cloudGroup.add(m);
    }
    this.scene.add(this.cloudGroup);

    // Crisp Minecraft wireframe target outline
    const lineMat = new THREE.LineBasicMaterial({ color: 0x111827, linewidth: 2 });
    this.targetOutline = new THREE.LineSegments(this.sharedGeo.outlineBox, lineMat);
    this.targetOutline.visible = false;
    this.targetOutline.renderOrder = 20;
    this.scene.add(this.targetOutline);

    this.hitBoxMat = new THREE.MeshBasicMaterial({ visible: false });

    this.relicGroup = new RelicRoadsUnifiedGroup(this.isSoftwareGl);
    this.relicV56Group = new RelicRoadsV56UnifiedGroup(this.isSoftwareGl);
    this.merchantsGroup = new MerchantsJourneyUnifiedGroup(this.isSoftwareGl);
    this.scene.add(
      this.surroundingsGroup,
      this.compoundsGroup,
      this.underworld3DGroup,
      this.gateBarriersGroup,
      this.underworldFillLight,
      this.relicGroup.root,
      this.relicV56Group.root,
      this.merchantsGroup.root,
      this.chunkGroup,
      this.climbLandmarksGroup,
      this.worldStations.root,
      this.entitiesGroup,
      this.livingActorsGroup,
      this.lampWallGroup,
      this.particleGroup
    );
    this.buildClimbableLandmarks3D();
    this.worldStations.buildAll();

    // First-person held block & Steve forearm attached directly to camera
    const fpvArmMat = new THREE.MeshStandardMaterial({ color: 0xd9a077, roughness: 0.85 });
    const fpvSleeveMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.85 });
    const fpvArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.28, 0.11), [
      fpvArmMat,
      fpvArmMat,
      fpvArmMat,
      fpvSleeveMat,
      fpvArmMat,
      fpvArmMat,
    ]);
    fpvArmMesh.position.set(0.06, -0.14, 0.08);
    fpvArmMesh.rotation.set(0.55, 0.15, -0.25);

    this.fpvHeldMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.16, 0.16),
      this.texBank.getCubeMaterials('redstone_block')
    );
    this.fpvHeldMesh.position.set(-0.02, 0.02, -0.02);
    this.fpvHandGroup.add(fpvArmMesh, this.fpvHeldMesh);
    this.fpvHandGroup.position.set(0.28, -0.22, -0.44);
    this.fpvHandGroup.rotation.set(0.18, -0.52, 0.12);

    this.fpvShieldMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.36, 0.04),
      this.texBank.getCubeMaterials('oak_planks')
    );
    this.fpvShieldMesh.position.set(-0.34, -0.22, -0.42);
    this.fpvShieldMesh.rotation.set(0.12, 0.36, -0.05);
    this.fpvShieldMesh.visible = false;

    this.camera.add(this.fpvHandGroup, this.fpvShieldMesh);
    this.scene.add(this.camera);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.container);
  }

  private buildSurroundings(forceRebuild = false) {
    if (forceRebuild) {
      for (const entry of this.loadedChunks.values()) {
        this.surroundingsGroup.remove(entry.group);
      }
      this.loadedChunks.clear();
      this.dirtyChunkKeys.clear();
      this.lastStreamChunkX = Number.NaN;
      this.lastStreamChunkZ = Number.NaN;
    }
    this.updateStreamedChunks(forceRebuild);
  }

  public markEndlessChunkDirty(wx: number, wz: number) {
    const cx = Math.floor(wx / CHUNK_SIZE);
    const cz = Math.floor(wz / CHUNK_SIZE);
    this.dirtyChunkKeys.add(`${cx},${cz}`);
    // Also mark adjacent chunks if block sits on a chunk edge for culling updates
    const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = ((wz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    if (lx === 0) this.dirtyChunkKeys.add(`${cx - 1},${cz}`);
    if (lx === CHUNK_SIZE - 1) this.dirtyChunkKeys.add(`${cx + 1},${cz}`);
    if (lz === 0) this.dirtyChunkKeys.add(`${cx},${cz - 1}`);
    if (lz === CHUNK_SIZE - 1) this.dirtyChunkKeys.add(`${cx},${cz + 1}`);
  }

  private voxelKindToTexId(v: WorldVoxelKind): string {
    switch (v) {
      case 'grass':
        return 'grass_block';
      case 'ice':
        return 'ice_block';
      default:
        return v;
    }
  }

  private isVoxelOpaqueForCull(v: WorldVoxelKind): boolean {
    return (
      v !== 'air' &&
      v !== 'water' &&
      v !== 'ice' &&
      v !== 'glass' &&
      v !== 'oak_leaves' &&
      v !== 'spruce_leaves' &&
      v !== 'short_grass' &&
      v !== 'red_flowers' &&
      v !== 'sweet_berries' &&
      v !== 'torch'
    );
  }

  private buildEndlessChunkGroup(cx: number, cz: number): THREE.Group {
    const world = this.currentWorld;
    const seed = world?.endlessSeed ?? 1337;
    const deltas = world?.endlessDeltas;
    const group = new THREE.Group();
    const buckets = new Map<string, THREE.Matrix4[]>();
    const dummy = new THREE.Object3D();

    const startX = cx * CHUNK_SIZE;
    const startZ = cz * CHUNK_SIZE;

    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      const wx = startX + lx;
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        const wz = startZ + lz;
        const col = sampleEndlessColumn(seed, wx, wz);
        const inCore = isCoreArenaXZ(wx, wz);
        const inPad = !inCore && isAnyCompoundPadXZ(wx, wz);
        const onCauseway = !inCore && isCausewayColumnXZ(wx, wz);

        if (inPad) {
          // Flat walkable structural floor at y=0 (surface y=1.0) so outer districts & boardwalks
          // sit seamlessly inside the Overworld terrain with zero protruding trees or hills
          const compHere = getUnifiedCompoundAtXZ(wx + 0.5, wz + 0.5);
          const padTex: WorldVoxelKind = onCauseway
            ? wx >= 14 && wx <= 30
              ? 'oak_planks'
              : 'cobblestone'
            : compHere?.id === 'robot_odyssey'
              ? 'cobblestone'
              : 'stone';
          dummy.position.set(wx + 0.5, 0.5, wz + 0.5);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          let list = buckets.get(padTex);
          if (!list) {
            list = [];
            buckets.set(padTex, list);
          }
          list.push(dummy.matrix.clone());

          // Lanterns along causeways every 6 blocks for warm evening navigation
          if (onCauseway && Math.abs(wx) % 6 === 0 && (wz === 1 || Math.abs(wx - 4) === 5)) {
            dummy.position.set(wx + 0.5, 1.35, wz + 0.5);
            dummy.scale.set(0.45, 0.7, 0.45);
            dummy.updateMatrix();
            let lan = buckets.get('lantern');
            if (!lan) {
              lan = [];
              buckets.set('lantern', lan);
            }
            lan.push(dummy.matrix.clone());
          }
          continue;
        }

        const nearShaft =
          (Math.abs(wx - 6.5) <= 2 && Math.abs(wz + 2.5) <= 2) ||
          (Math.abs(wx + 7.5) <= 2 && Math.abs(wz + 4.5) <= 2);
        const minY = nearShaft ? WORLD_MIN_Y : inCore ? -2 : Math.max(WORLD_MIN_Y, col.topY - 4);
        const maxY = inCore
          ? -1
          : Math.min(WORLD_MAX_Y, Math.max(WATER_LEVEL + 1, col.topY + 8));

        for (let wy = minY; wy <= maxY; wy++) {
          const v = deltas ? getVoxelAt(seed, deltas, wx, wy, wz) : getBaseVoxelAt(seed, wx, wy, wz);
          if (v === 'air') continue;

          if (v === 'water') {
            const above = deltas
              ? getVoxelAt(seed, deltas, wx, wy + 1, wz)
              : getBaseVoxelAt(seed, wx, wy + 1, wz);
            if (above === 'water') continue;
            dummy.position.set(wx + 0.5, wy + 0.425, wz + 0.5);
            dummy.scale.set(1, 0.85, 1);
          } else {
            // Cull interior blocks hidden on all 6 faces
            const n1 = deltas ? getVoxelAt(seed, deltas, wx + 1, wy, wz) : getBaseVoxelAt(seed, wx + 1, wy, wz);
            const n2 = deltas ? getVoxelAt(seed, deltas, wx - 1, wy, wz) : getBaseVoxelAt(seed, wx - 1, wy, wz);
            const n3 = deltas ? getVoxelAt(seed, deltas, wx, wy + 1, wz) : getBaseVoxelAt(seed, wx, wy + 1, wz);
            const n4 = deltas ? getVoxelAt(seed, deltas, wx, wy - 1, wz) : getBaseVoxelAt(seed, wx, wy - 1, wz);
            const n5 = deltas ? getVoxelAt(seed, deltas, wx, wy, wz + 1) : getBaseVoxelAt(seed, wx, wy, wz + 1);
            const n6 = deltas ? getVoxelAt(seed, deltas, wx, wy, wz - 1) : getBaseVoxelAt(seed, wx, wy, wz - 1);

            if (
              this.isVoxelOpaqueForCull(n1) &&
              this.isVoxelOpaqueForCull(n2) &&
              this.isVoxelOpaqueForCull(n3) &&
              this.isVoxelOpaqueForCull(n4) &&
              this.isVoxelOpaqueForCull(n5) &&
              this.isVoxelOpaqueForCull(n6)
            ) {
              continue;
            }

            if (v === 'short_grass' || v === 'red_flowers' || v === 'sweet_berries') {
              dummy.position.set(wx + 0.5, wy + 0.3, wz + 0.5);
              dummy.scale.set(0.62, 0.6, 0.62);
            } else if (v === 'torch') {
              dummy.position.set(wx + 0.5, wy + 0.35, wz + 0.5);
              dummy.scale.set(0.22, 0.7, 0.22);
            } else {
              dummy.position.set(wx + 0.5, wy + 0.5, wz + 0.5);
              dummy.scale.set(1, 1, 1);
            }
          }

          dummy.updateMatrix();
          let list = buckets.get(v);
          if (!list) {
            list = [];
            buckets.set(v, list);
          }
          list.push(dummy.matrix.clone());
        }
      }
    }

    for (const [voxelKind, matrices] of buckets.entries()) {
      if (matrices.length === 0) continue;
      const texId = this.voxelKindToTexId(voxelKind as WorldVoxelKind);
      const isWater = voxelKind === 'water';
      const isGlassOrIce = voxelKind === 'glass' || voxelKind === 'ice';
      const mats = this.texBank.getCubeMaterials(texId, 0, {
        transparent: isWater || isGlassOrIce,
        opacity: isWater ? 0.72 : isGlassOrIce ? 0.78 : 1,
      });
      if (isWater) {
        for (const m of mats) m.depthWrite = false;
      }
      const im = new THREE.InstancedMesh(this.sharedGeo.unitBox, mats, matrices.length);
      for (let i = 0; i < matrices.length; i++) {
        im.setMatrixAt(i, matrices[i]);
      }
      im.instanceMatrix.needsUpdate = true;
      im.castShadow = !isWater && !isGlassOrIce && !this.isSoftwareGl;
      im.receiveShadow = !isWater;
      group.add(im);
    }

    return group;
  }

  private updateStreamedChunks(forceAll = false) {
    const world = this.currentWorld;
    if (!world) return;

    const pcx = Math.floor(this.playerWorldX / CHUNK_SIZE);
    const pcz = Math.floor(this.playerWorldZ / CHUNK_SIZE);
    const radius = this.isSoftwareGl ? 3 : 4;
    const rev = world.endlessDeltaRevision;

    if (
      !forceAll &&
      pcx === this.lastStreamChunkX &&
      pcz === this.lastStreamChunkZ &&
      this.dirtyChunkKeys.size === 0 &&
      rev === this.lastChunkRevision
    ) {
      return;
    }

    this.lastStreamChunkX = pcx;
    this.lastStreamChunkZ = pcz;
    this.lastChunkRevision = rev;

    // Unload distant chunks
    for (const [key, entry] of this.loadedChunks.entries()) {
      const [cxStr, czStr] = key.split(',');
      const cx = parseInt(cxStr, 10);
      const cz = parseInt(czStr, 10);
      if (Math.abs(cx - pcx) > radius + 1 || Math.abs(cz - pcz) > radius + 1) {
        this.surroundingsGroup.remove(entry.group);
        this.loadedChunks.delete(key);
      }
    }

    // Build / refresh active chunks around player
    for (let dz = -radius; dz <= radius; dz++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const cx = pcx + dx;
        const cz = pcz + dz;
        const key = `${cx},${cz}`;
        const existing = this.loadedChunks.get(key);
        const isDirty = this.dirtyChunkKeys.has(key);
        if (!existing || isDirty || forceAll) {
          if (existing) {
            this.surroundingsGroup.remove(existing.group);
          }
          const grp = this.buildEndlessChunkGroup(cx, cz);
          this.surroundingsGroup.add(grp);
          this.loadedChunks.set(key, { group: grp, revisionBuilt: rev });
          this.dirtyChunkKeys.delete(key);
        }
      }
    }
  }

  private buildPlayerCharacters() {
    this.steveGroup = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9a077, roughness: 0.85 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x3b2614, roughness: 0.9 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.85 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.85 });

    // Legs (pivoted around hip y = 0.72)
    const legGeo = new THREE.BoxGeometry(0.24, 0.72, 0.24);
    this.steveLeftLeg = new THREE.Mesh(legGeo, pantsMat);
    this.steveLeftLeg.position.set(-0.13, 0.36, 0);
    this.steveRightLeg = new THREE.Mesh(legGeo, pantsMat);
    this.steveRightLeg.position.set(0.13, 0.36, 0);

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.72, 0.26), shirtMat);
    torso.position.set(0, 1.08, 0);

    // Arms
    const armGeo = new THREE.BoxGeometry(0.22, 0.7, 0.22);
    this.steveLeftArm = new THREE.Mesh(armGeo, skinMat);
    this.steveLeftArm.position.set(-0.37, 1.08, 0);
    this.steveShieldMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.56, 0.38),
      this.texBank.getCubeMaterials('oak_planks')
    );
    this.steveShieldMesh.position.set(-0.16, -0.04, -0.14);
    this.steveShieldMesh.visible = false;
    this.steveLeftArm.add(this.steveShieldMesh);
    this.steveRightArm = new THREE.Mesh(armGeo, skinMat);
    this.steveRightArm.position.set(0.37, 1.08, 0);

    // Head + hair cap
    this.steveHead = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.46), [
      skinMat,
      skinMat,
      hairMat,
      skinMat,
      skinMat,
      hairMat,
    ]);
    this.steveHead.position.set(0, 1.67, 0);

    // Simple voxel eyes on front (-Z in Steve local frame)
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e3a8a });
    const eyeGeo = new THREE.BoxGeometry(0.08, 0.06, 0.02);
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-0.1, 0.02, -0.235);
    const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
    eyeR.position.set(0.1, 0.02, -0.235);
    this.steveHead.add(eyeL, eyeR);

    this.steveGroup.add(
      this.steveLeftLeg,
      this.steveRightLeg,
      torso,
      this.steveLeftArm,
      this.steveRightArm,
      this.steveHead
    );
    this.scene.add(this.steveGroup);
  }

  private sampleWorldSurfaceHeight(wx: number, wz: number, curY?: number): { groundY: number; inWater: boolean; biome: EndlessBiomeId } {
    const world = this.currentWorld;
    const seed = world?.endlessSeed ?? 1337;
    const deltas = world?.endlessDeltas;
    const refY = curY ?? this.playerWorldY;
    if (refY < -4.0) {
      const uwPlat = sampleClimbPlatformHeight(wx, wz, refY);
      return {
        groundY: uwPlat !== null && uwPlat < -2.0 ? uwPlat : UNDERWORLD_FLOOR_Y + 1.0,
        inWater: false,
        biome: 'valley',
      };
    }
    const fwx = Math.floor(wx);
    const fwz = Math.floor(wz);
    if (isRabbitHoleShaftXZ(fwx, fwz) || isBedHoleShaftXZ(fwx, fwz)) {
      return { groundY: UNDERWORLD_FLOOR_Y + 1.0, inWater: false, biome: 'valley' };
    }
    const owClimbPlat = sampleClimbPlatformHeight(wx, wz, refY);
    if (owClimbPlat !== null && owClimbPlat >= 1.0) {
      return { groundY: owClimbPlat, inWater: false, biome: 'valley' };
    }
    if (world && isCoreArenaXZ(fwx, fwz)) {
      const { row, col } = voxelWorldToCell(wx, wz);
      const cell = world.circuit.grid[row]?.[col];
      if (cell) {
        const elev = cell.elevation ?? 0;
        const groundY = cell.base === 'air' ? 0 : 1.0 + elev;
        return { groundY, inWater: false, biome: 'valley' };
      }
    }
    const compY = sampleCompoundWalkHeightAt(
      wx,
      wz,
      curY ?? this.playerWorldY,
      this.unifiedPayload?.voxelWorld,
      this.unifiedPayload?.robloxPlace,
      this.unifiedPayload?.worcesterSim
    );
    if (compY !== null) {
      return { groundY: compY, inWater: false, biome: 'valley' };
    }
    return getEndlessSurfaceHeightAt(seed, deltas, wx, wz, curY);
  }

  private buildClimbableLandmarks3D() {
    this.climbLandmarksGroup.clear();
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x9c6b3b, roughness: 0.85 });
    const rungMat = new THREE.MeshStandardMaterial({ color: 0xc29563, roughness: 0.8 });
    const plankDeckMat = new THREE.MeshStandardMaterial({ color: 0xa87d48, roughness: 0.85 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x707780, roughness: 0.94 });
    const holdMat = new THREE.MeshStandardMaterial({ color: 0xb6bec7, roughness: 0.8 });
    const vineMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.85, side: THREE.DoubleSide });
    const glowVineMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x059669,
      emissiveIntensity: 0.65,
      roughness: 0.65,
      side: THREE.DoubleSide,
    });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.92 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f7e32, roughness: 0.88 });
    const uwLeafMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, emissive: 0x115e59, emissiveIntensity: 0.3, roughness: 0.85 });

    const addLadder = (cx: number, cz: number, minY: number, maxY: number, rotY = 0) => {
      const g = new THREE.Group();
      const h = maxY - minY;
      const railGeo = new THREE.BoxGeometry(0.11, h, 0.11);
      const railL = new THREE.Mesh(railGeo, woodMat);
      railL.position.set(-0.34, minY + h * 0.5, 0);
      const railR = railL.clone();
      railR.position.x = 0.34;
      g.add(railL, railR);
      const rungCount = Math.max(3, Math.floor(h / 0.48));
      const rungGeo = new THREE.BoxGeometry(0.76, 0.08, 0.09);
      for (let i = 0; i <= rungCount; i += 1) {
        const rung = new THREE.Mesh(rungGeo, rungMat);
        rung.position.set(0, minY + 0.25 + (i * (h - 0.35)) / rungCount, 0.02);
        g.add(rung);
      }
      g.position.set(cx, 0, cz);
      g.rotation.y = rotY;
      this.climbLandmarksGroup.add(g);
    };

    const addVineWall = (cx: number, cz: number, width: number, minY: number, maxY: number, glow: boolean) => {
      const h = maxY - minY;
      const mat = glow ? glowVineMat : vineMat;
      const cols = Math.max(3, Math.round(width / 0.55));
      for (let i = 0; i < cols; i += 1) {
        const x = cx - width * 0.42 + (i / Math.max(1, cols - 1)) * (width * 0.84);
        const strand = new THREE.Mesh(new THREE.BoxGeometry(0.28, h - (i % 2) * 0.25, 0.08), mat);
        strand.position.set(x, minY + h * 0.5 + (i % 2) * 0.12, cz);
        this.climbLandmarksGroup.add(strand);
      }
    };

    const addRockWall = (cx: number, cz: number, width: number, depth: number, minY: number, maxY: number, holdZDir: number) => {
      const h = maxY - minY;
      const body = new THREE.Mesh(new THREE.BoxGeometry(width, h, depth), stoneMat);
      body.position.set(cx, minY + h * 0.5, cz);
      this.climbLandmarksGroup.add(body);
      const rows = Math.max(4, Math.floor(h / 0.65));
      for (let r = 0; r < rows; r += 1) {
        const hy = minY + 0.55 + r * 0.62;
        if (hy >= maxY - 0.2) break;
        const hx = cx + ((r % 2 === 0 ? -0.45 : 0.42) + Math.sin(r * 2.1) * 0.22);
        const hold = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.24), holdMat);
        hold.position.set(hx, hy, cz + holdZDir * (depth * 0.5 + 0.08));
        this.climbLandmarksGroup.add(hold);
      }
    };

    const addClimbableTree = (cx: number, cz: number, minY: number, maxY: number, leaves: THREE.Material) => {
      const h = maxY - minY;
      const trunk = new THREE.Mesh(new THREE.BoxGeometry(1.05, h, 1.05), trunkMat);
      trunk.position.set(cx, minY + h * 0.5, cz);
      this.climbLandmarksGroup.add(trunk);
      // Bark climbing nubs on all 4 faces so player can climb from any side
      for (let r = 0; r < Math.floor(h / 0.85); r += 1) {
        const hy = minY + 0.6 + r * 0.85;
        const notch = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.14, 0.36), rungMat);
        notch.position.set(cx, hy, cz);
        notch.rotation.y = (r * Math.PI) / 2;
        this.climbLandmarksGroup.add(notch);
      }
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.75, 4.0), leaves);
      canopy.position.set(cx, maxY - 0.37, cz);
      const crown = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.65, 2.4), leaves);
      crown.position.set(cx, maxY + 0.32, cz);
      crown.visible = false; // keep canopy platform walkable without head clipping
      this.climbLandmarksGroup.add(canopy, crown);
    };

    const addDeck = (minX: number, maxX: number, minZ: number, maxZ: number, y: number, mat: THREE.Material) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(maxX - minX, 0.32, maxZ - minZ), mat);
      m.position.set((minX + maxX) * 0.5, y - 0.16, (minZ + maxZ) * 0.5);
      this.climbLandmarksGroup.add(m);
    };

    // --- OVERWORLD LANDMARKS ---
    addLadder(11.05, 4.18, 1.0, 6.0, 0);
    addDeck(9.8, 12.6, 4.2, 6.8, 6.0, plankDeckMat);
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 5.0, 0.32), trunkMat);
    p1.position.set(10.0, 3.5, 6.5);
    const p2 = p1.clone();
    p2.position.set(12.4, 3.5, 6.5);
    this.climbLandmarksGroup.add(p1, p2);

    addRockWall(14.6, -1.15, 2.6, 2.1, 1.0, 7.0, 1);
    addVineWall(14.6, -2.28, 2.4, 1.0, 7.0, false);
    addClimbableTree(12.0, -6.5, 1.0, 7.0, leafMat);

    // --- RABBIT HOLE SHAFT LADDER (connects Y=-11 to Y=+1!) ---
    addLadder(7.92, -2.0, -11.0, 1.05, -Math.PI / 2);

    // --- UNDERWORLD LANDMARKS (Y = -11 .. -5) ---
    addLadder(-0.4, -5.85, -11.0, -5.0, 0);
    addDeck(-1.8, 1.0, -7.8, -5.9, -5.0, plankDeckMat);

    addVineWall(5.9, -5.3, 1.8, -11.0, -5.0, true);
    addDeck(4.5, 7.3, -7.4, -5.4, -5.0, stoneMat);

    addClimbableTree(-5.2, 4.8, -11.0, -5.0, uwLeafMat);
    addRockWall(5.8, 5.4, 2.2, 1.8, -11.0, -5.0, -1);
  }

  public getClimbingState(): ClimbingState {
    return { ...this.climbingState };
  }

  public setClimbInput(dir: -1 | 0 | 1): void {
    this.climbInputOverride = dir;
  }

  public releaseClimb(): void {
    if (this.climbingState.isClimbing) {
      this.climbingState.lastAutoExitVolumeId = this.climbingState.volumeId;
      this.climbingState.lastAutoExitEdge = this.climbingState.climbDir < 0 ? 'bottom' : 'top';
      this.climbingState.autoClimbCooldownSec = 1.8;
      this.climbingState.isClimbing = false;
      this.climbingState.surfaceKind = null;
      this.climbingState.surfaceLabel = '';
      this.climbingState.volumeId = null;
      this.climbingState.climbDir = 0;
      this.climbingState.autoClimbDir = 0;
      this.climbInputOverride = 0;
      this.lastReportedClimbKey = '';
    }
  }

  private detectClimbSurfaceAtPlayer(): {
    kind: ClimbSurfaceKind;
    label: string;
    volumeId: string | null;
    minY: number;
    maxY: number;
    faceNormalX: number;
    faceNormalZ: number;
    volume: ClimbableVolume | null;
  } | null {
    const px = this.playerWorldX;
    const py = this.playerWorldY;
    const pz = this.playerWorldZ;

    // 1. Check explicit built-in climbable landmarks (Overworld, Shaft, Underworld)
    const vol = findClimbableVolumeAt(px, py, pz, BUILTIN_CLIMBABLE_VOLUMES, 0.34);
    if (vol) {
      let nx = vol.faceNormalX ?? 0;
      let nz = vol.faceNormalZ ?? 0;
      if (nx === 0 && nz === 0) {
        const cx = (vol.minX + vol.maxX) * 0.5;
        const cz = (vol.minZ + vol.maxZ) * 0.5;
        const dx = px - cx;
        const dz = pz - cz;
        const len = Math.hypot(dx, dz);
        if (len > 0.001) {
          nx = dx / len;
          nz = dz / len;
        } else {
          nz = 1;
        }
      }
      return {
        kind: vol.kind,
        label: vol.label,
        volumeId: vol.id,
        minY: vol.minY,
        maxY: vol.maxY,
        faceNormalX: nx,
        faceNormalZ: nz,
        volume: vol,
      };
    }

    // 2. Check procedural Overworld voxels (every tree trunk, rock cliff, placed ladder/vine!)
    if (py >= -0.5) {
      const world = this.currentWorld;
      const seed = world?.endlessSeed ?? 1337;
      const deltas = world?.endlessDeltas;
      const probes: Array<[number, number]> = [
        [0, 0],
        [-Math.sin(this.yaw) * 0.62, -Math.cos(this.yaw) * 0.62],
        [0.62, 0],
        [-0.62, 0],
        [0, 0.62],
        [0, -0.62],
      ];
      for (const [ox, oz] of probes) {
        const vx = Math.floor(px + ox);
        const vz = Math.floor(pz + oz);
        let vySample = Math.floor(py + 0.55);
        let vId = deltas ? getVoxelAt(seed, deltas, vx, vySample, vz) : getBaseVoxelAt(seed, vx, vySample, vz);
        let kind = classifyVoxelClimbSurface(vId);
        // When standing at the top rim of a stone wall/ladder/vine, also probe just below feet so auto-climb DOWN works cleanly.
        if (!kind && (ox !== 0 || oz !== 0)) {
          vySample = Math.floor(py - 0.35);
          vId = deltas ? getVoxelAt(seed, deltas, vx, vySample, vz) : getBaseVoxelAt(seed, vx, vySample, vz);
          kind = classifyVoxelClimbSurface(vId);
        }
        if (!kind) continue;
        // Scan upward to find the climbable column top
        let topBlockY = vySample;
        for (let up = 1; up <= 16; up += 1) {
          const above = deltas
            ? getVoxelAt(seed, deltas, vx, vySample + up, vz)
            : getBaseVoxelAt(seed, vx, vySample + up, vz);
          if (classifyVoxelClimbSurface(above) === kind || above === 'oak_leaves' || above === 'spruce_leaves') {
            topBlockY = vySample + up;
          } else {
            break;
          }
        }
        const ledgeY = topBlockY + 1.0;
        const nearTopRim = Math.abs(ledgeY - py) <= 0.45 && vySample < Math.floor(py + 0.2);
        if (kind === 'rock_wall' && !nearTopRim && ledgeY - py < 1.15 && !this.climbingState.isClimbing) continue;
        const dx = px - (vx + 0.5);
        const dz = pz - (vz + 0.5);
        const len = Math.hypot(dx, dz);
        return {
          kind,
          label:
            kind === 'ladder'
              ? 'Ladder'
              : kind === 'vine'
                ? 'Vines'
                : kind === 'tree'
                  ? 'Tree Trunk'
                  : 'Stone / Rock Wall',
          volumeId: `vox:${vx},${vz}`,
          minY: WORLD_MIN_Y,
          maxY: Math.min(WORLD_MAX_Y, ledgeY),
          faceNormalX: len > 0.001 ? dx / len : Math.sin(this.yaw),
          faceNormalZ: len > 0.001 ? dz / len : Math.cos(this.yaw),
          volume: null,
        };
      }
    }
    return null;
  }

  public getWorldStationsManager(): WorldStationsManager {
    return this.worldStations;
  }

  public setPacingEconomy(genre: GenreEconomyId): ProgressionPacingConfig {
    return this.worldStations.setPacingEconomy(genre);
  }

  public getPacingConfig(): ProgressionPacingConfig {
    return this.worldStations.getPacingConfig();
  }

  public interactNearestWorldStation(): boolean {
    const st = this.worldStations.findNearestStation(this.playerWorldX, this.playerWorldY, this.playerWorldZ);
    if (!st) return false;
    const ev = this.worldStations.interactWithStation(st.id, this.currentWorld);
    if (!ev) return false;
    this.spawnBlockParticlesAtWorld(ev.x, ev.y, ev.z, ev.colorHex, 14);
    this.callbacks.onWorldStationEvent?.(ev);
    return true;
  }

  public syncPlayerFromGrid(world: MinecraftWorldState, snapCameraYaw = false) {
    const { x, z } = gridCellToWorld(world.player.row, world.player.col);
    const dist = Math.hypot(this.playerWorldX - x, this.playerWorldZ - z);
    if (dist > 0.9 || snapCameraYaw) {
      this.playerWorldX = x;
      this.playerWorldZ = z;
      const cell = world.circuit.grid[world.player.row]?.[world.player.col];
      const elev = cell ? (cell.elevation ?? 0) : 0;
      const coreGround = cell && cell.base === 'air' ? 0 : 1.0 + elev;
      this.playerWorldY = isCoreArenaXZ(Math.floor(x), Math.floor(z))
        ? coreGround
        : getEndlessSurfaceHeightAt(world.endlessSeed, world.endlessDeltas, x, z).groundY;
      this.isGrounded = true;
      this.playerVelY = 0;
    }
    if (snapCameraYaw) {
      this.yaw = facingToYaw(world.player.facing);
    }
    this.crouching = world.player.crouching;
    this.updateStreamedChunks(true);
  }

  public setOdysseyMazeLocked(locked: boolean) {
    this.odysseyMazeLocked = locked;
  }

  public setInputBlocked(blocked: boolean) {
    this.inputBlocked = blocked;
    if (blocked) {
      this.pressedKeys.clear();
    }
  }

  public getPlayerYaw(): number {
    return this.yaw;
  }

  public syncRelicState(snap: RelicRoadsSyncSnapshot) {
    this.relicGroup?.syncState(snap);
  }

  public teleportToRelicLocal(rx: number, rz: number, yaw?: number) {
    const w = relicLocalToWorldXZ(rx, rz);
    this.teleportToWorldPos(w.x, w.z, yaw, -0.14);
  }

  public syncRelicV56State(snap: RelicV56SyncSnapshot) {
    this.relicV56Group?.syncState(snap);
  }

  public teleportToRelicV56Local(lx: number, lz: number, yaw?: number) {
    const w = relicV56LocalToWorldXZ(lx, lz);
    this.teleportToWorldPos(w.x, w.z, yaw, -0.14);
  }

  public syncMerchantsState(snap: MerchantsSyncSnapshot) {
    this.merchantsGroup?.syncState(snap);
  }

  public teleportToMerchantsLocal(lx: number, lz: number, yaw?: number) {
    const w = merchantsLocalToWorldXZ(lx, lz);
    this.teleportToWorldPos(w.x, w.z, yaw, -0.14);
  }

  public teleportToDistrict(districtId: UnifiedDistrictId) {
    if (this.odysseyMazeLocked && districtId !== 'robot_odyssey') {
      const odSpec = UNIFIED_COMPOUNDS.robot_odyssey;
      const inOd =
        this.playerWorldX >= odSpec.minX &&
        this.playerWorldX <= odSpec.maxX &&
        this.playerWorldZ >= odSpec.minZ &&
        this.playerWorldZ <= odSpec.maxZ;
      if (!inOd) {
        this.teleportToWorldPos(odSpec.spawnX, odSpec.spawnZ, odSpec.spawnYaw, odSpec.spawnPitch);
      }
      this.activeDistrictId = 'robot_odyssey';
      this.callbacks.onDistrictChanged?.(districtId);
      return;
    }
    const spec = UNIFIED_COMPOUNDS[districtId];
    if (!spec) return;
    this.activeDistrictId = districtId;
    this.teleportToWorldPos(spec.spawnX, spec.spawnZ, spec.spawnYaw, spec.spawnPitch);
    this.callbacks.onDistrictChanged?.(districtId);
  }

  public teleportToWorldPos(x: number, z: number, yaw?: number, pitch?: number) {
    if (!this.currentWorld) return;
    this.playerWorldX = x;
    this.playerWorldZ = z;
    if (yaw !== undefined) this.yaw = yaw;
    if (pitch !== undefined) this.pitch = pitch;
    const surf = this.sampleWorldSurfaceHeight(x, z, this.playerWorldY);
    this.playerWorldY = surf.groundY + 0.15;
    this.playerVelY = 0;
    this.isGrounded = true;
    const comp = getUnifiedCompoundAtXZ(x, z);
    this.activeDistrictId = comp?.id ?? null;
    ensureEndlessEntitiesInRadius(this.currentWorld, x, z);
    this.updateStreamedChunks(true);
    this.syncEntitiesRigs();
    this.callbacks.onPlayerWorldMove?.(x, this.playerWorldY, z, surf.biome, this.activeDistrictId);
    if (this.isContextSafe()) {
      this.updateCameraAndCharacters(0);
      this.safeRender();
    }
  }

  public syncWorld(
    world: MinecraftWorldState,
    wallMatrix: RedstoneColorMatrixPayload | null = this.currentWallMatrix,
    unifiedPayload: UnifiedCompoundsSyncPayload | null = this.unifiedPayload
  ) {
    const seedChanged = this.currentWorld?.endlessSeed !== world.endlessSeed;
    this.currentWorld = world;
    this.currentWallMatrix = wallMatrix;
    if (unifiedPayload) this.unifiedPayload = unifiedPayload;

    if (this.texBank.style !== world.textureStyle) {
      this.texBank.style = world.textureStyle;
      this.texBank.clearMaterials();
      this.buildSurroundings(true);
    } else if (seedChanged) {
      this.buildSurroundings(true);
    } else {
      this.updateStreamedChunks(false);
    }

    this.crouching = world.player.crouching;
    if (!this.exportedSceneActive) {
      this.updateAtmosphere(world.circuit.skyLight);
    }
    this.rebuildChunkVoxels(world);
    this.rebuildLampWall(wallMatrix);
    if (this.unifiedPayload) {
      this.rebuildUnifiedCompounds(this.unifiedPayload);
    }
    this.updateHeldItemVisual(world);
    this.syncEntitiesRigs();
    if (this.exportedSceneActive) {
      this.applyExportedVisibilityMask();
    }
  }

  public isExportedSceneActive(): boolean {
    return this.exportedSceneActive;
  }

  public getExportedSceneTitle(): string {
    return this.exportedTitle;
  }

  private applyExportedVisibilityMask(): void {
    const hide = this.exportedSceneActive;
    this.chunkGroup.visible = !hide;
    this.compoundsGroup.visible = !hide;
    this.surroundingsGroup.visible = !hide;
    this.gateBarriersGroup.visible = !hide;
    this.underworld3DGroup.visible = !hide;
    if (this.relicGroup) this.relicGroup.root.visible = !hide;
    if (this.relicV56Group) this.relicV56Group.root.visible = !hide;
    if (this.merchantsGroup) this.merchantsGroup.root.visible = !hide;
    this.cloudGroup.visible = !hide;
    this.entitiesGroup.visible = !hide;
    this.livingActorsGroup.visible = !hide;
    this.lampWallGroup.visible = !hide;
    this.particleGroup.visible = !hide;
    this.climbLandmarksGroup.visible = !hide;
    this.worldStations.root.visible = !hide;
    if (this.skySphere) this.skySphere.visible = !hide;
    if (this.sunMesh) this.sunMesh.visible = !hide;
    if (this.moonMesh) this.moonMesh.visible = !hide;
    if (this.targetOutline) this.targetOutline.visible = false;
    if (this.fpvHandGroup) this.fpvHandGroup.visible = !hide && this.cameraMode === 'fpv';
  }

  public clearExportedScene(): void {
    this.exportedSceneActive = false;
    this.exportedBundle = null;
    this.exportedMovieTimeSec = 0;
    this.exportedMovieCinematicCam = false;
    this.exportedTitle = '';
    if (this.exportedSceneGroup) {
      this.exportedSceneGroup.removeFromParent();
      this.disposeTransientGroup(this.exportedSceneGroup, true);
      this.exportedSceneGroup = null;
    }
    if (this.exportedOpticsGroup) {
      this.exportedOpticsGroup.removeFromParent();
      this.disposeTransientGroup(this.exportedOpticsGroup, true);
      this.exportedOpticsGroup = null;
    }
    if (this.exportedRimLight) {
      this.exportedRimLight.removeFromParent();
      this.exportedRimLight = null;
    }
    for (const pt of this.exportedPointLights) {
      pt.removeFromParent();
    }
    this.exportedPointLights = [];
    for (const tex of this.exportedTexturesToDispose) {
      try { tex.dispose(); } catch { /* ignore */ }
    }
    this.exportedTexturesToDispose = [];
    this.exportedSkyTexture = null;
    if (this.scene) {
      this.scene.background = new THREE.Color('#78b4ff');
      this.scene.fog = new THREE.Fog('#93c5fd', this.isSoftwareGl ? 28 : 36, this.isSoftwareGl ? 54 : 74);
      if ('environmentIntensity' in this.scene) {
        (this.scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity = 0.34;
      }
    }
    if (this.renderer) {
      this.renderer.toneMappingExposure = 0.84;
    }
    if (this.camera) {
      this.camera.fov = 68;
      this.camera.far = 160;
      this.camera.updateProjectionMatrix();
    }
    this.applyExportedVisibilityMask();
    if (this.currentWorld) {
      this.updateAtmosphere(this.currentWorld.circuit.skyLight);
    }
    this.updateCameraAndCharacters(0);
    this.safeRender();
  }

  public applyExportedScene(
    desc: SceneDescription3D,
    pipelineMode: GeometryPipelineMode = 'virtualized_clusters',
    qualityStandard: GraphicsQualityStandardId = 'aaa_production'
  ): { ok: boolean; objectCount: number } {
    if (!this.isContextSafe() || !this.scene || !this.camera) {
      return { ok: false, objectCount: 0 };
    }
    this.clearExportedScene();

    const effectiveSeed =
      desc.generationSeed && desc.generationSeed > 0
        ? desc.generationSeed
        : mintUniqueGenerationSeed(desc.title, 'redstone_export');

    const built = buildDetailedSceneObjectsForViewport(
      desc,
      effectiveSeed,
      qualityStandard,
      pipelineMode,
      this.isSoftwareGl
    );
    this.exportedSceneActive = true;
    this.exportedBundle = built;
    this.exportedMoviePlaying = true;
    this.exportedMovieCinematicCam = false;
    this.exportedMovieTimeSec = 0;
    this.exportedTitle = desc.title;
    this.exportedTexturesToDispose = built.texturesToDispose;
    this.exportedSkyTexture = built.skyTexture;

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = built.balanced.exposure;

    this.scene.background = built.skyTexture ?? new THREE.Color(desc.sky.horizonHex);
    this.scene.fog = built.fogColor
      ? new THREE.FogExp2(built.fogColor, built.fogDensity)
      : null;
    if ('environmentIntensity' in this.scene) {
      (this.scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity =
        built.balanced.environmentIntensity;
    }

    const t0 = evaluateCinematicTimeline(0, MIN_PROCEDURAL_VIDEO_SECONDS, desc.camera, desc.lighting);
    const elevRad = (t0.sunElevationDeg * Math.PI) / 180;
    const azimRad = (t0.sunAzimuthDeg * Math.PI) / 180;
    const sunDist = 34;

    this.sunLight.color.set(desc.lighting.sunColorHex);
    this.sunLight.intensity = built.balanced.sunIntensity;
    this.sunLight.position.set(
      Math.cos(elevRad) * Math.sin(azimRad) * sunDist,
      Math.sin(elevRad) * sunDist,
      Math.cos(elevRad) * Math.cos(azimRad) * sunDist
    );
    this.sunLight.target.position.set(0, 0, 0);
    if (!this.sunLight.target.parent) this.scene.add(this.sunLight.target);

    this.hemiLight.color.set(desc.lighting.hemiSkyHex);
    this.hemiLight.groundColor.set(desc.lighting.hemiGroundHex);
    this.hemiLight.intensity = built.balanced.hemiIntensity;

    const rim = new THREE.DirectionalLight(desc.lighting.hemiSkyHex || '#93c5fd', built.balanced.rimIntensity);
    rim.position.set(
      -Math.cos(elevRad) * Math.sin(azimRad) * 28,
      Math.max(8, Math.sin(elevRad) * 22 + 6),
      -Math.cos(elevRad) * Math.cos(azimRad) * 28
    );
    this.scene.add(rim);
    this.exportedRimLight = rim;

    this.exportedPointLights = [];
    for (const pl of desc.lighting.pointLights) {
      const pt = new THREE.PointLight(pl.colorHex, pl.intensity, pl.distance, 2);
      pt.position.set(pl.pos[0], pl.pos[1], pl.pos[2]);
      this.scene.add(pt);
      this.exportedPointLights.push(pt);
    }

    const root = new THREE.Group();
    root.name = `ExportedScene_${effectiveSeed}`;
    if (built.ground) {
      root.add(built.ground);
    }
    for (const grp of built.groups) {
      root.add(grp);
    }
    this.scene.add(root);
    this.exportedSceneGroup = root;

    if (built.opticsGroup) {
      this.scene.add(built.opticsGroup);
      this.exportedOpticsGroup = built.opticsGroup;
    }

    const camPos = new THREE.Vector3(...t0.position);
    const camTgt = new THREE.Vector3(...t0.target);
    const offset = camPos.clone().sub(camTgt);
    const dist = Math.max(0.5, offset.length());
    this.exportedOrbitTarget.copy(camTgt);
    this.exportedOrbitDist = dist;
    this.exportedOrbitPhi = THREE.MathUtils.clamp(
      Math.acos(THREE.MathUtils.clamp(offset.y / dist, -1, 1)),
      0.08,
      Math.PI - 0.08
    );
    this.exportedOrbitTheta = Math.atan2(offset.x, offset.z);
    this.exportedCameraFov = desc.camera.fov;

    this.camera.fov = desc.camera.fov;
    this.camera.far = Math.max(400, dist * 16);
    const w = Math.max(160, this.container.clientWidth || 800);
    const h = Math.max(120, this.container.clientHeight || 540);
    this.camera.aspect = w / h;
    this.camera.position.copy(camPos);
    this.camera.lookAt(camTgt);
    this.camera.updateProjectionMatrix();

    this.applyExportedVisibilityMask();
    this.safeRender();
    return { ok: true, objectCount: built.groups.length };
  }

  public setExportedMoviePlaying(playing: boolean): void {
    this.exportedMoviePlaying = playing;
  }

  public setExportedMovieCinematicCam(enabled: boolean): void {
    this.exportedMovieCinematicCam = enabled;
  }

  public resetExportedMovie(): void {
    this.exportedMovieTimeSec = 0;
    if (this.exportedBundle) {
      this.exportedBundle.updateAnimation(0, {
        sun: this.sunLight,
        rim: this.exportedRimLight ?? undefined,
        animateWaterVerts: !this.isSoftwareGl,
      });
    }
    this.safeRender();
  }

  public getExportedMovieState(): { playing: boolean; cinematicCam: boolean; timeSec: number; durationSec: number } {
    return {
      playing: this.exportedMoviePlaying,
      cinematicCam: this.exportedMovieCinematicCam,
      timeSec: this.exportedMovieTimeSec,
      durationSec: this.exportedBundle?.durationSec ?? MIN_PROCEDURAL_VIDEO_SECONDS,
    };
  }

  public syncUnifiedCompounds(payload: UnifiedCompoundsSyncPayload) {
    this.unifiedPayload = payload;
    this.rebuildUnifiedCompounds(payload);
    if (payload.relicState) {
      this.relicGroup?.syncState(payload.relicState);
    }
    if (payload.relicV56State) {
      this.relicV56Group?.syncState(payload.relicV56State);
    }
    if (payload.merchantsState) {
      this.merchantsGroup?.syncState(payload.merchantsState);
    }
    if (this.isContextSafe() && this.isRedstoneCanvasVisible()) {
      this.safeRender();
    }
  }

  public isInUnderworld(): boolean {
    return this.playerWorldY < -4.0;
  }

  public enterUnderworldFromBedFall() {
    if (this.activeLocationGateLocked) {
      this.callbacks.onLocationGateBlocked?.(this.activeLocationGateMessage);
      return;
    }
    // True gravity fall into the Bedroom Bedside Chute (Y = 1 -> -11), never an instant snap-teleport!
    this.underworldEnteredTriggered = false;
    this.underworldAliceTriggered = false;
    this.underworldPadCooldown = 1.8;
    this.playerWorldX = BED_HOLE_CENTER.x;
    this.playerWorldZ = BED_HOLE_CENTER.z;
    this.playerWorldY = Math.max(1.04, this.playerWorldY);
    this.playerVelY = -2.8;
    this.isGrounded = false;
    this.pitch = -0.62;
    this.spawnBlockParticlesAtWorld(BED_HOLE_CENTER.x, 0.85, BED_HOLE_CENTER.z, '#14cfff', 14);
    this.resume();
    if (this.isContextSafe()) {
      this.updateCameraAndCharacters(0);
      this.safeRender();
    }
  }

  public enterUnderworldFromRabbitHole() {
    if (this.activeLocationGateLocked) {
      this.callbacks.onLocationGateBlocked?.(this.activeLocationGateMessage);
      return;
    }
    // True gravity fall down the Looking-Glass Rabbit Hole shaft (Y = 1 -> -11), passing shelves, marmalade & ticking clocks!
    this.underworldEnteredTriggered = false;
    this.underworldAliceTriggered = false;
    this.underworldPadCooldown = 1.8;
    this.playerWorldX = RABBIT_HOLE_CENTER.x;
    this.playerWorldZ = RABBIT_HOLE_CENTER.z;
    this.playerWorldY = Math.max(1.04, this.playerWorldY);
    this.playerVelY = -2.4;
    this.isGrounded = false;
    this.yaw = 0.0;
    this.pitch = -0.68;
    this.spawnBlockParticlesAtWorld(RABBIT_HOLE_CENTER.x, 0.85, RABBIT_HOLE_CENTER.z, '#c084fc', 16);
    this.resume();
    if (this.isContextSafe()) {
      this.updateCameraAndCharacters(0);
      this.safeRender();
    }
  }

  public exitUnderworldToSurface() {
    if (this.activeLocationGateLocked) {
      this.callbacks.onLocationGateBlocked?.(this.activeLocationGateMessage);
      return;
    }
    this.underworldEnteredTriggered = false;
    this.underworldAliceTriggered = false;
    this.underworldPadCooldown = 1.2;
    this.lastReportedUnderworldRoomKey = '';
    this.underworldFillLight.intensity = 0;
    this.disposeTransientGroup(this.underworld3DGroup, true);
    this.underworldTargets = [];
    this.underworldCharacterRigs = [];
    this.underworldSentryRigs = [];
    this.underworldBuiltKey = '';
    this.teleportToWorldPos(-3.5, 0.5, -Math.PI * 0.44, -0.22);
    this.callbacks.onExitUnderworldToOverworld?.();
  }

  public setLocationSpeechGate(locked: boolean, message: string): void {
    this.activeLocationGateLocked = locked;
    this.activeLocationGateMessage = message;
  }

  public setActiveSpeakerChunk(ev: UnderworldInteractionEvent | null, chunkText: string, chunkBadge: string): void {
    if (!ev || ev.entityKind === 'player') {
      this.activeSpeakerChunkText3D = '';
      this.activeSpeakerChunkBadge3D = '';
      return;
    }
    this.activeSpeakerKey3D =
      ev.entityKind === 'sentry'
        ? `sentry:${ev.sentryIndex ?? ev.speakerName.toLowerCase()}`
        : ev.entityKind === 'mob' || ev.entityKind === 'enemy' || ev.entityKind === 'boss'
          ? `actor:${ev.actorId ?? ev.speakerName.toLowerCase()}`
          : `char:${ev.charId ?? ev.speakerName.toLowerCase()}`;
    this.activeSpeakerLine3D = ev.line;
    this.activeSpeakerChunkText3D = chunkText;
    this.activeSpeakerChunkBadge3D = chunkBadge;

    const wState = this.unifiedPayload?.wonderlandState ?? createWonderlandNarrativeState();
    if (ev.entityKind === 'wonderland_character' && ev.charId) {
      const charKey = `char:${ev.charId}`;
      const suppressed = this.suppressed3DSpeakerKey === charKey;
      const inOverworld = this.playerWorldY >= -0.5;
      const rig = this.underworldCharacterRigs.find((r) => r.spec.id === ev.charId);
      if (rig) {
        const suppressRig = suppressed || (ev.charId === 'white_rabbit' && inOverworld);
        applyWonderlandRigPose(rig, wState, this.wonderlandAnimClock, true, chunkText, chunkBadge, suppressRig);
      }
      if (ev.charId === 'white_rabbit') {
        const rabbitRig = this.mobRigs.get('npc_white_rabbit');
        if (rabbitRig?.speechBubble) {
          const showOverworldRabbit = inOverworld && !suppressed && this.activeOverworldRabbitSpeakTimer > 0;
          updateSpeechBubbleVisual3D(
            rabbitRig.speechBubble,
            '♂ The White Rabbit',
            ev.line,
            '#c084fc',
            showOverworldRabbit,
            this.wonderlandAnimClock,
            showOverworldRabbit ? chunkText : undefined,
            showOverworldRabbit ? chunkBadge : undefined
          );
        }
      }
    } else if (ev.entityKind === 'sentry' && ev.sentryIndex !== undefined) {
      const sKey = `sentry:${ev.sentryIndex}`;
      const suppressed = this.suppressed3DSpeakerKey === sKey;
      const s = this.underworldSentryRigs.find((r) => r.index === ev.sentryIndex);
      if (s) {
        updateSpeechBubbleVisual3D(
          s.speechBubble,
          `${s.biologicalSex === 'female' ? '♀' : '♂'} ${s.displayName}`,
          ev.line,
          s.runtime.bumpTimer > 0 ? '#ef4444' : s.biologicalSex === 'female' ? '#ec4899' : '#ff6a00',
          !suppressed,
          this.wonderlandAnimClock,
          !suppressed ? chunkText : undefined,
          !suppressed ? chunkBadge : undefined
        );
      }
    } else if (
      (ev.entityKind === 'mob' || ev.entityKind === 'enemy' || ev.entityKind === 'boss') &&
      ev.actorId &&
      this.livingActorsRef
    ) {
      const actor = this.livingActorsRef.actors.find((a) => a.id === ev.actorId);
      const rig = this.livingActorRigs.get(ev.actorId);
      if (actor && rig) {
        updateLivingActorRig3D(rig, actor, this.camera.quaternion, this.wonderlandAnimClock, chunkText, chunkBadge);
      }
    }
  }

  public focusWonderlandCharacter(charId: WonderlandCharacterId) {
    const spec = getWonderlandCharacterById(charId);
    const baseX = spec.roomCoords[0] * 20 - 4;
    const baseZ = spec.roomCoords[1] * 12 - 8;
    const charX = baseX + spec.localPos[0];
    const charZ = baseZ + spec.localPos[1];

    // Stand 3.2m away along the character's facing direction (toward central corridor)
    const dirX = Math.sin(spec.facingRad);
    const dirZ = Math.cos(spec.facingRad);
    let standX = charX + dirX * 3.2;
    let standZ = charZ + dirZ * 3.2;
    // Clamp inside clear walkable room bounds
    standX = Math.max(baseX + 2.2, Math.min(baseX + 17.8, standX));
    standZ = Math.max(baseZ + 2.2, Math.min(baseZ + 9.8, standZ));

    this.underworldAliceTriggered = true;
    this.underworldEnteredTriggered = true;
    this.underworldPadCooldown = 2.0;
    this.underworld3DGroup.visible = true;
    this.playerWorldX = standX;
    this.playerWorldZ = standZ;
    this.playerWorldY = UNDERWORLD_FLOOR_Y + 1.04;
    this.playerVelY = 0;
    this.isGrounded = true;
    if (this.cameraMode === 'orbit') {
      this.cameraMode = 'fpv';
    }
    this.yaw = Math.atan2(-(charX - standX), -(charZ - standZ));
    this.pitch = -0.02;
    this.underworldFillLight.intensity = 2.8;
    this.rebuildUnderworldRoomIfNeeded(true);
    const rig = this.underworldCharacterRigs.find((r) => r.spec.id === charId);
    if (rig) {
      const prof = getCharacterPhysicsProfile(charId);
      rig.runtime.greetCooldown = Math.max(prof.greetCooldownSec, 10.0);
      rig.runtime.wasInGreetRange = true;
      const targetYaw = computeFacingYawToward(rig.baseX, rig.baseZ, standX, standZ);
      rig.runtime.yawOffset = shortestAngleDelta(spec.facingRad, targetYaw);
      const wState = this.unifiedPayload?.wonderlandState ?? createWonderlandNarrativeState();
      applyWonderlandRigPose(rig, wState, this.wonderlandAnimClock, true);
    }
    for (const other of this.underworldCharacterRigs) {
      if (other.spec.id !== charId) {
        other.runtime.wasInGreetRange = true;
      }
    }
    for (const s of this.underworldSentryRigs) {
      s.runtime.greetCooldown = Math.max(s.runtime.greetCooldown, 12.0);
      s.runtime.wasInGreetRange = true;
    }
    if (this.isContextSafe()) {
      this.updateCameraAndCharacters(0);
      this.safeRender();
    }
  }

  public clearAllUnderworldSpeechVisuals(): void {
    this.activeSpeakerKey3D = '';
    this.activeSpeakerLine3D = '';
    this.activeSpeakerChunkText3D = '';
    this.activeSpeakerChunkBadge3D = '';
    this.activeOverworldRabbitSpeakTimer = 0;
    const rabbitRig = this.mobRigs.get('npc_white_rabbit');
    if (rabbitRig?.speechBubble) {
      updateSpeechBubbleVisual3D(rabbitRig.speechBubble, 'The White Rabbit', '', '#c084fc', false, this.wonderlandAnimClock);
    }
    const wState = this.unifiedPayload?.wonderlandState ?? createWonderlandNarrativeState();
    for (const other of this.underworldCharacterRigs) {
      other.runtime.speakTimer = 0;
      applyWonderlandRigPose(other, wState, this.wonderlandAnimClock, false);
    }
    for (const s of this.underworldSentryRigs) {
      s.runtime.speakTimer = 0;
      updateSpeechBubbleVisual3D(s.speechBubble, `${s.biologicalSex === 'female' ? '♀' : '♂'} ${s.displayName}`, '', '#ff6a00', false, this.wonderlandAnimClock);
      if (s.nameSprite) {
        const dist = Math.hypot(this.playerWorldX - s.patrolX, this.playerWorldZ - s.patrolZ);
        s.nameSprite.visible = dist <= 13.0;
      }
    }
    if (this.livingActorsRef) {
      for (const actor of this.livingActorsRef.actors) {
        actor.lastSpokenTimer = 0;
        const rig = this.livingActorRigs.get(actor.id);
        if (rig) {
          updateLivingActorRig3D(rig, actor, this.camera.quaternion, this.wonderlandAnimClock);
        }
      }
    }
    if (this.isContextSafe()) {
      this.updateCameraAndCharacters(0);
      this.safeRender();
    }
  }

  public setSuppressed3DSpeakerKey(key: string | null): void {
    this.suppressed3DSpeakerKey = key;
  }

  public triggerCharacterSpeechVisual(charId: WonderlandCharacterId, line: string, durationSec?: number): void {
    const wState = this.unifiedPayload?.wonderlandState ?? createWonderlandNarrativeState();
    const charKey = `char:${charId}`;
    this.activeSpeakerKey3D = charKey;
    this.activeSpeakerLine3D = line;
    const suppressed = this.suppressed3DSpeakerKey === charKey;
    const inOverworld = this.playerWorldY >= -0.5;
    const prof = getCharacterPhysicsProfile(charId);
    const dur = durationSec ?? estimateSpeechDurationSec(line, prof.voice.rate);
    if (charId === 'white_rabbit') {
      this.activeOverworldRabbitSpeakTimer = Math.max(this.activeOverworldRabbitSpeakTimer, dur);
      const rabbitRig = this.mobRigs.get('npc_white_rabbit');
      if (rabbitRig?.speechBubble) {
        const showOverworldRabbit = inOverworld && !suppressed;
        updateSpeechBubbleVisual3D(
          rabbitRig.speechBubble,
          '♂ The White Rabbit',
          line,
          '#c084fc',
          showOverworldRabbit,
          this.wonderlandAnimClock,
          showOverworldRabbit ? this.activeSpeakerChunkText3D || undefined : undefined,
          showOverworldRabbit ? this.activeSpeakerChunkBadge3D || undefined : undefined
        );
      }
    }
    for (const other of this.underworldCharacterRigs) {
      if (other.spec.id !== charId) {
        other.runtime.speakTimer = 0;
        applyWonderlandRigPose(other, wState, this.wonderlandAnimClock, false, undefined, undefined, true);
      }
    }
    for (const s of this.underworldSentryRigs) {
      s.runtime.speakTimer = 0;
      s.runtime.greetCooldown = Math.max(s.runtime.greetCooldown, 8.0);
      updateSpeechBubbleVisual3D(s.speechBubble, `SENTRY-${s.index + 1}`, '', '#ff6a00', false, this.wonderlandAnimClock);
    }
    const rig = this.underworldCharacterRigs.find((r) => r.spec.id === charId);
    if (rig) {
      setRigSpeechLine(rig, rig.spec.name, line, dur);
      rig.runtime.greetCooldown = Math.max(rig.runtime.greetCooldown, 8.0);
      const suppressRig = suppressed || (charId === 'white_rabbit' && inOverworld);
      applyWonderlandRigPose(
        rig,
        wState,
        this.wonderlandAnimClock,
        true,
        suppressRig ? undefined : this.activeSpeakerChunkText3D || undefined,
        suppressRig ? undefined : this.activeSpeakerChunkBadge3D || undefined,
        suppressRig
      );
    }
    if (this.isContextSafe()) {
      this.updateCameraAndCharacters(0);
      this.safeRender();
    }
  }

  public triggerSentrySpeechVisual(sentryIndex: number, line: string, durationSec?: number): void {
    const wState = this.unifiedPayload?.wonderlandState ?? createWonderlandNarrativeState();
    this.activeSpeakerKey3D = `sentry:${sentryIndex}`;
    this.activeSpeakerLine3D = line;
    for (const other of this.underworldCharacterRigs) {
      other.runtime.speakTimer = 0;
      applyWonderlandRigPose(other, wState, this.wonderlandAnimClock, false);
    }
    for (const s of this.underworldSentryRigs) {
      if (s.index === sentryIndex) {
        const dur = durationSec ?? estimateSpeechDurationSec(line, UNDERWORLD_SENTRY_PROFILE.voice.rate);
        setRigSpeechLine(s, `SENTRY-${sentryIndex + 1}`, line, dur);
        updateSpeechBubbleVisual3D(
          s.speechBubble,
          `SENTRY-${sentryIndex + 1}`,
          line,
          s.runtime.bumpTimer > 0 ? '#ef4444' : '#ff6a00',
          true,
          this.wonderlandAnimClock,
          this.activeSpeakerChunkText3D || undefined,
          this.activeSpeakerChunkBadge3D || undefined
        );
        if (s.nameSprite) s.nameSprite.visible = false;
      } else {
        s.runtime.speakTimer = 0;
        updateSpeechBubbleVisual3D(s.speechBubble, `SENTRY-${s.index + 1}`, '', '#ff6a00', false, this.wonderlandAnimClock);
      }
    }
    if (this.isContextSafe()) {
      this.updateCameraAndCharacters(0);
      this.safeRender();
    }
  }

  public setActiveSpeakerVisual(ev: UnderworldInteractionEvent | null, durationSec?: number): void {
    if (!ev || ev.entityKind === 'player') {
      this.clearAllUnderworldSpeechVisuals();
      return;
    }
    if (ev.entityKind === 'sentry' && ev.sentryIndex !== undefined) {
      this.triggerSentrySpeechVisual(ev.sentryIndex, ev.line, durationSec);
      return;
    }
    if (ev.entityKind === 'wonderland_character' && ev.charId) {
      this.triggerCharacterSpeechVisual(ev.charId, ev.line, durationSec);
      return;
    }
    if ((ev.entityKind === 'mob' || ev.entityKind === 'enemy' || ev.entityKind === 'boss') && ev.actorId) {
      const actorKey = `actor:${ev.actorId}`;
      this.activeSpeakerKey3D = actorKey;
      this.activeSpeakerLine3D = ev.line;
      const suppressed = this.suppressed3DSpeakerKey === actorKey;
      const dur = durationSec ?? estimateSpeechDurationSec(ev.line, ev.voice.rate);
      const wState = this.unifiedPayload?.wonderlandState ?? createWonderlandNarrativeState();
      for (const other of this.underworldCharacterRigs) {
        other.runtime.speakTimer = 0;
        applyWonderlandRigPose(other, wState, this.wonderlandAnimClock, false, undefined, undefined, true);
      }
      const actor = this.livingActorsRef?.actors.find((a) => a.id === ev.actorId);
      if (actor) {
        actor.lastSpokenLine = ev.line;
        actor.lastSpokenTimer = Math.max(actor.lastSpokenTimer, dur);
        const rig = this.livingActorRigs.get(actor.id);
        if (rig) {
          updateLivingActorRig3D(
            rig,
            actor,
            this.camera.quaternion,
            this.wonderlandAnimClock,
            suppressed ? undefined : this.activeSpeakerChunkText3D || undefined,
            suppressed ? undefined : this.activeSpeakerChunkBadge3D || undefined,
            suppressed
          );
        }
      }
      return;
    }
    this.clearAllUnderworldSpeechVisuals();
  }

  public keepActiveSpeakerAlive(ev: UnderworldInteractionEvent | null, minRemainingSec = 2.0): void {
    if (!ev || ev.entityKind === 'player') return;
    if (ev.entityKind === 'wonderland_character' && ev.charId === 'white_rabbit') {
      this.activeOverworldRabbitSpeakTimer = Math.max(this.activeOverworldRabbitSpeakTimer, minRemainingSec);
    }
    if (ev.entityKind === 'sentry' && ev.sentryIndex !== undefined) {
      const s = this.underworldSentryRigs.find((r) => r.index === ev.sentryIndex);
      if (s && s.runtime.activeSpeechLine) {
        s.runtime.speakTimer = Math.max(s.runtime.speakTimer, minRemainingSec);
      }
      return;
    }
    if (ev.entityKind === 'wonderland_character' && ev.charId) {
      const rig = this.underworldCharacterRigs.find((r) => r.spec.id === ev.charId);
      if (rig && rig.runtime.activeSpeechLine) {
        rig.runtime.speakTimer = Math.max(rig.runtime.speakTimer, minRemainingSec);
      }
      return;
    }
    if ((ev.entityKind === 'mob' || ev.entityKind === 'enemy' || ev.entityKind === 'boss') && ev.actorId) {
      const actor = this.livingActorsRef?.actors.find((a) => a.id === ev.actorId);
      if (actor && actor.lastSpokenLine) {
        actor.lastSpokenTimer = Math.max(actor.lastSpokenTimer, minRemainingSec);
      }
    }
  }

  public syncLivingActors(state: LivingActorsState): void {
    this.livingActorsRef = state;
    const inUnderworld = this.playerWorldY < -0.5;
    const activeIds = new Set<string>();
    const nextHitMeshes: THREE.Object3D[] = [];

    for (const actor of state.actors) {
      // Static Underworld rigs already handle their own mesh when in Underworld
      const handledByUnderworldRig =
        actor.realm === 'underworld' &&
        (actor.role === 'character' ||
          actor.role === 'sentry' ||
          (actor.charId !== undefined && this.underworldCharacterRigs.some((r) => r.spec.id === actor.charId)));
      if (handledByUnderworldRig) {
        if (actor.charId) {
          const rig = this.underworldCharacterRigs.find((r) => r.spec.id === actor.charId);
          if (rig) {
            rig.baseX = actor.x;
            rig.baseZ = actor.z;
            if (rig.hpBarBg && rig.hpBarFill) {
              const showHp = actor.alive && actor.hp < actor.maxHp;
              rig.hpBarBg.visible = showHp || actor.isBoss;
              if (rig.hpBarBg.visible) {
                rig.hpBarBg.quaternion.copy(this.camera.quaternion);
                const ratio = Math.max(0.02, actor.hp / Math.max(1, actor.maxHp));
                rig.hpBarFill.scale.set(ratio, 1, 1);
                rig.hpBarFill.position.x = -(1 - ratio) * 0.43;
              }
            }
            if (!actor.alive) {
              rig.bodyPivot.rotation.z = Math.PI * 0.5;
            }
          }
        } else if (actor.sentryIndex !== undefined) {
          const sRig = this.underworldSentryRigs.find((s) => s.index === actor.sentryIndex);
          if (sRig && sRig.hpBarBg && sRig.hpBarFill) {
            const showHp = actor.alive && actor.hp < actor.maxHp;
            sRig.hpBarBg.visible = showHp;
            if (showHp) {
              sRig.hpBarBg.quaternion.copy(this.camera.quaternion);
              const ratio = Math.max(0.02, actor.hp / Math.max(1, actor.maxHp));
              sRig.hpBarFill.scale.set(ratio, 1, 1);
              sRig.hpBarFill.position.x = -(1 - ratio) * 0.43;
            }
            if (!actor.alive) {
              sRig.bodyPivot.rotation.z = Math.PI * 0.5;
            }
          }
        }
        continue;
      }

      // Dynamic Living Actor Rig (Bosses, Enemies, or cross-realm characters in Overworld/Underworld)
      const visibleInRealm = inUnderworld ? actor.realm === 'underworld' : actor.realm === 'overworld';
      if (!visibleInRealm) continue;

      activeIds.add(actor.id);
      let rig = this.livingActorRigs.get(actor.id);
      if (!rig) {
        rig = buildLivingActorRig3D(actor);
        this.livingActorRigs.set(actor.id, rig);
        this.livingActorsGroup.add(rig.root);
      }
      const isThisSpeaker = this.activeSpeakerKey3D === `actor:${actor.id}`;
      updateLivingActorRig3D(
        rig,
        actor,
        this.camera.quaternion,
        this.wonderlandAnimClock,
        isThisSpeaker ? this.activeSpeakerChunkText3D || undefined : undefined,
        isThisSpeaker ? this.activeSpeakerChunkBadge3D || undefined : undefined
      );
      nextHitMeshes.push(rig.hitMesh);
    }

    for (const [id, rig] of this.livingActorRigs.entries()) {
      if (!activeIds.has(id)) {
        this.livingActorsGroup.remove(rig.root);
        this.livingActorRigs.delete(id);
      }
    }
    this.livingActorHitMeshes = nextHitMeshes;
  }

  public interactWithSentryRig(sentryIndex: number, reason: 'manual_talk' | 'bump' | 'auto_greet' = 'manual_talk'): boolean {
    const sRig = this.underworldSentryRigs.find((s) => s.index === sentryIndex);
    if (!sRig) return false;
    const seqIdx = sRig.runtime.lastLineIndex;
    sRig.runtime.lastLineIndex += 1;
    if (reason === 'bump') {
      sRig.runtime.bumpTimer = 0.6;
      sRig.runtime.bumpCooldown = 2.0;
    }
    const sex: BiologicalSex = sRig.biologicalSex;
    const sVoice = getVoiceProfileForActorKind('sentry', sex);
    const sBank = getDialogueBankForMobOrEnemy('sentry', sex, sRig.displayName);
    if (reason === 'manual_talk') {
      const ev = buildSentryCanonPassageEvent(sentryIndex, seqIdx, 'manual_talk');
      this.callbacks.onUnderworldSpeechEvent?.({
        ...ev,
        speakerName: sRig.displayName,
        biologicalSex: sex,
        voice: sVoice,
      });
      return true;
    }
    const pool = reason === 'bump' ? sBank.hurtLines : sBank.greetings;
    const line = pool[seqIdx % pool.length];
    this.callbacks.onUnderworldSpeechEvent?.({
      entityKind: 'sentry',
      sentryIndex,
      biologicalSex: sex,
      speakerName: sRig.displayName,
      line,
      mood: `Sub-grid ${sex} patrol sentry scanning circuit logic`,
      reason,
      voice: sVoice,
    });
    return true;
  }

  public interactNearestUnderworldCharacter(): boolean {
    if (this.playerWorldY >= -0.5) {
      // Overworld parity: allow pressing [E] next to or looking at The White Rabbit
      if (this.hoveredVoxel?.wonderlandCharId === 'white_rabbit' || this.hoveredVoxel?.mobId === 'npc_white_rabbit') {
        this.callbacks.onWonderlandInteract?.('white_rabbit');
        return true;
      }
      const rabbit = this.currentWorld?.survival.entities.find((e) => e.id === 'npc_white_rabbit');
      if (rabbit) {
        const d = Math.hypot(this.playerWorldX - (rabbit.x ?? 0), this.playerWorldZ - (rabbit.z ?? 0));
        if (d <= 4.5) {
          this.callbacks.onWonderlandInteract?.('white_rabbit');
          return true;
        }
      }
      return false;
    }
    // Check hovered Wonderland character or sentry first
    if (this.hoveredVoxel?.wonderlandCharId) {
      this.callbacks.onWonderlandInteract?.(this.hoveredVoxel.wonderlandCharId);
      return true;
    }
    if (this.hoveredVoxel?.underworldSentryIndex !== undefined) {
      return this.interactWithSentryRig(this.hoveredVoxel.underworldSentryIndex, 'manual_talk');
    }
    const nearest = findNearestInteractableWonderlandCharacter(
      this.underworldCharacterRigs,
      this.playerWorldX,
      this.playerWorldZ
    );
    let nearestSentry: UnderworldSentryRig3D | null = null;
    let bestSentryDist = 3.8;
    for (const s of this.underworldSentryRigs) {
      const d = Math.hypot(this.playerWorldX - s.patrolX, this.playerWorldZ - s.patrolZ);
      if (d <= bestSentryDist) {
        bestSentryDist = d;
        nearestSentry = s;
      }
    }
    if (nearest && (!nearestSentry || nearest.distance <= bestSentryDist)) {
      this.callbacks.onWonderlandInteract?.(nearest.spec.id);
      return true;
    }
    if (nearestSentry) {
      return this.interactWithSentryRig(nearestSentry.index, 'manual_talk');
    }
    return false;
  }

  public getActiveUnderworldSpeakers(): Array<{ id: string; speaker: string; line: string; remainingSec: number }> {
    const out: Array<{ id: string; speaker: string; line: string; remainingSec: number }> = [];
    for (const rig of this.underworldCharacterRigs) {
      if (rig.runtime.speakTimer > 0 && rig.runtime.activeSpeechLine) {
        out.push({
          id: rig.spec.id,
          speaker: rig.spec.name,
          line: rig.runtime.activeSpeechLine,
          remainingSec: rig.runtime.speakTimer,
        });
      }
    }
    for (const s of this.underworldSentryRigs) {
      if (s.runtime.speakTimer > 0 && s.runtime.activeSpeechLine) {
        out.push({
          id: s.id,
          speaker: `SENTRY-${s.index + 1}`,
          line: s.runtime.activeSpeechLine,
          remainingSec: s.runtime.speakTimer,
        });
      }
    }
    return out;
  }

  private getRobloxStudsTexture(): THREE.CanvasTexture {
    if (this.robloxStudsTex) return this.robloxStudsTex;
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // Neutral white-grey base so material color tints molded LEGO studs cleanly
      ctx.fillStyle = '#e5e7eb';
      ctx.fillRect(0, 0, 64, 64);
      // Subtle molded brick grid seam
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, 62, 62);
      // 2x2 Classic Roblox Studs
      const centers = [
        [16, 16],
        [48, 16],
        [16, 48],
        [48, 48],
      ];
      for (const [cx, cy] of centers) {
        // Outer drop shadow ring
        ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
        ctx.beginPath();
        ctx.arc(cx + 1.5, cy + 1.5, 10.5, 0, Math.PI * 2);
        ctx.fill();
        // Stud cylinder face
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx, cy, 10, 0, Math.PI * 2);
        ctx.fill();
        // Inner bevel rim
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(cx, cy, 9.6, 0, Math.PI * 2);
        ctx.stroke();
        // Specular crescent highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.beginPath();
        ctx.arc(cx - 2.2, cy - 2.2, 5.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    this.robloxStudsTex = tex;
    return tex;
  }

  private voxelBlockTexId(block: VoxelBlock): string {
    switch (block.type) {
      case 'lamp':
        return block.isPowered ? 'redstone_lamp_on' : 'redstone_lamp_off';
      case 'copper_grate':
      case 'copper_bulb':
        return 'copper_block';
      case 'tuff_bricks':
        return 'cobblestone';
      case 'honey_block':
        return 'slime';
      case 'calibrated_sculk_sensor':
        return 'sculk_sensor';
      default:
        return block.type;
    }
  }

  private facing6ToYaw(f: Facing6): number {
    switch (f) {
      case 'north': return Math.PI;
      case 'south': return 0;
      case 'east': return Math.PI / 2;
      case 'west': return -Math.PI / 2;
      default: return 0;
    }
  }

  private rebuildUnifiedCompounds(payload: UnifiedCompoundsSyncPayload) {
    this.disposeTransientGroup(this.compoundsGroup, true);
    this.compoundTargets = [];
    this.rabbitHoleClockHands = [];

    // ------------------------------------------------------------------
    // 0. MC OVERWORLD HUB: ROAD SIGNPOSTS, WONDERLAND RABBIT HOLE & ROBOT ODYSSEY BEDROOM
    // ------------------------------------------------------------------
    {
      const hubPortals: Array<{ id: UnifiedDistrictId; label: string; x: number; z: number; rotY: number; hex: number }> = [
        { id: 'relic_roads', label: 'North Caravan Road -> Relic Roads (Classic)', x: -2.0, z: -5.8, rotY: 0, hex: 0xd9a256 },
        { id: 'relic_roads_v56', label: 'East Caravan Bridge -> Relic Roads v56 (Road Time)', x: 2.4, z: -5.8, rotY: 0, hex: 0x63d6c8 },
        { id: 'merchants_journey', label: "South Trade Highway -> Merchant's Journey (r82)", x: 3.0, z: 5.8, rotY: Math.PI, hex: 0xf5b84b },
      ];
      const hubStoneMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.75 });
      for (const hp of hubPortals) {
        const g = new THREE.Group();
        g.position.set(hp.x, 1.0, hp.z);
        g.rotation.y = hp.rotY;
        const pL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.3, 0.28), hubStoneMat);
        pL.position.set(-0.78, 1.15, 0);
        const pR = pL.clone();
        pR.position.x = 0.78;
        const beamMat = new THREE.MeshStandardMaterial({
          color: hp.hex,
          emissive: hp.hex,
          emissiveIntensity: 0.7,
          roughness: 0.3,
        });
        const topBar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.3, 0.34), beamMat);
        topBar.position.set(0, 2.42, 0);
        const veil = new THREE.Mesh(
          new THREE.PlaneGeometry(1.26, 2.05),
          new THREE.MeshBasicMaterial({ color: hp.hex, transparent: true, opacity: 0.3, side: THREE.DoubleSide })
        );
        veil.position.set(0, 1.12, 0);
        const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), beamMat);
        core.position.set(0, 1.28, 0);
        const hit = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.6, 0.8), this.hitBoxMat);
        hit.position.set(0, 1.3, 0);
        hit.userData = {
          crossRealmDistrictId: hp.id,
          compoundLabel: hp.label,
        };
        g.add(pL, pR, topBar, veil, core, hit);
        this.compoundsGroup.add(g);
        this.compoundTargets.push(hit);
      }

      // 0A. White Rabbit Meadow Trail Markers (Spawn -> Rabbit Hole)
      const roseTileMat = new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.28,
        roughness: 0.6,
      });
      const trailPts: Array<[number, number]> = [
        [-1.6, -0.1],
        [0.0, -0.45],
        [1.5, -0.8],
        [3.1, -1.25],
        [4.5, -1.7],
        [5.5, -1.95],
      ];
      for (const [tx, tz] of trailPts) {
        const stone = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.55), roseTileMat);
        stone.position.set(tx, 1.03, tz);
        this.compoundsGroup.add(stone);
      }

      // 0B. Alice in Wonderland & Through the Looking-Glass Open Vertical Rabbit Hole Shaft (Y = 1 -> -12)
      const rhX = RABBIT_HOLE_CENTER.x;
      const rhZ = RABBIT_HOLE_CENTER.z;
      const rhGroup = new THREE.Group();
      rhGroup.position.set(rhX, 0, rhZ);

      const curbMat = new THREE.MeshStandardMaterial({
        color: 0x6b21a8,
        emissive: 0x9333ea,
        emissiveIntensity: 0.45,
        roughness: 0.5,
      });
      const curbN = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.16, 0.22), curbMat);
      curbN.position.set(0, 1.06, -1.08);
      const curbS = curbN.clone();
      curbS.position.set(0, 1.06, 1.08);
      const curbW = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 2.0), curbMat);
      curbW.position.set(-1.08, 1.06, 0);
      const curbE = curbW.clone();
      curbE.position.set(1.08, 1.06, 0);
      rhGroup.add(curbN, curbS, curbW, curbE);

      // Through-the-Looking-Glass Silver Mirror & Chessboard Archway framing the East rim
      const silverMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        metalness: 0.82,
        roughness: 0.22,
      });
      const archPillarL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 3.0, 0.26), silverMat);
      archPillarL.position.set(1.1, 2.5, -0.95);
      const archPillarR = archPillarL.clone();
      archPillarR.position.set(1.1, 2.5, 0.95);
      const archTop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 2.25), silverMat);
      archTop.position.set(1.1, 4.05, 0);
      const mirrorGlass = new THREE.Mesh(
        new THREE.PlaneGeometry(1.68, 2.75),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.28,
          side: THREE.DoubleSide,
        })
      );
      mirrorGlass.rotation.y = Math.PI / 2;
      mirrorGlass.position.set(1.1, 2.52, 0);
      rhGroup.add(archPillarL, archPillarR, archTop, mirrorGlass);

      // Chessboard lintel squares on top of Looking-Glass Arch
      const chessWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
      const chessBlackMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45 });
      for (let ci = 0; ci < 6; ci++) {
        const sq = new THREE.Mesh(
          new THREE.BoxGeometry(0.34, 0.24, 0.34),
          ci % 2 === 0 ? chessWhiteMat : chessBlackMat
        );
        sq.position.set(1.1, 4.3, -0.85 + ci * 0.34);
        rhGroup.add(sq);
      }

      // Open vertical shaft beacon (hollow cylinder so player sees straight down to Y = -12)
      const rhBeacon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.88, 0.88, 12.6, 14, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xc084fc,
          transparent: true,
          opacity: 0.14,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      rhBeacon.position.set(0, -5.3, 0);
      rhGroup.add(rhBeacon);

      // Interior Wonderland shaft props (Bookshelves, Cupboards, Orange Marmalade Jars, Ticking Clocks, Mirrors & Chess Tiles)
      const shelfWoodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.78 });
      const bookRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.7 });
      const bookCyanMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.7 });
      const marmaladeMat = new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xea580c,
        emissiveIntensity: 0.65,
        roughness: 0.25,
      });
      const clockGoldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.7, roughness: 0.25 });
      const clockFaceMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
      const clockHandMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

      const shaftLevels = [-1.4, -3.6, -5.8, -8.2, -10.2];
      shaftLevels.forEach((sy, idx) => {
        // West wall: oak cupboard/bookshelf with colorful books + orange marmalade jar
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.78, 1.35), shelfWoodMat);
        shelf.position.set(-1.02, sy, 0);
        const bookRow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.85), idx % 2 === 0 ? bookRedMat : bookCyanMat);
        bookRow.position.set(-0.88, sy + 0.08, -0.18);
        const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.28, 8), marmaladeMat);
        jar.position.set(-0.86, sy + 0.12, 0.44);
        rhGroup.add(shelf, bookRow, jar);

        // North wall: Looking-Glass wall mirror or chessboard tile frieze
        if (idx % 2 === 0) {
          const wallMirror = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.86, 0.12), mirrorGlass.material);
          wallMirror.position.set(0, sy, -1.04);
          const mFrame = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.98, 0.08), silverMat);
          mFrame.position.set(0, sy, -1.09);
          rhGroup.add(mFrame, wallMirror);
        } else {
          for (let k = -1; k <= 1; k++) {
            const tile = new THREE.Mesh(
              new THREE.BoxGeometry(0.45, 0.45, 0.1),
              (k + idx) % 2 === 0 ? chessWhiteMat : chessBlackMat
            );
            tile.position.set(k * 0.46, sy, -1.04);
            rhGroup.add(tile);
          }
        }

        // South/East walls: Ticking Alice Wall Clock
        const cPos: [number, number, number] = idx % 2 === 0 ? [0, sy, 1.03] : [1.03, sy, 0];
        const cRotY = idx % 2 === 0 ? Math.PI : -Math.PI / 2;
        const clockGrp = new THREE.Group();
        clockGrp.position.set(cPos[0], cPos[1], cPos[2]);
        clockGrp.rotation.y = cRotY;
        const cRim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 12), clockGoldMat);
        cRim.rotation.x = Math.PI / 2;
        const cDial = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.09, 12), clockFaceMat);
        cDial.rotation.x = Math.PI / 2;
        const handPivot = new THREE.Group();
        handPivot.position.set(0, 0, 0.055);
        const handBar = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.19, 0.02), clockHandMat);
        handBar.position.set(0, 0.08, 0);
        handPivot.add(handBar);
        handPivot.rotation.z = idx * 0.9;
        clockGrp.add(cRim, cDial, handPivot);
        rhGroup.add(clockGrp);
        this.rabbitHoleClockHands.push(handPivot);
      });

      const rhLight = new THREE.PointLight(0xd946ef, 1.35, 16, 1.4);
      rhLight.position.set(0, -4.5, 0);
      rhGroup.add(rhLight);
      this.compoundsGroup.add(rhGroup);

      // 0C. Official 1984 Robot Odyssey Player's Bedroom House (-13..-6, -8..-2) + Bed + Open Bedside Chute
      const brGroup = new THREE.Group();
      const bedMesh = this.buildBedMesh(1.0);
      bedMesh.scale.set(1.4, 1.15, 1.75);
      bedMesh.position.set(-10.5, 0, -4.5);
      const bedHit = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 1.9), this.hitBoxMat);
      bedHit.position.set(-10.5, 1.45, -4.5);
      bedHit.userData = {
        underworldAction: 'bed_fall',
        compoundLabel: 'Robot Odyssey Bed (Tumble Down Bedside Chute)',
      };
      brGroup.add(bedMesh, bedHit);
      this.compoundTargets.push(bedHit);

      // Bedside Apple //e Desk & Lantern inside Bedroom
      const deskMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 });
      const desk = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 0.75), deskMat);
      desk.position.set(-11.2, 1.36, -6.3);
      const crtBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.45, 0.45),
        new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.6 })
      );
      crtBody.position.set(-11.2, 1.95, -6.3);
      const crtScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.42, 0.3),
        new THREE.MeshBasicMaterial({ color: 0x14cfff })
      );
      crtScreen.position.set(-11.2, 1.96, -6.07);
      const bedLantern = this.buildLanternMesh(0);
      bedLantern.position.set(-9.5, 3.25, -5.8);
      const brLight = new THREE.PointLight(0xfbbf24, 1.3, 12, 1.4);
      brLight.position.set(-9.5, 2.9, -4.8);
      brGroup.add(desk, crtBody, crtScreen, bedLantern, brLight);

      // Open 2x2 Bedside Chute Trim & Robot Odyssey Sewer Conduit Shaft (Y = 0..-12) at BED_HOLE_CENTER (-7, -4)
      const bhX = BED_HOLE_CENTER.x;
      const bhZ = BED_HOLE_CENTER.z;
      const chuteRimMat = new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        emissive: 0x14cfff,
        emissiveIntensity: 0.65,
        roughness: 0.4,
      });
      const bCurbN = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.14, 0.18), chuteRimMat);
      bCurbN.position.set(bhX, 1.04, bhZ - 1.06);
      const bCurbS = bCurbN.clone();
      bCurbS.position.set(bhX, 1.04, bhZ + 1.06);
      const bCurbW = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 1.95), chuteRimMat);
      bCurbW.position.set(bhX - 1.06, 1.04, bhZ);
      const bCurbE = bCurbW.clone();
      bCurbE.position.set(bhX + 1.06, 1.04, bhZ);
      brGroup.add(bCurbN, bCurbS, bCurbW, bCurbE);

      const conduitOrangeMat = new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xea580c,
        emissiveIntensity: 0.45,
        roughness: 0.45,
      });
      const circuitCyanMat = new THREE.MeshStandardMaterial({
        color: 0x14cfff,
        emissive: 0x0284c7,
        emissiveIntensity: 0.75,
        roughness: 0.3,
      });
      for (const cy of [-1.5, -4.0, -6.5, -9.0]) {
        const pipeN = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.95, 8), conduitOrangeMat);
        pipeN.rotation.z = Math.PI / 2;
        pipeN.position.set(bhX, cy, bhZ - 1.02);
        const railW = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 1.85), circuitCyanMat);
        railW.position.set(bhX - 1.02, cy, bhZ);
        const railS = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.24, 0.1), circuitCyanMat);
        railS.position.set(bhX, cy, bhZ + 1.02);
        brGroup.add(pipeN, railW, railS);
      }
      const bedChuteBeacon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.86, 0.86, 12.6, 14, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0x14cfff,
          transparent: true,
          opacity: 0.14,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      bedChuteBeacon.position.set(bhX, -5.3, bhZ);
      const bedChuteLight = new THREE.PointLight(0x14cfff, 1.2, 16, 1.4);
      bedChuteLight.position.set(bhX, -4.5, bhZ);
      brGroup.add(bedChuteBeacon, bedChuteLight);

      this.compoundsGroup.add(brGroup);
    }

    // ------------------------------------------------------------------
    // 1. NE DISTRICT: MC 1.21+ VOLUMETRIC REDSTONE LAB (origin 9, 1, -38)
    // ------------------------------------------------------------------
    {
      const spec = UNIFIED_COMPOUNDS.volumetric_lab;
      const vw = Math.min(payload.voxelWorld.width, 23);
      const vh = Math.min(payload.voxelWorld.height, 14);
      const vd = Math.min(payload.voxelWorld.depth, 23);

      // Copper-bordered engineering deck pad
      const borderFrame = new THREE.Mesh(
        new THREE.BoxGeometry(24.4, 0.16, 24.4),
        new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.55, metalness: 0.35 })
      );
      borderFrame.position.set(spec.originX + vw * 0.5 - 0.5, spec.originY + 0.92, spec.originZ + vd * 0.5 - 0.5);
      borderFrame.receiveShadow = true;
      this.compoundsGroup.add(borderFrame);

      // Beacon pylon at Lab entrance
      const pylonMat = new THREE.MeshStandardMaterial({
        color: 0xd97706,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.6,
        roughness: 0.35,
      });
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.8, 0.42), pylonMat);
      pylon.position.set(spec.minX + 1.2, spec.floorY + 1.4, spec.maxZ - 0.8);
      this.compoundsGroup.add(pylon);

      const labLight = new THREE.PointLight(0xfbbf24, 1.4, 24, 1.5);
      labLight.position.set(spec.originX + vw * 0.5, spec.originY + 7, spec.originZ + vd * 0.5);
      this.compoundsGroup.add(labLight);

      // Optional 1-voxel engineering floor grid synced from Redstone Lab toolbar
      if (payload.showGrid !== false) {
        const gridSize = Math.max(vw, vd);
        const labGrid = new THREE.GridHelper(gridSize, gridSize, 0xf59e0b, 0x475569);
        labGrid.position.set(spec.originX + vw * 0.5 - 0.5, spec.originY + 1.01, spec.originZ + vd * 0.5 - 0.5);
        this.compoundsGroup.add(labGrid);
      }

      const showSignals = payload.showSignals !== false;
      const showChargeXRay = Boolean(payload.showChargeXRay);
      const xrayMatOn = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9, depthTest: false });
      const signalHaloGeo = new THREE.SphereGeometry(0.11, 8, 8);
      const signalHaloMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.85, depthTest: false });

      const hitGeo = this.sharedGeo.hitBox;
      const unitGeo = this.sharedGeo.unitBox;
      const dustRedLit = new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xdc2626,
        emissiveIntensity: 0.85,
        roughness: 0.45,
      });
      const dustRedDim = new THREE.MeshStandardMaterial({ color: 0x5c1111, roughness: 0.7 });

      for (let vy = 0; vy < vh; vy++) {
        for (let vz = 0; vz < vd; vz++) {
          for (let vx = 0; vx < vw; vx++) {
            const b = getBlock(payload.voxelWorld, vx, vy, vz);
            if (!b || b.type === 'air') continue;

            const wx = spec.originX + vx + 0.5;
            const wy = spec.originY + vy + 0.5;
            const wz = spec.originZ + vz + 0.5;
            const ud = {
              voxelCoord: [vx, vy, vz] as [number, number, number],
              compoundLabel: `1.21 ${BLOCK_CATALOG[b.type]?.shortLabel ?? b.type}`,
            };

            const isEnergized = Boolean(b.isPowered || b.bulbLit || (b.wirePower ?? 0) > 0);
            if (showChargeXRay && isEnergized) {
              const xBox = new THREE.LineSegments(this.sharedGeo.outlineBox, xrayMatOn);
              xBox.position.set(wx, wy, wz);
              xBox.scale.set(1.03, 1.03, 1.03);
              xBox.renderOrder = 20;
              this.compoundsGroup.add(xBox);
            }
            if (showSignals && isEnergized) {
              const sigLvl = Math.max(0, Math.min(15, b.wirePower ?? (b.isPowered || b.bulbLit ? 15 : 0)));
              const halo = new THREE.Mesh(signalHaloGeo, signalHaloMat);
              halo.position.set(wx, wy + 0.62, wz);
              halo.scale.setScalar(0.55 + (sigLvl / 15) * 0.65);
              halo.renderOrder = 21;
              this.compoundsGroup.add(halo);
            }

            const isSelected =
              payload.selectedVoxelCoord &&
              payload.selectedVoxelCoord[0] === vx &&
              payload.selectedVoxelCoord[1] === vy &&
              payload.selectedVoxelCoord[2] === vz;

            if (isSelected) {
              const selBox = new THREE.LineSegments(
                this.sharedGeo.outlineBox,
                new THREE.LineBasicMaterial({ color: 0x22d3ee })
              );
              selBox.position.set(wx, wy, wz);
              selBox.scale.set(1.06, 1.06, 1.06);
              this.compoundsGroup.add(selBox);
            }

            if (b.type === 'wire') {
              const powered = (b.wirePower ?? 0) > 0;
              const mat = powered ? dustRedLit : dustRedDim;
              const wg = new THREE.Group();
              wg.position.set(wx, spec.originY + vy + 0.04, wz);
              const center = new THREE.Mesh(this.sharedGeo.wireCenter, mat);
              wg.add(center);
              const conns = b.wireConnections;
              if (conns?.n) {
                const arm = new THREE.Mesh(this.sharedGeo.wireArmZ, mat);
                arm.position.set(0, 0, -0.25);
                wg.add(arm);
              }
              if (conns?.s) {
                const arm = new THREE.Mesh(this.sharedGeo.wireArmZ, mat);
                arm.position.set(0, 0, 0.25);
                wg.add(arm);
              }
              if (conns?.w) {
                const arm = new THREE.Mesh(this.sharedGeo.wireArmX, mat);
                arm.position.set(-0.25, 0, 0);
                wg.add(arm);
              }
              if (conns?.e) {
                const arm = new THREE.Mesh(this.sharedGeo.wireArmX, mat);
                arm.position.set(0.25, 0, 0);
                wg.add(arm);
              }
              this.compoundsGroup.add(wg);

              const hit = new THREE.Mesh(hitGeo, this.hitBoxMat);
              hit.position.set(wx, spec.originY + vy + 0.16, wz);
              hit.scale.set(0.95, 0.32, 0.95);
              hit.userData = ud;
              this.compoundsGroup.add(hit);
              this.compoundTargets.push(hit);
              continue;
            }

            if (b.type === 'repeater' || b.type === 'comparator') {
              const slab = new THREE.Mesh(this.sharedGeo.slab, this.texBank.getCubeMaterials('stone'));
              slab.position.set(wx, spec.originY + vy + 0.08, wz);
              slab.rotation.y = this.facing6ToYaw(b.facing);
              const lit = Boolean(b.isPowered || b.repeaterOutput || (b.comparatorOutput ?? 0) > 0);
              const tip = new THREE.Mesh(this.sharedGeo.torchTip, lit ? dustRedLit : dustRedDim);
              tip.position.set(0, 0.14, 0.22);
              slab.add(tip);
              slab.userData = ud;
              this.compoundsGroup.add(slab);
              this.compoundTargets.push(slab);
              continue;
            }

            if (b.type === 'lever' || b.type === 'button' || b.type === 'pressure_plate' || b.type === 'redstone_torch') {
              const active = Boolean(b.poweredState || (b.buttonTimer ?? 0) > 0 || b.torchLit);
              const base = new THREE.Mesh(
                b.type === 'redstone_torch' ? this.sharedGeo.torchStick : this.sharedGeo.leverBase,
                active ? dustRedLit : this.texBank.getCubeMaterials('cobblestone')
              );
              base.position.set(wx, spec.originY + vy + (b.type === 'redstone_torch' ? 0.25 : 0.1), wz);
              base.userData = ud;
              this.compoundsGroup.add(base);
              this.compoundTargets.push(base);
              continue;
            }

            if (b.type === 'slab') {
              const m = new THREE.Mesh(this.sharedGeo.baseSlab, this.texBank.getCubeMaterials('slab'));
              m.position.set(wx, spec.originY + vy + 0.25, wz);
              m.userData = ud;
              this.compoundsGroup.add(m);
              this.compoundTargets.push(m);
              continue;
            }

            if (b.type === 'rail' || b.type === 'powered_rail' || b.type === 'detector_rail' || b.type === 'activator_rail') {
              const m = new THREE.Mesh(this.sharedGeo.railTrack, this.texBank.getCubeMaterials(b.type));
              m.position.set(wx, spec.originY + vy + 0.04, wz);
              m.rotation.y = this.facing6ToYaw(b.facing);
              m.userData = ud;
              this.compoundsGroup.add(m);
              this.compoundTargets.push(m);
              continue;
            }

            if (b.type === 'copper_bulb') {
              const stage = (b.copperStage ?? 0) as CopperStage;
              const bulbMat = this.texBank.getCubeMaterials('copper_block', stage, {
                emissive: b.bulbLit ? 0xf59e0b : 0x000000,
                emissiveIntensity: b.bulbLit ? 0.55 : 0,
              });
              const m = new THREE.Mesh(unitGeo, bulbMat);
              m.position.set(wx, wy, wz);
              if (b.bulbLit) {
                const gem = new THREE.Mesh(
                  new THREE.BoxGeometry(0.44, 0.44, 1.03),
                  new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 1.25 })
                );
                m.add(gem);
              }
              m.userData = ud;
              this.compoundsGroup.add(m);
              this.compoundTargets.push(m);
              continue;
            }

            if (b.type === 'crafter') {
              const m = new THREE.Mesh(unitGeo, this.texBank.getCubeMaterials('furnace'));
              m.position.set(wx, wy, wz);
              const trim = new THREE.Mesh(
                new THREE.BoxGeometry(0.72, 0.06, 0.72),
                new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.3 })
              );
              trim.position.set(0, 0.52, 0);
              m.add(trim);
              m.userData = ud;
              this.compoundsGroup.add(m);
              this.compoundTargets.push(m);
              continue;
            }

            const texId = this.voxelBlockTexId(b);
            const isTrans = b.type === 'glass' || b.type === 'water' || b.type === 'slime' || b.type === 'honey_block';
            const mats = this.texBank.getCubeMaterials(texId, (b.copperStage ?? 0) as CopperStage, {
              transparent: isTrans,
              opacity: b.type === 'water' ? 0.65 : b.type === 'glass' ? 0.45 : isTrans ? 0.78 : 1,
              emissive: b.type === 'lamp' && b.isPowered ? 0xfbbf24 : b.type === 'glowstone' ? 0xfef08a : 0x000000,
              emissiveIntensity: b.type === 'lamp' && b.isPowered ? 0.65 : b.type === 'glowstone' ? 0.45 : 0,
            });
            const m = new THREE.Mesh(unitGeo, mats);
            m.position.set(wx, wy, wz);
            if (BLOCK_CATALOG[b.type]?.hasDirectionalFacing !== 'none') {
              m.rotation.y = this.facing6ToYaw(b.facing);
            }
            m.castShadow = !isTrans && !this.isSoftwareGl;
            m.receiveShadow = true;
            m.userData = ud;
            this.compoundsGroup.add(m);
            this.compoundTargets.push(m);
          }
        }
      }

      // Render Volumetric entities (Breeze, Wind Charge, Minecarts, Lit TNT, Items)
      for (const ent of payload.voxelWorld.entities) {
        const ex = spec.originX + ent.x + 0.5;
        const ey = spec.originY + ent.y + 0.45;
        const ez = spec.originZ + ent.z + 0.5;
        let emesh: THREE.Mesh;
        if (ent.kind === 'breeze') {
          emesh = new THREE.Mesh(
            new THREE.CylinderGeometry(0.32, 0.22, 1.3, 8),
            new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.75, roughness: 0.35 })
          );
        } else if (ent.kind === 'wind_charge') {
          emesh = new THREE.Mesh(
            new THREE.IcosahedronGeometry(0.24, 0),
            new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 1.1 })
          );
        } else {
          const color =
            ent.kind === 'lit_tnt' ? 0xef4444 : ent.kind === 'creeper' ? 0x22c55e : ent.kind === 'zombie' ? 0x16a34a : 0x64748b;
          emesh = new THREE.Mesh(
            new THREE.BoxGeometry(0.68, 0.55, 0.68),
            new THREE.MeshStandardMaterial({ color, roughness: 0.55 })
          );
        }
        emesh.position.set(ex, ey, ez);
        this.compoundsGroup.add(emesh);
      }
    }

    // ------------------------------------------------------------------
    // 2. WEST DISTRICT: APPLE //e ROBOT ODYSSEY 1984 (origin -42, 1, -4)
    // ------------------------------------------------------------------
    {
      const spec = UNIFIED_COMPOUNDS.robot_odyssey;
      if (typeof payload.odysseyMazeLocked === 'boolean') {
        this.odysseyMazeLocked = payload.odysseyMazeLocked;
      }
      const room = payload.odysseyWorld.rooms[payload.odysseyWorld.activeRoomId];
      const cx = -34;
      const cz = 2;
      const tileW = 0.92;
      const tileD = 1.45;

      // Pure NTSC #000000 black floor chamber
      const blackFloor = new THREE.Mesh(
        new THREE.BoxGeometry(19.4, 0.14, 18.2),
        new THREE.MeshBasicMaterial({ color: 0x000000 })
      );
      blackFloor.position.set(cx, spec.floorY + 0.02, cz);
      this.compoundsGroup.add(blackFloor);

      // Subtle cyan CRT outer frame rim (glows purple/magenta when One-Maze Containment Seal is locked)
      const crtRim = new THREE.Mesh(
        new THREE.BoxGeometry(19.8, 0.22, 18.6),
        new THREE.MeshStandardMaterial({
          color: this.odysseyMazeLocked ? 0x7e22ce : 0x0c527a,
          emissive: this.odysseyMazeLocked ? 0xff44fd : 0x000000,
          emissiveIntensity: this.odysseyMazeLocked ? 0.35 : 0,
          roughness: 0.45,
          metalness: 0.3,
        })
      );
      crtRim.position.set(cx, spec.floorY - 0.04, cz);
      this.compoundsGroup.add(crtRim);

      if (this.odysseyMazeLocked) {
        const sealGate = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 3.2, 4.4),
          new THREE.MeshStandardMaterial({
            color: 0xff44fd,
            emissive: 0xff6a00,
            emissiveIntensity: 0.88,
            transparent: true,
            opacity: 0.62,
          })
        );
        sealGate.position.set(spec.maxX - 0.12, spec.floorY + 1.65, cz);
        this.compoundsGroup.add(sealGate);

        const railMat = new THREE.MeshStandardMaterial({
          color: 0xff44fd,
          emissive: 0xff44fd,
          emissiveIntensity: 0.72,
          transparent: true,
          opacity: 0.48,
        });
        const spanW = spec.maxX - spec.minX;
        const spanD = spec.maxZ - spec.minZ;
        const wallN = new THREE.Mesh(new THREE.BoxGeometry(spanW, 2.2, 0.16), railMat);
        wallN.position.set((spec.minX + spec.maxX) * 0.5, spec.floorY + 1.15, spec.minZ + 0.1);
        const wallS = wallN.clone();
        wallS.position.z = spec.maxZ - 0.1;
        const wallW = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, spanD), railMat);
        wallW.position.set(spec.minX + 0.1, spec.floorY + 1.15, (spec.minZ + spec.maxZ) * 0.5);
        this.compoundsGroup.add(wallN, wallS, wallW);
      }

      const wallMat = new THREE.MeshStandardMaterial({
        color: APPLE2_PALETTE.blue,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.38,
        roughness: 0.35,
      });
      const wallTrimMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const fenceMat = new THREE.MeshStandardMaterial({
        color: APPLE2_PALETTE.orange,
        emissive: 0xff6a00,
        emissiveIntensity: 0.95,
      });
      const gateMat = new THREE.MeshStandardMaterial({
        color: APPLE2_PALETTE.purple,
        emissive: 0xff44fd,
        emissiveIntensity: 0.72,
      });
      const rechargeMat = new THREE.MeshStandardMaterial({
        color: APPLE2_PALETTE.green,
        emissive: 0x14f53c,
        emissiveIntensity: 0.85,
      });

      const roomToWorld = (gx: number, gy: number) => ({
        wx: cx + (gx - (ROOM_W - 1) * 0.5) * tileW,
        wz: cz + (gy - (ROOM_H - 1) * 0.5) * tileD,
      });

      // Official 1984 Room Sign Placard mounted along the North Rim
      if (room && typeof document !== 'undefined') {
        const signCanvas = document.createElement('canvas');
        signCanvas.width = 512;
        signCanvas.height = 96;
        const sctx = signCanvas.getContext('2d');
        if (sctx) {
          sctx.fillStyle = '#030712';
          sctx.fillRect(0, 0, 512, 96);
          sctx.strokeStyle = APPLE2_PALETTE.blue;
          sctx.lineWidth = 4;
          sctx.strokeRect(2, 2, 508, 92);
          sctx.fillStyle = APPLE2_PALETTE.blue;
          sctx.font = 'bold 18px monospace';
          sctx.fillText(`${payload.odysseyWorld.levelName} · ${room.name}`.slice(0, 48), 14, 26);
          sctx.fillStyle = APPLE2_PALETTE.orange;
          sctx.font = 'bold 13px monospace';
          sctx.fillText((room.warningSign || 'WALK INTO ANY ROBOT TO ENTER PCB · [R] REMOTE').slice(0, 62), 14, 52);
          sctx.fillStyle = APPLE2_PALETTE.purple;
          sctx.font = '12px monospace';
          sctx.fillText((room.subSign || `ROOM ${room.id.toUpperCase()} · [E] STEP INSIDE/EXIT ROBOT`).slice(0, 66), 14, 76);
          const signTex = new THREE.CanvasTexture(signCanvas);
          signTex.colorSpace = THREE.SRGBColorSpace;
          const signMat = new THREE.MeshBasicMaterial({ map: signTex });
          signMat.userData = { ownsTexture: true };
          const signMesh = new THREE.Mesh(new THREE.BoxGeometry(15.5, 2.2, 0.25), signMat);
          signMesh.position.set(cx, spec.floorY + 2.4, spec.minZ + 0.35);
          this.compoundsGroup.add(signMesh);
        }
      }

      // If player stepped INSIDE a robot PCB, render the full 3D Inside-Robot Breadboard & Pins!
      if (payload.odysseyWorld.viewScope === 'inside_robot' && payload.odysseyWorld.insideRobotId) {
        const bot = payload.odysseyWorld.robots[payload.odysseyWorld.insideRobotId];
        if (bot) {
          const frameMat = new THREE.MeshStandardMaterial({ color: 0x14cfff, emissive: 0x0ea5e9, emissiveIntensity: 0.45 });
          const rimN = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.75, 0.55), frameMat);
          rimN.position.set(cx, spec.floorY + 0.45, cz - 7.4);
          const rimS = rimN.clone();
          rimS.position.z = cz + 7.4;
          const rimW = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.75, 14.8), frameMat);
          rimW.position.set(cx - 8.1, spec.floorY + 0.45, cz);
          const rimE = rimW.clone();
          rimE.position.x = cx + 8.1;
          this.compoundsGroup.add(rimN, rimS, rimW, rimE);

          // Carrying Bag Pad + Thruster Master Switch
          const bagPad = new THREE.Mesh(
            new THREE.BoxGeometry(2.6, 0.22, 2.4),
            new THREE.MeshStandardMaterial({
              color: bot.carryingBagItemIds.length > 0 ? 0xff44fd : 0x1e293b,
              emissive: bot.carryingBagItemIds.length > 0 ? 0xff44fd : 0x000000,
              emissiveIntensity: 0.7,
            })
          );
          bagPad.position.set(cx, spec.floorY + 0.18, cz);
          const thrSwitch = new THREE.Mesh(
            new THREE.BoxGeometry(2.2, 0.5, 1.1),
            new THREE.MeshStandardMaterial({
              color: bot.thrusterSwitchClosed ? 0xff6a00 : 0xffffff,
              emissive: bot.thrusterSwitchClosed ? 0xff6a00 : 0x334155,
              emissiveIntensity: 0.8,
            })
          );
          thrSwitch.position.set(cx, spec.floorY + 0.35, cz + 5.2);
          this.compoundsGroup.add(bagPad, thrSwitch);

          // Logic Gates & Custom DIP ICs mounted inside robot PCB
          for (const gate of bot.gates) {
            const gx = cx + (gate.x / 320 - 0.5) * 14.2;
            const gz = cz + (gate.y / 192 - 0.5) * 12.6;
            const chipColor = gate.outQ ? 0xff6a00 : 0x14f53c;
            const icBody = new THREE.Mesh(
              new THREE.BoxGeometry(1.15, 0.5, 0.85),
              new THREE.MeshStandardMaterial({
                color: chipColor,
                emissive: chipColor,
                emissiveIntensity: gate.outQ ? 0.9 : 0.35,
              })
            );
            icBody.position.set(gx, spec.floorY + 0.38, gz);
            this.compoundsGroup.add(icBody);
          }

          // Active PCB Signal Wires
          for (const wire of bot.wires.slice(0, 28)) {
            const wx = cx - 4.2 + ((wire.id.length * 0.9) % 8.4);
            const wz = cz - 3.6 + ((wire.from.length * 0.6) % 7.2);
            const trace = new THREE.Mesh(
              new THREE.BoxGeometry(1.05, 0.12, 0.24),
              new THREE.MeshBasicMaterial({ color: wire.active ? 0xff6a00 : 0x14f53c })
            );
            trace.position.set(wx, spec.floorY + 0.16, wz);
            this.compoundsGroup.add(trace);
          }

          // Player Technician Cursor inside PCB
          const pcbCur = new THREE.Mesh(
            new THREE.BoxGeometry(0.65, 0.95, 0.65),
            new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true })
          );
          pcbCur.position.set(
            cx + (payload.odysseyWorld.player.x / ROOM_W - 0.5) * 14.2,
            spec.floorY + 0.62,
            cz + (payload.odysseyWorld.player.y / ROOM_H - 0.5) * 12.6
          );
          this.compoundsGroup.add(pcbCur);
        }
      } else if (room) {
        const wallGeo = new THREE.BoxGeometry(tileW * 1.0, 1.25, tileD * 1.0);
        const trimGeo = new THREE.BoxGeometry(tileW * 1.0, 0.08, tileD * 1.0);
        for (let gy = 0; gy < room.height; gy++) {
          for (let gx = 0; gx < room.width; gx++) {
            const tile = room.tiles[gy * room.width + gx];
            if (!tile || tile === 'floor') continue;
            const { wx, wz } = roomToWorld(gx, gy);
            if (tile === 'wall') {
              const wMesh = new THREE.Mesh(wallGeo, wallMat);
              wMesh.position.set(wx, spec.floorY + 0.66, wz);
              const trim = new THREE.Mesh(trimGeo, wallTrimMat);
              trim.position.set(0, 0.63, 0);
              wMesh.add(trim);
              this.compoundsGroup.add(wMesh);
            } else if (tile === 'electric_fence') {
              const fMesh = new THREE.Mesh(new THREE.BoxGeometry(tileW * 0.85, 0.95, tileD * 0.85), fenceMat);
              fMesh.position.set(wx, spec.floorY + 0.52, wz);
              this.compoundsGroup.add(fMesh);
            } else if (tile === 'locked_gate') {
              const gMesh = new THREE.Mesh(wallGeo, gateMat);
              gMesh.position.set(wx, spec.floorY + 0.62, wz);
              this.compoundsGroup.add(gMesh);
            } else if (
              tile === 'recharge_pad' ||
              tile === 'crystal_recharger' ||
              tile === 'transporter' ||
              tile === 'exit_portal' ||
              tile === 'sewer_grate' ||
              tile === 'redstone_bridge' ||
              tile === 'pressure_pad' ||
              tile === 'elevator'
            ) {
              const pMat =
                tile === 'redstone_bridge'
                  ? new THREE.MeshStandardMaterial({
                      color: payload.odysseyWorld.redstoneOutputBit ? 0xef4444 : 0x7f1d1d,
                      emissive: payload.odysseyWorld.redstoneOutputBit ? 0xef4444 : 0x000000,
                      emissiveIntensity: 0.9,
                    })
                  : tile === 'sewer_grate'
                    ? new THREE.MeshStandardMaterial({
                        color: 0x64748b,
                        metalness: 0.75,
                        roughness: 0.35,
                      })
                    : tile === 'crystal_recharger' || tile === 'elevator'
                      ? new THREE.MeshStandardMaterial({
                          color: 0x14cfff,
                          emissive: 0x14cfff,
                          emissiveIntensity: 0.95,
                        })
                      : tile === 'pressure_pad'
                        ? new THREE.MeshStandardMaterial({
                            color: 0xff6a00,
                            emissive: 0x14f53c,
                            emissiveIntensity: 0.65,
                          })
                        : tile === 'transporter'
                          ? new THREE.MeshStandardMaterial({
                              color: 0xff44fd,
                              emissive: 0xff44fd,
                              emissiveIntensity: 1.05,
                            })
                          : rechargeMat;
              const pMesh = new THREE.Mesh(
                new THREE.BoxGeometry(tileW * 0.92, tile === 'pressure_pad' ? 0.2 : 0.14, tileD * 0.92),
                pMat
              );
              pMesh.position.set(wx, spec.floorY + 0.12, wz);
              this.compoundsGroup.add(pMesh);
            } else if (tile === 'chip_burner' || tile === 'security_monitor' || tile === 'vending_machine' || tile === 'compactor') {
              const unitGrp = new THREE.Group();
              unitGrp.position.set(wx, spec.floorY + 0.45, wz);
              const baseColor =
                tile === 'chip_burner'
                  ? 0xff6a00
                  : tile === 'security_monitor'
                    ? 0x14cfff
                    : tile === 'vending_machine'
                      ? 0xff44fd
                      : 0xeab308;
              const cabinet = new THREE.Mesh(
                new THREE.BoxGeometry(tileW * 0.84, tile === 'vending_machine' ? 1.15 : 0.72, tileD * 0.84),
                new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.4, roughness: 0.4 })
              );
              const screen = new THREE.Mesh(
                new THREE.BoxGeometry(tileW * 0.62, 0.22, tileD * 0.62),
                new THREE.MeshStandardMaterial({ color: baseColor, emissive: baseColor, emissiveIntensity: 0.85 })
              );
              screen.position.y = tile === 'vending_machine' ? 0.48 : 0.38;
              unitGrp.add(cabinet, screen);
              this.compoundsGroup.add(unitGrp);
            } else if (tile === 'force_field') {
              const ffMat = new THREE.MeshStandardMaterial({
                color: 0xff44fd,
                emissive: 0x14cfff,
                emissiveIntensity: 0.9,
                transparent: true,
                opacity: 0.52,
              });
              const ffMesh = new THREE.Mesh(new THREE.BoxGeometry(tileW * 0.9, 1.05, tileD * 0.22), ffMat);
              ffMesh.position.set(wx, spec.floorY + 0.56, wz);
              this.compoundsGroup.add(ffMesh);
            } else if (tile === 'disk_o_tek') {
              const disc = new THREE.Mesh(
                new THREE.CylinderGeometry(tileW * 0.46, tileW * 0.46, 0.16, 16),
                new THREE.MeshStandardMaterial({ color: 0xff44fd, emissive: 0x14f53c, emissiveIntensity: 0.55 })
              );
              disc.position.set(wx, spec.floorY + 0.12, wz);
              disc.rotation.y = (payload.odysseyWorld.tick * 0.45) % (Math.PI * 2);
              this.compoundsGroup.add(disc);
            } else if (tile === 'mine_hidden') {
              const nearScan = (['scanner', 'sparky', 'checkers'] as RobotId[]).some(
                (rid) =>
                  payload.odysseyWorld.robots[rid].roomId === room.id &&
                  Math.hypot(payload.odysseyWorld.robots[rid].x - gx, payload.odysseyWorld.robots[rid].y - gy) <= 2.3
              );
              if (nearScan) {
                const mineRing = new THREE.Mesh(
                  new THREE.TorusGeometry(tileW * 0.34, 0.04, 6, 12),
                  new THREE.MeshBasicMaterial({ color: 0xff6a00 })
                );
                mineRing.rotation.x = Math.PI / 2;
                mineRing.position.set(wx, spec.floorY + 0.12, wz);
                this.compoundsGroup.add(mineRing);
              }
            }
          }
        }
      }

      // Items inside active room (only in room scope)
      if (payload.odysseyWorld.viewScope !== 'inside_robot') for (const item of payload.odysseyWorld.items) {
        if (item.roomId !== payload.odysseyWorld.activeRoomId || item.pickedBy) continue;
        const { wx, wz } = roomToWorld(item.x, item.y);
        const isDeadCrystal = item.kind === 'crystal' && item.charged === false;
        const mat = new THREE.MeshStandardMaterial({
          color: isDeadCrystal ? '#e2e8f0' : item.colorHex,
          emissive: isDeadCrystal ? '#94a3b8' : item.colorHex,
          emissiveIntensity: isDeadCrystal ? 0.25 : 0.85,
        });
        if (item.kind === 'keycard') {
          const keyGrp = new THREE.Group();
          keyGrp.position.set(wx, spec.floorY + 0.62, wz);
          const bow = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.06, 6, 12), mat);
          bow.position.x = -0.18;
          const blade = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 0.08), mat);
          blade.position.x = 0.1;
          keyGrp.add(bow, blade);
          this.compoundsGroup.add(keyGrp);
        } else if (item.kind === 'black_crystal') {
          const blackMat = new THREE.MeshStandardMaterial({
            color: 0x050508,
            emissive: 0x09131c,
            emissiveIntensity: 0.25,
            roughness: 0.3,
            metalness: 0.5,
          });
          const blackMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), blackMat);
          blackMesh.position.set(wx, spec.floorY + 0.62, wz);
          this.compoundsGroup.add(blackMesh);
        } else if (item.kind === 'sensor_token') {
          const tok = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.16, 6), mat);
          tok.position.set(wx, spec.floorY + 0.45, wz);
          this.compoundsGroup.add(tok);
        } else if (item.kind === 'magnet') {
          const magGrp = new THREE.Group();
          magGrp.position.set(wx, spec.floorY + 0.62, wz);
          const arc = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.08, 6, 12, Math.PI), mat);
          const tipL = new THREE.Mesh(
            new THREE.BoxGeometry(0.12, 0.2, 0.12),
            new THREE.MeshStandardMaterial({ color: 0xff6a00, emissive: 0xff6a00, emissiveIntensity: 0.85 })
          );
          tipL.position.set(-0.24, -0.1, 0);
          const tipR = tipL.clone();
          tipR.position.x = 0.24;
          magGrp.add(arc, tipL, tipR);
          this.compoundsGroup.add(magGrp);
        } else if (item.kind === 'triangle') {
          const tri = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.56, 3), mat);
          tri.position.set(wx, spec.floorY + 0.55, wz);
          this.compoundsGroup.add(tri);
        } else if (isDeadCrystal) {
          const blob = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), mat);
          blob.scale.set(1.15, 0.65, 1.15);
          blob.position.set(wx, spec.floorY + 0.42, wz);
          this.compoundsGroup.add(blob);
        } else {
          const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), mat);
          mesh.position.set(wx, spec.floorY + 0.65, wz);
          this.compoundsGroup.add(mesh);
        }
      }

      // Sentries, Police Bots, Ampire Bots, Dalek Doll & Creepy Crawlies inside active room
      for (const sentry of payload.odysseyWorld.sentries) {
        if (sentry.roomId !== payload.odysseyWorld.activeRoomId) continue;
        const { wx, wz } = roomToWorld(sentry.x, sentry.y);
        if (sentry.role === 'police_bot') {
          const copGrp = new THREE.Group();
          copGrp.position.set(wx, spec.floorY + 0.45, wz);
          const hull = new THREE.Mesh(
            new THREE.BoxGeometry(0.74, 0.56, 0.74),
            new THREE.MeshStandardMaterial({ color: 0x1e40af, emissive: 0x1d4ed8, emissiveIntensity: 0.55 })
          );
          const beacon = new THREE.Mesh(
            new THREE.CylinderGeometry(0.16, 0.18, 0.22, 8),
            new THREE.MeshStandardMaterial({
              color: payload.odysseyWorld.tick % 2 === 0 ? 0xff44fd : 0xff6a00,
              emissive: payload.odysseyWorld.tick % 2 === 0 ? 0xff44fd : 0xff6a00,
              emissiveIntensity: 1.2,
            })
          );
          beacon.position.y = 0.42;
          copGrp.add(hull, beacon);
          this.compoundsGroup.add(copGrp);
        } else if (sentry.role === 'ampire_bot') {
          const foiled = Boolean(sentry.disabled || (sentry.foiledTicks ?? 0) > 0);
          const ampGrp = new THREE.Group();
          ampGrp.position.set(wx, spec.floorY + 0.58, wz);
          const ampMat = new THREE.MeshStandardMaterial({
            color: foiled ? 0x14cfff : 0xff6a00,
            emissive: foiled ? 0x14cfff : 0xff2a00,
            emissiveIntensity: foiled ? 0.4 : 1.05,
          });
          const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), ampMat);
          const wingGeo = new THREE.BoxGeometry(0.34, 0.08, 0.22);
          const wingL = new THREE.Mesh(wingGeo, ampMat);
          wingL.position.set(-0.32, 0.08, 0);
          wingL.rotation.z = foiled ? 0 : 0.35;
          const wingR = new THREE.Mesh(wingGeo, ampMat);
          wingR.position.set(0.32, 0.08, 0);
          wingR.rotation.z = foiled ? 0 : -0.35;
          ampGrp.add(body, wingL, wingR);
          this.compoundsGroup.add(ampGrp);
        } else if (sentry.role === 'dalek_doll') {
          const dalGrp = new THREE.Group();
          dalGrp.position.set(wx, spec.floorY + 0.46, wz);
          const skirt = new THREE.Mesh(
            new THREE.CylinderGeometry(0.22, 0.34, 0.56, 8),
            new THREE.MeshStandardMaterial({ color: 0xff44fd, emissive: 0x7e22ce, emissiveIntensity: 0.65 })
          );
          const dome = new THREE.Mesh(
            new THREE.SphereGeometry(0.2, 8, 6),
            new THREE.MeshStandardMaterial({ color: 0x14cfff, emissive: 0x14cfff, emissiveIntensity: 0.75 })
          );
          dome.position.y = 0.34;
          dalGrp.add(skirt, dome);
          this.compoundsGroup.add(dalGrp);
        } else if (sentry.role === 'creepy_crawly') {
          const crGrp = new THREE.Group();
          crGrp.position.set(wx, spec.floorY + 0.28, wz);
          const critter = new THREE.Mesh(
            new THREE.BoxGeometry(0.28, 0.24, 0.28),
            new THREE.MeshStandardMaterial({ color: sentry.colorHex, emissive: sentry.colorHex, emissiveIntensity: 0.65 })
          );
          const flag = new THREE.Mesh(
            new THREE.BoxGeometry(0.16, 0.14, 0.04),
            new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.45 })
          );
          flag.position.set(0.06, 0.22, 0);
          crGrp.add(critter, flag);
          this.compoundsGroup.add(crGrp);
        } else {
          const sMesh = new THREE.Mesh(
            new THREE.SphereGeometry(0.42, 12, 10),
            new THREE.MeshStandardMaterial({
              color: APPLE2_PALETTE.purple,
              emissive: 0xff44fd,
              emissiveIntensity: 0.85,
            })
          );
          sMesh.position.set(wx, spec.floorY + 0.62, wz);
          this.compoundsGroup.add(sMesh);
        }
      }

      // 3 Iconic Autonomous Robots (Scanner, Sparky, Checkers)
      const botIds: RobotId[] = ['scanner', 'sparky', 'checkers'];
      botIds.forEach((rid, idx) => {
        const bot = payload.odysseyWorld.robots[rid];
        if (!bot || bot.carriedByRobotId !== null || payload.odysseyWorld.player.holdingRobotId === rid) return;
        const inActive = bot.roomId === payload.odysseyWorld.activeRoomId;
        const pos = inActive
          ? roomToWorld(bot.x, bot.y)
          : { wx: cx - 7.5 + idx * 2.2, wz: cz + 7.8 };
        const botGroup = new THREE.Group();
        botGroup.position.set(pos.wx, spec.floorY + 0.12, pos.wz);

        const bodyMat = new THREE.MeshStandardMaterial({
          color: bot.colorHex,
          emissive: bot.colorHex,
          emissiveIntensity: inActive ? 0.42 : 0.16,
          roughness: 0.35,
          metalness: 0.25,
        });
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.78, 12), bodyMat);
        body.position.y = 0.42;
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), bodyMat);
        dome.position.y = 0.8;
        const visor = new THREE.Mesh(
          new THREE.BoxGeometry(0.54, 0.14, 0.22),
          new THREE.MeshBasicMaterial({ color: 0x000000 })
        );
        visor.position.set(0, 0.62, 0.38);
        const antenna = new THREE.Mesh(
          new THREE.CylinderGeometry(0.03, 0.03, 0.38, 6),
          wallTrimMat
        );
        antenna.position.set(0, 1.34, 0);
        const txSparkle = bot.pins.antennaTx && payload.odysseyWorld.remoteAntennaOn;
        const txBulb = new THREE.Mesh(
          new THREE.SphereGeometry(txSparkle ? 0.13 : 0.09, 8, 8),
          new THREE.MeshStandardMaterial({
            color: txSparkle ? 0xff6a00 : payload.odysseyWorld.remoteAntennaOn ? 0xff44fd : 0xffffff,
            emissive: txSparkle ? 0xff6a00 : payload.odysseyWorld.remoteAntennaOn ? 0xff44fd : 0x38bdf8,
            emissiveIntensity: txSparkle ? 1.8 : 0.55,
          })
        );
        txBulb.position.set(0, 1.56, 0);
        botGroup.add(body, dome, visor, antenna, txBulb);

        // Grabber Claw arm + held item orb on front-left of robot body
        const clawMat = new THREE.MeshBasicMaterial({ color: bot.pins.grab ? 0xff6a00 : 0xffffff });
        const clawArm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.1), clawMat);
        clawArm.position.set(-0.52, 0.36, 0.26);
        botGroup.add(clawArm);
        if (bot.heldItemId) {
          const heldOrb = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.18, 0),
            new THREE.MeshBasicMaterial({ color: 0x14f53c })
          );
          heldOrb.position.set(-0.68, 0.36, 0.3);
          botGroup.add(heldOrb);
        }

        // Scanner's rotating Magenta Scanning Dot
        if (rid === 'scanner') {
          const ang = payload.odysseyWorld.tick * 0.55;
          const scanDot = new THREE.Mesh(
            new THREE.SphereGeometry(0.11, 8, 8),
            new THREE.MeshStandardMaterial({
              color: 0xff44fd,
              emissive: 0xff44fd,
              emissiveIntensity: 1.4,
            })
          );
          scanDot.position.set(Math.cos(ang) * 0.34, 1.08, Math.sin(ang) * 0.34);
          botGroup.add(scanDot);
        }

        // Thruster Switch indicator beacon (Orange = Closed/Enabled, White = Open/Disabled)
        const swLed = new THREE.Mesh(
          new THREE.BoxGeometry(0.16, 0.12, 0.16),
          new THREE.MeshBasicMaterial({ color: bot.thrusterSwitchClosed ? 0xff6a00 : 0xffffff })
        );
        swLed.position.set(0.32, 0.92, -0.2);
        botGroup.add(swLed);

        // Directional orange thruster flames
        const flameMat = new THREE.MeshBasicMaterial({ color: 0xff6a00 });
        if (bot.pins.thrustN) {
          const f = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 6), flameMat);
          f.rotation.x = Math.PI / 2;
          f.position.set(0, 0.35, 0.65);
          botGroup.add(f);
        }
        if (bot.pins.thrustS) {
          const f = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 6), flameMat);
          f.rotation.x = -Math.PI / 2;
          f.position.set(0, 0.35, -0.65);
          botGroup.add(f);
        }
        if (bot.pins.thrustW) {
          const f = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 6), flameMat);
          f.rotation.z = -Math.PI / 2;
          f.position.set(0.65, 0.35, 0);
          botGroup.add(f);
        }
        if (bot.pins.thrustE) {
          const f = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 6), flameMat);
          f.rotation.z = Math.PI / 2;
          f.position.set(-0.65, 0.35, 0);
          botGroup.add(f);
        }

        if (payload.odysseyWorld.selectedRobotId === rid) {
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(0.56, 0.68, 20),
            new THREE.MeshBasicMaterial({ color: 0x14f53c, side: THREE.DoubleSide })
          );
          ring.rotation.x = -Math.PI / 2;
          ring.position.y = 0.04;
          botGroup.add(ring);
        }

        const hit = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.5, 1.05), this.hitBoxMat);
        hit.position.y = 0.75;
        hit.userData = { odysseyRobotId: rid, compoundLabel: `Odyssey Bot: ${bot.name}` };
        botGroup.add(hit);
        this.compoundTargets.push(hit);
        this.compoundsGroup.add(botGroup);
      });

      // 4th Robot IRIS in Skyway Level 5 (composite chassis + dome + status beacon)
      if (payload.odysseyWorld.skywayIris && payload.odysseyWorld.skywayIris.roomId === payload.odysseyWorld.activeRoomId) {
        const iris = payload.odysseyWorld.skywayIris;
        const pos = roomToWorld(iris.x, iris.y);
        const irisGroup = new THREE.Group();
        irisGroup.position.set(pos.wx, spec.floorY + 0.12, pos.wz);
        const irisMat = new THREE.MeshStandardMaterial({
          color: iris.awakened ? 0x14cfff : 0x475569,
          emissive: iris.awakened ? 0x14f53c : 0x0f172a,
          emissiveIntensity: iris.awakened ? 0.55 : 0.15,
        });
        const irisBody = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.78, 12), irisMat);
        irisBody.position.y = 0.42;
        const irisDome = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), irisMat);
        irisDome.position.y = 0.8;
        const irisVisor = new THREE.Mesh(
          new THREE.BoxGeometry(0.54, 0.14, 0.22),
          new THREE.MeshBasicMaterial({ color: iris.awakened ? 0x14f53c : 0x1e293b })
        );
        irisVisor.position.set(0, 0.62, 0.38);
        irisGroup.add(irisBody, irisDome, irisVisor);
        this.compoundsGroup.add(irisGroup);
      }

      // Player cursor marker inside active room (Purple ring when Remote Antenna [R] is ON)
      if (payload.odysseyWorld.player.roomId === payload.odysseyWorld.activeRoomId) {
        const { wx, wz } = roomToWorld(payload.odysseyWorld.player.x, payload.odysseyWorld.player.y);
        const cursorColor =
          payload.odysseyWorld.cursorTool === 'solder'
            ? 0xff6a00
            : payload.odysseyWorld.cursorTool === 'toolkit'
              ? 0x1cb2ff
              : 0xffffff;
        const cursor = new THREE.Mesh(
          new THREE.BoxGeometry(0.45, 0.72, 0.45),
          new THREE.MeshBasicMaterial({ color: cursorColor, wireframe: true })
        );
        cursor.position.set(wx, spec.floorY + 0.48, wz);
        this.compoundsGroup.add(cursor);

        if (payload.odysseyWorld.remoteAntennaOn) {
          const halo = new THREE.Mesh(
            new THREE.RingGeometry(0.38, 0.48, 16),
            new THREE.MeshBasicMaterial({ color: 0xff44fd, side: THREE.DoubleSide })
          );
          halo.rotation.x = -Math.PI / 2;
          halo.position.set(wx, spec.floorY + 0.18, wz);
          this.compoundsGroup.add(halo);
        }
      }

      // Alice in Wonderland Extension 3D Props inside Robot Odyssey compound
      this.aliceSizeScale =
        payload.odysseyWorld.aliceSize === 'small'
          ? 0.45
          : payload.odysseyWorld.aliceSize === 'large'
            ? 1.65
            : 1.0;
      if (payload.odysseyWorld.aliceMode) {
        const drinkPos = roomToWorld(4, 3);
        const flask = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.3, 0.72, 10),
          new THREE.MeshStandardMaterial({ color: 0x14cfff, emissive: 0x0ea5e9, emissiveIntensity: 0.9 })
        );
        flask.position.set(drinkPos.wx, spec.floorY + 0.46, drinkPos.wz);
        flask.userData = { underworldAction: 'drink_me', compoundLabel: 'Alice Flask: DRINK ME (Shrink)' };
        this.compoundsGroup.add(flask);
        this.compoundTargets.push(flask);

        const eatPos = roomToWorld(15, 3);
        const cake = new THREE.Mesh(
          new THREE.BoxGeometry(0.62, 0.44, 0.62),
          new THREE.MeshStandardMaterial({ color: 0xff6a00, emissive: 0xf97316, emissiveIntensity: 0.85 })
        );
        cake.position.set(eatPos.wx, spec.floorY + 0.34, eatPos.wz);
        cake.userData = { underworldAction: 'eat_me', compoundLabel: 'Alice Cake: EAT ME (Grow Giant)' };
        this.compoundsGroup.add(cake);
        this.compoundTargets.push(cake);

        const archPos = roomToWorld(10, 1);
        const queenArch = new THREE.Mesh(
          new THREE.TorusGeometry(0.85, 0.12, 8, 16, Math.PI),
          new THREE.MeshStandardMaterial({ color: 0xff44fd, emissive: 0xa855f7, emissiveIntensity: 0.75 })
        );
        queenArch.position.set(archPos.wx, spec.floorY + 0.72, archPos.wz);
        this.compoundsGroup.add(queenArch);
      }
    }

    // ------------------------------------------------------------------
    // 3. EAST DISTRICT: ROBLOX OBBY ISLE (origin 43, 1, 2, scale 0.45)
    // ------------------------------------------------------------------
    {
      const spec = UNIFIED_COMPOUNDS.roblox_island;
      const scale = 0.45;
      const studsBase = this.getRobloxStudsTexture();

      // Molded classic Roblox stud baseplate beneath island
      const baseStuds = studsBase.clone();
      baseStuds.repeat.set(16, 18);
      baseStuds.needsUpdate = true;
      const islandMat = new THREE.MeshStandardMaterial({ map: baseStuds, color: 0x4b974b, roughness: 0.48 });
      islandMat.userData = { ownsTexture: true };
      const islandPad = new THREE.Mesh(
        new THREE.BoxGeometry(25, 0.25, 27),
        islandMat
      );
      islandPad.position.set(spec.originX, spec.originY - 0.1, spec.originZ);
      islandPad.receiveShadow = true;
      this.compoundsGroup.add(islandPad);

      for (const part of payload.robloxPlace.parts) {
        const px = spec.originX + part.position[0] * scale;
        const py = spec.originY + (part.position[1] + 0.5) * scale;
        const pz = spec.originZ + part.position[2] * scale;
        const sx = Math.max(0.22, part.size[0] * scale);
        const sy = Math.max(0.18, part.size[1] * scale);
        const sz = Math.max(0.22, part.size[2] * scale);
        const opacity = Math.max(0.08, 1 - part.transparency);
        const isTransparent = part.transparency > 0.05;

        let mat: THREE.Material | THREE.Material[];
        if (part.material === 'ForceField') {
          mat = new THREE.MeshStandardMaterial({
            color: part.colorHex,
            emissive: part.colorHex,
            emissiveIntensity: 0.85,
            transparent: true,
            opacity: Math.max(0.2, Math.min(0.55, opacity)),
            wireframe: true,
          });
        } else if (part.material === 'Glass') {
          mat = new THREE.MeshStandardMaterial({
            color: part.colorHex,
            transparent: true,
            opacity: Math.min(0.68, Math.max(0.14, opacity)),
            roughness: 0.08,
            metalness: 0.16,
          });
        } else if (part.material === 'Ice') {
          mat = new THREE.MeshStandardMaterial({
            color: part.colorHex,
            transparent: true,
            opacity: Math.min(0.86, Math.max(0.22, opacity)),
            roughness: 0.1,
            metalness: 0.12,
          });
        } else if (part.material === 'Neon') {
          mat = new THREE.MeshStandardMaterial({
            color: part.colorHex,
            emissive: part.colorHex,
            emissiveIntensity: 1.15,
            roughness: 0.15,
            transparent: isTransparent,
            opacity,
          });
        } else if (
          part.material === 'Metal' ||
          part.material === 'DiamondPlate' ||
          part.material === 'CorrodedMetal' ||
          part.material === 'Foil'
        ) {
          const roughnessByMetal: Record<string, number> = {
            Foil: 0.16,
            Metal: 0.24,
            DiamondPlate: 0.36,
            CorrodedMetal: 0.68,
          };
          const metalnessByMetal: Record<string, number> = {
            Foil: 0.92,
            Metal: 0.82,
            DiamondPlate: 0.78,
            CorrodedMetal: 0.56,
          };
          mat = new THREE.MeshStandardMaterial({
            color: part.colorHex,
            roughness: roughnessByMetal[part.material] ?? 0.28,
            metalness: metalnessByMetal[part.material] ?? 0.8,
            transparent: isTransparent,
            opacity,
          });
        } else if (part.material === 'SmoothPlastic') {
          mat = new THREE.MeshStandardMaterial({
            color: part.colorHex,
            roughness: 0.18,
            metalness: 0.05,
            transparent: isTransparent,
            opacity,
          });
        } else {
          const roughnessMap: Record<string, number> = {
            Plastic: 0.36,
            Wood: 0.66,
            Slate: 0.76,
            Concrete: 0.72,
            Grass: 0.84,
            Brick: 0.78,
            Sand: 0.9,
            Fabric: 0.94,
          };
          const rough = roughnessMap[part.material] ?? 0.44;
          const useStuds =
            (part.topSurface === 'Studs' || part.material === 'Plastic') &&
            part.shape === 'Block' &&
            part.className !== 'TrussPart';
          if (useStuds) {
            const partTex = studsBase.clone();
            partTex.repeat.set(Math.max(1, Math.round(sx * 1.4)), Math.max(1, Math.round(sz * 1.4)));
            partTex.needsUpdate = true;
            const topMat = new THREE.MeshStandardMaterial({
              map: partTex,
              color: part.colorHex,
              roughness: rough,
              metalness: 0.04,
              transparent: isTransparent,
              opacity,
            });
            topMat.userData = { ownsTexture: true };
            const sideMat = new THREE.MeshStandardMaterial({
              color: part.colorHex,
              roughness: Math.max(0.28, rough - 0.06),
              metalness: 0.04,
              transparent: isTransparent,
              opacity,
            });
            mat = [sideMat, sideMat, topMat, sideMat, sideMat, sideMat];
          } else {
            mat = new THREE.MeshStandardMaterial({
              color: part.colorHex,
              roughness: rough,
              metalness: 0.03,
              transparent: isTransparent,
              opacity,
            });
          }
        }

        const partUserData = {
          robloxPartId: part.id,
          compoundLabel: `Roblox ${part.name} [${part.material}]`,
        };

        let partObj: THREE.Object3D;
        if (part.shape === 'Truss' || part.className === 'TrussPart') {
          const trussGroup = new THREE.Group();
          const baseMat = Array.isArray(mat) ? mat[0] : mat;
          const postThick = Math.max(0.08, Math.min(sx, sz) * 0.18);
          const halfX = Math.max(0.12, sx * 0.5 - postThick * 0.5);
          const halfZ = Math.max(0.12, sz * 0.5 - postThick * 0.5);
          for (const [cx, cz] of [
            [-halfX, -halfZ],
            [halfX, -halfZ],
            [-halfX, halfZ],
            [halfX, halfZ],
          ]) {
            const post = new THREE.Mesh(new THREE.BoxGeometry(postThick, sy, postThick), baseMat);
            post.position.set(cx, 0, cz);
            post.castShadow = !this.isSoftwareGl;
            post.receiveShadow = true;
            post.userData = partUserData;
            trussGroup.add(post);
            this.compoundTargets.push(post);
          }
          const rungs = Math.max(3, Math.round(sy * 2.2));
          for (let r = 0; r < rungs; r++) {
            const ry = -sy * 0.44 + (r / Math.max(1, rungs - 1)) * (sy * 0.88);
            const barX = new THREE.Mesh(new THREE.BoxGeometry(sx * 0.92, postThick * 0.68, postThick * 0.68), baseMat);
            barX.position.set(0, ry, r % 2 === 0 ? halfZ : -halfZ);
            barX.userData = partUserData;
            trussGroup.add(barX);
            const barZ = new THREE.Mesh(new THREE.BoxGeometry(postThick * 0.68, postThick * 0.68, sz * 0.92), baseMat);
            barZ.position.set(r % 2 === 0 ? halfX : -halfX, ry, 0);
            barZ.userData = partUserData;
            trussGroup.add(barZ);
          }
          trussGroup.position.set(px, py, pz);
          trussGroup.rotation.set(
            (part.rotationDeg[0] * Math.PI) / 180,
            (part.rotationDeg[1] * Math.PI) / 180,
            (part.rotationDeg[2] * Math.PI) / 180
          );
          trussGroup.userData = partUserData;
          this.compoundsGroup.add(trussGroup);
          partObj = trussGroup;
        } else {
          let geo: THREE.BufferGeometry;
          if (part.shape === 'Ball') {
            geo = new THREE.SphereGeometry(Math.min(sx, sy, sz) * 0.5, 16, 12);
          } else if (part.shape === 'Cylinder') {
            geo = new THREE.CylinderGeometry(Math.min(sx, sz) * 0.5, Math.min(sx, sz) * 0.5, sy, 14);
          } else {
            geo = new THREE.BoxGeometry(sx, sy, sz);
          }
          const mesh = new THREE.Mesh(geo, mat);
          mesh.position.set(px, py, pz);
          mesh.rotation.set(
            (part.rotationDeg[0] * Math.PI) / 180,
            (part.rotationDeg[1] * Math.PI) / 180,
            (part.rotationDeg[2] * Math.PI) / 180
          );
          mesh.castShadow = !this.isSoftwareGl;
          mesh.receiveShadow = true;
          mesh.userData = partUserData;
          this.compoundsGroup.add(mesh);
          this.compoundTargets.push(mesh);
          partObj = mesh;
        }

        if (part.hasClickDetector) {
          const orb = new THREE.Mesh(
            new THREE.SphereGeometry(0.18, 10, 10),
            new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.9 })
          );
          orb.position.set(px, py + sy * 0.5 + 0.34, pz);
          orb.userData = partUserData;
          this.compoundsGroup.add(orb);
          this.compoundTargets.push(orb);
        }

        if (payload.robloxPlace.selectedPartId === part.id) {
          const sel = new THREE.LineSegments(
            new THREE.EdgesGeometry(new THREE.BoxGeometry(sx + 0.08, sy + 0.08, sz + 0.08)),
            new THREE.LineBasicMaterial({ color: 0x38bdf8 })
          );
          sel.position.copy(partObj.position);
          sel.rotation.copy(partObj.rotation);
          this.compoundsGroup.add(sel);
        }
      }

      // Articulated R6/R15 Roblox Humanoid Character + Active StarterPack Tool
      {
        const ch = payload.robloxPlace.character;
        const charGroup = new THREE.Group();
        charGroup.position.set(
          spec.originX + ch.position[0] * scale,
          spec.originY + ch.position[1] * scale,
          spec.originZ + ch.position[2] * scale
        );
        charGroup.rotation.y = ch.yaw;

        const yellowMat = new THREE.MeshStandardMaterial({ color: 0xf5cd30, roughness: 0.35 });
        const blueTorso = new THREE.MeshStandardMaterial({ color: 0x0d69ac, roughness: 0.4 });
        const greenLegs = new THREE.MeshStandardMaterial({ color: 0x4b974b, roughness: 0.45 });
        const jointMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });

        const legSwing = Math.sin(ch.walkingPhase) * 0.35;
        const isR15 = ch.rigType === 'R15';
        const legL = new THREE.Mesh(new THREE.BoxGeometry(isR15 ? 0.2 : 0.22, 0.46, isR15 ? 0.2 : 0.22), greenLegs);
        legL.position.set(-0.12, 0.23, 0);
        legL.rotation.x = legSwing;
        const legR = new THREE.Mesh(new THREE.BoxGeometry(isR15 ? 0.2 : 0.22, 0.46, isR15 ? 0.2 : 0.22), greenLegs);
        legR.position.set(0.12, 0.23, 0);
        legR.rotation.x = -legSwing;
        const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.24), blueTorso);
        torso.position.set(0, 0.69, 0);
        if (isR15) {
          const waist = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.07, 0.25), jointMat);
          waist.position.set(0, -0.08, 0);
          torso.add(waist);
        }
        const armL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.44, 0.2), yellowMat);
        armL.position.set(-0.34, 0.69, 0);
        armL.rotation.x = -legSwing;
        const armR = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.44, 0.2), yellowMat);
        armR.position.set(0.34, 0.69, 0);
        const swingBoost = ch.toolSwingTicks > 0 ? -0.95 : 0;
        armR.rotation.x = legSwing + swingBoost;

        // Equipped StarterPack Tool held in right hand
        const activeTool = payload.robloxPlace.starterPack[ch.activeToolIdx] ?? 'LinkedSword';
        const toolGroup = new THREE.Group();
        toolGroup.position.set(0, -0.2, 0.14);
        if (activeTool === 'LinkedSword') {
          const blade = new THREE.Mesh(
            new THREE.BoxGeometry(0.06, 0.08, 0.62),
            new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.18 })
          );
          blade.position.z = 0.34;
          const hilt = new THREE.Mesh(
            new THREE.BoxGeometry(0.2, 0.06, 0.06),
            new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4 })
          );
          hilt.position.z = 0.04;
          toolGroup.add(blade, hilt);
        } else if (activeTool === 'Slingshot') {
          const fork = new THREE.Mesh(
            new THREE.BoxGeometry(0.18, 0.2, 0.1),
            new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 })
          );
          const band = new THREE.Mesh(
            new THREE.BoxGeometry(0.2, 0.04, 0.04),
            new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xeab308, emissiveIntensity: 0.4 })
          );
          band.position.y = 0.08;
          toolGroup.add(fork, band);
        } else if (activeTool === 'Trowel') {
          const scoop = new THREE.Mesh(
            new THREE.BoxGeometry(0.18, 0.04, 0.28),
            new THREE.MeshStandardMaterial({ color: 0xea580c, metalness: 0.55, roughness: 0.35 })
          );
          scoop.position.z = 0.18;
          toolGroup.add(scoop);
        } else if (activeTool === 'RocketLauncher') {
          const tube = new THREE.Mesh(
            new THREE.CylinderGeometry(0.08, 0.08, 0.68, 10),
            new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.5, roughness: 0.35 })
          );
          tube.rotation.x = Math.PI / 2;
          tube.position.set(0, 0.1, 0.24);
          toolGroup.add(tube);
        } else {
          // BTools
          const wand = new THREE.Mesh(
            new THREE.BoxGeometry(0.12, 0.12, 0.32),
            new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.7 })
          );
          wand.position.z = 0.18;
          toolGroup.add(wand);
        }
        armR.add(toolGroup);

        const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), yellowMat);
        head.position.set(0, 1.08, 0);
        // Classic Roblox face eyes
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
        const eL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.02), eyeMat);
        eL.position.set(-0.07, 0.03, 0.165);
        const eR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.02), eyeMat);
        eR.position.set(0.07, 0.03, 0.165);
        head.add(eL, eR);
        charGroup.add(legL, legR, torso, armL, armR, head);

        if (ch.forceFieldTicks > 0) {
          const ff = new THREE.Mesh(
            new THREE.SphereGeometry(0.85, 14, 12),
            new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.45 })
          );
          ff.position.y = 0.65;
          charGroup.add(ff);
        }
        this.compoundsGroup.add(charGroup);
      }

      // Recent Luau explosions
      for (const exp of payload.robloxPlace.recentExplosions) {
        if (payload.robloxPlace.tick - exp.tick > 18) continue;
        const blast = new THREE.Mesh(
          new THREE.SphereGeometry(Math.min(2.4, exp.radius * scale * 0.55), 14, 10),
          new THREE.MeshStandardMaterial({
            color: 0xff6a00,
            emissive: 0xfacc15,
            emissiveIntensity: 1.4,
            transparent: true,
            opacity: 0.65,
          })
        );
        blast.position.set(spec.originX + exp.x * scale, spec.originY + exp.y * scale + 0.5, spec.originZ + exp.z * scale);
        this.compoundsGroup.add(blast);
      }
    }

    // ------------------------------------------------------------------
    // 4. SW DISTRICT: WORCESTER EXASCALE & AQUACULTURE (origin -16, 1, 29)
    // ------------------------------------------------------------------
    {
      const spec = UNIFIED_COMPOUNDS.worcester_campus;
      const scale = 0.68;

      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(31, 0.22, 29),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72, metalness: 0.2 })
      );
      pad.position.set(spec.originX, spec.originY - 0.08, spec.originZ);
      pad.receiveShadow = true;
      this.compoundsGroup.add(pad);

      for (const s of payload.worcesterSim.structures) {
        const px = spec.originX + s.x * scale;
        const py = spec.originY + s.y * scale;
        const pz = spec.originZ + s.z * scale;
        const sx = Math.max(0.28, s.sx * scale);
        const sy = Math.max(0.22, s.sy * scale);
        const sz = Math.max(0.28, s.sz * scale);

        const isCylinder =
          s.role === 'reactor_core' ||
          s.role === 'quantum_cryostat' ||
          s.role === 'flywheel' ||
          s.role === 'water_condenser';
        const geo = isCylinder
          ? new THREE.CylinderGeometry(Math.min(sx, sz) * 0.5, Math.min(sx, sz) * 0.5, sy, 16)
          : new THREE.BoxGeometry(sx, sy, sz);
        const mat = new THREE.MeshStandardMaterial({
          color: s.colorHex,
          emissive: s.emissive ? s.colorHex : 0x000000,
          emissiveIntensity: s.emissive ? 0.65 : 0,
          transparent: Boolean(s.translucent),
          opacity: s.translucent ? 0.45 : 1,
          roughness: s.role === 'quantum_cryostat' ? 0.18 : 0.48,
          metalness: s.role === 'quantum_cryostat' || s.role === 'flywheel' ? 0.78 : 0.22,
        });
        const m = new THREE.Mesh(geo, mat);
        m.position.set(px, py, pz);
        m.castShadow = !s.translucent && !this.isSoftwareGl;
        m.receiveShadow = true;
        this.compoundsGroup.add(m);
      }

      // Swimming salmon, spinning flywheel rotors & inspection drones
      for (const mob of payload.worcesterSim.mobiles) {
        const mx = spec.originX + mob.x * scale;
        const my = spec.originY + mob.y * scale;
        const mz = spec.originZ + mob.z * scale;
        let mesh: THREE.Mesh;
        if (mob.kind === 'salmon') {
          mesh = new THREE.Mesh(
            new THREE.BoxGeometry(0.45, 0.16, 0.18),
            new THREE.MeshStandardMaterial({ color: mob.colorHex, roughness: 0.35 })
          );
          mesh.rotation.y = mob.yaw;
        } else if (mob.kind === 'flywheel_rotor') {
          mesh = new THREE.Mesh(
            new THREE.CylinderGeometry(0.7, 0.7, 0.25, 16),
            new THREE.MeshStandardMaterial({ color: mob.colorHex, metalness: 0.85, roughness: 0.2 })
          );
          mesh.rotation.y = mob.phase;
        } else {
          mesh = new THREE.Mesh(
            new THREE.CylinderGeometry(0.32, 0.35, 0.48, 10),
            new THREE.MeshStandardMaterial({ color: mob.colorHex, emissive: mob.colorHex, emissiveIntensity: 0.45 })
          );
        }
        mesh.position.set(mx, my, mz);
        this.compoundsGroup.add(mesh);
      }

      // Clickable SCADA Pedestal Consoles
      for (const ctrl of payload.worcesterSim.interactables) {
        const cx = spec.originX + ctrl.x * scale;
        const cy = spec.originY + Math.max(0.55, ctrl.y * scale);
        const cz = spec.originZ + ctrl.z * scale;
        const pedestal = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 0.95, 0.55),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.4 })
        );
        pedestal.position.set(cx, cy, cz);
        const beacon = new THREE.Mesh(
          new THREE.BoxGeometry(0.38, 0.24, 0.38),
          new THREE.MeshStandardMaterial({
            color: ctrl.active ? 0x22c55e : 0xf59e0b,
            emissive: ctrl.active ? 0x22c55e : 0xd97706,
            emissiveIntensity: 0.95,
          })
        );
        beacon.position.set(0, 0.58, 0);
        pedestal.add(beacon);
        const hit = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.35, 0.95), this.hitBoxMat);
        hit.userData = {
          worcesterInteractableId: ctrl.id,
          compoundLabel: `${ctrl.label} [${ctrl.active ? 'ACTIVE' : 'STANDBY'}]`,
        };
        pedestal.add(hit);
        this.compoundTargets.push(hit);
        this.compoundsGroup.add(pedestal);
      }
    }

    // ------------------------------------------------------------------
    // 5. SE DISTRICT: TRI-REALM HYBRID ARENA (origin 19, 1, 31)
    // ------------------------------------------------------------------
    {
      const spec = UNIFIED_COMPOUNDS.tri_realm_arena;
      const scale = 0.78;
      const hg = payload.hybridGame;

      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(25, 0.22, 25),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 })
      );
      floor.position.set(spec.originX, spec.originY - 0.08, spec.originZ);
      floor.receiveShadow = true;
      this.compoundsGroup.add(floor);

      // 4 Copper perimeter towers
      const towerMat = this.texBank.getCubeMaterials('copper_block');
      const corners = [
        [-11.5, -11.5],
        [11.5, -11.5],
        [-11.5, 11.5],
        [11.5, 11.5],
      ];
      for (const [ox, oz] of corners) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 3.2, 1.5), towerMat);
        pillar.position.set(spec.originX + ox, spec.floorY + 1.6, spec.originZ + oz);
        this.compoundsGroup.add(pillar);
      }

      // Dispenser Turrets + targeting beams
      for (const t of hg.turrets) {
        const tx = spec.originX + t.x * scale;
        const tz = spec.originZ + t.z * scale;
        const turret = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 1.15, 0.95),
          this.texBank.getCubeMaterials('dispenser')
        );
        turret.position.set(tx, spec.floorY + 0.58, tz);
        this.compoundsGroup.add(turret);

        if (t.lastTargetX !== undefined && t.lastTargetZ !== undefined) {
          const lx = spec.originX + t.lastTargetX * scale;
          const lz = spec.originZ + t.lastTargetZ * scale;
          const beamGeo = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(tx, spec.floorY + 0.95, tz),
            new THREE.Vector3(lx, spec.floorY + 0.75, lz),
          ]);
          const beam = new THREE.Line(beamGeo, new THREE.LineBasicMaterial({ color: 0xef4444 }));
          this.compoundsGroup.add(beam);
        }
      }

      // Arena Pickups
      for (const pk of hg.pickups) {
        if (pk.collected) continue;
        const pm = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.32, 0),
          new THREE.MeshStandardMaterial({ color: pk.colorHex, emissive: pk.colorHex, emissiveIntensity: 0.85 })
        );
        pm.position.set(spec.originX + pk.x * scale, spec.floorY + 0.55, spec.originZ + pk.z * scale);
        this.compoundsGroup.add(pm);
      }

      // Arena Enemies & Bosses (distinct biological female/male articulated rigs + 3D speech bubbles!)
      for (const en of hg.enemies) {
        const ex = spec.originX + en.x * scale;
        const ez = spec.originZ + en.z * scale;
        const enSex: BiologicalSex = en.biologicalSex ?? assignBiologicalSexForId(en.id);
        const isFemale = enSex === 'female';
        const enGroup = new THREE.Group();
        enGroup.position.set(ex, spec.floorY, ez);
        if (en.isBoss) enGroup.scale.setScalar(1.85);
        const emMat = new THREE.MeshStandardMaterial({
          color: en.hurtFlash > 0 ? 0xffffff : en.colorHex,
          emissive: en.hurtFlash > 0 ? 0xffffff : en.colorHex,
          emissiveIntensity: en.hurtFlash > 0 ? 1.1 : en.isBoss ? 0.65 : 0.38,
        });
        const darkTrim = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 });
        const legL = new THREE.Mesh(new THREE.BoxGeometry(isFemale ? 0.16 : 0.21, 0.42, 0.22), darkTrim);
        legL.position.set(isFemale ? -0.15 : -0.18, 0.21, 0);
        const legR = new THREE.Mesh(new THREE.BoxGeometry(isFemale ? 0.16 : 0.21, 0.42, 0.22), darkTrim);
        legR.position.set(isFemale ? 0.15 : 0.18, 0.21, 0);
        if (isFemale) {
          const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.3, 0.24, 10), emMat);
          hips.position.y = 0.5;
          const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.18, 10), darkTrim);
          waist.position.y = 0.68;
          const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.18, 0.26, 10), emMat);
          chest.position.y = 0.84;
          const bL = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 6), emMat);
          bL.position.set(-0.08, 0.86, 0.18);
          const bR = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 6), emMat);
          bR.position.set(0.08, 0.86, 0.18);
          enGroup.add(hips, waist, chest, bL, bR);
        } else {
          const torso = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.56, 0.44), emMat);
          torso.position.y = 0.68;
          const pL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 0.38), darkTrim);
          pL.position.set(-0.38, 0.86, 0);
          const pR = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 0.38), darkTrim);
          pR.position.set(0.38, 0.86, 0);
          enGroup.add(torso, pL, pR);
        }
        const head = new THREE.Mesh(
          isFemale ? new THREE.SphereGeometry(0.21, 10, 8) : new THREE.BoxGeometry(0.42, 0.36, 0.38),
          emMat
        );
        head.position.y = 1.14;
        const eyeVisor = new THREE.Mesh(
          new THREE.BoxGeometry(0.3, 0.1, 0.08),
          new THREE.MeshBasicMaterial({ color: en.allied ? 0x10b981 : en.windup > 0 ? 0xef4444 : isFemale ? 0xf472b6 : 0x38bdf8 })
        );
        eyeVisor.position.set(0, 1.15, 0.19);
        const armL = new THREE.Mesh(new THREE.BoxGeometry(isFemale ? 0.12 : 0.18, 0.42, 0.18), emMat);
        armL.position.set(isFemale ? -0.32 : -0.42, 0.64, 0.08);
        const armR = new THREE.Mesh(new THREE.BoxGeometry(isFemale ? 0.12 : 0.18, 0.42, 0.18), emMat);
        armR.position.set(isFemale ? 0.32 : 0.42, 0.64, 0.08);
        enGroup.add(legL, legR, head, eyeVisor, armL, armR);
        if (
          en.lastSpokenLine &&
          this.activeSpeakerKey3D === `actor:${en.id}` &&
          this.suppressed3DSpeakerKey !== `actor:${en.id}`
        ) {
          const b = createSpeechBubble3D(1.82, isFemale ? 0xf472b6 : 0x38bdf8);
          if (b) {
            updateSpeechBubbleVisual3D(
              b,
              `${isFemale ? '♀' : '♂'} ${en.label}`,
              en.lastSpokenLine,
              en.isBoss ? '#ef4444' : isFemale ? '#f472b6' : '#38bdf8',
              true,
              this.wonderlandAnimClock
            );
            enGroup.add(b.sprite);
          }
        }
        this.compoundsGroup.add(enGroup);

        if (en.allied) {
          const halo = new THREE.Mesh(
            new THREE.RingGeometry(0.45, 0.62, 16),
            new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide })
          );
          halo.rotation.x = -Math.PI / 2;
          halo.position.set(ex, spec.floorY + 0.06, ez);
          this.compoundsGroup.add(halo);
        }

        if (en.windup > 0) {
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(0.55, 0.72, 16),
            new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide })
          );
          ring.rotation.x = -Math.PI / 2;
          ring.position.set(ex, spec.floorY + 0.05, ez);
          this.compoundsGroup.add(ring);
        }

        if (en.isBoss && en.bossAoeX !== undefined && en.bossAoeZ !== undefined) {
          const rScaled = (en.bossAoeRadius ?? 3.8) * scale;
          const aoeRing = new THREE.Mesh(
            new THREE.RingGeometry(rScaled * 0.88, rScaled, 24),
            new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide })
          );
          aoeRing.rotation.x = -Math.PI / 2;
          aoeRing.position.set(spec.originX + en.bossAoeX * scale, spec.floorY + 0.04, spec.originZ + en.bossAoeZ * scale);
          this.compoundsGroup.add(aoeRing);
        }
      }

      // Crossbow Bolts & Impact Particles
      for (const pr of hg.projectiles) {
        const bolt = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 0.14, 0.45),
          new THREE.MeshBasicMaterial({ color: pr.colorHex })
        );
        bolt.position.set(spec.originX + pr.x * scale, spec.floorY + 0.85, spec.originZ + pr.z * scale);
        this.compoundsGroup.add(bolt);
      }
      for (const pt of hg.particles) {
        const spark = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 0.14, 0.14),
          new THREE.MeshBasicMaterial({ color: pt.colorHex })
        );
        spark.position.set(spec.originX + pt.x * scale, spec.floorY + pt.y, spec.originZ + pt.z * scale);
        this.compoundsGroup.add(spark);
      }

      // Companion Bot (articulated dome + antenna + treads) + RF Shockwave
      {
        const bx = spec.originX + hg.companionBot.x * scale;
        const bz = spec.originZ + hg.companionBot.z * scale;
        const compGroup = new THREE.Group();
        compGroup.position.set(bx, spec.floorY, bz);
        const compMat = new THREE.MeshStandardMaterial({
          color: hg.companionBot.colorHex ?? APPLE2_PALETTE.orange,
          emissive: 0xff6a00,
          emissiveIntensity: hg.companionBot.rfPulseActive ? 1.1 : 0.42,
        });
        const compHull = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.65, 10), compMat);
        compHull.position.y = 0.36;
        const compDome = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), compMat);
        compDome.position.y = 0.68;
        const compMast = new THREE.Mesh(
          new THREE.CylinderGeometry(0.03, 0.03, 0.34, 6),
          new THREE.MeshBasicMaterial({ color: 0xffffff })
        );
        compMast.position.y = 1.14;
        const compBeacon = new THREE.Mesh(
          new THREE.SphereGeometry(0.09, 8, 8),
          new THREE.MeshBasicMaterial({ color: hg.companionBot.rfPulseActive ? 0xff44fd : 0x14f53c })
        );
        compBeacon.position.y = 1.32;
        compGroup.add(compHull, compDome, compMast, compBeacon);
        this.compoundsGroup.add(compGroup);
        if (hg.companionBot.rfPulseActive) {
          const wave = new THREE.Mesh(
            new THREE.RingGeometry(1.2, 1.45, 24),
            new THREE.MeshBasicMaterial({ color: 0x14cfff, side: THREE.DoubleSide })
          );
          wave.rotation.x = -Math.PI / 2;
          wave.position.set(bx, spec.floorY + 0.08, bz);
          this.compoundsGroup.add(wave);
        }
      }

      // Arena Hero Avatar (Diamond Sword + Shield Dome)
      {
        const hx = spec.originX + hg.player.x * scale;
        const hy = spec.floorY + hg.player.y * scale;
        const hz = spec.originZ + hg.player.z * scale;
        const hero = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 1.35, 0.35),
          new THREE.MeshStandardMaterial({
            color: hg.player.hurtFlash > 0 ? 0xef4444 : hg.player.dashIFrames > 0 ? 0x38bdf8 : 0x06b6d4,
            emissive: 0x0891b2,
            emissiveIntensity: hg.player.dashIFrames > 0 ? 0.9 : 0.35,
          })
        );
        hero.position.set(hx, hy + 0.68, hz);
        hero.rotation.y = hg.player.yaw;
        const sword = new THREE.Mesh(
          new THREE.BoxGeometry(0.1, 0.85, 0.12),
          new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.55 })
        );
        sword.position.set(0.38, 0.12, -0.25);
        sword.rotation.x = -0.65;
        hero.add(sword);
        if (hg.player.shieldRaised) {
          const dome = new THREE.Mesh(
            new THREE.SphereGeometry(0.95, 12, 10),
            new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.5 })
          );
          hero.add(dome);
        }
        this.compoundsGroup.add(hero);
      }
    }

    this.rebuildDistrictGateBarriers(payload.districtGates);
    if (this.playerWorldY < -4.0) {
      this.rebuildUnderworldRoomIfNeeded(false);
    }
  }

  private rebuildDistrictGateBarriers(gates?: Record<UnifiedDistrictId, DistrictGateStatus>) {
    this.disposeTransientGroup(this.gateBarriersGroup, true);
    if (!gates) return;
    const lockedMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.85,
      transparent: true,
      opacity: 0.52,
    });
    const postMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.4 });
    const openBeaconMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x16a34a,
      emissiveIntensity: 0.75,
    });

    for (const g of Object.values(gates)) {
      if (g.districtId === 'minecraft_hub') continue;
      const sx = g.axis === 'z' ? g.gateWidth : 0.35;
      const sz = g.axis === 'x' ? g.gateWidth : 0.35;
      if (!g.unlocked) {
        const veil = new THREE.Mesh(new THREE.BoxGeometry(sx, 2.8, sz), lockedMat);
        veil.position.set(g.gateX, 2.4, g.gateZ);
        this.gateBarriersGroup.add(veil);
      }
      const off = g.gateWidth * 0.5;
      const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.1, 0.35), g.unlocked ? openBeaconMat : postMat);
      const p2 = p1.clone();
      if (g.axis === 'z') {
        p1.position.set(g.gateX - off, 2.55, g.gateZ);
        p2.position.set(g.gateX + off, 2.55, g.gateZ);
      } else {
        p1.position.set(g.gateX, 2.55, g.gateZ - off);
        p2.position.set(g.gateX, 2.55, g.gateZ + off);
      }
      this.gateBarriersGroup.add(p1, p2);
    }
  }

  private underworldWorldToRoomTile(wx: number, wz: number) {
    const rx = Math.floor((wx + 4) / 20);
    const rz = Math.floor((wz + 8) / 12);
    const tx = Math.max(0, Math.min(19, Math.floor(wx - (rx * 20 - 4))));
    const ty = Math.max(0, Math.min(11, Math.floor(wz - (rz * 12 - 8))));
    return { rx, rz, tx, ty };
  }

  private rebuildUnderworldRoomIfNeeded(force = false) {
    if (this.playerWorldY >= -0.5) return;
    const { rx, rz } = this.underworldWorldToRoomTile(this.playerWorldX, this.playerWorldZ);
    const seed = this.currentWorld?.endlessSeed ?? 1337;
    const aliceMode = Boolean(this.unifiedPayload?.odysseyWorld.aliceMode);
    const collected = this.unifiedPayload?.underworldCollectedKeys ?? [];
    const buildKey = `${rx},${rz},${seed},${aliceMode ? 1 : 0},${collected.length}`;
    if (!force && buildKey === this.underworldBuiltKey) return;
    this.underworldBuiltKey = buildKey;

    // Snapshot active speech & cooldown runtime state so room refreshes never reset live conversations
    const prevCharRuntime = new Map(this.underworldCharacterRigs.map((r) => [r.spec.id, { ...r.runtime }]));
    const prevSentryRuntime = new Map(this.underworldSentryRigs.map((s) => [s.id, { ...s.runtime }]));

    this.disposeTransientGroup(this.underworld3DGroup, true);
    this.underworldTargets = [];
    this.underworldCharacterRigs = [];
    this.underworldSentryRigs = [];

    const wkzSurfaces = this.worldStations.getWerkkzeugSurfaces();
    const wallGeo = new THREE.BoxGeometry(1.0, 2.2, 1.0);
    const floorMat = new THREE.MeshStandardMaterial({
      color: aliceMode ? 0x3b3366 : 0x243b5c,
      map: wkzSurfaces.concreteWall.map,
      normalMap: wkzSurfaces.concreteWall.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.82,
      metalness: 0.08,
    });
    const wallMat = new THREE.MeshStandardMaterial({
      color: aliceMode ? 0x9333ea : 0x2d8ec8,
      map: wkzSurfaces.stoneAshlar.map,
      normalMap: wkzSurfaces.stoneAshlar.normalMap,
      normalScale: new THREE.Vector2(1.1, 1.1),
      emissive: aliceMode ? 0x581c87 : 0x0c4a6e,
      emissiveIntensity: 0.28,
      roughness: 0.62,
      metalness: 0.14,
    });
    const archVaultMat = new THREE.MeshStandardMaterial({
      color: aliceMode ? 0x7e22ce : 0x475569,
      map: wkzSurfaces.stoneAshlar.map,
      normalMap: wkzSurfaces.stoneAshlar.normalMap,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughness: 0.78,
      metalness: 0.12,
      side: THREE.DoubleSide,
    });
    const archVaultGeo = buildCurvedStoneArchGeometry(2.4, 3.2, 3.2, Math.PI * 0.20, 0.04);
    const keyholeMat = new THREE.MeshStandardMaterial({
      color: 0xff44fd,
      emissive: 0xd946ef,
      emissiveIntensity: 0.85,
    });
    const lockMat = new THREE.MeshStandardMaterial({
      color: 0xff6a00,
      emissive: 0xf97316,
      emissiveIntensity: 0.75,
    });

    const offsets = [
      [0, 0],
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (const [ox, oz] of offsets) {
      const rrx = rx + ox;
      const rrz = rz + oz;
      const room = getEndlessUnderworldRoom(rrx, rrz, seed, collected, aliceMode);
      const baseX = rrx * 20 - 4;
      const baseZ = rrz * 12 - 8;

      const floor = new THREE.Mesh(new THREE.BoxGeometry(20, 0.16, 12), floorMat);
      floor.position.set(baseX + 10, UNDERWORLD_FLOOR_Y + 0.92, baseZ + 6);
      this.underworld3DGroup.add(floor);

      // Grounded curved procedural stone alcove arch flush on the floor
      if (rrx === 0 && rrz === 0) {
        const alcoveArch = new THREE.Mesh(archVaultGeo, archVaultMat);
        alcoveArch.position.set(baseX + 10, UNDERWORLD_FLOOR_Y + 2.6, baseZ + 1.8);
        this.underworld3DGroup.add(alcoveArch);
      }

      const roomH = room.tiles.length;
      const roomW = room.tiles[0]?.length ?? 20;
      for (let ty = 0; ty < roomH; ty++) {
        for (let tx = 0; tx < roomW; tx++) {
          const tile = room.tiles[ty]?.[tx] ?? 'floor';
          if (tile === 'floor' || tile === 'door') continue;
          const wx = baseX + tx + 0.5;
          const wz = baseZ + ty + 0.5;
          if (tile === 'wall') {
            const wMesh = new THREE.Mesh(wallGeo, wallMat);
            wMesh.position.set(wx, UNDERWORLD_FLOOR_Y + 2.1, wz);
            this.underworld3DGroup.add(wMesh);
          } else if (tile === 'fence' || tile === 'keyhole_door') {
            const m = new THREE.Mesh(wallGeo, tile === 'keyhole_door' ? keyholeMat : lockMat);
            m.position.set(wx, UNDERWORLD_FLOOR_Y + 2.1, wz);
            this.underworld3DGroup.add(m);
          } else if (tile === 'transporter') {
            const pad = new THREE.Mesh(
              new THREE.CylinderGeometry(0.46, 0.5, 0.25, 16),
              new THREE.MeshStandardMaterial({ color: 0x14cfff, emissive: 0x14cfff, emissiveIntensity: 1.2 })
            );
            pad.position.set(wx, UNDERWORLD_FLOOR_Y + 1.12, wz);
            const beam = new THREE.Mesh(
              new THREE.CylinderGeometry(0.26, 0.26, 4.2, 12, 1, true),
              new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.38, side: THREE.DoubleSide })
            );
            beam.position.set(wx, UNDERWORLD_FLOOR_Y + 3.1, wz);
            const hit = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.8, 1.1), this.hitBoxMat);
            hit.position.set(wx, UNDERWORLD_FLOOR_Y + 2.2, wz);
            hit.userData = { underworldAction: 'exit_surface', compoundLabel: 'XPORT UP -> Overworld Surface [E]' };
            this.underworld3DGroup.add(pad, beam, hit);
            this.underworldTargets.push(hit);
          } else if (tile === 'drink_me' || tile === 'eat_me') {
            const isDrink = tile === 'drink_me';
            const bottle = new THREE.Mesh(
              isDrink ? new THREE.CylinderGeometry(0.18, 0.28, 0.72, 10) : new THREE.BoxGeometry(0.56, 0.42, 0.56),
              new THREE.MeshStandardMaterial({
                color: isDrink ? 0x14cfff : 0xff6a00,
                emissive: isDrink ? 0x14cfff : 0xff6a00,
                emissiveIntensity: 0.95,
              })
            );
            bottle.position.set(wx, UNDERWORLD_FLOOR_Y + 1.5, wz);
            bottle.userData = {
              underworldAction: tile,
              compoundLabel: isDrink ? 'DRINK ME Vial (Shrink for Keyholes)' : 'EAT ME Cake (Grow Giant)',
            };
            this.underworld3DGroup.add(bottle);
            this.underworldTargets.push(bottle);
          } else if (tile === 'pad' || tile === 'crystal' || tile === 'crown_plate' || tile === 'cheshire_gate') {
            const cHex =
              tile === 'crystal' ? 0xff44fd : tile === 'crown_plate' ? 0xfacc15 : tile === 'cheshire_gate' ? 0xa855f7 : 0x14f53c;
            const relic = new THREE.Mesh(
              new THREE.OctahedronGeometry(0.36, 0),
              new THREE.MeshStandardMaterial({ color: cHex, emissive: cHex, emissiveIntensity: 0.9 })
            );
            relic.position.set(wx, UNDERWORLD_FLOOR_Y + 1.55, wz);
            this.underworld3DGroup.add(relic);
          }
        }
      }

      // Render room-specific book props & actual composite Wonderland / Looking-Glass characters
      if (aliceMode || (Math.abs(rrx) <= 1 && Math.abs(rrz) <= 1)) {
        if (ox === 0 && oz === 0) {
          const roomLamp = new THREE.PointLight(0xfef3c7, 3.2, 30, 0.85);
          roomLamp.position.set(baseX + 10, UNDERWORLD_FLOOR_Y + 5.2, baseZ + 6);
          this.underworld3DGroup.add(roomLamp);
        }
        const propsGrp = buildWonderlandRoomProps3D(rrx, rrz, baseX, UNDERWORLD_FLOOR_Y + 1.0, baseZ);
        if (propsGrp.children.length > 0) {
          this.underworld3DGroup.add(propsGrp);
        }
        const chars = getWonderlandCharactersInRoom(rrx, rrz);
        for (const spec of chars) {
          const rig = buildWonderlandCharacterRig3D(
            spec,
            baseX + spec.localPos[0],
            UNDERWORLD_FLOOR_Y + 1.0,
            baseZ + spec.localPos[1]
          );
          const savedChar = prevCharRuntime.get(spec.id);
          if (savedChar) {
            rig.runtime = savedChar;
          }
          this.underworld3DGroup.add(rig.root);
          this.underworldCharacterRigs.push(rig);
          this.underworldTargets.push(rig.hitMesh);
        }
      }

      // Spawn physical 3D Underworld Sentries inside active center room along open aisles clear of NPC talk spots
      if (ox === 0 && oz === 0) {
        const sentryDefs = [
          { tx: 10.6, tz: 8.8, dx: -1.0, dz: 0 },
          { tx: 3.4, tz: 6.2, dx: 0, dz: 1.0 },
        ];
        sentryDefs.forEach((sd, idx) => {
          const sx = baseX + sd.tx;
          const sz = baseZ + sd.tz;
          const sRig = buildUnderworldSentryRig3D(
            idx,
            sx,
            UNDERWORLD_FLOOR_Y + 1.0,
            sz,
            baseX,
            baseZ,
            sd.dx,
            sd.dz
          );
          const savedSentry = prevSentryRuntime.get(sRig.id);
          if (savedSentry) {
            sRig.runtime = savedSentry;
          }
          this.underworld3DGroup.add(sRig.root);
          this.underworldSentryRigs.push(sRig);
          this.underworldTargets.push(sRig.hitMesh);
        });
      }
    }
  }

  private updateAtmosphere(skyLight: number) {
    if (this.exportedSceneActive) return;
    const atmo = skyColorForLightLevel(skyLight);
    this.skyMat.color.set(atmo.skyHex);
    (this.scene.background as THREE.Color).set(atmo.skyHex);
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.set(atmo.fogHex);
    }
    this.sunLight.intensity = atmo.sunIntensity;
    this.hemiLight.intensity = atmo.ambientIntensity;

    const r = 64;
    this.sunMesh.position.set(
      this.playerWorldX + Math.cos(atmo.sunAngleRad) * r * 0.7,
      Math.max(8, Math.sin(atmo.sunAngleRad) * r),
      this.playerWorldZ - 34
    );
    this.sunMesh.visible = !atmo.isNight;
    this.moonMesh.position.set(
      this.playerWorldX - Math.cos(atmo.sunAngleRad) * r * 0.7,
      atmo.isNight ? 36 : -16,
      this.playerWorldZ - 34
    );
    this.moonMesh.visible = atmo.isNight;
    this.sunLight.position.copy(atmo.isNight ? this.moonMesh.position : this.sunMesh.position);
  }

  private updateHeldItemVisual(world: MinecraftWorldState) {
    const equipped = world.player.hotbar[world.player.selectedSlot] || 'wire';
    const itemMeta = MINECRAFT_PLACEABLE_ITEMS.find((i) => i.id === equipped);
    let texId = 'redstone_block';
    if (equipped === 'base_stone') texId = 'stone';
    else if (equipped === 'base_wood') texId = 'oak_planks';
    else if (equipped === 'base_glass') texId = 'glass';
    else if (equipped === 'base_dirt') texId = 'dirt';
    else if (equipped === 'base_slime') texId = 'slime';
    else if (equipped === 'base_glowstone') texId = 'glowstone';
    else if (equipped === 'base_leaves') texId = 'oak_leaves';
    else if (equipped === 'base_ice') texId = 'ice_block';
    else if (equipped === 'base_slab') texId = 'slab';
    else if (equipped === 'base_stairs') texId = 'stairs';
    else if (equipped === 'lamp') texId = 'redstone_lamp_off';
    else if (equipped === 'tnt') texId = 'tnt';
    else if (equipped === 'chest') texId = 'chest';
    else if (equipped === 'copper_block') texId = 'copper_block';
    else if (equipped === 'redstone_ore') texId = 'redstone_ore';
    else if (equipped === 'smithing_table') texId = 'smithing_table';
    else if (equipped === 'composter') texId = 'composter';
    else if (equipped === 'loom') texId = 'loom';
    else if (equipped === 'barrel') texId = 'barrel';
    else if (equipped === 'smoker') texId = 'smoker';
    else if (equipped === 'blast_furnace') texId = 'blast_furnace';
    else if (equipped === 'stonecutter') texId = 'stonecutter';
    else if (equipped === 'shulker_box') texId = 'shulker_box';
    else if (equipped === 'chiseled_bookshelf') texId = 'chiseled_bookshelf';
    else if (equipped === 'bee_nest') texId = 'bee_nest';
    else if (equipped === 'beehive') texId = 'beehive';
    else if (equipped === 'red_mushroom_block') texId = 'red_mushroom_block';
    else if (equipped === 'mushroom_pores') texId = 'mushroom_pores';
    else if (equipped === 'glow_lichen') texId = 'glow_lichen';
    else if (equipped === 'sculk_vein') texId = 'sculk_vein';
    else if (equipped === 'painting_back') texId = 'painting_back';
    else if (equipped === 'azalea_bush') texId = 'azalea_bush';
    else if (equipped === 'moss_block') texId = 'moss_block';
    else if (equipped === 'andesite') texId = 'andesite';
    else if (equipped === 'jungle_planks') texId = 'jungle_planks';
    else if (equipped === 'gold_block') texId = 'gold_block';
    else if (equipped === 'amethyst_block') texId = 'amethyst_block';
    else if (equipped === 'observer') texId = 'observer';
    else if (equipped === 'piston') texId = 'piston';
    else if (equipped === 'sticky_piston') texId = 'sticky_piston';
    else if (equipped === 'slime') texId = 'slime';
    else if (equipped === 'iron_door') texId = 'iron_door';
    else if (equipped === 'trapdoor') texId = 'trapdoor';
    else if (equipped === 'fence_gate') texId = 'fence_gate';
    else if (equipped === 'bell') texId = 'bell';
    else if (equipped === 'hopper') texId = 'hopper';
    else if (equipped === 'rail') texId = 'rail';
    else if (equipped === 'activator_rail') texId = 'activator_rail';
    else if (equipped === 'powered_rail') texId = 'powered_rail';
    else if (equipped === 'command_block') texId = 'command_block';
    else if (equipped === 'sculk_sensor') texId = 'sculk_sensor';
    else if (equipped === 'daylight_detector') texId = 'daylight_detector';
    else if (equipped === 'resin_block') texId = 'resin_block';
    else if (equipped === 'terracotta') texId = 'terracotta';
    else if (equipped === 'red_terracotta') texId = 'red_terracotta';
    else if (equipped === 'cobblestone') texId = 'cobblestone';
    else if (equipped === 'mossy_cobblestone') texId = 'mossy_cobblestone';
    else if (equipped === 'deepslate_bricks') texId = 'deepslate_bricks';
    else if (equipped === 'dark_oak_planks') texId = 'dark_oak_planks';
    else if (equipped === 'spruce_planks') texId = 'spruce_planks';
    else if (equipped === 'emerald_ore') texId = 'emerald_ore';
    else if (equipped === 'lantern') texId = 'lantern';
    else if (equipped === 'red_flowers') texId = 'red_flowers';
    else if (equipped === 'oak_log') texId = 'oak_log';
    else if (equipped === 'crafting_table') texId = 'crafting_table';
    else if (equipped === 'furnace') texId = 'furnace';
    else if (equipped === 'torch') texId = 'torch';
    else if (equipped === 'bed') texId = 'bed';
    else if (equipped === 'water') texId = 'water';
    else if (equipped === 'wheat_crop') texId = 'wheat_crop';
    else if (equipped === 'oak_sapling') texId = 'oak_sapling';
    else if (equipped === 'bookshelf') texId = 'bookshelf';
    else if (equipped === 'enchanting_table') texId = 'enchanting_table';
    else if (equipped === 'dirt') texId = 'dirt';
    else if (equipped === 'snow_block') texId = 'snow_block';
    else if (equipped === 'sand') texId = 'sand';
    else if (equipped === 'ice_block') texId = 'ice_block';
    else if (equipped === 'coal_ore') texId = 'coal_ore';
    else if (equipped === 'iron_ore') texId = 'iron_ore';
    else if (equipped === 'copper_ore') texId = 'copper_ore';
    else if (equipped === 'diamond_ore') texId = 'diamond_ore';
    else if (equipped === 'lapis_ore') texId = 'lapis_ore';
    else if (equipped === 'obsidian') texId = 'obsidian';
    else if (equipped === 'sugar_cane') texId = 'sugar_cane';
    else if (equipped === 'lectern') texId = 'lectern';
    else if (equipped === 'mob_spawner') texId = 'mob_spawner';
    else if (equipped === 'tuff_bricks') texId = 'tuff_bricks';
    else if (equipped === 'trial_vault') texId = 'trial_vault';

    if (equipped === 'wire') {
      this.fpvHeldMesh.scale.set(0.95, 0.25, 0.95);
      this.fpvHeldMesh.material = new THREE.MeshStandardMaterial({
        color: 0xdc2626,
        emissive: 0x7f1d1d,
        emissiveIntensity: 0.45,
        roughness: 0.5,
      });
    } else if (itemMeta && texId === 'redstone_block' && equipped !== 'redstone_block') {
      this.fpvHeldMesh.scale.set(0.75, 0.75, 0.75);
      this.fpvHeldMesh.material = new THREE.MeshStandardMaterial({
        color: itemMeta.color,
        roughness: 0.6,
      });
    } else {
      this.fpvHeldMesh.scale.set(1, 1, 1);
      this.fpvHeldMesh.material = this.texBank.getCubeMaterials(texId);
    }

    const hasShield = world.survival.shieldEquipped;
    const raised = hasShield && world.survival.shieldRaised;
    this.fpvShieldMesh.visible = hasShield && this.cameraMode === 'fpv';
    this.fpvShieldMesh.position.set(raised ? -0.18 : -0.34, raised ? -0.11 : -0.22, raised ? -0.34 : -0.42);
    this.fpvShieldMesh.rotation.set(raised ? 0.05 : 0.12, raised ? 0.15 : 0.36, -0.05);
    this.steveShieldMesh.visible = hasShield;
    this.steveShieldMesh.position.set(raised ? -0.06 : -0.16, -0.04, raised ? -0.26 : -0.14);
  }

  private disposeTransientGroup(group: THREE.Group, skipTextureMats = true) {
    const sharedSet = new Set<THREE.BufferGeometry>(Object.values(this.sharedGeo));
    group.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.geometry && !sharedSet.has(m.geometry)) {
        m.geometry.dispose();
      }
      if (m.material) {
        const list = Array.isArray(m.material) ? m.material : [m.material];
        for (const mat of list) {
          if (
            mat === this.hitBoxMat ||
            mat === this.strongChargeCollarMat ||
            mat === this.weakChargeCollarMat
          ) {
            continue;
          }
          if (mat.userData?.ownsTexture) {
            (mat as THREE.MeshStandardMaterial).map?.dispose();
            mat.dispose();
            continue;
          }
          if (skipTextureMats && (mat as THREE.MeshStandardMaterial).map) continue;
          mat.dispose();
        }
      }
    });
    group.clear();
  }

  private rebuildChunkVoxels(world: MinecraftWorldState) {
    this.disposeTransientGroup(this.chunkGroup, true);
    this.interactiveTargets = [];

    const cells = world.lastSimResult.cells;

    for (let r = 0; r < CHUNK_ROWS; r++) {
      for (let c = 0; c < CHUNK_COLS; c++) {
        const cell = cells[r]?.[c];
        if (!cell) continue;
        const meta = world.meta[r]?.[c];
        const { x, z } = gridCellToWorld(r, c);

        const cellGroup = new THREE.Group();
        cellGroup.position.set(x, 0, z);
        const elev = cell.elevation ?? 0;

        // 1. Structural Base Column (y in [0, 1 + elev])
        if (cell.base !== 'air') {
          const baseTex =
            cell.base === 'glass'
              ? 'glass'
              : cell.base === 'wood'
                ? 'oak_planks'
                : cell.base === 'dirt'
                  ? 'dirt'
                  : cell.base === 'slime'
                    ? 'slime'
                    : cell.base === 'glowstone'
                      ? 'glowstone'
                      : cell.base === 'leaves'
                        ? 'oak_leaves'
                        : cell.base === 'ice'
                          ? 'ice_block'
                          : cell.base === 'slab'
                            ? 'slab'
                            : cell.base === 'stairs'
                              ? 'stairs'
                              : 'stone';
          const isTranslucentBase = cell.base === 'glass' || cell.base === 'slime' || cell.base === 'ice';
          const baseOpacity =
            cell.base === 'glass' ? 0.62 : cell.base === 'ice' ? 0.8 : cell.base === 'slime' ? 0.86 : 1;
          const baseStrength =
            cell.top === 'none' ? cell.chargeStrength : cell.baseChargedStrength;
          const isStrongTopBase = baseStrength === 'strong';
          const isWeakTopBase = baseStrength === 'weak';

          for (let level = 0; level <= elev; level++) {
            const isTopBase = level === elev;
            const emHex =
              isTopBase && isStrongTopBase
                ? 0xdc2626
                : isTopBase && isWeakTopBase
                  ? 0x9a3412
                  : cell.base === 'glowstone'
                    ? 0xf59e0b
                    : 0x000000;
            const emIntensity =
              isTopBase && isStrongTopBase
                ? 0.56
                : isTopBase && isWeakTopBase
                  ? 0.28
                  : cell.base === 'glowstone'
                    ? 0.4
                    : 0;
            const baseMats = this.texBank.getCubeMaterials(baseTex, 0, {
              transparent: isTranslucentBase,
              opacity: baseOpacity,
              emissive: emHex,
              emissiveIntensity: emIntensity,
            });

            if (isTopBase && cell.base === 'slab') {
              const slabMesh = new THREE.Mesh(this.sharedGeo.baseSlab, baseMats);
              slabMesh.position.set(0, 0.25 + level, 0);
              slabMesh.castShadow = true;
              slabMesh.receiveShadow = true;
              slabMesh.userData = {
                row: r,
                col: c,
                isBaseHit: true,
                hitLevel: level,
                cell,
                meta,
              };
              cellGroup.add(slabMesh);
              this.interactiveTargets.push(slabMesh);
            } else if (isTopBase && cell.base === 'stairs') {
              const stairBottom = new THREE.Mesh(this.sharedGeo.stairLower, baseMats);
              stairBottom.position.set(0, 0.25 + level, 0);
              stairBottom.castShadow = true;
              stairBottom.receiveShadow = true;
              stairBottom.userData = {
                row: r,
                col: c,
                isBaseHit: true,
                hitLevel: level,
                cell,
                meta,
              };
              const stairStep = new THREE.Mesh(this.sharedGeo.stairUpper, baseMats);
              stairStep.position.set(0, 0.75 + level, -0.25);
              stairStep.castShadow = true;
              stairStep.receiveShadow = true;
              stairStep.userData = {
                row: r,
                col: c,
                isBaseHit: true,
                hitLevel: level,
                cell,
                meta,
              };
              cellGroup.add(stairBottom, stairStep);
              this.interactiveTargets.push(stairBottom, stairStep);
            } else {
              const baseMesh = new THREE.Mesh(this.sharedGeo.unitBox, baseMats);
              baseMesh.position.set(0, 0.5 + level, 0);
              baseMesh.castShadow = !isTranslucentBase;
              baseMesh.receiveShadow = true;
              baseMesh.userData = {
                row: r,
                col: c,
                isBaseHit: true,
                hitLevel: level,
                cell,
                meta,
              };
              cellGroup.add(baseMesh);
              this.interactiveTargets.push(baseMesh);

              if (isTopBase && (isStrongTopBase || isWeakTopBase)) {
                const collar = new THREE.Mesh(
                  this.sharedGeo.chargeCollar,
                  isStrongTopBase ? this.strongChargeCollarMat : this.weakChargeCollarMat
                );
                collar.position.set(0, 0.94 + level, 0);
                cellGroup.add(collar);
              }
            }
          }
        } else {
          // Invisible raycast floor plane at y=0.05 so empty air cells remain buildable!
          const airHit = new THREE.Mesh(this.sharedGeo.hitBox, this.hitBoxMat);
          airHit.scale.set(0.98, 0.1, 0.98);
          airHit.position.set(0, 0.05, 0);
          airHit.userData = { row: r, col: c, isBaseHit: true, hitLevel: 0, cell, meta };
          cellGroup.add(airHit);
          this.interactiveTargets.push(airHit);
        }

        // 2. Top-layer Overlay / Ore / Workstation / Redstone Component (sitting atop y = 1.0 + elev)
        const baseY = cell.base === 'air' ? 0 : 1.0 + elev;
        if (meta && meta.ore !== 'none') {
          if (meta.ore === 'lantern') {
            const lanternGroup = this.buildLanternMesh(baseY);
            cellGroup.add(lanternGroup);
            const hitMesh = new THREE.Mesh(this.sharedGeo.hitBox, this.hitBoxMat);
            hitMesh.scale.set(0.55, 0.72, 0.55);
            hitMesh.position.set(0, baseY + 0.36, 0);
            hitMesh.userData = { row: r, col: c, isBaseHit: false, cell, meta };
            cellGroup.add(hitMesh);
            this.interactiveTargets.push(hitMesh);
          } else if (meta.ore === 'red_flowers') {
            const flwGroup = this.buildFlowerClusterMesh(baseY);
            cellGroup.add(flwGroup);
            const hitMesh = new THREE.Mesh(this.sharedGeo.hitBox, this.hitBoxMat);
            hitMesh.scale.set(0.75, 0.65, 0.75);
            hitMesh.position.set(0, baseY + 0.32, 0);
            hitMesh.userData = { row: r, col: c, isBaseHit: false, cell, meta };
            cellGroup.add(hitMesh);
            this.interactiveTargets.push(hitMesh);
          } else if (meta.ore === 'torch') {
            const torchGrp = this.buildSurvivalTorchMesh(baseY);
            cellGroup.add(torchGrp);
            const hitMesh = new THREE.Mesh(this.sharedGeo.hitBox, this.hitBoxMat);
            hitMesh.scale.set(0.45, 0.7, 0.45);
            hitMesh.position.set(0, baseY + 0.35, 0);
            hitMesh.userData = { row: r, col: c, isBaseHit: false, cell, meta };
            cellGroup.add(hitMesh);
            this.interactiveTargets.push(hitMesh);
          } else if (meta.ore === 'bed') {
            const bedGrp = this.buildBedMesh(baseY);
            cellGroup.add(bedGrp);
            const hitMesh = new THREE.Mesh(this.sharedGeo.hitBox, this.hitBoxMat);
            hitMesh.scale.set(0.95, 0.56, 0.95);
            hitMesh.position.set(0, baseY + 0.28, 0);
            hitMesh.userData = { row: r, col: c, isBaseHit: false, cell, meta };
            cellGroup.add(hitMesh);
            this.interactiveTargets.push(hitMesh);
          } else if (meta.ore === 'enchanting_table') {
            const encGrp = this.buildEnchantingTableMesh(baseY);
            cellGroup.add(encGrp);
            const hitMesh = new THREE.Mesh(this.sharedGeo.hitBox, this.hitBoxMat);
            hitMesh.scale.set(0.96, 0.9, 0.96);
            hitMesh.position.set(0, baseY + 0.45, 0);
            hitMesh.userData = { row: r, col: c, isBaseHit: false, cell, meta };
            cellGroup.add(hitMesh);
            this.interactiveTargets.push(hitMesh);
          } else if (
            meta.ore === 'wheat_crop' ||
            meta.ore === 'short_grass' ||
            meta.ore === 'sweet_berries' ||
            meta.ore === 'oak_sapling'
          ) {
            const foliageGrp = this.buildSurvivalFoliageMesh(meta.ore, baseY);
            cellGroup.add(foliageGrp);
            const hitMesh = new THREE.Mesh(this.sharedGeo.hitBox, this.hitBoxMat);
            hitMesh.scale.set(0.85, 0.72, 0.85);
            hitMesh.position.set(0, baseY + 0.36, 0);
            hitMesh.userData = { row: r, col: c, isBaseHit: false, cell, meta };
            cellGroup.add(hitMesh);
            this.interactiveTargets.push(hitMesh);
          } else if (meta.ore === 'water' || meta.ore === 'ice_block') {
            const isWater = meta.ore === 'water';
            const blockMesh = new THREE.Mesh(
              this.sharedGeo.unitBox,
              this.texBank.getCubeMaterials(meta.ore, 0, {
                transparent: true,
                opacity: isWater ? 0.72 : 0.84,
              })
            );
            for (const m of blockMesh.material as THREE.Material[]) {
              m.depthWrite = false;
            }
            blockMesh.scale.set(1, isWater ? 0.84 : 1, 1);
            blockMesh.position.set(0, baseY + (isWater ? 0.42 : 0.5), 0);
            blockMesh.receiveShadow = true;
            blockMesh.userData = { row: r, col: c, isBaseHit: false, cell, meta };
            cellGroup.add(blockMesh);
            this.interactiveTargets.push(blockMesh);
          } else if (meta.ore === 'azalea_bush') {
            const bushGroup = this.buildAzaleaBushMesh(baseY);
            cellGroup.add(bushGroup);
            const hitMesh = new THREE.Mesh(this.sharedGeo.hitBox, this.hitBoxMat);
            hitMesh.scale.set(0.9, 0.85, 0.9);
            hitMesh.position.set(0, baseY + 0.42, 0);
            hitMesh.userData = { row: r, col: c, isBaseHit: false, cell, meta };
            cellGroup.add(hitMesh);
            this.interactiveTargets.push(hitMesh);
          } else if (meta.ore === 'painting_back') {
            const paintGrp = this.buildPaintingBackMesh(baseY);
            cellGroup.add(paintGrp);
            const hitMesh = new THREE.Mesh(this.sharedGeo.hitBox, this.hitBoxMat);
            hitMesh.scale.set(0.92, 0.92, 0.25);
            hitMesh.position.set(0, baseY + 0.46, 0);
            hitMesh.userData = { row: r, col: c, isBaseHit: false, cell, meta };
            cellGroup.add(hitMesh);
            this.interactiveTargets.push(hitMesh);
          } else if (meta.ore === 'sugar_cane') {
            const caneGrp = this.buildSugarCaneMesh(baseY);
            cellGroup.add(caneGrp);
            const hitMesh = new THREE.Mesh(this.sharedGeo.hitBox, this.hitBoxMat);
            hitMesh.scale.set(0.76, 0.95, 0.76);
            hitMesh.position.set(0, baseY + 0.48, 0);
            hitMesh.userData = { row: r, col: c, isBaseHit: false, cell, meta };
            cellGroup.add(hitMesh);
            this.interactiveTargets.push(hitMesh);
          } else if (meta.ore === 'lectern') {
            const lecGrp = this.buildLecternMesh(baseY);
            cellGroup.add(lecGrp);
            const hitMesh = new THREE.Mesh(this.sharedGeo.hitBox, this.hitBoxMat);
            hitMesh.scale.set(0.9, 0.96, 0.9);
            hitMesh.position.set(0, baseY + 0.48, 0);
            hitMesh.userData = { row: r, col: c, isBaseHit: false, cell, meta };
            cellGroup.add(hitMesh);
            this.interactiveTargets.push(hitMesh);
          } else if (meta.ore === 'mob_spawner') {
            const spawnerGrp = this.buildMobSpawnerMesh(baseY, Boolean(world.survival.spawnerSecured));
            cellGroup.add(spawnerGrp);
            const hitMesh = new THREE.Mesh(this.sharedGeo.hitBox, this.hitBoxMat);
            hitMesh.scale.set(0.96, 0.96, 0.96);
            hitMesh.position.set(0, baseY + 0.48, 0);
            hitMesh.userData = { row: r, col: c, isBaseHit: false, cell, meta };
            cellGroup.add(hitMesh);
            this.interactiveTargets.push(hitMesh);
          } else {
            const furnaceActive =
              meta.ore === 'furnace' &&
              (world.survival.furnace.fuelTicksLeft > 0 || world.survival.furnace.progress > 0);
            const texId =
              meta.ore === 'redstone_ore' && meta.oreGlowTicks > 0
                ? 'redstone_ore_lit'
                : meta.ore === 'deepslate_redstone_ore' && meta.oreGlowTicks > 0
                  ? 'deepslate_redstone_ore_lit'
                  : furnaceActive
                    ? 'furnace_lit'
                    : meta.ore;
            const blockMesh = new THREE.Mesh(
              this.sharedGeo.unitBox,
              this.texBank.getCubeMaterials(texId, meta.copperStage, {
                flippedCeiling: meta.flippedCeiling,
                faceOrientation: meta.faceOrientation,
                emissive: furnaceActive ? 0xf97316 : meta.oreGlowTicks > 0 ? 0xdc2626 : 0x000000,
                emissiveIntensity: furnaceActive ? 0.55 : meta.oreGlowTicks > 0 ? 0.45 : 0,
              })
            );
            blockMesh.position.set(0, baseY + 0.5, 0);
            blockMesh.castShadow = true;
            blockMesh.receiveShadow = true;
            blockMesh.userData = { row: r, col: c, isBaseHit: false, cell, meta };
            cellGroup.add(blockMesh);
            this.interactiveTargets.push(blockMesh);
          }
        } else if (cell.top !== 'none') {
          const topObj = this.buildTopComponentMesh(
            cell,
            meta,
            cells,
            r,
            c,
            Boolean(world.circuit.grid[r]?.[c]?.comparatorSubtract)
          );
          topObj.position.set(0, baseY, 0);
          cellGroup.add(topObj);

          // Consistent bounding hit-box for smooth clicking / mining / placing
          const hitHeight =
            cell.top === 'door' || cell.top === 'iron_door'
              ? 1.9
              : cell.top === 'wire' ||
                  cell.top === 'pressure_plate' ||
                  cell.top === 'powered_rail' ||
                  cell.top === 'rail' ||
                  cell.top === 'activator_rail' ||
                  cell.top === 'trapdoor'
                ? 0.28
                : cell.top === 'repeater' || cell.top === 'comparator' || cell.top === 'daylight_detector'
                  ? 0.35
                  : 1.0;
          const hitMesh = new THREE.Mesh(this.sharedGeo.hitBox, this.hitBoxMat);
          hitMesh.scale.set(0.96, hitHeight, 0.96);
          hitMesh.position.set(0, baseY + hitHeight / 2, 0);
          hitMesh.userData = { row: r, col: c, isBaseHit: false, cell, meta };
          cellGroup.add(hitMesh);
          this.interactiveTargets.push(hitMesh);

          // Overhead wire routed directly on top of a mechanism block (y = baseY + 1.022)
          if (cell.overheadWire && cell.top !== 'wire') {
            const ovGroup = this.buildWireMeshGroup(cell, cells, r, c);
            ovGroup.position.set(0, baseY + 1.0, 0);
            cellGroup.add(ovGroup);
          }

          // Vertical climbing wire ribbons on side faces of +1 staircase neighbors
          if (cell.top === 'wire' || cell.overheadWire) {
            const climbObj = this.buildStaircaseClimbStrips(cell, cells, r, c);
            if (climbObj) {
              climbObj.position.set(0, baseY + (cell.overheadWire && cell.top !== 'wire' ? 1.0 : 0), 0);
              cellGroup.add(climbObj);
            }
          }
        }

        // Overhanging staircase ceiling block directly 1 block above lower wire (y = baseY + 1.5)
        if (cell.ceilingBlock && cell.ceilingBlock !== 'none') {
          const ceilTex =
            cell.ceilingBlock === 'glass'
              ? 'glass'
              : cell.ceilingBlock === 'wood'
                ? 'oak_planks'
                : cell.ceilingBlock === 'slime'
                  ? 'slime'
                  : cell.ceilingBlock === 'glowstone'
                    ? 'glowstone'
                    : cell.ceilingBlock === 'slab'
                      ? 'slab'
                      : 'stone';
          const isCeilTrans = cell.ceilingBlock === 'glass' || cell.ceilingBlock === 'slime';
          const ceilMesh = new THREE.Mesh(
            cell.ceilingBlock === 'slab' ? this.sharedGeo.baseSlab : this.sharedGeo.unitBox,
            this.texBank.getCubeMaterials(ceilTex, 0, {
              transparent: isCeilTrans,
              opacity: cell.ceilingBlock === 'glass' ? 0.56 : cell.ceilingBlock === 'slime' ? 0.85 : 1,
              emissive:
                cell.ceilingBlock === 'glowstone'
                  ? 0xf59e0b
                  : cell.wireConnections?.cutDirs?.length
                    ? 0x7f1d1d
                    : 0x000000,
              emissiveIntensity:
                cell.ceilingBlock === 'glowstone'
                  ? 0.4
                  : cell.wireConnections?.cutDirs?.length
                    ? 0.25
                    : 0,
            })
          );
          ceilMesh.position.set(0, baseY + (cell.ceilingBlock === 'slab' ? 1.25 : 1.5), 0);
          ceilMesh.castShadow = !isCeilTrans;
          ceilMesh.receiveShadow = true;
          ceilMesh.userData = {
            row: r,
            col: c,
            isBaseHit: false,
            isCeilingHit: true,
            cell,
            meta,
          };
          cellGroup.add(ceilMesh);
          this.interactiveTargets.push(ceilMesh);
        }

        // Translucent Glow Lichen or Sculk Vein overlay layered onto the host block
        if (meta && meta.surfaceOverlay !== 'none') {
          const isLichen = meta.surfaceOverlay === 'glow_lichen';
          const overlayMats = this.texBank.getCubeMaterials(meta.surfaceOverlay, 0, {
            transparent: true,
            opacity: isLichen ? 0.52 : 0.62,
            depthWrite: false,
            emissive: isLichen ? 0x6ee7b7 : 0x06b6d4,
            emissiveIntensity: isLichen ? 0.35 : 0.45,
          });
          const overlayMesh = new THREE.Mesh(this.sharedGeo.unitBox, overlayMats);
          overlayMesh.scale.set(1.016, 1.016, 1.016);
          const targetY = meta.ore !== 'none' ? baseY + 0.5 : 0.5 + elev;
          overlayMesh.position.set(0, targetY, 0);
          cellGroup.add(overlayMesh);
        }

        this.chunkGroup.add(cellGroup);
      }
    }

    // 3. Architectural Building Props (stairs, eaves, ridge fences, shutters, flower boxes, glass overlays, froglight sun)
    if (world.architecturalProps && world.architecturalProps.length > 0) {
      this.renderArchitecturalProps(world.architecturalProps);
    }

    // 4. Minecart mesh on rails if active in world
    if (world.minecart) {
      const { x, z } = gridCellToWorld(world.minecart.row, world.minecart.col);
      const cart = new THREE.Mesh(
        this.sharedGeo.cartBody,
        new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.55, roughness: 0.4 })
      );
      cart.position.set(x, 1.28, z);
      cart.castShadow = true;
      this.chunkGroup.add(cart);
    }

    if (this.isContextSafe()) {
      this.updateCameraAndCharacters(0);
      this.safeRender();
    }
  }

  private buildSurvivalTorchMesh(baseY: number): THREE.Group {
    const g = new THREE.Group();
    const stick = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.56, 0.14),
      this.texBank.getCubeMaterials('oak_planks')
    );
    stick.position.set(0, baseY + 0.28, 0);
    const flame = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.18, 0.18),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf97316,
        emissiveIntensity: 1.35,
        roughness: 0.25,
      })
    );
    flame.position.set(0, baseY + 0.62, 0);
    g.add(stick, flame);
    return g;
  }

  private buildBedMesh(baseY: number): THREE.Group {
    const g = new THREE.Group();
    const legs = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.22, 0.9),
      this.texBank.getCubeMaterials('oak_planks')
    );
    legs.position.set(0, baseY + 0.11, 0);
    const blanket = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.28, 0.62),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.85 })
    );
    blanket.position.set(0, baseY + 0.34, 0.14);
    const pillow = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.32, 0.3),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 })
    );
    pillow.position.set(0, baseY + 0.36, -0.3);
    g.add(legs, blanket, pillow);
    return g;
  }

  private buildEnchantingTableMesh(baseY: number): THREE.Group {
    const g = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(0.98, 0.68, 0.98),
      this.texBank.getCubeMaterials('enchanting_table')
    );
    base.position.set(0, baseY + 0.34, 0);
    const book = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.1, 0.28),
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.45,
        roughness: 0.5,
      })
    );
    book.position.set(0, baseY + 0.92, 0);
    book.rotation.set(0.32, 0.4, 0);
    g.add(base, book);
    return g;
  }

  private buildSurvivalFoliageMesh(kind: string, baseY: number): THREE.Group {
    const g = new THREE.Group();
    if (kind === 'oak_sapling') {
      const stem = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.42, 0.14),
        this.texBank.getCubeMaterials('oak_log')
      );
      stem.position.set(0, baseY + 0.21, 0);
      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.44, 0.56),
        this.texBank.getCubeMaterials('oak_leaves')
      );
      canopy.position.set(0, baseY + 0.56, 0);
      g.add(stem, canopy);
      return g;
    }
    if (kind === 'sweet_berries') {
      const bush = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.58, 0.76),
        this.texBank.getCubeMaterials('oak_leaves')
      );
      bush.position.set(0, baseY + 0.29, 0);
      const berryMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 });
      for (const [bx, by, bz] of [
        [0.39, 0.35, 0.15],
        [-0.39, 0.25, -0.15],
        [0.12, 0.48, 0.39],
      ]) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), berryMat);
        b.position.set(bx, baseY + by, bz);
        g.add(b);
      }
      g.add(bush);
      return g;
    }
    const isWheat = kind === 'wheat_crop';
    const stalkMat = new THREE.MeshStandardMaterial({
      color: isWheat ? 0xeab308 : 0x22c55e,
      roughness: 0.85,
    });
    for (const sx of [-0.25, 0, 0.25]) {
      for (const sz of [-0.22, 0.22]) {
        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, isWheat ? 0.62 : 0.4, 0.12),
          stalkMat
        );
        blade.position.set(sx, baseY + (isWheat ? 0.31 : 0.2), sz);
        g.add(blade);
      }
    }
    return g;
  }

  private createArticulatedMobRig(ent: WorldEntity) {
    const root = new THREE.Group();
    const bodyGroup = new THREE.Group();
    if (ent.baby) bodyGroup.scale.setScalar(0.62);
    root.add(bodyGroup);

    const bodyMats: THREE.MeshStandardMaterial[] = [];
    const mkMat = (color: number, roughness = 0.88) => {
      const m = new THREE.MeshStandardMaterial({ color, roughness });
      bodyMats.push(m);
      return m;
    };

    let headPivot: THREE.Group | undefined;
    let tailPivot: THREE.Group | undefined;
    let legFL: THREE.Group | undefined;
    let legFR: THREE.Group | undefined;
    let legBL: THREE.Group | undefined;
    let legBR: THREE.Group | undefined;
    let armL: THREE.Group | undefined;
    let armR: THREE.Group | undefined;
    let spiderLegs: THREE.Group[] | undefined;

    const addLegPivot = (
      x: number,
      hipY: number,
      z: number,
      w: number,
      h: number,
      d: number,
      mat: THREE.Material
    ) => {
      const p = new THREE.Group();
      p.position.set(x, hipY, z);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.position.set(0, -h / 2, 0);
      mesh.castShadow = !this.isSoftwareGl;
      p.add(mesh);
      bodyGroup.add(p);
      return p;
    };

    if (ent.kind === 'cow' || ent.kind === 'sheep' || ent.kind === 'pig') {
      const isCow = ent.kind === 'cow';
      const isPig = ent.kind === 'pig';
      const mainMat = mkMat(isCow ? 0x5c3a21 : isPig ? 0xf9a8d4 : 0xf8fafc, 0.92);
      const accentMat = mkMat(isCow ? 0xe2e8f0 : isPig ? 0xf472b6 : 0xd6b59c, 0.88);
      const hoofMat = mkMat(isCow ? 0x292524 : isPig ? 0xf472b6 : 0xd6b59c, 0.9);
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

      const body = new THREE.Mesh(
        new THREE.BoxGeometry(isPig ? 0.46 : 0.54, isPig ? 0.36 : 0.44, isPig ? 0.68 : 0.78),
        mainMat
      );
      body.position.set(0, 0.46, 0);
      body.castShadow = !this.isSoftwareGl;
      bodyGroup.add(body);

      if (isCow) {
        const spot = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.3), accentMat);
        spot.position.set(0, 0.52, 0.08);
        bodyGroup.add(spot);
      }

      headPivot = new THREE.Group();
      headPivot.position.set(0, 0.58, -0.38);
      const headBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.32, 0.3),
        isCow ? mainMat : accentMat
      );
      headBox.position.set(0, 0, -0.1);
      headBox.castShadow = !this.isSoftwareGl;
      headPivot.add(headBox);

      const eyeGeo = new THREE.BoxGeometry(0.06, 0.05, 0.02);
      const eL = new THREE.Mesh(eyeGeo, eyeMat);
      eL.position.set(-0.09, 0.04, -0.255);
      const eR = new THREE.Mesh(eyeGeo, eyeMat);
      eR.position.set(0.09, 0.04, -0.255);
      headPivot.add(eL, eR);

      if (isPig) {
        const snout = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.08), accentMat);
        snout.position.set(0, -0.05, -0.27);
        headPivot.add(snout);
      }
      bodyGroup.add(headPivot);

      legFL = addLegPivot(-0.16, 0.3, -0.24, 0.15, 0.3, 0.15, hoofMat);
      legFR = addLegPivot(0.16, 0.3, -0.24, 0.15, 0.3, 0.15, hoofMat);
      legBL = addLegPivot(-0.16, 0.3, 0.24, 0.15, 0.3, 0.15, hoofMat);
      legBR = addLegPivot(0.16, 0.3, 0.24, 0.15, 0.3, 0.15, hoofMat);
    } else if (ent.kind === 'rabbit') {
      const isWhiteRabbit = ent.id === 'npc_white_rabbit';
      const furMat = mkMat(isWhiteRabbit ? 0xf8fafc : 0xd6b88d, isWhiteRabbit ? 0.65 : 0.9);
      const tailMat = mkMat(0xf8fafc, 0.9);
      const eyeMat = new THREE.MeshBasicMaterial({ color: isWhiteRabbit ? 0xdc2626 : 0x991b1b });

      const body = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.38), furMat);
      body.position.set(0, 0.18, 0);
      body.castShadow = !this.isSoftwareGl;
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), tailMat);
      tail.position.set(0, 0.18, 0.22);
      bodyGroup.add(body, tail);

      if (isWhiteRabbit) {
        const waistcoat = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.21, 0.25), mkMat(0xdc2626, 0.42));
        waistcoat.position.set(0, 0.2, -0.04);
        const collar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.22), mkMat(0xffffff, 0.5));
        collar.position.set(0, 0.29, -0.09);
        const watchMat = new THREE.MeshStandardMaterial({
          color: 0xfbbf24,
          emissive: 0xd97706,
          emissiveIntensity: 0.4,
          roughness: 0.25,
          metalness: 0.75,
        });
        const pocketWatch = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.035, 12), watchMat);
        pocketWatch.rotation.x = Math.PI / 2;
        pocketWatch.position.set(0.11, 0.19, -0.18);
        bodyGroup.add(waistcoat, collar, pocketWatch);
      }

      headPivot = new THREE.Group();
      headPivot.position.set(0, 0.28, -0.18);
      const headBox = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.22), furMat);
      const earL = new THREE.Mesh(new THREE.BoxGeometry(0.06, isWhiteRabbit ? 0.28 : 0.22, 0.05), furMat);
      earL.position.set(-0.06, isWhiteRabbit ? 0.21 : 0.18, 0.02);
      const earR = new THREE.Mesh(new THREE.BoxGeometry(0.06, isWhiteRabbit ? 0.28 : 0.22, 0.05), furMat);
      earR.position.set(0.06, isWhiteRabbit ? 0.21 : 0.18, 0.02);
      const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.02), eyeMat);
      eyeL.position.set(-0.06, 0.02, -0.115);
      const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.02), eyeMat);
      eyeR.position.set(0.06, 0.02, -0.115);
      headPivot.add(headBox, earL, earR, eyeL, eyeR);
      if (isWhiteRabbit) {
        const innerEarMat = mkMat(0xf472b6, 0.65);
        const inL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.2, 0.02), innerEarMat);
        inL.position.set(-0.06, 0.21, -0.005);
        const inR = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.2, 0.02), innerEarMat);
        inR.position.set(0.06, 0.21, -0.005);
        headPivot.add(inL, inR);
        bodyGroup.scale.setScalar(1.38);
      }
      bodyGroup.add(headPivot);

      legBL = addLegPivot(-0.1, 0.12, 0.1, 0.09, 0.12, 0.16, furMat);
      legBR = addLegPivot(0.1, 0.12, 0.1, 0.09, 0.12, 0.16, furMat);
      legFL = addLegPivot(-0.09, 0.12, -0.12, 0.07, 0.12, 0.08, furMat);
      legFR = addLegPivot(0.09, 0.12, -0.12, 0.07, 0.12, 0.08, furMat);
    } else if (ent.kind === 'fish') {
      const fishMat = mkMat(0x60a5fa, 0.4);
      const finMat = mkMat(0xbfdbfe, 0.45);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.42), fishMat);
      body.position.set(0, 0.24, 0);
      const dorsal = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.1, 0.2), finMat);
      dorsal.position.set(0, 0.37, 0.02);
      bodyGroup.add(body, dorsal);

      tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.24, 0.21);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.16), finMat);
      tail.position.set(0, 0, 0.08);
      tailPivot.add(tail);
      bodyGroup.add(tailPivot);
    } else if (ent.kind === 'spider') {
      const shellMat = mkMat(0x27272a, 0.82);
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      const abd = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.34, 0.56), shellMat);
      abd.position.set(0, 0.3, 0.24);
      abd.castShadow = !this.isSoftwareGl;
      bodyGroup.add(abd);

      headPivot = new THREE.Group();
      headPivot.position.set(0, 0.28, -0.16);
      const headBox = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.28, 0.34), shellMat);
      const eL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.02), eyeMat);
      eL.position.set(-0.1, 0.03, -0.175);
      const eR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.02), eyeMat);
      eR.position.set(0.1, 0.03, -0.175);
      headPivot.add(headBox, eL, eR);
      bodyGroup.add(headPivot);

      spiderLegs = [];
      for (const side of [-1, 1]) {
        for (const zOff of [-0.12, 0.08, 0.28]) {
          const lp = new THREE.Group();
          lp.position.set(side * 0.22, 0.26, zOff);
          const legMesh = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.07, 0.07), shellMat);
          legMesh.position.set(side * 0.22, -0.06, 0);
          legMesh.rotation.z = side * -0.42;
          lp.add(legMesh);
          bodyGroup.add(lp);
          spiderLegs.push(lp);
        }
      }
    } else if (ent.kind === 'iron_golem') {
      const ironMat = mkMat(0xdbeafe, 0.65);
      const vineMat = mkMat(0x22c55e, 0.8);
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.86, 0.44), ironMat);
      torso.position.set(0, 1.15, 0);
      torso.castShadow = !this.isSoftwareGl;
      const vine = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.18, 0.46), vineMat);
      vine.position.set(0, 1.24, 0);
      bodyGroup.add(torso, vine);

      headPivot = new THREE.Group();
      headPivot.position.set(0, 1.66, -0.04);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.38), ironMat);
      head.position.set(0, 0.18, 0);
      const nose = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.08), ironMat);
      nose.position.set(0, 0.1, -0.21);
      headPivot.add(head, nose);
      bodyGroup.add(headPivot);

      armL = addLegPivot(-0.5, 1.52, 0, 0.24, 0.92, 0.24, ironMat);
      armR = addLegPivot(0.5, 1.52, 0, 0.24, 0.92, 0.24, ironMat);
      legFL = addLegPivot(-0.2, 0.72, 0, 0.28, 0.72, 0.28, ironMat);
      legFR = addLegPivot(0.2, 0.72, 0, 0.28, 0.72, 0.28, ironMat);
    } else if (ent.kind === 'wolf') {
      const furMat = mkMat(ent.tamed ? 0xe2e8f0 : 0xcbd5e1, 0.88);
      const snoutMat = mkMat(0x94a3b8, 0.86);
      const earMat = mkMat(0x64748b, 0.88);
      const eyeMat = new THREE.MeshBasicMaterial({ color: ent.tamed ? 0x0f172a : 0x1e293b });

      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.56), furMat);
      torso.position.set(0, 0.42, 0.06);
      torso.castShadow = !this.isSoftwareGl;
      const mane = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.26), furMat);
      mane.position.set(0, 0.45, -0.2);
      mane.castShadow = !this.isSoftwareGl;
      bodyGroup.add(torso, mane);

      if (ent.tamed) {
        const collarMat = mkMat(0xef4444, 0.55);
        const collar = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.09, 0.14), collarMat);
        collar.position.set(0, 0.46, -0.26);
        bodyGroup.add(collar);
      }

      headPivot = new THREE.Group();
      headPivot.position.set(0, 0.5, -0.34);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.28, 0.26), furMat);
      head.position.set(0, 0, -0.08);
      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.14), snoutMat);
      snout.position.set(0, -0.05, -0.25);
      const earL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 0.06), earMat);
      earL.position.set(-0.1, 0.18, -0.04);
      const earR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 0.06), earMat);
      earR.position.set(0.1, 0.18, -0.04);
      const eL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.02), eyeMat);
      eL.position.set(-0.08, 0.03, -0.215);
      const eR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.02), eyeMat);
      eR.position.set(0.08, 0.03, -0.215);
      headPivot.add(head, snout, earL, earR, eL, eR);
      bodyGroup.add(headPivot);

      tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.46, 0.34);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.34), furMat);
      tail.position.set(0, ent.tamed ? 0.06 : -0.04, 0.15);
      tail.rotation.x = ent.tamed ? 0.35 : -0.35;
      tailPivot.add(tail);
      bodyGroup.add(tailPivot);

      legFL = addLegPivot(-0.12, 0.26, -0.2, 0.1, 0.26, 0.1, furMat);
      legFR = addLegPivot(0.12, 0.26, -0.2, 0.1, 0.26, 0.1, furMat);
      legBL = addLegPivot(-0.12, 0.26, 0.22, 0.1, 0.26, 0.1, furMat);
      legBR = addLegPivot(0.12, 0.26, 0.22, 0.1, 0.26, 0.1, furMat);
    } else if (ent.kind === 'villager') {
      const isLib = ent.profession === 'librarian';
      const robeMat = mkMat(isLib ? 0x991b1b : 0x78350f, 0.88);
      const apronMat = mkMat(isLib ? 0xf1f5f9 : 0x92400e, 0.85);
      const skinMat = mkMat(0xd6a582, 0.86);
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0x15803d });

      const robe = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.96, 0.32), robeMat);
      robe.position.set(0, 0.82, 0);
      robe.castShadow = !this.isSoftwareGl;
      const sash = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.34), apronMat);
      sash.position.set(0, 0.86, 0);
      bodyGroup.add(robe, sash);

      headPivot = new THREE.Group();
      headPivot.position.set(0, 1.32, 0);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.48, 0.4), skinMat);
      head.position.set(0, 0.24, 0);
      head.castShadow = !this.isSoftwareGl;
      const nose = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 0.12), skinMat);
      nose.position.set(0, 0.14, -0.24);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.03), mkMat(0x451a03, 0.9));
      brow.position.set(0, 0.3, -0.205);
      const eL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.02), eyeMat);
      eL.position.set(-0.09, 0.24, -0.205);
      const eR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.02), eyeMat);
      eR.position.set(0.09, 0.24, -0.205);
      headPivot.add(head, nose, brow, eL, eR);

      if (isLib) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.14, 0.44), mkMat(0xf8fafc, 0.82));
        cap.position.set(0, 0.48, 0);
        const crest = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.04), mkMat(0xdc2626, 0.6));
        crest.position.set(0, 0.48, -0.22);
        headPivot.add(cap, crest);
      }
      bodyGroup.add(headPivot);

      const foldedArms = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.2, 0.24), robeMat);
      foldedArms.position.set(0, 1.12, -0.14);
      bodyGroup.add(foldedArms);

      legFL = addLegPivot(-0.11, 0.36, 0, 0.18, 0.36, 0.18, robeMat);
      legFR = addLegPivot(0.11, 0.36, 0, 0.18, 0.36, 0.18, robeMat);
    } else {
      // zombie or skeleton
      const isSkel = ent.kind === 'skeleton';
      const limbMat = mkMat(isSkel ? 0xe2e8f0 : 0x4d7c2b, 0.85);
      const torsoMat = mkMat(isSkel ? 0xcbd5e1 : 0x0e7490, 0.86);
      const pantsMat = mkMat(isSkel ? 0x94a3b8 : 0x312e81, 0.88);
      const eyeMat = new THREE.MeshBasicMaterial({ color: isSkel ? 0x0f172a : 0x1e293b });

      const torso = new THREE.Mesh(
        new THREE.BoxGeometry(isSkel ? 0.38 : 0.46, 0.68, isSkel ? 0.2 : 0.26),
        torsoMat
      );
      torso.position.set(0, 1.04, 0);
      torso.castShadow = !this.isSoftwareGl;
      bodyGroup.add(torso);

      headPivot = new THREE.Group();
      headPivot.position.set(0, 1.4, 0);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), limbMat);
      head.position.set(0, 0.2, 0);
      head.castShadow = !this.isSoftwareGl;
      const eL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.02), eyeMat);
      eL.position.set(-0.09, 0.21, -0.215);
      const eR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.02), eyeMat);
      eR.position.set(0.09, 0.21, -0.215);
      headPivot.add(head, eL, eR);
      bodyGroup.add(headPivot);

      armL = addLegPivot(-0.32, 1.32, 0, isSkel ? 0.12 : 0.18, 0.6, isSkel ? 0.12 : 0.18, limbMat);
      armR = addLegPivot(0.32, 1.32, 0, isSkel ? 0.12 : 0.18, 0.6, isSkel ? 0.12 : 0.18, limbMat);
      if (isSkel) {
        const bow = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.12), mkMat(0x78350f, 0.85));
        bow.position.set(0, -0.52, -0.14);
        armR.add(bow);
      }
      legFL = addLegPivot(-0.13, 0.7, 0, isSkel ? 0.12 : 0.2, 0.7, isSkel ? 0.12 : 0.2, pantsMat);
      legFR = addLegPivot(0.13, 0.7, 0, isSkel ? 0.12 : 0.2, 0.7, isSkel ? 0.12 : 0.2, pantsMat);
    }

    const hitHeight =
      ent.kind === 'iron_golem'
        ? 1.95
        : ent.kind === 'villager'
          ? 1.85
          : ent.kind === 'zombie' || ent.kind === 'skeleton'
            ? 1.75
            : ent.kind === 'wolf'
              ? 0.85
              : ent.kind === 'rabbit' || ent.kind === 'fish'
                ? 0.55
                : 0.95;
    const hitMesh = new THREE.Mesh(this.sharedGeo.hitBox, this.hitBoxMat);
    hitMesh.scale.set(0.88, hitHeight, 0.88);
    hitMesh.position.set(0, hitHeight * 0.5, 0);
    hitMesh.userData = {
      row: ent.row,
      col: ent.col,
      isBaseHit: false,
      mobId: ent.id,
      entityKind: ent.kind,
    };
    root.add(hitMesh);

    // Compact diegetic HP bar (shown only while damaged)
    const hpBarBg = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.08),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide })
    );
    hpBarBg.position.set(0, hitHeight + 0.26, 0);
    hpBarBg.visible = false;
    const hpBarFill = new THREE.Mesh(
      new THREE.PlaneGeometry(0.64, 0.05),
      new THREE.MeshBasicMaterial({
        color: ent.hostile ? 0xef4444 : 0x22c55e,
        side: THREE.DoubleSide,
      })
    );
    hpBarFill.position.set(0, 0, 0.005);
    hpBarBg.add(hpBarFill);
    root.add(hpBarBg);

    // Biological sex assignment & silhouette accents for EVERY Overworld mob/enemy
    const bioSex: BiologicalSex = ent.biologicalSex ?? assignBiologicalSexForId(ent.id);
    ent.biologicalSex = bioSex;
    if (ent.kind === 'zombie' || ent.kind === 'skeleton' || ent.kind === 'villager' || ent.kind === 'iron_golem') {
      const sexTrimMat = new THREE.MeshStandardMaterial({
        color: bioSex === 'female' ? 0xf472b6 : 0x38bdf8,
        roughness: 0.45,
      });
      bodyMats.push(sexTrimMat);
      if (bioSex === 'female') {
        const bL = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), sexTrimMat);
        bL.position.set(-0.075, 0.96, 0.15);
        const bR = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), sexTrimMat);
        bR.position.set(0.075, 0.96, 0.15);
        const sash = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 6, 12), sexTrimMat);
        sash.rotation.x = Math.PI / 2;
        sash.position.set(0, 0.72, 0);
        bodyGroup.add(bL, bR, sash);
      } else {
        const pL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.24), sexTrimMat);
        pL.position.set(-0.28, 1.12, 0);
        const pR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.24), sexTrimMat);
        pR.position.set(0.28, 1.12, 0);
        bodyGroup.add(pL, pR);
      }
    }

    // EVERY Overworld mob, enemy, and NPC gets a live 3D overhead speech bubble!
    const bubbleAccent = ent.id === 'npc_white_rabbit' ? 0xc084fc : bioSex === 'female' ? 0xf472b6 : 0x38bdf8;
    const speechBubble = createSpeechBubble3D(hitHeight + 0.65, bubbleAccent);
    if (speechBubble) root.add(speechBubble.sprite);

    return {
      kind: ent.kind,
      root,
      bodyGroup,
      headPivot,
      tailPivot,
      legFL,
      legFR,
      legBL,
      legBR,
      armL,
      armR,
      spiderLegs,
      hitMesh,
      hpBarBg,
      hpBarFill,
      bodyMats,
      speechBubble,
      biologicalSex: bioSex,
    };
  }

  private syncEntitiesRigs() {
    const world = this.currentWorld;
    if (!world) return;

    const activeIds = new Set(world.survival.entities.map((e) => e.id));
    for (const [id, rig] of this.mobRigs.entries()) {
      if (!activeIds.has(id)) {
        this.entitiesGroup.remove(rig.root);
        this.mobRigs.delete(id);
      }
    }

    this.mobHitMeshes = [];
    for (const ent of world.survival.entities) {
      let rig = this.mobRigs.get(ent.id);
      if (!rig || rig.kind !== ent.kind) {
        if (rig) this.entitiesGroup.remove(rig.root);
        rig = this.createArticulatedMobRig(ent);
        this.mobRigs.set(ent.id, rig);
        this.entitiesGroup.add(rig.root);
      }
      this.mobHitMeshes.push(rig.hitMesh);
    }
  }

  private stepAndAnimateMobs(dt: number) {
    const world = this.currentWorld;
    if (!world) return;

    this.mobSpawnAccum += dt;
    if (this.mobSpawnAccum >= 0.45) {
      this.mobSpawnAccum = 0;
      ensureEndlessEntitiesInRadius(world, this.playerWorldX, this.playerWorldZ);
      this.syncEntitiesRigs();
    }

    const feedback = stepEndlessEntities(
      world,
      dt,
      this.playerWorldX,
      this.playerWorldY,
      this.playerWorldZ
    );
    if (feedback.koMobIds.length > 0) {
      this.syncEntitiesRigs();
      this.callbacks.onEndlessWorldMutated?.();
    } else if (feedback.playerDamaged || feedback.blockedByShield) {
      const now = performance.now();
      if (now - this.lastCombatNotifyMs > 180) {
        this.lastCombatNotifyMs = now;
        this.callbacks.onCombatUpdate?.(feedback);
      }
    }

    for (const ent of world.survival.entities) {
      const rig = this.mobRigs.get(ent.id);
      if (!rig) continue;

      const ex = ent.x ?? ent.col - 4.5;
      const ey = ent.y ?? 1.0;
      const ez = ent.z ?? ent.row - 2.5;
      const phase = ent.animPhase ?? 0;
      const speed = Math.hypot(ent.vx ?? 0, ent.vz ?? 0);
      const moveFactor = Math.min(1.2, speed / 2.2);

      const hopOffset =
        ent.kind === 'rabbit'
          ? speed > 0.25
            ? Math.abs(Math.sin(phase * 1.4)) * 0.26
            : ent.id === 'npc_white_rabbit'
              ? Math.abs(Math.sin(phase * 1.8)) * 0.11
              : 0
          : 0;
      const swimBob = ent.kind === 'fish' ? Math.sin(phase * 0.8) * 0.06 : 0;

      rig.root.position.set(ex, ey + hopOffset + swimBob, ez);
      rig.root.rotation.y = ent.yaw ?? 0;

      // KO sideways topple
      if (ent.aiState === 'ko') {
        const koT = Math.min(1, (ent.koTimer ?? 0) / 0.35);
        rig.bodyGroup.rotation.z = koT * Math.PI * 0.5;
      } else {
        rig.bodyGroup.rotation.z = 0;
      }

      // Articulated gait cycles
      const swing = Math.sin(phase) * 0.65 * Math.max(0.15, moveFactor);
      if (rig.legFL && rig.legFR && !rig.legBL && !rig.armL) {
        rig.legFL.rotation.x = swing;
        rig.legFR.rotation.x = -swing;
      } else if (rig.legFL && rig.legFR && rig.legBL && rig.legBR) {
        rig.legFL.rotation.x = swing;
        rig.legBR.rotation.x = swing;
        rig.legFR.rotation.x = -swing;
        rig.legBL.rotation.x = -swing;
      } else if (rig.legFL && rig.legFR) {
        rig.legFL.rotation.x = swing;
        rig.legFR.rotation.x = -swing;
      }

      // Bipeds arms: zombies/skeletons hold arms forward; windup raises arms overhead
      if (rig.armL && rig.armR) {
        if (ent.aiState === 'windup') {
          rig.armL.rotation.x = 2.05;
          rig.armR.rotation.x = 2.05;
        } else if (ent.aiState === 'attack') {
          rig.armL.rotation.x = 0.7;
          rig.armR.rotation.x = 0.7;
        } else if (ent.kind === 'zombie') {
          rig.armL.rotation.x = 1.38 + Math.sin(phase * 0.5) * 0.14;
          rig.armR.rotation.x = 1.38 - Math.sin(phase * 0.5) * 0.14;
        } else if (ent.kind === 'skeleton') {
          rig.armL.rotation.x = 1.15 - swing * 0.25;
          rig.armR.rotation.x = 1.45;
        } else {
          rig.armL.rotation.x = -swing * 0.85;
          rig.armR.rotation.x = swing * 0.85;
        }
      }

      // Spider scuttling tripod gait + rear up on windup
      if (rig.spiderLegs) {
        rig.bodyGroup.rotation.x = ent.aiState === 'windup' ? -0.35 : 0;
        for (let i = 0; i < rig.spiderLegs.length; i++) {
          const sign = i % 2 === 0 ? 1 : -1;
          rig.spiderLegs[i].rotation.y = Math.sin(phase * 1.4 + i) * 0.28 * sign * Math.max(0.2, moveFactor);
        }
      }

      // Fish tail wagging & head subtle idle look
      if (rig.tailPivot) {
        rig.tailPivot.rotation.y = Math.sin(phase * 1.8) * (0.35 + moveFactor * 0.35);
      }
      if (rig.headPivot && ent.aiState !== 'ko') {
        rig.headPivot.rotation.y = ent.aiState === 'wander' ? Math.sin(phase * 0.35) * 0.22 : 0;
        rig.headPivot.rotation.x = ent.aiState === 'windup' ? -0.18 : 0;
      }

      // Hurt red emissive flash
      const hurt = (ent.hurtTimer ?? 0) > 0 || ent.aiState === 'ko';
      for (const m of rig.bodyMats) {
        m.emissive.setHex(hurt ? 0xdc2626 : 0x000000);
        m.emissiveIntensity = hurt ? 0.65 : 0;
      }

      // Diegetic HP bar when hurt
      const showHp = ent.hp < ent.maxHp && ent.hp > 0;
      rig.hpBarBg.visible = showHp;
      if (showHp) {
        rig.hpBarBg.quaternion.copy(this.camera.quaternion);
        const ratio = Math.max(0.05, ent.hp / ent.maxHp);
        rig.hpBarFill.scale.set(ratio, 1, 1);
        rig.hpBarFill.position.x = -(1 - ratio) * 0.32;
      }

      // Live auto-updating 3D speech bubble for EVERY Overworld mob, enemy, and NPC
      if (rig.speechBubble) {
        if (ent.lastSpokenTimer && ent.lastSpokenTimer > 0) {
          ent.lastSpokenTimer = Math.max(0, ent.lastSpokenTimer - dt);
        }
        const sexGlyph = rig.biologicalSex === 'female' ? '♀' : '♂';
        if (ent.id === 'npc_white_rabbit') {
          this.activeOverworldRabbitSpeakTimer = Math.max(0, this.activeOverworldRabbitSpeakTimer - dt);
          const inOverworld = this.playerWorldY >= -0.5;
          const showRabbitBubble =
            inOverworld &&
            this.suppressed3DSpeakerKey !== 'char:white_rabbit' &&
            this.activeOverworldRabbitSpeakTimer > 0 &&
            this.activeSpeakerKey3D === 'char:white_rabbit';
          updateSpeechBubbleVisual3D(
            rig.speechBubble,
            '♂ The White Rabbit',
            this.activeSpeakerLine3D,
            '#c084fc',
            showRabbitBubble,
            this.wonderlandAnimClock,
            showRabbitBubble ? this.activeSpeakerChunkText3D || undefined : undefined,
            showRabbitBubble ? this.activeSpeakerChunkBadge3D || undefined : undefined
          );
        } else {
          const prettyName = `${sexGlyph} ${ent.kind.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}`;
          const mobSuppressed = this.suppressed3DSpeakerKey === `actor:${ent.id}`;
          const showMobBubble =
            !mobSuppressed && Boolean(ent.lastSpokenLine && (ent.lastSpokenTimer ?? 0) > 0);
          updateSpeechBubbleVisual3D(
            rig.speechBubble,
            prettyName,
            ent.lastSpokenLine ?? '',
            ent.hostile ? '#ef4444' : rig.biologicalSex === 'female' ? '#f472b6' : '#38bdf8',
            showMobBubble,
            this.wonderlandAnimClock
          );
        }
      }
    }
  }

  private buildLanternMesh(baseY: number): THREE.Group {
    const g = new THREE.Group();
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.4 });
    const glowMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.15,
      roughness: 0.3,
    });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.36), glowMat);
    body.position.set(0, baseY + 0.24, 0);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.42), ironMat);
    cap.position.set(0, baseY + 0.5, 0);
    const topRing = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.18), ironMat);
    topRing.position.set(0, baseY + 0.62, 0);
    g.add(body, cap, topRing);
    return g;
  }

  private buildFlowerClusterMesh(baseY: number): THREE.Group {
    const g = new THREE.Group();
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.85 });
    const petalMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.65 });
    const spots: [number, number, number][] = [
      [-0.22, -0.18, 0.34],
      [0.2, -0.1, 0.44],
      [-0.05, 0.22, 0.38],
    ];
    for (const [fx, fz, fh] of spots) {
      const stem = new THREE.Mesh(new THREE.BoxGeometry(0.08, fh, 0.08), stemMat);
      stem.position.set(fx, baseY + fh / 2, fz);
      const bloom = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.22), petalMat);
      bloom.position.set(fx, baseY + fh + 0.07, fz);
      g.add(stem, bloom);
    }
    return g;
  }

  private buildAzaleaBushMesh(baseY: number): THREE.Group {
    const g = new THREE.Group();
    const stem = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.34, 0.24),
      this.texBank.getCubeMaterials('oak_planks')
    );
    stem.position.set(0, baseY + 0.17, 0);
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(0.88, 0.62, 0.88),
      this.texBank.getCubeMaterials('azalea_bush')
    );
    canopy.position.set(0, baseY + 0.54, 0);
    canopy.castShadow = true;
    canopy.receiveShadow = true;
    const petalMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.6 });
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.16), petalMat);
    b1.position.set(-0.24, baseY + 0.86, 0.22);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.16), petalMat);
    b2.position.set(0.26, baseY + 0.78, -0.2);
    g.add(stem, canopy, b1, b2);
    return g;
  }

  private buildPaintingBackMesh(baseY: number): THREE.Group {
    const g = new THREE.Group();
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.88, 0.14),
      this.texBank.getCubeMaterials('painting_back')
    );
    board.position.set(0, baseY + 0.48, 0);
    board.castShadow = true;
    board.receiveShadow = true;
    g.add(board);
    return g;
  }

  private buildSugarCaneMesh(baseY: number): THREE.Group {
    const g = new THREE.Group();
    const stalkMat = this.texBank.getCubeMaterials('sugar_cane');
    const offsets: [number, number, number][] = [
      [-0.22, -0.18, 0.92],
      [0.2, -0.12, 0.82],
      [-0.08, 0.22, 0.98],
      [0.24, 0.2, 0.74],
    ];
    for (const [sx, sz, h] of offsets) {
      const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.14, h, 0.14), stalkMat);
      stalk.position.set(sx, baseY + h / 2, sz);
      stalk.castShadow = true;
      g.add(stalk);
    }
    return g;
  }

  private buildLecternMesh(baseY: number): THREE.Group {
    const g = new THREE.Group();
    const woodMats = this.texBank.getCubeMaterials('oak_planks');
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.16, 0.84), woodMats);
    foot.position.set(0, baseY + 0.08, 0);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.62, 0.44), woodMats);
    post.position.set(0, baseY + 0.46, 0);
    const desk = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 0.86), woodMats);
    desk.position.set(0, baseY + 0.82, 0);
    desk.rotation.x = 0.22;
    const book = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.08, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 })
    );
    book.position.set(0, baseY + 0.9, -0.02);
    book.rotation.x = 0.22;
    const spine = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.09, 0.44),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.6 })
    );
    spine.position.set(0, baseY + 0.9, -0.02);
    spine.rotation.x = 0.22;
    g.add(foot, post, desk, book, spine);
    return g;
  }

  private buildMobSpawnerMesh(baseY: number, secured: boolean): THREE.Group {
    const g = new THREE.Group();
    const cage = new THREE.Mesh(
      new THREE.BoxGeometry(0.96, 0.96, 0.96),
      this.texBank.getCubeMaterials('mob_spawner', 0, {
        transparent: true,
        opacity: 0.88,
        emissive: secured ? 0x0284c7 : 0xea580c,
        emissiveIntensity: secured ? 0.2 : 0.45,
      })
    );
    cage.position.set(0, baseY + 0.48, 0);
    const core = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.42, 0.42),
      new THREE.MeshStandardMaterial({
        color: secured ? 0x38bdf8 : 0xf97316,
        emissive: secured ? 0x0284c7 : 0xea580c,
        emissiveIntensity: secured ? 0.5 : 1.15,
        roughness: 0.35,
      })
    );
    core.position.set(0, baseY + 0.48, 0);
    g.add(cage, core);
    return g;
  }

  private renderArchitecturalProps(props: ArchitecturalProp[]) {
    for (const prop of props) {
      const { x, z } = gridCellToWorld(prop.row, prop.col);
      const yBase = prop.elevation;
      const g = new THREE.Group();
      g.position.set(x, yBase, z);
      if (prop.facing) {
        g.rotation.y = facingToYaw(prop.facing);
      }

      const texMats = this.texBank.getCubeMaterials(prop.blockTexId || 'oak_planks');

      switch (prop.kind) {
        case 'stair_roof': {
          const lower = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.48, 1.0), texMats);
          lower.position.set(0, 0.24, 0);
          lower.castShadow = true;
          lower.receiveShadow = true;
          const upper = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.48, 0.5), texMats);
          upper.position.set(0, 0.72, -0.25);
          upper.castShadow = true;
          g.add(lower, upper);
          break;
        }
        case 'slab_eave': {
          const slab = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.38, 1.04), texMats);
          slab.position.set(0, 0.19, 0);
          slab.castShadow = true;
          g.add(slab);
          break;
        }
        case 'ridge_fence': {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.68, 0.26), texMats);
          post.position.set(0, 0.34, 0);
          const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.14, 0.14), texMats);
          railTop.position.set(0, 0.54, 0);
          const railLow = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.14, 0.14), texMats);
          railLow.position.set(0, 0.28, 0);
          g.add(post, railTop, railLow);
          break;
        }
        case 'shutter_trapdoor': {
          const leftShutter = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.88, 0.24), texMats);
          leftShutter.position.set(-0.38, 0.44, -0.34);
          leftShutter.castShadow = true;
          const rightShutter = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.88, 0.24), texMats);
          rightShutter.position.set(0.38, 0.44, -0.34);
          rightShutter.castShadow = true;
          g.add(leftShutter, rightShutter);
          break;
        }
        case 'window_pane': {
          const frameMat = this.texBank.getCubeMaterials('dark_oak_planks');
          const sill = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 0.26), frameMat);
          sill.position.set(0, 0.08, -0.34);
          const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 0.26), frameMat);
          lintel.position.set(0, 0.86, -0.34);
          const glassMat = new THREE.MeshStandardMaterial({
            color: '#bae6fd',
            transparent: true,
            opacity: 0.56,
            roughness: 0.14,
            metalness: 0.1,
          });
          const pane = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.08), glassMat);
          pane.position.set(0, 0.47, -0.34);
          g.add(sill, lintel, pane);
          break;
        }
        case 'water_stain': {
          // Weathered dark mossy stain beneath windows to break flat walls (Rule 2)
          const mainStain = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.82, 0.16), texMats);
          mainStain.position.set(0, 0.41, -0.39);
          mainStain.receiveShadow = true;
          const drip = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.18), texMats);
          drip.position.set(0.14, 0.22, -0.38);
          g.add(mainStain, drip);
          break;
        }
        case 'chimney': {
          const stack = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.35, 0.72), texMats);
          stack.position.set(0, 0.68, 0);
          stack.castShadow = true;
          stack.receiveShadow = true;
          const cap = new THREE.Mesh(
            new THREE.BoxGeometry(0.86, 0.18, 0.86),
            this.texBank.getCubeMaterials('deepslate_bricks')
          );
          cap.position.set(0, 1.38, 0);
          const smokeMat = new THREE.MeshStandardMaterial({
            color: '#cbd5e1',
            transparent: true,
            opacity: 0.48,
            roughness: 0.95,
          });
          const puff1 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 0.36), smokeMat);
          puff1.position.set(0.05, 1.72, 0.04);
          const puff2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.28), smokeMat);
          puff2.position.set(-0.1, 2.08, -0.06);
          g.add(stack, cap, puff1, puff2);
          break;
        }
        case 'leaf_bush': {
          const bushBase = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.68, 0.88), texMats);
          bushBase.position.set(0, 0.34, 0);
          bushBase.castShadow = true;
          const bushTop = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.42, 0.6), texMats);
          bushTop.position.set(0.08, 0.78, -0.06);
          const blossomMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.65 });
          const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.16), blossomMat);
          b1.position.set(-0.26, 0.62, 0.32);
          const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.16), blossomMat);
          b2.position.set(0.24, 0.84, 0.14);
          g.add(bushBase, bushTop, b1, b2);
          break;
        }
        case 'flower_box': {
          const boxMats = this.texBank.getCubeMaterials('spruce_planks');
          const box = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.34, 0.46), boxMats);
          box.position.set(0, 0.17, -0.24);
          box.castShadow = true;
          const flw = this.buildFlowerClusterMesh(0.3);
          flw.position.set(0, 0, -0.24);
          g.add(box, flw);
          break;
        }
        case 'lantern': {
          g.add(this.buildLanternMesh(0));
          break;
        }
        case 'shelf': {
          const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.18, 0.44), texMats);
          shelf.position.set(0, 0.34, -0.26);
          shelf.castShadow = true;
          const jarMat = new THREE.MeshStandardMaterial({ color: '#c96f44', roughness: 0.65 });
          const jar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.24), jarMat);
          jar.position.set(-0.18, 0.56, -0.26);
          g.add(shelf, jar);
          break;
        }
        case 'wall_pillar': {
          const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.66, 1.0, 0.66), texMats);
          pillar.position.set(0, 0.5, 0);
          pillar.castShadow = true;
          pillar.receiveShadow = true;
          g.add(pillar);
          break;
        }
        case 'glass_overlay_pane': {
          const paneMat = new THREE.MeshStandardMaterial({
            color: prop.colorHex || '#22d3ee',
            transparent: true,
            opacity: 0.42,
            roughness: 0.12,
            metalness: 0.08,
            depthWrite: false,
          });
          const pane = new THREE.Mesh(new THREE.BoxGeometry(0.98, 1.45, 0.12), paneMat);
          pane.position.set(0, 0.72, 0);
          g.add(pane);
          break;
        }
        case 'froglight_sun': {
          const sunMat = new THREE.MeshStandardMaterial({
            color: 0xfef9c3,
            emissive: 0xfbbf24,
            emissiveIntensity: 1.05,
            roughness: 0.25,
          });
          const sunBox = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.62), sunMat);
          sunBox.position.set(0, 0.31, 0);
          g.add(sunBox);
          break;
        }
        case 'overhead_ceiling_block': {
          const ceilMats = this.texBank.getCubeMaterials(prop.blockTexId || 'smithing_table', 0, {
            faceOrientation: 'ceiling_flip',
          });
          const ceilBox = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.98, 0.98), ceilMats);
          ceilBox.position.set(0, 0.5, 0);
          ceilBox.castShadow = true;
          ceilBox.receiveShadow = true;
          g.add(ceilBox);
          break;
        }
        case 'painting_back': {
          g.add(this.buildPaintingBackMesh(0));
          break;
        }
        case 'sign_frame': {
          const signBoard = new THREE.Mesh(
            new THREE.BoxGeometry(0.92, 0.52, 0.12),
            this.texBank.getCubeMaterials('oak_planks')
          );
          signBoard.position.set(0, 0.54, 0);
          const post = new THREE.Mesh(
            new THREE.BoxGeometry(0.14, 0.4, 0.14),
            this.texBank.getCubeMaterials('oak_planks')
          );
          post.position.set(0, 0.2, 0);
          g.add(signBoard, post);
          break;
        }
        case 'azalea_bush_prop': {
          g.add(this.buildAzaleaBushMesh(0));
          break;
        }
      }

      this.chunkGroup.add(g);
    }
  }

  private buildTopComponentMesh(
    cell: SimulatedCellState,
    meta: MinecraftCellMeta | undefined,
    cells: SimulatedCellState[][],
    r: number,
    c: number,
    comparatorSubtract = false
  ): THREE.Group {
    const g = new THREE.Group();
    const wireCol =
      cell.wirePower > 0
        ? new THREE.Color().setRGB(
            0.35 + (cell.wirePower / 15) * 0.65,
            0.03 + (cell.wirePower / 15) * 0.08,
            0.03
          )
        : new THREE.Color(0x4a0a0a);

    switch (cell.top) {
      case 'wire': {
        return this.buildWireMeshGroup(cell, cells, r, c);
      }

      case 'pressure_plate': {
        const plateMat = this.texBank.getCubeMaterials('oak_planks', 0, {
          emissive: cell.active ? 0x7c2d12 : 0x000000,
          emissiveIntensity: cell.active ? 0.35 : 0,
        });
        const mesh = new THREE.Mesh(this.sharedGeo.plate, plateMat);
        mesh.position.y = cell.active ? 0.025 : 0.045;
        g.add(mesh);
        break;
      }

      case 'button': {
        const mesh = new THREE.Mesh(this.sharedGeo.button, this.texBank.getCubeMaterials('stone'));
        mesh.position.y = cell.active ? 0.035 : 0.06;
        g.add(mesh);
        break;
      }

      case 'lever': {
        const base = new THREE.Mesh(this.sharedGeo.leverBase, this.texBank.getCubeMaterials('stone'));
        base.position.y = 0.06;
        const stick = new THREE.Mesh(
          this.sharedGeo.leverStick,
          new THREE.MeshStandardMaterial({
            color: cell.active ? 0xef4444 : 0x92400e,
            emissive: cell.active ? 0x991b1b : 0x000000,
            emissiveIntensity: 0.4,
          })
        );
        stick.position.set(0, 0.24, 0);
        stick.rotation.x = cell.active ? -0.58 : 0.58;
        g.add(base, stick);
        break;
      }

      case 'redstone_torch': {
        const stick = new THREE.Mesh(
          this.sharedGeo.torchStick,
          this.texBank.getCubeMaterials('oak_planks')
        );
        stick.position.y = 0.22;
        const tip = new THREE.Mesh(
          this.sharedGeo.torchTip,
          new THREE.MeshStandardMaterial({
            color: cell.torchLit ? 0xff4545 : 0x450a0a,
            emissive: cell.torchLit ? 0xef4444 : 0x000000,
            emissiveIntensity: cell.torchLit ? 1.3 : 0,
          })
        );
        tip.position.y = 0.48;
        g.add(stick, tip);
        break;
      }

      case 'redstone_block': {
        const blk = new THREE.Mesh(
          this.sharedGeo.unitBox,
          this.texBank.getCubeMaterials('redstone_block', 0, {
            emissive: 0x991b1b,
            emissiveIntensity: 0.3,
          })
        );
        blk.position.y = 0.5;
        blk.castShadow = true;
        g.add(blk);
        break;
      }

      case 'repeater': {
        const slab = new THREE.Mesh(this.sharedGeo.slab, this.texBank.getCubeMaterials('stone'));
        slab.position.y = 0.07;
        const torchMat = new THREE.MeshStandardMaterial({
          color: cell.active ? 0xff4444 : 0x450a0a,
          emissive: cell.active ? 0xef4444 : 0x000000,
          emissiveIntensity: cell.active ? 1.1 : 0,
        });
        const t1 = new THREE.Mesh(this.sharedGeo.torchTip, torchMat);
        t1.position.set(0, 0.2, -0.26);
        const t2 = new THREE.Mesh(this.sharedGeo.torchTip, torchMat);
        t2.position.set(0, 0.2, -0.15 + (cell.repeaterDelay - 1) * 0.14);
        g.add(slab, t1, t2);
        if (meta?.repeaterLocked) {
          const lockBar = new THREE.Mesh(
            new THREE.BoxGeometry(0.84, 0.12, 0.14),
            this.texBank.getCubeMaterials('bedrock')
          );
          lockBar.position.set(0, 0.19, 0.06);
          g.add(lockBar);
        }
        if (cell.feedbackLoop) {
          const warnRing = new THREE.Mesh(
            new THREE.BoxGeometry(1.04, 0.06, 1.04),
            new THREE.MeshStandardMaterial({
              color: 0xf59e0b,
              emissive: 0xd97706,
              emissiveIntensity: 0.75,
              roughness: 0.4,
            })
          );
          warnRing.position.set(0, 0.03, 0);
          g.add(warnRing);
        }
        g.rotation.y = facingToYaw(cell.dir);
        break;
      }

      case 'comparator': {
        const slab = new THREE.Mesh(this.sharedGeo.slab, this.texBank.getCubeMaterials('stone'));
        slab.position.y = 0.07;
        const onMat = new THREE.MeshStandardMaterial({
          color: cell.active ? 0xf87171 : 0x450a0a,
          emissive: cell.active ? 0xdc2626 : 0x000000,
          emissiveIntensity: 0.9,
        });
        const tBackL = new THREE.Mesh(this.sharedGeo.torchTip, onMat);
        tBackL.position.set(-0.22, 0.2, 0.25);
        const tBackR = new THREE.Mesh(this.sharedGeo.torchTip, onMat);
        tBackR.position.set(0.22, 0.2, 0.25);
        const tFront = new THREE.Mesh(
          this.sharedGeo.torchTip,
          new THREE.MeshStandardMaterial({
            color: comparatorSubtract ? 0xfbbf24 : 0x7f1d1d,
            emissive: comparatorSubtract ? 0xd97706 : 0x000000,
            emissiveIntensity: 1.0,
          })
        );
        tFront.position.set(0, 0.2, -0.25);
        g.add(slab, tBackL, tBackR, tFront);
        g.rotation.y = facingToYaw(cell.dir);
        break;
      }

      case 'lamp': {
        const lamp = new THREE.Mesh(
          this.sharedGeo.unitBox,
          this.texBank.getCubeMaterials(
            cell.mechanismActive ? 'redstone_lamp_on' : 'redstone_lamp_off',
            0,
            {
              emissive: cell.mechanismActive ? 0xf59e0b : 0x000000,
              emissiveIntensity: cell.mechanismActive ? 0.85 : 0,
            }
          )
        );
        lamp.position.y = 0.5;
        lamp.castShadow = true;
        g.add(lamp);
        if (cell.chargeStrength === 'strong' || cell.chargeStrength === 'weak') {
          const collar = new THREE.Mesh(
            this.sharedGeo.chargeCollar,
            cell.chargeStrength === 'strong' ? this.strongChargeCollarMat : this.weakChargeCollarMat
          );
          collar.position.set(0, 0.96, 0);
          g.add(collar);
        }
        break;
      }

      case 'door':
      case 'iron_door': {
        const isOpen = meta?.doorManualOpen ?? cell.mechanismActive;
        const door = new THREE.Mesh(
          this.sharedGeo.doorHalf,
          this.texBank.getCubeMaterials(cell.top === 'iron_door' ? 'iron_door' : 'door')
        );
        door.position.set(isOpen ? -0.36 : 0, 0.97, isOpen ? -0.36 : 0);
        door.rotation.y = isOpen ? Math.PI * 0.48 : 0;
        door.castShadow = true;
        g.add(door);
        break;
      }

      case 'trapdoor': {
        const isOpen = meta?.doorManualOpen ?? cell.mechanismActive;
        const trap = new THREE.Mesh(
          this.sharedGeo.trapdoorSlab,
          this.texBank.getCubeMaterials('trapdoor')
        );
        if (isOpen) {
          trap.rotation.x = Math.PI * 0.5;
          trap.position.set(0, 0.48, -0.4);
        } else {
          trap.position.set(0, 0.08, 0);
        }
        trap.castShadow = true;
        g.add(trap);
        g.rotation.y = facingToYaw(cell.dir);
        break;
      }

      case 'fence_gate': {
        const isOpen = meta?.doorManualOpen ?? cell.mechanismActive;
        const woodMats = this.texBank.getCubeMaterials('oak_planks');
        const pL = new THREE.Mesh(this.sharedGeo.fencePost, woodMats);
        pL.position.set(-0.4, 0.46, 0);
        const pR = new THREE.Mesh(this.sharedGeo.fencePost, woodMats);
        pR.position.set(0.4, 0.46, 0);
        const wingL = new THREE.Mesh(this.sharedGeo.fenceBar, woodMats);
        wingL.position.set(isOpen ? -0.36 : -0.19, 0.5, isOpen ? 0.22 : 0);
        wingL.rotation.y = isOpen ? Math.PI * 0.45 : 0;
        const wingR = new THREE.Mesh(this.sharedGeo.fenceBar, woodMats);
        wingR.position.set(isOpen ? 0.36 : 0.19, 0.5, isOpen ? 0.22 : 0);
        wingR.rotation.y = isOpen ? -Math.PI * 0.45 : 0;
        g.add(pL, pR, wingL, wingR);
        g.rotation.y = facingToYaw(cell.dir);
        break;
      }

      case 'bell': {
        const postL = new THREE.Mesh(this.sharedGeo.fencePost, this.texBank.getCubeMaterials('cobblestone'));
        postL.position.set(-0.4, 0.46, 0);
        const postR = new THREE.Mesh(this.sharedGeo.fencePost, this.texBank.getCubeMaterials('cobblestone'));
        postR.position.set(0.4, 0.46, 0);
        const bar = new THREE.Mesh(this.sharedGeo.bellFrame, this.texBank.getCubeMaterials('oak_planks'));
        bar.position.set(0, 0.88, 0);
        const bell = new THREE.Mesh(
          this.sharedGeo.bellBody,
          this.texBank.getCubeMaterials('gold_block', 0, {
            emissive: cell.mechanismActive ? 0xf59e0b : 0x000000,
            emissiveIntensity: cell.mechanismActive ? 0.55 : 0,
          })
        );
        bell.position.set(0, 0.52, 0);
        bell.rotation.x = cell.mechanismActive ? 0.28 : 0;
        g.add(postL, postR, bar, bell);
        break;
      }

      case 'hopper': {
        const locked = Boolean(cell.isPowered);
        const hopperMats = this.texBank.getCubeMaterials('hopper', 0, {
          emissive: locked ? 0x991b1b : 0x000000,
          emissiveIntensity: locked ? 0.35 : 0,
        });
        const topBasin = new THREE.Mesh(this.sharedGeo.hopperTop, hopperMats);
        topBasin.position.set(0, 0.82, 0);
        const neck = new THREE.Mesh(this.sharedGeo.hopperNeck, hopperMats);
        neck.position.set(0, 0.5, 0);
        const spout = new THREE.Mesh(this.sharedGeo.hopperSpout, hopperMats);
        spout.position.set(0, 0.24, 0);
        g.add(topBasin, neck, spout);
        break;
      }

      case 'command_block': {
        const cm = meta?.commandMode ?? 'impulse';
        const texId =
          cm === 'repeating'
            ? 'command_block_repeating'
            : cm === 'chain'
              ? 'command_block_chain'
              : 'command_block';
        const cmd = new THREE.Mesh(
          this.sharedGeo.unitBox,
          this.texBank.getCubeMaterials(texId, 0, {
            emissive: cell.mechanismActive ? 0xf59e0b : 0x000000,
            emissiveIntensity: cell.mechanismActive ? 0.25 : 0,
          })
        );
        cmd.position.y = 0.5;
        cmd.castShadow = true;
        g.add(cmd);
        g.rotation.y = facingToYaw(cell.dir);
        break;
      }

      case 'piston':
      case 'sticky_piston': {
        const base = new THREE.Mesh(
          this.sharedGeo.unitBox,
          this.texBank.getCubeMaterials(cell.top)
        );
        base.position.y = 0.5;
        base.castShadow = true;
        g.add(base);
        if (cell.mechanismActive) {
          const arm = new THREE.Mesh(
            this.sharedGeo.pistonArm,
            this.texBank.getCubeMaterials('oak_planks')
          );
          arm.position.set(0, 0.5, -0.55);
          const head = new THREE.Mesh(
            this.sharedGeo.pistonHead,
            this.texBank.getCubeMaterials(cell.top === 'sticky_piston' ? 'slime' : 'oak_planks')
          );
          head.position.set(0, 0.5, -0.95);
          g.add(arm, head);
        }
        g.rotation.y = facingToYaw(cell.dir);
        break;
      }

      case 'slime': {
        const slime = new THREE.Mesh(
          this.sharedGeo.unitBox,
          this.texBank.getCubeMaterials('slime', 0, { transparent: true, opacity: 0.88 })
        );
        slime.position.set(cell.pushedOffsetCol > 0 ? 1.0 : 0, 0.5, 0);
        slime.castShadow = true;
        g.add(slime);
        break;
      }

      case 'sculk_sensor': {
        const base = new THREE.Mesh(
          this.sharedGeo.sensorBase,
          this.texBank.getCubeMaterials('sculk_sensor', 0, {
            emissive: cell.active ? 0x06b6d4 : 0x0e7490,
            emissiveIntensity: cell.active ? 0.95 : 0.2,
          })
        );
        base.position.y = 0.19;
        const tMat = new THREE.MeshStandardMaterial({
          color: cell.active ? 0x67e8f9 : 0x164e63,
          emissive: cell.active ? 0x22d3ee : 0x000000,
          emissiveIntensity: 0.9,
        });
        for (const [tx, tz] of [
          [-0.25, -0.25],
          [0.25, -0.25],
          [-0.25, 0.25],
          [0.25, 0.25],
        ]) {
          const t = new THREE.Mesh(this.sharedGeo.tendril, tMat);
          t.position.set(tx, 0.52, tz);
          t.rotation.z = cell.active ? Math.sin(tx * 10) * 0.25 : 0;
          g.add(t);
        }
        g.add(base);
        break;
      }

      case 'daylight_detector': {
        const panel = new THREE.Mesh(
          this.sharedGeo.daylightSlab,
          this.texBank.getCubeMaterials('daylight_detector', 0, {
            emissive: cell.active ? 0x38bdf8 : 0x000000,
            emissiveIntensity: 0.35,
          })
        );
        panel.position.y = 0.18;
        g.add(panel);
        break;
      }

      case 'powered_rail':
      case 'rail':
      case 'activator_rail': {
        const isPoweredRail = cell.top === 'powered_rail';
        const isActivator = cell.top === 'activator_rail';
        const colHex = isPoweredRail
          ? cell.mechanismActive
            ? 0xf59e0b
            : 0x78716c
          : isActivator
            ? cell.mechanismActive
              ? 0xef4444
              : 0x64748b
            : 0x94a3b8;
        const rail = new THREE.Mesh(
          this.sharedGeo.railTrack,
          new THREE.MeshStandardMaterial({
            color: colHex,
            emissive: (isPoweredRail || isActivator) && cell.mechanismActive ? colHex : 0x000000,
            emissiveIntensity: cell.mechanismActive ? 0.72 : 0,
            metalness: 0.5,
            roughness: 0.4,
          })
        );
        rail.position.y = 0.035;
        g.add(rail);
        break;
      }

      default: {
        // chest, dispenser, dropper, observer, target_block, note_block, tnt
        const cube = new THREE.Mesh(
          this.sharedGeo.unitBox,
          this.texBank.getCubeMaterials(cell.top, 0, {
            faceOrientation: meta?.faceOrientation,
            flippedCeiling: meta?.flippedCeiling,
            emissive: cell.mechanismActive || cell.active ? 0xdc2626 : 0x000000,
            emissiveIntensity: cell.mechanismActive || cell.active ? 0.35 : 0,
          })
        );
        if (cell.top === 'chest') {
          cube.scale.set(0.86, 0.86, 0.86);
          cube.position.y = 0.43;
        } else {
          cube.position.y = 0.5;
        }
        cube.castShadow = true;
        cube.receiveShadow = true;
        g.add(cube);
        break;
      }
    }

    return g;
  }

  private makeWireMaterial(wirePower: number): THREE.MeshStandardMaterial {
    const t = Math.max(0, Math.min(1, wirePower / 15));
    const wireCol =
      wirePower > 0
        ? new THREE.Color().setRGB(0.32 + t * 0.68, 0.02 + t * 0.1, 0.02)
        : new THREE.Color(0x450a0a);
    return new THREE.MeshStandardMaterial({
      color: wireCol,
      emissive: wirePower > 0 ? wireCol : new THREE.Color(0x000000),
      emissiveIntensity: wirePower > 0 ? 0.3 + t * 0.9 : 0,
      roughness: 0.55,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
  }

  private buildWireMeshGroup(
    cell: SimulatedCellState,
    _cells: SimulatedCellState[][],
    _r: number,
    _c: number
  ): THREE.Group {
    const g = new THREE.Group();
    const wMat = this.makeWireMaterial(cell.wirePower);
    const conn = cell.wireConnections;

    // Quirk 1: isolated dot renders as a compact glowing cross-dot with zero arms extending to edges
    if (conn?.shape === 'dot') {
      const dot = new THREE.Mesh(this.sharedGeo.wireDot, wMat);
      dot.position.y = 0.022;
      g.add(dot);
      return g;
    }

    const center = new THREE.Mesh(this.sharedGeo.wireCenter, wMat);
    center.position.y = 0.022;
    g.add(center);

    if (conn ? conn.N : false) {
      const arm = new THREE.Mesh(this.sharedGeo.wireArmZ, wMat);
      arm.position.set(0, 0.022, -0.26);
      g.add(arm);
    }
    if (conn ? conn.S : false) {
      const arm = new THREE.Mesh(this.sharedGeo.wireArmZ, wMat);
      arm.position.set(0, 0.022, 0.26);
      g.add(arm);
    }
    if (conn ? conn.W : false) {
      const arm = new THREE.Mesh(this.sharedGeo.wireArmX, wMat);
      arm.position.set(-0.26, 0.022, 0);
      g.add(arm);
    }
    if (conn ? conn.E : false) {
      const arm = new THREE.Mesh(this.sharedGeo.wireArmX, wMat);
      arm.position.set(0.26, 0.022, 0);
      g.add(arm);
    }

    // Highlight cut edges on staircases so edge-cutting by overhanging blocks is immediately visible
    if (conn?.cutDirs && conn.cutDirs.length > 0) {
      const cutMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.65,
        roughness: 0.4,
      });
      for (const cd of conn.cutDirs) {
        const marker = new THREE.Mesh(
          cd === 'N' || cd === 'S' ? this.sharedGeo.cutMarkerNS : this.sharedGeo.cutMarkerEW,
          cutMat
        );
        marker.position.set(
          cd === 'E' ? 0.45 : cd === 'W' ? -0.45 : 0,
          0.03,
          cd === 'S' ? 0.45 : cd === 'N' ? -0.45 : 0
        );
        g.add(marker);
      }
    }

    return g;
  }

  private buildStaircaseClimbStrips(
    cell: SimulatedCellState,
    cells: SimulatedCellState[][],
    r: number,
    c: number
  ): THREE.Group | null {
    const conn = cell.wireConnections;
    if (!conn) return null;
    const dirs: Array<{ dir: 'N' | 'E' | 'S' | 'W'; dr: number; dc: number }> = [
      { dir: 'N', dr: -1, dc: 0 },
      { dir: 'S', dr: 1, dc: 0 },
      { dir: 'E', dr: 0, dc: 1 },
      { dir: 'W', dr: 0, dc: -1 },
    ];
    let g: THREE.Group | null = null;
    for (const d of dirs) {
      if (!conn[d.dir]) continue;
      const nb = cells[r + d.dr]?.[c + d.dc];
      if (!nb) continue;
      if (nb.elevation === cell.elevation + 1) {
        if (!g) g = new THREE.Group();
        const wMat = this.makeWireMaterial(Math.max(cell.wirePower, nb.wirePower));
        const strip = new THREE.Mesh(
          d.dir === 'N' || d.dir === 'S' ? this.sharedGeo.vertWireNS : this.sharedGeo.vertWireEW,
          wMat
        );
        strip.position.set(
          d.dir === 'E' ? 0.48 : d.dir === 'W' ? -0.48 : 0,
          0.5,
          d.dir === 'S' ? 0.48 : d.dir === 'N' ? -0.48 : 0
        );
        g.add(strip);
      }
    }
    return g;
  }

  private rebuildLampWall(wallMatrix: RedstoneColorMatrixPayload | null) {
    this.disposeTransientGroup(this.lampWallGroup, true);
    if (!wallMatrix || !wallMatrix.colorGrid || wallMatrix.colorGrid.length === 0) return;

    const rows = wallMatrix.colorGrid.length;
    const cols = wallMatrix.colorGrid[0]?.length || 1;
    // Scale lamp pixels cleanly so a large wall sits dramatically behind the chunk at z = -5.2
    const maxCols = Math.min(cols, 24);
    const maxRows = Math.min(rows, 18);
    const cellSize = Math.min(0.4, 6.8 / Math.max(maxCols, maxRows));
    const wallWidth = maxCols * cellSize;
    const wallHeight = maxRows * cellSize;

    // Backing stone frame behind the Redstone Lamp Matrix Wall
    const frameMesh = new THREE.Mesh(
      new THREE.BoxGeometry(wallWidth + 0.42, wallHeight + 0.42, 0.3),
      this.texBank.getCubeMaterials('stone')
    );
    frameMesh.position.set(0, 1.15 + wallHeight / 2, -4.4);
    frameMesh.castShadow = true;
    this.lampWallGroup.add(frameMesh);

    const lampGeo = new THREE.BoxGeometry(cellSize * 0.9, cellSize * 0.9, 0.22);
    const matCache = new Map<string, THREE.MeshStandardMaterial>();
    for (let r = 0; r < maxRows; r++) {
      for (let c = 0; c < maxCols; c++) {
        const sr = Math.floor((r / maxRows) * rows);
        const sc = Math.floor((c / maxCols) * cols);
        const hex = wallMatrix.colorGrid[sr]?.[sc] || '#1e293b';
        let mat = matCache.get(hex);
        if (!mat) {
          const isDark =
            hex === '#0f172a' ||
            hex === '#1e293b' ||
            hex === '#18181b' ||
            hex === '#141418' ||
            hex === '#111827';
          mat = new THREE.MeshStandardMaterial({
            color: hex,
            emissive: isDark ? 0x000000 : hex,
            emissiveIntensity: isDark ? 0 : 0.72,
            roughness: 0.45,
          });
          matCache.set(hex, mat);
        }
        const pixel = new THREE.Mesh(lampGeo, mat);
        pixel.position.set(
          (c - (maxCols - 1) / 2) * cellSize,
          1.15 + (maxRows - 1 - r + 0.5) * cellSize,
          -4.2
        );
        this.lampWallGroup.add(pixel);
      }
    }

    if (wallMatrix.glassOverlay && wallMatrix.glassOverlay.alpha > 0) {
      const glassOverlayMat = new THREE.MeshStandardMaterial({
        color: wallMatrix.glassOverlay.hex,
        transparent: true,
        opacity: Math.min(0.68, Math.max(0.18, wallMatrix.glassOverlay.alpha * 1.35)),
        roughness: 0.14,
        metalness: 0.08,
        depthWrite: false,
      });
      const glassPane = new THREE.Mesh(
        new THREE.BoxGeometry(wallWidth + 0.12, wallHeight + 0.12, 0.08),
        glassOverlayMat
      );
      glassPane.position.set(0, 1.15 + wallHeight / 2, -3.95);
      this.lampWallGroup.add(glassPane);
    }
  }

  public spawnBlockParticlesAtWorld(x: number, y: number, z: number, colorHex: string, count = 10) {
    const geo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
    const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.75 });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(
        x + (Math.random() - 0.5) * 0.45,
        y + (Math.random() - 0.5) * 0.45,
        z + (Math.random() - 0.5) * 0.45
      );
      this.particleGroup.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 2.6,
          1.8 + Math.random() * 2.5,
          (Math.random() - 0.5) * 2.6
        ),
        life: 0,
        maxLife: 0.45 + Math.random() * 0.25,
      });
    }
  }

  public spawnBlockParticles(row: number, col: number, colorHex: string, count = 10) {
    const { x, z } = gridCellToWorld(row, col);
    this.spawnBlockParticlesAtWorld(x, 1.35, z, colorHex, count);
  }

  public setCameraMode(mode: MinecraftCameraMode) {
    this.cameraMode = mode;
    if (mode === 'orbit') {
      if (this.pitch > -0.45) this.pitch = -0.58;
      if (this.orbitDist < 10.2) this.orbitDist = 10.2;
    }
    this.callbacks.onCameraModeChange?.(mode);
  }

  public setViewingDistancePreset(preset: 'close' | 'medium' | 'far') {
    this.cameraMode = 'orbit';
    if (preset === 'close') {
      this.orbitDist = 5.0;
      this.yaw = -0.35;
      this.pitch = -0.28;
    } else if (preset === 'medium') {
      this.orbitDist = 9.5;
      this.yaw = -0.45;
      this.pitch = -0.36;
    } else {
      this.orbitDist = 20.5;
      this.yaw = -0.52;
      this.pitch = -0.45;
    }
    this.callbacks.onCameraModeChange?.('orbit');
  }

  public jump() {
    const climbable = this.detectClimbSurfaceAtPlayer();
    if (climbable && !this.inWater && (this.climbingState.isClimbing || this.playerWorldY < climbable.maxY - 0.25)) {
      this.climbingState.isClimbing = true;
      this.climbingState.surfaceKind = climbable.kind;
      this.climbingState.surfaceLabel = climbable.label;
      this.climbingState.volumeId = climbable.volumeId;
      this.playerVelY = 0;
      this.isGrounded = false;
      return;
    }
    if (this.inWater) {
      this.playerVelY = 3.8;
      this.isGrounded = false;
    } else if (this.isGrounded) {
      this.playerVelY = 6.6;
      this.isGrounded = false;
    }
  }

  public toggleCrouch() {
    this.crouching = !this.crouching;
    this.callbacks.onCrouchChange?.(this.crouching);
  }

  public resize() {
    if (this.disposed) return;
    const w = Math.max(160, this.container.clientWidth);
    const h = Math.max(120, this.container.clientHeight);
    if (w === this.lastWidth && h === this.lastHeight) return;
    this.lastWidth = w;
    this.lastHeight = h;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    if (this.isContextSafe()) {
      this.updateCameraAndCharacters(0);
      this.safeRender();
    }
  }

  public pause() {
    this.paused = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.softwareTimerId !== null) {
      clearTimeout(this.softwareTimerId);
      this.softwareTimerId = null;
    }
  }

  public resume() {
    if (this.disposed) return;
    if (!this.paused && (this.rafId !== null || this.softwareTimerId !== null)) return;
    this.paused = false;
    this.lastFrameMs = performance.now();
    this.resize();
    this.scheduleNextTick();
  }

  private startLoop() {
    this.paused = false;
    this.lastFrameMs = performance.now();
    this.scheduleNextTick();
  }

  private scheduleNextTick() {
    if (this.paused || this.disposed) return;
    if (this.isSoftwareGl) {
      this.rafId = requestAnimationFrame(() => this.tick());
    } else {
      this.rafId = requestAnimationFrame(() => this.tick());
    }
  }

  private isActivelyFallingInShaft(): boolean {
    if (this.isGrounded || this.playerWorldY <= UNDERWORLD_FLOOR_Y + 1.05) return false;
    const fwx = Math.floor(this.playerWorldX);
    const fwz = Math.floor(this.playerWorldZ);
    return isRabbitHoleShaftXZ(fwx, fwz) || isBedHoleShaftXZ(fwx, fwz);
  }

  private afterDraw(nextTick: () => void) {
    if (this.paused || this.disposed) return;
    if (!this.isSoftwareGl) {
      nextTick();
      return;
    }
    // Cooperative yielding on SwiftShader / software GL so UI events never starve
    const fallActive = this.isActivelyFallingInShaft();
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!fallActive && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.paused || this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        if (sync && gl.clientWaitSync(sync, 0, 0) === gl.TIMEOUT_EXPIRED) {
          this.softwareTimerId = window.setTimeout(poll, 16);
          return;
        }
        if (sync) gl.deleteSync(sync);
        this.softwareTimerId = window.setTimeout(nextTick, 80);
      };
      this.softwareTimerId = window.setTimeout(poll, 16);
    } else {
      this.softwareTimerId = window.setTimeout(nextTick, fallActive ? 16 : 80);
    }
  }

  private tick() {
    if (this.paused || this.disposed) return;
    if (!this.isContextSafe() || !this.isRedstoneCanvasVisible()) {
      this.pause();
      return;
    }
    const now = performance.now();
    const dtCap = this.isSoftwareGl && this.isActivelyFallingInShaft() ? 0.18 : 0.05;
    const dt = Math.min(dtCap, Math.max(0.001, (now - this.lastFrameMs) / 1000));
    this.lastFrameMs = now;

    if (this.exportedSceneActive) {
      if (this.exportedBundle && this.exportedMoviePlaying) {
        this.exportedMovieTimeSec += dt;
        this.exportedBundle.updateAnimation(this.exportedMovieTimeSec, {
          sun: this.sunLight,
          rim: this.exportedRimLight ?? undefined,
          animateWaterVerts: !this.isSoftwareGl,
          onCamera: this.exportedMovieCinematicCam
            ? (pos, tgt, fov) => {
                const camPos = new THREE.Vector3(...pos);
                const camTgt = new THREE.Vector3(...tgt);
                const offset = camPos.clone().sub(camTgt);
                const dist = Math.max(0.5, offset.length());
                this.exportedOrbitTarget.copy(camTgt);
                this.exportedOrbitDist = dist;
                this.exportedOrbitPhi = THREE.MathUtils.clamp(
                  Math.acos(THREE.MathUtils.clamp(offset.y / dist, -1, 1)),
                  0.08,
                  Math.PI - 0.08
                );
                this.exportedOrbitTheta = Math.atan2(offset.x, offset.z);
                this.exportedCameraFov = fov;
              }
            : undefined,
        });
      }
      this.updateCameraAndCharacters(dt);
      this.safeRender();
      this.afterDraw(() => this.scheduleNextTick());
      return;
    }

    this.stepMovementAndPhysics(dt);
    this.updateStreamedChunks(false);
    this.stepAndAnimateMobs(dt);
    this.relicGroup?.animate(dt, this.camera.position);
    this.relicV56Group?.animate(dt, this.camera.position);
    this.merchantsGroup?.animate(dt, this.camera.position);
    this.stepCloudsAndParticles(dt);
    for (const hand of this.rabbitHoleClockHands) {
      hand.rotation.z -= dt * 1.6;
    }
    this.wonderlandAnimClock += dt;
    if (this.playerWorldY < -0.5) {
      const wState = this.unifiedPayload?.wonderlandState ?? createWonderlandNarrativeState();
      if (wState.dormouseAwakeTimer > 0) {
        wState.dormouseAwakeTimer = Math.max(0, wState.dormouseAwakeTimer - dt);
      }
      // Step all 16 Wonderland/Looking-Glass characters: solid collision, facing, bump recoil.
      // allowAutoGreet = false so characters ONLY speak when the player runs into them or interacts!
      for (const rig of this.underworldCharacterRigs) {
        const step = stepUnderworldCharacterInteraction(
          rig.runtime,
          rig.spec,
          this.playerWorldX,
          this.playerWorldZ,
          dt,
          PLAYER_UNDERWORLD_RADIUS,
          false,
          false
        );
        if (step.collision.collided) {
          this.playerWorldX = step.collision.separatedX;
          this.playerWorldZ = step.collision.separatedZ;
        }
        if (step.event) {
          this.callbacks.onUnderworldSpeechEvent?.(step.event);
        }
        const charKey = `char:${rig.spec.id}`;
        const isThisSpeaker = this.activeSpeakerKey3D === charKey;
        const suppressCharBubble =
          this.suppressed3DSpeakerKey === charKey ||
          (rig.spec.id === 'white_rabbit' && this.playerWorldY >= -0.5);
        applyWonderlandRigPose(
          rig,
          wState,
          this.wonderlandAnimClock,
          step.inTalkRange,
          isThisSpeaker && !suppressCharBubble ? this.activeSpeakerChunkText3D || undefined : undefined,
          isThisSpeaker && !suppressCharBubble ? this.activeSpeakerChunkBadge3D || undefined : undefined,
          suppressCharBubble
        );
      }

      // Step patrolling 3D Underworld Sentries: patrol, solid collision, facing, bump-only speech & 3D bubble
      for (const sRig of this.underworldSentryRigs) {
        sRig.runtime.bumpTimer = Math.max(0, sRig.runtime.bumpTimer - dt);
        sRig.runtime.speakTimer = Math.max(0, sRig.runtime.speakTimer - dt);
        sRig.runtime.greetCooldown = Math.max(0, sRig.runtime.greetCooldown - dt);
        sRig.runtime.bumpCooldown = Math.max(0, sRig.runtime.bumpCooldown - dt);

        if (sRig.runtime.speakTimer <= 0 && sRig.runtime.bumpTimer <= 0) {
          const nextX = sRig.patrolX + sRig.patrolDirX * dt;
          const nextZ = sRig.patrolZ + sRig.patrolDirZ * dt;
          const blocked =
            nextX < sRig.roomBaseX + 2.0 ||
            nextX > sRig.roomBaseX + 18.0 ||
            nextZ < sRig.roomBaseZ + 2.0 ||
            nextZ > sRig.roomBaseZ + 10.0 ||
            this.isUnderworldSolidAt(nextX, nextZ);
          if (blocked) {
            sRig.patrolDirX = -sRig.patrolDirX;
            sRig.patrolDirZ = -sRig.patrolDirZ;
          } else {
            sRig.patrolX = nextX;
            sRig.patrolZ = nextZ;
          }
        }
        sRig.runtime.x = sRig.patrolX;
        sRig.runtime.z = sRig.patrolZ;

        const col = resolvePlayerCharacterCollision(
          this.playerWorldX,
          this.playerWorldZ,
          PLAYER_UNDERWORLD_RADIUS,
          sRig.patrolX,
          sRig.patrolZ,
          UNDERWORLD_SENTRY_PROFILE.collisionRadius,
          sRig.runtime.bumpCooldown
        );
        if (col.collided) {
          this.playerWorldX = col.separatedX;
          this.playerWorldZ = col.separatedZ;
          if (col.triggerBumpReaction) {
            sRig.runtime.bumpDirX = -col.normalX;
            sRig.runtime.bumpDirZ = -col.normalZ;
            this.interactWithSentryRig(sRig.index, 'bump');
          }
        }

        const dist = Math.hypot(this.playerWorldX - sRig.patrolX, this.playerWorldZ - sRig.patrolZ);
        const inGreet = dist <= UNDERWORLD_SENTRY_PROFILE.greetRadius;
        // Sentries turn to watch the player silently; they only speak on physical bump or interaction.
        sRig.runtime.wasInGreetRange = inGreet;

        const targetYaw = inGreet
          ? computeFacingYawToward(sRig.patrolX, sRig.patrolZ, this.playerWorldX, this.playerWorldZ)
          : Math.atan2(sRig.patrolDirX, sRig.patrolDirZ);
        sRig.runtime.yawOffset += shortestAngleDelta(sRig.runtime.yawOffset, targetYaw) * Math.min(1, dt * 6);

        const isSpeaking = sRig.runtime.speakTimer > 0 && dist <= 10.5;
        const bob = Math.sin(this.wonderlandAnimClock * (isSpeaking ? 8.5 : 3.2)) * (isSpeaking ? 0.09 : 0.05);
        sRig.root.position.set(sRig.patrolX, sRig.floorY + bob, sRig.patrolZ);
        sRig.root.rotation.y = sRig.runtime.yawOffset;
        (sRig.eyeMesh.material as THREE.MeshBasicMaterial).color.setHex(
          sRig.runtime.bumpTimer > 0 ? 0xef4444 : isSpeaking ? 0xfef08a : 0x14f53c
        );
        const sentryKey = `sentry:${sRig.index}`;
        const isThisSentry = this.activeSpeakerKey3D === sentryKey;
        const showSentryBubble = isSpeaking && this.suppressed3DSpeakerKey !== sentryKey;
        updateSpeechBubbleVisual3D(
          sRig.speechBubble,
          `${sRig.biologicalSex === 'female' ? '♀' : '♂'} ${sRig.displayName}`,
          sRig.runtime.activeSpeechLine,
          sRig.runtime.bumpTimer > 0 ? '#ef4444' : sRig.biologicalSex === 'female' ? '#ec4899' : '#ff6a00',
          showSentryBubble,
          this.wonderlandAnimClock,
          isThisSentry && showSentryBubble ? this.activeSpeakerChunkText3D || undefined : undefined,
          isThisSentry && showSentryBubble ? this.activeSpeakerChunkBadge3D || undefined : undefined
        );
        if (sRig.nameSprite) {
          sRig.nameSprite.visible = !isSpeaking && dist <= 13.0;
        }
      }
    } else {
      // Overworld physical bump-to-speak for White Rabbit so walking into him triggers speech & 3D bubble
      this.overworldRabbitBumpCooldown = Math.max(0, this.overworldRabbitBumpCooldown - dt);
      const rabbitEnt = this.currentWorld?.survival.entities.find((e) => e.id === 'npc_white_rabbit');
      if (rabbitEnt && rabbitEnt.x !== undefined && rabbitEnt.z !== undefined) {
        const col = resolvePlayerCharacterCollision(
          this.playerWorldX,
          this.playerWorldZ,
          PLAYER_UNDERWORLD_RADIUS,
          rabbitEnt.x,
          rabbitEnt.z,
          0.62,
          this.overworldRabbitBumpCooldown
        );
        if (col.collided) {
          this.playerWorldX = col.separatedX;
          this.playerWorldZ = col.separatedZ;
          if (col.triggerBumpReaction) {
            this.overworldRabbitBumpCooldown = 2.6;
            const prof = getCharacterPhysicsProfile('white_rabbit');
            this.callbacks.onUnderworldSpeechEvent?.({
              entityKind: 'wonderland_character',
              charId: 'white_rabbit',
              speakerName: 'The White Rabbit',
              line: prof.bumpReactionLine,
              mood: prof.bumpMood,
              reason: 'bump',
              voice: prof.voice,
            });
          }
        }
      }
    }

    // Physical bump-to-speak for dynamic Living Actors (enemies, bosses, roaming characters) in BOTH realms
    if (this.livingActorsRef) {
      const inUwNow = this.playerWorldY < -0.5;
      for (const [id, cd] of this.livingActorBumpCooldowns.entries()) {
        if (cd - dt <= 0) this.livingActorBumpCooldowns.delete(id);
        else this.livingActorBumpCooldowns.set(id, cd - dt);
      }
      for (const actor of this.livingActorsRef.actors) {
        if (!actor.alive) continue;
        if ((inUwNow ? actor.realm !== 'underworld' : actor.realm !== 'overworld')) continue;
        if (!this.livingActorRigs.has(actor.id)) continue;
        const cd = this.livingActorBumpCooldowns.get(actor.id) ?? 0;
        const col = resolvePlayerCharacterCollision(
          this.playerWorldX,
          this.playerWorldZ,
          PLAYER_UNDERWORLD_RADIUS,
          actor.x,
          actor.z,
          actor.isBoss ? 0.92 : 0.62,
          cd
        );
        if (col.collided) {
          this.playerWorldX = col.separatedX;
          this.playerWorldZ = col.separatedZ;
          if (col.triggerBumpReaction) {
            this.livingActorBumpCooldowns.set(actor.id, 2.8);
            actor.yaw = computeFacingYawToward(actor.x, actor.z, col.separatedX, col.separatedZ);
            if (actor.charId) {
              const prof = getCharacterPhysicsProfile(actor.charId);
              this.callbacks.onUnderworldSpeechEvent?.({
                entityKind: 'wonderland_character',
                charId: actor.charId,
                speakerName: actor.name,
                biologicalSex: actor.biologicalSex,
                hp: actor.hp,
                maxHp: actor.maxHp,
                line: prof.bumpReactionLine,
                mood: prof.bumpMood,
                reason: 'bump',
                voice: prof.voice,
              });
            } else {
              const line = actor.dialogues.hurtLines[0] ?? actor.dialogues.greetings[0];
              actor.lastSpokenLine = line;
              actor.lastSpokenTimer = estimateSpeechDurationSec(line, actor.voice.rate);
              this.callbacks.onUnderworldSpeechEvent?.({
                entityKind: actor.isBoss ? 'boss' : actor.isEnemy ? 'enemy' : 'mob',
                actorId: actor.id,
                biologicalSex: actor.biologicalSex,
                hp: actor.hp,
                maxHp: actor.maxHp,
                speakerName: actor.name,
                line,
                mood: `Bumped into ${actor.biologicalSex} ${actor.role}`,
                reason: 'bump',
                voice: actor.voice,
              });
            }
          }
        }
      }
      // Keep living-actor 3D speech bubbles & subtitle dialog boxes smoothly animated every frame
      for (const actor of this.livingActorsRef.actors) {
        const rig = this.livingActorRigs.get(actor.id);
        if (!rig) continue;
        const actorKey = `actor:${actor.id}`;
        const isThisSpeaker = this.activeSpeakerKey3D === actorKey;
        const suppressActorBubble = this.suppressed3DSpeakerKey === actorKey;
        if (!isThisSpeaker) {
          actor.lastSpokenTimer = 0;
        } else if (actor.lastSpokenTimer > 0) {
          actor.lastSpokenTimer = Math.max(0, actor.lastSpokenTimer - dt);
        }
        updateLivingActorRig3D(
          rig,
          actor,
          this.camera.quaternion,
          this.wonderlandAnimClock,
          isThisSpeaker && !suppressActorBubble ? this.activeSpeakerChunkText3D || undefined : undefined,
          isThisSpeaker && !suppressActorBubble ? this.activeSpeakerChunkBadge3D || undefined : undefined,
          suppressActorBubble
        );
      }
    }
    this.updateCameraAndCharacters(dt);
    this.updateTargetRaycast();

    this.safeRender();
    this.afterDraw(() => this.scheduleNextTick());
  }

  private isBlockedByTaskGate(prevX: number, prevZ: number, nextX: number, nextZ: number): DistrictGateStatus | null {
    if (this.playerWorldY < -4.0) return null;
    const gates = this.unifiedPayload?.districtGates;
    if (!gates) return null;
    for (const g of Object.values(gates)) {
      if (g.unlocked || g.districtId === 'minecraft_hub') continue;
      const half = g.gateWidth * 0.58;
      if (g.axis === 'z') {
        if (Math.abs(nextX - g.gateX) <= half && Math.abs(prevZ - g.gateZ) <= 1.5 && Math.abs(nextZ - g.gateZ) <= 0.72) {
          return g;
        }
      } else {
        if (Math.abs(nextZ - g.gateZ) <= half && Math.abs(prevX - g.gateX) <= 1.5 && Math.abs(nextX - g.gateX) <= 0.72) {
          return g;
        }
      }
    }
    return null;
  }

  private isUnderworldSolidAt(wx: number, wz: number): boolean {
    const seed = this.currentWorld?.endlessSeed ?? 1337;
    const aliceMode = Boolean(this.unifiedPayload?.odysseyWorld.aliceMode);
    const collected = this.unifiedPayload?.underworldCollectedKeys ?? [];
    const { rx, rz, tx, ty } = this.underworldWorldToRoomTile(wx, wz);
    const room = getEndlessUnderworldRoom(rx, rz, seed, collected, aliceMode);
    const tile = room.tiles[ty]?.[tx] ?? 'wall';
    if (tile === 'wall' || tile === 'fence') return true;
    if (tile === 'keyhole_door' && this.unifiedPayload?.odysseyWorld.aliceSize !== 'small') return true;
    return false;
  }

  private stepMovementAndPhysics(dt: number) {
    if (this.inputBlocked) return;
    const world = this.currentWorld;
    this.underworldPadCooldown = Math.max(0, this.underworldPadCooldown - dt);
    this.underworldPotionCooldown = Math.max(0, this.underworldPotionCooldown - dt);

    const curSurf = this.sampleWorldSurfaceHeight(
      this.playerWorldX,
      this.playerWorldZ,
      this.playerWorldY
    );
    this.inWater = curSurf.inWater;

    const speed = this.crouching ? 2.6 : this.inWater ? 3.4 : 5.2;
    let fwd = 0;
    let strafe = 0;
    if (this.pressedKeys.has('w') || this.pressedKeys.has('arrowup')) fwd += 1;
    if (this.pressedKeys.has('s') || this.pressedKeys.has('arrowdown')) fwd -= 1;
    if (this.pressedKeys.has('a') || this.pressedKeys.has('arrowleft')) strafe -= 1;
    if (this.pressedKeys.has('d') || this.pressedKeys.has('arrowright')) strafe += 1;

    if (fwd !== 0 || strafe !== 0) {
      const len = Math.hypot(fwd, strafe);
      fwd /= len;
      strafe /= len;
      const forwardX = -Math.sin(this.yaw);
      const forwardZ = -Math.cos(this.yaw);
      const rightX = Math.cos(this.yaw);
      const rightZ = -Math.sin(this.yaw);

      const dx = (forwardX * fwd + rightX * strafe) * speed * dt;
      const dz = (forwardZ * fwd + rightZ * strafe) * speed * dt;

      const candX = this.playerWorldX + dx;
      const candZ = this.playerWorldZ + dz;

      // Axis-separated terrain collision with task-gate & Y<0 underworld wall checks
      const gateXBlock = this.isBlockedByTaskGate(this.playerWorldX, this.playerWorldZ, candX, this.playerWorldZ);
      if (gateXBlock) {
        const nowWarn = performance.now();
        if (nowWarn - this.lastGateWarnMs > 1200) {
          this.lastGateWarnMs = nowWarn;
          this.callbacks.onTaskGateBlocked?.(gateXBlock.districtId, gateXBlock.requirementText);
        }
      } else {
        const surfX = this.sampleWorldSurfaceHeight(candX, this.playerWorldZ, this.playerWorldY);
        const uwBlockedX = this.playerWorldY < -4.0 && this.isUnderworldSolidAt(candX, this.playerWorldZ);
        let uwRoomGateX = false;
        if (this.playerWorldY < -4.0 && this.activeLocationGateLocked) {
          const curRoom = this.underworldWorldToRoomTile(this.playerWorldX, this.playerWorldZ);
          const nextRoom = this.underworldWorldToRoomTile(candX, this.playerWorldZ);
          if (curRoom.rx !== nextRoom.rx || curRoom.rz !== nextRoom.rz) {
            uwRoomGateX = true;
            const nowWarn = performance.now();
            if (nowWarn - this.lastLocationGateWarnMs > 1200) {
              this.lastLocationGateWarnMs = nowWarn;
              this.callbacks.onLocationGateBlocked?.(this.activeLocationGateMessage);
            }
          }
        }
        if (!uwBlockedX && !uwRoomGateX && (surfX.groundY - this.playerWorldY <= 1.12 || world?.player.mode === 'creative')) {
          this.playerWorldX = candX;
        }
      }

      const gateZBlock = this.isBlockedByTaskGate(this.playerWorldX, this.playerWorldZ, this.playerWorldX, candZ);
      if (gateZBlock) {
        const nowWarn = performance.now();
        if (nowWarn - this.lastGateWarnMs > 1200) {
          this.lastGateWarnMs = nowWarn;
          this.callbacks.onTaskGateBlocked?.(gateZBlock.districtId, gateZBlock.requirementText);
        }
      } else {
        const surfZ = this.sampleWorldSurfaceHeight(this.playerWorldX, candZ, this.playerWorldY);
        const uwBlockedZ = this.playerWorldY < -4.0 && this.isUnderworldSolidAt(this.playerWorldX, candZ);
        let uwRoomGateZ = false;
        if (this.playerWorldY < -4.0 && this.activeLocationGateLocked) {
          const curRoom = this.underworldWorldToRoomTile(this.playerWorldX, this.playerWorldZ);
          const nextRoom = this.underworldWorldToRoomTile(this.playerWorldX, candZ);
          if (curRoom.rx !== nextRoom.rx || curRoom.rz !== nextRoom.rz) {
            uwRoomGateZ = true;
            const nowWarn = performance.now();
            if (nowWarn - this.lastLocationGateWarnMs > 1200) {
              this.lastLocationGateWarnMs = nowWarn;
              this.callbacks.onLocationGateBlocked?.(this.activeLocationGateMessage);
            }
          }
        }
        if (!uwBlockedZ && !uwRoomGateZ && (surfZ.groundY - this.playerWorldY <= 1.12 || world?.player.mode === 'creative')) {
          this.playerWorldZ = candZ;
        }
      }

      this.walkAnimTime += dt * (this.crouching ? 5 : 9);

      if (this.playerWorldY >= -4.0 && world && isCoreArenaXZ(Math.floor(this.playerWorldX), Math.floor(this.playerWorldZ))) {
        const cell = voxelWorldToCell(this.playerWorldX, this.playerWorldZ);
        const clampedRow = Math.max(0, Math.min(CHUNK_ROWS - 1, cell.row));
        const clampedCol = Math.max(0, Math.min(CHUNK_COLS - 1, cell.col));
        const dr = clampedRow - world.player.row;
        const dc = clampedCol - world.player.col;
        if (dr !== 0 || dc !== 0) {
          this.callbacks.onPlayerGridStep?.(dr, dc);
        }
      }
    } else {
      this.walkAnimTime = 0;
    }

    const afterSurf = this.sampleWorldSurfaceHeight(
      this.playerWorldX,
      this.playerWorldZ,
      this.playerWorldY
    );
    this.inWater = afterSurf.inWater;

    // Automatic buttonless climbing physics for ladders, hanging vines, tree trunks, and rock walls (UP & DOWN).
    // Touching the base/mid auto-climbs UP to the top ledge; approaching the top edge after cooldown auto-climbs DOWN to the floor.
    const climbHit = this.detectClimbSurfaceAtPlayer();
    const alreadyAtTop =
      climbHit !== null && !this.climbingState.isClimbing && this.playerWorldY >= climbHit.maxY - 0.25;
    const wantsUp =
      (this.climbInputOverride === 1 && !alreadyAtTop) ||
      (this.pressedKeys.has(' ') && !alreadyAtTop) ||
      (climbHit !== null && !alreadyAtTop && fwd > 0.15);
    const wantsDown =
      this.climbInputOverride === -1 ||
      this.pressedKeys.has('control') ||
      (this.climbingState.isClimbing && fwd < -0.15) ||
      (this.climbingState.isClimbing && this.crouching);
    const verticalIntent: -1 | 0 | 1 = wantsUp && !wantsDown ? 1 : wantsDown && !wantsUp ? -1 : 0;

    const climbRes = stepClimbingPhysics({
      state: this.climbingState,
      playerY: this.playerWorldY,
      playerVelY: this.playerVelY,
      groundY: afterSurf.groundY,
      dt,
      surfaceKind: climbHit?.kind ?? null,
      surfaceLabel: climbHit?.label,
      volumeId: climbHit?.volumeId,
      surfaceMinY: climbHit?.minY ?? afterSurf.groundY,
      surfaceMaxY: climbHit?.maxY ?? afterSurf.groundY,
      faceNormalX: climbHit?.faceNormalX,
      faceNormalZ: climbHit?.faceNormalZ,
      verticalIntent,
      engageRequested: verticalIntent !== 0,
      autoClimb: true,
    });

    if (climbRes.isClimbing || climbRes.toppedOut || climbRes.dismountedBottom) {
      this.playerWorldY = climbRes.nextY;
      this.playerVelY = climbRes.nextVelY;
      this.isGrounded = climbRes.isGrounded;
      if (climbRes.toppedOut && climbHit?.volume?.topPlatform) {
        const plat = climbHit.volume.topPlatform;
        this.playerWorldX = Math.max(plat.minX + 0.3, Math.min(plat.maxX - 0.3, (plat.minX + plat.maxX) * 0.5));
        this.playerWorldZ = Math.max(plat.minZ + 0.3, Math.min(plat.maxZ - 0.3, (plat.minZ + plat.maxZ) * 0.5));
      }
    } else {
      // Gravity, terrain step-up/down, and water buoyancy
      const gravity = this.inWater ? 5.5 : 18.0;
      if (this.playerWorldY < afterSurf.groundY - 0.02 && afterSurf.groundY - this.playerWorldY <= 1.15) {
        this.playerWorldY = afterSurf.groundY;
        this.playerVelY = 0;
        this.isGrounded = true;
      } else if (this.playerWorldY > afterSurf.groundY + 0.02 || this.playerVelY !== 0) {
        this.playerVelY -= gravity * dt;
        if (this.inWater && this.playerVelY < -2.2) this.playerVelY = -2.2;
        this.playerWorldY += this.playerVelY * dt;
        if (this.playerWorldY <= afterSurf.groundY) {
          this.playerWorldY = afterSurf.groundY;
          this.playerVelY = 0;
          this.isGrounded = true;
        } else {
          this.isGrounded = false;
        }
      } else {
        this.playerWorldY = afterSurf.groundY;
        this.isGrounded = true;
      }
    }

    const reportKey = `${this.climbingState.isClimbing ? 1 : 0}|${this.climbingState.climbDir}|${this.climbingState.surfaceKind ?? ''}|${this.climbingState.nearSurfaceKind ?? ''}|${this.climbingState.surfaceLabel || this.climbingState.nearSurfaceLabel}`;
    if (reportKey !== this.lastReportedClimbKey) {
      this.lastReportedClimbKey = reportKey;
      this.callbacks.onClimbStateChange?.({ ...this.climbingState });
    }

    // Render Y < 0 Underworld below as player drops past the shaft lip
    if (this.playerWorldY < -0.5) {
      this.rebuildUnderworldRoomIfNeeded(false);
    }

    // Physical Rabbit Hole OR Robot Odyssey Bedside Chute drop triggers Y < 0 Underworld mid-fall
    if (
      this.playerWorldY <= -6.0 &&
      !this.underworldAliceTriggered &&
      Math.hypot(this.playerWorldX - RABBIT_HOLE_CENTER.x, this.playerWorldZ - RABBIT_HOLE_CENTER.z) <= 3.6
    ) {
      this.underworldAliceTriggered = true;
      this.underworldEnteredTriggered = true;
      this.underworldPadCooldown = 2.0;
      this.yaw = Math.atan2(-(4.0 - this.playerWorldX), -(-2.8 - this.playerWorldZ));
      this.pitch = -0.06;
      this.callbacks.onEnterUnderworldRabbitHole?.();
      this.rebuildUnderworldRoomIfNeeded(true);
    } else if (
      this.playerWorldY <= -6.0 &&
      !this.underworldEnteredTriggered &&
      Math.hypot(this.playerWorldX - BED_HOLE_CENTER.x, this.playerWorldZ - BED_HOLE_CENTER.z) <= 3.6
    ) {
      this.underworldEnteredTriggered = true;
      this.underworldPadCooldown = 2.0;
      this.spawnBlockParticlesAtWorld(BED_HOLE_CENTER.x, -10.5, BED_HOLE_CENTER.z, '#14cfff', 14);
      this.callbacks.onEnterUnderworldBedFall?.();
      this.rebuildUnderworldRoomIfNeeded(true);
    } else if (this.playerWorldY < -4.0) {
      this.rebuildUnderworldRoomIfNeeded(false);
      // Detect stepping on Alice Flasks/Cake inside Y = -12 underworld
      const { rx, rz, tx, ty } = this.underworldWorldToRoomTile(this.playerWorldX, this.playerWorldZ);
      const roomKey = `${rx},${rz}`;
      if (roomKey !== this.lastReportedUnderworldRoomKey) {
        this.lastReportedUnderworldRoomKey = roomKey;
        this.callbacks.onUnderworldRoomEntered?.(rx, rz);
      }
      const room = getEndlessUnderworldRoom(
        rx,
        rz,
        world?.endlessSeed ?? 1337,
        this.unifiedPayload?.underworldCollectedKeys ?? [],
        Boolean(this.unifiedPayload?.odysseyWorld.aliceMode)
      );
      const tileHere = room.tiles[ty]?.[tx] ?? 'floor';
      if ((tileHere === 'drink_me' || tileHere === 'eat_me') && this.underworldPotionCooldown <= 0) {
        this.underworldPotionCooldown = 1.4;
        this.callbacks.onAliceConsumablePicked?.(tileHere);
      }
    }

    // Animate organic loot props + procedural world objects and update nearby prompt
    this.worldStations.animate(performance.now() * 0.001, dt);
    const nearStation = this.worldStations.findNearestStation(
      this.playerWorldX,
      this.playerWorldY,
      this.playerWorldZ
    );
    const stationKey = nearStation ? `${nearStation.id}|${nearStation.prompt}` : '';
    if (stationKey !== this.lastStationPromptKey) {
      this.lastStationPromptKey = stationKey;
      this.callbacks.onWorldStationPromptChange?.(
        nearStation
          ? { id: nearStation.id, prompt: nearStation.prompt, realm: nearStation.realm }
          : null
      );
    }

    // Keep sky dome centered around player
    this.skySphere.position.set(this.playerWorldX, 0, this.playerWorldZ);

    if (this.odysseyMazeLocked && this.playerWorldY >= -4.0) {
      const odSpec = UNIFIED_COMPOUNDS.robot_odyssey;
      this.playerWorldX = Math.max(odSpec.minX + 0.65, Math.min(odSpec.maxX - 0.65, this.playerWorldX));
      this.playerWorldZ = Math.max(odSpec.minZ + 0.65, Math.min(odSpec.maxZ - 0.65, this.playerWorldZ));
    }

    const compAfter = this.playerWorldY < -4.0 ? null : getUnifiedCompoundAtXZ(this.playerWorldX, this.playerWorldZ);
    const nextDistrict = compAfter?.id ?? null;
    if (nextDistrict !== this.activeDistrictId) {
      this.activeDistrictId = nextDistrict;
      if (nextDistrict) {
        this.callbacks.onDistrictChanged?.(nextDistrict);
      }
    }

    const nowMs = performance.now();
    if (
      nowMs - this.lastBiomeEmitTime > 260 &&
      (Math.hypot(this.playerWorldX - this.lastReportedX, this.playerWorldZ - this.lastReportedZ) > 0.65 ||
        this.lastBiomeEmitTime === 0)
    ) {
      this.lastBiomeEmitTime = nowMs;
      this.lastReportedX = this.playerWorldX;
      this.lastReportedZ = this.playerWorldZ;
      this.callbacks.onPlayerWorldMove?.(
        this.playerWorldX,
        this.playerWorldY,
        this.playerWorldZ,
        afterSurf.biome,
        nextDistrict
      );
    }
  }

  private stepCloudsAndParticles(dt: number) {
    for (const child of this.cloudGroup.children) {
      child.position.x += dt * 0.45;
      if (child.position.x - this.playerWorldX > 36) child.position.x = this.playerWorldX - 36;
      if (child.position.x - this.playerWorldX < -36) child.position.x = this.playerWorldX + 36;
      if (child.position.z - this.playerWorldZ > 36) child.position.z = this.playerWorldZ - 36;
      if (child.position.z - this.playerWorldZ < -36) child.position.z = this.playerWorldZ + 36;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particleGroup.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= 9.8 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      const s = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(Math.max(0.05, s));
    }
  }

  private updateCameraAndCharacters(dt: number) {
    if (this.exportedSceneActive) {
      this.applyExportedVisibilityMask();
      const sinPhi = Math.sin(this.exportedOrbitPhi);
      const cx = this.exportedOrbitTarget.x + this.exportedOrbitDist * sinPhi * Math.sin(this.exportedOrbitTheta);
      const cy = this.exportedOrbitTarget.y + this.exportedOrbitDist * Math.cos(this.exportedOrbitPhi);
      const cz = this.exportedOrbitTarget.z + this.exportedOrbitDist * sinPhi * Math.cos(this.exportedOrbitTheta);
      this.camera.fov = this.exportedCameraFov;
      this.camera.position.set(cx, cy, cz);
      this.camera.lookAt(this.exportedOrbitTarget);
      this.camera.updateProjectionMatrix();
      return;
    }
    const inUnderworld = this.playerWorldY < -4.0;
    this.chunkGroup.visible = !inUnderworld;
    this.compoundsGroup.visible = !inUnderworld;
    this.surroundingsGroup.visible = !inUnderworld;
    this.gateBarriersGroup.visible = !inUnderworld;
    if (this.relicGroup) this.relicGroup.root.visible = !inUnderworld;
    if (this.relicV56Group) this.relicV56Group.root.visible = !inUnderworld;
    if (this.merchantsGroup) this.merchantsGroup.root.visible = !inUnderworld;
    this.cloudGroup.visible = !inUnderworld;
    this.entitiesGroup.visible = !inUnderworld;
    this.lampWallGroup.visible = !inUnderworld;

    if (inUnderworld) {
      const aliceMode = Boolean(this.unifiedPayload?.odysseyWorld.aliceMode);
      const uwBg = aliceMode ? 0x161233 : 0x050a18;
      if (this.scene.background instanceof THREE.Color) {
        this.scene.background.setHex(uwBg);
      }
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.setHex(uwBg);
        this.scene.fog.near = 14;
        this.scene.fog.far = 36;
      }
      this.underworldFillLight.position.set(this.playerWorldX, this.playerWorldY + 4.8, this.playerWorldZ);
      this.underworldFillLight.intensity = 2.8;
      if (this.cameraMode === 'fpv' && !this.climbingState.isClimbing) {
        const eyeY = this.playerWorldY + 1.55 * Math.min(1.25, Math.max(0.75, this.aliceSizeScale));
        const fx = -Math.sin(this.yaw) * Math.cos(this.pitch);
        const fy = Math.sin(this.pitch);
        const fz = -Math.cos(this.yaw) * Math.cos(this.pitch);
        this.camera.position.set(this.playerWorldX, eyeY, this.playerWorldZ);
        this.camera.lookAt(this.playerWorldX + fx * 6, eyeY + fy * 6, this.playerWorldZ + fz * 6);
      } else {
        const dist = 5.2;
        const camX = this.playerWorldX + Math.sin(this.yaw) * dist;
        const camZ = this.playerWorldZ + Math.cos(this.yaw) * dist;
        const camY = Math.min(-4.6, this.playerWorldY + 3.2);
        this.camera.position.set(camX, camY, camZ);
        this.camera.lookAt(this.playerWorldX, this.playerWorldY + 1.15, this.playerWorldZ);
      }
    } else {
      this.underworldFillLight.intensity = 0;
      if (this.scene.background instanceof THREE.Color) {
        this.scene.background.copy(this.skyMat.color);
      }
      const pose = computeMinecraftCameraPose(
        this.cameraMode,
        this.playerWorldX,
        this.playerWorldY,
        this.playerWorldZ,
        this.yaw,
        this.pitch,
        this.crouching,
        this.orbitDist
      );
      this.camera.position.set(pose.position[0], pose.position[1], pose.position[2]);
      this.camera.lookAt(pose.target[0], pose.target[1], pose.target[2]);
    }

    // Auto third-person showcase camera while climbing so the player's body, arms, and legs are always clearly visible even from FPV
    const isClimbingNow = this.climbingState.isClimbing;
    if (isClimbingNow && (this.cameraMode === 'fpv' || this.cameraMode === 'third_person')) {
      let nx = this.climbingState.climbFaceNormalX;
      let nz = this.climbingState.climbFaceNormalZ;
      const nLen = Math.hypot(nx, nz);
      if (nLen > 0.001) {
        nx /= nLen;
        nz /= nLen;
      } else {
        nx = Math.sin(this.yaw);
        nz = Math.cos(this.yaw);
      }
      // Sideways offset along the wall tangent gives a crisp 3/4 view of hands gripping rungs/holds/vines
      const tx = -nz;
      const tz = nx;
      const desired = new THREE.Vector3(
        this.playerWorldX + nx * 4.5 + tx * 2.3,
        inUnderworld ? Math.min(-4.6, this.playerWorldY + 2.35) : this.playerWorldY + 2.45,
        this.playerWorldZ + nz * 4.5 + tz * 2.3
      );
      if (!this.climbCamPos) {
        this.climbCamPos = desired.clone();
      } else {
        this.climbCamPos.lerp(desired, Math.min(1, dt * 8.0));
      }
      this.camera.position.copy(this.climbCamPos);
      this.camera.lookAt(this.playerWorldX, this.playerWorldY + 1.15, this.playerWorldZ);
    } else {
      this.climbCamPos = null;
    }

    // First-person held hand bob & swing (hidden while climbing so third-person body animation takes center stage)
    const curDist = inUnderworld ? null : getUnifiedCompoundAtXZ(this.playerWorldX, this.playerWorldZ)?.id;
    const hideHand =
      inUnderworld ||
      isClimbingNow ||
      curDist === 'robot_odyssey' ||
      curDist === 'roblox_island' ||
      curDist === 'worcester_campus' ||
      curDist === 'relic_roads' ||
      curDist === 'relic_roads_v56' ||
      curDist === 'merchants_journey';
    const widenFog =
      curDist === 'relic_roads' ||
      curDist === 'relic_roads_v56' ||
      curDist === 'merchants_journey';
    if (!inUnderworld && this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.copy(this.skyMat.color);
      const targetNear = widenFog ? (this.isSoftwareGl ? 38 : 48) : (this.isSoftwareGl ? 28 : 36);
      const targetFar = widenFog ? (this.isSoftwareGl ? 78 : 106) : (this.isSoftwareGl ? 54 : 74);
      this.scene.fog.near += (targetNear - this.scene.fog.near) * Math.min(1, dt * 6);
      this.scene.fog.far += (targetFar - this.scene.fog.far) * Math.min(1, dt * 6);
    }
    this.fpvHandGroup.visible = this.cameraMode === 'fpv' && !hideHand;
    this.fpvShieldMesh.visible = Boolean(this.currentWorld?.survival.shieldEquipped) && this.cameraMode === 'fpv' && !hideHand;
    if (this.swingTime > 0) this.swingTime = Math.max(0, this.swingTime - dt * 5);
    const swingAngle = Math.sin(this.swingTime * Math.PI) * 0.9;
    const bobX = this.walkAnimTime > 0 ? Math.sin(this.walkAnimTime) * 0.025 : 0;
    const bobY = this.walkAnimTime > 0 ? Math.abs(Math.cos(this.walkAnimTime)) * 0.025 : 0;
    this.fpvHandGroup.position.set(0.28 + bobX, -0.22 + bobY, -0.44);
    this.fpvHandGroup.rotation.set(0.18 - swingAngle, -0.52 - swingAngle * 0.3, 0.12);

    // Steve 3rd-person / orbit character (ALWAYS visible while climbing so the player can watch the climb!)
    this.steveGroup.visible = this.cameraMode !== 'fpv' || isClimbingNow;
    this.steveGroup.scale.setScalar(this.aliceSizeScale);

    if (isClimbingNow) {
      const kin = evaluateReactiveKinematics({
        phaseRad: this.climbingState.climbAnimTime,
        speedNorm: 1,
        isClimbing: true,
        climbDir: this.climbingState.climbDir || 1,
      });
      const sway = Math.cos(this.climbingState.climbAnimTime);
      // Orient Steve directly into the climbable surface normal (local forward = -Z)
      const nx = this.climbingState.climbFaceNormalX;
      const nz = this.climbingState.climbFaceNormalZ;
      const climbYaw = Math.hypot(nx, nz) > 0.001 ? Math.atan2(nx, nz) : this.yaw;

      this.steveGroup.position.set(
        this.playerWorldX + sway * 0.04,
        this.playerWorldY + kin.bobY,
        this.playerWorldZ
      );
      this.steveGroup.rotation.order = 'YXZ';
      this.steveGroup.rotation.y = climbYaw + kin.torsoTwistY;
      this.steveGroup.rotation.x = kin.torsoLeanX; // lean chest forward toward rungs / wall / trunk / vines

      // Positive rotation.x swings hanging limbs (-Y) FORWARD (-Z) and UP (+Y) around shoulder/hip pivots!
      const armHalf = 0.35;
      const shoulderY = 1.40;
      this.steveLeftArm.rotation.x = kin.leftArmRx;
      this.steveLeftArm.position.set(-0.37, shoulderY - armHalf * Math.cos(kin.leftArmRx), -armHalf * Math.sin(kin.leftArmRx));
      this.steveRightArm.rotation.x = kin.rightArmRx;
      this.steveRightArm.position.set(0.37, shoulderY - armHalf * Math.cos(kin.rightArmRx), -armHalf * Math.sin(kin.rightArmRx));

      const legHalf = 0.36;
      const hipY = 0.72;
      this.steveLeftLeg.rotation.x = kin.leftLegRx;
      this.steveLeftLeg.position.set(-0.13, hipY - legHalf * Math.cos(kin.leftLegRx), -legHalf * Math.sin(kin.leftLegRx));
      this.steveRightLeg.rotation.x = kin.rightLegRx;
      this.steveRightLeg.position.set(0.13, hipY - legHalf * Math.cos(kin.rightLegRx), -legHalf * Math.sin(kin.rightLegRx));

      this.steveHead.rotation.x = kin.headPitchX;
      this.steveHead.rotation.y = kin.headCounterY;
    } else {
      const kin = evaluateReactiveKinematics({
        phaseRad: this.walkAnimTime > 0 ? this.walkAnimTime : this.wonderlandAnimClock * 2.2,
        speedNorm: this.walkAnimTime > 0 ? 1 : 0,
      });
      this.steveGroup.position.set(
        this.playerWorldX,
        this.playerWorldY - (this.crouching ? 0.14 : 0) + kin.bobY,
        this.playerWorldZ
      );
      this.steveGroup.rotation.order = 'YXZ';
      this.steveGroup.rotation.y = this.yaw + kin.torsoTwistY;
      this.steveGroup.rotation.x = kin.torsoLeanX;

      // Restore default centered limb anchors
      this.steveLeftLeg.position.set(-0.13, 0.36, 0);
      this.steveRightLeg.position.set(0.13, 0.36, 0);
      this.steveLeftArm.position.set(-0.37, 1.08, 0);
      this.steveRightArm.position.set(0.37, 1.08, 0);

      this.steveLeftLeg.rotation.x = kin.leftLegRx;
      this.steveRightLeg.rotation.x = kin.rightLegRx;
      this.steveLeftArm.rotation.x = kin.leftArmRx;
      this.steveRightArm.rotation.x = kin.rightArmRx - swingAngle * 1.1;
      this.steveHead.rotation.x = -this.pitch * 0.55 + kin.headPitchX;
      this.steveHead.rotation.y = kin.headCounterY;
    }
  }

  private updateTargetRaycast() {
    const world = this.currentWorld;
    if (!world) {
      this.targetOutline.visible = false;
      this.hoveredVoxel = null;
      return;
    }

    const useCenter = document.pointerLockElement === this.renderer.domElement || this.cameraMode === 'fpv';
    const ndc = useCenter ? new THREE.Vector2(0, 0) : this.pointerNdc;
    this.raycaster.setFromCamera(ndc, this.camera);

    const meshPool = [
      ...this.mobHitMeshes,
      ...this.livingActorHitMeshes,
      ...this.compoundTargets,
      ...this.underworldTargets,
      ...(this.relicGroup ? this.relicGroup.hitTargets : []),
      ...(this.relicV56Group ? this.relicV56Group.hitTargets : []),
      ...(this.merchantsGroup ? this.merchantsGroup.hitTargets : []),
      this.worldStations.root,
      ...this.interactiveTargets,
    ];
    const meshHits = meshPool.length > 0 ? this.raycaster.intersectObjects(meshPool, true) : [];
    const closestMeshHit = meshHits.length > 0 && meshHits[0].distance <= 24 ? meshHits[0] : null;

    this.rayOriginScratch.copy(this.raycaster.ray.origin);
    this.rayDirScratch.copy(this.raycaster.ray.direction);
    const endlessHit = raycastEndlessVoxels(
      world.endlessSeed,
      world.endlessDeltas,
      this.rayOriginScratch.x,
      this.rayOriginScratch.y,
      this.rayOriginScratch.z,
      this.rayDirScratch.x,
      this.rayDirScratch.y,
      this.rayDirScratch.z,
      14
    );

    const useEndless =
      endlessHit !== null &&
      (!closestMeshHit || endlessHit.distance < closestMeshHit.distance - 0.08) &&
      !isAnyCompoundPadXZ(endlessHit.wx, endlessHit.wz);

    if (useEndless && endlessHit) {
      this.targetOutline.position.set(
        endlessHit.wx + 0.5,
        endlessHit.wy + 0.5,
        endlessHit.wz + 0.5
      );
      this.targetOutline.scale.set(1.01, 1.01, 1.01);
      this.targetOutline.visible = true;

      const targetInfo: MinecraftTargetedVoxel = {
        row: Math.floor(endlessHit.wz + 3),
        col: Math.floor(endlessHit.wx + 5),
        base: endlessHit.voxel,
        top: 'none',
        ore: endlessHit.voxel,
        endlessPos: {
          wx: endlessHit.wx,
          wy: endlessHit.wy,
          wz: endlessHit.wz,
          voxel: endlessHit.voxel,
          normal: endlessHit.normal,
        },
        wirePower: 0,
        mechanismActive: false,
        repeaterLocked: false,
        containerFill: 0,
        hitY: endlessHit.wy + 0.5,
        isBaseHit: true,
      };
      const prev = this.hoveredVoxel;
      if (
        !prev ||
        !prev.endlessPos ||
        prev.endlessPos.wx !== endlessHit.wx ||
        prev.endlessPos.wy !== endlessHit.wy ||
        prev.endlessPos.wz !== endlessHit.wz ||
        prev.endlessPos.voxel !== endlessHit.voxel
      ) {
        this.hoveredVoxel = targetInfo;
        this.callbacks.onHoverVoxelChange?.(targetInfo);
      }
      return;
    }

    if (!closestMeshHit) {
      this.targetOutline.visible = false;
      if (this.hoveredVoxel !== null) {
        this.hoveredVoxel = null;
        this.callbacks.onHoverVoxelChange?.(null);
      }
      return;
    }

    let hitObj: THREE.Object3D | null = closestMeshHit.object;
    while (
      hitObj &&
      hitObj.userData?.voxelCoord === undefined &&
      hitObj.userData?.odysseyRobotId === undefined &&
      hitObj.userData?.robloxPartId === undefined &&
      hitObj.userData?.worcesterInteractableId === undefined &&
      hitObj.userData?.relicInteractId === undefined &&
      hitObj.userData?.relicEnemyId === undefined &&
      hitObj.userData?.relicV56InteractId === undefined &&
      hitObj.userData?.relicV56EnemyId === undefined &&
      hitObj.userData?.merchantsInteractId === undefined &&
      hitObj.userData?.merchantsEnemyId === undefined &&
      hitObj.userData?.crossRealmDistrictId === undefined &&
      hitObj.userData?.underworldAction === undefined &&
      hitObj.userData?.wonderlandCharId === undefined &&
      hitObj.userData?.underworldSentryIndex === undefined &&
      hitObj.userData?.livingActorId === undefined &&
      hitObj.userData?.worldStationId === undefined &&
      hitObj.userData?.row === undefined
    ) {
      hitObj = hitObj.parent;
    }
    const ud = (hitObj?.userData ?? closestMeshHit.object.userData) as {
      row: number;
      col: number;
      isBaseHit: boolean;
      isCeilingHit?: boolean;
      hitLevel?: number;
      cell?: SimulatedCellState;
      meta?: MinecraftCellMeta;
      entityKind?: string;
      mobId?: string;
      voxelCoord?: [number, number, number];
      odysseyRobotId?: RobotId;
      robloxPartId?: string;
      worcesterInteractableId?: string;
      relicInteractId?: string;
      relicEnemyId?: string;
      relicV56InteractId?: string;
      relicV56EnemyId?: string;
      merchantsInteractId?: string;
      merchantsEnemyId?: string;
      crossRealmDistrictId?: UnifiedDistrictId;
      underworldAction?: 'exit_surface' | 'drink_me' | 'eat_me' | 'bed_fall';
      wonderlandCharId?: WonderlandCharacterId;
      underworldSentryIndex?: number;
      livingActorId?: string;
      worldStationId?: string;
      compoundLabel?: string;
    };

    if (ud.worldStationId) {
      const st = this.worldStations.getStationById(ud.worldStationId);
      if (st) {
        this.targetOutline.position.set(st.x, st.y + 0.65, st.z);
        this.targetOutline.scale.set(1.25, 1.25, 1.25);
        this.targetOutline.visible = true;
        const targetInfo: MinecraftTargetedVoxel = {
          row: 0,
          col: 0,
          base: st.kind,
          top: st.kind,
          ore: 'none',
          worldStationId: st.id,
          compoundLabel: st.prompt,
          wirePower: 0,
          mechanismActive: true,
          repeaterLocked: false,
          containerFill: 0,
          hitY: st.y + 0.65,
          isBaseHit: false,
        };
        this.hoveredVoxel = targetInfo;
        this.callbacks.onHoverVoxelChange?.(targetInfo);
        return;
      }
    }

    if (ud.voxelCoord) {
      const [vx, vy, vz] = ud.voxelCoord;
      const vSpec = UNIFIED_COMPOUNDS.volumetric_lab;
      this.targetOutline.position.set(vSpec.originX + vx + 0.5, vSpec.originY + vy + 0.5, vSpec.originZ + vz + 0.5);
      this.targetOutline.scale.set(1.03, 1.03, 1.03);
      this.targetOutline.visible = true;
      const vb = this.unifiedPayload?.voxelWorld ? getBlock(this.unifiedPayload.voxelWorld, vx, vy, vz) : null;
      const targetInfo: MinecraftTargetedVoxel = {
        row: vz,
        col: vx,
        base: vb?.type ?? 'voxel',
        top: vb?.type ?? 'none',
        ore: 'none',
        voxelCoord: [vx, vy, vz],
        compoundLabel: ud.compoundLabel ?? (vb ? BLOCK_CATALOG[vb.type].shortLabel : 'Volumetric'),
        wirePower: vb?.wirePower ?? vb?.outputPower ?? 0,
        mechanismActive: Boolean(vb?.isPowered || vb?.bulbLit || vb?.pistonExtended),
        repeaterLocked: Boolean(vb?.repeaterLocked),
        containerFill: 0,
        hitY: vSpec.originY + vy + 0.5,
        isBaseHit: false,
      };
      this.hoveredVoxel = targetInfo;
      this.callbacks.onHoverVoxelChange?.(targetInfo);
      return;
    }

    if (ud.odysseyRobotId) {
      const p = closestMeshHit.object.getWorldPosition(this.rayOriginScratch);
      this.targetOutline.position.set(p.x, p.y, p.z);
      this.targetOutline.scale.set(1.15, 1.15, 1.15);
      this.targetOutline.visible = true;
      const targetInfo: MinecraftTargetedVoxel = {
        row: 0,
        col: 0,
        base: 'odyssey_bot',
        top: ud.odysseyRobotId,
        ore: 'none',
        odysseyRobotId: ud.odysseyRobotId,
        compoundLabel: `Robot Odyssey: ${ud.odysseyRobotId}`,
        wirePower: 0,
        mechanismActive: true,
        repeaterLocked: false,
        containerFill: 0,
        hitY: p.y,
        isBaseHit: false,
      };
      this.hoveredVoxel = targetInfo;
      this.callbacks.onHoverVoxelChange?.(targetInfo);
      return;
    }

    if (ud.robloxPartId) {
      const p = closestMeshHit.object.getWorldPosition(this.rayOriginScratch);
      this.targetOutline.position.set(p.x, p.y, p.z);
      this.targetOutline.scale.set(1.1, 1.1, 1.1);
      this.targetOutline.visible = true;
      const targetInfo: MinecraftTargetedVoxel = {
        row: 0,
        col: 0,
        base: 'roblox_part',
        top: ud.robloxPartId,
        ore: 'none',
        robloxPartId: ud.robloxPartId,
        compoundLabel: ud.compoundLabel ?? `Roblox ${ud.robloxPartId}`,
        wirePower: 0,
        mechanismActive: false,
        repeaterLocked: false,
        containerFill: 0,
        hitY: p.y,
        isBaseHit: false,
      };
      this.hoveredVoxel = targetInfo;
      this.callbacks.onHoverVoxelChange?.(targetInfo);
      return;
    }

    if (ud.worcesterInteractableId) {
      const p = closestMeshHit.object.getWorldPosition(this.rayOriginScratch);
      this.targetOutline.position.set(p.x, p.y, p.z);
      this.targetOutline.scale.set(0.95, 0.95, 0.95);
      this.targetOutline.visible = true;
      const targetInfo: MinecraftTargetedVoxel = {
        row: 0,
        col: 0,
        base: 'worcester_ctrl',
        top: ud.worcesterInteractableId,
        ore: 'none',
        worcesterInteractableId: ud.worcesterInteractableId,
        compoundLabel: ud.compoundLabel ?? `Worcester SCADA: ${ud.worcesterInteractableId}`,
        wirePower: 0,
        mechanismActive: true,
        repeaterLocked: false,
        containerFill: 0,
        hitY: p.y,
        isBaseHit: false,
      };
      this.hoveredVoxel = targetInfo;
      this.callbacks.onHoverVoxelChange?.(targetInfo);
      return;
    }

    if (ud.relicInteractId || ud.relicEnemyId) {
      const p = closestMeshHit.object.getWorldPosition(this.rayOriginScratch);
      this.targetOutline.position.set(p.x, p.y, p.z);
      this.targetOutline.scale.set(0.95, 1.25, 0.95);
      this.targetOutline.visible = true;
      const targetInfo: MinecraftTargetedVoxel = {
        row: 0,
        col: 0,
        base: ud.relicEnemyId ? 'relic_enemy' : 'relic_interact',
        top: ud.relicEnemyId ?? ud.relicInteractId ?? '',
        ore: 'none',
        relicInteractId: ud.relicInteractId,
        relicEnemyId: ud.relicEnemyId,
        compoundLabel: ud.compoundLabel ?? 'Relic Roads',
        wirePower: 0,
        mechanismActive: true,
        repeaterLocked: false,
        containerFill: 0,
        hitY: p.y,
        isBaseHit: false,
      };
      this.hoveredVoxel = targetInfo;
      this.callbacks.onHoverVoxelChange?.(targetInfo);
      return;
    }

    if (ud.relicV56InteractId || ud.relicV56EnemyId) {
      const p = closestMeshHit.object.getWorldPosition(this.rayOriginScratch);
      this.targetOutline.position.set(p.x, p.y, p.z);
      this.targetOutline.scale.set(1.0, 1.3, 1.0);
      this.targetOutline.visible = true;
      const targetInfo: MinecraftTargetedVoxel = {
        row: 0,
        col: 0,
        base: ud.relicV56EnemyId ? 'relic_v56_enemy' : 'relic_v56_interact',
        top: ud.relicV56EnemyId ?? ud.relicV56InteractId ?? '',
        ore: 'none',
        relicV56InteractId: ud.relicV56InteractId,
        relicV56EnemyId: ud.relicV56EnemyId,
        compoundLabel: ud.compoundLabel ?? 'Relic Roads v56',
        wirePower: 0,
        mechanismActive: true,
        repeaterLocked: false,
        containerFill: 0,
        hitY: p.y,
        isBaseHit: false,
      };
      this.hoveredVoxel = targetInfo;
      this.callbacks.onHoverVoxelChange?.(targetInfo);
      return;
    }

    if (ud.merchantsInteractId || ud.merchantsEnemyId) {
      const p = closestMeshHit.object.getWorldPosition(this.rayOriginScratch);
      this.targetOutline.position.set(p.x, p.y, p.z);
      this.targetOutline.scale.set(1.0, 1.3, 1.0);
      this.targetOutline.visible = true;
      const targetInfo: MinecraftTargetedVoxel = {
        row: 0,
        col: 0,
        base: ud.merchantsEnemyId ? 'merchants_enemy' : 'merchants_interact',
        top: ud.merchantsEnemyId ?? ud.merchantsInteractId ?? '',
        ore: 'none',
        merchantsInteractId: ud.merchantsInteractId,
        merchantsEnemyId: ud.merchantsEnemyId,
        compoundLabel: ud.compoundLabel ?? "Merchant's Journey",
        wirePower: 0,
        mechanismActive: true,
        repeaterLocked: false,
        containerFill: 0,
        hitY: p.y,
        isBaseHit: false,
      };
      this.hoveredVoxel = targetInfo;
      this.callbacks.onHoverVoxelChange?.(targetInfo);
      return;
    }

    if (ud.underworldAction) {
      const p = closestMeshHit.object.getWorldPosition(this.rayOriginScratch);
      this.targetOutline.position.set(p.x, p.y, p.z);
      this.targetOutline.scale.set(0.95, 0.95, 0.95);
      this.targetOutline.visible = true;
      const targetInfo: MinecraftTargetedVoxel = {
        row: 0,
        col: 0,
        base: 'underworld_prop',
        top: ud.underworldAction,
        ore: 'none',
        underworldAction: ud.underworldAction,
        compoundLabel: ud.compoundLabel ?? ud.underworldAction,
        wirePower: 0,
        mechanismActive: true,
        repeaterLocked: false,
        containerFill: 0,
        hitY: p.y,
        isBaseHit: false,
      };
      this.hoveredVoxel = targetInfo;
      this.callbacks.onHoverVoxelChange?.(targetInfo);
      return;
    }

    if (ud.crossRealmDistrictId) {
      const p = closestMeshHit.object.getWorldPosition(this.rayOriginScratch);
      this.targetOutline.position.set(p.x, p.y, p.z);
      this.targetOutline.scale.set(1.3, 1.8, 1.1);
      this.targetOutline.visible = true;
      const targetInfo: MinecraftTargetedVoxel = {
        row: 0,
        col: 0,
        base: 'cross_realm_portal',
        top: ud.crossRealmDistrictId,
        ore: 'none',
        crossRealmDistrictId: ud.crossRealmDistrictId,
        compoundLabel: ud.compoundLabel ?? `Physical Road -> ${ud.crossRealmDistrictId}`,
        wirePower: 0,
        mechanismActive: true,
        repeaterLocked: false,
        containerFill: 0,
        hitY: p.y,
        isBaseHit: false,
      };
      this.hoveredVoxel = targetInfo;
      this.callbacks.onHoverVoxelChange?.(targetInfo);
      return;
    }

    if (ud.wonderlandCharId) {
      const p = closestMeshHit.object.getWorldPosition(this.rayOriginScratch);
      this.targetOutline.visible = false;
      const spec = getWonderlandCharacterById(ud.wonderlandCharId);
      const targetInfo: MinecraftTargetedVoxel = {
        row: 0,
        col: 0,
        base: 'wonderland_character',
        top: spec.name,
        ore: 'none',
        wonderlandCharId: ud.wonderlandCharId,
        compoundLabel: ud.compoundLabel ?? `${spec.name} — Bump / Click / [E] to Talk`,
        wirePower: 0,
        mechanismActive: true,
        repeaterLocked: false,
        containerFill: 0,
        hitY: p.y,
        isBaseHit: false,
      };
      this.hoveredVoxel = targetInfo;
      this.callbacks.onHoverVoxelChange?.(targetInfo);
      return;
    }

    if (ud.livingActorId) {
      const p = closestMeshHit.object.getWorldPosition(this.rayOriginScratch);
      this.targetOutline.visible = false;
      const targetInfo: MinecraftTargetedVoxel = {
        row: 0,
        col: 0,
        base: 'living_actor',
        top: ud.livingActorId,
        ore: 'none',
        livingActorId: ud.livingActorId,
        compoundLabel: ud.compoundLabel ?? 'Living Actor — Click to Fight / Right-Click to Talk',
        wirePower: 0,
        mechanismActive: true,
        repeaterLocked: false,
        containerFill: 0,
        hitY: p.y,
        isBaseHit: false,
      };
      this.hoveredVoxel = targetInfo;
      this.callbacks.onHoverVoxelChange?.(targetInfo);
      return;
    }

    if (ud.underworldSentryIndex !== undefined) {
      const p = closestMeshHit.object.getWorldPosition(this.rayOriginScratch);
      this.targetOutline.visible = false;
      const targetInfo: MinecraftTargetedVoxel = {
        row: 0,
        col: 0,
        base: 'underworld_sentry',
        top: `SENTRY-${ud.underworldSentryIndex + 1}`,
        ore: 'none',
        underworldSentryIndex: ud.underworldSentryIndex,
        compoundLabel: ud.compoundLabel ?? `Underworld Sentry-${ud.underworldSentryIndex + 1} — Click / [E] to Talk`,
        wirePower: 0,
        mechanismActive: true,
        repeaterLocked: false,
        containerFill: 0,
        hitY: p.y,
        isBaseHit: false,
      };
      this.hoveredVoxel = targetInfo;
      this.callbacks.onHoverVoxelChange?.(targetInfo);
      return;
    }

    if (ud.mobId) {
      const ent = world.survival.entities.find((e) => e.id === ud.mobId);
      const isOverworldWhiteRabbit = ud.mobId === 'npc_white_rabbit';
      const ex = ent?.x ?? ud.col - 4.5;
      const ey = ent?.y ?? 1.0;
      const ez = ent?.z ?? ud.row - 2.5;
      this.targetOutline.position.set(ex, ey + 0.55, ez);
      this.targetOutline.scale.set(0.92, 1.1, 0.92);
      this.targetOutline.visible = true;

      const targetInfo: MinecraftTargetedVoxel = {
        row: ud.row,
        col: ud.col,
        base: isOverworldWhiteRabbit ? 'wonderland_character' : 'mob',
        top: isOverworldWhiteRabbit ? 'white_rabbit' : 'none',
        ore: 'none',
        entityKind: ud.entityKind,
        mobId: ud.mobId,
        wonderlandCharId: isOverworldWhiteRabbit ? 'white_rabbit' : undefined,
        compoundLabel: isOverworldWhiteRabbit ? 'The White Rabbit (Wonderland 1865) — Click / [E] to Speak' : undefined,
        wirePower: 0,
        mechanismActive: false,
        repeaterLocked: false,
        containerFill: 0,
        hitY: ey + 0.55,
        isBaseHit: false,
      };
      const prev = this.hoveredVoxel;
      if (!prev || prev.mobId !== ud.mobId) {
        this.hoveredVoxel = targetInfo;
        this.callbacks.onHoverVoxelChange?.(targetInfo);
      }
      return;
    }

    const cell = world.lastSimResult.cells[ud.row]?.[ud.col] ?? ud.cell;
    if (!cell) return;

    const { x, z } = gridCellToWorld(ud.row, ud.col);
    const elev = cell.elevation ?? 0;
    const baseTopY = cell.base === 'air' ? 0 : 1.0 + elev;
    const hScale = ud.isCeilingHit
      ? cell.ceilingBlock === 'slab'
        ? 0.5
        : 1.0
      : ud.isBaseHit
        ? cell.base === 'slab' && (ud.hitLevel ?? elev) === elev
          ? 0.5
          : 1.0
        : cell.top === 'door'
          ? 2.0
          : cell.top === 'wire' || cell.top === 'pressure_plate' || cell.top === 'powered_rail'
            ? 0.25
            : 1.0;
    const yCenter = ud.isCeilingHit
      ? baseTopY + (cell.ceilingBlock === 'slab' ? 1.25 : 1.5)
      : ud.isBaseHit
        ? (hScale === 0.5 ? 0.25 : 0.5) + (ud.hitLevel ?? elev)
        : baseTopY + hScale / 2;

    this.targetOutline.position.set(x, yCenter, z);
    this.targetOutline.scale.set(1.01, hScale, 1.01);
    this.targetOutline.visible = true;

    const targetInfo: MinecraftTargetedVoxel = {
      row: ud.row,
      col: ud.col,
      base: cell.base,
      top: cell.top,
      ore: ud.meta?.ore ?? 'none',
      faceOrientation: ud.meta?.faceOrientation ?? 'normal',
      surfaceOverlay: ud.meta?.surfaceOverlay ?? 'none',
      entityKind: ud.entityKind,
      wirePower: cell.wirePower,
      mechanismActive: cell.mechanismActive,
      repeaterLocked: Boolean(ud.meta?.repeaterLocked),
      containerFill: cell.containerFill,
      hitY: yCenter,
      isBaseHit: ud.isBaseHit,
      isCeilingHit: Boolean(ud.isCeilingHit),
      elevation: elev,
      ceilingBlock: cell.ceilingBlock ?? 'none',
      overheadWire: Boolean(cell.overheadWire),
      wireShape: cell.wireConnections?.shape,
      cutDirs: cell.wireConnections?.cutDirs,
      feedbackLoop: Boolean(cell.feedbackLoop),
      dir: cell.dir,
      chargeStrength: cell.chargeStrength,
      baseChargedStrength: cell.baseChargedStrength,
      isPowered: cell.isPowered,
      isActivated: cell.isActivated,
      isOCB: cell.isOCB,
    };
    const prev = this.hoveredVoxel;
    if (
      !prev ||
      prev.endlessPos ||
      prev.mobId ||
      prev.voxelCoord ||
      prev.odysseyRobotId ||
      prev.robloxPartId ||
      prev.worcesterInteractableId ||
      prev.relicInteractId ||
      prev.relicEnemyId ||
      prev.merchantsInteractId ||
      prev.merchantsEnemyId ||
      prev.wonderlandCharId ||
      prev.underworldAction ||
      prev.row !== targetInfo.row ||
      prev.col !== targetInfo.col ||
      prev.base !== targetInfo.base ||
      prev.top !== targetInfo.top ||
      prev.ore !== targetInfo.ore ||
      prev.faceOrientation !== targetInfo.faceOrientation ||
      prev.surfaceOverlay !== targetInfo.surfaceOverlay ||
      prev.entityKind !== targetInfo.entityKind ||
      prev.wirePower !== targetInfo.wirePower ||
      prev.mechanismActive !== targetInfo.mechanismActive ||
      prev.elevation !== targetInfo.elevation ||
      prev.ceilingBlock !== targetInfo.ceilingBlock ||
      prev.overheadWire !== targetInfo.overheadWire ||
      prev.wireShape !== targetInfo.wireShape ||
      prev.feedbackLoop !== targetInfo.feedbackLoop ||
      prev.dir !== targetInfo.dir ||
      prev.chargeStrength !== targetInfo.chargeStrength ||
      prev.baseChargedStrength !== targetInfo.baseChargedStrength ||
      prev.isPowered !== targetInfo.isPowered ||
      prev.isActivated !== targetInfo.isActivated
    ) {
      this.hoveredVoxel = targetInfo;
      this.callbacks.onHoverVoxelChange?.(targetInfo);
    }
  }

  public getTargetedVoxel(): MinecraftTargetedVoxel | null {
    return this.hoveredVoxel;
  }

  public rotateTargetedVoxel(target = this.hoveredVoxel): boolean {
    const world = this.currentWorld;
    if (!world || !target || target.endlessPos || target.mobId) return false;
    this.swingTime = 1.0;
    this.callbacks.onRotateVoxel?.(target.row, target.col);
    return true;
  }

  public adjustTargetedElevation(delta: 1 | -1, target = this.hoveredVoxel): boolean {
    const world = this.currentWorld;
    if (!world || !target || target.endlessPos || target.mobId) return false;
    this.swingTime = 1.0;
    this.callbacks.onAdjustElevation?.(target.row, target.col, delta);
    return true;
  }

  public executePrimaryActionOnTarget(target = this.hoveredVoxel): boolean {
    const world = this.currentWorld;
    if (!target || !world) return false;
    this.swingTime = 1.0;

    if (target.voxelCoord) {
      const [vx, vy, vz] = target.voxelCoord;
      this.callbacks.onVoxelSelect?.(vx, vy, vz);
      this.callbacks.onVoxelInteract?.(vx, vy, vz);
      return true;
    }

    if (target.odysseyRobotId) {
      this.callbacks.onSelectOdysseyRobot?.(target.odysseyRobotId);
      return true;
    }

    if (target.robloxPartId) {
      this.callbacks.onSelectRobloxPart?.(target.robloxPartId);
      return true;
    }

    if (target.worcesterInteractableId) {
      this.callbacks.onSelectWorcesterInteractable?.(target.worcesterInteractableId);
      return true;
    }

    if (target.relicEnemyId) {
      this.callbacks.onRelicAttackEnemy?.(target.relicEnemyId);
      return true;
    }

    if (target.relicInteractId) {
      this.callbacks.onRelicInteract?.(target.relicInteractId);
      return true;
    }

    if (target.relicV56EnemyId) {
      this.callbacks.onRelicV56AttackEnemy?.(target.relicV56EnemyId);
      return true;
    }

    if (target.relicV56InteractId) {
      this.callbacks.onRelicV56Interact?.(target.relicV56InteractId);
      return true;
    }

    if (target.merchantsEnemyId) {
      this.callbacks.onMerchantsAttackEnemy?.(target.merchantsEnemyId);
      return true;
    }

    if (target.merchantsInteractId) {
      this.callbacks.onMerchantsInteract?.(target.merchantsInteractId);
      return true;
    }

    if (target.underworldAction) {
      if (target.underworldAction === 'exit_surface') {
        this.exitUnderworldToSurface();
      } else if (target.underworldAction === 'bed_fall') {
        this.enterUnderworldFromBedFall();
      } else {
        this.callbacks.onAliceConsumablePicked?.(target.underworldAction);
      }
      return true;
    }

    if (target.crossRealmDistrictId) {
      const g = this.unifiedPayload?.districtGates?.[target.crossRealmDistrictId];
      const msg = g
        ? g.unlocked
          ? `${target.compoundLabel ?? g.districtId}: Gate OPEN — walk physically along the road!`
          : g.requirementText
        : target.compoundLabel ?? 'Walk physically along the connecting Overworld road.';
      this.callbacks.onTaskGateBlocked?.(target.crossRealmDistrictId, msg);
      return true;
    }

    if (target.wonderlandCharId) {
      this.callbacks.onWonderlandInteract?.(target.wonderlandCharId);
      return true;
    }

    if (target.underworldSentryIndex !== undefined) {
      return this.interactWithSentryRig(target.underworldSentryIndex, 'manual_talk');
    }

    if (target.worldStationId) {
      const ev = this.worldStations.interactWithStation(target.worldStationId, this.currentWorld);
      if (ev) {
        this.spawnBlockParticlesAtWorld(ev.x, ev.y, ev.z, ev.colorHex, 14);
        this.callbacks.onWorldStationEvent?.(ev);
      }
      return true;
    }

    if (target.livingActorId) {
      this.callbacks.onLivingActorInteract?.(target.livingActorId, 'attack');
      return true;
    }

    if (target.mobId) {
      if (target.mobId === 'npc_white_rabbit') {
        this.callbacks.onWonderlandInteract?.('white_rabbit');
        return true;
      }
      const ent = world.survival.entities.find((e) => e.id === target.mobId);
      const res = attackEndlessMob(world, target.mobId, this.playerWorldX, this.playerWorldZ);
      if (res.hit) {
        if (ent) {
          const sex: BiologicalSex = ent.biologicalSex ?? assignBiologicalSexForId(ent.id);
          const pretty = ent.kind.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
          const bank = getDialogueBankForMobOrEnemy(ent.kind, sex, pretty);
          const line = res.defeated ? bank.defeatLines[0] : bank.hurtLines[0];
          ent.lastSpokenLine = line;
          ent.lastSpokenTimer = 4.5;
          this.callbacks.onUnderworldSpeechEvent?.({
            entityKind: ent.hostile ? 'enemy' : 'mob',
            actorId: ent.id,
            biologicalSex: sex,
            hp: ent.hp,
            maxHp: ent.maxHp,
            speakerName: pretty,
            line,
            mood: res.defeated ? 'Defeated' : `Struck (${ent.hp}/${ent.maxHp} HP)`,
            reason: res.defeated ? 'defeat' : 'combat',
            voice: getVoiceProfileForActorKind(ent.kind, sex),
          });
          this.spawnBlockParticlesAtWorld(
            ent.x ?? this.playerWorldX,
            (ent.y ?? 1.0) + 0.55,
            ent.z ?? this.playerWorldZ,
            ent.hostile ? '#ef4444' : '#f8fafc',
            8
          );
        }
        this.callbacks.onEndlessWorldMutated?.();
      }
      return res.hit;
    }

    if (target.endlessPos) {
      const { wx, wy, wz } = target.endlessPos;
      const res = mineEndlessVoxel(world, wx, wy, wz);
      if (res.mined) {
        this.markEndlessChunkDirty(wx, wz);
        this.updateStreamedChunks(false);
        this.spawnBlockParticlesAtWorld(wx + 0.5, wy + 0.5, wz + 0.5, res.particleHex, 10);
        this.callbacks.onEndlessWorldMutated?.();
      } else {
        this.callbacks.onEndlessWorldMutated?.();
      }
      return res.mined;
    }

    this.callbacks.onMineVoxel?.(target.row, target.col);
    this.spawnBlockParticles(target.row, target.col, target.top === 'wire' ? '#ef4444' : '#94a3b8');
    return true;
  }

  public executeSecondaryActionOnTarget(target = this.hoveredVoxel): boolean {
    const world = this.currentWorld;
    if (!target || !world) return false;
    this.swingTime = 1.0;

    if (target.voxelCoord) {
      const [vx, vy, vz] = target.voxelCoord;
      this.callbacks.onVoxelPlace?.(vx, vy + 1, vz, yawToFacing(this.yaw) === 'N' ? 'north' : yawToFacing(this.yaw) === 'S' ? 'south' : yawToFacing(this.yaw) === 'E' ? 'east' : 'west');
      return true;
    }

    if (target.odysseyRobotId) {
      this.callbacks.onSelectOdysseyRobot?.(target.odysseyRobotId);
      return true;
    }
    if (target.robloxPartId) {
      this.callbacks.onSelectRobloxPart?.(target.robloxPartId);
      return true;
    }
    if (target.worcesterInteractableId) {
      this.callbacks.onSelectWorcesterInteractable?.(target.worcesterInteractableId);
      return true;
    }
    if (target.relicInteractId) {
      this.callbacks.onRelicInteract?.(target.relicInteractId);
      return true;
    }
    if (target.relicEnemyId) {
      this.callbacks.onRelicInteract?.(`enemy:${target.relicEnemyId}`);
      return true;
    }
    if (target.relicV56InteractId) {
      this.callbacks.onRelicV56Interact?.(target.relicV56InteractId);
      return true;
    }
    if (target.relicV56EnemyId) {
      this.callbacks.onRelicV56Interact?.(`enemy:${target.relicV56EnemyId}`);
      return true;
    }
    if (target.merchantsInteractId) {
      this.callbacks.onMerchantsInteract?.(target.merchantsInteractId);
      return true;
    }
    if (target.merchantsEnemyId) {
      this.callbacks.onMerchantsInteract?.(`enemy:${target.merchantsEnemyId}`);
      return true;
    }
    if (target.livingActorId) {
      this.callbacks.onLivingActorInteract?.(target.livingActorId, 'talk');
      return true;
    }
    if (target.wonderlandCharId) {
      this.callbacks.onWonderlandInteract?.(target.wonderlandCharId);
      return true;
    }
    if (target.underworldAction) {
      if (target.underworldAction === 'exit_surface') {
        this.exitUnderworldToSurface();
      } else if (target.underworldAction === 'bed_fall') {
        this.enterUnderworldFromBedFall();
      } else {
        this.callbacks.onAliceConsumablePicked?.(target.underworldAction);
      }
      return true;
    }

    if (target.crossRealmDistrictId) {
      const g = this.unifiedPayload?.districtGates?.[target.crossRealmDistrictId];
      const msg = g
        ? g.unlocked
          ? `${target.compoundLabel ?? g.districtId}: Gate OPEN — walk physically along the road!`
          : g.requirementText
        : target.compoundLabel ?? 'Walk physically along the connecting Overworld road.';
      this.callbacks.onTaskGateBlocked?.(target.crossRealmDistrictId, msg);
      return true;
    }

    if (target.endlessPos) {
      const { wx, wy, wz, normal } = target.endlessPos;
      const px = wx + normal[0];
      const py = wy + normal[1];
      const pz = wz + normal[2];
      // Prevent placing block inside player body column
      const overlapsPlayer =
        Math.floor(this.playerWorldX) === px &&
        Math.floor(this.playerWorldZ) === pz &&
        (py === Math.floor(this.playerWorldY) || py === Math.floor(this.playerWorldY + 1));
      if (overlapsPlayer) return false;

      const res = placeEndlessVoxel(world, px, py, pz);
      if (res.placed) {
        this.markEndlessChunkDirty(px, pz);
        this.updateStreamedChunks(false);
        this.spawnBlockParticlesAtWorld(
          px + 0.5,
          py + 0.5,
          pz + 0.5,
          getEndlessVoxelParticleColor(res.voxel),
          6
        );
      }
      this.callbacks.onEndlessWorldMutated?.();
      return res.placed;
    }

    this.callbacks.onUseOrPlaceVoxel?.(target.row, target.col, 'use_or_place');
    return true;
  }

  private bindInputEvents() {
    const canvas = this.renderer.domElement;

    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    canvas.addEventListener('pointerdown', (e) => {
      this.draggingLook = true;
      this.dragMoved = false;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.updatePointerNdc(e);
    });

    window.addEventListener('pointermove', this.onGlobalPointerMove);
    window.addEventListener('pointerup', this.onGlobalPointerUp);

    canvas.addEventListener(
      'wheel',
      (e) => {
        if (this.cameraMode === 'orbit') {
          e.preventDefault();
          this.orbitDist = Math.max(4.2, Math.min(34, this.orbitDist + (e.deltaY > 0 ? 0.9 : -0.9)));
        } else {
          this.callbacks.onHotbarWheel?.(e.deltaY > 0 ? 1 : -1);
        }
      },
      { passive: false }
    );

    window.addEventListener('keydown', this.onGlobalKeyDown);
    window.addEventListener('keyup', this.onGlobalKeyUp);
  }

  private updatePointerNdc(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private onGlobalPointerMove = (e: PointerEvent) => {
    if (this.paused || this.disposed) return;
    this.updatePointerNdc(e);

    if (document.pointerLockElement === this.renderer.domElement) {
      this.yaw -= e.movementX * 0.0028;
      this.pitch = Math.max(-1.28, Math.min(1.22, this.pitch - e.movementY * 0.0028));
      return;
    }

    if (!this.draggingLook) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) this.dragMoved = true;

    if (this.exportedSceneActive) {
      this.exportedOrbitTheta -= dx * 0.006;
      this.exportedOrbitPhi = THREE.MathUtils.clamp(this.exportedOrbitPhi - dy * 0.005, 0.1, Math.PI - 0.1);
      this.updateCameraAndCharacters(0);
      this.safeRender();
      return;
    }
    this.yaw -= dx * 0.0052;
    this.pitch = Math.max(-1.28, Math.min(1.22, this.pitch - dy * 0.0046));
  };

  private onGlobalPointerUp = (e: PointerEvent) => {
    if (!this.draggingLook) return;
    const wasDrag = this.dragMoved;
    this.draggingLook = false;
    if (wasDrag || this.paused || this.disposed) return;
    if (e.target !== this.renderer.domElement) return;

    // Pick targeted voxel or mob under cursor (or center reticle)
    this.updateTargetRaycast();
    const target = this.hoveredVoxel;
    if (!target) return;

    if (e.button === 2 || (e.button === 0 && e.shiftKey)) {
      this.executeSecondaryActionOnTarget(target);
    } else if (e.button === 0) {
      this.executePrimaryActionOnTarget(target);
    }
  };

  private isRedstoneCanvasVisible(): boolean {
    let el: HTMLElement | null = this.container;
    while (el) {
      if (el.classList.contains('hidden')) return false;
      el = el.parentElement;
    }
    return true;
  }

  private onGlobalKeyDown = (e: KeyboardEvent) => {
    if (this.paused || this.disposed || this.inputBlocked || !this.isRedstoneCanvasVisible()) return;
    const activeEl = document.activeElement as HTMLElement | null;
    if (
      activeEl &&
      (activeEl.tagName === 'INPUT' ||
        activeEl.tagName === 'SELECT' ||
        activeEl.tagName === 'TEXTAREA' ||
        activeEl.isContentEditable)
    ) {
      return;
    }

    const key = e.key.toLowerCase();
    const inMerchants =
      this.activeDistrictId === 'merchants_journey' ||
      this.activeDistrictId === 'relic_roads_v56';
    if (key === ' ' || e.code === 'Space') {
      if (!inMerchants) {
        e.preventDefault();
        this.pressedKeys.add(' ');
        this.jump();
      }
    } else if (key === 'control') {
      this.pressedKeys.add('control');
    } else if (key === 'shift') {
      if (!inMerchants) this.toggleCrouch();
    } else if (key === 'v') {
      if (!inMerchants) {
        const next: MinecraftCameraMode =
          this.cameraMode === 'fpv'
            ? 'third_person'
            : this.cameraMode === 'third_person'
              ? 'orbit'
              : 'fpv';
        this.setCameraMode(next);
      }
    } else if (key === 'c') {
      if (!inMerchants) this.callbacks.onToggleCrafting?.();
    } else if (key === 'r') {
      if (!inMerchants) this.rotateTargetedVoxel();
    } else if (e.key === ']') {
      if (!inMerchants) this.adjustTargetedElevation(1);
    } else if (e.key === '[') {
      if (!inMerchants) this.adjustTargetedElevation(-1);
    } else if (key === 'f') {
      if (!inMerchants) this.callbacks.onEatFood?.();
    } else if (key === 'q') {
      if (!inMerchants) this.callbacks.onToggleShield?.();
    } else if (key === 'e') {
      if (!inMerchants && this.interactNearestWorldStation()) {
        e.preventDefault();
      } else if (!inMerchants && this.hoveredVoxel?.worldStationId) {
        const ev = this.worldStations.interactWithStation(this.hoveredVoxel.worldStationId, this.currentWorld);
        if (ev) {
          this.spawnBlockParticlesAtWorld(ev.x, ev.y, ev.z, ev.colorHex, 14);
          this.callbacks.onWorldStationEvent?.(ev);
        }
        e.preventDefault();
      } else if (!inMerchants && this.playerWorldY < -0.5) {
        if (this.interactNearestUnderworldCharacter()) {
          e.preventDefault();
        }
      } else if (!inMerchants && this.hoveredVoxel?.wonderlandCharId) {
        this.callbacks.onWonderlandInteract?.(this.hoveredVoxel.wonderlandCharId);
        e.preventDefault();
      } else if (!inMerchants && this.hoveredVoxel?.underworldAction) {
        this.executePrimaryActionOnTarget(this.hoveredVoxel);
        e.preventDefault();
      }
    } else if (
      key === 'w' ||
      key === 'a' ||
      key === 's' ||
      key === 'd' ||
      key.startsWith('arrow')
    ) {
      e.preventDefault();
      this.pressedKeys.add(key);
    }
  };

  private onGlobalKeyUp = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    this.pressedKeys.delete(k);
    if (e.code === 'Space') this.pressedKeys.delete(' ');
  };

  public dispose() {
    this.disposed = true;
    this.pause();
    this.clearExportedScene();
    this.resizeObserver?.disconnect();
    window.removeEventListener('pointermove', this.onGlobalPointerMove);
    window.removeEventListener('pointerup', this.onGlobalPointerUp);
    window.removeEventListener('keydown', this.onGlobalKeyDown);
    window.removeEventListener('keyup', this.onGlobalKeyUp);

    Object.values(this.sharedGeo).forEach((g) => g.dispose());
    this.strongChargeCollarMat.dispose();
    this.weakChargeCollarMat.dispose();
    this.robloxStudsTex?.dispose();
    this.relicGroup?.dispose();
    this.relicGroup = null;
    this.relicV56Group?.dispose();
    this.relicV56Group = null;
    this.merchantsGroup?.dispose();
    this.merchantsGroup = null;
    this.worldStations.dispose();
    this.disposeTransientGroup(this.underworld3DGroup, true);
    this.disposeTransientGroup(this.gateBarriersGroup, true);
    this.texBank.dispose();
    this.envRenderTarget?.dispose();
    this.renderer.dispose();
    try {
      this.renderer.forceContextLoss();
    } catch {
      // Ignore if context already lost
    }
  }
}

const _swatchUrlCache = new Map<string, string>();

export function getMinecraftItemSwatchDataUrl(
  itemId: string,
  style: BlockTextureStyle = 'modern'
): string {
  const key = `${style}:${itemId}`;
  const existing = _swatchUrlCache.get(key);
  if (existing !== undefined) return existing;

  const mapItemToTex: Record<string, { texId: string; face: BlockFaceKind }> = {
    base_stone: { texId: 'stone', face: 'side' },
    base_wood: { texId: 'oak_planks', face: 'side' },
    base_glass: { texId: 'glass', face: 'side' },
    base_dirt: { texId: 'dirt', face: 'top' },
    base_slime: { texId: 'slime', face: 'side' },
    base_glowstone: { texId: 'glowstone', face: 'side' },
    base_leaves: { texId: 'oak_leaves', face: 'top' },
    base_ice: { texId: 'ice_block', face: 'side' },
    base_slab: { texId: 'slab', face: 'side' },
    base_stairs: { texId: 'stairs', face: 'side' },
    lamp: { texId: 'redstone_lamp_off', face: 'side' },
    redstone_block: { texId: 'redstone_block', face: 'side' },
    redstone_ore: { texId: 'redstone_ore', face: 'side' },
    copper_block: { texId: 'copper_block', face: 'side' },
    smithing_table: { texId: 'smithing_table', face: 'side' },
    composter: { texId: 'composter', face: 'side' },
    loom: { texId: 'loom', face: 'front' },
    barrel: { texId: 'barrel', face: 'bottom' },
    smoker: { texId: 'smoker', face: 'front' },
    blast_furnace: { texId: 'blast_furnace', face: 'front' },
    stonecutter: { texId: 'stonecutter', face: 'side' },
    shulker_box: { texId: 'shulker_box', face: 'bottom' },
    chiseled_bookshelf: { texId: 'chiseled_bookshelf', face: 'front' },
    bee_nest: { texId: 'bee_nest', face: 'front' },
    beehive: { texId: 'beehive', face: 'top' },
    red_mushroom_block: { texId: 'red_mushroom_block', face: 'side' },
    mushroom_pores: { texId: 'mushroom_pores', face: 'side' },
    glow_lichen: { texId: 'glow_lichen', face: 'side' },
    sculk_vein: { texId: 'sculk_vein', face: 'side' },
    painting_back: { texId: 'painting_back', face: 'side' },
    azalea_bush: { texId: 'azalea_bush', face: 'top' },
    moss_block: { texId: 'moss_block', face: 'top' },
    andesite: { texId: 'andesite', face: 'side' },
    jungle_planks: { texId: 'jungle_planks', face: 'side' },
    gold_block: { texId: 'gold_block', face: 'side' },
    oak_planks: { texId: 'oak_planks', face: 'side' },
    amethyst_block: { texId: 'amethyst_block', face: 'side' },
    tnt: { texId: 'tnt', face: 'side' },
    chest: { texId: 'chest', face: 'side' },
    observer: { texId: 'observer', face: 'front' },
    dispenser: { texId: 'dispenser', face: 'side' },
    dropper: { texId: 'dropper', face: 'side' },
    target_block: { texId: 'target_block', face: 'side' },
    note_block: { texId: 'note_block', face: 'side' },
    sculk_sensor: { texId: 'sculk_sensor', face: 'top' },
    daylight_detector: { texId: 'daylight_detector', face: 'top' },
    door: { texId: 'door', face: 'side' },
    iron_door: { texId: 'iron_door', face: 'side' },
    trapdoor: { texId: 'trapdoor', face: 'top' },
    fence_gate: { texId: 'fence_gate', face: 'side' },
    bell: { texId: 'bell', face: 'side' },
    hopper: { texId: 'hopper', face: 'side' },
    powered_rail: { texId: 'powered_rail', face: 'top' },
    rail: { texId: 'rail', face: 'top' },
    activator_rail: { texId: 'activator_rail', face: 'top' },
    command_block: { texId: 'command_block', face: 'side' },
    piston: { texId: 'piston', face: 'side' },
    sticky_piston: { texId: 'sticky_piston', face: 'side' },
    slime: { texId: 'slime', face: 'side' },
    resin_block: { texId: 'resin_block', face: 'side' },
    terracotta: { texId: 'terracotta', face: 'side' },
    red_terracotta: { texId: 'red_terracotta', face: 'side' },
    cobblestone: { texId: 'cobblestone', face: 'side' },
    mossy_cobblestone: { texId: 'mossy_cobblestone', face: 'side' },
    deepslate_bricks: { texId: 'deepslate_bricks', face: 'side' },
    dark_oak_planks: { texId: 'dark_oak_planks', face: 'side' },
    spruce_planks: { texId: 'spruce_planks', face: 'side' },
    emerald_ore: { texId: 'emerald_ore', face: 'side' },
    lantern: { texId: 'lantern', face: 'side' },
    red_flowers: { texId: 'red_flowers', face: 'side' },
    oak_log: { texId: 'oak_log', face: 'side' },
    crafting_table: { texId: 'crafting_table', face: 'top' },
    furnace: { texId: 'furnace', face: 'front' },
    torch: { texId: 'torch', face: 'side' },
    bed: { texId: 'bed', face: 'top' },
    water: { texId: 'water', face: 'top' },
    wheat_crop: { texId: 'wheat_crop', face: 'side' },
    oak_sapling: { texId: 'oak_sapling', face: 'side' },
    bookshelf: { texId: 'bookshelf', face: 'side' },
    enchanting_table: { texId: 'enchanting_table', face: 'top' },
    coal_ore: { texId: 'coal_ore', face: 'side' },
    iron_ore: { texId: 'iron_ore', face: 'side' },
    copper_ore: { texId: 'copper_ore', face: 'side' },
    diamond_ore: { texId: 'diamond_ore', face: 'side' },
    lapis_ore: { texId: 'lapis_ore', face: 'side' },
    hay_bale: { texId: 'hay_bale', face: 'side' },
    short_grass: { texId: 'short_grass', face: 'side' },
    sweet_berries: { texId: 'sweet_berries', face: 'side' },
    ice_block: { texId: 'ice_block', face: 'side' },
    sand: { texId: 'sand', face: 'top' },
    farmland: { texId: 'farmland', face: 'top' },
    obsidian: { texId: 'obsidian', face: 'side' },
    dirt: { texId: 'dirt', face: 'top' },
    snow_block: { texId: 'snow_block', face: 'top' },
  };

  const spec = mapItemToTex[itemId];
  if (!spec || typeof document === 'undefined') {
    _swatchUrlCache.set(key, '');
    return '';
  }

  const grid = build16x16PixelsExtra(spec.texId, spec.face, style, 0);
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        ctx.fillStyle = grid[y][x];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  const url = canvas.toDataURL();
  _swatchUrlCache.set(key, url);
  return url;
}
