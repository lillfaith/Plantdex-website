import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { STAGES } from './scan-stage';
import { scanStepsFor } from './scan-steps';

const status = (stage: (typeof STAGES)[number]) => scanStepsFor(stage).map((s) => s.status);

describe('scan steps follow the real stage', () => {
  it('getting the photo ready (capture, review, consent) is step one', () => {
    for (const stage of ['capture', 'review', 'consent'] as const) expect(status(stage)).toEqual(['current', 'upcoming', 'upcoming']);
  });
  it('identifying is step two, and only that step is indeterminate', () => {
    expect(status('identifying')).toEqual(['done', 'current', 'upcoming']);
    expect(scanStepsFor('identifying').map((s) => s.indeterminate)).toEqual([false, true, false]);
    for (const stage of STAGES.filter((s) => s !== 'identifying')) expect(scanStepsFor(stage).some((s) => s.indeterminate)).toBe(false);
  });
  it('results is the review step; a confirmed find finishes all three', () => {
    expect(status('results')).toEqual(['done', 'done', 'current']);
    expect(status('confirm')).toEqual(['done', 'done', 'done']);
  });
  it('is the three words the player sees, driven by `stageFor` in the panel and by nothing timed', () => {
    expect(scanStepsFor('capture').map((s) => s.label)).toEqual(['Take a photo', 'Identifying', 'Review match']);
    const panel = readFileSync(join(process.cwd(), 'src/components/scan/ScanPanel.tsx'), 'utf8');
    expect(panel).toMatch(/<ScanSteps stage=\{scanStage\} \/>/);
    expect(readFileSync(join(process.cwd(), 'src/components/scan/ScanSteps.tsx'), 'utf8')).not.toMatch(/setTimeout|setInterval|Date\.now/);
  });
  it('the only animation is inside the no-preference media query', () => {
    const css = readFileSync(join(process.cwd(), 'src/components/scan/scan-steps.css'), 'utf8');
    const outside = css.replace(/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\n\}\n/, '');
    expect(outside).not.toMatch(/animation\s*:/);
  });
});
