import { assetPath } from '@/lib/asset-path';
import type { ActiveQuest } from '@/lib/quest-entry';

/**
 * The five trail stops as small stamps, drawn from the habitat art the Habitats screen already uses. A complete stop is lit and
 * ticked; an open one is dimmed; the stop the quest recommends next has a gold ring. The words are on the quest card beside them,
 * so each stamp also carries its own label for a screen reader.
 */
export function TrailStamps({ quest }: { quest: ActiveQuest }) {
  return (
    <ol className="mt-2 flex items-center gap-2" aria-label="Trail stops" data-trail-stamps>
      {quest.steps.map((step) => {
        const next = quest.next?.habitat === step.habitat;
        return (
          <li
            key={step.habitat}
            aria-label={`${step.label}, ${step.done ? 'complete' : next ? 'next stop' : 'not yet complete'}`}
            data-stop={step.habitat}
            data-done={step.done ? 'true' : 'false'}
            className={`relative h-9 w-9 shrink-0 overflow-hidden rounded-full border-2 ${
              step.done ? 'border-gold-400' : next ? 'border-gold-300 ring-2 ring-gold-300/40' : 'border-violet-600/60'
            }`}
          >
            <span
              aria-hidden="true"
              className={`absolute inset-0 bg-cover bg-center [image-rendering:pixelated] ${step.done ? '' : 'opacity-40 grayscale'}`}
              style={{ backgroundImage: `url(${assetPath(`/env/habitats/habitat-${step.habitat}.png`)})` }}
            />
            {step.done && (
              <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center bg-plum-950/35 text-gold-300">
                <svg viewBox="0 0 10 10" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
                  <polyline points="1.5,5.5 4,8 8.5,2" />
                </svg>
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
