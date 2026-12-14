'use client';

import { track } from '@/lib/analytics';
import { noteManualRegion } from '@/lib/home-area';
import { useRegionScope } from '@/lib/region-scope';
import { useRegionSelection } from '@/lib/region-selection-store';
import { ALL_STATES_LABEL, SELECTABLE_STATES, selectionForState, stateChipLabel } from '@/lib/state-selection';

/**
 * Choose a state. ONE control for Field Quests and World -> Habitats, reading and writing the same stored selection.
 *
 * Picking a state changes what is shown and nothing else: it starts no trail and writes no record. The ecological regions a state lies in are
 * stored alongside it so the habitat view can keep working, and are never shown here. The real control is a native select laid transparently
 * over the visible "Georgia ›" chip, so a tap opens the platform picker and the control keeps its own accessible name.
 */
export function StatePicker({ className = '', variant = 'chip' }: { className?: string; variant?: 'chip' | 'row' }) {
  const scope = useRegionScope();
  const { selection, ready, update } = useRegionSelection(scope);
  const options = (
    <>
      <option disabled value="__label">Choose a state</option>
      <option value="">{ALL_STATES_LABEL}</option>
      {SELECTABLE_STATES.map((state) => (
        <option key={state.code} value={state.code}>
          {state.name}
        </option>
      ))}
    </>
  );
  const onChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const next = event.target.value || null;
    update(() => selectionForState(next));
    // A player's own choice wins over a detected area: it stops being `device` and is never re-detected over.
    noteManualRegion(scope, next, Date.now());
    track(next ? 'region_selected' : 'region_cleared');
  };
  if (variant === 'row') {
    // A settings row: the whole row is the control (a native select laid over it), so the tap target is the full 48px.
    return (
      <div className={`relative flex min-h-12 w-full items-center gap-3 px-1 text-base font-semibold text-violet-50 ${className}`} data-state-picker>
        <span aria-hidden="true">State</span>
        <span aria-hidden="true" className="ml-auto truncate text-violet-200">{ready ? stateChipLabel(selection) : '\u00a0'}</span>
        <span aria-hidden="true" className="text-xl text-violet-300">&rsaquo;</span>
        <select aria-label="Choose a state" disabled={!ready} value={selection.state ?? ''} onChange={onChange} className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-default">
          {options}
        </select>
      </div>
    );
  }
  return (
    <div className={`relative inline-flex max-w-full ${className}`} data-state-picker>
      <span
        aria-hidden="true"
        className="inline-flex min-h-11 max-w-full items-center gap-1 rounded-full border border-violet-500/60 bg-plum-900/70 px-4 text-base font-bold text-violet-50"
      >
        <span className="truncate">{ready ? stateChipLabel(selection) : '\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0'}</span>
        <span className="text-lg leading-none text-violet-300">&rsaquo;</span>
      </span>
      <select aria-label="Choose a state" disabled={!ready} value={selection.state ?? ''} onChange={onChange} className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-default">
        {options}
      </select>
    </div>
  );
}
