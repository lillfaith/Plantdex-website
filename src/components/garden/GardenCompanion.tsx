import Link from 'next/link';

/**
 * THE SELECTED-PLANT BAR BELOW THE GARDEN: one short row with the plant's common name and a button to its card profile. Nothing else (the stage, the next step and the
 * suggestion live in the pinned action bar and the plant's own page). It carries no clock and no progress logic.
 */
export function GardenCompanion({ herbId, commonName }: { herbId: string; commonName: string }) {
  return (
    <div className="d2-gcomp" data-garden-companion="true">
      <h2 className="d2-title min-w-0 flex-1 break-words">{commonName}</h2>
      <Link href={`/herbdex/${herbId}`} className="d2-gcomp__open" data-open-card={herbId}>
        Open card <span aria-hidden="true">&rsaquo;</span>
      </Link>
    </div>
  );
}
