import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { SEASON_LABEL } from '@/lib/deck';
import { CATALOGUE } from '@/lib/catalogue';
import { isFieldCard } from '@/lib/field-cards';
import seasonPlan from '@/data/cotd-seasons.json';
import { assetPath } from '@/lib/asset-path';
import { SEASONS, type Season } from '@/lib/types';
import { PlantdexIcon, type IconName } from '@/components/icons/PlantdexIcon';

export const metadata: Metadata = {
  title: 'Seasons',
  description:
    'When the plants in the Plantdex deck are typically easiest to find, by season, as printed on the cards.',
};

const SEASON_ICON: Record<Season, IconName> = {
  spring: 'spring',
  summer: 'summer',
  autumn: 'autumn',
  winter: 'winter',
};

/** Where in a season a card sits, from the owner's season plan (early, mid, late). Suggested display positions, not verified bloom or harvest dates. */
const PLAN = seasonPlan as Record<string, string>;
const WHEN = ['early', 'mid', 'late'] as const;
const WHEN_LABEL: Record<(typeof WHEN)[number], string> = { early: 'Early', mid: 'Mid', late: 'Late' };
const whenOf = (id: string): (typeof WHEN)[number] | null => {
  const slot = PLAN[id]?.split('-')[0];
  return slot === 'early' || slot === 'mid' || slot === 'late' ? slot : null;
};

/**
 * The seasonal guide.
 *
 * Grouped strictly by the season icon printed on each card — the deck's own judgement of
 * when a plant is typically easiest to find. Deliberately NOT a phenology calendar: the
 * cards do not carry emerging/flowering/fruiting/seeding dates, and inventing per-month
 * stages would be fabricating botanical information. When curated, cited phenology exists
 * it can slot in underneath this without changing the structure.
 */
export default function SeasonsPage() {
  // EVERY card Plantdex shows: the printed deck, the expansion pack, and the XP (Field) cards, in card-number order.
  const herbs = [...CATALOGUE].sort((a, b) => a.cardNumber - b.cardNumber);

  return (
    <main id="main" className="mx-auto max-w-4xl px-4 py-8 max-sm:pt-[70px]">
      <h1 className="font-display text-3xl font-extrabold text-gold-plate">Seasons</h1>
      <p className="mt-1 text-sm text-violet-300">
        When each plant, in the deck, the expansion pack and the XP cards, is typically easiest to find.
      </p>

      <aside className="panel mt-5 p-4">
        <h2 className="text-xs font-bold tracking-wide text-gold-400 uppercase">
          Typical, not exact
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-violet-200">
          These are the seasons printed on the cards. Real timing shifts with region,
          weather and elevation — a plant flowering in June here may not until August an
          hour north. A guide to when to start looking, not a harvesting schedule.
        </p>
      </aside>

      <div className="mt-8 space-y-8">
        {SEASONS.map((season) => {
          const inSeason = herbs.filter((herb) => herb.season === season);
          const groups: { key: string; label: string | null; cards: typeof herbs }[] = [
            ...WHEN.map((when) => ({ key: when, label: `${WHEN_LABEL[when]} ${SEASON_LABEL[season].toLowerCase()}`, cards: inSeason.filter((h) => !isFieldCard(h.id) && whenOf(h.id) === when) })),
            { key: 'other', label: null, cards: inSeason.filter((h) => !isFieldCard(h.id) && whenOf(h.id) === null) },
            { key: 'xp', label: 'XP cards', cards: inSeason.filter((h) => isFieldCard(h.id)) },
          ].filter((g) => g.cards.length > 0);
          return (
            <section key={season} aria-labelledby={`season-${season}`}>
              <div className="flex flex-wrap items-baseline gap-x-2">
                <h2
                  id={`season-${season}`}
                  className="font-display flex items-center gap-2.5 text-2xl font-bold text-gold-plate"
                >
                  <PlantdexIcon name={SEASON_ICON[season]} className="shrink-0 text-xl text-violet-300" />
                  {SEASON_LABEL[season]}
                </h2>
                <span className="text-xs text-violet-400">
                  {inSeason.length} {inSeason.length === 1 ? 'plant' : 'plants'}
                </span>
              </div>

              {inSeason.length === 0 ? (
                <p className="mt-2 text-sm text-violet-400">
                  No cards in the deck are marked for this season.
                </p>
              ) : (
                groups.map((group) => (
                  <div key={group.key} data-season-group={group.key} className="mt-3">
                    {group.label && <h3 className="text-xs font-bold tracking-wide text-gold-400 uppercase">{group.label}</h3>}
                    <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                      {group.cards.map((herb) => (
                    <li key={herb.id}>
                      <Link
                        href={`/herbdex/${herb.id}`}
                        className="panel flex flex-wrap items-center gap-3 p-2.5 transition-colors hover:bg-plum-600/50"
                      >
                        <Image
                          src={assetPath(herb.sprite)}
                          alt=""
                          aria-hidden="true"
                          width={276}
                          height={276}
                          className="h-10 w-10 shrink-0 object-contain"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block break-words [hyphens:auto] text-sm font-semibold text-violet-100">
                            {herb.commonName}
                          </span>
                          <span className="font-botanical block break-words [hyphens:auto] text-xs text-violet-300 italic">
                            {herb.scientificName}
                          </span>
                        </span>
                        <span className="shrink-0 text-[0.72rem] font-bold text-violet-400 tabular-nums">
                          #{String(herb.cardNumber).padStart(2, '0')}
                        </span>
                      </Link>
                    </li>
                      ))}
                    </ul>
                  </div>
                ))
              )}
            </section>
          );
        })}
      </div>

      <p className="mt-6 text-xs leading-relaxed text-violet-400">
        Early, mid and late are suggested positions within a season, not verified bloom or harvest dates. XP cards are earned with XP rather than found outdoors, and sit at the end of their season.
      </p>
      <p className="mt-4 text-xs leading-relaxed text-violet-400">
        Region and month-by-month timing need cited data per region. Guessing at it is
        guessing at something people act on outdoors, so it waits.
      </p>
    </main>
  );
}
