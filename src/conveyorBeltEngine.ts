import * as THREE from 'three';
import {
  BlenderSceneObjectType,
  ObjectKeyframeData,
} from './types';
import {
  BlenderObjectDataPayload,
  CurveObjectData,
} from './blenderObjectData';
import {
  ObjectConstraint,
  ObjectModifier,
  createArrayModifier,
  createBevelModifier,
  createBooleanModifier,
  createCurveModifier,
  createMirrorModifier,
  createSolidifyModifier,
} from './riggingConstraintsEngine';

export interface TutorialSceneEntry {
  id: string;
  name: string;
  type: BlenderSceneObjectType;
  object: THREE.Object3D;
  parentId: string | null;
  constraints: ObjectConstraint[];
  modifiers: ObjectModifier[];
  blenderObjectData?: BlenderObjectDataPayload;
}

export interface TutorialConveyorBeltBundle {
  rootId: string;
  beltId: string;
  guideCurveId: string;
  backdropId: string;
  holeCutterId: string;
  cameraId: string;
  boxIds: string[];
  entries: TutorialSceneEntry[];
  presetKeyframes: ObjectKeyframeData[];
  totalFrames: number;
  fps: number;
  beltLoopLength: number;
}

/**
 * Generates closed stadium (pill-shaped) guide curve control points in local XY space.
 */
export function buildStadiumGuideControlPoints(
  halfStraight: number = 0.78,
  radius: number = 0.16,
  arcSteps: number = 5
): Array<[number, number, number]> {
  const pts: Array<[number, number, number]> = [];
  // Top straight edge: left -> right (clockwise loop so +X moves right along top!)
  pts.push([-halfStraight * 0.5, radius, 0]);
  pts.push([0, radius, 0]);
  pts.push([halfStraight * 0.5, radius, 0]);
  // Right semicircle: +90deg down to -90deg
  for (let i = 0; i <= arcSteps; i++) {
    const a = Math.PI * 0.5 - (i / arcSteps) * Math.PI;
    pts.push([
      Number((halfStraight + Math.cos(a) * radius).toFixed(4)),
      Number((Math.sin(a) * radius).toFixed(4)),
      0,
    ]);
  }
  // Bottom straight edge: right -> left
  pts.push([halfStraight * 0.5, -radius, 0]);
  pts.push([0, -radius, 0]);
  pts.push([-halfStraight * 0.5, -radius, 0]);
  // Left semicircle: -90deg up to +90deg
  for (let i = 0; i <= arcSteps; i++) {
    const a = -Math.PI * 0.5 - (i / arcSteps) * Math.PI;
    pts.push([
      Number((-halfStraight + Math.cos(a) * radius).toFixed(4)),
      Number((Math.sin(a) * radius).toFixed(4)),
      0,
    ]);
  }
  return pts;
}

/**
 * Builds the complete Blender "Factory Conveyor Belt Animation Tutorial" scene:
 * - Closed stadium Guide Curve (`Conveyor_Guide_Curve`)
 * - Subdivided slat base mesh with Array -> Solidify (above Curve!) -> Curve modifier stack (`Conveyor_Belt`)
 * - Symmetric industrial frame & rollers (`Conveyor_Frame`) with Mirror + Bevel modifiers
 * - Inset & extruded factory Dispenser Chute with emissive indicator rim (`Dispenser_Chute`)
 * - Extruded Studio Backdrop slab with Boolean Difference pit (`Studio_Backdrop` + `Hole_Cutter`)
 * - 4 Linked-Geometry colorful crates (`Box_01..Box_04`) with staggered looping keyframes
 * - Hero Camera with Depth of Field focused on `Conveyor_Belt`
 */
