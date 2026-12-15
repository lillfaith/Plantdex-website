/**
 * The Field Quests page as data: the state being browsed, whether that state has a trail, how the trail stands, and the plants recorded
 * in the state. Pure; the page draws it and this writes nothing.
 *
 * BROWSING AND STARTING ARE SEPARATE FACTS. `stateCode` is only what the player is looking at. `started` is the list of trails they pressed
 * Start on. A state without a trail has no trail section at all, and a state WITH one shows a Start button until it is pressed.
 */
import { getCatalogueEntry } from './catalogue';
import { MAP_ORDER, questScanHref, stepAnchor, TRAIL_PATH, activeQuest, type ActiveQuest, type StopStatus } from './quest-entry';
import { trailProgress } from './region-quest';
import { stateByCode } from './species-regions';
import { trailForState } from './state-selection';

type Habitat = (typeof MAP_ORDER)[number];

export interface TrailView {
  name: string;
  state: 'notStarted' | 'active' | 'complete';
  done: number;
  total: number;
  stops: readonly { habitat: Habitat; label: string; status: StopStatus; href: string; ariaLabel: string }[];
  /** The one action under the circles. `href: null` means "start the trail": a button, not a link. */
  cta: { label: string; href: string | null };
  /** The stop the quest recommends. Browsing never changes it. */
  recommended: Habitat | null;
  trailId: string;
}

export interface FieldQuestsView {
  stateCode: string | null;
  stateName: string | null;
  /** Null when the browsed state has no trail. */
  trail: TrailView | null;
  /** A trail already in progress while the browsed state is one without it: a way back, never a hidden loss. */
  resume: ActiveQuest | null;
  /** Up to two plants recorded in the state, from the recommended stop first, ones not yet found first. */
  plants: readonly { herbId: string; commonName: string; cardHref: string; found: boolean }[];
}

const STATUS_WORDS: Record<StopStatus, string> = { done: 'complete', current: 'current stop', open: 'not yet found' };
const isHabitat = (value: string): value is Habitat => (MAP_ORDER as readonly string[]).includes(value);

export function fieldQuestsView(input: {
  stateCode: string | null | undefined;
  started: readonly string[];
  discoveries: Readonly<Record<string, unknown>>;
}): FieldQuestsView {
  const state = stateByCode(input.stateCode);
  const def = trailForState(state?.code);
  const startedHere = Boolean(def && input.started.includes(def.trailId));
  const progress = def && startedHere ? trailProgress(input.discoveries, def.trailId) : null;
  const base = def ? trailProgress({}, def.trailId) : null;
  let trail: TrailView | null = null;
  let recommended: Habitat | null = null;
  if (def && base) {
    const live = new Map((progress?.steps ?? []).map((step) => [step.habitat, step]));
    const open = progress?.steps.find((step) => !step.done);
    recommended = open && isHabitat(open.habitat) ? open.habitat : null;
    const stops = MAP_ORDER.map((habitat) => {
      const label = base.steps.find((step) => step.habitat === habitat)?.label ?? habitat;
      const status: StopStatus = startedHere && live.get(habitat)?.done ? 'done' : habitat === recommended ? 'current' : 'open';
      return { habitat, label, status, href: `${TRAIL_PATH}#${stepAnchor(habitat)}`, ariaLabel: `${label}, ${STATUS_WORDS[status]}` };
    });
    const complete = startedHere && Boolean(progress?.complete);
    const tState: TrailView['state'] = !startedHere ? 'notStarted' : complete ? 'complete' : 'active';
    const openLabel = stops.find((stop) => stop.habitat === recommended)?.label ?? 'plant';
    trail = {
      name: def.name,
      trailId: def.trailId,
      state: tState,
      done: stops.filter((stop) => stop.status === 'done').length,
      total: stops.length,
      stops,
      recommended,
      cta: tState === 'notStarted'
        ? { label: `Start ${def.name}`, href: null }
        : tState === 'complete'
          ? { label: 'View completed trail', href: TRAIL_PATH }
          : { label: `Find a ${openLabel} plant`, href: questScanHref(recommended, def.trailId) },
    };
  }
  // A trail in progress while the browsed state has none (or another one): a way back. The most recently started unfinished trail.
  const resume = !trail
    ? ([...input.started].reverse().map((id) => activeQuest({ regionId: id, discoveries: input.discoveries, enabled: true })).find(Boolean) ?? null)
    : null;

  // Plants recorded in the state (its own records, the confirmed ones), the recommended stop's first when this state's trail is under way.
  let plants: FieldQuestsView['plants'] = [];
  if (state) {
    const preferred = new Set(recommended && progress ? (progress.steps.find((step) => step.habitat === recommended)?.tiles ?? []).map((t) => t.herbId) : []);
    const records = state.confirmed.filter((id) => getCatalogueEntry(id));
    const ordered = [...records.filter((id) => preferred.has(id)), ...records.filter((id) => !preferred.has(id))];
    const pending = ordered.filter((id) => !(id in input.discoveries));
    const pick = (pending.length > 0 ? pending : ordered).slice(0, 2);
    plants = pick.map((id) => ({ herbId: id, commonName: getCatalogueEntry(id)!.commonName, cardHref: `/herbdex/${id}`, found: id in input.discoveries }));
  }
  return { stateCode: state?.code ?? null, stateName: state?.name ?? null, trail, resume, plants };
}
