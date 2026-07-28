// content.test.js — the answer key is history, so the tests read like a
// fact-check. Twenty-four cards, three pools, the dates they sort on, the
// divideLine rules from spec §4.1, and the sensitivity rules from spec §11.

import test from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, CARD_BY_ID, ROUNDS, VAULT, drawPoolFor } from '../src/games/usRoadToDisunion.content.js';
import { COPY } from '../src/games/usRoadToDisunion.copy.js';
import game, { phasesFor, endingFor, CARDS_PER_ROUND, SECONDS_PER_CARD } from '../src/games/usRoadToDisunion.js';

// Em dashes are punctuation, not words.
const wordCount = (s) => s.replace(/[—–-]{1,}/g, ' ').trim().split(/\s+/).filter(Boolean).length;

// The ten divideLines the build spec wrote itself (§4.2). They are pinned
// verbatim further down instead of being measured: §4.1's 22-word cap is
// written as a rule for the FOURTEEN cards the spec left to be authored, and
// two of the spec's own lines (Wilmot, Compromise of 1850) run past it.
const SPEC_AUTHORED = new Set([
  'missouri_compromise', 'liberator', 'nullification', 'texas_annexation', 'wilmot_proviso',
  'compromise_1850', 'uncle_toms_cabin', 'kansas_nebraska', 'sumner_caning', 'dred_scott',
]);

/* ------------------------------- the bank ------------------------------- */

test('the bank is exactly 24 cards, 8 per pool', () => {
  assert.equal(CARDS.length, 24);
  for (const pool of ['A', 'B', 'C']) {
    assert.equal(CARDS.filter((c) => c.pool === pool).length, 8, `pool ${pool} holds 8`);
  }
});

test('every card id is unique and every sort key is unique', () => {
  assert.equal(new Set(CARDS.map((c) => c.id)).size, 24, 'ids');
  assert.equal(new Set(CARDS.map((c) => c.sort)).size, 24,
    'sort keys must be unique — a tie would make a gap ambiguous');
});

test('every sort key is a real YYYYMMDD inside the era, and matches its display year', () => {
  for (const c of CARDS) {
    const y = Math.floor(c.sort / 10000);
    const m = Math.floor(c.sort / 100) % 100;
    const d = c.sort % 100;
    assert.equal(y, c.year, `${c.id}: sort year must match the displayed year`);
    assert.ok(m >= 1 && m <= 12, `${c.id}: month ${m}`);
    assert.ok(d >= 1 && d <= 31, `${c.id}: day ${d}`);
    assert.ok(c.year >= 1819 && c.year <= 1860, `${c.id}: ${c.year} is outside 1819–1860`);
  }
});

// Every date in the bank, spelled out. If a future edit moves one, this fails
// loudly rather than quietly reordering the timeline students are graded on.
test('the dates are the real dates (spec §2.1)', () => {
  assert.deepEqual(
    Object.fromEntries(CARDS.map((c) => [c.id, c.sort])),
    {
      missouri_applies: 18190213,      // Tallmadge Amendment
      missouri_compromise: 18200306,
      tariff_abominations: 18280519,
      jefferson_day_toasts: 18300413,
      liberator: 18310101,             // first issue
      nullification: 18321124,         // SC Ordinance of Nullification
      gag_rule: 18360526,              // Pinckney Resolutions
      texas_annexation: 18451229,      // admitted as a state
      war_with_mexico: 18460513,       // declaration of war
      wilmot_proviso: 18460808,
      gold_rush: 18480124,             // Sutter's Mill
      seneca_falls: 18480719,
      compromise_1850: 18500918,
      uncle_toms_cabin: 18520320,      // book publication
      gadsden_purchase: 18540425,      // Senate ratification
      kansas_nebraska: 18540530,
      anthony_burns: 18540602,
      border_ruffians: 18550330,       // the "bogus legislature" election
      bleeding_kansas: 18560521,       // sacking of Lawrence
      sumner_caning: 18560522,         // the very next day
      dred_scott: 18570306,
      lincoln_douglas: 18580821,       // first debate
      harpers_ferry: 18591016,
      lincoln_elected: 18601106,       // elected; SC secedes 20 Dec
    },
  );
});

