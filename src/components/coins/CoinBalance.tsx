'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/state/AuthProvider';
import { fetchCoinBalance } from '@/lib/coins';
import { PixelCoin } from './PixelCoin';

/** The signed-in player's derived coin balance. Renders nothing signed out or before the backend has coins. */
export function CoinBalance({ className = '' }: { className?: string }) {
  const { user } = useAuth();
  const [balance, setBalance] = useState<number | null>(null);
  const uid = user?.id;
  useEffect(() => {
    let live = true;
    if (!uid) return;
    void fetchCoinBalance().then((b) => live && setBalance(b));
    return () => {
      live = false;
    };
  }, [uid]);
  if (!uid || balance === null) return null;
  return (
    <section aria-label="Coins" data-testid="coin-balance" className={`science-panel flex items-center gap-3 p-4 ${className}`}>
      <PixelCoin className="h-9 w-9" />
      <div>
        <p className="text-xs font-semibold tracking-wide text-violet-300 uppercase">Coins</p>
        <p className="text-xl leading-tight font-extrabold text-gold-400">{balance.toLocaleString()}</p>
      </div>
      <p className="ml-auto max-w-[11rem] text-right text-xs text-violet-300">
        Separate from XP. No cash value.
      </p>
    </section>
  );
}
