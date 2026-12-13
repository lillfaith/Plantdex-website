'use client';

import { useCallback } from 'react';
import { scenarioFromSearch } from '@/lib/while-away/fixtures';
import { StationDiagnostics } from './StationDiagnostics';
import { useStationContext } from './useStationContext';

/**
 * TEST ONLY, and only inside a plant's Sources (`FieldNoteSources`), never on Home or anywhere else a player looks. It reads the same shared feed the
 * rules were given (device copy first) and prints the station, the timestamps and the raw readings behind them.
 */
export function StationDiagnosticsLoader() {
  const nowMs = useCallback(() => scenarioFromSearch(window.location.search).now ?? Date.now(), []);
  const { feed, stateCode } = useStationContext(true, nowMs);
  if (!feed) return null;
  return <StationDiagnostics feed={feed} now={nowMs()} rules="draft pilot rules (TEST only)" stages="FIXTURE stages (no real field-stage source exists)" stateCode={stateCode} />;
}
