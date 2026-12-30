// ============================================================================
// Atmospheric GLSL Sky Dome, Biome Particle Systems & Instanced Scatter
// Delivers filmic Rayleigh/Mie scattering, animated volumetric clouds,
// twinkling starfields, northern aurora ribbons, dynamic biome particle FX,
// and single-draw-call InstancedMesh ground micro-detail with ZERO external
// asset dependencies (works cleanly on both GPU and software WebGL).
// ============================================================================

import * as THREE from 'three';
import type { SceneDescription3D } from './procedural3dSceneBuilder';
import { isLivingEntityType } from './livingEntities3D';
import { seededRand } from './sceneUniquenessEngine';

export type AtmosphereBiome =
  | 'ember_volcanic'
  | 'storm_rain'
  | 'snow_blizzard'
  | 'underwater_bubbles'
  | 'forest_fireflies'
  | 'arcane_motes'
  | 'starfield_space'
  | 'desert_dust'
  | 'golden_pollen';

export interface SkyAtmosphereParams {
  zenithHex: string;
  horizonHex: string;
  groundHex: string;
  sunColorHex: string;
  cloudDensity: number;
  starsIntensity: number;
  auroraIntensity: number;
  lightningIntensity: number;
  underwaterMode: number;
  sunDir: [number, number, number];
}

export interface ScatterPlacement {
  x: number;
  y: number;
  z: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  rotY: number;
  tintMix: number;
}

export interface AtmosphereRig {
  group: THREE.Group;
  skyDome: THREE.Mesh | null;
  particles: THREE.Points | null;
  scatterMeshes: THREE.InstancedMesh[];
  biome: AtmosphereBiome;
  update: (timeSec: number, sunPos?: THREE.Vector3) => void;
  dispose: () => void;
}

/**
 * Classifies the scene's dynamic particle & scattering biome from its
 * environment, title/summary keywords, and object composition.
 */
export function detectAtmosphereBiome(desc: SceneDescription3D): AtmosphereBiome {
  const txt = `${desc.title} ${desc.summary} ${desc.objects.map((o) => o.name).join(' ')}`.toLowerCase();
  if (desc.environment === 'underwater') return 'underwater_bubbles';
  if (desc.environment === 'space') return 'starfield_space';
  if (desc.environment === 'storm' || /\b(rain|thunder|tempest|monsoon|downpour)\b/.test(txt)) {
    return 'storm_rain';
  }
  if (
    desc.ground.type === 'snow' ||
    /\b(snow|blizzard|frost|arctic|glacier|tundra|winter|ice\s+palace)\b/.test(txt)
  ) {
    return 'snow_blizzard';
  }
  if (
    /\b(dragon|phoenix|magma|lava|volcan|ember|inferno|demon|hell|fire|blaze|forge)\b/.test(txt)
  ) {
    return 'ember_volcanic';
  }
  if (
    /\b(crystal|quartz|amethyst|arcane|wizard|mage|magic|portal|seraph|angel|fairy|biolum|golem|geode|runic)\b/.test(
      txt
    )
  ) {
    return desc.environment === 'night' ? 'arcane_motes' : 'golden_pollen';
  }
  if (desc.ground.type === 'sand' || /\b(desert|dune|canyon|oasis|sahara|mars)\b/.test(txt)) {
    return 'desert_dust';
  }
  if (desc.environment === 'night') return 'forest_fireflies';
  return 'golden_pollen';
}

/**
 * Computes physical shader parameters for the GLSL Rayleigh/Mie atmospheric dome.
 */
