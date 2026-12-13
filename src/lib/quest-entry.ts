/**
 * THE QUEST ENTRY: what Home, Explore and Scan need to know about the player's active quest, and nothing else.
 *
 * Pure. It reads the discoveries it is handed and the existing `trailProgress`, and it imports no store, reducer or
 * progression module, so it cannot award, record or change anything. A quest here is a lens over discoveries, exactly as
 * `region-quest.ts` says; this module only names the next step and builds the links in and out of Scan.
 *
 * THE ORIGIN IS DISPLAY-ONLY. `?quest=georgia-trail&from=woodland` tells Scan which link to show after a result. It never
 * reaches the identify request, the capture receipt or any eligibility check, for the reason `return-to.ts` gives about its own
 * target: a hint that could bias the identifier would be a way to steer a result. `quest-entry.test.ts` reads ScanPanel and
 * fails if the origin is passed to anything but the back link.
 */
import { HABITATS } from './habitat';
import { GEORGIA_TRAIL_ID, georgiaQuestPreviewEnabled, trailProgress, type TrailProgress } from './region-quest';

type HabitatId = (typeof HABITATS)[number];

export const QUEST_PARAM = 'quest';
export const FROM_PARAM = 'from';
export const GEORGIA_QUEST_SLUG = 'georgia-trail';
export const TRAIL_PATH = '/quests/habitats/';
export const QUEST_BOARD_PATH = '/quests/';

export interface ActiveQuest {
  questId: typeof GEORGIA_TRAIL_ID;
  name: string;
  done: number;
  total: number;
  /** "Georgia trail · 3/5" */
  chipLabel: string;
  /** "Resume Georgia Habitat Trail, 3 of 5 habitats" */
  ariaLabel: string;
  /** The first habitat group still open, which is the one next action. */
  next: { habitat: HabitatId; label: string; action: string; scanHref: string } | null;
  trailHref: string;
  /** The five trail stops, in trail order, with which are complete. */
  steps: readonly { habitat: HabitatId; label: string; done: boolean }[];
  /** The trail, at the next open stop. */
  resumeHref: string;
}

const isHabitat = (value: unknown): value is HabitatId => (HABITATS as readonly string[]).includes(value as string);

/** Scan, opened from the trail. With a habitat, the way back lands on that habitat's section. */
export function questScanHref(habitat?: string | null): string {
  return `/scan/?${QUEST_PARAM}=${GEORGIA_QUEST_SLUG}${isHabitat(habitat) ? `&${FROM_PARAM}=${habitat}` : ''}`;
}

export interface QuestOrigin {
  questId: typeof GEORGIA_TRAIL_ID;
  habitat: HabitatId | null;
}

/** Read the origin from a query string. Anything unrecognised, or the preview gate shut, is "not from a quest". */
export function parseQuestOrigin(search: string, enabled: boolean = georgiaQuestPreviewEnabled()): QuestOrigin | null {
  if (!enabled) return null;
  const params = new URLSearchParams(search);
  if (params.get(QUEST_PARAM) !== GEORGIA_QUEST_SLUG) return null;
  const from = params.get(FROM_PARAM);
  return { questId: GEORGIA_TRAIL_ID, habitat: isHabitat(from) ? from : null };
}

/** Back to the trail, at the habitat section the player left from when there is one. */
export function backToTrailHref(origin: QuestOrigin): string {
  return origin.habitat ? `${TRAIL_PATH}#step-${origin.habitat}` : TRAIL_PATH;
}

export function stepAnchor(habitat: string): string {
  return `step-${habitat}`;
}

/**
 * The player's active, resumable quest, or null.
 *
 * Active means: the preview gate is open, the player has chosen Georgia (which is what "Start the Georgia trail" does), and
 * the trail is not complete. A finished trail is not resumable, so it offers no entry.
 */
