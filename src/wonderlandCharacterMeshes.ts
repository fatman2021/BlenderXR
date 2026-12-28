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
import {
  UnderworldEntityRuntimeState,
  applyInteractionPoseOverlay,
  createEntityRuntimeState,
  getCharacterPhysicsProfile,
  stripStageDirectionsForSpeech,
} from './underworldInteraction';
import {
  type BiologicalSex,
  type LivingActorRecord,
  WONDERLAND_BIOLOGICAL_SEX,
} from './livingActorsEngine';

export interface SpeechBubbleVisual3D {
  sprite: THREE.Sprite;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D | null;
  texture: THREE.CanvasTexture;
  subtitleSprite?: THREE.Sprite;
  subtitleCanvas?: HTMLCanvasElement;
  subtitleCtx?: CanvasRenderingContext2D | null;
  subtitleTexture?: THREE.CanvasTexture;
  lastKey: string;
  lastSubKey: string;
  baseY: number;
  baseScaleX: number;
  baseScaleY: number;
  openProgress: number;
  openedAtSec: number;
  lastFrameSec: number;
  shownAtSec: number;
  lastActiveText: string;
  wasVisible: boolean;
}

export interface WonderlandCharacterRig3D {
  spec: WonderlandCharacterSpec;
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  armL?: THREE.Group;
  armR?: THREE.Group;
  legL?: THREE.Group;
  legR?: THREE.Group;
  mouthMesh?: THREE.Mesh;
  proximityRing: THREE.Mesh;
  nameSprite?: THREE.Sprite;
  speechBubble?: SpeechBubbleVisual3D;
  fadeMaterials: THREE.MeshStandardMaterial[];
  grinMesh?: THREE.Mesh;
  hitMesh: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  runtime: UnderworldEntityRuntimeState;
  biologicalSex: BiologicalSex;
  hpBarBg?: THREE.Mesh;
  hpBarFill?: THREE.Mesh;
}

export interface UnderworldSentryRig3D {
  id: string;
  index: number;
  biologicalSex: BiologicalSex;
  displayName: string;
  root: THREE.Group;
  bodyPivot: THREE.Group;
  eyeMesh: THREE.Mesh;
  proximityRing: THREE.Mesh;
  nameSprite?: THREE.Sprite;
  speechBubble?: SpeechBubbleVisual3D;
  hpBarBg?: THREE.Mesh;
  hpBarFill?: THREE.Mesh;
  hitMesh: THREE.Mesh;
  runtime: UnderworldEntityRuntimeState;
  patrolX: number;
  patrolZ: number;
  patrolDirX: number;
  patrolDirZ: number;
  roomBaseX: number;
  roomBaseZ: number;
  floorY: number;
}

export interface LivingActorRig3D {
  actorId: string;
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  eyeMesh: THREE.Mesh;
  nameSprite?: THREE.Sprite;
  speechBubble?: SpeechBubbleVisual3D;
  hpBarBg: THREE.Mesh;
  hpBarFill: THREE.Mesh;
  bodyMats: THREE.MeshStandardMaterial[];
  hitMesh: THREE.Mesh;
  biologicalSex: BiologicalSex;
}

function createHpBarPair3D(width: number, y: number): { bg: THREE.Mesh; fill: THREE.Mesh } {
  const bg = new THREE.Mesh(
    new THREE.PlaneGeometry(width, 0.1),
    new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide })
  );
  bg.position.set(0, y, 0);
  bg.visible = false;
  const fill = new THREE.Mesh(
    new THREE.PlaneGeometry(width - 0.04, 0.06),
    new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide })
  );
  fill.position.set(0, 0, 0.005);
  bg.add(fill);
  return { bg, fill };
}

const SHARED_HIT_MAT = new THREE.MeshBasicMaterial({ visible: false });

export function createSpeechBubble3D(baseY: number, accentHex: number): SpeechBubbleVisual3D | undefined {
  if (typeof document === 'undefined') return undefined;
  const baseScaleX = 2.32;
  const baseScaleY = 0.78;
  const canvas = document.createElement('canvas');
  canvas.width = 560;
  canvas.height = 188;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    opacity: 0,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.position.set(0, baseY + 0.34, 0);
  sprite.scale.set(baseScaleX, baseScaleY, 1);
  sprite.renderOrder = 30;
  sprite.visible = false;

  void accentHex;
  return {
    sprite,
    canvas,
    ctx,
    texture,
    lastKey: '',
    lastSubKey: '',
    baseY,
    baseScaleX,
    baseScaleY,
    openProgress: 0,
    openedAtSec: -1,
    lastFrameSec: -1,
    shownAtSec: -1,
    lastActiveText: '',
    wasVisible: false,
  };
}

