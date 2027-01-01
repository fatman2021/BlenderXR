/**
 * Interactive Hyrule Loot & Item-Acquisition Studio Overlay.
 * Provides playable access to all 20 core 3D Zelda acquisition methods (OoT → TotK),
 * persistent inventory & Fuse/Upgrade crafting, Trading Sequence tracker,
 * and a Classic vs. Open-World title comparison matrix.
 */

import {
  BIGGORON_TRADE_CHAIN,
  COOKING_RECIPES,
  INVENTORY_STYLE_COMPARISON,
  MATERIAL_LABELS,
  SHOP_CATALOG,
  ZELDA_CATEGORIES,
  ZELDA_LOOT_METHODS,
  cloneZeldaInventory,
  createInitialZeldaInventory,
  evaluateZeldaPacingStatus,
  exchangeSpiritOrbsForHeart,
  executeZeldaLootAction,
  getCatalogProgress,
  getEquippedWeapon,
  setZeldaPacingConfig,
  type LootActionOutcome,
  type LootCategoryId,
  type LootMethodId,
  type ZeldaGameCode,
  type ZeldaInventoryState,
} from './zeldaLootEngine';
import {
  GENRE_ECONOMY_ORDER,
  GENRE_ECONOMY_PROFILES,
  type EquipmentSlotMode,
  type GenreEconomyId,
} from './progressionPacingEngine';

const STORAGE_KEY = 'blender_xr_zelda_loot_v1';
const GAME_CODES: ReadonlyArray<ZeldaGameCode> = ['OoT', 'MM', 'WW', 'TP', 'SS', 'BotW', 'TotK'];

let activeModalEl: HTMLElement | null = null;
let sharedState: ZeldaInventoryState | null = null;

function loadState(): ZeldaInventoryState {
  if (sharedState) return sharedState;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ZeldaInventoryState;
      if (typeof parsed.rupees === 'number' && Array.isArray(parsed.weapons)) {
        sharedState = parsed;
        return sharedState;
      }
    }
  } catch {
    // ignore storage errors
  }
  sharedState = createInitialZeldaInventory();
  return sharedState;
}