test('the caning happened the day AFTER Lawrence was sacked', () => {
  assert.equal(CARD_BY_ID.sumner_caning.sort - CARD_BY_ID.bleeding_kansas.sort, 1,
    'one day apart, in that order — a student who flips them earns the partial');
});

test('Gadsden sorts before Kansas-Nebraska (ratification, not proclamation)', () => {
  assert.ok(CARD_BY_ID.gadsden_purchase.sort < CARD_BY_ID.kansas_nebraska.sort,
    'the southern railroad route was already bought — that is why Douglas needed a northern one');
});

/* ---------------------------- the divideLines ---------------------------- */

test('every card has a divideLine, and the fourteen authored ones obey the 22-word cap', () => {
  assert.equal(CARDS.filter((c) => !SPEC_AUTHORED.has(c.id)).length, 14);
  for (const c of CARDS) {
    assert.ok(c.divideLine, `${c.id} has a divideLine`);
    assert.match(c.divideLine, /[.?]”?$/, `${c.id}: divideLines end on a full stop`);
    if (SPEC_AUTHORED.has(c.id)) continue; // pinned verbatim below instead
    assert.ok(wordCount(c.divideLine) <= 22, `${c.id}: ${wordCount(c.divideLine)} words — cap is 22`);
  }
});

// The ten lines the build spec wrote itself (spec §4.2). Pinned verbatim so a
// future copy pass cannot quietly rewrite the author's voice.
test('the ten spec-authored divideLines are verbatim', () => {
  const spec = {
    missouri_compromise: 'Missouri slave, Maine free, a line at 36°30′ — balance saved, problem postponed. Jefferson heard “a fire bell in the night.”',
    liberator: 'Garrison prints page one and promises “I will be heard” — abolition now has a megaphone the South can’t ignore.',
    nullification: 'South Carolina declares a federal law void. This round it’s a tariff. Keep the idea in view.',
    texas_annexation: 'Delayed ten years because Texas meant slave-state weight — then admitted anyway, and Mexico reaches for its sword.',
    wilmot_proviso: 'A Pennsylvania congressman moves to ban slavery in any land won from Mexico. It fails — and redraws politics by section, not by party.',
    compromise_1850: 'California free; a harsher Fugitive Slave Act as the price. Clay’s last deal — passed in five pieces by Stephen Douglas after tempers turned deadly.',
    uncle_toms_cabin: 'Stowe’s novel puts slavery’s cruelty in Northern parlors; the South bans it. Both reactions deepen the trench.',
    kansas_nebraska: 'Douglas erases the 36°30′ line for railroad votes. Settlers will “vote” on slavery — with rifles inbound.',
    sumner_caning: 'A senator beaten unconscious at his desk for an anti-slavery speech. When words fail in the Capitol itself, what’s left?',
    dred_scott: 'The Court rules Black Americans can never be citizens and Congress can’t stop slavery’s spread — compromise itself declared unconstitutional.',
  };
  for (const [id, line] of Object.entries(spec)) {
    assert.equal(CARD_BY_ID[id].divideLine, line, `${id} must match the build spec word for word`);
  }
});

test('slavery is named plainly across the bank, not euphemised (spec §11)', () => {
  const bank = CARDS.map((c) => c.divideLine).join(' ');
  assert.ok((bank.match(/slave|slavery|enslaved/gi) || []).length >= 8,
    'the fuse was slavery; the cards say so');
  assert.doesNotMatch(bank, /peculiar institution|states.? rights alone|way of life/i,
    'no euphemisms for slavery');
});

