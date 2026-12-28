import { PILOT_RULES, playerFacingRules, ruleStage, type WhileAwayRule } from '@/lib/while-away/rules';
import { whileAwayMode } from '@/lib/while-away/flag';
import { StationDiagnosticsLoader } from '../while-away/StationDiagnosticsLoader';

/** The field-note rules (and so the citations) behind a card. Pure; the card number is how rules name a card. */
export function fieldNotesForCard(cardNumber: number, rules: readonly WhileAwayRule[] = PILOT_RULES): WhileAwayRule[] {
  return rules.filter((rule) => rule.card_id === cardNumber);
}

const WHEN: Record<WhileAwayRule['trigger'], string> = {
  sunset: 'after sunset',
  local_morning: 'in the morning',
  rain_onset: 'in rain',
  overcast_onset: 'under clouds',
  local_stage_start: 'when the local season begins',
};
const PART: Record<string, string> = { flower: 'Flowers', leaf: 'Leaves', mature_seed: 'Seed heads', fruit: 'Fruit', flower_or_fruit: 'Flowers or fruit', winter_fruit: 'Winter fruit' };

/** A label that tells two notes for one plant apart at a glance: what part, and when ("Seed heads in rain"). */
export function noteLabel(rule: WhileAwayRule): string {
  return `${PART[ruleStage(rule)]} ${WHEN[rule.trigger]}`;
}

/** True when a URL is safe to link: https only. A malformed or other-scheme value renders as plain text. */
export function isHttps(url: string): boolean {
  try {
    return new URL(url).protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * TEST (While You Were Away flag): where the short line on Home comes from. Home keeps its notes brief and carries no
 * citations; the full wording and its source live here, on the plant they are about. Renders nothing unless the flag is
 * on and the card has a note. Every note is a draft pending review, and the block says so.
 */
export function FieldNoteSources({ cardNumber }: { cardNumber: number }) {
  const mode = whileAwayMode();
  if (mode === 'off') return null;
  // The player-facing weather mode lists only reviewed rules (none yet), so a draft note's wording is never published through Sources either.
  const notes = fieldNotesForCard(cardNumber, mode === 'station' ? playerFacingRules(PILOT_RULES) : PILOT_RULES);
  if (notes.length === 0) return null;
  return (
    <details className="pixel-tile pb-3 [&>:not(summary)]:px-3" data-field-note-sources>
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3 text-sm font-bold text-violet-50">
        Field note sources ({notes.length})
      </summary>
      <p className="mt-1 text-xs text-violet-200">
        These are the notes behind this plant&apos;s While You Were Away lines. They are drafts that have not been reviewed yet, and
        say what a plant can do, not what it will do.
      </p>
      <ul className="mt-2 space-y-3">
        {notes.map((rule) => (
          <li key={rule.rule_id} className="text-sm text-violet-100">
            <p className="text-xs font-semibold text-violet-300">{noteLabel(rule)}</p>
            <p className="mt-0.5">{rule.notification}</p>
            <p className="mt-0.5 text-xs text-violet-200">
              Source:{' '}
              {isHttps(rule.source_url) ? (
                <a href={rule.source_url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                  {rule.source_title}
                </a>
              ) : (
                rule.source_title
              )}
            </p>
          </li>
        ))}
      </ul>
      {/* TEST preview builds only: the weather behind the Home line, here and nowhere else. Player-facing builds render nothing below this line. */}
      {whileAwayMode() === 'station-preview' && (
        <>
          <p className="mt-3 text-xs text-violet-200">
            TEST preview: Home lines use real National Weather Service observations with sample plant stages. No real field-stage source exists yet.
          </p>
          <StationDiagnosticsLoader />
        </>
      )}
    </details>
  );
}
