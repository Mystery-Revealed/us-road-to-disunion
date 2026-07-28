// MatchView.jsx — one card at a time: round intro (once per round) → the
// timeline rail with a card sliding in from the right → drag it to a gap (or
// tap the gap) → verdict flash → the card glides to its true slot and reads
// its divideLine → (every third correct in a row) a "Strange But True" vault
// card → next card. Solo, one class group: it's always your turn, no rival.

import { useEffect, useRef, useState } from 'react';
import { emitAck, errorText } from '../../services/socket.js';
import { Art } from '../../services/assets.jsx';
import VocabText from './VocabText.jsx';
import StrainMeter from '../shared/StrainMeter.jsx';

// Every round in this game deals exactly 5 graded cards, so the engine's own
// cursor→chapter map (_stepGame.js STEP_TO_CHAPTER) reduces to
// floor(stepIndex / 5). A content test pins the 3×5 shape, so this constant
// cannot silently drift.
const CARDS_PER_ROUND = 5;

export default function MatchView({ state, dispatch }) {
  const { match } = state;
  const { eventCard, turn, feedback } = match;
  const vault = match.begin?.meta?.vault || [];

  // RACE-PROOF ROUND DERIVATION (see [[chapter-chip-race-fix]]). GameManager
  // pushes the NEXT round's chapter:event AND its first turn:begin
  // synchronously with THIS round's last turn:resolution — so while
  // boundary-closing feedback is on screen, BOTH eventCard.chapter and
  // turn.chapter have already advanced. Only feedback.stepIndex is baked into
  // the resolution payload and is therefore safe.
  const rounds = match.begin?.meta?.chapters || [];
  const liveRound = eventCard?.chapter || turn?.chapter;
  let round = liveRound;
  if (feedback && Number.isInteger(feedback.stepIndex) && rounds.length) {
    const index = Math.floor(feedback.stepIndex / CARDS_PER_ROUND);
    const r = rounds[index];
    if (r) round = { index, count: rounds.length, title: r.title, date: r.date };
  }

  // Streak tracking (spec §4.3): pure client theatre, ungraded, and NEVER
  // reported to the server. Every third correct placement IN A ROW opens the
  // next vault card. A ref (not state) drives the count so the check happens
  // exactly once per resolution, independent of React's render timing.
  const streakRef = useRef(0);
  const shownVaultsRef = useRef(new Set());
  const [vaultIndex, setVaultIndex] = useState(null);

  useEffect(() => {
    if (!feedback || !Number.isInteger(feedback.stepIndex)) return;
    streakRef.current = feedback.verdict === 'right' ? streakRef.current + 1 : 0;
    if (streakRef.current > 0 && streakRef.current % 3 === 0) {
      const idx = streakRef.current / 3 - 1;
      if (idx < vault.length && !shownVaultsRef.current.has(idx)) {
        shownVaultsRef.current.add(idx);
        setVaultIndex(idx);
      }
    }
  }, [feedback?.stepIndex]);

  const strain = match.meters?.unionStrain ?? 50;

  return (
    <div className="match">
      <header className="match-header">
        {round && (
          <div className="chapter-chip">
            Round {round.index + 1} of {round.count} · {round.title} · {round.date}
          </div>
        )}
      </header>

      <StrainMeter value={strain} />
      <StrainCrack value={strain} />

      <div className="match-body single">
        <section className="action-panel" aria-live="polite">
          {feedback ? (
            <FeedbackReveal
              key={feedback.stepIndex}
              feedback={feedback}
              matchEnded={!!state.matchEnd}
              vault={vaultIndex != null ? vault[vaultIndex] : null}
              onDone={() => { setVaultIndex(null); dispatch({ type: 'dismiss-feedback' }); }}
            />
          ) : eventCard ? (
            <RoundIntro eventCard={eventCard} onContinue={() => dispatch({ type: 'dismiss-event' })} />
          ) : turn?.yourTurn && turn.kind === 'sequence' ? (
            <SequencePanel key={turn.stepIndex} turn={turn} />
          ) : (
            <div className="waiting-panel"><div className="pulse-dot" aria-hidden="true" /><p>Steady…</p></div>
          )}
        </section>
      </div>
    </div>
  );
}

/* -------- Union Strain crack, creeping along the table edge -------- */

