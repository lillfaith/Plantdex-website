'use client';
// DEV-ONLY preview harness. Copied to src/app/ff-preview/page.tsx by shoot.sh while capturing; never committed there.
import { useEffect, useRef } from 'react';
import { DiscoveryCelebration } from '@/components/herbdex/DiscoveryCelebration';
import { getCatalogueEntry } from '@/lib/catalogue';

export default function Page() {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const herb = getCatalogueEntry('taraxacum-officinale');
  if (!herb) return null;
  return (
    <main>
      <dialog ref={ref} className="panel m-auto max-h-[90dvh] w-[min(24rem,calc(100vw-2rem))] overflow-y-auto p-5 text-violet-100 backdrop:bg-plum-950/92">
        <DiscoveryCelebration herb={herb} result={{ awarded: true, xpAwarded: 20, newAchievementIds: ['first-find'] }} xpAfter={20} onClose={() => ref.current?.close()} next={{ href: `/herbdex/${herb.id}`, label: 'Open its card', dismissLabel: 'Keep scanning' }} />
      </dialog>
    </main>
  );
}