function createNameplateSprite3D(label: string, colorHex: string, baseY: number): THREE.Sprite | undefined {
  if (typeof document === 'undefined') return undefined;
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 56;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(10, 14, 28, 0.86)';
    ctx.strokeStyle = colorHex;
    ctx.lineWidth = 3;
    roundRectPath(ctx, 14, 8, canvas.width - 28, canvas.height - 16, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 21px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const short = label.length > 22 ? label.slice(0, 20) + '…' : label;
    ctx.fillText(short, canvas.width / 2, canvas.height / 2 + 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.position.set(0, baseY, 0);
  sprite.scale.set(1.5, 0.27, 1);
  sprite.renderOrder = 14;
  return sprite;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export function updateSpeechBubbleVisual3D(
  bubble: SpeechBubbleVisual3D | undefined,
  speaker: string,
  line: string,
  borderHex: string,
  visible: boolean,
  elapsedSec: number,
  forcedDisplayText?: string,
  chunkBadge?: string
): void {
  if (!bubble) return;
  const shouldShow = visible && Boolean(line || forcedDisplayText);
  const bubbleMat = bubble.sprite.material as THREE.SpriteMaterial;

  const animSec = typeof performance !== 'undefined' ? performance.now() * 0.001 : elapsedSec;
  const frameDt =
    bubble.lastFrameSec >= 0
      ? Math.max(0.001, Math.min(0.25, animSec - bubble.lastFrameSec))
      : 0.016;
  bubble.lastFrameSec = animSec;

  if (!shouldShow) {
    bubble.wasVisible = false;
    bubble.openedAtSec = -1;
    bubble.openProgress = Math.max(0, bubble.openProgress - frameDt / 0.22);
    if (bubble.openProgress <= 0.02) {
      bubble.sprite.visible = false;
      bubble.shownAtSec = -1;
      bubble.lastActiveText = '';
      bubbleMat.opacity = 0;
      return;
    }
    const sOut = 0.72 + 0.28 * bubble.openProgress;
    bubble.sprite.scale.set(bubble.baseScaleX * sOut, bubble.baseScaleY * sOut, 1);
    bubble.sprite.position.y = bubble.baseY + 0.24 + (1 - bubble.openProgress) * 0.14;
    bubbleMat.opacity = bubble.openProgress;
    return;
  }

  const raw = forcedDisplayText && forcedDisplayText.trim().length > 0 ? forcedDisplayText : line;
  const clean = stripStageDirectionsForSpeech(raw);
  const display = clean.length > 0 ? clean : raw;

  if (!bubble.wasVisible || bubble.openedAtSec < 0) {
    bubble.openedAtSec = animSec;
  }
  if (!bubble.wasVisible || bubble.shownAtSec < 0 || bubble.lastActiveText !== display) {
    bubble.wasVisible = true;
    bubble.shownAtSec = animSec;
    bubble.lastActiveText = display;
  }

  // Real-time spring pop-in animation + gentle floating WebXR bob and tilt
  const openElapsed = Math.max(0, animSec - bubble.openedAtSec);
  bubble.openProgress = Math.min(1, openElapsed / 0.22);
  const p = bubble.openProgress;
  const springScale = p < 1
    ? 0.72 + 0.28 * p + Math.sin(p * Math.PI) * 0.09
    : 1.0 + Math.sin(animSec * 2.9) * 0.014;
  bubble.sprite.visible = true;
  bubble.sprite.scale.set(bubble.baseScaleX * springScale, bubble.baseScaleY * springScale, 1);
  bubble.sprite.position.y =
    bubble.baseY + 0.34 - (1 - p) * 0.12 + Math.sin(animSec * 3.6) * 0.055;
  bubbleMat.rotation = Math.sin(animSec * 2.1) * 0.016;
  bubbleMat.opacity = Math.min(1, 0.55 + p * 0.55);

  const ctx = bubble.ctx;
  if (!ctx) return;
  const W_draw = bubble.canvas.width;
  const H_draw = bubble.canvas.height;

  // Word-wrap the ENTIRE spoken dialogue with zero truncation, paginating 3 lines at a time
  ctx.font = '600 20px ui-sans-serif, system-ui, sans-serif';
  const words = display.split(/\s+/).filter(Boolean);
  const maxWidth = W_draw - 76;
  const allLines: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && cur) {
      allLines.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  }
  if (cur) allLines.push(cur);

  const linesPerPage = 3;
  const totalPages = Math.max(1, Math.ceil(allLines.length / linesPerPage));
  const secondsPerPage = 4.2;
  const lineElapsed = Math.max(0, animSec - bubble.shownAtSec);
  const pageIdx = totalPages > 1 ? Math.floor(lineElapsed / secondsPerPage) % totalPages : 0;
  const badgeText = chunkBadge
    ? totalPages > 1
      ? `${chunkBadge}·${pageIdx + 1}/${totalPages}`
      : chunkBadge
    : totalPages > 1
      ? `${pageIdx + 1}/${totalPages}`
      : '';

  const progressFrac = Math.max(
    0.05,
    Math.min(1, lineElapsed / Math.max(3.5, words.length / 2.8))
  );
  const progressStep = Math.floor(progressFrac * 24);
  const waveStep = Math.floor(animSec * 10);
  const key = `${speaker}|${borderHex}|${badgeText}|${pageIdx}/${totalPages}|${waveStep % 12}|${progressStep}|${display}`;
  if (bubble.lastKey !== key) {
    bubble.lastKey = key;
    ctx.clearRect(0, 0, W_draw, H_draw);

    // Single unified animated 3D speech bubble / dialog card
    ctx.save();
    ctx.shadowColor = borderHex;
    ctx.shadowBlur = 14;
    ctx.fillStyle = 'rgba(10, 14, 28, 0.95)';
    ctx.strokeStyle = borderHex;
    ctx.lineWidth = 4.5;
    roundRectPath(ctx, 18, 12, W_draw - 36, H_draw - 40, 20);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Pointer tail aimed at the character's head
    ctx.fillStyle = 'rgba(10, 14, 28, 0.95)';
    ctx.beginPath();
    ctx.moveTo(W_draw * 0.465, H_draw - 30);
    ctx.lineTo(W_draw * 0.5, H_draw - 6);
    ctx.lineTo(W_draw * 0.535, H_draw - 30);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = borderHex;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(W_draw * 0.465, H_draw - 30);
    ctx.lineTo(W_draw * 0.5, H_draw - 6);
    ctx.lineTo(W_draw * 0.535, H_draw - 30);
    ctx.stroke();

    // Speaker header pill with live animated voice waveform bars
    const pillW = Math.min(W_draw - 170, speaker.length * 12.2 + 76);
    ctx.fillStyle = borderHex;
    roundRectPath(ctx, 32, 20, pillW, 30, 9);
    ctx.fill();

    // 4 animated audio-wave bars inside speaker pill
    for (let bi = 0; bi < 4; bi++) {
      const hFrac = 0.28 + 0.72 * Math.abs(Math.sin(animSec * (7.5 + bi * 1.4) + bi * 1.3));
      const bh = Math.round(16 * hFrac);
      ctx.fillStyle = '#0f172a';
      roundRectPath(ctx, 44 + bi * 6, 35 - bh * 0.5, 4, bh, 2);
      ctx.fill();
    }

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 16.5px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const maxNameChars = Math.max(8, Math.floor((pillW - 56) / 10.5));
    const shownSpeaker = speaker.length > maxNameChars ? `${speaker.slice(0, maxNameChars - 1)}…` : speaker;
    ctx.fillText(shownSpeaker.toUpperCase(), 72, 35);

    if (badgeText) {
      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 14px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(badgeText, W_draw - 36, 35);
    }

    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 20px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'left';
    const visibleLines = allLines.slice(pageIdx * linesPerPage, pageIdx * linesPerPage + linesPerPage);
    visibleLines.forEach((ln, idx) => {
      ctx.fillText(ln, 34, 72 + idx * 26);
    });

    // Integrated bottom reading progress bar inside the single speech bubble
    const barPad = 34;
    const barW = W_draw - barPad * 2;
    const barY = H_draw - 39;
    ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
    roundRectPath(ctx, barPad, barY, barW, 4, 2);
    ctx.fill();
    ctx.fillStyle = borderHex;
    roundRectPath(ctx, barPad, barY, Math.round(barW * progressFrac), 4, 2);
    ctx.fill();

    bubble.texture.needsUpdate = true;
  }
}

export function setRigSpeechLine(
  rig: { runtime: UnderworldEntityRuntimeState },
  speaker: string,
  line: string,
  durationSec = 5.5
): void {
  rig.runtime.activeSpeechSpeaker = speaker;
  rig.runtime.activeSpeechLine = line;
  rig.runtime.speakTimer = Math.max(rig.runtime.speakTimer, durationSec);
}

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

  // Animated mouth/jaw indicator (visible talking pulse while character speaks)
  let mouthMesh: THREE.Mesh | undefined;
  if (spec.id !== 'cheshire_cat') {
    const mZ =
      spec.id === 'humpty_dumpty'
        ? 0.365
        : spec.id === 'jabberwock'
          ? 0.245
          : spec.id === 'tweedledum' || spec.id === 'tweedledee'
            ? 0.215
            : spec.id === 'caterpillar' || spec.id === 'mock_turtle'
              ? 0.18
              : 0.158;
    const mY = spec.id === 'humpty_dumpty' ? -0.1 : -0.055;
    mouthMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.036, 0.025),
      new THREE.MeshBasicMaterial({ color: spec.id === 'jabberwock' ? 0xf97316 : 0x7f1d1d })
    );
    mouthMesh.position.set(0, mY, mZ);
    headPivot.add(mouthMesh);
  }

  // Nameplate marker hover ring beneath character so players spot NPCs cleanly
  const physProf = getCharacterPhysicsProfile(spec.id);
  const ringColor = spec.book === 'wonderland_1865' ? 0xc084fc : 0x38bdf8;
  const ringHexStr = spec.book === 'wonderland_1865' ? '#c084fc' : '#38bdf8';
  const proximityRing = new THREE.Mesh(
    new THREE.RingGeometry(Math.max(0.42, physProf.collisionRadius - 0.1), physProf.collisionRadius + 0.04, 24),
    new THREE.MeshBasicMaterial({
      color: ringColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
    })
  );
  proximityRing.rotation.x = -Math.PI / 2;
  proximityRing.position.y = 0.04;
  root.add(proximityRing, bodyPivot);

  const sex = WONDERLAND_BIOLOGICAL_SEX[spec.id];
  const sexGlyph = sex === 'female' ? '♀' : '♂';
  const labelHeight =
    spec.id === 'caterpillar' || spec.id === 'humpty_dumpty' || spec.id === 'jabberwock'
      ? 2.38
      : spec.id === 'white_knight'
        ? 2.26
        : 2.02;

  // Subtle biological sex silhouette accents (female waist/bust/hips, male broad pauldrons/belt)
  if (spec.id !== 'caterpillar' && spec.id !== 'humpty_dumpty' && spec.id !== 'jabberwock' && spec.id !== 'mock_turtle') {
    const bioMat = new THREE.MeshStandardMaterial({
      color: spec.primaryColorHex,
      roughness: 0.45,
      transparent: spec.id === 'cheshire_cat',
      opacity: 1,
    });
    const bioAccent = new THREE.MeshStandardMaterial({
      color: spec.accentColorHex,
      roughness: 0.35,
      transparent: spec.id === 'cheshire_cat',
      opacity: 1,
    });
    fadeMaterials.push(bioMat, bioAccent);
    if (sex === 'female') {
      const bustGeo = new THREE.SphereGeometry(0.08, 10, 8);
      const bustL = new THREE.Mesh(bustGeo, bioMat);
      bustL.position.set(-0.075, 0.9, 0.115);
      const bustR = new THREE.Mesh(bustGeo, bioMat);
      bustR.position.set(0.075, 0.9, 0.115);
      const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.22, 10), bioMat);
      hips.position.set(0, 0.58, 0);
      const sash = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.025, 6, 12), bioAccent);
      sash.rotation.x = Math.PI / 2;
      sash.position.set(0, 0.72, 0);
      bodyPivot.add(bustL, bustR, hips, sash);
    } else {
      const pauldronGeo = new THREE.BoxGeometry(0.18, 0.14, 0.24);
      const pL = new THREE.Mesh(pauldronGeo, bioAccent);
      pL.position.set(-0.28, 1.0, 0);
      const pR = new THREE.Mesh(pauldronGeo, bioAccent);
      pR.position.set(0.28, 1.0, 0);
      const broadChest = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.28), bioMat);
      broadChest.position.set(0, 0.9, 0.02);
      bodyPivot.add(pL, pR, broadChest);
    }
  }

  const nameSprite = createNameplateSprite3D(`${sexGlyph} ${spec.name}`, ringHexStr, labelHeight);
  if (nameSprite) root.add(nameSprite);

  const hpPair = createHpBarPair3D(0.9, labelHeight - 0.24);
  root.add(hpPair.bg);

  const speechBubble = createSpeechBubble3D(labelHeight + 0.62, ringColor);
  if (speechBubble) root.add(speechBubble.sprite);

  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(Math.max(1.1, physProf.collisionRadius * 2), 2.1, Math.max(1.1, physProf.collisionRadius * 2)),
    SHARED_HIT_MAT
  );
  hitMesh.position.y = 1.05;
  hitMesh.userData = {
    wonderlandCharId: spec.id,
    compoundLabel: `${sexGlyph} ${spec.name} (${sex}, ${spec.book === 'wonderland_1865' ? 'Wonderland 1865' : 'Looking-Glass 1871'}) — Click / [E] to Talk or Fight`,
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
    mouthMesh,
    proximityRing,
    nameSprite,
    speechBubble,
    fadeMaterials,
    grinMesh,
    hitMesh,
    baseX: worldX,
    baseY: worldY,
    baseZ: worldZ,
    runtime: createEntityRuntimeState(spec.id, worldX, worldZ),
    biologicalSex: sex,
    hpBarBg: hpPair.bg,
    hpBarFill: hpPair.fill,
  };
}

