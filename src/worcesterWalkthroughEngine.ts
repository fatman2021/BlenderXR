/**
 * Complete Architectural, Thermal, Fluid, Robotics & Walkthrough Engine
 * for the Worcester Exascale Data Center & Aquaculture Project (2027-2057).
 *
 * Designed as an actual walkable 3D-2D physical facility simulation with 4 zones:
 *   1. Liquid Lead Fast Breeder Reactor Vault (1,200 MWth + Molten Salt IHX)
 *   2. Exascale Supercomputer Hall & Quantum Cryostat (2.45+ ExaFLOPS, 9.4-15 mK)
 *   3. Closed-Loop Aquaculture Greenhouse (Salmonid/Tilapia Biomass & Dispenser Feeders)
 *   4. Flywheel Energy Storage, Atmospheric Water Condenser & Smart Habitats
 */

import { WorcesterProject } from './worcesterProject';
import { APPLE2_PALETTE } from './robotOdysseyEngine';

export type WorcesterZoneId = 'reactor_vault' | 'exascale_hall' | 'aquaculture_bay' | 'flywheel_yard';

export interface WorcesterWallBox {
  id: string;
  zone: WorcesterZoneId;
  label: string;
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  colorHex: string;
  emissive?: boolean;
  translucent?: boolean;
  collidable: boolean;
  role:
    | 'floor'
    | 'wall'
    | 'reactor_core'
    | 'control_rod'
    | 'molten_pipe'
    | 'exascale_rack'
    | 'quantum_cryostat'
    | 'aqua_tank'
    | 'aqua_biofilter'
    | 'flywheel'
    | 'water_condenser'
    | 'walkway'
    | 'console';
}

export interface WorcesterInteractable {
  id: string;
  zone: WorcesterZoneId;
  label: string;
  description: string;
  x: number;
  y: number;
  z: number;
  active: boolean;
  kind: 'scram_valve' | 'coolant_pump' | 'aqua_feeder' | 'quantum_cryo' | 'flywheel_clutch' | 'robot_dispatch';
  colorHex: string;
}

export interface WorcesterMobileUnit {
  id: string;
  kind: 'odyssey_drone' | 'salmon' | 'flywheel_rotor';
  label: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  colorHex: string;
  phase: number;
}

export interface WorcesterWaypoint {
  id: string;
  zone: WorcesterZoneId;
  label: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  summary: string;
}

export interface WorcesterWalkthroughState {
  tick: number;
  facilityWidth: number;
  facilityDepth: number;
  player: {
    x: number;
    y: number;
    z: number;
    vy: number;
    yaw: number;
    pitch: number;
    grounded: boolean;
    activeZone: WorcesterZoneId;
    guidedTourActive: boolean;
    tourIndex: number;
  };
  telemetry: {
    scenarioId: string;
    powerMWth: number;
    leadReactorTempC: number;
    moltenSaltTempC: number;
    chipJunctionTempC: number;
    quantumMilliKelvin: number;
    exascalePFLOPS: number;
    aquaWaterTempC: number;
    dissolvedOxygenMgL: number;
    fishBiomassKg: number;
    flywheelRpm: number;
    waterCondensedLitersHr: number;
    passiveConvectionActive: boolean;
    pumpsOnline: boolean;
    feedersRunning: boolean;
    cryoLocked: boolean;
    flywheelEngaged: boolean;
  };
  structures: WorcesterWallBox[];
  interactables: WorcesterInteractable[];
  mobiles: WorcesterMobileUnit[];
  waypoints: WorcesterWaypoint[];
  eventLog: string[];
}

