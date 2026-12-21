import {
  AEON_BOOK,
  BW43_PALETTE,
  COMMODITIES,
  GOODS,
  MJ_CONSUMABLE_ITEMS,
  MJ39_SCENES,
  MJ70_LESSONS,
  MJ70_NAMES,
  MJ73_LAMP_NAMES,
  MJ73_ORDER,
  MJ73_WEIGHT_NAMES,
  MJ77_TALES,
  MJ78_LANDSCAPES,
  MJ79_INTERIORS,
  MJ65_CAPTURE_NAMES,
  MJ65_REFLECTION_SITES,
  REGIONS,
  REGION_STYLES,
  RR_CAST,
  RR_MASKS,
  VESPERA_COUNTERS,
  VESPERA_OFFERS,
  advanceRoadTime,
  applyVesperaHaggleStep,
  attemptMercyRelease,
  buildNpcDialogue,
  buyCommodity,
  buySupply,
  buybackGear,
  bw68Edges,
  bw68Precision,
  bwTransformVertex,
  captureNearbyCreature,
  claimMj39ContractReward,
  consignGear,
  craftOrUpgradeConsumableItem,
  craftOrUpgradeGear,
  type MjConsumableItemKind,
  createInitialMerchantsState,
  createMjCipherPuzzle,
  createSaveVaultBackup,
  equipGear,
  evalSignalworksOutput,
  evolvePersonalSpirit,
  exportSaveVaultJson,
  findBfsRoute,
  formatClockHHMM,
  generateMerchantsScene,
  getActiveSpiritInfo,
  getAtelierWorkshop,
  getBwProject,
  getFairyGuideLessonAndTrial,
  getFieldSteps,
  getForgeTarget,
  getForgeWorkshop,
  getInquiryGoal,
  getInquiryPrice,
  getMj39ContractStatus,
  getPhaseName,
  getPrimaryObjectiveCoord,
  getRequiredModelingTasks,
  getSceneTuple,
  getStoryJournalSummary,
  getStudioTier,
  getToneAt,
  getTradeQuote,
  getTradeRank,
  interactWithObject,
  liftOrThrowProp,
  normalizeMerchantsState,
  parseImportVaultJson,
  performPlayerAttack,
  pushBlockIfNear,
  putDownProp,
  rollRoadWeather,
  sellCommodity,
  stepBwProjectAction,
  stepForgeCycleAction,
  stepInquiryAction,
  stepMjCipherPuzzle,
  stepSignalworksAction,
  stepTimedChallengeKey,
  summonActiveAeon,
  tickCanonCurse,
  tickDiveAndExploration,
  tickMerchantsEnemies,
  tickThrownProjectile,
  tickTimedChallenge,
  toggleDive,
  toggleVeilForm,
  totalCargoCount,
  triggerBlastCharge,
  triggerGuideRescueOrAbility,
  usePotionOrKit,
  type ActiveMjPuzzle,
  type GearSlot,
  type GeneratedSceneMap,
  type MerchantsNpcDialogue,
  type MerchantsState,
  type SaveBackupSlot,
  type SceneKind,
  type ThrownPropProjectile,
  type WorkshopKind,
} from './merchantsJourneyEngine';
import {
  MerchantsJourneyAudio,
  MJ76_REGIONAL_MOTIFS,
} from './merchantsJourneyAudio';
import type { MerchantsSyncSnapshot } from './merchantsJourneyUnifiedMesh';
import type { UnifiedDistrictId } from './unifiedMinecraftWorld';

export type MerchantsModalKind =
  | null
  | 'trade'
  | 'acts'
  | 'atelier'
  | 'forge'
  | 'signalworks'
  | 'inquiry'
  | 'gear'
  | 'journal'
  | 'vault'
  | 'vespera'
  | 'puzzle'
  | 'ending';

export interface MerchantsOverlayCallbacks {
  onTeleportLocal: (lx: number, lz: number, yaw?: number) => void;
  onSyncChanged: (snap: MerchantsSyncSnapshot) => void;
  onInputBlockedChanged: (blocked: boolean) => void;
  onStatusMessage?: (msg: string) => void;
  onOpenInBlenderXR?: (kind: WorkshopKind) => void;
  onNavigateDistrict?: (district: UnifiedDistrictId) => void;
}

const SAVE_STORAGE_KEY = 'mj_r82_unified_save_v1';
const BACKUP_STORAGE_KEY = 'mj_r82_unified_backups_v1';
const AUDIO_STORAGE_KEY = 'mj_r82_audio_v1';

