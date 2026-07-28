// usRoadToDisunion.js — Unit 6 U.S. History adapter: "Road to Disunion:
// Timeline Trials" (SOLO, one class group, no variants, no AI rival).
//
// THE DESIGN (spec §0): sequencing IS the content. Event cards from 1819 to
// 1860 fly in one at a time and have to be dropped into the right gap on a
// growing timeline. Three rounds × five placements = 15 graded actions. The
// student physically builds the escalation from compromise to collapse, which
// is TEKS 8.1A doing real work rather than a worksheet of dates.
//
// EVERY RUN DEALS A DIFFERENT HAND (spec §6). This is the first game in the
// fleet whose steps are GENERATED, not written: buildRound() samples five
// drawable cards from a round's pool, deals them in random order, and computes
// each card's gap choices against the rail as it stands AT THAT MOMENT. The
// factory's new `phasesForMatch` hook calls it once per side at match start, so
// two students sitting next to each other are placing different cards into
// different rails — but on the same fifteen-action, three-round shape, which
// keeps accuracy comparable across the class and keeps the Command Center's
// per-round row meaningful.
//
// THE RAIL IS ALWAYS TRUE, WHICH IS WHAT MAKES THE GAP MATH HONEST. A missed
// card glides to its REAL slot (spec §3) rather than staying where the student
// dropped it. So the seated rail is in true chronological order at every step,
// the correct gap for the next card is a fact and not a function of earlier
// mistakes, and one bad placement can never cascade into five.
//
// SCORING (spec §3, Common Standards §1). Exact gap = right = 1. One gap off =
// partial = 0.5. Anything else = wrong = 0. Server-side, verdict-only.
//   • The 25-second timer is pure theatre. It touches nothing: a lapse submits
//     the reserved "I'm not sure" choice, which scores the same zero as a wrong
//     guess and still shows the card's true slot and its divideLine.
//   • There is NO speed bonus anywhere. A fast perfect run and a slow perfect
//     run grade identically, and a test pins that.
//   • Union Strain is atmosphere. Every choice on a card carries the SAME
//     strain effect, so the meter cannot reward or punish accuracy.
//
// Reading level: 8th-grade content at a 5th-grade reading level (Common
// Standards §3). TEKS 8.7B, 8.7E, 8.1A, 8.29B.

import { createStepGame } from './_stepGame.js';
import { CARDS, CARD_BY_ID, ROUNDS, VAULT, drawPoolFor } from './usRoadToDisunion.content.js';
import { COPY, VERDICT_LEAD, UNSURE_LABEL } from './usRoadToDisunion.copy.js';

// One class group — no pick screen, no sides to compare (spec §1).
export const SIDES = ['chronicler'];

export const CARDS_PER_ROUND = 5;
export const SECONDS_PER_CARD = 25;

export const METERS = {
  unionStrain: {
    name: 'Union Strain',
    icon: 'strain',
    blurb: 'How hard the country is pulling against itself. Atmosphere only — it climbs the same whether you place a card perfectly or miss it.',
  },
};

export const START_METERS = { unionStrain: 50 };

// ---------------------------------------------------------------------------
// Gap math — the heart of the game.
//
// A rail of N seated cards has N+1 gaps. Gap `g` means "between seated[g-1] and
// seated[g]", so gap 0 is before everything and gap N is after everything.
// ---------------------------------------------------------------------------

/** Where a card truly belongs on a rail sorted ascending by `sort`. */
export function correctGapFor(rail, card) {
  return rail.filter((c) => c.sort < card.sort).length;
}

/** exact = right · one gap either way = partial · anything else = wrong. */
export function verdictForGap(gap, correctGap) {
  const off = Math.abs(gap - correctGap);
  if (off === 0) return 'right';
  if (off === 1) return 'partial';
  return 'wrong';
}

/** The human label for a gap: what sits on each side of it. */
export function gapLabel(rail, gap) {
  const before = rail[gap - 1];
  const after = rail[gap];
  if (!before) return `Before ${after.title} (${after.year})`;
  if (!after) return `After ${before.title} (${before.year})`;
  return `Between ${before.title} (${before.year}) and ${after.title} (${after.year})`;
}

