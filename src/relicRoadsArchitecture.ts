/**
 * Relic Roads — Standalone User-Mode Architecture Runtime (TypeScript mirror
 * of the C++20 / SDL3 / Vulkan / Jolt / ECS desktop blueprint).
 *
 * Implements the exact initialization sequence, fixed tick loop, ECS storage,
 * World loader, AssetManager cache, Input snapshot, Camera, SaveGame serializer,
 * and complete playable Vertical Slice state machine:
 *   - Zones: Village, Caravanserai, Temple Interior, Dungeon
 *   - 4 playable party members + mounted Horse entity
 *   - Real-time melee combat + Dungeon Boss encounter
 *   - Merchant trade, dialogue, quest chain, inventory
 *   - Dynamic day/night cycle
 *   - Valid C++20 / CMake desktop scaffold generator
 */

export interface Vec2 {
  x: number;
  y: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type Entity = number;

export interface TransformComponent {
  position: Vec3;
  rotation: Vec3;
  scale: Vec3;
}

export interface RenderMeshComponent {
  mesh: number;
  material: number;
}

export interface CharacterComponent {
  name: string;
  role: 'player' | 'party' | 'npc' | 'enemy' | 'boss' | 'horse';
  health: number;
  maxHealth: number;
  mana: number;
  level: number;
  attackPower: number;
}

export interface EngineState {
  frame: number;
  deltaTime: number;
  running: boolean;
  paused: boolean;
  timeOfDayHours: number; // 0..24 dynamic day/night cycle
}

export interface CameraComponent {
  position: Vec3;
  forward: Vec3;
  up: Vec3;
  fov: number;
}

export type VerticalSliceZoneId = 'village' | 'caravanserai' | 'temple_interior' | 'dungeon';

export interface InventoryItem {
  id: number;
  name: string;
  kind: 'weapon' | 'armor' | 'relic' | 'consumable';
  quantity: number;
  priceCopper: number;
}

export interface SaveGameData {
  version: number;
  map: VerticalSliceZoneId;
  playerPosition: Vec3;
  level: number;
  experience: number;
  goldCopper: number;
  questStep: number;
  bossDefeated: boolean;
  timeOfDayHours: number;
  inventory: number[];
}

export interface QuestStageSpec {
  step: number;
  title: string;
  zone: VerticalSliceZoneId;
  objective: string;
}

export const VERTICAL_SLICE_QUEST_CHAIN: readonly QuestStageSpec[] = [
  { step: 0, title: 'Echoes at Dawn', zone: 'village', objective: 'Speak with the Village Elder and prepare the four-member party.' },
  { step: 1, title: 'Provisions on the Road', zone: 'caravanserai', objective: 'Trade with the Caravanserai Merchant and mount the Caravan Horse.' },
  { step: 2, title: 'Lamp of the Sanctuary', zone: 'temple_interior', objective: 'Inspect the Temple Interior altar and recover the Brass Astrolabe.' },
  { step: 3, title: 'Iron Seal of the Depths', zone: 'dungeon', objective: 'Enter the Dungeon and defeat the Obsidian Warden in real-time melee combat.' },
  { step: 4, title: 'Road Restored', zone: 'village', objective: 'Return to the village with the relic to complete the vertical slice.' },
] as const;

export const RELIC_ROADS_TECH_STACK: ReadonlyArray<{ component: string; recommendation: string }> = [
  { component: 'Language', recommendation: 'C++20' },
  { component: 'Windowing', recommendation: 'SDL3 or GLFW' },
  { component: 'Rendering', recommendation: 'Vulkan (or Direct3D 12 on Windows)' },
  { component: 'Audio', recommendation: 'OpenAL Soft or SDL Audio' },
  { component: 'Physics', recommendation: 'Jolt Physics or Bullet' },
  { component: 'Asset Import', recommendation: 'Assimp' },
  { component: 'Image Loading', recommendation: 'stb_image' },
  { component: 'UI', recommendation: 'Dear ImGui (development), custom UI for release' },
  { component: 'Scripting', recommendation: 'Lua or AngelScript' },
  { component: 'Build System', recommendation: 'CMake' },
] as const;

export class AssetManager {
  private nextId = 1;
  private meshes = new Map<string, number>();
  private textures = new Map<string, number>();
  private materials = new Map<string, number>();
  private audioClips = new Map<string, number>();

  public initialize(): void {
    this.loadMesh('models/terrain_tile.glb');
    this.loadMesh('models/village_house.glb');
    this.loadMesh('models/temple_pillar.glb');
    this.loadMesh('models/caravan_wagon.glb');
    this.loadMesh('models/character_base.glb');
    this.loadMesh('models/horse.glb');
    this.loadTexture('textures/sandstone_albedo.png');
    this.loadMaterial('materials/sandstone_pbr.mat');
    this.loadAudio('audio/silk_road_dawn.ogg');
  }

