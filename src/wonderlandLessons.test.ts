import test from 'node:test';
import assert from 'node:assert/strict';
import { WONDERLAND_CHARACTERS } from './wonderlandCharacters';
import {
  WONDERLAND_LESSONS,
  createDefaultBenchState,
  evaluateWonderlandBench,
  stepDigitalClock,
} from './wonderlandLessons';

test('All 16 Wonderland & Looking-Glass characters include a story-woven lesson, gameplay tip, and start unsolved', () => {
  assert.equal(Object.keys(WONDERLAND_LESSONS).length, 16);
  let digitalCount = 0;
  let analogCount = 0;

  for (const ch of WONDERLAND_CHARACTERS) {
    const lesson = WONDERLAND_LESSONS[ch.id];
    assert.ok(lesson, `Lesson exists for ${ch.id}`);
    assert.ok(lesson.storyLessonLine.length > 30, `${ch.id} story lesson line`);
    assert.ok(lesson.gameplayTip.length > 25, `${ch.id} gameplay coaching tip`);
    assert.ok(lesson.equation.length > 4, `${ch.id} equation`);
    assert.ok(lesson.redstoneAnalog.length > 8, `${ch.id} Redstone equivalent`);
    assert.ok(lesson.masteryReply.length > 25, `${ch.id} mastery reply`);
    if (lesson.domain === 'digital') digitalCount++;
    else analogCount++;

    const def = createDefaultBenchState(ch.id);
    const evalDef = evaluateWonderlandBench(ch.id, def);
    assert.equal(evalDef.solved, false, `${ch.id} starts as an unsolved challenge`);
  }

  assert.equal(digitalCount, 9, '9 digital logic & sequential lessons');
  assert.equal(analogCount, 7, '7 analog electronics & signal lessons');
});

test('Analog lessons solve accurately from real electrical engineering equations', () => {
  // White Rabbit RC Clock: R=10 kΩ, C=100 µF -> τ = 1.00 s
  const wr = createDefaultBenchState('white_rabbit');
  wr.p1 = 10;
  wr.p2 = 100;
  assert.equal(evaluateWonderlandBench('white_rabbit', wr).solved, true);

  // Alice TTL Threshold: Vin = 3.3V -> valid HIGH (1)
  const al = createDefaultBenchState('alice');
  al.p1 = 3.3;
  assert.equal(evaluateWonderlandBench('alice', al).solved, true);

  // Caterpillar Voltage Divider: R1=5kΩ, R2=3kΩ -> Vout = 1.875V
  const ct = createDefaultBenchState('caterpillar');
  ct.p1 = 3.0;
  assert.equal(evaluateWonderlandBench('caterpillar', ct).solved, true);

  // Mock Turtle Ripple Filter: C=180µF, R=8kΩ -> smooth DC
  const mt = createDefaultBenchState('mock_turtle');
  mt.p1 = 180;
  mt.p2 = 8;
  assert.equal(evaluateWonderlandBench('mock_turtle', mt).solved, true);

  // Red Queen Feedback Gain: K=8 -> error = 11.1%
  const rq = createDefaultBenchState('red_queen');
  rq.p1 = 8;
  assert.equal(evaluateWonderlandBench('red_queen', rq).solved, true);

  // Humpty Dumpty Schmitt Trigger: V_UT=3.5, V_LT=1.8 -> ΔV=1.7V
  const hd = createDefaultBenchState('humpty_dumpty');
  hd.p1 = 3.5;
  hd.p2 = 1.8;
  assert.equal(evaluateWonderlandBench('humpty_dumpty', hd).solved, true);

  // White Knight Op-Amp Comparator: V_ref=2.5V with V_sensor=3.4V
  const wk = createDefaultBenchState('white_knight');
  wk.p1 = 2.5;
  assert.equal(evaluateWonderlandBench('white_knight', wk).solved, true);
});

test('Digital gate & sequential lessons verify truth tables and clocked memory behavior', () => {
  // Cheshire NOT: A=0 -> Y=1
  const cc = createDefaultBenchState('cheshire_cat');
  cc.a = false;
  assert.equal(evaluateWonderlandBench('cheshire_cat', cc).solved, true);

  // Mad Hatter D Flip-Flop: D=1 then CLK rising edge latches Q=1
  let mh = createDefaultBenchState('mad_hatter');
  mh.a = true;
  assert.equal(evaluateWonderlandBench('mad_hatter', mh).solved, false);
  mh = stepDigitalClock('mad_hatter', mh);
  assert.equal(mh.q, true);
  assert.equal(evaluateWonderlandBench('mad_hatter', mh).solved, true);

  // Dormouse SR Latch: S=1, R=0 -> CLK latches Q=1, stays Q=1 when S returns 0
  let dm = createDefaultBenchState('dormouse');
  dm.a = true;
  dm.b = false;
  dm = stepDigitalClock('dormouse', dm);
  dm.a = false;
  assert.equal(evaluateWonderlandBench('dormouse', dm).solved, true);

  // March Hare Half Adder Carry: A=1, B=1 -> Carry=1
  const mr = createDefaultBenchState('march_hare');
  mr.a = true;
  mr.b = true;
  assert.equal(evaluateWonderlandBench('march_hare', mr).solved, true);

  // Queen of Hearts AND: A=1, B=1 -> Y=1
  const qh = createDefaultBenchState('queen_of_hearts');
  qh.a = true;
  qh.b = true;
  assert.equal(evaluateWonderlandBench('queen_of_hearts', qh).solved, true);

  // White Queen XOR: A=1, B=0 -> Y=1
  const wq = createDefaultBenchState('white_queen');
  wq.a = true;
  wq.b = false;
  assert.equal(evaluateWonderlandBench('white_queen', wq).solved, true);

  // Tweedledum OR: A=1, B=0 -> Y=1
  const td = createDefaultBenchState('tweedledum');
  td.a = true;
  assert.equal(evaluateWonderlandBench('tweedledum', td).solved, true);

  // Tweedledee NOR (De Morgan): A=0, B=0 -> Y=1
  const te = createDefaultBenchState('tweedledee');
  te.a = false;
  te.b = false;
  assert.equal(evaluateWonderlandBench('tweedledee', te).solved, true);

  // Jabberwock Universal NAND: A=1, B=1 -> Y=0 breaks shield
  const jw = createDefaultBenchState('jabberwock');
  jw.a = true;
  jw.b = true;
  const jwEval = evaluateWonderlandBench('jabberwock', jw);
  assert.equal(jwEval.digitalOut, false);
  assert.equal(jwEval.solved, true);
});