export function buildUnderworldSentryRig3D(
  index: number,
  worldX: number,
  worldY: number,
  worldZ: number,
  roomBaseX: number,
  roomBaseZ: number,
  dirX: number,
  dirZ: number
): UnderworldSentryRig3D {
  const isFemale = index % 2 === 0;
  const sex: BiologicalSex = isFemale ? 'female' : 'male';
  const sexGlyph = isFemale ? '♀' : '♂';
  const displayName = isFemale ? `Valkyrie Sentry-${index + 1}` : `Titan Sentry-${index + 1}`;
  const accentHex = isFemale ? 0xec4899 : 0xff6a00;
  const accentStr = isFemale ? '#ec4899' : '#ff6a00';

  const root = new THREE.Group();
  root.position.set(worldX, worldY, worldZ);

  const bodyPivot = new THREE.Group();
  const chassisMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: isFemale ? 0x9d174d : 0xc2410c,
    emissiveIntensity: 0.38,
    roughness: 0.3,
    metalness: 0.55,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.3 });

  if (isFemale) {
    // Hourglass Valkyrie carapace with sculpted bust guard, flared hip skirt, and swept crest fins
    const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.19, 0.28, 10), chassisMat);
    waist.position.y = 0.62;
    const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.38, 0.28, 10), chassisMat);
    hips.position.y = 0.38;
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.2, 0.32, 10), chassisMat);
    chest.position.y = 0.88;
    const bustL = new THREE.Mesh(new THREE.SphereGeometry(0.082, 8, 6), chassisMat);
    bustL.position.set(-0.075, 0.89, 0.18);
    const bustR = new THREE.Mesh(new THREE.SphereGeometry(0.082, 8, 6), chassisMat);
    bustR.position.set(0.075, 0.89, 0.18);
    const finL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.22), trimMat);
    finL.position.set(-0.22, 1.24, -0.06);
    finL.rotation.z = 0.28;
    const finR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.22), trimMat);
    finR.position.set(0.22, 1.24, -0.06);
    finR.rotation.z = -0.28;
    bodyPivot.add(waist, hips, chest, bustL, bustR, finL, finR);
  } else {
    // Broad-shouldered Titan dreadnought carapace with armored pauldrons
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.34, 0.68, 8), chassisMat);
    torso.position.y = 0.68;
    const pL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.36), trimMat);
    pL.position.set(-0.4, 0.88, 0);
    const pR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.36), trimMat);
    pR.position.set(0.4, 0.88, 0);
    bodyPivot.add(torso, pL, pR);
  }

  const dome = new THREE.Mesh(new THREE.SphereGeometry(isFemale ? 0.26 : 0.32, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), trimMat);
  dome.position.y = isFemale ? 1.04 : 1.02;
  const eyeMesh = new THREE.Mesh(
    new THREE.BoxGeometry(isFemale ? 0.26 : 0.36, 0.11, 0.1),
    new THREE.MeshBasicMaterial({ color: isFemale ? 0xf9a8d4 : 0x14f53c })
  );
  eyeMesh.position.set(0, isFemale ? 1.06 : 0.86, isFemale ? 0.24 : 0.34);
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.38, 6), trimMat);
  antenna.position.y = 1.44;
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 8, 6),
    new THREE.MeshBasicMaterial({ color: isFemale ? 0xf472b6 : 0xfef08a })
  );
  bulb.position.y = 1.64;
  bodyPivot.add(dome, eyeMesh, antenna, bulb);

  const proximityRing = new THREE.Mesh(
    new THREE.RingGeometry(0.44, 0.6, 20),
    new THREE.MeshBasicMaterial({ color: accentHex, side: THREE.DoubleSide, transparent: true, opacity: 0.7 })
  );
  proximityRing.rotation.x = -Math.PI / 2;
  proximityRing.position.y = 0.05;

  const hpPair = createHpBarPair3D(0.9, 1.72);
  root.add(hpPair.bg);

  const speechBubble = createSpeechBubble3D(2.38, accentHex);
  if (speechBubble) root.add(speechBubble.sprite);
  const nameSprite = createNameplateSprite3D(`${sexGlyph} ${displayName}`, accentStr, 1.94);
  if (nameSprite) root.add(nameSprite);

  const hitMesh = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.9, 1.1), SHARED_HIT_MAT);
  hitMesh.position.y = 0.95;
  hitMesh.userData = {
    underworldSentryIndex: index,
    compoundLabel: `${sexGlyph} ${displayName} (${sex}) — Click / [E] to Challenge`,
  };
  root.add(proximityRing, bodyPivot, hitMesh);

  return {
    id: `uw_sentry_${index}`,
    index,
    biologicalSex: sex,
    displayName,
    root,
    bodyPivot,
    eyeMesh,
    proximityRing,
    nameSprite,
    speechBubble,
    hpBarBg: hpPair.bg,
    hpBarFill: hpPair.fill,
    hitMesh,
    runtime: createEntityRuntimeState(`uw_sentry_${index}`, worldX, worldZ),
    patrolX: worldX,
    patrolZ: worldZ,
    patrolDirX: dirX,
    patrolDirZ: dirZ,
    roomBaseX,
    roomBaseZ,
    floorY: worldY,
  };
}

