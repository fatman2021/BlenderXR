import {
  BUILDINGS,
  ENEMY_CONSTANTS,
  ENEMY_DEFS,
  FOCUS_RANGE,
  INTERIORS,
  INTRO_LINES,
  ITEMS,
  NPC_DATA,
  PILLAR_DEFS,
  PILLAR_ORDER,
  PLAYER_CONSTANTS,
  QUEST_ORDER,
  QUTAYBA_POS,
  RELIC_NODE_INFO,
  TARGET_PRIORITY,
  WEIGHT_LABELS,
  WEIGHT_ORDER,
  activateLampPillar,
  advanceInquiryTurn,
  applyChestReward,
  applyHonorJarChoice,
  completeStage,
  concludeQutaybaVictory,
  countCollectedRelics,
  createRelicRoadsState,
  executeEnemyTurn,
  executePartyAttack,
  executePartyBandage,
  executePartyGuard,
  executePartySkill,
  formatPrice,
  getAcceptanceChecklist,
  getActiveObjectiveText,
  getActorSkills,
  getShopPurchaseBlockReason,
  markStorehouseFraud,
  previewTurnOrder,
  priceFor,
  purchaseShopItem,
  rankFocusCandidates,
  resetLampPillarProgress,
  resolveHonestScalesCompletion,
  resolveKamalInteraction,
  startInquiryBattle,
  startQuest,
  testStorehouseWeight,
  type ChestReward,
  type ClassicGearSlot,
  type DialoguePayload,
  type FocusCandidateInput,
  type InquirySkill,
  type InteractableKind,
  type ItemId,
  type MerchantId,
  type PartyMemberId,
  type PillarId,
  type RelicRoadsCoreState,
  type WeightId,
} from './relicRoadsEngine';
import type { RelicRoadsEnemySnapshot, RelicRoadsSyncSnapshot } from './relicRoadsUnifiedMesh';
import type { UnifiedDistrictId } from './unifiedMinecraftWorld';

interface OverlayInteractable {
  id: string;
  name: string;
  kind: InteractableKind;
  x: number;
  z: number;
  radius: number;
  inInterior: boolean;
  inquiryTarget?: boolean;
}

interface ChoiceOption {
  label: string;
  onSelect: () => void;
}

export interface RelicRoadsOverlayCallbacks {
  onTeleportRelicLocal: (rx: number, rz: number, yaw?: number) => void;
  onSyncChanged: (snapshot: RelicRoadsSyncSnapshot) => void;
  onInputBlockedChanged: (blocked: boolean) => void;
  onExitToOverworldHub?: () => void;
  onNavigateDistrict?: (district: UnifiedDistrictId) => void;
  onOpenInBlenderXR?: (slot: ClassicGearSlot) => void;
}

