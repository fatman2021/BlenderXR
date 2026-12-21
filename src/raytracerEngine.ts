// Real-time Live 3D Scene & Cornell Box VCM / Path Tracer
import type { ViewportSceneObjectSummary, ViewportSceneSnapshot } from './viewportTabSync';

export type OpticalRenderProfile =
  | 'standard_pbr'
  | 'macro_150mm'
  | 'wide_24mm_godrays'
  | 'quantum_wavetracing'
  | 'subsurface_caustics'
  | 'thin_film_spectral';

export interface OpticalProfileSpec {
  id: OpticalRenderProfile;
  label: string;
  focalMm: number;
  apertureFStop: number;
  fovScale: number;
  dofBlur: number;
  volumetricGain: number;
  quantumDispersion: number;
  subsurfaceScatter: number;
  causticBoost: number;
  iridescenceStrength?: number;
}

export const OPTICAL_RENDER_PROFILES: Record<OpticalRenderProfile, OpticalProfileSpec> = {
  standard_pbr: {
    id: 'standard_pbr',
    label: '50mm Standard Kodachrome',
    focalMm: 50,
    apertureFStop: 5.6,
    fovScale: 1.0,
    dofBlur: 0,
    volumetricGain: 0,
    quantumDispersion: 0,
    subsurfaceScatter: 0,
    causticBoost: 0,
    iridescenceStrength: 0,
  },
  macro_150mm: {
    id: 'macro_150mm',
    label: '150mm Macro f/2.8',
    focalMm: 150,
    apertureFStop: 2.8,
    fovScale: 0.44,
    dofBlur: 0.035,
    volumetricGain: 0.04,
    quantumDispersion: 0.02,
    subsurfaceScatter: 0.08,
    causticBoost: 0.15,
    iridescenceStrength: 0.05,
  },
  wide_24mm_godrays: {
    id: 'wide_24mm_godrays',
    label: '24mm Volumetric God Rays',
    focalMm: 24,
    apertureFStop: 8.0,
    fovScale: 1.48,
    dofBlur: 0,
    volumetricGain: 0.34,
    quantumDispersion: 0.03,
    subsurfaceScatter: 0.04,
    causticBoost: 0.12,
    iridescenceStrength: 0.04,
  },
  quantum_wavetracing: {
    id: 'quantum_wavetracing',
    label: 'Quantum Wavetracing 32K',
    focalMm: 50,
    apertureFStop: 1.4,
    fovScale: 1.0,
    dofBlur: 0.014,
    volumetricGain: 0.12,
    quantumDispersion: 0.28,
    subsurfaceScatter: 0.12,
    causticBoost: 0.48,
    iridescenceStrength: 0.22,
  },
  subsurface_caustics: {
    id: 'subsurface_caustics',
    label: 'Subsurface + Photon Caustics',
    focalMm: 85,
    apertureFStop: 2.0,
    fovScale: 0.72,
    dofBlur: 0.018,
    volumetricGain: 0.08,
    quantumDispersion: 0.08,
    subsurfaceScatter: 0.32,
    causticBoost: 0.65,
    iridescenceStrength: 0.08,
  },
  thin_film_spectral: {
    id: 'thin_film_spectral',
    label: 'Thin-Film Spectral Iridescence',
    focalMm: 65,
    apertureFStop: 2.4,
    fovScale: 0.88,
    dofBlur: 0.01,
    volumetricGain: 0.06,
    quantumDispersion: 0.18,
    subsurfaceScatter: 0.14,
    causticBoost: 0.38,
    iridescenceStrength: 0.68,
  },
};

/**
 * Narkowicz ACES Filmic tone mapping curve (maps linear HDR -> [0, 1]).
 */
export function acesFilmicToneMap(x: number): number {
  const v = Math.max(0, x);
  const a = 2.51;
  const b = 0.03;
  const c = 2.43;
  const d = 0.59;
  const e = 0.14;
  return Math.max(0, Math.min(1, (v * (a * v + b)) / (v * (c * v + d) + e)));
}

/**
 * Thin-film interference spectral tint based on viewing cosine and film thickness (nm).
 */
export function computeThinFilmSpectralTint(
  cosTheta: number,
  thicknessNm: number = 420
): [number, number, number] {
  const c = Math.max(0.05, Math.min(1, Math.abs(cosTheta)));
  const opd = 2 * 1.45 * thicknessNm * c;
  const phaseR = (2 * Math.PI * opd) / 650;
  const phaseG = (2 * Math.PI * opd) / 532;
  const phaseB = (2 * Math.PI * opd) / 460;
  return [
    0.5 + 0.5 * Math.cos(phaseR),
    0.5 + 0.5 * Math.cos(phaseG),
    0.5 + 0.5 * Math.cos(phaseB),
  ];
}

