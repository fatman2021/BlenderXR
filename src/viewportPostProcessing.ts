import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export type PostProcessingPresetId =
  | 'clean'
  | 'cinematic'
  | 'architectural'
  | 'macro_dof'
  | 'neon_bloom';

export type PostFxDebugView = 'final' | 'ao' | 'bloom' | 'dof_coc' | 'depth';

export interface PostProcessingConfig {
  enabled: boolean;
  preset: PostProcessingPresetId | 'custom';
  debugView: PostFxDebugView;
  // Bloom (multi-mip HDR UnrealBloomPass)
  bloomEnabled: boolean;
  bloomStrength: number; // 0..3
  bloomRadius: number; // 0..1.5
  bloomThreshold: number; // 0..2
  // Ambient Occlusion (SSAO depth-buffer hemisphere shader)
  aoEnabled: boolean;
  aoIntensity: number; // 0..2
  aoRadius: number; // 0.05..2.0 world units
  aoBias: number; // 0.001..0.15
  // Depth of Field (thin-lens bokeh spiral shader)
  dofEnabled: boolean;
  dofFocusDistance: number; // 0.1..100 m
  dofApertureFStop: number; // 0.7..22
  dofFocalLengthMm: number; // 12..200 mm
  dofMaxBlur: number; // 0..1.0 normalized radius scale
  // Final optical polish & Chapter 10 Color Balance compositing
  vignetteIntensity: number; // 0..1.0
  vignetteOval: number; // 0..1.0 (lens-distortion oval mask shape)
  colorBalanceLift: number; // -0.25..0.25 (shadows)
  colorBalanceGamma: number; // 0.6..1.6 (midtones)
  colorBalanceGain: number; // 0.6..1.8 (highlights)
}

export const DEFAULT_POST_FX_CONFIG: PostProcessingConfig = {
  enabled: true,
  preset: 'cinematic',
  debugView: 'final',
  bloomEnabled: true,
  bloomStrength: 0.35,
  bloomRadius: 0.45,
  bloomThreshold: 0.78,
  aoEnabled: true,
  aoIntensity: 0.72,
  aoRadius: 0.38,
  aoBias: 0.025,
  dofEnabled: false,
  dofFocusDistance: 2.2,
  dofApertureFStop: 2.8,
  dofFocalLengthMm: 50,
  dofMaxBlur: 0.45,
  vignetteIntensity: 0.16,
  vignetteOval: 0.35,
  colorBalanceLift: 0.0,
  colorBalanceGamma: 1.0,
  colorBalanceGain: 1.0,
};

export const POST_FX_PRESETS: Record<PostProcessingPresetId, Omit<PostProcessingConfig, 'preset' | 'debugView'>> = {
  clean: {
    enabled: true,
    bloomEnabled: false,
    bloomStrength: 0.0,
    bloomRadius: 0.3,
    bloomThreshold: 1.0,
    aoEnabled: false,
    aoIntensity: 0.0,
    aoRadius: 0.3,
    aoBias: 0.025,
    dofEnabled: false,
    dofFocusDistance: 2.5,
    dofApertureFStop: 5.6,
    dofFocalLengthMm: 50,
    dofMaxBlur: 0.3,
    vignetteIntensity: 0.0,
    vignetteOval: 0.0,
    colorBalanceLift: 0.0,
    colorBalanceGamma: 1.0,
    colorBalanceGain: 1.0,
  },
  cinematic: {
    enabled: true,
    bloomEnabled: true,
    bloomStrength: 0.35,
    bloomRadius: 0.45,
    bloomThreshold: 0.78,
    aoEnabled: true,
    aoIntensity: 0.72,
    aoRadius: 0.38,
    aoBias: 0.025,
    dofEnabled: false,
    dofFocusDistance: 2.2,
    dofApertureFStop: 2.8,
    dofFocalLengthMm: 50,
    dofMaxBlur: 0.45,
    vignetteIntensity: 0.16,
    vignetteOval: 0.35,
    colorBalanceLift: 0.0,
    colorBalanceGamma: 1.0,
    colorBalanceGain: 1.0,
  },
  architectural: {
    enabled: true,
    bloomEnabled: true,
    bloomStrength: 0.16,
    bloomRadius: 0.32,
    bloomThreshold: 0.95,
    aoEnabled: true,
    aoIntensity: 1.15,
    aoRadius: 0.55,
    aoBias: 0.03,
    dofEnabled: false,
    dofFocusDistance: 4.0,
    dofApertureFStop: 8.0,
    dofFocalLengthMm: 35,
    dofMaxBlur: 0.25,
    vignetteIntensity: 0.08,
    vignetteOval: 0.2,
    colorBalanceLift: -0.02,
    colorBalanceGamma: 0.98,
    colorBalanceGain: 1.05,
  },
  macro_dof: {
    enabled: true,
    bloomEnabled: true,
    bloomStrength: 0.42,
    bloomRadius: 0.52,
    bloomThreshold: 0.72,
    aoEnabled: true,
    aoIntensity: 0.8,
    aoRadius: 0.3,
    aoBias: 0.02,
    dofEnabled: true,
    dofFocusDistance: 1.85,
    dofApertureFStop: 1.8,
    dofFocalLengthMm: 85,
    dofMaxBlur: 0.72,
    vignetteIntensity: 0.22,
    vignetteOval: 0.55,
    colorBalanceLift: -0.03,
    colorBalanceGamma: 0.96,
    colorBalanceGain: 1.08,
  },
  neon_bloom: {
    enabled: true,
    bloomEnabled: true,
    bloomStrength: 1.15,
    bloomRadius: 0.72,
    bloomThreshold: 0.42,
    aoEnabled: true,
    aoIntensity: 0.95,
    aoRadius: 0.42,
    aoBias: 0.025,
    dofEnabled: false,
    dofFocusDistance: 2.4,
    dofApertureFStop: 2.8,
    dofFocalLengthMm: 50,
    dofMaxBlur: 0.4,
    vignetteIntensity: 0.28,
    vignetteOval: 0.65,
    colorBalanceLift: -0.02,
    colorBalanceGamma: 0.95,
    colorBalanceGain: 1.12,
  },
};

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

