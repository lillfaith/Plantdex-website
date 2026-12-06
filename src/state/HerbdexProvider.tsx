'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { DiscoveryResult, Herb, HerbdexState } from '@/lib/types';
import { createLocalStorageAdapter, type HerbdexStorage } from '@/lib/storage';
import { createRemoteHerbdexStorage } from '@/lib/remote-herbdex-storage';
import { useAuth } from './AuthProvider';
import { recordUnlocks, revokeUnsupportedUnlocks } from '@/lib/unlocked-field-cards';
import { progressFromState, type Progress } from '@/lib/progression';
import { masteryTotals, stageFor, type MasteryStage } from '@/lib/mastery';
import {
  buildWorld,
  localDateKey,
  researchTaskById,
  STANDING_TASKS,
  type ResearchTask,
  type ResearchWorld,
} from '@/lib/research';
import {
  ANONYMOUS_SCOPE,
  clearBoard,
  refreshBoard,
  setServerBoard,
  useResearchBoard,
} from '@/lib/research-board';
import { useSightingCounts } from '@/lib/sightings-store';
import { PRINTED_DECK_SIZE } from '@/lib/deck';
import { snapshotOf, levelUpId, type EarnedMoment } from '@/lib/earned-moments';
import {
  acknowledge,
  markAnnounced,
  observeSnapshot,
  useEarnedMoments,
} from '@/lib/earned-moments-store';
import { discoveryEvent, researchEvent, track } from '@/lib/analytics';
import { researchKindFromId } from '@/lib/progression';
import type { CollectionRefusal } from '@/lib/collection-refusal';
import { createHerbdexStore } from './herbdex-store';

interface HerbdexContextValue {
  state: HerbdexState;
  /** False until the browser's stored collection has been read. */
  ready: boolean;
  progress: Progress;
  discoveredCount: number;
  learnedCount: number;
  masteredCount: number;
  deckSize: number;
  isDiscovered: (herbId: string) => boolean;
  isLearned: (herbId: string) => boolean;
  isMastered: (herbId: string) => boolean;
  /** Which of the three mastery stages a card sits at, or null if undiscovered. */
  stageOf: (herbId: string) => MasteryStage | null;
  /** How many sightings are logged for a species. Drives the mastery predicate. */
  sightingsFor: (herbId: string) => number;
  /** The snapshot every research task measures itself against. */
  world: ResearchWorld;
  /** Today's open daily board, already resolved to tasks. */
  dailyTasks: ResearchTask[];
  /** Seasonal and collection challenges. Always available; none of them expire. */
  standingTasks: readonly ResearchTask[];
  completedResearchCount: number;
  /**
   * What the LAST reconciliation actually recorded, with the time it happened.
   *
   * Exposed so a caller that just changed the collection — the scanner — can report the
   * research consequence WITHOUT recomputing it. Reconciliation is the authority on what
   * completed (signed in, the server's answer is), so anything else deriving its own answer
   * would be a second implementation of the rule, free to disagree with the first.
   *
   * `at` is what makes it attributable: a caller records the time it acted and only believes
   * an outcome stamped after that, so it never claims credit for a completion that landed
   * before it did anything.
   */
  lastResearch: { completedResearchIds: string[]; newAchievementIds: string[]; at: number } | null;
  /** `at` is for a Seed Shelf claim, which keeps the date the plant was actually found. */
  discover: (herb: Herb, at?: string) => DiscoveryResult;
  markLearned: (herb: Herb) => DiscoveryResult;
  /**
   * Set when the server permanently refused a write and the optimistic change was rolled back.
   * The UI owns the wording (`REFUSAL_COPY` in `@/lib/collection-refusal`).
   */
  lastRefusal: CollectionRefusal | null;
  dismissRefusal: () => void;
  reset: () => void;
  /** Pending earned moments (level-up, mastery, research), oldest first. Session-only. */
  earnedMoments: EarnedMoment[];
  acknowledgeMoment: (id: string) => void;
}

const HerbdexContext = createContext<HerbdexContextValue | null>(null);