export function buildTutorialConveyorBeltScene(
  origin: THREE.Vector3 = new THREE.Vector3(0, 0, -1.2)
): TutorialConveyorBeltBundle {
  const uid = `${Date.now().toString(36)}_${Math.floor(Math.random() * 10000)}`;
  const mkId = (slug: string) => `tut_conv_${slug}_${uid}`;

  const totalFrames = 120;
  const fps = 30;
  const beltCenterY = origin.y + 0.42;
  const halfStraight = 0.78;
  const rollerRadius = 0.16;
  const beltWidthZ = 0.42;
  const slatCount = 22;
  const relativeGap = 1.14;

  // 1. Guide Curve (Stadium loop)
  const guideCurveId = mkId('guide_curve');
  const guidePts = buildStadiumGuideControlPoints(halfStraight, rollerRadius, 5);
  const curveObj = new THREE.CatmullRomCurve3(
    guidePts.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    true,
    'centripetal',
    0.5
  );
  const beltLoopLength = curveObj.getLength();
  const slatStride = beltLoopLength / slatCount;
  const slatLen = slatStride / relativeGap;

  const curveData: CurveObjectData = {
    objectKind: 'curve',
    curveType: 'bezier',
    resolutionU: 16,
    bevelDepth: 0,
    extrude: 0,
    cyclic: true,
    controlPoints: guidePts,
  };
  const guideGroup = new THREE.Group();
  guideGroup.name = 'Conveyor_Guide_Curve';
  guideGroup.position.set(origin.x, beltCenterY, origin.z);
  guideGroup.userData.blenderObjectData = curveData;

  // 2. Conveyor Belt (Plane with loop cuts -> Array -> Solidify ABOVE Curve -> Curve)
  const beltId = mkId('belt');
  const slatBaseGeo = new THREE.PlaneGeometry(slatLen, beltWidthZ, 4, 1);
  // Rotate from XY plane into XZ horizontal top plane, shifted so x starts at 0 (Chapter 4 origin alignment!)
  slatBaseGeo.rotateX(-Math.PI * 0.5);
  slatBaseGeo.translate(slatLen * 0.5, 0, 0);

  const beltMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.62,
    metalness: 0.25,
    side: THREE.DoubleSide,
  });
  const beltMesh = new THREE.Mesh(slatBaseGeo, beltMat);
  beltMesh.name = 'Conveyor_Belt';
  beltMesh.position.set(origin.x, beltCenterY, origin.z);
  beltMesh.castShadow = true;
  beltMesh.receiveShadow = true;
  beltMesh.userData.baseGeometry = slatBaseGeo.clone();
  beltMesh.userData.blenderObjectData = {
    objectKind: 'mesh',
    primitiveType: 'plane',
    shadingMode: 'auto_smooth',
    autoSmoothAngleDeg: 60,
    hasMaterialSlot: true,
  };

  const arrMod = createArrayModifier(slatCount, { x: relativeGap, y: 0, z: 0 });
  const solMod = createSolidifyModifier(0.022, 1);
  const crvMod = createCurveModifier(guideCurveId, 'X');
  // Solidify sits ABOVE Curve so thickness bends cleanly around the rollers!
  const beltModifiers: ObjectModifier[] = [arrMod, solMod, crvMod];
  beltMesh.userData.modifiers = beltModifiers;

  // 3. Conveyor Frame & Support Rails (Half-width geometry mirrored across Z + Bevel)
  const frameId = mkId('frame');
  const frameBaseGeo = new THREE.BoxGeometry(halfStraight * 2 + 0.14, 0.26, 0.045);
  // Place rail outside belt width (+Z side; Mirror Z creates -Z side!)
  frameBaseGeo.translate(0, 0, beltWidthZ * 0.5 + 0.032);
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    roughness: 0.35,
    metalness: 0.45,
  });
  const frameMesh = new THREE.Mesh(frameBaseGeo, frameMat);
  frameMesh.name = 'Conveyor_Frame';
  frameMesh.position.set(origin.x, beltCenterY - 0.01, origin.z);
  frameMesh.castShadow = true;
  frameMesh.receiveShadow = true;
  frameMesh.userData.baseGeometry = frameBaseGeo.clone();
  frameMesh.userData.blenderObjectData = {
    objectKind: 'mesh',
    primitiveType: 'cube',
    shadingMode: 'auto_smooth',
    autoSmoothAngleDeg: 180,
    hasMaterialSlot: true,
  };
  const frameModifiers: ObjectModifier[] = [
    createMirrorModifier({ x: false, y: false, z: true }),
    createBevelModifier(0.008, 2, true, 'arc'),
  ];
  frameMesh.userData.modifiers = frameModifiers;

  // Support legs + end rollers grouped on a grounded Support Assembly
  const rollersId = mkId('rollers');
  const rollersGroup = new THREE.Group();
  rollersGroup.name = 'Conveyor_Rollers_And_Legs';
  rollersGroup.position.set(origin.x, origin.y, origin.z);
  const rollerGeo = new THREE.CylinderGeometry(rollerRadius - 0.012, rollerRadius - 0.012, beltWidthZ + 0.05, 20);
  rollerGeo.rotateX(Math.PI * 0.5);
  const rollerMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28, metalness: 0.78 });
  const legGeo = new THREE.BoxGeometry(0.075, beltCenterY - 0.04, 0.075);
  const legMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.5 });

  for (const xSign of [-1, 1]) {
    const roller = new THREE.Mesh(rollerGeo, rollerMat);
    roller.position.set(xSign * halfStraight, beltCenterY - origin.y, 0);
    roller.castShadow = true;
    rollersGroup.add(roller);

    for (const zSign of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(
        xSign * (halfStraight * 0.78),
        (beltCenterY - 0.04 - origin.y) * 0.5,
        zSign * (beltWidthZ * 0.5 + 0.032)
      );
      leg.castShadow = true;
      leg.receiveShadow = true;
      rollersGroup.add(leg);
    }
  }

  // 4. Dispenser Chute (with beveled shell + recessed pocket + glowing emissive strip)
  const chuteId = mkId('dispenser_chute');
  const chuteGroup = new THREE.Group();
  chuteGroup.name = 'Dispenser_Chute';
  chuteGroup.position.set(origin.x - halfStraight - 0.24, origin.y + 0.58, origin.z);

  const chuteBodyGeo = new THREE.BoxGeometry(0.42, 0.56, 0.46);
  const chuteBodyMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    roughness: 0.36,
    metalness: 0.28,
  });
  const chuteMesh = new THREE.Mesh(chuteBodyGeo, chuteBodyMat);
  chuteMesh.position.set(0, 0.2, 0);
  chuteMesh.castShadow = true;
  chuteMesh.receiveShadow = true;
  chuteMesh.userData.baseGeometry = chuteBodyGeo.clone();
  chuteMesh.userData.modifiers = [createBevelModifier(0.015, 2, true, 'arc')];
  chuteMesh.userData.blenderObjectData = {
    objectKind: 'mesh',
    primitiveType: 'cube',
    shadingMode: 'auto_smooth',
    autoSmoothAngleDeg: 180,
    hasMaterialSlot: true,
  };
  chuteGroup.add(chuteMesh);

  // Dark inner mouth recess + glowing emissive beacon rim
  const mouthGeo = new THREE.BoxGeometry(0.06, 0.28, 0.3);
  const mouthMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.9, metalness: 0.1 });
  const mouthMesh = new THREE.Mesh(mouthGeo, mouthMat);
  mouthMesh.position.set(0.19, 0.12, 0);
  chuteGroup.add(mouthMesh);

  const rimGeo = new THREE.BoxGeometry(0.03, 0.035, 0.34);
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: new THREE.Color(0x22d3ee),
    emissiveIntensity: 1.5,
    roughness: 0.2,
    metalness: 0.1,
  });
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.position.set(0.21, 0.29, 0);
  chuteGroup.add(rimMesh);

  // Chute stand column down to y = 0
  const chuteStandGeo = new THREE.BoxGeometry(0.26, 0.58, 0.28);
  const chuteStand = new THREE.Mesh(chuteStandGeo, legMat);
  chuteStand.position.set(-0.04, -0.29, 0);
  chuteStand.castShadow = true;
  chuteStand.receiveShadow = true;
  chuteGroup.add(chuteStand);

  // 5. Studio Backdrop + BoolTool Hole Cutter
  const backdropId = mkId('studio_backdrop');
  const holeCutterId = mkId('hole_cutter');

  const backdropGeo = new THREE.BoxGeometry(4.4, 0.34, 2.4);
  const backdropMat = new THREE.MeshStandardMaterial({
    color: 0x252b38,
    roughness: 0.78,
    metalness: 0.08,
  });
  const backdropMesh = new THREE.Mesh(backdropGeo, backdropMat);
  backdropMesh.name = 'Studio_Backdrop';
  backdropMesh.position.set(origin.x + 0.15, origin.y - 0.17, origin.z);
  backdropMesh.receiveShadow = true;
  backdropMesh.userData.baseGeometry = backdropGeo.clone();
  backdropMesh.userData.modifiers = [createBooleanModifier('difference', holeCutterId)];
  backdropMesh.userData.blenderObjectData = {
    objectKind: 'mesh',
    primitiveType: 'cube',
    shadingMode: 'flat',
    autoSmoothAngleDeg: 30,
    hasMaterialSlot: true,
  };

  const cutterGeo = new THREE.BoxGeometry(0.58, 0.42, 0.62);
  const cutterMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    wireframe: true,
    transparent: true,
    opacity: 0.55,
  });
  const holeCutterMesh = new THREE.Mesh(cutterGeo, cutterMat);
  holeCutterMesh.name = 'Hole_Cutter';
  holeCutterMesh.position.set(origin.x + halfStraight + 0.36, origin.y - 0.17, origin.z);
  holeCutterMesh.userData.isBooleanCutter = true;
  holeCutterMesh.userData.blenderObjectData = {
    objectKind: 'mesh',
    primitiveType: 'cube',
    shadingMode: 'flat',
    autoSmoothAngleDeg: 30,
    hasMaterialSlot: false,
  };

  // 6. 4 Linked-Geometry Toy Crates (`Alt+D` shared baseGeometry + separate staggered animations!)
  const boxSize = 0.19;
  const sharedCrateGeo = new THREE.BoxGeometry(boxSize, boxSize, boxSize);
  // Place origin at bottom of crate (`G -> Z -> 1` in Edit Mode!)
  sharedCrateGeo.translate(0, boxSize * 0.5, 0);

  const boxColors = [0xff6b6b, 0x38bdf8, 0xa3e635, 0xfacc15];
  const boxIds: string[] = [];
  const boxEntries: TutorialSceneEntry[] = [];
  const presetKeyframes: ObjectKeyframeData[] = [];

  const topBeltY = beltCenterY + rollerRadius + 0.022;
  const chuteX = origin.x - halfStraight - 0.16;
  const beltStartX = origin.x - halfStraight + 0.12;
  const beltDropX = origin.x + halfStraight + 0.06;
  const pitX = origin.x + halfStraight + 0.34;
  const pitBottomY = origin.y - 0.34;

  // Compute belt speed from belt's total linear move across 120 frames:
  // `belt` moves -beltLoopLength across 120 frames -> speed per frame = beltLoopLength / 120.
  const beltSpeedPerFrame = beltLoopLength / totalFrames;
  // Ride distance = beltDropX - beltStartX -> exact frame duration so box matches belt speed!
  const rideFrames = Math.max(24, Math.round((beltDropX - beltStartX) / beltSpeedPerFrame));

  // Belt track: constant linear velocity over full 0..120 cycle
  presetKeyframes.push(
    {
      objectId: beltId,
      frame: 0,
      position: new THREE.Vector3(origin.x, beltCenterY, origin.z),
      rotation: new THREE.Euler(0, 0, 0),
      scale: new THREE.Vector3(1, 1, 1),
      interpolation: 'linear',
    },
    {
      objectId: beltId,
      frame: totalFrames,
      position: new THREE.Vector3(origin.x - beltLoopLength, beltCenterY, origin.z),
      rotation: new THREE.Euler(0, 0, 0),
      scale: new THREE.Vector3(1, 1, 1),
      interpolation: 'linear',
    }
  );

  // Template box trajectory spanning ~72 frames, staggered across 4 linked boxes (30-frame phase offset!)
  const templateKeys: Array<{
    f: number;
    x: number;
    y: number;
    rotZ: number;
    scale: number;
    interp: 'bezier' | 'linear';
  }> = [
    { f: 0, x: chuteX, y: topBeltY + 0.01, rotZ: 0, scale: 0.01, interp: 'bezier' },
    { f: 4, x: chuteX + 0.04, y: topBeltY, rotZ: 0, scale: 1.0, interp: 'bezier' },
    { f: 14, x: beltStartX, y: topBeltY, rotZ: 0, scale: 1.0, interp: 'linear' },
    { f: 14 + rideFrames, x: beltDropX, y: topBeltY, rotZ: 0, scale: 1.0, interp: 'bezier' },
    { f: 14 + rideFrames + 18, x: pitX, y: pitBottomY, rotZ: -Math.PI, scale: 1.0, interp: 'bezier' },
    { f: 14 + rideFrames + 22, x: pitX, y: pitBottomY - 0.05, rotZ: -Math.PI, scale: 0.01, interp: 'bezier' },
  ];

  // Helper to evaluate template at modular wrapped phase `[0..totalFrames)`
  const sampleTemplateAtPhase = (phase: number) => {
    const lastT = templateKeys[templateKeys.length - 1];
    if (phase <= templateKeys[0].f) return templateKeys[0];
    if (phase >= lastT.f) return templateKeys[0]; // parked hidden inside dispenser ready for next spawn
    for (let i = 0; i < templateKeys.length - 1; i++) {
      const a = templateKeys[i];
      const b = templateKeys[i + 1];
      if (phase >= a.f && phase <= b.f) {
        const span = Math.max(1e-4, b.f - a.f);
        const alpha = (phase - a.f) / span;
        const t =
          a.interp === 'linear'
            ? alpha
            : alpha < 0.5
              ? 4 * alpha * alpha * alpha
              : 1 - Math.pow(-2 * alpha + 2, 3) / 2;
        return {
          f: phase,
          x: THREE.MathUtils.lerp(a.x, b.x, t),
          y: THREE.MathUtils.lerp(a.y, b.y, t),
          rotZ: THREE.MathUtils.lerp(a.rotZ, b.rotZ, t),
          scale: THREE.MathUtils.lerp(a.scale, b.scale, t),
          interp: a.interp,
        };
      }
    }
    return templateKeys[0];
  };

  for (let i = 0; i < 4; i++) {
    const boxId = mkId(`box_0${i + 1}`);
    boxIds.push(boxId);
    const boxMat = new THREE.MeshStandardMaterial({
      color: boxColors[i],
      roughness: 0.32,
      metalness: 0.12,
    });
    const boxMesh = new THREE.Mesh(sharedCrateGeo.clone(), boxMat);
    boxMesh.name = `Box_0${i + 1}`;
    boxMesh.castShadow = true;
    boxMesh.receiveShadow = true;
    boxMesh.userData.baseGeometry = sharedCrateGeo; // Linked Geometry data (Alt+D)!
    boxMesh.userData.linkedMeshGroup = `conveyor_crates_${uid}`;
    boxMesh.userData.modifiers = [createBevelModifier(0.012, 2, true, 'arc')];
    boxMesh.userData.blenderObjectData = {
      objectKind: 'mesh',
      primitiveType: 'cube',
      shadingMode: 'auto_smooth',
      autoSmoothAngleDeg: 180,
      hasMaterialSlot: true,
    };

    const phaseOffset = i * 30;
    const initial = sampleTemplateAtPhase((0 + phaseOffset) % totalFrames);
    boxMesh.position.set(initial.x, initial.y, origin.z);
    boxMesh.rotation.set(0, 0, initial.rotZ);
    boxMesh.scale.setScalar(initial.scale);

    // Sample dense keyframe curve every 4 frames + exact milestone frames for glitch-free cyclic wrap
    const keyFramesSet = new Set<number>([0, totalFrames]);
    for (let f = 0; f <= totalFrames; f += 4) keyFramesSet.add(f);
    for (const tk of templateKeys) {
      const shifted = ((tk.f - phaseOffset) % totalFrames + totalFrames) % totalFrames;
      keyFramesSet.add(shifted);
    }
    const sortedFrames = Array.from(keyFramesSet).sort((a, b) => a - b);
    for (const f of sortedFrames) {
      const phase = (f + phaseOffset) % totalFrames;
      const sample = sampleTemplateAtPhase(phase);
      presetKeyframes.push({
        objectId: boxId,
        frame: f,
        position: new THREE.Vector3(sample.x, sample.y, origin.z),
        rotation: new THREE.Euler(0, 0, sample.rotZ),
        scale: new THREE.Vector3(sample.scale, sample.scale, sample.scale),
        interpolation: 'linear', // dense curve samples preserve exact ease & drop curvature across cycle boundaries!
      });
    }

    boxEntries.push({
      id: boxId,
      name: boxMesh.name,
      type: 'mesh',
      object: boxMesh,
      parentId: null,
      constraints: [],
      modifiers: boxMesh.userData.modifiers,
      blenderObjectData: boxMesh.userData.blenderObjectData,
    });
  }

  // 7. Hero Camera with Depth of Field focused on `Conveyor_Belt`
  const cameraId = mkId('camera');
  const camGroup = new THREE.Group();
  camGroup.name = 'Conveyor_Camera';
  camGroup.position.set(origin.x + 0.12, origin.y + 1.28, origin.z + 2.15);
  camGroup.lookAt(origin.x + 0.08, beltCenterY, origin.z);
  const camBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.1, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.4, metalness: 0.6 })
  );
  camGroup.add(camBody);
  const camData: BlenderObjectDataPayload = {
    objectKind: 'camera',
    projection: 'perspective',
    focalLengthMm: 50,
    sensorWidthMm: 36,
    clipStart: 0.1,
    clipEnd: 1000,
    dofEnabled: true,
    dofFocusObjectId: beltId,
    dofFocusDistance: Number(camGroup.position.distanceTo(beltMesh.position).toFixed(2)),
    dofFStop: 0.9,
  };
  camGroup.userData.blenderObjectData = camData;

  const entries: TutorialSceneEntry[] = [
    {
      id: guideCurveId,
      name: guideGroup.name,
      type: 'curve',
      object: guideGroup,
      parentId: null,
      constraints: [],
      modifiers: [],
      blenderObjectData: curveData,
    },
    {
      id: beltId,
      name: beltMesh.name,
      type: 'mesh',
      object: beltMesh,
      parentId: null,
      constraints: [],
      modifiers: beltModifiers,
      blenderObjectData: beltMesh.userData.blenderObjectData,
    },
    {
      id: frameId,
      name: frameMesh.name,
      type: 'mesh',
      object: frameMesh,
      parentId: null,
      constraints: [],
      modifiers: frameModifiers,
      blenderObjectData: frameMesh.userData.blenderObjectData,
    },
    {
      id: rollersId,
      name: rollersGroup.name,
      type: 'mesh',
      object: rollersGroup,
      parentId: null,
      constraints: [],
      modifiers: [],
    },
    {
      id: chuteId,
      name: chuteGroup.name,
      type: 'mesh',
      object: chuteGroup,
      parentId: null,
      constraints: [],
      modifiers: [],
    },
    {
      id: backdropId,
      name: backdropMesh.name,
      type: 'mesh',
      object: backdropMesh,
      parentId: null,
      constraints: [],
      modifiers: backdropMesh.userData.modifiers,
      blenderObjectData: backdropMesh.userData.blenderObjectData,
    },
    {
      id: holeCutterId,
      name: holeCutterMesh.name,
      type: 'mesh',
      object: holeCutterMesh,
      parentId: null,
      constraints: [],
      modifiers: [],
      blenderObjectData: holeCutterMesh.userData.blenderObjectData,
    },
    ...boxEntries,
    {
      id: cameraId,
      name: camGroup.name,
      type: 'camera',
      object: camGroup,
      parentId: null,
      constraints: [],
      modifiers: [],
      blenderObjectData: camData,
    },
  ];

  return {
    rootId: beltId,
    beltId,
    guideCurveId,
    backdropId,
    holeCutterId,
    cameraId,
    boxIds,
    entries,
    presetKeyframes,
    totalFrames,
    fps,
    beltLoopLength,
  };
}