function esc(s: string | number): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class MerchantsJourneyOverlay {
  private readonly host: HTMLElement;
  private readonly callbacks: MerchantsOverlayCallbacks;
  public state: MerchantsState;
  public scene: GeneratedSceneMap;
  private backups: SaveBackupSlot[] = [];

  private rootEl: HTMLElement;
  private toneEl!: HTMLElement;
  private weatherCanvas!: HTMLCanvasElement;
  private minimapCanvas: HTMLCanvasElement | null = null;
  private bwCanvas: HTMLCanvasElement | null = null;

  private inDistrict = false;
  private workspaceActive = true;
  private playerX = 18.5;
  private playerZ = 30.5;
  private playerYaw = 0;

  private activeModal: MerchantsModalKind = null;
  private selectedRegionTab = 0;
  private journalTab: 'aeons' | 'masks' | 'cast' | 'pilgrimage' | 'atlas' | 'story' | 'captures' | 'guide' = 'aeons';
  private activeDialogue: MerchantsNpcDialogue | null = null;
  private activePuzzle: ActiveMjPuzzle | null = null;
  private puzzleStatus = '';
  private bwCmdFilter = '';
  private focusId: string | null = null;
  private bannerText = '';
  private bannerUntil = 0;
  private vaultNotice = '';
  private inputBlocked = false;
  private guarding = false;
  private autoWalk = false;
  private thrownProjectile: ThrownPropProjectile | null = null;
  private lastFootstepAt = 0;

  private routePath: Array<{ x: number; z: number }> = [];
  private lastRouteAt = 0;
  private lastTickAt = performance.now();
  private lastPersistAt = 0;
  private lastWeatherDrawAt = 0;
  private animRafId: number | null = null;
  private weatherParticles: Array<{ x: number; y: number; vx: number; vy: number; len: number }> = [];
  private bwOrbitDragging = false;
  private bwLastMouse = { x: 0, y: 0 };
  public audio = new MerchantsJourneyAudio();

  constructor(host: HTMLElement, callbacks: MerchantsOverlayCallbacks) {
    this.host = host;
    this.callbacks = callbacks;
    this.state = this.loadState();
    this.backups = this.loadBackups();
    this.loadAudioPrefs();
    this.selectedRegionTab = this.state.chapter;
    this.scene = generateMerchantsScene(this.state);
    this.playerX = this.scene.spawn.x;
    this.playerZ = this.scene.spawn.z;

    this.rootEl = document.createElement('div');
    this.rootEl.className = 'mj-app mj-integrated-overlay';
    this.rootEl.hidden = true;
    this.host.innerHTML = '';
    this.host.appendChild(this.rootEl);

    this.toneEl = document.createElement('div');
    this.toneEl.className = 'mj-tone-wash';
    this.weatherCanvas = document.createElement('canvas');
    this.weatherCanvas.className = 'mj-weather-canvas';
    this.weatherCanvas.width = 480;
    this.weatherCanvas.height = 270;
    this.initWeatherParticles();

    window.addEventListener('keydown', this.onKeyDown, true);
    window.addEventListener('keyup', this.onKeyUp, true);
    this.rebuildRoute();
    this.render();
    this.emitSync();
    this.startLoop();
  }

  private loadState(): MerchantsState {
    try {
      const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
      if (raw) return normalizeMerchantsState(JSON.parse(raw));
    } catch {
      // Ignore storage failures
    }
    return createInitialMerchantsState();
  }

  private loadBackups(): SaveBackupSlot[] {
    try {
      const raw = window.localStorage.getItem(BACKUP_STORAGE_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) return arr.slice(0, 3);
      }
    } catch {
      // Ignore
    }
    return [];
  }

  private loadAudioPrefs(): void {
    try {
      const raw = window.localStorage.getItem(AUDIO_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        this.audio.setPrefs({
          musicOn: parsed.musicOn !== false,
          sfxOn: parsed.sfxOn !== false && !this.state.comfort.muted,
          volume: typeof parsed.volume === 'number' ? parsed.volume : 0.72,
        });
        return;
      }
    } catch {
      // Ignore
    }
    this.audio.setPrefs({ musicOn: true, sfxOn: !this.state.comfort.muted, volume: 0.72 });
  }

  private persistState(force = false): void {
    const now = performance.now();
    if (!force && now - this.lastPersistAt < 4000) return;
    this.lastPersistAt = now;
    try {
      window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(this.state));
      window.localStorage.setItem(BACKUP_STORAGE_KEY, JSON.stringify(this.backups.slice(0, 3)));
      window.localStorage.setItem(AUDIO_STORAGE_KEY, JSON.stringify(this.audio.getPrefs()));
    } catch {
      // Ignore storage quota issues
    }
  }

  private initWeatherParticles(): void {
    this.weatherParticles = Array.from({ length: 65 }, (_, i) => ({
      x: ((i * 73) % 480),
      y: ((i * 137) % 270),
      vx: -0.9 - (i % 4) * 0.35,
      vy: 3.4 + (i % 5) * 0.7,
      len: 7 + (i % 6),
    }));
  }

  private playTone(freq: number, dur = 0.08): void {
    if (this.state.comfort.muted) return;
    this.audio.playTone(freq, dur);
  }

  public isModalOpen(): boolean {
    return this.activeModal !== null || this.activeDialogue !== null;
  }

  private updateInputBlocked(blocked: boolean): void {
    const next = this.inDistrict && this.workspaceActive && blocked;
    if (next !== this.inputBlocked) {
      this.inputBlocked = next;
      this.callbacks.onInputBlockedChanged(next);
    }
  }

  public setWorkspaceActive(active: boolean): void {
    this.workspaceActive = active;
    this.updateInputBlocked(active && this.isModalOpen());
  }

  public setInDistrict(inside: boolean): void {
    if (this.inDistrict === inside) return;
    this.inDistrict = inside;
    this.rootEl.hidden = !inside;
    this.updateInputBlocked(inside && this.isModalOpen());
    if (inside) {
      this.lastTickAt = performance.now();
      this.emitSync();
      this.render();
    }
  }

  public updatePlayerLocal(lx: number, lz: number, yaw: number): void {
    const movedDist = Math.hypot(lx - this.playerX, lz - this.playerZ);
    this.playerX = lx;
    this.playerZ = lz;
    this.playerYaw = yaw;
    if (Math.abs(lx - 18.5) + Math.abs(lz - 30.5) > 2 && this.state.chapter === 0 && !this.state.training.moved) {
      this.state.training.moved = 1;
    }
    if (movedDist > 0.04) {
      const pushRes = pushBlockIfNear(this.state, this.scene, lx, lz, false);
      if (pushRes.pushed) {
        this.audio.playFx('puzzle');
        this.emitSync();
        this.showBanner(pushRes.msg);
        this.render();
      }
      const now = performance.now();
      if (now - this.lastFootstepAt > 380) {
        this.lastFootstepAt = now;
        const inShallow = this.scene.shallows.some((sh) => Math.hypot(sh.x - lx, sh.z - lz) < 1.3);
        this.audio.playFx(inShallow ? 'splash' : 'step');
      }
    }
    this.drawMinimap();
  }

  public syncFromExternalWorkshopEdit(): void {
    this.rebuildRoute();
    this.emitSync();
    this.persistState(true);
    this.render();
  }

  public getSyncSnapshot(): MerchantsSyncSnapshot {
    const aw = getAtelierWorkshop(this.state);
    const fw = getForgeWorkshop(this.state);
    const sp = getActiveSpiritInfo(this.state);
    const focusObj = this.findNearestTarget()?.obj;
    return {
      scene: this.scene,
      chapter: this.state.chapter,
      kind: this.state.kind,
      site: this.state.site,
      atelierProfile: [...aw.profile],
      atelierMat: aw.material,
      forgeProfile: [...fw.profile],
      forgeMat: fw.material,
      forgeStage: fw.forgeStage,
      spiritPhase: sp.phase,
      spiritColor: sp.color,
      spiritName: sp.name,
      spiritStage: this.state.story.mj50.stage,
      aeonActiveIdx: this.state.aeons.active,
      veilForm: this.state.canon.form === 'veil',
      focusPos: focusObj ? { x: focusObj.x, z: focusObj.z } : null,
      lockedEnemyId: this.focusId,
      diving: this.state.story.diving,
      breath: this.state.story.breath,
      carryingProp: this.state.carryingProp,
      thrownProp: this.thrownProjectile
        ? { x: this.thrownProjectile.x, y: this.thrownProjectile.y, z: this.thrownProjectile.z, kind: this.thrownProjectile.kind }
        : null,
      canonStage: this.state.canon.stage,
      routePath: this.routePath,
      playerLocalX: this.playerX,
      playerLocalZ: this.playerZ,
    };
  }

  public getSummarySnapshot() {
    const tup = getSceneTuple(this.state.chapter, this.state.kind, this.state.site);
    const steps = getFieldSteps(this.state);
    const done = steps.filter((s) => s.done).length;
    return {
      inDistrict: this.inDistrict,
      sceneName: tup[0],
      chapter: this.state.chapter,
      kind: this.state.kind,
      site: this.state.site,
      gold: this.state.gold,
      hp: this.state.hp,
      maxHp: this.state.maxHp,
      reputation: this.state.mj39Reputation,
      rank: getTradeRank(this.state.mj39Reputation),
      cargoCount: totalCargoCount(this.state),
      capacity: this.state.capacity,
      clock: `${formatClockHHMM(this.state.roadTime.hour)} ${getPhaseName(this.state.roadTime.hour)}`,
      weather: this.state.roadTime.weather,
      trialProgress: `${done}/${steps.length}`,
      aeonsUnlocked: this.state.aeons.unlocked.filter(Boolean).length,
      modal: this.activeModal,
    };
  }

  private emitSync(): void {
    this.callbacks.onSyncChanged(this.getSyncSnapshot());
  }

  private showBanner(msg: string, ms = 4200): void {
    this.bannerText = msg;
    this.bannerUntil = performance.now() + ms;
    this.callbacks.onStatusMessage?.(msg);
    this.renderBannerOnly();
  }

  private rebuildRoute(): void {
    const obj = getPrimaryObjectiveCoord(this.state, this.scene);
    if (!obj) {
      this.routePath = [];
      return;
    }
    this.routePath = findBfsRoute(this.scene.walls, this.playerX, this.playerZ, obj.x, obj.z);
  }

  private switchScene(chapter: number, kind: SceneKind, site: number, msg?: string): void {
    this.state.chapter = Math.max(0, Math.min(11, chapter));
    this.state.kind = kind;
    this.state.site = Math.max(0, Math.min(1, site));
    this.state.found[`${this.state.chapter}:${kind}:${this.state.site}`] = true;
    this.scene = generateMerchantsScene(this.state);
    this.playerX = this.scene.spawn.x;
    this.playerZ = this.scene.spawn.z;
    this.callbacks.onTeleportLocal(this.scene.spawn.x, this.scene.spawn.z, 0);
    this.rebuildRoute();
    this.emitSync();
    if (msg) this.showBanner(msg);
    this.persistState(true);
    this.render();
  }

  public reset(): void {
    this.state = createInitialMerchantsState();
    this.selectedRegionTab = 0;
    this.activeModal = null;
    this.activeDialogue = null;
    this.scene = generateMerchantsScene(this.state);
    this.callbacks.onTeleportLocal(this.scene.spawn.x, this.scene.spawn.z, 0);
    this.rebuildRoute();
    this.emitSync();
    this.persistState(true);
    this.updateInputBlocked(false);
    this.showBanner("Merchant's Journey reset to Willowmere arrival.");
    this.render();
  }

  public openModal(modal: MerchantsModalKind): void {
    this.activeDialogue = null;
    this.activeModal = modal;
    if (modal === 'acts') this.selectedRegionTab = this.state.chapter;
    this.updateInputBlocked(this.isModalOpen());
    this.render();
  }

  public closeModals(): void {
    this.activeModal = null;
    this.activeDialogue = null;
    this.updateInputBlocked(false);
    this.render();
  }

  private findNearestTarget(): { kind: 'obj' | 'npc' | 'enemy'; id: string; label: string; dist: number; obj?: { x: number; z: number } } | null {
    let best: { kind: 'obj' | 'npc' | 'enemy'; id: string; label: string; dist: number; obj?: { x: number; z: number } } | null = null;
    for (const o of this.scene.objects) {
      const d = Math.hypot(o.x - this.playerX, o.z - this.playerZ);
      if (d <= 3.1 && (!best || d < best.dist)) {
        best = { kind: 'obj', id: o.id, label: o.label, dist: d, obj: { x: o.x, z: o.z } };
      }
    }
    for (const n of this.scene.npcs) {
      const d = Math.hypot(n.x - this.playerX, n.z - this.playerZ);
      if (d <= 3.1 && (!best || d < best.dist)) {
        best = { kind: 'npc', id: `npc:${n.id}`, label: `Speak with ${n.name} (E)`, dist: d, obj: { x: n.x, z: n.z } };
      }
    }
    for (const e of this.scene.enemies) {
      if (e.hp <= 0) continue;
      const d = Math.hypot(e.x - this.playerX, e.z - this.playerZ);
      if ((this.focusId === e.id && d <= 9.5) || (d <= 4.5 && !best)) {
        best = { kind: 'enemy', id: e.id, label: `${e.name} · ${e.hp}/${e.maxHp} HP (Space / F)`, dist: d, obj: { x: e.x, z: e.z } };
      }
    }
    return best;
  }

  public handleInteractById(rawId: string): void {
    this.audio.unlock();
    if (rawId.startsWith('npc:')) {
      const npcId = rawId.slice(4);
      const npc = this.scene.npcs.find((n) => n.id === npcId);
      if (npc) {
        if (npc.role === 'vespera') {
          this.openModal('vespera');
          this.audio.playFx('dialogue');
          return;
        }
        this.activeDialogue = buildNpcDialogue(this.state, npc);
        this.updateInputBlocked(true);
        this.audio.playFx('dialogue');
        this.rebuildRoute();
        this.emitSync();
        this.render();
      }
      return;
    }

    const obj = this.scene.objects.find((o) => o.id === rawId);
    if (!obj) {
      if (rawId.startsWith('enemy:')) {
        this.handleAttackEnemy(rawId.slice(6));
      }
      return;
    }

    const sp = this.state.progress[this.scene.id] || {};
    if (
      (obj.type === 'seal' && sp.plate && !sp.seal) ||
      (obj.type === 'glyph' && sp.amber && sp.azure && !sp.glyph) ||
      (obj.type === 'recordAnchor' && sp.boss && sp.seal && !sp.anchorRestored)
    ) {
      this.activePuzzle = createMjCipherPuzzle(this.state, obj);
      this.puzzleStatus = '';
      this.openModal('puzzle');
      this.audio.playFx('dialogue');
      return;
    }

    const res = interactWithObject(this.state, this.scene, obj);
    this.audio.playObjectSound(obj.type);
    if (res.kind === 'open_panel' && res.panel) {
      if (res.panel.startsWith('cross_realm:')) {
        this.closeModals();
        this.showBanner(`${res.msg} Walk North along the South Trade Highway to reach the MC Overworld.`);
        return;
      }
      if (res.panel === 'waygate') this.openModal('acts');
      else this.openModal(res.panel as MerchantsModalKind);
      this.showBanner(res.msg);
      return;
    }
    if (res.kind === 'scene_change') {
      this.autoWalk = false;
      this.switchScene(this.state.chapter, this.state.kind, this.state.site, res.msg);
      return;
    }
    if (this.state.story.mj64.done && !this.state.story.mj64.endingSeen) {
      this.state.story.mj64.endingSeen = true;
      this.openModal('ending');
      this.audio.playFx('victory');
    }
    this.rebuildRoute();
    this.emitSync();
    this.persistState();
    this.showBanner(res.msg);
    this.render();
  }

  public handleAttackEnemy(enemyId?: string, bow = false): void {
    this.audio.unlock();
    if (enemyId) this.focusId = enemyId;
    const outcome = performPlayerAttack(this.state, this.scene, this.playerX, this.playerZ, this.playerYaw, bow);
    this.audio.playFx(bow ? 'bow' : 'sword');
    if (outcome.hit) this.audio.playFx(outcome.defeated ? 'victory' : 'hit');
    this.rebuildRoute();
    this.emitSync();
    this.persistState();
    this.showBanner(outcome.msg);
    this.render();
  }

  private onKeyUp = (e: KeyboardEvent): void => {
    if (e.key === 'Shift' || e.code === 'ShiftLeft') this.guarding = false;
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (!this.inDistrict || !this.workspaceActive) return;
    this.audio.unlock();
    const tag = (document.activeElement?.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
      if (e.key === 'Escape') {
        this.closeModals();
        e.preventDefault();
      }
      return;
    }

    if (e.key === 'F9') {
      e.preventDefault();
      e.stopPropagation();
      this.openModal(this.activeModal === 'vault' ? null : 'vault');
      return;
    }

    if (e.key === 'Escape') {
      if (this.isModalOpen()) {
        e.preventDefault();
        e.stopPropagation();
        this.closeModals();
      }
      return;
    }

    if (this.isModalOpen()) return;

    const k = e.key.toLowerCase();

    if (e.altKey && k === 'a') {
      e.preventDefault();
      this.autoWalk = !this.autoWalk;
      if (this.autoWalk) this.rebuildRoute();
      this.showBanner(this.autoWalk ? 'Auto-Walk toward next objective engaged [Alt+A].' : 'Auto-Walk disengaged.');
      this.render();
      return;
    }

    if (this.state.story.challenge?.active && (k === 'a' || k === 'd' || k === 'w' || k === 'f')) {
      e.preventDefault();
      e.stopPropagation();
      const chRes = stepTimedChallengeKey(this.state.story, k);
      this.audio.playFx(chRes.completed ? 'victory' : chRes.hit ? 'switch' : 'warning');
      if (chRes.msg) this.showBanner(chRes.msg);
      this.persistState(true);
      this.render();
      return;
    }

    if (k === 'e' || k === 'enter') {
      const target = this.findNearestTarget();
      if (target) {
        e.preventDefault();
        if (target.kind === 'enemy') this.handleAttackEnemy(target.id, false);
        else this.handleInteractById(target.id);
      }
      return;
    }
    if (e.code === 'Space') {
      e.preventDefault();
      e.stopPropagation();
      this.handleAttackEnemy(this.focusId || undefined, false);
      return;
    }
    if (k === 'f') {
      e.preventDefault();
      this.handleAttackEnemy(this.focusId || undefined, true);
      return;
    }
    if (k === 'q') {
      e.preventDefault();
      const msg = summonActiveAeon(this.state, this.scene, this.playerX, this.playerZ);
      this.audio.playFx('aeon');
      this.emitSync();
      this.showBanner(msg);
      this.render();
      return;
    }
    if (k === 'v') {
      e.preventDefault();
      const msg = toggleVeilForm(this.state);
      this.audio.playFx('switch');
      this.emitSync();
      this.showBanner(msg);
      this.render();
      return;
    }
    if (k === 'x') {
      e.preventDefault();
      const msg = usePotionOrKit(this.state);
      this.audio.playFx('pickup');
      this.showBanner(msg);
      this.render();
      return;
    }
    if (k === 'c') {
      e.preventDefault();
      const rel = attemptMercyRelease(this.state);
      this.audio.playFx(rel.released ? 'victory' : 'warning');
      this.emitSync();
      this.showBanner(rel.msg);
      this.render();
      return;
    }
    if (k === 'r') {
      e.preventDefault();
      const rMsg = triggerGuideRescueOrAbility(this.state);
      this.audio.playFx('aeon');
      this.emitSync();
      this.showBanner(rMsg);
      this.render();
      return;
    }
    if (k === 'b') {
      e.preventDefault();
      const bRes = triggerBlastCharge(this.state, this.scene, this.playerX, this.playerZ);
      this.audio.playFx(bRes.ok ? 'blast' : 'warning');
      this.emitSync();
      this.persistState(true);
      this.showBanner(bRes.msg);
      this.render();
      return;
    }
    if (k === 'n') {
      e.preventDefault();
      const dMsg = toggleDive(this.state, this.scene, this.playerX, this.playerZ);
      this.audio.playFx('dive');
      this.emitSync();
      this.showBanner(dMsg);
      this.render();
      return;
    }
    if (k === 'h') {
      e.preventDefault();
      const capRes = captureNearbyCreature(this.state, this.scene, this.playerX, this.playerZ);
      this.audio.playFx(capRes.ok ? 'pickup' : 'warning');
      this.emitSync();
      this.persistState(true);
      this.showBanner(capRes.msg);
      this.render();
      return;
    }
    if (k === 't') {
      e.preventDefault();
      const liftRes = liftOrThrowProp(this.state, this.scene, this.playerX, this.playerZ, this.playerYaw);
      if (liftRes.action === 'thrown' && liftRes.projectile) {
        this.thrownProjectile = liftRes.projectile;
        this.audio.playFx('hit');
      } else if (liftRes.action === 'lifted') {
        this.audio.playFx('switch');
      }
      this.emitSync();
      this.showBanner(liftRes.msg);
      this.render();
      return;
    }
    if (k === 'z') {
      e.preventDefault();
      const alive = this.scene.enemies.filter((mob) => mob.hp > 0);
      if (alive.length > 0) {
        const idx = alive.findIndex((m) => m.id === this.focusId);
        const next = alive[(idx + 1) % alive.length];
        this.focusId = next.id;
        this.audio.playFx('lock');
        this.showBanner(`Targeted: ${next.name} (${next.hp}/${next.maxHp} HP)`);
        this.emitSync();
        this.render();
      } else if (this.focusId) {
        this.focusId = null;
        this.audio.playFx('unlock');
        this.emitSync();
        this.render();
      }
      return;
    }
    if (k === 'm') {
      e.preventDefault();
      this.openModal('acts');
      return;
    }
    if (k === 'j') {
      e.preventDefault();
      if (this.state.carryingProp) {
        const putMsg = putDownProp(this.state, this.scene, this.playerX, this.playerZ, this.playerYaw);
        this.audio.playFx('switch');
        this.emitSync();
        this.showBanner(putMsg);
        this.render();
      } else {
        this.openModal('journal');
      }
      return;
    }
    if (k === 'g') {
      e.preventDefault();
      this.openModal('gear');
      return;
    }
    if (e.key === 'Shift') {
      this.guarding = true;
    }
  };

  private startLoop(): void {
    const step = (now: number) => {
      if (!document.body.contains(this.rootEl)) return;
      const dt = Math.min(0.1, (now - this.lastTickAt) / 1000);
      this.lastTickAt = now;

      if (this.inDistrict && this.workspaceActive) {
        const rtAdv = advanceRoadTime(this.state, dt);
        if (rtAdv.weatherMsg) this.showBanner(rtAdv.weatherMsg);
        else if (rtAdv.whisper) this.showBanner(rtAdv.whisper, 5500);
        this.updateAtmosphereVisuals(now);

        const curseRes = tickCanonCurse(this.state, Date.now());
        if (curseRes.stageChanged && curseRes.msg) {
          this.audio.playFx('warning');
          this.showBanner(curseRes.msg, 5000);
          this.emitSync();
          this.render();
        }

        const completedCount = Object.values(this.state.progress).filter((p) => p.complete).length;
        const evo = evolvePersonalSpirit(this.state.story, completedCount);
        if (evo.evolved) {
          this.audio.playFx('aeon');
          this.showBanner(`Personal Spirit evolved to ${evo.stageName}!`);
        }

        const bossAlive = this.scene.enemies.some((e) => e.hp > 0 && e.boss);
        const nearMarket = this.scene.objects.some(
          (o) => (o.type === 'market' || o.type === 'broker') && Math.hypot(o.x - this.playerX, o.z - this.playerZ) < 9
        );
        const nearShelter = this.scene.objects.some(
          (o) =>
            (o.type === 'mj79Interior' || o.type === 'mj57Fount' || o.type === 'guild' || o.type === 'mentor') &&
            Math.hypot(o.x - this.playerX, o.z - this.playerZ) < 9
        );
        this.audio.tickSoundtrack(now, {
          chapter: this.state.chapter,
          kind: this.state.kind,
          site: this.state.site,
          modal: this.activeModal,
          hasActiveBoss: bossAlive,
          nearMarket,
          nearShelter,
        });

        if (!this.isModalOpen()) {
          if (this.state.story.challenge?.active) {
            const chTick = tickTimedChallenge(this.state.story, dt);
            if (chTick.expired && chTick.msg) {
              this.audio.playFx('warning');
              this.showBanner(chTick.msg);
              this.render();
            }
          }

          const diveRes = tickDiveAndExploration(this.state, this.scene, this.playerX, this.playerZ, dt);
          if (diveRes.msg) {
            this.audio.playFx(diveRes.surfaced ? 'splash' : 'pickup');
            this.emitSync();
            this.showBanner(diveRes.msg);
            this.render();
          }

          if (this.thrownProjectile) {
            const projRes = tickThrownProjectile(this.state, this.scene, this.thrownProjectile, dt);
            if (projRes.finished) {
              this.thrownProjectile = null;
              this.audio.playFx(projRes.hitEnemy ? 'hit' : 'rubble');
              if (projRes.msg) this.showBanner(projRes.msg);
              this.emitSync();
              this.render();
            } else {
              this.emitSync();
            }
          }

          if (this.autoWalk && this.routePath.length > 0) {
            const nextPt = this.routePath.find((pt) => Math.hypot(pt.x - this.playerX, pt.z - this.playerZ) > 0.45) || this.routePath[0];
            if (nextPt) {
              const dx = nextPt.x - this.playerX;
              const dz = nextPt.z - this.playerZ;
              const dist = Math.hypot(dx, dz);
              if (dist > 0.25) {
                const stepDist = Math.min(dist, 4.6 * dt);
                const nx = this.playerX + (dx / dist) * stepDist;
                const nz = this.playerZ + (dz / dist) * stepDist;
                const yaw = Math.atan2(dx, -dz);
                this.callbacks.onTeleportLocal(nx, nz, yaw);
                this.updatePlayerLocal(nx, nz, yaw);
              } else {
                this.routePath.shift();
              }
            }
            if (this.routePath.length === 0) {
              this.autoWalk = false;
              this.showBanner('Arrived at objective waypoint.');
              this.render();
            }
          }

          const mobRes = tickMerchantsEnemies(this.state, this.scene, this.playerX, this.playerZ, dt, Date.now(), this.guarding);
          if (mobRes.koRespawn) {
            this.autoWalk = false;
            this.callbacks.onTeleportLocal(this.scene.spawn.x, this.scene.spawn.z, 0);
            this.audio.playFx('wound');
            this.showBanner(mobRes.msg || 'Recovered at courtyard.');
            this.render();
          } else if (mobRes.playerDamaged > 0) {
            this.audio.playFx('wound');
            this.showBanner(mobRes.msg || 'Under attack!');
            this.renderHpOnly();
          }
          if (now - this.lastRouteAt > 450) {
            this.lastRouteAt = now;
            this.rebuildRoute();
            this.emitSync();
          }
        } else if (this.activeModal === 'atelier' || this.activeModal === 'forge') {
          const p = getBwProject(this.state, this.activeModal);
          if (p.playing) {
            p.frame = (p.frame + dt * 24) % 120;
            this.drawBlendwrightViewport(this.activeModal);
          }
        }
        this.persistState(false);
      }
      this.animRafId = window.requestAnimationFrame(step);
    };
    this.animRafId = window.requestAnimationFrame(step);
  }

  private updateAtmosphereVisuals(now: number): void {
    const tone = getToneAt(this.state.roadTime.hour, this.state.roadTime.weather);
    const strength = this.state.roadTime.toneStrength;
    const alpha = Math.max(0, Math.min(0.72, tone.a * strength * 0.72));
    this.toneEl.style.backgroundColor = `rgba(${Math.round(tone.c[0])}, ${Math.round(tone.c[1])}, ${Math.round(tone.c[2])}, ${alpha.toFixed(3)})`;

    const w = this.state.roadTime.weather;
    const reduced = this.state.comfort.reduceMotion === 'on';
    if (!this.state.roadTime.particlesEnabled || reduced || w === 'clear') {
      this.weatherCanvas.style.display = 'none';
      return;
    }
    this.weatherCanvas.style.display = 'block';
    if (now - this.lastWeatherDrawAt < 45) return;
    this.lastWeatherDrawAt = now;

    const ctx = this.weatherCanvas.getContext('2d');
    if (!ctx) return;
    const W = this.weatherCanvas.width;
    const H = this.weatherCanvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle =
      w === 'snow' ? 'rgba(235, 245, 255, 0.7)' : w === 'sandstorm' ? 'rgba(235, 195, 130, 0.45)' : 'rgba(180, 215, 255, 0.55)';
    ctx.lineWidth = w === 'snow' ? 2 : 1.2;
    const speedMul = w === 'storm' ? 1.8 : w === 'sandstorm' ? 1.5 : w === 'snow' ? 0.55 : 1.0;

    ctx.beginPath();
    for (const pt of this.weatherParticles) {
      pt.x = (pt.x + pt.vx * speedMul * (w === 'sandstorm' ? 4 : 1) + W) % W;
      pt.y = (pt.y + pt.vy * speedMul + H) % H;
      ctx.moveTo(pt.x, pt.y);
      ctx.lineTo(pt.x + pt.vx * (w === 'sandstorm' ? 8 : 2), pt.y + (w === 'snow' ? 2 : pt.len));
    }
    ctx.stroke();
  }

  private renderBannerOnly(): void {
    const b = this.rootEl.querySelector('.mj-banner') as HTMLElement | null;
    if (b) {
      const show = this.bannerText && performance.now() < this.bannerUntil;
      b.hidden = !show;
      b.textContent = this.bannerText;
    }
  }

  private renderHpOnly(): void {
    const hpText = this.rootEl.querySelector('.mj-hp-val');
    const hpFill = this.rootEl.querySelector('.mj-hp-fill') as HTMLElement | null;
    if (hpText) hpText.textContent = `${this.state.hp}/${this.state.maxHp}`;
    if (hpFill) hpFill.style.width = `${Math.max(0, Math.min(100, (this.state.hp / this.state.maxHp) * 100))}%`;
  }

  private drawMinimap(): void {
    const canvas = this.minimapCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const N = this.scene.width;
    const s = canvas.width / N;
    const ls = MJ78_LANDSCAPES[this.state.chapter] || MJ78_LANDSCAPES[0];

    ctx.fillStyle = this.state.kind === 'world' ? ls.floorHex : '#292233';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = this.state.kind === 'world' ? ls.wallHex : '#5d506e';
    for (let z = 0; z < N; z++) {
      for (let x = 0; x < N; x++) {
        if (this.scene.walls[z * N + x]) {
          ctx.fillRect(x * s, z * s, Math.ceil(s), Math.ceil(s));
        }
      }
    }

    // BFS Route dots
    ctx.fillStyle = '#f5cb62';
    for (const pt of this.routePath) {
      ctx.fillRect(pt.x * s - 1, pt.z * s - 1, 2.2, 2.2);
    }

    // Interactive stations
    for (const o of this.scene.objects) {
      ctx.fillStyle =
        o.type === 'market' || o.type === 'broker'
          ? '#6ee7b7'
          : o.type.includes('Workshop')
          ? '#60a5fa'
          : o.type.includes('Forge')
          ? '#fb923c'
          : '#facc15';
      ctx.fillRect(o.x * s - 2, o.z * s - 2, 4, 4);
    }

    // Enemies
    ctx.fillStyle = '#f43f5e';
    for (const e of this.scene.enemies) {
      if (e.hp > 0) ctx.fillRect(e.x * s - 2, e.z * s - 2, 4, 4);
    }

    // Player marker
    const px = this.playerX * s;
    const pz = this.playerZ * s;
    ctx.save();
    ctx.translate(px, pz);
    ctx.rotate(this.playerYaw);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -4.5);
    ctx.lineTo(3.2, 3.5);
    ctx.lineTo(-3.2, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawBlendwrightViewport(kind: WorkshopKind): void {
    const canvas = this.bwCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const p = getBwProject(this.state, kind);
    const W = canvas.width;
    const H = canvas.height;

    ctx.fillStyle = '#12151f';
    ctx.fillRect(0, 0, W, H);

    const { az, el, dist, at, ortho } = p.orbit;
    const cosAz = Math.cos(az);
    const sinAz = Math.sin(az);
    const cosEl = Math.cos(el);
    const sinEl = Math.sin(el);
    const camDist = Math.max(2.5, dist);

    const project = (pt: [number, number, number]): { sx: number; sy: number; depth: number } => {
      const rx = pt[0] - at[0];
      const ry = pt[1] - at[1];
      const rz = pt[2] - at[2];
      const x1 = rx * cosAz - rz * sinAz;
      const z1 = rx * sinAz + rz * cosAz;
      const y2 = ry * cosEl - z1 * sinEl;
      const z2 = ry * sinEl + z1 * cosEl;
      const factor = ortho ? 44 : (280 / Math.max(0.6, camDist - z2));
      return {
        sx: W * 0.5 + x1 * factor,
        sy: H * 0.52 - y2 * factor,
        depth: z2,
      };
    };

    // Floor Grid
    if (p.grid) {
      ctx.strokeStyle = 'rgba(130, 150, 190, 0.18)';
      ctx.lineWidth = 1;
      for (let g = -4; g <= 4; g++) {
        const a = project([g, -0.8, -4]);
        const b = project([g, -0.8, 4]);
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.stroke();

        const c = project([-4, -0.8, g]);
        const d = project([4, -0.8, g]);
        ctx.beginPath();
        ctx.moveTo(c.sx, c.sy);
        ctx.lineTo(d.sx, d.sy);
        ctx.stroke();
      }
    }

    // Painter's algorithm sorted faces across all visible mesh objects
    const polys: Array<{ pts: Array<{ sx: number; sy: number }>; depth: number; fill: string; selectedObj: boolean }> = [];
    p.objects.forEach((obj, objIdx) => {
      if (!obj.visible) return;
      const baseHex = BW43_PALETTE[obj.mat] || '#bf8747';
      const verts = obj.mesh.v.map((v) => bwTransformVertex(obj, v, p.frame));
      const proj = verts.map((vt) => project(vt));
      for (const f of obj.mesh.f) {
        const p0 = proj[f[0]];
        const p1 = proj[f[1]];
        const p2 = proj[f[2]];
        if (!p0 || !p1 || !p2) continue;
        // Backface cull in 2D screen space when solid
        const cross = (p1.sx - p0.sx) * (p2.sy - p0.sy) - (p1.sy - p0.sy) * (p2.sx - p0.sx);
        if (p.shading === 'solid' && cross > 0) continue;
        const avgD = (p0.depth + p1.depth + p2.depth) / 3;
        polys.push({ pts: [p0, p1, p2], depth: avgD, fill: baseHex, selectedObj: objIdx === p.selected });
      }
    });

    polys.sort((a, b) => a.depth - b.depth);
    for (const poly of polys) {
      ctx.beginPath();
      ctx.moveTo(poly.pts[0].sx, poly.pts[0].sy);
      ctx.lineTo(poly.pts[1].sx, poly.pts[1].sy);
      ctx.lineTo(poly.pts[2].sx, poly.pts[2].sy);
      ctx.closePath();
      if (p.shading === 'solid') {
        ctx.fillStyle = poly.fill;
        ctx.fill();
        ctx.strokeStyle = poly.selectedObj ? 'rgba(255, 224, 130, 0.45)' : 'rgba(15, 20, 32, 0.35)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      } else {
        ctx.strokeStyle = poly.selectedObj ? '#f6d27a' : poly.fill;
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
    }

    // Selected Vertex indicator in edit/sculpt mode
    const selObj = p.objects[p.selected];
    if (selObj && (p.mode === 'edit' || p.mode === 'sculpt')) {
      const vt = selObj.mesh.v[Math.min(p.vertex, selObj.mesh.v.length - 1)];
      if (vt) {
        const pt = project(bwTransformVertex(selObj, vt, p.frame));
        ctx.fillStyle = '#ff6b4a';
        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  public render(): void {
    const s = this.state;
    const tup = getSceneTuple(s.chapter, s.kind, s.site);
    const steps = getFieldSteps(s);
    const doneSteps = steps.filter((st) => st.done).length;
    const nextStep = steps.find((st) => !st.done);
    const spirit = getActiveSpiritInfo(s);
    const guide = getFairyGuideLessonAndTrial(s);
    const contract = getMj39ContractStatus(s);
    const nearest = this.findNearestTarget();
    const bannerVisible = this.bannerText && performance.now() < this.bannerUntil;
    const hpPct = Math.max(0, Math.min(100, (s.hp / s.maxHp) * 100));
    const stamPct = Math.max(0, Math.min(100, s.stamina));

    const motif = MJ76_REGIONAL_MOTIFS[s.chapter] || MJ76_REGIONAL_MOTIFS[0];
    const audioPrefs = this.audio.getPrefs();
    const challenge = s.story.challenge;
    const canonAlert = ['unconscious', 'dragging', 'chained'].includes(s.canon.stage);

    let html = `
      <div class="mj-hud-card">
        <div class="mj-hud-head">
          <div>
            <div class="mj-scene-name">${esc(tup[0])}</div>
            <div class="mj-scene-sub">${esc(REGIONS[s.chapter])} &middot; ${s.kind.toUpperCase()} (${s.chapter + 1}/12) &middot; ${esc(motif.label)}</div>
          </div>
          <button type="button" class="mj-time-chip" data-mj-open="vault" title="Comfort, Audio &amp; Save Vault (F9)">
            ${esc(formatClockHHMM(s.roadTime.hour))} ${esc(getPhaseName(s.roadTime.hour))} &middot; ${esc(s.roadTime.weather)} ${audioPrefs.musicOn ? '♫' : '♪'} [F9]
          </button>
        </div>

        <div class="mj-bars-row">
          <div class="mj-bar-wrap"><span>HP</span><div class="mj-bar"><div class="mj-hp-fill" style="width:${hpPct}%"></div></div><strong class="mj-hp-val">${s.hp}/${s.maxHp}</strong></div>
          <div class="mj-bar-wrap"><span>STM</span><div class="mj-bar"><div class="mj-stam-fill" style="width:${stamPct}%"></div></div></div>
        </div>

        <div class="mj-stats-grid">
          <span class="mj-gold">${s.gold} Gold</span>
          <span>${esc(getTradeRank(s.mj39Reputation))} (${s.mj39Reputation} Rep)</span>
          <span>Cargo ${totalCargoCount(s)}/${s.capacity}</span>
          <span>Arr ${s.ammo} &middot; Pot ${s.potions} &middot; Chg ${s.mj67.charges}</span>
          <span>Mat O:${s.materials.ore} T:${s.materials.timber} H:${s.materials.hide} C:${s.materials.crystal}</span>
          <span>Aeon ${Math.round(s.aeons.charge)}% &middot; ${s.canon.form === 'veil' ? 'Veil' : 'Human'}</span>
        </div>

        <div class="mj-trials-strip">
          <div class="mj-trials-head">
            <span style="color:${esc(spirit.color)}">${esc(guide.lessonTitle)}</span>
            <strong>${doneSteps}/${steps.length} Trials (${guide.pct}%)</strong>
          </div>
          <div class="mj-bar" style="height:4px;margin:3px 0;"><div class="mj-stam-fill" style="width:${guide.pct}%;background:#38bdf8;"></div></div>
          <div class="mj-trials-next">${nextStep ? esc(`${nextStep.name} — ${nextStep.how}`) : esc(guide.lessonAdvice)}</div>
        </div>

        <div class="mj-trials-strip" style="margin-top:4px;display:flex;align-items:center;justify-content:space-between;gap:6px;">
          <div style="font-size:10.5px;">
            <strong>Commission:</strong> ${esc(contract.contractTitle)} (${contract.collected}/${contract.required} ${esc(contract.cargoItem)})
          </div>
          <button type="button" class="mj-btn small ${contract.eligible && !contract.claimed ? 'primary' : ''}" id="mj-claim-contract" ${contract.eligible && !contract.claimed ? '' : 'disabled'}>
            ${contract.claimed ? 'Paid ✓' : contract.eligible ? `Claim +${contract.goldReward}g` : 'In Progress'}
          </button>
        </div>

        <div class="mj-chip-row" style="margin-top:5px;font-size:10.5px;opacity:0.82;">
          <span>Walk North Trade Highway &rarr; MC Hub &middot; Classic RR &amp; Relic v56</span>
        </div>
      </div>

      <div class="mj-minimap-wrap">
        <canvas class="mj-minimap-canvas" width="148" height="148"></canvas>
        <div class="mj-minimap-caption">${nearest ? esc(nearest.label) : 'Golden path marks next objective'}</div>
      </div>

      ${challenge?.active ? `<div class="mj-challenge-pill">CHALLENGE (${esc(challenge.kind.toUpperCase())}): Press <kbd>${esc(challenge.promptKey.toUpperCase())}</kbd> &middot; ${challenge.score}/${challenge.target} &middot; ${challenge.remaining.toFixed(1)}s</div>` : ''}
      ${s.story.diving ? `<div class="mj-dive-pill">DIVING [N]: Breath ${s.story.breath.toFixed(1)}s / 18.0s <div class="mj-dive-bar"><div class="mj-dive-fill" style="width:${Math.max(0, Math.min(100, (s.story.breath / 18) * 100))}%"></div></div></div>` : ''}
      ${s.carryingProp ? `<div class="mj-carry-pill">Carrying <strong>${esc(s.carryingProp.kind.toUpperCase())}</strong> &middot; [T] Throw &middot; [J] Set Down</div>` : ''}
      ${canonAlert ? `<div class="mj-canon-pill">CURSE (${esc(s.canon.stage.toUpperCase())}): Press <kbd>E</kbd>x2, <kbd>R</kbd> Guide, or <kbd>C</kbd> Mercy Release</div>` : ''}
      ${this.autoWalk ? `<div class="mj-autowalk-pill">Auto-Walk Active [Alt+A to stop]</div>` : ''}

      <div class="mj-banner" ${bannerVisible ? '' : 'hidden'}>${esc(this.bannerText)}</div>
    `;

    if (nearest && !this.isModalOpen()) {
      html += `
        <button type="button" class="mj-interact-prompt" data-mj-interact="${esc(nearest.id)}">
          <kbd>${nearest.kind === 'enemy' ? 'Space' : 'E'}</kbd>
          <span>${esc(nearest.label)}</span>
        </button>
      `;
    }

    html += `
      <div class="mj-controls-bar">
        E Interact &middot; Space Sword &middot; F Bow &middot; Z Target &middot; Q Aeon &middot; V Veil &middot; X Potion &middot; R Guide &middot; C Mercy &middot; T Carry/Throw &middot; N Dive &middot; B Blast &middot; H Capture &middot; Alt+A Walk &middot; M Atlas &middot; J Journal &middot; G Gear &middot; F9 Vault
      </div>
    `;

    if (this.activeDialogue) {
      const d = this.activeDialogue;
      html += `
        <div class="mj-dialogue">
          <div class="mj-dlg-header">
            <svg class="mj-dlg-avatar-svg" viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">
              <rect x="1" y="1" width="38" height="38" rx="8" fill="#1b2236" stroke="${esc(d.color)}" stroke-width="2" />
              <polygon points="20,6 24,15 34,15 26,21 29,31 20,25 11,31 14,21 6,15 16,15" fill="none" stroke="${esc(d.color)}" stroke-width="1.5" />
              <circle cx="20" cy="20" r="5" fill="${esc(d.color)}" />
            </svg>
            <div>
              <div class="mj-dlg-speaker">${esc(d.speaker)}</div>
              <div class="mj-dlg-role">${esc(d.role)}</div>
            </div>
          </div>
          <p class="mj-dlg-text">${esc(d.text)}</p>
          <div class="mj-dlg-choices">
            ${d.choices.map((c, idx) => `<button type="button" class="mj-btn" data-mj-dlg="${idx}">${esc(c.label)}</button>`).join('')}
          </div>
        </div>
      `;
    }

    if (this.activeModal === 'trade') html += this.renderTradeModal();
    else if (this.activeModal === 'acts') html += this.renderActsModal();
    else if (this.activeModal === 'atelier' || this.activeModal === 'forge') html += this.renderBlendwrightModal(this.activeModal);
    else if (this.activeModal === 'signalworks') html += this.renderSignalworksModal();
    else if (this.activeModal === 'inquiry') html += this.renderInquiryModal();
    else if (this.activeModal === 'gear') html += this.renderGearModal();
    else if (this.activeModal === 'journal') html += this.renderJournalModal();
    else if (this.activeModal === 'vault') html += this.renderVaultModal();
    else if (this.activeModal === 'vespera') html += this.renderVesperaModal();
    else if (this.activeModal === 'puzzle') html += this.renderPuzzleModal();
    else if (this.activeModal === 'ending') html += this.renderEndingModal();

    this.rootEl.innerHTML = '';
    this.rootEl.appendChild(this.toneEl);
    this.rootEl.appendChild(this.weatherCanvas);
    const layer = document.createElement('div');
    layer.className = 'mj-ui-layer';
    layer.innerHTML = html;
    this.rootEl.appendChild(layer);

    this.minimapCanvas = this.rootEl.querySelector('.mj-minimap-canvas');
    this.bwCanvas = this.rootEl.querySelector('.mj-bw-canvas');
    this.drawMinimap();
    if (this.activeModal === 'atelier' || this.activeModal === 'forge') {
      this.drawBlendwrightViewport(this.activeModal);
    }
    this.bindUiEvents();
  }

  private renderTradeModal(): string {
    const s = this.state;
    return `
      <div class="mj-modal-backdrop">
        <div class="mj-modal">
          <div class="mj-modal-head">
            <h2>${esc(REGIONS[s.chapter])} Regional Market &amp; Brokerage</h2>
            <button type="button" class="mj-btn" data-mj-close>Close [Esc]</button>
          </div>
          <div class="mj-modal-sub">Gold: <strong>${s.gold}g</strong> &middot; Wagon: <strong>${totalCargoCount(s)}/${s.capacity}</strong> &middot; Charter Good here: <strong>${esc(GOODS[s.chapter])}</strong> (${s.delivered[s.chapter] ? 'Delivered' : '70g Bounty at Broker'})</div>
          <div class="mj-table-wrap">
            <table class="mj-table">
              <thead><tr><th>Commodity</th><th>Owned</th><th>Buy</th><th>Sell</th><th>Action</th></tr></thead>
              <tbody>
                ${COMMODITIES.map((c, idx) => {
                  const q = getTradeQuote(s, idx);
                  const own = s.cargo[idx] || 0;
                  return `<tr>
                    <td><strong>${esc(c.name)}</strong>${idx === s.chapter ? ' <span class="mj-tag">Regional</span>' : ''}</td>
                    <td>${own}</td>
                    <td>${q.buy}g</td>
                    <td>${q.sell}g</td>
                    <td class="mj-actions-cell">
                      <button type="button" class="mj-btn small" data-mj-buy-good="${idx}">Buy</button>
                      <button type="button" class="mj-btn small" data-mj-sell-good="${idx}" ${own < 1 ? 'disabled' : ''}>Sell</button>
                    </td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
          <h3>Caravan Supplies &amp; Workshop Materials</h3>
          <div class="mj-chip-row">
            <button type="button" class="mj-btn" data-mj-supply="potion">Potion (28g) [${s.potions}]</button>
            <button type="button" class="mj-btn" data-mj-supply="arrow">8 Arrows (18g) [${s.ammo}]</button>
            <button type="button" class="mj-btn" data-mj-supply="ore">Ore (9g) [${s.materials.ore}]</button>
            <button type="button" class="mj-btn" data-mj-supply="timber">Timber (6g) [${s.materials.timber}]</button>
            <button type="button" class="mj-btn" data-mj-supply="hide">Hide (6g) [${s.materials.hide}]</button>
            <button type="button" class="mj-btn" data-mj-supply="charge">Blast Charge (24g) [${s.mj67.charges}]</button>
          </div>
          ${
            s.consigned.length
              ? `<h3>Consignment Buyback</h3><div class="mj-chip-row">${s.consigned
                  .map((g) => `<button type="button" class="mj-btn" data-mj-buyback="${esc(g.id)}">Buy back ${esc(g.name)} (${Math.max(15, Math.round((g.power + g.rank * 8) * 1.6))}g)</button>`)
                  .join('')}</div>`
              : ''
          }
        </div>
      </div>
    `;
  }

  private renderActsModal(): string {
    const s = this.state;
    const ch = this.selectedRegionTab;
    const sites: Array<{ kind: SceneKind; site: number }> = [
      { kind: 'world', site: 0 },
      { kind: 'dungeon', site: 0 },
      { kind: 'dungeon', site: 1 },
      { kind: 'temple', site: 0 },
      { kind: 'temple', site: 1 },
    ];
    return `
      <div class="mj-modal-backdrop">
        <div class="mj-modal mj-modal-wide">
          <div class="mj-modal-head">
            <h2>60-Scene Wayfarer Atlas &amp; Fast Travel [M]</h2>
            <button type="button" class="mj-btn" data-mj-close>Close [Esc]</button>
          </div>
          <div class="mj-chip-row" style="margin-bottom:10px;font-size:11.5px;opacity:0.85;">
            <strong>Connected Overworld Roads:</strong> Walk North along the Trade Highway to reach the Overworld Spawn Hub, Classic Relic Roads, and Relic Roads v56.
          </div>
          <div class="mj-tab-row">
            ${REGIONS.map((r, idx) => `<button type="button" class="mj-btn small ${idx === ch ? 'active' : ''}" data-mj-region-tab="${idx}">${idx + 1}. ${esc(r)}</button>`).join('')}
          </div>
          <div class="mj-atlas-cards">
            ${sites
              .map(({ kind, site }) => {
                const tup = getSceneTuple(ch, kind, site);
                const sid = `${ch}:${kind}:${site}`;
                const sp = s.progress[sid] || {};
                const cur = s.chapter === ch && s.kind === kind && s.site === site;
                const scIdx = MJ39_SCENES.findIndex((x) => x[0] === tup[0]) + 1;
                return `
                  <div class="mj-atlas-card ${cur ? 'current' : ''}">
                    <div class="mj-atlas-meta">Scene ${scIdx}/60 &middot; ${kind.toUpperCase()} ${sp.complete ? '&middot; CLEARED' : ''}</div>
                    <strong>${esc(tup[0])}</strong>
                    <p>${esc(tup[6])} &middot; Reward: ${tup[9]}g, ${tup[10]} Rep</p>
                    <button type="button" class="mj-btn ${cur ? 'primary' : ''}" data-mj-travel="${ch}:${kind}:${site}">
                      ${cur ? 'Respawn at Entrance' : 'Travel via Wayfarer Arch'}
                    </button>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>
      </div>
    `;
  }

  private renderBlendwrightModal(kind: WorkshopKind): string {
    const s = this.state;
    const p = getBwProject(s, kind);
    const o = p.objects[p.selected] || p.objects[0];
    const tier = getStudioTier(kind, s.chapter);
    const reqs = getRequiredModelingTasks(kind, s.chapter);
    const edits = o ? p.lessonEdits[String(o.id)] || {} : {};
    const fw = getForgeWorkshop(s);
    const fTgt = getForgeTarget(s.chapter);
    const slots: GearSlot[] = kind === 'forge' ? ['sword', 'bow', 'seal', 'kit'] : ['armor', 'tool', 'accessory', 'kit'];

    return `
      <div class="mj-modal-backdrop">
        <div class="mj-modal mj-modal-wide">
          <div class="mj-modal-head">
            <h2>${kind === 'forge' ? 'Orange Blendwright Forge · Smelt & Weaponcraft' : 'Blue Blendwright Atelier · Craft & Sculpt'} (Tier ${tier})</h2>
            <div class="mj-actions-cell">
              <button type="button" class="mj-btn primary" data-mj-open-blender="${kind}" title="Edit, sculpt, subdivide &amp; upgrade live inside the main Blender XR 3D viewport">Open in Main Blender XR 3D &rarr;</button>
              <button type="button" class="mj-btn" data-mj-close>Close [Esc]</button>
            </div>
          </div>
          <div class="mj-bw-grid">
            <div class="mj-bw-left">
              <div class="mj-bw-toolbar">
                <button type="button" class="mj-btn small" data-mj-bw="shade:${p.shading === 'solid' ? 'wire' : 'solid'}">${p.shading === 'solid' ? 'Wireframe' : 'Solid'}</button>
                <button type="button" class="mj-btn small" data-mj-bw="grid:1">Grid</button>
                <button type="button" class="mj-btn small" data-mj-bw="view:iso">Iso</button>
                <button type="button" class="mj-btn small" data-mj-bw="view:front">Front</button>
                <button type="button" class="mj-btn small" data-mj-bw="view:top">Top</button>
                <button type="button" class="mj-btn small" data-mj-bw="undo:1">Undo</button>
                <button type="button" class="mj-btn small" data-mj-bw="redo:1">Redo</button>
                <button type="button" class="mj-btn small" data-mj-bw="play:1">${p.playing ? 'Pause' : 'Play Anim'}</button>
              </div>
              <canvas class="mj-bw-canvas" width="440" height="260"></canvas>
              <div class="mj-bw-status">Drag canvas to orbit &middot; Wheel to zoom &middot; Selected: <strong>${esc(o?.name || 'None')}</strong> (${o?.mesh.v.length || 0}v / ${o ? bw68Edges(o).length : 0}e / ${o?.mesh.f.length || 0}f)</div>
              <div class="mj-bw-toolbar" style="margin-top:4px;">
                <button type="button" class="mj-btn small ${p.mode === 'object' ? 'primary' : ''}" data-mj-bw="mode:object">Object</button>
                <button type="button" class="mj-btn small ${p.mode === 'edit' ? 'primary' : ''}" data-mj-bw="mode:edit">Edit</button>
                <button type="button" class="mj-btn small ${p.selectMode === 'vertex' ? 'active' : ''}" data-mj-bw="selectmode:vertex">Vertex</button>
                <button type="button" class="mj-btn small ${p.selectMode === 'edge' ? 'active' : ''}" data-mj-bw="selectmode:edge">Edge</button>
                <button type="button" class="mj-btn small ${p.selectMode === 'face' ? 'active' : ''}" data-mj-bw="selectmode:face">Face</button>
                <button type="button" class="mj-btn small" data-mj-bw="mesh:merge">Merge</button>
              </div>
              <div class="mj-req-strip">
                Required Tier Edits: ${
                  reqs.length === 0
                    ? '<span class="mj-done">None required in Tier 0</span>'
                    : reqs.map((t) => `<span class="${edits[t] ? 'mj-done' : 'mj-todo'}">${edits[t] ? '&#10003;' : '&#9675;'} ${esc(t)}</span>`).join(' ')
                }
              </div>
              ${
                kind === 'forge'
                  ? `<div class="mj-forge-strip">
                      <strong>Hearth Cycle [${esc(fw.forgeStage)}] &middot; Heat ${fw.heat}/${fTgt.heat} &middot; Hits ${fw.hits}/${fTgt.hits} &middot; Ore: ${s.materials.ore}</strong>
                      <div class="mj-chip-row">
                        <button type="button" class="mj-btn small" data-mj-forge="buyore">Buy Ore (9g)</button>
                        <button type="button" class="mj-btn small" data-mj-forge="load">1. Load Ore</button>
                        <button type="button" class="mj-btn small" data-mj-forge="bellows">2. Bellows</button>
                        <button type="button" class="mj-btn small" data-mj-forge="tongs">3. Tongs</button>
                        <button type="button" class="mj-btn small" data-mj-forge="hammer">4. Hammer</button>
                        <button type="button" class="mj-btn small" data-mj-forge="quench">5. Quench</button>
                        <button type="button" class="mj-btn small" data-mj-forge="finish">Stamp Seal</button>
                      </div>
                    </div>`
                  : `<div class="mj-forge-strip"><strong>Atelier Materials: Timber ${s.materials.timber} &middot; Hide ${s.materials.hide} &middot; Need 1 of each to Craft</strong></div>`
              }
            </div>
            <div class="mj-bw-right">
              <h3>Outliner</h3>
              <div class="mj-chip-row">
                ${p.objects.map((ob, i) => `<button type="button" class="mj-btn small ${i === p.selected ? 'active' : ''}" data-mj-bw="select:${i}">${esc(ob.name)}</button>`).join('')}
              </div>
              <div class="mj-chip-row">
                <button type="button" class="mj-btn small" data-mj-bw="primitive:Seal">+Seal</button>
                <button type="button" class="mj-btn small" data-mj-bw="primitive:Blade">+Blade</button>
                <button type="button" class="mj-btn small" data-mj-bw="primitive:Goblet">+Goblet</button>
                <button type="button" class="mj-btn small" data-mj-bw="primitive:Torus">+Torus</button>
                <button type="button" class="mj-btn small" data-mj-bw="duplicate:1">Duplicate</button>
                <button type="button" class="mj-btn small" data-mj-bw="delete:1">Delete</button>
              </div>
              <div class="mj-modal-head" style="border:none; margin:6px 0 4px; padding:0">
                <h3 style="margin:0">3D Transforms, Topology &amp; Materials</h3>
                <input type="text" id="mj-bw-cmd-search" class="mj-search-input" placeholder="Search commands..." value="${esc(this.bwCmdFilter)}" aria-label="Search Blendwright commands" />
              </div>
              <div class="mj-chip-row">
                ${[
                  ['rotate:15', 'Rot +15&deg;'],
                  ['scale:1.12', 'Scale +12%'],
                  ['axis:y:0.2', 'Move +Y'],
                  ['mesh:subdivide', 'Subdivide'],
                  ['mesh:extrude', 'Extrude'],
                  ['mesh:smooth', 'Smooth'],
                  ['mesh:mirrorX', 'Mirror X'],
                  ['stroke:1', 'Sculpt Stroke'],
                  ['key:1', 'Keyframe'],
                  ['craftapply:1', 'Sync Bench'],
                ]
                  .map(([cmd, lbl]) => {
                    const q = this.bwCmdFilter.trim().toLowerCase();
                    const hide = q && !lbl.toLowerCase().includes(q) && !cmd.toLowerCase().includes(q);
                    return `<button type="button" class="mj-btn small mj-bw-op-btn" data-mj-bw="${cmd}" ${hide ? 'hidden' : ''}>${lbl}</button>`;
                  })
                  .join('')}
              </div>
              <div class="mj-swatch-row">
                ${Object.entries(BW43_PALETTE)
                  .map(
                    ([matName, hex]) =>
                      `<button type="button" class="mj-swatch ${o?.mat === matName ? 'active' : ''}" style="background:${hex}" title="${esc(matName)}" data-mj-bw="mat:${esc(matName)}"></button>`
                  )
                  .join('')}
              </div>
              <h3>Manufacture &amp; Upgrade Equipment</h3>
              <div class="mj-craft-list">
                ${slots
                  .map(
                    (sl) => `<div class="mj-craft-row">
                      <span>${sl.toUpperCase()}</span>
                      <button type="button" class="mj-btn small primary" data-mj-craft="${kind}:manufacture:${sl}">Make ${sl}</button>
                      <button type="button" class="mj-btn small" data-mj-craft="${kind}:improve:${sl}">Upgrade +1</button>
                    </div>`
                  )
                  .join('')}
              </div>
              <h3>In-Game Items &amp; Caravan Supplies (3D Mesh Required)</h3>
              <div class="mj-chip-row">
                ${(Object.keys(MJ_CONSUMABLE_ITEMS) as MjConsumableItemKind[])
                  .map((ik) => {
                    const spec = MJ_CONSUMABLE_ITEMS[ik];
                    const tierNow = s.consumableTiers?.[ik] || 0;
                    const cost = spec.gold + tierNow * 10;
                    return `<button type="button" class="mj-btn small" data-mj-craft-item="${kind}:${ik}" title="${esc(spec.desc)}">${esc(spec.label)} T${tierNow} (-${cost}g)</button>`;
                  })
                  .join('')}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private renderSignalworksModal(): string {
    const p = this.state.mj70;
    const out = evalSignalworksOutput(p);
    return `
      <div class="mj-modal-backdrop">
        <div class="mj-modal">
          <div class="mj-modal-head">
            <h2>Copperreach Charter Signalworks (Stage ${Math.min(10, p.phase + 1)}/10)</h2>
            <button type="button" class="mj-btn" data-mj-close>Close [Esc]</button>
          </div>
          ${
            p.phase >= 10
              ? `<p>All 10 Signalworks engineering stages passed! ${
                  p.certified ? 'Capital Receiver Certified & Charter Seal earned!' : 'Travel to Gilded Capital Overworld (Region 11) and interact with the Capital Receiver to certify.'
                }</p>
                ${this.state.chapter === 10 && !p.certified ? '<button type="button" class="mj-btn primary" data-mj-sig="claim:0">Certify Waybill at Receiver</button>' : ''}`
              : `<div class="mj-sig-title">${esc(MJ70_NAMES[p.phase])}</div>
                 <p>${esc(MJ70_LESSONS[p.phase])}</p>
                 ${
                   p.phase < 8
                     ? `<div class="mj-chip-row">
                          <button type="button" class="mj-btn ${p.a ? 'primary' : ''}" data-mj-sig="bit:a">Lever A = ${p.a}</button>
                          ${p.phase >= 1 && p.phase !== 4 ? '' : ''}<button type="button" class="mj-btn ${p.b ? 'primary' : ''}" data-mj-sig="bit:b">Lever B = ${p.b}</button>
                          ${p.phase >= 6 ? `<button type="button" class="mj-btn ${p.c ? 'primary' : ''}" data-mj-sig="bit:c">Lever C = ${p.c}</button>` : ''}
                        </div>
                        <div class="mj-sig-out">Output: <strong>${esc(out.label)} = ${out.v}</strong>${out.carry !== undefined ? ` &middot; Carry = ${out.carry}` : ''} ${p.phase === 7 ? ` &middot; Queue: [${p.frames.join(', ')}]` : ''}</div>
                        ${p.phase === 7 ? '<button type="button" class="mj-btn" data-mj-sig="transmit:0">Transmit Codeword</button>' : ''}`
                     : p.phase === 8
                     ? `<div class="mj-sig-grid5">${p.tiles
                         .map((v, i) => `<button type="button" class="mj-sig-tile t${v}" data-mj-sig="tile:${i}">${v === 4 ? '★' : v}</button>`)
                         .join('')}</div>`
                     : `<div class="mj-sig-grid3">${p.board
                         .map((v, i) => `<button type="button" class="mj-sig-cell" data-mj-sig="cell:${i}">${v === 1 ? 'X' : v === 2 ? 'O' : '·'}</button>`)
                         .join('')}</div>`
                 }
                 <div class="mj-chip-row" style="margin-top:12px">
                   <button type="button" class="mj-btn primary" data-mj-sig="check:0">Verify &amp; Calibrate Stage</button>
                   <button type="button" class="mj-btn" data-mj-sig="reset:0">Reset Stage</button>
                 </div>`
          }
        </div>
      </div>
    `;
  }

  private renderInquiryModal(): string {
    const p = this.state.mj73;
    const price = getInquiryPrice(p);
    return `
      <div class="mj-modal-backdrop">
        <div class="mj-modal">
          <div class="mj-modal-head">
            <h2>Duskmarket Honest Measure Inquiry</h2>
            <button type="button" class="mj-btn" data-mj-close>Close [Esc]</button>
          </div>
          <p class="mj-quest-goal">Current Lead: <strong>${esc(getInquiryGoal(p))}</strong></p>
          <div class="mj-stats-grid">
            <span>Witnesses: ${p.witness.filter(Boolean).length}/4</span>
            <span>Weights Weighed: ${p.weights.filter(Boolean).length}/7</span>
            <span>False Weight Proven: ${p.fraud ? 'Bronze V' : 'No'}</span>
            <span>Ledger Recovered: ${p.ledger ? 'Yes' : 'No'}</span>
            <span>Hall Lamps Lit: ${p.lamps}/7</span>
            <span>Road Trust: ${p.trust}</span>
          </div>
          <h3>Comparison Accusation (Underbazaar Passage)</h3>
          <div class="mj-chip-row">
            ${MJ73_WEIGHT_NAMES.map((w, idx) => `<button type="button" class="mj-btn small" data-mj-inq="accuse:${idx}">${esc(w)} ${p.weights[idx] ? '✓' : '?'}</button>`).join('')}
          </div>
          ${p.ledger ? `<h3>Ledger Lamp Sequence</h3><p>${MJ73_ORDER.map((i) => MJ73_LAMP_NAMES[i]).join(' → ')}</p>` : ''}
          <h3>Roadside Honor Jar &amp; Gilded Scale Stall</h3>
          <div class="mj-chip-row">
            <button type="button" class="mj-btn small" data-mj-inq="jar:0">Honor Jar: Take Free Water</button>
            <button type="button" class="mj-btn small" data-mj-inq="jar:3">Honor Jar: Leave 3g</button>
            <button type="button" class="mj-btn small" data-mj-inq="jar:6">Honor Jar: Leave 6g (+Waterskin)</button>
            <button type="button" class="mj-btn small" data-mj-inq="buy:0">Buy Parcel (${price}g) [${4 - p.stallSold} left]</button>
            <button type="button" class="mj-btn small primary" data-mj-inq="reform:0" ${!p.restored || p.reformed ? 'disabled' : ''}>Reform Tariff Prices</button>
          </div>
        </div>
      </div>
    `;
  }

  private renderGearModal(): string {
    const s = this.state;
    return `
      <div class="mj-modal-backdrop">
        <div class="mj-modal">
          <div class="mj-modal-head">
            <h2>Equipment, Wagon Cargo &amp; Consumables [G]</h2>
            <button type="button" class="mj-btn" data-mj-close>Close [Esc]</button>
          </div>
          <div class="mj-stats-grid">
            ${(['sword', 'bow', 'armor', 'tool', 'accessory', 'seal'] as const)
              .map((sl) => {
                const eq = s.gear.find((g) => g.id === s.wear[sl]);
                return `<span>${sl.toUpperCase()}: <strong>${esc(eq ? `${eq.name} (${eq.power}${eq.rank ? `+${eq.rank}` : ''})` : 'None')}</strong></span>`;
              })
              .join('')}
          </div>
          <div class="mj-craft-list">
            ${s.gear
              .map((g) => {
                const worn = Object.values(s.wear).includes(g.id);
                return `<div class="mj-craft-row">
                  <span><strong>${esc(g.name)}</strong> [${g.slot}] · Pow ${g.power}${g.rank ? ` +${g.rank}` : ''}</span>
                  <button type="button" class="mj-btn small ${worn ? 'primary' : ''}" data-mj-equip="${esc(g.id)}">${g.slot === 'kit' ? 'Use' : worn ? 'Equipped' : 'Equip'}</button>
                  ${!worn && g.slot !== 'kit' ? `<button type="button" class="mj-btn small" data-mj-consign="${esc(g.id)}">Consign</button>` : ''}
                </div>`;
              })
              .join('')}
          </div>
        </div>
      </div>
    `;
  }

  private renderJournalModal(): string {
    const s = this.state;
    const t = this.journalTab;
    const clearedCount = Object.values(s.progress).filter((p) => p.complete).length;
    const aeonCount = s.aeons.unlocked.filter(Boolean).length;
    const charterCount = Object.values(s.mj77.certificates).filter(Boolean).length;
    const storyLines = getStoryJournalSummary(s.story, clearedCount, aeonCount, charterCount);
    const caps = s.story.mj65.triseraCaptures.filter(Boolean).length;
    return `
      <div class="mj-modal-backdrop">
        <div class="mj-modal mj-modal-wide">
          <div class="mj-modal-head">
            <h2>Empire Journal · Aeons, Masks, Story &amp; Bestiary [J]</h2>
            <button type="button" class="mj-btn" data-mj-close>Close [Esc]</button>
          </div>
          <div class="mj-tab-row">
            <button type="button" class="mj-btn small ${t === 'aeons' ? 'active' : ''}" data-mj-jtab="aeons">Aeons (${aeonCount}/8)</button>
            <button type="button" class="mj-btn small ${t === 'masks' ? 'active' : ''}" data-mj-jtab="masks">Masks (${RR_MASKS.length})</button>
            <button type="button" class="mj-btn small ${t === 'cast' ? 'active' : ''}" data-mj-jtab="cast">Guild Travelers (${RR_CAST.length})</button>
            <button type="button" class="mj-btn small ${t === 'pilgrimage' ? 'active' : ''}" data-mj-jtab="pilgrimage">Pilgrimage (${charterCount}/12)</button>
            <button type="button" class="mj-btn small ${t === 'atlas' ? 'active' : ''}" data-mj-jtab="atlas">Lookouts &amp; Interiors</button>
            <button type="button" class="mj-btn small ${t === 'story' ? 'active' : ''}" data-mj-jtab="story">Story Arcs 58-65</button>
            <button type="button" class="mj-btn small ${t === 'captures' ? 'active' : ''}" data-mj-jtab="captures">Bestiary (${caps}/12)</button>
            <button type="button" class="mj-btn small ${t === 'guide' ? 'active' : ''}" data-mj-jtab="guide">Guide Book</button>
          </div>
          ${
            t === 'aeons'
              ? `<div class="mj-atlas-cards">${AEON_BOOK.map(
                  (a, idx) => `<div class="mj-atlas-card ${s.aeons.selected === idx ? 'current' : ''}">
                    <strong>${esc(a.name)}</strong>
                    <p>${esc(a.aspect)} · Cost ${a.cost}% — ${esc(a.description)}</p>
                    <button type="button" class="mj-btn small" data-mj-aeon="${idx}" ${!s.aeons.unlocked[idx] ? 'disabled' : ''}>${
                      s.aeons.unlocked[idx] ? 'Summon (Q)' : 'Locked (Attune at Confluence)'
                    }</button>
                  </div>`
                ).join('')}</div>`
              : t === 'masks'
              ? `<div class="mj-atlas-cards">${RR_MASKS.map(
                  (m, idx) => `<div class="mj-atlas-card ${s.mask === idx ? 'current' : ''}">
                    <strong>${esc(m.name)}</strong>
                    <p>Aspect: ${esc(m.element)}</p>
                    <button type="button" class="mj-btn small" data-mj-mask="${idx}">${s.mask === idx ? 'Active' : 'Wear Mask'}</button>
                  </div>`
                ).join('')}</div>`
              : t === 'cast'
              ? `<div class="mj-atlas-cards">${RR_CAST.map(
                  (c, idx) => `<div class="mj-atlas-card ${s.character === idx ? 'current' : ''}">
                    <strong>${esc(c.name)}</strong>
                    <p>${esc(c.roleTitle)} &middot; Spirit: ${esc(c.spiritName)} — ${esc(c.ability)}</p>
                    <button type="button" class="mj-btn small" data-mj-char="${idx}">${s.character === idx ? 'Active Guide' : 'Travel Together'}</button>
                  </div>`
                ).join('')}</div>`
              : t === 'pilgrimage'
              ? `<div class="mj-atlas-cards">${REGIONS.map(
                  (r, i) => `<div class="mj-atlas-card ${s.mj77.certificates[String(i)] ? 'current' : ''}">
                    <strong>${i + 1}. ${esc(r)}</strong>
                    <p>${s.mj77.tablets[String(i)] ? esc(MJ77_TALES[i]) : 'Find Wayfarer Memory Tablet & Charter Desk in this region.'}</p>
                    <span class="mj-tag">${s.mj77.certificates[String(i)] ? 'Charter Certified' : 'Pending'}</span>
                  </div>`
                ).join('')}</div>`
              : t === 'atlas'
              ? `<div class="mj-atlas-cards">${REGIONS.map(
                  (r, i) => `<div class="mj-atlas-card ${s.mj78.charted[String(i)] ? 'current' : ''}">
                    <strong>${esc(r)} · ${esc(MJ78_LANDSCAPES[i].label)}</strong>
                    <p>${esc(MJ78_LANDSCAPES[i].vista)} &middot; Interiors: ${esc(MJ79_INTERIORS[i].name)}</p>
                    <span class="mj-tag">${s.mj78.charted[String(i)] ? 'Lookout Charted' : 'Uncharted'}</span>
                  </div>`
                ).join('')}</div>`
              : t === 'story'
              ? `<div class="mj-atlas-cards">
                  <div class="mj-atlas-card current">
                    <strong>Personal Spirit: ${esc(storyLines.spirit.name)} (Stage ${storyLines.spirit.stage}/4)</strong>
                    <p>Sovereign Charter Status: ${storyLines.endingReady ? 'Ready for Coronation' : 'In Progress'}</p>
                    <span class="mj-tag">${storyLines.endingReady ? 'Ending Ready' : 'Journeying'}</span>
                  </div>
                  ${storyLines.arcs.map(
                    (arc) => `<div class="mj-atlas-card ${arc.done ? 'current' : ''}">
                      <strong>${esc(arc.title)}</strong>
                      <p>${esc(arc.progress)}</p>
                      <span class="mj-tag">${arc.done ? 'Complete' : 'Active'}</span>
                    </div>`
                  ).join('')}
                  ${MJ65_REFLECTION_SITES.map(
                    (rf, idx) => `<div class="mj-atlas-card ${s.story.mj65.reflectionsCleared[idx] ? 'current' : ''}">
                      <strong>Reflection ${idx + 1}: ${esc(rf.title)}</strong>
                      <p>${esc(REGIONS[rf.ch])} (${rf.kind}) · Forbids: ${esc(AEON_BOOK[rf.forbidAeon]?.name || '')}</p>
                      <span class="mj-tag">${s.story.mj65.reflectionsCleared[idx] ? 'Mastered' : 'Unchallenged'}</span>
                    </div>`
                  ).join('')}
                </div>`
              : t === 'captures'
              ? `<div class="mj-atlas-cards">${MJ65_CAPTURE_NAMES.map(
                  (cname, idx) => `<div class="mj-atlas-card ${s.story.mj65.triseraCaptures[idx] ? 'current' : ''}">
                    <strong>${idx + 1}. ${esc(cname)}</strong>
                    <p>Region: ${esc(REGIONS[idx % REGIONS.length])} · Capture with Quest Tool [H]</p>
                    <span class="mj-tag">${s.story.mj65.triseraCaptures[idx] ? 'Captured (+35g)' : 'Wild'}</span>
                  </div>`
                ).join('')}</div>`
              : `<div class="mj-atlas-cards">
                  <div class="mj-atlas-card current">
                    <strong>Active Regional Field Steps (${esc(REGIONS[s.chapter])})</strong>
                    ${getFieldSteps(s)
                      .map((st) => `<div>${st.done ? '✓' : '○'} <b>${esc(st.name)}</b>: ${esc(st.how)}</div>`)
                      .join('')}
                  </div>
                  ${MJ70_LESSONS.map(
                    (les, idx) => `<div class="mj-atlas-card ${s.mj70.phase > idx ? 'current' : ''}">
                      <strong>${idx + 1}. ${esc(MJ70_NAMES[idx] || 'Lesson')}</strong>
                      <p>${esc(les)}</p>
                      <span class="mj-tag">${s.mj70.phase > idx ? 'Verified' : 'Signalworks Handbook'}</span>
                    </div>`
                  ).join('')}
                </div>`
          }
        </div>
      </div>
    `;
  }

  private renderPuzzleModal(): string {
    const p = this.activePuzzle;
    if (!p) return '';
    return `
      <div class="mj-modal-backdrop">
        <div class="mj-modal">
          <div class="mj-modal-head">
            <h2>${esc(p.title)} &middot; ${esc(p.element)} Seal</h2>
            <button type="button" class="mj-btn" data-mj-close>Close [Esc]</button>
          </div>
          <p class="mj-quest-goal"><strong>Cipher:</strong> ${esc(p.prompt)}</p>
          <div class="mj-chip-row">
            ${p.steps.map((_, i) => `<span class="mj-tag">${i < p.entered.length ? `Rune ${i + 1} ✓` : `Rune ${i + 1} ○`}</span>`).join('')}
          </div>
          <div class="mj-chip-row" style="margin-top:10px">
            ${p.order
              .map((stepIdx) => {
                const done = p.entered.includes(stepIdx);
                return `<button type="button" class="mj-btn ${done ? 'primary' : ''}" data-mj-puzstep="${stepIdx}" ${done ? 'disabled' : ''}>${esc(p.steps[stepIdx])}</button>`;
              })
              .join('')}
            <button type="button" class="mj-btn" id="mj-puz-reset">Reset</button>
          </div>
          ${this.puzzleStatus ? `<p class="mj-vault-note">${esc(this.puzzleStatus)}</p>` : ''}
        </div>
      </div>
    `;
  }

  private renderVesperaModal(): string {
    const v = this.state.story.mj65;
    const offer = VESPERA_OFFERS[Math.min(v.vesperaStep, VESPERA_OFFERS.length - 1)];
    const counter = VESPERA_COUNTERS[Math.min(v.vesperaStep, VESPERA_COUNTERS.length - 1)];
    const moodText = v.vesperaMood === 2 ? 'Delighted' : v.vesperaMood === 1 ? 'Wary / Insulted' : 'Calm & Calculating';
    return `
      <div class="mj-modal-backdrop">
        <div class="mj-modal">
          <div class="mj-modal-head">
            <h2>Vespera Moonscale Ledger Negotiation</h2>
            <button type="button" class="mj-btn" data-mj-close>Close [Esc]</button>
          </div>
          <p class="mj-quest-goal">Vespera Mood: <strong>${esc(moodText)}</strong> &middot; Current Offer: <strong>${offer}g</strong> &middot; Your Gold: <strong>${this.state.gold}g</strong></p>
          <p>Strike a Moonscale Seal bargain in Starspire Ridge. Honest balanced counters forge Vespera's Pact and awaken her Aeon summon.</p>
          <div class="mj-chip-row">
            <button type="button" class="mj-btn" data-mj-vespera="sweeten" ${v.vesperaBond ? 'disabled' : ''}>Gift Caravan Tea (-20g)</button>
            <button type="button" class="mj-btn" data-mj-vespera="counter" ${v.vesperaBond ? 'disabled' : ''}>Counter Offer (${counter}g)</button>
            <button type="button" class="mj-btn primary" data-mj-vespera="offer" ${v.vesperaBond ? 'disabled' : ''}>Accept Charter (${offer}g)</button>
          </div>
          ${v.vesperaBond ? '<p class="mj-vault-note">Moonscale Pact sealed! Vespera (Aeon VI) is permanently attuned to your roster.</p>' : ''}
        </div>
      </div>
    `;
  }

  private renderEndingModal(): string {
    const s = this.state;
    const aeons = s.aeons.unlocked.filter(Boolean).length;
    const charters = Object.values(s.mj77.certificates).filter(Boolean).length;
    return `
      <div class="mj-modal-backdrop">
        <div class="mj-modal">
          <div class="mj-modal-head">
            <h2>The Last Charter · Sovereign Trade Empire Crowned</h2>
            <button type="button" class="mj-btn" data-mj-close>Continue Free Roam</button>
          </div>
          <p class="mj-quest-goal">All four Sovereign Charter Witnesses in Dawnspire Citadel have attested your Guild Seal across all 12 provinces.</p>
          <div class="mj-stats-grid">
            <span>Rank: <strong>${esc(getTradeRank(s.mj39Reputation))}</strong></span>
            <span>Treasury: <strong>${s.gold} Gold</strong></span>
            <span>Aeons Attuned: <strong>${aeons}/8</strong></span>
            <span>Spirit Stage: <strong>${esc(s.story.mj50.name)}</strong></span>
            <span>Charter Certificates: <strong>${charters}/12</strong></span>
            <span>Reflection Duels: <strong>${s.story.mj65.reflectionsCleared.filter(Boolean).length}/8</strong></span>
          </div>
          <div class="mj-chip-row" style="margin-top:12px">
            <button type="button" class="mj-btn primary" data-mj-open="vault">Export Finale Save Vault (.json)</button>
            <button type="button" class="mj-btn" data-mj-close>Keep Exploring 60 Scenes</button>
          </div>
        </div>
      </div>
    `;
  }

  private renderVaultModal(): string {
    const s = this.state;
    const rt = s.roadTime;
    const cm = s.comfort;
    const ap = this.audio.getPrefs();
    return `
      <div class="mj-modal-backdrop">
        <div class="mj-modal">
          <div class="mj-modal-head">
            <h2>Road Time, Audio, Camera Comfort &amp; Save Vault [F9]</h2>
            <button type="button" class="mj-btn" data-mj-close>Close [Esc]</button>
          </div>
          <h3>Road Time Atmosphere</h3>
          <div class="mj-chip-row">
            <button type="button" class="mj-btn small ${rt.clockEnabled ? 'primary' : ''}" data-mj-rt="clock">Day/Night Cycle: ${rt.clockEnabled ? 'ON' : 'OFF'}</button>
            <button type="button" class="mj-btn small" data-mj-rt="hour:6.2">Dawn (06:12)</button>
            <button type="button" class="mj-btn small" data-mj-rt="hour:12">Noon (12:00)</button>
            <button type="button" class="mj-btn small" data-mj-rt="hour:18">Dusk (18:00)</button>
            <button type="button" class="mj-btn small" data-mj-rt="hour:22.5">Night (22:30)</button>
            <button type="button" class="mj-btn small" data-mj-rt="weather_cycle">Roll Weather (${esc(rt.weather)})</button>
          </div>
          <div class="mj-chip-row">
            <button type="button" class="mj-btn small ${rt.dayLength === 160 ? 'active' : ''}" data-mj-rt="len:160">Fast Day (160s)</button>
            <button type="button" class="mj-btn small ${rt.dayLength === 480 ? 'active' : ''}" data-mj-rt="len:480">Default Day (480s)</button>
            <button type="button" class="mj-btn small ${rt.dayLength === 900 ? 'active' : ''}" data-mj-rt="len:900">Long Day (900s)</button>
            <button type="button" class="mj-btn small" data-mj-rt="wmode">Weather Mode: ${esc(rt.weatherMode)}</button>
            <button type="button" class="mj-btn small" data-mj-rt="particles">Particles: ${rt.particlesEnabled ? 'ON' : 'OFF'}</button>
          </div>
          <h3>Audio Synth (mj76) &amp; Comfort</h3>
          <div class="mj-chip-row">
            <button type="button" class="mj-btn small ${ap.musicOn ? 'primary' : ''}" data-mj-audio="music">Music: ${ap.musicOn ? 'ON' : 'OFF'}</button>
            <button type="button" class="mj-btn small ${ap.sfxOn && !cm.muted ? 'primary' : ''}" data-mj-audio="sfx">SFX: ${ap.sfxOn && !cm.muted ? 'ON' : 'OFF'}</button>
            <label class="mj-vol-label">Volume <input type="range" min="0" max="100" value="${Math.round(ap.volume * 100)}" data-mj-audio-vol /></label>
            <button type="button" class="mj-btn small" data-mj-rt="reduce">Reduced Motion: ${esc(cm.reduceMotion)}</button>
          </div>
          <h3>Save Vault (up55 JSON Export / Restore Backups)</h3>
          <div class="mj-chip-row">
            <button type="button" class="mj-btn primary" data-mj-vault="backup">Save Manual Backup</button>
            <button type="button" class="mj-btn" data-mj-vault="export">Download Save Vault (.json)</button>
            <label class="mj-btn" style="cursor:pointer">Import Vault (.json)<input type="file" accept=".json" data-mj-import style="display:none"/></label>
          </div>
          ${this.vaultNotice ? `<p class="mj-vault-note">${esc(this.vaultNotice)}</p>` : ''}
          <div class="mj-craft-list">
            ${
              this.backups.length === 0
                ? '<div class="mj-empty">No manual backups yet. Click Save Manual Backup to snapshot progress.</div>'
                : this.backups
                    .map(
                      (b, idx) => `<div class="mj-craft-row">
                        <span>Backup ${idx + 1} &middot; ${new Date(b.savedAt).toLocaleTimeString()} &middot; ${esc(b.kb)}</span>
                        <button type="button" class="mj-btn small" data-mj-restore="${idx}">Restore</button>
                      </div>`
                    )
                    .join('')
            }
          </div>
        </div>
      </div>
    `;
  }

  private bindUiEvents(): void {
    this.rootEl.querySelectorAll<HTMLElement>('[data-mj-open]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        this.openModal((el.dataset.mjOpen as MerchantsModalKind) || null);
      });
    });
    this.rootEl.querySelectorAll<HTMLElement>('[data-mj-close]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        this.closeModals();
      });
    });
    this.rootEl.querySelectorAll<HTMLElement>('[data-mj-interact]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (el.dataset.mjInteract) this.handleInteractById(el.dataset.mjInteract);
      });
    });

    // Dialogue choices
    this.rootEl.querySelectorAll<HTMLElement>('[data-mj-dlg]').forEach((el) => {
      el.addEventListener('click', () => {
        const idx = Number(el.dataset.mjDlg);
        const choice = this.activeDialogue?.choices[idx];
        this.activeDialogue = null;
        this.updateInputBlocked(false);
        if (!choice) return;
        if (choice.action === 'open_market') this.openModal('trade');
        else if (choice.action === 'open_atelier') this.openModal('atelier');
        else if (choice.action === 'open_forge') this.openModal('forge');
        else if (choice.action === 'open_waygate') this.openModal('acts');
        else if (choice.action === 'open_inquiry') this.openModal('inquiry');
        else if (choice.action === 'heal') {
          this.state.hp = Math.min(this.state.maxHp, this.state.hp + 20);
          this.showBanner('Patched wounds at Road Witness shelter (+20 HP).');
          this.render();
        } else {
          this.render();
        }
      });
    });

    // Market trade & supplies
    this.rootEl.querySelectorAll<HTMLElement>('[data-mj-buy-good]').forEach((el) => {
      el.addEventListener('click', () => {
        this.showBanner(buyCommodity(this.state, Number(el.dataset.mjBuyGood)));
        this.playTone(620, 0.06);
        this.persistState(true);
        this.render();
      });
    });
    this.rootEl.querySelectorAll<HTMLElement>('[data-mj-sell-good]').forEach((el) => {
      el.addEventListener('click', () => {
        this.showBanner(sellCommodity(this.state, Number(el.dataset.mjSellGood)));
        this.playTone(690, 0.06);
        this.persistState(true);
        this.render();
      });
    });
    this.rootEl.querySelectorAll<HTMLElement>('[data-mj-supply]').forEach((el) => {
      el.addEventListener('click', () => {
        this.showBanner(buySupply(this.state, el.dataset.mjSupply as 'potion' | 'arrow' | 'ore' | 'timber' | 'hide' | 'charge'));
        this.persistState(true);
        this.render();
      });
    });
    this.rootEl.querySelectorAll<HTMLElement>('[data-mj-buyback]').forEach((el) => {
      el.addEventListener('click', () => {
        this.showBanner(buybackGear(this.state, el.dataset.mjBuyback || ''));
        this.persistState(true);
        this.render();
      });
    });

    // Puzzle steps
    this.rootEl.querySelectorAll<HTMLElement>('[data-mj-puzstep]').forEach((el) => {
      el.addEventListener('click', () => {
        if (!this.activePuzzle) return;
        const idx = Number(el.dataset.mjPuzstep);
        const res = stepMjCipherPuzzle(this.state, this.scene, this.activePuzzle, idx);
        this.puzzleStatus = res.message;
        if (res.status === 'solved') {
          this.audio.playFx('puzzle');
          this.activePuzzle = null;
          this.closeModals();
          this.rebuildRoute();
          this.emitSync();
          this.persistState(true);
          this.showBanner(res.message);
        } else {
          this.audio.playFx(res.status === 'step' ? 'switch' : 'warning');
          this.render();
        }
      });
    });
    this.rootEl.querySelector('#mj-puz-reset')?.addEventListener('click', () => {
      if (this.activePuzzle) {
        this.activePuzzle.entered = [];
        this.puzzleStatus = 'Cipher rings reset.';
        this.render();
      }
    });
    this.rootEl.querySelectorAll<HTMLElement>('[data-mj-region-tab]').forEach((el) => {
      el.addEventListener('click', () => {
        this.selectedRegionTab = Number(el.dataset.mjRegionTab) || 0;
        this.render();
      });
    });
    this.rootEl.querySelectorAll<HTMLElement>('[data-mj-travel]').forEach((el) => {
      el.addEventListener('click', () => {
        const [ch, k, site] = (el.dataset.mjTravel || '0:world:0').split(':');
        this.closeModals();
        this.switchScene(Number(ch), k as SceneKind, Number(site), `Wayfarer Arch carried you to ${REGIONS[Number(ch)]} (${k.toUpperCase()}).`);
      });
    });

    this.rootEl.querySelector('#mj-claim-contract')?.addEventListener('click', () => {
      const res = claimMj39ContractReward(this.state);
      this.audio.playFx(res.ok ? 'victory' : 'warning');
      this.showBanner(res.msg);
      this.emitSync();
      this.persistState(true);
      this.render();
    });

    // Blendwright 3D Atelier / Forge
    this.rootEl.querySelector('#mj-bw-cmd-search')?.addEventListener('input', (ev) => {
      this.bwCmdFilter = (ev.target as HTMLInputElement).value;
      const q = this.bwCmdFilter.trim().toLowerCase();
      this.rootEl.querySelectorAll<HTMLElement>('.mj-bw-op-btn').forEach((btn) => {
        const txt = (btn.textContent || '').toLowerCase();
        const cmd = (btn.dataset.mjBw || '').toLowerCase();
        btn.hidden = Boolean(q && !txt.includes(q) && !cmd.includes(q));
      });
    });
    this.rootEl.querySelectorAll<HTMLElement>('[data-mj-bw]').forEach((el) => {
      el.addEventListener('click', () => {
        const kind: WorkshopKind = this.activeModal === 'forge' ? 'forge' : 'atelier';
        const parts = (el.dataset.mjBw || '').split(':');
        const act = parts[0];
        const val = parts.slice(1).join(':');
        const res = stepBwProjectAction(this.state, kind, act, val);
        this.emitSync();
        this.showBanner(res.msg);
        this.persistState(true);
        this.render();
      });
    });
    this.rootEl.querySelectorAll<HTMLElement>('[data-mj-forge]').forEach((el) => {
      el.addEventListener('click', () => {
        const res = stepForgeCycleAction(this.state, el.dataset.mjForge as 'buyore' | 'load' | 'bellows' | 'tongs' | 'hammer' | 'quench' | 'finish');
        this.playTone(res.ok ? 460 : 210, 0.07);
        this.emitSync();
        this.showBanner(res.msg);
        this.persistState(true);
        this.render();
      });
    });
    this.rootEl.querySelectorAll<HTMLElement>('[data-mj-craft]').forEach((el) => {
      el.addEventListener('click', () => {
        const [kind, act, sl] = (el.dataset.mjCraft || '').split(':');
        const res = craftOrUpgradeGear(this.state, kind as WorkshopKind, act as 'manufacture' | 'improve', sl as GearSlot);
        this.playTone(res.ok ? 720 : 200, 0.1);
        this.emitSync();
        this.showBanner(res.msg);
        this.persistState(true);
        this.render();
      });
    });
    this.rootEl.querySelectorAll<HTMLElement>('[data-mj-craft-item]').forEach((el) => {
      el.addEventListener('click', () => {
        const [kind, ik] = (el.dataset.mjCraftItem || '').split(':');
        const res = craftOrUpgradeConsumableItem(this.state, kind as WorkshopKind, ik as MjConsumableItemKind);
        this.playTone(res.ok ? 680 : 200, 0.1);
        this.emitSync();
        this.showBanner(res.msg);
        this.persistState(true);
        this.render();
      });
    });
    if (this.bwCanvas) {
      const bwKind: WorkshopKind = this.activeModal === 'forge' ? 'forge' : 'atelier';
      this.bwCanvas.addEventListener('mousedown', (e) => {
        this.bwOrbitDragging = true;
        this.bwLastMouse = { x: e.clientX, y: e.clientY };
      });
      this.bwCanvas.addEventListener('mousemove', (e) => {
        if (!this.bwOrbitDragging) return;
        const p = getBwProject(this.state, bwKind);
        p.orbit.az += (e.clientX - this.bwLastMouse.x) * 0.012;
        p.orbit.el = Math.max(-1.4, Math.min(1.4, p.orbit.el + (e.clientY - this.bwLastMouse.y) * 0.01));
        this.bwLastMouse = { x: e.clientX, y: e.clientY };
        this.drawBlendwrightViewport(bwKind);
      });
      window.addEventListener(
        'mouseup',
        () => {
          this.bwOrbitDragging = false;
        },
        { once: true }
      );
      this.bwCanvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const p = getBwProject(this.state, bwKind);
        p.orbit.dist = Math.max(3, Math.min(16, p.orbit.dist + e.deltaY * 0.008));
        this.drawBlendwrightViewport(bwKind);
      });
    }

    // Signalworks
    this.rootEl.querySelectorAll<HTMLElement>('[data-mj-sig]').forEach((el) => {
      el.addEventListener('click', () => {
        const [act, val] = (el.dataset.mjSig || '').split(':');
        const res = stepSignalworksAction(this.state, act as 'bit' | 'transmit' | 'tile' | 'cell' | 'reset' | 'check' | 'claim', act === 'tile' || act === 'cell' ? Number(val) : val);
        this.playTone(res.ok ? 580 : 240, 0.06);
        this.showBanner(res.msg);
        this.persistState(true);
        this.render();
      });
    });

    // Inquiry
    this.rootEl.querySelectorAll<HTMLElement>('[data-mj-inq]').forEach((el) => {
      el.addEventListener('click', () => {
        const [act, val] = (el.dataset.mjInq || '').split(':');
        const res = stepInquiryAction(this.state, act as 'track' | 'accuse' | 'jar' | 'buy' | 'reform', Number(val));
        this.showBanner(res.msg);
        this.persistState(true);
        this.render();
      });
    });

    // Gear & Journal
    this.rootEl.querySelectorAll<HTMLElement>('[data-mj-equip]').forEach((el) => {
      el.addEventListener('click', () => {
        this.showBanner(equipGear(this.state, el.dataset.mjEquip || ''));
        this.persistState(true);
        this.render();
      });
    });
    this.rootEl.querySelectorAll<HTMLElement>('[data-mj-consign]').forEach((el) => {
      el.addEventListener('click', () => {
        this.showBanner(consignGear(this.state, el.dataset.mjConsign || ''));
        this.persistState(true);
        this.render();
      });
    });
    this.rootEl.querySelectorAll<HTMLElement>('[data-mj-jtab]').forEach((el) => {
      el.addEventListener('click', () => {
        this.journalTab = (el.dataset.mjJtab as typeof this.journalTab) || 'aeons';
        this.render();
      });
    });
    this.rootEl.querySelectorAll<HTMLElement>('[data-mj-aeon]').forEach((el) => {
      el.addEventListener('click', () => {
        const msg = summonActiveAeon(this.state, this.scene, this.playerX, this.playerZ, Number(el.dataset.mjAeon));
        this.emitSync();
        this.showBanner(msg);
        this.render();
      });
    });
    this.rootEl.querySelectorAll<HTMLElement>('[data-mj-mask]').forEach((el) => {
      el.addEventListener('click', () => {
        this.state.mask = Number(el.dataset.mjMask) || 0;
        this.showBanner(`Wore ${RR_MASKS[this.state.mask].name}.`);
        this.persistState(true);
        this.render();
      });
    });
    this.rootEl.querySelectorAll<HTMLElement>('[data-mj-char]').forEach((el) => {
      el.addEventListener('click', () => {
        this.state.character = Number(el.dataset.mjChar) || 0;
        this.emitSync();
        this.showBanner(`Traveling with ${RR_CAST[this.state.character].name}.`);
        this.persistState(true);
        this.render();
      });
    });

    this.rootEl.querySelectorAll<HTMLElement>('[data-mj-open-blender]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const kind = (el.dataset.mjOpenBlender as WorkshopKind) || 'atelier';
        this.closeModals();
        this.callbacks.onOpenInBlenderXR?.(kind);
      });
    });

    this.rootEl.querySelectorAll<HTMLElement>('[data-mj-vespera]').forEach((el) => {
      el.addEventListener('click', () => {
        const rawAct = el.dataset.mjVespera || 'offer';
        const act: 'offer' | 'counter' | 'sweeten' =
          rawAct === 'counter' ? 'counter' : rawAct === 'sweeten' ? 'sweeten' : 'offer';
        const wasBonded = this.state.story.mj65.vesperaBond;
        const res = applyVesperaHaggleStep(this.state.story, act, this.state.gold);
        this.state.gold = Math.max(0, this.state.gold + res.goldDelta);
        this.state.mj39Reputation += res.repDelta;
        if (!wasBonded && this.state.story.mj65.vesperaBond) {
          this.state.aeons.unlocked[5] = true;
          this.state.aeons.selected = 5;
          this.audio.playFx('aeon');
        } else {
          this.audio.playFx(res.ok ? 'trade' : 'warning');
        }
        this.emitSync();
        this.showBanner(res.msg);
        this.persistState(true);
        this.render();
      });
    });

    this.rootEl.querySelectorAll<HTMLElement>('[data-mj-audio]').forEach((el) => {
      el.addEventListener('click', () => {
        this.audio.unlock();
        const act = el.dataset.mjAudio;
        const cur = this.audio.getPrefs();
        if (act === 'music') {
          this.audio.setPrefs({ musicOn: !cur.musicOn });
        } else if (act === 'sfx') {
          const nextSfx = !(cur.sfxOn && !this.state.comfort.muted);
          this.state.comfort.muted = !nextSfx;
          this.audio.setPrefs({ sfxOn: nextSfx });
          if (nextSfx) this.audio.playFx('switch');
        }
        this.persistState(true);
        this.render();
      });
    });
    this.rootEl.querySelector<HTMLInputElement>('[data-mj-audio-vol]')?.addEventListener('input', (e) => {
      this.audio.unlock();
      const val = Number((e.currentTarget as HTMLInputElement).value) / 100;
      this.audio.setPrefs({ volume: Math.max(0, Math.min(1, val)) });
      this.persistState(true);
    });

    // F9 Road Time & Save Vault
    this.rootEl.querySelectorAll<HTMLElement>('[data-mj-rt]').forEach((el) => {
      el.addEventListener('click', () => {
        const [k, v] = (el.dataset.mjRt || '').split(':');
        if (k === 'clock') this.state.roadTime.clockEnabled = !this.state.roadTime.clockEnabled;
        else if (k === 'hour') this.state.roadTime.hour = Number(v);
        else if (k === 'len') {
          const lenVal = Number(v);
          if (lenVal === 160 || lenVal === 480 || lenVal === 900) this.state.roadTime.dayLength = lenVal;
        }
        else if (k === 'particles') this.state.roadTime.particlesEnabled = !this.state.roadTime.particlesEnabled;
        else if (k === 'wmode') {
          const modes: Array<'off' | 'gentle' | 'faithful'> = ['off', 'gentle', 'faithful'];
          this.state.roadTime.weatherMode = modes[(modes.indexOf(this.state.roadTime.weatherMode) + 1) % modes.length];
        } else if (k === 'weather_cycle') {
          const order = ['clear', 'rain', 'storm', 'snow', 'sandstorm'] as const;
          const idx = order.indexOf(this.state.roadTime.weather);
          this.state.roadTime.weather = order[(idx + 1) % order.length];
          if (this.state.roadTime.weather === 'clear') rollRoadWeather(this.state, 0.99);
        } else if (k === 'reduce') {
          const opts: Array<'auto' | 'off' | 'on'> = ['auto', 'off', 'on'];
          this.state.comfort.reduceMotion = opts[(opts.indexOf(this.state.comfort.reduceMotion) + 1) % opts.length];
        } else if (k === 'mute') {
          this.state.comfort.muted = !this.state.comfort.muted;
          this.audio.setPrefs({ sfxOn: !this.state.comfort.muted });
        }
        this.updateAtmosphereVisuals(performance.now());
        this.persistState(true);
        this.render();
      });
    });
    this.rootEl.querySelectorAll<HTMLElement>('[data-mj-vault]').forEach((el) => {
      el.addEventListener('click', () => {
        const act = el.dataset.mjVault;
        if (act === 'backup') {
          this.backups = [createSaveVaultBackup(this.state), ...this.backups].slice(0, 3);
          this.vaultNotice = 'Saved manual snapshot into Save Vault.';
          this.persistState(true);
          this.render();
        } else if (act === 'export') {
          const json = exportSaveVaultJson(this.state, this.backups);
          const blob = new Blob([json], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `merchants_journey_vault_ch${this.state.chapter + 1}.json`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          window.setTimeout(() => URL.revokeObjectURL(url), 1000);
          this.vaultNotice = 'Downloaded signed JSON Save Vault file.';
          this.render();
        }
      });
    });
    this.rootEl.querySelector<HTMLInputElement>('[data-mj-import]')?.addEventListener('change', (e) => {
      const file = (e.currentTarget as HTMLInputElement).files?.[0];
      if (!file) return;
      void file.text().then((txt) => {
        try {
          const res = parseImportVaultJson(txt);
          this.state = res.state;
          this.scene = generateMerchantsScene(this.state);
          this.callbacks.onTeleportLocal(this.scene.spawn.x, this.scene.spawn.z, 0);
          this.rebuildRoute();
          this.emitSync();
          this.persistState(true);
          this.vaultNotice = res.warning || 'Vault imported successfully!';
          this.render();
        } catch (err) {
          this.vaultNotice = err instanceof Error ? err.message : 'Failed to parse Save Vault file.';
          this.render();
        }
      });
    });
    this.rootEl.querySelectorAll<HTMLElement>('[data-mj-restore]').forEach((el) => {
      el.addEventListener('click', () => {
        const idx = Number(el.dataset.mjRestore);
        const slot = this.backups[idx];
        if (!slot) return;
        this.state = normalizeMerchantsState(JSON.parse(slot.payload));
        this.scene = generateMerchantsScene(this.state);
        this.callbacks.onTeleportLocal(this.scene.spawn.x, this.scene.spawn.z, 0);
        this.rebuildRoute();
        this.emitSync();
        this.persistState(true);
        this.vaultNotice = `Restored Backup ${idx + 1}.`;
        this.render();
      });
    });
  }

  public dispose(): void {
    if (this.animRafId !== null) window.cancelAnimationFrame(this.animRafId);
    window.removeEventListener('keydown', this.onKeyDown, true);
    window.removeEventListener('keyup', this.onKeyUp, true);
    this.updateInputBlocked(false);
    this.rootEl.remove();
  }
}
