import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createMinecraftWorld,
  moveMinecraftPlayer,
  interactMinecraftCell,
  mineMinecraftCell,
  placeHotbarAtCell,
  rotateMinecraftCell,
  adjustCellElevation,
  craftMinecraftRecipe,
  tradeEmeraldForRedstone,
  stepMinecraftTick,
  worldToDioramaPayload,
  enchantPlayerGear,
  rerollLecternVillager,
  buyMendingFromLibrarian,
  secureOrGrindSpawner,
  performStripMineStep,
  commemorateOrTeleportSpawn,
  countPlacedBookshelves,
} from './minecraftSimulator';

test('Walking player onto pressure plate powers redstone wire and opens oak door', () => {
  const world = createMinecraftWorld('plate_door_house');
  // Starts at [3,0]; [3,1] has pressure_plate -> wire [3,2..4] -> door [3,5]
  let sim = world.lastSimResult;
  assert.equal(sim.cells[3][5].mechanismActive, false);

  sim = moveMinecraftPlayer(world, 0, 1); // Step onto [3,1]
  assert.equal(world.player.row, 3);
  assert.equal(world.player.col, 1);
  assert.equal(sim.cells[3][1].active, true);
  assert.equal(sim.cells[3][2].wirePower > 0, true);
  assert.equal(sim.cells[3][5].mechanismActive, true);

  // Step away -> pressure plate turns OFF and door closes
  sim = moveMinecraftPlayer(world, -1, 0);
  assert.equal(sim.cells[3][1].active, false);
  assert.equal(sim.cells[3][5].mechanismActive, false);
});

test('Mining Redstone Ore requires Iron+ pickaxe and yields Redstone Dust', () => {
  const world = createMinecraftWorld('plate_door_house');
  const startDust = world.player.inventory.redstone_dust;

  // Wood pickaxe breaks [0,7] redstone_ore with 0 dust
  world.player.pickaxe = 'wood';
  const weakMine = mineMinecraftCell(world, 0, 7);
  assert.equal(weakMine.mined, true);
  assert.equal(weakMine.droppedDust, 0);
  assert.equal(world.player.inventory.redstone_dust, startDust);

  // Iron pickaxe mines [0,8] deepslate_redstone_ore and drops 4 dust
  world.player.pickaxe = 'iron';
  const strongMine = mineMinecraftCell(world, 0, 8);
  assert.equal(strongMine.mined, true);
  assert.equal(strongMine.droppedDust, 4);
  assert.equal(world.player.inventory.redstone_dust, startDust + 4);
});

test('Cleric Villager trade and 3x3 crafting update survival inventory cleanly', () => {
  const world = createMinecraftWorld('flat_sandbox');
  const startEm = world.player.inventory.emerald;
  const startDust = world.player.inventory.redstone_dust;

  const trade = tradeEmeraldForRedstone(world);
  assert.equal(trade.traded, true);
  assert.equal(world.player.inventory.emerald, startEm - 1);
  assert.equal(world.player.inventory.redstone_dust, startDust + 2);

  const beforeRepeater = world.player.inventory.repeater;
  const craft = craftMinecraftRecipe(world, 'recipe_repeater');
  assert.equal(craft.crafted, true);
  assert.equal(world.player.inventory.repeater, beforeRepeater + 1);
});

test('Placing blocks in survival consumes inventory and diorama reflects player & minecart', () => {
  const world = createMinecraftWorld('piston_minecart_yard');
  const startWire = world.player.inventory.redstone_dust;
  world.player.selectedSlot = 0; // wire

  const placed = placeHotbarAtCell(world, 2, 3);
  assert.equal(placed.placed, true);
  assert.equal(world.circuit.grid[2][3].top, 'wire');
  assert.equal(world.player.inventory.redstone_dust, startWire - 1);

  const initCartCol = world.minecart!.col;
  stepMinecraftTick(world);
  assert.notEqual(world.minecart!.col, initCartCol);

  const payload = worldToDioramaPayload(world);
  assert.equal(payload.diorama?.player?.row, world.player.row);
  assert.equal(payload.diorama?.player?.col, world.player.col);
  assert.ok(payload.diorama?.minecart);
});