export function activeQuest(input: {
  regionId: string | null | undefined;
  discoveries: Readonly<Record<string, unknown>>;
  enabled?: boolean;
}): ActiveQuest | null {
  const enabled = input.enabled ?? georgiaQuestPreviewEnabled();
  if (!enabled || input.regionId !== 'us-ga') return null;
  const progress = trailProgress(input.discoveries, 'us-ga');
  if (!progress || progress.complete) return null;
  const open = progress.steps.find((step) => !step.done);
  const habitat = open && isHabitat(open.habitat) ? open.habitat : null;
  return {
    questId: GEORGIA_TRAIL_ID,
    name: 'Georgia Habitat Trail',
    done: progress.done,
    total: progress.total,
    chipLabel: `Georgia trail · ${progress.done}/${progress.total}`,
    ariaLabel: `Resume Georgia Habitat Trail, ${progress.done} of ${progress.total} habitats`,
    next: open && habitat ? { habitat, label: open.label, action: `Find a ${open.label} plant`, scanHref: questScanHref(habitat) } : null,
    steps: progress.steps.filter((step) => isHabitat(step.habitat)).map((step) => ({ habitat: step.habitat as HabitatId, label: step.label, done: step.done })),
    trailHref: TRAIL_PATH,
    resumeHref: open && habitat ? `${TRAIL_PATH}#${stepAnchor(habitat)}` : TRAIL_PATH,
  };
}

export interface QuestAdvance {
  /** Always set when advanced: one honest sentence about what moved. */
  line: string;
}

function stepsById(progress: TrailProgress) {
  return new Map(progress.steps.map((step) => [step.habitat, step]));
}

/**
 * Did this find move the trail? Compares the trail with and without the herb, so it is true only when the card is new to the
 * trail. A repeat, a plant outside the Georgia survey, and a Field Card all return null, and the screen then shows no progress.
 */
export function questAdvance(discoveriesAfter: Readonly<Record<string, unknown>>, herbId: string): QuestAdvance | null {
  if (!(herbId in discoveriesAfter)) return null;
  const { [herbId]: _omitted, ...rest } = discoveriesAfter;
  void _omitted;
  const before = trailProgress(rest, 'us-ga');
  const after = trailProgress(discoveriesAfter, 'us-ga');
  if (!before || !after) return null;
  const was = stepsById(before);
  const newlyDone: string[] = [];
  const moved: { label: string; collected: number; of: number }[] = [];
  for (const step of after.steps) {
    const prior = was.get(step.habitat);
    if (!prior) continue;
    if (step.done && !prior.done) newlyDone.push(step.label);
    if (step.collected > prior.collected) moved.push({ label: step.label, collected: step.collected, of: step.tiles.length });
  }
  if (newlyDone.length > 0) {
    return { line: `${newlyDone.join(' and ')} done · ${after.done} of ${after.total} habitats` };
  }
  if (moved.length > 0) {
    const first = moved[0]!;
    return { line: `${first.label}: ${first.collected} of ${first.of} collected` };
  }
  return null;
}

export interface TrailStopsForPlant {
  /** Trail stops this plant counts toward (a plant listed in two habitats counts for both). */
  stops: readonly { habitat: HabitatId; label: string; done: boolean; href: string }[];
}

/**
 * Which trail stops a plant belongs to, for the plant profile's "related goal" line. Pure; null when the gate is shut or the plant is not
 * one of the survey's required plants. Completion is the same derived fact the trail shows: a stop is done when any of its plants is collected.
 */
export function trailStopsForPlant(
  herbId: string,
  discoveries: Readonly<Record<string, unknown>>,
  enabled: boolean = georgiaQuestPreviewEnabled(),
): TrailStopsForPlant | null {
  if (!enabled) return null;
  const progress = trailProgress(discoveries, 'us-ga');
  if (!progress) return null;
  const stops = progress.steps
    .filter((step) => isHabitat(step.habitat) && step.tiles.some((tile) => tile.herbId === herbId))
    .map((step) => ({ habitat: step.habitat as HabitatId, label: step.label, done: step.done, href: `${TRAIL_PATH}#${stepAnchor(step.habitat)}` }));
  return stops.length > 0 ? { stops } : null;
}

