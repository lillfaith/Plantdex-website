'use client';

import Link from 'next/link';
import { ACHIEVEMENTS, getAchievement } from '@/lib/achievements';
import { getCollectibleCard } from '@/lib/deck';
import { GARDEN_STAGE_BY_MASTERY } from '@/lib/garden';
import type { ProfileStats } from '@/lib/profile-stats';
import type { HerbdexState } from '@/lib/types';
import { StatePicker } from '@/components/quests/StatePicker';
import { HomeAreaRow } from './HomeAreaRow';
import { PlantSprite } from '../PlantSprite';
import { Insignia } from '../ui/Insignia';
import { MICRO_LABEL } from '../ui/accents';

const HEADING = 'font-display text-lg font-extrabold text-gold-300';
const LINK = 'inline-flex min-h-11 items-center text-sm font-bold text-gold-300 underline-offset-2 hover:underline focus-visible:underline';

/** Discovered / Learned / Mastered: one row, a large number over each label. Per-stat bars and the research count live in the Collection and Research. */
export function FieldRecordRow({ stats }: { stats: ProfileStats }) {
  const items = [
    { label: 'Discovered', value: stats.discovered },
    { label: 'Learned', value: stats.learned },
    { label: 'Mastered', value: stats.mastered },
  ];
  return (
    <section aria-labelledby="profile-record" className="pf-card" data-profile-stats>
      <h2 id="profile-record" className={HEADING}>Field record</h2>
      <div className="pf-stats mt-1">
        {items.map((item) => (
          <div key={item.label} className="px-2 text-center">
            <p className="text-3xl font-extrabold text-violet-50 tabular-nums">{item.value}</p>
            <p className={`${MICRO_LABEL} text-violet-200`}>{item.label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Up to three earned badges: the player's pinned ones first, then the most recently earned. None earned: one short line and the list. */
export function AchievementsPreview({ state, pinnedIds, ready, onViewAll }: { state: HerbdexState; pinnedIds: readonly string[]; ready: boolean; onViewAll: () => void }) {
  const earnedAt = (id: string) => (ready ? state.achievements[id] : undefined);
  const earned = ACHIEVEMENTS.filter((a) => earnedAt(a.id)).map((a) => a.id);
  const pinned = pinnedIds.filter((id) => earnedAt(id));
  const recent = [...earned].sort((a, b) => String(earnedAt(b)).localeCompare(String(earnedAt(a))));
  const shown = [...new Set([...pinned, ...recent])].slice(0, 3);
  return (
    <section aria-labelledby="profile-badges" className="pf-card" data-profile-badges>
      <div className="flex items-center justify-between gap-3">
        <h2 id="profile-badges" className={HEADING}>Achievements</h2>
        <button type="button" onClick={onViewAll} className={LINK}>View all &rsaquo;</button>
      </div>
      {shown.length > 0 ? (
        <ul className="mt-1 grid grid-cols-3 gap-2 text-center">
          {shown.map((id) => (
            <li key={id} className="flex flex-col items-center">
              <Insignia id={id} earned size="lg" />
              <span className="mt-1 text-xs leading-tight font-bold break-words text-violet-100">{getAchievement(id)?.name ?? id}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-sm text-violet-200" data-badges-empty>
          No badges yet. Find your first plant to earn one.
        </p>
      )}
    </section>
  );
}

/** The newest discovery as one row: its pixel portrait, its name, and the Journal. Omitted when nothing has been found. */
export function LatestFind({ find }: { find: ProfileStats['recentFinds'][number] | undefined }) {
  const herb = find ? getCollectibleCard(find.herbId) : undefined;
  if (!find || !herb) return null;
  return (
    <section aria-labelledby="profile-latest" className="pf-card flex min-h-14 items-center gap-3 !py-1" data-profile-latest>
      <h2 id="profile-latest" className="font-display text-lg leading-tight font-extrabold text-gold-300">Latest find</h2>
      <Link href={`/herbdex/${herb.id}`} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 border-l border-violet-600/40 pl-3">
        <span className="block h-10 w-10 shrink-0" aria-hidden="true">
          <PlantSprite herbId={herb.id} stage={GARDEN_STAGE_BY_MASTERY[find.stage]} frozen fit alt="" className="w-full" />
        </span>
        <span className="min-w-0 text-base leading-tight font-bold break-words text-violet-50">{herb.commonName}</span>
      </Link>
      <Link href="/journal/" className={`${LINK} shrink-0`}>View Journal &rsaquo;</Link>
    </section>
  );
}

const ROW = 'flex min-h-12 w-full items-center gap-3 px-1 text-left text-base font-semibold text-violet-50';
const CHEVRON = <span aria-hidden="true" className="ml-auto text-xl text-violet-300">&rsaquo;</span>;

/** The one settings list: compact rows, each at least 44px, each going to an existing screen or to the existing section that holds it. */
export function SettingsList({ onOpen, signedIn }: { onOpen: (id: string) => void; signedIn: boolean }) {
  return (
    <section aria-labelledby="profile-settings" className="pf-card !py-2" data-profile-settings>
      <h2 id="profile-settings" className="sr-only">Settings</h2>
      <ul className="pf-rows">
        <li><button type="button" className={ROW} onClick={() => onOpen('profile-cabinet')}>Cabinet{CHEVRON}</button></li>
        <li><StatePicker variant="row" /></li>
        <li className="empty:hidden"><HomeAreaRow /></li>
        <li>
          {signedIn ? (
            <button type="button" className={ROW} onClick={() => onOpen('profile-account')}>Account{CHEVRON}</button>
          ) : (
            // Signed out, the account is the sign-in screen that already exists.
            <Link href="/account/" className={ROW}>Account{CHEVRON}</Link>
          )}
        </li>
        <li><button type="button" className={ROW} onClick={() => onOpen('profile-data')}>Download my data{CHEVRON}</button></li>
        <li><Link href="/privacy/" className={ROW}>Privacy{CHEVRON}</Link></li>
      </ul>
    </section>
  );
}

/** Field Cards, the guided tour and the Field Board: one line of links to screens that already exist. */
export function MoreLinks({ onTour }: { onTour: () => void }) {
  return (
    <nav aria-label="More" className="flex flex-wrap gap-x-5" data-profile-more-links>
      <Link href="/herbdex/research/" className={LINK}>Field Cards</Link>
      <button type="button" onClick={onTour} className={LINK}>Replay the guided tour</button>
      <Link href="/leaderboard/" className={LINK}>Field Board</Link>
    </nav>
  );
}
