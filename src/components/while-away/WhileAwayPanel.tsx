'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useAuth } from '@/state/AuthProvider';
import { useHerbdex } from '@/state/HerbdexProvider';
import { getCollectibleCard } from '@/lib/deck';
import { gardenStageIndex, stageForState } from '@/lib/garden';
import { ANONYMOUS_SCOPE } from '@/lib/first-run';
import { PlantSprite } from '../PlantSprite';
import type { OwnedCard } from '@/lib/while-away/engine';
import { fixtureContext, fixtureRules, FIXTURE_REGION, scenarioFromSearch } from '@/lib/while-away/fixtures';
import { whileAwayMode } from '@/lib/while-away/flag';
import { attachAwayTracking } from '@/lib/while-away/session';
import { loadFeed, type FeedResult } from '@/lib/while-away/store';

/**
 * WHILE YOU WERE AWAY: one quiet panel on Home, below the main objective.
 *
 * Flag-gated (`NEXT_PUBLIC_WHILE_AWAY`): with it off this renders nothing and runs nothing. In
 * `fixture` mode (TEST only) weather and field-stage evidence come from labelled fixtures and the
 * panel says so. In `on` mode no live source exists yet, so it stays empty rather than guessing.
 *
 * It is a plain list: each row is one tappable line to the owned card, with the pixel icon, the
 * name, a short headline and the field note. One refresh control for the whole panel, no card or
 * button per row, nothing awarded, nothing pushed.
 */
export function WhileAwayPanel() {
  const mode = whileAwayMode();
  if (mode === 'off') return null;
  return <Panel mode={mode} />;
}

function ownedCards(discoveries: Record<string, string>, state: Parameters<typeof stageForState>[0]): OwnedCard[] {
  const out: OwnedCard[] = [];
  for (const [herbId, at] of Object.entries(discoveries)) {
    const herb = getCollectibleCard(herbId);
    const discoveredAt = Date.parse(at);
    if (!herb || !Number.isFinite(discoveredAt)) continue;
    const stage = stageForState(state, herbId);
    out.push({
      herbId,
      cardNumber: herb.cardNumber,
      commonName: herb.commonName,
      scientificName: herb.scientificName,
      discoveredAt,
      growthIndex: stage ? gardenStageIndex(stage) : 0,
    });
  }
  return out;
}

function Panel({ mode }: { mode: 'fixture' | 'on' }) {
  const { state, ready } = useHerbdex();
  const { user } = useAuth();
  const scope = user?.id ?? ANONYMOUS_SCOPE;
  const owned = useMemo(() => ownedCards(state.discoveries, state), [state]);
  // The feed lives in a tiny per-panel store so effects can publish it without setting React state mid-effect.
  const [feed] = useState(() => {
    let current: FeedResult | null = null;
    const listeners = new Set<() => void>();
    return {
      get: () => current,
      set: (next: FeedResult) => {
        current = next;
        listeners.forEach((listener) => listener());
      },
      subscribe: (listener: () => void) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
    };
  });
  const view = useSyncExternalStore(feed.subscribe, feed.get, () => null);

  const compute = useCallback(
    (refresh: boolean) => {
      let kv: Storage;
      try {
        kv = window.localStorage;
      } catch {
        return;
      }
      const { scenario, now: fixedNow } = scenarioFromSearch(window.location.search);
      const now = fixedNow ?? Date.now();
      const live = mode === 'on'; // reserved: no live inputs exist, so there is no context
      feed.set(
        loadFeed({
          kv,
          scope,
          regionId: live ? null : FIXTURE_REGION,
          owned,
          context: live ? null : fixtureContext(scenario, now),
          now,
          refresh,
          basis: 'fixture',
          rules: live ? [] : fixtureRules(scenario),
        }),
      );
    },
    [mode, scope, owned, feed],
  );

  const latest = useRef(compute);
  useEffect(() => {
    latest.current = compute;
  }, [compute]);

  useEffect(() => {
    if (!ready) return;
    let kv: Storage;
    try {
      kv = window.localStorage;
    } catch {
      return;
    }
    const { now: fixedNow } = scenarioFromSearch(window.location.search);
    return attachAwayTracking(kv, scope, () => fixedNow ?? Date.now(), () => latest.current(false));
  }, [ready, scope]);

  useEffect(() => {
    if (!ready) return;
    compute(false);
  }, [ready, compute]);

  if (!view || view.rows.length === 0) return null;
  const stamp = view.snapshotAt
    ? new Date(view.snapshotAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    : null;

  return (
    <section aria-labelledby="while-away-heading" data-while-away={mode} className="mt-4">
      <div className="flex items-center justify-between gap-2">
        <h2 id="while-away-heading" className="rh-tag">
          While you were away
        </h2>
        <button
          type="button"
          onClick={() => compute(true)}
          aria-label="Refresh while you were away"
          data-while-away-refresh="true"
          className="tap-44 -mr-3 inline-flex items-center justify-center rounded text-violet-300 transition-colors hover:text-violet-100 focus-visible:text-violet-100"
        >
          <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M16.5 10a6.5 6.5 0 1 1-2-4.7" />
            <path d="M16.5 3.5v3.3h-3.3" />
          </svg>
        </button>
      </div>
      <ul className="panel -mt-1 divide-y divide-violet-700/40 px-4" aria-label="Plants that changed while you were away">
        {view.rows.map((row) => (
          <li key={row.id}>
            <Link href={`/herbdex/${row.herbId}`} data-while-away-row={row.id} className="flex items-start gap-3 py-3">
              <span aria-hidden="true" className="block h-8 w-8 shrink-0">
                <PlantSprite herbId={row.herbId} stage={stageForState(state, row.herbId) ?? undefined} frozen fit alt="" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-violet-50">{row.commonName}</span>
                <span className="block text-sm font-semibold text-gold-300">{row.headline}</span>
                <span className="mt-0.5 block text-sm leading-snug text-violet-200">{row.note}</span>
                <span className="mt-1 block text-xs text-violet-300">Source: {row.sourceTitle}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-1 text-xs text-violet-300" data-while-away-stamp="true">
        {mode === 'fixture' ? 'TEST fixture data. ' : ''}
        {stamp ? `Updated ${stamp}` : ''}
      </p>
    </section>
  );
}
