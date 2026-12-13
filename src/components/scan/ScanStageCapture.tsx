'use client';

import type { ReactNode } from 'react';
import { controlsFor, stageFor, type ScanStage } from '@/lib/scan-stage';
import { ObservationPhotos } from './ObservationPhotos';
import type { ObservationPhoto } from '@/lib/scans';

/**
 * CAPTURE AND REVIEW. One component because the photo state must survive the step from one to the
 * other (a remount would drop the held photographs). It shows ONLY the controls of the current
 * stage: while capturing, the camera and nothing that asks for a decision; once the set is ready,
 * one primary button, which reads "Continue" when consent is still to be asked and "Identify"
 * when it is not. Everything that follows (consent, the wait, the answer) is another stage.
 */
export function ScanStageCapture({
  stage,
  photoCount,
  consentNeeded,
  busy,
  outOfScans,
  onPhotos,
  scope,
  onCameraOpen,
  onContinue,
  onIdentify,
  footer,
}: {
  stage: Extract<ScanStage, 'capture' | 'review'>;
  photoCount: number;
  consentNeeded: boolean;
  busy: boolean;
  outOfScans: boolean;
  onPhotos: (photos: ObservationPhoto[]) => void;
  scope: string | null;
  onCameraOpen?: () => void;
  onContinue: () => void;
  onIdentify: () => void;
  /** Attached under the camera panel. */
  footer?: ReactNode;
}) {
  const { primary } = controlsFor(stage, { consentNeeded });
  const showAction = stage === 'review' && (primary === 'continue' || primary === 'identify');
  return (
    <div data-scan-stage={stage} className="space-y-3">
      <ObservationPhotos onChange={onPhotos} disabled={busy || outOfScans} scope={scope} onCameraOpen={onCameraOpen} footer={footer} />
      {showAction && (
        <div data-scan-action-bar="true" className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 -mx-1 rounded-3xl bg-plum-950/85 p-1">
          <button
            type="button"
            disabled={busy || outOfScans}
            data-stage-primary={primary}
            onClick={primary === 'continue' ? onContinue : onIdentify}
            className="arcade-key inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-full holo-fill px-6 text-base font-extrabold tracking-wide text-plum-900 disabled:cursor-not-allowed disabled:opacity-80"
          >
            {outOfScans ? 'Daily limit reached' : primary === 'continue' ? `Continue with ${photoCount} ${photoCount === 1 ? 'photo' : 'photos'}` : 'Identify'}
          </button>
        </div>
      )}
    </div>
  );
}

export { stageFor };
