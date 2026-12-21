import {
  CollectionNode,
  CollectionSummaryCounts,
  OutlinerFilterState,
  SceneObjectItem,
  ViewLayerState,
} from './types';

export const SCENE_COLLECTION_ID = 'col_scene';
export const DEFAULT_COLLECTION_ID = 'col_default';
export const DEFAULT_VIEW_LAYER_ID = 'vl_main';

export interface ObjectEffectiveState {
  includedInViewLayer: boolean;
  viewportVisible: boolean;
  renderVisible: boolean;
  selectable: boolean;
  linkedCollectionIds: string[];
}

export class CollectionsManager {
  public collections: Map<string, CollectionNode> = new Map();
  public viewLayers: ViewLayerState[] = [];
  public activeViewLayerId: string = DEFAULT_VIEW_LAYER_ID;
  public activeCollectionId: string = DEFAULT_COLLECTION_ID;
  public outlinerFilter: OutlinerFilterState = {
    showCheckboxCol: true,
    showSelectableCol: false,
    showViewportCol: true,
    showRenderCol: false,
  };
  private colCounter: number = 1;
  private vlCounter: number = 1;

  constructor() {
    this.reset();
  }

  public reset(): void {
    this.collections.clear();
    this.colCounter = 1;
    this.vlCounter = 1;

    this.collections.set(SCENE_COLLECTION_ID, {
      id: SCENE_COLLECTION_ID,
      name: 'Scene Collection',
      parentId: null,
      childIds: [DEFAULT_COLLECTION_ID],
      objectIds: [],
      collapsed: false,
      viewportVisible: true,
      renderVisible: true,
      selectable: true,
    });

    this.collections.set(DEFAULT_COLLECTION_ID, {
      id: DEFAULT_COLLECTION_ID,
      name: 'Collection',
      parentId: SCENE_COLLECTION_ID,
      childIds: [],
      objectIds: [],
      collapsed: false,
      viewportVisible: true,
      renderVisible: true,
      selectable: true,
    });

    this.viewLayers = [
      {
        id: DEFAULT_VIEW_LAYER_ID,
        name: 'ViewLayer',
        excludedCollectionIds: [],
      },
    ];
    this.activeViewLayerId = DEFAULT_VIEW_LAYER_ID;
    this.activeCollectionId = DEFAULT_COLLECTION_ID;
  }

  public getRootCollection(): CollectionNode {
    return this.collections.get(SCENE_COLLECTION_ID)!;
  }

  public getCollection(id: string): CollectionNode | undefined {
    return this.collections.get(id);
  }

  public getActiveViewLayer(): ViewLayerState {
    return (
      this.viewLayers.find((vl) => vl.id === this.activeViewLayerId) ??
      this.viewLayers[0]
    );
  }

  public getCollectionsList(): CollectionNode[] {
    const ordered: CollectionNode[] = [];
    const visit = (id: string) => {
      const node = this.collections.get(id);
      if (!node) return;
      ordered.push(node);
      for (const cid of node.childIds) visit(cid);
    };
    visit(SCENE_COLLECTION_ID);
    return ordered;
  }

  public createCollection(
    name?: string,
    parentId: string = SCENE_COLLECTION_ID
  ): CollectionNode {
    const parent =
      this.collections.get(parentId) ?? this.collections.get(SCENE_COLLECTION_ID)!;

    let resolvedName = (name ?? '').trim();
    if (!resolvedName) {
      this.colCounter++;
      resolvedName = `Collection ${this.colCounter}`;
      while (this.hasCollectionNamed(resolvedName)) {
        this.colCounter++;
        resolvedName = `Collection ${this.colCounter}`;
      }
    }

    const id = `col_${Date.now().toString(36)}_${++this.colCounter}`;
    const node: CollectionNode = {
      id,
      name: resolvedName,
      parentId: parent.id,
      childIds: [],
      objectIds: [],
      collapsed: false,
      viewportVisible: true,
      renderVisible: true,
      selectable: true,
    };

    this.collections.set(id, node);
    parent.childIds.push(id);
    this.expandAncestors(id);
    this.activeCollectionId = id;
    return node;
  }

  private hasCollectionNamed(candidate: string): boolean {
    for (const col of this.collections.values()) {
      if (col.name === candidate) return true;
    }
    return false;
  }

  public renameCollection(colId: string, nextName: string): boolean {
    if (colId === SCENE_COLLECTION_ID) return false;
    const node = this.collections.get(colId);
    if (!node) return false;
    const trimmed = nextName.trim();
    if (!trimmed) return false;
    node.name = trimmed;
    return true;
  }

