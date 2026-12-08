/**
 * Shown on every expansion card page while the card is unreviewed draft content (test builds).
 * Plain words, no colour-only signal. It makes no claim about the plant.
 */
export function DraftBanner() {
  return (
    <div
      role="note"
      data-testid="expansion-draft-banner"
      className="mx-auto mt-[3.5rem] max-w-3xl rounded-lg sm:mt-4 border border-gold-500/60 bg-plum-900 px-4 py-3 text-center text-sm font-bold text-gold-300"
    >
      Unreviewed draft — not for release
      <span className="mt-1 block text-xs font-normal text-violet-200">
        This card was transcribed from draft artwork. It has not had a botanical or safety review, is not printed, and
        nothing on it is a recommendation to use any plant.
      </span>
    </div>
  );
}