function saveState(state: ZeldaInventoryState): void {
  sharedState = state;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function closeZeldaLootModal(): void {
  if (activeModalEl) {
    activeModalEl.remove();
    activeModalEl = null;
  }
}

export function openZeldaLootModal(): void {
  if (activeModalEl) {
    closeZeldaLootModal();
    return;
  }

  let state = cloneZeldaInventory(loadState());
  let activeTab: 'all' | LootCategoryId | 'compare' = 'all';
  let lastOutcome: LootActionOutcome | null = null;
  let chestVariant: 'standard' | 'locked' | 'puzzle' = 'standard';
  let shopItemId: string = SHOP_CATALOG[0].id;
  let recipeId: string = COOKING_RECIPES[0].id;
  let fuseMaterialId = 'amber_ore';

  const backdrop = document.createElement('div');
  backdrop.id = 'zelda-loot-modal';
  backdrop.style.cssText =
    'position:fixed;inset:0;z-index:9999;background:rgba(2,6,23,0.80);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:18px;font-family:ui-sans-serif,system-ui,sans-serif;color:#f1f5f9;';

  const panel = document.createElement('div');
  panel.style.cssText =
    'width:min(1120px,96vw);max-height:92vh;overflow:auto;background:#0f172a;border:1px solid rgba(251,191,36,0.45);border-radius:12px;box-shadow:0 24px 64px rgba(0,0,0,0.62);padding:16px 18px;display:flex;flex-direction:column;gap:12px;';
  backdrop.appendChild(panel);
  backdrop.addEventListener('click', (ev) => {
    if (ev.target === backdrop) closeZeldaLootModal();
  });

  const handleAction = (methodId: LootMethodId) => {
    const res = executeZeldaLootAction(state, methodId, {
      chestVariant,
      shopItemId,
      recipeId,
      fuseMaterialId,
      raffleBid: 20,
    });
    state = res.nextState;
    lastOutcome = res.outcome;
    saveState(state);
    render();
  };

  const render = () => {
    panel.innerHTML = '';
    const prog = getCatalogProgress(state);
    const weapon = getEquippedWeapon(state);

    // Header
    const header = document.createElement('div');
    header.style.cssText =
      'display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid rgba(148,163,184,0.2);padding-bottom:10px;';
    header.innerHTML = `
      <div>
        <div style="font-size:15px;font-weight:700;color:#fbbf24;letter-spacing:0.02em;">Hyrule Loot &amp; Item-Acquisition Studio</div>
        <div style="font-size:11px;color:#94a3b8;">20 core 3D Zelda methods (OoT → TotK) · persistent pouch · Fuse &amp; upgrades · auto-climb ready (ladders, stone walls, vines)</div>
      </div>
    `;
    const headerActions = document.createElement('div');
    headerActions.style.cssText = 'display:flex;gap:8px;align-items:center;';
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.textContent = 'Reset Pack';
    resetBtn.style.cssText =
      'padding:5px 10px;border-radius:6px;border:1px solid rgba(248,113,113,0.4);background:rgba(127,29,29,0.35);color:#fecaca;cursor:pointer;font-size:11px;';
    resetBtn.addEventListener('click', () => {
      state = createInitialZeldaInventory();
      lastOutcome = null;
      saveState(state);
      render();
    });
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = 'Close';
    closeBtn.style.cssText =
      'padding:5px 12px;border-radius:6px;border:1px solid rgba(148,163,184,0.35);background:#1e293b;color:#f8fafc;cursor:pointer;font-size:12px;';
    closeBtn.addEventListener('click', closeZeldaLootModal);
    headerActions.append(resetBtn, closeBtn);
    header.appendChild(headerActions);
    panel.appendChild(header);

    // Compact Stats Strip
    const statsBar = document.createElement('div');
    statsBar.style.cssText =
      'display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;background:#020617;border:1px solid rgba(148,163,184,0.2);border-radius:8px;padding:8px 10px;';
    const statItems: Array<[string, string, string]> = [
      ['Hearts', `${state.hearts}/${state.maxHearts} (${state.heartPieces}/4 pcs)`, '#f87171'],
      ['Rupees', `${state.rupees}`, '#34d399'],
      ['Spirit Orbs', `${state.spiritOrbs}/4`, '#60a5fa'],
      ['Small Keys', `${state.smallKeys}`, '#fbbf24'],
      ['Bottles', `${state.bottles.fairy}F · ${state.bottles.redPotion}P · ${state.bottles.empty}E`, '#c084fc'],
      ['Methods Used', `${prog.usedCount}/${prog.totalMethods} (${prog.completionPct}%)`, '#38bdf8'],
    ];
    for (const [label, val, color] of statItems) {
      const box = document.createElement('div');
      box.innerHTML = `<div style="font-size:10px;color:#94a3b8;text-transform:uppercase;letter-spacing:0.04em;">${label}</div><div style="font-size:13px;font-weight:700;color:${color};">${val}</div>`;
      statsBar.appendChild(box);
    }
    if (state.spiritOrbs >= 4) {
      const orbBtn = document.createElement('button');
      orbBtn.type = 'button';
      orbBtn.textContent = '4 Orbs → +1 Heart';
      orbBtn.style.cssText =
        'padding:4px 8px;border-radius:6px;border:1px solid #60a5fa;background:rgba(37,99,235,0.28);color:#dbeafe;cursor:pointer;font-size:11px;font-weight:600;align-self:center;';
      orbBtn.addEventListener('click', () => {
        const res = exchangeSpiritOrbsForHeart(state);
        state = res.nextState;
        lastOutcome = res.outcome;
        saveState(state);
        render();
      });
      statsBar.appendChild(orbBtn);
    }
    panel.appendChild(statsBar);

    // Equipped weapon + Outcome Banner
    const statusRow = document.createElement('div');
    statusRow.style.cssText = 'display:grid;grid-template-columns:1fr 1.25fr;gap:10px;';
    const equipBox = document.createElement('div');
    equipBox.style.cssText =
      'background:rgba(30,41,59,0.55);border:1px solid rgba(148,163,184,0.22);border-radius:8px;padding:8px 10px;font-size:11px;line-height:1.45;';
    const pacingStatus = evaluateZeldaPacingStatus(state);
    equipBox.innerHTML = weapon
      ? `<div style="color:#fbbf24;font-weight:700;">Equipped: ${weapon.name}${weapon.upgradeLevel ? ` +${weapon.upgradeLevel}` : ''}${weapon.fusedWith ? ` · Fused: ${weapon.fusedWith}` : ''}</div>
         <div style="color:#cbd5e1;">Power: <strong>${weapon.baseDamage + weapon.bonusDamage}</strong> · Durability: <strong>${weapon.durability}/${weapon.maxDurability}</strong> · Shield: <strong>${state.shields[state.shields.length - 1] ?? 'None'}</strong></div>
         <div style="color:#94a3b8;">Trade Chain: ${state.tradeStepIndex}/${BIGGORON_TRADE_CHAIN.length} · Tools: ${state.runesAndTools.join(', ')}</div>
         <div style="color:#7dd3fc;margin-top:4px;font-size:10px;">Mount: <strong>${pacingStatus.mount.activeMount.label}</strong> (${pacingStatus.mount.activeMount.speedMult}×) · Obj run: ${pacingStatus.mount.objectiveRunTimeSec}s / ${pacingStatus.mount.thresholdSec}s · Slots: <strong>${pacingStatus.slotCount}</strong> (×${pacingStatus.slotStatWeight} wt)</div>`
      : '<div style="color:#94a3b8;">No weapon equipped.</div>';
    const paceRow = document.createElement('div');
    paceRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;align-items:center;';
    const genreSel = document.createElement('select');
    genreSel.setAttribute('aria-label', 'Genre Economy');
    genreSel.style.cssText = 'background:#020617;color:#e2e8f0;border:1px solid rgba(148,163,184,0.35);border-radius:4px;padding:2px 6px;font-size:10px;';
    for (const gid of GENRE_ECONOMY_ORDER) {
      const opt = document.createElement('option');
      opt.value = gid;
      opt.textContent = GENRE_ECONOMY_PROFILES[gid].shortLabel;
      if (gid === pacingStatus.genre) opt.selected = true;
      genreSel.appendChild(opt);
    }
    genreSel.addEventListener('change', () => {
      state = setZeldaPacingConfig(state, { genreEconomy: genreSel.value as GenreEconomyId });
      saveState(state);
      render();
    });
    const slotBtn = document.createElement('button');
    slotBtn.type = 'button';
    slotBtn.textContent = pacingStatus.slotMode === 'unified_3' ? 'Slots: 3 Unified ⇄' : 'Slots: 12 Granular ⇄';
    slotBtn.style.cssText = 'background:#1e293b;color:#e2e8f0;border:1px solid rgba(56,189,248,0.45);border-radius:4px;padding:2px 6px;font-size:10px;cursor:pointer;';
    slotBtn.addEventListener('click', () => {
      const nextMode: EquipmentSlotMode = pacingStatus.slotMode === 'unified_3' ? 'granular_12' : 'unified_3';
      state = setZeldaPacingConfig(state, { slotMode: nextMode });
      saveState(state);
      render();
    });
    const biasTag = document.createElement('span');
    biasTag.style.cssText = 'color:#94a3b8;font-size:10px;';
    biasTag.textContent = `Upgrade vs Drop: ${Math.round(pacingStatus.upgradeVsDropBias * 100)}% mat`;
    paceRow.append(genreSel, slotBtn, biasTag);
    equipBox.appendChild(paceRow);
    statusRow.appendChild(equipBox);

    const outcomeBox = document.createElement('div');
    outcomeBox.id = 'zelda-last-outcome';
    const ocColor = lastOutcome ? (lastOutcome.ok ? '#34d399' : '#f87171') : '#94a3b8';
    outcomeBox.style.cssText = `background:rgba(2,6,23,0.72);border:1px solid ${lastOutcome ? (lastOutcome.ok ? 'rgba(52,211,153,0.45)' : 'rgba(248,113,113,0.45)') : 'rgba(148,163,184,0.2)'};border-radius:8px;padding:8px 10px;font-size:11px;line-height:1.45;`;
    outcomeBox.innerHTML = lastOutcome
      ? `<div style="font-weight:700;color:${ocColor};">${lastOutcome.headline}</div>
         <div style="color:#cbd5e1;">${lastOutcome.detail}</div>
         ${lastOutcome.rewards.length ? `<div style="color:#fde68a;margin-top:2px;">${lastOutcome.rewards.join(' · ')}</div>` : ''}`
      : `<div style="font-weight:600;color:#cbd5e1;">Ready to explore!</div>
         <div style="color:#94a3b8;">Click any method below to open chests, smash pots, trade toward Biggoron’s Sword, brew elixirs, Fuse materials, or tap Amiibo.</div>`;
    statusRow.appendChild(outcomeBox);
    panel.appendChild(statusRow);

    // Tabs
    const tabBar = document.createElement('div');
    tabBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;';
    const tabs: Array<{ id: typeof activeTab; label: string }> = [
      { id: 'all', label: 'All Methods (20)' },
      ...ZELDA_CATEGORIES.map((c) => ({
        id: c.id as typeof activeTab,
        label: `${c.label} (${ZELDA_LOOT_METHODS.filter((m) => m.category === c.id).length})`,
      })),
      { id: 'compare', label: 'Classic vs Open-World Matrix' },
    ];
    for (const t of tabs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = t.label;
      btn.dataset.zeldaTab = t.id;
      const isAct = activeTab === t.id;
      btn.style.cssText = `padding:5px 10px;border-radius:6px;cursor:pointer;font-size:11px;font-weight:600;border:1px solid ${isAct ? '#fbbf24' : 'rgba(148,163,184,0.28)'};background:${isAct ? 'rgba(251,191,36,0.18)' : '#1e293b'};color:${isAct ? '#fef08a' : '#cbd5e1'};`;
      btn.addEventListener('click', () => {
        activeTab = t.id;
        render();
      });
      tabBar.appendChild(btn);
    }
    panel.appendChild(tabBar);

    if (activeTab === 'compare') {
      // Comparison Table + Title Matrix
      const compWrap = document.createElement('div');
      compWrap.style.cssText = 'display:flex;flex-direction:column;gap:12px;';

      const styleTable = document.createElement('table');
      styleTable.style.cssText = 'width:100%;border-collapse:collapse;font-size:11px;background:#020617;border-radius:8px;overflow:hidden;';
      styleTable.innerHTML = `
        <thead>
          <tr style="background:#1e293b;color:#fbbf24;text-align:left;">
            <th style="padding:8px;">System Aspect</th>
            <th style="padding:8px;">Classic Dungeon Key-Items (OoT → SS)</th>
            <th style="padding:8px;">Open-World Durability &amp; Fuse (BotW / TotK)</th>
          </tr>
        </thead>
        <tbody>
          ${INVENTORY_STYLE_COMPARISON.map(
            (r) => `<tr style="border-top:1px solid rgba(148,163,184,0.16);">
              <td style="padding:8px;font-weight:700;color:#f8fafc;">${r.aspect}</td>
              <td style="padding:8px;color:#cbd5e1;">${r.classic}</td>
              <td style="padding:8px;color:#93c5fd;">${r.openWorld}</td>
            </tr>`
          ).join('')}
        </tbody>
      `;
      compWrap.appendChild(styleTable);

      const matTable = document.createElement('table');
      matTable.style.cssText = 'width:100%;border-collapse:collapse;font-size:10.5px;background:#020617;border-radius:8px;overflow:hidden;';
      matTable.innerHTML = `
        <thead>
          <tr style="background:#1e293b;color:#34d399;text-align:left;">
            <th style="padding:6px 8px;">Method</th>
            ${GAME_CODES.map((g) => `<th style="padding:6px;text-align:center;">${g}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${ZELDA_LOOT_METHODS.map(
            (m) => `<tr style="border-top:1px solid rgba(148,163,184,0.12);">
              <td style="padding:5px 8px;color:#f1f5f9;">${m.title}</td>
              ${GAME_CODES.map(
                (g) =>
                  `<td style="padding:5px;text-align:center;color:${m.titles.includes(g) ? '#34d399' : '#334155'};font-weight:700;">${m.titles.includes(g) ? '✓' : '·'}</td>`
              ).join('')}
            </tr>`
          ).join('')}
        </tbody>
      `;
      compWrap.appendChild(matTable);
      panel.appendChild(compWrap);
    } else {
      // Action Card Grid
      const visible =
        activeTab === 'all'
          ? ZELDA_LOOT_METHODS
          : ZELDA_LOOT_METHODS.filter((m) => m.category === activeTab);
      const grid = document.createElement('div');
      grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(248px,1fr));gap:10px;';

      for (const m of visible) {
        const cat = ZELDA_CATEGORIES.find((c) => c.id === m.category)!;
        const uses = state.completedMethods[m.id] ?? 0;
        const card = document.createElement('div');
        card.style.cssText = `background:rgba(15,23,42,0.92);border:1px solid ${uses > 0 ? cat.accent : 'rgba(148,163,184,0.24)'};border-radius:9px;padding:10px;display:flex;flex-direction:column;gap:6px;`;

        const head = document.createElement('div');
        head.style.cssText = 'display:flex;justify-content:space-between;align-items:flex-start;gap:6px;';
        head.innerHTML = `<div style="font-size:12px;font-weight:700;color:${cat.accent};line-height:1.25;">${m.title}</div>
          <span style="font-size:10px;color:#94a3b8;white-space:nowrap;">${uses > 0 ? `×${uses}` : m.titles.slice(0, 2).join('/')}</span>`;
        card.appendChild(head);

        const desc = document.createElement('div');
        desc.style.cssText = 'font-size:10.5px;color:#cbd5e1;line-height:1.38;flex:1;';
        desc.textContent = m.summary;
        card.appendChild(desc);

        // Method-specific inline selectors
        if (m.id === 'treasure_chest') {
          const sel = document.createElement('select');
          sel.style.cssText = 'background:#020617;color:#f8fafc;border:1px solid rgba(148,163,184,0.3);border-radius:5px;padding:3px 6px;font-size:10.5px;';
          for (const [val, txt] of [
            ['standard', 'Standard Chest'],
            ['locked', 'Locked Chest (1 Key)'],
            ['puzzle', 'Puzzle-Locked Chest'],
          ]) {
            const opt = document.createElement('option');
            opt.value = val;
            opt.textContent = txt;
            opt.selected = chestVariant === val;
            sel.appendChild(opt);
          }
          sel.addEventListener('change', () => {
            chestVariant = sel.value as typeof chestVariant;
          });
          card.appendChild(sel);
        } else if (m.id === 'shops_merchants') {
          const sel = document.createElement('select');
          sel.style.cssText = 'background:#020617;color:#f8fafc;border:1px solid rgba(148,163,184,0.3);border-radius:5px;padding:3px 6px;font-size:10.5px;';
          for (const item of SHOP_CATALOG) {
            const opt = document.createElement('option');
            opt.value = item.id;
            opt.textContent = `${item.vendor}: ${item.name} (${item.costRupees}R)`;
            opt.selected = shopItemId === item.id;
            sel.appendChild(opt);
          }
          sel.addEventListener('change', () => {
            shopItemId = sel.value;
          });
          card.appendChild(sel);
        } else if (m.id === 'cooking_brewing') {
          const sel = document.createElement('select');
          sel.style.cssText = 'background:#020617;color:#f8fafc;border:1px solid rgba(148,163,184,0.3);border-radius:5px;padding:3px 6px;font-size:10.5px;';
          for (const rec of COOKING_RECIPES) {
            const opt = document.createElement('option');
            opt.value = rec.id;
            opt.textContent = `${rec.name} (+${rec.heartsRestored}♥)`;
            opt.selected = recipeId === rec.id;
            sel.appendChild(opt);
          }
          sel.addEventListener('change', () => {
            recipeId = sel.value;
          });
          card.appendChild(sel);
        } else if (m.id === 'fuse_and_build') {
          const sel = document.createElement('select');
          sel.style.cssText = 'background:#020617;color:#f8fafc;border:1px solid rgba(148,163,184,0.3);border-radius:5px;padding:3px 6px;font-size:10.5px;';
          for (const [val, txt] of [
            ['amber_ore', 'Fuse: Amber Ore (+5 DMG)'],
            ['monster_part', 'Fuse: Monster Fang (+6 DMG)'],
            ['branch', 'Fuse: Tree Branch (+2 DMG)'],
            ['ancient_core', 'Fuse: Ancient Core (+10 DMG)'],
            ['lynel_horn', 'Fuse: Lynel Horn (+14 DMG)'],
            ['zonai', 'Zonai Dispenser & Ultrahand Rig'],
          ]) {
            const opt = document.createElement('option');
            opt.value = val;
            opt.textContent = txt;
            opt.selected = fuseMaterialId === val;
            sel.appendChild(opt);
          }
          sel.addEventListener('change', () => {
            fuseMaterialId = sel.value;
          });
          card.appendChild(sel);
        }

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.dataset.zeldaAction = m.id;
        btn.textContent =
          m.id === 'trading_sequence'
            ? `${m.actionLabel} (${state.tradeStepIndex}/${BIGGORON_TRADE_CHAIN.length})`
            : m.actionLabel;
        btn.style.cssText = `padding:5px 8px;border-radius:6px;border:1px solid ${cat.accent};background:rgba(30,41,59,0.85);color:#f8fafc;cursor:pointer;font-size:11px;font-weight:600;`;
        btn.addEventListener('click', () => handleAction(m.id));
        card.appendChild(btn);

        grid.appendChild(card);
      }
      panel.appendChild(grid);
    }

    // Compact Materials Pouch footer
    const pouch = document.createElement('div');
    pouch.style.cssText =
      'background:#020617;border:1px solid rgba(148,163,184,0.18);border-radius:8px;padding:8px 10px;font-size:10.5px;color:#cbd5e1;display:flex;flex-wrap:wrap;gap:6px 12px;';
    const mats = Object.entries(state.materials).filter(([, v]) => v > 0);
    pouch.innerHTML = `<strong style="color:#fbbf24;">Pouch:</strong> ${
      mats.length
        ? mats.map(([k, v]) => `<span>${MATERIAL_LABELS[k] ?? k}: <strong style="color:#f8fafc;">${v}</strong></span>`).join('')
        : '<span>Empty</span>'
    }`;
    panel.appendChild(pouch);
  };

  render();
  document.body.appendChild(backdrop);
  activeModalEl = backdrop;
}
