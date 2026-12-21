import * as THREE from 'three';

/**
 * Procedural Industrial Robotic Arm with Inverse Kinematics (IK),
 * Dynamic Telescoping Hydraulic Pistons, and Driven Clamp/Gripper,
 * as detailed in Nico's "Can I Rig It? Robotic Arm Rigging" tutorial.
 */
export class RoboticArmRig {
  public root: THREE.Group;
  public ikTarget: THREE.Vector3;
  public ikTargetMesh!: THREE.Group;
  public clampGizmoMesh!: THREE.Group;
  public rollGizmoMesh!: THREE.Group;
  public bonesGroup: THREE.Group;

  // Joint lengths
  private L1: number = 0.75; // Base height to shoulder
  private L2: number = 1.25; // Shoulder to elbow
  private L3: number = 1.15; // Elbow to wrist
  private L4: number = 0.55; // Wrist to clamp tip

  // Joint angles (radians)
  public baseAzimuth: number = 0;      // Rotation around Y
  public shoulderAngle: number = 0.35; // Shoulder pitch (X)
  public elbowAngle: number = 0.85;    // Elbow pitch (X)
  public wristAngle: number = -0.55;   // Wrist pitch (X)
  public wristRoll: number = 0;        // Wrist roll (Z)
  public clampOpen: number = 0.45;     // 0 = closed, 1 = fully open

  // Hierarchical 3D Parts
  private baseTurret!: THREE.Group;
  private shoulderPivot!: THREE.Group;
  private upperArm!: THREE.Group;
  private elbowPivot!: THREE.Group;
  private forearm!: THREE.Group;
  private wristPivot!: THREE.Group;
  private wristRollGroup!: THREE.Group;
  private clampBase!: THREE.Group;
  private leftClaw!: THREE.Group;
  private rightClaw!: THREE.Group;

  // Piston assemblies (aiming and telescoping)
  private lowerPistonCylinder!: THREE.Group;
  private lowerPistonRod!: THREE.Group;
  private upperPistonCylinder!: THREE.Group;
  private upperPistonRod!: THREE.Group;
  private clampPistonLeftCyl!: THREE.Group;
  private clampPistonLeftRod!: THREE.Group;
  private clampPistonRightCyl!: THREE.Group;
  private clampPistonRightRod!: THREE.Group;

  // Materials
  private matYellow!: THREE.MeshStandardMaterial;
  private matDarkMetal!: THREE.MeshStandardMaterial;
  private matChrome!: THREE.MeshStandardMaterial;
  private matBrass!: THREE.MeshStandardMaterial;
  private matRubber!: THREE.MeshStandardMaterial;
  private matHazard!: THREE.MeshStandardMaterial;

  // State
  public showBones: boolean = true;
  public boneXRay: boolean = true;

  constructor() {
    this.root = new THREE.Group();
    this.root.name = 'RoboticArm_Assembly';

    this.ikTarget = new THREE.Vector3(0, 1.35, 1.45);
    this.bonesGroup = new THREE.Group();
    this.bonesGroup.name = 'Armature_Bones';

    this.createMaterials();
    this.buildGeometry();
    this.buildGizmos();
    this.buildArmatureDisplay();

    this.root.add(this.bonesGroup);
    this.solveIK(this.ikTarget);
  }

  private createMaterials() {
    // Procedural hazard stripes for safety warning markings
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    for (let i = -256; i < 512; i += 64) {
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 32, 0);
      ctx.lineTo(i + 32 - 128, 256);
      ctx.lineTo(i - 128, 256);
      ctx.closePath();
    }
    ctx.fill();

    const hazardTex = new THREE.CanvasTexture(canvas);
    hazardTex.wrapS = THREE.RepeatWrapping;
    hazardTex.wrapT = THREE.RepeatWrapping;
    hazardTex.repeat.set(2, 1);
    hazardTex.colorSpace = THREE.SRGBColorSpace;