/** "…it belongs after the Compromise of 1850" — used in miss feedback. */
function whereItGoes(rail, gap) {
  const before = rail[gap - 1];
  const after = rail[gap];
  if (!before) return `before ${after.title}`;
  if (!after) return `after ${before.title}`;
  return `between ${before.title} and ${after.title}`;
}

// ---------------------------------------------------------------------------
// The dealer.
// ---------------------------------------------------------------------------

function shuffled(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const byTime = (a, b) => a.sort - b.sort;

/**
 * Build one round's five graded steps.
 *
 * `deal` is the exact list of cards to hand out, in hand-out order — passed in
 * rather than drawn here so the static template (below) and the tests can build
 * a deterministic round without touching Math.random.
 */
export function buildRound(round, deal) {
  const rail = round.anchors.map((id) => CARD_BY_ID[id]).sort(byTime);
  // Every rail this game ever shows is seated in true order, so a card's
  // correct gap never depends on how well the student did earlier.
  const seatedAnchors = rail.map((c) => railCard(c, true));

  const steps = deal.map((card) => {
    const correctGap = correctGapFor(rail, card);
    const snapshot = rail.map((c) => railCard(c, round.anchors.includes(c.id)));
    const target = whereItGoes(rail, correctGap);

    const choices = rail.map((_, i) => i).concat([rail.length]).map((gap) => {
      const verdict = verdictForGap(gap, correctGap);
      const lead = VERDICT_LEAD[verdict];
      return {
        gap,
        label: gapLabel(rail, gap),
        verdict,
        // Identical on every choice: the meter is atmosphere, never a grade.
        effects: { unionStrain: card.strain },
        feedback: verdict === 'right'
          ? `${lead} ${card.divideLine}`
          : `${lead} ${card.title} belongs ${target}. ${card.divideLine}`,
      };
    });

    // The reserved final choice (spec §6): what a lapsed timer submits, and what
    // a stuck student can tap. `gap: null` keeps it off the rail in the client.
    choices.push({
      gap: null,
      label: UNSURE_LABEL,
      verdict: 'wrong',
      effects: { unionStrain: card.strain },
      feedback: `${VERDICT_LEAD.skipped} ${card.title} belongs ${target}. ${card.divideLine}`,
    });

    // Seat the card where it TRULY goes, ready for the next deal.
    rail.splice(correctGap, 0, card);

    return {
      kind: 'sequence',
      // Gap order IS the information — the rail runs left to right and the
      // reserved choice must stay last, so this step opts out of the shuffle.
      noShuffle: true,
      seconds: SECONDS_PER_CARD,
      prompt: `Where does this go?`,
      // Display-only, shipped in the prompt. NO year and NO divideLine: those
      // are the answer, and they arrive only in the resolution's reveal.
      card: { id: card.id, title: card.title, art: card.art },
      rail: snapshot,
      // Ships ONLY in the resolution (_stepGame.js) — the auto-review payload
      // the client animates: the card glides to `correctGap` and reads its line.
      reveal: {
        card: { id: card.id, title: card.title, year: card.year, art: card.art },
        correctGap,
        correctLabel: gapLabel(snapshot, correctGap),
        divideLine: card.divideLine,
      },
      choices,
    };
  });

  return {
    title: round.title,
    date: round.date,
    image: null, // the round intro is a typographic card; art lives on the cards
    event: round.event,
    anchors: seatedAnchors,
    // The rail as it stands once all five are seated — the end screen's
    // "timeline you built", handed back by debriefFor().
    finalRail: rail.map((c) => railCard(c, round.anchors.includes(c.id))),
    steps,
  };
}

// What a seated card looks like to the client. Year included: it is already on
// the rail, so showing it is the point — that is the scaffold the next card is
// placed against.
function railCard(card, isAnchor) {
  return { id: card.id, title: card.title, year: card.year, art: card.art, anchor: !!isAnchor };
}

// ---------------------------------------------------------------------------
// The two phase builders the factory needs.
//
//   phasesFor      — the STATIC template. Deterministic (the first five
//                    drawable cards of each pool, in pool order). It is what
//                    the factory validates every generated draw against, and
//                    what the content tests read, so it must stay a real,
//                    playable game and not a stub.
//   phasesForMatch — the LIVE draw, once per side per match.
// ---------------------------------------------------------------------------

export function phasesFor() {
  return ROUNDS.map((round) => buildRound(round, drawPoolFor(round).slice(0, CARDS_PER_ROUND)));
}

export function phasesForMatch() {
  return ROUNDS.map((round) =>
    buildRound(round, shuffled(drawPoolFor(round)).slice(0, CARDS_PER_ROUND)));
}

// ---------------------------------------------------------------------------
// Endings — tiered by ACCURACY, never by the meter (spec §3).
//   ≥ 80  Master Chronicler
//   50–79 Apprentice Archivist
//   < 50  Shuffled Deck
// ---------------------------------------------------------------------------

export const MASTER_MIN = 80;
export const APPRENTICE_MIN = 50;

export function meterScore(meters) {
  return meters.unionStrain || 0;
}

export function endingFor(_score, accuracy = 0) {
  const tier = accuracy >= MASTER_MIN ? 'master' : accuracy >= APPRENTICE_MIN ? 'apprentice' : 'shuffled';
  const e = COPY.endings[tier];
  return { key: tier, title: e.title, text: e.text };
}

// The end screen (spec §3): the assembled 1819–1860 timeline this student
// actually built, round by round, plus the closing line. Built from the SIDE
// STATE because the draw was generated for this match alone — a static
// debrief could not know which fifteen cards were dealt.
//
// EACH PLACED CARD CARRIES ITS OWN VERDICT. The Apprentice Archivist ending
// (COPY.endings.apprentice) tells the student to "find the two or three that
// slipped" on the finished timeline — a promise that only means something if
// the timeline marks which ones did. `ss.actions` is pushed in cursor order,
// one entry per graded step, and every round's five steps are graded in the
// SAME order they're dealt in (buildRound), so zipping actions-by-round
// against steps-by-round by position recovers "which card, which verdict"
// without the engine needing to know anything about cards.
export function debriefFor(_key, sideState) {
  const phases = sideState?.phases || phasesFor();
  const actions = sideState?.actions || [];
  const d = COPY.debrief;

  const byRound = {};
  for (const a of actions) (byRound[a.chapter] ||= []).push(a);
  const verdictOf = {};
  phases.forEach((p, ri) => {
    const acts = byRound[ri] || [];
    p.steps.forEach((s, si) => { if (acts[si]) verdictOf[s.card.id] = acts[si].verdict; });
  });

  return {
    timelineTitle: d.timelineTitle,
    timelineNote: d.timelineNote,
    strainTitle: d.strainTitle,
    strainNote: d.strainNote,
    closingLine: COPY.closingLine,
    rounds: phases.map((p) => ({
      title: p.title,
      date: p.date,
      cards: p.finalRail.map((c) => ({
        ...c,
        divideLine: CARD_BY_ID[c.id]?.divideLine ?? '',
        // Anchors were never played — null, not a verdict. Everything else
        // gets right/partial/wrong so the finished timeline can mark misses.
        verdict: c.anchor ? null : (verdictOf[c.id] ?? null),
      })),
    })),
  };
}

// ---------------------------------------------------------------------------

export default createStepGame({
  id: 'us-road-to-disunion',
  title: 'Road to Disunion: Timeline Trials',
  sides: SIDES,                 // one class group — nothing to pick, nobody to beat
  modes: ['solo'],
  soloRival: false,
  startMeters: () => ({ ...START_METERS }),
  phasesFor,
  phasesForMatch,               // a fresh hand of fifteen cards per student
  meta: {
    meters: METERS,
    tagline: COPY.tagline,
    briefing: COPY.briefing,
    vocab: COPY.vocab,
    secondsPerCard: SECONDS_PER_CARD,
    // Ungraded client theatre (spec §3, §4.3): the client counts its own
    // streak and opens the next vault card at every third correct placement.
    // Safe to ship at match:begin — these are rewards, not the answer key.
    vault: VAULT,
    // Command Center per-round class accuracy (spec §9) — which round fooled
    // the class is the discussion fuel.
    chapters: ROUNDS.map((r) => ({ title: r.title, date: r.date })),
    // Card count, purely so the how-to screen can say "twenty-four".
    bankSize: CARDS.length,
  },
  scoreMeters: meterScore,
  endingFor,
  debriefFor,
});
