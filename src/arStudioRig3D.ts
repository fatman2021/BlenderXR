/**
 * Physical 3D WebXR Spatial Stage Rig mounted directly inside the main Blender XR 3D editor.
 * Renders calibrated floor anchor reticle, 4 corner tracking L-brackets, sleek spatial monitor frames,
 * a translucent capture volume, and live systemic physics & chemistry simulation fields:
 *  - Rain precipitation column (wet friction 0.45x / 1.65x arc conductivity)
 *  - Rising thermal ember / combustion plume
 *  - Flickering conductive lightning arc discharge rings
 *  - Cryo / frost crystalline floor halo (slick ice friction 0.08x)
 *  - Live Physics & Chemistry telemetry monitors on flanking stanchions
 */

import * as THREE from 'three';
import {
  buildDielectricArcBolt,
  buildXrStageMonitorSnapshot,
  computeXrStageParticlePlan,
  createXrEmberBuffer,
  createXrFrostBuffer,
  createXrRainBuffer,
  stepXrFrostField,
  stepXrRainField,
  stepXrThermalPlume,
  type XrStagePhysicsInput,
} from './arStudioStageModel';

export interface ArStudioRigHandle {
  group: THREE.Group;
  update: (
    timeSec: number,
    activeModeLabel: string,
    realityMode: string,
    isVisible: boolean,
    simInput?: Partial<XrStagePhysicsInput>
  ) => void;
  dispose: () => void;
}

function drawMonitorCanvas(
  c: HTMLCanvasElement,
  title: string,
  line1: string,
  line2: string,
  line3: string,
  accent: string
) {
  const ctx = c.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.fillStyle = 'rgba(8, 15, 32, 0.92)';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, c.width - 20, c.height - 20);

  // Subtle spatial calibration grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 1;
  for (let x = 32; x < c.width; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 20);
    ctx.lineTo(x, c.height - 20);
    ctx.stroke();
  }
  for (let y = 32; y < c.height; y += 32) {
    ctx.beginPath();
    ctx.moveTo(20, y);
    ctx.lineTo(c.width - 20, y);
    ctx.stroke();
  }

  ctx.fillStyle = accent;
  ctx.font = 'bold 26px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(title, 32, 60);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '20px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(line1, 32, 114);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '19px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(line2, 32, 156);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '18px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(line3, 32, 198);

  // Calibration reticle corner badge
  ctx.beginPath();
  ctx.arc(450, 56, 15, 0, Math.PI * 2);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(450, 56, 5, 0, Math.PI * 2);
  ctx.fillStyle = accent;
  ctx.fill();
}