export function selectSkyAtmosphereParams(desc: SceneDescription3D): SkyAtmosphereParams {
  const txt = `${desc.title} ${desc.summary}`.toLowerCase();
  const elevRad = (desc.lighting.sunElevationDeg * Math.PI) / 180;
  const azimRad = (desc.lighting.sunAzimuthDeg * Math.PI) / 180;
  const sx = Math.cos(elevRad) * Math.sin(azimRad);
  const sy = Math.max(-0.15, Math.sin(elevRad));
  const sz = Math.cos(elevRad) * Math.cos(azimRad);
  const len = Math.max(0.001, Math.hypot(sx, sy, sz));

  const isDark = desc.environment === 'night' || desc.environment === 'space';
  const isStorm =
    desc.environment === 'storm' ||
    /\b(thunder|thunderstorm|lightning|storm|tempest|monsoon)\b/.test(txt);
  const isUnderwater = desc.environment === 'underwater';
  const wantsAurora =
    isDark &&
    (/\b(aurora|northern|arctic|snow|ice|magic|arcane|seraph|dragon|phoenix|crystal|fantasy|nebula|forest|night)\b/.test(
      txt
    ) ||
      desc.objects.some((o) => isLivingEntityType(String(o.type))));

  return {
    zenithHex: desc.sky.zenithHex || (isDark ? '#070b18' : '#1d4ed8'),
    horizonHex: desc.sky.horizonHex || (isDark ? '#141e38' : '#93c5fd'),
    groundHex: desc.sky.groundHex || '#1e293b',
    sunColorHex: desc.lighting.sunColorHex || (desc.environment === 'sunset' ? '#ff9e5e' : '#fff3d6'),
    cloudDensity: isUnderwater ? 0.0 : desc.environment === 'space' ? 0.08 : Math.max(0, Math.min(1, desc.sky.cloudDensity)),
    starsIntensity: desc.sky.stars || isDark ? (desc.environment === 'space' ? 1.0 : 0.85) : 0.0,
    auroraIntensity: wantsAurora && desc.environment !== 'space' ? 0.42 : 0.0,
    lightningIntensity: isStorm ? 0.85 : 0.0,
    underwaterMode: isUnderwater ? 1.0 : 0.0,
    sunDir: [sx / len, sy / len, sz / len],
  };
}

/**
 * Generates collision-free perimeter ground scatter placements strictly outside
 * every hero/living entity footprint and clear of the central camera sightline.
 */
export function generateScatterPlacements(
  desc: SceneDescription3D,
  seed: number,
  count: number
): ScatterPlacement[] {
  if (desc.ground.type === 'none' || desc.ground.type === 'water' || desc.ground.type === 'grid') {
    return [];
  }
  const rand = seededRand(seed + 1337);
  const exclusions: Array<{ x: number; z: number; r: number }> = [];
  for (const o of desc.objects) {
    if (isLivingEntityType(String(o.type))) {
      exclusions.push({ x: o.pos[0], z: o.pos[2], r: 2.35 });
    } else if (o.grounded && Math.max(o.scale[0], o.scale[2]) < 10) {
      exclusions.push({ x: o.pos[0], z: o.pos[2], r: Math.max(1.5, Math.max(o.scale[0], o.scale[2]) * 0.85) });
    }
  }
  // Keep camera-to-origin corridor clear
  const camX = desc.camera.position[0];
  const camZ = desc.camera.position[2];
  const tgtX = desc.camera.target[0];
  const tgtZ = desc.camera.target[2];

  const maxRad = Math.min(36, Math.max(18, desc.ground.size * 0.24));
  const out: ScatterPlacement[] = [];
  let tries = 0;
  while (out.length < count && tries < count * 8) {
    tries++;
    const angle = rand() * Math.PI * 2;
    const radius = 3.2 + Math.pow(rand(), 0.72) * (maxRad - 3.2);
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;

    let blocked = false;
    for (const ex of exclusions) {
      if (Math.hypot(x - ex.x, z - ex.z) < ex.r) {
        blocked = true;
        break;
      }
    }
    if (blocked) continue;

    // Distance to line segment from target to camera (avoid popping tuft directly in front of lens)
    const segDx = camX - tgtX;
    const segDz = camZ - tgtZ;
    const segLenSq = segDx * segDx + segDz * segDz;
    if (segLenSq > 0.1) {
      const t = Math.max(0, Math.min(1, ((x - tgtX) * segDx + (z - tgtZ) * segDz) / segLenSq));
      const px = tgtX + segDx * t;
      const pz = tgtZ + segDz * t;
      if (t > 0.6 && Math.hypot(x - px, z - pz) < 2.1) continue;
    }

    const baseS = 0.72 + rand() * 0.62;
    out.push({
      x,
      y: 0,
      z,
      scaleX: baseS * (0.85 + rand() * 0.35),
      scaleY: baseS * (0.78 + rand() * 0.58),
      scaleZ: baseS * (0.85 + rand() * 0.35),
      rotY: rand() * Math.PI * 2,
      tintMix: rand(),
    });
  }
  return out;
}

function makeSoftParticleTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  grad.addColorStop(0.32, 'rgba(255,248,232,0.75)');
  grad.addColorStop(0.7, 'rgba(255,235,200,0.2)');
  grad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function hexToMonoColor(hex: string, monochrome: boolean): THREE.Color {
  const c = new THREE.Color(hex);
  if (monochrome) {
    const lum = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
    c.setRGB(lum, lum * 1.02, lum * 0.96);
  }
  return c;
}

/**
 * Builds the GLSL Rayleigh/Mie atmospheric sky dome with animated volumetric clouds,
 * twinkling stars, Milky Way glow, northern aurora ribbons, and underwater caustics.
 */
export function createAtmosphericSkyDome(
  desc: SceneDescription3D,
  seed: number,
  radius = 155,
  monochrome = false
): THREE.Mesh {
  const params = selectSkyAtmosphereParams(desc);
  const uniforms = {
    uTime: { value: 0 },
    uSeed: { value: (seed % 997) * 0.17 },
    uZenith: { value: hexToMonoColor(params.zenithHex, monochrome) },
    uHorizon: { value: hexToMonoColor(params.horizonHex, monochrome) },
    uGround: { value: hexToMonoColor(params.groundHex, monochrome) },
    uSunColor: { value: hexToMonoColor(params.sunColorHex, monochrome) },
    uSunDir: { value: new THREE.Vector3(...params.sunDir).normalize() },
    uCloudDensity: { value: params.cloudDensity },
    uStars: { value: params.starsIntensity },
    uAurora: { value: params.auroraIntensity },
    uLightning: { value: params.lightningIntensity },
    uUnderwater: { value: params.underwaterMode },
  };

  const vertexShader = `
    varying vec3 vWorldDir;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldDir = normalize(position);
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `;

  const fragmentShader = `
    uniform float uTime;
    uniform float uSeed;
    uniform vec3 uZenith;
    uniform vec3 uHorizon;
    uniform vec3 uGround;
    uniform vec3 uSunColor;
    uniform vec3 uSunDir;
    uniform float uCloudDensity;
    uniform float uStars;
    uniform float uAurora;
    uniform float uLightning;
    uniform float uUnderwater;
    varying vec3 vWorldDir;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    float vnoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash(i);
      float b = hash(i + vec2(1.0, 0.0));
      float c = hash(i + vec2(0.0, 1.0));
      float d = hash(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }

    float fbm(vec2 p) {
      float v = 0.0;
      float amp = 0.5;
      for (int i = 0; i < 4; i++) {
        v += amp * vnoise(p);
        p = p * 2.03 + vec2(13.7, 7.3);
        amp *= 0.5;
      }
      return v;
    }

    void main() {
      vec3 dir = normalize(vWorldDir);
      float h = dir.y;

      // Rayleigh-inspired vertical gradient with crisp horizon band
      float up = clamp(h, 0.0, 1.0);
      float horizonPow = pow(1.0 - up, 2.35);
      vec3 col = mix(uZenith, uHorizon, horizonPow);
      if (h < 0.0) {
        col = mix(uHorizon, uGround, smoothstep(0.0, -0.35, h));
      }

      // Mie scattering halo + restrained crisp solar disc (never washes out whole frame)
      float sunDot = max(0.0, dot(dir, normalize(uSunDir)));
      if (uStars < 0.5 && uUnderwater < 0.5) {
        float mie = pow(sunDot, 12.0) * 0.28 + pow(sunDot, 96.0) * 0.45;
        float disc = smoothstep(0.9982, 0.9994, sunDot) * 0.85;
        col += uSunColor * (mie + disc) * smoothstep(-0.08, 0.06, h);
      }

      // Twinkling multi-spectral starfield + Milky Way dust ribbon for night/space
      if (uStars > 0.01 && h > -0.02) {
        vec2 suv = vec2(atan(dir.z, dir.x) * 38.0, asin(clamp(dir.y, -1.0, 1.0)) * 38.0);
        vec2 cell = floor(suv);
        float rnd = hash(cell + uSeed);
        float rnd2 = hash(cell * 1.37 + 9.2);
        if (rnd > 0.978) {
          vec2 local = fract(suv) - 0.5;
          float d = length(local);
          float twinkle = 0.72 + 0.28 * sin(uTime * (2.2 + rnd2 * 3.0) + rnd * 91.0);
          float star = smoothstep(0.24, 0.02, d) * twinkle;
          vec3 starCol = mix(vec3(0.75, 0.86, 1.0), vec3(1.0, 0.9, 0.72), rnd2);
          col += starCol * star * uStars * smoothstep(0.0, 0.22, h);
        }
        // Subtle Milky Way nebula sheen
        float band = exp(-pow((dir.y - 0.36 - dir.x * 0.25) * 4.2, 2.0));
        float neb = fbm(vec2(dir.x * 3.5 + uSeed, dir.z * 3.5));
        col += mix(vec3(0.05, 0.08, 0.18), vec3(0.18, 0.10, 0.26), neb) * band * neb * 0.34 * uStars;
      }

      // Shimmering polar aurora ribbons on fantasy/night/arctic skies
      if (uAurora > 0.01 && h > 0.05) {
        vec2 auv = vec2(atan(dir.z, dir.x) * 2.2 + uSeed, h * 3.6);
        float wave = fbm(auv + vec2(uTime * 0.04, -uTime * 0.025));
        float ribbon = smoothstep(0.46, 0.68, wave) * exp(-pow((h - 0.34) * 3.4, 2.0));
        vec3 aCol = mix(vec3(0.12, 0.85, 0.58), vec3(0.42, 0.35, 0.92), smoothstep(0.22, 0.52, h));
        col += aCol * ribbon * uAurora;
      }

      // Volumetric drifting FBM cloud deck
      if (uCloudDensity > 0.03 && h > 0.02 && uUnderwater < 0.5) {
        vec2 cuv = dir.xz / (max(0.12, h) + 0.18) * 1.65 + vec2(uTime * 0.028 + uSeed, uTime * 0.012);
        float n = fbm(cuv);
        float cloud = smoothstep(0.56 - uCloudDensity * 0.22, 0.82, n);
        float horizonFade = smoothstep(0.02, 0.20, h);
        vec3 litCloud = mix(uHorizon * 0.72, uSunColor * 0.95 + vec3(0.12), pow(sunDot, 2.0) * 0.62 + 0.22);
        if (uStars > 0.5) litCloud = mix(uHorizon * 0.55, uZenith * 1.4, 0.5);
        col = mix(col, litCloud, cloud * horizonFade * (0.28 + uCloudDensity * 0.42));
      }

      // Underwater sunlit caustic ceiling ripples
      if (uUnderwater > 0.5 && h > 0.0) {
        vec2 uuv = dir.xz / max(0.2, h) * 2.2 + vec2(uTime * 0.14, -uTime * 0.1);
        float caust = pow(fbm(uuv), 2.5);
        col += vec3(0.18, 0.56, 0.68) * caust * smoothstep(0.0, 0.55, h) * 0.55;
      }

      // Occasional subtle storm lightning sheet glow
      if (uLightning > 0.01 && h > 0.06) {
        float flash = pow(max(0.0, sin(uTime * 0.9) * sin(uTime * 3.7 + 1.4)), 14.0);
        col += vec3(0.62, 0.76, 1.0) * flash * uLightning * smoothstep(0.05, 0.4, h) * 0.5;
      }

      // Keep final dome luminance safely below clipping so ACES tone-mapping stays rich
      col = min(col, vec3(1.15));
      gl_FragColor = vec4(col, 1.0);
    }
  `;

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 20), mat);
  mesh.name = 'ai_atmospheric_sky_dome';
  mesh.renderOrder = -1000;
  mesh.frustumCulled = false;
  mesh.raycast = () => {};
  mesh.userData.aiStaticEnv = true;
  mesh.userData.isSkyDome = true;
  return mesh;
}