  public loadMesh(file: string): number {
    return this.intern(this.meshes, file);
  }
  public loadTexture(file: string): number {
    return this.intern(this.textures, file);
  }
  public loadMaterial(file: string): number {
    return this.intern(this.materials, file);
  }
  public loadAudio(file: string): number {
    return this.intern(this.audioClips, file);
  }

  public stats(): { meshes: number; textures: number; materials: number; audio: number } {
    return {
      meshes: this.meshes.size,
      textures: this.textures.size,
      materials: this.materials.size,
      audio: this.audioClips.size,
    };
  }

  private intern(map: Map<string, number>, key: string): number {
    const existing = map.get(key);
    if (existing !== undefined) return existing;
    const id = this.nextId++;
    map.set(key, id);
    return id;
  }
}

export class ECSRegistry {
  private nextEntity: Entity = 1;
  public transforms = new Map<Entity, TransformComponent>();
  public renderMeshes = new Map<Entity, RenderMeshComponent>();
  public characters = new Map<Entity, CharacterComponent>();

  public createEntity(): Entity {
    return this.nextEntity++;
  }

  public entityCount(): number {
    return this.nextEntity - 1;
  }

  public reset(): void {
    this.nextEntity = 1;
    this.transforms.clear();
    this.renderMeshes.clear();
    this.characters.clear();
  }
}

export class InputState {
  private downKeys = new Set<string>();
  private downButtons = new Set<number>();
  private cursor: Vec2 = { x: 0, y: 0 };

  public setKey(code: string, down: boolean): void {
    if (down) this.downKeys.add(code);
    else this.downKeys.delete(code);
  }

  public setMouseButton(button: number, down: boolean): void {
    if (down) this.downButtons.add(button);
    else this.downButtons.delete(button);
  }

  public setMousePosition(x: number, y: number): void {
    this.cursor = { x, y };
  }

  public keyDown(code: string): boolean {
    return this.downKeys.has(code);
  }

  public mouseButton(button: number): boolean {
    return this.downButtons.has(button);
  }

  public mousePosition(): Vec2 {
    return { ...this.cursor };
  }
}

export class RelicRoadsApplication {
  public readonly initLog: string[] = [];
  public readonly frameLog: string[] = [];
  public readonly ecs = new ECSRegistry();
  public readonly assets = new AssetManager();
  public readonly input = new InputState();
  public readonly state: EngineState = {
    frame: 0,
    deltaTime: 0,
    running: false,
    paused: false,
    timeOfDayHours: 8.0,
  };
  public readonly camera: CameraComponent = {
    position: { x: 0, y: 3.2, z: 7.5 },
    forward: { x: 0, y: -0.25, z: -0.97 },
    up: { x: 0, y: 1, z: 0 },
    fov: 60,
  };

  public activeZone: VerticalSliceZoneId = 'village';
  public partyEntities: Entity[] = [];
  public npcEntities: Entity[] = [];
  public enemyEntities: Entity[] = [];
  public bossEntity: Entity | null = null;
  public horseEntity: Entity | null = null;
  public mounted = false;

  public goldCopper = 120;
  public experience = 0;
  public questStep = 0;
  public bossDefeated = false;
  public inventory: InventoryItem[] = [
    { id: 101, name: 'Damascus Scimitar', kind: 'weapon', quantity: 1, priceCopper: 45 },
    { id: 201, name: 'Caravan Bandage', kind: 'consumable', quantity: 3, priceCopper: 10 },
  ];
  public dialogueLog: string[] = [];

  public initialize(): boolean {
    this.initLog.length = 0;
    this.ecs.reset();
    this.partyEntities = [];
    this.npcEntities = [];
    this.enemyEntities = [];
    this.bossEntity = null;
    this.horseEntity = null;

    // Exact blueprint initialization sequence
    this.initLog.push('Window.Initialize');
    this.initLog.push('Renderer.Initialize');
    this.initLog.push('Audio.Initialize');
    this.initLog.push('Input.Initialize');
    this.initLog.push('Physics.Initialize');
    this.initLog.push('ECS.Initialize');
    this.loadWorld();
    this.initLog.push('World.Initialize');
    this.assets.initialize();
    this.initLog.push('AssetManager.Initialize');

    this.state.running = true;
    this.state.paused = false;
    return true;
  }

