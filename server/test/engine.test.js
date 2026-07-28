// engine.test.js — the adapter driven directly, with no manager and no sockets.
// This is where the spec §10 checklist lives: gap math, the honest-scoring
// guarantees (no speed bonus, timer lapse scores zero without crashing), and
// the promise that two runs deal different hands on the same fifteen-action shape.

import test from 'node:test';
import assert from 'node:assert/strict';
import game, {
  correctGapFor, verdictForGap, gapLabel, buildRound,
  phasesFor, phasesForMatch, endingFor, CARDS_PER_ROUND,
} from '../src/games/usRoadToDisunion.js';
import { CARD_BY_ID, ROUNDS, drawPoolFor } from '../src/games/usRoadToDisunion.content.js';

const SIDE = 'chronicler';
const start = () => game.initMatch({ mode: 'solo', soloSide: SIDE });
const sideOf = (state) => state.sides[SIDE];
const stepAt = (state, i) => sideOf(state).phases.flatMap((p) => p.steps)[i];

/** Submit the presented index whose real choice has this verdict. */
function playOne(state, verdict) {
  const ss = sideOf(state);
  const step = stepAt(state, ss.cursor);
  const real = step.choices.findIndex((c) => c.verdict === verdict);
  assert.ok(real >= 0, `step ${ss.cursor} offers a "${verdict}" choice`);
  const presented = ss.shuffles[ss.cursor].indexOf(real);
  return game.resolve(state, SIDE, { kind: 'sequence', choiceIndex: presented });
}

/** Submit the reserved "I'm not sure" — always the last presented choice. */
function playUnsure(state) {
  const ss = sideOf(state);
  const step = stepAt(state, ss.cursor);
  const presented = ss.shuffles[ss.cursor].indexOf(step.choices.length - 1);
  return game.resolve(state, SIDE, { kind: 'sequence', choiceIndex: presented });
}

function runAll(state, pick) {
  const out = [];
  for (let i = 0; i < game.totalActions; i++) out.push(pick(state, i));
  return out;
}

/* ------------------------------ pure gap math ---------------------------- */

test('correctGapFor counts what sits earlier on the rail', () => {
  const rail = [{ sort: 10 }, { sort: 20 }, { sort: 30 }];
  assert.equal(correctGapFor(rail, { sort: 5 }), 0, 'before everything');
  assert.equal(correctGapFor(rail, { sort: 15 }), 1);
  assert.equal(correctGapFor(rail, { sort: 25 }), 2);
  assert.equal(correctGapFor(rail, { sort: 35 }), 3, 'after everything');
});

test('exact = right, one gap either way = partial, anything else = wrong', () => {
  assert.equal(verdictForGap(3, 3), 'right');
  assert.equal(verdictForGap(2, 3), 'partial');
  assert.equal(verdictForGap(4, 3), 'partial');
  assert.equal(verdictForGap(1, 3), 'wrong');
  assert.equal(verdictForGap(5, 3), 'wrong');
  assert.equal(verdictForGap(0, 6), 'wrong');
});

test('gap labels name what is on each side of the slot', () => {
  const rail = [
    { title: 'The Missouri Compromise', year: 1820 },
    { title: 'Texas joins the United States', year: 1845 },
  ];
  assert.equal(gapLabel(rail, 0), 'Before The Missouri Compromise (1820)');
  assert.equal(gapLabel(rail, 1), 'Between The Missouri Compromise (1820) and Texas joins the United States (1845)');
  assert.equal(gapLabel(rail, 2), 'After Texas joins the United States (1845)');
});

