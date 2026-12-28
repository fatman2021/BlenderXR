/**
 * Synchronized 2D Hybrid Viewport & Schematic/CRT Canvas Renderer.
 * Renders the 2D interactive mirror alongside the live 3D WebGL scene for:
 *   - `hybrid_endless`: Live 2D World Slice & Biome Map + Roblox & Robot Odyssey Overlays (click to mine/place/jump!)
 *   - `hybrid_game`: Live 2D Apple II 6-Color Hi-Res Tactical Radar & Turret Link Map
 *   - `worcester_walkthrough`: Live 2D CAD/SCADA Thermal Loop Floorplan (click any zone to teleport!)
 */

import { APPLE2_PALETTE } from './robotOdysseyEngine';
import {
  HybridEndlessWorldState,
  HybridGameState,
  extractHybrid2DCrossSection,
  extractHybrid2DSlice,
  getEndlessUnderworldRoom,
} from './hybridWorldEngine';
import {
  WorcesterWalkthroughState,
  teleportToWorcesterWaypoint,
} from './worcesterWalkthroughEngine';
import { getWonderlandCharactersInRoom } from './wonderlandCharacters';

export interface Hybrid2DCallbacks {
  onEndlessCellClick?: (wx: number, wz: number, altAction: boolean, wy?: number) => void;
  onEndlessUnderworldStep?: (dx: number, dy: number) => void;
  onEndlessUnderworldTransport?: () => void;
  onWorcesterTeleport?: (waypointId: string) => void;
  onGameMinimapClick?: (wx: number, wz: number) => void;
}

export class Hybrid2DViewport {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: Hybrid2DCallbacks;
  private activeMode: 'hybrid_endless' | 'hybrid_game' | 'worcester_walkthrough' = 'hybrid_endless';

  private lastEndless: HybridEndlessWorldState | null = null;
  private lastGame: HybridGameState | null = null;
  private lastWorcester: WorcesterWalkthroughState | null = null;

  public readonly w = 320;
  public readonly h = 320;

