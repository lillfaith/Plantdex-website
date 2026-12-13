'use client';

import { track } from '@/lib/analytics';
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
export function StatePicker({ className = '' }: { className?: string }) {
  const { selection, ready, update } = useRegionSelection(useRegionScope());
  return (
    <div className={`relative inline-flex max-w-full ${className}`} data-state-picker>
      <span
        aria-hidden="true"
        className="inline-flex min-h-11 max-w-full items-center gap-1 rounded-full border border-violet-500/60 bg-plum-900/70 px-4 text-base font-bold text-violet-50"
      >
        <span className="truncate">{ready ? stateChipLabel(selection) : '\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0'}</span>
        <span className="text-lg leading-none text-violet-300">&rsaquo;</span>
      </span>
      <select
        aria-label="Choose a state"
        disabled={!ready}
        value={selection.state ?? ''}
        onChange={(event) => {
          const next = event.target.value || null;
          update(() => selectionForState(next));
          track(next ? 'region_selected' : 'region_cleared');
        }}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-default"
      >
        <option disabled value="__label">Choose a state</option>
        <option value="">{ALL_STATES_LABEL}</option>
        {SELECTABLE_STATES.map((state) => (
          <option key={state.code} value={state.code}>
            {state.name}
          </option>
        ))}
      </select>
    </div>
  );
}
