'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useAuth } from '@/state/AuthProvider';
import { useHerbdex } from '@/state/HerbdexProvider';
import { getCollectibleCard } from '@/lib/deck';
import { gardenStageIndex, stageForState } from '@/lib/garden';
import { ANONYMOUS_SCOPE } from '@/lib/first-run';
import { assetPath } from '@/lib/asset-path';
import type { OwnedCard } from '@/lib/while-away/engine';
import { fixtureContext, fixtureRules, FIXTURE_REGION, scenarioFromSearch } from '@/lib/while-away/fixtures';
import { PILOT_RULES, playerFacingRules } from '@/lib/while-away/rules';
import { weatherForRules } from '@/lib/while-away/station-weather';
import { whileAwayMode } from '@/lib/while-away/flag';
import { glyphFor, type GlyphKind } from '@/lib/while-away/glyph';
import { homePreviewForRule } from '@/lib/while-away/rules';
import { attachAwayTracking } from '@/lib/while-away/session';
import { loadFeed, type FeedResult } from '@/lib/while-away/store';
import { StationDiagnostics } from './StationDiagnostics';
import { useStationContext } from './useStationContext';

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

function Panel({ mode }: { mode: Exclude<ReturnType<typeof whileAwayMode>, 'off'> }) {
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
  // Expanding is display state only: it never reads, writes or recomputes the snapshot.
  const [expanded, setExpanded] = useState(false);

  // STATION MODES: real NWS observations are INPUT to the existing plant rules, never a card of their own. `station` is the player-facing feed:
  // only owner-approved rules (none yet) and only VERIFIED plant stages (no source exists, so none), so it is always empty today. `station-preview`
  // is TEST: the draft pilot rules and FIXTURE stages, with the station facts in a diagnostics block.
  const station = mode === 'station' || mode === 'station-preview';
  const nowMs = useCallback(() => scenarioFromSearch(window.location.search).now ?? Date.now(), []);
  const stationCtx = useStationContext(station && ready, nowMs);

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
      if (station) {
        const preview = mode === 'station-preview';
        if (!stationCtx.feed || !stationCtx.stateCode) {
          feed.set({ rows: [], snapshotAt: null, built: false });
          return;
        }
        const regionId = `us-${stationCtx.stateCode.toLowerCase()}`; // an unsupported region has no solar place, so the engine skips it
        const weather = weatherForRules(stationCtx.feed, now);
        feed.set(
          loadFeed({
            kv,
            scope,
            regionId,
            owned,
            context: { regionId, ...weather, stages: preview ? fixtureContext('morning', now).stages : [] },
            now,
            refresh,
            basis: preview ? 'fixture' : 'live',
            rules: preview ? PILOT_RULES : playerFacingRules(PILOT_RULES),
          }),
        );
        return;
      }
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
    [mode, station, scope, owned, feed, stationCtx.feed, stationCtx.stateCode],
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

  const diagnostics =
    mode === 'station-preview' && stationCtx.feed ? (
      <StationDiagnostics feed={stationCtx.feed} now={nowMs()} rules={`${PILOT_RULES.length} draft pilot rules (TEST only)`} stages="FIXTURE stages (no real field-stage source exists)" />
    ) : null;
  if (!view || view.rows.length === 0) return diagnostics; // nothing qualifies: no panel
  const stamp = view.snapshotAt
    ? new Date(view.snapshotAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    : null;

  const total = view.rows.length;
  const visible = expanded ? view.rows : view.rows.slice(0, 1);
  const hidden = total - 1;

  return (
    <>
    <section aria-labelledby="while-away-heading" data-while-away={mode} data-expanded={expanded ? 'true' : 'false'} className="mt-3">
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <h2 id="while-away-heading" className="text-[0.72rem] font-bold tracking-[0.12em] text-violet-300/80 uppercase">
          While you were away
        </h2>
        <div className="-my-3 -mr-3 flex items-center">
          {hidden > 0 && (
            <button
              type="button"
              onClick={() => setExpanded((open) => !open)}
              aria-expanded={expanded}
              aria-controls="while-away-feed"
              data-while-away-toggle="true"
              className="tap-44 px-2 text-xs font-semibold whitespace-nowrap text-violet-100 underline decoration-violet-300/40 underline-offset-2 hover:decoration-violet-100"
            >
              {expanded ? 'Show less' : total === 2 ? 'See both' : `See all ${total}`}
            </button>
          )}
          <button
            type="button"
            onClick={() => compute(true)}
            aria-label="Refresh while you were away"
            data-while-away-refresh="true"
            className="inline-flex h-11 w-11 items-center justify-center rounded text-violet-300/60 transition-colors hover:text-violet-100 focus-visible:text-violet-100"
          >
            <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M16.5 10a6.5 6.5 0 1 1-2-4.7" />
              <path d="M16.5 3.5v3.3h-3.3" />
            </svg>
          </button>
        </div>
      </div>
      <ul id="while-away-feed" className="mt-1 space-y-[6px] rounded-xl border border-violet-600/30 bg-violet-900/45 p-[6px]" aria-label="Plants that changed while you were away">
        {visible.map((row) => {
          const glyph = glyphFor(row.trigger);
          return (
            <li key={row.id}>
              <Link
                href={`/herbdex/${row.herbId}`}
                data-while-away-row={row.id}
                className="flex items-start gap-[10px] rounded-lg bg-violet-800/35 px-[10px] py-[8px] transition-colors hover:bg-violet-800/50"
              >
                {/* The card's own pixel icon (the same asset the Seasons list uses), not the animated companion. */}
                <Image
                  src={assetPath(getCollectibleCard(row.herbId)?.sprite ?? '')}
                  alt=""
                  aria-hidden="true"
                  width={276}
                  height={276}
                  className="h-8 w-8 shrink-0 object-contain"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex items-start gap-1 text-base leading-tight">
                    {glyph && <Glyph kind={glyph} />}
                    <span data-while-away-headline="true" className="font-bold text-[#FFE45C]">{row.headline}</span>
                  </span>
                  <span className="mt-[3px] block text-xs leading-tight text-violet-300">{row.commonName}</span>
                  <span className="mt-[3px] block text-[0.8125rem] leading-snug text-violet-100">{homePreviewForRule(row.ruleId, row.note)}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-1.5 text-xs text-violet-300/80" data-while-away-stamp="true">
        {mode === 'fixture' ? 'TEST fixture data. ' : mode === 'station-preview' ? 'TEST preview: real weather, sample plant stages. ' : ''}
        {stamp ? `Updated ${stamp}` : ''}
      </p>
    </section>
    {diagnostics}
    </>
  );
}

/** A tiny line glyph in the headline's own colour: rain, cloud, sunset or sunrise. Decorative. */
function Glyph({ kind }: { kind: GlyphKind }) {
  const common = { viewBox: '0 0 20 20', width: '1em', height: '1em', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, className: 'mt-[0.12em] shrink-0 text-[#FFE45C]', 'data-glyph': kind } as const;
  const cloud = 'M6 13.5a3.5 3.5 0 0 1 .4-6.97A4.5 4.5 0 0 1 15 8a2.8 2.8 0 0 1-.5 5.5H6z';
  if (kind === 'rain')
    return (
      <svg {...common}>
        <path d="M6 11a3.2 3.2 0 0 1 .4-6.4A4.2 4.2 0 0 1 14.6 5.6 2.6 2.6 0 0 1 14 11H6z" />
        <path d="M7 14l-.9 2.4M10.5 14l-.9 2.4M14 14l-.9 2.4" />
      </svg>
    );
  if (kind === 'cloud')
    return (
      <svg {...common}>
        <path d={cloud} />
      </svg>
    );
  return (
    <svg {...common}>
      <path d="M3 15.5h14M5.5 15.5a4.5 4.5 0 0 1 9 0" />
      <path d={kind === 'sunrise' ? 'M10 5.5V2.8M7.8 4.2L10 2.4l2.2 1.8' : 'M10 2.8v2.7M7.8 4l2.2 2.1L12.2 4'} />
      <path d="M3.8 11.2l1.4 1M16.2 11.2l-1.4 1" />
    </svg>
  );
}
