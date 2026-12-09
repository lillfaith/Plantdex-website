'use client';

import { useEffect, useState } from 'react';
import { useHerbdex } from '@/state/HerbdexProvider';
import { useRegionScope } from '@/lib/region-scope';
import { isNotificationWrapperBuild, loadNativeNotifications, type NativeNotifications } from '@/lib/native-wrapper/native-notifications';
import { markAsked, wasAsked } from '@/lib/notifications/preferences';
import { useNotificationPrefs } from '@/lib/notifications/prefs-store';

/**
 * THE ONE PLACE THE OS PERMISSION IS ASKED FOR, and only AFTER a find has been saved AND its celebration
 * is over.
 *
 * Rendered on Home and on the scanner's idle stage (not while a scan outcome or celebration is on screen), so
 * the question arrives on the next return, never inside the reward sequence. Never on launch. Asked once per account scope: either answer
 * (and a dismissal) spends it, so a "not now" is never followed by a second prompt; the profile's Reminders
 * setting remains for anyone who changes their mind.
 */
export function NotificationAsk() {
  if (!isNotificationWrapperBuild()) return null;
  return <Ask />;
}

function Ask() {
  const scope = useRegionScope();
  const { discoveredCount } = useHerbdex();
  const { update } = useNotificationPrefs(scope);
  const [native, setNative] = useState<NativeNotifications | null>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    void loadNativeNotifications().then(async (n) => {
      setNative(n);
      // Never while a celebration (or any other dialog) is open: the reward sequence is not interrupted.
      if (document.querySelector('dialog[open]')) return;
      if (n && discoveredCount > 0 && !wasAsked(scope) && (await n.permission()) === 'prompt') setShow(true);
    });
  }, [scope, discoveredCount]);

  if (!show || !native) return null;
  const answer = async (yes: boolean) => {
    markAsked(scope);
    setShow(false);
    if (yes && (await native.request()) === 'granted') update((p) => ({ ...p, enabled: true }));
  };
  return (
    <section data-notification-ask className="mt-3 rounded-2xl border border-violet-400/30 bg-plum-800/60 p-4" aria-label="Reminders">
      <p className="text-sm font-bold text-violet-100">Want a nudge when there is something to look for?</p>
      <p className="mt-1 text-xs leading-relaxed text-violet-300">
        About one a day: plants recorded in your region, your garden growing, card facts. You choose what, and when, in your profile.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void answer(true)}
          className="inline-flex min-h-11 items-center rounded-full border border-violet-400 bg-violet-600/20 px-5 text-sm font-bold text-violet-50"
        >
          Yes, remind me
        </button>
        <button type="button" onClick={() => void answer(false)} className="min-h-11 px-3 text-sm font-semibold text-violet-300 underline underline-offset-2">
          Not now
        </button>
      </div>
    </section>
  );
}