export function normalizePostFxConfig(
  patch: Partial<PostProcessingConfig>,
  base: PostProcessingConfig = DEFAULT_POST_FX_CONFIG
): PostProcessingConfig {
  const merged: PostProcessingConfig = {
    ...base,
    ...patch,
  };
  merged.bloomStrength = clamp(merged.bloomStrength, 0, 3);
  merged.bloomRadius = clamp(merged.bloomRadius, 0, 1.5);
  merged.bloomThreshold = clamp(merged.bloomThreshold, 0, 2);
  merged.aoIntensity = clamp(merged.aoIntensity, 0, 2);
  merged.aoRadius = clamp(merged.aoRadius, 0.05, 2.0);
  merged.aoBias = clamp(merged.aoBias, 0.001, 0.15);
  merged.dofFocusDistance = clamp(merged.dofFocusDistance, 0.1, 100);
  merged.dofApertureFStop = clamp(merged.dofApertureFStop, 0.7, 22);
  merged.dofFocalLengthMm = clamp(merged.dofFocalLengthMm, 12, 200);
  merged.dofMaxBlur = clamp(merged.dofMaxBlur, 0, 1);
  merged.vignetteIntensity = clamp(merged.vignetteIntensity, 0, 1);
  merged.vignetteOval = clamp(merged.vignetteOval, 0, 1);
  merged.colorBalanceLift = clamp(merged.colorBalanceLift, -0.25, 0.25);
  merged.colorBalanceGamma = clamp(merged.colorBalanceGamma, 0.6, 1.6);
  merged.colorBalanceGain = clamp(merged.colorBalanceGain, 0.6, 1.8);

  if (
    patch.debugView &&
    !['final', 'ao', 'bloom', 'dof_coc', 'depth'].includes(patch.debugView)
  ) {
    merged.debugView = base.debugView;
  }
  if (
    patch.preset &&
    patch.preset !== 'custom' &&
    !(patch.preset in POST_FX_PRESETS)
  ) {
    merged.preset = base.preset;
  }
  return merged;
}

export function applyPostFxPreset(
  preset: PostProcessingPresetId,
  base: PostProcessingConfig = DEFAULT_POST_FX_CONFIG
): PostProcessingConfig {
  const values = POST_FX_PRESETS[preset] ?? POST_FX_PRESETS.cinematic;
  return normalizePostFxConfig(
    {
      ...values,
      preset,
      debugView: base.debugView,
    },
    base
  );
}

/**
 * Pure thin-lens perspective depth linearization matching the GLSL shader.
 */
export function linearizePerspectiveDepth(depth01: number, near: number, far: number): number {
  const d = clamp(depth01, 0, 1);
  const ndcZ = d * 2.0 - 1.0;
  const denom = far + near - ndcZ * (far - near);
  if (Math.abs(denom) < 1e-6) return far;
  return (2.0 * near * far) / denom;
}

export function linearizeOrthoDepth(depth01: number, near: number, far: number): number {
  const d = clamp(depth01, 0, 1);
  return near + d * (far - near);
}

/**
 * Pure thin-lens Circle of Confusion (CoC) calculation matching the Bokeh DOF shader.
 * Returns signed value in [-1, 1]: negative = near foreground blur, positive = far background blur.
 */
export function computeDofCoC(
  depthMeters: number,
  focusDistanceMeters: number,
  apertureFStop: number,
  focalLengthMm: number,
  sensorHeightMm: number = 24.0
): number {
  const z = Math.max(0.05, depthMeters);
  const s = Math.max(0.1, focusDistanceMeters);
  const f = clamp(focalLengthMm, 12, 200) * 0.001; // meters
  const N = clamp(apertureFStop, 0.7, 22);
  const apertureDiam = f / N;
  const denom = Math.max(1e-4, z * Math.max(0.02, s - f));
  const rawCocMeters = (apertureDiam * f * (z - s)) / denom;
  const normalized = rawCocMeters / (sensorHeightMm * 0.0005);
  return clamp(normalized, -1, 1);
}

/**
 * Soft-knee bloom luminance response matching HDR high-pass extraction.
 */
export function computeBloomThresholdCurve(
  luminance: number,
  threshold: number,
  softKnee: number = 0.25
): number {
  const l = Math.max(0, luminance);
  const knee = Math.max(1e-4, threshold * softKnee);
  const soft = clamp((l - threshold + knee) / (2 * knee), 0, 1);
  const contrib = Math.max(l - threshold, soft * soft * knee);
  return l > 1e-5 ? contrib : 0;
}

/**
 * Deterministic Vogel-disk hemisphere offset used by SSAO validation and debugging.
 */
export function computeSsaoHemisphereOffset(
  index: number,
  total: number
): { x: number; y: number; z: number } {
  const n = Math.max(1, total);
  const i = clamp(index, 0, n - 1);
  const goldenAngle = 2.399963229728653;
  const r = Math.sqrt((i + 0.5) / n);
  const theta = i * goldenAngle;
  const x = Math.cos(theta) * r;
  const y = Math.sin(theta) * r;
  const z = Math.sqrt(Math.max(0.01, 1.0 - r * r));
  return { x, y, z };
}

