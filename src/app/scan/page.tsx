import type { Metadata } from 'next';
import { ScanPanel } from '@/components/scan/ScanPanel';
import { PageAtmosphere } from '@/components/PageAtmosphere';
import { ScanIntroGate } from '@/components/scan/ScanIntroGate';
import { SafetyNotice } from '@/components/SafetyNotice';
import { CONTAMINATION_LABEL, CONTAMINATION_WARNING } from '@/lib/foraging-safety';

export const metadata: Metadata = {
  title: 'Identify a plant',
  description:
    'Photograph a wild plant and see which Plantdex cards it might be. A suggestion from an image, never a confirmation that a plant is safe.',
};

/**
 * Plant ID.
 *
 * The page is deliberately thin: everything that matters is in `ScanPanel`, and the safety
 * framing is in `ScanCaution`, which that panel renders above every result and never gates
 * on confidence.
 *
 * `standard` weight on the notice below, not `brief`: this page is where somebody points a
 * camera at a plant they do not recognise, which is precisely the moment the full caution
 * exists for.
 */
export default function ScanPage() {
  return (
    <main id="main" data-restore="v1" data-l2="scan" className="mx-auto max-w-2xl px-4 pt-3 pb-[calc(6.5rem+env(safe-area-inset-bottom))]">
      <PageAtmosphere theme="scan" />
      {/* The header only: the title with room reserved for the fixed trophy and avatar. The longer intro now sits with the notices below the camera. */}
      <h1 className="font-display text-gold-plate min-h-[4.5rem] pr-[6.5rem] text-left text-2xl font-extrabold">Identify a Plant</h1>

      <div className="mt-2">
        <ScanPanel />
      </div>

      <ScanIntroGate>
      <p className="mx-auto mt-6 max-w-sm text-center text-sm leading-relaxed text-violet-100">
        Photograph something growing. The answer is a suggestion to check, not a verdict.
      </p>

      {/*
        ONE safety notice, standard weight, linking to /safety. It carries both questions the two
        old panels answered: the photograph might be wrong, and a right identification does not
        make the ground safe. A scan cannot see either.
      */}
      <div id="scan-safety" className="mt-6 scroll-mt-4">
        <SafetyNotice
          variant="standard"
          context={`An identification from a photograph is a starting point, not proof. ${CONTAMINATION_LABEL}: ${CONTAMINATION_WARNING}`}
        />
      </div>
      </ScanIntroGate>
    </main>
  );
}