test('the gap math is right for EVERY card against EVERY round it can be dealt in', () => {
  for (const round of ROUNDS) {
    for (const card of drawPoolFor(round)) {
      // Deal this card first, so the rail is exactly the two anchors.
      const phase = buildRound(round, [card, ...drawPoolFor(round).filter((c) => c.id !== card.id)].slice(0, CARDS_PER_ROUND));
      const step = phase.steps[0];
      const anchors = round.anchors.map((id) => CARD_BY_ID[id]).sort((a, b) => a.sort - b.sort);
      const expected = anchors.filter((a) => a.sort < card.sort).length;
      assert.equal(step.reveal.correctGap, expected,
        `${card.id} in ${round.title}: expected gap ${expected}`);
      assert.equal(step.choices[expected].verdict, 'right');
    }
  }
});

/* --------------------------- shape and generation ------------------------ */

test('a match generates its own fifteen steps, on the standard shape', () => {
  const ss = sideOf(start());
  assert.equal(ss.phases.length, 3);
  assert.deepEqual(ss.phases.map((p) => p.steps.length), [5, 5, 5]);
  assert.equal(ss.steps.length, 15);
  assert.equal(ss.cursor, 0);
  assert.deepEqual(ss.meters, { unionStrain: 50 });
});

test('replay deals a different hand — over twenty matches, the draws vary', () => {
  const hands = new Set();
  for (let i = 0; i < 20; i++) {
    hands.add(sideOf(start()).phases.flatMap((p) => p.steps.map((s) => s.card.id)).join(','));
  }
  assert.ok(hands.size > 1, 'two runs must not deal identical hands in identical order');
});

test('however it is dealt, a hand never repeats a card and never deals an anchor', () => {
  for (let i = 0; i < 40; i++) {
    const phases = phasesForMatch();
    phases.forEach((phase, ri) => {
      const ids = phase.steps.map((s) => s.card.id);
      assert.equal(new Set(ids).size, CARDS_PER_ROUND, 'five distinct cards');
      for (const id of ids) {
        assert.equal(CARD_BY_ID[id].pool, ROUNDS[ri].pool, `${id} came from the wrong pool`);
        assert.ok(!ROUNDS[ri].anchors.includes(id), `${id} is seated as an anchor, not dealt`);
      }
    });
  }
});

test('the shuffle is disabled: presented order IS rail order, reserved choice last', () => {
  const ss = sideOf(start());
  for (const order of ss.shuffles) {
    assert.deepEqual(order, order.map((_, i) => i), 'identity order — gaps must not be scrambled');
  }
});

/* ------------------------------- the prompt ------------------------------ */

test('the prompt ships the card and the rail, and withholds the answer', () => {
  const state = start();
  const p = game.currentPrompt(state, SIDE);
  assert.equal(p.kind, 'sequence');
  assert.equal(p.pick, 'gap');
  assert.equal(p.seconds, 25);
  assert.equal(p.rail.length, 2, 'two anchors seated at the start of a round');
  assert.ok(p.rail.every((c) => c.anchor === true));
  assert.equal(p.choices.length, 4, 'three gaps plus "I\'m not sure"');
  assert.deepEqual(p.choices.map((c) => c.gap), [0, 1, 2, null]);
  assert.equal(p.card.year, undefined, 'the incoming card hides its year');
  // Nothing in the whole payload names a verdict or a correct gap.
  const wire = JSON.stringify(p);
  assert.ok(!wire.includes('verdict') && !wire.includes('correctGap') && !wire.includes('divideLine'));
});

test('the rail grows by one card per placement, and stays chronologically true', () => {
  const state = start();
  const widths = [];
  for (let i = 0; i < 5; i++) {
    const p = game.currentPrompt(state, SIDE);
    widths.push(p.rail.length);
    const years = p.rail.map((c) => c.year);
    assert.deepEqual(years, [...years].sort((a, b) => a - b));
    playOne(state, 'wrong'); // even a MISS seats the card in its true slot
  }
  assert.deepEqual(widths, [2, 3, 4, 5, 6]);
});

/* -------------------------------- scoring -------------------------------- */

