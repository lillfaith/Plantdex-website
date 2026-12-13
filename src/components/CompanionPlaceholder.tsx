import '@/components/sprout.css';

/**
 * ONE shared stand-in for a species whose companion sprite is not drawn yet ("Companion coming
 * soon"). Card releases are decoupled from sprite production: the card, its XP and its earned
 * growth stage all exist; only the portrait is missing. No new art: it is the existing
 * `find-patch-soil` strip (the soil the discovery celebration plants into) with the shared green pixel sprout
 * (`sprout.css`) standing on it, centred, with a small mound under it (no rectangle), and it is NOT a seed packet (a packet means "Seed Shelf, no card").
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
    <span className={`flex aspect-square w-full flex-col items-center justify-end ${className}`} data-testid="companion-placeholder">
      <span role="img" aria-label={alt} className="companion-sprout relative block h-full w-full min-h-8 min-w-8">
        <span aria-hidden="true" className="companion-sprout__mound" />
        <span aria-hidden="true" className="pixel-sprout companion-sprout__plant" />
      </span>
      {caption && <span className="mt-1 text-center text-xs leading-tight text-violet-200">{caption}</span>}
    </span>
  );
}