/**
 * Builds a biome-matched atmospheric particle field (embers, rain, snow, fireflies,
 * underwater bubbles, arcane crystal motes, desert dust, golden pollen, or star dust).
 */
export function createBiomeParticleSystem(
  desc: SceneDescription3D,
  seed: number,
  monochrome = false,
  isSoftwareGl = false
): { points: THREE.Points; biome: AtmosphereBiome; texture: THREE.CanvasTexture | null; update: (t: number) => void } {
  const biome = detectAtmosphereBiome(desc);
  const rand = seededRand(seed + 2029);
  const baseCount =
    biome === 'storm_rain' || biome === 'snow_blizzard'
      ? 320
      : biome === 'starfield_space'
      ? 240
      : 165;
  const count = isSoftwareGl ? Math.min(120, Math.round(baseCount * 0.55)) : baseCount;

  const palette: Record<AtmosphereBiome, [string, string, number]> = {
    ember_volcanic: ['#ff7b29', '#ffd166', 0.34],
    storm_rain: ['#93c5fd', '#cbd5e1', 0.16],
    snow_blizzard: ['#f1f5f9', '#dbeafe', 0.24],
    underwater_bubbles: ['#7dd3fc', '#e0f2fe', 0.26],
    forest_fireflies: ['#a3e635', '#facc15', 0.34],
    arcane_motes: ['#67e8f9', '#c084fc', 0.32],
    starfield_space: ['#93c5fd', '#f8fafc', 0.28],
    desert_dust: ['#f5d0a9', '#d97706', 0.26],
    golden_pollen: ['#fde68a', '#fbbf24', 0.26],
  };

  const [hexA, hexB, size] = palette[biome];
  const colA = hexToMonoColor(hexA, monochrome);
  const colB = hexToMonoColor(hexB, monochrome);

  const positions = new Float32Array(count * 3);
  const basePos = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const speeds = new Float32Array(count);

  const spreadX = 32;
  const spreadZ = 28;
  const heightSpan = biome === 'storm_rain' || biome === 'snow_blizzard' ? 18 : 11;

  for (let i = 0; i < count; i++) {
    const x = (rand() - 0.5) * spreadX;
    const y = 0.35 + rand() * heightSpan;
    const z = (rand() - 0.5) * spreadZ;
    basePos[i * 3] = x;
    basePos[i * 3 + 1] = y;
    basePos[i * 3 + 2] = z;
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    phases[i] = rand() * Math.PI * 2;
    speeds[i] = 0.55 + rand() * 0.95;

    const mix = rand();
    colors[i * 3] = colA.r + (colB.r - colA.r) * mix;
    colors[i * 3 + 1] = colA.g + (colB.g - colA.g) * mix;
    colors[i * 3 + 2] = colA.b + (colB.b - colA.b) * mix;
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const tex = makeSoftParticleTexture();
  const mat = new THREE.PointsMaterial({
    size: isSoftwareGl ? size * 1.25 : size,
    ...(tex ? { map: tex } : {}),
    vertexColors: true,
    transparent: true,
    opacity: biome === 'storm_rain' ? 0.55 : biome === 'desert_dust' ? 0.42 : 0.82,
    depthWrite: false,
    blending:
      biome === 'storm_rain' || biome === 'snow_blizzard' || biome === 'desert_dust'
        ? THREE.NormalBlending
        : THREE.AdditiveBlending,
    sizeAttenuation: true,
  });

  const points = new THREE.Points(geom, mat);
  points.name = `ai_particles_${biome}`;
  points.frustumCulled = false;
  points.raycast = () => {};
  points.userData.aiStaticEnv = true;

  const update = (timeSec: number) => {
    const posAttr = geom.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    for (let i = 0; i < count; i++) {
      const ix = i * 3;
      const bx = basePos[ix];
      const by = basePos[ix + 1];
      const bz = basePos[ix + 2];
      const ph = phases[i];
      const sp = speeds[i];

      if (biome === 'storm_rain') {
        const y = ((by - timeSec * 12.5 * sp) % heightSpan + heightSpan) % heightSpan + 0.2;
        arr[ix] = bx + Math.sin(timeSec * 0.4 + ph) * 0.25;
        arr[ix + 1] = y;
        arr[ix + 2] = bz;
      } else if (biome === 'snow_blizzard') {
        const y = ((by - timeSec * 2.1 * sp) % heightSpan + heightSpan) % heightSpan + 0.2;
        arr[ix] = bx + Math.sin(timeSec * 0.8 + ph) * 1.15;
        arr[ix + 1] = y;
        arr[ix + 2] = bz + Math.cos(timeSec * 0.65 + ph) * 0.7;
      } else if (biome === 'ember_volcanic' || biome === 'underwater_bubbles') {
        const rate = biome === 'ember_volcanic' ? 1.85 : 1.35;
        const y = ((by + timeSec * rate * sp) % heightSpan) + 0.25;
        arr[ix] = bx + Math.sin(timeSec * 1.1 + ph) * 0.65;
        arr[ix + 1] = y;
        arr[ix + 2] = bz + Math.cos(timeSec * 0.9 + ph) * 0.55;
      } else {
        // Organic gentle curl drift for fireflies, arcane motes, golden pollen & dust
        arr[ix] = bx + Math.sin(timeSec * 0.48 * sp + ph) * 1.15;
        arr[ix + 1] = by + Math.sin(timeSec * 0.72 * sp + ph * 1.3) * 0.62;
        arr[ix + 2] = bz + Math.cos(timeSec * 0.42 * sp + ph * 0.7) * 0.95;
      }
    }
    posAttr.needsUpdate = true;
  };

  return { points, biome, texture: tex, update };
}

/**
 * Builds grounded single-draw-call InstancedMesh perimeter scatter (grass tufts,
 * mossy stones, desert pebbles, snow rocks, or luminous mineral spores) outside
 * hero footprints so every stage feels rich, tactile, and lived-in.
 */
export function createBiomeInstancedScatter(
  desc: SceneDescription3D,
  seed: number,
  monochrome = false,
  isSoftwareGl = false
): THREE.InstancedMesh[] {
  const gt = desc.ground.type;
  if (gt === 'none' || gt === 'water' || gt === 'grid') return [];

  const grassCount = gt === 'grass' ? (isSoftwareGl ? 36 : 72) : 0;
  const rockCount = isSoftwareGl ? 18 : 34;

  const meshes: THREE.InstancedMesh[] = [];
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();

  // 1. Grass blades / meadow tufts (single InstancedMesh draw call)
  if (grassCount > 0) {
    const placements = generateScatterPlacements(desc, seed + 51, grassCount);
    if (placements.length > 0) {
      const geo = new THREE.ConeGeometry(0.11, 0.58, 4);
      geo.translate(0, 0.29, 0);
      const mat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.92,
        metalness: 0.0,
      });
      const inst = new THREE.InstancedMesh(geo, mat, placements.length);
      inst.name = 'ai_scatter_grass';
      const darkG = hexToMonoColor(desc.environment === 'sunset' ? '#2c3d1e' : '#1f4d26', monochrome);
      const lightG = hexToMonoColor(desc.environment === 'sunset' ? '#65752f' : '#3f7d3a', monochrome);
      for (let i = 0; i < placements.length; i++) {
        const p = placements[i];
        dummy.position.set(p.x, 0, p.z);
        dummy.rotation.set(0.08 * (p.tintMix - 0.5), p.rotY, 0.1 * (p.tintMix - 0.5));
        dummy.scale.set(p.scaleX * 1.4, p.scaleY, p.scaleZ * 1.4);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
        tmpColor.copy(darkG).lerp(lightG, p.tintMix);
        inst.setColorAt(i, tmpColor);
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      inst.raycast = () => {};
      inst.userData.aiStaticEnv = true;
      meshes.push(inst);
    }
  }

  // 2. Angular perimeter stones / snow boulders / desert pebbles
  const rockPlacements = generateScatterPlacements(desc, seed + 139, rockCount);
  if (rockPlacements.length > 0) {
    const geo = new THREE.DodecahedronGeometry(0.28, 0);
    geo.translate(0, 0.14, 0);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.88,
      metalness: gt === 'snow' ? 0.06 : 0.04,
    });
    const inst = new THREE.InstancedMesh(geo, mat, rockPlacements.length);
    inst.name = 'ai_scatter_rocks';
    const rockA = hexToMonoColor(
      gt === 'sand' ? '#8c6d4e' : gt === 'snow' ? '#475569' : '#334155',
      monochrome
    );
    const rockB = hexToMonoColor(
      gt === 'sand' ? '#b89468' : gt === 'snow' ? '#94a3b8' : '#57606b',
      monochrome
    );
    for (let i = 0; i < rockPlacements.length; i++) {
      const p = rockPlacements[i];
      dummy.position.set(p.x, 0, p.z);
      dummy.rotation.set(p.tintMix * 0.4, p.rotY, (1 - p.tintMix) * 0.3);
      dummy.scale.set(p.scaleX * 1.15, p.scaleY * 0.56, p.scaleZ * 1.1);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      tmpColor.copy(rockA).lerp(rockB, p.tintMix);
      inst.setColorAt(i, tmpColor);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    inst.raycast = () => {};
    inst.userData.aiStaticEnv = true;
    meshes.push(inst);
  }

  return meshes;
}

