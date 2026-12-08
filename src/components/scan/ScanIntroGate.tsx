'use client';

import { introVisible, useScanStageView } from '@/lib/scan-stage-store';

/** Hides its children once the scan is past the landing view, so later stages are not appended under the intro. */
export function ScanIntroGate({ children }: { children: React.ReactNode }) {
  const view = useScanStageView();
  return <div hidden={!introVisible(view)} data-scan-intro="true">{children}</div>;
}
