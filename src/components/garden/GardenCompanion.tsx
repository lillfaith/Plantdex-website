import Link from 'next/link';
import { PlantSprite } from '../PlantSprite';
import { CompanionPlaceholder } from '../CompanionPlaceholder';
import { companionAvailable } from '@/lib/plant-sprites';
import type { GardenStage } from '@/lib/garden';
import type { PlantSuggestion } from '@/lib/garden-next-step';

/**
 * THE GARDEN COMPANION PANEL: one compact, INFORMATIONAL card for the selected plant. Its sprite at its current stage, its name and mastery word, and
 * the next step as one sentence. It carries NO button and no link to what the fixed action bar already offers (no second "Learn X" or "Find X again");
 * its single link is the suggested NEXT plant after mastery, which the bar never points at. Nothing here reads a clock.
 */
export function GardenCompanion({
  herbId,
  commonName,
  cardNumber,
  stage,
  stageWord,
  hint,
  suggestion,
}: {
  herbId: string;
  commonName: string;
  cardNumber: number;
  stage: GardenStage;
  stageWord: string;
  /** The stage's own next step ("Learn its card"), or null once mastered. */
  hint: string | null;
  suggestion: PlantSuggestion | null;
}) {
  return (
    <div className="d2-gcomp" data-garden-companion="true">
      <div className="d2-gcomp__art" aria-hidden="true">
        {companionAvailable(herbId) ? (
          <PlantSprite herbId={herbId} stage={stage} fit frozen alt="" />
        ) : (
          <CompanionPlaceholder alt="" className="h-full w-full" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="d2-title min-w-0 break-words">
          {commonName}
          <span className="d2-gsheet__num"> #{String(cardNumber).padStart(2, '0')}</span>
        </h2>
        <p className="d2-gsel__stage" data-stage={stage}>{stageWord}</p>
        <p className="d2-body d2-gsheet__next" data-garden-next="true">
          {hint ? (
            `Next: ${hint.charAt(0).toLowerCase()}${hint.slice(1)}.`
          ) : suggestion ? (
            <>
              Mastered. Try next:{' '}
              <Link href={suggestion.href} className="d2-gcomp__link">
                {suggestion.commonName}
              </Link>
              {suggestion.kind === 'discover' ? ' (not found yet).' : ' (found, not learned).'}
            </>
          ) : (
            'Mastered. Explore the habitats to find where your next plant grows.'
          )}
        </p>
        <Link href={`/herbdex/${herbId}`} className="d2-gcomp__open" data-open-card={herbId}>
          Open {commonName} card <span aria-hidden="true">&rsaquo;</span>
        </Link>
      </div>
    </div>
  );
}
