'use client';

import { gardenWeatherDecision } from '@/lib/garden-weather';
import { stationDiagnostics, type StationFeed } from '@/lib/while-away/station-weather';

/**
 * TEST DIAGNOSTICS. The station, the state it speaks for, the timestamps and the raw readings behind whatever the plant rules decided. This is
 * where those facts live now: the Home panel shows plant updates only. Rendered in `station-preview` mode and nowhere a player can reach.
 */
export function StationDiagnostics({ feed, now, rules, stages, stateCode = null }: { feed: StationFeed; now: number; rules: string; stages: string; stateCode?: string | null }) {
  const d = stationDiagnostics(feed, now);
  const garden = gardenWeatherDecision(stateCode, feed, now);
  const t = (ms: number) => new Date(ms).toISOString().replace('T', ' ').slice(0, 16) + 'Z';
  return (
    <details data-while-away-diagnostics="true" className="mt-2 rounded-lg border border-violet-600/30 px-3 py-2 text-xs text-violet-200">
      <summary className="min-h-11 cursor-pointer py-2.5 font-bold tracking-wide uppercase">TEST diagnostics</summary>
      <dl className="space-y-1">
        <div><dt className="inline font-bold">Station </dt><dd className="inline">{d.stationId}, {d.stationName} ({d.area})</dd></div>
        <div><dt className="inline font-bold">Cache refreshed </dt><dd className="inline">{t(d.fetchedAt)}</dd></div>
        <div><dt className="inline font-bold">Readings in window </dt><dd className="inline">{d.readingCount}{d.newest ? `, newest ${t(d.newest.t)} (${d.newest.sky})` : ''}</dd></div>
        <div><dt className="inline font-bold">Overcast onsets </dt><dd className="inline">{d.onsets.length === 0 ? 'none' : d.onsets.map((o) => `${t(o.at)} (${o.hours} h)`).join('; ')}</dd></div>
        <div><dt className="inline font-bold">Garden sky weather </dt><dd className="inline">{garden.used ? `${garden.weather} (observation ${Math.round(garden.ageMs / 60000)} min old)` : `not used: ${garden.reason}`}</dd></div>
        <div><dt className="inline font-bold">Rules </dt><dd className="inline">{rules}</dd></div>
        <div><dt className="inline font-bold">Plant stages </dt><dd className="inline">{stages}</dd></div>
      </dl>
      <ol className="mt-1 font-mono">
        {d.recent.map((r) => (
          <li key={r.t}>{t(r.t)} {r.sky}{r.rain ? ' rain' : ''}</li>
        ))}
      </ol>
    </details>
  );
}
