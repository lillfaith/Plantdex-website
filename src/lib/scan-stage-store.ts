/**
 * The scan stage, published so the page's intro (title, explainer, notices) can step aside once the
 * player is past the landing view. Module-level and unpersisted: nothing here is a record of anything.
 */
import { useSyncExternalStore } from 'react';
import type { ScanStage } from './scan-stage';

export interface ScanStageView {
  readonly stage: ScanStage;
  readonly photoCount: number;
}
let current: ScanStageView = { stage: 'capture', photoCount: 0 };
const listeners = new Set<() => void>();

export function publishScanStage(next: ScanStageView): void {
  if (next.stage === current.stage && next.photoCount === current.photoCount) return;
  current = next;
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export function useScanStageView(): ScanStageView {
  return useSyncExternalStore(subscribe, () => current, () => current);
}
/** The intro is the landing view only: capture stage with nothing held yet. */
export const introVisible = (v: ScanStageView): boolean => v.stage === 'capture' && v.photoCount === 0;
