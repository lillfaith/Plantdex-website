/**
 * "Discovered ✓ → Learned ✓ → Mastered ☆": where this card is on its three-stage path, drawn with small SVG marks (a check glyph renders as emoji on some phones).
 * Done steps carry a tick, the step the player is working on carries a gold star, and a step beyond that carries a dim star. It only reads the stage it is given.
 */
type Step = 'done' | 'next' | 'later';

const STEPS: { label: string }[] = [{ label: 'Discovered' }, { label: 'Learned' }, { label: 'Mastered' }];

function Mark({ step }: { step: Step }) {
  if (step === 'done')
    return (
      <svg viewBox="0 0 12 12" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M2.2 6.4l2.6 2.6 5-5.6" />
      </svg>
    );
  return (
    <svg viewBox="0 0 12 12" width="11" height="11" fill={step === 'next' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 1.2l1.4 3 3.3.4-2.4 2.3.6 3.3L6 8.6l-2.9 1.6.6-3.3L1.3 4.6l3.3-.4z" />
    </svg>
  );
}

/** `reached` is how many stages are complete: 1 = discovered, 2 = learned. */
export function StageProgress({ reached, className = '' }: { reached: 1 | 2; className?: string }) {
  const steps: Step[] = STEPS.map((_, i) => (i < reached ? 'done' : i === reached ? 'next' : 'later'));
  const next = STEPS[reached]!.label.toLowerCase();
  return (
    <ol
      data-stage-progress={reached}
      aria-label={`Progress: ${STEPS.slice(0, reached).map((s) => s.label.toLowerCase()).join(', ')}. Next: ${next}.`}
      className={`flex items-center justify-center gap-1 text-[0.72rem] leading-none font-semibold whitespace-nowrap ${className}`}
    >
      {STEPS.map((s, i) => (
        <li key={s.label} className={`flex items-center gap-1 ${steps[i] === 'done' ? 'text-gold-300' : steps[i] === 'next' ? 'text-gold-400' : 'text-violet-300'}`}>
          {i > 0 && <span aria-hidden="true" className="px-0.5 text-violet-300">→</span>}
          <span>{s.label}</span>
          <Mark step={steps[i]!} />
        </li>
      ))}
    </ol>
  );
}
