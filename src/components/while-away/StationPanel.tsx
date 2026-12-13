'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/state/AuthProvider';
import { useHerbdex } from '@/state/HerbdexProvider';
import { getCollectibleCard } from '@/lib/deck';
import { gardenStageIndex, stageForState } from '@/lib/garden';
import { ANONYMOUS_SCOPE } from '@/lib/first-run';
import { useRegionScope } from '@/lib/region-scope';
import { useRegionSelection } from '@/lib/region-selection-store';
import { stateCodeOf } from '@/lib/state-selection';
import { stateByCode } from '@/lib/species-regions';
import { eligibleEvents, type AwayEvent, type OwnedCard } from '@/lib/while-away/engine';
import { fixtureContext, fixtureRules, FIXTURE_REGION, scenarioFromSearch } from '@/lib/while-away/fixtures';
import { attachAwayTracking } from '@/lib/while-away/session';
import { loadStationFeed } from '@/lib/while-away/station-client';
import { overcastOnsets, stationNote, usableReadings, WINDOW_MS, type StationFeed, type StationNote } from '@/lib/while-away/station-weather';
import { latestInterval } from '@/lib/while-away/store';

/**
 * "While you were away", with REAL station weather. A weather-only note (the station, the state, the observation time) for any player who has chosen a US state, on TEST.
 * Draft plant rules never run here, so none can reach a player. The `station-preview` mode adds the pilot rules driven by FIXTURE plant stages,
 * every such row labelled a preview, because no real field-stage source exists yet.
 */
export function StationPanel({ preview }: { preview: boolean }) {
  const { state, ready } = useHerbdex();
  const { user } = useAuth();
  const scope = user?.id ?? ANONYMOUS_SCOPE;
  const { selection, ready: regionReady } = useRegionSelection(useRegionScope());
  const stateCode = regionReady ? stateCodeOf(selection) : null;
  // The same 49 states the species data covers, and the same 49 the edge function's allow-list holds (pinned by a test).
  const supported = stateCode !== null && stateByCode(stateCode) !== null;
  const [feed, setFeed] = useState<StationFeed | null>(null);
  const [tick, setTick] = useState(0);

  const owned = useMemo<OwnedCard[]>(() => {
    const out: OwnedCard[] = [];
    for (const [herbId, at] of Object.entries(state.discoveries)) {
      const herb = getCollectibleCard(herbId);
      const discoveredAt = Date.parse(at);
      if (!herb || !Number.isFinite(discoveredAt)) continue;
      const stage = stageForState(state, herbId);
      out.push({ herbId, cardNumber: herb.cardNumber, commonName: herb.commonName, scientificName: herb.scientificName, discoveredAt, growthIndex: stage ? gardenStageIndex(stage) : 0 });
    }
    return out;
  }, [state]);

  const nowMs = useCallback(() => scenarioFromSearch(window.location.search).now ?? Date.now(), []);

  // Load the shared feed (device copy first), and again on every return from the background.
  useEffect(() => {
    if (!ready || !supported || !stateCode) return;
    let kv: Storage;
    try {
      kv = window.localStorage;
    } catch {
      return;
    }
    let cancelled = false;
    const load = () => {
      void loadStationFeed(kv, stateCode, nowMs()).then((next) => {
        if (!cancelled) {
          setFeed(next);
          setTick((n) => n + 1);
        }
      });
    };
    const detach = attachAwayTracking(kv, scope, nowMs, load);
    load();
    return () => {
      cancelled = true;
      detach();
    };
  }, [ready, supported, stateCode, scope, nowMs]);

  const view = useMemo(() => {
    void tick;
    if (!feed || !supported || typeof window === 'undefined') return null;
    let kv: Storage;
    try {
      kv = window.localStorage;
    } catch {
      return null;
    }
    const now = nowMs();
    const interval = latestInterval(kv, scope);
    const note = stationNote(feed, interval, now);
    let rows: AwayEvent[] = [];
    if (preview && note && interval) {
      const readings = usableReadings(feed, now);
      const onsets = overcastOnsets(readings, { from: Math.max(interval.start, now - WINDOW_MS), to: Math.min(interval.end, now) });
      const newest = readings[readings.length - 1];
      rows = eligibleEvents({
        owned,
        interval,
        context: {
          regionId: FIXTURE_REGION,
          weather: onsets.map((o) => ({ kind: 'overcast_onset' as const, startsAt: o.at, hours: o.hours })),
          weatherAt: newest?.t ?? null,
          stages: fixtureContext('morning', now).stages,
        },
        now,
        rules: fixtureRules('morning'),
        basis: 'fixture',
      }).filter((row) => row.trigger === 'overcast_onset');
    }
    return { note, rows, fetchedAt: feed.fetchedAt };
  }, [feed, supported, scope, owned, preview, nowMs, tick]);

  if (!view || !view.note) return null;
  const { note, rows } = view;
  const checked = new Date(view.fetchedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

  return (
    <section aria-labelledby="while-away-heading" data-while-away={preview ? 'station-preview' : 'station'} className="mt-3">
      <h2 id="while-away-heading" className="text-[0.72rem] font-bold tracking-[0.12em] text-violet-300/80 uppercase">
        While you were away
      </h2>
      <ul className="mt-1 space-y-[6px] rounded-xl border border-violet-600/30 bg-violet-900/45 p-[6px]" aria-label="Weather while you were away">
        <li data-while-away-row={note.id} data-weather-note="true" className="flex items-start gap-[10px] rounded-lg bg-violet-800/35 px-[10px] py-[8px]">
          <svg viewBox="0 0 20 20" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="h-8 w-8 shrink-0 text-violet-200">
            <path d="M6 13.5a3.5 3.5 0 0 1 .4-6.97A4.5 4.5 0 0 1 15 8a2.8 2.8 0 0 1-.5 5.5H6z" />
          </svg>
          <span className="min-w-0 flex-1">
            <span data-while-away-headline="true" className="block text-base leading-tight font-bold text-[#FFE45C]">{note.headline}</span>
            <span data-weather-where="true" className="mt-[3px] block text-[0.8125rem] leading-snug text-violet-100">{note.where}</span>
          </span>
        </li>
        {rows.map((row) => (
          <li key={row.id} data-while-away-row={row.id} data-while-away-preview="true" className="rounded-lg bg-violet-800/25 px-[10px] py-[8px]">
            <span className="block text-[0.72rem] font-bold tracking-[0.08em] text-violet-300 uppercase">Preview · sample plant stage, not observed</span>
            <span className="mt-[3px] block text-base leading-tight font-bold text-[#FFE45C]">{row.headline}</span>
            <span className="mt-[3px] block text-xs leading-tight text-violet-300">{row.commonName}</span>
          </li>
        ))}
      </ul>
      <p className="mt-1.5 text-xs text-violet-300/80" data-while-away-stamp="true">
        {preview ? 'TEST preview. ' : ''}National Weather Service station data, checked {checked}
      </p>
    </section>
  );
}

export type { StationNote };
