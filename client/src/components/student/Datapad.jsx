// Datapad.jsx — the student game. A small state machine over socket pushes:
// title → how → join (class code + name — spec §1: ONE class group, no pick
// screen) → (approval) → briefing → match (3 rounds × 5 placements = 15
// graded actions) → Timeline Trials Report. The server owns all truth; this
// component only renders what it's told.

import { useEffect, useReducer, useRef } from 'react';
import { getSocket, emitAck, errorText } from '../../services/socket.js';
import { Art } from '../../services/assets.jsx';
import VocabText from './VocabText.jsx';
import MatchView from './MatchView.jsx';
import ResultScreen from './ResultScreen.jsx';

const initialState = {
  screen: 'title', // title | how | join | waiting_approval | starting | briefing | match | result | ended
  joinCode: '',
  name: '',
  studentId: null,
  error: '',
  endedMessage: '',
  match: null,
  matchEnd: null,
};

function freshMatch(begin) {
  return {
    begin,
    meters: begin.meters,
    eventCard: null,
    turn: null,
    feedback: null,
  };
}

function mergeLive(match, payload) {
  const next = { ...match };
  if (payload.meters) next.meters = payload.meters;
  return next;
}

function reducer(state, action) {
  switch (action.type) {
    case 'ui':
      return { ...state, ...action.patch };
    case 'joined':
      return {
        ...state,
        studentId: action.studentId,
        error: '',
        screen: action.approved ? 'starting' : 'waiting_approval',
      };
    case 'approved':
      return { ...state, screen: state.screen === 'waiting_approval' ? 'starting' : state.screen };
    case 'match:begin':
      return { ...state, screen: 'briefing', matchEnd: null, match: freshMatch(action.payload) };
    case 'begin-match':
      return { ...state, screen: 'match' };
    case 'chapter:event': {
      if (!state.match) return state;
      const match = mergeLive(state.match, action.payload);
      return { ...state, match: { ...match, eventCard: action.payload } };
    }
    case 'turn:begin': {
      if (!state.match) return state;
      const match = mergeLive(state.match, action.payload);
      return { ...state, match: { ...match, turn: action.payload } };
    }
    case 'turn:resolution': {
      if (!state.match) return state;
      const match = mergeLive(state.match, action.payload);
      return { ...state, match: { ...match, feedback: action.payload } };
    }
    case 'match:end': {
      const showNow = !state.match?.feedback;
      return { ...state, matchEnd: action.payload, screen: showNow ? 'result' : state.screen };
    }
    case 'dismiss-feedback': {
      if (!state.match) return state;
      if (state.matchEnd) return { ...state, screen: 'result', match: { ...state.match, feedback: null } };
      return { ...state, match: { ...state.match, feedback: null } };
    }
    case 'dismiss-event':
      return state.match ? { ...state, match: { ...state.match, eventCard: null } } : state;
    case 'sync': {
      const s = action.sync;
      if (s.screen === 'waiting_approval') return { ...state, screen: 'waiting_approval' };
      if (s.screen === 'lobby') return { ...state, screen: 'starting' };
      if (s.screen === 'result') return { ...state, screen: 'result', matchEnd: s.matchEnd };
      if (s.screen === 'match') {
        const match = freshMatch(s.matchBegin);
        return {
          ...state,
          screen: 'match',
          matchEnd: null,
          match: { ...match, eventCard: s.chapterEvent, turn: s.turn },
        };
      }
      return state;
    }
    case 'removed':
      return { ...initialState, screen: 'join', joinCode: state.joinCode, name: '', error: 'Your teacher removed you from the session. You can join again.' };
    case 'ended':
      return { ...initialState, screen: 'ended', endedMessage: 'Your teacher ended this session. Your timeline is on the record.' };
    case 'play-again':
      return { ...initialState, screen: 'join', joinCode: state.joinCode, name: state.name };
    default:
      return state;
  }
}

