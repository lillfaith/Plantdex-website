import '@/components/sprout.css';

/**
 * ONE shared stand-in for a species whose companion sprite is not drawn yet ("Companion coming
 * soon"). Card releases are decoupled from sprite production: the card, its XP and its earned
 * growth stage all exist; only the portrait is missing. No new art: it is the existing
 * `find-patch-soil` strip (the soil the discovery celebration plants into) with the shared green pixel sprout
 * (`sprout.css`) standing on it, and it is NOT a seed packet (a packet means "Seed Shelf, no card").
 *
 * The real sprite replaces it automatically the moment `sprites.json` has an entry for the
 * species (see `companionAvailable`): no flag, no stored state, no migration.
 */
export function CompanionPlaceholder({
  alt = 'Companion coming soon',
  caption,
  className = '',
}: {
  alt?: string;
  /** Visible words, e.g. "Learned - companion coming soon". Omitted on small chips. */
  caption?: string;
  className?: string;
}) {
  return (
    <span className={`inline-flex flex-col items-center justify-end ${className}`} data-testid="companion-placeholder">
      <span role="img" aria-label={alt} className="relative block h-full min-h-8 w-full min-w-8">
        <span className="find-patch-soil" />
        <span aria-hidden="true" className="pixel-sprout" style={{ bottom: '0.55rem', left: '50%', ['--u' as string]: '4px' }} />
      </span>
      {caption && <span className="mt-1 text-center text-xs leading-tight text-violet-200">{caption}</span>}
    </span>
  );
}
