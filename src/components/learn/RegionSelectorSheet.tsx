'use client';

import { useRef, type ReactNode } from 'react';
import { compactRegionLabel } from '@/lib/explore-browse';
import { useRegionScope } from '@/lib/region-scope';
import { selectionLabel } from '@/lib/region-selection';
import { useRegionSelection } from '@/lib/region-selection-store';
import { RegionChooser } from './RegionChooser';

/** The Explore control: one line saying what is chosen, opening the chooser in the same bottom sheet the habitat info uses. */
export function RegionSelectorSheet({ compact = false, details }: { compact?: boolean; details?: ReactNode } = {}) {
  const { selection, ready } = useRegionSelection(useRegionScope());
  const dialogRef = useRef<HTMLDialogElement>(null);
  return (
    <>
      {compact ? (
        <button
          type="button"
          onClick={() => dialogRef.current?.showModal()}
          className="hx-chip !flex-row !items-center gap-1.5 !px-3 !py-1 text-sm font-bold max-w-full"
          aria-haspopup="dialog"
          aria-label={ready ? `Region: ${selectionLabel(selection)}. Change` : 'Region'}
          data-region-button
        >
          <span aria-hidden="true" className="text-[0.72rem] font-extrabold tracking-[0.1em] text-violet-200 uppercase">Region</span>
          <span aria-hidden="true">{ready ? compactRegionLabel(selection) : '...'}</span>
          <span aria-hidden="true" className="text-gold-300">&rsaquo;</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => dialogRef.current?.showModal()}
          className="hx-chip mt-3 w-full !flex-row !items-center !justify-between gap-2 px-3 py-1.5 text-left"
          aria-haspopup="dialog"
          data-region-button
        >
          <span className="min-w-0">
            <span className="block text-[0.72rem] font-extrabold tracking-[0.12em] text-violet-200 uppercase">Region</span>
            <span className="block truncate text-sm font-bold">{ready ? selectionLabel(selection) : 'Loading'}</span>
          </span>
          <span className="shrink-0 text-sm font-bold text-gold-300 underline underline-offset-2">Change</span>
        </button>
      )}
      <dialog
        ref={dialogRef}
        aria-label="Choose regions"
        onClick={(e) => { if (e.target === e.currentTarget) dialogRef.current?.close(); }}
        className="hx-sheet"
      >
        <div className="px-5 pt-3 pb-8 text-violet-100">
          <span aria-hidden="true" className="mx-auto mb-3 block h-1.5 w-12 rounded-full bg-violet-400/50" />
          <h3 className="font-display mb-3 text-2xl font-extrabold text-violet-50">Choose regions</h3>
          {ready && <p className="mb-3 text-sm font-semibold text-violet-100" data-region-full>Showing: {selectionLabel(selection)}</p>}
          <RegionChooser idPrefix="explore" />
          {details}
          <button type="button" onClick={() => dialogRef.current?.close()} className="rh-btn mt-4">Done</button>
        </div>
      </dialog>
    </>
  );
}