export default function Datapad() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    const socket = getSocket();
    const on = (event, type) => {
      const fn = (payload) => dispatch({ type, payload });
      socket.on(event, fn);
      return [event, fn];
    };
    const subs = [
      on('match:begin', 'match:begin'),
      on('chapter:event', 'chapter:event'),
      on('turn:begin', 'turn:begin'),
      on('turn:resolution', 'turn:resolution'),
      on('match:end', 'match:end'),
    ];
    const approved = () => dispatch({ type: 'approved' });
    const removed = () => dispatch({ type: 'removed' });
    const ended = () => dispatch({ type: 'ended' });
    socket.on('join:approved', approved);
    socket.on('student:removed', removed);
    socket.on('session:ended', ended);

    const onReconnect = async () => {
      const s = stateRef.current;
      if (!s.studentId || !s.joinCode) return;
      const res = await emitAck('student:rejoin', { joinCode: s.joinCode, studentId: s.studentId });
      if (res.ok) dispatch({ type: 'sync', sync: res.sync });
    };
    socket.io.on('reconnect', onReconnect);

    return () => {
      for (const [event, fn] of subs) socket.off(event, fn);
      socket.off('join:approved', approved);
      socket.off('student:removed', removed);
      socket.off('session:ended', ended);
      socket.io.off('reconnect', onReconnect);
    };
  }, []);

  const { screen } = state;
  return (
    <div className="app student-app">
      {screen === 'title' && <TitleScreen onStart={() => dispatch({ type: 'ui', patch: { screen: 'join' } })} onHow={() => dispatch({ type: 'ui', patch: { screen: 'how' } })} />}
      {screen === 'how' && <HowToPlay onBack={() => dispatch({ type: 'ui', patch: { screen: 'title' } })} />}
      {screen === 'join' && <JoinForm state={state} dispatch={dispatch} />}
      {screen === 'waiting_approval' && (
        <WaitCard title="Hold tight!" text="Your teacher is checking names. The table is being set." />
      )}
      {screen === 'starting' && (
        <WaitCard title="Taking your seat…" text="The first card is on its way." />
      )}
      {screen === 'briefing' && state.match && <BriefingScreen match={state.match} onBegin={() => dispatch({ type: 'begin-match' })} />}
      {screen === 'match' && state.match && <MatchView state={state} dispatch={dispatch} />}
      {screen === 'result' && state.matchEnd && <ResultScreen state={state} dispatch={dispatch} />}
      {screen === 'ended' && (
        <WaitCard title="Session ended" text={state.endedMessage}>
          <button className="btn" onClick={() => dispatch({ type: 'ui', patch: { ...initialState, screen: 'title' } })}>
            Back to the title screen
          </button>
        </WaitCard>
      )}
      <footer className="app-footer">Made for 8th Grade U.S. History · TEKS 8.7B, 8.7E, 8.1A, 8.29B</footer>
    </div>
  );
}

/* ---------------- small screens ---------------- */

// Hardcoded client-side, same pattern every prior game's pre-join screen
// uses (game.meta isn't available before joining). Must read identically to
// usRoadToDisunion.copy.js's COPY — a content test pins the server side, and
// there is nothing to grade here, so keep these in sync on any future edit.
const VOCAB_PREVIEW = [
  { term: 'timeline', def: 'Events lined up in the order they happened.' },
  { term: 'compromise', def: 'A deal where both sides give something up.' },
  { term: 'popular sovereignty', def: 'Letting the settlers of a territory vote on slavery themselves.' },
  { term: 'secede', def: 'To leave the Union — to quit being part of the country.' },
];

function TitleScreen({ onStart, onHow }) {
  return (
    <div className="card title-screen">
      <Art name="title_hero.webp" alt="A long map table in a dark navy war room, a glowing gold timeline rail stretching across it, event cards scattered, one hairline crack in the tabletop" className="hero-art" />
      <h1 className="game-title">Road to Disunion: Timeline Trials</h1>
      <p className="tagline">Forty years. Fifteen cards. One fuse.</p>
      <p className="title-blurb">
        Build the road from the Missouri Compromise to the edge of war, one
        event card at a time. Drop each card into the right gap on the
        timeline. Get the order right, and you will watch a country argue its
        way toward disunion — and unlock the strangest true stories along the way.
      </p>
      <div className="btn-col">
        <button className="btn big" onClick={onStart}>Join your class</button>
        <button className="btn secondary" onClick={onHow}>How to play</button>
      </div>
    </div>
  );
}