  public setCollectionCollapsed(colId: string, collapsed: boolean): void {
    const node = this.collections.get(colId);
    if (node) node.collapsed = collapsed;
  }

  public toggleCollectionCollapsed(colId: string): boolean {
    const node = this.collections.get(colId);
    if (!node) return false;
    node.collapsed = !node.collapsed;
    return node.collapsed;
  }

  public expandAncestors(colId: string): void {
    let cur = this.collections.get(colId);
    while (cur && cur.parentId) {
      const parent = this.collections.get(cur.parentId);
      if (parent) parent.collapsed = false;
      cur = parent;
    }
  }

  public isDescendantOf(candidateId: string, potentialAncestorId: string): boolean {
    let curId: string | null = candidateId;
    while (curId) {
      if (curId === potentialAncestorId) return true;
      const node = this.collections.get(curId);
      curId = node?.parentId ?? null;
    }
    return false;
  }

  public moveCollectionToCollection(
    colId: string,
    targetParentId: string
  ): boolean {
    if (colId === SCENE_COLLECTION_ID) return false;
    const node = this.collections.get(colId);
    const targetParent = this.collections.get(targetParentId);
    if (!node || !targetParent) return false;
    if (this.isDescendantOf(targetParentId, colId)) return false;
    if (node.parentId === targetParentId) return true;

    const oldParent = node.parentId ? this.collections.get(node.parentId) : null;
    if (oldParent) {
      oldParent.childIds = oldParent.childIds.filter((id) => id !== colId);
    }
    node.parentId = targetParentId;
    if (!targetParent.childIds.includes(colId)) {
      targetParent.childIds.push(colId);
    }
    targetParent.collapsed = false;
    return true;
  }

  /**
   * Deletes ONLY the collection container and promotes its child objects & child
   * collections up to its parent collection. Objects are NEVER deleted.
   */
  public deleteCollectionKeepObjects(colId: string): {
    deleted: boolean;
    promotedObjectCount: number;
    promotedCollectionCount: number;
  } {
    if (colId === SCENE_COLLECTION_ID) {
      return { deleted: false, promotedObjectCount: 0, promotedCollectionCount: 0 };
    }
    const node = this.collections.get(colId);
    if (!node) {
      return { deleted: false, promotedObjectCount: 0, promotedCollectionCount: 0 };
    }
    const parent =
      (node.parentId ? this.collections.get(node.parentId) : null) ??
      this.getRootCollection();

    let promotedObjects = 0;
    for (const objId of node.objectIds) {
      // Only add to parent if parent doesn't already contain it
      if (!parent.objectIds.includes(objId)) {
        parent.objectIds.push(objId);
      }
      promotedObjects++;
    }

    let promotedCols = 0;
    const insertIdx = parent.childIds.indexOf(colId);
    const filteredChildren = parent.childIds.filter((id) => id !== colId);
    const movedChildren: string[] = [];
    for (const childId of node.childIds) {
      const child = this.collections.get(childId);
      if (child) {
        child.parentId = parent.id;
        movedChildren.push(childId);
        promotedCols++;
      }
    }

    if (insertIdx >= 0) {
      filteredChildren.splice(insertIdx, 0, ...movedChildren);
    } else {
      filteredChildren.push(...movedChildren);
    }
    parent.childIds = filteredChildren;

    this.collections.delete(colId);
    for (const vl of this.viewLayers) {
      vl.excludedCollectionIds = vl.excludedCollectionIds.filter((id) => id !== colId);
    }
    if (this.activeCollectionId === colId) {
      this.activeCollectionId = parent.id;
    }

    return {
      deleted: true,
      promotedObjectCount: promotedObjects,
      promotedCollectionCount: promotedCols,
    };
  }

  public getObjectCollections(objId: string): string[] {
    const result: string[] = [];
    for (const col of this.collections.values()) {
      if (col.objectIds.includes(objId)) result.push(col.id);
    }
    return result;
  }

  public assignNewObjectToActiveCollection(objId: string): string {
    const target =
      this.collections.get(this.activeCollectionId) ??
      this.collections.get(DEFAULT_COLLECTION_ID) ??
      this.getRootCollection();
    if (!target.objectIds.includes(objId)) {
      target.objectIds.push(objId);
    }
    return target.id;
  }

  public moveObjectsToCollection(objIds: string[], targetColId: string): boolean {
    const target = this.collections.get(targetColId);
    if (!target || objIds.length === 0) return false;
    const objSet = new Set(objIds);

    for (const col of this.collections.values()) {
      col.objectIds = col.objectIds.filter((id) => !objSet.has(id));
    }
    for (const objId of objIds) {
      if (!target.objectIds.includes(objId)) {
        target.objectIds.push(objId);
      }
    }
    this.expandAncestors(targetColId);
    target.collapsed = false;
    this.activeCollectionId = targetColId;
    return true;
  }

