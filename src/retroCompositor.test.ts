import test from 'node:test';
import assert from 'node:assert/strict';

import { RETRO_THEMES, RetroCompositor, extractDr16Theme } from './retroCompositor';
import { VideoPipelineEngine } from './videoPipeline';
import { ManhattanCore } from './manhattanCore';
import { WorcesterProject } from './worcesterProject';
import { readMmioPromptBuffer } from './vgpuViewportBridge';
import {
  transpileAmosToTypeScript,
  transpileBasicToTypeScript,
  transpileVmToSystemVerilog,
} from './polyglotScriptingEngine';

function buildMinimalStoreZip(filename: string, content: string): ArrayBuffer {
  const enc = new TextEncoder();
  const nameBytes = enc.encode(filename);
  const dataBytes = enc.encode(content);
  const totalLen = 30 + nameBytes.length + dataBytes.length;
  const buf = new ArrayBuffer(totalLen);
  const view = new DataView(buf);
  const bytes = new Uint8Array(buf);

  // ZIP Local File Header signature 0x04034b50
  view.setUint32(0, 0x04034b50, true);
  view.setUint16(4, 20, true); // version needed
  view.setUint16(6, 0, true); // flags
  view.setUint16(8, 0, true); // compression method 0 = Store
  view.setUint16(10, 0, true); // mod time
  view.setUint16(12, 0, true); // mod date
  view.setUint32(14, 0, true); // crc32
  view.setUint32(18, dataBytes.length, true); // compressed size
  view.setUint32(22, dataBytes.length, true); // uncompressed size
  view.setUint16(26, nameBytes.length, true);
  view.setUint16(28, 0, true); // extra field length

  bytes.set(nameBytes, 30);
  bytes.set(dataBytes, 30 + nameBytes.length);
  return buf;
}

test('RETRO_THEMES defines all 9 classic OS themes cleanly', () => {
  const expectedIds = [
    'blender_dark',
    'atari_st',
    'apple_ii',
    'c64_geos',
    'amiga_wb',
    'classic_mac',
    'msdos',
    'win_xp',
    'dr16_custom',
  ] as const;

  assert.equal(Object.keys(RETRO_THEMES).length, expectedIds.length);
  for (const id of expectedIds) {
    const theme = RETRO_THEMES[id];
    assert.ok(theme, `Missing theme ${id}`);
    assert.ok(theme.name.length > 0);
    assert.ok(theme.osName.length > 0);
    assert.ok(theme.windowBg.length > 0);
    assert.ok(theme.titlebarBg.length > 0);
  }
});

test('extractDr16Theme parses Store ZIP theme archive with pure TypeScript', async () => {
  const cfgContent = 'BORDER_STYLE "DEFAULT"\nFONT "-misc-fixed-medium"\n';
  const zipBuf = buildMinimalStoreZip('dr16/borders.cfg', cfgContent);

  const pkg = await extractDr16Theme(zipBuf, 'Enlightenment_DarkCyan');
  assert.equal(pkg.name, 'Enlightenment_DarkCyan');
  assert.deepEqual(pkg.extractedFiles, ['dr16/borders.cfg']);
  assert.match(pkg.rawCfgSummary, /BORDER_STYLE/);
  assert.equal(pkg.borderColor, '#38bdf8');
  assert.equal(pkg.fontFamily, 'monospace, sans-serif');
});

