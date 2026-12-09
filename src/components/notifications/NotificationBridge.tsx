'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/state/AuthProvider';
import { useHerbdex } from '@/state/HerbdexProvider';
import { useRegionScope } from '@/lib/region-scope';
import { useRegionSelection } from '@/lib/region-selection-store';
import { fetchMembership, fetchStandings } from '@/lib/remote-leaderboard';
import { gapToNext } from '@/lib/board-view';
import { isNotificationWrapperBuild, loadNativeNotifications } from '@/lib/native-wrapper/native-notifications';
import { isAllowedRoute } from '@/lib/notifications/deep-link';
import { cardOfTheDaySourceFor } from '@/lib/notifications/card-of-the-day-source';
import { fetchCardOfTheDay, type CardOfTheDayInfo } from '@/lib/coins';
import { deliveredKeys, readHistory, readPlanned, writeHistory, writePlanned } from '@/lib/notifications/preferences';
import { useNotificationPrefs } from '@/lib/notifications/prefs-store';
import { diffPlan, plan } from '@/lib/notifications/schedule';
import type { BoardSnapshot } from '@/lib/notifications/types';

/**
 * Keeps the OS queue equal to the plan. Renders nothing. In a web build the first line returns before any
 * hook does real work, and the native module is not in the bundle at all.
 *
 * Every pass is: plan from the player's current state and preferences, ask the OS what is pending, cancel
 * what is no longer wanted, schedule what is new. So a find, a learned card or a toggled category replaces
 * outdated notifications instead of leaving them to fire. It reads state and writes nothing but the queue and
 * a short list of already-delivered keys (so the same sentence is not sent twice).
 */
export function NotificationBridge() {
  if (!isNotificationWrapperBuild()) return null;
  return <Bridge />;
}

function Bridge() {
  const router = useRouter();
  const { user } = useAuth();
  const { state, ready } = useHerbdex();
  const scope = useRegionScope();
  const { prefs } = useNotificationPrefs(scope);
  const { selection } = useRegionSelection(scope);
  const [board, setBoard] = useState<BoardSnapshot | null>(null);
  const activeBoard = user?.id && prefs.enabled && prefs.categories.leaderboard ? board : null;
  const running = useRef(Promise.resolve());
  const [cotd, setCotd] = useState<CardOfTheDayInfo | null>(null);
  const wantsCotd = Boolean(user?.id && prefs.enabled && prefs.categories.cardOfTheDay);

  useEffect(() => {
    let off: (() => void) | undefined;
    let cancelled = false;
    void loadNativeNotifications().then(async (n) => {
      if (!n || cancelled) return;
      off = await n.onTap((route) => {
        if (isAllowedRoute(route)) router.push(route);
      });
    });
    return () => {
      cancelled = true;
      off?.();
    };
  }, [router]);

  // Card of the Day: the server's pick, read only for a subscribed, signed-in player.
  useEffect(() => {
    if (!wantsCotd) {
      setCotd(null);
      return;
    }
    let live = true;
    const load = () => void fetchCardOfTheDay().then((r) => live && setCotd(r));
    load();
    // Earning the day's coins completes it: refetch so the pending reminder is cancelled.
    window.addEventListener('plantdex:coins-awarded', load);
    return () => {
      live = false;
      window.removeEventListener('plantdex:coins-awarded', load);
    };
  }, [wantsCotd, user?.id]);

  // The board is opt-in: no membership row, no snapshot, no leaderboard notification.
  useEffect(() => {
    if (!user?.id || !prefs.enabled || !prefs.categories.leaderboard) {
      return;
    }
    let live = true;
    void (async () => {
      try {
        if (!(await fetchMembership(user.id))) return;
        const rows = await fetchStandings({ limit: 200 });
        const me = rows.find((r) => r.isSelf);
        if (!me || !live) return;
        const gap = gapToNext(rows, me);
        setBoard({ fetchedAt: Date.now(), standing: me.standing, pointsToNext: gap.kind === 'gap' ? gap.points : null });
      } catch {
        // No snapshot is the honest answer when the board cannot be read.
      }
    })();
    return () => {
      live = false;
    };
  }, [user?.id, prefs.enabled, prefs.categories.leaderboard]);

  useEffect(() => {
    if (!ready) return;
    running.current = running.current.then(async () => {
      const n = await loadNativeNotifications();
      if (!n) return;
      const now = new Date();
      // What was planned last time and has since come due counts as sent: never plan the same sentence again.
      const history = deliveredKeys(readHistory(scope), readPlanned(scope), now.getTime());
      writeHistory(scope, history);
      const pending = await n.pendingIds();
      const granted = (await n.permission()) === 'granted';
      const planned = prefs.enabled && granted
        ? plan({ now, prefs, state, regions: selection.regions, board: activeBoard, cardOfTheDay: cardOfTheDaySourceFor(cotd), recentKeys: history })
        : [];
      writePlanned(scope, planned.map((p) => [p.key, p.fireAt.getTime()]));
      const { cancel, schedule } = diffPlan(pending, planned);
      await n.cancel(cancel);
      await n.schedule(schedule);
    }).catch(() => undefined);
  }, [ready, prefs, state, selection.regions, activeBoard, scope, cotd]);

  return null;
}