  constructor(canvas: HTMLCanvasElement, callbacks: Hybrid2DCallbacks) {
    this.canvas = canvas;
    this.canvas.width = this.w;
    this.canvas.height = this.h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');
    this.ctx = ctx;
    this.callbacks = callbacks;

    this.canvas.addEventListener('click', (e) => this.handleClick(e, false));
    this.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      this.handleClick(e, true);
    });
  }

  private handleClick(e: MouseEvent, isRight: boolean): void {
    const rect = this.canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * this.w;
    const cy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * this.h;

    if (this.activeMode === 'hybrid_endless' && this.lastEndless) {
      if (this.lastEndless.player.sliceViewMode === 'underworld') {
        const uw = this.lastEndless.underworld ?? { rx: 0, rz: 0, px: 10, py: 6, crystalsCollected: 0, discoveredRooms: [], collectedKeys: [], sentries: [] };
        const room = getEndlessUnderworldRoom(uw.rx, uw.rz, this.lastEndless.seed, uw.collectedKeys);
        const tileW = this.w / 20;
        const tileH = (this.h - 22) / 12;
        const tx = Math.max(0, Math.min(19, Math.floor(cx / tileW)));
        const ty = Math.max(0, Math.min(11, Math.floor(cy / tileH)));
        if (isRight || (tx === room.transporterPos.x && ty === room.transporterPos.y && Math.abs(uw.px - tx) <= 1 && Math.abs(uw.py - ty) <= 1)) {
          this.callbacks.onEndlessUnderworldTransport?.();
          return;
        }
        const ddx = tx - uw.px;
        const ddy = ty - uw.py;
        if (ddx === 0 && ddy === 0) {
          this.callbacks.onEndlessUnderworldTransport?.();
          return;
        }
        if (Math.abs(ddx) >= Math.abs(ddy)) {
          this.callbacks.onEndlessUnderworldStep?.(Math.sign(ddx), 0);
        } else {
          this.callbacks.onEndlessUnderworldStep?.(0, Math.sign(ddy));
        }
        return;
      }
      const radius = 10;
      const gridSpan = radius * 2 + 1;
      const cellPx = this.w / gridSpan;
      const dx = Math.floor(cx / cellPx) - radius;
      const wx = Math.floor(this.lastEndless.player.x) + dx;
      if (this.lastEndless.player.sliceViewMode === 'cross_section') {
        const rows = 23; // Y=16 down to -6
        const cellH = (this.h - 20) / rows;
        const ry = Math.max(0, Math.min(rows - 1, Math.floor(cy / cellH)));
        const wy = 16 - ry;
        const wz = Math.floor(this.lastEndless.player.z) + this.lastEndless.player.sliceOffsetY;
        this.callbacks.onEndlessCellClick?.(wx, wz, isRight, wy);
      } else {
        const dz = Math.floor(cy / cellPx) - radius;
        const wz = Math.floor(this.lastEndless.player.z) + dz;
        this.callbacks.onEndlessCellClick?.(wx, wz, isRight);
      }
    } else if (this.activeMode === 'worcester_walkthrough' && this.lastWorcester) {
      // Map click in CAD floorplan [-18..+18] x [-14..+14] to nearest waypoint
      const wx = ((cx / this.w) - 0.5) * 36;
      const wz = ((cy / this.h) - 0.5) * 28;
      let best = this.lastWorcester.waypoints[0];
      let bestD = Infinity;
      for (const wp of this.lastWorcester.waypoints) {
        const d = Math.hypot(wp.x - wx, wp.z - wz);
        if (d < bestD) {
          bestD = d;
          best = wp;
        }
      }
      if (best) {
        teleportToWorcesterWaypoint(this.lastWorcester, best.id);
        this.callbacks.onWorcesterTeleport?.(best.id);
      }
    } else if (this.activeMode === 'hybrid_game' && this.lastGame) {
      const r = this.lastGame.arenaRadius;
      const wx = ((cx / this.w) - 0.5) * (r * 2);
      const wz = ((cy / this.h) - 0.5) * (r * 2);
      this.callbacks.onGameMinimapClick?.(wx, wz);
    }
  }

  public drawEndless(world: HybridEndlessWorldState): void {
    this.activeMode = 'hybrid_endless';
    this.lastEndless = world;
    const ctx = this.ctx;
    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, this.w, this.h);

    if (world.player.sliceViewMode === 'underworld') {
      const uw = world.underworld ?? {
        rx: 0,
        rz: 0,
        px: 10,
        py: 6,
        crystalsCollected: 0,
        discoveredRooms: ['0,0'],
        collectedKeys: [],
        sentries: [],
      };
      const room = getEndlessUnderworldRoom(uw.rx, uw.rz, world.seed, uw.collectedKeys, Boolean(uw.aliceMode));
      ctx.fillStyle = APPLE2_PALETTE.black;
      ctx.fillRect(0, 0, this.w, this.h);

      const tileW = this.w / 20;
      const tileH = (this.h - 22) / 12;

      for (let y = 0; y < 12; y++) {
        for (let x = 0; x < 20; x++) {
          const tile = room.tiles[y][x];
          const px = x * tileW;
          const py = y * tileH;
          if (tile === 'wall') {
            // Classic old-school thick solid Robot Odyssey Apple //e maze walls
            ctx.fillStyle = room.wallHex;
            ctx.fillRect(px, py, tileW + 0.5, tileH + 0.5);
            ctx.fillStyle = 'rgba(255,255,255,0.22)';
            ctx.fillRect(px, py, tileW + 0.5, 2);
            ctx.fillRect(px, py, 2, tileH + 0.5);
          } else if (tile === 'door') {
            ctx.fillStyle = '#082f49';
            ctx.fillRect(px, py, tileW, tileH);
            ctx.strokeStyle = APPLE2_PALETTE.green;
            ctx.lineWidth = 1.5;
            ctx.strokeRect(px + 2, py + 2, tileW - 4, tileH - 4);
          } else if (tile === 'transporter') {
            ctx.fillStyle = '#3b0764';
            ctx.fillRect(px + 1, py + 1, tileW - 2, tileH - 2);
            ctx.strokeStyle = APPLE2_PALETTE.purple;
            ctx.lineWidth = 2;
            ctx.strokeRect(px + 2, py + 2, tileW - 4, tileH - 4);
            ctx.fillStyle = '#f8fafc';
            ctx.font = 'bold 8px monospace';
            ctx.fillText('XP', px + 3, py + tileH * 0.65);
          } else if (tile === 'crystal') {
            ctx.fillStyle = APPLE2_PALETTE.purple;
            ctx.beginPath();
            ctx.moveTo(px + tileW * 0.5, py + 2);
            ctx.lineTo(px + tileW - 2, py + tileH * 0.5);
            ctx.lineTo(px + tileW * 0.5, py + tileH - 2);
            ctx.lineTo(px + 2, py + tileH * 0.5);
            ctx.closePath();
            ctx.fill();
          } else if (tile === 'pad') {
            ctx.strokeStyle = APPLE2_PALETTE.green;
            ctx.lineWidth = 2;
            ctx.strokeRect(px + 2, py + 2, tileW - 4, tileH - 4);
            ctx.fillStyle = APPLE2_PALETTE.green;
            ctx.fillRect(px + tileW * 0.42, py + 4, tileW * 0.16, tileH - 8);
            ctx.fillRect(px + 4, py + tileH * 0.42, tileW - 8, tileH * 0.16);
          } else if (tile === 'fence') {
            ctx.strokeStyle = APPLE2_PALETTE.orange;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(px + 2, py + 3);
            ctx.lineTo(px + tileW - 2, py + tileH - 3);
            ctx.moveTo(px + tileW - 2, py + 3);
            ctx.lineTo(px + 2, py + tileH - 3);
            ctx.stroke();
          } else if (tile === 'drink_me' || tile === 'eat_me') {
            ctx.strokeStyle = tile === 'drink_me' ? APPLE2_PALETTE.blue : APPLE2_PALETTE.orange;
            ctx.lineWidth = 1.5;
            ctx.strokeRect(px + 2, py + 2, tileW - 4, tileH - 4);
            ctx.fillStyle = tile === 'drink_me' ? APPLE2_PALETTE.blue : APPLE2_PALETTE.orange;
            ctx.font = 'bold 8px monospace';
            ctx.fillText(tile === 'drink_me' ? 'DM' : 'EM', px + 3, py + tileH * 0.65);
          } else if (tile === 'keyhole_door' || tile === 'crown_plate' || tile === 'cheshire_gate') {
            ctx.strokeStyle = APPLE2_PALETTE.purple;
            ctx.lineWidth = 1.8;
            ctx.strokeRect(px + 2, py + 2, tileW - 4, tileH - 4);
            ctx.fillStyle = APPLE2_PALETTE.purple;
            ctx.font = 'bold 7.5px monospace';
            ctx.fillText(tile === 'keyhole_door' ? 'KH' : tile === 'crown_plate' ? 'CR' : 'CAT', px + 2, py + tileH * 0.65);
          }
        }
      }

      // Draw roaming Underworld Sentries
      for (const s of uw.sentries) {
        const sx = (s.x + 0.5) * tileW;
        const sy = (s.y + 0.5) * tileH;
        ctx.fillStyle = APPLE2_PALETTE.orange;
        ctx.beginPath();
        ctx.arc(sx, sy, Math.min(tileW, tileH) * 0.34, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Draw actual Wonderland (1865) & Through the Looking-Glass (1871) characters in this room
      const roomChars = getWonderlandCharactersInRoom(uw.rx, uw.rz);
      for (const ch of roomChars) {
        const cx = ch.localPos[0] * tileW;
        const cy = ch.localPos[1] * tileH;
        const isLookingGlass = ch.book === 'looking_glass_1871';
        const isNear = Math.hypot(ch.localPos[0] - uw.px, ch.localPos[1] - uw.py) <= 2.6;
        const isSpeaking = uw.activeSpeech && uw.activeSpeech.charId === ch.id && uw.activeSpeech.expiresAtTick >= world.tick;
        ctx.fillStyle = isLookingGlass ? '#0284c7' : '#9333ea';
        ctx.beginPath();
        ctx.arc(cx, cy, Math.min(tileW, tileH) * (isSpeaking ? 0.5 : 0.44), 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = isSpeaking ? '#fef08a' : isNear ? '#14f53c' : '#fef08a';
        ctx.lineWidth = isSpeaking || isNear ? 2.2 : 1.2;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 7.5px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(ch.shortTag, cx, cy + 2.5);
      }
      ctx.textAlign = 'left';

      // Draw Robot Odyssey Player Cursor
      const curX = (uw.px + 0.5) * tileW;
      const curY = (uw.py + 0.5) * tileH;
      ctx.strokeStyle = APPLE2_PALETTE.white;
      ctx.lineWidth = 2;
      ctx.strokeRect(curX - tileW * 0.38, curY - tileH * 0.38, tileW * 0.76, tileH * 0.76);
      ctx.fillStyle = APPLE2_PALETTE.green;
      ctx.fillRect(curX - 2, curY - 2, 4, 4);

      // Draw floating 2D Speech Bubble for whichever character or sentry is talking
      if (uw.activeSpeech && uw.activeSpeech.expiresAtTick >= world.tick) {
        const sp = uw.activeSpeech;
        const anchorX = sp.x * tileW;
        const anchorY = sp.y * tileH;
        const bw = 196;
        const bh = 42;
        const bx = Math.max(6, Math.min(this.w - bw - 6, anchorX - bw * 0.5));
        const by = anchorY > bh + 18 ? anchorY - bh - 12 : Math.min(this.h - bh - 26, anchorY + 14);
        const borderCol = sp.isSentry ? '#ff6a00' : '#fef08a';

        ctx.fillStyle = 'rgba(248, 250, 252, 0.96)';
        ctx.strokeStyle = borderCol;
        ctx.lineWidth = 2;
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeRect(bx, by, bw, bh);

        ctx.fillStyle = sp.isSentry ? '#9a3412' : '#4c1d95';
        ctx.font = 'bold 8.5px monospace';
        ctx.fillText(sp.speaker.toUpperCase(), bx + 6, by + 11);

        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 8.5px sans-serif';
        const clean = sp.line.replace(/\([^)]*\)/g, '').replace(/\*[^*]*\*/g, '').replace(/["“”]/g, '').trim();
        const l1 = clean.slice(0, 32);
        const l2 = clean.length > 32 ? clean.slice(32, 61) + (clean.length > 61 ? '…' : '') : '';
        ctx.fillText(l1, bx + 6, by + 24);
        if (l2) ctx.fillText(l2, bx + 6, by + 35);
      }

      ctx.fillStyle = 'rgba(0, 0, 0, 0.92)';
      ctx.fillRect(0, this.h - 22, this.w, 22);
      ctx.fillStyle = APPLE2_PALETTE.green;
      ctx.font = 'bold 9.5px monospace';
      ctx.fillText(
        `2D ODYSSEY UNDERWORLD · ROOM (${uw.rx},${uw.rz}) · XPORT [B]`,
        8,
        this.h - 7
      );
      return;
    }

    if (world.player.sliceViewMode === 'cross_section') {
      const cross = extractHybrid2DCrossSection(world, 10);
      const colCount = cross.columns.length;
      const rowCount = cross.columns[0]?.length ?? 23;
      const cellW = this.w / colCount;
      const cellH = (this.h - 20) / rowCount;

      for (let cx = 0; cx < colCount; cx++) {
        for (let ry = 0; ry < rowCount; ry++) {
          const cell = cross.columns[cx][ry];
          ctx.fillStyle = cell.colorHex;
          ctx.fillRect(cx * cellW, ry * cellH, cellW - 0.4, cellH - 0.4);
          if (cell.signal) {
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 1;
            ctx.strokeRect(cx * cellW + 0.5, ry * cellH + 0.5, cellW - 1.5, cellH - 1.5);
          }
        }
      }

      // Draw Y=0 horizon line & Player marker
      const px = cross.playerRelX * cellW;
      const py = (cross.maxY - cross.playerY) * cellH;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeRect(px - cellW * 0.4, py - cellH * 1.6, cellW * 0.8, cellH * 1.6);

      ctx.fillStyle = 'rgba(6, 10, 18, 0.9)';
      ctx.fillRect(0, this.h - 20, this.w, 20);
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 9.5px monospace';
      ctx.fillText(
        `X-SECT Z=${cross.sliceZ} · Y[${cross.minY}..${cross.maxY}] · L-Build / R-Mine`,
        8,
        this.h - 6
      );
      return;
    }

    const slice = extractHybrid2DSlice(world, 10);
    const gridN = slice.cells.length;
    const cellPx = this.w / gridN;

    for (let rz = 0; rz < gridN; rz++) {
      for (let rx = 0; rx < gridN; rx++) {
        const cell = slice.cells[rz][rx];
        ctx.fillStyle = cell.colorHex;
        ctx.fillRect(rx * cellPx, rz * cellPx, cellPx - 0.5, cellPx - 0.5);
        if (cell.signal) {
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 1;
          ctx.strokeRect(rx * cellPx + 1, rz * cellPx + 1, cellPx - 3, cellPx - 3);
        }
      }
    }

    // Overlay Roblox & Trial / Odyssey Parts
    for (const part of slice.overlayParts) {
      const px = (part.wx - (slice.centerX - slice.radius) + 0.5) * cellPx;
      const pz = (part.wz - (slice.centerZ - slice.radius) + 0.5) * cellPx;
      ctx.fillStyle = part.colorHex;
      ctx.fillRect(px - 4, pz - 4, 8, 8);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.strokeRect(px - 4, pz - 4, 8, 8);
    }

    // Overlay Bots / Mobs
    for (const bot of slice.overlayBots) {
      const bx = (bot.wx - (slice.centerX - slice.radius) + 0.5) * cellPx;
      const bz = (bot.wz - (slice.centerZ - slice.radius) + 0.5) * cellPx;
      ctx.fillStyle = bot.colorHex;
      ctx.beginPath();
      ctx.arc(bx, bz, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = bot.hostile ? '#ef4444' : '#ffffff';
      ctx.stroke();
    }

    // Center Player Cursor + Facing Arrow
    const mid = (slice.radius + 0.5) * cellPx;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(mid, mid, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(mid, mid);
    ctx.lineTo(mid - Math.sin(world.player.yaw) * 12, mid - Math.cos(world.player.yaw) * 12);
    ctx.stroke();

    // Footer HUD
    ctx.fillStyle = 'rgba(6, 10, 18, 0.9)';
    ctx.fillRect(0, this.h - 20, this.w, 20);
    ctx.fillStyle = '#14f53c';
    ctx.font = 'bold 9.5px monospace';
    ctx.fillText(
      `Y=${slice.sliceY} · CHUNK [${world.activeChunk[0]},${world.activeChunk[1]}] · L-Build / R-Mine`,
      8,
      this.h - 6
    );
  }

  public drawGame(game: HybridGameState): void {
    this.activeMode = 'hybrid_game';
    this.lastGame = game;
    const ctx = this.ctx;
    ctx.fillStyle = APPLE2_PALETTE.black;
    ctx.fillRect(0, 0, this.w, this.h);

    const toPx = (v: number) => ((v + game.arenaRadius) / (game.arenaRadius * 2)) * (this.w - 24) + 12;

    // Apple II Hi-Res Radar Grid
    ctx.strokeStyle = '#0d3654';
    ctx.lineWidth = 1;
    for (let g = -12; g <= 12; g += 4) {
      const p = toPx(g);
      ctx.beginPath();
      ctx.moveTo(p, 12);
      ctx.lineTo(p, this.h - 24);
      ctx.moveTo(12, p);
      ctx.lineTo(this.w - 12, p);
      ctx.stroke();
    }
    ctx.strokeStyle = APPLE2_PALETTE.blue;
    ctx.lineWidth = 2;
    ctx.strokeRect(12, 12, this.w - 24, this.h - 36);

    // Boss Telegraphed AoE Danger Zones
    for (const e of game.enemies) {
      if (!e.isBoss || e.bossAoeX === undefined || e.bossAoeZ === undefined) continue;
      const ax = toPx(e.bossAoeX);
      const az = toPx(e.bossAoeZ);
      const rPx = ((e.bossAoeRadius ?? 3.8) / (game.arenaRadius * 2)) * (this.w - 24);
      ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
      ctx.beginPath();
      ctx.arc(ax, az, rPx, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(ax, az, rPx, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Turrets & Laser Links
    for (const t of game.turrets) {
      const tx = toPx(t.x);
      const tz = toPx(t.z);
      ctx.fillStyle = APPLE2_PALETTE.orange;
      ctx.fillRect(tx - 5, tz - 5, 10, 10);
      if (t.lastTargetX !== undefined && t.lastTargetZ !== undefined) {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(tx, tz);
        ctx.lineTo(toPx(t.lastTargetX), toPx(t.lastTargetZ));
        ctx.stroke();
      }
    }

    // Pickups
    for (const pk of game.pickups) {
      if (pk.collected) continue;
      ctx.fillStyle = pk.colorHex;
      ctx.fillRect(toPx(pk.x) - 3, toPx(pk.z) - 3, 6, 6);
    }

    // Crossbow Projectiles & Particles
    for (const pr of game.projectiles) {
      ctx.fillStyle = pr.colorHex;
      ctx.beginPath();
      ctx.arc(toPx(pr.x), toPx(pr.z), 3, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const pt of game.particles) {
      ctx.fillStyle = pt.colorHex;
      ctx.fillRect(toPx(pt.x) - 1.5, toPx(pt.z) - 1.5, 3, 3);
    }

    // Enemies, Bosses & Reprogrammed Allied Bots
    for (const e of game.enemies) {
      const ex = toPx(e.x);
      const ez = toPx(e.z);
      const r = e.isBoss ? 9 : 5;
      ctx.fillStyle = e.colorHex;
      ctx.beginPath();
      ctx.arc(ex, ez, r, 0, Math.PI * 2);
      ctx.fill();
      if (e.allied) {
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if ((e.stunTicks ?? 0) > 0) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(ex, ez, r + 3, 0, Math.PI * 2);
        ctx.stroke();
      } else if (e.windup > 0) {
        ctx.strokeStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex, ez, r + 3, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Companion Bot & RF Pulse ring
    const bx = toPx(game.companionBot.x);
    const bz = toPx(game.companionBot.z);
    ctx.strokeStyle = APPLE2_PALETTE.orange;
    ctx.strokeRect(bx - 5, bz - 5, 10, 10);
    if (game.companionBot.rfPulseActive) {
      ctx.strokeStyle = APPLE2_PALETTE.purple;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bx, bz, 48, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Player Avatar
    const px = toPx(game.player.x);
    const pz = toPx(game.player.z);
    ctx.fillStyle = game.player.dashIFrames > 0 ? '#38bdf8' : APPLE2_PALETTE.green;
    ctx.beginPath();
    ctx.arc(px, pz, 6, 0, Math.PI * 2);
    ctx.fill();
    if (game.player.shieldRaised) {
      ctx.strokeStyle = APPLE2_PALETTE.blue;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, pz, 10, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(2, 6, 14, 0.9)';
    ctx.fillRect(0, this.h - 20, this.w, 20);
    ctx.fillStyle = APPLE2_PALETTE.green;
    ctx.font = 'bold 9.5px monospace';
    const boss = game.enemies.find((e) => e.isBoss);
    ctx.fillText(
      boss
        ? `BOSS ${boss.label} (${boss.hp}/${boss.maxHp})`
        : `APPLE //e RADAR · WAVE ${game.wave}/8 · HOSTILES ${game.enemies.filter((e) => !e.allied).length}`,
      12,
      this.h - 6
    );
  }

  public drawWorcester(sim: WorcesterWalkthroughState): void {
    this.activeMode = 'worcester_walkthrough';
    this.lastWorcester = sim;
    const ctx = this.ctx;
    ctx.fillStyle = '#090e18';
    ctx.fillRect(0, 0, this.w, this.h);

    const toPxX = (x: number) => ((x + 18) / 36) * (this.w - 20) + 10;
    const toPxY = (z: number) => ((z + 14) / 28) * (this.h - 32) + 10;

    // Draw Campus Structures CAD blueprint
    for (const s of sim.structures) {
      if (s.role === 'floor') continue;
      const sx = (s.sx / 36) * (this.w - 20);
      const sz = (s.sz / 28) * (this.h - 32);
      const px = toPxX(s.x) - sx * 0.5;
      const py = toPxY(s.z) - sz * 0.5;
      ctx.fillStyle = s.role === 'walkway' ? '#1e293b' : s.colorHex;
      ctx.globalAlpha = s.role === 'walkway' ? 0.65 : 0.9;
      ctx.fillRect(px, py, Math.max(2, sx), Math.max(2, sz));
      ctx.globalAlpha = 1;
    }

    // Zone Waypoints (clickable!)
    ctx.font = 'bold 9px monospace';
    for (const wp of sim.waypoints) {
      const wx = toPxX(wp.x);
      const wy = toPxY(wp.z);
      ctx.strokeStyle = sim.player.activeZone === wp.zone ? '#14f53c' : '#38bdf8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(wx - 5, wy - 5, 10, 10);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText(wp.label.split(' ')[0].toUpperCase(), wx - 14, wy - 7);
    }

    // Autonomous Drones & Fish Schools
    for (const m of sim.mobiles) {
      const mx = toPxX(m.x);
      const my = toPxY(m.z);
      ctx.fillStyle = m.colorHex;
      ctx.beginPath();
      ctx.arc(mx, my, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player Walkthrough Camera Position & View Cone
    const px = toPxX(sim.player.x);
    const py = toPxY(sim.player.z);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#14f53c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px - Math.sin(sim.player.yaw) * 18, py - Math.cos(sim.player.yaw) * 18);
    ctx.stroke();

    ctx.fillStyle = 'rgba(6, 10, 18, 0.9)';
    ctx.fillRect(0, this.h - 20, this.w, 20);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 9.5px monospace';
    ctx.fillText(
      `SCADA CAD · ${sim.player.activeZone.toUpperCase()} · ${Math.round(sim.telemetry.leadReactorTempC)}°C · CLICK`,
      8,
      this.h - 6
    );
  }
}