/**
 * Pure Blender-style Color Balance (Lift / Gamma / Gain) transfer matching Chapter 10 compositing.
 */
export function computeColorBalance(
  value: number,
  lift: number = 0,
  gamma: number = 1,
  gain: number = 1
): number {
  const safeLift = clamp(lift, -0.25, 0.25);
  const safeGamma = clamp(gamma, 0.6, 1.6);
  const safeGain = clamp(gain, 0.6, 1.8);
  const lifted = Math.max(0, value * safeGain + safeLift);
  return Math.pow(lifted, 1.0 / safeGamma);
}

/**
 * Pure GLSL definition for Screen-Space Ambient Occlusion (SSAO) with
 * edge-preserving depth-tap normal reconstruction and 12-tap Vogel-disk sampling.
 */
export function buildSsaoShaderDefinition() {
  return {
    name: 'StudioSSAOShader',
    uniforms: {
      tDiffuse: { value: null as THREE.Texture | null },
      tDepth: { value: null as THREE.Texture | null },
      uResolution: { value: new THREE.Vector2(1280, 720) },
      uCameraNear: { value: 0.05 },
      uCameraFar: { value: 200.0 },
      uIsOrtho: { value: 0.0 },
      uAoEnabled: { value: 1.0 },
      uAoIntensity: { value: 0.72 },
      uAoRadius: { value: 0.38 },
      uAoBias: { value: 0.025 },
      uDebugAoOnly: { value: 0.0 },
      uDebugDepthOnly: { value: 0.0 },
      uProjScale: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform sampler2D tDiffuse;
      uniform sampler2D tDepth;
      uniform vec2 uResolution;
      uniform float uCameraNear;
      uniform float uCameraFar;
      uniform float uIsOrtho;
      uniform float uAoEnabled;
      uniform float uAoIntensity;
      uniform float uAoRadius;
      uniform float uAoBias;
      uniform float uDebugAoOnly;
      uniform float uDebugDepthOnly;
      uniform float uProjScale;
      varying vec2 vUv;

      float getLinearDepth(vec2 uv) {
        float d = texture2D(tDepth, clamp(uv, 0.0, 1.0)).x;
        if (uIsOrtho > 0.5) {
          return uCameraNear + d * (uCameraFar - uCameraNear);
        }
        float z = d * 2.0 - 1.0;
        float denom = max(1e-5, uCameraFar + uCameraNear - z * (uCameraFar - uCameraNear));
        return (2.0 * uCameraNear * uCameraFar) / denom;
      }

      vec3 reconstructViewPos(vec2 uv, float linearZ) {
        vec2 ndc = uv * 2.0 - 1.0;
        float aspect = uResolution.x / max(1.0, uResolution.y);
        float halfH = max(0.01, uProjScale);
        if (uIsOrtho > 0.5) {
          return vec3(ndc.x * halfH * aspect, ndc.y * halfH, -linearZ);
        }
        return vec3(ndc.x * halfH * aspect * linearZ, ndc.y * halfH * linearZ, -linearZ);
      }

      vec3 reconstructEdgeAwareNormal(vec2 uv, vec3 centerPos, vec2 texel) {
        vec3 pL = reconstructViewPos(uv - vec2(texel.x, 0.0), getLinearDepth(uv - vec2(texel.x, 0.0)));
        vec3 pR = reconstructViewPos(uv + vec2(texel.x, 0.0), getLinearDepth(uv + vec2(texel.x, 0.0)));
        vec3 pD = reconstructViewPos(uv - vec2(0.0, texel.y), getLinearDepth(uv - vec2(0.0, texel.y)));
        vec3 pU = reconstructViewPos(uv + vec2(0.0, texel.y), getLinearDepth(uv + vec2(0.0, texel.y)));

        vec3 dX = abs(pR.z - centerPos.z) < abs(centerPos.z - pL.z) ? (pR - centerPos) : (centerPos - pL);
        vec3 dY = abs(pU.z - centerPos.z) < abs(centerPos.z - pD.z) ? (pU - centerPos) : (centerPos - pD);
        vec3 n = cross(dX, dY);
        float lenSq = dot(n, n);
        if (lenSq < 1e-8) return vec3(0.0, 0.0, 1.0);
        return normalize(n);
      }

      float hash12(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }

      void main() {
        vec4 baseColor = texture2D(tDiffuse, vUv);
        float rawDepth = texture2D(tDepth, vUv).x;
        float linearZ = getLinearDepth(vUv);

        if (uDebugDepthOnly > 0.5) {
          float normD = clamp((linearZ - uCameraNear) / max(0.01, min(uCameraFar, 18.0) - uCameraNear), 0.0, 1.0);
          float vis = 1.0 - pow(normD, 0.65);
          gl_FragColor = vec4(vec3(vis), 1.0);
          return;
        }

        if (uAoEnabled < 0.5 || (uDebugAoOnly < 0.5 && uAoIntensity <= 0.001)) {
          gl_FragColor = uDebugAoOnly > 0.5 ? vec4(1.0) : baseColor;
          return;
        }

        // Background / sky pixels skip occlusion
        if (rawDepth >= 0.9995) {
          gl_FragColor = uDebugAoOnly > 0.5 ? vec4(1.0) : baseColor;
          return;
        }

        vec2 texel = 1.0 / max(vec2(1.0), uResolution);
        vec3 centerPos = reconstructViewPos(vUv, linearZ);
        vec3 normal = reconstructEdgeAwareNormal(vUv, centerPos, texel);

        float rotAngle = hash12(gl_FragCoord.xy) * 6.28318530718;
        float cs = cos(rotAngle);
        float sn = sin(rotAngle);
        mat2 rot = mat2(cs, -sn, sn, cs);

        float radiusPx = clamp((uAoRadius / max(0.25, linearZ)) * uResolution.y * 0.42, 4.0, 56.0);
        float occlusion = 0.0;
        const int SAMPLES = 12;
        const float GOLDEN_ANGLE = 2.399963229728653;

        for (int i = 0; i < SAMPLES; i++) {
          float fi = float(i);
          float r = sqrt((fi + 0.5) / float(SAMPLES));
          float theta = fi * GOLDEN_ANGLE;
          vec2 dir = rot * vec2(cos(theta), sin(theta));
          vec2 sampleUv = vUv + dir * r * radiusPx * texel;
          float sampleZ = getLinearDepth(sampleUv);
          vec3 samplePos = reconstructViewPos(sampleUv, sampleZ);
          vec3 diff = samplePos - centerPos;
          float dist = length(diff);
          if (dist < 1e-4) continue;
          float ndotl = max(0.0, dot(normal, diff / dist) - uAoBias);
          float rangeCheck = smoothstep(0.0, 1.0, uAoRadius / max(0.001, abs(sampleZ - linearZ)));
          float distFalloff = 1.0 - smoothstep(uAoRadius * 0.35, uAoRadius * 1.45, dist);
          occlusion += ndotl * rangeCheck * distFalloff;
        }

        float ao = clamp(1.0 - (occlusion / float(SAMPLES)) * 2.2, 0.08, 1.0);
        ao = pow(ao, mix(0.65, 1.45, clamp(uAoIntensity * 0.65, 0.0, 1.0)));

        if (uDebugAoOnly > 0.5) {
          gl_FragColor = vec4(vec3(ao), 1.0);
          return;
        }

        float strength = clamp(uAoIntensity, 0.0, 2.0);
        float factor = mix(1.0, ao, clamp(strength, 0.0, 1.0));
        if (strength > 1.0) {
          factor *= mix(1.0, ao, (strength - 1.0) * 0.65);
        }
        gl_FragColor = vec4(baseColor.rgb * factor, baseColor.a);
      }
    `,
  };
}

/**
 * Pure GLSL definition for Thin-Lens Bokeh Depth-of-Field shader with
 * foreground bleed protection and golden-angle spiral disc sampling.
 */
export function buildDepthOfFieldShaderDefinition() {
  return {
    name: 'StudioBokehDOFShader',
    uniforms: {
      tDiffuse: { value: null as THREE.Texture | null },
      tDepth: { value: null as THREE.Texture | null },
      uResolution: { value: new THREE.Vector2(1280, 720) },
      uCameraNear: { value: 0.05 },
      uCameraFar: { value: 200.0 },
      uIsOrtho: { value: 0.0 },
      uDofEnabled: { value: 0.0 },
      uFocusDistance: { value: 2.2 },
      uApertureFStop: { value: 2.8 },
      uFocalLengthMm: { value: 50.0 },
      uMaxBlur: { value: 0.45 },
      uDebugCocOnly: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform sampler2D tDiffuse;
      uniform sampler2D tDepth;
      uniform vec2 uResolution;
      uniform float uCameraNear;
      uniform float uCameraFar;
      uniform float uIsOrtho;
      uniform float uDofEnabled;
      uniform float uFocusDistance;
      uniform float uApertureFStop;
      uniform float uFocalLengthMm;
      uniform float uMaxBlur;
      uniform float uDebugCocOnly;
      varying vec2 vUv;

      float getLinearDepth(vec2 uv) {
        float d = texture2D(tDepth, clamp(uv, 0.0, 1.0)).x;
        if (uIsOrtho > 0.5) {
          return uCameraNear + d * (uCameraFar - uCameraNear);
        }
        float z = d * 2.0 - 1.0;
        float denom = max(1e-5, uCameraFar + uCameraNear - z * (uCameraFar - uCameraNear));
        return (2.0 * uCameraNear * uCameraFar) / denom;
      }

      float computeSignedCoc(float linearZ) {
        float z = max(0.05, linearZ);
        float s = max(0.1, uFocusDistance);
        float f = clamp(uFocalLengthMm, 12.0, 200.0) * 0.001;
        float N = clamp(uApertureFStop, 0.7, 22.0);
        float apertureDiam = f / N;
        float rawCoc = (apertureDiam * f * (z - s)) / max(1e-4, z * max(0.02, s - f));
        return clamp(rawCoc / 0.012, -1.0, 1.0);
      }

      void main() {
        vec4 center = texture2D(tDiffuse, vUv);
        float centerZ = getLinearDepth(vUv);
        float centerCoc = computeSignedCoc(centerZ);

        if (uDebugCocOnly > 0.5) {
          vec3 nearColor = vec3(0.15, 0.85, 1.0);
          vec3 farColor = vec3(1.0, 0.48, 0.12);
          float mag = abs(centerCoc);
          vec3 col = centerCoc < 0.0 ? mix(vec3(0.06), nearColor, mag) : mix(vec3(0.06), farColor, mag);
          float focusBand = 1.0 - smoothstep(0.01, 0.06, mag);
          col += vec3(0.12, 0.9, 0.45) * focusBand * 0.55;
          gl_FragColor = vec4(col, 1.0);
          return;
        }

        if (uDofEnabled < 0.5 || uMaxBlur <= 0.001) {
          gl_FragColor = center;
          return;
        }

        float absCoc = abs(centerCoc);
        float maxRadiusPx = mix(0.0, 14.0, clamp(uMaxBlur, 0.0, 1.0));
        float blurRadiusPx = absCoc * maxRadiusPx;
        if (blurRadiusPx < 0.35) {
          gl_FragColor = center;
          return;
        }

        vec2 texel = 1.0 / max(vec2(1.0), uResolution);
        vec3 accRgb = center.rgb;
        float accW = 1.0;

        const int TAPS = 16;
        const float GOLDEN_ANGLE = 2.399963229728653;

        for (int i = 0; i < TAPS; i++) {
          float fi = float(i);
          float r = sqrt((fi + 0.5) / float(TAPS));
          float theta = fi * GOLDEN_ANGLE;
          vec2 offset = vec2(cos(theta), sin(theta)) * r * blurRadiusPx * texel;
          vec2 sUv = clamp(vUv + offset, 0.0, 1.0);
          vec4 sCol = texture2D(tDiffuse, sUv);
          float sZ = getLinearDepth(sUv);
          float sCoc = abs(computeSignedCoc(sZ));

          // Prevent sharp foreground edges from smearing unnaturally into background blur
          float w = (sZ < centerZ - 0.05) ? smoothstep(0.05, 0.65, sCoc) : 1.0;
          // Bright specular bokeh highlight boost
          float luma = dot(sCol.rgb, vec3(0.2126, 0.7152, 0.0722));
          float bokehBoost = 1.0 + smoothstep(0.65, 1.6, luma) * 1.15;
          float totalW = w * bokehBoost;
          accRgb += sCol.rgb * totalW;
          accW += totalW;
        }

        gl_FragColor = vec4(accRgb / max(1e-4, accW), center.a);
      }
    `,
  };
}

/**
 * Pure GLSL definition for final optical composite (vignette + optional bloom buffer isolation).
 */
export function buildPostFxCompositeShaderDefinition() {
  return {
    name: 'StudioPostFxCompositeShader',
    uniforms: {
      tDiffuse: { value: null as THREE.Texture | null },
      tBloom0: { value: null as THREE.Texture | null },
      tBloom1: { value: null as THREE.Texture | null },
      tBloom2: { value: null as THREE.Texture | null },
      uVignetteIntensity: { value: 0.16 },
      uVignetteOval: { value: 0.35 },
      uColorLift: { value: 0.0 },
      uColorGamma: { value: 1.0 },
      uColorGain: { value: 1.0 },
      uDebugBloomOnly: { value: 0.0 },
      uBloomStrength: { value: 0.35 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform sampler2D tDiffuse;
      uniform sampler2D tBloom0;
      uniform sampler2D tBloom1;
      uniform sampler2D tBloom2;
      uniform float uVignetteIntensity;
      uniform float uVignetteOval;
      uniform float uColorLift;
      uniform float uColorGamma;
      uniform float uColorGain;
      uniform float uDebugBloomOnly;
      uniform float uBloomStrength;
      varying vec2 vUv;

      void main() {
        if (uDebugBloomOnly > 0.5) {
          vec3 b0 = texture2D(tBloom0, vUv).rgb;
          vec3 b1 = texture2D(tBloom1, vUv).rgb;
          vec3 b2 = texture2D(tBloom2, vUv).rgb;
          vec3 bloomSum = (b0 * 0.55 + b1 * 0.8 + b2 * 1.0) * max(0.35, uBloomStrength);
          gl_FragColor = vec4(bloomSum, 1.0);
          return;
        }

        vec4 base = texture2D(tDiffuse, vUv);
        vec3 col = base.rgb;

        // Chapter 10 Color Balance (Lift / Gamma / Gain)
        col = max(vec3(0.0), col * uColorGain + vec3(uColorLift));
        col = pow(col, vec3(1.0 / max(0.4, uColorGamma)));

        // Lens-Distortion Oval Vignette (Chapter 10 composite node graph)
        if (uVignetteIntensity > 0.001) {
          vec2 d = (vUv - 0.5) * 1.45;
          float ovalStretch = mix(1.0, 1.28, clamp(uVignetteOval, 0.0, 1.0));
          d.y *= ovalStretch;
          float edgeStart = mix(0.45, 0.28, clamp(uVignetteOval, 0.0, 1.0));
          float edgeEnd = mix(1.35, 1.15, clamp(uVignetteOval, 0.0, 1.0));
          float vig = 1.0 - smoothstep(edgeStart, edgeEnd, dot(d, d)) * clamp(uVignetteIntensity, 0.0, 1.0);
          col *= vig;
        }
        gl_FragColor = vec4(col, base.a);
      }
    `,
  };
}

class SsaoFromScenePass extends Pass {
  public material: THREE.ShaderMaterial;
  private fsQuad: FullScreenQuad;
  private sceneRT: THREE.WebGLRenderTarget;

  constructor(sceneRT: THREE.WebGLRenderTarget) {
    super();
    this.enabled = true;
    this.needsSwap = true;
    this.clear = false;
    this.sceneRT = sceneRT;
    const def = buildSsaoShaderDefinition();
    this.material = new THREE.ShaderMaterial({
      name: def.name,
      uniforms: THREE.UniformsUtils.clone(def.uniforms),
      vertexShader: def.vertexShader,
      fragmentShader: def.fragmentShader,
      depthTest: false,
      depthWrite: false,
      blending: THREE.NoBlending,
    });
    this.material.uniforms.tDepth.value = sceneRT.depthTexture;
    this.fsQuad = new FullScreenQuad(this.material);
  }

  public override setSize(_width: number, _height: number) {}

  public setSceneRT(sceneRT: THREE.WebGLRenderTarget) {
    this.sceneRT = sceneRT;
    this.material.uniforms.tDepth.value = sceneRT.depthTexture;
  }

  public override render(
    renderer: THREE.WebGLRenderer,
    writeBuffer: THREE.WebGLRenderTarget,
    _readBuffer: THREE.WebGLRenderTarget
  ) {
    this.material.uniforms.tDiffuse.value = this.sceneRT.texture;
    this.material.uniforms.tDepth.value = this.sceneRT.depthTexture;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    renderer.clear(true, true, false);
    this.fsQuad.render(renderer);
  }

  public override dispose() {
    this.fsQuad.dispose();
    this.material.dispose();
  }
}

const _scratchSizeVec = new THREE.Vector2();
const _scratchClearColor = new THREE.Color();

/**
 * Multi-pass Three.js Viewport Post-Processing Pipeline:
 * 1) Offscreen Linear Scene Render + DepthTexture (kept strictly read-only afterwards)
 * 2) Custom SSAO Pass (edge-aware depth normals + Vogel-disk occlusion)
 * 3) Custom Thin-Lens Bokeh Depth-of-Field ShaderPass
 * 4) Multi-Mip HDR UnrealBloomPass
 * 5) Optical Composite + Vignette + Bloom-Buffer Inspector
 * 6) Three.js OutputPass (ACES/AgX tone mapping + sRGB conversion)
 */
export class ViewportPostProcessor {
  public config: PostProcessingConfig;
  private composer: EffectComposer | null = null;
  private sceneRT: THREE.WebGLRenderTarget | null = null;
  private ssaoPass: SsaoFromScenePass | null = null;
  private dofPass: ShaderPass | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private compositePass: ShaderPass | null = null;
  private outputPass: OutputPass | null = null;
  private initializedRenderer: THREE.WebGLRenderer | null = null;
  private width = 0;
  private height = 0;
  private resolutionScale = 1.0;
  private lastRenderMs = 0;
  private frameCounter = 0;

  constructor(initialConfig: Partial<PostProcessingConfig> = {}) {
    this.config = normalizePostFxConfig(initialConfig, DEFAULT_POST_FX_CONFIG);
  }

  public setSoftwareGl(isSoftwareGl: boolean) {
    this.resolutionScale = isSoftwareGl ? 0.5 : 1.0;
  }

  public getConfig(): PostProcessingConfig {
    return { ...this.config };
  }

  public updateConfig(patch: Partial<PostProcessingConfig>): PostProcessingConfig {
    this.config = normalizePostFxConfig(patch, this.config);
    this.applyUniforms();
    return this.getConfig();
  }

  public applyPreset(preset: PostProcessingPresetId): PostProcessingConfig {
    this.config = applyPostFxPreset(preset, this.config);
    this.applyUniforms();
    return this.getConfig();
  }

  public getTelemetry() {
    return {
      enabled: this.config.enabled,
      initialized: this.composer !== null,
      preset: this.config.preset,
      debugView: this.config.debugView,
      width: this.width,
      height: this.height,
      resolutionScale: this.resolutionScale,
      lastRenderMs: Math.round(this.lastRenderMs * 100) / 100,
      frameCounter: this.frameCounter,
      passesActive: {
        ssao: this.config.enabled && this.config.aoEnabled,
        dof: this.config.enabled && this.config.dofEnabled,
        bloom: this.config.enabled && this.config.bloomEnabled,
      },
    };
  }

  private ensurePipeline(renderer: THREE.WebGLRenderer, targetW: number, targetH: number) {
    const safeW = Math.max(2, Math.floor(targetW));
    const safeH = Math.max(2, Math.floor(targetH));

    if (this.initializedRenderer !== renderer) {
      this.dispose();
      this.initializedRenderer = renderer;
    }

    if (this.composer && this.sceneRT && this.width === safeW && this.height === safeH) {
      return;
    }

    if (this.composer && this.sceneRT) {
      this.width = safeW;
      this.height = safeH;
      this.sceneRT.setSize(safeW, safeH);
      this.composer.setSize(safeW, safeH);
      this.ssaoPass?.setSceneRT(this.sceneRT);
      if (this.dofPass) {
        this.dofPass.material.uniforms.tDepth.value = this.sceneRT.depthTexture;
      }
      this.bloomPass?.resolution.set(
        Math.max(2, Math.floor(safeW * 0.5)),
        Math.max(2, Math.floor(safeH * 0.5))
      );
      this.applyUniforms();
      return;
    }

    this.width = safeW;
    this.height = safeH;

    const isWebGL2 = Boolean(renderer.capabilities?.isWebGL2);
    const gl = renderer.getContext() as WebGL2RenderingContext | WebGLRenderingContext;
    const supportsColorBufferFloat =
      isWebGL2 &&
      Boolean(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    const rtType = isWebGL2 && supportsColorBufferFloat ? THREE.HalfFloatType : THREE.UnsignedByteType;

    const depthTexture = new THREE.DepthTexture(safeW, safeH);
    depthTexture.type = isWebGL2 ? THREE.UnsignedIntType : THREE.UnsignedShortType;
    depthTexture.format = THREE.DepthFormat;
    depthTexture.minFilter = THREE.NearestFilter;
    depthTexture.magFilter = THREE.NearestFilter;
    depthTexture.generateMipmaps = false;

    this.sceneRT = new THREE.WebGLRenderTarget(safeW, safeH, {
      type: rtType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: true,
      stencilBuffer: false,
      depthTexture,
    });

    const composerRT = new THREE.WebGLRenderTarget(safeW, safeH, {
      type: rtType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
      stencilBuffer: false,
    });

    this.composer = new EffectComposer(renderer, composerRT);
    this.composer.renderToScreen = false;
    this.composer.setPixelRatio(1);
    this.composer.setSize(safeW, safeH);

    // 1. Custom SSAO pass reading strictly from read-only sceneRT (no feedback loop)
    this.ssaoPass = new SsaoFromScenePass(this.sceneRT);
    this.composer.addPass(this.ssaoPass);

    // 2. Custom Thin-Lens Bokeh Depth-of-Field shader pass (reads read-only sceneRT.depthTexture)
    this.dofPass = new ShaderPass(buildDepthOfFieldShaderDefinition());
    this.dofPass.material.uniforms.tDepth.value = depthTexture;
    this.dofPass.material.depthWrite = false;
    this.dofPass.material.depthTest = false;
    this.dofPass.material.blending = THREE.NoBlending;
    this.composer.addPass(this.dofPass);

    // 3. Multi-mip HDR UnrealBloomPass
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(2, Math.floor(safeW * 0.5)), Math.max(2, Math.floor(safeH * 0.5))),
      this.config.bloomStrength,
      this.config.bloomRadius,
      this.config.bloomThreshold
    );
    this.composer.addPass(this.bloomPass);

    // 4. Composite / Vignette / Bloom Buffer Inspector
    this.compositePass = new ShaderPass(buildPostFxCompositeShaderDefinition());
    this.compositePass.material.depthWrite = false;
    this.compositePass.material.depthTest = false;
    this.compositePass.material.blending = THREE.NoBlending;
    const bloomAny = this.bloomPass as unknown as {
      renderTargetsHorizontal?: THREE.WebGLRenderTarget[];
    };
    const hTargets = bloomAny.renderTargetsHorizontal ?? [];
    if (hTargets[0]) this.compositePass.material.uniforms.tBloom0.value = hTargets[0].texture;
    if (hTargets[1]) this.compositePass.material.uniforms.tBloom1.value = hTargets[1].texture;
    if (hTargets[2]) this.compositePass.material.uniforms.tBloom2.value = hTargets[2].texture;
    this.composer.addPass(this.compositePass);

    // 5. OutputPass executed manually right after composer.render() so it writes
    //    into whichever renderTarget was active on entry (e.g., xrblocks
    //    WebGLRenderTargetCompositor's virtualSceneRenderTarget OR screen null).
    this.outputPass = new OutputPass();
    this.outputPass.material.depthWrite = false;
    this.outputPass.material.depthTest = false;
    this.outputPass.clear = false;

    this.applyUniforms();
  }

  private applyUniforms() {
    const c = this.config;
    if (this.ssaoPass) {
      const u = this.ssaoPass.material.uniforms;
      u.uResolution.value.set(Math.max(1, this.width), Math.max(1, this.height));
      u.uAoEnabled.value = c.enabled && c.aoEnabled && c.debugView !== 'dof_coc' ? 1.0 : 0.0;
      u.uAoIntensity.value = c.aoIntensity;
      u.uAoRadius.value = c.aoRadius;
      u.uAoBias.value = c.aoBias;
      u.uDebugAoOnly.value = c.debugView === 'ao' ? 1.0 : 0.0;
      u.uDebugDepthOnly.value = c.debugView === 'depth' ? 1.0 : 0.0;
    }

    if (this.dofPass) {
      const u = this.dofPass.material.uniforms;
      u.uResolution.value.set(Math.max(1, this.width), Math.max(1, this.height));
      u.uDofEnabled.value =
        c.enabled && c.dofEnabled && c.debugView === 'final' ? 1.0 : 0.0;
      u.uFocusDistance.value = c.dofFocusDistance;
      u.uApertureFStop.value = c.dofApertureFStop;
      u.uFocalLengthMm.value = c.dofFocalLengthMm;
      u.uMaxBlur.value = c.dofMaxBlur;
      u.uDebugCocOnly.value = c.debugView === 'dof_coc' ? 1.0 : 0.0;
    }

    if (this.bloomPass) {
      const shouldRunBloom =
        c.enabled &&
        (c.bloomEnabled || c.debugView === 'bloom') &&
        c.debugView !== 'ao' &&
        c.debugView !== 'depth' &&
        c.debugView !== 'dof_coc';
      this.bloomPass.enabled = shouldRunBloom;
      this.bloomPass.strength = c.bloomStrength;
      this.bloomPass.radius = c.bloomRadius;
      this.bloomPass.threshold = c.bloomThreshold;
    }

    if (this.compositePass) {
      const u = this.compositePass.material.uniforms;
      u.uVignetteIntensity.value = c.debugView === 'final' ? c.vignetteIntensity : 0.0;
      u.uVignetteOval.value = c.vignetteOval;
      u.uColorLift.value = c.debugView === 'final' ? c.colorBalanceLift : 0.0;
      u.uColorGamma.value = c.debugView === 'final' ? c.colorBalanceGamma : 1.0;
      u.uColorGain.value = c.debugView === 'final' ? c.colorBalanceGain : 1.0;
      u.uDebugBloomOnly.value = c.debugView === 'bloom' ? 1.0 : 0.0;
      u.uBloomStrength.value = c.bloomStrength;
    }
  }

  public render(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
    options?: { filmTransparent?: boolean; forceDirect?: boolean }
  ): boolean {
    if (!this.config.enabled || options?.forceDirect) {
      renderer.render(scene, camera);
      return false;
    }

    // Bypass offscreen EffectComposer during active WebXR stereo presentation
    if (renderer.xr?.isPresenting) {
      renderer.render(scene, camera);
      return false;
    }

    renderer.getDrawingBufferSize(_scratchSizeVec);
    const scale = this.resolutionScale;
    const rtW = Math.max(2, Math.floor(_scratchSizeVec.x * scale));
    const rtH = Math.max(2, Math.floor(_scratchSizeVec.y * scale));
    if (rtW < 4 || rtH < 4) {
      renderer.render(scene, camera);
      return false;
    }

    const t0 = performance.now();
    this.ensurePipeline(renderer, rtW, rtH);
    if (!this.composer || !this.sceneRT || !this.ssaoPass || !this.dofPass) {
      renderer.render(scene, camera);
      return false;
    }

    // Sync camera projection parameters into SSAO & DOF shaders
    const isOrtho = (camera as THREE.OrthographicCamera).isOrthographicCamera === true;
    const near = isOrtho
      ? (camera as THREE.OrthographicCamera).near
      : (camera as THREE.PerspectiveCamera).near ?? 0.05;
    const far = isOrtho
      ? (camera as THREE.OrthographicCamera).far
      : (camera as THREE.PerspectiveCamera).far ?? 200.0;
    const projScale = isOrtho
      ? Math.max(0.01, Math.abs((camera as THREE.OrthographicCamera).top || 1.0))
      : Math.tan(THREE.MathUtils.degToRad(((camera as THREE.PerspectiveCamera).fov ?? 50) * 0.5));

    this.ssaoPass.material.uniforms.uCameraNear.value = near;
    this.ssaoPass.material.uniforms.uCameraFar.value = far;
    this.ssaoPass.material.uniforms.uIsOrtho.value = isOrtho ? 1.0 : 0.0;
    this.ssaoPass.material.uniforms.uProjScale.value = projScale;

    this.dofPass.material.uniforms.uCameraNear.value = near;
    this.dofPass.material.uniforms.uCameraFar.value = far;
    this.dofPass.material.uniforms.uIsOrtho.value = isOrtho ? 1.0 : 0.0;

    this.applyUniforms();

    const prevTarget = renderer.getRenderTarget();
    const prevAutoClear = renderer.autoClear;
    const prevAutoClearColor = renderer.autoClearColor;
    const prevAutoClearDepth = renderer.autoClearDepth;
    const prevClearAlpha = renderer.getClearAlpha();
    const prevOutputColorSpace = renderer.outputColorSpace;
    const prevToneMapping = renderer.toneMapping;
    renderer.getClearColor(_scratchClearColor);

    try {
      // Pass 0: Render scene linear HDR + Depth into read-only sceneRT
      renderer.autoClear = true;
      renderer.autoClearColor = true;
      renderer.autoClearDepth = true;
      renderer.setRenderTarget(this.sceneRT);
      if (options?.filmTransparent || !scene.background) {
        renderer.setClearColor(0x000000, 0);
      } else {
        renderer.setClearColor(_scratchClearColor, 1);
      }
      renderer.clear(true, true, false);
      renderer.render(scene, camera);

      // Run SSAO -> Bokeh DOF -> UnrealBloom -> Composite inside composer buffers
      this.composer.renderToScreen = false;
      this.composer.render();

      // Write final pass into the exact render target active on entry:
      // - When prevTarget is an offscreen compositor target (e.g. xrblocks
      //   WebGLRenderTargetCompositor's virtualSceneRenderTarget), keep linear
      //   color space and NoToneMapping because the compositor's fullscreen quad
      //   applies tone mapping + sRGB conversion when presenting to screen.
      // - When prevTarget is null (direct canvas / WebGLDirectCompositor),
      //   apply the renderer's full tone mapping + sRGB transfer directly.
      if (this.outputPass) {
        if (prevTarget !== null) {
          renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
          renderer.toneMapping = THREE.NoToneMapping;
          this.outputPass.material.blending = THREE.NoBlending;
          this.outputPass.material.transparent = false;
          this.outputPass.renderToScreen = false;
          this.outputPass.render(renderer, prevTarget, this.composer.readBuffer, 0, false);
        } else {
          this.outputPass.material.blending = options?.filmTransparent || !scene.background
            ? THREE.NormalBlending
            : THREE.NoBlending;
          this.outputPass.material.transparent = Boolean(options?.filmTransparent || !scene.background);
          this.outputPass.renderToScreen = true;
          this.outputPass.render(renderer, this.composer.writeBuffer, this.composer.readBuffer, 0, false);
        }
      }

      this.frameCounter++;
      this.lastRenderMs = performance.now() - t0;
      return true;
    } catch (err) {
      console.warn('ViewportPostProcessor fallback to direct render:', err);
      renderer.outputColorSpace = prevOutputColorSpace;
      renderer.toneMapping = prevToneMapping;
      renderer.setRenderTarget(prevTarget);
      renderer.autoClear = prevAutoClear;
      renderer.autoClearColor = prevAutoClearColor;
      renderer.autoClearDepth = prevAutoClearDepth;
      renderer.setClearColor(_scratchClearColor, prevClearAlpha);
      renderer.render(scene, camera);
      return false;
    } finally {
      renderer.outputColorSpace = prevOutputColorSpace;
      renderer.toneMapping = prevToneMapping;
      renderer.setRenderTarget(prevTarget);
      renderer.autoClear = prevAutoClear;
      renderer.autoClearColor = prevAutoClearColor;
      renderer.autoClearDepth = prevAutoClearDepth;
      renderer.setClearColor(_scratchClearColor, prevClearAlpha);
    }
  }

  public dispose() {
    this.ssaoPass?.dispose?.();
    this.dofPass?.dispose?.();
    this.bloomPass?.dispose?.();
    this.compositePass?.dispose?.();
    this.outputPass?.dispose?.();
    this.sceneRT?.depthTexture?.dispose();
    this.sceneRT?.dispose();
    this.composer?.dispose();
    this.ssaoPass = null;
    this.dofPass = null;
    this.bloomPass = null;
    this.compositePass = null;
    this.outputPass = null;
    this.sceneRT = null;
    this.composer = null;
    this.width = 0;
    this.height = 0;
  }
}
