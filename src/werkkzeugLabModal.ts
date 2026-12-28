/**
 * Interactive Werkkzeug Procedural Lab Overlay
 * Live demonstrations of every major engineering system from the .kkrieger / fr-08 transcript:
 *   1. Procedural Texture Operator Stack (Albedo + Sobel Normal/Bump Map at 64/128/256/512)
 *   2. WKZ3 Macro Packing & Expansion Metrics (Recipe Bytes -> Packed Bytes -> RAM Bytes)
 *   3. Procedural Mesh Corridor Bend Deformation Preview
 *   4. kb-style Macro Soundtrack Synthesizer (Web Audio API, zero external audio assets)
 *   5. Room-Portal Visibility Culling & Safe lekktor-hardened Ballast Auditor
 */

import {
  DEFAULT_STUDIO_PORTAL_ROOMS,
  DEMO_MACRO_SCORES,
  WERKKZEUG_PRESETS,
  applyMeshBend,
  auditProtectedPaths,
  createProceduralCorridor,
  cullRoomsByPortals,
  evaluateProceduralRecipe,
  midiToHz,
  type CodePathEntry,
  type MacroSoundtrackScore,
  type ProceduralTextureRecipe,
} from './proceduralOperatorEngine';

let activeModalEl: HTMLElement | null = null;
let audioCtx: AudioContext | null = null;
let synthTimer: number | null = null;
let playingScoreId: string | null = null;

function stopMacroAudio(): void {
  if (synthTimer !== null) {
    window.clearInterval(synthTimer);
    synthTimer = null;
  }
  playingScoreId = null;
}

