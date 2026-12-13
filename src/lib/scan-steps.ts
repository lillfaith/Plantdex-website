/**
 * THE THREE STEPS A PLAYER SEES, derived from the stage the scan is ACTUALLY in (`scan-stage.ts`), never from a timer.
 *
 *   Take a photo -> Identifying -> Review match
 *
 * Capture, review and consent are all "still getting the photo ready", so they share the first step. Results is the review step. Once a
 * find is confirmed all three are done. Only the identifying step is indeterminate: the provider call reports no percentage, so none is shown.
 */
import type { ScanStage } from './scan-stage';

export const SCAN_STEPS = [
  { id: 'photo', label: 'Take a photo' },
  { id: 'identify', label: 'Identifying' },
  { id: 'review', label: 'Review match' },
] as const;

export type ScanStepId = (typeof SCAN_STEPS)[number]['id'];
export type ScanStepStatus = 'done' | 'current' | 'upcoming';

export function scanStepsFor(stage: ScanStage): readonly { id: ScanStepId; label: string; status: ScanStepStatus; indeterminate: boolean }[] {
  const current = stage === 'identifying' ? 1 : stage === 'results' ? 2 : stage === 'confirm' ? 3 : 0;
  return SCAN_STEPS.map((step, i) => ({
    ...step,
    status: i < current ? 'done' : i === current ? 'current' : 'upcoming',
    indeterminate: step.id === 'identify' && stage === 'identifying',
  }));
}
