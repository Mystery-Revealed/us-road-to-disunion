// VocabText.jsx — the tap-for-plain-words vocabulary layer (Common Standards
// §3). Underlines the FIRST occurrence of each distinct term within a given
// block of text. Mirrors server/src/games/usRoadToDisunion.copy.js's
// COPY.vocab exactly — a content test on the server pins that list, so keep
// the two in sync on any future edit.
//
// Unlike War with Mexico's vocabulary (seven single words), this game's list
// includes a two-word phrase ("popular sovereignty"), so matching is built
// from the term list itself rather than a hand-written pattern per term:
// escape each term, allow a trailing 's' for simple plurals, sort longest
// first so "popular sovereignty" wins over a lone "popular", and match
// case-insensitively on word boundaries.

import { useState } from 'react';

export const VOCAB = [
  { term: 'timeline', def: 'Events lined up in the order they happened.' },
  { term: 'chronology', def: 'The order that things happened in.' },
  { term: 'compromise', def: 'A deal where both sides give something up.' },
  { term: 'popular sovereignty', def: 'Letting the settlers of a territory vote on slavery themselves.' },
  { term: 'secede', def: 'To leave the Union — to quit being part of the country.' },
  { term: 'abolition', def: 'The movement to end slavery.' },
  { term: 'tariff', def: 'A tax on goods brought in from another country.' },
  { term: 'nullify', def: 'To declare a federal law does not count inside your state.' },
  { term: 'annex', def: 'To add land to a country.' },
  { term: 'fugitive', def: 'A person who has run away.' },
  { term: 'proviso', def: 'A condition added onto a law.' },
  { term: 'arsenal', def: 'A building where weapons are stored.' },
  { term: 'petition', def: 'A written request signed by many people and sent to the government.' },
  { term: 'effigy', def: 'A dummy made to look like a real person, built to be burned.' },
];

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const SORTED = [...VOCAB].sort((a, b) => b.term.length - a.term.length);
const COMBINED = new RegExp(
  SORTED.map((v) => `\\b${escapeRe(v.term)}(?:e?s|ed|d)?\\b`).join('|'),
  'gi'
);
const BY_TERM = new Map(VOCAB.map((v) => [v.term, v]));

function entryForMatch(matched) {
  const lower = matched.toLowerCase();
  // Longest term wins: "popular sovereignty" is checked before "sovereign".
  for (const v of SORTED) {
    if (lower === v.term || lower.startsWith(v.term)) return v;
  }
  return null;
}

export default function VocabText({ text, className }) {
  if (!text) return null;
  const nodes = [];
  const usedTerms = new Set();
  let last = 0;
  let m;
  COMBINED.lastIndex = 0;
  while ((m = COMBINED.exec(text)) !== null) {
    const matched = m[0];
    const entry = entryForMatch(matched);
    if (entry && !usedTerms.has(entry.term)) {
      usedTerms.add(entry.term);
      if (m.index > last) nodes.push(text.slice(last, m.index));
      nodes.push(<VocabBubble key={`${entry.term}-${m.index}`} matched={matched} entry={entry} />);
      last = m.index + matched.length;
    }
  }
  if (last < text.length) nodes.push(text.slice(last));
  return <span className={className}>{nodes}</span>;
}

function VocabBubble({ matched, entry }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="vocab-wrap">
      <button
        type="button"
        className="vocab-term"
        aria-expanded={open}
        title={entry.def}
        onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); }}
      >
        {matched}
      </button>
      {open && (
        <span className="vocab-bubble" role="tooltip">
          <b>{entry.term}</b> — {entry.def}
          <button type="button" className="vocab-close" aria-label="Close" onClick={(e) => { e.stopPropagation(); setOpen(false); }}>×</button>
        </span>
      )}
    </span>
  );
}
