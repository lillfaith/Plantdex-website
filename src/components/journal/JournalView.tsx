'use client';

import Link from 'next/link';
import { useId, useMemo, useState } from 'react';
import { getCatalogueEntry } from '@/lib/catalogue';
import { GROWTH_STAGE_LABEL, type Sighting } from '@/lib/sightings';
import { tracksMastery } from '@/lib/mastery';
import { useHerbdex } from '@/state/HerbdexProvider';
import { useSightingsStore } from '@/lib/sightings-store';
import { SightingPhoto } from './SightingPhoto';
import { SightingSprite } from './SightingSprite';
import { NextActionButton } from '@/components/ui/NextActionButton';
import { PageAtmosphere } from '@/components/PageAtmosphere';
import './journal-page.css';

/**
 * The whole field journal, newest first, across every species.
 *
 * Entries are added from a plant's own page — this is the reading view, so it stays a
 * timeline rather than a second place to create things.
 *
 * IT READS THROUGH THE FACADE, NOT `sightings.ts`. This page used to call the local store
 * directly, so a signed-in player saw an empty journal here while the same account's
 * sightings were listed on every plant page — and on a device that had been played signed
 * out, it showed THAT collection to whoever was signed in. `sightings-store.ts` is the one
 * place allowed to decide which backend a signed-in player is reading; see
 * `sightings-store.test.ts`, which fails if a component reaches past it again.
 */
function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

type SortOrder = 'newest' | 'oldest';

const svgProps = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: false } as const;

/** Line-art corner flourish: a blossom, a three-lobed leaf and a trailing sprig. Decorative only, so it is hidden from assistive tech. */
function CornerFlower() {
  return (
    <svg className="jp-flower" viewBox="0 0 160 130" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M112 126 C106 104 110 80 124 58" />
      <g transform="translate(128 38)">
        <ellipse cx="0" cy="-10" rx="6.5" ry="10" />
        <ellipse cx="0" cy="-10" rx="6.5" ry="10" transform="rotate(72)" />
        <ellipse cx="0" cy="-10" rx="6.5" ry="10" transform="rotate(144)" />
        <ellipse cx="0" cy="-10" rx="6.5" ry="10" transform="rotate(216)" />
        <ellipse cx="0" cy="-10" rx="6.5" ry="10" transform="rotate(288)" />
        <circle r="3" />
      </g>
      <g transform="translate(96 100)">
        <ellipse cx="0" cy="-13" rx="11" ry="12" transform="rotate(-62)" />
        <ellipse cx="0" cy="-13" rx="11" ry="12" transform="rotate(62)" />
        <ellipse cx="0" cy="-13" rx="11" ry="12" transform="rotate(180)" />
      </g>
      <path d="M109 108 C104 106 100 104 96 100" />
      <path d="M121 72 C134 68 148 58 156 42 C150 60 138 74 124 78" />
      <path d="M122 92 C134 88 146 88 156 96 C146 102 132 100 122 96" />
      <path d="M110 118 C92 116 74 120 56 128 C74 112 94 110 112 114" />
    </svg>
  );
}

