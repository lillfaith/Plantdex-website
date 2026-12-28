'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useAuth } from '@/state/AuthProvider';
import { useHerbdex } from '@/state/HerbdexProvider';
import { getCollectibleCard } from '@/lib/deck';
import { gardenStageIndex, stageForState } from '@/lib/garden';
import { ANONYMOUS_SCOPE } from '@/lib/first-run';
import type { OwnedCard } from '@/lib/while-away/engine';
import { fixtureContext, fixtureRules, FIXTURE_REGION, scenarioFromSearch } from '@/lib/while-away/fixtures';
import { PILOT_RULES, playerFacingRules } from '@/lib/while-away/rules';
import { CALENDAR_RULES } from '@/lib/while-away/regional-calendar';
import { weatherForRules } from '@/lib/while-away/station-weather';
import type { whileAwayMode } from '@/lib/while-away/flag';
import { attachAwayTracking } from '@/lib/while-away/session';
import { loadFeed, markNoteRead, type FeedResult } from '@/lib/while-away/store';
import { useSightingsStore } from '@/lib/sightings-store';
import { deriveCalendarContext, deriveStageEvidence } from '@/lib/while-away/stage-evidence';
import { useStationContext } from './useStationContext';

/**
 * THE WHILE-YOU-WERE-AWAY FEED, AS A HOOK: the one computation behind the Home panel and the Garden's note bubbles, so both read the SAME snapshot, the same event ids, the same
 * freshness rules and the same read state. Nothing here is new logic: it is the body the Home panel always had, moved so a second surface can share it. `markRead` records that a note
 * was opened (on the snapshot's own `read` list) and re-reads the feed so every surface shows it as read.
 */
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

export function useAwayFeed(mode: Exclude<ReturnType<typeof whileAwayMode>, 'off'>) {
  const { state, ready } = useHerbdex();
  const { user } = useAuth();
  const scope = user?.id ?? ANONYMOUS_SCOPE;
  const { sightings } = useSightingsStore();
  const owned = useMemo(() => ownedCards(state.discoveries, state), [state]);
  // The feed lives in a tiny per-panel store so effects can publish it without setting React state mid-effect.
  const [feed] = useState(() => {
    let current: (FeedResult & { now: number }) | null = null;
    const listeners = new Set<() => void>();
    return {
      get: () => current,
      set: (next: FeedResult & { now: number }) => {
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

  // STATION MODES: real NWS observations are INPUT to the existing plant rules, never a card of their own. `station` is the player-facing feed:
  // only owner-approved rules and only stages the player's own sightings, a printed season or an approved regional window support. `station-preview`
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
      const publish = (result: FeedResult) => feed.set({ ...result, now }); // `now` is the clock the feed was computed against (the fixture clock in TEST), so a note's age is stable between renders
      if (station) {
        const preview = mode === 'station-preview';
        // A calendar note needs only the chosen state, never the weather feed, so a feed that is down costs only the weather notes.
        const calendarOnly = !stationCtx.feed;
        if ((calendarOnly && (preview || CALENDAR_RULES.length === 0)) || !stationCtx.stateCode) {
          publish({ rows: [], snapshotAt: null, built: false, read: [], carried: false });
          return;
        }
        const regionId = `us-${stationCtx.stateCode.toLowerCase()}`; // an unsupported region has no solar place, so the engine skips its solar and weather notes
        const weather = stationCtx.feed ? weatherForRules(stationCtx.feed, now) : { weather: [], weatherAt: null };
        publish(
          loadFeed({
            kv,
            scope,
            regionId,
            owned,
            context: {
              regionId,
              ...weather,
              // Preview: the labelled TEST fixture stages. Live: stages derived from sightings and printed seasons, never from garden mastery.
              stages: preview
                ? fixtureContext('morning', now).stages
                : deriveStageEvidence({ owned, sightings, printedSeason: (id) => getCollectibleCard(id)?.season, regionId, now }),
              calendar: deriveCalendarContext({ owned, sightings, stateCode: stationCtx.stateCode, now }),
            },
            now,
            refresh,
            basis: preview ? 'fixture' : 'live',
            rules: preview ? PILOT_RULES : playerFacingRules(calendarOnly ? CALENDAR_RULES : [...PILOT_RULES, ...CALENDAR_RULES]),
          }),
        );
        return;
      }
      const live = mode === 'on'; // reserved: no live inputs exist, so there is no context
      publish(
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
    [mode, station, scope, owned, sightings, feed, stationCtx.feed, stationCtx.stateCode],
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


  const markRead = useCallback(
    (id: string) => {
      let kv: Storage;
      try {
        kv = window.localStorage;
      } catch {
        return;
      }
      const live = mode === 'on';
      const regionId = station ? (stationCtx.stateCode ? `us-${stationCtx.stateCode.toLowerCase()}` : null) : live ? null : FIXTURE_REGION;
      if (markNoteRead(kv, scope, regionId, id)) latest.current(false);
    },
    [mode, station, scope, stationCtx.stateCode],
  );

  const refresh = useCallback(() => latest.current(true), []);

  return { view, ready, markRead, refresh, now: view?.now ?? null };
}