const CHEST_REWARDS: Record<string, { label: string; x: number; z: number; reward: ChestReward }> = {
  storehouse_1: {
    label: 'Storehouse Ledger Chest',
    x: -34,
    z: -20.5,
    reward: { copper: 14, bandage: 1 },
  },
  storehouse_2: {
    label: 'Qutayba’s Seized Chest',
    x: -54,
    z: -4.5,
    reward: { silver: 1, copper: 10 },
  },
  scriptorium_1: {
    label: 'Scriptorium Archive Chest',
    x: 10.5,
    z: -88,
    reward: { silver: 2, bandage: 2 },
  },
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Integrated DOM HUD & RPG interaction controller for The Relic Roads.
 * Overlays directly onto the shared MinecraftThreeViewport — zero separate canvas/renderer.
 */
export class RelicRoadsOverlay {
  private readonly host: HTMLElement;
  private readonly callbacks: RelicRoadsOverlayCallbacks;
  public state: RelicRoadsCoreState;

  private rootEl: HTMLElement;
  private inDistrict = false;
  private workspaceActive = true;
  private playerX = 0;
  private playerZ = 5;
  private playerYaw = 0;
  private playerHp: number = PLAYER_CONSTANTS.maxHp;

  private enemies: RelicRoadsEnemySnapshot[] = [];
  private openedChests = new Set<string>();
  private focusId: string | null = null;
  private nearestId: string | null = null;

  private activeDialogue: DialoguePayload | null = null;
  private dialogueIndex = 0;
  private activeChoices: { title: string; body: string; options: ChoiceOption[] } | null = null;
  private pendingBattleTarget: { boss: 'qutayba' } | { enemyId: string; name: string } | null = null;
  private pendingSubmenu: 'none' | 'skills' | 'bandage' = 'none';
  private pendingHealSkill: InquirySkill | null = null;
  private showChronicle = false;
  private chronicleTab: 'story' | 'checklist' = 'story';
  private showIntro = false;
  private hasSeenIntro = false;
  private showDebug = false;
  private hasGreetedDistrict = false;
  private dmgFlash = false;

  private bannerQueue: string[] = [];
  private activeBanner = '';
  private bannerTimer: number | null = null;
  private enemyTurnTimer: number | null = null;
  private flashTimer: number | null = null;
  private dmgFlashTimer: number | null = null;
  private hazardTimer: number | null = null;
  private lastShadeHitAt = 0;
  private inputBlocked = false;

  constructor(host: HTMLElement, callbacks: RelicRoadsOverlayCallbacks) {
    this.host = host;
    this.callbacks = callbacks;
    this.state = this.createInitialState();
    this.enemies = this.createInitialEnemies();

    this.rootEl = document.createElement('div');
    this.rootEl.className = 'rr-app rr-integrated-overlay';
    this.rootEl.hidden = true;
    this.host.innerHTML = '';
    this.host.appendChild(this.rootEl);

    window.addEventListener('keydown', this.onKeyDown, true);
    this.render();
    this.emitSync();
  }

  private createInitialState(): RelicRoadsCoreState {
    const s = createRelicRoadsState();
    s.mode = 'explore';
    s.gameStarted = true;
    startQuest(s, 'act1_false_weight_storehouse');
    return s;
  }

  private createInitialEnemies(): RelicRoadsEnemySnapshot[] {
    return ENEMY_DEFS.map((d) => ({
      id: d.id,
      hp: ENEMY_CONSTANTS.maxHp,
      maxHp: ENEMY_CONSTANTS.maxHp,
      alive: true,
      hitFlash: 0,
    }));
  }

  public getSyncSnapshot(): RelicRoadsSyncSnapshot {
    const focus = this.focusId ? this.getInteractables().find((i) => i.id === this.focusId) : null;
    return {
      barrierBroken: this.state.weightPuzzle.solved,
      honestScalesSolved: this.state.honestScalesCompleted,
      guideWispVisible: this.state.guideWispVisible,
      gateOpen: this.state.lampPuzzle.solved,
      hasSealRelic: this.state.relics.inkTruthSeal,
      qutaybaDefeated: this.state.qutaybaDefeated,
      testedWeights: [...this.state.weightPuzzle.testedAny],
      litPillars: [...this.state.lampPuzzle.progress],
      openedChests: [...this.openedChests],
      enemies: this.enemies.map((e) => ({ ...e })),
      focusPos: focus ? { x: focus.x, z: focus.z } : null,
      inInterior: this.state.currentInterior !== null,
      playerLocalX: this.playerX,
      playerLocalZ: this.playerZ,
    };
  }

  public getSummarySnapshot() {
    const relics = countCollectedRelics(this.state);
    return {
      inDistrict: this.inDistrict,
      mode: this.state.mode,
      interior: this.state.currentInterior,
      copper: this.state.inventory.copper,
      silver: this.state.inventory.silver,
      gold: this.state.inventory.gold,
      water: this.state.caravanLedger.water,
      medicine: this.state.caravanLedger.medicine,
      relicsCollected: relics.count,
      relicsTotal: relics.total,
      trustWithRoad: this.state.trustWithRoad,
      weightsTested: this.state.weightPuzzle.testedAny.length,
      barrierBroken: this.state.weightPuzzle.solved,
      qutaybaDefeated: this.state.qutaybaDefeated,
      honestScalesCompleted: this.state.honestScalesCompleted,
      lampsLit: this.state.lampPuzzle.progress.length,
      scriptoriumGateOpen: this.state.lampPuzzle.solved,
      objective: getActiveObjectiveText(this.state),
      playerLocal: { x: Number(this.playerX.toFixed(1)), z: Number(this.playerZ.toFixed(1)) },
    };
  }

  public setWorkspaceActive(active: boolean): void {
    this.workspaceActive = active;
    if (!active) {
      this.updateInputBlocked(false);
    } else {
      this.updateInputBlocked(this.isModalOpen());
    }
  }

  public setInDistrict(inside: boolean): void {
    if (this.inDistrict === inside) return;
    this.inDistrict = inside;
    this.rootEl.hidden = !inside;
    if (inside) {
      if (!this.hasSeenIntro) {
        this.hasSeenIntro = true;
        this.showIntro = true;
        this.updateInputBlocked(true);
      }
      if (!this.hasGreetedDistrict) {
        this.hasGreetedDistrict = true;
        this.enqueueBanner('Caravanserai of the Seven Gates — Speak with Rustam ibn Farrokh or click any figure nearby.');
      }
      this.startHazardLoop();
      this.updateProximity();
      this.render();
      this.emitSync();
    } else {
      this.stopHazardLoop();
      this.closeAllModals(false);
    }
  }

  private startHazardLoop(): void {
    if (this.hazardTimer !== null) return;
    this.hazardTimer = window.setInterval(() => {
      if (!this.inDistrict || !this.workspaceActive) return;
      if (this.state.mode !== 'explore' || this.isModalOpen() || this.state.currentInterior !== null) return;
      const now = Date.now();
      if (now - this.lastShadeHitAt < 1750) return;
      for (const def of ENEMY_DEFS) {
        const es = this.enemies.find((e) => e.id === def.id);
        if (!es || !es.alive) continue;
        const dist = Math.hypot(def.x - this.playerX, def.z - this.playerZ);
        if (dist < 2.25) {
          this.lastShadeHitAt = now;
          this.playerHp = Math.max(0, this.playerHp - ENEMY_CONSTANTS.dmg);
          this.dmgFlash = true;
          if (this.dmgFlashTimer !== null) window.clearTimeout(this.dmgFlashTimer);
          this.dmgFlashTimer = window.setTimeout(() => {
            this.dmgFlash = false;
            this.render();
          }, 300);
          if (this.playerHp <= 0) {
            this.playerHp = PLAYER_CONSTANTS.maxHp;
            this.enqueueBanner('Overwhelmed by ink-shades — Mariam pulls you back to the Caravanserai courtyard.');
            this.callbacks.onTeleportRelicLocal(0, 5.2, Math.PI);
          } else {
            this.enqueueBanner(`${def.name} strikes from the ink (-${ENEMY_CONSTANTS.dmg} HP)! Press [Space] to slash or [F1] for Inquiry.`);
          }
          this.render();
          break;
        }
      }
    }, 450);
  }

  private stopHazardLoop(): void {
    if (this.hazardTimer !== null) {
      window.clearInterval(this.hazardTimer);
      this.hazardTimer = null;
    }
  }

  public updatePlayerLocal(rx: number, rz: number, yaw: number): void {
    this.playerX = rx;
    this.playerZ = rz;
    this.playerYaw = yaw;
    if (!this.inDistrict) return;

    // Detect Rustam Outfitter interior zone automatically if player teleports inside/outside
    const intr = INTERIORS.rustam_outfitter_interior;
    const isNowInside = Math.hypot(rx - intr.originX, rz - intr.originZ) < 9.5;
    if (isNowInside && this.state.currentInterior !== 'rustam_outfitter_interior') {
      this.state.currentInterior = 'rustam_outfitter_interior';
    } else if (!isNowInside && this.state.currentInterior === 'rustam_outfitter_interior') {
      this.state.currentInterior = null;
    }

    // Story discovery triggers matching original game coordinates
    if (this.state.currentInterior === null) {
      if (!this.state.enteredChamber && rz < -56) {
        this.state.enteredChamber = true;
        this.enqueueBanner('The Black Ledger Scriptorium. Stolen letters and broken seals wait in the dark ahead.');
      }
      if (!this.state.enteredStorehouse && rx < -20) {
        this.state.enteredStorehouse = true;
        this.enqueueBanner('The storehouse beneath the market. Something here doesn’t weigh true.');
        const res = completeStage(this.state, 'act1_false_weight_storehouse', 'enter_storehouse');
        if (res.stageBanner) this.enqueueBanner(res.stageBanner);
        if (res.questBanner) this.enqueueBanner(res.questBanner);
      }
      if (!this.state.enteredKamalArea && Math.hypot(rx - 16, rz - 8) < 8) {
        this.state.enteredKamalArea = true;
        const sb = startQuest(this.state, 'act1b_fair_scales_plan');
        if (sb) this.enqueueBanner(sb);
        const res = completeStage(this.state, 'act1b_fair_scales_plan', 'discover_gilded');
        if (res.stageBanner) this.enqueueBanner(res.stageBanner);
        this.enqueueBanner('The Gilded Scale Stall. Even from here, the prices look absurd.');
      }
    }

    const prevNearest = this.nearestId;
    this.updateProximity();
    if (prevNearest !== this.nearestId || this.showDebug) {
      this.render();
    }
  }

  public isModalOpen(): boolean {
    return (
      this.showIntro ||
      this.showChronicle ||
      this.activeDialogue !== null ||
      this.activeChoices !== null ||
      this.state.mode === 'shop' ||
      this.state.mode === 'battle' ||
      this.state.mode === 'questlog' ||
      this.state.mode === 'relicgrid'
    );
  }

  private updateInputBlocked(blocked: boolean): void {
    const next = this.workspaceActive && this.inDistrict && blocked;
    if (next !== this.inputBlocked) {
      this.inputBlocked = next;
      this.callbacks.onInputBlockedChanged(next);
    }
  }

  private getInteractables(): OverlayInteractable[] {
    const list: OverlayInteractable[] = [];
    for (const n of NPC_DATA) {
      list.push({
        id: `npc:${n.id}`,
        name: n.name,
        kind: 'npc',
        x: n.x,
        z: n.z,
        radius: 4.0,
        inInterior: false,
      });
    }
    list.push({
      id: 'shopItem:rustam:water_skin:exterior',
      name: 'Water Skin',
      kind: 'shopItem',
      x: -5.1,
      z: -0.9,
      radius: 3.4,
      inInterior: false,
    });
    const b = BUILDINGS.rustam_outfitter;
    list.push({
      id: 'doorEnter:rustam_outfitter',
      name: b.name,
      kind: 'doorEnter',
      x: b.doorX,
      z: b.doorZ,
      radius: 3.8,
      inInterior: false,
    });
    const intr = INTERIORS.rustam_outfitter_interior;
    list.push(
      {
        id: 'shopItem:rustam:water_skin:interior',
        name: 'Water Skin',
        kind: 'shopItem',
        x: intr.originX - 1.3,
        z: intr.originZ - 2.0,
        radius: 3.6,
        inInterior: true,
      },
      {
        id: 'shopItem:rustam:bandage_roll:interior',
        name: 'Bandage Roll',
        kind: 'shopItem',
        x: intr.originX + 1.3,
        z: intr.originZ - 2.0,
        radius: 3.6,
        inInterior: true,
      },
      {
        id: 'exitInterior:rustam_outfitter',
        name: 'Exit to Caravanserai',
        kind: 'exitInterior',
        x: intr.originX,
        z: intr.originZ + 4.6,
        radius: 3.8,
        inInterior: true,
      }
    );
    list.push(
      { id: 'honorJar:roadside', name: 'Roadside Water Jar', kind: 'honorJar', x: 3, z: -30, radius: 3.8, inInterior: false },
      { id: 'scaleTrial:honest_scales', name: 'Hall of Honest Scales', kind: 'scaleTrial', x: 1, z: -9, radius: 5.2, inInterior: false },
      { id: 'lore:scale_hint', name: 'Carved Hint Stone', kind: 'lore', x: 6.2, z: -9, radius: 3.6, inInterior: false }
    );
    if (this.state.guideWispVisible) {
      list.push({ id: 'guide:wisp', name: 'Guide Wisp', kind: 'guide', x: 1, z: -10.5, radius: 6.8, inInterior: false });
    }
    WEIGHT_ORDER.forEach((wid, idx) => {
      list.push({
        id: `weight:${wid}`,
        name: WEIGHT_LABELS[wid],
        kind: 'weight',
        x: -24 - idx * 3.1,
        z: idx % 2 === 0 ? -7.2 : -16.2,
        radius: 3.4,
        inInterior: false,
      });
    });
    if (!this.state.qutaybaDefeated) {
      list.push({
        id: 'boss:qutayba',
        name: 'Qutayba',
        kind: 'boss',
        x: QUTAYBA_POS.x,
        z: QUTAYBA_POS.z,
        radius: 5.0,
        inInterior: false,
        inquiryTarget: true,
      });
    }
    list.push({
      id: 'inscription:seal_chain',
      name: 'Hnanisho’s Seal-Chain',
      kind: 'inscription',
      x: 0,
      z: -64,
      radius: 4.5,
      inInterior: false,
    });
    for (const p of PILLAR_DEFS) {
      list.push({
        id: `pillar:${p.id}`,
        name: `Lamp: ${p.id.charAt(0).toUpperCase() + p.id.slice(1)}`,
        kind: 'pillar',
        x: p.x,
        z: -76,
        radius: 3.4,
        inInterior: false,
      });
    }
    if (!this.state.relics.inkTruthSeal) {
      list.push({
        id: 'relic:ink_truth_seal',
        name: 'Ink-Truth Seal',
        kind: 'relic',
        x: 0,
        z: -110,
        radius: 4.6,
        inInterior: false,
      });
    }
    for (const [cid, c] of Object.entries(CHEST_REWARDS)) {
      list.push({
        id: `chest:${cid}`,
        name: c.label,
        kind: 'chest',
        x: c.x,
        z: c.z,
        radius: 3.4,
        inInterior: false,
      });
    }
    for (const def of ENEMY_DEFS) {
      const es = this.enemies.find((e) => e.id === def.id);
      if (!es || !es.alive) continue;
      list.push({
        id: `enemy:${def.id}`,
        name: def.name,
        kind: 'boss',
        x: def.x,
        z: def.z,
        radius: 5.5,
        inInterior: false,
        inquiryTarget: true,
      });
    }
    list.push(
      { id: 'crossRealm:minecraft_hub', name: 'Waygate: MC Overworld Hub', kind: 'crossRealm', x: -6.0, z: 12.0, radius: 3.4, inInterior: false },
      { id: 'crossRealm:relic_roads_v56', name: 'Waygate: Relic Roads v56', kind: 'crossRealm', x: 6.0, z: 12.0, radius: 3.4, inInterior: false },
      { id: 'crossRealm:merchants_journey', name: "Waygate: Merchant's Journey", kind: 'crossRealm', x: -11.2, z: 11.2, radius: 3.4, inInterior: false }
    );
    return list;
  }

  private updateProximity(): void {
    const inside = this.state.currentInterior !== null;
    let bestId: string | null = null;
    let bestDist = Infinity;
    for (const it of this.getInteractables()) {
      if (it.inInterior !== inside) continue;
      const d = Math.hypot(it.x - this.playerX, it.z - this.playerZ);
      if (d <= it.radius && d < bestDist) {
        bestDist = d;
        bestId = it.id;
      }
    }
    this.nearestId = bestId;
    if (this.focusId) {
      const f = this.getInteractables().find((i) => i.id === this.focusId);
      if (!f || f.inInterior !== inside || Math.hypot(f.x - this.playerX, f.z - this.playerZ) > FOCUS_RANGE + 4) {
        this.focusId = null;
        this.emitSync();
      }
    }
  }

  /* ---------- TOOLBAR & PUBLIC ACTIONS ---------- */
  public openQuestLog(): void {
    this.closeAllModals(false);
    this.state.mode = 'questlog';
    this.updateInputBlocked(true);
    this.render();
  }

  public openRelicGrid(): void {
    this.closeAllModals(false);
    this.state.mode = 'relicgrid';
    this.updateInputBlocked(true);
    this.render();
  }

  public openChronicle(tab: 'story' | 'checklist' = 'story'): void {
    this.closeAllModals(false);
    this.chronicleTab = tab;
    this.showChronicle = true;
    this.updateInputBlocked(true);
    this.render();
  }

  public toggleDebug(): void {
    this.showDebug = !this.showDebug;
    this.render();
  }

  public triggerInquiry(): void {
    if (this.state.mode === 'battle') return;
    const all = this.getInteractables();
    const focused = this.focusId ? all.find((i) => i.id === this.focusId) : null;

    if (focused?.id === 'boss:qutayba' || (!this.state.qutaybaDefeated && Math.hypot(this.playerX - QUTAYBA_POS.x, this.playerZ - QUTAYBA_POS.z) < 9)) {
      if (!this.state.weightPuzzle.solved) {
        this.enqueueBanner('The fraud barrier still seals Qutayba away. Test the seven weights and mark the shaved Toll weight.');
        return;
      }
      this.beginBattle({ boss: 'qutayba' });
      return;
    }

    if (focused?.id.startsWith('enemy:')) {
      const eid = focused.id.slice('enemy:'.length);
      this.beginBattle({ enemyId: eid, name: focused.name });
      return;
    }

    // Fallback to nearest living enemy within focus range
    let nearestEnemy: OverlayInteractable | null = null;
    let bestD = FOCUS_RANGE;
    for (const it of all) {
      if (!it.id.startsWith('enemy:')) continue;
      const d = Math.hypot(it.x - this.playerX, it.z - this.playerZ);
      if (d <= bestD) {
        bestD = d;
        nearestEnemy = it;
      }
    }
    if (nearestEnemy) {
      this.beginBattle({ enemyId: nearestEnemy.id.slice('enemy:'.length), name: nearestEnemy.name });
      return;
    }

    this.enqueueBanner('Focus an enemy with [Z] or confront Qutayba inside the western Storehouse to open an Inquiry.');
  }

  public reset(): void {
    if (this.enemyTurnTimer !== null) {
      window.clearTimeout(this.enemyTurnTimer);
      this.enemyTurnTimer = null;
    }
    this.state = this.createInitialState();
    this.enemies = this.createInitialEnemies();
    this.openedChests.clear();
    this.playerHp = PLAYER_CONSTANTS.maxHp;
    this.focusId = null;
    this.nearestId = null;
    this.activeDialogue = null;
    this.activeChoices = null;
    this.pendingBattleTarget = null;
    this.pendingSubmenu = 'none';
    this.pendingHealSkill = null;
    this.showChronicle = false;
    this.showIntro = false;
    this.dmgFlash = false;
    this.hasGreetedDistrict = true;
    this.updateInputBlocked(false);
    this.callbacks.onTeleportRelicLocal(0, 5.2, 0);
    this.enqueueBanner('The Relic Roads reset. Your ledger, quests, puzzles, and foes are restored.');
    this.emitSync();
    this.render();
  }

  public handleAttackEnemy(enemyId: string): void {
    const es = this.enemies.find((e) => e.id === enemyId);
    const def = ENEMY_DEFS.find((d) => d.id === enemyId);
    if (!es || !def || !es.alive) return;
    this.focusId = `enemy:${enemyId}`;
    es.hp = Math.max(0, es.hp - 25);
    es.hitFlash = 1;
    this.state.lastInteractionLabel = `Struck ${def.name}`;
    if (es.hp <= 0) {
      es.alive = false;
      this.state.inventory.copper += 6;
      this.enqueueBanner(`${def.name} disperses into ash (+6 copper).`);
      if (this.focusId === `enemy:${enemyId}`) this.focusId = null;
    } else {
      this.enqueueBanner(`Struck ${def.name} (${es.hp}/${es.maxHp} HP). Press [F1] to open an Inquiry.`);
      if (this.flashTimer !== null) window.clearTimeout(this.flashTimer);
      this.flashTimer = window.setTimeout(() => {
        es.hitFlash = 0;
        this.emitSync();
      }, 160);
    }
    this.emitSync();
    this.render();
  }

  public handleInteractById(id: string): void {
    if (!this.inDistrict) return;
    const item = this.getInteractables().find((i) => i.id === id);
    this.focusId = id;
    if (item) this.state.lastInteractionLabel = item.name;

    if (id.startsWith('enemy:')) {
      this.beginBattle({ enemyId: id.slice('enemy:'.length), name: item?.name ?? 'Shade' });
      return;
    }
    if (id.startsWith('npc:')) {
      this.interactNpc(id.slice('npc:'.length));
      return;
    }
    if (id.startsWith('shopItem:')) {
      const [, merchantId, itemId] = id.split(':') as [string, MerchantId, ItemId];
      this.inspectShopItem(merchantId, itemId);
      return;
    }
    if (id === 'doorEnter:rustam_outfitter') {
      const b = BUILDINGS.rustam_outfitter;
      const intr = INTERIORS.rustam_outfitter_interior;
      this.state.exteriorReturnPos = { x: b.exteriorReturnX, z: b.exteriorReturnZ };
      this.state.currentInterior = 'rustam_outfitter_interior';
      this.focusId = null;
      this.callbacks.onTeleportRelicLocal(intr.originX + intr.spawnOffsetX, intr.originZ + intr.spawnOffsetZ, 0);
      this.enqueueBanner(`Entered ${b.name}. Click items on the counter or the sunlit door to step back outside.`);
      this.emitSync();
      this.render();
      return;
    }
    if (id === 'exitInterior:rustam_outfitter') {
      const ret = this.state.exteriorReturnPos ?? {
        x: BUILDINGS.rustam_outfitter.exteriorReturnX,
        z: BUILDINGS.rustam_outfitter.exteriorReturnZ,
      };
      this.state.currentInterior = null;
      this.focusId = null;
      this.callbacks.onTeleportRelicLocal(ret.x, ret.z, Math.PI);
      this.enqueueBanner('Stepped back into the Caravanserai courtyard.');
      this.emitSync();
      this.render();
      return;
    }
    if (id === 'honorJar:roadside') {
      this.openHonorJar();
      return;
    }
    if (id === 'scaleTrial:honest_scales') {
      this.interactHonestScales();
      return;
    }
    if (id === 'lore:scale_hint') {
      this.openDialogue({
        name: 'Carved Hint Stone',
        lines: [
          '"Seven weights rest beneath the western eaves. Six answer truly to copper and grain; one toll-weight rings hollow."',
          '"Prove the shave, answer Malik’s factor in the Inquiry, and bring the Honest Scale Token back to this dais."',
        ],
      });
      return;
    }
    if (id === 'guide:wisp') {
      this.openDialogue({
        name: 'Guide Wisp',
        lines: [
          'A pale flame lingers above the newly leveled beam, humming like plucked brass.',
          '"North past the arched gate lies the Black Ledger Scriptorium. Read Hnanisho’s inscription before touching a lamp."',
        ],
      });
      return;
    }
    if (id.startsWith('weight:')) {
      this.interactWeight(id.slice('weight:'.length) as WeightId);
      return;
    }
    if (id === 'boss:qutayba') {
      if (!this.state.weightPuzzle.solved) {
        this.openDialogue({
          name: 'Qutayba (Behind the Seal)',
          lines: [
            'Qutayba laughs coldly from behind the crimson chain-barrier.',
            '"Accusations without proof cannot cross a factor’s seal. Go weigh every brass block in this cellar if you dare."',
          ],
        });
        return;
      }
      this.pendingBattleTarget = { boss: 'qutayba' };
      this.openDialogue({
        name: 'Qutayba — Malik’s Factor',
        lines: [
          '"You broke my seal with a merchant’s petty notch? The road belongs to whoever signs the manifest!"',
          'Mariam steps to your side, ink-stained seal raised. The Inquiry begins.',
        ],
      });
      return;
    }
    if (id === 'inscription:seal_chain') {
      this.openDialogue({
        name: 'Hnanisho’s Seal-Chain Inscription',
        lines: [
          '"Truth passes through seven hands, never out of turn:"',
          '"1. Word  ·  2. Seal  ·  3. Witness  ·  4. Route  ·  5. Bishop  ·  6. Tongue  ·  7. Custody."',
          '"Light the seven lamps in that order to unseal the archive sanctuary."',
        ],
      });
      return;
    }
    if (id.startsWith('pillar:')) {
      this.interactPillar(id.slice('pillar:'.length) as PillarId);
      return;
    }
    if (id === 'relic:ink_truth_seal') {
      if (!this.state.lampPuzzle.solved) {
        this.enqueueBanner('The stone sanctuary gate is still sealed. Light the seven lamps in Hnanisho’s order.');
        return;
      }
      this.state.relics.inkTruthSeal = true;
      this.focusId = null;
      this.openDialogue({
        name: 'Relic Claimed — The Ink-Truth Seal',
        lines: [
          'Warm gold settles into your palm. Every altered toll-sheet along the northern road will answer to this impression.',
          'You have claimed the Ink-Truth Seal of the Black Ledger Scriptorium.',
        ],
      });
      this.enqueueBanner('Relic claimed: Ink-Truth Seal!');
      this.emitSync();
      return;
    }
    if (id.startsWith('chest:')) {
      const cid = id.slice('chest:'.length);
      const spec = CHEST_REWARDS[cid];
      if (!spec) return;
      if (this.openedChests.has(cid)) {
        this.enqueueBanner(`${spec.label} is empty.`);
        return;
      }
      this.openedChests.add(cid);
      this.enqueueBanner(applyChestReward(this.state, spec.reward));
      this.emitSync();
      this.render();
      return;
    }
    if (id.startsWith('crossRealm:')) {
      const targetDistrict = id.slice('crossRealm:'.length) as UnifiedDistrictId;
      this.closeAllModals(false);
      if (this.callbacks.onNavigateDistrict) {
        this.callbacks.onNavigateDistrict(targetDistrict);
      } else if (targetDistrict === 'minecraft_hub') {
        this.callbacks.onExitToOverworldHub?.();
      }
    }
  }

  private interactNpc(npcId: string): void {
    if (npcId === 'kamal') {
      const res = resolveKamalInteraction(this.state);
      for (const b of res.banners) this.enqueueBanner(b);
      this.openDialogue(res.dialogue);
      this.emitSync();
      return;
    }
    const npc = NPC_DATA.find((n) => n.id === npcId);
    if (!npc) return;

    const stageMap: Record<string, string> = {
      rustam: 'speak_rustam',
      courier: 'speak_courier',
      faridun: 'speak_faridun',
      qadiyusuf: 'speak_qadi',
    };
    const stageId = stageMap[npcId];
    if (stageId) {
      const r = completeStage(this.state, 'act1_false_weight_storehouse', stageId);
      if (r.stageBanner) this.enqueueBanner(r.stageBanner);
      if (r.questBanner) this.enqueueBanner(r.questBanner);
    }
    this.openDialogue({
      name: npc.name,
      lines: npc.lines ?? ['"Safe travel along the Seven Gates."'],
      merchantId: npc.merchantId,
    });
  }

  private inspectShopItem(merchantId: MerchantId, itemId: ItemId): void {
    const item = ITEMS[itemId];
    const m = this.state.merchants[merchantId];
    const price = priceFor(this.state, merchantId, itemId);
    this.activeChoices = {
      title: `${item.name} — ${m.name}`,
      body: `${item.description} Price: ${formatPrice(price)}.`,
      options: [
        {
          label: `Buy for ${formatPrice(price)}`,
          onSelect: () => {
            const res = purchaseShopItem(this.state, merchantId, itemId);
            this.enqueueBanner(res.banner);
            this.activeChoices = null;
            this.updateInputBlocked(false);
            this.render();
          },
        },
        {
          label: `Open ${m.name}'s Shop`,
          onSelect: () => {
            this.activeChoices = null;
            this.openShop(merchantId);
          },
        },
        {
          label: 'Leave it',
          onSelect: () => {
            this.activeChoices = null;
            this.updateInputBlocked(false);
            this.render();
          },
        },
      ],
    };
    this.state.mode = 'dialogue';
    this.updateInputBlocked(true);
    this.render();
  }

  private openHonorJar(): void {
    this.activeChoices = {
      title: 'Roadside Water Jar (Honor Jar)',
      body: 'An unattended earthenware jar waits in the shade beside a weathered dish: "3 copper for one measure. Leave what your word is worth."',
      options: [
        {
          label: 'Pay fairly (3 copper, +1 water, +1 trust)',
          onSelect: () => {
            const r = applyHonorJarChoice(this.state, 'pay');
            this.enqueueBanner(r.banner);
            this.activeChoices = null;
            this.state.mode = 'explore';
            this.updateInputBlocked(false);
            this.render();
          },
        },
        {
          label: 'Leave extra (6 copper, +1 water, +2 trust)',
          onSelect: () => {
            const r = applyHonorJarChoice(this.state, 'overpay');
            this.enqueueBanner(r.banner);
            this.activeChoices = null;
            this.state.mode = 'explore';
            this.updateInputBlocked(false);
            this.render();
          },
        },
        {
          label: 'Take without paying (+1 water, -5 trust)',
          onSelect: () => {
            const r = applyHonorJarChoice(this.state, 'take');
            this.enqueueBanner(r.banner);
            this.activeChoices = null;
            this.state.mode = 'explore';
            this.updateInputBlocked(false);
            this.render();
          },
        },
        {
          label: 'Step away',
          onSelect: () => {
            this.activeChoices = null;
            this.state.mode = 'explore';
            this.updateInputBlocked(false);
            this.render();
          },
        },
      ],
    };
    this.state.mode = 'dialogue';
    this.updateInputBlocked(true);
    this.render();
  }

  private interactHonestScales(): void {
    if (this.state.honestScalesCompleted) {
      this.openDialogue({
        name: 'Hall of Honest Scales',
        lines: ['The brass beam rests dead level beneath the open pavilion. Merchants murmur with quiet relief as they pass.'],
      });
      return;
    }
    if (!this.state.relics.honestScaleToken) {
      this.openDialogue({
        name: 'Hall of Honest Scales',
        lines: [
          'The great brass balance hangs tilted toward the west.',
          'Without the Honest Scale Token recovered from Qutayba in the False Weight Storehouse, the beam refuses to settle.',
        ],
      });
      return;
    }
    const res = resolveHonestScalesCompletion(this.state);
    this.enqueueBanner(res.banner);
    this.enqueueBanner(applyChestReward(this.state, res.chestReward));
    this.openDialogue(res.dialogue);
    this.emitSync();
  }

  private interactWeight(wid: WeightId): void {
    if (wid === this.state.weightPuzzle.shavedId && this.state.weightPuzzle.tested[wid] && !this.state.weightPuzzle.solved) {
      const m = markStorehouseFraud(this.state, wid);
      for (const b of m.banners) this.enqueueBanner(b);
      this.emitSync();
      this.render();
      return;
    }
    const res = testStorehouseWeight(this.state, wid);
    for (const b of res.banners) this.enqueueBanner(b);
    if (res.dialogue) this.openDialogue(res.dialogue);
    this.emitSync();
  }

  private interactPillar(pid: PillarId): void {
    const res = activateLampPillar(this.state, pid);
    const label = pid.charAt(0).toUpperCase() + pid.slice(1);
    if (res === 'step') {
      this.enqueueBanner(`Lamp of ${label} catches golden fire (${this.state.lampPuzzle.progress.length}/${PILLAR_ORDER.length}).`);
    } else if (res === 'mismatch') {
      resetLampPillarProgress(this.state);
      this.enqueueBanner(`Lamp of ${label} gutters out — the seal-chain resets. Consult Hnanisho’s inscription.`);
    } else if (res === 'solved') {
      this.enqueueBanner('All seven lamps blaze as one! The Black Ledger Scriptorium gate grinds down into the floor.');
    } else {
      this.enqueueBanner('All seven lamps already burn steadily.');
    }
    this.emitSync();
    this.render();
  }

  private openDialogue(payload: DialoguePayload): void {
    this.activeChoices = null;
    this.showChronicle = false;
    this.activeDialogue = payload;
    this.dialogueIndex = 0;
    this.state.mode = 'dialogue';
    this.updateInputBlocked(true);
    this.render();
  }

  private advanceDialogue(): void {
    if (!this.activeDialogue) return;
    if (this.dialogueIndex < this.activeDialogue.lines.length - 1) {
      this.dialogueIndex += 1;
      this.render();
      return;
    }
    const merchantId = this.activeDialogue.merchantId;
    const battleTarget = this.pendingBattleTarget;
    this.activeDialogue = null;
    this.pendingBattleTarget = null;
    if (battleTarget) {
      this.beginBattle(battleTarget);
      return;
    }
    if (merchantId) {
      this.openShop(merchantId);
      return;
    }
    this.state.mode = 'explore';
    this.updateInputBlocked(false);
    this.render();
  }

  public openShop(merchantId: MerchantId): void {
    this.state.currentShopMerchant = merchantId;
    this.state.mode = 'shop';
    this.updateInputBlocked(true);
    this.render();
  }

  public syncFromExternalWorkshopEdit(): void {
    this.playerHp = this.state.party.yohannan.hp;
    this.emitSync();
    this.render();
  }

  private beginBattle(target: { boss: 'qutayba' } | { enemyId: string; name: string }): void {
    this.activeDialogue = null;
    this.activeChoices = null;
    this.showChronicle = false;
    this.pendingSubmenu = 'none';
    this.pendingHealSkill = null;
    startInquiryBattle(this.state, target);
    this.updateInputBlocked(true);
    this.stepBattleTurn();
  }

  private stepBattleTurn(): void {
    const b = this.state.battle;
    if (!b) return;
    if (b.ended) {
      this.render();
      return;
    }
    const actor = advanceInquiryTurn(this.state);
    this.pendingSubmenu = 'none';
    this.pendingHealSkill = null;
    this.render();
    if (actor && actor.side === 'enemy') {
      if (this.enemyTurnTimer !== null) window.clearTimeout(this.enemyTurnTimer);
      this.enemyTurnTimer = window.setTimeout(() => {
        this.enemyTurnTimer = null;
        if (!this.state.battle || this.state.battle.ended) return;
        executeEnemyTurn(this.state);
        this.render();
        if (!this.state.battle.ended) {
          this.stepBattleTurn();
        }
      }, 520);
    }
  }

  private finishBattle(): void {
    const b = this.state.battle;
    if (b && b.outcome === 'win') {
      if (b.enemy.boss === 'qutayba') {
        const res = concludeQutaybaVictory(this.state);
        this.enqueueBanner(res.banner);
        if (res.stageBanner) this.enqueueBanner(res.stageBanner);
        if (res.questBanner) this.enqueueBanner(res.questBanner);
        this.focusId = null;
      } else if (b.enemy.enemyId) {
        const es = this.enemies.find((e) => e.id === b.enemy.enemyId);
        if (es) {
          es.hp = 0;
          es.alive = false;
        }
        this.state.inventory.copper += 8;
        this.enqueueBanner(`${b.enemy.name} yields to the Inquiry (+8 copper).`);
        this.focusId = null;
      }
    }
    this.state.battle = null;
    this.state.mode = 'explore';
    this.updateInputBlocked(false);
    this.emitSync();
    this.render();
  }

  private cycleFocus(): void {
    const inside = this.state.currentInterior !== null;
    const candidates: FocusCandidateInput[] = this.getInteractables()
      .filter((i) => i.inInterior === inside)
      .map((i) => ({
        key: i.id,
        refKind: i.id.startsWith('enemy:') ? 'enemy' : 'interactable',
        x: i.x,
        z: i.z,
        priority: TARGET_PRIORITY[i.kind] ?? 1,
        name: i.name,
        type: i.kind,
      }));
    const ranked = rankFocusCandidates(this.playerX, this.playerZ, this.playerYaw + Math.PI, candidates, FOCUS_RANGE);
    if (ranked.length === 0) {
      this.focusId = null;
    } else {
      const curIdx = ranked.findIndex((r) => r.key === this.focusId);
      this.focusId = ranked[(curIdx + 1) % ranked.length].key;
    }
    this.emitSync();
    this.render();
  }

  private closeAllModals(reRender = true): void {
    if (this.enemyTurnTimer !== null) {
      window.clearTimeout(this.enemyTurnTimer);
      this.enemyTurnTimer = null;
    }
    this.showIntro = false;
    this.showChronicle = false;
    this.activeDialogue = null;
    this.activeChoices = null;
    this.pendingBattleTarget = null;
    this.pendingSubmenu = 'none';
    this.pendingHealSkill = null;
    this.state.currentShopMerchant = null;
    if (this.state.mode !== 'battle') {
      this.state.mode = 'explore';
    }
    this.updateInputBlocked(this.isModalOpen());
    if (reRender) this.render();
  }

  private dismissIntro(): void {
    if (!this.showIntro) return;
    this.showIntro = false;
    this.state.mode = 'explore';
    this.updateInputBlocked(this.isModalOpen());
    this.render();
  }

  private performOverworldSlash(): void {
    if (this.state.currentInterior !== null) return;
    let bestEnemy: { id: string; dist: number } | null = null;
    for (const def of ENEMY_DEFS) {
      const es = this.enemies.find((e) => e.id === def.id);
      if (!es || !es.alive) continue;
      const d = Math.hypot(def.x - this.playerX, def.z - this.playerZ);
      if (d <= PLAYER_CONSTANTS.attackRange + 1.4 && (!bestEnemy || d < bestEnemy.dist)) {
        bestEnemy = { id: def.id, dist: d };
      }
    }
    if (bestEnemy) {
      this.handleAttackEnemy(bestEnemy.id);
    } else {
      this.enqueueBanner('Sword arc sweeps clear air — draw nearer to a Shade or press [Z]/[Tab] to focus.');
    }
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (!this.workspaceActive || !this.inDistrict) return;
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (this.showIntro && (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE' || e.code === 'Escape')) {
      e.preventDefault();
      e.stopPropagation();
      this.dismissIntro();
      return;
    }

    if (e.code === 'Backquote') {
      e.preventDefault();
      e.stopPropagation();
      this.toggleDebug();
      return;
    }
    if (e.code === 'KeyQ' && this.state.mode !== 'battle') {
      e.preventDefault();
      e.stopPropagation();
      if (this.state.mode === 'questlog') this.closeAllModals();
      else this.openQuestLog();
      return;
    }
    if (e.code === 'KeyR' && this.state.mode !== 'battle') {
      e.preventDefault();
      e.stopPropagation();
      if (this.state.mode === 'relicgrid') this.closeAllModals();
      else this.openRelicGrid();
      return;
    }
    if (e.code === 'F1') {
      e.preventDefault();
      e.stopPropagation();
      this.triggerInquiry();
      return;
    }
    if (e.code === 'Escape') {
      if (this.state.mode === 'battle') return;
      if (this.isModalOpen()) {
        e.preventDefault();
        e.stopPropagation();
        this.closeAllModals();
      } else if (this.focusId) {
        e.preventDefault();
        e.stopPropagation();
        this.focusId = null;
        this.emitSync();
        this.render();
      }
      return;
    }
    if (this.activeDialogue && (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space')) {
      e.preventDefault();
      e.stopPropagation();
      this.advanceDialogue();
      return;
    }
    if (this.isModalOpen()) return;

    if (e.code === 'KeyZ' || e.code === 'Tab') {
      e.preventDefault();
      e.stopPropagation();
      this.cycleFocus();
    } else if (e.code === 'Space') {
      e.preventDefault();
      e.stopPropagation();
      this.performOverworldSlash();
    } else if (e.code === 'KeyX' && this.focusId) {
      e.preventDefault();
      e.stopPropagation();
      this.focusId = null;
      this.emitSync();
      this.render();
    } else if (e.code === 'KeyE') {
      const targetId = this.nearestId ?? this.focusId;
      if (targetId) {
        const it = this.getInteractables().find((i) => i.id === targetId);
        if (it && Math.hypot(it.x - this.playerX, it.z - this.playerZ) <= Math.max(it.radius + 1.5, 6.5)) {
          e.preventDefault();
          e.stopPropagation();
          this.handleInteractById(targetId);
        }
      }
    }
  };

  private enqueueBanner(msg: string): void {
    if (!msg) return;
    this.bannerQueue.push(msg);
    if (!this.activeBanner) this.pumpBanner();
  }

  private pumpBanner(): void {
    const next = this.bannerQueue.shift();
    if (!next) {
      this.activeBanner = '';
      this.render();
      return;
    }
    this.activeBanner = next;
    this.render();
    if (this.bannerTimer !== null) window.clearTimeout(this.bannerTimer);
    this.bannerTimer = window.setTimeout(() => {
      this.bannerTimer = null;
      this.pumpBanner();
    }, 3800);
  }

  private emitSync(): void {
    this.callbacks.onSyncChanged(this.getSyncSnapshot());
  }

  /* ---------- RENDER ---------- */
  private render(): void {
    const s = this.state;
    const relics = countCollectedRelics(s);
    const objective = getActiveObjectiveText(s);
    const all = this.getInteractables();
    const focused = this.focusId ? all.find((i) => i.id === this.focusId) : null;
    const promptTarget = this.nearestId ? all.find((i) => i.id === this.nearestId) : null;
    const hpPct = Math.max(0, Math.min(100, (this.playerHp / PLAYER_CONSTANTS.maxHp) * 100));

    this.rootEl.dataset.rrMode = s.mode;

    let html = `
      <div class="rr-hud rr-hud-integrated">
        <div class="rr-hp-box">
          <span class="rr-hp-label">YOHANNAN</span>
          <div class="rr-hp-bar"><div class="rr-hp-fill" style="width:${hpPct}%"></div></div>
          <span class="rr-hp-num">${this.playerHp}/${PLAYER_CONSTANTS.maxHp}</span>
        </div>
        <div class="rr-ledger-box">
          <div class="rr-coins">Copper ${s.inventory.copper} &middot; Silver ${s.inventory.silver} &middot; Gold ${s.inventory.gold}</div>
          <div class="rr-supplies">Water ${s.caravanLedger.water}/${s.caravanLedger.waterCapacity} &middot; Medicine ${s.caravanLedger.medicine}/${s.caravanLedger.medicineCapacity} &middot; Trust ${s.trustWithRoad}</div>
          <div class="rr-relic-count">Relics: ${relics.count}/${relics.total} &middot; ${s.currentInterior ? "Rustam's Outfitter" : 'Caravanserai North'}</div>
        </div>
        <div class="rr-objective-box">
          <span>&#9656; ${escapeHtml(objective)}</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;align-items:center;">
            <button type="button" class="rr-cmd-btn" data-rr-action="open-questlog">Quests [Q]</button>
            <button type="button" class="rr-cmd-btn" data-rr-action="open-relicgrid">Relics [R]</button>
            <span style="font-size:10px;opacity:0.78;">East Bridge &rarr; v56 &middot; South Road &rarr; Hub</span>
          </div>
        </div>
      </div>
    `;

    if (focused && s.mode === 'explore') {
      html += `
        <div class="rr-focus-box">
          <div class="rr-focus-name">FOCUS: ${escapeHtml(focused.name)}</div>
          <div class="rr-focus-kind">${escapeHtml(focused.kind.replace(/([A-Z])/g, ' $1').toUpperCase())}</div>
        </div>
      `;
    }

    if (this.activeBanner) {
      html += `<div class="rr-banner">${escapeHtml(this.activeBanner)}</div>`;
    }

    if (promptTarget && s.mode === 'explore' && !this.isModalOpen()) {
      html += `
        <button type="button" class="rr-interact-prompt" data-rr-action="interact" data-rr-id="${escapeHtml(promptTarget.id)}">
          <kbd>E</kbd> ${escapeHtml(promptTarget.name)}
        </button>
      `;
    }

    if (this.dmgFlash) {
      html += `<div class="rr-dmg-flash" aria-hidden="true"></div>`;
    }

    if (s.mode === 'explore' && !this.isModalOpen()) {
      html += `
        <div class="rr-controls-hint rr-controls-integrated">
          <b>WASD</b> Walk Seamless Overworld &middot; <b>Click / E</b> Interact &middot; <b>Space</b> Slash &middot; <b>Z / Tab</b> Focus &middot; <b>F1</b> Inquiry &middot; <b>Q</b> Quests &middot; <b>R</b> Relic Grid &middot; <b>V</b> Camera
        </div>
      `;
    }

    if (this.showIntro) {
      html += `
        <div class="rr-panel-backdrop" id="rr-intro-backdrop">
          <div class="rr-panel rr-intro-panel" id="rr-intro-modal">
            <div class="rr-panel-header">
              <h2>The Relic Roads &mdash; Caravanserai of the Seven Gates</h2>
              <button type="button" class="rr-panel-close" data-rr-action="dismiss-intro">Skip Intro [Esc]</button>
            </div>
            <div class="rr-chronicle-sub">784 AD &middot; Northern Overworld District &middot; Classic Chronicles</div>
            <div class="rr-chronicle-body">
              ${INTRO_LINES.map((l) => `<p>${escapeHtml(l)}</p>`).join('')}
            </div>
            <div class="rr-dlg-footer">
              <span class="rr-dlg-step">Cross-Realm Waygates stand by the South Courtyard</span>
              <button type="button" class="rr-cmd-btn primary" id="rr-intro-begin" data-rr-action="dismiss-intro">Step Into the Caravanserai &rarr;</button>
            </div>
          </div>
        </div>
      `;
    }

    if (this.showChronicle) {
      const checks = getAcceptanceChecklist(this.state.guideWispVisible);
      html += `
        <div class="rr-panel-backdrop">
          <div class="rr-panel rr-chronicle-panel">
            <div class="rr-panel-header">
              <h2>The Relic Roads &mdash; Chronicle</h2>
              <button type="button" class="rr-panel-close" data-rr-action="close-modal">[Esc] Close</button>
            </div>
            <div class="rr-chronicle-tabs">
              <button type="button" class="rr-cmd-btn ${this.chronicleTab === 'story' ? 'primary' : ''}" data-rr-action="chronicle-tab" data-rr-tab="story">Chronicle</button>
              <button type="button" class="rr-cmd-btn ${this.chronicleTab === 'checklist' ? 'primary' : ''}" data-rr-action="chronicle-tab" data-rr-tab="checklist">Checklist (${checks.filter(([, ok]) => ok).length}/${checks.length})</button>
            </div>
            ${
              this.chronicleTab === 'checklist'
                ? `<div class="rr-checklist-grid">
                    ${checks
                      .map(
                        ([label, ok]) =>
                          `<div class="rr-check-item ${ok ? 'ok' : ''}"><span>${ok ? '&#10003;' : '&#9675;'}</span> ${escapeHtml(label)}</div>`
                      )
                      .join('')}
                   </div>`
                : `<div class="rr-chronicle-sub">Caravanserai of the Seven Gates &middot; Northern Overworld District</div>
                   <div class="rr-chronicle-body">
                     ${INTRO_LINES.map((l) => `<p>${escapeHtml(l)}</p>`).join('')}
                   </div>`
            }
          </div>
        </div>
      `;
    }

    if (this.activeDialogue) {
      const line = this.activeDialogue.lines[this.dialogueIndex] ?? '';
      const isLast = this.dialogueIndex >= this.activeDialogue.lines.length - 1;
      const btnLabel = isLast
        ? this.pendingBattleTarget
          ? 'Begin Inquiry ▸'
          : this.activeDialogue.merchantId
            ? 'Open Shop ▸'
            : 'Close'
        : 'Continue ▸';
      html += `
        <div class="rr-dialogue">
          <div class="rr-dlg-name">${escapeHtml(this.activeDialogue.name)}</div>
          <div class="rr-dlg-text">${escapeHtml(line)}</div>
          <div class="rr-dlg-footer">
            <span class="rr-dlg-step">${this.dialogueIndex + 1} / ${this.activeDialogue.lines.length}</span>
            <button type="button" class="rr-dlg-continue" data-rr-action="dlg-next">${btnLabel}</button>
          </div>
        </div>
      `;
    }

    if (this.activeChoices) {
      html += `
        <div class="rr-panel-backdrop">
          <div class="rr-panel rr-choice-panel">
            <div class="rr-panel-header">
              <h2>${escapeHtml(this.activeChoices.title)}</h2>
              <button type="button" class="rr-panel-close" data-rr-action="close-modal">[Esc] Close</button>
            </div>
            <p class="rr-choice-body">${escapeHtml(this.activeChoices.body)}</p>
            <div class="rr-choice-list">
              ${this.activeChoices.options
                .map((opt, idx) => `<button type="button" class="rr-cmd-btn" data-rr-action="choice" data-rr-idx="${idx}">${escapeHtml(opt.label)}</button>`)
                .join('')}
            </div>
          </div>
        </div>
      `;
    }

    if (s.mode === 'shop' && s.currentShopMerchant) {
      const m = s.merchants[s.currentShopMerchant];
      html += `
        <div class="rr-panel-backdrop">
          <div class="rr-panel rr-shop-panel">
            <div class="rr-panel-header">
              <h2>${escapeHtml(m.name)} — ${escapeHtml(m.type)}</h2>
              <button type="button" class="rr-panel-close" data-rr-action="close-modal">[Esc] Close</button>
            </div>
            <div class="rr-shop-meta">
              Trust: ${m.trust}/100 &middot; Purse: ${s.inventory.copper}c ${s.inventory.silver}s ${s.inventory.gold}g
              ${m.reformed ? ' &middot; Reformed Fair Scales' : ''}
              ${
                m.id === 'rustam'
                  ? ` &middot; Outfitter Tiers: Blade T${s.gearUpgrades?.bladeTier ?? 0} / Pack T${s.gearUpgrades?.packTier ?? 0} / Ward T${s.gearUpgrades?.wardTier ?? 0}`
                  : ''
              }
            </div>
            ${
              m.id === 'rustam'
                ? `<div style="margin-bottom:10px;display:flex;gap:8px;flex-wrap:wrap;">
                     <button type="button" class="rr-cmd-btn primary" data-rr-action="open-blender-xr" data-rr-slot="${s.classicMesh?.slot ?? 'blade'}">Open Rustam's 3D Outfitter Forge in Blender XR</button>
                   </div>`
                : ''
            }
            <div class="rr-shop-list">
              ${m.stock
                .map((itemId) => {
                  const item = ITEMS[itemId];
                  const price = priceFor(s, m.id, itemId);
                  const blocked = getShopPurchaseBlockReason(s, m.id, itemId);
                  const stockLeft = m.stockCount?.[itemId];
                  return `
                    <button type="button" class="rr-shop-item-row" data-rr-action="buy" data-rr-merchant="${m.id}" data-rr-item="${itemId}" ${blocked ? 'disabled' : ''}>
                      <div>
                        <strong>${escapeHtml(item.name)}</strong>${stockLeft !== undefined ? ` <small>(${stockLeft} left)</small>` : ''}
                        <div class="rr-shop-desc">${escapeHtml(blocked ?? item.description)}</div>
                      </div>
                      <span class="rr-shop-price">${escapeHtml(formatPrice(price))}</span>
                    </button>
                  `;
                })
                .join('')}
            </div>
          </div>
        </div>
      `;
    }

    if (s.mode === 'questlog') {
      html += `
        <div class="rr-panel-backdrop">
          <div class="rr-panel rr-questlog">
            <div class="rr-panel-header">
              <h2>Quest Log</h2>
              <button type="button" class="rr-panel-close" data-rr-action="close-modal">[Q] Close</button>
            </div>
            ${QUEST_ORDER.map((qid) => {
              const q = s.quests[qid];
              if (!q.started) return '';
              return `
                <div class="rr-quest-card">
                  <div class="rr-quest-act">${escapeHtml(q.act)}${q.completed ? ' · COMPLETED' : ''}</div>
                  <h3>${escapeHtml(q.title)}</h3>
                  <p class="rr-quest-summary">${escapeHtml(q.summary)}</p>
                  <ul class="rr-quest-stages">
                    ${q.stages.map((st) => `<li class="${st.done ? 'done' : ''}">${st.done ? '&#10003;' : '&#9675;'} ${escapeHtml(st.text)}</li>`).join('')}
                  </ul>
                  ${q.epilogue ? `<div class="rr-quest-epilogue ${q.epilogue.done ? 'done' : ''}">${q.epilogue.done ? '&#10003;' : '&#9675;'} ${escapeHtml(q.epilogue.text)}</div>` : ''}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    if (s.mode === 'relicgrid') {
      html += `
        <div class="rr-panel-backdrop">
          <div class="rr-panel rr-relicgrid">
            <div class="rr-panel-header">
              <h2>Relic Grid</h2>
              <button type="button" class="rr-panel-close" data-rr-action="close-modal">[R] Close</button>
            </div>
            <div class="rr-relic-badges">
              <span class="rr-relic-badge ${s.relics.honestScaleToken ? 'owned' : ''}">Honest Scale Token: ${s.relics.honestScaleToken ? 'Claimed' : 'Unclaimed'}</span>
              <span class="rr-relic-badge ${s.relics.inkTruthSeal ? 'owned' : ''}">Ink-Truth Seal: ${s.relics.inkTruthSeal ? 'Claimed' : 'Unclaimed'}</span>
            </div>
            ${
              s.relicGridUnlocked.length === 0
                ? '<p class="rr-empty-note">No paths awakened yet. Restore the Hall of Honest Scales or reform the Gilded Scale Stall to unlock Relic Grid doctrines.</p>'
                : `<div class="rr-node-grid">${s.relicGridUnlocked
                    .map(
                      (node) => `
                    <div class="rr-node-card">
                      <strong>${escapeHtml(node)}</strong>
                      <p>${escapeHtml(RELIC_NODE_INFO[node] ?? 'Path of witness unlocked.')}</p>
                    </div>`
                    )
                    .join('')}</div>`
            }
          </div>
        </div>
      `;
    }

    if (s.mode === 'battle' && s.battle) {
      const b = s.battle;
      const ePct = Math.max(0, Math.min(100, (b.enemy.hp / b.enemy.maxHp) * 100));
      const order = previewTurnOrder(s, 5);
      const activeActor = b.active;
      const isPlayerTurn = !b.ended && activeActor?.side === 'party' && activeActor.id !== 'enemy';
      const actorId: PartyMemberId =
        activeActor && activeActor.side === 'party' && activeActor.id !== 'enemy' ? activeActor.id : 'yohannan';
      const skills = isPlayerTurn ? getActorSkills(s, actorId) : [];

      html += `
        <div class="rr-panel-backdrop">
          <div class="rr-panel rr-battle-panel">
            <div class="rr-panel-header">
              <h2>The Inquiry — ${escapeHtml(b.enemy.name)}</h2>
              <span class="rr-turn-order">${order.map((o) => escapeHtml(o.side === 'enemy' || o.id === 'enemy' ? b.enemy.name.split(' ')[0] : s.party[o.id].name.split(' ')[0])).join(' &rarr; ')}</span>
            </div>
            <div class="rr-enemy-bar-wrap">
              <div class="rr-enemy-hp-bar"><div class="rr-enemy-hp-fill" style="width:${ePct}%"></div></div>
              <span>${b.enemy.hp} / ${b.enemy.maxHp} HP</span>
            </div>
            <div class="rr-party-row">
              {PARTY}
            </div>
            <div class="rr-battle-log">
              ${b.log.slice(-5).map((line) => `<div>${escapeHtml(line)}</div>`).join('')}
            </div>
            <div class="rr-battle-cmds">
              ${
                b.ended
                  ? `<button type="button" class="rr-cmd-btn primary" data-rr-action="battle-finish">${
                      b.outcome === 'win' ? 'Conclude Inquiry (Victory)' : b.outcome === 'flee' ? 'Withdraw to Courtyard' : 'Rise & Return'
                    }</button>`
                  : !isPlayerTurn
                    ? `<div class="rr-empty-note">${escapeHtml(b.enemy.name)} is deliberating&hellip;</div>`
                    : this.pendingSubmenu === 'skills'
                      ? `${skills
                          .map(
                            (sk) =>
                              `<button type="button" class="rr-cmd-btn" data-rr-action="battle-skill" data-rr-skill="${escapeHtml(sk.key)}" ${
                                s.party[actorId].mp < sk.mp ? 'disabled' : ''
                              }>${escapeHtml(sk.name)} (${sk.mp} MP)</button>`
                          )
                          .join('')}
                         <button type="button" class="rr-cmd-btn" data-rr-action="battle-back">Back</button>`
                      : this.pendingSubmenu === 'bandage'
                        ? `<button type="button" class="rr-cmd-btn" data-rr-action="battle-target" data-rr-target="yohannan">${this.pendingHealSkill ? escapeHtml(this.pendingHealSkill.name) : 'Bandage'} &rarr; Yohannan</button>
                           <button type="button" class="rr-cmd-btn" data-rr-action="battle-target" data-rr-target="mariam">${this.pendingHealSkill ? escapeHtml(this.pendingHealSkill.name) : 'Bandage'} &rarr; Mariam</button>
                           <button type="button" class="rr-cmd-btn" data-rr-action="battle-back">Back</button>`
                        : `<button type="button" class="rr-cmd-btn primary" data-rr-action="battle-attack">Attack (${escapeHtml(s.party[actorId].name.split(' ')[0])})</button>
                           <button type="button" class="rr-cmd-btn" data-rr-action="battle-open-skills">Skills</button>
                           <button type="button" class="rr-cmd-btn" data-rr-action="battle-guard">Guard</button>
                           <button type="button" class="rr-cmd-btn" data-rr-action="battle-open-bandage" ${s.items.bandage <= 0 ? 'disabled' : ''}>Bandage (${s.items.bandage})</button>
                           <button type="button" class="rr-cmd-btn" data-rr-action="battle-flee">Withdraw</button>`
              }
            </div>
          </div>
        </div>
      `.replace(
        '{PARTY}',
        (['yohannan', 'mariam'] as const)
          .map((pid) => {
            const pm = s.party[pid];
            const isCur = isPlayerTurn && actorId === pid;
            return `
              <div class="rr-party-card ${isCur ? 'active' : ''}">
                <strong>${escapeHtml(pm.name)}</strong>
                <div>HP ${pm.hp}/${pm.maxHp} &middot; MP ${pm.mp}/${pm.maxMp}${pm.guarding ? ' &middot; Guard' : ''}</div>
              </div>
            `;
          })
          .join('')
      );
    }

    if (this.showDebug) {
      const checks = getAcceptanceChecklist(true);
      const passed = checks.filter(([, ok]) => ok).length;
      html += `
        <div class="rr-debug">
          <strong>Relic Roads (Unified Overworld)</strong><br/>
          Local: (${this.playerX.toFixed(1)}, ${this.playerZ.toFixed(1)}) &middot; ${s.currentInterior ?? 'exterior'}<br/>
          Weights: ${s.weightPuzzle.testedAny.length}/${WEIGHT_ORDER.length} &middot; Barrier: ${s.weightPuzzle.solved ? 'Open' : 'Sealed'}<br/>
          Lamps: ${s.lampPuzzle.progress.length}/${PILLAR_ORDER.length} &middot; Gate: ${s.lampPuzzle.solved ? 'Open' : 'Sealed'}<br/>
          Checklist: ${passed}/${checks.length} systems active
        </div>
      `;
    }

    this.rootEl.innerHTML = html;
    this.bindRenderedActions();
  }

  private bindRenderedActions(): void {
    this.rootEl.querySelectorAll<HTMLButtonElement>('[data-rr-action]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const act = btn.dataset.rrAction;
        if (act === 'interact' && btn.dataset.rrId) {
          this.handleInteractById(btn.dataset.rrId);
        } else if (act === 'dlg-next') {
          this.advanceDialogue();
        } else if (act === 'close-modal') {
          this.closeAllModals();
        } else if (act === 'dismiss-intro') {
          this.dismissIntro();
        } else if (act === 'open-questlog') {
          this.openQuestLog();
        } else if (act === 'open-relicgrid') {
          this.openRelicGrid();
        } else if (act === 'chronicle-tab' && btn.dataset.rrTab) {
          this.chronicleTab = btn.dataset.rrTab as 'story' | 'checklist';
          this.render();
        } else if (act === 'choice') {
          const idx = Number(btn.dataset.rrIdx ?? -1);
          this.activeChoices?.options[idx]?.onSelect();
        } else if (act === 'buy') {
          const mId = btn.dataset.rrMerchant as MerchantId;
          const iId = btn.dataset.rrItem as ItemId;
          const res = purchaseShopItem(this.state, mId, iId);
          this.enqueueBanner(res.banner);
          this.render();
        } else if (act === 'open-blender-xr') {
          const slot = (btn.dataset.rrSlot as ClassicGearSlot) || this.state.classicMesh?.slot || 'blade';
          this.closeAllModals(false);
          this.callbacks.onOpenInBlenderXR?.(slot);
        } else if (act === 'battle-attack') {
          const a = this.state.battle?.active;
          if (a && a.side === 'party' && a.id !== 'enemy') {
            executePartyAttack(this.state, a.id);
            this.stepBattleTurn();
          }
        } else if (act === 'battle-guard') {
          const a = this.state.battle?.active;
          if (a && a.side === 'party' && a.id !== 'enemy') {
            executePartyGuard(this.state, a.id);
            this.stepBattleTurn();
          }
        } else if (act === 'battle-open-skills') {
          this.pendingSubmenu = 'skills';
          this.render();
        } else if (act === 'battle-open-bandage') {
          this.pendingHealSkill = null;
          this.pendingSubmenu = 'bandage';
          this.render();
        } else if (act === 'battle-back') {
          this.pendingSubmenu = 'none';
          this.pendingHealSkill = null;
          this.render();
        } else if (act === 'battle-skill') {
          const a = this.state.battle?.active;
          if (a && a.side === 'party' && a.id !== 'enemy') {
            const sk = getActorSkills(this.state, a.id).find((x) => x.key === btn.dataset.rrSkill);
            if (!sk) return;
            if (sk.type === 'heal') {
              this.pendingHealSkill = sk;
              this.pendingSubmenu = 'bandage';
              this.render();
              return;
            }
            const res = executePartySkill(this.state, a.id, sk);
            if (res.ok) this.stepBattleTurn();
          }
        } else if (act === 'battle-target') {
          const a = this.state.battle?.active;
          const tid = btn.dataset.rrTarget as PartyMemberId;
          if (a && a.side === 'party' && a.id !== 'enemy') {
            if (this.pendingHealSkill) {
              executePartySkill(this.state, a.id, this.pendingHealSkill, tid);
              this.pendingHealSkill = null;
            } else {
              executePartyBandage(this.state, a.id, tid);
            }
            this.stepBattleTurn();
          }
        } else if (act === 'battle-flee' && this.state.battle) {
          this.state.battle.ended = true;
          this.state.battle.outcome = 'flee';
          this.finishBattle();
        } else if (act === 'battle-finish') {
          this.finishBattle();
        }
      });
    });
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown, true);
    this.stopHazardLoop();
    if (this.bannerTimer !== null) window.clearTimeout(this.bannerTimer);
    if (this.enemyTurnTimer !== null) window.clearTimeout(this.enemyTurnTimer);
    if (this.flashTimer !== null) window.clearTimeout(this.flashTimer);
    if (this.dmgFlashTimer !== null) window.clearTimeout(this.dmgFlashTimer);
    this.updateInputBlocked(false);
    this.rootEl.remove();
  }
}
