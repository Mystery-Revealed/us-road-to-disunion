// gamemanager.test.js — drives the manager the way socketHandlers does and
// inspects the emit instructions it returns. No sockets involved.
//
// Road to Disunion is a SOLO game with ONE class group, no variants and no AI
// rival, so these focus on the solo lifecycle, the per-ROUND accuracy row the
// Command Center needs (spec §9), and the one thing no sibling game has to
// prove: that two students in the same session are dealt DIFFERENT hands and
// are still graded on the same fifteen actions.

import test from 'node:test';
import assert from 'node:assert/strict';
import { GameManager } from '../src/GameManager.js';
import game from '../src/games/usRoadToDisunion.js';

const PIN = '4242';

function makeSession(manager, { requireApproval = false } = {}) {
  const res = manager.createSession({ pin: PIN, requireApproval });
  assert.ok(res.joinCode, 'session created');
  return res.joinCode;
}

function join(manager, joinCode, nickname) {
  const res = manager.joinStudent({ joinCode, nickname, mode: 'solo' });
  assert.ok(!res.error, `join failed: ${res.error}`);
  return res;
}

const studentEvents = (emits, studentId, name) =>
  emits.filter((e) => e.to.type === 'student' && e.to.studentId === studentId && (!name || e.event === name));
const eventsOf = (emits, name) => emits.filter((e) => e.event === name);

function liveSide(manager, joinCode, studentId) {
  const session = manager.registry.get(joinCode);
  const match = session.matches.get(session.students.get(studentId).matchId);
  return match.gameState.sides[match.side];
}

// Tap the gap with the given verdict. Sequence steps are noShuffle, so the
// presented index IS the real index — but map it anyway, exactly as a client
// would, so the test cannot pass by accident if that ever changes.
function play(manager, joinCode, studentId, verdict) {
  const ss = liveSide(manager, joinCode, studentId);
  const step = ss.steps[ss.cursor];
  const real = step.choices.findIndex((c) => c.verdict === verdict);
  const presented = ss.shuffles[ss.cursor].indexOf(real);
  const res = manager.submitMove({ joinCode, studentId, move: { kind: 'sequence', choiceIndex: presented } });
  assert.ok(!res.error, `submit failed: ${res.error}`);
  return res;
}

function playAll(manager, joinCode, studentId, verdict) {
  let last;
  for (let i = 0; i < game.totalActions; i++) last = play(manager, joinCode, studentId, verdict);
  return last;
}

test('createSession rejects a bad PIN', () => {
  const manager = new GameManager();
  assert.equal(manager.createSession({ pin: 'abc' }).error, 'bad_pin');
  assert.equal(manager.createSession({ pin: '12345' }).error, 'bad_pin');
});

test('the default game is Road to Disunion', () => {
  const manager = new GameManager();
  assert.equal(manager.registry.get(makeSession(manager)).gameId, 'us-road-to-disunion');
});

test('teacher ops require the right PIN', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  assert.equal(manager.endSession({ joinCode, pin: '9999' }).error, 'bad_pin');
  assert.equal(manager.setApproval({ joinCode, pin: '0000', requireApproval: false }).error, 'bad_pin');
});

test('a student joins and the first card is already sliding in', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  const res = join(manager, joinCode, 'Ana');

  const begin = studentEvents(res.emits, res.studentId, 'match:begin');
  assert.equal(begin.length, 1, 'solo match begins on join — no pairing to wait for');
  assert.equal(begin[0].payload.side, 'chronicler');
  assert.equal(begin[0].payload.rivalMeters, null, 'nobody to beat');
  assert.equal(begin[0].payload.chapterCount, 3);
  assert.deepEqual(begin[0].payload.meters, { unionStrain: 50 });
  assert.equal(begin[0].payload.meta.vault.length, 5, 'the vault ships for the client-side streak');

  const round = studentEvents(res.emits, res.studentId, 'chapter:event')[0].payload;
  assert.equal(round.chapter.title, 'Warnings');
  assert.equal(round.chapter.date, '1819–1845');

  const turn = studentEvents(res.emits, res.studentId, 'turn:begin')[0].payload;
  assert.equal(turn.kind, 'sequence');
  assert.equal(turn.pick, 'gap');
  assert.equal(turn.rail.length, 2, 'both anchors seated');
  assert.equal(turn.choices.length, 4);
  assert.equal(turn.stepInChapter, 0);
  assert.equal(turn.chapterSteps, 5, 'five placements per round');
  assert.equal(turn.seconds, 25);
});

test('two students in one session are dealt different hands — and graded the same way', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  // Draws are random, so compare enough pairs that identical hands twenty times
  // running would be the bug, not the coincidence.
  let sawDifferent = false;
  for (let i = 0; i < 20 && !sawDifferent; i++) {
    const a = join(manager, joinCode, `A${i}`);
    const b = join(manager, joinCode, `B${i}`);
    const hand = (r) => liveSide(manager, joinCode, r.studentId).steps.map((s) => s.card.id).join(',');
    if (hand(a) !== hand(b)) sawDifferent = true;
    assert.equal(liveSide(manager, joinCode, a.studentId).steps.length, 15);
    assert.equal(liveSide(manager, joinCode, b.studentId).steps.length, 15);
  }
  assert.ok(sawDifferent, 'every student should get their own draw');
});

