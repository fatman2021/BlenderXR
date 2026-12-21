/**
 * Composite 3D Character Rigs & Scenery Props for Lewis Carroll's:
 *   - Alice's Adventures in Wonderland (1865)
 *   - Through the Looking-Glass, and What Alice Found There (1871)
 *
 * Designed for low-overhead Three.js rendering (software WebGL safe, zero per-frame allocations).
 */
import * as THREE from 'three';
import {
  WonderlandCharacterId,
  WonderlandCharacterSpec,
  WonderlandNarrativeState,
  WonderlandPoseOutput,
  computeCharacterPose,
} from './wonderlandCharacters';

export interface WonderlandCharacterRig3D {
  spec: WonderlandCharacterSpec;
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  armL?: THREE.Group;
  armR?: THREE.Group;
  legL?: THREE.Group;
  legR?: THREE.Group;
  fadeMaterials: THREE.MeshStandardMaterial[];
  grinMesh?: THREE.Mesh;
  hitMesh: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
}

const SHARED_HIT_MAT = new THREE.MeshBasicMaterial({ visible: false });

export function buildWonderlandCharacterRig3D(
  spec: WonderlandCharacterSpec,
  worldX: number,
  worldY: number,
  worldZ: number
): WonderlandCharacterRig3D {
  const root = new THREE.Group();
  root.position.set(worldX, worldY, worldZ);
  root.rotation.y = spec.facingRad;

  const bodyPivot = new THREE.Group();
  const headPivot = new THREE.Group();
  let armL: THREE.Group | undefined;
  let armR: THREE.Group | undefined;
  let legL: THREE.Group | undefined;
  let legR: THREE.Group | undefined;
  const fadeMaterials: THREE.MeshStandardMaterial[] = [];
  let grinMesh: THREE.Mesh | undefined;

  const isCat = spec.id === 'cheshire_cat';
  const mkStd = (color: number, roughness = 0.58, emissive?: number, emissiveIntensity = 0) => {
    const m = new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness: 0.08,
      emissive: emissive ?? color,
      emissiveIntensity: emissiveIntensity > 0 ? emissiveIntensity : 0.16,
      transparent: isCat,
      opacity: 1,
    });
    if (isCat) fadeMaterials.push(m);
    return m;
  };

  const skinMat = mkStd(0xfde6c4, 0.7);
  const hairDark = mkStd(0x1e293b, 0.8);
  const goldMat = mkStd(0xfacc15, 0.3, 0xca8a04, 0.35);

  const attachBipedLimbs = (
    shirtMat: THREE.MeshStandardMaterial,
    legMat: THREE.MeshStandardMaterial,
    legY = 0.42,
    armY = 0.92,
    spreadX = 0.27
  ) => {
    legL = new THREE.Group();
    legL.position.set(-0.11, legY, 0);
    const lM = new THREE.Mesh(new THREE.BoxGeometry(0.14, legY, 0.16), legMat);
    lM.position.y = -legY * 0.5;
    legL.add(lM);

    legR = new THREE.Group();
    legR.position.set(0.11, legY, 0);
    const rM = new THREE.Mesh(new THREE.BoxGeometry(0.14, legY, 0.16), legMat);
    rM.position.y = -legY * 0.5;
    legR.add(rM);

    armL = new THREE.Group();
    armL.position.set(-spreadX, armY, 0);
    const aLM = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.14), shirtMat);
    aLM.position.y = -0.18;
    armL.add(aLM);

    armR = new THREE.Group();
    armR.position.set(spreadX, armY, 0);
    const aRM = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.14), shirtMat);
    aRM.position.y = -0.18;
    armR.add(aRM);

    bodyPivot.add(legL, legR, armL, armR);
  };

  const addEyes = (zOffset: number, eyeColor = 0x0f172a, size = 0.042, yOffset = 0.02) => {
    const eMat = new THREE.MeshBasicMaterial({ color: eyeColor });
    const eL = new THREE.Mesh(new THREE.BoxGeometry(size, size, 0.02), eMat);
    eL.position.set(-0.075, yOffset, zOffset);
    const eR = new THREE.Mesh(new THREE.BoxGeometry(size, size, 0.02), eMat);
    eR.position.set(0.075, yOffset, zOffset);
    headPivot.add(eL, eR);
  };

  if (spec.id === 'white_rabbit') {
    const furMat = mkStd(0xf8fafc, 0.6);
    const coatMat = mkStd(0xdc2626, 0.42);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.46, 0.28), coatMat);
    torso.position.y = 0.56;
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.3), furMat);
    collar.position.y = 0.8;
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), furMat);
    tail.position.set(0, 0.42, -0.18);
    const watch = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 12), goldMat);
    watch.rotation.x = Math.PI / 2;
    watch.position.set(0.22, 0.64, 0.2);

    headPivot.position.set(0, 0.96, 0);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.28, 0.3), furMat);
    const earL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34, 0.06), furMat);
    earL.position.set(-0.08, 0.27, 0);
    const earR = earL.clone();
    earR.position.set(0.08, 0.27, 0);
    const pink = mkStd(0xf472b6, 0.6);
    const inL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.03), pink);
    inL.position.set(-0.08, 0.27, 0.025);
    const inR = inL.clone();
    inR.position.set(0.08, 0.27, 0.025);
    headPivot.add(head, earL, earR, inL, inR);
    addEyes(0.155, 0xdc2626);
    attachBipedLimbs(coatMat, furMat, 0.34, 0.72, 0.26);
    bodyPivot.add(torso, collar, tail, watch, headPivot);
  } else if (spec.id === 'alice') {
    const dressMat = mkStd(0x38bdf8, 0.55);
    const apronMat = mkStd(0xf8fafc, 0.65);
    const hairMat = mkStd(0xfde047, 0.5);
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.36, 0.56, 10), dressMat);
    skirt.position.y = 0.5;
    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.44, 0.28), apronMat);
    apron.position.set(0, 0.48, 0.05);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.22), dressMat);
    torso.position.y = 0.88;

    headPivot.position.set(0, 1.18, 0);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), skinMat);
    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.14), hairMat);
    hairBack.position.set(0, -0.02, -0.11);
    const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.08, 0.3), hairMat);
    hairTop.position.set(0, 0.14, 0);
    const bow = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.08), hairDark);
    bow.position.set(0, 0.17, 0.05);
    headPivot.add(head, hairBack, hairTop, bow);
    addEyes(0.145, 0x0284c7);
    attachBipedLimbs(dressMat, apronMat, 0.3, 0.96, 0.24);
    bodyPivot.add(skirt, apron, torso, headPivot);
  } else if (spec.id === 'caterpillar') {
    const stemMat = mkStd(0xfef3c7, 0.78);
    const capMat = mkStd(0xdc2626, 0.5);
    const spotMat = mkStd(0xf8fafc, 0.6);
    const catMat = mkStd(0x2563eb, 0.5, 0x1d4ed8, 0.25);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.78, 12), stemMat);
    stem.position.y = 0.39;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.48), capMat);
    cap.position.y = 0.74;
    const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), spotMat);
    s1.position.set(-0.34, 1.1, 0.26);
    const s2 = s1.clone();
    s2.position.set(0.32, 1.05, -0.2);
    const s3 = s1.clone();
    s3.position.set(0.05, 1.24, 0.34);

    // Coiled blue caterpillar body + hookah on mushroom crown
    const seg1 = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), catMat);
    seg1.position.set(-0.14, 1.26, -0.05);
    const seg2 = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), catMat);
    seg2.position.set(0.0, 1.38, 0.02);
    const seg3 = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), catMat);
    seg3.position.set(0.08, 1.54, 0.08);
    headPivot.position.set(0.1, 1.72, 0.12);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), catMat);
    headPivot.add(head);
    addEyes(0.17, 0xfef08a, 0.045, 0.03);

    const hookahBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.32, 8), goldMat);
    hookahBowl.position.set(-0.36, 1.32, 0.22);
    const ember = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    ember.position.set(-0.36, 1.52, 0.22);
    const puff = new THREE.Mesh(
      new THREE.TorusGeometry(0.12, 0.028, 6, 12),
      new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.72 })
    );
    puff.rotation.x = Math.PI / 2;
    puff.position.set(0.14, 1.98, 0.28);

    bodyPivot.add(stem, cap, s1, s2, s3, seg1, seg2, seg3, hookahBowl, ember, puff, headPivot);
  } else if (spec.id === 'cheshire_cat') {
    const furMat = mkStd(0xa855f7, 0.45, 0x9333ea, 0.35);
    const stripeMat = mkStd(0xf472b6, 0.45, 0xec4899, 0.3);
    const perchMat = mkStd(0x78350f, 0.8);

    // Oak branch perch (stays opaque even as cat vanishes!)
    const perch = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 1.25, 8), perchMat);
    perch.rotation.z = Math.PI / 2;
    perch.position.y = 0.92;
    root.add(perch);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.3, 0.56), furMat);
    body.position.y = 1.16;
    const stripe1 = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.31, 0.1), stripeMat);
    stripe1.position.set(0, 1.16, 0.1);
    const stripe2 = stripe1.clone();
    stripe2.position.set(0, 1.16, -0.14);
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.55, 8), stripeMat);
    tail.rotation.x = -0.6;
    tail.position.set(0, 1.32, -0.4);

    headPivot.position.set(0, 1.44, 0.28);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.32), furMat);
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 4), stripeMat);
    earL.position.set(-0.11, 0.22, 0);
    const earR = earL.clone();
    earR.position.set(0.11, 0.22, 0);
    headPivot.add(head, earL, earR);
    addEyes(0.165, 0xfef08a, 0.052, 0.05);

    // Glowing Crescent Grin that NEVER fades out even when cat becomes invisible!
    grinMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.13, 0.032, 6, 12, Math.PI),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 1 })
    );
    grinMesh.rotation.z = Math.PI;
    grinMesh.position.set(0, -0.02, 0.18);
    headPivot.add(grinMesh);

    bodyPivot.add(body, stripe1, stripe2, tail, headPivot);
  } else if (spec.id === 'mad_hatter') {
    const suitMat = mkStd(0x16a34a, 0.55);
    const vestMat = mkStd(0x7c3aed, 0.5);
    const hatMat = mkStd(0x15803d, 0.48);
    const ribbonMat = mkStd(0xfde047, 0.35);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.52, 0.28), suitMat);
    torso.position.y = 0.72;
    const vest = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.44, 0.3), vestMat);
    vest.position.y = 0.72;

    headPivot.position.set(0, 1.16, 0);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.28), skinMat);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 12), hatMat);
    brim.position.y = 0.17;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.42, 12), hatMat);
    crown.position.y = 0.39;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.18, 0.1, 12), ribbonMat);
    band.position.y = 0.23;
    const card106 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.03), mkStd(0xfef9c3, 0.4));
    card106.position.set(0.13, 0.29, 0.16);
    headPivot.add(head, brim, crown, band, card106);
    addEyes(0.145, 0x0f172a);
    attachBipedLimbs(suitMat, hairDark, 0.46, 0.94, 0.28);

    // Teacup held in right hand
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.05, 0.1, 8), mkStd(0xf8fafc, 0.3));
    cup.position.set(0, -0.38, 0.12);
    armR?.add(cup);
    bodyPivot.add(torso, vest, headPivot);
  } else if (spec.id === 'march_hare') {
    const coatMat = mkStd(0xb45309, 0.65);
    const furMat = mkStd(0xd97706, 0.72);
    const vestMat = mkStd(0xfef3c7, 0.55);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.28), coatMat);
    torso.position.y = 0.7;
    const vest = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.3), vestMat);
    vest.position.y = 0.7;

    headPivot.position.set(0, 1.12, 0);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.28, 0.3), furMat);
    const earL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.06), furMat);
    earL.position.set(-0.09, 0.32, 0);
    earL.rotation.z = 0.28; // Askew crazy March ears
    const earR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.06), furMat);
    earR.position.set(0.09, 0.3, 0);
    earR.rotation.z = -0.14;
    const straw = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.04, 0.04), goldMat);
    straw.position.set(0, 0.16, 0.06);
    headPivot.add(head, earL, earR, straw);
    addEyes(0.155, 0x451a03);
    attachBipedLimbs(coatMat, furMat, 0.44, 0.92, 0.27);
    bodyPivot.add(torso, vest, headPivot);
  } else if (spec.id === 'dormouse') {
    const potMat = mkStd(0xe2e8f0, 0.28);
    const stripeMat = mkStd(0xec4899, 0.35);
    const mouseMat = mkStd(0x94a3b8, 0.7);
    const teapot = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), potMat);
    teapot.position.y = 0.44;
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.045, 6, 14), stripeMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.44;
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.34, 8), potMat);
    spout.rotation.z = -0.7;
    spout.position.set(0.38, 0.52, 0);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 6, 10), potMat);
    handle.position.set(-0.38, 0.48, 0);
    root.add(teapot, band, spout, handle);

    // Sleepy Dormouse torso & head peeking out of top of teapot
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), mouseMat);
    body.position.y = 0.84;
    headPivot.position.set(0, 1.04, 0.04);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), mouseMat);
    const earL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 10), stripeMat);
    earL.rotation.x = Math.PI / 2;
    earL.position.set(-0.14, 0.14, 0);
    const earR = earL.clone();
    earR.position.set(0.14, 0.14, 0);
    headPivot.add(head, earL, earR);
    addEyes(0.16, 0x0f172a, 0.036, 0.02);
    bodyPivot.add(body, headPivot);
  } else if (spec.id === 'queen_of_hearts') {
    const crimson = mkStd(0xef4444, 0.45);
    const blackVelvet = mkStd(0x0f172a, 0.5);
    const cardWhite = mkStd(0xf8fafc, 0.55);

    const gown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.48, 0.72, 12), crimson);
    gown.position.y = 0.44;
    const cardPanel = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.24), cardWhite);
    cardPanel.position.y = 0.64;
    const heart = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), crimson);
    heart.position.set(0, 0.68, 0.15);
    const ruff = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.08, 12), blackVelvet);
    ruff.position.y = 1.02;

    headPivot.position.set(0, 1.24, 0);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.28), skinMat);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.2, 8), goldMat);
    crown.position.y = 0.24;
    headPivot.add(head, crown);
    addEyes(0.145, 0x7f1d1d);
    attachBipedLimbs(crimson, blackVelvet, 0.24, 0.96, 0.32);

    // Pink flamingo croquet mallet!
    const mallet = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 6), mkStd(0xf472b6, 0.4));
    mallet.position.set(0, -0.32, 0.18);
    armR?.add(mallet);
    bodyPivot.add(gown, cardPanel, heart, ruff, headPivot);
  } else if (spec.id === 'mock_turtle') {
    const shellMat = mkStd(0x0d9488, 0.65);
    const skinTurtle = mkStd(0x854d0e, 0.72);
    const tearMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), shellMat);
    shell.position.y = 0.54;
    const belly = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.28, 12), mkStd(0xfef3c7, 0.65));
    belly.position.y = 0.42;

    headPivot.position.set(0, 0.88, 0.34);
    const calfHead = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.34), skinTurtle);
    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 6), mkStd(0xfef3c7, 0.5));
    hornL.position.set(-0.12, 0.2, 0);
    const hornR = hornL.clone();
    hornR.position.set(0.12, 0.2, 0);
    const tearL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.03), tearMat);
    tearL.position.set(-0.08, -0.05, 0.18);
    headPivot.add(calfHead, hornL, hornR, tearL);
    addEyes(0.175, 0x0f172a, 0.048, 0.04);
    attachBipedLimbs(shellMat, skinTurtle, 0.34, 0.64, 0.36);
    bodyPivot.add(shell, belly, headPivot);
  } else if (spec.id === 'red_queen') {
    const redMat = mkStd(0x991b1b, 0.38);
    const darkRed = mkStd(0x450a0a, 0.45);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.44, 0.72, 14), redMat);
    base.position.y = 0.42;
    const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.32, 14), darkRed);
    waist.position.y = 0.92;

    headPivot.position.set(0, 1.24, 0);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.26), skinMat);
    const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.2, 10), redMat);
    crownBase.position.y = 0.22;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), goldMat);
    finial.position.y = 0.36;
    headPivot.add(head, crownBase, finial);
    addEyes(0.135, 0x1e293b);
    attachBipedLimbs(redMat, darkRed, 0.28, 0.98, 0.26);
    bodyPivot.add(base, waist, headPivot);
  } else if (spec.id === 'white_queen') {
    const ivoryMat = mkStd(0xf8fafc, 0.42);
    const shawlMat = mkStd(0xcbd5e1, 0.7);
    const gown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.44, 0.72, 14), ivoryMat);
    gown.position.y = 0.42;
    const shawl = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.26, 0.34), shawlMat);
    shawl.position.y = 0.92;
    shawl.rotation.z = 0.12; // Slightly askew crooked shawl

    headPivot.position.set(0, 1.24, 0);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.26), skinMat);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.2, 10), ivoryMat);
    crown.position.y = 0.22;
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), mkStd(0x60a5fa, 0.25, 0x3b82f6, 0.4));
    pearl.position.y = 0.36;
    headPivot.add(head, crown, pearl);
    addEyes(0.135, 0x1e40af);
    attachBipedLimbs(ivoryMat, shawlMat, 0.28, 0.98, 0.26);
    bodyPivot.add(gown, shawl, headPivot);
  } else if (spec.id === 'humpty_dumpty') {
    const brickMat = mkStd(0xb91c1c, 0.78);
    const eggMat = mkStd(0xfef3c7, 0.32);
    const cravatMat = mkStd(0x2563eb, 0.4);

    // Narrow brick wall beneath Humpty
    const wall = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.85, 0.42), brickMat);
    wall.position.y = 0.425;
    const mortar = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.08, 0.46), mkStd(0xe2e8f0, 0.7));
    mortar.position.y = 0.84;
    root.add(wall, mortar);

    // Egg torso sitting high on the brick wall
    const egg = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), eggMat);
    egg.scale.set(0.92, 1.28, 0.88);
    egg.position.y = 1.38;
    const cravat = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 6, 12), cravatMat);
    cravat.rotation.x = Math.PI / 2;
    cravat.position.y = 1.2;

    headPivot.position.set(0, 1.56, 0);
    const bowKnot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.08), cravatMat);
    bowKnot.position.set(0, -0.32, 0.36);
    headPivot.add(bowKnot);
    addEyes(0.36, 0x0f172a, 0.055, 0.02);
    attachBipedLimbs(eggMat, brickMat, 0.94, 1.36, 0.42);
    bodyPivot.add(egg, cravat, headPivot);
  } else if (spec.id === 'tweedledum' || spec.id === 'tweedledee') {
    const shirt = mkStd(0xfef08a, 0.55);
    const pants = mkStd(spec.id === 'tweedledum' ? 0xdc2626 : 0x2563eb, 0.55);
    const capMat = mkStd(0x0f172a, 0.65);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), pants);
    belly.position.y = 0.62;
    const tunic = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.34, 12), shirt);
    tunic.position.y = 0.84;

    headPivot.position.set(0, 1.15, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), skinMat);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.1, 10), capMat);
    cap.position.y = 0.17;
    const prop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.14, 6),
      mkStd(spec.id === 'tweedledum' ? 0xef4444 : 0x3b82f6, 0.4)
    );
    prop.position.y = 0.26;
    headPivot.add(head, cap, prop);
    addEyes(0.21, 0x0f172a);
    attachBipedLimbs(shirt, pants, 0.38, 0.88, 0.38);
    bodyPivot.add(belly, tunic, headPivot);
  } else if (spec.id === 'white_knight') {
    const horseMat = mkStd(0xf8fafc, 0.5);
    const armorMat = mkStd(0xcbd5e1, 0.35);
    const tinMat = mkStd(0xf59e0b, 0.35);

    // White steed carrying eccentric contraptions
    const hBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.86), horseMat);
    hBody.position.y = 0.62;
    const hNeck = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.42, 0.22), horseMat);
    hNeck.position.set(0, 0.96, 0.34);
    hNeck.rotation.x = 0.28;
    const hHead = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.34), horseMat);
    hHead.position.set(0, 1.14, 0.46);
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 10), tinMat);
    dish.position.set(0.28, 0.68, -0.18); // Upside-down pudding dish
    const beehive = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.18, 8), goldMat);
    beehive.position.set(-0.28, 0.68, -0.18);
    root.add(hBody, hNeck, hHead, dish, beehive);

    for (const [lx, lz] of [
      [-0.16, -0.32],
      [0.16, -0.32],
      [-0.16, 0.3],
      [0.16, 0.3],
    ]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.44, 0.11), horseMat);
      leg.position.set(lx, 0.22, lz);
      const anklet = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.14), goldMat);
      anklet.position.set(lx, 0.1, lz);
      root.add(leg, anklet);
    }

    // Tin-armored knight swaying gently in the saddle
    const knightTorso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.48, 0.28), armorMat);
    knightTorso.position.y = 1.06;
    headPivot.position.set(0, 1.46, 0);
    const helm = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.3, 0.28), armorMat);
    const plume = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.24), mkStd(0xef4444, 0.5));
    plume.position.set(0, 0.22, -0.04);
    headPivot.add(helm, plume);
    addEyes(0.145, 0x0f172a);
    attachBipedLimbs(armorMat, armorMat, 0.84, 1.24, 0.26);
    bodyPivot.add(knightTorso, headPivot);
  } else {
    // JABBERWOCK: horned, winged emerald-crimson Tulgey beast with eyes of flame
    const scaleMat = mkStd(0x15803d, 0.52, 0x14532d, 0.25);
    const wingMat = mkStd(0x7c2d12, 0.58, 0x9a3412, 0.22);
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.72, 0.48), scaleMat);
    chest.position.y = 0.86;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.48, 8), scaleMat);
    neck.position.set(0, 1.38, 0.14);
    neck.rotation.x = 0.35;
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.85, 6), scaleMat);
    tail.rotation.x = -1.25;
    tail.position.set(0, 0.46, -0.58);

    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.56, 0.06), wingMat);
    wingL.position.set(-0.56, 1.06, -0.18);
    wingL.rotation.y = 0.42;
    const wingR = wingL.clone();
    wingR.position.set(0.56, 1.06, -0.18);
    wingR.rotation.y = -0.42;

    headPivot.position.set(0, 1.62, 0.3);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, 0.48), scaleMat);
    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.28, 6), goldMat);
    hornL.position.set(-0.14, 0.22, -0.06);
    const hornR = hornL.clone();
    hornR.position.set(0.14, 0.22, -0.06);
    headPivot.add(snout, hornL, hornR);
    addEyes(0.245, 0xf97316, 0.068, 0.05); // Eyes of flame!
    attachBipedLimbs(scaleMat, wingMat, 0.5, 1.08, 0.36);
    bodyPivot.add(chest, neck, tail, wingL, wingR, headPivot);
  }

  // Nameplate marker hover ring beneath character so players spot NPCs cleanly
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.52, 18),
    new THREE.MeshBasicMaterial({
      color: spec.book === 'wonderland_1865' ? 0xc084fc : 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  root.add(ring, bodyPivot);

  const hitMesh = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 1.1), SHARED_HIT_MAT);
  hitMesh.position.y = 1.0;
  hitMesh.userData = {
    wonderlandCharId: spec.id,
    compoundLabel: `${spec.name} (${spec.book === 'wonderland_1865' ? 'Wonderland 1865' : 'Looking-Glass 1871'}) — Click / [E] to Speak`,
  };
  root.add(hitMesh);

  return {
    spec,
    root,
    bodyPivot,
    headPivot,
    armL,
    armR,
    legL,
    legR,
    fadeMaterials,
    grinMesh,
    hitMesh,
    baseX: worldX,
    baseY: worldY,
    baseZ: worldZ,
  };
}