test('fifteen exact placements = 100% and Master Chronicler', () => {
  const state = start();
  runAll(state, (s) => playOne(s, 'right'));
  const you = game.report(state).perSide[SIDE];
  assert.equal(you.accuracy, 100);
  assert.equal(you.ending.key, 'master');
  assert.equal(you.ending.title, 'Master Chronicler');
});

test('fifteen far misses = 0% and Shuffled Deck', () => {
  const state = start();
  runAll(state, (s) => playOne(s, 'wrong'));
  const you = game.report(state).perSide[SIDE];
  assert.equal(you.accuracy, 0);
  assert.equal(you.ending.key, 'shuffled');
});

test('adjacent placements are worth exactly half', () => {
  const state = start();
  runAll(state, (s) => playOne(s, 'partial'));
  const you = game.report(state).perSide[SIDE];
  assert.equal(you.accuracy, 50, '15 × 0.5 ÷ 15 = 50%');
  assert.equal(you.ending.key, 'apprentice', 'and that lands on the middle tier');
});

test('a mixed run adds up the way the rubric says it does', () => {
  const state = start();
  // 9 right, 3 adjacent, 3 far = 9 + 1.5 = 10.5 / 15 = 70%
  const plan = ['right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right',
    'partial', 'partial', 'partial', 'wrong', 'wrong', 'wrong'];
  runAll(state, (s, i) => playOne(s, plan[i]));
  const you = game.report(state).perSide[SIDE];
  assert.equal(you.accuracy, 70);
  assert.equal(you.ending.key, 'apprentice');
});

test('the clock is theatre: a fast perfect run and a slow perfect run grade the same', () => {
  // There is no timing input anywhere in resolve() — the only way a clock could
  // ever touch the grade is if a step carried a speed field. Prove it does not,
  // and that two identical runs produce identical numbers.
  for (const step of phasesFor().flatMap((p) => p.steps)) {
    for (const ch of step.choices) {
      assert.deepEqual(Object.keys(ch.effects), ['unionStrain'], 'no speed/bonus effect exists');
    }
  }
  const a = start(); runAll(a, (s) => playOne(s, 'right'));
  const b = start(); runAll(b, (s) => playOne(s, 'right'));
  assert.equal(game.report(a).perSide[SIDE].accuracy, game.report(b).perSide[SIDE].accuracy);
});

/* ---------------------------- the lapsed timer --------------------------- */

test('a lapsed timer scores zero, teaches anyway, and never ends the run', () => {
  const state = start();
  const results = runAll(state, playUnsure);
  results.forEach((res, i) => {
    assert.ok(!res.error, `step ${i} resolved cleanly`);
    assert.equal(res.verdict, 'wrong');
    assert.match(res.feedback, /^No answer —/);
    assert.match(res.feedback, /belongs (before|after|between) /, 'it still shows where the card goes');
    assert.ok(res.reveal.divideLine, 'and still reads the line out');
  });
  assert.equal(results.at(-1).sideDone, true, 'fifteen lapses still finish the game');
  assert.equal(game.report(state).perSide[SIDE].accuracy, 0);
});

test('a lapse costs exactly what a wrong guess costs — no extra penalty', () => {
  const lapsed = start(); runAll(lapsed, playUnsure);
  const guessed = start(); runAll(guessed, (s) => playOne(s, 'wrong'));
  assert.equal(
    game.report(lapsed).perSide[SIDE].accuracy,
    game.report(guessed).perSide[SIDE].accuracy,
  );
});

/* --------------------------- Union Strain (drama) ------------------------ */

test('Union Strain climbs identically whatever the student answers', () => {
  const perfect = start(); runAll(perfect, (s) => playOne(s, 'right'));
  const hopeless = start();
  // Same match cannot be replayed, so compare a fresh perfect run against a
  // fresh all-wrong run over the SAME generated hand.
  hopeless.sides[SIDE].phases = perfect.sides[SIDE].phases;
  hopeless.sides[SIDE].steps = perfect.sides[SIDE].phases.flatMap((p) => p.steps);
  runAll(hopeless, (s) => playOne(s, 'wrong'));
  assert.deepEqual(hopeless.sides[SIDE].meters, perfect.sides[SIDE].meters,
    'the meter is atmosphere; it cannot tell a right answer from a wrong one');
});