  public linkObjectsToCollection(objIds: string[], targetColId: string): number {
    const target = this.collections.get(targetColId);
    if (!target || objIds.length === 0) return 0;
    let added = 0;
    for (const objId of objIds) {
      if (!target.objectIds.includes(objId)) {
        target.objectIds.push(objId);
        added++;
      }
    }
    this.expandAncestors(targetColId);
    target.collapsed = false;
    return added;
  }

  public unlinkObjectFromCollection(
    objId: string,
    colId: string
  ): { unlinked: boolean; movedToSceneRoot: boolean } {
    const col = this.collections.get(colId);
    if (!col || !col.objectIds.includes(objId)) {
      return { unlinked: false, movedToSceneRoot: false };
    }
    const memberships = this.getObjectCollections(objId);
    if (memberships.length > 1) {
      col.objectIds = col.objectIds.filter((id) => id !== objId);
      return { unlinked: true, movedToSceneRoot: false };
    }

    // Object is only in this one collection: if it's not Scene Collection, move to Scene Collection;
    // never drop an existing object completely out of Scene Collection.
    if (colId !== SCENE_COLLECTION_ID) {
      col.objectIds = col.objectIds.filter((id) => id !== objId);
      const root = this.getRootCollection();
      if (!root.objectIds.includes(objId)) {
        root.objectIds.push(objId);
      }
      return { unlinked: true, movedToSceneRoot: true };
    }

    return { unlinked: false, movedToSceneRoot: false };
  }

  public syncWithSceneObjects(items: SceneObjectItem[]): void {
    const validIds = new Set(items.map((i) => i.id));
    const presentInCollections = new Set<string>();

    for (const col of this.collections.values()) {
      col.objectIds = col.objectIds.filter((id) => validIds.has(id));
      for (const id of col.objectIds) {
        presentInCollections.add(id);
      }
    }

    for (const item of items) {
      if (!presentInCollections.has(item.id)) {
        this.assignNewObjectToActiveCollection(item.id);
      }
    }
  }

  public getCollectionSummary(
    colId: string,
    itemMap: Map<string, SceneObjectItem>
  ): CollectionSummaryCounts {
    const counts: CollectionSummaryCounts = {
      collections: 0,
      mesh: 0,
      curve: 0,
      surface: 0,
      text: 0,
      metaball: 0,
      volume: 0,
      armature: 0,
      light: 0,
      camera: 0,
      empty: 0,
      lattice: 0,
      environment: 0,
      totalObjects: 0,
    };

    const start = this.collections.get(colId);
    if (!start) return counts;

    const seenObjects = new Set<string>();
    const visit = (id: string, isRootSelf: boolean) => {
      const node = this.collections.get(id);
      if (!node) return;
      if (!isRootSelf) counts.collections++;
      for (const oid of node.objectIds) {
        if (seenObjects.has(oid)) continue;
        const item = itemMap.get(oid);
        if (!item) continue;
        seenObjects.add(oid);
        counts.totalObjects++;
        counts[item.type]++;
      }
      for (const cid of node.childIds) {
        visit(cid, false);
      }
    };

    visit(colId, true);
    return counts;
  }

  // =========================================================================
  // VIEW LAYERS & RESTRICTION / VISIBILITY COMPUTATION
  // =========================================================================

  public addViewLayer(name?: string): ViewLayerState {
    let resolvedName = (name ?? '').trim();
    if (!resolvedName) {
      const padded = String(this.vlCounter++).padStart(3, '0');
      resolvedName = `ViewLayer.${padded}`;
      while (this.viewLayers.some((v) => v.name === resolvedName)) {
        const nextPad = String(this.vlCounter++).padStart(3, '0');
        resolvedName = `ViewLayer.${nextPad}`;
      }
    }
    const current = this.getActiveViewLayer();
    const id = `vl_${Date.now().toString(36)}_${this.vlCounter}`;
    const vl: ViewLayerState = {
      id,
      name: resolvedName,
      excludedCollectionIds: current ? [...current.excludedCollectionIds] : [],
    };
    this.viewLayers.push(vl);
    this.activeViewLayerId = id;
    return vl;
  }

  public setActiveViewLayer(id: string): boolean {
    if (!this.viewLayers.some((v) => v.id === id)) return false;
    this.activeViewLayerId = id;
    return true;
  }