export const WORCESTER_WAYPOINTS: WorcesterWaypoint[] = [
  {
    id: 'wp_plaza',
    zone: 'exascale_hall',
    label: 'Campus Atrium',
    x: 0,
    y: 1.75,
    z: 9.5,
    yaw: 0,
    summary: 'Central Spine linking Reactor Vault (West), Exascale & Quantum (North), Aquaculture (East), and Flywheels (South-East).',
  },
  {
    id: 'wp_reactor',
    zone: 'reactor_vault',
    label: 'Reactor Vault',
    x: -8.2,
    y: 1.75,
    z: 1.4,
    yaw: Math.PI * 0.25,
    summary: '1,200 MWth Liquid Lead-Cooled Fast Breeder core with passive natural-convection loops & triple-barrier Molten Salt IHX.',
  },
  {
    id: 'wp_exascale',
    zone: 'exascale_hall',
    label: 'Exascale & Quantum',
    x: 0.0,
    y: 1.75,
    z: -5.2,
    yaw: 0,
    summary: '2.45+ ExaFLOPS direct-to-chip liquid-cooled compute aisles + 9.4–15 mK Quantum Dilution Cryostat.',
  },
  {
    id: 'wp_aqua',
    zone: 'aquaculture_bay',
    label: 'Aquaculture Bay',
    x: 10.5,
    y: 1.75,
    z: 1.8,
    yaw: 0,
    summary: 'Closed-loop heated salmonid & tilapia raceways utilizing reclaimed low-grade waste heat + Redstone auto-feeders.',
  },
  {
    id: 'wp_flywheel',
    zone: 'flywheel_yard',
    label: 'Flywheel & Water',
    x: 9.5,
    y: 1.75,
    z: 5.4,
    yaw: Math.PI * 0.85,
    summary: 'Kinetic Flywheel Energy Storage array + Silica Atmospheric Water Condenser reserve.',
  },
];

export function detectWorcesterZone(x: number, z: number): WorcesterZoneId {
  if (x < -5.5) return 'reactor_vault';
  if (x > 5.5 && z < 4.5) return 'aquaculture_bay';
  if (x > 5.5 && z >= 4.5) return 'flywheel_yard';
  return 'exascale_hall';
}