test('Repeater side-locking and Ancient City Sculk Sensor proximity work deterministically', () => {
  const bridge = createMinecraftWorld('repeater_lock_bridge');
  assert.equal(bridge.meta[2][5].repeaterLocked, true);
  interactMinecraftCell(bridge, 0, 5); // turn off side-locking lever
  assert.equal(bridge.meta[2][5].repeaterLocked, false);

  const sculkWorld = createMinecraftWorld('ancient_city_sculk');
  assert.equal(sculkWorld.lastSimResult.cells[2][4].active, false);
  // Move player closer to [2,4] (from [2,0] -> [2,2], distance 2 <= 3)
  moveMinecraftPlayer(sculkWorld, 0, 1);
  moveMinecraftPlayer(sculkWorld, 0, 1);
  assert.equal(sculkWorld.lastSimResult.cells[2][4].active, true);
  assert.equal(sculkWorld.lastSimResult.cells[2][7].mechanismActive, true);
});

test('Hidden Textures Gallery supports mushroom peeling, overlay layering, and faceOrientation cycling', () => {
  const gallery = createMinecraftWorld('hidden_textures_gallery');
  assert.equal(gallery.presetId, 'hidden_textures_gallery');
  assert.ok((gallery.architecturalProps?.length ?? 0) >= 6);
  assert.equal(gallery.meta[2][0].ore, 'barrel');
  assert.equal(gallery.meta[2][0].faceOrientation, 'floor_inverted');
  assert.equal(gallery.meta[2][1].ore, 'shulker_box');
  assert.equal(gallery.meta[2][1].faceOrientation, 'floor_inverted');

  // Adjacent red_mushroom_block at [4,6] and [4,7]: breaking [4,6] peels [4,7] to mushroom_pores!
  assert.equal(gallery.meta[4][6].ore, 'red_mushroom_block');
  assert.equal(gallery.meta[4][7].ore, 'red_mushroom_block');
  const startPores = gallery.player.inventory.mushroom_pores ?? 0;
  const mineMush = mineMinecraftCell(gallery, 4, 6);
  assert.equal(mineMush.mined, true);
  assert.equal(gallery.meta[4][6].ore, 'none');
  assert.equal(gallery.meta[4][7].ore, 'mushroom_pores');
  assert.equal(gallery.player.inventory.mushroom_pores, startPores + 1);

  // Placing glow_lichen or sculk_vein applies surfaceOverlay without clobbering host ore block (andesite at [5,2])
  assert.equal(gallery.meta[5][2].ore, 'andesite');
  const placedOverlay = placeHotbarAtCell(gallery, 5, 2, 'glow_lichen');
  assert.equal(placedOverlay.placed, true);
  assert.equal(gallery.meta[5][2].ore, 'andesite');
  assert.equal(gallery.meta[5][2].surfaceOverlay, 'glow_lichen');

  // Interacting with Shulker Box, Barrel, Furnace, and Crafting Table cycles faceOrientation & payload includes it
  const shulkerBefore = gallery.meta[2][1].faceOrientation;
  interactMinecraftCell(gallery, 2, 1);
  assert.notEqual(gallery.meta[2][1].faceOrientation, shulkerBefore);

  interactMinecraftCell(gallery, 2, 5); // Backwards Furnace -> normal
  assert.equal(gallery.meta[2][5].faceOrientation, 'normal');
  interactMinecraftCell(gallery, 2, 5); // normal -> reversed_back
  assert.equal(gallery.meta[2][5].faceOrientation, 'reversed_back');

  const payload = worldToDioramaPayload(gallery);
  const andesiteCell = payload.diorama?.cells.find((c) => c.row === 5 && c.col === 2);
  assert.equal(andesiteCell?.surfaceOverlay, 'glow_lichen');
  const furnaceCell = payload.diorama?.cells.find((c) => c.row === 2 && c.col === 5);
  assert.equal(furnaceCell?.faceOrientation, 'reversed_back');
});