test('violence is named, never described (spec §11)', () => {
  const all = [...CARDS.map((c) => c.divideLine), ...VAULT.map((v) => v.text)].join(' ');
  assert.doesNotMatch(all, /\bblood(y|ied)?\b|gore|skull|brains|screams?|hacked|mutilat/i,
    'the fact is named; the wound never is');
  assert.match(CARD_BY_ID.bleeding_kansas.divideLine, /Pottawatomie/,
    'Pottawatomie is named in one clause, without detail');
  assert.match(CARD_BY_ID.sumner_caning.divideLine, /beaten unconscious/,
    'the caning is stated as fact and stops there');
});

/* ------------------------------- the rounds ------------------------------ */

test('three rounds, each seating two anchors from the right era', () => {
  assert.deepEqual(ROUNDS.map((r) => r.title), ['Warnings', 'Bargains', 'The Breaking']);
  assert.deepEqual(ROUNDS.map((r) => r.date), ['1819–1845', '1846–1854', '1854–1860']);
  assert.deepEqual(ROUNDS.map((r) => r.anchors), [
    ['missouri_compromise', 'texas_annexation'],
    ['war_with_mexico', 'kansas_nebraska'],
    ['kansas_nebraska', 'lincoln_elected'],
  ]);
});

test('every anchor is flagged as an anchor in the bank, and vice versa', () => {
  const seated = new Set(ROUNDS.flatMap((r) => r.anchors));
  const flagged = new Set(CARDS.filter((c) => c.anchor).map((c) => c.id));
  assert.deepEqual([...seated].sort(), [...flagged].sort());
  assert.equal(flagged.size, 5, 'five distinct anchors — Kansas-Nebraska serves two rounds');
});

test('Kansas-Nebraska is the hinge: it closes Round 2 and opens Round 3, and is never drawable', () => {
  assert.equal(ROUNDS[1].anchors[1], 'kansas_nebraska');
  assert.equal(ROUNDS[2].anchors[0], 'kansas_nebraska');
  for (const round of ROUNDS) {
    assert.ok(!drawPoolFor(round).some((c) => c.id === 'kansas_nebraska'),
      `${round.title} must not deal the hinge as a graded card`);
  }
});

test('each round can deal at least five cards, and more than five exist so runs vary', () => {
  const sizes = ROUNDS.map((r) => drawPoolFor(r).length);
  assert.deepEqual(sizes, [6, 7, 6]);
  for (const n of sizes) assert.ok(n > CARDS_PER_ROUND, 'a pool with exactly five would deal the same hand forever');
});

test('anchors carry no strain; drawable cards climb pool by pool', () => {
  for (const c of CARDS) {
    if (c.anchor) assert.equal(c.strain, 0, `${c.id}: seated cards never move the meter`);
    else assert.ok(c.strain >= 1 && c.strain <= 6, `${c.id}: strain ${c.strain} out of range`);
  }
  const avg = (pool) => {
    const cs = CARDS.filter((c) => c.pool === pool && !c.anchor);
    return cs.reduce((a, c) => a + c.strain, 0) / cs.length;
  };
  assert.ok(avg('A') < avg('B'), 'Bargains strain harder than Warnings');
  assert.ok(avg('B') < avg('C'), 'The Breaking strains hardest');
});

test('a full run always ends with the table cracked wide open, whatever the draw', () => {
  // Min/max reachable Union Strain over every possible hand: five of each pool.
  const bounds = ROUNDS.map((r) => {
    const s = drawPoolFor(r).map((c) => c.strain).sort((a, b) => a - b);
    return {
      min: s.slice(0, CARDS_PER_ROUND).reduce((a, b) => a + b, 0),
      max: s.slice(-CARDS_PER_ROUND).reduce((a, b) => a + b, 0),
    };
  });
  const min = 50 + bounds.reduce((a, b) => a + b.min, 0);
  const max = 50 + bounds.reduce((a, b) => a + b.max, 0);
  assert.ok(min >= 95, `the quietest possible hand still reaches ${min}`);
  assert.ok(max >= 100, `the loudest reaches ${max} (clamped to 100)`);
});

/* -------------------------------- the vault ------------------------------ */