function buildCampusArchitecture(): WorcesterWallBox[] {
  const b: WorcesterWallBox[] = [];
  const add = (item: WorcesterWallBox) => b.push(item);

  // Outer perimeter fence / structural curb (low visual perimeter, wide open doors/bays >= 4m)
  add({
    id: 'campus_slab',
    zone: 'exascale_hall',
    label: 'Reinforced Campus Foundation',
    x: 0,
    y: -0.25,
    z: 0,
    sx: 36,
    sy: 0.5,
    sz: 28,
    colorHex: '#1f2633',
    collidable: false,
    role: 'floor',
  });

  // Walkways connecting all 4 zones cleanly (no narrow gaps)
  add({
    id: 'walkway_east_west',
    zone: 'exascale_hall',
    label: 'Main East-West Conduit Spine',
    x: 0,
    y: 0.03,
    z: 2.5,
    sx: 30,
    sy: 0.06,
    sz: 3.4,
    colorHex: '#334155',
    collidable: false,
    role: 'walkway',
  });
  add({
    id: 'walkway_north_south',
    zone: 'exascale_hall',
    label: 'Central Atrium Promenade',
    x: 0,
    y: 0.035,
    z: 0,
    sx: 3.6,
    sy: 0.06,
    sz: 24,
    colorHex: '#3b4a62',
    collidable: false,
    role: 'walkway',
  });

  // --- ZONE 1: REACTOR VAULT (West: x ~ -13..-7, z ~ -8..6) ---
  add({
    id: 'reactor_pedestal',
    zone: 'reactor_vault',
    label: 'Lead Containment Plinth',
    x: -12,
    y: 0.4,
    z: -3.5,
    sx: 5.4,
    sy: 0.8,
    sz: 5.4,
    colorHex: '#3f3f46',
    collidable: true,
    role: 'floor',
  });
  add({
    id: 'reactor_core_vessel',
    zone: 'reactor_vault',
    label: '1,200 MWth Liquid Lead FBR Core',
    x: -12,
    y: 2.6,
    z: -3.5,
    sx: 2.6,
    sy: 3.8,
    sz: 2.6,
    colorHex: '#f59e0b',
    emissive: true,
    collidable: true,
    role: 'reactor_core',
  });
  for (let i = -1; i <= 1; i++) {
    add({
      id: `control_rod_${i + 1}`,
      zone: 'reactor_vault',
      label: `Control Rod Assembly #${i + 2}`,
      x: -12 + i * 0.75,
      y: 4.9,
      z: -3.5,
      sx: 0.35,
      sy: 1.4,
      sz: 0.35,
      colorHex: '#94a3b8',
      collidable: false,
      role: 'control_rod',
    });
  }
  // Shielding containment wall pillars (open arched bay so user can walk right around vessel)
  add({
    id: 'reactor_shield_n',
    zone: 'reactor_vault',
    label: 'Borated Concrete Shield North',
    x: -12,
    y: 2.2,
    z: -10.5,
    sx: 8.5,
    sy: 4.4,
    sz: 0.9,
    colorHex: '#475569',
    collidable: true,
    role: 'wall',
  });
  add({
    id: 'reactor_shield_w',
    zone: 'reactor_vault',
    label: 'Borated Concrete Shield West',
    x: -16.5,
    y: 2.2,
    z: -3.5,
    sx: 0.9,
    sy: 4.4,
    sz: 14,
    colorHex: '#475569',
    collidable: true,
    role: 'wall',
  });
  // Molten Salt IHX & Piping linking Reactor (-12) -> Exascale (-4) & Aquaculture (+7)
  add({
    id: 'ihx_unit',
    zone: 'reactor_vault',
    label: 'Triple-Barrier Molten Salt IHX',
    x: -7.5,
    y: 1.5,
    z: -4.2,
    sx: 2.2,
    sy: 3.0,
    sz: 2.2,
    colorHex: '#ea580c',
    emissive: true,
    collidable: true,
    role: 'molten_pipe',
  });
  add({
    id: 'pipe_primary_bridge',
    zone: 'reactor_vault',
    label: 'Hot Leg Lead Conduit',
    x: -9.8,
    y: 3.2,
    z: -3.8,
    sx: 3.5,
    sy: 0.55,
    sz: 0.55,
    colorHex: '#f97316',
    emissive: true,
    collidable: false,
    role: 'molten_pipe',
  });
  add({
    id: 'pipe_exascale_manifold',
    zone: 'exascale_hall',
    label: 'Direct-to-Chip Coolant Header',
    x: -4.5,
    y: 3.5,
    z: -6.0,
    sx: 5.5,
    sy: 0.45,
    sz: 0.45,
    colorHex: '#38bdf8',
    emissive: true,
    collidable: false,
    role: 'molten_pipe',
  });
  add({
    id: 'pipe_aqua_heat_recovery',
    zone: 'aquaculture_bay',
    label: 'Aquaculture Thermal Recapture Loop',
    x: 4.0,
    y: 3.4,
    z: -4.0,
    sx: 9.5,
    sy: 0.45,
    sz: 0.45,
    colorHex: '#14b8a6',
    emissive: true,
    collidable: false,
    role: 'molten_pipe',
  });

  // --- ZONE 2: EXASCALE COMPUTE HALL & QUANTUM CRYOSTAT (North/Center: x ~ -4..4, z ~ -12..-3) ---
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      const rx = -3.6 + col * 2.4;
      const rz = -10.5 + row * 3.4;
      add({
        id: `rack_${row}_${col}`,
        zone: 'exascale_hall',
        label: `Exascale Optical Rack [${row + 1},${col + 1}]`,
        x: rx,
        y: 1.5,
        z: rz,
        sx: 1.15,
        sy: 3.0,
        sz: 1.4,
        colorHex: '#0f172a',
        emissive: true,
        collidable: true,
        role: 'exascale_rack',
      });
    }
  }
  // Quantum Dilution Cryostat Chandelier
  add({
    id: 'quantum_cryostat_stage',
    zone: 'exascale_hall',
    label: '15 mK Quantum Dilution Cryostat',
    x: 0,
    y: 2.3,
    z: -12.6,
    sx: 2.0,
    sy: 3.6,
    sz: 2.0,
    colorHex: '#eab308',
    emissive: true,
    collidable: true,
    role: 'quantum_cryostat',
  });

  // --- ZONE 3: CLOSED-LOOP AQUACULTURE BAY (East: x ~ 7..16, z ~ -10..2) ---
  for (let t = 0; t < 2; t++) {
    const tz = -7.5 + t * 5.2;
    add({
      id: `aqua_tank_${t}`,
      zone: 'aquaculture_bay',
      label: t === 0 ? 'Salmonid Cold-Warm Raceway #1' : 'Tilapia Recirculation Basin #2',
      x: 11.5,
      y: 0.9,
      z: tz,
      sx: 7.4,
      sy: 1.4,
      sz: 3.4,
      colorHex: '#06b6d4',
      emissive: true,
      translucent: true,
      collidable: true,
      role: 'aqua_tank',
    });
  }
  add({
    id: 'aqua_biofilter',
    zone: 'aquaculture_bay',
    label: 'Biofilter & Oxygenation Tower',
    x: 16.0,
    y: 1.8,
    z: -4.9,
    sx: 1.8,
    sy: 3.6,
    sz: 3.2,
    colorHex: '#10b981',
    emissive: true,
    collidable: true,
    role: 'aqua_biofilter',
  });

  // --- ZONE 4: FLYWHEEL ENERGY & WATER CONDENSER YARD (South-East: x ~ 7..15, z ~ 6..12) ---
  for (let f = 0; f < 3; f++) {
    add({
      id: `flywheel_${f}`,
      zone: 'flywheel_yard',
      label: `Kinetic Flywheel Bank #${f + 1}`,
      x: 8.5 + f * 3.0,
      y: 1.2,
      z: 9.2,
      sx: 1.8,
      sy: 2.2,
      sz: 1.8,
      colorHex: '#6366f1',
      emissive: true,
      collidable: true,
      role: 'flywheel',
    });
  }
  add({
    id: 'water_condenser',
    zone: 'flywheel_yard',
    label: 'Silica Atmospheric Water Condenser',
    x: 14.5,
    y: 1.6,
    z: 6.2,
    sx: 2.4,
    sy: 3.2,
    sz: 2.2,
    colorHex: '#0ea5e9',
    emissive: true,
    collidable: true,
    role: 'water_condenser',
  });

  // Operator Consoles at Zone Hubs
  const consoleSpots: Array<[string, WorcesterZoneId, number, number, string]> = [
    ['console_reactor', 'reactor_vault', -8.8, -0.5, '#f59e0b'],
    ['console_exascale', 'exascale_hall', -2.4, -3.2, '#38bdf8'],
    ['console_aqua', 'aquaculture_bay', 7.2, -3.5, '#10b981'],
    ['console_flywheel', 'flywheel_yard', 7.2, 6.2, '#a855f7'],
  ];
  for (const [id, zone, cx, cz, col] of consoleSpots) {
    add({
      id,
      zone,
      label: `${zone.replace('_', ' ').toUpperCase()} Control Desk`,
      x: cx,
      y: 0.7,
      z: cz,
      sx: 1.1,
      sy: 1.2,
      sz: 0.8,
      colorHex: col,
      emissive: true,
      collidable: true,
      role: 'console',
    });
  }

  return b;
}

