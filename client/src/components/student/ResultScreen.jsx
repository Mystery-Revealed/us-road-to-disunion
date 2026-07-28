// ResultScreen.jsx — the Timeline Trials Report (spec §3): accuracy (the
// score that matters — never the meter), the assembled 1819–1860 timeline
// this student actually built (misses already glided to their true slot
// during play; here each card is marked with the verdict it earned), the
// ending tier, and the closing line that keeps the unit thesis honest.

import { Art } from '../../services/assets.jsx';
import VocabText from './VocabText.jsx';

const TIER_CLASS = { master: 'win', apprentice: 'mid', shuffled: 'low' };
const VERDICT_ICON = { right: '✅', partial: '⚠️', wrong: '❌' };
const VERDICT_LABEL = { right: 'Exactly there', partial: 'One gap off', wrong: 'Missed' };

export default function ResultScreen({ state, dispatch }) {
  const end = state.matchEnd;
  const you = end.you;
  const ending = you.ending;
  const tier = TIER_CLASS[ending.key] || 'mid';
  const debrief = you.debrief || {};

  return (
    <div className="card result-screen">
      <div className="event-kicker">The Timeline Trials Report</div>

      <div className={`front-page ${tier}`}>
        <div className="front-page-dateline">THE ROAD TO DISUNION · 1819–1860</div>
        <h1 className="front-page-headline">{ending.title}</h1>
        <div className="front-page-rule" />
      </div>

      <Art name="title_hero.webp" alt="A long map table in a dark navy war room, a glowing gold timeline rail" className="result-art" />

      <div className={`ending-block ${tier}`}>
        <p>{ending.text}</p>
      </div>

      <div className="accuracy-block">
        <div className="accuracy-number">{you.accuracy}%</div>
        <div>
          <b>Your accuracy — the score your teacher sees.</b>
          <p>Exact gap counts full credit; one gap off counts half. Union Strain below was drama the whole way through.</p>
        </div>
      </div>

      <div className="meters-final-block" aria-label="Union Strain, final state">
        <div className="meters-final-row">
          <span className="meter-final">⚡ {debrief.strainTitle || 'Union Strain'}, final: <b>{you.meters?.unionStrain ?? 0}</b></span>
        </div>
        {debrief.strainNote && <p className="muted strain-note">{debrief.strainNote}</p>}
      </div>

      <div className="timeline-block">
        <h3>{debrief.timelineTitle || 'The timeline you built'}</h3>
        {debrief.timelineNote && <p className="muted">{debrief.timelineNote}</p>}

        {(debrief.rounds || []).map((round, ri) => (
          <div key={ri} className="final-round">
            <div className="final-round-title">{round.title} <span className="muted">({round.date})</span></div>
            <div className="final-round-cards">
              {round.cards.map((c) => (
                <div key={c.id} className={`final-card ${c.anchor ? 'anchor' : c.verdict ? c.verdict : ''}`}>
                  <Art name={c.art} alt={c.title} className="final-card-art" />
                  <div className="final-card-year">{c.year}</div>
                  <div className="final-card-title">{c.title}</div>
                  {c.anchor ? (
                    <div className="final-card-tag anchor-tag">Already seated</div>
                  ) : (
                    <div className="final-card-tag" aria-label={VERDICT_LABEL[c.verdict]}>
                      {VERDICT_ICON[c.verdict] || ''} {VERDICT_LABEL[c.verdict] || ''}
                    </div>
                  )}
                  <p className="final-card-line"><VocabText text={c.divideLine} /></p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {debrief.closingLine && (
        <div className="closing-line-block">
          <p>{debrief.closingLine}</p>
        </div>
      )}

      <div className="btn-col">
        <button className="btn big" onClick={() => dispatch({ type: 'play-again' })}>
          Play again — a new hand of cards
        </button>
      </div>
    </div>
  );
}