test('five vault cards, each ending on the point rather than the laugh (spec §11)', () => {
  assert.equal(VAULT.length, 5);
  assert.deepEqual(VAULT.map((v) => v.id), [
    'foote_pistol', 'hit_him_again', 'burning_effigies', 'beechers_bibles', 'santa_annas_leg',
  ]);
  for (const v of VAULT) {
    assert.ok(v.title && v.year && v.text, `${v.id} is complete`);
    assert.ok(v.text.length > 200, `${v.id} is a real story, not a caption`);
  }
  assert.match(VAULT[0].text, /coming to work armed/);
  assert.match(VAULT[1].text, /no longer one audience/);
  assert.match(VAULT[2].text, /stopped speaking in some Northern towns/);
  assert.match(VAULT[3].text, /already left the church/);
  assert.match(VAULT[4].text, /restarted the same argument/);
});

test('effigy is defined for the student who meets it in the vault', () => {
  assert.match(VAULT[2].text, /An effigy is a dummy/);
  assert.ok(COPY.vocab.some((v) => v.term === 'effigy'));
});

/* ------------------------------ the compiled game ------------------------ */

test('the compiled shape is 3 rounds × 5 placements = 15 graded actions', () => {
  const phases = phasesFor();
  assert.equal(phases.length, 3);
  assert.deepEqual(phases.map((p) => p.steps.length), [5, 5, 5]);
  assert.equal(game.totalActions, 15);
  assert.equal(game.chapterCount, 3);
});

test('every step is a 25-second, no-shuffle sequence step', () => {
  for (const step of phasesFor().flatMap((p) => p.steps)) {
    assert.equal(step.kind, 'sequence');
    assert.equal(step.noShuffle, true, 'gap order is the information — never shuffle it');
    assert.equal(step.seconds, SECONDS_PER_CARD);
  }
});

test('the choice count grows with the rail: 4,5,6,7,8 in every round', () => {
  for (const phase of phasesFor()) {
    assert.deepEqual(phase.steps.map((s) => s.choices.length), [4, 5, 6, 7, 8],
      'two anchors → 3 gaps, +1 gap per placement, +1 reserved "I\'m not sure"');
  }
});

test('every step offers exactly one right choice, and the reserved choice is always last', () => {
  for (const step of phasesFor().flatMap((p) => p.steps)) {
    assert.equal(step.choices.filter((c) => c.verdict === 'right').length, 1);
    const partials = step.choices.filter((c) => c.verdict === 'partial').length;
    assert.ok(partials === 1 || partials === 2,
      'two adjacent gaps, unless the card belongs at one end of the rail');
    const last = step.choices.at(-1);
    assert.equal(last.gap, null);
    assert.equal(last.verdict, 'wrong', 'not answering scores exactly what a bad guess scores');
    assert.match(last.label, /I’m not sure/);
  }
});

test('the incoming card never carries its year or its divideLine — those are the answer', () => {
  for (const step of phasesFor().flatMap((p) => p.steps)) {
    assert.deepEqual(Object.keys(step.card).sort(), ['art', 'id', 'title']);
    assert.equal(step.card.year, undefined);
    assert.equal(step.card.divideLine, undefined);
    // …but the reveal, which ships only in the resolution, has both.
    assert.equal(step.reveal.card.year, CARD_BY_ID[step.card.id].year);
    assert.equal(step.reveal.divideLine, CARD_BY_ID[step.card.id].divideLine);
  }
});

test('the rail shipped with each prompt is already seated in true order', () => {
  for (const phase of phasesFor()) {
    for (const step of phase.steps) {
      const years = step.rail.map((c) => CARD_BY_ID[c.id].sort);
      assert.deepEqual(years, [...years].sort((a, b) => a - b), 'the rail is always chronologically true');
    }
    const final = phase.finalRail.map((c) => CARD_BY_ID[c.id].sort);
    assert.deepEqual(final, [...final].sort((a, b) => a - b));
    assert.equal(phase.finalRail.length, 7, 'two anchors plus five placements');
  }
});