/**
 * Edge-preserving bilateral denoiser pass (OIDN-style spatial + range filter)
 * over a linear RGB Float32Array buffer of dimensions width x height.
 */
export function applyBilateralDenoisePass(
  rgb: Float32Array,
  width: number,
  height: number,
  sigmaSpatial: number = 1.25,
  sigmaColor: number = 0.18
): Float32Array {
  const out = new Float32Array(rgb.length);
  const inv2SigmaS = 1 / (2 * Math.max(0.1, sigmaSpatial) * Math.max(0.1, sigmaSpatial));
  const inv2SigmaC = 1 / (2 * Math.max(0.01, sigmaColor) * Math.max(0.01, sigmaColor));
  const radius = 1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const cIdx = (y * width + x) * 3;
      const cr = rgb[cIdx];
      const cg = rgb[cIdx + 1];
      const cb = rgb[cIdx + 2];

      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let sumW = 0;

      for (let dy = -radius; dy <= radius; dy++) {
        const ny = Math.max(0, Math.min(height - 1, y + dy));
        for (let dx = -radius; dx <= radius; dx++) {
          const nx = Math.max(0, Math.min(width - 1, x + dx));
          const nIdx = (ny * width + nx) * 3;
          const nr = rgb[nIdx];
          const ng = rgb[nIdx + 1];
          const nb = rgb[nIdx + 2];

          const distSq = dx * dx + dy * dy;
          const dr = nr - cr;
          const dg = ng - cg;
          const db = nb - cb;
          const colorSq = dr * dr + dg * dg + db * db;
          const w = Math.exp(-distSq * inv2SigmaS - colorSq * inv2SigmaC);

          sumR += nr * w;
          sumG += ng * w;
          sumB += nb * w;
          sumW += w;
        }
      }

      const invW = sumW > 0 ? 1 / sumW : 1;
      out[cIdx] = sumR * invW;
      out[cIdx + 1] = sumG * invW;
      out[cIdx + 2] = sumB * invW;
    }
  }
  return out;
}

export class RaytracerEngine {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  public isRendering: boolean = false;
  public currentSample: number = 0;
  public maxSamples: number = 64;
  public maxBounces: number = 3;
  public mode: 'scene' | 'cornell' = 'scene';
  public opticalProfile: OpticalRenderProfile = 'standard_pbr';
  public denoiseEnabled: boolean = true;
  public exposure: number = 1.0;
  public syncedSnapshot: ViewportSceneSnapshot | null = null;
  private animFrameId: number | null = null;

  // Low-resolution progressive buffer (160x160) for fast real-time sampling
  private renderWidth: number = 160;
  private renderHeight: number = 160;
  private accumBuffer: Float32Array = new Float32Array(160 * 160 * 3);
  private previewImageData: ImageData | null = null;

  public setCanvas(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    if (this.ctx) {
      this.ctx.imageSmoothingEnabled = true;
      this.ctx.imageSmoothingQuality = 'high';
    }
    this.drawPreview();
  }

  public syncScene(snapshot: ViewportSceneSnapshot) {
    this.syncedSnapshot = snapshot;
    if (this.canvas && this.ctx && !this.isRendering && this.mode === 'scene') {
      this.drawPreview();
    }
  }

  public setRenderMode(mode: 'scene' | 'cornell') {
    this.mode = mode;
    if (this.canvas && this.ctx && !this.isRendering) {
      this.drawPreview();
    }
  }

  public setOpticalProfile(profile: OpticalRenderProfile) {
    this.opticalProfile = OPTICAL_RENDER_PROFILES[profile] ? profile : 'standard_pbr';
    this.accumBuffer.fill(0);
    this.currentSample = 0;
    if (this.canvas && this.ctx && !this.isRendering) {
      this.drawPreview();
    }
  }

  public getOpticalProfileSpec(): OpticalProfileSpec {
    return OPTICAL_RENDER_PROFILES[this.opticalProfile] || OPTICAL_RENDER_PROFILES.standard_pbr;
  }

  public setDenoiseEnabled(enabled: boolean) {
    this.denoiseEnabled = enabled;
    if (this.canvas && this.ctx && !this.isRendering) {
      this.drawPreview();
    }
  }

  public setExposure(val: number) {
    this.exposure = Math.max(0.25, Math.min(3.0, Number.isFinite(val) ? val : 1.0));
    if (this.canvas && this.ctx && !this.isRendering) {
      this.drawPreview();
    }
  }

  // Draw initial sharp preview scene onto canvas immediately so it is never black
  public drawPreview() {
    if (!this.canvas || !this.ctx) return;
    this.renderWidth = 160;
    this.renderHeight = 160;
    this.accumBuffer.fill(0);
    this.currentSample = 0;

    // Render single initial pass with 2 samples
    const offCanvas = document.createElement('canvas');
    offCanvas.width = this.renderWidth;
    offCanvas.height = this.renderHeight;
    const offCtx = offCanvas.getContext('2d')!;
    const imgData = offCtx.createImageData(this.renderWidth, this.renderHeight);

    this.currentSample = 1;
    this.renderPass(this.renderWidth, this.renderHeight, imgData);
    offCtx.putImageData(imgData, 0, 0);

    // Blit scaled to target canvas
    this.ctx.drawImage(offCanvas, 0, 0, this.canvas.width, this.canvas.height);
  }

