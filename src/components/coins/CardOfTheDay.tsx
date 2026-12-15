'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import './cotd.css';
import { assetPath } from '@/lib/asset-path';
import { getCatalogueEntry } from '@/lib/catalogue';
import { companionAvailable } from '@/lib/plant-sprites';
import { fetchCardOfTheDay, formatCountdownShort, type CardOfTheDayInfo } from '@/lib/coins';
import { PlantSprite } from '../PlantSprite';
import { CompanionPlaceholder } from '../CompanionPlaceholder';
import { funFactFor } from '@/lib/notifications/fun-facts';
import { PixelCoin } from './PixelCoin';
import { useHerbdex } from '@/state/HerbdexProvider';

const CELEBRATED_KEY = 'plantdex.cotd-celebrated';
function celebratedToday(day: string): boolean {
  try {
    return window.sessionStorage.getItem(CELEBRATED_KEY) === day;
  } catch {
    return false;
  }
}
function markCelebrated(day: string): void {
  try {
    window.sessionStorage.setItem(CELEBRATED_KEY, day);
  } catch {
    /* a blocked store only means the celebration may play again on the next visit */
  }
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
  return <CotdBox info={info} herb={herb} now={now} className={className} />;
}

/** The box itself. Mounted only once the day's card is known, so its one-time celebration is decided exactly once, when a completed day first appears. */
function CotdBox({ info, herb, now, className }: { info: CardOfTheDayInfo; herb: NonNullable<ReturnType<typeof getCatalogueEntry>>; now: number; className: string }) {
  const { ready, isDiscovered } = useHerbdex();
  const [celebrate] = useState(() => info.completed && !celebratedToday(info.day));
  useEffect(() => {
    if (celebrate) markCelebrated(info.day);
  }, [celebrate, info.day]);
  const fact = funFactFor(herb.id);
  const found = ready && isDiscovered(herb.id);

  return (
    <section
      id="card-of-the-day"
      aria-labelledby="cotd-heading"
      data-testid="card-of-the-day"
      data-completed={info.completed ? 'true' : undefined}
      data-celebrate={celebrate ? 'true' : undefined}
      className={`relative overflow-hidden rounded-[var(--radius-card)] border p-3 ${info.completed ? 'cotd-done' : 'border-violet-400/30 bg-plum-900/70'} ${className}`}
    >
      {info.completed && (
        <>
          <span aria-hidden="true" className="cotd-spark" style={{ left: '2.2rem', top: '1.6rem' }} />
          <span aria-hidden="true" className="cotd-spark" style={{ left: '3rem', top: '2.2rem' }} />
          <span aria-hidden="true" className="cotd-spark" style={{ left: '1.6rem', top: '2.4rem' }} />
        </>
      )}
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="cotd-heading" className={`flex items-center gap-1.5 text-xs font-extrabold tracking-[0.16em] uppercase ${info.completed ? 'text-gold-300' : 'text-violet-300'}`}>
          {info.completed && (
            <span className="cotd-check" data-testid="cotd-check" role="img" aria-label="Completed">
              <svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M2.2 6.4l2.6 2.6 5-5.6" />
              </svg>
            </span>
          )}
          Card of the Day
        </h2>
        <p className="text-[0.72rem] whitespace-nowrap text-violet-300" data-testid="cotd-countdown">
          {info.completed ? 'Next challenge in' : 'New card in'} {formatCountdownShort(info.resetsAt - now)}
        </p>
      </div>
      <div className="mt-2 flex items-center gap-3">
        <Link href={`/herbdex/${herb.id}`} aria-label={`Open ${herb.commonName} card`} className="block w-[3.5rem] shrink-0">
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
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-violet-300" data-testid="cotd-status">
            <span className={`rounded-full border px-2 py-0.5 font-bold ${found ? 'border-gold-400/60 text-gold-300' : 'border-violet-400/50 text-violet-200'}`}>
              {found ? 'Discovered' : 'Undiscovered'}
            </span>
            {info.completed ? (
              <span data-testid="cotd-completed" className="inline-flex flex-wrap items-center gap-x-1.5 font-bold text-gold-300">
                <span>Completed today</span>
                {info.payoutsEnabled && (
                  <span data-testid="cotd-earned" className="inline-flex items-center gap-1.5 text-gold-400">
                    <span aria-hidden="true">&middot;</span>
                    <span>Earned</span>
                    {(info.xpReward ?? 0) > 0 && <span>+{info.xpReward} XP</span>}
                    {info.reward > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <PixelCoin className="h-3.5 w-3.5" /> +{info.reward}
                      </span>
                    )}
                  </span>
                )}
              </span>
            ) : info.payoutsEnabled && (info.reward > 0 || (info.xpReward ?? 0) > 0) ? (
              <span data-testid="cotd-reward" className="inline-flex items-center gap-1.5 font-bold text-gold-400">
                {(info.xpReward ?? 0) > 0 && <span>+{info.xpReward} XP</span>}
                {(info.xpReward ?? 0) > 0 && info.reward > 0 && <span aria-hidden="true">&middot;</span>}
                {info.reward > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <PixelCoin className="h-4 w-4" /> +{info.reward} coins
                  </span>
                )}
              </span>
            ) : null}
          </p>
          {found ? (
            <Link
              href={`/herbdex/${herb.id}`}
              className="relative mt-2 inline-flex h-8 items-center rounded-full border border-violet-300/60 px-3 text-[0.78rem] font-bold text-violet-50 before:absolute before:-inset-x-2 before:-inset-y-2.5 before:content-['']"
            >
              View {herb.commonName}
            </Link>
          ) : !info.completed ? (
            <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-violet-200">
              Photograph it with the in-app camera.
              <Link
                href="/scan"
                className="relative inline-flex h-6 items-center rounded-full bg-violet-500/30 px-2.5 text-[0.72rem] font-bold before:absolute before:-inset-x-2 before:-inset-y-2.5 before:content-[''] text-violet-50"
              >
                Open the scanner
              </Link>
            </p>
          ) : null}
        </div>
        <div className="-mr-2 w-[3.75rem] shrink-0" aria-hidden={!companionAvailable(herb.id)}>
          {companionAvailable(herb.id) ? (
            <PlantSprite herbId={herb.id} stage="flowering" fit once alt={`Pixel-art portrait of ${herb.commonName}`} />
          ) : (
            <CompanionPlaceholder className="h-10 w-full" />
          )}
        </div>
      </div>
      {fact && (
        <div data-testid="cotd-fact" className="mt-2 border-t border-violet-500/25 pt-1.5">
          <p className="text-[0.72rem] leading-snug text-violet-200">
            <span aria-hidden="true" className="text-pink-accent">&#10023; </span>
            {fact.emoji && <span aria-hidden="true">{fact.emoji} </span>}
            A little botanical secret: {fact.fact}{' '}
            <a
              href={fact.source.url}
              target="_blank"
              rel="noopener noreferrer"
              title={fact.source.title}
              className="whitespace-nowrap text-violet-300 underline underline-offset-2 hover:text-violet-50"
            >
              Source
            </a>
          </p>
        </div>
      )}
    </section>
  );
}
