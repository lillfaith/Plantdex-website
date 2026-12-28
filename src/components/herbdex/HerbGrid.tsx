'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { Herb, Rarity, Season } from '@/lib/types';
import { RARITIES, SEASONS } from '@/lib/types';
import { TRAIT_GROUPS, groupById, matchesTraitGroup } from '@/lib/trait-groups';
import { HABITATS, HABITAT_LABEL, matchesHabitatFilter, type HabitatClass } from '@/lib/habitat';
import { SEASON_LABEL } from '@/lib/deck';
import { useHerbdex } from '@/state/HerbdexProvider';
import { HerbCard } from './HerbCard';
import './collection-cards.css';
import { unlockXpFor } from '@/lib/field-cards';
import { CURRENT_COLLECTION, EXPANSION_COLLECTION } from '@/lib/collection';

const VIEW_KEY = 'plantdex.collection.view';

type StatusFilter = 'all' | 'discovered' | 'notlearned' | 'learned' | 'ready' | 'mastered' | 'undiscovered';

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'discovered', label: 'Found' },
  { value: 'notlearned', label: 'Not learned yet' },
  { value: 'learned', label: 'Learned' },
  { value: 'ready', label: 'Ready to master' },
  { value: 'mastered', label: 'Mastered' },
  { value: 'undiscovered', label: 'Not found' },
];

/** The card sets the picker offers. Status filters live in the Filter sheet. */
type SetId = 'collection-01' | 'field-cards' | 'expansion';

function Chip({
  active,
  children,
  onClick,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { active: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      /*
        Drawn at 30px, targeted at 44px. Four rows of 44px pills were about a third of a
        phone screen before the collection began; shrinking the pill without shrinking the
        thumb area is the whole trick, and `tap-44` is where it lives.
      */
      className={`tap-44 h-[1.875rem] rounded-full border px-3 text-[0.72rem] font-semibold whitespace-nowrap transition-colors ${
        active
          ? 'border-pink-accent chip-card-violet'
          : 'border-violet-700 bg-plum-800/50 text-violet-300 hover:border-violet-500 hover:text-violet-100'
      }`}
      {...props}
    >
      {children}
    </button>
  );
}

function SearchIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="rc-search__icon" shapeRendering="crispEdges" fill="currentColor">
      <path d="M3 2h5v1h1v5H8v1H3V8H2V3h1zM4 3v1H3v3h1v1h3V7h1V4H7V3zM9 9h1v1h1v1h1v1h1v1h-2v-1h-1v-1H9z" />
    </svg>
  );
}
function FunnelIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="h-5 w-5 shrink-0" shapeRendering="crispEdges" fill="currentColor">
      <path d="M1 2h14v2h-1v1h-1v1h-2v1H9v6H7V7H5V6H3V5H2V4H1z" />
    </svg>
  );
}
/** The glyph shows what a tap WILL give: `cols` squares across. */
/**
 * The collection grid and its filters.
 *
 * Two columns at 390px, widening to six on large screens. Search matches common and
 * scientific names, but only for herbs the player has already discovered — searching by
 * name would otherwise reveal what is hiding behind an undiscovered slot.
 */