    this.matYellow = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.35,
      metalness: 0.25,
    });

    this.matDarkMetal = new THREE.MeshStandardMaterial({
      color: 0x27272a,
      roughness: 0.5,
      metalness: 0.85,
    });

    this.matChrome = new THREE.MeshStandardMaterial({
      color: 0xe4e4e7,
      roughness: 0.15,
      metalness: 0.95,
    });

    this.matBrass = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.3,
      metalness: 0.8,
    });

    this.matRubber = new THREE.MeshStandardMaterial({
      color: 0x18181b,
      roughness: 0.85,
      metalness: 0.05,
    });

    this.matHazard = new THREE.MeshStandardMaterial({
      map: hazardTex,
      roughness: 0.4,
      metalness: 0.3,
    });
  }

  private buildGeometry() {
    // 1. Pedestal / Base Mount
    const baseMount = new THREE.Group();
    const pedestalGeo = new THREE.CylinderGeometry(0.55, 0.65, 0.22, 32);
    const pedestalMesh = new THREE.Mesh(pedestalGeo, this.matDarkMetal);
    pedestalMesh.position.y = 0.11;
    baseMount.add(pedestalMesh);

    // Decorative hex bolts around pedestal base
    const boltGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.04, 6);
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const bolt = new THREE.Mesh(boltGeo, this.matChrome);
      bolt.position.set(Math.cos(angle) * 0.58, 0.22, Math.sin(angle) * 0.58);
      baseMount.add(bolt);
    }

    // Hazard stripe collar
    const collarGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.16, 32);
    const collar = new THREE.Mesh(collarGeo, this.matHazard);
    collar.position.y = 0.28;
    baseMount.add(collar);
    this.root.add(baseMount);

    // 2. Turret (Rotates around Y azimuth)
    this.baseTurret = new THREE.Group();
    this.baseTurret.position.y = 0.36;
    const turretGeo = new THREE.CylinderGeometry(0.42, 0.45, 0.28, 32);
    const turretMesh = new THREE.Mesh(turretGeo, this.matDarkMetal);
    turretMesh.position.y = 0.14;
    this.baseTurret.add(turretMesh);

    // Upright shoulder brackets
    const bracketGeo = new THREE.BoxGeometry(0.14, 0.55, 0.48);
    const leftBracket = new THREE.Mesh(bracketGeo, this.matYellow);
    leftBracket.position.set(-0.25, 0.42, 0);
    const rightBracket = new THREE.Mesh(bracketGeo, this.matYellow);
    rightBracket.position.set(0.25, 0.42, 0);
    this.baseTurret.add(leftBracket, rightBracket);

    // Lower piston base anchor mount
    const lowerPistonAnchor = new THREE.Group();
    lowerPistonAnchor.position.set(0, 0.28, -0.26);
    const anchorPin = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.32, 16), this.matChrome);
    anchorPin.rotation.z = Math.PI / 2;
    lowerPistonAnchor.add(anchorPin);
    this.baseTurret.add(lowerPistonAnchor);

    this.root.add(this.baseTurret);

    // 3. Shoulder Pivot (Rotates around X pitch)
    this.shoulderPivot = new THREE.Group();
    this.shoulderPivot.position.set(0, 0.65, 0); // Shoulder joint origin
    const shoulderPin = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.68, 32), this.matDarkMetal);
    shoulderPin.rotation.z = Math.PI / 2;
    this.shoulderPivot.add(shoulderPin);

    // 4. Upper Arm (Boom)
    this.upperArm = new THREE.Group();
    // Dual parallel structural beams with rounded bevels and cutouts
    const beamGeo = new THREE.BoxGeometry(0.08, this.L2, 0.24);
    const leftBeam = new THREE.Mesh(beamGeo, this.matYellow);
    leftBeam.position.set(-0.24, this.L2 / 2, 0);
    const rightBeam = new THREE.Mesh(beamGeo, this.matYellow);
    rightBeam.position.set(0.24, this.L2 / 2, 0);

    // Cutout cylinders in beams
    for (let j = 1; j <= 3; j++) {
      const cutoutRing = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.58, 24), this.matDarkMetal);
      cutoutRing.rotation.z = Math.PI / 2;
      cutoutRing.position.set(0, (j * this.L2) / 4, 0);
      this.upperArm.add(cutoutRing);
    }
    this.upperArm.add(leftBeam, rightBeam);

    // Lower Piston Assembly: connects base anchor to Upper Arm
    this.lowerPistonCylinder = new THREE.Group();
    this.lowerPistonCylinder.position.set(0, 0.28, -0.26); // at baseTurret
    const lCylMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.72, 24), this.matDarkMetal);
    lCylMesh.position.y = 0.36;
    this.lowerPistonCylinder.add(lCylMesh);
    this.baseTurret.add(this.lowerPistonCylinder);

    this.lowerPistonRod = new THREE.Group();
    const lRodMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.68, 24), this.matChrome);
    lRodMesh.position.y = 0.34;
    this.lowerPistonRod.add(lRodMesh);
    this.upperArm.add(this.lowerPistonRod);
    this.lowerPistonRod.position.set(0, 0.45, -0.22); // mount point on upper arm

    this.shoulderPivot.add(this.upperArm);
    this.baseTurret.add(this.shoulderPivot);

    // 5. Elbow Pivot (Rotates around X pitch)
    this.elbowPivot = new THREE.Group();
    this.elbowPivot.position.set(0, this.L2, 0); // At top of upper arm
    const elbowPin = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.62, 32), this.matDarkMetal);
    elbowPin.rotation.z = Math.PI / 2;
    this.elbowPivot.add(elbowPin);

    // 6. Forearm (Lower boom)
    this.forearm = new THREE.Group();
    const forearmMainGeo = new THREE.BoxGeometry(0.18, this.L3, 0.22);
    const forearmMain = new THREE.Mesh(forearmMainGeo, this.matYellow);
    forearmMain.position.set(0, this.L3 / 2, 0);

    // Hydraulic lines along forearm
    const cableGeo = new THREE.CylinderGeometry(0.016, 0.016, this.L3 * 0.9, 16);
    const cable1 = new THREE.Mesh(cableGeo, this.matRubber);
    cable1.position.set(0.11, this.L3 / 2, 0.08);
    const cable2 = new THREE.Mesh(cableGeo, this.matRubber);
    cable2.position.set(-0.11, this.L3 / 2, 0.08);
    this.forearm.add(forearmMain, cable1, cable2);

    // Upper Piston Assembly: connects upper arm to forearm
    this.upperPistonCylinder = new THREE.Group();
    this.upperPistonCylinder.position.set(0, 0.85, 0.18); // on upper arm
    const uCylMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.65, 24), this.matDarkMetal);
    uCylMesh.position.y = 0.325;
    this.upperPistonCylinder.add(uCylMesh);
    this.upperArm.add(this.upperPistonCylinder);

    this.upperPistonRod = new THREE.Group();
    this.upperPistonRod.position.set(0, 0.38, 0.16); // on forearm
    const uRodMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.62, 24), this.matChrome);
    uRodMesh.position.y = 0.31;
    this.upperPistonRod.add(uRodMesh);
    this.forearm.add(this.upperPistonRod);

    this.elbowPivot.add(this.forearm);
    this.upperArm.add(this.elbowPivot);

    // 7. Wrist Pivot (Pitch around X)
    this.wristPivot = new THREE.Group();
    this.wristPivot.position.set(0, this.L3, 0);
    const wristPin = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.42, 24), this.matDarkMetal);
    wristPin.rotation.z = Math.PI / 2;
    this.wristPivot.add(wristPin);

    // 8. Wrist Roll (Roll around Z axis)
    this.wristRollGroup = new THREE.Group();
    const rollMotor = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.22, 32), this.matDarkMetal);
    rollMotor.position.y = 0.11;
    this.wristRollGroup.add(rollMotor);

    // 9. Clamp Gripper Assembly
    this.clampBase = new THREE.Group();
    this.clampBase.position.set(0, 0.22, 0);

    const clampBodyGeo = new THREE.BoxGeometry(0.38, 0.16, 0.24);
    const clampBody = new THREE.Mesh(clampBodyGeo, this.matDarkMetal);
    this.clampBase.add(clampBody);

    // Left Claw Finger (driven by transformation constraint from clamp open/close controller)
    this.leftClaw = new THREE.Group();
    this.leftClaw.position.set(-0.14, 0.08, 0);
    const clawShape = new THREE.Shape();
    clawShape.moveTo(0, 0);
    clawShape.lineTo(0.04, 0.15);
    clawShape.lineTo(0.08, 0.32);
    clawShape.lineTo(0.14, 0.42);
    clawShape.lineTo(0.09, 0.44);
    clawShape.lineTo(0.02, 0.34);
    clawShape.lineTo(-0.04, 0.15);
    clawShape.closePath();

    const extrudeSettings = { depth: 0.08, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: 0.015, bevelThickness: 0.015 };
    const clawGeo = new THREE.ExtrudeGeometry(clawShape, extrudeSettings);
    clawGeo.center();

    const leftClawMesh = new THREE.Mesh(clawGeo, this.matYellow);
    leftClawMesh.position.set(0, 0.22, 0);
    // Rubber grip pad on inner jaw
    const gripGeo = new THREE.BoxGeometry(0.02, 0.24, 0.07);
    const leftGrip = new THREE.Mesh(gripGeo, this.matRubber);
    leftGrip.position.set(0.06, 0.22, 0);
    this.leftClaw.add(leftClawMesh, leftGrip);
    this.clampBase.add(this.leftClaw);

    // Right Claw Finger (mirrored with preserved outward CCW triangle winding)
    this.rightClaw = new THREE.Group();
    this.rightClaw.position.set(0.14, 0.08, 0);
    const rightClawGeo = createMirroredGeometry(clawGeo);
    const rightClawMesh = new THREE.Mesh(rightClawGeo, this.matYellow);
    rightClawMesh.position.set(0, 0.22, 0);
    const rightGrip = new THREE.Mesh(gripGeo, this.matRubber);
    rightGrip.position.set(-0.06, 0.22, 0);
    this.rightClaw.add(rightClawMesh, rightGrip);
    this.clampBase.add(this.rightClaw);

    // Small hydraulic clamp actuators
    this.clampPistonLeftCyl = new THREE.Group();
    this.clampPistonLeftCyl.position.set(-0.08, -0.04, 0);
    const cPistMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.16, 16), this.matBrass);
    this.clampPistonLeftCyl.add(cPistMesh);
    this.clampBase.add(this.clampPistonLeftCyl);

    this.wristRollGroup.add(this.clampBase);
    this.wristPivot.add(this.wristRollGroup);
    this.forearm.add(this.wristPivot);
  }

  private buildGizmos() {
    // 1. Circle Gizmo for Main IK Target (Nico's tutorial recommendation)
    this.ikTargetMesh = new THREE.Group();
    this.ikTargetMesh.name = 'IK_Target_Gizmo';
    const circleGeo = new THREE.TorusGeometry(0.18, 0.022, 16, 36);
    const circleMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.5,
      roughness: 0.2,
      metalness: 0.8,
    });
    const circleMesh = new THREE.Mesh(circleGeo, circleMat);
    circleMesh.rotation.x = Math.PI / 2;
    this.ikTargetMesh.add(circleMesh);

    // Crosshair target wires
    const crossGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.38, 8);
    const crossX = new THREE.Mesh(crossGeo, circleMat);
    crossX.rotation.z = Math.PI / 2;
    const crossZ = new THREE.Mesh(crossGeo, circleMat);
    crossZ.rotation.x = Math.PI / 2;
    this.ikTargetMesh.add(crossX, crossZ);

    this.root.add(this.ikTargetMesh);

    // 2. Roll Gizmo for Wrist (steering the end head roll)
    this.rollGizmoMesh = new THREE.Group();
    this.rollGizmoMesh.name = 'Wrist_Roll_Gizmo';
    const rollRingGeo = new THREE.TorusGeometry(0.14, 0.016, 16, 32);
    const rollMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.4,
      roughness: 0.2,
      metalness: 0.8,
    });
    const rollRing = new THREE.Mesh(rollRingGeo, rollMat);
    this.rollGizmoMesh.add(rollRing);
    this.wristRollGroup.add(this.rollGizmoMesh);
    this.rollGizmoMesh.position.set(0, 0.12, 0);

    // 3. Arrow Gizmo for Clamp Open/Close Driver
    this.clampGizmoMesh = new THREE.Group();
    this.clampGizmoMesh.name = 'Clamp_OpenClose_Gizmo';
    const arrowShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.22, 16),
      new THREE.MeshStandardMaterial({ color: 0xec4899, emissive: 0xbe185d, emissiveIntensity: 0.5 })
    );
    arrowShaft.position.y = 0.11;
    const arrowHead = new THREE.Mesh(
      new THREE.ConeGeometry(0.045, 0.09, 16),
      new THREE.MeshStandardMaterial({ color: 0xec4899, emissive: 0xbe185d, emissiveIntensity: 0.6 })
    );
    arrowHead.position.y = 0.24;
    this.clampGizmoMesh.add(arrowShaft, arrowHead);
    this.clampBase.add(this.clampGizmoMesh);
    this.clampGizmoMesh.position.set(0, 0.36, 0);
  }

  private buildArmatureDisplay() {
    // Octahedral 3D bone visualization like Blender's armature display
    this.bonesGroup.clear();
    const boneMat = new THREE.MeshBasicMaterial({
      color: 0x60a5fa,
      wireframe: true,
      depthTest: !this.boneXRay,
    });

    const createOctahedralBone = (length: number) => {
      const geom = new THREE.BufferGeometry();
      const w = 0.08 * length;
      const headY = 0.2 * length;
      const vertices = new Float32Array([
        // Base to widest point
        0, 0, 0,  -w, headY, -w,   w, headY, -w,
        0, 0, 0,   w, headY, -w,   w, headY,  w,
        0, 0, 0,   w, headY,  w,  -w, headY,  w,
        0, 0, 0,  -w, headY,  w,  -w, headY, -w,
        // Widest point to tip
        0, length, 0,   w, headY, -w,  -w, headY, -w,
        0, length, 0,   w, headY,  w,   w, headY, -w,
        0, length, 0,  -w, headY,  w,   w, headY,  w,
        0, length, 0,  -w, headY, -w,  -w, headY,  w,
      ]);
      geom.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
      geom.computeVertexNormals();
      return new THREE.Mesh(geom, boneMat);
    };

    // Bone 1: Base to Shoulder
    const boneBase = createOctahedralBone(this.L1);
    boneBase.name = 'Bone_Base';

    // Bone 2: Shoulder to Elbow
    const boneUpper = createOctahedralBone(this.L2);
    boneUpper.name = 'Bone_UpperArm';

    // Bone 3: Elbow to Wrist
    const boneForearm = createOctahedralBone(this.L3);
    boneForearm.name = 'Bone_Forearm';

    // Bone 4: Wrist to Clamp
    const boneWrist = createOctahedralBone(this.L4);
    boneWrist.name = 'Bone_Clamp';

    this.baseTurret.add(boneBase);
    this.upperArm.add(boneUpper);
    this.forearm.add(boneForearm);
    this.clampBase.add(boneWrist);

    this.bonesGroup.visible = this.showBones;
  }

  /**
   * Analytical + Two-Bone Inverse Kinematics solver
   * Solves Base azimuth, Shoulder angle, Elbow angle, and Wrist pitch
   * so the gripper clamp reaches targetPos.
   */
  public solveIK(targetPos: THREE.Vector3) {
    this.ikTarget.copy(targetPos);

    // Offset relative to arm root position, divided by scale
    const s = this.root.scale.x || 1.0;
    const relX = (targetPos.x - this.root.position.x) / s;
    const relY = (targetPos.y - this.root.position.y) / s;
    const relZ = (targetPos.z - this.root.position.z) / s;

    this.ikTargetMesh.position.set(relX, relY, relZ);

    // 1. Azimuth angle (rotation around arm Y)
    this.baseAzimuth = Math.atan2(relX, relZ);
    this.baseTurret.rotation.y = this.baseAzimuth;

    // Project target into 2D plane of the arm
    const groundDist = Math.sqrt(relX * relX + relZ * relZ);
    const shoulderWorldY = 0.36 + 0.65; // baseTurret height + shoulderPivot height
    const dy = relY - shoulderWorldY;

    // Wrist target offset: subtract wrist/clamp length pointing roughly downwards/forward
    // In Nico's video: clamp head points downwards by default
    const wristOffset = new THREE.Vector2(0, -this.L4 * 0.7);
    const target2D = new THREE.Vector2(groundDist + wristOffset.x, dy - wristOffset.y);
    const distToTarget = target2D.length();

    // Clamp reach to avoid mathematical singularities
    const maxReach = (this.L2 + this.L3) * 0.985;
    const minReach = Math.abs(this.L2 - this.L3) * 1.05;
    const clampedDist = THREE.MathUtils.clamp(distToTarget, minReach, maxReach);

    // Law of cosines for shoulder and elbow angles
    // c^2 = a^2 + b^2 - 2ab*cos(C)
    const cosElbow = (this.L2 * this.L2 + this.L3 * this.L3 - clampedDist * clampedDist) / (2 * this.L2 * this.L3);
    const clampedCosElbow = THREE.MathUtils.clamp(cosElbow, -1, 1);
    const interiorElbow = Math.acos(clampedCosElbow);
    this.elbowAngle = Math.PI - interiorElbow;

    const cosShoulderOffset = (this.L2 * this.L2 + clampedDist * clampedDist - this.L3 * this.L3) / (2 * this.L2 * clampedDist);
    const shoulderOffset = Math.acos(THREE.MathUtils.clamp(cosShoulderOffset, -1, 1));
    const targetAngle = Math.atan2(target2D.y, target2D.x);

    // Shoulder angle from vertical
    this.shoulderAngle = (Math.PI / 2 - targetAngle) - shoulderOffset;

    // Wrist keeps the gripper pointing down/aligned with IK target orientation
    this.wristAngle = -(this.shoulderAngle + this.elbowAngle - Math.PI / 2);

    // Apply joint rotations
    this.shoulderPivot.rotation.x = this.shoulderAngle;
    this.elbowPivot.rotation.x = this.elbowAngle;
    this.wristPivot.rotation.x = this.wristAngle;
    this.wristRollGroup.rotation.y = this.wristRoll;

    // Update Clamp Claws based on clampOpen factor (Transformation Constraint: 0 to 1 -> 0° to 65°)
    const maxClawAngle = THREE.MathUtils.degToRad(65);
    const clawRot = this.clampOpen * maxClawAngle;
    this.leftClaw.rotation.z = clawRot;
    this.rightClaw.rotation.z = -clawRot;

    // Update Hydraulic Pistons dynamically (damp track lookAt alignment)
    this.updatePistons();
  }

  /**
   * Damp-track hydraulic piston alignment
   * Calculates world positions of piston anchors and rotates cylinder & rod to point at each other.
   */
  private updatePistons() {
    this.root.updateMatrixWorld(true);

    const worldPosA = new THREE.Vector3();
    const worldPosB = new THREE.Vector3();

    // Lower Piston (base to upper arm)
    this.lowerPistonCylinder.getWorldPosition(worldPosA);
    this.lowerPistonRod.getWorldPosition(worldPosB);

    const lowerDist = worldPosA.distanceTo(worldPosB);
    this.lowerPistonCylinder.lookAt(worldPosB);
    this.lowerPistonCylinder.rotateX(Math.PI / 2);

    this.lowerPistonRod.lookAt(worldPosA);
    this.lowerPistonRod.rotateX(Math.PI / 2);

    // Upper Piston (upper arm to forearm)
    this.upperPistonCylinder.getWorldPosition(worldPosA);
    this.upperPistonRod.getWorldPosition(worldPosB);

    this.upperPistonCylinder.lookAt(worldPosB);
    this.upperPistonCylinder.rotateX(Math.PI / 2);

    this.upperPistonRod.lookAt(worldPosA);
    this.upperPistonRod.rotateX(Math.PI / 2);
  }

  public setClampOpen(factor: number) {
    this.clampOpen = THREE.MathUtils.clamp(factor, 0, 1);
    const maxClawAngle = THREE.MathUtils.degToRad(65);
    const clawRot = this.clampOpen * maxClawAngle;
    this.leftClaw.rotation.z = clawRot;
    this.rightClaw.rotation.z = -clawRot;
  }

  public setWristRoll(radians: number) {
    this.wristRoll = radians;
    this.wristRollGroup.rotation.y = this.wristRoll;
  }

  public toggleBonesVisibility(show?: boolean) {
    this.showBones = show !== undefined ? show : !this.showBones;
    this.bonesGroup.visible = this.showBones;
  }
}

