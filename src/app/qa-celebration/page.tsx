'use client';
// TEMPORARY QA HARNESS — never committed. Mounts the REAL DiscoveryCelebration in the REAL dialog.
import { useEffect, useRef, useState } from 'react';
import { DiscoveryCelebration } from '@/components/herbdex/DiscoveryCelebration';
import { getCatalogueEntry } from '@/lib/catalogue';

const PRESETS: Record<string, { herb: string; xp: number; base: number; ach: string[] }> = {
  first: { herb: 'taraxacum-officinale', xp: 250, base: 0, ach: ['first-find'] },
  later: { herb: 'plantago-major', xp: 100, base: 300, ach: [] },
  heavy: { herb: 'plantago-major', xp: 100, base: 300, ach: ['first-find', 'first-find'] },
  field: { herb: 'hamamelis-virginiana', xp: 0, base: 600, ach: [] },
};
export default function Page() {
  const ref = useRef<HTMLDialogElement>(null);
  const [preset, setPreset] = useState<string | null>(null);
  useEffect(() => {
    setPreset(new URLSearchParams(window.location.search).get('p') ?? 'first');
  }, []);
  useEffect(() => {
    if (preset) ref.current?.showModal();
  }, [preset]);
  const cfg = preset ? PRESETS[preset] : null;
  const herb = cfg ? getCatalogueEntry(cfg.herb) : null;
  return (
    <main id="main">
      <dialog ref={ref} aria-label="New discovery" className="pd-cel-dialog">
        {cfg && herb && (
          <DiscoveryCelebration
            herb={herb}
            result={{ awarded: true, xpAwarded: cfg.xp, newAchievementIds: preset === 'heavy' ? ['first-find', 'habitat-meadow'] : cfg.ach }}
            xpAfter={cfg.base + cfg.xp}
            onClose={() => ref.current?.close()}
            next={{ href: `/herbdex/${herb.id}`, label: 'Open its card', dismissLabel: 'Keep scanning' }}
          />
        )}
      </dialog>
    </main>
  );
}