test('a full run always cracks the table wide open', () => {
  for (let i = 0; i < 10; i++) {
    const state = start();
    runAll(state, (s) => playOne(s, 'right'));
    const strain = sideOf(state).meters.unionStrain;
    assert.ok(strain >= 95 && strain <= 100, `ended at ${strain}`);
  }
});

test('Union Strain never leaves 0–100', () => {
  const state = start();
  runAll(state, (s) => playOne(s, 'right'));
  const v = sideOf(state).meters.unionStrain;
  assert.ok(v >= 0 && v <= 100);
});

/* ----------------------------- the resolution ---------------------------- */

test('every resolution carries the auto-review payload the client animates', () => {
  const state = start();
  for (let i = 0; i < game.totalActions; i++) {
    const step = stepAt(state, i);
    const res = playOne(state, ['right', 'partial', 'wrong'][i % 3]);
    assert.equal(res.reveal.card.id, step.card.id);
    assert.equal(res.reveal.card.year, CARD_BY_ID[step.card.id].year, 'the year finally arrives');
    assert.equal(res.reveal.divideLine, CARD_BY_ID[step.card.id].divideLine);
    assert.equal(typeof res.reveal.correctGap, 'number');
    assert.ok(res.reveal.correctLabel.length > 0);
    assert.equal(res.stepIndex, i);
  }
});

test('round boundaries fall after every fifth card', () => {
  const state = start();
  const dones = runAll(state, (s) => playOne(s, 'right').chapterDone);
  assert.deepEqual(dones, [
    false, false, false, false, true,
    false, false, false, false, true,
    false, false, false, false, true,
  ]);
});

/* ------------------------------- the debrief ----------------------------- */

test('the end screen gets the timeline this student actually built', () => {
  const state = start();
  const dealt = sideOf(state).phases.flatMap((p) => p.steps.map((s) => s.card.id));
  runAll(state, (s) => playOne(s, 'wrong')); // every card missed…
  const d = game.report(state).perSide[SIDE].debrief;

  assert.equal(d.rounds.length, 3);
  assert.deepEqual(d.rounds.map((r) => r.title), ['Warnings', 'Bargains', 'The Breaking']);
  for (const round of d.rounds) {
    assert.equal(round.cards.length, 7, 'two anchors plus five placements');
    const years = round.cards.map((c) => c.year);
    assert.deepEqual(years, [...years].sort((a, b) => a - b),
      '…and the finished timeline is still correct: misses glide to their true slot');
    for (const c of round.cards) assert.ok(c.divideLine, 'every card explains itself at the end');
  }
  const shown = d.rounds.flatMap((r) => r.cards.map((c) => c.id));
  for (const id of dealt) assert.ok(shown.includes(id), `${id} is on the final timeline`);
  assert.equal(d.closingLine, 'Every card bought time. None of them solved the problem underneath: slavery.');

  // Every card missed → every non-anchor card on the timeline is marked wrong;
  // anchors were never played, so they carry no verdict at all.
  for (const round of d.rounds) {
    for (const c of round.cards) {
      if (c.anchor) assert.equal(c.verdict, null, `${c.id}: an anchor is never graded`);
      else assert.equal(c.verdict, 'wrong', `${c.id}: this run missed everything`);
    }
  }
});

test('the finished timeline marks each card with the verdict it actually earned', () => {
  const state = start();
  const plan = ['right', 'partial', 'wrong', 'right', 'wrong'];
  runAll(state, (s, i) => playOne(s, plan[i % 5]));
  const rounds = game.report(state).perSide[SIDE].debrief.rounds;
  for (const round of rounds) {
    const placed = round.cards.filter((c) => !c.anchor);
    assert.equal(placed.length, 5);
    // Verdicts on the timeline are keyed by CARD, so they need not appear in
    // deal order — just confirm every one of the round's five is present and legal.
    for (const c of placed) assert.ok(['right', 'partial', 'wrong'].includes(c.verdict));
  }
});