export function applyWonderlandRigPose(
  rig: WonderlandCharacterRig3D,
  state: WonderlandNarrativeState,
  elapsedSec: number,
  inTalkRange = false,
  activeChunkText?: string,
  activeChunkBadge?: string,
  suppressBubble = false
): WonderlandPoseOutput {
  const basePose = computeCharacterPose(rig.spec, state, elapsedSec);
  const pose = applyInteractionPoseOverlay(basePose, rig.runtime, rig.spec.id, elapsedSec);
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

  if (rig.mouthMesh) {
    rig.mouthMesh.scale.y = pose.isSpeaking ? 1 + pose.mouthOpen * 2.4 : 0.7;
  }

  for (const m of rig.fadeMaterials) {
    m.opacity = pose.bodyOpacity;
  }
  if (rig.grinMesh) {
    const gm = rig.grinMesh.material as THREE.MeshBasicMaterial;
    gm.opacity = pose.isSpeaking ? 1 : pose.grinOpacity;
    rig.grinMesh.scale.y = pose.isSpeaking ? 1 + pose.mouthOpen * 0.45 : 1;
  }

  // Highlight ground proximity ring when player approaches or character talks
  const ringMat = rig.proximityRing.material as THREE.MeshBasicMaterial;
  const activeColor = rig.spec.book === 'wonderland_1865' ? 0xc084fc : 0x38bdf8;
  if (pose.isBumped) {
    ringMat.color.setHex(0xef4444);
    ringMat.opacity = 0.95;
    rig.proximityRing.scale.setScalar(1.22);
  } else if (pose.isSpeaking) {
    ringMat.color.setHex(0xfef08a);
    ringMat.opacity = 0.92;
    rig.proximityRing.scale.setScalar(1.1 + Math.sin(elapsedSec * 7.5) * 0.08);
  } else if (inTalkRange) {
    ringMat.color.setHex(0x14f53c);
    ringMat.opacity = 0.88;
    rig.proximityRing.scale.setScalar(1.06 + Math.sin(elapsedSec * 4.2) * 0.05);
  } else {
    ringMat.color.setHex(activeColor);
    ringMat.opacity = 0.6;
    rig.proximityRing.scale.setScalar(1.0);
  }

  const borderHex = pose.isBumped
    ? '#ef4444'
    : rig.spec.book === 'wonderland_1865'
      ? '#c084fc'
      : '#38bdf8';
  const showBubble = pose.isSpeaking && !suppressBubble;
  const sexGlyph = rig.biologicalSex === 'female' ? '♀' : '♂';
  updateSpeechBubbleVisual3D(
    rig.speechBubble,
    `${sexGlyph} ${rig.spec.name}`,
    rig.runtime.activeSpeechLine,
    borderHex,
    showBubble,
    elapsedSec,
    showBubble ? activeChunkText : undefined,
    showBubble ? activeChunkBadge : undefined
  );
  if (rig.nameSprite) {
    rig.nameSprite.visible = !showBubble;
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

/**
 * Reusable 3D procedural rig builder for dynamically spawned Living Actors
 * (Bosses, Enemies, Sentries, and cross-realm Wonderland characters) in BOTH realms.
 */
export function buildLivingActorRig3D(actor: LivingActorRecord): LivingActorRig3D {
  const isFemale = actor.biologicalSex === 'female';
  const scale = actor.isBoss ? 1.48 : 1.0;
  const sexGlyph = isFemale ? '♀' : '♂';
  const roleTag = actor.isBoss ? 'BOSS' : actor.isEnemy ? 'ENEMY' : 'NPC';

  const root = new THREE.Group();
  root.position.set(actor.x, actor.y, actor.z);
  root.scale.setScalar(scale);

  const bodyPivot = new THREE.Group();
  const mainMat = new THREE.MeshStandardMaterial({
    color: actor.colorHex,
    emissive: actor.isBoss ? actor.colorHex : '#000000',
    emissiveIntensity: actor.isBoss ? 0.35 : 0.08,
    roughness: 0.42,
    metalness: actor.isBoss ? 0.45 : 0.15,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: actor.accentHex,
    emissive: actor.accentHex,
    emissiveIntensity: 0.25,
    roughness: 0.32,
    metalness: 0.5,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65 });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: actor.isEnemy ? 0xef4444 : 0x38bdf8,
    emissive: actor.isEnemy ? 0xdc2626 : 0x0ea5e9,
    emissiveIntensity: 0.85,
  });

  // Legs
  const legL = new THREE.Group();
  legL.position.set(isFemale ? -0.14 : -0.16, 0.56, 0);
  const legMeshL = new THREE.Mesh(new THREE.BoxGeometry(isFemale ? 0.16 : 0.2, 0.56, 0.2), darkMat);
  legMeshL.position.y = -0.28;
  legL.add(legMeshL);

  const legR = new THREE.Group();
  legR.position.set(isFemale ? 0.14 : 0.16, 0.56, 0);
  const legMeshR = new THREE.Mesh(new THREE.BoxGeometry(isFemale ? 0.16 : 0.2, 0.56, 0.2), darkMat);
  legMeshR.position.y = -0.28;
  legR.add(legMeshR);

  // Anatomically distinct female vs male torso
  if (isFemale) {
    const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 0.32, 10), mainMat);
    hips.position.y = 0.68;
    const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.22, 10), accentMat);
    waist.position.y = 0.88;
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.18, 0.3, 10), mainMat);
    chest.position.y = 1.08;
    const bustL = new THREE.Mesh(new THREE.SphereGeometry(0.082, 8, 6), mainMat);
    bustL.position.set(-0.075, 1.09, 0.16);
    const bustR = new THREE.Mesh(new THREE.SphereGeometry(0.082, 8, 6), mainMat);
    bustR.position.set(0.075, 1.09, 0.16);
    const crownL = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.36, 6), accentMat);
    crownL.position.set(-0.2, 1.72, 0);
    crownL.rotation.z = 0.28;
    const crownR = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.36, 6), accentMat);
    crownR.position.set(0.2, 1.72, 0);
    crownR.rotation.z = -0.28;
    bodyPivot.add(hips, waist, chest, bustL, bustR, crownL, crownR);
  } else {
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.68, 0.4), mainMat);
    torso.position.y = 0.9;
    const pL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.44), accentMat);
    pL.position.set(-0.4, 1.16, 0);
    const pR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.44), accentMat);
    pR.position.set(0.4, 1.16, 0);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, 0.42), accentMat);
    crest.position.set(0, 1.76, 0);
    bodyPivot.add(torso, pL, pR, crest);
  }

  // Head & eyes
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.38, 0);
  const headMesh = new THREE.Mesh(
    isFemale ? new THREE.SphereGeometry(0.22, 12, 10) : new THREE.BoxGeometry(0.42, 0.38, 0.38),
    mainMat
  );
  headMesh.position.y = 0.14;
  const eyeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.08), eyeMat);
  eyeMesh.position.set(0, 0.16, 0.2);
  headPivot.add(headMesh, eyeMesh);

  // Arms
  const armL = new THREE.Group();
  armL.position.set(isFemale ? -0.32 : -0.44, 1.16, 0);
  const armMeshL = new THREE.Mesh(new THREE.BoxGeometry(isFemale ? 0.12 : 0.18, 0.48, 0.16), mainMat);
  armMeshL.position.y = -0.22;
  armL.add(armMeshL);

  const armR = new THREE.Group();
  armR.position.set(isFemale ? 0.32 : 0.44, 1.16, 0);
  const armMeshR = new THREE.Mesh(new THREE.BoxGeometry(isFemale ? 0.12 : 0.18, 0.48, 0.16), mainMat);
  armMeshR.position.y = -0.22;
  const weapon = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.72, 0.12),
    actor.isBoss ? accentMat : darkMat
  );
  weapon.position.set(0, -0.42, 0.22);
  weapon.rotation.x = Math.PI * 0.35;
  armR.add(armMeshR, weapon);

  bodyPivot.add(legL, legR, headPivot, armL, armR);
  root.add(bodyPivot);

  const hpPair = createHpBarPair3D(1.1, 2.02);
  root.add(hpPair.bg);

  const badgeColor = actor.isBoss ? '#ef4444' : isFemale ? '#f472b6' : '#38bdf8';
  const nameSprite = createNameplateSprite3D(`${sexGlyph} ${actor.name} [${roleTag}]`, badgeColor, 2.22);
  if (nameSprite) root.add(nameSprite);

  const speechBubble = createSpeechBubble3D(2.85, actor.isBoss ? 0xef4444 : isFemale ? 0xf472b6 : 0x38bdf8);
  if (speechBubble) root.add(speechBubble.sprite);

  const hitMesh = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.1, 1.1), SHARED_HIT_MAT);
  hitMesh.position.y = 1.05;
  hitMesh.userData = {
    livingActorId: actor.id,
    compoundLabel: `${sexGlyph} ${actor.name} (${actor.biologicalSex}, ${roleTag}) — Click to Talk / Fight`,
  };
  root.add(hitMesh);

  return {
    actorId: actor.id,
    root,
    bodyPivot,
    headPivot,
    armL,
    armR,
    legL,
    legR,
    eyeMesh,
    nameSprite,
    speechBubble,
    hpBarBg: hpPair.bg,
    hpBarFill: hpPair.fill,
    bodyMats: [mainMat, accentMat],
    hitMesh,
    biologicalSex: actor.biologicalSex,
  };
}