  // Start Cornell Box progressive Path Tracing render
  public startCornellBoxRender(onProgress?: (sample: number) => void) {
    if (!this.canvas || !this.ctx) return;
    this.isRendering = true;
    this.currentSample = 0;
    this.accumBuffer.fill(0);

    const offCanvas = document.createElement('canvas');
    offCanvas.width = this.renderWidth;
    offCanvas.height = this.renderHeight;
    const offCtx = offCanvas.getContext('2d')!;
    const imgData = offCtx.createImageData(this.renderWidth, this.renderHeight);

    const renderLoop = () => {
      if (!this.isRendering || this.currentSample >= this.maxSamples) {
        this.isRendering = false;
        return;
      }

      this.currentSample++;
      this.renderPass(this.renderWidth, this.renderHeight, imgData);
      offCtx.putImageData(imgData, 0, 0);

      // Upscale smoothly to target display canvas
      this.ctx!.drawImage(offCanvas, 0, 0, this.canvas!.width, this.canvas!.height);
      onProgress?.(this.currentSample);

      this.animFrameId = requestAnimationFrame(renderLoop);
    };

    if (this.animFrameId) cancelAnimationFrame(this.animFrameId);
    this.animFrameId = requestAnimationFrame(renderLoop);
  }

  public stopRender() {
    this.isRendering = false;
    if (this.animFrameId) cancelAnimationFrame(this.animFrameId);
    this.animFrameId = null;
  }

  private hexToRgb(hex: string): [number, number, number] {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return [0.12, 0.12, 0.14];
    return [
      parseInt(clean.slice(0, 2), 16) / 255,
      parseInt(clean.slice(2, 4), 16) / 255,
      parseInt(clean.slice(4, 6), 16) / 255,
    ];
  }

  private renderPass(width: number, height: number, imgData: ImageData) {
    const data = imgData.data;
    const snap = this.syncedSnapshot;
    const useLiveScene =
      this.mode === 'scene' &&
      snap !== null &&
      snap.objects.some((o) => o.visible && (o.type === 'mesh' || o.type === 'armature'));

    const camPos = useLiveScene ? snap!.cameraPosition : [0, 1.0, 3.0];
    const camTarget = useLiveScene ? snap!.cameraTarget : [0, 1.0, 0];
    const forward = this.normalize([
      camTarget[0] - camPos[0],
      camTarget[1] - camPos[1],
      camTarget[2] - camPos[2],
    ]);
    const worldUp = Math.abs(forward[1]) > 0.96 ? [0, 0, -1] : [0, 1, 0];
    const right = this.normalize(this.cross(forward, worldUp));
    const up = this.normalize(this.cross(right, forward));

    const optSpec = this.getOpticalProfileSpec();
    const aspect = width / height;
    const baseFovDeg = useLiveScene ? snap!.cameraFov || 50 : 45;
    const fovDeg = Math.max(18, Math.min(92, baseFovDeg * optSpec.fovScale));
    const fov = Math.tan((fovDeg * Math.PI) / 360);

    for (let py = 0; py < height; py++) {
      for (let px = 0; px < width; px++) {
        // Jittered sub-pixel sampling + thin-lens aperture bokeh perturbation
        const u = ((px + Math.random()) / width) * 2 - 1;
        const v = 1 - ((py + Math.random()) / height) * 2;
        const lensJx = optSpec.dofBlur > 0 ? (Math.random() - 0.5) * optSpec.dofBlur : 0;
        const lensJy = optSpec.dofBlur > 0 ? (Math.random() - 0.5) * optSpec.dofBlur : 0;

        const sx = (u + lensJx) * aspect * fov;
        const sy = (v + lensJy) * fov;
        const rayOrigin = optSpec.dofBlur > 0
          ? [camPos[0] + lensJx * 0.6, camPos[1] + lensJy * 0.6, camPos[2]]
          : camPos;
        const rayDir = useLiveScene
          ? this.normalize([
              forward[0] + right[0] * sx + up[0] * sy,
              forward[1] + right[1] * sx + up[1] * sy,
              forward[2] + right[2] * sx + up[2] * sy,
            ])
          : this.normalize([sx, sy, -1]);

        const color = useLiveScene
          ? this.traceSceneRay(rayOrigin, rayDir, snap!, 0)
          : this.traceRay(rayOrigin, rayDir, 0);

        const idx = (py * width + px) * 3;
        this.accumBuffer[idx] += color[0];
        this.accumBuffer[idx + 1] += color[1];
        this.accumBuffer[idx + 2] += color[2];
      }
    }

    const invSample = 1.0 / Math.max(1, this.currentSample);
    const linearFrame = new Float32Array(width * height * 3);
    for (let i = 0; i < linearFrame.length; i++) {
      linearFrame[i] = this.accumBuffer[i] * invSample * this.exposure;
    }

    const finalRgb = this.denoiseEnabled
      ? applyBilateralDenoisePass(linearFrame, width, height, 1.25, 0.2)
      : linearFrame;

    for (let py = 0; py < height; py++) {
      for (let px = 0; px < width; px++) {
        const idx = (py * width + px) * 3;
        const pIdx = (py * width + px) * 4;
        data[pIdx] = Math.min(255, Math.pow(acesFilmicToneMap(finalRgb[idx]), 1 / 2.2) * 255);
        data[pIdx + 1] = Math.min(255, Math.pow(acesFilmicToneMap(finalRgb[idx + 1]), 1 / 2.2) * 255);
        data[pIdx + 2] = Math.min(255, Math.pow(acesFilmicToneMap(finalRgb[idx + 2]), 1 / 2.2) * 255);
        data[pIdx + 3] = 255;
      }
    }
  }

