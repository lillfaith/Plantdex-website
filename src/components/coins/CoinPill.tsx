'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/state/AuthProvider';
import { fetchCoinBalance } from '@/lib/coins';
import { PixelCoin } from './PixelCoin';

/**
 * The signed-in player's coin balance as a small pill beside the level, distinct from the XP bar.
 * Renders nothing signed out or before the backend has coins. Coins are separate from XP.
 */
export function CoinPill({ className = '' }: { className?: string }) {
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
    <span
      data-testid="coin-balance"
      title="Coins are separate from XP and have no cash value"
      aria-label={`${balance} coins, separate from XP`}
      className={`inline-flex items-center gap-1 rounded-full bg-plum-950/70 px-2 py-0.5 text-xs font-extrabold text-gold-300 tabular-nums ring-1 ring-gold-400/40 ${className}`}
    >
      <PixelCoin className="h-3.5 w-3.5" />
      {balance.toLocaleString()}
    </span>
  );
}