// ---------------------------------------------------------------------------------------------------------------------
// FIELD QUESTS PAGE (the illustrated trail map). Pure view model; the page draws it and writes nothing.

/** The order the five circles read in under the map. The trail's own order (which stop is recommended next) is `trailProgress`'s. */
export const MAP_ORDER = ['woodland', 'wetland', 'meadow', 'wayside', 'garden'] as const;

export type StopStatus = 'done' | 'current' | 'open';

export interface FieldQuestsView {
  /** Not started: Georgia is not the chosen region, so nothing is stamped and no stop is recommended. */
  state: 'notStarted' | 'active' | 'complete';
  done: number;
  total: number;
  stops: readonly { habitat: HabitatId; label: string; status: StopStatus; href: string; ariaLabel: string }[];
  /** The one action under the circles. `href: null` means "start the trail" (choose Georgia), which is a button, not a link. */
  cta: { label: string; href: string | null };
  /** Up to two plants recorded in Georgia, from the recommended stop first. */
  plants: readonly { herbId: string; commonName: string; cardHref: string; found: boolean }[];
  /** The stop the quest recommends. Browsing another stop never changes this. */
  recommended: HabitatId | null;
}

const STATUS_WORDS: Record<StopStatus, string> = { done: 'complete', current: 'current stop', open: 'not yet found' };

export function fieldQuestsView(input: { regionId: string | null | undefined; discoveries: Readonly<Record<string, unknown>> }): FieldQuestsView {
  const chosen = input.regionId === 'us-ga';
  const progress = trailProgress(chosen ? input.discoveries : {}, 'us-ga');
  const total = progress?.total ?? MAP_ORDER.length;
  const open = chosen ? progress?.steps.find((step) => !step.done) : undefined;
  const recommended = open && isHabitat(open.habitat) ? open.habitat : null;
  const byId = new Map((progress?.steps ?? []).map((step) => [step.habitat, step]));
  const stops = MAP_ORDER.map((habitat) => {
    const step = byId.get(habitat);
    const label = step?.label ?? habitat.charAt(0).toUpperCase() + habitat.slice(1);
    const status: StopStatus = chosen && step?.done ? 'done' : habitat === recommended ? 'current' : 'open';
    return { habitat, label, status, href: `${TRAIL_PATH}#${stepAnchor(habitat)}`, ariaLabel: `${label}, ${STATUS_WORDS[status]}` };
  });
  const done = stops.filter((stop) => stop.status === 'done').length;
  const complete = chosen && Boolean(progress?.complete);
  const state: FieldQuestsView['state'] = !chosen ? 'notStarted' : complete ? 'complete' : 'active';
  const cta = state === 'notStarted'
    ? { label: 'Start Georgia Habitat Trail', href: null }
    : state === 'complete'
      ? { label: 'View completed trail', href: TRAIL_PATH }
      : { label: `Find a ${open?.label ?? 'plant'} plant`, href: questScanHref(recommended) };
  // Plants: the recommended stop's not-yet-found species first, then any other open stop's, then (when nothing is open) the first found.
  const ordered = [
    ...(recommended ? (byId.get(recommended)?.tiles ?? []) : []),
    ...(progress?.steps ?? []).filter((step) => step.habitat !== recommended).flatMap((step) => step.tiles),
  ];
  const seen = new Set<string>();
  const unique = ordered.filter((tile) => (seen.has(tile.herbId) ? false : (seen.add(tile.herbId), true)));
  const open1 = unique.filter((tile) => !tile.collected);
  const plants = (open1.length > 0 ? open1 : unique).slice(0, 2).map((tile) => ({ herbId: tile.herbId, commonName: tile.commonName, cardHref: tile.cardHref, found: tile.collected }));
  return { state, done, total, stops, cta, plants, recommended };
}