function StrainCrack({ value }) {
  const pct = Math.max(0, Math.min(100, ((value ?? 50) - 50) / 50 * 100));
  return (
    <div className="strain-crack-wrap" aria-hidden="true">
      <div className="strain-crack-reveal" style={{ clipPath: `inset(0 ${100 - pct}% 0 0)` }}>
        <svg className="strain-crack-svg" viewBox="0 0 400 20" preserveAspectRatio="none">
          <path d="M0,10 L16,7 L30,14 L48,5 L64,13 L82,8 L100,15 L120,6 L138,13 L156,9 L176,3 L196,12 L216,7 L236,15 L254,9 L272,5 L292,14 L310,8 L330,15 L350,6 L370,12 L400,9" />
        </svg>
      </div>
    </div>
  );
}

/* -------- the round intro: typographic, no photo (spec §5) -------- */

function RoundIntro({ eventCard, onContinue }) {
  const c = eventCard.chapter;
  return (
    <div className="event-card round-intro">
      <div className="event-kicker">Round {c.index + 1} of {c.count} · {c.date}</div>
      <h2>{c.title}</h2>
      <p className="event-text"><VocabText text={eventCard.text} /></p>
      <button className="btn big" onClick={onContinue}>See the timeline</button>
    </div>
  );
}

/* -------- the timeline rail + incoming card + gaps -------- */

