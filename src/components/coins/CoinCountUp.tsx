'use client';

import { useEffect, useState } from 'react';
import { PixelCoin } from './PixelCoin';

/** "+50 coins" counting up once, in under a second. Reduced motion shows the final number at once. */
export function CoinCountUp({ amount }: { amount: number }) {
  const reduce = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [shown, setShown] = useState(() => (reduce() ? amount : 0));
  useEffect(() => {
    if (reduce()) return;
    const start = performance.now();
    const DURATION = 900;
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / DURATION);
      setShown(Math.round(amount * t));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [amount]);
  return (
    <p
      role="status"
      data-testid="coin-countup"
      className="mt-3 inline-flex items-center gap-2 rounded-full bg-plum-800 px-4 py-2 text-sm font-extrabold text-gold-400"
    >
      <PixelCoin className="h-5 w-5" />
      <span aria-label={`${amount} coins earned`}>+{shown} coins</span>
      <span className="font-semibold text-violet-200">Card of the Day</span>
    </p>
  );
}