test('RetroCompositor switches modes, themes, pauses BGM on multimedia open, and routes JCL', () => {
  const compositor = new RetroCompositor();
  let pauseCalls = 0;
  let resumeCalls = 0;

  compositor.onPauseBackgroundAudio = () => {
    pauseCalls += 1;
  };
  compositor.onResumeBackgroundAudio = () => {
    resumeCalls += 1;
  };

  assert.equal(compositor.compositorMode, '3d');
  compositor.setCompositorMode('2.5d');
  assert.equal(compositor.compositorMode, '2.5d');
  compositor.setCompositorMode('2d');
  assert.equal(compositor.compositorMode, '2d');

  compositor.setTheme('amiga_wb');
  assert.equal(compositor.getActiveTheme().osName, 'AmigaOS Workbench');

  compositor.openWindow('multimedia_studio');
  assert.equal(compositor.windows.get('multimedia_studio')?.open, true);
  assert.equal(compositor.backgroundAudioMutedByMultimedia, true);
  assert.equal(pauseCalls, 1);

  compositor.closeWindow('multimedia_studio');
  assert.equal(compositor.windows.get('multimedia_studio')?.open, false);
  assert.equal(compositor.backgroundAudioMutedByMultimedia, false);
  assert.equal(resumeCalls, 1);

  const jclId = compositor.routeCrossModuleJob('Mainframe', 'ComfyUI', '//EXEC VGPU_SHADER');
  assert.ok(jclId.startsWith('jcl_'));
  assert.equal(compositor.spoolQueue[0]?.type, 'CROSS_MODULE_JCL');
  assert.equal(compositor.spoolQueue[0]?.sourceModule, 'Mainframe');
  assert.equal(compositor.spoolQueue[0]?.targetModule, 'ComfyUI');
  assert.equal(compositor.systemLogs[0]?.level, 'JCL');
});

test('VideoPipelineEngine initializes Apollo-1985 cache metadata without text overlays', () => {
  const engine = new VideoPipelineEngine();
  assert.equal(engine.activeMode, 'auto');
  assert.ok(engine.cache.size >= 2);

  const vidEntry = engine.cache.get('cache_vid_001');
  assert.ok(vidEntry);
  assert.equal(vidEntry.kind, 'video');
  assert.equal(vidEntry.metadata.mode, 'threejs');
  assert.equal(vidEntry.metadata.apollo1985Standard, true);
  assert.equal(vidEntry.metadata.durationSec, 10);
  assert.equal(vidEntry.metadata.fps, 30);
  assert.equal(typeof vidEntry.metadata.seed, 'number');
});

test('ManhattanCore exposes KERNAL/BASIC/CHAR ROM, COBOL, FreeBASIC/Copper, VARS, GDB, DEBUG, and Transpilers', () => {
  const core = new ManhattanCore();

  // Verify C64 KERNAL / BASIC / CHAR ROMs populated non-zero
  assert.ok(core.memory[0xe000] !== 0 || core.memory[0xfce2] !== 0);
  assert.ok(core.memory[0xa000] !== 0);
  assert.ok(core.memory[0xd000] !== 0 || core.memory[0xd001] !== 0);

  // COBOL commands
  const setRes = core.executeCommand('SET MY-FUNC-POINTER ENTRY 0xC100');
  assert.match(setRes, /\[COBOL\]/);
  const moveRes = core.executeCommand('MOVE 2 TO WS-UNSIGNED-BYTE');
  assert.match(moveRes, /MOVE 2 TO WS-UNSIGNED-BYTE OK/);
  const callRes = core.executeCommand('CALL ENTRY 0xC100 USING WS-UNSIGNED-BYTE');
  assert.match(callRes, /Object 2 selected/);
  const stopRes = core.executeCommand('STOP RUN');
  assert.match(stopRes, /Normal termination/);

  // FreeBASIC DEF SEG & COPPER
  const defSegRes = core.executeCommand('DEF SEG = &HC000');
  assert.ok(defSegRes.length > 0);
  const copperRes = core.executeCommand('COPPER ON');
  assert.equal(copperRes, 'COPPER ON');

  // Variables + VARS exact formatting
  core.executeCommand('LET X = 42');
  const varsOut = core.executeCommand('VARS');
  assert.match(varsOut, /^--- Current Variables ---/);
  assert.match(varsOut, /X 42/);
  assert.match(varsOut, /-------------------------$/);

  // DEBUG H / GDB info reg
  const hexOut = core.executeCommand('H 1A 05');
  assert.match(hexOut, /SUM:\s*1F/i);
  const gdbOut = core.executeCommand('info reg');
  assert.match(gdbOut, /PC|AX|RAX|A=/i);

  // Transpiler commands via CLI and helpers
  const amosOut = core.executeCommand('TRANSPILE AMOS TO TS');
  assert.match(amosOut, /TRANSPILER: AMOS -> TS/);
  const basicTs = transpileBasicToTypeScript('10 PRINT "EXASCALE"');
  assert.match(basicTs, /export (?:async )?function runBasicProgram/i);
  const amosTs = transpileAmosToTypeScript('SCREEN OPEN 0,320,200,16,LOWRES');
  assert.match(amosTs, /export function runAmosProgram/);
  const sv = transpileVmToSystemVerilog('manhattan_vm_core');
  assert.match(sv, /module manhattan_vm_core/);
});