/**
 * Convenience builder creating the complete atmospheric upgrade rig (GLSL sky dome,
 * biome particles, and InstancedMesh perimeter scatter) ready to attach to any scene.
 */
export function buildFullAtmosphereRig(
  desc: SceneDescription3D,
  seed: number,
  options: {
    includeSkyDome?: boolean;
    skyRadius?: number;
    monochrome?: boolean;
    isSoftwareGl?: boolean;
  } = {}
): AtmosphereRig {
  const { includeSkyDome = true, skyRadius = 155, monochrome = false, isSoftwareGl = false } = options;
  const group = new THREE.Group();
  group.name = 'ai_atmosphere_rig';
  group.userData.aiStaticEnv = true;

  let skyDome: THREE.Mesh | null = null;
  if (includeSkyDome) {
    skyDome = createAtmosphericSkyDome(desc, seed, skyRadius, monochrome);
    group.add(skyDome);
  }

  const particleBundle = createBiomeParticleSystem(desc, seed, monochrome, isSoftwareGl);
  group.add(particleBundle.points);

  const scatterMeshes = createBiomeInstancedScatter(desc, seed, monochrome, isSoftwareGl);
  for (const m of scatterMeshes) {
    group.add(m);
  }

  const update = (timeSec: number, sunPos?: THREE.Vector3) => {
    if (skyDome && skyDome.material instanceof THREE.ShaderMaterial) {
      skyDome.material.uniforms.uTime.value = timeSec;
      if (sunPos && sunPos.lengthSq() > 0.01) {
        skyDome.material.uniforms.uSunDir.value.copy(sunPos).normalize();
      }
    }
    particleBundle.update(timeSec);
  };

  const dispose = () => {
    if (skyDome) {
      skyDome.geometry?.dispose();
      if (skyDome.material instanceof THREE.Material) skyDome.material.dispose();
    }
    particleBundle.points.geometry?.dispose();
    if (particleBundle.points.material instanceof THREE.Material) {
      particleBundle.points.material.dispose();
    }
    particleBundle.texture?.dispose();
    for (const m of scatterMeshes) {
      m.geometry?.dispose();
      if (m.material instanceof THREE.Material) m.material.dispose();
    }
  };

  return {
    group,
    skyDome,
    particles: particleBundle.points,
    scatterMeshes,
    biome: particleBundle.biome,
    update,
    dispose,
  };
}