test('fifteen exact placements earn 100% and Master Chronicler, timeline attached', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  const res = join(manager, joinCode, 'Ana');

  const last = playAll(manager, joinCode, res.studentId, 'right');
  const end = studentEvents(last.emits, res.studentId, 'match:end');
  assert.equal(end.length, 1, 'match ends after 15 actions');
  assert.equal(end[0].payload.you.accuracy, 100);
  assert.equal(end[0].payload.you.ending.key, 'master');
  assert.equal(end[0].payload.rival, null);
  assert.equal(end[0].payload.you.trail.length, 15);

  const debrief = end[0].payload.you.debrief;
  assert.equal(debrief.rounds.length, 3);
  assert.equal(debrief.rounds[0].cards.length, 7);
  assert.match(debrief.closingLine, /slavery\.$/);

  const roster = manager.roster(manager.registry.get(joinCode));
  assert.equal(roster.students[0].status, 'completed');
  assert.equal(roster.students[0].accuracy, 100);
});

test('fifteen far misses earn 0% and Shuffled Deck', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  const res = join(manager, joinCode, 'Ben');
  const end = studentEvents(playAll(manager, joinCode, res.studentId, 'wrong').emits, res.studentId, 'match:end')[0];
  assert.equal(end.payload.you.accuracy, 0);
  assert.equal(end.payload.you.ending.key, 'shuffled');
});

test('every resolution carries the card, its year, and its divideLine', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  const res = join(manager, joinCode, 'Cam');
  for (let i = 0; i < game.totalActions; i++) {
    const expected = liveSide(manager, joinCode, res.studentId).steps[i].card.id;
    const r = play(manager, joinCode, res.studentId, ['right', 'partial', 'wrong'][i % 3]);
    const resolution = studentEvents(r.emits, res.studentId, 'turn:resolution')[0].payload;
    assert.equal(resolution.reveal.card.id, expected, `card ${i + 1}`);
    assert.ok(resolution.reveal.card.year, 'the year arrives only now');
    assert.ok(resolution.reveal.divideLine);
    assert.ok(Number.isInteger(resolution.reveal.correctGap));
    assert.ok(resolution.feedback);
  }
});

test('the prompt never leaks the answer, at any point in a round', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  const res = join(manager, joinCode, 'Ivy');
  for (let i = 0; i < game.totalActions; i++) {
    const r = play(manager, joinCode, res.studentId, 'right');
    for (const turn of studentEvents(r.emits, res.studentId, 'turn:begin')) {
      const wire = JSON.stringify(turn.payload);
      assert.ok(!wire.includes('correctGap'), `step ${i}: turn:begin leaked the gap`);
      assert.ok(!wire.includes('divideLine'), `step ${i}: turn:begin leaked the line`);
      assert.ok(!/"verdict"/.test(wire), `step ${i}: turn:begin leaked a verdict`);
    }
  }
});

test('the per-ROUND accuracy row ticks live, five actions per round', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  const res = join(manager, joinCode, 'Liv');

  const r = play(manager, joinCode, res.studentId, 'right');
  const roster1 = eventsOf(r.emits, 'lobby:update').at(-1).payload;
  assert.equal(roster1.meta.chapters.length, 3);
  assert.equal(roster1.meta.chapters[0].title, 'Warnings');
  assert.deepEqual(roster1.chapterAccuracy[0], { count: 1, average: 100 });
  assert.deepEqual(roster1.chapterAccuracy[1], { count: 0, average: null });
  assert.equal(roster1.matches[0].chapter, 1, 'one of five placements done → still round 1');

  play(manager, joinCode, res.studentId, 'wrong');
  const roster2 = manager.roster(manager.registry.get(joinCode));
  assert.deepEqual(roster2.chapterAccuracy[0], { count: 2, average: 50 });

  play(manager, joinCode, res.studentId, 'partial');
  const roster3 = manager.roster(manager.registry.get(joinCode));
  assert.deepEqual(roster3.chapterAccuracy[0], { count: 3, average: 50 }, '1 + 0 + 0.5 over 3');

  play(manager, joinCode, res.studentId, 'right');
  play(manager, joinCode, res.studentId, 'right'); // closes round 1
  const roster4 = manager.roster(manager.registry.get(joinCode));
  assert.equal(roster4.matches[0].chapter, 2, 'five placements done → on round 2');
});

test('two students\' answers pool into the same per-round bucket', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  const a = join(manager, joinCode, 'Ana');
  const b = join(manager, joinCode, 'Ben');
  play(manager, joinCode, a.studentId, 'right');
  play(manager, joinCode, b.studentId, 'wrong');
  const roster = manager.roster(manager.registry.get(joinCode));
  assert.deepEqual(roster.chapterAccuracy[0], { count: 2, average: 50 },
    'even though they were placing different cards');
});

