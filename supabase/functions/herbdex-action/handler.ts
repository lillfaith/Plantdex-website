import { reconcileMastery, reconcileResearch } from '../_shared/herbdex/herbdex-reducer.ts';
import {
  buildWorld,
  DAILY_BOARD_SIZE,
  pickDailyTasks,
  researchTaskById,
  RESEARCH_RETIRED,
  STANDING_TASKS,
} from '../_shared/herbdex/research.ts';
import type { ResearchTask } from '../_shared/herbdex/research.ts';
import type { HerbdexState } from '../_shared/herbdex/types.ts';

/**
 * The request logic of `herbdex-action`, with every effect injected so vitest can run it with
 * fakes (`src/lib/herbdex-action-handler.test.ts`). `index.ts` is the thin Deno entrypoint that
 * wires it to Supabase. Imports only `_shared`, never `npm:` or `Deno`.
 *
 * DAILY RESEARCH IS SERVER-AUTHORITATIVE. The request body is never read for task ids: a daily
 * pays only if the server recorded an offer for this account (`research_daily_offers`, written by
 * `record_daily_offers` from this account's own server-read world), the task qualifies from the
 * server's own reads, and `complete_daily_research` accepts it (offered, once, within the per-UTC-
 * day cap). Every one of those is also enforced in the database, for every writer.
 */

export type DailyPayResult = 'ok' | 'already' | 'not_offered' | 'daily_cap_reached';

export interface OfferRow {
  task_id: string;
  board_day: string;
}

export interface LoadedAccount {
  state: HerbdexState;
  sightingCounts: Record<string, number>;
  offers: OfferRow[];
}

export interface HandlerDeps {
  load(): Promise<LoadedAccount>;
  /** `record_daily_offers`: the database decides the day and the size; returns its open list. */
  recordOffers(taskIds: string[]): Promise<{ boardDay: string; open: string[] }>;
  /** `complete_daily_research`. */
  payDaily(taskId: string): Promise<DailyPayResult>;
  saveMastered(ids: string[], at: string): Promise<boolean>;
  saveStandingResearch(ids: string[], at: string): Promise<boolean>;
  saveAchievements(ids: string[], at: string): Promise<boolean>;
  /** False when a derived write is needed and impossible (no service credential). */
  canWriteDerived(needsDerivedWrite: boolean): boolean;
  now(): Date;
}

export interface HandlerResult {
  status: number;
  body: Record<string, unknown>;
}

/** Server UTC day key, `YYYY-MM-DD`. Used to seed `pickDailyTasks`; the DATABASE decides the real board day. */
export function utcDayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

const FAILED: HandlerResult = {
  status: 500,
  body: { error: 'Progress could not be recorded. Please try again later.' },
};

export async function handleReconcile(deps: HandlerDeps): Promise<HandlerResult> {
  let loaded: LoadedAccount;
  try {
    loaded = await deps.load();
  } catch (cause) {
    return { status: 500, body: { error: `Failed to load progress: ${(cause as Error).message}` } };
  }
  const { state, sightingCounts, offers } = loaded;
  const world = buildWorld(state, sightingCounts);
  const at = deps.now().toISOString();
  const today = utcDayKey(deps.now());

  // ── Offers: the server decides, from its own world. ──────────────────────────
  const openOf = (rows: OfferRow[]) => rows.filter((o) => !state.research[o.task_id]).map((o) => o.task_id);
  let open = openOf(offers);
  let boardDay = today;
  const offeredToday = offers.some((o) => o.board_day === today);
  const newlyOffered = new Set<string>();
  // Retired research offers nothing new: no daily is recorded for anyone.
  if (!RESEARCH_RETIRED && !offeredToday && open.length < DAILY_BOARD_SIZE) {
    const exclude = new Set<string>([...offers.map((o) => o.task_id), ...Object.keys(state.research)]);
    const picks = pickDailyTasks(world, today, exclude, DAILY_BOARD_SIZE - open.length).map((t) => t.id);
    if (picks.length > 0) {
      try {
        const recorded = await deps.recordOffers(picks);
        boardDay = recorded.boardDay;
        for (const id of recorded.open) if (!open.includes(id)) newlyOffered.add(id);
        open = [...new Set([...open, ...recorded.open])];
      } catch {
        return FAILED; // nothing has been paid yet; a retry is safe
      }
    }
  }

  // ── Research: standing tasks + this account's OPEN server offers. Nothing else. ──
  const offeredTasks = open
    .map((id) => researchTaskById(id))
    .filter((task): task is ResearchTask => task !== undefined && task.kind === 'daily');
  const masteryOutcome = reconcileMastery(state, sightingCounts);
  let researchOutcome = reconcileResearch(masteryOutcome.state, world, [...STANDING_TASKS, ...offeredTasks], at);

  const standingIds = researchOutcome.completedIds.filter((id) => !id.startsWith('daily:'));
  const dailyIds = researchOutcome.completedIds.filter((id) => id.startsWith('daily:'));

  const needsDerivedWrite = masteryOutcome.masteredIds.length > 0 || researchOutcome.completedIds.length > 0;
  if (!deps.canWriteDerived(needsDerivedWrite)) return FAILED;

  const paid: string[] = [];
  for (const id of dailyIds) {
    let result: DailyPayResult;
    try {
      result = await deps.payDaily(id);
    } catch {
      return FAILED;
    }
    if (result === 'ok') paid.push(id);
  }
  if (paid.length !== dailyIds.length) {
    // A refused or already-recorded daily must not feed achievements as though it had just paid.
    const paidTasks = paid.map((id) => researchTaskById(id)).filter((t): t is ResearchTask => t !== undefined);
    researchOutcome = reconcileResearch(masteryOutcome.state, world, [...STANDING_TASKS, ...paidTasks], at);
  }

  const newAchievementIds = [...masteryOutcome.newAchievementIds, ...researchOutcome.newAchievementIds];
  const writes = await Promise.all([
    masteryOutcome.masteredIds.length ? deps.saveMastered(masteryOutcome.masteredIds, at) : true,
    standingIds.length ? deps.saveStandingResearch(standingIds, at) : true,
    newAchievementIds.length ? deps.saveAchievements(newAchievementIds, at) : true,
  ]);
  if (writes.some((ok) => !ok)) return FAILED;

  const completedNow = new Set([...standingIds, ...paid]);
  const board = [...new Set([...offers.map((o) => o.task_id), ...open])].filter((id) => {
    const row = offers.find((o) => o.task_id === id);
    const day = row?.board_day ?? (newlyOffered.has(id) ? boardDay : undefined);
    const done = Boolean(state.research[id]) || completedNow.has(id);
    return !done || day === boardDay || day === today;
  });

  return {
    status: 200,
    body: {
      masteredIds: masteryOutcome.masteredIds,
      completedResearchIds: researchOutcome.completedIds.filter((id) => completedNow.has(id)),
      newAchievementIds,
      dailyOffers: board,
      boardDay,
    },
  };
}

