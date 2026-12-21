import * as THREE from 'three';
import type { SceneObjectItem } from './types';
import type { XRRealityMode } from './xrInteractiveMode';

export type ARSimulationMode =
  | 'Blender'
  | 'User'
  | 'Navigation'
  | 'Hands'
  | 'PointerLock'
  | 'Editor';

export interface AREnvironmentCatalogItem {
  index: number;
  name: string;
  manifestPath: string;
  supportsDayNight: boolean;
  description: string;
}

export interface ARSimulationUIState {
  environments: AREnvironmentCatalogItem[];
  activeEnvironmentIndex: number;
  activeEnvironmentName: string;
  controlMode: ARSimulationMode;
  realityMode: XRRealityMode;
  vrSupported: boolean;
  arSupported: boolean;
  xrSessionActive: boolean;
  touchHudEnabled: boolean;
  pointerLocked: boolean;
  userPosition: [number, number, number];
  hoveredObjectName: string | null;
  dayNightAvailable: boolean;
  dayNightEnabled: boolean;
  timeOfDay: number;
  handPhysicsAvailable: boolean;
  handPhysicsEnabled: boolean;
  loading: boolean;
  objectCount: number;
  error: string | null;
  arEnvironmentActive?: boolean;
}

export const FALLBACK_AR_ENVIRONMENTS: Omit<AREnvironmentCatalogItem, 'manifestPath'>[] = [
  {
    index: 0,
    name: 'Living Room',
    supportsDayNight: false,
    description: 'Furnished apartment living room with coffee table, couch, armchair & lamps.',
  },
  {
    index: 1,
    name: 'Office',
    supportsDayNight: false,
    description: 'Modern office workspace with desks, chairs, monitors & room architecture.',
  },
  {
    index: 2,
    name: 'Daytime Loft',
    supportsDayNight: true,
    description: 'Sunlit loft with interactive Day/Night lighting transition & movable furniture.',
  },
  {
    index: 3,
    name: 'Evening Loft',
    supportsDayNight: false,
    description: 'Nighttime baked lighting loft with warm interior accents.',
  },
];

export const KNOWN_ENVIRONMENT_DISPLAY_NAMES: Record<string, string> = {
  // Living Room
  coffee_table: 'Coffee Table',
  Dont_leave_me_side_table009: 'Side Table',
  Couch_bake2: 'Couch',
  Retopo_Star002: 'Couch & Pouf Legs',
  Plane020: 'Armchair',
  Retopo_Cube077: 'Ottoman (Pouf)',
  Room_Bake_living_room_bottom002: 'Room Lower Walls & Trim',
  Room_Bake_living_room_top002: 'Room Upper Walls & Ceiling',
  Skybox_bake: 'Outside Environment (Skybox)',
  Sphere020: 'Hanging Lamps',
  tv: 'TV & Stand',
  Sphere012: 'Floor Lamp',
  // Common Office / Loft aliases
  Skybox: 'Outside Environment (Skybox)',
  skybox: 'Outside Environment (Skybox)',
  Sky: 'Sky Dome',
  Floor: 'Room Floor',
  floor: 'Room Floor',
  Ceiling: 'Ceiling',
  ceiling: 'Ceiling',
  Walls: 'Room Walls',
  walls: 'Room Walls',
};

const OPEN_SHELL_PATTERNS: RegExp[] = [
  /\broom\b/i,
  /\bfloor\b/i,
  /\bwall/i,
  /\bceiling\b/i,
  /\bskybox\b/i,
  /\bsky\b/i,
  /\bwindow/i,
  /\bblind/i,
  /\bshade/i,
  /\bcurtain/i,
  /\bshell\b/i,
  /\bexterior\b/i,
];

export function isOpenArchitecturalShellName(displayName: string, rawName: string = ''): boolean {
  const combined = `${displayName} ${rawName}`.trim();
  if (!combined) return false;
  return OPEN_SHELL_PATTERNS.some((rx) => rx.test(combined));
}