export function applyWonderlandRigPose(
  rig: WonderlandCharacterRig3D,
  state: WonderlandNarrativeState,
  elapsedSec: number
): WonderlandPoseOutput {
  const pose = computeCharacterPose(rig.spec, state, elapsedSec);
  rig.root.position.set(
    rig.baseX + pose.offsetX,
    rig.baseY + pose.offsetY,
    rig.baseZ + pose.offsetZ
  );
  rig.root.rotation.y = rig.spec.facingRad + pose.yawOffset;
  rig.bodyPivot.rotation.set(pose.bodyPitch, 0, pose.bodyRoll);
  rig.headPivot.rotation.z = pose.headTilt;

  if (rig.armL) rig.armL.rotation.x = pose.armSwing;
  if (rig.armR) rig.armR.rotation.x = -pose.armSwing;
  if (rig.legL) rig.legL.rotation.x = pose.legSwing;
  if (rig.legR) rig.legR.rotation.x = -pose.legSwing;

  for (const m of rig.fadeMaterials) {
    m.opacity = pose.bodyOpacity;
  }
  if (rig.grinMesh) {
    const gm = rig.grinMesh.material as THREE.MeshBasicMaterial;
    gm.opacity = pose.grinOpacity;
  }

  return pose;
}

export function buildWonderlandRoomProps3D(
  rx: number,
  rz: number,
  baseX: number,
  floorTopY: number,
  baseZ: number
): THREE.Group {
  const g = new THREE.Group();

  if (rx === 0 && rz === -1) {
    // Looking-Glass 8x8 Chessboard Carpet across (0, -1)!
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
    const tileGeo = new THREE.BoxGeometry(1.1, 0.04, 0.9);
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 10; c++) {
        const sq = new THREE.Mesh(tileGeo, (r + c) % 2 === 0 ? whiteMat : blackMat);
        sq.position.set(baseX + 3.5 + c * 1.15, floorTopY + 0.02, baseZ + 2.2 + r * 0.95);
        g.add(sq);
      }
    }
  } else if (rx === 1 && rz === 0) {
    // Mad Tea-Party Long Table at (7, 4) & Queen's Rose-Tree at (14.2, 8.2)
    const tableMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 });
    const clothMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 1.35), clothMat);
    tableTop.position.set(baseX + 7.0, floorTopY + 0.72, baseZ + 4.0);
    const tableLegs = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.66, 0.8), tableMat);
    tableLegs.position.set(baseX + 7.0, floorTopY + 0.34, baseZ + 4.0);
    g.add(tableTop, tableLegs);

    // Rose Bush (half white, half painted crimson) near Queen of Hearts
    const bush = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.65, 0),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 })
    );
    bush.position.set(baseX + 13.8, floorTopY + 0.85, baseZ + 8.5);
    const redRose = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xb91c1c, emissiveIntensity: 0.35 })
    );
    redRose.position.set(baseX + 13.5, floorTopY + 1.15, baseZ + 8.75);
    const whiteRose = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
    );
    whiteRose.position.set(baseX + 14.1, floorTopY + 1.12, baseZ + 8.65);
    g.add(bush, redRose, whiteRose);
  } else if (rx === -1 && rz === 0) {
    // Mock Turtle Tidal Pool & Tulgey Wood Tumtum Tree
    const pool = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.5, 0.06, 16),
      new THREE.MeshBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.55 })
    );
    pool.position.set(baseX + 5.2, floorTopY + 0.04, baseZ + 8.2);
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.4, 2.2, 8),
      new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 })
    );
    trunk.position.set(baseX + 16.4, floorTopY + 1.1, baseZ + 3.4);
    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(1.4, 1.8, 8),
      new THREE.MeshStandardMaterial({ color: 0x14532d, emissive: 0x052e16, emissiveIntensity: 0.3 })
    );
    canopy.position.set(baseX + 16.4, floorTopY + 2.5, baseZ + 3.4);
    g.add(pool, trunk, canopy);
  } else if (rx === 0 && rz === 1) {
    // Brook Dividing Chess Squares in Looking-Glass Wood
    const brook = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.05, 1.0),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.52 })
    );
    brook.position.set(baseX + 10, floorTopY + 0.03, baseZ + 6.4);
    g.add(brook);
  }

  return g;
}

export function clearUnusedExportHelper(_id?: WonderlandCharacterId): void {
  // Keeps WonderlandCharacterId exported cleanly for consumers.
}
