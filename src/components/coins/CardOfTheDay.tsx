'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { assetPath } from '@/lib/asset-path';
import { getCatalogueEntry } from '@/lib/catalogue';
import { companionAvailable } from '@/lib/plant-sprites';
import { fetchCardOfTheDay, formatCountdownShort, type CardOfTheDayInfo } from '@/lib/coins';
import { PlantSprite } from '../PlantSprite';
import { CompanionPlaceholder } from '../CompanionPlaceholder';
import { funFactFor } from '@/lib/notifications/fun-facts';
import { PixelCoin } from './PixelCoin';

/** A tiny pixel sparkle (decorative): a tall four-point star with faint diagonal glints, not a plus sign. */
function PixelStar({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 7 7" aria-hidden="true" focusable="false" shapeRendering="crispEdges" className={className} fill="currentColor">
      <rect x="3" y="0" width="1" height="7" />
      <rect x="2" y="3" width="3" height="1" />
      <rect x="1" y="1" width="1" height="1" opacity=".45" />
      <rect x="5" y="1" width="1" height="1" opacity=".45" />
      <rect x="1" y="5" width="1" height="1" opacity=".45" />
      <rect x="5" y="5" width="1" height="1" opacity=".45" />
    </svg>
  );
}

/**
 * Today's featured card, the same for every player (server-picked, fixed 00:00 UTC reset). A real
 * in-app camera sighting of it earns Coins once per day. Renders nothing until the backend answers, so a
 * build without the migration shows no section. The companion plays its gesture ONCE.
 */
/** A tiny pixel leaf (decorative). */
function PixelLeaf({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 7 5" aria-hidden="true" focusable="false" shapeRendering="crispEdges" className={className} fill="currentColor">
      <rect x="0" y="3" width="2" height="1" />
      <rect x="2" y="2" width="2" height="1" />
      <rect x="3" y="1" width="3" height="1" />
      <rect x="5" y="0" width="2" height="1" />
      <rect x="3" y="3" width="2" height="1" opacity=".6" />
      <rect x="4" y="2" width="2" height="1" opacity=".6" />
    </svg>
  );
}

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
  const fact = funFactFor(herb.id);

  return (
    <section
      id="card-of-the-day"
      aria-labelledby="cotd-heading"
      data-testid="card-of-the-day"
      className={`relative overflow-hidden rounded-[var(--radius-card)] border border-gold-400/50 bg-gradient-to-br from-gold-400/25 via-plum-800 to-pink-300/25 p-3 ${className}`}
    >
      <h2 id="cotd-heading" className="text-xs font-extrabold tracking-wide text-gold-400 uppercase">
        Card of the Day
      </h2>
      <div className="mt-2 flex items-center gap-2">
        <Link href={`/herbdex/${herb.id}`} aria-label={`Open ${herb.commonName} card`} className="block w-[4.375rem] shrink-0">
          <Image
            src={assetPath(herb.thumb)}
            alt={`The ${herb.commonName} card`}
            width={400}
            height={560}
            className="card-frame h-auto w-full overflow-hidden rounded-[var(--radius-card)] shadow-card-lift"
          />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="text-base leading-tight font-extrabold text-violet-50">{herb.commonName}</p>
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
          <p className="mt-1 text-xs whitespace-nowrap text-violet-300" data-testid="cotd-countdown">
            New card in {formatCountdownShort(info.resetsAt - now)}
          </p>
        </div>
        <div className="-mr-3 -ml-2 w-[4.75rem] shrink-0" aria-hidden={!companionAvailable(herb.id)}>
          {companionAvailable(herb.id) ? (
            <PlantSprite herbId={herb.id} stage="flowering" fit once alt={`Pixel-art portrait of ${herb.commonName}`} />
          ) : (
            <CompanionPlaceholder className="h-12 w-full" />
          )}
        </div>
      </div>
      {!info.completed && (
        <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-violet-200">
          Photograph it with the in-app camera.
          <Link
            href="/scan"
            className="relative inline-flex h-6 items-center rounded-full bg-violet-500/30 px-2.5 text-[0.6875rem] font-bold before:absolute before:-inset-x-2 before:-inset-y-2.5 before:content-[''] text-violet-100 ring-1 ring-violet-400/60 transition hover:bg-violet-500/40 focus-visible:ring-2 focus-visible:ring-violet-100 focus-visible:outline-none"
          >
            Open the scanner
          </Link>
        </p>
      )}
      {fact && (
        <div data-testid="cotd-fact" className="mt-1.5">
          {/* A hairline with pixel sparkles and a tiny leaf, like a flourish under a printed card's text. */}
          <div aria-hidden="true" className="flex items-center gap-1.5 text-gold-400/70">
            <span className="h-px flex-1 bg-gradient-to-r from-transparent to-gold-400/40" />
            <PixelStar className="h-1.5 w-1.5" />
            <PixelLeaf className="h-1.5 w-2 text-pink-accent/80" />
            <PixelStar className="h-2 w-2" />
            <PixelLeaf className="h-1.5 w-2 -scale-x-100 text-pink-accent/80" />
            <PixelStar className="h-1.5 w-1.5" />
            <span className="h-px flex-1 bg-gradient-to-l from-transparent to-gold-400/40" />
          </div>
          <p className="mt-1 text-[0.6875rem] leading-tight font-bold text-pink-accent">&#10023; A little botanical secret</p>
          <p className="text-[0.6875rem] leading-snug text-gold-300">
            {fact.emoji && <span aria-hidden="true">{fact.emoji} </span>}
            {fact.fact}{' '}
            <a
              href={fact.source.url}
              target="_blank"
              rel="noopener noreferrer"
              title={fact.source.title}
              className="whitespace-nowrap text-pink-accent underline underline-offset-2 hover:text-gold-300"
            >
              Source
            </a>
          </p>
        </div>
      )}
    </section>
  );
}