function SequencePanel({ turn }) {
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [err, setErr] = useState('');
  const [hoverGap, setHoverGap] = useState(null);
  const [dragging, setDragging] = useState(false);
  const cardRef = useRef(null);
  const dragInfo = useRef({ startX: 0, startY: 0 });
  const [seconds, setSeconds] = useState(turn.seconds || 25);

  const rail = turn.rail || [];
  const totalGaps = rail.length + 1;
  const unsureIndex = (turn.choices || []).length - 1;

  useEffect(() => {
    busyRef.current = false;
    setBusy(false);
    setErr('');
    setHoverGap(null);
    setDragging(false);
    setSeconds(turn.seconds || 25);
    if (cardRef.current) cardRef.current.style.transform = '';
  }, [turn.stepIndex]);

  // The 25-second sand timer (spec §3): pure theatre. A lapse submits the
  // reserved "I'm not sure" choice, which grades exactly like a wrong guess —
  // never worse — and never crashes or stalls the round.
  useEffect(() => {
    if (seconds <= 0) {
      if (!busyRef.current) submit(unsureIndex);
      return;
    }
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds]);

  async function submit(choiceIndex) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setDragging(false);
    const res = await emitAck('student:submit_move', { move: { kind: 'sequence', choiceIndex } });
    if (!res.ok) { setErr(errorText(res.error)); busyRef.current = false; setBusy(false); }
  }

  /* ---- drag: pointer-based, with a plain tap on a gap as the reliable fallback ---- */

  function onCardPointerDown(e) {
    if (busyRef.current) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragInfo.current = { startX: e.clientX, startY: e.clientY };
    setDragging(true);
  }

  function onCardPointerMove(e) {
    if (!dragging || busyRef.current) return;
    const dx = e.clientX - dragInfo.current.startX;
    const dy = e.clientY - dragInfo.current.startY;
    if (cardRef.current) cardRef.current.style.transform = `translate(${dx}px, ${dy}px) scale(1.04)`;
    const under = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.gap-slot');
    const g = under ? Number(under.dataset.gap) : null;
    setHoverGap(Number.isInteger(g) ? g : null);
  }

  function onCardPointerUp() {
    if (!dragging || busyRef.current) return;
    setDragging(false);
    if (cardRef.current) cardRef.current.style.transform = '';
    if (hoverGap != null) { submit(hoverGap); return; }
    setHoverGap(null);
  }

  return (
    <div className="sequence-panel">
      <div className="sequence-top">
        <p className="decision-prompt">{turn.prompt}</p>
        <SandTimer seconds={seconds} total={turn.seconds || 25} />
      </div>

      <div
        ref={cardRef}
        className={`incoming-card ${dragging ? 'dragging' : ''} ${busy ? 'busy' : ''}`}
        onPointerDown={onCardPointerDown}
        onPointerMove={onCardPointerMove}
        onPointerUp={onCardPointerUp}
        onPointerCancel={onCardPointerUp}
      >
        <Art name={turn.card.art} alt={turn.card.title} className="incoming-art" />
        <div className="incoming-title">{turn.card.title}</div>
        <div className="drag-hint">✋ Drag me — or tap a gap below</div>
      </div>

      <div className="timeline-rail-wrap">
        <div className="timeline-rail" role="group" aria-label="The timeline">
          {Array.from({ length: totalGaps }).map((_, gap) => (
            <div key={`slot-${gap}`} className="rail-slot">
              <button
                type="button"
                className={`gap-slot ${hoverGap === gap ? 'hover' : ''}`}
                data-gap={gap}
                disabled={busy}
                onClick={() => submit(gap)}
                aria-label={(turn.choices || []).find((c) => c.gap === gap)?.label || `Gap ${gap + 1}`}
              >
                <span aria-hidden="true">+</span>
              </button>
              {rail[gap] && (
                <div className={`rail-card ${rail[gap].anchor ? 'anchor' : ''}`} title={rail[gap].title}>
                  <Art name={rail[gap].art} alt={rail[gap].title} className="rail-art" />
                  <div className="rail-year">{rail[gap].year}</div>
                  {rail[gap].anchor && <div className="rail-anchor-tag">seated</div>}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <button className="btn ghost unsure-btn" disabled={busy} onClick={() => submit(unsureIndex)}>
        I'm not sure — show me where it goes
      </button>
      <p className="err" role="alert">{err}</p>
    </div>
  );
}

function SandTimer({ seconds, total }) {
  const pct = Math.max(0, Math.min(100, (seconds / total) * 100));
  const low = seconds <= 8;
  return (
    <div className={`sand-timer ${low ? 'low' : ''}`} aria-label={`${seconds} seconds left`}>
      <span aria-hidden="true">⏳</span>
      <div className="sand-track"><div className="sand-fill" style={{ width: `${pct}%` }} /></div>
      <span className="sand-seconds">{seconds}s</span>
    </div>
  );
}

/* -------- verdict → the card glides to its true slot → (maybe) the vault -------- */

const VERDICT_UI = {
  right: { label: 'Exactly there.', className: 'right', icon: '✅' },
  partial: { label: 'One gap off.', className: 'partial', icon: '⚠️' },
  wrong: { label: 'Not there.', className: 'wrong', icon: '❌' },
};

function FeedbackReveal({ feedback, matchEnded, vault, onDone }) {
  const [stage, setStage] = useState('verdict'); // 'verdict' | 'reveal' | 'vault'
  const v = VERDICT_UI[feedback.verdict] || VERDICT_UI.wrong;

  if (stage === 'verdict') {
    return (
      <div className="feedback-panel">
        <div className={`verdict-badge ${v.className} flash`}>
          <span aria-hidden="true">{v.icon}</span> {v.label}
        </div>
        <p className="feedback-text"><VocabText text={feedback.feedback} /></p>
        <button className="btn big" onClick={() => setStage('reveal')}>See where it goes</button>
      </div>
    );
  }

  if (stage === 'vault' && vault) {
    return (
      <div className="vault-card">
        <div className="vault-frame-art"><Art name="vault_frame.webp" alt="An engraved brass vault door" className="vault-art" /></div>
        <div className="event-kicker">Strange But True</div>
        <h2>{vault.title}</h2>
        <p className="vault-year">{vault.year}</p>
        <p className="vault-text">{vault.text}</p>
        <p className="muted vault-note">This card is a bonus — it never changes your score.</p>
        <button className="btn big" onClick={onDone}>
          {matchEnded ? 'See your Timeline Trials Report' : 'Next card'}
        </button>
      </div>
    );
  }

  const r = feedback.reveal;
  return (
    <div className="reveal-card">
      <div className="event-kicker">Where it really goes</div>
      <div className="glide-slot">
        <div className={`glide-card ${v.className}`}>
          <Art name={r.card.art} alt={r.card.title} className="glide-art" />
          <div className="glide-year">{r.card.year}</div>
          <div className="glide-title">{r.card.title}</div>
        </div>
      </div>
      <p className="reveal-happened"><VocabText text={r.divideLine} /></p>
      <button className="btn big" onClick={() => (vault ? setStage('vault') : onDone())}>
        {vault ? 'Open the vault' : matchEnded ? 'See your Timeline Trials Report' : 'Next card'}
      </button>
    </div>
  );
}