export function createWorcesterWalkthrough(project?: WorcesterProject): WorcesterWalkthroughState {
  const structures = buildCampusArchitecture();
  const mobiles: WorcesterMobileUnit[] = [
    {
      id: 'drone_scanner',
      kind: 'odyssey_drone',
      label: 'SCANNER Thermal Bot',
      x: -1.8,
      y: 0.55,
      z: -6.8,
      yaw: 0,
      colorHex: APPLE2_PALETTE.orange,
      phase: 0,
    },
    {
      id: 'drone_sparky',
      kind: 'odyssey_drone',
      label: 'SPARKY Reactor Bot',
      x: -8.5,
      y: 0.55,
      z: -2.0,
      yaw: 1.5,
      colorHex: APPLE2_PALETTE.green,
      phase: 1.4,
    },
    {
      id: 'salmon_1',
      kind: 'salmon',
      label: 'Atlantic Salmon School A',
      x: 10.5,
      y: 1.0,
      z: -7.5,
      yaw: 0,
      colorHex: '#fb7185',
      phase: 0.5,
    },
    {
      id: 'salmon_2',
      kind: 'salmon',
      label: 'Tilapia Biomass School B',
      x: 12.2,
      y: 1.0,
      z: -2.3,
      yaw: 2.1,
      colorHex: '#fbbf24',
      phase: 2.4,
    },
  ];

  const interactables: WorcesterInteractable[] = [
    {
      id: 'ctrl_scram',
      zone: 'reactor_vault',
      label: 'Passive Convection SCRAM Test',
      description: 'De-energizes mechanical pumps to verify Liquid Lead natural convection safety.',
      x: -8.8,
      y: 1.35,
      z: -0.5,
      active: Boolean(project?.isSafetyTestRunning),
      kind: 'scram_valve',
      colorHex: '#ef4444',
    },
    {
      id: 'ctrl_pumps',
      zone: 'reactor_vault',
      label: 'Molten Salt IHX Coolant Pumps',
      description: 'Controls primary-to-tertiary thermal transfer circulation.',
      x: -7.5,
      y: 1.4,
      z: -1.5,
      active: true,
      kind: 'coolant_pump',
      colorHex: '#38bdf8',
    },
    {
      id: 'ctrl_cryo',
      zone: 'exascale_hall',
      label: 'Quantum Dilution Cryostat Loop',
      description: 'Locks 9.4–15 mK He-3/He-4 cooling stage for Quantum Co-Processors.',
      x: -2.4,
      y: 1.35,
      z: -3.2,
      active: true,
      kind: 'quantum_cryo',
      colorHex: '#eab308',
    },
    {
      id: 'ctrl_feeder',
      zone: 'aquaculture_bay',
      label: '1.21 Crafter / Aquaculture Auto-Feeder',
      description: 'Releases nutrient pellets & oxygenates closed-loop salmon/tilapia tanks.',
      x: 7.2,
      y: 1.35,
      z: -3.5,
      active: true,
      kind: 'aqua_feeder',
      colorHex: '#10b981',
    },
    {
      id: 'ctrl_flywheel',
      zone: 'flywheel_yard',
      label: 'Flywheel Kinetic Grid Buffer',
      description: 'Engages regenerative flywheel storage + atmospheric water condensers.',
      x: 7.2,
      y: 1.35,
      z: 6.2,
      active: true,
      kind: 'flywheel_clutch',
      colorHex: '#a855f7',
    },
  ];

  const state: WorcesterWalkthroughState = {
    tick: 0,
    facilityWidth: 36,
    facilityDepth: 28,
    player: {
      x: WORCESTER_WAYPOINTS[0].x,
      y: WORCESTER_WAYPOINTS[0].y,
      z: WORCESTER_WAYPOINTS[0].z,
      vy: 0,
      yaw: WORCESTER_WAYPOINTS[0].yaw,
      pitch: -0.1,
      grounded: true,
      activeZone: 'exascale_hall',
      guidedTourActive: false,
      tourIndex: 0,
    },
    telemetry: {
      scenarioId: project?.selectedScenario ?? 'A',
      powerMWth: project?.powerMWth ?? 1200,
      leadReactorTempC: project?.leadReactorTempC ?? 485,
      moltenSaltTempC: project?.moltenSaltTempC ?? 390,
      chipJunctionTempC: project?.chipJunctionTempC ?? 42.1,
      quantumMilliKelvin: project?.quantumMilliKelvin ?? 14.8,
      exascalePFLOPS: project?.exascalePFLOPS ?? 2450,
      aquaWaterTempC: 16.8,
      dissolvedOxygenMgL: 8.6,
      fishBiomassKg: 142000,
      flywheelRpm: 18400,
      waterCondensedLitersHr: 6400,
      passiveConvectionActive: Boolean(project?.isSafetyTestRunning),
      pumpsOnline: true,
      feedersRunning: true,
      cryoLocked: true,
      flywheelEngaged: true,
    },
    structures,
    interactables,
    mobiles,
    waypoints: WORCESTER_WAYPOINTS,
    eventLog: ['Entered Worcester Exascale Data Center & Aquaculture 3D Walkthrough.'],
  };

  return state;
}