/**
 * Mirrors a BufferGeometry across the X axis while reversing triangle winding
 * so front faces and computed vertex normals remain outward-facing.
 */
export function createMirroredGeometry(source: THREE.BufferGeometry): THREE.BufferGeometry {
  const mirrored = source.clone();
  const pos = mirrored.attributes.position as THREE.BufferAttribute | undefined;
  if (!pos) return mirrored;

  for (let i = 0; i < pos.count; i++) {
    pos.setX(i, -pos.getX(i));
  }
  pos.needsUpdate = true;

  const index = mirrored.getIndex();
  if (index) {
    const arr = index.array as Uint16Array | Uint32Array;
    for (let i = 0; i + 2 < arr.length; i += 3) {
      const tmp = arr[i + 1];
      arr[i + 1] = arr[i + 2];
      arr[i + 2] = tmp;
    }
    index.needsUpdate = true;
  } else {
    const attrNames = Object.keys(mirrored.attributes);
    const triCount = Math.floor(pos.count / 3);
    for (const attrName of attrNames) {
      const attr = mirrored.attributes[attrName] as THREE.BufferAttribute;
      const itemSize = attr.itemSize;
      const arr = attr.array as Float32Array;
      for (let t = 0; t < triCount; t++) {
        const v1Offset = (t * 3 + 1) * itemSize;
        const v2Offset = (t * 3 + 2) * itemSize;
        for (let c = 0; c < itemSize; c++) {
          const tmp = arr[v1Offset + c];
          arr[v1Offset + c] = arr[v2Offset + c];
          arr[v2Offset + c] = tmp;
        }
      }
      attr.needsUpdate = true;
    }
  }

  mirrored.computeVertexNormals();
  mirrored.computeBoundingBox();
  mirrored.computeBoundingSphere();
  return mirrored;
}