function makeMonitorTexture(
  title: string,
  line1: string,
  line2: string,
  line3: string,
  accent: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  drawMonitorCanvas(c, title, line1, line2, line3, accent);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createArStudioPhysicalRig(centerX = 0, floorY = 0, centerZ = -1.3): ArStudioRigHandle {
  const group = new THREE.Group();
  group.name = 'AR_Studio_Physical_Rig';
  group.position.set(centerX, floorY, centerZ);
  group.userData.isArStudioRig = true;
  group.userData.isSupportObject = true;

  const cyanMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 });
  const emeraldMat = new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.65 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.35 });
  const glassFrameMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.4, roughness: 0.45 });

  // 1. Calibrated spatial anchor floor ring + cross ticks
  const outerRing = new THREE.Mesh(new THREE.RingGeometry(1.42, 1.48, 64), cyanMat);
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.008;
  group.add(outerRing);

  const innerRing = new THREE.Mesh(new THREE.RingGeometry(0.92, 0.95, 48), emeraldMat);
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.009;
  group.add(innerRing);

  const pulseRingMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 });
  const pulseRing = new THREE.Mesh(new THREE.RingGeometry(0.56, 0.60, 48), pulseRingMat);
  pulseRing.rotation.x = -Math.PI / 2;
  pulseRing.position.y = 0.01;
  group.add(pulseRing);

  // Cryo / Frost floor condensation sheet (driven by live frost intensity)
  const frostHaloMat = new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const frostHalo = new THREE.Mesh(new THREE.RingGeometry(0.18, 1.40, 48), frostHaloMat);
  frostHalo.rotation.x = -Math.PI / 2;
  frostHalo.position.y = 0.006;
  frostHalo.visible = false;
  group.add(frostHalo);

  // 2. Four spatial corner anchor L-brackets & subtle vertical XR capture stanchions
  const half = 1.38;
  const corners: Array<[number, number]> = [
    [-half, -half],
    [half, -half],
    [half, half],
    [-half, half],
  ];
  for (const [cx, cz] of corners) {
    const sx = cx < 0 ? 1 : -1;
    const sz = cz < 0 ? 1 : -1;

    const footX = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.025, 0.045), cyanMat);
    footX.position.set(cx + sx * 0.14, 0.012, cz);
    const footZ = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.025, 0.28), cyanMat);
    footZ.position.set(cx, 0.012, cz + sz * 0.14);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.42, 8), metalMat);
    post.position.set(cx, 0.21, cz);

    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 10), emeraldMat);
    tip.position.set(cx, 0.43, cz);

    group.add(footX, footZ, post, tip);
  }

  // 3. Two sleek angled physical XR Studio floating calibration monitors flanking the scene
  const leftTex = makeMonitorTexture(
    'WEBXR PHYSICS STAGE',
    'Bodies: 0 (0 dyn) · Coll: 0',
    'KE: 0.0 J · g: -9.81 m/s²',
    'Field: 1.00x μ · Arc 1.00x',
    '#38bdf8'
  );
  const rightTex = makeMonitorTexture(
    'XR STAGE & CHEMISTRY',
    'AR · Studio Stage',
    'Sky: CLEAR (nominal μ)',
    'B:0 S:0 I:0 W:0 · 21°C',
    '#34d399'
  );

  const mkStanchionMonitor = (tex: THREE.CanvasTexture, x: number, z: number, rotY: number) => {
    const mGroup = new THREE.Group();
    mGroup.position.set(x, 0, z);
    mGroup.rotation.y = rotY;

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.03, 18), metalMat);
    base.position.y = 0.015;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 1.05, 10), metalMat);
    pole.position.y = 0.54;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.40, 0.03), glassFrameMat);
    frame.position.set(0, 1.12, 0);
    frame.rotation.x = -0.10;
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.70, 0.35),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.94, side: THREE.DoubleSide })
    );
    screen.position.set(0, 1.12, 0.018);
    screen.rotation.x = -0.10;
    mGroup.add(base, pole, frame, screen);
    return mGroup;
  };

  group.add(mkStanchionMonitor(leftTex, -1.78, -0.55, 0.42));
  group.add(mkStanchionMonitor(rightTex, 1.78, -0.55, -0.42));

  // 4. Translucent overhead spatial capture rim ring
  const topRimMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.22 });
  const topRim = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.01, 8, 64), topRimMat);
  topRim.rotation.x = Math.PI / 2;
  topRim.position.y = 1.95;
  group.add(topRim);

  // 5. Real ballistic precipitation Rain field (gravity + drag + wind + floor splash)
  const rainBuf = createXrRainBuffer(220, 1.32, 2.15);
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainBuf.pos, 3));
  const rainMat = new THREE.PointsMaterial({
    color: 0x7dd3fc,
    size: 0.042,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const rainPoints = new THREE.Points(rainGeo, rainMat);
  rainPoints.visible = false;
  rainPoints.name = 'XR_Stage_Rain_Field';
  group.add(rainPoints);

  // 6. Real buoyancy-driven Thermal Ember / Combustion Plume
  const emberBuf = createXrEmberBuffer(120, 0.85);
  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberBuf.pos, 3));
  const emberMat = new THREE.PointsMaterial({
    color: 0xfb923c,
    size: 0.056,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });
  const emberPoints = new THREE.Points(emberGeo, emberMat);
  emberPoints.visible = false;
  emberPoints.name = 'XR_Stage_Thermal_Plume';
  group.add(emberPoints);

  // 7. Real falling/drifting Cryo Frost crystal field
  const frostBuf = createXrFrostBuffer(110, 1.25);
  const frostGeo = new THREE.BufferGeometry();
  frostGeo.setAttribute('position', new THREE.BufferAttribute(frostBuf.pos, 3));
  const frostMat = new THREE.PointsMaterial({
    color: 0xe0f2fe,
    size: 0.04,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
  });
  const frostPoints = new THREE.Points(frostGeo, frostMat);
  frostPoints.visible = false;
  frostPoints.name = 'XR_Stage_Frost_Field';
  group.add(frostPoints);

  // 8. Real midpoint-displacement dielectric breakdown Lightning Arcs between stanchions & stage
  const boltPairs: Array<[[number, number, number], [number, number, number]]> = [
    [[-half, 0.43, -half], [half, 0.43, half]],
    [[half, 0.43, -half], [-half, 0.43, half]],
    [[-half, 0.43, 0], [0, 1.92, 0]],
  ];
  const arcMat = new THREE.LineBasicMaterial({
    color: 0xc4b5fd,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const arcBolts: Array<{ line: THREE.Line; geo: THREE.BufferGeometry; a: [number, number, number]; b: [number, number, number] }> = [];
  boltPairs.forEach(([a, b], idx) => {
    const arr = buildDielectricArcBolt(a, b, idx + 1, 4, 0.2);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const line = new THREE.Line(geo, arcMat);
    line.visible = false;
    line.name = `XR_Stage_Dielectric_Arc_${idx}`;
    group.add(line);
    arcBolts.push({ line, geo, a, b });
  });

  let lastMonitorKey = '';
  let lastMonitorUpdateSec = -1;
  let lastTimeSec = -1;
  let lastBoltRefreshSec = -1;
  let boltSeed = 1;

  const update = (
    timeSec: number,
    activeModeLabel: string,
    realityMode: string,
    isVisible: boolean,
    simInput?: Partial<XrStagePhysicsInput>
  ) => {
    group.visible = isVisible;
    if (!isVisible) return;

    const dt = lastTimeSec < 0 ? 0.016 : Math.max(0.001, Math.min(0.05, timeSec - lastTimeSec));
    lastTimeSec = timeSec;

    const fullInput: XrStagePhysicsInput = {
      weatherMode: simInput?.weatherMode ?? 'clear',
      chemistry: simInput?.chemistry ?? { burning: 0, electrified: 0, frozen: 0, wet: 0 },
      activeBodyCount: simInput?.activeBodyCount ?? 0,
      dynamicBodyCount: simInput?.dynamicBodyCount ?? 0,
      collisionCount: simInput?.collisionCount ?? 0,
      totalKineticEnergyJ: simInput?.totalKineticEnergyJ ?? 0,
      gravityY: simInput?.gravityY ?? -9.81,
      timeOfDay: simInput?.timeOfDay,
      realityMode,
      environmentName: activeModeLabel,
    };
    const plan = computeXrStageParticlePlan(fullInput);

    cyanMat.color.set(plan.ringColorHex);
    emeraldMat.color.set(plan.accentColorHex);
    pulseRingMat.color.set(plan.ringColorHex);
    topRimMat.color.set(plan.ringColorHex);
    topRimMat.opacity = plan.rainIntensity > 0 || plan.lightningIntensity > 0 ? 0.42 : 0.22;

    pulseRing.scale.setScalar(1 + Math.sin(timeSec * plan.pulseFreqHz) * 0.045);

    // Step real ballistic Rain field obeying active gravityY
    rainPoints.visible = plan.rainIntensity > 0.01;
    if (rainPoints.visible) {
      stepXrRainField(rainBuf, dt, fullInput.gravityY, 0.35, 1.32, 2.2, Math.floor(timeSec * 30));
      (rainGeo.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
    }

    // Step real buoyancy-driven Thermal Ember plume
    emberPoints.visible = plan.emberIntensity > 0.01;
    if (emberPoints.visible) {
      emberMat.opacity = 0.42 + plan.emberIntensity * 0.5;
      stepXrThermalPlume(emberBuf, dt, plan.emberIntensity, 0.2, timeSec, 0.85);
      (emberGeo.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
    }

    // Step real Cryo Frost settling crystals + floor condensation halo
    frostPoints.visible = plan.frostIntensity > 0.01;
    frostHalo.visible = plan.frostIntensity > 0.01;
    if (frostPoints.visible) {
      frostHaloMat.opacity = plan.frostIntensity * 0.26;
      stepXrFrostField(frostBuf, dt, fullInput.gravityY, timeSec, 1.25);
      (frostGeo.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
    }

    // Recompute real midpoint-displacement dielectric breakdown bolts when electrified
    const showArcs = plan.lightningIntensity > 0.01;
    for (const b of arcBolts) b.line.visible = showArcs;
    if (showArcs) {
      arcMat.opacity = Math.min(0.95, 0.45 + plan.lightningIntensity * 0.5);
      if (timeSec - lastBoltRefreshSec >= 0.055) {
        lastBoltRefreshSec = timeSec;
        boltSeed += 1;
        const jit = 0.16 * plan.conductivityRangeMult;
        arcBolts.forEach((b, idx) => {
          const nextArr = buildDielectricArcBolt(b.a, b.b, boltSeed * 3 + idx * 17, 4, jit);
          const posAttr = b.geo.getAttribute('position') as THREE.BufferAttribute;
          (posAttr.array as Float32Array).set(nextArr);
          posAttr.needsUpdate = true;
        });
      }
    }

    // Throttle 2D canvas monitor redraws (~5 Hz or on value change)
    const monitorKey = [
      activeModeLabel,
      realityMode,
      fullInput.weatherMode,
      fullInput.activeBodyCount,
      fullInput.collisionCount,
      Math.round(fullInput.totalKineticEnergyJ),
      fullInput.chemistry.burning,
      fullInput.chemistry.electrified,
      fullInput.chemistry.frozen,
      fullInput.chemistry.wet,
    ].join('|');
    if (monitorKey !== lastMonitorKey || timeSec - lastMonitorUpdateSec > 1.2) {
      lastMonitorKey = monitorKey;
      lastMonitorUpdateSec = timeSec;
      const snap = buildXrStageMonitorSnapshot(fullInput);
      const lc = leftTex.image as HTMLCanvasElement | undefined;
      if (lc) {
        drawMonitorCanvas(lc, snap.leftTitle, snap.leftLine1, snap.leftLine2, snap.leftLine3, snap.leftAccentHex);
        leftTex.needsUpdate = true;
      }
      const rc = rightTex.image as HTMLCanvasElement | undefined;
      if (rc) {
        drawMonitorCanvas(rc, snap.rightTitle, snap.rightLine1, snap.rightLine2, snap.rightLine3, snap.rightAccentHex);
        rightTex.needsUpdate = true;
      }
    }
  };

  const dispose = () => {
    leftTex.dispose();
    rightTex.dispose();
    rainGeo.dispose();
    rainMat.dispose();
    emberGeo.dispose();
    emberMat.dispose();
    frostGeo.dispose();
    frostMat.dispose();
    arcMat.dispose();
    arcBolts.forEach((b) => b.geo.dispose());
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => m.dispose());
      }
    });
  };

  return { group, update, dispose };
}
