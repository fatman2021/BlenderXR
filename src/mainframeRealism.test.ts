import test from 'node:test';
import assert from 'node:assert/strict';

import { ManhattanCore, buildProceduralCanvasScript } from './manhattanCore';
import { IspfEngine } from './ispfEngine';
import { VideoPipelineEngine } from './videoPipeline';

test('ManhattanCore rejects unknown commands honestly instead of returning Executed:', () => {
  const core = new ManhattanCore();
  const out = core.executeCommand('BADCMD');
  assert.doesNotMatch(out, /^Executed:/i);
  assert.match(out, /SYNTAX ERROR|UNKNOWN COMMAND/i);
});

test('ManhattanCore BLENDER EXEC and POVRAY EXEC fail honestly without queued spool', () => {
  const core = new ManhattanCore();
  const bOut = core.executeCommand('BLENDER EXEC');
  const pOut = core.executeCommand('POVRAY EXEC');
  assert.match(bOut, /^\?ERROR:/i);
  assert.match(pOut, /^\?ERROR:/i);
});

test('ManhattanCore RESEARCH and VIDEO fail honestly without host hooks', () => {
  const core = new ManhattanCore();
  const rOut = core.executeCommand('RESEARCH "solar reactor"');
  const vOut = core.executeCommand('VIDEO "orbital beacon"');
  assert.match(rOut, /^\?ERROR:/i);
  assert.match(vOut, /^\?ERROR:/i);
  assert.doesNotMatch(vOut, /Saved to AI Cache/i);
});

test('ManhattanCore IMAGE updates VGPU framebuffer honestly when no cloud hook exists', () => {
  const core = new ManhattanCore();
  const out = core.executeCommand('IMAGE "solar ring"');
  assert.doesNotMatch(out, /Saved to AI Cache/i);
  assert.match(out, /VGPU|framebuffer|prompt/i);
});

test('ManhattanCore CANVAS APP spools executable JS referencing ctx, mouse, and time', () => {
  const core = new ManhattanCore();
  const out = core.executeCommand('CANVAS APP "wave pulse"');
  assert.doesNotMatch(out, /^\?ERROR:/i);
  const canvasSpool = core.spool.find((s) => s.type === 'CANVAS');
  assert.ok(canvasSpool, 'Expected a CANVAS spool entry');
  assert.match(canvasSpool.content, /\bctx\b/);
  assert.match(canvasSpool.content, /\btime\b/);
  assert.match(canvasSpool.content, /\bmouse\b/);

  const script = buildProceduralCanvasScript('wave pulse', true);
  assert.doesNotThrow(() => new Function('ctx', 'width', 'height', 'time', 'mouse', script));
});

test('ManhattanCore JCL EXEC PGM=NOPE reports RC=0806 honestly', () => {
  const core = new ManhattanCore();
  const out = core.executeCommand('//S1 EXEC PGM=NOPE');
  assert.match(out, /0806/);
  assert.match(out, /not found/i);
});

test('ManhattanCore 6502 executes real instructions, breakpoints, SI, BL, and BC', () => {
  const core = new ManhattanCore();
  // E 0800 A9 42 8D 20 D0 00  -> LDA #$42; STA $D020; BRK
  core.executeCommand('E 0800 A9 42 8D 20 D0 00');
  const bpSet = core.executeCommand('B 0805');
  assert.ok(core.breakpoints.has(0x0805), `Expected breakpoint 0805: ${bpSet}`);

  const blOut = core.executeCommand('BL');
  assert.match(blOut, /0805/);

  const goOut = core.executeCommand('G 0800');
  assert.match(goOut, /BREAKPOINT|0805/i);
  assert.equal(core.registers.a, 0x42);
  assert.equal(core.peek(0xd020), 0x42);

  // Continue into BRK at 0805
  const contOut = core.executeCommand('C');
  assert.match(contOut, /BRK|HALT/i);

  // Single-step test: LDA #$07
  core.executeCommand('E 0810 A9 07 00');
  core.registers.pc = 0x0810;
  const siOut = core.executeCommand('SI');
  assert.match(siOut, /LDA/i);
  assert.equal(core.registers.a, 0x07);
  assert.equal(core.registers.pc, 0x0812);

  // Clear breakpoints
  core.executeCommand('BC ALL');
  assert.equal(core.breakpoints.size, 0);
});

test('ManhattanCore LIST SCENE standalone reports 0 objects and connectMainframe notes loopback', () => {
  const core = new ManhattanCore();
  const listOut = core.executeCommand('LIST SCENE');
  assert.match(listOut, /0\s+object|No\s+.*objects|empty/i);
  assert.doesNotMatch(listOut, /\bCube\b.*\bCamera\b.*\bLight\b/s);

  const connOut = core.connectMainframe('10.20.30.40');
  assert.match(connOut, /loopback/i);
  assert.match(connOut, /10\.20\.30\.40/);
  const overview = core.executeCommand('MAINFRAME');
  assert.match(overview, /(RUMBA|TN3270) @ 10\.20\.30\.40 \[CONNECTED\]/);
});

test('IspfEngine TIME reports live clock and virtual TSO, and SDSF/STATUS list submitted JES jobs', () => {
  const ispf = new IspfEngine(false);
  const logonRes = ispf.logon('DEV01', 'PASS123');
  assert.equal(logonRes.ok, true);

  ispf.executeCommand('TSO TIME');
  const timeText = `${ispf.statusMessage}\n${ispf.renderScreen(ispf.activeScreenIndex)?.lines.join('\n') ?? ''}`;
  assert.match(timeText, /VIRTUAL TSO/i);
  assert.doesNotMatch(timeText, /11:58:00 AM\./);

  ispf.recordJesJob({
    jobName: 'REALJOB1',
    jobId: 'JOB09991',
    owner: 'DEV01',
    prty: 1,
    queue: 'OUTPUT',
    rc: 'RC 0000',
  });
  ispf.executeCommand('TSO STATUS');
  const statusText = `${ispf.statusMessage}\n${ispf.renderScreen(ispf.activeScreenIndex)?.lines.join('\n') ?? ''}`;
  assert.match(statusText, /REALJOB1/);
  assert.match(statusText, /JOB09991/);

  ispf.executeCommand('SDSF');
  assert.equal(ispf.getActiveScreen()?.screenId, 'SDSF');
  const sdsfLines = ispf.renderScreen(ispf.activeScreenIndex)?.lines.join('\n') ?? '';
  assert.match(sdsfLines, /REALJOB1/);
});

test('VideoPipelineEngine addVideoDataUrlToCache stores playable video entries', () => {
  const engine = new VideoPipelineEngine();
  const entry = engine.addVideoDataUrlToCache(
    'orbital core test',
    'data:video/webm;base64,GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibQ==',
    4,
    24
  );
  assert.equal(entry.kind, 'video');
  assert.ok((entry.dataUrl ?? '').startsWith('data:video/webm;base64,'));
  assert.equal(entry.metadata.durationSec, 15, 'videos shorter than 15s must be clamped to >= 15s');
  assert.equal(entry.metadata.fps, 24);
  assert.equal(engine.cache.get(entry.id), entry);
});