test('First 50 Things Survival: obsidian diamond gate, bookshelf Lv.30, lectern Mending reroll, spawner XP, wolf tame, sheep shear, and air bubbles', () => {
  const w = createMinecraftWorld('survival_50_world');
  assert.equal(w.presetId, 'survival_50_world');
  assert.equal(countPlacedBookshelves(w), 4);

  // 1. Commemorate & return to spawn
  moveMinecraftPlayer(w, 0, 1);
  assert.equal(w.player.col, 2);
  commemorateOrTeleportSpawn(w, 'return');
  assert.equal(w.player.col, 1);
  commemorateOrTeleportSpawn(w, 'mark');
  assert.ok(w.survival.spawnMarker.commemoratedBlock);

  // 2. Obsidian at [1,7] breaks with 0 drops on Iron Pickaxe, and yields +1 Obsidian on Diamond+ Pickaxe
  w.player.pickaxe = 'iron';
  const obsStart = w.player.inventory.obsidian ?? 0;
  const obsIron = mineMinecraftCell(w, 1, 7);
  assert.equal(obsIron.mined, true);
  assert.equal(w.player.inventory.obsidian ?? 0, obsStart);

  // Restore Obsidian tile and mine with Diamond Pickaxe
  w.meta[1][7].ore = 'obsidian';
  w.player.pickaxe = 'diamond';
  const obsOk = mineMinecraftCell(w, 1, 7);
  assert.equal(obsOk.mined, true);
  assert.equal(w.player.inventory.obsidian, obsStart + 1);

  // 3. Bookshelf at [3,5] breaks into 3 Books & 15+ Bookshelves grant Efficiency IV
  const startBooks = w.player.inventory.book ?? 0;
  mineMinecraftCell(w, 3, 5);
  assert.equal(w.player.inventory.book, startBooks + 3);
  w.player.inventory.bookshelf = 12; // 3 placed + 12 inventory = 15
  w.player.inventory.lapis = 5;
  w.survival.xp = 30;
  w.survival.xpLevel = 3;
  enchantPlayerGear(w, 'pickaxe');
  assert.equal(w.survival.enchantments.pickaxe, 'Efficiency IV');

  // 4. Lectern [5,5] mine resets villager; reroll until Mending & buy it
  mineMinecraftCell(w, 5, 5);
  const vil = w.survival.entities.find((e) => e.kind === 'villager');
  assert.equal(vil?.profession, 'unemployed');
  let sawMending = false;
  for (let i = 0; i < 6; i++) {
    const r = rerollLecternVillager(w);
    if (r.enchant === 'Mending') {
      sawMending = true;
      break;
    }
  }
  assert.equal(sawMending, true);
  w.player.inventory.emerald = 30;
  const bought = buyMendingFromLibrarian(w);
  assert.equal(bought.bought, true);
  assert.equal(w.survival.enchantments.mending, true);

  // 5. Mob Spawner torch & XP farm + Strip Mine diamond
  w.player.inventory.torch = 2;
  const torchRes = secureOrGrindSpawner(w);
  assert.equal(torchRes.secured, true);
  assert.equal(w.survival.spawnerSecured, true);
  const xpBefore = w.survival.xp;
  secureOrGrindSpawner(w);
  assert.ok(w.survival.xp > xpBefore);
  performStripMineStep(w);
  performStripMineStep(w);
  const dStep = performStripMineStep(w);
  assert.equal(dStep.foundDiamond, true);

  // 6. Wolf taming with bone & Sheep shearing
  w.player.inventory.bone = 2;
  const wolf = w.survival.entities.find((e) => e.kind === 'wolf')!;
  assert.equal(wolf.tamed, false);
  w.player.selectedSlot = 0;
  w.player.hotbar[0] = 'bone';
  interactMinecraftCell(w, wolf.row, wolf.col);
  assert.equal(wolf.tamed, true);

  w.player.inventory.shears = 1;
  w.player.hotbar[0] = 'shears';
  const sheep = w.survival.entities.find((e) => e.kind === 'sheep')!;
  const woolBefore = w.player.inventory.wool ?? 0;
  interactMinecraftCell(w, sheep.row, sheep.col);
  assert.equal(w.player.inventory.wool, woolBefore + 2);

  // 7. Underwater Air Bubbles drain on water [2,3] and recover on land [3,1]
  w.player.row = 2;
  w.player.col = 3;
  stepMinecraftTick(w);
  assert.equal(w.survival.airBubbles, 9);
  w.player.row = 3;
  w.player.col = 1;
  stepMinecraftTick(w);
  assert.equal(w.survival.airBubbles, 10);
});

