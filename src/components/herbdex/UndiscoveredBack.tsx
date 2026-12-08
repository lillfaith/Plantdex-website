/**
 * The one undiscovered-card treatment: the dark crosshatched back with the serif card numeral.
 * The grid tile, the locked card page and the discovery celebration all draw this, so a card
 * that is face down looks the same wherever it is met. Reveals nothing: no name, no art.
 */
export function UndiscoveredBack({ numeral, emblem = true }: { numeral: string; emblem?: boolean }) {
  return (
    <div aria-hidden="true" className="d2-undisc">
      <span className="d2-undisc__num">{numeral}</span>
      {emblem && (
        <svg viewBox="0 0 16 16" className="d2-undisc__emblem" shapeRendering="crispEdges" fill="currentColor">
          <path d="M5 1h6v1h2v2h1v6h-1v2h-2v1H5v-1H3v-2H2V4h1V2h2zM5 3v1H4v1H3v4h1v1h1v1h6v-1h1V9h1V5h-1V4h-1V3zM7 5h2v2h2v2H9v2H7V9H5V7h2z" />
        </svg>
      )}
      {emblem && <span className="d2-undisc__hint">Find to reveal</span>}
    </div>
  );
}