function startMacroAudio(score: MacroSoundtrackScore): void {
  stopMacroAudio();
  const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return;
  if (!audioCtx) audioCtx = new AudioCtor();
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  playingScoreId = score.id;
  const stepMs = (60_000 / Math.max(60, score.bpm)) / 4;
  let step = 0;

  const playStep = () => {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const durBase = (stepMs / 1000) * 0.92;
    for (const ev of score.events) {
      if (ev.step !== step) continue;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      const filter = audioCtx.createBiquadFilter();
      osc.type = ev.wave;
      osc.frequency.setValueAtTime(midiToHz(ev.midi), now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(ev.midi < 48 ? 420 : 2100, now);
      const dur = Math.max(0.06, ev.durSteps * durBase);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(ev.vel * 0.14, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }
    step = (step + 1) % score.loopSteps;
  };
  playStep();
  synthTimer = window.setInterval(playStep, stepMs);
}

const SAMPLE_AUDIT_PATHS: ReadonlyArray<CodePathEntry> = [
  { id: 'menu_arrow_up_nav', category: 'menu', hitCount: 0, bytesEstimate: 420 },
  { id: 'collision_door_clearance', category: 'collision', hitCount: 0, bytesEstimate: 960 },
  { id: 'auto_climb_dismount_top', category: 'climbing', hitCount: 0, bytesEstimate: 640 },
  { id: 'tts_local_kokoro_worker', category: 'audio', hitCount: 14, bytesEstimate: 3100 },
  { id: 'portal_room_culler', category: 'render', hitCount: 240, bytesEstimate: 820 },
  { id: 'unused_demo_wireframe_flag', category: 'unused_experiment', hitCount: 0, bytesEstimate: 1480 },
  { id: 'legacy_debug_fps_overlay', category: 'debug', hitCount: 0, bytesEstimate: 740 },
];

export function closeWerkkzeugLabModal(): void {
  stopMacroAudio();
  if (activeModalEl) {
    activeModalEl.remove();
    activeModalEl = null;
  }
}

export function openWerkkzeugLabModal(): void {
  if (activeModalEl) {
    closeWerkkzeugLabModal();
    return;
  }

  let recipe: ProceduralTextureRecipe = structuredClone(WERKKZEUG_PRESETS[0]);
  let resolution = 128;
  let bendDeg = 75;
  let selectedScoreId = DEMO_MACRO_SCORES[0].id;

  const backdrop = document.createElement('div');
  backdrop.id = 'wkz-lab-modal';
  backdrop.style.cssText =
    'position:fixed;inset:0;z-index:9999;background:rgba(2,6,23,0.78);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:18px;font-family:ui-sans-serif,system-ui,sans-serif;color:#f1f5f9;';

  const panel = document.createElement('div');
  panel.style.cssText =
    'width:min(1040px,96vw);max-height:92vh;overflow:auto;background:#0f172a;border:1px solid rgba(52,211,153,0.45);border-radius:12px;box-shadow:0 24px 64px rgba(0,0,0,0.6);padding:16px 18px;display:flex;flex-direction:column;gap:14px;';
  backdrop.appendChild(panel);

  backdrop.addEventListener('click', (ev) => {
    if (ev.target === backdrop) closeWerkkzeugLabModal();
  });

  const header = document.createElement('div');
  header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid rgba(148,163,184,0.2);padding-bottom:10px;';
  header.innerHTML = `
    <div>
      <div style="font-size:15px;font-weight:700;color:#34d399;letter-spacing:0.02em;">Werkkzeug Procedural Lab</div>
      <div style="font-size:11px;color:#94a3b8;">Operator-stack textures &amp; normal maps · bent mesh corridors · macro synth · portal culling · safe ballast audit</div>
    </div>
  `;
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.textContent = 'Close';
  closeBtn.style.cssText =
    'padding:5px 12px;border-radius:6px;border:1px solid rgba(148,163,184,0.35);background:#1e293b;color:#f8fafc;cursor:pointer;font-size:12px;';
  closeBtn.addEventListener('click', closeWerkkzeugLabModal);
  header.appendChild(closeBtn);
  panel.appendChild(header);

  const grid = document.createElement('div');
  grid.style.cssText = 'display:grid;grid-template-columns:1.15fr 1fr;gap:14px;';
  panel.appendChild(grid);

  // LEFT COLUMN: Texture Operator Stack + Albedo & Normal Previews
  const left = document.createElement('div');
  left.style.cssText = 'display:flex;flex-direction:column;gap:10px;';
  grid.appendChild(left);

  const presetRow = document.createElement('div');
  presetRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;align-items:center;';
  left.appendChild(presetRow);

  const canvasRow = document.createElement('div');
  canvasRow.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:10px;';
  const albedoWrap = document.createElement('div');
  albedoWrap.innerHTML = '<div style="font-size:11px;color:#cbd5e1;margin-bottom:4px;font-weight:600;">Diffuse Albedo (Live)</div>';
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.style.cssText = 'width:100%;aspect-ratio:1/1;border-radius:8px;border:1px solid rgba(148,163,184,0.28);background:#020617;image-rendering:auto;';
  albedoWrap.appendChild(albedoCanvas);

  const normalWrap = document.createElement('div');
  normalWrap.innerHTML = '<div style="font-size:11px;color:#cbd5e1;margin-bottom:4px;font-weight:600;">Derived Sobel Normal / Bump</div>';
  const normalCanvas = document.createElement('canvas');
  normalCanvas.style.cssText = 'width:100%;aspect-ratio:1/1;border-radius:8px;border:1px solid rgba(148,163,184,0.28);background:#020617;';
  normalWrap.appendChild(normalCanvas);
  canvasRow.append(albedoWrap, normalWrap);
  left.appendChild(canvasRow);

  const statsEl = document.createElement('div');
  statsEl.id = 'wkz-expansion-stats';
  statsEl.style.cssText = 'font-size:11px;background:#020617;border:1px solid rgba(52,211,153,0.28);border-radius:8px;padding:8px 10px;display:flex;flex-wrap:wrap;gap:12px;color:#e2e8f0;';
  left.appendChild(statsEl);

  const controlsBar = document.createElement('div');
  controlsBar.style.cssText = 'display:flex;flex-wrap:wrap;gap:10px;align-items:center;font-size:11px;color:#cbd5e1;';
  const resSelect = document.createElement('select');
  resSelect.style.cssText = 'background:#1e293b;color:#f8fafc;border:1px solid rgba(148,163,184,0.35);border-radius:5px;padding:3px 6px;font-size:11px;';
  for (const r of [64, 128, 256, 512]) {
    const opt = document.createElement('option');
    opt.value = String(r);
    opt.textContent = `${r}×${r}`;
    if (r === resolution) opt.selected = true;
    resSelect.appendChild(opt);
  }
  controlsBar.append('Resolution:', resSelect);
  left.appendChild(controlsBar);

  const opsList = document.createElement('div');
  opsList.style.cssText = 'display:flex;flex-direction:column;gap:4px;background:#020617;border:1px solid rgba(148,163,184,0.22);border-radius:8px;padding:8px;';
  left.appendChild(opsList);

  // RIGHT COLUMN: Bent Corridor + Macro Synth + Portal Culling + Safe Ballast Audit
  const right = document.createElement('div');
  right.style.cssText = 'display:flex;flex-direction:column;gap:10px;';
  grid.appendChild(right);

  const meshCard = document.createElement('div');
  meshCard.style.cssText = 'background:#020617;border:1px solid rgba(148,163,184,0.22);border-radius:8px;padding:10px;display:flex;flex-direction:column;gap:6px;';
  meshCard.innerHTML = '<div style="font-size:12px;font-weight:700;color:#38bdf8;">Linear → Winding Corridor Bend (Ch. 6)</div>';
  const bendCanvas = document.createElement('canvas');
  bendCanvas.width = 420;
  bendCanvas.height = 170;
  bendCanvas.style.cssText = 'width:100%;height:150px;border-radius:6px;background:#0a0f1f;';
  const bendSliderWrap = document.createElement('label');
  bendSliderWrap.style.cssText = 'display:flex;align-items:center;gap:8px;font-size:11px;color:#cbd5e1;';
  const bendSlider = document.createElement('input');
  bendSlider.type = 'range';
  bendSlider.min = '-130';
  bendSlider.max = '130';
  bendSlider.value = String(bendDeg);
  bendSlider.style.flex = '1';
  const bendVal = document.createElement('span');
  bendVal.textContent = `${bendDeg}°`;
  bendSliderWrap.append('Bend Angle', bendSlider, bendVal);
  meshCard.append(bendCanvas, bendSliderWrap);
  right.appendChild(meshCard);

  // Macro Soundtrack Card
  const audioCard = document.createElement('div');
  audioCard.style.cssText = 'background:#020617;border:1px solid rgba(148,163,184,0.22);border-radius:8px;padding:10px;display:flex;flex-direction:column;gap:6px;';
  audioCard.innerHTML = '<div style="font-size:12px;font-weight:700;color:#f472b6;">Macro Synth Soundtrack (Ch. 2 · Zero Waveform Bloat)</div>';
  const audioRow = document.createElement('div');
  audioRow.style.cssText = 'display:flex;gap:6px;align-items:center;flex-wrap:wrap;';
  const scoreSel = document.createElement('select');
  scoreSel.style.cssText = 'flex:1;background:#1e293b;color:#f8fafc;border:1px solid rgba(148,163,184,0.35);border-radius:5px;padding:4px 6px;font-size:11px;';
  for (const s of DEMO_MACRO_SCORES) {
    const o = document.createElement('option');
    o.value = s.id;
    o.textContent = `${s.title} (${s.bpm} BPM · ${JSON.stringify(s).length} B)`;
    scoreSel.appendChild(o);
  }
  const playBtn = document.createElement('button');
  playBtn.type = 'button';
  playBtn.textContent = 'Play Synth';
  playBtn.style.cssText = 'padding:4px 10px;border-radius:5px;border:1px solid #34d399;background:#065f46;color:#ecfdf5;cursor:pointer;font-size:11px;font-weight:600;';
  const stopBtn = document.createElement('button');
  stopBtn.type = 'button';
  stopBtn.textContent = 'Stop';
  stopBtn.style.cssText = 'padding:4px 10px;border-radius:5px;border:1px solid rgba(148,163,184,0.35);background:#1e293b;color:#f8fafc;cursor:pointer;font-size:11px;';
  audioRow.append(scoreSel, playBtn, stopBtn);
  audioCard.appendChild(audioRow);
  right.appendChild(audioCard);

  playBtn.addEventListener('click', () => {
    const sc = DEMO_MACRO_SCORES.find((s) => s.id === scoreSel.value) ?? DEMO_MACRO_SCORES[0];
    selectedScoreId = sc.id;
    startMacroAudio(sc);
    playBtn.textContent = `Playing ${sc.bpm} BPM`;
  });
  stopBtn.addEventListener('click', () => {
    stopMacroAudio();
    playBtn.textContent = 'Play Synth';
  });
  scoreSel.addEventListener('change', () => {
    selectedScoreId = scoreSel.value;
    if (playingScoreId) {
      const sc = DEMO_MACRO_SCORES.find((s) => s.id === selectedScoreId) ?? DEMO_MACRO_SCORES[0];
      startMacroAudio(sc);
      playBtn.textContent = `Playing ${sc.bpm} BPM`;
    }
  });

  // Portal Culling & Safe Ballast Audit Card
  const sysCard = document.createElement('div');
  sysCard.style.cssText = 'background:#020617;border:1px solid rgba(148,163,184,0.22);border-radius:8px;padding:10px;display:flex;flex-direction:column;gap:8px;font-size:11px;';
  const cull = cullRoomsByPortals(DEFAULT_STUDIO_PORTAL_ROOMS, 10, 2, 2, 2);
  const audit = auditProtectedPaths(SAMPLE_AUDIT_PATHS);
  sysCard.innerHTML = `
    <div style="font-size:12px;font-weight:700;color:#fbbf24;">Portal Culling (Ch. 9) &amp; Safe Ballast Audit (Ch. 10)</div>
    <div style="color:#e2e8f0;">
      <strong>Visible (${cull.visibleIds.length}):</strong> ${cull.drawOrder.join(' → ')}
    </div>
    <div style="color:#94a3b8;">
      <strong>Culled (${cull.culledIds.length}, ${Math.round(cull.savedRatio * 100)}% saved):</strong> ${cull.culledIds.join(', ') || 'none'}
    </div>
    <div style="border-top:1px solid rgba(148,163,184,0.18);padding-top:6px;color:#34d399;">
      <strong>Protected Untested (${audit.protectedUntestedPaths.length}):</strong> ${audit.protectedUntestedPaths.join(', ')}
    </div>
    <div style="color:#cbd5e1;">
      <strong>Safe-to-Trim (${audit.safeToTrimPaths.length}, ${(audit.estimatedSavingsBytes / 1024).toFixed(2)} KB):</strong> ${audit.safeToTrimPaths.join(', ')}
    </div>
  `;
  right.appendChild(sysCard);

  const renderTextures = () => {
    const tex = evaluateProceduralRecipe(recipe, resolution);
    albedoCanvas.width = tex.width;
    albedoCanvas.height = tex.height;
    normalCanvas.width = tex.width;
    normalCanvas.height = tex.height;
    const actx = albedoCanvas.getContext('2d');
    const nctx = normalCanvas.getContext('2d');
    if (actx) {
      actx.putImageData(new ImageData(new Uint8ClampedArray(tex.rgba), tex.width, tex.height), 0, 0);
    }
    if (nctx) {
      nctx.putImageData(new ImageData(new Uint8ClampedArray(tex.normalRgba), tex.width, tex.height), 0, 0);
    }
    statsEl.innerHTML = `
      <span><strong style="color:#34d399;">Recipe:</strong> ${tex.recipeBytes} B</span>
      <span><strong style="color:#38bdf8;">Packed WKZ3:</strong> ${tex.packedBytes} B</span>
      <span><strong style="color:#fbbf24;">Generated RAM:</strong> ${(tex.ramBytes / 1024).toFixed(1)} KB</span>
      <span><strong style="color:#f472b6;">Expansion:</strong> ${tex.expansionRatio}:1</span>
      <span><strong style="color:#cbd5e1;">Contrast σ:</strong> ${tex.averageContrast}</span>
    `;
  };

  const renderOps = () => {
    opsList.innerHTML = '';
    const title = document.createElement('div');
    title.style.cssText = 'font-size:11px;font-weight:700;color:#94a3b8;margin-bottom:2px;';
    title.textContent = `Operator Stack — ${recipe.name}`;
    opsList.appendChild(title);
    for (const op of recipe.operators) {
      const row = document.createElement('label');
      row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;font-size:11px;padding:3px 6px;border-radius:5px;background:rgba(30,41,59,0.55);cursor:pointer;';
      const leftPart = document.createElement('span');
      leftPart.style.cssText = 'display:flex;align-items:center;gap:6px;';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = op.enabled;
      cb.addEventListener('change', () => {
        op.enabled = cb.checked;
        renderTextures();
      });
      leftPart.append(cb, op.label);
      const tag = document.createElement('span');
      tag.style.cssText = 'font-size:10px;color:#64748b;font-family:ui-monospace,monospace;';
      tag.textContent = op.type;
      row.append(leftPart, tag);
      opsList.appendChild(row);
    }
  };

  const renderBendCorridor = () => {
    const ctx = bendCanvas.getContext('2d');
    if (!ctx) return;
    const W = bendCanvas.width;
    const H = bendCanvas.height;
    ctx.clearRect(0, 0, W, H);
    const base = createProceduralCorridor(10, 2.8, 2.8, 14);
    const bent = applyMeshBend(base, (bendDeg * Math.PI) / 180);
    const v = bent.vertices;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    for (let i = 0; i < bent.indices.length; i += 3) {
      const a = bent.indices[i] * 3;
      const b = bent.indices[i + 1] * 3;
      const c = bent.indices[i + 2] * 3;
      const proj = (ix: number): [number, number] => {
        const px = v[ix];
        const py = v[ix + 1];
        const pz = v[ix + 2];
        // Isometric top-3/4 view so bend curvature reads unmistakably
        return [W * 0.5 + (px + pz * 0.52) * 18, H * 0.55 - (py * 0.72 - pz * 0.34) * 13];
      };
      const [ax, ay] = proj(a);
      const [bx, by] = proj(b);
      const [cx, cy] = proj(c);
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  };

  const rebuildPresetButtons = () => {
    presetRow.innerHTML = '';
    for (const p of WERKKZEUG_PRESETS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = p.name;
      const active = p.id === recipe.id;
      b.style.cssText = `padding:4px 9px;border-radius:6px;font-size:11px;cursor:pointer;border:1px solid ${
        active ? '#34d399' : 'rgba(148,163,184,0.3)'
      };background:${active ? '#065f46' : '#1e293b'};color:#f8fafc;font-weight:${active ? '700' : '500'};`;
      b.addEventListener('click', () => {
        recipe = structuredClone(p);
        rebuildPresetButtons();
        renderOps();
        renderTextures();
      });
      presetRow.appendChild(b);
    }
  };

  resSelect.addEventListener('change', () => {
    resolution = Number(resSelect.value) || 128;
    renderTextures();
  });
  bendSlider.addEventListener('input', () => {
    bendDeg = Number(bendSlider.value) || 0;
    bendVal.textContent = `${bendDeg}°`;
    renderBendCorridor();
  });

  document.body.appendChild(backdrop);
  activeModalEl = backdrop;
  rebuildPresetButtons();
  renderOps();
  renderTextures();
  renderBendCorridor();
}