test('Chapter 2 Redstone Tower Challenge: East Tower works, fixing 3 West Tower bugs lights all 6 mechanisms', () => {
  const tower = createMinecraftWorld('redstone_tower_challenge');
  assert.equal(tower.presetId, 'redstone_tower_challenge');

  // East reference tower is lit ([4,7] door, [0,8] overhead lamp, [3,7] crown lamp); West starts with only [4,2] door active
  let sim = tower.lastSimResult;
  assert.equal(sim.cells[4][7].mechanismActive, true);
  assert.equal(sim.cells[0][8].mechanismActive, true);
  assert.equal(sim.cells[3][7].mechanismActive, true);
  assert.equal(sim.cells[4][2].mechanismActive, true);
  assert.equal(sim.cells[0][1].mechanismActive, false);
  assert.equal(sim.cells[3][2].mechanismActive, false);
  assert.equal(sim.activeMechanisms.length, 4);

  // Fix 1: Mine solid stone ceiling block above [2,3] -> wire climbs to [1,3]
  const fix1 = mineMinecraftCell(tower, 2, 3);
  assert.equal(fix1.mined, true);
  assert.equal(tower.circuit.grid[2][3].ceilingBlock, 'none');
  assert.equal(tower.lastSimResult.cells[1][3].wirePower, 13);

  // Fix 2: Rotate backwards repeater [1,2] twice (E -> S -> W) -> mid-tower overhead lamp [0,1] lights up!
  rotateMinecraftCell(tower, 1, 2);
  const rot2 = rotateMinecraftCell(tower, 1, 2);
  assert.equal(rot2.rotated, true);
  assert.equal(tower.circuit.grid[1][2].dir, 'W');
  assert.equal(tower.lastSimResult.cells[0][1].mechanismActive, true);
  // Crown lamp [3,2] is still OFF due to Bug 3 (Quirk 4 stray wire at [4,1])
  assert.equal(tower.lastSimResult.cells[3][2].mechanismActive, false);

  // Fix 3: Mine stray wire at [4,1] -> [3,1] points straight East into Crown Lamp [3,2] -> ALL 6 mechanisms ACTIVE!
  const fix3 = mineMinecraftCell(tower, 4, 1);
  assert.equal(fix3.mined, true);
  assert.equal(tower.lastSimResult.cells[3][2].mechanismActive, true);
  assert.equal(tower.lastSimResult.activeMechanisms.length, 6);

  // Verify adjustCellElevation stacks & lowers column
  const up = adjustCellElevation(tower, 5, 4, 1);
  assert.equal(up.changed, true);
  assert.equal(up.elevation, 1);
  const down = adjustCellElevation(tower, 5, 4, -1);
  assert.equal(down.changed, true);
  assert.equal(down.elevation, 0);
});

test('Chapter 2 Power Transmission & 4 Quirks Lab exhibits all wire quirks and fixes cleanly', () => {
  const lab = createMinecraftWorld('tx_quirks_lab');
  assert.equal(lab.presetId, 'tx_quirks_lab');

  // Quirk 1: Isolated Dot [4,2] lights 3 adjacent lamps [3,2], [4,3], [5,2]
  assert.equal(lab.lastSimResult.cells[4][2].wireConnections.shape, 'dot');
  assert.equal(lab.lastSimResult.cells[3][2].mechanismActive, true);
  assert.equal(lab.lastSimResult.cells[4][3].mechanismActive, true);
  assert.equal(lab.lastSimResult.cells[5][2].mechanismActive, true);

  // Quirk 3: Alongside lamp [1,1] stays OFF
  assert.equal(lab.lastSimResult.cells[1][1].mechanismActive, false);

  // Staircase cut by [2,1] stone ceilingBlock; mining it lights [2,4]
  assert.equal(lab.lastSimResult.cells[2][4].mechanismActive, false);
  mineMinecraftCell(lab, 2, 1);
  assert.equal(lab.lastSimResult.cells[2][4].mechanismActive, true);

  // Backwards repeater [0,4] rotated W -> N -> E lights [0,8] & [0,9]
  assert.equal(lab.lastSimResult.cells[0][8].mechanismActive, false);
  rotateMinecraftCell(lab, 0, 4);
  rotateMinecraftCell(lab, 0, 4);
  assert.equal(lab.lastSimResult.cells[0][8].mechanismActive, true);
  assert.equal(lab.lastSimResult.cells[0][9].mechanismActive, true);

  // Quirk 4: Mining stray [5,6] powers middle lamp [4,7]
  assert.equal(lab.lastSimResult.cells[4][7].mechanismActive, false);
  mineMinecraftCell(lab, 5, 6);
  assert.equal(lab.lastSimResult.cells[4][7].mechanismActive, true);
});