  public deleteViewLayer(id: string): boolean {
    if (this.viewLayers.length <= 1) return false;
    const idx = this.viewLayers.findIndex((v) => v.id === id);
    if (idx === -1) return false;
    this.viewLayers.splice(idx, 1);
    if (this.activeViewLayerId === id) {
      this.activeViewLayerId = this.viewLayers[Math.max(0, idx - 1)].id;
    }
    return true;
  }

  public isCollectionEnabledInViewLayer(
    colId: string,
    viewLayerId: string = this.activeViewLayerId
  ): boolean {
    if (colId === SCENE_COLLECTION_ID) return true;
    const vl =
      this.viewLayers.find((v) => v.id === viewLayerId) ?? this.getActiveViewLayer();
    return !vl.excludedCollectionIds.includes(colId);
  }

  public toggleCollectionEnabledInViewLayer(
    colId: string,
    viewLayerId: string = this.activeViewLayerId
  ): boolean {
    if (colId === SCENE_COLLECTION_ID) return true;
    const vl =
      this.viewLayers.find((v) => v.id === viewLayerId) ?? this.getActiveViewLayer();
    const idx = vl.excludedCollectionIds.indexOf(colId);
    if (idx === -1) {
      vl.excludedCollectionIds.push(colId);
      return false;
    } else {
      vl.excludedCollectionIds.splice(idx, 1);
      return true;
    }
  }

  public toggleCollectionViewportVisibility(colId: string): boolean {
    const col = this.collections.get(colId);
    if (!col || colId === SCENE_COLLECTION_ID) return true;
    col.viewportVisible = !col.viewportVisible;
    return col.viewportVisible;
  }

  public toggleCollectionRenderVisibility(colId: string): boolean {
    const col = this.collections.get(colId);
    if (!col || colId === SCENE_COLLECTION_ID) return true;
    col.renderVisible = !col.renderVisible;
    return col.renderVisible;
  }

  public toggleCollectionSelectable(colId: string): boolean {
    const col = this.collections.get(colId);
    if (!col || colId === SCENE_COLLECTION_ID) return true;
    col.selectable = !col.selectable;
    return col.selectable;
  }

  private getCollectionPathFlags(
    colId: string,
    viewLayer: ViewLayerState
  ): {
    includedInViewLayer: boolean;
    viewportVisible: boolean;
    renderVisible: boolean;
    selectable: boolean;
  } {
    let includedInViewLayer = true;
    let viewportVisible = true;
    let renderVisible = true;
    let selectable = true;

    let curId: string | null = colId;
    while (curId) {
      const col = this.collections.get(curId);
      if (!col) break;
      if (
        curId !== SCENE_COLLECTION_ID &&
        viewLayer.excludedCollectionIds.includes(curId)
      ) {
        includedInViewLayer = false;
      }
      if (!col.viewportVisible) viewportVisible = false;
      if (!col.renderVisible) renderVisible = false;
      if (!col.selectable) selectable = false;
      curId = col.parentId;
    }

    return {
      includedInViewLayer,
      viewportVisible: includedInViewLayer && viewportVisible,
      renderVisible: includedInViewLayer && renderVisible,
      selectable: includedInViewLayer && viewportVisible && selectable,
    };
  }

  public getObjectEffectiveState(
    item: SceneObjectItem,
    viewLayerId: string = this.activeViewLayerId
  ): ObjectEffectiveState {
    const vl =
      this.viewLayers.find((v) => v.id === viewLayerId) ?? this.getActiveViewLayer();
    const linked = this.getObjectCollections(item.id);
    if (linked.length === 0) {
      const objVp = item.visible !== false;
      const objRender = item.renderVisible !== false;
      const objSel = objVp && item.selectable !== false;
      return {
        includedInViewLayer: true,
        viewportVisible: objVp,
        renderVisible: objRender,
        selectable: objSel,
        linkedCollectionIds: [],
      };
    }

    let anyIncluded = false;
    let anyViewportPath = false;
    let anyRenderPath = false;
    let anySelectablePath = false;

    for (const cid of linked) {
      const path = this.getCollectionPathFlags(cid, vl);
      if (path.includedInViewLayer) anyIncluded = true;
      if (path.viewportVisible) anyViewportPath = true;
      if (path.renderVisible) anyRenderPath = true;
      if (path.selectable) anySelectablePath = true;
    }

    const objVp = item.visible !== false;
    const objRender = item.renderVisible !== false;
    const objSel = item.selectable !== false;

    return {
      includedInViewLayer: anyIncluded,
      viewportVisible: anyViewportPath && objVp,
      renderVisible: anyRenderPath && objRender,
      selectable: anySelectablePath && objVp && objSel,
      linkedCollectionIds: linked,
    };
  }
}
