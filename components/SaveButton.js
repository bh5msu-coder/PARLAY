'use client';
import { useEffect, useRef, useState } from 'react';

const SAVED_MS = 1600;

/** Tracks one save from tap to answer: 'idle', 'saving', then 'saved' for a moment. "Saved" shows only when `save`
 *  resolves true, which means the server confirmed it. A second tap while saving does nothing. */
export function useSave(save) {
  const [phase, setPhase] = useState('idle');
  const busy = useRef(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const run = async () => {
    if (busy.current) return;
    busy.current = true;
    clearTimeout(timer.current);
    setPhase('saving');
    let ok = false;
    try { ok = await save(); } finally {
      busy.current = false;
      setPhase(ok === true ? 'saved' : 'idle');
      if (ok === true) timer.current = setTimeout(() => setPhase('idle'), SAVED_MS);
    }
  };
  return { phase, run };
}

/** The gold save button. It stays focusable while it works, so keyboard and screen reader users keep their place. */
export default function SaveButton({ phase, onClick, disabled, children }) {
  return (
    <button type="button" className={'btn btn--cta savebtn savebtn--' + phase} onClick={onClick} disabled={disabled} aria-disabled={phase === 'idle' ? undefined : true}>
      {phase === 'saving' ? 'Saving…' : phase === 'saved' ? (
        <><svg className="savebtn__tick" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" pathLength="1" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>Saved</>
      ) : children}
    </button>
  );
}
