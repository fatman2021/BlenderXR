import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getThemeAssetBundle, RETRO_THEMES } from './retroCompositor';
import { OPTICAL_RENDER_PROFILES, RaytracerEngine } from './raytracerEngine';
import { VgpuViewportController, type VgpuViewportHost } from './vgpuViewportBridge';
import type { RetroOsThemeId } from './types';

function createStubHost() {
  const calls = {
    hdriHorizon: '',
    hdriIntensity: 0,
    bgColor: '',
    materialColor: '',
    proceduralCalls: 0,
  };
  const host: VgpuViewportHost = {
    setBorderColor: () => {},
    setBackgroundColor: (hex) => {
      calls.bgColor = hex;
    },
    setShadingMode: () => {},
    setCameraPose: () => {},
    selectObjectByIndex: () => {},
    setArmClamp: () => {},
    setArmRoll: () => {},
    setArmIK: () => {},
    updateActiveMaterial: (patch) => {
      if (patch.color) calls.materialColor = patch.color;
    },
    applyProceduralMap: () => {
      calls.proceduralCalls += 1;
    },
    applyShaderPreset: () => {},
    spawnPrimitive: () => {},
    spawnLight: () => {},
    startRaytracer: () => {},
    applyHdriEnvironment: (_tex, horizonHex, intensity) => {
      calls.hdriHorizon = horizonHex;
      calls.hdriIntensity = intensity;
    },
    markSceneDirty: () => {},
  };
  return { host, calls };
}

describe('Retro Theme Asset Bundles & Optical Render Profiles', () => {
  it('builds complete themed wallpapers, SVG icons, materials, and HDRI specs for all OS themes', () => {
    const themeIds = Object.keys(RETRO_THEMES) as RetroOsThemeId[];
    assert.ok(themeIds.length >= 8);
    for (const id of themeIds) {
      const bundle = getThemeAssetBundle(id);
      assert.equal(bundle.themeId, id);
      assert.ok(bundle.wallpaperDataUrl.startsWith('data:image/svg+xml'));
      assert.ok(bundle.icons.terminal.startsWith('data:image/svg+xml'));
      assert.ok(bundle.icons.files.startsWith('data:image/svg+xml'));
      assert.ok(bundle.icons.hardware.startsWith('data:image/svg+xml'));
      assert.ok(bundle.icons.multimedia.startsWith('data:image/svg+xml'));
      assert.ok(bundle.hdri.skyZenithHex.startsWith('#'));
      assert.ok(bundle.hdri.intensity > 0);
    }
  });

  it('applies themed HDRI environment, procedural maps, and VGPU framebuffers cleanly', () => {
    const { host, calls } = createStubHost();
    const ctrl = new VgpuViewportController(host);
    const bundle = getThemeAssetBundle('amiga_wb');
    ctrl.applyThemeAssets(bundle);

    assert.equal(calls.hdriHorizon, bundle.hdri.horizonHex);
    assert.equal(calls.hdriIntensity, bundle.hdri.intensity);
    assert.equal(calls.materialColor, bundle.material.albedoHex);
    assert.equal(calls.proceduralCalls, 1);
    assert.equal(ctrl.getFramebuffer('texture').revision >= 1, true);
    assert.equal(ctrl.getFramebuffer('environment').revision >= 1, true);
    assert.equal(ctrl.getFramebuffer('lighting').revision >= 1, true);
  });

  it('supports switching optical lens, volumetric god rays, quantum wavetracing, and caustic profiles', () => {
    const rt = new RaytracerEngine();
    assert.equal(rt.opticalProfile, 'standard_pbr');
    assert.equal(rt.getOpticalProfileSpec().focalMm, 50);

    rt.setOpticalProfile('macro_150mm');
    assert.equal(rt.getOpticalProfileSpec().focalMm, 150);
    assert.equal(rt.getOpticalProfileSpec().apertureFStop, 2.8);

    rt.setOpticalProfile('wide_24mm_godrays');
    assert.ok(rt.getOpticalProfileSpec().volumetricGain > 0.2);

    rt.setOpticalProfile('quantum_wavetracing');
    assert.ok(rt.getOpticalProfileSpec().quantumDispersion > 0.2);

    rt.setOpticalProfile('subsurface_caustics');
    assert.ok(rt.getOpticalProfileSpec().causticBoost >= 0.5);

    rt.setOpticalProfile('thin_film_spectral');
    assert.ok((rt.getOpticalProfileSpec().iridescenceStrength ?? 0) > 0.5);
    assert.equal(Object.keys(OPTICAL_RENDER_PROFILES).length, 6);
  });
});