export function teleportToWorcesterWaypoint(
  state: WorcesterWalkthroughState,
  waypointId: string
): WorcesterWaypoint | null {
  const wp = state.waypoints.find((w) => w.id === waypointId);
  if (!wp) return null;
  state.player.x = wp.x;
  state.player.y = wp.y;
  state.player.z = wp.z;
  state.player.yaw = wp.yaw;
  state.player.activeZone = wp.zone;
  state.player.tourIndex = state.waypoints.indexOf(wp);
  state.eventLog.unshift(`Moved to ${wp.label}: ${wp.summary}`);
  if (state.eventLog.length > 8) state.eventLog.length = 8;
  return wp;
}

export function toggleWorcesterInteractable(
  state: WorcesterWalkthroughState,
  interactableId: string,
  project?: WorcesterProject
): string {
  const item = state.interactables.find((i) => i.id === interactableId);
  if (!item) return 'Control not found.';
  item.active = !item.active;

  if (item.kind === 'scram_valve') {
    state.telemetry.passiveConvectionActive = item.active;
    if (item.active) {
      state.telemetry.pumpsOnline = false;
      const pumpCtrl = state.interactables.find((i) => i.kind === 'coolant_pump');
      if (pumpCtrl) pumpCtrl.active = false;
      if (project) project.runPassiveSafetyTest();
    } else {
      state.telemetry.pumpsOnline = true;
      const pumpCtrl = state.interactables.find((i) => i.kind === 'coolant_pump');
      if (pumpCtrl) pumpCtrl.active = true;
    }
  } else if (item.kind === 'coolant_pump') {
    state.telemetry.pumpsOnline = item.active;
  } else if (item.kind === 'quantum_cryo') {
    state.telemetry.cryoLocked = item.active;
  } else if (item.kind === 'aqua_feeder') {
    state.telemetry.feedersRunning = item.active;
  } else if (item.kind === 'flywheel_clutch') {
    state.telemetry.flywheelEngaged = item.active;
  }

  const msg = `${item.label}: ${item.active ? 'ENGAGED' : 'STANDBY'}`;
  state.eventLog.unshift(`[t=${state.tick}] ${msg}`);
  if (state.eventLog.length > 8) state.eventLog.length = 8;
  return msg;
}

