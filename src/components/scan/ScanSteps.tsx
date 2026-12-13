import { scanStepsFor } from '@/lib/scan-steps';
import type { ScanStage } from '@/lib/scan-stage';
import './scan-steps.css';

/**
 * A compact progress line for the scan: three steps, driven by the real stage. The identifying step carries an indeterminate bar (there is no
 * percentage to show); under reduced motion it is a still, half-filled bar. Decorative marks are hidden from assistive tech; the list says
 * which step is current in words. It adds no control and changes no behaviour of the capture, consent, retry or result screens.
 */
export function ScanSteps({ stage, overlay = false }: { stage: ScanStage; overlay?: boolean }) {
  const steps = scanStepsFor(stage);
  return (
    <ol className={overlay ? 'scan-steps scan-steps--overlay' : 'scan-steps'} aria-label="Scan progress" data-scan-steps data-stage={stage}>
      {steps.map((step, i) => (
        <li key={step.id} data-step={step.id} data-status={step.status} aria-current={step.status === 'current' ? 'step' : undefined}>
          <span className="scan-steps__mark" aria-hidden="true">
            {step.status === 'done' ? (
              <svg viewBox="0 0 10 10" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square"><polyline points="1.5,5.5 4,8 8.5,2" /></svg>
            ) : (
              i + 1
            )}
          </span>
          <span className="scan-steps__label">
            {step.label}
            <span className="sr-only">{step.status === 'done' ? ', done' : step.status === 'current' ? ', current step' : ''}</span>
          </span>
          {step.indeterminate && <span className="scan-steps__bar" aria-hidden="true" data-indeterminate />}
        </li>
      ))}
    </ol>
  );
}
