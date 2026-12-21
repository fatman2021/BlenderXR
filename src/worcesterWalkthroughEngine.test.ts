import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WORCESTER_WAYPOINTS,
  createWorcesterWalkthrough,
  moveWorcesterPlayer,
  stepWorcesterWalkthrough,
  teleportToWorcesterWaypoint,
  toggleWorcesterInteractable,
} from './worcesterWalkthroughEngine';
import { WorcesterProject } from './worcesterProject';

test('Worcester 3D Walkthrough creates all 4 campus zones, waypoints, drones, and interactables', () => {
  const project = new WorcesterProject();
  const sim = createWorcesterWalkthrough(project);

  const zones = new Set(sim.structures.map((s) => s.zone));
  assert.ok(zones.has('reactor_vault'));
  assert.ok(zones.has('exascale_hall'));
  assert.ok(zones.has('aquaculture_bay'));
  assert.ok(zones.has('flywheel_yard'));
  assert.equal(sim.waypoints.length, WORCESTER_WAYPOINTS.length);
  assert.ok(sim.interactables.length >= 5);
  assert.ok(sim.mobiles.length >= 4);
});

test('Worcester walkthrough collision & teleport + SCRAM passive convection dynamics work physically', () => {
  const project = new WorcesterProject();
  const sim = createWorcesterWalkthrough(project);

  // Teleport to Reactor Vault
  const wp = teleportToWorcesterWaypoint(sim, 'wp_reactor');
  assert.equal(wp?.zone, 'reactor_vault');
  assert.equal(sim.player.activeZone, 'reactor_vault');

  // Toggle Passive Convection SCRAM Valve -> cuts pumps and stabilizes lead reactor at ~492.4C
  const msg = toggleWorcesterInteractable(sim, 'ctrl_scram', project);
  assert.match(msg, /ENGAGED/);
  assert.equal(sim.telemetry.passiveConvectionActive, true);
  assert.equal(sim.telemetry.pumpsOnline, false);

  for (let i = 0; i < 12; i++) {
    stepWorcesterWalkthrough(sim, project);
  }
  assert.ok(Math.abs(sim.telemetry.leadReactorTempC - 492.4) < 5);

  // Verify every single waypoint spawns in open aisle and allows walking
  for (const w of WORCESTER_WAYPOINTS) {
    teleportToWorcesterWaypoint(sim, w.id);
    const startX = sim.player.x;
    const startZ = sim.player.z;
    moveWorcesterPlayer(sim, -0.5, 0.5, 0, false);
    assert.ok(Math.hypot(sim.player.x - startX, sim.player.z - startZ) > 0.05, `${w.label} should allow free movement`);
  }
});
