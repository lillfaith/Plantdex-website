'use client';

import './garden-notes.css';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { whileAwayMode } from '@/lib/while-away/flag';
import { glyphFor } from '@/lib/while-away/glyph';
import { agoLabel, noteModes, onePerPlant, placeBubble, seedRevealed } from '@/lib/garden-notes';
import { stageCaption } from '@/lib/while-away/stage-evidence';
import { Glyph } from '../while-away/WhileAwayPanel';
import { useAwayFeed } from '../while-away/useAwayFeed';

/** One plant on the scene: where its feet stand (scene px) and its sprite's measured size and ink box. */
export interface NotePlant {
  herbId: string;
  foot: [number, number];
  frameWidth: number;
  frameHeight: number;
  inkTop: number;
  inkBottom: number;
}

const PREVIEW_W = 218;
const OPEN_W = 248;
const SPRITE_PER_CQW = 0.2051;
const MIN_BOX = 44;

function Chevron({ up }: { up: boolean }) {
  return (
    <svg className="gn-chevron" viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={up ? 'M2.5 7.5L6 4l3.5 3.5' : 'M2.5 4.5L6 8l3.5-3.5'} />
    </svg>
  );
}

/**
 * Notification bubbles over the Garden's sprites, built on the existing "While you were away" notes: same ids, freshness and read state as the Home panel. Renders nothing while the
 * feature is off. The layer takes no taps itself, so every sprite keeps its own tap.
 */
export function GardenNotes(props: { plants: NotePlant[]; sceneW: number; }) {
  const mode = whileAwayMode();
  if (mode === 'off') return null;
  return <NotesLayer mode={mode} {...props} />;
}

function NotesLayer({ mode, plants, sceneW }: { mode: Exclude<ReturnType<typeof whileAwayMode>, 'off'>; plants: NotePlant[]; sceneW: number; }) {
  const { view, markRead, now } = useAwayFeed(mode);
  const carried = view?.carried ?? false;
  const layerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<readonly string[]>([]);

  useEffect(() => {
    const el = layerRef.current;
    if (!el) return;
    const measure = () => setWidth(el.getBoundingClientRect().width);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const onScene = new Set(plants.map((p) => p.herbId));
  const rows = onePerPlant((view?.rows ?? []).filter((row) => onScene.has(row.herbId)));
  const read = view?.read ?? [];

  // The visit's first preview is the newest unread note; it is chosen once and then kept.
  const seeded = seedRevealed(rows, read, revealed);
  if (seeded !== revealed) setRevealed(seeded); // adjusting state during render, the supported pattern for state derived from the feed

  const modes = noteModes(rows, read, seeded, openId);

  const open = (id: string) => {
    setOpenId(id);
    setRevealed((held) => (held.includes(id) ? held : [...held, id]));
    markRead(id);
  };

  return (
    <div ref={layerRef} className="gn-layer" data-garden-notes="true">
      {width > 0 &&
        rows.map((row) => {
          const mode = modes.get(row.id);
          const plant = plants.find((p) => p.herbId === row.herbId);
          if (!mode || !plant) return null;
          const k = width / sceneW;
          const x = plant.foot[0] * k;
          const footY = plant.foot[1] * k;
          const boxH = Math.max(MIN_BOX, plant.frameHeight * SPRITE_PER_CQW * (width / 100));
          const inkTopY = footY - (plant.inkBottom - plant.inkTop) * boxH;
          const isOpen = mode === 'open';
          const bubbleW = isOpen ? OPEN_W : mode === 'preview' ? PREVIEW_W : MIN_BOX;
          const h = isOpen ? 150 : mode === 'preview' ? 44 : MIN_BOX;
          const place = placeBubble(x, bubbleW, width, inkTopY, h + 8);
          const glyph = glyphFor(row.trigger);
          const label = `${row.commonName}: ${row.headline}`;
          const w = Math.min(bubbleW, width - 16);
          const bubbleStyle = { left: place.left - x, width: w };
          // The anchor sits at the sprite's ink top (above) or its feet (below); the bubble grows away from the sprite.
          const anchorY = place.below ? footY : inkTopY;
          return (
            <div key={row.id} className="gn-item" data-note-for={row.herbId} data-note-mode={mode} style={{ left: x, top: anchorY }}>
              {mode === 'marker' ? (
                <button
                  type="button"
                  className="gn-marker"
                  aria-label={`${read.includes(row.id) ? 'Note' : 'New note'} from ${row.commonName}. Open.`}
                  style={{ left: -22, top: place.below ? 4 : -48 }}
                  onClick={() => open(row.id)}
                >
                  <span className="gn-envelope" aria-hidden="true">{!read.includes(row.id) && <span className="gn-dot" />}</span>
                </button>
              ) : (
                <div
                  className="gn-bubble"
                  data-side={place.below ? 'below' : 'above'}
                  style={{ ...bubbleStyle, ...(place.below ? { top: 6 } : { bottom: 6 }) }}
                >
                  {isOpen ? (
                    <div className="gn-open" role="group" aria-label={`Note from ${row.commonName}`}>
                      <div className="gn-open__head">
                        <span className="gn-open__name">
                          {carried && <span className="gn-open__kicker">Last Garden note</span>}
                          {row.commonName}
                        </span>
                        {now !== null && <span className="gn-age" data-note-age="true">{agoLabel(row.at, now)}</span>}
                        <button type="button" className="gn-open__collapse" aria-label="Collapse note" aria-expanded="true" onClick={() => setOpenId(null)}>
                          <Chevron up />
                        </button>
                      </div>
                      <p className="gn-open__note">{row.note}</p>
                      {now !== null && row.stageBasis !== 'fixture' && row.stageBasis !== 'season' && stageCaption(row.stageBasis, row.stageObservedAt, now, row.calendarCaption) && (
                        <p className="gn-open__basis" data-stage-basis={row.stageBasis}>{stageCaption(row.stageBasis, row.stageObservedAt, now, row.calendarCaption)}</p>
                      )}
                      <Link href={`/herbdex/${row.herbId}`} className="gn-open__link">View plant →</Link>
                      <span aria-hidden="true" className="gn-tail" style={{ left: place.tail }} />
                    </div>
                  ) : (
                    <button type="button" className="gn-preview" aria-label={label} aria-expanded="false" onClick={() => open(row.id)}>
                      <span className="gn-pill">
                        {glyph && <Glyph kind={glyph} tone="text-[#4a215c]" />}
                        <span className="gn-title">{row.headline}</span>
                        {now !== null && <span className="gn-age" data-note-age="true">{agoLabel(row.at, now)}</span>}
                        <Chevron up={false} />
                        <span aria-hidden="true" className="gn-tail" style={{ left: place.tail }} />
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
    </div>
  );
}