export function humanizeEnvironmentNodeName(rawName: string, envName?: string): string {
  const trimmed = (rawName || '').trim();
  if (!trimmed) {
    return envName ? `${envName} Object` : 'Room Object';
  }
  if (KNOWN_ENVIRONMENT_DISPLAY_NAMES[trimmed]) {
    return KNOWN_ENVIRONMENT_DISPLAY_NAMES[trimmed];
  }
  if (trimmed === 'Scene') {
    return envName ? `Simulator Room (${envName})` : 'Simulator Room';
  }

  let cleaned = trimmed
    .replace(/^Room_Bake_/i, '')
    .replace(/_bake\d*$/i, '')
    .replace(/\.bake\d*$/i, '')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/([A-Za-z])(\d{3,})$/g, '$1 #$2')
    .replace(/[_-]+(\d{2,})$/g, ' #$1')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return trimmed;
  cleaned = cleaned
    .split(' ')
    .map((word) => {
      if (word.startsWith('#')) return word;
      if (word.length <= 2 && word === word.toUpperCase()) return word;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');

  return cleaned;
}

/**
 * XRBlocks' DayNightCycle creates additive-blended overlay meshes with empty names
 * for lighting passes. Those are internal render overlays, not standalone scene objects.
 */
export function isDayNightInternalOverlayMesh(mesh: THREE.Object3D): boolean {
  if (!(mesh instanceof THREE.Mesh)) return false;
  if (mesh.userData?.isDayNightOverlay) return true;
  if (mesh.name && mesh.name.trim().length > 0) return false;
  const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  if (!mat) return false;
  return (
    mat.blending === THREE.AdditiveBlending &&
    mat.depthWrite === false &&
    mesh.castShadow === false
  );
}

export function normalizeEnvironmentCatalog(
  simEnvironments: Array<{ name?: string; manifestPath: string }> | undefined,
  activeManifestSupportsDayNight?: (idx: number, name: string, manifestPath: string) => boolean
): AREnvironmentCatalogItem[] {
  if (!Array.isArray(simEnvironments) || simEnvironments.length === 0) {
    return FALLBACK_AR_ENVIRONMENTS.map((e) => ({
      ...e,
      manifestPath: '',
    }));
  }

  return simEnvironments.map((env, index) => {
    const fallbackName = env.manifestPath?.split('/').pop()?.replace(/\.json$/i, '') || `Environment ${index + 1}`;
    const name = env.name?.trim() || fallbackName;
    const preset = FALLBACK_AR_ENVIRONMENTS.find(
      (f) => f.name.toLowerCase() === name.toLowerCase()
    );
    const supportsDayNight = activeManifestSupportsDayNight
      ? activeManifestSupportsDayNight(index, name, env.manifestPath)
      : preset?.supportsDayNight ?? /daytime loft/i.test(name);
    return {
      index,
      name,
      manifestPath: env.manifestPath,
      supportsDayNight,
      description:
        preset?.description ||
        `XR Blocks AR simulator environment (${name}).`,
    };
  });
}

export interface EnvironmentPrunePlan {
  keptItems: SceneObjectItem[];
  staleItems: SceneObjectItem[];
}

/**
 * Removes environment items whose meshRef is no longer attached to `envRoot` or
 * `simulatorScene` (e.g., when XRBlocks unloads the previous room during switch),
 * while preserving user-created Blender objects and still-mounted items.
 */
export function pruneStaleEnvironmentObjects(
  sceneObjects: SceneObjectItem[],
  activeEnvRefs: Set<THREE.Object3D>
): EnvironmentPrunePlan {
  const keptItems: SceneObjectItem[] = [];
  const staleItems: SceneObjectItem[] = [];

  for (const item of sceneObjects) {
    if (item.type !== 'environment') {
      keptItems.push(item);
      continue;
    }
    if (activeEnvRefs.has(item.meshRef)) {
      keptItems.push(item);
    } else {
      staleItems.push(item);
    }
  }

  return { keptItems, staleItems };
}

/**
 * Unwraps a selected Object3D (Mesh or Group containing child Meshes) to find
 * a concrete THREE.Mesh with geometry so Edit Mode, Sculpt Mode, Texture Paint,
 * and UV Editor work seamlessly on imported GLB Groups as well as standalone Meshes.
 */
export function resolveTargetMeshForObject(obj: THREE.Object3D | null | undefined): THREE.Mesh | null {
  if (!obj) return null;
  if (obj instanceof THREE.Mesh && obj.geometry) {
    return obj;
  }
  let found: THREE.Mesh | null = null;
  obj.traverse((child) => {
    if (found) return;
    if (
      child instanceof THREE.Mesh &&
      child.geometry &&
      !child.userData?.isHitProxy &&
      !child.userData?.isGizmoVisual &&
      !isDayNightInternalOverlayMesh(child)
    ) {
      found = child;
    }
  });
  return found;
}