test('every choice on a card carries the SAME strain, so the meter cannot grade', () => {
  for (const step of phasesFor().flatMap((p) => p.steps)) {
    const strains = new Set(step.choices.map((c) => c.effects.unionStrain));
    assert.equal(strains.size, 1, `${step.card.id}: right, partial, wrong and skipped all cost the same`);
    assert.equal([...strains][0], CARD_BY_ID[step.card.id].strain);
  }
});

test('feedback always teaches: every miss names where the card actually goes', () => {
  for (const step of phasesFor().flatMap((p) => p.steps)) {
    const card = CARD_BY_ID[step.card.id];
    for (const ch of step.choices) {
      assert.ok(ch.feedback.includes(card.divideLine), 'the divideLine is read out no matter what');
      if (ch.verdict !== 'right') {
        assert.ok(ch.feedback.includes(card.title), 'and a miss names the card');
        assert.match(ch.feedback, /belongs (before|after|between) /, 'and where it belongs');
      }
    }
    assert.match(step.choices.find((c) => c.verdict === 'right').feedback, /^Exactly there\./);
    assert.match(step.choices.filter((c) => c.verdict === 'partial')[0].feedback, /^One gap off\./);
  }
});

/* ------------------------------ endings + copy --------------------------- */

test('the three tiers cut where the spec says they cut', () => {
  assert.deepEqual(
    [100, 80, 79, 50, 49, 0].map((a) => endingFor(0, a).key),
    ['master', 'master', 'apprentice', 'apprentice', 'shuffled', 'shuffled'],
  );
});

test('a maxed-out meter cannot buy a better tier — accuracy alone decides', () => {
  assert.equal(endingFor(100, 20).key, 'shuffled', 'Union Strain at 100 with 20% accuracy is still the bottom tier');
  assert.equal(endingFor(0, 100).key, 'master');
});

test('the ending titles are the spec\'s three', () => {
  assert.equal(COPY.endings.master.title, 'Master Chronicler');
  assert.equal(COPY.endings.apprentice.title, 'Apprentice Archivist');
  assert.equal(COPY.endings.shuffled.title, 'Shuffled Deck');
});

test('the closing line is the unit thesis, verbatim (spec §3)', () => {
  assert.equal(COPY.closingLine,
    'Every card bought time. None of them solved the problem underneath: slavery.');
});

test('no ending celebrates: the tiers grade knowing the road, not liking it', () => {
  const all = Object.values(COPY.endings).map((e) => `${e.title} ${e.text}`).join(' ');
  assert.doesNotMatch(all, /congratulations|victory|triumph|glorious|you win/i);
});

test('the four spec §2.2 vocabulary terms are all defined', () => {
  const terms = COPY.vocab.map((v) => v.term);
  for (const t of ['timeline', 'chronology', 'compromise', 'popular sovereignty', 'secede']) {
    assert.ok(terms.includes(t), `missing definition: ${t}`);
  }
  for (const v of COPY.vocab) assert.match(v.def, /^[A-Z].*\.$/, `${v.term}: a plain sentence`);
});

/* ------------------------------ what meta ships -------------------------- */

test('meta ships the vault and the round names, and never an answer', () => {
  const meta = JSON.stringify(game.meta);
  assert.equal(game.meta.vault.length, 5);
  assert.deepEqual(game.meta.chapters.map((c) => c.title), ['Warnings', 'Bargains', 'The Breaking']);
  assert.equal(game.meta.bankSize, 24);
  assert.equal(game.meta.secondsPerCard, 25);
  // meta ships whole at match:begin, so nothing in it may hand over the ordering.
  // The vault is flavour — rewards, not an answer key — but a divideLine tells a
  // student what the card IS and where it sits, so none may appear here.
  for (const c of CARDS) {
    assert.ok(!meta.includes(c.divideLine), `meta leaks ${c.id}'s divideLine`);
  }
  assert.ok(!meta.includes('correctGap') && !meta.includes('verdict'),
    'and no fragment of the answer key');
});