function HowToPlay({ onBack }) {
  return (
    <div className="card how-screen">
      <h2>How to play</h2>
      <ol className="how-list">
        <li><b>Join with your class code</b> and your first name.</li>
        <li><b>Three rounds</b>, five cards each: Warnings (1819–1845), Bargains (1846–1854), The Breaking (1854–1860). Two cards are already seated at the start of every round.</li>
        <li><b>A card slides in.</b> Drag it to a gap on the timeline — or just tap the gap you think is right. Its year is hidden until you place it.</li>
        <li><b>Exact gap = full credit. One gap off = half credit.</b> Any miss glides to its true spot and reads its line out loud.</li>
        <li><b>Get three right in a row</b> to unlock a "Strange But True" vault card — a real, strange story from this era. Vault cards do not affect your score.</li>
      </ol>
      <div className="note">
        <b>The clock is drama, not your grade.</b> A 25-second timer runs on
        every card. Union Strain — the meter at the top — climbs no matter
        what you answer. <b>Your accuracy is the only score that counts,</b> and
        it is never affected by speed.
      </div>
      <h3>Words to know (tap them in the game)</h3>
      <ul className="how-list vocab-list">
        {VOCAB_PREVIEW.map((v) => (
          <li key={v.term}><VocabText text={`${v.term[0].toUpperCase()}${v.term.slice(1)}: ${v.def}`} /></li>
        ))}
      </ul>
      <button className="btn" onClick={onBack}>Back</button>
    </div>
  );
}

function JoinForm({ state, dispatch }) {
  const set = (patch) => dispatch({ type: 'ui', patch });
  const ready = state.joinCode.length === 6 && state.name.trim().length >= 2;
  const busyRef = useRef(false);

  async function join() {
    if (busyRef.current) return;
    busyRef.current = true;
    set({ error: '' });
    const res = await emitAck('student:join', {
      joinCode: state.joinCode.trim(),
      nickname: state.name.trim(),
      mode: 'solo',
    });
    busyRef.current = false;
    if (!res.ok) return set({ error: errorText(res.error) });
    dispatch({ type: 'joined', studentId: res.studentId, approved: res.approved });
  }

  return (
    <div className="card join-screen">
      <h2>Join your class</h2>
      <p className="muted">One deck. One table. Everybody builds the same road.</p>
      <label htmlFor="join-code">Class code</label>
      <input
        id="join-code" inputMode="numeric" autoComplete="off" maxLength={6}
        placeholder="6-digit code" value={state.joinCode}
        onChange={(e) => set({ joinCode: e.target.value.replace(/\D/g, '') })}
      />
      <label htmlFor="join-name">Your first name</label>
      <input
        id="join-name" maxLength={20} placeholder="e.g. Ana R." value={state.name}
        onChange={(e) => set({ name: e.target.value })}
      />

      <p className="err" role="alert">{state.error}</p>
      <div className="btn-col">
        <button className="btn big" disabled={!ready} onClick={join}>
          Take your seat
        </button>
        <button className="btn ghost" onClick={() => set({ screen: 'title', error: '' })}>Back</button>
      </div>
    </div>
  );
}

function BriefingScreen({ match, onBegin }) {
  const briefing = match.begin.meta?.briefing;
  return (
    <div className="card wait-card briefing-screen">
      <h2>{briefing?.title || 'The war room, before the war.'}</h2>
      <p>{briefing?.text}</p>
      <button className="btn big" onClick={onBegin}>Begin</button>
    </div>
  );
}

function WaitCard({ title, text, children }) {
  return (
    <div className="card wait-card">
      <div className="pulse-dot" aria-hidden="true" />
      <h2>{title}</h2>
      <p>{text}</p>
      {children}
    </div>
  );
}