export function updateLivingActorRig3D(
  rig: LivingActorRig3D,
  actor: LivingActorRecord,
  cameraQuat: THREE.Quaternion,
  elapsedSec: number,
  chunkText?: string,
  chunkBadge?: string,
  suppressBubble = false
): void {
  rig.root.position.set(actor.x, actor.y, actor.z);
  rig.root.rotation.y = actor.yaw;

  const speed = Math.hypot(actor.vx, actor.vz);
  const swing = Math.sin(elapsedSec * (actor.aiMode === 'fight' ? 10 : 6)) * Math.min(0.75, speed * 0.45);
  rig.legL.rotation.x = actor.alive ? swing : 0;
  rig.legR.rotation.x = actor.alive ? -swing : 0;
  rig.armL.rotation.x = actor.alive ? -swing * 0.8 : 0;
  rig.armR.rotation.x = actor.alive
    ? actor.aiMode === 'fight'
      ? -1.1 + Math.sin(elapsedSec * 12) * 0.55
      : swing * 0.8
    : 0;

  if (!actor.alive) {
    rig.bodyPivot.rotation.z = Math.PI * 0.5;
    rig.bodyPivot.position.y = 0.28;
  } else {
    rig.bodyPivot.rotation.z = 0;
    rig.bodyPivot.position.y = 0;
  }

  const hurt = actor.hurtFlash > 0 || !actor.alive;
  for (const m of rig.bodyMats) {
    m.emissive.setHex(hurt ? 0xdc2626 : actor.isBoss ? new THREE.Color(actor.colorHex).getHex() : 0x000000);
    m.emissiveIntensity = hurt ? 0.7 : actor.isBoss ? 0.35 : 0;
  }

  const showHp = actor.alive && actor.hp < actor.maxHp;
  rig.hpBarBg.visible = showHp || actor.isBoss;
  if (rig.hpBarBg.visible) {
    rig.hpBarBg.quaternion.copy(cameraQuat);
    const ratio = Math.max(0.02, actor.hp / Math.max(1, actor.maxHp));
    rig.hpBarFill.scale.set(ratio, 1, 1);
    rig.hpBarFill.position.x = -(1 - ratio) * 0.53;
    (rig.hpBarFill.material as THREE.MeshBasicMaterial).color.setHex(
      ratio > 0.5 ? 0x22c55e : ratio > 0.25 ? 0xfacc15 : 0xef4444
    );
  }

  const sexGlyph = actor.biologicalSex === 'female' ? '♀' : '♂';
  const showBubble = !suppressBubble && actor.lastSpokenTimer > 0 && Boolean(actor.lastSpokenLine);
  updateSpeechBubbleVisual3D(
    rig.speechBubble,
    `${sexGlyph} ${actor.name}${!actor.alive ? ' [SLAIN]' : ''}`,
    actor.lastSpokenLine,
    !actor.alive ? '#64748b' : actor.isBoss ? '#ef4444' : actor.biologicalSex === 'female' ? '#f472b6' : '#38bdf8',
    showBubble,
    elapsedSec,
    chunkText,
    chunkBadge
  );
  if (rig.nameSprite) {
    rig.nameSprite.visible = !showBubble;
  }
}

export function clearUnusedExportHelper(_id?: WonderlandCharacterId): void {
  // Keeps WonderlandCharacterId exported cleanly for consumers.
}
