import type { Herb } from '@/lib/types';
import { RARITY_LABEL, SEASON_LABEL, USE_LABEL } from '@/lib/deck';
import { StatPips } from './StatPips';
import { Panel } from '../ui/Panel';
import { SectionHeader } from '../ui/SectionHeader';
import { InfoTile } from '../ui/InfoTile';
import { MICRO_LABEL } from '../ui/accents';
import { ProvenanceChip } from '../game/Provenance';
import { isFieldCard } from '@/lib/field-cards';

/**
 * Season, encounter rate, XP and growing conditions — the card's own reference data.
 *
 * It sits in the HERO, under the discovery panel, for two reasons. It is the same kind of
 * thing as the card standing beside it, so it belongs in the same spread; and the identity
 * column is otherwise much shorter than a 21rem card, which left the hero visibly
 * lopsided. Growing conditions used to be a full-height panel of its own, which gave a
 * rating out of five the same weight as the plant's traditional uses.
 */
export function FieldDataStrip({ herb }: { herb: Herb }) {
  return (
    <Panel family="game" clip pad="md" aria-labelledby="field-data-heading">
      <SectionHeader
        id="field-data-heading"
        title="Card data"
        right={<ProvenanceChip source={isFieldCard(herb.id) ? 'field-card' : 'card'} />}
      />
      <div className="grid grid-cols-3 gap-2.5">
        <InfoTile icon={herb.season} label="Best in" align="center">
          {SEASON_LABEL[herb.season]}
        </InfoTile>
        <InfoTile icon="compass" label="Encounter rate" align="center">
          {RARITY_LABEL[herb.rarity]}
        </InfoTile>
        <InfoTile icon="crystal" label="Discovery XP" align="center">
          <span className="tabular-nums">{herb.xp}</span>
        </InfoTile>
      </div>
      <div className="mt-2.5 rounded-xl border border-violet-700/60 bg-plum-800/45 p-3">
        <p className={`mb-2 ${MICRO_LABEL} text-violet-300`}>
          Growing conditions
        </p>
        <StatPips stats={herb.stats} />
      </div>
      {/* Only what the card itself prints: counts of symbols and the printed labels. No invented scale. */}
      <details data-testid="card-symbols" className="mt-2.5 rounded-xl border border-violet-700/60 bg-plum-800/45 px-3 py-2">
        <summary className="min-h-11 cursor-pointer py-2 text-sm font-bold text-violet-50">
          What the card symbols mean
        </summary>
        <ul className="space-y-1.5 pb-2 text-xs leading-relaxed text-violet-200">
          <li>Water: {herb.stats.water} of 5 droplets are printed on the card.</li>
          <li>Sun: {herb.stats.sun} of 5 suns are printed on the card.</li>
          <li>Temperature: {herb.stats.temperature} of 5 thermometers are printed on the card.</li>
          <li>
            Encounter rate: the card prints &ldquo;{RARITY_LABEL[herb.rarity]}&rdquo;. It is the
            tier printed on the card.
          </li>
          <li>
            Use badges: {herb.uses.map((u) => USE_LABEL[u]).join(', ') || 'none printed'}. These
            are the card&rsquo;s own category labels, not claims that the plant treats anything.
          </li>
        </ul>
      </details>
    </Panel>
  );
}
