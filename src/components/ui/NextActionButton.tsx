'use client';

import Link from 'next/link';
import { useHerbdex } from '@/state/HerbdexProvider';
import { homeCandidates, homeStateFor } from '@/lib/profile-home-state';

/**
 * THE ONE CONTEXTUAL NEXT ACTION (restore/v1 lane 1), shared by Profile, Field Board, Journal and Explore.
 *
 * It reads the same selectors Home uses (`homeStateFor` / `homeCandidates`), so it can never offer a step that
 * Home would not, and it writes nothing. One gradient key and one quiet line; nothing else on the screen should compete with it.
 */
export function NextActionButton({ className = '', variant = 'primary' }: { className?: string; variant?: 'primary' | 'link' }) {
  const { state, ready } = useHerbdex();
  if (!ready) return null;
  // Field Research has no screen of its own any more, so it is never the next step to offer.
  const which = homeStateFor({ state, researchActive: false });
  const { toLearn, toMaster } = homeCandidates(state);

  let href = '/scan';
  let label = 'Find my first plant';
  let hint = 'Your first card is one scan away.';
  if (which === 'firstDiscovery' || which === 'learning') {
    const herb = toLearn[0];
    if (herb) {
      href = `/herbdex/${herb.id}`;
      label = `Learn ${herb.commonName}`;
      hint = 'Read the card and pass its check.';
    }
  } else if (which === 'mastery') {
    const herb = toMaster[0];
    if (herb) {
      label = `Find ${herb.commonName} again`;
      hint = 'Log a second sighting to master it.';
    }
  } else if (which === 'collector') {
    label = 'Scan a plant';
    hint = 'Nothing is waiting on a card right now.';
  }

  return (
    <div className={`rh-rise ${className}`} data-next-action={which}>
      {variant === 'link' ? (
        // Another action owns this screen's gradient key: this one becomes a quiet link with its hint beside it.
        <p className="text-center text-sm text-violet-200">
          <Link href={href} className="font-semibold text-violet-50 underline underline-offset-4">
            {label}
          </Link>
          <span className="block text-xs text-violet-300">{hint}</span>
        </p>
      ) : (
        <>
          <Link href={href} className="rh-btn">
            {label}
          </Link>
          <p className="mt-1 text-center text-sm text-violet-200">{hint}</p>
        </>
      )}
    </div>
  );
}
