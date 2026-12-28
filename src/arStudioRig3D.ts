/**
 * Physical 3D AR Studio Spatial Stage Rig mounted directly inside the main Blender XR 3D editor.
 * Renders calibrated floor anchor reticle, 4 corner tracking L-brackets, sleek spatial monitor frames,
 * and a translucent capture volume framing the work stage without obstructing edited geometry.
 */

import * as THREE from 'three';

export interface ArStudioRigHandle {
  group: THREE.Group;
  update: (timeSec: number, activeModeLabel: string, realityMode: string, isVisible: boolean) => void;
  dispose: () => void;
}

function makeMonitorTexture(title: string, line1: string, line2: string, accent: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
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
    ctx.font = 'bold 28px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(title, 34, 68);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '22px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(line1, 34, 128);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '19px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(line2, 34, 174);

    // Calibration reticle corner badge
    ctx.beginPath();
    ctx.arc(446, 62, 16, 0, Math.PI * 2);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(446, 62, 5, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();
  }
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

  const pulseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.56, 0.60, 48),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 })
  );
  pulseRing.rotation.x = -Math.PI / 2;
  pulseRing.position.y = 0.01;
  group.add(pulseRing);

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
  const leftTex = makeMonitorTexture('AR ANCHOR STAGE', 'Tracking: LOCKED 6-DoF', 'Scale: 1.00m Real-World', '#38bdf8');
  const rightTex = makeMonitorTexture('XR STUDIO MONITOR', 'Reality: AR / VR / XR', 'Passthrough Stage Active', '#34d399');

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
  const topRim = new THREE.Mesh(
    new THREE.TorusGeometry(1.42, 0.01, 8, 64),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.22 })
  );
  topRim.rotation.x = Math.PI / 2;
  topRim.position.y = 1.95;
  group.add(topRim);

  let lastLabel = '';
  const rightScreenCanvasTex = rightTex;

  const update = (timeSec: number, activeModeLabel: string, realityMode: string, isVisible: boolean) => {
    group.visible = isVisible;
    if (!isVisible) return;
    pulseRing.scale.setScalar(1 + Math.sin(timeSec * 2.2) * 0.06);
    innerRing.rotation.z = timeSec * 0.12;

    const labelKey = `${activeModeLabel}|${realityMode}`;
    if (labelKey !== lastLabel) {
      lastLabel = labelKey;
      const c = rightScreenCanvasTex.image as HTMLCanvasElement | undefined;
      const ctx = c?.getContext('2d');
      if (c && ctx) {
        ctx.clearRect(0, 0, c.width, c.height);
        ctx.fillStyle = 'rgba(8, 15, 32, 0.92)';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 6;
        ctx.strokeRect(10, 10, c.width - 20, c.height - 20);
        ctx.fillStyle = '#34d399';
        ctx.font = 'bold 28px ui-sans-serif, system-ui, sans-serif';
        ctx.fillText('XR STUDIO MONITOR', 34, 68);
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '22px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(`Reality: ${realityMode.toUpperCase()} MODE`, 34, 128);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '19px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(`Env: ${activeModeLabel.slice(0, 22)}`, 34, 174);
        rightScreenCanvasTex.needsUpdate = true;
      }
    }
  };

  const dispose = () => {
    leftTex.dispose();
    rightTex.dispose();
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
