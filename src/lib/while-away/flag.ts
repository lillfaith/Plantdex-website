/**
 * `NEXT_PUBLIC_WHILE_AWAY`: off (default) | fixture | on.
 *
 *  - off      nothing renders and nothing runs; the bundle is the release candidate's.
 *  - fixture  TEST only: clearly labelled fixtures supply weather and field-stage evidence.
 *  - on       RESERVED for live inputs. No live weather or field-stage source exists yet, so this
 *             renders nothing until one does; it must never fall back to fixtures.
 *
 * The literal `process.env.NEXT_PUBLIC_WHILE_AWAY` expression is required: Next only inlines it
 * when it is written out in full.
 */
export type WhileAwayMode = 'off' | 'fixture' | 'on';

export function whileAwayMode(raw: string | undefined = process.env.NEXT_PUBLIC_WHILE_AWAY): WhileAwayMode {
  return raw === 'fixture' || raw === 'on' ? raw : 'off';
}
