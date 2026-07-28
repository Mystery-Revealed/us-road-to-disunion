// StrainMeter.jsx — the one meter this game ever shows: Union Strain ⚡ (spec
// §3). Pure drama, never the grade — it climbs the same amount whether a card
// snaps in exactly right or misses by three gaps, and the game never implies
// otherwise: icon + label + number together, color is never the only signal.

import { useEffect, useRef, useState } from 'react';

export default function StrainMeter({ value }) {
  const prev = useRef(value);
  const [delta, setDelta] = useState(null);

  useEffect(() => {
    const change = (value ?? 0) - (prev.current ?? value);
    prev.current = value;
    if (change !== 0) {
      setDelta(change);
      const t = setTimeout(() => setDelta(null), 2400);
      return () => clearTimeout(t);
    }
  }, [value]);

  const pct = Math.max(0, Math.min(100, value ?? 0));
  return (
    <div className="strain-meter">
      <div className="meter-row meter-strain">
        <span className="meter-icon" aria-hidden="true">⚡</span>
        <span className="meter-name">Union Strain</span>
        <div className="meter-track" role="meter" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100" aria-label={`Union Strain: ${pct} of 100`}>
          <div className="meter-fill" style={{ width: `${pct}%` }} />
        </div>
        <span className="meter-value">{pct}</span>
        {delta != null && <span className={`meter-delta ${delta > 0 ? 'up' : 'down'}`}>{delta > 0 ? `+${delta}` : delta}</span>}
      </div>
    </div>
  );
}