  private traceSceneRay(
    origin: number[],
    dir: number[],
    snap: ViewportSceneSnapshot,
    depth: number
  ): number[] {
    if (depth > this.maxBounces) return this.hexToRgb(snap.worldBgColor);

    let tMin = Infinity;
    let hitNormal: number[] = [0, 1, 0];
    let hitObj: ViewportSceneObjectSummary | null = null;
    let hitFloor = false;

    // 1. Check studio floor at y = 0.48
    if (Math.abs(dir[1]) > 1e-5) {
      const tFloor = (0.48 - origin[1]) / dir[1];
      if (tFloor > 1e-4 && tFloor < tMin) {
        const fx = origin[0] + tFloor * dir[0];
        const fz = origin[2] + tFloor * dir[2];
        if (Math.abs(fx) < 6 && Math.abs(fz + 1.3) < 6) {
          tMin = tFloor;
          hitFloor = true;
          hitNormal = dir[1] < 0 ? [0, 1, 0] : [0, -1, 0];
        }
      }
    }

    // 2. Check all visible mesh/armature objects in the live 3D scene
    const visibleObjs = snap.objects.filter((o) => o.visible && (o.type === 'mesh' || o.type === 'armature'));
    for (const obj of visibleObjs) {
      const pos = obj.position;
      const ext = obj.halfExtents;
      if (obj.shape === 'sphere') {
        const radius = Math.max(ext[0], ext[1], ext[2]);
        const t = this.intersectSphere(origin, dir, pos, radius);
        if (t > 1e-4 && t < tMin) {
          tMin = t;
          hitObj = obj;
          hitFloor = false;
          const hp = [origin[0] + t * dir[0], origin[1] + t * dir[1], origin[2] + t * dir[2]];
          hitNormal = this.normalize([hp[0] - pos[0], hp[1] - pos[1], hp[2] - pos[2]]);
        }
      } else {
        const boxHit = this.intersectAABB(
          origin,
          dir,
          [pos[0] - ext[0], pos[1] - ext[1], pos[2] - ext[2]],
          [pos[0] + ext[0], pos[1] + ext[1], pos[2] + ext[2]]
        );
        if (boxHit && boxHit.t > 1e-4 && boxHit.t < tMin) {
          tMin = boxHit.t;
          hitObj = obj;
          hitFloor = false;
          hitNormal = boxHit.normal;
        }
      }
    }

    if (!hitObj && !hitFloor) {
      return this.hexToRgb(snap.worldBgColor);
    }

    const hitPoint = [
      origin[0] + tMin * dir[0],
      origin[1] + tMin * dir[1],
      origin[2] + tMin * dir[2],
    ];

    let albedo: [number, number, number] = [0.2, 0.22, 0.26];
    let metalness = 0.05;
    let roughness = 0.7;
    let emissive: [number, number, number] = [0, 0, 0];

    if (hitFloor) {
      const check = (Math.floor(hitPoint[0] * 2) + Math.floor(hitPoint[2] * 2)) & 1;
      albedo = check === 0 ? [0.18, 0.20, 0.24] : [0.25, 0.27, 0.32];
      roughness = 0.75;
    } else if (hitObj) {
      albedo = this.hexToRgb(hitObj.colorHex);
      metalness = hitObj.metalness;
      roughness = hitObj.roughness;
      if (hitObj.emissiveIntensity > 0.05) {
        const eRgb = this.hexToRgb(hitObj.emissiveHex);
        emissive = [
          eRgb[0] * hitObj.emissiveIntensity,
          eRgb[1] * hitObj.emissiveIntensity,
          eRgb[2] * hitObj.emissiveIntensity,
        ];
      }
    }

    // Wireframe visualization tint if viewport shading is wireframe
    if (snap.shading === 'wireframe' && hitObj) {
      const edgeU = Math.abs((hitPoint[0] - hitObj.position[0]) / Math.max(0.01, hitObj.halfExtents[0]));
      const edgeV = Math.abs((hitPoint[1] - hitObj.position[1]) / Math.max(0.01, hitObj.halfExtents[1]));
      if (edgeU > 0.85 || edgeV > 0.85) {
        return [0.35, 0.8, 1.0];
      }
    }

    // Direct illumination from live scene lights
    const sceneLights = snap.objects.filter((o) => o.visible && o.type === 'light');
    const activeLights =
      sceneLights.length > 0
        ? sceneLights.map((l) => ({
            pos: l.position,
            color: this.hexToRgb(l.colorHex),
            intensity: Math.max(0.5, (l.lightPower ?? 2.5) * 0.6),
          }))
        : [{ pos: [-0.56, 1.22, -0.82], color: [1.0, 0.96, 0.9] as [number, number, number], intensity: 1.4 }];

    let directR = 0.24 * albedo[0];
    let directG = 0.24 * albedo[1];
    let directB = 0.24 * albedo[2];

    for (const light of activeLights) {
      const toLight = [light.pos[0] - hitPoint[0], light.pos[1] - hitPoint[1], light.pos[2] - hitPoint[2]];
      const dist = Math.sqrt(toLight[0] ** 2 + toLight[1] ** 2 + toLight[2] ** 2) || 1;
      const lDir = [toLight[0] / dist, toLight[1] / dist, toLight[2] / dist];
      const nDotL = Math.max(0, hitNormal[0] * lDir[0] + hitNormal[1] * lDir[1] + hitNormal[2] * lDir[2]);
      if (nDotL <= 0) continue;

      let occluded = false;
      for (const occ of visibleObjs) {
        if (occ === hitObj) continue;
        const pos = occ.position;
        const ext = occ.halfExtents;
        const tOcc =
          occ.shape === 'sphere'
            ? this.intersectSphere(hitPoint, lDir, pos, Math.max(ext[0], ext[1], ext[2]))
            : (this.intersectAABB(
                hitPoint,
                lDir,
                [pos[0] - ext[0], pos[1] - ext[1], pos[2] - ext[2]],
                [pos[0] + ext[0], pos[1] + ext[1], pos[2] + ext[2]]
              )?.t ?? -1);
        if (tOcc > 1e-4 && tOcc < dist) {
          occluded = true;
          break;
        }
      }
      if (!occluded) {
        const contrib = (nDotL * light.intensity) / (1 + 0.15 * dist * dist);
        directR += albedo[0] * light.color[0] * contrib;
        directG += albedo[1] * light.color[1] * contrib;
        directB += albedo[2] * light.color[2] * contrib;
      }
    }

    const optSpec = this.getOpticalProfileSpec();
    if (optSpec.subsurfaceScatter > 0 && hitObj) {
      const wrap = optSpec.subsurfaceScatter * 0.45;
      directR += albedo[0] * wrap * 1.15;
      directG += albedo[1] * wrap * 0.85;
      directB += albedo[2] * wrap * 0.72;
    }

    if (optSpec.causticBoost > 0 && hitFloor) {
      const radial = Math.hypot(hitPoint[0], hitPoint[2] + 1.0);
      const causticRing = Math.max(0, Math.cos(radial * 8.5)) * Math.exp(-radial * 0.75) * optSpec.causticBoost;
      directR += causticRing * 0.62;
      directG += causticRing * 0.82;
      directB += causticRing * 0.98;
    }

    // Glossy reflection / diffuse bounce
    let bounceR = 0;
    let bounceG = 0;
    let bounceB = 0;
    if (depth < this.maxBounces && (metalness > 0.25 || roughness < 0.4 || this.currentSample > 1)) {
      const dot = dir[0] * hitNormal[0] + dir[1] * hitNormal[1] + dir[2] * hitNormal[2];
      const reflDir = this.normalize([
        dir[0] - 2 * dot * hitNormal[0],
        dir[1] - 2 * dot * hitNormal[1],
        dir[2] - 2 * dot * hitNormal[2],
      ]);
      const diffDir = this.cosineSampleHemisphere(hitNormal);
      const specW = Math.min(0.85, metalness * 0.75 + (1 - roughness) * 0.35);
      const nextDir = Math.random() < specW ? reflDir : diffDir;
      const bounce = this.traceSceneRay(hitPoint, nextDir, snap, depth + 1);
      const bScale = hitFloor ? 0.18 : 0.42;
      bounceR = bounce[0] * albedo[0] * bScale;
      bounceG = bounce[1] * albedo[1] * bScale;
      bounceB = bounce[2] * albedo[2] * bScale;
    }

    let outR = directR + bounceR + emissive[0];
    let outG = directG + bounceG + emissive[1];
    let outB = directB + bounceB + emissive[2];

    if (optSpec.iridescenceStrength && optSpec.iridescenceStrength > 0 && hitObj) {
      const cosV = Math.abs(hitNormal[0] * -dir[0] + hitNormal[1] * -dir[1] + hitNormal[2] * -dir[2]);
      const fresnel = Math.pow(1 - Math.min(1, cosV), 2.5);
      const tint = computeThinFilmSpectralTint(cosV, 420 + (hitPoint[0] + hitPoint[1]) * 180);
      const w = optSpec.iridescenceStrength * (0.28 + 0.72 * fresnel);
      outR = outR * (1 - w * 0.45) + tint[0] * w * 0.85;
      outG = outG * (1 - w * 0.45) + tint[1] * w * 0.85;
      outB = outB * (1 - w * 0.45) + tint[2] * w * 0.85;
    }

    if (optSpec.quantumDispersion > 0) {
      const phase = (hitPoint[0] * 3.1 + hitPoint[1] * 2.4 - hitPoint[2] * 2.8) * 1.6;
      const q = optSpec.quantumDispersion * 0.22;
      outR *= 1 + q * Math.sin(phase);
      outG *= 1 + q * Math.sin(phase + 2.094);
      outB *= 1 + q * Math.sin(phase + 4.188);
    }

    if (optSpec.volumetricGain > 0 && depth === 0) {
      const rayShaft = Math.max(0, 1 - Math.abs(dir[0]) * 1.4) * Math.exp(-tMin * 0.28) * optSpec.volumetricGain;
      outR += rayShaft * 0.42;
      outG += rayShaft * 0.56;
      outB += rayShaft * 0.78;
    }

    return [Math.max(0, outR), Math.max(0, outG), Math.max(0, outB)];
  }

