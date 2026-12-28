'use client';

import type { ReactNode } from 'react';

/**
 * THE ONE THING TO TAP, SAID LOUDLY: a taller, larger key with an arrow on each side pointing at it. Used by the welcome's location and reminders
 * pages so the recommended action cannot be missed. The arrows are decorative (`aria-hidden`) and the button carries the meaning. Nothing moves.
 */
function Arrow({ flip = false }: { flip?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="30" height="30" className="shrink-0 text-gold-300" style={flip ? { transform: 'scaleX(-1)' } : undefined} fill="currentColor">
      <path d="M4 5l16 7-16 7 3-7z" />
    </svg>
  );
}

export function PointedKey({ children, onClick, disabled = false, label }: { children: ReactNode; onClick: () => void; disabled?: boolean; label?: string }) {
  return (
    <div data-pointed-key="true" className="flex items-center justify-center gap-2">
      <Arrow />
      <button
        type="button"
        disabled={disabled}
        onClick={onClick}
        aria-label={label}
        className="arcade-key inline-flex min-h-16 min-w-0 flex-1 items-center justify-center rounded-full welcome-key px-4 text-center text-base leading-tight font-extrabold tracking-wide uppercase shadow-[0_0_0_3px_rgb(255_213_74_/_0.45),0_0_22px_rgb(255_213_74_/_0.35)] transition-colors disabled:opacity-60"
      >
        {children}
      </button>
      <Arrow flip />
    </div>
  );
}