export function moveWorcesterPlayer(
  state: WorcesterWalkthroughState,
  moveFwd = 0,
  moveStrafe = 0,
  turnYaw = 0,
  jump = false
): void {
  const p = state.player;
  p.yaw += turnYaw;
  const speed = 0.85;
  const sinY = Math.sin(p.yaw);
  const cosY = Math.cos(p.yaw);
  const nextX = p.x + (-sinY * moveFwd + cosY * moveStrafe) * speed;
  const nextZ = p.z + (-cosY * moveFwd - sinY * moveStrafe) * speed;

  // Collision check against solid equipment structures (AABB + player radius 0.45m)
  const collides = (tx: number, tz: number) => {
    if (Math.abs(tx) > 16.2 || Math.abs(tz) > 13.0) return true;
    for (const s of state.structures) {
      if (!s.collidable) continue;
      if (Math.abs(tx - s.x) < s.sx * 0.5 + 0.42 && Math.abs(tz - s.z) < s.sz * 0.5 + 0.42) {
        return true;
      }
    }
    return false;
  };

  if (!collides(nextX, p.z)) p.x = nextX;
  if (!collides(p.x, nextZ)) p.z = nextZ;

  if (jump && p.grounded) {
    p.vy = 0.55;
    p.grounded = false;
  }
  p.vy -= 0.14;
  p.y += p.vy;
  if (p.y <= 1.75) {
    p.y = 1.75;
    p.vy = 0;
    p.grounded = true;
  }
  p.activeZone = detectWorcesterZone(p.x, p.z);
}