export function HerbGrid({ herbs: printedHerbs, fieldCards = [], expansionCards = [] }: { herbs: readonly Herb[]; fieldCards?: readonly Herb[]; expansionCards?: readonly Herb[] }) {
  const {
    isDiscovered,
    isMastered,
    stageOf,
    ready,
    progress,
    discoveredCount,
    learnedCount,
    masteredCount,
    state,
  } = useHerbdex();
  const [status, setStatus] = useState<StatusFilter>('all');
  const [rarity, setRarity] = useState<Rarity | 'all'>('all');
  const [season, setSeason] = useState<Season | 'all'>('all');
  const [habitat, setHabitat] = useState<HabitatClass | 'all'>('all');
  const [useGroup, setUseGroup] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [setId, setSetId] = useState<SetId>('collection-01');
  const sheetRef = useRef<HTMLDialogElement>(null);

  // Search, filters and scroll survive leaving for a card and coming back (session only).
  const [restored, setRestored] = useState(false);
  /* eslint-disable react-hooks/set-state-in-effect -- sessionStorage exists only on the client; restoring after mount avoids a hydration mismatch */
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(VIEW_KEY);
      if (raw) {
        const v = JSON.parse(raw) as Record<string, unknown>;
        if (typeof v.status === 'string' && STATUS_OPTIONS.some((o) => o.value === v.status)) setStatus(v.status as StatusFilter);
        if (typeof v.rarity === 'string' && (v.rarity === 'all' || (RARITIES as readonly string[]).includes(v.rarity))) setRarity(v.rarity as Rarity | 'all');
        if (typeof v.season === 'string' && (v.season === 'all' || (SEASONS as readonly string[]).includes(v.season))) setSeason(v.season as Season | 'all');
        if (typeof v.habitat === 'string' && (v.habitat === 'all' || (HABITATS as readonly string[]).includes(v.habitat))) setHabitat(v.habitat as HabitatClass | 'all');
        if (typeof v.useGroup === 'string' && (v.useGroup === 'all' || groupById(v.useGroup))) setUseGroup(v.useGroup);
        if (typeof v.query === 'string') setQuery(v.query);
        if (v.set === 'field-cards' || v.set === 'expansion') setSetId(v.set);
        if (typeof v.scroll === 'number') requestAnimationFrame(() => window.scrollTo(0, v.scroll as number));
      }
    } catch {
      /* storage unavailable: the view simply starts fresh */
    }
    setRestored(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!restored) return;
    const save = () => {
      try {
        sessionStorage.setItem(VIEW_KEY, JSON.stringify({ status, rarity, season, habitat, useGroup, query, set: setId, scroll: window.scrollY }));
      } catch {
        /* ignore */
      }
    };
    save();
    window.addEventListener('pagehide', save);
    return () => {
      save();
      window.removeEventListener('pagehide', save);
    };
  }, [restored, status, rarity, season, habitat, useGroup, query, setId]);

  /* THE SET PICKER chooses which set the one grid shows; the card tile is the same size in every set. */
  const sets = useMemo(
    () => [
      { id: 'collection-01' as SetId, label: CURRENT_COLLECTION.shortName, cards: printedHerbs },
      ...(fieldCards.length > 0 ? [{ id: 'field-cards' as SetId, label: 'Field Cards', cards: fieldCards }] : []),
      ...(expansionCards.length > 0 ? [{ id: 'expansion' as SetId, label: EXPANSION_COLLECTION.shortName, cards: expansionCards }] : []),
    ],
    [printedHerbs, fieldCards, expansionCards],
  );
  const activeSet = sets.find((x) => x.id === setId) ?? sets[0]!;
  const herbs = activeSet.cards;
  const inFieldSet = activeSet.id === 'field-cards';
  const setFound = herbs.filter((h) => ready && (inFieldSet ? progress.xp >= (unlockXpFor(h.id) ?? 0) : isDiscovered(h.id))).length;

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return herbs.filter((herb) => {
      const discovered = ready && isDiscovered(herb.id);
      const nameShown = discovered || (inFieldSet && ready && progress.xp >= (unlockXpFor(herb.id) ?? 0));

      if (status === 'discovered' && !discovered) return false;
      if (status === 'undiscovered' && discovered) return false;
      if (status === 'learned' && !(ready && state.learned[herb.id])) return false;
      if (status === 'notlearned' && !(discovered && !state.learned[herb.id])) return false;
      if (status === 'ready' && !(ready && state.learned[herb.id] && !isMastered(herb.id))) return false;
      if (status === 'mastered' && !(ready && isMastered(herb.id))) return false;
      if (rarity !== 'all' && herb.rarity !== rarity) return false;
      if (season !== 'all' && herb.season !== season) return false;
      /*
       * PRIMARY HABITAT ONLY. Matching secondaries too would put 29 of 45 cards behind
       * "Wayside", because most of a backyard deck is also a roadside plant — a filter
       * returning two-thirds of the deck has told the player nothing. Primary-only makes
       * the five filters a partition: every card appears under exactly one, and the filter
       * means the same thing as the chip on the card.
       */
      // Habitat classes are a curated partition of the printed deck only; Field Cards and the expansion carry none, so a habitat filter shows none of them.
      if (habitat !== 'all' && (activeSet.id !== 'collection-01' || !matchesHabitatFilter(herb.id, habitat))) return false;

      // Traditional use: matched on FOUND cards only, so the filter cannot reveal which unfound plants carry a trait.
      if (useGroup !== 'all' && !(nameShown && matchesTraitGroup(herb, useGroup))) return false;

      if (needle) {
        // Undiscovered herbs are searchable only by card number, so search cannot be
        // used to peek at names the player has not found yet.
        const haystack = nameShown
          ? `${herb.commonName} ${herb.scientificName} #${herb.cardNumber}`
          : `#${herb.cardNumber}`;
        if (!haystack.toLowerCase().includes(needle)) return false;
      }
      return true;
    });
  }, [herbs, activeSet.id, inFieldSet, progress.xp, status, rarity, season, habitat, useGroup, query, isDiscovered, isMastered, ready, state.learned]);

  // Named, not counted: "2 active" tells a player something is on without telling them
  // what, which is the same problem as hiding it.
  const activeFilters = [
    status !== 'all' ? STATUS_OPTIONS.find((option) => option.value === status)?.label : null,
    rarity !== 'all' ? rarity : null,
    season !== 'all' ? SEASON_LABEL[season] : null,
    habitat !== 'all' ? HABITAT_LABEL[habitat] : null,
    useGroup !== 'all' ? (groupById(useGroup)?.label ?? null) : null,
  ].filter((label): label is string => Boolean(label));

  const resetAll = () => {
    setStatus('all');
    setRarity('all');
    setSeason('all');
    setHabitat('all');
    setUseGroup('all');
    setQuery('');
  };

  // Counts are over the printed deck against the CURRENT other filters' absence: each option
  // says how many cards sit under it, so an empty result is predicted rather than discovered.
  const stageCount = (value: StatusFilter): number =>
    herbs.filter((h) => {
      const d = ready && isDiscovered(h.id);
      if (value === 'all') return true;
      if (value === 'discovered') return d;
      if (value === 'undiscovered') return !d;
      if (value === 'learned') return ready && Boolean(state.learned[h.id]);
      if (value === 'notlearned') return d && !state.learned[h.id];
      if (value === 'ready') return ready && Boolean(state.learned[h.id]) && !isMastered(h.id);
      return ready && isMastered(h.id);
    }).length;
  const rarityCount = (r: Rarity) => herbs.filter((h) => h.rarity === r).length;
  const seasonCount = (x: Season) => herbs.filter((h) => h.season === x).length;
  const countForGroup = (id: string) => herbs.filter((h) => ready && isDiscovered(h.id) && matchesTraitGroup(h, id)).length;
  const habitatCount = (x: HabitatClass) => herbs.filter((h) => matchesHabitatFilter(h.id, x)).length;

  // Two columns at phone width (auto-fit so enlarged text drops to one, never overflowing), three from `sm` up.
  const gridCols = 'grid-cols-[repeat(auto-fill,minmax(min(100%,8.5rem),1fr))] sm:grid-cols-3';

  const section = (label: string, children: React.ReactNode) => (
    <fieldset className="mt-4 border-0 p-0">
      <legend className="d2-eyebrow mb-2">{label}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );

  return (
    <div className="-mx-1 px-1">
      <p className="sr-only" data-collection-progress="true">
        {ready
          ? `${setFound} of ${herbs.length} ${inFieldSet ? 'unlocked' : 'discovered'} in this set, ${learnedCount} learned, ${masteredCount} mastered across all cards`
          : `${herbs.length} cards in this set`}
      </p>

      {/* The set picker with its own count. */}
      <div className="mt-4 flex items-center justify-between gap-3" data-set-row="true">
        <label className="relative block min-w-0 max-w-[15rem] flex-1">
          <span className="sr-only">Card set</span>
          <select
            value={activeSet.id}
            onChange={(event) => setSetId(event.target.value as SetId)}
            className="set-picker min-h-11 w-full appearance-none rounded-full border-2 border-gold-500/70 bg-plum-900/70 pr-10 pl-4 text-base font-extrabold text-ivory-100"
          >
            {sets.map((x) => (
              <option key={x.id} value={x.id}>{x.label}</option>
            ))}
          </select>
          <span aria-hidden="true" className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-gold-300">&#9662;</span>
        </label>
        <p className="shrink-0 text-sm text-violet-300 tabular-nums" data-set-count="true">
          {ready ? setFound : 0} of {herbs.length} {inFieldSet ? 'unlocked' : 'in this set'}
        </p>
      </div>

      {inFieldSet && (
        <p className="mt-2 text-xs leading-relaxed text-violet-300">
          Digital-only cards, earned by XP rather than found outdoors. They pay no XP themselves and are not part of {CURRENT_COLLECTION.shortName}.
        </p>
      )}

      <div className="mt-3 flex items-stretch gap-2">
        <label className="rc-search min-w-0 flex-1">
          <span className="sr-only">Search your discovered herbs by name or card number</span>
          <SearchIcon />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search cards"
          />
        </label>
        <button
          type="button"
          onClick={() => sheetRef.current?.showModal()}
          className="rc-tool shrink-0"
          aria-haspopup="dialog"
          aria-label={activeFilters.length > 0 ? `Filter, ${activeFilters.length} active` : 'Filter'}
        >
          <FunnelIcon />
          <span>Filter{activeFilters.length > 0 ? ` (${activeFilters.length})` : ''}</span>
        </button>
      </div>
      {(activeFilters.length > 0 || query.trim() !== '') && (
        <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-violet-200" data-active-filters="true">
          <span>Showing: {[...activeFilters, query.trim() ? `\u201c${query.trim()}\u201d` : null].filter(Boolean).join(' \u00b7 ')}</span>
          <button type="button" onClick={resetAll} className="tap-44 inline-flex items-center rounded-full border border-gold-500/60 px-3 text-[0.78rem] font-bold text-gold-300">
            Reset filters
          </button>
        </p>
      )}

      <dialog ref={sheetRef} aria-labelledby="filter-sheet-title" className="filter-sheet m-0 mt-auto w-full max-w-none rounded-t-2xl bg-plum-900 p-4 text-violet-100 backdrop:bg-black/60">
        <div className="flex items-center justify-between">
          <h2 id="filter-sheet-title" className="d2-section">Filter cards</h2>
          <button type="button" className="rc-tool" onClick={() => sheetRef.current?.close()}>
            Done
          </button>
        </div>
        {section(
          'Stage',
          STATUS_OPTIONS.map((o) => (
            <Chip key={o.value} active={status === o.value} onClick={() => setStatus(o.value)}>
              {o.label} ({stageCount(o.value)})
            </Chip>
          )),
        )}
        {section(
          'Encounter rate',
          <>
            <Chip active={rarity === 'all'} onClick={() => setRarity('all')}>Any ({herbs.length})</Chip>
            {RARITIES.map((v) => (
              <Chip key={v} active={rarity === v} onClick={() => setRarity(v)}>{v} ({rarityCount(v)})</Chip>
            ))}
          </>,
        )}
        {section(
          'Season',
          <>
            <Chip active={season === 'all'} onClick={() => setSeason('all')}>Any ({herbs.length})</Chip>
            {SEASONS.map((v) => (
              <Chip key={v} active={season === v} onClick={() => setSeason(v)}>{SEASON_LABEL[v]} ({seasonCount(v)})</Chip>
            ))}
          </>,
        )}
        {section(
          'Habitat',
          <>
            <Chip active={habitat === 'all'} onClick={() => setHabitat('all')}>Any ({herbs.length})</Chip>
            {HABITATS.map((v) => (
              <Chip key={v} active={habitat === v} onClick={() => setHabitat(v)}>{HABITAT_LABEL[v]} ({habitatCount(v)})</Chip>
            ))}
          </>,
        )}
        {section(
          'Traditional use (found cards)',
          <>
            <Chip active={useGroup === 'all'} onClick={() => setUseGroup('all')}>Any</Chip>
            {TRAIT_GROUPS.map((group) => (
              <Chip key={group.id} active={useGroup === group.id} onClick={() => setUseGroup(group.id)}>
                {group.label} ({countForGroup(group.id)})
              </Chip>
            ))}
          </>,
        )}
        <div className="mt-5 flex items-center justify-between gap-3">
          <button type="button" className="rh-btn rh-btn--ghost !w-auto !min-h-11 !text-base" onClick={resetAll}>
            Reset filters
          </button>
          <button type="button" className="rh-btn !w-auto !min-h-11 !text-base" onClick={() => sheetRef.current?.close()}>
            Show {visible.length} {visible.length === 1 ? 'card' : 'cards'}
          </button>
        </div>
      </dialog>

      <p aria-live="polite" className="sr-only">
        Showing {visible.length} of {herbs.length} cards
      </p>
      {/*
        WHAT THE SILHOUETTES ARE, SAID ONCE, TO THE ONE PERSON WHO CANNOT TELL.

        Every undiscovered tile already prints "Find it to reveal" under it, which is the
        instruction. What it does not carry is WHERE — and a first-time visitor reading 45
        of them can reasonably conclude the cards unlock by tapping, by paying, or by owning
        the deck. "Outside" is the whole distinction the collection is built on.

        Gated on an empty collection, like `FirstFindNote` and for the same reason: somebody
        holding one card has already learned this by doing it, and a permanent line
        explaining the grid to them is clutter. Nothing about the mystery treatment, the
        aura or the locked identities changes — this says what the concealment MEANS, not
        what is behind it.
      */}
      {ready && discoveredCount === 0 && (
        <p className="ground-ink mt-1 hidden text-xs sm:block">
          Undiscovered species stay hidden until you find them outside.
        </p>
      )}

      {visible.length === 0 ? (
        <div className="panel mt-3 p-6 text-center text-sm text-violet-300">
          <p>No cards match these filters.</p>
          <button type="button" className="rh-btn rh-btn--ghost mt-3 !w-auto !min-h-11 mx-auto !text-base" onClick={resetAll}>
            Reset filters
          </button>
        </div>
      ) : (
        <ul className={`mt-3 grid ${gridCols} gap-3 lg:grid-cols-4 xl:grid-cols-6`}>
          {visible.map((herb, index) => (
            <li key={herb.id} data-tour={index === 0 ? 'first-card' : undefined} className="cg-item">
              <HerbCard
                herb={herb}
                discovered={ready && isDiscovered(herb.id)}
                stage={ready ? stageOf(herb.id) : null}
                priority={index < 4}
                unlock={inFieldSet ? (ready && progress.xp >= (unlockXpFor(herb.id) ?? 0) ? { kind: 'earned' } : { kind: 'locked', xp: unlockXpFor(herb.id) ?? 0 }) : undefined}
              />
            </li>
          ))}
        </ul>
      )}

    </div>
  );
}