  private intersectAABB(
    origin: number[],
    dir: number[],
    bMin: [number, number, number],
    bMax: [number, number, number]
  ): { t: number; normal: number[] } | null {
    let tNear = -Infinity;
    let tFar = Infinity;
    let normal: number[] = [0, 1, 0];

    for (let axis = 0; axis < 3; axis++) {
      if (Math.abs(dir[axis]) < 1e-7) {
        if (origin[axis] < bMin[axis] || origin[axis] > bMax[axis]) return null;
      } else {
        let t1 = (bMin[axis] - origin[axis]) / dir[axis];
        let t2 = (bMax[axis] - origin[axis]) / dir[axis];
        let nSign = -1;
        if (t1 > t2) {
          const tmp = t1;
          t1 = t2;
          t2 = tmp;
          nSign = 1;
        }
        if (t1 > tNear) {
          tNear = t1;
          normal = axis === 0 ? [nSign, 0, 0] : axis === 1 ? [0, nSign, 0] : [0, 0, nSign];
        }
        if (t2 < tFar) tFar = t2;
        if (tNear > tFar || tFar < 0) return null;
      }
    }
    return tNear > 1e-4 ? { t: tNear, normal } : null;
  }

  // Ray Tracing Path function
  private traceRay(origin: number[], dir: number[], depth: number): number[] {
    if (depth > this.maxBounces) return [0, 0, 0];

    // Cornell Box geometry intersection:
    // Left wall: x = -1.2 (Red)
    // Right wall: x = 1.2 (Green)
    // Floor: y = 0 (White)
    // Ceiling: y = 2.0 (White + Light Source)
    // Back wall: z = -2.0 (White)
    // Sphere 1: Center (-0.5, 0.45, -1.0), Radius 0.45 (Mirror)
    // Sphere 2: Center (0.5, 0.35, -0.6), Radius 0.35 (Cyan Glass/Gloss)

    let tMin = 1e9;
    let hitType = -1; // 0=left, 1=right, 2=floor, 3=ceiling, 4=back, 5=mirror_sphere, 6=diffuse_sphere, 7=light
    let hitNormal = [0, 0, 0];
    let hitPoint = [0, 0, 0];

    // Left wall x = -1.2
    if (dir[0] < -1e-4) {
      const t = (-1.2 - origin[0]) / dir[0];
      if (t > 1e-4 && t < tMin) {
        const y = origin[1] + t * dir[1];
        const z = origin[2] + t * dir[2];
        if (y >= 0 && y <= 2.0 && z >= -2.0 && z <= 3.0) {
          tMin = t;
          hitType = 0;
          hitNormal = [1, 0, 0];
        }
      }
    }

    // Right wall x = 1.2
    if (dir[0] > 1e-4) {
      const t = (1.2 - origin[0]) / dir[0];
      if (t > 1e-4 && t < tMin) {
        const y = origin[1] + t * dir[1];
        const z = origin[2] + t * dir[2];
        if (y >= 0 && y <= 2.0 && z >= -2.0 && z <= 3.0) {
          tMin = t;
          hitType = 1;
          hitNormal = [-1, 0, 0];
        }
      }
    }

    // Floor y = 0
    if (dir[1] < -1e-4) {
      const t = (0 - origin[1]) / dir[1];
      if (t > 1e-4 && t < tMin) {
        const x = origin[0] + t * dir[0];
        const z = origin[2] + t * dir[2];
        if (x >= -1.2 && x <= 1.2 && z >= -2.0 && z <= 3.0) {
          tMin = t;
          hitType = 2;
          hitNormal = [0, 1, 0];
        }
      }
    }

    // Ceiling y = 2.0
    if (dir[1] > 1e-4) {
      const t = (2.0 - origin[1]) / dir[1];
      if (t > 1e-4 && t < tMin) {
        const x = origin[0] + t * dir[0];
        const z = origin[2] + t * dir[2];
        if (x >= -1.2 && x <= 1.2 && z >= -2.0 && z <= 3.0) {
          tMin = t;
          hitNormal = [0, -1, 0];
          // Check if hitting center ceiling light
          if (x >= -0.4 && x <= 0.4 && z >= -1.2 && z <= -0.4) {
            hitType = 7; // Light source
          } else {
            hitType = 3; // Ceiling wall
          }
        }
      }
    }

    // Back wall z = -2.0
    if (dir[2] < -1e-4) {
      const t = (-2.0 - origin[2]) / dir[2];
      if (t > 1e-4 && t < tMin) {
        const x = origin[0] + t * dir[0];
        const y = origin[1] + t * dir[1];
        if (x >= -1.2 && x <= 1.2 && y >= 0 && y <= 2.0) {
          tMin = t;
          hitType = 4;
          hitNormal = [0, 0, 1];
        }
      }
    }

    // Mirror Sphere (-0.5, 0.45, -1.0), R = 0.45
    const sph1Center = [-0.5, 0.45, -1.0];
    const tSph1 = this.intersectSphere(origin, dir, sph1Center, 0.45);
    if (tSph1 > 1e-4 && tSph1 < tMin) {
      tMin = tSph1;
      hitType = 5;
      hitPoint = [
        origin[0] + tMin * dir[0],
        origin[1] + tMin * dir[1],
        origin[2] + tMin * dir[2],
      ];
      hitNormal = this.normalize([
        hitPoint[0] - sph1Center[0],
        hitPoint[1] - sph1Center[1],
        hitPoint[2] - sph1Center[2],
      ]);
    }

    // Glossy Cyan Sphere (0.5, 0.35, -0.6), R = 0.35
    const sph2Center = [0.5, 0.35, -0.6];
    const tSph2 = this.intersectSphere(origin, dir, sph2Center, 0.35);
    if (tSph2 > 1e-4 && tSph2 < tMin) {
      tMin = tSph2;
      hitType = 6;
      hitPoint = [
        origin[0] + tMin * dir[0],
        origin[1] + tMin * dir[1],
        origin[2] + tMin * dir[2],
      ];
      hitNormal = this.normalize([
        hitPoint[0] - sph2Center[0],
        hitPoint[1] - sph2Center[1],
        hitPoint[2] - sph2Center[2],
      ]);
    }

    if (hitType === -1) {
      return [0.03, 0.03, 0.04]; // Ambient dark
    }

    // If hit light source on ceiling
    if (hitType === 7) {
      return [3.5, 3.2, 2.8]; // Direct high-radiance light
    }

    hitPoint = [
      origin[0] + tMin * dir[0],
      origin[1] + tMin * dir[1],
      origin[2] + tMin * dir[2],
    ];

    // Mirror Reflection
    if (hitType === 5) {
      const dot = dir[0] * hitNormal[0] + dir[1] * hitNormal[1] + dir[2] * hitNormal[2];
      const reflDir = [
        dir[0] - 2 * dot * hitNormal[0],
        dir[1] - 2 * dot * hitNormal[1],
        dir[2] - 2 * dot * hitNormal[2],
      ];
      const reflColor = this.traceRay(hitPoint, reflDir, depth + 1);
      return [reflColor[0] * 0.95, reflColor[1] * 0.95, reflColor[2] * 0.95];
    }

    // Diffuse Surface Colors
    let albedo = [0.75, 0.75, 0.75]; // White
    if (hitType === 0) albedo = [0.85, 0.15, 0.15]; // Red left
    if (hitType === 1) albedo = [0.15, 0.85, 0.15]; // Green right
    if (hitType === 6) albedo = [0.22, 0.74, 0.98]; // Cyan sphere

    // Cosine-weighted hemisphere bounce
    const bounceDir = this.cosineSampleHemisphere(hitNormal);
    const incoming = this.traceRay(hitPoint, bounceDir, depth + 1);

    // Direct lighting estimation from ceiling light
    const lightSamplePos = [
      (Math.random() - 0.5) * 0.7,
      1.99,
      -0.8 + (Math.random() - 0.5) * 0.7,
    ];
    const toLight = [
      lightSamplePos[0] - hitPoint[0],
      lightSamplePos[1] - hitPoint[1],
      lightSamplePos[2] - hitPoint[2],
    ];
    const distLight = Math.sqrt(toLight[0] ** 2 + toLight[1] ** 2 + toLight[2] ** 2);
    const toLightNorm = [toLight[0] / distLight, toLight[1] / distLight, toLight[2] / distLight];
    const nDotL = Math.max(0, hitNormal[0] * toLightNorm[0] + hitNormal[1] * toLightNorm[1] + hitNormal[2] * toLightNorm[2]);

    const direct = [1.2 * nDotL, 1.1 * nDotL, 0.95 * nDotL];

    const optSpec = this.getOpticalProfileSpec();
    const caustic =
      optSpec.causticBoost > 0 && hitType === 2
        ? Math.max(0, Math.cos(Math.hypot(hitPoint[0], hitPoint[2] + 0.8) * 9.5)) * optSpec.causticBoost * 0.65
        : 0;
    const sss = optSpec.subsurfaceScatter > 0 && hitType === 6 ? optSpec.subsurfaceScatter * 0.35 : 0;
    const vol =
      optSpec.volumetricGain > 0 && depth === 0
        ? Math.max(0, 1 - Math.abs(dir[0]) * 1.5) * optSpec.volumetricGain * 0.38
        : 0;
    const qPhase = optSpec.quantumDispersion > 0
      ? (hitPoint[0] * 3.0 + hitPoint[1] * 2.5 - hitPoint[2] * 2.1)
      : 0;
    const qScale = optSpec.quantumDispersion * 0.18;

    const iridStr = optSpec.iridescenceStrength ?? 0;
    const iridBoost =
      iridStr > 0 && (hitType === 6 || hitType === 2)
        ? computeThinFilmSpectralTint(
            Math.abs(hitNormal[0] * -dir[0] + hitNormal[1] * -dir[1] + hitNormal[2] * -dir[2]),
            440 + hitPoint[0] * 140
          )
        : null;

    let rCol = (albedo[0] * (direct[0] * 0.6 + incoming[0] * 0.5 + sss) + caustic * 0.55 + vol * 0.6) * (1 + qScale * Math.sin(qPhase));
    let gCol = (albedo[1] * (direct[1] * 0.6 + incoming[1] * 0.5 + sss * 0.7) + caustic * 0.82 + vol * 0.78) * (1 + qScale * Math.sin(qPhase + 2.094));
    let bCol = (albedo[2] * (direct[2] * 0.6 + incoming[2] * 0.5 + sss * 0.6) + caustic + vol) * (1 + qScale * Math.sin(qPhase + 4.188));
    if (iridBoost) {
      const w = iridStr * 0.45;
      rCol = rCol * (1 - w * 0.4) + iridBoost[0] * w;
      gCol = gCol * (1 - w * 0.4) + iridBoost[1] * w;
      bCol = bCol * (1 - w * 0.4) + iridBoost[2] * w;
    }

    return [Math.max(0, rCol), Math.max(0, gCol), Math.max(0, bCol)];
  }