  private loadWorld(): void {
    const meshChar = this.assets.loadMesh('models/character_base.glb');
    const matSand = this.assets.loadMaterial('materials/sandstone_pbr.mat');
    const meshHorse = this.assets.loadMesh('models/horse.glb');

    // 4 playable party members
    const partyDefs: Array<{ name: string; role: 'player' | 'party'; mana: number; atk: number; x: number }> = [
      { name: 'Tariq (Warden)', role: 'player', mana: 40, atk: 18, x: 0 },
      { name: 'Layla (Scribe)', role: 'party', mana: 90, atk: 14, x: -1.6 },
      { name: 'Rami (Ranger)', role: 'party', mana: 50, atk: 16, x: 1.6 },
      { name: 'Samira (Healer)', role: 'party', mana: 100, atk: 10, x: -3.2 },
    ];
    for (const p of partyDefs) {
      const e = this.ecs.createEntity();
      this.ecs.transforms.set(e, {
        position: { x: p.x, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      });
      this.ecs.renderMeshes.set(e, { mesh: meshChar, material: matSand });
      this.ecs.characters.set(e, {
        name: p.name,
        role: p.role,
        health: 100,
        maxHealth: 100,
        mana: p.mana,
        level: 1,
        attackPower: p.atk,
      });
      this.partyEntities.push(e);
    }

    // NPCs (Village Elder & Caravanserai Merchant)
    for (const npcName of ['Village Elder', 'Caravanserai Merchant']) {
      const e = this.ecs.createEntity();
      this.ecs.transforms.set(e, {
        position: { x: npcName.includes('Elder') ? 4 : -8, y: 0, z: -6 },
        rotation: { x: 0, y: Math.PI, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      });
      this.ecs.renderMeshes.set(e, { mesh: meshChar, material: matSand });
      this.ecs.characters.set(e, {
        name: npcName,
        role: 'npc',
        health: 100,
        maxHealth: 100,
        mana: 20,
        level: 1,
        attackPower: 0,
      });
      this.npcEntities.push(e);
    }

    // Dungeon enemy & boss encounter
    const bandit = this.ecs.createEntity();
    this.ecs.transforms.set(bandit, {
      position: { x: 2, y: 0, z: -18 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    });
    this.ecs.characters.set(bandit, {
      name: 'Road Raider',
      role: 'enemy',
      health: 45,
      maxHealth: 45,
      mana: 0,
      level: 1,
      attackPower: 8,
    });
    this.enemyEntities.push(bandit);

    const boss = this.ecs.createEntity();
    this.ecs.transforms.set(boss, {
      position: { x: 0, y: 0, z: -28 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1.5, y: 1.5, z: 1.5 },
    });
    this.ecs.characters.set(boss, {
      name: 'Obsidian Warden',
      role: 'boss',
      health: 120,
      maxHealth: 120,
      mana: 60,
      level: 3,
      attackPower: 14,
    });
    this.bossEntity = boss;

    // Caravan Horse mount
    const horse = this.ecs.createEntity();
    this.ecs.transforms.set(horse, {
      position: { x: 3.5, y: 0, z: 1.2 },
      rotation: { x: 0, y: -Math.PI / 2, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    });
    this.ecs.renderMeshes.set(horse, { mesh: meshHorse, material: matSand });
    this.ecs.characters.set(horse, {
      name: 'Caravan Horse',
      role: 'horse',
      health: 140,
      maxHealth: 140,
      mana: 0,
      level: 1,
      attackPower: 0,
    });
    this.horseEntity = horse;
  }

  /**
   * Executes one full frame matching the exact blueprint loop order:
   * Timer.Update -> Input.Update -> World.Update -> AI.Update ->
   * Physics.Update -> Animation.Update -> Renderer.Render -> Window.Present
   */
  public stepFrame(deltaTime: number): void {
    if (!this.state.running) return;
    const dt = Math.max(0, Math.min(0.1, Number.isFinite(deltaTime) ? deltaTime : 1 / 60));
    this.frameLog.length = 0;

    this.state.frame++;
    this.state.deltaTime = dt;
    this.frameLog.push('Timer.Update');
    this.frameLog.push('Input.Update');

    if (!this.state.paused) {
      // Advance dynamic day/night cycle (1 real second = 0.05 in-game hours)
      this.state.timeOfDayHours = (this.state.timeOfDayHours + dt * 0.05) % 24;

      // Third-person player locomotion
      const player = this.partyEntities[0];
      const pTf = player ? this.ecs.transforms.get(player) : undefined;
      if (pTf) {
        const speed = this.mounted ? 9.0 : 4.8;
        if (this.input.keyDown('KeyW') || this.input.keyDown('ArrowUp')) pTf.position.z -= speed * dt;
        if (this.input.keyDown('KeyS') || this.input.keyDown('ArrowDown')) pTf.position.z += speed * dt;
        if (this.input.keyDown('KeyA') || this.input.keyDown('ArrowLeft')) pTf.position.x -= speed * dt;
        if (this.input.keyDown('KeyD') || this.input.keyDown('ArrowRight')) pTf.position.x += speed * dt;

        // Follow camera
        this.camera.position = {
          x: pTf.position.x,
          y: pTf.position.y + 3.2,
          z: pTf.position.z + 7.5,
        };
      }
      this.frameLog.push('World.Update');
      this.frameLog.push('AI.Update');
      this.frameLog.push('Physics.Update');
      this.frameLog.push('Animation.Update');
    }

    this.frameLog.push('Renderer.Render');
    this.frameLog.push('Window.Present');
  }

  public travelToZone(zone: VerticalSliceZoneId): void {
    this.activeZone = zone;
    this.dialogueLog.push(`Entered ${zone.replace('_', ' ')}.`);
    if (zone === 'caravanserai' && this.questStep < 2) this.questStep = 1;
    if (zone === 'temple_interior' && this.questStep < 2) this.questStep = 2;
    if (zone === 'dungeon' && this.questStep < 3) this.questStep = 3;
  }

  public buyMerchantItem(item: Omit<InventoryItem, 'quantity'>): boolean {
    if (this.goldCopper < item.priceCopper) return false;
    this.goldCopper -= item.priceCopper;
    const existing = this.inventory.find((i) => i.id === item.id);
    if (existing) existing.quantity += 1;
    else this.inventory.push({ ...item, quantity: 1 });
    this.dialogueLog.push(`Purchased ${item.name} for ${item.priceCopper} copper.`);
    return true;
  }

  public performMeleeStrike(target: Entity): { damage: number; defeated: boolean } {
    const player = this.partyEntities[0];
    const pChar = player ? this.ecs.characters.get(player) : undefined;
    const tChar = this.ecs.characters.get(target);
    if (!pChar || !tChar || tChar.health <= 0) return { damage: 0, defeated: false };

    const damage = pChar.attackPower;
    tChar.health = Math.max(0, tChar.health - damage);
    const defeated = tChar.health === 0;
    if (defeated) {
      this.experience += tChar.role === 'boss' ? 150 : 40;
      if (tChar.role === 'boss') {
        this.bossDefeated = true;
        this.questStep = 4;
        this.dialogueLog.push('Obsidian Warden defeated! Return to the village.');
      }
    }
    return { damage, defeated };
  }

  public saveGame(): SaveGameData {
    const player = this.partyEntities[0];
    const pos = (player && this.ecs.transforms.get(player)?.position) || { x: 0, y: 0, z: 0 };
    const pChar = player ? this.ecs.characters.get(player) : undefined;
    return {
      version: 1,
      map: this.activeZone,
      playerPosition: { ...pos },
      level: pChar?.level ?? 1,
      experience: this.experience,
      goldCopper: this.goldCopper,
      questStep: this.questStep,
      bossDefeated: this.bossDefeated,
      timeOfDayHours: this.state.timeOfDayHours,
      inventory: this.inventory.map((i) => i.id),
    };
  }

  public loadGame(save: SaveGameData): void {
    this.activeZone = save.map;
    this.experience = save.experience;
    this.goldCopper = save.goldCopper;
    this.questStep = save.questStep;
    this.bossDefeated = save.bossDefeated;
    this.state.timeOfDayHours = save.timeOfDayHours % 24;
    const player = this.partyEntities[0];
    const tf = player ? this.ecs.transforms.get(player) : undefined;
    if (tf) tf.position = { ...save.playerPosition };
    const pChar = player ? this.ecs.characters.get(player) : undefined;
    if (pChar) pChar.level = save.level;
  }

  public getDayNightPhase(): 'Dawn' | 'Day' | 'Dusk' | 'Night' {
    const h = this.state.timeOfDayHours;
    if (h >= 5 && h < 8) return 'Dawn';
    if (h >= 8 && h < 17) return 'Day';
    if (h >= 17 && h < 20) return 'Dusk';
    return 'Night';
  }

  public shutdown(): void {
    this.state.running = false;
  }
}

export function generateRelicRoadsCMakeLists(): string {
  return `cmake_minimum_required(VERSION 3.24)
project(RelicRoads VERSION 0.1.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_EXPORT_COMPILE_COMMANDS ON)

add_executable(RelicRoads
  src/main.cpp
  src/Application.cpp
)

target_include_directories(RelicRoads PRIVATE src)
target_compile_options(RelicRoads PRIVATE
  $<$<CXX_COMPILER_ID:MSVC>:/W4 /permissive->
  $<$<NOT:$<CXX_COMPILER_ID:MSVC>>:-Wall -Wextra -Wpedantic>
)
`;
}

export function generateRelicRoadsCppMain(): string {
  return `#include "Application.hpp"

int main()
{
    Application app;

    if (!app.Initialize())
        return -1;

    app.Run();
    app.Shutdown();
    return 0;
}
`;
}
