/**
 * `NEXT_PUBLIC_WHILE_AWAY`: off (default) | fixture | on | station | station-preview.
 *
 *  - off      nothing renders and nothing runs; the bundle is the release candidate's.
 *  - fixture  TEST only: clearly labelled fixtures supply weather and field-stage evidence.
 *  - station  TEST: REAL NWS station weather (one named station, via the shared hourly cache) as a weather-only note. No plant rule runs,
 *             so no draft rule reaches a player. Needs `weather-observations` deployed on the TEST project.
 *  - station-preview  TEST: the same real weather, plus the pilot plant rules driven by FIXTURE plant stages, every such row labelled a preview.
 *  - on       RESERVED for live inputs. No live weather or field-stage source exists yet, so this
 *             renders nothing until one does; it must never fall back to fixtures.
 *
 * The literal `process.env.NEXT_PUBLIC_WHILE_AWAY` expression is required: Next only inlines it
 * when it is written out in full.
 */
export type WhileAwayMode = 'off' | 'fixture' | 'on' | 'station' | 'station-preview';

export function whileAwayMode(raw: string | undefined = process.env.NEXT_PUBLIC_WHILE_AWAY): WhileAwayMode {
  return raw === 'fixture' || raw === 'on' || raw === 'station' || raw === 'station-preview' ? raw : 'off';
}
