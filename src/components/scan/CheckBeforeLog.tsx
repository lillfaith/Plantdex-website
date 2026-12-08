import { PlantSprite } from '../PlantSprite';
import { companionAvailable } from '@/lib/plant-sprites';
import type { Herb } from '@/lib/types';

/**
 * "CHECK BEFORE YOU LOG": the anticipation on a scan result that could become a new companion.
 *
 * It shows the companion as a SILHOUETTE of the existing sprite (a CSS filter, no new art) with a faint glow and a few pixel sparkles,
 * and asks a question. It is mounted only where the result already offers the explicit "Check traits" step: a confirmable lead,
 * not yet in this player's collection, from an in-app camera photo while signed in. So it never shows for a discovered card, a Seed Shelf
 * outcome, a library or identify-only scan, or a result the confirm path refuses.
 *
 * It reveals nothing that is awarded: no XP, no card, no discovery. The uncertainty wording and the safety notice are untouched above and
 * below it, and the question mark is the point: the identifier made a suggestion, the player checks it.
 */
export function CheckBeforeLog({ herb }: { herb: Pick<Herb, 'id' | 'commonName'> }) {
  if (!companionAvailable(herb.id)) return null;
  return (
    <div className="l2-await" data-check-before-log="true">
      <div className="l2-await__art" aria-hidden="true">
        <i className="l2-await__spark" style={{ top: '8%', left: '10%' }} />
        <i className="l2-await__spark" style={{ top: '22%', right: '6%', animationDelay: '300ms' }} />
        <i className="l2-await__spark" style={{ bottom: '18%', left: '4%', animationDelay: '600ms' }} />
        <i className="l2-await__spark" style={{ bottom: '8%', right: '16%', animationDelay: '900ms' }} />
        <div className="l2-await__sil">
          <PlantSprite herbId={herb.id} stage="flowering" alt="" fit frozen />
        </div>
      </div>
      <div className="min-w-0">
        <p className="l2-await__kicker">Check before you log</p>
        <p className="l2-await__q">A new companion awaits&hellip; Could this be {herb.commonName}?</p>
        <p className="l2-await__note">Compare its traits with your plant first. Nothing is recorded until you confirm.</p>
      </div>
    </div>
  );
}