function JournalRow({ sighting, learned }: { sighting: Sighting; learned: boolean }) {
  // A sighting of a Field Card species is a real sighting; resolving it through
  // the printed deck alone hid the entry from its own journal.
  const herb = getCatalogueEntry(sighting.herbId);
  // Only a card that can be learned at all, and has not been yet. Field Cards sit outside learning (`tracksMastery`).
  const offerLearn = Boolean(herb) && tracksMastery(sighting.herbId) && !learned;
  const details: string[] = [];
  if (sighting.region) details.push(sighting.region);
  if (sighting.growthStage) details.push(GROWTH_STAGE_LABEL[sighting.growthStage]);
  if (sighting.foundAgain) details.push('Found again');
  const time = (() => {
    const at = Date.parse(sighting.createdAt);
    return Number.isFinite(at) ? new Date(at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : null;
  })();
  if (time) details.unshift(time);
  const body = (
    <>
      {herb ? (
        <span className="jp-tile" aria-hidden="true">
          <SightingSprite herbId={herb.id} name={herb.commonName} size="h-full w-full" bare />
        </span>
      ) : (
        <span className="jp-tile" aria-hidden="true" />
      )}
      <div className="jp-body">
        <span className="jp-name">{herb ? herb.commonName : 'Unknown plant'}</span>
        {details.length > 0 && <p className="jp-meta">{details.join(' · ')}</p>}
      </div>
      {herb && (
        <svg className="jp-chev" {...svgProps} strokeWidth={2.4}>
          <path d="m9 5 7 7-7 7" />
        </svg>
      )}
    </>
  );
  return (
    <li className="jp-row" id={`sighting-${sighting.id}`} data-sighting-row={sighting.id}>
      {/* The whole entry opens the plant's card profile. */}
      {herb ? (
        <Link href={`/herbdex/${herb.id}`} className="jp-main" aria-label={`${herb.commonName}, open its card`}>
          {body}
        </Link>
      ) : (
        <div className="jp-main">{body}</div>
      )}
      {offerLearn && herb && (
        <Link href={`/herbdex/${herb.id}#card-mastery`} className="jp-learn">
          Learn {herb.commonName}
        </Link>
      )}
      {sighting.photoId && (
        <div className="jp-photo">
          <SightingPhoto photoId={sighting.photoId} alt={`Photo from ${formatDate(sighting.date)}`} />
        </div>
      )}
      {sighting.notes && <p className="jp-notes">{sighting.notes}</p>}
    </li>
  );
}

export function JournalView() {
  const { sightings } = useSightingsStore();
  const { state } = useHerbdex();
  const [query, setQuery] = useState('');
  const [order, setOrder] = useState<SortOrder>('newest');
  const searchId = useId();
  const sortId = useId();

  const needle = query.trim().toLowerCase();
  const groups = useMemo(() => {
    const matches = sightings.filter((s) => {
      if (!needle) return true;
      const herb = getCatalogueEntry(s.herbId);
      const haystack = [herb?.commonName, herb?.scientificName, s.region, s.notes].filter(Boolean).join(' ').toLowerCase();
      return haystack.includes(needle);
    });
    const sign = order === 'newest' ? -1 : 1;
    matches.sort((a, b) => sign * (a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt)));
    const byDate: { date: string; items: Sighting[] }[] = [];
    for (const s of matches) {
      const last = byDate[byDate.length - 1];
      if (last && last.date === s.date) last.items.push(s);
      else byDate.push({ date: s.date, items: [s] });
    }
    return byDate;
  }, [sightings, needle, order]);

  return (
    <main id="main" data-restore="v1" className="mx-auto max-w-3xl px-4 pt-6 pb-[calc(6.5rem+env(safe-area-inset-bottom))]">
      <PageAtmosphere theme="home" />
      {/* Clear of the header marks (Field Board trophy + account badge), which sit at the top right of every page. */}
      <div className="flex min-h-[54px] items-center max-sm:pr-[10.5rem]">
        <h1 className="font-display text-[1.75rem] leading-[1.05] font-extrabold text-gold-plate sm:text-3xl">Field Journal</h1>
      </div>

      {sightings.length > 0 && (
        <div className="jp-controls">
          <div className="jp-search">
            <label htmlFor={searchId} className="sr-only">
              Search your finds
            </label>
            <svg {...svgProps}>
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              id={searchId}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search your finds"
              autoComplete="off"
              className="jp-field"
            />
          </div>
          <div className="jp-sort">
            <label htmlFor={sortId} className="sr-only">
              Sort entries
            </label>
            <select id={sortId} value={order} onChange={(e) => setOrder(e.target.value as SortOrder)} className="jp-field">
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
            <svg {...svgProps} strokeWidth={2.4}>
              <path d="m6 9 6 6 6-6" />
            </svg>
          </div>
        </div>
      )}

      <div className="jp-page" data-journal-page>
        <span className="jp-pin jp-pin--a" aria-hidden="true" />
        <span className="jp-pin jp-pin--b" aria-hidden="true" />
        {sightings.length === 0 ? (
          <div className="jp-empty">
            <p>Your journal is empty.</p>
            <p>
              Open a plant you&apos;ve found and log a sighting &mdash; date, place, photo, notes.
              Return to the same patch to watch it change.
            </p>
          </div>
        ) : groups.length === 0 ? (
          <div className="jp-empty" role="status">
            <p>No finds match &ldquo;{query.trim()}&rdquo;.</p>
            <button type="button" className="jp-clear" onClick={() => setQuery('')}>
              Clear search
            </button>
          </div>
        ) : (
          groups.map((group) => (
            <section key={group.date} className="jp-group" aria-labelledby={`jp-${group.date}`}>
              <h2 id={`jp-${group.date}`} className="jp-date">
                <time dateTime={group.date}>{formatDate(group.date)}</time>
              </h2>
              <ol className="jp-list">
                {group.items.map((s) => (
                  <JournalRow key={s.id} sighting={s} learned={Boolean(state.learned[s.herbId])} />
                ))}
              </ol>
            </section>
          ))
        )}
        <CornerFlower />
      </div>

      {sightings.length === 0 && <NextActionButton className="mx-auto mt-5 max-w-md" />}

      {/*
        THE ONE ROUTE TO THE BOARD FROM THE THING THAT FEEDS IT, and it is a line of text
        rather than a panel. The journal's job is reading back what you wrote; a scoreboard
        promoted at the top of it would reframe a personal record as a competition, which is
        the opposite of what this page is. The nav is untouched for the same reason, and
        because seven labels is its measured ceiling — see `SiteNav`.
      */}
      <div className="jp-scoring">
        <Link href="/leaderboard">
          <svg {...svgProps}>
            <circle cx="12" cy="12" r="9.5" />
            <path d="M12 11v6" />
            <path d="M12 7.2v.1" strokeWidth={2.6} />
          </svg>
          Field Board scoring
        </Link>
        <p>
          Entries with a photo or a real note count toward your Field Board score, if you choose to be listed.
          Your own record, self-reported.
        </p>
      </div>
    </main>
  );
}