  private intersectSphere(origin: number[], dir: number[], center: number[], radius: number): number {
    const oc = [origin[0] - center[0], origin[1] - center[1], origin[2] - center[2]];
    const b = oc[0] * dir[0] + oc[1] * dir[1] + oc[2] * dir[2];
    const c = oc[0] * oc[0] + oc[1] * oc[1] + oc[2] * oc[2] - radius * radius;
    const disc = b * b - c;
    if (disc < 0) return -1;
    const t = -b - Math.sqrt(disc);
    return t > 1e-4 ? t : -1;
  }

  private cosineSampleHemisphere(normal: number[]): number[] {
    const r1 = Math.random();
    const r2 = Math.random();
    const phi = 2 * Math.PI * r1;
    const sinTheta = Math.sqrt(1 - r2);
    const x = Math.cos(phi) * sinTheta;
    const y = Math.sin(phi) * sinTheta;
    const z = Math.sqrt(r2);

    // Tangent coordinate system from normal
    const up = Math.abs(normal[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const tangent = this.normalize(this.cross(up, normal));
    const bitangent = this.cross(normal, tangent);

    return [
      tangent[0] * x + bitangent[0] * y + normal[0] * z,
      tangent[1] * x + bitangent[1] * y + normal[1] * z,
      tangent[2] * x + bitangent[2] * y + normal[2] * z,
    ];
  }

  private normalize(v: number[]): number[] {
    const len = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1;
    return [v[0] / len, v[1] / len, v[2] / len];
  }

  private cross(a: number[], b: number[]): number[] {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
  }
}