test('class accuracy is one group — there is nothing to pick (spec §1)', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  const a = join(manager, joinCode, 'Ana');
  const b = join(manager, joinCode, 'Ben');
  playAll(manager, joinCode, a.studentId, 'right');
  playAll(manager, joinCode, b.studentId, 'wrong');
  const roster = manager.roster(manager.registry.get(joinCode));
  assert.deepEqual(Object.keys(roster.classAccuracy), ['chronicler']);
  assert.equal(roster.classAccuracy.chronicler.count, 2);
  assert.equal(roster.classAccuracy.chronicler.average, 50);
});

test('the teacher\'s very first lobby:update already shows in_progress', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  const res = join(manager, joinCode, 'Cam');
  const lobbyUpdates = eventsOf(res.emits, 'lobby:update');
  assert.equal(lobbyUpdates.length, 1);
  assert.equal(lobbyUpdates[0].payload.students[0].status, 'in_progress');
});

test('approval gate: a solo student waits, then starts on approve', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager, { requireApproval: true });
  const res = join(manager, joinCode, 'Mara');
  assert.equal(res.approved, false);
  assert.equal(studentEvents(res.emits, res.studentId, 'match:begin').length, 0);

  const ok = manager.approveStudent({ joinCode, pin: PIN, studentId: res.studentId });
  assert.equal(studentEvents(ok.emits, res.studentId, 'join:approved').length, 1);
  assert.equal(studentEvents(ok.emits, res.studentId, 'match:begin').length, 1);
});

test('a wrong-kind move is rejected', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  const res = join(manager, joinCode, 'Ana');
  const bad = manager.submitMove({ joinCode, studentId: res.studentId, move: { kind: 'decision', choiceIndex: 0 } });
  assert.equal(bad.error, 'wrong_step_kind');
});

test('rejoin restores the live rail without leaking the answer', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  const res = join(manager, joinCode, 'Ana');
  play(manager, joinCode, res.studentId, 'right'); // one card placed

  manager.markDisconnected({ joinCode, studentId: res.studentId });
  const back = manager.rejoinStudent({ joinCode, studentId: res.studentId });
  assert.ok(!back.error);
  assert.equal(back.sync.screen, 'match');
  assert.equal(back.sync.chapterEvent.chapter.title, 'Warnings');
  assert.equal(back.sync.turn.kind, 'sequence');
  assert.equal(back.sync.turn.stepInChapter, 1, 'on the second card of the round');
  assert.equal(back.sync.turn.rail.length, 3, 'the placed card is seated on the restored rail');
  assert.equal(back.sync.turn.reveal, undefined, 'a reconnect never leaks the answer card');
  assert.equal(back.sync.turn.card.year, undefined);
});

test('a reconnecting student keeps the SAME hand, not a fresh draw', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  const res = join(manager, joinCode, 'Ana');
  const before = liveSide(manager, joinCode, res.studentId).steps.map((s) => s.card.id);
  manager.markDisconnected({ joinCode, studentId: res.studentId });
  manager.rejoinStudent({ joinCode, studentId: res.studentId });
  const after = liveSide(manager, joinCode, res.studentId).steps.map((s) => s.card.id);
  assert.deepEqual(after, before);
});

test('a finished student who reconnects gets the result screen back, timeline and all', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  const res = join(manager, joinCode, 'Ana');
  playAll(manager, joinCode, res.studentId, 'right');
  const back = manager.rejoinStudent({ joinCode, studentId: res.studentId });
  assert.equal(back.sync.screen, 'result');
  assert.equal(back.sync.matchEnd.you.accuracy, 100);
  assert.equal(back.sync.matchEnd.you.trail.length, 15);
  assert.equal(back.sync.matchEnd.you.debrief.rounds.length, 3);
});

test('end_session wipes the session from memory', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  join(manager, joinCode, 'Ana');
  const res = manager.endSession({ joinCode, pin: PIN });
  assert.ok(eventsOf(res.emits, 'session:ended').length >= 2, 'teacher + student notified');
  assert.equal(manager.registry.get(joinCode), undefined);
});

test('students cannot reach teacher data: report requires the PIN', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  assert.equal(manager.sessionReport({ joinCode, pin: '1111' }).error, 'bad_pin');
  assert.ok(manager.sessionReport({ joinCode, pin: PIN }).report);
});

// REGRESSION: the nickname filter used to substring-match mild words, so
// "Michelle" and "Shelly" tripped 'hell' and "Dickinson" tripped 'dick' — real
// students were told "Please pick a different name" and could not join at all.
test('ordinary student names are not rejected as profanity', () => {
  const manager = new GameManager();
  const joinCode = makeSession(manager);
  for (const name of ['Michelle', 'Shelly', 'Dickinson', 'Cassandra', 'Hellen', 'Damian']) {
    join(manager, joinCode, name); // join() asserts the server accepted it
  }
  // ...while the words the filter exists for are still refused.
  for (const bad of ['shit', 'Dick', 'hell']) {
    assert.throws(() => join(manager, joinCode, bad), /nickname_blocked/, `"${bad}" must still be blocked`);
  }
});
