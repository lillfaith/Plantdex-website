/**
 * THE SELECTED-PLANT BAR BELOW THE GARDEN: one short row with the plant's common name and (tapping a plant goes straight to its card, so there is no separate button) profile. Nothing else (the stage, the next step and the
 * suggestion live in the pinned action bar and the plant's own page). It carries no clock and no progress logic.
 */
export function GardenCompanion({ commonName }: { herbId: string; commonName: string }) {
  return (
    <div className="d2-gcomp" data-garden-companion="true">
      <h2 className="d2-title min-w-0 flex-1 break-words">{commonName}</h2>
    </div>
  );
}