test('readMmioPromptBuffer decodes zero-terminated ASCII from $DEA8 / $DF00', () => {
  const mem = new Uint8Array(65536);
  const msg = 'WOR-FBR-CORE';
  for (let i = 0; i < msg.length; i++) {
    mem[0xdea8 + i] = msg.charCodeAt(i);
  }
  mem[0xdea8 + msg.length] = 0;

  assert.equal(readMmioPromptBuffer(mem, 0xdea8), 'WOR-FBR-CORE');

  const msg2 = 'CRYO-STAGE-4';
  for (let i = 0; i < msg2.length; i++) {
    mem[0xdf00 + i] = msg2.charCodeAt(i);
  }
  mem[0xdf00 + msg2.length] = 0;
  assert.equal(readMmioPromptBuffer(mem, 0xdf00), 'CRYO-STAGE-4');
});

test('WorcesterProject provides 5 scenarios, 30-year ledger, 4 cooling loops, autonomous agent, and omits community support surveys', () => {
  const wp = new WorcesterProject();

  assert.equal(wp.scenarios.length, 5);
  assert.deepEqual(
    wp.scenarios.map((s) => s.id),
    ['A', 'B', 'C', 'D', 'E']
  );

  // 4 isolated cooling loops
  assert.ok(wp.coolingLoops.loop1PrimaryLeadC > 400);
  assert.ok(wp.coolingLoops.loop2MoltenSaltC > 300);
  assert.ok(wp.coolingLoops.loop3ChipMicrochannelsC > 20);
  assert.ok(wp.coolingLoops.loop4CryoDilutionMilliKelvin < 30);

  // 30-year financial ledger (2027 - 2057 => 31 entries)
  const ledger = wp.generateFinancialLedger();
  assert.equal(ledger.length, 31);
  assert.equal(ledger[0].year, 2027);
  assert.equal(ledger[30].year, 2057);
  // Years 1-10 zero investor payouts, guaranteed living wage >= 98500
  assert.equal(ledger[0].investorPayoutBillions, 0);
  assert.ok(ledger[0].livingWageRate >= 98500);
  // Year 11+ investor payouts active & gov cost ratio $0.01675/dollar
  assert.ok(ledger[10].investorPayoutBillions > 0);
  assert.equal(ledger[10].govCostPerDollar, 0.01675);

  // Autonomous agent cycle
  const prevGen = wp.agentGeneration;
  const action = wp.triggerAutonomousAgentCycle();
  assert.equal(wp.agentGeneration, prevGen + 1);
  assert.equal(wp.agentActions[0].id, action.id);

  // Anti-corruption audit ledger
  assert.ok(wp.antiCorruptionAudits.length >= 3);

  // Strict rule: omit community support level / survey / town hall references
  const serialized = JSON.stringify(wp).toLowerCase();
  assert.equal(/community support|gauging|town hall|survey/i.test(serialized), false);
});