export function stepWorcesterWalkthrough(
  state: WorcesterWalkthroughState,
  project?: WorcesterProject
): void {
  state.tick += 1;
  if (project) {
    project.tickSimulation();
    state.telemetry.scenarioId = project.selectedScenario;
    state.telemetry.powerMWth = project.powerMWth;
    state.telemetry.exascalePFLOPS = project.exascalePFLOPS;
  }

  const ratio = state.telemetry.powerMWth / 1200;
  const baseLead = 485 * Math.pow(Math.max(0.25, ratio), 0.28);
  if (state.telemetry.passiveConvectionActive) {
    // Passive natural convection smoothly caps lead temp around 492C with zero pumps
    state.telemetry.leadReactorTempC += (492.4 - state.telemetry.leadReactorTempC) * 0.25;
  } else {
    const pumpCoolDelta = state.telemetry.pumpsOnline ? 0 : 38;
    state.telemetry.leadReactorTempC = baseLead + pumpCoolDelta + Math.sin(state.tick * 0.15) * 1.4;
  }

  state.telemetry.moltenSaltTempC = state.telemetry.leadReactorTempC * (state.telemetry.pumpsOnline ? 0.8 : 0.62);
  state.telemetry.chipJunctionTempC =
    (state.telemetry.pumpsOnline ? 41.5 : 64.0) + (ratio - 1) * 7.5 + Math.cos(state.tick * 0.2) * 0.4;
  state.telemetry.quantumMilliKelvin = state.telemetry.cryoLocked
    ? 11.4 + Math.sin(state.tick * 0.12) * 0.3
    : 78.5;

  // Closed-loop Aquaculture thermodynamics & biomass growth
  const heatRecovery = (state.telemetry.moltenSaltTempC - 280) * 0.015;
  state.telemetry.aquaWaterTempC = Math.max(12, Math.min(22, 14.8 + heatRecovery));
  state.telemetry.dissolvedOxygenMgL = state.telemetry.feedersRunning ? 9.1 : 6.8;
  if (state.telemetry.feedersRunning) {
    state.telemetry.fishBiomassKg += 0.45 * ratio;
  }
  state.telemetry.flywheelRpm = state.telemetry.flywheelEngaged
    ? Math.round(18400 * Math.pow(ratio, 0.35) + Math.sin(state.tick * 0.3) * 120)
    : Math.max(0, state.telemetry.flywheelRpm - 450);
  state.telemetry.waterCondensedLitersHr = Math.round(
    6400 * ratio * (state.telemetry.flywheelEngaged ? 1 : 0.35)
  );

  // Sync Reactor Control Rod height & Core emissive color live
  for (const s of state.structures) {
    if (s.role === 'control_rod') {
      s.y = state.telemetry.passiveConvectionActive ? 3.95 : 4.9 + ratio * 0.25;
    } else if (s.role === 'reactor_core') {
      s.colorHex = state.telemetry.passiveConvectionActive ? '#38bdf8' : ratio > 1.15 ? '#ef4444' : '#f59e0b';
    }
  }

  // Advance autonomous inspection drones & aquaculture fish schools
  for (const m of state.mobiles) {
    m.phase += 0.08;
    if (m.id === 'drone_scanner') {
      m.x = Math.sin(m.phase * 0.7) * 2.8;
      m.z = -7.2 + Math.cos(m.phase * 0.7) * 2.1;
      m.yaw = Math.atan2(Math.cos(m.phase * 0.7), -Math.sin(m.phase * 0.7));
    } else if (m.id === 'drone_sparky') {
      m.x = -9.0 + Math.cos(m.phase * 0.6) * 2.2;
      m.z = -2.8 + Math.sin(m.phase * 0.6) * 2.5;
      m.yaw = m.phase * 0.6 + Math.PI * 0.5;
    } else if (m.kind === 'salmon') {
      const baseZ = m.id === 'salmon_1' ? -7.5 : -2.3;
      m.x = 11.5 + Math.cos(m.phase) * 2.6;
      m.z = baseZ + Math.sin(m.phase * 2) * 0.85;
      m.yaw = Math.atan2(Math.cos(m.phase * 2) * 1.7, -Math.sin(m.phase) * 2.6);
    }
  }

  // Optional guided auto-walkthrough smoothly advances waypoints every 45 ticks
  if (state.player.guidedTourActive && state.tick % 45 === 0) {
    const nextIdx = (state.player.tourIndex + 1) % state.waypoints.length;
    teleportToWorcesterWaypoint(state, state.waypoints[nextIdx].id);
  }
}