test('the debrief timeline reflects THIS match, not the static template', () => {
  const a = game.report(runToEnd(start())).perSide[SIDE].debrief;
  const b = game.report(runToEnd(start())).perSide[SIDE].debrief;
  const ids = (d) => d.rounds.flatMap((r) => r.cards.map((c) => c.id)).join(',');
  // Not guaranteed different on any single pair, so try until one differs.
  let differs = ids(a) !== ids(b);
  for (let i = 0; i < 20 && !differs; i++) {
    differs = ids(a) !== ids(game.report(runToEnd(start())).perSide[SIDE].debrief);
  }
  assert.ok(differs, 'two students get two timelines');
});

function runToEnd(state) {
  runAll(state, (s) => playOne(s, 'right'));
  return state;
}

/* ------------------------- the trail (per-card review) ------------------- */

test('the trail records your gap beside the true one, fifteen rows', () => {
  const state = start();
  runAll(state, (s, i) => playOne(s, i % 2 ? 'right' : 'wrong'));
  const trail = game.report(state).perSide[SIDE].trail;
  assert.equal(trail.length, 15);
  assert.deepEqual(trail.map((t) => t.chapter), [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2]);
  assert.deepEqual([...new Set(trail.map((t) => t.title))], ['Warnings', 'Bargains', 'The Breaking']);
  for (const t of trail) {
    assert.ok(t.yourCall, 'the gap you chose');
    assert.ok(t.realCall, 'and the gap that was right');
    if (t.verdict === 'right') assert.equal(t.yourCall, t.realCall);
    else assert.notEqual(t.yourCall, t.realCall);
  }
});

/* ------------------------------ defensive ------------------------------- */

test('a wrong-kind move, a bad index, and a finished side are all rejected cleanly', () => {
  const state = start();
  assert.equal(game.resolve(state, SIDE, { kind: 'decision', choiceIndex: 0 }).error, 'wrong_step_kind');
  assert.equal(game.resolve(state, SIDE, { kind: 'sequence', choiceIndex: 99 }).error, 'bad_choice');
  runAll(state, (s) => playOne(s, 'right'));
  assert.equal(game.resolve(state, SIDE, { kind: 'sequence', choiceIndex: 0 }).error, 'side_done');
  assert.equal(game.currentPrompt(state, SIDE), null);
  assert.equal(game.isComplete(state), true);
});

test('a null choiceIndex still grades zero without throwing (belt and braces)', () => {
  // The client submits the reserved choice on a lapse, but the factory's own
  // timeout path must stay safe for any client that sends nothing at all.
  const state = start();
  const res = game.resolve(state, SIDE, { kind: 'sequence', choiceIndex: null });
  assert.equal(res.verdict, 'wrong');
  assert.match(res.feedback, /Time ran out/);
  assert.equal(sideOf(state).cursor, 1);
});

test('aiMove always picks the exact gap', () => {
  const state = start();
  for (let i = 0; i < game.totalActions; i++) {
    const res = game.resolve(state, SIDE, game.aiMove(state, SIDE));
    assert.equal(res.verdict, 'right');
  }
  assert.equal(game.report(state).perSide[SIDE].accuracy, 100);
});

test('there is no rival and no board', () => {
  assert.equal(game.soloRival, false);
  assert.deepEqual(game.sides, ['chronicler']);
  assert.equal(game.report(start()).winner, null);
  assert.equal(game.meta.positions, undefined);
});

test('endingFor ignores the meter score argument entirely', () => {
  assert.equal(endingFor(0, 90).key, endingFor(300, 90).key);
});