export function HerbdexProvider({
  children,
  storage,
}: {
  children: React.ReactNode;
  /** Injectable for tests; defaults to localStorage. */
  storage?: HerbdexStorage;
}) {
  const { user } = useAuth();
  const userId = user?.id;

  /*
   * A fresh store per (storage prop, signed-in user id). Signing in or out swaps which
   * adapter backs the collection, which is exactly the kind of change `useSyncExternalStore`
   * expects to react to: a new `store.subscribe` reference makes React tear down the old
   * subscription and hydrate the new one. `storage` stays the test-only escape hatch it
   * always was — passing it opts out of the auth-based adapter choice entirely.
   *
   * Known limitation: on first paint, before Supabase's own session check resolves,
   * `userId` reads as signed-out and this briefly mounts the local adapter even for
   * someone who turns out to be signed in — it swaps to the remote adapter the moment
   * `useAuth()` reports the real session. A short loading flash on load, not a data bug.
   */
  const store = useMemo(
    () =>
      createHerbdexStore(
        storage ?? (userId ? createRemoteHerbdexStorage(userId) : createLocalStorageAdapter()),
      ),
    [storage, userId],
  );

  const { state, ready, refusal } = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot,
  );

  const earnedMoments = useEarnedMoments();

  // Unlock ordinals this provider recorded, per scope; the only ones a refusal may take back.
  const recordedHere = useRef(new Map<string, Set<number>>());

  // Every state the store publishes after hydration is authoritative (hydration, reconcile
  // reloads, local writes). The first one per account is the baseline and fires nothing.
  useEffect(() => {
    if (!ready) return;
    observeSnapshot(userId ?? ANONYMOUS_SCOPE, snapshotOf(state));
  }, [ready, state, userId]);

  const sightingCounts = useSightingCounts();
  // One scope for everything the board touches, so a previous account's ids are never read
  // (or sent) for a render during an account switch.
  const scope = userId ?? ANONYMOUS_SCOPE;
  const boardIds = useResearchBoard(scope);

  const world = useMemo(() => buildWorld(state, sightingCounts), [state, sightingCounts]);

  // Hoisted above the unlock effect below, which needs the XP total. `progressFromState` is
  // pure and memoised, and the context value reuses this exact object rather than a second.
  const progress = useMemo(() => progressFromState(state), [state]);

  const dailyTasks = useMemo(
    () =>
      boardIds
        .map((id) => researchTaskById(id))
        .filter((task): task is ResearchTask => task !== undefined),
    [boardIds],
  );

  /*
   * Mastery and Field Research completion both depend on state outside `state` itself
   * (sighting counts, and — when signed in — a server that re-derives both from its own
   * rows), so they are reconciled here rather than awarded at a click. Sightings can be
   * added from the journal, from a card page, or from another signed-in device, and this
   * runs after any of them without each of those sites having to remember to award
   * anything.
   *
   * The board is topped up first so a task offered today can complete today.
   * `store.reconcile` writes only when something actually changed (or, signed in, when
   * the server says something did), which is what stops this from looping — and
   * `localDateKey()` is read here, inside an effect, so the static export never bakes in a
   * date and the server and first client render always agree.
   */
  const [lastResearch, setLastResearch] = useState<HerbdexContextValue['lastResearch']>(null);

  useEffect(() => {
    if (!ready) return;
    // Signed out only: a signed-in board is decided by the server (herbdex-action) and arrives
    // with the reconcile answer below. Never top it up locally.
    if (!userId) refreshBoard(world, localDateKey(), scope);
    void store.reconcile(world, [...STANDING_TASKS, ...dailyTasks]).then((outcome) => {
      if (userId && outcome.dailyOffers && outcome.boardDay) {
        setServerBoard(scope, outcome.dailyOffers, outcome.boardDay);
      }
      /*
       * Publish the delta ONLY when something was actually recorded. Setting it on every
       * reconcile would re-render every consumer on every state change for no news, and an
       * empty outcome is the common case — this effect runs after any discovery, sighting or
       * sync, and most of those complete nothing.
       */
      if (outcome.completedResearchIds.length > 0 || outcome.newAchievementIds.length > 0) {
        setLastResearch({
          completedResearchIds: [...outcome.completedResearchIds],
          newAchievementIds: [...outcome.newAchievementIds],
          at: Date.now(),
        });
      }
      /*
       * Research completes by reconciliation rather than by a click, so this is the only
       * place it can be observed. Only the KIND travels — daily, collection or seasonal —
       * because which specific task somebody finished is not a launch question, and the id
       * would name the card in a daily.
       */
      for (const taskId of outcome.completedResearchIds) {
        const kind = researchKindFromId(taskId);
        if (kind) track(researchEvent(kind));
      }
    });
  }, [store, ready, world, dailyTasks, userId, scope]);

  /*
   * FIELD CARD UNLOCKS ARE RECORDED WHERE THE CROSSING HAPPENS, WHICH IS HERE.
   *
   * This used to live in a mount effect inside `FieldCardReward`, the panel on
   * /herbdex/research — so the record was only ever written when a player happened to open
   * that page. Cross 600 XP by confirming a find on the scan screen and nothing happened:
   * no analytics event, and the "New Field Card unlocked" reveal sat queued until the next
   * visit to Field Research, where it announced a threshold passed days earlier as though it
   * had just occurred. The single most celebratory moment in the product fired on the one
   * page a player had no particular reason to visit.
   *
   * The provider wraps every page and already owns the derived XP, so it is the only place
   * that sees every crossing however it was caused — a scan, a card page, a knowledge check,
   * a sighting that completes mastery, or a sync from another device.
   *
   * IT STILL GRANTS NOTHING. `recordUnlocks` writes to its own store, keyed by account, and
   * touches neither `discoveries` nor `mastered` — an XP unlock is not a find and not a
   * mastery, and moving WHEN it is recorded must not change WHAT it records. The one-time
   * reveal is unchanged too: `recordUnlocks` is write-once and returns [] on a repeat, so
   * `justUnlocked` is still set exactly once per threshold, and `FieldCardReward` still
   * reads it from the store rather than computing it.
   */
  useEffect(() => {
    if (!ready) return;
    const unlockScope = userId ?? ANONYMOUS_SCOPE;
    const fresh = recordUnlocks(progress.xp, userId ?? ANONYMOUS_SCOPE);
    if (fresh.length > 0) {
      const mine = recordedHere.current.get(unlockScope) ?? new Set<number>();
      for (const slot of fresh) mine.add(slot.ordinal);
      recordedHere.current.set(unlockScope, mine);
    }
    fresh.forEach(() => track('xp_card_unlocked'));
  }, [ready, progress.xp, userId]);

  /*
   * A REFUSED WRITE TAKES BACK ONLY THE UNLOCKS IT CAUSED. An optimistic discovery can cross a
   * Field Card threshold before the server answers; when the write is permanently refused the
   * collection rolls back and the unlock recorded from that XP must go too. Only ordinals this
   * provider recorded itself are candidates, and only those the rolled-back XP no longer
   * supports are removed, so older unlocks and anything the XP still supports are untouched.
   * The refusal and the rolled-back state arrive in one snapshot, so `progress.xp` is already
   * the authoritative figure here.
   */
  useEffect(() => {
    if (!ready || !refusal) return;
    const unlockScope = userId ?? ANONYMOUS_SCOPE;
    const mine = recordedHere.current.get(unlockScope);
    if (!mine) return;
    for (const o of revokeUnsupportedUnlocks([...mine], progress.xp, unlockScope)) mine.delete(o);
  }, [ready, refusal, progress.xp, userId]);

  /*
   * ANALYTICS HANGS OFF THE PROVIDER, not off buttons.
   *
   * Every discovery in the app goes through this one function, so measuring here catches
   * the locked page, the revealed page and any future entry point without each of them
   * having to remember. It also means a component can never send a discovery event for a
   * discovery that did not actually happen: `awarded` is false on a repeat, and a repeat
   * pays nothing.
   */
  const discover = useCallback(
    (herb: Herb, at?: string) => {
      const levelBefore = progressFromState(store.getSnapshot().state).level;
      const result = store.discover(herb, at);
      if (result.awarded) {
        // The discovery celebration already plays a level-up this discovery caused, so the
        // shared moment must not repeat it.
        const levelAfter = progressFromState(store.getSnapshot().state).level;
        if (levelAfter > levelBefore) markAnnounced([levelUpId(levelAfter)]);
        // First-ever discovery is the activation moment, and the only split worth a
        // separate goal. Which plant it was comes from the page the discovery happened on.
        track(discoveryEvent(Object.keys(store.getSnapshot().state.discoveries).length === 1));
      }
      return result;
    },
    [store],
  );
  const markLearned = useCallback(
    (herb: Herb) => {
      const result = store.markLearned(herb);
      if (result.awarded) track('knowledge_check_passed');
      return result;
    },
    [store],
  );
  const dismissRefusal = useCallback(() => store.dismissRefusal(), [store]);
  const reset = useCallback(() => {
    store.reset();
    // The board is a separate store, so resetting progress has to clear it too — otherwise
    // yesterday's tasks survive a reset and instantly re-complete.
    clearBoard(scope);
  }, [store, scope]);

  const value = useMemo<HerbdexContextValue>(() => {
    const totals = masteryTotals(state);
    return {
      state,
      ready,
      progress,
      discoveredCount: totals.discovered,
      learnedCount: totals.learned,
      masteredCount: totals.mastered,
      deckSize: PRINTED_DECK_SIZE,
      isDiscovered: (herbId: string) => Boolean(state.discoveries[herbId]),
      isLearned: (herbId: string) => Boolean(state.learned[herbId]),
      isMastered: (herbId: string) => Boolean(state.mastered[herbId]),
      stageOf: (herbId: string) => stageFor(state, herbId),
      sightingsFor: (herbId: string) => sightingCounts[herbId] ?? 0,
      world,
      dailyTasks,
      standingTasks: STANDING_TASKS,
      // Counts only ids that resolve to real tasks — the same guard XP applies, so a
      // stale id from a removed task is not counted as an achievement either.
      completedResearchCount: Object.keys(state.research).filter((id) =>
        Boolean(researchTaskById(id)),
      ).length,
      lastResearch,
      discover,
      markLearned,
      lastRefusal: refusal,
      dismissRefusal,
      reset,
      earnedMoments: [...earnedMoments],
      acknowledgeMoment: acknowledge,
    };
  }, [state, ready, progress, sightingCounts, world, dailyTasks, lastResearch, discover, markLearned, refusal, dismissRefusal, reset, earnedMoments]);

  return <HerbdexContext.Provider value={value}>{children}</HerbdexContext.Provider>;
}

export function useHerbdex(): HerbdexContextValue {
  const context = useContext(HerbdexContext);
  if (!context) throw new Error('useHerbdex must be used inside <HerbdexProvider>');
  return context;
}
