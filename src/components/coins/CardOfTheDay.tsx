'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { assetPath } from '@/lib/asset-path';
import { getCatalogueEntry } from '@/lib/catalogue';
import { companionAvailable } from '@/lib/plant-sprites';
import { fetchCardOfTheDay, formatCountdown, type CardOfTheDayInfo } from '@/lib/coins';
import { PlantSprite } from '../PlantSprite';
import { CompanionPlaceholder } from '../CompanionPlaceholder';
import { PixelCoin } from './PixelCoin';

/**
 * Today's featured card, the same for every player (server-picked, fixed 00:00 UTC reset). A real
 * in-app camera sighting of it earns Coins once per day. Renders nothing until the backend answers, so a
 * build without the migration shows no section. The companion plays its gesture ONCE.
 */
export function CardOfTheDay({ className = '' }: { className?: string }) {
  const [info, setInfo] = useState<CardOfTheDayInfo | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let live = true;
    void fetchCardOfTheDay().then((r) => live && setInfo(r));
    return () => {
      live = false;
    };
  }, [reload]);

  const resetsAt = info?.resetsAt;
  useEffect(() => {
    if (!resetsAt) return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= resetsAt) {
        clearInterval(id);
        setReload((n) => n + 1);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [resetsAt]);

  const herb = info ? getCatalogueEntry(info.herbId) : undefined;
  if (!info || !herb) return null;

  return (
    <section
      id="card-of-the-day"
      aria-labelledby="cotd-heading"
      data-testid="card-of-the-day"
      className={`relative overflow-hidden rounded-[var(--radius-card)] border border-gold-400/50 bg-gradient-to-br from-gold-400/25 via-plum-800 to-pink-300/25 p-4 ${className}`}
    >
      <h2 id="cotd-heading" className="text-xs font-extrabold tracking-wide text-gold-400 uppercase">
        Card of the Day
      </h2>
      <div className="mt-3 flex items-center gap-4">
        <Link href={`/herbdex/${herb.id}`} aria-label={`Open ${herb.commonName} card`} className="block w-24 shrink-0">
          <Image
            src={assetPath(herb.thumb)}
            alt={`The ${herb.commonName} card`}
            width={400}
            height={560}
            className="card-frame h-auto w-full overflow-hidden rounded-[var(--radius-card)] shadow-card-lift"
          />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="text-lg leading-tight font-extrabold text-violet-50">{herb.commonName}</p>
          <p className="mt-0.5 text-xs text-violet-200">{herb.rarity}</p>
          {info.completed ? (
            <p data-testid="cotd-completed" className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-gold-400">
              <PixelCoin className="h-4 w-4" /> Completed today
            </p>
          ) : info.payoutsEnabled && info.reward > 0 ? (
            <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-extrabold text-gold-400">
              <PixelCoin className="h-5 w-5" /> +{info.reward} coins
            </p>
          ) : (
            <p className="mt-2 text-xs text-violet-300">Coin rewards are coming soon.</p>
          )}
          <p className="mt-1 text-xs text-violet-300" data-testid="cotd-countdown">
            New card in {formatCountdown(info.resetsAt - now)}
          </p>
        </div>
        <div className="w-20 shrink-0" aria-hidden={!companionAvailable(herb.id)}>
          {companionAvailable(herb.id) ? (
            <PlantSprite herbId={herb.id} stage="flowering" fit once alt={`Pixel-art portrait of ${herb.commonName}`} />
          ) : (
            <CompanionPlaceholder className="h-16 w-full" />
          )}
        </div>
      </div>
      {!info.completed && (
        <p className="mt-3 text-xs text-violet-200">
          Photograph it with the in-app camera to earn the day&rsquo;s reward, once a day.{' '}
          <Link href="/scan" className="font-semibold text-violet-100 underline">
            Open the scanner
          </Link>
        </p>
      )}
    </section>
  );
}
